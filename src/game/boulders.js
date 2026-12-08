// Pedruscos: rocas grandes repartidas por el mapa que no se pueden atravesar.
// Salen siempre igual en cada mini-zona (generadas con la semilla de la partida), así que no hace falta
// guardarlas; cada partida nueva tiene su propia semilla y las rocas salen en otros sitios.
// Algunas llevan minerales: cuanto más raro, más paga. Se pican empujando contra ellas.
import { BASE, MAP_H, MAP_W, START_ZONE, ZH, ZONES, ZW, mod } from './map'
import { CAVES, MOUTH_R, SITES, placeCaves } from './cave'

// Rarezas: chance = % de las rocas grandes que salen de este tipo (suman 100).
// reward = monedas al picarla (× kilos de botín (lootKg) × precio del polvo); hp = segundos picando
export const MINERALS = [
  { id: 'stone', name: 'Roca', rarity: 'Normal', chance: 70, color: null },
  { id: 'iron', name: 'Hierro', rarity: 'Común', chance: 15, color: '#c2410c', light: '#fb923c', reward: 0.4, hp: 1.2 },
  { id: 'quartz', name: 'Cuarzo', rarity: 'Poco común', chance: 8, color: '#d946ef', light: '#f5d0fe', reward: 0.9, hp: 1.8 },
  { id: 'gold', name: 'Oro', rarity: 'Raro', chance: 4.5, color: '#eab308', light: '#fef08a', reward: 2, hp: 2.5 },
  { id: 'emerald', name: 'Esmeralda', rarity: 'Muy raro', chance: 2, color: '#10b981', light: '#a7f3d0', reward: 5, hp: 3.5 },
  { id: 'diamond', name: 'Diamante lunar', rarity: 'Legendario', chance: 0.5, color: '#22d3ee', light: '#ecfeff', reward: 12, hp: 5 },
]
export const mineralById = (id) => MINERALS.find((m) => m.id === id)

function rollMineral(roll) {
  let acc = 0
  for (const m of MINERALS) {
    acc += m.chance
    if (roll * 100 < acc) return m.id
  }
  return 'stone'
}

// Generador con semilla (mulberry32): reparte bien, así los % de rareza se cumplen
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

const cache = new Map()
let worldZones = 0
let worldSeed = 0 // 0 = mapa clásico (partidas antiguas)

// Semilla del mapa de la partida: recoloca cuevas y rocas. Llamarla antes de dibujar nada.
export function setWorldSeed(seed) {
  seed = seed >>> 0
  if (seed === worldSeed && worldZones === ZONES && cache.size) return
  worldSeed = seed
  worldZones = ZONES
  placeCaves(seed)
  cache.clear()
}
// Rocas ya picadas en esta luna ("zona:índice"); el motor la mantiene al día
const gone = new Set()
export function setMined(list) {
  gone.clear()
  for (const id of list) gone.add(id)
}

