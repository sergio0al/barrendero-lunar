// Partidas guardadas: 3 ranuras en localStorage (estado + polvo del mapa de cada una).
import { moon } from './game/moons'
import { zonesOf } from './game/map'
import { PARTS, partsOf } from './game/parts'
import { SECRET, SUPER, ownsVeh } from './game/vehicles'

export const SLOTS = [1, 2, 3]
export const saveKeyOf = (slot) => `barrendero_slot${slot}`
export const mapKeyOf = (slot) => `barrendero_slot${slot}_map`

// La partida de antes de las ranuras pasa a la ranura 1 (solo una vez)
export function migrateOldSave() {
  try {
    const old = localStorage.getItem('barrendero_v2')
    if (old && !localStorage.getItem(saveKeyOf(1))) {
      localStorage.setItem(saveKeyOf(1), old)
      const map = localStorage.getItem('barrendero_v4_map')
      if (map) localStorage.setItem(mapKeyOf(1), map)
    }
    localStorage.removeItem('barrendero_v2')
    localStorage.removeItem('barrendero_v4_map')
  } catch {
    /* sin acceso al almacenamiento: no pasa nada */
  }
}

// Resumen de una ranura para el menú (o null si está vacía)
export function slotInfo(slot) {
  try {
    const s = JSON.parse(localStorage.getItem(saveKeyOf(slot)))
    if (!s) return null
    return {
      coins: s.coins || 0,
      moonName: moon(s.moon || 0).name,
      done: (s.done || []).length,
      zones: zonesOf(s.mapSize),
      parts: partsOf(s, Math.min(4, s.moon || 0)),
      totalParts: PARTS.length,
      superShip: ownsVeh(s, Math.min(4, s.moon || 0) ? SECRET[Math.min(4, s.moon || 0)] : SUPER),
      robots: (s.bays || []).filter((b) => b.model >= 0).length,
      savedAt: s.savedAt || null,
      total: s.total || 0,
    }
  } catch {
    return null
  }
}

export function deleteSlot(slot) {
  localStorage.removeItem(saveKeyOf(slot))
  localStorage.removeItem(mapKeyOf(slot))
}
