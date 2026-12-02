// Fórmulas del juego: todo lo que depende del nivel de una mejora.
export const CELL = 2 // tamaño (px) de cada celda de polvo: pequeño = bordes nítidos
export const UNIT = 0.001 * CELL * CELL // kg que da una celda llena (igual por px² que antes)

// Herramientas: cada nivel de "Herramienta" cambia el cursor por otra más grande.
export const TOOLS = [
  { id: 'swab', name: 'Bastoncillo', r: 14 },
  { id: 'cloth', name: 'Paño', r: 22, cost: 30 },
  { id: 'sponge', name: 'Esponja', r: 30, cost: 150 },
  { id: 'brush', name: 'Cepillo', r: 40, cost: 700 },
  { id: 'broom', name: 'Escoba', r: 52, cost: 3500 },
  { id: 'mop', name: 'Fregona', r: 66, cost: 18000 },
  { id: 'wide', name: 'Mopa ancha', r: 82, cost: 90000 },
  { id: 'machine', name: 'Barredora lunar', r: 105, cost: 500000 },
  { id: 'broom2', name: 'Escoba doble', r: 125, cost: 2800000 },
  { id: 'magic', name: 'Escoba mágica', r: 145, cost: 16000000 },
  { id: 'cosmic', name: 'Escoba cósmica', r: 170, cost: 90000000 },
]
export const tool = (l) => TOOLS[Math.min(l, TOOLS.length - 1)]

export const stats = {
  radius: (l) => tool(l).r,
  power: (l) => Math.min(1, 0.35 * 1.22 ** l),
  capacity: (l) => Math.floor(60 * 1.45 ** l),
  value: (l) => 1.4 ** l,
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
    base: 25,
    mult: 1.6,
    max: 6,
    desc: (l) =>
      `Limpia ${Math.round(stats.power(l) * 100)}% → ${Math.round(stats.power(l + 1) * 100)}% por pasada`,
  },
  {
    id: 'cap',
    name: 'Bidón más grande',
    base: 20,
    mult: 1.5,
    desc: (l) => `Capacidad ${fmt(stats.capacity(l))} → ${fmt(stats.capacity(l + 1))}`,
  },
  {
    id: 'value',
    name: 'Polvo valioso',
    base: 50,
    mult: 1.75,
    desc: (l) => `×${stats.value(l).toFixed(2)} → ×${stats.value(l + 1).toFixed(2)} monedas`,
  },
  {
    id: 'drain',
    name: 'Vaciado rápido',
    base: 20,
    mult: 1.55,
    max: 25,
    desc: (l) => `Vende ${fmt(stats.drain(l))} → ${fmt(stats.drain(l + 1))} kg/s en la plataforma`,
  },
  {
    id: 'auto',
    name: 'Recogida de robots',
    base: 500,
    mult: 1.9,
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
  coins: 0,
  bucket: 0,
  total: 0,
  goal: 0,
  moon: 0, // luna actual (cambia de color al limpiarla entera)
  sector: 112, // mini-zona actual (centro del mapa 15x15)
  unlocked: [112],
  done: [],
  bays: Array.from({ length: 4 }, () => ({ model: -1, paid: 0, load: 0 })), // garaje de robots
  lv: Object.fromEntries(UPGRADES.map((u) => [u.id, 0])),
})
