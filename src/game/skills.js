// Árbol de habilidades del Laboratorio. Sustituye a la lista de mejoras: cada nodo es una mejora
// con niveles, y para comprarlo hay que tener antes (al menos a nivel 1) los nodos de los que cuelga.
// Los niveles se guardan en s.lv[id] (igual que las mejoras de antes: las partidas viejas conservan
// lo que tenían) y van en la ficha de cada jugador: online, cada uno tiene su propio árbol.
//
// Ramas: Limpieza (barrer más), Economía (cobrar más), Robots (automatizar), Combate y Exploración.
// Casi todo multiplica: el valor del polvo, la sinergia por sector limpio y el bonus por luna
// completada se multiplican entre sí, y eso es lo que hace la «bola de nieve».
import { UPGRADES, fmt, stats } from './config'
import { armOf, weapon } from './aliens'

export const lvOf = (p, id) => p?.lv?.[id] || 0
const up = (id) => UPGRADES.find((u) => u.id === id)
const pct = (x) => `${Math.round(x * 100)} %`
const fmtX = (x) => (x < 100 ? x.toFixed(2) : fmt(x))

export const BRANCHES = [
  { id: 'clean', name: 'Limpieza', color: '#38bdf8' },
  { id: 'eco', name: 'Economía', color: '#f59e0b' },
  { id: 'bots', name: 'Robots', color: '#2dd4bf' },
  { id: 'war', name: 'Combate', color: '#f87171' },
  { id: 'explore', name: 'Exploración', color: '#4ade80' },
]

