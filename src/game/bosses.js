import { moonK } from './aliens'
// Jefes de las cuevas: uno distinto en cada cueva, en una arena grande al fondo.
// Al derrotarlo te da una pieza de la Supernave. Por debajo de la mitad de vida se enfadan (fase 2).
// El Ojo Abisal (hard) es MUY difícil: mucha más vida (y más en cada luna), 3 fases con escudo
// y refuerzos al cambiar, más balas, más daño, un ataque nuevo en la fase 3 y no te curas solo.
//
// El motor les pasa un `ctx` con:
//   px, py: dónde estás · arena: { x, y, r }
//   shoot(x, y, a, speed, r, dmg, color)  → bola
//   ring(x, y, maxR, speed, dmg, color)   → onda expansiva
//   mark(x, y, r, delay, dmg, color)      → zona marcada que explota tras `delay`
//   spawn(type, x, y)                     → enemigo
export const BOSSES = [
  { id: 'larva', name: 'Reina Larva', hp: 40, r: 46, v: 75, color: '#84cc16', part: 'engine' },
  { id: 'golem', name: 'Golem de Cristal', hp: 60, r: 56, v: 42, color: '#22d3ee', part: 'wings' },
  { id: 'eye', name: 'Ojo Abisal', hp: 780, r: 44, v: 80, color: '#f43f5e', part: 'cockpit', hard: true, contact: 60, dmgK: 1.3 },
  { id: 'king', name: 'Rey Alien', hp: 100, r: 60, v: 70, color: '#a855f7', part: 'core' },
]
export const CONTACT_DMG = 45
export const BOSS_DMG = 1.6 // multiplicador del daño de los ataques de los jefes

export const PHASE_SHIELD = 3 // s invulnerable al cambiar de fase (jefes difíciles)

// moonLv: en cada luna nueva los jefes difíciles tienen más vida
export function makeBoss(i, x, y, moonLv = 0) {
  const B = BOSSES[i]
  const hp = B.hard ? Math.round(B.hp * moonK(moonLv) ** 0.8) : B.hp
  return { i, id: B.id, x, y, a: 0, hp, max: hp, hit: 0, t: 0, next: B.hard ? 1.5 : 2, state: 'walk', dash: null, spin: 0, trail: [], fade: 1, phase: 0, shield: 0 }
}

// Fase de un jefe difícil según la vida que le queda: 0 (>66 %), 1 (>33 %), 2 (resto)
export const phaseOf = (b) => (b.hp > b.max * 0.66 ? 0 : b.hp > b.max * 0.33 ? 1 : 2)
export const PHASE_NAMES = ['', ' · ¡FURIOSO!', ' · ¡FRENESÍ!']

const aimAt = (b, ctx) => Math.atan2(ctx.py - b.y, ctx.px - b.x)
const fan = (ctx, b, a0, n, spread, speed, r, dmg, color) => {
  for (let k = 0; k < n; k++) ctx.shoot(b.x, b.y, a0 + (n > 1 ? (k / (n - 1) - 0.5) * spread : 0), speed, r, dmg, color)
}
const ringShots = (ctx, b, n, off, speed, r, dmg, color) => {
  for (let k = 0; k < n; k++) ctx.shoot(b.x, b.y, off + (k / n) * Math.PI * 2, speed, r, dmg, color)
}

