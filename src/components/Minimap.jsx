import { BIG, DONE_AT, MAP_W, START_ZONE, SUB, ZH, ZONES, ZW, bigZone } from '../game/map'
import { CAVES, activeCave, caveArea } from '../game/cave'
import { SITES } from '../game/cave'
import { panel } from './Hud'
import { L, tr } from '../i18n'
import { visitorById } from '../game/visitors'
import { moon } from '../game/moons'

// Color de la casilla: gris polvo → suelo limpio según lo limpia que esté
const mix = (t, P) => {
  const a = P.dust, b = P.floorRgb
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`
}

const SIDE = 256 // ancho total del radar (px): igual con cualquier tamaño de mapa
const GAP = 2 // entre mini-zonas
const PAD = 1 // relleno de cada zona grande
const ZGAP = 4 // entre zonas grandes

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
  station: (on) => (
    <svg viewBox="0 0 16 16" className={`size-4 ${on ? '' : 'animate-pulse'}`}>
      <path d="M5 1 H11 L15 5 V11 L11 15 H5 L1 11 V5 Z" fill={on ? '#5eead4' : '#475569'} stroke="#0f172a" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="2.4" fill={on ? '#0f172a' : '#ef4444'} />
    </svg>
  ),
  // cristal glacial (jefe final de la Luna Glacial): pilar de hielo azul que late
  crystal: (
    <svg viewBox="0 0 16 16" className="size-5 animate-pulse">
      <circle cx="8" cy="8" r="7.5" fill="rgba(56,189,248,0.35)" />
      <path d="M8 1.5 L11 6 L10 13.5 L6 13.5 L5 6 Z" fill="#e0f2fe" stroke="#0369a1" strokeWidth="1.2" />
      <path d="M8 1.5 L8 13.5" stroke="#7dd3fc" strokeWidth="1" />
    </svg>
  ),
  // piedra de lava (jefe final): roca oscura con grietas naranjas que late
  lava: (
    <svg viewBox="0 0 16 16" className="size-5 animate-pulse">
      <circle cx="8" cy="8" r="7.5" fill="rgba(249,115,22,0.35)" />
      <path d="M3 9 L5 4 L10 3 L13 7 L12 12 L6 13 Z" fill="#292524" stroke="#fb923c" strokeWidth="1.4" />
      <path d="M6 6 L8 8 L7 11 M8 8 L11 7" stroke="#fdba74" strokeWidth="1.2" fill="none" />
    </svg>
  ),
  // astronauta perdido: cabeza con casco y un «!»
  lost: (follow) => (
    <svg viewBox="0 0 16 16" className={`size-4 ${follow ? '' : 'animate-bounce'}`}>
      <circle cx="8" cy="9" r="5.5" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
      <rect x="5" y="7.5" width="6" height="3" rx="1.2" fill={follow ? '#38bdf8' : '#facc15'} stroke="#0f172a" strokeWidth="0.8" />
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
  me: (a) => (
    <svg viewBox="0 0 16 16" className="size-4" style={{ transform: `rotate(${a + Math.PI / 2}rad)` }}>
      <path d="M8 1 L14 14 L8 10.5 L2 14 Z" fill="#fbbf24" stroke="#0f172a" strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  ),
  // compañero del cooperativo: flecha azul con su número encima
  mate: (a, id, name) => (
    <span className="relative grid place-items-center">
      <svg viewBox="0 0 16 16" className="size-3.5" style={{ transform: `rotate(${a + Math.PI / 2}rad)` }}>
        <path d="M8 1 L14 14 L8 10.5 L2 14 Z" fill="#60a5fa" stroke="#0f172a" strokeWidth="1.4" strokeLinejoin="round" />
      </svg>
      {id != null && <span className="absolute -top-3 whitespace-nowrap rounded-sm bg-slate-900/85 px-0.5 text-[8px] font-bold leading-none text-blue-200">{name ? name.slice(0, 2).toUpperCase() : 'J' + id}</span>}
    </span>
  ),
}

// Radar (solo para mirar): 5x5 o 7x7 zonas con sus 3x3 mini-zonas, tú, la base, robots, cuevas y regalos.
// El mundo da la vuelta: si sales por un lado apareces por el otro.
export default function Minimap({ snap }) {
  // en el mapa grande hay más casillas, así que se ven más pequeñas
  const BIGW = (SIDE - (BIG - 1) * ZGAP) / BIG // ancho de cada zona grande
  const CELL = (BIGW - PAD * 2 - (SUB - 1) * GAP) / SUB // px de cada mini-zona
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
    <span key={key} className="absolute -translate-x-1/2 -translate-y-1/2 grid place-items-center" style={{ left: x, top: y }} title={tr(title)}>
      {node}
    </span>
  )

  return (
    <div className={`hud-minimap pointer-events-none absolute bottom-4 right-4 ${panel} px-3 pt-2.5 pb-2.5 text-white select-none`}>
      <div className="flex items-baseline justify-between gap-4 mb-2">
        <span className="ui-label">{L('Radar de sectores', 'Sector radar', 'Sektorradar')}</span>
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
        {mark('st', pos(SITES.station.zone, SITES.station.fx, SITES.station.fy), icons.station(!!snap.stationOn), snap.stationOn ? 'Estación (reactivada)' : 'Estación abandonada')}
        {snap.event && mark('ev', pos(snap.event.zone), icons.gift, '¡Regalo!')}
        {snap.lost && (() => {
          const L = snap.lost, cx = Math.floor(L.x / ZW), cy = Math.floor(L.y / ZH)
          const name = visitorById(L.id)?.name ?? 'Astronauta'
          return mark('lost', pos(cy * MAP_W + cx, L.x / ZW - cx, L.y / ZH - cy), icons.lost(L.follow), L.follow ? `${name} te sigue: llévalo a la base` : `Se ha perdido un astronauta (${name}): búscalo en el radar`)
        })()}
        {CAVES.map((c, i) => {
          const found = (snap.caves ?? []).includes(i)
          // la que toca buscar: solo su zona (un círculo morado que late); las siguientes aún no salen
          if (!found) {
            if (activeCave(snap) !== i) return null
            const A = caveArea(i), [x, y] = pos(A.zone, A.fx, A.fy), r = A.r * CELL
            return (
              <span key={'c' + i} title={tr('Cueva escondida: barre por esta zona para encontrar la boca')} className="absolute -translate-x-1/2 -translate-y-1/2 grid place-items-center rounded-full border-2 border-dashed border-violet-300 bg-violet-500/25 animate-pulse" style={{ left: x, top: y, width: r * 2, height: r * 2 }}>
                <span className="text-[10px] font-bold text-violet-100">?</span>
              </span>
            )
          }
          const state = (snap.bosses ?? []).includes(c.boss) ? 'done' : 'found'
          const title = state === 'done' ? 'Cueva (jefe derrotado)' : 'Cueva descubierta: entra con una nave con luz'
          return mark('c' + i, pos(c.zone, c.fx, c.fy), icons.cave(state), title)
        })}
        {snap.lavaRock && (() => {
          const L = snap.lavaRock, cx = Math.floor(L.x / ZW), cy = Math.floor(L.y / ZH)
          return mark('lava', pos(cy * MAP_W + cx, L.x / ZW - cx, L.y / ZH - cy), P.ice ? icons.crystal : icons.lava, P.ice ? 'Cristal glacial: pulsa E junto a él para despertar al Glaciar Vivo' : 'Piedra de lava: pulsa E junto a ella para despertar al Núcleo Lunar')

        })()}
        {mark('base', pos(START_ZONE), icons.base, 'Base lunar')}
        {(snap.mates ?? []).map((m) => {
          const zx = ((Math.floor(m.x / ZW) % MAP_W) + MAP_W) % MAP_W, zy = ((Math.floor(m.y / ZH) % (ZONES / MAP_W)) + ZONES / MAP_W) % (ZONES / MAP_W)
          const fx = (((m.x % ZW) + ZW) % ZW) / ZW, fy = (((m.y % ZH) + ZH) % ZH) / ZH
          return mark('m' + m.id, pos(zy * MAP_W + zx, fx, fy), icons.mate(m.a, m.id, m.name), m.name || 'Compañero J' + m.id)
        })}
        {mark('me', pos(snap.sector, (snap.px % ZW) / ZW || 0, (snap.py % ZH) / ZH || 0), icons.me(snap.facing ?? -Math.PI / 2), 'Tú')}
      </div>
      <div className="mt-2 flex items-center gap-3 text-[11px] font-bold text-slate-400">
        <span className="flex items-center gap-1">{icons.me(-Math.PI / 2)} {L('tú', 'you', 'du')}</span>
        {snap.mates?.length > 0 && <span className="flex items-center gap-1">{icons.mate(-Math.PI / 2)} {L('equipo', 'team', 'Team')}</span>}
        <span className="flex items-center gap-1">{icons.base} {L('base', 'base', 'Basis')}</span>
        <span className="flex items-center gap-1">{icons.robot} {L('robot', 'robot', 'Roboter')}</span>
        <span className="flex items-center gap-1">{icons.cave('found')} {L('cueva', 'cave', 'Höhle')}</span>
      </div>
    </div>
  )
}
