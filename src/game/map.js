// Mapa de zonas: la Luna se divide en una cuadrícula de zonas del tamaño de la pantalla.
export const MAP_W = 5
export const MAP_H = 5
export const ZONES = MAP_W * MAP_H
export const START_ZONE = Math.floor(ZONES / 2) // la del centro
export const UNLOCK_AT = 0.75 // al limpiar este % se abren las zonas vecinas
export const DONE_AT = 0.98 // a partir de aquí la zona cuenta como limpia
export const zoneReward = (nDone) => Math.round(60 * 1.9 ** nDone)

export function neighbors(i) {
  const x = i % MAP_W, y = Math.floor(i / MAP_W)
  const out = []
  if (x > 0) out.push(i - 1)
  if (x < MAP_W - 1) out.push(i + 1)
  if (y > 0) out.push(i - MAP_W)
  if (y < MAP_H - 1) out.push(i + MAP_W)
  return out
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
