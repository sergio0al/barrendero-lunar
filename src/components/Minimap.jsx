import { BIG, DONE_AT, MAP_W, START_ZONE, SUB, ZH, ZONES, ZW, bigZone, zoneAt } from '../game/map'
import { GRID } from '../game/builds'
import { CAVES } from '../game/cave'
import { panel } from './Hud'
import { moon } from '../game/moons'

// Color de la casilla: gris polvo → suelo limpio según lo limpia que esté
const mix = (t, P) => {
  const a = P.dust, b = P.floorRgb
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
}

const CELL = 14 // px de cada mini-zona en el minimapa
const GAP = 2 // entre mini-zonas
const PAD = 1 // relleno de cada zona grande
const ZGAP = 4 // entre zonas grandes
const BIGW = PAD * 2 + SUB * CELL + (SUB - 1) * GAP // ancho fijo de cada zona grande

// Iconos de las marcas (SVG, centrados en el punto)
const icons = {
  base: (
    <svg viewBox="0 0 16 16" className="size-4">
      <rect x="1" y="10" width="14" height="4" fill="#0f172a" />
      <path d="M3 10 a5 5 0 0 1 10 0z" fill="#38bdf8" stroke="#0f172a" strokeWidth="1.4" />
      <rect x="7" y="2" width="2" height="4" fill="#f97316" />
    </svg>
  ),
  robot: (
    <svg viewBox="0 0 16 16" className="size-3.5">
      <rect x="3" y="5" width="10" height="8" fill="#22d3ee" stroke="#0f172a" strokeWidth="1.4" />
      <rect x="7" y="1" width="2" height="4" fill="#0f172a" />
      <rect x="5" y="8" width="2" height="2" fill="#0f172a" />
      <rect x="9" y="8" width="2" height="2" fill="#0f172a" />
    </svg>
  ),
  gift: (
    <svg viewBox="0 0 16 16" className="size-4 animate-bounce">
      <rect x="3" y="3" width="10" height="10" transform="rotate(45 8 8)" fill="#ec4899" stroke="#0f172a" strokeWidth="1.4" />
      <text x="8" y="11" textAnchor="middle" fontSize="8" fontWeight="700" fill="#fff">?</text>
    </svg>
  ),
  cave: (state) => (
    <svg viewBox="0 0 16 16" className={`size-4 ${state === 'hidden' ? 'animate-pulse' : ''}`}>
      <path d="M1 14 L4 5 L8 2 L12 5 L15 14 Z" fill={state === 'hidden' ? '#1e1b4b' : '#6d28d9'} stroke={state === 'hidden' ? '#a78bfa' : '#0f172a'} strokeWidth="1.4" strokeDasharray={state === 'hidden' ? '2 1.5' : 'none'} />
      <path d="M5 14 Q8 7 11 14 Z" fill="#000" />
      {state === 'hidden' && <text x="8" y="11" textAnchor="middle" fontSize="7" fontWeight="700" fill="#c4b5fd">?</text>}
      {state === 'done' && <path d="M5 9 L7.5 11.5 L11.5 6" stroke="#4ade80" strokeWidth="2" fill="none" />}
    </svg>
  ),
  hopper: (
    <svg viewBox="0 0 16 16" className="size-3">
      <rect x="2" y="2" width="12" height="12" fill="#f97316" stroke="#0f172a" strokeWidth="1.6" />
      <path d="M5 5 H11 L9 10 H7 Z" fill="#0f172a" />
    </svg>
  ),
  telepad: (
    <svg viewBox="0 0 16 16" className="size-3.5">
      <circle cx="8" cy="8" r="6.5" fill="#0f172a" stroke="#22d3ee" strokeWidth="1.8" />
      <circle cx="8" cy="8" r="2.5" fill="#22d3ee" />
    </svg>
  ),
  me: (a) => (
    <svg viewBox="0 0 16 16" className="size-4" style={{ transform: `rotate(${a + Math.PI / 2}rad)` }}>
      <path d="M8 1 L14 14 L8 10.5 L2 14 Z" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  ),
}

