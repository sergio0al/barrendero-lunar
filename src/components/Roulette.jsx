import { useEffect, useRef, useState } from 'react'
import { PRIZES, SLICES, SPIN_DUR, SPIN_EVERY, SPIN_MAX, prizeName } from '../game/roulette'
import { sfx } from '../game/audio'
import { fmt } from '../game/config'
import { btn, Key } from './Hud'
import { Close, Coin } from './Icons'
import { L } from '../i18n'

const R = 150 // radio de la rueda (px del SVG)
const rad = (d) => ((d - 90) * Math.PI) / 180 // 0° = arriba, en sentido horario
const pt = (d, r) => [R + Math.cos(rad(d)) * r, R + Math.sin(rad(d)) * r]
const sliceAt = (deg) => { const a = ((deg % 360) + 360) % 360; return SLICES.findIndex((s) => a >= s.a0 && a < s.a1) }
const ease = (x) => 1 - (1 - x) ** 4 // frena despacio al final

// Premio: destello, lluvia de monedas que caen, chispas que salen de la rueda y el número que sube
function PrizeFx({ kind, coins }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!coins) return
    const t0 = performance.now(), dur = kind === 'big' ? 1400 : 800
    let raf
    const step = (now) => { const k = Math.min(1, (now - t0) / dur); setN(Math.round(coins * (1 - (1 - k) ** 3))); if (k < 1) raf = requestAnimationFrame(step) }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [coins, kind])
  const [rain] = useState(() => Array.from({ length: kind === 'big' ? 46 : kind === 'win' ? 20 : 0 }, () => ({ x: Math.random() * 100, d: Math.random() * (kind === 'big' ? 1.2 : 0.6), s: 14 + Math.random() * 14, t: 1.1 + Math.random() * 0.9, r: (Math.random() - 0.5) * 720 })))
  const [sparks] = useState(() => { const N = kind === 'lose' ? 0 : kind === 'big' ? 28 : 16; return Array.from({ length: N }, (_, i) => { const ang = (i / N) * Math.PI * 2 + Math.random() * 0.3, d = 120 + Math.random() * 120; return { x: Math.cos(ang) * d, y: Math.sin(ang) * d, c: ['#fde047', '#f472b6', '#ffffff', '#fb923c'][i % 4] } }) })
  return (
    <>
      {kind !== 'lose' && <div className={`prize-flash ${kind === 'big' ? 'prize-flash-big' : ''}`} />}
      <div className="pointer-events-none absolute left-[170px] top-[175px] max-sm:left-1/2 max-sm:top-[190px]">
        {sparks.map((p, i) => <span key={i} className="prize-spark" style={{ '--x': `${p.x}px`, '--y': `${p.y}px`, background: p.c }} />)}
      </div>
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[8px]">
        {rain.map((c, i) => <span key={i} className="coin-rain" style={{ left: `${c.x}%`, width: c.s, height: c.s, animationDelay: `${c.d}s`, animationDuration: `${c.t}s`, '--r': `${c.r}deg` }} />)}
      </div>
      {coins > 0 && <div className={`prize-count ${kind === 'big' ? 'prize-count-big' : ''}`}><Coin className="size-8" /> +{fmt(n)}</div>}
    </>
  )
}

