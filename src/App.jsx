import { useState } from 'react'
import Game from './Game'
import StartMenu from './components/StartMenu'
import { migrateOldSave } from './saves'

migrateOldSave() // la partida de antes de las ranuras pasa a la ranura 1

// Menú de inicio → partida en la ranura elegida → (pausa) → vuelta al menú
export default function App() {
  const [slot, setSlot] = useState(null)
  if (slot === null) return <StartMenu onPlay={setSlot} />
  return <Game key={slot} slot={slot} onExit={() => setSlot(null)} />
}
