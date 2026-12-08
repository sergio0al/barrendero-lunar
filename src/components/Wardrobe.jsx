import { useEffect, useRef } from 'react'
import { fmt } from '../game/config'
import { SUITS } from '../game/suits'
import { drawPlayer } from '../game/player'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { L, tr } from '../i18n'
import { Close, Coin } from './Icons'

function SuitPreview({ suit, size = 96 }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, size, size, (o) => {
      o.rotate(-Math.PI / 2)
      drawPlayer(o, 0, 0, 0, 0, false, null, 0, false, 0, suit)
    }, { maxScale: 2.6 })
  }, [suit, size])
  return <canvas ref={ref} style={{ width: size, height: size }} />
}

// Vestuario: trajes de colores que se compran una vez y se cambian cuando quieras
export default function Wardrobe({ snap, onBuy, onWear, onClose }) {
  const owned = snap.suits ?? ['white']
  const wearing = snap.suit ?? 'white'

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(900px,94%)] max-h-[90%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">{tr('Vestuario')}</h2>
            <p className="text-sm text-slate-400">{L('Trajes de colores. Los compras una vez y te los pones cuando quieras.', 'Coloured suits. Buy them once and wear them whenever you like.', 'Bunte Anzüge. Einmal kaufen und anziehen, wann du willst.')}</p>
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

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 p-5 overflow-y-auto">
          {SUITS.map((s) => {
            const have = owned.includes(s.id)
            const on = wearing === s.id
            const can = snap.coins >= s.cost
            return (
              <div
                key={s.id}
                className={`rounded p-3 flex flex-col items-center gap-2 ring-1 ${on ? 'bg-pink-400/10 ring-pink-400' : 'bg-white/5 ring-white/10'}`}
              >
                <SuitPreview suit={s} />
                <span className="font-bold text-center leading-tight">{tr(s.name)}</span>
                <div className="flex gap-1">
                  {[s.main, s.shade, s.stripe].map((c, k) => (
                    <span key={k} className="size-3 rounded-full ring-1 ring-black/40" style={{ background: c }} />
                  ))}
                </div>
                {on ? (
                  <span className="rounded-[2px] bg-pink-400 px-2 py-1 text-xs font-bold text-slate-900">{L('Puesto', 'Wearing', 'Angezogen')}</span>
                ) : have ? (
                  <button onClick={() => onWear(s.id)} className={`${btn} px-3 py-1 text-sm bg-sky-600 hover:bg-sky-500 text-white`}>
                    {L('Ponérmelo', 'Wear it', 'Anziehen')}
                  </button>
                ) : (
                  <button
                    onClick={() => onBuy(s.id)}
                    disabled={!can}
                    className={`${btn} px-3 py-1 text-sm ${can ? 'bg-emerald-500 hover:bg-emerald-400 text-white' : 'bg-slate-700 text-slate-300'}`}
                  >
                    <Coin className="size-4" /> {fmt(s.cost)}
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> {L('cerrar (o muévete)', 'close (or move)', 'schließen (oder bewegen)')}
        </footer>
      </div>
    </div>
  )
}
