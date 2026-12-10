import { useEffect, useRef, useState } from 'react'
import { fmt, goal } from '../game/config'
import { moon } from '../game/moons'
import { kindById } from '../game/events'
import { partyDmg, partyHp, weapon } from '../game/aliens'
import { PARTS } from '../game/parts'
import { ACHIEVEMENTS } from '../game/achievements'
import { rideIdx, vehicle } from '../game/vehicles'

import { Coin } from './Icons'
import { QUESTS, questDone, questProgress } from '../game/quests'
import { teamGoal } from '../game/coop'
import { L, t, tr } from '../i18n'
import { roomAt } from '../game/interior'

// Tiempo como «12:05» o «1:02:33»
const clock = (sec) => {
  const t = Math.floor(sec || 0), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), s = t % 60
  const p = (n) => String(n).padStart(2, '0')
  return h ? `${h}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`
}

// Cronómetro de la luna: cuánto llevas limpiando esta luna, y lo que tardaste en la anterior.
// Cifras normales (sin efectos), los segundos algo más pequeños y una barrita con el minuto en curso
function MoonTimer({ time, times, moonIdx }) {
  const prev = times?.[moonIdx - 1]
  const sec = Math.floor(time || 0), h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60
  const p = (n) => String(n).padStart(2, '0')
  const faster = prev != null && time < prev
  return (
    <div className={`${panel} px-4 pt-2.5 pb-3`}>
      <div className="flex items-center justify-between">
        <span className="ui-label">{L('Tiempo en esta luna', 'Time on this moon', 'Zeit auf diesem Mond')}</span>
        <span className="text-slate-300 text-base leading-none">☾</span>
      </div>
      <div className="moon-digits mt-1 flex items-baseline justify-center font-bold text-white leading-none">
        {h > 0 && <><span className="text-[32px]">{h}</span><span className="moon-colon text-[28px] text-sky-300 mx-0.5">:</span></>}
        <span className="text-[32px]">{p(m)}</span>
        <span className="moon-colon text-[28px] text-sky-300 mx-0.5">:</span>
        <span className="text-[24px] text-slate-300">{p(s)}</span>
      </div>
      <div className="mt-2 h-[3px] rounded-full bg-slate-800 overflow-hidden">
        <div className="h-full rounded-full bg-sky-400/80" style={{ width: `${(s / 59) * 100}%` }} />
      </div>
      {prev != null && (
        <div className="mt-1.5 flex items-center justify-between text-[11px] font-semibold text-slate-400">
          <span>{L('Luna anterior', 'Previous moon', 'Voriger Mond')}</span>
          <span className={`moon-digits text-[12px] font-bold ${faster ? 'text-emerald-300' : 'text-slate-300'}`}>{clock(prev)}</span>
        </div>
      )}
    </div>
  )
}

// Contador del equipo (cooperativo): kg barridos entre todos y la próxima meta, igual para todos
function TeamCounter({ kg, goalIdx, party }) {
  const g = teamGoal(goalIdx), prev = goalIdx > 0 ? teamGoal(goalIdx - 1) : 0
  const prog = Math.max(0, Math.min(1, (kg - prev) / (g - prev)))
  return (
    <div className={`${panel} px-4 pt-2.5 pb-3 border-sky-500/50`}>
      <div className="flex items-center justify-between">
        <span className="ui-label text-sky-300">{t('team.title')}</span>
        <span className="ui-label">{t('team.players', { n: party })}</span>
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="text-2xl font-bold tabular-nums">{fmt(Math.floor(kg))}</span>
        <span className="text-[11px] font-semibold text-slate-400">{t('team.swept')}</span>
      </div>
      <div className="mt-1.5 h-2 bg-slate-800 overflow-hidden">
        <div className="h-full bg-sky-400 transition-[width] duration-300" style={{ width: `${prog * 100}%` }} />
      </div>
      <div className="mt-1 text-[11px] font-semibold text-slate-400">{t('team.next', { g: fmt(g) })}</div>
    </div>
  )
}

