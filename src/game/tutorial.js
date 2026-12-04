// Tutorial del principio: pasos con una explicación, una flecha que te dice adónde ir
// y una condición para pasar al siguiente. s.tut = paso actual (-1 = terminado o saltado).
import { BASE } from './map'
import { ROOMS } from './interior'

const pad = (id) => {
  const r = ROOMS.find((q) => q.id === id)
  return { scene: 'base', x: r.px, y: r.py }
}
const SWEEP_KG = 30
const upgradesBought = (s) => ['cap', 'value', 'power', 'drain', 'auto'].reduce((a, k) => a + (s.lv[k] || 0), 0)

export const STEPS = [
  {
    id: 'intro',
    title: 'Bienvenido, operario B-07',
    text: 'Tu nave se estrelló en una luna cubierta de polvo. Tu trabajo es dejarla limpia.',
    goal: 'Objetivo: barre los 225 sectores de la luna (el radar de abajo a la derecha los muestra) para pasar a la siguiente. El polvo se vende por monedas, y con ellas compras salas y mejoras para limpiar cada vez más rápido.',
    modal: true,
  },
  {
    id: 'move',
    title: 'Muévete',
    text: 'Anda con W A S D o con las flechas.',
    done: (s, e, ctx) => {
      ctx.start ??= { x: s.px, y: s.py }
      return Math.hypot(s.px - ctx.start.x, s.py - ctx.start.y) > 200
    },
  },
  {
    id: 'sweep',
    title: 'Barre el polvo',
    text: `El pincel que llevas delante recoge el polvo al andar y lo guarda en tu bidón (los kg que salen debajo de ti). Llénalo hasta ${SWEEP_KG} kg.`,
    progress: (s) => `${Math.floor(Math.min(s.bucket, SWEEP_KG))} / ${SWEEP_KG} kg`,
    done: (s, e) => s.bucket >= Math.min(SWEEP_KG, (e?.capacity() ?? 60) * 0.95),
  },
  {
    id: 'base',
    title: 'Vuelve a la base',
    text: 'El polvo se vende en la base. Sigue la flecha amarilla y entra por la puerta.',
    guide: () => ({ scene: 'moon', x: BASE.x, y: BASE.y }),
    done: (s) => s.scene === 'base',
  },
  {
    id: 'tolva',
    title: 'Descarga en la Tolva',
    text: 'Pisa la placa de la Tolva y quédate encima hasta vaciar el bidón: cada kg son monedas.',
    guide: () => pad('tolva'),
    progress: (s) => `Bidón: ${Math.ceil(s.bucket)} kg`,
    done: (s) => s.scene === 'base' && s.bucket < 0.5,
  },
  {
    id: 'rooms',
    title: 'Compra salas',
    text: 'Las demás salas de la base están cerradas con candado. Ve a la puerta del Laboratorio y pulsa E para comprarlo: allí se venden las mejoras.',
    guide: () => ({ scene: 'base', x: 745, y: 640 }),
    done: (s) => (s.rooms ?? []).includes('upgrades'),
    next: 'Más tarde',
  },
  {
    id: 'upgrade',
    title: 'Mejora tu equipo',
    text: 'Pisa la placa del Laboratorio y compra una mejora: un bidón más grande, mejor precio por kg, barrer más fuerte…',
    guide: () => pad('upgrades'),
    done: (s, e, ctx) => {
      ctx.lv ??= upgradesBought(s)
      return upgradesBought(s) > ctx.lv
    },
    next: 'Más tarde',
  },
  {
    id: 'end',
    title: '¡A trabajar!',
    text: 'Sal por la esclusa de abajo y sigue barriendo. Las órdenes de trabajo (arriba) dan pagos extra. Barriendo descubrirás cuevas con jefes, y en la base te quedan por comprar el Taller, el Garaje, la Armería y más salas.',
    keys: true,
    next: '¡Entendido!',
  },
]
