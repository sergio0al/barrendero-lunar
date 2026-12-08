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
  // Luna Glacial: cada cueva tiene su jefe de hielo (base = el jefe al que sustituye; guarda la misma pieza).
  // Son más duros que los de la primera luna y sus golpes te enfrían
  { id: 'yeti', name: 'Yeti Colosal', hp: 70, r: 56, v: 85, color: '#bae6fd', part: 'engine', ice: true, base: 0 },
  { id: 'hydra', name: 'Hidra de Escarcha', hp: 90, r: 52, v: 45, color: '#38bdf8', part: 'wings', ice: true, base: 1 },
  { id: 'wraith', name: 'Espectro Gélido', hp: 900, r: 44, v: 90, color: '#a5f3fc', part: 'cockpit', hard: true, contact: 60, dmgK: 1.35, ice: true, base: 2 },
  { id: 'mammoth', name: 'Mamut Glacial', hp: 130, r: 62, v: 75, color: '#7dd3fc', part: 'core', ice: true, base: 3 },
  // Luna Fúngica: jefes de las grutas de raíces. Aún más duros y sus golpes te llenan de esporas
  { id: 'toadstool', name: 'Seta Reina', hp: 95, r: 54, v: 80, color: '#d946ef', part: 'engine', fungi: true, base: 0 },
  { id: 'mossgolem', name: 'Gólem de Musgo', hp: 120, r: 60, v: 40, color: '#84cc16', part: 'wings', fungi: true, base: 1 },
  { id: 'myceye', name: 'Ojo Micelial', hp: 1020, r: 44, v: 85, color: '#facc15', part: 'cockpit', hard: true, contact: 60, dmgK: 1.4, fungi: true, base: 2 },
  { id: 'rootking', name: 'Rey Raíz', hp: 170, r: 62, v: 70, color: '#a855f7', part: 'core', fungi: true, base: 3 },
]
// Jefe de la cueva según la luna (en la Luna Glacial salen los de hielo y en la Fúngica los de las grutas)
export const caveBossFor = (base, moon) => (moon === 1 ? BOSSES.findIndex((B) => B.ice && B.base === base) : moon === 2 ? BOSSES.findIndex((B) => B.fungi && B.base === base) : base)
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
    const adds = B.ice
      ? ph === 2 ? ['icespitter', 'icespitter', 'shardbomb', 'shardbomb', 'moth'] : ['icespitter', 'shardbomb', 'moth']
      : B.fungi ? ph === 2 ? ['sporespitter', 'sporespitter', 'puffball', 'puffball', 'lurker'] : ['sporespitter', 'puffball', 'mimic']
      : ph === 2 ? ['spitter', 'spitter', 'bomber', 'bomber'] : ['spitter', 'spitter', 'bomber']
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
      const bc = B.ice ? '#e0f2fe' : B.fungi ? '#fef08a' : '#fb7185'
      if (B.hard) fan(ctx, b, aimAt(b, ctx), frenzy ? 5 : rage ? 3 : 2, 0.4, 420, 8, 15, bc)
      else fan(ctx, b, aimAt(b, ctx), rage ? 3 : 1, 0.3, 380, 8, 15, bc)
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
  const want = b.id === 'eye' || b.id === 'golem' || b.id === 'wraith' || b.id === 'myceye' ? 260 : b.id === 'hydra' || b.id === 'mossgolem' ? 300 : 0
  if (d > want) { b.x += Math.cos(b.a) * B.v * k * dt; b.y += Math.sin(b.a) * B.v * k * dt }
  keepIn()
  if (b.id === 'larva') { b.trail.unshift([b.x, b.y]); b.trail.length = Math.min(b.trail.length, 40) }
  b.next -= dt
  if (b.next > 0) return
  const pick = (n) => Math.floor(Math.random() * n)
  if (b.id === 'toadstool') {
    // Seta Reina: embestida, abanico de esporas, lluvia de pedos-bola sobre ti o llama a sus esporitas
    const a = pick(4)
    const aim = aimAt(b, ctx)
    if (a === 0) b.dash = { a: aim, t: 1.4, run: 0.75 }
    else if (a === 1) for (let v = 0; v < (rage ? 3 : 2); v++) fan(ctx, b, aim + v * 0.1, rage ? 8 : 6, 1.2, 240 + v * 40, 11, 16, '#f0abfc')
    else if (a === 2) for (let s = 0; s < (rage ? 8 : 5); s++) ctx.mark(ctx.px + (Math.random() - 0.5) * (s ? 300 : 0), ctx.py + (Math.random() - 0.5) * (s ? 300 : 0), 50, 1.1, 22, '#d946ef')
    else for (const type of rage ? ['sporeling', 'sporeling', 'puffball'] : ['sporeling', 'sporeling', 'sporeling']) ctx.spawn(type, b.x + (Math.random() - 0.5) * 140, b.y + (Math.random() - 0.5) * 140)
    if (rage && a !== 3) ringShots(ctx, b, 12, Math.random(), 200, 9, 14, '#bef264')
    b.next = (a === 0 ? 2.1 : 1.8) / k
  } else if (b.id === 'mossgolem') {
    // Gólem de Musgo: onda de musgo, raíces en línea hacia ti, corona de esporas o (furioso) espiral
    const a = pick(rage ? 4 : 3)
    const aim = aimAt(b, ctx)
    if (a === 0) { ctx.ring(b.x, b.y, rage ? 500 : 400, 290, 24, '#84cc16'); if (rage) ringShots(ctx, b, 16, Math.random(), 210, 9, 15, '#d9f99d') }
    else if (a === 1) for (const off of rage ? [-0.4, 0, 0.4] : [0]) for (let k2 = 1; k2 <= 9; k2++) ctx.mark(b.x + Math.cos(aim + off) * k2 * 70, b.y + Math.sin(aim + off) * k2 * 70, 46, 0.6 + k2 * 0.07, 22, '#65a30d')
    else if (a === 2) ringShots(ctx, b, rage ? 22 : 16, Math.random(), 220, 11, 17, '#a3e635')
    else { b.spin = 2.4; b.spinDir = Math.random() < 0.5 ? 1 : -1 }
    b.next = (a === 3 ? 2.6 : 2.1) / k
  } else if (b.id === 'myceye') {
    // Ojo Micelial (difícil): ráfagas, se hunde y sale en otro sitio, espiral y, en la fase 3, nube de esporas
    const aim = aimAt(b, ctx)
    const a = pick(frenzy ? 4 : 3)
    if (a === 0) { b.burst = frenzy ? 8 : rage ? 6 : 4; b.burstCd = 0 }
    else if (a === 1) {
      const ang = Math.random() * Math.PI * 2, rr = Math.random() * (ctx.arena.r - 120)
      b.x = ctx.arena.x + Math.cos(ang) * rr; b.y = ctx.arena.y + Math.sin(ang) * rr; b.fade = 0
      ringShots(ctx, b, frenzy ? 22 : rage ? 16 : 10, Math.random(), 230, 9, 15, '#fde047')
    } else if (a === 2) { b.spin = 2.4; b.spinDir = Math.random() < 0.5 ? 1 : -1 }
    else { // nube de esporas: anillo de marcas a tu alrededor, una encima y un abanico ancho
      for (let s = 0; s < 8; s++) { const an = (s / 8) * Math.PI * 2; ctx.mark(ctx.px + Math.cos(an) * 120, ctx.py + Math.sin(an) * 120, 50, 0.9, 24, '#a3e635') }
      ctx.mark(ctx.px, ctx.py, 60, 1.2, 28, '#facc15')
      fan(ctx, b, aim, 11, 1.6, 320, 8, 15, '#fef08a')
    }
    b.next = (a === 2 ? 2.6 : 1.15) / k
  } else if (b.id === 'rootking') {
    // Rey Raíz: embestida, cruz de raíces bajo ti, llama hongos divisores o pisotón con corona
    const a = pick(4)
    const aim = aimAt(b, ctx)
    if (a === 0) b.dash = { a: aim, t: 1.3, run: 0.8 }
    else if (a === 1) for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let k2 = 0; k2 < (rage ? 6 : 4); k2++) ctx.mark(ctx.px + d[0] * k2 * 65, ctx.py + d[1] * k2 * 65, 42, 0.8 + k2 * 0.06, 22, '#7e22ce')
    else if (a === 2) ctx.spawn(rage ? 'splitter' : 'splitmid', b.x + (Math.random() - 0.5) * 160, b.y + (Math.random() - 0.5) * 160)
    else { ctx.ring(b.x, b.y, rage ? 480 : 380, 320, 26, '#a855f7'); ringShots(ctx, b, rage ? 20 : 14, Math.random(), 220, 11, 18, '#e9d5ff') }
    b.next = 1.9 / k
  } else if (b.id === 'yeti') {
    // embestida, bolas de nieve gordas, alud en línea hacia ti o llama a sus crías
    const a = pick(4)
    const aim = aimAt(b, ctx)
    if (a === 0) b.dash = { a: aim, t: 1.3, run: 0.7 }
    else if (a === 1) for (let v = 0; v < (rage ? 3 : 2); v++) fan(ctx, b, aim + v * 0.12, rage ? 7 : 5, 1.1, 230 + v * 40, 14, 18, '#f8fafc')
    else if (a === 2) for (let k = 1; k <= (rage ? 11 : 8); k++) ctx.mark(b.x + Math.cos(aim) * k * 70, b.y + Math.sin(aim) * k * 70, 50, 0.6 + k * 0.07, 24, '#e0f2fe')
    else for (const type of rage ? ['frostling', 'frostling', 'yeti'] : ['frostling', 'frostling', 'frostling']) ctx.spawn(type, b.x + (Math.random() - 0.5) * 140, b.y + (Math.random() - 0.5) * 140)
    if (rage && a !== 3) ctx.ring(b.x, b.y, 300, 280, 18, '#bae6fd') // furioso: cada ataque viene con un rugido helado
    b.next = (a === 0 ? 2 : 1.7) / k
  } else if (b.id === 'hydra') {
    // tres cabezas: tres abanicos a la vez, onda helada, carámbanos sobre ti o (furiosa) espiral
    const a = pick(rage ? 4 : 3)
    const aim = aimAt(b, ctx)
    if (a === 0) for (const off of [-0.55, 0, 0.55]) fan(ctx, b, aim + off, rage ? 4 : 3, 0.35, 300, 9, 16, '#7dd3fc')
    else if (a === 1) { ctx.ring(b.x, b.y, rage ? 520 : 420, 300, 24, '#38bdf8'); if (rage) ringShots(ctx, b, 18, Math.random(), 210, 9, 15, '#e0f2fe') }
    else if (a === 2) for (let s = 0; s < (rage ? 9 : 6); s++) ctx.mark(ctx.px + (Math.random() - 0.5) * (s ? 320 : 0), ctx.py + (Math.random() - 0.5) * (s ? 320 : 0), 46, 1, 22, '#a5f3fc')
    else { b.spin = 2.4; b.spinDir = Math.random() < 0.5 ? 1 : -1 }
    b.next = (a === 3 ? 2.6 : 2) / k
  } else if (b.id === 'wraith') {
    // espectro (difícil): ráfagas, se desvanece y aparece en otro sitio, espiral y, en la fase 3, ventisca
    const aim = aimAt(b, ctx)
    const a = pick(frenzy ? 4 : 3)
    if (a === 0) { b.burst = frenzy ? 8 : rage ? 6 : 4; b.burstCd = 0 }
    else if (a === 1) {
      const ang = Math.random() * Math.PI * 2, rr = Math.random() * (ctx.arena.r - 120)
      b.x = ctx.arena.x + Math.cos(ang) * rr; b.y = ctx.arena.y + Math.sin(ang) * rr; b.fade = 0
      ringShots(ctx, b, frenzy ? 22 : rage ? 16 : 10, Math.random(), 230, 9, 15, '#a5f3fc')
    } else if (a === 2) { b.spin = 2.4; b.spinDir = Math.random() < 0.5 ? 1 : -1 }
    else { // ventisca: tres ondas seguidas y carámbanos alrededor de ti
      for (let i = 0; i < 3; i++) ctx.ring(b.x, b.y, ctx.arena.r * 1.5, 260 + i * 40, 20, '#e0f2fe')
      for (let s = 0; s < 8; s++) { const an = (s / 8) * Math.PI * 2; ctx.mark(ctx.px + Math.cos(an) * 110, ctx.py + Math.sin(an) * 110, 50, 0.9, 24, '#a5f3fc') }
      ctx.mark(ctx.px, ctx.py, 60, 1.2, 28, '#38bdf8')
      fan(ctx, b, aim, 9, 1.4, 330, 8, 15, '#e0f2fe')
    }
    b.next = (a === 2 ? 2.6 : 1.2) / k
  } else if (b.id === 'mammoth') {
    // embestida, pisotón (onda + corona de hielo), llama focas o colmillos en cruz
    const a = pick(4)
    const aim = aimAt(b, ctx)
    if (a === 0) b.dash = { a: aim, t: 1.3, run: 0.8 }
    else if (a === 1) { ctx.ring(b.x, b.y, rage ? 480 : 380, 320, 26, '#7dd3fc'); ringShots(ctx, b, rage ? 20 : 14, Math.random(), 220, 11, 18, '#e0f2fe') }
    else if (a === 2) for (let s = 0; s < (rage ? 3 : 2); s++) ctx.spawn('seal', b.x + (Math.random() - 0.5) * 160, b.y + (Math.random() - 0.5) * 160)
    else { fan(ctx, b, aim - 0.35, rage ? 6 : 4, 0.5, 340, 10, 17, '#f0f9ff'); fan(ctx, b, aim + 0.35, rage ? 6 : 4, 0.5, 340, 10, 17, '#f0f9ff') }
    b.next = 1.9 / k
  } else if (b.id === 'larva') {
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
  } else if (b.id === 'yeti') {
    // Yeti Colosal: brazos enormes, pelo blanco, cara azul con colmillos y cuernos de hielo
    const sw = Math.sin(t * 6) * 0.3
    g.fillStyle = hit ? '#fecaca' : '#e2e8f0'
    for (const s of [-1, 1]) { g.save(); g.rotate(s * (1 + sw * s)); g.beginPath(); g.ellipse(r * 0.85, 0, r * 0.7, r * 0.28, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#7dd3fc'; circle(g, r * 1.5, 0, r * 0.22); g.fill(); g.restore(); g.fillStyle = hit ? '#fecaca' : '#e2e8f0' }
    g.fillStyle = hit ? '#fee2e2' : '#f8fafc'
    for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; circle(g, Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, r * 0.32); g.fill() }
    circle(g, 0, 0, r * 0.88); g.fill()
    g.fillStyle = '#38bdf8'; g.beginPath(); g.ellipse(r * 0.45, 0, r * 0.38, r * 0.5, 0, 0, Math.PI * 2); g.fill()
    for (const s of [-1, 1]) { g.fillStyle = '#082f49'; circle(g, r * 0.55, s * r * 0.2, r * 0.08); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(r * 0.75, s * r * 0.1); g.lineTo(r * 1.05, s * r * 0.2); g.lineTo(r * 0.78, s * r * 0.28); g.closePath(); g.fill() }
    g.fillStyle = '#e0f2fe'; g.strokeStyle = '#0369a1'; g.lineWidth = 2
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-r * 0.1, s * r * 0.55); g.lineTo(-r * 0.7, s * r * 1.15); g.lineTo(-r * 0.35, s * r * 0.45); g.closePath(); g.fill(); g.stroke() }
  } else if (b.id === 'hydra') {
    // Hidra de Escarcha: cuerpo de hielo y tres cuellos con cabeza que se balancean
    g.fillStyle = hit ? '#fecaca' : '#0369a1'
    g.beginPath(); g.ellipse(-r * 0.15, 0, r * 0.9, r * 0.75, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#082f49'; g.lineWidth = 3; g.stroke()
    for (const [i, off] of [[0, -0.6], [1, 0], [2, 0.6]]) {
      const w = Math.sin(t * 4 + i * 2) * 0.15, a = off + w
      const hx = Math.cos(a) * r * 1.25, hy = Math.sin(a) * r * 1.25
      g.strokeStyle = hit ? '#fecaca' : '#0ea5e9'; g.lineWidth = r * 0.28; g.lineCap = 'round'
      g.beginPath(); g.moveTo(r * 0.2, Math.sin(off) * r * 0.3); g.quadraticCurveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.9 + w * 20, hx, hy); g.stroke()
      g.lineCap = 'butt'
      g.save(); g.translate(hx, hy); g.rotate(a)
      g.fillStyle = hit ? '#fee2e2' : '#7dd3fc'; g.beginPath(); g.ellipse(0, 0, r * 0.32, r * 0.22, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = '#ecfeff'; g.beginPath(); g.moveTo(r * 0.2, -r * 0.12); g.lineTo(r * 0.5, 0); g.lineTo(r * 0.2, r * 0.12); g.closePath(); g.fill()
      g.fillStyle = '#082f49'; for (const s of [-1, 1]) { circle(g, r * 0.08, s * r * 0.1, r * 0.05); g.fill() }
      g.restore()
    }
    g.fillStyle = 'rgba(224,242,254,0.8)'
    for (let i = 0; i < 5; i++) { const x = -r * 0.8 + i * r * 0.3; g.beginPath(); g.moveTo(x, -r * 0.55); g.lineTo(x + r * 0.12, -r * 0.95); g.lineTo(x + r * 0.24, -r * 0.55); g.closePath(); g.fill() }
  } else if (b.id === 'wraith') {
    // Espectro Gélido: capa de niebla helada que ondea, cara de hielo con ojos blancos y corona de carámbanos
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * 0.65 + (i / 6) * Math.PI * 0.7, w = Math.sin(t * 3 + i) * 0.25
      g.fillStyle = `rgba(165,243,252,${0.25 + (i % 2) * 0.15})`
      g.beginPath(); g.moveTo(Math.cos(a - 0.2) * r * 0.7, Math.sin(a - 0.2) * r * 0.7)
      g.quadraticCurveTo(Math.cos(a + w) * r * 1.6, Math.sin(a + w) * r * 1.6, Math.cos(a + w * 2) * r * 2.1, Math.sin(a + w * 2) * r * 2.1)
      g.lineTo(Math.cos(a + 0.2) * r * 0.7, Math.sin(a + 0.2) * r * 0.7); g.closePath(); g.fill()
    }
    const body = g.createRadialGradient(r * 0.2, -r * 0.2, 3, 0, 0, r)
    body.addColorStop(0, hit ? '#ffffff' : '#ecfeff'); body.addColorStop(1, hit ? '#f87171' : '#0e7490')
    g.fillStyle = body; circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#164e63'; g.lineWidth = 3; g.stroke()
    const glow = 0.6 + 0.4 * Math.sin(t * 8)
    for (const s of [-1, 1]) { g.fillStyle = '#082f49'; g.beginPath(); g.ellipse(r * 0.4, s * r * 0.28, r * 0.2, r * 0.13, s * 0.4, 0, Math.PI * 2); g.fill(); g.fillStyle = `rgba(255,255,255,${glow})`; circle(g, r * 0.44, s * r * 0.28, r * 0.08); g.fill() }
    g.fillStyle = '#e0f2fe'; g.strokeStyle = '#0369a1'; g.lineWidth = 1.5
    for (let i = 0; i < 5; i++) { const a = Math.PI + (i - 2) * 0.35; g.beginPath(); g.moveTo(Math.cos(a - 0.12) * r * 0.85, Math.sin(a - 0.12) * r * 0.85); g.lineTo(Math.cos(a) * r * 1.45, Math.sin(a) * r * 1.45); g.lineTo(Math.cos(a + 0.12) * r * 0.85, Math.sin(a + 0.12) * r * 0.85); g.closePath(); g.fill(); g.stroke() }
  } else if (b.id === 'toadstool') {
    // Seta Reina: sombrero enorme con motas que brillan, faldita y bracitos
    const sw = Math.sin(t * 5) * 0.25
    g.fillStyle = hit ? '#fecaca' : '#f5d0fe'
    for (const s of [-1, 1]) { g.save(); g.rotate(s * (1.3 + sw * s)); g.fillRect(r * 0.5, -r * 0.1, r * 0.6, r * 0.2); g.restore() }
    const cap = g.createRadialGradient(-r * 0.3, -r * 0.3, 3, 0, 0, r)
    cap.addColorStop(0, hit ? '#ffffff' : '#f0abfc'); cap.addColorStop(1, hit ? '#dc2626' : '#86198f')
    g.fillStyle = cap; circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#4a044e'; g.lineWidth = 3; g.stroke()
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.3, rr = r * (0.35 + (i % 2) * 0.3); g.fillStyle = `rgba(254,240,138,${0.6 + 0.4 * Math.sin(t * 4 + i)})`; circle(g, Math.cos(a) * rr, Math.sin(a) * rr, r * 0.12); g.fill() }
    g.fillStyle = '#fef9c3'; g.beginPath(); g.ellipse(r * 0.55, 0, r * 0.28, r * 0.4, 0, 0, Math.PI * 2); g.fill()
    for (const s of [-1, 1]) { g.fillStyle = '#1e0b22'; circle(g, r * 0.62, s * r * 0.14, r * 0.07); g.fill() }
  } else if (b.id === 'mossgolem') {
    // Gólem de Musgo: rocas cubiertas de musgo verde con setitas y ojos que brillan
    g.fillStyle = hit ? '#fecaca' : '#3f6212'
    for (const s of [-1, 1]) { circle(g, r * 0.2, s * r * 0.95, r * 0.35); g.fill() }
    const body = g.createRadialGradient(-r * 0.2, -r * 0.3, 4, 0, 0, r)
    body.addColorStop(0, hit ? '#fee2e2' : '#a3e635'); body.addColorStop(1, hit ? '#dc2626' : '#365314')
    g.fillStyle = body; g.beginPath()
    for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2, rr = r * (0.85 + (i % 3) * 0.08); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr) }
    g.closePath(); g.fill(); g.strokeStyle = '#1a2e05'; g.lineWidth = 3; g.stroke()
    for (let i = 0; i < 5; i++) { const x = -r * 0.6 + i * r * 0.25, y = -r * 0.4 + (i % 2) * r * 0.7; g.fillStyle = '#e9d5ff'; g.fillRect(x - 2, y, 4, 8); g.fillStyle = '#d946ef'; g.beginPath(); g.ellipse(x, y, 7, 5, 0, Math.PI, 0); g.fill() }
    const glow = 0.6 + 0.4 * Math.sin(t * 6)
    for (const s of [-1, 1]) { g.fillStyle = `rgba(236,252,203,${glow})`; circle(g, r * 0.5, s * r * 0.25, r * 0.1); g.fill() }
  } else if (b.id === 'myceye') {
    // Ojo Micelial: un ojo dorado dentro de una maraña de hifas que se retuercen
    g.strokeStyle = hit ? '#fecaca' : '#a16207'; g.lineWidth = 4; g.lineCap = 'round'
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2, w = Math.sin(t * 3 + i) * 0.4
      g.beginPath(); g.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8)
      g.quadraticCurveTo(Math.cos(a + w) * r * 1.4, Math.sin(a + w) * r * 1.4, Math.cos(a + w * 1.6) * r * 1.9, Math.sin(a + w * 1.6) * r * 1.9); g.stroke()
    }
    g.lineCap = 'butt'
    const body = g.createRadialGradient(r * 0.2, -r * 0.2, 3, 0, 0, r)
    body.addColorStop(0, hit ? '#ffffff' : '#fef9c3'); body.addColorStop(1, hit ? '#f87171' : '#a16207')
    g.fillStyle = body; circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#422006'; g.lineWidth = 3; g.stroke()
    g.fillStyle = '#4d7c0f'; circle(g, r * 0.35, 0, r * 0.45); g.fill()
    g.fillStyle = '#000'; g.beginPath(); g.ellipse(r * 0.45, 0, r * 0.1, r * 0.3, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#fff'; circle(g, r * 0.32, -r * 0.15, r * 0.08); g.fill()
  } else if (b.id === 'rootking') {
    // Rey Raíz: cuerpo de raíces enredadas, corona de setas y patas como raíces
    g.strokeStyle = hit ? '#fecaca' : '#3b1d3f'; g.lineWidth = 9; g.lineCap = 'round'
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.5, w = Math.sin(t * 5 + i) * 0.25
      g.beginPath(); g.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); g.quadraticCurveTo(Math.cos(a + w) * r * 1.2, Math.sin(a + w) * r * 1.2, Math.cos(a - w) * r * 1.6, Math.sin(a - w) * r * 1.6); g.stroke()
    }
    g.lineCap = 'butt'
    const body = g.createRadialGradient(-r * 0.3, -r * 0.3, 4, 0, 0, r)
    body.addColorStop(0, hit ? '#fecaca' : '#c4b5fd'); body.addColorStop(1, hit ? '#b91c1c' : '#4c1d95')
    g.fillStyle = body; circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#2e1065'; g.lineWidth = 4; g.stroke()
    for (const s of [-1, 1]) { g.fillStyle = '#d9f99d'; circle(g, r * 0.45, s * r * 0.25, r * 0.15); g.fill(); g.fillStyle = '#1a2e05'; circle(g, r * 0.5, s * r * 0.25, r * 0.07); g.fill() }
    for (let i = 0; i < 5; i++) { const y = -r * 0.6 + i * r * 0.3; g.fillStyle = '#e9d5ff'; g.fillRect(-r * 0.4 - 3, y - 2, 6, 10); g.fillStyle = i % 2 ? '#a3e635' : '#facc15'; g.beginPath(); g.ellipse(-r * 0.4, y, 9, 6, 0, Math.PI, 0); g.fill() }
  } else if (b.id === 'mammoth') {
    // Mamut Glacial: cuerpo enorme de pelo azulado, trompa, colmillos de hielo y lomo con carámbanos

    g.fillStyle = hit ? '#fecaca' : '#475569'
    for (const [lx, ly] of [[r * 0.45, -r * 0.75], [r * 0.45, r * 0.75], [-r * 0.5, -r * 0.75], [-r * 0.5, r * 0.75]]) { circle(g, lx + Math.sin(t * 6 + lx) * 3, ly, r * 0.22); g.fill() }
    const body = g.createRadialGradient(-r * 0.2, -r * 0.3, 4, 0, 0, r)
    body.addColorStop(0, hit ? '#fee2e2' : '#94a3b8'); body.addColorStop(1, hit ? '#dc2626' : '#334155')
    g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, r, r * 0.8, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#1e293b'; g.lineWidth = 3; g.stroke()
    g.fillStyle = '#e0f2fe'
    for (let i = 0; i < 6; i++) { const x = -r * 0.75 + i * r * 0.25; g.beginPath(); g.moveTo(x, -r * 0.1); g.lineTo(x + r * 0.1, -r * 0.45); g.lineTo(x + r * 0.2, -r * 0.1); g.closePath(); g.fill() }
    g.fillStyle = hit ? '#fecaca' : '#64748b'; g.beginPath(); g.ellipse(r * 0.85, 0, r * 0.38, r * 0.42, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = hit ? '#fecaca' : '#64748b'; g.lineWidth = r * 0.16; g.lineCap = 'round'
    const tr = Math.sin(t * 3) * 0.3
    g.beginPath(); g.moveTo(r * 1.1, 0); g.quadraticCurveTo(r * 1.55, tr * r, r * 1.45, r * (0.35 + tr)); g.stroke()
    g.strokeStyle = '#f0f9ff'; g.lineWidth = r * 0.1
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(r * 1.0, s * r * 0.25); g.quadraticCurveTo(r * 1.6, s * r * 0.45, r * 1.5, s * r * 0.05); g.stroke() }
    g.lineCap = 'butt'
    g.fillStyle = '#0f172a'; for (const s of [-1, 1]) { circle(g, r * 0.9, s * r * 0.22, r * 0.06); g.fill() }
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
