// Cuevas ocultas: su boca está dibujada en el suelo bajo el polvo y aparece al barrer.
// Por dentro son largas: túneles estrechos y anchos, salas, ramales con cofres, enemigos
// y al fondo una arena grande con el jefe de la cueva. Cada cueva sale siempre igual.

import { BIG, START_ZONE, ZONES, zoneDist } from './map'

// zone = mini-zona; fx, fy = posición de la boca dentro de ella (0..1); boss = jefe (bosses.js)
// Estas son las del mapa clásico (partidas guardadas antes de que el mapa fuera aleatorio).
const CLASSIC = [
  { zone: 18, fx: 0.35, fy: 0.55, seed: 11, boss: 0 },
  { zone: 56, fx: 0.7, fy: 0.3, seed: 27, boss: 1 },
  { zone: 170, fx: 0.25, fy: 0.7, seed: 43, boss: 2 },
  { zone: 206, fx: 0.6, fy: 0.45, seed: 59, boss: 3 },
]
// Las cuevas de la partida actual (se cambian en su sitio con placeCaves)
export const CAVES = CLASSIC.map((c) => ({ ...c }))

// Estructuras en las que se entra (además de la base y las cuevas): la estación abandonada.
// zone + fx, fy como las cuevas. Se colocan junto con las cuevas en placeCaves.
const CLASSIC_SITES = { station: { zone: 128, fx: 0.5, fy: 0.45 } }
export const SITES = { station: { ...CLASSIC_SITES.station } }

function placeSites(R, caves) {
  const used = [...caves]
  const k = BIG / 5 // en el mapa grande todo se reparte más lejos
  for (const [id, [lo, hi]] of [['station', [Math.round(4 * k), Math.round(7 * k)]]]) {
    let z = CLASSIC_SITES[id].zone
    for (let k = 0; k < 4000; k++) {
      const c = Math.floor(R() * ZONES)
      const d = zoneDist(c, START_ZONE)
      if (d < lo || d > hi || used.some((u) => zoneDist(u, c) < 2)) continue
      z = c
      break
    }
    used.push(z)
    Object.assign(SITES[id], { zone: z, fx: 0.35 + R() * 0.3, fy: 0.35 + R() * 0.3 })
  }
}

// Reparte las cuevas según la semilla de la partida: cada partida nueva las tiene en otro sitio.
// Ni muy cerca ni muy lejos de la base, separadas entre sí; el jefe más fácil, en la más cercana.
// seed = 0 → mapa clásico.
export function placeCaves(seed) {
  if (!seed) {
    CLASSIC.forEach((c, i) => Object.assign(CAVES[i], c))
    for (const k in SITES) Object.assign(SITES[k], CLASSIC_SITES[k])
    return
  }
  const R = rng(seed * 31 + 7)
  const picked = []
  const k = BIG / 5 // en el mapa grande las cuevas quedan más lejos y más separadas
  for (let tries = 0; picked.length < CLASSIC.length && tries < 5000; tries++) {
    const z = Math.floor(R() * ZONES)
    const d = zoneDist(z, START_ZONE)
    const minGap = Math.round((tries < 3000 ? 5 : 3) * k) // si no hay sitio, se acercan un poco
    if (d < Math.round(5 * k) || d > Math.round(10 * k) || picked.some((p) => zoneDist(p, z) < minGap)) continue
    picked.push(z)
  }
  picked.sort((a, b) => zoneDist(a, START_ZONE) - zoneDist(b, START_ZONE))
  picked.forEach((z, i) => Object.assign(CAVES[i], {
    zone: z, fx: 0.25 + R() * 0.5, fy: 0.25 + R() * 0.5, seed: 1 + Math.floor(R() * 1e6), boss: i,
  }))
  placeSites(rng(seed * 17 + 3), picked)
}
export const MOUTH_R = 46
export const ARENA_R = 520
const BODY = 16 // radio para chocar con las paredes
const BOX = 4600 // la cueva cabe en un cuadrado de este tamaño (sin contar la arena)
export const TILE = 1024 // la cueva se dibuja en trozos de este tamaño

// Generador pseudoaleatorio con semilla (la misma cueva siempre sale igual)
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

// Camina desde p con ángulo a, sin salirse del cuadrado (rebota en sus bordes)
function step(R, p, a, len) {
  let x = p.x + Math.cos(a) * len, y = p.y + Math.sin(a) * len
  if (x < 0 || x > BOX) { a = Math.PI - a; x = p.x + Math.cos(a) * len }
  if (y < 0 || y > BOX) { a = -a; y = p.y + Math.sin(a) * len }
  return [{ x: Math.max(0, Math.min(BOX, x)), y: Math.max(0, Math.min(BOX, y)) }, a]
}

