import { slidingDoor } from './interior'
// Estación de investigación abandonada: un plano en cuadrícula con paredes rectas. Salas grandes
// con habitaciones dentro y columnas sueltas, y muchas salitas alrededor (armarios, aseos,
// celdas, despachos). A oscuras hasta que reactivas la sala de control, con algunas lámparas
// que aún funcionan. Robots averiados hostiles, taquillas donde rebuscar monedas y terminales
// con notas de lo que pasó. Se juega con las reglas de las cuevas (escena 'cave',
// s.cave = 'station'); este archivo da el plano, su dibujo y las notas.

const CS = 64 // lado de cada casilla
const GW = 46, GH = 38 // casillas a lo ancho y a lo alto
const W = GW * CS, H = GH * CS

// ---------------------------------------------------------------- plano
// 1 = pared, 0 = suelo. Se empieza todo pared y se vacían salas, pasillos y puertas.
const grid = new Uint8Array(GW * GH).fill(1)
const set = (x, y, w, h, v) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) grid[j * GW + i] = v }
const carve = (x, y, w, h) => set(x, y, w, h, 0)
// marco de pared (para habitaciones dentro de una sala grande)
const frame = (x, y, w, h) => { set(x, y, w, 1, 1); set(x, y + h - 1, w, 1, 1); set(x, y, 1, h, 1); set(x + w - 1, y, 1, h, 1) }

// floor = color del suelo · look = dibujo del suelo (en casillas: x, y, ancho, alto)
// Las habitaciones de dentro van antes que la sala que las contiene (manda la primera)
const ROOMS = [
  { id: 'lab', name: 'Laboratorio', x: 17, y: 13, w: 5, h: 4, floor: '#47606a', look: 'tiles' },
  { id: 'pantry', name: 'Despensa', x: 26, y: 19, w: 4, h: 4, floor: '#5a5246', look: 'planks' },
  { id: 'closetA', name: 'Armario', x: 1, y: 1, w: 6, h: 4, floor: '#4a4f58', look: 'panels' },
  { id: 'closetB', name: 'Armario', x: 1, y: 6, w: 6, h: 3, floor: '#4a4f58', look: 'panels' },
  { id: 'storage', name: 'Almacén', x: 8, y: 1, w: 6, h: 8, floor: '#55524d', look: 'planks' },
  { id: 'control', name: 'Sala de control', x: 15, y: 1, w: 16, h: 8, floor: '#3f4a63', look: 'panels' },
  { id: 'servers', name: 'Servidores', x: 32, y: 1, w: 13, h: 7, floor: '#2f3a52', look: 'grate' },
  { id: 'canteen', name: 'Comedor', x: 1, y: 10, w: 9, h: 7, floor: '#5b5f6b', look: 'checker' },
  { id: 'washA', name: 'Aseo', x: 1, y: 18, w: 4, h: 4, floor: '#56707a', look: 'tiles' },
  { id: 'washB', name: 'Aseo', x: 6, y: 18, w: 4, h: 4, floor: '#56707a', look: 'tiles' },
  { id: 'hall', name: 'Gran sala', x: 14, y: 10, w: 18, h: 16, floor: '#4b5567', look: 'panels' },
  { id: 'shop', name: 'Taller de robots', x: 33, y: 10, w: 12, h: 9, floor: '#4d5260', look: 'hazard' },
  { id: 'officeA', name: 'Despacho', x: 33, y: 20, w: 5, h: 6, floor: '#5a5560', look: 'carpet' },
  { id: 'officeB', name: 'Despacho', x: 39, y: 20, w: 6, h: 6, floor: '#5a5560', look: 'carpet' },
  { id: 'cellA', name: 'Celda', x: 1, y: 27, w: 5, h: 4, floor: '#5a5560', look: 'carpet' },
  { id: 'cellB', name: 'Celda', x: 1, y: 32, w: 5, h: 5, floor: '#5a5560', look: 'carpet' },
  { id: 'dorm', name: 'Dormitorios', x: 7, y: 27, w: 7, h: 10, floor: '#5a5560', look: 'carpet' },
  { id: 'green', name: 'Invernadero', x: 15, y: 27, w: 4, h: 10, floor: '#4b5a45', look: 'soil' },
  { id: 'vest', name: 'Vestíbulo', x: 20, y: 29, w: 6, h: 8, floor: '#4b5567', look: 'panels' },
  { id: 'shop2', name: 'Montaje', x: 27, y: 27, w: 8, h: 10, floor: '#4a4f58', look: 'grate' },
  { id: 'storeA', name: 'Chatarra', x: 36, y: 27, w: 9, h: 4, floor: '#55524d', look: 'planks' },
  { id: 'storeB', name: 'Chatarra', x: 36, y: 32, w: 9, h: 5, floor: '#55524d', look: 'planks' },
]
for (const r of ROOMS) carve(r.x, r.y, r.w, r.h)
carve(11, 10, 2, 16) // pasillo del oeste
carve(22, 26, 2, 3) // pasillo del vestíbulo a la gran sala
// habitaciones dentro de la gran sala y columnas sueltas
frame(16, 12, 7, 6); carve(19, 17, 2, 1) // laboratorio
frame(25, 18, 6, 6); carve(25, 20, 1, 2) // despensa
for (const [x, y] of [[25, 12], [28, 12], [25, 15], [28, 15], [16, 20], [19, 20], [22, 20], [16, 23], [19, 23]]) set(x, y, 1, 1, 1)
// puertas
for (const d of [
  [3, 5, 2, 1], [7, 2, 1, 2], [14, 4, 1, 2], [31, 3, 1, 2], [22, 9, 2, 1], [3, 9, 2, 1], [11, 9, 2, 1], [38, 8, 2, 2],
  [10, 12, 1, 2], [5, 19, 1, 1], [10, 19, 1, 2], [2, 17, 2, 1], [13, 15, 1, 2], [13, 22, 1, 2], [32, 13, 1, 2], [32, 22, 1, 2], [38, 23, 1, 1], [41, 19, 2, 1],
  [11, 26, 2, 1], [6, 28, 1, 2], [6, 34, 1, 2], [14, 31, 1, 2], [19, 33, 1, 2], [26, 31, 1, 2], [35, 28, 1, 2], [35, 34, 1, 2], [29, 26, 2, 1], [42, 26, 1, 1],
]) carve(...d)

