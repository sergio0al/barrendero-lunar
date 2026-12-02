// Mapa: la Luna tiene 5x5 zonas grandes y cada una se divide en 3x3 mini-zonas
// del tamaño de la pantalla. Internamente es una cuadrícula de 15x15 mini-zonas.
export const BIG = 5 // zonas grandes por lado
export const SUB = 3 // mini-zonas por lado dentro de cada zona grande
export const MAP_W = BIG * SUB
export const MAP_H = BIG * SUB
export const ZONES = MAP_W * MAP_H
export const START_ZONE = Math.floor(ZONES / 2) // la del centro
// Tamaño fijo de cada mini-zona en el mundo (px). El mundo da la vuelta: no hay bordes.
export const ZW = 1600
export const ZH = 1000
export const WORLD_W = MAP_W * ZW
export const WORLD_H = MAP_H * ZH
export const mod = (a, n) => ((a % n) + n) % n
// Diferencia más corta entre dos coordenadas en un mundo que da la vuelta
export const wrapD = (d, n) => mod(d + n / 2, n) - n / 2
// Mini-zona que contiene el punto (x, y) del mundo
export const zoneAt = (x, y) => mod(Math.floor(y / ZH), MAP_H) * MAP_W + mod(Math.floor(x / ZW), MAP_W)
// Centro de la base lunar (en la mini-zona central)
export const BASE = { x: (START_ZONE % MAP_W) * ZW + ZW / 2, y: Math.floor(START_ZONE / MAP_W) * ZH + ZH / 2, r: 95 }
export const DONE_AT = 0.95 // al llegar aquí la mini-zona se limpia sola al 100 %
export const zoneReward = (nDone) => Math.round(20 * 1.9 ** (nDone / SUB ** 2))

// Mini-zonas (índices) que forman la zona grande número z
export function bigZone(z) {
  const bx = (z % BIG) * SUB, by = Math.floor(z / BIG) * SUB
  const out = []
  for (let y = 0; y < SUB; y++) for (let x = 0; x < SUB; x++) out.push((by + y) * MAP_W + bx + x)
  return out
}

// Vecinas de una mini-zona (el mapa da la vuelta)
export function neighbors(i) {
  const x = i % MAP_W, y = Math.floor(i / MAP_W)
  return [
    y * MAP_W + mod(x - 1, MAP_W),
    y * MAP_W + mod(x + 1, MAP_W),
    mod(y - 1, MAP_H) * MAP_W + x,
    mod(y + 1, MAP_H) * MAP_W + x,
  ]
}

// Distancia (en mini-zonas) entre dos mini-zonas, dando la vuelta
export function zoneDist(a, b) {
  const dx = Math.abs(wrapD((a % MAP_W) - (b % MAP_W), MAP_W))
  const dy = Math.abs(wrapD(Math.floor(a / MAP_W) - Math.floor(b / MAP_W), MAP_H))
  return dx + dy
}

// --- Guardado compacto del polvo: 8 niveles + compresión por tramos (RLE) ---
export function encode(arr) {
  let out = ''
  let prev = -1, run = 0
  for (let i = 0; i < arr.length; i++) {
    const q = Math.round(Math.min(1, arr[i]) * 7)
    if (q === prev) run++
    else {
      if (run) out += prev + run.toString(36) + ','
      prev = q
      run = 1
    }
  }
  if (run) out += prev + run.toString(36) + ','
  return out
}

export function decode(str, n) {
  const arr = new Float32Array(n)
  let i = 0
  for (const part of str.split(',')) {
    if (!part) continue
    const q = Number(part[0]) / 7
    const len = parseInt(part.slice(1), 36)
    arr.fill(q, i, Math.min(n, i + len))
    i += len
  }
  return arr
}

// Cambia la resolución de una zona (si cambia el tamaño de la ventana)
export function resample(src, oc, or, nc, nr) {
  if (oc === nc && or === nr) return src
  // interpolación bilineal: al cambiar de resolución no salen bloques
  const dst = new Float32Array(nc * nr)
  for (let y = 0; y < nr; y++) {
    const fy = Math.max(0, ((y + 0.5) * or) / nr - 0.5)
    const y0 = Math.min(or - 1, Math.floor(fy)), y1 = Math.min(or - 1, y0 + 1), ty = fy - y0
    for (let x = 0; x < nc; x++) {
      const fx = Math.max(0, ((x + 0.5) * oc) / nc - 0.5)
      const x0 = Math.min(oc - 1, Math.floor(fx)), x1 = Math.min(oc - 1, x0 + 1), tx = fx - x0
      const top = src[y0 * oc + x0] * (1 - tx) + src[y0 * oc + x1] * tx
      const bot = src[y1 * oc + x0] * (1 - tx) + src[y1 * oc + x1] * tx
      dst[y * nc + x] = top * (1 - ty) + bot * ty
    }
  }
  return dst
}

export function average(arr) {
  let sum = 0
  for (let i = 0; i < arr.length; i++) sum += arr[i]
  return 1 - sum / arr.length
}
