// Interior de la base lunar: una nave espacial blanca con salas, pasillos y puertas.
// Solo se puede andar por el suelo (salas, pasillos y puertas); las paredes bloquean.
// Cada sala tiene una plataforma: al pisarla se abre lo que se compra allí.
import { TOOLS } from './config'
import { drawTool } from './tools'
import { VEHICLES, drawVehicle } from './vehicles'
import { ROBOTS, drawRobot } from './robots'
import { WEAPONS, drawWeapon } from './aliens'
import { PARTS, drawPart } from './parts'

export const IW = 2000
export const IH = 1440
export const ENTRY = { x: 1000, y: 1330 } // donde apareces al entrar (en la esclusa)
const EXIT_Y = IH - 30 // al bajar de aquí sales a la Luna

// Salas (suelo), color de acento y plataforma
export const ROOMS = [
  { id: 'upgrades', name: 'Laboratorio', sub: 'Mejoras', x: 100, y: 100, w: 560, h: 360, color: '#f59e0b', px: 380, py: 330 },
  { id: 'tools', name: 'Taller', sub: 'Herramientas', x: 780, y: 100, w: 440, h: 360, color: '#a855f7', px: 1000, py: 360 },
  { id: 'weapons', name: 'Armería', sub: 'Armas', x: 1340, y: 100, w: 560, h: 360, color: '#ef4444', px: 1620, py: 360 },
  { id: 'heal', name: 'Dormitorio', sub: 'Enfermería: recupera vida', x: 100, y: 670, w: 560, h: 210, color: '#22c55e', px: 560, py: 775 },
  { id: 'tolva', name: 'Tolva', sub: 'Descarga el polvo', x: 780, y: 670, w: 440, h: 210, color: '#0ea5e9', px: 1000, py: 800 },
  { id: 'super', name: 'Hangar secreto', sub: 'Supernave', x: 1340, y: 670, w: 560, h: 210, color: '#8b5cf6', px: 1820, py: 775 },
  { id: 'vehicles', name: 'Garaje', sub: 'Vehículos', x: 100, y: 1090, w: 760, h: 250, color: '#f43f5e', px: 790, py: 1220 },
  { id: 'robots', name: 'Hangar de robots', sub: 'Robots', x: 1140, y: 1090, w: 760, h: 250, color: '#14b8a6', px: 1210, py: 1220 },
]
// Pasillos, esclusa de entrada y puertas (huecos en las paredes)
const HALLS = [
  { x: 100, y: 520, w: 1800, h: 90 },
  { x: 100, y: 940, w: 1800, h: 90 },
  { x: 920, y: 1090, w: 160, h: 360, airlock: true },
]
const DOORS = [
  // salas de arriba ↔ pasillo 1
  { x: 330, y: 460, w: 100, h: 60 }, { x: 950, y: 460, w: 100, h: 60 }, { x: 1570, y: 460, w: 100, h: 60 },
  // pasillo 1 ↔ salas del medio
  { x: 330, y: 610, w: 100, h: 60 }, { x: 950, y: 610, w: 100, h: 60 }, { x: 1570, y: 610, w: 100, h: 60 },
  // salas del medio ↔ pasillo 2
  { x: 330, y: 880, w: 100, h: 60 }, { x: 950, y: 880, w: 100, h: 60 }, { x: 1570, y: 880, w: 100, h: 60 },
  // pasillo 2 ↔ garaje, esclusa y hangar de robots
  { x: 420, y: 1030, w: 120, h: 60 }, { x: 920, y: 1030, w: 160, h: 60 }, { x: 1460, y: 1030, w: 120, h: 60 },
]
const FLOOR = [...ROOMS, ...HALLS, ...DOORS]
export const PAD_R = 44
// dónde va el cartel con el nombre de cada sala (centro)
const SIGN_AT = {
  upgrades: [300, 215], tools: [1000, 280], weapons: [1620, 280], heal: [560, 696],
  tolva: [880, 700], super: [1700, 696], vehicles: [480, 1140], robots: [1215, 1130],
}
const BODY = 14 // radio del barrendero para chocar con las paredes

// ¿Se puede estar en (x, y)? (el cuerpo entero tiene que caber en algún trozo de suelo)
export function canWalk(x, y) {
  return FLOOR.some((f) => x - BODY >= f.x && x + BODY <= f.x + f.w && y - BODY >= f.y && y + BODY <= f.y + f.h)
    || DOORS.some((d) => x >= d.x + BODY && x <= d.x + d.w - BODY && y >= d.y - BODY && y <= d.y + d.h + BODY)
}
export const isExit = (x, y) => y > EXIT_Y && x > 920 && x < 1080

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, r)) } // radio nunca negativo
const shadow = (g, fn) => { g.save(); g.fillStyle = 'rgba(15,23,42,0.18)'; g.translate(5, 7); fn(); g.restore() }

