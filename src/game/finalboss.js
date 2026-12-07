// Jefe final: el NÚCLEO LUNAR. Sale cuando limpias la luna entera: la Luna tiembla, se abre
// el suelo y el corazón de la luna sale a por ti. Es MUY difícil a propósito:
//  · 3 fases que van a más (Despertar → Furia → Cataclismo), cada una más rápida y con ataques nuevos
//  · al cambiar de fase: escudo, destello, cámara lenta, onda con huecos y refuerzos
//  · rocas que orbitan a su alrededor y paran tus balas
//  · en la fase 3 la arena se encoge, caen meteoritos sin parar y, al final, láseres que no se apagan
//  · durante la pelea no te curas, vas a pie y el escudo de la Supernave no sirve
// Si te derrota, vuelves a la base y el polvo cubre la mini-zona de la base: hay que limpiarla otra vez
// (los robots están apagados por el terremoto) para volver a pelear.
//
// Todo va en coordenadas LOCALES: (0, 0) es el centro de la arena. El motor convierte al mundo.
// `ctx` (lo pone el motor):
//   px, py                 → dónde estás (local)
//   shoot(x, y, a, speed, r, dmg, color)
//   mark(x, y, r, delay, dmg, color, meteor)
//   spawn(type, x, y) · hurt(dmg) · blast(x, y, r, color) · slow(segundos)
import { BODY_R } from './player'
import { tintCtx } from './tint'

export const FINAL = { name: 'NÚCLEO LUNAR', r: 74, R: 660 }
export const FINAL_PHASES = ['FASE I · DESPERTAR', 'FASE II · FURIA', 'FASE III · CATACLISMO']
const COL = ['#f59e0b', '#ef4444', '#c084fc']
const GLOW = ['#fde68a', '#fca5a5', '#f5d0fe']
const SPEED = [1, 1.3, 1.65] // todo va más rápido en cada fase
const ORBIT = [3, 5, 7] // rocas que paran balas
const ORBIT_V = [0.9, 1.5, 2.3]
const QUAKE_T = 3.8 // s de terremoto antes de que salga
const RISE_T = 2.2 // s que tarda en salir del suelo
const DIE_T = 4.6 // s que tarda en reventar
const SHIELD_T = 3.5 // s invulnerable al cambiar de fase
const TAU = Math.PI * 2

// ---------------------------------------------------------------- formas fijas
function rng(seed) {
  let x = seed
  return () => (x = (x * 16807) % 2147483647) / 2147483647
}
// grietas del suelo que salen del centro de la arena (con ramas que aparecen más tarde)
const CRACKS = (() => {
  const r = rng(91357)
  const out = []
  const grow = (x, y, a, len, steps, start, w) => {
    const pts = [[x, y]]
    for (let k = 1; k <= steps; k++) {
      a += (r() - 0.5) * 0.7
      x += (Math.cos(a) * len) / steps
      y += (Math.sin(a) * len) / steps
      pts.push([x, y])
      if (w > 2 && k > 2 && k < steps - 1 && r() < 0.22) grow(x, y, a + (r() < 0.5 ? 1 : -1) * (0.5 + r() * 0.6), len * 0.4, 6, start + (k / steps) * (1 - start), w * 0.55)
    }
    out.push({ pts, start, w })
  }
  for (let i = 0; i < 12; i++) grow(0, 0, (i / 12) * TAU + r() * 0.4, FINAL.R * (0.75 + r() * 0.55), 16, 0, 4 + r() * 4)
  return out
})()
// silueta de roca del jefe (radio 1) y grietas de su corteza
const ROCK = (() => {
  const r = rng(4242)
  return Array.from({ length: 18 }, (_, i) => [(i / 18) * TAU, 0.86 + r() * 0.2])
})()
const SHELL_CRACKS = (() => {
  const r = rng(777)
  return Array.from({ length: 8 }, (_, i) => {
    let a = (i / 8) * TAU + r() * 0.5
    const pts = [[Math.cos(a) * 0.22, Math.sin(a) * 0.22]]
    for (let k = 1; k <= 4; k++) { a += (r() - 0.5) * 0.8; pts.push([Math.cos(a) * (0.22 + k * 0.2), Math.sin(a) * (0.22 + k * 0.2)]) }
    return pts
  })
})()

export function makeFinal(hp) {
  return {
    state: 'quake', t: 0, clock: 0, hp, max: hp, trail: hp,
    x: 0, y: 0, a: Math.PI / 2, R: FINAL.R, phase: 0, shield: 0, hit: 0, touchCd: 0,
    next: 1.4, queue: [], lasers: [], spin: null, dash: null, hold: 0, pull: 0, last: null,
    parts: [], bolts: [], boltCd: 0, flash: null, banner: null, shake: 4, kick: 0,
    crack: 0, rise: 0, orbitA: 0, shell: 0, meteorCd: 2, desperate: false, dieCd: 0,
  }
}

const phaseOfHp = (F) => (F.hp > F.max * 0.66 ? 0 : F.hp > F.max * 0.33 ? 1 : 2)
const aim = (F, ctx) => Math.atan2(ctx.py - F.y, ctx.px - F.x)
const sched = (F, delay, fn) => F.queue.push({ at: F.clock + delay, fn })
const fan = (F, ctx, a0, n, spread, speed, r, dmg, color) => {
  for (let k = 0; k < n; k++) ctx.shoot(F.x, F.y, a0 + (n > 1 ? (k / (n - 1) - 0.5) * spread : 0), speed, r, dmg, color)
}
const crown = (F, ctx, n, off, speed, r, dmg, color) => {
  for (let k = 0; k < n; k++) ctx.shoot(F.x, F.y, off + (k / n) * TAU, speed, r, dmg, color)
}
// Oleada de bolas: varias coronas seguidas, cada una girada media separación respecto a la
// anterior, así que hay que colarse entre las bolas (sustituye a las ondas, que no se podían esquivar)
const waves = (F, ctx, rounds, gap = 0.45) => {
  const n = [16, 20, 24][F.phase], off = Math.random() * TAU, speed = [190, 220, 250][F.phase]
  for (let i = 0; i < rounds; i++)
    sched(F, i * gap, () => crown(F, ctx, n, off + (i % 2 ? Math.PI / n : 0), speed, 10, 16, i % 2 ? GLOW[F.phase] : COL[F.phase]))
  return rounds * gap
}

function burst(F, x, y, n, color, speed = 260, life = 1) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * TAU, v = speed * (0.3 + Math.random())
    F.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: life * (0.5 + Math.random()), s: 2 + Math.random() * 5, color })
  }
  if (F.parts.length > 500) F.parts.splice(0, F.parts.length - 500)
}

