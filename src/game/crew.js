// Tripulación de la base: astronautas con trajes y estilos distintos que andan por las salas
// y hacen trabajos (barrer, llevar cajas, reparar, revisar en la tableta…).
// Solo aparecen en las salas que están abiertas: al comprar una sala llega su gente.
import { drawPlayer } from './player'
import { HANDLE, drawTool } from './tools'
import { isLocked, roomPath, roomSpot } from './interior'

// look = colores del traje (como en suits.js) · hat = adorno del casco · jobs = lo que hace
export const CREW = [
  { name: 'Lía', room: 'tolva', jobs: ['sweep'], hat: 'antenna',
    look: { main: '#fde68a', shade: '#d97706', stripe: '#1f2937', helmet: '#fef3c7', visor: ['#fcd34d', '#92400e'] } },
  { name: 'Bruno', room: 'tolva', jobs: ['carry', 'carry', 'tablet'], hat: 'cap',
    look: { main: '#93c5fd', shade: '#1d4ed8', stripe: '#f8fafc', helmet: '#dbeafe', visor: ['#a5f3fc', '#0e7490'], cap: '#f97316' } },
  { name: 'Dra. Amara', room: 'heal', jobs: ['tablet', 'idle'], hat: 'cross',
    look: { main: '#ffffff', shade: '#cbd5e1', stripe: '#22c55e', helmet: '#f8fafc', visor: ['#bbf7d0', '#166534'] } },
  { name: 'Kenji', room: 'upgrades', jobs: ['tablet', 'repair'], hat: 'goggles',
    look: { main: '#e9d5ff', shade: '#7e22ce', stripe: '#f0abfc', helmet: '#f3e8ff', visor: ['#f0abfc', '#701a75'] } },
  { name: 'Noa', room: 'upgrades', jobs: ['carry', 'tablet'], hat: 'bun',
    look: { main: '#fbcfe8', shade: '#db2777', stripe: '#ffffff', helmet: '#fdf2f8', visor: ['#f9a8d4', '#831843'], cap: '#7c2d12' } },
  { name: 'Ramón', room: 'tools', jobs: ['repair', 'sweep'], hat: 'cap',
    look: { main: '#d6d3d1', shade: '#57534e', stripe: '#facc15', helmet: '#e7e5e4', visor: ['#fde047', '#713f12'], cap: '#facc15' } },
  { name: 'Ivo', room: 'weapons', jobs: ['tablet', 'carry'], hat: 'antenna',
    look: { main: '#475569', shade: '#0f172a', stripe: '#ef4444', helmet: '#334155', visor: ['#ef4444', '#450a0a'] } },
  { name: 'Sol', room: 'vehicles', jobs: ['repair', 'repair', 'carry'], hat: 'goggles',
    look: { main: '#fdba74', shade: '#ea580c', stripe: '#1f2937', helmet: '#ffedd5', visor: ['#fde047', '#a16207'] } },
  { name: 'Tomás', room: 'vehicles', jobs: ['sweep', 'tablet'], hat: 'none',
    look: { main: '#86efac', shade: '#15803d', stripe: '#78350f', helmet: '#dcfce7', visor: ['#bef264', '#3f6212'] } },
  { name: 'Mei', room: 'robots', jobs: ['repair', 'tablet'], hat: 'bun',
    look: { main: '#ccfbf1', shade: '#14b8a6', stripe: '#0f766e', helmet: '#f0fdfa', visor: ['#e0f2fe', '#0369a1'], cap: '#0f172a' } },
  { name: 'Olga', room: 'suits', jobs: ['carry', 'idle'], hat: 'cap',
    look: { main: '#f9a8d4', shade: '#be185d', stripe: '#fdf2f8', helmet: '#fce7f3', visor: ['#fbcfe8', '#9d174d'], cap: '#ec4899' } },
  { name: 'Hal', room: 'super', jobs: ['tablet', 'repair'], hat: 'antenna',
    look: { main: '#c4b5fd', shade: '#5b21b6', stripe: '#fde047', helmet: '#ede9fe', visor: ['#c4b5fd', '#312e81'] } },
  { name: 'Vera', room: 'refinery', jobs: ['repair', 'tablet', 'carry'], hat: 'goggles',
    look: { main: '#d9f99d', shade: '#4d7c0f', stripe: '#1f2937', helmet: '#f7fee7', visor: ['#bef264', '#365314'] } },
]

