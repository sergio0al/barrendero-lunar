// Barrer con gustito: el polvo sale en chispitas que vuelan brillando a la mochila, el bidón da un
// botecito cada vez que le entra polvo, encima del barrendero sale un «+kg» que va creciendo mientras
// sigues barriendo (racha) y suena una nota suave cada poco que sube de tono con la racha.
// Al llenar cada cuarto del bidón, un aro de luz y un acorde.
import { fmt } from './config'
import { sfx } from './audio'
import { banner, sweepNum } from './juice'

const IDLE = 0.75 // s sin recoger nada y la racha se acaba
const NOTES = 50 // notas para llenar el bidón entero (una cada 2 %)

// Colores de la racha: blanco → amarillo → naranja → rosa → violeta
const TIERS = [[255, 255, 255], [253, 224, 71], [251, 146, 60], [244, 114, 182], [192, 132, 252]]
const tierOf = (n) => Math.min(TIERS.length - 1, Math.floor(n / 8))

export function makeSweepFx() {
  return { kg: 0, idle: 9, n: 0, acc: 0, gulp: 0, pulse: 0, rings: [], quarter: -1, life: 0 }
}

// Llamar cada vez que el barrendero recoge `got` kg con la herramienta en `tip` (radio r)
export function sweepJuice(eng, got, tip, r) {
  const F = (eng.sweepFx ??= makeSweepFx())
  const cap = Math.max(1e-9, eng.capacity())
  if (F.idle > IDLE) { F.kg = 0; F.n = 0; F.acc = 0; F.life = 0 }
  F.kg += got
  F.idle = 0
  // una nota cada 2 % del bidón; la racha sube el tono
  F.acc += got / cap
  if (F.acc >= 1 / NOTES) {
    F.acc %= 1 / NOTES
    F.n++
    F.pulse = 1
    sfx('dust', F.n)
    if (F.n % 10 === 0) { // racha: cartel cada 10 notas
      const c = TIERS[tierOf(F.n)]
      banner(eng, `RACHA ×${F.n}`, `rgb(${c[0]},${c[1]},${c[2]})`, 30 + Math.min(16, F.n / 4), '', 'streak')
      sfx('streak', F.n)
    }
  }
  // numeritos «+kg» que saltan de la herramienta (uno cada poco con lo recogido entre medias)
  F.popKg = (F.popKg || 0) + got
  const now = performance.now()
  if (now - (F.popAt || 0) > 170 && F.popKg > 0.05) { sweepNum(eng, tip.x, tip.y - r, F.popKg, TIERS[tierOf(F.n)]); F.popKg = 0; F.popAt = now }
  // cuartos del bidón: aro de luz y acorde
  const q = Math.floor(Math.min(1, eng.s.bucket / cap) * 4)
  if (F.quarter < 0) F.quarter = q
  else if (q > F.quarter && q > 0) { F.quarter = q; F.rings.push({ t: 0, big: q >= 4 }); sfx('dustQuarter', q) }
  else if (q < F.quarter) F.quarter = q
  // chispitas que vuelan a la mochila (más cuanto más recoges, con tope para no bajar los FPS)
  if (got > 0.01 && eng.particles.length < 180) {
    const n = Math.min(4, Math.ceil(got * 5))
    const col = TIERS[tierOf(F.n)]
    for (let k = 0; k < n; k++)
      eng.particles.push({
        x0: tip.x + (Math.random() - 0.5) * r * 1.2, y0: tip.y + (Math.random() - 0.5) * r * 1.2,
        t: 0, d: 0.38 + Math.random() * 0.28, arc: (Math.random() - 0.5) * 90, s: 1.6 + Math.random() * 1.8,
        spark: Math.random() < 0.35, col, me: true, tw: Math.random() * 6.28,
      })
  }
}

