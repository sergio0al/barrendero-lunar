import { CELL, UNIT, stats, tool } from './config'
import { drawTool } from './tools'
import { DONE_AT, MAP_W, MAP_H, ZONES, average, decode, encode, resample } from './map'
import { brushOffset, drawVehicle, vehicle } from './vehicles'
import { BODY_R, drawPlayer } from './player'
import { HANDLE } from './tools'
import { ROBOTS, drawRobot } from './robots'
import { moon } from './moons'
import { DustLayer, renderRock } from './surface'
import { drawStation } from './station'
import { EVENT_GAP, EVENT_TTL, FIRST_EVENT, drawGift, kindById, pickKind } from './events'
import { START_ZONE } from './map'

const MAP_KEY = 'barrendero_v3_map' // v3: 225 mini-zonas
const RETURN_T = 6 // s que tarda un robot lleno en ir a la base a vaciarse
// puntos (en radios) donde mira un robot para saber cuánto polvo hay
const PROBE = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]

export class Engine {
  constructor({ bg, dust, ov }, store, events) {
    this.c = { bg, dust, ov }
    this.store = store // ref.current con { coins, bucket, total, lv }
    this.events = events // { onEmpty(amount) }
    // el barrendero: posición, hacia dónde mira (a), fase de andar y si se está moviendo
    this.mouse = { x: -999, y: -999, in: false, a: -Math.PI / 2, walk: 0, moving: false }
    this.tip = null // dónde está la herramienta
    this.brush = null // dónde está el cepillo del vehículo
    this.lockCd = 0
    this.zoneTimer = 0
    this.keys = new Set()
    this.particles = []
    this.sellParticles = []
    this.floats = []
    this.robots = []
    this.fullFlash = 0
    // eventos: regalo misterioso en alguna casilla y mejoras temporales activas
    this.event = null // { zone, x, y, kind, ttl }
    this.eventTimer = FIRST_EVENT
    this.buffs = {} // id → segundos restantes
    this.notices = [] // mensajes para la interfaz (los recoge App)
    this.selling = false
    this.sellAcc = 0 // monedas acumuladas para el texto flotante
    this.sellFloat = 0
    this.sellStart = 0 // kg que había al empezar a vender (para el anillo de progreso)
    this.clean = 0
    this.shake = 0
    this.autoTimer = 0
    this.fade = 0
    this.dust = null // polvo de la mini-zona actual
    this.packed = {} // polvo comprimido del resto de mini-zonas visitadas: i → { c, r, s }
    this.zoneClean = new Array(ZONES).fill(0)
    this.last = performance.now()
    this.resize()
  }

  get s() {
    return this.store.current
  }

  resize() {
    const parent = this.c.bg.parentElement
    const W = (this.W = Math.max(1, parent.clientWidth))
    const H = (this.H = Math.max(1, parent.clientHeight))
    for (const k in this.c) {
      this.c[k].width = W
      this.c[k].height = H
    }
    const oc = this.cols, or = this.rows
    this.cols = Math.ceil(W / CELL)
    this.rows = Math.ceil(H / CELL)
    if (this.dust) this.dust = resample(this.dust, oc, or, this.cols, this.rows)
    else {
      this.loadMap()
      this.dust = this.unpack(this.s.sector)
    }
    this.clean = this.zoneClean[this.s.sector]
    const m = this.mouse
    if (!m.in) Object.assign(m, { x: W / 2, y: H * 0.3, in: true })
    m.x = Math.min(W, m.x); m.y = Math.min(H, m.y)
    this.layer = new DustLayer(this.cols, this.rows)
    this.station = { x: W / 2, y: H * 0.55, r: 72 } // punto de venta (solo en la zona de inicio)
    this.drawFloor()
  }

  // ---------- zonas ----------
  goTo(i, walking = false) {
    if (i === this.s.sector || !this.s.unlocked.includes(i)) return
    this.zoneClean[this.s.sector] = average(this.dust)
    this.pack(this.s.sector)
    this.s.sector = i
    this.dust = this.unpack(i)
    this.clean = this.zoneClean[i]
    this.particles = []
    this.sellParticles = []
    this.selling = false
    this.robots = [] // se vuelven a crear los robots que trabajan en esta mini-zona
    this.tip = this.brush = null
    this.fade = walking ? 0.35 : 1
    this.drawFloor()
  }

