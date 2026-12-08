// Interior de la base lunar: salas de formas distintas muy juntas alrededor de la Tolva,
// unidas por pasillos cortos. Solo se puede andar por salas y pasillos.
// Cada sala tiene una placa: al pisarla se abre lo que se compra allí.
//
// Las salas se diseñan en sus propias coordenadas ("diseño") y se colocan con un
// desplazamiento `off`: así su forma, su placa, su cartel y sus muebles se mueven juntos.


export const IW = 2600
export const IH = 1720
export const ENTRY = { x: 1350, y: 1560 } // donde apareces al entrar (pasillo de la esclusa)
export const PAD_R = 44
// Mesa del diario, pegada a la pared izquierda del Dormitorio (debajo de la puerta del Vestuario)
export const DESK = { x: 672, y: 950, w: 56, h: 62 }
export const nearDesk = (x, y) => Math.hypot(x - DESK.x, y - DESK.y) < 78
// Ruleta de la suerte, en la sala de la Tolva (arriba a la izquierda)
// (mesa larga pegada a la pared de arriba a la izquierda: a = dirección de la pared; len a lo largo, dep hacia dentro)
export const WHEEL = { x: 1196, y: 731, len: 132, dep: 46, a: -Math.PI / 3 }
const wheelLocal = (x, y) => { const dx = x - WHEEL.x, dy = y - WHEEL.y, c = Math.cos(WHEEL.a), n = Math.sin(WHEEL.a); return [dx * c + dy * n, -dx * n + dy * c] }
export const nearWheel = (x, y) => { const [u, v] = wheelLocal(x, y); return Math.abs(u) < WHEEL.len / 2 + 10 && v > 0 && v < WHEEL.dep / 2 + 64 }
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
  { id: 'suits', name: 'Vestuario', sub: 'Trajes', color: '#ec4899', off: [0, 0], px: 395, py: 905, sign: [395, 745],
    pts: [[300, 690], [490, 690], [560, 760], [560, 960], [490, 1040], [300, 1040], [230, 960], [230, 760]] },
  { id: 'super', name: 'Hangar secreto', sub: 'Supernave', color: '#8b5cf6', off: [-430, -10], px: 2470, py: 870, sign: [2420, 975],
    pts: [[2190, 740], [2520, 740], [2600, 870], [2520, 1000], [2190, 1000], [2120, 870]] },
  { id: 'vehicles', name: 'Garaje', sub: 'Vehículos', color: '#f43f5e', off: [150, -16], px: 900, py: 1270, sign: [470, 1232],
    pts: cham(260, 1180, 740, 440, 70) },
  { id: 'robots', name: 'Hangar de robots', sub: 'Robots', color: '#14b8a6', off: [-150, -16], px: 2360, py: 1340, sign: [1880, 1232],
    pts: [[1700, 1180], [2380, 1180], [2460, 1280], [2460, 1620], [1700, 1620]] },
  // nueva: debajo de la Armería, en el ala este. No tiene placa: tiene 3 máquinas (MACHINES)
  { id: 'refinery', name: 'Refinería', sub: 'Ingresos pasivos', color: '#84cc16', off: [0, 0], px: 2470, py: 760, sign: [2440, 770], noPad: true,
    pts: [[2270, 650], [2520, 650], [2580, 770], [2580, 960], [2520, 1070], [2270, 1070], [2210, 960], [2210, 770]] },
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
  { x: 530, y: 815, w: 140, h: 90 }, // vestuario ↔ dormitorio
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
  // se mete 40 px en cada sala (antes solo 26/30: el hueco por el que se pasaba medía 2 px y no se podía salir)
  { x: 2270, y: 516, w: 90, h: 174 }, // armería ↔ refinería
]
// Las 3 máquinas de la Refinería, pegadas a la pared de abajo: cada una se usa con E desde delante.
// k = índice (0 Triturador · 1 Horno · 2 Compresor, ver structures.js MACHINES)
export const REF_MACHINES = [
  { k: 0, x: 2315, y: 1000, w: 70, h: 64 },
  { k: 1, x: 2395, y: 1000, w: 70, h: 64 },
  { k: 2, x: 2475, y: 1000, w: 70, h: 64 },
]
// Máquina de la Refinería que tienes delante (a menos de 70 px de su frente), o -1
export function machineNear(x, y) {
  if (isLocked('refinery')) return -1
  let best = -1, bd = 70
  for (const m of REF_MACHINES) {
    const d = Math.hypot(x - m.x, y - (m.y - m.h / 2 - 26))
    if (d < bd) { bd = d; best = m.k }
  }
  return best
}
// Una puerta automática por pasillo, a medio camino entre las dos salas: [x, y, 'h' | 'v', sala, sala]
// ('h' = la puerta cruza un pasillo vertical; 'v' = cruza uno horizontal). Se abren al acercarte,
// salvo si una de las dos salas está bloqueada (sin comprar).
const DOORS = [
  [1350, 591, 'h', 'tolva', 'tools'],
  [1045, 860, 'v', 'tolva', 'heal'],
  [600, 860, 'v', 'suits', 'heal'],
  [1661, 860, 'v', 'tolva', 'super'],
  [1350, 1129, 'h', 'tolva', 'airlock'],
  [1350, 1394, 'h', 'airlock', 'exit'],
  [1034, 305, 'v', 'upgrades', 'tools'],
  [745, 614, 'h', 'upgrades', 'heal'],
  [1678, 305, 'v', 'tools', 'weapons'],
  [1925, 643, 'h', 'weapons', 'super'],
  [805, 1097, 'h', 'heal', 'vehicles'],
  [1925, 1077, 'h', 'super', 'robots'],
  [1185, 1275, 'v', 'vehicles', 'airlock'],
  [1515, 1275, 'v', 'airlock', 'robots'],
  [2315, 603, 'h', 'weapons', 'refinery'],
]