const wallAt = (i, j) => i < 0 || j < 0 || i >= GW || j >= GH || grid[j * GW + i] === 1
const roomAt = (i, j) => ROOMS.find((r) => i >= r.x && i < r.x + r.w && j >= r.y && j < r.y + r.h)
const px = (r) => ({ x0: r.x * CS, y0: r.y * CS, x1: (r.x + r.w) * CS, y1: (r.y + r.h) * CS })

// Muebles que estorban: rectángulos { x, y, w, h } y círculos { x, y, r }, en píxeles
const BLOCKS = [
  { x: 1352, y: 150, w: 240, h: 60, kind: 'console' },
  ...[34, 37, 40, 43].map((c) => ({ x: c * CS + 8, y: 2 * CS + 10, w: 48, h: 4 * CS - 20, kind: 'rack' })),
  { x: 2300, y: 760, w: 110, h: 56, kind: 'dock' }, { x: 2600, y: 760, w: 110, h: 56, kind: 'dock' },
  { x: 2500, y: 1060, r: 66, kind: 'wreck' },
  { x: 170, y: 760, w: 120, h: 56, kind: 'tables' }, { x: 400, y: 760, w: 120, h: 56, kind: 'tables' },
  { x: 170, y: 930, w: 120, h: 56, kind: 'tables' }, { x: 400, y: 930, w: 120, h: 56, kind: 'tables' },
  ...[1830, 2010, 2190].flatMap((y) => [{ x: 520, y, w: 100, h: 54, kind: 'bunk' }, { x: 720, y, w: 100, h: 54, kind: 'bunk' }]),
  { x: 1088, y: 1850, r: 40, kind: 'planter' }, { x: 1088, y: 2270, r: 40, kind: 'planter' },
  { x: 1248, y: 945, r: 58, kind: 'table' },
  { x: 1820, y: 1250, w: 80, h: 70, kind: 'crates' },
  { x: 560, y: 110, w: 90, h: 70, kind: 'crates' }, { x: 770, y: 430, w: 90, h: 90, kind: 'crates' },
  { x: 2100, y: 1800, w: 90, h: 90, kind: 'crates' }, { x: 1800, y: 2230, w: 110, h: 80, kind: 'crates' },
  { x: 2700, y: 1780, w: 100, h: 70, kind: 'crates' }, { x: 2500, y: 2200, w: 90, h: 90, kind: 'crates' }, { x: 2750, y: 2120, w: 90, h: 90, kind: 'crates' },
  { x: 2200, y: 1360, w: 110, h: 50, kind: 'desk' }, { x: 2520, y: 1330, w: 100, h: 50, kind: 'desk' },
]

