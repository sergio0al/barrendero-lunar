// Fórmulas del juego: todo lo que depende del nivel de una mejora.
export const CELL = 2 // tamaño (px) de cada celda de polvo: pequeño = bordes nítidos
export const UNIT = 0.001 * CELL * CELL // kg que da una celda llena (igual por px² que antes)

// Herramientas: lo que lleva el barrendero en las manos. Cada una es bastante más grande que la
// anterior (antes crecían 2-4 px por un precio ×5: no se notaban). moon = luna en la que se puede
// comprar (0 = la primera): las dos últimas son para las lunas siguientes.
export const TOOLS = [
  { id: 'swab', name: 'Bastoncillo', r: 9 },
  { id: 'cloth', name: 'Paño', r: 12, cost: 50 },
  { id: 'sponge', name: 'Esponja', r: 15, cost: 360 },
  { id: 'brush', name: 'Cepillo', r: 18, cost: 2600 },
  { id: 'broom', name: 'Escoba', r: 22, cost: 18500 },
  { id: 'mop', name: 'Fregona', r: 26, cost: 135000 },
  { id: 'wide', name: 'Mopa ancha', r: 31, cost: 1050000 },
  { id: 'machine', name: 'Barredora lunar', r: 36, cost: 7900000 },
  { id: 'broom2', name: 'Escoba doble', r: 42, cost: 6e7 },
  { id: 'magic', name: 'Escoba mágica', r: 48, cost: 4.6e8 },
  { id: 'cosmic', name: 'Escoba cósmica', r: 55, cost: 3.7e9 },
  // Luna Glacial: barren la nieve compacta al 100 % (las demás, al 60 %)
  { id: 'frostrake', name: 'Rastrillo de escarcha', r: 57, cost: 8e9, moon: 1, ice: true, perk: 'Barre la nieve compacta de una pasada' },
  { id: 'thermal', name: 'Soplador térmico', r: 60, cost: 3.5e10, moon: 1, ice: true, warmK: 0.5, perk: 'Nieve compacta de una pasada y el frío te baja la mitad de rápido' },
  { id: 'nebula', name: 'Quitanieves gigante', r: 64, cost: 1.2e11, moon: 1, ice: true, warmK: 0.5, perk: 'El más ancho del hielo: nieve compacta de una pasada y menos frío' },
  // Luna Volcánica: fire = barre la ceniza ardiente de una pasada · cyclone = en tu zona no cae ceniza · hammer = rompe costras
  { id: 'fireproof', name: 'Escoba ignífuga', r: 66, cost: 6e11, moon: 2, fire: {}, perk: 'Barre la ceniza ardiente de una pasada' },
  { id: 'cyclone', name: 'Aspiradora ciclón', r: 68, cost: 2e12, moon: 2, fire: { cyclone: true }, perk: 'Ceniza de una pasada y aspira la del aire: en la zona donde estás no vuelve a caer ceniza' },
  { id: 'hammer', name: 'Martillo de basalto', r: 70, cost: 5.5e12, moon: 2, fire: { cyclone: true, hammer: true }, perk: 'Todo lo de la ciclón y rompe las costras de lava, que esconden obsidiana' },
  { id: 'galactic', name: 'Escoba galáctica', r: 72, cost: 8e12, moon: 2 },
  { id: 'plasma', name: 'Barredora de plasma', r: 82, cost: 5.6e14, moon: 3 },
  { id: 'vortex', name: 'Aspiradora vórtice', r: 93, cost: 4e16, moon: 4 },
  { id: 'quantum', name: 'Escoba cuántica', r: 106, cost: 2.8e18, moon: 5 },
  { id: 'bigbang', name: 'Escoba Big Bang', r: 120, cost: 2e20, moon: 6 },
]
export const tool = (l) => TOOLS[Math.min(l, TOOLS.length - 1)]
// ¿Se puede comprar ya en esta luna? (item con moon = luna mínima)
export const moonOk = (item, moonLv = 0) => (item?.moon ?? 0) <= (moonLv || 0)

