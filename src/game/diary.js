// Diario del operario: lo que has ido descubriendo (criaturas, jefes, minerales y tripulación).
// Se consulta en la mesa del Dormitorio de la base. Casi todo sale de lo que ya guarda la
// partida (estadísticas, jefes derrotados, rescatados), así que las partidas antiguas
// ya tienen su diario lleno con lo que hicieron.
import { ENEMIES } from './aliens'
import { BOSSES } from './bosses'
import { MINERALS } from './boulders'
import { PARTS } from './parts'
import { VISITORS } from './visitors'
import { tr } from '../i18n'


const kills = (s, id) => s.stats?.['kill_' + id] ?? 0
const mined = (s, id) => s.stats?.['mineral_' + id] ?? 0

const CREATURE_TEXT = {
  ravager: 'Aparece a partir de la segunda luna. Se agacha un momento y carga en línea recta a toda velocidad: cuando lo veas encogerse, apártate de su camino.',
  runner: 'Pequeño y rapidísimo. Suele ir en grupo y se lanza a por ti. Un disparo basta.',
  brute: 'Lento, pero pega muy fuerte. Mantén la distancia y no dejes de disparar.',
  titan: 'Guarda los cofres al fondo de los ramales de las cuevas. Aguanta muchísimo.',
  spitter: 'Escupe bolas de ácido desde lejos y se aparta si te acercas. Muévete de lado.',
  bomber: 'Corre hacia ti y explota. Dispárale antes de que llegue.',
  scrapbot: 'Un robot de la estación que se volvió loco. Rápido y pesado.',
  loader: 'Robot de carga de la estación: lento, enorme y muy resistente.',
  sentry: 'Torreta de la estación que dispara a todo lo que se acerca.',
  frostling: 'Bicho peludo de la Luna Glacial. Rápido, y cada mordisco te quita calor.',
  seal: 'Se para, apunta y sale disparada sobre el hielo en línea recta. Apártate de su camino.',
  crystalid: 'Lleva armadura de hielo: solo las armas de calor le hacen todo el daño. Al morir revienta en escarcha.',
  moth: 'Casi invisible en la nieve: de lejos solo se ve su sombra.',
  yeti: 'Fuerte y resistente. Sus golpes duelen y te dejan helado.',
  icespitter: 'Escupe bolas de hielo desde lejos que te enfrían. Muévete de lado.',
  shardbomb: 'Rueda hacia ti y revienta en escarcha: te daña y te deja casi congelado. Dispárale antes.',
  frostgiant: 'Un coloso de hielo con armadura. Aguanta muchísimo; usa el calor contra él.',
  sporeling: 'Bichito de la Luna Fúngica. Rápido, y cada mordisco te llena de esporas. Al Simbionte no le ataca.',
  mimic: 'Parece una seta luminosa más… hasta que te acercas. No te fíes de las setas que están solas.',
  carrier: 'Grande y lento. Infecta a los robots que tiene cerca y los deja parados: mátalo cuanto antes.',
  sporespitter: 'Escupe bolas de esporas desde lejos que te marean. Muévete de lado.',
  puffball: 'Rueda hacia ti y revienta en una nube de esporas que te marea. Dispárale antes.',
  splitter: 'Al morir se parte en dos más pequeños, y esos otra vez en dos. Las armas de área van muy bien.',
  splitmid: 'La mitad de un hongo divisor. Al morir se parte otra vez en dos.',
  splitlet: 'El trocito más pequeño de un hongo divisor. Rápido, pero cae de un disparo.',
  lurker: 'Invisible fuera de tu luz: solo lo ves cuando está muy cerca. Las bombas de luz lo descubren.',
}
const BOSS_TEXT = {
  larva: 'Un gusano gigante hecho de segmentos. Se mueve sin parar por su guarida.',
  golem: 'Un coloso de cristal. Lento, pero cada golpe suyo duele de verdad.',
  eye: 'El más duro de todos: cambia de fase y se protege con un escudo. Ve bien preparado.',
  king: 'El jefe de todos los aliens de la Luna.',
  yeti: 'Jefe de hielo. Embiste, lanza bolas de nieve gigantes, provoca aludes y llama a sus crías.',
  hydra: 'Jefe de hielo de tres cabezas: dispara tres abanicos a la vez y hace llover carámbanos.',
  wraith: 'El jefe de hielo más duro: se desvanece, cambia de fase con escudo y desata ventiscas.',
  mammoth: 'Jefe de hielo enorme: embiste, pisotea el suelo con ondas heladas y llama a las focas.',
  toadstool: 'Jefe de las grutas de raíces. Embiste, lanza abanicos de esporas y llama a sus esporines.',
  mossgolem: 'Jefe de musgo y roca: ondas de musgo, raíces en línea hacia ti y coronas de esporas.',
  myceye: 'El jefe más duro de las grutas: se hunde y sale en otro sitio, cambia de fase con escudo y suelta nubes de esporas.',
  rootking: 'Jefe de raíces enredadas: cruces de raíces bajo tus pies, pisotones y hongos divisores.',


}
const MINERAL_TEXT = {
  iron: 'Vetas naranjas de óxido. El mineral más fácil de encontrar.',
  quartz: 'Cristales rosas que brillan con la luz.',
  gold: 'Pepitas amarillas. Ya merece la pena desviarse para picarlas.',
  emerald: 'Verde intenso. Muy pocas rocas lo tienen.',
  diamond: 'Casi imposible de encontrar. Brilla en azul con luz propia.',
}