// Salas que hay que comprar (precio en monedas). Tolva, Dormitorio y esclusa son gratis.
export const ROOM_COST = { upgrades: 40, tools: 100, vehicles: 400, weapons: 700, suits: 1500, robots: 3000, super: 12000, refinery: 50000 }
export const LOCKABLE = Object.keys(ROOM_COST)
const unlocked = new Set(LOCKABLE)
// Salas compradas de la partida (el motor la mantiene al día)
export function setUnlocked(list) {
  unlocked.clear()
  for (const id of list) unlocked.add(id)
}
export const isLocked = (id) => id in ROOM_COST && !unlocked.has(id)
const doorLocked = ([, , , a, b]) => isLocked(a) || isLocked(b)

// Puerta cerrada con candado más cercana desde la que se puede comprar la sala del otro lado
// (tú estás en el lado abierto). Devuelve { id, name, cost } o null.
export function lockedDoorNear(x, y, maxD = 120) {
  let best = null, bd = maxD
  for (const d of DOORS) {
    if (!doorLocked(d)) continue
    const [dx, dy, , a, b] = d
    const dist = Math.hypot(x - dx, y - dy)
    if (dist >= bd) continue
    const id = isLocked(a) && !isLocked(b) ? a : isLocked(b) && !isLocked(a) ? b : null
    if (!id) continue
    bd = dist
    const r = ROOMS.find((q) => q.id === id)
    best = { id, name: r.name, cost: ROOM_COST[id] }
  }
  return best
}
// Al comprar una sala, el barrendero entra solo: puerta por la que se entra a la sala id desde (x, y),
// la dirección hacia dentro y un punto ya dentro de la sala. null si no hay ninguna cerca.
export function roomEntry(id, x, y) {
  let best = null, bd = Infinity
  for (const d of DOORS) {
    const [dx, dy, , a, b] = d
    if (a !== id && b !== id) continue
    const dist = Math.hypot(x - dx, y - dy)
    if (dist < bd) { bd = dist; best = d }
  }
  if (!best) return null
  const [dx, dy, o] = best
  const r = ROOMS.find((q) => q.id === id)
  const dir = o === 'h' ? [0, Math.sign(r.py - dy) || 1] : [Math.sign(r.px - dx) || 1, 0]
  const hall = HALLS.find((h) => dx >= h.x && dx <= h.x + h.w && dy >= h.y && dy <= h.y + h.h)
  const half = hall ? (o === 'h' ? hall.h : hall.w) / 2 : 75
  // un poco dentro de la sala (si ahí no se puede estar, más cerca de la puerta)
  let inside = null
  for (let k = 90; k >= 30; k -= 10) {
    const p = [dx + dir[0] * (half + k), dy + dir[1] * (half + k)]
    if (canWalk(p[0], p[1]) && inPoly(r.pts, p[0], p[1])) { inside = p; break }
  }
  inside ??= [dx + dir[0] * (half + 20), dy + dir[1] * (half + 20)]
  return { door: [dx, dy], dir, before: [dx - dir[0] * (half + 10), dy - dir[1] * (half + 10)], inside }
}
const DOOR_W = 90 // ancho del pasillo
const DOOR_NEAR = 150 // a esta distancia se abre
const doorOpen = DOORS.map(() => 0) // 0 = cerrada · 1 = abierta (animación)
let doorT = null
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
  // una puerta con candado es una pared
  for (const d of DOORS) {
    if (!doorLocked(d)) continue
    const [dx, dy, o] = d
    const along = o === 'h' ? Math.abs(y - dy) : Math.abs(x - dx)
    const across = o === 'h' ? Math.abs(x - dx) : Math.abs(y - dy)
    if (along < BODY + 6 && across < DOOR_W / 2 + BODY) return false
  }
  if (Math.abs(x - DESK.x) < DESK.w / 2 + BODY && Math.abs(y - DESK.y) < DESK.h / 2 + BODY) return false
  { const [u, v] = wheelLocal(x, y); if (Math.abs(u) < WHEEL.len / 2 + BODY && v > -WHEEL.dep / 2 - BODY && v < WHEEL.dep / 2 + 8 + BODY) return false }
  for (const m of REF_MACHINES) if (Math.abs(x - m.x) < m.w / 2 + BODY && Math.abs(y - m.y) < m.h / 2 + BODY) return false
  return HALLS.some((h) => inRect(h, x, y)) || SHAPES.some((p) => inPoly(p, x, y) && edgeDist(p, x, y) >= BODY)
}
// Sitio al azar dentro de una sala para la tripulación (lejos de paredes y de la placa)
export function roomSpot(id, rnd, margin = 46) {
  const r = ROOMS.find((q) => q.id === id)
  const b = bbox(r.pts)
  for (let i = 0; i < 80; i++) {
    const x = b.x + rnd() * b.w, y = b.y + rnd() * b.h
    if (inPoly(r.pts, x, y) && edgeDist(r.pts, x, y) >= margin && Math.hypot(x - r.px, y - r.py) > PAD_R + 40 && canWalk(x, y)) return [x, y]
  }
  return [r.px, r.py - PAD_R - 50]
}
// ¿Se puede ir en línea recta de a a b sin salirse de la sala?
export function roomPath(id, [ax, ay], [bx, by]) {
  const r = ROOMS.find((q) => q.id === id)
  for (let k = 1; k < 12; k++) {
    const x = ax + ((bx - ax) * k) / 12, y = ay + ((by - ay) * k) / 12
    if (!inPoly(r.pts, x, y) || edgeDist(r.pts, x, y) < 24 || !canWalk(x, y)) return false
  }
  return true
}
export const isExit = (x, y) => y > EXIT_Y && x > 1305 && x < 1395