// ---------------------------------------------------------------- parte fija (se dibuja una vez)
export function renderInterior() {
  const c = document.createElement('canvas')
  c.width = IW
  c.height = IH
  const g = c.getContext('2d')
  // espacio exterior con estrellas
  g.fillStyle = '#020617'
  g.fillRect(0, 0, IW, IH)
  g.fillStyle = '#fff'
  for (let i = 0; i < 160; i++) { const s = Math.sin(i * 91.7) * 43758.5; const r = s - Math.floor(s); circle(g, r * IW, ((s * 7) % 1 + 1) % 1 * IH, 0.6 + r * 1.4); g.fill() }
  // casco blanco
  const hull = g.createLinearGradient(0, 0, 0, IH)
  hull.addColorStop(0, '#f8fafc'); hull.addColorStop(1, '#e2e8f0')
  g.fillStyle = hull
  rr(g, 40, 40, IW - 80, IH - 120, 70); g.fill()
  rr(g, 880, IH - 200, 240, 200, 30); g.fill()
  // juntas de los paneles del casco
  g.strokeStyle = 'rgba(148,163,184,0.35)'; g.lineWidth = 2
  for (let x = 160; x < IW - 80; x += 160) { g.beginPath(); g.moveTo(x, 44); g.lineTo(x, 96); g.stroke(); g.beginPath(); g.moveTo(x, IH - 124); g.lineTo(x, IH - 84); g.stroke() }
  // franja de acento azul alrededor
  g.strokeStyle = '#38bdf8'; g.lineWidth = 6
  rr(g, 56, 56, IW - 112, IH - 152, 58); g.stroke()
  // ojos de buey en el casco
  for (let x = 220; x < IW - 100; x += 260) porthole(g, x, 70)
  for (const y of [300, 760]) { porthole(g, 70, y); porthole(g, IW - 70, y) }

  // suelos
  for (const h of HALLS) floor(g, h, '#e2e8f0', '#cbd5e1')
  for (const r of ROOMS) roomFloor(g, r)
  for (const d of DOORS) floor(g, d, '#e2e8f0', '#cbd5e1')
  // paredes interiores: sombra donde el suelo toca la pared
  g.strokeStyle = 'rgba(100,116,139,0.55)'; g.lineWidth = 4
  for (const f of [...ROOMS, ...HALLS]) { rr(g, f.x, f.y, f.w, f.h, 16); g.stroke() }
  // marcos de las puertas (correderas abiertas)
  for (const d of DOORS) doorFrame(g, d)
  // pasillos: línea guía y luces del suelo
  for (const h of HALLS.slice(0, 2)) {
    g.strokeStyle = 'rgba(56,189,248,0.6)'; g.lineWidth = 3; g.setLineDash([24, 18])
    g.beginPath(); g.moveTo(h.x + 30, h.y + h.h / 2); g.lineTo(h.x + h.w - 30, h.y + h.h / 2); g.stroke(); g.setLineDash([])
    for (let x = h.x + 60; x < h.x + h.w; x += 120) for (const y of [h.y + 10, h.y + h.h - 10]) { g.fillStyle = '#7dd3fc'; circle(g, x, y, 4); g.fill() }
  }
  // esclusa de entrada
  const al = HALLS[2]
  g.fillStyle = 'rgba(250,204,21,0.25)'
  for (let y = al.y + 20; y < al.y + al.h; y += 40) { g.beginPath(); g.moveTo(al.x + 10, y); g.lineTo(al.x + 40, y - 20); g.lineTo(al.x + 40, y); g.lineTo(al.x + 10, y + 20); g.fill(); g.beginPath(); g.moveTo(al.x + al.w - 10, y); g.lineTo(al.x + al.w - 40, y - 20); g.lineTo(al.x + al.w - 40, y); g.lineTo(al.x + al.w - 10, y + 20); g.fill() }
  g.fillStyle = '#94a3b8'
  g.fillRect(al.x - 20, IH - 70, 40, 16); g.fillRect(al.x + al.w - 20, IH - 70, 40, 16)
  g.font = '700 18px Fredoka, system-ui'; g.textAlign = 'center'; g.fillStyle = '#16a34a'
  g.fillText('▼ SALIDA A LA LUNA ▼', 1000, IH - 80)

  // señales en los pasillos encima de cada puerta
  const signs = [[380, 'Laboratorio'], [1000, 'Taller'], [1620, 'Armería']]
  for (const [x, t] of signs) sign(g, x, 540, '▲ ' + t)
  for (const [x, t] of [[380, 'Dormitorio'], [1000, 'Tolva'], [1620, 'Hangar secreto']]) sign(g, x, 590, '▼ ' + t)
  for (const [x, t] of [[480, 'Garaje'], [1520, 'Robots']]) sign(g, x, 1012, '▼ ' + t)

  furniture(g)
  hallDetails(g)
  // carteles de las salas (encima de los muebles)
  for (const r of ROOMS) {
    g.font = '700 22px Fredoka, system-ui'
    const w = Math.max(g.measureText(r.name.toUpperCase()).width, (g.font = '600 13px Fredoka, system-ui', g.measureText(r.sub).width)) + 40
    const [cx, cy] = SIGN_AT[r.id]
    const x = cx - w / 2, y = cy - 24
    g.fillStyle = 'rgba(255,255,255,0.92)'; rr(g, x, y, w, 48, 12); g.fill()
    g.strokeStyle = r.color; g.lineWidth = 3; g.stroke()
    g.textAlign = 'center'
    g.font = '700 22px Fredoka, system-ui'; g.fillStyle = r.color
    g.fillText(r.name.toUpperCase(), x + w / 2, y + 24)
    g.font = '600 13px Fredoka, system-ui'; g.fillStyle = '#475569'
    g.fillText(r.sub, x + w / 2, y + 41)
  }
  return c
}

