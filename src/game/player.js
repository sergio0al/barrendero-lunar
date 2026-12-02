// El barrendero: un astronauta visto desde arriba. Mira hacia `a` (rad).
// walk = fase de la animación de andar; riding = va sentado en un vehículo.
// hands = punto (en coordenadas del mundo) donde agarra la herramienta.
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }

export const BODY_R = 13

export function drawPlayer(g, x, y, a, walk, riding, hands, fill) {
  g.save()
  g.translate(x, y)
  // sombra
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.beginPath(); g.ellipse(4, 5, BODY_R + 2, BODY_R, 0, 0, Math.PI * 2); g.fill()
  g.rotate(a)

  // pies (se alternan al andar)
  if (!riding) {
    const s = Math.sin(walk) * 7
    g.fillStyle = '#475569'
    for (const [side, k] of [[-1, 1], [1, -1]]) {
      g.beginPath(); g.ellipse(s * k + 2, side * 6, 5.5, 3.5, 0, 0, Math.PI * 2); g.fill()
    }
  }

  // mochila = bidón (se llena de gris)
  g.fillStyle = '#334155'
  g.beginPath(); g.roundRect(-BODY_R - 6, -8, 11, 16, 4); g.fill()
  g.fillStyle = fill >= 1 ? '#ef4444' : '#94a3b8'
  const fh = 12 * Math.min(1, fill)
  g.beginPath(); g.roundRect(-BODY_R - 4, -6 + (12 - fh), 7, fh, 2); g.fill()

  // brazos hacia las manos
  const hx = Math.cos(-a) * (hands.x - x) - Math.sin(-a) * (hands.y - y)
  const hy = Math.sin(-a) * (hands.x - x) + Math.cos(-a) * (hands.y - y)
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 6; g.lineCap = 'round'
  for (const side of [-1, 1]) {
    g.beginPath(); g.moveTo(2, side * 10); g.lineTo(hx, hy + side * 3); g.stroke()
  }
  g.lineCap = 'butt'
  g.fillStyle = '#f97316'
  for (const side of [-1, 1]) { circle(g, hx, hy + side * 3, 3.5); g.fill() }

  // cuerpo (hombros del traje)
  const suit = g.createRadialGradient(-3, -3, 2, 0, 0, BODY_R + 2)
  suit.addColorStop(0, '#ffffff'); suit.addColorStop(1, '#cbd5e1')
  g.fillStyle = suit
  g.beginPath(); g.ellipse(0, 0, BODY_R * 0.8, BODY_R + 1, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#64748b'; g.lineWidth = 1.5; g.stroke()

  // casco con visor mirando hacia delante
  g.fillStyle = '#f8fafc'
  circle(g, 2, 0, 8.5); g.fill()
  g.strokeStyle = '#64748b'; g.lineWidth = 1.5; g.stroke()
  const visor = g.createLinearGradient(4, -6, 10, 6)
  visor.addColorStop(0, '#38bdf8'); visor.addColorStop(1, '#1e3a8a')
  g.fillStyle = visor
  g.beginPath(); g.ellipse(5.5, 0, 4.5, 6.5, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.7)'
  circle(g, 6, -3, 1.5); g.fill()
  g.restore()
}