// Taquillas: pegadas a la pared de arriba de cada sala; te pones delante y rebuscas
const LK = 44, LH = 30
export const LOCKERS = [
  [100, 1], [170, 1], [80, 6], [360, 6], [480, 10], [90, 18], [420, 18], [1000, 1], [1900, 1],
  [100, 27], [100, 32], [470, 27], [540, 27], [1760, 27], [2140, 20], [2330, 32],
].map(([x, row]) => ({ x, y: row * CS, w: LK, h: LH }))

const TERMINALS = [
  { x: 1330, y: 1900, note: 0 }, // vestíbulo
  { x: 2820, y: 700, note: 1 }, // taller
  { x: 860, y: 2300, note: 2 }, // dormitorios
  { x: 1130, y: 870, note: 3 }, // laboratorio
  { x: 1050, y: 300, note: 4 }, // control
  { x: 110, y: 940, note: 5 }, // comedor
  { x: 2820, y: 440, note: 6 }, // servidores
]

// Lámparas que aún dan luz (unas parpadean)
const LAMPS = [
  ...ROOMS.filter((r) => !['washB', 'cellB', 'closetB', 'officeB', 'storeB'].includes(r.id)).map((r) => ({ x: (r.x + r.w / 2) * CS, y: r.y * CS + 22 })),
  { x: 18 * CS, y: 19 * CS }, { x: 28 * CS, y: 25 * CS + 30 }, { x: 12 * CS, y: 18 * CS },
].map((l, i) => ({ ...l, broken: i % 4 === 2 }))

export const STATION_NOTES = [
  { id: 0, title: 'Diario de la jefa de estación · día 112', text: 'Seguimos sin entender por qué el polvo de esta luna brilla cuando lo barres. Los robots de mantenimiento lo recogen sin parar y lo traemos al laboratorio. Hoy ha llegado otro cargamento de cristales. Todo el equipo está contento.' },
  { id: 1, title: 'Informe técnico · robots de mantenimiento', text: 'Tres unidades han dejado de responder después de la tormenta de polvo. Se quedan quietas mirando la pared y, si te acercas, levantan las pinzas. He desconectado la red de órdenes hasta saber qué pasa. No os acerquéis al taller.' },
  { id: 2, title: 'Nota pegada en una litera', text: 'Marco: si lees esto, me he ido en la última lanzadera. Los robots ya no obedecen a nadie y han cortado la luz. Dejé las monedas del bote de cumpleaños en la taquilla de los dormitorios. Coge lo que quieras.' },
  { id: 3, title: 'Registro del laboratorio · experimento 7', text: 'Conclusión: el polvo guarda energía. Mucha. Los robots que lo almacenan dentro sin descargarlo se recalientan y su programación se corrompe. Recomiendo vaciar sus depósitos a diario. Nadie ha leído esto todavía.' },
  { id: 4, title: 'Mensaje de evacuación', text: 'Se ordena abandonar la estación. La sala de control se ha quedado sin energía y la red de radar está caída. Quien la vuelva a encender recuperará el mapa de cuevas de toda la luna y el teletransportador de la entrada. Suerte.' },
  { id: 5, title: 'Pizarra del comedor', text: 'Menú del jueves: puré de algas y tarta de cristal (no es de cristal). PD: el robot cocinero ha vuelto a servir tornillos en la sopa. Si alguien sabe reiniciarlo, que lo haga ANTES de la cena.' },
  { id: 6, title: 'Registro de la red de robots', text: 'Error 0x7F en 34 unidades. Las unidades afectadas ignoran las órdenes y forman grupos alrededor de la sala de control. Hipótesis: protegen la fuente de energía. Recomendación: no entrar sin escolta armada.' },
]

const hitRect = (b, x, y, body) => x > b.x - body && x < b.x + b.w + body && y > b.y - body && y < b.y + b.h + body
const hitBlock = (b, x, y, body) => (b.r ? Math.hypot(x - b.x, y - b.y) < b.r + body : hitRect(b, x, y, body))
const cellFree = (x, y) => !wallAt(Math.floor(x / CS), Math.floor(y / CS))

function walk(x, y, body = 16) {
  if (!cellFree(x - body, y - body) || !cellFree(x + body, y - body) || !cellFree(x - body, y + body) || !cellFree(x + body, y + body)) return false
  if (body > 0 && !cellFree(x, y)) return false
  if (BLOCKS.some((b) => hitBlock(b, x, y, body))) return false
  if (LOCKERS.some((l) => hitRect(l, x, y, body))) return false
  return !TERMINALS.some((t) => Math.abs(x - t.x) < 22 + body && Math.abs(y - t.y) < 16 + body)
}

function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

