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

export const FINAL = { name: 'NÚCLEO LUNAR', r: 74, R: 660 }
export const FINAL_PHASES = ['FASE I · DESPERTAR', 'FASE II · FURIA', 'FASE III · CATACLISMO']
const COL = ['#f59e0b', '#ef4444', '#c084fc']
const GLOW = ['#fde68a', '#fca5a5', '#f5d0fe']
// Luna Glacial: el GLACIAR VIVO (un gusano de hielo) en vez del Núcleo. Mismo esqueleto de fases,
// pero se entierra y sale debajo de ti, hace llover carámbanos, levanta ventiscas que te congelan
// (enciende a tiros las hogueras de la arena y quédate junto a ellas) y en la fase 3 el suelo resbala
export const GLACIER = 'glacier'
const ICOL = ['#7dd3fc', '#38bdf8', '#a5f3fc']
const IGLOW = ['#e0f2fe', '#bae6fd', '#ecfeff']
// Luna Fúngica: la MADRE MICELIO, un árbol-seta gigante que no se mueve. Saca raíces del suelo (su sombra
// avisa), suelta tormentas de esporas (quédate junto a una seta encendida), apaga las luces (enciende a
// tiros las setas de la arena para ver) y en la fase 3 se reparte en 3 corazones que hay que matar casi a
// la vez: cuando cae el primero tienes 10 s para los otros dos o reviven (en cooperativo, uno cada uno)
export const MYCELIUM = 'mycelium'
const MCOL = ['#a3e635', '#d946ef', '#facc15']
const MGLOW = ['#ecfccb', '#f5d0fe', '#fef9c3']
const colOf = (F) => (F?.kind === GLACIER ? ICOL : F?.kind === MYCELIUM ? MCOL : COL)
const glowOf = (F) => (F?.kind === GLACIER ? IGLOW : F?.kind === MYCELIUM ? MGLOW : GLOW)
export const finalName = (F) => (F?.kind === GLACIER ? 'GLACIAR VIVO' : F?.kind === MYCELIUM ? 'MADRE MICELIO' : FINAL.name)
// Qué jefe final sale en cada luna y cómo se llama en los avisos
export const finalKindFor = (moon) => (moon === 1 ? GLACIER : moon === 2 ? MYCELIUM : null)
export const finalTitle = (kind) => (kind === GLACIER ? 'Glaciar Vivo' : kind === MYCELIUM ? 'Madre Micelio' : 'Núcleo Lunar')
export const HEART_T = 10 // s para matar los otros corazones de la Madre Micelio cuando cae el primero
export const FIRE_R = 150 // radio de calor de una hoguera encendida
export const FIRE_HIT = 34 // radio para encenderla de un disparo
const FIRE_T = 12 // s que dura encendida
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

