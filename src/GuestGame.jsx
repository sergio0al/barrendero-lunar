import { useCallback, useEffect, useRef, useState } from 'react'
import GameCanvas from './components/GameCanvas'
import Hud, { btn, Key, panel } from './components/Hud'
import { tr } from './i18n'
import Minimap from './components/Minimap'
import TouchControls from './components/TouchControls'
import SkillTree from './components/SkillTree'
import Refinery from './components/Refinery'
import Roulette from './components/Roulette'
import RoomIntro from './components/RoomIntro'
import { refineRate } from './game/structures'
import ToolShop from './components/ToolShop'
import Armory from './components/Armory'
import Vehicles from './components/Vehicles'
import Wardrobe from './components/Wardrobe'
import Garage from './components/Garage'
import SuperShip from './components/SuperShip'
import Diary from './components/Diary'
import StationNote from './components/StationNote'
import QuestDialog from './components/QuestDialog'
import Settings from './components/Settings'
import DeathScreen from './components/DeathScreen'
import { moonUnlocks } from './game/unlocks'
import RoomNews from './components/RoomNews'
import { useTouch, useUiScale } from './ui'
import { moonMapSize, setMapSize } from './game/map'
import { GuestEngine, WALLET, guestState, joinGame, walletOf } from './game/online'
import { newState } from './game/config'
import { netError } from './game/net'
import { saveKeyOf } from './saves'
import { diaryFound } from './game/diary'

const WAIT_TEXT = {
  final: 'El anfitrión está luchando contra el jefe final…',
}
// salas de la base que puede usar un invitado (con su dinero); las demás son de la partida del anfitrión
// (todas: lo de la partida, como los robots, lo pagas tú pero se queda en la partida del anfitrión)
const MOVE_KEYS = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'])
const GUEST_SHOPS = new Set(['upgrades', 'tools', 'weapons', 'vehicles', 'suits', 'robots', 'super', 'refinery'])

const readSlot = (slot) => {
  if (slot == null) return null
  try { return JSON.parse(localStorage.getItem(saveKeyOf(slot))) } catch { return null }
}

// Guarda tu ficha (dinero, bidón, mejoras…) en tu partida. Solo eso: tu Luna y tu mapa no se tocan.
// Si la ranura estaba vacía, se crea en ella una partida nueva con tu ficha (tu Luna empieza de cero).
function saveWallet(slot, s) {
  if (slot == null || !s) return
  const saved = readSlot(slot) ?? { ...newState(), iceV: 1, volcV: 1, mapSize: moonMapSize(0) }
  const w = walletOf(s)
  for (const k of WALLET) saved[k] = w[k]
  saved.savedAt = Date.now()
  localStorage.setItem(saveKeyOf(slot), JSON.stringify(saved))
}

