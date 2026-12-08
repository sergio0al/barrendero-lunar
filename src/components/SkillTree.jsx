import { useState } from 'react'
import { fmt } from '../game/config'
import { BRANCHES, SKILLS, lvOf, maxed, reqMet, skillById, skillCost } from '../game/skills'
import { btn, Key, panel } from './Hud'
import { Close, Coin, UpgradeIcon } from './Icons'
import { L, tr } from '../i18n'

// Árbol de habilidades del Laboratorio: nodos unidos por líneas; se compra el nodo elegido.
// Cada nodo pide tener antes (a nivel 1) los nodos de los que cuelga.
const COLS = 7, ROWS = 5
const X = (c) => ((c + 0.5) / COLS) * 100 // % del ancho
const Y = (r) => ((r + 0.5) / ROWS) * 100 // % del alto
const HEX = 'polygon(50% 0, 93% 25%, 93% 75%, 50% 100%, 7% 75%, 7% 25%)' // forma de las mejoras clave
const colorOf = (k) => BRANCHES.find((b) => b.id === k.branch)?.color ?? '#a78bfa'
const GLYPH = { core: 'LAB', reach: '⇔', stride: '»', motor: 'M', aura: '◎', beacon: '⌂', geo: '◆', synergy: '∑', prestige: '☾', botspeed: '⚙', bottank: 'XL', botpow: '▣', dmg: '✦', rate: '≡', crit: '⊕', armor: '⛨', stamina: '♥', loot: '$', lucky: '★' }

function Glyph({ k, className }) {
  const Icon = UpgradeIcon[k.id]
  if (Icon) return <Icon className={className} />
  return <span className="text-[13px] font-bold leading-none">{GLYPH[k.id] ?? k.name[0]}</span>
}

