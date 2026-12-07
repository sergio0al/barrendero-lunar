import { tintCtx } from './tint'
// Vehículos: te subes al mejor que tengas. Cada uno es más rápido y lleva delante
// un cepillo más ancho que limpia además de tu herramienta.
// v = velocidad (px/s), w = radio del cepillo delantero (px), len = distancia del asiento al cepillo,
// light = radio de la luz (px): solo las naves con luz pueden entrar en las cuevas
// boff = dónde va el cepillo delantero respecto al morro (cada dibujo lo pone en su sitio)
// ex = trucos: rear (cepillo trasero, × w), wings (cepillos a los lados, × w), magnet (px), orbit [[n, radio, r]],
//   grip (no resbala en el hielo), fireproof (el fuego y la lava no le queman), gasproof (el gas tóxico no le
//   afecta), shardproof (los cristales que caen no le dañan)
// armor: blindaje, los bichos de la superficie le hacen la mitad de daño (las naves secretas)
// special: no se compra (la Supernave y las naves secretas de cada luna se construyen con las piezas de sus jefes)
//
// Equilibrio (bola de nieve): en cada luna hay 3 naves. Cada una limpia ~15-20 % más que la anterior y
// cuesta ~×3,7; la primera de la luna siguiente cuesta ~×6 más que la última. Cada una tiene su estilo
// (rápida o de cepillo ancho) y su resistencia al peligro de su luna, así que no siempre gana la más cara.
export const VEHICLES = [
  { id: 'foot', name: 'A pie', v: 150, w: 0, len: 0, cost: 0, boff: 0 },
  { id: 'scooter', name: 'Patinete lunar', v: 220, w: 5, len: 16, cost: 240, boff: 2 },
  { id: 'bike', name: 'Bici de cráteres', v: 290, w: 9, len: 20, cost: 2900, boff: 6 },
  { id: 'moto', name: 'Moto lunar', v: 370, w: 14, len: 24, cost: 31000, boff: 10 },
  { id: 'quad', name: 'Quad barredor', v: 460, w: 20, len: 28, cost: 330000, boff: 12 },
  { id: 'buggy', name: 'Buggy lunar', v: 560, w: 28, len: 34, cost: 3500000, boff: 16 },
  { id: 'hover', name: 'Aerodeslizador', v: 680, w: 38, len: 38, cost: 36000000, light: 340, boff: 18 },
  { id: 'jet', name: 'Nave personal', v: 820, w: 50, len: 44, cost: 360000000, light: 420, boff: 22 },
  // no se compra: se construye con las 4 piezas de los jefes de la primera luna
  { id: 'super', name: 'Supernave estelar', v: 1200, w: 75, len: 52, cost: 0, special: true, secret: 0, light: 520, boff: 26, armor: true, perk: 'Blindaje: los bichos te hacen la mitad de daño' },
  // ---- Luna 2 · hielo
  { id: 'manta', name: 'Manta solar', v: 1300, w: 80, len: 54, cost: 1.6e11, moon: 1, light: 560, boff: 28, ex: { rear: 0.6 }, perk: 'Cepillo trasero: barre también por detrás' },
  { id: 'sled', name: 'Trineo de escarcha', v: 1540, w: 78, len: 54, cost: 6e11, moon: 1, light: 560, boff: 28, ex: { rear: 0.6, grip: true }, perk: 'Patines: no resbala en el hielo · cepillo trasero' },
  { id: 'breaker', name: 'Rompehielos polar', v: 1290, w: 104, len: 60, cost: 2.2e12, moon: 1, light: 600, boff: 32, ex: { rear: 0.6, wings: 0.4, grip: true }, perk: 'Cepillos en las alas · no resbala en el hielo' },
  { id: 'aurora', name: 'Nave Aurora', v: 1620, w: 102, len: 52, cost: 0, special: true, secret: 1, light: 640, boff: 26, armor: true, ex: { rear: 0.6, wings: 0.35, magnet: 300, grip: true }, perk: 'Blindaje · imán · no resbala en el hielo' },
  // ---- Luna 3 · volcánica
  { id: 'comet', name: 'Cometa errante', v: 1420, w: 86, len: 56, cost: 1.2e13, moon: 2, light: 600, boff: 30, ex: { rear: 0.6, magnet: 260 }, perk: 'Imán: atrae los cristales de lejos' },
  { id: 'ember', name: 'Brasa veloz', v: 1700, w: 84, len: 56, cost: 4.5e13, moon: 2, light: 620, boff: 30, ex: { rear: 0.6, magnet: 260, fireproof: true }, perk: 'Ignífuga: el fuego y la lava no te queman · imán' },
  { id: 'crawler', name: 'Oruga de lava', v: 1390, w: 116, len: 56, cost: 1.65e14, moon: 2, light: 640, boff: 30, ex: { rear: 0.6, wings: 0.45, magnet: 260, fireproof: true }, perk: 'Ignífuga · cepillos en las alas · imán' },
  { id: 'phoenix', name: 'Fénix', v: 1820, w: 114, len: 54, cost: 0, special: true, secret: 2, light: 680, boff: 28, armor: true, ex: { rear: 0.6, wings: 0.4, magnet: 340, fireproof: true, orbit: [[2, 120, 40]] }, perk: 'Blindaje · ignífuga · dos drones barredores' },
  // ---- Luna 4 · jungla tóxica
  { id: 'hive', name: 'Colmena orbital', v: 1550, w: 92, len: 56, cost: 8e14, moon: 3, light: 640, boff: 30, ex: { rear: 0.6, magnet: 260, orbit: [[2, 120, 40]] }, perk: 'Dos drones barredores giran a tu alrededor' },
  { id: 'dragonfly', name: 'Libélula tóxica', v: 1880, w: 90, len: 56, cost: 3e15, moon: 3, light: 660, boff: 30, ex: { rear: 0.6, magnet: 260, orbit: [[2, 120, 40]], gasproof: true }, perk: 'Filtro: el gas tóxico no te afecta · dos drones' },
  { id: 'turtle', name: 'Tortuga de musgo', v: 1520, w: 126, len: 56, cost: 1.1e16, moon: 3, light: 680, boff: 30, ex: { rear: 0.6, wings: 0.45, magnet: 260, orbit: [[2, 130, 44]], gasproof: true }, perk: 'Filtro · cepillos en las alas · dos drones' },
  { id: 'mycelium', name: 'Nave Micelio', v: 1980, w: 124, len: 62, cost: 0, special: true, secret: 3, light: 720, boff: 34, armor: true, ex: { rear: 0.6, wings: 0.45, magnet: 360, orbit: [[3, 135, 44]], gasproof: true }, perk: 'Blindaje · filtro · tres drones barredores' },
  // ---- Luna 5 · cristal
  { id: 'leviathan', name: 'Leviatán del vacío', v: 1700, w: 100, len: 60, cost: 6e16, moon: 4, light: 700, boff: 32, ex: { rear: 0.6, wings: 0.55, magnet: 260, orbit: [[2, 120, 40]] }, perk: 'Cepillos en las alas: barre a los dos lados' },
  { id: 'prismfast', name: 'Prisma veloz', v: 2080, w: 98, len: 56, cost: 2.2e17, moon: 4, light: 720, boff: 30, ex: { rear: 0.6, wings: 0.55, magnet: 280, orbit: [[2, 120, 40]], shardproof: true }, perk: 'Reflejo: los cristales que caen no te dañan · alas' },
  { id: 'cathedral', name: 'Catedral de cristal', v: 1680, w: 138, len: 56, cost: 8e17, moon: 4, light: 760, boff: 30, ex: { rear: 0.6, wings: 0.55, magnet: 320, orbit: [[3, 140, 46]], shardproof: true }, perk: 'Reflejo · tres drones · cepillos en las alas' },
  { id: 'diamond', name: 'Nave Diamante', v: 2180, w: 136, len: 52, cost: 0, special: true, secret: 4, light: 800, boff: 26, armor: true, ex: { rear: 0.6, wings: 0.55, magnet: 420, orbit: [[4, 150, 46]], shardproof: true }, perk: 'Blindaje · reflejo · cuatro drones barredores' },
  // ---- Luna 6
  { id: 'singularity', name: 'Singularidad', v: 2250, w: 140, len: 62, cost: 4e18, moon: 5, light: 820, boff: 34, ex: { rear: 0.6, wings: 0.55, magnet: 420, orbit: [[2, 120, 40], [6, 170, 46]] }, perk: 'Anillo que barre todo alrededor e imán enorme' },
]
export const SUPER = VEHICLES.findIndex((v) => v.id === 'super')
// nave secreta de cada luna (índice en VEHICLES): SECRET[luna]
export const SECRET = VEHICLES.reduce((o, v, i) => (v.special ? { ...o, [v.secret]: i } : o), {})
export const BUYABLE = VEHICLES.filter((v) => !v.special)
// índices (en VEHICLES) que se compran, en orden
export const SHOP_VEH = VEHICLES.map((v, i) => i).filter((i) => !VEHICLES[i].special)
// siguiente vehículo que se puede comprar desde el nivel l (-1 si no hay)
export const nextVehicle = (l) => SHOP_VEH.find((i) => i > (l || 0)) ?? -1
export const MAX_VEH = SHOP_VEH[SHOP_VEH.length - 1]

