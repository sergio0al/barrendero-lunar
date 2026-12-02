// Interior de la base lunar (vista desde arriba). Cada sala tiene una plataforma:
// al pisarla se abre lo que se compra allí.
import { TOOLS } from './config'
import { drawTool } from './tools'
import { VEHICLES, drawVehicle } from './vehicles'
import { ROBOTS, drawRobot } from './robots'
import { WEAPONS, drawWeapon } from './aliens'
import { PARTS, drawPart } from './parts'

export const IW = 1800
export const IH = 1200
export const DOOR = { x: IW / 2, w: 140 } // puerta de salida (pared de abajo)
export const ENTRY = { x: IW / 2, y: IH - 120 } // donde apareces al entrar

// Salas: rectángulo, color, plataforma (px, py) y qué abre
export const ROOMS = [
  { id: 'upgrades', name: 'Laboratorio', sub: 'Mejoras', x: 70, y: 70, w: 560, h: 380, color: '#f59e0b', px: 350, py: 360 },
  { id: 'tools', name: 'Taller', sub: 'Herramientas', x: 660, y: 70, w: 480, h: 380, color: '#a855f7', px: 900, py: 360 },
  { id: 'weapons', name: 'Armería', sub: 'Armas', x: 1170, y: 70, w: 560, h: 380, color: '#ef4444', px: 1450, py: 360 },
  { id: 'super', name: 'Hangar secreto', sub: 'Supernave', x: 70, y: 480, w: 520, h: 250, color: '#8b5cf6', px: 470, py: 605 },
  { id: 'tolva', name: 'Tolva', sub: 'Descarga el polvo', x: 740, y: 500, w: 320, h: 210, color: '#0ea5e9', px: 900, py: 605 },
  { id: 'heal', name: 'Enfermería', sub: 'Recupera vida', x: 1210, y: 480, w: 520, h: 250, color: '#22c55e', px: 1330, py: 605 },
  { id: 'vehicles', name: 'Garaje', sub: 'Vehículos', x: 70, y: 760, w: 690, h: 370, color: '#f43f5e', px: 600, py: 860 },
  { id: 'robots', name: 'Hangar de robots', sub: 'Robots', x: 1040, y: 760, w: 690, h: 370, color: '#14b8a6', px: 1200, py: 860 },
]
export const PAD_R = 44

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r) }

