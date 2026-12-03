import { CELL, UNIT, fmt, stats, tool } from './config'
import { HANDLE, drawTool } from './tools'
import { BASE, DONE_AT, MAP_W, START_ZONE, WORLD_H, WORLD_W, ZH, ZONES, ZW, average, decode, encode, mod, resample, wrapD, zoneAt, zoneDist } from './map'
import { ROBOTS, drawRobot } from './robots'
import { moon } from './moons'
import { renderRock } from './surface'
import { drawBase } from './station'
import { SUPER, brushOffset, drawVehicle, vehicle } from './vehicles'
import { ENTRY, ROOMS, canWalk, drawInteriorDynamic, isExit, padAt, renderInterior } from './interior'
import { ENEMIES, MAX_HP, drawBullet, drawChest, drawCrystal, drawEnemy, drawOrb, drawWeapon, makeEnemy, weapon } from './aliens'
import { BOSSES, BOSS_DMG, CONTACT_DMG, drawBoss, makeBoss, updateBoss } from './bosses'
import { drawPart } from './parts'
import { PARTS } from './parts'
import { CAVES, MOUTH_R, TILE, caveWalk, drawCaveMouth, generateCave, renderCaveTile } from './cave'
import { BODY_R, drawPlayer } from './player'
import { EVENT_GAP, EVENT_TTL, FIRST_EVENT, drawGift, kindById, pickKind } from './events'
import { BELT_V, DX, DY, GRID, HOPPER_NEAR, PAD_NEAR, PRODUCERS, TURRET_R, VAC_R, buildById, buildCost, drawBuild, drawSack } from './builds'

const COLS = ZW / CELL
const ROWS = ZH / CELL
const RETURN_T = 6 // s que tarda un robot lleno en ir a la base a vaciarse
// puntos (en radios) donde mira un robot para saber cuánto polvo hay
const PROBE = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]
const zoneX = (i) => (i % MAP_W) * ZW
const zoneY = (i) => Math.floor(i / MAP_W) * ZH
// cuadrícula de construcción (el mundo da la vuelta también aquí)
const GW = WORLD_W / GRID
const GH = WORLD_H / GRID
const gkey = (gx, gy) => mod(gx, GW) + ',' + mod(gy, GH)
const NO_BUILD = BASE.r * 1.15 // no se puede construir encima de la base; una cinta que entra aquí vende

// Placa con esquinas recortadas (estilo de la interfaz) centrada en x
function plate(g, x, y, w, h, fill, stroke) {
  const c = Math.min(7, h / 3)
  g.beginPath()
  g.moveTo(x - w / 2 + c, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2, y + h - c)
  g.lineTo(x + w / 2 - c, y + h); g.lineTo(x - w / 2, y + h); g.lineTo(x - w / 2, y + c); g.closePath()
  g.fillStyle = fill; g.fill()
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke() }
}

// Punto de aparición: justo fuera de la puerta de la base
export const SPAWN = { x: BASE.x, y: BASE.y + BASE.r * 1.9 }

export class Engine {
  // mapKey = dónde se guarda el polvo de esta partida (cada ranura tiene la suya)
  constructor({ bg, dust, ov }, store, mapKey = 'barrendero_slot1_map') {
    this.mapKey = mapKey
    this.c = { bg, dust, ov }
    this.store = store // ref.current con el estado de la partida
    this.pl = { a: -Math.PI / 2, walk: 0, moving: false } // animación del barrendero
    this.keys = new Set()
    this.tip = null // dónde está la herramienta (mundo)
    this.brush = null // dónde está el cepillo del vehículo (mundo)
    this.particles = []
    this.floats = []
    this.robots = [] // robots que se simulan de verdad (en mini-zonas cargadas)
    this.zones = new Map() // mini-zonas cargadas: i → { dust, floor, small, img, dirty, cleanDirty }
    this.packed = {} // polvo comprimido del resto: i → { c, r, s, cl }
    this.zoneClean = new Array(ZONES).fill(0)
    this.event = null // { zone, x, y, kind, ttl } (x, y dentro de la mini-zona)
    this.eventTimer = FIRST_EVENT
    this.buffs = {}
    this.notices = []
    this.paused = false // con un menú abierto no te mueves
    this.inBase = false
    this.interior = null // lienzo con el interior de la base (se dibuja una vez)
    this.pad = null // plataforma de la base que pisas
    this.padEntered = null // lo recoge App para abrir la tienda de esa sala
    this.enemies = [] // enemigos (en la Luna o en la cueva)
    this.bullets = [] // tus disparos
    this.orbs = [] // disparos de los jefes
    this.rings = [] // ondas expansivas
    this.marks = [] // zonas marcadas que van a explotar
    this.boss = null
    this.crystals = []
    this.firing = false // botón del ratón pulsado
    this.aim = null // punto de la pantalla al que apuntas
    this.aimA = 0
    this.fireCd = 0
    this.alienTimer = 8
    this.crystalTimer = 3
    this.hurtCd = 0
    this.regenWait = 0
    this.hurtFlash = 0
    this.sellFloat = 0
    this.cave = null // plano de la cueva en la que estás
    this.caveMap = null // dibujo de esa cueva
    this.dark = null // lienzo de oscuridad (cuevas)
    this.prompt = null // aviso "pulsa E" que se muestra encima del barrendero
    this.ePressed = false
    this.god = false // admin: no recibes daño
    this.speedMul = 1 // admin: multiplicador de velocidad
    this.selling = false
    this.shake = 0
    this.autoTimer = 0
    this.zoneTimer = 0
    this.cleanTimer = 0
    this.manageTimer = 0
    this.build = { on: false, sel: 'belt', dir: 0 } // modo construcción
    this.drag = null // arrastre del ratón construyendo/quitando
    this.buildMsgCd = 0
    this.beltAcc = 0
    this.beltFlush = 0
    this.last = performance.now()
    this.loadMap()
    if (this.s.px === undefined) { this.s.px = SPAWN.x; this.s.py = SPAWN.y }
    this.s.sector = zoneAt(this.s.px, this.s.py)
    if (this.s.hp === undefined) this.s.hp = MAX_HP
    if (!this.s.parts) this.s.parts = []
    if (!this.s.scene) this.s.scene = 'moon'
    if (!this.s.caves) this.s.caves = [] // cuevas descubiertas
    if (!this.s.caveLoot) this.s.caveLoot = [] // cristales de cueva ya recogidos
    if (!this.s.builds) this.s.builds = [] // estructuras construidas
    this.indexBuilds()
    if (this.s.scene === 'cave') this.loadCave(this.s.cave)
    this.resize()
  }

  get s() {
    return this.store.current
  }

  resize() {
    const parent = this.c.ov.parentElement
    this.W = Math.max(1, parent.clientWidth)
    this.H = Math.max(1, parent.clientHeight)
    for (const k in this.c) {
      this.c[k].width = this.W
      this.c[k].height = this.H
    }
  }

  // ---------- mini-zonas ----------
  // Devuelve la mini-zona i, cargándola si hace falta
  zone(i) {
    let z = this.zones.get(i)
    if (!z) {
      z = { dust: this.unpack(i), floor: null, small: null, img: null, dirty: true, cleanDirty: false }
      this.zones.set(i, z)
    }
    return z
  }

  // Polvo de la mini-zona i: descomprimido si ya la visitaste, lleno si no.
  // Si los robots la han limpiado sin ti, se aplican sus pasadas.
  unpack(i) {
    const p = this.packed[i]
    delete this.packed[i]
    const arr = p ? resample(decode(p.s, p.c * p.r), p.c, p.r, COLS, ROWS) : new Float32Array(COLS * ROWS).fill(1)
    const target = this.zoneClean[i] || 0
    if (target >= DONE_AT) arr.fill(0)
    else if (target > (p ? p.cl ?? target : 0) + 0.002) this.strokes(arr, target)
    return arr
  }

  // Pasadas de robot al azar sobre `arr` hasta que esté limpio al `target`
  strokes(arr, target) {
    const r = 30
    for (let k = 0; k < 900; k++) {
      if (k % 8 === 0 && average(arr) >= target) break
      let x = Math.random() * ZW, y = Math.random() * ZH, a = Math.random() * 6.28
      for (let j = 0; j < 30; j++) {
        this.sweepDust(arr, x, y, r, 1, Infinity)
        a += (Math.random() - 0.5) * 0.7
        x = Math.max(0, Math.min(ZW, x + Math.cos(a) * r * 0.6))
        y = Math.max(0, Math.min(ZH, y + Math.sin(a) * r * 0.6))
      }
    }
  }

  unload(i) {
    const z = this.zones.get(i)
    if (!z) return
    this.packed[i] = { c: COLS, r: ROWS, s: encode(z.dust), cl: this.zoneClean[i] }
    this.zones.delete(i)
  }

  // Mini-zonas que se ven en pantalla: [{ i, sx, sy }] (sx, sy = esquina en pantalla)
  visibleTiles() {
    const camX = this.s.px - this.W / 2, camY = this.s.py - this.H / 2
    const out = []
    for (let cy = Math.floor(camY / ZH); cy <= Math.floor((camY + this.H) / ZH); cy++)
      for (let cx = Math.floor(camX / ZW); cx <= Math.floor((camX + this.W) / ZW); cx++)
        out.push({ i: mod(cy, ZONES / MAP_W) * MAP_W + mod(cx, MAP_W), sx: cx * ZW - camX, sy: cy * ZH - camY })
    return out
  }

  // Se quedan cargadas las mini-zonas a tu alrededor (3x3) y las que se ven
  manageZones() {
    const here = zoneAt(this.s.px, this.s.py)
    const keep = new Set(this.visibleTiles().map((t) => t.i))
    for (const [i] of this.zones) if (zoneDist(i, here) > 1 && !keep.has(i)) this.unload(i)
  }

  saveMap() {
    try {
      const z = { ...this.packed }
      for (const [i, zz] of this.zones) z[i] = { c: COLS, r: ROWS, s: encode(zz.dust), cl: this.zoneClean[i] }
      localStorage.setItem(this.mapKey, JSON.stringify({ z, clean: this.zoneClean }))
    } catch {
      /* sin espacio: solo se pierde el detalle del polvo */
    }
  }

  loadMap() {
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    try {
      for (const k of ['barrendero_v2_map', 'barrendero_v3_map']) localStorage.removeItem(k) // mapas antiguos
      const m = JSON.parse(localStorage.getItem(this.mapKey))
      if (!m || m.clean?.length !== ZONES) return
      this.packed = m.z
      this.zoneClean = m.clean
    } catch {
      /* mapa corrupto: empezamos con todo el polvo */
    }
  }

  reset() {
    localStorage.removeItem(this.mapKey)
    this.zones.clear()
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    this.robots = []
    this.s.px = SPAWN.x
    this.s.py = SPAWN.y
    this.s.scene = 'moon'
    this.clearFight()
    this.crystals = []
    this.build.on = false
    this.indexBuilds()
  }

  // Luna nueva: todo el polvo vuelve, con los colores de la siguiente luna
  newMoon() {
    this.zones.clear()
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    for (const b of this.s.bays) b.zone = null
    this.robots = []
    this.particles = []
    this.saveMap()
  }

  // ---------- lógica ----------
  price() {
    return stats.value(this.s.lv.value) * moon(this.s.moon).mult * (this.buffs.gold ? 2 : 1)
  }
  toolRadius() {
    return stats.radius(this.s.lv.size) * (this.buffs.giant ? 1.6 : 1)
  }
  capacity() {
    return stats.capacity(this.s.lv.cap) * (this.buffs.bag ? 3 : 1)
  }
  room() {
    return Math.max(0, this.capacity() - this.s.bucket)
  }
  vehicle() {
    return vehicle(this.s.lv.veh || 0)
  }
  isDone(i) {
    return this.zoneClean[i] >= DONE_AT || this.s.done.includes(i)
  }

