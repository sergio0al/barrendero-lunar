import { CELL, UNIT, stats, tool } from './config'
import { drawTool } from './tools'
import { ZONES, average, decode, encode, resample } from './map'
import { ROBOTS, drawRobot } from './robots'

const MAP_KEY = 'barrendero_v2_map'

// Pseudoaleatorio estable (para colocar las nubes siempre igual).
const hash = (i, j) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return s - Math.floor(s)
}

export class Engine {
  constructor({ bg, dust, ov }, store, events) {
    this.c = { bg, dust, ov }
    this.store = store // ref.current con { coins, bucket, total, lv }
    this.events = events // { onEmpty(amount) }
    this.mouse = { x: -999, y: -999, in: false, tilt: 0 }
    this.particles = []
    this.floats = []
    this.robots = []
    this.fullFlash = 0
    this.clean = 0
    this.shake = 0
    this.autoTimer = 0
    this.puffAcc = 0
    this.fade = 0
    this.sectors = null // polvo de cada zona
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
    const n = this.cols * this.rows
    if (this.sectors) this.sectors = this.sectors.map((a) => resample(a, oc, or, this.cols, this.rows))
    else this.sectors = this.loadMap() || Array.from({ length: ZONES }, () => new Float32Array(n).fill(1))
    this.dust = this.sectors[this.s.sector]
    this.zoneClean = this.sectors.map(average)
    this.clean = this.zoneClean[this.s.sector]
    this.small = document.createElement('canvas')
    this.small.width = this.cols
    this.small.height = this.rows
    this.sctx = this.small.getContext('2d')
    this.img = this.sctx.createImageData(this.cols, this.rows)
    this.drawFloor()
  }

  // ---------- zonas ----------
  goTo(i) {
    if (i === this.s.sector || !this.s.unlocked.includes(i)) return
    this.zoneClean[this.s.sector] = average(this.dust)
    this.s.sector = i
    this.dust = this.sectors[i]
    this.clean = this.zoneClean[i]
    this.particles = []
    for (const r of this.robots) { r.x = Math.random() * this.W; r.y = Math.random() * this.H }
    this.fade = 1
    this.drawFloor()
  }

  reset() {
    this.sectors = null
    localStorage.removeItem(MAP_KEY)
    this.cols = this.rows = undefined
    this.resize()
  }

  saveMap() {
    try {
      localStorage.setItem(MAP_KEY, JSON.stringify({ cols: this.cols, rows: this.rows, z: this.sectors.map(encode) }))
    } catch {
      /* sin espacio: no pasa nada, solo se pierde el progreso del polvo */
    }
  }

  loadMap() {
    try {
      const m = JSON.parse(localStorage.getItem(MAP_KEY))
      if (!m || m.z.length !== ZONES) return null
      return m.z.map((str) => resample(decode(str, m.cols * m.rows), m.cols, m.rows, this.cols, this.rows))
    } catch {
      return null
    }
  }

