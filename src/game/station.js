// Base lunar vista desde arriba: módulo central octogonal (la entrada), módulos hexagonales
// unidos por pasillos con nervios, pista de aterrizaje, paneles solares, depósitos y una torre
// de antena. Al entrar caminando en el módulo central apareces dentro de la base.

const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
const ngon = (x, y, r, n, rot = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(rot + (i / n) * Math.PI * 2) * r, y + Math.sin(rot + (i / n) * Math.PI * 2) * r])
const shadowOf = (pts, dx = 6, dy = 8) => pts.map(([x, y]) => [x + dx, y + dy])

// Módulo con techo de cristal en facetas triangulares
function module(g, x, y, r, n, glass, rot = 0) {
  const outer = ngon(x, y, r, n, rot)
  const inner = ngon(x, y, r * 0.78, n, rot)
  g.fillStyle = 'rgba(0,0,0,0.25)'; poly(g, shadowOf(outer)); g.fill()
  g.fillStyle = '#94a3b8'; poly(g, outer); g.fill()
  g.strokeStyle = '#334155'; g.lineWidth = 3; g.stroke()
  // facetas de cristal: más claras hacia la luz (arriba-izquierda)
  inner.forEach(([px, py], i) => {
    const [qx, qy] = inner[(i + 1) % n]
    const lit = (px + qx) / 2 - x + ((py + qy) / 2 - y) < 0
    g.fillStyle = lit ? glass[0] : glass[1]
    poly(g, [[x, y], [px, py], [qx, qy]]); g.fill()
    g.strokeStyle = 'rgba(30,41,59,0.45)'; g.lineWidth = 1.5; g.stroke()
  })
  // remaches del marco
  g.fillStyle = '#475569'
  for (const [px, py] of outer) g.fillRect(px + (x - px) * 0.11 - 2, py + (y - py) * 0.11 - 2, 4, 4)
}

// Pasillo recto con nervios
function corridor(g, x0, y0, x1, y1, w) {
  const len = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0)
  g.save(); g.translate(x0, y0); g.rotate(a)
  g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(4, -w / 2 + 7, len, w)
  g.fillStyle = '#64748b'; g.fillRect(0, -w / 2, len, w)
  g.fillStyle = '#cbd5e1'; g.fillRect(0, -w / 2 + 4, len, w - 8)
  g.fillStyle = '#94a3b8'
  for (let t = 14; t < len - 6; t += 22) g.fillRect(t, -w / 2, 5, w)
  g.fillStyle = '#38bdf8'; g.fillRect(0, -1.5, len, 3) // tira de luz
  g.restore()
}

function hazardRect(g, x, y, w, h) {
  g.save()
  g.beginPath(); g.rect(x, y, w, h); g.clip()
  for (let k = -h; k < w + h; k += 12) { g.fillStyle = (k / 12) % 2 ? '#111827' : '#facc15'; poly(g, [[x + k, y], [x + k + 6, y], [x + k + 6 + h, y + h], [x + k + h, y + h]]); g.fill() }
  g.restore()
}

