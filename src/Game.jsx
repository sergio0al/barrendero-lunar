import { useEffect, useRef, useState } from 'react'
import GameCanvas from './components/GameCanvas'
import Hud from './components/Hud'
import { tr } from './i18n'
import SkillTree from './components/SkillTree'
import Refinery from './components/Refinery'
import Roulette from './components/Roulette'
import RoomIntro from './components/RoomIntro'
import ToolShop from './components/ToolShop'
import Minimap from './components/Minimap'
import Garage from './components/Garage'
import Vehicles from './components/Vehicles'
import Armory from './components/Armory'
import SuperShip from './components/SuperShip'
import Achievements from './components/Achievements'
import Wardrobe from './components/Wardrobe'
import Tutorial from './components/Tutorial'
import QuestDialog from './components/QuestDialog'
import Diary from './components/Diary'
import TipCard from './components/TipCard'
import TouchControls from './components/TouchControls'
import { usePortraitPhone, useTouch, useUiScale } from './ui'
import { TIPS, moonTipReady, moonTips } from './game/tips'
import { diaryFound, diaryUnread } from './game/diary'
import { QUESTS } from './game/quests'
import { STEPS } from './game/tutorial'
import { ACHIEVEMENTS } from './game/achievements'
import { LUCKY_I, MAX_VEH, SUPER, VEHICLES } from './game/vehicles'
import { WEAPONS } from './game/aliens'
import { PARTS } from './game/parts'
import { ROBOTS } from './game/robots'
import { DONE_AT, START_ZONE, ZONES, moonMapSize, setMapSize, zoneReward } from './game/map'
import { moon } from './game/moons'
import { TOOLS, UPGRADES, fmt, goal, newState } from './game/config'
import Admin from './components/Admin'
import { CAVES } from './game/cave'
import { setWorldSeed } from './game/boulders'
import { LOCKABLE } from './game/interior'
import { SPAWN } from './game/engine'
import StationNote from './components/StationNote'
import Pause from './components/Pause'
import DeathScreen from './components/DeathScreen'
import RoomNews from './components/RoomNews'
import { mapKeyOf, saveKeyOf } from './saves'
import { HostLink, MAX_GUESTS } from './game/online'
import { netError } from './game/net'
import { SKILLS, buySkill as buySkillIn, migrateSkills } from './game/skills'
import { buyRefine as buyRefineIn, offlineMax, offlineRate, refineRate } from './game/structures'
import { buildSuper as buildSuperIn, payBay as payBayIn, buySuit as buySuitIn, buyUpgrade, buyVehicle as buyVehicleIn, buyWeapon as buyWeaponIn, wearSuit as wearSuitIn } from './game/shop'

const MAP_V = 4 // versión del mapa: si cambia, el mapa empieza de nuevo (se conservan dinero y mejoras)

const fresh = () => ({ ...newState(), iceV: 1, volcV: 1 /* partida nueva: ya con las escaleras de objetos de las lunas de hielo y fuego */, mapV: MAP_V, sector: START_ZONE, px: SPAWN.x, py: SPAWN.y })

// Carga la partida y coloca sus rocas y cuevas (antes de pintar el minimapa)
// Las partidas nuevas usan el mapa grande; las guardadas antes siguen con el suyo
function load(key) {
  let saved = null
  try { saved = JSON.parse(localStorage.getItem(key)) } catch { /* corrupta: partida nueva */ }
  const mapSize = saved ? saved.mapSize ?? 'small' : moonMapSize(0) // nueva: la primera luna es pequeña
  setMapSize(mapSize) // antes de todo lo demás: la base y el mapa dependen de él
  const st = readSave(key)
  st.mapSize = mapSize
  setWorldSeed(st.seed)
  return st
}

function readSave(key) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved) {
      const base = fresh()
      const st = { ...base, ...saved, lv: { ...base.lv, ...saved.lv } }
      if (saved.seed === undefined) st.seed = 0 // partida de antes: conserva el mapa clásico
      if (saved.rooms === undefined) st.rooms = [...LOCKABLE] // partida de antes: ya tenía todas las salas
      if (saved.tut === undefined) st.tut = -1 // partida de antes: sin tutorial
      for (const u of UPGRADES) if (u.max !== undefined) st.lv[u.id] = Math.min(st.lv[u.id], u.max)
      migrateSkills(st.lv) // partidas de antes del árbol de habilidades
      if (st.mapV !== MAP_V) {
        Object.assign(st, { mapV: MAP_V, sector: START_ZONE, done: [], px: SPAWN.x, py: SPAWN.y })
        for (const b of st.bays) { b.zone = null; b.wait = null }
      }
      return st
    }
  } catch {
    /* partida corrupta: empezamos de cero */
  }
  return fresh()
}

