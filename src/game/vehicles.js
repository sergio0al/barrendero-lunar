// Vehículos: te subes al mejor que tengas. Cada uno es más rápido y lleva delante
// un cepillo más ancho que limpia además de tu herramienta.
// v = velocidad (px/s), w = radio del cepillo delantero (px), len = distancia del asiento al cepillo,
// light = radio de la luz (px): solo las naves con luz pueden entrar en las cuevas
export const VEHICLES = [
  { id: 'foot', name: 'A pie', v: 150, w: 0, len: 0, cost: 0 },
  { id: 'scooter', name: 'Patinete lunar', v: 220, w: 5, len: 16, cost: 240 },
  { id: 'bike', name: 'Bici de cráteres', v: 290, w: 9, len: 20, cost: 2900 },
  { id: 'moto', name: 'Moto lunar', v: 370, w: 14, len: 24, cost: 31000 },
  { id: 'quad', name: 'Quad barredor', v: 460, w: 20, len: 28, cost: 330000 },
  { id: 'buggy', name: 'Buggy lunar', v: 560, w: 28, len: 34, cost: 3500000 },
  { id: 'hover', name: 'Aerodeslizador', v: 680, w: 38, len: 38, cost: 36000000, light: 340 },
  { id: 'jet', name: 'Nave personal', v: 820, w: 50, len: 44, cost: 360000000, light: 420 },
  // no se compra: se construye con las 8 piezas perdidas en el hangar secreto de la base
  { id: 'super', name: 'Supernave estelar', v: 1200, w: 75, len: 52, cost: 0, special: true, light: 520, ice: { cold: 1.6 } }, // nave de la primera luna: en el hielo te congelas antes (motor frío)
  // naves de las lunas siguientes: cada una pide haber llegado a su luna y trae un truco nuevo
  // Luna Glacial: ice.grip = no resbala · ice.warm = no te congelas · ice.melt = derrite la nieve compacta
  // · ice.glide = más rápida sobre el hielo
  { id: 'sled', name: 'Trineo polar', v: 1240, w: 76, len: 52, cost: 2.5e10, moon: 1, light: 540, bo: 26, ice: { grip: true }, perk: 'Clavos: no resbala sobre el hielo' },
  { id: 'icebreaker', name: 'Rompehielos', v: 1300, w: 80, len: 56, cost: 9e10, moon: 1, light: 560, bo: 28, ice: { grip: true, warm: true, melt: true }, perk: 'No resbala, motor caliente (no te congelas) y derrite la nieve compacta' },
  { id: 'manta', name: 'Aurora boreal', v: 1370, w: 84, len: 56, cost: 3e11, moon: 1, light: 580, bo: 28, ice: { grip: true, warm: true, melt: true, glide: 1.25 }, fx: { rear: true }, perk: 'Todo lo del Rompehielos, +25 % de velocidad sobre el hielo y cepillo trasero' },
  // Luna Fúngica: fungi.light = radio de tu luz en la oscuridad · fungi.pure = inmune a las esporas ·
  // fungi.heal = las setas luminosas te curan · fungi.friend = los bichos pequeños no te atacan
  { id: 'firefly', name: 'Luciérnaga', v: 1390, w: 84, len: 54, cost: 1.1e12, moon: 2, light: 900, bo: 28, fungi: { light: 900 }, perk: 'Luz enorme: ves lejísimos en la noche de la Luna Fúngica' },
  { id: 'purifier', name: 'Purificadora', v: 1410, w: 86, len: 56, cost: 4e12, moon: 2, light: 760, bo: 30, fungi: { light: 760, pure: true }, perk: 'Inmune a las esporas (no te mareas) y luz grande' },
  { id: 'comet', name: 'Simbionte', v: 1440, w: 88, len: 56, cost: 1.2e13, moon: 2, light: 820, fungi: { light: 820, pure: true, heal: true, friend: true }, perk: 'Inmune a las esporas, las setas luminosas te curan, los bichos pequeños no te atacan e imán' },
  { id: 'hive', name: 'Colmena orbital', v: 1550, w: 92, len: 56, cost: 8e14, moon: 3, light: 640, perk: 'Dos drones barredores giran a tu alrededor' },
  { id: 'leviathan', name: 'Leviatán del vacío', v: 1700, w: 100, len: 60, cost: 6e16, moon: 4, light: 700, perk: 'Cepillos en las alas: barre a los dos lados' },
  { id: 'singularity', name: 'Singularidad', v: 1900, w: 110, len: 62, cost: 4e18, moon: 5, light: 780, perk: 'Anillo que barre todo alrededor e imán enorme' },
  // no se compra: toca en la ruleta de la base (1%). La mejor de todas: lleva todos los trucos de las naves de luna
  { id: 'lucky', name: 'Nave de la Fortuna', v: 2200, w: 120, len: 64, cost: 0, special: true, light: 840, perk: 'Todos los trucos de las naves de luna, y aún más rápida' },
]
export const SUPER = VEHICLES.findIndex((v) => v.special)
export const BUYABLE = VEHICLES.filter((v) => !v.special)
// índices (en VEHICLES) que se compran, en orden
export const SHOP_VEH = VEHICLES.map((v, i) => i).filter((i) => !VEHICLES[i].special)
// siguiente vehículo que se puede comprar desde el nivel l (-1 si no hay)
export const nextVehicle = (l) => SHOP_VEH.find((i) => i > (l || 0)) ?? -1
export const MAX_VEH = SHOP_VEH[SHOP_VEH.length - 1]
// Trucos extra de las naves de las lunas: cepillos de más (relativos al asiento: f = adelante, s = al lado) e imán
// (por nombre, no por número: cada nave de luna lleva los trucos de las anteriores; el Trineo y el
// Rompehielos no tienen: su ventaja es el hielo)
const MOON_SHIPS = ['manta', 'comet', 'hive', 'leviathan', 'singularity', 'lucky']
export function vehicleExtras(l, t = 0) {
  const v = vehicle(l || 0), out = { brushes: [], magnet: 0 }
  const add = (f, s, r, orbit = false) => out.brushes.push({ f, s, r, orbit })
  const k = MOON_SHIPS.indexOf(v.id)
  if (k >= 0) add(-v.len - 10, 0, v.w * 0.6) // Aurora boreal y siguientes: cepillo trasero
  if (k >= 1) out.magnet = 260
  if (k >= 2) for (let i = 0; i < 2; i++) { const a = t * 2.4 + i * Math.PI; add(Math.cos(a) * 120, Math.sin(a) * 120, 40, true) }
  if (k >= 3) for (const s of [-1, 1]) add(-6, s * (v.len + 34), v.w * 0.55)
  if (k >= 4) { out.magnet = 400; for (let i = 0; i < 6; i++) { const a = t * 1.3 + (i * Math.PI) / 3; add(Math.cos(a) * 170, Math.sin(a) * 170, 46, true) } }
  return out
}

