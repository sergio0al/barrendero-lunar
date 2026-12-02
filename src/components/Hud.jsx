import { fmt, goal } from '../game/config'
import { moon } from '../game/moons'
import { kindById } from '../game/events'
import { Cart, Coin, Drop, Moon, Target, UpgradeIcon } from './Icons'

// Estilos compartidos: paneles de cristal oscuro y botones planos.
export const panel = 'bg-slate-900/80 backdrop-blur-md ring-1 ring-white/10 rounded-2xl shadow-lg shadow-black/30'
export const btn =
  'cursor-pointer inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition active:scale-[0.97] disabled:cursor-default disabled:opacity-40 disabled:active:scale-100'

export function Key({ k }) {
  return (
    <kbd className="inline-grid place-items-center min-w-5 h-5 px-1 rounded-md bg-black/20 text-[11px] font-bold leading-none">
      {k}
    </kbd>
  )
}

export default function Hud({ snap, onShop, onTools, onRobots, onVehicles, onSell }) {
  const g = goal(snap.goal)
  const m = moon(snap.moon)
  const prevTarget = snap.goal > 0 ? goal(snap.goal - 1).target : 0
  const gProg = Math.max(0, Math.min(1, (snap.total - prevTarget) / (g.target - prevTarget)))

  return (
    <div className="pointer-events-none absolute inset-0 font-game text-white select-none">
      {/* Arriba izquierda: dinero + tienda */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 items-stretch w-52">
        <div className={`${panel} flex items-center gap-2.5 pl-3 pr-5 py-2`}>
          <Coin className="size-7 text-amber-300" />
          <span className="text-3xl font-bold tabular-nums">{fmt(snap.coins)}</span>
        </div>
        <div className="flex flex-col gap-2 items-stretch">
          <button
            onClick={onShop}
            className={`${btn} pointer-events-auto bg-amber-400 hover:bg-amber-300 text-slate-900 px-4 py-2 text-lg shadow-lg shadow-amber-900/30`}
          >
            <Cart className="size-5" /> Tienda <Key k="P" />
          </button>
          <button
            onClick={onTools}
            className={`${btn} pointer-events-auto bg-violet-500 hover:bg-violet-400 text-white px-4 py-2 text-lg shadow-lg shadow-violet-900/30`}
          >
            <UpgradeIcon.size className="size-5" /> Herramientas <Key k="H" />
          </button>
          <button
            onClick={onRobots}
            className={`${btn} pointer-events-auto bg-teal-500 hover:bg-teal-400 text-white px-4 py-2 text-lg shadow-lg shadow-teal-900/30`}
          >
            <UpgradeIcon.robot className="size-5" /> Robots <Key k="R" />
          </button>
          <button
            onClick={onVehicles}
            className={`${btn} pointer-events-auto bg-rose-500 hover:bg-rose-400 text-white px-4 py-2 text-lg shadow-lg shadow-rose-900/30`}
          >
            <span className="text-lg leading-none">🛵</span> Vehículos <Key k="V" />
          </button>
          <button
            onClick={onSell}
            title="Ir a la primera casilla: ponte con WASD sobre la plataforma para vender"
            className={`${btn} pointer-events-auto bg-sky-500 hover:bg-sky-400 text-white px-4 py-2 text-lg shadow-lg shadow-sky-900/30`}
          >
            <Drop className="size-5" /> Ir a vender <Key k="E" />
          </button>
        </div>
      </div>

      {/* Arriba centro: objetivo */}
      <div className={`absolute top-4 left-1/2 -translate-x-1/2 w-[min(440px,46%)] ${panel} px-4 py-3`}>
        <div className="flex items-center gap-3">
          <div className="grid place-items-center size-10 shrink-0 rounded-xl bg-amber-400/15 text-amber-300">
            <Target className="size-6" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold truncate">Barre {fmt(g.target)} kg de polvo</span>
              <span className="text-sm font-semibold text-slate-300 tabular-nums whitespace-nowrap">
                {fmt(snap.total)} / {fmt(g.target)}
              </span>
            </div>
            <div className="mt-1.5 h-2 rounded-full bg-white/10 overflow-hidden">
              <div className="h-full rounded-full bg-amber-400 transition-[width]" style={{ width: `${gProg * 100}%` }} />
            </div>
          </div>
          <div className="shrink-0 rounded-lg bg-emerald-400/15 text-emerald-300 text-sm font-bold px-2 py-1">
            +{fmt(g.reward)}
          </div>
        </div>
      </div>

      {/* Mejoras temporales activas (de los regalos) */}
      {Object.keys(snap.buffs).length > 0 && (
        <div className="absolute top-[7.5rem] left-1/2 -translate-x-1/2 flex flex-wrap justify-center gap-2">
          {Object.entries(snap.buffs).map(([id, left]) => {
            const k = kindById(id)
            return (
              <div key={id} className={`${panel} flex items-center gap-2 px-3 py-1.5`} style={{ boxShadow: `0 0 0 2px ${k.color}` }}>
                <span className="size-2.5 rounded-full animate-pulse" style={{ background: k.color }} />
                <span className="font-semibold text-sm">{k.name}</span>
                <span className="text-sm font-bold tabular-nums" style={{ color: k.color }}>
                  {Math.ceil(left)}s
                </span>
              </div>
            )
          })}
        </div>
      )}

      {/* Arriba derecha: luna actual + % limpio */}
      <div className="absolute top-4 right-4 flex flex-col items-end gap-2">
        <div className={`${panel} flex items-center gap-3 pl-3 pr-4 py-2`}>
          <Moon className="size-8" style={{ color: m.accent }} />
          <div className="leading-tight">
            <div className="font-bold" style={{ color: m.accent }}>
              {m.name}
            </div>
            <div className="text-xs font-semibold text-slate-400">
              Luna {snap.moon + 1} · polvo <span className="text-emerald-300">×{fmt(m.mult)}</span>
            </div>
          </div>
        </div>
        <div className={`${panel} flex items-center gap-3 px-4 py-2`}>
          <div className="text-3xl font-bold tabular-nums text-cyan-300 leading-none">{Math.floor(snap.clean * 100)}%</div>
          <div className="text-xs font-semibold tracking-wider text-slate-400 leading-tight">
            ZONA
            <br />
            LIMPIA
          </div>
        </div>
      </div>
    </div>
  )
}
