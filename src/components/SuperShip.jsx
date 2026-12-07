import { useEffect, useRef, useState } from 'react'
import { PARTS, drawPart, partId } from '../game/parts'
import { SECRET, SUPER, VEHICLES, drawVehicle, ownsVeh, speedText } from '../game/vehicles'
import { THEMES } from '../game/themes'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { Close } from './Icons'

function Preview({ draw, w, h }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, w, h, draw, { maxScale: 3 })
  }, [draw, w, h])
  return <canvas ref={ref} style={{ width: w, height: h }} />
}

const partDrawers = Object.fromEntries(PARTS.map((p) => [p.id, (o) => drawPart(o, p.id, 0, 0, 0)]))
const shipDrawers = {}
const shipDraw = (id) => (shipDrawers[id] ??= (o) => drawVehicle(o, id, 0, 0, -Math.PI / 2, 0.5, false))
const LAST = 4 // lunas con nave secreta: la primera (Supernave) y las cuatro con tema

// Hangar secreto: en cada luna, sus 4 jefes de cueva sueltan una pieza cada uno; con las 4 de esa
// luna se construye su nave secreta (una por luna: la Supernave en la primera)
export default function SuperShip({ snap, onBuild, onClose }) {
  const maxM = Math.min(LAST, snap.moon || 0)
  const [m, setM] = useState(maxM)
  const i = m ? SECRET[m] : SUPER
  const v = VEHICLES[i]
  const have = new Set(snap.parts)
  const got = PARTS.filter((p) => have.has(partId(p.id, m))).length
  const all = got >= PARTS.length
  const built = ownsVeh(snap, i)
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(760px,94%)] max-h-[90%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">Hangar secreto</h2>
            <p className="text-sm text-slate-400">En cada luna, los {PARTS.length} jefes de las cuevas guardan una pieza cada uno. Con las {PARTS.length} de una luna se construye su nave secreta. Cada jugador junta las suyas.</p>
          </div>
          <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label="Cerrar">
            <Close className="size-5" />
          </button>
        </header>
        {maxM > 0 && (
          <div className="flex gap-1 px-6 pt-3">
            {Array.from({ length: maxM + 1 }, (_, k) => (
              <button key={k} onClick={() => setM(k)} className={`${btn} px-3 py-1 text-sm ${k === m ? 'bg-violet-500 text-white' : 'bg-white/10 hover:bg-white/20'}`}>
                Luna {k + 1}{k ? ` · ${THEMES[k - 1].name}` : ''}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-col items-center gap-4 p-5 overflow-y-auto">
          <div className={built ? '' : 'opacity-40 grayscale'}>
            <Preview draw={shipDraw(v.id)} w={240} h={170} />
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-violet-300">{built || all ? v.name : '???'}</div>
            <div className="text-sm text-slate-400">
              {speedText(v.v)} · cepillo {((v.w * 2) / 20).toFixed(1)} m · {v.perk}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3 w-full">
            {PARTS.map((p) => {
              const ok = have.has(partId(p.id, m))
              return (
                <div key={p.id} className={`flex flex-col items-center gap-1 rounded p-2 ring-1 ${ok ? 'bg-violet-500/15 ring-violet-400' : 'bg-white/5 ring-white/10 opacity-50'}`}>
                  <Preview draw={partDrawers[p.id]} w={48} h={48} />
                  <span className="text-xs font-semibold text-center leading-tight">{ok ? p.name : '???'}</span>
                </div>
              )
            })}
          </div>
          {built ? (
            <span className="rounded-[2px] bg-violet-500 px-4 py-1.5 font-bold">¡Construida! Súbete en el garaje</span>
          ) : (
            <button
              onClick={() => onBuild(m)}
              disabled={!all}
              className={`${btn} px-6 py-2.5 text-lg ${all ? 'bg-violet-500 hover:bg-violet-400 text-white' : 'bg-slate-700 text-slate-300'}`}
            >
              {all ? `Construir ${v.name}` : `Faltan ${PARTS.length - got} piezas de esta luna`}
            </button>
          )}
        </div>
        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> cerrar
        </footer>
      </div>
    </div>
  )
}
