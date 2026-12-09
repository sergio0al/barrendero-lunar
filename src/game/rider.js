// Cómo va montado el barrendero en cada vehículo (vista desde arriba, mirando hacia +x, asiento en 0,0):
// - bar: patinete, bici, moto, quad y trineo → sentado, rodillas a los lados y manos en el manillar
// - wheel: buggy → sentado con volante delante (gira al girar)
// - cabin: naves → piloto más pequeño dentro de una cúpula de cristal
// La herramienta va sujeta a un brazo mecánico que sale del lateral del vehículo (las manos van a los mandos).
// Los de ruedas traquetean un poco y las naves flotan (la sombra se queda en el suelo).

const BARS = { scooter: [10, 10], bike: [12, 12], moto: [17, 13], quad: [19, 15], sled: [20, 12] } // [x del manillar, media anchura]
const CABIN_SCALE = 0.8 // piloto dentro de la cúpula
const SEAT_SCALE = 0.9 // sentado se ve algo más recogido (asoman las rodillas y el vehículo)

export function riderStyle(v) {
  if (!v?.w) return null
  if (BARS[v.id]) return 'bar'
  if (v.id === 'buggy') return 'wheel'
  return 'cabin'
}

// Cuánto se eleva la nave del suelo (px, en pantalla). Los de ruedas no flotan.
export const riderLift = (v, t) => (riderStyle(v) === 'cabin' ? 3 + 1.6 * Math.sin(t * 2.6) : 0)

// Dónde va el cuerpo del barrendero: asiento + flotar + inclinarse en las curvas + traqueteo
// lean: -1 … 1 (hacia dónde gira) · moving: va en marcha
export function riderFrame(v, cx, cy, a, t, lean, moving) {
  const style = riderStyle(v)
  const lift = riderLift(v, t)
  const rx = -Math.sin(a), ry = Math.cos(a) // derecha del vehículo
  const lean2 = lean * (style === 'cabin' ? 1.5 : 3) // el cuerpo se va hacia dentro de la curva
  const rattle = style !== 'cabin' && moving ? Math.sin(t * 37) * 0.55 + Math.sin(t * 23) * 0.35 : 0
  const x = cx - lift * 0.5 + rx * lean2
  const y = cy - lift + ry * lean2 + rattle
  return { style, lift, x, y, scale: style === 'cabin' ? CABIN_SCALE : SEAT_SCALE, lean, ux: Math.cos(a), uy: Math.sin(a), rx, ry, cx, cy }
}

// Manos en los mandos (en pantalla). Devuelve { x, y, x2, y2 } (derecha, izquierda) como las del arma
export function riderHands(v, f, steer = 0) {
  const { style, ux, uy, rx, ry } = f
  let R, L
  if (style === 'bar') {
    const [bx, half] = BARS[v.id]
    // al girar, el manillar gira un poco: una mano va adelante y la otra atrás
    const d = steer * 3
    R = [bx - d, half]; L = [bx + d, -half]
  } else if (style === 'wheel') {
    const c = Math.cos(steer * 0.9), s = Math.sin(steer * 0.9)
    R = [14 - s * 6, c * 6]; L = [14 + s * 6, -c * 6]
  } else { // cabina: palancas delante, cerca del cuerpo
    R = [9, 5]; L = [9, -5]
  }
  // el cuerpo se dibuja escalado alrededor de su centro: las manos se pasan a ese tamaño
  const k = 1 / f.scale
  const P = ([px, py]) => [f.x + (ux * px + rx * py) * k, f.y + (uy * px + ry * py) * k]
  const [x, y] = P(R), [x2, y2] = P(L)
  return { x, y, x2, y2 }
}

// Rodillas y botas asomando a los lados (antes que el cuerpo, para que queden debajo del torso)
export function drawKnees(g, f, look) {
  if (f.style === 'cabin') return
  g.save()
  g.translate(f.x, f.y); g.rotate(Math.atan2(f.uy, f.ux))
  for (const side of [-1, 1]) {
    // muslo hacia delante y un poco abierto
    g.strokeStyle = look.shade; g.lineWidth = 8; g.lineCap = 'round'
    g.beginPath(); g.moveTo(4, side * 6); g.lineTo(13, side * 10); g.stroke()
    g.strokeStyle = look.main; g.lineWidth = 5.5
    g.beginPath(); g.moveTo(4, side * 6); g.lineTo(13, side * 10); g.stroke()
    // bota en el estribo
    g.fillStyle = '#334155'
    g.beginPath(); g.roundRect(12, side * 10 - 3.5, 9, 7, 3); g.fill()
    g.fillStyle = look.stripe; g.fillRect(18, side * 10 - 2, 2, 4)
  }
  g.lineCap = 'butt'
  g.restore()
}

