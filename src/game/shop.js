// Compras de las tiendas de la base. Cambian `s` (la partida, o la ficha de un invitado online)
// y devuelven el aviso que hay que enseñar ('' si no hay), o null si no se puede comprar.
import { UPGRADES, cost } from './config'
import { BUYABLE } from './vehicles'
import { WEAPONS } from './aliens'

export function buyUpgrade(s, id) {
  const u = UPGRADES.find((x) => x.id === id)
  if (!u) return null
  const c = cost(u, s.lv[id])
  if (s.coins < c || (u.max !== undefined && s.lv[id] >= u.max)) return null
  s.coins -= c
  s.lv[id]++
  return ''
}

export function buyVehicle(s) {
  const next = (s.lv.veh || 0) + 1
  if (next >= BUYABLE.length || s.coins < BUYABLE[next].cost) return null
  s.coins -= BUYABLE[next].cost
  s.lv.veh = next
  return `¡Ahora vas en ${BUYABLE[next].name}!`
}

export function buyWeapon(s) {
  const next = (s.lv.gun || 0) + 1
  if (next >= WEAPONS.length || s.coins < WEAPONS[next].cost) return null
  s.coins -= WEAPONS[next].cost
  s.lv.gun = next
  return `¡Equipada: ${WEAPONS[next].name}!`
}

// Lo que un invitado online puede comprar en la puerta de la base
export const GUEST_BUYS = { upgrade: buyUpgrade, vehicle: buyVehicle, weapon: buyWeapon }
