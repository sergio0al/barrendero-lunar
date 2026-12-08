import { tintCtx } from './tint'
// Modelos de robot. Cada bahía del garaje tiene un robot que se mejora al siguiente modelo.
// r = radio de limpieza (px), v = velocidad (px/s), tank = depósito propio (kg), pow = fuerza
export const ROBOTS = [
  { id: 'bot', name: 'Robotito', r: 16, v: 55, tank: 40, pow: 0.15, cost: 480 },
  { id: 'disc', name: 'Aspiradora disco', r: 22, v: 70, tank: 90, pow: 0.2, cost: 3600 },
  { id: 'sweeper', name: 'Barredora de arrastre', r: 30, v: 80, tank: 200, pow: 0.26, cost: 24000 },
  { id: 'scrubber', name: 'Fregadora con tanque', r: 38, v: 92, tank: 450, pow: 0.32, cost: 160000 },
  { id: 'truck', name: 'Camión barredor', r: 48, v: 105, tank: 1000, pow: 0.38, cost: 1000000 },
  { id: 'drone', name: 'Dron aspirador lunar', r: 60, v: 125, tank: 2400, pow: 0.45, cost: 6600000 },
  { id: 'rover', name: 'Todoterreno lunar', r: 70, v: 135, tank: 5800, pow: 0.52, cost: 43000000 },
  { id: 'monster', name: 'Coche monstruo', r: 82, v: 145, tank: 14000, pow: 0.6, cost: 300000000 },
  { id: 'ufo', name: 'Platillo volante', r: 95, v: 270, tank: 34000, pow: 0.7, cost: 2100000000 },
  { id: 'mothership', name: 'Nave nodriza OVNI', r: 110, v: 320, tank: 85000, pow: 0.8, cost: 15000000000 },
  // de la segunda luna en adelante (moon = luna mínima para comprarlo)
  // Luna Glacial: ice = trabajan al 100 % con el frío (los demás, al 70 %); heater = calienta a los jugadores cercanos
  { id: 'penguin', name: 'Pingüibot', r: 112, v: 300, tank: 110000, pow: 0.82, cost: 4e10, moon: 1, ice: true, perk: 'Robot de hielo: rinde al 100 % en la Luna Glacial (los demás, al 70 %)' },
  { id: 'plowbot', name: 'Quitanieves autónomo', r: 122, v: 340, tank: 170000, pow: 0.86, cost: 1.6e11, moon: 1, ice: true, perk: 'Robot de hielo: rinde al 100 % en la Luna Glacial (los demás, al 70 %)' },
  { id: 'swarm', name: 'Dron calefactor', r: 130, v: 380, tank: 240000, pow: 0.9, cost: 6e11, moon: 1, ice: true, heater: true, perk: 'Robot de hielo que da calor: los que estén cerca no se congelan' },
  // Luna Fúngica: fungi = rinden al 100 % con las esporas (los demás, al 70 %); garden = las mini-zonas de
  // alrededor tampoco vuelven a crecer; lamp = ilumina su zona
  { id: 'gardener', name: 'Jardinero', r: 138, v: 400, tank: 330000, pow: 0.93, cost: 1.8e12, moon: 2, fungi: true, garden: true, perk: 'Robot de setas: rinde al 100 % en la Luna Fúngica y las zonas de al lado tampoco vuelven a crecer' },
  { id: 'lighthouse', name: 'Dron faro', r: 146, v: 430, tank: 450000, pow: 0.96, cost: 7e12, moon: 2, fungi: true, lamp: true, perk: 'Robot de setas que da luz: ilumina la zona en la que trabaja' },
  { id: 'microbots', name: 'Enjambre de microbots', r: 160, v: 470, tank: 650000, pow: 1, cost: 2.4e13, moon: 2, fungi: true, perk: 'Robot de setas: cientos de microbots, el que más barre' },


]

// Modelos que vuelan: sombra más separada y suave
const FLYING = new Set(['drone', 'ufo', 'mothership', 'swarm', 'lighthouse'])

export const BAYS = 4
export const bayMult = (i) => [1, 1.6, 2.5, 4, 6.5][i] ?? 6.5 // las bahías siguientes cuestan más (la 5ª, de la Espora Dorada)
export const robotCost = (bay, model) => Math.round(ROBOTS[model].cost * bayMult(bay))

// Unidades "bonitas" para la tarjeta
export const meters = (px) => ((px * 2) / 20).toFixed(1) + ' m'
export const speed = (v) => (v / 20).toFixed(1) + ' m/s'

