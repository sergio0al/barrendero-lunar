// Base lunar vista desde arriba: cúpula central (la entrada), módulos unidos por
// pasillos, pista de aterrizaje y paneles solares. Al entrar caminando en la cúpula
// se abre el menú de la base.

function rr(g, x, y, w, h, r) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }

function dome(g, x, y, r, tint) {
  g.fillStyle = 'rgba(0,0,0,0.25)'
  circle(g, x + 6, y + 8, r); g.fill()
  g.fillStyle = '#94a3b8'
  circle(g, x, y, r); g.fill()
  const glass = g.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r * 0.9)
  glass.addColorStop(0, '#f8fafc'); glass.addColorStop(1, tint)
  g.fillStyle = glass
  circle(g, x, y, r * 0.86); g.fill()
  // nervios de la cúpula
  g.strokeStyle = 'rgba(51,65,85,0.35)'; g.lineWidth = 1.5
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI
    g.beginPath(); g.moveTo(x + Math.cos(a) * r * 0.86, y + Math.sin(a) * r * 0.86); g.lineTo(x - Math.cos(a) * r * 0.86, y - Math.sin(a) * r * 0.86); g.stroke()
  }
  circle(g, x, y, r * 0.5); g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.6)'
  g.beginPath(); g.ellipse(x - r * 0.35, y - r * 0.4, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2); g.fill()
}

function corridor(g, x0, y0, x1, y1, w) {
  g.strokeStyle = 'rgba(0,0,0,0.22)'; g.lineWidth = w
  g.beginPath(); g.moveTo(x0 + 5, y0 + 7); g.lineTo(x1 + 5, y1 + 7); g.stroke()
  g.strokeStyle = '#64748b'; g.lineWidth = w
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke()
  g.strokeStyle = '#cbd5e1'; g.lineWidth = w - 6
  g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke()
}

// (x, y) = centro de la cúpula principal; r = radio de entrada; near = el jugador está cerca
export function drawBase(g, x, y, r, t, near) {
  g.save()
  g.translate(x, y)
  g.lineCap = 'butt'
  // pasillos
  corridor(g, 0, 0, -r * 2.1, -r * 0.9, 26)
  corridor(g, 0, 0, r * 2.2, -r * 0.6, 26)
  corridor(g, 0, 0, r * 1.5, r * 1.7, 26)
  // pista de aterrizaje
  g.fillStyle = 'rgba(0,0,0,0.22)'
  circle(g, -r * 2.2 + 6, r * 1.3 + 8, r * 0.75); g.fill()
  g.fillStyle = '#334155'
  circle(g, -r * 2.2, r * 1.3, r * 0.75); g.fill()
  g.strokeStyle = '#facc15'; g.lineWidth = 4
  circle(g, -r * 2.2, r * 1.3, r * 0.6); g.stroke()
  g.font = `700 ${Math.round(r * 0.55)}px Fredoka, system-ui`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = '#facc15'
  g.fillText('H', -r * 2.2, r * 1.3 + 2)
  corridor(g, -r * 0.7, r * 0.6, -r * 1.6, r * 1.1, 16)
  // paneles solares
  for (let i = 0; i < 3; i++) {
    const px = r * 2.6 + i * r * 0.42, py = r * 0.4
    g.fillStyle = 'rgba(0,0,0,0.22)'
    rr(g, px + 5, py + 7, r * 0.36, r * 0.9, 4); g.fill()
    g.fillStyle = '#1e3a8a'
    rr(g, px, py, r * 0.36, r * 0.9, 4); g.fill()
    g.strokeStyle = 'rgba(147,197,253,0.55)'; g.lineWidth = 1.5
    for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(px, py + (r * 0.9 * k) / 4); g.lineTo(px + r * 0.36, py + (r * 0.9 * k) / 4); g.stroke() }
  }
  // módulos
  dome(g, -r * 2.1, -r * 0.9, r * 0.6, '#a5b4fc')
  dome(g, r * 2.2, -r * 0.6, r * 0.55, '#86efac')
  dome(g, r * 1.5, r * 1.7, r * 0.5, '#fcd34d')
  // antena que gira
  g.save(); g.translate(r * 2.2, -r * 0.6); g.rotate(t * 1.5)
  g.strokeStyle = '#334155'; g.lineWidth = 4
  g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 0.45, 0); g.stroke()
  g.fillStyle = '#e2e8f0'
  g.beginPath(); g.ellipse(r * 0.45, 0, r * 0.1, r * 0.25, 0, 0, Math.PI * 2); g.fill()
  g.restore()
  // cúpula principal
  dome(g, 0, 0, r, '#7dd3fc')
  // puerta / zona de entrada brillante
  const p = 0.5 + 0.5 * Math.sin(t * 4)
  g.strokeStyle = near ? `rgba(74,222,128,${0.6 + 0.4 * p})` : `rgba(56,189,248,${0.35 + 0.3 * p})`
  g.lineWidth = 6
  g.setLineDash([14, 10])
  g.lineDashOffset = -t * 30
  circle(g, 0, 0, r * 1.18); g.stroke()
  g.setLineDash([])
  // luces
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + t * 0.5
    g.fillStyle = (i + Math.floor(t * 4)) % 2 ? '#fde047' : '#f97316'
    circle(g, Math.cos(a) * r * 0.93, Math.sin(a) * r * 0.93, 3.5); g.fill()
  }
  // cartel
  g.font = '700 16px Fredoka, system-ui'
  g.textBaseline = 'alphabetic'
  const label = 'BASE LUNAR · entra para vender y comprar'
  const w = g.measureText(label).width + 24
  g.fillStyle = near ? '#16a34a' : '#0f172a'
  rr(g, -w / 2, -r * 1.18 - 40, w, 28, 14); g.fill()
  g.fillStyle = '#fff'
  g.fillText(label, 0, -r * 1.18 - 20)
  g.restore()
}