function porthole(g, x, y) {
  g.fillStyle = '#94a3b8'; circle(g, x, y, 20); g.fill()
  const s = g.createRadialGradient(x - 5, y - 5, 2, x, y, 15)
  s.addColorStop(0, '#1e293b'); s.addColorStop(1, '#020617')
  g.fillStyle = s; circle(g, x, y, 15); g.fill()
  g.fillStyle = '#fff'; circle(g, x + 4, y - 3, 1.2); g.fill(); circle(g, x - 6, y + 4, 0.8); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.35)'; g.beginPath(); g.ellipse(x - 6, y - 7, 6, 3, -0.6, 0, Math.PI * 2); g.fill()
}

// Suelo propio de cada sala (dibujo recortado a la sala)
function roomFloor(g, r) {
  const { x, y, w, h } = r
  g.save()
  rr(g, x, y, w, h, 16); g.clip()
  const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke() }
  if (r.id === 'upgrades') { // laboratorio: baldosas hexagonales blancas
    g.fillStyle = '#f8fafc'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#dbe3ee'; g.lineWidth = 2
    const S = 26
    for (let j = 0; j * S * 1.5 < h + S; j++) for (let i = 0; i * S * 1.732 < w + S; i++) {
      const cx = x + i * S * 1.732 + (j % 2) * S * 0.866, cy = y + j * S * 1.5
      g.beginPath(); for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + (k * Math.PI) / 3; g[k ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * S, cy + Math.sin(a) * S) } g.closePath(); g.stroke()
    }
  } else if (r.id === 'tools') { // taller: chapa de diamante
    g.fillStyle = '#cbd5e1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#94a3b8'; g.lineWidth = 3; g.lineCap = 'round'
    for (let j = 0; j < h; j += 18) for (let i = 0; i < w; i += 18) { const o = (j / 18) % 2 ? 9 : 0; if (((i + j) / 18) % 2) line(x + i + o, y + j, x + i + o + 6, y + j + 6); else line(x + i + o + 6, y + j, x + i + o, y + j + 6) }
    g.lineCap = 'butt'
  } else if (r.id === 'weapons') { // armería: rejilla oscura
    g.fillStyle = '#334155'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#1e293b'; g.lineWidth = 3
    for (let i = 0; i < w; i += 10) line(x + i, y, x + i, y + h)
    g.strokeStyle = '#475569'; g.lineWidth = 6
    for (let j = 0; j < h; j += 60) line(x, y + j, x + w, y + j)
  } else if (r.id === 'heal') { // dormitorio: moqueta a rayas
    g.fillStyle = '#e7d8c9'; g.fillRect(x, y, w, h)
    g.fillStyle = '#dcc8b4'; for (let i = 0; i < w; i += 28) g.fillRect(x + i, y, 14, h)
  } else if (r.id === 'tolva') { // tolva: rejilla de desagüe
    g.fillStyle = '#cbd5e1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#94a3b8'; g.lineWidth = 2
    for (let i = 0; i < w; i += 20) line(x + i, y, x + i, y + h)
    for (let j = 0; j < h; j += 20) line(x, y + j, x + w, y + j)
  } else if (r.id === 'super') { // hangar secreto: malla morada
    g.fillStyle = '#ede9fe'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#ddd6fe'; g.lineWidth = 2
    for (let k = -h; k < w + h; k += 30) { line(x + k, y, x + k + h, y + h); line(x + k + h, y, x + k, y + h) }
  } else if (r.id === 'vehicles') { // garaje: hormigón con juntas y manchas
    g.fillStyle = '#d6d3d1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#a8a29e'; g.lineWidth = 2
    for (let i = 0; i < w; i += 125) line(x + i, y, x + i, y + h)
    for (let j = 0; j < h; j += 125) line(x, y + j, x + w, y + j)
    g.fillStyle = 'rgba(68,64,60,0.12)'
    for (const [sx, sy, sw, sh] of [[160, 60, 70, 30], [470, 160, 50, 22], [620, 70, 40, 18]]) { g.beginPath(); g.ellipse(x + sx, y + sy, sw, sh, 0.4, 0, Math.PI * 2); g.fill() }
  } else { // hangar de robots: rejilla turquesa
    g.fillStyle = '#ccfbf1'; g.fillRect(x, y, w, h)
    g.strokeStyle = '#99f6e4'; g.lineWidth = 2
    for (let i = 0; i < w; i += 16) line(x + i, y, x + i, y + h)
  }
  // franja de color de la sala junto a la pared de arriba
  g.fillStyle = r.color; g.fillRect(x, y, w, 6)
  g.restore()
}

