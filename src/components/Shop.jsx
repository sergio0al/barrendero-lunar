import { UPGRADES, cost, fmt } from '../game/config'
import { btn, Key, panel } from './Hud'
import { Close, Coin, UpgradeIcon } from './Icons'

export default function Shop({ snap, onBuy, onClose, onReset }) {
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(720px,92%)] max-h-[85%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="text-2xl font-bold">Tienda</h2>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xl font-bold tabular-nums">
              <Coin className="size-6 text-amber-300" />
              {fmt(snap.coins)}
            </span>
            <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label="Cerrar">
              <Close className="size-5" />
            </button>
          </div>
        </header>

        <div className="grid sm:grid-cols-2 gap-3 p-5 overflow-y-auto">
          {/* las herramientas tienen su propio catálogo */}
          {UPGRADES.filter((u) => u.id !== 'size').map((u) => {
            const l = snap.lv[u.id]
            const maxed = u.max !== undefined && l >= u.max
            const c = cost(u, l)
            const can = !maxed && snap.coins >= c
            const Icon = UpgradeIcon[u.id]
            return (
              <div key={u.id} className="rounded bg-white/5 ring-1 ring-white/10 p-4 flex flex-col gap-3">
                <div className="flex items-start gap-3">
                  <div className="grid place-items-center size-11 shrink-0 rounded bg-sky-400/15 text-sky-300">
                    <Icon className="size-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold">{u.name}</span>
                      <span className="text-xs font-semibold text-slate-400 whitespace-nowrap">
                        Nv {l}
                        {u.max !== undefined && `/${u.max}`}
                      </span>
                    </div>
                    <div className="text-sm text-slate-400">{maxed ? 'Nivel máximo' : u.desc(l)}</div>
                  </div>
                </div>
                <button
                  onClick={() => onBuy(u.id)}
                  disabled={!can}
                  className={`${btn} py-2 ${maxed ? 'bg-white/10 text-slate-400' : 'bg-emerald-500 hover:bg-emerald-400 text-white'}`}
                >
                  {maxed ? (
                    'Completado'
                  ) : (
                    <>
                      <Coin className="size-4" /> {fmt(c)}
                    </>
                  )}
                </button>
              </div>
            )
          })}
        </div>

        <footer className="flex items-center justify-between px-6 py-3 border-t border-white/10 text-sm text-slate-400">
          <span className="flex items-center gap-2">
            <Key k="Esc" /> cerrar (o muévete)
          </span>
          {onReset && (
            <button onClick={onReset} className="cursor-pointer hover:text-red-400">
              Reiniciar partida
            </button>
          )}
        </footer>
      </div>
    </div>
  )
}
