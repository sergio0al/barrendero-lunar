import { useState } from 'react'
import Game from './Game'
import StartMenu from './components/StartMenu'
import { migrateOldSave } from './saves'
import { useTouch, useUiScale } from './ui'

migrateOldSave() // la partida de antes de las ranuras pasa a la ranura 1

// Menú de inicio → partida en la ranura elegida → (pausa) → vuelta al menú
export default function App() {
  const [slot, setSlot] = useState(null)
  const k = useUiScale() // el menú también se encoge en pantallas pequeñas
  useTouch() // marca la página como táctil (is-touch) si se juega con el dedo
  if (slot === null)
    return (
      <div className="h-full" style={{ zoom: k }}>
        <StartMenu onPlay={setSlot} />
      </div>
    )
  return <Game key={slot} slot={slot} onExit={() => setSlot(null)} />
}