// ---------------------------------------------------------------- ataques
// cada uno devuelve cuánto esperar (s) antes del siguiente
const ATTACKS = {
  // abanico de rocas apuntado; en fases altas, un segundo abanico desfasado
  fan(F, ctx) {
    const n = [7, 9, 11][F.phase]
    fan(F, ctx, aim(F, ctx), n, 1.15, 290 * SPEED[F.phase], 11, 16, COL[F.phase])
    if (F.phase >= 1) sched(F, 0.32, () => fan(F, ctx, aim(F, ctx) + 0.06, n - 1, 1.05, 360 * SPEED[F.phase], 8, 13, GLOW[F.phase]))
    if (F.phase === 2) sched(F, 0.64, () => fan(F, ctx, aim(F, ctx), n, 1.3, 330 * SPEED[F.phase], 10, 15, COL[F.phase]))
    return 1.35
  },
  // oleadas de bolas en todas direcciones (cada fase, más coronas y más bolas)
  ring(F, ctx) {
    return 1.2 + waves(F, ctx, [3, 4, 6][F.phase])
  },
  // lluvia de meteoritos alrededor de ti (uno siempre justo donde estás)
  meteors(F, ctx) {
    const n = [6, 9, 13][F.phase]
    for (let i = 0; i < n; i++)
      sched(F, i * 0.08, () => {
        const a = Math.random() * TAU, d = i === 0 ? 0 : 60 + Math.random() * 260
        ctx.mark(ctx.px + Math.cos(a) * d, ctx.py + Math.sin(a) * d, 60, 1.15 - F.phase * 0.15, 28, COL[F.phase], true)
      })
    return 1.7
  },
  // embestida (en la fase 2 dos seguidas, en la 3 tres) que al chocar con el muro suelta rocas
  dash(F, ctx) {
    F.dash = { a: aim(F, ctx), warn: 0.8 - F.phase * 0.14, run: 0.75, left: F.phase + 1 }
    return 0.7
  },
  // espiral de balas
  spiral(F) {
    F.spin = { t: 2.6 + F.phase * 0.6, arms: [3, 4, 6][F.phase], cd: 0, a: Math.random() * TAU, dir: Math.random() < 0.5 ? 1 : -1, rate: [0.13, 0.1, 0.075][F.phase], speed: 230 + F.phase * 30 }
    return 0.8
  },
  // láser que barre media arena (aviso antes)
  sweep(F, ctx) {
    const dir = Math.random() < 0.5 ? 1 : -1, a0 = aim(F, ctx) - dir * 1.5, dur = 2.4 / SPEED[F.phase] + 0.6
    F.lasers.push({ a: a0, va: (dir * 3.2) / dur, warn: 0.9, dur, t: 0, w: 34, dmg: 10, tick: 0 })
    if (F.phase === 2) F.lasers.push({ a: a0 + Math.PI, va: (dir * 3.2) / dur, warn: 0.9, dur, t: 0, w: 34, dmg: 10, tick: 0 })
    F.hold = 0.9 + dur
    return 0.9 + dur + 0.5
  },
  // grietas que estallan en cadena desde el jefe
  fissures(F, ctx) {
    const a0 = aim(F, ctx)
    const dirs = F.phase === 2 ? Array.from({ length: 7 }, (_, i) => a0 + (i / 7) * TAU) : [a0 - 0.4, a0, a0 + 0.4]
    for (const a of dirs)
      for (let k = 0; k < 10; k++)
        sched(F, k * 0.07, () => ctx.mark(F.x + Math.cos(a) * (95 + k * 72), F.y + Math.sin(a) * (95 + k * 72), 48, 0.6, 24, COL[F.phase], false))
    F.hold = 1.1
    return 1.8
  },
  // fase 3: cuatro láseres en cruz que giran
  cross(F) {
    const a0 = Math.random() * TAU, dir = Math.random() < 0.5 ? 1 : -1
    for (let i = 0; i < 4; i++) F.lasers.push({ a: a0 + (i * Math.PI) / 2, va: dir * 0.8, warn: 1.2, dur: 4.2, t: 0, w: 30, dmg: 10, tick: 0 })
    F.hold = 5.4
    return 5.8
  },
  // fase 3: agujero negro que te atrae mientras dispara en espiral
  hole(F) {
    F.pull = 3.4
    F.hold = 3.6
    F.spin = { t: 3.4, arms: 5, cd: 0, a: Math.random() * TAU, dir: 1, rate: 0.12, speed: 210 }
    return 4.2
  },
  // fase 3: infierno de balas (espiral + ráfagas apuntadas)
  hell(F, ctx) {
    F.spin = { t: 3, arms: 6, cd: 0, a: Math.random() * TAU, dir: Math.random() < 0.5 ? 1 : -1, rate: 0.09, speed: 240 }
    for (let i = 0; i < 6; i++) sched(F, 0.3 + i * 0.45, () => fan(F, ctx, aim(F, ctx), 5, 0.5, 430, 8, 13, GLOW[2]))
    F.hold = 3.2
    return 3.7
  },
}
const POOLS = [
  ['fan', 'ring', 'meteors', 'dash', 'spiral'],
  ['fan', 'ring', 'meteors', 'dash', 'spiral', 'sweep', 'fissures'],
  ['ring', 'meteors', 'dash', 'sweep', 'fissures', 'cross', 'hole', 'hell'],
]

function enterPhase(F, ph, ctx) {
  F.phase = ph
  F.shield = SHIELD_T
  F.spin = null
  F.dash = null
  F.queue = []
  F.hold = 0
  F.pull = 0
  F.lasers = F.lasers.filter((l) => l.perm)
  F.flash = { color: COL[ph], a: 0.9, speed: 1.1 }
  F.kick = 26
  F.banner = { text: FINAL_PHASES[ph], sub: ph === 1 ? 'El Núcleo se enfurece' : '¡La corteza se rompe! Ataca al núcleo', t: 0, color: COL[ph] }
  ctx.slow(0.8)
  burst(F, F.x, F.y, 90, COL[ph], 420, 1.4)
  burst(F, F.x, F.y, 40, '#ffffff', 300, 0.8)
  crown(F, ctx, 28, Math.random(), 250, 10, 14, COL[ph])
  sched(F, 1.4, () => waves(F, ctx, 3))
  const adds = ph === 1 ? ['spitter', 'spitter', 'bomber', 'bomber'] : ['spitter', 'spitter', 'bomber', 'bomber', 'bomber', 'brute', 'brute']
  adds.forEach((type, i) => {
    const a = (i / adds.length) * TAU
    ctx.spawn(type, F.x + Math.cos(a) * (FINAL.r + 90), F.y + Math.sin(a) * (FINAL.r + 90))
  })
}

