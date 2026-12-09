import { panel } from './Hud'
import { Close } from './Icons'
import { L, tr } from '../i18n'

// Consejo de la primera vez: sale abajo a la izquierda (donde estaba el tutorial), no para el juego
// y se va solo a los pocos segundos.
export default function TipCard({ tip, onClose }) {
  return (
    <div key={tip.id} className="hud-corner tip-in pointer-events-none absolute bottom-4 left-4 z-10 w-[min(430px,calc(100%-340px))] min-w-[280px] font-game text-white">
      <div className={`${panel} pointer-events-auto relative overflow-hidden px-5 py-4 border-l-4`} style={{ borderLeftColor: tip.color ?? '#5eead4' }}>
        <div className="flex items-center justify-between gap-3">
          <span className="ui-label" style={{ color: tip.color ?? 'rgb(94 234 212 / 0.9)' }}>{tip.label ? tr(tip.label) : L('Primera vez', 'First time', 'Zum ersten Mal')}</span>
          <button onClick={onClose} className="cursor-pointer text-slate-400 hover:text-white" aria-label="Cerrar consejo">
            <Close className="size-4" />
          </button>
        </div>
        <h3 className="mt-1 text-lg font-bold">{tr(tip.title)}</h3>
        <p className="mt-1 text-[14px] text-slate-300 leading-snug">{tr(tip.text)}</p>
        {/* barra que se vacía: lo que le queda al consejo */}
        <span className="tip-timer absolute bottom-0 left-0 h-[3px] opacity-70" style={{ background: tip.color ?? '#5eead4' }} />
      </div>
    </div>
  )
}