export const stats = {
  radius: (l) => tool(l).r,
  power: (l) => Math.min(1, 0.45 * 1.2 ** l),
  // cada 10 niveles, hito: el bidón dobla su capacidad
  capacity: (l) => Math.floor(80 * 1.4 ** l * 2 ** Math.floor(l / 10)),
  // cada 10 niveles, hito: el polvo vale el triple (la «bola de nieve» se nota a saltos)
  value: (l) => 1.25 ** l * 3 ** Math.floor(l / 10),
  drain: (l) => 6 * 1.45 ** l, // kg/s que se vacían en el punto de venta
  autoEvery: (l) => (l > 0 ? Math.max(1.5, 16 - 1.6 * l) : 0), // segundos
}

export const UPGRADES = [
  {
    id: 'size',
    name: 'Herramienta',
    max: TOOLS.length - 1,
    costs: TOOLS.slice(1).map((t) => t.cost),
    desc: (l) => `${tool(l).name} → ${tool(l + 1).name} (más grande)`,
  },
  {
    id: 'power',
    name: 'Cerdas duras',
    base: 30,
    mult: 2.2,
    max: 5,
    desc: (l) =>
      `Limpia ${Math.round(stats.power(l) * 100)}% → ${Math.round(stats.power(l + 1) * 100)}% por pasada`,
  },
  {
    id: 'cap',
    name: 'Bidón más grande',
    base: 25,
    mult: 1.7,
    desc: (l) => `Capacidad ${fmt(stats.capacity(l))} → ${fmt(stats.capacity(l + 1))}`,
  },
  {
    id: 'value',
    name: 'Polvo valioso',
    base: 60,
    mult: 2.05,
    desc: (l) => `×${stats.value(l).toFixed(2)} → ×${stats.value(l + 1).toFixed(2)} monedas`,
  },
  {
    id: 'drain',
    name: 'Vaciado rápido',
    base: 25,
    mult: 1.75,
    max: 25,
    desc: (l) => `Vende ${fmt(stats.drain(l))} → ${fmt(stats.drain(l + 1))} kg/s en la plataforma`,
  },
  {
    id: 'auto',
    name: 'Recogida de robots',
    base: 800,
    mult: 2.3,
    max: 9,
    desc: (l) =>
      l === 0
        ? `Cobra los robots cada ${stats.autoEvery(1)}s`
        : `Cada ${stats.autoEvery(l).toFixed(1)}s → ${stats.autoEvery(l + 1).toFixed(1)}s`,
  },
]

// Objetivos encadenados: barre X kg en total para cobrar una recompensa
export const goal = (n) => ({ target: Math.round(5 * 2.3 ** n), reward: Math.round(12 * 2.1 ** n) })

export const cost = (u, l) => (u.costs ? u.costs[l] : Math.floor(u.base * u.mult ** l))

export function fmt(n) {
  n = Math.floor(n)
  if (n < 1000) return String(n)
  const units = ['k', 'M', 'B', 'T', 'Qa', 'Qi']
  let i = -1
  while (n >= 1000 && i < units.length - 1) {
    n /= 1000
    i++
  }
  return n.toFixed(n < 10 ? 2 : n < 100 ? 1 : 0) + units[i]
}

export const newState = () => ({
  seed: 1 + Math.floor(Math.random() * 2147483646), // semilla del mapa: rocas y cuevas de esta partida
  coins: 0,
  bucket: 0,
  total: 0,
  goal: 0,
  moon: 0, // luna actual (cambia de color al limpiarla entera)
  sector: 112, // mini-zona actual (al crear la partida se pone la del centro de su mapa)
  unlocked: [112],
  done: [],
  // garaje de robots: zone = mini-zona donde trabaja; wait = segundos para volver de la base
  bays: Array.from({ length: 4 }, () => ({ model: -1, paid: 0, load: 0, zone: null, wait: null })),
  lv: { ...Object.fromEntries(UPGRADES.map((u) => [u.id, 0])), veh: 0, gun: 0 }, // veh = vehículo, gun = arma
  hp: 100, // vida (los aliens te la quitan)
  parts: [], // piezas de la supernave encontradas
  suit: 'white', // traje puesto (suits.js)
  suits: ['white'], // trajes comprados
  rooms: [], // salas de la base compradas (interior.js ROOM_COST)
  tut: 0, // paso del tutorial (-1 = terminado o saltado)
  superShip: false,
  scene: 'base', // 'moon' = en la Luna · 'base' = dentro de la base (las partidas nuevas empiezan dentro)
  ix: 1350, // posición dentro de la base (sala de la Tolva)
  iy: 1010,
})
