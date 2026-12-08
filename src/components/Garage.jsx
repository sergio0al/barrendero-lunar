import { useEffect, useRef, useState } from 'react'
import { fmt, moonOk } from '../game/config'
import { ROBOTS, drawRobot, meters, robotCost, speed } from '../game/robots'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { Close, Coin } from './Icons'
import { L, tr } from '../i18n'

function RobotPreview({ model, size = 120 }) {
  const ref = useRef(null)
  useEffect(() => {
    const m = ROBOTS[model]
    renderFit(ref.current, size, size, (o) => drawRobot(o, m.id, 0, 0, m.r, -Math.PI / 2 - 0.5, 0.4), { maxScale: 2.5 })
  }, [model, size])
  return <canvas ref={ref} style={{ width: size, height: size }} />
}

const grid = {
  backgroundImage:
    'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)',
  backgroundSize: '22px 22px',
}

function Chip({ children }) {
  return <span className="rounded-[2px] bg-slate-950/70 px-3 py-1 text-sm font-semibold whitespace-nowrap">{children}</span>
}

function Stats({ m }) {
  return (
    <div className="flex flex-wrap justify-center gap-2">
      <Chip>{L('Depósito', 'Tank', 'Tank')} {fmt(m.tank)} kg</Chip>
      <Chip>{L('Ancho', 'Width', 'Breite')} {meters(m.r)}</Chip>
      <Chip>{L('Velocidad', 'Speed', 'Tempo')} {speed(m.v)}</Chip>
    </div>
  )
}

