// Interior de la base lunar: salas de formas distintas muy juntas alrededor de la Tolva,
// unidas por pasillos cortos. Solo se puede andar por salas y pasillos.
// Cada sala tiene una placa: al pisarla se abre lo que se compra allí.
//
// Las salas se diseñan en sus propias coordenadas ("diseño") y se colocan con un
// desplazamiento `off`: así su forma, su placa, su cartel y sus muebles se mueven juntos.
import { TOOLS } from './config'
import { drawTool } from './tools'
import { VEHICLES, drawVehicle } from './vehicles'
import { ROBOTS, drawRobot } from './robots'
import { WEAPONS, drawWeapon } from './aliens'
import { PARTS, drawPart } from './parts'

export const IW = 2600
export const IH = 1720
export const ENTRY = { x: 1350, y: 1560 } // donde apareces al entrar (pasillo de la esclusa)
export const PAD_R = 44
const BODY = 14 // radio del barrendero para chocar con las paredes

// rectángulo con esquinas cortadas → polígono
const cham = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]]

// Salas en coordenadas de diseño + desplazamiento
const DESIGN = [
  { id: 'tolva', name: 'Tolva', sub: 'Descarga el polvo', color: '#0ea5e9', off: [0, 0], px: 1350, py: 930, sign: [1350, 690],
    pts: [[1620, 860], [1485, 1094], [1215, 1094], [1080, 860], [1215, 626], [1485, 626]] },
  { id: 'tools', name: 'Taller', sub: 'Herramientas', color: '#a855f7', off: [0, 86], px: 1190, py: 390, sign: [1250, 300],
    pts: [[1080, 120], [1620, 120], [1620, 300], [1500, 300], [1500, 470], [1080, 470]] },
  { id: 'upgrades', name: 'Laboratorio', sub: 'Mejoras', color: '#f59e0b', off: [150, -24], px: 420, py: 360, sign: [460, 500],
    pts: [[260, 160], [800, 160], [860, 430], [600, 580], [220, 470]] },
  { id: 'weapons', name: 'Armería', sub: 'Armas', color: '#ef4444', off: [-130, 76], px: 2210, py: 400, sign: [1920, 345],
    pts: [[1880, 160], [2440, 160], [2500, 480], [1820, 480]] },
  { id: 'heal', name: 'Dormitorio', sub: 'Enfermería', color: '#22c55e', off: [540, -10], px: 380, py: 975, sign: [285, 735],
    pts: cham(100, 700, 370, 340, 50) },
  { id: 'super', name: 'Hangar secreto', sub: 'Supernave', color: '#8b5cf6', off: [-430, -10], px: 2470, py: 870, sign: [2420, 975],
    pts: [[2190, 740], [2520, 740], [2600, 870], [2520, 1000], [2190, 1000], [2120, 870]] },
  { id: 'vehicles', name: 'Garaje', sub: 'Vehículos', color: '#f43f5e', off: [150, -16], px: 900, py: 1270, sign: [470, 1232],
    pts: cham(260, 1180, 740, 440, 70) },
  { id: 'robots', name: 'Hangar de robots', sub: 'Robots', color: '#14b8a6', off: [-150, -16], px: 2360, py: 1340, sign: [1880, 1232],
    pts: [[1700, 1180], [2380, 1180], [2460, 1280], [2460, 1620], [1700, 1620]] },
]
const shift = ([x, y], [dx, dy]) => [x + dx, y + dy]
export const ROOMS = DESIGN.map((r) => {
  const [px, py] = shift([r.px, r.py], r.off)
  return { ...r, px, py, sign: shift(r.sign, r.off), pts: r.pts.map((p) => shift(p, r.off)) }
})
const AIRLOCK = cham(1220, 1164, 260, 230, 40) // esclusa de salida (sin placa)

// Pasillos cortos (90 px de ancho). Cada uno se mete al menos 2 × BODY (28 px)
// dentro de las salas que une, o el barrendero no puede pasar.
const HALLS = [
  { x: 1305, y: 516, w: 90, h: 150 }, // tolva ↔ taller
  { x: 970, y: 815, w: 160, h: 90 }, // tolva ↔ dormitorio
  { x: 1570, y: 815, w: 210, h: 90 }, // tolva ↔ hangar secreto
  { x: 1305, y: 1054, w: 90, h: 150 }, // tolva ↔ esclusa
  { x: 1305, y: 1354, w: 90, h: 380 }, // salida a la Luna
  { x: 940, y: 260, w: 180, h: 90 }, // laboratorio ↔ taller
  { x: 700, y: 480, w: 90, h: 250 }, // laboratorio ↔ dormitorio
  { x: 1580, y: 260, w: 210, h: 90 }, // taller ↔ armería
  { x: 1880, y: 516, w: 90, h: 254 }, // armería ↔ hangar secreto
  { x: 760, y: 990, w: 90, h: 214 }, // dormitorio ↔ garaje
  { x: 1880, y: 950, w: 90, h: 254 }, // hangar secreto ↔ hangar de robots
  { x: 1110, y: 1230, w: 150, h: 90 }, // garaje ↔ esclusa
  { x: 1440, y: 1230, w: 150, h: 90 }, // esclusa ↔ hangar de robots
]
// marcos de puerta donde cada pasillo cruza una pared: [x, y, 'h' | 'v']
const FRAMES = [
  [1350, 626, 'h'], [1350, 556, 'h'], [1080, 860, 'v'], [1010, 860, 'v'], [1620, 860, 'v'], [1702, 860, 'v'],
  [1350, 1094, 'h'], [1350, 1164, 'h'], [1350, 1394, 'h'], [988, 305, 'v'], [1080, 305, 'v'], [745, 538, 'h'],
  [745, 690, 'h'], [1620, 305, 'v'], [1737, 305, 'v'], [1925, 556, 'h'], [1925, 730, 'h'], [805, 1030, 'h'],
  [805, 1164, 'h'], [1925, 990, 'h'], [1925, 1164, 'h'], [1150, 1275, 'v'], [1220, 1275, 'v'], [1480, 1275, 'v'], [1550, 1275, 'v'],
]
const EXIT_Y = IH - 30

