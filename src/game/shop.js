// Compras de las tiendas de la base. Cambian `s` (la partida, o la ficha de un invitado online)
// y devuelven el aviso que hay que enseñar ('' si no hay), o null si no se puede comprar.
import { TOOLS, UPGRADES, cost, moonOk } from './config'
import { buySkill } from './skills'
import { buyRefine } from './structures'
import { SECRET, SUPER, VEHICLES, nextVehicle, ownsVeh } from './vehicles'
import { ROBOTS, robotCost } from './robots'
import { PARTS, partsOf } from './parts'
import { ROOM_COST, setUnlocked } from './interior'
import { WEAPONS } from './aliens'
import { SUITS } from './suits'

// moon = luna de la partida: las herramientas, armas y robots más altos piden haber llegado a ella
export function buyUpgrade(s, id, moon = s.moon ?? 0) {
  const u = UPGRADES.find((x) => x.id === id)
  if (!u) return null
  if (id === 'size' && !moonOk(TOOLS[(s.lv.size || 0) + 1], moon)) return null
  const c = cost(u, s.lv[id])
  if (s.coins < c || (u.max !== undefined && s.lv[id] >= u.max)) return null
  s.coins -= c
  s.lv[id]++
  return ''
}

export function buyVehicle(s, _id, moon = s.moon ?? 0) {
  const next = nextVehicle(s.lv.veh || 0)
  const v = VEHICLES[next]
  if (!v || s.coins < v.cost || !moonOk(v, moon)) return null
  s.coins -= v.cost
  s.lv.veh = next
  s.lv.ride = next // te subes al nuevo (en el garaje puedes volver a cualquiera de los tuyos)
  return `¡Ahora vas en ${v.name}!`
}

export function buyWeapon(s, _id, moon = s.moon ?? 0) {
  const next = (s.lv.gun || 0) + 1
  if (next >= WEAPONS.length || s.coins < WEAPONS[next].cost || !moonOk(WEAPONS[next], moon)) return null
  s.coins -= WEAPONS[next].cost
  s.lv.gun = next
  s.lv.arm = next // te la pones (en la Armería puedes volver a cualquiera de las tuyas)
  return `¡Equipada: ${WEAPONS[next].name}!`
}

// Vestuario: comprar un traje te lo pone; los comprados se cambian gratis
export function buySuit(s, id) {
  const suit = SUITS.find((x) => x.id === id)
  s.suits ??= ['white']
  if (!suit || s.suits.includes(id) || s.coins < suit.cost) return null
  s.coins -= suit.cost
  s.suits.push(id)
  s.suit = id
  return `¡Estrenas el traje ${suit.name}!`
}
export function wearSuit(s, id) {
  if (!(s.suits ?? ['white']).includes(id)) return null
  s.suit = id
  return ''
}

// Hangar: aporta todo lo que puedas al siguiente robot de la bahía i.
// world = la partida (los robots son de ella); p = quien paga (tú, o un invitado online con su ficha)
export function payBay(world, i, p = world) {
  const bay = world.bays[i]
  const next = bay ? bay.model + 1 : ROBOTS.length
  if (next >= ROBOTS.length || !moonOk(ROBOTS[next], world.moon)) return null
  const price = robotCost(i, next)
  const amount = Math.min(Math.floor(p.coins), price - bay.paid)
  if (amount <= 0) return null
  p.coins -= amount
  bay.paid += amount
  if (bay.paid < price) return ''
  bay.model = next
  bay.paid = 0
  return `Bahía ${i + 1}: ¡${ROBOTS[next].name}!`
}

// Supernave: con las piezas de la nave (las de la partida) se construye y pasa a ser tu vehículo
// Hangar secreto: la nave secreta de la luna m, con las 4 piezas de sus jefes (m = 0: la Supernave)
export function buildShip(p, m = 0) {
  const i = m ? SECRET[m] : SUPER
  const v = VEHICLES[i]
  if (!v || ownsVeh(p, i) || partsOf(p, m) < PARTS.length) return null
  if (m) p.ships = [...(p.ships || []), v.id]
  else { p.superShip = true; p.lv.veh = Math.max(p.lv.veh || 0, SUPER) } // si ya llevas una nave de luna, te la quedas
  p.lv.ride = i
  return `¡${v.name} construida! Ya vas en ella`
}

// Garaje: subirte a uno de tus vehículos (i = índice en VEHICLES)
export function rideVehicle(p, i) {
  i = +i
  if (!ownsVeh(p, i)) return null
  p.lv.ride = i
  return `Vas en ${VEHICLES[i].name}`
}

// Armería: ponerte una de tus armas (i = índice en WEAPONS)
export function equipWeapon(p, i) {
  i = +i
  if (!(i >= 1 && i <= (p.lv.gun || 0))) return null
  p.lv.arm = i
  return `Equipada: ${WEAPONS[i].name}`
}

// Abrir una sala cerrada de la base (queda abierta en la partida para todos)
export function buyRoom(world, id, p = world) {
  const c = ROOM_COST[id]
  if (c == null || world.rooms.includes(id) || p.coins < c) return null
  p.coins -= c
  world.rooms.push(id)
  setUnlocked(world.rooms)
  return ''
}

// Lo que un invitado online puede comprar en la base (con su dinero)
export const GUEST_BUYS = { upgrade: buyUpgrade, vehicle: buyVehicle, weapon: buyWeapon, ride: rideVehicle, arm: equipWeapon, suit: buySuit, wear: wearSuit, skill: buySkill, refine: buyRefine }