function Bay({ i, snap, onPay }) {
  const bay = snap.bays[i]
  const next = bay.model + 1
  const later = next < ROBOTS.length && !moonOk(ROBOTS[next], snap.moon) // el siguiente es de una luna que aún no has visto: no se enseña
  const maxed = next >= ROBOTS.length || later
  const price = maxed ? 0 : robotCost(i, next)
  const left = price - bay.paid
  const pay = Math.min(Math.floor(snap.coins), left)

  return (
    <div className="flex flex-col gap-4">
      <p className="text-slate-300 font-medium">
        {L('Mejora esta bahía al siguiente robot. Puedes pagarlo poco a poco: lo que aportes se queda guardado.', 'Upgrade this bay to the next robot. You can pay bit by bit: what you put in is saved.', 'Rüste diese Bucht auf den nächsten Roboter auf. Du kannst nach und nach zahlen: Eingezahltes bleibt gespeichert.')}
      </p>

      <div className="grid grid-cols-[1fr_auto_1fr] items-stretch gap-3">
        {/* Ahora */}
        <div className="rounded ring-1 ring-white/10 bg-slate-800/60 p-4 flex flex-col items-center gap-2" style={grid}>
          <span className="text-sm font-bold tracking-wider text-slate-400">{L('AHORA', 'NOW', 'JETZT')}</span>
          {bay.model < 0 ? (
            <>
              <div className="size-[120px] grid place-items-center">
                <div className="size-20 rounded-md border-4 border-slate-600" />
              </div>
              <span className="text-xl font-bold text-slate-400">{L('Vacía', 'Empty', 'Leer')}</span>
            </>
          ) : (
            <>
              <RobotPreview model={bay.model} />
              <span className="text-xl font-bold text-center">{tr(ROBOTS[bay.model].name)}</span>
              <Stats m={ROBOTS[bay.model]} />
            </>
          )}
        </div>

        <div className="grid place-items-center text-3xl text-amber-400">▶</div>

        {/* Siguiente */}
        <div className="rounded ring-2 ring-amber-400/70 bg-slate-800/60 p-4 flex flex-col items-center gap-2" style={grid}>
          <span className="text-sm font-bold tracking-wider text-slate-400">{L('SIGUIENTE', 'NEXT', 'NÄCHSTER')}</span>
          {maxed ? (
            <>
              <div className="size-[120px] grid place-items-center text-6xl text-amber-400">★</div>
              <span className="text-xl font-bold">{later ? L('Por ahora, el mejor', 'The best for now', 'Vorerst der beste') : L('Modelo máximo', 'Top model', 'Höchstes Modell')}</span>
            </>
          ) : (
            <>
              <RobotPreview model={next} />
              <span className="text-xl font-bold text-center">{tr(ROBOTS[next].name)}</span>
              {ROBOTS[next].perk && <span className="text-center text-xs leading-tight text-cyan-200">{tr(ROBOTS[next].perk)}</span>}
              <span className="flex items-center gap-1 text-2xl font-bold text-emerald-400">
                <Coin className="size-6" /> {fmt(price)}
              </span>
              <Stats m={ROBOTS[next]} />
            </>
          )}
        </div>
      </div>

      {!maxed && !moonOk(ROBOTS[next], snap.moon) && (
        <div className="rounded bg-indigo-500/20 px-4 py-3 text-center text-sm font-bold text-indigo-200">
          {L('De momento no hay modelos mejores… quizá con materiales de otras lunas.', 'No better models yet… maybe with materials from other moons.', 'Noch keine besseren Modelle… vielleicht mit Material anderer Monde.')}
        </div>
      )}
      {!maxed && moonOk(ROBOTS[next], snap.moon) && (
        <>
          <div className="relative h-8 rounded-[2px] bg-slate-950/70 overflow-hidden">
            <div className="h-full bg-emerald-500/70 transition-[width]" style={{ width: `${(bay.paid / price) * 100}%` }} />
            <span className="absolute inset-0 grid place-items-center text-sm font-bold">
              {fmt(bay.paid)} / {fmt(price)}
            </span>
          </div>
          <div className="flex justify-end">
            <button
              onClick={() => onPay(i)}
              disabled={pay <= 0}
              className={`${btn} px-6 py-2.5 text-lg bg-emerald-500 hover:bg-emerald-400 text-white shadow-lg shadow-emerald-900/30`}
            >
              {pay >= left ? (
                <>{L('Comprar por', 'Buy for', 'Kaufen für')} <Coin className="size-5" /> {fmt(left)}</>
              ) : (
                <>{L('Aportar', 'Put in', 'Einzahlen')} <Coin className="size-5" /> {fmt(pay)}</>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

function Fleet({ snap, onPick }) {
  return (
    <div className="flex flex-col gap-2">
      {snap.bays.map((b, i) => {
        const m = b.model >= 0 ? ROBOTS[b.model] : null
        const full = m && b.load >= m.tank
        return (
          <button
            key={i}
            onClick={() => onPick(i)}
            className="cursor-pointer flex items-center gap-4 rounded bg-white/5 ring-1 ring-white/10 hover:bg-white/10 p-3 text-left"
          >
            <span className="w-20 text-sm font-bold text-slate-400">{L('Bahía', 'Bay', 'Bucht')} {i + 1}</span>
            <div className="size-14 grid place-items-center">{m ? <RobotPreview model={b.model} size={56} /> : <div className="size-10 rounded border-[3px] border-slate-600" />}</div>
            <div className="flex-1 min-w-0">
              <div className="font-semibold">{m ? tr(m.name) : L('Vacía', 'Empty', 'Leer')}</div>
              {m && (
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-2 flex-1 rounded-[2px] bg-slate-950/70 overflow-hidden">
                    <div className={`h-full ${full ? 'bg-red-500' : 'bg-emerald-400'}`} style={{ width: `${Math.min(1, b.load / m.tank) * 100}%` }} />
                  </div>
                  <span className="text-xs font-semibold text-slate-400 tabular-nums w-24 text-right">
                    {fmt(b.load)} / {fmt(m.tank)} kg
                  </span>
                </div>
              )}
            </div>
            <span className={`text-sm font-bold text-right ${full ? 'text-red-400' : m ? 'text-emerald-400' : 'text-slate-500'}`}>
              {!m ? L('Sin robot', 'No robot', 'Kein Roboter') : full ? L(`Volviendo a la base… ${Math.ceil(b.wait ?? 6)} s`, `Returning to base… ${Math.ceil(b.wait ?? 6)} s`, `Zurück zur Basis… ${Math.ceil(b.wait ?? 6)} s`) : tr('Barriendo')}
              {m && b.zone != null && (
                <span className="block text-xs text-slate-400">{L('zona', 'zone', 'Zone')} {Math.floor(b.zone / 15) + 1}·{(b.zone % 15) + 1} · {Math.floor((snap.zoneClean[b.zone] ?? 0) * 100)} %</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export default function Garage({ snap, onPay, onClose }) {
  const [tab, setTab] = useState(0) // 0..bahías-1 = bahía, 'fleet' = flota (con la Espora Dorada hay 5)

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/60 backdrop-blur-sm font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(860px,94%)] max-h-[90%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <h2 className="text-2xl font-bold">{L('Garaje de robots', 'Robot garage', 'Robotergarage')}</h2>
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

        <div className="flex gap-2 px-6 pt-4">
          {snap.bays.map((_, i) => (

            <button
              key={i}
              onClick={() => setTab(i)}
              className={`${btn} px-4 py-2 ${tab === i ? 'bg-white text-slate-900' : 'bg-slate-950/50 text-slate-300 hover:bg-slate-800'}`}
            >
              {L('Bahía', 'Bay', 'Bucht')} {i + 1}
              {snap.bays[i].model >= 0 && <span className="size-2 rounded-[2px] bg-emerald-400" />}
            </button>
          ))}
          <button
            onClick={() => setTab('fleet')}
            className={`${btn} px-4 py-2 ${tab === 'fleet' ? 'bg-amber-400 text-slate-900' : 'bg-slate-950/50 text-amber-300 hover:bg-slate-800'}`}
          >
            {L('Flota', 'Fleet', 'Flotte')}
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          {tab === 'fleet' ? <Fleet snap={snap} onPick={setTab} /> : <Bay i={tab} snap={snap} onPay={onPay} />}
        </div>

        <footer className="flex items-center gap-2 px-6 pb-4 text-sm text-slate-400">
          <Key k="Esc" /> {L('cerrar (o muévete) · Los robots limpian solos las mini-zonas abiertas, aunque no estés. Cuando se llenan vuelven a la base a vaciarse (o haz clic en ellos para cobrar ya).', 'close (or move) · Robots clean the open mini-zones on their own, even when you are away. When full they go back to base to unload (or click them to collect now).', 'schließen (oder bewegen) · Roboter putzen die offenen Minizonen allein, auch ohne dich. Wenn sie voll sind, kehren sie zum Abladen zur Basis zurück (oder klick sie an, um sofort zu kassieren).')}
        </footer>
      </div>
    </div>
  )
}
