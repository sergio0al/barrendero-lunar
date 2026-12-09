// Luna Volcánica dentro del motor: calor, ríos de lava, bombas, ceniza que vuelve a caer, volcanes
// que se apagan, costras e islas de obsidiana, estela del Fénix y los bichos de fuego.
// Funciones sueltas que reciben el motor (eng) para no engordar más engine.js.
import { ENEMIES } from './aliens'
import { magmaBurns } from './finalboss'
import { BIG, MAP_W, WORLD_H, WORLD_W, ZH, ZW, mod, wrapD, zoneAt } from './map'
import { CELL } from './config'
import { ROBOTS } from './robots'
import {
  ASH_EVERY, BOMB_DMG, BOMB_R, BOMB_T, ERUPT_R, HEAT_AMBIENT, HEAT_CAVE, HEAT_COOL, HEAT_DMG, HEAT_LAVA, HEAT_MAX, HEAT_VENT,
  LAVA_DMG, VENT_R, VOLC_TEXT, bigOf, fireTool, floatsLava, hasPhoenix, inRiver, isCooled, isVolc, riverEpoch, riverSoon,
  riversNear, volcActive, volcanoOf, volcanoesNear, zonesOfBig, crustsOf,
} from './volcano'

const TAU = Math.PI * 2
const COLS = ZW / CELL, ROWS = ZH / CELL
const dist = (ax, ay, bx, by) => Math.hypot(wrapD(bx - ax, WORLD_W), wrapD(by - ay, WORLD_H))

// ---------------------------------------------------------------- estado de la luna (cacheado 1 vez/s)
function refresh(eng) {
  const s = eng.s
  const done = new Set()
  for (let b = 0; b < BIG * BIG; b++) for (const z of zonesOfBig(b)) if (eng.isDone(z)) done.add(z)
  const sealed = new Set()
  for (const b of s.bays ?? []) if (b.model >= 0 && b.zone != null && ROBOTS[b.model]?.sealer) sealed.add(bigOf(b.zone))
  eng.volc = { ...(eng.volc ?? {}), done, sealed, at: performance.now() }
  // ¿se ha apagado algún volcán?
  const on = new Set()
  for (let b = 0; b < BIG * BIG; b++) if (volcActive(b, done, sealed)) on.add(b)
  const before = eng.volc.on
  if (before) for (const b of before) if (!on.has(b) && !sealed.has(b)) {
    eng.notices.push(VOLC_TEXT.out)
    const v = volcanoOf(b)
    if (v) eng.floats.push({ x: v.x, y: v.y - 80, t: 0, life: 2.5, text: '¡VOLCÁN APAGADO!' })
  }
  eng.volc.on = on
}
const st = (eng) => {
  if (!eng.volc || performance.now() - eng.volc.at > 1000) refresh(eng)
  return eng.volc
}

// Obsidiana (×5): el valor de una buena carga de polvo multiplicada por 5
function obsidian(eng, x, y, what) {
  const s = eng.s
  const coins = Math.max(200, Math.round(eng.lootKg() * eng.price() * 5))
  s.coins += coins
  s.total = (s.total ?? 0)
  eng.floats.push({ x, y: y - 40, t: 0, life: 2, text: `${what} +${Math.floor(coins)}` })
  eng.blasts.push({ x, y, r: 50, t: 0, color: '#a78bfa' })
}

