import { BIG, DONE_AT, MAP_W, START_ZONE, SUB, ZH, ZONES, ZW, bigZone } from '../game/map'
import { CAVES } from '../game/cave'
import { panel } from './Hud'
import { moon } from '../game/moons'

// Color de la casilla: gris polvo → blanco luna según lo limpia que esté
const mix = (t, P) => {
  const a = P.dust, b = P.floorRgb
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
}

const CELL = 14 // px de cada mini-zona en el minimapa
const GAP = 2
const ZGAP = 6 // separación entre zonas grandes

// Mapa (solo para mirar): 5x5 zonas con sus 3x3 mini-zonas, tú, tus robots, la base y los regalos.
// El mundo da la vuelta: si sales por un lado apareces por el otro.
export default function Minimap({ snap }) {
  const done = new Set(snap.done)
  const P = moon(snap.moon)
  const here = snap.zoneClean[snap.sector] ?? 0
  const bots = new Set(snap.bays.filter((b) => b.model >= 0 && b.zone != null).map((b) => b.zone))
  // posición en px dentro del minimapa de un punto de una mini-zona (fx, fy entre 0 y 1)
  const pos = (i, fx = 0.5, fy = 0.5) => {
    const x = i % MAP_W, y = Math.floor(i / MAP_W)
    return [
      GAP / 2 + x * (CELL + GAP) + Math.floor(x / SUB) * (ZGAP - GAP) + fx * CELL,
      GAP / 2 + y * (CELL + GAP) + Math.floor(y / SUB) * (ZGAP - GAP) + fy * CELL,
    ]
  }
  const [mx, my] = pos(snap.sector, (snap.px % ZW) / ZW || 0, (snap.py % ZH) / ZH || 0)
  const dot = (key, [x, y], cls) => <span key={key} className={`absolute -translate-x-1/2 -translate-y-1/2 ${cls}`} style={{ left: x, top: y }} />

  return (
    <div className={`pointer-events-none absolute bottom-4 right-4 ${panel} p-3 font-game text-white select-none`}>
      <div className="flex items-baseline justify-between gap-4 mb-2 px-0.5">
        <span className="font-semibold">Mapa</span>
        <span className="text-xs font-semibold text-slate-400">
          {done.size}/{ZONES} limpias
        </span>
      </div>
      <div className="relative">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${BIG}, auto)`, gap: ZGAP - GAP }}>
          {Array.from({ length: BIG * BIG }, (_, z) => (
            <div key={z} className="grid" style={{ gridTemplateColumns: `repeat(${SUB}, ${CELL}px)`, gap: GAP, padding: GAP / 2 }}>
              {bigZone(z).map((i) => {
                const c = snap.zoneClean[i] ?? 0
                return (
                  <div
                    key={i}
                    className="rounded-[3px] ring-1 ring-black/30"
                    style={{ width: CELL, height: CELL, background: mix(c >= DONE_AT || done.has(i) ? 1 : c * 0.85, P) }}
                  />
                )
              })}
            </div>
          ))}
        </div>
        {[...bots].map((z) => dot('b' + z, pos(z, 0.8, 0.2), 'size-2.5 rounded-full bg-cyan-400 ring-1 ring-slate-900'))}
        {snap.event && dot('ev', pos(snap.event.zone), 'size-3 rounded-full bg-pink-500 ring-2 ring-slate-900 animate-bounce')}
        {/* cuevas: todas se ven; las no descubiertas con "?" (su boca está bajo el polvo) */}
        {CAVES.map((c, i) => {
          const [x, y] = pos(c.zone, c.fx, c.fy)
          const found = (snap.caves ?? []).includes(i)
          const emptied = c.parts.every((id) => (snap.parts ?? []).includes(id))
          return (
            <span
              key={'c' + i}
              className={`absolute -translate-x-1/2 -translate-y-1/2 grid place-items-center size-4 rounded-full text-[9px] font-bold leading-none ring-2 ${
                found ? 'bg-violet-700 ring-violet-300 text-white' : 'bg-slate-900/80 ring-violet-400 text-violet-300 border border-dashed border-violet-400 animate-pulse'
              }`}
              style={{ left: x, top: y }}
              title={found ? (emptied ? 'Cueva (ya tienes sus piezas)' : 'Cueva descubierta: entra con una nave con luz') : 'Cueva oculta: barre aquí para encontrar la boca'}
            >
              {found ? (emptied ? '✓' : '') : '?'}
            </span>
          )
        })}
        {dot('base', pos(START_ZONE), 'size-3 rounded-sm bg-sky-400 ring-2 ring-slate-900')}
        {dot('me', [mx, my], 'size-3 rounded-full bg-amber-400 ring-2 ring-slate-900')}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-xs font-semibold text-slate-400">
        <span className="flex items-center gap-1">
          <span className="size-2 rounded-full bg-amber-400" /> tú
          <span className="ml-2 size-2 rounded-sm bg-sky-400" /> base
          <span className="ml-2 size-2 rounded-full bg-cyan-400" /> robot
          <span className="ml-2 size-2 rounded-full bg-pink-500" /> regalo
          <span className="ml-2 size-2 rounded-full bg-violet-700 ring-1 ring-violet-300" /> cueva
        </span>
        <span>Aquí: {Math.floor(here * 100)} %</span>
      </div>
    </div>
  )
}