// Plano de la cueva: segmentos (túneles con ancho w), salas (círculos), entrada, arena,
// cofres, sitios de enemigos y adornos (para dibujarla por trozos)
export function generateCave(seed) {
  const R = rng(seed)
  const segs = [], rooms = [], chests = [], spawns = []
  const nodes = [{ x: BOX / 2, y: BOX / 2 }]
  let a = R() * Math.PI * 2
  // camino principal (largo)
  for (let i = 1; i <= 22; i++) {
    a += (R() - 0.5) * 1.3
    const len = 260 + R() * 200
    let q
    ;[q, a] = step(R, nodes[i - 1], a, len)
    nodes.push(q)
    const narrow = i % 2 === 1 && R() < 0.7
    segs.push({ ax: nodes[i - 1].x, ay: nodes[i - 1].y, bx: q.x, by: q.y, w: narrow ? 62 + R() * 16 : 90 + R() * 50 })
    if (i % 3 === 0) {
      const room = { x: q.x, y: q.y, r: 130 + R() * 110 }
      rooms.push(room)
      // enemigos en las salas: saltarines, brutos y algún escupidor (misma tirada que antes: la cueva no cambia)
      const n = 2 + Math.floor(R() * 3)
      const kind = (r) => (r < 0.45 ? 'runner' : r < 0.6 ? 'spitter' : 'brute')
      for (let k = 0; k < n; k++) spawns.push({ x: q.x + (R() - 0.5) * room.r, y: q.y + (R() - 0.5) * room.r, type: kind(R()) })
      if (R() < 0.4) chests.push({ x: q.x + (R() - 0.5) * room.r * 0.8, y: q.y + (R() - 0.5) * room.r * 0.8 })
    } else if (R() < 0.5) spawns.push({ x: q.x, y: q.y, type: 'runner' })
  }
  const start = nodes[0]
  rooms.push({ x: start.x, y: start.y, r: 120 }) // sala de entrada
  // ramales sin salida con cofres (y a veces un titán custodiándolos)
  for (const k of [2, 5, 8, 11, 14, 17, 19]) {
    let b = a + (R() < 0.5 ? 1 : -1) * (1 + R())
    let p = nodes[k]
    for (let j = 0; j < 3; j++) {
      b += (R() - 0.5) * 1.2
      let q
      ;[q, b] = step(R, p, b, 170 + R() * 150)
      segs.push({ ax: p.x, ay: p.y, bx: q.x, by: q.y, w: 58 + R() * 30 })
      p = q
    }
    rooms.push({ x: p.x, y: p.y, r: 85 + R() * 40 })
    chests.push({ x: p.x, y: p.y })
    if (R() < 0.45) spawns.push({ x: p.x + 40, y: p.y + 40, type: 'titan' })
  }
  // arena del jefe al final, más allá del último nodo
  const last = nodes[nodes.length - 1]
  const ax = last.x + Math.cos(a) * (ARENA_R + 120), ay = last.y + Math.sin(a) * (ARENA_R + 120)
  segs.push({ ax: last.x, ay: last.y, bx: ax, by: ay, w: 95 })
  const arena = { x: ax, y: ay, r: ARENA_R }
  rooms.push(arena)

  // desplaza todo para que empiece en (pad, pad)
  const pad = 320
  const xs = [...segs.flatMap((s) => [s.ax, s.bx]), ...rooms.map((r) => r.x - r.r), ...rooms.map((r) => r.x + r.r)]
  const ys = [...segs.flatMap((s) => [s.ay, s.by]), ...rooms.map((r) => r.y - r.r), ...rooms.map((r) => r.y + r.r)]
  const ox = pad - Math.min(...xs), oy = pad - Math.min(...ys)
  const move = (o) => { o.x += ox; o.y += oy }
  for (const s of segs) { s.ax += ox; s.bx += ox; s.ay += oy; s.by += oy }
  rooms.forEach(move); chests.forEach(move); spawns.forEach(move)
  const cv = {
    segs, rooms, chests, arena,
    w: Math.ceil(Math.max(...xs) + ox + pad),
    h: Math.ceil(Math.max(...ys) + oy + pad),
  }
  // La entrada va en el punto del camino principal más lejos andando del jefe: el camino a
  // veces se cruza consigo mismo y el jefe quedaba a dos pasos de la entrada.
  const walkFrom = walkDist(cv, arena.x, arena.y)
  let entry = { x: start.x + ox, y: start.y + oy }, best = walkFrom(entry.x, entry.y)
  for (const nd of nodes) {
    const d = walkFrom(nd.x + ox, nd.y + oy)
    if (d > best) { best = d; entry = { x: nd.x + ox, y: nd.y + oy } }
  }
  if (entry.x !== start.x + ox || entry.y !== start.y + oy) rooms.push({ x: entry.x, y: entry.y, r: 120 }) // sala de entrada
  cv.start = entry
  cv.spawns = spawns.filter((sp) => Math.hypot(sp.x - entry.x, sp.y - entry.y) > 500 && Math.hypot(sp.x - arena.x, sp.y - arena.y) > ARENA_R + 60)
  // los cofres y enemigos tienen que estar en el suelo
  cv.chests = cv.chests.filter((c) => caveWalk(cv, c.x, c.y))
  cv.spawns = cv.spawns.filter((c) => caveWalk(cv, c.x, c.y))
  cv.deco = decorate(cv, R)
  return cv
}