// ---------------------------------------------------------------- tick
export function volcTick(eng, dt) {
  const s = eng.s
  if (!isVolc(s.moon) || eng.moonTrans) { eng.heat = 0; eng.bombs = []; eng.burns = []; return }
  eng.heat ??= 0
  eng.bombs ??= []
  eng.burns ??= []
  const S = st(eng)
  const t = s.moonTime || 0
  const epoch = riverEpoch(t)

  // aviso de cambio de cauce
  if (riverSoon(t)) { if (!eng.riverWarned && s.scene === 'moon') { eng.riverWarned = true; eng.notices.push(VOLC_TEXT.river) } }
  else eng.riverWarned = false

  // rastros de fuego (salamandras, salpicaduras del gólem, estela del Fénix)
  for (const b of eng.burns) b.t += dt
  eng.burns = eng.burns.filter((b) => b.t < b.life)

  let gain = 0, dmg = 0
  const cooled = isCooled(s)
  const alive = !eng.dead && !eng.god && !eng.down
  if (s.scene === 'base') gain = -HEAT_COOL
  else if (s.scene === 'cave') gain = cooled ? -HEAT_COOL : HEAT_AMBIENT * HEAT_CAVE
  else if (s.scene === 'moon' && !eng.final) {
    const x = s.px, y = s.py
    const big = bigOf(zoneAt(x, y))
    const active = volcActive(big, S.done, S.sealed)
    gain = active && !cooled ? HEAT_AMBIENT : -HEAT_COOL
    const v = volcanoOf(big)
    if (active && v && dist(x, y, v.x, v.y) < VENT_R) gain = Math.max(gain, cooled ? HEAT_AMBIENT : HEAT_VENT)
    // ríos de lava
    const rivers = riversNear(x, y, epoch, S.done, S.sealed)
    const float = floatsLava(s)
    for (const rv of rivers) {
      if (!inRiver(rv, x, y)) continue
      if (rv.ob && inRiver(rv, x, y, 0.3)) { // isla con obsidiana en medio del río
        if (float && !(eng.obTaken ||= new Set()).has(rv.id)) { eng.obTaken.add(rv.id); obsidian(eng, x, y, 'Obsidiana') }
        continue // la isla no quema
      }
      if (!float) { gain = Math.max(gain, HEAT_LAVA); dmg += LAVA_DMG }
    }
    // costras de lava (Martillo de basalto)
    const z = zoneAt(x, y)
    for (const c of crustsOf(z)) {
      if ((eng.obTaken ||= new Set()).has(c.id) || dist(x, y, c.x, c.y) > c.r + 24) continue
      if (fireTool(s)?.hammer) { eng.obTaken.add(c.id); obsidian(eng, c.x, c.y, 'Costra rota') }
      else if (!eng.crustTold) { eng.crustTold = true; eng.notices.push('Esa costra de lava esconde obsidiana: rómpela con el Martillo de basalto') }
    }
    // bombas de lava de los volcanes activos cercanos
    eng.bombCd = (eng.bombCd ?? 3) - dt
    if (eng.bombCd <= 0) {
      eng.bombCd = 2.2 + Math.random() * 1.6
      const near = volcanoesNear(x, y, ERUPT_R, S.done, S.sealed)
      if (near.length) {
        const n = 1 + Math.floor(Math.random() * 3)
        for (let k = 0; k < n; k++) {
          const a = Math.random() * TAU, d = k === 0 ? Math.random() * 40 : 60 + Math.random() * 260
          const src = near[0]
          eng.bombs.push({ x: mod(x + Math.cos(a) * d, WORLD_W), y: mod(y + Math.sin(a) * d, WORLD_H), sx: src.x, sy: src.y, t: -k * 0.25, T: BOMB_T })
        }
      }
    }
    // ceniza que vuelve a caer sobre lo limpio
    eng.ashCd = (eng.ashCd ?? ASH_EVERY) - dt
    if (eng.ashCd <= 0) { eng.ashCd = ASH_EVERY; ashFall(eng, S) }
    // estela del Fénix: quema a los bichos
    if (hasPhoenix(s) && eng.pl?.moving) {
      eng.trailCd = (eng.trailCd ?? 0) - dt
      if (eng.trailCd <= 0) { eng.trailCd = 0.08; eng.burns.push({ x, y, t: 0, life: 1.2, r: 26, mine: true }) }
    }
  }
  else if (s.scene === 'moon' && eng.final && eng.toLocal) { // Titán de Magma: charcos y lava subida
    const [lx, ly] = eng.toLocal(s.px, s.py)
    gain = -HEAT_COOL * 0.3
    if (magmaBurns(eng.final, lx, ly)) { gain = HEAT_LAVA * 0.6; dmg += LAVA_DMG }
  }
  // bombas
  for (const b of eng.bombs) {
    b.t += dt
    if (b.t >= b.T && !b.done) {
      b.done = true
      eng.blasts.push({ x: b.x, y: b.y, r: BOMB_R, t: 0, color: '#f97316' })
      eng.burns.push({ x: b.x, y: b.y, t: 0, life: 3, r: 34 })
      eng.shake = Math.max(eng.shake, 0.5)
      if (s.scene === 'moon' && alive && dist(s.px, s.py, b.x, b.y) < BOMB_R + 12) { eng.hurt(BOMB_DMG); eng.heat = Math.min(HEAT_MAX, eng.heat + 20) }
      for (const m of eng.mates) if (m.p && m.loc === 'moon' && dist(m.x, m.y, b.x, b.y) < BOMB_R + 12) eng.hurt(BOMB_DMG, m)
    }
  }
  eng.bombs = eng.bombs.filter((b) => !b.done)

  // fuego en el suelo: a ti te quema, a los bichos solo el de tu Fénix
  if (s.scene === 'moon' && eng.burns.length) {
    for (const b of eng.burns) {
      if (b.mine) {
        for (const e of eng.enemies) {
          if (e.hp <= 0.001 || dist(e.x, e.y, b.x, b.y) > b.r + ENEMIES[e.type].r) continue
          e.hp -= e.max * 0.35 * dt * (1 - b.t / b.life); e.hit = 0.1
          if (e.hp <= 0.001) eng.killEnemy(e, s)
        }
      } else if (alive && dist(s.px, s.py, b.x, b.y) < b.r + 10) { dmg += 8; gain = Math.max(gain, HEAT_LAVA * 0.5) }
    }
  }
  // salamandras: dejan rastro
  if (s.scene !== 'base') for (const e of eng.enemies) {
    const T = ENEMIES[e.type]
    if (!T.trail || e.hp <= 0.001) continue
    e.trailCd = (e.trailCd ?? 0) - dt
    if (e.trailCd <= 0 && s.scene === 'moon') { e.trailCd = 0.25; eng.burns.push({ x: e.x, y: e.y, t: 0, life: 2.2, r: 16 }) }
  }
  if (eng.burns.length > 400) eng.burns.splice(0, eng.burns.length - 400)

  if (!alive) { eng.heat = Math.max(0, eng.heat - HEAT_COOL * dt); return }
  eng.heat = Math.max(0, Math.min(HEAT_MAX, eng.heat + gain * dt))
  if (eng.heat >= HEAT_MAX) dmg += HEAT_DMG
  if (dmg > 0) eng.hurt(dmg * dt)
  if (eng.heat > 70 && !eng.heatWarned) { eng.heatWarned = true; eng.notices.push(eng.heat >= HEAT_MAX ? VOLC_TEXT.heat : VOLC_TEXT.hot) }
  else if (eng.heat < 30) eng.heatWarned = false
}