  reset() {
    this.dust = null
    this.packed = {}
    localStorage.removeItem(MAP_KEY)
    this.cols = this.rows = undefined
    this.resize()
  }

  // Guarda comprimido el polvo de la mini-zona actual (para salir de ella)
  pack(i) {
    this.packed[i] = { c: this.cols, r: this.rows, s: encode(this.dust), cl: this.zoneClean[i] }
  }

  // Polvo de la mini-zona i: descomprimido si ya la visitaste, lleno si no.
  // Si los robots la han limpiado mientras no estabas, se aplican sus pasadas.
  unpack(i) {
    const p = this.packed[i]
    delete this.packed[i]
    const arr = p ? resample(decode(p.s, p.c * p.r), p.c, p.r, this.cols, this.rows) : new Float32Array(this.cols * this.rows).fill(1)
    const target = this.zoneClean[i] || 0
    if (target >= DONE_AT) arr.fill(0)
    else if (target > (p ? p.cl ?? target : 0) + 0.002) this.strokes(arr, target)
    return arr
  }

  // Pasadas de robot al azar sobre `arr` hasta que esté limpio al `target`
  strokes(arr, target) {
    const keep = this.dust
    this.dust = arr
    const r = 30
    for (let k = 0; k < 800; k++) {
      if (k % 8 === 0 && average(arr) >= target) break
      let x = Math.random() * this.W, y = Math.random() * this.H, a = Math.random() * 6.28
      for (let j = 0; j < 30; j++) {
        this.sweepAt(x, y, r, 1, Infinity)
        a += (Math.random() - 0.5) * 0.7
        x = Math.max(0, Math.min(this.W, x + Math.cos(a) * r * 0.6))
        y = Math.max(0, Math.min(this.H, y + Math.sin(a) * r * 0.6))
      }
    }
    this.dust = keep
  }

  saveMap() {
    try {
      const z = { ...this.packed, [this.s.sector]: { c: this.cols, r: this.rows, s: encode(this.dust), cl: this.zoneClean[this.s.sector] } }
      localStorage.setItem(MAP_KEY, JSON.stringify({ z, clean: this.zoneClean }))
    } catch {
      /* sin espacio: no pasa nada, solo se pierde el progreso del polvo */
    }
  }

  loadMap() {
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    try {
      localStorage.removeItem('barrendero_v2_map') // mapa antiguo de 25 zonas
      const m = JSON.parse(localStorage.getItem(MAP_KEY))
      if (!m || m.clean?.length !== ZONES) return
      this.packed = m.z
      this.zoneClean = m.clean
    } catch {
      /* mapa corrupto: empezamos con todo el polvo */
    }
  }

  // Roca lunar (lo que aparece al barrer). Cada zona y cada luna tienen la suya.
  drawFloor() {
    const g = this.c.bg.getContext('2d')
    renderRock(g, this.W, this.H, moon(this.s.moon), this.s.sector * 977 + this.s.moon * 31 + 1)
  }

  // ---------- lógica ----------
  // Monedas por kg: mejora "Polvo valioso" × multiplicador de la luna actual
  price() {
    return stats.value(this.s.lv.value) * moon(this.s.moon).mult * (this.buffs.gold ? 2 : 1)
  }

  toolRadius() {
    return stats.radius(this.s.lv.size) * (this.buffs.giant ? 1.6 : 1)
  }

  capacity() {
    return stats.capacity(this.s.lv.cap) * (this.buffs.bag ? 3 : 1)
  }

  // Luna nueva: todo el polvo vuelve, con los colores de la siguiente luna
  newMoon() {
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    for (const b of this.s.bays) b.zone = null
    this.robots = []
    this.dust = new Float32Array(this.cols * this.rows).fill(1)
    this.clean = 0
    this.particles = []
    this.fade = 1.5
    this.drawFloor()
    this.saveMap()
  }

  room() {
    return Math.max(0, this.capacity() - this.s.bucket)
  }

