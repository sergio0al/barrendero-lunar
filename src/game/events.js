// Eventos: de vez en cuando aparece un regalo misterioso en una casilla del mapa.
// Si llegas a tiempo y lo tocas con la herramienta, te da una mejora temporal o un premio.

export const FIRST_EVENT = 35 // segundos hasta el primer regalo
export const EVENT_GAP = [50, 100] // segundos entre regalos (mín, máx)
export const EVENT_TTL = 60 // segundos que dura el regalo antes de desaparecer

// dur = duración del efecto en segundos (0 = premio instantáneo)
export const EVENT_KINDS = [
  { id: 'gold', name: 'Polvo dorado', desc: 'El polvo vale ×2', dur: 45, color: '#facc15', weight: 3 },
  { id: 'giant', name: 'Herramienta gigante', desc: 'Tu herramienta es ×1,6 más grande', dur: 30, color: '#a78bfa', weight: 3 },
  { id: 'bag', name: 'Bidón enorme', desc: 'Tu bidón cabe ×3', dur: 40, color: '#38bdf8', weight: 2 },
  { id: 'turbo', name: 'Turbo robots', desc: 'Robots ×2 de rápidos y fuertes', dur: 45, color: '#2dd4bf', weight: 2 },
  { id: 'express', name: 'Venta exprés', desc: 'La plataforma vende ×5 de rápido', dur: 60, color: '#4ade80', weight: 2 },
  { id: 'chest', name: 'Cofre de monedas', desc: 'Monedas al instante', dur: 0, color: '#fb923c', weight: 2 },
]

export function pickKind() {
  const total = EVENT_KINDS.reduce((a, k) => a + k.weight, 0)
  let r = Math.random() * total
  for (const k of EVENT_KINDS) if ((r -= k.weight) < 0) return k
  return EVENT_KINDS[0]
}

export const kindById = (id) => EVENT_KINDS.find((k) => k.id === id)

// Regalo misterioso visto desde arriba: caja con lazo, rayos girando y brillo.
export function drawGift(g, x, y, t, ttl) {
  const pulse = 1 + Math.sin(t * 5) * 0.06
  const blink = ttl < 10 && Math.sin(t * 14) < 0 // parpadea cuando va a desaparecer
  g.save()
  g.translate(x, y)
  // rayos
  g.save()
  g.rotate(t * 0.8)
  g.fillStyle = 'rgba(253,224,71,0.35)'
  for (let i = 0; i < 10; i++) {
    g.rotate((Math.PI * 2) / 10)
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(-7, -58)
    g.lineTo(7, -58)
    g.closePath()
    g.fill()
  }
  g.restore()
  // halo
  const halo = g.createRadialGradient(0, 0, 4, 0, 0, 44)
  halo.addColorStop(0, 'rgba(255,255,255,0.8)')
  halo.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = halo
  g.beginPath(); g.arc(0, 0, 44, 0, Math.PI * 2); g.fill()
  if (!blink) {
    g.scale(pulse, pulse)
    g.rotate(Math.sin(t * 2) * 0.12)
    // sombra
    g.fillStyle = 'rgba(0,0,0,0.25)'
    g.beginPath(); g.roundRect(-16, -12, 36, 36, 6); g.fill()
    // caja
    g.fillStyle = '#ec4899'
    g.strokeStyle = '#831843'
    g.lineWidth = 2.5
    g.beginPath(); g.roundRect(-18, -18, 36, 36, 6); g.fill(); g.stroke()
    // cinta
    g.fillStyle = '#fde047'
    g.fillRect(-4, -18, 8, 36)
    g.fillRect(-18, -4, 36, 8)
    // lazo
    g.beginPath(); g.ellipse(-7, -2, 7, 4.5, -0.6, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(7, -2, 7, 4.5, 0.6, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ca8a04'
    g.beginPath(); g.arc(0, 0, 3.5, 0, Math.PI * 2); g.fill()
    // interrogación
    g.font = '700 14px Fredoka, system-ui'
    g.textAlign = 'center'
    g.fillStyle = '#fff'
    g.fillText('?', 11, -7)
  }
  g.restore()
}