// ---------------------------------------------------------------- ayudas de dibujo
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
const line = (g, x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
const bbox = (pts) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1])
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) }
}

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
  } else if (r.id === 'suits') { // parqué rosa en espiga
    g.fillStyle = '#fce7f3'; g.fillRect(x, y, w, h)
    g.fillStyle = '#fbcfe8'
    for (let j = 0; j < h + 40; j += 20) for (let i = 0; i < w + 40; i += 40) { const o = (j / 20) % 2 ? 20 : 0; g.fillRect(x + i + o, y + j, 20, 20) }
    g.strokeStyle = '#f9a8d4'; g.lineWidth = 1.5
    for (let j = 0; j < h; j += 20) line(g, x, y + j, x + w, y + j)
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
  } else if (r.id === 'refinery') { // rejilla como la del Hangar de robots (sin tuberías por el suelo, que parecían otra pared)
    g.fillStyle = '#ecfccb'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#d9f99d'; g.lineWidth = 2
    for (let i = 0; i < w; i += 16) line(g, x + i, y, x + i, y + h)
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
// Puerta corredera de nave: dos hojas que se esconden dentro de las paredes del pasillo.
// open = 0 (cerrada) … 1 (abierta)
export function slidingDoor(g, x, y, o, open) {
  const H = DOOR_W / 2
  g.save(); g.translate(x, y); if (o === 'v') g.rotate(Math.PI / 2)
  // sombra en el suelo cuando está cerrada
  g.fillStyle = `rgba(15,23,42,${0.25 * (1 - open)})`; g.fillRect(-H, -22, DOOR_W, 44)
  // carril
  g.fillStyle = '#0f172a'; g.fillRect(-H, -15, DOOR_W, 30)
  // hojas (recortadas al hueco: al abrirse se meten en la pared)
  g.save()
  g.beginPath(); g.rect(-H, -16, DOOR_W, 32); g.clip()
  const slide = open * H
  for (const side of [-1, 1]) {
    g.save()
    g.translate(side * slide, 0)
    const x0 = side < 0 ? -H : 0
    const grd = g.createLinearGradient(0, -13, 0, 13)
    grd.addColorStop(0, '#e2e8f0'); grd.addColorStop(0.5, '#cbd5e1'); grd.addColorStop(1, '#94a3b8')
    g.fillStyle = grd; g.fillRect(x0, -13, H, 26)
    g.strokeStyle = '#475569'; g.lineWidth = 1.5; g.strokeRect(x0 + 0.75, -12.25, H - 1.5, 24.5)
    // ranuras del panel
    g.fillStyle = '#94a3b8'
    for (let k = 8; k < H - 10; k += 9) g.fillRect(x0 + (side < 0 ? k : H - k - 3), -9, 3, 18)
    // borde de cierre con franjas de peligro
    const ex = side < 0 ? -9 : 0
    g.save(); g.beginPath(); g.rect(ex, -13, 9, 26); g.clip()
    for (let k = -22; k < 22; k += 6) { g.fillStyle = (k / 6) % 2 ? '#111827' : '#facc15'; poly(g, [[ex, k], [ex + 9, k + 6], [ex + 9, k + 9], [ex, k + 3]]); g.fill() }
    g.restore()
    g.restore()
  }
  g.restore()
  // jambas a los lados con la luz de estado (roja cerrada, verde abierta)
  for (const side of [-1, 1]) {
    g.fillStyle = '#334155'; g.fillRect(side < 0 ? -H - 12 : H, -19, 12, 38)
    g.fillStyle = '#94a3b8'; g.fillRect(side < 0 ? -H - 10 : H + 2, -17, 8, 34)
    g.fillStyle = open > 0.5 ? '#4ade80' : '#ef4444'
    g.shadowColor = g.fillStyle; g.shadowBlur = 8
    g.fillRect(side < 0 ? -H - 8 : H + 4, -3, 4, 6)
    g.shadowBlur = 0
  }
  g.restore()
}
const beacon = (g, x, y) => { g.fillStyle = '#0f172a'; g.fillRect(x - 7, y - 7, 14, 14); g.fillStyle = '#facc15'; g.fillRect(x - 5, y - 5, 10, 10) }

// Dónde cabe entero el cartel (w × 44) dentro de su sala, lo más cerca posible del sitio pensado:
// sin pisar paredes, puertas, la placa, la mesa ni las máquinas. Antes algunos se salían por encima
// de la pared (Laboratorio, Dormitorio…). Se calcula una vez por sala y ancho.
const signSpots = new Map()
function signSpot(r, w) {
  const key = r.id + ':' + Math.round(w)
  if (signSpots.has(key)) return signSpots.get(key)
  const H = 44, M = 20 // M = separación con la pared (que mide 13 px hacia dentro)
  const fits = (cx, cy) => {
    for (const fx of [-0.5, 0, 0.5]) for (const fy of [-0.5, 0, 0.5]) {
      const x = cx + fx * w, y = cy + fy * H
      if (!inPoly(r.pts, x, y) || edgeDist(r.pts, x, y) < M) return false
    }
    const clear = (bx, by, bw, bh) => Math.abs(cx - bx) > (w + bw) / 2 + 6 || Math.abs(cy - by) > (H + bh) / 2 + 6
    if (!r.noPad && !clear(r.px, r.py, PAD_R * 2, PAD_R * 2)) return false
    if (!clear(DESK.x, DESK.y, DESK.w, DESK.h)) return false
    if (!clear(WHEEL.x, WHEEL.y, 110, 140)) return false
    for (const m of REF_MACHINES) if (!clear(m.x, m.y - 10, m.w, m.h + 40)) return false
    return true
  }
  let best = [r.sign[0], r.sign[1]]
  search: for (let d = 0; d <= 260; d += 6)
    for (let k = 0, n = Math.max(1, Math.round(d / 4)); k < n; k++) {
      const a = (k / n) * Math.PI * 2
      const cx = r.sign[0] + Math.cos(a) * d, cy = r.sign[1] + Math.sin(a) * d
      if (fits(cx, cy)) { best = [cx, cy]; break search }
    }
  signSpots.set(key, best)
  return best
}

function sign(g, r) {
  g.font = '700 20px "Chakra Petch", system-ui'
  const w = Math.max(g.measureText(r.name.toUpperCase()).width, (g.font = '600 12px "Chakra Petch", system-ui', g.measureText(r.sub).width)) + 34
  const [x, y] = signSpot(r, w)
  const c = 8, top = y - 22
  poly(g, [[x - w / 2 + c, top], [x + w / 2, top], [x + w / 2, top + 44 - c], [x + w / 2 - c, top + 44], [x - w / 2, top + 44], [x - w / 2, top + c]])
  g.fillStyle = 'rgba(15,23,42,0.92)'; g.fill()
  g.strokeStyle = r.color; g.lineWidth = 2; g.stroke()
  g.fillStyle = r.color; g.fillRect(x - w / 2, top + 8, 4, 28)
  g.textAlign = 'center'; g.textBaseline = 'alphabetic' // fijo: si venía otro de antes, el subtítulo se salía del cartel
  g.font = '700 20px "Chakra Petch", system-ui'; g.fillStyle = '#fff'; g.fillText(r.name.toUpperCase(), x + 2, top + 22)
  g.font = '600 12px "Chakra Petch", system-ui'; g.fillStyle = '#94a3b8'; g.fillText(r.sub, x + 2, top + 37)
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
  // las salas están vacías a propósito: solo placas y carteles (los muebles vendrán después)
  // esclusa: franjas, compuertas y taquillas de trajes
  g.fillStyle = 'rgba(250,204,21,0.3)'
  for (let y = 1186; y < 1380; y += 36) { poly(g, [[1240, y], [1270, y - 18], [1270, y], [1240, y + 18]]); g.fill(); poly(g, [[1460, y], [1430, y - 18], [1430, y], [1460, y + 18]]); g.fill() }
  for (const r of ROOMS) for (const [i, p] of r.pts.entries()) if (i % 2 === 0) beacon(g, p[0], p[1])
  return c
}

// ---------------------------------------------------------------- parte que cambia

// Placas que brillan (la del sala que pisas se enciende)
// others: los demás jugadores que están en la base (online): también abren puertas y encienden placas
// refine = niveles de las 3 máquinas de la Refinería ([triturador, horno, compresor])
export function drawInteriorDynamic(g, s, t, pad, diaryNew = 0, others = [], refine = [0, 0, 0], spins = 0) {
  const on = new Set([pad, ...others.map((o) => padAt(o.x, o.y))])
  for (const r of ROOMS) if (!isLocked(r.id) && !r.noPad) {
    if (r.id === 'tolva') drawHopper(g, r, t, on.has(r.id), on.has(r.id) && s.bucket > 0)
    else drawPad(g, r, t, on.has(r.id))
  }
  drawMachines(g, t, refine, isLocked('refinery'), [{ x: s.ix ?? 0, y: s.iy ?? 0 }, ...others])
  for (const r of ROOMS) if (isLocked(r.id)) lockedRoom(g, r)
  else sign(g, r) // las salas sin comprar no llevan cartel: solo se ven apagadas
  drawDesk(g, t, diaryNew > 0)
  drawWheel(g, t, spins)
  // puertas automáticas: se abren deprisa al acercarte y se cierran despacio al irte
  const dt = doorT === null ? 0 : Math.min(0.1, Math.max(0, t - doorT))
  doorT = t
  DOORS.forEach((d, i) => {
    const [x, y, o] = d
    const locked = doorLocked(d)
    const near = !locked && [{ x: s.ix ?? 0, y: s.iy ?? 0 }, ...others].some((o) => Math.hypot(o.x - x, o.y - y) < DOOR_NEAR)
    doorOpen[i] = near ? Math.min(1, doorOpen[i] + dt * 6) : Math.max(0, doorOpen[i] - dt * 3)
    const e = doorOpen[i] * doorOpen[i] * (3 - 2 * doorOpen[i]) // suavizado
    slidingDoor(g, x, y, o, e)
    if (locked) padlock(g, x, y, t)
  })
}

// Sala sin comprar: apagada, sin carteles ni precios (el precio sale al acercarte a su puerta)
function lockedRoom(g, r) {
  g.save()
  poly(g, r.pts)
  g.fillStyle = 'rgba(2,6,23,0.72)'; g.fill()
  g.strokeStyle = 'rgba(148,163,184,0.18)'; g.lineWidth = 2; g.stroke()
  g.restore()
}

// Mesa de la ruleta, vista desde arriba y pegada a la pared: la rueda tumbada en medio (gira despacio),
// a un lado la bandeja de monedas y al otro la palanca. Si tienes tiradas, brilla y enseña cuántas
function drawWheel(g, t, spins) {
  const { x, y, len, dep, a } = WHEEL
  const L2 = len / 2, D2 = dep / 2, on = spins > 0
  g.save()
  g.translate(x, y)
  g.rotate(a) // +x a lo largo de la pared, +y hacia dentro de la sala
  if (on) {
    const p = 0.5 + 0.5 * Math.sin(t * 4)
    const glow = g.createRadialGradient(0, 6, 10, 0, 6, 110)
    glow.addColorStop(0, `rgba(244,114,182,${0.22 + p * 0.25})`); glow.addColorStop(1, 'rgba(244,114,182,0)')
    g.fillStyle = glow; g.beginPath(); g.ellipse(0, 6, 110, 70, 0, 0, Math.PI * 2); g.fill()
  }
  // sombra y mueble
  g.fillStyle = 'rgba(15,23,42,0.3)'; g.beginPath(); g.roundRect(-L2 + 3, -D2 + 6, len, dep, 8); g.fill()
  const wood = g.createLinearGradient(0, -D2, 0, D2)
  wood.addColorStop(0, '#5b1a0c'); wood.addColorStop(0.5, '#9a3412'); wood.addColorStop(1, '#5b1a0c')
  g.fillStyle = wood; g.beginPath(); g.roundRect(-L2, -D2, len, dep, 8); g.fill()
  g.strokeStyle = '#fbbf24'; g.lineWidth = 2.5; g.stroke()
  // tapete verde
  g.fillStyle = '#065f46'; g.beginPath(); g.roundRect(-L2 + 6, -D2 + 6, len - 12, dep - 12, 5); g.fill()
  g.strokeStyle = 'rgba(253,224,71,0.45)'; g.lineWidth = 1; g.stroke()
  // bombillas del borde (se encienden en carrusel)
  for (let k = 0; k < 14; k++) {
    const u = -L2 + 8 + (k * (len - 16)) / 13
    for (const v of [-D2 + 2.5, D2 - 2.5]) {
      g.fillStyle = (Math.floor(t * (on ? 8 : 2)) + k + (v > 0 ? 1 : 0)) % 3 === 0 ? '#fde047' : '#78350f'
      g.beginPath(); g.arc(u, v, 1.8, 0, Math.PI * 2); g.fill()
    }
  }
  // bandeja de monedas (izquierda)
  g.fillStyle = '#1c1917'; g.beginPath(); g.roundRect(-L2 + 12, -10, 26, 20, 4); g.fill()
  for (const [cx, cy] of [[-L2 + 19, -3], [-L2 + 27, 2], [-L2 + 31, -5], [-L2 + 21, 5]]) {
    g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(cx, cy, 3.6, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#a16207'; g.lineWidth = 1; g.stroke()
  }
  // palanca (derecha): bola roja que se mueve un poco si tienes tiradas
  const pull = on ? Math.sin(t * 3) * 3 : 0
  g.fillStyle = '#334155'; g.beginPath(); g.roundRect(L2 - 34, -4, 22, 8, 3); g.fill()
  g.strokeStyle = '#cbd5e1'; g.lineWidth = 3; g.beginPath(); g.moveTo(L2 - 23, 0); g.lineTo(L2 - 23 + pull, 13); g.stroke()
  g.fillStyle = '#ef4444'; g.beginPath(); g.arc(L2 - 23 + pull, 14, 4.5, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.arc(L2 - 24.5 + pull, 12.5, 1.5, 0, Math.PI * 2); g.fill()
  // la rueda, tumbada
  const R = 27, cy = 3
  g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(2, cy + 3, R + 3, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#78350f'; g.beginPath(); g.arc(0, cy, R + 3, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#fbbf24'; g.lineWidth = 1.5; g.stroke()
  g.save(); g.translate(0, cy); g.rotate(t * (on ? 1.6 : 0.35))
  const C = ['#f0abfc', '#0ea5e9', '#334155', '#22c55e', '#f59e0b', '#0284c7', '#a855f7', '#1e293b', '#16a34a', '#d97706', '#ef4444']
  for (let k = 0; k < C.length; k++) {
    const a0 = (k / C.length) * Math.PI * 2, a1 = ((k + 1) / C.length) * Math.PI * 2
    g.fillStyle = C[k]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R, a0, a1); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(26,6,20,0.7)'; g.lineWidth = 1; g.stroke()
  }
  g.restore()
  const hub = g.createRadialGradient(-1, cy - 1, 1, 0, cy, 6)
  hub.addColorStop(0, '#fef3c7'); hub.addColorStop(1, '#b45309')
  g.fillStyle = hub; g.beginPath(); g.arc(0, cy, 6, 0, Math.PI * 2); g.fill()
  // flecha (del lado de la pared, apuntando a la rueda)
  g.fillStyle = '#f8fafc'; g.strokeStyle = '#7f1d1d'; g.lineWidth = 1.5
  g.beginPath(); g.moveTo(0, cy - R + 7); g.lineTo(-5, -D2 + 1); g.lineTo(5, -D2 + 1); g.closePath(); g.fill(); g.stroke()
  g.restore()
  // tiradas que tienes (globo derecho, hacia la sala)
  if (on) {
    const bob = Math.sin(t * 4) * 3
    const u = L2 - 10, v = D2 + 14, bx = x + u * Math.cos(a) - v * Math.sin(a), by = y + u * Math.sin(a) + v * Math.cos(a)
    g.fillStyle = '#ec4899'; g.strokeStyle = '#500724'; g.lineWidth = 2
    g.beginPath(); g.arc(bx, by + bob, 11, 0, Math.PI * 2); g.fill(); g.stroke()
    g.fillStyle = '#fff'; g.font = '700 13px "Chakra Petch", system-ui'; g.textAlign = 'center'
    g.fillText(String(spins), bx, by + 4.5 + bob)
  }
}

// Mesa del diario: un cuaderno abierto, un flexo y, si hay algo nuevo que leer, una luz que parpadea

function drawDesk(g, t, fresh) {
  const { x, y, w, h } = DESK
  g.save()
  g.translate(x, y)
  if (fresh) {
    const p = 0.5 + 0.5 * Math.sin(t * 5)
    const glow = g.createRadialGradient(0, 0, 10, 0, 0, 70)
    glow.addColorStop(0, `rgba(251,191,36,${0.18 + p * 0.22})`); glow.addColorStop(1, 'rgba(251,191,36,0)')
    g.fillStyle = glow; g.beginPath(); g.arc(0, 0, 70, 0, Math.PI * 2); g.fill()
  }
  // mesa
  g.fillStyle = 'rgba(15,23,42,0.28)'; g.fillRect(-w / 2 + 4, -h / 2 + 6, w, h)
  g.fillStyle = '#475569'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 4); g.fill()
  g.strokeStyle = '#1e293b'; g.lineWidth = 2; g.stroke()
  g.fillStyle = '#64748b'; g.fillRect(-w / 2 + 4, -h / 2 + 4, w - 8, 5)
  // cuaderno abierto
  g.save()
  g.rotate(-0.1)
  g.fillStyle = '#7c2d12'; g.beginPath(); g.roundRect(-19, -12, 38, 28, 2); g.fill()
  g.fillStyle = '#fef3c7'; g.fillRect(-17, -10, 16, 24); g.fillRect(1, -10, 16, 24)
  g.strokeStyle = '#a8a29e'; g.lineWidth = 1
  for (let k = 0; k < 5; k++) {
    g.beginPath(); g.moveTo(-15, -6 + k * 4); g.lineTo(-3 - (k % 2) * 3, -6 + k * 4); g.stroke()
    if (k < 3) { g.beginPath(); g.moveTo(3, -6 + k * 4); g.lineTo(15 - (k % 2) * 4, -6 + k * 4); g.stroke() }
  }
  g.strokeStyle = '#78350f'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, -10); g.lineTo(0, 14); g.stroke()
  g.restore()
  // flexo
  g.fillStyle = '#334155'; g.beginPath(); g.arc(17, -21, 5, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#fde68a'; g.beginPath(); g.arc(17, -21, 2.5, 0, Math.PI * 2); g.fill()
  // aviso de novedades
  if (fresh) {
    const bob = Math.sin(t * 4) * 3
    g.fillStyle = '#fbbf24'; g.strokeStyle = '#78350f'; g.lineWidth = 2
    g.beginPath(); g.arc(0, -h / 2 - 20 + bob, 11, 0, Math.PI * 2); g.fill(); g.stroke()
    g.fillStyle = '#78350f'; g.font = '700 16px "Chakra Petch", system-ui'; g.textAlign = 'center'
    g.fillText('!', 0, -h / 2 - 14 + bob)
  }
  g.restore()
}

// Candado (sobre las puertas cerradas y en las salas bloqueadas)
function padlock(g, x, y, t, k = 1) {
  g.save()
  g.translate(x, y); g.scale(k, k)
  g.shadowColor = '#ef4444'; g.shadowBlur = 8 + Math.sin(t * 3) * 4
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 4
  g.beginPath(); g.arc(0, -6, 8, Math.PI, 0); g.lineTo(8, 0); g.moveTo(-8, 0); g.lineTo(-8, -6); g.stroke()
  g.fillStyle = '#f59e0b'; g.fillRect(-12, -1, 24, 18)
  g.shadowBlur = 0
  g.strokeStyle = '#78350f'; g.lineWidth = 2; g.strokeRect(-12, -1, 24, 18)
  g.fillStyle = '#78350f'; g.beginPath(); g.arc(0, 6, 3, 0, Math.PI * 2); g.fill(); g.fillRect(-1.5, 6, 3, 6)
  g.restore()
}

// Icono de cada sala (trazos simples, sin emojis)
function glyph(g, id, c) {
  g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'
  const P = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)) }
  if (id === 'upgrades') { P([[-6, -14], [-6, -4], [-14, 12], [14, 12], [6, -4], [6, -14]]); g.stroke(); P([[-10, 4], [10, 4]]); g.stroke() }
  else if (id === 'tools') { P([[-12, 12], [6, -6]]); g.stroke(); g.beginPath(); g.arc(9, -9, 7, 0.6, Math.PI * 1.9); g.stroke() }
  else if (id === 'weapons') { g.strokeRect(-11, -11, 22, 22); P([[0, -17], [0, -6]]); g.stroke(); P([[0, 6], [0, 17]]); g.stroke(); P([[-17, 0], [-6, 0]]); g.stroke(); P([[6, 0], [17, 0]]); g.stroke() }
  else if (id === 'heal') { g.fillRect(-4, -14, 8, 28); g.fillRect(-14, -4, 28, 8) }
  else if (id === 'suits') { P([[-6, -13], [-15, -7], [-12, 1], [-8, -1], [-8, 13], [8, 13], [8, -1], [12, 1], [15, -7], [6, -13], [0, -8]]); g.closePath(); g.stroke() }
  else if (id === 'tolva') { P([[0, -14], [0, 10]]); g.stroke(); P([[-10, 2], [0, 12], [10, 2]]); g.stroke() }
  else if (id === 'super') { P([...Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 7 : 16; return [Math.cos(a) * r, Math.sin(a) * r] })]); g.closePath(); g.fill() }
  else if (id === 'vehicles') { P(Array.from({ length: 6 }, (_, k) => [Math.cos(k * 1.047) * 13, Math.sin(k * 1.047) * 13])); g.closePath(); g.stroke(); g.fillRect(-4, -4, 8, 8) }
  else if (id === 'robots') { g.strokeRect(-11, -8, 22, 18); P([[0, -8], [0, -15]]); g.stroke(); g.fillRect(-6, -2, 4, 4); g.fillRect(2, -2, 4, 4) }
  else if (id === 'refinery') { P([[3, -15], [-8, 2], [1, 2], [-3, 15], [9, -3], [0, -3]]); g.closePath(); g.fill() }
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