export function makeFinal(hp, kind = null) {
  const R0 = FINAL.R
  return {
    kind, under: null, blizzard: 0, chillK: kind === GLACIER ? 1.6 : 1, path: [],
    spores: 0, dark: 0, hearts: null, heartT: 0, // Madre Micelio: tormenta de esporas, luces apagadas y sus 3 corazones
    // Glaciar Vivo: hogueras · Madre Micelio: setas luminosas (las dos se encienden a tiros)
    fires: kind === GLACIER || kind === MYCELIUM ? [0, 1, 2, 3].map((i) => ({ x: Math.cos(Math.PI / 4 + (i * Math.PI) / 2) * R0 * 0.55, y: Math.sin(Math.PI / 4 + (i * Math.PI) / 2) * R0 * 0.55, lit: kind === MYCELIUM ? FIRE_T : 0 })) : [],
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
    sched(F, i * gap, () => crown(F, ctx, n, off + (i % 2 ? Math.PI / n : 0), speed, 10, 16, i % 2 ? glowOf(F)[F.phase] : colOf(F)[F.phase]))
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
    fan(F, ctx, aim(F, ctx), n, 1.15, 290 * SPEED[F.phase], 11, 16, colOf(F)[F.phase])
    if (F.phase >= 1) sched(F, 0.32, () => fan(F, ctx, aim(F, ctx) + 0.06, n - 1, 1.05, 360 * SPEED[F.phase], 8, 13, glowOf(F)[F.phase]))
    if (F.phase === 2) sched(F, 0.64, () => fan(F, ctx, aim(F, ctx), n, 1.3, 330 * SPEED[F.phase], 10, 15, colOf(F)[F.phase]))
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
        ctx.mark(ctx.px + Math.cos(a) * d, ctx.py + Math.sin(a) * d, 60, 1.15 - F.phase * 0.15, 28, colOf(F)[F.phase], true)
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
        sched(F, k * 0.07, () => ctx.mark(F.x + Math.cos(a) * (95 + k * 72), F.y + Math.sin(a) * (95 + k * 72), 48, 0.6, 24, colOf(F)[F.phase], false))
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
    for (let i = 0; i < 6; i++) sched(F, 0.3 + i * 0.45, () => fan(F, ctx, aim(F, ctx), 5, 0.5, 430, 8, 13, glowOf(F)[2]))
    F.hold = 3.2
    return 3.7
  },
  // --- Glaciar Vivo ---
  // se entierra y sale justo debajo de ti (el círculo avisa); al salir suelta una corona de hielo
  burrow(F, ctx) {
    const T = [1.6, 1.35, 1.1][F.phase]
    let tx = ctx.px, ty = ctx.py
    const d = Math.hypot(tx, ty), m = F.R - FINAL.r - 30
    if (d > m) { tx *= m / d; ty *= m / d }
    F.under = { t: T, T, x0: F.x, y0: F.y, tx, ty }
    ctx.mark(tx, ty, 105, T, 30, colOf(F)[F.phase], false)
    burst(F, F.x, F.y, 50, '#e0f2fe', 300, 1)
    return 0.9
  },
  // lluvia de carámbanos sobre cada jugador (uno siempre justo encima)
  icicles(F, ctx) {
    const n = [7, 10, 13][F.phase]
    for (const q of ctx.players ?? [{ x: ctx.px, y: ctx.py }])
      for (let i = 0; i < n; i++)
        sched(F, i * 0.09, () => {
          const a = Math.random() * TAU, d = i === 0 ? 0 : 50 + Math.random() * 230
          ctx.mark(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 42, 1.1 - F.phase * 0.12, 20, glowOf(F)[F.phase], 'ice')
        })
    return 1.7
  },
  // --- Madre Micelio ---
  // raíces que salen del suelo debajo de cada jugador y en línea hacia ellos (la sombra avisa)
  roots(F, ctx) {
    const n = [5, 7, 9][F.phase]
    for (const q of ctx.players ?? [{ x: ctx.px, y: ctx.py }]) {
      for (let i = 0; i < n; i++)
        sched(F, i * 0.1, () => {
          const a = Math.random() * TAU, d = i === 0 ? 0 : 60 + Math.random() * 220
          ctx.mark(q.x + Math.cos(a) * d, q.y + Math.sin(a) * d, 48, 1.0 - F.phase * 0.1, 22, colOf(F)[F.phase], 'root')
        })
      const a0 = Math.atan2(q.y - F.y, q.x - F.x)
      for (let k = 0; k < 8; k++) sched(F, 0.4 + k * 0.08, () => ctx.mark(F.x + Math.cos(a0) * (110 + k * 70), F.y + Math.sin(a0) * (110 + k * 70), 44, 0.6, 22, colOf(F)[F.phase], 'root'))
    }
    return 1.9
  },
  // tormenta de esporas: durante unos segundos te mareas en toda la arena salvo junto a una seta encendida
  spores(F, ctx) {
    F.spores = [5, 6, 7][F.phase]
    F.banner = { text: '✺ TORMENTA DE ESPORAS ✺', sub: 'Quédate junto a una seta encendida (dispárale para encenderla)', t: 0, color: '#d9f99d' }
    F.kick = 8
    sched(F, 0.5, () => waves(F, ctx, 2, 0.6))
    return 2.2
  },
  // se apagan todas las luces: solo ves junto a las setas que enciendas a tiros
  lightsout(F, ctx) {
    F.dark = [0, 8, 10][F.phase]
    for (const f of F.fires) f.lit = 0
    F.banner = { text: '🌑 OSCURIDAD 🌑', sub: 'Enciende las setas a tiros para ver', t: 0, color: '#f5d0fe' }
    F.kick = 10
    sched(F, 0.8, () => crown(F, ctx, [14, 18, 22][F.phase], Math.random() * TAU, 210, 10, 15, colOf(F)[F.phase]))
    return 2.4
  },
  // ventisca: apaga las hogueras y el frío sube muchísimo durante unos segundos
  blizzard(F, ctx) {
    F.blizzard = [0, 7, 9][F.phase]
    for (const f of F.fires) f.lit = 0
    F.banner = { text: '❄ VENTISCA ❄', sub: 'Enciende las hogueras a tiros y quédate junto a ellas', t: 0, color: '#e0f2fe' }
    F.kick = 10
    sched(F, 0.6, () => waves(F, ctx, 2, 0.6))
    return 2.4
  },
}
const GLACIER_POOLS = [
  ['fan', 'icicles', 'burrow', 'ring', 'spiral'],
  ['fan', 'icicles', 'burrow', 'ring', 'blizzard', 'sweep', 'fissures'],
  ['icicles', 'burrow', 'blizzard', 'sweep', 'fissures', 'cross', 'hell'],
]
const MYCELIUM_POOLS = [
  ['fan', 'roots', 'ring', 'spiral', 'spores'],
  ['fan', 'roots', 'ring', 'spores', 'lightsout', 'sweep', 'fissures'],
  ['roots', 'spores', 'lightsout', 'sweep', 'fissures', 'hell'],
]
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
  F.flash = { color: colOf(F)[ph], a: 0.9, speed: 1.1 }
  F.kick = 26
  F.under = null
  const ice = F.kind === GLACIER, myc = F.kind === MYCELIUM
  F.banner = { text: FINAL_PHASES[ph], sub: ice ? (ph === 1 ? 'El Glaciar se enfurece: llegan las ventiscas' : '¡El hielo se vuelve resbaladizo!') : myc ? (ph === 1 ? 'La Madre Micelio apaga las luces' : '¡Se reparte en 3 corazones! Matadlos casi a la vez') : ph === 1 ? 'El Núcleo se enfurece' : '¡La corteza se rompe! Ataca al núcleo', t: 0, color: colOf(F)[ph] }
  // Madre Micelio, fase 3: el cuerpo ya no recibe daño; lo que le queda se reparte en 3 corazones
  if (myc && ph === 2) {
    const each = Math.max(1, F.hp / 3)
    F.hearts = [0, 1, 2].map((i) => { const a = -Math.PI / 2 + (i * TAU) / 3; return { x: Math.cos(a) * F.R * 0.5, y: Math.sin(a) * F.R * 0.5, hp: each, max: each, hit: 0, cd: 1 + i * 0.7 } })
    F.heartT = 0
  }
  ctx.slow(0.8)
  burst(F, F.x, F.y, 90, colOf(F)[ph], 420, 1.4)
  burst(F, F.x, F.y, 40, '#ffffff', 300, 0.8)
  crown(F, ctx, 28, Math.random(), 250, 10, 14, colOf(F)[ph])
  sched(F, 1.4, () => waves(F, ctx, 3))
  const adds = ice
    ? ph === 1 ? ['frostling', 'icespitter', 'yeti', 'seal', 'shardbomb'] : ['icespitter', 'icespitter', 'yeti', 'seal', 'crystalid', 'shardbomb', 'moth', 'frostgiant']
    : myc ? ph === 1 ? ['sporeling', 'sporespitter', 'mimic', 'puffball', 'sporeling'] : ['sporespitter', 'sporespitter', 'mimic', 'splitter', 'puffball', 'lurker', 'carrier', 'sporeling']

    : ph === 1 ? ['spitter', 'spitter', 'bomber', 'bomber'] : ['spitter', 'spitter', 'bomber', 'bomber', 'bomber', 'brute', 'brute']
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
  // Glaciar Vivo: hogueras que se apagan solas, ventisca y el rastro del cuerpo
  for (const f of F.fires) f.lit = Math.max(0, f.lit - dt)
  if (F.blizzard > 0) F.blizzard = Math.max(0, F.blizzard - dt)
  if (F.spores > 0) F.spores = Math.max(0, F.spores - dt)
  if (F.dark > 0) F.dark = Math.max(0, F.dark - dt)
  // Madre Micelio: con las luces encendidas las setas brillan solas; a oscuras hay que encenderlas a tiros
  if (F.kind === MYCELIUM && F.dark <= 0) for (const f of F.fires) f.lit = FIRE_T
  if (F.kind === GLACIER) {
    F.chillK = F.blizzard > 0 ? 4 : 1.6
    const last = F.path[F.path.length - 1]
    if (!last || Math.hypot(F.x - last[0], F.y - last[1]) > 12) { F.path.push([F.x, F.y]); if (F.path.length > 60) F.path.shift() }
  }

  if (F.state === 'quake') {
    const k = F.t / QUAKE_T
    F.crack = k
    F.shake = 3 + k * k * 16
    if (Math.random() < dt * 40) {
      const c = CRACKS[Math.floor(Math.random() * CRACKS.length)], p = c.pts[Math.floor(Math.random() * c.pts.length * Math.min(1, k * 1.2))]
      if (p) burst(F, p[0], p[1], 3, Math.random() < 0.5 ? '#94a3b8' : colOf(F)[0], 120, 1.2)
    }
    if (F.t >= QUAKE_T) {
      F.state = 'rise'
      F.t = 0
      F.flash = { color: '#fff7ed', a: 1, speed: 1.4 }
      F.kick = 30
      ctx.blast(0, 0, 260, '#fde68a')
      ctx.blast(0, 0, 160, '#ffffff')
      burst(F, 0, 0, 140, '#a8a29e', 520, 1.6)
      burst(F, 0, 0, 60, colOf(F)[0], 380, 1.2)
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
      F.banner = { text: FINAL_PHASES[0], sub: F.kind === GLACIER ? 'El Glaciar Vivo ha despertado' : F.kind === MYCELIUM ? 'La Madre Micelio ha despertado: cuidado con las raíces' : 'El corazón de la Luna ha despertado', t: 0, color: colOf(F)[0] }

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
      ctx.blast(F.x + Math.cos(a) * r, F.y + Math.sin(a) * r, 30 + Math.random() * 50, Math.random() < 0.5 ? colOf(F)[2] : '#fde68a')
      burst(F, F.x, F.y, 6, Math.random() < 0.5 ? '#ffffff' : colOf(F)[2], 380, 1)
      F.kick = 10
    }
    if (F.t >= DIE_T - 0.5 && !F.boom) {
      F.boom = true
      F.flash = { color: '#ffffff', a: 1.3, speed: 0.6 }
      F.kick = 40
      ctx.blast(F.x, F.y, 520, '#ffffff')
      ctx.blast(F.x, F.y, 340, colOf(F)[2])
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
    if (F.meteorCd <= 0) { F.meteorCd = 0.85; ctx.mark(ctx.px + (Math.random() - 0.5) * 80, ctx.py + (Math.random() - 0.5) * 80, 54, 1.05, 24, colOf(F)[2], F.kind === GLACIER ? 'ice' : F.kind === MYCELIUM ? 'root' : true) }
    // Madre Micelio: los corazones disparan y, si cae uno, hay HEART_T s para los otros o reviven
    if (F.hearts) {
      for (const h of F.hearts) {
        h.hit = Math.max(0, h.hit - dt)
        if (h.hp <= 0) continue
        h.cd -= dt
        if (h.cd <= 0) { h.cd = 1.6 / (F.pace || 1); const o = Math.random() * TAU; for (let k = 0; k < 8; k++) ctx.shoot(h.x, h.y, o + (k / 8) * TAU, 190, 9, 12, MCOL[h === F.hearts[1] ? 1 : 0]) }

      }
      if (F.heartT > 0) {
        F.heartT -= dt
        if (F.heartT <= 0) {
          F.heartT = 0
          for (const h of F.hearts) if (h.hp <= 0) { h.hp = h.max * 0.6; ctx.blast(h.x, h.y, 110, '#a3e635'); burst(F, h.x, h.y, 40, '#bef264', 260, 1) }
          F.banner = { text: '¡LOS CORAZONES REVIVEN!', sub: `Matadlos los 3 en menos de ${HEART_T} segundos`, t: 0, color: '#a3e635' }
          F.kick = 14
        }
      }
      F.hp = F.hearts.reduce((a, h) => a + Math.max(0, h.hp), 0)
    }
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
  // bajo tierra: va hacia donde estabas y sale de golpe
  if (F.under) {
    const U = F.under
    U.t -= dt
    const e = easeOut(Math.min(1, 1 - U.t / U.T))
    F.x = U.x0 + (U.tx - U.x0) * e
    F.y = U.y0 + (U.ty - U.y0) * e
    if (Math.random() < dt * 30) burst(F, F.x + (Math.random() - 0.5) * 60, F.y + (Math.random() - 0.5) * 60, 2, '#e0f2fe', 140, 0.8)
    if (U.t <= 0) {
      F.under = null
      F.path = [[F.x, F.y]]
      F.kick = 18
      ctx.blast(F.x, F.y, 130, glowOf(F)[F.phase])
      burst(F, F.x, F.y, 70, '#e0f2fe', 420, 1.2)
      crown(F, ctx, [10, 14, 18][F.phase], Math.random() * TAU, 230, 10, 15, colOf(F)[F.phase])
    }
    return
  }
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
      for (let a = 0; a < 4; a++) ctx.shoot(F.x, F.y, F.spinA + (a / 4) * TAU, 220, 9, 12, colOf(F)[F.phase])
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
        ctx.blast(F.x, F.y, 90, colOf(F)[F.phase])
        if (F.phase >= 1) crown(F, ctx, 14, Math.random(), 240, 9, 13, glowOf(F)[F.phase])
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
      for (let a = 0; a < S.arms; a++) ctx.shoot(F.x, F.y, S.a + (a / S.arms) * TAU, S.speed, 8, 11, colOf(F)[F.phase])
    }
    if (S.t <= 0) F.spin = null
  }
  // moverse: a media distancia de ti, rodeándote (la Madre Micelio es un árbol: no se mueve)
  if (F.kind === MYCELIUM) { F.x = 0; F.y = 0 } else if (F.hold > 0) F.hold -= dt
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
    const pool = (F.kind === GLACIER ? GLACIER_POOLS : F.kind === MYCELIUM ? MYCELIUM_POOLS : POOLS)[F.phase].filter((id) => id !== F.last)
    const id = pool[Math.floor(Math.random() * pool.length)]
    F.last = id
    F.next = ATTACKS[id](F, ctx) / k
  }
}