// ---------------------------------------------------------------- colisiones
function inPoly(pts, x, y) {
  let ins = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) ins = !ins
  }
  return ins
}
function edgeDist(pts, x, y) {
  let d = Infinity
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[j], [bx, by] = pts[i]
    const dx = bx - ax, dy = by - ay
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    d = Math.min(d, Math.hypot(x - ax - dx * t, y - ay - dy * t))
  }
  return d
}
const inRect = (r, x, y) => x - BODY >= r.x && x + BODY <= r.x + r.w && y - BODY >= r.y && y + BODY <= r.y + r.h
const SHAPES = [...ROOMS.map((r) => r.pts), AIRLOCK]

// ¿Se puede estar en (x, y)? (el cuerpo entero tiene que caber en una sala o un pasillo)
export function canWalk(x, y) {
  return HALLS.some((h) => inRect(h, x, y)) || SHAPES.some((p) => inPoly(p, x, y) && edgeDist(p, x, y) >= BODY)
}
export const isExit = (x, y) => y > EXIT_Y && x > 1305 && x < 1395

// ---------------------------------------------------------------- ayudas de dibujo
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, r)) } // radio nunca negativo
const line = (g, x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
const bbox = (pts) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}
// caja con sombra, relleno y borde
function box(g, x, y, w, h, fill, stroke = '#334155', lw = 2) {
  g.fillStyle = 'rgba(15,23,42,0.22)'; g.fillRect(x + 4, y + 5, w, h)
  g.fillStyle = fill; g.fillRect(x, y, w, h)
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = lw; g.strokeRect(x, y, w, h) }
}

// --- muebles reutilizables (vista desde arriba) ---
function chair(g, x, y, a, color = '#475569') {
  g.save(); g.translate(x, y); g.rotate(a)
  g.fillStyle = 'rgba(15,23,42,0.22)'; g.fillRect(-9, -9, 20, 20)
  g.fillStyle = color; g.fillRect(-11, -11, 20, 20)
  g.fillStyle = '#1e293b'; g.fillRect(-11, -14, 20, 6) // respaldo
  g.restore()
}
function monitor(g, x, y, w, color) {
  g.fillStyle = '#0f172a'; g.fillRect(x, y, w, 24)
  g.fillStyle = color; g.fillRect(x + 3, y + 3, w - 6, 16)
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 6, y + 6, (w - 12) * 0.5, 2); g.fillRect(x + 6, y + 11, (w - 12) * 0.3, 2)
}
function shelf(g, x, y, w, h, colors) {
  box(g, x, y, w, h, '#64748b', '#1e293b')
  const n = Math.floor(w / 22)
  for (let i = 0; i < n; i++) { g.fillStyle = colors[i % colors.length]; g.fillRect(x + 4 + i * 22, y + 4, 16, h - 8) }
}
function barrel(g, x, y, color) {
  g.fillStyle = 'rgba(15,23,42,0.22)'; circle(g, x + 4, y + 5, 15); g.fill()
  g.fillStyle = color; circle(g, x, y, 15); g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; circle(g, x, y, 15); g.stroke(); circle(g, x, y, 9); g.stroke()
  g.fillStyle = '#e2e8f0'; g.fillRect(x - 3, y - 11, 6, 4)
}
function plant(g, x, y) {
  g.fillStyle = '#78350f'; g.fillRect(x - 13, y - 9, 26, 22)
  g.fillStyle = '#16a34a'
  for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; poly(g, [[x, y], [x + Math.cos(a - 0.2) * 22, y + Math.sin(a - 0.2) * 22], [x + Math.cos(a + 0.2) * 22, y + Math.sin(a + 0.2) * 22]]); g.fill() }
  g.fillStyle = '#4ade80'; for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2 + 0.4; poly(g, [[x, y], [x + Math.cos(a - 0.15) * 14, y + Math.sin(a - 0.15) * 14], [x + Math.cos(a + 0.15) * 14, y + Math.sin(a + 0.15) * 14]]); g.fill() }
}
function console_(g, x, y, w, h, accent) {
  box(g, x, y, w, h, '#1e293b', '#0f172a')
  g.fillStyle = '#0ea5e9'; g.fillRect(x + 6, y + 5, w - 12, h * 0.4)
  const cols = [accent, '#facc15', '#22c55e', '#ef4444']
  for (let i = 0; i < Math.floor((w - 12) / 12); i++) { g.fillStyle = cols[i % 4]; g.fillRect(x + 8 + i * 12, y + h * 0.62, 6, 6) }
}
function rug(g, x, y, w, h, a, b) {
  g.fillStyle = a; g.fillRect(x, y, w, h)
  g.strokeStyle = b; g.lineWidth = 3; g.strokeRect(x + 6, y + 6, w - 12, h - 12)
  g.fillStyle = b; for (let i = x + 14; i < x + w - 10; i += 14) g.fillRect(i, y + h / 2 - 1, 7, 2)
}
function locker(g, x, y, w, h, color) {
  box(g, x, y, w, h, color, '#1e293b')
  g.fillStyle = 'rgba(0,0,0,0.25)'; for (let k = 4; k < h - 4; k += 5) g.fillRect(x + 4, y + k, w * 0.4, 2)
  g.fillStyle = '#e2e8f0'; g.fillRect(x + w - 7, y + h / 2 - 4, 3, 8)
}
function crate(g, x, y, s, color) {
  box(g, x, y, s, s, color, 'rgba(0,0,0,0.35)')
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2
  g.strokeRect(x + 4, y + 4, s - 8, s - 8); line(g, x + 4, y + 4, x + s - 4, y + s - 4)
}

