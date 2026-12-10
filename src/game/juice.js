// Más gustito: monedas que saltan y vuelan al contador de arriba, combos al derribar bichos seguidos,
// estallidos de trocitos y destellos.
// Todo vive en eng.jz y se dibuja encima de la escena (drawJuice, al final de draw()).
// Las cosas «del mundo» guardan dónde están (where = moon | cave) y se pasan a pantalla en cada fotograma.
import { sfx } from './audio'

const MAX_COINS = 110, MAX_BITS = 320

export function jz(eng) {
  return (eng.jz ??= { coins: [], bits: [], banners: [], flash: 0, flashC: '255,255,255', combo: { n: 0, at: -1e9 }, target: null, targetAt: -1e9 })
}

// ---------------------------------------------------------------- coordenadas
const here = (eng) => (eng.s.scene === 'cave' ? 'cave' : eng.s.scene === 'base' ? 'base' : 'moon')
function toScreen(eng, where, x, y) {
  if (where === 'screen') return [x, y]
  if (where !== here(eng)) return null
  if (where === 'cave') return [eng.W / 2 + x - eng.s.cx, eng.H / 2 + y - eng.s.cy]
  if (where === 'moon') return eng.toScreen(x, y)
  if (where === 'base') return eng.baseScreen(x, y)
  return null
}
// El contador de monedas del marcador (en coordenadas del lienzo). Se busca cada poco por si cambia.
function coinTarget(eng) {
  const J = jz(eng), now = performance.now()
  if (now - J.targetAt > 500) {
    J.targetAt = now
    J.target = null
    const el = typeof document !== 'undefined' && document.querySelector('[data-coin-target]')
    const cv = eng.c?.ov
    if (el && cv) {
      const r = el.getBoundingClientRect(), c = cv.getBoundingClientRect(), k = eng.k || 1
      if (r.width) J.target = [(r.left + r.width / 2 - c.left) / k, (r.top + r.height / 2 - c.top) / k]
    }
  }
  return J.target ?? [60, 70]
}

// ---------------------------------------------------------------- lanzar efectos
// Monedas que saltan desde (x, y) y vuelan al contador. Cuantas más monedas ganas, más salen.
export function coinBurst(eng, where, x, y, amount, more = 1) {
  const J = jz(eng)
  const n = Math.round(Math.max(2, Math.min(14, Math.round(2 + Math.log10(Math.max(1, amount)) * 2.4))) * more)
  for (let i = 0; i < n && J.coins.length < MAX_COINS; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4, v = (140 + Math.random() * 200) * (more > 1 ? 1.5 : 1)
    J.coins.push({ where, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, burst: 0.32 + Math.random() * 0.22, spin: Math.random() * 6, s: 4.5 + Math.random() * 2.5, home: null })
  }
}

// Estallido de trocitos (al derribar un bicho, romper algo…)
export function bitBurst(eng, where, x, y, color, n = 16, speed = 260, ring = true) {
  const J = jz(eng)
  for (let i = 0; i < n && J.bits.length < MAX_BITS; i++) {
    const a = Math.random() * Math.PI * 2, v = speed * (0.35 + Math.random() * 0.8)
    J.bits.push({ where, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.45 + Math.random() * 0.4, s: 2 + Math.random() * 3.5, color: Math.random() < 0.25 ? '#ffffff' : color, rot: Math.random() * 6, ring: false })
  }
  if (ring) J.bits.push({ where, x, y, t: 0, life: 0.35, ring: true, color, r: 10 + n })
}

// Cartel grande en la parte de arriba (combos, rachas, sectores…)
// key: los del mismo tipo (combo, racha…) se sustituyen en vez de apilarse
export function banner(eng, text, color = '#fde047', size = 40, sub = '', key = text) {
  const J = jz(eng)
  const same = J.banners.find((b) => b.key === key)
  if (same) { Object.assign(same, { text, sub, color, size, t: Math.min(same.t, 0.12), pop: 1 }); return }
  J.banners.push({ text, sub, color, size, t: 0, life: 1.6, pop: 1, key })
  if (J.banners.length > 2) J.banners.shift()
}

export function flash(eng, k = 0.35, rgb = '255,255,255') {
  const J = jz(eng)
  if (k > J.flash) { J.flash = k; J.flashC = rgb }
}

// ---------------------------------------------------------------- combos al derribar bichos
const COMBO_T = 2.6 // s para encadenar el siguiente
const COMBO_NAMES = { 2: '¡DOBLE!', 3: '¡TRIPLE!', 4: '¡CUÁDRUPLE!', 5: '¡MASACRE!', 7: '¡IMPARABLE!', 10: '¡LEYENDA!', 15: '¡DIOS LUNAR!' }
const COMBO_COLS = ['#ffffff', '#fde047', '#fb923c', '#f472b6', '#c084fc', '#22d3ee']
export const ENEMY_COL = { runner: '#a3e635', brute: '#f97316', titan: '#ef4444', spitter: '#4ade80', bomber: '#facc15' }

