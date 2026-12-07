import { useEffect, useRef, useState } from 'react'
import { fmt } from '../game/config'
import { SLOTS, deleteSlot, slotInfo } from '../saves'
import { btn, Key, panel } from './Hud'
import { Coin } from './Icons'
import Patches from './Patches'
import { VERSION } from '../game/patches'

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

// ---------------------------------------------------------------- tarjetas de partida
function SlotCard({ slot, info, onPlay, onDelete }) {
  const [confirm, setConfirm] = useState(false)
  const date = info?.savedAt ? new Date(info.savedAt).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : null
  return (
    <div className={`${panel} flex flex-col px-4 pt-3 pb-4 min-h-[230px]`}>
      <div className="flex items-center justify-between">
        <span className="ui-label">Ranura {slot}</span>
        {info && <span className="text-[11px] font-bold text-slate-400">{date ? `Guardada ${date}` : 'Guardada'}</span>}
      </div>
      {info ? (
        <>
          <div className="mt-1 text-xl font-bold">Partida {slot}</div>
          <div className="mt-2 flex items-center gap-2 text-2xl font-bold tabular-nums">
            <Coin className="size-5 text-amber-300" /> {fmt(info.coins)}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
            <span className="text-slate-400">Satélite</span><span className="text-right font-bold">{info.moonName.replace('Luna ', '')}</span>
            <span className="text-slate-400">Sectores</span><span className="text-right font-bold tabular-nums">{info.done}/{info.zones}</span>
            <span className="text-slate-400">Robots</span><span className="text-right font-bold">{info.robots}/4</span>
            <span className="text-slate-400">Nave</span><span className="text-right font-bold">{info.superShip ? 'Montada ✓' : `${info.parts}/${info.totalParts} piezas`}</span>
          </div>
          <div className="mt-auto pt-3 flex gap-2">
            <button onClick={onPlay} className={`${btn} flex-1 py-2 text-sm bg-[var(--color-hazard)] text-slate-950 hover:brightness-110`}>Continuar</button>
            {confirm ? (
              <button onClick={onDelete} onMouseLeave={() => setConfirm(false)} className={`${btn} px-3 py-2 text-xs bg-red-600 hover:bg-red-500 text-white`}>¿Seguro?</button>
            ) : (
              <button onClick={() => setConfirm(true)} className={`${btn} px-3 py-2 text-xs bg-slate-700 hover:bg-slate-600 text-slate-200`}>Borrar</button>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="mt-1 text-xl font-bold text-slate-500">Vacía</div>
          <div className="mt-3 flex-1 grid place-items-center border border-dashed border-slate-700 text-[13px] text-slate-500">
            Sin datos de operario
          </div>
          <button onClick={onPlay} className={`${btn} mt-3 py-2 text-sm bg-emerald-500 hover:bg-emerald-400 text-slate-950`}>Nueva partida</button>
        </>
      )}
    </div>
  )
}

// ---------------------------------------------------------------- ajustes (sin efecto todavía)
function Toggle({ on, onChange }) {
  return (
    <button onClick={() => onChange(!on)} className={`relative h-6 w-12 border ${on ? 'bg-emerald-500/30 border-emerald-400' : 'bg-slate-800 border-slate-600'}`}>
      <span className={`absolute top-0.5 size-4.5 transition-all ${on ? 'left-[26px] bg-emerald-400' : 'left-0.5 bg-slate-400'}`} />
    </button>
  )
}
function Segmented({ value, options, onChange }) {
  return (
    <div className="flex border border-slate-600">
      {options.map((o) => (
        <button key={o} onClick={() => onChange(o)} className={`px-3 py-1 text-xs font-bold ${value === o ? 'bg-[var(--color-hazard)] text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
          {o}
        </button>
      ))}
    </div>
  )
}
const Row = ({ label, children }) => (
  <div className="flex items-center justify-between gap-4 py-2 border-b border-white/5">
    <span className="text-sm font-bold text-slate-200">{label}</span>
    {children}
  </div>
)
const Slider = ({ value, onChange }) => (
  <span className="flex items-center gap-2">
    <input type="range" min="0" max="100" value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-40 accent-orange-500" />
    <span className="w-8 text-right text-xs font-bold tabular-nums text-slate-400">{value}</span>
  </span>
)
// Unirse a la partida online de otro con su código de sala
// (con qué partida tuya entras: tu dinero y tus mejoras van contigo, y lo que ganes se guarda en ella)
function JoinDialog({ onJoin, onClose }) {
  const [code, setCode] = useState('')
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
          <h2 className="text-2xl font-bold tracking-wide">UNIRSE A PARTIDA</h2>
          <p className="text-sm text-slate-300">Pide el código a tu amigo: lo ve en su menú de pausa (Esc → Jugar online → Crear sala).</p>
          <input
            autoFocus
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            maxLength={8}
            placeholder="CÓDIGO"
            className="bg-slate-900 border border-slate-600 px-4 py-3 text-center text-3xl font-bold tracking-[0.4em] text-white placeholder:text-slate-600 focus:outline-none focus:border-amber-400"
          />
          <span className="ui-label">Entrar con</span>
          <div className="flex flex-col gap-1.5">
            {saved.map((s) => {
              const info = slotInfo(s)
              return (
                <button type="button" key={s} onClick={() => setSlot(s)} className={`flex items-center justify-between border px-3 py-2 text-left text-sm font-bold ${slot === s ? 'border-sky-400 bg-sky-500/20' : 'border-slate-600 bg-slate-800/60 hover:bg-slate-700'}`}>
                  <span>Partida {s}</span>
                  <span className="flex items-center gap-1 text-amber-300"><Coin className="size-4" /> {fmt(info.coins)}</span>
                </button>
              )
            })}
            {empty.map((s) => (
              <button type="button" key={s} onClick={() => setSlot(s)} className={`border px-3 py-2 text-left text-sm font-bold ${slot === s ? 'border-sky-400 bg-sky-500/20' : 'border-slate-600 bg-slate-800/60 hover:bg-slate-700'}`}>
                Ranura {s} vacía <span className="font-normal text-slate-400">(empiezas de cero y se guarda aquí)</span>
              </button>
            ))}
            <button type="button" onClick={() => setSlot(null)} className={`border px-3 py-2 text-left text-sm font-bold ${slot === null ? 'border-sky-400 bg-sky-500/20' : 'border-slate-600 bg-slate-800/60 hover:bg-slate-700'}`}>
              Sin partida <span className="font-normal text-slate-400">(empiezas de cero y no se guarda)</span>
            </button>
          </div>
          <div className="flex gap-3">
            <button type="button" onClick={onClose} className={`${btn} flex-1 py-2.5 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>Cancelar</button>
            <button type="submit" disabled={!ok} className={`${btn} flex-1 py-2.5 text-sm bg-sky-500 hover:bg-sky-400 text-slate-950 disabled:opacity-40`}>Unirse</button>
          </div>
        </form>
      </div>
    </div>
  )
}

function Settings({ onClose }) {
  const [v, setV] = useState({ music: 70, sfx: 80, shake: true, fps: false, full: false, quality: 'Alta', lang: 'Español', diff: 'Normal' })
  const set = (k) => (x) => setV((o) => ({ ...o, [k]: x }))
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm" onMouseDown={onClose}>
      <div className={`${panel} w-[min(520px,94%)]`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <div className="px-6 pt-4 pb-5">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold tracking-wide">AJUSTES</h2>
            <span className="text-[10px] font-bold tracking-widest text-amber-400/80 border border-amber-400/40 px-2 py-0.5">EN DESARROLLO</span>
          </div>
          <div className="mt-3">
            <span className="ui-label">Sonido</span>
            <Row label="Música"><Slider value={v.music} onChange={set('music')} /></Row>
            <Row label="Efectos"><Slider value={v.sfx} onChange={set('sfx')} /></Row>
            <span className="ui-label mt-4 block">Imagen</span>
            <Row label="Calidad gráfica"><Segmented value={v.quality} options={['Baja', 'Media', 'Alta']} onChange={set('quality')} /></Row>
            <Row label="Pantalla completa"><Toggle on={v.full} onChange={set('full')} /></Row>
            <Row label="Temblor de pantalla"><Toggle on={v.shake} onChange={set('shake')} /></Row>
            <Row label="Mostrar FPS"><Toggle on={v.fps} onChange={set('fps')} /></Row>
            <span className="ui-label mt-4 block">Juego</span>
            <Row label="Dificultad"><Segmented value={v.diff} options={['Fácil', 'Normal', 'Difícil']} onChange={set('diff')} /></Row>
            <Row label="Idioma">
              <select value={v.lang} onChange={(e) => set('lang')(e.target.value)} className="bg-slate-800 border border-slate-600 px-2 py-1 text-xs font-bold text-white">
                {['Español', 'English', 'Català', 'Português'].map((l) => <option key={l}>{l}</option>)}
              </select>
            </Row>
          </div>
          <div className="mt-5 flex justify-end">
            <button onClick={onClose} className={`${btn} px-6 py-2 text-sm bg-[var(--color-hazard)] text-slate-950 hover:brightness-110`}>Aceptar</button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- menú de inicio
export default function StartMenu({ onPlay, onJoin, notice }) {
  const [, force] = useState(0)
  const [settings, setSettings] = useState(false)
  const [join, setJoin] = useState(false)
  const [patches, setPatches] = useState(false)
  const infos = SLOTS.map(slotInfo)
  return (
    <div className="relative h-full overflow-hidden bg-black font-game text-white select-none">
      <Backdrop />
      <div className="relative z-10 mx-auto flex h-full w-[min(1080px,94%)] flex-col justify-center gap-7 py-8">
        {/* título */}
        <div>
          <div className="ui-hazard h-2.5 w-44" />
          <h1 className="mt-3 text-[clamp(44px,7vw,88px)] font-bold leading-[0.9] tracking-tight">
            BARRENDERO
            <br />
            <span className="text-[var(--color-hazard)]">LUNAR</span>
          </h1>
          <p className="mt-3 max-w-md text-sm font-semibold text-slate-300">
            Flota de Limpieza Estelar · Estación B-07. Tu nave se estrelló. La Luna está llena de polvo. Hay trabajo que hacer.
          </p>
        </div>
        {/* partidas */}
        <div>
          <span className="ui-label">Selecciona una partida</span>
          <div className="mt-2 grid gap-4 md:grid-cols-3">
            {SLOTS.map((slot, i) => (
              <SlotCard
                key={slot}
                slot={slot}
                info={infos[i]}
                onPlay={() => onPlay(slot)}
                onDelete={() => { deleteSlot(slot); force((n) => n + 1) }}
              />
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={() => setJoin(true)} className={`${btn} px-5 py-2.5 text-sm bg-sky-500 hover:bg-sky-400 text-slate-950`}>Unirse a partida online</button>
          <button onClick={() => setSettings(true)} className={`${btn} px-5 py-2.5 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>⚙ Ajustes</button>
          <button onClick={() => setPatches(true)} className={`${btn} px-5 py-2.5 text-sm bg-slate-700 hover:bg-slate-600 text-white`}>Últimas actualizaciones</button>
          <span className="hide-touch flex items-center gap-1.5 bg-slate-950/85 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-300">
            En partida: <Key k="Esc" /> pausa · <Key k="L" /> logros · <Key k="E" /> entrar en cuevas
          </span>
          <span className="ml-auto bg-slate-950/85 border border-slate-700 px-3 py-1.5 text-[11px] font-bold tracking-widest text-slate-400">{VERSION} · BUILD LUNAR</span>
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
