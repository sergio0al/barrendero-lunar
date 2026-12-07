// Piezas de la Supernave: cada jefe de cueva suelta una al ser derrotado (ver bosses.js).
// Con las 4 se construye la Supernave en el hangar secreto de la base.
export const PARTS = [
  { id: 'engine', name: 'Motor de fusión' },
  { id: 'wings', name: 'Alas estelares' },
  { id: 'cockpit', name: 'Cabina blindada' },
  { id: 'core', name: 'Núcleo de antimateria' },
]

// Cada luna tiene sus 4 piezas (las sueltan sus jefes) y con ellas se construye su nave secreta.
// id de la pieza: 'engine' en la primera luna, 'engine@2' en la tercera…
export const partId = (base, m = 0) => (m ? `${base}@${m}` : base)
export const partBase = (id) => String(id).split('@')[0]
export const partMoon = (id) => +(String(id).split('@')[1] ?? 0)
export const partName = (id) => PARTS.find((p) => p.id === partBase(id))?.name ?? '?'
// ¿Cuántas piezas de la luna m tiene p?
export const partsOf = (p, m) => PARTS.filter((pt) => (p?.parts || []).includes(partId(pt.id, m))).length

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }

const icons = {
  engine(g) { g.fillStyle = '#f97316'; g.fillRect(-7, -5, 14, 10); g.fillStyle = '#fde047'; circle(g, 0, 0, 3); g.fill() },
  wings(g) { g.fillStyle = '#c4b5fd'; g.beginPath(); g.moveTo(0, -2); g.lineTo(-9, -8); g.lineTo(-7, 6); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, -2); g.lineTo(9, -8); g.lineTo(7, 6); g.closePath(); g.fill() },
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
  icons[partBase(id)]?.(g)
  g.restore()
}
