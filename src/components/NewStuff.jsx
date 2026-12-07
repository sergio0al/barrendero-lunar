import { btn, panel } from './Hud'
import { moonUnlocks } from '../game/unlocks'
import { moon } from '../game/moons'
import { themeOf } from '../game/themes'
import { ENEMIES } from '../game/aliens'
import { SECRET, VEHICLES } from '../game/vehicles'

// Al volver a la base tras completar una luna: lo nuevo que ya está a la venta en las tiendas
export default function NewStuff({ moonLv, onClose }) {
  const items = moonUnlocks(moonLv)
  const M = moon(moonLv)
  const T = themeOf(moonLv)
  const ship = VEHICLES[SECRET[moonLv]]
  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/70 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(440px,94%)]`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <div className="p-5">
          <div className="text-center text-xs font-bold tracking-[0.3em] text-violet-300">LUNA {moonLv + 1} · {M.name.toUpperCase()}</div>
          <div className="mt-1 text-center text-3xl font-black tracking-wide text-amber-300">¡NUEVO EN LA BASE!</div>
          <p className="mt-2 text-center text-sm text-slate-300">
            {items.length ? 'Con los materiales de esta luna ya se fabrican cosas nuevas. Pásate por las tiendas:' : 'El polvo de esta luna vale más: ¡a barrer!'}
          </p>
          {T && (
            <div className="mt-3 rounded px-3 py-2 text-[12px] leading-snug ring-1" style={{ background: T.color + '1a', borderColor: T.color, color: '#e2e8f0' }}>
              <div className="font-black tracking-wider" style={{ color: T.color }}>LUNA DE {T.name.toUpperCase()}</div>
              <div>⚠ {T.hazard}</div>
              <div>👾 Bichos nuevos: {T.enemies.map((id) => ENEMIES[id]?.name ?? id).join(', ')}</div>
              <div>👑 Jefes: {T.bosses.join(', ')} · {T.final}</div>
              {ship && <div>🛸 Nave secreta: <b>{ship.name}</b> (junta las 4 piezas de esta luna)</div>}
            </div>
          )}
          <div className="mt-4 flex flex-col gap-2">
            {items.map((it) => (
              <div key={it.kind + it.name} className="flex items-center gap-3 rounded bg-white/5 px-3 py-2 ring-1 ring-amber-300/30">
                <span className="text-2xl">{it.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold leading-tight">{it.name}</div>
                  {it.perk && <div className="text-[11px] leading-tight text-cyan-200">{it.perk}</div>}
                </div>
                <span className="shrink-0 rounded-[2px] bg-violet-500/25 px-2 py-0.5 text-[11px] font-bold text-violet-100">{it.room}</span>
              </div>
            ))}
          </div>
          <button autoFocus onClick={onClose} className={`${btn} mt-5 w-full py-2.5 text-base bg-[var(--color-hazard)] text-slate-950 hover:brightness-110`}>¡A por ello!</button>
        </div>
      </div>
    </div>
  )
}