  // Barre un círculo y devuelve los kg recogidos (como mucho `room`)
  sweepAt(x, y, r, pow, room) {
    if (room <= 0) return 0
    const { cols, rows, dust } = this
    const r2 = r * r
    const c0 = Math.max(0, Math.floor((x - r) / CELL)), c1 = Math.min(cols - 1, Math.floor((x + r) / CELL))
    const r0 = Math.max(0, Math.floor((y - r) / CELL)), r1 = Math.min(rows - 1, Math.floor((y + r) / CELL))
    let got = 0
    for (let cy = r0; cy <= r1; cy++) {
      const dy = (cy + 0.5) * CELL - y
      for (let cx = c0; cx <= c1; cx++) {
        const dx = (cx + 0.5) * CELL - x
        const d2 = dx * dx + dy * dy
        if (d2 > r2) continue
        const i = cy * cols + cx
        const v = dust[i]
        if (v < 0.003) {
          dust[i] = 0
          continue
        }
        // limpia igual en todo el círculo; solo el último píxel se suaviza (borde nítido)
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

  vehicle() {
    return vehicle(this.s.lv.veh || 0)
  }

  // Barre una línea de (x0,y0) a (x1,y1) con un círculo de radio r. Lo recogido va al bidón.
  sweepLine(x0, y0, x1, y1, r, pow) {
    const dist = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(1, Math.ceil(dist / (r * 0.35)))
    let got = 0
    for (let k = 1; k <= steps; k++) {
      if (this.room() <= 0) {
        this.fullFlash = 1
        this.shake = 1
        break
      }
      const taken = this.sweepAt(x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps, r, pow, this.room())
      this.s.bucket += taken
      got += taken
    }
    return got
  }

  // Coloca la herramienta (y el cepillo del vehículo) y barre lo que hayan recorrido
  sweepPlayer() {
    const m = this.mouse
    const r = this.toolRadius()
    const veh = this.vehicle()
    const fx = Math.cos(m.a), fy = Math.sin(m.a) // delante
    const px = -fy, py = fx // derecha
    let tip
    if (veh.w) {
      // en vehículo: la herramienta va a un lado y el cepillo delante
      tip = { x: m.x + px * (BODY_R + r + 6) + fx * 6, y: m.y + py * (BODY_R + r + 6) + fy * 6 }
    } else {
      // a pie: delante, con un vaivén de lado a lado al andar
      const reach = BODY_R + 6 + r
      const sway = m.moving ? Math.sin(m.walk * 0.5) * Math.max(4, r * 0.7) : 0
      tip = { x: m.x + fx * reach + px * sway, y: m.y + fy * reach + py * sway }
    }
    const bo = brushOffset(veh)
    const brush = veh.w ? { x: m.x + fx * bo, y: m.y + fy * bo } : null
    const pow = stats.power(this.s.lv.power)
    let got = 0
    if (this.tip && m.moving) got += this.sweepLine(this.tip.x, this.tip.y, tip.x, tip.y, r, pow)
    if (brush && this.brush && m.moving) got += this.sweepLine(this.brush.x, this.brush.y, brush.x, brush.y, veh.w, pow)
    this.tip = tip
    this.brush = brush
    if (got > 0) this.s.total += got
    if (got > 0.02 && this.particles.length < 160) {
      const n = Math.min(3, Math.ceil(got * 4))
      for (let k = 0; k < n; k++) this.spawnParticle(tip.x + (Math.random() - 0.5) * r, tip.y + (Math.random() - 0.5) * r)
    }
  }

  spawnParticle(x, y) {
    this.particles.push({ x0: x, y0: y, t: 0, d: 0.5 + Math.random() * 0.4, arc: (Math.random() - 0.5) * 120, s: 1.5 + Math.random() * 2 })
  }

  // ---------- punto de venta ----------
  atStation() {
    const m = this.mouse, st = this.station
    return this.s.sector === START_ZONE && m.in && Math.hypot(m.x - st.x, m.y - st.y) < st.r
  }

  // Con el cursor sobre la plataforma el bidón se vacía a "drain" kg/s
  sell(dt) {
    const s = this.s
    const was = this.selling
    this.selling = this.atStation() && s.bucket > 0
    if (!this.selling) {
      if (was && this.sellAcc > 0) this.flushSell()
      return
    }
    if (!was) this.sellStart = s.bucket
    const kg = Math.min(s.bucket, stats.drain(s.lv.drain) * (this.buffs.express ? 5 : 1) * dt)
    s.bucket -= kg
    if (s.bucket < 1e-6) s.bucket = 0
    const coins = kg * this.price()
    s.coins += coins
    this.sellAcc += coins
    this.sellFloat -= dt
    if (this.sellFloat <= 0 || s.bucket === 0) this.flushSell()
    // polvo cayendo del bidón a la tolva
    if (Math.random() < 0.6 && this.particles.length < 160) {
      const c = this.canisterPos()
      this.sellParticles.push({ x0: c.x, y0: c.y, t: 0, d: 0.35 + Math.random() * 0.2, s: 1.5 + Math.random() * 2 })
    }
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
      if (e.ttl <= 0) {
        this.event = null
        this.notices.push('El regalo ha desaparecido…')
      } else if (this.s.sector === e.zone && (Math.hypot(this.mouse.x - e.x, this.mouse.y - e.y) < 34 || (this.tip && Math.hypot(this.tip.x - e.x, this.tip.y - e.y) < 34))) {
        this.claimEvent()
      }
      return
    }
    this.eventTimer -= dt
    if (this.eventTimer <= 0) this.spawnEvent()
  }

  spawnEvent() {
    const zones = this.s.unlocked
    const zone = zones[Math.floor(Math.random() * zones.length)]
    let x, y
    do {
      x = this.W * (0.18 + Math.random() * 0.6)
      y = this.H * (0.22 + Math.random() * 0.55)
    } while (zone === START_ZONE && Math.hypot(x - this.station.x, y - this.station.y) < this.station.r + 60)
    this.event = { zone, x, y, kind: pickKind().id, ttl: EVENT_TTL }
    this.eventTimer = EVENT_GAP[0] + Math.random() * (EVENT_GAP[1] - EVENT_GAP[0])
    this.notices.push(zone === this.s.sector ? '¡Ha aparecido un regalo aquí!' : '¡Ha aparecido un regalo en otra casilla! Míralo en el mapa')
  }

  claimEvent() {
    const e = this.event
    const k = kindById(e.kind)
    this.event = null
    if (k.id === 'chest') {
      const coins = Math.max(50, this.capacity() * this.price() * 3)
      this.s.coins += coins
      this.floats.push({ x: e.x, y: e.y - 30, t: 0, text: `+${Math.floor(coins)}` })
      this.notices.push(`${k.name}: +${Math.floor(coins)} monedas`)
    } else {
      this.buffs[k.id] = (this.buffs[k.id] || 0) + k.dur
      this.notices.push(`¡${k.name}! ${k.desc} durante ${k.dur} s`)
    }
  }

  flushSell() {
    if (this.sellAcc >= 1) this.floats.push({ x: this.station.x, y: this.station.y - this.station.r - 10, t: 0, text: `+${Math.floor(this.sellAcc)}` })
    this.sellAcc = 0
    this.sellFloat = 0.35
  }

  // Se ven (y se simulan de verdad) los robots que trabajan en la mini-zona actual
  syncRobots() {
    const bays = this.s.bays
    this.robots = this.robots.filter((rb) => bays[rb.bay]?.model >= 0 && bays[rb.bay].zone === this.s.sector)
    bays.forEach((b, i) => {
      if (b.model < 0 || b.zone !== this.s.sector || this.robots.some((rb) => rb.bay === i)) return
      this.robots.push({ bay: i, x: Math.random() * this.W, y: Math.random() * this.H, a: Math.random() * 6.28, da: 0, turn: 0, tx: null, ty: null, retarget: 0 })
    })
  }

  isDone(i) {
    return this.zoneClean[i] >= DONE_AT || this.s.done.includes(i)
  }

  // Cada robot trabaja en una mini-zona abierta y sin terminar, la más cercana a ti que no tenga otro robot
  assignZones() {
    const s = this.s
    const sx = s.sector % MAP_W, sy = Math.floor(s.sector / MAP_W)
    const dist = (i) => Math.abs((i % MAP_W) - sx) + Math.abs(Math.floor(i / MAP_W) - sy)
    const free = s.unlocked.filter((i) => !this.isDone(i)).sort((a, b) => dist(a) - dist(b))
    s.bays.forEach((b, i) => {
      if (b.model < 0) return
      const ok = b.zone != null && s.unlocked.includes(b.zone) && !this.isDone(b.zone)
      if (ok) return
      const taken = new Set(s.bays.filter((o, j) => j !== i && o.model >= 0).map((o) => o.zone))
      b.zone = free.find((z) => !taken.has(z)) ?? free[0] ?? s.sector
    })
  }

  robotAt(x, y) {
    return this.robots.find((rb) => {
      const m = ROBOTS[this.s.bays[rb.bay].model]
      return Math.hypot(x - rb.x, y - rb.y) < m.r * 1.3 + 10
    })
  }

  // Vacía el depósito de la bahía i y cobra (x, y: dónde poner el texto, si se ve)
  sellBay(i, x, y) {
    const b = this.s.bays[i]
    if (b.load <= 0) return
    const coins = b.load * this.price()
    this.s.coins += coins
    b.load = 0
    b.wait = null
    if (x !== undefined) this.floats.push({ x, y: y - 30, t: 0, text: `+${Math.floor(coins)}` })
  }

  collectRobot(rb) {
    this.sellBay(rb.bay, rb.x, rb.y)
  }

  // Robots que trabajan en otras mini-zonas: limpian a un ritmo según su tamaño y velocidad
  workAway(dt) {
    const s = this.s
    const turbo = this.buffs.turbo ? 2 : 1
    const area = this.W * this.H
    s.bays.forEach((b) => {
      if (b.model < 0 || b.zone === s.sector || b.zone == null) return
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

  // Robots llenos: tardan unos segundos en ir a la base, se vacían solos y vuelven
  returnFull(dt) {
    this.s.bays.forEach((b, i) => {
      if (b.model < 0 || b.load < ROBOTS[b.model].tank) return
      b.wait = (b.wait ?? RETURN_T) - dt
      if (b.wait <= 0) {
        const rb = this.robots.find((r) => r.bay === i)
        this.sellBay(i, rb?.x, rb?.y)
      }
    })
  }

  // Clic en el suelo: si es sobre un robot lleno, lo vacía
  click(x, y) {
    const rb = this.robotAt(x, y)
    if (rb && this.s.bays[rb.bay].load > 0) this.collectRobot(rb)
  }

  // Polvo medio (0..1) en un círculo, muestreando unos pocos puntos
  dustAround(x, y, r) {
    const { cols, rows, dust } = this
    let sum = 0, n = 0
    for (const [ox, oy] of PROBE) {
      const cx = Math.floor((x + ox * r) / CELL), cy = Math.floor((y + oy * r) / CELL)
      if (cx < 0 || cy < 0 || cx >= cols || cy >= rows) continue
      sum += dust[cy * cols + cx]
      n++
    }
    return n ? sum / n : 0
  }

  // Elige hacia dónde ir: un sitio con mucho polvo, cerca, y lejos de los objetivos de los otros robots
  pickTarget(rb, m) {
    let best = null, bestScore = 0.015
    for (let k = 0; k < 60; k++) {
      // la mitad de las pruebas cerca del robot, el resto por toda la pantalla
      const near = k < 30
      const x = near ? rb.x + Math.cos(rb.a) * m.r * 3 + (Math.random() - 0.5) * m.r * 8 : Math.random() * this.W
      const y = near ? rb.y + Math.sin(rb.a) * m.r * 3 + (Math.random() - 0.5) * m.r * 8 : Math.random() * this.H
      if (x < 0 || y < 0 || x > this.W || y > this.H) continue
      // mira un círculo pequeño para encontrar también las manchas estrechas que quedan entre pasadas
      let score = this.dustAround(x, y, m.r * 0.4) / (1 + Math.hypot(x - rb.x, y - rb.y) / (m.r * 10))
      // mejor lo que tiene delante: así gira menos y avanza más
      score *= 0.55 + 0.45 * Math.cos(Math.atan2(y - rb.y, x - rb.x) - rb.a)
      for (const o of this.robots) {
        if (o !== rb && o.tx !== null && Math.hypot(o.tx - x, o.ty - y) < m.r * 2.5) score *= 0.3
      }
      if (this.s.sector === START_ZONE && Math.hypot(x - this.station.x, y - this.station.y) < this.station.r) score *= 0.2
      if (score > bestScore) { bestScore = score; best = [x, y] }
    }
    if (best) [rb.tx, rb.ty] = best
    else rb.tx = rb.ty = null
    rb.retarget = 4 + Math.random() * 2
  }

  // Teclado: WASD o flechas mueven la herramienta
  onKey(e, down) {
    const k = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' }[e.key.toLowerCase()]
    if (!k) return
    if (e.key.startsWith('Arrow')) e.preventDefault()
    if (down) this.keys.add(k)
    else this.keys.delete(k)
  }

  walk(dt) {
    const K = this.keys
    const m = this.mouse
    const dx = (K.has('right') ? 1 : 0) - (K.has('left') ? 1 : 0)
    const dy = (K.has('down') ? 1 : 0) - (K.has('up') ? 1 : 0)
    m.moving = !!(dx || dy)
    if (m.moving) {
      // gira hacia donde camina
      let d = Math.atan2(dy, dx) - m.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      m.a += Math.max(-14 * dt, Math.min(14 * dt, d))
      const len = Math.hypot(dx, dy)
      const v = this.vehicle().v * (this.buffs.turbo ? 1.5 : 1) * dt
      m.walk += dt * 12
      let x = m.x + (dx / len) * v, y = m.y + (dy / len) * v
      // al salir por un borde pasas a la mini-zona de al lado (si está abierta)
      const col = this.s.sector % MAP_W, row = Math.floor(this.s.sector / MAP_W)
      const cross = (n, ok) => {
        if (ok && this.s.unlocked.includes(n)) { this.goTo(n, true); return true }
        if (this.lockCd <= 0) {
          this.notices.push(ok ? 'Zona bloqueada: limpia el 75 % de una vecina para abrirla' : 'Fin del mapa')
          this.lockCd = 2.5
        }
        return false
      }
      if (x < 0) { if (cross(this.s.sector - 1, col > 0)) x += this.W; else x = 0 }
      else if (x > this.W) { if (cross(this.s.sector + 1, col < MAP_W - 1)) x -= this.W; else x = this.W }
      if (y < 0) { if (cross(this.s.sector - MAP_W, row > 0)) y += this.H; else y = 0 }
      else if (y > this.H) { if (cross(this.s.sector + MAP_W, row < MAP_H - 1)) y -= this.H; else y = this.H }
      m.x = x
      m.y = y
    }
    this.sweepPlayer()
  }

  update(dt) {
    const s = this.s
    this.lockCd -= dt
    this.walk(dt)
    // robots
    this.zoneTimer -= dt
    if (this.zoneTimer <= 0) { this.zoneTimer = 0.5; this.assignZones() }
    this.syncRobots()
    this.workAway(dt)
    this.returnFull(dt)
    for (const rb of this.robots) {
      const b = s.bays[rb.bay]
      const m = ROBOTS[b.model]
      const turbo = this.buffs.turbo ? 2 : 1
      const full = b.load >= m.tank
      if (full) {
        // lleno: en la zona de venta va solo a la plataforma; fuera de ella espera (o lo cobras con un clic)
        if (s.sector !== START_ZONE) continue
        const st = this.station
        if (Math.hypot(rb.x - st.x, rb.y - st.y) < st.r * 0.6) { this.collectRobot(rb); continue }
        rb.tx = st.x; rb.ty = st.y; rb.retarget = 1
      } else {
        rb.retarget -= dt
        const arrived = rb.tx !== null && Math.hypot(rb.tx - rb.x, rb.ty - rb.y) < m.r * 0.3
        if (rb.tx === null || arrived || rb.retarget <= 0 || this.dustAround(rb.tx, rb.ty, m.r * 0.4) < 0.02) this.pickTarget(rb, m)
      }
      if (rb.tx !== null) {
        // gira poco a poco hacia el objetivo
        let d = Math.atan2(rb.ty - rb.y, rb.tx - rb.x) - rb.a
        d = Math.atan2(Math.sin(d), Math.cos(d))
        const maxTurn = 3.2 * turbo * dt
        rb.a += Math.max(-maxTurn, Math.min(maxTurn, d))
        rb.k = Math.max(0.5, Math.cos(d)) // frena en las curvas cerradas para no dar vueltas alrededor
      } else {
        rb.k = 1
        // zona ya limpia: paseo al azar
        rb.turn -= dt
        if (rb.turn <= 0) {
          rb.da = (Math.random() - 0.5) * 2
          rb.turn = 0.5 + Math.random() * 2
        }
        rb.a += rb.da * dt
      }
      rb.x += Math.cos(rb.a) * m.v * turbo * rb.k * dt
      rb.y += Math.sin(rb.a) * m.v * turbo * rb.k * dt
      const pad = m.r
      if (rb.x < pad || rb.x > this.W - pad) { rb.a = Math.PI - rb.a; rb.x = Math.max(pad, Math.min(this.W - pad, rb.x)) }
      if (rb.y < pad || rb.y > this.H - pad) { rb.a = -rb.a; rb.y = Math.max(pad, Math.min(this.H - pad, rb.y)) }
      if (full) continue
      const got = this.sweepAt(rb.x, rb.y, m.r, Math.min(1, m.pow * turbo), m.tank - b.load)
      b.load += got
      s.total += got
    }
    // punto de venta
    this.sell(dt)
    this.updateEvents(dt)
    for (const q of this.sellParticles) q.t += dt / q.d
    this.sellParticles = this.sellParticles.filter((q) => q.t < 1)
    // recogida automática de robots
    const every = stats.autoEvery(s.lv.auto)
    if (every > 0) {
      this.autoTimer += dt
      if (this.autoTimer >= every) {
        this.autoTimer = 0
        s.bays.forEach((_, i) => this.sellBay(i))
      }
    }
    // % de superficie limpia (se recalcula 4 veces por segundo)
    this.cleanTimer = (this.cleanTimer || 0) - dt
    if (this.cleanTimer <= 0) {
      this.cleanTimer = 0.25
      this.clean = average(this.dust)
      // al 95 % la mini-zona se termina de limpiar sola
      if (this.clean >= DONE_AT && this.clean < 1) {
        this.dust.fill(0)
        this.clean = 1
        this.floats.push({ x: this.W / 2, y: this.H / 2, t: 0, text: '¡100 %!' })
      }
      this.zoneClean[this.s.sector] = this.clean
    }
    this.fade = Math.max(0, this.fade - dt * 3)
    this.fullFlash = Math.max(0, this.fullFlash - dt * 0.8)
    this.shake = Math.max(0, this.shake - dt * 3)
    for (const p of this.particles) p.t += dt / p.d
    this.particles = this.particles.filter((p) => p.t < 1)
    for (const f of this.floats) f.t += dt
    this.floats = this.floats.filter((f) => f.t < 1.4)
  }

  // ---------- dibujo ----------
  drawDust() {
    const P = moon(this.s.moon)
    this.layer.draw(this.c.dust.getContext("2d"), this.dust, P.dust, this.W, this.H, CELL, P.floorRgb)
  }

  // Posición del bidón: es la mochila del barrendero
  canisterPos() {
    const m = this.mouse
    return { x: m.x - Math.cos(m.a) * (BODY_R + 1), y: m.y - Math.sin(m.a) * (BODY_R + 1) }
  }

  // Etiqueta con lo que llevas en el bidón (debajo del barrendero) y aviso si está lleno
  drawCanister(g) {
    const s = this.s
    const m = this.mouse
    const cap = Math.floor(this.capacity())
    const full = s.bucket >= cap
    const rr = (px, py, pw, ph, rad) => { g.beginPath(); g.roundRect(px, py, pw, ph, rad) }
    const x = m.x + Math.sin(performance.now() / 22) * 3 * this.shake
    const y = m.y + BODY_R + 26
    g.save()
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
      const msg = this.s.sector === START_ZONE ? 'Llévalo a la plataforma' : 'Ve a vender (tecla E)'
      const mw = g.measureText(msg).width + 16
      g.fillStyle = `rgba(220,38,38,${a})`
      rr(x - mw / 2, m.y - BODY_R - 44, mw, 20, 10); g.fill()
      g.fillStyle = '#fff'
      g.fillText(msg, x, m.y - BODY_R - 30)
    }
    g.restore()
  }

  // Vehículo, herramienta y barrendero
  drawPlayerAll(g) {
    const m = this.mouse
    if (!this.tip) return
    const t = performance.now() / 1000
    const veh = this.vehicle()
    const r = this.toolRadius()
    const id = tool(this.s.lv.size).id
    drawVehicle(g, veh.id, m.x, m.y, m.a, t)
    // la herramienta se gira para que el mango apunte al barrendero
    const toBody = Math.atan2(m.y - this.tip.y, m.x - this.tip.x)
    drawTool(g, id, this.tip.x, this.tip.y, r, toBody - HANDLE, this.room() <= 0, t)
    const k = (BODY_R + 5) / Math.max(1, Math.hypot(this.tip.x - m.x, this.tip.y - m.y))
    const hands = { x: m.x + (this.tip.x - m.x) * k, y: m.y + (this.tip.y - m.y) * k }
    drawPlayer(g, m.x, m.y, m.a, m.walk, !!veh.w, hands, this.s.bucket / this.capacity())
  }

  draw() {
    this.drawDust()
    const g = this.c.ov.getContext('2d')
    g.clearRect(0, 0, this.W, this.H)
    const t = performance.now() / 1000
    if (this.s.sector === START_ZONE) {
      const st = this.station
      const prog = this.sellStart > 0 ? 1 - this.s.bucket / this.sellStart : 0
      drawStation(g, st.x, st.y, st.r, t, this.selling, prog)
      g.fillStyle = `rgba(${moon(this.s.moon).dust.join(',')},0.95)`
      for (const q of this.sellParticles) {
        const k = q.t * q.t
        g.beginPath()
        g.arc(q.x0 + (st.x - q.x0) * k, q.y0 + (st.y - q.y0) * k - Math.sin(q.t * Math.PI) * 25, q.s * (1 - q.t * 0.5), 0, 7)
        g.fill()
      }
    }
    if (this.event && this.event.zone === this.s.sector) drawGift(g, this.event.x, this.event.y, t, this.event.ttl)
    for (const rb of this.robots) {
      const b = this.s.bays[rb.bay]
      const m = ROBOTS[b.model]
      drawRobot(g, m.id, rb.x, rb.y, m.r, rb.a, t, b.load, m.tank)
    }
    // partículas volando al bidón
    const b = this.canisterPos()
    g.fillStyle = `rgba(${moon(this.s.moon).dust.join(',')},0.95)`
    for (const p of this.particles) {
      const t = p.t * p.t
      const x = p.x0 + (b.x - p.x0) * t + Math.sin(p.t * Math.PI) * p.arc * 0.3
      const y = p.y0 + (b.y - p.y0) * t - Math.sin(p.t * Math.PI) * 18
      g.beginPath(); g.arc(x, y, p.s * (1 - p.t * 0.6), 0, 7); g.fill()
    }
    this.drawPlayerAll(g)
    if (this.fade > 0) {
      g.fillStyle = `rgba(15,23,42,${this.fade * 0.8})`
      g.fillRect(0, 0, this.W, this.H)
    }
    this.drawCanister(g)
    for (const f of this.floats) {
      g.font = '700 22px Fredoka, system-ui'
      g.textAlign = 'center'
      g.lineWidth = 4
      g.strokeStyle = `rgba(15,23,42,${0.8 * (1 - f.t / 1.4)})`
      g.fillStyle = `rgba(74,222,128,${1 - f.t / 1.4})`
      g.strokeText(f.text, f.x, f.y - f.t * 40)
      g.fillText(f.text, f.x, f.y - f.t * 40)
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
