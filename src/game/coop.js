// Cooperativo: compañeros del barrendero (jugador 2, 3...).
// - Local (mismo teclado): flechas para moverse y Enter para disparar; no puede salir de la pantalla del jugador 1.
// - Online (remote): lo mueve otro navegador (ver online.js); aquí solo se barre, se pica y se dispara por él.
// Comparten la partida: bidón, dinero, mejoras y vida.
import { stats } from './config'
import { WORLD_H, WORLD_W, mod, wrapD } from './map'
import { pushOut } from './boulders'
import { fx, gunOf } from './skills'
import { BODY_R } from './player'
import { hasSkill } from './visitors'
import { rideIdx } from './vehicles'
import { snowK } from './ice'

export const MATE_EDGE = 40 // margen con el borde de la pantalla (compañero local)

// Traje de cada jugador: el 1 lleva el suyo; los demás, uno distinto para que se distingan
const MATE_SUITS = ['blue', 'orange', 'green', 'pink', 'purple']
export function playerSuit(id, hostSuit) {
  if (id === 1) return hostSuit
  const list = MATE_SUITS.filter((x) => x !== hostSuit)
  return list[(id - 2) % list.length]
}

export function makeMate(id = 2) {
  return { id, x: 0, y: 0, a: -Math.PI / 2, walk: 0, moving: false, tip: null, fireCd: 0, aimA: 0, hidden: true }
}

// Número libre más bajo para un jugador nuevo (el 1 es siempre el anfitrión)
export function freeId(mates) {
  const used = new Set(mates.map((m) => m.id))
  let id = 2
  while (used.has(id)) id++
  return id
}

// ¿Están los compañeros en juego? Solo en la superficie (ni en la base ni en cuevas). Contra el jefe
// final también luchan (el local comparte tu vida: si te derriban, a él también)
export const mateActive = (eng) => eng.s.scene === 'moon' && !eng.trans && !eng.down

export function updateMate(eng, m, dt) {
  if (m.remote) return updateRemote(eng, m, dt)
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
    // contra el jefe final, a pie como todos
    const v = (eng.final ? 210 : eng.vehicle().v * (eng.buffs.turbo ? 1.5 : 1) * (hasSkill(s, 'speed') ? 1.12 : 1)) * fx.stride(s) * eng.speedMul * dt
    m.walk += dt * 12
    const [nx, ny, rock] = pushOut(m.x + (dx / len) * v, m.y + (dy / len) * v, BODY_R + 2)
    if (rock && rock.b.mineral !== 'stone' && !eng.final) eng.mine(rock, dt)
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
  if (eng.final) keepInArena(eng, m) // contra el jefe final: dentro de la arena y sin barrer
  else sweepMate(eng, m)
  m.aimA = nearestAim(eng, m) ?? m.a
  fireMate(eng, m, dt, K.has('p2fire'))
}

// Compañero online: su navegador manda dónde está y qué hace; aquí se barre, se pica y se dispara por él.
// Va por su cuenta: puede estar en la superficie aunque el anfitrión esté dentro de la base o de una cueva
const INPUT_GAP = 1 / 20 // s entre mensajes del invitado (como INPUT_EVERY en online.js)

