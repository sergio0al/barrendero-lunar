// Modelos de robot. Cada bahía del garaje tiene un robot que se mejora al siguiente modelo.
// r = radio de limpieza (px), v = velocidad (px/s), tank = depósito propio (kg), pow = fuerza
export const ROBOTS = [
  { id: 'bot', name: 'Robotito', r: 16, v: 55, tank: 40, pow: 0.15, cost: 300 },
  { id: 'disc', name: 'Aspiradora disco', r: 22, v: 70, tank: 90, pow: 0.2, cost: 1500 },
  { id: 'sweeper', name: 'Barredora de arrastre', r: 30, v: 80, tank: 200, pow: 0.26, cost: 7000 },
  { id: 'scrubber', name: 'Fregadora con tanque', r: 38, v: 92, tank: 450, pow: 0.32, cost: 32000 },
  { id: 'truck', name: 'Camión barredor', r: 48, v: 105, tank: 1000, pow: 0.38, cost: 150000 },
  { id: 'drone', name: 'Dron aspirador lunar', r: 60, v: 125, tank: 2400, pow: 0.45, cost: 750000 },
]

export const BAYS = 4
export const bayMult = (i) => [1, 1.6, 2.5, 4][i] // las bahías siguientes cuestan más
export const robotCost = (bay, model) => Math.round(ROBOTS[model].cost * bayMult(bay))

// Unidades "bonitas" para la tarjeta
export const meters = (px) => ((px * 2) / 20).toFixed(1) + ' m'
export const speed = (v) => (v / 20).toFixed(1) + ' m/s'

// ---------------- dibujo (vista desde arriba, mirando hacia +x) ----------------
function rr(g, x, y, w, h, r) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }

function spinner(g, x, y, r, t, color, lines) {
  g.save()
  g.translate(x, y)
  g.rotate(t)
  g.fillStyle = color
  circle(g, 0, 0, r); g.fill()
  g.strokeStyle = 'rgba(0,0,0,0.35)'
  g.lineWidth = 1.5
  for (let i = 0; i < lines; i++) {
    const a = (i / lines) * Math.PI * 2
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); g.stroke()
  }
  g.restore()
}

function wheel(g, x, y, w, h) {
  g.fillStyle = '#111827'
  rr(g, x - w / 2, y - h / 2, w, h, h / 2)
  g.fill()
}