// ---------------------------------------------------------------- suelos y paredes
function roomFloor(g, r) {
  const { x, y, w, h } = bbox(r.pts)
  g.save()
  poly(g, r.pts); g.clip()
  if (r.id === 'upgrades') { // baldosas hexagonales blancas
    g.fillStyle = '#f8fafc'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#dbe3ee'; g.lineWidth = 2
    const S = 26
    for (let j = 0; j * S * 1.5 < h + S; j++) for (let i = 0; i * S * 1.732 < w + S; i++) {
      const cx = x + i * S * 1.732 + (j % 2) * S * 0.866, cy = y + j * S * 1.5
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * S, cy + Math.sin(a) * S) } g.closePath(); g.stroke()
    }
  } else if (r.id === 'tools') { // chapa de diamante
    g.fillStyle = '#cbd5e1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#94a3b8'; g.lineWidth = 3; g.lineCap = 'round'
    for (let j = 0; j < h; j += 18) for (let i = 0; i < w; i += 18) { const o = (j / 18) % 2 ? 9 : 0; if (((i + j) / 18) % 2) line(g, x + i + o, y + j, x + i + o + 6, y + j + 6); else line(g, x + i + o + 6, y + j, x + i + o, y + j + 6) }
    g.lineCap = 'butt'
  } else if (r.id === 'weapons') { // rejilla oscura
    g.fillStyle = '#334155'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#1e293b'; g.lineWidth = 3
    for (let i = 0; i < w; i += 10) line(g, x + i, y, x + i, y + h)
    g.strokeStyle = '#475569'; g.lineWidth = 6
    for (let j = 0; j < h; j += 60) line(g, x, y + j, x + w, y + j)
  } else if (r.id === 'heal') { // moqueta a rayas
    g.fillStyle = '#e7d8c9'; g.fillRect(x, y, w, h)
    g.fillStyle = '#dcc8b4'; for (let i = 0; i < w; i += 28) g.fillRect(x + i, y, 14, h)
  } else if (r.id === 'tolva') { // tablero de baldosas grandes
    g.fillStyle = '#e2e8f0'; g.fillRect(x, y, w, h)
    g.fillStyle = '#cbd5e1'
    for (let j = 0; j < h + 80; j += 80) for (let i = 0; i < w + 80; i += 80) if (((i + j) / 80) % 2) g.fillRect(x + i, y + j, 80, 80)
  } else if (r.id === 'super') { // malla morada
    g.fillStyle = '#ede9fe'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#ddd6fe'; g.lineWidth = 2
    for (let k = -h; k < w + h; k += 30) { line(g, x + k, y, x + k + h, y + h); line(g, x + k + h, y, x + k, y + h) }
  } else if (r.id === 'vehicles') { // hormigón con juntas
    g.fillStyle = '#d6d3d1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#a8a29e'; g.lineWidth = 2
    for (let i = 0; i < w; i += 125) line(g, x + i, y, x + i, y + h)
    for (let j = 0; j < h; j += 125) line(g, x, y + j, x + w, y + j)
  } else { // rejilla turquesa
    g.fillStyle = '#ccfbf1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#99f6e4'; g.lineWidth = 2
    for (let i = 0; i < w; i += 16) line(g, x + i, y, x + i, y + h)
  }
  g.restore()
}

function walls(g, pts, color) {
  g.lineJoin = 'miter'
  g.strokeStyle = '#0f172a'; g.lineWidth = 26; poly(g, pts); g.stroke()
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 18; poly(g, pts); g.stroke()
  g.strokeStyle = '#94a3b8'; g.lineWidth = 6; poly(g, pts); g.stroke()
  if (color) { g.strokeStyle = color; g.lineWidth = 2; g.setLineDash([24, 14]); poly(g, pts); g.stroke(); g.setLineDash([]) }
}

