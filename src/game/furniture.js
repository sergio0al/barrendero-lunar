// Muebles de la base, vistos desde arriba, con su hitbox (solid) para chocar.
// Van pegados a las paredes: el centro de cada sala, su placa, su cartel y las entradas
// de los pasillos quedan libres para andar.
// solid = { x, y, w, h } (rectángulo) o { x, y, r } (círculo), en coordenadas de la base.

const INK = '#0f172a' // contorno, como las paredes
const SHADOW = 'rgba(15,23,42,0.24)'

// ---------------------------------------------------------------- piezas básicas
const rect = (g, x, y, w, h, fill, r = 3) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill() }
function block(g, x, y, w, h, fill, r = 3) {
  rect(g, x + 4, y + 5, w, h, SHADOW, r) // sombra (luz de arriba a la izquierda)
  rect(g, x, y, w, h, fill, r)
  g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.roundRect(x, y, w, h, r); g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.28)'; g.fillRect(x + 3, y + 2, w - 6, 2) // canto iluminado
}
function disc(g, x, y, r, fill) {
  g.fillStyle = SHADOW; g.beginPath(); g.arc(x + 4, y + 5, r, 0, Math.PI * 2); g.fill()
  g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  g.strokeStyle = INK; g.lineWidth = 2; g.stroke()
}
const line = (g, x0, y0, x1, y1, c, w = 2) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
function screen(g, x, y, w, h, c) {
  rect(g, x, y, w, h, '#020617', 2)
  rect(g, x + 2, y + 2, w - 4, h - 4, c, 1)
  g.fillStyle = 'rgba(255,255,255,0.45)'
  g.fillRect(x + 4, y + 4, (w - 8) * 0.6, 1.5); g.fillRect(x + 4, y + 8, (w - 8) * 0.35, 1.5)
}