// ---------------- dibujo (vista desde arriba, mirando hacia +x) ----------------
function rr(g, x, y, w, h, r) {
  g.beginPath()
  g.roundRect(x, y, w, h, Math.max(0, r)) // radio nunca negativo (herramientas muy finas)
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
  rover(g, r, t) {
    const w = r * 2.1, h = r * 1.35
    // cepillos delanteros
    spinner(g, w * 0.5, -h * 0.42, r * 0.3, t * 9, '#f97316', 8)
    spinner(g, w * 0.5, h * 0.42, r * 0.3, -t * 9, '#f97316', 8)
    // seis ruedas grandes
    for (const x of [-w * 0.34, 0, w * 0.34]) {
      wheel(g, x, -h * 0.58, r * 0.42, r * 0.26)
      wheel(g, x, h * 0.58, r * 0.42, r * 0.26)
    }
    // chasis
    const body = g.createLinearGradient(0, -h / 2, 0, h / 2)
    body.addColorStop(0, '#f8fafc'); body.addColorStop(1, '#cbd5e1')
    g.fillStyle = body
    rr(g, -w / 2, -h / 2, w, h, r * 0.25); g.fill()
    g.fillStyle = '#ea580c'
    rr(g, -w / 2, -h * 0.08, w, h * 0.16, 2); g.fill()
    // panel solar trasero
    g.fillStyle = '#1e3a8a'
    rr(g, -w * 0.46, -h * 0.4, w * 0.42, h * 0.8, 4); g.fill()
    g.strokeStyle = 'rgba(147,197,253,0.5)'; g.lineWidth = 1.5
    for (let i = 1; i < 4; i++) {
      const x = -w * 0.46 + (w * 0.42 * i) / 4
      g.beginPath(); g.moveTo(x, -h * 0.4); g.lineTo(x, h * 0.4); g.stroke()
    }
    g.beginPath(); g.moveTo(-w * 0.46, 0); g.lineTo(-w * 0.04, 0); g.stroke()
    // cabina con cristal
    g.fillStyle = '#0f172a'
    rr(g, w * 0.14, -h * 0.34, w * 0.26, h * 0.68, r * 0.15); g.fill()
    g.fillStyle = 'rgba(125,211,252,0.55)'
    rr(g, w * 0.26, -h * 0.28, w * 0.1, h * 0.56, 4); g.fill()
    // antena parabólica que gira
    g.save(); g.translate(w * 0.04, -h * 0.25); g.rotate(t * 2)
    g.fillStyle = '#e2e8f0'
    g.beginPath(); g.ellipse(0, 0, r * 0.22, r * 0.1, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#ef4444'
    circle(g, 0, 0, r * 0.05); g.fill()
    g.restore()
  },

  monster(g, r, t) {
    const w = r * 2.0, h = r * 1.3
    // rodillo barredor delantero
    g.save(); g.translate(w * 0.56, 0)
    g.fillStyle = '#facc15'
    rr(g, -r * 0.16, -h * 0.62, r * 0.32, h * 1.24, r * 0.16); g.fill()
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2
    for (let i = 0; i < 7; i++) {
      const y = -h * 0.6 + ((((i / 7) + t * 1.5) % 1) * h * 1.2)
      g.beginPath(); g.moveTo(-r * 0.16, y); g.lineTo(r * 0.16, y); g.stroke()
    }
    g.restore()
    // ruedas gigantes con tacos
    for (const x of [-w * 0.3, w * 0.3]) {
      for (const y of [-h * 0.62, h * 0.62]) {
        g.fillStyle = '#0b0f19'
        rr(g, x - r * 0.42, y - r * 0.3, r * 0.84, r * 0.6, r * 0.18); g.fill()
        g.fillStyle = '#374151'
        for (let i = 0; i < 6; i++) {
          const k = (((i / 6) + t * 0.8) % 1)
          rr(g, x - r * 0.4 + k * r * 0.76, y - r * 0.3, r * 0.06, r * 0.6, 2); g.fill()
        }
        g.fillStyle = '#9ca3af'
        circle(g, x, y, r * 0.1); g.fill()
      }
    }
    // carrocería
    const body = g.createLinearGradient(0, -h / 2, 0, h / 2)
    body.addColorStop(0, '#f87171'); body.addColorStop(1, '#b91c1c')
    g.fillStyle = body
    rr(g, -w * 0.45, -h * 0.42, w * 0.9, h * 0.84, r * 0.3); g.fill()
    // llamas pintadas
    g.fillStyle = '#fbbf24'
    for (const sy of [-1, 1]) {
      g.beginPath()
      g.moveTo(w * 0.3, sy * h * 0.3)
      for (let i = 0; i <= 4; i++) {
        g.lineTo(w * 0.3 - i * w * 0.12, sy * h * (i % 2 ? 0.22 : 0.36))
      }
      g.lineTo(w * 0.3 - w * 0.48, sy * h * 0.3)
      g.closePath(); g.fill()
    }
    // cabina
    g.fillStyle = '#111827'
    rr(g, -w * 0.12, -h * 0.26, w * 0.3, h * 0.52, r * 0.12); g.fill()
    g.fillStyle = 'rgba(125,211,252,0.6)'
    rr(g, w * 0.06, -h * 0.2, w * 0.08, h * 0.4, 3); g.fill()
    // tubos de escape
    for (const y of [-h * 0.2, h * 0.2]) {
      g.fillStyle = '#d1d5db'
      rr(g, -w * 0.52, y - r * 0.06, r * 0.3, r * 0.12, 3); g.fill()
      g.fillStyle = `rgba(249,115,22,${0.4 + 0.4 * Math.sin(t * 20 + y)})`
      circle(g, -w * 0.55, y, r * 0.08); g.fill()
    }
  },

  ufo(g, r, t) {
    // rayo tractor que aspira el polvo
    const beam = g.createRadialGradient(0, 0, 1, 0, 0, r * 1.05)
    const p = 0.25 + 0.12 * Math.sin(t * 5)
    beam.addColorStop(0, `rgba(134,239,172,${p})`); beam.addColorStop(1, 'rgba(134,239,172,0)')
    g.fillStyle = beam
    circle(g, 0, 0, r * 1.05); g.fill()
    // platillo
    const disc = g.createRadialGradient(-r * 0.2, -r * 0.2, 1, 0, 0, r * 0.8)
    disc.addColorStop(0, '#f1f5f9'); disc.addColorStop(1, '#64748b')
    g.fillStyle = disc
    circle(g, 0, 0, r * 0.8); g.fill()
    g.strokeStyle = '#475569'; g.lineWidth = r * 0.04
    circle(g, 0, 0, r * 0.6); g.stroke()
    // luces giratorias en el borde
    const n = 10
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * 1.5
      const on = (i + Math.floor(t * 8)) % 3 === 0
      g.fillStyle = on ? '#fde047' : '#a16207'
      circle(g, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.06); g.fill()
    }
    // cúpula de cristal con alienígena
    g.fillStyle = 'rgba(165,243,252,0.45)'
    circle(g, 0, 0, r * 0.38); g.fill()
    g.fillStyle = '#4ade80'
    circle(g, 0, 0, r * 0.18); g.fill()
    g.fillStyle = '#052e16'
    g.beginPath(); g.ellipse(r * 0.08, -r * 0.07, r * 0.06, r * 0.035, 0.5, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(r * 0.08, r * 0.07, r * 0.06, r * 0.035, -0.5, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.7)'
    circle(g, -r * 0.15, -r * 0.15, r * 0.07); g.fill()
  },

  mothership(g, r, t) {
    // rayo tractor
    const p = 0.22 + 0.12 * Math.sin(t * 4)
    const beam = g.createRadialGradient(0, 0, 1, 0, 0, r * 1.1)
    beam.addColorStop(0, `rgba(196,181,253,${p})`); beam.addColorStop(1, 'rgba(196,181,253,0)')
    g.fillStyle = beam
    circle(g, 0, 0, r * 1.1); g.fill()
    // anillo exterior que gira
    g.save(); g.rotate(t * 0.6)
    g.fillStyle = '#334155'
    circle(g, 0, 0, r * 0.9); g.fill()
    g.fillStyle = '#1e293b'
    circle(g, 0, 0, r * 0.74); g.fill()
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2
      g.fillStyle = i % 2 ? '#a78bfa' : '#22d3ee'
      g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 6 + i)
      circle(g, Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * 0.045); g.fill()
    }
    g.globalAlpha = 1
    g.restore()
    // tres cápsulas que giran al revés
    g.save(); g.rotate(-t * 1.2)
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      const x = Math.cos(a) * r * 0.52, y = Math.sin(a) * r * 0.52
      g.fillStyle = '#94a3b8'
      circle(g, x, y, r * 0.14); g.fill()
      g.fillStyle = `rgba(103,232,249,${0.6 + 0.4 * Math.sin(t * 5 + i * 2)})`
      circle(g, x, y, r * 0.07); g.fill()
    }
    g.restore()
    // casco central
    const hull = g.createRadialGradient(-r * 0.12, -r * 0.12, 1, 0, 0, r * 0.38)
    hull.addColorStop(0, '#ede9fe'); hull.addColorStop(1, '#6d28d9')
    g.fillStyle = hull
    circle(g, 0, 0, r * 0.36); g.fill()
    g.strokeStyle = `rgba(250,204,21,${0.6 + 0.4 * Math.sin(t * 3)})`
    g.lineWidth = 3
    circle(g, 0, 0, r * 0.26); g.stroke()
    g.fillStyle = 'rgba(165,243,252,0.6)'
    circle(g, 0, 0, r * 0.16); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.75)'
    circle(g, -r * 0.06, -r * 0.06, r * 0.05); g.fill()
  },
}