// Devuelve las monedas extra del combo (hasta +60 %) y lanza el cartel, el sonido y la cámara lenta
export function comboKill(eng, coins) {
  const J = jz(eng), c = J.combo, now = performance.now()
  c.n = now - c.at < COMBO_T * 1000 ? c.n + 1 : 1
  c.at = now
  if (c.n < 2) { eng.slow = Math.max(eng.slow || 0, 0.035); return 0 }
  const bonus = Math.round(coins * Math.min(0.6, 0.12 * (c.n - 1)))
  const col = COMBO_COLS[Math.min(COMBO_COLS.length - 1, Math.floor((c.n - 2) / 2))]
  const name = COMBO_NAMES[c.n]
  if (name) banner(eng, name, col, 46 + Math.min(20, c.n * 2), `COMBO ×${c.n}`, 'combo')
  else banner(eng, `COMBO ×${c.n}`, col, 38 + Math.min(18, c.n), '', 'combo')
  sfx('combo', c.n)
  eng.slow = Math.max(eng.slow || 0, c.n >= 4 ? 0.1 : 0.06) // un instante a cámara lenta
  eng.critKick = Math.min(10, (eng.critKick || 0) + 2 + Math.min(4, c.n * 0.5))
  if (c.n >= 5) flash(eng, 0.18, '253,224,71')
  return bonus
}
export const comboLeft = (eng) => Math.max(0, 1 - (performance.now() - jz(eng).combo.at) / (COMBO_T * 1000))

// ---------------------------------------------------------------- cada fotograma
// Números «+N» nuevos (cualquier ganancia de monedas en la Luna o en la cueva) → monedas que saltan
function scanFloats(eng) {
  const W = eng.jzSeen ?? (eng.jzSeen = new WeakSet())
  for (const f of eng.floats) {
    if (W.has(f)) continue
    W.add(f)
    if (f.dmg || f.base || f.plain || f.t > 0.1) continue
    const m = /^\+(\d+(?:\.\d+)?)$/.exec(f.text || '')
    const n = f.n ?? (m ? Number(m[1]) : null)
    if (n == null || n <= 0) continue
    coinBurst(eng, f.cave ? 'cave' : 'moon', f.x, f.y, n)
  }
}

// scan = false en el invitado: sus números «+N» llegan copiados del anfitrión en cada foto (y muchos son de los demás)
export function tickJuice(eng, dt, scan = true) {
  const J = jz(eng)
  if (scan) scanFloats(eng)
  for (const c of J.coins) {
    c.t += dt; c.spin += dt * 12
    if (!c.home) {
      c.x += c.vx * dt; c.y += c.vy * dt
      c.vx *= 1 - dt * 3.2; c.vy = c.vy * (1 - dt * 3.2) + 420 * dt
      if (c.t >= c.burst) {
        const p = toScreen(eng, c.where, c.x, c.y)
        if (!p) { c.dead = true; continue }
        c.home = { x: p[0], y: p[1], t: 0, d: 0.45 + Math.random() * 0.2, cx: (Math.random() - 0.5) * 160 }
      }
    } else {
      c.home.t += dt
      if (c.home.t >= c.home.d) { c.dead = true; J.arrived = (J.arrived || 0) + 1 }
    }
  }
  if (J.arrived) { if (J.arrived > 0) sfx('plink'); J.arrived = 0 }
  J.coins = J.coins.filter((c) => !c.dead)
  for (const b of J.bits) { b.t += dt; if (!b.ring) { b.x += b.vx * dt; b.y += b.vy * dt; b.vx *= 1 - dt * 4; b.vy *= 1 - dt * 4; b.rot += dt * 8 } }
  J.bits = J.bits.filter((b) => b.t < b.life)
  for (const b of J.banners) { b.t += dt; b.pop = Math.max(0, b.pop - dt * 5) }
  J.banners = J.banners.filter((b) => b.t < b.life)
  J.flash = Math.max(0, J.flash - dt * 2.8)
}

// ---------------------------------------------------------------- dibujo
function coin(g, x, y, s, spin) {
  const w = Math.max(0.15, Math.abs(Math.cos(spin)))
  g.save(); g.translate(x, y); g.scale(w, 1)
  g.fillStyle = 'rgba(251,191,36,0.25)'; g.beginPath(); g.arc(0, 0, s * 1.9, 0, 7); g.fill()
  g.fillStyle = '#b45309'; g.beginPath(); g.arc(0, 0.8, s, 0, 7); g.fill()
  g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill()
  g.fillStyle = '#fde68a'; g.beginPath(); g.arc(-s * 0.3, -s * 0.3, s * 0.38, 0, 7); g.fill()
  g.restore()
}