  // Superficie lunar limpia (lo que aparece al barrer): regolito claro con cráteres.
  // Cada zona tiene sus propios cráteres.
  drawFloor() {
    const g = this.c.bg.getContext('2d')
    const { W, H } = this
    const o = this.s.sector * 977 + 1
    g.fillStyle = '#e9ecf2'
    g.fillRect(0, 0, W, H)
    // motas finas de regolito
    for (let k = 0; k < (W * H) / 90; k++) {
      const x = hash(k + o, 7) * W, y = hash(k + o, 13) * H
      g.fillStyle = hash(k + o, 5) > 0.5 ? 'rgba(150,158,175,0.25)' : 'rgba(255,255,255,0.7)'
      g.fillRect(x, y, 1 + hash(k + o, 3) * 2, 1 + hash(k + o, 4) * 2)
    }
    // cráteres (luz desde arriba a la izquierda)
    const n = Math.floor((W * H) / 26000)
    for (let k = 0; k < n; k++) {
      const x = hash(k + o, 21) * W, y = hash(k + o, 22) * H
      const r = 6 + hash(k + o, 23) ** 2.5 * 70
      g.fillStyle = 'rgba(160,168,185,0.45)'
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(120,128,148,0.35)' // sombra interior
      g.beginPath(); g.arc(x - r * 0.18, y - r * 0.18, r * 0.82, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(205,210,222,0.9)' // fondo del cráter
      g.beginPath(); g.arc(x + r * 0.08, y + r * 0.08, r * 0.7, 0, Math.PI * 2); g.fill()
      g.strokeStyle = 'rgba(255,255,255,0.9)' // borde iluminado
      g.lineWidth = Math.max(1.5, r * 0.12)
      g.beginPath(); g.arc(x, y, r, Math.PI * 0.1, Math.PI * 0.95); g.stroke()
    }
  }

  // ---------- lógica ----------
  room() {
    return Math.max(0, stats.capacity(this.s.lv.cap) - this.s.bucket)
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
        const w = 1 - Math.sqrt(d2) / r
        let take = Math.min(v, v * pow * (0.4 + 0.6 * w) + 0.01)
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

  puff() {
    const x = Math.random() * this.W, y = Math.random() * this.H
    const r = 15 + Math.random() * 35, amt = 0.15 + Math.random() * 0.25
    const { cols, rows, dust } = this
    const c0 = Math.max(0, Math.floor((x - r) / CELL)), c1 = Math.min(cols - 1, Math.floor((x + r) / CELL))
    const r0 = Math.max(0, Math.floor((y - r) / CELL)), r1 = Math.min(rows - 1, Math.floor((y + r) / CELL))
    for (let cy = r0; cy <= r1; cy++)
      for (let cx = c0; cx <= c1; cx++) {
        const dx = (cx + 0.5) * CELL - x, dy = (cy + 0.5) * CELL - y
        const d = Math.sqrt(dx * dx + dy * dy) / r
        if (d > 1) continue
        const i = cy * cols + cx
        dust[i] = Math.min(1, dust[i] + amt * (1 - d) * (0.6 + Math.random() * 0.4))
      }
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
    const r = stats.radius(this.s.lv.size)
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

  empty() {
    const s = this.s
    if (s.bucket <= 0) return
    const coins = s.bucket * stats.value(s.lv.value)
    s.coins += coins
    s.bucket = 0
    const p = this.mouse.in ? this.canisterPos() : { x: this.W / 2, y: this.H / 2 }
    this.floats.push({ x: p.x, y: p.y - 40, t: 0, text: `+${Math.floor(coins)}` })
    this.events?.onEmpty?.(coins)
  }

  // Un robot por cada bahía con modelo comprado
  syncRobots() {
    const bays = this.s.bays
    this.robots = this.robots.filter((rb) => bays[rb.bay]?.model >= 0)
    bays.forEach((b, i) => {
      if (b.model < 0 || this.robots.some((rb) => rb.bay === i)) return
      this.robots.push({ bay: i, x: Math.random() * this.W, y: Math.random() * this.H, a: Math.random() * 6.28, da: 0, turn: 0 })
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
    const coins = b.load * stats.value(this.s.lv.value)
    this.s.coins += coins
    b.load = 0
    this.floats.push({ x: rb.x, y: rb.y - 30, t: 0, text: `+${Math.floor(coins)}` })
  }

  // Clic en el suelo: si es sobre un robot lo vacía; si no, vacía tu bidón
  click(x, y) {
    const rb = this.robotAt(x, y)
    if (rb && this.s.bays[rb.bay].load > 0) this.collectRobot(rb)
    else this.empty()
  }

  update(dt) {
    const s = this.s
    // polvo que vuelve a entrar
    this.puffAcc += stats.regen(s.lv.regen) * dt
    while (this.puffAcc >= 1) {
      this.puff()
      this.puffAcc--
    }
    // robots
    this.syncRobots()
    for (const rb of this.robots) {
      const b = s.bays[rb.bay]
      const m = ROBOTS[b.model]
      if (b.load >= m.tank) continue // lleno: se queda quieto esperando a que lo vacíes
      rb.turn -= dt
      if (rb.turn <= 0) {
        rb.da = (Math.random() - 0.5) * 2
        rb.turn = 0.5 + Math.random() * 2
      }
      rb.a += rb.da * dt
      rb.x += Math.cos(rb.a) * m.v * dt
      rb.y += Math.sin(rb.a) * m.v * dt
      const pad = m.r
      if (rb.x < pad || rb.x > this.W - pad) { rb.a = Math.PI - rb.a; rb.x = Math.max(pad, Math.min(this.W - pad, rb.x)) }
      if (rb.y < pad || rb.y > this.H - pad) { rb.a = -rb.a; rb.y = Math.max(pad, Math.min(this.H - pad, rb.y)) }
      const got = this.sweepAt(rb.x, rb.y, m.r, m.pow, m.tank - b.load)
      b.load += got
      s.total += got
    }
    // vaciado automático
    const every = stats.autoEvery(s.lv.auto)
    if (every > 0) {
      this.autoTimer += dt
      if (this.autoTimer >= every) {
        this.autoTimer = 0
        this.empty()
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
    const { dust, img } = this
    const d = img.data
    for (let i = 0, k = 0; i < dust.length; i++, k += 4) {
      d[k] = 128 // gris puro y plano
      d[k + 1] = 131
      d[k + 2] = 140
      d[k + 3] = Math.min(1, dust[i]) * 255
    }
    this.sctx.putImageData(img, 0, 0)
    const g = this.c.dust.getContext('2d')
    g.clearRect(0, 0, this.W, this.H)
    g.imageSmoothingEnabled = true
    g.drawImage(this.small, 0, 0, this.cols * CELL, this.rows * CELL)
  }

  // Posición del bidón: siempre pegado al cursor (abajo a la izquierda; el mango va a la derecha)
  canisterPos() {
    const m = this.mouse
    const r = stats.radius(this.s.lv.size)
    return { x: m.x - r * 1.1 - 30, y: m.y + r * 0.3 + 10 }
  }

  drawCanister(g) {
    if (!this.mouse.in) return
    const s = this.s
    const cap = stats.capacity(s.lv.cap)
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
      const msg = 'Clic para vaciar'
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
    drawTool(g, tool(l).id, m.x, m.y, stats.radius(l), m.tilt, this.room() <= 0, performance.now() / 1000)
  }

  draw() {
    this.drawDust()
    const g = this.c.ov.getContext('2d')
    g.clearRect(0, 0, this.W, this.H)
    const t = performance.now() / 1000
    for (const rb of this.robots) {
      const b = this.s.bays[rb.bay]
      const m = ROBOTS[b.model]
      drawRobot(g, m.id, rb.x, rb.y, m.r, rb.a, t, b.load, m.tank)
    }
    // partículas volando al bidón
    const b = this.canisterPos()
    g.fillStyle = 'rgba(128,131,140,0.95)'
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
  }
}
