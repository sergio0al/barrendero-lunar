import { useEffect, useRef } from 'react'
import { fmt, moonOk } from '../game/config'
import { WEAPONS, armOf, drawWeapon } from '../game/aliens'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'

function WeaponPreview({ id }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, 110, 60, (o) => drawWeapon(o, id, 0, 0, 0, 3), { maxScale: 3 })
  }, [id])
  return <canvas ref={ref} style={{ width: 110, height: 60 }} />
}

// Armería: compras la siguiente y te pones la que quieras de las tuyas (las de cada luna tienen su truco)
export default function Armory({ snap, onBuy, onEquip, onClose }) {
  const owned = snap.lv.gun || 0
  const arm = armOf(snap)
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(860px,94%)] max-h-[90%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">Armería</h2>
            <p className="text-sm text-slate-400">Para defenderte de los aliens. Dispara con el ratón (apunta y haz clic) o con la barra espaciadora (apunta sola al más cercano).</p>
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
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 p-5 overflow-y-auto">
          {WEAPONS.slice(1).map((w, k) => {
            const i = k + 1
            if (!moonOk(w, snap.moon)) return null // de una luna que aún no has visto: sorpresa
            const isNext = i === owned + 1
            const gate = !moonOk(w, snap.moon)
            const can = isNext && !gate && snap.coins >= w.cost
            return (
              <div
                key={w.id}
                className={`rounded p-3 flex flex-col items-center gap-2 ring-1 ${
                  i === arm ? 'bg-red-500/10 ring-red-400' : isNext ? 'bg-white/5 ring-emerald-400/60' : 'bg-white/5 ring-white/10'
                } ${i > owned + 1 ? 'opacity-50' : ''}`}
              >
                <WeaponPreview id={w.id} />
                <span className="font-bold">{w.name}</span>
                <div className="flex flex-wrap justify-center gap-1 text-xs font-semibold">
                  <span className="rounded-[2px] bg-slate-950/70 px-2 py-0.5">daño {w.dmg}{w.shots > 1 ? ` ×${w.shots}` : ''}</span>
                  <span className="rounded-[2px] bg-slate-950/70 px-2 py-0.5">{w.rate} disparos/s</span>
                  {w.pierce && <span className="rounded-[2px] bg-slate-950/70 px-2 py-0.5">atraviesa</span>}
                </div>
                {w.perk && <span className="text-center text-[11px] leading-tight text-cyan-200">{w.perk}</span>}
                {i === arm && <span className="rounded-[2px] bg-red-400 px-2 py-0.5 text-xs font-bold text-slate-900">Equipada</span>}
                {i <= owned && i !== arm && <button onClick={() => onEquip?.(i)} className={`${btn} px-3 py-1 text-sm bg-sky-600 hover:bg-sky-500 text-white`}>Equipar</button>}
                {i > owned && gate && <span className="rounded-[2px] bg-indigo-500/30 px-2 py-0.5 text-xs font-bold text-indigo-200">Requiere Luna {w.moon + 1}</span>}
                {i > owned && !gate && (
                  <button
                    onClick={onBuy}
                    disabled={!can}
                    className={`${btn} px-3 py-1 text-sm ${can ? 'bg-emerald-500 hover:bg-emerald-400 text-white' : 'bg-slate-700 text-slate-300'}`}
                  >
                    <Coin className="size-4" /> {fmt(w.cost)}
                  </button>
                )}
              </div>
            )
          })}
        </div>
        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> cerrar · Se compran en orden; llevas siempre la mejor.
        </footer>
      </div>
    </div>
  )
}
