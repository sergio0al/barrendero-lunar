// Dibujo de la superficie en estilo cartoon: colores planos, contornos marcados
// y sombras simples. La luz viene siempre de arriba a la izquierda.

const hash = (i, j) => {
  const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453
  return s - Math.floor(s)
}

const shade = ([r, g, b], k) => `rgb(${Math.min(255, r * k) | 0},${Math.min(255, g * k) | 0},${Math.min(255, b * k) | 0})`

// ---------------------------------------------------------------- suelo
export function renderRock(g, W, H, P, seed) {
  const base = P.floorRgb
  const c = {
    base: shade(base, 1),
    patch: shade(base, 0.94), // manchas grandes un poco más oscuras
    bowl: shade(base, 0.86), // interior del cráter
    bowlShadow: shade(base, 0.74), // sombra dentro del cráter
    rim: shade(base, 1.07), // borde iluminado
    line: shade(base, 0.55), // contorno
  }
  g.fillStyle = c.base
  g.fillRect(0, 0, W, H)

  // manchas grandes y blandas (formas orgánicas planas)
  g.fillStyle = c.patch
  for (let k = 0; k < Math.ceil((W * H) / 90000); k++) {
    const x = hash(k, seed + 11) * W, y = hash(k, seed + 12) * H
    const r = 60 + hash(k, seed + 13) * 110
    blob(g, x, y, r, seed + k)
    g.fill()
  }

  // cráteres: pocos, grandes y claros
  const n = Math.ceil((W * H) / 45000)
  for (let k = 0; k < n; k++) {
    const x = hash(k, seed + 1) * W, y = hash(k, seed + 2) * H
    const r = 10 + hash(k, seed + 3) ** 1.8 * 50
    crater(g, x, y, r, c)
  }

  // piedras con contorno
  for (let k = 0; k < Math.ceil((W * H) / 30000); k++) {
    const x = hash(k, seed + 7) * W, y = hash(k, seed + 8) * H
    const r = 4 + hash(k, seed + 9) * 6
    g.fillStyle = 'rgba(0,0,0,0.14)'
    g.beginPath(); g.ellipse(x + 3, y + 4, r, r * 0.8, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = c.bowl
    g.strokeStyle = c.line
    g.lineWidth = 2
    g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, Math.PI * 2); g.fill(); g.stroke()
    g.fillStyle = c.rim
    g.beginPath(); g.ellipse(x - r * 0.3, y - r * 0.25, r * 0.35, r * 0.25, 0, 0, Math.PI * 2); g.fill()
  }

  // motitas
  g.fillStyle = c.bowl
  for (let k = 0; k < (W * H) / 4000; k++) {
    g.beginPath()
    g.arc(hash(k, seed + 21) * W, hash(k, seed + 22) * H, 1.5 + hash(k, seed + 23) * 1.5, 0, Math.PI * 2)
    g.fill()
  }
}

// Forma blanda irregular
function blob(g, x, y, r, seed) {
  const pts = 9
  g.beginPath()
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2
    const rr = r * (0.75 + hash(i % pts, seed) * 0.4)
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr * 0.75
    if (i === 0) g.moveTo(px, py)
    else {
      const pa = ((i - 0.5) / pts) * Math.PI * 2
      g.quadraticCurveTo(x + Math.cos(pa) * rr * 1.1, y + Math.sin(pa) * rr * 0.82, px, py)
    }
  }
  g.closePath()
}

function crater(g, x, y, r, c) {
  const ry = r * 0.8
  // borde exterior iluminado
  g.fillStyle = c.rim
  g.beginPath(); g.ellipse(x, y, r * 1.18, ry * 1.18, 0, 0, Math.PI * 2); g.fill()
  // cuenco
  g.fillStyle = c.bowl
  g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); g.fill()
  // sombra plana en la pared de arriba-izquierda
  g.save()
  g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); g.clip()
  g.fillStyle = c.bowlShadow
  g.beginPath(); g.ellipse(x - r * 0.25, y - ry * 0.3, r, ry, 0, 0, Math.PI * 2)
  g.ellipse(x + r * 0.05, y + ry * 0.05, r * 0.95, ry * 0.95, 0, 0, Math.PI * 2, true)
  g.fill()
  g.restore()
  // contorno
  g.strokeStyle = c.line
  g.lineWidth = 2.5
  g.beginPath(); g.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); g.stroke()
}

// ---------------------------------------------------------------- polvo
// Capa lisa de un solo color: cuanto más polvo, más opaca (como al principio).
export class DustLayer {
  constructor(cols, rows) {
    this.cols = cols
    this.rows = rows
    this.small = document.createElement('canvas')
    this.small.width = cols
    this.small.height = rows
    this.sctx = this.small.getContext('2d')
    this.img = this.sctx.createImageData(cols, rows)
  }

  draw(g, dust, color, W, H, cell) {
    const d = this.img.data
    const [cr, cg, cb] = color
    for (let i = 0, k = 0; i < dust.length; i++, k += 4) {
      d[k] = cr
      d[k + 1] = cg
      d[k + 2] = cb
      d[k + 3] = Math.min(1, dust[i]) * 255
    }
    this.sctx.putImageData(this.img, 0, 0)
    g.clearRect(0, 0, W, H)
    g.imageSmoothingEnabled = true
    g.drawImage(this.small, 0, 0, this.cols * cell, this.rows * cell)
  }
}