export const vehicle = (l) => VEHICLES[Math.min(l, VEHICLES.length - 1)]
export const LUCKY_I = VEHICLES.findIndex((v) => v.id === 'lucky')
// vehículo en el que vas montado: la Nave de la Fortuna (si te ha tocado) o el mejor que has comprado
export const rideIdx = (p) => (p?.lucky ? LUCKY_I : p?.lv?.veh || 0)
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

  // Trineo polar: dos patines largos con clavos, cabina de madera y bufanda roja al viento
  sled(g, v, t) {
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 4; g.lineCap = 'round'
    for (const s of [-1, 1]) {
      g.beginPath(); g.moveTo(-30, s * 15); g.lineTo(v.len - 14, s * 15); g.quadraticCurveTo(v.len - 2, s * 15, v.len - 4, s * 7); g.stroke()
      g.fillStyle = '#475569'; for (let k = 0; k < 5; k++) { g.beginPath(); g.arc(-24 + k * 14, s * 18.5, 1.6, 0, Math.PI * 2); g.fill() } // clavos
    }
    g.lineCap = 'butt'
    g.fillStyle = '#92400e'; g.beginPath(); g.roundRect(-24, -12, v.len + 4, 24, 5); g.fill()
    g.fillStyle = '#b45309'; for (let k = 0; k < 4; k++) g.fillRect(-20 + k * 13, -11, 9, 22)
    g.fillStyle = '#e0f2fe'; g.beginPath(); g.ellipse(v.len - 22, 0, 8, 9, 0, 0, Math.PI * 2); g.fill()
    const f = Math.sin(t * 9) * 4
    g.strokeStyle = '#dc2626'; g.lineWidth = 4; g.beginPath(); g.moveTo(-18, -6); g.quadraticCurveTo(-34, -8 + f, -46, -2 - f); g.stroke()
    brush(g, v.len + 26, v.w, t, '#e0f2fe')
  },

  // Rompehielos: casco rojo con proa de acero, chimenea humeante y hielo roto a los lados
  icebreaker(g, v, t) {
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(226,232,240,${0.45 - i * 0.1})`; g.beginPath(); g.arc(-34 - i * 12, Math.sin(t * 3 + i) * 4, 6 + i * 2, 0, Math.PI * 2); g.fill() } // humo
    g.fillStyle = 'rgba(224,242,254,0.8)'
    for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(v.len - 20 - k * 16, s * 20); g.lineTo(v.len - 28 - k * 16, s * (28 + (k % 2) * 4)); g.lineTo(v.len - 36 - k * 16, s * 21); g.closePath(); g.fill() }
    g.fillStyle = '#b91c1c'; g.beginPath(); g.moveTo(v.len, 0); g.lineTo(v.len - 22, -18); g.lineTo(-28, -16); g.lineTo(-32, 0); g.lineTo(-28, 16); g.lineTo(v.len - 22, 18); g.closePath(); g.fill()
    g.fillStyle = '#94a3b8'; g.beginPath(); g.moveTo(v.len + 2, 0); g.lineTo(v.len - 20, -15); g.lineTo(v.len - 20, 15); g.closePath(); g.fill() // proa de acero
    g.fillStyle = '#f8fafc'; g.beginPath(); g.roundRect(-14, -10, 26, 20, 3); g.fill()
    g.fillStyle = '#38bdf8'; for (let k = 0; k < 3; k++) g.fillRect(-10 + k * 8, -6, 5, 4)
    g.fillStyle = '#1f2937'; g.beginPath(); g.arc(-20, 0, 6, 0, Math.PI * 2); g.fill() // chimenea
    g.fillStyle = '#fb923c'; g.globalAlpha = 0.5 + 0.4 * Math.sin(t * 8); g.beginPath(); g.arc(-20, 0, 3, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1
    brush(g, v.len + 28, v.w, t, '#fca5a5')
  },

  // Aurora boreal: ala ancha que ondula con los colores de la aurora y cepillo trasero
  manta(g, v, t) {
    const fl = Math.sin(t * 4) * 6
    for (let i = 0; i < 6; i++) { g.fillStyle = `hsla(${(150 + i * 25 + t * 40) % 360},90%,62%,${0.38 - i * 0.055})`; g.beginPath(); g.ellipse(-38 - i * 12, Math.sin(t * 5 + i) * 6, 13, 6, 0, 0, Math.PI * 2); g.fill() }
    const wing = g.createLinearGradient(0, -50, 0, 50)
    const h = (t * 30) % 360
    wing.addColorStop(0, `hsl(${(h + 150) % 360},80%,40%)`); wing.addColorStop(0.5, `hsl(${(h + 175) % 360},90%,60%)`); wing.addColorStop(1, `hsl(${(h + 270) % 360},75%,45%)`)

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

  // Luciérnaga: cuerpo de insecto con alas transparentes que zumban y un abdomen que brilla mucho
  firefly(g, v, t) {
    const glow = 0.65 + 0.35 * Math.sin(t * 5)
    const halo = g.createRadialGradient(-26, 0, 4, -26, 0, 70)
    halo.addColorStop(0, `rgba(253,224,71,${0.55 * glow})`); halo.addColorStop(1, 'rgba(253,224,71,0)')
    g.fillStyle = halo; g.beginPath(); g.arc(-26, 0, 70, 0, Math.PI * 2); g.fill()
    const fl = Math.sin(t * 40) * 0.25
    g.fillStyle = 'rgba(224,231,255,0.45)'; g.strokeStyle = 'rgba(165,180,252,0.8)'; g.lineWidth = 1.2
    for (const s of [-1, 1]) for (const k of [0, 1]) { g.save(); g.translate(4 - k * 14, s * 8); g.rotate(s * (0.9 + k * 0.35 + fl)); g.beginPath(); g.ellipse(18, 0, 22, 8, 0, 0, Math.PI * 2); g.fill(); g.stroke(); g.restore() }
    g.fillStyle = `rgb(${Math.round(200 + 55 * glow)},${Math.round(190 + 40 * glow)},60)`
    g.beginPath(); g.ellipse(-24, 0, 20, 13, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#854d0e'; g.lineWidth = 1.5; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-34 + k * 8, -11); g.lineTo(-34 + k * 8, 11); g.stroke() }
    g.fillStyle = '#1e1b4b'; g.beginPath(); g.ellipse(6, 0, 16, 10, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#312e81'; g.beginPath(); g.arc(24, 0, 9, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#a5b4fc'; for (const s of [-1, 1]) { g.beginPath(); g.arc(28, s * 5, 3, 0, Math.PI * 2); g.fill() }
    g.strokeStyle = '#312e81'; g.lineWidth = 2; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(30, s * 4); g.quadraticCurveTo(42, s * 14, 46, s * 8); g.stroke() }
    brush(g, v.len + 28, v.w, t, '#fde047')
  },

  // Purificadora: nave blanca con filtros que giran y aire limpio que sale por detrás
  purifier(g, v, t) {
    for (let i = 0; i < 5; i++) { const q = (t * 1.5 + i / 5) % 1; g.fillStyle = `rgba(167,243,208,${0.4 * (1 - q)})`; g.beginPath(); g.arc(-34 - q * 50, Math.sin(i * 2.1 + t * 3) * 10 * q, 6 + q * 12, 0, Math.PI * 2); g.fill() }
    const hull = g.createLinearGradient(0, -22, 0, 22)
    hull.addColorStop(0, '#f8fafc'); hull.addColorStop(0.5, '#e2e8f0'); hull.addColorStop(1, '#94a3b8')
    g.fillStyle = hull
    g.beginPath(); g.moveTo(v.len - 4, 0); g.quadraticCurveTo(v.len - 14, -20, -18, -22); g.lineTo(-30, -12); g.lineTo(-30, 12); g.lineTo(-18, 22); g.quadraticCurveTo(v.len - 14, 20, v.len - 4, 0); g.fill()
    g.strokeStyle = '#475569'; g.lineWidth = 1.5; g.stroke()
    for (const s of [-1, 1]) {
      g.save(); g.translate(-10, s * 15)
      g.fillStyle = '#0f766e'; g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill()
      g.rotate(t * 8 * s); g.strokeStyle = '#5eead4'; g.lineWidth = 2
      for (let k = 0; k < 4; k++) { const a = (k / 4) * Math.PI * 2; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 8, Math.sin(a) * 8); g.stroke() }
      g.restore()
    }
    g.fillStyle = 'rgba(94,234,212,0.85)'; g.beginPath(); g.ellipse(18, 0, 12, 7, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ffffff'; g.beginPath(); g.ellipse(21, -2, 4, 2, 0, 0, Math.PI * 2); g.fill()
    brush(g, v.len + 30, v.w, t, '#5eead4')
  },

  // Simbionte: nave viva, una seta enorme con raíces que se mueven, esporas que brillan y anillo magnético
  comet(g, v, t) {
    g.strokeStyle = `rgba(190,242,100,${0.3 + 0.25 * Math.sin(t * 6)})`; g.lineWidth = 2; g.setLineDash([6, 6]); g.lineDashOffset = -t * 40
    g.beginPath(); g.arc(4, 0, 46, 0, Math.PI * 2); g.stroke(); g.setLineDash([])
    g.strokeStyle = '#4c1d95'; g.lineWidth = 4; g.lineCap = 'round'
    for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, w = Math.sin(t * 5 + i) * 6; g.beginPath(); g.moveTo(-8 - (i >> 1) * 8, s * 10); g.quadraticCurveTo(-26 - (i >> 1) * 10, s * (22 + w), -40 - (i >> 1) * 6, s * (14 - w)); g.stroke() }
    g.lineCap = 'butt'
    const cap = g.createRadialGradient(4, -8, 3, 4, 0, 30)
    cap.addColorStop(0, '#f0abfc'); cap.addColorStop(0.6, '#a21caf'); cap.addColorStop(1, '#581c87')
    g.fillStyle = cap; g.beginPath(); g.ellipse(4, 0, 30, 26, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#3b0764'; g.lineWidth = 2; g.stroke()
    const glow = 0.6 + 0.4 * Math.sin(t * 4)
    g.fillStyle = `rgba(217,249,157,${glow})`
    for (const [x, y, r] of [[-8, -10, 4], [10, -14, 3.5], [16, 6, 4.5], [-4, 12, 3], [2, -2, 5], [-16, 2, 3]]) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill() }
    for (let k = 0; k < 6; k++) { const a = t * 1.4 + (k / 6) * Math.PI * 2; g.fillStyle = `rgba(190,242,100,${0.5 + 0.3 * Math.sin(t * 7 + k)})`; g.beginPath(); g.arc(4 + Math.cos(a) * 40, Math.sin(a) * 34, 2.5, 0, Math.PI * 2); g.fill() }
    brush(g, v.len + 30, v.w, t, '#bef264')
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

  // Nave de la Fortuna: dorada, con una rueda de la suerte que gira en el lomo y estela de arcoíris
  lucky(g, v, t) {
    for (let i = 0; i < 7; i++) {
      g.fillStyle = `hsla(${(t * 200 + i * 50) % 360},95%,62%,${0.5 - i * 0.06})`
      g.beginPath(); g.ellipse(-40 - i * 11, Math.sin(t * 6 + i * 0.8) * 5, 13 - i, 7 - i * 0.6, 0, 0, Math.PI * 2); g.fill()
    }
    g.fillStyle = '#92400e'
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(18, s * 12); g.lineTo(-14, s * (v.len - 6)); g.lineTo(-34, s * (v.len - 12)); g.lineTo(-26, s * 12); g.closePath(); g.fill() }
    const body = g.createLinearGradient(0, -18, 0, 18)
    body.addColorStop(0, '#fde68a'); body.addColorStop(0.5, '#d97706'); body.addColorStop(1, '#fde68a')
    g.fillStyle = body; g.beginPath(); g.ellipse(4, 0, v.len - 8, 18, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#78350f'; g.lineWidth = 2; g.stroke()
    // rueda de la suerte
    g.save(); g.translate(-4, 0); g.rotate(t * 4)
    for (let k = 0; k < 8; k++) {
      g.fillStyle = `hsl(${k * 45},90%,58%)`
      g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 13, (k * Math.PI) / 4, ((k + 1) * Math.PI) / 4); g.closePath(); g.fill()
    }
    g.restore()
    g.fillStyle = '#fef3c7'; g.beginPath(); g.arc(-4, 0, 3.5, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#e0f2fe'; g.shadowColor = '#fde047'; g.shadowBlur = 10
    g.beginPath(); g.ellipse(v.len - 22, 0, 9, 7, 0, 0, Math.PI * 2); g.fill()
    g.shadowBlur = 0
    if (v.w) {
      g.strokeStyle = `rgba(253,224,71,${0.25 + 0.15 * Math.sin(t * 6)})`; g.lineWidth = 8; g.setLineDash([14, 18]); g.lineDashOffset = -t * 80
      g.beginPath(); g.arc(0, 0, 170, 0, Math.PI * 2); g.stroke(); g.setLineDash([])
    }
    brush(g, v.len + 36, v.w, t, '#fde047')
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
const BO = { foot: 0, scooter: 2, bike: 6, moto: 10, quad: 12, buggy: 16, hover: 18, jet: 22, super: 26, comet: 30, hive: 30, leviathan: 32, singularity: 34, lucky: 36 }
export const brushOffset = (v) => (v.w ? v.len + (v.bo ?? BO[v.id] ?? 28) : 0)

