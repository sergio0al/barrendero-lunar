import { useEffect, useState } from 'react'
import { btn, panel } from './Hud'
import { onSettings, setSetting, settings } from '../settings'
import { toggleFullscreen } from '../ui'
import { sfx } from '../game/audio'

function Toggle({ on, onChange }) {
  return (
    <button onClick={() => onChange(!on)} className={`relative h-6 w-12 border ${on ? 'bg-emerald-500/30 border-emerald-400' : 'bg-slate-800 border-slate-600'}`}>
      <span className={`absolute top-0.5 size-4.5 transition-all ${on ? 'left-[26px] bg-emerald-400' : 'left-0.5 bg-slate-400'}`} />
    </button>
  )
}
const Row = ({ label, children }) => (
  <div className="flex items-center justify-between gap-4 py-2 border-b border-white/5">
    <span className="text-sm font-bold text-slate-200">{label}</span>
    {children}
  </div>
)
const Slider = ({ value, onChange, onRelease }) => (
  <span className="flex items-center gap-2">
    <input type="range" min="0" max="100" value={value} onChange={(e) => onChange(Number(e.target.value))} onPointerUp={onRelease} className="w-40 accent-orange-500" />
    <span className="w-8 text-right text-xs font-bold tabular-nums text-slate-400">{value}</span>
  </span>
)

// Ajustes: se aplican al momento y se guardan en este navegador (desde el menú de inicio y desde la pausa)
export default function Settings({ onClose }) {
  const [v, setV] = useState(settings())
  const [full, setFull] = useState(!!document.fullscreenElement)
  useEffect(() => onSettings(setV), [])
  useEffect(() => {
    const f = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  const set = (k) => (x) => setSetting(k, x)
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(520px,94%)]`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <div className="px-6 pt-4 pb-5">
          <h2 className="text-2xl font-bold tracking-wide">AJUSTES</h2>
          <div className="mt-3">
            <span className="ui-label">Sonido</span>
            <Row label="Música"><Slider value={v.music} onChange={set('music')} /></Row>
            <Row label="Efectos"><Slider value={v.sfx} onChange={set('sfx')} onRelease={() => sfx('coin')} /></Row>
            <span className="ui-label mt-4 block">Imagen</span>
            {document.fullscreenEnabled && <Row label="Pantalla completa"><Toggle on={full} onChange={toggleFullscreen} /></Row>}
            <Row label="Temblor de pantalla"><Toggle on={v.shake} onChange={set('shake')} /></Row>
            <Row label="Mostrar FPS"><Toggle on={v.fps} onChange={set('fps')} /></Row>
          </div>
          <div className="mt-5 flex justify-end">
            <button onClick={onClose} className={`${btn} px-6 py-2 text-sm bg-[var(--color-hazard)] text-slate-950 hover:brightness-110`}>Aceptar</button>
          </div>
        </div>
      </div>
    </div>
  )
}