// Ruleta de la base: gira hasta el premio que ha decidido el motor (el anfitrión, si juegas online)
export default function Roulette({ snap, onSpin, onClose }) {
  const [rot, setRot] = useState(0) // giro de la rueda (grados, sentido horario)
  const [phase, setPhase] = useState('idle') // idle · wait (pidiendo el premio) · spin · done
  const [res, setRes] = useState(null)
  const seen = useRef(snap.spinRes?.id ?? 0)
  const rotRef = useRef(0)
  const waitT = useRef(0)
  const spins = snap.spins ?? 0

  // ha llegado el premio: a girar hasta él
  const rid = snap.spinRes?.id ?? 0
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const raf = useRef(0)
  useEffect(() => () => cancelAnimationFrame(raf.current), []) // al cerrar la ventana (el premio se cobra igual)
  useEffect(() => {
    if (phaseRef.current !== 'wait' || rid === seen.current) return
    seen.current = rid
    const r = snap.spinRes
    const s = SLICES[r.k], m = Math.min(1.2, (s.a1 - s.a0) * 0.2)
    const target = s.a0 + m + Math.random() * (s.a1 - s.a0 - 2 * m) // dónde para la flecha, dentro de la casilla
    const r0 = rotRef.current
    const r1 = r0 - (((r0 % 360) + 360) % 360) + 6 * 360 + (360 - target)
    setRes(r)
    setPhase('spin')
    const t0 = performance.now(), dur = SPIN_DUR * 1000
    let last = sliceAt(-r0)
    const step = (now) => {
      const x = Math.min(1, (now - t0) / dur)
      const a = r0 + (r1 - r0) * ease(x)
      rotRef.current = a
      setRot(a)
      const k = sliceAt(-a)
      if (k !== last) { last = k; sfx('tick', 1 - x) }
      if (x < 1) raf.current = requestAnimationFrame(step)
      else {
        setPhase('done')
        const id = PRIZES[r.k].id
        sfx(id === 'ship' || id === 'jack' ? 'jackpot' : id === 'none' ? 'wheelLose' : 'wheelWin')
      }
    }
    raf.current = requestAnimationFrame(step)
  }, [rid, phase]) // eslint-disable-line react-hooks/exhaustive-deps

  // online: si el anfitrión no contesta, se puede volver a intentar
  useEffect(() => {
    if (phase !== 'wait') return
    const id = setTimeout(() => setPhase('idle'), 4000)
    return () => clearTimeout(id)
  }, [phase])

  const go = () => {
    if (spins <= 0 || phase === 'wait' || phase === 'spin') return
    waitT.current = performance.now()
    setRes(null)
    setPhase('wait')
    sfx('click')
    onSpin()
  }
  // Espacio / Intro: girar
  useEffect(() => {
    const k = (e) => { if (e.code === 'Space' || e.code === 'Enter') { e.preventDefault(); go() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  })

  const left = Math.max(0, Math.ceil(SPIN_EVERY - (snap.spinT ?? 0)))
  const clock = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  const pr = res ? PRIZES[res.k] : null
  const big = pr && (pr.id === 'ship' || pr.id === 'jack')

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/70 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div
        key={phase === 'done' ? 'done' + rid : 'wheel'}
        className={`relative w-[min(760px,94%)] rounded-[8px] border-4 border-amber-400/80 bg-gradient-to-b from-[#3b0a2a] to-[#1a0614] px-6 py-5 shadow-2xl ${phase === 'done' && pr ? (pr.id === 'none' ? 'wheel-nope' : big ? 'wheel-shake-big' : 'wheel-shake') : ''}`}
        style={{ boxShadow: '0 0 60px rgba(236,72,153,0.25), 0 20px 60px rgba(0,0,0,0.6)' }}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-amber-200">{L('Ruleta de la suerte', 'Lucky roulette', 'Glücksrad')}</h2>
            <p className="text-sm text-pink-200/80">{L('Una tirada cada 10 minutos de juego y otra cada vez que limpias una luna.', 'One spin every 10 minutes of play and another every time you clean a moon.', 'Ein Dreh alle 10 Spielminuten und einer jedes Mal, wenn du einen Mond säuberst.')}</p>
          </div>
          <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label={L('Cerrar', 'Close', 'Schließen')}>
            <Close className="size-5" />
          </button>
        </header>

        <div className="mt-4 flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          {/* la rueda */}
          <div className="relative shrink-0" style={{ width: R * 2 + 20, height: R * 2 + 30 }}>
            <svg width={R * 2 + 20} height={R * 2 + 30} viewBox={`-10 -20 ${R * 2 + 20} ${R * 2 + 30}`}>
              <defs>
                <radialGradient id="wheelHub"><stop offset="0" stopColor="#fef3c7" /><stop offset="1" stopColor="#b45309" /></radialGradient>
              </defs>
              <circle cx={R} cy={R} r={R + 8} fill="#78350f" stroke="#fbbf24" strokeWidth="3" />
              {Array.from({ length: 24 }, (_, i) => { const [x, y] = pt(i * 15, R + 4); return <circle key={i} cx={x} cy={y} r="2.6" fill={(i + (phase === 'spin' ? Math.floor(rot / 15) : 0)) % 2 ? '#fde047' : '#fff7ed'} /> })}
              <g transform={`rotate(${rot} ${R} ${R})`}>
                {PRIZES.map((p, i) => {
                  const { a0, a1 } = SLICES[i]
                  const [x0, y0] = pt(a0, R), [x1, y1] = pt(a1, R)
                  const mid = (a0 + a1) / 2, [lx, ly] = pt(mid, R * 0.7)
                  return (
                    <g key={i}>
                      <path d={`M${R},${R} L${x0},${y0} A${R},${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1},${y1} Z`} fill={p.color} stroke="#1a0614" strokeWidth="1.5" />
                      <text x={lx} y={ly} fontSize={24}
 textAnchor="middle" dominantBaseline="central" transform={`rotate(${mid} ${lx} ${ly})`}>{p.icon}</text>
                    </g>
                  )
                })}
              </g>
              <circle cx={R} cy={R} r="22" fill="url(#wheelHub)" stroke="#78350f" strokeWidth="3" />
              {/* la flecha (arriba) */}
              <path d={`M${R - 13},-14 L${R + 13},-14 L${R},16 Z`} fill="#f8fafc" stroke="#7f1d1d" strokeWidth="2.5" />
            </svg>
          </div>

          {/* tiradas, premio y tabla */}
          <div className="flex min-w-0 flex-1 flex-col gap-3">
            <div className="rounded-[4px] bg-black/30 px-4 py-3 ring-1 ring-white/10">
              <div className="text-xs font-bold uppercase tracking-widest text-pink-300">{L('Tiradas', 'Spins', 'Drehs')}</div>
              <div className="text-3xl font-bold tabular-nums">{spins} <span className="text-base text-pink-200/60">/ {SPIN_MAX}</span></div>
              <div className="text-xs text-pink-200/70">{spins >= SPIN_MAX ? L('Lleno: gasta alguna para seguir sumando', 'Full: use some to keep earning', 'Voll: verbrauche welche, um weiter zu sammeln') : L(`Siguiente en ${clock}`, `Next in ${clock}`, `Nächster in ${clock}`)}</div>
            </div>
            <button
              onClick={go}
              disabled={spins <= 0 || phase === 'wait' || phase === 'spin'}
              className={`${btn} h-14 text-xl font-bold tracking-wide ${spins > 0 && phase !== 'spin' && phase !== 'wait' ? 'bg-gradient-to-r from-pink-500 to-amber-400 text-slate-950 hover:brightness-110 animate-pulse' : 'bg-white/10 text-white/40'}`}
            >
              {phase === 'spin' || phase === 'wait' ? L('Girando…', 'Spinning…', 'Dreht…') : L('¡GIRAR!', 'SPIN!', 'DREHEN!')}
            </button>
            <div className={`min-h-[64px] rounded-[4px] px-4 py-2 text-center ring-1 ${phase === 'done' && big ? 'bg-amber-400/20 ring-amber-300 animate-bounce' : 'bg-black/20 ring-white/10'}`}>
              {phase === 'done' && pr ? (
                <>
                  <div className={`font-bold ${big ? 'text-2xl text-amber-200' : 'text-lg'}`}>{pr.icon} {prizeName(pr, res.owned)}</div>
                  {res.coins > 0 && <div className="flex items-center justify-center gap-1.5 text-lg font-bold text-amber-300"><Coin className="size-5" /> +{fmt(res.coins)}</div>}
                  {pr.id === 'ship' && !res.owned && <div className="text-xs text-pink-100">{L('¡Ya vas montado en ella! La más rápida de todas, con todos los trucos.', "You're riding it already! The fastest of all, with every trick.", 'Du fliegst es schon! Das schnellste von allen, mit allen Tricks.')}</div>}
                </>
              ) : (
                <div className="pt-3 text-sm text-pink-200/60">{L('¡Suerte!', 'Good luck!', 'Viel Glück!')}</div>
              )}
            </div>
            <ul className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-pink-100/80">
              {[['ship', 1], ['jack', 4], ['l', 10], ['m', 25], ['s', 38], ['spin', 8], ['none', 14]].map(([id, w]) => {
                const p = PRIZES.find((q) => q.id === id)
                const name = prizeName(p, false)

                return <li key={id} className={`flex items-center gap-1.5 ${id === 'ship' ? 'font-bold text-fuchsia-200' : ''}`}><span className="inline-block size-2.5 rounded-full" style={{ background: p.color }} />{p.icon} {name} <span className="ml-auto tabular-nums text-pink-200/50">{w}%</span></li>
              })}
            </ul>
          </div>
        </div>
        {phase === 'done' && pr && <PrizeFx key={rid} kind={pr.id === 'none' ? 'lose' : big ? 'big' : 'win'} coins={res.coins} />}
        <div className="mt-3 flex items-center gap-3 text-xs text-pink-200/50"><span className="flex items-center gap-1"><Key k={L('Espacio', 'Space', 'Leertaste')} /> {L('girar', 'spin', 'drehen')}</span><span className="flex items-center gap-1"><Key k="Esc" /> {L('cerrar', 'close', 'schließen')}</span></div>
      </div>
    </div>
  )
}
