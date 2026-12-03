import { fmt } from '../game/config'
import { MINERALS } from '../game/boulders'
import { btn, Key, panel } from './Hud'
import { Close } from './Icons'

const ORES = MINERALS.filter((m) => m.id !== 'stone')

// Cristal dibujado con CSS en el color del mineral
function Gem({ m, known, size = 56 }) {
  const bg = known ? `linear-gradient(135deg, ${m.light} 0%, ${m.color} 55%, #0f172a 130%)` : '#1e293b'
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      {known && <div className="absolute inset-1 rounded-full blur-md opacity-50" style={{ background: m.color }} />}
      <div
        className="relative rotate-45 ring-2"
        style={{ width: size * 0.56, height: size * 0.56, background: bg, '--tw-ring-color': known ? m.light : '#334155', boxShadow: known ? `inset -4px -4px 0 rgba(0,0,0,0.25)` : 'none' }}
      />
      {known && <div className="absolute size-1.5 rounded-full bg-white/90" style={{ top: size * 0.3, left: size * 0.38 }} />}
    </div>
  )
}

// Inventario: los minerales que llevas picados (servirán para fabricar cosas)
export default function Inventory({ snap, onClose }) {
  const ores = snap.ores ?? {}
  const st = snap.stats ?? {}
  const total = ORES.reduce((a, m) => a + (ores[m.id] || 0), 0)

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(820px,94vw)] max-h-[90vh] flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">Inventario</h2>
            <p className="text-sm text-slate-400">Minerales que has picado en las rocas. Las grandes dan el doble.</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-right">
              <span className="ui-label block">Total</span>
              <span className="text-xl font-bold tabular-nums">{fmt(total)}</span>
            </span>
            <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label="Cerrar">
              <Close className="size-5" />
            </button>
          </div>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-5 overflow-y-auto">
          {ORES.map((m) => {
            const n = ores[m.id] || 0
            const known = n > 0 || (st['mineral_' + m.id] || 0) > 0
            return (
              <div
                key={m.id}
                className="rounded p-3 flex flex-col items-center gap-1.5 ring-1 bg-white/5"
                style={{ '--tw-ring-color': known ? m.color + '99' : 'rgba(255,255,255,0.1)' }}
              >
                <Gem m={m} known={known} />
                <span className="font-bold text-center leading-tight">{known ? m.name : '???'}</span>
                <span className="text-[11px] font-semibold uppercase tracking-wide" style={{ color: known ? m.light : '#64748b' }}>
                  {m.rarity}
                </span>
                <span className="mt-1 text-3xl font-bold tabular-nums leading-none">{fmt(n)}</span>
                <span className="text-[11px] text-slate-500">{m.chance}% de las rocas</span>
              </div>
            )
          })}
        </div>

        <p className="px-6 text-sm text-slate-400">
          Pica las rocas con vetas de colores empujando contra ellas. Pronto podrás usar los minerales para fabricar mejoras.
        </p>
        <footer className="flex items-center gap-2 px-6 py-4 text-sm text-slate-400">
          <Key k="I" /> o <Key k="Esc" /> cerrar
        </footer>
      </div>
    </div>
  )
}
