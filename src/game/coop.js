// Cooperativo: compañeros del barrendero (jugador 2, 3...).
// De momento el jugador 2 es local (mismo teclado): flechas para moverse y Enter para disparar.
// El jugador 1 sigue llevando la cámara; el compañero no puede salir de la pantalla.
// Comparten la partida: bidón, dinero, mejoras y vida.
import { stats } from './config'
import { WORLD_H, WORLD_W, mod, wrapD } from './map'
import { pushOut } from './boulders'
import { weapon } from './aliens'
import { BODY_R } from './player'
import { hasSkill } from './visitors'

export const MATE_EDGE = 40 // margen con el borde de la pantalla

// El compañero lleva otro traje para distinguirlo
export const mateSuit = (mySuit) => (mySuit === 'blue' ? 'orange' : 'blue')

export function makeMate(id = 2) {
  return { id, x: 0, y: 0, a: -Math.PI / 2, walk: 0, moving: false, tip: null, fireCd: 0, aimA: 0, hidden: true }
}

// ¿Está el compañero en juego? Solo en la superficie (ni en la base, ni en cuevas, ni contra el jefe final)
export const mateActive = (eng) => eng.s.scene === 'moon' && !eng.trans && !eng.final

export function updateMate(eng, m, dt) {
  const s = eng.s
  if (!mateActive(eng)) { m.hidden = true; m.moving = false; return }
  if (m.hidden) {
    // reaparece al lado del jugador 1
    m.hidden = false
    m.x = mod(s.px + 45, WORLD_W)
    m.y = mod(s.py + 30, WORLD_H)
    m.tip = null
  }
  const K = eng.keys
  const dx = (K.has('p2right') ? 1 : 0) - (K.has('p2left') ? 1 : 0)
  const dy = (K.has('p2down') ? 1 : 0) - (K.has('p2up') ? 1 : 0)
  m.moving = !eng.paused && !!(dx || dy)
  if (m.moving) {
    let d = Math.atan2(dy, dx) - m.a
    d = Math.atan2(Math.sin(d), Math.cos(d))
    m.a += d * Math.min(1, dt * 11)
    const len = Math.hypot(dx, dy)
    const v = eng.vehicle().v * (eng.buffs.turbo ? 1.5 : 1) * (hasSkill(s, 'speed') ? 1.12 : 1) * eng.speedMul * dt
    m.walk += dt * 12
    const [nx, ny, rock] = pushOut(m.x + (dx / len) * v, m.y + (dy / len) * v, BODY_R + 2)
    if (rock && rock.b.mineral !== 'stone') eng.mine(rock, dt)
    const [qx, qy] = eng.pushSites(nx, ny, BODY_R + 2)
    m.x = mod(qx, WORLD_W)
    m.y = mod(qy, WORLD_H)
  }
  // atado a la pantalla del jugador 1 (si te alejas, lo arrastras)
  const mx = eng.W / 2 - MATE_EDGE, my = eng.H / 2 - MATE_EDGE
  const ox = Math.max(-mx, Math.min(mx, wrapD(m.x - s.px, WORLD_W)))
  const oy = Math.max(-my, Math.min(my, wrapD(m.y - s.py, WORLD_H)))
  m.x = mod(s.px + ox, WORLD_W)
  m.y = mod(s.py + oy, WORLD_H)
  sweepMate(eng, m)
  fireMate(eng, m, dt)
}

// Dónde está la herramienta del compañero (siempre a pie)
export function mateTip(eng, m) {
  const r = eng.toolRadius()
  const fx = Math.cos(m.a), fy = Math.sin(m.a)
  const reach = BODY_R + 6 + r
  const sway = m.moving ? Math.sin(m.walk * 0.5) * Math.max(4, r * 0.7) : 0
  return { x: m.x + fx * reach - fy * sway, y: m.y + fy * reach + fx * sway }
}

// Barre con su herramienta; el polvo va al bidón compartido
function sweepMate(eng, m) {
  const tip = mateTip(eng, m)
  const r = eng.toolRadius()
  if (m.tip && m.moving) {
    const fx = tip.x - wrapD(tip.x - m.tip.x, WORLD_W), fy = tip.y - wrapD(tip.y - m.tip.y, WORLD_H)
    const got = eng.sweepLine(fx, fy, tip.x, tip.y, r, stats.power(eng.s.lv.power))
    if (got > 0) eng.s.total += got
    if (got > 0.02 && eng.particles.length < 160)
      for (let k = 0; k < Math.min(3, Math.ceil(got * 4)); k++)
        eng.particles.push({ x0: tip.x + (Math.random() - 0.5) * r, y0: tip.y + (Math.random() - 0.5) * r, t: 0, d: 0.45 + Math.random() * 0.3, arc: (Math.random() - 0.5) * 60, s: 1.5 + Math.random() * 1.5, mate: m })
  }
  m.tip = tip
}

// Dispara (Enter) al enemigo más cercano con la misma arma
function fireMate(eng, m, dt) {
  const gun = weapon(eng.s.lv.gun)
  m.fireCd -= dt
  let target = null, best = 700
  for (const e of eng.enemies) {
    const ex = wrapD(e.x - m.x, WORLD_W), ey = wrapD(e.y - m.y, WORLD_H)
    const d = Math.hypot(ex, ey)
    if (d < best) { best = d; target = Math.atan2(ey, ex) }
  }
  m.aimA = target ?? m.a
  if (gun.dmg <= 0 || eng.paused || !eng.keys.has('p2fire') || m.fireCd > 0) return
  m.fireCd = 1 / gun.rate
  for (let i = 0; i < gun.shots; i++) {
    const a = m.aimA + (gun.shots > 1 ? (i / (gun.shots - 1) - 0.5) * gun.spread * 2 : 0)
    eng.bullets.push({ x: m.x + Math.cos(a) * 20, y: m.y + Math.sin(a) * 20, a, life: 1.1, dmg: gun.dmg, pierce: gun.pierce, hits: new Set(), color: gun.color, speed: gun.speed })
  }
}

// Jugadores en la superficie (a por quién van los enemigos): el 1 y los compañeros visibles
export function moonPlayers(eng) {
  const out = [{ x: eng.s.px, y: eng.s.py }]
  if (eng.s.scene === 'moon') for (const m of eng.mates) if (!m.hidden) out.push(m)
  return out
}