// Cables, rejillas, extintores, máquina expendedora, plantas y carteles en los pasillos
function hallDetails(g) {
  for (const h of HALLS.slice(0, 2)) {
    // cables por el borde de arriba
    g.strokeStyle = '#475569'; g.lineWidth = 3
    for (let k = 0; k < 2; k++) { g.beginPath(); g.moveTo(h.x + 20, h.y + 6 + k * 5); for (let xx = h.x + 20; xx < h.x + h.w - 20; xx += 120) g.quadraticCurveTo(xx + 60, h.y + 12 + k * 5, xx + 120, h.y + 6 + k * 5); g.stroke() }
    // rejillas de ventilación en el suelo
    for (let xx = h.x + 700; xx < h.x + h.w - 100; xx += 460) {
      g.fillStyle = '#94a3b8'; g.fillRect(xx, h.y + h.h - 30, 50, 18)
      g.strokeStyle = '#475569'; g.lineWidth = 2; for (let k = 0; k < 6; k++) { g.beginPath(); g.moveTo(xx + 5 + k * 8, h.y + h.h - 28); g.lineTo(xx + 5 + k * 8, h.y + h.h - 14); g.stroke() }
    }
  }
  // extintores junto a las puertas del pasillo 1
  for (const xx of [300, 920, 1540]) {
    g.fillStyle = '#dc2626'; g.fillRect(xx - 14, 528, 12, 22)
    g.fillStyle = '#111827'; g.fillRect(xx - 12, 524, 8, 5)
  }
  // máquina expendedora y planta al final del pasillo 2
  g.fillStyle = 'rgba(15,23,42,0.2)'; g.fillRect(1826, 952, 60, 76)
  g.fillStyle = '#ef4444'; g.fillRect(1820, 946, 60, 72)
  g.fillStyle = '#0f172a'; g.fillRect(1826, 952, 36, 48)
  const cols = ['#facc15', '#22c55e', '#38bdf8', '#f472b6']
  for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { g.fillStyle = cols[(i + j) % 4]; g.fillRect(1829 + j * 11, 956 + i * 11, 8, 7) }
  g.fillStyle = '#fca5a5'; g.fillRect(1866, 956, 10, 20)
  g.fillStyle = '#78350f'; g.fillRect(118, 952, 34, 28)
  g.fillStyle = '#16a34a'
  for (let k = 0; k < 7; k++) { const a = -Math.PI / 2 + (k - 3) * 0.4; g.beginPath(); g.moveTo(135, 960); g.lineTo(135 + Math.cos(a - 0.15) * 34, 960 + Math.sin(a - 0.15) * 34); g.lineTo(135 + Math.cos(a + 0.15) * 34, 960 + Math.sin(a + 0.15) * 34); g.closePath(); g.fill() }
  // carteles en la pared de arriba del casco
  const poster = (x, text, c) => {
    g.fillStyle = '#0f172a'; g.fillRect(x, 50, 120, 36)
    g.fillStyle = c; g.fillRect(x, 50, 6, 36)
    g.font = '700 11px "Chakra Petch", system-ui'; g.textAlign = 'left'; g.fillStyle = '#e2e8f0'
    g.fillText(text[0], x + 14, 66); g.fillStyle = '#94a3b8'; g.fillText(text[1], x + 14, 80)
  }
  poster(550, ['¡CASCO SIEMPRE!', 'Normas de seguridad'], '#facc15')
  poster(1070, ['FLOTA DE LIMPIEZA', 'Estación B-07'], '#38bdf8')
}