function updateRemote(eng, m, dt) {
  const inp = m.input
  const loc = inp?.loc ?? 'moon'
  if (loc !== m.loc) m.vx = m.vy = m.vix = m.viy = null // ha cambiado de sitio: sin deslizarse
  m.loc = loc
  if (inp) {
    // los mensajes llegan a tirones (y más con alguien lejos): con la velocidad de los dos últimos
    // se adivina dónde va entre mensaje y mensaje, y se dibuja suave hacia ahí (sin teletransportes)
    const now = performance.now() / 1000
    if (inp !== m.lastInp) {
      const prev = m.lastInp
      if (prev && prev.loc === inp.loc && inp.moving) {
        const cap = 4000
        m.ivx = Math.max(-cap, Math.min(cap, wrapD(inp.x - prev.x, WORLD_W) / INPUT_GAP))
        m.ivy = Math.max(-cap, Math.min(cap, wrapD(inp.y - prev.y, WORLD_H) / INPUT_GAP))
      } else m.ivx = m.ivy = 0
      m.lastInp = inp
      m.inT = now
    }
    const age = Math.min(0.25, now - (m.inT ?? now))
    const gx = mod(inp.x + (m.ivx || 0) * age, WORLD_W), gy = mod(inp.y + (m.ivy || 0) * age, WORLD_H)
    // se dibuja suave entre mensaje y mensaje, y las piernas se mueven aquí (no a saltos)
    if (m.moving) m.walk += dt * 11
    let da = inp.a - m.a
    da = Math.atan2(Math.sin(da), Math.cos(da))
    m.a += da * Math.min(1, dt * 14)
    if (loc === 'base') follow(m, 'vix', 'viy', gx, gy, dt)
    else follow(m, 'vx', 'vy', gx, gy, dt)
  }
  if (m.loc === 'base') { m.ix = inp.x; m.iy = inp.y; m.moving = inp.moving; m.fill = m.p.bucket / eng.capacity(m.p) }
  // en una cueva: x, y son las de la cueva (los disparos y los golpes los lleva la cueva, ver updateCombat)
  if (inp && m.loc.startsWith('cave:')) {
    Object.assign(m, { hidden: true, x: inp.x, y: inp.y, moving: inp.moving, aimA: inp.aimA, tip: null, brush: null, fill: m.p.bucket / eng.capacity(m.p) })
    return
  }
  if (!inp || m.loc !== 'moon' || m.down) { m.hidden = true; if (m.loc !== 'base') m.moving = false; m.tip = m.brush = null; return }
  if (m.dead) { m.moving = false; m.tip = m.brush = null; return } // muerto: quieto hasta Reaparecer
  if (m.hidden) { m.hidden = false; m.tip = null }
  m.x = inp.x; m.y = inp.y; m.moving = inp.moving; m.aimA = inp.aimA
  // contra el jefe final: solo dispara (su navegador le mantiene dentro de la arena)
  if (eng.final) { m.tip = m.brush = null; if (eng.s.scene === 'moon' && !eng.trans) fireMate(eng, m, dt, inp.fire); return }
  if (m.moving) {
    // empujando contra una roca con mineral: la pica (la roca está justo delante)
    // (con el mismo radio con el que choca él, que depende de su vehículo, y un poco más: se para justo en el borde)
    const pr = BODY_R + 2 + eng.vehicle(m.p).w * 0.4
    const [, , rock] = pushOut(m.x + Math.cos(m.a) * 6, m.y + Math.sin(m.a) * 6, pr + 3)
    if (rock && rock.b.mineral !== 'stone') eng.mine(rock, dt, m.p ?? eng.s)
  }
  sweepMate(eng, m)
  // con el anfitrión dentro, fuera no hay combate (la superficie está en calma)
  if (eng.s.scene === 'moon' && !eng.trans) fireMate(eng, m, dt, inp.fire)
}

// Posición para dibujar (kx, ky) que sigue suave a la de verdad (x, y); si da un salto grande, salta
function follow(m, kx, ky, x, y, dt) {
  const dx = wrapD(x - (m[kx] ?? x), WORLD_W), dy = wrapD(y - (m[ky] ?? y), WORLD_H)
  if (m[kx] == null || Math.hypot(dx, dy) > 1500) { m[kx] = x; m[ky] = y; return } // solo salta si de verdad se ha teletransportado
  const f = Math.min(1, dt * 12)
  m[kx] = mod(m[kx] + dx * f, WORLD_W)
  m[ky] = mod(m[ky] + dy * f, WORLD_H)
}