// Volante del buggy (gira con steer)
export function drawSteer(g, f, steer) {
  if (f.style !== 'wheel') return
  g.save()
  g.translate(f.x, f.y); g.rotate(Math.atan2(f.uy, f.ux))
  g.translate(14, 0); g.rotate(steer * 0.9)
  g.strokeStyle = '#0f172a'; g.lineWidth = 3
  g.beginPath(); g.ellipse(0, 0, 2.5, 7, 0, 0, Math.PI * 2); g.stroke()
  g.fillStyle = '#334155'; g.fillRect(-1, -1.5, 5, 3) // columna
  g.restore()
}

// Cúpula de cristal de las naves (encima del piloto)
export function drawCanopy(g, f, t) {
  if (f.style !== 'cabin') return
  g.save()
  g.translate(f.x, f.y); g.rotate(Math.atan2(f.uy, f.ux))
  const glass = g.createRadialGradient(4, -4, 2, 0, 0, 19)
  glass.addColorStop(0, 'rgba(224,242,254,0.30)'); glass.addColorStop(0.75, 'rgba(125,211,252,0.18)'); glass.addColorStop(1, 'rgba(56,189,248,0.42)')
  g.fillStyle = glass
  g.beginPath(); g.ellipse(1, 0, 19, 15, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = 'rgba(15,23,42,0.55)'; g.lineWidth = 2.5; g.stroke() // marco
  g.strokeStyle = 'rgba(186,230,253,0.6)'; g.lineWidth = 1; g.stroke()
  // reflejo que se mueve un poco
  const s = Math.sin(t * 1.3) * 0.15
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 2.2; g.lineCap = 'round'
  g.beginPath(); g.ellipse(1, 0, 14, 10, 0, -2.4 + s, -1.6 + s); g.stroke()
  g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = 1.4
  g.beginPath(); g.ellipse(1, 0, 15, 11, 0, 0.9 + s, 1.3 + s); g.stroke()
  g.lineCap = 'butt'
  g.restore()
}

// Brazo mecánico: del lateral del vehículo a la herramienta (hx, hy = donde iría la mano)
export function drawToolArm(g, f, hx, hy) {
  // anclaje en el costado derecho, un poco por detrás del asiento
  const mx = f.cx - f.lift * 0.5 + f.rx * 15 - f.ux * 6, my = f.cy - f.lift + f.ry * 15 - f.uy * 6
  const dx = hx - mx, dy = hy - my, d = Math.hypot(dx, dy) || 1
  // codo hacia fuera (a la derecha del tramo)
  const bend = Math.min(10, d * 0.35)
  const ex = mx + dx / 2 - (dy / d) * bend * -1, ey = my + dy / 2 + (dx / d) * bend * -1
  g.save()
  g.lineCap = 'round'
  g.strokeStyle = '#1e293b'; g.lineWidth = 6
  g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke()
  g.strokeStyle = '#94a3b8'; g.lineWidth = 3.5
  g.beginPath(); g.moveTo(mx, my); g.lineTo(ex, ey); g.lineTo(hx, hy); g.stroke()
  g.lineCap = 'butt'
  // anclaje, codo y pinza
  g.fillStyle = '#334155'; g.beginPath(); g.arc(mx, my, 4, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#f97316'; g.beginPath(); g.arc(ex, ey, 3, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#475569'; g.beginPath(); g.arc(hx, hy, 3.5, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#facc15'; g.beginPath(); g.arc(hx, hy, 1.6, 0, Math.PI * 2); g.fill()
  g.restore()
}

// Pinta el cuerpo con la escala de la cabina (body = función que dibuja el barrendero en f.x, f.y)
export function withRiderScale(g, f, body) {
  if (f.scale === 1) return body()
  g.save()
  g.translate(f.x, f.y); g.scale(f.scale, f.scale); g.translate(-f.x, -f.y)
  body()
  g.restore()
}