// Partida online como invitado: entras en la Luna de otro con tu ficha.
// Lo que ganas es tuyo y se guarda en tu partida (slot); con slot = null no se guarda nada.
export default function GuestGame({ code, slot, onExit }) {
  const store = useRef(null)
  const engineRef = useRef(null)
  const linkRef = useRef(null)
  const welcomeRef = useRef(null)
  const exitRef = useRef(onExit)
  useEffect(() => { exitRef.current = onExit }, [onExit])
  const [phase, setPhase] = useState('connecting')
  const [snap, setSnap] = useState(null)
  const [paused, setPaused] = useState(false)
  const [death, setDeath] = useState(null) // 'dead' · 'down' (pantalla al caer)
  const moonSeen = useRef(null) // luna en la que estabas: si sube, en la base te enseñan lo nuevo sala por sala
  const [panelId, setPanel] = useState(null) // null · 'upgrades' · 'tools' · 'weapons' · 'vehicles' (salas de la base)
  const panelRef = useRef(null)
  useEffect(() => {
    // al cerrar el diario (con el botón o con Esc), lo que había nuevo pasa a leído
    if (panelRef.current === 'diary' && panelId !== 'diary' && store.current) readRef.current = new Set(diaryFound(store.current).map((d) => d.key))
    panelRef.current = panelId
    const e = engineRef.current
    if (panelId !== 'roomIntro' && e?.roomIntro) e.endRoomIntro() // diálogo de la sala cerrado
    if (panelId !== 'roomNews' && e?.roomNews) e.endRoomNews() // «hay cosas nuevas» visto
  }, [panelId])
  const [intro, setIntro] = useState(null) // sala que acabas de abrir: su encargado te la explica
  const [myId, setMyId] = useState(null)
  const [note, setNote] = useState(null)
  const [showSettings, setShowSettings] = useState(false) // ajustes (desde la pausa)
  const [talk, setTalk] = useState(null) // astronauta con el que hablas (tus misiones)
  const [machine, setMachine] = useState(0) // máquina de la Refinería que estás usando
  const readRef = useRef(null) // entradas del diario que ya has leído (en esta partida online)
  const [toast, setToast] = useState(null)
  const toastQ = useRef([])
  const k = useUiScale()
  const touch = useTouch()

  // conectarse a la sala con tu ficha
  useEffect(() => {
    const link = joinGame(code, walletOf(readSlot(slot)), {
      onWelcome: (w) => {
        setMapSize(w.mapSize) // antes de crear el motor: el mapa depende de él
        store.current = guestState(w, readSlot(slot))
        welcomeRef.current = w
        setMyId(w.id)
        setPhase('playing')
      },
      onEnd: (why) => {
        saveWallet(slot, store.current)
        exitRef.current(typeof why === 'string' ? why : netError(why))
      },
    })
    linkRef.current = link
    return () => link.close()
  }, [code, slot])

  // guardar tu ficha cada pocos segundos y al cerrar
  useEffect(() => {
    if (phase !== 'playing' || slot == null) return
    const save = () => saveWallet(slot, store.current)
    const t = setInterval(save, 3000)
    window.addEventListener('beforeunload', save)
    return () => { clearInterval(t); window.removeEventListener('beforeunload', save); save() }
  }, [phase, slot])

  const create = useCallback((canvases, st) => new GuestEngine(canvases, st, linkRef.current, welcomeRef.current), [])

  // foto para la interfaz, 10 veces por segundo
  useEffect(() => {
    if (phase !== 'playing') return
    // 10 veces por segundo, y al momento cuando el motor avisa (onPoke: E, placas)
    const step = () => {
      const s = store.current
      const e = engineRef.current
      if (!s || !e) return
      e.onPoke = step
      // diario: lo nuevo para ti (lo que has leído lo llevas tú; la mesa parpadea como al anfitrión)
      readRef.current ??= new Set(s.diaryRead ?? [])
      const found = diaryFound(s)
      e.diaryNew = found.filter((d) => !readRef.current.has(d.key)).length
      e.paused = paused || panelRef.current !== null
      setDeath(e.death ?? null)
      // al pisar la placa de una sala de la base se abre su tienda
      if (e.padEntered) {
        const id = e.padEntered
        e.padEntered = null
        if (!paused && panelRef.current === null) {
          if (GUEST_SHOPS.has(id)) setPanel(id)
        }
      }
      // acabas de abrir una sala: su encargado te cuenta qué hay
      if (e.roomIntro && !paused && panelRef.current === null) { setIntro(e.roomIntro); setPanel('roomIntro') }
      // diario (mesa del Dormitorio) y terminales de la estación
      if (e.openDiary) { e.openDiary = false; if (!paused && panelRef.current === null) setPanel('diary') }
      if (e.openWheel) { e.openWheel = false; if (!paused && panelRef.current === null) setPanel('wheel') }
      if (e.openMachine != null) { const mk = e.openMachine; e.openMachine = null; if (!paused && panelRef.current === null) { setMachine(mk); setPanel('refinery') } }
      if (e.talkTo) { const name = e.talkTo; e.talkTo = null; if (!paused && panelRef.current === null) { setTalk(name); setPanel('quest') } }
      if (e.readNote != null) { const id = e.readNote; e.readNote = null; if (!paused && panelRef.current === null) { setNote(id); setPanel('note') } }
      if (moonSeen.current != null && s.moon > moonSeen.current) s.newRooms = [...new Set(moonUnlocks(s.moon).map((x) => x.roomId))]
      moonSeen.current = s.moon
      if (e.roomNews && !paused && panelRef.current === null) { setIntro(e.roomNews); setPanel('roomNews') }
      if (e.notices.length) toastQ.current.push(...e.notices.splice(0))
      if (!toastQ.current.length) setToast(null)
      setSnap({
        ...s,
        lv: { ...s.lv },
        bays: s.bays.map((b) => ({ ...b })),
        suits: [...(s.suits ?? ['white'])],
        clean: e.clean ?? 0,
        zoneClean: [...(e.zoneClean ?? [])],
        event: e.event ? { ...e.event } : null,
        buffs: { ...(e.buffs ?? {}) },
        cap: e.capacity(),
        parts: [...(s.parts ?? [])],
        facing: e.pl.a,
        stamina: e.stamina,
        tired: e.tired ?? false,
        caves: [...(s.caves ?? [])],
        ach: [...(s.ach ?? [])],
        bosses: [...(s.bosses ?? [])],
        final: !!e.final && s.scene === 'moon', // contra el jefe final: la interfaz se esconde (como al anfitrión)
        wait: e.wait,
        diaryRead: [...readRef.current],
        maxHp: e.maxHp(),
        moonTrans: !!e.moonTrans,
        maxStamina: e.maxStamina(),
        party: new Set([...e.mates.map((m) => m.id), e.myId]).size,
        // todos los demás jugadores que están en la superficie, estés donde estés (para el minimapa)
        mates: e.mates.filter((m) => m.loc === 'moon').map((m) => ({ id: m.id, x: m.x, y: m.y, a: m.a ?? 0 })),
        price: e.price(),
        refineRate: refineRate(s) * e.price(),
      })
    }
    const ui = setInterval(step, 100)
    return () => clearInterval(ui)
  }, [phase, paused])

  // avisos de uno en uno
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 2400); return () => clearTimeout(t) }
    const t = setInterval(() => { if (toastQ.current.length) setToast({ text: toastQ.current.shift(), id: Math.random() }) }, 150)
    return () => clearInterval(t)
  }, [toast])

  useEffect(() => {
    // Esc o moverte (WASD / flechas) cierran la ventana abierta, como al anfitrión (para reabrir una tienda, vuelve a pisar su placa)
    const onKey = (e) => {
      const k = e.key.toLowerCase()
      const move = MOVE_KEYS.has(k) && !e.repeat
      if (k !== 'escape' && !move) return
      if (panelRef.current) setPanel(null)
      else if (move) setPaused(false)
      else setPaused((p) => !p)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const send = (d) => linkRef.current?.send(d)
  const leave = () => { saveWallet(slot, store.current); exitRef.current(null) }
  const close = () => setPanel(null)

  if (phase === 'connecting')
    return (
      <div className="h-full grid place-items-center bg-black font-game text-white" style={{ zoom: k }}>
        <div className={`${panel} w-[min(380px,92%)]`}>
          <div className="ui-hazard h-2" />
          <div className="px-6 pt-5 pb-6 flex flex-col gap-3">
            <span className="ui-label">Partida online</span>
            <h2 className="text-2xl font-bold tracking-wide">Conectando con la sala {code}…</h2>
            <p className="text-sm text-slate-300 animate-pulse">Buscando al anfitrión</p>
            <button onClick={leave} className={`${btn} py-2.5 text-base bg-slate-700 hover:bg-slate-600 text-white`}>Cancelar</button>
          </div>
        </div>
      </div>
    )

  return (
    <div className="relative h-full flex overflow-hidden bg-black">
      <GameCanvas store={store} engineRef={engineRef} create={create} />
      {death && <div className="absolute inset-0 z-30" style={{ zoom: k }}><DeathScreen kind={death} onClose={() => { engineRef.current?.respawn(); setDeath(null) }} /></div>}
      {touch && !paused && !panelId && snap && <TouchControls engineRef={engineRef} snap={snap} k={k} onPause={() => setPaused(true)} onAchievements={() => {}} />}
      <div className="pointer-events-none absolute inset-0" style={{ zoom: k }}>
        {snap && !paused && !panelId && !snap.moonTrans && (
          <>
            <Hud snap={snap} touch={touch} />
            {!snap.final && <Minimap snap={snap} />}
            <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-sky-900/90 border border-sky-400/60 px-3 py-1 font-game text-xs font-bold tracking-widest text-sky-100">
              ONLINE · SALA {code} · JUGADOR {myId}{slot == null ? ' · SIN GUARDAR' : ''}
            </div>
          </>
        )}
        {snap?.wait && WAIT_TEXT[snap.wait] && !paused && (
          <div className="absolute inset-x-0 top-1/3 grid place-items-center font-game">
            <div className="bg-slate-900/95 border border-amber-400/60 px-5 py-3 text-lg font-bold text-amber-50">{WAIT_TEXT[snap.wait]}</div>
          </div>
        )}
        {toast && (
          <div key={toast.id} className="absolute top-[6.5rem] left-1/2 -translate-x-1/2 z-30 font-game flex items-stretch shadow-lg shadow-black/40">
            <span className="ui-hazard w-3" />
            <span className="bg-slate-900/95 border-y border-r border-amber-400/60 px-4 py-2 text-[15px] font-bold text-amber-50 tracking-wide">{tr(toast.text)}</span>

          </div>
        )}
      </div>
      {/* tiendas de la base, con tu dinero */}
      {panelId && snap && (
        <div className="absolute inset-0 z-20" style={{ zoom: k }}>
          {panelId === 'upgrades' && <SkillTree snap={snap} guest onBuy={(id) => send({ t: 'buy', kind: 'skill', id })} onClose={close} />}
          {panelId === 'wheel' && <Roulette snap={snap} onSpin={() => send({ t: 'spin' })} onClose={close} />}
          {panelId === 'refinery' && <Refinery
 key={machine} snap={snap} machine={machine} onBuy={(k) => send({ t: 'buy', kind: 'refine', id: k })} onClose={close} />}
          {panelId === 'roomIntro' && <RoomIntro key={intro} room={intro} onClose={close} />}
          {panelId === 'tools' && <ToolShop snap={snap} onBuy={(id) => send({ t: 'buy', kind: 'upgrade', id })} onClose={close} />}
          {panelId === 'weapons' && <Armory snap={snap} onBuy={() => send({ t: 'buy', kind: 'weapon' })} onClose={close} />}
          {panelId === 'vehicles' && <Vehicles snap={snap} onBuy={() => send({ t: 'buy', kind: 'vehicle' })} onClose={close} />}
          {panelId === 'robots' && <Garage snap={snap} onPay={(i) => send({ t: 'buy', kind: 'bay', id: i })} onClose={close} />}
          {panelId === 'super' && <SuperShip snap={snap} onBuild={() => send({ t: 'buy', kind: 'super' })} onClose={close} />}
          {panelId === 'diary' && <Diary state={snap} onClose={close} />}
          {panelId === 'note' && <StationNote snap={snap} note={note} onClose={close} />}
          {panelId === 'roomNews' && <RoomNews key={intro} room={intro} moonLv={snap.moon} more={engineRef.current?.newsQ?.length > 0} onClose={close} onSkip={() => { engineRef.current?.endRoomNews(true); close() }} />}

          {panelId === 'quest' && (
            <QuestDialog snap={snap} npc={talk} onClose={close}
              onAccept={() => { send({ t: 'quest', act: 'accept' }); close() }}
              onDecline={() => { send({ t: 'quest', act: 'decline' }); close() }}
              onClaim={() => { send({ t: 'quest', act: 'claim' }); close() }}
              onAbandon={() => { send({ t: 'quest', act: 'abandon' }); close() }} />
          )}
          {panelId === 'suits' && <Wardrobe snap={snap} onBuy={(id) => send({ t: 'buy', kind: 'suit', id })} onWear={(id) => send({ t: 'buy', kind: 'wear', id })} onClose={close} />}
        </div>
      )}
      {paused && showSettings && <div className="absolute inset-0 z-40" style={{ zoom: k }}><Settings onClose={() => setShowSettings(false)} /></div>}
      {paused && !showSettings && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/70 backdrop-blur-sm font-game text-white" style={{ zoom: k }} onMouseDown={() => setPaused(false)}>
          <div className={`${panel} w-[min(360px,92%)]`} onMouseDown={(e) => e.stopPropagation()}>
            <div className="ui-hazard h-2" />
            <div className="px-6 pt-5 pb-6 flex flex-col gap-3">
              <span className="ui-label">Partida online · sala {code}</span>
              <h2 className="text-3xl font-bold tracking-wide">PAUSA</h2>
              <p className="text-xs text-slate-300">
                {slot == null ? 'Juegas sin partida: al salir no se guarda nada.' : `El juego sigue para los demás. Tu dinero y tus mejoras se guardan en tu partida ${slot}.`}
              </p>
              <button onClick={() => setPaused(false)} className={`${btn} py-2.5 text-base bg-[var(--color-hazard)] text-slate-950 hover:brightness-110`}>Continuar</button>
              <button onClick={() => setShowSettings(true)} className={`${btn} py-2.5 text-base bg-slate-700 hover:bg-slate-600 text-white`}>⚙ Ajustes</button>
              <button onClick={leave} className={`${btn} py-2.5 text-base bg-slate-700 hover:bg-slate-600 text-white`}>Salir de la partida</button>
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-400"><Key k="Esc" /> volver al juego</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
