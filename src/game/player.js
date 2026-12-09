// El barrendero: un astronauta visto desde arriba. Mira hacia `a` (rad).
// walk = fase de la animación de andar; riding = va sentado en un vehículo.
// hands = punto (en coordenadas del mundo) donde agarra la herramienta,
//         o null = manos libres que se balancean al andar (dentro de la base).
// look = traje (colores, ver suits.js)
import { SUITS } from './suits'

// Estamina: correr con Shift gasta; si llega a 0 vas cansado (más lento) hasta recuperar TIRED_UNTIL
export const MAX_STAMINA = 100
export const SPRINT_MUL = 1.3 // velocidad al correr (sutil: se nota pero no salta)
export const STAMINA_DRAIN = 22 // por segundo corriendo (unos 4,5 s de carrera)
export const STAMINA_REGEN = 25 // por segundo descansando (andando se recupera al 60 %)
export const STAMINA_WAIT = 0.8 // s sin correr antes de empezar a recuperarla
export const TIRED_UNTIL = 35 // cansado hasta tener esta estamina
export const TIRED_MUL = 0.8 // velocidad yendo cansado

export const BODY_R = 13

// moving = está andando; t = tiempo (para respirar cuando está quieto)
export function drawPlayer(g, x, y, a, walk, riding, hands, fill, moving = false, t = 0, look = SUITS[0]) {
  const step = moving && !riding
  const sw = step ? Math.sin(walk) : 0 // vaivén del paso (-1..1)
  const bob = step ? Math.abs(Math.sin(walk)) : 0 // rebote (0..1)
  const breathe = step ? 0 : Math.sin(t * 2.2) * 0.5
  g.save()
  g.translate(x, y)
  // sombra (se encoge un poco en cada rebote)
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.beginPath(); g.ellipse(4, 5, BODY_R + 2 - bob, BODY_R - bob * 0.5, 0, 0, Math.PI * 2); g.fill()
  g.rotate(a)

  // botas: zancada marcada, la que va delante se levanta (más grande)
  if (!riding) {
    const stride = step ? 12 : 0
    for (const side of [-1, 1]) {
      const k = sw * side // >0: este pie va delante
      const fx = k * stride + 1, lift = step ? Math.max(0, k) * 1.2 : 0
      g.fillStyle = '#334155'
      g.beginPath(); g.roundRect(fx - 6 - lift / 2, side * 8 - 3.5 - lift / 2, 12 + lift, 7 + lift, 3); g.fill()
      g.fillStyle = look.stripe; g.fillRect(fx + 3, side * 8 - 2, 2.5, 4) // puntera
    }
  }

  // el torso gira un poco con cada paso (hombros que se balancean)
  g.save()
  g.rotate(sw * 0.2)
  g.translate(bob * 0.8, 0)

  // mochila = bidón (rebota y se llena de gris)
  const bx = -BODY_R - 6 - bob * 1.2
  g.fillStyle = '#334155'
  g.beginPath(); g.roundRect(bx, -8, 11, 16, 3); g.fill()
  g.fillStyle = fill >= 1 ? '#ef4444' : '#94a3b8'
  const fh = 12 * Math.min(1, fill)
  g.beginPath(); g.roundRect(bx + 2, -6 + (12 - fh), 7, fh, 2); g.fill()
  g.fillStyle = '#f97316'; g.fillRect(bx + 3, -10, 5, 3) // tapón

  // brazos: hasta las manos que agarran la herramienta o, con las manos libres, balanceándose a los lados
  let arm
  if (hands && hands.x2 != null) {
    // arma con dos manos de verdad: la derecha (side 1) en la empuñadura y la izquierda (side -1) en el guardamanos
    const cs = Math.cos(-a - sw * 0.2), sn = Math.sin(-a - sw * 0.2)
    const loc = (px, py) => [cs * (px - x) - sn * (py - y) - bob * 0.8, sn * (px - x) + cs * (py - y)]
    const R = loc(hands.x, hands.y), Lh = loc(hands.x2, hands.y2)
    arm = (side) => { const [hx, hy] = side > 0 ? R : Lh; return [(1 + hx) / 2 + 1, (side * 10 + hy) / 2 + side * 2, hx, hy] }
  } else if (hands) {
    const cs = Math.cos(-a - sw * 0.2), sn = Math.sin(-a - sw * 0.2)
    const hx = cs * (hands.x - x) - sn * (hands.y - y) - bob * 0.8
    const hy = sn * (hands.x - x) + cs * (hands.y - y)
    arm = (side) => [(1 + hx) / 2 - 2, side * 11 + hy / 2, hx, hy + side * 3]
  } else {
    // cada brazo va al contrario que su pierna
    arm = (side) => { const swing = -sw * side * 9; return [1 + swing / 2, side * 14, 2 + swing, side * 15] }
  }
  g.strokeStyle = look.shade; g.lineWidth = 7; g.lineCap = 'round'
  for (const side of [-1, 1]) { const [qx, qy, ex, ey] = arm(side); g.beginPath(); g.moveTo(1, side * 10); g.quadraticCurveTo(qx, qy, ex, ey); g.stroke() }
  g.strokeStyle = look.main; g.lineWidth = 4.5
  for (const side of [-1, 1]) { const [qx, qy, ex, ey] = arm(side); g.beginPath(); g.moveTo(1, side * 10); g.quadraticCurveTo(qx, qy, ex, ey); g.stroke() }
  g.lineCap = 'butt'
  g.fillStyle = look.stripe
  for (const side of [-1, 1]) { const [, , ex, ey] = arm(side); g.beginPath(); g.roundRect(ex - 3.5, ey - 3.5, 7, 7, 2); g.fill() }

  // cuerpo (hombros del traje) que respira
  const sc = 1 + breathe * 0.03
  const suit = g.createLinearGradient(-BODY_R, -BODY_R, BODY_R, BODY_R)
  suit.addColorStop(0, look.main); suit.addColorStop(1, look.shade)
  g.fillStyle = suit
  g.beginPath(); g.roundRect(-BODY_R * 0.8 * sc, -(BODY_R + 1) * sc, BODY_R * 1.6 * sc, (BODY_R + 1) * 2 * sc, 7); g.fill()
  g.strokeStyle = '#64748b'; g.lineWidth = 1.5; g.stroke()
  g.fillStyle = look.stripe; g.fillRect(-2, -BODY_R, 3, (BODY_R) * 2) // franja del traje
  g.fillStyle = '#64748b'; g.fillRect(-6, BODY_R - 4, 4, 3) // insignia
  g.restore()

  // casco: se mece hacia delante con el paso y contrarresta el giro del torso
  g.save()
  g.translate(2 + bob * 1.4 + breathe * 0.4, sw * 0.8)
  g.rotate(-sw * 0.06)
  g.fillStyle = look.helmet
  g.beginPath(); g.arc(0, 0, 8.5, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#64748b'; g.lineWidth = 1.5; g.stroke()
  const visor = g.createLinearGradient(2, -6, 8, 6)
  visor.addColorStop(0, look.visor[0]); visor.addColorStop(1, look.visor[1])
  g.fillStyle = visor
  g.beginPath(); g.ellipse(3.5, 0, 4.5, 6.5, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.7)'
  g.fillRect(3, -4, 2.5, 2.5)
  g.fillStyle = '#94a3b8'; g.fillRect(-7, -1, 3, 2) // antena del casco
  g.restore()
  g.restore()
}
