// Sonido: música y efectos hechos con Web Audio (sin archivos: todo se sintetiza aquí).
// - La música es un secuenciador sencillo: acordes de fondo, bajo y un arpegio con eco. Cambia de
//   «ambiente» según dónde estés (menú, Luna, base, cueva, pelea, jefe) al empezar el siguiente compás.
// - Los efectos son sonidos cortos (osciladores y ruido filtrado); cada uno tiene un tiempo mínimo
//   entre dos seguidos para que no se amontonen.
// El navegador no deja sonar nada hasta que el jugador toca la página: se arranca en el primer clic/tecla.
import { onSettings, settings } from '../settings'

let ctx = null
let musicBus, sfxBus, delay, noiseBuf
let ambMood = null
let engine = null // motor del vehículo (se crea al subirte por primera vez)
let caveAir, baseHum // fondos que suenan sin parar según dónde estás (volumen 0 si no toca)
const last = new Map() // efecto → cuándo sonó por última vez

const vol = (v) => (Math.max(0, Math.min(100, v)) / 100) ** 2
function applyVolumes(st = settings()) {
  if (!ctx) return
  musicBus.gain.setTargetAtTime(vol(st.music) * 0.55, ctx.currentTime, 0.05)
  sfxBus.gain.setTargetAtTime(vol(st.sfx) * 0.9, ctx.currentTime, 0.05)
}
onSettings(applyVolumes)

export function unlock() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return }
  const AC = window.AudioContext || window.webkitAudioContext
  if (!AC) return
  ctx = new AC()
  const comp = ctx.createDynamicsCompressor()
  comp.threshold.value = -16; comp.ratio.value = 4
  comp.connect(ctx.destination)
  musicBus = ctx.createGain(); musicBus.connect(comp)
  sfxBus = ctx.createGain(); sfxBus.connect(comp)
  // eco para el arpegio (le da aire de espacio)
  delay = ctx.createDelay(1)
  delay.delayTime.value = 0.36
  const fb = ctx.createGain(); fb.gain.value = 0.38
  const wet = ctx.createGain(); wet.gain.value = 0.5
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400
  delay.connect(lp); lp.connect(fb); fb.connect(delay); lp.connect(wet); wet.connect(musicBus)
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  // viento que silba por los túneles (ruido filtrado que sube y baja despacio)
  {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 380; bp.Q.value = 2.2
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 0.09; lg.gain.value = 160
    lfo.connect(lg); lg.connect(bp.frequency); lfo.start()
    caveAir = ctx.createGain(); caveAir.gain.value = 0
    src.connect(bp); bp.connect(caveAir); caveAir.connect(musicBus); src.start()
  }
  // zumbido de las máquinas de la base (grave y suave)
  {
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.frequency.value = 55; o2.frequency.value = 110.6
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 240
    baseHum = ctx.createGain(); baseHum.gain.value = 0
    o1.connect(lp); o2.connect(lp); lp.connect(baseHum); baseHum.connect(musicBus); o1.start(); o2.start()
  }
  applyVolumes()
  ambience(ambMood)
  startMusic()
}

// Sube o baja los fondos según el ambiente
function ambience(m) {
  if (!ctx) return
  const t = ctx.currentTime
  caveAir.gain.setTargetAtTime(m === 'cave' ? 0.09 : 0, t, 0.8)
  baseHum.gain.setTargetAtTime(m === 'base' ? 0.05 : 0, t, 0.8)
}
if (typeof window !== 'undefined') for (const ev of ['pointerdown', 'keydown', 'touchstart']) window.addEventListener(ev, unlock, { passive: true })

