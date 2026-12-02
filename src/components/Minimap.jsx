import { DONE_AT, MAP_W, START_ZONE, ZONES, neighbors } from '../game/map'
import { panel } from './Hud'
import { moon } from '../game/moons'

// Color de la casilla: gris polvo → blanco luna según lo limpia que esté
const mix = (t, P) => {
  const a = P.dust, b = P.floorRgb
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
}

export default function Minimap({ snap, onGo }) {
  const unlocked = new Set(snap.unlocked)
  // casillas bloqueadas pero vecinas de alguna abierta: se ven como "por descubrir"
  const frontier = new Set(snap.unlocked.flatMap(neighbors).filter((i) => !unlocked.has(i)))
  const doneCount = snap.done.length
  const P = moon(snap.moon)

  return (
    <div className={`pointer-events-auto absolute bottom-4 right-4 ${panel} p-3 font-game text-white select-none`}>
      <div className="flex items-baseline justify-between mb-2 px-0.5">
        <span className="font-semibold">Mapa</span>
        <span className="text-xs font-semibold text-slate-400">
          {doneCount}/{ZONES} limpias
        </span>
      </div>
      <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${MAP_W}, 2.5rem)` }}>
        {Array.from({ length: ZONES }, (_, i) => {
          const open = unlocked.has(i)
          const here = i === snap.sector
          const c = snap.zoneClean[i] ?? 0
          const done = c >= DONE_AT || snap.done.includes(i)
          if (!open)
            return (
              <div
                key={i}
                className={`size-10 rounded-md grid place-items-center text-xs ${
                  frontier.has(i) ? 'bg-slate-700/80 text-slate-400' : 'bg-slate-800/60'
                }`}
                title="Zona bloqueada: limpia una zona vecina para abrirla"
              >
                {frontier.has(i) && <span className="text-sm">🔒</span>}
              </div>
            )
          return (
            <button
              key={i}
              onClick={() => onGo(i)}
              title={here ? 'Estás aquí' : 'Ir a esta zona'}
              className={`relative size-10 rounded-md cursor-pointer transition hover:scale-110 hover:z-10 ${
                here ? 'ring-[3px] ring-amber-400 z-10' : 'ring-1 ring-black/30 hover:ring-2 hover:ring-white'
              }`}
              style={{ background: mix(c, P) }}
            >
              <span className="absolute inset-0 grid place-items-center text-[11px] font-bold text-slate-900/80">
                {done ? '✓' : `${Math.floor(c * 100)}%`}
              </span>
              {here && <span className="absolute -top-1.5 -right-1.5 size-3 rounded-full bg-amber-400 ring-2 ring-slate-900" />}
              {snap.event?.zone === i && (
                <span
                  className="absolute -top-2 -left-2 grid place-items-center size-5 rounded-full bg-pink-500 text-[11px] font-bold text-white ring-2 ring-slate-900 animate-bounce"
                  title={`¡Regalo! Desaparece en ${Math.ceil(snap.event.ttl)} s`}
                >
                  ?
                </span>
              )}
              {i === START_ZONE && (
                <span
                  className="absolute -bottom-1.5 -left-1.5 grid place-items-center size-4 rounded-full bg-emerald-500 text-[10px] font-bold text-white ring-2 ring-slate-900"
                  title="Punto de venta"
                >
                  $
                </span>
              )}
            </button>
          )
        })}
      </div>
    </div>
  )
}