// ¿Tiene p el vehículo i? (los que se compran, hasta el mejor comprado; las naves secretas, si las ha construido)
export function ownsVeh(p, i) {
  const v = VEHICLES[i]
  if (!v) return false
  if (v.special) return v.id === 'super' ? !!p?.superShip : (p?.ships || []).includes(v.id)
  return i <= (p?.lv?.veh || 0)
}
// En qué vas montado: el que has elegido en el garaje (ride) o, si no, el mejor que tienes
export function rideOf(p) {
  const r = p?.lv?.ride
  if (r != null && ownsVeh(p, r)) return r
  let l = p?.lv?.veh || 0
  while (l > 0 && !ownsVeh(p, l)) l--
  return l
}
export const rideVeh = (p) => VEHICLES[rideOf(p)]

// Trucos extra de un vehículo (índice l): cepillos de más (relativos al asiento: f = adelante, s = al lado) e imán
export function vehicleExtras(l, t = 0) {
  const v = vehicle(l || 0), out = { brushes: [], magnet: 0 }
  const ex = v.ex
  if (!ex) return out
  const add = (f, s, r, orbit = false) => out.brushes.push({ f, s, r, orbit })
  if (ex.rear) add(-v.len - 10, 0, v.w * ex.rear)
  out.magnet = ex.magnet || 0
  for (const [n, R, r] of ex.orbit || []) for (let k = 0; k < n; k++) { const a = t * (n > 4 ? 1.3 : 2.4) + (k * Math.PI * 2) / n; add(Math.cos(a) * R, Math.sin(a) * R, r, true) }
  if (ex.wings) for (const s of [-1, 1]) add(-6, s * (v.len + 34), v.w * ex.wings)
  return out
}