function floor(g, f, a, b) {
  g.fillStyle = a
  rr(g, f.x, f.y, f.w, f.h, 16); g.fill()
  g.save()
  rr(g, f.x, f.y, f.w, f.h, 16); g.clip()
  g.strokeStyle = b; g.lineWidth = 2
  for (let x = f.x; x < f.x + f.w; x += 50) { g.beginPath(); g.moveTo(x, f.y); g.lineTo(x, f.y + f.h); g.stroke() }
  for (let y = f.y; y < f.y + f.h; y += 50) { g.beginPath(); g.moveTo(f.x, y); g.lineTo(f.x + f.w, y); g.stroke() }
  g.restore()
}

function doorFrame(g, d) {
  g.fillStyle = '#64748b'
  const vertical = d.h < d.w // puerta en una pared horizontal
  if (vertical) {
    g.fillRect(d.x - 10, d.y, 10, d.h); g.fillRect(d.x + d.w, d.y, 10, d.h)
    g.fillStyle = '#38bdf8'; g.fillRect(d.x - 4, d.y + 8, 3, d.h - 16); g.fillRect(d.x + d.w + 1, d.y + 8, 3, d.h - 16)
  }
}

function sign(g, x, y, text) {
  g.font = '700 13px Fredoka, system-ui'; g.textAlign = 'center'
  const w = g.measureText(text).width + 16
  g.fillStyle = 'rgba(15,23,42,0.75)'; rr(g, x - w / 2, y - 12, w, 22, 11); g.fill()
  g.fillStyle = '#e0f2fe'; g.fillText(text, x, y + 4)
}

// Mostrador blanco con canto azul
function counter(g, x, y, w, h) {
  shadow(g, () => { rr(g, x, y, w, h, 8); g.fill() })
  g.fillStyle = '#ffffff'; rr(g, x, y, w, h, 8); g.fill()
  g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.stroke()
  g.fillStyle = '#7dd3fc'; g.fillRect(x + 4, y + h - 6, w - 8, 3)
}

function bed(g, x, y, color) {
  shadow(g, () => { rr(g, x, y, 80, 150, 12); g.fill() })
  g.fillStyle = '#e2e8f0'; rr(g, x, y, 80, 150, 12); g.fill()
  g.fillStyle = '#fff'; rr(g, x + 8, y + 8, 64, 32, 10); g.fill() // almohada
  g.fillStyle = color; rr(g, x + 4, y + 50, 72, 96, 10); g.fill() // manta
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 2
  g.beginPath(); g.moveTo(x + 4, y + 66); g.lineTo(x + 76, y + 66); g.stroke()
}

function crate(g, x, y, s, color) {
  shadow(g, () => { rr(g, x, y, s, s, 4); g.fill() })
  g.fillStyle = color; rr(g, x, y, s, s, 4); g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2
  g.strokeRect(x + 4, y + 4, s - 8, s - 8)
  g.beginPath(); g.moveTo(x + 4, y + 4); g.lineTo(x + s - 4, y + s - 4); g.stroke()
}

