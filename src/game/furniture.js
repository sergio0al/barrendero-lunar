// Muebles de la base, vistos desde arriba, con su hitbox (solid) para chocar.
// Estilo sobrio: pocos muebles por sala, tonos de acero apagados y un solo toque de color
// (el de la sala) por mueble, para que no carguen la pantalla.
// Van pegados a las paredes: el centro de cada sala, su placa, su cartel y las entradas
// de los pasillos quedan libres para andar.
// solid = { x, y, w, h } (rectángulo) o { x, y, r } (círculo), en coordenadas de la base.

const INK = '#475569' // contorno suave
const SHADOW = 'rgba(15,23,42,0.13)'
const BODY = '#cbd5e1' // acero claro
const TOP = '#e2e8f0' // tapa
const DARK = '#94a3b8' // detalles
const WOOD = '#c8a27a' // madera clara, apagada

// ---------------------------------------------------------------- piezas básicas
const rect = (g, x, y, w, h, fill, r = 4) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
function block(g, x, y, w, h, fill = BODY, r = 4) {
  rect(g, x + 3, y + 3, w, h, SHADOW, r) // sombra (luz de arriba a la izquierda)
  rect(g, x, y, w, h, fill, r)
  g.strokeStyle = INK; g.lineWidth = 1.5; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke()
}
function disc(g, x, y, r, fill = BODY) {
  g.fillStyle = SHADOW; g.beginPath(); g.arc(x + 3, y + 3, r, 0, Math.PI * 2); g.fill()
  g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke()
}
const line = (g, x0, y0, x1, y1, c, w = 1.5) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
// pantalla apagada con un brillo del color de la sala
function screen(g, x, y, w, h, c) {
  rect(g, x, y, w, h, '#334155', 2)
  g.fillStyle = c; g.globalAlpha = 0.7; g.fillRect(x + 4, y + 4, w * 0.5, 2); g.fillRect(x + 4, y + 8, w * 0.3, 2); g.globalAlpha = 1
}

