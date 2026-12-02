// Cuevas ocultas: su boca está dibujada en el suelo bajo el polvo y aparece al barrer.
// Por dentro son largas: túneles estrechos y anchos, salas, ramales con cofres, enemigos
// y al fondo una arena grande con el jefe de la cueva. Cada cueva sale siempre igual.

// zone = mini-zona; fx, fy = posición de la boca dentro de ella (0..1); boss = jefe (bosses.js)
export const CAVES = [
  { zone: 18, fx: 0.35, fy: 0.55, seed: 11, boss: 0 },
  { zone: 56, fx: 0.7, fy: 0.3, seed: 27, boss: 1 },
  { zone: 170, fx: 0.25, fy: 0.7, seed: 43, boss: 2 },
  { zone: 206, fx: 0.6, fy: 0.45, seed: 59, boss: 3 },
]
export const MOUTH_R = 46
export const ARENA_R = 520
const BODY = 16 // radio para chocar con las paredes
const BOX = 4600 // la cueva cabe en un cuadrado de este tamaño (sin contar la arena)
export const TILE = 1024 // la cueva se dibuja en trozos de este tamaño

// Generador pseudoaleatorio con semilla (la misma cueva siempre sale igual)
function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Camina desde p con ángulo a, sin salirse del cuadrado (rebota en sus bordes)
function step(R, p, a, len) {
  let x = p.x + Math.cos(a) * len, y = p.y + Math.sin(a) * len
  if (x < 0 || x > BOX) { a = Math.PI - a; x = p.x + Math.cos(a) * len }
  if (y < 0 || y > BOX) { a = -a; y = p.y + Math.sin(a) * len }
  return [{ x: Math.max(0, Math.min(BOX, x)), y: Math.max(0, Math.min(BOX, y)) }, a]
}

// Plano de la cueva: segmentos (túneles con ancho w), salas (círculos), entrada, arena,
// cofres, sitios de enemigos y adornos (para dibujarla por trozos)
export function generateCave(seed) {
  const R = rng(seed)
  const segs = [], rooms = [], chests = [], spawns = []
  const nodes = [{ x: BOX / 2, y: BOX / 2 }]
  let a = R() * Math.PI * 2
  // camino principal (largo)
  for (let i = 1; i <= 22; i++) {
    a += (R() - 0.5) * 1.3
    const len = 260 + R() * 200
    let q
    ;[q, a] = step(R, nodes[i - 1], a, len)
    nodes.push(q)
    const narrow = i % 2 === 1 && R() < 0.7
    segs.push({ ax: nodes[i - 1].x, ay: nodes[i - 1].y, bx: q.x, by: q.y, w: narrow ? 36 + R() * 14 : 64 + R() * 50 })
    if (i % 3 === 0) {
      const room = { x: q.x, y: q.y, r: 130 + R() * 110 }
      rooms.push(room)
      // enemigos en las salas: casi siempre saltarines y brutos
      const n = 2 + Math.floor(R() * 3)
      for (let k = 0; k < n; k++) spawns.push({ x: q.x + (R() - 0.5) * room.r, y: q.y + (R() - 0.5) * room.r, type: R() < 0.55 ? 'runner' : 'brute' })
      if (R() < 0.4) chests.push({ x: q.x + (R() - 0.5) * room.r * 0.8, y: q.y + (R() - 0.5) * room.r * 0.8 })
    } else if (R() < 0.5) spawns.push({ x: q.x, y: q.y, type: 'runner' })
  }
  const start = nodes[0]
  rooms.push({ x: start.x, y: start.y, r: 120 }) // sala de entrada
  // ramales sin salida con cofres (y a veces un titán custodiándolos)
  for (const k of [2, 5, 8, 11, 14, 17, 19]) {
    let b = a + (R() < 0.5 ? 1 : -1) * (1 + R())
    let p = nodes[k]
    for (let j = 0; j < 3; j++) {
      b += (R() - 0.5) * 1.2
      let q
      ;[q, b] = step(R, p, b, 170 + R() * 150)
      segs.push({ ax: p.x, ay: p.y, bx: q.x, by: q.y, w: 32 + R() * 32 })
      p = q
    }
    rooms.push({ x: p.x, y: p.y, r: 85 + R() * 40 })
    chests.push({ x: p.x, y: p.y })
    if (R() < 0.45) spawns.push({ x: p.x + 40, y: p.y + 40, type: 'titan' })
  }
  // arena del jefe al final, más allá del último nodo
  const last = nodes[nodes.length - 1]
  const ax = last.x + Math.cos(a) * (ARENA_R + 120), ay = last.y + Math.sin(a) * (ARENA_R + 120)
  segs.push({ ax: last.x, ay: last.y, bx: ax, by: ay, w: 70 })
  const arena = { x: ax, y: ay, r: ARENA_R }
  rooms.push(arena)

  // desplaza todo para que empiece en (pad, pad)
  const pad = 320
  const xs = [...segs.flatMap((s) => [s.ax, s.bx]), ...rooms.map((r) => r.x - r.r), ...rooms.map((r) => r.x + r.r)]
  const ys = [...segs.flatMap((s) => [s.ay, s.by]), ...rooms.map((r) => r.y - r.r), ...rooms.map((r) => r.y + r.r)]
  const ox = pad - Math.min(...xs), oy = pad - Math.min(...ys)
  const move = (o) => { o.x += ox; o.y += oy }
  for (const s of segs) { s.ax += ox; s.bx += ox; s.ay += oy; s.by += oy }
  rooms.forEach(move); chests.forEach(move); spawns.forEach(move)
  const cv = {
    segs, rooms, chests, arena,
    spawns: spawns.filter((sp) => Math.hypot(sp.x - (start.x), sp.y - (start.y)) > 500 && Math.hypot(sp.x - arena.x, sp.y - arena.y) > ARENA_R + 60),
    start: { x: start.x, y: start.y },
    w: Math.ceil(Math.max(...xs) + ox + pad),
    h: Math.ceil(Math.max(...ys) + oy + pad),
  }
  // los cofres y enemigos tienen que estar en el suelo
  cv.chests = cv.chests.filter((c) => caveWalk(cv, c.x, c.y))
  cv.spawns = cv.spawns.filter((c) => caveWalk(cv, c.x, c.y))
  cv.deco = decorate(cv, R)
  return cv
}