// Ceniza: en cada zona grande con el volcán activo, unas manchas de ceniza sobre una mini-zona ya limpia y cargada
// (con la Aspiradora ciclón, no cae en la mini-zona donde estás)
function ashFall(eng, S) {
  const s = eng.s
  const here = zoneAt(s.px, s.py)
  const cyclone = fireTool(s)?.cyclone
  for (const b of eng.volc.on ?? []) {
    const cands = zonesOfBig(b).filter((z) => S.done.has(z) && eng.zones.has(z) && !(cyclone && z === here) && (eng.zoneClean[z] ?? 0) > 0.92)
    if (!cands.length) continue
    const z = cands[Math.floor(Math.random() * cands.length)]
    const zone = eng.zone(z)
    const cx = Math.random() * ZW, cy = Math.random() * ZH, r = 30 + Math.random() * 40
    const c0 = Math.max(0, Math.floor((cx - r) / CELL)), c1 = Math.min(COLS - 1, Math.floor((cx + r) / CELL))
    const r0 = Math.max(0, Math.floor((cy - r) / CELL)), r1 = Math.min(ROWS - 1, Math.floor((cy + r) / CELL))
    for (let j = r0; j <= r1; j++) for (let i = c0; i <= c1; i++) {
      const dx = (i + 0.5) * CELL - cx, dy = (j + 0.5) * CELL - cy
      const k = 1 - Math.hypot(dx, dy) / r
      if (k <= 0) continue
      const q = j * COLS + i
      zone.dust[q] = Math.min(1, zone.dust[q] + k * (0.25 + 0.2 * Math.random()))
    }
    eng.dirtyRect(zone, cx, cy, r)
    zone.cleanDirty = true
    eng.markDust(z, cx, cy, r)
  }
}

