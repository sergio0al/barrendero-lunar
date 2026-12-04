// Astronautas perdidos: de vez en cuando uno se escapó de la estación y vaga por la Luna.
// Si le hablas te sigue; si lo llevas hasta la base se queda en la tripulación y te da una
// habilidad para siempre. Cada uno se rescata una vez (s.rescued = ids rescatados).

// skill = qué mejora (lo aplica el motor) · look y hat como en crew.js · room = sala de la base
// donde se queda a trabajar al rescatarlo (si no dice, la tolva)
export const VISITORS = [
  { id: 'pip', name: 'Pip', role: 'Mecánica de robots', skill: 'robots', desc: 'Tus robots van un 20 % más rápido', hat: 'goggles',
    look: { main: '#a7f3d0', shade: '#059669', stripe: '#1f2937', helmet: '#ecfdf5', visor: ['#6ee7b7', '#065f46'] } },
  { id: 'dara', name: 'Dara', role: 'Tasadora', skill: 'value', desc: 'El polvo vale un 10 % más', hat: 'bun',
    look: { main: '#fef08a', shade: '#ca8a04', stripe: '#7c2d12', helmet: '#fefce8', visor: ['#fde047', '#854d0e'], cap: '#7c2d12' } },
  { id: 'teo', name: 'Teo', role: 'Explorador', skill: 'speed', desc: 'Andas un 12 % más rápido por la Luna', hat: 'antenna',
    look: { main: '#bae6fd', shade: '#0284c7', stripe: '#f97316', helmet: '#f0f9ff', visor: ['#7dd3fc', '#075985'] } },
  { id: 'nuria', name: 'Nuria', role: 'Enfermera', skill: 'heal', desc: 'Te curas el doble de rápido', hat: 'cross', room: 'heal',
    look: { main: '#fecdd3', shade: '#e11d48', stripe: '#ffffff', helmet: '#fff1f2', visor: ['#fda4af', '#881337'] } },
  { id: 'gus', name: 'Gus', role: 'Cargador', skill: 'cap', desc: 'Tu bidón cabe un 15 % más', hat: 'cap',
    look: { main: '#d9f99d', shade: '#65a30d', stripe: '#1e293b', helmet: '#f7fee7', visor: ['#bef264', '#3f6212'], cap: '#1e293b' } },
]
export const visitorById = (id) => VISITORS.find((v) => v.id === id)

// Salen muy de vez en cuando: cada segundo en la Luna hay una probabilidad muy pequeña
// (1 entre 1200), así que de media sale uno cada 20 minutos, pero puede ser antes o después.
export const LOST_EVERY = 20 * 60 // segundos de media entre uno y otro
export const LOST_TALK = 80 // distancia para hablarle
export const LOST_LEAVE = 750 // si te alejas tanto mientras te sigue, se queda quieto

// ¿Tienes en la tripulación a alguien con esta habilidad?
export const hasSkill = (s, skill) => (s.rescued || []).some((id) => visitorById(id)?.skill === skill)
