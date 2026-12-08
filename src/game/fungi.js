// Luna Fúngica (la tercera luna, índice 2): siempre es de noche, el suelo es musgo morado lleno de
// setas que dan luz y el polvo son esporas. Peligros:
//  · Oscuridad: solo ves dentro de tu luz, junto a las setas luminosas, la base y las balizas
//  · Nubes de esporas: si te quedas dentro te mareas y los controles se invierten un momento
//  · Esporas pegajosas: sin herramienta de las setas barres al 65 %
//  · Recrecimiento: en las mini-zonas sin robots el polvo vuelve a crecer poco a poco (las zonas
//    terminadas ya no: les has arrancado las raíces)
// Lo que la contrarresta se compra allí mismo: naves con luz grande o inmunes a las esporas,
// herramientas que barren las esporas pegajosas, robots «de setas» y armas de luz.
//
// Equilibrio (como la Glacial): sin nada de la luna rindes ~30 % menos; con la Luciérnaga ya ves
// bien y con el Simbionte la luna te ayuda (te curas junto a las setas y los bichos pequeños no
// te atacan). Nada bloquea: solo hace que merezca la pena comprar lo nuevo.
import { TOOLS } from './config'
import { VEHICLES, rideIdx } from './vehicles'
import { ROBOTS } from './robots'
import { BASE, MAP_H, MAP_W, WORLD_H, WORLD_W, ZH, ZW, wrapD } from './map'
import { hitsBoulder } from './boulders'

export const FUNGI_MOON = 2
export const isFungi = (moon) => moon === FUNGI_MOON

// ---------------------------------------------------------------- equipo
const veh = (p) => VEHICLES[rideIdx(p)] ?? VEHICLES[0]
const funOf = (p) => (p?.lucky ? { light: 900, pure: true, heal: true, friend: true } : veh(p).fungi ?? {})
export const isPure = (p) => !!funOf(p).pure // inmune a las esporas
export const shipHeals = (p) => !!funOf(p).heal // las setas luminosas te curan
export const isFriend = (p) => !!funOf(p).friend // los bichos pequeños no te atacan
const fungiTool = (p) => TOOLS[p?.lv?.size ?? 0]?.fungi
// Radio de tu luz en la Luna Fúngica: la de tu nave (a pie, poca) y lo que añada la herramienta
export function lightR(p) {
  const v = veh(p)
  const base = funOf(p).light ?? Math.max(190, (v.light || 0) * 0.75)
  return base + (fungiTool(p)?.light ?? 0)
}

// Esporas pegajosas: sin herramienta de las setas barres al 65 %
export const MOSS_K = 0.65
export const mossK = (moon, p) => (!isFungi(moon) || fungiTool(p) ? 1 : MOSS_K)
// Recrecimiento: el Arrancaraíces (root) lo deja a la mitad para todos
export const rootK = (p) => (fungiTool(p)?.root ? 0.5 : 1)
// Robots: los normales rinden al 70 % con las esporas (se les atascan los filtros); los de setas, al 100 %
export const robotFungiK = (moon, model) => (!isFungi(moon) || ROBOTS[model]?.fungi ? 1 : 0.7)

// ---------------------------------------------------------------- esporas
export const SPORE_MAX = 100
export const SPORE_FILL = 100 / 4.5 // por segundo dentro de una nube (4,5 s y te mareas)
export const SPORE_DROP = 35 // por segundo fuera
export const DIZZY_T = 3 // s mareado (controles invertidos)
export const CLOUD_R = 185
export const GLOW_R = 210 // luz de una seta luminosa
export const LAMP_R = 320 // luz del Dron faro
export const HEAL_R = 120 // el Simbionte se cura a esta distancia de una seta luminosa

const hashRng = (seed) => {
  let h = (seed * 2654435761) >>> 0
  return () => { h = (h ^ (h << 13)) >>> 0; h = (h ^ (h >>> 17)) >>> 0; h = (h ^ (h << 5)) >>> 0; return h / 4294967296 }
}
const zoneXY = (zone) => [(zone % MAP_W) * ZW, Math.floor(zone / MAP_W) * ZH]
const farFromBase = (x, y, k) => Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) > BASE.r * k

