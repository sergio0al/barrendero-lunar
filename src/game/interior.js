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
// (rueda de pie contra la pared de arriba a la izquierda: a = dirección de la pared; len = diámetro, dep = grosor)
export const WHEEL = { x: 1187, y: 725, len: 118, dep: 16, a: -Math.PI / 3 }
const wheelLocal = (x, y) => { const dx = x - WHEEL.x, dy = y - WHEEL.y, c = Math.cos(WHEEL.a), n = Math.sin(WHEEL.a); return [dx * c + dy * n, -dx * n + dy * c] }
export const nearWheel = (x, y) => { const [u, v] = wheelLocal(x, y); return Math.abs(u) < WHEEL.len / 2 + 10 && v > 0 && v < WHEEL.dep / 2 + 64 }
// Árbol de Navidad con luces, en la esquina de arriba a la derecha de la Tolva (enfrente de la ruleta)
export const XMAS = { x: 1474, y: 752, r: 46 }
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
// ¿En qué sala está (x, y)? (id de ROOMS, 'airlock' o null si estás en un pasillo)
export function roomAt(x, y) {
  for (const r of ROOMS) if (inPoly(r.pts, x, y)) return r.id
  return inPoly(AIRLOCK, x, y) ? 'airlock' : null
}
// Camino andando de (x, y) a dentro de la sala `to`, de puerta en puerta por las salas abiertas
// (lista de puntos; [] si ya estás dentro; null si no se puede llegar). Al cruzar cada puerta pasa
// por los dos extremos de su pasillo para no atravesar paredes
export function basePath(x, y, to) {
  let from = roomAt(x, y)
  if (!from) { // en un pasillo: la sala de la puerta más cercana
    let bd = Infinity
    for (const [dx, dy, , a, b] of DOORS) { const d = Math.hypot(x - dx, y - dy); if (d < bd && a !== 'exit' && b !== 'exit') { bd = d; from = a } }
  }
  if (from === to) return []
  const prev = new Map([[from, null]]), queue = [from]
  while (queue.length) {
    const cur = queue.shift()
    if (cur === to) break
    for (const d of DOORS) {
      if (doorLocked(d) || d[3] === 'exit' || d[4] === 'exit') continue
      const next = d[3] === cur ? d[4] : d[4] === cur ? d[3] : null
      if (next && !prev.has(next)) { prev.set(next, { room: cur, door: d }); queue.push(next) }
    }
  }
  if (!prev.has(to)) return null
  const steps = []
  for (let r = to; prev.get(r); r = prev.get(r).room) steps.unshift({ into: r, door: prev.get(r).door })
  const center = (id) => { const r = ROOMS.find((q) => q.id === id); return r ? [r.px, r.py] : [1350, 1279] }
  const pts = []
  for (const { into, door } of steps) {
    const [dx, dy, o] = door
    const [cx, cy] = center(into)
    const dir = o === 'h' ? [0, Math.sign(cy - dy) || 1] : [Math.sign(cx - dx) || 1, 0]
    const hall = HALLS.find((h) => dx >= h.x && dx <= h.x + h.w && dy >= h.y && dy <= h.y + h.h)
    const half = hall ? (o === 'h' ? hall.h : hall.w) / 2 : 75
    pts.push([dx - dir[0] * (half + 12), dy - dir[1] * (half + 12)], [dx, dy], [dx + dir[0] * (half + 12), dy + dir[1] * (half + 12)])
  }
  const last = steps[steps.length - 1].door, e = roomEntry(to, last[0], last[1])
  if (e) pts.push(e.inside)
  return pts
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
  { const [u, v] = wheelLocal(x, y); if (Math.abs(u) < WHEEL.len / 2 + BODY && v > -WHEEL.dep / 2 - BODY && v < WHEEL.dep / 2 + 10 + BODY) return false }
  if (Math.hypot(x - XMAS.x, y - XMAS.y) < XMAS.r * 0.75 + BODY) return false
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

// Suelo de cada sala: un color liso con baldosas grandes muy suaves (sin dibujos: se lee mejor)
const FLOOR = {
  tolva: ['#e2e8f0', '#d5dde8'], tools: ['#d4dae3', '#c6cdd8'], upgrades: ['#f5f7fa', '#e6eaf0'], weapons: ['#3b4657', '#343e4e'],
  heal: ['#e9ddd0', '#dfd1c2'], suits: ['#fbe9f2', '#f5dbe8'], super: ['#ece8fb', '#e1dbf6'], vehicles: ['#d9d6d3', '#cdc9c6'],
  robots: ['#d3f5ee', '#c3ece4'], refinery: ['#eaf7d6', '#dcefc4'],
}
function roomFloor(g, r) {
  const { x, y, w, h } = bbox(r.pts)
  const [base, joint] = FLOOR[r.id] ?? ['#e2e8f0', '#d5dde8']
  g.save()
  poly(g, r.pts); g.clip()
  g.fillStyle = base; g.fillRect(x, y, w, h)
  g.strokeStyle = joint; g.lineWidth = 1.5
  const S = 120
  for (let i = Math.ceil(x / S) * S; i < x + w; i += S) line(g, i, y, i, y + h)
  for (let j = Math.ceil(y / S) * S; j < y + h; j += S) line(g, x, j, x + w, j)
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
  g.fillStyle = '#64748b'; g.fillRect(h.x, h.y, h.w, h.h) // pasillo: liso
  g.fillStyle = 'rgba(125,211,252,0.35)' // línea guía suave por el centro
  if (horiz) g.fillRect(h.x, h.y + h.h / 2 - 1, h.w, 2); else g.fillRect(h.x + h.w / 2 - 1, h.y, 2, h.h)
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
    if (!clear(XMAS.x, XMAS.y - 8, XMAS.r * 2 + 8, XMAS.r * 2 + 16)) return false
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

// Cartel de la sala: placa oscura con una franja del color de la sala, el nombre grande,
// el subtítulo en su color, una línea de luz abajo y remaches en las esquinas
function sign(g, r) {
  const name = r.name.toUpperCase()
  g.font = '700 20px "Chakra Petch", system-ui'
  const nw = g.measureText(name).width
  g.font = '600 12px "Chakra Petch", system-ui'
  const sw = g.measureText(r.sub).width
  const IC = 8 // hueco de la franja de color
  const w = Math.max(nw, sw) + 34 + IC, h = 48
  const [x, y] = signSpot(r, w)
  const c = 9, top = y - 24, L = x - w / 2
  const shape = (dx = 0, dy = 0) => poly(g, [[L + c + dx, top + dy], [L + w + dx, top + dy], [L + w + dx, top + h - c + dy], [L + w - c + dx, top + h + dy], [L + dx, top + h + dy], [L + dx, top + c + dy]])
  // sombra
  shape(3, 4); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fill()
  // placa con degradado y un toque del color de la sala
  shape()
  const bg = g.createLinearGradient(0, top, 0, top + h)
  bg.addColorStop(0, '#1e293b'); bg.addColorStop(1, '#0b1220')
  g.fillStyle = bg; g.fill()
  g.save(); shape(); g.clip()
  const tint = g.createLinearGradient(L, 0, L + w, 0)
  tint.addColorStop(0, r.color + '55'); tint.addColorStop(0.5, r.color + '10'); tint.addColorStop(1, r.color + '00')
  g.fillStyle = tint; g.fillRect(L, top, w, h)
  g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(L, top, w, h * 0.45) // brillo de arriba
  g.fillStyle = r.color; g.fillRect(L, top + h - 3, w, 3) // línea de luz abajo
  g.restore()
  shape(); g.strokeStyle = r.color; g.lineWidth = 2; g.stroke()
  g.fillStyle = r.color; g.fillRect(L + 6, top + 9, 4, h - 18) // franja de color a la izquierda
  // remaches
  g.fillStyle = 'rgba(148,163,184,0.7)'
  for (const [qx, qy] of [[L + w - 6, top + 6], [L + 6, top + h - 6]]) { g.beginPath(); g.arc(qx, qy, 1.8, 0, Math.PI * 2); g.fill() }
  // textos
  const tx = L + IC + (w - IC) / 2 + 2
  g.textAlign = 'center'; g.textBaseline = 'alphabetic' // fijo: si venía otro de antes, el subtítulo se salía del cartel
  g.font = '700 20px "Chakra Petch", system-ui'
  g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillText(name, tx + 1, top + 24)
  g.fillStyle = '#fff'; g.fillText(name, tx, top + 23)
  g.font = '600 12px "Chakra Petch", system-ui'; g.fillStyle = r.color; g.fillText(r.sub, tx, top + 39)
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
  drawXmasTree(g, t)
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

// Ruleta de pie contra la pared (como las de los casinos): desde arriba solo se ve su canto.
// El canto es la mitad de arriba de la rueda vista en escorzo: cada casilla en el ángulo θ (desde arriba)
// sale en u = R·sen θ, así que al girar las casillas se estrechan hacia los extremos. Brillo suave si tienes tiradas
function drawWheel(g, t, spins) {
  const { x, y, len, dep, a } = WHEEL
  const R = len / 2, D2 = dep / 2, on = spins > 0
  g.save()
  g.translate(x, y)
  g.rotate(a) // +x a lo largo de la pared, +y hacia dentro de la sala
  if (on) {
    const p = 0.5 + 0.5 * Math.sin(t * 3)
    const glow = g.createRadialGradient(0, 10, 6, 0, 10, 80)
    glow.addColorStop(0, `rgba(244,114,182,${0.1 + p * 0.12})`); glow.addColorStop(1, 'rgba(244,114,182,0)')
    g.fillStyle = glow; g.beginPath(); g.ellipse(0, 10, 85, 40, 0, 0, Math.PI * 2); g.fill()
  }
  // pie (asoma un poco por delante) y sombra
  g.fillStyle = 'rgba(15,23,42,0.22)'; g.beginPath(); g.roundRect(-R + 6, -D2 + 5, len - 8, dep, D2); g.fill()
  g.fillStyle = '#334155'; g.beginPath(); g.roundRect(-16, -D2, 32, dep + 10, 4); g.fill()
  g.fillStyle = '#475569'; g.fillRect(-12, D2 + 3, 24, 3)
  // canto de la rueda: metal, más oscuro en los extremos (es redonda)
  const rim = g.createLinearGradient(-R, 0, R, 0)
  rim.addColorStop(0, '#0f172a'); rim.addColorStop(0.5, '#64748b'); rim.addColorStop(1, '#0f172a')
  g.fillStyle = rim; g.beginPath(); g.roundRect(-R, -D2, len, dep, D2); g.fill()
  // franja de colores de las casillas, en escorzo
  const C = ['#f0abfc', '#0ea5e9', '#334155', '#22c55e', '#f59e0b', '#0284c7', '#a855f7', '#1e293b', '#16a34a', '#d97706', '#ef4444']
  const rot = t * (on ? 1.2 : 0.25), n = C.length, H = Math.PI / 2
  g.save(); g.beginPath(); g.roundRect(-R + 2, -D2 + 3, len - 4, dep - 6, D2 - 3); g.clip()
  for (let k = 0; k < n; k++) {
    let a0 = ((k / n) * Math.PI * 2 + rot) % (Math.PI * 2), a1 = a0 + (Math.PI * 2) / n
    if (a0 > Math.PI) { a0 -= Math.PI * 2; a1 -= Math.PI * 2 }
    const s0 = Math.max(-H, a0), s1 = Math.min(H, a1)
    if (s1 <= s0) continue
    const u0 = R * Math.sin(s0), u1 = R * Math.sin(s1)
    const shade = Math.cos((s0 + s1) / 2) // más apagado hacia los extremos
    g.globalAlpha = 0.35 + 0.55 * shade
    g.fillStyle = C[k]; g.fillRect(u0, -D2 + 3, u1 - u0, dep - 6)
    g.globalAlpha = 1
    if (a0 > -H && a0 < H) { g.fillStyle = '#fde68a'; g.fillRect(R * Math.sin(a0) - 0.75, -D2 + 2, 1.5, dep - 4) } // clavija
  }
  g.restore()
  g.strokeStyle = 'rgba(251,191,36,0.75)'; g.lineWidth = 1.2; g.beginPath(); g.roundRect(-R, -D2, len, dep, D2); g.stroke()
  // flecha arriba de la rueda (en el centro, del lado de la pared)
  g.fillStyle = '#f8fafc'; g.strokeStyle = '#7f1d1d'; g.lineWidth = 1
  g.beginPath(); g.moveTo(0, D2 - 3); g.lineTo(-4, -D2 - 3); g.lineTo(4, -D2 - 3); g.closePath(); g.fill(); g.stroke()
  g.restore()
  // tiradas que tienes (globo pequeño, hacia la sala)
  if (on) {
    const bob = Math.sin(t * 4) * 2
    const u = R - 8, v = D2 + 14, bx = x + u * Math.cos(a) - v * Math.sin(a), by = y + u * Math.sin(a) + v * Math.cos(a)
    g.fillStyle = '#ec4899'; g.strokeStyle = '#500724'; g.lineWidth = 1.5
    g.beginPath(); g.arc(bx, by + bob, 9, 0, Math.PI * 2); g.fill(); g.stroke()
    g.fillStyle = '#fff'; g.font = '700 11px "Chakra Petch", system-ui'; g.textAlign = 'center'
    g.fillText(String(spins), bx, by + 4 + bob)
  }
}

// Árbol de Navidad visto desde arriba: pisos de ramas en estrella (cada uno un poco más arriba, para dar volumen),
// espumillón, bolas, luces de colores que parpadean en ondas y la estrella en la punta
const XMAS_LIGHTS = ['#f87171', '#fde047', '#60a5fa', '#4ade80', '#f472b6', '#fb923c']
function drawXmasTree(g, t) {
  const { x, y, r } = XMAS
  g.save()
  g.translate(x, y)
  // halo cálido en el suelo
  const halo = g.createRadialGradient(0, 4, 8, 0, 4, r * 2.2)
  halo.addColorStop(0, `rgba(253,224,71,${0.16 + 0.05 * Math.sin(t * 2)})`); halo.addColorStop(1, 'rgba(253,224,71,0)')
  g.fillStyle = halo; g.beginPath(); g.arc(0, 4, r * 2.2, 0, Math.PI * 2); g.fill()
  // sombra y maceta
  g.fillStyle = 'rgba(15,23,42,0.3)'; g.beginPath(); g.ellipse(5, 9, r * 1.02, r * 0.9, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#7f1d1d'; g.beginPath(); g.arc(0, 4, r * 0.42, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#fbbf24'; g.lineWidth = 2; g.stroke()
  // pisos de ramas
  const tiers = [[1, 0, '#14532d', '#166534'], [0.76, -6, '#166534', '#15803d'], [0.52, -11, '#15803d', '#16a34a'], [0.3, -15, '#16a34a', '#22c55e']]
  tiers.forEach(([k, dy, dark, light], i) => {
    const R = r * k, n = 9 - i, rot = i * 0.35
    g.beginPath()
    for (let j = 0; j < n * 2; j++) {
      const a = rot + (j / (n * 2)) * Math.PI * 2, rr = j % 2 ? R * 0.72 : R
      g.lineTo(Math.cos(a) * rr, dy + Math.sin(a) * rr)
    }
    g.closePath()
    const gr = g.createRadialGradient(-R * 0.3, dy - R * 0.3, 2, 0, dy, R)
    gr.addColorStop(0, light); gr.addColorStop(1, dark)
    g.fillStyle = gr; g.fill()
    g.strokeStyle = 'rgba(5,46,22,0.6)'; g.lineWidth = 1.2; g.stroke()
  })
  // espumillón dorado en espiral
  g.strokeStyle = 'rgba(253,230,138,0.75)'; g.lineWidth = 1.6; g.beginPath()
  for (let k = 0; k <= 60; k++) {
    const f = k / 60, a = f * Math.PI * 5, rr = r * (0.9 - f * 0.68)
    g.lineTo(Math.cos(a) * rr, -f * 15 + Math.sin(a) * rr)
  }
  g.stroke()
  // bolas
  const balls = [[0.6, 0.4, '#ef4444'], [0.66, 2.5, '#3b82f6'], [0.62, 4.4, '#eab308'], [0.42, 1.4, '#a855f7'], [0.4, 3.6, '#ef4444'], [0.44, 5.6, '#e2e8f0']]
  for (const [k, a, c] of balls) {
    const bx = Math.cos(a) * r * k, by = -k * 4 - 4 + Math.sin(a) * r * k
    g.fillStyle = c; g.beginPath(); g.arc(bx, by, 3.4, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.arc(bx - 1, by - 1.2, 1.1, 0, Math.PI * 2); g.fill()
  }
  // luces: dos anillos que se encienden en ondas
  let n = 0
  for (const [k, cnt, dy] of [[0.88, 16, -2], [0.62, 12, -8], [0.38, 8, -12]]) {
    for (let j = 0; j < cnt; j++, n++) {
      const a = (j / cnt) * Math.PI * 2 + k * 2
      const lx = Math.cos(a) * r * k, ly = dy + Math.sin(a) * r * k
      const on = 0.5 + 0.5 * Math.sin(t * 3.2 - n * 0.7)
      const c = XMAS_LIGHTS[n % XMAS_LIGHTS.length]
      g.globalAlpha = 0.25 + on * 0.75
      g.shadowColor = c; g.shadowBlur = 4 + on * 8
      g.fillStyle = c; g.beginPath(); g.arc(lx, ly, 1.8 + on * 0.8, 0, Math.PI * 2); g.fill()
    }
  }
  g.globalAlpha = 1; g.shadowBlur = 0
  // estrella en la punta
  const sy = -18, sp = 1 + 0.08 * Math.sin(t * 4)
  const sg = g.createRadialGradient(0, sy, 1, 0, sy, 18)
  sg.addColorStop(0, 'rgba(254,240,138,0.7)'); sg.addColorStop(1, 'rgba(254,240,138,0)')
  g.fillStyle = sg; g.beginPath(); g.arc(0, sy, 18, 0, Math.PI * 2); g.fill()
  g.save(); g.translate(0, sy); g.scale(sp, sp); g.rotate(Math.sin(t * 0.8) * 0.15)
  g.beginPath()
  for (let j = 0; j < 10; j++) { const a = -Math.PI / 2 + (j / 10) * Math.PI * 2, rr = j % 2 ? 3.2 : 7.5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) }
  g.closePath(); g.fillStyle = '#fde047'; g.fill(); g.strokeStyle = '#a16207'; g.lineWidth = 1; g.stroke()
  g.restore()
  g.restore()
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
  // sombra y mesa de madera (tablero con borde más oscuro y vetas)
  g.fillStyle = 'rgba(15,23,42,0.3)'; g.beginPath(); g.roundRect(-w / 2 + 4, -h / 2 + 7, w, h, 6); g.fill()
  g.fillStyle = '#5b3a22'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, 6); g.fill()
  const wood = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2)
  wood.addColorStop(0, '#b07a4a'); wood.addColorStop(0.55, '#9a6538'); wood.addColorStop(1, '#85552e')
  g.fillStyle = wood; g.beginPath(); g.roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 7, 4); g.fill()
  g.save(); g.beginPath(); g.roundRect(-w / 2 + 3, -h / 2 + 3, w - 6, h - 7, 4); g.clip()
  g.strokeStyle = 'rgba(70,40,18,0.22)'; g.lineWidth = 1
  for (let k = 0; k < 7; k++) {
    const vy = -h / 2 + 8 + k * 8
    g.beginPath(); g.moveTo(-w / 2, vy); g.bezierCurveTo(-8, vy + 2.5, 6, vy - 2.5, w / 2, vy + 1); g.stroke()
  }
  g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(-w / 2 + 3, -h / 2 + 3, w - 6, 2)
  g.restore()
  // luz del flexo sobre el cuaderno
  const lamp = g.createRadialGradient(0, 0, 2, 0, 0, 30)
  lamp.addColorStop(0, `rgba(254,240,138,${fresh ? 0.42 : 0.3})`); lamp.addColorStop(1, 'rgba(254,240,138,0)')
  g.fillStyle = lamp; g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill()
  // cuaderno abierto: tapas, hojas un poco curvadas, cinta roja
  g.save()
  g.translate(-3, 3); g.rotate(-0.08)
  g.fillStyle = 'rgba(30,20,10,0.3)'; g.beginPath(); g.roundRect(-18, -11, 38, 28, 3); g.fill()
  g.fillStyle = '#1e3a5f'; g.beginPath(); g.roundRect(-20, -13, 40, 28, 3); g.fill()
  for (const sd of [-1, 1]) {
    g.fillStyle = '#fffbeb'; g.beginPath()
    g.moveTo(0, -11); g.quadraticCurveTo(sd * 9, -13, sd * 18, -11); g.lineTo(sd * 18, 12); g.quadraticCurveTo(sd * 9, 10, 0, 12); g.closePath(); g.fill()
  }
  const fold = g.createLinearGradient(-5, 0, 5, 0)
  fold.addColorStop(0, 'rgba(120,90,50,0)'); fold.addColorStop(0.5, 'rgba(120,90,50,0.35)'); fold.addColorStop(1, 'rgba(120,90,50,0)')
  g.fillStyle = fold; g.fillRect(-5, -11, 10, 23)
  g.strokeStyle = 'rgba(100,116,139,0.55)'; g.lineWidth = 1
  for (let k = 0; k < 5; k++) {
    const ly = -6 + k * 4
    g.beginPath(); g.moveTo(-15, ly); g.lineTo(-4 - (k % 2) * 3, ly); g.stroke()
    if (k < 4) { g.beginPath(); g.moveTo(4, ly); g.lineTo(15 - ((k + 1) % 2) * 4, ly); g.stroke() }
  }
  g.fillStyle = '#dc2626'; g.beginPath(); g.moveTo(1, -12); g.lineTo(4, -12); g.lineTo(4, 17); g.lineTo(2.5, 15); g.lineTo(1, 17); g.closePath(); g.fill()
  g.restore()
  // bolígrafo
  g.save(); g.translate(-16, -20); g.rotate(0.5)
  g.fillStyle = '#0ea5e9'; g.beginPath(); g.roundRect(-8, -1.5, 14, 3, 1.5); g.fill()
  g.fillStyle = '#e2e8f0'; g.beginPath(); g.moveTo(6, -1.5); g.lineTo(10, 0); g.lineTo(6, 1.5); g.closePath(); g.fill()
  g.restore()
  // taza con vapor
  g.fillStyle = '#e2e8f0'; g.beginPath(); g.arc(15, 22, 6, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 2; g.beginPath(); g.arc(15, 22, 8.5, Math.PI - 0.6, Math.PI + 0.6); g.stroke()
  g.fillStyle = '#6b3f1d'; g.beginPath(); g.arc(15, 22, 4.2, 0, Math.PI * 2); g.fill()
  for (let k = 0; k < 2; k++) {
    const f = (t * 0.5 + k / 2) % 1
    g.fillStyle = `rgba(241,245,249,${0.35 * (1 - f)})`
    g.beginPath(); g.arc(15 + Math.sin(f * 5 + k * 2) * 3, 22 - f * 16, 2.5 + f * 3, 0, Math.PI * 2); g.fill()
  }
  // flexo: base, brazo articulado y pantalla que apunta al cuaderno
  g.fillStyle = 'rgba(15,23,42,0.35)'; g.beginPath(); g.arc(19, -21, 6.5, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#334155'; g.beginPath(); g.arc(18, -22, 6, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#475569'; g.lineWidth = 3; g.lineCap = 'round'
  g.beginPath(); g.moveTo(18, -22); g.lineTo(19, -12); g.lineTo(12, -11); g.stroke()
  g.fillStyle = '#64748b'; g.beginPath(); g.arc(19, -12, 2, 0, Math.PI * 2); g.fill()
  g.save(); g.translate(12, -11); g.rotate(2.5)
  g.fillStyle = '#0f766e'; g.beginPath(); g.moveTo(-3, -5); g.lineTo(5, -8); g.lineTo(5, 8); g.lineTo(-3, 5); g.closePath(); g.fill()
  g.fillStyle = '#fef9c3'; g.shadowColor = '#fde047'; g.shadowBlur = 10; g.fillRect(4, -7, 2, 14); g.shadowBlur = 0
  g.restore()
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
