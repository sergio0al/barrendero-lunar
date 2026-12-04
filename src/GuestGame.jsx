import { useCallback, useEffect, useRef, useState } from 'react'
import GameCanvas from './components/GameCanvas'
import Hud, { btn, Key, panel } from './components/Hud'
import Minimap from './components/Minimap'
import TouchControls from './components/TouchControls'
import Shop from './components/Shop'
import ToolShop from './components/ToolShop'
import Armory from './components/Armory'
import Vehicles from './components/Vehicles'
import { useTouch, useUiScale } from './ui'
import { fmt } from './game/config'
import { setMapSize } from './game/map'
import { GuestEngine, WALLET, guestState, joinGame, walletOf } from './game/online'
import { netError } from './game/net'
import { saveKeyOf } from './saves'

const WAIT_TEXT = {
  base: 'El anfitrión está en la base. Espera a que salga…',
  cave: 'El anfitrión ha entrado en una cueva. Espera a que salga…',
  final: 'El anfitrión está luchando contra el jefe final…',
}

const readSlot = (slot) => {
  if (slot == null) return null
  try { return JSON.parse(localStorage.getItem(saveKeyOf(slot))) } catch { return null }
}

// Guarda tu ficha (dinero, bidón, mejoras…) en tu partida. Solo eso: tu Luna y tu mapa no se tocan.
function saveWallet(slot, s) {
  const saved = readSlot(slot)
  if (!saved || !s) return // nunca se crea una partida nueva desde aquí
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
  const [panelId, setPanel] = useState(null) // null · 'door' · 'upgrades' · 'tools' · 'weapons' · 'vehicles'
  const panelRef = useRef(null)
  useEffect(() => { panelRef.current = panelId }, [panelId])
  const [myId, setMyId] = useState(null)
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
    const ui = setInterval(() => {
      const s = store.current
      const e = engineRef.current
      if (!s || !e) return
      e.paused = paused || panelRef.current !== null
      if (e.openDoor) { e.openDoor = false; if (!paused && panelRef.current === null) setPanel('door') }
      if (e.notices.length) toastQ.current.push(...e.notices.splice(0))
      if (!toastQ.current.length) setToast(null)
      setSnap({
        ...s,
        lv: { ...s.lv },
        bays: s.bays.map((b) => ({ ...b })),
        clean: e.clean ?? 0,
        zoneClean: [...(e.zoneClean ?? [])],
        event: e.event ? { ...e.event } : null,
        buffs: { ...(e.buffs ?? {}) },
        cap: e.capacity(),
        price: e.price(),
        parts: [...(s.parts ?? [])],
        facing: e.pl.a,
        stamina: e.stamina,
        tired: e.tired ?? false,
        caves: [...(s.caves ?? [])],
        ach: [...(s.ach ?? [])],
        bosses: [...(s.bosses ?? [])],
        final: false,
        wait: e.wait,
      })
    }, 100)
    return () => clearInterval(ui)
  }, [phase, paused])

  // avisos de uno en uno
  useEffect(() => {
    if (toast) { const t = setTimeout(() => setToast(null), 2400); return () => clearTimeout(t) }
    const t = setInterval(() => { if (toastQ.current.length) setToast({ text: toastQ.current.shift(), id: Math.random() }) }, 150)
    return () => clearInterval(t)
  }, [toast])

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape') return
      if (panelRef.current) setPanel(null)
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
      {touch && !paused && !panelId && snap && <TouchControls engineRef={engineRef} snap={snap} k={k} onPause={() => setPaused(true)} onAchievements={() => {}} />}
      <div className="pointer-events-none absolute inset-0" style={{ zoom: k }}>
        {snap && !paused && !panelId && (
          <>
            <Hud snap={snap} touch={touch} />
            <Minimap snap={snap} />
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
            <span className="bg-slate-900/95 border-y border-r border-amber-400/60 px-4 py-2 text-[15px] font-bold text-amber-50 tracking-wide">{toast.text}</span>
          </div>
        )}
      </div>
      {/* puerta de la base: vender el bidón y las tiendas, con tu dinero */}
      {panelId && snap && (
        <div className="absolute inset-0 z-20" style={{ zoom: k }}>
          {panelId === 'door' && (
            <div className="absolute inset-0 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={close}>
              <div className={`${panel} w-[min(400px,92%)]`} onMouseDown={(e) => e.stopPropagation()}>
                <div className="ui-hazard h-2" />
                <div className="px-6 pt-5 pb-6 flex flex-col gap-3">
                  <span className="ui-label">Base lunar · puerta</span>
                  <h2 className="text-2xl font-bold tracking-wide">VENDER Y COMPRAR</h2>
                  <p className="text-sm text-slate-300">
                    Bidón: <b>{snap.bucket.toFixed(1)} / {Math.round(snap.cap)} kg</b> · vale unas <b className="text-amber-300">{fmt(Math.floor(snap.bucket * snap.price))}</b> monedas
                  </p>
                  <button onClick={() => send({ t: 'sell' })} disabled={snap.bucket <= 0} className={`${btn} py-2.5 text-base bg-[var(--color-hazard)] text-slate-950 hover:brightness-110 disabled:opacity-40`}>Vender el bidón</button>
                  <div className="grid grid-cols-2 gap-2">
                    <button onClick={() => setPanel('upgrades')} className={`${btn} py-2 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>Mejoras</button>
                    <button onClick={() => setPanel('tools')} className={`${btn} py-2 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>Herramientas</button>
                    <button onClick={() => setPanel('weapons')} className={`${btn} py-2 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>Armería</button>
                    <button onClick={() => setPanel('vehicles')} className={`${btn} py-2 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>Vehículos</button>
                  </div>
                  <button onClick={close} className={`${btn} py-2 text-sm bg-slate-800 hover:bg-slate-700 text-slate-200`}>Cerrar</button>
                </div>
              </div>
            </div>
          )}
          {panelId === 'upgrades' && <Shop snap={snap} onBuy={(id) => send({ t: 'buy', kind: 'upgrade', id })} onClose={() => setPanel('door')} />}
          {panelId === 'tools' && <ToolShop snap={snap} onBuy={(id) => send({ t: 'buy', kind: 'upgrade', id })} onClose={() => setPanel('door')} />}
          {panelId === 'weapons' && <Armory snap={snap} onBuy={() => send({ t: 'buy', kind: 'weapon' })} onClose={() => setPanel('door')} />}
          {panelId === 'vehicles' && <Vehicles snap={snap} onBuy={() => send({ t: 'buy', kind: 'vehicle' })} onClose={() => setPanel('door')} />}
        </div>
      )}
      {paused && (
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
              <button onClick={leave} className={`${btn} py-2.5 text-base bg-slate-700 hover:bg-slate-600 text-white`}>Salir de la partida</button>
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-400"><Key k="Esc" /> volver al juego</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