// ---------------------------------------------------------------- piezas para hacer sonidos
// Un tono con envolvente (ataque rápido, caída exponencial); slide = frecuencia a la que se desliza
function tone(f, dur, { type = 'sine', v = 0.2, slide = null, at = 0, attack = 0.005, out = sfxBus, detune = 0 } = {}) {
  const t0 = ctx.currentTime + at
  const o = ctx.createOscillator(), g = ctx.createGain()
  o.type = type; o.frequency.setValueAtTime(f, t0); o.detune.value = detune
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(v, t0 + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  o.connect(g); g.connect(out)
  o.start(t0); o.stop(t0 + dur + 0.05)
}
// Ruido filtrado (golpes, explosiones, barridos)
function noise(dur, { v = 0.2, f = 1200, type = 'lowpass', slide = null, at = 0, q = 0.8, attack = 0.004 } = {}) {
  const t0 = ctx.currentTime + at
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noiseBuf; s.loop = true
  fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q
  if (slide) fl.frequency.exponentialRampToValueAtTime(Math.max(30, slide), t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(v, t0 + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  s.connect(fl); fl.connect(g); g.connect(sfxBus)
  s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05)
}

// Moneda con racha: seguidas (menos de medio segundo entre una y otra) suben un semitono cada una,
// hasta una octava; al parar vuelve a empezar. Da ese gustito de «caja registradora»
let streak = 0, lastCoin = 0
function coinTone(v) {
  const now = ctx.currentTime
  streak = now - lastCoin < 0.5 ? Math.min(12, streak + 1) : 0
  lastCoin = now
  const p = 2 ** (streak / 12) * (1 + (Math.random() - 0.5) * 0.01)
  tone(1568 * p, 0.06, { type: 'square', v: 0.03 * v })
  tone(2093 * p, 0.22, { type: 'square', v: 0.028 * v, at: 0.055 })
  tone(2093 * p, 0.3, { type: 'sine', v: 0.06 * v, at: 0.055 })
  tone(4186 * p, 0.12, { type: 'sine', v: 0.015 * v, at: 0.06 })
}

// ---------------------------------------------------------------- efectos
const GAP = { freeze: 1, tick: 0.018,
 wheelWin: 0.5, jackpot: 1, wheelLose: 0.5, bite: 0.12,
 charge: 0.4, spit: 0.15, bossShot: 0.07, ring: 0.3, warn: 0.25, laser: 0.5, growl: 2.5, pop: 0.08, talk: 0.5, accept: 0.3, questDone: 1, notify: 1, drip: 0, shoot: 0.05, hit: 0.035, crit: 0.06, kill: 0.04, hurt: 0.25, coin: 0.055, sell: 0.055, sweep: 0.16, dust: 0.06, dustQuarter: 0.5, die: 1.5, mine: 0.12, pick: 0.08, buy: 0.15, zone: 0.6, boom: 0.08, whoosh: 0.3, roar: 1, full: 1.2, quest: 0.4, click: 0.04, step: 0, bump: 0.35, combo: 0.08, plink: 0.045, streak: 0.4 }
const SFX = {
  // disparo: más grave y gordo cuanto mejor es el arma (k = nivel del arma)
  shoot(k = 1) {
    const f = 1100 - Math.min(9, k) * 70
    tone(f, 0.09, { type: 'square', v: 0.05, slide: f * 0.35 })
    if (k >= 4) tone(f * 0.5, 0.12, { type: 'sawtooth', v: 0.035, slide: f * 0.2 })
  },
  hit() { noise(0.05, { v: 0.12, f: 2600, type: 'bandpass', q: 1.5 }); tone(320, 0.05, { type: 'triangle', v: 0.06, slide: 180 }) },
  crit() { noise(0.09, { v: 0.16, f: 3800, type: 'bandpass', q: 2 }); tone(1400, 0.12, { type: 'square', v: 0.05, slide: 2200 }); tone(700, 0.15, { type: 'triangle', v: 0.08, slide: 1100 }) },
  kill() { tone(420, 0.16, { type: 'sine', v: 0.16, slide: 70 }); noise(0.12, { v: 0.1, f: 900, slide: 200 }) },
  // te pegan: golpe seco grave + crujido + quejido que baja (se tiene que notar)
  hurt() {
    tone(95, 0.18, { type: 'sine', v: 0.32, slide: 40 })
    noise(0.12, { v: 0.22, f: 1800, slide: 300, q: 1.2 })
    tone(260, 0.2, { type: 'sawtooth', v: 0.07, slide: 110, at: 0.02 })
    tone(268, 0.2, { type: 'square', v: 0.035, slide: 100, at: 0.02 })
  },
  // has caído: golpe, y tres notas que bajan
  die() {
    tone(70, 0.6, { type: 'sine', v: 0.35, slide: 30 }); noise(0.5, { v: 0.2, f: 900, slide: 80 })
    ;[392, 330, 262, 196].forEach((f, i) => { tone(f, 0.45, { type: 'triangle', v: 0.11, at: 0.15 + i * 0.2 }); tone(f / 2, 0.45, { type: 'sine', v: 0.08, at: 0.15 + i * 0.2 }) })
  },
  // moneda: «cling» brillante; si caen seguidas, cada una sube un poco de tono (racha)
  coin() { coinTone(0.9) },
  // ruleta: el «clac» de la lengüeta al pasar cada casilla (más agudo cuanto más deprisa gira)
  tick(speed = 1) {
    noise(0.025, { v: 0.09, f: 2600 + speed * 1400, type: 'bandpass', q: 3 })
    tone(1800 + speed * 600, 0.03, { type: 'square', v: 0.025 })
  },
  // ruleta: has ganado algo (arpegio que sube y monedas)
  wheelWin() {
    ;[523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, { type: 'triangle', v: 0.09, at: i * 0.08 }))
    for (let i = 0; i < 4; i++) setTimeout(() => ctx && coinTone(0.8), 320 + i * 90)
  },
  // ruleta: ¡premio gordo o la nave! fanfarria larga con acordes y lluvia de monedas
  jackpot() {
    const seq = [523, 659, 784, 1047, 784, 1047, 1319, 1568]
    seq.forEach((f, i) => { tone(f, 0.3, { type: 'square', v: 0.045, at: i * 0.1 }); tone(f / 2, 0.3, { type: 'triangle', v: 0.07, at: i * 0.1 }) })
    ;[1047, 1319, 1568, 2093].forEach((f) => tone(f, 1.6, { type: 'sine', v: 0.05, at: 0.85, attack: 0.04 }))
    noise(1.2, { v: 0.05, f: 6000, type: 'highpass', at: 0.85, attack: 0.05 })
    for (let i = 0; i < 12; i++) setTimeout(() => ctx && coinTone(0.9), 850 + i * 85)
  },
  // ruleta: no ha tocado nada (dos notas que bajan, suave)
  wheelLose() { tone(392, 0.2, { type: 'triangle', v: 0.08 }); tone(294, 0.35, { type: 'triangle', v: 0.08, at: 0.18, slide: 260 }) },
  // tolva: cada venta es una moneda (suena todo el rato mientras vendes) con un brillo extra
  sell() { coinTone(1); if (Math.random() < 0.35) tone(4186 * (1 + Math.random() * 0.05), 0.08, { type: 'sine', v: 0.02, at: 0.03 }) },
  // barrer: un roce de cepillo muy suave y apagado (sin notas), que casi solo se nota
  sweep() {
    noise(0.2, { v: 0.014, f: 1100 + Math.random() * 300, type: 'bandpass', q: 0.6, attack: 0.07 })
  },
  // recoger polvo: «plin» suave y redondo; con la racha (n) sube por una escala pentatónica,
  // así cada nota encaja con la anterior y apetece seguir barriendo
  dust(n = 1) {
    const PENTA = [0, 2, 4, 7, 9]
    const i = Math.min(24, (n - 1) % 25)
    const semi = PENTA[i % 5] + 12 * Math.floor(i / 5)
    const f = 523 * 2 ** (semi / 12)
    tone(f, 0.14, { type: 'sine', v: 0.045 })
    tone(f * 2, 0.08, { type: 'triangle', v: 0.012, at: 0.01 })
  },
  // cada cuarto del bidón: acorde brillante que sube (más grande al llenarlo)
  dustQuarter(q = 1) {
    const base = [523, 659, 784, 1047]
    base.forEach((f, i) => tone(f * (q >= 4 ? 1 : 2 ** ((q - 1) * 2 / 12)), 0.3, { type: 'triangle', v: 0.05, at: i * 0.045 }))
    tone(2093, 0.4, { type: 'sine', v: 0.025, at: 0.18 })
  },
  // bichos que te pegan: cada uno suena distinto
  bite(type) {
    if (type === 'runner' || type === 'scrapbot') { tone(900, 0.07, { type: 'square', v: 0.05, slide: 400 }); noise(0.06, { v: 0.1, f: 3000, type: 'bandpass', q: 3 }) }
    else if (type === 'brute' || type === 'ravager' || type === 'titan' || type === 'loader') { tone(120, 0.2, { type: 'square', v: 0.09, slide: 55 }); noise(0.15, { v: 0.2, f: 500, slide: 120 }) }
    else { tone(500, 0.1, { type: 'sawtooth', v: 0.05, slide: 250 }); noise(0.08, { v: 0.12, f: 1500 }) }
  },
  charge() { tone(90, 0.7, { type: 'sawtooth', v: 0.08, slide: 240, attack: 0.3 }); noise(0.7, { v: 0.08, f: 300, slide: 1800, type: 'bandpass', attack: 0.3 }) },
  spit() { noise(0.18, { v: 0.12, f: 900, slide: 2600, type: 'bandpass', q: 4 }); tone(260, 0.15, { type: 'sine', v: 0.06, slide: 520 }) },
  bossShot() { tone(300, 0.22, { type: 'sawtooth', v: 0.06, slide: 120 }); noise(0.15, { v: 0.08, f: 1200, slide: 400, type: 'bandpass', q: 2 }) },
  ring() { tone(160, 0.6, { type: 'sine', v: 0.16, slide: 40 }); noise(0.5, { v: 0.12, f: 200, slide: 1200, type: 'bandpass', q: 1 }) },
  warn() { tone(1046, 0.12, { type: 'square', v: 0.035 }); tone(784, 0.14, { type: 'square', v: 0.035, at: 0.13 }) },
  laser() { tone(220, 1.2, { type: 'sawtooth', v: 0.06, slide: 880, attack: 0.4 }); tone(223, 1.2, { type: 'sawtooth', v: 0.05, slide: 870, attack: 0.4 }) },
  growl() { tone(95, 0.6, { type: 'sawtooth', v: 0.05, slide: 70, attack: 0.1 }); noise(0.5, { v: 0.05, f: 350, type: 'bandpass', q: 2, attack: 0.1 }) },
  pop() { tone(380, 0.1, { type: 'sine', v: 0.08, slide: 90 }) },
  // te congelas: crujido de hielo agudo y un «clinc» cristalino que baja
  freeze() {
    noise(0.35, { v: 0.16, f: 5200, type: 'highpass', q: 0.8 })
    ;[2637, 2093, 1568].forEach((f, i) => tone(f, 0.22, { type: 'sine', v: 0.06, at: i * 0.07, slide: f * 0.8 }))
    tone(180, 0.3, { type: 'triangle', v: 0.12, slide: 90 })
  },
  // un astronauta que te habla: «bla-bla» de sílabas cortas
  talk() { const base = 260 + Math.random() * 120; for (let i = 0; i < 5; i++) tone(base * (1 + Math.random() * 0.5), 0.07, { type: 'square', v: 0.035, at: i * 0.075, slide: base * 0.9 }) },
  accept() { [659, 988].forEach((f, i) => tone(f, 0.14, { type: 'triangle', v: 0.09, at: i * 0.08 })) },
  questDone() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, { type: 'triangle', v: 0.08, at: i * 0.075 })); [1047, 1319, 1568].forEach((f) => tone(f, 1, { type: 'sine', v: 0.04, at: 0.55, attack: 0.03 })); SFX.coin() },
  notify() { tone(1175, 0.12, { type: 'sine', v: 0.07 }); tone(1568, 0.25, { type: 'sine', v: 0.07, at: 0.1 }) },
  // gota que cae en la cueva (con eco)
  drip() {
    const t0 = ctx.currentTime, f = 900 + Math.random() * 900
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(f, t0); o.frequency.exponentialRampToValueAtTime(f * 2.2, t0 + 0.06)
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.05, t0 + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.12)
    o.connect(g); g.connect(musicBus); g.connect(delay); o.start(t0); o.stop(t0 + 0.15)
  },
  mine() { noise(0.28, { v: 0.22, f: 900, slide: 160 }); tone(110, 0.25, { type: 'sine', v: 0.18, slide: 50 }); noise(0.06, { v: 0.1, f: 3000, type: 'highpass', at: 0.03 }) },
  pick() { [1568, 2093, 2637].forEach((f, i) => tone(f, 0.12, { type: 'sine', v: 0.06, at: i * 0.05 })) },
  buy() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.16, { type: 'triangle', v: 0.09, at: i * 0.055 })) },
  zone() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.3, { type: 'triangle', v: 0.08, at: i * 0.07 })); [523, 659, 784].forEach((f) => tone(f, 0.9, { type: 'sine', v: 0.05, at: 0.36, attack: 0.03 })) },
  boom(big = false) { noise(big ? 1.2 : 0.55, { v: big ? 0.4 : 0.26, f: big ? 1400 : 1100, slide: 60 }); tone(big ? 70 : 90, big ? 0.9 : 0.4, { type: 'sine', v: big ? 0.35 : 0.22, slide: 30 }) },
  whoosh() { noise(0.45, { v: 0.12, f: 300, type: 'bandpass', slide: 2400, q: 1.2, attack: 0.12 }) },
  roar() { tone(78, 1.1, { type: 'sawtooth', v: 0.16, slide: 52, attack: 0.08 }); tone(81, 1.1, { type: 'sawtooth', v: 0.12, slide: 49, attack: 0.1 }); noise(1, { v: 0.14, f: 500, slide: 120, attack: 0.1 }) },
  full() { tone(392, 0.12, { type: 'square', v: 0.05 }); tone(262, 0.2, { type: 'square', v: 0.05, at: 0.12 }) },
  quest() { tone(880, 0.1, { type: 'sine', v: 0.08 }); tone(1320, 0.22, { type: 'sine', v: 0.08, at: 0.09 }) },
  click() { tone(900, 0.03, { type: 'square', v: 0.03 }) },
  // combo de derribos: arpegio que sube un semitono por cada derribo encadenado
  combo(n = 2) {
    const up = 2 ** (Math.min(14, n - 2) / 12)
    ;[523, 659, 784].forEach((f, i) => tone(f * up, 0.14, { type: 'square', v: 0.04, at: i * 0.045 }))
    tone(1047 * up, 0.35, { type: 'triangle', v: 0.08, at: 0.13 })
    if (n >= 5) noise(0.3, { v: 0.05, f: 5000, type: 'highpass', at: 0.12 })
  },
  // moneda que entra en el contador de arriba: «tin» muy corto y agudo
  plink() { tone(2600 + Math.random() * 500, 0.05, { type: 'sine', v: 0.025 }) },
  // racha de barrido: cada 10 notas, dos notas brillantes
  streak(n = 10) { const up = 2 ** (Math.min(12, n / 10) / 12); tone(1319 * up, 0.12, { type: 'triangle', v: 0.06 }); tone(1760 * up, 0.25, { type: 'triangle', v: 0.06, at: 0.08 }) },
  // chocar con el vehículo contra una roca: golpe sordo y chasquido
  bump() { tone(70, 0.22, { type: 'sine', v: 0.3, slide: 38 }); noise(0.16, { v: 0.16, f: 700, slide: 160 }) },
}