// Punto de descarga del polvo (Tolva): boca de embudo metálica con una rejilla que gira despacio
// y un brillo azul que respira. Al descargar gira deprisa y el polvo cae en espiral hacia dentro.
// on = alguien está encima · flow = está descargando
function drawHopper(g, r, t, on, flow) {
  const R = PAD_R + 4
  g.save()
  g.translate(r.px, r.py)
  // sombra y aro de acero
  g.fillStyle = 'rgba(15,23,42,0.22)'; g.beginPath(); g.arc(3, 5, R + 8, 0, Math.PI * 2); g.fill()
  const rim = g.createLinearGradient(0, -R - 8, 0, R + 8)
  rim.addColorStop(0, '#f1f5f9'); rim.addColorStop(1, '#64748b')
  g.fillStyle = rim; g.beginPath(); g.arc(0, 0, R + 8, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#475569'; g.lineWidth = 1.5; g.stroke()
  // embudo que se oscurece hacia el centro
  const fun = g.createRadialGradient(0, 0, 2, 0, 0, R)
  fun.addColorStop(0, '#020617'); fun.addColorStop(0.6, '#1e293b'); fun.addColorStop(1, '#94a3b8')
  g.fillStyle = fun; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill()
  // brillo azul que respira (más fuerte si estás encima o descargando)
  const k = (flow ? 0.7 : on ? 0.45 : 0.22) + 0.12 * Math.sin(t * 2.5)
  const glow = g.createRadialGradient(0, 0, 0, 0, 0, R * 0.7)
  glow.addColorStop(0, `rgba(56,189,248,${k})`); glow.addColorStop(1, 'rgba(56,189,248,0)')
  g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R * 0.7, 0, Math.PI * 2); g.fill()
  // rejilla curva que gira
  g.save(); g.rotate(t * (flow ? 3.5 : 0.5))
  g.strokeStyle = 'rgba(226,232,240,0.85)'; g.lineWidth = 2.5; g.lineCap = 'round'
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3
    g.beginPath(); g.moveTo(Math.cos(a) * 7, Math.sin(a) * 7)
    g.quadraticCurveTo(Math.cos(a + 0.5) * R * 0.5, Math.sin(a + 0.5) * R * 0.5, Math.cos(a + 0.9) * R * 0.92, Math.sin(a + 0.9) * R * 0.92)
    g.stroke()
  }
  g.lineCap = 'butt'
  g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(0, 0, 6, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#38bdf8'; g.beginPath(); g.arc(0, 0, 2.5, 0, Math.PI * 2); g.fill()
  g.restore()
  // polvo que cae en espiral al descargar
  if (flow) {
    for (let i = 0; i < 16; i++) {
      const f = (t * 1.3 + i / 16) % 1, a = i * 2.4 + f * 5, d = R * (1 - f) * 0.92
      g.fillStyle = `rgba(214,211,209,${0.9 * (1 - f * 0.7)})`
      g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 2.4 * (1 - f * 0.5), 0, Math.PI * 2); g.fill()
    }
  }
  g.restore()
}

