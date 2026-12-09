// Estela de los vehículos en la superficie: los de ruedas levantan polvo y dejan marcas de neumático
// al girar fuerte o al correr; las naves dejan una estela de chispas de su color.

// vehículos que van por el suelo (ruedas o patines); el resto vuela
const GROUND = { scooter: 2, bike: 2, moto: 2, quad: 4, buggy: 4, sled: 4, icebreaker: 4, salamander: 4 }
// color de la estela de las naves
const GLOW = { hover: '167,139,250', jet: '34,211,238', super: '240,171,252', manta: '103,232,249', magmahover: '251,146,60', phoenix: '251,146,60', comet: '196,181,253', hive: '253,224,71', leviathan: '244,63,94', singularity: '232,121,249', lucky: '253,224,71' }

// Cuánto vas de lado (0 … 1) respecto al morro: al girar fuerte el morro va por detrás de la marcha
export function slide(pl, top) {
  const sp = Math.hypot(pl.vx || 0, pl.vy || 0)
  if (sp < top * 0.25) return 0
  const lat = Math.abs(-(pl.vx || 0) * Math.sin(pl.a) + (pl.vy || 0) * Math.cos(pl.a))
  return Math.min(1, lat / (sp + 1e-6))
}

// ---------------------------------------------------------------- estela
// eng.trail: puntos en el mundo { x, y, t, life, kind: 'dust' | 'mark' | 'glow', ... }
export function trailTick(eng, v, x, y, a, top, boost, dt) {
  const T = eng.trail || (eng.trail = [])
  for (const q of T) { q.t += dt; if (q.vx) { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 1 - dt * 3; q.vy *= 1 - dt * 3 } }
  for (let i = T.length - 1; i >= 0; i--) if (T[i].t >= T[i].life) T.splice(i, 1)
  if (!v.w) return
  const pl = eng.pl
  const sp = Math.hypot(pl.vx || 0, pl.vy || 0)
  const f = Math.min(1, sp / Math.max(1, top))
  if (f < 0.12) return
  const ux = Math.cos(a), uy = Math.sin(a), rx = -uy, ry = ux
  const rear = -Math.max(16, v.len * 0.55)
  if (GROUND[v.id]) {
    const wheels = GROUND[v.id] === 2 ? [0] : [-1, 1]
    const half = Math.min(19, 8 + v.w * 0.35)
    const sl = slide(pl, top)
    // polvo que levantan las ruedas (más cuanto más rápido y más si derrapas o vas a tope)
    eng.dustAcc = (eng.dustAcc || 0) + dt * (10 + 40 * f + 50 * sl) * (boost ? 1.6 : 1)
    while (eng.dustAcc >= 1 && T.length < 260) {
      eng.dustAcc--
      const s = wheels[(Math.random() * wheels.length) | 0] * half
      const back = 30 + Math.random() * 50
      T.push({ kind: 'dust', x: x + ux * rear + rx * s, y: y + uy * rear + ry * s, vx: -ux * back * f + (Math.random() - 0.5) * 40 + rx * s * sl * 2, vy: -uy * back * f + (Math.random() - 0.5) * 40 + ry * s * sl * 2, t: 0, life: 0.5 + Math.random() * 0.5, r: 3 + Math.random() * 4 + v.w * 0.08 })
    }
    // marcas de neumático: solo al derrapar o al acelerar fuerte
    if (sl > 0.22 || (boost && f > 0.6)) {
      for (const s of wheels) T.push({ kind: 'mark', x: x + ux * rear + rx * s * half, y: y + uy * rear + ry * s * half, a, t: 0, life: 2.2, w: GROUND[v.id] === 2 ? 3 : 4, k: Math.max(sl, 0.4) })
    }
  } else {
    const c = GLOW[v.id] || '125,211,252'
    eng.dustAcc = (eng.dustAcc || 0) + dt * (14 + 36 * f) * (boost ? 1.8 : 1)
    while (eng.dustAcc >= 1 && T.length < 260) {
      eng.dustAcc--
      const s = (Math.random() - 0.5) * v.len * 0.5
      T.push({ kind: 'glow', c, x: x + ux * (rear - 8) + rx * s, y: y + uy * (rear - 8) + ry * s, vx: -ux * 60 * f + (Math.random() - 0.5) * 30, vy: -uy * 60 * f + (Math.random() - 0.5) * 30, t: 0, life: 0.35 + Math.random() * 0.35, r: 2 + Math.random() * 3 + (boost ? 2 : 0) })
    }
  }
}

// Dibuja la estela (debajo del vehículo). toScreen = (x, y) → [sx, sy]
export function trailDraw(g, eng, toScreen) {
  const T = eng.trail
  if (!T?.length) return
  g.save()
  for (const q of T) {
    const [sx, sy] = toScreen(q.x, q.y)
    if (sx < -80 || sy < -80 || sx > eng.W + 80 || sy > eng.H + 80) continue
    const k = 1 - q.t / q.life
    if (q.kind === 'mark') {
      g.save(); g.translate(sx, sy); g.rotate(q.a)
      g.fillStyle = `rgba(15,23,42,${0.3 * k * q.k})`
      g.fillRect(-3, -q.w / 2, 7, q.w)
      g.restore()
    } else if (q.kind === 'dust') {
      g.fillStyle = `rgba(100,116,139,${0.38 * k})`
      g.beginPath(); g.arc(sx, sy, q.r * (1.6 - k * 0.6), 0, Math.PI * 2); g.fill()
    } else {
      g.fillStyle = `rgba(${q.c},${0.7 * k})`
      g.beginPath(); g.arc(sx, sy, q.r * (0.5 + k * 0.5), 0, Math.PI * 2); g.fill()
    }
  }
  g.restore()
}
