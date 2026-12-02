// Punto de venta: plataforma en la primera casilla (zona de inicio).
// Con la herramienta encima, el bidón se va vaciando poco a poco y cobras lo que sale.

function rr(g, x, y, w, h, r) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

export function drawStation(g, x, y, r, t, active, progress) {
  g.save()
  g.translate(x, y)
  // sombra
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.beginPath(); g.arc(6, 8, r, 0, Math.PI * 2); g.fill()
  // anillo de seguridad amarillo/negro
  const seg = 20
  for (let i = 0; i < seg; i++) {
    g.fillStyle = i % 2 ? '#111827' : '#facc15'
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, r, (i / seg) * Math.PI * 2, ((i + 1) / seg) * Math.PI * 2)
    g.closePath()
    g.fill()
  }
  g.strokeStyle = '#111827'
  g.lineWidth = 3
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke()
  // plataforma metálica
  const plate = g.createLinearGradient(-r, -r, r, r)
  plate.addColorStop(0, '#e2e8f0')
  plate.addColorStop(1, '#94a3b8')
  g.fillStyle = plate
  g.beginPath(); g.arc(0, 0, r * 0.84, 0, Math.PI * 2); g.fill()
  g.stroke()
  // tolva con rejilla (brilla en verde mientras vende)
  const gr = r * 0.5
  g.fillStyle = active ? '#14532d' : '#1e293b'
  g.beginPath(); g.arc(0, 0, gr, 0, Math.PI * 2); g.fill()
  g.save()
  g.beginPath(); g.arc(0, 0, gr, 0, Math.PI * 2); g.clip()
  g.rotate(active ? t * 2 : 0)
  g.strokeStyle = active ? '#4ade80' : '#475569'
  g.lineWidth = 3
  for (let i = -4; i <= 4; i++) {
    g.beginPath(); g.moveTo(i * gr * 0.25, -gr); g.lineTo(i * gr * 0.25, gr); g.stroke()
  }
  g.restore()
  g.lineWidth = 3
  g.strokeStyle = '#0f172a'
  g.beginPath(); g.arc(0, 0, gr, 0, Math.PI * 2); g.stroke()
  // anillo de progreso del vaciado
  if (active) {
    g.strokeStyle = '#4ade80'
    g.lineWidth = 6
    g.lineCap = 'round'
    g.beginPath()
    g.arc(0, 0, r * 0.67, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * progress)
    g.stroke()
    g.lineCap = 'butt'
  }
  // tornillos
  g.fillStyle = '#64748b'
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3
    g.beginPath(); g.arc(Math.cos(a) * r * 0.72, Math.sin(a) * r * 0.72, 3, 0, Math.PI * 2); g.fill()
  }
  // cartel
  g.font = '700 15px Fredoka, system-ui'
  g.textAlign = 'center'
  const label = active ? 'VENDIENDO…' : 'PUNTO DE VENTA'
  const w = g.measureText(label).width + 22
  g.fillStyle = active ? '#16a34a' : '#0f172a'
  rr(g, -w / 2, r + 10, w, 26, 13)
  g.fill()
  g.fillStyle = '#fff'
  g.fillText(label, 0, r + 28)
  g.restore()
}
