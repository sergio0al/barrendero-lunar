import { fmt } from '../game/config'
import { OFFLINE_RATE, REFINE_MAX, REFINE_MAX_OFFLINE, refineCost, refineKg, refineLv } from '../game/structures'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'

// Refinería: ingresos pasivos. Cada nivel refina más polvo por segundo (se paga a tu precio del polvo),
// también mientras estás fuera de la base, y a medio ritmo mientras no juegas (hasta 8 h).
export default function Refinery({ snap, onBuy, onClose }) {
  const l = refineLv(snap)
  const price = snap.price ?? 0
  const now = refineKg(l) * price
  const next = refineKg(l + 1) * price
  const c = refineCost(l)
  const top = l >= REFINE_MAX
  const can = !top && snap.coins >= c
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(560px,94%)] flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">Refinería</h2>
            <p className="text-sm text-slate-400">Convierte polvo en monedas ella sola, sin que tengas que barrer.</p>
          </div>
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
        <div className="flex flex-col gap-4 p-6">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="rounded bg-white/5 ring-1 ring-white/10 p-3">
              <div className="ui-label text-slate-400">Nivel</div>
              <div className="text-3xl font-bold text-lime-300">{l}<span className="text-base text-slate-400">/{REFINE_MAX}</span></div>
            </div>
            <div className="rounded bg-white/5 ring-1 ring-white/10 p-3">
              <div className="ui-label text-slate-400">Ingresos</div>
              <div className="flex items-center justify-center gap-1 text-3xl font-bold text-amber-300 tabular-nums">
                <Coin className="size-6" /> {fmt(now)}<span className="text-base text-slate-400">/s</span>
              </div>
            </div>
          </div>
          <p className="text-sm text-slate-300">
            {!top && <>Siguiente nivel: <b className="text-amber-200">{fmt(next)}/s</b>. </>} Al subir el valor del polvo (Laboratorio, lunas nuevas) la Refinería
            gana más sola. Sin jugar trabaja al {Math.round(OFFLINE_RATE * 100)} % durante {REFINE_MAX_OFFLINE / 3600} h como mucho.
          </p>
          <button onClick={onBuy} disabled={!can} className={`${btn} py-3 text-lg bg-lime-500 hover:bg-lime-400 text-slate-950`}>
            {top ? 'Nivel máximo' : <>{l === 0 ? 'Poner en marcha' : 'Ampliar'} · <Coin className="size-5" /> {fmt(c)}</>}
          </button>
        </div>
        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> cerrar
        </footer>
      </div>
    </div>
  )
}
