// Luna Volcánica (la tercera luna, índice 2): basalto negro con grietas de lava, ceniza gris que barrer,
// calor que te quema, volcanes que escupen bombas de lava y llenan de ceniza las zonas ya limpias,
// y ríos de lava que cambian de cauce cada pocos minutos. Lo que lo contrarresta se compra allí mismo:
// naves refrigeradas o que flotan, herramientas ignífugas, robots refrigerados y armas de frío.
//
// Equilibrio (igual que la Luna Glacial): sin nada volcánico rindes ~30 % menos (barres la ceniza
// ardiente al 60 %, el calor te obliga a salir de las zonas con volcán y los robots normales van al 70 %).
// Con la Salamandra ya casi no molesta y con el Fénix es una ventaja. Nada bloquea del todo.
import { TOOLS } from './config'
import { VEHICLES, rideIdx } from './vehicles'
import { ROBOTS } from './robots'
import { BASE, BIG, MAP_H, MAP_W, START_ZONE, SUB, WORLD_H, WORLD_W, ZH, ZW, mod, wrapD } from './map'
import { hitsBoulder } from './boulders'

export const VOLC_MOON = 2
export const isVolc = (moon) => moon === VOLC_MOON

// ---------------------------------------------------------------- equipo
const veh = (p) => VEHICLES[rideIdx(p)] ?? VEHICLES[0]
const fireOf = (p) => (p?.lucky ? { cool: true, float: true, phoenix: true } : veh(p).fire ?? {})
export const isCooled = (p) => !!fireOf(p).cool // Salamandra y siguientes: el calor del ambiente no te afecta
export const floatsLava = (p) => !!fireOf(p).float // Hover de magma y Fénix: los ríos de lava no te queman
export const hasPhoenix = (p) => !!fireOf(p).phoenix // Fénix: revives una vez por luna y tu estela quema
export const fireTool = (p) => TOOLS[p?.lv?.size ?? 0]?.fire ?? null // { cyclone, hammer }

// Ceniza ardiente: sin herramienta ignífuga la barres al 60 %
export const ASH_K = 0.6
export const ashK = (moon, p) => (!isVolc(moon) || fireTool(p) ? 1 : ASH_K)
// Robots: los normales rinden al 70 % con el calor; los refrigerados, al 100 %
export const robotFireK = (moon, model) => (!isVolc(moon) || ROBOTS[model]?.fire ? 1 : 0.7)

// ---------------------------------------------------------------- calor
export const HEAT_MAX = 100
export const HEAT_AMBIENT = 100 / 60 // por segundo en una zona con el volcán activo (en 1 min se llena)
export const HEAT_LAVA = 100 / 3 // por segundo dentro de un río de lava (en 3 s se llena)
export const HEAT_VENT = 100 / 8 // por segundo junto a la boca de un volcán activo
export const HEAT_COOL = 30 // por segundo que baja en zonas con el volcán apagado, en la base o junto a una baliza
export const HEAT_CAVE = 1.3 // en los tubos de lava el ambiente calienta más
export const HEAT_DMG = 9 // vida por segundo con la barra llena (antes del multiplicador de la luna)
export const LAVA_DMG = 14 // vida por segundo pisando lava (además del calor)
export const VENT_R = 230 // radio de calor de la boca de un volcán
export const RIVER_T = 240 // s entre cambios de cauce de los ríos de lava
export const RIVER_WARN = 12 // s antes de cambiar se ve por dónde irán
export const BOMB_T = 1.6 // s que tarda en caer una bomba de lava (se ve su sombra crecer)
export const BOMB_R = 70 // radio de la explosión de una bomba
export const BOMB_DMG = 26
export const ERUPT_R = 1700 // un volcán activo a menos de esto te lanza bombas
export const ASH_EVERY = 0.6 // s entre puñados de ceniza en cada zona con el volcán activo

const rngOf = (seed) => {
  let h = (seed * 2654435761) >>> 0 || 1
  return () => { h = (h ^ (h << 13)) >>> 0; h = (h ^ (h >>> 17)) >>> 0; h = (h ^ (h << 5)) >>> 0; return h / 4294967296 }
}
const farFromBase = (x, y, k = 3) => Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) > BASE.r * k

