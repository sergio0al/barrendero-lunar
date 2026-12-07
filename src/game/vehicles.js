// Vehículos: te subes al mejor que tengas. Cada uno es más rápido y lleva delante
// un cepillo más ancho que limpia además de tu herramienta.
// v = velocidad (px/s), w = radio del cepillo delantero (px), len = distancia del asiento al cepillo,
// light = radio de la luz (px): solo las naves con luz pueden entrar en las cuevas
export const VEHICLES = [
  { id: 'foot', name: 'A pie', v: 150, w: 0, len: 0, cost: 0 },
  { id: 'scooter', name: 'Patinete lunar', v: 220, w: 5, len: 16, cost: 200 },
  { id: 'bike', name: 'Bici de cráteres', v: 290, w: 9, len: 20, cost: 2000 },
  { id: 'moto', name: 'Moto lunar', v: 370, w: 14, len: 24, cost: 18000 },
  { id: 'quad', name: 'Quad barredor', v: 460, w: 20, len: 28, cost: 160000 },
  { id: 'buggy', name: 'Buggy lunar', v: 560, w: 28, len: 34, cost: 1400000 },
  { id: 'hover', name: 'Aerodeslizador', v: 680, w: 38, len: 38, cost: 12000000, light: 340 },
  { id: 'jet', name: 'Nave personal', v: 820, w: 50, len: 44, cost: 100000000, light: 420 },
  // no se compra: se construye con las 8 piezas perdidas en el hangar secreto de la base
  { id: 'super', name: 'Supernave estelar', v: 1200, w: 75, len: 52, cost: 0, special: true, light: 520 },
]
export const SUPER = VEHICLES.length - 1
export const BUYABLE = VEHICLES.filter((v) => !v.special)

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
export const brushOffset = (v) => (v.w ? v.len + [0, 2, 6, 10, 12, 16, 18, 22, 26][VEHICLES.indexOf(v)] : 0)