const JOB_NAME = { sweep: 'Barriendo', carry: 'Llevando cajas', repair: 'Reparando', tablet: 'Revisando datos', idle: 'Descansando', walk: 'De camino' }
const JOB_COL = { sweep: '#f97316', carry: '#a16207', repair: '#facc15', tablet: '#38bdf8', idle: '#a78bfa', walk: '#4ade80' }

// Placa con el nombre encima de un astronauta: nombre en blanco, punto de color y lo que está haciendo,
// con un piquito que apunta a su cabeza. (x, y) = centro de la placa · a = opacidad (aparece al acercarte)
function nameTag(g, x, y, name, sub, col, a = 1) {
  g.save()
  g.globalAlpha = Math.max(0, a)
  g.textBaseline = 'alphabetic'
  g.font = '700 12px "Chakra Petch", system-ui'
  const nw = g.measureText(name).width
  g.font = '600 10px "Chakra Petch", system-ui'
  const sw = g.measureText(sub).width
  const W = Math.max(nw, sw + 12) + 16, H = 30, L = x - W / 2, T = y - H / 2 - 4
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.roundRect(L + 1.5, T + 2.5, W, H, 7); g.fill()
  g.fillStyle = 'rgba(15,23,42,0.93)'
  g.beginPath(); g.roundRect(L, T, W, H, 7); g.fill()
  g.beginPath(); g.moveTo(x - 5, T + H); g.lineTo(x, T + H + 5); g.lineTo(x + 5, T + H); g.closePath(); g.fill() // piquito
  g.strokeStyle = col; g.globalAlpha = Math.max(0, a) * 0.8; g.lineWidth = 1.3; g.beginPath(); g.roundRect(L, T, W, H, 7); g.stroke()
  g.globalAlpha = Math.max(0, a)
  g.fillStyle = col; g.fillRect(L + 6, T + 3, W - 12, 2) // franja de color arriba
  g.textAlign = 'center'
  g.font = '700 12px "Chakra Petch", system-ui'; g.fillStyle = '#fff'; g.fillText(name, x, T + 16)
  g.font = '600 10px "Chakra Petch", system-ui'
  const sx = x - (sw + 9) / 2
  g.fillStyle = col; g.beginPath(); g.arc(sx + 3, T + 22.5, 3, 0, Math.PI * 2); g.fill()
  g.textAlign = 'left'; g.fillStyle = '#cbd5e1'; g.fillText(sub, sx + 9, T + 26)
  g.restore()
}
const SPEED = 70

// Generador sencillo con semilla (cada astronauta tiene el suyo)
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

// extra = astronautas rescatados en la Luna (visitors.js): se suman a la tripulación
export function makeCrew(extra = []) {
  const all = [...CREW, ...extra.map((v) => ({ name: v.name, room: v.room || 'tolva', jobs: ['sweep', 'carry', 'tablet', 'idle'], hat: v.hat, look: v.look }))]
  return all.map((c, i) => {
    const R = rng(1000 + i * 7919)
    const [x, y] = roomSpot(c.room, R)
    return { ...c, R, x, y, a: R() * Math.PI * 2, walk: 0, job: 'walk', t: 0, to: null, k: i }
  })
}

// Elegir el siguiente sitio al que ir (con camino recto dentro de la sala)
function pickTarget(m) {
  for (let i = 0; i < 12; i++) {
    const p = roomSpot(m.room, m.R)
    if (Math.hypot(p[0] - m.x, p[1] - m.y) > 60 && roomPath(m.room, [m.x, m.y], p)) return p
  }
  return null
}

// hold = nombres de los que esperan a que hables con ellos (se quedan quietos y te miran)
// El astronauta que te recibe al comprar una sala (el primero de esa sala)
export const roomHost = (crew, id) => crew.find((m) => m.room === id && CREW.some((c) => c.name === m.name))