// col, row = sitio en el dibujo del árbol (col 0..6, row 0..5) · req = nodos necesarios
// max = nivel máximo (sin max: infinito) · base, mult = precio del nivel l: base × mult^l
// world: solo tiene efecto en tu partida (los robots son de la partida del anfitrión)
export const SKILLS = [
  { id: 'core', name: 'Laboratorio', key: true, branch: 'core', col: 3, row: 0, req: [], max: 1, base: 25, mult: 1,
    desc: () => 'Pone en marcha la investigación: desbloquea las cinco ramas del árbol.' },

  // ---- Limpieza
  { id: 'power', name: 'Cerdas duras', branch: 'clean', col: 0, row: 1, req: ['core'], ...pick('power'),
    desc: (l) => `Limpias el ${pct(stats.power(l))} → ${pct(stats.power(l + 1))} del polvo en cada pasada.` },
  { id: 'reach', name: 'Cabezal ancho', branch: 'clean', col: 0, row: 2, req: ['power'], max: 5, base: 600, mult: 2.6,
    desc: (l) => `Herramienta un ${l * 8} % → ${(l + 1) * 8} % más grande.` },
  { id: 'stride', name: 'Paso ligero', branch: 'clean', col: 0, row: 3, req: ['reach'], max: 5, base: 3500, mult: 2.6,
    desc: (l) => `Te mueves un ${l * 6} % → ${(l + 1) * 6} % más rápido (a pie y en vehículo).` },
  { id: 'motor', name: 'Motor turbo', branch: 'clean', col: 1, row: 3, req: ['reach'], max: 5, base: 30000, mult: 2.8,
    desc: (l) => `El cepillo de tu vehículo es un ${l * 12} % → ${(l + 1) * 12} % más ancho.` },
  { id: 'aura', name: 'Aura limpiadora', key: true, branch: 'clean', col: 0, row: 4, req: ['stride', 'motor'], max: 5, base: 500000, mult: 3.4,
    desc: (l) => `Al moverte limpias también un círculo a tu alrededor: radio ${l * 12} → ${(l + 1) * 12} px.` },

  // ---- Economía
  { id: 'cap', name: 'Bidón más grande', branch: 'eco', col: 2, row: 1, req: ['core'], ...pick('cap'),
    desc: (l) => `Capacidad ${fmt(stats.capacity(l))} → ${fmt(stats.capacity(l + 1))} kg.` + ((l + 1) % 10 === 0 ? ' ¡HITO: dobla la capacidad!' : '') },
  { id: 'value', name: 'Polvo valioso', key: true, branch: 'eco', col: 3, row: 1, req: ['core'], ...pick('value'),
    desc: (l) => `El polvo vale ×${fmtX(stats.value(l))} → ×${fmtX(stats.value(l + 1))}.` + ((l + 1) % 10 === 0 ? ' ¡HITO: este nivel TRIPLICA el valor!' : ` Hito ×3 dentro de ${10 - ((l + 1) % 10)} niveles.`) },
  { id: 'drain', name: 'Vaciado rápido', branch: 'eco', col: 2, row: 2, req: ['cap'], ...pick('drain'),
    desc: (l) => `La Tolva vacía ${fmt(stats.drain(l))} → ${fmt(stats.drain(l + 1))} kg/s.` },
  { id: 'beacon', name: 'Balizas de venta', key: true, branch: 'eco', col: 2, row: 3, req: ['drain'], max: 1, base: 60000, mult: 1,
    desc: () => 'Enciende una baliza en cada zona grande de la Luna: quédate encima para vender ahí mismo (al 80 % del precio).' },
  { id: 'geo', name: 'Geólogo', branch: 'eco', col: 3, row: 2, req: ['value'], max: 5, base: 1500, mult: 2.4,
    desc: (l) => `Minerales y cristales dan un ${l * 25} % → ${(l + 1) * 25} % más.` },
  { id: 'synergy', name: 'Sinergia de sectores', branch: 'eco', col: 3, row: 3, req: ['geo'], max: 5, base: 15000, mult: 3.2,
    desc: (l) => `+${(l * 0.3).toFixed(1)} % → +${((l + 1) * 0.3).toFixed(1)} % de valor por cada mini-zona limpia de esta luna.` },
  { id: 'prestige', name: 'Memoria lunar', key: true, branch: 'eco', col: 3, row: 4, req: ['synergy'], max: 5, base: 400000, mult: 4.2,
    desc: (l) => `+${l * 25} % → +${(l + 1) * 25} % de valor por cada luna que hayas completado.` },

  // ---- Robots (los robots son de la partida: online solo cuentan los del anfitrión)
  { id: 'auto', name: 'Recogida de robots', branch: 'bots', col: 4, row: 1, req: ['core'], world: true, ...pick('auto'),
    desc: (l) => (l === 0 ? `Cobra solo lo que llevan tus robots cada ${stats.autoEvery(1)} s.` : `Cobra a tus robots cada ${stats.autoEvery(l).toFixed(1)} s → ${stats.autoEvery(l + 1).toFixed(1)} s.`) },
  { id: 'botspeed', name: 'Servomotores', branch: 'bots', col: 4, row: 2, req: ['auto'], world: true, max: 5, base: 4000, mult: 2.6,
    desc: (l) => `Tus robots van un ${l * 12} % → ${(l + 1) * 12} % más rápido.` },
  { id: 'bottank', name: 'Depósitos XL', branch: 'bots', col: 5, row: 2, req: ['auto'], world: true, max: 5, base: 5000, mult: 2.6,
    desc: (l) => `El depósito de tus robots es un ${l * 30} % → ${(l + 1) * 30} % más grande.` },
  { id: 'botpow', name: 'Cepillos industriales', key: true, branch: 'bots', col: 4, row: 3, req: ['botspeed', 'bottank'], world: true, max: 5, base: 50000, mult: 3,
    desc: (l) => `Tus robots limpian un ${l * 10} % → ${(l + 1) * 10} % más ancho y más fuerte.` },

  // ---- Combate
  { id: 'dmg', name: 'Munición mejorada', branch: 'war', col: 6, row: 1, req: ['core'], base: 400, mult: 1.8,
    desc: (l) => `Tus balas hacen un ${l * 12} % → ${(l + 1) * 12} % más de daño.` },
  { id: 'rate', name: 'Gatillo rápido', branch: 'war', col: 6, row: 2, req: ['dmg'], max: 8, base: 900, mult: 2.1,
    desc: (l) => `Disparas un ${l * 8} % → ${(l + 1) * 8} % más deprisa.` },
  { id: 'crit', name: 'Puntería', branch: 'war', col: 5, row: 3, req: ['rate'], max: 5, base: 3000, mult: 2.4,
    desc: (l) => `Probabilidad de crítico ${15 + l * 3} % → ${15 + (l + 1) * 3} %.` },
  { id: 'armor', name: 'Blindaje', branch: 'war', col: 6, row: 3, req: ['rate'], max: 10, base: 1800, mult: 2.3,
    desc: (l) => `Vida máxima ${100 + l * 20} → ${100 + (l + 1) * 20}.` },
  { id: 'regen', name: 'Nanobots médicos', key: true, branch: 'war', col: 6, row: 4, req: ['armor'], max: 4, base: 9000, mult: 2.7,
    desc: (l) => `Te curas un ${l * 50} % → ${(l + 1) * 50} % más deprisa.` },

  // ---- Exploración
  { id: 'stamina', name: 'Pulmones de acero', branch: 'explore', col: 1, row: 1, req: ['core'], max: 4, base: 500, mult: 2.4,
    desc: (l) => `Estamina máxima ${100 + l * 25} → ${100 + (l + 1) * 25}.` },
  { id: 'loot', name: 'Cazatesoros', branch: 'explore', col: 1, row: 2, req: ['stamina'], max: 5, base: 2500, mult: 2.5,
    desc: (l) => `Cofres, taquillas y regalos dan un ${l * 30} % → ${(l + 1) * 30} % más.` },
  { id: 'lucky', name: 'Suerte lunar', key: true, branch: 'explore', col: 2, row: 4, req: ['loot'], max: 4, base: 12000, mult: 2.7,
    desc: (l) => `Los regalos salen un ${l * 20} % → ${(l + 1) * 20} % más a menudo.` },
]