// ¿Una bala en (x, y) choca con una de las rocas que orbitan?
export function finalBlocks(F, x, y) {
  if ((F.state !== 'fight' && F.state !== 'rise') || F.under) return false
  const n = ORBIT[F.phase], R = FINAL.r * 1.75
  for (let i = 0; i < n; i++) {
    const a = F.orbitA + (i / n) * TAU
    if (Math.hypot(x - (F.x + Math.cos(a) * R), y - (F.y + Math.sin(a) * R)) < 20) return true
  }
  return false
}

export const finalHits = (F, x, y) => F.state === 'fight' && !F.under && Math.hypot(x - F.x, y - F.y) < FINAL.r + 4
// Madre Micelio, fase 3: ¿una bala en (x, y) da a uno de sus corazones vivos?
export const HEART_R = 34
export const heartAt = (F, x, y) => (F.state === 'fight' && F.hearts ? F.hearts.find((h) => h.hp > 0 && Math.hypot(x - h.x, y - h.y) < HEART_R + 4) : null) ?? null
// Daño a un corazón. Devuelve true si con eso mueren los 3 (se acaba la pelea)
export function hurtHeart(F, h, dmg) {
  h.hp -= dmg
  h.hit = 0.12
  if (h.hp > 0) return false
  h.hp = 0
  burst(F, h.x, h.y, 50, '#fde047', 320, 1.1)
  F.kick = 12
  const alive = F.hearts.filter((q) => q.hp > 0).length
  if (!alive) return true
  if (F.heartT <= 0) {
    F.heartT = HEART_T
    F.banner = { text: '¡UN CORAZÓN MENOS!', sub: `${HEART_T} segundos para los otros ${alive} o reviven`, t: 0, color: '#fde047' }
  }
  return false
}

// ¿Una bala en (x, y) enciende una hoguera? (Glaciar Vivo)
export function lightFire(F, x, y) {
  const f = F.fires?.find((q) => Math.hypot(x - q.x, y - q.y) < FIRE_HIT)
  if (!f) return false
  if (f.lit < FIRE_T - 1) burst(F, f.x, f.y, 14, '#fb923c', 160, 0.8)
  f.lit = FIRE_T
  return true
}
// ¿Hay una hoguera encendida cerca de (x, y)?
export const nearLitFire = (F, x, y) => !!F?.fires?.some((f) => f.lit > 0 && Math.hypot(x - f.x, y - f.y) < FIRE_R)

// ---------------------------------------------------------------- dibujo
const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU) }
const easeOut = (k) => 1 - (1 - k) ** 3