// Rocas de la mini-zona i, en coordenadas locales: [{ id, x, y, r, pts, tone, big, mineral, gems }]
export function boulders(i) {
  if (cache.has(i)) return cache.get(i)
  const R = rng(worldSeed ? Math.imul(worldSeed ^ 0x9e3779b9, 2654435761) + i * 9973 : i * 9973 + 101)
  const out = []
  const count = 2 + Math.floor(R() * 3) // 2–4 rocas principales por mini-zona
  const avoid = []
  if (i === START_ZONE) avoid.push([ZW / 2, ZH / 2, BASE.r * 3.4]) // base y la puerta de salida
  for (const c of CAVES) if (c.zone === i) avoid.push([c.fx * ZW, c.fy * ZH, MOUTH_R + 70])
  for (const k in SITES) if (SITES[k].zone === i) avoid.push([SITES[k].fx * ZW, SITES[k].fy * ZH, 260]) // estación abandonada
  const free = (x, y, r, gap) =>
    x > r + 10 && y > r + 10 && x < ZW - r - 10 && y < ZH - r - 10 &&
    !avoid.some(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) < ar + r) &&
    !out.some((o) => Math.hypot(x - o.x, y - o.y) < o.r + r + gap)
  const add = (x, y, r, big, mineral = 'stone') => {
    const sides = 7 + Math.floor(R() * 4)
    const pts = Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2 + (R() - 0.5) * 0.4
      return [Math.cos(a) * r * (0.86 + R() * 0.22), Math.sin(a) * r * (0.82 + R() * 0.2)]
    })
    // vetas de mineral: cristales repartidos por la roca
    const gems = mineral === 'stone' ? [] : Array.from({ length: 3 + Math.floor(R() * 3) }, () => {
      const a = R() * Math.PI * 2, d = R() * r * 0.55
      return { x: Math.cos(a) * d, y: Math.sin(a) * d, s: r * (0.13 + R() * 0.1), a: R() * Math.PI }
    })
    out.push({ id: `${i}:${out.length}`, x, y, r, pts, tone: 0.9 + R() * 0.2, big, mineral, gems })
  }
  let main = 0
  for (let tries = 0; main < count && tries < 60; tries++) {
    const big = R() < 0.3
    const r = big ? 60 + R() * 30 : 28 + R() * 26
    const x = r + 20 + R() * (ZW - 2 * r - 40)
    const y = r + 20 + R() * (ZH - 2 * r - 40)
    if (!free(x, y, r, 90)) continue // hueco para pasar entre rocas
    add(x, y, r, big, rollMineral(R()))
    main++
    // a veces, junto a las grandes, una piedra pequeña pegada
    if (big && R() < 0.5) {
      const a = R() * Math.PI * 2, sr = 12 + R() * 10
      const sx = x + Math.cos(a) * (r + sr + 4), sy = y + Math.sin(a) * (r + sr + 4)
      if (free(sx, sy, sr, 2)) add(sx, sy, sr, false)
    }
  }
  cache.set(i, out)
  return out
}

// Las que siguen en pie (sin picar)
export const liveBoulders = (i) => boulders(i).filter((b) => !gone.has(b.id))

// Rocas cerca del punto (x, y) del mundo, con su centro en coordenadas del mundo
// (sin dar la vuelta: se colocan junto al punto aunque estén al otro lado del borde)
function nearby(x, y) {
  const zx = Math.floor(x / ZW), zy = Math.floor(y / ZH)
  const out = []
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const cx = zx + dx, cy = zy + dy
      const i = mod(cy, MAP_H) * MAP_W + mod(cx, MAP_W)
      for (const b of liveBoulders(i)) out.push({ b, wx: cx * ZW + b.x, wy: cy * ZH + b.y })
    }
  return out
}

// Ids de las rocas (sin picar) que tocan el círculo (x, y, r) del mundo (r hasta una mini-zona)
export function bouldersNear(x, y, r) {
  return nearby(x, y).filter((o) => Math.hypot(x - o.wx, y - o.wy) < r + o.b.r).map((o) => o.b.id)
}

// Radio "sólido" de la roca (un poco menor que el dibujo, para que no se note el choque antes de tocarla)
const solid = (b) => b.r * 0.88

// ¿Choca un círculo de radio r en (x, y) con alguna roca?
export function hitsBoulder(x, y, r = 0) {
  for (const { b, wx, wy } of nearby(x, y)) if (Math.hypot(x - wx, y - wy) < solid(b) + r) return true
  return false
}

// Empuja el círculo fuera de las rocas. Devuelve [x, y, roca con la que choca o null]
export function pushOut(x, y, r) {
  let hit = null
  for (const o of nearby(x, y)) {
    const { b, wx, wy } = o
    const dx = x - wx, dy = y - wy
    const d = Math.hypot(dx, dy)
    const min = solid(b) + r
    if (d >= min) continue
    hit = o
    const k = d > 0.001 ? min / d : 1
    x = wx + (d > 0.001 ? dx : min) * k
    y = wy + (d > 0.001 ? dy : 0) * k
  }
  return [x, y, hit]
}