export const vehicle = (l) => VEHICLES[Math.min(l, VEHICLES.length - 1)]
export const speedText = (v) => (v / 20).toFixed(1) + ' m/s'

// ---------------- dibujo (vista desde arriba, mirando hacia +x; el asiento está en 0,0) ----------------
function rr(g, x, y, w, h, r) {
  g.beginPath()
  g.roundRect(x, y, w, h, Math.max(0, r)) // radio nunca negativo (herramientas muy finas)
}
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }
const wheel = (g, x, y, w, h) => { g.fillStyle = '#111827'; rr(g, x - w / 2, y - h / 2, w, h, h / 2); g.fill() }

// Cepillo giratorio delantero (lo que limpia)
function brush(g, x, w, t, color = '#facc15') {
  if (w <= 0) return
  g.save()
  g.translate(x, 0)
  g.fillStyle = 'rgba(0,0,0,0.18)'
  circle(g, 2, 3, w); g.fill()
  g.rotate(t * 9)
  g.fillStyle = color
  circle(g, 0, 0, w); g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1.5
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * w, Math.sin(a) * w); g.stroke()
  }
  g.restore()
}

const designs = {
  foot() {},

  scooter(g, v, t) {
    wheel(g, -12, 0, 9, 5)
    wheel(g, v.len - 4, 0, 9, 5)
    g.fillStyle = '#f97316'
    rr(g, -14, -5, v.len + 4, 10, 4); g.fill()
    g.strokeStyle = '#334155'; g.lineWidth = 3
    g.beginPath(); g.moveTo(v.len - 6, -10); g.lineTo(v.len - 6, 10); g.stroke()
    brush(g, v.len + 2, v.w, t)
  },

  bike(g, v, t) {
    wheel(g, -16, 0, 14, 5)
    wheel(g, v.len - 2, 0, 14, 5)
    g.strokeStyle = '#22c55e'; g.lineWidth = 4
    g.beginPath(); g.moveTo(-16, 0); g.lineTo(v.len - 2, 0); g.stroke()
    g.strokeStyle = '#334155'; g.lineWidth = 3
    g.beginPath(); g.moveTo(v.len - 8, -12); g.lineTo(v.len - 8, 12); g.stroke()
    brush(g, v.len + 6, v.w, t, '#fb923c')
  },

  moto(g, v, t) {
    wheel(g, -18, 0, 16, 7)
    wheel(g, v.len, 0, 16, 7)
    const body = g.createLinearGradient(0, -8, 0, 8)
    body.addColorStop(0, '#f87171'); body.addColorStop(1, '#b91c1c')
    g.fillStyle = body
    rr(g, -16, -8, v.len + 8, 16, 7); g.fill()
    g.fillStyle = '#111827'
    rr(g, -8, -6, 14, 12, 5); g.fill()
    g.strokeStyle = '#475569'; g.lineWidth = 3
    g.beginPath(); g.moveTo(v.len - 6, -14); g.lineTo(v.len - 6, 14); g.stroke()
    brush(g, v.len + 10, v.w, t)
  },

  quad(g, v, t) {
    for (const x of [-16, v.len - 4]) { wheel(g, x, -15, 13, 8); wheel(g, x, 15, 13, 8) }
    const body = g.createLinearGradient(0, -13, 0, 13)
    body.addColorStop(0, '#a3e635'); body.addColorStop(1, '#4d7c0f')
    g.fillStyle = body
    rr(g, -20, -12, v.len + 14, 24, 8); g.fill()
    g.fillStyle = '#1f2937'
    rr(g, -10, -7, 16, 14, 5); g.fill()
    g.strokeStyle = '#334155'; g.lineWidth = 3
    g.beginPath(); g.moveTo(v.len - 8, -16); g.lineTo(v.len - 8, 16); g.stroke()
    brush(g, v.len + 12, v.w, t)
  },

  buggy(g, v, t) {
    for (const x of [-20, v.len - 2]) { wheel(g, x, -19, 16, 9); wheel(g, x, 19, 16, 9) }
    g.fillStyle = '#e2e8f0'
    rr(g, -24, -16, v.len + 20, 32, 9); g.fill()
    g.strokeStyle = '#0ea5e9'; g.lineWidth = 3
    rr(g, -20, -13, v.len + 12, 26, 7); g.stroke()
    g.fillStyle = '#1e3a8a'
    rr(g, -22, -10, 12, 20, 3); g.fill()
    brush(g, v.len + 16, v.w, t, '#fbbf24')
  },

  hover(g, v, t) {
    g.fillStyle = `rgba(56,189,248,${0.2 + 0.1 * Math.sin(t * 8)})`
    g.beginPath(); g.ellipse(4, 0, v.len + 8, 26, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#1f2937'
    g.beginPath(); g.ellipse(4, 0, v.len, 21, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#f8fafc'
    g.beginPath(); g.ellipse(4, 0, v.len - 5, 16, 0, 0, Math.PI * 2); g.fill()
    // hélice trasera
    g.save(); g.translate(-v.len + 2, 0); g.rotate(t * 25)
    g.fillStyle = 'rgba(15,23,42,0.6)'; rr(g, -2, -14, 4, 28, 2); g.fill()
    g.restore()
    brush(g, v.len + 18, v.w, t, '#a78bfa')
  },

  jet(g, v, t) {
    // llamas de los propulsores
    for (const y of [-12, 12]) {
      g.fillStyle = `rgba(249,115,22,${0.5 + 0.4 * Math.sin(t * 30 + y)})`
      g.beginPath(); g.ellipse(-30, y, 10 + Math.sin(t * 25) * 3, 4, 0, 0, Math.PI * 2); g.fill()
    }
    // alas
    g.fillStyle = '#6d28d9'
    g.beginPath(); g.moveTo(10, 0); g.lineTo(-22, -30); g.lineTo(-26, -30); g.lineTo(-20, 0); g.lineTo(-26, 30); g.lineTo(-22, 30); g.closePath(); g.fill()
    // fuselaje
    const body = g.createLinearGradient(0, -12, 0, 12)
    body.addColorStop(0, '#e9d5ff'); body.addColorStop(1, '#7c3aed')
    g.fillStyle = body
    g.beginPath(); g.ellipse(4, 0, v.len, 13, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(165,243,252,0.7)'
    g.beginPath(); g.ellipse(14, 0, 10, 7, 0, 0, Math.PI * 2); g.fill()
    brush(g, v.len + 22, v.w, t, '#22d3ee')
  },

  super(g, v, t) {
    // estela de colores
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `hsla(${(t * 200 + i * 50) % 360},90%,60%,${0.35 - i * 0.05})`
      g.beginPath(); g.ellipse(-40 - i * 10, 0, 14, 8 - i, 0, 0, Math.PI * 2); g.fill()
    }
    // escudo
    g.strokeStyle = `rgba(56,189,248,${0.35 + 0.25 * Math.sin(t * 5)})`
    g.lineWidth = 3
    g.beginPath(); g.ellipse(4, 0, v.len + 14, 40, 0, 0, Math.PI * 2); g.stroke()
    // alas
    const wing = g.createLinearGradient(0, -40, 0, 40)
    wing.addColorStop(0, '#fbbf24'); wing.addColorStop(0.5, '#7c3aed'); wing.addColorStop(1, '#fbbf24')
    g.fillStyle = wing
    g.beginPath(); g.moveTo(24, 0); g.lineTo(-20, -38); g.lineTo(-34, -36); g.lineTo(-24, 0); g.lineTo(-34, 36); g.lineTo(-20, 38); g.closePath(); g.fill()
    // fuselaje
    const body = g.createLinearGradient(0, -14, 0, 14)
    body.addColorStop(0, '#f8fafc'); body.addColorStop(1, '#6366f1')
    g.fillStyle = body
    g.beginPath(); g.ellipse(6, 0, v.len, 14, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(165,243,252,0.8)'
    g.beginPath(); g.ellipse(22, 0, 12, 7, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#facc15'
    for (const y of [-26, 26]) { g.beginPath(); g.arc(-14, y, 4, 0, Math.PI * 2); g.fill() }
    brush(g, v.len + 26, v.w, t, '#f0abfc')
  },

  // Manta solar: ala ancha que ondula, con paneles dorados y cepillo trasero
  manta(g, v, t) {
    const fl = Math.sin(t * 4) * 6
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(251,191,36,${0.3 - i * 0.06})`; g.beginPath(); g.ellipse(-38 - i * 12, 0, 12, 6, 0, 0, Math.PI * 2); g.fill() }
    const wing = g.createLinearGradient(0, -50, 0, 50)
    wing.addColorStop(0, '#0e7490'); wing.addColorStop(0.5, '#22d3ee'); wing.addColorStop(1, '#0e7490')
    g.fillStyle = wing
    g.beginPath(); g.moveTo(30, 0); g.quadraticCurveTo(0, -30, -26, -50 - fl); g.quadraticCurveTo(-18, -14, -34, 0); g.quadraticCurveTo(-18, 14, -26, 50 + fl); g.quadraticCurveTo(0, 30, 30, 0); g.fill()
    g.fillStyle = '#fbbf24'
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.save(); g.translate(-6 - k * 6, s * (18 + k * 8)); g.rotate(s * 0.5); g.fillRect(-4, -3, 8, 6); g.restore() }
    const body = g.createLinearGradient(0, -12, 0, 12)
    body.addColorStop(0, '#ecfeff'); body.addColorStop(1, '#0891b2')
    g.fillStyle = body; g.beginPath(); g.ellipse(6, 0, v.len * 0.8, 11, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(165,243,252,0.85)'; g.beginPath(); g.ellipse(22, 0, 11, 6, 0, 0, Math.PI * 2); g.fill()
    brush(g, v.len + 28, v.w, t, '#67e8f9')
  },

  // Cometa errante: núcleo de hielo con cola larga y anillo magnético
  comet(g, v, t) {
    for (let i = 0; i < 9; i++) {
      g.fillStyle = `hsla(${190 + i * 6},90%,${70 - i * 3}%,${0.4 - i * 0.04})`
      g.beginPath(); g.ellipse(-30 - i * 11, Math.sin(t * 6 + i) * i * 0.8, 16 - i, 10 - i * 0.8, 0, 0, Math.PI * 2); g.fill()
    }
    g.strokeStyle = `rgba(196,181,253,${0.35 + 0.25 * Math.sin(t * 6)})`; g.lineWidth = 2; g.setLineDash([6, 6]); g.lineDashOffset = -t * 40
    g.beginPath(); g.arc(4, 0, 44, 0, Math.PI * 2); g.stroke(); g.setLineDash([])
    const core = g.createRadialGradient(10, -6, 2, 4, 0, 28)
    core.addColorStop(0, '#ffffff'); core.addColorStop(0.5, '#a5f3fc'); core.addColorStop(1, '#4f46e5')
    g.fillStyle = core; g.beginPath(); g.moveTo(34, 0); g.lineTo(10, -22); g.lineTo(-20, -16); g.lineTo(-26, 0); g.lineTo(-20, 16); g.lineTo(10, 22); g.closePath(); g.fill()
    g.strokeStyle = '#e0e7ff'; g.lineWidth = 1.5; g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.8)'; g.beginPath(); g.ellipse(16, 0, 9, 5, 0, 0, Math.PI * 2); g.fill()
    brush(g, v.len + 30, v.w, t, '#c4b5fd')
  },

  // Colmena orbital: casco hexagonal con celdas que brillan
  hive(g, v, t) {
    for (const y of [-14, 0, 14]) { g.fillStyle = `rgba(250,204,21,${0.45 + 0.35 * Math.sin(t * 28 + y)})`; g.beginPath(); g.ellipse(-36, y, 10, 4, 0, 0, Math.PI * 2); g.fill() }
    const hex = (x, y, r) => { g.beginPath(); for (let k = 0; k < 6; k++) { const a = (k * Math.PI) / 3; g[k ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r) } g.closePath() }
    g.fillStyle = '#78350f'; hex(0, 0, 34); g.fill()
    for (const [x, y] of [[0, 0], [16, -10], [16, 10], [-16, -10], [-16, 10], [0, -20], [0, 20]]) {
      g.fillStyle = `hsl(45,95%,${50 + 15 * Math.sin(t * 5 + x + y)}%)`; hex(x, y, 8); g.fill()
      g.strokeStyle = '#451a03'; g.lineWidth = 1.5; g.stroke()
    }
    g.fillStyle = 'rgba(254,243,199,0.9)'; g.beginPath(); g.ellipse(30, 0, 9, 6, 0, 0, Math.PI * 2); g.fill()
    brush(g, v.len + 30, v.w, t, '#fde047')
  },

  // Leviatán del vacío: casco largo con aletas, ojos rojos y cepillos en las alas
  leviathan(g, v, t) {
    for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(244,63,94,${0.35 - i * 0.06})`; g.beginPath(); g.ellipse(-50 - i * 10, Math.sin(t * 5 + i) * 4, 12, 6, 0, 0, Math.PI * 2); g.fill() }
    const fin = Math.sin(t * 3) * 4
    g.fillStyle = '#1e1b4b'
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(14, s * 10); g.lineTo(-10, s * (v.len + 30 + fin)); g.lineTo(-30, s * (v.len + 26 + fin)); g.lineTo(-24, s * 10); g.closePath(); g.fill() }
    const body = g.createLinearGradient(0, -16, 0, 16)
    body.addColorStop(0, '#6366f1'); body.addColorStop(0.5, '#312e81'); body.addColorStop(1, '#6366f1')
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, v.len, 16, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#818cf8'; g.lineWidth = 1.5
    for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(-20 + k * 10, -14); g.lineTo(-14 + k * 10, 0); g.lineTo(-20 + k * 10, 14); g.stroke() }
    g.fillStyle = '#f43f5e'; g.shadowColor = '#f43f5e'; g.shadowBlur = 8
    for (const s of [-1, 1]) { g.beginPath(); g.arc(v.len - 14, s * 7, 3.5, 0, Math.PI * 2); g.fill() }
    g.shadowBlur = 0
    brush(g, v.len + 32, v.w, t, '#a5b4fc')
  },

  // Singularidad: esfera negra con disco de acreción y anillo barredor
  singularity(g, v, t) {
    g.save(); g.rotate(t * 2)
    for (let i = 0; i < 3; i++) {
      g.strokeStyle = `hsla(${(280 + i * 30 + t * 60) % 360},95%,65%,${0.6 - i * 0.15})`; g.lineWidth = 6 - i * 1.5
      g.beginPath(); g.ellipse(0, 0, 46 + i * 8, 22 + i * 5, i * 0.6, 0, Math.PI * 2); g.stroke()
    }
    g.restore()
    const hole = g.createRadialGradient(0, 0, 4, 0, 0, 26)
    hole.addColorStop(0, '#000'); hole.addColorStop(0.7, '#1e1b4b'); hole.addColorStop(1, 'rgba(192,132,252,0.9)')
    g.fillStyle = hole; g.beginPath(); g.arc(0, 0, 26, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#f0abfc'; g.lineWidth = 2; g.stroke()
    if (v.w) {
      g.strokeStyle = `rgba(240,171,252,${0.25 + 0.15 * Math.sin(t * 6)})`; g.lineWidth = 8; g.setLineDash([14, 18]); g.lineDashOffset = -t * 80
      g.beginPath(); g.arc(0, 0, 170, 0, Math.PI * 2); g.stroke(); g.setLineDash([])
    }
    brush(g, v.len + 34, v.w, t, '#e879f9')
  },
}

// Dibuja el vehículo `id` con el asiento en (x, y) mirando hacia `a` (brushes = dibujar el cepillo)
export function drawVehicle(g, id, x, y, a, t, brushes = true) {
  const v = VEHICLES.find((q) => q.id === id)
  if (!v || !v.w) return
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.fillStyle = 'rgba(0,0,0,0.22)'
  g.beginPath(); g.ellipse(6, 6, v.len + 12, 20, 0, 0, Math.PI * 2); g.fill()
  designs[id](g, brushes ? v : { ...v, w: 0 }, t)
  g.restore()
}

// Centro del cepillo delantero (relativo al asiento, en la dirección de marcha)
export const brushOffset = (v) => (v.w ? v.len + (v.boff ?? 0) : 0)

// ---------------- naves de las lunas con tema: las de antes teñidas con el color de su luna y algo propio
const tinted = (g, f, fn) => { g.save(); fn(tintCtx(g, f)); g.restore() }
const trailPuffs = (g, x, n, color, t, k = 1) => {
  for (let i = 0; i < n; i++) { g.fillStyle = color(i); g.beginPath(); g.ellipse(x - i * 11 * k, Math.sin(t * 7 + i) * i * 0.7, (12 - i) * k, (7 - i * 0.5) * k, 0, 0, Math.PI * 2); g.fill() }
}
Object.assign(designs, {
  // Trineo de escarcha: la manta en blanco hielo con dos patines largos
  sled(g, v, t) {
    g.strokeStyle = '#e0f2fe'; g.lineWidth = 4; g.lineCap = 'round'
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-40, s * 22); g.lineTo(34, s * 22); g.quadraticCurveTo(44, s * 22, 42, s * 14); g.stroke() }
    g.lineCap = 'butt'
    tinted(g, 'hue-rotate(10deg) saturate(0.45) brightness(1.4)', (q) => designs.manta(q, v, t))
  },
  // Rompehielos polar: casco largo blanco y azul con una pala delante
  breaker(g, v, t) {
    tinted(g, 'hue-rotate(200deg) saturate(0.6) brightness(1.5)', (q) => designs.leviathan(q, v, t))
    g.fillStyle = '#bae6fd'; g.strokeStyle = '#0c4a6e'; g.lineWidth = 2
    g.beginPath(); g.moveTo(v.len + 8, -26); g.lineTo(v.len + 20, 0); g.lineTo(v.len + 8, 26); g.lineTo(v.len, 0); g.closePath(); g.fill(); g.stroke()
  },
  // Nave Aurora: la supernave con cintas de aurora boreal detrás
  aurora(g, v, t) {
    for (let k = 0; k < 3; k++) {
      g.strokeStyle = `hsla(${150 + k * 40 + Math.sin(t * 2) * 20},90%,65%,${0.45 - k * 0.1})`; g.lineWidth = 6
      g.beginPath(); g.moveTo(-20, (k - 1) * 12)
      for (let x = 0; x < 6; x++) g.lineTo(-30 - x * 14, (k - 1) * 12 + Math.sin(t * 4 + x * 0.9 + k) * 8)
      g.stroke()
    }
    tinted(g, 'hue-rotate(150deg) saturate(0.8) brightness(1.3)', (q) => designs.super(q, v, t))
  },
  // Brasa veloz: el cometa en naranja con cola de fuego
  ember(g, v, t) {
    trailPuffs(g, -44, 7, (i) => `hsla(${20 + i * 6},100%,${60 - i * 4}%,${0.5 - i * 0.06})`, t)
    tinted(g, 'hue-rotate(160deg) saturate(2.2) brightness(1.05)', (q) => designs.comet(q, v, t))
  },
  // Oruga de lava: la colmena en rojo y negro con orugas a los lados
  crawler(g, v, t) {
    g.fillStyle = '#1c1917'
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(-34, s * 34 - 7, 64, 14, 6); g.fill() }
    g.strokeStyle = '#57534e'; g.lineWidth = 2
    for (const s of [-1, 1]) for (let k = 0; k < 7; k++) { const x = -30 + ((k * 9 + t * 60) % 60); g.beginPath(); g.moveTo(x, s * 34 - 6); g.lineTo(x, s * 34 + 6); g.stroke() }
    tinted(g, 'hue-rotate(330deg) saturate(1.8) brightness(0.9)', (q) => designs.hive(q, v, t))
  },
  // Fénix: la manta en llamas, con alas de fuego que aletean
  phoenix(g, v, t) {
    const fl = Math.sin(t * 6) * 8
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
      g.fillStyle = `hsla(${15 + k * 15},100%,${55 + k * 8}%,${0.5 - k * 0.12})`
      g.beginPath(); g.moveTo(10, s * 8); g.quadraticCurveTo(-10, s * (50 + fl + k * 8), -50 - k * 6, s * (40 + fl)); g.quadraticCurveTo(-20, s * 18, 10, s * 8); g.fill()
    }
    tinted(g, 'hue-rotate(170deg) saturate(2.4) brightness(1.1)', (q) => designs.manta(q, v, t))
  },
  // Libélula tóxica: el cometa en verde con cuatro alas transparentes que vibran
  dragonfly(g, v, t) {
    const w = Math.sin(t * 40) * 0.25
    g.fillStyle = 'rgba(190,242,100,0.35)'; g.strokeStyle = 'rgba(132,204,22,0.8)'; g.lineWidth = 1.5
    for (const s of [-1, 1]) for (const x of [6, -14]) { g.save(); g.translate(x, 0); g.rotate(s * (1.2 + w)); g.beginPath(); g.ellipse(26, 0, 26, 8, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore() }
    tinted(g, 'hue-rotate(250deg) saturate(1.6)', (q) => designs.comet(q, v, t))
  },
  // Tortuga de musgo: la colmena en verde con caparazón de musgo
  turtle(g, v, t) {
    g.fillStyle = '#365314'
    for (const [x, y] of [[-26, -30], [-26, 30], [24, -28], [24, 28]]) { g.beginPath(); g.ellipse(x, y, 10, 7, 0, 0, Math.PI * 2); g.fill() }
    tinted(g, 'hue-rotate(60deg) saturate(1.4) brightness(0.95)', (q) => designs.hive(q, v, t))
  },
  // Nave Micelio: la singularidad verde, con filamentos de hongo que laten
  mycelium(g, v, t) {
    g.strokeStyle = 'rgba(217,249,157,0.55)'; g.lineWidth = 1.5
    for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2 + t * 0.3, r = 36 + Math.sin(t * 3 + k) * 6; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + 0.4) * r * 0.6, Math.sin(a + 0.4) * r * 0.6, Math.cos(a) * r, Math.sin(a) * r); g.stroke() }
    tinted(g, 'hue-rotate(220deg) saturate(1.5) brightness(1.1)', (q) => designs.singularity(q, { ...v, w: 0 }, t))
    brush(g, v.len + 34, v.w, t, '#bef264')
  },
  // Prisma veloz: el cometa en violeta, con un prisma delante que lanza destellos
  prismfast(g, v, t) {
    tinted(g, 'hue-rotate(60deg) saturate(1.8) brightness(1.15)', (q) => designs.comet(q, v, t))
    g.fillStyle = 'rgba(245,208,254,0.9)'; g.beginPath(); g.moveTo(40, 0); g.lineTo(26, -12); g.lineTo(26, 12); g.closePath(); g.fill()
    g.strokeStyle = `hsla(${(t * 120) % 360},90%,75%,0.8)`; g.lineWidth = 2; g.stroke()
  },
  // Catedral de cristal: la colmena violeta con agujas de cristal
  cathedral(g, v, t) {
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2
      g.fillStyle = `hsla(${280 + k * 12},80%,${70 + 10 * Math.sin(t * 3 + k)}%,0.9)`
      g.beginPath(); g.moveTo(Math.cos(a) * 28, Math.sin(a) * 28); g.lineTo(Math.cos(a + 0.18) * 52, Math.sin(a + 0.18) * 52); g.lineTo(Math.cos(a + 0.36) * 28, Math.sin(a + 0.36) * 28); g.closePath(); g.fill()
    }
    tinted(g, 'hue-rotate(240deg) saturate(1.5) brightness(1.2)', (q) => designs.hive(q, v, t))
  },
  // Nave Diamante: la supernave en cristal blanco y violeta con un diamante en el centro
  diamond(g, v, t) {
    tinted(g, 'hue-rotate(260deg) saturate(1.3) brightness(1.45)', (q) => designs.super(q, v, t))
    g.fillStyle = `rgba(255,255,255,${0.75 + 0.25 * Math.sin(t * 5)})`; g.strokeStyle = '#c084fc'; g.lineWidth = 2
    g.beginPath(); g.moveTo(14, 0); g.lineTo(2, -9); g.lineTo(-10, 0); g.lineTo(2, 9); g.closePath(); g.fill(); g.stroke()
  },
})