// Suelo: grietas que brillan y muro de energía de la arena (debajo de todo)
export function drawFinalGround(g, F, toS, t) {
  const [cx, cy] = toS(0, 0)
  const col = colOf(F)[F.phase]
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
    const ice = F.kind === GLACIER
    hole.addColorStop(0, ice ? `rgba(236,254,255,${0.3 + k * 0.6})` : `rgba(255,237,180,${0.3 + k * 0.6})`)
    hole.addColorStop(0.4, ice ? `rgba(56,189,248,${0.25 + k * 0.4})` : `rgba(245,158,11,${0.25 + k * 0.4})`)
    hole.addColorStop(1, ice ? 'rgba(56,189,248,0)' : 'rgba(245,158,11,0)')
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
    g.strokeStyle = glowOf(F)[F.phase]
    g.lineWidth = 3
    g.setLineDash([26, 14])
    g.lineDashOffset = -t * 90
    circle(g, cx, cy, F.R); g.stroke()
    g.setLineDash([])
    g.globalAlpha = 1
  }
  // fase 3 del Glaciar: el suelo de la arena es hielo liso
  if (F.kind === GLACIER && F.phase === 2 && F.state === 'fight') {
    g.globalAlpha = 0.22
    g.fillStyle = '#bae6fd'
    circle(g, cx, cy, F.R); g.fill()
    g.globalAlpha = 0.35
    g.strokeStyle = '#ffffff'
    g.lineWidth = 2
    for (let i = 0; i < 9; i++) { const a = i * 0.7, r1 = F.R * (0.15 + (i % 3) * 0.25); g.beginPath(); g.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); g.lineTo(cx + Math.cos(a) * (r1 + 90), cy + Math.sin(a) * (r1 + 90)); g.stroke() }
    g.globalAlpha = 1
  }
  for (const f of F.fires ?? []) (F.kind === MYCELIUM ? drawLampShroom : drawFire)(g, ...toS(f.x, f.y), f.lit, t)
  // Madre Micelio: raíces por el suelo que salen del árbol hacia el borde
  if (F.kind === MYCELIUM && F.state !== 'quake') {
    g.globalAlpha = F.state === 'rise' ? F.rise : 1
    g.strokeStyle = '#3b1d3f'
    g.lineCap = 'round'
    for (let i = 0; i < 9; i++) {
      const a = i * 0.698 + 0.2
      g.lineWidth = 14 - (i % 3) * 3
      g.beginPath(); g.moveTo(cx, cy)
      for (let k = 1; k <= 6; k++) { const r = k * F.R * 0.14, w = Math.sin(k * 1.7 + i) * 0.18; g.lineTo(cx + Math.cos(a + w) * r, cy + Math.sin(a + w) * r) }
      g.stroke()
    }
    g.globalAlpha = 1
  }
  g.restore()
}

// Seta luminosa de la arena de la Madre Micelio: encendida da luz (y te protege de las esporas)
function drawLampShroom(g, x, y, lit, t) {
  g.save()
  const a = lit > 0 ? Math.min(1, lit / 2) : 0
  if (a > 0) {
    const halo = g.createRadialGradient(x, y, 4, x, y, FIRE_R)
    halo.addColorStop(0, `rgba(190,242,100,${0.4 * a})`)
    halo.addColorStop(1, 'rgba(190,242,100,0)')
    g.fillStyle = halo
    circle(g, x, y, FIRE_R); g.fill()
  }
  g.fillStyle = '#e9d5ff'
  g.fillRect(x - 5, y - 18, 10, 20)
  g.fillStyle = a > 0 ? '#a3e635' : '#4c1d95'
  g.shadowColor = '#bef264'; g.shadowBlur = a > 0 ? 18 + 6 * Math.sin(t * 4) : 0
  g.beginPath(); g.ellipse(x, y - 18, 24, 14, 0, Math.PI, 0); g.closePath(); g.fill()
  g.shadowBlur = 0
  g.fillStyle = a > 0 ? '#ecfccb' : '#6d28d9'
  for (const [dx, dy] of [[-10, -24], [3, -28], [12, -22]]) { circle(g, x + dx, y + dy, 3); g.fill() }
  if (a <= 0) {
    g.globalAlpha = 0.45 + 0.35 * Math.sin(t * 5)
    g.strokeStyle = '#bef264'
    g.lineWidth = 2
    g.setLineDash([5, 5])
    circle(g, x, y - 10, FIRE_HIT); g.stroke()
    g.setLineDash([])
  }
  g.restore()
}

