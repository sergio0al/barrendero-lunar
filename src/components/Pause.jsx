import { btn, Key, panel } from './Hud'
import { useState } from 'react'
import Settings from './Settings'

// Menú de pausa (Esc): seguir jugando o guardar y volver al menú de inicio
export default function Pause({ slot, onResume, onExit, coop, onCoop, online, maxGuests, onHost, onStopHost }) {
  const [settings, setSettings] = useState(false)
  if (settings) return <Settings onClose={() => setSettings(false)} />
  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/70 backdrop-blur-sm font-game text-white" onMouseDown={onResume}>
      <div className={`${panel} w-[min(360px,92%)]`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <div className="px-6 pt-5 pb-6 flex flex-col gap-3">
          <span className="ui-label">Partida {slot} · en pausa</span>
          <h2 className="text-3xl font-bold tracking-wide">PAUSA</h2>
          <button onClick={onResume} className={`${btn} py-2.5 text-base bg-[var(--color-hazard)] text-slate-950 hover:brightness-110`}>
            Continuar
          </button>
          <button onClick={() => setSettings(true)} className={`${btn} py-2.5 text-base bg-slate-700 hover:bg-slate-600 text-white`}>
            ⚙ Ajustes
          </button>
          <button onClick={onCoop} className={`${btn} py-2.5 text-base ${coop ? 'bg-sky-600 hover:bg-sky-500' : 'bg-slate-700 hover:bg-slate-600'} text-white`}>
            {coop ? 'Quitar jugador 2' : 'Añadir jugador 2 (mismo teclado)'}
          </button>
          {coop && (
            <p className="-mt-1 text-xs text-slate-300">
              J1: WASD · Espacio dispara · J2: flechas · Enter dispara. Compartís bidón, dinero y vida.
            </p>
          )}
          {/* jugar online: abres una sala y tus amigos se unen con el código */}
          <div className="border border-sky-500/40 bg-sky-950/40 p-3 flex flex-col gap-2">
            <span className="ui-label">Jugar online</span>
            {!online?.code && !online?.error && (
              <button onClick={onHost} disabled={!!online} className={`${btn} py-2 text-sm bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:opacity-60`}>
                {online ? 'Abriendo sala…' : 'Crear sala'}
              </button>
            )}
            {online?.code && (
              <>
                <p className="text-xs text-slate-300">Dile este código a tus amigos (Menú de inicio → Unirse a partida online):</p>
                <div className="select-all bg-slate-900 border border-slate-600 py-2 text-center text-3xl font-bold tracking-[0.4em]">{online.code}</div>
                <p className="text-xs text-slate-300">Conectados: {online.n} / {maxGuests}. Se juega en tu partida (y se guarda en ella).</p>
                <button onClick={onStopHost} className={`${btn} py-2 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>Cerrar sala</button>
              </>
            )}
            {online?.error && (
              <>
                <p className="text-xs text-red-300">{online.error}</p>
                <button onClick={() => { onStopHost(); onHost() }} className={`${btn} py-2 text-sm bg-sky-500 hover:bg-sky-400 text-slate-950`}>Reintentar</button>
              </>
            )}
          </div>
          <button onClick={onExit} className={`${btn} py-2.5 text-base bg-slate-700 hover:bg-slate-600 text-white`}>
            Guardar y salir al menú
          </button>
          <p className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            <Key k="Esc" /> volver al juego
          </p>
        </div>
      </div>
    </div>
  )
}