function hallFloor(g, h) {
  const horiz = h.w > h.h
  g.fillStyle = '#64748b'; g.fillRect(h.x, h.y, h.w, h.h)
  g.strokeStyle = '#475569'; g.lineWidth = 2
  if (horiz) for (let i = h.x + 12; i < h.x + h.w; i += 24) line(g, i, h.y + 4, i, h.y + h.h - 4)
  else for (let j = h.y + 12; j < h.y + h.h; j += 24) line(g, h.x + 4, j, h.x + h.w - 4, j)
  g.fillStyle = '#7dd3fc'
  if (horiz) g.fillRect(h.x, h.y + h.h / 2 - 1.5, h.w, 3); else g.fillRect(h.x + h.w / 2 - 1.5, h.y, 3, h.h)
}
function hallWalls(g, h) {
  const horiz = h.w > h.h
  g.fillStyle = '#0f172a'; g.fillRect(h.x - 13, h.y - 13, h.w + 26, h.h + 26)
  g.fillStyle = '#cbd5e1'
  if (horiz) { g.fillRect(h.x, h.y - 9, h.w, 9); g.fillRect(h.x, h.y + h.h, h.w, 9) } else { g.fillRect(h.x - 9, h.y, 9, h.h); g.fillRect(h.x + h.w, h.y, 9, h.h) }
}
function frame(g, x, y, o) {
  g.save(); g.translate(x, y); if (o === 'v') g.rotate(Math.PI / 2)
  g.fillStyle = '#0f172a'; g.fillRect(-52, -8, 104, 16)
  for (let k = -45; k < 45; k += 10) { g.fillStyle = (k / 10) % 2 ? '#111827' : '#facc15'; poly(g, [[k, -5], [k + 5, -5], [k + 10, 5], [k + 5, 5]]); g.fill() }
  g.fillStyle = '#94a3b8'; g.fillRect(-56, -10, 8, 20); g.fillRect(48, -10, 8, 20)
  g.restore()
}
const beacon = (g, x, y) => { g.fillStyle = '#0f172a'; g.fillRect(x - 7, y - 7, 14, 14); g.fillStyle = '#facc15'; g.fillRect(x - 5, y - 5, 10, 10) }

function sign(g, [x, y], r) {
  g.font = '700 20px "Chakra Petch", system-ui'
  const w = Math.max(g.measureText(r.name.toUpperCase()).width, (g.font = '600 12px "Chakra Petch", system-ui', g.measureText(r.sub).width)) + 34
  const c = 8, top = y - 22
  poly(g, [[x - w / 2 + c, top], [x + w / 2, top], [x + w / 2, top + 44 - c], [x + w / 2 - c, top + 44], [x - w / 2, top + 44], [x - w / 2, top + c]])
  g.fillStyle = 'rgba(15,23,42,0.92)'; g.fill()
  g.strokeStyle = r.color; g.lineWidth = 2; g.stroke()
  g.fillStyle = r.color; g.fillRect(x - w / 2, top + 8, 4, 28)
  g.textAlign = 'center'
  g.font = '700 20px "Chakra Petch", system-ui'; g.fillStyle = '#fff'; g.fillText(r.name.toUpperCase(), x + 2, top + 22)
  g.font = '600 12px "Chakra Petch", system-ui'; g.fillStyle = '#94a3b8'; g.fillText(r.sub, x + 2, top + 37)
}

