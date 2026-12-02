// Piezas de la Supernave: están al fondo de las cuevas ocultas (2 en cada una, ver cave.js).
// Con las 8 se construye la Supernave en el hangar secreto de la base.
export const PARTS = [
  { id: 'engine', name: 'Motor de fusión' },
  { id: 'wingL', name: 'Ala izquierda' },
  { id: 'wingR', name: 'Ala derecha' },
  { id: 'cockpit', name: 'Cabina' },
  { id: 'shield', name: 'Generador de escudo' },
  { id: 'thruster', name: 'Propulsor' },
  { id: 'core', name: 'Núcleo de antimateria' },
  { id: 'antenna', name: 'Antena cuántica' },
]

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }

const icons = {
  engine(g) { g.fillStyle = '#f97316'; g.fillRect(-7, -5, 14, 10); g.fillStyle = '#fde047'; circle(g, 0, 0, 3); g.fill() },
  wingL(g) { g.fillStyle = '#c4b5fd'; g.beginPath(); g.moveTo(6, -2); g.lineTo(-8, -8); g.lineTo(-6, 6); g.closePath(); g.fill() },
  wingR(g) { g.fillStyle = '#c4b5fd'; g.beginPath(); g.moveTo(-6, -2); g.lineTo(8, -8); g.lineTo(6, 6); g.closePath(); g.fill() },
  cockpit(g) { g.fillStyle = '#67e8f9'; g.beginPath(); g.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2); g.fill() },
  shield(g) { g.strokeStyle = '#38bdf8'; g.lineWidth = 3; circle(g, 0, 0, 7); g.stroke() },
  thruster(g) { g.fillStyle = '#94a3b8'; g.fillRect(-4, -7, 8, 10); g.fillStyle = '#f97316'; g.beginPath(); g.moveTo(-4, 3); g.lineTo(4, 3); g.lineTo(0, 9); g.fill() },
  core(g) { g.fillStyle = '#f0abfc'; circle(g, 0, 0, 6); g.fill(); g.fillStyle = '#fff'; circle(g, 0, 0, 2.5); g.fill() },
  antenna(g) { g.strokeStyle = '#e2e8f0'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 7); g.lineTo(0, -6); g.stroke(); g.fillStyle = '#facc15'; circle(g, 0, -7, 3); g.fill() },
}

// Pieza: hexágono metálico morado que brilla, con su icono
export function drawPart(g, id, x, y, t) {
  g.save()
  g.translate(x, y)
  const p = 0.5 + 0.5 * Math.sin(t * 3)
  g.fillStyle = `rgba(167,139,250,${0.2 + p * 0.25})`
  circle(g, 0, 0, 24 + p * 4); g.fill()
  g.rotate(Math.sin(t) * 0.2)
  g.beginPath()
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 15, Math.sin(a) * 15)
  }
  g.closePath()
  g.fillStyle = '#312e81'
  g.fill()
  g.strokeStyle = '#a78bfa'
  g.lineWidth = 2.5
  g.stroke()
  icons[id](g)
  g.restore()
}
