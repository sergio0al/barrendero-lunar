import { useEffect, useRef } from 'react'
import { fmt } from '../game/config'
import { BUYABLE as VEHICLES, SUPER, drawVehicle, speedText } from '../game/vehicles'
import { drawPlayer } from '../game/player'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'

function VehiclePreview({ i, size = 96 }) {
  const ref = useRef(null)
  useEffect(() => {
    const v = VEHICLES[i]
    renderFit(
      ref.current,
      size,
      size,
      (o) => {
        o.rotate(-Math.PI / 2)
        drawVehicle(o, v.id, 0, 0, 0, 0.4)
        drawPlayer(o, 0, 0, 0, 0, i > 0, { x: 16, y: 0 }, 0.4)
      },
      { maxScale: 2.2 }
    )
  }, [i, size])
  return <canvas ref={ref} style={{ width: size, height: size }} />
}

// Garaje de vehículos: siempre vas montado en el mejor que tengas
export default function Vehicles({ snap, onBuy, onClose }) {
  const hasSuper = (snap.lv.veh || 0) >= SUPER
  const owned = Math.min(snap.lv.veh || 0, VEHICLES.length - 1)

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(900px,94%)] max-h-[90%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">Vehículos</h2>
            <p className="text-sm text-slate-400">{hasSuper ? 'Ya tienes la Supernave estelar: la usas siempre.' : 'Más rápidos y con un cepillo delante más ancho. Vas siempre en el mejor que tengas.'}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xl font-bold tabular-nums">
              <Coin className="size-6 text-amber-300" />
              {fmt(snap.coins)}
            </span>
            <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label="Cerrar">
              <Close className="size-5" />
            </button>
          </div>
        </header>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-5 overflow-y-auto">
          {VEHICLES.map((v, i) => {
            const have = i <= owned
            const isNext = i === owned + 1
            const can = isNext && snap.coins >= v.cost
            return (
              <div
                key={v.id}
                className={`rounded p-3 flex flex-col items-center gap-2 ring-1 ${
                  i === owned ? 'bg-amber-400/10 ring-amber-400' : isNext ? 'bg-white/5 ring-emerald-400/60' : 'bg-white/5 ring-white/10'
                } ${!have && !isNext ? 'opacity-50' : ''}`}
              >
                <VehiclePreview i={i} />
                <span className="font-bold text-center leading-tight">{have || isNext ? v.name : '???'}</span>
                <div className="flex flex-wrap justify-center gap-1 text-xs font-semibold">
                  <span className="rounded-[2px] bg-slate-950/70 px-2 py-0.5">{speedText(v.v)}</span>
                  <span className="rounded-[2px] bg-slate-950/70 px-2 py-0.5">cepillo {v.w ? ((v.w * 2) / 20).toFixed(1) + ' m' : '—'}</span>
                </div>
                {i === owned && <span className="rounded-[2px] bg-amber-400 px-2 py-0.5 text-xs font-bold text-slate-900">En uso</span>}
                {i < owned && <span className="rounded-[2px] bg-slate-700 px-2 py-0.5 text-xs font-bold">Tuyo</span>}
                {i > owned && (
                  <button
                    onClick={() => onBuy()}
                    disabled={!can}
                    className={`${btn} px-3 py-1 text-sm ${can ? 'bg-emerald-500 hover:bg-emerald-400 text-white' : 'bg-slate-700 text-slate-300'}`}
                  >
                    <Coin className="size-4" /> {fmt(v.cost)}
                  </button>
                )}
              </div>
            )
          })}
        </div>

        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> cerrar (o muévete)
        </footer>
      </div>
    </div>
  )
}
