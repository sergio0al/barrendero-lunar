import { STATION_NOTES } from '../game/research'
import { btn, Key } from './Hud'
import { Close } from './Icons'
import { L, tr } from '../i18n'

// Terminal de la estación abandonada: una nota de lo que pasó, en pantalla verde
export default function StationNote({ snap, note, onClose }) {
  const n = STATION_NOTES.find((x) => x.id === note)
  if (!n) return null
  const read = snap.notes?.length ?? 0
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game" onMouseDown={onClose}>
      <div
        className="w-[min(600px,94%)] rounded-[6px] border-[10px] border-slate-700 bg-[#03140a] px-6 py-5 shadow-2xl"
        style={{ boxShadow: 'inset 0 0 60px rgba(34,197,94,0.15), 0 20px 60px rgba(0,0,0,0.6)' }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-emerald-600">{L(`Terminal · nota ${read} / ${STATION_NOTES.length} encontradas`, `Terminal · note ${read} / ${STATION_NOTES.length} found`, `Terminal · Notiz ${read} / ${STATION_NOTES.length} gefunden`)}</span>
            <h2 className="mt-1 text-lg font-bold text-emerald-300">{tr(n.title)}</h2>
          </div>
          <button onClick={onClose} className={`${btn} size-8 bg-emerald-900/60 hover:bg-emerald-800 text-emerald-200`} aria-label={L('Cerrar', 'Close', 'Schließen')}>
            <Close className="size-4" />
          </button>
        </div>
        <p className="mt-3 font-mono text-[15px] leading-relaxed text-emerald-200" style={{ textShadow: '0 0 6px rgba(74,222,128,0.5)' }}>
          {tr(n.text)}
          <span className="ml-1 inline-block h-4 w-2 translate-y-0.5 animate-pulse bg-emerald-300" />
        </p>
        <div className="mt-4 flex items-center gap-1.5 text-xs text-emerald-700"><Key k="Esc" /> {L('cerrar', 'close', 'schließen')}</div>
      </div>
    </div>
  )
}