export function updateCrew(crew, dt, hold, px, py) {
  for (const m of crew) {
    if (isLocked(m.room)) continue
    if (m.cue && cueStep(m, dt, px, py)) continue
    if (hold.has(m.name)) {
      if (m.job === 'walk') { m.job = 'idle'; m.to = null }
      m.t = 1
      if (Math.hypot(px - m.x, py - m.y) < 260) {
        let ta = Math.atan2(py - m.y, px - m.x) - m.a
        ta = Math.atan2(Math.sin(ta), Math.cos(ta))
        m.a += ta * Math.min(1, dt * 6)
      }
      continue
    }
    m.t -= dt
    if (m.job === 'walk') {
      if (!m.to) m.to = pickTarget(m)
      if (!m.to) { m.job = 'idle'; m.t = 2; continue }
      const dx = m.to[0] - m.x, dy = m.to[1] - m.y, d = Math.hypot(dx, dy)
      let ta = Math.atan2(dy, dx) - m.a
      ta = Math.atan2(Math.sin(ta), Math.cos(ta))
      m.a += ta * Math.min(1, dt * 8)
      const v = SPEED * (m.jobs[0] === 'carry' ? 0.8 : 1) * dt
      if (d <= v) {
        m.x = m.to[0]; m.y = m.to[1]; m.to = null
        // al llegar se pone a trabajar un rato
        m.job = m.jobs[Math.floor(m.R() * m.jobs.length)]
        m.t = 3 + m.R() * 5
        m.a += (m.R() - 0.5) * 1.5
      } else {
        m.x += (dx / d) * v
        m.y += (dy / d) * v
        m.walk += dt * 10
      }
    } else if (m.t <= 0) {
      m.job = 'walk'
    }
  }
}

// Va hacia m.cue y, al llegar, se queda quieto mirando al jugador. Devuelve true (ya está movido)
export function cueStep(m, dt, px, py) {
  const dx = m.cue[0] - m.x, dy = m.cue[1] - m.y, d = Math.hypot(dx, dy)
  const v = SPEED * 1.8 * dt
  let face = Math.atan2(py - m.y, px - m.x)
  if (d > v) {
    m.x += (dx / d) * v
    m.y += (dy / d) * v
    m.walk += dt * 12
    m.job = 'walk'
    face = Math.atan2(dy, dx)
  } else {
    m.x = m.cue[0]; m.y = m.cue[1]
    m.job = 'idle'
  }
  let ta = face - m.a
  ta = Math.atan2(Math.sin(ta), Math.cos(ta))
  m.a += ta * Math.min(1, dt * 8)
  m.to = null
  m.t = 2
  return true
}

// Adorno del casco, en coordenadas del astronauta (mirando hacia +x)
function hat(g, m, t) {
  const L = m.look
  if (m.hat === 'antenna') {
    g.strokeStyle = '#334155'; g.lineWidth = 2
    g.beginPath(); g.moveTo(-3, 4); g.lineTo(-11, 9); g.stroke()
    g.fillStyle = 0.5 + 0.5 * Math.sin(t * 6 + m.k) > 0.5 ? '#ef4444' : '#7f1d1d'
    g.beginPath(); g.arc(-12, 10, 2.6, 0, Math.PI * 2); g.fill()
  } else if (m.hat === 'cap') {
    g.fillStyle = L.cap || L.stripe
    g.beginPath(); g.arc(-1, 0, 8.6, Math.PI * 0.55, Math.PI * 1.45); g.closePath(); g.fill()
    g.fillRect(-9, -2, 3, 4)
  } else if (m.hat === 'bun') {
    g.fillStyle = L.cap || '#78350f'
    g.beginPath(); g.arc(-9, 0, 4.2, 0, Math.PI * 2); g.fill()
  } else if (m.hat === 'goggles') {
    g.fillStyle = '#1f2937'; g.fillRect(-5, -9, 3, 18)
    g.fillStyle = '#fbbf24'
    g.beginPath(); g.arc(-3.5, -6, 2.4, 0, Math.PI * 2); g.arc(-3.5, 6, 2.4, 0, Math.PI * 2); g.fill()
  } else if (m.hat === 'cross') {
    g.fillStyle = '#ef4444'; g.fillRect(-6, -1.5, 6, 3); g.fillRect(-4.5, -3, 3, 6)
  }
}