// ---------------------------------------------------------------- actualización
export function updateFinal(F, dt, ctx) {
  F.t += dt
  F.clock += dt
  F.hit = Math.max(0, F.hit - dt)
  F.touchCd -= dt
  F.trail = F.trail > F.hp ? Math.max(F.hp, F.trail - F.max * 0.35 * dt) : F.hp
  F.kick = Math.max(0, F.kick - dt * 30)
  if (F.flash) { F.flash.a -= dt * F.flash.speed; if (F.flash.a <= 0) F.flash = null }
  if (F.banner) { F.banner.t += dt; if (F.banner.t > 3.2) F.banner = null }
  for (const p of F.parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 1 - dt * 1.5; p.vy *= 1 - dt * 1.5 }
  F.parts = F.parts.filter((p) => p.t < p.life)
  F.orbitA += dt * ORBIT_V[F.phase]
  if (F.state !== 'dying') F.a = aim(F, ctx)

  if (F.state === 'quake') {
    const k = F.t / QUAKE_T
    F.crack = k
    F.shake = 3 + k * k * 16
    if (Math.random() < dt * 40) {
      const c = CRACKS[Math.floor(Math.random() * CRACKS.length)], p = c.pts[Math.floor(Math.random() * c.pts.length * Math.min(1, k * 1.2))]
      if (p) burst(F, p[0], p[1], 3, Math.random() < 0.5 ? '#94a3b8' : COL[0], 120, 1.2)
    }
    if (F.t >= QUAKE_T) {
      F.state = 'rise'
      F.t = 0
      F.flash = { color: '#fff7ed', a: 1, speed: 1.4 }
      F.kick = 30
      ctx.blast(0, 0, 260, '#fde68a')
      ctx.blast(0, 0, 160, '#ffffff')
      burst(F, 0, 0, 140, '#a8a29e', 520, 1.6)
      burst(F, 0, 0, 60, COL[0], 380, 1.2)
      ctx.slow(0.5)
    }
    return
  }
  if (F.state === 'rise') {
    F.rise = Math.min(1, F.t / RISE_T)
    F.crack = 1
    F.shake = 3 + 9 * (1 - F.rise)
    if (Math.random() < dt * 30) burst(F, (Math.random() - 0.5) * 120, (Math.random() - 0.5) * 120, 4, '#a8a29e', 200, 1)
    if (F.t >= RISE_T) {
      F.state = 'fight'
      F.t = 0
      F.banner = { text: FINAL_PHASES[0], sub: 'El corazón de la Luna ha despertado', t: 0, color: COL[0] }
      waves(F, ctx, 2)
    }
    return
  }
  if (F.state === 'dying') {
    F.shake = 6 + (F.t / DIE_T) * 16
    F.dieCd -= dt
    if (F.dieCd <= 0 && F.t < DIE_T - 0.4) {
      F.dieCd = 0.09 - (F.t / DIE_T) * 0.05
      const a = Math.random() * TAU, r = Math.random() * FINAL.r * 1.3
      ctx.blast(F.x + Math.cos(a) * r, F.y + Math.sin(a) * r, 30 + Math.random() * 50, Math.random() < 0.5 ? COL[2] : '#fde68a')
      burst(F, F.x, F.y, 6, Math.random() < 0.5 ? '#ffffff' : COL[2], 380, 1)
      F.kick = 10
    }
    if (F.t >= DIE_T - 0.5 && !F.boom) {
      F.boom = true
      F.flash = { color: '#ffffff', a: 1.3, speed: 0.6 }
      F.kick = 40
      ctx.blast(F.x, F.y, 520, '#ffffff')
      ctx.blast(F.x, F.y, 340, COL[2])
      burst(F, F.x, F.y, 220, '#ffffff', 700, 2)
      ctx.slow(0.6)
    }
    if (F.t >= DIE_T) F.state = 'done'
    return
  }
  if (F.state !== 'fight') return

  // ---- pelea
  const ph = phaseOfHp(F)
  if (ph > F.phase) enterPhase(F, ph, ctx)
  const k = SPEED[F.phase] * (F.pace || 1) // pace: más deprisa en lunas avanzadas y con más jugadores
  F.shake = [1.2, 2.5, 4.5][F.phase]
  if (F.phase === 2) F.shell = Math.min(1, F.shell + dt * 0.8)
  // acciones programadas
  const due = F.queue.filter((q) => q.at <= F.clock)
  if (due.length) { F.queue = F.queue.filter((q) => q.at > F.clock); for (const q of due) q.fn() }
  // láseres
  for (const L of F.lasers) {
    if (L.warn > 0) { L.warn -= dt; continue }
    L.t += dt
    L.a += L.va * dt
    if (!L.perm && L.t >= L.dur) { L.dead = true; continue }
    // le da a cualquiera de los jugadores que esté en la línea (cooperativo: a todos)
    L.tick -= dt
    if (L.tick <= 0) {
      let hit = false
      for (const q of ctx.players ?? [{ x: ctx.px, y: ctx.py }]) {
        const dx = q.x - F.x, dy = q.y - F.y
        const along = dx * Math.cos(L.a) + dy * Math.sin(L.a)
        const perp = Math.abs(-dx * Math.sin(L.a) + dy * Math.cos(L.a))
        if (along > 0 && perp < L.w / 2 + BODY_R * 0.6) { ctx.hurt(L.dmg, q.who); hit = true }
      }
      if (hit) L.tick = 0.2
    }
  }
  F.lasers = F.lasers.filter((l) => !l.dead)
  // fase 3: la arena se encoge, caen meteoritos sin parar y salen rayos del núcleo
  if (F.phase === 2) {
    F.R = Math.max(FINAL.R * 0.7, F.R - dt * 7)
    F.meteorCd -= dt
    if (F.meteorCd <= 0) { F.meteorCd = 0.85; ctx.mark(ctx.px + (Math.random() - 0.5) * 80, ctx.py + (Math.random() - 0.5) * 80, 54, 1.05, 24, COL[2], true) }
    // último aliento: dos láseres que ya no se apagan
    if (!F.desperate && F.hp < F.max * 0.15) {
      F.desperate = true
      F.banner = { text: '¡ÚLTIMO ALIENTO!', sub: 'No dejes de moverte', t: 0, color: '#f43f5e' }
      F.kick = 20
      F.flash = { color: '#f43f5e', a: 0.6, speed: 1.5 }
      const a0 = aim(F, ctx) + Math.PI / 2
      for (const off of [0, Math.PI]) F.lasers.push({ a: a0 + off, va: 0.5, warn: 1.6, dur: 0, t: 0, w: 26, dmg: 9, tick: 0, perm: true })
    }
  }
  if (F.phase >= 1) {
    F.boltCd -= dt
    if (F.boltCd <= 0) {
      F.boltCd = F.phase === 2 ? 0.07 : 0.18
      F.bolts = Array.from({ length: F.phase === 2 ? 3 : 1 }, () => {
        let a = Math.random() * TAU, r = FINAL.r * 0.5
        const len = FINAL.r * (1.6 + Math.random() * 2.5)
        const pts = []
        while (r < len) { pts.push([F.x + Math.cos(a) * r, F.y + Math.sin(a) * r]); r += 14 + Math.random() * 16; a += (Math.random() - 0.5) * 0.5 }
        return pts
      })
      if (F.phase === 2) burst(F, F.x + (Math.random() - 0.5) * 100, F.y + (Math.random() - 0.5) * 100, 1, Math.random() < 0.5 ? '#f5d0fe' : '#fb7185', 90, 1.4)
    }
  }
  // tocarle duele mucho
  const dpx = ctx.px - F.x, dpy = ctx.py - F.y
  if (F.touchCd <= 0) for (const q of ctx.players ?? [{ x: ctx.px, y: ctx.py }]) {
    if (Math.hypot(q.x - F.x, q.y - F.y) < FINAL.r + BODY_R) { F.touchCd = 0.9; ctx.hurt(40, q.who) }
  }
  const keepIn = () => {
    const d = Math.hypot(F.x, F.y), m = F.R - FINAL.r - 20
    if (d > m) { F.x *= m / d; F.y *= m / d; return true }
    return false
  }
  if (F.pull > 0) F.pull -= dt
  // escudo de cambio de fase: gira en el sitio disparando
  if (F.shield > 0) {
    F.shield -= dt
    F.spinCd = (F.spinCd || 0) - dt
    if (F.spinCd <= 0) {
      F.spinCd = 0.17
      F.spinA = (F.spinA || 0) + 0.4
      for (let a = 0; a < 4; a++) ctx.shoot(F.x, F.y, F.spinA + (a / 4) * TAU, 220, 9, 12, COL[F.phase])
    }
    return
  }
  // embestida
  if (F.dash) {
    const D = F.dash
    if (D.warn > 0) {
      D.warn -= dt
      D.a = aim(F, ctx) // apunta mientras avisa
      if (D.warn <= 0) D.t = D.run
      return
    }
    D.t -= dt
    F.x += Math.cos(D.a) * 640 * k * dt
    F.y += Math.sin(D.a) * 640 * k * dt
    if (Math.random() < dt * 40) burst(F, F.x, F.y, 2, '#a8a29e', 100, 0.6)
    const wall = keepIn()
    if (wall || D.t <= 0) {
      if (wall) {
        F.kick = 14
        ctx.blast(F.x, F.y, 90, COL[F.phase])
        if (F.phase >= 1) crown(F, ctx, 14, Math.random(), 240, 9, 13, GLOW[F.phase])
      }
      D.left--
      if (D.left > 0) { D.warn = 0.45; D.a = aim(F, ctx) } else F.dash = null
    }
    return
  }
  // espiral
  if (F.spin) {
    const S = F.spin
    S.t -= dt
    S.cd -= dt
    if (S.cd <= 0) {
      S.cd = S.rate
      S.a += S.dir * 0.33
      for (let a = 0; a < S.arms; a++) ctx.shoot(F.x, F.y, S.a + (a / S.arms) * TAU, S.speed, 8, 11, COL[F.phase])
    }
    if (S.t <= 0) F.spin = null
  }
  // moverse: a media distancia de ti, rodeándote
  if (F.hold > 0) F.hold -= dt
  else if (!F.spin) {
    const d = Math.hypot(dpx, dpy), a = Math.atan2(dpy, dpx)
    const side = Math.sin(F.clock * 0.7) > 0 ? 1 : -1
    const ma = d > 300 ? a : d < 220 ? a + Math.PI : a + (Math.PI / 2) * side
    F.x += Math.cos(ma) * 85 * k * dt
    F.y += Math.sin(ma) * 85 * k * dt
  }
  keepIn()
  F.next -= dt
  if (F.next <= 0 && !F.spin && !F.dash && F.hold <= 0) {
    const pool = POOLS[F.phase].filter((id) => id !== F.last)
    const id = pool[Math.floor(Math.random() * pool.length)]
    F.last = id
    F.next = ATTACKS[id](F, ctx) / k
  }
}