// Hoguera del Glaciar Vivo: círculo de piedras; encendida, llamas y un halo de calor
function drawFire(g, x, y, lit, t) {
  g.save()
  if (lit > 0) {
    const a = Math.min(1, lit / 2)
    const halo = g.createRadialGradient(x, y, 4, x, y, FIRE_R)
    halo.addColorStop(0, `rgba(251,146,60,${0.35 * a})`)
    halo.addColorStop(1, 'rgba(251,146,60,0)')
    g.fillStyle = halo
    circle(g, x, y, FIRE_R); g.fill()
  }
  for (let i = 0; i < 8; i++) {
    const b = (i / 8) * TAU
    g.fillStyle = i % 2 ? '#64748b' : '#475569'
    circle(g, x + Math.cos(b) * 20, y + Math.sin(b) * 14, 6); g.fill()
  }
  g.fillStyle = '#3f2a1d'
  g.fillRect(x - 12, y - 3, 24, 6)
  if (lit > 0) {
    for (let i = 0; i < 3; i++) {
      const h = 22 + 8 * Math.sin(t * 12 + i * 2), w = 9 - i * 2
      g.fillStyle = ['#f97316', '#fbbf24', '#fef3c7'][i]
      g.beginPath(); g.moveTo(x - w, y); g.quadraticCurveTo(x - w * 0.6, y - h * 0.6, x + Math.sin(t * 9 + i) * 3, y - h); g.quadraticCurveTo(x + w * 0.6, y - h * 0.6, x + w, y); g.closePath(); g.fill()
    }
  } else {
    // apagada: escarcha y un aviso que parpadea (dispárale para encenderla)
    g.fillStyle = 'rgba(224,242,254,0.8)'
    circle(g, x, y, 8); g.fill()
    g.globalAlpha = 0.45 + 0.35 * Math.sin(t * 5)
    g.strokeStyle = '#fb923c'
    g.lineWidth = 2
    g.setLineDash([5, 5])
    circle(g, x, y, FIRE_HIT); g.stroke()
    g.setLineDash([])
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
  g.fillStyle = m.meteor === 'ice' ? `rgba(125,211,252,${0.12 + k * 0.38})` : m.meteor === 'root' ? `rgba(20,6,24,${0.2 + k * 0.5})` : `rgba(239,68,68,${0.12 + k * 0.38})`
  circle(g, sx, sy, m.r * k); g.fill()
  if (m.meteor === 'root') {
    // la tierra se abomba y, al final, asoman las puntas de la raíz
    g.strokeStyle = '#581c87'; g.lineWidth = 2
    for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + sx * 0.01, r = m.r * k * 0.9; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx + Math.cos(a) * r, sy + Math.sin(a) * r * 0.7); g.stroke() }
    if (k > 0.7) {
      const h = (k - 0.7) / 0.3
      g.fillStyle = '#7e22ce'
      for (let i = 0; i < 3; i++) { const ox = (i - 1) * m.r * 0.35; g.beginPath(); g.moveTo(sx + ox - 7, sy); g.lineTo(sx + ox, sy - 30 * h - (i === 1 ? 14 * h : 0)); g.lineTo(sx + ox + 7, sy); g.closePath(); g.fill() }
    }
  } else if (m.meteor === 'ice') {

    // carámbano que cae
    const h = (1 - k) * 380
    g.fillStyle = `rgba(0,0,0,${0.12 + k * 0.25})`
    g.beginPath(); g.ellipse(sx, sy, m.r * 0.4 * k + 3, m.r * 0.22 * k + 2, 0, 0, TAU); g.fill()
    const ry = sy - h
    const ig = g.createLinearGradient(sx - 8, 0, sx + 8, 0)
    ig.addColorStop(0, '#e0f2fe'); ig.addColorStop(0.5, '#ffffff'); ig.addColorStop(1, '#7dd3fc')
    g.fillStyle = ig
    g.beginPath(); g.moveTo(sx - 9, ry - 34); g.lineTo(sx + 9, ry - 34); g.lineTo(sx, ry + 6); g.closePath(); g.fill()
    g.strokeStyle = '#0284c7'; g.lineWidth = 1.5; g.stroke()
  } else if (m.meteor) {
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
  const col = colOf(F)[F.phase], glow = glowOf(F)[F.phase]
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
  if (F.kind === GLACIER && F.state !== 'quake' && F.state !== 'done') drawGlacier(g, F, toS, t)
  else if (F.kind === MYCELIUM && F.state !== 'quake' && F.state !== 'done') drawMycelium(g, F, toS, t)
  else if (F.state !== 'quake' && F.state !== 'done') {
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

// El Glaciar Vivo: gusano de hielo con el cuerpo en segmentos que siguen a la cabeza. Bajo tierra
// solo se ve el montículo de nieve que se mueve (y entonces no se le puede dar)
// Madre Micelio: un árbol-seta gigante con un sombrero que late; en la fase 3, sus 3 corazones
function drawMycelium(g, F, toS, t) {
  const R = FINAL.r, col = colOf(F)[F.phase], glow = glowOf(F)[F.phase]
  const [sx, sy] = toS(F.x, F.y)
  const rise = F.state === 'rise' ? easeOut(F.rise) : 1
  const dk = F.state === 'dying' ? F.t / DIE_T : 0
  const hit = F.hit > 0 || (dk && Math.floor(F.t * (10 + dk * 20)) % 2)
  g.save()
  if (dk) g.translate((Math.random() - 0.5) * (4 + dk * 14), (Math.random() - 0.5) * (4 + dk * 14))
  const auraR = R * (2.1 + F.phase * 0.3 + 0.1 * Math.sin(t * 3)) * rise
  const aura = g.createRadialGradient(sx, sy, R * 0.4, sx, sy, auraR)
  aura.addColorStop(0, col + '77'); aura.addColorStop(1, col + '00')
  g.fillStyle = aura
  circle(g, sx, sy, auraR); g.fill()
  g.translate(sx, sy)
  g.scale(rise * (1 + dk * 0.3), rise * (1 + dk * 0.3))
  // sombra
  g.fillStyle = 'rgba(0,0,0,0.35)'
  g.beginPath(); g.ellipse(8, R * 0.9, R * 1.5, R * 0.5, 0, 0, TAU); g.fill()
  // tronco retorcido
  const trunk = g.createLinearGradient(-R * 0.4, 0, R * 0.4, 0)
  trunk.addColorStop(0, hit ? '#fecaca' : '#4a1d4f'); trunk.addColorStop(0.5, hit ? '#ffffff' : '#a78bfa'); trunk.addColorStop(1, hit ? '#fecaca' : '#3b0d40')
  g.fillStyle = trunk
  g.beginPath()
  g.moveTo(-R * 0.55, R * 0.95)
  g.quadraticCurveTo(-R * 0.2 + Math.sin(t * 1.3) * 6, R * 0.1, -R * 0.32, -R * 0.4)
  g.lineTo(R * 0.32, -R * 0.4)
  g.quadraticCurveTo(R * 0.2 + Math.sin(t * 1.3) * 6, R * 0.1, R * 0.55, R * 0.95)
  g.closePath(); g.fill()
  g.strokeStyle = '#1e0b22'; g.lineWidth = 3; g.stroke()
  // sombrero enorme que late
  const puls = 1 + 0.04 * Math.sin(t * (2.5 + F.phase))
  const cap = g.createRadialGradient(-R * 0.3, -R * 0.9, 4, 0, -R * 0.55, R * 1.5)
  cap.addColorStop(0, hit ? '#ffffff' : glow); cap.addColorStop(0.45, hit ? '#fca5a5' : '#c026d3'); cap.addColorStop(1, hit ? '#ef4444' : '#3b0764')
  g.fillStyle = cap
  g.beginPath(); g.ellipse(0, -R * 0.45, R * 1.45 * puls, R * 0.95 * puls, 0, Math.PI, 0); g.quadraticCurveTo(0, -R * 0.15, -R * 1.45 * puls, -R * 0.45); g.fill()
  g.strokeStyle = '#1e0b22'; g.lineWidth = 3; g.stroke()
  // motas que brillan en el sombrero
  for (let i = 0; i < 9; i++) {
    const a = Math.PI + (i + 0.5) / 9 * Math.PI, rr = R * (0.55 + (i % 3) * 0.25)
    g.fillStyle = i % 2 ? '#bef264' : '#fef08a'
    g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 3 + i)
    circle(g, Math.cos(a) * rr * 1.2, -R * 0.5 + Math.sin(a) * rr * 0.7, 4 + (i % 3) * 2); g.fill()
  }
  g.globalAlpha = 1
  // ojos en el tronco
  for (const s of [-1, 1]) {
    g.fillStyle = '#0b0410'
    g.beginPath(); g.ellipse(s * R * 0.16, -R * 0.12, R * 0.12, R * 0.08, 0, 0, TAU); g.fill()
    g.fillStyle = F.phase === 2 ? '#fde047' : '#bef264'
    circle(g, s * R * 0.16, -R * 0.12, R * 0.045); g.fill()
  }
  g.restore()
  // escudo de cambio de fase
  if (F.shield > 0) {
    g.save(); g.translate(sx, sy); g.rotate(t * 1.2)
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 14)
    g.beginPath()
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * 1.6, Math.sin(a) * R * 1.6) }
    g.stroke(); g.fillStyle = col + '33'; g.fill()
    g.restore()
  }
  // vainas de esporas que orbitan (paran tus balas)
  if (F.state !== 'dying') {
    const n = ORBIT[F.phase], OR = R * 1.75 * rise
    for (let i = 0; i < n; i++) {
      const a = F.orbitA + (i / n) * TAU
      const ox = sx + Math.cos(a) * OR, oy = sy + Math.sin(a) * OR
      g.fillStyle = col + '44'
      circle(g, ox, oy, 22 * rise); g.fill()
      g.fillStyle = '#6b21a8'
      g.beginPath(); g.ellipse(ox, oy, 15 * rise, 12 * rise, a, 0, TAU); g.fill()
      g.strokeStyle = '#d9f99d'; g.lineWidth = 2; g.stroke()
    }
  }
  // corazones (fase 3): hay que matarlos casi a la vez
  for (const h of F.hearts ?? []) {
    const [hx, hy] = toS(h.x, h.y)
    // raíz que une el corazón al árbol
    g.strokeStyle = h.hp > 0 ? '#86198f' : '#3b1d3f'
    g.lineWidth = 6
    g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo((sx + hx) / 2 + 40, (sy + hy) / 2 - 40, hx, hy); g.stroke()
    if (h.hp <= 0) {
      g.fillStyle = '#3f3f46'
      circle(g, hx, hy, HEART_R * 0.6); g.fill()
      continue
    }
    const b = 1 + 0.12 * Math.sin(t * 7 + h.x)
    const hg = g.createRadialGradient(hx - 6, hy - 6, 2, hx, hy, HEART_R * b)
    hg.addColorStop(0, h.hit > 0 ? '#ffffff' : '#fef9c3'); hg.addColorStop(0.5, h.hit > 0 ? '#fca5a5' : '#facc15'); hg.addColorStop(1, '#a21caf')
    g.shadowColor = '#facc15'; g.shadowBlur = 20
    g.fillStyle = hg
    circle(g, hx, hy, HEART_R * b); g.fill()
    g.shadowBlur = 0
    // vida del corazón
    g.fillStyle = 'rgba(2,6,23,0.8)'; g.fillRect(hx - 30, hy - HEART_R - 14, 60, 7)
    g.fillStyle = '#facc15'; g.fillRect(hx - 30, hy - HEART_R - 14, 60 * (h.hp / h.max), 7)
  }
  if (dk) {
    g.save(); g.translate(sx, sy); g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + t * 0.6, w = 0.05 + dk * 0.12, L = 300 + dk * 1400
      g.fillStyle = `rgba(236,252,203,${0.15 + dk * 0.35})`
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); g.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); g.closePath(); g.fill()
    }
    g.restore()
  }
}

