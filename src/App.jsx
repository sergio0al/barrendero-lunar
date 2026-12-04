import { useState } from 'react'
import Game from './Game'
import StartMenu from './components/StartMenu'
import { migrateOldSave } from './saves'

migrateOldSave() // la partida de antes de las ranuras pasa a la ranura 1

// Menú de inicio → partida en la ranura elegida → (pausa) → vuelta al menú
export default function App() {
  const [slot, setSlot] = useState(null)
  const [size, setSize] = useState('small') // tamaño del mapa si la partida es nueva
  if (slot === null) return <StartMenu onPlay={(s, z) => { setSize(z ?? 'small'); setSlot(s) }} />
  return <Game key={slot} slot={slot} size={size} onExit={() => setSlot(null)} />
}