// ¿Una bala en (x, y) choca con una de las rocas que orbitan?
export function finalBlocks(F, x, y) {
  if (F.state !== 'fight' && F.state !== 'rise') return false
  const n = ORBIT[F.phase], R = FINAL.r * 1.75
  for (let i = 0; i < n; i++) {
    const a = F.orbitA + (i / n) * TAU
    if (Math.hypot(x - (F.x + Math.cos(a) * R), y - (F.y + Math.sin(a) * R)) < 20) return true
  }
  return false
}

export const finalHits = (F, x, y) => F.state === 'fight' && Math.hypot(x - F.x, y - F.y) < FINAL.r + 4

// ---------------------------------------------------------------- dibujo
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }
const easeOut = (k) => 1 - (1 - k) ** 3

// Suelo: grietas que brillan y muro de energía de la arena (debajo de todo)
export function drawFinalGround(g, F, toS, t) {
  const [cx, cy] = toS(0, 0)
  const col = COL[F.phase]
  g.save()
  g.lineCap = 'round'
  g.lineJoin = 'round'
  const pulse = 0.6 + 0.4 * Math.sin(t * (4 + F.phase * 3))
  for (const pass of [0, 1, 2]) {
    g.strokeStyle = pass === 0 ? 'rgba(10,6,4,0.85)' : pass === 1 ? col : '#fff7ed'
    g.globalAlpha = pass === 1 ? 0.35 + 0.35 * pulse : pass === 2 ? 0.5 * pulse : 1
    for (const c of CRACKS) {
      const k = Math.max(0, Math.min(1, (F.crack - c.start) / (1 - c.start || 1)))
      if (k <= 0) continue
      const n = Math.max(1, Math.floor((c.pts.length - 1) * k))
      g.lineWidth = pass === 0 ? c.w * 2.2 : pass === 1 ? c.w * 3.2 : c.w * 0.5
      g.beginPath()
      g.moveTo(cx + c.pts[0][0], cy + c.pts[0][1])
      for (let i = 1; i <= n; i++) g.lineTo(cx + c.pts[i][0], cy + c.pts[i][1])
      g.stroke()
    }
  }
  g.globalAlpha = 1
  // agujero brillante donde sale el jefe
  if (F.state === 'quake' || F.state === 'rise') {
    const k = F.state === 'quake' ? F.crack : 1
    const R = 40 + k * 120
    const hole = g.createRadialGradient(cx, cy, 0, cx, cy, R)
    hole.addColorStop(0, `rgba(255,237,180,${0.3 + k * 0.6})`)
    hole.addColorStop(0.4, `rgba(245,158,11,${0.25 + k * 0.4})`)
    hole.addColorStop(1, 'rgba(245,158,11,0)')
    g.fillStyle = hole
    circle(g, cx, cy, R); g.fill()
  }
  // fuera de la arena: más oscuro; el borde es un muro de energía
  if (F.state !== 'quake') {
    const a = F.state === 'rise' ? F.rise : 1
    g.globalAlpha = a
    g.beginPath()
    g.rect(cx - 5000, cy - 5000, 10000, 10000)
    g.arc(cx, cy, F.R, 0, TAU, true)
    g.fillStyle = `rgba(8,2,14,${0.45 + F.phase * 0.1})`
    g.fill('evenodd')
    const wall = g.createRadialGradient(cx, cy, F.R - 40, cx, cy, F.R + 8)
    wall.addColorStop(0, 'rgba(0,0,0,0)')
    wall.addColorStop(0.8, col + '55')
    wall.addColorStop(1, col + 'cc')
    g.fillStyle = wall
    circle(g, cx, cy, F.R + 8); g.fill()
    g.strokeStyle = GLOW[F.phase]
    g.lineWidth = 3
    g.setLineDash([26, 14])
    g.lineDashOffset = -t * 90
    circle(g, cx, cy, F.R); g.stroke()
    g.setLineDash([])
    g.globalAlpha = 1
  }
  g.restore()
}