// ---------------------------------------------------------------- muebles de cada sala (en coordenadas de diseño)
const FURNITURE = {
  upgrades(g) {
    // mostrador con pantallas, teclados y tazas
    box(g, 290, 175, 480, 46, '#fff', '#cbd5e1')
    g.fillStyle = '#7dd3fc'; g.fillRect(294, 215, 472, 3)
    ;['#38bdf8', '#4ade80', '#f472b6', '#facc15'].forEach((c, i) => { monitor(g, 310 + i * 115, 168, 80, c); g.fillStyle = '#334155'; g.fillRect(320 + i * 115, 198, 52, 10) })
    g.fillStyle = '#ef4444'; g.fillRect(745, 196, 10, 10); g.fillStyle = '#fff'; g.fillRect(747, 198, 6, 6)
    for (let i = 0; i < 4; i++) chair(g, 350 + i * 115, 245, 0, '#64748b')
    // nevera de muestras con viales
    box(g, 775, 240, 56, 84, '#e2e8f0', '#64748b')
    g.fillStyle = 'rgba(125,211,252,0.5)'; g.fillRect(781, 246, 44, 72)
    for (let k = 0; k < 3; k++) for (let j = 0; j < 4; j++) { g.fillStyle = ['#22d3ee', '#a3e635', '#f472b6'][(k + j) % 3]; g.fillRect(785 + j * 10, 252 + k * 22, 6, 14) }
    // microscopio en su mesa
    box(g, 250, 300, 96, 52, '#fff', '#cbd5e1')
    g.fillStyle = '#1e293b'; poly(g, [[285, 310], [305, 306], [312, 330], [292, 344]]); g.fill()
    g.fillStyle = '#94a3b8'; g.fillRect(300, 330, 26, 10)
    g.fillStyle = '#38bdf8'; g.fillRect(318, 312, 18, 12)
    // mesa holográfica hexagonal con taburetes
    const hx = 650, hy = 330
    const hex = (r, o = 0) => Array.from({ length: 6 }, (_, k) => [hx + Math.cos(k * 1.047 + o) * r, hy + Math.sin(k * 1.047 + o) * r])
    g.fillStyle = 'rgba(15,23,42,0.22)'; poly(g, hex(62).map(([a, b]) => [a + 4, b + 5])); g.fill()
    g.fillStyle = '#e2e8f0'; poly(g, hex(62)); g.fill()
    g.fillStyle = 'rgba(56,189,248,0.35)'; poly(g, hex(48)); g.fill()
    g.strokeStyle = '#38bdf8'; g.lineWidth = 2; poly(g, hex(28, 0.5)); g.stroke(); line(g, hx - 30, hy, hx + 30, hy)
    for (const a of [0.5, 2.6, 4.7]) chair(g, hx + Math.cos(a) * 84, hy + Math.sin(a) * 84, a + Math.PI / 2, '#f59e0b')
    // banco de matraces y cubo de residuos
    box(g, 250, 410, 150, 44, '#fff', '#cbd5e1')
    for (let i = 0; i < 4; i++) { const x = 270 + i * 34; g.fillStyle = ['#22d3ee', '#a3e635', '#f472b6', '#facc15'][i]; poly(g, [[x - 6, 420], [x + 6, 420], [x + 10, 444], [x - 10, 444]]); g.fill() }
    box(g, 415, 420, 26, 26, '#facc15', '#a16207'); g.fillStyle = '#111827'; g.fillRect(421, 431, 14, 4)
  },
  tools(g) {
    // panel perforado (las herramientas se dibujan aparte)
    box(g, 1100, 136, 500, 90, '#94a3b8', '#475569')
    g.fillStyle = 'rgba(30,41,59,0.45)'; for (let x = 1112; x < 1595; x += 18) for (let y = 146; y < 222; y += 18) g.fillRect(x - 1.5, y - 1.5, 3, 3)
    // banco con tornillo de banco, lámpara y piezas sueltas
    box(g, 1100, 240, 340, 38, '#a16207', '#78350f')
    g.fillStyle = '#c08a52'; for (let i = 1104; i < 1436; i += 30) g.fillRect(i, 244, 2, 30)
    g.fillStyle = '#475569'; g.fillRect(1120, 246, 30, 24); g.fillStyle = '#94a3b8'; g.fillRect(1124, 250, 22, 6)
    g.fillStyle = '#facc15'; poly(g, [[1400, 248], [1420, 248], [1428, 266], [1392, 266]]); g.fill()
    g.fillStyle = '#64748b'; for (const [x, y] of [[1200, 256], [1216, 262], [1240, 252], [1300, 258]]) g.fillRect(x, y, 6, 6)
    // impresora 3D
    box(g, 1515, 232, 80, 60, '#e2e8f0', '#334155')
    g.fillStyle = '#0f172a'; g.fillRect(1523, 240, 64, 40)
    g.fillStyle = '#f97316'; g.fillRect(1545, 252, 20, 16); g.fillStyle = '#4ade80'; g.fillRect(1580, 284, 8, 4)
    // estantería con cajas a la izquierda
    shelf(g, 1094, 300, 34, 150, ['#f97316', '#38bdf8', '#a3e635'])
    // bidones de aceite y caja de herramientas
    barrel(g, 1450, 340, '#dc2626'); barrel(g, 1462, 376, '#1d4ed8')
    box(g, 1400, 410, 70, 44, '#dc2626', '#7f1d1d'); g.fillStyle = '#991b1b'; g.fillRect(1400, 426, 70, 4); g.fillStyle = '#e5e7eb'; g.fillRect(1425, 404, 20, 8)
    // silla de taller
    chair(g, 1260, 300, Math.PI, '#7c3aed')
  },
  weapons(g) {
    // taquillas (las armas se dibujan aparte)
    for (let i = 0; i < 5; i++) {
      const x = 1905 + i * 104
      box(g, x, 176, 94, 124, '#475569', '#1e293b')
      g.fillStyle = '#334155'; g.fillRect(x + 6, 182, 82, 112)
      g.fillStyle = '#94a3b8'; g.fillRect(x + 82, 230, 4, 18)
    }
    // pasillo de tiro marcado y diana con muñeco
    g.strokeStyle = '#ef4444'; g.lineWidth = 3; g.setLineDash([12, 8]); g.strokeRect(2280, 330, 170, 120); g.setLineDash([])
    for (const [s, c] of [[70, '#ef4444'], [50, '#fff'], [30, '#ef4444'], [12, '#fff']]) { g.fillStyle = c; g.fillRect(2410 - s / 2, 390 - s / 2, s, s) }
    // cajas de munición apiladas
    crate(g, 1855, 400, 40, '#4d7c0f'); crate(g, 1880, 430, 34, '#3f6212')
    // mesa de mantenimiento con piezas de arma
    box(g, 2000, 330, 120, 50, '#1f2937', '#0f172a')
    g.fillStyle = '#94a3b8'; g.fillRect(2012, 342, 34, 6); g.fillRect(2058, 352, 20, 6)
    g.fillStyle = '#facc15'; g.fillRect(2090, 340, 8, 14)
    chair(g, 2060, 400, Math.PI, '#ef4444')
  },
  heal(g) {
    rug(g, 120, 900, 170, 100, '#a7f3d0', '#047857')
    // literas
    for (const [x, c] of [[130, '#60a5fa'], [225, '#f472b6']]) {
      box(g, x, 760, 80, 140, '#e2e8f0', '#94a3b8')
      g.fillStyle = '#fff'; g.fillRect(x + 8, 768, 64, 28)
      g.fillStyle = c; g.fillRect(x + 4, 806, 72, 90)
      g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; line(g, x + 4, 822, x + 76, 822)
    }
    // escritorio con portátil y lámpara
    box(g, 320, 760, 100, 44, '#a16207', '#78350f')
    g.fillStyle = '#1e293b'; g.fillRect(340, 768, 36, 24); g.fillStyle = '#38bdf8'; g.fillRect(343, 771, 30, 15)
    g.fillStyle = '#fde68a'; g.fillRect(395, 766, 16, 16)
    chair(g, 360, 826, Math.PI, '#047857')
    // cápsula médica
    rr(g, 400, 840, 52, 92, 20); g.fillStyle = 'rgba(15,23,42,0.22)'; g.fill()
    rr(g, 396, 836, 52, 92, 20); g.fillStyle = '#f8fafc'; g.fill(); g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.stroke()
    rr(g, 404, 846, 36, 60, 14); g.fillStyle = 'rgba(56,189,248,0.45)'; g.fill()
    g.fillStyle = '#22c55e'; g.fillRect(414, 914, 16, 4)
    // taquillas y planta
    locker(g, 155, 1000, 44, 30, '#16a34a'); locker(g, 203, 1000, 44, 30, '#15803d')
    plant(g, 145, 740)
    box(g, 300, 960, 50, 40, '#f8fafc', '#cbd5e1'); g.fillStyle = '#ef4444'; g.fillRect(320, 966, 10, 28); g.fillRect(311, 975, 28, 10)
  },
  tolva(g) {
    // tuberías desde la tolva hasta las paredes
    g.strokeStyle = '#64748b'; g.lineWidth = 18; line(g, 1350, 930, 1350, 650); line(g, 1350, 930, 1110, 930)
    g.strokeStyle = '#94a3b8'; g.lineWidth = 10; line(g, 1350, 930, 1350, 650); line(g, 1350, 930, 1110, 930)
    g.fillStyle = '#475569'; for (const [x, y] of [[1350, 780], [1350, 700], [1220, 930]]) g.fillRect(x - 12, y - 12, 24, 24)
    // tolva hexagonal
    const tp = Array.from({ length: 6 }, (_, k) => [1350 + Math.cos(k * 1.047) * 80, 930 + Math.sin(k * 1.047) * 80])
    g.fillStyle = 'rgba(15,23,42,0.22)'; poly(g, tp.map(([a, b]) => [a + 5, b + 6])); g.fill()
    g.fillStyle = '#334155'; poly(g, tp); g.fill()
    g.strokeStyle = '#0ea5e9'; g.lineWidth = 6; poly(g, tp); g.stroke()
    // consolas con indicadores en los lados de arriba
    g.save(); g.translate(1205, 760); g.rotate(-1.05); console_(g, -50, -16, 100, 32, '#0ea5e9'); g.restore()
    g.save(); g.translate(1495, 760); g.rotate(1.05); console_(g, -50, -16, 100, 32, '#0ea5e9'); g.restore()
    // bancos de descanso abajo y una planta
    box(g, 1210, 1010, 70, 22, '#0ea5e9', '#0369a1'); box(g, 1420, 1010, 70, 22, '#0ea5e9', '#0369a1')
    plant(g, 1530, 960)
    crate(g, 1150, 880, 34, '#e2e8f0')
  },
  super(g) {
    // plataforma de lanzamiento octogonal con marcas
    const op = Array.from({ length: 8 }, (_, k) => [2310 + Math.cos(k * 0.785 + 0.39) * 92, 870 + Math.sin(k * 0.785 + 0.39) * 92])
    g.fillStyle = '#1e1b4b'; poly(g, op); g.fill()
    g.strokeStyle = '#a78bfa'; g.lineWidth = 3; g.setLineDash([10, 8]); poly(g, op); g.stroke(); g.setLineDash([])
    g.strokeStyle = 'rgba(250,204,21,0.6)'; g.lineWidth = 4
    for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; line(g, 2310 + Math.cos(a) * 70, 870 + Math.sin(a) * 70, 2310 + Math.cos(a) * 88, 870 + Math.sin(a) * 88) }
    // mesa de planos
    box(g, 2400, 768, 96, 48, '#1d4ed8', '#1e3a8a')
    g.strokeStyle = 'rgba(219,234,254,0.8)'; g.lineWidth = 1.5
    poly(g, [[2420, 792], [2450, 780], [2478, 792], [2450, 804]]); g.stroke(); line(g, 2412, 776, 2440, 776)
    // carro de herramientas y grúa
    box(g, 2180, 935, 40, 30, '#7c3aed', '#4c1d95'); g.fillStyle = '#c4b5fd'; g.fillRect(2186, 941, 28, 4)
    g.strokeStyle = '#475569'; g.lineWidth = 6; line(g, 2210, 760, 2390, 760)
    g.fillStyle = '#facc15'; g.fillRect(2296, 752, 28, 16)
  },
  vehicles(g) {
    // plazas con cargadores
    for (let i = 0; i < 4; i++) {
      const x = 300 + i * 150
      g.strokeStyle = '#facc15'; g.lineWidth = 4; line(g, x, 1600, x, 1420); line(g, x + 140, 1600, x + 140, 1420)
      box(g, x + 50, 1394, 40, 22, '#334155', '#0f172a'); g.fillStyle = '#4ade80'; g.fillRect(x + 66, 1401, 8, 8)
    }
    // manchas de aceite
    g.fillStyle = 'rgba(68,64,60,0.14)'
    for (const [sx, sy, sw, sh] of [[480, 1260, 70, 30], [780, 1370, 50, 22], [620, 1550, 40, 18]]) { g.beginPath(); g.ellipse(sx, sy, sw, sh, 0.4, 0, Math.PI * 2); g.fill() }
    // surtidor de combustible con manguera
    box(g, 290, 1220, 46, 64, '#f97316', '#7c2d12')
    g.fillStyle = '#0f172a'; g.fillRect(298, 1228, 30, 18); g.fillStyle = '#4ade80'; g.fillRect(302, 1232, 22, 6)
    g.strokeStyle = '#111827'; g.lineWidth = 4; g.beginPath(); g.moveTo(336, 1260); g.quadraticCurveTo(370, 1290, 352, 1320); g.stroke()
    // banco de trabajo y armario de herramientas en la pared derecha
    box(g, 955, 1340, 34, 150, '#a16207', '#78350f')
    box(g, 900, 1350, 44, 60, '#dc2626', '#7f1d1d'); for (let k = 0; k < 4; k++) { g.fillStyle = '#991b1b'; g.fillRect(904, 1356 + k * 14, 36, 3) }
    // neumáticos y gato hidráulico
    for (const [x, y] of [[880, 1540], [905, 1560], [870, 1570]]) { g.fillStyle = '#111827'; circle(g, x, y, 16); g.fill(); g.fillStyle = '#475569'; circle(g, x, y, 7); g.fill() }
    box(g, 680, 1220, 40, 20, '#facc15', '#a16207'); g.fillStyle = '#334155'; g.fillRect(712, 1226, 26, 6)
  },
  robots(g) {
    // estaciones de carga
    for (let i = 0; i < 4; i++) {
      const x = 1730 + i * 160
      g.fillStyle = '#99f6e4'; g.fillRect(x, 1400, 140, 190)
      g.strokeStyle = '#14b8a6'; g.lineWidth = 3; g.strokeRect(x, 1400, 140, 190)
      box(g, x + 50, 1380, 40, 24, '#334155', '#0f172a')
      g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 70, 1404); g.quadraticCurveTo(x + 100, 1440, x + 70, 1460); g.stroke()
      g.fillStyle = '#4ade80'; g.fillRect(x + 10, 1576, 120 * ((i + 1) / 4), 6) // barra de carga
    }
    // estanterías con piezas de repuesto en la pared de arriba
    shelf(g, 1720, 1196, 290, 34, ['#94a3b8', '#facc15', '#38bdf8', '#64748b'])
    shelf(g, 2140, 1196, 200, 34, ['#64748b', '#f97316', '#94a3b8'])
    // consola de diagnóstico y bidón
    g.save(); g.translate(2425, 1480); g.rotate(Math.PI / 2); console_(g, -70, -18, 140, 36, '#14b8a6'); g.restore()
    barrel(g, 2400, 1300, '#0f766e')
    crate(g, 1720, 1250, 40, '#e2e8f0'); crate(g, 1762, 1262, 30, '#cbd5e1')
  },
}