// Distancia andando (en pasos de 24 px) desde (x0, y0) a cualquier punto de la cueva
function walkDist(cv, x0, y0) {
  const G = 24, W = Math.ceil(cv.w / G), H = Math.ceil(cv.h / G)
  const D = new Int32Array(W * H).fill(-1)
  const cell = (x, y) => Math.max(0, Math.min(H - 1, Math.round(y / G))) * W + Math.max(0, Math.min(W - 1, Math.round(x / G)))
  const q = [cell(x0, y0)]
  D[q[0]] = 0
  for (let h = 0; h < q.length; h++) {
    const k = q[h], x = k % W, y = (k / W) | 0
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, ny = y + dy
      if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue
      const n = ny * W + nx
      if (D[n] >= 0 || !onGround(cv, nx * G, ny * G)) continue
      D[n] = D[k] + 1
      q.push(n)
    }
  }
  return (x, y) => D[cell(x, y)]
}

function distSeg(px, py, s) {
  const dx = s.bx - s.ax, dy = s.by - s.ay
  const t = Math.max(0, Math.min(1, ((px - s.ax) * dx + (py - s.ay) * dy) / (dx * dx + dy * dy || 1)))
  return Math.hypot(px - (s.ax + dx * t), py - (s.ay + dy * t))
}

// ¿Está (x, y) en el suelo de la cueva (en algún túnel o sala)?
const onGround = (cv, x, y) => cv.segs.some((s) => distSeg(x, y, s) < s.w) || cv.rooms.some((r) => Math.hypot(x - r.x, y - r.y) < r.r)
const RING = Array.from({ length: 8 }, (_, i) => [Math.cos((i / 8) * Math.PI * 2), Math.sin((i / 8) * Math.PI * 2)])

// ¿Cabe un cuerpo de radio `body` en (x, y) dentro de la cueva?
// Se mira que el centro y 8 puntos alrededor estén en el suelo, sea del túnel o sala que sea:
// antes se miraba cada túnel por separado y donde se juntaban dos quedaban muros invisibles.
export function caveWalk(cv, x, y, body = BODY) {
  if (cv.walk) return cv.walk(x, y, body) // la estación abandonada tiene su propio plano
  if (!onGround(cv, x, y)) return false
  if (body <= 0) return true
  return RING.every(([c, s]) => onGround(cv, x + c * body, y + s * body))
}

// Adornos repartidos por la cueva (posiciones fijas para poder dibujarla por trozos)
function decorate(cv, R) {
  const onFloor = (margin = 4) => {
    for (let k = 0; k < 30; k++) {
      const s = cv.segs[Math.floor(R() * cv.segs.length)]
      const t = R()
      const x = s.ax + (s.bx - s.ax) * t + (R() - 0.5) * s.w, y = s.ay + (s.by - s.ay) * t + (R() - 0.5) * s.w
      if (caveWalk(cv, x, y, margin)) return [x, y]
    }
    const r = cv.rooms[Math.floor(R() * cv.rooms.length)]
    return [r.x + (R() - 0.5) * r.r, r.y + (R() - 0.5) * r.r]
  }
  const d = { facets: [], walls: [], cracks: [], pebbles: [], puddles: [], stal: [], crystals: [], rails: [], beams: [], carts: [], bones: [], picks: [] }
  // facetas de la roca maciza
  for (let i = 0; i < (cv.w * cv.h) / 26000; i++) d.facets.push([R() * cv.w, R() * cv.h, 30 + R() * 70, R() * Math.PI, R()])
  // bloques de pared a lo largo de los bordes (paredes dentadas)
  const wallAt = (x, y, nx, ny) => d.walls.push([x + nx * 4, y + ny * 4, 12 + R() * 16, Math.atan2(ny, nx), R()])
  for (const s of cv.segs) {
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1
    const nx = -(s.by - s.ay) / len, ny = (s.bx - s.ax) / len
    for (let t = 0; t <= len; t += 22) for (const side of [-1, 1]) {
      const x = s.ax + ((s.bx - s.ax) * t) / len + nx * side * s.w, y = s.ay + ((s.by - s.ay) * t) / len + ny * side * s.w
      if (!caveWalk(cv, x + nx * side * 10, y + ny * side * 10, 0)) wallAt(x, y, nx * side, ny * side)
    }
  }
  for (const r of cv.rooms) {
    const n = Math.ceil((2 * Math.PI * r.r) / 24)
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2, nx = Math.cos(a), ny = Math.sin(a)
      const x = r.x + nx * r.r, y = r.y + ny * r.r
      if (!caveWalk(cv, x + nx * 10, y + ny * 10, 0)) wallAt(x, y, nx, ny)
    }
  }
  // grietas del suelo
  for (let i = 0; i < 120; i++) {
    const [x, y] = onFloor()
    let a = R() * Math.PI * 2
    const pts = [[x, y]]
    for (let k = 0; k < 4 + R() * 5; k++) { a += (R() - 0.5) * 1.2; const [px, py] = pts[pts.length - 1]; pts.push([px + Math.cos(a) * 16, py + Math.sin(a) * 16]) }
    d.cracks.push(pts)
  }
  for (let i = 0; i < 600; i++) { const [x, y] = onFloor(); d.pebbles.push([x, y, 2 + R() * 6, R() * 6, R()]) }
  for (let i = 0; i < 30; i++) { const [x, y] = onFloor(20); d.puddles.push([x, y, 26 + R() * 30, R()]) }
  for (let i = 0; i < 160; i++) { const [x, y] = onFloor(10); d.stal.push([x, y, 8 + R() * 12, R()]) }
  for (const r of cv.rooms) for (let i = 0; i < (r === cv.arena ? 12 : 3); i++) {
    const a = R() * Math.PI * 2, dd = r.r * (0.55 + R() * 0.35)
    d.crystals.push([r.x + Math.cos(a) * dd, r.y + Math.sin(a) * dd, R(), R() < 0.5 ? '#22d3ee' : '#a78bfa'])
  }
  // restos de minería en el camino principal: raíles, vigas en los estrechamientos, vagonetas, picos y huesos
  cv.segs.slice(0, 23).forEach((s, k) => {
    if (k % 4 === 1) d.rails.push(s)
    if (s.w < 80) for (const t of [0.3, 0.75]) {
      // solo si los dos extremos de la viga quedan en la roca (no dentro de una sala)
      const len = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1
      const nx = -(s.by - s.ay) / len, ny = (s.bx - s.ax) / len
      const x = s.ax + (s.bx - s.ax) * t, y = s.ay + (s.by - s.ay) * t
      if (!caveWalk(cv, x + nx * (s.w + 6), y + ny * (s.w + 6), 0) && !caveWalk(cv, x - nx * (s.w + 6), y - ny * (s.w + 6), 0)) d.beams.push([s, t])
    }
  })
  for (let i = 0; i < 4; i++) { const [x, y] = onFloor(24); d.carts.push([x, y, R() * 6]) }
  for (let i = 0; i < 10; i++) { const [x, y] = onFloor(12); d.bones.push([x, y, R() * 6, R()]) }
  for (let i = 0; i < 5; i++) { const [x, y] = onFloor(12); d.picks.push([x, y, R() * 6]) }
  return d
}