// Elige y ejecuta los ataques. Devuelve nada; mueve al jefe y llama a ctx.
export function updateBoss(b, dt, ctx0) {
  const B = BOSSES[b.i]
  // los jefes difíciles hacen más daño con todos sus ataques
  const K = B.dmgK || 1
  const ctx = K === 1 ? ctx0 : {
    ...ctx0,
    shoot: (x, y, a, speed, r, dmg, color) => ctx0.shoot(x, y, a, speed, r, dmg * K, color),
    ring: (x, y, max, speed, dmg, color) => ctx0.ring(x, y, max, speed, dmg * K, color),
    mark: (x, y, r, delay, dmg, color) => ctx0.mark(x, y, r, delay, dmg * K, color),
  }
  const ph = B.hard ? phaseOf(b) : b.hp < b.max / 2 ? 1 : 0
  const rage = ph >= 1
  const frenzy = ph >= 2
  const k = B.hard ? [1.15, 1.5, 1.9][ph] : rage ? 1.5 : 1 // cada fase todo va más rápido
  b.t += dt
  b.hit = Math.max(0, b.hit - dt)
  b.a = aimAt(b, ctx)
  // jefe difícil: al cambiar de fase, escudo, onda expansiva y refuerzos
  if (B.hard && ph > b.phase) {
    b.phase = ph
    b.shield = PHASE_SHIELD
    b.spin = 0
    b.burst = 0
    ctx.ring(b.x, b.y, ctx.arena.r * 1.6, 340, 30, B.color)
    ringShots(ctx, b, 24, Math.random(), 260, 10, 15, B.color)
    const adds = ph === 2 ? ['spitter', 'spitter', 'bomber', 'bomber'] : ['spitter', 'spitter', 'bomber']
    for (const type of adds) {
      const a = Math.random() * Math.PI * 2
      ctx.spawn(type, b.x + Math.cos(a) * (B.r + 60), b.y + Math.sin(a) * (B.r + 60))
    }
  }
  if (b.shield > 0) {
    // invulnerable: gira en el sitio disparando en espiral
    b.shield -= dt
    b.spinCd = (b.spinCd || 0) - dt
    if (b.spinCd <= 0) {
      b.spinCd = 0.16
      b.spinA = (b.spinA || 0) + 0.45
      for (let a = 0; a < 4; a++) ctx.shoot(b.x, b.y, b.spinA + (a / 4) * Math.PI * 2, 230, 8, 10, B.color)
    }
    return
  }
  const keepIn = () => {
    const dx = b.x - ctx.arena.x, dy = b.y - ctx.arena.y, d = Math.hypot(dx, dy), m = ctx.arena.r - B.r - 10
    if (d > m) { b.x = ctx.arena.x + (dx / d) * m; b.y = ctx.arena.y + (dy / d) * m }
  }
  // embestida en curso (aviso y carrera)
  if (b.dash) {
    b.dash.t -= dt
    if (b.dash.t > b.dash.run) { keepIn(); return } // aviso: se queda quieto temblando
    b.x += Math.cos(b.dash.a) * 560 * k * dt
    b.y += Math.sin(b.dash.a) * 560 * k * dt
    keepIn()
    if (b.dash.t <= 0) b.dash = null
    return
  }
  // ráfaga en curso (ojo)
  if (b.burst > 0) {
    b.burstCd -= dt
    if (b.burstCd <= 0) {
      b.burstCd = B.hard ? (frenzy ? 0.1 : 0.14) : 0.18
      b.burst--
      if (B.hard) fan(ctx, b, aimAt(b, ctx), frenzy ? 5 : rage ? 3 : 2, 0.4, 420, 8, 15, '#fb7185')
      else fan(ctx, b, aimAt(b, ctx), rage ? 3 : 1, 0.3, 380, 8, 15, '#fb7185')
    }
  }
  // giro de espiral en curso
  if (b.spin > 0) {
    b.spin -= dt
    b.spinCd = (b.spinCd || 0) - dt
    if (b.spinCd <= 0) {
      b.spinCd = (B.hard ? 0.11 : 0.12) / k
      b.spinA = (b.spinA || 0) + (b.spinDir || 1) * (B.hard ? 0.33 : 0.35)
      const arms = B.hard ? (frenzy ? 5 : rage ? 4 : 3) : rage ? 3 : 2
      for (let a = 0; a < arms; a++) ctx.shoot(b.x, b.y, b.spinA + (a / arms) * Math.PI * 2, B.hard ? 240 : 210, 8, B.hard ? 10 : 8, B.color)
    }
    return
  }
  // andar hacia ti (sin pegarse del todo, salvo la larva y el rey)
  const d = Math.hypot(ctx.px - b.x, ctx.py - b.y)
  const want = b.id === 'eye' || b.id === 'golem' ? 260 : 0
  if (d > want) { b.x += Math.cos(b.a) * B.v * k * dt; b.y += Math.sin(b.a) * B.v * k * dt }
  keepIn()
  if (b.id === 'larva') { b.trail.unshift([b.x, b.y]); b.trail.length = Math.min(b.trail.length, 40) }
  b.next -= dt
  if (b.next > 0) return
  const pick = (n) => Math.floor(Math.random() * n)
  if (b.id === 'larva') {
    const a = pick(3)
    if (a === 0) b.dash = { a: aimAt(b, ctx), t: 1.6, run: 0.8 } // aviso 0,8 s y carrera 0,8 s
    else if (a === 1) fan(ctx, b, aimAt(b, ctx), rage ? 7 : 5, 1.0, 260, 9, 15, '#bef264')
    else for (let s = 0; s < (rage ? 4 : 3); s++) ctx.spawn('runner', b.x + (Math.random() - 0.5) * 120, b.y + (Math.random() - 0.5) * 120)
    b.next = (a === 0 ? 2.2 : 1.8) / k
  } else if (b.id === 'golem') {
    const a = pick(3)
    if (a === 0) ringShots(ctx, b, rage ? 16 : 12, Math.random(), 220, 10, 18, '#67e8f9')
    else if (a === 1) ctx.ring(b.x, b.y, rage ? 480 : 380, 300, 25, '#22d3ee')
    else for (let s = 0; s < (rage ? 8 : 5); s++) ctx.mark(ctx.px + (Math.random() - 0.5) * 300, ctx.py + (Math.random() - 0.5) * 300, 46, 1.1, 22, '#22d3ee')
    b.next = 2.3 / k
  } else if (b.id === 'eye') {
    const aim = aimAt(b, ctx)
    const a = pick(frenzy ? 4 : 3)
    if (a === 0) { b.burst = frenzy ? 8 : rage ? 6 : 4; b.burstCd = 0 } // ráfagas
    else if (a === 1) { // teletransporte y, al aparecer, una corona de balas
      const ang = Math.random() * Math.PI * 2, rr = Math.random() * (ctx.arena.r - 120)
      b.x = ctx.arena.x + Math.cos(ang) * rr; b.y = ctx.arena.y + Math.sin(ang) * rr; b.fade = 0
      if (rage) ringShots(ctx, b, frenzy ? 20 : 14, Math.random(), 230, 9, 15, '#fb7185')
    } else if (a === 2) { b.spin = 2.4; b.spinDir = Math.random() < 0.5 ? 1 : -1 }
    else { // fase 3: mirada en abanico doble muy rápida y una marca donde estás
      fan(ctx, b, aim, 15, 2.2, 360, 8, 15, '#f43f5e')
      fan(ctx, b, aim + 0.08, 15, 2.2, 250, 8, 15, '#fda4af')
      ctx.mark(ctx.px, ctx.py, 60, 0.8, 26, '#f43f5e')
    }
    b.next = (a === 2 ? 2.6 : 1.2) / k
  } else {
    const a = pick(4)
    if (a === 0) b.dash = { a: aimAt(b, ctx), t: 1.4, run: 0.7 }
    else if (a === 1) ringShots(ctx, b, rage ? 20 : 14, Math.random(), 230, 10, 18, '#c084fc')
    else if (a === 2) for (let s = 0; s < 2; s++) ctx.spawn('brute', b.x + (Math.random() - 0.5) * 160, b.y + (Math.random() - 0.5) * 160)
    else b.spin = 2
    b.next = 2 / k
  }
}

