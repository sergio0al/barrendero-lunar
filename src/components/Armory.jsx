import { useEffect, useRef } from 'react'
import { fmt, moonOk } from '../game/config'
import { WEAPONS, drawWeapon } from '../game/aliens'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { L, tr } from '../i18n'
import { Close, Coin } from './Icons'

function WeaponPreview({ id }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, 110, 60, (o) => drawWeapon(o, id, 0, 0, 0, 3), { maxScale: 3 })
  }, [id])
  return <canvas ref={ref} style={{ width: 110, height: 60 }} />
}

// Armería: ranura de arma. Siempre llevas la mejor que tengas.
export default function Armory({ snap, onBuy, onClose }) {
  const owned = snap.lv.gun || 0
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(860px,94%)] max-h-[90%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">{tr('Armería')}</h2>
            <p className="text-sm text-slate-400">{L('Para defenderte de los aliens. Dispara con el ratón (apunta y haz clic) o con la barra espaciadora (apunta sola al más cercano).', 'To defend yourself from aliens. Shoot with the mouse (aim and click) or the space bar (auto-aims at the nearest).', 'Zur Verteidigung gegen Aliens. Schieß mit der Maus (zielen und klicken) oder der Leertaste (zielt automatisch auf den nächsten).')}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xl font-bold tabular-nums">
              <Coin className="size-6 text-amber-300" />
              {fmt(snap.coins)}
            </span>
            <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label={L('Cerrar', 'Close', 'Schließen')}>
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
            const noHeart = w.needHeart && !snap.heart // Cañón criogénico: pide el Corazón Glacial
            const can = isNext && !gate && !noHeart && snap.coins >= w.cost
            return (
              <div
                key={w.id}
                className={`rounded p-3 flex flex-col items-center gap-2 ring-1 ${
                  i === owned ? 'bg-red-500/10 ring-red-400' : isNext ? 'bg-white/5 ring-emerald-400/60' : 'bg-white/5 ring-white/10'
                } ${i > owned + 1 ? 'opacity-50' : ''}`}
              >
                <WeaponPreview id={w.id} />
                <span className="font-bold">{tr(w.name)}</span>
                {w.perk && <span className="text-center text-[11px] leading-tight text-cyan-200">{tr(w.perk)}</span>}
                <div className="flex flex-wrap justify-center gap-1 text-xs font-semibold">
                  <span className="rounded-[2px] bg-slate-950/70 px-2 py-0.5">{L('daño', 'damage', 'Schaden')} {w.dmg}{w.shots > 1 ? ` ×${w.shots}` : ''}</span>
                  <span className="rounded-[2px] bg-slate-950/70 px-2 py-0.5">{w.rate} {L('disparos/s', 'shots/s', 'Schuss/s')}</span>
                  {w.pierce && <span className="rounded-[2px] bg-slate-950/70 px-2 py-0.5">{L('atraviesa', 'pierces', 'durchschlägt')}</span>}
                </div>
                {i === owned && <span className="rounded-[2px] bg-red-400 px-2 py-0.5 text-xs font-bold text-slate-900">{L('Equipada', 'Equipped', 'Ausgerüstet')}</span>}
                {i < owned && <span className="rounded-[2px] bg-slate-700 px-2 py-0.5 text-xs font-bold">{L('Tuya', 'Owned', 'Deins')}</span>}
                {i > owned && gate && <span className="rounded-[2px] bg-indigo-500/30 px-2 py-0.5 text-xs font-bold text-indigo-200">{L('Requiere Luna', 'Requires Moon', 'Benötigt Mond')} {w.moon + 1}</span>}
                {i > owned && !gate && noHeart && <span className="rounded-[2px] bg-sky-500/30 px-2 py-0.5 text-xs font-bold text-sky-200">{L('Requiere el Corazón Glacial', 'Requires the Glacial Heart', 'Benötigt das Gletscherherz')}</span>}
                {i > owned && !gate && !noHeart && (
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
          <Key k="Esc" /> {L('cerrar · Se compran en orden; llevas siempre la mejor.', 'close · Bought in order; you always carry the best.', 'schließen · Werden der Reihe nach gekauft; du trägst immer die beste.')}
        </footer>
      </div>
    </div>
  )
}
