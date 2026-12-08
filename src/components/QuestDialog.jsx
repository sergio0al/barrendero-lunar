import { useEffect, useRef } from 'react'
import { fmt } from '../game/config'
import { CREW, drawMember } from '../game/crew'
import { QUESTS, questDone, questProgress } from '../game/quests'
import { renderFit } from './fitDraw'
import { btn, Key, panel } from './Hud'
import { Coin } from './Icons'
import { L } from '../i18n'

function Portrait({ m }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, 88, 88, (o) => { o.rotate(-Math.PI / 2); o.scale(1.4, 1.4); drawMember(o, m) }, { maxScale: 3 })
  }, [m])
  return <canvas ref={ref} className="rounded bg-slate-950/60 ring-1 ring-white/10" style={{ width: 88, height: 88 }} />
}

// Hablar con un astronauta: te ofrece una misión, te recuerda la que llevas o te paga al cumplirla
export default function QuestDialog({ snap, npc, onAccept, onDecline, onClaim, onAbandon, onClose }) {
  const m = CREW.find((c) => c.name === npc)
  const offer = snap.questOffer?.npc === npc ? snap.questOffer : null
  const quest = snap.quest?.npc === npc ? snap.quest : null
  if (!m || (!offer && !quest)) return null
  const q = offer || quest
  const Q = QUESTS[q.type]
  const done = quest && questDone(snap, quest)

  let say, buttons
  if (offer) {
    say = Q.ask(fmt(q.target))
    buttons = (
      <>
        <button onClick={onDecline} className={`${btn} px-4 py-2 text-sm bg-slate-700 hover:bg-slate-600 text-slate-200`}>{L('Ahora no', 'Not now', 'Jetzt nicht')}</button>
        <button onClick={onAccept} className={`${btn} px-5 py-2 bg-amber-400 hover:bg-amber-300 text-slate-950`}>{L('Aceptar misión', 'Accept job', 'Auftrag annehmen')}</button>
      </>
    )
  } else if (done) {
    say = L('¡Lo has conseguido! Muchas gracias, operario. Aquí tienes lo prometido.', 'You did it! Thank you so much, operator. Here is what I promised.', 'Geschafft! Vielen Dank, Bediener. Hier ist das Versprochene.')
    buttons = <button onClick={onClaim} className={`${btn} px-5 py-2 bg-emerald-500 hover:bg-emerald-400 text-white`}>{L('Cobrar', 'Collect', 'Kassieren')} <Coin className="size-4" /> {fmt(q.reward)}</button>
  } else {
    say = L(`¿Qué tal va lo mío? Llevas ${fmt(questProgress(snap, quest))} de ${fmt(q.target)} ${Q.unit}.`,
      `How is my job going? You have ${fmt(questProgress(snap, quest))} of ${fmt(q.target)} ${Q.unit}.`,
      `Wie läuft mein Auftrag? Du hast ${fmt(questProgress(snap, quest))} von ${fmt(q.target)} ${Q.unit}.`)
    buttons = (
      <>
        <button onClick={onAbandon} className={`${btn} px-4 py-2 text-sm bg-slate-700 hover:bg-red-700 text-slate-200`}>{L('Abandonar misión', 'Abandon job', 'Auftrag abbrechen')}</button>
        <button onClick={onClose} className={`${btn} px-5 py-2 bg-sky-600 hover:bg-sky-500 text-white`}>{L('Sigo en ello', 'Still on it', 'Bin dran')}</button>
      </>
    )
  }

  return (
    <div className="absolute inset-0 z-20 grid place-items-end justify-items-center pb-10 bg-slate-950/40 font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(620px,94%)] px-5 py-4`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex gap-4">
          <Portrait m={m} />
          <div className="flex-1 min-w-0">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-xl font-bold">{m.name}</span>
              <span className="ui-label text-amber-400/90">{offer ? L('Encargo', 'Job', 'Auftrag') : done ? L('Misión cumplida', 'Job done', 'Auftrag erledigt') : L('Misión en curso', 'Job in progress', 'Auftrag läuft')}</span>
            </div>
            <p className="mt-1.5 text-[15px] leading-snug text-slate-200">«{say}»</p>
            <div className="mt-2.5 flex flex-wrap items-center gap-2 text-sm">
              <span className="rounded-[2px] bg-slate-950/70 px-2 py-1 font-semibold">{Q.short(fmt(q.target))}</span>
              <span className="flex items-center gap-1 rounded-[2px] bg-amber-400/15 px-2 py-1 font-bold text-amber-300">
                {L('Recompensa', 'Reward', 'Belohnung')} <Coin className="size-4" /> {fmt(q.reward)}
              </span>
            </div>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="flex items-center gap-1.5 text-xs text-slate-500"><Key k="Esc" /> {L('cerrar', 'close', 'schließen')}</span>

          <div className="flex gap-2">{buttons}</div>
        </div>
      </div>
    </div>
  )
}