const shade = ([r, g, b], k) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
// polígono irregular con semilla v (0..1)
const chunk = (x, y, r, n, v, rot = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = rot + (i / n) * Math.PI * 2
    const k = 0.7 + 0.45 * Math.abs(Math.sin(v * 91 + i * 2.3))
    return [x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]
  })

// Dibuja el trozo (tx, ty) de la cueva en un lienzo TILE×TILE
export function renderCaveTile(cv, P, tx, ty) {
  const c = document.createElement('canvas')
  c.width = TILE
  c.height = TILE
  const g = c.getContext('2d')
  const x0 = tx * TILE, y0 = ty * TILE
  const near = (x, y, m) => x > x0 - m && x < x0 + TILE + m && y > y0 - m && y < y0 + TILE + m
  g.translate(-x0, -y0)
  const base = P.floorRgb
  const col = P.ice
    ? { // cueva de hielo: paredes de hielo azul oscuro y suelo de escarcha
      rock: '#1e3a5f', rockLit: '#2b5a8a', rockDark: '#142a46', edge: '#0b1a2e',
      ground: '#a5c8e4', groundLit: '#c3def2', groundDark: '#87aed0', crack: '#e0f2fe',
    }
    : P.fungi ? { // gruta de raíces: paredes de raíces moradas y suelo de musgo con micelio que brilla
      rock: '#2e1065', rockLit: '#4c1d95', rockDark: '#1e0b45', edge: '#0f0520',
      ground: '#3b3b5c', groundLit: '#4a4a72', groundDark: '#2c2c48', crack: '#a3e635',
    }
    : {
      rock: shade(base, 0.3), rockLit: shade(base, 0.34), rockDark: shade(base, 0.25), edge: shade(base, 0.13),
      ground: shade(base, 0.6), groundLit: shade(base, 0.66), groundDark: shade(base, 0.5), crack: shade(base, 0.38),
    }
  // Las rayas en diagonal se colocan con coordenadas del mundo, no del trozo: así siguen de un trozo
  // al de al lado sin que se vea el corte. start(c, paso) = primer k para la familia x + c·y = cte
  const start = (c, step) => -(((x0 + c * y0) % step) + step) % step - step * Math.ceil(TILE / step)
  // roca maciza: fondo con estratos en diagonal y facetas
  g.fillStyle = col.rock
  g.fillRect(x0, y0, TILE, TILE)
  g.strokeStyle = col.rockDark; g.lineWidth = 2
  for (let k = start(0.6, 70); k < TILE * 2; k += 70) { g.beginPath(); g.moveTo(x0 + k, y0); g.lineTo(x0 + k - TILE * 0.6, y0 + TILE); g.stroke() }
  for (const [x, y, r, rot, v] of cv.deco.facets) if (near(x, y, r)) {
    const pts = chunk(x, y, r, 5, v, rot)
    g.fillStyle = v < 0.5 ? col.rockLit : col.rockDark; poly(g, pts); g.fill()
    // cueva de hielo: cristales que brillan en la pared
    // gruta de raíces: setas que brillan en la pared
    if (P.fungi && v < 0.4) {
      g.fillStyle = v < 0.2 ? 'rgba(217,249,157,0.7)' : 'rgba(240,171,252,0.65)'
      for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(x + (k - 1) * r * 0.3, y - r * 0.2 + (k % 2) * r * 0.25, r * (0.12 + k * 0.03), 0, Math.PI * 2); g.fill() }
    }
    if (P.ice && v < 0.45) {
      g.fillStyle = 'rgba(125,211,252,0.55)'
      poly(g, [[x, y - r * 0.9], [x + r * 0.25, y], [x, y + r * 0.3], [x - r * 0.25, y]]); g.fill()
      g.strokeStyle = 'rgba(224,242,254,0.8)'; g.lineWidth = 1.2; g.stroke()
    }
  }
  // suelo de túneles y salas (con un contorno oscuro debajo)
  const shape = (ctx, extra, color) => {
    ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round'
    for (const s of cv.segs) { ctx.lineWidth = (s.w + extra) * 2; ctx.beginPath(); ctx.moveTo(s.ax, s.ay); ctx.lineTo(s.bx, s.by); ctx.stroke() }
    for (const r of cv.rooms) if (near(r.x, r.y, r.r + extra)) { ctx.beginPath(); ctx.arc(r.x, r.y, r.r + extra, 0, Math.PI * 2); ctx.fill() }
  }
  shape(g, 10, col.edge)
  // el suelo va en una capa aparte para que sus losas no pinten la roca
  const fl = document.createElement('canvas')
  fl.width = TILE
  fl.height = TILE
  const f = fl.getContext('2d')
  f.translate(-x0, -y0)
  shape(f, 0, col.ground)
  f.globalCompositeOperation = 'source-atop'
  f.fillStyle = col.groundLit
  for (let k = start(0.4, 150); k < TILE * 2; k += 150) { poly(f, [[x0 + k, y0], [x0 + k + 60, y0], [x0 + k - TILE * 0.4 + 60, y0 + TILE], [x0 + k - TILE * 0.4, y0 + TILE]]); f.fill() }
  f.strokeStyle = col.groundDark; f.lineWidth = 1.5 // juntas de las losas
  for (let k = start(0.4, 75); k < TILE * 2; k += 75) { f.beginPath(); f.moveTo(x0 + k, y0); f.lineTo(x0 + k - TILE * 0.4, y0 + TILE); f.stroke() }
  // juntas casi horizontales: pendiente fija en el mundo (y = x·0,02 + cte), alineadas entre trozos
  const hz = 0.02, k0 = -((((y0 - hz * x0) % 90) + 90) % 90)
  for (let k = k0; k < TILE + 90; k += 90) { f.beginPath(); f.moveTo(x0, y0 + k); f.lineTo(x0 + TILE, y0 + k + hz * TILE); f.stroke() }
  g.drawImage(fl, x0, y0)
  // arena: marcas rituales octogonales y arañazos
  const A = cv.arena
  if (near(A.x, A.y, A.r)) {
    g.strokeStyle = col.groundDark; g.lineWidth = 8
    for (const k of [0.82, 0.45]) { poly(g, chunk(A.x, A.y, A.r * k, 8, 0.5, Math.PI / 8)); g.stroke() }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + Math.PI / 8
      g.beginPath(); g.moveTo(A.x + Math.cos(a) * A.r * 0.45, A.y + Math.sin(a) * A.r * 0.45); g.lineTo(A.x + Math.cos(a) * A.r * 0.82, A.y + Math.sin(a) * A.r * 0.82); g.stroke()
    }
    g.strokeStyle = col.crack; g.lineWidth = 3
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1, cx = A.x + Math.cos(a) * A.r * 0.62, cy = A.y + Math.sin(a) * A.r * 0.62
      for (let k = -1; k <= 1; k++) { g.beginPath(); g.moveTo(cx + k * 9, cy - 22); g.lineTo(cx + k * 9 + 14, cy + 22); g.stroke() }
    }
  }
  // grietas
  g.lineJoin = 'miter'
  for (const pts of cv.deco.cracks) if (near(pts[0][0], pts[0][1], 120)) {
    g.strokeStyle = col.groundLit; g.lineWidth = 2.5; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x + 1.5, y + 1.5) : g.moveTo(x + 1.5, y + 1.5))); g.stroke()
    g.strokeStyle = col.crack; g.lineWidth = 1.6; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke()
  }
  // charcos irregulares (en la cueva de hielo, helados)
  for (const [x, y, r, v] of cv.deco.puddles) if (near(x, y, r)) {
    const pts = chunk(x, y, r, 9, v).map(([px, py]) => [px, y + (py - y) * 0.55])
    g.fillStyle = P.ice ? 'rgba(240,249,255,0.6)' : P.fungi ? 'rgba(45,212,191,0.45)' : 'rgba(56,189,248,0.22)'; poly(g, pts); g.fill() // (gruta: agua fosforescente)


    g.strokeStyle = 'rgba(186,230,253,0.35)'; g.lineWidth = 1.5; g.stroke()
    g.strokeStyle = 'rgba(255,255,255,0.3)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - r * 0.4, y - 3); g.lineTo(x - r * 0.1, y - 5); g.stroke()
  }
  // raíles con traviesas
  for (const s of cv.deco.rails) if (near((s.ax + s.bx) / 2, (s.ay + s.by) / 2, 600)) {
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1
    const ux = (s.bx - s.ax) / len, uy = (s.by - s.ay) / len, nx = -uy, ny = ux
    g.strokeStyle = '#78350f'; g.lineWidth = 6
    for (let t = 10; t < len - 10; t += 26) { const x = s.ax + ux * t, y = s.ay + uy * t; g.beginPath(); g.moveTo(x - nx * 16, y - ny * 16); g.lineTo(x + nx * 16, y + ny * 16); g.stroke() }
    g.strokeStyle = '#94a3b8'; g.lineWidth = 2.5
    for (const k of [-10, 10]) { g.beginPath(); g.moveTo(s.ax + nx * k, s.ay + ny * k); g.lineTo(s.bx + nx * k, s.by + ny * k); g.stroke() }
  }
  // guijarros angulosos
  for (const [x, y, r, rot, v] of cv.deco.pebbles) if (near(x, y, r + 4)) {
    const pts = chunk(x, y, r, 5, v, rot)
    g.fillStyle = 'rgba(0,0,0,0.25)'; poly(g, pts.map(([a, b]) => [a + 2, b + 3])); g.fill()
    g.fillStyle = v < 0.5 ? shade(base, 0.45) : shade(base, 0.52); poly(g, pts); g.fill()
    g.strokeStyle = col.edge; g.lineWidth = 1.2; g.stroke()
  }
  // huesos fósiles
  for (const [x, y, rot, v] of cv.deco.bones) if (near(x, y, 30)) {
    g.save(); g.translate(x, y); g.rotate(rot)
    g.strokeStyle = '#e7e5e4'; g.lineWidth = 4; g.lineCap = 'round'
    if (v < 0.5) { g.beginPath(); g.moveTo(-12, 0); g.lineTo(12, 0); g.stroke(); for (const k of [-12, 12]) { g.beginPath(); g.moveTo(k, -4); g.lineTo(k, 4); g.stroke() } }
    else for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(-8 + k * 6, -9); g.quadraticCurveTo(-4 + k * 6, 0, -8 + k * 6, 9); g.stroke() } // costillas
    g.restore()
  }
  // picos abandonados
  for (const [x, y, rot] of cv.deco.picks) if (near(x, y, 30)) {
    g.save(); g.translate(x, y); g.rotate(rot)
    g.fillStyle = '#92400e'; g.fillRect(-2, -16, 4, 30)
    g.fillStyle = '#9ca3af'; poly(g, [[-16, -16], [0, -21], [16, -16], [0, -13]]); g.fill()
    g.strokeStyle = col.edge; g.lineWidth = 1.2; g.stroke()
    g.restore()
  }
  // vagonetas volcadas
  for (const [x, y, rot] of cv.deco.carts) if (near(x, y, 50)) {
    g.save(); g.translate(x, y); g.rotate(rot)
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(-20, -12, 46, 32)
    g.fillStyle = '#57534e'; poly(g, [[-22, -16], [22, -16], [18, 16], [-18, 16]]); g.fill()
    g.strokeStyle = '#292524'; g.lineWidth = 2; g.stroke()
    g.strokeStyle = '#a8a29e'; g.lineWidth = 2; g.strokeRect(-14, -9, 28, 18)
    g.fillStyle = '#1c1917'; for (const [wx, wy] of [[-16, -19], [12, -19], [-16, 15], [12, 15]]) g.fillRect(wx, wy, 6, 5)
    g.fillStyle = shade(base, 0.45); poly(g, [[22, -10], [40, -4], [44, 8], [24, 12]]); g.fill() // mineral derramado
    g.restore()
  }
  // vigas de madera en los túneles estrechos
  for (const [s, t] of cv.deco.beams) {
    const x = s.ax + (s.bx - s.ax) * t, y = s.ay + (s.by - s.ay) * t
    if (!near(x, y, 80)) continue
    const len = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1
    const nx = -(s.by - s.ay) / len, ny = (s.bx - s.ax) / len
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 12
    g.beginPath(); g.moveTo(x - nx * (s.w + 8) + 3, y - ny * (s.w + 8) + 4); g.lineTo(x + nx * (s.w + 8) + 3, y + ny * (s.w + 8) + 4); g.stroke()
    g.strokeStyle = '#92400e'; g.lineWidth = 10
    g.beginPath(); g.moveTo(x - nx * (s.w + 8), y - ny * (s.w + 8)); g.lineTo(x + nx * (s.w + 8), y + ny * (s.w + 8)); g.stroke()
    g.strokeStyle = '#78350f'; g.lineWidth = 2
    g.beginPath(); g.moveTo(x - nx * (s.w + 6), y - ny * (s.w + 6)); g.lineTo(x + nx * (s.w + 6), y + ny * (s.w + 6)); g.stroke()
    g.fillStyle = '#d6d3d1'; for (const k of [-1, 1]) g.fillRect(x + nx * k * (s.w - 4) - 2, y + ny * k * (s.w - 4) - 2, 4, 4) // clavos
  }
  // estalagmitas facetadas (vistas desde arriba)
  for (const [x, y, r, v] of cv.deco.stal) if (near(x, y, r + 6)) {
    const pts = chunk(x, y, r, 6, v, v * 3)
    g.fillStyle = 'rgba(0,0,0,0.3)'; poly(g, pts.map(([a, b]) => [a + 4, b + 5])); g.fill()
    g.fillStyle = shade(base, 0.42); poly(g, pts); g.fill()
    const tip = [x - r * 0.15, y - r * 0.2]
    pts.forEach(([px, py], i) => {
      const [qx, qy] = pts[(i + 1) % pts.length]
      const lit = (px + qx) / 2 - x + ((py + qy) / 2 - y) < 0
      g.fillStyle = lit ? shade(base, 0.58) : shade(base, 0.34)
      poly(g, [tip, [px, py], [qx, qy]]); g.fill()
    })
    g.strokeStyle = col.edge; g.lineWidth = 1.5; poly(g, pts); g.stroke()
  }
  // cristales que brillan
  for (const [x, y, v, color] of cv.deco.crystals) if (near(x, y, 40)) {
    const glow = g.createRadialGradient(x, y, 2, x, y, 34)
    glow.addColorStop(0, color + '55'); glow.addColorStop(1, color + '00')
    g.fillStyle = glow; g.fillRect(x - 34, y - 34, 68, 68)
    for (let k = 0; k < 4; k++) {
      const a = -Math.PI / 2 + (k - 1.5) * 0.5 + (v - 0.5) * 0.4, h = 14 + ((v * 7 + k * 3) % 1) * 14
      const bx = x + Math.cos(a + Math.PI / 2) * 4 * (k - 1.5), by = y
      poly(g, [[bx - 4, by], [bx + Math.cos(a) * h - 1, by + Math.sin(a) * h], [bx + 4, by]])
      g.fillStyle = color; g.fill()
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; g.stroke()
    }
  }
  // paredes dentadas: bloques de roca que tapan el borde redondeado
  for (const [x, y, r, a, v] of cv.deco.walls) if (near(x, y, r + 4)) {
    const pts = chunk(x, y, r, 5, v, a)
    g.fillStyle = col.rock; poly(g, pts); g.fill()
    g.fillStyle = col.rockLit; poly(g, [[x, y], pts[0], pts[1], pts[2]]); g.fill()
    g.strokeStyle = col.edge; g.lineWidth = 2; poly(g, pts); g.stroke()
  }
  // salida: haz de luz y cartel
  const st = cv.start
  if (near(st.x, st.y, 120)) {
    const sh = g.createRadialGradient(st.x, st.y, 10, st.x, st.y, 110)
    sh.addColorStop(0, 'rgba(254,249,195,0.55)'); sh.addColorStop(1, 'rgba(254,249,195,0)')
    g.fillStyle = sh; g.fillRect(st.x - 110, st.y - 110, 220, 220)
    g.fillStyle = '#facc15'; poly(g, [[st.x - 46, st.y - 76], [st.x + 46, st.y - 76], [st.x + 54, st.y - 64], [st.x + 46, st.y - 52], [st.x - 46, st.y - 52]]); g.fill()
    g.strokeStyle = '#111827'; g.lineWidth = 2; g.stroke()
    g.font = '700 14px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.fillStyle = '#111827'
    g.fillText('SALIDA (E)', st.x, st.y - 59)
  }
  return c
}