// ---------------------------------------------------------------- muebles
function sacks(g, x, y, w, h) {
  block(g, x, y, w, h, WOOD, 3) // palé
  const sw = (w - 8) / 3, sh = (h - 8) / 2
  for (let j = 0; j < 2; j++) for (let i = 0; i < 3; i++) rect(g, x + 5 + i * sw, y + 5 + j * sh, sw - 2, sh - 2, '#f1e9dc', 6)
}
function console_(g, x, y, w, h, c) {
  block(g, x, y, w, h)
  rect(g, x + 4, y + 4, w - 8, h * 0.55, TOP, 2)
  screen(g, x + 8, y + 7, Math.min(40, w * 0.45), h * 0.4, c)
}
function crates(g, x, y, s) {
  block(g, x, y, s, s, WOOD, 3)
  g.strokeStyle = 'rgba(92,64,38,0.35)'; g.lineWidth = 1.5; g.strokeRect(x + 6, y + 6, s - 12, s - 12)
  block(g, x + s * 0.55, y - s * 0.3, s * 0.6, s * 0.6, '#d8b994', 3)
}
function bench(g, x, y, w, h, c) {
  block(g, x, y, w, h, WOOD, 3)
  for (let k = 40; k < w - 20; k += 40) line(g, x + k, y + 3, x + k, y + h - 3, 'rgba(92,64,38,0.22)')
  rect(g, x + 12, y + 7, 24, h - 14, DARK, 2) // tornillo de banco
  disc(g, x + w - 22, y + h / 2, 6, c) // lámpara
}
function shelf(g, x, y, w, h, c) {
  block(g, x, y, w, h)
  const vert = h > w, n = Math.floor((vert ? h : w) / 26)
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 3 === 1 ? c : DARK
    g.globalAlpha = i % 3 === 1 ? 0.7 : 1
    if (vert) g.fillRect(x + 5, y + 6 + i * 26, w - 10, 16)
    else g.fillRect(x + 6 + i * 26, y + 5, 16, h - 10)
    g.globalAlpha = 1
  }
}
function counter(g, x, y, w, h, c) {
  block(g, x, y, w, h, '#f1f5f9')
  for (let i = 0; i < 2; i++) screen(g, x + 30 + i * 140, y + 8, 50, h - 18, c)
}
function holoTable(g, x, y, r, c) {
  disc(g, x, y, r, TOP)
  g.globalAlpha = 0.3; g.fillStyle = c; g.beginPath(); g.arc(x, y, r - 8, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1
  g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * 0.4, 0, Math.PI * 2); g.stroke()
}
function rack(g, x, y, w, h, c) {
  block(g, x, y, w, h, '#64748b', 3)
  const n = Math.floor(w / 36)
  for (let i = 0; i < n; i++) rect(g, x + 14 + i * 36, y + 5, 6, h - 10, i === 1 ? c : '#cbd5e1', 2)
}
function box(g, x, y, w, h, c) {
  block(g, x, y, w, h, '#7c8b6f', 3)
  g.fillStyle = c; g.globalAlpha = 0.8; g.fillRect(x + 6, y + h / 2 - 2, w - 12, 4); g.globalAlpha = 1
}
function bed(g, x, y, w, h, c) {
  block(g, x, y, w, h, DARK, 4)
  rect(g, x + 4, y + 4, w - 8, h - 8, '#f8fafc', 3) // colchón
  rect(g, x + 7, y + 7, 16, h - 14, TOP, 4) // almohada
  g.globalAlpha = 0.6; rect(g, x + 30, y + 4, w - 34, h - 8, c, 3); g.globalAlpha = 1 // manta
}
function plant(g, x, y) {
  disc(g, x, y, 11, '#b08968')
  g.fillStyle = '#5f9e6e'
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 7, 4, a, 0, Math.PI * 2); g.fill() }
}
function lockers(g, x, y, w, h, c) {
  block(g, x, y, w, h)
  const n = Math.round(h / 36)
  for (let i = 0; i < n; i++) {
    const ly = y + (i * h) / n
    if (i) line(g, x + 2, ly, x + w - 2, ly, INK, 1)
    g.fillStyle = i % 2 ? DARK : c; g.globalAlpha = i % 2 ? 1 : 0.6
    g.fillRect(x + w - 8, ly + h / n / 2 - 5, 3, 10); g.globalAlpha = 1
  }
}
function seat(g, x, y, w, h) {
  block(g, x, y, w, h, WOOD, 4)
  for (let k = x + 20; k < x + w - 10; k += 22) line(g, k, y + 3, k, y + h - 3, 'rgba(92,64,38,0.22)')
}
function planTable(g, x, y, w, h, c) {
  block(g, x, y, w, h)
  g.globalAlpha = 0.35; rect(g, x + 5, y + 5, w - 10, h - 10, c, 2); g.globalAlpha = 1
  g.strokeStyle = c; g.lineWidth = 1.2
  g.beginPath(); g.moveTo(x + 14, y + h / 2); g.lineTo(x + w - 16, y + 12); g.lineTo(x + w - 10, y + h / 2); g.lineTo(x + w - 16, y + h - 12); g.closePath(); g.stroke()
}
function engine(g, x, y, r, c) {
  disc(g, x, y, r, DARK)
  g.strokeStyle = '#64748b'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r * 0.62, 0, Math.PI * 2); g.stroke()
  g.globalAlpha = 0.75; g.fillStyle = c; g.beginPath(); g.arc(x, y, r * 0.28, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1
}
function tire(g, x, y, r) {
  disc(g, x, y, r, '#475569')
  g.fillStyle = '#94a3b8'; g.beginPath(); g.arc(x, y, r * 0.38, 0, Math.PI * 2); g.fill()
}
function dock(g, x, y, w, h, c) {
  block(g, x, y, w, h, DARK, 3)
  rect(g, x + 8, y + 6, w - 16, h - 12, '#64748b', 2)
  g.globalAlpha = 0.8; g.fillStyle = c; g.fillRect(x + w / 2 - 10, y + h - 9, 20, 3); g.globalAlpha = 1
}

