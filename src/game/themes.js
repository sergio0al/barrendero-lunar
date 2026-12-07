// Temas de las lunas: desde la segunda, cada luna tiene su bioma, con su peligro propio, sus bichos,
// sus jefes de cueva (los de siempre, cambiados y con un ataque nuevo) y su jefe final.
// Después de la quinta se repiten en el mismo orden (con todo más fuerte, como siempre).
//
//  · Hielo: el suelo resbala (las naves derrapan al girar; las de patines no)
//  · Volcánica: erupciones que dejan charcos de lava (las naves ignífugas no se queman)
//  · Jungla tóxica: nubes de gas que vienen hacia ti (las naves con filtro no lo notan)
//  · Cristal: lluvia de cristales que caen en corro a tu alrededor (las naves con reflejo no los notan)

export const THEMES = [
  {
    id: 'ice', name: 'Hielo', color: '#7dd3fc',
    filter: 'hue-rotate(185deg) saturate(0.55) brightness(1.3)',
    hazard: 'El suelo resbala: las naves derrapan al girar (las de patines, no)',
    enemies: ['frostling', 'burrower'],
    bosses: ['Morsa Glacial', 'Golem de Hielo', 'Ojo Ventisca', 'Rey Yeti'],
    attack: 'Escupe abanicos de escarcha que te congelan (vas más lento)',
    final: 'CORAZÓN GLACIAL',
  },
  {
    id: 'lava', name: 'Volcánica', color: '#fb923c',
    filter: 'hue-rotate(325deg) saturate(2) brightness(0.95)',
    hazard: 'Erupciones: caen bolas de lava que dejan charcos que queman',
    enemies: ['salamander', 'beetle'],
    bosses: ['Gusano de Magma', 'Golem Volcánico', 'Ojo Ígneo', 'Rey Ceniza'],
    attack: 'Lluvia de lava que deja charcos ardiendo',
    final: 'NÚCLEO DE MAGMA',
  },
  {
    id: 'toxic', name: 'Jungla tóxica', color: '#a3e635',
    filter: 'hue-rotate(80deg) saturate(1.7) brightness(1.05)',
    hazard: 'Nubes de gas tóxico que se acercan despacio',
    enemies: ['flytrap', 'sporeling'],
    bosses: ['Reina Espora', 'Golem de Musgo', 'Ojo Pantano', 'Rey Hongo'],
    attack: 'Suelta nubes de gas tóxico',
    final: 'MADRE ESPORA',
  },
  {
    id: 'crystal', name: 'Cristal', color: '#e879f9',
    filter: 'hue-rotate(250deg) saturate(1.6) brightness(1.25)',
    hazard: 'Lluvia de cristales que caen en corro a tu alrededor',
    enemies: ['prism', 'golemite'],
    bosses: ['Larva de Cuarzo', 'Golem Prismático', 'Ojo Diamante', 'Rey Cristal'],
    attack: 'Corona de cristales que se parten en tres',
    final: 'NÚCLEO PRISMÁTICO',
  },
]

export const themeOf = (m = 0) => (m >= 1 ? THEMES[(m - 1) % THEMES.length] : null)
// Nombre del jefe de cueva i (orden de bosses.js) en la luna m
export const bossNameOf = (B, i, m) => themeOf(m)?.bosses[i] ?? B.name
export const finalNameOf = (m) => themeOf(m)?.final ?? 'NÚCLEO LUNAR'

// ---------------------------------------------------------------- peligros en el suelo
// h = { x, y, r, life, max, kind: 'fire' | 'gas' }
export function drawHazard(g, x, y, h, t) {
  const k = Math.min(1, h.life / 0.6, (h.max - h.life) / 0.4 + 0.2) // aparece y se apaga suave
  g.save()
  g.globalAlpha = Math.max(0, k)
  if (h.kind === 'fire') {
    const grd = g.createRadialGradient(x, y, 2, x, y, h.r)
    grd.addColorStop(0, 'rgba(254,240,138,0.85)')
    grd.addColorStop(0.45, 'rgba(249,115,22,0.6)')
    grd.addColorStop(1, 'rgba(127,29,29,0)')
    g.fillStyle = grd
    g.beginPath(); g.arc(x, y, h.r, 0, Math.PI * 2); g.fill()
    for (let i = 0; i < 5; i++) { // llamitas
      const a = i * 1.26 + h.x * 0.01, rr = h.r * 0.5, f = Math.sin(t * 9 + i * 2)
      g.fillStyle = `rgba(253,186,116,${0.5 + 0.3 * f})`
      g.beginPath(); g.ellipse(x + Math.cos(a) * rr, y + Math.sin(a) * rr - 4, 4, 7 + f * 3, 0, 0, Math.PI * 2); g.fill()
    }
  } else {
    for (let i = 0; i < 6; i++) { // nube de gas: bultos verdes que se mueven
      const a = i * 1.05 + t * 0.4, rr = h.r * 0.38
      g.fillStyle = `rgba(132,204,22,${0.16 + 0.05 * Math.sin(t * 2 + i)})`
      g.beginPath(); g.arc(x + Math.cos(a) * rr, y + Math.sin(a) * rr, h.r * 0.62, 0, Math.PI * 2); g.fill()
    }
    g.fillStyle = 'rgba(217,249,157,0.5)'
    for (let i = 0; i < 4; i++) { const a = t * 1.3 + i * 1.6; g.beginPath(); g.arc(x + Math.cos(a) * h.r * 0.5, y + Math.sin(a * 1.2) * h.r * 0.5, 3, 0, Math.PI * 2); g.fill() }
  }
  g.restore()
}
