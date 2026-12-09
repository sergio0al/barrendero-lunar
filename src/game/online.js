// Cooperativo online (PeerJS).
// - El anfitrión ejecuta el juego de verdad (su partida) y unas 15 veces por segundo manda a cada invitado
//   lo que pasa: jugadores, enemigos, disparos, cristales, robots, dinero y los trozos de polvo que cambian.
// - El invitado mueve a su barrendero al instante en su pantalla (y barre "de mentira" para que se vea ya);
//   manda al anfitrión dónde está y si dispara, y el anfitrión barre, pica y dispara por él.
// - Cada invitado trae su "ficha" (dinero, bidón, vida, mejoras, traje) de su propia partida: lo que gana
//   es suyo. El anfitrión la lleva mientras juega (mate.p) y se la devuelve en cada foto para que la guarde.
import { Engine, FIGHT, SPAWN } from './engine'
import { CAVES, MOUTH_R, caveWalk } from './cave'
import { doorXY } from './sites'
import { ENTRY, ROOMS, ROOM_COST, lockedDoorNear, machineNear, nearDesk, nearWheel, padAt, setUnlocked } from './interior'
import { rideIdx } from './vehicles'
import { wheelPrompt } from './roulette'
import { MACHINES } from './structures'
import { cueStep, makeCrew } from './crew'
import { fx, gunOf, migrateSkills } from './skills'
import { sfx } from './audio'
import { tickSweepFx } from './sweepfx'
import { LOST_TALK, hasSkill, visitorById } from './visitors'
import { hostRoom, joinRoom } from './net'
import { fireMate, foeNear, freeId, makeMate, nearestAim, playerSuit, teamGoal } from './coop'
import { t } from '../i18n'
import { LAVA_TALK, finalView } from './finalboss'
import { LOCKERS } from './research'
import { glide, hasGrip, iceMove, isIce, migrateIce } from './ice'
import { driveMove, trailTick } from './drive'
import { migrateVolc } from './volcano'
import { CELL, fmt, goal, newState, stats } from './config'
import { GUEST_BUYS, buildSuper, buyRoom, payBay } from './shop'
import { BIG, WORLD_H, WORLD_W, ZH, ZONES, ZW, decode, encode, mod, wrapD, zoneAt, zoneDist, setMapSize, sizeOf } from './map'
import { mineralById, pushOut, setMined, setWorldSeed } from './boulders'
import { BODY_R } from './player'

const COLS = ZW / CELL
const ROWS = ZH / CELL
export const MAX_GUESTS = 3
const SNAP_EVERY = 1 / 15 // s entre fotos del anfitrión
const STATE_EVERY = 1 // s entre copias de la partida entera
const INPUT_EVERY = 1 / 20 // s entre mensajes del invitado
// datos de la partida que son de cada uno (no se copian del anfitrión)
const OWN = ['px', 'py', 'ix', 'iy', 'scene', 'sector', 'cave', 'cx', 'cy', 'tut', 'tips', 'savedAt']
// la ficha de cada jugador: lo que es suyo aunque juegue en la Luna de otro
export const WALLET = ['bucket', 'coins', 'hp', 'total', 'lv', 'suit', 'suits', 'superShip', 'goal', 'parts', 'spins', 'spinT', 'lucky', 'iceV', 'volcV', 'phoenixUsed'] // parts: piezas de la nave (cada uno las suyas)
export function walletOf(s) {
  const base = newState()
  const w = {}
  for (const k of WALLET) w[k] = s?.[k] ?? base[k]
  w.lv = migrateSkills({ ...base.lv, ...(s?.lv ?? {}) })
  migrateIce(w) // Luna Glacial: sube los niveles de herramienta, arma y nave por lo nuevo que se ha metido en medio
  migrateVolc(w) // Luna Volcánica: igual, con 3 puestos más

  w.hp ??= 100
  w.goal ??= 0
  w.parts = [...(w.parts ?? [])]
  return plain(w)
}

const plain = (o) => JSON.parse(JSON.stringify(o)) // sin undefined, Set… (para mandarlo)
const off = (p, tip) => (tip ? [wrapD(tip.x - p.x, WORLD_W), wrapD(tip.y - p.y, WORLD_H)] : null)
// Cómo se ve un jugador: dónde está, hacia dónde mira, su equipo, su traje y dónde lleva la herramienta
const pose = (id, p, extra) => ({ id, x: p.x, y: p.y, a: p.a, walk: p.walk, moving: p.moving, aimA: p.aimA, arm: !!p.arm, ...extra })
const look = (p) => ({ size: p.lv.size, gun: p.lv.gun || 0, veh: rideIdx(p) })
const NOFIGHT = { crystals: [], enemies: [], bullets: [], orbs: [], blasts: [], floats: [], boss: null, rings: [], marks: [], bossDeath: null, dropAt: null }
// de 'cave:3' / 'cave:station' a la cueva (3 / 'station')
// lo que hay en la Luna mientras se juega en ella (sin ti: ver keepMoon / tickMoon)
const MOON = ['enemies', 'bullets', 'orbs', 'rings', 'marks', 'blasts', 'floats', 'crystals']
const caveId = (loc) => { const v = loc.slice(5); return v === 'station' ? v : Number(v) }

// Junta rectángulos que se solapan (o casi) para mandar menos trozos
function mergeRects(list) {
  const out = list.map((r) => [...r])
  let merged = true
  while (merged && out.length > 1) {
    merged = false
    for (let a = 0; a < out.length && !merged; a++)
      for (let b = a + 1; b < out.length; b++) {
        const A = out[a], B = out[b]
        const u = [Math.min(A[0], B[0]), Math.min(A[1], B[1]), Math.max(A[2], B[2]), Math.max(A[3], B[3])]
        const area = (r) => (r[2] - r[0] + 1) * (r[3] - r[1] + 1)
        if (area(u) <= area(A) + area(B) + 200) { out[a] = u; out.splice(b, 1); merged = true; break }
      }
  }
  return out
}

// =================== anfitrión ===================
export class HostLink {
  constructor(eng, { onCode, onChange, onError }) {
    this.eng = eng
    this.guests = new Map() // conexión → { conn, id, mate, sent: mini-zonas que ya tiene }
    this.snapT = 0
    this.stateT = 0
    this.seq = 0
    this.moon = eng.s.moon
    this.moonInst = null // la Luna cuando tú estás dentro de algún sitio y fuera quedan invitados
    this.away = new Map() // token → { mate, t }: los que se acaban de ir (si vuelven en 2 min, recuperan su ficha)
    this.caves = new Map() // 'cave:<id>' → cueva con invitados en la que no estás tú (FIGHT)
    eng.net = this
    eng.dustRects = new Map()
    eng.dustClears = new Set()
    this.onChange = onChange
    this.room = hostRoom({
      onReady: (code) => onCode(code),
      onJoin: () => this.guests.size < MAX_GUESTS, // entra de verdad al mandar su ficha («hello»)
      onLeave: (conn) => this.leave(conn),
      onData: (conn, d) => this.data(conn, d),
      onError,
    })
  }

  data(conn, d) {
    const g = this.guests.get(conn)
    if (!g) { if (d?.t === 'hello') this.join(conn, d.p, d.token); return }
    const e = this.eng, p = g.mate.p
    g.seen = performance.now()
    if (d.t === 'in') g.mate.input = d
    else if (d.t === 'chest') this.chest(g, d.k)
    else if (d.t === 'locker') this.locker(g, d.i)
    else if (d.t === 'power') this.power(g)
    else if (d.t === 'spin') e.spinWheel(p) // ruleta de la base: el premio lo elige el anfitrión (y se lo paga a él)
    else if (d.t === 'final') this.wakeFinal(g)
    else if (d.t === 'quest') { const msg = e.questAct(p, d.act); if (msg) e.tell(p, msg) } // sus misiones (son suyas)
    else if (d.t === 'respawn') { const m = g.mate; if (m.dead) { m.dead = false; p.hp = e.maxHp(p); m.deaths = (m.deaths ?? 0) + 1 } } // Reaparecer: a la base
    else if (d.t === 'lost') e.followLost(g.mate) // le pide al astronauta perdido que le siga
    else if (d.t === 'bye') { this.leave(conn); setTimeout(() => conn.close(), 100) } // se ha ido (cierra o recarga la página)
    else if (d.t === 'heal') {
      p.hp = e.maxHp(p) // placa de curar de la base
    } else if (d.t === 'buy') {
      // lo de la partida (robots, salas, piezas de la nave) lo paga él, pero se queda en la partida
      const world = {
        bay: () => payBay(e.s, d.id, p),
        super: () => buildSuper(p, p.parts),
        room: () => {
          const r = buyRoom(e.s, d.id, p)
          if (r !== null) {
            const name = ROOMS.find((x) => x.id === d.id)?.name ?? d.id
            e.notices.push(`El jugador ${g.id} ha abierto ${name}`)
            e.tell(p, `¡Has abierto ${name} para todos! (-${fmt(ROOM_COST[d.id])})`)
          }
          return r
        },
      }[d.kind]
      const fn = GUEST_BUYS[d.kind]
      const msg = world ? world() : fn ? fn(p, d.id, e.s.moon) : null
      if (msg) e.tell(p, msg)
      g.mate.suit = this.suitOf(g.mate) // por si se ha cambiado de traje
    }
  }

