// Estructuras nuevas de la actualización:
// - Refinería (sala de la base): convierte polvo en monedas ella sola, aunque no estés barriendo
//   (y a medio ritmo mientras no juegas). Sus niveles van en la ficha de cada jugador (lv.refine).
// - Balizas de venta: una en el centro de cada zona grande de la Luna (menos la de la base). Con el
//   nodo «Balizas de venta» del Laboratorio, quedarte encima vende tu bidón ahí mismo (al 80 %).
import { BIG, SUB, MAP_W, ZW, ZH, START_ZONE, bigZone } from './map'
import { lvOf } from './skills'
import { hitsBoulder } from './boulders'

// ---------------------------------------------------------------- refinería
export const REFINE_MAX_OFFLINE = 8 * 3600 // como mucho se cobran 8 h de ausencia
export const OFFLINE_RATE = 0.5 // sin jugar, la refinería va a medio ritmo
// kg de polvo «equivalente» que refina por segundo (se paga al precio del polvo de ese jugador)
// crece algo menos que su precio: así la Refinería, multiplicada por el valor del polvo, no se
// dispara sola (antes 1,5 de producción por 1,75 de precio y sin tope: la partida se desbordaba)
export const REFINE_MAX = 30
export const refineKg = (l) => (l > 0 ? 0.6 * 1.3 ** (l - 1) : 0)
export const refineCost = (l) => Math.floor(6000 * 2 ** l)
export const refineLv = (p) => lvOf(p, 'refine')

// Las 3 máquinas de la sala (cada una con sus niveles en la ficha del jugador):
//  0 Triturador (lv.refine): cuánto polvo refina por segundo (la de siempre; sin ella no hay nada)
//  1 Horno de fusión (lv.refineHeat): multiplica lo que vale lo refinado
//  2 Compresor (lv.refineStore): sin jugar trabaja más deprisa y durante más horas
export const MACHINES = [
  { id: 'refine', name: 'Triturador', color: '#a3e635', max: REFINE_MAX, cost: refineCost,
    what: 'Tritura el polvo: cuántos kg refina cada segundo.' },
  { id: 'refineHeat', name: 'Horno de fusión', color: '#fb923c', max: 15, cost: (l) => Math.floor(40000 * 2.6 ** l),
    what: 'Funde lo triturado en lingotes: multiplica lo que vale.' },
  { id: 'refineStore', name: 'Compresor', color: '#38bdf8', max: 8, cost: (l) => Math.floor(90000 * 3.2 ** l),
    what: 'Guarda presión para cuando no juegas: más ritmo y más horas sin ti.' },
]
export const heatMult = (l) => 1 + 0.2 * l // Horno: ×1 … ×4
export const offlineRate = (p) => Math.min(0.9, OFFLINE_RATE + 0.05 * lvOf(p, 'refineStore')) // 50 % … 90 %
export const offlineMax = (p) => REFINE_MAX_OFFLINE + 2 * 3600 * lvOf(p, 'refineStore') // 8 h … 24 h
// kg «equivalentes» por segundo de la Refinería de p (Triturador × Horno); se paga a su precio del polvo
export const refineRate = (p) => refineKg(refineLv(p)) * heatMult(lvOf(p, 'refineHeat'))

// k = máquina (0, 1 o 2). El Horno y el Compresor piden tener el Triturador en marcha
export function buyRefine(p, k = 0) {
  const M = MACHINES[k] ?? MACHINES[0]
  const l = lvOf(p, M.id)
  const c = M.cost(l)
  if (l >= M.max || p.coins < c) return null
  if (k > 0 && refineLv(p) < 1) return null
  p.coins -= c
  p.lv[M.id] = l + 1
  if (k === 0 && l === 0) return '¡La Refinería ya trabaja para ti!'
  return l === 0 ? `¡${M.name} en marcha!` : ''
}

// ---------------------------------------------------------------- balizas
export const BEACON_R = 46 // radio de la plataforma (px)
// Centro (en el mundo) de cada baliza: la mini-zona del medio de cada zona grande
export function beacons() {
  const out = []
  for (let z = 0; z < BIG * BIG; z++) {
    const i = bigZone(z)[Math.floor((SUB * SUB) / 2)]
    if (i === START_ZONE) continue // la de la base ya tiene la base
    const cx = (i % MAP_W) * ZW + ZW * 0.5, cy = Math.floor(i / MAP_W) * ZH + ZH * 0.5
    // en el centro de la mini-zona, o en el primer sitio libre de rocas alrededor
    let x = cx, y = cy
    for (let k = 0; k < 40 && hitsBoulder(x, y, BEACON_R + 10); k++) {
      const a = k * 2.4, r = 30 + k * 12
      x = cx + Math.cos(a) * r; y = cy + Math.sin(a) * r
    }
    out.push({ i, x, y })
  }
  return out
}

const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }

// Baliza vista desde arriba: plataforma octogonal con un mástil y una luz que gira.
// on = el jugador tiene el nodo (si no, apagada) · selling = alguien está vendiendo encima
export function drawBeacon(g, x, y, t, on, selling) {
  const R = BEACON_R
  g.save()
  g.translate(x, y)
  const oct = Array.from({ length: 8 }, (_, k) => [Math.cos(Math.PI / 8 + (k * Math.PI) / 4) * R, Math.sin(Math.PI / 8 + (k * Math.PI) / 4) * R])
  g.fillStyle = 'rgba(0,0,0,0.25)'; poly(g, oct.map(([a, b]) => [a + 5, b + 7])); g.fill()
  g.fillStyle = '#475569'; poly(g, oct); g.fill()
  g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.stroke()
  // franjas de peligro en el borde
  g.save(); poly(g, oct); g.clip()
  g.strokeStyle = on ? '#facc15' : '#64748b'; g.lineWidth = 6; g.setLineDash([10, 8])
  g.beginPath(); g.arc(0, 0, R - 6, 0, Math.PI * 2); g.stroke(); g.setLineDash([])
  g.restore()
  g.fillStyle = on ? '#1e293b' : '#334155'; g.beginPath(); g.arc(0, 0, R * 0.55, 0, Math.PI * 2); g.fill()
  if (on) {
    const p = 0.5 + 0.5 * Math.sin(t * (selling ? 10 : 3))
    const glow = g.createRadialGradient(0, 0, 4, 0, 0, R * 1.6)
    glow.addColorStop(0, `rgba(250,204,21,${0.35 + 0.3 * p})`); glow.addColorStop(1, 'rgba(250,204,21,0)')
    g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R * 1.6, 0, Math.PI * 2); g.fill()
    // haz giratorio
    g.save(); g.rotate(t * 2)
    g.fillStyle = 'rgba(254,240,138,0.35)'
    g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, R * 1.3, -0.25, 0.25); g.closePath(); g.fill()
    g.restore()
  }
  // mástil con la moneda
  g.fillStyle = on ? '#facc15' : '#94a3b8'; g.strokeStyle = '#0f172a'; g.lineWidth = 2
  g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.fill(); g.stroke()
  g.fillStyle = '#0f172a'; g.font = '700 13px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillText('$', 0, 1)
  g.textBaseline = 'alphabetic'
  g.restore()
}

// ---------------------------------------------------------------- punto de extracción
// Plataforma de salida de cuevas y estación: anillos que laten, flechas que suben y un haz de luz.
// Se dibuja por encima de la oscuridad para que se vea desde lejos. near = estás encima.
// lift (0..1) = animación de extracción en marcha: el haz se ensancha y se vuelve blanco
export function drawExtract(g, x, y, t, near, lift = 0) {
  g.save()
  g.translate(x, y)
  const p = 0.5 + 0.5 * Math.sin(t * 3)
  const R = 40
  // halo
  const glow = g.createRadialGradient(0, 0, 6, 0, 0, R * (2.2 + lift * 2))
  glow.addColorStop(0, `rgba(52,211,153,${0.35 + p * 0.15 + lift * 0.4})`)
  glow.addColorStop(1, 'rgba(52,211,153,0)')
  g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R * (2.2 + lift * 2), 0, Math.PI * 2); g.fill()
  // plataforma
  g.fillStyle = 'rgba(2,6,23,0.75)'; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#34d399'; g.lineWidth = 3
  g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.stroke()
  g.setLineDash([8, 7]); g.lineDashOffset = -t * 30
  g.beginPath(); g.arc(0, 0, R - 8, 0, Math.PI * 2); g.stroke()
  g.setLineDash([])
  // anillos que se expanden
  for (let k = 0; k < 2; k++) {
    const f = (t * 0.8 + k / 2) % 1
    g.strokeStyle = `rgba(110,231,183,${(1 - f) * 0.7})`; g.lineWidth = 2
    g.beginPath(); g.arc(0, 0, R * (0.4 + f * 1.3), 0, Math.PI * 2); g.stroke()
  }
  // flechas que suben (salida)
  g.fillStyle = `rgba(167,243,208,${near ? 0.95 : 0.7})`
  for (let k = 0; k < 3; k++) {
    const yy = 14 - ((t * 26 + k * 12) % 36)
    g.globalAlpha = Math.min(1, (yy + 22) / 14) * Math.min(1, (14 - yy) / 8 + 0.2)
    g.beginPath(); g.moveTo(0, yy - 9); g.lineTo(9, yy); g.lineTo(4, yy); g.lineTo(4, yy + 5); g.lineTo(-4, yy + 5); g.lineTo(-4, yy); g.lineTo(-9, yy); g.closePath(); g.fill()
  }
  g.globalAlpha = 1
  // haz de luz hacia arriba
  const bw = 16 + lift * 40 + (near ? 6 : 0)
  const beam = g.createLinearGradient(0, 0, 0, -220 - lift * 400)
  beam.addColorStop(0, lift > 0 ? `rgba(240,253,250,${0.5 + lift * 0.5})` : `rgba(110,231,183,${0.28 + p * 0.12})`)
  beam.addColorStop(1, 'rgba(110,231,183,0)')
  g.fillStyle = beam
  g.beginPath(); g.moveTo(-bw, 0); g.lineTo(bw, 0); g.lineTo(bw * 0.6, -220 - lift * 400); g.lineTo(-bw * 0.6, -220 - lift * 400); g.closePath(); g.fill()
  // chispas que suben con la extracción
  if (lift > 0) {
    g.fillStyle = '#ecfdf5'
    for (let k = 0; k < 14; k++) {
      const f = (t * 1.6 + k * 0.071) % 1
      g.globalAlpha = 1 - f
      g.fillRect(Math.sin(k * 7.3) * bw * 0.8, -f * 200 * (0.5 + lift), 2.5, 2.5)
    }
    g.globalAlpha = 1
  }
  // cartel
  g.font = '700 11px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = '#022c22'; g.fillRect(-36, R + 6, 72, 16)
  g.fillStyle = '#6ee7b7'; g.fillText('SALIDA', 0, R + 14.5)
  g.restore()
}

