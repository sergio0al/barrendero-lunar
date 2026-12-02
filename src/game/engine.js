import { CELL, UNIT, stats, tool } from './config'
import { HANDLE, drawTool } from './tools'
import { BASE, DONE_AT, MAP_W, START_ZONE, WORLD_H, WORLD_W, ZH, ZONES, ZW, average, decode, encode, mod, resample, wrapD, zoneAt, zoneDist } from './map'
import { ROBOTS, drawRobot } from './robots'
import { moon } from './moons'
import { renderRock } from './surface'
import { drawBase } from './station'
import { SUPER, brushOffset, drawVehicle, vehicle } from './vehicles'
import { ENTRY, ROOMS, canWalk, drawInteriorDynamic, isExit, padAt, renderInterior } from './interior'
import { ALIEN_R, MAX_HP, alienHp, drawAlien, drawBullet, drawCrystal, drawWeapon, weapon } from './aliens'
import { PARTS, drawPart } from './parts'
import { CAVES, MOUTH_R, caveWalk, drawCaveMouth, generateCave, renderCave } from './cave'
import { BODY_R, drawPlayer } from './player'
import { EVENT_GAP, EVENT_TTL, FIRST_EVENT, drawGift, kindById, pickKind } from './events'

const MAP_KEY = 'barrendero_v4_map' // v4: mundo continuo con mini-zonas de tamaño fijo
const COLS = ZW / CELL
const ROWS = ZH / CELL
const RETURN_T = 6 // s que tarda un robot lleno en ir a la base a vaciarse
// puntos (en radios) donde mira un robot para saber cuánto polvo hay
const PROBE = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]
const zoneX = (i) => (i % MAP_W) * ZW
const zoneY = (i) => Math.floor(i / MAP_W) * ZH

// Punto de aparición: justo fuera de la puerta de la base
export const SPAWN = { x: BASE.x, y: BASE.y + BASE.r * 1.9 }

