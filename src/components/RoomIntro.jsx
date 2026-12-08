import { useEffect, useRef, useState } from 'react'
import { CREW, drawMember } from '../game/crew'
import { ROOMS } from '../game/interior'
import { ROOM_INTRO } from '../game/roomIntro'
import { L, tr } from '../i18n'
import { sfx } from '../game/audio'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'

function Portrait({ m }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, 88, 88, (o) => { o.rotate(-Math.PI / 2); o.scale(1.4, 1.4); drawMember(o, m) }, { maxScale: 3 })
  }, [m])
  return <canvas ref={ref} className="rounded bg-slate-950/60 ring-1 ring-white/10" style={{ width: 88, height: 88 }} />
}

// Acabas de comprar una sala: su encargado te cuenta qué hay y qué se compra allí
export default function RoomIntro({ room, onClose }) {
  const [i, setI] = useState(0)
  const info = ROOM_INTRO[room]
  const r = ROOMS.find((x) => x.id === room)
  const m = CREW.find((c) => c.room === room)
  const last = i >= (info?.lines.length ?? 1) - 1
  const next = () => (last ? onClose() : setI(i + 1))
  const nextRef = useRef(next)
  useEffect(() => { nextRef.current = next })
  useEffect(() => { sfx('talk') }, [i]) // «bla-bla» cada vez que sale una burbuja nueva
  useEffect(() => {
    const k = (e) => { if (e.key.toLowerCase() === 'e' || e.key === ' ') { e.preventDefault(); nextRef.current() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  if (!info || !r) return null
  return (
    <div className="absolute inset-0 z-20 grid place-items-end justify-items-center pb-10 bg-slate-950/30 font-game text-white" onMouseDown={next}>
      <div className={`${panel} w-[min(640px,94%)] px-5 py-4`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex gap-4">
          {m && <Portrait m={m} />}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xl font-bold">{m?.name ?? r.name}</span>
              <span className="ui-label" style={{ color: r.color }}>{tr(r.name)} · {tr(r.sub)}</span>
            </div>
            <p key={i} className="mt-1.5 text-[15px] leading-snug text-slate-200">«{tr(info.lines[i])}»</p>
            {last && (
              <ul className="mt-2.5 space-y-1 text-sm text-slate-300">
                {info.buys.map((b) => (
                  <li key={b} className="flex gap-2"><span style={{ color: r.color }}>▸</span>{tr(b)}</li>
                ))}
              </ul>
            )}
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs text-slate-400">
                {info.lines.map((_, k) => <span key={k} className={`size-1.5 rounded-full ${k <= i ? 'bg-white' : 'bg-white/25'}`} />)}
                <span className="ml-2 flex items-center gap-1"><Key k="E" /> {L('/ clic para seguir', '/ click to continue', '/ Klick zum Weiter')}</span>

              </span>
              <button onClick={next} className={`${btn} px-5 py-2 ${last ? 'bg-emerald-500 hover:bg-emerald-400' : 'bg-sky-600 hover:bg-sky-500'} text-white`}>
                {tr(last ? '¡Entendido!' : 'Siguiente')}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