// ---------------------------------------------------------------- parte fija (se dibuja una vez)
export function renderInterior() {
  const c = document.createElement('canvas')
  c.width = IW
  c.height = IH
  const g = c.getContext('2d')
  // sin fondo: el espacio estrellado lo dibuja el motor en toda la pantalla
  for (const h of HALLS) hallWalls(g, h)
  for (const r of ROOMS) { walls(g, r.pts, r.color); roomFloor(g, r) }
  walls(g, AIRLOCK)
  g.save(); poly(g, AIRLOCK); g.clip(); g.fillStyle = '#cbd5e1'; g.fillRect(1220, 1164, 260, 230); g.restore()
  for (const h of HALLS) hallFloor(g, h)
  // muebles de cada sala, colocados con su desplazamiento
  for (const r of DESIGN) { g.save(); g.translate(r.off[0], r.off[1]); FURNITURE[r.id](g); g.restore() }
  // esclusa: franjas, compuertas y taquillas de trajes
  g.fillStyle = 'rgba(250,204,21,0.3)'
  for (let y = 1186; y < 1380; y += 36) { poly(g, [[1240, y], [1270, y - 18], [1270, y], [1240, y + 18]]); g.fill(); poly(g, [[1460, y], [1430, y - 18], [1430, y], [1460, y + 18]]); g.fill() }
  for (const f of FRAMES) frame(g, ...f)
  for (const r of ROOMS) for (const [i, p] of r.pts.entries()) if (i % 2 === 0) beacon(g, p[0], p[1])
  for (const r of ROOMS) sign(g, r.sign, r)
  g.font = '700 16px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.fillStyle = '#4ade80'
  g.fillText('▼ SALIDA A LA LUNA ▼', 1350, 1450)
  return c
}