  // El invitado abre un cofre (con E) en la cueva en la que está: cobra él
  chest(g, k) {
    const e = this.eng, m = g.mate, s = e.s
    if (!m.loc?.startsWith('cave:')) return
    const open = () => {
      const c = e.cave?.chests[k]
      if (c && Math.hypot(m.x - c.x, m.y - c.y) < 90) e.openChest(k, m.p)
    }
    if (e.loc() === m.loc) return open()
    // en una cueva en la que no estás tú: se abre en la copia de esa cueva
    const inst = this.caves.get(m.loc)
    if (!inst) return
    const scene = s.scene, cave = s.cave, cv = e.cave, fl = e.floats
    s.scene = 'cave'; s.cave = inst.id; e.cave = inst.cave; e.floats = inst.floats
    try { open() } finally { inst.floats = e.floats; s.scene = scene; s.cave = cave; e.cave = cv; e.floats = fl }
  }

  // El invitado ha rebuscado en una taquilla de la estación (la vacía el anfitrión y le paga a él)
  locker(g, i) {
    const e = this.eng, m = g.mate, s = e.s, l = LOCKERS[i]
    if (m.loc !== 'cave:station' || !l || Math.hypot(m.x - (l.x + l.w / 2), m.y - (l.y + l.h)) > 90) return
    if (e.loc() === m.loc) return e.lootLocker(i, m.p)
    // estás en otro sitio: el «+monedas» va a la copia de la estación en la que está él
    const inst = this.caves.get(m.loc)
    const fl = e.floats
    if (inst) e.floats = inst.floats
    try { e.lootLocker(i, m.p) } finally { if (inst) { inst.floats = e.floats; e.floats = fl } }
  }

  // El invitado reactiva la sala de control de la estación (con los robots de su copia de la estación)
  power(g) {
    const e = this.eng, m = g.mate, s = e.s
    if (s.stationOn || m.loc !== 'cave:station') return
    if (e.loc() === m.loc) {
      const k = e.cave.control
      if (Math.abs(m.x - k.x) < 170 && m.y > k.y - 20 && m.y - k.y < 130) e.powerStation(m.p)
      return
    }
    const inst = this.caves.get(m.loc)
    if (!inst) return
    const k = inst.cave.control
    if (!(Math.abs(m.x - k.x) < 170 && m.y > k.y - 20 && m.y - k.y < 130)) return
    const saved = {}, scene = s.scene, cave = s.cave
    for (const f of FIGHT) { saved[f] = e[f]; e[f] = inst[f] }
    s.scene = 'cave'; s.cave = 'station'
    try { e.powerStation(m.p) } finally {
      for (const f of FIGHT) { inst[f] = e[f]; e[f] = saved[f] }
      s.scene = scene; s.cave = cave
    }
  }

  // El invitado ha pulsado E junto a la piedra de lava: sale el Núcleo Lunar para todos
  // (la pelea la lleva tu partida, así que tú tienes que estar en la superficie)
  wakeFinal(g) {
    const e = this.eng, s = e.s, m = g.mate, L = s.lavaRock
    if (!L || e.final || m.loc !== 'moon' || Math.hypot(wrapD(m.x - L.x, WORLD_W), wrapD(m.y - L.y, WORLD_H)) > 200) return
    // si el anfitrión está dentro de la base (o entrando/saliendo), sale y aparece en la pelea con los demás
    if (s.scene === 'base' || (e.trans && (e.trans.kind === 'enter' || e.trans.kind === 'exit'))) { e.trans = null; if (s.scene === 'base') e.exitBase() }
    if (s.scene !== 'moon' || e.trans) { e.tell(m.p, 'El anfitrión tiene que salir de la cueva para despertar al Núcleo Lunar'); e.notices.push(`El jugador ${g.id} quiere luchar contra el Núcleo Lunar: sal de la cueva`); return }
    e.notices.push(`¡El jugador ${g.id} ha despertado al Núcleo Lunar!`)
    e.startFinal()
  }

  // token: el mismo navegador aunque recargue la página. Si vuelve antes de que se note que se fue,
  // recupera su sitio (su número, su dinero, su bidón…) en vez de quedar un fantasma y entrar como otro
  join(conn, wallet, token) {
    const e = this.eng
    const old = token && [...this.guests.values()].find((g) => g.token === token)
    if (old) {
      this.guests.delete(old.conn)
      try { old.conn.close() } catch { /* ya cerrada */ }
    } else if (this.guests.size >= MAX_GUESTS) { conn.send({ t: 'full' }); return }
    let mate = old?.mate
    const back = !old && token && this.away.get(token)
    if (back && performance.now() - back.t < 120000 && !e.mates.some((m) => m.id === back.mate.id)) {
      mate = back.mate // vuelve con su ficha y su número
      e.mates.push(mate)
    }
    if (token) this.away.delete(token)
    if (!mate) {
      mate = makeMate(freeId(e.mates))
      mate.remote = true
      mate.p = walletOf(wallet)
      mate.suit = this.suitOf(mate)
      e.mates.push(mate)
    }
    mate.input = null
    const id = mate.id
    this.guests.set(conn, { conn, id, mate, token, sent: new Set(), seen: performance.now() })
    conn.send({ t: 'welcome', id, deaths: mate.deaths ?? 0, s: this.state(), mapSize: e.s.mapSize, seed: e.s.seed ?? 0, at: [e.s.px, e.s.py], zoneClean: [...e.zoneClean] })
    e.notices.push(old || back ? `El jugador ${id} ha vuelto` : `¡Se ha unido el jugador ${id}!`)
    this.onChange(this.guests.size)
  }

  // Su traje; si es el mismo que el del anfitrión, otro para distinguirlos
  suitOf(m) {
    const host = this.eng.s.suit
    return m.p.suit && m.p.suit !== host ? m.p.suit : playerSuit(m.id, host)
  }

  // Sector limpio: cada invitado cobra la recompensa entera en su ficha
  zoneDone(reward) {
    for (const g of this.guests.values()) {
      g.mate.p.coins += reward
      this.eng.tell(g.mate.p, `¡Mini-zona limpia! +${Math.floor(reward)} monedas`)
    }
  }

  leave(conn) {
    const g = this.guests.get(conn)
    if (!g) return
    this.guests.delete(conn)
    this.eng.mates = this.eng.mates.filter((m) => m !== g.mate)
    if (g.token) this.away.set(g.token, { mate: g.mate, t: performance.now() })
    this.eng.notices.push(`El jugador ${g.id} se ha ido`)
    this.onChange(this.guests.size)
  }

  close() {
    for (const g of this.guests.values()) try { g.conn.send({ t: 'bye' }) } catch { /* ya cerrada */ }
    setTimeout(() => this.room.close(), 300) // que llegue el «adiós» antes de cortar
    const e = this.eng
    e.mates = e.mates.filter((m) => !m.remote)
    e.net = null
    e.dustRects = null
    e.dustClears = null
  }

  // ---- cuevas: cada uno entra por su cuenta; los que están en la misma ven lo mismo ----
  // Tú entras en una cueva: si hay invitados dentro, te llevas la suya (con sus enemigos y su jefe)
  takeCave(id) {
    const inst = this.caves.get('cave:' + id)
    this.caves.delete('cave:' + id)
    return inst
  }

  // Tú sales de una cueva: si se quedan invitados dentro, la cueva sigue tal cual
  keepCave(id) {
    const e = this.eng
    if (!e.mates.some((m) => m.p && m.loc === 'cave:' + id)) return
    const inst = { id }
    for (const k of FIGHT) inst[k] = e[k]
    inst.blasts = e.blasts.filter((b) => b.cave)
    inst.floats = e.floats.filter((f) => f.cave)
    this.caves.set('cave:' + id, inst)
  }

  // Mueve las cuevas en las que hay invitados y no estás tú
  tickCaves(dt) {
    const e = this.eng, s = e.s
    if (e.final) return
    this.tickMoon(dt)
    const mine = s.scene === 'cave' ? 'cave:' + s.cave : null
    const want = new Set()
    for (const m of e.mates) if (m.p && m.input && m.loc?.startsWith('cave:') && m.loc !== mine) want.add(m.loc)
    for (const key of this.caves.keys()) if (!want.has(key)) this.caves.delete(key) // se han ido todos
    for (const key of want) {
      let inst = this.caves.get(key)
      if (!inst) { inst = e.newCave(caveId(key)); this.caves.set(key, inst) }
      this.runCave(inst, dt)
    }
  }

