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
    text: 'Cada vez que descubras algo nuevo se apunta en tu diario. Léelo en el tablero del Dormitorio, en la base.',
    test: (s) => diaryUnread(s).length > 0,
  },
]

// ---------------------------------------------------------------- novedades de cada luna
// Al empezar una luna nueva salen, una detrás de otra y abajo a la izquierda (como los consejos), tarjetas
// con todo lo nuevo de esa luna. La primera siempre es la de bienvenida a la luna. Se guardan en s.tips
// (como los consejos) para no repetirse.
import { ENEMIES } from './aliens'
import { BOSSES } from './bosses'
import { ICE_TEXT, isIce } from './ice'
import { moon } from './moons'
import { moonUnlocks } from './unlocks'
import { fmt } from './config'
import { diaryOfMoon } from './diary'

const names = (list) => (list.length > 1 ? list.slice(0, -1).join(', ') + ' y ' + list[list.length - 1] : list[0])
const cache = new Map()

export function moonTips(m) {
  if (!m) return []
  if (cache.has(m)) return cache.get(m)
  const M = moon(m)
  const label = `${M.name} · novedad`
  const list = []
  const add = (k, title, text) => list.push({ id: `moon${m}:${k}`, title, text, label, color: isIce(m) ? '#7dd3fc' : m === 2 ? '#fb923c' : '#c4b5fd' })
  if (isIce(m)) {
    add('intro', '¡Bienvenido a la Luna Glacial!', ICE_TEXT.intro)
    add('slide', 'El hielo resbala', 'Tu nave patina sobre el hielo y tarda en frenar: suelta antes de llegar a donde quieres. Las naves con clavos no resbalan.')
    add('cold', 'Frío y congelación', 'Fuera de la base vas perdiendo calor (la barra azul). Si se vacía te congelas: caliéntate en un géiser humeante, junto a una baliza o dentro de la base. Cada 20 segundos seguidos pasando frío, aprieta más.')
    add('snow', 'Nieve compacta', 'Hay zonas de nieve dura que cuestan mucho más de barrer. Con el equipo de hielo de la base se barren mejor.')
  } else if (m === 2) { // Luna Volcánica
    add('intro', '¡Bienvenido a la Luna Volcánica!', 'Basalto, lava y ceniza: aquí el polvo vale ×' + fmt(M.mult) + '. El calor, los volcanes y los ríos de lava te lo pondrán difícil; en la base hay equipo nuevo para el fuego.')
    add('heat', 'El calor', 'La barra naranja sube en las zonas con el volcán activo, dentro de los tubos de lava y, muy deprisa, si pisas lava. Llena, te quita vida: sal a una zona con el volcán apagado o vuelve a la base. Con la Salamandra el calor del ambiente no te afecta.')
    add('volcano', 'Volcanes y ceniza', 'Cada zona grande tiene un volcán: lanza bombas de lava (mira su sombra en el suelo y apártate) y echa ceniza sobre lo que ya has limpiado. Limpia la zona entera y el volcán se apaga. La Aspiradora ciclón evita que caiga ceniza donde estás y el Sellador volcánico la apaga antes.')
    add('river', 'Ríos de lava', 'Los ríos de lava cambian de cauce cada 4 minutos: antes verás marcas rojas por donde irán. El Hover de magma flota sobre la lava y llega a las islas con obsidiana (×5). Las costras oscuras con grietas naranjas esconden más obsidiana: rómpelas con el Martillo de basalto.')
    add('fire', 'Bichos de fuego', 'Las armas de frío (Cañón criogénico y Mortero de agua) les hacen el doble. El Gólem de magma casi no siente las balas normales: enfríalo y se vuelve piedra, y entonces se rompe.')
  } else {
    add('intro', `¡Bienvenido a la ${M.name}!`, `Una luna nueva llena de polvo. Aquí el polvo vale ×${fmt(M.mult)}.`)
  }
  const fresh = diaryOfMoon(m)
  const bugs = fresh.filter((d) => d.cat === 'creatures').map((d) => ENEMIES[d.id].name)
  if (bugs.length) add('bugs', 'Bichos nuevos', `En esta luna viven: ${names(bugs)}. Sus fichas ya están en tu guía (el diario del tablero del Dormitorio).`)
  const bosses = fresh.filter((d) => d.cat === 'bosses').map((d) => BOSSES[d.id].name)
  if (bosses.length) add('bosses', 'Jefes nuevos en las cuevas', `Al fondo de las cuevas esperan jefes nuevos: ${names(bosses)}.`)
  if (moonUnlocks(m).length) add('shop', 'Cosas nuevas en la base', 'Las tiendas de la base tienen herramientas, armas, naves o robots nuevos. Al entrar, el encargado de cada sala te enseña lo nuevo.')
  cache.set(m, list)
  return list
}

// Se enseñan en la Luna, ya aterrizado (después del viaje entre lunas)
export const moonTipReady = (s, e) => s.scene === 'moon' && !e.moonTrans && !e.trans
