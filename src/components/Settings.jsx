import { useEffect, useState } from 'react'
import { btn, panel } from './Hud'
import { cleanName, onSettings, setSetting, settings } from '../settings'
import { toggleFullscreen } from '../ui'
import { sfx } from '../game/audio'
import { L, LANGS, useLang } from '../i18n'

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
  const t = useLang()
  return (
    <div className="absolute inset-0 z-40 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(520px,94%)]`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <div className="px-6 pt-4 pb-5">
          <h2 className="text-2xl font-bold tracking-wide">{t('set.title')}</h2>
          <div className="mt-3">
            <span className="ui-label">{t('set.lang')}</span>
            <div className="flex gap-2 py-2 border-b border-white/5">
              {LANGS.map((l) => (
                <button key={l.id} onClick={() => setSetting('lang', l.id)} className={`${btn} flex-1 py-1.5 text-sm border ${v.lang === l.id ? 'bg-emerald-500/30 border-emerald-400 text-white' : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'}`}>{l.name}</button>
              ))}
            </div>
            <span className="ui-label mt-4 block">{L('Tu nombre (cooperativo)', 'Your name (co-op)', 'Dein Name (Koop)')}</span>
            <div className="py-2 border-b border-white/5">
              <input
                value={v.name ?? ''}
                maxLength={12}
                onChange={(e) => setSetting('name', e.target.value.slice(0, 12))}
                onBlur={(e) => setSetting('name', cleanName(e.target.value))}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder={L('Sin nombre: te verán como J2, J3…', 'No name: others see J2, J3…', 'Ohne Namen: J2, J3…')}
                className="w-full bg-slate-900 border border-slate-600 px-3 py-2 text-sm font-bold text-white placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
            </div>
            <span className="ui-label mt-4 block">{t('set.sound')}</span>
            <Row label={t('set.music')}><Slider value={v.music} onChange={set('music')} /></Row>
            <Row label={t('set.sfx')}><Slider value={v.sfx} onChange={set('sfx')} onRelease={() => sfx('coin')} /></Row>
            <span className="ui-label mt-4 block">{t('set.image')}</span>
            {document.fullscreenEnabled && <Row label={t('set.full')}><Toggle on={full} onChange={toggleFullscreen} /></Row>}
            <Row label={t('set.shake')}><Toggle on={v.shake} onChange={set('shake')} /></Row>
            <Row label={t('set.fps')}><Toggle on={v.fps} onChange={set('fps')} /></Row>
          </div>
          <div className="mt-5 flex justify-end">
            <button onClick={onClose} className={`${btn} px-6 py-2 text-sm bg-[var(--color-hazard)] text-slate-950 hover:brightness-110`}>{t('set.ok')}</button>
          </div>
        </div>
      </div>
    </div>
  )
}