// Robots repartidos por las salas (siempre en los mismos sitios)
function makeSpawns() {
  const R = rng(4242), out = []
  const per = {
    lab: ['scrapbot', 'scrapbot'], pantry: ['scrapbot'], storage: ['scrapbot', 'scrapbot'], servers: ['sentry', 'sentry', 'scrapbot'],
    canteen: ['scrapbot', 'scrapbot', 'sentry'], washA: ['scrapbot'], hall: ['scrapbot', 'scrapbot', 'scrapbot', 'scrapbot', 'loader', 'sentry'],
    shop: ['scrapbot', 'scrapbot', 'scrapbot', 'loader', 'sentry'], officeB: ['scrapbot'], cellB: ['scrapbot'], dorm: ['scrapbot', 'scrapbot', 'scrapbot'],
    green: ['scrapbot'], shop2: ['scrapbot', 'scrapbot', 'loader'], storeA: ['scrapbot'], storeB: ['scrapbot', 'loader'], closetA: ['scrapbot'],
    control: ['sentry', 'sentry', 'sentry', 'scrapbot', 'scrapbot', 'loader'],
  }
  for (const [id, types] of Object.entries(per)) {
    const r = px(ROOMS.find((q) => q.id === id))
    for (const type of types)
      for (let k = 0; k < 60; k++) {
        const x = r.x0 + 40 + R() * (r.x1 - r.x0 - 80), y = r.y0 + 40 + R() * (r.y1 - r.y0 - 80)
        if (walk(x, y, 32) && !out.some((o) => Math.hypot(o.x - x, o.y - y) < 70)) { out.push({ x, y, type }); break }
      }
  }
  return out
}

// Crea el plano de la estación con lo necesario para jugarla como una cueva
export function makeStation() {
  const ctl = px(ROOMS.find((r) => r.id === 'control'))
  const vest = px(ROOMS.find((r) => r.id === 'vest'))
  const midX = (vest.x0 + vest.x1) / 2
  return {
    kind: 'station',
    rooms: ROOMS,
    blocks: BLOCKS,
    lockers: LOCKERS,
    lamps: LAMPS,
    segs: [],
    chests: [], // aquí el dinero está en las taquillas
    spawns: makeSpawns(),
    terminals: TERMINALS,
    control: { x: 1472, y: 180 },
    inControl: (x, y) => x > ctl.x0 && x < ctl.x1 && y > ctl.y0 && y < ctl.y1,
    start: { x: midX, y: vest.y1 - 78 },
    door: { x: midX, y: vest.y1 },
    arena: { x: -1e5, y: -1e5, r: 0 }, // no tiene jefe
    w: W,
    h: H,
    walk,
  }
}

// ---------------------------------------------------------------- dibujo (por trozos, como las cuevas)
function floorOf(g, r) {
  const { x0, y0, x1, y1 } = px(r)
  g.save()
  g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0); g.clip()
  g.fillStyle = r.floor; g.fillRect(x0, y0, x1 - x0, y1 - y0)
  g.strokeStyle = 'rgba(15,23,42,0.35)'; g.lineWidth = 1.5
  const lines = (step, vert = true, hor = true) => {
    g.beginPath()
    if (vert) for (let x = x0; x <= x1; x += step) { g.moveTo(x, y0); g.lineTo(x, y1) }
    if (hor) for (let y = y0; y <= y1; y += step) { g.moveTo(x0, y); g.lineTo(x1, y) }
    g.stroke()
  }
  if (r.look === 'panels' || r.look === 'hazard') {
    lines(32)
    g.fillStyle = 'rgba(148,163,184,0.25)'
    for (let x = x0 + 16; x < x1; x += 32) for (let y = y0 + 16; y < y1; y += 32) g.fillRect(x - 1, y - 1, 2, 2)
    if (r.look === 'hazard') {
      g.strokeStyle = 'rgba(250,204,21,0.3)'; g.lineWidth = 8; g.setLineDash([20, 16])
      g.strokeRect(x0 + 48, y0 + 48, x1 - x0 - 96, y1 - y0 - 96); g.setLineDash([])
    }
  } else if (r.look === 'tiles') {
    g.strokeStyle = 'rgba(226,232,240,0.12)'; lines(21)
  } else if (r.look === 'checker') {
    g.fillStyle = 'rgba(255,255,255,0.06)'
    for (let x = x0; x < x1; x += 32) for (let y = y0; y < y1; y += 32) if (((x + y) / 32) % 2 === 0) g.fillRect(x, y, 32, 32)
  } else if (r.look === 'planks') {
    lines(16, false, true)
    g.beginPath()
    for (let y = y0, k = 0; y < y1; y += 16, k++) for (let x = x0 + (k % 3) * 40; x < x1; x += 120) { g.moveTo(x, y); g.lineTo(x, y + 16) }
    g.stroke()
  } else if (r.look === 'carpet') {
    g.fillStyle = 'rgba(127,29,29,0.22)'
    g.fillRect(x0 + 18, y0 + 18, x1 - x0 - 36, y1 - y0 - 36)
  } else if (r.look === 'soil') {
    g.fillStyle = 'rgba(77,124,15,0.22)'
    for (let x = x0 + 12; x < x1; x += 48) g.fillRect(x, y0 + 12, 26, y1 - y0 - 24)
  } else if (r.look === 'grate') {
    g.strokeStyle = 'rgba(15,23,42,0.5)'; g.lineWidth = 3; lines(16, true, false)
  }
  g.restore()
}

