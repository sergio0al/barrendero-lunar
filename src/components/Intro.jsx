import { useEffect, useRef } from 'react'

// Intro con historia: tu nave cae sobre la Luna y el explorador (tú) sale de ella.
// Escena vista de lado. Dura unos 13 s y se puede saltar.
const LINES = [
  [0.3, 3.4, 'Año 2187. Eres barrendero espacial de la Flota de Limpieza Estelar.'],
  [3.6, 6.6, 'Una lluvia de meteoritos averió tu nave… y caíste en una Luna olvidada.'],
  [6.8, 9.8, 'Está cubierta de polvo. Límpiala, véndelo en la base y mejora tu equipo.'],
  [10, 13, 'Las piezas de tu nave las custodian cuatro jefes en cuevas ocultas. Recupéralas para volver a casa.'],
]
const END = 13.6
const IMPACT = 3.6

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }
const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }

// Nave vista de lado (mirando a la izquierda)
function ship(g, x, y, a, hatch) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  // aleta
  g.fillStyle = '#94a3b8'
  g.beginPath(); g.moveTo(40, -10); g.lineTo(70, -38); g.lineTo(78, -38); g.lineTo(66, -6); g.closePath(); g.fill()
  // casco
  const body = g.createLinearGradient(0, -26, 0, 26)
  body.addColorStop(0, '#ffffff'); body.addColorStop(1, '#cbd5e1')
  g.fillStyle = body
  g.beginPath(); g.ellipse(0, 0, 80, 26, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#64748b'; g.lineWidth = 3; g.stroke()
  g.fillStyle = '#38bdf8'; g.fillRect(-60, 4, 120, 5)
  // cabina
  g.fillStyle = '#0ea5e9'
  g.beginPath(); g.ellipse(-46, -6, 20, 12, -0.2, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); g.ellipse(-52, -10, 7, 3, -0.3, 0, Math.PI * 2); g.fill()
  // escotilla (se abre)
  g.fillStyle = '#1e293b'; g.fillRect(-6, -18, 26, 32)
  g.fillStyle = '#e2e8f0'; g.fillRect(-6 - hatch * 24, -18, 26, 32)
  g.strokeStyle = '#64748b'; g.lineWidth = 2; g.strokeRect(-6 - hatch * 24, -18, 26, 32)
  // tobera
  g.fillStyle = '#475569'; g.fillRect(76, -12, 14, 24)
  g.restore()
}

// Explorador visto de lado
function astronaut(g, x, y, walk, wave) {
  g.save()
  g.translate(x, y)
  const s = Math.sin(walk) * 6
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 8; g.lineCap = 'round'
  g.beginPath(); g.moveTo(0, -14); g.lineTo(-s, 6); g.stroke()
  g.beginPath(); g.moveTo(0, -14); g.lineTo(s, 6); g.stroke()
  g.fillStyle = '#475569'; circle(g, -s, 8, 5); g.fill(); circle(g, s, 8, 5); g.fill()
  g.fillStyle = '#334155'; g.beginPath(); g.roundRect(4, -36, 12, 22, 4); g.fill() // mochila
  g.fillStyle = '#f8fafc'; g.beginPath(); g.roundRect(-10, -38, 20, 28, 8); g.fill()
  g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.stroke()
  // brazo (saluda al final)
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 6
  const arm = wave ? -2.2 + Math.sin(wave * 10) * 0.4 : 0.4 + Math.sin(walk) * 0.4
  g.beginPath(); g.moveTo(-2, -32); g.lineTo(-2 + Math.cos(arm + Math.PI / 2) * -18, -32 + Math.sin(arm + Math.PI / 2) * 18); g.stroke()
  g.lineCap = 'butt'
  // casco
  g.fillStyle = '#f8fafc'; circle(g, -2, -48, 13); g.fill()
  g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.stroke()
  const v = g.createLinearGradient(-14, -52, -4, -42)
  v.addColorStop(0, '#38bdf8'); v.addColorStop(1, '#1e3a8a')
  g.fillStyle = v; g.beginPath(); g.ellipse(-8, -48, 7, 9, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.7)'; circle(g, -10, -52, 2); g.fill()
  g.restore()
}