// Nubes de esporas: una en cada mini-zona impar; se mueven despacio (con el reloj: todos las ven igual)
const cloudMemo = new Map()
function cloudBase(zone) {
  if (cloudMemo.has(zone)) return cloudMemo.get(zone)
  let c = null
  if (zone % 2 === 1) {
    const rnd = hashRng(zone * 7 + 3)
    const [zx, zy] = zoneXY(zone)
    for (let k = 0; k < 10 && !c; k++) {
      const x = zx + ZW * (0.2 + rnd() * 0.6), y = zy + ZH * (0.2 + rnd() * 0.6)
      if (farFromBase(x, y, 5)) c = { x, y, s: rnd() * 6.28 }
    }
  }
  cloudMemo.set(zone, c)
  return c
}
// dónde está la nube de la mini-zona en el instante t (s, reloj de pared)
export function cloudOf(zone, t) {
  const c = cloudBase(zone)
  if (!c) return null
  return { x: c.x + Math.sin(t * 0.11 + c.s) * 140, y: c.y + Math.cos(t * 0.09 + c.s * 1.3) * 90, s: c.s }
}
// Setas luminosas: tres grupos por mini-zona (fijos), dan luz (y curan con el Simbionte)
const glowMemo = new Map()
export function glowsOf(zone) {
  if (glowMemo.has(zone)) return glowMemo.get(zone)
  const rnd = hashRng(zone * 13 + 11)
  const [zx, zy] = zoneXY(zone)
  const out = []
  for (let k = 0; k < 12 && out.length < 3; k++) {
    const x = zx + ZW * (0.08 + rnd() * 0.84), y = zy + ZH * (0.08 + rnd() * 0.84)
    if (!hitsBoulder(x, y, 50) && farFromBase(x, y, 3)) out.push({ x, y, s: rnd() * 6.28, h: 150 + rnd() * 140 })
  }
  glowMemo.set(zone, out)
  return out
}
export const clearFungi = () => { cloudMemo.clear(); glowMemo.clear() } // al cambiar de mapa
// Recorre las mini-zonas de alrededor de (x, y): fn(zone)
function around(x, y, fn) {
  const zx = Math.floor(x / ZW), zy = Math.floor(y / ZH)
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const r = fn((((zy + j) % MAP_H) + MAP_H) % MAP_H * MAP_W + ((((zx + i) % MAP_W) + MAP_W) % MAP_W))
    if (r) return r
  }
  return false
}
const dW = (x, y, qx, qy) => Math.hypot(wrapD(x - qx, WORLD_W), wrapD(y - qy, WORLD_H))
export const inCloud = (x, y, t) => around(x, y, (z) => { const c = cloudOf(z, t); return c && dW(x, y, c.x, c.y) < CLOUD_R })
export const nearGlow = (x, y, r = HEAL_R) => around(x, y, (z) => glowsOf(z).some((g) => dW(x, y, g.x, g.y) < r))

// ---------------------------------------------------------------- recrecimiento
// Busca en la mini-zona un sitio limpio al lado de polvo y devuelve una mancha { x, y, r } para que
// vuelva a crecer (o null). dust = celdas de la mini-zona (cols × rows, de `cell` px)
export function growSpot(dust, cols, rows, cell) {
  const at = (x, y) => {
    const cx = Math.floor(x / cell), cy = Math.floor(y / cell)
    return cx < 0 || cy < 0 || cx >= cols || cy >= rows ? -1 : dust[cy * cols + cx]
  }
  for (let k = 0; k < 24; k++) {
    const x = 40 + Math.random() * (ZW - 80), y = 40 + Math.random() * (ZH - 80)
    if (at(x, y) > 0.2) continue
    const a = Math.random() * 6.28
    for (let s = 0; s < 4; s++) {
      const b = a + (s * Math.PI) / 2
      if (at(x + Math.cos(b) * 38, y + Math.sin(b) * 38) > 0.6) return { x, y, r: 22 + Math.random() * 10 }
    }
  }
  return null
}
// Pinta la mancha que vuelve a crecer (igual en el anfitrión y en los invitados)
export function paintGrow(dust, cols, rows, cell, x, y, r) {
  const c0 = Math.max(0, Math.floor((x - r) / cell)), c1 = Math.min(cols - 1, Math.floor((x + r) / cell))
  const r0 = Math.max(0, Math.floor((y - r) / cell)), r1 = Math.min(rows - 1, Math.floor((y + r) / cell))
  for (let cy = r0; cy <= r1; cy++)
    for (let cx = c0; cx <= c1; cx++) {
      const d = Math.hypot((cx + 0.5) * cell - x, (cy + 0.5) * cell - y)
      if (d > r) continue
      const v = 0.35 + 0.65 * (1 - d / r)
      const i = cy * cols + cx
      if (dust[i] < v) dust[i] = v
    }
}
export const GROW_EVERY = 3.2 // s entre manchas en cada mini-zona sin robots (≈2 % por minuto)

// ---------------------------------------------------------------- textos
export const FUNGI_TEXT = {
  intro: 'Luna Fúngica: siempre es de noche, las nubes de esporas te marean y el polvo vuelve a crecer donde no hay robots. En la base hay equipo nuevo',
  dizzy: '¡Las esporas te han mareado! Los controles van al revés un momento: sal de las nubes verdes',
  spores: 'Estás en una nube de esporas: sal antes de marearte',
  regrow: 'Ojo: en esta luna el polvo vuelve a crecer en las zonas sin robots',
  relic: '¡Espora Dorada! Tienes una 5ª bahía de robots y todos recogen un 10 % más para siempre',
  relicMate: '¡Espora Dorada para el anfitrión! Una 5ª bahía de robots y todos recogen un 10 % más',
}

// ---------------------------------------------------------------- partidas de antes
// Con la Luna Fúngica se metieron 2 herramientas, 2 armas y 2 naves nuevas en medio de cada escalera
// (que se guarda por número): lo que ya tenías se mueve 2 puestos para seguir siendo lo mismo.
// Sirve para la partida entera o para la ficha de un jugador online (solo lv). fungiV = hecho
export function migrateFungi(s) {
  if (!s || s.fungiV === 1) return s
  const lv = s.lv
  if (lv) {
    if ((lv.size ?? 0) >= 13) lv.size += 2
    if ((lv.gun ?? 0) >= 9) lv.gun += 2
    if ((lv.veh ?? 0) >= 12) lv.veh += 2
  }
  s.fungiV = 1
  return s
}