// Suelo, paredes y salas (no cambia: se dibuja una vez en un lienzo aparte)
export function renderInterior() {
  const c = document.createElement('canvas')
  c.width = IW
  c.height = IH
  const g = c.getContext('2d')
  // suelo metálico con baldosas
  g.fillStyle = '#334155'
  g.fillRect(0, 0, IW, IH)
  g.strokeStyle = 'rgba(15,23,42,0.35)'
  g.lineWidth = 2
  for (let x = 0; x <= IW; x += 60) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, IH); g.stroke() }
  for (let y = 0; y <= IH; y += 60) { g.beginPath(); g.moveTo(0, y); g.lineTo(IW, y); g.stroke() }
  g.fillStyle = 'rgba(148,163,184,0.18)'
  for (let x = 30; x < IW; x += 60) for (let y = 30; y < IH; y += 60) { circle(g, x, y, 2); g.fill() }
  // pasillo central con franjas
  g.fillStyle = 'rgba(250,204,21,0.12)'
  g.fillRect(IW / 2 - 80, 450, 160, IH - 450)
  // salas
  for (const r of ROOMS) {
    g.fillStyle = r.color + '22'
    rr(g, r.x, r.y, r.w, r.h, 18); g.fill()
    g.strokeStyle = r.color + 'aa'
    g.lineWidth = 4
    g.setLineDash([18, 10])
    rr(g, r.x, r.y, r.w, r.h, 18); g.stroke()
    g.setLineDash([])
    // cartel
    g.font = '700 26px Fredoka, system-ui'
    g.textAlign = 'left'
    g.fillStyle = r.color
    g.fillText(r.name.toUpperCase(), r.x + 22, r.y + 40)
    g.font = '600 15px Fredoka, system-ui'
    g.fillStyle = 'rgba(226,232,240,0.75)'
    g.fillText(r.sub, r.x + 22, r.y + 62)
  }
  furniture(g)
  // paredes
  g.fillStyle = '#0f172a'
  g.fillRect(0, 0, IW, 40)
  g.fillRect(0, 0, 40, IH)
  g.fillRect(IW - 40, 0, 40, IH)
  g.fillRect(0, IH - 40, DOOR.x - DOOR.w / 2, 40)
  g.fillRect(DOOR.x + DOOR.w / 2, IH - 40, IW, 40)
  g.fillStyle = '#475569'
  g.fillRect(40, 40, IW - 80, 6)
  // ventanas a la Luna en la pared de arriba
  for (let x = 200; x < IW; x += 400) {
    g.fillStyle = '#0b1120'
    rr(g, x, 8, 120, 24, 8); g.fill()
    g.fillStyle = 'rgba(148,163,184,0.5)'
    circle(g, x + 90, 20, 6); g.fill()
  }
  // puerta
  g.fillStyle = '#16a34a'
  g.fillRect(DOOR.x - DOOR.w / 2, IH - 40, DOOR.w, 10)
  g.font = '700 18px Fredoka, system-ui'
  g.textAlign = 'center'
  g.fillStyle = '#4ade80'
  g.fillText('▼ SALIDA A LA LUNA ▼', DOOR.x, IH - 60)
  return c
}

// Muebles fijos de cada sala
function furniture(g) {
  // Laboratorio: mesas con matraces y pantallas
  for (const [x, y] of [[120, 120], [380, 120]]) {
    g.fillStyle = '#e2e8f0'; rr(g, x, y + 30, 200, 70, 10); g.fill()
    const cols = ['#22d3ee', '#a3e635', '#f472b6', '#facc15']
    cols.forEach((c, i) => { g.fillStyle = c; circle(g, x + 30 + i * 45, y + 65, 12); g.fill(); g.fillStyle = 'rgba(255,255,255,0.6)'; circle(g, x + 26 + i * 45, y + 61, 4); g.fill() })
  }
  for (const x of [120, 260, 400]) { g.fillStyle = '#0f172a'; rr(g, x, 250, 110, 60, 8); g.fill(); g.fillStyle = '#38bdf8'; rr(g, x + 8, 258, 94, 44, 4); g.fill() }
  // Armería: estantería
  g.fillStyle = '#1f2937'; rr(g, 1220, 110, 460, 150, 12); g.fill()
  g.fillStyle = '#374151'; for (let i = 0; i < 3; i++) { rr(g, 1235, 125 + i * 45, 430, 34, 6); g.fill() }
  // Hangar secreto: plataforma de montaje
  g.fillStyle = '#1e1b4b'; circle(g, 230, 610, 95); g.fill()
  g.strokeStyle = '#a78bfa'; g.lineWidth = 3; g.setLineDash([10, 8]); circle(g, 230, 610, 95); g.stroke(); g.setLineDash([])
  // Tolva
  g.fillStyle = '#0f172a'; circle(g, 900, 605, 70); g.fill()
  g.strokeStyle = '#0ea5e9'; g.lineWidth = 6; circle(g, 900, 605, 70); g.stroke()
  // Enfermería: camillas
  for (const x of [1440, 1590]) {
    g.fillStyle = '#f8fafc'; rr(g, x, 520, 90, 170, 14); g.fill()
    g.fillStyle = '#bae6fd'; rr(g, x + 10, 530, 70, 40, 10); g.fill()
    g.fillStyle = '#ef4444'; g.fillRect(x + 38, 600, 14, 46); g.fillRect(x + 22, 616, 46, 14)
  }
  // Garaje y hangar: plazas marcadas
  g.strokeStyle = 'rgba(250,204,21,0.45)'; g.lineWidth = 3
  for (let i = 0; i < 4; i++) { g.strokeRect(110 + i * 160, 940, 140, 160) }
  for (let i = 0; i < 4; i++) { g.strokeRect(1080 + i * 160, 940, 140, 160) }
}