function block(g, b) {
  const sh = (fn) => { g.save(); g.translate(4, 6); g.fillStyle = 'rgba(0,0,0,0.3)'; fn(); g.fill(); g.restore() }
  const box = (x, y, w, h, fill) => { sh(() => { g.beginPath(); g.rect(x, y, w, h) }); g.fillStyle = fill; g.fillRect(x, y, w, h); g.strokeStyle = '#0f172a'; g.lineWidth = 2.5; g.strokeRect(x, y, w, h) }
  const disc = (x, y, r, fill) => { sh(() => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }); g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); g.strokeStyle = '#0f172a'; g.lineWidth = 2.5; g.stroke() }
  if (b.kind === 'console') return // se dibuja aparte (cambia al reactivarla)
  if (b.kind === 'rack') {
    box(b.x, b.y, b.w, b.h, '#1e293b')
    for (let k = 10; k < b.h - 6; k += 14) { g.fillStyle = '#334155'; g.fillRect(b.x + 6, b.y + k, b.w - 12, 8) }
  } else if (b.kind === 'dock') {
    box(b.x, b.y, b.w, b.h, '#475569')
    g.fillStyle = '#0f172a'; g.fillRect(b.x + 10, b.y + 10, b.w - 20, b.h - 20)
    g.fillStyle = '#f59e0b'; g.fillRect(b.x + 10, b.y + b.h - 8, b.w - 20, 4)
  } else if (b.kind === 'crates') {
    box(b.x, b.y, b.w, b.h, '#7c4a1e')
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2; g.strokeRect(b.x + 8, b.y + 8, b.w - 16, b.h - 16)
    g.beginPath(); g.moveTo(b.x + 8, b.y + 8); g.lineTo(b.x + b.w - 8, b.y + b.h - 8); g.stroke()
  } else if (b.kind === 'table') {
    disc(b.x, b.y, b.r, '#cbd5e1')
    g.fillStyle = 'rgba(56,189,248,0.25)'; g.beginPath(); g.arc(b.x, b.y, b.r - 12, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#475569'; g.lineWidth = 2
    for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(b.x - 20 + k * 20, b.y - 18); g.lineTo(b.x - 14 + k * 20, b.y + 16); g.stroke() }
  } else if (b.kind === 'wreck') {
    disc(b.x, b.y, b.r, '#64748b')
    g.fillStyle = '#334155'; g.fillRect(b.x - 38, b.y - 13, 76, 26)
    g.fillStyle = '#7f1d1d'; g.beginPath(); g.arc(b.x + 32, b.y, 9, 0, Math.PI * 2); g.fill()
  } else if (b.kind === 'planter') {
    disc(b.x, b.y, b.r, '#78350f')
    g.fillStyle = '#3f6212'; g.beginPath(); g.arc(b.x, b.y, b.r - 8, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#a16207'; g.beginPath(); g.arc(b.x, b.y, 6, 0, Math.PI * 2); g.fill()
  } else if (b.kind === 'tables') {
    for (const dx of [18, b.w - 18]) for (const dy of [-12, b.h + 12]) { g.fillStyle = '#52525b'; g.beginPath(); g.arc(b.x + dx, b.y + dy, 9, 0, Math.PI * 2); g.fill() }
    box(b.x, b.y, b.w, b.h, '#a1a1aa')
  } else if (b.kind === 'bunk') {
    box(b.x, b.y, b.w, b.h, '#64748b')
    g.fillStyle = '#cbd5e1'; g.fillRect(b.x + 6, b.y + 6, 22, b.h - 12)
    g.fillStyle = '#7f1d1d'; g.fillRect(b.x + 32, b.y + 6, b.w - 38, b.h - 12)
  } else if (b.kind === 'desk') {
    box(b.x, b.y, b.w, b.h, '#78716c')
    g.fillStyle = '#1e293b'; g.fillRect(b.x + 14, b.y + 10, 30, 20)
    g.fillStyle = '#e7e5e4'; g.fillRect(b.x + 56, b.y + 14, 22, 16)
  }
}