// Dibuja un robot. a = rumbo; load/cap para la barrita de depósito (opcional).
// Dron calefactor: la nave nodriza en tonos naranjas con un halo de calor y tres drones que la rodean
designs.swarm = (g, r, t) => {
  const glow = g.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.6)
  glow.addColorStop(0, `rgba(251,146,60,${0.25 + 0.1 * Math.sin(t * 3)})`); glow.addColorStop(1, 'rgba(251,146,60,0)')
  g.fillStyle = glow; circle(g, 0, 0, r * 1.6); g.fill()
  g.save(); designs.mothership(tintCtx(g, 'hue-rotate(-40deg) saturate(1.5) brightness(1.05)'), r * 0.8, t); g.restore() // teñida sin ctx.filter (lento)
  for (let k = 0; k < 3; k++) {
    const a = t * 1.6 + (k * Math.PI * 2) / 3
    g.save(); g.translate(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); designs.drone(tintCtx(g, 'hue-rotate(-40deg) saturate(1.5)'), r * 0.22, t); g.restore()
  }
}
// Pingüibot: robot redondo blanco y negro que se desliza panza abajo con un cepillo en el pico
designs.penguin = (g, r, t) => {
  spinner(g, r * 0.95, 0, r * 0.38, t * 10, '#fde047', 8)
  g.fillStyle = '#0f172a'; g.beginPath(); g.ellipse(0, 0, r * 0.95, r * 0.72, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#f8fafc'; g.beginPath(); g.ellipse(r * 0.12, 0, r * 0.66, r * 0.5, 0, 0, Math.PI * 2); g.fill()
  const f = Math.sin(t * 8) * 0.25
  g.fillStyle = '#1e293b'
  for (const s of [-1, 1]) { g.save(); g.translate(-r * 0.1, s * r * 0.7); g.rotate(s * (0.5 + f)); g.beginPath(); g.ellipse(-r * 0.3, 0, r * 0.4, r * 0.13, 0, 0, Math.PI * 2); g.fill(); g.restore() }
  g.fillStyle = '#f97316'; g.beginPath(); g.moveTo(r * 0.95, -r * 0.12); g.lineTo(r * 1.2, 0); g.lineTo(r * 0.95, r * 0.12); g.closePath(); g.fill()
  g.fillStyle = '#0f172a'; for (const s of [-1, 1]) { circle(g, r * 0.62, s * r * 0.2, r * 0.07); g.fill() }
}
// Quitanieves autónomo: tractor con pala delantera y luz giratoria
designs.plowbot = (g, r, t) => {
  for (const [x, y] of [[-r * 0.5, -r * 0.62], [-r * 0.5, r * 0.62], [r * 0.3, -r * 0.62], [r * 0.3, r * 0.62]]) wheel(g, x, y, r * 0.42, r * 0.22)
  g.fillStyle = '#f59e0b'; rr(g, -r * 0.8, -r * 0.5, r * 1.45, r, r * 0.18); g.fill()
  g.fillStyle = '#1e293b'; rr(g, -r * 0.45, -r * 0.34, r * 0.55, r * 0.68, r * 0.1); g.fill()
  g.fillStyle = '#bae6fd'; rr(g, -r * 0.38, -r * 0.26, r * 0.4, r * 0.52, r * 0.08); g.fill()
  g.fillStyle = '#94a3b8'
  g.beginPath(); g.moveTo(r * 0.75, -r * 0.95); g.quadraticCurveTo(r * 1.05, 0, r * 0.75, r * 0.95); g.lineTo(r * 0.62, r * 0.95); g.quadraticCurveTo(r * 0.9, 0, r * 0.62, -r * 0.95); g.closePath(); g.fill()
  g.fillStyle = Math.sin(t * 10) > 0 ? '#fb923c' : '#7c2d12'; circle(g, -r * 0.18, 0, r * 0.1); g.fill()
}
// Jardinero: robot redondo verde con una regadera delante, tijeras que cortan y una seta en el lomo
designs.gardener = (g, r, t) => {
  spinner(g, r * 0.85, -r * 0.45, r * 0.3, t * 9, '#a3e635', 6)
  spinner(g, r * 0.85, r * 0.45, r * 0.3, -t * 9, '#a3e635', 6)
  for (const s of [-1, 1]) wheel(g, -r * 0.2, s * r * 0.9, r * 0.75, r * 0.26)
  const body = g.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r)
  body.addColorStop(0, '#bbf7d0'); body.addColorStop(1, '#15803d')
  g.fillStyle = body; circle(g, 0, 0, r * 0.82); g.fill()
  g.strokeStyle = '#14532d'; g.lineWidth = 2; g.stroke()
  g.fillStyle = '#7c3aed'; g.beginPath(); g.ellipse(-r * 0.15, 0, r * 0.42, r * 0.42, 0, 0, Math.PI * 2); g.fill() // sombrero de la seta
  g.fillStyle = '#f5f3ff'
  for (const [x, y] of [[-r * 0.3, -r * 0.15], [-r * 0.05, r * 0.2], [0, -r * 0.22], [-r * 0.32, r * 0.18]]) { circle(g, x, y, r * 0.07); g.fill() }
  g.fillStyle = `rgba(190,242,100,${0.5 + 0.3 * Math.sin(t * 4)})`; circle(g, r * 0.5, 0, r * 0.12); g.fill()
}
// Dron faro: dron con un foco giratorio que ilumina alrededor
designs.lighthouse = (g, r, t) => {
  const beam = t * 2.2
  g.save(); g.rotate(beam)
  const cone = g.createLinearGradient(0, 0, r * 2.4, 0)
  cone.addColorStop(0, 'rgba(254,240,138,0.55)'); cone.addColorStop(1, 'rgba(254,240,138,0)')
  g.fillStyle = cone
  g.beginPath(); g.moveTo(0, 0); g.lineTo(r * 2.4, -r * 0.7); g.lineTo(r * 2.4, r * 0.7); g.closePath(); g.fill()
  g.restore()
  for (let k = 0; k < 4; k++) {
    const a = (k / 4) * Math.PI * 2 + Math.PI / 4
    g.strokeStyle = '#334155'; g.lineWidth = r * 0.12
    g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); g.stroke()
    spinner(g, Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.3, t * 25 + k, 'rgba(148,163,184,0.6)', 2)
  }
  g.fillStyle = '#1e293b'; circle(g, 0, 0, r * 0.45); g.fill()
  g.fillStyle = '#facc15'; circle(g, 0, 0, r * 0.3); g.fill()
  g.fillStyle = '#fffbeb'; circle(g, Math.cos(beam) * r * 0.1, Math.sin(beam) * r * 0.1, r * 0.14); g.fill()
}
// Enjambre de microbots: muchos robots diminutos que se mueven en nube alrededor de un núcleo
designs.microbots = (g, r, t) => {
  g.fillStyle = 'rgba(167,139,250,0.18)'; circle(g, 0, 0, r * 1.05); g.fill()
  for (let k = 0; k < 26; k++) {
    const a = k * 2.399 + t * (0.6 + (k % 5) * 0.15), d = r * (0.25 + ((k * 37) % 70) / 100)
    const x = Math.cos(a) * d, y = Math.sin(a) * d
    g.fillStyle = k % 3 ? '#c4b5fd' : '#a3e635'
    rr(g, x - r * 0.06, y - r * 0.06, r * 0.12, r * 0.12, r * 0.03); g.fill()
  }
  g.fillStyle = '#4c1d95'; circle(g, 0, 0, r * 0.28); g.fill()
  g.fillStyle = `rgba(190,242,100,${0.6 + 0.4 * Math.sin(t * 6)})`; circle(g, 0, 0, r * 0.14); g.fill()
}


export function drawRobot(g, id, x, y, r, a, t, load = 0, cap = 0) {
  const full = cap > 0 && load >= cap
  // sombra (los que vuelan: sombra más separada y suave)
  const fly = FLYING.has(id)
  g.save()
  g.fillStyle = fly ? 'rgba(0,0,0,0.15)' : 'rgba(0,0,0,0.25)'
  const off = fly ? r * 0.5 : 4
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