// ---------------------------------------------------------------- dónde va cada cosa
// color de acento de cada sala (el de su cartel)
const A = { tolva: '#38bdf8', tools: '#a78bfa', upgrades: '#fb923c', weapons: '#f87171', heal: '#4ade80', suits: '#f472b6', super: '#8b5cf6', vehicles: '#f87171', robots: '#2dd4bf' }
const R = (x, y, w, h) => ({ x, y, w, h })
const C = (x, y, r) => ({ x, y, r })
export const FURNITURE = [
  // Tolva: sacos de polvo, consola y unas cajas
  { room: 'tolva', solid: R(1190, 716, 64, 52), draw: (g) => sacks(g, 1190, 716, 64, 52) },
  { room: 'tolva', solid: R(1448, 716, 70, 40), draw: (g) => console_(g, 1448, 716, 70, 40, A.tolva) },
  { room: 'tolva', solid: R(1440, 1000, 46, 52), draw: (g) => crates(g, 1440, 1012, 40) },
  // Taller: banco de trabajo y estantería
  { room: 'tools', solid: R(1132, 221, 230, 36), draw: (g) => bench(g, 1132, 221, 230, 36, A.tools) },
  { room: 'tools', solid: R(1094, 398, 26, 136), draw: (g) => shelf(g, 1094, 398, 26, 136, A.tools) },
  // Laboratorio: mostrador con pantallas y mesa holográfica
  { room: 'upgrades', solid: R(452, 150, 330, 42), draw: (g) => counter(g, 452, 150, 330, 42, A.upgrades) },
  { room: 'upgrades', solid: C(690, 236, 30), draw: (g) => holoTable(g, 690, 236, 30, A.upgrades) },
  // Armería: armero y caja de munición
  { room: 'weapons', solid: R(1830, 250, 230, 28), draw: (g) => rack(g, 1830, 250, 230, 28, A.weapons) },
  { room: 'weapons', solid: R(2230, 310, 52, 34), draw: (g) => box(g, 2230, 310, 52, 34, A.weapons) },
  // Dormitorio: cama y una planta
  { room: 'heal', solid: R(668, 944, 78, 42), draw: (g) => bed(g, 668, 944, 78, 42, A.heal) },
  { room: 'heal', solid: C(940, 760, 11), draw: (g) => plant(g, 940, 760) },
  // Vestuario: taquillas y banco
  { room: 'suits', solid: R(245, 792, 30, 150), draw: (g) => lockers(g, 245, 792, 30, 150, A.suits) },
  { room: 'suits', solid: R(334, 1000, 110, 22), draw: (g) => seat(g, 334, 1000, 110, 22) },
  // Hangar secreto: mesa de planos y un motor desmontado
  { room: 'super', solid: R(1778, 746, 80, 50), draw: (g) => planTable(g, 1778, 746, 80, 50, A.super) },
  { room: 'super', solid: C(1792, 938, 22), draw: (g) => engine(g, 1792, 938, 22, A.super) },
  // Garaje: neumáticos y banco al fondo
  { room: 'vehicles', solid: C(448, 1296, 17), draw: (g) => tire(g, 448, 1296, 17) },
  { room: 'vehicles', solid: C(448, 1334, 17), draw: (g) => tire(g, 448, 1334, 17) },
  { room: 'vehicles', solid: R(600, 1556, 230, 34), draw: (g) => bench(g, 600, 1556, 230, 34, A.vehicles) },
  // Hangar de robots: puestos de carga y consola de diagnóstico
  ...[0, 1, 2, 3].map((i) => ({ room: 'robots', solid: R(1620 + i * 150, 1554, 84, 36), draw: (g) => dock(g, 1620 + i * 150, 1554, 84, 36, A.robots) })),
  { room: 'robots', solid: R(2002, 1180, 110, 36), draw: (g) => console_(g, 2002, 1180, 110, 36, A.robots) },
]

// ¿Choca un círculo de radio r en (x, y) con algún mueble?
export function hitsFurniture(x, y, r) {
  for (const { solid: s } of FURNITURE) {
    if (s.r) { if (Math.hypot(x - s.x, y - s.y) < s.r + r) return true }
    else {
      const cx = Math.max(s.x, Math.min(x, s.x + s.w)), cy = Math.max(s.y, Math.min(y, s.y + s.h))
      if (Math.hypot(x - cx, y - cy) < r) return true
    }
  }
  return false
}

export function drawFurniture(g) {
  for (const f of FURNITURE) f.draw(g)
}
