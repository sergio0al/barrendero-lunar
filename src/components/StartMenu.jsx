import { useEffect, useRef, useState } from 'react'
import { fmt } from '../game/config'
import { SLOTS, deleteSlot, slotInfo } from '../saves'
import { btn, Key, panel } from './Hud'
import { Coin } from './Icons'
import Patches from './Patches'
import { VERSION } from '../game/patches'
import Settings from './Settings'
import { setMood } from '../game/audio'
import { L, lang, locale, tr, useLang } from '../i18n'
import { moon } from '../game/moons'

// ---------------------------------------------------------------- fondo animado
const rnd = (i, k) => { const s = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return s - Math.floor(s) }
const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }

function Backdrop() {
  const ref = useRef(null)
  useEffect(() => {
    const c = ref.current
    const g = c.getContext('2d')
    let raf
    const frame = (now) => {
      const t = now / 1000
      const W = (c.width = c.clientWidth), H = (c.height = c.clientHeight)
      const sky = g.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#020617'); sky.addColorStop(1, '#1e1b4b')
      g.fillStyle = sky; g.fillRect(0, 0, W, H)
      // estrellas (cuadraditos que parpadean)
      for (let i = 0; i < 220; i++) {
        const a = 0.3 + 0.7 * Math.abs(Math.sin(t * (0.5 + rnd(i, 3)) + i))
        g.fillStyle = `rgba(255,255,255,${a * (0.4 + rnd(i, 4) * 0.6)})`
        const s = rnd(i, 5) < 0.9 ? 1.5 : 2.5
        g.fillRect(rnd(i, 1) * W, rnd(i, 2) * H * 0.8, s, s)
      }
      // nebulosa suave y una estrella fugaz de vez en cuando
      const nb = g.createRadialGradient(W * 0.25, H * 0.25, 0, W * 0.25, H * 0.25, Math.max(W, H) * 0.5)
      nb.addColorStop(0, 'rgba(124,58,237,0.18)'); nb.addColorStop(1, 'rgba(124,58,237,0)')
      g.fillStyle = nb; g.fillRect(0, 0, W, H)
      const sf = (t % 7) / 1.2
      if (sf < 1) {
        const sx = W * (0.15 + 0.5 * ((Math.floor(t / 7) * 0.37) % 1)) + sf * 260, sy = H * 0.1 + sf * 120
        const ln = g.createLinearGradient(sx - 90, sy - 42, sx, sy)
        ln.addColorStop(0, 'rgba(255,255,255,0)'); ln.addColorStop(1, `rgba(255,255,255,${1 - sf})`)
        g.strokeStyle = ln; g.lineWidth = 2; g.beginPath(); g.moveTo(sx - 90, sy - 42); g.lineTo(sx, sy); g.stroke()
      }
      // la Tierra, facetada
      const ex = W * 0.82, ey = H * 0.2, er = Math.min(W, H) * 0.07
      const ring = Array.from({ length: 10 }, (_, i) => [ex + Math.cos((i / 10) * 6.283) * er, ey + Math.sin((i / 10) * 6.283) * er])
      g.fillStyle = '#1d4ed8'; poly(g, ring); g.fill()
      g.fillStyle = '#22c55e'; poly(g, [[ex - er * 0.5, ey - er * 0.4], [ex - er * 0.1, ey - er * 0.7], [ex + er * 0.1, ey - er * 0.1], [ex - er * 0.3, ey + er * 0.3]]); g.fill()
      poly(g, [[ex + er * 0.3, ey + er * 0.1], [ex + er * 0.7, ey + er * 0.2], [ex + er * 0.4, ey + er * 0.6]]); g.fill()
      g.fillStyle = 'rgba(2,6,23,0.45)'; poly(g, [ring[1], ring[2], ring[3], ring[4], ring[5], ring[6], [ex + er * 0.3, ey]]); g.fill()
      // horizonte lunar con cráteres facetados
      const hy = H * 0.78
      g.fillStyle = '#9ca3af'
      g.beginPath(); g.moveTo(0, H)
      for (let x = 0; x <= W; x += 30) g.lineTo(x, hy + Math.sin(x * 0.006) * 14 + Math.sin(x * 0.02) * 4)
      g.lineTo(W, H); g.closePath(); g.fill()
      for (let i = 0; i < 9; i++) {
        const cx = rnd(i, 7) * W, cy = hy + 30 + rnd(i, 8) * (H - hy - 40), rw = 30 + rnd(i, 9) * 70
        g.fillStyle = '#6b7280'
        poly(g, Array.from({ length: 8 }, (_, k) => [cx + Math.cos((k / 8) * 6.283) * rw * (0.85 + rnd(i, k) * 0.3), cy + Math.sin((k / 8) * 6.283) * rw * 0.22]))
        g.fill()
      }
      // la base en el horizonte
      const bx = W * 0.7, by = hy - 4
      g.fillStyle = '#cbd5e1'; g.fillRect(bx - 120, by - 14, 240, 14)
      g.fillStyle = '#e2e8f0'; poly(g, [[bx - 50, by - 14], [bx - 34, by - 52], [bx + 34, by - 52], [bx + 50, by - 14]]); g.fill()
      g.fillStyle = '#38bdf8'; poly(g, [[bx - 30, by - 20], [bx - 22, by - 46], [bx + 22, by - 46], [bx + 30, by - 20]]); g.fill()
      g.fillStyle = '#94a3b8'; g.fillRect(bx + 80, by - 70, 4, 56); g.fillRect(bx - 110, by - 30, 30, 16)
      g.fillStyle = Math.sin(t * 3) > 0 ? '#f97316' : '#7c2d12'; g.fillRect(bx + 78, by - 76, 8, 6)
      // robot barrendero que recorre el horizonte dejando un rastro limpio
      const rx = ((t * 40) % (W + 200)) - 100, ry = hy + 26
      g.fillStyle = '#d1d5db'; g.fillRect(0, ry + 8, Math.max(0, rx - 10), 6)
      g.fillStyle = '#facc15'; g.fillRect(rx - 14, ry - 6, 28, 16)
      g.fillStyle = '#111827'; g.fillRect(rx - 14, ry + 10, 8, 5); g.fillRect(rx + 6, ry + 10, 8, 5)
      g.fillStyle = '#0ea5e9'; g.fillRect(rx + 2, ry - 2, 8, 6)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="absolute inset-0 size-full" />
}

// ---------------------------------------------------------------- fila de partida
// Una fila por ranura: color de su luna, dinero, barra de sectores limpios y botón grande de jugar
function SlotRow({ slot, info, last, onPlay, onDelete }) {
  const [confirm, setConfirm] = useState(false)
  const t = useLang()
  if (!info) {
    return (
      <button onClick={onPlay} className="group flex w-full items-center gap-4 border-2 border-dashed border-slate-600 bg-slate-950/50 px-4 py-4 text-left transition hover:-translate-y-0.5 hover:border-solid hover:border-emerald-400 hover:bg-emerald-500/10 hover:shadow-[0_0_18px_rgba(52,211,153,0.25)] active:translate-y-0.5">
        <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-slate-600 text-2xl font-bold text-slate-500 transition group-hover:rotate-90 group-hover:border-emerald-400 group-hover:text-emerald-300">+</span>
        <span className="flex-1">
          <span className="block text-lg font-bold text-slate-200">{t('slot.new')}</span>
          <span className="block text-xs font-semibold text-slate-500">{t('slot.slot', { n: slot })} · {t('slot.empty')}</span>
        </span>
        <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-emerald-500/50 text-emerald-400/70 transition group-hover:scale-110 group-hover:border-emerald-400 group-hover:bg-emerald-500 group-hover:text-slate-950 group-hover:shadow-[0_0_18px_rgba(52,211,153,0.5)]"><svg viewBox="0 0 16 16" className="ml-0.5 size-4" fill="currentColor"><path d="M4 2.5v11l9-5.5z" /></svg></span>
      </button>
    )
  }
  const M = moon(info.moon)
  const pct = Math.round((info.done / Math.max(1, info.zones)) * 100)
  const date = info.savedAt ? new Date(info.savedAt).toLocaleString(locale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null
  return (
    <div role="button" tabIndex={0} onClick={onPlay} className={`group relative flex cursor-pointer items-center gap-4 border-2 bg-gradient-to-r from-slate-900/95 to-slate-950/90 px-4 py-3 transition hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(0,0,0,0.45)] ${last ? 'border-amber-400/70 shadow-[0_0_20px_rgba(251,191,36,0.15)]' : 'border-slate-700 hover:border-slate-500'}`}>
      {/* la luna de esa partida */}
      <span className="relative size-11 shrink-0 rounded-full" style={{ background: `radial-gradient(circle at 35% 30%, #fff8, transparent 45%), ${M.floor}`, boxShadow: `0 0 14px ${M.accent}55, inset -5px -5px 0 #0005` }}>
        <span className="absolute -bottom-1 -right-1 grid size-5 place-items-center bg-slate-900 text-[10px] font-bold text-slate-300 ring-1 ring-slate-600">{slot}</span>
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="truncate text-lg font-bold">{lang() === 'es' ? info.moonName : tr(info.moonName)}</span>
          {last && <span className="bg-amber-400 px-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-950">{L('Última', 'Last', 'Zuletzt')}</span>}
        </span>
        <span className="mt-0.5 flex items-center gap-3 whitespace-nowrap text-xs font-semibold text-slate-400">
          <span className="flex items-center gap-1 text-amber-300"><Coin className="size-3.5" />{fmt(info.coins)}</span>
          <span>🤖 {info.robots}/4</span>
          <span>🚀 {info.superShip ? '✓' : `${info.parts}/${info.totalParts}`}</span>
          {date && <span className="hidden xl:inline text-slate-500">{date}</span>}
        </span>
        {/* barra de sectores limpios */}
        <span className="mt-1.5 flex items-center gap-2">
          <span className="h-1.5 flex-1 overflow-hidden bg-slate-800"><span className="block h-full" style={{ width: `${pct}%`, background: M.accent }} /></span>
          <span className="text-[10px] font-bold tabular-nums text-slate-400">{pct}%</span>
        </span>
      </span>
      {/* a la derecha solo un círculo de jugar que se enciende al pasar (toda la fila se puede pulsar) */}
      <span className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-[var(--color-hazard)] text-[var(--color-hazard)] transition group-hover:scale-110 group-hover:bg-[var(--color-hazard)] group-hover:text-slate-950 group-hover:shadow-[0_0_18px_rgba(251,146,60,0.6)]">
        <svg viewBox="0 0 16 16" className="ml-0.5 size-4" fill="currentColor"><path d="M4 2.5v11l9-5.5z" /></svg>
      </span>
      {/* borrar: pequeño, en la esquina, solo al pasar por la fila */}
      {confirm ? (
        <button onClick={(e) => { e.stopPropagation(); onDelete() }} onMouseLeave={() => setConfirm(false)} className="absolute -top-2.5 right-2 bg-red-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white hover:bg-red-500">{t('slot.sure')}</button>
      ) : (
        <button onClick={(e) => { e.stopPropagation(); setConfirm(true) }} title={t('slot.delete')} className="absolute -top-2.5 right-2 grid size-5 place-items-center bg-slate-800 text-slate-400 opacity-0 ring-1 ring-slate-600 transition hover:bg-red-600 hover:text-white group-hover:opacity-100">
          <svg viewBox="0 0 16 16" className="size-3" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 4h10M6 4V2.5h4V4M4.5 4l.7 9.5h5.6l.7-9.5" /></svg>
        </button>
      )}
    </div>
  )
}

// Unirse a la partida online de otro con su código de sala
// (con qué partida tuya entras: tu dinero y tus mejoras van contigo, y lo que ganes se guarda en ella)
function JoinDialog({ onJoin, onClose }) {
  const [code, setCode] = useState('')
  const t = useLang()
  const saved = SLOTS.filter((s) => slotInfo(s))
  const empty = SLOTS.filter((s) => !slotInfo(s))
  // por defecto se guarda: en tu partida, o si no tienes, en una ranura vacía
  const [slot, setSlot] = useState(saved[0] ?? empty[0] ?? null)
  const ok = code.trim().length >= 5
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm" onMouseDown={onClose}>
      <div className={`${panel} w-[min(420px,94%)]`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <form className="px-6 pt-4 pb-5 flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); if (ok) onJoin(code, slot) }}>
          <h2 className="text-2xl font-bold tracking-wide">{t('join.title')}</h2>
          <p className="text-sm text-slate-300">{t('join.help')}</p>
          <input
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            placeholder={t('join.code')}
            className="bg-slate-900 border border-slate-600 px-4 py-3 text-center text-3xl font-bold tracking-[0.4em] text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
          />
          <span className="ui-label">{t('join.with')}</span>
          <div className="flex flex-col gap-1.5">
            {saved.map((s) => {
              const info = slotInfo(s)
              return (
                <button type="button" key={s} onClick={() => setSlot(s)} className={`flex items-center justify-between border px-3 py-2 text-left text-sm font-bold ${slot === s ? 'border-sky-400 bg-sky-500/20' : 'border-slate-600 bg-slate-800/60 hover:bg-slate-700'}`}>
                  <span>{t('slot.game', { n: s })}</span>
                  <span className="flex items-center gap-1 text-amber-300"><Coin className="size-4" /> {fmt(info.coins)}</span>
                </button>
              )
            })}
            {empty.map((s) => (
              <button type="button" key={s} onClick={() => setSlot(s)} className={`border px-3 py-2 text-left text-sm font-bold ${slot === s ? 'border-sky-400 bg-sky-500/20' : 'border-slate-600 bg-slate-800/60 hover:bg-slate-700'}`}>
                {t('join.emptySlot', { n: s })} <span className="font-normal text-slate-400">{t('join.emptyHint')}</span>
              </button>
            ))}
            <button type="button" onClick={() => setSlot(null)} className={`border px-3 py-2 text-left text-sm font-bold ${slot === null ? 'border-sky-400 bg-sky-500/20' : 'border-slate-600 bg-slate-800/60 hover:bg-slate-700'}`}>
              {t('join.none')} <span className="font-normal text-slate-400">{t('join.noneHint')}</span>
            </button>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className={`${btn} flex-1 py-2.5 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>{t('join.cancel')}</button>
            <button type="submit" disabled={!ok} className={`${btn} flex-1 py-2.5 text-sm bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:opacity-40`}>{t('join.go')}</button>
          </div>
        </form>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- menú de inicio
// Izquierda: título y un botón enorme para seguir con tu última partida (o empezar si no tienes ninguna).
// Derecha: tus tres partidas en filas claras. Abajo: jugar con amigos, ajustes y novedades. Enter = jugar.
export default function StartMenu({ onPlay, onJoin, notice }) {
  const [, force] = useState(0)
  const [settings, setSettings] = useState(false)
  const [join, setJoin] = useState(false)
  const [patches, setPatches] = useState(false)
  const t = useLang()
  const infos = SLOTS.map(slotInfo)
  // la partida jugada más recientemente (o la primera ranura libre si no hay ninguna)
  const lastI = infos.reduce((b, x, i) => (x && (b < 0 || (x.savedAt ?? 0) > (infos[b].savedAt ?? 0)) ? i : b), -1)
  const mainSlot = lastI >= 0 ? SLOTS[lastI] : SLOTS[infos.findIndex((x) => !x)] ?? SLOTS[0]
  const main = lastI >= 0 ? infos[lastI] : null
  useEffect(() => setMood('menu'), []) // música tranquila en el menú
  const busy = settings || join || patches
  useEffect(() => {
    const k = (e) => { if (e.key === 'Enter' && !busy) onPlay(mainSlot) }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [busy, mainSlot, onPlay])
  return (
    <div className="relative h-full overflow-y-auto overflow-x-hidden bg-black font-game text-white select-none">
      <Backdrop />
      <div className="relative z-10 mx-auto grid min-h-full w-[min(1120px,94%)] content-center items-center gap-8 py-8 md:gap-x-16 lg:gap-x-24 md:grid-cols-[1fr_1fr]">
        {/* título y botón principal */}
        <div className="flex flex-col">
          <img src={`${import.meta.env.BASE_URL}logo.png`} alt="" draggable="false" className="pointer-events-none -ml-[8%] mb-1 w-[min(460px,100%)] drop-shadow-[0_8px_18px_rgba(0,0,0,0.55)]" />
          <div className="ui-hazard h-2.5 w-44" />
          <h1 className="mt-3 text-[clamp(40px,6.4vw,84px)] font-bold leading-[0.88] tracking-tight drop-shadow-[0_4px_0_rgba(0,0,0,0.5)]">
            CLEANSE
            <br />
            <span className="text-[var(--color-hazard)]">THE MOON</span>
          </h1>
          <p className="mt-3 max-w-md text-sm font-semibold text-slate-300">{t('menu.tagline')}</p>
          <button onClick={() => onPlay(mainSlot)} className="group mt-7 flex max-w-md items-center gap-4 bg-[var(--color-hazard)] px-6 py-4 text-left text-slate-950 shadow-[0_6px_0_#92400e] transition hover:-translate-y-0.5 hover:brightness-110 active:translate-y-1 active:shadow-[0_2px_0_#92400e]">
            <span className="grid size-12 shrink-0 place-items-center bg-slate-950 text-2xl text-[var(--color-hazard)] transition group-hover:scale-110">▶</span>
            <span className="flex-1">
              <span className="block text-2xl font-bold leading-none">{main ? L('CONTINUAR', 'CONTINUE', 'WEITER') : L('EMPEZAR A JUGAR', 'START PLAYING', 'LOSSPIELEN')}</span>
              <span className="mt-1 block text-xs font-bold opacity-75">
                {main ? `${t('slot.game', { n: mainSlot })} · ${lang() === 'es' ? main.moonName : tr(main.moonName)} · ${fmt(main.coins)}` : L('Partida nueva en la ranura ', 'New game in slot ', 'Neues Spiel auf Platz ') + mainSlot}
              </span>
            </span>
            <span className="hide-touch border border-slate-950/40 px-1.5 text-[10px] font-bold opacity-60">ENTER</span>
          </button>
          <div className="mt-4 flex max-w-md flex-wrap gap-2">
            <button onClick={() => setJoin(true)} className={`${btn} flex-1 px-4 py-2.5 text-sm bg-sky-500 hover:bg-sky-400 text-slate-950`}>👥 {L('Jugar con amigos', 'Play with friends', 'Mit Freunden spielen')}</button>
            <button onClick={() => setSettings(true)} title={t('menu.settings')} className={`${btn} px-3.5 py-2.5 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>⚙</button>
            <button onClick={() => setPatches(true)} className={`${btn} px-4 py-2.5 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>📰 {L('Novedades', 'News', 'Neuigkeiten')}</button>
          </div>
        </div>
        {/* partidas */}
        <div className="ui-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <span className="ui-label">{L('Tus partidas', 'Your saves', 'Deine Spielstände')}</span>
            <span className="text-[11px] font-bold text-slate-500">{infos.filter(Boolean).length}/{SLOTS.length}</span>
          </div>
          <div className="flex flex-col gap-2.5">
            {SLOTS.map((slot, i) => (
              <SlotRow
                key={slot}
                slot={slot}
                info={infos[i]}
                last={i === lastI}
                onPlay={() => onPlay(slot)}
                onDelete={() => { deleteSlot(slot); force((n) => n + 1) }}
              />
            ))}
          </div>
          <div className="hide-touch mt-4 flex flex-wrap items-center gap-1.5 border-t border-slate-800 pt-3 text-xs font-semibold text-slate-400">
            {t('menu.keys')} <Key k="Esc" /> {t('menu.kPause')} · <Key k="L" /> {t('menu.kAch')} · <Key k="E" /> {t('menu.kCave')}
            <span className="ml-auto text-[10px] font-bold tracking-widest text-slate-500">{VERSION} · BUILD LUNAR</span>
          </div>
        </div>
      </div>
      {settings && <Settings onClose={() => setSettings(false)} />}
      {join && <JoinDialog onJoin={onJoin} onClose={() => setJoin(false)} />}
      {patches && <Patches onClose={() => setPatches(false)} />}
      {notice && (
        <div className="absolute top-6 left-1/2 z-30 -translate-x-1/2 border border-amber-400/60 bg-slate-900/95 px-4 py-2 text-sm font-bold text-amber-50">{notice}</div>
      )}
    </div>
  )
}