// Dónde está la herramienta de un compañero (siempre a pie)
export function mateTip(eng, m, r = eng.toolRadius()) {
  const fx = Math.cos(m.a), fy = Math.sin(m.a)
  const reach = BODY_R + 6 + r
  const sway = m.moving ? Math.sin(m.walk * 0.5) * Math.max(4, r * 0.7) : 0
  return { x: m.x + fx * reach - fy * sway, y: m.y + fy * reach + fx * sway }
}

// ¿Está disparando? (entonces lleva la herramienta guardada a la espalda y no barre con ella)
export function mateShooting(eng, m) {
  return performance.now() - (m.shotAt ?? -1e9) < 650 || !!m.input?.fire || (!m.remote && eng.keys.has('p2fire'))
}

// Barre con su herramienta (y el cepillo de su vehículo, si es online). El polvo va a su bidón:
// el de la partida (compañero local) o el suyo (invitado online, m.p)
function sweepMate(eng, m) {
  const p = m.p ?? eng.s
  const r = eng.toolRadius(p), pow = stats.power(p.lv.power) * snowK(eng.s.moon, p) // nieve compacta (Luna Glacial)
  const inp = m.remote ? m.input : null
  const tip = inp?.tip ?? mateTip(eng, m, r) // el invitado manda dónde lleva la herramienta
  const brush = inp?.brush ?? null
  const far = (a, b) => Math.hypot(wrapD(a.x - b.x, WORLD_W), wrapD(a.y - b.y, WORLD_H)) > 300
  // si ha dado un salto grande (se ha cortado la conexión un momento…), no se barre la línea entera
  if (m.tip && far(tip, m.tip)) m.tip = null
  if (m.brush && (!brush || far(brush, m.brush))) m.brush = null
  const line = (prev, now, rr) => eng.sweepLine(now.x - wrapD(now.x - prev.x, WORLD_W), now.y - wrapD(now.y - prev.y, WORLD_H), now.x, now.y, rr, pow, p)
  if (m.moving && m.brush && brush) { const got = line(m.brush, brush, eng.vehicle(p).w); if (got > 0) p.total += got }
  m.brush = brush
  // naves de luna del invitado: cepillos de más y drones
  if (m.remote && m.p) {
    const ex = eng.extraBrushes(rideIdx(p), m.x, m.y, m.a ?? 0)
    ex.forEach((b, k) => { const q = m.extraP?.[k]; if (q && !far(q, b) && (m.moving || b.orbit)) { const got = line(q, b, b.r); if (got > 0) p.total += got } })
    m.extraP = ex
  }
  if (mateShooting(eng, m) && gunOf(p).dmg > 0) { m.tip = null; return } // disparando: herramienta guardada
  if (m.tip && m.moving) {
    const got = line(m.tip, tip, r)
    if (got > 0) p.total += got
    if (got > 0.02 && eng.particles.length < 160)
      for (let k = 0; k < Math.min(3, Math.ceil(got * 4)); k++)
        eng.particles.push({ x0: tip.x + (Math.random() - 0.5) * r, y0: tip.y + (Math.random() - 0.5) * r, t: 0, d: 0.45 + Math.random() * 0.3, arc: (Math.random() - 0.5) * 60, s: 1.5 + Math.random() * 1.5, mate: m })
  }
  m.tip = tip
}

// Que no se salga de la arena del jefe final
export function keepInArena(eng, m) {
  const F = eng.final, A = eng.arena
  if (!F || !A) return
  const lx = wrapD(m.x - A.x, WORLD_W), ly = wrapD(m.y - A.y, WORLD_H), d = Math.hypot(lx, ly), max = F.R - BODY_R - 6
  if (d > max) { m.x = mod(A.x + (lx / d) * max, WORLD_W); m.y = mod(A.y + (ly / d) * max, WORLD_H) }
}

