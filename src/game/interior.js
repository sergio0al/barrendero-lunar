// Interior de la base lunar: salas de formas distintas flotando en el vacío, unidas por
// pasillos estrechos con giros en ángulo recto. Solo se puede andar por salas y pasillos.
// Cada sala tiene una placa: al pisarla se abre lo que se compra allí.
import { TOOLS } from './config'
import { drawTool } from './tools'
import { VEHICLES, drawVehicle } from './vehicles'
import { ROBOTS, drawRobot } from './robots'
import { WEAPONS, drawWeapon } from './aliens'
import { PARTS, drawPart } from './parts'

export const IW = 2700
export const IH = 1800
export const ENTRY = { x: 1350, y: 1690 } // donde apareces al entrar (pasillo de la esclusa)
export const PAD_R = 44
const BODY = 14 // radio del barrendero para chocar con las paredes

// rectángulo con esquinas cortadas → polígono
const cham = (x, y, w, h, c) => [[x + c, y], [x + w - c, y], [x + w, y + c], [x + w, y + h - c], [x + w - c, y + h], [x + c, y + h], [x, y + h - c], [x, y + c]]

// Salas: forma (polígono), color, suelo, placa (px, py) y cartel
export const ROOMS = [
  { id: 'tolva', name: 'Tolva', sub: 'Descarga el polvo', color: '#0ea5e9', px: 1350, py: 930, sign: [1350, 690],
    pts: [[1620, 860], [1485, 1094], [1215, 1094], [1080, 860], [1215, 626], [1485, 626]] },
  { id: 'tools', name: 'Taller', sub: 'Herramientas', color: '#a855f7', px: 1190, py: 390, sign: [1330, 360],
    pts: [[1080, 120], [1620, 120], [1620, 300], [1500, 300], [1500, 470], [1080, 470]] },
  { id: 'upgrades', name: 'Laboratorio', sub: 'Mejoras', color: '#f59e0b', px: 420, py: 360, sign: [520, 485],
    pts: [[260, 160], [800, 160], [860, 430], [600, 580], [220, 470]] },
  { id: 'weapons', name: 'Armería', sub: 'Armas', color: '#ef4444', px: 2210, py: 400, sign: [1990, 400],
    pts: [[1880, 160], [2440, 160], [2500, 480], [1820, 480]] },
  { id: 'heal', name: 'Dormitorio', sub: 'Enfermería', color: '#22c55e', px: 400, py: 960, sign: [285, 735],
    pts: cham(100, 700, 370, 340, 50) },
  { id: 'super', name: 'Hangar secreto', sub: 'Supernave', color: '#8b5cf6', px: 2480, py: 930, sign: [2440, 790],
    pts: [[2190, 740], [2520, 740], [2600, 870], [2520, 1000], [2190, 1000], [2120, 870]] },
  { id: 'vehicles', name: 'Garaje', sub: 'Vehículos', color: '#f43f5e', px: 920, py: 1320, sign: [470, 1230],
    pts: cham(260, 1180, 740, 440, 70) },
  { id: 'robots', name: 'Hangar de robots', sub: 'Robots', color: '#14b8a6', px: 2360, py: 1340, sign: [2060, 1232],
    pts: [[1700, 1180], [2380, 1180], [2460, 1280], [2460, 1620], [1700, 1620]] },
]
const AIRLOCK = cham(1220, 1290, 260, 230, 40) // esclusa de salida (sin placa)
// Pasillos (rectángulos de 90 px de ancho). Cada pasillo tiene que meterse al menos
// 2 × BODY (28 px) dentro de la sala a la que llega, o el barrendero no puede pasar.
const HALLS = [
  { x: 420, y: 815, w: 730, h: 90 }, // izquierda: dormitorio ↔ tolva
  { x: 560, y: 520, w: 90, h: 385 }, // laboratorio
  { x: 760, y: 860, w: 90, h: 360 }, // garaje
  { x: 1570, y: 815, w: 630, h: 90 }, // derecha: tolva ↔ hangar secreto
  { x: 2050, y: 440, w: 90, h: 465 }, // armería
  { x: 1850, y: 860, w: 90, h: 360 }, // hangar de robots
  { x: 1305, y: 430, w: 90, h: 250 }, // taller
  { x: 1305, y: 1050, w: 90, h: 290 }, // tolva ↔ esclusa
  { x: 1305, y: 1470, w: 90, h: 350, exit: true }, // salida a la Luna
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
const shadow = (g, fn) => { g.save(); g.fillStyle = 'rgba(15,23,42,0.22)'; g.translate(5, 7); fn(); g.restore() }
const bbox = (pts) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}
const line = (g, x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }

