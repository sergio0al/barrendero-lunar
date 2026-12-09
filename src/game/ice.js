// Luna Glacial (la segunda luna, índice 1): hielo que resbala, frío que te congela, nieve compacta
// que cuesta barrer y géiseres termales donde calentarte. Lo que la contrarresta se compra allí mismo:
// naves con clavos/motor caliente, herramientas y robots «de hielo» y armas de calor.
//
// Equilibrio: sin nada de hielo rindes ~30 % menos (resbalas, te congelas de vez en cuando y la
// nieve necesita más pasadas); con el Trineo polar ya casi no molesta y con la Aurora boreal es
// una ventaja. Nada de esto bloquea: solo hace que merezca la pena comprar lo nuevo.
import { TOOLS } from './config'
import { VEHICLES, rideIdx } from './vehicles'
import { ROBOTS } from './robots'
import { BASE, MAP_H, MAP_W, WORLD_H, WORLD_W, ZH, ZW, wrapD } from './map'
import { hitsBoulder } from './boulders'

export const ICE_MOON = 1
export const isIce = (moon) => moon === ICE_MOON

// ---------------------------------------------------------------- equipo
const veh = (p) => VEHICLES[rideIdx(p)] ?? VEHICLES[0]
const iceOf = (p) => (p?.lucky ? { grip: true, warm: true, melt: true, glide: 1.25 } : veh(p).ice ?? {})
export const hasGrip = (p) => !!iceOf(p).grip // no resbala
export const isWarm = (p) => !!iceOf(p).warm // no se congela
export const coldK = (p) => iceOf(p).cold ?? 1 // >1: te congelas antes (la Supernave estelar, que no es del hielo)
export const glide = (p) => iceOf(p).glide ?? 1 // más rápido sobre el hielo
export const iceTool = (p) => !!TOOLS[p?.lv?.size ?? 0]?.ice

// Nieve compacta: sin herramienta de hielo (ni nave que derrita) barres al 60 %
export const SNOW_K = 0.6
export const snowK = (moon, p) => (!isIce(moon) || iceTool(p) || iceOf(p).melt ? 1 : SNOW_K)
// Robots: los normales rinden al 70 % con el frío; los de hielo, al 100 %
export const robotIceK = (moon, model) => (!isIce(moon) || ROBOTS[model]?.ice ? 1 : 0.7)

// ---------------------------------------------------------------- moverse sobre hielo
// Devuelve cuánto te mueves este fotograma. Sin agarre llevas inercia: aceleras y frenas despacio
// (sigues deslizando al soltar). pl.vx / pl.vy = velocidad (px/s) que se conserva entre fotogramas.
export function iceMove(pl, dx, dy, speed, dt, slip) {
  const len = Math.hypot(dx, dy)
  const tx = len ? (dx / len) * speed : 0, ty = len ? (dy / len) * speed : 0
  if (!slip) { pl.vx = tx; pl.vy = ty; return [tx * dt, ty * dt] }
  const k = Math.min(1, dt * (len ? 2.4 : 0.8))
  pl.vx = (pl.vx || 0) + (tx - (pl.vx || 0)) * k
  pl.vy = (pl.vy || 0) + (ty - (pl.vy || 0)) * k
  return [pl.vx * dt, pl.vy * dt]
}

// ---------------------------------------------------------------- frío
export const COLD_MAX = 100
export const COLD_DRAIN = 100 / 45 // por segundo en la superficie (45 s de frío sin parar y te congelas; con el apretón de cada 20 s, unos 36 s)
export const COLD_CAVE = 0.6 // en las cuevas de hielo hace algo menos de frío
// cada 20 s seguidos pasando frío (sin calentarte) el frío aprieta un 50 % más; al calentarte vuelve a empezar
export const COLD_STEP_T = 20
export const COLD_STEP_K = 0.5
export const coldRamp = (t) => 1 + COLD_STEP_K * Math.floor((t || 0) / COLD_STEP_T)
export const COLD_WARM = 45 // por segundo junto a algo caliente
export const FREEZE_T = 1.8 // s congelado
export const WARM_R = 230 // radio de calor de un géiser
export const HEATER_R = 260 // radio del Dron calefactor

// Géiseres termales: uno en cada mini-zona par (siempre en el mismo sitio para todos los jugadores)
const geyserMemo = new Map()
export function geyserOf(zone) {
  if (geyserMemo.has(zone)) return geyserMemo.get(zone)
  let g = null
  if (zone % 2 === 0) {
    let h = (zone * 2654435761) >>> 0
    const rnd = () => { h = (h ^ (h << 13)) >>> 0; h = (h ^ (h >>> 17)) >>> 0; h = (h ^ (h << 5)) >>> 0; return h / 4294967296 }
    const zx = (zone % MAP_W) * ZW, zy = Math.floor(zone / MAP_W) * ZH
    for (let k = 0; k < 12 && !g; k++) {
      const x = zx + ZW * (0.2 + rnd() * 0.6), y = zy + ZH * (0.2 + rnd() * 0.6)
      if (!hitsBoulder(x, y, 70) && Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) > BASE.r * 3) g = { x, y }
    }
  }
  geyserMemo.set(zone, g)
  return g
}
export const clearGeysers = () => geyserMemo.clear() // al cambiar de mapa (la forma de las rocas cambia)
export function nearGeyser(x, y) {
  const zx = Math.floor(x / ZW), zy = Math.floor(y / ZH)
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = (zx + i + MAP_W) % MAP_W, cy = (zy + j + MAP_H) % MAP_H
    const g = geyserOf(cy * MAP_W + cx)
    if (g && Math.hypot(wrapD(x - g.x, WORLD_W), wrapD(y - g.y, WORLD_H)) < WARM_R) return true
  }
  return false
}

// ---------------------------------------------------------------- textos
export const ICE_TEXT = {
  frozen: '¡Te has congelado! Busca un géiser, una baliza o vuelve a la base para calentarte',
  cold: 'Hace mucho frío: busca un géiser humeante o una baliza',
  intro: 'Luna Glacial: el hielo resbala, el frío te congela y la nieve compacta cuesta de barrer. En la base hay equipo nuevo para el hielo',
  heart: '¡Corazón Glacial! Tus robots trabajan y se mueven un 10 % más rápido para siempre',
  heartMate: '¡Corazón Glacial para el anfitrión! Sus robots van un 10 % más rápido',
}

// ---------------------------------------------------------------- partidas de antes
// Con la Luna Glacial se metieron 2 herramientas, 2 armas, 2 naves y 2 robots nuevos en medio de cada
// escalera (que se guarda por número): lo que ya tenías se mueve 2 puestos para seguir siendo lo mismo.
// Sirve para la partida entera (con bahías) o para la ficha de un jugador online (solo lv). iceV = hecho
export function migrateIce(s) {
  if (!s || s.iceV === 1) return s
  const lv = s.lv
  if (lv) {
    if ((lv.size ?? 0) >= 11) lv.size += 2
    if ((lv.gun ?? 0) >= 6) lv.gun += 2
    if ((lv.veh ?? 0) >= 9) lv.veh += 2
  }
  for (const b of s.bays ?? []) if (b.model >= 10) b.model += 2
  s.iceV = 1
  return s
}
