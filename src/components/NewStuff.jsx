import { btn, panel } from './Hud'
import { L, tr } from '../i18n'
import { moonUnlocks } from '../game/unlocks'
import { moon } from '../game/moons'

// Al volver a la base tras completar una luna: lo nuevo que ya está a la venta en las tiendas
export default function NewStuff({ moonLv, onClose }) {
  const items = moonUnlocks(moonLv)
  const M = moon(moonLv)
  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/70 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(440px,94%)]`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <div className="p-5">
          <div className="text-center text-xs font-bold tracking-[0.3em] text-violet-300">{L('LUNA', 'MOON', 'MOND')} {moonLv + 1} · {tr(M.name).toUpperCase()}</div>
          <div className="mt-1 text-center text-3xl font-black tracking-wide text-amber-300">{L('¡NUEVO EN LA BASE!', 'NEW AT THE BASE!', 'NEU IN DER BASIS!')}</div>
          <p className="mt-2 text-center text-sm text-slate-300">
            {items.length ? L('Con los materiales de esta luna ya se fabrican cosas nuevas. Pásate por las tiendas:', 'With this moon’s materials new things can be made. Visit the shops:', 'Mit dem Material dieses Mondes lassen sich neue Dinge bauen. Schau in den Läden vorbei:') : L('El polvo de esta luna vale más: ¡a barrer!', 'Dust on this moon is worth more: get sweeping!', 'Der Staub dieses Mondes ist mehr wert: ran ans Fegen!')}
          </p>
          <div className="mt-4 flex flex-col gap-2">
            {items.map((it) => (
              <div key={it.kind + it.name} className="flex items-center gap-3 rounded bg-white/5 px-3 py-2 ring-1 ring-amber-300/30">
                <span className="text-2xl">{it.icon}</span>
                <div className="min-w-0 flex-1">
                  <div className="font-bold leading-tight">{tr(it.name)}</div>
                  {it.perk && <div className="text-[11px] leading-tight text-cyan-200">{tr(it.perk)}</div>}
                </div>
                <span className="shrink-0 rounded-[2px] bg-violet-500/25 px-2 py-0.5 text-[11px] font-bold text-violet-100">{it.room}</span>
              </div>
            ))}
          </div>
          <button autoFocus onClick={onClose} className={`${btn} mt-5 w-full py-2.5 text-base bg-[var(--color-hazard)] text-slate-950 hover:brightness-110`}>{L('¡A por ello!', 'Let’s go!', 'Los geht’s!')}</button>
        </div>
      </div>
    </div>
  )
}
