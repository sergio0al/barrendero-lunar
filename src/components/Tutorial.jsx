import { STEPS } from '../game/tutorial'
import { btn, Key, panel } from './Hud'
import { L, tr } from '../i18n'

// Ventana del tutorial: la bienvenida en el centro; los pasos, abajo, sin tapar el juego
export default function Tutorial({ snap, step, onNext, onSkip }) {
  const st = STEPS[step]
  if (!st) return null
  const n = STEPS.length - 1 // la bienvenida no cuenta como paso

  if (st.modal)
    return (
      <div className="pointer-events-auto absolute inset-0 z-20 grid place-items-center bg-slate-950/70 backdrop-blur-sm font-game text-white">
        <div className={`${panel} w-[min(560px,92%)] px-7 py-6`}>
          <span className="ui-label text-amber-400/90">Tutorial</span>
          <h2 className="mt-1 text-3xl font-bold">{tr(st.title)}</h2>
          <p className="mt-3 text-[15px] text-slate-300 leading-relaxed">{tr(st.text)}</p>
          <div className="mt-4 rounded border-l-4 border-amber-400 bg-amber-400/10 px-4 py-3 text-[15px] font-semibold text-amber-50 leading-relaxed">
            {st.goal}
          </div>
          <div className="mt-6 flex items-center justify-between gap-3">
            <button onClick={onSkip} className={`${btn} px-4 py-2 text-sm bg-slate-700 hover:bg-slate-600 text-slate-200`}>
              {L('Saltar tutorial', 'Skip tutorial', 'Tutorial überspringen')}
            </button>
            <button onClick={onNext} className={`${btn} px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950`}>
              {L('Empezar', 'Start', 'Los geht’s')}
            </button>
          </div>
        </div>
      </div>
    )

  return (
    <div className="hud-corner pointer-events-none absolute bottom-4 left-4 z-10 w-[min(470px,calc(100%-340px))] min-w-[300px] font-game text-white">
      <div className={`${panel} pointer-events-auto px-5 py-4 border-l-4`} style={{ borderLeftColor: '#fbbf24' }}>
        <div className="flex items-center justify-between gap-3">
          <span className="ui-label text-amber-400/90">
            {L(`Tutorial · paso ${step} de ${n}`, `Tutorial · step ${step} of ${n}`, `Tutorial · Schritt ${step} von ${n}`)}
          </span>
          <button onClick={onSkip} className="cursor-pointer text-xs font-semibold text-slate-400 hover:text-white underline-offset-2 hover:underline">
            {L('Saltar tutorial', 'Skip tutorial', 'Tutorial überspringen')}
          </button>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-3">
          <h3 className="text-xl font-bold">{tr(st.title)}</h3>
          {st.progress && <span className="text-sm font-bold tabular-nums text-amber-300 whitespace-nowrap">{st.progress(snap)}</span>}
        </div>
        <p className="mt-1 text-[14px] text-slate-300 leading-snug">{tr(st.text)}</p>
        {st.keys && (
          <p className="hide-touch mt-2 flex flex-wrap items-center gap-1 text-[13px] text-slate-400">
            <Key k="E" /> {L('cuevas y comprar salas', 'caves and buying rooms', 'Höhlen und Räume kaufen')} · <Key k="L" /> {L('logros', 'achievements', 'Erfolge')} · <Key k="Esc" /> {L('pausa', 'pause', 'Pause')}
          </p>
        )}
        {/* puntos de avance */}
        <div className="mt-3 flex items-center justify-between gap-3">
          <div className="flex gap-1.5">
            {Array.from({ length: n }, (_, i) => (
              <span key={i} className={`h-1.5 w-6 skew-x-[-18deg] ${i + 1 < step ? 'bg-amber-400' : i + 1 === step ? 'bg-amber-200 animate-pulse' : 'bg-slate-700'}`} />
            ))}
          </div>
          {st.next && (
            <button onClick={onNext} className={`${btn} px-4 py-1.5 text-sm ${st.done ? 'bg-slate-700 hover:bg-slate-600 text-white' : 'bg-amber-400 hover:bg-amber-300 text-slate-950'}`}>
              {tr(st.next)}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