// ---------------------------------------------------------------- bichos
export function volcMoonType(armed) {
  const q = Math.random()
  if (!armed) return q < 0.6 ? 'firesal' : q < 0.85 ? 'ashbat' : 'brute'
  return q < 0.18 ? 'firesal' : q < 0.32 ? 'ashbat' : q < 0.44 ? 'lavaspitter' : q < 0.56 ? 'beetle' : q < 0.66 ? 'ravager' : q < 0.76 ? 'golem' : q < 0.88 ? 'brute' : q < 0.95 ? 'runner' : 'golem'
}
const CAVE_SWAP = { runner: 'firesal', brute: 'golem', titan: 'golem', spitter: 'lavaspitter', bomber: 'beetle', ravager: 'ravager' }
export const volcCaveType = (type, k) => (k % 4 === 1 ? 'ashbat' : CAVE_SWAP[type] ?? type)

// Multiplicador de daño de una bala contra un bicho (y efectos: enfriar al gólem)
export function volcBullet(eng, e, T, b) {
  if (!T.fire) return 1
  let k = b.cold ? 2 : 1 // el frío hace el doble a los bichos de fuego
  if (T.golem) {
    if (b.cold) e.stone = 4 // enfriado: se vuelve piedra unos segundos
    if (e.stone > 0) k *= 1 / T.armor // de piedra se rompe bien (anula la armadura)
    else if (!b.cold) { // caliente: salpica lava
      eng.burns?.push({ x: e.x + (Math.random() - 0.5) * 30, y: e.y + (Math.random() - 0.5) * 30, t: 0, life: 2, r: 22 })
    }
  }
  return k
}

// El escarabajo bomba busca tus robots en la superficie (si alguno está más cerca que tú)
export function volcRobotTarget(eng, e, d) {
  if (eng.s.scene !== 'moon') return null
  let best = null
  for (const rb of eng.robots ?? []) {
    if (rb.stun > 0) continue
    const x = (rb.zone % MAP_W) * ZW + rb.x, y = Math.floor(rb.zone / MAP_W) * ZH + rb.y
    const dx = wrapD(x - e.x, WORLD_W), dy = wrapD(y - e.y, WORLD_H), q = Math.hypot(dx, dy)
    if (q < Math.min(d, 900) && (!best || q < best.d)) best = { dx, dy, d: q, tgt: { x, y, robot: rb } }
  }
  return best
}

// Un bicho de fuego te toca: te da calor (a los invitados, cada uno lleva el suyo: no se manda)
export function volcTouch(eng, who, amt) {
  if (!isVolc(eng.s.moon) || who?.p || eng.god) return
  if (isCooled(eng.s)) amt *= 0.5
  eng.heat = Math.min(HEAT_MAX, (eng.heat ?? 0) + amt)
}