export function renderStationTile(cv, TILE, tx, ty) {
  const c = document.createElement('canvas')
  c.width = TILE
  c.height = TILE
  const g = c.getContext('2d')
  const x0 = tx * TILE, y0 = ty * TILE
  g.translate(-x0, -y0)
  // la roca/casco entre salas: casi negro
  g.fillStyle = '#080c16'
  g.fillRect(x0, y0, TILE, TILE)
  const i0 = Math.max(0, Math.floor(x0 / CS) - 1), i1 = Math.min(GW - 1, Math.floor((x0 + TILE) / CS) + 1)
  const j0 = Math.max(0, Math.floor(y0 / CS) - 1), j1 = Math.min(GH - 1, Math.floor((y0 + TILE) / CS) + 1)
  // suelo de pasillos y puertas, y luego el de cada sala
  g.fillStyle = '#3b4658'
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!wallAt(i, j) && !roomAt(i, j)) g.fillRect(i * CS, j * CS, CS, CS)
  for (const r of [...ROOMS].reverse()) {
    const p = px(r)
    if (p.x1 < x0 || p.x0 > x0 + TILE || p.y1 < y0 || p.y0 > y0 + TILE) continue
    floorOf(g, r)
  }
  // las casillas de pared dentro de las salas (columnas, marcos) se repintan oscuras
  g.fillStyle = '#080c16'
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (wallAt(i, j)) g.fillRect(i * CS, j * CS, CS, CS)
  // restos por el suelo
  const Rn = rng(77)
  for (let n = 0; n < 260; n++) {
    const x = Rn() * W, y = Rn() * H, k = Rn()
    if (x < x0 - 60 || x > x0 + TILE + 60 || y < y0 - 60 || y > y0 + TILE + 60 || !walk(x, y, 20)) continue
    if (k < 0.4) {
      const gr = g.createRadialGradient(x, y, 2, x, y, 26)
      gr.addColorStop(0, 'rgba(15,23,42,0.5)'); gr.addColorStop(1, 'rgba(15,23,42,0)')
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, 26, 0, Math.PI * 2); g.fill()
    } else if (k < 0.65) {
      g.strokeStyle = k < 0.52 ? '#991b1b' : '#1e40af'; g.lineWidth = 3
      g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 30, y - 20, x + 10, y + 36, x + 46, y + 18); g.stroke()
    } else {
      g.fillStyle = '#94a3b8'
      for (let q = 0; q < 4; q++) g.fillRect(x + Rn() * 20, y + Rn() * 20, 3, 3)
    }
  }
  // paredes: líneas finas y claras en cada borde entre suelo y pared, con su sombra
  const T = 5
  const edges = []
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
    if (wallAt(i, j)) continue
    const X = i * CS, Y = j * CS
    if (wallAt(i, j - 1)) edges.push([X, Y - T, CS, T * 2, 0, 1])
    if (wallAt(i, j + 1)) edges.push([X, Y + CS - T, CS, T * 2, 0, -1])
    if (wallAt(i - 1, j)) edges.push([X - T, Y, T * 2, CS, 1, 0])
    if (wallAt(i + 1, j)) edges.push([X + CS - T, Y, T * 2, CS, -1, 0])
  }
  // esquinas: donde se juntan suelo y pared alrededor de un vértice
  const corners = []
  for (let j = j0; j <= j1 + 1; j++) for (let i = i0; i <= i1 + 1; i++) {
    const n = wallAt(i - 1, j - 1) + wallAt(i, j - 1) + wallAt(i - 1, j) + wallAt(i, j)
    if (n > 0 && n < 4) corners.push([i * CS - T, j * CS - T, T * 2, T * 2])
  }
  g.fillStyle = 'rgba(0,0,0,0.35)'
  for (const [x, y, w, h, dx, dy] of edges) if (dy > 0 || dx > 0) g.fillRect(x + dx * T * 2, y + dy * T * 2, w, h)
  g.fillStyle = '#c3cedb'
  for (const [x, y, w, h] of edges) g.fillRect(x, y, w, h)
  for (const [x, y, w, h] of corners) g.fillRect(x, y, w, h)
  for (const b of BLOCKS) block(g, b)
  // nombres de las salas pintados en el suelo
  g.font = '700 18px "Chakra Petch", system-ui'; g.textAlign = 'center'
  g.fillStyle = 'rgba(226,232,240,0.22)'
  for (const r of ROOMS) {
    const p = px(r)
    g.fillText(r.name.toUpperCase(), (p.x0 + p.x1) / 2, p.y1 - 18)
  }
  // puerta de salida (abajo del vestíbulo)
  const d = cv.door
  g.fillStyle = '#1e293b'; g.fillRect(d.x - 60, d.y - 6, 120, 16)
  for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#111827' : '#facc15'; g.fillRect(d.x - 60 + i * 10, d.y - 12, 10, 6) }
  return c
}