// ---------------------------------------------------------------- volcanes (uno por zona grande)
// La zona grande b está formada por SUB×SUB mini-zonas. El volcán va en la del centro.
export const bigOf = (zone) => Math.floor(Math.floor(zone / MAP_W) / SUB) * BIG + Math.floor((zone % MAP_W) / SUB)
export const zonesOfBig = (b) => {
  const bx = b % BIG, by = Math.floor(b / BIG), out = []
  for (let j = 0; j < SUB; j++) for (let i = 0; i < SUB; i++) out.push((by * SUB + j) * MAP_W + bx * SUB + i)
  return out
}
const volcMemo = new Map()
export function volcanoOf(b) {
  if (volcMemo.has(b)) return volcMemo.get(b)
  const bx = b % BIG, by = Math.floor(b / BIG)
  const cz = (by * SUB + (SUB >> 1)) * MAP_W + bx * SUB + (SUB >> 1)
  let v = null
  if (cz !== START_ZONE) {
    const rnd = rngOf(b * 7919 + 13)
    const zx = (cz % MAP_W) * ZW, zy = Math.floor(cz / MAP_W) * ZH
    for (let k = 0; k < 16 && !v; k++) {
      const x = zx + ZW * (0.25 + rnd() * 0.5), y = zy + ZH * (0.25 + rnd() * 0.5)
      if (!hitsBoulder(x, y, 110) && farFromBase(x, y, 4)) v = { b, x, y }
    }
  }
  volcMemo.set(b, v)
  return v
}
// ¿Sigue activo? Se apaga al limpiar todas las mini-zonas de su zona grande (o si un Sellador trabaja allí)
export const volcActive = (b, done, sealed) => !!volcanoOf(b) && !sealed?.has(b) && !zonesOfBig(b).every((z) => done.has(z))

// ---------------------------------------------------------------- ríos de lava (cambian de cauce)
// Algunas mini-zonas con el volcán activo tienen un río: un cauce largo que serpentea de un lado a otro
// de la mini-zona (pts = puntos del centro del cauce, w = medio ancho). Algunos se ensanchan en una
// isla de basalto con obsidiana en medio (isl). Cambian de cauce cada RIVER_T s.
const riverMemo = new Map()
export function riversOf(zone, epoch) {
  const key = zone * 1000 + (epoch % 1000)
  if (riverMemo.has(key)) return riverMemo.get(key)
  const rnd = rngOf(zone * 104729 + epoch * 7907 + 3)
  const zx = (zone % MAP_W) * ZW, zy = Math.floor(zone / MAP_W) * ZH
  const out = []
  if (rnd() < 0.6) for (let tries = 0; tries < 6 && !out.length; tries++) {
    // entra por un borde y sale por el de enfrente, serpenteando
    const vert = rnd() < 0.5
    const w = 26 + rnd() * 14
    let x = vert ? zx + ZW * (0.2 + rnd() * 0.6) : zx + 20, y = vert ? zy + 20 : zy + ZH * (0.2 + rnd() * 0.6)
    let ang = vert ? Math.PI / 2 : 0
    const base = ang, len = vert ? ZH - 40 : ZW - 40, step = 34
    const pts = [[x, y]]
    let ok = true, wob = rnd() * 6
    for (let d = 0; d < len; d += step) {
      ang = base + Math.sin(wob + d / 160) * 0.75 + (rnd() - 0.5) * 0.25
      x += Math.cos(ang) * step; y += Math.sin(ang) * step
      if (!farFromBase(x, y, 5) || hitsBoulder(x, y, 10)) { ok = false; break }
      pts.push([x, y])
    }
    if (!ok || pts.length < 8) continue
    let isl = null
    if (rnd() < 0.6) { const p = pts[Math.floor(pts.length * (0.35 + rnd() * 0.3))]; isl = { x: p[0], y: p[1], r: w * 0.95 } }
    let cx = 0, cy = 0
    for (const p of pts) { cx += p[0]; cy += p[1] }
    out.push({ pts, w, isl, x: cx / pts.length, y: cy / pts.length, R: Math.max(ZW, ZH) * 0.6, id: zone + ':' + epoch })
  }
  if (riverMemo.size > 4000) riverMemo.clear()
  riverMemo.set(key, out)
  return out
}
export const riverEpoch = (moonTime) => Math.floor((moonTime || 0) / RIVER_T)
export const riverSoon = (moonTime) => RIVER_T - ((moonTime || 0) % RIVER_T) < RIVER_WARN
// ¿Está (x, y) en la lava del río? (cerca del cauce; en la isla, no)
export function inRiver(rv, x, y) {
  const ox = rv.x + wrapD(x - rv.x, WORLD_W), oy = rv.y + wrapD(y - rv.y, WORLD_H)
  if (Math.hypot(ox - rv.x, oy - rv.y) > rv.R + rv.w) return false
  if (rv.isl && Math.hypot(ox - rv.isl.x, oy - rv.isl.y) < riverIslR(rv)) return false
  const W = rv.isl ? null : rv.w
  for (let i = 1; i < rv.pts.length; i++) {
    const [ax, ay] = rv.pts[i - 1], [bx, by] = rv.pts[i]
    const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy
    const k = Math.max(0, Math.min(1, ((ox - ax) * dx + (oy - ay) * dy) / L))
    const w = W ?? riverW(rv, ax + dx * k, ay + dy * k)
    if (Math.hypot(ox - ax - dx * k, oy - ay - dy * k) < w) return true
  }
  return false
}
// ancho del cauce en un punto: alrededor de la isla se abre para rodearla
export const riverW = (rv, x, y) => {
  if (!rv.isl) return rv.w
  const d = Math.hypot(x - rv.isl.x, y - rv.isl.y)
  return rv.w + Math.max(0, 1 - d / (rv.w * 4)) * rv.w * 1.4
}
export const riverIslR = (rv) => rv.isl.r
// ¿Está (x, y) sobre la isla de obsidiana?
export function onIsland(rv, x, y) {
  if (!rv.isl) return false
  return Math.hypot(wrapD(x - rv.isl.x, WORLD_W), wrapD(y - rv.isl.y, WORLD_H)) < rv.isl.r
}
// Ríos de las mini-zonas de alrededor de (x, y) con el volcán activo
export function riversNear(x, y, epoch, done, sealed) {
  const zx = Math.floor(mod(x, WORLD_W) / ZW), zy = Math.floor(mod(y, WORLD_H) / ZH)
  const out = []
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const z = mod(zy + j, MAP_H) * MAP_W + mod(zx + i, MAP_W)
    if (volcActive(bigOf(z), done, sealed)) out.push(...riversOf(z, epoch))
  }
  return out
}
// Volcanes activos cerca de (x, y)
export function volcanoesNear(x, y, R, done, sealed) {
  const out = []
  for (let b = 0; b < BIG * BIG; b++) {
    const v = volcanoOf(b)
    if (!v || !volcActive(b, done, sealed)) continue
    if (Math.hypot(wrapD(x - v.x, WORLD_W), wrapD(y - v.y, WORLD_H)) < R) out.push(v)
  }
  return out
}
export const clearVolcano = () => { volcMemo.clear(); riverMemo.clear(); clearCrusts() } // al cambiar de mapa

