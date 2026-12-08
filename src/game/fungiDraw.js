// Dibujos de la Luna Fúngica: la noche (oscuridad con agujeros de luz), nubes de esporas, setas
// luminosas, la barra de esporas y el mareo
import { CLOUD_R, GLOW_R } from './fungi'

const TAU = Math.PI * 2
let darkCv = null

// Oscuridad sobre toda la pantalla con agujeros de luz: holes = [{ x, y, r, k }] en pantalla
// (k = 0…1, cuánto ilumina). alpha = lo oscuro que está lo que no se ve
export function drawDarkness(g, W, H, holes, alpha = 0.84) {
  if (!darkCv || darkCv.width !== W || darkCv.height !== H) {
    darkCv = document.createElement('canvas')
    darkCv.width = W
    darkCv.height = H
  }
  const d = darkCv.getContext('2d')
  d.globalCompositeOperation = 'source-over'
  d.clearRect(0, 0, W, H)
  d.fillStyle = `rgba(6,3,16,${alpha})`
  d.fillRect(0, 0, W, H)
  d.globalCompositeOperation = 'destination-out'
  for (const h of holes) {
    if (h.x < -h.r || h.y < -h.r || h.x > W + h.r || h.y > H + h.r) continue
    const k = h.k ?? 1
    const gr = d.createRadialGradient(h.x, h.y, h.r * 0.2, h.x, h.y, h.r)
    gr.addColorStop(0, `rgba(0,0,0,${k})`)
    gr.addColorStop(0.7, `rgba(0,0,0,${k * 0.8})`)
    gr.addColorStop(1, 'rgba(0,0,0,0)')
    d.fillStyle = gr
    d.beginPath(); d.arc(h.x, h.y, h.r, 0, TAU); d.fill()
  }
  g.drawImage(darkCv, 0, 0)
}

// Ojos que brillan en la oscuridad (los bichos que están fuera de tu luz)
export function drawEyes(g, x, y, a, t, r) {
  const blink = Math.sin(t * 1.7 + x * 0.01) > 0.96 ? 0.2 : 1
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.fillStyle = `rgba(190,242,100,${0.85 * blink})`
  for (const s of [-1, 1]) { g.beginPath(); g.arc(r * 0.5, s * r * 0.3, Math.max(1.6, r * 0.13), 0, TAU); g.fill() }
  g.restore()
}

// Nube de esporas: niebla verde que se mueve y partículas que flotan
export function drawSporeCloud(g, x, y, t, s) {
  g.save()
  g.translate(x, y)
  for (let k = 0; k < 6; k++) {
    const a = s + k * 1.05 + t * 0.15, d = CLOUD_R * 0.35
    const cx = Math.cos(a) * d, cy = Math.sin(a) * d * 0.7, r = CLOUD_R * (0.55 + 0.1 * Math.sin(t * 0.8 + k))
    const gr = g.createRadialGradient(cx, cy, 2, cx, cy, r)
    gr.addColorStop(0, 'rgba(190,242,100,0.2)')
    gr.addColorStop(1, 'rgba(190,242,100,0)')
    g.fillStyle = gr
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill()
  }
  g.fillStyle = 'rgba(217,249,157,0.8)'
  for (let k = 0; k < 26; k++) {
    const q = (t * 0.12 + k / 26) % 1, a = k * 2.4 + s
    const d = CLOUD_R * (0.15 + ((k * 31) % 80) / 100)
    g.globalAlpha = Math.sin(q * Math.PI) * 0.9
    g.fillRect(Math.cos(a + q) * d, Math.sin(a + q) * d * 0.75 - q * 30, 2.5, 2.5)
  }
  g.globalAlpha = 1
  g.restore()
}

// Grupo de setas luminosas (dan luz en la noche y curan con el Simbionte)
export function drawGlowShroom(g, x, y, t, s, hue) {
  const p = 0.65 + 0.35 * Math.sin(t * 1.6 + s * 3)
  g.save()
  g.translate(x, y)
  const halo = g.createRadialGradient(0, 0, 6, 0, 0, GLOW_R * 0.55)
  halo.addColorStop(0, `hsla(${hue},90%,70%,${0.35 * p})`)
  halo.addColorStop(1, `hsla(${hue},90%,70%,0)`)
  g.fillStyle = halo
  g.beginPath(); g.arc(0, 0, GLOW_R * 0.55, 0, TAU); g.fill()
  for (const [dx, dy, r] of [[-14, 6, 11], [10, -8, 15], [16, 12, 8], [-4, -16, 7]]) {
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.ellipse(dx + 3, dy + 3, r, r * 0.8, 0, 0, TAU); g.fill()
    const gr = g.createRadialGradient(dx - r * 0.3, dy - r * 0.3, 1, dx, dy, r)
    gr.addColorStop(0, `hsl(${hue},100%,88%)`); gr.addColorStop(1, `hsl(${hue},80%,${45 + p * 15}%)`)
    g.fillStyle = gr; g.beginPath(); g.arc(dx, dy, r, 0, TAU); g.fill()
    g.fillStyle = `rgba(255,255,255,${0.5 + p * 0.4})`; g.beginPath(); g.arc(dx - r * 0.3, dy - r * 0.25, r * 0.22, 0, TAU); g.fill()
  }
  g.restore()
}

// Barra de esporas encima del barrendero (solo si tienes alguna); mareado: estrellitas que giran
export function drawSporeBar(g, x, y, spore, dizzy, t) {
  if (dizzy > 0) {
    g.save()
    for (let k = 0; k < 4; k++) {
      const a = t * 4 + (k / 4) * TAU
      g.fillStyle = k % 2 ? '#d9f99d' : '#f0abfc'
      g.beginPath(); g.arc(x + Math.cos(a) * 18, y + 8 + Math.sin(a) * 6, 3, 0, TAU); g.fill()
    }
    g.restore()
    return
  }
  if (spore <= 0.5) return
  const w = 46, k = Math.max(0, Math.min(1, spore / 100))
  g.save()
  g.fillStyle = 'rgba(15,23,42,0.75)'; g.beginPath(); g.roundRect(x - w / 2 - 2, y - 2, w + 4, 8, 4); g.fill()
  g.fillStyle = k > 0.7 ? '#f0abfc' : '#bef264'
  g.beginPath(); g.roundRect(x - w / 2, y, w * k, 4, 2); g.fill()
  g.fillStyle = '#d9f99d'; g.font = '700 11px system-ui'; g.textAlign = 'right'; g.textBaseline = 'middle'
  g.fillText('✺', x - w / 2 - 5, y + 2)
  g.restore()
}

// Mareado: la pantalla se tiñe de verde y morado y ondula
export function drawDizzy(g, W, H, dizzy, t) {
  if (dizzy <= 0) return
  const k = Math.min(1, dizzy)
  const vg = g.createRadialGradient(W / 2 + Math.sin(t * 3) * 60, H / 2 + Math.cos(t * 2.4) * 40, Math.min(W, H) * 0.2, W / 2, H / 2, Math.max(W, H) * 0.7)
  vg.addColorStop(0, 'rgba(190,242,100,0)')
  vg.addColorStop(0.6, `rgba(190,242,100,${0.14 * k})`)
  vg.addColorStop(1, `rgba(192,38,211,${0.32 * k})`)
  g.fillStyle = vg
  g.fillRect(0, 0, W, H)
}
