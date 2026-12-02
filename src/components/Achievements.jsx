import { fmt } from '../game/config'
import { ACHIEVEMENTS } from '../game/achievements'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'

// Lista de logros (tecla L)
export default function Achievements({ snap, onClose }) {
  const got = new Set(snap.ach ?? [])
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(860px,94vw)] max-h-[88vh] flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">Logros</h2>
            <p className="text-sm text-slate-400">
              {got.size} de {ACHIEVEMENTS.length} conseguidos · cada logro da monedas
            </p>
          </div>
          <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label="Cerrar">
            <Close className="size-5" />
          </button>
        </header>
        <div className="px-6 pt-4">
          <div className="h-2.5 rounded-full bg-slate-950/70 overflow-hidden">
            <div className="h-full bg-amber-400" style={{ width: `${(got.size / ACHIEVEMENTS.length) * 100}%` }} />
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-2.5 p-5 overflow-y-auto">
          {ACHIEVEMENTS.map((a) => {
            const ok = got.has(a.id)
            return (
              <div key={a.id} className={`flex items-center gap-3 rounded-xl p-3 ring-1 ${ok ? 'bg-amber-400/10 ring-amber-400/60' : 'bg-white/5 ring-white/10'}`}>
                <span className={`grid place-items-center size-11 shrink-0 rounded-full text-2xl ${ok ? 'bg-amber-400/20' : 'bg-slate-800 grayscale opacity-50'}`}>{a.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className={`font-bold ${ok ? 'text-amber-300' : ''}`}>{a.name}</div>
                  <div className="text-sm text-slate-400">{a.desc}</div>
                </div>
                <span className={`flex items-center gap-1 text-sm font-bold ${ok ? 'text-emerald-400' : 'text-slate-500'}`}>
                  {ok ? '✓' : <><Coin className="size-4" />{fmt(a.reward)}</>}
                </span>
              </div>
            )
          })}
        </div>
        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="L" /> abrir / cerrar
        </footer>
      </div>
    </div>
  )
}