  // Se cambian un momento las cosas de tu escena por las de esa cueva, se mueven y se devuelven
  runCave(inst, dt) {
    const e = this.eng, s = e.s
    const saved = {}
    for (const k of FIGHT) { saved[k] = e[k]; e[k] = inst[k] }
    const scene = s.scene, cave = s.cave
    s.scene = 'cave'
    s.cave = inst.id
    e.ghost = true
    try {
      e.updateBossDeath(dt)
      e.updateCombat(dt)
      e.caveMateChecks()
      for (const b of e.blasts) b.t += dt * 2.5
      e.blasts = e.blasts.filter((b) => b.t < 1)
      for (const f of e.floats) f.t += dt
      e.floats = e.floats.filter((f) => f.t < (f.life ?? 1.4))
    } finally {
      for (const k of FIGHT) { inst[k] = e[k]; e[k] = saved[k] }
      s.scene = scene
      s.cave = cave
      e.ghost = false
    }
  }

  // ---- la Luna sigue para los invitados aunque tú estés en la base o en una cueva ----
  keepMoon() {
    const e = this.eng
    if (e.s.scene !== 'moon' || e.final || !e.mates.some((m) => m.p && m.loc === 'moon')) return
    const inst = { alienTimer: e.alienTimer, crystalTimer: e.crystalTimer }
    for (const k of MOON) inst[k] = e[k]
    inst.blasts = e.blasts.filter((b) => !b.cave)
    inst.floats = e.floats.filter((f) => !f.cave && !f.base)
    for (const k of MOON) e[k] = []
    this.moonInst = inst
  }

  takeMoon() {
    const e = this.eng, inst = this.moonInst
    this.moonInst = null
    if (!inst) return
    for (const k of MOON) e[k] = inst[k]
    e.alienTimer = inst.alienTimer
    e.crystalTimer = inst.crystalTimer
  }

  tickMoon(dt) {
    const e = this.eng, s = e.s
    const out = e.mates.filter((m) => m.p && m.input && m.loc === 'moon')
    if (s.scene === 'moon' || !out.length) { if (s.scene !== 'moon') this.moonInst = null; return }
    const inst = (this.moonInst ??= { enemies: [], bullets: [], orbs: [], rings: [], marks: [], blasts: [], floats: [], crystals: [], alienTimer: 3, crystalTimer: 3 })
    const saved = { alienTimer: e.alienTimer, crystalTimer: e.crystalTimer, scene: s.scene }
    for (const k of MOON) { saved[k] = e[k]; e[k] = inst[k] }
    e.alienTimer = inst.alienTimer
    e.crystalTimer = inst.crystalTimer
    s.scene = 'moon'
    e.ghost = true
    try {
      for (const m of out) fireMate(e, m, dt, m.input.fire)
      e.updateCombat(dt)
      for (const b of e.blasts) b.t += dt * 2.5
      e.blasts = e.blasts.filter((b) => b.t < 1)
      for (const f of e.floats) f.t += dt
      e.floats = e.floats.filter((f) => f.t < (f.life ?? 1.4))
    } finally {
      for (const k of MOON) { inst[k] = e[k]; e[k] = saved[k] }
      inst.alienTimer = e.alienTimer
      inst.crystalTimer = e.crystalTimer
      e.alienTimer = saved.alienTimer
      e.crystalTimer = saved.crystalTimer
      s.scene = saved.scene
      e.ghost = false
    }
  }

  // Lo que se ve de una pelea (la de la Luna o la de una cueva), para mandarlo
  fightOf(f, cave) {
    for (const en of f.enemies) en.nid ??= ++this.seq
    const here = (o) => !!o.cave === cave && !o.base
    return {
      crystals: cave ? [] : (f.crystals ?? []).map((c) => ({ x: c.x, y: c.y })),
      enemies: plain(f.enemies),
      bullets: f.bullets.map((b) => [b.x, b.y, b.a, b.speed, b.color, b.life]),
      orbs: f.orbs.map((o) => ({ x: o.x, y: o.y, vx: o.vx, vy: o.vy, r: o.r, color: o.color, fin: !!o.fin, life: o.life })),
      blasts: f.blasts.filter(here).map((b) => ({ ...b })),
      floats: f.floats.filter(here).map((x) => ({ ...x })),
      boss: cave && f.boss ? plain(f.boss) : null,
      rings: cave || this.eng.final ? f.rings.map((w) => ({ x: w.x, y: w.y, r: w.r, color: w.color })) : [],
      // en la Luna, las zonas marcadas solo las pone el jefe final (meteoritos, grietas)
      marks: cave || this.eng.final ? f.marks.map((m) => ({ x: m.x, y: m.y, r: m.r, t: m.t, total: m.total, color: m.color, meteor: m.meteor, fin: m.fin })) : [],
      bossDeath: cave && f.bossDeath ? plain(f.bossDeath) : null,
      dropAt: cave ? f.dropAt : null,
    }
  }

  // La partida, sin lo que es de cada jugador
  state() {
    const s = plain(this.eng.s)
    for (const k of OWN) delete s[k]
    return s
  }

  // ¿Por qué no se puede jugar ahora en la superficie? Ya nunca: cada uno entra por su cuenta en la base
  // y las cuevas, y contra el jefe final lucháis todos (antes los invitados esperaban)
  waitReason() {
    return null
  }

  // La pelea contra el jefe final, para dibujarla en los invitados
  finalOf() {
    const e = this.eng
    if (!e.final) return null
    return { F: finalView(e.final), arena: e.arena, hostDown: !!e.down }
  }

  // Trozos de polvo que han cambiado desde la última foto: [{ i, c0, r0, w, h, data }]
  packDust() {
    const e = this.eng
    const out = []
    for (const [i, list] of e.dustRects) {
      const z = e.zones.get(i)
      if (!z) continue
      for (const [c0, r0, c1, r1] of mergeRects(list)) {
        const w = c1 - c0 + 1, h = r1 - r0 + 1
        const data = new Uint8Array(w * h)
        for (let y = 0; y < h; y++) {
          const o = (r0 + y) * COLS + c0
          for (let x = 0; x < w; x++) data[y * w + x] = Math.round(Math.min(1, z.dust[o + x]) * 255)
        }
        out.push({ i, c0, r0, w, h, data: data.buffer })
      }
    }
    e.dustRects.clear()
    return out
  }

  // Invitados encima de la tolva: su bidón se vacía poco a poco, como el tuyo (al precio de esta luna, con sus mejoras)
  sellGuests(dt) {
    const e = this.eng
    for (const g of this.guests.values()) {
      const m = g.mate, p = m.p
      if (m.loc !== 'base' || p.bucket <= 0 || padAt(m.ix, m.iy) !== 'tolva') continue
      const kg = Math.min(p.bucket, stats.drain(p.lv.drain) * (e.buffs.express ? 5 : 1) * dt)
      p.bucket -= kg
      if (p.bucket < 1e-6) p.bucket = 0
      p.coins += kg * e.price(p)
    }
  }