// Salida de cuevas y estación, como una cueva normal: un agujero en el techo por el que entra la luz
// de la Luna, con una escalera de cuerda colgando y motas de polvo flotando en el haz.
// near = estás debajo · lift (0..1) = saliendo: la luz se hace más intensa
export function drawCaveExit(g, x, y, t, near, lift = 0) {
  g.save()
  g.translate(x, y)
  const R = 46
  // charco de luz en el suelo (irregular, como el hueco del techo)
  const a = 0.38 + (near ? 0.1 : 0) + lift * 0.45 + 0.04 * Math.sin(t * 1.5)
  const pool = g.createRadialGradient(0, 0, 4, 0, 0, R * 1.9)
  pool.addColorStop(0, `rgba(226,232,240,${a})`)
  pool.addColorStop(0.55, `rgba(203,213,225,${a * 0.45})`)
  pool.addColorStop(1, 'rgba(203,213,225,0)')
  g.fillStyle = pool
  g.beginPath()
  for (let i = 0; i <= 14; i++) {
    const q = (i / 14) * Math.PI * 2, k = 1.75 + 0.18 * Math.sin(i * 2.7) + 0.1 * Math.cos(i * 5.1)
    g[i ? 'lineTo' : 'moveTo'](Math.cos(q) * R * k, Math.sin(q) * R * k * 0.85)
  }
  g.closePath(); g.fill()
  // haz de luz que baja inclinado desde el hueco
  const beam = g.createLinearGradient(0, -R * 3, 0, 0)
  beam.addColorStop(0, 'rgba(241,245,249,0)')
  beam.addColorStop(1, `rgba(241,245,249,${0.16 + lift * 0.3})`)
  g.fillStyle = beam
  g.beginPath(); g.moveTo(-R * 0.5, -R * 3); g.lineTo(R * 0.3, -R * 3); g.lineTo(R * 0.95, 0); g.lineTo(-R * 0.95, 0); g.closePath(); g.fill()
  // motas de polvo flotando en la luz
  for (let i = 0; i < 12; i++) {
    const f = (t * 0.12 + i * 0.083) % 1
    const px = Math.sin(i * 4.1 + t * 0.6) * R * 0.8, py = -f * R * 2.4 + R * 0.4
    g.fillStyle = `rgba(248,250,252,${0.5 * Math.sin(f * Math.PI)})`
    g.fillRect(px, py, 2, 2)
  }
  // piedras caídas del borde del agujero
  g.fillStyle = 'rgba(71,85,105,0.85)'
  for (const [sx, sy, sr] of [[-34, 18, 5], [30, 24, 4], [-12, 34, 3], [40, -6, 3.5], [-40, -10, 3]]) { g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill() }
  // escalera de cuerda que cuelga del techo (se balancea un poco)
  const sw = Math.sin(t * 1.2) * 3
  g.strokeStyle = '#a16207'; g.lineWidth = 2.5; g.lineCap = 'round'
  g.beginPath(); g.moveTo(-8, -R * 2.6); g.lineTo(-8 + sw, 6); g.moveTo(8, -R * 2.6); g.lineTo(8 + sw, 6); g.stroke()
  g.strokeStyle = '#ca8a04'; g.lineWidth = 3
  for (let yy = -R * 2.5; yy < 6; yy += 13) {
    const k = (yy + R * 2.6) / (R * 2.6 + 6)
    g.beginPath(); g.moveTo(-8 + sw * k, yy); g.lineTo(8 + sw * k, yy); g.stroke()
  }
  g.lineCap = 'butt'
  g.restore()
}