// Suelo propio de cada sala (recortado a su forma)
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
  } else if (r.id === 'tolva') { // tablero de baldosas grandes en diagonal
    g.fillStyle = '#e2e8f0'; g.fillRect(x, y, w, h)
    g.fillStyle = '#cbd5e1'
    for (let j = 0; j < h + 80; j += 80) for (let i = 0; i < w + 80; i += 80) if (((i + j) / 80) % 2) g.fillRect(x + i, y + j, 80, 80)
  } else if (r.id === 'super') { // malla morada
    g.fillStyle = '#ede9fe'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#ddd6fe'; g.lineWidth = 2
    for (let k = -h; k < w + h; k += 30) { line(g, x + k, y, x + k + h, y + h); line(g, x + k + h, y, x + k, y + h) }
  } else if (r.id === 'vehicles') { // hormigón con juntas y manchas
    g.fillStyle = '#d6d3d1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#a8a29e'; g.lineWidth = 2
    for (let i = 0; i < w; i += 125) line(g, x + i, y, x + i, y + h)
    for (let j = 0; j < h; j += 125) line(g, x, y + j, x + w, y + j)
    g.fillStyle = 'rgba(68,64,60,0.12)'
    for (const [sx, sy, sw, sh] of [[220, 80, 70, 30], [520, 190, 50, 22], [640, 300, 40, 18]]) { g.beginPath(); g.ellipse(x + sx, y + sy, sw, sh, 0.4, 0, Math.PI * 2); g.fill() }
  } else { // hangar de robots: rejilla turquesa
    g.fillStyle = '#ccfbf1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#99f6e4'; g.lineWidth = 2
    for (let i = 0; i < w; i += 16) line(g, x + i, y, x + i, y + h)
  }
  g.restore()
}

// Pared gruesa alrededor de una sala (blanca por fuera, como el casco)
function walls(g, pts, color) {
  g.lineJoin = 'miter'
  g.strokeStyle = '#0f172a'; g.lineWidth = 26; poly(g, pts); g.stroke()
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 18; poly(g, pts); g.stroke()
  g.strokeStyle = '#94a3b8'; g.lineWidth = 6; poly(g, pts); g.stroke()
  if (color) { g.strokeStyle = color; g.lineWidth = 2; g.setLineDash([24, 14]); poly(g, pts); g.stroke(); g.setLineDash([]) }
}

// Pasillo: suelo de rejilla gris con bordes y tira de luz
function hall(g, h) {
  const horiz = h.w > h.h
  g.fillStyle = '#0f172a'; g.fillRect(h.x - 13, h.y - 13, h.w + 26, h.h + 26)
  g.fillStyle = '#cbd5e1'
  if (horiz) { g.fillRect(h.x, h.y - 9, h.w, 9); g.fillRect(h.x, h.y + h.h, h.w, 9) } else { g.fillRect(h.x - 9, h.y, 9, h.h); g.fillRect(h.x + h.w, h.y, 9, h.h) }
  g.fillStyle = '#64748b'; g.fillRect(h.x, h.y, h.w, h.h)
  g.strokeStyle = '#475569'; g.lineWidth = 2
  if (horiz) for (let i = h.x + 12; i < h.x + h.w; i += 24) line(g, i, h.y + 4, i, h.y + h.h - 4)
  else for (let j = h.y + 12; j < h.y + h.h; j += 24) line(g, h.x + 4, j, h.x + h.w - 4, j)
  g.fillStyle = '#7dd3fc'
  if (horiz) g.fillRect(h.x, h.y + h.h / 2 - 1.5, h.w, 3); else g.fillRect(h.x + h.w / 2 - 1.5, h.y, 3, h.h)
}