const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])

// Una partida en marcha (slot = ranura 1, 2 o 3). onExit vuelve al menú de inicio.
export default function Game({ slot, onExit }) {
  const SAVE_KEY = saveKeyOf(slot)
  // El estado vive en un ref (el motor lo muta 60 veces/s);
  // React solo toma una "foto" unas 10 veces por segundo para pintar la UI.
  const store = useRef(null)
  if (store.current === null) store.current = load(SAVE_KEY)
  const engineRef = useRef(null)
  const [snap, setSnap] = useState(() => ({ ...store.current, clean: 0, zoneClean: [], event: null, buffs: {}, cap: 0 }))
  // null = jugando · 'upgrades' | 'tools' | 'robots' | 'vehicles' | 'weapons' | 'super' = tienda de una sala de la base
  const [shop, setShop] = useState(null)
  const [death, setDeath] = useState(null) // 'dead' · 'down' (pantalla al caer)
  const shopRef = useRef(null)
  const [coop, setCoop] = useState(false) // jugador 2 local (mismo teclado)
  // sala online abierta por ti (anfitrión): { code, n } · o { error }
  const hostRef = useRef(null)
  const [online, setOnline] = useState(null)
  const startHost = () => {
    const e = engineRef.current
    if (!e || hostRef.current) return
    setOnline({ code: null, n: 0 })
    hostRef.current = new HostLink(e, {
      onCode: (code) => setOnline((o) => ({ ...o, code })),
      onChange: (n) => setOnline((o) => (o ? { ...o, n } : o)),
      onError: (err) => { hostRef.current?.close(); hostRef.current = null; setOnline({ error: netError(err) }) },
    })
  }
  const stopHost = () => { hostRef.current?.close(); hostRef.current = null; setOnline(null) }
  useEffect(() => () => { hostRef.current?.close(); hostRef.current = null }, [])
  const [talk, setTalk] = useState(null) // astronauta con el que hablas
  const [intro, setIntro] = useState(null) // sala recién comprada cuyo encargado te habla
  const [machine, setMachine] = useState(0) // máquina de la Refinería que estás usando
  const offlineDone = useRef(false)
  const [note, setNote] = useState(null) // nota de la estación abandonada que estás leyendo
  const tutCtx = useRef({}) // datos del paso del tutorial (desde dónde empezaste a andar…)
  const [toast, setToast] = useState(null)
  // Avisos en cola: salen de uno en uno y no se tapan; si se repite el mismo, no se pone dos veces
  const toastQ = useRef([])
  const toastNow = useRef(null)
  const say = (text) => {
    const q = toastQ.current
    if (toastNow.current?.text === text || q.some((x) => x.text === text)) return
    q.push({ text, id: Date.now() + Math.random() })
    if (q.length > 5) q.splice(0, q.length - 5) // si se juntan muchos, los más viejos se descartan
  }
  const [tip, setTip] = useState(null) // consejo de la primera vez que se está enseñando
  const k = useUiScale() // en pantallas pequeñas la interfaz se encoge para que quepa
  const touch = useTouch() // jugando con el dedo: joystick y botones en pantalla
  const portrait = usePortraitPhone()
  const turnRef = useRef(false)
  useEffect(() => { turnRef.current = touch && portrait }, [touch, portrait])
  const tipRef = useRef(null)

  const refresh = () => {
    const e = engineRef.current
    setSnap({
      ...store.current,
      lv: { ...store.current.lv },
      bays: store.current.bays.map((b) => ({ ...b })),
      clean: e?.clean ?? 0,
      zoneClean: [...(e?.zoneClean ?? [])],
      event: e?.event ? { ...e.event } : null,
      buffs: { ...(e?.buffs ?? {}) },
      cap: e?.capacity() ?? 0,
      parts: [...(store.current.parts ?? [])],
      facing: e?.pl.a,
      stamina: e?.stamina,
      tired: e?.tired ?? false,
      caves: [...(store.current.caves ?? [])],
      ach: [...(store.current.ach ?? [])],
      suits: [...(store.current.suits ?? ['white'])],
      bosses: [...(store.current.bosses ?? [])],
      notes: [...(store.current.notes ?? [])],
      stats: { ...(store.current.stats ?? {}) },
      final: !!e?.final && store.current.scene === 'moon', // jefe final en marcha: la interfaz se esconde
      maxHp: e?.maxHp() ?? 100,
      moonTrans: !!e?.moonTrans,
      maxStamina: e?.maxStamina() ?? 100,
      party: e?.party() ?? 1,
      // compañeros del cooperativo que están en la superficie (para verlos en el minimapa)
      mates: (e?.mates ?? []).filter((m) => !m.hidden).map((m) => ({ id: m.id, x: m.vx ?? m.x, y: m.vy ?? m.y, a: m.a ?? 0 })),
      price: e?.price() ?? 0,
      refineRate: e ? refineRate(store.current) * e.price() : 0,
    })
  }

  // con una tienda abierta el barrendero no se mueve
  useEffect(() => {
    shopRef.current = shop
    if (engineRef.current) engineRef.current.paused = shop !== null || store.current.tut === 0
    if (shop !== 'roomIntro' && engineRef.current?.roomIntro) engineRef.current.endRoomIntro() // diálogo cerrado
    if (shop !== 'roomNews' && engineRef.current?.roomNews) engineRef.current.endRoomNews() // «hay cosas nuevas» visto
  }, [shop])

  useEffect(() => {
    // repaso de la interfaz: 10 veces por segundo, y al momento cuando el motor avisa (onPoke: E, placas)
    const step = () => {
      const s = store.current
      const e = engineRef.current
      if (e) e.onPoke = step
      // tutorial: comprobar si has hecho lo que pide el paso y mover la flecha guía
      if (e) {
        const st = s.tut >= 0 ? STEPS[s.tut] : null
        if (st?.done?.(s, e, tutCtx.current)) { s.tut++; tutCtx.current = {} }
        const now = s.tut >= 0 ? STEPS[s.tut] : null
        if (s.tut >= STEPS.length) s.tut = -1
        e.guide = now?.guide?.(s) ?? null
        // con el móvil en vertical, el juego espera; muerto sin invitados online, también (hasta Reaparecer)
        e.paused = shopRef.current !== null || s.tut === 0 || turnRef.current
        setDeath(e.death ?? null)
      }
      // Refinería: lo que ha ganado mientras no jugabas (a medio ritmo y como mucho 8 h; más con el Compresor)
      if (e && !offlineDone.current) {
        offlineDone.current = true
        const secs = Math.min(offlineMax(s), (Date.now() - (s.savedAt ?? Date.now())) / 1000)
        const got = refineRate(s) * e.price() * secs * offlineRate(s)
        if (secs > 60 && got >= 1) { s.coins += got; say(`La Refinería ha trabajado mientras no estabas: +${fmt(got)} monedas`) }
      }
      // acabas de comprar una sala: su encargado te cuenta qué hay
      if (e?.roomIntro && shopRef.current === null) { setIntro(e.roomIntro); setShop('roomIntro') }
      // luna completada: al volver a la base, lo nuevo que ya se vende en las tiendas
      // luna nueva: el encargado de la sala te cuenta lo nuevo (el paseo lo lleva el motor: checkNews)
      if (e?.roomNews && shopRef.current === null) { setIntro(e.roomNews); setShop('roomNews') }
      // has pulsado E delante de una máquina de la Refinería
      if (e?.openMachine != null) {
        const mk = e.openMachine
        e.openMachine = null
        if (shopRef.current === null) { setMachine(mk); setShop('refinery') }
      }
      // has pulsado E delante de la ruleta de la base
      if (e?.openWheel) { e.openWheel = false; if (shopRef.current === null) setShop('wheel') }
      // has pulsado E junto a un astronauta con bocadillo
      if (e?.talkTo) {
        const name = e.talkTo
        e.talkTo = null
        if (shopRef.current === null) { setTalk(name); setShop('quest') }
      }
      // estación abandonada: has leído un terminal
      if (e?.readNote != null) {
        const id = e.readNote
        e.readNote = null
        if (shopRef.current === null) { setNote(id); setShop('note') }
      }
      // al pisar la plataforma de una sala de la base se abre su tienda
      if (e?.padEntered) {
        const id = e.padEntered
        e.padEntered = null
        if (shopRef.current === null && id !== 'tolva' && id !== 'heal') setShop(id)
      }
      // ¿objetivo cumplido?
      const g = goal(s.goal)
      if (s.total >= g.target) {
        s.coins += g.reward
        s.goal++
        say(`¡Objetivo cumplido! +${fmt(g.reward)} monedas`)
      }
      // mini-zonas terminadas (por ti o por tus robots)
      const zc = e?.zoneClean ?? []
      const fin = zc.findIndex((c, i) => c >= DONE_AT && !s.done.includes(i))
      if (fin >= 0) {
        const reward = zoneReward(s.done.length) * moon(s.moon).mult
        s.done.push(fin)
        s.coins += reward
        e.net?.zoneDone(reward) // online: los invitados también cobran
        ;(s.stats ||= {}).zones = (s.stats.zones || 0) + 1
        say(`${fin === s.sector ? '¡Mini-zona limpia!' : '¡Tus robots han limpiado una mini-zona!'} +${fmt(reward)} monedas`)
      }
      // ¿luna entera limpia? → cae una piedra de lava; junto a ella, con E, sale el jefe final (lo hace
      // el motor). Si le ganas, pasas a la siguiente luna; si no, la piedra sigue ahí (va en la partida guardada)
      if (e && s.done.length >= ZONES && !s.lavaRock && !e.final && s.scene === 'moon' && !e.trans && shopRef.current === null) e.spawnLavaRock()
      // logros (uno por vez, para que se vea cada aviso)
      const got = (s.ach ||= [])
      const ach = ACHIEVEMENTS.find((a) => !got.includes(a.id) && a.test(s))
      if (ach) {
        got.push(ach.id)
        s.coins += ach.reward
        say(`🏆 Logro: ${ach.name} (+${fmt(ach.reward)})`) // se traduce al enseñarlo (tr del aviso)
      }
      const n = e?.notices
      if (n?.length) for (const text of n.splice(0)) say(text)
      // durante el viaje a la luna siguiente no sale ningún aviso arriba (esperan en la cola a que acabe)
      if (e?.moonTrans && toastNow.current) { toastNow.current = null; setToast(null) }
      // siguiente aviso de la cola
      if (!e?.moonTrans && !toastNow.current && toastQ.current.length) {
        toastNow.current = toastQ.current.shift()
        setToast(toastNow.current)
      }
      // consejos de la primera vez (después del tutorial y sin ventanas abiertas)
      if (e && (s.tut ?? -1) < 0 && shopRef.current === null && !tipRef.current && !e.final) {
        const done = (s.tips ||= [])
        // primero las novedades de la luna en la que estás (empezando por la bienvenida), luego los consejos
        const t = (moonTipReady(s, e) ? moonTips(s.moon ?? 0).find((x) => !done.includes(x.id)) : null) ?? TIPS.find((x) => !done.includes(x.id) && x.test(s, e))
        if (t) { done.push(t.id); tipRef.current = t; setTip(t) }
      }
      // diario: la mesa del Dormitorio parpadea si hay algo nuevo; con E se abre
      if (e) {
        e.diaryNew = diaryUnread(s).length
        if (e.openDiary) {
          e.openDiary = false
          s.diaryOpened = true // tutorial: ya sabes dónde está el libro de guía
          if (shopRef.current === null) setShop('diary')
        }
      }
      refresh()
    }
    const ui = setInterval(step, 100)
    const saveState = () => { store.current.savedAt = Date.now(); localStorage.setItem(SAVE_KEY, JSON.stringify(store.current)) }
    const save = setInterval(saveState, 3000)
    const saveMap = setInterval(() => engineRef.current?.saveMap(), 10000)
    const onUnload = () => {
      saveState()
      engineRef.current?.saveMap()
    }
    window.addEventListener('beforeunload', onUnload)
    return () => {
      clearInterval(ui)
      clearInterval(save)
      clearInterval(saveMap)
      window.removeEventListener('beforeunload', onUnload)
    }
  }, [SAVE_KEY])

  useEffect(() => {
    if (!toast) return
    // con más avisos esperando, cada uno dura menos
    const t = setTimeout(() => { toastNow.current = null; setToast(null) }, toastQ.current.length ? 1700 : 2600)
    return () => clearTimeout(t)
  }, [toast])

  // el consejo se quita solo tras un rato (o con el botón)
  const closeTip = () => { tipRef.current = null; setTip(null) }
  useEffect(() => {
    if (!tip) return
    const t = setTimeout(closeTip, 9000)
    return () => clearTimeout(t)
  }, [tip])

  // al cerrar el diario, lo que había nuevo pasa a leído
  const prevShop = useRef(null)
  useEffect(() => {
    if (prevShop.current === 'diary' && shop !== 'diary') {
      const s = store.current
      s.diaryRead = diaryFound(s).map((d) => d.key)
    }
    prevShop.current = shop
  }, [shop])

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase()
      const cur = shopRef.current
      // L abre los logros; Esc o moverte cierran la ventana (para reabrir una tienda, vuelve a pisar su plataforma)
      // menú de administrador
      if ((k === 'º' || k === '`' || k === 'f2') && !e.repeat) {
        e.preventDefault()
        setShop((v) => (v === 'admin' ? null : 'admin'))
        return
      }
      if (cur === 'admin') { if (k === 'escape') setShop(null); return }
      if (k === 'l' && !e.repeat) setShop((v) => (v === 'achievements' ? null : v === null ? 'achievements' : v))
      // con el jugador 2, las flechas son suyas: no cierran la ventana del jugador 1
      else if (cur && (k === 'escape' || (MOVE_KEYS.has(k) && !e.repeat && !(engineRef.current?.mates.some((m) => !m.remote) && k.startsWith('arrow'))))) setShop(null)
      else if (!cur && k === 'escape') setShop('pause')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // compras (la lógica está en game/shop.js: la usan también los invitados online)
  const shopDo = (msg) => { if (msg) say(msg); if (msg !== null) refresh() }
  const buy = (id) => shopDo(buyUpgrade(store.current, id))
  const buySkill = (id) => shopDo(buySkillIn(store.current, id))
  const buyRefine = (k) => shopDo(buyRefineIn(store.current, k))
  const buyVehicle = () => shopDo(buyVehicleIn(store.current))
  const buyWeapon = () => shopDo(buyWeaponIn(store.current))

  // Vestuario: comprar un traje te lo pone; los comprados se cambian gratis
  const buySuit = (id) => shopDo(buySuitIn(store.current, id))
  const wearSuit = (id) => shopDo(wearSuitIn(store.current, id))

  // Supernave: con las 8 piezas se construye y pasa a ser tu vehículo
  const buildSuper = () => shopDo(buildSuperIn(store.current, store.current.parts))

  // Hangar: aporta todo lo que puedas al siguiente robot de la bahía i
  const payBay = (i) => shopDo(payBayIn(store.current, i))

  const reset = () => {
    if (!confirm('¿Borrar toda la partida?')) return
    store.current = fresh()
    localStorage.removeItem(SAVE_KEY)
    engineRef.current?.reset()
    setShop(null)
  }

  const close = () => setShop(null)

  // Misiones de la tripulación
  const acceptQuest = () => {
    const s = store.current
    const o = s.questOffer
    if (!o) return
    s.quest = { ...o, start: QUESTS[o.type].value(s) }
    s.questOffer = null
    say(`Misión aceptada: ${QUESTS[o.type].short(fmt(o.target))}`)
    close()
    refresh()
  }
  const declineQuest = () => {
    store.current.questOffer = null
    close()
    refresh()
  }
  const claimQuest = () => {
    const s = store.current
    if (!s.quest) return
    s.coins += s.quest.reward
    s.stats = { ...(s.stats || {}), quests: (s.stats?.quests || 0) + 1 }
    say(`¡Misión cumplida! +${fmt(s.quest.reward)} monedas`)
    s.quest = null
    close()
    refresh()
  }
  const abandonQuest = () => {
    store.current.quest = null
    close()
    refresh()
  }

  // Tutorial: siguiente paso (o terminar) y saltarlo entero
  const tutNext = () => {
    const s = store.current
    s.tut = s.tut + 1 >= STEPS.length ? -1 : s.tut + 1
    tutCtx.current = {}
    refresh()
  }
  const tutSkip = () => {
    store.current.tut = -1
    if (engineRef.current) engineRef.current.guide = null
    refresh()
  }

  // Guardar y volver al menú de inicio
  const saveAndExit = () => {
    store.current.savedAt = Date.now()
    localStorage.setItem(SAVE_KEY, JSON.stringify(store.current))
    engineRef.current?.saveMap()
    onExit()
  }

  // ---- menú de administrador ----
  const [flags, setFlags] = useState({ god: false, speed: 1 })
  const act = (name, v) => {
    const s = store.current
    const e = engineRef.current
    if (!e) return
    const maxUp = () => {
      for (const u of UPGRADES) if (u.max !== undefined) s.lv[u.id] = u.max; else s.lv[u.id] = Math.max(s.lv[u.id], 20)
      for (const k of SKILLS) s.lv[k.id] = k.max ?? Math.max(s.lv[k.id] || 0, 20)
    }
    switch (name) {
      case 'coins': s.coins += v; break
      case 'zeroCoins': s.coins = 0; break
      case 'spins': s.spins = v ? (s.spins || 0) + v : 0; if (!v) s.spinT = 0; break

      case 'bucket': s.bucket = v === 'fill' ? e.capacity() : 0; break
      case 'god': e.god = !e.god; setFlags((f) => ({ ...f, god: e.god })); break
      case 'speed': { const n = { 1: 3, 3: 6, 6: 1 }[e.speedMul] ?? 1; e.speedMul = n; setFlags((f) => ({ ...f, speed: n })); break }
      case 'heal': s.hp = e.maxHp(); break
      case 'hurt': s.hp = Math.max(1, s.hp - 25); break
      case 'tool': s.lv.size = v; break
      case 'veh': if (v === LUCKY_I) s.lucky = true; else { s.lv.veh = v; delete s.lucky; s.superShip = v === SUPER || s.superShip } break // la Nave de la Fortuna es un premio aparte (no cambia lo comprado)
      case 'gun': s.lv.gun = v; break
      case 'robots': for (const b of s.bays) { b.model = v; b.paid = 0; b.load = 0 } break
      case 'maxUpgrades': maxUp(); break
      case 'maxAll': maxUp(); s.lv.size = TOOLS.length - 1; s.lv.veh = MAX_VEH; s.lv.gun = WEAPONS.length - 1; for (const b of s.bays) b.model = ROBOTS.length - 1; break
      case 'maxMoon': { // lo mejor que se puede comprar en la luna en la que estás (sin lo de lunas siguientes)
        const m = s.moon ?? 0, best = (list, ok = () => true) => list.reduce((b, x, i) => ((x.moon ?? 0) <= m && ok(x, i) ? i : b), 0)
        maxUp(); s.lv.size = best(TOOLS); s.lv.veh = best(VEHICLES, (x) => !x.special); s.lv.gun = best(WEAPONS); const rb = best(ROBOTS); for (const b of s.bays) { b.model = rb; b.paid = 0; b.load = 0 }
        break
      }
      case 'tp': e.adminTeleport(v[0], v[1]); break
      case 'spawn': e.adminSpawn(v); break
      case 'killAll': e.adminKillAll(); break
      case 'resetBosses': s.bosses = []; break
      case 'discover': s.caves = CAVES.map((_, i) => i); break
      case 'parts': s.parts = PARTS.map((p) => p.id); break
      case 'cleanHere': e.adminCleanHere(); break
      case 'finalBoss': e.adminFinal(); setShop(null); break
      case 'achAll': s.ach = ACHIEVEMENTS.map((a) => a.id); break
      case 'achReset': s.ach = []; break
      case 'reset': setShop(null); reset(); return
    }
    say(`Admin: ${name}`)
    refresh()
  }

  return (
    <div className="relative h-full flex overflow-hidden bg-black">
      <GameCanvas store={store} engineRef={engineRef} mapKey={mapKeyOf(slot)} />
      {/* con el dedo: joystick y botones (debajo de los paneles, que siguen pudiéndose tocar) */}
      {touch && shop === null && (
        <TouchControls engineRef={engineRef} snap={snap} k={k} onPause={() => setShop('pause')} onAchievements={() => setShop('achievements')} />
      )}
      {death && <div className="absolute inset-0 z-30" style={{ zoom: k }}><DeathScreen kind={death} onClose={() => { engineRef.current?.respawn(); setDeath(null) }} /></div>}
      {/* interfaz del juego, encogida en pantallas pequeñas */}
      <div className="pointer-events-none absolute inset-0" style={{ zoom: k }}>
        {shop === null && !snap.moonTrans && (
          <>
            <Hud snap={snap} touch={touch} />
            {snap.scene === 'moon' && !snap.final && <Minimap snap={snap} />}
            {snap.tut >= 0 && !snap.final && <Tutorial snap={snap} step={snap.tut} onNext={tutNext} onSkip={tutSkip} />}
          </>
        )}
        {toast && (
          <div
            key={toast.id}
            className="pointer-events-none absolute top-[6.5rem] left-1/2 -translate-x-1/2 z-30 font-game flex items-stretch shadow-lg shadow-black/40"
          >
            <span className="ui-hazard w-3" />
            <span className="bg-slate-900/95 border-y border-r border-amber-400/60 px-4 py-2 text-[15px] font-bold text-amber-50 tracking-wide">{tr(toast.text)}</span>
          </div>
        )}
        {tip && shop === null && !snap.final && <TipCard tip={tip} onClose={closeTip} />}
        {online?.code && shop === null && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-sky-900/90 border border-sky-400/60 px-3 py-1 font-game text-xs font-bold tracking-widest text-sky-100">
            SALA {online.code} · {online.n} {online.n === 1 ? 'INVITADO' : 'INVITADOS'}
          </div>
        )}
      </div>
      {/* ventanas (tiendas, diario, pausa…), también encogidas */}
      {shop !== null && (
        <div className="absolute inset-0 z-20" style={{ zoom: k }}>
          {shop === 'upgrades' && <SkillTree snap={snap} onBuy={buySkill} onClose={close} onReset={reset} />}
          {shop === 'refinery' && <Refinery key={machine} snap={snap} machine={machine} onBuy={buyRefine} onClose={close} />}
          {shop === 'wheel' && <Roulette snap={snap} onSpin={() => { engineRef.current?.spinWheel(); refresh() }} onClose={close} />}
          {shop === 'roomIntro' && <RoomIntro key={intro} room={intro} onClose={close} />}
          {shop === 'roomNews' && <RoomNews key={intro} room={intro} moonLv={snap.moon} more={engineRef.current?.newsQ?.length > 0} onClose={close} onSkip={() => { engineRef.current?.endRoomNews(true); close() }} />}
          {shop === 'robots' && <Garage snap={snap} onPay={payBay} onClose={close} />}
          {shop === 'vehicles' && <Vehicles snap={snap} onBuy={buyVehicle} onClose={close} />}
          {shop === 'tools' && <ToolShop snap={snap} onBuy={buy} onClose={close} />}
          {shop === 'weapons' && <Armory snap={snap} onBuy={buyWeapon} onClose={close} />}
          {shop === 'quest' && <QuestDialog snap={snap} npc={talk} onAccept={acceptQuest} onDecline={declineQuest} onClaim={claimQuest} onAbandon={abandonQuest} onClose={close} />}
          {shop === 'note' && <StationNote snap={snap} note={note} onClose={close} />}
          {shop === 'diary' && <Diary state={snap} onClose={close} />}
          {shop === 'suits' && <Wardrobe snap={snap} onBuy={buySuit} onWear={wearSuit} onClose={close} />}
          {shop === 'super' && <SuperShip snap={snap} onBuild={buildSuper} onClose={close} />}
          {shop === 'achievements' && <Achievements snap={snap} onClose={close} />}
          {shop === 'pause' && <Pause slot={slot} onResume={close} onExit={saveAndExit} coop={coop} onCoop={() => { const on = !coop; engineRef.current?.setCoop(on); setCoop(on) }} online={online} maxGuests={MAX_GUESTS} onHost={startHost} onStopHost={stopHost} />}
          {shop === 'admin' && <Admin snap={snap} flags={flags} act={act} onClose={close} />}
        </div>
      )}
      {/* móvil en vertical: no cabe, hay que girarlo */}
      {touch && portrait && (
        <div className="absolute inset-0 z-50 grid place-items-center bg-slate-950/95 px-8 text-center font-game text-white">
          <div>
            <svg viewBox="0 0 64 64" className="mx-auto size-20 rotate-90 text-amber-300 animate-pulse" fill="none" stroke="currentColor" strokeWidth="3">
              <rect x="18" y="6" width="28" height="52" rx="5" />
              <path d="M28 51h8" strokeLinecap="round" />
            </svg>
            <h2 className="mt-4 text-2xl font-bold">Gira el móvil</h2>
            <p className="mt-2 text-slate-300">El Barrendero Lunar se juega en horizontal.</p>
          </div>
        </div>
      )}
    </div>
  )
}
