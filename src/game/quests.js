// Misiones de la tripulación: de vez en cuando a un astronauta de la base le sale un «!».
// Hablas con él (E), te pide algo y, cuando lo cumples, le sale un «?»: vuelve a hablarle para cobrar.
// s.questOffer = misión que ofrece (aún no aceptada) · s.quest = misión aceptada
import { goal } from './config'
import { L } from '../i18n'

const st = (k) => (s) => s.stats?.[k] || 0

// value(s) = contador que tiene que subir · amount(s, e) = cuánto se pide
export const QUESTS = {
  sweep: {
    value: (s) => s.total,
    amount: (s, e) => Math.max(20, Math.round((e.capacity(s) * (1.5 + Math.random())) / 10) * 10),
    get unit() { return 'kg' },
    short: (n) => L(`Barre ${n} kg de polvo`, `Sweep ${n} kg of dust`, `Fege ${n} kg Staub`),
    ask: (n) => L(`¡Hola! Necesito polvo lunar para unos experimentos. ¿Puedes barrer ${n} kg por ahí fuera?`,
      `Hi! I need moon dust for some experiments. Can you sweep ${n} kg out there?`,
      `Hallo! Ich brauche Mondstaub für ein paar Experimente. Kannst du da draußen ${n} kg fegen?`),
    k: 1,
  },
  sell: {
    value: st('sold'),
    amount: (s, e) => Math.max(20, Math.round((e.capacity(s) * (2 + Math.random())) / 10) * 10),
    get unit() { return 'kg' },
    short: (n) => L(`Descarga ${n} kg en la Tolva`, `Unload ${n} kg at the Hopper`, `Lade ${n} kg im Trichter ab`),
    ask: (n) => L(`La Tolva está medio vacía y tenemos que cumplir la cuota de la estación. ¿Descargas ${n} kg de polvo?`,
      `The Hopper is half empty and we have to meet the station quota. Can you unload ${n} kg of dust?`,
      `Der Trichter ist halb leer und wir müssen die Stationsquote erfüllen. Lädst du ${n} kg Staub ab?`),
    k: 1.2,
  },
  kills: {
    value: st('kills'),
    amount: () => 5 + Math.floor(Math.random() * 6),
    get unit() { return L('enemigos', 'enemies', 'Gegner') },
    short: (n) => L(`Derrota ${n} enemigos`, `Defeat ${n} enemies`, `Besiege ${n} Gegner`),
    ask: (n) => L(`Esos bichos de ahí fuera no me dejan dormir. Derrota a ${n} y te lo agradeceré.`,
      `Those critters out there will not let me sleep. Defeat ${n} of them and I will be grateful.`,
      `Diese Viecher da draußen lassen mich nicht schlafen. Besiege ${n} davon und ich bin dir dankbar.`),
    need: (s) => (s.lv.gun || 0) > 0, // solo si tienes arma
    k: 1.5,
  },
  minerals: {
    value: st('minerals'),
    amount: () => 2 + Math.floor(Math.random() * 3),
    get unit() { return L('rocas', 'rocks', 'Felsen') },
    short: (n) => L(`Pica ${n} rocas con mineral`, `Mine ${n} ore rocks`, `Baue ${n} Erzfelsen ab`),
    ask: (n) => L(`Me faltan materiales para una pieza. Pica ${n} rocas de esas con vetas de colores, empujando contra ellas.`,
      `I am missing materials for a part. Mine ${n} of those rocks with coloured veins by pushing against them.`,
      `Mir fehlt Material für ein Teil. Baue ${n} dieser Felsen mit bunten Adern ab, indem du dagegen drückst.`),
    k: 1.4,
  },
  crystals: {
    value: st('crystals'),
    amount: () => 3 + Math.floor(Math.random() * 3),
    get unit() { return L('cristales', 'crystals', 'Kristalle') },
    short: (n) => L(`Recoge ${n} cristales lunares`, `Collect ${n} moon crystals`, `Sammle ${n} Mondkristalle`),
    ask: (n) => L(`Colecciono cristales lunares: brillan en el suelo de la Luna. ¿Me traes ${n}?`,
      `I collect moon crystals: they shine on the Moon's surface. Will you bring me ${n}?`,
      `Ich sammle Mondkristalle: sie leuchten auf dem Mondboden. Bringst du mir ${n}?`),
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
