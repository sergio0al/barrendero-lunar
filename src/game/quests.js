// Misiones de la tripulación: de vez en cuando a un astronauta de la base le sale un «!».
// Hablas con él (E), te pide algo y, cuando lo cumples, le sale un «?»: vuelve a hablarle para cobrar.
// s.questOffer = misión que ofrece (aún no aceptada) · s.quest = misión aceptada
import { goal } from './config'

const st = (k) => (s) => s.stats?.[k] || 0

// value(s) = contador que tiene que subir · amount(s, e) = cuánto se pide
export const QUESTS = {
  sweep: {
    value: (s) => s.total,
    amount: (s, e) => Math.max(20, Math.round((e.capacity(s) * (1.5 + Math.random())) / 10) * 10),
    unit: 'kg',
    short: (n) => `Barre ${n} kg de polvo`,
    ask: (n) => `¡Hola! Necesito polvo lunar para unos experimentos. ¿Puedes barrer ${n} kg por ahí fuera?`,
    k: 1,
  },
  sell: {
    value: st('sold'),
    amount: (s, e) => Math.max(20, Math.round((e.capacity(s) * (2 + Math.random())) / 10) * 10),
    unit: 'kg',
    short: (n) => `Descarga ${n} kg en la Tolva`,
    ask: (n) => `La Tolva está medio vacía y tenemos que cumplir la cuota de la estación. ¿Descargas ${n} kg de polvo?`,
    k: 1.2,
  },
  kills: {
    value: st('kills'),
    amount: () => 5 + Math.floor(Math.random() * 6),
    unit: 'enemigos',
    short: (n) => `Derrota ${n} enemigos`,
    ask: (n) => `Esos bichos de ahí fuera no me dejan dormir. Derrota a ${n} y te lo agradeceré.`,
    need: (s) => (s.lv.gun || 0) > 0, // solo si tienes arma
    k: 1.5,
  },
  minerals: {
    value: st('minerals'),
    amount: () => 2 + Math.floor(Math.random() * 3),
    unit: 'rocas',
    short: (n) => `Pica ${n} rocas con mineral`,
    ask: (n) => `Me faltan materiales para una pieza. Pica ${n} rocas de esas con vetas de colores, empujando contra ellas.`,
    k: 1.4,
  },
  crystals: {
    value: st('crystals'),
    amount: () => 3 + Math.floor(Math.random() * 3),
    unit: 'cristales',
    short: (n) => `Recoge ${n} cristales lunares`,
    ask: (n) => `Colecciono cristales lunares: brillan en el suelo de la Luna. ¿Me traes ${n}?`,
    k: 1.3,
  },
}

export const QUEST_GAP = [60, 110] // segundos entre una misión y la siguiente
export const FIRST_QUEST = 30

// Nueva misión para el astronauta `npc`. s = la ficha del jugador (la tuya o la de un invitado online:
// sus mejoras, su bidón y su orden de trabajo)
export function makeQuest(s, e, npc) {
  const types = Object.keys(QUESTS).filter((k) => !QUESTS[k].need || QUESTS[k].need(s))
  const type = types[Math.floor(Math.random() * types.length)]
  const Q = QUESTS[type]
  const target = Q.amount(s, e)
  // recompensa: como mínimo lo que vale un bidón lleno (o la orden de trabajo ×2), y en las de kg, más de lo que se pide
  const bucket = e.capacity(s) * e.price(s)
  let reward = Math.max(goal(s.goal).reward * 2, bucket) * Q.k
  if (Q.unit === 'kg') reward = Math.max(reward, target * e.price(s) * 0.6 * Q.k)
  reward = Math.max(50, Math.round(reward / 5) * 5)
  return { npc, type, target, reward }
}

export const questProgress = (s, q) => Math.max(0, Math.min(q.target, QUESTS[q.type].value(s) - q.start))
export const questDone = (s, q) => !!q && questProgress(s, q) >= q.target