  tick(dt) {
    const e = this.eng, s = e.s
    if (!this.guests.size) { e.dustRects.clear(); e.dustClears.clear(); return }
    const now = performance.now()
    for (const g of [...this.guests.values()]) if (now - g.seen > 15000) { this.leave(g.conn); try { g.conn.close() } catch { /* ya cerrada */ } }
    this.sellGuests(dt)
    for (const g of this.guests.values()) if (g.mate.input) e.updateQuests(dt, g.mate.p) // cada uno, sus encargos
    // luna nueva: todo el polvo ha vuelto, se manda otra vez entero
    if (s.moon !== this.moon) { // (y el mapa puede haber crecido: las cuevas y la Luna aparte se rehacen)
      this.moon = s.moon
      for (const g of this.guests.values()) g.sent.clear()
      this.caves.clear()
      this.moonInst = null
    }
    this.snapT -= dt
    this.stateT -= dt
    if (this.snapT > 0) return
    this.snapT = SNAP_EVERY
    const full = this.stateT <= 0
    if (full) this.stateT = STATE_EVERY
    const rects = this.packDust()
    const clears = [...e.dustClears]
    e.dustClears.clear()
    // dónde está cada uno (loc) y en qué coordenadas: las de la Luna o las del interior en el que esté
    const hostLoc = e.loc()
    const [mx, my] = s.scene === 'base' ? [s.ix, s.iy] : s.scene === 'cave' ? [s.cx, s.cy] : [s.px, s.py]
    const me = { x: mx, y: my, a: e.pl.a, walk: e.pl.walk, moving: e.pl.moving, aimA: e.aimA, arm: !!e.armWant }
    // la pelea que ve cada uno: la de la Luna si estáis los dos fuera, la de su cueva si está en una
    let crewPack = null // la tripulación de la base (igual para todos)
    const crew = () => (crewPack ??= e.crew.map((c) => [Math.round(c.x), Math.round(c.y), Math.round(c.a * 100) / 100, c.job]))
    const fights = new Map()
    const fightFor = (loc) => {
      if (!fights.has(loc)) {
        let f = null
        if (loc === 'moon') { const src = hostLoc === 'moon' ? e : this.moonInst; if (src) f = this.fightOf(src, false) }
        else if (loc?.startsWith('cave:')) { const src = hostLoc === loc ? e : this.caves.get(loc); if (src) f = this.fightOf(src, true) }
        fights.set(loc, f)
      }
      return fights.get(loc)
    }
    const players = [pose(1, me, { loc: hostLoc, suit: s.suit, lv: look(s), tipOff: hostLoc === 'moon' ? off(me, e.tip) : null, fill: s.bucket / e.capacity(), down: !!e.down })]
    for (const m of e.mates) {
      if (m.p) {
        if (!m.input) continue
        const where = m.loc === 'base' ? { x: m.ix, y: m.iy } : { x: m.x, y: m.y }
        players.push(pose(m.id, { ...m, ...where, arm: e.mateArmWant(m) }, { loc: m.loc, suit: m.suit, lv: look(m.p), tipOff: off(m, m.input.tip), fill: m.p.bucket / e.capacity(m.p), down: !!m.down }))
      } else if (!m.hidden) players.push(pose(m.id, { ...m, arm: e.mateArmWant(m) }, { loc: 'moon', suit: playerSuit(m.id, s.suit), fill: s.bucket / e.capacity() })) // compañero local
    }
    const common = {
      t: 'snap',
      wait: this.waitReason(),
      hp: s.hp, bucket: s.bucket, coins: s.coins, total: s.total,
      buffs: { ...e.buffs },
      robots: e.robots.map((rb) => ({ bay: rb.bay, zone: rb.zone, x: rb.x, y: rb.y, a: rb.a })),
      mining: [...e.mineProg].slice(-30), // rocas a medio picar: el invitado también ve la barra de romper
      event: e.event ? { ...e.event } : null,
      rooms: s.rooms,
      mined: s.mined.slice(-12), // rocas rotas hace poco (se quitan ya, sin esperar a la copia entera)
      final: this.finalOf(),
      lavaRock: s.lavaRock ?? null,
      team: { kg: s.teamKg ?? 0, goal: s.teamGoal ?? 0, coins: s.teamCoins ?? 0 }, // contador del equipo
      moonTime: s.moonTime ?? 0, moonTimes: s.moonTimes ?? {}, // cronómetro de la luna (el del anfitrión: es la misma luna)
      lost: s.lost ? { id: s.lost.id, x: s.lost.x, y: s.lost.y, a: s.lost.a, walk: s.lost.walk, moving: s.lost.moving, follow: !!s.lost.follow, by: s.lost.by ?? null } : null,
    }
    for (const g of this.guests.values()) {
      const m = g.mate
      const p = m.p
      // sus órdenes de trabajo (objetivos de kg barridos), como en su partida
      const G = goal(p.goal)
      if (p.total >= G.target) { p.coins += G.reward; p.goal++; e.tell(p, `¡Objetivo cumplido! +${Math.floor(G.reward)} monedas`) }
      // mini-zonas que le interesan: la suya y las de alrededor
      if (m.loc === 'moon' && m.input) g.here = zoneAt(m.input.x, m.input.y) // dentro de la base se queda la de la puerta
      const here = g.here ?? zoneAt(s.px, s.py)
      const want = new Set()
      for (let i = 0; i < ZONES; i++) if (zoneDist(i, here) <= 1) want.add(i)
      for (const i of g.sent) if (!want.has(i)) g.sent.delete(i)
      const zones = []
      for (const i of want) {
        if (g.sent.has(i) || zones.length >= 2) continue // como mucho 2 enteras por foto (pesan)
        zones.push({ i, s: encode(e.zone(i).dust) })
        g.sent.add(i)
      }
      const fresh = new Set(zones.map((z) => z.i))
      const msg = {
        ...common,
        players: players.filter((p) => p.id !== g.id),
        fight: fightFor(m.loc),
        crew: m.loc === 'base' ? crew() : null,
        dust: rects.filter((r) => g.sent.has(r.i) && !fresh.has(r.i)),
        clears: clears.filter((i) => g.sent.has(i) && !fresh.has(i)),
        zones,
        you: { ...plain({ bucket: p.bucket, coins: p.coins, hp: p.hp, total: p.total, lv: p.lv, goal: p.goal, suit: p.suit, suits: p.suits, superShip: p.superShip, parts: p.parts ?? [], spins: p.spins ?? 1, spinT: p.spinT ?? 0, lucky: !!p.lucky, spinRes: p.spinRes ?? null }), dead: !!m.dead, passive: (() => { const v = p.passiveAcc || 0; p.passiveAcc = 0; return v })(), chill: (() => { const v = p.chillAcc || 0; p.chillAcc = 0; return v })(), quest: p.quest ? plain(p.quest) : null, questOffer: p.questOffer ? plain(p.questOffer) : null, stats: plain(p.stats ?? {}), deaths: m.deaths ?? 0, down: !!m.down, notes: (p.notes ?? []).splice(0) },
        mySuit: m.suit,
      }
      if (full) { msg.s = this.state(); msg.zoneClean = [...e.zoneClean] }
      try { g.conn.send(msg) } catch { /* se ha ido: ya saltará leave */ }
    }
  }
}

// =================== invitado ===================
// Se conecta a la sala; onWelcome(datos) cuando el anfitrión le deja entrar.
// Los mensajes que llegan antes de que exista el motor se guardan y se le pasan al crearlo.
export function joinGame(code, wallet, { onWelcome, onEnd }) {
  const queue = []
  let engine = null
  const link = joinRoom(code, {
    onOpen: () => link.send({ t: 'hello', p: walletOf(wallet), token: guestToken() }), // te presentas con tu ficha
    onData: (d) => {
      if (d?.t === 'welcome') return onWelcome(d)
      if (d?.t === 'full') return onEnd('La sala está llena')
      if (d?.t === 'bye') return onEnd('El anfitrión ha cerrado la partida')
      if (engine) engine.receive(d)
      else queue.push(d)
    },
    onClose: () => onEnd('Se ha cortado la conexión con el anfitrión'),
    onError: (err) => onEnd(err),
  })
  // al cerrar o recargar la página, avisa al anfitrión para que no se quede tu jugador fantasma
  const bye = () => link.send({ t: 'bye' })
  window.addEventListener('pagehide', bye)
  return {
    send: link.send,
    close: () => { window.removeEventListener('pagehide', bye); bye(); link.close() },
    attach(e) { engine = e; for (const d of queue.splice(0)) e.receive(d) },
  }
}

// Lo que te identifica en esta pestaña aunque recargues (para recuperar tu sitio en la sala)
function guestToken() {
  let t = sessionStorage.getItem('barrendero_guest')
  if (!t) { t = Math.random().toString(36).slice(2) + Date.now().toString(36); sessionStorage.setItem('barrendero_guest', t) }
  return t
}

// El estado inicial del invitado: la partida del anfitrión, con él en la Luna al lado del anfitrión
// (con tu ficha: tu dinero, tus mejoras…)
export function guestState(w, wallet) {
  return { ...w.s, ...walletOf(wallet), ...MINE_Q, px: mod(w.at[0] + 60, WORLD_W), py: mod(w.at[1] + 40, WORLD_H), scene: 'moon', tut: -1, tips: [] }
}

// Las misiones y los contadores del invitado son suyos (los lleva el anfitrión en su ficha y llegan en «you»)
const MINE_Q = { quest: null, questOffer: null, stats: {} }

// Sigue suavemente a una posición recibida (en un mundo que da la vuelta)
function chase(o, dt, k = 14) {
  const f = Math.min(1, dt * k)
  o.x = mod(o.x + wrapD(o.tx - o.x, WORLD_W) * f, WORLD_W)
  o.y = mod(o.y + wrapD(o.ty - o.y, WORLD_H) * f, WORLD_H)
}

export class GuestEngine extends Engine {
  constructor(canvases, store, link, welcome) {
    super(canvases, store, 'barrendero_guest_map') // nunca se guarda: es la partida del anfitrión
    this.link = link
    this.myId = welcome.id
    this.mySuit = null // lo decide el anfitrión (si coincide con el suyo, te pone otro)
    this.deaths = welcome.deaths ?? 0 // si vuelves (recargando), las que ya llevabas
    this.zoneClean = welcome.zoneClean
    this.wait = null // el anfitrión está en la base / cueva / jefe final
    this.host = null // posición del anfitrión
    this.sendT = 0
    this.moon = this.s.moon
    this.enemyMap = new Map()
    this.mateMap = new Map()
    link.attach(this)
  }