// ---------------------------------------------------------------- muebles
function sacks(g, x, y, w, h) {
  // palé de madera con sacos de polvo atados
  block(g, x, y, w, h, '#a16207', 2)
  for (let k = 8; k < h; k += 10) line(g, x + 2, y + k, x + w - 2, y + k, 'rgba(66,32,6,0.45)', 2)
  const cols = 3, rows = 2, sw = (w - 8) / cols, sh = (h - 8) / rows
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const sx = x + 4 + i * sw, sy = y + 4 + j * sh
    rect(g, sx + 1, sy + 1, sw - 2, sh - 2, j % 2 ? '#e7d8c0' : '#f5ead7', 6)
    g.strokeStyle = 'rgba(120,85,40,0.6)'; g.lineWidth = 1.5; g.beginPath(); g.roundRect(sx + 1, sy + 1, sw - 2, sh - 2, 6); g.stroke()
    line(g, sx + sw / 2, sy + 3, sx + sw / 2, sy + 7, '#78350f', 2) // atadura
  }
}
function desk(g, x, y, w, h, accent) {
  block(g, x, y, w, h, '#cbd5e1')
  screen(g, x + 8, y + 5, 30, 18, accent)
  rect(g, x + 44, y + h - 14, 28, 8, '#475569', 2) // teclado
  for (let i = 0; i < 6; i++) { g.fillStyle = '#94a3b8'; g.fillRect(x + 46 + i * 4, y + h - 12, 2, 4) }
  disc(g, x + w - 12, y + 12, 5, '#f8fafc') // taza
  g.fillStyle = '#7c2d12'; g.beginPath(); g.arc(x + w - 12, y + 12, 3, 0, Math.PI * 2); g.fill()
}
function barrel(g, x, y, r, color, mark = '#facc15') {
  disc(g, x, y, r, color)
  g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2
  g.beginPath(); g.arc(x, y, r * 0.62, 0, Math.PI * 2); g.stroke()
  g.fillStyle = mark; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.2, 0, Math.PI * 2); g.fill() // tapón
}
function crate(g, x, y, s, color = '#b45309') {
  block(g, x, y, s, s, color, 2)
  g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 2
  g.strokeRect(x + 5, y + 5, s - 10, s - 10)
  line(g, x + 5, y + 5, x + s - 5, y + s - 5, 'rgba(0,0,0,0.3)', 2)
}
function workbench(g, x, y, w, h) {
  block(g, x, y, w, h, '#b45309', 2)
  for (let k = 12; k < w; k += 24) line(g, x + k, y + 2, x + k, y + h - 2, 'rgba(66,32,6,0.3)', 1)
  // tornillo de banco
  rect(g, x + 14, y + 6, 26, 14, '#475569', 2); rect(g, x + 18, y + 9, 18, 8, '#94a3b8', 1)
  line(g, x + 27, y + 20, x + 27, y + h - 4, '#1e293b', 3)
  // lámpara de brazo
  line(g, x + w - 30, y + h - 6, x + w - 46, y + 10, '#1e293b', 3)
  disc(g, x + w - 48, y + 9, 7, '#facc15')
  // tornillos sueltos y una llave
  for (const [a, b] of [[70, 12], [82, 22], [96, 14]]) { g.fillStyle = '#64748b'; g.fillRect(x + a, y + b, 4, 4) }
  line(g, x + 120, y + 10, x + 150, y + 24, '#94a3b8', 4)
}
function toolchest(g, x, y, w, h) {
  block(g, x, y, w, h, '#dc2626', 2)
  for (let k = 8; k < h - 2; k += 7) { line(g, x + 3, y + k, x + w - 3, y + k, 'rgba(0,0,0,0.3)', 1.5); g.fillStyle = '#e2e8f0'; g.fillRect(x + w / 2 - 5, y + k - 3.5, 10, 2) }
}
function shelf(g, x, y, w, h, colors) {
  block(g, x, y, w, h, '#64748b', 2)
  const vert = h > w, n = Math.floor((vert ? h : w) / 22)
  for (let i = 0; i < n; i++) {
    g.fillStyle = colors[i % colors.length]
    if (vert) g.fillRect(x + 4, y + 5 + i * 22, w - 8, 15)
    else g.fillRect(x + 5 + i * 22, y + 4, 15, h - 8)
  }
}
function grinder(g, x, y, s) {
  block(g, x, y, s, s, '#334155')
  disc(g, x + s / 2, y + s / 2, s * 0.32, '#94a3b8')
  g.fillStyle = '#1e293b'; g.beginPath(); g.arc(x + s / 2, y + s / 2, 4, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#facc15'; g.fillRect(x + 3, y + s - 7, s - 6, 4) // franja de peligro
}
function labCounter(g, x, y, w, h) {
  block(g, x, y, w, h, '#f8fafc')
  g.fillStyle = '#7dd3fc'; g.fillRect(x + 2, y + h - 4, w - 4, 2)
  const accents = ['#38bdf8', '#4ade80', '#f472b6']
  for (let i = 0; i < 3; i++) { screen(g, x + 20 + i * 95, y + 6, 46, 22, accents[i]); rect(g, x + 26 + i * 95, y + h - 12, 34, 6, '#94a3b8', 2) }
  // matraces
  ;['#22d3ee', '#a3e635', '#f472b6'].forEach((c, i) => {
    const fx = x + w - 60 + i * 16
    g.fillStyle = c; g.beginPath(); g.moveTo(fx - 4, y + 10); g.lineTo(fx + 4, y + 10); g.lineTo(fx + 7, y + 30); g.lineTo(fx - 7, y + 30); g.closePath(); g.fill()
    g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke()
  })
}
function fridge(g, x, y, w, h) {
  block(g, x, y, w, h, '#e2e8f0')
  rect(g, x + 5, y + 5, w - 10, h - 10, 'rgba(125,211,252,0.55)', 2)
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) { g.fillStyle = ['#22d3ee', '#a3e635', '#f472b6'][(r + c) % 3]; g.fillRect(x + 9 + c * 11, y + 10 + r * ((h - 20) / 3), 6, (h - 20) / 3 - 6) }
}
function microscope(g, x, y, w, h) {
  block(g, x, y, w, h, '#f8fafc')
  g.fillStyle = '#1e293b'; g.beginPath(); g.moveTo(x + 22, y + 10); g.lineTo(x + 38, y + 8); g.lineTo(x + 42, y + 30); g.lineTo(x + 26, y + 36); g.closePath(); g.fill()
  disc(g, x + 30, y + 22, 5, '#38bdf8')
  rect(g, x + w - 22, y + 10, 14, 20, '#cbd5e1', 2) // portaobjetos
}
function holoTable(g, x, y, r) {
  disc(g, x, y, r, '#e2e8f0')
  g.fillStyle = 'rgba(56,189,248,0.35)'; g.beginPath(); g.arc(x, y, r - 8, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#38bdf8'; g.lineWidth = 2
  g.beginPath(); g.arc(x, y, r * 0.42, 0, Math.PI * 2); g.stroke()
  line(g, x - r * 0.6, y, x + r * 0.6, y, '#38bdf8', 1.5); line(g, x, y - r * 0.6, x, y + r * 0.6, '#38bdf8', 1.5)
}
function rack(g, x, y, w, h, colors) {
  // armero de pared con armas colgadas
  block(g, x, y, w, h, '#1e293b', 2)
  const n = Math.floor(w / 40)
  for (let i = 0; i < n; i++) {
    const gx = x + 12 + i * 40
    rect(g, gx, y + 6, 8, h - 12, '#475569', 2) // culata
    rect(g, gx + 2, y + 4, 4, h - 8, colors[i % colors.length], 1) // cañón con su color
  }
}
function ammo(g, x, y, w, h) {
  block(g, x, y, w, h, '#3f6212', 2)
  g.fillStyle = '#facc15'; g.fillRect(x + 6, y + h / 2 - 3, w - 12, 6)
  g.fillStyle = '#1a2e05'; for (let k = x + 9; k < x + w - 9; k += 8) g.fillRect(k, y + h / 2 - 2, 4, 4)
}
function bed(g, x, y, w, h, blanket) {
  block(g, x, y, w, h, '#94a3b8', 3)
  rect(g, x + 4, y + 4, w - 8, h - 8, '#f8fafc', 3) // colchón
  rect(g, x + 6, y + 6, 18, h - 12, '#e2e8f0', 4) // almohada
  rect(g, x + 30, y + 3, w - 34, h - 6, blanket, 3) // manta
  for (let k = x + 38; k < x + w - 6; k += 10) line(g, k, y + 5, k, y + h - 5, 'rgba(255,255,255,0.25)', 1.5)
}
function ivStand(g, x, y) {
  disc(g, x, y, 9, '#cbd5e1')
  rect(g, x - 5, y - 6, 10, 12, 'rgba(125,211,252,0.85)', 3)
  line(g, x + 5, y, x + 18, y + 10, '#94a3b8', 1.5)
}
function lockers(g, x, y, w, h, color) {
  block(g, x, y, w, h, color, 2)
  const n = Math.round(h / 30)
  for (let i = 0; i < n; i++) {
    const ly = y + (i * h) / n
    if (i) line(g, x + 2, ly, x + w - 2, ly, INK, 2)
    for (let k = 6; k < h / n - 6; k += 5) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x + 5, ly + k, w * 0.45, 2) }
    g.fillStyle = '#e2e8f0'; g.fillRect(x + w - 7, ly + h / n / 2 - 4, 3, 8)
  }
}
function seat(g, x, y, w, h) {
  block(g, x, y, w, h, '#a16207', 3)
  for (let k = x + 12; k < x + w - 6; k += 16) line(g, k, y + 3, k, y + h - 3, 'rgba(66,32,6,0.35)', 2)
}
function mannequin(g, x, y, suit) {
  disc(g, x, y, 15, '#475569') // peana
  g.fillStyle = suit; g.beginPath(); g.roundRect(x - 10, y - 9, 20, 18, 7); g.fill()
  g.strokeStyle = INK; g.lineWidth = 1.5; g.stroke()
  g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fill() // casco
  g.fillStyle = '#38bdf8'; g.fillRect(x + 1, y - 3, 4, 6)
}
function blueprint(g, x, y, w, h) {
  block(g, x, y, w, h, '#1e3a8a', 2)
  g.strokeStyle = 'rgba(191,219,254,0.6)'; g.lineWidth = 1
  for (let k = x + 8; k < x + w; k += 10) line(g, k, y + 3, k, y + h - 3, 'rgba(191,219,254,0.18)', 1)
  // silueta de la supernave a medio dibujar
  g.strokeStyle = '#bfdbfe'; g.lineWidth = 1.5
  g.beginPath(); g.moveTo(x + 16, y + h / 2); g.lineTo(x + w - 18, y + 10); g.lineTo(x + w - 10, y + h / 2); g.lineTo(x + w - 18, y + h - 10); g.closePath(); g.stroke()
  disc(g, x + w - 14, y + h - 8, 4, '#facc15') // chincheta
}
function enginePart(g, x, y, r) {
  disc(g, x, y, r, '#475569')
  g.strokeStyle = '#94a3b8'; g.lineWidth = 2
  for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; line(g, x + Math.cos(a) * r * 0.35, y + Math.sin(a) * r * 0.35, x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.85, '#94a3b8', 2) }
  disc(g, x, y, r * 0.3, '#8b5cf6')
}
function tires(g, x, y, r) {
  disc(g, x, y, r, '#1f2937')
  g.strokeStyle = '#4b5563'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r * 0.65, 0, Math.PI * 2); g.stroke()
  g.fillStyle = '#9ca3af'; g.beginPath(); g.arc(x, y, r * 0.3, 0, Math.PI * 2); g.fill()
}
function toolCart(g, x, y, w, h) {
  block(g, x, y, w, h, '#2563eb', 3)
  rect(g, x + 5, y + 5, w - 10, h - 10, '#1e3a8a', 2)
  line(g, x + 10, y + 12, x + 30, y + 12, '#cbd5e1', 3)
  line(g, x + 12, y + 20, x + 36, y + 24, '#94a3b8', 3)
  disc(g, x + w - 12, y + h - 10, 4, '#f97316')
}
function dock(g, x, y, w, h, on) {
  block(g, x, y, w, h, '#334155', 2)
  rect(g, x + 8, y + 6, w - 16, h - 14, '#0f172a', 2)
  g.fillStyle = on ? '#4ade80' : '#f59e0b'
  for (let i = 0; i < 3; i++) g.fillRect(x + 12 + i * 10, y + h - 7, 6, 3)
  line(g, x + w / 2, y + 8, x + w / 2, y + h - 10, '#14b8a6', 2) // cable de carga
}
function consoleDesk(g, x, y, w, h, accent) {
  block(g, x, y, w, h, '#1e293b', 2)
  screen(g, x + 6, y + 5, w - 12, h * 0.45, accent)
  const cols = ['#facc15', '#22c55e', '#ef4444', accent]
  for (let i = 0; i < Math.floor((w - 12) / 12); i++) { g.fillStyle = cols[i % 4]; g.fillRect(x + 8 + i * 12, y + h - 10, 6, 5) }
}
function plant(g, x, y) {
  disc(g, x, y, 12, '#92400e')
  g.fillStyle = '#15803d'
  for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + 0.3; g.beginPath(); g.ellipse(x + Math.cos(a) * 9, y + Math.sin(a) * 9, 9, 4, a, 0, Math.PI * 2); g.fill() }
  g.fillStyle = '#4ade80'; g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill()
}

