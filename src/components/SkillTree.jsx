import { useState } from 'react'
import { fmt } from '../game/config'
import { BRANCHES, SKILLS, lvOf, maxed, reqMet, skillById, skillCost } from '../game/skills'
import { btn, Key, panel } from './Hud'
import { Close, Coin, UpgradeIcon } from './Icons'

// Árbol de habilidades del Laboratorio: nodos unidos por líneas; se compra el nodo elegido.
// Cada nodo pide tener antes (a nivel 1) los nodos de los que cuelga.
const COLS = 7, ROWS = 5
const X = (c) => ((c + 0.5) / COLS) * 100 // % del ancho
const Y = (r) => ((r + 0.5) / ROWS) * 100 // % del alto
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
            <h2 className="text-2xl font-bold">Laboratorio · Árbol de habilidades</h2>
            <p className="text-xs text-slate-400">Cada nodo desbloquea los que cuelgan de él. Las mejoras se multiplican entre sí.</p>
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

        <div className="flex flex-wrap gap-x-4 gap-y-1 px-6 pt-3 text-xs text-slate-300">
          {BRANCHES.map((b) => (
            <span key={b.id} className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-full" style={{ background: b.color }} />
              {b.name}
            </span>
          ))}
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
                  aria-label={q.name}
                >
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
                  <span className="text-[11px] font-semibold leading-tight text-center w-24 text-slate-200">{q.name}</span>
                  <span className="text-[10px] font-bold tabular-nums text-slate-400 -mt-1">
                    {st === 'max' ? 'MÁX' : `${ql}${q.max !== undefined ? `/${q.max}` : ''}`}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-4 px-6 py-3 border-t border-white/10">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-lg font-bold" style={{ color: colorOf(k) }}>{k.name}</span>
              <span className="text-xs font-semibold text-slate-400">
                Nv {l}
                {k.max !== undefined && `/${k.max}`}
              </span>
            </div>
            <div className="text-sm text-slate-300">{done ? 'Nivel máximo' : k.desc(l)}</div>
            {!open && <div className="text-xs text-amber-300">Necesitas antes: {k.req.map((r) => skillById(r).name).join(' y ')}</div>}
            {k.world && guest && <div className="text-xs text-slate-400">Los robots son del anfitrión: esta mejora solo cuenta en tu propia partida.</div>}
          </div>
          <button
            onClick={() => onBuy(k.id)}
            disabled={!can}
            className={`${btn} px-6 py-2.5 ${done ? 'bg-white/10 text-slate-400' : 'bg-emerald-500 hover:bg-emerald-400 text-white'}`}
          >
            {done ? 'Completado' : <><Coin className="size-4" /> {fmt(c)}</>}
          </button>
        </div>

        <footer className="flex items-center justify-between px-6 py-2 border-t border-white/10 text-sm text-slate-400">
          <span className="flex items-center gap-2">
            <Key k="Esc" /> cerrar (o muévete) · doble clic en un nodo para comprarlo
          </span>
          {onReset && (
            <button onClick={onReset} className="cursor-pointer hover:text-red-400">
              Reiniciar partida
            </button>
          )}
        </footer>
      </div>
    </div>
  )
}