export default function SkillTree({ snap, onBuy, onClose, onReset, guest = false }) {
  const [sel, setSel] = useState(() => (lvOf(snap, 'core') ? 'power' : 'core'))
  const k = skillById(sel)
  const l = lvOf(snap, k.id)
  const done = maxed(k, l)
  const open = reqMet(snap, k)
  const c = skillCost(k, l)
  const can = !done && open && snap.coins >= c
  const state = (q) => {
    const ql = lvOf(snap, q.id)
    if (maxed(q, ql)) return 'max'
    if (!reqMet(snap, q)) return 'locked'
    if (snap.coins >= skillCost(q, ql)) return 'buy'
    return ql > 0 ? 'owned' : 'open'
  }
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(980px,96%)] max-h-[94%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-3 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">{L('Laboratorio · Árbol de habilidades', 'Laboratory · Skill tree', 'Labor · Fähigkeitenbaum')}</h2>
            <p className="text-xs text-slate-400">{L('Cada nodo desbloquea los que cuelgan de él. Las mejoras se multiplican entre sí.', 'Each node unlocks the ones below it. Upgrades multiply each other.', 'Jeder Knoten schaltet die darunter frei. Verbesserungen multiplizieren sich.')}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-xl font-bold tabular-nums">
              <Coin className="size-6 text-amber-300" />
              {fmt(snap.coins)}
            </span>
            <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label={L('Cerrar', 'Close', 'Schließen')}>
              <Close className="size-5" />
            </button>
          </div>
        </header>

        <div className="flex flex-wrap gap-x-4 gap-y-1 px-6 pt-3 text-xs text-slate-300">
          {BRANCHES.map((b) => (
            <span key={b.id} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: b.color }} />
              {tr(b.name)}
            </span>
          ))}
          <span className="flex items-center gap-1.5 text-amber-200">
            <span className="size-3 bg-amber-400" style={{ clipPath: HEX }} />
            {L('Mejora clave', 'Key upgrade', 'Schlüssel-Upgrade')}
          </span>
        </div>

        <div className="overflow-auto px-4 py-2 min-h-0">
          <div className="relative mx-auto w-full min-w-[640px] aspect-[7/4]">
            <svg className="absolute inset-0 size-full" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
              {SKILLS.flatMap((q) =>
                q.req.map((r) => {
                  const p = skillById(r)
                  const lit = lvOf(snap, r) > 0
                  return (
                    <line
                      key={q.id + r}
                      x1={X(p.col)} y1={Y(p.row)} x2={X(q.col)} y2={Y(q.row)}
                      stroke={lit ? colorOf(q) : '#334155'}
                      strokeOpacity={lit ? 0.85 : 0.6}
                      strokeWidth={lit ? 3 : 2}
                      strokeDasharray={lit ? undefined : '4 4'}
                      vectorEffect="non-scaling-stroke"
                    />
                  )
                }),
              )}
            </svg>
            {SKILLS.map((q) => {
              const st = state(q)
              const ql = lvOf(snap, q.id)
              const col = colorOf(q)
              const on = q.id === sel
              return (
                <button
                  key={q.id}
                  onClick={() => setSel(q.id)}
                  onDoubleClick={() => onBuy(q.id)}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer group ${st === 'locked' ? 'opacity-45' : ''}`}
                  style={{ left: `${X(q.col)}%`, top: `${Y(q.row)}%` }}
                  aria-label={tr(q.name)}
                >
                  {q.key ? (
                    // mejora clave: hexágono más grande con marco dorado que brilla (destaca entre las demás)
                    <span
                      className={`relative grid place-items-center size-[70px] transition group-hover:scale-110 ${on ? 'scale-110' : ''}`}
                      style={{ filter: st === 'locked' ? 'none' : `drop-shadow(0 0 ${st === 'buy' || on ? 12 : 7}px ${on ? '#fff' : '#fbbf24'})` }}
                    >
                      <span className="absolute inset-0" style={{ clipPath: HEX, background: on ? '#fff' : st === 'locked' ? '#334155' : 'linear-gradient(135deg,#fde68a,#f59e0b 55%,#b45309)' }} />
                      <span
                        className="absolute inset-[4px] grid place-items-center"
                        style={{ clipPath: HEX, background: st === 'locked' ? '#0f172a' : ql > 0 ? `radial-gradient(circle, ${col}66, ${col}22)` : '#1e293b', color: st === 'locked' ? '#64748b' : col }}
                      >
                        <Glyph k={q} className="size-7" />
                      </span>
                      <span className="absolute -bottom-1 rounded-[2px] bg-amber-400 px-1 text-[8px] font-bold leading-[11px] tracking-wider text-slate-950">{L('CLAVE', 'KEY', 'KEY')}</span>
                      {st === 'buy' && <span className="absolute top-0 right-1 size-3 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-pulse" />}
                    </span>
                  ) : (
                    <span
                      className={`relative grid place-items-center size-12 rounded-lg transition group-hover:scale-110 ${on ? 'scale-110' : ''}`}
                      style={{
                        background: st === 'locked' ? '#0f172a' : ql > 0 ? `${col}33` : '#1e293b',
                        boxShadow: `0 0 0 ${on ? 3 : 2}px ${on ? '#fff' : st === 'locked' ? '#334155' : col}${st === 'buy' ? `, 0 0 14px ${col}` : ''}`,
                        color: st === 'locked' ? '#64748b' : col,
                      }}
                    >
                      <Glyph k={q} className="size-6" />
                      {st === 'buy' && <span className="absolute -top-1 -right-1 size-3 rounded-full bg-emerald-400 ring-2 ring-slate-900 animate-pulse" />}
                    </span>
                  )}
                  <span className={`text-[11px] font-semibold leading-tight text-center w-24 ${q.key ? 'text-amber-200' : 'text-slate-200'}`}>{tr(q.name)}</span>
                  <span className="text-[10px] font-bold tabular-nums text-slate-400 -mt-1">
                    {st === 'max' ? L('MÁX', 'MAX', 'MAX') : `${ql}${q.max !== undefined ? `/${q.max}` : ''}`}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 px-6 py-3 border-t border-white/10">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold" style={{ color: colorOf(k) }}>{tr(k.name)}</span>
              {k.key && <span className="rounded-[2px] bg-amber-400 px-1.5 text-[10px] font-bold tracking-wider text-slate-950">{L('MEJORA CLAVE', 'KEY UPGRADE', 'SCHLÜSSEL-UPGRADE')}</span>}
              <span className="text-xs font-semibold text-slate-400">
                {L('Nv', 'Lv', 'Stf')} {l}
                {k.max !== undefined && `/${k.max}`}
              </span>
            </div>
            <div className="text-sm text-slate-300">{done ? L('Nivel máximo', 'Max level', 'Max. Stufe') : k.desc(l)}</div>
            {!open && <div className="text-xs text-amber-300">{L('Necesitas antes:', 'You first need:', 'Zuerst brauchst du:')} {k.req.map((r) => tr(skillById(r).name)).join(L(' y ', ' and ', ' und '))}</div>}
            {k.world && guest && <div className="text-xs text-slate-400">{L('Los robots son del anfitrión: esta mejora solo cuenta en tu propia partida.', 'Robots belong to the host: this upgrade only counts in your own game.', 'Roboter gehören dem Gastgeber: diese Verbesserung zählt nur in deinem eigenen Spiel.')}</div>}
          </div>
          <button
            onClick={() => onBuy(k.id)}
            disabled={!can}
            className={`${btn} px-6 py-2.5 ${done ? 'bg-white/10 text-slate-400' : 'bg-emerald-500 hover:bg-emerald-400 text-white'}`}
          >
            {done ? L('Completado', 'Completed', 'Abgeschlossen') : <><Coin className="size-4" /> {fmt(c)}</>}
          </button>
        </div>

        <footer className="flex items-center justify-between px-6 py-2 border-t border-white/10 text-sm text-slate-400">
          <span className="flex items-center gap-2">
            <Key k="Esc" /> {L('cerrar (o muévete) · doble clic en un nodo para comprarlo', 'close (or move) · double-click a node to buy it', 'schließen (oder bewegen) · Doppelklick auf einen Knoten zum Kaufen')}
          </span>
          {onReset && (
            <button onClick={onReset} className="cursor-pointer hover:text-red-400">
              {L('Reiniciar partida', 'Restart game', 'Spiel neu starten')}
            </button>
          )}
        </footer>
      </div>
    </div>
  )
}