// (x, y) = centro del módulo principal; r = radio de entrada; near = el jugador está cerca
export function drawBase(g, x, y, r, t, near) {
  g.save()
  g.translate(x, y)
  g.lineJoin = 'miter'
  // pasillos
  corridor(g, 0, 0, -r * 2.1, -r * 0.9, 30)
  corridor(g, 0, 0, r * 2.2, -r * 0.6, 30)
  corridor(g, 0, 0, r * 1.5, r * 1.7, 30)
  corridor(g, -r * 0.7, r * 0.5, -r * 1.7, r * 1.05, 22)
  // pista de aterrizaje cuadrada con chevrones
  const px = -r * 2.3, py = r * 1.35, ps = r * 1.25
  g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(px - ps / 2 + 6, py - ps / 2 + 8, ps, ps)
  g.fillStyle = '#334155'; g.fillRect(px - ps / 2, py - ps / 2, ps, ps)
  hazardRect(g, px - ps / 2, py - ps / 2, ps, 8); hazardRect(g, px - ps / 2, py + ps / 2 - 8, ps, 8)
  g.strokeStyle = '#facc15'; g.lineWidth = 4
  for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const yy = py + s * (ps * 0.2 + k * 10); g.beginPath(); g.moveTo(px - ps * 0.32, yy + s * 8); g.lineTo(px - ps * 0.22, yy); g.lineTo(px - ps * 0.32, yy - s * 8); g.stroke() }
  g.font = `700 ${Math.round(r * 0.55)}px "Chakra Petch", system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = '#facc15'; g.fillText('H', px + 6, py + 2)
  for (const [lx, ly] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.fillStyle = Math.sin(t * 4 + lx + ly) > 0 ? '#f87171' : '#7f1d1d'; g.fillRect(px + lx * (ps / 2 - 10) - 3, py + ly * (ps / 2 - 18) - 3, 6, 6) }
  // paneles solares en filas inclinadas
  for (let i = 0; i < 3; i++) {
    const sx = r * 2.55 + i * r * 0.42, sy = r * 0.35
    g.save(); g.translate(sx, sy); g.transform(1, 0, -0.25, 1, 0, 0)
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(6, 8, r * 0.36, r * 0.95)
    g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, r * 0.36, r * 0.95)
    g.strokeStyle = 'rgba(147,197,253,0.6)'; g.lineWidth = 1.2
    for (let k = 1; k < 5; k++) { g.beginPath(); g.moveTo(0, (r * 0.95 * k) / 5); g.lineTo(r * 0.36, (r * 0.95 * k) / 5); g.stroke() }
    g.beginPath(); g.moveTo(r * 0.18, 0); g.lineTo(r * 0.18, r * 0.95); g.stroke()
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.strokeRect(0, 0, r * 0.36, r * 0.95)
    g.restore()
  }
  // depósitos de combustible y cajas
  for (const [dx, dy] of [[-r * 0.9, -r * 1.75], [-r * 0.55, -r * 1.85]]) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(dx + 5, dy - 20 + 7, 26, 44)
    g.fillStyle = '#f97316'; g.fillRect(dx, dy - 20, 26, 44)
    g.fillStyle = '#fdba74'; g.fillRect(dx + 3, dy - 18, 6, 40)
    g.strokeStyle = '#7c2d12'; g.lineWidth = 2; g.strokeRect(dx, dy - 20, 26, 44)
  }
  for (const [dx, dy, s] of [[r * 0.75, r * 0.95, 24], [r * 0.98, r * 1.05, 18], [r * 0.82, r * 1.22, 20]]) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(dx + 4, dy + 5, s, s)
    g.fillStyle = '#e2e8f0'; g.fillRect(dx, dy, s, s)
    g.fillStyle = '#0ea5e9'; g.fillRect(dx, dy + s / 2 - 2, s, 4)
    g.strokeStyle = '#334155'; g.lineWidth = 1.5; g.strokeRect(dx, dy, s, s)
  }
  // módulos secundarios hexagonales
  module(g, -r * 2.1, -r * 0.9, r * 0.6, 6, ['#c7d2fe', '#6366f1'], Math.PI / 6)
  module(g, r * 2.2, -r * 0.6, r * 0.55, 6, ['#bbf7d0', '#16a34a'], Math.PI / 6)
  module(g, r * 1.5, r * 1.7, r * 0.5, 6, ['#fde68a', '#d97706'], Math.PI / 6)
  // torre de antena de celosía con plato que gira
  g.save(); g.translate(r * 2.2, -r * 0.6)
  g.strokeStyle = '#334155'; g.lineWidth = 2
  g.strokeRect(-6, -r * 1.1, 12, r * 0.6)
  for (let k = 0; k < 5; k++) { const yy = -r * 1.1 + k * r * 0.12; g.beginPath(); g.moveTo(-6, yy); g.lineTo(6, yy + r * 0.12); g.stroke() }
  g.translate(0, -r * 1.1); g.rotate(t * 1.2)
  g.fillStyle = '#e2e8f0'; poly(g, [[-r * 0.28, -4], [r * 0.28, -4], [r * 0.2, 10], [-r * 0.2, 10]]); g.fill()
  g.strokeStyle = '#334155'; g.stroke()
  g.fillStyle = '#ef4444'; g.fillRect(-3, -10, 6, 6)
  g.restore()
  // módulo principal octogonal
  module(g, 0, 0, r, 8, ['#e0f2fe', '#38bdf8'], Math.PI / 8)
  // puerta (abajo) con franjas y escalones
  hazardRect(g, -r * 0.32, r * 0.86, r * 0.64, 10)
  g.fillStyle = '#475569'; for (let k = 0; k < 3; k++) g.fillRect(-r * 0.26 + k * 2, r * 0.98 + k * 7, r * 0.52 - k * 4, 5)
  // marco de entrada que brilla (octógono discontinuo)
  const p = 0.5 + 0.5 * Math.sin(t * 4)
  g.strokeStyle = near ? `rgba(74,222,128,${0.6 + 0.4 * p})` : `rgba(56,189,248,${0.35 + 0.3 * p})`
  g.lineWidth = 5; g.setLineDash([16, 10]); g.lineDashOffset = -t * 30
  poly(g, ngon(0, 0, r * 1.2, 8, Math.PI / 8)); g.stroke()
  g.setLineDash([])
  // luces de posición en los vértices
  ngon(0, 0, r * 1.02, 8, Math.PI / 8).forEach(([lx, ly], i) => { g.fillStyle = (i + Math.floor(t * 3)) % 2 ? '#fde047' : '#f97316'; g.fillRect(lx - 3, ly - 3, 6, 6) })
  // cartel con esquinas recortadas
  g.font = '700 15px "Chakra Petch", system-ui'
  g.textBaseline = 'alphabetic'
  const label = 'BASE LUNAR · ENTRA PARA VENDER Y COMPRAR'
  const w = g.measureText(label).width + 30, ty = -r * 1.2 - 44
  poly(g, [[-w / 2 + 8, ty], [w / 2, ty], [w / 2, ty + 28 - 8], [w / 2 - 8, ty + 28], [-w / 2, ty + 28], [-w / 2, ty + 8]])
  g.fillStyle = near ? '#15803d' : '#0f172a'; g.fill()
  g.strokeStyle = near ? '#86efac' : '#f97316'; g.lineWidth = 1.5; g.stroke()
  g.fillStyle = '#fff'; g.textAlign = 'center'
  g.fillText(label, 0, ty + 19)
  g.restore()
}
