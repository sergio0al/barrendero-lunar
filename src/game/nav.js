// Cómo se mueven los monstruos sin quedarse pillados.
// - En la Luna (rocas redondas sueltas): si la roca les tapa el paso, la bordean por un lado y
//   siguen bordeándola un momento (antes probaban un solo ángulo y se quedaban empujando la roca).
// - En las cuevas (túneles con curvas): siguen un «mapa de distancias» andando hasta los jugadores,
//   calculado sobre una rejilla de la cueva, así que dan la vuelta por el túnel en vez de ir en
//   línea recta contra la pared.
import { caveWalk } from './cave'

const OFFS = [0.45, 0.9, 1.35, 1.8, 2.3, 2.8]
const G = 36 // tamaño de cada casilla de la rejilla de la cueva (px)
const FIELD_EVERY = 0.3 // s entre recálculos del mapa de distancias

// Mueve al enemigo e un paso v hacia el ángulo a (en el espacio sp: Luna o cueva).
// flow(x, y) → ángulo por el camino andando (cuevas) o null.
export function navStep(e, a, v, sp, r, dt, flow = null) {
  if (flow) {
    const fa = flow(e.x, e.y)
    if (fa != null) a = fa
  }
  // rodeando un obstáculo: sigue un poco en esa dirección
  if (e.detT > 0) {
    e.detT -= dt
    const p = tryMove(e, a, v, sp, r)
    if (p && !flow && Math.random() < dt * 2) e.detT = 0 // ya hay paso directo: deja de rodear
    else a = e.detA
  }
  let p = tryMove(e, a, v, sp, r)
  if (p) return place(e, p)
  e.nside ||= Math.random() < 0.5 ? 1 : -1
  for (const o of OFFS) for (const side of [e.nside, -e.nside]) {
    p = tryMove(e, a + o * side, v, sp, r)
    if (!p) continue
    e.nside = side
    if (o >= 0.9) { e.detT = 0.25 + o * 0.12; e.detA = a + o * side }
    return place(e, p)
  }
  // completamente atascado: cambia de lado y da media vuelta un rato
  e.stuck = (e.stuck || 0) + dt
  if (e.stuck > 0.4) {
    e.stuck = 0
    e.nside = -e.nside
    e.detT = 0.6
    e.detA = a + Math.PI + (Math.random() - 0.5)
  }
  return false
}

function tryMove(e, a, v, sp, r) {
  const [nx, ny] = sp.fix(e.x + Math.cos(a) * v, e.y + Math.sin(a) * v)
  return sp.free(nx, ny, r) ? [nx, ny] : null
}
function place(e, [x, y]) {
  e.x = x
  e.y = y
  e.stuck = 0
  return true
}

// ---------------------------------------------------------------- cuevas
// Rejilla de casillas por las que se puede andar (se calcula una vez por cueva y se guarda en ella)
function grid(cv) {
  if (cv.nav) return cv.nav
  const W = Math.ceil(cv.w / G) + 1, H = Math.ceil(cv.h / G) + 1
  const ok = new Uint8Array(W * H)
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) ok[j * W + i] = caveWalk(cv, i * G + G / 2, j * G + G / 2, 8) ? 1 : 0
  cv.nav = { W, H, ok, dist: new Int32Array(W * H), t: -1, key: '' }
  return cv.nav
}
const cellOf = (n, x, y) => {
  const i = Math.max(0, Math.min(n.W - 1, Math.floor(x / G))), j = Math.max(0, Math.min(n.H - 1, Math.floor(y / G)))
  return j * n.W + i
}

// Prepara el mapa de distancias hasta los jugadores (players: [{x, y}]) y devuelve flow(x, y)
export function caveFlow(cv, players, now) {
  const n = grid(cv)
  const srcs = players.map((p) => cellOf(n, p.x, p.y)).filter((c) => n.ok[c])
  const key = srcs.join(',')
  if (key !== n.key || now - n.t > FIELD_EVERY) {
    n.key = key
    n.t = now
    const D = n.dist
    D.fill(-1)
    const q = []
    for (const c of srcs) { D[c] = 0; q.push(c) }
    for (let h = 0; h < q.length; h++) {
      const k = q[h], x = k % n.W, y = (k / n.W) | 0
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy
        if (nx < 0 || ny < 0 || nx >= n.W || ny >= n.H) continue
        const m = ny * n.W + nx
        if (D[m] >= 0 || !n.ok[m]) continue
        D[m] = D[k] + 1
        q.push(m)
      }
    }
  }
  return (x, y) => {
    const D = n.dist
    const c = cellOf(n, x, y)
    if (D[c] <= 1) return null // ya está al lado: que vaya directo
    const cx = c % n.W, cy = (c / n.W) | 0
    let best = -1, bd = D[c] < 0 ? Infinity : D[c]
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const nx = cx + dx, ny = cy + dy
      if (nx < 0 || ny < 0 || nx >= n.W || ny >= n.H) continue
      const m = ny * n.W + nx
      if (D[m] < 0) continue
      // en diagonal solo si no corta una esquina
      if (dx && dy && (!n.ok[cy * n.W + nx] || !n.ok[ny * n.W + cx])) continue
      if (D[m] < bd) { bd = D[m]; best = m }
    }
    if (best < 0) return null
    const bx = (best % n.W) * G + G / 2, by = ((best / n.W) | 0) * G + G / 2
    return Math.atan2(by - y, bx - x)
  }
}
