// Cuevas ocultas: su boca está dibujada en el suelo bajo el polvo y aparece al barrer.
// Por dentro son túneles (estrechos y anchos) y salas, generados siempre igual para cada cueva.
// Al fondo de cada una hay 2 piezas de la Supernave.

// zone = mini-zona; fx, fy = posición de la boca dentro de ella (0..1)
export const CAVES = [
  { zone: 18, fx: 0.35, fy: 0.55, seed: 11, parts: ['engine', 'wingL'] },
  { zone: 56, fx: 0.7, fy: 0.3, seed: 27, parts: ['wingR', 'cockpit'] },
  { zone: 170, fx: 0.25, fy: 0.7, seed: 43, parts: ['shield', 'thruster'] },
  { zone: 206, fx: 0.6, fy: 0.45, seed: 59, parts: ['core', 'antenna'] },
]
export const MOUTH_R = 46
const BODY = 16 // radio para chocar con las paredes (el barrendero va en su nave)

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

// Crea el plano de la cueva: segmentos (túneles con ancho w), salas (círculos), entrada, fondo y botín
export function generateCave(seed) {
  const R = rng(seed)
  const segs = [], rooms = []
  const nodes = [{ x: 0, y: 0 }]
  let a = R() * Math.PI * 2
  // camino principal
  for (let i = 1; i <= 12; i++) {
    a += (R() - 0.5) * 1.5
    const len = 230 + R() * 200
    const p = nodes[i - 1]
    nodes.push({ x: p.x + Math.cos(a) * len, y: p.y + Math.sin(a) * len })
    const narrow = i % 2 === 1 && R() < 0.7
    segs.push({ ax: p.x, ay: p.y, bx: nodes[i].x, by: nodes[i].y, w: narrow ? 34 + R() * 16 : 62 + R() * 48 })
    if (i % 3 === 0) rooms.push({ x: nodes[i].x, y: nodes[i].y, r: 120 + R() * 90 })
  }
  const start = { x: 0, y: 0 }
  const end = nodes[nodes.length - 1]
  rooms.push({ x: start.x, y: start.y, r: 115 }) // sala de entrada
  rooms.push({ x: end.x, y: end.y, r: 175 }) // sala del fondo
  // ramales sin salida (con cristales al final)
  const loot = []
  for (const k of [3, 7, 9]) {
    let b = a + (R() < 0.5 ? 1 : -1) * (1 + R())
    let p = nodes[k]
    for (let j = 0; j < 3; j++) {
      b += (R() - 0.5) * 1.2
      const len = 160 + R() * 140
      const q = { x: p.x + Math.cos(b) * len, y: p.y + Math.sin(b) * len }
      segs.push({ ax: p.x, ay: p.y, bx: q.x, by: q.y, w: 30 + R() * 30 })
      p = q
    }
    rooms.push({ x: p.x, y: p.y, r: 70 + R() * 30 })
    loot.push({ x: p.x, y: p.y })
  }
  // marco: desplaza todo para que empiece en (pad, pad)
  const pad = 320
  const xs = [...segs.flatMap((s) => [s.ax, s.bx]), ...rooms.map((r) => r.x)]
  const ys = [...segs.flatMap((s) => [s.ay, s.by]), ...rooms.map((r) => r.y)]
  const ox = pad - Math.min(...xs), oy = pad - Math.min(...ys)
  for (const s of segs) { s.ax += ox; s.bx += ox; s.ay += oy; s.by += oy }
  for (const r of rooms) { r.x += ox; r.y += oy }
  for (const l of loot) { l.x += ox; l.y += oy }
  return {
    segs,
    rooms,
    loot,
    start: { x: start.x + ox, y: start.y + oy },
    end: { x: end.x + ox, y: end.y + oy },
    w: Math.ceil(Math.max(...xs) + ox + pad),
    h: Math.ceil(Math.max(...ys) + oy + pad),
  }
}

function distSeg(px, py, s) {
  const dx = s.bx - s.ax, dy = s.by - s.ay
  const t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (py - s.ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - (s.ax + dx * t), py - (s.ay + dy * t))
}

// ¿Se puede estar en (x, y) dentro de la cueva?
export function caveWalk(cv, x, y) {
  return cv.segs.some((s) => distSeg(x, y, s) < s.w - BODY) || cv.rooms.some((r) => Math.hypot(x - r.x, y - r.y) < r.r - BODY)
}

const shade = ([r, g, b], k) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }

