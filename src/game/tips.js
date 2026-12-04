// Consejos que salen una sola vez, justo cuando pasa algo por primera vez (no antes).
// test(s, e): ¿está pasando ahora? Se mira en orden y sale el primero que toque.
// Los que ya han salido se guardan en s.tips y no se repiten.
import { diaryUnread } from './diary'

const nearEnemy = (e, d) => {
  if (!e.enemies?.length) return false
  const sp = e.space()
  return e.enemies.some((en) => Math.hypot(en.x - sp.px, en.y - sp.py) < d)
}

export const TIPS = [
  {
    id: 'boss', title: '¡Un jefe!',
    text: 'Esquiva sus disparos y las zonas rojas del suelo. Cuando caiga soltará una pieza de tu nave: ve a por ella.',
    test: (s, e) => !!e.boss,
  },
  {
    id: 'enemy', title: 'Aliens',
    text: 'Apunta con el ratón y haz clic para disparar, o pulsa Espacio y apunta solo. Si aún no tienes arma, cómprala en la Armería de la base.',
    test: (s, e) => nearEnemy(e, 480),
  },
  {
    id: 'full', title: 'Bidón lleno',
    text: 'Ya no te cabe más polvo. Vuelve a la base y descárgalo en la Tolva para cobrarlo.',
    test: (s, e) => s.scene === 'moon' && s.bucket >= e.capacity() - 0.01,
  },
  {
    id: 'cave', title: 'Has encontrado una cueva',
    text: 'Dentro está oscuro: necesitas una nave con luz para entrar. Al fondo de cada cueva espera un jefe con una pieza de tu nave.',
    test: (s) => s.scene === 'moon' && (s.caves?.length ?? 0) > 0,
  },
  {
    id: 'lost', title: 'Un astronauta perdido',
    text: 'Sale en el mapa con una flecha amarilla. Háblale para que te siga y llévalo a la base: se quedará en tu tripulación.',
    test: (s) => !!s.lost && s.scene === 'moon',
  },
  {
    id: 'station', title: 'Estación abandonada',
    text: 'Los robots se han averiado y atacan. Lee los terminales para saber qué pasó.',
    test: (s) => s.scene === 'cave' && s.cave === 'station',
  },
  {
    id: 'diary', title: 'Nueva entrada en tu diario',
    text: 'Cada vez que descubras algo nuevo se apunta en tu diario. Léelo en la mesa del Dormitorio, en la base.',
    test: (s) => diaryUnread(s).length > 0,
  },
]