export default function Intro({ onDone }) {
  const ref = useRef(null)
  const done = useRef(false)
  // App se repinta 10 veces por segundo: guardamos onDone en un ref para no reiniciar la animación
  const doneCb = useRef(onDone)
  useEffect(() => { doneCb.current = onDone }, [onDone])

  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    const finish = () => { if (!done.current) { done.current = true; doneCb.current() } }
    const resize = () => { c.width = c.clientWidth; c.height = c.clientHeight }
    resize()
    window.addEventListener('resize', resize)
    const onKey = (e) => { if ([' ', 'escape', 'enter'].includes(e.key.toLowerCase())) finish() }
    window.addEventListener('keydown', onKey)
    const t0 = performance.now()
    const dust = Array.from({ length: 90 }, (_, i) => ({ a: Math.PI + rnd(i, 1) * Math.PI, v: 80 + rnd(i, 2) * 260, r: 6 + rnd(i, 3) * 18 }))
    let raf
    const frame = (now) => {
      const t = (now - t0) / 1000
      const W = c.width, H = c.height
      const ground = H * 0.74
      const ix = W * 0.58 // donde cae la nave
      // temblor al chocar
      const shake = t > IMPACT && t < IMPACT + 0.8 ? (1 - (t - IMPACT) / 0.8) * 14 : 0
      g.save()
      g.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake)
      // cielo
      const sky = g.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#020617'); sky.addColorStop(1, '#1e1b4b')
      g.fillStyle = sky; g.fillRect(-20, -20, W + 40, H + 40)
      for (let i = 0; i < 160; i++) {
        g.fillStyle = `rgba(255,255,255,${0.3 + rnd(i, 5) * 0.7 * (0.7 + 0.3 * Math.sin(t * 2 + i))})`
        circle(g, rnd(i, 6) * W, rnd(i, 7) * ground, 0.6 + rnd(i, 8) * 1.4); g.fill()
      }
      // la Tierra a lo lejos
      g.fillStyle = '#1d4ed8'; circle(g, W * 0.14, H * 0.2, 46); g.fill()
      g.fillStyle = '#22c55e'
      g.beginPath(); g.ellipse(W * 0.13, H * 0.19, 18, 26, 0.5, 0, Math.PI * 2); g.fill()
      g.beginPath(); g.ellipse(W * 0.16, H * 0.23, 12, 9, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(255,255,255,0.35)'; circle(g, W * 0.125, H * 0.185, 12); g.fill()
      g.fillStyle = 'rgba(2,6,23,0.35)'; g.beginPath(); g.arc(W * 0.14 + 16, H * 0.2, 46, -1.2, 1.9); g.fill()
      // suelo lunar con cráteres
      g.fillStyle = '#9ca3af'
      g.beginPath(); g.moveTo(-20, ground)
      for (let x = -20; x <= W + 20; x += 40) g.lineTo(x, ground + Math.sin(x * 0.01) * 6)
      g.lineTo(W + 20, H + 20); g.lineTo(-20, H + 20); g.closePath(); g.fill()
      g.fillStyle = '#6b7280'
      for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(rnd(i, 9) * W, ground + 30 + rnd(i, 10) * (H - ground - 40), 30 + rnd(i, 11) * 50, 8 + rnd(i, 12) * 10, 0, 0, Math.PI * 2); g.fill() }
      // la nave cae
      const k = Math.min(1, t / IMPACT)
      const ease = k * k
      const sx = W + 120 - (W + 120 - ix) * ease, sy = -80 + (ground - 22 + 80) * ease
      const ang = t < IMPACT ? -0.5 + Math.sin(t * 9) * 0.05 : -0.22
      if (t < IMPACT) {
        // estela de fuego y humo
        for (let i = 0; i < 14; i++) {
          const q = i / 14
          const tx = sx + (W + 120 - ix) * 0.08 * i, ty = sy - (ground + 60) * 0.07 * i
          g.fillStyle = i < 4 ? `rgba(251,146,60,${0.8 - q})` : `rgba(148,163,184,${0.5 - q * 0.5})`
          circle(g, tx + Math.sin(t * 20 + i) * 4, ty, 18 - i * 0.6 + (i < 4 ? 6 : 0)); g.fill()
        }
      }
      // cráter del impacto
      if (t > IMPACT) { g.fillStyle = '#4b5563'; g.beginPath(); g.ellipse(ix, ground + 6, 120, 18, 0, 0, Math.PI * 2); g.fill() }
      const hatch = Math.max(0, Math.min(1, (t - 5.2) / 0.8))
      ship(g, sx, t < IMPACT ? sy : ground - 22, ang, hatch)
      // humo que sale de la nave estrellada
      if (t > IMPACT) for (let i = 0; i < 5; i++) {
        const q = ((t * 0.5 + i / 5) % 1)
        g.fillStyle = `rgba(148,163,184,${0.4 * (1 - q)})`
        circle(g, ix + 60 + q * 30, ground - 50 - q * 120, 10 + q * 20); g.fill()
      }
      // nube de polvo del choque
      if (t > IMPACT && t < IMPACT + 2.5) {
        const q = (t - IMPACT) / 2.5
        for (const d of dust) {
          g.fillStyle = `rgba(209,213,219,${0.7 * (1 - q)})`
          circle(g, ix + Math.cos(d.a) * d.v * q * 1.4, ground - Math.abs(Math.sin(d.a)) * d.v * q + 40 * q * q, d.r * (1 + q)); g.fill()
        }
      }
      // el explorador sale y camina
      if (t > 6) {
        const w = Math.min(1, (t - 6) / 3)
        const ax = ix - 6 - w * W * 0.2
        astronaut(g, ax, ground, w < 1 ? t * 8 : 0, w >= 1 ? t - 9 : 0)
      }
      g.restore()
      // textos
      for (const [a, b, text] of LINES) {
        if (t < a || t > b) continue
        const alpha = Math.min(1, (t - a) / 0.4, (b - t) / 0.4)
        g.font = `700 ${Math.max(18, Math.min(28, W / 40))}px Fredoka, system-ui`
        g.textAlign = 'center'
        g.fillStyle = `rgba(15,23,42,${0.6 * alpha})`
        const tw = g.measureText(text).width + 40
        g.beginPath(); g.roundRect(W / 2 - tw / 2, H * 0.1 - 30, tw, 50, 25); g.fill()
        g.fillStyle = `rgba(255,255,255,${alpha})`
        g.fillText(text, W / 2, H * 0.1 + 4)
      }
      // fundido final
      if (t > END - 0.8) { g.fillStyle = `rgba(0,0,0,${Math.min(1, (t - (END - 0.8)) / 0.8)})`; g.fillRect(0, 0, W, H) }
      if (t >= END) return finish()
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  return (
    <div className="absolute inset-0 z-40 bg-black font-game" onMouseDown={() => { if (!done.current) { done.current = true; doneCb.current() } }}>
      <canvas ref={ref} className="absolute inset-0 size-full" />
      <span className="absolute bottom-5 right-6 rounded-full bg-white/10 px-4 py-1.5 text-sm font-semibold text-white/80">
        Saltar: clic o espacio
      </span>
    </div>
  )
}
