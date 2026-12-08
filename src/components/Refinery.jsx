import { useState } from 'react'
import { fmt } from '../game/config'
import { MACHINES, heatMult, offlineMax, offlineRate, refineKg, refineLv, refineRate } from '../game/structures'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'
import { L, tr } from '../i18n'

const lvOf = (snap, id) => snap.lv?.[id] || 0

// Lo que hace cada máquina ahora y en el siguiente nivel (texto corto)
function effect(k, snap, l) {
  const price = snap.price ?? 0
  if (k === 0) return `${fmt(refineKg(l) * heatMult(lvOf(snap, 'refineHeat')) * price)}/s`
  if (k === 1) return `×${heatMult(l).toFixed(1)}`
  const fake = { lv: { ...snap.lv, refineStore: l } }
  return `${Math.round(offlineRate(fake) * 100)} % · ${offlineMax(fake) / 3600} h`
}

// Refinería: 3 máquinas, cada una se usa con E en la sala (machine = la que tenías delante).
// Ingresos pasivos: lo refinado se paga a tu precio del polvo, también mientras estás fuera de la base,
// y (con el Compresor) a buen ritmo mientras no juegas.
export default function Refinery({ snap, machine = 0, onBuy, onClose }) {
  const [sel, setSel] = useState(machine)
  const M = MACHINES[sel]
  const l = lvOf(snap, M.id)
  const c = M.cost(l)
  const top = l >= M.max
  const needs = sel > 0 && refineLv(snap) < 1
  const can = !top && !needs && snap.coins >= c
  const income = refineRate(snap) * (snap.price ?? 0)
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(720px,95%)] flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div>
            <h2 className="text-2xl font-bold">{tr('Refinería')}</h2>
            <p className="text-sm text-slate-400">
              {L('Ingresos', 'Income', 'Einnahmen')}: <b className="text-amber-300">{fmt(income)}/s</b> · {L(`sin jugar al ${Math.round(offlineRate(snap) * 100)} % durante ${offlineMax(snap) / 3600} h`, `while away at ${Math.round(offlineRate(snap) * 100)}% for ${offlineMax(snap) / 3600} h`, `offline mit ${Math.round(offlineRate(snap) * 100)} % für ${offlineMax(snap) / 3600} h`)}
            </p>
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
        <div className="grid grid-cols-3 gap-3 p-5 pb-3">
          {MACHINES.map((q, k) => {
            const ql = lvOf(snap, q.id)
            const on = k === sel
            return (
              <button
                key={q.id}
                onClick={() => setSel(k)}
                className={`cursor-pointer rounded p-3 text-left ring-2 transition ${on ? 'bg-white/10' : 'bg-white/5 hover:bg-white/10'}`}
                style={{ '--tw-ring-color': on ? q.color : 'rgba(255,255,255,0.1)' }}
              >
                <div className="ui-label" style={{ color: q.color }}>{L('Máquina', 'Machine', 'Maschine')} {k + 1}</div>
                <div className="text-lg font-bold leading-tight">{tr(q.name)}</div>
                <div className="mt-1 text-sm text-slate-300">
                  {ql ? <>{L('Nivel', 'Level', 'Stufe')} <b className="text-white">{ql}</b>/{q.max}</> : <span className="text-red-300">{L('Apagada', 'Off', 'Aus')}</span>}
                </div>
                <div className="text-sm font-bold tabular-nums" style={{ color: q.color }}>{effect(k, snap, ql)}</div>
              </button>
            )
          })}
        </div>
        <div className="flex flex-col gap-3 px-6 pb-5">
          <p className="text-sm text-slate-300">
            <b style={{ color: M.color }}>{tr(M.name)}:</b> {tr(M.what)}{' '}
            {!top && !needs && <>{L('Siguiente nivel', 'Next level', 'Nächste Stufe')}: <b className="text-amber-200">{effect(sel, snap, l + 1)}</b>.</>}
            {needs && <span className="text-amber-300">{L('Primero pon en marcha el Triturador.', 'First start the Crusher.', 'Starte zuerst den Zerkleinerer.')}</span>}
          </p>
          <button onClick={() => onBuy(sel)} disabled={!can} className={`${btn} py-3 text-lg ${can ? 'text-slate-950' : 'bg-slate-700 text-slate-300'}`} style={{ background: can ? M.color : undefined }}>
            {top ? L('Nivel máximo', 'Max level', 'Max. Stufe') : <>{l === 0 ? L('Poner en marcha', 'Start up', 'Starten') : L('Ampliar', 'Upgrade', 'Ausbauen')} · <Coin className="size-5" /> {fmt(c)}</>}
          </button>
        </div>
        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> {L('cerrar · en la sala, pulsa', 'close · in the room, press', 'schließen · im Raum drück')} <Key k="E" /> {L('delante de cada máquina', 'in front of each machine', 'vor jeder Maschine')}
        </footer>
      </div>
    </div>
  )
}