function drawGlacier(g, F, toS, t) {
  const R = FINAL.r, col = colOf(F)[F.phase], glow = glowOf(F)[F.phase]
  const [sx, sy] = toS(F.x, F.y)
  if (F.under) {
    g.save()
    g.translate(sx, sy)
    g.fillStyle = 'rgba(0,0,0,0.25)'
    g.beginPath(); g.ellipse(4, 8, R * 0.9, R * 0.55, 0, 0, TAU); g.fill()
    g.fillStyle = '#e2e8f0'
    for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU + t * 2; circle(g, Math.cos(a) * R * 0.45, Math.sin(a) * R * 0.3, R * (0.32 + 0.06 * Math.sin(t * 9 + i))); g.fill() }
    g.fillStyle = '#f8fafc'
    circle(g, 0, -4, R * 0.42); g.fill()
    g.restore()
    return
  }
  const rise = F.state === 'rise' ? easeOut(F.rise) : 1
  const dk = F.state === 'dying' ? F.t / DIE_T : 0
  const hit = F.hit > 0 || (dk && Math.floor(F.t * (10 + dk * 20)) % 2)
  // puntos del cuerpo: recorre el rastro hacia atrás desde la cabeza
  const segs = 11, gap = R * 0.62
  const pts = [[F.x, F.y]]
  let px = F.x, py = F.y, need = gap
  for (let i = F.path.length - 1; i >= 0 && pts.length <= segs; i--) {
    let [qx, qy] = F.path[i]
    let d = Math.hypot(qx - px, qy - py)
    while (d >= need && pts.length <= segs) {
      const k = need / d
      px += (qx - px) * k; py += (qy - py) * k
      pts.push([px, py])
      d = Math.hypot(qx - px, qy - py)
      need = gap
    }
    need -= d; px = qx; py = qy
  }
  const back = F.a + Math.PI
  while (pts.length <= segs) { const [lx, ly] = pts[pts.length - 1]; pts.push([lx + Math.cos(back) * gap, ly + Math.sin(back) * gap]) }
  const show = Math.max(1, Math.round(segs * rise))
  g.save()
  if (dk) g.translate((Math.random() - 0.5) * (4 + dk * 14), (Math.random() - 0.5) * (4 + dk * 14))
  // aura fría
  const auraR = R * (2 + F.phase * 0.3) * rise
  const aura = g.createRadialGradient(sx, sy, R * 0.4, sx, sy, auraR)
  aura.addColorStop(0, col + '88'); aura.addColorStop(1, col + '00')
  g.fillStyle = aura
  circle(g, sx, sy, auraR); g.fill()
  // cuerpo (de la cola a la cabeza)
  for (let i = show; i >= 1; i--) {
    const [x, y] = toS(...pts[i])
    const r = R * (0.78 - i * 0.04) * (0.6 + 0.4 * rise)
    const [nx, ny] = toS(...pts[i - 1]), a = Math.atan2(ny - y, nx - x)
    g.fillStyle = 'rgba(0,0,0,0.25)'
    g.beginPath(); g.ellipse(x + 6, y + 10, r, r * 0.75, 0, 0, TAU); g.fill()
    const body = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r)
    body.addColorStop(0, hit ? '#ffffff' : '#f0f9ff')
    body.addColorStop(0.55, hit ? '#fecaca' : '#7dd3fc')
    body.addColorStop(1, hit ? '#f87171' : '#0c4a6e')
    g.fillStyle = body
    circle(g, x, y, r); g.fill()
    g.strokeStyle = '#082f49'; g.lineWidth = 2.5; g.stroke()
    // pinchos de hielo en el lomo
    g.fillStyle = glow
    for (const s of [-1, 1]) {
      const b = a + s * Math.PI / 2
      g.beginPath()
      g.moveTo(x + Math.cos(b - 0.35) * r * 0.85, y + Math.sin(b - 0.35) * r * 0.85)
      g.lineTo(x + Math.cos(b) * r * 1.45, y + Math.sin(b) * r * 1.45)
      g.lineTo(x + Math.cos(b + 0.35) * r * 0.85, y + Math.sin(b + 0.35) * r * 0.85)
      g.closePath(); g.fill()
      g.strokeStyle = '#0369a1'; g.lineWidth = 1.2; g.stroke()
    }
  }
  // cabeza
  g.save()
  g.translate(sx, sy)
  g.scale(rise * (1 + dk * 0.3), rise * (1 + dk * 0.3))
  g.rotate(F.a)
  const head = g.createRadialGradient(-R * 0.25, -R * 0.25, 3, 0, 0, R)
  head.addColorStop(0, hit ? '#ffffff' : '#f0f9ff')
  head.addColorStop(0.5, hit ? '#fecaca' : '#bae6fd')
  head.addColorStop(1, hit ? '#ef4444' : '#0369a1')
  g.fillStyle = head
  g.beginPath(); g.ellipse(0, 0, R * 1.05, R * 0.9, 0, 0, TAU); g.fill()
  g.strokeStyle = '#082f49'; g.lineWidth = 3; g.stroke()
  // mandíbulas de carámbano que se abren y cierran (más con la furia)
  const open = 0.25 + (0.15 + F.phase * 0.1) * (0.5 + 0.5 * Math.sin(t * (5 + F.phase * 3)))
  for (const s of [-1, 1]) {
    g.save()
    g.rotate(s * open)
    g.fillStyle = '#ecfeff'
    g.beginPath(); g.moveTo(R * 0.6, s * R * 0.15); g.lineTo(R * 1.6, s * R * 0.05); g.lineTo(R * 0.75, s * R * 0.55); g.closePath(); g.fill()
    g.strokeStyle = '#0284c7'; g.lineWidth = 2; g.stroke()
    g.restore()
  }
  // boca: brillo frío
  const mouth = g.createRadialGradient(R * 0.8, 0, 2, R * 0.8, 0, R * 0.5)
  mouth.addColorStop(0, '#ffffff'); mouth.addColorStop(0.4, glow); mouth.addColorStop(1, col + '00')
  g.fillStyle = mouth
  circle(g, R * 0.8, 0, R * 0.5); g.fill()
  // ojos
  for (const s of [-1, 1]) {
    g.fillStyle = '#082f49'
    g.beginPath(); g.ellipse(R * 0.3, s * R * 0.42, R * 0.2, R * 0.13, s * 0.3, 0, TAU); g.fill()
    g.fillStyle = F.phase === 2 ? '#ffffff' : glow
    g.beginPath(); g.ellipse(R * 0.34, s * R * 0.42, R * 0.1, R * (0.07 - F.phase * 0.015), s * 0.3, 0, TAU); g.fill()
  }
  // cuernos de hielo
  g.fillStyle = '#e0f2fe'
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-R * 0.1, s * R * 0.6); g.lineTo(-R * 0.75, s * R * 1.25); g.lineTo(-R * 0.4, s * R * 0.55); g.closePath(); g.fill(); g.strokeStyle = '#0369a1'; g.lineWidth = 1.5; g.stroke() }
  g.restore()
  // escudo de cambio de fase
  if (F.shield > 0) {
    g.save(); g.translate(sx, sy); g.rotate(t * 1.2)
    g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.globalAlpha = 0.5 + 0.3 * Math.sin(t * 14)
    g.beginPath()
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * TAU; g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * R * 1.45, Math.sin(a) * R * 1.45) }
    g.stroke(); g.fillStyle = col + '33'; g.fill()
    g.restore()
  }
  // trozos de hielo que orbitan (paran tus balas)
  if (F.state !== 'dying') {
    const n = ORBIT[F.phase], OR = R * 1.75 * rise
    for (let i = 0; i < n; i++) {
      const a = F.orbitA + (i / n) * TAU
      const ox = sx + Math.cos(a) * OR, oy = sy + Math.sin(a) * OR
      g.save(); g.translate(ox, oy); g.rotate(a * 2)
      g.fillStyle = col + '55'
      circle(g, 0, 0, 22 * rise); g.fill()
      g.fillStyle = 'rgba(224,242,254,0.92)'
      g.beginPath(); g.moveTo(0, -18 * rise); g.lineTo(11 * rise, 0); g.lineTo(0, 18 * rise); g.lineTo(-11 * rise, 0); g.closePath(); g.fill()
      g.strokeStyle = '#0284c7'; g.lineWidth = 2; g.stroke()
      g.restore()
    }
  }
  if (dk) {
    g.save(); g.translate(sx, sy); g.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU + t * 0.6, w = 0.05 + dk * 0.12, L = 300 + dk * 1400
      g.fillStyle = `rgba(224,242,254,${0.15 + dk * 0.35})`
      g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * L, Math.sin(a - w) * L); g.lineTo(Math.cos(a + w) * L, Math.sin(a + w) * L); g.closePath(); g.fill()
    }
    g.restore()
  }
  g.restore()
}