// Tapa la pared donde un pasillo entra en una sala (para que se vea la puerta) y pone el marco
function doorways(g) {
  for (const h of HALLS) {
    const horiz = h.w > h.h
    g.fillStyle = '#64748b'
    if (horiz) g.fillRect(h.x, h.y, h.w, h.h); else g.fillRect(h.x, h.y, h.w, h.h)
    g.strokeStyle = '#475569'; g.lineWidth = 2
    if (horiz) for (let i = h.x + 12; i < h.x + h.w; i += 24) line(g, i, h.y + 4, i, h.y + h.h - 4)
    else for (let j = h.y + 12; j < h.y + h.h; j += 24) line(g, h.x + 4, j, h.x + h.w - 4, j)
    g.fillStyle = '#7dd3fc'
    if (horiz) g.fillRect(h.x, h.y + h.h / 2 - 1.5, h.w, 3); else g.fillRect(h.x + h.w / 2 - 1.5, h.y, 3, h.h)
  }
  // marcos de puerta (franjas) donde cada pasillo cruza una pared
  const frames = [
    [1080, 860, 'v'], [1620, 860, 'v'], [1350, 626, 'h'], [1350, 1094, 'h'], [1350, 470, 'h'], [470, 860, 'v'], [2128, 860, 'v'],
    [605, 577, 'h'], [2095, 480, 'h'], [805, 1180, 'h'], [1895, 1180, 'h'], [1350, 1290, 'h'], [1350, 1520, 'h'],
  ]
  for (const [x, y, o] of frames) {
    g.save(); g.translate(x, y); if (o === 'v') g.rotate(Math.PI / 2)
    g.fillStyle = '#0f172a'; g.fillRect(-52, -9, 104, 18)
    for (let k = -45; k < 45; k += 10) { g.fillStyle = (k / 10) % 2 ? '#111827' : '#facc15'; g.beginPath(); g.moveTo(k, -6); g.lineTo(k + 5, -6); g.lineTo(k + 10, 6); g.lineTo(k + 5, 6); g.fill() }
    g.fillStyle = '#94a3b8'; g.fillRect(-56, -11, 8, 22); g.fillRect(48, -11, 8, 22)
    g.restore()
  }
}

// Luz amarilla de posición en una esquina (como balizas)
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

function counter(g, x, y, w, h) {
  shadow(g, () => { rr(g, x, y, w, h, 6); g.fill() })
  g.fillStyle = '#ffffff'; rr(g, x, y, w, h, 6); g.fill()
  g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.stroke()
  g.fillStyle = '#7dd3fc'; g.fillRect(x + 4, y + h - 6, w - 8, 3)
}
function bed(g, x, y, color) {
  shadow(g, () => { rr(g, x, y, 80, 150, 10); g.fill() })
  g.fillStyle = '#e2e8f0'; rr(g, x, y, 80, 150, 10); g.fill()
  g.fillStyle = '#fff'; rr(g, x + 8, y + 8, 64, 32, 8); g.fill()
  g.fillStyle = color; rr(g, x + 4, y + 50, 72, 96, 8); g.fill()
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2; line(g, x + 4, y + 66, x + 76, y + 66)
}
function crate(g, x, y, s, color) {
  shadow(g, () => { g.fillRect(x, y, s, s) })
  g.fillStyle = color; g.fillRect(x, y, s, s)
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2
  g.strokeRect(x + 4, y + 4, s - 8, s - 8); line(g, x + 4, y + 4, x + s - 4, y + s - 4)
}