// Taquillas (abiertas si ya las vaciaste), terminales, lámparas y la consola de control
export function drawStationLive(g, cv, t, read, on, loot = [], search = null) {
  cv.lockers.forEach((l, i) => {
    const open = loot.includes(`station-L${i}`)
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(l.x + 3, l.y + 4, l.w, l.h)
    g.fillStyle = '#56657a'; g.fillRect(l.x, l.y, l.w, l.h)
    g.strokeStyle = '#0f172a'; g.lineWidth = 2; g.strokeRect(l.x, l.y, l.w, l.h)
    g.beginPath(); g.moveTo(l.x + l.w / 2, l.y); g.lineTo(l.x + l.w / 2, l.y + l.h); g.stroke()
    if (open) {
      // una puerta abierta y el hueco vacío
      g.fillStyle = '#111827'; g.fillRect(l.x + 3, l.y + 3, l.w / 2 - 5, l.h - 6)
      g.fillStyle = '#7b8aa0'; g.fillRect(l.x - 2, l.y + l.h - 2, l.w / 2, 7)
    } else {
      g.fillStyle = '#1e293b'
      for (const dx of [6, l.w / 2 + 4]) for (let k = 0; k < 3; k++) g.fillRect(l.x + dx, l.y + 6 + k * 4, l.w / 2 - 10, 2)
      g.fillStyle = '#facc15'; g.fillRect(l.x + l.w / 2 - 5, l.y + l.h - 10, 3, 5); g.fillRect(l.x + l.w / 2 + 2, l.y + l.h - 10, 3, 5)
    }
    if (search && search.i === i) {
      const k = Math.min(1, search.t / search.dur)
      g.fillStyle = 'rgba(2,6,23,0.85)'; g.fillRect(l.x - 8, l.y + l.h + 10, l.w + 16, 9)
      g.fillStyle = '#facc15'; g.fillRect(l.x - 6, l.y + l.h + 12, (l.w + 12) * k, 5)
    }
  })
  for (const tm of cv.terminals) {
    const fresh = !read.includes(tm.note)
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(tm.x - 20, tm.y - 12, 46, 32)
    g.fillStyle = '#1e293b'; g.fillRect(tm.x - 22, tm.y - 16, 44, 32)
    g.strokeStyle = '#0f172a'; g.lineWidth = 2; g.strokeRect(tm.x - 22, tm.y - 16, 44, 32)
    const glow = fresh ? 0.6 + Math.sin(t * 4 + tm.x) * 0.3 : 0.25
    g.fillStyle = `rgba(74,222,128,${glow})`
    g.fillRect(tm.x - 16, tm.y - 11, 32, 18)
    if (fresh) { g.fillStyle = '#052e16'; g.fillRect(tm.x - 12, tm.y - 7, 18, 2); g.fillRect(tm.x - 12, tm.y - 2, 12, 2) }
  }
  for (const l of cv.lamps) {
    const lit = lampLevel(l, t) > 0.3
    g.fillStyle = '#1e293b'; g.beginPath(); g.arc(l.x, l.y, 9, 0, Math.PI * 2); g.fill()
    g.fillStyle = lit ? '#fde68a' : '#57534e'; g.beginPath(); g.arc(l.x, l.y, 5, 0, Math.PI * 2); g.fill()
  }
  const k = cv.control
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(k.x - 116, k.y - 26, 240, 64)
  g.fillStyle = '#334155'; g.fillRect(k.x - 120, k.y - 30, 240, 60)
  g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.strokeRect(k.x - 120, k.y - 30, 240, 60)
  for (let i = 0; i < 4; i++) {
    g.fillStyle = on ? ['#38bdf8', '#4ade80', '#38bdf8', '#facc15'][i] : '#0f172a'
    g.fillRect(k.x - 108 + i * 55, k.y - 22, 46, 24)
  }
  for (let i = 0; i < 13; i++) {
    const lit = on ? Math.sin(t * 5 + i) > 0 : i === 5 && Math.sin(t * 8) > 0
    g.fillStyle = lit ? (on ? '#4ade80' : '#ef4444') : '#1e293b'
    g.fillRect(k.x - 108 + i * 17, k.y + 10, 10, 8)
  }
  for (const b of cv.blocks) if (b.kind === 'rack') for (let j = 0; j < 12; j++) {
    const lit = Math.sin(t * (on ? 6 : 2) + j * 1.7 + b.x) > (on ? 0 : 0.85)
    g.fillStyle = lit ? (on ? '#38bdf8' : '#f87171') : 'rgba(0,0,0,0)'
    g.fillRect(b.x + b.w - 12, b.y + 14 + j * 18, 5, 4)
  }
}