// Cada entrada: key (única), cat, id, name, found(s), text, y una línea de datos según lo que hayas hecho
export const DIARY_CATS = [
  { id: 'creatures', name: 'Criaturas', color: '#f87171' },
  { id: 'bosses', name: 'Jefes', color: '#c084fc' },
  { id: 'minerals', name: 'Minerales', color: '#fbbf24' },
  { id: 'crew', name: 'Tripulación', color: '#34d399' },
]

export const DIARY = [
  ...Object.entries(ENEMIES).map(([id, E]) => ({
    key: 'enemy:' + id, cat: 'creatures', id, name: E.name, text: CREATURE_TEXT[id] ?? '',
    found: (s) => kills(s, id) > 0,
    facts: (s) => [`Derrotados: ${kills(s, id)}`, `Daño: ${E.dmg || 'explota'}`, `Vida: ${E.hp}`],
  })),
  ...BOSSES.map((B, i) => ({
    key: 'boss:' + B.id, cat: 'bosses', id: i, name: B.name, text: BOSS_TEXT[B.id] ?? '',
    found: (s) => (s.bosses ?? []).includes(i) || (s.seenBoss ?? []).includes(i),
    facts: (s) => [(s.bosses ?? []).includes(i) ? 'Derrotado' : 'Sin derrotar', `Guarda: ${PARTS.find((p) => p.id === B.part)?.name ?? '?'}`],
  })),
  ...MINERALS.filter((m) => m.id !== 'stone').map((m) => ({
    key: 'mineral:' + m.id, cat: 'minerals', id: m.id, name: m.name, text: MINERAL_TEXT[m.id] ?? '',
    found: (s) => mined(s, m.id) > 0,
    facts: (s) => [`Picados: ${mined(s, m.id)}`, `Rareza: ${m.rarity}`, `Salen en el ${m.chance} % de las rocas`],
  })),
  ...VISITORS.map((v) => ({
    key: 'crew:' + v.id, cat: 'crew', id: v.id, name: v.name, get text() { return `${tr(v.role)}. ${tr(v.desc)}.` }, // en el idioma elegido
    found: (s) => (s.rescued ?? []).includes(v.id) || (s.met ?? []).includes(v.id),
    facts: (s) => [(s.rescued ?? []).includes(v.id) ? 'En la tripulación' : 'Perdido: aún no lo has rescatado'],
  })),
]

export const diaryFound = (s) => DIARY.filter((d) => d.found(s))
// Entradas descubiertas que aún no has leído en la mesa del Dormitorio
export const diaryUnread = (s) => diaryFound(s).filter((d) => !(s.diaryRead ?? []).includes(d.key))
