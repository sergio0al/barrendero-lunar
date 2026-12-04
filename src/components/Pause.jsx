import { btn, Key, panel } from './Hud'
import { toggleFullscreen } from '../ui'

// Menú de pausa (Esc): seguir jugando o guardar y volver al menú de inicio
export default function Pause({ slot, onResume, onExit, coop, onCoop }) {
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
          {document.fullscreenEnabled && (
            <button onClick={toggleFullscreen} className={`${btn} py-2.5 text-base bg-slate-700 hover:bg-slate-600 text-white`}>
              {document.fullscreenElement ? 'Salir de pantalla completa' : 'Pantalla completa'}
            </button>
          )}
          <button onClick={onCoop} className={`${btn} py-2.5 text-base ${coop ? 'bg-sky-600 hover:bg-sky-500' : 'bg-slate-700 hover:bg-slate-600'} text-white`}>
            {coop ? 'Quitar jugador 2' : 'Añadir jugador 2 (mismo teclado)'}
          </button>
          {coop && (
            <p className="-mt-1 text-xs text-slate-300">
              J1: WASD · Espacio dispara · J2: flechas · Enter dispara. Compartís bidón, dinero y vida.
            </p>
          )}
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