  // ---- lo que manda el anfitrión ----
  receive(d) {
    if (d.t !== 'snap') return
    const s = this.s
    if (d.s) {
      const lost = s.lost // el astronauta perdido se mueve suave (no da saltos con cada copia)
      const own = {}
      for (const k of [...OWN, ...WALLET, ...Object.keys(MINE_Q)]) own[k] = s[k]
      Object.assign(s, d.s, own)
      if (s.lost && lost?.id === s.lost.id) Object.assign(s.lost, { x: lost.x, y: lost.y })
      setMined(s.mined)
      // astronautas rescatados que trabajan en la base (si el anfitrión rescata a otro, aparece)
      const crewKey = s.rescued.join(',')
      if (crewKey !== (this.crewKey ??= crewKey)) { this.crewKey = crewKey; this.crew = makeCrew(s.rescued.map(visitorById).filter(Boolean)) }
      if (s.moon !== this.moon) { // luna nueva: también ves el viaje
        if (s.moon > this.moon) this.moonTrans = { t: 0, from: this.moon, to: s.moon }
        this.moon = s.moon; this.zones.clear(); this.packed = {}
        if (s.mapSize !== undefined && sizeOf(s.mapSize) !== BIG) { // el mapa ha crecido
          setMapSize(s.mapSize)
          setWorldSeed(s.seed ?? 0)
          this.beaconList = null
        }
        if (s.scene === 'cave') { this.cave = null; this.caveTiles = null; this.clearFight() }
        this.trans = null
        s.scene = 'moon'; s.px = SPAWN.x; s.py = SPAWN.y
      }
      this.zoneClean = d.zoneClean
    }
    // tu ficha (la lleva el anfitrión)
    const you = d.you
    if (you.hp < s.hp - 0.5) { this.hurtFlash = 1; this.shake = 1 }
    if (this.selling && you.coins > s.coins) this.sellAcc = (this.sellAcc || 0) + (you.coins - s.coins) // lo que vas cobrando en la tolva
    Object.assign(s, { bucket: you.bucket, coins: you.coins, hp: you.hp, total: you.total, lv: you.lv, goal: you.goal, suit: you.suit, suits: you.suits, superShip: you.superShip, parts: you.parts ?? s.parts ?? [], spins: you.spins, spinT: you.spinT, lucky: you.lucky, spinRes: you.spinRes })
    if (you.dead && !this.dead) { this.death = 'dead'; sfx('die') } // te han derrotado: pantalla «Has muerto» → Reaparecer
    this.dead = !!you.dead
    this.passiveGain = (this.passiveGain || 0) + (you.passive || 0) // lo de la Refinería: se ve pero no suena
    if (you.chill) this.chill(null, you.chill) // un bicho del hielo te ha quitado calor (Luna Glacial)
    s.quest = you.quest ?? null
    s.questOffer = you.questOffer ?? null
    s.stats = you.stats ?? {}
    this.mySuit = d.mySuit
    for (const n of you.notes) this.notices.push(n)
    // te han derrotado: reapareces dentro de la base, igual que el anfitrión
    if (you.deaths !== this.deaths) {
      this.deaths = you.deaths
      if (s.scene === 'cave') { s.scene = 'moon'; this.cave = null; this.caveTiles = null }
      this.clearFight()
      this.trans = null
      this.final = null
      this.down = false
      this.specId = null
      s.px = SPAWN.x
      s.py = SPAWN.y
      this.tip = this.brush = null
      if (s.scene !== 'base') this.enterBase()
    }
    this.buffs = d.buffs
    this.wait = d.wait
    // piedra de lava: si acaba de caer, también ves la caída (si ya estaba al entrar, no)
    if (d.lavaRock && !s.lavaRock && this.rockKnown && !d.final) this.rockFall = { x: d.lavaRock.x, y: d.lavaRock.y, t: 0, hit: false }
    s.lavaRock = d.lavaRock
    s.moonTime = d.moonTime
    s.moonTimes = d.moonTimes
    // contador del equipo: lo lleva el anfitrión; si se ha cumplido una meta, el aviso sale en tu idioma
    if (d.team) {
      if (this.teamSeen != null && d.team.goal > this.teamSeen) this.notices.push(t('team.reached', { g: fmt(teamGoal(d.team.goal - 1)), c: fmt(d.team.coins) }))
      this.teamSeen = d.team.goal
      s.teamKg = d.team.kg
      s.teamGoal = d.team.goal
    }

    this.rockKnown = true
    // jefe final: lo lleva el anfitrión; aquí se dibuja (y se mueve suave entre foto y foto)
    if (you.down && !this.down) { this.death = 'down'; sfx('die') } // derribado contra el jefe final → Observar
    this.down = !!you.down
    if (d.final) {
      const old = this.final
      this.arena = d.final.arena
      this.final = Object.assign(d.final.F, { tx: d.final.F.x, ty: d.final.F.y }, old ? { x: old.x, y: old.y } : {})
      if (!old) {
        this.rockFall = null
        // si estabas dentro de la base (o entrando/saliendo), sales y apareces en la pelea con los demás
        if (s.scene === 'base' || (this.trans && (this.trans.kind === 'enter' || this.trans.kind === 'exit'))) {
          this.trans = null
          s.scene = 'moon'
          this.pad = this.lastPad = null
          this.tip = this.brush = this.auraP = null
          s.px = d.final.arena.x; s.py = d.final.arena.y // enterArena te pone en el borde de la arena
          this.notices.push('¡El Núcleo Lunar ha despertado! Sales de la base para luchar')
        }
        this.enterArena()
      }
    } else this.final = null
    // jugadores (el anfitrión y los demás invitados)
    const seen = new Set()
    for (const p of d.players) {
      seen.add(p.id)
      let m = this.mateMap.get(p.id)
      if (!m) {
        m = { ...makeMate(p.id), x: p.x, y: p.y }; this.mateMap.set(p.id, m)
        if (this.playersSeen && p.id !== 1) this.notices.push(`¡Se ha unido el jugador ${p.id}!`) // los invitados también se enteran
      }
      if (m.loc !== p.loc) { m.x = p.x; m.y = p.y; m.vtx = m.vty = 0 } // ha cambiado de sitio: sin deslizarse
      else if (p.moving && m.tx != null) {
        // velocidad entre foto y foto: entre una y otra se le adivina el camino (llegan a tirones)
        const cap = 4000
        m.vtx = Math.max(-cap, Math.min(cap, wrapD(p.x - m.tx, WORLD_W) / SNAP_EVERY))
        m.vty = Math.max(-cap, Math.min(cap, wrapD(p.y - m.ty, WORLD_H) / SNAP_EVERY))
      } else m.vtx = m.vty = 0
      m.tT = performance.now() / 1000
      Object.assign(m, { loc: p.loc, tx: p.x, ty: p.y, ta: p.a, moving: p.moving, aimA: p.aimA, arm: !!p.arm, suit: p.suit, lv: p.lv, tipOff: p.tipOff, fill: p.fill, down: !!p.down })
      if (p.id === 1) this.host = p
    }
    for (const id of this.mateMap.keys()) if (!seen.has(id)) { if (id !== 1) this.notices.push(`El jugador ${id} se ha ido`); this.mateMap.delete(id) }
    this.playersSeen = true // a partir de la primera foto, los que aparecen son nuevos
    if (!seen.has(1)) this.host = null
    this.mates = [...this.mateMap.values()]
    // la pelea de donde estás (Luna o cueva): los enemigos y el jefe se mueven suavemente hacia donde dice el anfitrión
    const f = d.fight ?? NOFIGHT
    const live = new Map()
    for (const en of f.enemies) {
      const old = this.enemyMap.get(en.nid)
      const x = old ? old.x : en.x, y = old ? old.y : en.y
      live.set(en.nid, Object.assign(old || {}, en, { x, y, tx: en.x, ty: en.y }))
    }
    this.enemyMap = live
    this.enemies = [...live.values()]
    this.bullets = f.bullets.map(([x, y, a, speed, color, life]) => ({ x, y, a, speed, color, life }))
    this.orbs = f.orbs
    this.blasts = f.blasts
    for (const x of f.floats) if (x.dmg && x.t < SNAP_EVERY * 1.5) sfx(x.crit && !x.text?.startsWith('ESCUDO') ? 'crit' : 'hit') // suenan los golpes nuevos
    this.floats = [...f.floats, ...this.floats.filter((x) => x.base)] // los de la base son tuyos (tolva)
    this.rings = f.rings
    this.marks = f.marks
    this.bossDeath = f.bossDeath
    this.dropAt = f.dropAt
    const old = this.boss
    this.boss = f.boss ? Object.assign(f.boss, { tx: f.boss.x, ty: f.boss.y }, old ? { x: old.x, y: old.y } : {}) : null
    if (d.lost && s.lost?.id === d.lost.id) Object.assign(s.lost, { tx: d.lost.x, ty: d.lost.y, a: d.lost.a, walk: d.lost.walk, moving: d.lost.moving, follow: d.lost.follow, by: d.lost.by })
    else if (d.lost && !s.lost) s.lost = { ...d.lost }
    else if (!d.lost) s.lost = null
    // tripulación de la base: donde la tiene el anfitrión (se mueve suave en walkBase)
    if (d.crew?.length === this.crew.length) d.crew.forEach(([x, y, a, job], i) => {
      const c = this.crew[i]
      if (c.tx == null) { c.x = x; c.y = y; c.a = a }
      Object.assign(c, { tx: x, ty: y, ta: a, job })
    })
    this.applyRooms(d.rooms)
    if (d.mined?.some((id) => !s.mined.includes(id))) { s.mined = [...s.mined, ...d.mined.filter((id) => !s.mined.includes(id))]; setMined(s.mined) }
    this.crystals = f.crystals
    // robots: se mueven suaves entre foto y foto (antes saltaban 15 veces por segundo)
    const prevBots = new Map((this.robots ?? []).map((rb) => [rb.bay, rb]))
    this.robots = d.robots.map((n) => {
      const o = prevBots.get(n.bay)
      if (!o || o.zone !== n.zone || Math.hypot(o.x - n.x, o.y - n.y) > 300) return { ...n, tx: n.x, ty: n.y, ta: n.a, rx: n.x, ry: n.y, vx: 0, vy: 0, at: performance.now() }
      // velocidad estimada para seguir avanzando hasta la próxima foto (sin quedarse parado esperando)
      const dtS = Math.max(0.03, (performance.now() - (o.at ?? performance.now() - 66)) / 1000)
      return { ...o, zone: n.zone, tx: n.x, ty: n.y, ta: n.a, rx: n.x, ry: n.y, vx: (n.x - (o.rx ?? n.x)) / dtS, vy: (n.y - (o.ry ?? n.y)) / dtS, at: performance.now() }
    })
    // barra de romper de las rocas: lo que lleva picado el anfitrión (sin bajar lo que ya ves tú)
    if (d.mining) for (const [id, v] of d.mining) if (v > (this.mineProg.get(id) || 0)) this.mineProg.set(id, v)
    this.event = d.event
    // polvo
    for (const z of d.zones) {
      const zz = this.zone(z.i)
      zz.dust = decode(z.s, COLS * ROWS)
      zz.dirty = true
    }
    for (const i of d.clears) { const z = this.zones.get(i); if (z) { z.dust.fill(0); z.dirty = true } }
    for (const r of d.dust) {
      const z = this.zones.get(r.i)
      if (!z) continue
      const data = new Uint8Array(r.data)
      // solo baja: así no "vuelve" el polvo que ya has barrido tú y el anfitrión aún no sabía
      for (let y = 0; y < r.h; y++) {
        const o = (r.r0 + y) * COLS + r.c0
        for (let x = 0; x < r.w; x++) {
          const v = data[y * r.w + x] / 255
          if (v < z.dust[o + x]) z.dust[o + x] = v
        }
      }
      z.dirty = true
    }
  }