// ---------------------------------------------------------------- dónde va cada cosa
const R = (x, y, w, h) => ({ x, y, w, h })
const C = (x, y, r) => ({ x, y, r })
export const FURNITURE = [
  // Tolva: sacos, mesa de control y bidones
  { room: 'tolva', solid: R(1190, 716, 64, 52), draw: (g) => sacks(g, 1190, 716, 64, 52) },
  { room: 'tolva', solid: R(1448, 716, 70, 40), draw: (g) => desk(g, 1448, 716, 70, 40, '#0ea5e9') },
  { room: 'tolva', solid: C(1218, 1026, 15), draw: (g) => barrel(g, 1218, 1026, 15, '#0369a1') },
  { room: 'tolva', solid: C(1250, 1046, 15), draw: (g) => barrel(g, 1250, 1046, 15, '#0284c7') },
  { room: 'tolva', solid: R(1430, 1012, 44, 44), draw: (g) => crate(g, 1430, 1012, 44) },
  { room: 'tolva', solid: R(1480, 1004, 30, 30), draw: (g) => crate(g, 1480, 1004, 30, '#92400e') },
  // Taller: banco de trabajo, carro de herramientas, estantería y esmeriladora
  { room: 'tools', solid: R(1132, 221, 230, 36), draw: (g) => workbench(g, 1132, 221, 230, 36) },
  { room: 'tools', solid: R(1392, 221, 64, 34), draw: (g) => toolchest(g, 1392, 221, 64, 34) },
  { room: 'tools', solid: R(1094, 398, 26, 136), draw: (g) => shelf(g, 1094, 398, 26, 136, ['#f97316', '#38bdf8', '#a3e635', '#facc15']) },
  { room: 'tools', solid: R(1424, 430, 52, 52), draw: (g) => grinder(g, 1424, 430, 52) },
  // Laboratorio: mostrador con pantallas, nevera de muestras, microscopio y mesa holográfica
  { room: 'upgrades', solid: R(452, 150, 330, 42), draw: (g) => labCounter(g, 452, 150, 330, 42) },
  { room: 'upgrades', solid: R(800, 150, 48, 72), draw: (g) => fridge(g, 800, 150, 48, 72) },
  { room: 'upgrades', solid: R(412, 232, 72, 44), draw: (g) => microscope(g, 412, 232, 72, 44) },
  { room: 'upgrades', solid: C(690, 236, 34), draw: (g) => holoTable(g, 690, 236, 34) },
  // Armería: dos armeros, cajas de munición y mesa de limpieza
  { room: 'weapons', solid: R(1812, 250, 196, 30), draw: (g) => rack(g, 1812, 250, 196, 30, ['#f87171', '#38bdf8', '#a3e635', '#e879f9']) },
  { room: 'weapons', solid: R(2040, 250, 196, 30), draw: (g) => rack(g, 2040, 250, 196, 30, ['#facc15', '#f87171', '#38bdf8', '#a3e635']) },
  { room: 'weapons', solid: R(2236, 306, 50, 34), draw: (g) => ammo(g, 2236, 306, 50, 34) },
  { room: 'weapons', solid: R(2236, 352, 50, 34), draw: (g) => ammo(g, 2236, 352, 50, 34) },
  { room: 'weapons', solid: R(2128, 362, 92, 38), draw: (g) => desk(g, 2128, 362, 92, 38, '#ef4444') },
  // Dormitorio: cama con su gotero y una planta
  { room: 'heal', solid: R(668, 944, 78, 42), draw: (g) => bed(g, 668, 944, 78, 42, '#22c55e') },
  { room: 'heal', solid: C(670, 920, 9), draw: (g) => ivStand(g, 670, 920) },
  { room: 'heal', solid: C(940, 760, 12), draw: (g) => plant(g, 940, 760) },
  // Vestuario: taquillas, banco y maniquí con un traje
  { room: 'suits', solid: R(245, 792, 30, 150), draw: (g) => lockers(g, 245, 792, 30, 150, '#db2777') },
  { room: 'suits', solid: R(334, 1000, 110, 22), draw: (g) => seat(g, 334, 1000, 110, 22) },
  { room: 'suits', solid: C(506, 790, 15), draw: (g) => mannequin(g, 506, 790, '#a855f7') },
  // Hangar secreto: mesa de planos, piezas y un motor desmontado
  { room: 'super', solid: R(1778, 746, 80, 50), draw: (g) => blueprint(g, 1778, 746, 80, 50) },
  { room: 'super', solid: R(1990, 748, 40, 40), draw: (g) => crate(g, 1990, 748, 40, '#6d28d9') },
  { room: 'super', solid: C(1792, 938, 24), draw: (g) => enginePart(g, 1792, 938, 24) },
  // Garaje: neumáticos, banco al fondo, bidones de aceite y carro de herramientas
  { room: 'vehicles', solid: C(448, 1296, 18), draw: (g) => tires(g, 448, 1296, 18) },
  { room: 'vehicles', solid: C(448, 1336, 18), draw: (g) => tires(g, 448, 1336, 18) },
  { room: 'vehicles', solid: R(600, 1556, 230, 34), draw: (g) => workbench(g, 600, 1556, 230, 34) },
  { room: 'vehicles', solid: C(1004, 1560, 15), draw: (g) => barrel(g, 1004, 1560, 15, '#1f2937', '#f97316') },
  { room: 'vehicles', solid: C(1038, 1548, 15), draw: (g) => barrel(g, 1038, 1548, 15, '#334155', '#f97316') },
  { room: 'vehicles', solid: R(880, 1182, 54, 34), draw: (g) => toolCart(g, 880, 1182, 54, 34) },
  // Hangar de robots: puestos de carga, consola de diagnóstico y estantería de recambios
  ...[0, 1, 2, 3].map((i) => ({ room: 'robots', solid: R(1620 + i * 150, 1554, 84, 36), draw: (g) => dock(g, 1620 + i * 150, 1554, 84, 36, i % 2 === 0) })),
  { room: 'robots', solid: R(2002, 1180, 110, 36), draw: (g) => consoleDesk(g, 2002, 1180, 110, 36, '#14b8a6') },
  { room: 'robots', solid: R(2264, 1400, 30, 150), draw: (g) => shelf(g, 2264, 1400, 30, 150, ['#14b8a6', '#94a3b8', '#facc15']) },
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