// Aviso de embestida: franja roja por donde va a pasar
export function drawFinalWarnings(g, F, toS) {
  g.save()
  if (F.dash && F.dash.warn > 0) {
    const [sx, sy] = toS(F.x, F.y)
    g.strokeStyle = 'rgba(239,68,68,0.75)'
    g.lineWidth = FINAL.r * 1.6
    g.globalAlpha = 0.18 + 0.12 * Math.sin(F.clock * 30)
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(F.dash.a) * 1400, sy + Math.sin(F.dash.a) * 1400); g.stroke()
    g.globalAlpha = 0.9
    g.lineWidth = 3
    g.setLineDash([18, 12])
    g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(F.dash.a) * 1400, sy + Math.sin(F.dash.a) * 1400); g.stroke()
    g.setLineDash([])
  }
  g.restore()
}

// Disparo del jefe final: brillo barato (sin sombras, que con tantas balas va lento)
export function drawFinalOrb(g, x, y, r, color) {
  g.fillStyle = color
  g.globalAlpha = 0.3
  circle(g, x, y, r * 1.9); g.fill()
  g.globalAlpha = 1
  circle(g, x, y, r); g.fill()
  g.fillStyle = '#fff'
  circle(g, x, y, r * 0.45); g.fill()
}

// Meteorito que cae sobre una zona marcada
export function drawMark(g, sx, sy, m, t) {
  const k = 1 - m.t / m.total
  g.save()
  g.strokeStyle = m.color
  g.lineWidth = 3
  g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 25)
  circle(g, sx, sy, m.r); g.stroke()
  g.globalAlpha = 1
  g.fillStyle = `rgba(239,68,68,${0.12 + k * 0.38})`
  circle(g, sx, sy, m.r * k); g.fill()
  if (m.meteor) {
    // sombra que crece y roca ardiendo que baja
    const h = (1 - k) * 420
    g.fillStyle = `rgba(0,0,0,${0.15 + k * 0.3})`
    g.beginPath(); g.ellipse(sx, sy, m.r * 0.5 * k + 4, m.r * 0.3 * k + 3, 0, 0, TAU); g.fill()
    const rx = sx + h * 0.35, ry = sy - h
    g.strokeStyle = m.color
    g.globalAlpha = 0.5
    g.lineWidth = 10
    g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + 40, ry - 110); g.stroke()
    g.globalAlpha = 1
    g.fillStyle = '#44403c'
    circle(g, rx, ry, 13 + k * 6); g.fill()
    g.fillStyle = m.color
    circle(g, rx - 3, ry + 3, 7 + k * 3); g.fill()
  }
  g.restore()
}

