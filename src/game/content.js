// Versión del contenido: al meter herramientas, armas y naves nuevas entre las que ya había, los
// niveles guardados (que son posiciones en las listas) se pasan a las posiciones nuevas por su id.
import { TOOLS } from './config'
import { WEAPONS } from './aliens'
import { VEHICLES } from './vehicles'

export const CONTENT_V = 2

// cómo eran las listas en la versión 1
const OLD_TOOLS = ['swab', 'cloth', 'sponge', 'brush', 'broom', 'mop', 'wide', 'machine', 'broom2', 'magic', 'cosmic', 'nebula', 'galactic', 'plasma', 'vortex', 'quantum', 'bigbang']
const OLD_GUNS = ['none', 'pistol', 'rifle', 'triple', 'ray', 'nova', 'storm', 'quasar', 'pulsar', 'nebulon', 'supernova']
const OLD_VEH = ['foot', 'scooter', 'bike', 'moto', 'quad', 'buggy', 'hover', 'jet', 'super', 'manta', 'comet', 'hive', 'leviathan', 'singularity']

const remap = (old, list, i) => {
  if (i == null) return i
  const id = old[Math.min(i, old.length - 1)]
  const k = list.findIndex((x) => x.id === id)
  return k < 0 ? i : k
}

// lv: los niveles TAL CUAL se guardaron (antes de mezclarlos con los de una partida nueva)
export function migrateContent(lv) {
  if (!lv || (lv.cv ?? 1) >= CONTENT_V) return lv
  lv.size = remap(OLD_TOOLS, TOOLS, lv.size)
  lv.gun = remap(OLD_GUNS, WEAPONS, lv.gun)
  lv.veh = remap(OLD_VEH, VEHICLES, lv.veh)
  lv.cv = CONTENT_V
  return lv
}
