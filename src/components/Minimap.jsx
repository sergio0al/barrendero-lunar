import { BIG, DONE_AT, START_ZONE, SUB, ZONES, bigZone, neighbors } from '../game/map'
import { panel } from './Hud'
import { moon } from '../game/moons'

// Color de la casilla: gris polvo → blanco luna según lo limpia que esté
const mix = (t, P) => {
  const a = P.dust, b = P.floorRgb
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
}

// 5x5 zonas grandes; cada una muestra dentro sus 3x3 mini-zonas
export default function Minimap({ snap, onGo }) {
  const unlocked = new Set(snap.unlocked)
  // mini-zonas bloqueadas pero vecinas de alguna abierta: se ven como "por descubrir"
  const frontier = new Set(snap.unlocked.flatMap(neighbors).filter((i) => !unlocked.has(i)))
  const done = new Set(snap.done)
  const P = moon(snap.moon)
  const here = snap.zoneClean[snap.sector] ?? 0
  const bots = new Set(snap.bays.filter((b) => b.model >= 0).map((b) => b.zone))

  return (
    <div className={`pointer-events-auto absolute bottom-4 right-4 ${panel} p-3 font-game text-white select-none`}>
      <div className="flex items-baseline justify-between gap-4 mb-2 px-0.5">
        <span className="font-semibold">Mapa</span>
        <span className="text-xs font-semibold text-slate-400">
          {done.size}/{ZONES} limpias
        </span>
      </div>
      <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${BIG}, auto)` }}>
        {Array.from({ length: BIG * BIG }, (_, z) => (
          <div key={z} className="grid gap-0.5 rounded-[5px] bg-white/[0.07] p-0.5" style={{ gridTemplateColumns: `repeat(${SUB}, 0.875rem)` }}>
            {bigZone(z).map((i) => {
              const c = snap.zoneClean[i] ?? 0
              const isHere = i === snap.sector
              if (!unlocked.has(i))
                return (
                  <div
                    key={i}
                    className={`size-3.5 rounded-[3px] ${frontier.has(i) ? 'bg-slate-600/80' : 'bg-slate-800/60'}`}
                    title="Bloqueada: limpia una mini-zona vecina para abrirla"
                  />
                )
              return (
                <button
                  key={i}
                  onClick={() => onGo(i)}
                  title={isHere ? `Estás aquí · ${Math.floor(c * 100)} %` : `Ir aquí · ${Math.floor(c * 100)} %`}
                  className={`relative size-3.5 rounded-[3px] cursor-pointer transition hover:scale-125 hover:z-10 ${
                    isHere ? 'ring-2 ring-amber-400 z-10' : 'ring-1 ring-black/30 hover:ring-white'
                  }`}
                  style={{ background: mix(c >= DONE_AT || done.has(i) ? 1 : c, P) }}
                >
                  {snap.event?.zone === i && (
                    <span
                      className="absolute -top-1 -left-1 size-2.5 rounded-full bg-pink-500 ring-1 ring-slate-900 animate-bounce"
                      title={`¡Regalo! Desaparece en ${Math.ceil(snap.event.ttl)} s`}
                    />
                  )}
                  {bots.has(i) && i !== snap.sector && (
                    <span className="absolute -top-1 -right-1 size-2.5 rounded-full bg-cyan-400 ring-1 ring-slate-900" title="Aquí trabaja un robot" />
                  )}
                  {i === START_ZONE && (
                    <span className="absolute -bottom-1 -right-1 size-2.5 rounded-full bg-emerald-500 ring-1 ring-slate-900" title="Punto de venta" />
                  )}
                </button>
              )
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs font-semibold text-slate-400">
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-emerald-500" /> venta
          <span className="ml-2 size-2 rounded-full bg-pink-500" /> regalo
          <span className="ml-2 size-2 rounded-full bg-cyan-400" /> robot
        </span>
        <span>Aquí: {Math.floor(here * 100)} %</span>
      </div>
    </div>
  )
}