function furniture(g) {
  // ---- Laboratorio: mostradores con pantallas y matraces, mesa holográfica, taburetes
  counter(g, 130, 80 + 30, 500, 50)
  for (let i = 0; i < 4; i++) {
    g.fillStyle = '#0f172a'; rr(g, 150 + i * 120, 104, 80, 30, 4); g.fill()
    g.fillStyle = ['#38bdf8', '#4ade80', '#f472b6', '#facc15'][i]; rr(g, 156 + i * 120, 108, 68, 20, 2); g.fill()
  }
  counter(g, 130, 380, 160, 50)
  for (let i = 0; i < 4; i++) { g.fillStyle = ['#22d3ee', '#a3e635', '#f472b6', '#facc15'][i]; circle(g, 152 + i * 36, 404, 10); g.fill(); g.fillStyle = 'rgba(255,255,255,0.7)'; circle(g, 149 + i * 36, 400, 3); g.fill() }
  shadow(g, () => { circle(g, 560, 260, 60); g.fill() })
  g.fillStyle = '#e2e8f0'; circle(g, 560, 260, 60); g.fill()
  g.fillStyle = 'rgba(56,189,248,0.35)'; circle(g, 560, 260, 48); g.fill()
  g.strokeStyle = '#38bdf8'; g.lineWidth = 2; circle(g, 560, 260, 30); g.stroke(); circle(g, 560, 260, 14); g.stroke()
  for (const [x, y] of [[480, 220], [480, 300], [640, 220]]) { g.fillStyle = '#94a3b8'; circle(g, x, y, 13); g.fill(); g.fillStyle = '#f8fafc'; circle(g, x, y, 9); g.fill() }

  // ---- Taller: banco de trabajo, panel de herramientas (dinámico), caja de herramientas y cajas
  g.fillStyle = '#cbd5e1'; rr(g, 800, 105, 400, 90, 10); g.fill() // panel perforado
  g.fillStyle = 'rgba(71,85,105,0.5)'
  for (let x = 812; x < 1195; x += 18) for (let y = 115; y < 190; y += 18) { circle(g, x, y, 2); g.fill() }
  counter(g, 800, 215, 400, 40)
  shadow(g, () => { rr(g, 1110, 380, 70, 50, 6); g.fill() })
  g.fillStyle = '#dc2626'; rr(g, 1110, 380, 70, 50, 6); g.fill()
  g.fillStyle = '#991b1b'; g.fillRect(1110, 398, 70, 4); g.fillStyle = '#e5e7eb'; rr(g, 1135, 372, 20, 10, 3); g.fill()
  crate(g, 810, 380, 50, '#d97706'); crate(g, 820, 330, 40, '#b45309')

  // ---- Armería: taquillas de armas (las armas se dibujan aparte) y diana
  for (let i = 0; i < 5; i++) {
    const x = 1370 + i * 102
    shadow(g, () => { rr(g, x, 110, 92, 130, 6); g.fill() })
    g.fillStyle = '#475569'; rr(g, x, 110, 92, 130, 6); g.fill()
    g.fillStyle = '#334155'; rr(g, x + 6, 116, 80, 118, 4); g.fill()
    g.fillStyle = '#94a3b8'; g.fillRect(x + 80, 165, 4, 18)
  }
  for (const [r, c] of [[44, '#ef4444'], [32, '#fff'], [20, '#ef4444'], [8, '#fff']]) { g.fillStyle = c; circle(g, 1840, 380, r); g.fill() }

  // ---- Dormitorio / enfermería: camas, escáner médico, mesilla y planta
  bed(g, 120, 700, '#60a5fa'); bed(g, 220, 700, '#f472b6'); bed(g, 320, 700, '#a3e635')
  g.fillStyle = '#fff'; rr(g, 410, 700, 40, 40, 6); g.fill(); g.fillStyle = '#fde68a'; circle(g, 430, 720, 9); g.fill()
  shadow(g, () => { rr(g, 470, 820, 70, 50, 10); g.fill() })
  g.fillStyle = '#f8fafc'; rr(g, 470, 820, 70, 50, 10); g.fill()
  g.fillStyle = '#ef4444'; g.fillRect(498, 828, 14, 34); g.fillRect(488, 838, 34, 14)
  g.fillStyle = '#92400e'; circle(g, 630, 850, 16); g.fill()
  g.fillStyle = '#16a34a'; for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.ellipse(630 + Math.cos(a) * 12, 850 + Math.sin(a) * 12, 12, 6, a, 0, Math.PI * 2); g.fill() }

  // ---- Tolva: máquina con tuberías y cinta transportadora
  g.strokeStyle = '#94a3b8'; g.lineWidth = 14
  g.beginPath(); g.moveTo(1000, 690); g.lineTo(1000, 740); g.stroke()
  g.beginPath(); g.moveTo(800, 700); g.lineTo(900, 700); g.lineTo(940, 760); g.stroke()
  g.fillStyle = '#334155'; rr(g, 1080, 700, 120, 40, 8); g.fill()
  g.strokeStyle = '#64748b'; g.lineWidth = 2
  for (let x = 1090; x < 1200; x += 14) { g.beginPath(); g.moveTo(x, 702); g.lineTo(x, 738); g.stroke() }
  shadow(g, () => { circle(g, 1000, 800, 66); g.fill() })
  g.fillStyle = '#e2e8f0'; circle(g, 1000, 800, 66); g.fill()
  g.strokeStyle = '#0ea5e9'; g.lineWidth = 6; circle(g, 1000, 800, 66); g.stroke()

  // ---- Hangar secreto: plataforma de lanzamiento
  g.fillStyle = '#1e1b4b'; circle(g, 1560, 775, 92); g.fill()
  g.strokeStyle = '#a78bfa'; g.lineWidth = 3; g.setLineDash([10, 8]); circle(g, 1560, 775, 92); g.stroke(); g.setLineDash([])
  g.strokeStyle = 'rgba(250,204,21,0.6)'; g.lineWidth = 4
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + 0.78; g.beginPath(); g.moveTo(1560 + Math.cos(a) * 70, 775 + Math.sin(a) * 70); g.lineTo(1560 + Math.cos(a) * 88, 775 + Math.sin(a) * 88); g.stroke() }
  crate(g, 1370, 700, 44, '#6d28d9'); crate(g, 1370, 820, 40, '#7c3aed')

  // ---- Garaje: plazas con cargadores, neumáticos y mancha de aceite
  for (let i = 0; i < 4; i++) {
    const x = 130 + i * 150
    g.strokeStyle = '#facc15'; g.lineWidth = 4
    g.beginPath(); g.moveTo(x, 1320); g.lineTo(x, 1130); g.moveTo(x + 140, 1320); g.lineTo(x + 140, 1130); g.stroke()
    g.fillStyle = '#334155'; rr(g, x + 50, 1102, 40, 22, 5); g.fill()
    g.fillStyle = '#4ade80'; circle(g, x + 70, 1113, 4); g.fill()
  }
  g.fillStyle = 'rgba(15,23,42,0.18)'; g.beginPath(); g.ellipse(320, 1290, 40, 14, 0.3, 0, Math.PI * 2); g.fill()
  for (const [x, y] of [[760, 1120], [790, 1140], [760, 1150]]) { g.fillStyle = '#111827'; circle(g, x, y, 16); g.fill(); g.fillStyle = '#475569'; circle(g, x, y, 7); g.fill() }

  // ---- Hangar de robots: estaciones de carga con cables
  for (let i = 0; i < 4; i++) {
    const x = 1320 + i * 145
    g.fillStyle = '#ccfbf1'; rr(g, x, 1120, 130, 200, 14); g.fill()
    g.strokeStyle = '#14b8a6'; g.lineWidth = 3; rr(g, x, 1120, 130, 200, 14); g.stroke()
    g.fillStyle = '#334155'; rr(g, x + 45, 1100, 40, 24, 5); g.fill()
    g.strokeStyle = '#0f172a'; g.lineWidth = 3
    g.beginPath(); g.moveTo(x + 65, 1124); g.quadraticCurveTo(x + 95, 1160, x + 65, 1180); g.stroke()
  }
}