// Contador de monedas que rueda hasta el valor nuevo, rebota al ganar y enseña cuánto has ganado
function CoinCounter({ value }) {
  const [shown, setShown] = useState(value)
  const [gain, setGain] = useState(null) // { n, id }
  const [bump, setBump] = useState(0)
  const prev = useRef(value), acc = useRef({ n: 0, at: 0 }), lastBump = useRef(0)
  useEffect(() => {
    const d = value - prev.current
    prev.current = value
    if (d === 0) return
    const start = shown, t0 = performance.now(), dur = d > 0 ? 450 : 200
    let raf
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), e = 1 - (1 - k) ** 3
      setShown(start + (value - start) * e)
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    if (d > 0) {
      // las ganancias seguidas (menos de 1,2 s entre ellas) se suman en el mismo «+X»
      const now = performance.now()
      acc.current = now - acc.current.at < 1200 ? { n: acc.current.n + d, at: now } : { n: d, at: now }
      setGain({ n: acc.current.n, id: now })
      if (now - lastBump.current > 350) { lastBump.current = now; setBump((b) => b + 1) } // sin rebotar sin parar con ingresos seguidos
    }
    return () => cancelAnimationFrame(raf)
  }, [value]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!gain) return
    const id = setTimeout(() => setGain(null), 1300)
    return () => clearTimeout(id)
  }, [gain])
  return (
    <div className="mt-1.5 flex items-center gap-2 relative">
      <span data-coin-target className="inline-flex"><Coin key={'c' + bump} className="size-6 text-amber-300 coin-spin" /></span>
      <span key={'n' + bump} className="text-3xl font-bold tabular-nums tracking-tight coin-bump">{fmt(Math.round(shown))}</span>
      {gain && (
        <span key={gain.id} className="coin-gain absolute left-9 -bottom-5 text-sm font-bold text-emerald-300 tabular-nums">
          +{fmt(gain.n)}
        </span>
      )}
    </div>
  )
}

// Estilos compartidos: placas de consola (index.css) y botones con bisel.
export const panel = 'ui-panel'
export const btn =
  'ui-btn cursor-pointer inline-flex items-center justify-center gap-2 font-bold transition disabled:cursor-default disabled:opacity-40'

// Tecla dibujada como una tecla de verdad
export function Key({ k }) {
  return (
    <kbd className="inline-grid place-items-center min-w-5 h-5 px-1 rounded-[3px] border border-slate-500 border-b-[3px] bg-slate-800 text-[10px] font-bold leading-none text-slate-100">
      {k}
    </kbd>
  )
}

// Guía de la base: una fila por cosa que hacer, con su icono en una ficha del color de su sala.
// La fila de la sala en la que estás se ilumina.
const GUIDE_ICON = {
  pad: <><rect x="4" y="4" width="16" height="16" rx="3" /><circle cx="12" cy="12" r="3.5" /></>,
  hopper: <><path d="M4 5h16l-6 7v6l-4 2v-8z" /></>,
  heal: <><path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z" /></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  exit: <><path d="M12 4v13M6 12l6 6 6-6" /></>,
}
function GuideRow({ color, icon, name, active, children }) {
  return (
    <div className="relative flex items-center gap-2.5 rounded-[3px] px-1.5 py-[3px] transition-colors duration-300"
      style={active ? { background: `${color}1f`, boxShadow: `inset 2px 0 0 ${color}` } : undefined}>
      <span className="grid size-[22px] shrink-0 place-items-center rounded-[4px] border"
        style={{ background: `${color}1a`, borderColor: `${color}55` }}>
        <svg viewBox="0 0 24 24" className="size-[14px]" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">{GUIDE_ICON[icon]}</svg>
      </span>
      <span className="w-[4.9rem] shrink-0 text-[10.5px] font-bold uppercase tracking-wide" style={{ color }}>{name}</span>
      <span className={`flex items-center gap-1 whitespace-nowrap text-[12.5px] ${active ? 'text-white' : 'text-slate-300'}`}>{children}</span>
    </div>
  )
}
function BaseGuide({ room }) {
  return (
    <div className="-mx-1.5 mt-0.5 flex flex-col gap-[2px]">
      <GuideRow color="#38bdf8" icon="pad" name={L('Placas', 'Pads', 'Platten')}>{L('Písalas y compra', 'Step on to buy', 'Drauf = kaufen')}</GuideRow>
      <GuideRow color="#7dd3fc" icon="hopper" name={L('Tolva', 'Hopper', 'Trichter')} active={room === 'tolva'}>{L('Vacía el bidón', 'Unload dust', 'Staub abladen')}</GuideRow>
      <GuideRow color="#4ade80" icon="heal" name={L('Dormitorio', 'Dormitory', 'Schlafsaal')} active={room === 'heal'}>{L('Cura tu vida', 'Heal up', 'Heilen')}</GuideRow>
      <GuideRow color="#fbbf24" icon="lock" name={L('Candado', 'Padlock', 'Schloss')}><Key k="E" /> {L('en la puerta', 'at the door', 'an der Tür')}</GuideRow>
      <GuideRow color="#94a3b8" icon="exit" name={L('Salida', 'Exit', 'Ausgang')} active={room === 'airlock'}>{L('Por abajo', 'At the bottom', 'Unten')}</GuideRow>
    </div>
  )
}