// Ángulo hacia el enemigo más cercano (a menos de 700 px), o null (contra el jefe final, también él)
// ¿Hay un enemigo a menos de R de p? (entonces se saca el arma y se le apunta aunque no dispares)
export const foeNear = (eng, p, R = 450) => {
  const all = [...eng.enemies, ...(eng.boss ? [eng.boss] : [])]
  for (const e of all) if (Math.hypot(wrapD(e.x - p.x, WORLD_W), wrapD(e.y - p.y, WORLD_H)) < R) return true
  return false
}

export function nearestAim(eng, p) {
  let target = null, best = 700
  const all = [...eng.enemies, ...(eng.boss ? [eng.boss] : []), ...(eng.final?.state === 'fight' && eng.arena ? [eng.finalWorld()] : [])]
  for (const e of all) {
    const ex = wrapD(e.x - p.x, WORLD_W), ey = wrapD(e.y - p.y, WORLD_H)
    const d = Math.hypot(ex, ey)
    if (d < best) { best = d; target = Math.atan2(ey, ex) }
  }
  return target
}

// Dispara hacia m.aimA con su arma (la de la partida si es local); las monedas de lo que derribe son para él
export function fireMate(eng, m, dt, want) {
  const p = m.p ?? eng.s
  const gun = gunOf(p)
  m.fireCd -= dt
  if (gun.dmg <= 0 || (!m.remote && eng.paused) || !want || m.fireCd > 0) return // el invitado tiene su propia pausa
  m.fireCd = 1 / gun.rate
  m.shotAt = performance.now() // para que se le vea sacar el arma, apuntar y el fogonazo
  for (let i = 0; i < gun.shots; i++) {
    const a = m.aimA + (gun.shots > 1 ? (i / (gun.shots - 1) - 0.5) * gun.spread * 2 : 0)
    eng.bullets.push({ x: m.x + Math.cos(a) * 20, y: m.y + Math.sin(a) * 20, sx: m.x, sy: m.y, a, heat: gun.heat, freeze: gun.freeze, splash: gun.splash,

      life: gun.life ?? 1.1, dmg: gun.dmg, pierce: gun.pierce, hits: new Set(), color: gun.color, speed: gun.speed, owner: p, crit: fx.crit(p) })
  }
}

// Jugadores en la superficie (a por quién van los enemigos): el 1 y los compañeros visibles
export function moonPlayers(eng) {
  const out = [{ host: true, x: eng.s.px, y: eng.s.py }]
  if (eng.s.scene === 'moon') for (const m of eng.mates) if (!m.hidden) out.push(m)
  return out
}

// ---- Contador del equipo (cooperativo): kg barridos entre todos los de la partida
// Lo lleva el anfitrión en su partida (s.teamKg, se guarda) y se lo manda a los invitados en cada foto.
// Cuenta lo que barre cada uno (su total sube) y los robots; al llegar a cada meta, monedas para todos.
export const teamGoal = (i) => 1000 * 5 ** i // 1 000, 5 000, 25 000, 125 000… kg

export function tickTeam(eng, onGoal) {
  const s = eng.s
  s.teamKg ??= 0
  s.teamGoal ??= 0
  const last = (eng.teamLast ??= new Map())
  const now = new Map([[1, s.total]])
  for (const m of eng.mates) if (m.p) now.set(m.id, m.p.total) // invitados online (los locales comparten tu bidón y tu total)
  // solo cuenta si de verdad hay equipo: tú solo, el contador no corre
  if (eng.party() < 2) { eng.teamLast = now; return }
  for (const [id, tot] of now) {
    const prev = last.get(id)
    if (prev != null && tot > prev) s.teamKg += tot - prev // quien entra a media partida no suma lo que traía
  }
  eng.teamLast = now
  while (s.teamKg >= teamGoal(s.teamGoal)) {
    const g = teamGoal(s.teamGoal)
    const coins = Math.floor(g * 0.1 * eng.price())
    s.coins += coins
    for (const m of eng.mates) if (m.p) m.p.coins += coins
    s.teamGoal++
    s.teamCoins = coins // lo último que dio una meta (los invitados lo enseñan en su aviso)
    onGoal?.(g, coins)
  }
}