// ---------------------------------------------------------------- parte que cambia
const off = (id) => DESIGN.find((r) => r.id === id).off

// Placas que brillan y lo que ya tienes (herramientas, armas, vehículos, robots, piezas)
export function drawInteriorDynamic(g, s, t, pad) {
  for (const r of ROOMS) drawPad(g, r, t, pad === r.id)
  const at = (id, fn) => { const [dx, dy] = off(id); g.save(); g.translate(dx, dy); fn(); g.restore() }
  at('tools', () => TOOLS.forEach((tl, i) => {
    g.save()
    if (i > s.lv.size) g.globalAlpha = 0.25
    drawTool(g, tl.id, 1130 + i * 43, 180, Math.min(12, tl.r), -Math.PI / 2 - 0.8, false, t)
    g.restore()
  }))
  at('weapons', () => WEAPONS.slice(1).forEach((w, i) => {
    g.save()
    if (i + 1 > (s.lv.gun || 0)) g.globalAlpha = 0.25
    drawWeapon(g, w.id, 1952 + i * 104, 240, -Math.PI / 2, 1.6)
    g.restore()
  }))
  at('vehicles', () => VEHICLES.filter((v, i) => v.w && !v.special && i <= (s.lv.veh || 0))
    .slice(-4)
    .forEach((v, i) => drawVehicle(g, v.id, 370 + i * 150, 1520, -Math.PI / 2, 0, false)))
  at('robots', () => s.bays.forEach((b, i) => {
    if (b.model < 0) return
    const m = ROBOTS[b.model]
    const scale = Math.min(1, 50 / m.r)
    g.save()
    g.translate(1800 + i * 160, 1510)
    g.scale(scale, scale)
    drawRobot(g, m.id, 0, 0, m.r, -Math.PI / 2, t)
    g.restore()
  }))
  at('super', () => {
    if (s.superShip) drawVehicle(g, 'super', 2310, 870, -Math.PI / 2, t, false)
    else
      PARTS.forEach((pt, i) => {
        const a = (i / PARTS.length) * Math.PI * 2
        g.save()
        if (!s.parts.includes(pt.id)) g.globalAlpha = 0.18
        drawPart(g, pt.id, 2310 + Math.cos(a) * 52, 870 + Math.sin(a) * 52, t)
        g.restore()
      })
  })
}