// Dibuja la cueva (una vez) en un lienzo, con los colores de la luna actual
export function renderCave(cv, P, seed) {
  const R = rng(seed + 999)
  const c = document.createElement('canvas')
  c.width = cv.w
  c.height = cv.h
  const g = c.getContext('2d')
  const base = P.floorRgb
  const rock = shade(base, 0.32), rockDark = shade(base, 0.22), edge = shade(base, 0.15)
  const ground = shade(base, 0.62), groundDark = shade(base, 0.52)
  // roca maciza con vetas
  g.fillStyle = rock
  g.fillRect(0, 0, cv.w, cv.h)
  g.fillStyle = rockDark
  for (let i = 0; i < (cv.w * cv.h) / 40000; i++) { circle(g, R() * cv.w, R() * cv.h, 20 + R() * 60); g.fill() }
  // contorno (un poco más ancho que el suelo) y suelo encima
  const shape = (extra, color) => {
    g.strokeStyle = color
    g.fillStyle = color
    g.lineCap = 'round'
    for (const s of cv.segs) { g.lineWidth = (s.w + extra) * 2; g.beginPath(); g.moveTo(s.ax, s.ay); g.lineTo(s.bx, s.by); g.stroke() }
    for (const r of cv.rooms) { circle(g, r.x, r.y, r.r + extra); g.fill() }
  }
  shape(14, edge)
  shape(6, rockDark)
  shape(0, ground)
  // manchas y piedrecitas en el suelo
  const onFloor = () => {
    for (let k = 0; k < 20; k++) {
      const s = cv.segs[Math.floor(R() * cv.segs.length)]
      const t = R()
      const x = s.ax + (s.bx - s.ax) * t + (R() - 0.5) * s.w, y = s.ay + (s.by - s.ay) * t + (R() - 0.5) * s.w
      if (caveWalk(cv, x, y)) return [x, y]
    }
    const r = cv.rooms[Math.floor(R() * cv.rooms.length)]
    return [r.x + (R() - 0.5) * r.r, r.y + (R() - 0.5) * r.r]
  }
  g.fillStyle = groundDark
  for (let i = 0; i < 120; i++) { const [x, y] = onFloor(); g.beginPath(); g.ellipse(x, y, 10 + R() * 30, 6 + R() * 16, R() * 3, 0, Math.PI * 2); g.fill() }
  for (let i = 0; i < 160; i++) {
    const [x, y] = onFloor()
    const r = 3 + R() * 6
    g.fillStyle = 'rgba(0,0,0,0.25)'; circle(g, x + 2, y + 3, r); g.fill()
    g.fillStyle = shade(base, 0.45); circle(g, x, y, r); g.fill()
    g.strokeStyle = edge; g.lineWidth = 1.5; g.stroke()
  }
  // charcos
  for (let i = 0; i < 10; i++) {
    const [x, y] = onFloor()
    g.fillStyle = 'rgba(56,189,248,0.25)'; g.beginPath(); g.ellipse(x, y, 30 + R() * 30, 14 + R() * 12, R() * 3, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.2)'; g.beginPath(); g.ellipse(x - 8, y - 4, 10, 3, 0, 0, Math.PI * 2); g.fill()
  }
  // estalagmitas pegadas a las paredes de los túneles
  for (const s of cv.segs) {
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay)
    const nx = -(s.by - s.ay) / len, ny = (s.bx - s.ax) / len
    for (let t = 0.1; t < 1; t += 0.22) {
      for (const side of [-1, 1]) {
        if (R() < 0.4) continue
        const x = s.ax + (s.bx - s.ax) * t + nx * side * (s.w - 6), y = s.ay + (s.by - s.ay) * t + ny * side * (s.w - 6)
        const r = 7 + R() * 9
        g.fillStyle = 'rgba(0,0,0,0.3)'; circle(g, x + 3, y + 4, r); g.fill()
        g.fillStyle = shade(base, 0.4); circle(g, x, y, r); g.fill()
        g.fillStyle = shade(base, 0.55); circle(g, x - r * 0.3, y - r * 0.3, r * 0.45); g.fill()
        g.strokeStyle = edge; g.lineWidth = 2; circle(g, x, y, r); g.stroke()
      }
    }
  }
  // setas que brillan en las salas
  for (const r of cv.rooms) {
    for (let i = 0; i < 4; i++) {
      const a = R() * Math.PI * 2, d = r.r * (0.6 + R() * 0.3)
      const x = r.x + Math.cos(a) * d, y = r.y + Math.sin(a) * d
      g.fillStyle = 'rgba(167,243,208,0.25)'; circle(g, x, y, 16); g.fill()
      for (const [dx, dy, rr] of [[0, 0, 6], [7, 3, 4], [-6, 4, 3.5]]) {
        g.fillStyle = '#6ee7b7'; circle(g, x + dx, y + dy, rr); g.fill()
        g.fillStyle = '#ecfdf5'; circle(g, x + dx - 1, y + dy - 1, rr * 0.35); g.fill()
      }
    }
  }
  // haz de luz en la entrada
  const sh = g.createRadialGradient(cv.start.x, cv.start.y, 10, cv.start.x, cv.start.y, 110)
  sh.addColorStop(0, 'rgba(254,249,195,0.55)'); sh.addColorStop(1, 'rgba(254,249,195,0)')
  g.fillStyle = sh; circle(g, cv.start.x, cv.start.y, 110); g.fill()
  g.font = '700 16px Fredoka, system-ui'; g.textAlign = 'center'; g.fillStyle = '#fef9c3'
  g.fillText('SALIDA (E)', cv.start.x, cv.start.y - 60)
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
