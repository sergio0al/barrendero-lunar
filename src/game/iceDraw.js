// Dibujos de la Luna Glacial: ventisca (copos y niebla fría en los bordes), géiseres termales,
// el barrendero congelado y el termómetro del frío
const TAU = Math.PI * 2

// Copos de nieve: se mueven con la cámara (parallax) y con el viento; siempre los mismos (sin azar por fotograma)
const FLAKES = Array.from({ length: 140 }, (_, i) => {
  const r = (n) => { const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return x - Math.floor(x) }
  return { x: r(1), y: r(2), s: 1 + r(3) * 2.6, v: 30 + r(4) * 60, d: 0.4 + r(5) * 0.9, w: r(6) * TAU }
})
// camX, camY = posición del mundo en el centro de la pantalla; strong = 0…1 (ventisca del jefe = 1)
export function drawSnow(g, W, H, t, camX, camY, strong = 0) {
  g.save()
  const n = Math.round(FLAKES.length * (0.55 + strong * 0.45))
  g.fillStyle = '#ffffff'
  for (let i = 0; i < n; i++) {
    const f = FLAKES[i]
    const wind = 40 + strong * 260
    let x = (f.x * W * 1.2 - camX * f.d * 0.25 + t * wind * f.d + Math.sin(t * 1.3 + f.w) * 14) % (W * 1.2)
    let y = (f.y * H * 1.2 - camY * f.d * 0.25 + t * f.v) % (H * 1.2)
    if (x < 0) x += W * 1.2
    if (y < 0) y += H * 1.2
    g.globalAlpha = 0.35 + f.d * 0.45
    g.beginPath(); g.arc(x - W * 0.1, y - H * 0.1, f.s * (0.8 + strong * 0.4), 0, TAU); g.fill()
  }
  g.globalAlpha = 1
  // niebla fría en los bordes
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.42 - strong * 0.2), W / 2, H / 2, Math.max(W, H) * 0.72)
  vg.addColorStop(0, 'rgba(224,242,254,0)')
  vg.addColorStop(1, `rgba(224,242,254,${0.32 + strong * 0.5})`)
  g.fillStyle = vg
  g.fillRect(0, 0, W, H)
  g.restore()
}

// Escarcha que va cubriendo la pantalla cuando tienes mucho frío (cold 0…100)
export function drawFrost(g, W, H, cold) {
  if (cold > 45) return
  const k = 1 - cold / 45
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * (0.5 - k * 0.22), W / 2, H / 2, Math.max(W, H) * 0.65)
  vg.addColorStop(0, 'rgba(186,230,253,0)')
  vg.addColorStop(1, `rgba(186,230,253,${0.25 + k * 0.45})`)
  g.fillStyle = vg
  g.fillRect(0, 0, W, H)
}

// Géiser termal: charco de agua caliente con vapor que sube
export function drawGeyser(g, x, y, t) {
  g.save()
  g.translate(x, y)
  const warm = g.createRadialGradient(0, 0, 10, 0, 0, 120)
  warm.addColorStop(0, 'rgba(251,146,60,0.18)'); warm.addColorStop(1, 'rgba(251,146,60,0)')
  g.fillStyle = warm; g.beginPath(); g.arc(0, 0, 120, 0, TAU); g.fill()
  g.fillStyle = '#64748b'; g.beginPath(); g.ellipse(0, 0, 34, 24, 0, 0, TAU); g.fill()
  const water = g.createRadialGradient(-4, -3, 2, 0, 0, 26)
  water.addColorStop(0, '#99f6e4'); water.addColorStop(1, '#0d9488')
  g.fillStyle = water; g.beginPath(); g.ellipse(0, 0, 27, 18, 0, 0, TAU); g.fill()
  for (let k = 0; k < 3; k++) { // burbujas
    const a = t * 2 + k * 2.1
    g.fillStyle = 'rgba(240,253,250,0.7)'; g.beginPath(); g.arc(Math.cos(a) * 12, Math.sin(a * 1.3) * 7, 2 + (k % 2), 0, TAU); g.fill()
  }
  for (let k = 0; k < 6; k++) { // vapor
    const p = (t * 0.45 + k / 6) % 1
    g.fillStyle = `rgba(241,245,249,${0.45 * (1 - p)})`
    g.beginPath(); g.arc(Math.sin(t + k * 1.7) * 10 * p, -p * 70, 9 + p * 18, 0, TAU); g.fill()
  }
  g.restore()
}

// Bloque de hielo encima del barrendero congelado
export function drawIceBlock(g, x, y, k = 1) {
  g.save()
  g.translate(x, y)
  g.globalAlpha = Math.min(1, k * 3)
  g.fillStyle = 'rgba(186,230,253,0.6)'; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 2
  g.beginPath(); g.moveTo(-22, -14); g.lineTo(-8, -26); g.lineTo(18, -22); g.lineTo(26, 2); g.lineTo(14, 24); g.lineTo(-16, 22); g.lineTo(-26, 4); g.closePath(); g.fill(); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1.5
  g.beginPath(); g.moveTo(-12, -16); g.lineTo(-4, -4); g.lineTo(10, -14); g.stroke()
  g.restore()
}

// Termómetro debajo del barrendero (solo si no está lleno)
export function drawColdBar(g, x, y, cold, frozen) {
  if (cold >= 99.5 && !frozen) return
  const w = 46, k = Math.max(0, Math.min(1, cold / 100))
  g.save()
  g.fillStyle = 'rgba(15,23,42,0.75)'; g.beginPath(); g.roundRect(x - w / 2 - 2, y - 2, w + 4, 8, 4); g.fill()
  g.fillStyle = frozen ? '#e0f2fe' : k < 0.3 ? '#38bdf8' : '#7dd3fc'
  g.beginPath(); g.roundRect(x - w / 2, y, w * (frozen ? 1 : k), 4, 2); g.fill()
  g.fillStyle = '#e0f2fe'; g.font = '700 11px system-ui'; g.textAlign = 'right'; g.textBaseline = 'middle'
  g.fillText('❄', x - w / 2 - 5, y + 2)
  g.restore()
}