// El jefe, sus rocas, sus láseres, los rayos y las partículas
export function drawFinalBoss(g, F, toS, t) {
  if (F.filter) g = tintCtx(g, F.filter) // el de cada luna, con su color
  const col = COL[F.phase], glow = GLOW[F.phase]
  const [sx, sy] = toS(F.x, F.y)
  g.save()
  // láseres
  g.lineCap = 'round'
  for (const L of F.lasers) {
    const ex = sx + Math.cos(L.a) * FINAL.R * 2.2, ey = sy + Math.sin(L.a) * FINAL.R * 2.2
    if (L.warn > 0) {
      g.strokeStyle = '#f43f5e'
      g.globalAlpha = 0.4 + 0.4 * Math.sin(t * 30)
      g.lineWidth = 2
      g.setLineDash([14, 10])
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke()
      g.setLineDash([])
      continue
    }
    const fl = 0.85 + 0.15 * Math.sin(t * 60)
    g.globalCompositeOperation = 'lighter'
    for (const [lw, c, a] of [[L.w * 2.4, col, 0.22], [L.w, col, 0.75], [L.w * 0.35, '#ffffff', 1]]) {
      g.strokeStyle = c; g.globalAlpha = a * fl; g.lineWidth = lw
      g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.stroke()
    }
    g.globalCompositeOperation = 'source-over'
  }
  g.globalAlpha = 1
  // rayos del núcleo
  if (F.state === 'fight' && F.bolts.length) {
    g.globalCompositeOperation = 'lighter'
    for (const b of F.bolts) {
      for (const [lw, c] of [[6, col], [2, '#fff']]) {
        g.strokeStyle = c; g.lineWidth = lw; g.globalAlpha = 0.7
        g.beginPath()
        b.forEach(([x, y], i) => { const [px, py] = toS(x, y); g[i ? 'lineTo' : 'moveTo'](px, py) })
        g.stroke()
      }
    }
    g.globalCompositeOperation = 'source-over'
    g.globalAlpha = 1
  }
  if (F.state !== 'quake' && F.state !== 'done') {
    const R = FINAL.r
    const rise = F.state === 'rise' ? easeOut(F.rise) : 1
    const dk = F.state === 'dying' ? F.t / DIE_T : 0
    const jx = dk ? (Math.random() - 0.5) * (4 + dk * 14) : 0, jy = dk ? (Math.random() - 0.5) * (4 + dk * 14) : 0
    g.save()
    g.translate(sx + jx, sy + jy)
    // aura
    const auraR = R * (1.9 + F.phase * 0.35 + 0.1 * Math.sin(t * 6)) * rise
    const aura = g.createRadialGradient(0, 0, R * 0.5, 0, 0, auraR)
    aura.addColorStop(0, col + 'aa')
    aura.addColorStop(1, col + '00')
    g.fillStyle = aura
    circle(g, 0, 0, auraR); g.fill()
    // sombra
    g.fillStyle = 'rgba(0,0,0,0.35)'
    g.beginPath(); g.ellipse(10, 16, R * 1.1 * rise, R * 0.8 * rise, 0, 0, TAU); g.fill()
    g.scale(rise * (1 + dk * 0.35), rise * (1 + dk * 0.35))
    g.globalAlpha = F.state === 'rise' ? Math.min(1, F.rise * 2) : 1
    const hit = F.hit > 0 || (dk && Math.floor(F.t * (10 + dk * 20)) % 2)
    // núcleo de dentro (en la fase 3 se ve entre los trozos de la corteza)
    const core = g.createRadialGradient(0, 0, 2, 0, 0, R * 0.95)
    core.addColorStop(0, '#ffffff')
    core.addColorStop(0.35, F.phase === 2 ? '#f5d0fe' : glow)
    core.addColorStop(1, col)
    g.fillStyle = core
    circle(g, 0, 0, R * (F.phase === 2 ? 0.9 + 0.05 * Math.sin(t * 14) : 0.92)); g.fill()
    // corteza de roca: en la fase 3 se abre en trozos que flotan
    const open = F.shell * R * 0.55
    const pieces = 6
    for (let p = 0; p < pieces; p++) {
      const mid = ((p + 0.5) / pieces) * TAU
      g.save()
      if (open) { g.translate(Math.cos(mid) * open, Math.sin(mid) * open); g.rotate(Math.sin(t * 1.5 + p) * 0.15 * F.shell) }
      g.beginPath()
      g.moveTo(0, 0)
      const from = Math.floor((p / pieces) * ROCK.length), to = Math.floor(((p + 1) / pieces) * ROCK.length)
      for (let i = from; i <= to; i++) { const [a, rr] = ROCK[i % ROCK.length]; g.lineTo(Math.cos(a) * R * rr, Math.sin(a) * R * rr) }
      g.closePath()
      if (open) { g.globalAlpha *= 1; }
      const rock = g.createLinearGradient(-R, -R, R, R)
      rock.addColorStop(0, hit ? '#fee2e2' : '#78716c')
      rock.addColorStop(1, hit ? '#fca5a5' : '#292524')
      g.fillStyle = rock
      if (!(F.phase === 2 && open)) g.fill()
      else { g.save(); g.clip(); g.fillStyle = rock; g.fillRect(-R * 1.2, -R * 1.2, R * 2.4, R * 2.4); g.restore() }
      g.strokeStyle = '#1c1917'
      g.lineWidth = 3
      g.stroke()
      g.restore()
    }
    // grietas de la corteza que brillan (cada fase más)
    if (F.phase < 2 || F.shell < 0.4) {
      g.lineCap = 'round'
      for (const [lw, c, a] of [[7, col, 0.45], [2.5, glow, 1]]) {
        g.strokeStyle = c; g.lineWidth = lw; g.globalAlpha = a * (0.6 + 0.4 * Math.sin(t * (5 + F.phase * 4)))
        for (const pts of SHELL_CRACKS.slice(0, 4 + F.phase * 2)) {
          g.beginPath()
          pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](x * R, y * R))
          g.stroke()
        }
      }
      g.globalAlpha = 1
    }
    // ojo que te mira
    const ea = F.a, eo = R * 0.18
    g.fillStyle = '#0c0a09'
    g.beginPath(); g.ellipse(Math.cos(ea) * eo, Math.sin(ea) * eo, R * 0.36, R * 0.26, ea, 0, TAU); g.fill()
    const iris = g.createRadialGradient(Math.cos(ea) * eo * 1.4, Math.sin(ea) * eo * 1.4, 1, Math.cos(ea) * eo * 1.4, Math.sin(ea) * eo * 1.4, R * 0.24)
    iris.addColorStop(0, '#ffffff')
    iris.addColorStop(0.4, glow)
    iris.addColorStop(1, col)
    g.fillStyle = iris
    circle(g, Math.cos(ea) * eo * 1.4, Math.sin(ea) * eo * 1.4, R * 0.22); g.fill()
    g.fillStyle = '#0c0a09'
    const pw = F.phase === 0 ? 0.07 : F.phase === 1 ? 0.045 : 0.03 // pupila más fina cuanto más enfadado
    g.beginPath(); g.ellipse(Math.cos(ea) * eo * 1.55, Math.sin(ea) * eo * 1.55, R * pw, R * 0.17, ea, 0, TAU); g.fill()
    // ceño: dos placas que bajan con la furia
    g.fillStyle = '#1c1917'
    for (const s of [-1, 1]) {
      g.save()
      g.rotate(ea)
      g.translate(R * 0.18, s * R * 0.3)
      g.rotate(s * (0.25 + F.phase * 0.25))
      g.fillRect(-R * 0.25, -R * 0.06, R * 0.5, R * 0.12)
      g.restore()
    }
    g.globalAlpha = 1
    // escudo de cambio de fase
    if (F.shield > 0) {
      g.rotate(t * 1.2)
      g.strokeStyle = '#ffffff'
      g.lineWidth = 3
      g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 14)
      g.beginPath()
      for (let i = 0; i <= 6; i++) { const a = (i / 6) * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * 1.45, Math.sin(a) * R * 1.45) }
      g.stroke()
      g.fillStyle = col + '33'
      g.fill()
      g.globalAlpha = 1
    }
    g.restore()
    // rocas que orbitan (paran tus balas)
    if (F.state !== 'dying') {
      const n = ORBIT[F.phase], OR = R * 1.75 * rise
      for (let i = 0; i < n; i++) {
        const a = F.orbitA + (i / n) * TAU
        const ox = sx + Math.cos(a) * OR, oy = sy + Math.sin(a) * OR
        g.fillStyle = col + '55'
        circle(g, ox, oy, 24 * rise); g.fill()
        g.fillStyle = '#57534e'
        g.save(); g.translate(ox, oy); g.rotate(a * 2)
        g.beginPath(); for (let j = 0; j < 7; j++) { const b = (j / 7) * TAU, rr = (15 + ((j * 5) % 4)) * rise; g[j ? 'lineTo' : 'moveTo'](Math.cos(b) * rr, Math.sin(b) * rr) } g.closePath(); g.fill()
        g.strokeStyle = glow; g.lineWidth = 2; g.stroke()
        g.restore()
      }
    }
    // al morir: rayos de luz que salen del núcleo
    if (dk) {
      g.save()
      g.translate(sx, sy)
      g.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * TAU + t * 0.6, w = 0.05 + dk * 0.12, L = 300 + dk * 1400
        g.fillStyle = `rgba(255,240,255,${0.15 + dk * 0.35})`
        g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); g.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); g.closePath(); g.fill()
      }
      g.restore()
    }
  }
  // partículas (polvo, chispas, ascuas)
  for (const p of F.parts) {
    const [px, py] = toS(p.x, p.y)
    g.globalAlpha = 1 - p.t / p.life
    g.fillStyle = p.color
    g.fillRect(px - p.s / 2, py - p.s / 2, p.s, p.s)
  }
  g.restore()
}