  // ---- bucle del invitado ----
  update(dt) {
    const s = this.s
    this.tickMoonTrans(dt)
    if (!this.moonTrans) s.moonTime = (s.moonTime ?? 0) + dt // corre suave entre foto y foto del anfitrión

    this.driveF = 0
    this.tickStow(dt) // disparando: herramienta a la espalda
    if (this.trans) this.walkTrans(dt) // entrando o saliendo de la base (llama a enterBase / exitBase)
    else if (this.cut && s.scene === 'base') { this.walkCut(dt); this.crewStep(dt) } // acabas de abrir una sala
    else if (this.moonTrans) this.pl.moving = false
    else if (this.dead && s.scene !== 'base') { this.pl.moving = false; this.tip = this.brush = null } // muerto: quieto hasta Reaparecer
    else if (s.scene === 'base') this.walkBase(dt)
    else if (this.wait) this.pl.moving = false
    else if (s.scene === 'cave') this.guestCave(dt)
    else if (this.final) this.guestFinal(dt)
    else if (this.host) this.guestWalk(dt)
    else this.pl.moving = false
    this.updateRockFall(dt)
    this.tickCold(dt) // tu frío lo llevas tú (Luna Glacial)
    if (this.final?.tx != null) { const f = Math.min(1, dt * 14); this.final.x += (this.final.tx - this.final.x) * f; this.final.y += (this.final.ty - this.final.y) * f }
    // robots: avanzan con su velocidad y se van corrigiendo hacia donde dice el anfitrión
    for (const rb of this.robots ?? []) {
      if (rb.tx == null) continue
      rb.tx += (rb.vx || 0) * dt; rb.ty += (rb.vy || 0) * dt
      const f = Math.min(1, dt * 10)
      rb.x += (rb.tx - rb.x) * f; rb.y += (rb.ty - rb.y) * f
      let da = (rb.ta ?? rb.a) - rb.a; da = Math.atan2(Math.sin(da), Math.cos(da)); rb.a += da * f
    }
    // E: entrar en una cueva o en la estación, o salir
    if (this.ePressed && !this.paused && !this.trans && this.prompt?.ok) {
      const pr = this.prompt
      if (pr.cave != null) this.startTrans('site', () => this.enterCave(pr.cave))
      else if (pr.site) this.startTrans('site', () => { this.enterCave('station'); s.cy = this.cave.start.y; this.pl.a = -Math.PI / 2 })
      else if (pr.exit) this.extract(() => this.exitCave())
      else if (pr.chest != null) { this.link.send({ t: 'chest', k: pr.chest }); s.caveLoot.push(`${s.cave}-${pr.chest}`) } // lo abre el anfitrión (y te paga a ti); se ve abierto ya
      else if (pr.search != null) this.search = { i: pr.search, t: 0, dur: 1.2 } // rebuscar en la taquilla (al terminar, se lo pides al anfitrión)
      else if (pr.power) this.link.send({ t: 'power' }) // reactivar la sala de control (lo hace el anfitrión y te paga a ti)
      else if (pr.lava) this.link.send({ t: 'final' }) // sale el Núcleo Lunar (lo lleva el anfitrión)
      else if (pr.lost) { this.link.send({ t: 'lost' }); if (s.lost) { s.lost.follow = true; s.lost.by = this.myId } } // te sigue (lo mueve el anfitrión)
      else if (pr.talk) { this.talkTo = pr.talk; sfx('talk') } // tus misiones: las abre GuestGame
      else if (pr.unlock) {
        this.link.send({ t: 'buy', kind: 'room', id: pr.unlock })
        // se abre ya en tu pantalla (el anfitrión lo confirma en un momento)
        ;(this.pendRooms ??= new Map()).set(pr.unlock, performance.now())
        s.coins -= ROOM_COST[pr.unlock]
        this.applyRooms((s.rooms ?? []).filter((id) => id !== pr.unlock))
        this.startRoomIntro(pr.unlock)
      }
      else if (pr.diary) this.openDiary = true
      else if (pr.wheel) this.openWheel = true
      else if (pr.machine != null) this.openMachine = pr.machine
      else if (pr.note != null) this.readNote = pr.note
      this.onPoke?.() // la interfaz lo abre ya
      this.prompt = null
    }
    if (this.trans) this.prompt = null
    if (!this.pl.moving || this.trans) this.staminaMul(dt, false)
    // apuntar: con el ratón o al enemigo más cercano (como el jugador 1)
    if (this.firing && this.aim) this.aimA = Math.atan2(this.aim[1] - this.H / 2, this.aim[0] - this.W / 2)
    else this.aimA = nearestAim(this, s.scene === 'cave' ? { x: s.cx, y: s.cy } : { x: s.px, y: s.py }) ?? this.pl.a
    this.aimNear = !this.firing && foeNear(this, s.scene === 'cave' ? { x: s.cx, y: s.cy } : { x: s.px, y: s.py })
    this.sendT -= dt
    if (this.sendT <= 0) {
      this.sendT = INPUT_EVERY
      const fire = !this.paused && !this.wait && !this.down && !this.dead && (this.firing || this.keys.has('fire'))
      const gun = gunOf(s)
      this.shotT = (this.shotT ?? 0) - INPUT_EVERY
      if (fire && gun.shots && this.shotT <= 0 && (this.loc() === 'moon' || this.loc().startsWith('cave:'))) { this.shotT = 1 / gun.rate; this.shotAt = performance.now(); sfx('shoot', s.lv.gun) }
      const pt = (q) => (q ? { x: q.x, y: q.y } : null)
      const loc = this.loc(), inCave = loc.startsWith('cave:')
      const [x, y] = loc === 'base' ? [s.ix, s.iy] : inCave ? [s.cx, s.cy] : [s.px, s.py]
      this.link.send({ t: 'in', loc, x, y, a: this.pl.a, walk: this.pl.walk, moving: this.pl.moving, fire: fire && (loc === 'moon' || inCave), aimA: this.aimA, tip: loc === 'moon' ? pt(this.tip) : null, brush: loc === 'moon' ? pt(this.brush) : null })
    }
    // lo de los demás se mueve suave entre foto y foto; solo se ven los que están en el mismo sitio que tú
    const here = this.loc()
    const nowS = performance.now() / 1000
    for (const m of this.mates) {
      if (m.tx != null) {
        const age = Math.min(0.25, nowS - (m.tT ?? nowS))
        const gx = mod(m.tx + (m.vtx || 0) * age, WORLD_W), gy = mod(m.ty + (m.vty || 0) * age, WORLD_H)
        if (Math.hypot(wrapD(gx - m.x, WORLD_W), wrapD(gy - m.y, WORLD_H)) > 1500) { m.x = gx; m.y = gy } // teletransporte de verdad
        else { const f = Math.min(1, dt * 12); m.x = mod(m.x + wrapD(gx - m.x, WORLD_W) * f, WORLD_W); m.y = mod(m.y + wrapD(gy - m.y, WORLD_H) * f, WORLD_H) }
      }
      if (m.moving) m.walk += dt * 11
      if (m.ta != null) { let da = m.ta - m.a; da = Math.atan2(Math.sin(da), Math.cos(da)); m.a += da * Math.min(1, dt * 14) }
      m.hidden = m.loc !== 'moon' || here !== 'moon'
      if (m.loc === 'base') { m.ix = m.x; m.iy = m.y }
    }
    for (const en of this.enemies) chase(en, dt)
    if (this.boss?.tx != null) chase(this.boss, dt)
    if (s.lost?.tx != null) chase(s.lost, dt, 10)
    for (const b of this.bullets) { b.x = mod(b.x + Math.cos(b.a) * b.speed * dt, WORLD_W); b.y = mod(b.y + Math.sin(b.a) * b.speed * dt, WORLD_H) }
    for (const o of this.orbs) { o.x = mod(o.x + o.vx * dt, WORLD_W); o.y = mod(o.y + o.vy * dt, WORLD_H) }
    for (const b of this.blasts) b.t += dt * 2.5
    this.blasts = this.blasts.filter((b) => b.t < 1)
    this.ePressed = false
    this.manageTimer -= dt
    if (this.manageTimer <= 0) { this.manageTimer = 1; this.manageZones() }
    this.clean = this.zoneClean[zoneAt(s.px, s.py)] || 0
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2)
    this.shake = Math.max(0, this.shake - dt * 3)
    for (const p of this.particles) p.t += dt / p.d
    tickSweepFx(this, dt)
    this.particles = this.particles.filter((p) => p.t < 1)
    this.updateShards(dt)
    for (const f of this.floats) f.t += dt
    this.floats = this.floats.filter((f) => f.t < (f.life ?? 1.4))
  }

  // Dentro de la base: como el jugador 1 (las placas abren tus tiendas en GuestGame), pero la tolva y la
  // placa de curar se piden al anfitrión, que es quien lleva tu ficha
  walkBase(dt) {
    this.walkInterior(dt)
    this.crewStep(dt)
    this.guestBase(dt)
  }

  // Los astronautas de la base: los mueve el anfitrión; aquí van suaves hacia donde dice
  // (menos el que viene a contarte su sala tras abrirla: ese lo mueves tú)
  crewStep(dt) {
    const f = Math.min(1, dt * 12)
    for (const c of this.crew) {
      if (c.cue) { cueStep(c, dt, this.s.ix, this.s.iy); continue }
      if (c.tx == null) continue
      const d = Math.hypot(c.tx - c.x, c.ty - c.y)
      if (d > 200) { c.x = c.tx; c.y = c.ty } else { c.x += (c.tx - c.x) * f; c.y += (c.ty - c.y) * f }
      let da = c.ta - c.a
      da = Math.atan2(Math.sin(da), Math.cos(da))
      c.a += da * Math.min(1, dt * 10)
      if (c.job === 'walk') c.walk += dt * 10
    }
  }

  guestBase(dt) {
    // puertas cerradas (las abres para todos, con tu dinero) y el diario de la mesa
    const s = this.s
    const door = lockedDoorNear(s.ix, s.iy)
    const mk = machineNear(s.ix, s.iy)
    if (door) this.prompt = s.coins >= door.cost ? { text: `Pulsa E: abrir ${door.name} para todos por ${fmt(door.cost)}`, ok: true, unlock: door.id } : { text: `Te faltan ${fmt(Math.ceil(door.cost - s.coins))} monedas`, ok: false }
    else if (mk >= 0) { const M = MACHINES[mk], l = s.lv?.[M.id] || 0; this.prompt = { text: `Pulsa E: ${M.name} (${l ? 'nivel ' + l : 'apagado'})`, ok: true, machine: mk } }
    else if (nearWheel(s.ix, s.iy)) this.prompt = wheelPrompt(s)
    else this.prompt = nearDesk(s.ix, s.iy) ? { text: this.diaryNew ? `Pulsa E: leer tu diario (${this.diaryNew} nuevo${this.diaryNew > 1 ? 's' : ''})` : 'Pulsa E: leer tu diario', ok: true, diary: true } : null
    // astronauta con un encargo tuyo (!) o esperando a que cobres (?)
    if (!this.prompt) {
      const marks = this.questMarks()
      const c = this.crew.find((q) => marks[q.name] && Math.hypot(q.x - s.ix, q.y - s.iy) < 75)
      if (c) this.prompt = { text: `Pulsa E para hablar con ${c.name}`, ok: true, talk: c.name }
    }
    const pad = padAt(this.s.ix, this.s.iy)
    // tolva: el anfitrión te va vaciando el bidón mientras estés encima; aquí solo salen los "+N"
    this.selling = pad === 'tolva' && this.s.bucket > 0
    this.sellFloat -= dt
    if ((this.sellAcc > 0 && !this.selling) || (this.sellAcc > 0 && this.sellFloat <= 0)) this.flushSell()
    if (pad === 'heal' && this.s.hp < this.maxHp()) { this.healT = (this.healT ?? 0) - dt; if (this.healT <= 0) { this.healT = 0.5; this.link.send({ t: 'heal' }) } }
    this.lastPad = pad
  }

  // Botón Reaparecer: se lo pide al anfitrión (él te devuelve a la base)
  respawn() {
    this.death = null
    if (this.dead) this.link.send({ t: 'respawn' })
  }

  // Entrar en la base: sin rescates ni peleas (eso es cosa de la partida del anfitrión)
  enterBase() {
    const s = this.s
    s.scene = 'base'
    s.ix = ENTRY.x
    s.iy = ENTRY.y
    this.pl.a = -Math.PI / 2
    this.tip = this.brush = null
    this.pad = this.lastPad = null
  }

  // Andar en la superficie: como el jugador 1, pero sin picar (lo hace el anfitrión)
  guestWalk(dt) {
    const s = this.s, p = this.pl
    let [dx, dy] = this.moveDir()
    if (this.paused || this.frozen > 0) dx = dy = 0
    const want = !!(dx || dy)
    // Luna Glacial: sin agarre resbalas (igual que el anfitrión)
    const ice = isIce(s.moon), slip = ice && !hasGrip(s) && this.frozen <= 0
    let mv
    const veh = this.vehicle()
    const top = veh.v * (this.buffs.turbo ? 1.5 : 1) * (hasSkill(s, 'speed') ? 1.12 : 1) * fx.stride(s) * (ice ? glide(s) : 1)
    const drive = !!veh.w && !slip // en vehículo: inercia y derrape (como el anfitrión)
    if (want) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      const f = drive ? Math.min(1, Math.hypot(p.vx || 0, p.vy || 0) / Math.max(1, top)) : 0
      p.a += d * Math.min(1, dt * (drive ? 12 - 5 * f : 11))
      const sp = top * this.staminaMul(dt, true)
      mv = drive ? driveMove(p, veh, dx, dy, sp, dt) : iceMove(p, dx, dy, sp, dt, slip)
    } else mv = drive ? driveMove(p, veh, 0, 0, top, dt) : iceMove(p, 0, 0, 0, dt, slip)
    if (this.frozen > 0) { p.vx = p.vy = 0; mv = [0, 0] }
    const spd = Math.hypot(p.vx || 0, p.vy || 0)
    p.moving = want || ((slip || drive) && spd > 25)
    this.driveF = drive ? Math.min(1.5, spd / Math.max(1, veh.v)) : 0
    if (p.moving) {
      p.walk += dt * 12
      const pr = BODY_R + 2 + veh.w * 0.4
      let [nx, ny, rock] = pushOut(s.px + mv[0], s.py + mv[1], pr)
      if (rock) {
        if (drive && spd > top * 0.45) {
          this.shake = Math.max(this.shake, 0.35 + 0.4 * Math.min(1, spd / top))
          sfx('bump')
          p.vx *= 0.3; p.vy *= 0.3
        } else { p.vx = (p.vx || 0) * 0.6; p.vy = (p.vy || 0) * 0.6 }
      }
      // picando una roca con mineral: saltan trocitos (la pica el anfitrión, que es quien te paga)
      if (rock && want && rock.b.mineral !== 'stone') {
        const mn = mineralById(rock.b.mineral)
        if (Math.random() < dt * 12) this.shards.push(this.shard(rock.wx, rock.wy, rock.b.r * 0.6, mn.color, 0.5))
        // la barra de romper avanza también en tu pantalla (la rompe de verdad el anfitrión)
        const prog = (this.mineProg.get(rock.b.id) || 0) + dt * (1 + s.lv.power * 0.15)
        this.mineProg.set(rock.b.id, Math.min(mn.hp * 0.97, prog))
      }
      ;[nx, ny] = this.pushSites(nx, ny, pr)
      s.px = mod(nx, WORLD_W)
      s.py = mod(ny, WORLD_H)
    }
    s.sector = zoneAt(s.px, s.py)
    trailTick(this, veh, s.px, s.py, p.a, top, this.runK > 0.5 || !!this.buffs.turbo, dt)
    this.sweepPlayer() // barre en tu pantalla al momento; lo de verdad lo hace el anfitrión
    // ¿has entrado en la base? (cada uno entra por su cuenta)
    if (this.atDoor(s.px, s.py, BODY_R + 2 + veh.w * 0.4)) { p.vx = p.vy = 0; this.startTrans('enter') }
    this.prompt = this.moonPrompt()
  }

  // Contra el jefe final: a pie dentro de la arena, sin barrer (derribado no te mueves)
  guestFinal(dt) {
    const s = this.s, p = this.pl, F = this.final
    this.tip = this.brush = this.auraP = null
    this.prompt = null
    this.enterArena()
    if (this.down) { p.moving = false; this.spectate(dt, this.mates.filter((m) => m.loc === 'moon' && !m.down)); return }
    let [dx, dy] = this.moveDir()
    if (this.frozen > 0) dx = dy = 0 // congelado (Glaciar Vivo)
    p.moving = !this.paused && !!(dx || dy)
    let nx = s.px, ny = s.py
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 12)
      p.walk += dt * 12
    }
    // fase 3 del Glaciar Vivo: el suelo resbala
    const [mx, my] = iceMove(p, this.paused ? 0 : dx, this.paused ? 0 : dy, 210 * fx.stride(s) * this.staminaMul(dt, p.moving), dt, F.kind === 'glacier' && F.phase === 2)
    nx += mx
    ny += my
    if (F.pull > 0 && !this.paused) { // agujero negro: te arrastra hacia él
      const [bx, by] = this.toWorld(F.x, F.y)
      const ddx = wrapD(bx - nx, WORLD_W), ddy = wrapD(by - ny, WORLD_H), dd = Math.hypot(ddx, ddy) || 1
      nx += (ddx / dd) * 150 * dt
      ny += (ddy / dd) * 150 * dt
    }
    ;[nx, ny] = pushOut(nx, ny, BODY_R + 2)
    let [lx, ly] = this.toLocal(nx, ny)
    const ld = Math.hypot(lx, ly), m = F.R - BODY_R - 6
    if (ld > m) { lx *= m / ld; ly *= m / ld; [nx, ny] = this.toWorld(lx, ly) }
    s.px = mod(nx, WORLD_W)
    s.py = mod(ny, WORLD_H)
    s.sector = zoneAt(s.px, s.py)
  }

  // Al empezar la pelea (o al salir a la Luna con ella en marcha) te pones dentro de la arena,
  // alrededor del centro (no encima: de ahí sale él)
  enterArena() {
    const s = this.s
    if (!this.final || !this.arena || s.scene !== 'moon' || this.trans) return
    const [lx, ly] = this.toLocal(s.px, s.py), d = Math.hypot(lx, ly)
    if (d < this.final.R - 60 && (d > 200 || this.final.state === 'fight')) return
    const a = d > 1 && d < this.final.R ? Math.atan2(ly, lx) : (this.myId ?? 2) * 1.9
    ;[s.px, s.py] = this.toWorld(Math.cos(a) * 320, Math.sin(a) * 320)
    this.tip = this.brush = null
  }

  // Bocas de cueva (las que ya se han descubierto en esta Luna) y puerta de la estación
  moonPrompt() {
    const s = this.s
    // astronauta perdido que nadie lleva: le puedes pedir que te siga
    if (s.lost && !s.lost.follow && this.dist(s.lost.x, s.lost.y) < LOST_TALK) {
      const v = visitorById(s.lost.id)
      if (v) return { text: `Pulsa E: ayudar a ${v.name} (${v.role})`, ok: true, lost: true }
    }
    const L = s.lavaRock
    if (L && !(this.rockFall && !this.rockFall.hit) && this.dist(L.x, L.y) < LAVA_TALK) return { text: isIce(this.s.moon) ? 'Pulsa E: despertar al Glaciar Vivo (lucharéis todos)' : 'Pulsa E: despertar al Núcleo Lunar (lucharéis todos)', ok: true, lava: true }
    for (const [i, c] of CAVES.entries()) {
      if (!s.caves.includes(i)) continue
      const [x, y] = this.caveXY(c)
      if (this.dist(x, y) < this.reach(MOUTH_R)) return this.vehicle().light ? { text: 'Pulsa E para entrar en la cueva', ok: true, cave: i } : { text: 'Está oscuro: necesitas una nave con luz (Aerodeslizador o mejor)', ok: false }
    }
    const [sx, sy] = doorXY('station')
    if (this.dist(sx, sy) < this.reach(60)) return { text: 'Pulsa E para entrar en la estación abandonada', ok: true, site: true }
    return null
  }

  // Dentro de una cueva o de la estación: andas tú; los enemigos, el jefe, los cofres y la pieza los lleva el anfitrión
  guestCave(dt) {
    const s = this.s, cv = this.cave, p = this.pl, A = cv.arena
    if (!caveWalk(cv, s.cx, s.cy)) { s.cx = cv.start.x; s.cy = cv.start.y + 40 }
    const locked = this.boss && Math.hypot(s.cx - A.x, s.cy - A.y) < A.r - 18
    const ok = (x, y) => caveWalk(cv, x, y) && (!locked || Math.hypot(x - A.x, y - A.y) < A.r - 18)
    const [dx, dy] = this.moveDir()
    p.moving = !this.paused && !!(dx || dy)
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 9)
      const len = Math.hypot(dx, dy)
      const v = 175 * fx.stride(s) * this.speedMul * this.staminaMul(dt, true) * dt
      p.walk += dt * 11
      const nx = s.cx + (dx / len) * v, ny = s.cy + (dy / len) * v
      if (ok(nx, ny)) { s.cx = nx; s.cy = ny }
      else if (ok(nx, s.cy)) s.cx = nx
      else if (ok(s.cx, ny)) s.cy = ny
    }
    // estación: puerta como la de la base (andas hacia ella y sales); cueva: «Pulsa E» en el hueco de luz
    if (cv.kind && p.moving && dy > 0 && !this.trans && s.cy > cv.door.y - 34 && Math.abs(s.cx - cv.door.x) < 60) { this.startTrans('site', () => this.exitCave()); return }
    const near = !cv.kind && Math.hypot(s.cx - cv.start.x, s.cy - cv.start.y) < 80
    this.prompt = near ? { text: 'Pulsa E para salir de la cueva', ok: true, exit: true } : null
    this.chestNear = this.chestAt(s.cx, s.cy)
    this.chestPrompt()
    // terminales de la estación: se pueden leer
    if (!this.prompt && cv.kind) for (const tm of cv.terminals) if (Math.hypot(s.cx - tm.x, s.cy - tm.y) < 62) this.prompt = { text: 'Pulsa E: leer el terminal', ok: true, note: tm.note }
    // taquillas de la estación: rebuscas aquí (barra de progreso) y, al acabar, el anfitrión te paga
    if (cv.kind) this.guestLocker(dt)
  }

  guestLocker(dt) {
    const s = this.s, cv = this.cave, q = this.search
    const dist = (l) => Math.hypot(s.cx - (l.x + l.w / 2), s.cy - (l.y + l.h))
    if (q) {
      const l = cv.lockers[q.i]
      if (!l || this.pl.moving || dist(l) > 60) this.search = null // te has ido: se cancela
      else if ((q.t += dt) >= q.dur) {
        this.search = null
        this.link.send({ t: 'locker', i: q.i })
        s.caveLoot.push(`station-L${q.i}`) // se ve abierta ya (el anfitrión lo confirma en la siguiente copia)
      }
    }
    if (this.prompt) return
    for (const [i, l] of cv.lockers.entries()) {
      if (dist(l) > 56) continue
      if (this.search?.i === i) this.prompt = { text: 'Rebuscando…', ok: false }
      else if (s.caveLoot.includes(`station-L${i}`)) this.prompt = { text: 'Taquilla vacía', ok: false }
      else this.prompt = { text: 'Pulsa E: rebuscar en la taquilla', ok: true, search: i }
      return
    }
    // la consola de la sala de control (como en stationPrompt del anfitrión)
    const k = cv.control
    if (Math.abs(s.cx - k.x) < 150 && s.cy > k.y && s.cy - k.y < 110)
      this.prompt = s.stationOn ? { text: 'Sala de control funcionando', ok: false } : { text: 'Pulsa E: reactivar la sala de control', ok: true, power: true }


  }

  // Salas de la base abiertas: las del anfitrión y las que acabas de abrir tú (hasta que él lo confirme)
  applyRooms(list) {
    const now = performance.now()
    this.pendRooms ??= new Map()
    for (const [id, t] of this.pendRooms) if (list.includes(id) || now - t > 3000) this.pendRooms.delete(id)
    const rooms = [...list, ...this.pendRooms.keys()]
    if (rooms.join() === (this.s.rooms ?? []).join()) return
    this.s.rooms = rooms
    setUnlocked(rooms)
  }

  // Online siempre: aunque tu ventana quede detrás, sigues en la partida
  keepAlive() {
    return true
  }

  // En la partida de otro no se cobran robots con el ratón: solo se dispara
  clickRobot() {
    return false
  }
}