// Por encima de todo (sin temblar): viñeta, destellos, carteles y la barra de vida
export function drawFinalScreen(g, F, W, H, t) {
  const col = colOf(F)[F.phase]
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
    g.fillText('☾ ' + finalName(F) + (F.party > 1 ? `  ·  ${F.party} JUGADORES` : ''), x, y + 21)

    g.textAlign = 'right'
    g.font = '700 13px "Chakra Petch", system-ui'
    g.fillStyle = col
    g.fillText(F.shield > 0 ? 'INVULNERABLE' : F.heartT > 0 ? `¡CORAZONES: ${Math.ceil(F.heartT)} s!` : FINAL_PHASES[F.phase], x + w, y + 20)

    const by = y + 30, bh = 16
    g.fillStyle = '#1e1b2e'
    g.fillRect(x, by, w, bh)
    g.fillStyle = 'rgba(255,255,255,0.75)'
    g.fillRect(x, by, w * Math.max(0, F.trail / F.max), bh) // daño reciente
    const hg = g.createLinearGradient(x, 0, x + w, 0)
    hg.addColorStop(0, colOf(F)[2]); hg.addColorStop(0.5, colOf(F)[1]); hg.addColorStop(1, colOf(F)[0])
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

// ice: false (lava) · true (cristal glacial) · 'fungi' (vaina de esporas de la Luna Fúngica)
export function drawLavaRock(g, x, y, t, near = false, ice = false) {
  if (ice === 'fungi') return drawSporePod(g, x, y, t, near)
  if (ice) return drawIceCrystal(g, x, y, t, near)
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
// Luna Glacial: en vez de la piedra de lava cae un CRISTAL GLACIAL, un pilar de hielo azul con el
// ojo del Glaciar Vivo dormido dentro; alrededor el suelo se congela en estrella
export function drawIceCrystal(g, x, y, t, near = false) {
  const R = LAVA_R
  const p = 0.5 + 0.5 * Math.sin(t * 2.4)
  g.save()
  g.translate(x, y)
  const glow = g.createRadialGradient(0, 0, R * 0.4, 0, 0, R * (3 + p * 0.6))
  glow.addColorStop(0, `rgba(125,211,252,${0.45 + p * 0.2})`); glow.addColorStop(1, 'rgba(125,211,252,0)')
  g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R * (3 + p * 0.6), 0, TAU); g.fill()
  // escarcha en estrella sobre el suelo
  g.strokeStyle = `rgba(240,249,255,${0.6 + p * 0.3})`; g.lineWidth = 3; g.lineCap = 'round'
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * TAU + 0.2, L = R * (1.6 + (i % 2) * 0.6)
    g.beginPath(); g.moveTo(Math.cos(a) * R * 0.7, Math.sin(a) * R * 0.5); g.lineTo(Math.cos(a) * L, Math.sin(a) * L * 0.7); g.stroke()
    const mx = Math.cos(a) * L * 0.75, my = Math.sin(a) * L * 0.52
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + Math.cos(a + s * 0.7) * 14, my + Math.sin(a + s * 0.7) * 10); g.stroke() }
  }
  g.lineCap = 'butt'
  g.fillStyle = 'rgba(15,40,70,0.35)'; g.beginPath(); g.ellipse(6, 10, R * 1.1, R * 0.55, 0, 0, TAU); g.fill()
  // cristales: uno grande en medio y otros más pequeños alrededor
  const shard = (cx, cy, w, h, lean, dark) => {
    g.save(); g.translate(cx, cy); g.rotate(lean)
    const gr = g.createLinearGradient(-w, 0, w, 0)
    gr.addColorStop(0, dark ? '#38bdf8' : '#e0f2fe'); gr.addColorStop(0.5, '#ffffff'); gr.addColorStop(1, dark ? '#0369a1' : '#7dd3fc')
    g.fillStyle = gr
    g.beginPath(); g.moveTo(-w, 0); g.lineTo(-w * 0.8, -h * 0.75); g.lineTo(0, -h); g.lineTo(w * 0.8, -h * 0.75); g.lineTo(w, 0); g.lineTo(0, w * 0.5); g.closePath(); g.fill()
    g.strokeStyle = '#075985'; g.lineWidth = 2; g.stroke()
    g.strokeStyle = 'rgba(255,255,255,0.8)'; g.lineWidth = 1.5
    g.beginPath(); g.moveTo(0, -h); g.lineTo(0, w * 0.4); g.stroke()
    g.restore()
  }
  shard(-R * 0.6, R * 0.15, 11, R * 0.9, -0.45, true)
  shard(R * 0.6, R * 0.2, 12, R * 1.0, 0.5, true)
  shard(-R * 0.25, R * 0.3, 9, R * 0.6, -0.15, false)
  shard(0, R * 0.25, 20, R * 1.9, 0, false)
  // el ojo dormido dentro del cristal grande (se abre cuando te acercas)
  const open = near ? 0.6 + 0.4 * p : 0.12
  g.fillStyle = '#082f49'
  g.beginPath(); g.ellipse(0, -R * 0.75, 9, 9 * open + 1, 0, 0, TAU); g.fill()
  g.fillStyle = near ? '#ecfeff' : '#7dd3fc'
  g.beginPath(); g.ellipse(0, -R * 0.75, 3.5, 4 * open + 0.5, 0, 0, TAU); g.fill()
  // copos que suben
  for (let k = 0; k < 7; k++) {
    const f = (t * 0.4 + k / 7) % 1
    g.fillStyle = `rgba(240,249,255,${1 - f})`
    g.fillRect(Math.sin(k * 2.1 + f * 5) * R * 0.8, -R * 0.4 - f * 110, 3, 3)
  }
  g.strokeStyle = near ? `rgba(240,249,255,${0.6 + p * 0.4})` : `rgba(56,189,248,${0.35 + p * 0.3})`
  g.lineWidth = 4; g.setLineDash([14, 10]); g.lineDashOffset = -t * 40
  g.beginPath(); g.arc(0, 0, LAVA_TALK - 10, 0, TAU); g.stroke()
  g.setLineDash([])
  g.restore()
}

