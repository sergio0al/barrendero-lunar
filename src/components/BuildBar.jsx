import { useEffect, useRef } from 'react'
import { fmt } from '../game/config'
import { BUILDS, buildCost, drawBuild } from '../game/builds'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'

function BuildPreview({ id, size = 44 }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, size, size, (o) => drawBuild(o, id, 0, 0, 0, 0.4), { maxScale: 1.6 })
  }, [id, size])
  return <canvas ref={ref} style={{ width: size, height: size }} />
}

// Barra del modo construcción (abajo): qué construir, cuánto cuesta y cómo se usa
export default function BuildBar({ snap, onSelect, onClose }) {
  const sel = snap.build?.sel
  const count = (id) => snap.builds.filter((b) => b.k === id).length
  const cur = BUILDS.find((b) => b.id === sel)

  return (
    <div className="pointer-events-auto absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(820px,96vw)] font-game text-white select-none">
      <div className={`${panel} px-4 pt-3 pb-3`}>
        <div className="flex items-center justify-between gap-3 mb-2">
          <div className="flex items-center gap-2">
            <span className="ui-hazard w-2 h-4" />
            <span className="ui-label text-amber-300">Modo construcción</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 font-bold tabular-nums">
              <Coin className="size-5 text-amber-300" />
              {fmt(snap.coins)}
            </span>
            <button onClick={onClose} className={`${btn} size-8 bg-white/10 hover:bg-white/20`} aria-label="Salir del modo construcción">
              <Close className="size-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
          {BUILDS.map((b, i) => {
            const c = buildCost(b.id, count(b.id))
            const active = b.id === sel
            const can = snap.coins >= c
            return (
              <button
                key={b.id}
                onClick={() => onSelect(b.id)}
                className={`relative cursor-pointer rounded-[3px] px-2 pt-1.5 pb-2 flex flex-col items-center gap-1 ring-1 transition ${
                  active ? 'bg-amber-400/15 ring-amber-400' : 'bg-white/5 ring-white/10 hover:bg-white/10'
                }`}
              >
                <span className="absolute top-1 left-1.5 text-[10px] font-bold text-slate-400">{i + 1}</span>
                <BuildPreview id={b.id} />
                <span className="text-sm font-bold leading-tight">{b.name}</span>
                <span className={`flex items-center gap-1 text-xs font-bold tabular-nums ${can ? 'text-emerald-300' : 'text-red-400'}`}>
                  <Coin className="size-3.5" /> {fmt(c)}
                </span>
              </button>
            )
          })}
        </div>

        {cur && <p className="mt-2 text-[13px] font-semibold text-slate-300 leading-snug">{cur.desc}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-white/5 pt-2 text-[12px] font-semibold text-slate-400">
          <span>Clic: colocar (arrastra para hacer filas de cinta)</span>
          <span className="flex items-center gap-1"><Key k="R" /> girar</span>
          <span>Clic derecho: quitar (devuelve el 50 %)</span>
          <span className="flex items-center gap-1"><Key k="1" />…<Key k="6" /> elegir</span>
          <span className="flex items-center gap-1"><Key k="B" /> / <Key k="Esc" /> salir</span>
        </div>
      </div>
    </div>
  )
}