// ---------------------------------------------------------------- costras de lava (piden el Martillo de basalto)
const crustMemo = new Map()
export function crustsOf(zone) {
  if (crustMemo.has(zone)) return crustMemo.get(zone)
  let h = (zone * 2246822519 + 77) >>> 0 || 1
  const rnd = () => { h = (h ^ (h << 13)) >>> 0; h = (h ^ (h >>> 17)) >>> 0; h = (h ^ (h << 5)) >>> 0; return h / 4294967296 }
  const out = []
  const n = rnd() < 0.5 ? 1 : 2
  for (let k = 0; k < n; k++) out.push({ x: ((zone % MAP_W) * ZW) + ZW * (0.1 + rnd() * 0.8), y: (Math.floor(zone / MAP_W) * ZH) + ZH * (0.1 + rnd() * 0.8), id: `c${zone}:${k}`, r: 26 + rnd() * 10 })
  crustMemo.set(zone, out)
  return out
}

const clearCrusts = () => crustMemo.clear()

// ---------------------------------------------------------------- textos
export const VOLC_TEXT = {
  intro: 'Luna Volcánica: el calor te quema cerca de la lava, los volcanes lanzan bombas y echan ceniza sobre lo limpio, y los ríos de lava cambian de cauce. En la base hay equipo nuevo para el fuego',
  heat: '¡Te estás quemando! Sal de la lava o vete a una zona con el volcán apagado',
  hot: 'Hace mucho calor: aléjate de la lava y de los volcanes activos',
  river: '¡Los ríos de lava van a cambiar de cauce! Fíjate en las marcas rojas del suelo',
  out: '¡Has apagado un volcán! Ya no echará ceniza ni bombas en esta zona',
  phoenix: '¡El Fénix te ha devuelto a la vida! (una vez por luna)',
  relic: '¡Brasa Eterna! La Refinería rinde un 50 % más, tus robots vuelven el doble de rápido y tu luz llega un 40 % más lejos',
  relicMate: '¡Brasa Eterna para el anfitrión! Su Refinería y sus robots rinden más',
  cryo: 'Necesitas el Corazón Glacial (gana al Glaciar Vivo) para comprar el Cañón criogénico',
}

// ---------------------------------------------------------------- partidas de antes
// La Luna Volcánica mete 3 herramientas, 3 naves y 3 armas en medio de cada escalera (se guarda por número):
// lo que ya tenías de lunas siguientes se mueve para seguir siendo lo mismo. volcV = hecho
export function migrateVolc(s) {
  if (!s || s.volcV === 1) return s
  const lv = s.lv
  if (lv) {
    if ((lv.size ?? 0) >= 14) lv.size += 3 // desde la Escoba galáctica
    if ((lv.gun ?? 0) >= 10) lv.gun += 3 // desde la Lanza púlsar
    if ((lv.veh ?? 0) >= 12) lv.veh += 3 // desde el Cometa errante
  }
  s.volcV = 1
  return s
}
