import { useEffect, useRef } from 'react'
import { fmt } from '../game/config'
import { WEAPONS, drawWeapon } from '../game/aliens'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'

function WeaponPreview({ id }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, 150, 92, (o) => drawWeapon(o, id, 0, 0, 0, 6), { maxScale: 1 }) // se dibuja grande y se encaja: queda nítida
  }, [id])
  return <canvas ref={ref} style={{ width: 150, height: 92 }} />
}

// Barras de 4 trozos: cuántos se llenan según el valor y los umbrales
const level = (v, steps) => 1 + steps.filter((s) => v > s).length
function Bars({ n, color }) {
  return (
    <span className="flex gap-0.5">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className="h-2.5 w-2" style={{ background: i < n ? color : 'rgba(148,163,184,0.18)' }} />
      ))}
    </span>
  )
}

// Iconos pequeños de las estadísticas
const icon = {
  dmg: <svg viewBox="0 0 16 16" className="size-3.5"><circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8 1v4M8 11v4M1 8h4M11 8h4" stroke="currentColor" strokeWidth="1.6" /></svg>,
  speed: <svg viewBox="0 0 16 16" className="size-3.5"><path d="M2 8h9M8 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>,
  rate: <svg viewBox="0 0 16 16" className="size-3.5"><circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="1.6" /><path d="M8 4.5V8l2.5 1.5" fill="none" stroke="currentColor" strokeWidth="1.6" /></svg>,
  shots: <svg viewBox="0 0 16 16" className="size-3.5"><rect x="3" y="3" width="3" height="10" rx="1.5" fill="currentColor" /><rect x="10" y="3" width="3" height="10" rx="1.5" fill="currentColor" /></svg>,
}

function Stat({ ic, label, children }) {
  return (
    <div className="flex items-center gap-2 text-[13px]">
      <span className="text-slate-400">{ic}</span>
      <span className="w-[68px] text-slate-300">{label}</span>
      {children}
    </div>
  )
}

function Card({ w, i, owned, coins, onBuy }) {
  const isNext = i === owned + 1
  const can = isNext && coins >= w.cost
  const legendary = w.rarity === 'Legendaria'
  return (
    <div
      className={`flex flex-col rounded-[6px] border-2 bg-slate-950/70 ${i > owned + 1 ? 'opacity-55' : ''}`}
      style={{ borderColor: w.tint, boxShadow: i === owned ? `0 0 18px ${w.tint}55, inset 0 0 22px ${w.tint}22` : `inset 0 0 18px ${w.tint}14` }}
    >
      <div className="flex items-baseline justify-between gap-2 border-b border-white/10 px-3 pt-2.5 pb-1.5">
        <span className="font-bold leading-tight">{w.name}</span>
        <span className="text-[13px] font-bold" style={{ color: w.tint }}>{legendary ? '✦ ' : ''}{w.rarity}</span>
      </div>
      <div className="flex items-center gap-2 px-2 pt-2">
        <div className="grid place-items-center rounded-full" style={{ background: 'radial-gradient(circle, rgba(51,65,85,0.6) 0 55%, transparent 70%)' }}>
          <WeaponPreview id={w.id} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Stat ic={icon.dmg} label="Daño"><Bars n={level(w.dmg * w.shots, [1.2, 2, 6])} color={w.tint} /></Stat>
          <Stat ic={icon.speed} label="Disparo"><Bars n={level(w.speed, [740, 840, 960])} color={w.tint} /></Stat>
          <Stat ic={icon.rate} label="Cadencia"><Bars n={level(w.rate, [1.2, 1.5, 1.75])} color={w.tint} /></Stat>
          <Stat ic={icon.shots} label="Balas"><span className="font-bold tabular-nums">{w.shots}</span></Stat>
          {w.pierce && <span className="text-[11px] font-bold" style={{ color: w.tint }}>Atraviesa enemigos</span>}
        </div>
      </div>
      <p className="px-3 pt-1.5 text-xs text-slate-400">{w.line}</p>
      <div className="mt-auto flex justify-end px-3 pt-2 pb-3">
        {i === owned && <span className="rounded-[2px] px-2 py-0.5 text-xs font-bold text-slate-950" style={{ background: w.tint }}>Equipada</span>}
        {i < owned && <span className="rounded-[2px] bg-slate-700 px-2 py-0.5 text-xs font-bold">Tuya</span>}
        {i > owned && (
          <button
            onClick={onBuy}
            disabled={!can}
            className={`${btn} px-3 py-1 text-sm ${can ? 'bg-emerald-500 hover:bg-emerald-400 text-white' : 'bg-slate-700 text-slate-300'}`}
          >
            <Coin className="size-4" /> {fmt(w.cost)}
          </button>
        )}
      </div>
    </div>
  )
}

// Pestaña con el título de cada grupo
function Section({ title, accent, color, star }) {
  return (
    <div className="flex items-center gap-2 text-lg font-bold">
      <span style={{ color }}>{star ? '★' : '▲'}</span>
      <span>{title} <span style={{ color }}>{accent}</span></span>
    </div>
  )
}

// Armería: ranura de arma. Siempre llevas la mejor que tengas.
export default function Armory({ snap, onBuy, onClose }) {
  const owned = snap.lv.gun || 0
  const guns = WEAPONS.slice(1)
  const card = (w) => <Card key={w.id} w={w} i={WEAPONS.indexOf(w)} owned={owned} coins={snap.coins} onBuy={onBuy} />
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(1000px,95vw)] max-h-[92vh] flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">Armería</h2>
            <p className="text-sm text-slate-400">Para defenderte de los aliens. Dispara con el ratón (apunta y haz clic) o con la barra espaciadora (apunta sola al más cercano).</p>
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
        <div className="flex flex-col gap-3 p-5 overflow-y-auto">
          <Section title="Pistolas básicas /" accent="Malas" color="#f87171" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{guns.slice(0, 3).map(card)}</div>
          <Section title="Pistolas" accent="Buenas" color="#38bdf8" star />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{guns.slice(3).map(card)}</div>
        </div>
        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> cerrar · Se compran en orden; llevas siempre la mejor.
        </footer>
      </div>
    </div>
  )
}