// Icono de cada sala (trazos simples, sin emojis)
function glyph(g, id, c) {
  g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'
  const P = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)) }
  if (id === 'upgrades') { P([[-6, -14], [-6, -4], [-14, 12], [14, 12], [6, -4], [6, -14]]); g.stroke(); P([[-10, 4], [10, 4]]); g.stroke() }
  else if (id === 'tools') { P([[-12, 12], [6, -6]]); g.stroke(); g.beginPath(); g.arc(9, -9, 7, 0.6, Math.PI * 1.9); g.stroke() }
  else if (id === 'weapons') { g.strokeRect(-11, -11, 22, 22); P([[0, -17], [0, -6]]); g.stroke(); P([[0, 6], [0, 17]]); g.stroke(); P([[-17, 0], [-6, 0]]); g.stroke(); P([[6, 0], [17, 0]]); g.stroke() }
  else if (id === 'heal') { g.fillRect(-4, -14, 8, 28); g.fillRect(-14, -4, 28, 8) }
  else if (id === 'tolva') { P([[0, -14], [0, 10]]); g.stroke(); P([[-10, 2], [0, 12], [10, 2]]); g.stroke() }
  else if (id === 'super') { P([...Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 7 : 16; return [Math.cos(a) * r, Math.sin(a) * r] })]); g.closePath(); g.fill() }
  else if (id === 'vehicles') { P(Array.from({ length: 6 }, (_, k) => [Math.cos(k * 1.047) * 13, Math.sin(k * 1.047) * 13])); g.closePath(); g.stroke(); g.fillRect(-4, -4, 8, 8) }
  else if (id === 'robots') { g.strokeRect(-11, -8, 22, 18); P([[0, -8], [0, -15]]); g.stroke(); g.fillRect(-6, -2, 4, 4); g.fillRect(2, -2, 4, 4) }
  g.lineCap = 'butt'
}

// Placa de suelo para comprar: metal con franjas de peligro, icono de la sala y luz de estado
function drawPad(g, r, t, on) {
  const S = PAD_R * 2
  g.save()
  g.translate(r.px, r.py)
  g.fillStyle = 'rgba(15,23,42,0.25)'; g.fillRect(-S / 2 + 4, -S / 2 + 6, S, S)
  g.save()
  g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.clip()
  for (let k = -S; k < S; k += 14) { g.fillStyle = (k / 14) % 2 ? '#111827' : '#facc15'; g.beginPath(); g.moveTo(k, -S / 2); g.lineTo(k + 7, -S / 2); g.lineTo(k + 7 + S, S / 2); g.lineTo(k + S, S / 2); g.fill() }
  g.restore()
  const inner = S - 16
  const plate = g.createLinearGradient(0, -inner / 2, 0, inner / 2)
  plate.addColorStop(0, on ? r.color : '#e2e8f0'); plate.addColorStop(1, on ? r.color : '#94a3b8')
  g.fillStyle = plate
  g.fillRect(-inner / 2, -inner / 2, inner, inner)
  g.strokeStyle = '#334155'; g.lineWidth = 2; g.strokeRect(-inner / 2, -inner / 2, inner, inner)
  g.fillStyle = '#475569'
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.fillRect(x * (inner / 2 - 6) - 2, y * (inner / 2 - 6) - 2, 4, 4)
  glyph(g, r.id, on ? '#fff' : r.color)
  const p = 0.5 + 0.5 * Math.sin(t * 4 + r.px)
  g.fillStyle = on ? '#4ade80' : `rgba(250,204,21,${0.4 + p * 0.6})`
  g.fillRect(-10, inner / 2 - 7, 20, 4)
  g.restore()
}

// Placa que pisa el jugador (o null)
export function padAt(x, y) {
  const r = ROOMS.find((q) => Math.abs(x - q.px) < PAD_R && Math.abs(y - q.py) < PAD_R)
  return r ? r.id : null
}
