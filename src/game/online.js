// Cooperativo online (PeerJS).
// - El anfitrión ejecuta el juego de verdad (su partida) y unas 15 veces por segundo manda a cada invitado
//   lo que pasa: jugadores, enemigos, disparos, cristales, robots, dinero y los trozos de polvo que cambian.
// - El invitado mueve a su barrendero al instante en su pantalla (y barre "de mentira" para que se vea ya);
//   manda al anfitrión dónde está y si dispara, y el anfitrión barre, pica y dispara por él.
// - Cada invitado trae su "ficha" (dinero, bidón, vida, mejoras, traje) de su propia partida: lo que gana
//   es suyo. El anfitrión la lleva mientras juega (mate.p) y se la devuelve en cada foto para que la guarde.
import { Engine, SPAWN } from './engine'
import { hostRoom, joinRoom } from './net'
import { freeId, makeMate, nearestAim, playerSuit } from './coop'
import { CELL, goal, newState } from './config'
import { GUEST_BUYS } from './shop'
import { BASE, WORLD_H, WORLD_W, ZH, ZONES, ZW, decode, encode, mod, wrapD, zoneAt, zoneDist } from './map'
import { pushOut, setMined } from './boulders'
import { BODY_R } from './player'
import { hasSkill } from './visitors'

const COLS = ZW / CELL
const ROWS = ZH / CELL
export const MAX_GUESTS = 3
const SNAP_EVERY = 1 / 15 // s entre fotos del anfitrión
const STATE_EVERY = 1 // s entre copias de la partida entera
const INPUT_EVERY = 1 / 20 // s entre mensajes del invitado
const GUEST_LEASH = 900 // el invitado no puede alejarse más de esto del anfitrión
// datos de la partida que son de cada uno (no se copian del anfitrión)
const OWN = ['px', 'py', 'ix', 'iy', 'scene', 'sector', 'cave', 'cx', 'cy', 'tut', 'tips', 'savedAt']
// la ficha de cada jugador: lo que es suyo aunque juegue en la Luna de otro
export const WALLET = ['bucket', 'coins', 'hp', 'total', 'lv', 'suit', 'goal']
export function walletOf(s) {
  const base = newState()
  const w = {}
  for (const k of WALLET) w[k] = s?.[k] ?? base[k]
  w.lv = { ...base.lv, ...(s?.lv ?? {}) }
  w.hp ??= 100
  w.goal ??= 0
  return plain(w)
}