// Cada fotograma (antes de quitar las partículas que han llegado)
export function tickSweepFx(eng, dt) {
  const F = (eng.sweepFx ??= makeSweepFx())
  let arrived = 0
  for (const p of eng.particles) if (p.me && p.t >= 1) arrived++
  if (arrived) F.gulp = Math.min(1, F.gulp + arrived * 0.08)
  F.gulp = Math.max(0, F.gulp - dt * 3.2)
  F.pulse = Math.max(0, F.pulse - dt * 5)
  F.idle += dt
  if (F.kg > 0) F.life += dt
  for (const r of F.rings) r.t += dt
  F.rings = F.rings.filter((r) => r.t < (r.big ? 1 : 0.7))
}

// Las partículas del polvo volando a la mochila (tx, ty = mochila en pantalla)
export function drawDustParticle(g, q, x, y, base) {
  const k = q.t
  const sz = q.s * (1 - k * 0.55)
  if (!q.me) { g.fillStyle = base; g.beginPath(); g.arc(x, y, sz, 0, 7); g.fill(); return }
  const [r, gg, b] = q.col
  // halo suave + núcleo brillante (sin shadowBlur: va rápido)
  g.fillStyle = `rgba(${r},${gg},${b},${0.22 * (1 - k * 0.5)})`
  g.beginPath(); g.arc(x, y, sz * 2.6, 0, 7); g.fill()
  g.fillStyle = base
  g.beginPath(); g.arc(x, y, sz, 0, 7); g.fill()
  if (q.spark) { // estrellita de 4 puntas que parpadea
    const tw = 0.6 + 0.4 * Math.sin(q.tw + k * 18)
    const L = sz * 2.4 * tw
    g.fillStyle = `rgba(255,255,255,${0.9 * tw})`
    g.fillRect(x - L, y - 0.6, L * 2, 1.2)
    g.fillRect(x - 0.6, y - L, 1.2, L * 2)
  }
}

// Escala del bidón (botecito al tragar polvo)
export const canisterScale = (eng) => 1 + (eng.sweepFx?.gulp || 0) * 0.14

// Aros de los cuartos del bidón y el «+kg» de la racha encima del barrendero
export function drawSweepCombo(g, eng, cx, cy, plateY) {
  const F = eng.sweepFx
  if (!F) return
  for (const r of F.rings) {
    const life = r.big ? 1 : 0.7, k = r.t / life
    g.strokeStyle = r.big ? `rgba(250,204,21,${1 - k})` : `rgba(255,255,255,${0.8 * (1 - k)})`
    g.lineWidth = (r.big ? 5 : 3) * (1 - k) + 1
    g.beginPath(); g.arc(cx, plateY + 10, 14 + k * (r.big ? 140 : 80), 0, 7); g.stroke()
  }
  if (F.kg <= 0 || F.idle > IDLE + 0.35) return
  const fade = F.idle > IDLE ? 1 - (F.idle - IDLE) / 0.35 : 1
  const appear = Math.min(1, F.life / 0.18)
  const col = TIERS[tierOf(F.n)]
  const size = Math.min(30, 16 + F.n * 0.35) * (1 + F.pulse * 0.22) * (0.6 + 0.4 * appear)
  const y = cy - 58 - (F.idle > IDLE ? (F.idle - IDLE) * 50 : 0)
  g.save()
  g.globalAlpha = Math.max(0, fade)
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
  g.font = `700 ${size.toFixed(1)}px Fredoka, system-ui`
  const txt = `+${fmt(Math.floor(F.kg))} kg`
  g.lineWidth = 5; g.strokeStyle = 'rgba(15,23,42,0.85)'; g.strokeText(txt, cx, y)
  g.fillStyle = `rgb(${col[0]},${col[1]},${col[2]})`; g.fillText(txt, cx, y)
  if (F.n >= 8) { // racha: «×N» pequeño al lado
    const tx = cx + g.measureText(txt).width / 2 + 6
    g.font = `700 ${Math.round(12 + F.pulse * 3)}px Fredoka, system-ui`
    g.textAlign = 'left'
    g.lineWidth = 4; g.strokeText(`×${F.n}`, tx, y - size * 0.35)
    g.fillStyle = '#fde68a'; g.fillText(`×${F.n}`, tx, y - size * 0.35)
  }
  g.restore()
}