  // Barre un círculo en el polvo de una mini-zona (coordenadas locales). Devuelve kg (como mucho `room`).
  sweepDust(dust, x, y, r, pow, room) {
    if (room <= 0) return 0
    const r2 = r * r
    const c0 = Math.max(0, Math.floor((x - r) / CELL)), c1 = Math.min(COLS - 1, Math.floor((x + r) / CELL))
    const r0 = Math.max(0, Math.floor((y - r) / CELL)), r1 = Math.min(ROWS - 1, Math.floor((y + r) / CELL))
    let got = 0
    for (let cy = r0; cy <= r1; cy++) {
      const dy = (cy + 0.5) * CELL - y
      for (let cx = c0; cx <= c1; cx++) {
        const dx = (cx + 0.5) * CELL - x
        const d2 = dx * dx + dy * dy
        if (d2 > r2) continue
        const i = cy * COLS + cx
        const v = dust[i]
        if (v < 0.003) {
          dust[i] = 0
          continue
        }
        const w = Math.min(1, (r - Math.sqrt(d2)) / CELL)
        let take = Math.min(v, (v * pow + 0.01) * w)
        if ((got + take) * UNIT > room) {
          take = room / UNIT - got
          dust[i] -= take
          got += take
          return got * UNIT
        }
        dust[i] -= take
        got += take
      }
    }
    return got * UNIT
  }

  // Barre un círculo en coordenadas del mundo (puede tocar varias mini-zonas a la vez)
  sweepWorld(x, y, r, pow, room) {
    x = mod(x, WORLD_W)
    y = mod(y, WORLD_H)
    let got = 0
    for (let cy = Math.floor((y - r) / ZH); cy <= Math.floor((y + r) / ZH); cy++)
      for (let cx = Math.floor((x - r) / ZW); cx <= Math.floor((x + r) / ZW); cx++) {
        const i = mod(cy, ZONES / MAP_W) * MAP_W + mod(cx, MAP_W)
        const z = this.zone(i)
        const g = this.sweepDust(z.dust, x - cx * ZW, y - cy * ZH, r, pow, room - got)
        if (g > 0) { z.dirty = true; z.cleanDirty = true }
        got += g
      }
    return got
  }

  // Barre una línea con un círculo de radio r. Lo recogido va al bidón.
  sweepLine(x0, y0, x1, y1, r, pow) {
    const dist = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(1, Math.ceil(dist / (r * 0.35)))
    let got = 0
    for (let k = 1; k <= steps; k++) {
      if (this.room() <= 0) { this.shake = 1; break }
      const taken = this.sweepWorld(x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps, r, pow, this.room())
      this.s.bucket += taken
      got += taken
    }
    return got
  }

  // Coloca la herramienta (y el cepillo del vehículo) y barre lo que hayan recorrido
  sweepPlayer() {
    const p = this.pl
    const { px, py } = this.s
    const r = this.toolRadius()
    const veh = this.vehicle()
    const fx = Math.cos(p.a), fy = Math.sin(p.a) // delante
    const rx = -fy, ry = fx // derecha
    let tip
    if (veh.w) tip = { x: px + rx * (BODY_R + r + 6) + fx * 6, y: py + ry * (BODY_R + r + 6) + fy * 6 }
    else {
      const reach = BODY_R + 6 + r
      const sway = p.moving ? Math.sin(p.walk * 0.5) * Math.max(4, r * 0.7) : 0
      tip = { x: px + fx * reach + rx * sway, y: py + fy * reach + ry * sway }
    }
    const bo = brushOffset(veh)
    const brush = veh.w ? { x: px + fx * bo, y: py + fy * bo } : null
    const pow = stats.power(this.s.lv.power)
    // el recorrido se mide con la diferencia más corta (por si acabas de dar la vuelta al mundo)
    const from = (prev, now) => ({ x: now.x - wrapD(now.x - prev.x, WORLD_W), y: now.y - wrapD(now.y - prev.y, WORLD_H) })
    let got = 0
    if (this.tip && p.moving) { const f = from(this.tip, tip); got += this.sweepLine(f.x, f.y, tip.x, tip.y, r, pow) }
    if (brush && this.brush && p.moving) { const f = from(this.brush, brush); got += this.sweepLine(f.x, f.y, brush.x, brush.y, veh.w, pow) }
    this.tip = tip
    this.brush = brush
    if (got > 0) this.s.total += got
    if (got > 0.02 && this.particles.length < 160) {
      const n = Math.min(3, Math.ceil(got * 4))
      for (let k = 0; k < n; k++)
        this.particles.push({ x0: tip.x + (Math.random() - 0.5) * r, y0: tip.y + (Math.random() - 0.5) * r, t: 0, d: 0.45 + Math.random() * 0.3, arc: (Math.random() - 0.5) * 60, s: 1.5 + Math.random() * 1.5 })
    }
  }

  // Teclado: WASD o flechas
  onKey(e, down) {
    if (e.key.toLowerCase() === 'e') {
      if (down) this.ePressed = true
      return
    }
    const k = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', ' ': 'fire' }[e.key.toLowerCase()]
    if (!k) return
    if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault()
    if (down) this.keys.add(k)
    else this.keys.delete(k)
  }

