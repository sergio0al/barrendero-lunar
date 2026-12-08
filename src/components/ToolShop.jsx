import { TOOLS, fmt, moonOk } from '../game/config'
import { btn, Key, panel } from './Hud'
import { L, tr } from '../i18n'
import { Close, Coin } from './Icons'
import ToolPreview from './ToolPreview'

// Catálogo de herramientas colgadas en un panel perforado.
// Solo se puede comprar la siguiente; las demás se ven como silueta negra.
export default function ToolShop({ snap, onBuy, onClose }) {
  const owned = snap.lv.size // índice de la herramienta actual

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(1180px,96%)] flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">{tr('Herramientas')}</h2>
            <p className="text-sm text-slate-400">{L('Desbloquéalas en orden: solo puedes comprar la siguiente.', 'Unlock them in order: you can only buy the next one.', 'Schalte sie der Reihe nach frei: du kannst nur das nächste kaufen.')}</p>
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

        {/* Panel perforado */}
        <div className="p-5">
          <div
            className="rounded border-[6px] border-slate-200 shadow-inner overflow-x-auto"
            style={{
              backgroundColor: '#c3c7d0',
              backgroundImage: 'radial-gradient(circle, #2b2f3a 3.2px, transparent 3.8px)',
              backgroundSize: '30px 30px',
              backgroundPosition: '15px 15px',
            }}
          >
            <div className="flex" style={{ minWidth: TOOLS.filter((t) => moonOk(t, snap.moon)).length * 112 }}>
              {TOOLS.map((t, i) => {
                if (!moonOk(t, snap.moon)) return null // de una luna que aún no has visto: sorpresa
                const have = i <= owned
                const isNext = i === owned + 1
                const gate = !moonOk(t, snap.moon)
                const can = isNext && !gate && snap.coins >= t.cost
                return (
                  <div key={t.id} className="flex-1 flex flex-col items-center px-1 pt-3 pb-4">
                    {/* etiqueta con número */}
                    <span
                      className={`grid place-items-center size-7 rounded-md text-sm font-bold shadow ${
                        i === owned ? 'bg-amber-400 text-slate-900' : 'bg-slate-900 text-white'
                      }`}
                    >
                      {i + 1}
                    </span>

                    <button
                      onClick={() => can && onBuy('size')}
                      disabled={!can}
                      className={`relative mt-2 h-56 w-full grid place-items-end justify-center rounded-lg transition ${
                        can ? 'cursor-pointer hover:bg-white/25 ring-2 ring-emerald-400/80' : 'cursor-default'
                      } ${isNext && !can ? 'ring-2 ring-white/40' : ''}`}
                    >
                      <ToolPreview tool={t} width={110} height={210} upright silhouette={!have} />
                      {!have && !isNext && (
                        <span className="absolute top-2 right-2 text-slate-800 text-lg" title="Bloqueada">
                          🔒
                        </span>
                      )}
                    </button>

                    {/* nombre y estado */}
                    <div className="mt-2 min-h-14 flex flex-col items-center justify-start gap-1 text-center">
                      <span className={`text-sm font-bold leading-tight ${have || isNext ? 'text-slate-900' : 'text-slate-600'}`}>
                        {have || isNext ? tr(t.name) : '???'}
                      </span>
                      {t.perk && (have || isNext) && <span className="text-[10px] leading-tight text-sky-800">{tr(t.perk)}</span>}
                      {i === owned && (
                        <span className="rounded-[2px] bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-900">{L('Equipada', 'Equipped', 'Ausgerüstet')}</span>
                      )}
                      {i < owned && (
                        <span className="rounded-[2px] bg-slate-700 px-2 py-0.5 text-xs font-bold text-white">{L('Tuya', 'Owned', 'Deins')}</span>
                      )}
                      {isNext && gate && <span className="rounded-[2px] bg-indigo-500/30 px-2 py-0.5 text-xs font-bold text-indigo-900">{L('Requiere Luna', 'Requires Moon', 'Benötigt Mond')} {t.moon + 1}</span>}
                      {isNext && !gate && (
                        <button
                          onClick={() => onBuy('size')}
                          disabled={!can}
                          className={`${btn} px-3 py-1 text-sm ${can ? 'bg-emerald-500 hover:bg-emerald-400 text-white' : 'bg-slate-700 text-slate-300'}`}
                        >
                          <Coin className="size-4" /> {fmt(t.cost)}
                        </button>
                      )}
                      {i > owned + 1 && (
                        <span className="flex items-center gap-1 text-xs font-bold text-slate-600">
                          <Coin className="size-3.5" /> {fmt(t.cost)}
                        </span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>

        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> {L('cerrar (o muévete)', 'close (or move)', 'schließen (oder bewegen)')}
        </footer>
      </div>
    </div>
  )
}
