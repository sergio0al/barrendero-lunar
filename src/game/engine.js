import { CELL, UNIT, stats, tool } from './config'
import { drawTool } from './tools'
import { ZONES, average, decode, encode, resample } from './map'
import { ROBOTS, drawRobot } from './robots'
import { moon } from './moons'
import { DustLayer, renderRock } from './surface'
import { drawStation } from './station'
import { EVENT_GAP, EVENT_TTL, FIRST_EVENT, drawGift, kindById, pickKind } from './events'
import { START_ZONE } from './map'

const MAP_KEY = 'barrendero_v3_map' // v3: 225 mini-zonas
const SPEED = 260 // px/s al moverte con WASD
// puntos (en radios) donde mira un robot para saber cuánto polvo hay
const PROBE = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]

export class Engine {
  constructor({ bg, dust, ov }, store, events) {
    this.c = { bg, dust, ov }
    this.store = store // ref.current con { coins, bucket, total, lv }
    this.events = events // { onEmpty(amount) }
    this.mouse = { x: -999, y: -999, in: false, tilt: 0 } // posición de la herramienta (se mueve con WASD)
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
  goTo(i) {
    if (i === this.s.sector || !this.s.unlocked.includes(i)) return
    this.zoneClean[this.s.sector] = average(this.dust)
    this.pack(this.s.sector)
    this.s.sector = i
    this.dust = this.unpack(i)
    this.clean = this.zoneClean[i]
    this.particles = []
    this.sellParticles = []
    this.selling = false
    for (const r of this.robots) { r.x = Math.random() * this.W; r.y = Math.random() * this.H; r.tx = r.ty = null }
    this.fade = 1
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
    this.packed[i] = { c: this.cols, r: this.rows, s: encode(this.dust) }
  }

  // Polvo de la mini-zona i: descomprimido si ya la visitaste, lleno si no
  unpack(i) {
    const p = this.packed[i]
    delete this.packed[i]
    if (!p) return new Float32Array(this.cols * this.rows).fill(1)
    return resample(decode(p.s, p.c * p.r), p.c, p.r, this.cols, this.rows)
  }

  saveMap() {
    try {
      const z = { ...this.packed, [this.s.sector]: { c: this.cols, r: this.rows, s: encode(this.dust) } }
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

  move(x, y) {
    const m = this.mouse
    if (!m.in) {
      m.x = x
      m.y = y
      m.in = true
      return
    }
    const dx = x - m.x, dy = y - m.y
    const dist = Math.hypot(dx, dy)
    // la herramienta se inclina un poco según el movimiento horizontal
    m.tilt += (Math.max(-0.35, Math.min(0.35, dx * 0.015)) - m.tilt) * 0.3
    const r = this.toolRadius()
    const pow = stats.power(this.s.lv.power)
    const steps = Math.max(1, Math.ceil(dist / (r * 0.35)))
    let got = 0
    for (let k = 1; k <= steps; k++) {
      if (this.room() <= 0) {
        this.fullFlash = 1
        this.shake = 1
        break
      }
      const taken = this.sweepAt(m.x + (dx * k) / steps, m.y + (dy * k) / steps, r, pow, this.room())
      this.s.bucket += taken
      got += taken
    }
    if (got > 0) this.s.total += got
    if (got > 0.05 && this.particles.length < 160) {
      const n = Math.min(4, Math.ceil(got))
      for (let k = 0; k < n; k++) this.spawnParticle(x + (Math.random() - 0.5) * r, y + (Math.random() - 0.5) * r)
    }
    m.x = x
    m.y = y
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
      } else if (this.s.sector === e.zone && this.mouse.in && Math.hypot(this.mouse.x - e.x, this.mouse.y - e.y) < 40) {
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

  // Un robot por cada bahía con modelo comprado
  syncRobots() {
    const bays = this.s.bays
    this.robots = this.robots.filter((rb) => bays[rb.bay]?.model >= 0)
    bays.forEach((b, i) => {
      if (b.model < 0 || this.robots.some((rb) => rb.bay === i)) return
      this.robots.push({ bay: i, x: Math.random() * this.W, y: Math.random() * this.H, a: Math.random() * 6.28, da: 0, turn: 0, tx: null, ty: null, retarget: 0 })
    })
  }

  robotAt(x, y) {
    return this.robots.find((rb) => {
      const m = ROBOTS[this.s.bays[rb.bay].model]
      return Math.hypot(x - rb.x, y - rb.y) < m.r * 1.3 + 10
    })
  }

  collectRobot(rb) {
    const b = this.s.bays[rb.bay]
    if (b.load <= 0) return
    const coins = b.load * this.price()
    this.s.coins += coins
    b.load = 0
    this.floats.push({ x: rb.x, y: rb.y - 30, t: 0, text: `+${Math.floor(coins)}` })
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
    let dx = (K.has('right') ? 1 : 0) - (K.has('left') ? 1 : 0)
    let dy = (K.has('down') ? 1 : 0) - (K.has('up') ? 1 : 0)
    if (!dx && !dy) return
    const len = Math.hypot(dx, dy)
    const v = SPEED * (this.buffs.turbo ? 1.5 : 1) * dt
    const m = this.mouse
    const x = Math.max(0, Math.min(this.W, m.x + (dx / len) * v))
    const y = Math.max(0, Math.min(this.H, m.y + (dy / len) * v))
    this.move(x, y)
  }

  update(dt) {
    const s = this.s
    this.walk(dt)
    // robots
    this.syncRobots()
    for (const rb of this.robots) {
      const b = s.bays[rb.bay]
      const m = ROBOTS[b.model]
      const turbo = this.buffs.turbo ? 2 : 1
      const full = b.load >= m.tank
      if (full) {
        // lleno: en la zona de venta va solo a la plataforma; fuera de ella espera a que lo cobres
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
        for (const rb of this.robots) this.collectRobot(rb)
      }
    }
    // % de superficie limpia (se recalcula 4 veces por segundo)
    this.cleanTimer = (this.cleanTimer || 0) - dt
    if (this.cleanTimer <= 0) {
      this.cleanTimer = 0.25
      this.clean = average(this.dust)
      this.zoneClean[this.s.sector] = this.clean
    }
    this.mouse.tilt *= Math.max(0, 1 - dt * 4)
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

  // Posición del bidón: siempre pegado a la herramienta (abajo a la izquierda; el mango va a la derecha)
  canisterPos() {
    const m = this.mouse
    const r = this.toolRadius()
    return { x: m.x - r * 1.1 - 30, y: m.y + r * 0.3 + 10 }
  }

  drawCanister(g) {
    if (!this.mouse.in) return
    const s = this.s
    const cap = Math.floor(this.capacity())
    const fill = Math.min(1, s.bucket / cap)
    const full = fill >= 1
    const p = this.canisterPos()
    const x = p.x + Math.sin(performance.now() / 22) * 3 * this.shake
    const y = p.y
    const w = 34, h = 54
    const rr = (px, py, pw, ph, rad) => { g.beginPath(); g.roundRect(px, py, pw, ph, rad) }

    g.save()
    g.translate(x, y)
    // sombra
    g.fillStyle = 'rgba(0,0,0,0.25)'
    rr(-w / 2 + 4, -h / 2 + 6, w, h, 9); g.fill()
    // asa y tapón
    g.strokeStyle = '#334155'; g.lineWidth = 3
    g.beginPath(); g.moveTo(-8, -h / 2 + 2); g.quadraticCurveTo(-8, -h / 2 - 9, 2, -h / 2 - 9); g.lineTo(4, -h / 2 + 2); g.stroke()
    g.fillStyle = full ? '#ef4444' : '#f97316'
    rr(6, -h / 2 - 7, 10, 9, 2); g.fill()
    // cuerpo
    const body = g.createLinearGradient(-w / 2, 0, w / 2, 0)
    body.addColorStop(0, '#f8fafc'); body.addColorStop(0.55, '#e2e8f0'); body.addColorStop(1, '#94a3b8')
    g.fillStyle = body
    rr(-w / 2, -h / 2, w, h, 9); g.fill()
    g.strokeStyle = '#334155'; g.lineWidth = 2; g.stroke()
    // ventana del medidor
    const wx = -7, wy = -h / 2 + 8, ww = 14, wh = h - 16
    g.fillStyle = '#0f172a'
    rr(wx, wy, ww, wh, 4); g.fill()
    if (fill > 0) {
      const fh = (wh - 4) * fill
      const lv = g.createLinearGradient(0, wy + wh, 0, wy)
      if (fill >= 0.9) { lv.addColorStop(0, '#dc2626'); lv.addColorStop(1, '#f87171') }
      else { lv.addColorStop(0, '#6b6f7a'); lv.addColorStop(1, '#a9adb8') }
      g.fillStyle = lv
      rr(wx + 2, wy + wh - 2 - fh, ww - 4, fh, 2); g.fill()
    }
    // marcas del medidor
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1
    for (let k = 1; k < 4; k++) {
      const ty = wy + (wh * k) / 4
      g.beginPath(); g.moveTo(wx + ww - 5, ty); g.lineTo(wx + ww - 1, ty); g.stroke()
    }
    // brillo
    g.fillStyle = 'rgba(255,255,255,0.7)'
    rr(-w / 2 + 3, -h / 2 + 6, 3, h - 14, 2); g.fill()
    // etiqueta
    const label = `${Math.floor(s.bucket)} / ${cap} kg`
    g.font = '600 12px Fredoka, system-ui'
    g.textAlign = 'center'
    const tw = g.measureText(label).width + 14
    g.fillStyle = full ? 'rgba(220,38,38,0.92)' : 'rgba(15,23,42,0.85)'
    rr(-tw / 2, h / 2 + 6, tw, 20, 10); g.fill()
    g.fillStyle = '#fff'
    g.fillText(label, 0, h / 2 + 20)
    if (full) {
      const a = 0.65 + 0.35 * Math.sin(performance.now() / 150)
      g.font = '600 13px Fredoka, system-ui'
      const msg = this.s.sector === START_ZONE ? 'Llévalo a la plataforma' : 'Ve a vender (tecla E)'
      const mw = g.measureText(msg).width + 16
      g.fillStyle = `rgba(220,38,38,${a})`
      rr(-mw / 2, -h / 2 - 36, mw, 20, 10); g.fill()
      g.fillStyle = '#fff'
      g.fillText(msg, 0, -h / 2 - 22)
    }
    g.restore()
  }

  drawCursorTool(g) {
    const m = this.mouse
    if (!m.in) return
    const l = this.s.lv.size
    drawTool(g, tool(l).id, m.x, m.y, this.toolRadius(), m.tilt, this.room() <= 0, performance.now() / 1000)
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
    this.drawCursorTool(g)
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