// ---------------------------------------------------------------- motor del vehículo
// kind = 'wheel' (ruedas: motor grave que ruge) · 'fly' (naves: zumbido de turbina y aire) · null (apagado)
// f = velocidad (0 parado … 1 velocidad punta, algo más con turbo) · boost = corriendo o con turbo
function makeEngine() {
  const out = ctx.createGain(); out.gain.value = 0; out.connect(sfxBus)
  // ruedas: dos dientes de sierra un poco desafinados por un paso bajo (suena a motor)
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(); o1.type = o2.type = 'sawtooth'
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 300; lp.Q.value = 3
  const wg = ctx.createGain(); wg.gain.value = 0
  // traqueteo: un oscilador lento que hace vibrar el volumen
  const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = 18; lg.gain.value = 0.25
  lfo.connect(lg); lg.connect(wg.gain)
  o1.connect(lp); o2.connect(lp); lp.connect(wg); wg.connect(out)
  // naves: un silbido de turbina y ruido de aire
  const o3 = ctx.createOscillator(); o3.type = 'triangle'
  const fg = ctx.createGain(); fg.gain.value = 0
  const air = ctx.createBufferSource(); air.buffer = noiseBuf; air.loop = true
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 600; bp.Q.value = 0.9
  o3.connect(fg); air.connect(bp); bp.connect(fg); fg.connect(out)
  for (const n of [o1, o2, o3, lfo, air]) n.start()
  return { out, o1, o2, lp, wg, lfo, o3, bp, fg }
}
export function engineSound(kind, f = 0, boost = false) {
  if (!ctx || ctx.state !== 'running') return
  if (!kind && !engine) return
  if (!engine) engine = makeEngine()
  const t = ctx.currentTime, E = engine, s = Math.max(0, Math.min(1.5, f))
  const on = !!kind && settings().sfx
  E.out.gain.setTargetAtTime(on ? 0.05 + 0.07 * Math.min(1, s) + (boost ? 0.02 : 0) : 0, t, on ? 0.08 : 0.15)
  if (!on) return
  const wheel = kind === 'wheel'
  E.wg.gain.setTargetAtTime(wheel ? 0.6 : 0, t, 0.1)
  E.fg.gain.setTargetAtTime(wheel ? 0 : 0.5, t, 0.1)
  if (wheel) {
    const hz = 42 + 95 * s + (boost ? 18 : 0) // ralentí … a tope
    E.o1.frequency.setTargetAtTime(hz, t, 0.06); E.o2.frequency.setTargetAtTime(hz * 1.01 + 1.5, t, 0.06)
    E.lp.frequency.setTargetAtTime(220 + 900 * s, t, 0.08)
    E.lfo.frequency.setTargetAtTime(12 + 30 * s, t, 0.1)
  } else {
    E.o3.frequency.setTargetAtTime(180 + 520 * s + (boost ? 120 : 0), t, 0.08)
    E.bp.frequency.setTargetAtTime(400 + 1600 * s, t, 0.1)
  }
}