// Por encima de todo (sin temblar): viñeta, destellos, carteles y la barra de vida
export function drawFinalScreen(g, F, W, H, t) {
  const col = COL[F.phase]
  g.save()
  // viñeta del color de la fase (en la fase 3 late)
  const va = F.state === 'quake' ? 0.15 + F.crack * 0.3 : [0.3, 0.42, 0.5][F.phase] + (F.phase === 2 ? 0.12 * Math.sin(t * 5) : 0)
  const vg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75)
  vg.addColorStop(0, 'rgba(0,0,0,0)')
  vg.addColorStop(1, F.state === 'quake' ? `rgba(30,20,10,${va})` : col + Math.round(Math.max(0, Math.min(1, va)) * 255).toString(16).padStart(2, '0'))
  g.fillStyle = vg
  g.fillRect(0, 0, W, H)
  if (F.flash) {
    g.globalAlpha = Math.min(1, F.flash.a)
    g.fillStyle = F.flash.color
    g.fillRect(0, 0, W, H)
    g.globalAlpha = 1
  }
  g.textAlign = 'center'
  // terremoto
  if (F.state === 'quake') {
    const a = 0.6 + 0.4 * Math.sin(t * 12)
    g.font = '700 46px "Chakra Petch", system-ui'
    g.fillStyle = `rgba(251,191,36,${a})`
    g.fillText('⚠ TERREMOTO ⚠', W / 2 + (Math.random() - 0.5) * 6, H * 0.28)
    g.font = '600 18px "Chakra Petch", system-ui'
    g.fillStyle = 'rgba(255,255,255,0.9)'
    g.fillText('La Luna está limpia… y algo despierta bajo tus pies', W / 2, H * 0.28 + 34)
  }
  // cartel de fase
  if (F.banner) {
    const b = F.banner
    const inK = Math.min(1, b.t / 0.25), outK = b.t > 2.6 ? 1 - (b.t - 2.6) / 0.6 : 1
    g.globalAlpha = Math.max(0, outK)
    const y = H * 0.3
    g.fillStyle = 'rgba(2,6,23,0.7)'
    g.fillRect(0, y - 52, W, 90)
    g.fillStyle = b.color
    g.fillRect(0, y - 52, W, 3); g.fillRect(0, y + 35, W, 3)
    g.save()
    g.translate(W / 2, y)
    g.scale(1.6 - 0.6 * inK, 1.6 - 0.6 * inK)
    g.font = '700 44px "Chakra Petch", system-ui'
    g.fillStyle = '#fff'
    g.shadowColor = b.color
    g.shadowBlur = 24
    g.fillText(b.text, 0, 0)
    g.restore()
    g.font = '600 17px "Chakra Petch", system-ui'
    g.fillStyle = b.color
    g.fillText(b.sub, W / 2, y + 26)
    g.globalAlpha = 1
  }
  // barra de vida del jefe
  if (F.state !== 'quake' && F.state !== 'done') {
    const a = F.state === 'rise' ? F.rise : F.state === 'dying' ? Math.max(0, 1 - F.t / 1.2) : 1
    g.globalAlpha = a
    const w = Math.min(780, W - 60), x = (W - w) / 2, y = 22 - (1 - a) * 30
    const sh = F.hit > 0 ? (Math.random() - 0.5) * 4 : 0
    g.translate(sh, sh)
    g.fillStyle = 'rgba(2,6,23,0.88)'
    g.beginPath(); g.roundRect(x - 10, y, w + 20, 56, 6); g.fill()
    g.strokeStyle = col
    g.lineWidth = 1.5
    g.stroke()
    g.textAlign = 'left'
    g.font = '700 17px "Chakra Petch", system-ui'
    g.fillStyle = '#fff'
    g.fillText('☾ ' + (F.name ?? FINAL.name) + (F.party > 1 ? `  ·  ${F.party} JUGADORES` : ''), x, y + 21)
    g.textAlign = 'right'
    g.font = '700 13px "Chakra Petch", system-ui'
    g.fillStyle = col
    g.fillText(F.shield > 0 ? 'INVULNERABLE' : FINAL_PHASES[F.phase], x + w, y + 20)
    const by = y + 30, bh = 16
    g.fillStyle = '#1e1b2e'
    g.fillRect(x, by, w, bh)
    g.fillStyle = 'rgba(255,255,255,0.75)'
    g.fillRect(x, by, w * Math.max(0, F.trail / F.max), bh) // daño reciente
    const hg = g.createLinearGradient(x, 0, x + w, 0)
    hg.addColorStop(0, COL[2]); hg.addColorStop(0.5, COL[1]); hg.addColorStop(1, COL[0])
    g.fillStyle = hg
    g.fillRect(x, by, w * Math.max(0, F.hp / F.max), bh)
    // brillo que recorre la barra
    const gx = x + ((t * 220) % (w + 80)) - 40
    g.fillStyle = 'rgba(255,255,255,0.25)'
    g.fillRect(Math.max(x, gx), by, Math.max(0, Math.min(30, x + w * (F.hp / F.max) - gx)), bh)
    // marcas de fase
    g.fillStyle = '#0f172a'
    for (const m of [0.33, 0.66]) g.fillRect(x + w * m - 1.5, by - 3, 3, bh + 6)
    if (F.shield > 0) {
      g.save()
      g.beginPath(); g.rect(x, by, w, bh); g.clip()
      g.fillStyle = 'rgba(255,255,255,0.35)'
      for (let i = -2; i < w / 14 + 2; i++) { const sx = x + i * 14 + ((t * 40) % 14); g.beginPath(); g.moveTo(sx, by + bh); g.lineTo(sx + 7, by + bh); g.lineTo(sx + 15, by); g.lineTo(sx + 8, by); g.closePath(); g.fill() }
      g.restore()
    }
    g.strokeStyle = 'rgba(255,255,255,0.35)'
    g.lineWidth = 1
    g.strokeRect(x, by, w, bh)
  }
  g.restore()
}

