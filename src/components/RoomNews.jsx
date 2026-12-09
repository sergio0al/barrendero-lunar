import { useEffect, useRef } from 'react'
import { CREW, drawMember } from '../game/crew'
import { ROOMS } from '../game/interior'
import { moonUnlocks } from '../game/unlocks'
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

// Luna nueva: el encargado de la sala te cuenta lo nuevo que ya se vende allí.
// more = quedan más salas con novedades (el paseo sigue al cerrar); onSkip = dejar el paseo
export default function RoomNews({ room, moonLv, more, onClose, onSkip }) {
  const r = ROOMS.find((x) => x.id === room)
  const m = CREW.find((c) => c.room === room)
  const all = moonUnlocks(moonLv)
  // en la Tolva (el único aviso): qué tiendas tienen cosas nuevas
  const hub = room === 'tolva'
  const shops = hub ? [...new Set(all.map((it) => it.roomId))].map((id) => ROOMS.find((x) => x.id === id)).filter(Boolean) : []
  const items = all.filter((it) => it.roomId === room)
  const closeRef = useRef(onClose)
  useEffect(() => { closeRef.current = onClose })
  useEffect(() => { sfx('talk') }, [])
  useEffect(() => {
    const k = (e) => { if (e.key.toLowerCase() === 'e' || e.key === ' ') { e.preventDefault(); closeRef.current() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [])
  if (!r) return null
  return (
    <div className="absolute inset-0 z-20 grid place-items-end justify-items-center pb-10 bg-slate-950/30 font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(640px,94%)] px-5 py-4`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex gap-4">
          {m && <Portrait m={m} />}
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xl font-bold">{m?.name ?? tr(r.name)}</span>
              <span className="ui-label" style={{ color: r.color }}>{tr(r.name)} · {tr(r.sub)}</span>
            </div>
            <p className="mt-1.5 text-[15px] leading-snug text-slate-200">
              «{hub
                ? L('¡Eh! Con los materiales de esta luna las tiendas de la base ya tienen cosas nuevas. Date una vuelta y míralas:', 'Hey! With this moon’s materials the base shops have new things. Go take a look:', 'He! Mit dem Material dieses Mondes haben die Läden der Basis neue Sachen. Schau sie dir an:')
                : L('¡Eh! Con los materiales de esta luna ya fabricamos cosas nuevas. Mira lo que tenemos:', 'Hey! With this moon’s materials we can make new things. Look what we’ve got:', 'He! Mit dem Material dieses Mondes bauen wir neue Sachen. Schau, was wir haben:')}»
            </p>
            {hub && (
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {shops.map((r2) => <span key={r2.id} className="rounded-[2px] px-2 py-0.5 text-[12px] font-bold ring-1 ring-white/15" style={{ color: r2.color }}>{tr(r2.name)}</span>)}
              </div>
            )}
            <ul className="mt-2.5 space-y-1.5">
              {items.map((it) => (
                <li key={it.name} className="flex gap-2 text-sm">
                  <span className="text-lg leading-none">{it.icon}</span>
                  <div className="min-w-0">
                    <div className="font-bold leading-tight">{tr(it.name)}</div>
                    {it.perk && <div className="text-[12px] leading-tight text-cyan-200">{tr(it.perk)}</div>}
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="flex items-center gap-1 text-xs text-slate-400"><Key k="E" /> {L('/ clic para seguir', '/ click to continue', '/ Klick zum Weiter')}</span>
              <div className="flex gap-2">
                {more && <button onClick={onSkip} className={`${btn} px-4 py-2 bg-slate-700 hover:bg-slate-600 text-white`}>{L('Ya lo veré', 'I’ll look later', 'Später')}</button>}
                <button autoFocus onClick={onClose} className={`${btn} px-5 py-2 ${more ? 'bg-sky-600 hover:bg-sky-500' : 'bg-emerald-500 hover:bg-emerald-400'} text-white`}>
                  {more ? L('Siguiente sala', 'Next room', 'Nächster Raum') : L('¡Genial!', 'Great!', 'Super!')}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
