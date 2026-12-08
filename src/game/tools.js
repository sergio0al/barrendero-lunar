import { tintCtx } from './tint'
// Dibujo de cada herramienta (vista desde arriba). La cabeza está en (0,0) y,
// si tiene mango, este sale hacia abajo a la derecha, como si lo sujetaras.
export const HANDLE = 0.8 // ángulo del mango (rad)

const rnd = (n, seed) =>
  Array.from({ length: n }, (_, i) => {
    const s = Math.sin((i + 1) * 12.9898 + seed * 78.233) * 43758.5453
    return s - Math.floor(s)
  })
const R1 = rnd(80, 1), R2 = rnd(80, 2), R3 = rnd(80, 3)

function rr(g, x, y, w, h, r) {
  g.beginPath()
  g.roundRect(x, y, w, h, Math.max(0, r)) // radio nunca negativo (herramientas muy finas)
}

function shadow(g, fn) {
  g.save()
  g.translate(7, 9)
  g.fillStyle = 'rgba(0,0,0,0.22)'
  g.strokeStyle = 'rgba(0,0,0,0.22)'
  fn(true)
  g.restore()
}

// Mango recto desde el centro hacia abajo-derecha
function handle(g, from, len, width, color, tip) {
  g.save()
  g.rotate(HANDLE)
  shadow(g, () => { rr(g, from, -width / 2, len, width, width / 2); g.fill() })
  const grd = g.createLinearGradient(0, -width / 2, 0, width / 2)
  grd.addColorStop(0, color[0])
  grd.addColorStop(1, color[1])
  g.fillStyle = grd
  rr(g, from, -width / 2, len, width, width / 2)
  g.fill()
  if (tip) {
    g.fillStyle = tip
    rr(g, from + len - width * 2.5, -width / 2 - 1, width * 2.5, width + 2, width / 2)
    g.fill()
  }
  g.restore()
}

// Cabeza de escoba trapezoidal (en coordenadas ya giradas hacia el mango)
function broomHead(g, w, d, fill, line, band) {
  const head = () => {
    g.beginPath()
    g.moveTo(-w / 2, -d / 2)
    g.lineTo(w / 2, -d / 2)
    g.lineTo(w / 2 + d * 0.15, d / 2)
    g.lineTo(-w / 2 - d * 0.15, d / 2)
    g.closePath()
  }
  shadow(g, () => { head(); g.fill() })
  g.fillStyle = fill
  head()
  g.fill()
  g.strokeStyle = line
  g.lineWidth = 1.5
  const n = Math.round(w / 8)
  for (let i = 0; i <= n; i++) {
    const x = -w / 2 + (w * i) / n
    g.beginPath(); g.moveTo(x, -d / 2 + 2); g.lineTo(x * 1.06, d / 2 - 1); g.stroke()
  }
  g.fillStyle = band
  rr(g, -w / 2 - 2, -d / 2 - 8, w + 4, 12, 5)
  g.fill()
}

const sparkle = (g, x, y, s) => {
  g.beginPath()
  g.moveTo(x, y - s); g.lineTo(x + s * 0.3, y - s * 0.3); g.lineTo(x + s, y)
  g.lineTo(x + s * 0.3, y + s * 0.3); g.lineTo(x, y + s); g.lineTo(x - s * 0.3, y + s * 0.3)
  g.lineTo(x - s, y); g.lineTo(x - s * 0.3, y - s * 0.3)
  g.closePath(); g.fill()
}