// Muebles de cada sala
function furniture(g) {
  // ---- Laboratorio: mostrador con pantallas, matraces, mesa holográfica hexagonal
  counter(g, 290, 175, 480, 46)
  for (let i = 0; i < 4; i++) { g.fillStyle = '#0f172a'; g.fillRect(310 + i * 115, 168, 80, 30); g.fillStyle = ['#38bdf8', '#4ade80', '#f472b6', '#facc15'][i]; g.fillRect(316 + i * 115, 172, 68, 20) }
  counter(g, 250, 410, 150, 44)
  for (let i = 0; i < 4; i++) { const x = 270 + i * 34; g.fillStyle = ['#22d3ee', '#a3e635', '#f472b6', '#facc15'][i]; poly(g, [[x - 6, 420], [x + 6, 420], [x + 10, 444], [x - 10, 444]]); g.fill() }
  const hx = 650, hy = 330
  shadow(g, () => { poly(g, Array.from({ length: 6 }, (_, k) => [hx + Math.cos(k * 1.047) * 62, hy + Math.sin(k * 1.047) * 62])); g.fill() })
  g.fillStyle = '#e2e8f0'; poly(g, Array.from({ length: 6 }, (_, k) => [hx + Math.cos(k * 1.047) * 62, hy + Math.sin(k * 1.047) * 62])); g.fill()
  g.fillStyle = 'rgba(56,189,248,0.35)'; poly(g, Array.from({ length: 6 }, (_, k) => [hx + Math.cos(k * 1.047) * 48, hy + Math.sin(k * 1.047) * 48])); g.fill()
  g.strokeStyle = '#38bdf8'; g.lineWidth = 2; poly(g, Array.from({ length: 6 }, (_, k) => [hx + Math.cos(k * 1.047 + 0.5) * 28, hy + Math.sin(k * 1.047 + 0.5) * 28])); g.stroke()

  // ---- Taller: panel perforado (herramientas aparte), banco, caja roja y cajas
  g.fillStyle = '#94a3b8'; g.fillRect(1100, 136, 500, 90)
  g.fillStyle = 'rgba(30,41,59,0.45)'; for (let x = 1112; x < 1595; x += 18) for (let y = 146; y < 222; y += 18) g.fillRect(x - 1.5, y - 1.5, 3, 3)
  counter(g, 1100, 240, 380, 38)
  g.fillStyle = '#dc2626'; g.fillRect(1400, 400, 70, 48); g.fillStyle = '#991b1b'; g.fillRect(1400, 418, 70, 4)
  crate(g, 1520, 140 + 110, 46, '#d97706')

  // ---- Armería: taquillas y diana cuadrada
  for (let i = 0; i < 5; i++) {
    const x = 1905 + i * 104
    shadow(g, () => { g.fillRect(x, 176, 94, 124) })
    g.fillStyle = '#475569'; g.fillRect(x, 176, 94, 124)
    g.fillStyle = '#334155'; g.fillRect(x + 6, 182, 82, 112)
    g.fillStyle = '#94a3b8'; g.fillRect(x + 82, 230, 4, 18)
  }
  for (const [s, c] of [[90, '#ef4444'], [66, '#fff'], [42, '#ef4444'], [18, '#fff']]) { g.fillStyle = c; g.fillRect(2390 - s / 2, 400 - s / 2, s, s) }

  // ---- Dormitorio: literas, mesilla, botiquín y planta
  bed(g, 130, 790, '#60a5fa'); bed(g, 225, 790, '#f472b6')
  g.fillStyle = '#fff'; g.fillRect(320, 790, 40, 40); g.fillStyle = '#fde68a'; g.fillRect(330, 800, 20, 20)
  g.fillStyle = '#f8fafc'; g.fillRect(300, 960, 60, 46); g.fillStyle = '#ef4444'; g.fillRect(324, 966, 12, 34); g.fillRect(313, 977, 34, 12)
  g.fillStyle = '#78350f'; g.fillRect(410, 740, 30, 26)
  g.fillStyle = '#16a34a'; for (let k = 0; k < 6; k++) { const a = -Math.PI / 2 + (k - 2.5) * 0.45; poly(g, [[425, 748], [425 + Math.cos(a - 0.15) * 30, 748 + Math.sin(a - 0.15) * 30], [425 + Math.cos(a + 0.15) * 30, 748 + Math.sin(a + 0.15) * 30]]); g.fill() }

  // ---- Tolva: gran tolva hexagonal con tuberías hacia las paredes
  g.strokeStyle = '#94a3b8'; g.lineWidth = 16
  line(g, 1350, 930, 1350, 640); line(g, 1350, 930, 1100, 930)
  const tp = Array.from({ length: 6 }, (_, k) => [1350 + Math.cos(k * 1.047) * 80, 930 + Math.sin(k * 1.047) * 80])
  shadow(g, () => { poly(g, tp); g.fill() })
  g.fillStyle = '#334155'; poly(g, tp); g.fill()
  g.strokeStyle = '#0ea5e9'; g.lineWidth = 6; poly(g, tp); g.stroke()
  for (const [x, y] of [[1180, 760], [1520, 760], [1180, 1000], [1520, 1000]]) crate(g, x - 18, y - 18, 36, '#e2e8f0')

  // ---- Hangar secreto: plataforma de lanzamiento octogonal
  const op = Array.from({ length: 8 }, (_, k) => [2310 + Math.cos(k * 0.785 + 0.39) * 92, 870 + Math.sin(k * 0.785 + 0.39) * 92])
  g.fillStyle = '#1e1b4b'; poly(g, op); g.fill()
  g.strokeStyle = '#a78bfa'; g.lineWidth = 3; g.setLineDash([10, 8]); poly(g, op); g.stroke(); g.setLineDash([])

  // ---- Garaje: plazas con cargadores, neumáticos
  for (let i = 0; i < 4; i++) {
    const x = 300 + i * 150
    g.strokeStyle = '#facc15'; g.lineWidth = 4; line(g, x, 1600, x, 1420); line(g, x + 140, 1600, x + 140, 1420)
    g.fillStyle = '#334155'; g.fillRect(x + 50, 1394, 40, 22); g.fillStyle = '#4ade80'; g.fillRect(x + 66, 1401, 8, 8)
  }
  for (const [x, y] of [[880, 1500], [910, 1520], [880, 1540]]) { g.fillStyle = '#111827'; circle(g, x, y, 16); g.fill(); g.fillStyle = '#475569'; circle(g, x, y, 7); g.fill() }

  // ---- Hangar de robots: estaciones de carga
  for (let i = 0; i < 4; i++) {
    const x = 1730 + i * 160
    g.fillStyle = '#99f6e4'; g.fillRect(x, 1400, 140, 190)
    g.strokeStyle = '#14b8a6'; g.lineWidth = 3; g.strokeRect(x, 1400, 140, 190)
    g.fillStyle = '#334155'; g.fillRect(x + 50, 1380, 40, 24)
    g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 70, 1404); g.quadraticCurveTo(x + 100, 1440, x + 70, 1460); g.stroke()
  }

  // ---- Esclusa: franjas y compuertas
  g.fillStyle = 'rgba(250,204,21,0.3)'
  for (let y = 1310; y < 1500; y += 36) { poly(g, [[1240, y], [1270, y - 18], [1270, y], [1240, y + 18]]); g.fill(); poly(g, [[1460, y], [1430, y - 18], [1430, y], [1460, y + 18]]); g.fill() }
}