function pick(id) {
  const u = up(id)
  return { base: u.base, mult: u.mult, max: u.max }
}

export const skillById = (id) => SKILLS.find((k) => k.id === id)
export const skillCost = (k, l) => Math.floor(k.base * k.mult ** l)
export const maxed = (k, l) => k.max !== undefined && l >= k.max
export const reqMet = (p, k) => k.req.every((r) => lvOf(p, r) > 0)

// Las partidas de antes del árbol: si ya habían comprado alguna mejora, el Laboratorio está activado
export function migrateSkills(lv) {
  if (!lv.core && ['power', 'cap', 'value', 'drain', 'auto'].some((id) => (lv[id] || 0) > 0)) lv.core = 1
  return lv
}

// ---------------------------------------------------------------- efectos
export const fx = {
  reach: (p) => 1 + 0.08 * lvOf(p, 'reach'),
  stride: (p) => 1 + 0.06 * lvOf(p, 'stride'),
  motor: (p) => 1 + 0.12 * lvOf(p, 'motor'),
  aura: (p) => 12 * lvOf(p, 'aura'),
  geo: (p) => 1 + 0.25 * lvOf(p, 'geo'),
  synergy: (p, zones) => 1 + 0.003 * lvOf(p, 'synergy') * zones,
  prestige: (p, moons) => 1 + 0.25 * lvOf(p, 'prestige') * moons,
  botspeed: (p) => 1 + 0.12 * lvOf(p, 'botspeed'),
  bottank: (p) => 1 + 0.3 * lvOf(p, 'bottank'),
  botpow: (p) => 1 + 0.1 * lvOf(p, 'botpow'),
  dmg: (p) => 1 + 0.12 * lvOf(p, 'dmg'),
  rate: (p) => 1 + 0.08 * lvOf(p, 'rate'),
  crit: (p) => 0.15 + 0.03 * lvOf(p, 'crit'),
  maxHp: (p) => 100 + 20 * lvOf(p, 'armor'),
  regen: (p) => 1 + 0.5 * lvOf(p, 'regen'),
  maxStamina: (p) => 100 + 25 * lvOf(p, 'stamina'),
  loot: (p) => 1 + 0.3 * lvOf(p, 'loot'),
  lucky: (p) => 1 + 0.2 * lvOf(p, 'lucky'),
}

// El arma de un jugador con sus mejoras de combate
export function gunOf(p) {
  const w = weapon(armOf(p))
  return { ...w, dmg: w.dmg * fx.dmg(p), rate: w.rate * fx.rate(p) }
}

// Compra un nivel del nodo id. Devuelve '' si se ha comprado, o null si no se puede
export function buySkill(p, id) {
  const k = skillById(id)
  if (!k) return null
  const l = lvOf(p, id)
  const c = skillCost(k, l)
  if (maxed(k, l) || !reqMet(p, k) || p.coins < c) return null
  p.coins -= c
  p.lv[id] = l + 1
  // hitos de «Polvo valioso»: cada 10 niveles el polvo vale el doble
  if (id === 'value' && (l + 1) % 10 === 0) return `¡Hito! Polvo valioso nivel ${l + 1}: el polvo vale el doble`
  return ''
}
