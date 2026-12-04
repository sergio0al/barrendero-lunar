import { useCallback, useEffect, useRef, useState } from 'react'
import GameCanvas from './components/GameCanvas'
import Hud, { btn, Key, panel } from './components/Hud'
import Minimap from './components/Minimap'
import TouchControls from './components/TouchControls'
import { useTouch, useUiScale } from './ui'
import { setMapSize } from './game/map'
import { GuestEngine, guestState, joinGame } from './game/online'
import { netError } from './game/net'

const WAIT_TEXT = {
  base: 'El anfitrión está en la base. Espera a que salga…',
  cave: 'El anfitrión ha entrado en una cueva. Espera a que salga…',
  final: 'El anfitrión está luchando contra el jefe final…',
}

// Partida online como invitado: te unes a la partida de otro con su código.
// No se guarda nada: el progreso se queda en la partida del anfitrión.
export default function GuestGame({ code, onExit }) {
  const store = useRef(null)
  const engineRef = useRef(null)
  const linkRef = useRef(null)
  const welcomeRef = useRef(null)
  const exitRef = useRef(onExit)
  useEffect(() => { exitRef.current = onExit }, [onExit])
  const [phase, setPhase] = useState('connecting')
  const [snap, setSnap] = useState(null)
  const [paused, setPaused] = useState(false)
  const [myId, setMyId] = useState(null)
  const k = useUiScale()
  const touch = useTouch()

  // conectarse a la sala
  useEffect(() => {
    const link = joinGame(code, {
      onWelcome: (w) => {
        setMapSize(w.mapSize) // antes de crear el motor: el mapa depende de él
        store.current = guestState(w)
        welcomeRef.current = w
        setMyId(w.id)
        setPhase('playing')
      },
      onEnd: (why) => exitRef.current(typeof why === 'string' ? why : netError(why)),
    })
    linkRef.current = link
    return () => link.close()
  }, [code])

  const create = useCallback((canvases, st) => new GuestEngine(canvases, st, linkRef.current, welcomeRef.current), [])

  // foto para la interfaz, 10 veces por segundo
  useEffect(() => {
    if (phase !== 'playing') return
    const ui = setInterval(() => {
      const s = store.current
      const e = engineRef.current
      if (!s || !e) return
      e.paused = paused
      setSnap({
        ...s,
        lv: { ...s.lv },
        bays: s.bays.map((b) => ({ ...b })),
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
        final: false,
        wait: e.wait,
      })
    }, 100)
    return () => clearInterval(ui)
  }, [phase, paused])

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') setPaused((p) => !p) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const leave = () => exitRef.current(null)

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
      {touch && !paused && snap && <TouchControls engineRef={engineRef} snap={snap} k={k} onPause={() => setPaused(true)} onAchievements={() => {}} />}
      <div className="pointer-events-none absolute inset-0" style={{ zoom: k }}>
        {snap && !paused && (
          <>
            <Hud snap={snap} touch={touch} />
            <Minimap snap={snap} />
            <div className="absolute top-3 left-1/2 -translate-x-1/2 bg-sky-900/90 border border-sky-400/60 px-3 py-1 font-game text-xs font-bold tracking-widest text-sky-100">
              ONLINE · SALA {code} · JUGADOR {myId}
            </div>
          </>
        )}
        {snap?.wait && WAIT_TEXT[snap.wait] && !paused && (
          <div className="absolute inset-x-0 top-1/3 grid place-items-center font-game">
            <div className="bg-slate-900/95 border border-amber-400/60 px-5 py-3 text-lg font-bold text-amber-50">{WAIT_TEXT[snap.wait]}</div>
          </div>
        )}
      </div>
      {paused && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/70 backdrop-blur-sm font-game text-white" style={{ zoom: k }} onMouseDown={() => setPaused(false)}>
          <div className={`${panel} w-[min(360px,92%)]`} onMouseDown={(e) => e.stopPropagation()}>
            <div className="ui-hazard h-2" />
            <div className="px-6 pt-5 pb-6 flex flex-col gap-3">
              <span className="ui-label">Partida online · sala {code}</span>
              <h2 className="text-3xl font-bold tracking-wide">PAUSA</h2>
              <p className="text-xs text-slate-300">El juego sigue para los demás. Tu progreso se guarda en la partida del anfitrión.</p>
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