// Luna Fúngica: vaina de esporas dorada medio enterrada entre raíces; dentro duerme la Madre Micelio
export function drawSporePod(g, x, y, t, near = false) {
  const R = LAVA_R
  const p = 0.5 + 0.5 * Math.sin(t * 2.1)
  g.save()
  g.translate(x, y)
  const glow = g.createRadialGradient(0, 0, R * 0.4, 0, 0, R * (3 + p * 0.6))
  glow.addColorStop(0, `rgba(190,242,100,${0.4 + p * 0.2})`); glow.addColorStop(1, 'rgba(190,242,100,0)')
  g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R * (3 + p * 0.6), 0, TAU); g.fill()
  // raíces alrededor
  g.strokeStyle = '#3b1d3f'; g.lineCap = 'round'
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * TAU + 0.3, L = R * (1.5 + (i % 3) * 0.4)
    g.lineWidth = 7 - (i % 3) * 2
    g.beginPath(); g.moveTo(0, R * 0.2); g.quadraticCurveTo(Math.cos(a + 0.4) * L * 0.6, Math.sin(a + 0.4) * L * 0.45, Math.cos(a) * L, Math.sin(a) * L * 0.7); g.stroke()
  }
  g.lineCap = 'butt'
  g.fillStyle = 'rgba(10,4,14,0.4)'; g.beginPath(); g.ellipse(6, R * 0.45, R * 1.05, R * 0.45, 0, 0, TAU); g.fill()
  // la vaina, que late
  const s = 1 + 0.05 * Math.sin(t * 3.2)
  const pod = g.createRadialGradient(-R * 0.3, -R * 0.6, 3, 0, -R * 0.3, R * 1.2)
  pod.addColorStop(0, '#fef9c3'); pod.addColorStop(0.45, '#facc15'); pod.addColorStop(1, '#7e22ce')
  g.fillStyle = pod
  g.beginPath(); g.ellipse(0, -R * 0.3, R * 0.75 * s, R * 1.0 * s, 0, 0, TAU); g.fill()
  g.strokeStyle = '#3b0764'; g.lineWidth = 2.5; g.stroke()
  g.strokeStyle = 'rgba(59,7,100,0.55)'; g.lineWidth = 1.5
  for (const k of [-0.45, 0, 0.45]) { g.beginPath(); g.ellipse(0, -R * 0.3, R * 0.75 * s * Math.abs(k || 0.05), R * 1.0 * s, 0, 0, TAU); g.stroke() }
  // el ojo dormido (se abre cuando te acercas)
  const open = near ? 0.6 + 0.4 * p : 0.12
  g.fillStyle = '#1e0b22'
  g.beginPath(); g.ellipse(0, -R * 0.4, 10, 10 * open + 1, 0, 0, TAU); g.fill()
  g.fillStyle = near ? '#ecfccb' : '#a3e635'
  g.beginPath(); g.ellipse(0, -R * 0.4, 4, 4.5 * open + 0.5, 0, 0, TAU); g.fill()
  // esporas que suben
  for (let k = 0; k < 8; k++) {
    const f = (t * 0.35 + k / 8) % 1
    g.fillStyle = `rgba(217,249,157,${1 - f})`
    g.beginPath(); g.arc(Math.sin(k * 2.3 + f * 4) * R * 0.8, -R * 0.8 - f * 110, 2.5, 0, TAU); g.fill()
  }
  g.strokeStyle = near ? `rgba(236,252,203,${0.6 + p * 0.4})` : `rgba(163,230,53,${0.35 + p * 0.3})`
  g.lineWidth = 4; g.setLineDash([14, 10]); g.lineDashOffset = -t * 40
  g.beginPath(); g.arc(0, 0, LAVA_TALK - 10, 0, TAU); g.stroke()
  g.setLineDash([])
  g.restore()
}

export function drawRockFall(g, x, y, k, t, ice = false) {
  const e = k * k
  if (ice === 'fungi') {
    // la vaina baja flotando como una semilla, soltando esporas
    const fx = x + (1 - e) * 300, fy = y - (1 - e) * 760 + Math.sin(t * 5) * 8 * (1 - e)
    g.save()
    g.fillStyle = `rgba(10,4,14,${0.1 + 0.3 * e})`
    g.beginPath(); g.ellipse(x, y + 6, LAVA_R * (0.4 + e), LAVA_R * (0.3 + e * 0.7), 0, 0, TAU); g.fill()
    g.strokeStyle = `rgba(163,230,53,${0.4 + 0.4 * Math.sin(t * 14)})`; g.lineWidth = 3
    g.beginPath(); g.arc(x, y, LAVA_R * 2.2 * (1.2 - e * 0.4), 0, TAU); g.stroke()
    for (let i = 10; i >= 1; i--) {
      const q = Math.max(0, e - i * 0.03)
      g.fillStyle = `rgba(217,249,157,${0.45 - i * 0.04})`
      g.beginPath(); g.arc(x + (1 - q) * 300 + Math.sin(i * 1.7) * 14, y - (1 - q) * 760, LAVA_R * (0.5 - i * 0.03), 0, TAU); g.fill()
    }
    const halo = g.createRadialGradient(fx, fy, 4, fx, fy, LAVA_R * 1.3)
    halo.addColorStop(0, '#fef9c3'); halo.addColorStop(0.5, '#facc15'); halo.addColorStop(1, 'rgba(126,34,206,0)')
    g.fillStyle = halo; g.beginPath(); g.arc(fx, fy, LAVA_R * 1.3, 0, TAU); g.fill()
    g.fillStyle = '#a16207'; g.beginPath(); g.ellipse(fx, fy, LAVA_R * 0.45, LAVA_R * 0.65, 0.3, 0, TAU); g.fill()
    g.restore()
    return
  }
  if (ice) {
    // cometa de hielo: estela blanca y azul, sin fuego
    const fx = x + (1 - e) * 520, fy = y - (1 - e) * 760
    g.save()
    g.fillStyle = `rgba(15,40,70,${0.1 + 0.3 * e})`
    g.beginPath(); g.ellipse(x, y + 6, LAVA_R * (0.4 + e), LAVA_R * (0.3 + e * 0.7), 0, 0, TAU); g.fill()
    g.strokeStyle = `rgba(125,211,252,${0.4 + 0.4 * Math.sin(t * 14)})`; g.lineWidth = 3
    g.beginPath(); g.arc(x, y, LAVA_R * 2.2 * (1.2 - e * 0.4), 0, TAU); g.stroke()
    for (let i = 10; i >= 0; i--) {
      const q = Math.max(0, e - i * 0.03)
      g.fillStyle = `rgba(${i < 4 ? '255,255,255' : '125,211,252'},${0.5 - i * 0.04})`
      g.beginPath(); g.arc(x + (1 - q) * 520, y - (1 - q) * 760, LAVA_R * (0.8 - i * 0.06), 0, TAU); g.fill()
    }
    const halo = g.createRadialGradient(fx, fy, 4, fx, fy, LAVA_R * 1.4)
    halo.addColorStop(0, '#ffffff'); halo.addColorStop(0.45, '#7dd3fc'); halo.addColorStop(1, 'rgba(14,165,233,0)')
    g.fillStyle = halo; g.beginPath(); g.arc(fx, fy, LAVA_R * 1.4, 0, TAU); g.fill()
    g.save(); g.translate(fx, fy); g.rotate(t * 4)
    g.fillStyle = '#e0f2fe'; g.strokeStyle = '#0369a1'; g.lineWidth = 2
    g.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU, r = LAVA_R * (i % 2 ? 0.5 : 0.8); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r) } g.closePath(); g.fill(); g.stroke()
    g.restore()
    g.restore()
    return
  }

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