const plain = (o) => JSON.parse(JSON.stringify(o)) // sin undefined, Set… (para mandarlo)
const off = (p, tip) => (tip ? [wrapD(tip.x - p.x, WORLD_W), wrapD(tip.y - p.y, WORLD_H)] : null)
// Cómo se ve un jugador: dónde está, hacia dónde mira, su equipo, su traje y dónde lleva la herramienta
const pose = (id, p, extra) => ({ id, x: p.x, y: p.y, a: p.a, walk: p.walk, moving: p.moving, aimA: p.aimA, ...extra })
const look = (lv) => ({ size: lv.size, gun: lv.gun || 0, veh: lv.veh || 0 })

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
    if (!g) { if (d?.t === 'hello') this.join(conn, d.p); return }
    const e = this.eng, p = g.mate.p
    if (d.t === 'in') g.mate.input = d
    else if (d.t === 'sell') {
      // vende su bidón en la puerta de la base (al precio de esta luna, con sus mejoras)
      if (p.bucket <= 0) return
      const coins = p.bucket * e.price(p)
      p.coins += coins
      e.tell(p, `Vendido: ${p.bucket.toFixed(1)} kg → +${Math.floor(coins)} monedas`)
      p.bucket = 0
    } else if (d.t === 'buy') {
      const fn = GUEST_BUYS[d.kind]
      const msg = fn ? fn(p, d.id) : null
      if (msg) e.tell(p, msg)
    }
  }

  join(conn, wallet) {
    const e = this.eng
    if (this.guests.size >= MAX_GUESTS) { conn.send({ t: 'full' }); return }
    const id = freeId(e.mates)
    const mate = makeMate(id)
    mate.remote = true
    mate.input = null
    mate.p = walletOf(wallet)
    mate.suit = this.suitOf(mate)
    e.mates.push(mate)
    this.guests.set(conn, { conn, id, mate, sent: new Set() })
    conn.send({ t: 'welcome', id, s: this.state(), mapSize: e.s.mapSize, seed: e.s.seed ?? 0, at: [e.s.px, e.s.py], zoneClean: [...e.zoneClean] })
    e.notices.push(`¡Se ha unido el jugador ${id}!`)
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

  // La partida, sin lo que es de cada jugador
  state() {
    const s = plain(this.eng.s)
    for (const k of OWN) delete s[k]
    return s
  }

  // ¿Por qué no se puede jugar ahora en la superficie? (el anfitrión está dentro de algún sitio)
  waitReason() {
    const e = this.eng, s = e.s
    if (s.scene === 'base') return 'base'
    if (s.scene === 'cave') return 'cave'
    if (e.final) return 'final'
    if (e.trans) return 'trans'
    return null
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

  tick(dt) {
    const e = this.eng, s = e.s
    if (!this.guests.size) { e.dustRects.clear(); e.dustClears.clear(); return }
    // luna nueva: todo el polvo ha vuelto, se manda otra vez entero
    if (s.moon !== this.moon) { this.moon = s.moon; for (const g of this.guests.values()) g.sent.clear() }
    this.snapT -= dt
    this.stateT -= dt
    if (this.snapT > 0) return
    this.snapT = SNAP_EVERY
    const full = this.stateT <= 0
    if (full) this.stateT = STATE_EVERY
    const rects = this.packDust()
    const clears = [...e.dustClears]
    e.dustClears.clear()
    for (const en of e.enemies) en.nid ??= ++this.seq
    const me = { x: s.px, y: s.py, a: e.pl.a, walk: e.pl.walk, moving: e.pl.moving, aimA: e.aimA }
    const players = [pose(1, me, { suit: s.suit, lv: look(s.lv), tipOff: off(me, e.tip), fill: s.bucket / e.capacity() })]
    for (const m of e.mates) {
      if (m.hidden) continue
      if (m.p) players.push(pose(m.id, m, { suit: m.suit, lv: look(m.p.lv), tipOff: off(m, m.input?.tip), fill: m.p.bucket / e.capacity(m.p) }))
      else players.push(pose(m.id, m, { suit: playerSuit(m.id, s.suit), fill: s.bucket / e.capacity() })) // compañero local
    }
    const common = {
      t: 'snap',
      wait: this.waitReason(),
      hp: s.hp, bucket: s.bucket, coins: s.coins, total: s.total,
      buffs: { ...e.buffs },
      enemies: plain(e.enemies),
      bullets: e.bullets.map((b) => [b.x, b.y, b.a, b.speed, b.color, b.life]),
      orbs: e.orbs.map((o) => ({ x: o.x, y: o.y, vx: o.vx, vy: o.vy, r: o.r, color: o.color, fin: !!o.fin, life: o.life })),
      crystals: e.crystals.map((c) => ({ x: c.x, y: c.y })),
      robots: e.robots.map((rb) => ({ bay: rb.bay, zone: rb.zone, x: rb.x, y: rb.y, a: rb.a })),
      event: e.event ? { ...e.event } : null,
      blasts: e.blasts.filter((b) => !b.cave).map((b) => ({ ...b })),
      floats: e.floats.filter((f) => !f.cave).map((f) => ({ ...f })),
    }
    for (const g of this.guests.values()) {
      const m = g.mate
      const p = m.p
      // sus órdenes de trabajo (objetivos de kg barridos), como en su partida
      const G = goal(p.goal)
      if (p.total >= G.target) { p.coins += G.reward; p.goal++; e.tell(p, `¡Objetivo cumplido! +${Math.floor(G.reward)} monedas`) }
      // mini-zonas que le interesan: la suya y las de alrededor
      const here = m.input ? zoneAt(m.input.x, m.input.y) : zoneAt(s.px, s.py)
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
        dust: rects.filter((r) => g.sent.has(r.i) && !fresh.has(r.i)),
        clears: clears.filter((i) => g.sent.has(i) && !fresh.has(i)),
        zones,
        you: { ...plain({ bucket: p.bucket, coins: p.coins, hp: p.hp, total: p.total, lv: p.lv, goal: p.goal, suit: p.suit }), deaths: m.deaths ?? 0, notes: (p.notes ?? []).splice(0) },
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
    onOpen: () => link.send({ t: 'hello', p: walletOf(wallet) }), // te presentas con tu ficha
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
  return {
    send: link.send,
    close: link.close,
    attach(e) { engine = e; for (const d of queue.splice(0)) e.receive(d) },
  }
}

// El estado inicial del invitado: la partida del anfitrión, con él en la Luna al lado del anfitrión
// (con tu ficha: tu dinero, tus mejoras…)
export function guestState(w, wallet) {
  return { ...w.s, ...walletOf(wallet), px: mod(w.at[0] + 60, WORLD_W), py: mod(w.at[1] + 40, WORLD_H), scene: 'moon', tut: -1, tips: [] }
}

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
    this.deaths = 0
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
      const own = {}
      for (const k of [...OWN, ...WALLET]) own[k] = s[k]
      Object.assign(s, d.s, own)
      setMined(s.mined)
      if (s.moon !== this.moon) { this.moon = s.moon; this.zones.clear(); this.packed = {} } // luna nueva
      this.zoneClean = d.zoneClean
    }
    // tu ficha (la lleva el anfitrión)
    const you = d.you
    if (you.hp < s.hp - 0.5) { this.hurtFlash = 1; this.shake = 1 }
    Object.assign(s, { bucket: you.bucket, coins: you.coins, hp: you.hp, total: you.total, lv: you.lv, goal: you.goal, suit: you.suit })
    this.mySuit = d.mySuit
    for (const n of you.notes) this.notices.push(n)
    // te han derrotado: vuelves a la puerta de la base
    if (you.deaths !== this.deaths) {
      this.deaths = you.deaths
      s.px = SPAWN.x
      s.py = SPAWN.y
      this.tip = this.brush = null
    }
    this.buffs = d.buffs
    this.wait = d.wait
    // jugadores (el anfitrión y los demás invitados)
    const seen = new Set()
    for (const p of d.players) {
      seen.add(p.id)
      let m = this.mateMap.get(p.id)
      if (!m) { m = { ...makeMate(p.id), x: p.x, y: p.y }; this.mateMap.set(p.id, m) }
      Object.assign(m, { tx: p.x, ty: p.y, a: p.a, walk: p.walk, moving: p.moving, aimA: p.aimA, suit: p.suit, lv: p.lv, tipOff: p.tipOff, fill: p.fill, hidden: false })
      if (p.id === 1) this.host = p
    }
    for (const id of this.mateMap.keys()) if (!seen.has(id)) this.mateMap.delete(id)
    if (!seen.has(1)) this.host = null
    this.mates = [...this.mateMap.values()]
    // enemigos: se mueven suavemente hacia donde dice el anfitrión
    const live = new Map()
    for (const en of d.enemies) {
      const old = this.enemyMap.get(en.nid)
      const x = old ? old.x : en.x, y = old ? old.y : en.y
      live.set(en.nid, Object.assign(old || {}, en, { x, y, tx: en.x, ty: en.y }))
    }
    this.enemyMap = live
    this.enemies = [...live.values()]
    this.bullets = d.bullets.map(([x, y, a, speed, color, life]) => ({ x, y, a, speed, color, life }))
    this.orbs = d.orbs
    this.crystals = d.crystals
    this.robots = d.robots
    this.event = d.event
    this.blasts = d.blasts
    this.floats = d.floats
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
    if (!this.wait && this.host) this.guestWalk(dt)
    else this.pl.moving = false
    if (!this.pl.moving) this.staminaMul(dt, false)
    // apuntar: con el ratón o al enemigo más cercano (como el jugador 1)
    if (this.firing && this.aim) this.aimA = Math.atan2(this.aim[1] - this.H / 2, this.aim[0] - this.W / 2)
    else this.aimA = nearestAim(this, { x: s.px, y: s.py }) ?? this.pl.a
    this.sendT -= dt
    if (this.sendT <= 0) {
      this.sendT = INPUT_EVERY
      const fire = !this.paused && !this.wait && (this.firing || this.keys.has('fire'))
      const pt = (q) => (q ? { x: q.x, y: q.y } : null)
      this.link.send({ t: 'in', x: s.px, y: s.py, a: this.pl.a, walk: this.pl.walk, moving: this.pl.moving, fire, aimA: this.aimA, tip: pt(this.tip), brush: pt(this.brush) })
    }
    // lo de los demás se mueve suave entre foto y foto
    for (const m of this.mates) chase(m, dt)
    for (const en of this.enemies) chase(en, dt)
    for (const b of this.bullets) { b.x = mod(b.x + Math.cos(b.a) * b.speed * dt, WORLD_W); b.y = mod(b.y + Math.sin(b.a) * b.speed * dt, WORLD_H) }
    for (const o of this.orbs) { o.x = mod(o.x + o.vx * dt, WORLD_W); o.y = mod(o.y + o.vy * dt, WORLD_H) }
    for (const b of this.blasts) b.t += dt * 2.5
    this.blasts = this.blasts.filter((b) => b.t < 1)
    // junto a la base: vender y comprar (dentro solo puede estar el anfitrión)
    const bd = Math.hypot(wrapD(s.px - BASE.x, WORLD_W), wrapD(s.py - BASE.y, WORLD_H))
    this.prompt = !this.wait && bd < BASE.r * 3 ? { text: 'Pulsa E: vender y comprar', ok: true } : null
    if (this.ePressed) { this.ePressed = false; if (this.prompt && !this.paused) this.openDoor = true } // lo recoge GuestGame
    this.manageTimer -= dt
    if (this.manageTimer <= 0) { this.manageTimer = 1; this.manageZones() }
    this.clean = this.zoneClean[zoneAt(s.px, s.py)] || 0
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2)
    this.shake = Math.max(0, this.shake - dt * 3)
    for (const p of this.particles) p.t += dt / p.d
    this.particles = this.particles.filter((p) => p.t < 1)
    for (const f of this.floats) f.t += dt
    this.floats = this.floats.filter((f) => f.t < (f.life ?? 1.4))
  }

  // Andar en la superficie: como el jugador 1, pero sin picar (lo hace el anfitrión), sin entrar en la base
  // y sin alejarse demasiado del anfitrión
  guestWalk(dt) {
    const s = this.s, p = this.pl
    const [dx, dy] = this.moveDir()
    p.moving = !this.paused && !!(dx || dy)
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 11)
      const len = Math.hypot(dx, dy)
      const v = this.vehicle().v * (this.buffs.turbo ? 1.5 : 1) * (hasSkill(s, 'speed') ? 1.12 : 1) * this.staminaMul(dt, true) * dt
      p.walk += dt * 12
      const pr = BODY_R + 2 + this.vehicle().w * 0.4
      let [nx, ny] = pushOut(s.px + (dx / len) * v, s.py + (dy / len) * v, pr)
      ;[nx, ny] = this.pushSites(nx, ny, pr)
      // la base es un obstáculo (dentro solo puede estar el anfitrión)
      const bx = wrapD(nx - BASE.x, WORLD_W), by = wrapD(ny - BASE.y, WORLD_H), bd = Math.hypot(bx, by), bmin = BASE.r * 0.85
      if (bd < bmin && bd > 0.01) { nx = BASE.x + (bx / bd) * bmin; ny = BASE.y + (by / bd) * bmin }
      s.px = mod(nx, WORLD_W)
      s.py = mod(ny, WORLD_H)
    }
    // atado al anfitrión
    const h = this.host
    const hx = wrapD(s.px - h.x, WORLD_W), hy = wrapD(s.py - h.y, WORLD_H), hd = Math.hypot(hx, hy)
    if (hd > GUEST_LEASH) { s.px = mod(h.x + (hx / hd) * GUEST_LEASH, WORLD_W); s.py = mod(h.y + (hy / hd) * GUEST_LEASH, WORLD_H) }
    s.sector = zoneAt(s.px, s.py)
    this.sweepPlayer() // barre en tu pantalla al momento; lo de verdad lo hace el anfitrión
  }

  // En la partida de otro no se cobran robots con el ratón: solo se dispara
  clickRobot() {
    return false
  }
}