// Lo que se manda a los invitados online para que vean la pelea (sin las acciones programadas,
// que son funciones, y con menos partículas)
export function finalView(F) {
  const { queue, parts, ...rest } = F
  void queue
  return JSON.parse(JSON.stringify({ ...rest, queue: [], parts: parts.slice(-140) }))
}

// ---------------------------------------------------------------- piedra de lava
// Al limpiar la luna entera cae del cielo una piedra de lava. Se queda en el suelo, latiendo,
// hasta que alguien se acerca y pulsa E: entonces sale el Núcleo Lunar justo ahí. Si os gana,
// la piedra sigue en su sitio para volver a intentarlo.
export const LAVA_R = 46 // radio de la piedra (px)
export const LAVA_TALK = 120 // a esta distancia sale el «Pulsa E»
export const ROCK_FALL_T = 2.4 // s que tarda en caer

const LAVA_SHAPE = (() => {
  const r = rng(1312)
  return Array.from({ length: 14 }, (_, i) => [(i / 14) * TAU, 0.82 + r() * 0.26])
})()

export function drawLavaRock(g, x, y, t, near = false) {
  const R = LAVA_R
  const p = 0.5 + 0.5 * Math.sin(t * 3)
  g.save()
  g.translate(x, y)
  // resplandor en el suelo y cráter
  const glow = g.createRadialGradient(0, 0, R * 0.4, 0, 0, R * (3 + p * 0.6))
  glow.addColorStop(0, `rgba(251,146,60,${0.45 + p * 0.2})`); glow.addColorStop(1, 'rgba(251,146,60,0)')
  g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R * (3 + p * 0.6), 0, TAU); g.fill()
  g.fillStyle = 'rgba(28,25,23,0.55)'; g.beginPath(); g.ellipse(4, 8, R * 1.5, R * 1.25, 0, 0, TAU); g.fill()
  // grietas de lava en el suelo alrededor
  g.strokeStyle = `rgba(249,115,22,${0.55 + p * 0.35})`; g.lineWidth = 3; g.lineCap = 'round'
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3
    g.beginPath(); g.moveTo(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9)
    g.lineTo(Math.cos(a + 0.15) * R * 1.5, Math.sin(a + 0.15) * R * 1.5); g.lineTo(Math.cos(a - 0.05) * R * 2.1, Math.sin(a - 0.05) * R * 2.1); g.stroke()
  }
  g.lineCap = 'butt'
  // la roca: oscura, con venas que brillan
  g.beginPath()
  LAVA_SHAPE.forEach(([a, k], i) => g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * k, Math.sin(a) * R * k))
  g.closePath()
  const body = g.createRadialGradient(-R * 0.3, -R * 0.35, 4, 0, 0, R * 1.1)
  body.addColorStop(0, '#57534e'); body.addColorStop(1, '#1c1917')
  g.fillStyle = body; g.fill()
  g.strokeStyle = '#0c0a09'; g.lineWidth = 3; g.stroke()
  g.save(); g.clip()
  g.strokeStyle = `rgba(253,186,116,${0.7 + p * 0.3})`; g.lineWidth = 4
  g.shadowColor = '#f97316'; g.shadowBlur = 14
  for (const pts of SHELL_CRACKS.slice(0, 6)) { g.beginPath(); pts.forEach(([a, b], i) => g[i ? 'lineTo' : 'moveTo'](a * R, b * R)); g.stroke() }
  g.restore()
  // humo y chispas que suben
  for (let k = 0; k < 6; k++) {
    const f = (t * 0.5 + k / 6) % 1
    g.fillStyle = `rgba(120,113,108,${0.35 * (1 - f)})`
    g.beginPath(); g.arc(Math.sin(k * 2.3 + f * 4) * 14, -R * 0.5 - f * 90, 6 + f * 14, 0, TAU); g.fill()
    g.fillStyle = `rgba(254,215,170,${1 - f})`
    g.fillRect(Math.cos(k * 1.7) * R * 0.6, -f * 70, 2.5, 2.5)
  }
  // anillo que late para que se vea desde lejos
  g.strokeStyle = near ? `rgba(254,240,138,${0.6 + p * 0.4})` : `rgba(249,115,22,${0.35 + p * 0.3})`
  g.lineWidth = 4; g.setLineDash([14, 10]); g.lineDashOffset = -t * 40
  g.beginPath(); g.arc(0, 0, LAVA_TALK - 10, 0, TAU); g.stroke()
  g.setLineDash([])
  g.restore()
}

// Piedra cayendo (k = 0 arriba … 1 en el suelo): bola de fuego con estela que baja en diagonal
// hasta (x, y), con su sombra que crece. Al llegar a 1 se dibuja el impacto en el motor.
export function drawRockFall(g, x, y, k, t) {
  const e = k * k
  const fx = x + (1 - e) * 520, fy = y - (1 - e) * 760
  g.save()
  // sombra en el suelo
  g.fillStyle = `rgba(0,0,0,${0.1 + 0.35 * e})`
  g.beginPath(); g.ellipse(x, y + 6, LAVA_R * (0.4 + e), LAVA_R * (0.3 + e * 0.7), 0, 0, TAU); g.fill()
  // aviso de dónde va a caer
  g.strokeStyle = `rgba(249,115,22,${0.4 + 0.4 * Math.sin(t * 14)})`; g.lineWidth = 3
  g.beginPath(); g.arc(x, y, LAVA_R * 2.2 * (1.2 - e * 0.4), 0, TAU); g.stroke()
  // estela
  for (let i = 8; i >= 0; i--) {
    const q = Math.max(0, e - i * 0.03)
    const tx = x + (1 - q) * 520, ty = y - (1 - q) * 760
    g.fillStyle = `rgba(${i < 3 ? '254,215,170' : '249,115,22'},${0.5 - i * 0.05})`
    g.beginPath(); g.arc(tx, ty, LAVA_R * (0.9 - i * 0.07), 0, TAU); g.fill()
  }
  const fire = g.createRadialGradient(fx, fy, 4, fx, fy, LAVA_R * 1.4)
  fire.addColorStop(0, '#fff7ed'); fire.addColorStop(0.4, '#fb923c'); fire.addColorStop(1, 'rgba(194,65,12,0)')
  g.fillStyle = fire; g.beginPath(); g.arc(fx, fy, LAVA_R * 1.4, 0, TAU); g.fill()
  g.fillStyle = '#292524'; g.beginPath(); g.arc(fx, fy, LAVA_R * 0.75, 0, TAU); g.fill()
  g.restore()
}