export class Engine {
  constructor({ bg, dust, ov }, store) {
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
    this.aliens = []
    this.bullets = []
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
    this.selling = false
    this.shake = 0
    this.autoTimer = 0
    this.zoneTimer = 0
    this.cleanTimer = 0
    this.manageTimer = 0
    this.last = performance.now()
    this.loadMap()
    if (this.s.px === undefined) { this.s.px = SPAWN.x; this.s.py = SPAWN.y }
    this.s.sector = zoneAt(this.s.px, this.s.py)
    if (this.s.hp === undefined) this.s.hp = MAX_HP
    if (!this.s.parts) this.s.parts = []
    if (!this.s.scene) this.s.scene = 'moon'
    if (!this.s.caves) this.s.caves = [] // cuevas descubiertas
    if (!this.s.caveLoot) this.s.caveLoot = [] // cristales de cueva ya recogidos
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
      localStorage.setItem(MAP_KEY, JSON.stringify({ z, clean: this.zoneClean }))
    } catch {
      /* sin espacio: solo se pierde el detalle del polvo */
    }
  }

  loadMap() {
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    try {
      for (const k of ['barrendero_v2_map', 'barrendero_v3_map']) localStorage.removeItem(k) // mapas antiguos
      const m = JSON.parse(localStorage.getItem(MAP_KEY))
      if (!m || m.clean?.length !== ZONES) return
      this.packed = m.z
      this.zoneClean = m.clean
    } catch {
      /* mapa corrupto: empezamos con todo el polvo */
    }
  }

  reset() {
    localStorage.removeItem(MAP_KEY)
    this.zones.clear()
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    this.robots = []
    this.s.px = SPAWN.x
    this.s.py = SPAWN.y
    this.s.scene = 'moon'
    this.aliens = []
    this.bullets = []
    this.crystals = []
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
      p.a += Math.max(-14 * dt, Math.min(14 * dt, d))
      const len = Math.hypot(dx, dy)
      const v = this.vehicle().v * (this.buffs.turbo ? 1.5 : 1) * dt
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
    this.s.scene = 'base'
    this.s.ix = ENTRY.x
    this.s.iy = ENTRY.y
    this.pl.a = -Math.PI / 2
    this.aliens = []
    this.bullets = []
    this.tip = this.brush = null
    this.pad = null
  }

  exitBase() {
    this.s.scene = 'moon'
    this.s.px = SPAWN.x
    this.s.py = SPAWN.y
    this.s.sector = zoneAt(SPAWN.x, SPAWN.y)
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
      p.a += Math.max(-14 * dt, Math.min(14 * dt, d))
      const len = Math.hypot(dx, dy)
      p.walk += dt * 12
      const v = 280 * dt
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

  // ---------- aliens, disparos, cristales y piezas (en la Luna) ----------
  dist(x, y) {
    return Math.hypot(wrapD(x - this.s.px, WORLD_W), wrapD(y - this.s.py, WORLD_H))
  }

  // Ratón: clic sobre un robot con carga = cobrarlo; si no, disparar hacia el cursor
  mouseDown(sx, sy) {
    this.aim = [sx, sy]
    if (this.s.scene === 'moon' && this.clickRobot(sx, sy)) return
    this.firing = true
  }
  mouseUp() {
    this.firing = false
  }
  mouseMove(sx, sy) {
    this.aim = [sx, sy]
  }

  updateCombat(dt) {
    const s = this.s
    const lvMoon = s.moon
    const gun = weapon(s.lv.gun)
    const safe = (s.lv.veh || 0) >= SUPER // la supernave tiene escudo: los aliens no te hacen daño
    // aparecen aliens lejos de ti (nunca cerca de la base)
    this.alienTimer -= dt
    const maxA = Math.min(14, 4 + lvMoon * 2)
    if (this.alienTimer <= 0) {
      this.alienTimer = Math.max(1.5, 5 - lvMoon * 0.4) * (0.6 + Math.random() * 0.8)
      if (this.aliens.length < maxA) {
        const a = Math.random() * Math.PI * 2, d = 650 + Math.random() * 300
        const x = mod(s.px + Math.cos(a) * d, WORLD_W), y = mod(s.py + Math.sin(a) * d, WORLD_H)
        const db = Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H))
        if (db > 800) { const hp = alienHp(lvMoon); this.aliens.push({ x, y, a: 0, hp, max: hp, hit: 0, cd: 0 }) }
      }
    }
    const speed = Math.min(170, 95 + lvMoon * 12)
    for (const al of this.aliens) {
      const dx = wrapD(s.px - al.x, WORLD_W), dy = wrapD(s.py - al.y, WORLD_H)
      const d = Math.hypot(dx, dy)
      al.a = Math.atan2(dy, dx)
      // no se acercan a la base
      const bx = wrapD(BASE.x - al.x, WORLD_W), by = wrapD(BASE.y - al.y, WORLD_H)
      const nearBase = Math.hypot(bx, by) < BASE.r * 3.5
      const k = nearBase ? -1 : 1
      al.x = mod(al.x + Math.cos(al.a) * speed * k * dt, WORLD_W)
      al.y = mod(al.y + Math.sin(al.a) * speed * k * dt, WORLD_H)
      al.hit = Math.max(0, al.hit - dt)
      al.cd -= dt
      if (d < ALIEN_R + BODY_R && al.cd <= 0) {
        al.cd = 0.8
        // empujón hacia atrás
        al.x = mod(al.x - Math.cos(al.a) * 40, WORLD_W)
        al.y = mod(al.y - Math.sin(al.a) * 40, WORLD_H)
        if (!safe) {
          s.hp -= 8 + lvMoon * 2
          this.regenWait = 4
          this.hurtFlash = 1
          this.shake = 1
        }
      }
    }
    this.aliens = this.aliens.filter((al) => al.hp > 0 && this.dist(al.x, al.y) < 1800)
    // vida: se recupera sola si llevas un rato sin recibir daño
    this.regenWait -= dt
    if (this.regenWait <= 0) s.hp = Math.min(MAX_HP, s.hp + 4 * dt)
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2)
    if (s.hp <= 0) {
      s.hp = MAX_HP
      s.bucket = 0
      this.notices.push('¡Los aliens te han derrotado! Pierdes el polvo del bidón y vuelves a la base')
      this.enterBase()
      return
    }
    // disparar: ratón (apuntas tú) o espacio (apunta al alien más cercano)
    this.fireCd -= dt
    const wantFire = this.firing || this.keys.has('fire')
    if (gun.dmg > 0) {
      let target = null
      if (this.firing && this.aim) target = Math.atan2(this.aim[1] - this.H / 2, this.aim[0] - this.W / 2)
      else {
        let best = 650
        for (const al of this.aliens) {
          const d = this.dist(al.x, al.y)
          if (d < best) { best = d; target = Math.atan2(wrapD(al.y - s.py, WORLD_H), wrapD(al.x - s.px, WORLD_W)) }
        }
      }
      this.aimA = target ?? this.pl.a
      if (wantFire && this.fireCd <= 0) {
        this.fireCd = 1 / gun.rate
        for (let i = 0; i < gun.shots; i++) {
          const a = this.aimA + (gun.shots > 1 ? (i / (gun.shots - 1) - 0.5) * gun.spread * 2 : 0)
          this.bullets.push({ x: s.px + Math.cos(a) * 20, y: s.py + Math.sin(a) * 20, a, life: 0.9, dmg: gun.dmg, pierce: gun.pierce, hits: new Set(), color: gun.color, speed: gun.speed })
        }
      }
    } else if (wantFire && this.fireCd <= 0) {
      this.fireCd = 2
      this.notices.push('No tienes arma: cómprala en la Armería de la base')
    }
    for (const b of this.bullets) {
      b.x = mod(b.x + Math.cos(b.a) * b.speed * dt, WORLD_W)
      b.y = mod(b.y + Math.sin(b.a) * b.speed * dt, WORLD_H)
      b.life -= dt
      for (const al of this.aliens) {
        if (al.hp <= 0 || b.hits.has(al)) continue
        if (Math.hypot(wrapD(al.x - b.x, WORLD_W), wrapD(al.y - b.y, WORLD_H)) < ALIEN_R + 4) {
          al.hp -= b.dmg
          al.hit = 0.15
          b.hits.add(al)
          if (al.hp <= 0) {
            const coins = Math.round(15 * this.price() * (1 + lvMoon))
            s.coins += coins
            this.floats.push({ x: al.x, y: al.y - 20, t: 0, text: `+${coins}` })
          }
          if (!b.pierce) { b.life = 0; break }
        }
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0)
    // cristales lunares: aparecen cerca y dan monedas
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
        this.floats.push({ x: c.x, y: c.y - 20, t: 0, text: `+${coins}` })
      }
    }
    this.crystals = this.crystals.filter((c) => !c.taken && this.dist(c.x, c.y) < 2200)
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
    const c = CAVES[i]
    this.cave = generateCave(c.seed)
    this.caveMap = renderCave(this.cave, moon(this.s.moon), c.seed)
  }

  enterCave(i) {
    const s = this.s
    s.scene = 'cave'
    s.cave = i
    this.loadCave(i)
    s.cx = this.cave.start.x
    s.cy = this.cave.start.y + 40
    this.pl.a = Math.PI / 2
    this.aliens = []
    this.bullets = []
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
    this.cave = this.caveMap = null
    this.tip = this.brush = null
  }

  // Dentro de la cueva vas en tu nave (más despacio) y las paredes bloquean
  walkCave(dt) {
    const K = this.keys
    const p = this.pl
    const s = this.s
    const cv = this.cave
    const dx = (K.has('right') ? 1 : 0) - (K.has('left') ? 1 : 0)
    const dy = (K.has('down') ? 1 : 0) - (K.has('up') ? 1 : 0)
    p.moving = !this.paused && !!(dx || dy)
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += Math.max(-10 * dt, Math.min(10 * dt, d))
      const len = Math.hypot(dx, dy)
      const v = Math.min(380, this.vehicle().v * 0.5) * dt
      const nx = s.cx + (dx / len) * v, ny = s.cy + (dy / len) * v
      if (caveWalk(cv, nx, ny)) { s.cx = nx; s.cy = ny }
      else if (caveWalk(cv, nx, s.cy)) s.cx = nx
      else if (caveWalk(cv, s.cx, ny)) s.cy = ny
    }
    // piezas al fondo y cristales de los ramales
    const c = CAVES[s.cave]
    c.parts.forEach((id, k) => {
      if (s.parts.includes(id)) return
      const [x, y] = this.partSpot(k)
      if (Math.hypot(s.cx - x, s.cy - y) < 38) {
        s.parts.push(id)
        const pt = PARTS.find((q) => q.id === id)
        this.notices.push(`¡Pieza encontrada: ${pt.name}! (${s.parts.length}/${PARTS.length})`)
      }
    })
    cv.loot.forEach((l, k) => {
      const key = `${s.cave}-${k}`
      if (s.caveLoot.includes(key) || Math.hypot(s.cx - l.x, s.cy - l.y) > 34) return
      s.caveLoot.push(key)
      const coins = Math.max(100, Math.round(this.capacity() * this.price() * 3))
      s.coins += coins
      this.floats.push({ cave: true, x: l.x, y: l.y - 20, t: 0, text: `+${coins}` })
    })
    this.prompt = Math.hypot(s.cx - cv.start.x, s.cy - cv.start.y) < 80 ? { text: 'Pulsa E para salir de la cueva', ok: true } : null
  }

  // Dónde está la pieza k en la sala del fondo de la cueva actual
  partSpot(k) {
    const e = this.cave.end
    return [e.x + (k ? 50 : -50), e.y]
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
    if (s.scene === 'moon') this.checkCaves()
    else if (s.scene === 'base') this.prompt = null
    if (this.ePressed) {
      this.ePressed = false
      if (!this.paused && this.prompt?.ok) {
        if (s.scene === 'moon') this.enterCave(this.prompt.cave)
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
    if (s.scene === 'moon' && !this.paused) this.updateCombat(dt)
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
    const rr = (px, py, pw, ph, rad) => { g.beginPath(); g.roundRect(px, py, pw, ph, rad) }
    const x = this.W / 2 + Math.sin(performance.now() / 22) * 3 * this.shake
    const y = this.H / 2 + BODY_R + 26
    g.font = '600 12px Fredoka, system-ui'
    g.textAlign = 'center'
    const label = `${Math.floor(s.bucket)} / ${cap} kg`
    const tw = g.measureText(label).width + 14
    g.fillStyle = full ? 'rgba(220,38,38,0.92)' : 'rgba(15,23,42,0.85)'
    rr(x - tw / 2, y, tw, 20, 10); g.fill()
    g.fillStyle = '#fff'
    g.fillText(label, x, y + 14)
    if (full) {
      const a = 0.65 + 0.35 * Math.sin(performance.now() / 150)
      g.font = '600 13px Fredoka, system-ui'
      const msg = 'Bidón lleno: vuelve a la base'
      const mw = g.measureText(msg).width + 16
      g.fillStyle = `rgba(220,38,38,${a})`
      rr(x - mw / 2, this.H / 2 - BODY_R - 44, mw, 20, 10); g.fill()
      g.fillStyle = '#fff'
      g.fillText(msg, x, this.H / 2 - BODY_R - 30)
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
    g.font = '600 12px Fredoka, system-ui'
    g.textAlign = 'center'
    const label = `Base ${m} m`
    const tx = this.W / 2 + Math.cos(a) * (R + 30), ty = this.H / 2 + Math.sin(a) * (R + 26)
    const w = g.measureText(label).width + 12
    g.fillStyle = 'rgba(15,23,42,0.85)'
    g.beginPath(); g.roundRect(tx - w / 2, ty - 10, w, 20, 10); g.fill()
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
    g.font = '700 15px Fredoka, system-ui'
    g.textAlign = 'center'
    const w = g.measureText(this.prompt.text).width + 28
    const x = this.W / 2, y = this.H / 2 - 92 - Math.sin(t * 4) * 3
    g.fillStyle = this.prompt.ok ? 'rgba(124,58,237,0.95)' : 'rgba(15,23,42,0.9)'
    g.beginPath(); g.roundRect(x - w / 2, y - 16, w, 32, 16); g.fill()
    g.strokeStyle = this.prompt.ok ? '#ddd6fe' : '#64748b'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#fff'
    g.fillText(this.prompt.text, x, y + 5)
  }

  // Dentro de la cueva: todo oscuro menos una esfera de luz alrededor de tu nave
  drawCaveScene(g, t) {
    const s = this.s
    const cv = this.cave
    const ox = this.W / 2 - s.cx, oy = this.H / 2 - s.cy
    g.fillStyle = '#000'
    g.fillRect(0, 0, this.W, this.H)
    g.drawImage(this.caveMap, ox, oy)
    g.save()
    g.translate(ox, oy)
    // cristales de los ramales
    cv.loot.forEach((l, k) => { if (!s.caveLoot.includes(`${s.cave}-${k}`)) drawCrystal(g, l.x, l.y, t) })
    // piezas al fondo
    CAVES[s.cave].parts.forEach((id, k) => {
      if (s.parts.includes(id)) return
      const [x, y] = this.partSpot(k)
      drawPart(g, id, x, y, t)
    })
    g.restore()
    this.drawHero(g, t, true, true)
    // oscuridad con un agujero de luz
    if (!this.dark || this.dark.width !== this.W || this.dark.height !== this.H) {
      this.dark = document.createElement('canvas')
      this.dark.width = this.W
      this.dark.height = this.H
    }
    const d = this.dark.getContext('2d')
    const L = (this.vehicle().light || 120) * (1 + Math.sin(t * 7) * 0.015)
    d.globalCompositeOperation = 'source-over'
    d.clearRect(0, 0, this.W, this.H)
    d.fillStyle = 'rgba(2,3,8,0.97)'
    d.fillRect(0, 0, this.W, this.H)
    d.globalCompositeOperation = 'destination-out'
    const hole = d.createRadialGradient(this.W / 2, this.H / 2, L * 0.25, this.W / 2, this.H / 2, L)
    hole.addColorStop(0, 'rgba(0,0,0,1)')
    hole.addColorStop(0.75, 'rgba(0,0,0,0.85)')
    hole.addColorStop(1, 'rgba(0,0,0,0)')
    d.fillStyle = hole
    d.beginPath(); d.arc(this.W / 2, this.H / 2, L, 0, Math.PI * 2); d.fill()
    g.drawImage(this.dark, 0, 0)
    // halo cálido de la luz
    const glow = g.createRadialGradient(this.W / 2, this.H / 2, 0, this.W / 2, this.H / 2, L)
    glow.addColorStop(0, 'rgba(254,240,138,0.10)')
    glow.addColorStop(1, 'rgba(254,240,138,0)')
    g.fillStyle = glow
    g.beginPath(); g.arc(this.W / 2, this.H / 2, L, 0, Math.PI * 2); g.fill()
    this.drawCanister(g)
    this.drawPrompt(g)
    this.drawFloats(g, 'cave')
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
      tx = cx + Math.cos(p.a) * reach
      ty = cy + Math.sin(p.a) * reach
    }
    drawTool(g, tool(this.s.lv.size).id, tx, ty, r, Math.atan2(cy - ty, cx - tx) - HANDLE, this.room() <= 0, t)
    const k = (BODY_R + 5) / Math.max(1, Math.hypot(tx - cx, ty - cy))
    drawPlayer(g, cx, cy, p.a, p.walk, !!veh.w && onVehicle, { x: cx + (tx - cx) * k, y: cy + (ty - cy) * k }, this.s.bucket / this.capacity())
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
    g.fillStyle = '#020617'
    g.fillRect(0, 0, this.W, this.H)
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
    // aliens y disparos
    for (const al of this.aliens) {
      const [sx, sy] = this.toScreen(al.x, al.y)
      if (this.onScreen(sx, sy)) drawAlien(g, sx, sy, al.a, t, al.hit > 0, al.hp / al.max)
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