const tools = {
  swab(g, r) {
    handle(g, 0, r * 5, 5, ['#ffffff', '#cbd5e1'])
    const head = (sh) => { g.beginPath(); g.ellipse(0, 0, r, r * 0.8, -0.6, 0, Math.PI * 2); if (!sh) return; g.fill() }
    shadow(g, () => head(true))
    const grd = g.createRadialGradient(-r * 0.3, -r * 0.3, 1, 0, 0, r)
    grd.addColorStop(0, '#ffffff')
    grd.addColorStop(1, '#d4d8e0')
    g.fillStyle = grd
    head(true)
    g.fillStyle = 'rgba(148,163,184,0.35)'
    for (let i = 0; i < 10; i++) {
      g.beginPath()
      g.arc((R1[i] - 0.5) * r, (R2[i] - 0.5) * r * 0.8, r * 0.12, 0, 7)
      g.fill()
    }
  },

  cloth(g, r) {
    const pts = Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2 + 0.3
      const k = 0.85 + R1[i] * 0.3
      return [Math.cos(a) * r * 1.15 * k, Math.sin(a) * r * k]
    })
    const shape = () => {
      g.beginPath()
      pts.forEach(([x, y], i) => {
        const [nx, ny] = pts[(i + 1) % pts.length]
        if (i === 0) g.moveTo((x + nx) / 2, (y + ny) / 2)
        else g.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
      })
      const [x0, y0] = pts[0], [x1, y1] = pts[1]
      g.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
      g.closePath()
    }
    shadow(g, () => { shape(); g.fill() })
    const grd = g.createLinearGradient(-r, -r, r, r)
    grd.addColorStop(0, '#60a5fa')
    grd.addColorStop(1, '#2563eb')
    g.fillStyle = grd
    shape()
    g.fill()
    // pliegues
    g.strokeStyle = 'rgba(30,58,138,0.45)'
    g.lineWidth = 2
    for (let i = 0; i < 3; i++) {
      g.beginPath()
      g.moveTo(-r * 0.7, -r * 0.4 + i * r * 0.4)
      g.quadraticCurveTo(0, -r * 0.2 + i * r * 0.4, r * 0.8, -r * 0.5 + i * r * 0.4)
      g.stroke()
    }
    // textura microfibra
    g.fillStyle = 'rgba(255,255,255,0.18)'
    for (let i = 0; i < 40; i++) g.fillRect((R2[i] - 0.5) * r * 1.6, (R3[i] - 0.5) * r * 1.4, 2, 2)
  },

  sponge(g, r) {
    const w = r * 1.9, h = r * 1.3
    shadow(g, () => { rr(g, -w / 2, -h / 2, w, h, r * 0.35); g.fill() })
    g.fillStyle = '#15803d'
    rr(g, -w / 2, -h / 2 + 4, w, h, r * 0.35)
    g.fill()
    const body = g.createLinearGradient(0, -h / 2, 0, h / 2)
    body.addColorStop(0, '#fde68a')
    body.addColorStop(1, '#f59e0b')
    g.fillStyle = body
    rr(g, -w / 2, -h / 2, w, h - 3, r * 0.35)
    g.fill()
    g.fillStyle = 'rgba(180,83,9,0.35)'
    for (let i = 0; i < 26; i++) {
      g.beginPath()
      g.ellipse((R1[i] * 2 - 1) * (w / 2 - 5), (R2[i] * 2 - 1) * (h / 2 - 6), (0.04 + R3[i] * 0.07) * r, (0.03 + R3[i] * 0.05) * r, R1[i] * 3, 0, 7)
      g.fill()
    }
  },

  brush(g, r) {
    const w = r * 1.9, h = r * 1.1
    shadow(g, () => { g.beginPath(); g.ellipse(0, 0, w / 2 + 4, h / 2 + 4, 0, 0, 7); g.fill() })
    // cerdas que asoman
    g.fillStyle = '#e7d3a8'
    g.beginPath(); g.ellipse(0, 0, w / 2 + 4, h / 2 + 4, 0, 0, 7); g.fill()
    g.fillStyle = 'rgba(120,80,30,0.35)'
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2
      g.beginPath(); g.arc(Math.cos(a) * (w / 2 + 1), Math.sin(a) * (h / 2 + 1), 1.4, 0, 7); g.fill()
    }
    // cuerpo de madera
    const wood = g.createLinearGradient(0, -h / 2, 0, h / 2)
    wood.addColorStop(0, '#c08a52')
    wood.addColorStop(1, '#7c4a1e')
    g.fillStyle = wood
    g.beginPath(); g.ellipse(0, 0, w / 2 - 2, h / 2 - 2, 0, 0, 7); g.fill()
    g.strokeStyle = 'rgba(60,30,10,0.3)'
    g.lineWidth = 1.5
    for (let i = -2; i <= 2; i++) {
      g.beginPath()
      g.ellipse(0, i * h * 0.08, w * 0.38 - Math.abs(i) * 4, h * 0.1, 0, 0, Math.PI)
      g.stroke()
    }
    // asa
    g.fillStyle = '#5b3412'
    rr(g, -w * 0.25, -h * 0.12, w * 0.5, h * 0.24, h * 0.12)
    g.fill()
  },

  broom(g, r) {
    handle(g, r * 0.35, r * 3.6, 9, ['#d6a76c', '#8a5a2b'])
    const w = r * 2, d = r * 0.9
    const head = () => {
      g.beginPath()
      g.moveTo(-w / 2, -d / 2)
      g.lineTo(w / 2, -d / 2)
      g.lineTo(w / 2 + 6, d / 2)
      g.lineTo(-w / 2 - 6, d / 2)
      g.closePath()
    }
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    shadow(g, () => { head(); g.fill() })
    g.fillStyle = '#facc15'
    head()
    g.fill()
    g.strokeStyle = 'rgba(161,98,7,0.55)'
    g.lineWidth = 1.5
    for (let i = 0; i <= 24; i++) {
      const x = -w / 2 + (w * i) / 24
      g.beginPath(); g.moveTo(x, -d / 2 + 2); g.lineTo(x * 1.06, d / 2 - 1); g.stroke()
    }
    g.fillStyle = '#dc2626'
    rr(g, -w / 2 - 2, -d / 2 - 8, w + 4, 12, 5)
    g.fill()
    g.restore()
  },

  mop(g, r) {
    handle(g, r * 0.25, r * 3.2, 10, ['#93c5fd', '#2563eb'])
    shadow(g, () => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill() })
    g.fillStyle = '#e2e8f0'
    g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill()
    g.lineCap = 'round'
    for (let i = 0; i < 46; i++) {
      const a = (i / 46) * Math.PI * 2 + R1[i] * 0.2
      const len = r * (0.75 + R2[i] * 0.3)
      g.strokeStyle = R3[i] > 0.5 ? '#f8fafc' : '#b8c2d1'
      g.lineWidth = 3.5
      g.beginPath()
      g.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2)
      g.quadraticCurveTo(Math.cos(a + 0.35) * len * 0.6, Math.sin(a + 0.35) * len * 0.6, Math.cos(a) * len, Math.sin(a) * len)
      g.stroke()
    }
    g.fillStyle = '#1d4ed8'
    g.beginPath(); g.arc(0, 0, r * 0.22, 0, 7); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.4)'
    g.beginPath(); g.arc(-r * 0.06, -r * 0.06, r * 0.08, 0, 7); g.fill()
  },

  wide(g, r) {
    handle(g, r * 0.1, r * 2.6, 10, ['#cbd5e1', '#64748b'], '#0f172a')
    const w = r * 2.1, d = r * 0.6
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    shadow(g, () => { rr(g, -w / 2, -d / 2, w, d, d / 2); g.fill() })
    g.fillStyle = '#0891b2'
    rr(g, -w / 2, -d / 2, w, d, d / 2)
    g.fill()
    g.fillStyle = '#67e8f9'
    rr(g, -w / 2 + 4, -d / 2 + 4, w - 8, d - 8, (d - 8) / 2)
    g.fill()
    g.strokeStyle = 'rgba(8,145,178,0.5)'
    g.lineWidth = 1.5
    for (let i = 1; i < 18; i++) {
      const x = -w / 2 + (w * i) / 18
      g.beginPath(); g.moveTo(x, -d / 2 + 6); g.lineTo(x, d / 2 - 6); g.stroke()
    }
    g.fillStyle = '#334155'
    rr(g, -12, -8, 24, 16, 5)
    g.fill()
    g.restore()
  },

  machine(g, r, t) {
    shadow(g, () => { g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill() })
    // dos cepillos giratorios delanteros
    for (const sx of [-1, 1]) {
      g.save()
      g.translate(sx * r * 0.55, -r * 0.45)
      g.rotate(t * 8 * sx)
      g.fillStyle = '#facc15'
      g.beginPath(); g.arc(0, 0, r * 0.42, 0, 7); g.fill()
      g.strokeStyle = 'rgba(161,98,7,0.7)'
      g.lineWidth = 2
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42); g.stroke()
      }
      g.restore()
    }
    // cuerpo
    const body = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 0.85)
    body.addColorStop(0, '#fdba74')
    body.addColorStop(1, '#ea580c')
    g.fillStyle = body
    rr(g, -r * 0.8, -r * 0.55, r * 1.6, r * 1.3, r * 0.35)
    g.fill()
    // cabina
    g.fillStyle = '#1e293b'
    rr(g, -r * 0.45, -r * 0.3, r * 0.9, r * 0.6, r * 0.18)
    g.fill()
    g.fillStyle = 'rgba(125,211,252,0.7)'
    rr(g, -r * 0.38, -r * 0.24, r * 0.76, r * 0.22, r * 0.1)
    g.fill()
    // luz
    g.fillStyle = Math.sin(t * 6) > 0 ? '#facc15' : '#a16207'
    g.beginPath(); g.arc(0, r * 0.5, r * 0.08, 0, 7); g.fill()
    // ruedas
    g.fillStyle = '#111827'
    for (const sx of [-1, 1]) {
      rr(g, sx * r * 0.8 - (sx > 0 ? 0 : r * 0.18), r * 0.15, r * 0.18, r * 0.5, 4)
      g.fill()
    }
  },
  broom2(g, r) {
    handle(g, r * 0.3, r * 2.6, 12, ['#a16207', '#713f12'], '#1e293b')
    const w = r * 0.95, d = r * 0.75
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    // travesaño que une las dos cabezas
    g.fillStyle = '#334155'
    rr(g, -r * 1.05, -d / 2 - 14, r * 2.1, 10, 5)
    g.fill()
    for (const sx of [-1, 1]) {
      g.save()
      g.translate(sx * r * 0.52, 0)
      broomHead(g, w, d, sx < 0 ? '#facc15' : '#fb923c', 'rgba(124,45,18,0.5)', '#2563eb')
      g.restore()
    }
    g.restore()
  },

  magic(g, r, t = 0) {
    handle(g, r * 0.35, r * 2.4, 12, ['#7c3aed', '#3b0764'], '#facc15')
    const w = r * 2, d = r * 0.85
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    const grd = g.createLinearGradient(0, -d / 2, 0, d / 2)
    grd.addColorStop(0, '#e879f9')
    grd.addColorStop(1, '#7c3aed')
    broomHead(g, w, d, grd, 'rgba(59,7,100,0.45)', '#facc15')
    // destellos que parpadean
    for (let i = 0; i < 9; i++) {
      const a = 0.5 + 0.5 * Math.sin(t * 4 + i * 1.7)
      g.fillStyle = `rgba(254,249,195,${a})`
      sparkle(g, (R1[i] - 0.5) * w * 1.2, (R2[i] - 0.5) * d * 2.2, 4 + R3[i] * 6)
    }
    g.restore()
  },

  cosmic(g, r, t = 0) {
    handle(g, r * 0.35, r * 2.2, 14, ['#1e1b4b', '#020617'], '#fbbf24')
    const w = r * 2, d = r * 0.9
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    // aura
    const aura = g.createRadialGradient(0, 0, 1, 0, 0, w * 0.75)
    aura.addColorStop(0, `rgba(56,189,248,${0.25 + 0.1 * Math.sin(t * 3)})`)
    aura.addColorStop(1, 'rgba(56,189,248,0)')
    g.fillStyle = aura
    g.beginPath(); g.arc(0, 0, w * 0.75, 0, 7); g.fill()
    const grd = g.createLinearGradient(-w / 2, -d / 2, w / 2, d / 2)
    grd.addColorStop(0, '#1e3a8a')
    grd.addColorStop(0.5, '#7e22ce')
    grd.addColorStop(1, '#0e7490')
    broomHead(g, w, d, grd, 'rgba(165,243,252,0.35)', '#fbbf24')
    // estrellas dentro de las cerdas
    for (let i = 0; i < 30; i++) {
      const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i))
      g.fillStyle = `rgba(255,255,255,${a})`
      g.beginPath()
      g.arc((R1[i + 20] - 0.5) * w * 0.9, (R2[i + 20] - 0.5) * d * 0.8, 1 + R3[i + 20] * 2, 0, 7)
      g.fill()
    }
    // pequeños planetas en órbita
    for (let i = 0; i < 3; i++) {
      const a = t * (0.8 + i * 0.3) + i * 2.1
      g.fillStyle = ['#f472b6', '#facc15', '#4ade80'][i]
      g.beginPath(); g.arc(Math.cos(a) * w * 0.62, Math.sin(a) * d * 0.9, 5 + i * 2, 0, 7); g.fill()
    }
    g.restore()
  },

  // herramientas de las lunas siguientes: la cósmica con otros colores
  // Rastrillo de escarcha: púas de hielo azul claro
  frostrake(g, r) {
    handle(g, r * 0.1, r * 2.6, 9, ['#e0f2fe', '#7dd3fc'], '#0c4a6e')
    const w = r * 2, d = r * 0.42
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    shadow(g, () => { rr(g, -w / 2, -d / 2, w, d, 4); g.fill() })
    g.fillStyle = '#0369a1'; rr(g, -w / 2, -d / 2, w, d * 0.45, 4); g.fill()
    g.fillStyle = '#bae6fd'
    for (let i = 0; i < 11; i++) {
      const x = -w / 2 + 4 + (i * (w - 8)) / 10
      g.beginPath(); g.moveTo(x - 3, -d * 0.05); g.lineTo(x + 3, -d * 0.05); g.lineTo(x, d / 2 + 4); g.closePath(); g.fill()
    }
    g.restore()
  },
  // Soplador térmico: boquilla ancha naranja que echa aire caliente
  thermal(g, r, t = 0) {
    handle(g, r * 0.1, r * 2.5, 12, ['#fed7aa', '#ea580c'], '#431407')
    const w = r * 2.1, d = r * 0.62
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    shadow(g, () => { rr(g, -w / 2, -d / 2, w, d, d / 2); g.fill() })
    g.fillStyle = '#c2410c'; rr(g, -w / 2, -d / 2, w, d, d / 2); g.fill()
    g.fillStyle = '#fdba74'; rr(g, -w / 2 + 5, -d / 2 + 5, w - 10, d - 10, (d - 10) / 2); g.fill()
    for (let i = 0; i < 6; i++) {
      g.fillStyle = `rgba(251,146,60,${0.25 + 0.2 * Math.sin(t * 9 + i)})`
      g.beginPath(); g.arc(-w / 2 + 10 + (i * (w - 20)) / 5, d / 2 + 6 + Math.sin(t * 7 + i) * 3, 5, 0, Math.PI * 2); g.fill()
    }
    g.restore()
  },
  // Quitanieves gigante: pala curva roja enorme con borde de acero
  nebula(g, r) {
    handle(g, r * 0.1, r * 2.6, 13, ['#e2e8f0', '#475569'], '#0f172a')
    const w = r * 2.3, d = r * 0.7
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    shadow(g, () => { g.beginPath(); g.moveTo(-w / 2, -d / 2); g.quadraticCurveTo(0, d * 0.2, w / 2, -d / 2); g.lineTo(w / 2, d / 2); g.quadraticCurveTo(0, d, -w / 2, d / 2); g.closePath(); g.fill() })
    g.fillStyle = '#dc2626'
    g.beginPath(); g.moveTo(-w / 2, -d / 2); g.quadraticCurveTo(0, d * 0.2, w / 2, -d / 2); g.lineTo(w / 2, d / 2); g.quadraticCurveTo(0, d, -w / 2, d / 2); g.closePath(); g.fill()
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 4
    g.beginPath(); g.moveTo(-w / 2, d / 2); g.quadraticCurveTo(0, d, w / 2, d / 2); g.stroke()
    g.fillStyle = '#fef08a'; for (const x of [-w / 2 + 8, w / 2 - 8]) { g.beginPath(); g.arc(x, -d / 2 + 6, 4, 0, Math.PI * 2); g.fill() }
    g.restore()
  },
  // Segadora: cuchilla curva de guadaña morada con dientes verdes
  scythe(g, r, t = 0) {
    handle(g, r * 0.1, r * 2.6, 9, ['#d8b4fe', '#6b21a8'], '#2e1065')
    const w = r * 2.1, d = r * 0.5
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    shadow(g, () => { g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(0, d * 1.4, w / 2, 0); g.quadraticCurveTo(0, d * 0.5, -w / 2, 0); g.fill() })
    const bl = g.createLinearGradient(0, 0, 0, d)
    bl.addColorStop(0, '#e9d5ff'); bl.addColorStop(1, '#7e22ce')
    g.fillStyle = bl
    g.beginPath(); g.moveTo(-w / 2, 0); g.quadraticCurveTo(0, d * 1.4, w / 2, 0); g.quadraticCurveTo(0, d * 0.5, -w / 2, 0); g.fill()
    g.fillStyle = '#a3e635'
    for (let i = 0; i < 9; i++) { const x = -w / 2 + 10 + (i * (w - 20)) / 8, y = d * 0.62 - Math.abs(x / w) * d * 0.5; g.beginPath(); g.moveTo(x - 3, y); g.lineTo(x + 3, y); g.lineTo(x, y + 6 + Math.sin(t * 8 + i) * 1.5); g.closePath(); g.fill() }
    g.restore()
  },
  // Linterna-escoba: cepillo con un farol que brilla en el centro
  lantern(g, r, t = 0) {
    handle(g, r * 0.1, r * 2.6, 10, ['#fef9c3', '#a16207'], '#422006')
    const w = r * 2.05, d = r * 0.5
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    const glow = 0.6 + 0.4 * Math.sin(t * 5)
    const hl = g.createRadialGradient(0, 0, 3, 0, 0, r * 1.4)
    hl.addColorStop(0, `rgba(254,240,138,${0.45 * glow})`); hl.addColorStop(1, 'rgba(254,240,138,0)')
    g.fillStyle = hl; g.beginPath(); g.arc(0, 0, r * 1.4, 0, Math.PI * 2); g.fill()
    shadow(g, () => { rr(g, -w / 2, -d / 2, w, d, 5); g.fill() })
    g.fillStyle = '#3f3f46'; rr(g, -w / 2, -d / 2, w, d * 0.5, 5); g.fill()
    g.fillStyle = '#d9f99d'; for (let i = 0; i < 14; i++) { const x = -w / 2 + 4 + (i * (w - 8)) / 13; g.fillRect(x - 1.5, 0, 3, d / 2 + 2) }
    g.fillStyle = '#facc15'; g.beginPath(); g.arc(0, -d * 0.1, d * 0.42, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#fffbeb'; g.beginPath(); g.arc(0, -d * 0.1, d * 0.2, 0, Math.PI * 2); g.fill()
    g.restore()
  },
  // Arrancaraíces: horquilla de tres púas que arranca las raíces, con raíces enredadas
  galactic(g, r, t = 0) {
    handle(g, r * 0.1, r * 2.7, 12, ['#e7e5e4', '#57534e'], '#1c1917')
    const w = r * 2.2, d = r * 0.85
    g.save()
    g.rotate(HANDLE - Math.PI / 2)
    shadow(g, () => { rr(g, -w / 2, -d * 0.2, w, d * 0.3, 5); g.fill() })
    g.fillStyle = '#78716c'; rr(g, -w / 2, -d * 0.2, w, d * 0.28, 5); g.fill()
    g.fillStyle = '#d6d3d1'
    for (let i = 0; i < 5; i++) { const x = -w / 2 + 8 + (i * (w - 16)) / 4; g.beginPath(); g.moveTo(x - 5, d * 0.05); g.lineTo(x + 5, d * 0.05); g.lineTo(x, d * 0.75); g.closePath(); g.fill() }
    g.strokeStyle = '#7c3aed'; g.lineWidth = 2.5; g.lineCap = 'round'
    for (let i = 0; i < 4; i++) { const x = -w / 2 + 14 + i * (w - 28) / 3, s = Math.sin(t * 4 + i) * 4; g.beginPath(); g.moveTo(x, d * 0.3); g.quadraticCurveTo(x + 10 + s, d * 0.5, x - 4, d * 0.8); g.stroke() }
    g.lineCap = 'butt'
    g.restore()
  },
  // lunas siguientes: la cósmica con otros colores y un halo que crece con cada una
  plasma(g, r, t = 0) { halo(g, r, t, '#fb923c'); tinted(g, 'hue-rotate(300deg) saturate(1.8) brightness(1.1)', (q) => tools.cosmic(q, r, t)) },
  vortex(g, r, t = 0) { halo(g, r, t, '#2dd4bf', 2); tinted(g, 'hue-rotate(60deg) saturate(1.7) brightness(1.15)', (q) => tools.cosmic(q, r, t)) },
  quantum(g, r, t = 0) { halo(g, r, t, '#a78bfa', 3); tinted(g, 'hue-rotate(160deg) saturate(2) brightness(1.2)', (q) => tools.cosmic(q, r, t)) },
  bigbang(g, r, t = 0) { halo(g, r, t, '#fde047', 4); tinted(g, 'saturate(2.2) brightness(1.35) contrast(1.1)', (q) => tools.cosmic(q, r, t)) },
}

