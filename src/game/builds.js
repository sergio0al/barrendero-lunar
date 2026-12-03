// Sistema de construcción: estructuras que se colocan en la superficie sobre una cuadrícula.
// Las cintas llevan sacos de polvo hasta la base (se venden solos) o hasta un buzón.
// Cada estructura ocupa una casilla de GRID px y mira hacia `d` (0 → derecha, 1 ↓, 2 ←, 3 ↑).

export const GRID = 40
export const DX = [1, 0, -1, 0]
export const DY = [0, 1, 0, -1]
export const BELT_V = 2.2 // casillas por segundo que avanza un saco
export const VAC_R = 190 // radio que limpia el aspirador
export const TURRET_R = 330 // alcance de la torreta
export const PAD_NEAR = 26 // distancia para usar el telepuerto
export const HOPPER_NEAR = 30 // distancia para descargar en el buzón

// base/mult = precio: base × mult^(número que ya tienes de ese tipo)
export const BUILDS = [
  { id: 'belt', name: 'Cinta', desc: 'Lleva sacos de polvo. Si entra en la base, se venden solos.', base: 15, mult: 1, color: '#facc15' },
  { id: 'hopper', name: 'Buzón', desc: 'Ponte encima para vaciar el bidón. Saca el polvo por su cinta.', base: 250, mult: 2, color: '#f97316' },
  { id: 'vacuum', name: 'Aspirador', desc: 'Aspira solo el polvo de su alrededor y lo manda a la cinta.', base: 900, mult: 1.7, color: '#0ea5e9' },
  { id: 'drill', name: 'Perforadora', desc: 'Saca polvo del regolito sin parar. Necesita cinta hasta la base.', base: 2000, mult: 1.75, color: '#a3e635' },
  { id: 'turret', name: 'Torreta', desc: 'Dispara a los aliens cercanos con el daño de tu arma.', base: 6000, mult: 1.8, color: '#ef4444' },
  { id: 'telepad', name: 'Telepuerto', desc: 'Pulsa E encima para ir a la base. Al salir vuelves aquí.', base: 20000, mult: 2.5, color: '#22d3ee' },
]
export const buildById = (id) => BUILDS.find((b) => b.id === id)
export const buildCost = (id, n) => {
  const B = buildById(id)
  return Math.floor(B.base * B.mult ** n)
}
export const PRODUCERS = new Set(['hopper', 'vacuum', 'drill'])

const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }
const ngon = (r, n, rot = 0) => Array.from({ length: n }, (_, i) => [Math.cos(rot + (i / n) * Math.PI * 2) * r, Math.sin(rot + (i / n) * Math.PI * 2) * r])

function hazard(g, x, y, w, h) {
  g.save()
  g.beginPath(); g.rect(x, y, w, h); g.clip()
  for (let k = -h; k < w + h; k += 8) { g.fillStyle = (k / 8) % 2 ? '#111827' : '#facc15'; poly(g, [[x + k, y], [x + k + 4, y], [x + k + 4 + h, y + h], [x + k + h, y + h]]); g.fill() }
  g.restore()
}

// Boquilla de salida en el lado al que mira (coordenadas locales, mirando a +x)
function nozzle(g, color) {
  g.fillStyle = '#334155'; g.fillRect(14, -7, 8, 14)
  g.fillStyle = color; poly(g, [[16, -4], [21, 0], [16, 4]]); g.fill()
}

// Indicador de llenado (0..1) en el borde inferior
function gauge(g, f, color) {
  g.fillStyle = '#0f172a'; g.fillRect(-14, 15, 28, 4)
  g.fillStyle = color; g.fillRect(-13, 16, 26 * Math.max(0, Math.min(1, f)), 2)
}