// Fénix: al morir, revives con media vida (una vez por luna)
export function volcPhoenix(eng) {
  const s = eng.s
  if (!isVolc(s.moon) || !hasPhoenix(s) || s.phoenixUsed === s.moon || eng.final) return false
  s.phoenixUsed = s.moon
  s.hp = eng.maxHp() * 0.5
  eng.heat = 0
  eng.notices.push(VOLC_TEXT.phoenix)
  eng.blasts.push({ x: s.scene === 'cave' ? s.cx : s.px, y: s.scene === 'cave' ? s.cy : s.py, r: 160, t: 0, cave: s.scene === 'cave', color: '#fb923c' })
  eng.shake = 1
  return true
}

// ---------------------------------------------------------------- dibujo del mundo
export function volcDraw(eng, g, t) {
  const s = eng.s
  const S = st(eng)
  const time = s.moonTime || 0
  const epoch = riverEpoch(time)
  const sc = (x, y) => eng.toScreen(x, y)
  // ríos de lava (y, si van a cambiar, por dónde irán)
  const rivers = riversNear(s.px, s.py, epoch, S.done, S.sealed)
  for (const rv of rivers) drawRiver(g, sc, rv, t, eng)
  if (riverSoon(time)) {
    const next = riversNear(s.px, s.py, epoch + 1, S.done, S.sealed)
    g.save(); g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = `rgba(239,68,68,${0.5 + 0.4 * Math.sin(t * 8)})`
    for (const rv of next) {
      const [x, y] = sc(rv.x, rv.y)
      if (!eng.onScreen(x, y, rv.rx + 20)) continue
      g.beginPath(); g.ellipse(x, y, rv.rx, rv.ry, rv.a, 0, TAU); g.stroke()
    }
    g.restore()
  }
  // costras
  const z0 = zoneAt(s.px, s.py), zxx = z0 % MAP_W, zyy = Math.floor(z0 / MAP_W)
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const z = mod(zyy + j, Math.round(WORLD_H / ZH)) * MAP_W + mod(zxx + i, MAP_W)
    for (const c of crustsOf(z)) {
      if (eng.obTaken?.has(c.id)) continue
      const [x, y] = sc(c.x, c.y)
      if (eng.onScreen(x, y, 60)) drawCrust(g, x, y, c.r, t)
    }
  }
  // volcanes
  for (let b = 0; b < BIG * BIG; b++) {
    const v = volcanoOf(b)
    if (!v) continue
    const [x, y] = sc(v.x, v.y)
    if (eng.onScreen(x, y, 260)) drawVolcano(g, x, y, t, S.on?.has(b))
  }
  // fuego en el suelo
  for (const f of eng.burns ?? []) {
    const [x, y] = sc(f.x, f.y)
    if (!eng.onScreen(x, y, 40)) continue
    const k = 1 - f.t / f.life
    g.globalAlpha = 0.6 * k
    g.fillStyle = f.mine ? '#fbbf24' : '#f97316'
    g.beginPath(); g.arc(x, y, f.r * (0.7 + 0.3 * Math.sin(t * 12 + f.x)), 0, TAU); g.fill()
  }
  g.globalAlpha = 1
  // bombas: la sombra crece en el suelo y la bola cae desde arriba
  for (const b of eng.bombs ?? []) {
    if (b.t < 0) continue
    const [x, y] = sc(b.x, b.y)
    if (!eng.onScreen(x, y, 200)) continue
    const k = Math.min(1, b.t / b.T)
    g.fillStyle = `rgba(0,0,0,${0.15 + 0.35 * k})`
    g.beginPath(); g.ellipse(x, y, BOMB_R * (0.3 + 0.7 * k), BOMB_R * (0.2 + 0.5 * k), 0, 0, TAU); g.fill()
    g.strokeStyle = `rgba(239,68,68,${0.4 + 0.5 * k})`; g.lineWidth = 2
    g.beginPath(); g.arc(x, y, BOMB_R, 0, TAU); g.stroke()
    const h = (1 - k) * 420
    g.fillStyle = '#fb923c'; g.beginPath(); g.arc(x, y - h, 9 + 5 * k, 0, TAU); g.fill()
    g.fillStyle = '#fef08a'; g.beginPath(); g.arc(x, y - h, 4 + 2 * k, 0, TAU); g.fill()
  }
}