const designs = {
  bot(g, r) {
    wheel(g, 0, -r * 0.95, r * 0.7, r * 0.3)
    wheel(g, 0, r * 0.95, r * 0.7, r * 0.3)
    const body = g.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r)
    body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#cbd5e1')
    g.fillStyle = body
    circle(g, 0, 0, r); g.fill()
    g.fillStyle = '#38bdf8'
    circle(g, -r * 0.1, 0, r * 0.55); g.fill()
    // ojos
    g.fillStyle = '#0f172a'
    circle(g, r * 0.45, -r * 0.28, r * 0.13); g.fill()
    circle(g, r * 0.45, r * 0.28, r * 0.13); g.fill()
    g.fillStyle = '#fff'
    circle(g, r * 0.49, -r * 0.31, r * 0.05); g.fill()
    circle(g, r * 0.49, r * 0.25, r * 0.05); g.fill()
  },

  disc(g, r, t) {
    spinner(g, r * 0.65, -r * 0.65, r * 0.45, t * 10, 'rgba(250,204,21,0.85)', 6)
    g.fillStyle = '#1f2937'
    circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#6b7280'; g.lineWidth = r * 0.12
    g.beginPath(); g.arc(0, 0, r * 0.82, -1.1, 1.1); g.stroke()
    g.fillStyle = '#374151'
    circle(g, 0, 0, r * 0.6); g.fill()
    g.fillStyle = '#9ca3af'
    circle(g, -r * 0.05, 0, r * 0.28); g.fill()
    g.fillStyle = Math.sin(t * 5) > 0 ? '#22c55e' : '#166534'
    circle(g, r * 0.6, 0, r * 0.1); g.fill()
  },

  sweeper(g, r, t) {
    const w = r * 1.8, h = r * 1.5
    spinner(g, w * 0.45, -h * 0.5, r * 0.36, t * 9, '#fb923c', 8)
    spinner(g, w * 0.45, h * 0.5, r * 0.36, -t * 9, '#fb923c', 8)
    wheel(g, -w * 0.35, -h * 0.55, r * 0.5, r * 0.22)
    wheel(g, -w * 0.35, h * 0.55, r * 0.5, r * 0.22)
    const body = g.createLinearGradient(0, -h / 2, 0, h / 2)
    body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#cbd5e1')
    g.fillStyle = body
    rr(g, -w / 2, -h / 2, w, h, r * 0.3); g.fill()
    g.fillStyle = '#e2e8f0'
    rr(g, -w * 0.3, -h * 0.3, w * 0.6, h * 0.6, r * 0.15); g.fill()
    g.fillStyle = '#0ea5e9'
    rr(g, -w * 0.15, -h * 0.12, w * 0.3, h * 0.24, 4); g.fill()
    // asa trasera
    g.strokeStyle = '#334155'; g.lineWidth = 3
    g.beginPath()
    g.moveTo(-w / 2, -h * 0.3); g.lineTo(-w / 2 - r * 0.5, -h * 0.3)
    g.lineTo(-w / 2 - r * 0.5, h * 0.3); g.lineTo(-w / 2, h * 0.3)
    g.stroke()
  },

  scrubber(g, r, t) {
    const w = r * 1.9, h = r * 1.5
    spinner(g, w * 0.42, 0, r * 0.5, t * 7, '#a3e635', 10)
    // rasqueta trasera
    g.strokeStyle = '#0f172a'; g.lineWidth = r * 0.14; g.lineCap = 'round'
    g.beginPath(); g.arc(-w * 0.15, 0, h * 0.75, Math.PI * 0.75, Math.PI * 1.25); g.stroke()
    g.lineCap = 'butt'
    wheel(g, -w * 0.25, -h * 0.55, r * 0.5, r * 0.22)
    wheel(g, -w * 0.25, h * 0.55, r * 0.5, r * 0.22)
    const body = g.createLinearGradient(0, -h / 2, 0, h / 2)
    body.addColorStop(0, '#60a5fa'); body.addColorStop(1, '#1d4ed8')
    g.fillStyle = body
    rr(g, -w / 2, -h / 2, w, h, r * 0.4); g.fill()
    // tanque de agua translúcido
    g.fillStyle = 'rgba(165,243,252,0.75)'
    circle(g, -w * 0.12, 0, r * 0.45); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.7)'
    circle(g, -w * 0.18, -r * 0.15, r * 0.12); g.fill()
    g.fillStyle = '#facc15'
    rr(g, w * 0.18, -h * 0.3, r * 0.25, h * 0.6, 4); g.fill()
  },

  truck(g, r, t) {
    const w = r * 2.2, h = r * 1.3
    spinner(g, w * 0.48, -h * 0.62, r * 0.38, t * 8, '#fbbf24', 10)
    spinner(g, w * 0.48, h * 0.62, r * 0.38, -t * 8, '#fbbf24', 10)
    for (const x of [-w * 0.32, w * 0.2]) {
      wheel(g, x, -h * 0.55, r * 0.45, r * 0.22)
      wheel(g, x, h * 0.55, r * 0.45, r * 0.22)
    }
    // tolva trasera
    g.fillStyle = '#94a3b8'
    rr(g, -w / 2, -h / 2, w * 0.62, h, r * 0.15); g.fill()
    g.strokeStyle = 'rgba(15,23,42,0.35)'; g.lineWidth = 2
    for (let i = 1; i < 5; i++) {
      const x = -w / 2 + (w * 0.62 * i) / 5
      g.beginPath(); g.moveTo(x, -h / 2 + 4); g.lineTo(x, h / 2 - 4); g.stroke()
    }
    // cabina
    const cab = g.createLinearGradient(0, -h / 2, 0, h / 2)
    cab.addColorStop(0, '#fde047'); cab.addColorStop(1, '#eab308')
    g.fillStyle = cab
    rr(g, w * 0.1, -h / 2, w * 0.4, h, r * 0.25); g.fill()
    g.fillStyle = '#0f172a'
    rr(g, w * 0.32, -h * 0.38, w * 0.12, h * 0.76, 4); g.fill()
    g.fillStyle = Math.sin(t * 6) > 0 ? '#f97316' : '#7c2d12'
    circle(g, w * 0.2, 0, r * 0.1); g.fill()
  },

  drone(g, r, t) {
    // brazos en X y rotores
    g.strokeStyle = '#334155'; g.lineWidth = r * 0.14; g.lineCap = 'round'
    for (const a of [0.785, 2.356, 3.927, 5.498]) {
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); g.stroke()
    }
    g.lineCap = 'butt'
    for (const a of [0.785, 2.356, 3.927, 5.498]) {
      const x = Math.cos(a) * r * 0.9, y = Math.sin(a) * r * 0.9
      g.fillStyle = 'rgba(203,213,225,0.35)'
      circle(g, x, y, r * 0.42); g.fill()
      g.save(); g.translate(x, y); g.rotate(t * 30)
      g.fillStyle = 'rgba(15,23,42,0.6)'
      rr(g, -r * 0.4, -r * 0.05, r * 0.8, r * 0.1, 3); g.fill()
      g.restore()
      g.fillStyle = '#1e293b'
      circle(g, x, y, r * 0.1); g.fill()
    }
    // cuerpo
    const body = g.createRadialGradient(-r * 0.15, -r * 0.15, 1, 0, 0, r * 0.5)
    body.addColorStop(0, '#c4b5fd'); body.addColorStop(1, '#6d28d9')
    g.fillStyle = body
    circle(g, 0, 0, r * 0.48); g.fill()
    g.strokeStyle = `rgba(103,232,249,${0.6 + 0.4 * Math.sin(t * 4)})`
    g.lineWidth = 3
    circle(g, 0, 0, r * 0.32); g.stroke()
    g.fillStyle = '#ecfeff'
    circle(g, r * 0.3, 0, r * 0.08); g.fill()
  },
}

