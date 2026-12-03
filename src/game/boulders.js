// Pedruscos: rocas grandes repartidas por el mapa que no se pueden atravesar.
// Salen siempre igual en cada mini-zona (generadas con semilla), así que no hace falta guardarlas.
import { BASE, MAP_H, MAP_W, START_ZONE, ZH, ZW, mod } from './map'
import { CAVES, MOUTH_R } from './cave'

const hash = (i, j) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return s - Math.floor(s)
}

const cache = new Map()

// Rocas de la mini-zona i, en coordenadas locales: [{ x, y, r, pts, tone }]
export function boulders(i) {
  if (cache.has(i)) return cache.get(i)
  let n = 0
  const R = () => hash(n++, i * 7.31 + 101)
  const out = []
  const count = 5 + Math.floor(R() * 5) // 5–9 rocas principales por mini-zona
  const avoid = []
  if (i === START_ZONE) avoid.push([ZW / 2, ZH / 2, BASE.r * 3.4]) // base y la puerta de salida
  for (const c of CAVES) if (c.zone === i) avoid.push([c.fx * ZW, c.fy * ZH, MOUTH_R + 70])
  const free = (x, y, r, gap) =>
    x > r + 10 && y > r + 10 && x < ZW - r - 10 && y < ZH - r - 10 &&
    !avoid.some(([ax, ay, ar]) => Math.hypot(x - ax, y - ay) < ar + r) &&
    !out.some((o) => Math.hypot(x - o.x, y - o.y) < o.r + r + gap)
  const add = (x, y, r, big) => {
    const sides = 7 + Math.floor(R() * 4)
    const pts = Array.from({ length: sides }, (_, k) => {
      const a = (k / sides) * Math.PI * 2 + (R() - 0.5) * 0.4
      return [Math.cos(a) * r * (0.86 + R() * 0.22), Math.sin(a) * r * (0.82 + R() * 0.2)]
    })
    out.push({ x, y, r, pts, tone: 0.9 + R() * 0.2, big })
  }
  let main = 0
  for (let tries = 0; main < count && tries < 80; tries++) {
    const big = R() < 0.3
    const r = big ? 60 + R() * 30 : 24 + R() * 30
    const x = r + 20 + R() * (ZW - 2 * r - 40)
    const y = r + 20 + R() * (ZH - 2 * r - 40)
    if (!free(x, y, r, 70)) continue // hueco para pasar entre rocas
    add(x, y, r, big)
    main++
    // junto a las grandes, 1–3 piedras pequeñas pegadas (un montón de rocas)
    if (big)
      for (let k = 1 + Math.floor(R() * 3); k > 0; k--) {
        const a = R() * Math.PI * 2, sr = 12 + R() * 12
        const sx = x + Math.cos(a) * (r + sr + 4), sy = y + Math.sin(a) * (r + sr + 4)
        if (free(sx, sy, sr, 2)) add(sx, sy, sr, false)
      }
  }
  cache.set(i, out)
  return out
}

// Rocas cerca del punto (x, y) del mundo, con su centro en coordenadas del mundo
// (sin dar la vuelta: se colocan junto al punto aunque estén al otro lado del borde)
function nearby(x, y) {
  const zx = Math.floor(x / ZW), zy = Math.floor(y / ZH)
  const out = []
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const cx = zx + dx, cy = zy + dy
      const i = mod(cy, MAP_H) * MAP_W + mod(cx, MAP_W)
      for (const b of boulders(i)) out.push({ b, wx: cx * ZW + b.x, wy: cy * ZH + b.y })
    }
  return out
}

// Radio "sólido" de la roca (un poco menor que el dibujo, para que no se note el choque antes de tocarla)
const solid = (b) => b.r * 0.88

// ¿Choca un círculo de radio r en (x, y) con alguna roca?
export function hitsBoulder(x, y, r = 0) {
  for (const { b, wx, wy } of nearby(x, y)) if (Math.hypot(x - wx, y - wy) < solid(b) + r) return true
  return false
}

// Empuja el círculo fuera de las rocas. Devuelve [x, y, choque]
export function pushOut(x, y, r) {
  let hit = false
  for (const { b, wx, wy } of nearby(x, y)) {
    const dx = x - wx, dy = y - wy
    const d = Math.hypot(dx, dy)
    const min = solid(b) + r
    if (d >= min) continue
    hit = true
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
export function drawBoulder(g, sx, sy, b, P) {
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
  if (b.big) {
    g.strokeStyle = shade(base, 0.4)
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(sx + b.r * 0.1, sy - b.r * 0.1)
    g.lineTo(sx + b.r * 0.35, sy + b.r * 0.15)
    g.lineTo(sx + b.r * 0.3, sy + b.r * 0.45)
    g.stroke()
  }
}