export function drawJuice(g, eng, _t) {
  const J = eng.jz
  if (!J) return
  const W = eng.W, H = eng.H
  // trocitos y aros
  for (const b of J.bits) {
    const p = toScreen(eng, b.where, b.x, b.y)
    if (!p) continue
    const k = b.t / b.life
    if (b.ring) {
      g.strokeStyle = b.color; g.globalAlpha = 1 - k; g.lineWidth = 4 * (1 - k) + 1
      g.beginPath(); g.arc(p[0], p[1], b.r * (0.4 + k * 2.2), 0, 7); g.stroke()
    } else {
      g.globalAlpha = 1 - k * k
      g.fillStyle = b.color
      g.save(); g.translate(p[0], p[1]); g.rotate(b.rot)
      const s = b.s * (1 - k * 0.5)
      g.fillRect(-s / 2, -s / 2, s, s)
      g.restore()
    }
  }
  g.globalAlpha = 1
  // monedas
  const [tx, ty] = coinTarget(eng)
  for (const c of J.coins) {
    if (!c.home) {
      const p = toScreen(eng, c.where, c.x, c.y)
      if (p) coin(g, p[0], p[1], c.s, c.spin)
    } else {
      const h = c.home, k = Math.min(1, h.t / h.d), e = k * k * (3 - 2 * k) * 0.3 + k * k * 0.7
      // curva: sale hacia un lado y entra en el contador
      const mx = (h.x + tx) / 2 + h.cx, my = Math.min(h.y, ty) - 40
      const x = (1 - e) * (1 - e) * h.x + 2 * (1 - e) * e * mx + e * e * tx
      const y = (1 - e) * (1 - e) * h.y + 2 * (1 - e) * e * my + e * e * ty
      coin(g, x, y, c.s * (1 - k * 0.35), c.spin)
    }
  }
  // carteles
  J.banners.forEach((b, i) => {
    const k = b.t / b.life
    const appear = Math.min(1, b.t / 0.2)
    const sc = (0.4 + 0.6 * (1 - (1 - appear) ** 3)) * (1 + Math.sin(appear * Math.PI) * 0.25 + b.pop * 0.18)
    const y = H * 0.3 + (J.banners.length - 1 - i) * -62 - (k > 0.75 ? (k - 0.75) * 80 : 0)
    g.save()
    g.globalAlpha = k > 0.75 ? 1 - (k - 0.75) / 0.25 : 1
    g.translate(W / 2, y); g.scale(sc, sc); g.rotate(Math.sin(b.t * 9) * 0.02 * (1 - k))
    g.font = `800 ${b.size}px Fredoka, system-ui`
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
    g.lineWidth = 9; g.strokeStyle = 'rgba(15,23,42,0.9)'; g.strokeText(b.text, 0, 0)
    g.fillStyle = b.color; g.fillText(b.text, 0, 0)
    g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillText(b.text, 0, -2) // brillo
    g.fillStyle = b.color; g.fillText(b.text, 0, 1)
    if (b.sub) {
      g.font = `700 ${Math.round(b.size * 0.42)}px Fredoka, system-ui`
      g.lineWidth = 5; g.strokeText(b.sub, 0, b.size * 0.72)
      g.fillStyle = '#ffffff'; g.fillText(b.sub, 0, b.size * 0.72)
    }
    g.restore()
  })
  // destello
  if (J.flash > 0.01) { g.fillStyle = `rgba(${J.flashC},${J.flash})`; g.fillRect(0, 0, W, H) }
  // barrita del combo debajo del barrendero mientras puedes encadenar
  const c = J.combo, left = comboLeft(eng)
  if (c.n >= 2 && left > 0 && eng.s.scene !== 'base') {
    const x = W / 2, y = H / 2 + 74
    g.save()
    g.font = '800 15px Fredoka, system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
    g.lineWidth = 4; g.strokeStyle = 'rgba(15,23,42,0.9)'; g.strokeText(`×${c.n}`, x, y)
    g.fillStyle = COMBO_COLS[Math.min(COMBO_COLS.length - 1, Math.floor((c.n - 2) / 2))]; g.fillText(`×${c.n}`, x, y)
    g.fillStyle = 'rgba(15,23,42,0.7)'; g.fillRect(x - 20, y + 10, 40, 4)
    g.fillStyle = '#fde047'; g.fillRect(x - 20, y + 10, 40 * left, 4)
    g.restore()
  }
}