// ---------------------------------------------------------------- parte que cambia
// Plataformas que brillan y lo que ya tienes (herramientas, armas, vehículos, robots, piezas)
export function drawInteriorDynamic(g, s, t, pad) {
  for (const r of ROOMS) drawPad(g, r, t, pad === r.id)
  // Taller: herramientas colgadas en el panel (las que no tienes, en sombra)
  TOOLS.forEach((tl, i) => {
    g.save()
    if (i > s.lv.size) g.globalAlpha = 0.25
    drawTool(g, tl.id, 830 + i * 35, 150, Math.min(12, tl.r), -Math.PI / 2 - 0.8, false, t)
    g.restore()
  })
  // Armería: un arma en cada taquilla
  WEAPONS.slice(1).forEach((w, i) => {
    g.save()
    if (i + 1 > (s.lv.gun || 0)) g.globalAlpha = 0.25
    drawWeapon(g, w.id, 1416 + i * 102, 175, -Math.PI / 2, 1.6)
    g.restore()
  })
  // Garaje: vehículos aparcados (4 plazas; la supernave va en el hangar secreto)
  // (caben 4: se aparcan los 4 mejores que tengas)
  VEHICLES.filter((v, i) => v.w && !v.special && i <= (s.lv.veh || 0))
    .slice(-4)
    .forEach((v, i) => drawVehicle(g, v.id, 200 + i * 150, 1240, -Math.PI / 2, 0, false))
  // Hangar de robots: robots en sus estaciones de carga
  s.bays.forEach((b, i) => {
    if (b.model < 0) return
    const m = ROBOTS[b.model]
    const scale = Math.min(1, 50 / m.r)
    g.save()
    g.translate(1385 + i * 145, 1230)
    g.scale(scale, scale)
    drawRobot(g, m.id, 0, 0, m.r, -Math.PI / 2, t)
    g.restore()
  })
  // Hangar secreto: piezas encontradas sobre la plataforma, o la supernave
  if (s.superShip) drawVehicle(g, 'super', 1560, 775, -Math.PI / 2, t, false)
  else
    PARTS.forEach((pt, i) => {
      const a = (i / PARTS.length) * Math.PI * 2
      g.save()
      if (!s.parts.includes(pt.id)) g.globalAlpha = 0.18
      drawPart(g, pt.id, 1560 + Math.cos(a) * 58, 775 + Math.sin(a) * 58, t)
      g.restore()
    })
}