// Cuánto luce una lámpara ahora (0..1): las rotas parpadean a trompicones
export function lampLevel(l, t) {
  if (!l.broken) return 0.92 + Math.sin(t * 3 + l.x) * 0.05
  const v = Math.sin(t * 13 + l.x) + Math.sin(t * 5.3 + l.y)
  return v > 0.6 ? 0.9 : v > -0.2 ? 0.35 : 0.05
}

// Luz cálida de las lámparas: abre huecos en la oscuridad (d) y deja un brillo naranja encima (g)
export function lampHoles(d, cv, t, ox, oy, Wd, Hd) {
  for (const l of cv.lamps) {
    const x = l.x + ox, y = l.y + oy, R = 220
    if (x < -R || y < -R || x > Wd + R || y > Hd + R) continue
    const a = lampLevel(l, t)
    const gr = d.createRadialGradient(x, y, 10, x, y, R)
    gr.addColorStop(0, `rgba(0,0,0,${0.8 * a})`); gr.addColorStop(1, 'rgba(0,0,0,0)')
    d.fillStyle = gr; d.beginPath(); d.arc(x, y, R, 0, Math.PI * 2); d.fill()
  }
}
export function lampGlow(g, cv, t, ox, oy, Wd, Hd) {
  for (const l of cv.lamps) {
    const x = l.x + ox, y = l.y + oy, R = 170
    if (x < -R || y < -R || x > Wd + R || y > Hd + R) continue
    const a = lampLevel(l, t)
    const gr = g.createRadialGradient(x, y, 0, x, y, R)
    gr.addColorStop(0, `rgba(251,146,60,${0.42 * a})`); gr.addColorStop(0.35, `rgba(251,146,60,${0.16 * a})`); gr.addColorStop(1, 'rgba(251,146,60,0)')
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, Math.PI * 2); g.fill()
  }
}

// Puerta de salida de la estación: automática, como las de la base (se abre al acercarte y, si
// sigues andando hacia ella, sales). Delante, flechas en el suelo y dos luces verdes.
let doorK = 0, doorT = null
export function drawStationDoor(g, x, y, t, near) {
  const dt = doorT === null ? 0 : Math.min(0.1, Math.max(0, t - doorT))
  doorT = t
  doorK = near ? Math.min(1, doorK + dt * 6) : Math.max(0, doorK - dt * 3)
  const e = doorK * doorK * (3 - 2 * doorK)
  g.save()
  // flechas que bajan hacia la puerta
  for (let k = 0; k < 3; k++) {
    const yy = y - 92 + k * 22
    const a = 0.25 + 0.55 * Math.max(0, Math.sin(t * 4 - k * 0.9))
    g.strokeStyle = `rgba(74,222,128,${a})`; g.lineWidth = 5; g.lineCap = 'round'; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(x - 16, yy - 7); g.lineTo(x, yy + 5); g.lineTo(x + 16, yy - 7); g.stroke()
  }
  g.lineCap = 'butt'; g.lineJoin = 'miter'
  // marco y luces
  g.fillStyle = '#334155'; g.fillRect(x - 60, y - 18, 10, 36); g.fillRect(x + 50, y - 18, 10, 36)
  const on = 0.6 + 0.4 * Math.sin(t * 3)
  for (const sx of [-55, 55]) {
    g.fillStyle = `rgba(74,222,128,${on})`; g.shadowColor = '#4ade80'; g.shadowBlur = 10
    g.beginPath(); g.arc(x + sx, y - 24, 4, 0, Math.PI * 2); g.fill()
  }
  g.shadowBlur = 0
  slidingDoor(g, x, y, 'h', e)
  // cartel
  g.font = '700 13px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
  g.fillStyle = 'rgba(15,23,42,0.85)'; g.fillRect(x - 34, y - 128, 68, 20)
  g.fillStyle = '#86efac'; g.fillText('SALIDA', x, y - 113)
  g.restore()
}