const designs = {
  // Cinta: banda oscura con chevrones que avanzan y rodillos en los bordes
  belt(g, t) {
    const h = GRID / 2
    g.fillStyle = '#475569'; g.fillRect(-h, -h + 2, GRID, GRID - 4)
    g.fillStyle = '#1e293b'; g.fillRect(-h, -h + 7, GRID, GRID - 14)
    g.save()
    g.beginPath(); g.rect(-h, -h + 7, GRID, GRID - 14); g.clip()
    const off = (t * BELT_V * GRID) % 13
    g.strokeStyle = '#facc15'; g.lineWidth = 2.5; g.lineJoin = 'miter'
    for (let x = -h - 13 + off; x < h + 13; x += 13) { g.beginPath(); g.moveTo(x - 4, -6); g.lineTo(x + 2, 0); g.lineTo(x - 4, 6); g.stroke() }
    g.restore()
    g.fillStyle = '#94a3b8'
    for (let x = -h + 3; x < h; x += 8) { g.fillRect(x, -h + 3, 4, 3); g.fillRect(x, h - 6, 4, 3) }
  },
  // Buzón: tolva cuadrada con embudo y franjas de peligro
  hopper(g, t, b, fill) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-18, -16, 40, 40)
    nozzle(g, '#f97316')
    g.fillStyle = '#94a3b8'; g.fillRect(-20, -20, 38, 38)
    g.strokeStyle = '#334155'; g.lineWidth = 2; g.strokeRect(-20, -20, 38, 38)
    hazard(g, -20, -20, 38, 5)
    g.fillStyle = '#64748b'; poly(g, [[-15, -13], [13, -13], [6, 6], [-8, 6]]); g.fill()
    g.fillStyle = '#334155'; poly(g, [[-10, -9], [8, -9], [3, 3], [-5, 3]]); g.fill()
    g.fillStyle = '#0f172a'; g.fillRect(-4, -4, 6, 6)
    // luz que parpadea mientras recibe polvo
    g.fillStyle = b?.busy && Math.sin(t * 12) > 0 ? '#4ade80' : '#f97316'; g.fillRect(10, 8, 5, 5)
    gauge(g, fill, '#f97316')
  },
  // Aspirador: disco blanco con hélice que gira
  vacuum(g, t, b, fill) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; circle(g, 3, 4, 19); g.fill()
    nozzle(g, '#0ea5e9')
    g.fillStyle = '#e2e8f0'; circle(g, 0, 0, 18); g.fill()
    g.strokeStyle = '#334155'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#0f172a'; circle(g, 0, 0, 12); g.fill()
    g.save(); g.rotate(t * 9)
    g.fillStyle = '#38bdf8'
    for (let k = 0; k < 4; k++) { g.rotate(Math.PI / 2); poly(g, [[0, 0], [11, -3], [11, 4]]); g.fill() }
    g.restore()
    g.fillStyle = '#e2e8f0'; circle(g, 0, 0, 3); g.fill()
    gauge(g, fill, '#0ea5e9')
  },
  // Perforadora: base de acero con broca giratoria
  drill(g, t, b, fill) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-16, -16, 38, 38)
    nozzle(g, '#a3e635')
    g.fillStyle = '#475569'; g.fillRect(-19, -19, 36, 36)
    g.strokeStyle = '#1e293b'; g.lineWidth = 2; g.strokeRect(-19, -19, 36, 36)
    for (const [x, y] of [[-19, -19], [9, -19], [-19, 9], [9, 9]]) hazard(g, x, y, 8, 8)
    g.fillStyle = '#334155'; circle(g, -1, -1, 12); g.fill()
    g.save(); g.translate(-1, -1); g.rotate(t * 7)
    g.fillStyle = '#a3e635'; poly(g, ngon(10, 3)); g.fill()
    g.fillStyle = '#65a30d'; poly(g, ngon(6, 3, Math.PI)); g.fill()
    g.restore()
    // polvo que salta
    g.fillStyle = 'rgba(203,213,225,0.7)'
    for (let k = 0; k < 3; k++) { const a = t * 3 + k * 2.1, r = 10 + ((t * 20 + k * 7) % 8); circle(g, -1 + Math.cos(a) * r, -1 + Math.sin(a) * r, 1.6); g.fill() }
    gauge(g, fill, '#a3e635')
  },
  // Torreta: base octogonal y cabeza giratoria con dos cañones
  turret(g, t, b) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; poly(g, ngon(19, 8, Math.PI / 8).map(([x, y]) => [x + 3, y + 4])); g.fill()
    g.fillStyle = '#64748b'; poly(g, ngon(19, 8, Math.PI / 8)); g.fill()
    g.strokeStyle = '#1e293b'; g.lineWidth = 2; g.stroke()
    hazard(g, -6, 13, 12, 4)
    g.save(); g.rotate(b?.aim ?? t * 0.6)
    g.fillStyle = '#1f2937'; g.fillRect(4, -6, 18, 4); g.fillRect(4, 2, 18, 4)
    g.fillStyle = '#ef4444'; g.fillRect(20, -6, 3, 4); g.fillRect(20, 2, 3, 4)
    g.fillStyle = '#cbd5e1'; circle(g, 0, 0, 10); g.fill()
    g.strokeStyle = '#334155'; g.stroke()
    g.fillStyle = b?.flash > 0 ? '#fde047' : '#ef4444'; circle(g, 0, 0, 3.5); g.fill()
    g.restore()
  },
  // Telepuerto: plataforma redonda con anillos de energía
  telepad(g, t) {
    g.fillStyle = 'rgba(0,0,0,0.25)'; circle(g, 3, 4, 20); g.fill()
    g.fillStyle = '#334155'; circle(g, 0, 0, 20); g.fill()
    g.strokeStyle = '#0f172a'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#0f172a'; circle(g, 0, 0, 15); g.fill()
    for (let k = 0; k < 3; k++) {
      const f = (t * 0.8 + k / 3) % 1
      g.strokeStyle = `rgba(34,211,238,${1 - f})`; g.lineWidth = 2
      circle(g, 0, 0, 3 + f * 12); g.stroke()
    }
    g.fillStyle = '#22d3ee'
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; g.fillRect(Math.cos(a) * 17 - 2, Math.sin(a) * 17 - 2, 4, 4) }
  },
}

// Dibuja una estructura centrada en (x, y). b = datos de la estructura (puede faltar en vistas previas).
export function drawBuild(g, k, x, y, d, t, b = null, fill = 0) {
  g.save()
  g.translate(x, y)
  // las torretas y telepuertos no giran con la dirección (la torreta apunta sola)
  if (k !== 'turret' && k !== 'telepad') g.rotate((d * Math.PI) / 2)
  designs[k](g, t, b, fill)
  g.restore()
}

// Saco de polvo encima de una cinta
export function drawSack(g, x, y, dust) {
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 7, y - 5, 16, 14)
  g.fillStyle = `rgb(${dust.join(',')})`
  g.beginPath(); g.roundRect(x - 8, y - 7, 16, 14, 4); g.fill()
  g.strokeStyle = 'rgba(15,23,42,0.6)'; g.lineWidth = 1.5; g.stroke()
  g.fillStyle = '#78350f'; g.fillRect(x - 2, y - 8, 4, 4)
}
