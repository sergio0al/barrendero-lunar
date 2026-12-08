import { useState } from 'react'
import { fmt } from '../game/config'
import { ACHIEVEMENTS } from '../game/achievements'
import { ENEMIES } from '../game/aliens'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'
import { L, tr } from '../i18n'

const time = (s) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60)
  return h ? `${h} h ${m} min` : `${m} min`
}
const ROW = {
  Trabajo: ['Work', 'Arbeit'], 'Tiempo jugado': ['Time played', 'Spielzeit'], 'Polvo barrido': ['Dust swept', 'Staub gefegt'],
  'Polvo descargado': ['Dust unloaded', 'Staub abgeladen'], 'Mini-zonas terminadas': ['Mini-zones finished', 'Minizonen fertig'],
  Combate: ['Combat', 'Kampf'], 'Enemigos derrotados': ['Enemies defeated', 'Gegner besiegt'], 'Jefes derrotados': ['Bosses defeated', 'Bosse besiegt'],
  'Veces derrotado': ['Times defeated', 'Mal besiegt'], Tesoros: ['Treasures', 'Schätze'], Cristales: ['Crystals', 'Kristalle'],
  'Minerales picados': ['Minerals mined', 'Mineralien abgebaut'], 'Cofres abiertos': ['Chests opened', 'Truhen geöffnet'],
}
const row = (es) => (ROW[es] ? L(es, ROW[es][0], ROW[es][1]) : es)

// Diario de la partida: todo lo que has hecho
function Stats({ snap }) {
  const st = snap.stats ?? {}
  const n = (k) => st[k] || 0
  const groups = [
    ['Trabajo', [
      ['Tiempo jugado', time(n('time'))],
      ['Polvo barrido', `${fmt(snap.total)} kg`],
      ['Polvo descargado', `${fmt(n('sold'))} kg`],
      ['Mini-zonas terminadas', fmt(n('zones'))],
    ]],
    ['Combate', [
      ['Enemigos derrotados', fmt(n('kills'))],
      ...Object.entries(ENEMIES).map(([id, e]) => [`· ${tr(e.name)}`, fmt(n('kill_' + id))]),
      ['Jefes derrotados', fmt((snap.bosses ?? []).length)],
      ['Veces derrotado', fmt(n('deaths'))],
    ]],
    ['Tesoros', [
      ['Cristales', fmt(n('crystals'))],
      ['Minerales picados', fmt(n('minerals'))],
      ['Cofres abiertos', fmt(n('chests'))],
    ]],
  ]
  return (
    <div className="grid sm:grid-cols-3 gap-4 p-5 overflow-y-auto">
      {groups.map(([title, rows]) => (
        <div key={title} className="rounded p-3 bg-white/5 ring-1 ring-white/10">
          <span className="ui-label text-amber-400/90">{row(title)}</span>
          <div className="mt-2 flex flex-col gap-1">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2 text-sm">
                <span className="text-slate-400">{k}</span>
                <span className="font-bold tabular-nums">{v}</span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

const Tab = ({ id, tab, setTab, children }) => (
  <button onClick={() => setTab(id)} className={`${btn} px-3 py-1 text-xs ${tab === id ? 'bg-amber-400 text-slate-950' : 'bg-slate-700 hover:bg-slate-600 text-white'}`}>
    {children}
  </button>
)

// Lista de logros y estadísticas (tecla L)
export default function Achievements({ snap, onClose }) {
  const got = new Set(snap.ach ?? [])
  const [tab, setTab] = useState('ach')
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(860px,94%)] max-h-[88%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">{tab === 'ach' ? L('Logros', 'Achievements', 'Erfolge') : L('Estadísticas', 'Statistics', 'Statistiken')}</h2>
            <p className="text-sm text-slate-400">
              {L(`${got.size} de ${ACHIEVEMENTS.length} logros conseguidos · cada logro da monedas`, `${got.size} of ${ACHIEVEMENTS.length} achievements unlocked · each one gives coins`, `${got.size} von ${ACHIEVEMENTS.length} Erfolgen erreicht · jeder Erfolg bringt Münzen`)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Tab id="ach" tab={tab} setTab={setTab}>{L('Logros', 'Achievements', 'Erfolge')}</Tab>
            <Tab id="stats" tab={tab} setTab={setTab}>{L('Estadísticas', 'Statistics', 'Statistiken')}</Tab>
            <button onClick={onClose} className={`${btn} size-9 bg-white/10 hover:bg-white/20`} aria-label="Cerrar">
              <Close className="size-5" />
            </button>
          </div>
        </header>
        {tab === 'stats' ? (
          <Stats snap={snap} />
        ) : (
          <>
            <div className="px-6 pt-4">
              <div className="h-2.5 rounded-[2px] bg-slate-950/70 overflow-hidden">
                <div className="h-full bg-amber-400" style={{ width: `${(got.size / ACHIEVEMENTS.length) * 100}%` }} />
              </div>
            </div>
            <div className="grid sm:grid-cols-2 gap-2.5 p-5 overflow-y-auto">
              {ACHIEVEMENTS.map((a) => {
                const ok = got.has(a.id)
                return (
                  <div key={a.id} className={`flex items-center gap-3 rounded p-3 ring-1 ${ok ? 'bg-amber-400/10 ring-amber-400/60' : 'bg-white/5 ring-white/10'}`}>
                    <span className={`grid place-items-center size-11 shrink-0 rounded-[2px] text-2xl ${ok ? 'bg-amber-400/20' : 'bg-slate-800 grayscale opacity-50'}`}>{a.icon}</span>
                    <div className="min-w-0 flex-1">
                      <div className={`font-bold ${ok ? 'text-amber-300' : ''}`}>{tr(a.name)}</div>
                      <div className="text-sm text-slate-400">{tr(a.desc)}</div>
                    </div>
                    <span className={`flex items-center gap-1 text-sm font-bold ${ok ? 'text-emerald-400' : 'text-slate-500'}`}>
                      {ok ? '✓' : <><Coin className="size-4" />{fmt(a.reward)}</>}
                    </span>
                  </div>
                )
              })}
            </div>
          </>
        )}
        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="L" /> {L('abrir / cerrar', 'open / close', 'öffnen / schließen')}
        </footer>
      </div>
    </div>
  )
}
