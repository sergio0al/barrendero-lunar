import { useState } from 'react'
import Game from './Game'
import GuestGame from './GuestGame'
import StartMenu from './components/StartMenu'
import { migrateOldSave } from './saves'
import { useTouch, useUiScale } from './ui'

migrateOldSave() // la partida de antes de las ranuras pasa a la ranura 1

// Menú de inicio → partida en la ranura elegida → (pausa) → vuelta al menú
export default function App() {
  const [slot, setSlot] = useState(null)
  const [guest, setGuest] = useState(null) // código de la sala online a la que te unes
  const [notice, setNotice] = useState(null) // por qué has vuelto al menú (p. ej. se cortó la partida online)
  const k = useUiScale() // el menú también se encoge en pantallas pequeñas
  useTouch() // marca la página como táctil (is-touch) si se juega con el dedo
  if (guest !== null) return <GuestGame code={guest} onExit={(why) => { setGuest(null); setNotice(why || null) }} />
  if (slot === null)
    return (
      <div className="h-full" style={{ zoom: k }}>
        <StartMenu onPlay={(s) => { setNotice(null); setSlot(s) }} onJoin={(c) => { setNotice(null); setGuest(c) }} notice={notice} />
      </div>
    )
  return <Game key={slot} slot={slot} onExit={() => setSlot(null)} />
}