  walk(dt) {
    if (this.s.scene === 'base') return this.walkInterior(dt)
    if (this.s.scene === 'cave') return this.walkCave(dt)
    const K = this.keys
    const p = this.pl
    const dx = (K.has('right') ? 1 : 0) - (K.has('left') ? 1 : 0)
    const dy = (K.has('down') ? 1 : 0) - (K.has('up') ? 1 : 0)
    p.moving = !this.paused && !!(dx || dy)
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 11) // giro suave
      const len = Math.hypot(dx, dy)
      const v = this.vehicle().v * (this.buffs.turbo ? 1.5 : 1) * this.speedMul * dt
      p.walk += dt * 12
      // el mundo da la vuelta: no hay bordes
      this.s.px = mod(this.s.px + (dx / len) * v, WORLD_W)
      this.s.py = mod(this.s.py + (dy / len) * v, WORLD_H)
      this.s.sector = zoneAt(this.s.px, this.s.py)
    }
    this.sweepPlayer()
    // ¿has entrado en la base?
    const d = Math.hypot(wrapD(this.s.px - BASE.x, WORLD_W), wrapD(this.s.py - BASE.y, WORLD_H))
    if (d < BASE.r * 0.8) this.enterBase()
  }

  // ---------- dentro de la base ----------
  enterBase() {
    this.build.on = false
    this.drag = null
    this.s.scene = 'base'
    this.s.ix = ENTRY.x
    this.s.iy = ENTRY.y
    this.pl.a = -Math.PI / 2
    this.clearFight()
    this.tip = this.brush = null
    this.pad = null
  }

  exitBase() {
    this.s.scene = 'moon'
    this.s.px = SPAWN.x
    this.s.py = SPAWN.y
    // si entraste por un telepuerto que sigue en pie, sales por él
    const pad = this.s.viaPad && this.grid.get(this.s.viaPad)
    if (pad?.k === 'telepad') {
      const [x, y] = this.center(pad)
      this.s.px = x
      this.s.py = mod(y + GRID, WORLD_H)
      this.notices.push('Teletransporte: de vuelta a tu telepuerto')
    }
    this.s.viaPad = null
    this.s.sector = zoneAt(this.s.px, this.s.py)
    this.pl.a = Math.PI / 2
    this.tip = this.brush = null
    this.pad = null
  }

  // Dentro de la base vas a pie; al pisar una plataforma se abre su sala
  walkInterior(dt) {
    const K = this.keys
    const p = this.pl
    const s = this.s
    const dx = (K.has('right') ? 1 : 0) - (K.has('left') ? 1 : 0)
    const dy = (K.has('down') ? 1 : 0) - (K.has('up') ? 1 : 0)
    p.moving = !this.paused && !!(dx || dy)
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 11) // giro suave
      const len = Math.hypot(dx, dy)
      p.walk += dt * 12
      const v = 280 * this.speedMul * dt
      const nx = s.ix + (dx / len) * v, ny = s.iy + (dy / len) * v
      // las paredes bloquean: si no cabes, intenta deslizarte en un solo eje
      if (canWalk(nx, ny)) { s.ix = nx; s.iy = ny }
      else if (canWalk(nx, s.iy)) s.ix = nx
      else if (canWalk(s.ix, ny)) s.iy = ny
      if (isExit(s.ix, s.iy)) return this.exitBase()
    }
    const pad = padAt(s.ix, s.iy)
    if (pad && pad !== this.pad) this.padEntered = pad
    this.pad = pad
    if (pad === 'heal') s.hp = Math.min(MAX_HP, s.hp + 50 * dt)
  }

  // Con el menú de la base abierto, el bidón se descarga a "drain" kg/s
  sell(dt) {
    const s = this.s
    this.selling = s.scene === 'base' && this.pad === 'tolva' && s.bucket > 0
    if (!this.selling) {
      if (this.sellAcc > 0) this.flushSell()
      return
    }
    const kg = Math.min(s.bucket, stats.drain(s.lv.drain) * (this.buffs.express ? 5 : 1) * dt)
    s.bucket -= kg
    if (s.bucket < 1e-6) s.bucket = 0
    s.coins += kg * this.price()
    this.stat('sold', kg)
    this.sellAcc = (this.sellAcc || 0) + kg * this.price()
    this.sellFloat -= dt
    if (this.sellFloat <= 0 || s.bucket === 0) this.flushSell()
  }

  flushSell() {
    const tv = ROOMS.find((r) => r.id === 'tolva')
    if (this.sellAcc >= 1) this.floats.push({ base: true, x: tv.px, y: tv.py - 80, t: 0, text: `+${Math.floor(this.sellAcc)}` })
    this.sellAcc = 0
    this.sellFloat = 0.4
  }

  // ---------- combate (en la Luna y en las cuevas) ----------
  dist(x, y) {
    return Math.hypot(wrapD(x - this.s.px, WORLD_W), wrapD(y - this.s.py, WORLD_H))
  }

  // Ratón: clic sobre un robot con carga = cobrarlo; si no, disparar hacia el cursor
  // button: 0 = izquierdo, 2 = derecho (en modo construcción: colocar / quitar)
  mouseDown(sx, sy, button = 0) {
    this.aim = [sx, sy]
    if (this.build.on) {
      if (this.paused) return
      const [gx, gy] = this.cursorTile()
      this.drag = { gx, gy, erase: button === 2 }
      if (button === 2) this.removeBuild(gx, gy)
      else this.placeBuild(gx, gy)
      return
    }
    if (button !== 0) return
    if (this.s.scene === 'moon' && this.clickRobot(sx, sy)) return
    this.firing = true
  }
  mouseUp() {
    this.firing = false
    this.drag = null
  }
  mouseMove(sx, sy) {
    this.aim = [sx, sy]
    if (this.build.on && this.drag && !this.paused) this.dragTo(...this.cursorTile())
  }

  // "Espacio" donde se combate: en la Luna las distancias dan la vuelta al mundo; en la cueva no
  space() {
    const s = this.s
    if (s.scene === 'cave') {
      const cv = this.cave
      return {
        px: s.cx, py: s.cy,
        d: (ax, ay, bx, by) => [bx - ax, by - ay],
        fix: (x, y) => [x, y],
        free: (x, y, r) => caveWalk(cv, x, y, r),
      }
    }
    return {
      px: s.px, py: s.py,
      d: (ax, ay, bx, by) => [wrapD(bx - ax, WORLD_W), wrapD(by - ay, WORLD_H)],
      fix: (x, y) => [mod(x, WORLD_W), mod(y, WORLD_H)],
      free: (x, y) => Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) > BASE.r * 3.5, // no se acercan a la base
    }
  }

  stat(key, n = 1) {
    const st = (this.s.stats ||= {})
    st[key] = (st[key] || 0) + n
  }

  hurt(dmg) {
    if (this.god) return // modo dios (menú de administrador)
    if ((this.s.lv.veh || 0) >= SUPER && this.s.scene === 'moon') return // escudo de la supernave (en la superficie)
    this.s.hp -= dmg
    this.regenWait = 4
    this.hurtFlash = 1
    this.shake = 1
  }

  // Coloca un enemigo cerca de ti en la Luna (los titanes salen poco: son difíciles de encontrar)
  spawnMoonEnemy() {
    const s = this.s
    const r = Math.random()
    const type = r < 0.07 ? 'titan' : r < 0.45 ? 'brute' : 'runner'
    const a = Math.random() * Math.PI * 2, d = 650 + Math.random() * 300
    const x = mod(s.px + Math.cos(a) * d, WORLD_W), y = mod(s.py + Math.sin(a) * d, WORLD_H)
    if (Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) > 900) this.enemies.push(makeEnemy(type, x, y, s.moon))
  }

  killEnemy(e) {
    const T = ENEMIES[e.type]
    const coins = Math.round(T.coins * this.price() * (1 + this.s.moon * 0.5))
    this.s.coins += coins
    this.stat('kills')
    this.stat('kill_' + e.type)
    this.floats.push({ cave: this.s.scene === 'cave', x: e.x, y: e.y - 20, t: 0, text: `+${coins}` })
  }

  killBoss() {
    const s = this.s
    const b = this.boss
    const B = BOSSES[b.i]
    this.boss = null
    this.orbs = []
    this.rings = []
    this.marks = []
    s.bosses = [...(s.bosses || []), b.i]
    this.dropAt = { x: b.x, y: b.y } // la pieza cae donde muere el jefe: hay que ir a cogerla
    const coins = Math.round(400 * this.price() * (1 + s.moon))
    s.coins += coins
    this.stat('bossKills')
    this.floats.push({ cave: true, x: b.x, y: b.y - 40, t: 0, text: `+${coins}` })
    this.notices.push(`¡Has derrotado a ${B.name}! Ha soltado una pieza de la nave: ¡recógela!`)
  }

  updateCombat(dt) {
    const s = this.s
    const sp = this.space()
    const gun = weapon(s.lv.gun)
    // aparecen enemigos: en la Luna al azar, en la cueva los que hay colocados al acercarte
    if (s.scene === 'moon') {
      this.alienTimer -= dt
      if (this.alienTimer <= 0) {
        this.alienTimer = Math.max(1.5, 5 - s.moon * 0.4) * (0.6 + Math.random() * 0.8)
        if (this.enemies.length < Math.min(14, 4 + s.moon * 2)) this.spawnMoonEnemy()
      }
    } else {
      this.cave.spawns.forEach((p, k) => {
        // durante la pelea con el jefe no entran enemigos de fuera (solo los que llama él)
        if (this.boss || this.caveSpawned.has(k) || Math.hypot(p.x - sp.px, p.y - sp.py) > 650) return
        this.caveSpawned.add(k)
        this.enemies.push(makeEnemy(p.type, p.x, p.y, s.moon))
      })
    }
    // enemigos: van a por ti y te pegan al tocarte
    for (const e of this.enemies) {
      const T = ENEMIES[e.type]
      const [dx, dy] = sp.d(e.x, e.y, sp.px, sp.py)
      const d = Math.hypot(dx, dy)
      e.a = Math.atan2(dy, dx)
      e.hit = Math.max(0, e.hit - dt)
      e.cd -= dt
      if (d < 1600 && d > T.r + BODY_R - 4) {
        const v = T.v * dt
        const [nx, ny] = sp.fix(e.x + Math.cos(e.a) * v, e.y + Math.sin(e.a) * v)
        if (sp.free(nx, ny, T.r)) { e.x = nx; e.y = ny }
        else {
          // rodea el obstáculo
          const [ax, ay] = sp.fix(e.x + Math.cos(e.a + 1.2) * v, e.y + Math.sin(e.a + 1.2) * v)
          if (sp.free(ax, ay, T.r)) { e.x = ax; e.y = ay }
        }
      }
      if (d < T.r + BODY_R + 2 && e.cd <= 0) {
        e.cd = T.hitCd
        this.hurt(T.dmg)
      }
    }
    // jefe
    if (this.boss) {
      const b = this.boss
      const A = this.cave.arena
      updateBoss(b, dt, {
        px: sp.px, py: sp.py, arena: A,
        shoot: (x, y, a, speed, r, dmg, color) => this.orbs.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, dmg: dmg * BOSS_DMG, color, life: 4 }),
        ring: (x, y, max, speed, dmg, color) => this.rings.push({ x, y, r: 10, max, speed, dmg: dmg * BOSS_DMG, color, hit: false }),
        mark: (x, y, r, delay, dmg, color) => this.marks.push({ x, y, r, t: delay, total: delay, dmg: dmg * BOSS_DMG, color }),
        spawn: (type, x, y) => { if (this.enemies.length < 12 && caveWalk(this.cave, x, y, 12)) this.enemies.push(makeEnemy(type, x, y, s.moon)) },
      })
      b.cd = (b.cd || 0) - dt
      if (Math.hypot(b.x - sp.px, b.y - sp.py) < BOSSES[b.i].r + BODY_R && b.cd <= 0) { b.cd = 1; this.hurt(CONTACT_DMG) }
    }
    for (const o of this.orbs) {
      o.x += o.vx * dt
      o.y += o.vy * dt
      o.life -= dt
      if (!caveWalk(this.cave, o.x, o.y, 0)) o.life = 0
      else if (Math.hypot(o.x - sp.px, o.y - sp.py) < o.r + BODY_R - 2) { o.life = 0; this.hurt(o.dmg) }
    }
    this.orbs = this.orbs.filter((o) => o.life > 0)
    for (const w of this.rings) {
      w.r += w.speed * dt
      if (!w.hit && Math.abs(Math.hypot(w.x - sp.px, w.y - sp.py) - w.r) < 20) { w.hit = true; this.hurt(w.dmg) }
    }
    this.rings = this.rings.filter((w) => w.r < w.max)
    for (const m of this.marks) {
      m.t -= dt
      if (m.t <= 0 && Math.hypot(m.x - sp.px, m.y - sp.py) < m.r + BODY_R * 0.5) this.hurt(m.dmg)
    }
    this.marks = this.marks.filter((m) => m.t > 0)
    // vida: se recupera sola si llevas un rato sin recibir daño
    this.regenWait -= dt
    if (this.regenWait <= 0) s.hp = Math.min(MAX_HP, s.hp + 4 * dt)
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2)
    if (s.hp <= 0) {
      s.hp = MAX_HP
      s.bucket = 0
      this.stat('deaths')
      this.notices.push('¡Te han derrotado! Pierdes el polvo del bidón y vuelves a la base')
      if (s.scene === 'cave') this.exitCave()
      this.enterBase()
      return
    }
    // disparar: ratón (apuntas tú) o espacio (apunta al enemigo más cercano). Balas ilimitadas, pero despacio.
    this.fireCd -= dt
    const wantFire = !this.build.on && (this.firing || this.keys.has('fire'))
    if (gun.dmg > 0) {
      let target = null
      if (this.firing && this.aim) target = Math.atan2(this.aim[1] - this.H / 2, this.aim[0] - this.W / 2)
      else {
        let best = 700
        const cands = [...this.enemies, ...(this.boss ? [this.boss] : [])]
        for (const e of cands) {
          const [dx, dy] = sp.d(sp.px, sp.py, e.x, e.y)
          const d = Math.hypot(dx, dy)
          if (d < best) { best = d; target = Math.atan2(dy, dx) }
        }
      }
      this.aimA = target ?? this.pl.a
      if (wantFire && this.fireCd <= 0) {
        this.fireCd = 1 / gun.rate
        for (let i = 0; i < gun.shots; i++) {
          const a = this.aimA + (gun.shots > 1 ? (i / (gun.shots - 1) - 0.5) * gun.spread * 2 : 0)
          this.bullets.push({ x: sp.px + Math.cos(a) * 20, y: sp.py + Math.sin(a) * 20, a, life: 1.1, dmg: gun.dmg, pierce: gun.pierce, hits: new Set(), color: gun.color, speed: gun.speed })
        }
      }
    } else if (wantFire && this.fireCd <= 0) {
      this.fireCd = 2
      this.notices.push('No tienes arma: cómprala en la Armería de la base')
    }
    if (s.scene === 'moon') this.updateTurrets(dt)
    for (const b of this.bullets) {
      ;[b.x, b.y] = sp.fix(b.x + Math.cos(b.a) * b.speed * dt, b.y + Math.sin(b.a) * b.speed * dt)
      b.life -= dt
      if (s.scene === 'cave' && !caveWalk(this.cave, b.x, b.y, 0)) { b.life = 0; continue }
      for (const e of this.enemies) {
        if (e.hp <= 0 || b.hits.has(e)) continue
        const [dx, dy] = sp.d(b.x, b.y, e.x, e.y)
        if (Math.hypot(dx, dy) < ENEMIES[e.type].r + 4) {
          e.hp -= b.dmg
          e.hit = 0.15
          b.hits.add(e)
          if (e.hp <= 0.001) this.killEnemy(e)
          if (!b.pierce) { b.life = 0; break }
        }
      }
      const boss = this.boss
      if (b.life > 0 && boss && !b.hits.has(boss) && Math.hypot(boss.x - b.x, boss.y - b.y) < BOSSES[boss.i].r + 4) {
        boss.hp -= b.dmg
        boss.hit = 0.15
        b.hits.add(boss)
        if (!b.pierce) b.life = 0
        if (boss.hp <= 0) this.killBoss()
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0)
    this.enemies = this.enemies.filter((e) => e.hp > 0.001 && (s.scene === 'cave' || this.dist(e.x, e.y) < 1800))
    // cristales lunares (solo en la superficie): aparecen cerca y dan monedas
    if (s.scene !== 'moon') return
    this.crystalTimer -= dt
    if (this.crystalTimer <= 0) {
      this.crystalTimer = 5 + Math.random() * 5
      if (this.crystals.length < 6) {
        const a = Math.random() * Math.PI * 2, d = 350 + Math.random() * 600
        this.crystals.push({ x: mod(s.px + Math.cos(a) * d, WORLD_W), y: mod(s.py + Math.sin(a) * d, WORLD_H) })
      }
    }
    for (const c of this.crystals) {
      if (this.dist(c.x, c.y) < 28) {
        const coins = Math.max(10, Math.round(this.capacity() * this.price() * 0.4))
        s.coins += coins
        c.taken = true
        this.stat('crystals')
        this.floats.push({ x: c.x, y: c.y - 20, t: 0, text: `+${coins}` })
      }
    }
    this.crystals = this.crystals.filter((c) => !c.taken && this.dist(c.x, c.y) < 2200)
  }

  clearFight() {
    this.enemies = []
    this.bullets = []
    this.orbs = []
    this.rings = []
    this.marks = []
    this.boss = null
    this.dropAt = null
  }

  // ---------- cuevas ----------
  caveXY(c) {
    return [zoneX(c.zone) + c.fx * ZW, zoneY(c.zone) + c.fy * ZH]
  }

  // En la Luna: descubrir bocas de cueva al barrer y avisar si estás encima
  checkCaves() {
    const s = this.s
    this.prompt = null
    CAVES.forEach((c, i) => {
      const [x, y] = this.caveXY(c)
      if (!s.caves.includes(i)) {
        const z = this.zones.get(c.zone)
        const clean = this.isDone(c.zone) || (z && this.dustAround(z.dust, c.fx * ZW, c.fy * ZH, MOUTH_R * 0.8) < 0.35)
        if (!clean) return
        s.caves.push(i)
        this.notices.push('¡Has descubierto la boca de una cueva!')
      }
      if (this.dist(x, y) < MOUTH_R) {
        const light = this.vehicle().light || 0
        this.prompt = light ? { text: 'Pulsa E para entrar en la cueva', ok: true, cave: i } : { text: 'Está oscuro: necesitas una nave con luz (Aerodeslizador o mejor)', ok: false }
      }
    })
  }

  loadCave(i) {
    this.cave = generateCave(CAVES[i].seed)
    this.caveTiles = new Map()
    this.caveSpawned = new Set()
    this.clearFight()
  }

  enterCave(i) {
    const s = this.s
    s.scene = 'cave'
    s.cave = i
    this.loadCave(i)
    s.cx = this.cave.start.x
    s.cy = this.cave.start.y + 40
    this.pl.a = Math.PI / 2
    this.tip = this.brush = null
  }

  exitCave() {
    const s = this.s
    const [x, y] = this.caveXY(CAVES[s.cave])
    s.scene = 'moon'
    s.px = x
    s.py = y + MOUTH_R * 1.6
    s.sector = zoneAt(s.px, s.py)
    this.pl.a = Math.PI / 2
    this.cave = null
    this.caveTiles = null
    this.clearFight()
    this.tip = this.brush = null
  }

  // Pieza que espera en el suelo (jefe derrotado pero pieza sin recoger)
  partDrop() {
    const s = this.s
    if (s.scene !== 'cave' || !this.cave) return null
    const B = BOSSES[CAVES[s.cave].boss]
    if (!(s.bosses || []).includes(CAVES[s.cave].boss) || s.parts.includes(B.part)) return null
    const at = this.dropAt || this.cave.arena
    return { id: B.part, x: at.x, y: at.y }
  }

  // Dentro de la cueva vas en tu nave (más despacio) y las paredes bloquean.
  // Durante la pelea con el jefe no puedes salir de la arena.
  walkCave(dt) {
    const K = this.keys
    const p = this.pl
    const s = this.s
    const cv = this.cave
    const A = cv.arena
    const ok = (x, y) => caveWalk(cv, x, y) && (!this.boss || Math.hypot(x - A.x, y - A.y) < A.r - 18)
    // si estás dentro de la roca (p. ej. partida guardada con una versión antigua), vuelves a la entrada
    if (!caveWalk(cv, s.cx, s.cy)) { s.cx = cv.start.x; s.cy = cv.start.y + 40 }
    const dx = (K.has('right') ? 1 : 0) - (K.has('left') ? 1 : 0)
    const dy = (K.has('down') ? 1 : 0) - (K.has('up') ? 1 : 0)
    p.moving = !this.paused && !!(dx || dy)
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 9) // giro suave
      const len = Math.hypot(dx, dy)
      const v = Math.min(360, this.vehicle().v * 0.5) * this.speedMul * dt
      const nx = s.cx + (dx / len) * v, ny = s.cy + (dy / len) * v
      if (ok(nx, ny)) { s.cx = nx; s.cy = ny }
      else if (ok(nx, s.cy)) s.cx = nx
      else if (ok(s.cx, ny)) s.cy = ny
    }
    // cofres con dinero
    cv.chests.forEach((c, k) => {
      const key = `${s.cave}-${k}`
      if (s.caveLoot.includes(key) || Math.hypot(s.cx - c.x, s.cy - c.y) > 36) return
      s.caveLoot.push(key)
      const coins = Math.max(150, Math.round(this.capacity() * this.price() * 4 + 100 * (1 + s.moon)))
      s.coins += coins
      this.stat('chests')
      this.floats.push({ cave: true, x: c.x, y: c.y - 24, t: 0, text: `+${coins}` })
      this.notices.push(`¡Cofre! +${coins} monedas`)
    })
    // pieza que soltó el jefe
    const drop = this.partDrop()
    if (drop && Math.hypot(s.cx - drop.x, s.cy - drop.y) < 40) {
      s.parts.push(drop.id)
      this.dropAt = null
      const pt = PARTS.find((q) => q.id === drop.id)
      this.notices.push(`¡Pieza recogida: ${pt.name}! (${s.parts.length}/${PARTS.length})`)
    }
    // entrar en la arena del jefe
    const bi = CAVES[s.cave].boss
    if (!this.boss && !(s.bosses || []).includes(bi) && Math.hypot(s.cx - A.x, s.cy - A.y) < A.r - 90) {
      const a = Math.atan2(s.cy - A.y, s.cx - A.x) + Math.PI
      this.boss = makeBoss(bi, A.x + Math.cos(a) * A.r * 0.4, A.y + Math.sin(a) * A.r * 0.4)
      this.enemies = []
      this.notices.push(`¡JEFE: ${BOSSES[bi].name}!`)
    }
    this.prompt = Math.hypot(s.cx - cv.start.x, s.cy - cv.start.y) < 80 ? { text: 'Pulsa E para salir de la cueva', ok: true } : null
  }

  // ---------- construcción ----------
  // Índice casilla → estructura (apunta a los mismos objetos que s.builds)
  indexBuilds() {
    this.grid = new Map(this.s.builds.map((b) => [gkey(b.gx, b.gy), b]))
  }

  center(b) {
    return [b.gx * GRID + GRID / 2, b.gy * GRID + GRID / 2]
  }

  // ¿La casilla cae encima de la base? (no se construye ahí; una cinta que entra, vende)
  intoBase(gx, gy) {
    const x = mod(gx, GW) * GRID + GRID / 2, y = mod(gy, GH) * GRID + GRID / 2
    return Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) < NO_BUILD
  }

  // Casilla bajo el ratón (o la tuya si aún no has movido el ratón)
  cursorTile() {
    const [sx, sy] = this.aim ?? [this.W / 2, this.H / 2]
    return [mod(Math.floor((this.s.px + sx - this.W / 2) / GRID), GW), mod(Math.floor((this.s.py + sy - this.H / 2) / GRID), GH)]
  }

  toggleBuild() {
    if (this.s.scene !== 'moon') {
      this.notices.push('Solo puedes construir en la superficie de la Luna')
      return
    }
    this.build.on = !this.build.on
    this.drag = null
    this.firing = false
  }

  selectBuild(id) {
    if (buildById(id)) this.build.sel = id
  }

  // R: gira la estructura que hay bajo el ratón o, si no hay ninguna, la que vas a colocar
  rotateBuild() {
    const b = this.build.on && this.grid.get(gkey(...this.cursorTile()))
    if (b) b.d = (b.d + 1) % 4
    else this.build.dir = (this.build.dir + 1) % 4
  }

  buildMsg(text) {
    if (this.buildMsgCd <= 0) { this.notices.push(text); this.buildMsgCd = 1.5 }
    return false
  }

  placeBuild(gx, gy) {
    const s = this.s
    const k = this.build.sel
    gx = mod(gx, GW); gy = mod(gy, GH)
    const key = gkey(gx, gy)
    if (this.grid.has(key)) return false
    if (this.intoBase(gx, gy)) return this.buildMsg('Ahí está la base: construye un poco más lejos')
    const c = buildCost(k, s.builds.filter((b) => b.k === k).length)
    if (s.coins < c) return this.buildMsg(`Te faltan monedas: ${buildById(k).name} cuesta ${fmt(c)}`)
    s.coins -= c
    const b = { k, gx, gy, d: this.build.dir, paid: c, store: 0, item: null }
    s.builds.push(b)
    this.grid.set(key, b)
    this.stat('built')
    return true
  }

  // Quitar devuelve la mitad de lo que costó (el polvo que llevara se pierde)
  removeBuild(gx, gy) {
    const s = this.s
    const b = this.grid.get(gkey(gx, gy))
    if (!b) return
    const refund = Math.floor((b.paid || 0) * 0.5)
    s.coins += refund
    s.builds = s.builds.filter((o) => o !== b)
    this.grid.delete(gkey(gx, gy))
    const [x, y] = this.center(b)
    if (refund > 0) this.floats.push({ x, y: y - 20, t: 0, text: `+${fmt(refund)}` })
  }

  // Arrastrar: con cintas, se coloca una fila que se orienta sola según el recorrido
  dragTo(gx, gy) {
    const d = this.drag
    let cx = d.gx, cy = d.gy
    for (let guard = 0; guard < 80 && (cx !== gx || cy !== gy); guard++) {
      const ddx = wrapD(gx - cx, GW), ddy = wrapD(gy - cy, GH)
      const dir = Math.abs(ddx) >= Math.abs(ddy) ? (ddx > 0 ? 0 : 2) : ddy > 0 ? 1 : 3
      const nx = mod(cx + DX[dir], GW), ny = mod(cy + DY[dir], GH)
      if (d.erase) this.removeBuild(nx, ny)
      else if (this.build.sel === 'belt') {
        const prev = this.grid.get(gkey(cx, cy))
        if (prev?.k === 'belt') prev.d = dir
        this.build.dir = dir
        const next = this.grid.get(gkey(nx, ny))
        if (next?.k === 'belt') next.d = dir
        else this.placeBuild(nx, ny)
      }
      cx = nx; cy = ny
    }
    d.gx = cx; d.gy = cy
  }

  pack() {
    return Math.max(5, this.capacity() * 0.25) // kg que caben en un saco
  }

  drillRate() {
    return Math.max(0.6, stats.capacity(this.s.lv.cap) * 0.04) // kg/s de cada perforadora
  }

  // Pasa `kg` de la estructura b a la casilla a la que mira. Devuelve true si se ha podido.
  pushFrom(b, kg) {
    const nx = b.gx + DX[b.d], ny = b.gy + DY[b.d]
    if (this.intoBase(nx, ny)) { this.sellBelt(kg); return true }
    const nb = this.grid.get(gkey(nx, ny))
    if (!nb) return false
    if (nb.k === 'belt' && !nb.item) { nb.item = { kg, p: 0, tick: this.beltTick }; return true }
    if (nb.k === 'hopper') { nb.store = (nb.store || 0) + kg; return true }
    return false
  }

  sellBelt(kg) {
    const v = kg * this.price()
    this.s.coins += v
    this.stat('sold', kg)
    this.stat('beltSold', kg)
    this.beltAcc += v
  }

  updateBuilds(dt) {
    const s = this.s
    this.buildMsgCd -= dt
    if (this.build.on && s.scene !== 'moon') { this.build.on = false; this.drag = null }
    if (!s.builds.length) return
    this.beltTick = (this.beltTick || 0) + 1
    const pack = this.pack(), cap = pack * 4
    for (const b of s.builds) {
      if (!PRODUCERS.has(b.k)) continue
      const [x, y] = this.center(b)
      if (b.k === 'hopper') {
        // te pones encima y el bidón se vacía en el buzón
        b.busy = s.scene === 'moon' && s.bucket > 0 && this.dist(x, y) < HOPPER_NEAR
        if (b.busy) {
          const kg = Math.min(s.bucket, stats.drain(s.lv.drain) * 1.5 * (this.buffs.express ? 5 : 1) * dt)
          s.bucket -= kg
          if (s.bucket < 1e-6) s.bucket = 0
          b.store = (b.store || 0) + kg
        }
      } else if (b.k === 'drill') b.store = Math.min(cap, (b.store || 0) + this.drillRate() * dt)
      else if (b.k === 'vacuum' && this.zones.has(zoneAt(x, y))) {
        // aspira a golpes en puntos al azar de su círculo (solo si su zona está cargada)
        b.acc = (b.acc || 0) + dt
        for (; b.acc >= 0.1; b.acc -= 0.1) {
          const room = cap - (b.store || 0)
          if (room <= 0) { b.acc = 0; break }
          const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * VAC_R
          const got = this.sweepWorld(x + Math.cos(a) * r, y + Math.sin(a) * r, 16, 0.8, room)
          b.store = (b.store || 0) + got
          s.total += got
        }
      }
      b.cd = (b.cd || 0) - dt
      if (b.store > 0.001 && b.cd <= 0) {
        const kg = Math.min(b.store, pack)
        if (this.pushFrom(b, kg)) { b.store -= kg; b.cd = 0.3 } else b.cd = 0.15
      }
    }
    // los sacos avanzan por las cintas; si la siguiente está ocupada, esperan
    for (const b of s.builds) {
      const it = b.k === 'belt' && b.item
      if (!it || it.tick === this.beltTick) continue
      it.p += dt * BELT_V
      if (it.p >= 1) {
        if (this.pushFrom(b, it.kg)) b.item = null
        else it.p = 1
      }
    }
    this.beltFlush -= dt
    if (this.beltFlush <= 0) {
      this.beltFlush = 0.7
      if (this.beltAcc >= 1 && s.scene === 'moon') this.floats.push({ x: BASE.x, y: BASE.y - BASE.r * 1.5, t: 0, text: `+${fmt(this.beltAcc)}` })
      this.beltAcc = 0
    }
  }

  // Torretas: apuntan al alien más cercano a su alcance y disparan con el daño de tu arma
  updateTurrets(dt) {
    const dmg = Math.max(1, weapon(this.s.lv.gun).dmg)
    for (const b of this.s.builds) {
      if (b.k !== 'turret') continue
      const [x, y] = this.center(b)
      if (this.dist(x, y) > 1800) continue
      b.cd = (b.cd || 0) - dt
      b.flash = Math.max(0, (b.flash || 0) - dt)
      let best = TURRET_R, tgt = null
      for (const e of this.enemies) {
        const dx = wrapD(e.x - x, WORLD_W), dy = wrapD(e.y - y, WORLD_H)
        const d = Math.hypot(dx, dy)
        if (d < best) { best = d; tgt = Math.atan2(dy, dx) }
      }
      if (tgt === null) { b.aim = (b.aim || 0) + dt * 0.6; continue }
      b.aim = tgt
      if (b.cd <= 0) {
        b.cd = 0.9
        b.flash = 0.08
        this.bullets.push({ x: mod(x + Math.cos(tgt) * 22, WORLD_W), y: mod(y + Math.sin(tgt) * 22, WORLD_H), a: tgt, life: 0.55, dmg, pierce: false, hits: new Set(), color: '#fb923c', speed: 750 })
      }
    }
  }

  // Avisos al pisar un telepuerto o un buzón
  checkBuildPrompts() {
    if (this.prompt) return
    const s = this.s
    const gx = Math.floor(s.px / GRID), gy = Math.floor(s.py / GRID)
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        const b = this.grid.get(gkey(gx + dx, gy + dy))
        if (!b) continue
        const d = this.dist(...this.center(b))
        if (b.k === 'telepad' && d < PAD_NEAR) {
          this.prompt = { text: 'Pulsa E para teletransportarte a la base', ok: true, pad: gkey(b.gx, b.gy) }
          return
        }
        if (b.k === 'hopper' && d < HOPPER_NEAR) this.prompt = { text: s.bucket > 0 ? 'Descargando el bidón en el buzón…' : 'Buzón: vuelve con el bidón lleno', ok: false }
      }
  }

  drawBuilds(g, t, P) {
    const builds = this.s.builds
    if (!builds.length) return
    const cap = this.pack() * 4
    const vis = []
    for (const b of builds) {
      const [sx, sy] = this.toScreen(...this.center(b))
      if (this.onScreen(sx, sy, b.k === 'vacuum' ? VAC_R + 20 : 60)) vis.push([b, sx, sy])
    }
    // radio de los aspiradores (debajo de todo)
    g.save()
    g.strokeStyle = 'rgba(56,189,248,0.3)'; g.lineWidth = 2; g.setLineDash([8, 10]); g.lineDashOffset = t * 25
    for (const [b, sx, sy] of vis) if (b.k === 'vacuum') { g.beginPath(); g.arc(sx, sy, VAC_R, 0, Math.PI * 2); g.stroke() }
    g.restore()
    for (const [b, sx, sy] of vis) if (b.k === 'belt') drawBuild(g, 'belt', sx, sy, b.d, t, b)
    for (const [b, sx, sy] of vis) if (b.k === 'belt' && b.item) drawSack(g, sx + DX[b.d] * b.item.p * GRID, sy + DY[b.d] * b.item.p * GRID, P.dust)
    for (const [b, sx, sy] of vis) if (b.k !== 'belt') drawBuild(g, b.k, sx, sy, b.d, t, b, PRODUCERS.has(b.k) ? (b.store || 0) / cap : 0)
  }

  // Modo construcción: cuadrícula, fantasma de lo que vas a colocar y su precio
  drawGhost(g, t) {
    const [gx, gy] = this.cursorTile()
    const [sx, sy] = this.toScreen(gx * GRID + GRID / 2, gy * GRID + GRID / 2)
    const h = GRID / 2
    g.strokeStyle = 'rgba(148,163,184,0.16)'; g.lineWidth = 1
    for (let i = -5; i <= 6; i++) {
      g.beginPath(); g.moveTo(sx - h + i * GRID, sy - h - 5 * GRID); g.lineTo(sx - h + i * GRID, sy - h + 6 * GRID); g.stroke()
      g.beginPath(); g.moveTo(sx - h - 5 * GRID, sy - h + i * GRID); g.lineTo(sx - h + 6 * GRID, sy - h + i * GRID); g.stroke()
    }
    const k = this.build.sel
    const B = buildById(k)
    const occ = this.grid.get(gkey(gx, gy))
    const c = buildCost(k, this.s.builds.filter((b) => b.k === k).length)
    const ok = !occ && !this.intoBase(gx, gy) && this.s.coins >= c
    let label
    if (occ) {
      label = `${buildById(occ.k).name} · clic derecho: quitar (+${fmt((occ.paid || 0) * 0.5)})`
      g.strokeStyle = '#fbbf24'
    } else {
      g.globalAlpha = 0.6
      drawBuild(g, k, sx, sy, this.build.dir, t)
      g.globalAlpha = 1
      if (k === 'turret' || k === 'vacuum') {
        g.save(); g.strokeStyle = k === 'turret' ? 'rgba(248,113,113,0.6)' : 'rgba(56,189,248,0.6)'; g.lineWidth = 2; g.setLineDash([6, 8])
        g.beginPath(); g.arc(sx, sy, k === 'turret' ? TURRET_R : VAC_R, 0, Math.PI * 2); g.stroke(); g.restore()
      }
      if (k !== 'turret' && k !== 'telepad') {
        // flecha de la dirección de salida
        g.save(); g.translate(sx, sy); g.rotate((this.build.dir * Math.PI) / 2)
        g.fillStyle = ok ? '#4ade80' : '#f87171'
        g.beginPath(); g.moveTo(h + 14, 0); g.lineTo(h + 4, -7); g.lineTo(h + 4, 7); g.closePath(); g.fill()
        g.restore()
      }
      label = `${B.name} · ${fmt(c)}`
      g.strokeStyle = ok ? '#4ade80' : '#f87171'
    }
    g.lineWidth = 2
    g.strokeRect(sx - h, sy - h, GRID, GRID)
    g.font = '700 12px "Chakra Petch", system-ui'
    g.textAlign = 'center'
    const text = label.toUpperCase()
    const w = g.measureText(text).width + 16
    plate(g, sx, sy + h + 8, w, 20, 'rgba(15,23,42,0.92)', occ ? '#fbbf24' : ok ? '#4ade80' : '#f87171')
    g.fillStyle = '#fff'
    g.fillText(text, sx, sy + h + 22)
  }

  // ---------- administrador (pruebas) ----------
  adminSpawn(type) {
    const sp = this.space()
    const a = Math.random() * Math.PI * 2
    for (let k = 0; k < 20; k++) {
      const [x, y] = sp.fix(sp.px + Math.cos(a + k) * 260, sp.py + Math.sin(a + k) * 260)
      if (this.s.scene === 'moon' || caveWalk(this.cave, x, y, 20)) return this.enemies.push(makeEnemy(type, x, y, this.s.moon))
    }
  }

  adminKillAll() {
    for (const e of this.enemies) this.killEnemy(e)
    this.enemies = []
    if (this.boss) this.killBoss()
  }

  // Deja la mini-zona donde estás limpia al 100 %
  adminCleanHere() {
    if (this.s.scene !== 'moon') return
    const i = zoneAt(this.s.px, this.s.py)
    const z = this.zone(i)
    z.dust.fill(0)
    z.dirty = true
    this.zoneClean[i] = 1
  }

  adminCompleteMoon() {
    this.s.done = Array.from({ length: ZONES }, (_, i) => i)
    this.zoneClean = new Array(ZONES).fill(1)
    for (const [, z] of this.zones) { z.dust.fill(0); z.dirty = true }
  }

  // kind: 'base' | 'mouth' | 'cave' | 'boss'; i = número de cueva
  adminTeleport(kind, i = 0) {
    const s = this.s
    if (s.scene === 'cave' && kind !== 'boss' && kind !== 'cave') this.exitCave()
    if (s.scene === 'base') this.exitBase()
    if (kind === 'base') { s.px = SPAWN.x; s.py = SPAWN.y }
    else if (kind === 'mouth') {
      const [x, y] = this.caveXY(CAVES[i])
      s.px = x; s.py = y + MOUTH_R * 1.6
      if (!s.caves.includes(i)) s.caves.push(i)
    } else {
      if (s.scene !== 'cave' || s.cave !== i) this.enterCave(i)
      if (kind === 'boss') { const A = this.cave.arena; s.cx = A.x; s.cy = A.y + A.r - 130 }
    }
    s.sector = zoneAt(s.px, s.py)
    this.tip = this.brush = null
  }

  // ---------- eventos ----------
  updateEvents(dt) {
    for (const id in this.buffs) {
      this.buffs[id] -= dt
      if (this.buffs[id] <= 0) {
        delete this.buffs[id]
        this.notices.push(`Se acabó: ${kindById(id).name}`)
      }
    }
    if (this.event) {
      const e = this.event
      e.ttl -= dt
      const wx = zoneX(e.zone) + e.x, wy = zoneY(e.zone) + e.y
      const near = (q) => q && Math.hypot(wrapD(q.x - wx, WORLD_W), wrapD(q.y - wy, WORLD_H)) < 34
      if (e.ttl <= 0) {
        this.event = null
        this.notices.push('El regalo ha desaparecido…')
      } else if (near({ x: this.s.px, y: this.s.py }) || near(this.tip)) this.claimEvent()
      return
    }
    if (this.s.scene !== 'moon') return // los regalos solo salen en la superficie
    this.eventTimer -= dt
    if (this.eventTimer <= 0) this.spawnEvent()
  }

  spawnEvent() {
    const here = zoneAt(this.s.px, this.s.py)
    const near = Array.from({ length: ZONES }, (_, i) => i).filter((i) => zoneDist(i, here) <= 2)
    const zone = near[Math.floor(Math.random() * near.length)]
    let x, y
    do {
      x = ZW * (0.1 + Math.random() * 0.8)
      y = ZH * (0.1 + Math.random() * 0.8)
    } while (zone === START_ZONE && Math.hypot(x - ZW / 2, y - ZH / 2) < BASE.r * 3)
    this.event = { zone, x, y, kind: pickKind().id, ttl: EVENT_TTL }
    this.eventTimer = EVENT_GAP[0] + Math.random() * (EVENT_GAP[1] - EVENT_GAP[0])
    this.notices.push('¡Ha aparecido un regalo cerca! Míralo en el mapa')
  }

  claimEvent() {
    const e = this.event
    const k = kindById(e.kind)
    this.event = null
    if (k.id === 'chest') {
      const coins = Math.max(50, this.capacity() * this.price() * 3)
      this.s.coins += coins
      this.floats.push({ x: zoneX(e.zone) + e.x, y: zoneY(e.zone) + e.y - 30, t: 0, text: `+${Math.floor(coins)}` })
      this.notices.push(`${k.name}: +${Math.floor(coins)} monedas`)
    } else {
      this.buffs[k.id] = (this.buffs[k.id] || 0) + k.dur
      this.notices.push(`¡${k.name}! ${k.desc} durante ${k.dur} s`)
    }
  }

  // ---------- robots ----------
  // Cada robot trabaja en la mini-zona sin terminar más cercana a ti que no tenga ya otro robot
  assignZones() {
    const s = this.s
    const here = zoneAt(s.px, s.py)
    const free = Array.from({ length: ZONES }, (_, i) => i)
      .filter((i) => !this.isDone(i))
      .sort((a, b) => zoneDist(a, here) - zoneDist(b, here))
    s.bays.forEach((b, i) => {
      if (b.model < 0) return
      if (b.zone != null && !this.isDone(b.zone)) return
      const taken = new Set(s.bays.filter((o, j) => j !== i && o.model >= 0).map((o) => o.zone))
      b.zone = free.find((z) => !taken.has(z)) ?? free[0] ?? here
    })
  }

  // Se simulan de verdad los robots cuya mini-zona está cargada; los demás, en segundo plano
  syncRobots() {
    const bays = this.s.bays
    this.robots = this.robots.filter((rb) => bays[rb.bay]?.model >= 0 && bays[rb.bay].zone === rb.zone && this.zones.has(rb.zone))
    bays.forEach((b, i) => {
      if (b.model < 0 || b.zone == null || !this.zones.has(b.zone) || this.robots.some((rb) => rb.bay === i)) return
      this.robots.push({ bay: i, zone: b.zone, x: Math.random() * ZW, y: Math.random() * ZH, a: Math.random() * 6.28, da: 0, turn: 0, tx: null, ty: null, retarget: 0, k: 1 })
    })
  }

  dustAround(dust, x, y, r) {
    let sum = 0, n = 0
    for (const [ox, oy] of PROBE) {
      const cx = Math.floor((x + ox * r) / CELL), cy = Math.floor((y + oy * r) / CELL)
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) continue
      sum += dust[cy * COLS + cx]
      n++
    }
    return n ? sum / n : 0
  }

  // Elige hacia dónde ir: un sitio con polvo, cerca y delante, lejos de los objetivos de los otros robots
  pickTarget(rb, m, dust) {
    let best = null, bestScore = 0.015
    for (let k = 0; k < 60; k++) {
      const near = k < 30
      const x = near ? rb.x + Math.cos(rb.a) * m.r * 3 + (Math.random() - 0.5) * m.r * 8 : Math.random() * ZW
      const y = near ? rb.y + Math.sin(rb.a) * m.r * 3 + (Math.random() - 0.5) * m.r * 8 : Math.random() * ZH
      if (x < 0 || y < 0 || x > ZW || y > ZH) continue
      let score = this.dustAround(dust, x, y, m.r * 0.4) / (1 + Math.hypot(x - rb.x, y - rb.y) / (m.r * 10))
      score *= 0.55 + 0.45 * Math.cos(Math.atan2(y - rb.y, x - rb.x) - rb.a)
      for (const o of this.robots) if (o !== rb && o.zone === rb.zone && o.tx !== null && Math.hypot(o.tx - x, o.ty - y) < m.r * 2.5) score *= 0.3
      if (rb.zone === START_ZONE && Math.hypot(x - ZW / 2, y - ZH / 2) < BASE.r * 2.6) score *= 0.1
      if (score > bestScore) { bestScore = score; best = [x, y] }
    }
    if (best) [rb.tx, rb.ty] = best
    else rb.tx = rb.ty = null
    rb.retarget = 4 + Math.random() * 2
  }

  updateRobots(dt) {
    const s = this.s
    const turbo = this.buffs.turbo ? 2 : 1
    for (const rb of this.robots) {
      const b = s.bays[rb.bay]
      const m = ROBOTS[b.model]
      if (b.load >= m.tank) continue // lleno: espera a volver a la base
      const z = this.zones.get(rb.zone)
      rb.retarget -= dt
      const arrived = rb.tx !== null && Math.hypot(rb.tx - rb.x, rb.ty - rb.y) < m.r * 0.3
      if (rb.tx === null || arrived || rb.retarget <= 0 || this.dustAround(z.dust, rb.tx, rb.ty, m.r * 0.4) < 0.02) this.pickTarget(rb, m, z.dust)
      if (rb.tx !== null) {
        let d = Math.atan2(rb.ty - rb.y, rb.tx - rb.x) - rb.a
        d = Math.atan2(Math.sin(d), Math.cos(d))
        const maxTurn = 3.2 * turbo * dt
        rb.a += Math.max(-maxTurn, Math.min(maxTurn, d))
        rb.k = Math.max(0.5, Math.cos(d))
      } else {
        rb.k = 1
        rb.turn -= dt
        if (rb.turn <= 0) { rb.da = (Math.random() - 0.5) * 2; rb.turn = 0.5 + Math.random() * 2 }
        rb.a += rb.da * dt
      }
      rb.x += Math.cos(rb.a) * m.v * turbo * rb.k * dt
      rb.y += Math.sin(rb.a) * m.v * turbo * rb.k * dt
      const pad = m.r * 0.6
      if (rb.x < pad || rb.x > ZW - pad) { rb.a = Math.PI - rb.a; rb.x = Math.max(pad, Math.min(ZW - pad, rb.x)) }
      if (rb.y < pad || rb.y > ZH - pad) { rb.a = -rb.a; rb.y = Math.max(pad, Math.min(ZH - pad, rb.y)) }
      const got = this.sweepDust(z.dust, rb.x, rb.y, m.r, Math.min(1, m.pow * turbo), m.tank - b.load)
      if (got > 0) { z.dirty = true; z.cleanDirty = true }
      b.load += got
      s.total += got
    }
  }

  // Robots en mini-zonas que no están cargadas: limpian a un ritmo según su tamaño y velocidad
  workAway(dt) {
    const s = this.s
    const turbo = this.buffs.turbo ? 2 : 1
    const area = ZW * ZH
    s.bays.forEach((b) => {
      if (b.model < 0 || b.zone == null || this.zones.has(b.zone)) return
      const m = ROBOTS[b.model]
      if (b.load >= m.tank) return
      const c = this.zoneClean[b.zone] || 0
      if (c >= DONE_AT) return
      let dc = ((2 * m.r * m.v * turbo * 0.6 * Math.min(1, m.pow * 3)) / area) * dt
      let kg = dc * area * 0.001 // 1 px² de polvo = 0,001 kg
      const room = m.tank - b.load
      if (kg > room) { dc *= room / kg; kg = room }
      this.zoneClean[b.zone] = c + dc >= DONE_AT ? 1 : c + dc // al 95 % se limpia sola al 100 %
      b.load += kg
      s.total += kg
    })
  }

  // Vacía el depósito de la bahía i y cobra
  sellBay(i, wx, wy) {
    const b = this.s.bays[i]
    if (b.load <= 0) return
    const coins = b.load * this.price()
    this.s.coins += coins
    b.load = 0
    b.wait = null
    if (wx !== undefined) this.floats.push({ x: wx, y: wy - 30, t: 0, text: `+${Math.floor(coins)}` })
  }

  // Robots llenos: tardan unos segundos en ir a la base, se vacían solos y vuelven
  returnFull(dt) {
    this.s.bays.forEach((b, i) => {
      if (b.model < 0 || b.load < ROBOTS[b.model].tank) return
      b.wait = (b.wait ?? RETURN_T) - dt
      if (b.wait <= 0) {
        const rb = this.robots.find((r) => r.bay === i)
        if (rb) this.sellBay(i, zoneX(rb.zone) + rb.x, zoneY(rb.zone) + rb.y)
        else this.sellBay(i)
      }
    })
  }

  // Clic en pantalla: si es sobre un robot con carga, lo cobras ya (devuelve true)
  clickRobot(sx, sy) {
    const wx = this.s.px + sx - this.W / 2, wy = this.s.py + sy - this.H / 2
    for (const rb of this.robots) {
      const m = ROBOTS[this.s.bays[rb.bay].model]
      const rx = zoneX(rb.zone) + rb.x, ry = zoneY(rb.zone) + rb.y
      if (Math.hypot(wrapD(wx - rx, WORLD_W), wrapD(wy - ry, WORLD_H)) < m.r * 1.3 + 10 && this.s.bays[rb.bay].load > 0) {
        this.sellBay(rb.bay, rx, ry)
        return true
      }
    }
    return false
  }

  update(dt) {
    const s = this.s
    this.walk(dt)
    if (s.scene === 'moon') { this.checkCaves(); this.checkBuildPrompts() }
    else if (s.scene === 'base') this.prompt = null
    if (this.ePressed) {
      this.ePressed = false
      const pr = this.prompt
      if (!this.paused && pr?.ok) {
        if (s.scene === 'moon' && pr.pad) {
          s.viaPad = pr.pad
          this.enterBase()
          this.notices.push('Teletransporte a la base')
        } else if (s.scene === 'moon' && pr.cave !== undefined) this.enterCave(pr.cave)
        else if (s.scene === 'cave') this.exitCave()
        this.prompt = null
      }
    }
    this.manageTimer -= dt
    if (this.manageTimer <= 0) { this.manageTimer = 1; this.manageZones() }
    this.zoneTimer -= dt
    if (this.zoneTimer <= 0) { this.zoneTimer = 0.5; this.assignZones() }
    this.syncRobots()
    this.updateRobots(dt)
    this.workAway(dt)
    this.returnFull(dt)
    this.sell(dt)
    this.updateBuilds(dt)
    if ((s.scene === 'moon' || s.scene === 'cave') && !this.paused) this.updateCombat(dt)
    this.updateEvents(dt)
    const every = stats.autoEvery(s.lv.auto)
    if (every > 0) {
      this.autoTimer += dt
      if (this.autoTimer >= every) { this.autoTimer = 0; s.bays.forEach((_, i) => this.sellBay(i)) }
    }
    // % limpio de las mini-zonas cargadas; al 95 % se terminan de limpiar solas
    this.cleanTimer -= dt
    if (this.cleanTimer <= 0) {
      this.cleanTimer = 0.3
      for (const [i, z] of this.zones) {
        if (!z.cleanDirty) continue
        z.cleanDirty = false
        let c = average(z.dust)
        if (c >= DONE_AT && c < 1) {
          z.dust.fill(0)
          z.dirty = true
          c = 1
          this.floats.push({ x: zoneX(i) + ZW / 2, y: zoneY(i) + ZH / 2, t: 0, text: '¡100 %!' })
        }
        this.zoneClean[i] = c
      }
    }
    this.clean = this.zoneClean[zoneAt(s.px, s.py)]
    this.shake = Math.max(0, this.shake - dt * 3)
    for (const p of this.particles) p.t += dt / p.d
    this.particles = this.particles.filter((p) => p.t < 1)
    for (const f of this.floats) f.t += dt
    this.floats = this.floats.filter((f) => f.t < 1.4)
  }

  // ---------- dibujo ----------
  // Posición en pantalla de un punto del mundo (el barrendero siempre está en el centro)
  toScreen(x, y) {
    return [this.W / 2 + wrapD(x - this.s.px, WORLD_W), this.H / 2 + wrapD(y - this.s.py, WORLD_H)]
  }

  onScreen(sx, sy, m = 200) {
    return sx > -m && sy > -m && sx < this.W + m && sy < this.H + m
  }

  drawTile(g, t, P) {
    const z = this.zone(t.i)
    if (!z.floor) {
      z.floor = document.createElement('canvas')
      z.floor.width = ZW
      z.floor.height = ZH
      renderRock(z.floor.getContext('2d'), ZW, ZH, P, t.i * 977 + this.s.moon * 31 + 1)
      for (const c of CAVES) if (c.zone === t.i) drawCaveMouth(z.floor.getContext('2d'), c.fx * ZW, c.fy * ZH, P)
    }
    if (!z.small) {
      z.small = document.createElement('canvas')
      z.small.width = COLS
      z.small.height = ROWS
      z.img = z.small.getContext('2d').createImageData(COLS, ROWS)
      z.dirty = true
    }
    if (z.dirty) {
      const d = z.img.data
      const [cr, cg, cb] = P.dust
      for (let i = 0, k = 0; i < z.dust.length; i++, k += 4) {
        d[k] = cr; d[k + 1] = cg; d[k + 2] = cb
        d[k + 3] = Math.min(1, z.dust[i]) * 255
      }
      z.small.getContext('2d').putImageData(z.img, 0, 0)
      z.dirty = false
    }
    g.drawImage(z.floor, t.sx, t.sy)
    g.imageSmoothingEnabled = true
    g.drawImage(z.small, t.sx, t.sy, ZW, ZH)
    // borde de la mini-zona, muy suave
    g.strokeStyle = 'rgba(15,23,42,0.12)'
    g.lineWidth = 2
    g.setLineDash([10, 14])
    g.strokeRect(t.sx, t.sy, ZW, ZH)
    g.setLineDash([])
  }

  // Etiqueta con lo que llevas en el bidón y aviso si está lleno
  drawCanister(g) {
    const s = this.s
    const cap = Math.floor(this.capacity())
    const full = s.bucket >= cap
    const x = this.W / 2 + Math.sin(performance.now() / 22) * 3 * this.shake
    const y = this.H / 2 + BODY_R + 26
    g.font = '700 12px "Chakra Petch", system-ui'
    g.textAlign = 'center'
    const label = `${Math.floor(s.bucket)} / ${cap} KG`
    const tw = g.measureText(label).width + 16
    plate(g, x, y, tw, 20, full ? 'rgba(220,38,38,0.95)' : 'rgba(15,23,42,0.9)', full ? '#fca5a5' : '#334155')
    // barrita de llenado
    g.fillStyle = full ? '#fff' : '#f97316'
    g.fillRect(x - tw / 2 + 4, y + 16, (tw - 8) * Math.min(1, s.bucket / cap), 2)
    g.fillStyle = '#fff'
    g.fillText(label, x, y + 13)
    if (full) {
      const a = 0.65 + 0.35 * Math.sin(performance.now() / 150)
      g.font = '700 13px "Chakra Petch", system-ui'
      const msg = this.s.builds.some((b) => b.k === 'hopper') ? 'BIDÓN LLENO · VUELVE A LA BASE O A UN BUZÓN' : 'BIDÓN LLENO · VUELVE A LA BASE'
      const mw = g.measureText(msg).width + 18
      plate(g, x, this.H / 2 - BODY_R - 46, mw, 22, `rgba(220,38,38,${a})`, '#fecaca')
      g.fillStyle = '#fff'
      g.fillText(msg, x, this.H / 2 - BODY_R - 31)
    }
  }

  // Flecha alrededor del barrendero que apunta a la base (si no se ve)
  drawCompass(g) {
    const dx = wrapD(BASE.x - this.s.px, WORLD_W), dy = wrapD(BASE.y - this.s.py, WORLD_H)
    if (Math.abs(dx) < this.W / 2 - 60 && Math.abs(dy) < this.H / 2 - 60) return
    const a = Math.atan2(dy, dx)
    const R = 120
    const x = this.W / 2 + Math.cos(a) * R, y = this.H / 2 + Math.sin(a) * R
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.fillStyle = 'rgba(14,165,233,0.95)'
    g.strokeStyle = '#0f172a'; g.lineWidth = 2
    g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -10); g.lineTo(-3, 0); g.lineTo(-8, 10); g.closePath(); g.fill(); g.stroke()
    g.restore()
    const m = Math.round(Math.hypot(dx, dy) / 20)
    g.font = '700 12px "Chakra Petch", system-ui'
    g.textAlign = 'center'
    const label = `BASE · ${m} M`
    const tx = this.W / 2 + Math.cos(a) * (R + 34), ty = this.H / 2 + Math.sin(a) * (R + 28)
    const w = g.measureText(label).width + 14
    plate(g, tx, ty - 10, w, 20, 'rgba(15,23,42,0.9)', '#0ea5e9')
    g.fillStyle = '#7dd3fc'
    g.fillText(label, tx, ty + 4)
  }

  // Flecha morada hacia la cueva sin descubrir más cercana (si está a menos de ~1 mini-zona)
  drawCaveRadar(g) {
    let best = null, bd = 1400
    CAVES.forEach((c, i) => {
      if (this.s.caves.includes(i)) return
      const [x, y] = this.caveXY(c)
      const d = this.dist(x, y)
      if (d < bd) { bd = d; best = [x, y] }
    })
    if (!best) return
    const dx = wrapD(best[0] - this.s.px, WORLD_W), dy = wrapD(best[1] - this.s.py, WORLD_H)
    const a = Math.atan2(dy, dx), R = 150
    g.save()
    g.translate(this.W / 2 + Math.cos(a) * R, this.H / 2 + Math.sin(a) * R)
    g.rotate(a)
    g.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 200)
    g.fillStyle = '#a78bfa'
    g.strokeStyle = '#1e1b4b'; g.lineWidth = 2
    g.beginPath(); g.moveTo(12, 0); g.lineTo(-7, -9); g.lineTo(-3, 0); g.lineTo(-7, 9); g.closePath(); g.fill(); g.stroke()
    g.restore()
    g.font = '600 12px Fredoka, system-ui'
    g.textAlign = 'center'
    g.fillStyle = '#c4b5fd'
    g.fillText(`eco de cueva bajo el polvo · ${Math.round(bd / 20)} m`, this.W / 2 + Math.cos(a) * (R + 30), this.H / 2 + Math.sin(a) * (R + 26))
  }

  // Aviso encima del barrendero ("Pulsa E…")
  drawPrompt(g) {
    if (!this.prompt) return
    const t = performance.now() / 1000
    g.font = '700 15px "Chakra Petch", system-ui'
    g.textAlign = 'center'
    const text = this.prompt.text.toUpperCase()
    const w = g.measureText(text).width + 34
    const x = this.W / 2, y = this.H / 2 - 108 - Math.sin(t * 4) * 3
    plate(g, x, y, w, 32, this.prompt.ok ? 'rgba(76,29,149,0.96)' : 'rgba(15,23,42,0.94)', this.prompt.ok ? '#c4b5fd' : '#64748b')
    // franja de acento a la izquierda
    g.fillStyle = this.prompt.ok ? '#a78bfa' : '#f97316'
    g.fillRect(x - w / 2, y + 6, 4, 20)
    g.fillStyle = '#fff'
    g.fillText(text, x, y + 21)
  }

  // Dentro de la cueva: todo oscuro menos una esfera de luz alrededor de tu nave.
  // En la arena del jefe hay más luz para poder pelear.
  drawCaveScene(g, t) {
    const s = this.s
    const cv = this.cave
    const P = moon(s.moon)
    const ox = this.W / 2 - s.cx, oy = this.H / 2 - s.cy
    g.fillStyle = '#000'
    g.fillRect(0, 0, this.W, this.H)
    // trozos de la cueva que se ven (se dibujan la primera vez y se guardan)
    const need = new Set()
    for (let ty = Math.floor((s.cy - this.H / 2) / TILE); ty <= Math.floor((s.cy + this.H / 2) / TILE); ty++)
      for (let tx = Math.floor((s.cx - this.W / 2) / TILE); tx <= Math.floor((s.cx + this.W / 2) / TILE); tx++) {
        if (tx < 0 || ty < 0 || tx * TILE > cv.w || ty * TILE > cv.h) continue
        const key = tx + ',' + ty
        need.add(key)
        if (!this.caveTiles.has(key)) this.caveTiles.set(key, renderCaveTile(cv, P, tx, ty))
        g.drawImage(this.caveTiles.get(key), tx * TILE + ox, ty * TILE + oy)
      }
    if (this.caveTiles.size > 16) for (const k of [...this.caveTiles.keys()]) if (!need.has(k)) this.caveTiles.delete(k)
    g.save()
    g.translate(ox, oy)
    cv.chests.forEach((c, k) => drawChest(g, c.x, c.y, t, s.caveLoot.includes(`${s.cave}-${k}`)))
    for (const m of this.marks) {
      const k = 1 - m.t / m.total
      g.strokeStyle = m.color; g.lineWidth = 3
      g.beginPath(); g.arc(m.x, m.y, m.r, 0, Math.PI * 2); g.stroke()
      g.fillStyle = `rgba(239,68,68,${0.15 + k * 0.35})`
      g.beginPath(); g.arc(m.x, m.y, m.r * k, 0, Math.PI * 2); g.fill()
    }
    for (const e of this.enemies) drawEnemy(g, e, e.x, e.y, t)
    if (this.boss) drawBoss(g, this.boss, this.boss.x, this.boss.y, t, (x, y) => [x, y])
    const drop = this.partDrop()
    if (drop) {
      // haz de luz sobre la pieza
      const beam = g.createRadialGradient(drop.x, drop.y, 4, drop.x, drop.y, 90)
      beam.addColorStop(0, 'rgba(196,181,253,0.55)'); beam.addColorStop(1, 'rgba(196,181,253,0)')
      g.fillStyle = beam; g.beginPath(); g.arc(drop.x, drop.y, 90, 0, Math.PI * 2); g.fill()
      g.save(); g.translate(drop.x, drop.y - 6 - Math.sin(t * 3) * 6); g.scale(1.6, 1.6); drawPart(g, drop.id, 0, 0, t); g.restore()
    }
    g.restore()
    this.drawHero(g, t, true, true)
    // oscuridad con un agujero de luz
    const A = cv.arena
    const inArena = Math.hypot(s.cx - A.x, s.cy - A.y) < A.r
    if (!this.dark || this.dark.width !== this.W || this.dark.height !== this.H) {
      this.dark = document.createElement('canvas')
      this.dark.width = this.W
      this.dark.height = this.H
    }
    const d = this.dark.getContext('2d')
    const L = (this.vehicle().light || 120) * (inArena ? 1.7 : 1) * (1 + Math.sin(t * 7) * 0.015)
    d.globalCompositeOperation = 'source-over'
    d.clearRect(0, 0, this.W, this.H)
    d.fillStyle = inArena ? 'rgba(4,5,12,0.7)' : 'rgba(4,5,12,0.86)' // muy oscuro, pero no negro del todo
    d.fillRect(0, 0, this.W, this.H)
    d.globalCompositeOperation = 'destination-out'
    const hole = d.createRadialGradient(this.W / 2, this.H / 2, L * 0.25, this.W / 2, this.H / 2, L)
    hole.addColorStop(0, 'rgba(0,0,0,1)')
    hole.addColorStop(0.75, 'rgba(0,0,0,0.85)')
    hole.addColorStop(1, 'rgba(0,0,0,0)')
    d.fillStyle = hole
    d.beginPath(); d.arc(this.W / 2, this.H / 2, L, 0, Math.PI * 2); d.fill()
    g.drawImage(this.dark, 0, 0)
    const glow = g.createRadialGradient(this.W / 2, this.H / 2, 0, this.W / 2, this.H / 2, L)
    glow.addColorStop(0, 'rgba(254,240,138,0.10)')
    glow.addColorStop(1, 'rgba(254,240,138,0)')
    g.fillStyle = glow
    g.beginPath(); g.arc(this.W / 2, this.H / 2, L, 0, Math.PI * 2); g.fill()
    // los disparos brillan: se ven también en la oscuridad
    g.save()
    g.translate(ox, oy)
    for (const w of this.rings) {
      g.strokeStyle = w.color; g.lineWidth = 10; g.globalAlpha = 0.7
      g.beginPath(); g.arc(w.x, w.y, w.r, 0, Math.PI * 2); g.stroke()
    }
    g.globalAlpha = 1
    for (const o of this.orbs) drawOrb(g, o.x, o.y, o.r, o.color)
    for (const b of this.bullets) drawBullet(g, b.x, b.y, b.a, b.color)
    g.restore()
    // barra de vida del jefe
    if (this.boss) {
      const B = BOSSES[this.boss.i]
      const w = Math.min(560, this.W - 80), x = this.W / 2 - w / 2, y = 96
      g.fillStyle = 'rgba(15,23,42,0.9)'; g.beginPath(); g.roundRect(x - 6, y - 26, w + 12, 50, 12); g.fill()
      g.font = '700 16px Fredoka, system-ui'; g.textAlign = 'center'; g.fillStyle = '#fff'
      g.fillText(B.name + (this.boss.hp < this.boss.max / 2 ? ' · ¡FURIOSO!' : ''), this.W / 2, y - 6)
      g.fillStyle = '#334155'; g.beginPath(); g.roundRect(x, y + 2, w, 12, 6); g.fill()
      g.fillStyle = B.color; g.beginPath(); g.roundRect(x, y + 2, w * Math.max(0, this.boss.hp / this.boss.max), 12, 6); g.fill()
    }
    this.drawCanister(g)
    this.drawPrompt(g)
    this.drawFloats(g, 'cave')
    if (this.hurtFlash > 0) {
      g.fillStyle = `rgba(220,38,38,${this.hurtFlash * 0.25})`
      g.fillRect(0, 0, this.W, this.H)
    }
  }

  drawFloats(g, where) {
    for (const f of this.floats) {
      const fw = f.base ? true : f.cave ? 'cave' : false
      if (fw !== where) continue
      const [fx, fy] = where === 'cave' ? [this.W / 2 + f.x - this.s.cx, this.H / 2 + f.y - this.s.cy]
        : where ? [this.W / 2 + f.x - this.s.ix, this.H / 2 + f.y - this.s.iy] : this.toScreen(f.x, f.y)
      g.font = '700 22px Fredoka, system-ui'
      g.textAlign = 'center'
      g.lineWidth = 4
      g.strokeStyle = `rgba(15,23,42,${0.8 * (1 - f.t / 1.4)})`
      g.fillStyle = `rgba(74,222,128,${1 - f.t / 1.4})`
      g.strokeText(f.text, fx, fy - f.t * 40)
      g.fillText(f.text, fx, fy - f.t * 40)
    }
  }

  // Barrendero en el centro de la pantalla (vehículo solo fuera de la base)
  drawHero(g, t, onVehicle, inCave = false) {
    const cx = this.W / 2, cy = this.H / 2
    const p = this.pl
    const veh = this.vehicle()
    const r = this.toolRadius()
    if (onVehicle) drawVehicle(g, veh.id, cx, cy, p.a, t, !inCave) // en la cueva no se barre: sin cepillo
    let tx, ty
    if (onVehicle && this.tip && !inCave) [tx, ty] = this.toScreen(this.tip.x, this.tip.y)
    else {
      const reach = BODY_R + 6 + r
      const sway = p.moving && !(onVehicle && veh.w) ? Math.sin(p.walk * 0.5) * Math.max(4, r * 0.7) : 0
      tx = cx + Math.cos(p.a) * reach - Math.sin(p.a) * sway
      ty = cy + Math.sin(p.a) * reach + Math.cos(p.a) * sway
    }
    drawTool(g, tool(this.s.lv.size).id, tx, ty, r, Math.atan2(cy - ty, cx - tx) - HANDLE, this.room() <= 0, t)
    const k = (BODY_R + 5) / Math.max(1, Math.hypot(tx - cx, ty - cy))
    drawPlayer(g, cx, cy, p.a, p.walk, !!veh.w && onVehicle, { x: cx + (tx - cx) * k, y: cy + (ty - cy) * k }, this.s.bucket / this.capacity(), p.moving, t)
    // arma en la otra mano, apuntando
    const gun = weapon(this.s.lv.gun)
    if (gun.dmg > 0) {
      const side = p.a - Math.PI / 2
      drawWeapon(g, gun.id, cx + Math.cos(side) * 12, cy + Math.sin(side) * 12, this.s.scene === 'moon' ? this.aimA : p.a, 1)
    }
  }

  drawInteriorScene(g, t) {
    if (!this.interior) this.interior = renderInterior()
    const ox = this.W / 2 - this.s.ix, oy = this.H / 2 - this.s.iy
    // espacio negro con estrellas fijas en el mundo, en toda la pantalla (sin bordes)
    g.fillStyle = '#000'
    g.fillRect(0, 0, this.W, this.H)
    const C = 90
    for (let cy = Math.floor(-oy / C); cy <= Math.floor((this.H - oy) / C); cy++)
      for (let cx = Math.floor(-ox / C); cx <= Math.floor((this.W - ox) / C); cx++) {
        const h = Math.sin(cx * 127.1 + cy * 311.7) * 43758.5453, r = h - Math.floor(h)
        if (r > 0.55) continue
        const h2 = Math.sin(cx * 269.5 + cy * 183.3) * 43758.5453, r2 = h2 - Math.floor(h2)
        g.fillStyle = `rgba(255,255,255,${0.15 + r2 * 0.4})`
        g.fillRect(cx * C + ox + r * C, cy * C + oy + r2 * C, r2 > 0.85 ? 2.5 : 1.5, r2 > 0.85 ? 2.5 : 1.5)
      }
    g.drawImage(this.interior, ox, oy)
    g.save()
    g.translate(ox, oy)
    drawInteriorDynamic(g, this.s, t, this.pad)
    g.restore()
    this.drawHero(g, t, false)
    this.drawCanister(g)
    this.drawFloats(g, true)
  }

  draw() {
    const g = this.c.ov.getContext('2d')
    const P = moon(this.s.moon)
    const t = performance.now() / 1000
    if (this.s.scene === 'base') return this.drawInteriorScene(g, t)
    if (this.s.scene === 'cave') return this.drawCaveScene(g, t)
    g.fillStyle = '#000'
    g.fillRect(0, 0, this.W, this.H)
    for (const tile of this.visibleTiles()) this.drawTile(g, tile, P)
    this.drawBuilds(g, t, P)
    // base
    const [bx, by] = this.toScreen(BASE.x, BASE.y)
    if (this.onScreen(bx, by, BASE.r * 3)) drawBase(g, bx, by, BASE.r, t, this.inBase)
    // regalo
    if (this.event) {
      const [ex, ey] = this.toScreen(zoneX(this.event.zone) + this.event.x, zoneY(this.event.zone) + this.event.y)
      if (this.onScreen(ex, ey)) drawGift(g, ex, ey, t, this.event.ttl)
    }
    // robots
    for (const rb of this.robots) {
      const b = this.s.bays[rb.bay]
      const m = ROBOTS[b.model]
      const [sx, sy] = this.toScreen(zoneX(rb.zone) + rb.x, zoneY(rb.zone) + rb.y)
      if (this.onScreen(sx, sy, m.r * 2)) drawRobot(g, m.id, sx, sy, m.r, rb.a, t, b.load, m.tank)
    }
    // cristales y piezas
    for (const c of this.crystals) {
      const [sx, sy] = this.toScreen(c.x, c.y)
      if (this.onScreen(sx, sy)) drawCrystal(g, sx, sy, t)
    }
    // barrendero, vehículo, herramienta y arma
    this.drawHero(g, t, true)
    // enemigos y disparos
    for (const e of this.enemies) {
      const [sx, sy] = this.toScreen(e.x, e.y)
      if (this.onScreen(sx, sy)) drawEnemy(g, e, sx, sy, t)
    }
    for (const b of this.bullets) {
      const [sx, sy] = this.toScreen(b.x, b.y)
      drawBullet(g, sx, sy, b.a, b.color)
    }
    const cx = this.W / 2, cy = this.H / 2
    const p = this.pl
    // partículas volando a la mochila
    const bpx = cx - Math.cos(p.a) * (BODY_R + 1), bpy = cy - Math.sin(p.a) * (BODY_R + 1)
    g.fillStyle = `rgba(${P.dust.join(',')},0.95)`
    for (const q of this.particles) {
      const [x0, y0] = this.toScreen(q.x0, q.y0)
      const k = q.t * q.t
      g.beginPath()
      g.arc(x0 + (bpx - x0) * k + Math.sin(q.t * Math.PI) * q.arc * 0.3, y0 + (bpy - y0) * k - Math.sin(q.t * Math.PI) * 14, q.s * (1 - q.t * 0.6), 0, 7)
      g.fill()
    }
    if (this.build.on) this.drawGhost(g, t)
    this.drawCanister(g)
    this.drawCompass(g)
    this.drawCaveRadar(g)
    this.drawPrompt(g)
    this.drawFloats(g, false)
    if (this.hurtFlash > 0) {
      g.fillStyle = `rgba(220,38,38,${this.hurtFlash * 0.25})`
      g.fillRect(0, 0, this.W, this.H)
    }
  }

  start() {
    this.kd = (e) => !e.repeat && this.onKey(e, true)
    this.ku = (e) => this.onKey(e, false)
    this.blur = () => this.keys.clear()
    window.addEventListener('keydown', this.kd)
    window.addEventListener('keyup', this.ku)
    window.addEventListener('blur', this.blur)
    const loop = (now) => {
      const dt = Math.min(0.1, (now - this.last) / 1000)
      this.last = now
      this.update(dt)
      this.draw()
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
  }

  stop() {
    cancelAnimationFrame(this.raf)
    window.removeEventListener('keydown', this.kd)
    window.removeEventListener('keyup', this.ku)
    window.removeEventListener('blur', this.blur)
  }
}
