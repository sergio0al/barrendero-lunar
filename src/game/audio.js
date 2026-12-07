// Sonido: música y efectos hechos con Web Audio (sin archivos: todo se sintetiza aquí).
// - La música es un secuenciador sencillo: acordes de fondo, bajo y un arpegio con eco. Cambia de
//   «ambiente» según dónde estés (menú, Luna, base, cueva, pelea, jefe) al empezar el siguiente compás.
// - Los efectos son sonidos cortos (osciladores y ruido filtrado); cada uno tiene un tiempo mínimo
//   entre dos seguidos para que no se amontonen.
// El navegador no deja sonar nada hasta que el jugador toca la página: se arranca en el primer clic/tecla.
import { onSettings, settings } from '../settings'

let ctx = null
let musicBus, sfxBus, delay, noiseBuf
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
  applyVolumes()
  startMusic()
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

// ---------------------------------------------------------------- efectos
const GAP = { shoot: 0.05, hit: 0.035, crit: 0.06, kill: 0.04, hurt: 0.18, coin: 0.07, sell: 0.11, mine: 0.12, pick: 0.08, buy: 0.15, zone: 0.6, boom: 0.08, whoosh: 0.3, roar: 1, full: 1.2, quest: 0.4, click: 0.04, step: 0 }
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
  hurt() { tone(170, 0.22, { type: 'sawtooth', v: 0.1, slide: 60 }); noise(0.16, { v: 0.12, f: 600, slide: 150 }) },
  coin() { const p = 1 + (Math.random() - 0.5) * 0.06; tone(1318 * p, 0.07, { type: 'square', v: 0.035 }); tone(1975 * p, 0.16, { type: 'square', v: 0.035, at: 0.06 }) },
  sell() { tone(1568 + Math.random() * 120, 0.06, { type: 'triangle', v: 0.05 }) },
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

export function setMood(m) { if (MOODS[m]) nextMood = m }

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