// Suena un efecto (si el audio ya está en marcha y no ha sonado hace nada)
export function sfx(name, arg) {
  if (!ctx || ctx.state !== 'running' || !settings().sfx) return
  const now = ctx.currentTime
  if (now - (last.get(name) ?? -9) < (GAP[name] ?? 0.05)) return
  last.set(name, now)
  try { SFX[name]?.(arg) } catch { /* un efecto que falla no para el juego */ }
}

// ---------------------------------------------------------------- música
const N = (n) => 440 * 2 ** ((n - 69) / 12) // nota MIDI → Hz
// Cada ambiente: tempo, acordes (notas MIDI; cada uno dura 1 compás de 16 pasos) y cuánto suena cada capa
const MOODS = {
  menu: { bpm: 72, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], pad: 1, bass: 0.5, arp: 0.7, arpEvery: 2, drums: 0 },
  moon: { bpm: 84, chords: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], pad: 1, bass: 1, arp: 1, arpEvery: 2, drums: 0 },
  base: { bpm: 76, chords: [[48, 52, 55, 59], [53, 57, 60, 64], [45, 48, 52, 55], [50, 53, 57, 60]], pad: 1.1, bass: 0.6, arp: 0.6, arpEvery: 4, drums: 0 },
  cave: { bpm: 66, chords: [[45, 48, 52], [50, 53, 57], [52, 55, 59], [45, 48, 52]], pad: 0.9, bass: 0.9, arp: 0.5, arpEvery: 4, drums: 0, low: true },
  fight: { bpm: 112, chords: [[57, 60, 64], [55, 59, 62], [53, 57, 60], [52, 56, 59]], pad: 0.7, bass: 1.3, arp: 1, arpEvery: 1, drums: 1 },
  boss: { bpm: 128, chords: [[45, 48, 52], [46, 50, 53], [45, 48, 52], [44, 47, 52]], pad: 0.8, bass: 1.5, arp: 1.1, arpEvery: 1, drums: 1.4, low: true },
}
let mood = 'menu', nextMood = 'menu'
let step = 0, bar = 0, nextT = 0

