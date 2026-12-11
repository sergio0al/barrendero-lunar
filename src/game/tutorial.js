// Tutorial del principio: pasos con una explicación, una flecha que te dice adónde ir
// y una condición para pasar al siguiente. s.tut = paso actual (-1 = terminado o saltado).
import { BASE, ZONES } from './map'
import { DESK, IH, ROOMS } from './interior'
import { SKILLS } from './skills'
import { L } from '../i18n'

const pad = (id) => {
  const r = ROOMS.find((q) => q.id === id)
  return { scene: 'base', x: r.px, y: r.py }
}
const SWEEP_KG = 30
const WALK_PX = 250 // lo que hay que andar en el primer paso
const upgradesBought = (s) => SKILLS.reduce((a, k) => a + (s.lv[k.id] || 0), 0)

export const STEPS = [
  {
    id: 'intro',
    title: 'Bienvenido, operario B-07',
    text: 'Tu nave se estrelló en una luna cubierta de polvo. Tu trabajo es dejarla limpia.',
    get goal() { // 225 o 441 según el mapa
      return L(`Objetivo: barre los ${ZONES} sectores de la luna (el radar de abajo a la derecha los muestra) para pasar a la siguiente. El polvo se vende por monedas, y con ellas compras salas y mejoras para limpiar cada vez más rápido.`,
        `Goal: sweep the moon's ${ZONES} sectors (the radar at the bottom right shows them) to move on to the next one. Dust sells for coins, and with them you buy rooms and upgrades to clean faster and faster.`,
        `Ziel: Fege die ${ZONES} Sektoren des Mondes (das Radar unten rechts zeigt sie), um zum nächsten zu kommen. Staub wird gegen Münzen verkauft, damit kaufst du Räume und Verbesserungen, um immer schneller zu putzen.`)
    },
    modal: true,
  },
  {
    id: 'move',
    title: 'Esta es tu base',
    text: 'Anda con W A S D o con las flechas. Aquí trabajan otros astronautas de la estación.',
    // cuenta todo lo que andas (aunque vuelvas al mismo sitio)
    progress: (s) => `${Math.min(100, Math.floor(((s.tutWalk || 0) / WALK_PX) * 100))} %`,
    done: (s, e, ctx) => {
      const x = s.scene === 'base' ? s.ix : s.px, y = s.scene === 'base' ? s.iy : s.py
      if (ctx.last && ctx.last.scene === s.scene) ctx.walked = (ctx.walked || 0) + Math.min(60, Math.hypot(x - ctx.last.x, y - ctx.last.y))
      ctx.last = { x, y, scene: s.scene }
      s.tutWalk = ctx.walked || 0 // para la barra de progreso
      return s.tutWalk >= WALK_PX
    },
  },
  {
    id: 'exit',
    title: 'Sal a la Luna',
    text: 'El polvo está fuera. Baja por la esclusa hasta la salida: sigue la flecha amarilla.',
    guide: () => ({ scene: 'base', x: 1350, y: IH - 70 }),
    done: (s) => s.scene === 'moon',
  },
  {
    id: 'sweep',
    title: 'Barre el polvo',
    get text() {
      return L(`El pincel que llevas delante recoge el polvo al andar y lo guarda en tu bidón (los kg que salen debajo de ti). Llénalo hasta ${SWEEP_KG} kg.`,
        `The brush in front of you picks up dust as you walk and stores it in your bucket (the kg shown under you). Fill it up to ${SWEEP_KG} kg.`,
        `Die Bürste vor dir sammelt beim Gehen Staub und füllt ihn in deinen Behälter (die kg unter dir). Füll ihn bis ${SWEEP_KG} kg.`)
    },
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
    progress: (s) => `${L('Bidón', 'Bucket', 'Behälter')}: ${Math.ceil(s.bucket)} kg`,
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
    text: 'Pisa la placa del Laboratorio: las mejoras forman un árbol de habilidades. Activa el nodo del centro (Laboratorio) y se abrirán las ramas: bidón más grande, polvo más valioso, barrer más fuerte…',
    guide: () => pad('upgrades'),
    done: (s, e, ctx) => {
      ctx.lv ??= upgradesBought(s)
      return upgradesBought(s) > ctx.lv
    },
    next: 'Más tarde',
  },
  {
    id: 'guide',
    title: 'Tu libro de guía',
    text: 'En el tablero del Dormitorio está tu diario, el libro de guía del juego. Acércate y pulsa E: apunta todo lo que descubres (criaturas, minerales, jefes, cuevas, tripulación…) y te explica cómo funciona cada cosa. Cuando tenga algo nuevo, el tablero brilla.',
    guide: () => ({ scene: 'base', x: DESK.x, y: DESK.y }),
    done: (s) => !!s.diaryOpened,
    next: 'Más tarde',
  },
  {
    id: 'end',
    title: '¡A trabajar!',
    text: 'Vuelve a salir por la esclusa y sigue barriendo. Las órdenes de trabajo (arriba) dan pagos extra. Barriendo descubrirás cuevas con jefes, y en la base te quedan por comprar el Taller, el Garaje, la Armería y más salas.',
    keys: true,
    next: '¡Entendido!',
  },
]