// Lo que cambia: plataformas que brillan y lo que ya tienes (herramientas, vehículos, robots, armas, piezas)
export function drawInteriorDynamic(g, s, t, pad) {
  for (const r of ROOMS) {
    const on = pad === r.id
    const p = 0.5 + 0.5 * Math.sin(t * 3 + r.px)
    g.fillStyle = on ? r.color : r.color + '55'
    circle(g, r.px, r.py, PAD_R); g.fill()
    g.strokeStyle = r.color
    g.lineWidth = 4
    g.setLineDash([10, 8])
    g.lineDashOffset = -t * 20
    circle(g, r.px, r.py, PAD_R + 8 + p * 3); g.stroke()
    g.setLineDash([])
    g.font = '700 13px Fredoka, system-ui'
    g.textAlign = 'center'
    g.fillStyle = '#fff'
    g.fillText(on ? 'ABIERTO' : 'PISA AQUÍ', r.px, r.py + 5)
  }
  // Taller: herramientas colgadas (las que no tienes, en sombra)
  TOOLS.forEach((tl, i) => {
    const x = 700 + (i % 6) * 72, y = 130 + Math.floor(i / 6) * 100
    g.save()
    if (i > s.lv.size) g.globalAlpha = 0.25
    drawTool(g, tl.id, x, y, Math.min(16, tl.r), -Math.PI / 2 - 0.8, false, t)
    g.restore()
  })
  // Armería: armas en la estantería
  WEAPONS.slice(1).forEach((w, i) => {
    g.save()
    if (i + 1 > (s.lv.gun || 0)) g.globalAlpha = 0.25
    drawWeapon(g, w.id, 1290 + (i % 4) * 110, 142 + Math.floor(i / 4) * 45, 0, 1.4)
    g.restore()
  })
  // Garaje: vehículos aparcados
  // (4 plazas abajo y 3 arriba; la supernave va en el hangar secreto)
  VEHICLES.filter((v) => v.w && v.id !== 'super').forEach((v, i) => {
    if (i + 1 > (s.lv.veh || 0)) return
    const x = 180 + (i % 4) * 160, y = i < 4 ? 1020 : 840
    drawVehicle(g, v.id, x, y, -Math.PI / 2, 0, false)
  })
  // Hangar: robots en sus bahías
  s.bays.forEach((b, i) => {
    if (b.model < 0) return
    const m = ROBOTS[b.model]
    const scale = Math.min(1, 55 / m.r)
    g.save()
    g.translate(1150 + i * 160, 1020)
    g.scale(scale, scale)
    drawRobot(g, m.id, 0, 0, m.r, -Math.PI / 2, t)
    g.restore()
  })
  // Hangar secreto: piezas encontradas sobre la plataforma, y la supernave si está hecha
  if (s.superShip) drawVehicle(g, 'super', 230, 610, -Math.PI / 2, t, false)
  else
    PARTS.forEach((pt, i) => {
      const a = (i / PARTS.length) * Math.PI * 2
      const x = 230 + Math.cos(a) * 62, y = 610 + Math.sin(a) * 62
      g.save()
      if (!s.parts.includes(pt.id)) g.globalAlpha = 0.18
      drawPart(g, pt.id, x, y, t)
      g.restore()
    })
}

// Plataforma que pisa el jugador (o null)
export function padAt(x, y) {
  const r = ROOMS.find((q) => Math.hypot(x - q.px, y - q.py) < PAD_R)
  return r ? r.id : null
}