function distSeg(px, py, s) {
  const dx = s.bx - s.ax, dy = s.by - s.ay
  const t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (py - s.ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - (s.ax + dx * t), py - (s.ay + dy * t))
}

// ¿Cabe un cuerpo de radio `body` en (x, y) dentro de la cueva?
export function caveWalk(cv, x, y, body = BODY) {
  return cv.segs.some((s) => distSeg(x, y, s) < s.w - body) || cv.rooms.some((r) => Math.hypot(x - r.x, y - r.y) < r.r - body)
}

// Adornos repartidos por la cueva (posiciones fijas para poder dibujarla por trozos)
function decorate(cv, R) {
  const onFloor = () => {
    for (let k = 0; k < 30; k++) {
      const s = cv.segs[Math.floor(R() * cv.segs.length)]
      const t = R()
      const x = s.ax + (s.bx - s.ax) * t + (R() - 0.5) * s.w, y = s.ay + (s.by - s.ay) * t + (R() - 0.5) * s.w
      if (caveWalk(cv, x, y, 4)) return [x, y]
    }
    const r = cv.rooms[Math.floor(R() * cv.rooms.length)]
    return [r.x + (R() - 0.5) * r.r, r.y + (R() - 0.5) * r.r]
  }
  const d = { blobs: [], stains: [], pebbles: [], puddles: [], stal: [], shrooms: [] }
  for (let i = 0; i < (cv.w * cv.h) / 40000; i++) d.blobs.push([R() * cv.w, R() * cv.h, 20 + R() * 60])
  for (let i = 0; i < 400; i++) { const [x, y] = onFloor(); d.stains.push([x, y, 10 + R() * 30, 6 + R() * 16, R() * 3]) }
  for (let i = 0; i < 500; i++) { const [x, y] = onFloor(); d.pebbles.push([x, y, 3 + R() * 6]) }
  for (let i = 0; i < 30; i++) { const [x, y] = onFloor(); d.puddles.push([x, y, 30 + R() * 30, 14 + R() * 12, R() * 3]) }
  for (const s of cv.segs) {
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1
    const nx = -(s.by - s.ay) / len, ny = (s.bx - s.ax) / len
    for (let t = 0.1; t < 1; t += 0.2) for (const side of [-1, 1]) {
      if (R() < 0.4) continue
      d.stal.push([s.ax + (s.bx - s.ax) * t + nx * side * (s.w - 6), s.ay + (s.by - s.ay) * t + ny * side * (s.w - 6), 7 + R() * 9])
    }
  }
  for (const r of cv.rooms) for (let i = 0; i < (r === cv.arena ? 14 : 4); i++) {
    const a = R() * Math.PI * 2, dd = r.r * (0.6 + R() * 0.3)
    d.shrooms.push([r.x + Math.cos(a) * dd, r.y + Math.sin(a) * dd])
  }
  return d
}

const shade = ([r, g, b], k) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }

// Dibuja el trozo (tx, ty) de la cueva en un lienzo TILE×TILE
export function renderCaveTile(cv, P, tx, ty) {
  const c = document.createElement('canvas')
  c.width = TILE
  c.height = TILE
  const g = c.getContext('2d')
  const x0 = tx * TILE, y0 = ty * TILE
  const near = (x, y, m) => x > x0 - m && x < x0 + TILE + m && y > y0 - m && y < y0 + TILE + m
  g.translate(-x0, -y0)
  const base = P.floorRgb
  const rock = shade(base, 0.32), rockDark = shade(base, 0.22), edge = shade(base, 0.15)
  const ground = shade(base, 0.62), groundDark = shade(base, 0.52)
  g.fillStyle = rock
  g.fillRect(x0, y0, TILE, TILE)
  g.fillStyle = rockDark
  for (const [x, y, r] of cv.deco.blobs) if (near(x, y, r)) { circle(g, x, y, r); g.fill() }
  // contorno y suelo (túneles y salas)
  const shape = (extra, color) => {
    g.strokeStyle = color
    g.fillStyle = color
    g.lineCap = 'round'
    for (const s of cv.segs) { g.lineWidth = (s.w + extra) * 2; g.beginPath(); g.moveTo(s.ax, s.ay); g.lineTo(s.bx, s.by); g.stroke() }
    for (const r of cv.rooms) if (near(r.x, r.y, r.r + extra)) { circle(g, r.x, r.y, r.r + extra); g.fill() }
  }
  shape(14, edge)
  shape(6, rockDark)
  shape(0, ground)
  // la arena: suelo marcado con un gran círculo
  const A = cv.arena
  if (near(A.x, A.y, A.r)) {
    g.strokeStyle = shade(base, 0.45); g.lineWidth = 6; g.setLineDash([30, 20])
    circle(g, A.x, A.y, A.r - 60); g.stroke(); circle(g, A.x, A.y, A.r * 0.4); g.stroke(); g.setLineDash([])
  }
  g.fillStyle = groundDark
  for (const [x, y, rx, ry, rot] of cv.deco.stains) if (near(x, y, rx)) { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill() }
  for (const [x, y, r] of cv.deco.pebbles) if (near(x, y, r + 4)) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; circle(g, x + 2, y + 3, r); g.fill()
    g.fillStyle = shade(base, 0.45); circle(g, x, y, r); g.fill()
    g.strokeStyle = edge; g.lineWidth = 1.5; g.stroke()
  }
  for (const [x, y, rx, ry, rot] of cv.deco.puddles) if (near(x, y, rx)) {
    g.fillStyle = 'rgba(56,189,248,0.25)'; g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.ellipse(x - 8, y - 4, 10, 3, 0, 0, Math.PI * 2); g.fill()
  }
  for (const [x, y, r] of cv.deco.stal) if (near(x, y, r + 5)) {
    g.fillStyle = 'rgba(0,0,0,0.3)'; circle(g, x + 3, y + 4, r); g.fill()
    g.fillStyle = shade(base, 0.4); circle(g, x, y, r); g.fill()
    g.fillStyle = shade(base, 0.55); circle(g, x - r * 0.3, y - r * 0.3, r * 0.45); g.fill()
    g.strokeStyle = edge; g.lineWidth = 2; circle(g, x, y, r); g.stroke()
  }
  for (const [x, y] of cv.deco.shrooms) if (near(x, y, 20)) {
    g.fillStyle = 'rgba(167,243,208,0.25)'; circle(g, x, y, 16); g.fill()
    for (const [dx, dy, rr] of [[0, 0, 6], [7, 3, 4], [-6, 4, 3.5]]) {
      g.fillStyle = '#6ee7b7'; circle(g, x + dx, y + dy, rr); g.fill()
      g.fillStyle = '#ecfdf5'; circle(g, x + dx - 1, y + dy - 1, rr * 0.35); g.fill()
    }
  }
  // haz de luz en la entrada
  const st = cv.start
  if (near(st.x, st.y, 120)) {
    const sh = g.createRadialGradient(st.x, st.y, 10, st.x, st.y, 110)
    sh.addColorStop(0, 'rgba(254,249,195,0.55)'); sh.addColorStop(1, 'rgba(254,249,195,0)')
    g.fillStyle = sh; circle(g, st.x, st.y, 110); g.fill()
    g.font = '700 16px Fredoka, system-ui'; g.textAlign = 'center'; g.fillStyle = '#fef9c3'
    g.fillText('SALIDA (E)', st.x, st.y - 60)
  }
  return c
}

// Boca de la cueva en el suelo de la Luna (se dibuja bajo el polvo: aparece al barrer)
export function drawCaveMouth(g, x, y, P) {
  const base = P.floorRgb
  g.save()
  g.translate(x, y)
  g.fillStyle = shade(base, 1.08)
  g.beginPath(); g.ellipse(0, 0, MOUTH_R * 1.35, MOUTH_R * 1.1, 0, 0, Math.PI * 2); g.fill()
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2
    g.fillStyle = shade(base, 0.8)
    g.beginPath(); g.ellipse(Math.cos(a) * MOUTH_R * 1.2, Math.sin(a) * MOUTH_R * 0.98, 10, 7, a, 0, Math.PI * 2); g.fill()
    g.strokeStyle = shade(base, 0.55); g.lineWidth = 2; g.stroke()
  }
  const hole = g.createRadialGradient(-8, -10, 4, 0, 0, MOUTH_R)
  hole.addColorStop(0, '#000'); hole.addColorStop(0.7, '#0b0b10'); hole.addColorStop(1, shade(base, 0.35))
  g.fillStyle = hole
  g.beginPath(); g.ellipse(0, 0, MOUTH_R, MOUTH_R * 0.8, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = shade(base, 0.5); g.lineWidth = 3; g.stroke()
  g.restore()
}
