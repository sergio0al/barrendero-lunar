// Lo que aparece en las tiendas de la base al llegar a cada luna (las cosas con moon = esa luna).
// En las lunas anteriores no se ven: son la sorpresa al pasar de luna.
import { TOOLS } from './config'
import { WEAPONS } from './aliens'
import { VEHICLES } from './vehicles'
import { ROBOTS } from './robots'

export function moonUnlocks(m) {
  const at = (list) => list.filter((x) => (x.moon ?? 0) === m && m > 0)
  return [
    ...at(TOOLS).map((x) => ({ kind: 'tool', name: x.name, room: 'Taller', roomId: 'tools', icon: '🧹', perk: x.perk })),
    ...at(WEAPONS).map((x) => ({ kind: 'weapon', name: x.name, room: 'Armería', roomId: 'weapons', icon: '🔫', perk: x.perk })),
    ...at(VEHICLES).map((x) => ({ kind: 'vehicle', name: x.name, room: 'Garaje', roomId: 'vehicles', icon: '🚀', perk: x.perk })),
    ...at(ROBOTS).map((x) => ({ kind: 'robot', name: x.name, room: 'Hangar de robots', roomId: 'robots', icon: '🤖', perk: x.perk })),


  ]
}