// Bocadillo encima de la cabeza: «!» tiene una misión · «?» misión cumplida · «…» esperando
function bubble(g, x, y, mark, t) {
  // colores: [arriba, abajo, borde, símbolo]
  const C = mark === '!' ? ['#fde68a', '#f59e0b', '#78350f', '#451a03'] : mark === '?' ? ['#bbf7d0', '#22c55e', '#14532d', '#052e16'] : ['#f1f5f9', '#cbd5e1', '#475569', '#334155']
  const bob = mark === '…' ? 0 : Math.abs(Math.sin(t * 3)) * 6
  const w = 30, h = 26, r = 9
  const bx = x - w / 2, by = y - 76 - bob
  // un poco más grande al botar (como si «saltara»)
  const k = mark === '…' ? 1 : 1 + 0.08 * Math.max(0, Math.sin(t * 6))
  g.save()
  g.translate(x, by + h / 2); g.scale(k, k); g.translate(-x, -(by + h / 2))
  // sombra suave debajo
  g.fillStyle = 'rgba(15,23,42,0.35)'
  g.beginPath(); g.roundRect(bx + 2, by + 3, w, h, r); g.fill()
  // bocadillo con su pico hacia la cabeza
  const path = () => {
    g.beginPath()
    g.roundRect(bx, by, w, h, r)
    g.moveTo(x - 6, by + h - 1); g.lineTo(x - 1, by + h + 9); g.lineTo(x + 5, by + h - 1)
  }
  const grd = g.createLinearGradient(0, by, 0, by + h)
  grd.addColorStop(0, C[0]); grd.addColorStop(1, C[1])
  path(); g.fillStyle = grd; g.fill()
  g.strokeStyle = C[2]; g.lineWidth = 2.5; g.lineJoin = 'round'; path(); g.stroke()
  // brillo arriba a la izquierda
  g.fillStyle = 'rgba(255,255,255,0.55)'
  g.beginPath(); g.roundRect(bx + 5, by + 4, 9, 3, 1.5); g.fill()
  // símbolo
  g.fillStyle = C[3]
  if (mark === '…') {
    for (let i = 0; i < 3; i++) {
      const up = Math.max(0, Math.sin(t * 5 - i * 0.9)) * 3
      g.beginPath(); g.arc(x - 7 + i * 7, by + h / 2 + 1 - up, 2.6, 0, Math.PI * 2); g.fill()
    }
  } else {
    g.textAlign = 'center'
    g.font = '900 19px "Chakra Petch", system-ui'
    g.fillText(mark, x, by + h / 2 + 7)
  }
  g.restore()
}