// Icono de cada sala (trazos simples, sin emojis)
function glyph(g, id, c) {
  g.strokeStyle = c; g.fillStyle = c; g.lineWidth = 4; g.lineCap = 'round'; g.lineJoin = 'round'
  const P = (pts) => { g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x, y)) }
  if (id === 'upgrades') { P([[-6, -14], [-6, -4], [-14, 12], [14, 12], [6, -4], [6, -14]]); g.stroke(); P([[-10, 4], [10, 4]]); g.stroke() }
  else if (id === 'tools') { P([[-12, 12], [6, -6]]); g.stroke(); g.beginPath(); g.arc(9, -9, 7, 0.6, Math.PI * 1.9); g.stroke() }
  else if (id === 'weapons') { g.beginPath(); g.arc(0, 0, 11, 0, Math.PI * 2); g.stroke(); P([[0, -17], [0, -6]]); g.stroke(); P([[0, 6], [0, 17]]); g.stroke(); P([[-17, 0], [-6, 0]]); g.stroke(); P([[6, 0], [17, 0]]); g.stroke() }
  else if (id === 'heal') { g.fillRect(-4, -14, 8, 28); g.fillRect(-14, -4, 28, 8) }
  else if (id === 'tolva') { P([[0, -14], [0, 10]]); g.stroke(); P([[-10, 2], [0, 12], [10, 2]]); g.stroke() }
  else if (id === 'super') { P([...Array.from({ length: 10 }, (_, k) => { const a = -Math.PI / 2 + (k * Math.PI) / 5, rr = k % 2 ? 7 : 16; return [Math.cos(a) * rr, Math.sin(a) * rr] })]); g.closePath(); g.fill() }
  else if (id === 'vehicles') { g.beginPath(); g.arc(0, 0, 13, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill(); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; P([[Math.cos(a) * 4, Math.sin(a) * 4], [Math.cos(a) * 13, Math.sin(a) * 13]]); g.stroke() } }
  else if (id === 'robots') { g.strokeRect(-11, -8, 22, 18); P([[0, -8], [0, -15]]); g.stroke(); g.fillRect(-6, -2, 4, 4); g.fillRect(2, -2, 4, 4) }
  g.lineCap = 'butt'
}

// Placa de suelo para comprar: metal con franjas de peligro, icono de la sala y luces
function drawPad(g, r, t, on) {
  const S = PAD_R * 2
  g.save()
  g.translate(r.px, r.py)
  // sombra y marco con franjas
  g.fillStyle = 'rgba(15,23,42,0.25)'; g.fillRect(-S / 2 + 4, -S / 2 + 6, S, S)
  g.save()
  g.beginPath(); g.rect(-S / 2, -S / 2, S, S); g.clip()
  for (let k = -S; k < S; k += 14) { g.fillStyle = (k / 14) % 2 ? '#111827' : '#facc15'; g.beginPath(); g.moveTo(k, -S / 2); g.lineTo(k + 7, -S / 2); g.lineTo(k + 7 + S, S / 2); g.lineTo(k + S, S / 2); g.fill() }
  g.restore()
  // placa interior
  const inner = S - 16
  const plate = g.createLinearGradient(0, -inner / 2, 0, inner / 2)
  plate.addColorStop(0, on ? r.color : '#e2e8f0'); plate.addColorStop(1, on ? r.color : '#94a3b8')
  g.fillStyle = plate
  g.fillRect(-inner / 2, -inner / 2, inner, inner)
  g.strokeStyle = '#334155'; g.lineWidth = 2; g.strokeRect(-inner / 2, -inner / 2, inner, inner)
  // tornillos
  g.fillStyle = '#475569'
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { g.beginPath(); g.arc(x * (inner / 2 - 6), y * (inner / 2 - 6), 2.5, 0, Math.PI * 2); g.fill() }
  glyph(g, r.id, on ? '#fff' : r.color)
  // luz de estado que parpadea
  const p = 0.5 + 0.5 * Math.sin(t * 4 + r.px)
  g.fillStyle = on ? '#4ade80' : `rgba(250,204,21,${0.4 + p * 0.6})`
  g.fillRect(-10, inner / 2 - 7, 20, 4)
  g.restore()
}

// Plataforma que pisa el jugador (o null)
export function padAt(x, y) {
  const r = ROOMS.find((q) => Math.abs(x - q.px) < PAD_R && Math.abs(y - q.py) < PAD_R)
  return r ? r.id : null
}
