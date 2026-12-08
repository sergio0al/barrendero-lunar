// Superficie de la Luna (lo que aparece al barrer). Estilo de facetas planas:
// placas de regolito, cráteres dentados, rocas facetadas, grietas y restos de
// misiones antiguas. La luz viene siempre de arriba a la izquierda.

const hash = (i, j) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return s - Math.floor(s)
}
const shade = ([r, g, b], k) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`

// Generador con semilla para esta mini-zona
function rng(seed) {
  let n = 0
  return () => hash(n++, seed)
}

function poly(g, pts) {
  g.beginPath()
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)))
  g.closePath()
}

// Polígono irregular "redondo" (para cráteres y rocas): n vértices con radio variable
function lump(R, x, y, r, n, rough = 0.3, sy = 1) {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + R() * 0.3
    const rr = r * (1 - rough / 2 + R() * rough)
    return [x + Math.cos(a) * rr, y + Math.sin(a) * rr * sy]
  })
}

// ---------------------------------------------------------------- piezas del suelo
function slabs(g, R, W, H, c) {
  // placas de regolito: cuadrícula con las esquinas desplazadas
  const S = 150
  const cols = Math.ceil(W / S) + 1, rows = Math.ceil(H / S) + 1
  const pt = []
  for (let y = 0; y <= rows; y++) {
    pt.push([])
    for (let x = 0; x <= cols; x++) pt[y].push([x * S + (R() - 0.5) * S * 0.55, y * S + (R() - 0.5) * S * 0.55])
  }
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const q = [pt[y][x], pt[y][x + 1], pt[y + 1][x + 1], pt[y + 1][x]]
      g.fillStyle = shade(c.base, 0.95 + R() * 0.09)
      poly(g, q); g.fill()
      g.strokeStyle = c.seam; g.lineWidth = 1.5; g.stroke()
    }
}

function crack(g, R, x, y, len, c, depth = 0) {
  let a = R() * Math.PI * 2
  const pts = [[x, y]]
  for (let i = 0; i < len; i++) {
    a += (R() - 0.5) * 1.1
    const [px, py] = pts[pts.length - 1]
    pts.push([px + Math.cos(a) * (14 + R() * 18), py + Math.sin(a) * (14 + R() * 18)])
    if (depth < 1 && R() < 0.18) crack(g, R, pts[pts.length - 1][0], pts[pts.length - 1][1], Math.floor(len / 2), c, depth + 1)
  }
  const line = (w, col, ox, oy) => {
    g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'miter'
    g.beginPath(); pts.forEach(([px, py], i) => (i ? g.lineTo(px + ox, py + oy) : g.moveTo(px + ox, py + oy))); g.stroke()
  }
  line(depth ? 2 : 3, c.rim, 1.5, 1.5) // borde iluminado
  line(depth ? 1.2 : 2, c.line, 0, 0)
}

function crater(g, R, x, y, r, c) {
  const sy = 0.82
  // rayos de material expulsado
  if (r > 26) {
    g.strokeStyle = c.ray; g.lineCap = 'round'
    const n = 7 + Math.floor(R() * 6)
    for (let i = 0; i < n; i++) {
      const a = R() * Math.PI * 2, l = r * (1.6 + R() * 1.8)
      g.lineWidth = 2 + R() * 4
      g.beginPath(); g.moveTo(x + Math.cos(a) * r * 1.1, y + Math.sin(a) * r * 1.1 * sy); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l * sy); g.stroke()
    }
    g.lineCap = 'butt'
  }
  const rim = lump(R, x, y, r * 1.22, 13, 0.22, sy)
  const bowl = lump(R, x, y, r, 12, 0.18, sy)
  g.fillStyle = c.rim; poly(g, rim); g.fill()
  g.strokeStyle = c.line; g.lineWidth = 2; g.stroke()
  g.fillStyle = c.bowl; poly(g, bowl); g.fill()
  // sombra recta en la pared de arriba a la izquierda
  g.save()
  poly(g, bowl); g.clip()
  g.fillStyle = c.bowlShadow
  poly(g, [[x - r * 1.4, y - r * 1.4], [x + r * 1.2, y - r * 1.4], [x + r * 0.2, y - r * 0.15], [x - r * 1.4, y + r * 0.5]]); g.fill()
  g.restore()
  g.strokeStyle = c.line; g.lineWidth = 2.5; poly(g, bowl); g.stroke()
  // piedrecitas en el borde
  for (let i = 0; i < Math.floor(r / 10); i++) {
    const a = R() * Math.PI * 2
    boulder(g, R, x + Math.cos(a) * r * 1.25, y + Math.sin(a) * r * 1.25 * sy, 3 + R() * 5, c)
  }
}

function boulder(g, R, x, y, r, c) {
  const pts = lump(R, x, y, r, 5 + Math.floor(R() * 3), 0.45)
  g.fillStyle = 'rgba(0,0,0,0.16)'
  poly(g, pts.map(([px, py]) => [px + r * 0.45, py + r * 0.6])); g.fill()
  g.fillStyle = c.rock; poly(g, pts); g.fill()
  // cara iluminada (arriba-izquierda) y cara en sombra
  const cx = x + r * 0.15, cy = y + r * 0.1
  const lit = pts.filter(([px, py]) => px - x + py - y < 0)
  if (lit.length >= 2) { g.fillStyle = c.rimLit; poly(g, [[cx, cy], ...lit]); g.fill() }
  const dark = pts.filter(([px, py]) => px - x + py - y > r * 0.5)
  if (dark.length >= 2) { g.fillStyle = c.rockDark; poly(g, [[cx, cy], ...dark]); g.fill() }
  g.strokeStyle = c.line; g.lineWidth = r > 8 ? 2 : 1.4; poly(g, pts); g.stroke()
}

// ---------------------------------------------------------------- restos de misiones antiguas
const props = {
  flag(g, R, x, y, c) {
    g.fillStyle = 'rgba(0,0,0,0.18)'; poly(g, [[x, y], [x + 46, y + 10], [x + 46, y + 14], [x, y + 4]]); g.fill()
    g.fillStyle = '#64748b'; g.fillRect(x - 2, y - 52, 4, 54)
    const cols = ['#ef4444', '#f8fafc', '#2563eb']
    cols.forEach((col, i) => { g.fillStyle = col; poly(g, [[x + 2, y - 52 + i * 8], [x + 36, y - 50 + i * 8 + Math.sin(i) * 2], [x + 36, y - 42 + i * 8], [x + 2, y - 44 + i * 8]]); g.fill() })
    g.strokeStyle = c.line; g.lineWidth = 1.5; g.strokeRect(x + 2, y - 52, 34, 24)
    for (let i = 0; i < 6; i++) { g.fillStyle = c.bowl; g.fillRect(x - 30 + i * 9 + R() * 3, y + 12 + (i % 2) * 8, 6, 3) } /* huellas */
  },
  satellite(g, R, x, y, c) {
    g.save(); g.translate(x, y); g.rotate(R() * 6)
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-58, -6, 120, 26)
    for (const s of [-1, 1]) {
      g.fillStyle = '#1e3a8a'; g.fillRect(s > 0 ? 18 : -62, -10, 44, 22)
      g.strokeStyle = '#93c5fd'; g.lineWidth = 1
      for (let k = 1; k < 4; k++) { const xx = (s > 0 ? 18 : -62) + k * 11; g.beginPath(); g.moveTo(xx, -10); g.lineTo(xx, 12); g.stroke() }
      g.beginPath(); g.moveTo(s > 0 ? 18 : -62, 1); g.lineTo(s > 0 ? 62 : -18, 1); g.stroke()
    }
    g.fillStyle = '#d1d5db'; g.fillRect(-16, -14, 32, 30)
    g.strokeStyle = c.line; g.lineWidth = 2; g.strokeRect(-16, -14, 32, 30)
    g.fillStyle = '#f59e0b'; g.fillRect(-10, -8, 20, 4)
    g.strokeStyle = '#6b7280'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, -14); g.lineTo(8, -34); g.lineTo(18, -30); g.stroke() // antena doblada
    g.restore()
    // marca del impacto
    g.strokeStyle = c.line; g.lineWidth = 1.5
    for (let i = 0; i < 5; i++) { const a = R() * 6; g.beginPath(); g.moveTo(x + Math.cos(a) * 70, y + Math.sin(a) * 40); g.lineTo(x + Math.cos(a) * 95, y + Math.sin(a) * 55); g.stroke() }
  },
  tracks(g, R, x, y, c, W, H) {
    let a = R() * Math.PI * 2, px = x, py = y
    g.strokeStyle = c.track; g.lineWidth = 5; g.setLineDash([7, 5])
    const pts = []
    for (let i = 0; i < 30; i++) { a += (R() - 0.5) * 0.35; px += Math.cos(a) * 40; py += Math.sin(a) * 40; pts.push([px, py, a]); if (px < -50 || py < -50 || px > W + 50 || py > H + 50) break }
    for (const s of [-1, 1]) {
      g.beginPath()
      pts.forEach(([qx, qy, qa], i) => { const ox = Math.cos(qa + Math.PI / 2) * 14 * s, oy = Math.sin(qa + Math.PI / 2) * 14 * s; if (i) g.lineTo(qx + ox, qy + oy); else g.moveTo(qx + ox, qy + oy) })
      g.stroke()
    }
    g.setLineDash([])
  },
  crates(g, R, x, y, c) {
    for (let i = 0; i < 3; i++) {
      const s = 22 + R() * 12, cx = x + (R() - 0.5) * 70, cy = y + (R() - 0.5) * 40
      g.save(); g.translate(cx, cy); g.rotate((R() - 0.5) * 0.8)
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-s / 2 + 4, -s / 2 + 5, s, s)
      g.fillStyle = i % 2 ? '#e2e8f0' : '#cbd5e1'; g.fillRect(-s / 2, -s / 2, s, s)
      g.fillStyle = '#f97316'; g.fillRect(-s / 2, -3, s, 6)
      g.strokeStyle = c.line; g.lineWidth = 1.8; g.strokeRect(-s / 2, -s / 2, s, s)
      g.restore()
    }
  },
  sign(g, R, x, y, c, W, H, seed) {
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x + 4, y + 2, 60, 6)
    g.fillStyle = '#475569'; g.fillRect(x - 2, y - 46, 4, 48)
    g.fillStyle = '#facc15'; poly(g, [[x - 34, y - 54], [x + 26, y - 54], [x + 38, y - 44], [x + 26, y - 34], [x - 34, y - 34]]); g.fill()
    g.strokeStyle = '#111827'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#111827'; g.font = '700 11px "Chakra Petch", system-ui'; g.textAlign = 'center'
    g.fillText(`SECTOR ${String(Math.floor(seed / 977) % 1000).padStart(3, '0')}`, x - 2, y - 40)
  },
  meteor(g, R, x, y, c) {
    crater(g, R, x, y, 34, c)
    const pts = lump(R, x, y, 13, 6, 0.4)
    g.fillStyle = '#7c3aed'; poly(g, pts); g.fill()
    g.fillStyle = '#c4b5fd'; poly(g, [[x, y], ...pts.slice(0, 3)]); g.fill()
    g.strokeStyle = '#2e1065'; g.lineWidth = 2; poly(g, pts); g.stroke()
  },
  antenna(g, R, x, y, c) {
    g.save(); g.translate(x, y); g.rotate(R() * 6)
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-4, 4, 110, 10)
    g.strokeStyle = '#94a3b8'; g.lineWidth = 3
    g.beginPath(); g.moveTo(0, 0); g.lineTo(100, 0); g.moveTo(0, 8); g.lineTo(100, 8); g.stroke()
    g.lineWidth = 1.5
    for (let k = 0; k < 10; k++) { g.beginPath(); g.moveTo(k * 10, 0); g.lineTo(k * 10 + 10, 8); g.stroke() } // celosía
    g.fillStyle = '#e2e8f0'; poly(g, [[100, -14], [118, 4], [100, 22], [108, 4]]); g.fill()
    g.strokeStyle = c.line; g.stroke()
    g.restore()
  },
  boots(g, R, x, y, c) {
    let a = R() * Math.PI * 2, px = x, py = y
    for (let i = 0; i < 14; i++) {
      a += (R() - 0.5) * 0.5; px += Math.cos(a) * 22; py += Math.sin(a) * 22
      const s = i % 2 ? 1 : -1
      g.save(); g.translate(px + Math.cos(a + Math.PI / 2) * 7 * s, py + Math.sin(a + Math.PI / 2) * 7 * s); g.rotate(a)
      g.fillStyle = c.bowl; g.fillRect(-7, -4, 14, 8)
      g.fillStyle = c.bowlShadow; for (let k = 0; k < 3; k++) g.fillRect(-5 + k * 4, -3, 2, 6)
      g.restore()
    }
  },
}
const PROP_KEYS = Object.keys(props)

// Luna Glacial: placas de hielo liso con reflejos, grietas blancas, montones de nieve y escarcha
function iceFloor(g, R, W, H) {
  for (let k = 0; k < 7; k++) {
    const x = R() * W, y = R() * H, rx = 60 + R() * 140, ry = rx * (0.35 + R() * 0.3), rot = R() * Math.PI
    g.fillStyle = 'rgba(186,230,253,0.45)'
    g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.55)'
    g.lineWidth = 2
    for (let s = 0; s < 3; s++) { const o = (s - 1) * ry * 0.35; g.beginPath(); g.moveTo(x - rx * 0.5 + o, y - ry * 0.2 + o); g.lineTo(x - rx * 0.1 + o, y - ry * 0.45 + o); g.stroke() }
  }
  g.strokeStyle = 'rgba(255,255,255,0.7)'
  g.lineWidth = 1.2
  for (let k = 0; k < 6; k++) {
    let x = R() * W, y = R() * H, a = R() * Math.PI * 2
    g.beginPath(); g.moveTo(x, y)
    for (let s = 0; s < 6; s++) { a += (R() - 0.5) * 1.2; x += Math.cos(a) * 22; y += Math.sin(a) * 22; g.lineTo(x, y) }
    g.stroke()
  }
  for (let k = 0; k < 9; k++) {
    const x = R() * W, y = R() * H, r = 18 + R() * 34
    g.fillStyle = 'rgba(148,163,184,0.25)'
    g.beginPath(); g.ellipse(x + 3, y + 5, r, r * 0.45, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(248,250,252,0.9)'
    g.beginPath(); g.ellipse(x, y, r, r * 0.42, 0, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.15, r * 0.55, r * 0.3, 0, 0, Math.PI * 2); g.fill()
  }
  g.fillStyle = 'rgba(255,255,255,0.85)'
  for (let k = 0; k < (W * H) / 9000; k++) { const x = R() * W, y = R() * H; g.fillRect(x - 2, y - 0.5, 4, 1); g.fillRect(x - 0.5, y - 2, 1, 4) }
}

// Luna Fúngica: manchas de musgo, raíces que serpentean, setitas pequeñas y motas que brillan
function fungiFloor(g, R, W, H) {
  for (let k = 0; k < 10; k++) {
    const x = R() * W, y = R() * H, rx = 50 + R() * 130, ry = rx * (0.4 + R() * 0.4)
    g.fillStyle = R() < 0.5 ? 'rgba(88,28,135,0.35)' : 'rgba(21,94,117,0.25)'
    g.beginPath(); g.ellipse(x, y, rx, ry, R() * Math.PI, 0, Math.PI * 2); g.fill()
  }
  g.lineCap = 'round'
  for (let k = 0; k < 7; k++) {
    let x = R() * W, y = R() * H, a = R() * Math.PI * 2
    g.strokeStyle = 'rgba(46,16,101,0.7)'
    g.lineWidth = 3 + R() * 4
    g.beginPath(); g.moveTo(x, y)
    for (let s = 0; s < 9; s++) { a += (R() - 0.5) * 0.9; x += Math.cos(a) * 26; y += Math.sin(a) * 26; g.lineTo(x, y) }
    g.stroke()
  }
  g.lineCap = 'butt'
  for (let k = 0; k < 22; k++) { // setitas
    const x = R() * W, y = R() * H, r = 3 + R() * 6
    const hue = R() < 0.6 ? 290 + R() * 40 : 170 + R() * 30
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(x + 2, y + 2, r, r * 0.8, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = `hsl(${hue},70%,55%)`; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.25, 0, Math.PI * 2); g.fill()
  }
  for (let k = 0; k < (W * H) / 7000; k++) { const x = R() * W, y = R() * H; g.fillStyle = R() < 0.5 ? 'rgba(217,249,157,0.7)' : 'rgba(240,171,252,0.6)'; g.fillRect(x - 1, y - 1, 2, 2) }
}

// ---------------------------------------------------------------- suelo de una mini-zona
export function renderRock(g, W, H, P, seed) {
  const R = rng(seed)
  const base = P.floorRgb
  const c = {
    base,
    seam: shade(base, 0.86),
    bowl: shade(base, 0.84),
    bowlShadow: shade(base, 0.7),
    rim: shade(base, 1.06),
    rimLit: shade(base, 1.14),
    rock: shade(base, 0.8),
    rockDark: shade(base, 0.62),
    ray: shade(base, 1.04),
    track: shade(base, 0.8),
    line: shade(base, 0.48),
  }
  g.fillStyle = shade(base, 1)
  g.fillRect(0, 0, W, H)
  slabs(g, R, W, H, c)
  // grietas
  for (let k = 0; k < 5; k++) crack(g, R, R() * W, R() * H, 8 + Math.floor(R() * 10), c)
  if (P.ice) iceFloor(g, R, W, H)
  if (P.fungi) fungiFloor(g, R, W, H)

  // cráteres: unos pocos grandes y varios pequeños
  const n = 2 + Math.floor(R() * 3)
  for (let k = 0; k < n; k++) crater(g, R, R() * W, R() * H, 30 + R() ** 2 * 70, c)
  for (let k = 0; k < 8; k++) crater(g, R, R() * W, R() * H, 8 + R() * 14, c)
  // resto de una misión antigua (uno por mini-zona, a veces dos)
  const pick = (k) => PROP_KEYS[Math.floor(hash(seed, k) * PROP_KEYS.length)]
  props[pick(1)](g, R, 200 + R() * (W - 400), 160 + R() * (H - 320), c, W, H, seed)
  if (hash(seed, 9) < 0.35) props[pick(2)](g, R, 200 + R() * (W - 400), 160 + R() * (H - 320), c, W, H, seed)
  // rocas facetadas y guijarros
  for (let k = 0; k < 26; k++) boulder(g, R, R() * W, R() * H, 6 + R() ** 2 * 18, c)
  g.fillStyle = c.rock
  for (let k = 0; k < (W * H) / 3000; k++) {
    const x = R() * W, y = R() * H, s = 1.5 + R() * 3
    poly(g, [[x, y - s], [x + s, y + s * 0.6], [x - s, y + s * 0.6]]); g.fill()
  }
}
