import { useEffect, useRef } from 'react'
import { PARTS, drawPart } from '../game/parts'
import { VEHICLES, SUPER, drawVehicle, speedText } from '../game/vehicles'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { L, tr } from '../i18n'
import { Close } from './Icons'

function Preview({ draw, w, h }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, w, h, draw, { maxScale: 3 })
  }, [draw, w, h])
  return <canvas ref={ref} style={{ width: w, height: h }} />
}

const drawShip = (o) => drawVehicle(o, 'super', 0, 0, -Math.PI / 2, 0.5, false)
const partDrawers = Object.fromEntries(PARTS.map((p) => [p.id, (o) => drawPart(o, p.id, 0, 0, 0)]))

// Hangar secreto: junta las 8 piezas perdidas por la Luna para construir la Supernave
export default function SuperShip({ snap, onBuild, onClose }) {
  const have = new Set(snap.parts)
  const all = have.size >= PARTS.length
  const v = VEHICLES[SUPER]
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(760px,94%)] max-h-[90%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">{tr('Hangar secreto')}</h2>
            <p className="text-sm text-slate-400">{L(`Cada uno de los ${PARTS.length} jefes de las cuevas ocultas guarda una pieza: derrótalos. Las bocas de las cuevas están bajo el polvo (salen en el mapa con ?) y para entrar necesitas una nave con luz.`, `Each of the ${PARTS.length} hidden cave bosses guards a part: defeat them. Cave entrances are under the dust (marked ? on the map) and you need a ship with a light to enter.`, `Jeder der ${PARTS.length} Bosse in den versteckten Höhlen bewacht ein Teil: besiege sie. Höhleneingänge liegen unter dem Staub (auf der Karte mit ?) und du brauchst ein Schiff mit Licht.`)}</p>
          </div>
          <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label={L('Cerrar', 'Close', 'Schließen')}>
            <Close className="size-5" />
          </button>
        </header>
        <div className="flex flex-col items-center gap-4 p-5 overflow-y-auto">
          <div className={snap.superShip ? '' : 'opacity-40 grayscale'}>
            <Preview draw={drawShip} w={240} h={170} />
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-violet-300">{tr(v.name)}</div>
            <div className="text-sm text-slate-400">
              {speedText(v.v)} · {L('cepillo', 'brush', 'Bürste')} {((v.w * 2) / 20).toFixed(1)} m · {L('escudo: los aliens no te hacen daño', 'shield: aliens cannot hurt you', 'Schild: Aliens können dir nichts anhaben')}
            </div>
          </div>
          <div className="grid grid-cols-4 gap-3 w-full">
            {PARTS.map((p) => (
              <div key={p.id} className={`flex flex-col items-center gap-1 rounded p-2 ring-1 ${have.has(p.id) ? 'bg-violet-500/15 ring-violet-400' : 'bg-white/5 ring-white/10 opacity-50'}`}>
                <Preview draw={partDrawers[p.id]} w={48} h={48} />
                <span className="text-xs font-semibold text-center leading-tight">{have.has(p.id) ? tr(p.name) : '???'}</span>
              </div>
            ))}
          </div>
          {snap.superShip ? (
            <span className="rounded-[2px] bg-violet-500 px-4 py-1.5 font-bold">{L('¡Construida! Ya vas en ella', 'Built! You are riding it', 'Gebaut! Du fliegst es schon')}</span>
          ) : (
            <button
              onClick={onBuild}
              disabled={!all}
              className={`${btn} px-6 py-2.5 text-lg ${all ? 'bg-violet-500 hover:bg-violet-400 text-white' : 'bg-slate-700 text-slate-300'}`}
            >
              {all ? L('Construir la Supernave', 'Build the Supership', 'Superschiff bauen') : L(`Faltan ${PARTS.length - have.size} piezas`, `${PARTS.length - have.size} parts missing`, `Es fehlen ${PARTS.length - have.size} Teile`)}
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