function drawRiver(g, sc, rv, t, eng) {
  const [x, y] = sc(rv.x, rv.y)
  if (!eng.onScreen(x, y, rv.rx + 30)) return
  g.save()
  g.translate(x, y); g.rotate(rv.a)
  g.fillStyle = '#1c1917'; g.beginPath(); g.ellipse(0, 0, rv.rx + 8, rv.ry + 8, 0, 0, TAU); g.fill()
  const lg = g.createLinearGradient(-rv.rx, 0, rv.rx, 0)
  const o = (t * 0.25) % 1
  lg.addColorStop(0, '#b91c1c'); lg.addColorStop(o, '#fb923c'); lg.addColorStop(Math.min(1, o + 0.2), '#fde047'); lg.addColorStop(1, '#dc2626')
  g.fillStyle = lg; g.beginPath(); g.ellipse(0, 0, rv.rx, rv.ry, 0, 0, TAU); g.fill()
  g.strokeStyle = 'rgba(254,240,138,0.6)'; g.lineWidth = 2
  for (let k = 0; k < 3; k++) { const u = ((t * 40 + k * 70) % (rv.rx * 2)) - rv.rx; g.beginPath(); g.moveTo(u, -rv.ry * 0.4); g.lineTo(u + 20, -rv.ry * 0.3); g.stroke() }
  if (rv.ob && !eng.obTaken?.has(rv.id)) { // isla de basalto con obsidiana
    g.fillStyle = '#292524'; g.beginPath(); g.ellipse(0, 0, rv.rx * 0.3, rv.ry * 0.3 + 4, 0, 0, TAU); g.fill()
    g.fillStyle = '#7c3aed'; g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 0); g.lineTo(0, 9); g.lineTo(-7, 0); g.closePath(); g.fill()
    g.fillStyle = 'rgba(221,214,254,0.9)'; g.beginPath(); g.arc(-2, -3, 2, 0, TAU); g.fill()
  }
  g.restore()
}
function drawCrust(g, x, y, r, t) {
  g.save(); g.translate(x, y)
  g.fillStyle = '#292524'; g.beginPath()
  for (let k = 0; k < 9; k++) { const a = (k / 9) * TAU, q = r * (0.85 + 0.2 * Math.sin(k * 3.7)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q * 0.75) }
  g.closePath(); g.fill()
  g.strokeStyle = `rgba(249,115,22,${0.55 + 0.3 * Math.sin(t * 3)})`; g.lineWidth = 2
  g.beginPath(); g.moveTo(-r * 0.6, -2); g.lineTo(-2, 3); g.lineTo(r * 0.5, -4); g.moveTo(-2, 3); g.lineTo(2, r * 0.5); g.stroke()
  g.restore()
}
function drawVolcano(g, x, y, t, on) {
  g.save(); g.translate(x, y)
  if (on) { const q = g.createRadialGradient(0, 0, 20, 0, 0, VENT_R); q.addColorStop(0, 'rgba(249,115,22,0.25)'); q.addColorStop(1, 'rgba(249,115,22,0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, VENT_R, 0, TAU); g.fill() }
  g.fillStyle = '#1c1917'; g.beginPath(); g.ellipse(0, 10, 120, 80, 0, 0, TAU); g.fill()
  g.fillStyle = '#292524'; g.beginPath(); g.ellipse(0, 0, 92, 60, 0, 0, TAU); g.fill()
  g.fillStyle = '#44403c'; g.beginPath(); g.ellipse(0, -6, 52, 34, 0, 0, TAU); g.fill()
  g.fillStyle = on ? '#ea580c' : '#57534e'; g.beginPath(); g.ellipse(0, -8, 30, 18, 0, 0, TAU); g.fill()
  if (on) {
    g.fillStyle = `rgba(254,240,138,${0.6 + 0.3 * Math.sin(t * 5)})`; g.beginPath(); g.ellipse(0, -8, 16, 9, 0, 0, TAU); g.fill()
    for (let k = 0; k < 5; k++) { // humo
      const u = (t * 0.4 + k / 5) % 1
      g.fillStyle = `rgba(68,64,60,${0.45 * (1 - u)})`; g.beginPath(); g.arc(Math.sin(k * 2 + t) * 14 * u, -14 - u * 120, 14 + u * 30, 0, TAU); g.fill()
    }
  }
  g.restore()
}

// ---------------------------------------------------------------- pantalla: humo, chispas y barra de calor
const EMBERS = Array.from({ length: 60 }, (_, i) => {
  const r = (n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) }
  return { x: r(1), y: r(2), s: 1 + r(3) * 2, v: 20 + r(4) * 50, d: 0.4 + r(5) * 0.8 }
})
export function volcHud(eng, g) {
  const s = eng.s
  if (!isVolc(s.moon) || s.scene === 'base' || eng.moonTrans || eng.trans) return
  const W = eng.W, H = eng.H, t = performance.now() / 1000
  g.save()
  // humo en los bordes (en los tubos de lava, más cerrado)
  const cave = s.scene === 'cave'
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (cave ? 0.28 : 0.4), W / 2, H / 2, Math.max(W, H) * 0.72)
  vg.addColorStop(0, 'rgba(41,37,36,0)'); vg.addColorStop(1, `rgba(41,37,36,${cave ? 0.7 : 0.45})`)
  g.fillStyle = vg; g.fillRect(0, 0, W, H)
  // chispas que suben
  g.fillStyle = '#fb923c'
  for (const e of EMBERS) {
    let x = (e.x * W * 1.2 - s.px * e.d * 0.2 + Math.sin(t + e.x * 9) * 20) % (W * 1.2)
    let y = (e.y * H * 1.2 - s.py * e.d * 0.2 - t * e.v) % (H * 1.2)
    if (x < 0) x += W * 1.2
    if (y < 0) y += H * 1.2
    g.globalAlpha = 0.4 + 0.5 * e.d
    g.beginPath(); g.arc(x - W * 0.1, y - H * 0.1, e.s, 0, TAU); g.fill()
  }
  g.globalAlpha = 1
  // calor en la pantalla
  const heat = eng.heat ?? 0
  if (heat > 50) {
    const k = (heat - 50) / 50
    const hg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.5 - k * 0.2), W / 2, H / 2, Math.max(W, H) * 0.65)
    hg.addColorStop(0, 'rgba(239,68,68,0)'); hg.addColorStop(1, `rgba(239,68,68,${0.15 + k * 0.35 + (heat >= HEAT_MAX ? 0.1 * Math.sin(t * 10) : 0)})`)
    g.fillStyle = hg; g.fillRect(0, 0, W, H)
  }
  // barra de calor encima de la cabeza
  if (heat > 0.5 && !eng.dead) {
    const [hx, hy] = eng.heroScreen ?? [W / 2, H / 2]
    const w = 46, k = Math.min(1, heat / HEAT_MAX), y = hy - 46
    g.fillStyle = 'rgba(28,25,23,0.8)'; g.beginPath(); g.roundRect(hx - w / 2 - 2, y - 2, w + 4, 8, 4); g.fill()
    g.fillStyle = k >= 1 ? (Math.sin(t * 12) > 0 ? '#fef08a' : '#ef4444') : k > 0.7 ? '#ef4444' : '#fb923c'
    g.beginPath(); g.roundRect(hx - w / 2, y, w * k, 4, 2); g.fill()
    g.fillStyle = '#fed7aa'; g.font = '700 11px system-ui'; g.textAlign = 'right'; g.textBaseline = 'middle'
    g.fillText('🔥', hx - w / 2 - 5, y + 2)
  }
  g.restore()
}