// m = música (menu, moon, base, cave, fight, boss) · place = dónde estás (cave, base, moon…): el fondo
// (viento de cueva, zumbido de la base) va con el sitio aunque la música sea la de pelea o la del jefe
export function setMood(m, place = m) {
  if (place !== ambMood) { ambMood = place; ambience(place) }
  if (MOODS[m]) nextMood = m
}

function startMusic() {
  nextT = ctx.currentTime + 0.1
  setInterval(schedule, 60)
}

function schedule() {
  if (!ctx || ctx.state !== 'running') return
  if (nextT < ctx.currentTime - 0.5) nextT = ctx.currentTime + 0.05 // la pestaña estuvo dormida
  while (nextT < ctx.currentTime + 0.25) {
    playStep(nextT)
    const M = MOODS[mood]
    nextT += 60 / M.bpm / 4
    step = (step + 1) % 16
    if (step === 0) { bar++; if (nextMood !== mood) { mood = nextMood; bar = 0 } }
  }
}

function playStep(t) {
  const M = MOODS[mood]
  if (ambMood === 'cave' && Math.random() < 0.035 && settings().sfx) SFX.drip()
  const chord = M.chords[bar % M.chords.length]
  const at = t - ctx.currentTime
  const beat = 60 / M.bpm
  // acordes de fondo: al empezar el compás, suaves y largos
  if (step === 0 && M.pad) for (const n of chord) for (const dt of [-7, 7]) tone(N(n), beat * 4.2, { type: 'triangle', v: 0.022 * M.pad, at, attack: beat * 0.9, out: musicBus, detune: dt })
  // bajo
  const bassOn = M.drums ? step % 2 === 0 : step === 0 || step === 8 || (step === 14 && bar % 2)
  if (M.bass && bassOn) tone(N(chord[0] - (M.low ? 24 : 12)), beat * (M.drums ? 0.45 : 1.6), { type: 'sine', v: 0.09 * M.bass, at, attack: 0.01, out: musicBus })
  // arpegio con eco
  if (M.arp && step % M.arpEvery === 0) {
    const seq = [0, 1, 2, 1, 2, 0, 2, 1]
    const i = seq[(step / M.arpEvery + bar) % seq.length]
    const n = chord[i % chord.length] + 12 + (step % 8 === 4 && !M.low ? 12 : 0)
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'triangle'; o.frequency.value = N(n)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.03 * M.arp, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + beat * 0.9)
    o.connect(g); g.connect(musicBus); g.connect(delay)
    o.start(t); o.stop(t + beat)
  }
  // batería (peleas): bombo en los tiempos, caja en 2 y 4, charles en las corcheas
  if (M.drums) {
    if (step % 4 === 0) {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12)
      g.gain.setValueAtTime(0.2 * M.drums, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18)
      o.connect(g); g.connect(musicBus); o.start(t); o.stop(t + 0.2)
    }
    if (step % 8 === 4) hat(t, 0.16, 0.06 * M.drums, 1800)
    if (step % 2 === 0) hat(t, 0.04, 0.025 * M.drums, 7000)
  }
}
function hat(t, dur, v, f) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
  s.buffer = noiseBuf; fl.type = f > 4000 ? 'highpass' : 'bandpass'; fl.frequency.value = f
  g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(fl); fl.connect(g); g.connect(musicBus)
  s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02)
}