// Boca de la cueva en el suelo de la Luna (se dibuja bajo el polvo: aparece al barrer).
// Un agujero de borde irregular con la pared del fondo a la vista, una escalera de mano
// que baja a la oscuridad y rocas facetadas amontonadas en el borde. Cada cueva sale
// distinta (la forma sale de su posición).
export function drawCaveMouth(g, x, y, P) {
  const base = P.floorRgb
  const R = rng(Math.round(x) * 73856093 ^ Math.round(y) * 19349663)
  const M = MOUTH_R
  // contorno del agujero: irregular, algo más ancho que alto
  const n = 13
  const hole = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 + (R() - 0.5) * 0.25
    const k = 0.82 + R() * 0.22
    return [Math.cos(a) * M * 1.08 * k, Math.sin(a) * M * 0.86 * k]
  })
  const scaled = (pts, s, dx = 0, dy = 0) => pts.map(([px, py]) => [px * s + dx, py * s + dy])
  g.save()
  g.translate(x, y)
  // suelo hundido alrededor
  g.fillStyle = shade(base, 0.9)
  poly(g, scaled(hole, 1.42, 2, 3)); g.fill()
  g.strokeStyle = shade(base, 0.72); g.lineWidth = 2; g.stroke()
  // grietas que salen del borde
  g.strokeStyle = shade(base, 0.6); g.lineWidth = 2; g.lineCap = 'round'
  for (let i = 0; i < 4; i++) {
    const p = hole[Math.floor(R() * n)]
    let cx = p[0] * 1.05, cy = p[1] * 1.05
    const ang = Math.atan2(cy, cx)
    g.beginPath(); g.moveTo(cx, cy)
    for (let s = 0; s < 3; s++) {
      const a = ang + (R() - 0.5) * 0.9, l = 9 + R() * 12
      cx += Math.cos(a) * l; cy += Math.sin(a) * l
      g.lineTo(cx, cy)
    }
    g.stroke()
  }
  // agujero: la pared del fondo (arriba) se ve iluminada y el resto es negro
  g.fillStyle = shade(base, 0.5)
  poly(g, hole); g.fill()
  g.save()
  poly(g, hole); g.clip()
  g.fillStyle = shade(base, 0.32)
  poly(g, scaled(hole, 0.96, 0, M * 0.2)); g.fill()
  g.fillStyle = '#07070b'
  poly(g, scaled(hole, 0.9, 0, M * 0.34)); g.fill()
  // escalera de mano apoyada en la pared del fondo, que se pierde en la oscuridad
  const lx = (R() - 0.5) * M * 0.5
  const top = -M * 0.95, bot = M * 0.15
  g.strokeStyle = '#3b2412'; g.lineWidth = 5
  g.beginPath(); g.moveTo(lx - 9, top); g.lineTo(lx - 7, bot); g.moveTo(lx + 9, top); g.lineTo(lx + 7, bot); g.stroke()
  g.strokeStyle = '#a16207'; g.lineWidth = 3
  g.beginPath(); g.moveTo(lx - 9, top); g.lineTo(lx - 7, bot); g.moveTo(lx + 9, top); g.lineTo(lx + 7, bot); g.stroke()
  g.strokeStyle = '#854d0e'; g.lineWidth = 3
  for (let ry = top + 7; ry < bot; ry += 9) { g.beginPath(); g.moveTo(lx - 8, ry); g.lineTo(lx + 8, ry); g.stroke() }
  const fade = g.createLinearGradient(0, -M * 0.55, 0, M * 0.2)
  fade.addColorStop(0, 'rgba(7,7,11,0)'); fade.addColorStop(1, 'rgba(7,7,11,1)')
  g.fillStyle = fade
  g.fillRect(-M * 1.3, -M * 0.55, M * 2.6, M * 1.6)
  g.restore()
  // borde del agujero
  g.strokeStyle = shade(base, 0.3); g.lineWidth = 3; g.lineJoin = 'round'
  poly(g, hole); g.stroke()
  // rocas facetadas amontonadas en el borde: más en un lado que en otro
  const heap = R() * Math.PI * 2
  const rocks = []
  for (let i = 0; i < 9; i++) {
    const a = heap + (R() - 0.5) * (i < 5 ? 2.2 : 6)
    const d = 1.0 + R() * 0.28
    rocks.push({ x: Math.cos(a) * M * 1.08 * d, y: Math.sin(a) * M * 0.86 * d, r: i < 3 ? 10 + R() * 8 : 4 + R() * 6, v: R(), rot: R() * 6 })
  }
  rocks.sort((p, q) => p.y - q.y)
  for (const k of rocks) {
    const pts = chunk(k.x, k.y, k.r, k.r > 9 ? 7 : 5, k.v, k.rot)
    g.fillStyle = 'rgba(0,0,0,0.25)'
    poly(g, pts.map(([px, py]) => [px + k.r * 0.2, py + k.r * 0.3])); g.fill()
    g.fillStyle = shade(base, 0.72)
    poly(g, pts); g.fill()
    g.strokeStyle = shade(base, 0.38); g.lineWidth = 2; g.stroke()
    // cara de arriba, más clara
    g.fillStyle = shade(base, 0.95)
    poly(g, pts.map(([px, py]) => [k.x + (px - k.x) * 0.5 - k.r * 0.15, k.y + (py - k.y) * 0.5 - k.r * 0.2])); g.fill()
  }
  g.restore()
}