// px, py = posición del barrendero (para enseñar el nombre si estás cerca) · marks = { nombre: '!' | '?' | '…' }
export function drawCrew(g, crew, t, px, py, marks = {}) {
  for (const m of crew) {
    if (isLocked(m.room)) continue
    const moving = m.job === 'walk'
    const carrying = m.job === 'carry' || (moving && m.jobs[0] === 'carry') // con una caja en las manos
    const fx = Math.cos(m.a), fy = Math.sin(m.a), rx = -fy, ry = fx
    let hands = null
    // trabajos con algo en las manos
    if (m.job === 'sweep') {
      const sway = Math.sin(t * 5 + m.k) * 9
      const tx = m.x + fx * 30 + rx * sway, ty = m.y + fy * 30 + ry * sway
      drawTool(g, 'broom', tx, ty, 14, Math.atan2(m.y - ty, m.x - tx) - HANDLE, false, t)
      const k = 18 / Math.hypot(tx - m.x, ty - m.y)
      hands = { x: m.x + (tx - m.x) * k, y: m.y + (ty - m.y) * k }
    } else if (m.job === 'repair' || m.job === 'tablet' || carrying) {
      hands = { x: m.x + fx * 17, y: m.y + fy * 17 }
    }
    drawPlayer(g, m.x, m.y, m.a, m.walk, false, hands, 0, moving, t + m.k, m.look)
    g.save()
    g.translate(m.x, m.y); g.rotate(m.a)
    hat(g, m, t)
    // lo que lleva delante
    if (carrying) {
      g.fillStyle = '#b45309'; g.fillRect(14, -9, 16, 18)
      g.strokeStyle = '#78350f'; g.lineWidth = 2; g.strokeRect(14, -9, 16, 18)
      g.beginPath(); g.moveTo(14, 0); g.lineTo(30, 0); g.stroke()
    } else if (m.job === 'tablet') {
      g.fillStyle = '#0f172a'; g.fillRect(15, -7, 9, 14)
      g.fillStyle = `rgba(56,189,248,${0.7 + 0.3 * Math.sin(t * 3 + m.k)})`; g.fillRect(16.5, -5.5, 6, 11)
    } else if (m.job === 'repair') {
      // llave inglesa y chispas
      g.strokeStyle = '#94a3b8'; g.lineWidth = 3
      g.beginPath(); g.moveTo(16, 0); g.lineTo(26, Math.sin(t * 9 + m.k) * 3); g.stroke()
      for (let s = 0; s < 4; s++) {
        const ph = (t * 7 + s * 1.7 + m.k) % 1
        if (ph > 0.6) continue
        const a = s * 1.6 + Math.floor(t * 7 + s) * 0.9
        g.fillStyle = s % 2 ? '#fde047' : '#fb923c'
        g.fillRect(27 + Math.cos(a) * ph * 14, Math.sin(a) * ph * 14, 2.5, 2.5)
      }
    }
    g.restore()
    if (marks[m.name]) bubble(g, m.x, m.y, marks[m.name], t)
    // nombre y trabajo si estás cerca
    if (Math.hypot(px - m.x, py - m.y) < 130) {
      const mk = marks[m.name]
      const sub = mk === '!' ? 'Tiene un encargo' : mk === '?' ? 'Espera tu entrega' : JOB_NAME[m.job]
      // justo debajo de ti taparía tu bidón: ahí se ve casi transparente
      const over = Math.abs(m.x - px) < 95 && m.y - py > -5 && m.y - py < 85
      nameTag(g, m.x, m.y - 30, m.name, sub, mk === '!' ? '#facc15' : mk === '?' ? '#38bdf8' : JOB_COL[m.job] ?? '#94a3b8', Math.min(1, (130 - Math.hypot(px - m.x, py - m.y)) / 30) * (over ? 0.25 : 1))
    }
  }
}

// Astronauta perdido en la Luna (x, y en pantalla). waiting = espera ayuda: saluda con el brazo,
// luz de aviso en el suelo y bocadillo «!» · near = enseña su nombre y quién es
export function drawStray(g, v, x, y, a, walk, moving, t, waiting, near) {
  if (waiting) {
    // anillo que late en el suelo para que se vea de lejos
    const k = (t * 0.8) % 1
    g.strokeStyle = `rgba(250,204,21,${0.7 * (1 - k)})`; g.lineWidth = 3
    g.beginPath(); g.arc(x, y, 18 + k * 46, 0, Math.PI * 2); g.stroke()
  }
  const m = { ...v, k: 3 }
  // saluda: la mano sube y baja a un lado
  const wave = waiting ? { x: x + Math.cos(a - 1.2) * 20 + Math.sin(t * 9) * 3, y: y + Math.sin(a - 1.2) * 20 + Math.cos(t * 9) * 3 } : null
  drawPlayer(g, x, y, a, walk, false, wave, 0, moving, t, v.look)
  g.save(); g.translate(x, y); g.rotate(a); hat(g, m, t); g.restore()
  if (waiting) bubble(g, x, y, '!', t)
  if (near || !waiting) nameTag(g, x, y - 30, v.name, waiting ? '¡Me he perdido!' : 'Te sigue', waiting ? '#facc15' : '#4ade80')
}

// Retrato del astronauta (para la ventana de diálogo), mirando hacia +x en (0, 0)
export function drawMember(g, m, t = 0) {
  drawPlayer(g, 0, 0, 0, 0, false, null, 0, false, t, m.look)
  hat(g, m, t)
}