// Barra en bloques, como un medidor de consola
function Segments({ value, max, n = 12, color, low }) {
  const on = Math.ceil((Math.max(0, value) / max) * n)
  return (
    <div className="flex gap-[3px]">
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          className={`h-3 flex-1 skew-x-[-18deg] ${i < on ? (low ? 'animate-pulse' : '') : ''}`}
          style={{ background: i < on ? color : '#1e293b', boxShadow: i < on ? `0 0 6px ${color}66` : 'none' }}
        />
      ))}
    </div>
  )
}

const Row = ({ label, children }) => (
  <div className="flex items-center justify-between gap-3">
    <span className="ui-label">{label}</span>
    <span className="text-sm font-bold text-slate-100 tabular-nums text-right">{children}</span>
  </div>
)

export default function Hud({ snap, touch = false }) {
  const g = goal(snap.goal)
  const m = moon(snap.moon)
  const prevTarget = snap.goal > 0 ? goal(snap.goal - 1).target : 0
  const gProg = Math.max(0, Math.min(1, (snap.total - prevTarget) / (g.target - prevTarget)))
  const MAX_HP = snap.maxHp ?? 100
  const MAX_STAMINA = snap.maxStamina ?? 100
  const hp = snap.hp ?? MAX_HP
  const st = snap.stamina ?? MAX_STAMINA
  const party = snap.party ?? 1
  const station = snap.scene === 'cave' && snap.cave === 'station'
  const where = station ? L('ESTACIÓN', 'STATION', 'STATION') : snap.scene === 'cave' ? L('CUEVA', 'CAVE', 'HÖHLE') : snap.scene === 'base' ? 'BASE' : `SEKTOR ${String(snap.sector).padStart(3, '0')}`.replace('SEKTOR', L('SECTOR', 'SECTOR', 'SEKTOR'))

  // jefe final: solo queda tu vida (abajo, en el centro); la barra del jefe la pinta el motor arriba
  if (snap.final) {
    return (
      <div className="pointer-events-none absolute inset-0 font-game text-white select-none">
        <div className={`absolute bottom-4 left-1/2 -translate-x-1/2 w-64 ${panel} px-4 py-3 ${hp < 30 ? 'border-red-500' : ''}`}>
          <div className="flex items-center justify-between">
            <span className="ui-label">{t('hud.hp')}</span>
            <span className={`text-sm font-bold tabular-nums ${hp < 30 ? 'text-red-400 animate-pulse' : 'text-slate-200'}`}>{Math.ceil(hp)} / {MAX_HP}</span>
          </div>
          <div className="mt-1.5">
            <Segments value={hp} max={MAX_HP} n={16} color={hp < 30 ? '#ef4444' : '#f97316'} low={hp < 30} />
          </div>
          <div className="mt-1.5 text-[11px] font-semibold text-slate-400">{L('Sin curación · a pie', 'No healing · on foot', 'Keine Heilung · zu Fuß')} · {tr(weapon(snap.lv.gun).name)}</div>
        </div>
      </div>
    )
  }

  return (
    <div className="pointer-events-none absolute inset-0 font-game text-white select-none">
      {/* Arriba izquierda: consola de estado del operario */}
      <div className="absolute top-4 left-4 flex flex-col gap-2 w-60">
        <div className={`${panel} px-4 pt-3 pb-3`}>
          <div className="flex items-center justify-between">
            <span className="ui-label">{t('hud.operator')}</span>
            <span className="ui-label text-[var(--color-readout)]">{where}</span>
          </div>
          <CoinCounter value={snap.coins} />
          <div className="mt-2.5 flex items-center justify-between">
            <span className="ui-label">{t('hud.hp')}</span>
            <span className={`text-xs font-bold tabular-nums ${hp < 30 ? 'text-red-400' : 'text-slate-300'}`}>{Math.ceil(hp)} / {MAX_HP}</span>
          </div>
          <div className="mt-1">
            <Segments value={hp} max={MAX_HP} color={hp < 30 ? '#ef4444' : '#f97316'} low={hp < 30} />
          </div>
          <div className="mt-2 flex items-center justify-between">
            <span className="ui-label">{t('hud.stamina')}</span>
            <span className={`text-xs font-bold tabular-nums ${snap.tired ? 'text-yellow-300' : 'text-slate-300'}`}>{snap.tired ? t('hud.tired') : `${Math.floor(st)} / ${MAX_STAMINA}`}</span>
          </div>
          <div className="mt-1">
            <Segments value={st} max={MAX_STAMINA} color={snap.tired ? '#facc15' : '#22d3ee'} low={snap.tired} />
          </div>
          <div className="mt-3 flex flex-col gap-1 border-t border-white/5 pt-2">
            {snap.refineRate > 0 && <Row label={t('hud.refinery')}>+{fmt(snap.refineRate)}/s</Row>}
            {party > 1 && <Row label={t('hud.difficulty')}>{t('hud.diffVal', { hp: partyHp(party).toFixed(1), dmg: partyDmg(party).toFixed(1), n: party })}</Row>}
            <Row label={t('hud.weapon')}>{tr(weapon(snap.lv.gun).name)}</Row>
            <Row label={t('hud.vehicle')}>{tr(vehicle(rideIdx(snap))
.name)}</Row>
            <Row label={t('hud.parts')}>{snap.superShip ? t('hud.built') : `${snap.parts?.length ?? 0} / ${PARTS.length}`}</Row>
            <Row label={t('hud.ach')}>
              {snap.ach?.length ?? 0} / {ACHIEVEMENTS.length}
            </Row>
          </div>
        </div>
        {party > 1 && <TeamCounter kg={snap.teamKg ?? 0} goalIdx={snap.teamGoal ?? 0} party={party} />}
        {/* con el dedo no hay teclas: las instrucciones de teclado sobran (los consejos explican lo demás) */}
        {!touch && <div className={`${panel} px-4 py-2.5 text-[13px] font-semibold text-slate-300 leading-snug`}>
          <span className="ui-label block mb-1">{t('hud.help')}</span>

          {station ? (
            snap.stationOn ? L(<>Estación reactivada. Lee los terminales que te falten y sal por la puerta con <Key k="E" />.</>,
              <>Station reactivated. Read the remaining terminals and leave through the door with <Key k="E" />.</>,
              <>Station reaktiviert. Lies die restlichen Terminals und geh mit <Key k="E" /> durch die Tür.</>)
              : L(<>Robots averiados y terminales con <b className="text-emerald-300">notas</b>. Llega a la <b className="text-sky-300">sala de control</b> (al norte) y reactívala con <Key k="E" />.</>,
                <>Broken robots and terminals with <b className="text-emerald-300">notes</b>. Reach the <b className="text-sky-300">control room</b> (north) and reactivate it with <Key k="E" />.</>,
                <>Kaputte Roboter und Terminals mit <b className="text-emerald-300">Notizen</b>. Erreiche den <b className="text-sky-300">Kontrollraum</b> (im Norden) und reaktiviere ihn mit <Key k="E" />.</>)
          ) : snap.scene === 'cave' ? L(
            <>Cofres, enemigos y un <b className="text-red-400">jefe</b> al fondo que suelta una pieza. Sal por la entrada con <Key k="E" />.</>,
            <>Chests, enemies and a <b className="text-red-400">boss</b> at the end that drops a part. Leave through the entrance with <Key k="E" />.</>,
            <>Truhen, Gegner und ein <b className="text-red-400">Boss</b> am Ende, der ein Teil fallen lässt. Verlass die Höhle am Eingang mit <Key k="E" />.</>
          ) : snap.scene === 'base' ? (
            <BaseGuide room={roomAt(snap.ix ?? 0, snap.iy ?? 0)} />
          ) : (
            <span className="flex flex-wrap items-center gap-1">
              <Key k="W" /><Key k="A" /><Key k="S" /><Key k="D" /> {L('mover', 'move', 'laufen')} · <Key k="Shift" /> {L('correr', 'run', 'rennen')} · <Key k={L('Espacio', 'Space', 'Leertaste')} /> {L('disparar', 'shoot', 'schießen')} · <Key k="L" /> {L('logros', 'achievements', 'Erfolge')}. {L('Vende en la', 'Sell at the', 'Verkaufe in der')} <b className="text-sky-300">{L('base', 'base', 'Basis')}</b>.
            </span>
          )}
        </div>}
      </div>

      {/* Arriba centro: orden de trabajo */}
      <div className={`absolute top-4 left-1/2 -translate-x-1/2 w-[min(460px,46%)] ${panel} px-4 py-2.5`}>
        <div className="flex items-center justify-between">
          <span className="ui-label">{L('Orden de trabajo nº', 'Work order no.', 'Arbeitsauftrag Nr.')} {snap.goal + 1}</span>
          <span className="text-xs font-bold text-emerald-300">{L('Pago', 'Pay', 'Lohn')} +{fmt(g.reward)}</span>
        </div>
        <div className="mt-1 flex items-baseline justify-between gap-2">
          <span className="font-bold truncate">{L(`Barrer ${fmt(g.target)} kg de polvo`, `Sweep ${fmt(g.target)} kg of dust`, `${fmt(g.target)} kg Staub fegen`)}</span>
          <span className="text-sm font-bold text-slate-300 tabular-nums whitespace-nowrap">
            {fmt(snap.total)} / {fmt(g.target)}
          </span>
        </div>
        <div className="mt-1.5 h-2.5 bg-slate-950 border border-slate-700 overflow-hidden">
          <div className="h-full ui-hazard transition-[width]" style={{ width: `${gProg * 100}%` }} />
        </div>
      </div>

      {/* Mejoras temporales activas (de los regalos) */}
      {Object.keys(snap.buffs).length > 0 && (
        <div className="absolute top-[6.6rem] left-1/2 -translate-x-1/2 flex flex-wrap justify-center gap-2">
          {Object.entries(snap.buffs).map(([id, left]) => {
            const k = kindById(id)
            return (
              <div key={id} className={`${panel} flex items-center gap-2 px-3 py-1.5`} style={{ borderColor: k.color }}>
                <span className="size-2.5 rotate-45 animate-pulse" style={{ background: k.color }} />
                <span className="font-bold text-sm">{tr(k.name)}</span>
                <span className="text-sm font-bold tabular-nums" style={{ color: k.color }}>
                  {Math.ceil(left)}s
                </span>
              </div>
            )
          })}
        </div>
      )}

      {/* Misión de la tripulación en curso */}
      {snap.quest && (() => {
        const q = snap.quest, Q = QUESTS[q.type], done = questDone(snap, q), p = questProgress(snap, q)
        return (
          <div className={`absolute top-[15.4rem] right-4 w-52 ${panel} px-4 py-2.5 border-l-4`} style={{ borderLeftColor: done ? '#4ade80' : '#facc15' }}>
            <span className="ui-label">{L(`Encargo de ${q.npc}`, `${q.npc}'s job`, `Auftrag von ${q.npc}`)}</span>
            <div className="mt-0.5 text-sm font-bold leading-tight">{Q.short(fmt(q.target))}</div>
            {done ? (
              <div className="mt-1 text-xs font-bold text-emerald-300">{L(`¡Hecho! Habla con ${q.npc} en la base`, `Done! Talk to ${q.npc} at the base`, `Erledigt! Sprich mit ${q.npc} in der Basis`)}</div>
            ) : (
              <>
                <div className="mt-1.5 h-2 bg-slate-950 border border-slate-700 overflow-hidden">
                  <div className="h-full bg-amber-400 transition-[width]" style={{ width: `${(p / q.target) * 100}%` }} />
                </div>
                <div className="mt-1 text-right text-xs font-bold tabular-nums text-slate-300">{fmt(p)} / {fmt(q.target)} {Q.unit}</div>
              </>
            )}
          </div>
        )
      })()}

      {/* Arriba derecha: luna actual + % limpio */}
      <div className={`absolute top-4 right-4 w-52 ${panel} px-4 py-2.5`}>
        <span className="ui-label">{L('Satélite', 'Moon', 'Mond')}</span>
        <div className="flex items-baseline justify-between">
          <span className="font-bold" style={{ color: m.accent }}>{tr(m.name)}</span>
          <span className="text-xs font-bold text-emerald-300">{L('polvo', 'dust', 'Staub')} ×{fmt(m.mult)}</span>
        </div>
        <div className="mt-2 flex items-end justify-between">
          <span className="ui-label">{L('Sector limpio', 'Sector clean', 'Sektor sauber')}</span>

          <span className="text-2xl font-bold tabular-nums leading-none text-[var(--color-readout)]">{Math.floor(snap.clean * 100)}%</span>
        </div>
        <div className="mt-1">
          <Segments value={snap.clean} max={1} n={10} color="#5eead4" />
        </div>
      </div>
      <div className="absolute top-[8.6rem] right-4 w-52">
        <MoonTimer time={snap.moonTime} times={snap.moonTimes} moonIdx={snap.moon} />
      </div>

    </div>
  )
}