// ---------------------------------------------------------------- dibujo
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }

export function drawBoss(g, b, x, y, t, toScreen) {
  const B = BOSSES[b.i]
  const r = B.r
  g.save()
  b.fade = Math.min(1, (b.fade ?? 1) + 0.04)
  g.globalAlpha = b.fade
  // aviso de embestida: tiembla y brilla
  const warn = b.dash && b.dash.t > b.dash.run
  const sx = warn ? (Math.random() - 0.5) * 6 : 0
  if (b.id === 'larva') {
    // cuerpo de segmentos que siguen a la cabeza
    for (let s = b.trail.length - 1; s > 0; s -= 5) {
      const [wx, wy] = toScreen(b.trail[s][0], b.trail[s][1])
      const k = 1 - s / 50
      g.fillStyle = b.hit > 0 ? '#fecaca' : s % 10 ? '#65a30d' : '#4d7c0f'
      circle(g, wx, wy, r * 0.75 * k); g.fill()
      g.strokeStyle = '#365314'; g.lineWidth = 3; g.stroke()
    }
  }
  g.translate(x + sx, y)
  g.fillStyle = 'rgba(0,0,0,0.3)'
  g.beginPath(); g.ellipse(6, 10, r * 1.1, r * 0.9, 0, 0, Math.PI * 2); g.fill()
  if (warn) { g.fillStyle = 'rgba(239,68,68,0.35)'; circle(g, 0, 0, r * 1.5); g.fill() }
  // escudo de cambio de fase (invulnerable)
  if (b.shield > 0) {
    const p = 0.5 + 0.5 * Math.sin(t * 12)
    g.fillStyle = `rgba(255,255,255,${0.12 + p * 0.1})`
    circle(g, 0, 0, r * 1.45); g.fill()
    g.strokeStyle = B.color; g.lineWidth = 4; g.setLineDash([14, 8]); g.lineDashOffset = -t * 60
    circle(g, 0, 0, r * 1.45); g.stroke()
    g.setLineDash([])
  }
  g.rotate(b.a)
  const hit = b.hit > 0
  if (b.id === 'larva') {
    g.fillStyle = hit ? '#fecaca' : '#84cc16'; circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#365314'; g.lineWidth = 4; g.stroke()
    g.strokeStyle = '#1a2e05'; g.lineWidth = 7; g.lineCap = 'round'
    const m = Math.sin(t * 8) * 0.3
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(r * 0.7, s * r * 0.4); g.quadraticCurveTo(r * 1.4, s * r * (0.5 + m), r * 1.2, s * r * 0.05); g.stroke() }
    g.lineCap = 'butt'
    for (const s of [-1, 1]) { g.fillStyle = '#fef08a'; circle(g, r * 0.4, s * r * 0.35, r * 0.18); g.fill(); g.fillStyle = '#000'; circle(g, r * 0.47, s * r * 0.35, r * 0.08); g.fill() }
    // corona: banda dorada con tres picos hacia atrás y joyas
    g.fillStyle = '#facc15'; g.strokeStyle = '#a16207'; g.lineWidth = 2.5
    g.beginPath()
    g.moveTo(-r * 0.15, -r * 0.42)
    for (const [px, py] of [[-r * 0.85, -r * 0.5], [-r * 0.35, -r * 0.2], [-r * 0.95, 0], [-r * 0.35, r * 0.2], [-r * 0.85, r * 0.5]]) g.lineTo(px, py)
    g.lineTo(-r * 0.15, r * 0.42)
    g.closePath(); g.fill(); g.stroke()
    for (const [jx, jy, jc] of [[-r * 0.3, 0, '#ef4444'], [-r * 0.25, -r * 0.27, '#38bdf8'], [-r * 0.25, r * 0.27, '#38bdf8']]) { g.fillStyle = jc; circle(g, jx, jy, r * 0.07); g.fill() }
  } else if (b.id === 'golem') {
    g.fillStyle = hit ? '#fecaca' : '#475569'
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.fill()
    g.strokeStyle = '#1e293b'; g.lineWidth = 5; g.stroke()
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5
      g.fillStyle = i % 2 ? '#22d3ee' : '#67e8f9'
      g.beginPath(); g.moveTo(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7); g.lineTo(Math.cos(a + 0.15) * r * 1.35, Math.sin(a + 0.15) * r * 1.35); g.lineTo(Math.cos(a + 0.35) * r * 0.75, Math.sin(a + 0.35) * r * 0.75); g.closePath(); g.fill()
    }
    const p = 0.6 + 0.4 * Math.sin(t * 5)
    g.fillStyle = `rgba(103,232,249,${p})`; circle(g, 0, 0, r * 0.38); g.fill()
    g.fillStyle = '#ecfeff'; circle(g, r * 0.1, 0, r * 0.15); g.fill()
  } else if (b.id === 'eye') {
    g.strokeStyle = '#881337'; g.lineWidth = 7; g.lineCap = 'round'
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * 0.6 + (i / 5) * Math.PI * 0.8, w = Math.sin(t * 4 + i) * 0.3
      g.beginPath(); g.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8)
      g.quadraticCurveTo(Math.cos(a + w) * r * 1.5, Math.sin(a + w) * r * 1.5, Math.cos(a - w) * r * 2, Math.sin(a - w) * r * 2); g.stroke()
    }
    g.lineCap = 'butt'
    g.fillStyle = hit ? '#fecaca' : '#fff1f2'; circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#be123c'; g.lineWidth = 3; g.stroke()
    g.strokeStyle = 'rgba(190,18,60,0.4)'; g.lineWidth = 1.5
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95); g.lineTo(Math.cos(a + 0.2) * r * 0.55, Math.sin(a + 0.2) * r * 0.55); g.stroke() }
    g.fillStyle = '#e11d48'; circle(g, r * 0.35, 0, r * 0.45); g.fill()
    g.fillStyle = '#000'; circle(g, r * 0.45, 0, r * 0.2); g.fill()
    g.fillStyle = '#fff'; circle(g, r * 0.32, -r * 0.15, r * 0.08); g.fill()
  } else {
    // rey alien: cuatro brazos, cuerpo morado y corona dorada
    g.strokeStyle = '#3b0764'; g.lineWidth = 10; g.lineCap = 'round'
    for (let i = 0; i < 4; i++) {
      const a = (i < 2 ? -1 : 1) * (0.9 + (i % 2) * 0.7), w = Math.sin(t * 6 + i) * 0.25
      g.beginPath(); g.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); g.lineTo(Math.cos(a + w) * r * 1.5, Math.sin(a + w) * r * 1.5); g.stroke()
      g.fillStyle = '#facc15'; circle(g, Math.cos(a + w) * r * 1.5, Math.sin(a + w) * r * 1.5, 7); g.fill()
    }
    g.lineCap = 'butt'
    const body = g.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r)
    body.addColorStop(0, hit ? '#fecaca' : '#d8b4fe'); body.addColorStop(1, hit ? '#b91c1c' : '#6b21a8')
    g.fillStyle = body; circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#3b0764'; g.lineWidth = 4; g.stroke()
    for (const s of [-1, 1]) { g.fillStyle = '#fef08a'; circle(g, r * 0.45, s * r * 0.25, r * 0.16); g.fill(); g.fillStyle = '#dc2626'; circle(g, r * 0.5, s * r * 0.25, r * 0.08); g.fill() }
    g.fillStyle = '#facc15'
    g.beginPath(); g.moveTo(-r * 0.2, -r * 0.6)
    for (let i = 0; i <= 6; i++) g.lineTo(-r * 0.2 - (i % 2 ? 0 : r * 0.35), -r * 0.6 + (i * r * 1.2) / 6)
    g.lineTo(-r * 0.2, r * 0.6); g.closePath(); g.fill()
    g.fillStyle = '#ef4444'; circle(g, -r * 0.45, 0, 6); g.fill()
  }
  g.restore()
}
