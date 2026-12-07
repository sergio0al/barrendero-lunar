import { PATCHES } from '../game/patches'
import { btn, panel } from './Hud'

// «Últimas actualizaciones»: todas las versiones del juego, la más nueva arriba
export default function Patches({ onClose }) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm" onMouseDown={onClose}>
      <div className={`${panel} w-[min(640px,94%)] max-h-[86%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <div className="flex items-center justify-between px-6 pt-4 pb-2">
          <h2 className="text-2xl font-bold tracking-wide">ÚLTIMAS ACTUALIZACIONES</h2>
          <button onClick={onClose} className={`${btn} px-4 py-1.5 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>Cerrar</button>
        </div>
        <div className="overflow-y-auto px-6 pb-5 flex flex-col gap-4">
          {PATCHES.map((p, i) => (
            <section key={p.v} className={`border-l-4 pl-4 ${i === 0 ? 'border-[var(--color-hazard)]' : 'border-slate-700'}`}>
              <div className="flex flex-wrap items-baseline gap-x-3">
                <span className={`text-lg font-bold ${i === 0 ? 'text-[var(--color-hazard)]' : 'text-white'}`}>{p.v} · {p.name}</span>
                <span className="text-xs font-bold text-slate-400">{p.date}</span>
                {i === 0 && <span className="text-[10px] font-bold tracking-widest text-slate-950 bg-[var(--color-hazard)] px-1.5 py-0.5">NUEVO</span>}
              </div>
              <ul className="mt-1 space-y-0.5 text-sm text-slate-300">
                {p.items.map((t) => <li key={t} className="flex gap-2"><span className="text-slate-500">▸</span>{t}</li>)}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  )
}
