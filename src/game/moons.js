// Lunas: cuando limpias todas las mini-zonas (225 o 441) pasas a la siguiente, de otro color,
// y su polvo vale más. Nunca se repite una luna: cada una tiene color y nombre propios.

// 16 colores base × 6 variantes = 96 lunas con nombre; a partir de ahí se generan
// colores nuevos con el "ángulo áureo", que no repite tono.
const COLORS = [
  ['Gris', 220], ['Azul', 212], ['Rosa', 330], ['Verde', 140],
  ['Dorada', 44], ['Violeta', 272], ['Roja', 4], ['Turquesa', 178],
  ['Naranja', 26], ['Lima', 88], ['Índigo', 240], ['Magenta', 300],
  ['Ámbar', 36], ['Esmeralda', 155], ['Coral', 12], ['Celeste', 195],
]
// [sufijo, saturación suelo, luz suelo, saturación polvo, luz polvo, giro de tono]
const VARIANTS = [
  ['', 55, 90, 28, 50, 0],
  [' Pálida', 35, 94, 18, 60, 8],
  [' Intensa', 75, 88, 45, 46, -8],
  [' Profunda', 60, 84, 40, 36, 14],
  [' Brillante', 90, 91, 55, 55, -14],
  [' Helada', 30, 95, 20, 68, 20],
]

export const moonMult = (i) => 3 ** i // el polvo de la luna i vale ×3^i

function hslToRgb(h, s, l) {
  s /= 100
  l /= 100
  const k = (n) => (n + h / 30) % 12
  const a = s * Math.min(l, 1 - l)
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)]
}

function look(i) {
  // la segunda luna es la Luna Glacial: hielo azul claro con nieve sucia (lo que se barre) gris azulada
  if (i === 1) return { name: 'Luna Glacial', h: 200, fs: 62, fl: 87, ds: 22, dl: 58, grey: false, ice: true }
  // la tercera es la Luna Fúngica: musgo morado oscuro (siempre de noche) y polvo de esporas verde claro
  if (i === 2) return { name: 'Luna Fúngica', h: 282, fs: 34, fl: 27, dh: 92, ds: 55, dl: 60, grey: false, fungi: true }
  if (i < COLORS.length * VARIANTS.length) {
    const [cname, hue] = COLORS[i % COLORS.length]
    const [suffix, fs, fl, ds, dl, shift] = VARIANTS[Math.floor(i / COLORS.length)]
    const grey = cname === 'Gris'
    return {
      name: `Luna ${cname}${suffix}`,
      h: (hue + shift + 360) % 360,
      // la gris se queda casi sin color en todas sus variantes
      fs: grey ? fs * 0.35 : fs,
      fl,
      ds: grey ? ds * 0.2 : ds,
      dl,
      grey,
    }
  }
  // más allá: tonos que nunca coinciden (ángulo áureo) y nombre numerado
  const h = (i * 137.508) % 360
  return { name: `Luna Nº ${i + 1}`, h, fs: 50 + (i % 5) * 9, fl: 86 + (i % 4) * 3, ds: 25 + (i % 6) * 6, dl: 40 + (i % 5) * 6, grey: false }
}

const memo = new Map()
export function moon(i) {
  if (memo.has(i)) return memo.get(i)
  const { name, h, fs, fl, ds, dl, grey, ice = false, fungi = false, dh = h } = look(i)
  const hsla = (s, l, a) => `hsla(${h}, ${s}%, ${l}%, ${a})`
  const m = {
    index: i,
    name,
    floor: `hsl(${h}, ${fs}%, ${fl}%)`,
    floorRgb: hslToRgb(h, fs, fl),
    speck: hsla(fs, fl - 28, 0.25),
    crater: hsla(fs * 0.8, fl - 18, 0.45),
    craterShadow: hsla(fs * 0.8, fl - 38, 0.35),
    craterFloor: hsla(fs * 0.8, fl - 6, 0.9),
    dust: hslToRgb(dh, ds, dl),
    accent: `hsl(${h}, ${grey ? 30 : 80}%, 70%)`, // color para la interfaz
    mult: moonMult(i),
    ice, // Luna Glacial: rocas de hielo, cuevas de hielo, nieve…
    fungi, // Luna Fúngica: setas gigantes, cuevas de raíces, noche…

  }
  memo.set(i, m)
  return m
}