// ---------------------------------------------------------------- parte fija (se dibuja una vez)
export function renderInterior() {
  const c = document.createElement('canvas')
  c.width = IW
  c.height = IH
  const g = c.getContext('2d')
  // vacío negro con algunas estrellas tenues
  g.fillStyle = '#000'
  g.fillRect(0, 0, IW, IH)
  for (let i = 0; i < 260; i++) {
    const s = Math.sin(i * 91.7) * 43758.5, r = s - Math.floor(s), q = (((s * 7) % 1) + 1) % 1
    g.fillStyle = `rgba(255,255,255,${0.15 + r * 0.35})`
    g.fillRect(r * IW, q * IH, 1.5, 1.5)
  }
  for (const h of HALLS) hall(g, h)
  for (const r of ROOMS) { walls(g, r.pts, r.color); roomFloor(g, r) }
  walls(g, AIRLOCK)
  g.save(); poly(g, AIRLOCK); g.clip(); g.fillStyle = '#cbd5e1'; g.fillRect(1220, 1290, 260, 230); g.restore()
  doorways(g)
  furniture(g)
  // balizas amarillas en algunas esquinas de las salas
  for (const r of ROOMS) for (const [i, p] of r.pts.entries()) if (i % 2 === 0) beacon(g, p[0], p[1])
  for (const r of ROOMS) sign(g, r.sign, r)
  g.font = '700 16px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.fillStyle = '#4ade80'
  g.fillText('▼ SALIDA A LA LUNA ▼', 1350, 1560)
  return c
}

