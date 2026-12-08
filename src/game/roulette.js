// Ruleta de la base (sala de la Tolva): una tirada cada 10 minutos de juego y otra cada vez que limpias
// una luna. El premio lo decide el motor (el anfitrión, si es online) y la ruleta de la pantalla
// gira hasta él; se cobra cuando termina de girar (spinWait).
import { L } from '../i18n'
import { VEHICLES } from './vehicles'

export const SPIN_EVERY = 600 // s de juego por tirada
export const SPIN_MAX = 10 // tiradas guardadas como mucho
export const SPIN_DUR = 5 // s que tarda en parar
export const LUCKY = VEHICLES.findIndex((v) => v.id === 'lucky')

// Casillas de la ruleta, en orden; w = probabilidad (%). La nave es el 1%
export const PRIZES = [
  { id: 'ship', w: 1, color: '#f0abfc', icon: '🚀' },
  { id: 's', w: 20, color: '#0ea5e9', icon: '💵', mul: 0.3 },
  { id: 'none', w: 7, color: '#334155', icon: '✖' },
  { id: 'm', w: 13, color: '#22c55e', icon: '💰', mul: 1 },
  { id: 'spin', w: 4, color: '#f59e0b', icon: '🔄' },
  { id: 's', w: 18, color: '#0284c7', icon: '💵', mul: 0.3 },

  { id: 'l', w: 10, color: '#a855f7', icon: '💎', mul: 4 },
  { id: 'none', w: 7, color: '#1e293b', icon: '✖' },
  { id: 'm', w: 12, color: '#16a34a', icon: '💰', mul: 1 },
  { id: 'spin', w: 4, color: '#d97706', icon: '🔄' },
  { id: 'jack', w: 4, color: '#ef4444', icon: '🎰', mul: 15 },
]
const TOTAL = PRIZES.reduce((a, p) => a + p.w, 0) // 100
// Ángulos (grados, 0 = arriba, sentido horario) donde empieza y acaba cada casilla: todas iguales
// (lo que cambia es la probabilidad, w, no el tamaño)
export const SLICES = PRIZES.map((_, i) => ({ a0: (i * 360) / PRIZES.length, a1: ((i + 1) * 360) / PRIZES.length }))
export const prizeName = (p, owned) =>
  p.id === 'ship' ? (owned ? L('¡Nave! (ya la tienes: premio gordo ×30)', 'Ship! (already yours: jackpot ×30)', 'Schiff! (hast du schon: Jackpot ×30)') : L('¡Nave de la Fortuna!', 'Fortune Ship!', 'Glücksschiff!'))
    : p.id === 'none' ? L('Nada… ¡otra vez será!', 'Nothing… better luck next time!', 'Nichts… nächstes Mal!')
      : p.id === 'spin' ? L('+1 tirada', '+1 spin', '+1 Dreh')
        : p.id === 'jack' ? L('¡PREMIO GORDO!', 'JACKPOT!', 'JACKPOT!')
          : p.id === 'l' ? L('Cofre de monedas', 'Coin chest', 'Münztruhe')
            : p.id === 'm' ? L('Bolsa de monedas', 'Coin bag', 'Münzbeutel')
              : L('Monedas', 'Coins', 'Münzen')

// Monedas de una casilla (crecen con la luna y con el precio del polvo, como el premio del jefe final)
export const prizeCoins = (eng, p, mul) => Math.round(1000 * eng.price(p) * (1 + (p.moon ?? eng.s.moon ?? 0)) * mul)

// Cada segundo de juego cuenta para la siguiente tirada (y se cobra el premio que está girando).
// Devuelve true si acaba de ganar una tirada (para el aviso)
export function tickSpins(eng, p, dt) {
  let got = false
  if (p.spins == null) p.spins = 0 // se empieza sin tiradas: la primera llega a los 10 minutos
  if (p.spins < SPIN_MAX) {
    p.spinT = (p.spinT ?? 0) + dt
    if (p.spinT >= SPIN_EVERY) { p.spinT -= SPIN_EVERY; p.spins++; got = true }
  } else p.spinT = 0
  if (p.spinWait) {
    p.spinWait.t -= dt
    if (p.spinWait.t <= 0) { const w = p.spinWait; p.spinWait = null; payPrize(eng, p, w) }
  }
  return got
}
export const addSpin = (p) => { p.spins = Math.min(SPIN_MAX, (p.spins ?? 0) + 1) }
// avisos (en español: cada uno los ve traducidos a su idioma con tr)
export const SPIN_NEW = '¡Tienes una tirada nueva en la ruleta de la base!'
export const SPIN_MOON = '¡Luna limpia! +1 tirada en la ruleta de la base'

// Gira: elige la casilla al azar (según su peso) y la deja para cobrarla al parar. Devuelve false si no hay tiradas
export function spin(eng, p) {
  if (!(p.spins > 0) || p.spinWait) return false
  p.spins--
  let r = Math.random() * TOTAL, k = 0
  while (r >= PRIZES[k].w) { r -= PRIZES[k].w; k++ }
  const pr = PRIZES[k]
  const owned = !!p.lucky
  const coins = pr.id === 'ship' ? (owned ? prizeCoins(eng, p, 30) : 0) : pr.mul ? prizeCoins(eng, p, pr.mul) : 0
  p.spinRes = { id: (p.spinRes?.id ?? 0) + 1, k, coins, owned }
  p.spinWait = { t: SPIN_DUR + 0.3, k, coins, owned }
  return true
}

function payPrize(eng, p, w) {
  const pr = PRIZES[w.k]
  if (pr.id === 'ship' && !w.owned) {
    p.lucky = true // la mejor nave del juego: te subes ya (rideIdx)
  }
  if (pr.id === 'spin') addSpin(p)
  if (w.coins) p.coins += w.coins
  ;(p.stats ||= {}).spins = (p.stats.spins || 0) + 1
}

// Texto de la ruleta al acercarte (en tu idioma; el tiempo, para la siguiente tirada si no te queda ninguna)
export function wheelPrompt(p) {
  const n = p.spins ?? 0
  if (n > 0) return { text: L(`Pulsa E: girar la ruleta (${n} ${n === 1 ? 'tirada' : 'tiradas'})`, `Press E: spin the roulette (${n} ${n === 1 ? 'spin' : 'spins'})`, `Drücke E: Glücksrad drehen (${n} ${n === 1 ? 'Dreh' : 'Drehs'})`), ok: true, wheel: true }
  const left = Math.max(0, Math.ceil(SPIN_EVERY - (p.spinT ?? 0)))
  const mm = Math.floor(left / 60), ss = String(left % 60).padStart(2, '0')
  return { text: L(`Pulsa E: ruleta (siguiente tirada en ${mm}:${ss})`, `Press E: roulette (next spin in ${mm}:${ss})`, `Drücke E: Glücksrad (nächster Dreh in ${mm}:${ss})`), ok: true, wheel: true }
}