// ---------------------------------------------------------------- máquinas de la Refinería
// Vistas desde arriba, pegadas a la pared de abajo, con el frente (lo que se usa) hacia arriba.
// lv = niveles; con nivel 0 están apagadas. near = alguien está delante (se enciende su marco)
const MCOL = ['#84cc16', '#f97316', '#38bdf8']
function drawMachines(g, t, lv, locked, who) {
  if (locked) return
  const near = new Set(who.map((p) => machineNear(p.x, p.y)))
  for (const m of REF_MACHINES) {
    const on = (lv[m.k] || 0) > 0
    const { x, y, w, h } = m
    const L = x - w / 2, T = y - h / 2
    g.save()
    // sombra y bancada
    g.fillStyle = 'rgba(15,23,42,0.3)'; g.fillRect(L + 4, T + 7, w, h)
    g.fillStyle = '#334155'; g.beginPath(); g.roundRect(L, T, w, h, 6); g.fill()
    g.strokeStyle = near.has(m.k) ? '#fde68a' : '#0f172a'; g.lineWidth = near.has(m.k) ? 3 : 2; g.stroke()
    g.fillStyle = '#475569'; g.fillRect(L + 4, T + 4, w - 8, 6)
    const cx = x, cy = y + 2
    if (m.k === 0) {
      // Triturador: dos rodillos dentados que giran en sentidos contrarios y una tolva arriba
      g.fillStyle = '#1e293b'; g.beginPath(); g.moveTo(L + 10, T + 12); g.lineTo(L + w - 10, T + 12); g.lineTo(cx + 12, cy - 6); g.lineTo(cx - 12, cy - 6); g.closePath(); g.fill()
      for (const sd of [-1, 1]) {
        g.save(); g.translate(cx + sd * 13, cy + 10); g.rotate((on ? t * 4 : 0) * sd)
        g.fillStyle = on ? MCOL[0] : '#64748b'
        g.beginPath(); for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2, rr = k % 2 ? 10 : 13; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) } g.closePath(); g.fill()
        g.fillStyle = '#0f172a'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill()
        g.restore()
      }
      if (on) { g.fillStyle = 'rgba(203,213,225,0.8)'; for (let k = 0; k < 4; k++) { const f = (t * 1.5 + k / 4) % 1; g.fillRect(cx - 6 + ((k * 7) % 12), T + 12 + f * 16, 3, 3) } }
    } else if (m.k === 1) {
      // Horno de fusión: boca que brilla y chimenea con humo
      const glow = on ? 0.6 + 0.4 * Math.sin(t * 6) : 0
      g.fillStyle = '#1e293b'; g.beginPath(); g.roundRect(cx - 22, cy - 12, 44, 30, 8); g.fill()
      const mouth = g.createRadialGradient(cx, cy + 4, 2, cx, cy + 4, 20)
      mouth.addColorStop(0, on ? `rgba(254,240,138,${0.8 + glow * 0.2})` : '#334155'); mouth.addColorStop(1, on ? 'rgba(234,88,12,0.9)' : '#1e293b')
      g.fillStyle = mouth; g.beginPath(); g.roundRect(cx - 16, cy - 6, 32, 20, 6); g.fill()
      g.fillStyle = '#475569'; g.fillRect(L + w - 18, T - 6, 12, 18)
      if (on) for (let k = 0; k < 3; k++) {
        const f = (t * 0.6 + k / 3) % 1
        g.fillStyle = `rgba(148,163,184,${0.45 * (1 - f)})`
        g.beginPath(); g.arc(L + w - 12 + Math.sin(f * 6 + k) * 4, T - 8 - f * 30, 5 + f * 8, 0, Math.PI * 2); g.fill()
      }
      if (on) { g.fillStyle = `rgba(249,115,22,${0.15 + glow * 0.15})`; g.beginPath(); g.arc(cx, cy + 4, 34, 0, Math.PI * 2); g.fill() }
    } else {
      // Compresor: depósito con manómetro y dos pistones que suben y bajan
      g.fillStyle = on ? '#0c4a6e' : '#1e293b'; g.beginPath(); g.ellipse(cx - 6, cy + 2, 18, 22, 0, 0, Math.PI * 2); g.fill()
      g.strokeStyle = on ? MCOL[2] : '#64748b'; g.lineWidth = 2; g.stroke()
      g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(cx - 6, cy - 4, 8, 0, Math.PI * 2); g.fill()
      g.strokeStyle = '#ef4444'; g.lineWidth = 2; const na = -2.4 + (on ? 1.6 + Math.sin(t * 3) * 0.3 : 0)
      g.beginPath(); g.moveTo(cx - 6, cy - 4); g.lineTo(cx - 6 + Math.cos(na) * 6, cy - 4 + Math.sin(na) * 6); g.stroke()
      for (const [k, px] of [[0, cx + 18], [1, cx + 27]]) {
        const up = on ? Math.abs(Math.sin(t * 5 + k * 1.6)) * 10 : 0
        g.fillStyle = '#94a3b8'; g.fillRect(px - 3, cy - 14 + up, 6, 28 - up)
        g.fillStyle = on ? MCOL[2] : '#64748b'; g.fillRect(px - 4, cy - 16 + up, 8, 4)
      }
    }
    // nivel: piloto y barritas
    g.fillStyle = on ? '#4ade80' : '#ef4444'; g.shadowColor = g.fillStyle; g.shadowBlur = on ? 8 : 0
    g.fillRect(L + 7, T + h - 11, 6, 6); g.shadowBlur = 0
    const bars = Math.min(5, Math.ceil((lv[m.k] || 0) / 4))
    for (let k = 0; k < 5; k++) { g.fillStyle = k < bars ? MCOL[m.k] : '#1e293b'; g.fillRect(L + 18 + k * 9, T + h - 10, 6, 4) }
    // flecha que parpadea encima si estás delante (se usa con E)
    if (near.has(m.k)) {
      const bob = Math.sin(t * 5) * 3
      g.fillStyle = '#fde68a'
      g.beginPath(); g.moveTo(x, T - 14 + bob); g.lineTo(x - 7, T - 24 + bob); g.lineTo(x + 7, T - 24 + bob); g.closePath(); g.fill()
    }
    g.restore()
  }
}

// Placa que pisa el jugador (o null)
export function padAt(x, y) {
  const r = ROOMS.find((q) => !q.noPad && Math.abs(x - q.px) < PAD_R && Math.abs(y - q.py) < PAD_R)
  return r ? r.id : null
}