// ---------------------------------------------------------------- parte que cambia
// Placas que brillan y lo que ya tienes (herramientas, armas, vehículos, robots, piezas)
export function drawInteriorDynamic(g, s, t, pad) {
  for (const r of ROOMS) drawPad(g, r, t, pad === r.id)
  // Taller: herramientas colgadas en el panel (las que no tienes, en sombra)
  TOOLS.forEach((tl, i) => {
    g.save()
    if (i > s.lv.size) g.globalAlpha = 0.25
    drawTool(g, tl.id, 1130 + i * 43, 180, Math.min(12, tl.r), -Math.PI / 2 - 0.8, false, t)
    g.restore()
  })
  // Armería: un arma en cada taquilla
  WEAPONS.slice(1).forEach((w, i) => {
    g.save()
    if (i + 1 > (s.lv.gun || 0)) g.globalAlpha = 0.25
    drawWeapon(g, w.id, 1952 + i * 104, 240, -Math.PI / 2, 1.6)
    g.restore()
  })
  // Garaje: se aparcan los 4 mejores vehículos que tengas
  VEHICLES.filter((v, i) => v.w && !v.special && i <= (s.lv.veh || 0))
    .slice(-4)
    .forEach((v, i) => drawVehicle(g, v.id, 370 + i * 150, 1520, -Math.PI / 2, 0, false))
  // Hangar de robots: robots en sus estaciones de carga
  s.bays.forEach((b, i) => {
    if (b.model < 0) return
    const m = ROBOTS[b.model]
    const scale = Math.min(1, 50 / m.r)
    g.save()
    g.translate(1800 + i * 160, 1510)
    g.scale(scale, scale)
    drawRobot(g, m.id, 0, 0, m.r, -Math.PI / 2, t)
    g.restore()
  })
  // Hangar secreto: piezas encontradas sobre la plataforma, o la supernave
  if (s.superShip) drawVehicle(g, 'super', 2310, 870, -Math.PI / 2, t, false)
  else
    PARTS.forEach((pt, i) => {
      const a = (i / PARTS.length) * Math.PI * 2
      g.save()
      if (!s.parts.includes(pt.id)) g.globalAlpha = 0.18
      drawPart(g, pt.id, 2310 + Math.cos(a) * 52, 870 + Math.sin(a) * 52, t)
      g.restore()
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