// Dibuja un robot. a = rumbo; load/cap para la barrita de depósito (opcional).
export function drawRobot(g, id, x, y, r, a, t, load = 0, cap = 0) {
  const full = cap > 0 && load >= cap
  // sombra (el dron flota: sombra más separada y suave)
  g.save()
  g.fillStyle = id === 'drone' ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.25)'
  const off = id === 'drone' ? r * 0.5 : 4
  g.beginPath(); g.ellipse(x + off, y + off * 1.3, r * 1.05, r * 0.95, 0, 0, Math.PI * 2); g.fill()
  g.translate(x, y)
  g.rotate(a)
  designs[id](g, r, t)
  g.restore()

  if (cap > 0) {
    // barra de depósito encima
    const bw = Math.max(28, r * 1.4), by = y - r * 1.25 - 10
    g.fillStyle = 'rgba(15,23,42,0.75)'
    rr(g, x - bw / 2 - 2, by - 2, bw + 4, 8, 4); g.fill()
    g.fillStyle = full ? '#ef4444' : load / cap > 0.8 ? '#facc15' : '#4ade80'
    rr(g, x - bw / 2, by, bw * Math.min(1, load / cap), 4, 2); g.fill()
    if (full) {
      const p = 0.6 + 0.4 * Math.sin(t * 7)
      g.strokeStyle = `rgba(239,68,68,${p})`
      g.lineWidth = 3
      g.setLineDash([6, 5])
      circle(g, x, y, r * 1.2 + 4); g.stroke()
      g.setLineDash([])
      g.font = '600 12px Fredoka, system-ui'
      g.textAlign = 'center'
      const msg = '¡Lleno! Clic'
      const mw = g.measureText(msg).width + 12
      g.fillStyle = `rgba(220,38,38,${p})`
      rr(g, x - mw / 2, by - 24, mw, 18, 9); g.fill()
      g.fillStyle = '#fff'
      g.fillText(msg, x, by - 11)
    }
  }
}