// Halo de energía que gira alrededor de las herramientas de las últimas lunas (n = cuántos anillos)
function halo(g, r, t, color, n = 1) {
  g.save()
  for (let k = 0; k < n; k++) {
    g.strokeStyle = color; g.globalAlpha = 0.45 - k * 0.07; g.lineWidth = 2
    g.setLineDash([r * 0.25, r * 0.18]); g.lineDashOffset = (k % 2 ? 1 : -1) * t * r * 2
    g.beginPath(); g.arc(0, 0, r * (1.05 + k * 0.1), 0, Math.PI * 2); g.stroke()
  }
  g.restore()
}

// Dibuja con los colores teñidos (sin ctx.filter, que es muy lento: ver tint.js)
function tinted(g, filter, fn) {
  g.save()
  fn(tintCtx(g, filter))
  g.restore()
}

// Dibuja la herramienta `id` centrada en (x, y). `full` la tiñe de rojo.
export function drawTool(g, id, x, y, r, tilt, full, t) {
  g.save()
  g.translate(x, y)
  g.rotate(tilt)
  tools[id](g, r, t)
  g.restore()
  if (full) {
    g.save()
    g.strokeStyle = `rgba(239,68,68,${0.55 + 0.45 * Math.sin(t * 8)})`
    g.lineWidth = 3
    g.setLineDash([8, 6])
    g.beginPath()
    g.arc(x, y, r + 6, 0, Math.PI * 2)
    g.stroke()
    g.restore()
  }
}