// Radar (solo para mirar): 5x5 zonas con sus 3x3 mini-zonas, tú, la base, robots, cuevas y regalos.
// El mundo da la vuelta: si sales por un lado apareces por el otro.
export default function Minimap({ snap }) {
  const done = new Set(snap.done)
  const P = moon(snap.moon)
  const bots = new Set(snap.bays.filter((b) => b.model >= 0 && b.zone != null).map((b) => b.zone))
  // posición en px dentro del radar de un punto de una mini-zona (fx, fy entre 0 y 1)
  const pos = (i, fx = 0.5, fy = 0.5) => {
    const x = i % MAP_W, y = Math.floor(i / MAP_W)
    const at = (c, f) => Math.floor(c / SUB) * (BIGW + ZGAP) + PAD + (c % SUB) * (CELL + GAP) + f * CELL
    return [at(x, fx), at(y, fy)]
  }
  const mark = (key, [x, y], node, title) => (
    <span key={key} className="absolute -translate-x-1/2 -translate-y-1/2 grid place-items-center" style={{ left: x, top: y }} title={title}>
      {node}
    </span>
  )

  return (
    <div className={`pointer-events-none absolute bottom-4 right-4 ${panel} px-3 pt-2.5 pb-2.5 text-white select-none`}>
      <div className="flex items-baseline justify-between gap-4 mb-2">
        <span className="ui-label">Radar de sectores</span>
        <span className="text-xs font-bold text-slate-300 tabular-nums">
          {done.size}/{ZONES}
        </span>
      </div>
      <div className="relative">
        <div className="grid" style={{ gridTemplateColumns: `repeat(${BIG}, ${BIGW}px)`, gap: ZGAP }}>
          {Array.from({ length: BIG * BIG }, (_, z) => (
            <div key={z} className="grid bg-black/30" style={{ gridTemplateColumns: `repeat(${SUB}, ${CELL}px)`, gap: GAP, padding: PAD }}>
              {bigZone(z).map((i) => {
                const c = snap.zoneClean[i] ?? 0
                return (
                  <div
                    key={i}
                    className="rounded-[1px]"
                    style={{ width: CELL, height: CELL, background: mix(c >= DONE_AT || done.has(i) ? 1 : c * 0.85, P), boxShadow: 'inset 0 -2px 0 rgba(0,0,0,0.25)' }}
                  />
                )
              })}
            </div>
          ))}
        </div>
        {[...bots].map((z) => mark('b' + z, pos(z, 0.78, 0.25), icons.robot, 'Aquí trabaja un robot'))}
        {snap.event && mark('ev', pos(snap.event.zone), icons.gift, '¡Regalo!')}
        {CAVES.map((c, i) => {
          const found = (snap.caves ?? []).includes(i)
          const state = !found ? 'hidden' : (snap.bosses ?? []).includes(c.boss) ? 'done' : 'found'
          const title = state === 'hidden' ? 'Cueva oculta: barre aquí para encontrar la boca' : state === 'done' ? 'Cueva (jefe derrotado)' : 'Cueva descubierta: entra con una nave con luz'
          return mark('c' + i, pos(c.zone, c.fx, c.fy), icons.cave(state), title)
        })}
        {(snap.builds ?? []).filter((b) => b.k === 'hopper' || b.k === 'telepad').map((b) => {
          const x = b.gx * GRID + GRID / 2, y = b.gy * GRID + GRID / 2
          return mark(`s${b.gx},${b.gy}`, pos(zoneAt(x, y), (x % ZW) / ZW, (y % ZH) / ZH), icons[b.k], b.k === 'hopper' ? 'Buzón de polvo' : 'Telepuerto')
        })}
        {mark('base', pos(START_ZONE), icons.base, 'Base lunar')}
        {mark('me', pos(snap.sector, (snap.px % ZW) / ZW || 0, (snap.py % ZH) / ZH || 0), icons.me(snap.facing ?? -Math.PI / 2), 'Tú')}
      </div>
      <div className="mt-2 flex items-center gap-3 text-[11px] font-bold text-slate-400">
        <span className="flex items-center gap-1">{icons.me(-Math.PI / 2)} tú</span>
        <span className="flex items-center gap-1">{icons.base} base</span>
        <span className="flex items-center gap-1">{icons.robot} robot</span>
        <span className="flex items-center gap-1">{icons.cave('found')} cueva</span>
      </div>
    </div>
  )
}