// ---------------------------------------------------------------- orden de las cuevas
// Las cuevas se abren de una en una, de la más fácil a la más difícil: primero solo se marca en el
// radar la zona de una (hay que barrer por ahí para encontrar la boca) y, al derrotar a su jefe,
// sale la siguiente. Orden: Reina Larva, Golem de Cristal, Rey Alien y, la última, el Ojo Abisal
// (el jefe difícil). Las que ya estaban descubiertas en partidas de antes siguen abiertas.
export const CAVE_ORDER = [0, 1, 3, 2]
// La cueva que toca buscar ahora (la primera del orden con el jefe vivo), o null si ya están todas
export const activeCave = (s) => CAVE_ORDER.find((i) => !(s.bosses || []).includes(CAVES[i].boss)) ?? null
// ¿Existe ya esta cueva para el jugador? (descubierta, o la que toca buscar)
export const caveOpen = (s, i) => (s.caves || []).includes(i) || activeCave(s) === i
// Zona de búsqueda de una cueva: un círculo (en mini-zonas) que contiene la boca pero no centrado en
// ella, para que haya que buscarla. Devuelve { zone, fx, fy, r } (fx, fy pueden salirse de 0..1)
export function caveArea(i) {
  const c = CAVES[i]
  const h = (k) => { const x = Math.sin(c.seed * 12.9898 + k * 78.233) * 43758.5453; return x - Math.floor(x) }
  const a = h(1) * Math.PI * 2, d = 0.25 + h(2) * 0.4
  return { zone: c.zone, fx: c.fx + Math.cos(a) * d, fy: c.fy + Math.sin(a) * d * 1.6, r: 0.85 }
}