// Mini-zona (para comprobar rocas con coordenadas locales de una mini-zona)
export const localHit = (zone, lx, ly, r = 0) => hitsBoulder((zone % MAP_W) * ZW + lx, Math.floor(zone / MAP_W) * ZH + ly, r)
const shade = ([r, g, b], k) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`

function poly(g, pts, ox, oy, s = 1) {
  g.beginPath()
  pts.forEach(([x, y], k) => (k ? g.lineTo(ox + x * s, oy + y * s) : g.moveTo(ox + x * s, oy + y * s)))
  g.closePath()
}

// Roca facetada vista desde arriba (luz de arriba a la izquierda), con los colores de la luna
export function drawBoulder(g, sx, sy, b, P, t = 0, progress = 0) {
  if (P.ice) return drawIceBoulder(g, sx, sy, b, t, progress)
  if (P.fungi) return drawMushroomBoulder(g, sx, sy, b, t, progress)
  const base = P.floorRgb.map((v, k) => v * 0.55 + P.dust[k] * 0.45)
  // sombra proyectada hacia abajo a la derecha
  g.fillStyle = 'rgba(0,0,0,0.28)'
  poly(g, b.pts, sx + b.r * 0.18, sy + b.r * 0.24, 1.02)
  g.fill()
  // cuerpo
  g.fillStyle = shade(base, 0.72 * b.tone)
  poly(g, b.pts, sx, sy)
  g.fill()
  g.strokeStyle = shade(base, 0.38)
  g.lineWidth = 2.5
  g.stroke()
  // facetas: cada lado forma un triángulo con la cima, más claro si mira a la luz
  const top = [-b.r * 0.18, -b.r * 0.22]
  const n = b.pts.length
  for (let k = 0; k < n; k++) {
    const p = b.pts[k], q = b.pts[(k + 1) % n]
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2
    const light = -(mx + my) / (b.r * 1.5) // hacia arriba-izquierda = más luz
    g.fillStyle = shade(base, b.tone * (0.85 + light * 0.35))
    g.beginPath()
    g.moveTo(sx + top[0], sy + top[1])
    g.lineTo(sx + p[0] * 0.92, sy + p[1] * 0.92)
    g.lineTo(sx + q[0] * 0.92, sy + q[1] * 0.92)
    g.closePath()
    g.fill()
    g.strokeStyle = shade(base, 0.55)
    g.lineWidth = 1
    g.stroke()
  }
  // brillo en la cima y alguna grieta en las grandes
  g.fillStyle = 'rgba(255,255,255,0.25)'
  poly(g, b.pts, sx + top[0] * 1.4, sy + top[1] * 1.4, 0.28)
  g.fill()
  if (b.big && b.mineral === 'stone') {
    g.strokeStyle = shade(base, 0.4)
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(sx + b.r * 0.1, sy - b.r * 0.1)
    g.lineTo(sx + b.r * 0.35, sy + b.r * 0.15)
    g.lineTo(sx + b.r * 0.3, sy + b.r * 0.45)
    g.stroke()
  }
  if (b.mineral !== 'stone') drawGems(g, sx, sy, b, t, progress)
}

// Luna Glacial: bloque de hielo translúcido con facetas, reflejos y un gorro de nieve
function drawIceBoulder(g, sx, sy, b, t, progress) {
  g.fillStyle = 'rgba(15,40,70,0.25)'
  poly(g, b.pts, sx + b.r * 0.18, sy + b.r * 0.24, 1.02)
  g.fill()
  const grad = g.createLinearGradient(sx - b.r, sy - b.r, sx + b.r, sy + b.r)
  grad.addColorStop(0, '#e0f2fe')
  grad.addColorStop(0.5, '#7dd3fc')
  grad.addColorStop(1, '#0369a1')
  g.globalAlpha = 0.92
  g.fillStyle = grad
  poly(g, b.pts, sx, sy)
  g.fill()
  g.globalAlpha = 1
  g.strokeStyle = '#075985'
  g.lineWidth = 2.5
  g.stroke()
  const top = [-b.r * 0.18, -b.r * 0.22]
  const n = b.pts.length
  for (let k = 0; k < n; k++) {
    const p = b.pts[k], q = b.pts[(k + 1) % n]
    const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2
    const light = -(mx + my) / (b.r * 1.5)
    g.fillStyle = light > 0 ? `rgba(240,249,255,${0.15 + light * 0.4})` : `rgba(3,105,161,${0.12 - light * 0.25})`
    g.beginPath()
    g.moveTo(sx + top[0], sy + top[1])
    g.lineTo(sx + p[0] * 0.92, sy + p[1] * 0.92)
    g.lineTo(sx + q[0] * 0.92, sy + q[1] * 0.92)
    g.closePath()
    g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.45)'
    g.lineWidth = 1
    g.stroke()
  }
  // reflejo que brilla de vez en cuando
  const sh = (Math.sin(t * 1.3 + b.r) + 1) / 2
  g.strokeStyle = `rgba(255,255,255,${0.35 + sh * 0.5})`
  g.lineWidth = 3
  g.beginPath(); g.moveTo(sx - b.r * 0.45, sy - b.r * 0.05); g.lineTo(sx - b.r * 0.15, sy - b.r * 0.4); g.stroke()
  // gorro de nieve
  g.fillStyle = '#f8fafc'
  poly(g, b.pts, sx + top[0] * 1.3, sy + top[1] * 1.6, 0.45)
  g.fill()
  if (b.mineral !== 'stone') drawGems(g, sx, sy, b, t, progress)
}

// Luna Fúngica: seta gigante vista desde arriba (sombrero con láminas por debajo, motas que brillan)
// o costra de raíces, según la roca
function drawMushroomBoulder(g, sx, sy, b, t, progress) {
  const h = Math.abs(Math.round(b.x * 7 + b.y * 13)) % 3 // 0, 1: seta · 2: costra de raíces
  g.fillStyle = 'rgba(0,0,0,0.35)'
  poly(g, b.pts, sx + b.r * 0.2, sy + b.r * 0.26, 1.04)
  g.fill()
  if (h === 2) {
    g.fillStyle = '#3b0764'
    poly(g, b.pts, sx, sy)
    g.fill()
    g.strokeStyle = '#1e0538'; g.lineWidth = 2.5; g.stroke()
    g.strokeStyle = '#6b21a8'; g.lineWidth = 4; g.lineCap = 'round'
    for (let k = 0; k < 6; k++) {
      const a = k * 1.05 + b.r
      g.beginPath(); g.moveTo(sx + Math.cos(a) * b.r * 0.2, sy + Math.sin(a) * b.r * 0.2)
      g.quadraticCurveTo(sx + Math.cos(a + 0.5) * b.r * 0.6, sy + Math.sin(a + 0.5) * b.r * 0.6, sx + Math.cos(a + 0.2) * b.r * 0.85, sy + Math.sin(a + 0.2) * b.r * 0.85); g.stroke()
    }
    g.lineCap = 'butt'
  } else {
    const hue = h ? 300 : 175
    const R = b.r * 1.02
    const gr = g.createRadialGradient(sx - R * 0.3, sy - R * 0.35, 2, sx, sy, R)
    gr.addColorStop(0, `hsl(${hue},75%,68%)`); gr.addColorStop(0.7, `hsl(${hue},60%,38%)`); gr.addColorStop(1, `hsl(${hue},55%,22%)`)
    g.fillStyle = gr
    g.beginPath(); g.arc(sx, sy, R, 0, Math.PI * 2); g.fill()
    g.strokeStyle = `hsl(${hue},60%,16%)`; g.lineWidth = 2.5; g.stroke()
    // láminas del borde (se ven por debajo del sombrero)
    g.strokeStyle = `hsla(${hue},50%,85%,0.35)`; g.lineWidth = 1.2
    for (let k = 0; k < 18; k++) { const a = (k / 18) * Math.PI * 2; g.beginPath(); g.moveTo(sx + Math.cos(a) * R * 0.86, sy + Math.sin(a) * R * 0.86); g.lineTo(sx + Math.cos(a) * R * 0.98, sy + Math.sin(a) * R * 0.98); g.stroke() }
    const p = 0.55 + 0.45 * Math.sin(t * 2 + b.r)
    g.fillStyle = `rgba(236,252,203,${0.55 + p * 0.4})`
    for (let k = 0; k < 7; k++) { const a = k * 2.2 + b.r, d = R * (0.2 + ((k * 37) % 50) / 100); g.beginPath(); g.arc(sx + Math.cos(a) * d, sy + Math.sin(a) * d, R * (0.07 + (k % 3) * 0.03), 0, Math.PI * 2); g.fill() }
  }
  if (b.mineral !== 'stone') drawGems(g, sx, sy, b, t, progress)
}

// Cristales de mineral encima de la roca. Los raros brillan y los legendarios tienen aura.

function drawGems(g, sx, sy, b, t, progress) {
  const m = mineralById(b.mineral)
  const tier = MINERALS.indexOf(m) // 1 = común … 5 = legendario
  if (tier >= 4) {
    const glow = g.createRadialGradient(sx, sy, b.r * 0.3, sx, sy, b.r * 1.6)
    glow.addColorStop(0, m.color + '55')
    glow.addColorStop(1, m.color + '00')
    g.fillStyle = glow
    g.beginPath(); g.arc(sx, sy, b.r * 1.6, 0, Math.PI * 2); g.fill()
  }
  for (const c of b.gems) {
    g.save()
    g.translate(sx + c.x, sy + c.y)
    g.rotate(c.a)
    // cristal en forma de rombo con una cara clara
    g.fillStyle = m.color
    g.beginPath(); g.moveTo(0, -c.s); g.lineTo(c.s * 0.6, 0); g.lineTo(0, c.s); g.lineTo(-c.s * 0.6, 0); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(15,23,42,0.55)'; g.lineWidth = 1.2; g.stroke()
    g.fillStyle = m.light
    g.beginPath(); g.moveTo(0, -c.s); g.lineTo(c.s * 0.6, 0); g.lineTo(0, -c.s * 0.1); g.closePath(); g.fill()
    g.restore()
  }
  // destellos que parpadean en los raros
  if (tier >= 3) {
    for (let k = 0; k < b.gems.length; k++) {
      const c = b.gems[k]
      const a = Math.max(0, Math.sin(t * 3 + k * 1.7))
      if (a < 0.2) continue
      const s = c.s * 0.9 * a
      g.strokeStyle = `rgba(255,255,255,${a})`
      g.lineWidth = 1.5
      g.beginPath()
      g.moveTo(sx + c.x - s, sy + c.y); g.lineTo(sx + c.x + s, sy + c.y)
      g.moveTo(sx + c.x, sy + c.y - s); g.lineTo(sx + c.x, sy + c.y + s)
      g.stroke()
    }
  }
  // grietas que crecen mientras la picas
  if (progress > 0) {
    g.strokeStyle = 'rgba(15,23,42,0.8)'
    g.lineWidth = 2
    const n = Math.ceil(progress * 5)
    for (let k = 0; k < n; k++) {
      const a = k * 2.4 + 0.5
      g.beginPath()
      g.moveTo(sx, sy)
      g.lineTo(sx + Math.cos(a) * b.r * 0.45, sy + Math.sin(a) * b.r * 0.45)
      g.lineTo(sx + Math.cos(a + 0.4) * b.r * 0.8, sy + Math.sin(a + 0.4) * b.r * 0.8)
      g.stroke()
    }
  }
}

// Cartel encima de una roca con mineral: nombre, rareza y % de aparición (+ barra al picarla)
export function drawMineralTag(g, sx, sy, b, progress) {
  const m = mineralById(b.mineral)
  const text = `${m.name.toUpperCase()} · ${m.rarity.toUpperCase()} · ${m.chance}%`
  g.font = '700 12px "Chakra Petch", system-ui'
  g.textAlign = 'center'
  const w = g.measureText(text).width + 18
  const y = sy - b.r - 30
  g.fillStyle = 'rgba(15,23,42,0.9)'
  g.beginPath(); g.roundRect(sx - w / 2, y, w, 20, 4); g.fill()
  g.fillStyle = m.color
  g.fillRect(sx - w / 2, y + 4, 3, 12)
  g.fillStyle = m.light
  g.fillText(text, sx, y + 14)
  if (progress > 0) {
    g.fillStyle = 'rgba(15,23,42,0.9)'
    g.fillRect(sx - w / 2, y + 22, w, 6)
    g.fillStyle = m.color
    g.fillRect(sx - w / 2 + 1, y + 23, (w - 2) * Math.min(1, progress), 4)
  } else {
    g.font = '600 11px "Chakra Petch", system-ui'
    g.fillStyle = 'rgba(255,255,255,0.75)'
    g.fillText('Empuja contra ella para picarla', sx, y + 34)
  }
}
