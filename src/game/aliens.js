// Enemigos (5 tipos) y armas para defenderte. Las balas son ilimitadas pero se disparan
// despacio: cada bala cuenta.

// Armas (ranura de arma). dmg = daño por bala, rate = disparos/s, shots = balas por disparo, spread = apertura (rad)
// Armas, de peor a mejor (se compran en orden). rarity y tint = rareza y color de su tarjeta ·
// line = la frase de la tarjeta · color = color de las balas
export const WEAPONS = [
  { id: 'none', name: 'Sin arma', dmg: 0, rate: 0, shots: 0, spread: 0, speed: 0, cost: 0 },
  { id: 'old', name: 'Pistola vieja', rarity: 'Común', tint: '#f87171', line: 'Un clásico. Hace el trabajo… a veces.',
    dmg: 1, rate: 1.0, shots: 1, spread: 0, speed: 650, cost: 200, color: '#f87171' },
  { id: 'toy', name: 'Pistola de plástico', rarity: 'Común', tint: '#f87171', line: 'Parece un juguete… pero duele.',
    dmg: 1, rate: 1.4, shots: 1, spread: 0, speed: 700, cost: 900, color: '#fb7185' },
  { id: 'rusty', name: 'Pistola oxidada', rarity: 'Rara', tint: '#fb923c', line: 'Resiste el tiempo… y el vacío.',
    dmg: 1.4, rate: 1.3, shots: 1, spread: 0, speed: 760, cost: 3500, color: '#fb923c' },
  { id: 'rifle', name: 'Rifle de plasma', rarity: 'Rara', tint: '#22d3ee', line: 'Tecnología lunar en tus manos.',
    dmg: 1.7, rate: 1.6, shots: 1, spread: 0, speed: 900, cost: 20000, color: '#22d3ee' },
  { id: 'triple', name: 'Blaster triple', rarity: 'Épica', tint: '#c084fc', line: 'Tres disparos, tres veces el caos.',
    dmg: 1.6, rate: 1.4, shots: 3, spread: 0.2, speed: 850, cost: 150000, color: '#c084fc' },
  { id: 'nova', name: 'Lanzador nova', rarity: 'Legendaria', tint: '#facc15', line: 'Desata el poder de la luna.',
    dmg: 4, rate: 1.8, shots: 3, spread: 0.3, speed: 1000, cost: 4000000, pierce: true, color: '#facc15' },
]
// Versión de la lista: las partidas de antes tenían otras armas en otro orden (ver Game.jsx)
export const GUN_V = 1
export const OLD_GUNS = [0, 1, 4, 5, 5, 6] // nivel de arma viejo → nuevo
export const weapon = (l) => WEAPONS[Math.min(l || 0, WEAPONS.length - 1)]

export const MAX_HP = 100

// Tipos de enemigo. hp = balas de pistola para matarlo; dmg = daño por golpe (vida máx. 100);
// hitCd = segundos entre golpes; v = velocidad (px/s); r = tamaño; coins = monedas (× valor del polvo)
export const ENEMIES = {
  runner: { name: 'Saltarín', hp: 1, dmg: 17, hitCd: 0.45, v: 230, r: 9, coins: 8 },
  brute: { name: 'Bruto', hp: 3, dmg: 34, hitCd: 0.9, v: 95, r: 17, coins: 14 },
  titan: { name: 'Titán', hp: 10, dmg: 50, hitCd: 1.0, v: 45, r: 30, coins: 90 },
  // dispara bolas de ácido desde lejos y se aparta si te acercas
  spitter: { name: 'Escupidor', hp: 2, dmg: 10, hitCd: 0.8, v: 120, r: 13, coins: 16, ranged: true },
  // corre hacia ti y explota: dispárale antes de que llegue
  bomber: { name: 'Chispa', hp: 1, dmg: 0, hitCd: 9, v: 270, r: 11, coins: 12, bomb: true },
  // robots averiados de la estación abandonada
  scrapbot: { name: 'Robot averiado', hp: 2, dmg: 18, hitCd: 0.7, v: 150, r: 13, coins: 14 },
  loader: { name: 'Robot de carga', hp: 9, dmg: 36, hitCd: 1.1, v: 62, r: 24, coins: 70 },
  sentry: { name: 'Centinela', hp: 4, dmg: 12, hitCd: 0.9, v: 55, r: 16, coins: 30, ranged: true },
}

// Crea un enemigo del tipo dado (más vida en lunas avanzadas)
export function makeEnemy(type, x, y, moonLv = 0) {
  const T = ENEMIES[type]
  const hp = T.hp * (1 + moonLv * 0.5)
  return { type, x, y, a: 0, hp, max: hp, hit: 0, cd: T.ranged ? 1.5 : 0, t: Math.random() * 10 }
}

// Explosión (solo se ve): k = 0 (empieza) → 1 (se apaga)
export function drawBlast(g, x, y, r, k, color = '#fb923c') {
  g.save()
  g.globalAlpha = 1 - k
  g.fillStyle = color
  g.beginPath(); g.arc(x, y, r * (0.4 + k * 0.6), 0, Math.PI * 2); g.fill()
  g.globalAlpha = (1 - k) * 0.8
  g.strokeStyle = '#fff7ed'
  g.lineWidth = 4
  g.beginPath(); g.arc(x, y, r * (0.5 + k * 0.7), 0, Math.PI * 2); g.stroke()
  g.restore()
}

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, r)) } // radio nunca negativo

// Armas de perfil, con el cañón hacia +x y la empuñadura en (0, 0), que es donde va la mano.
// Al apuntar a la izquierda se da la vuelta para que la empuñadura quede siempre abajo.
export function drawWeapon(g, id, x, y, a, k = 1) {
  if (id === 'none' || !GUNS[id]) return
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(k * 0.8, k * 0.8 * (Math.cos(a) < 0 ? -1 : 1))
  g.lineJoin = 'round'
  GUNS[id](g)
  g.restore()
}

const INK = '#0f172a'
// pieza con borde oscuro
function part(g, x, y, w, h, fill, r = 1.5) { rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill(); g.lineWidth = 1.6; g.strokeStyle = INK; g.stroke() }
// brillo de arriba (luz que viene de arriba)
function shine(g, x, y, w) { g.fillStyle = 'rgba(255,255,255,0.55)'; g.fillRect(x, y, w, 1.4) }
// algo que brilla con su color (tubos de plasma, bocas de los cañones)
function glow(g, color, blur, fn) { g.save(); g.shadowColor = color; g.shadowBlur = blur; fn(); g.restore() }
// guardamonte del gatillo
function guard(g, x, y) { g.strokeStyle = INK; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 4); g.lineTo(x + 6, y + 4); g.stroke() }

const GUNS = {
  // gris clara con arañazos rojos, culata y empuñadura de madera
  old(g) {
    part(g, -5, 0, 7, 11, '#8b5a2b', 1.5)
    g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(-3, 3, 3, 6)
    guard(g, 2, 2)
    part(g, -6, -7, 22, 9, '#e5e7eb')
    part(g, -9, -8, 6, 11, '#8b5a2b')
    g.fillStyle = '#dc2626'; g.fillRect(5, -6, 1.6, 6); g.fillRect(8, -6, 1.2, 5); g.fillRect(11, -3, 3, 1.2)
    g.fillStyle = '#94a3b8'; g.fillRect(0, -5, 3, 2)
    shine(g, -5, -6, 20)
    part(g, 16, -6, 3, 7, '#475569', 1)
  },
  // de juguete: blanca y redondeada, empuñadura con manchas azules y boca roja
  toy(g) {
    part(g, -2, 0, 7, 11, '#f8fafc', 2.5)
    g.fillStyle = '#3b82f6'; g.fillRect(0, 3, 2.5, 2.5); g.fillRect(2, 7, 2, 2)
    guard(g, 5, 2)
    part(g, -7, -7, 22, 9, '#f8fafc', 4)
    g.fillStyle = '#ef4444'; g.fillRect(2, -6, 7, 1.6)
    g.fillStyle = '#60a5fa'; g.fillRect(-4, -3, 3, 3)
    shine(g, -5, -6, 18)
    part(g, 14, -8, 6, 11, '#ef4444', 3)
    g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(15.5, -6.5, 1.5, 6)
  },
  // gruesa, gris azulada con óxido y una franja amarilla
  rusty(g) {
    part(g, -4, 1, 8, 11, '#78350f', 1.5)
    g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(-2, 4, 3, 6)
    guard(g, 4, 3)
    part(g, -9, -8, 26, 10, '#64748b')
    g.fillStyle = 'rgba(180,83,9,0.75)'; g.fillRect(-7, -1, 6, 2); g.fillRect(9, -7, 4, 3); g.fillRect(13, -2, 3, 2)
    g.fillStyle = '#eab308'; g.fillRect(-3, -5, 15, 2); g.fillRect(5, -8, 2, 10)
    part(g, -2, -11, 6, 3, '#475569', 1)
    shine(g, -8, -7, 24)
    part(g, 17, -7, 3, 8, '#334155', 1)
  },
  // larga y blanca con un tubo de plasma azul que brilla
  rifle(g) {
    part(g, -2, 2, 6, 10, '#e2e8f0', 1.5)
    guard(g, 4, 3)
    part(g, -12, -7, 34, 10, '#f1f5f9', 2)
    part(g, -12, -5, 5, 8, '#cbd5e1', 1)
    glow(g, '#22d3ee', 10, () => part(g, -4, -5, 20, 5, '#22d3ee', 2))
    g.fillStyle = '#cffafe'; g.fillRect(-2, -4, 16, 1.4)
    shine(g, -10, -6, 30)
    part(g, 22, -6, 5, 8, '#0e7490', 1.5)
    glow(g, '#22d3ee', 8, () => { g.fillStyle = '#67e8f9'; g.fillRect(25, -4, 2, 4) })
  },
  // tres cañones oscuros con anillos morados que brillan
  triple(g) {
    part(g, -4, 5, 6, 9, '#e5e7eb', 1.5)
    part(g, -10, -9, 16, 16, '#e5e7eb', 2)
    g.fillStyle = '#1f2937'; g.fillRect(-7, -6, 3, 10)
    for (const yy of [-9, -3, 3]) {
      part(g, 5, yy, 16, 5, '#1f2937', 2)
      g.fillStyle = '#7e22ce'; g.fillRect(9, yy + 1.5, 6, 2)
      glow(g, '#c084fc', 8, () => part(g, 19, yy - 1, 4, 7, '#a855f7', 2))
    }
    shine(g, -9, -8, 14)
  },
  // lanzador grande blanco y negro con franjas amarillas, asa arriba y boca dorada
  nova(g) {
    part(g, -1, 5, 6, 9, '#e5e7eb', 1.5)
    g.fillStyle = '#facc15'; g.fillRect(0.5, 7, 3, 1.5)
    g.strokeStyle = INK; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-5, -9); g.lineTo(-5, -13); g.lineTo(9, -13); g.lineTo(9, -9); g.stroke()
    g.strokeStyle = '#94a3b8'; g.lineWidth = 1.6; g.stroke()
    part(g, -13, -9, 34, 14, '#f8fafc', 3)
    part(g, 3, -9, 6, 14, '#1f2937', 1)
    g.fillStyle = '#facc15'; g.fillRect(-10, -5, 10, 2); g.fillRect(12, -6, 6, 2); g.fillRect(14, 0, 4, 2)
    shine(g, -11, -8, 30)
    glow(g, '#facc15', 14, () => part(g, 20, -11, 8, 18, '#facc15', 3))
    g.fillStyle = '#78350f'; g.beginPath(); g.ellipse(25, -2, 1.8, 5.5, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#fef08a'; g.fillRect(21.5, -9, 1.5, 6)
  },
}

// --- dibujos de los enemigos (vista desde arriba, mirando hacia +x) ---
const designs = {
  // robot de mantenimiento con ruedas y pinzas; el ojo parpadea en rojo
  scrapbot(g, r, t, hit) {
    g.fillStyle = '#1f2937'
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(-r * 0.9, s * r * 0.75 - 4, r * 1.6, 8, 3); g.fill() } // orugas
    g.fillStyle = hit ? '#fecaca' : '#94a3b8'
    g.beginPath(); g.roundRect(-r * 0.8, -r * 0.7, r * 1.5, r * 1.4, 4); g.fill()
    g.strokeStyle = '#0f172a'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#f59e0b'; g.fillRect(-r * 0.6, -r * 0.5, 4, r) // franja amarilla
    // pinzas
    const open = 3 + Math.sin(t * 10) * 2
    g.strokeStyle = '#475569'; g.lineWidth = 3; g.lineCap = 'round'
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(r * 0.6, s * 4); g.lineTo(r * 1.25, s * (4 + open)); g.stroke() }
    g.lineCap = 'butt'
    g.fillStyle = Math.sin(t * 9) > -0.2 ? '#ef4444' : '#7f1d1d'
    g.beginPath(); g.arc(r * 0.35, 0, 3.2, 0, Math.PI * 2); g.fill()
  },
  // robot de carga: grande, lento y duro, con horquillas delante
  loader(g, r, t, hit) {
    g.fillStyle = '#1f2937'
    for (const s of [-1, 1]) { g.beginPath(); g.roundRect(-r, s * r * 0.8 - 6, r * 1.8, 12, 4); g.fill() }
    g.fillStyle = hit ? '#fecaca' : '#eab308'
    g.beginPath(); g.roundRect(-r * 0.85, -r * 0.75, r * 1.6, r * 1.5, 6); g.fill()
    g.strokeStyle = '#0f172a'; g.lineWidth = 2.5; g.stroke()
    g.fillStyle = '#111827'
    for (let k = 0; k < 3; k++) g.fillRect(-r * 0.6 + k * 9, -r * 0.6, 5, r * 1.2) // rejilla
    g.fillStyle = '#475569'
    for (const s of [-1, 1]) g.fillRect(r * 0.75, s * r * 0.4 - 3, r * 0.7, 6) // horquillas
    g.fillStyle = Math.sin(t * 6) > 0 ? '#ef4444' : '#7f1d1d'
    g.beginPath(); g.arc(r * 0.45, 0, 5, 0, Math.PI * 2); g.fill()
  },
  // torreta lenta que dispara desde lejos
  sentry(g, r, t, hit) {
    g.fillStyle = '#334155'
    for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + Math.PI; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - 0.2) * r * 1.2, Math.sin(a - 0.2) * r * 1.2); g.lineTo(Math.cos(a + 0.2) * r * 1.2, Math.sin(a + 0.2) * r * 1.2); g.fill() }
    g.fillStyle = hit ? '#fecaca' : '#cbd5e1'
    g.beginPath(); g.arc(0, 0, r * 0.8, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#0f172a'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#1e293b'; g.fillRect(r * 0.3, -3.5, r * 0.95, 7) // cañón
    g.fillStyle = Math.sin(t * 5) > 0 ? '#f43f5e' : '#881337'
    g.beginPath(); g.arc(0, 0, r * 0.32, 0, Math.PI * 2); g.fill()
  },
  // pequeño y rápido: bichito verde de tres ojos
  runner(g, r, t, hit) {
    g.strokeStyle = '#166534'; g.lineWidth = 2; g.lineCap = 'round'
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(t * 22 + i * 2) * 3
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-3 + i * 3, s * 5); g.lineTo(-4 + i * 3 + w, s * 12); g.stroke() }
    }
    g.lineCap = 'butt'
    const body = g.createRadialGradient(-2, -2, 1, 0, 0, r)
    body.addColorStop(0, hit ? '#fecaca' : '#bef264'); body.addColorStop(1, hit ? '#dc2626' : '#16a34a')
    g.fillStyle = body; circle(g, 0, 0, r); g.fill()
    for (const [ex, ey] of [[4, -4], [6, 0], [4, 4]]) { g.fillStyle = '#fff'; circle(g, ex, ey, 2.4); g.fill(); g.fillStyle = '#7f1d1d'; circle(g, ex + 0.7, ey, 1.2); g.fill() }
  },
  // mediano y lento: escarabajo naranja con caparazón
  brute(g, r, t, hit) {
    g.strokeStyle = '#7c2d12'; g.lineWidth = 3.5; g.lineCap = 'round'
    for (let i = 0; i < 3; i++) {
      const w = Math.sin(t * 9 + i * 2) * 4
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-6 + i * 6, s * 10); g.lineTo(-8 + i * 6 + w, s * 22); g.stroke() }
    }
    g.lineCap = 'butt'
    g.fillStyle = hit ? '#fecaca' : '#9a3412'
    g.beginPath(); g.ellipse(0, 0, r * 1.15, r, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = hit ? '#f87171' : '#f97316'
    g.beginPath(); g.ellipse(-3, -r * 0.45, r * 0.85, r * 0.45, 0, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.ellipse(-3, r * 0.45, r * 0.85, r * 0.45, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#431407'; circle(g, r * 0.95, 0, r * 0.45); g.fill()
    g.strokeStyle = '#fde68a'; g.lineWidth = 2.5
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(r * 1.2, s * 4); g.quadraticCurveTo(r * 1.7, s * 6, r * 1.6, s * 12); g.stroke() }
    g.fillStyle = '#facc15'; circle(g, r * 1.1, -4, 2.5); g.fill(); circle(g, r * 1.1, 4, 2.5); g.fill()
  },
  // grande y muy lento: titán morado con placas y un gran ojo
  titan(g, r, t, hit) {
    g.strokeStyle = '#3b0764'; g.lineWidth = 6; g.lineCap = 'round'
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4
      const w = Math.sin(t * 4 + i) * 6
      g.beginPath(); g.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); g.lineTo(Math.cos(a) * (r * 1.35 + w), Math.sin(a) * (r * 1.35 + w)); g.stroke()
    }
    g.lineCap = 'butt'
    const body = g.createRadialGradient(-r * 0.3, -r * 0.3, 2, 0, 0, r)
    body.addColorStop(0, hit ? '#fecaca' : '#c084fc'); body.addColorStop(1, hit ? '#b91c1c' : '#581c87')
    g.fillStyle = body; circle(g, 0, 0, r); g.fill()
    g.fillStyle = 'rgba(0,0,0,0.25)'
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; circle(g, Math.cos(a) * r * 0.65, Math.sin(a) * r * 0.65, r * 0.18); g.fill() }
    g.fillStyle = '#fef9c3'; circle(g, r * 0.35, 0, r * 0.38); g.fill()
    g.fillStyle = '#dc2626'; circle(g, r * 0.45, 0, r * 0.2); g.fill()
    g.fillStyle = '#000'; circle(g, r * 0.5, 0, r * 0.09); g.fill()
  },
}

// Escupidor: babosa verde con un saco de ácido; la boca se hincha antes de disparar
designs.spitter = (g, r, t, hit, e) => {
  const charge = e && e.cd < 0.5 ? 1 - Math.max(0, e.cd) / 0.5 : 0
  g.fillStyle = hit ? '#fecaca' : '#065f46'
  for (let i = 0; i < 4; i++) { const w = Math.sin(t * 6 + i) * 2; circle(g, -r * 0.9 - i * 4, w, r * (0.55 - i * 0.1)); g.fill() }
  const body = g.createRadialGradient(-2, -3, 1, 0, 0, r)
  body.addColorStop(0, hit ? '#fee2e2' : '#6ee7b7'); body.addColorStop(1, hit ? '#dc2626' : '#047857')
  g.fillStyle = body; circle(g, 0, 0, r); g.fill()
  g.fillStyle = `rgba(190,242,100,${0.6 + charge * 0.4})`; circle(g, -3, 0, r * 0.45 + charge * 3); g.fill()
  g.fillStyle = '#022c22'; g.beginPath(); g.ellipse(r * 0.8, 0, 3 + charge * 3, 4 + charge * 2, 0, 0, Math.PI * 2); g.fill()
  for (const s of [-1, 1]) { g.fillStyle = '#fff'; circle(g, r * 0.35, s * 5, 2.6); g.fill(); g.fillStyle = '#000'; circle(g, r * 0.45, s * 5, 1.2); g.fill() }
}
// Chispa: bola de metal con mecha encendida; parpadea cuando va a explotar
designs.bomber = (g, r, t, hit, e) => {
  const blink = e && e.fuse != null && Math.sin(t * 40) > 0
  g.strokeStyle = '#1f2937'; g.lineWidth = 2
  for (let i = 0; i < 4; i++) { const a = (i / 4) * Math.PI * 2 + t * 8; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6); g.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3); g.stroke() }
  g.fillStyle = blink || hit ? '#fecaca' : '#374151'; circle(g, 0, 0, r); g.fill()
  g.fillStyle = blink ? '#ef4444' : '#6b7280'; circle(g, -r * 0.3, -r * 0.3, r * 0.35); g.fill()
  g.fillStyle = '#facc15'; circle(g, r * 0.9, 0, 3 + Math.sin(t * 30) * 1.2); g.fill()
  g.fillStyle = '#fff7ed'; circle(g, r * 0.9, 0, 1.5); g.fill()
}

export function drawEnemy(g, e, x, y, t) {
  const T = ENEMIES[e.type]
  g.save()
  g.translate(x, y)
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.beginPath(); g.ellipse(3, 5, T.r * 1.1, T.r * 0.85, 0, 0, Math.PI * 2); g.fill()
  g.rotate(e.a)
  designs[e.type](g, T.r, t + e.t, e.hit > 0, e)
  g.restore()
  if (e.hp < e.max) {
    const w = Math.max(24, T.r * 2)
    g.fillStyle = 'rgba(15,23,42,0.8)'; rr(g, x - w / 2, y - T.r - 12, w, 5, 2); g.fill()
    g.fillStyle = '#ef4444'; rr(g, x - w / 2, y - T.r - 12, w * Math.max(0, e.hp / e.max), 5, 2); g.fill()
  }
}

export function drawBullet(g, x, y, a, color, size = 1) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.fillStyle = color
  g.shadowColor = color
  g.shadowBlur = 8
  rr(g, -8 * size, -2 * size, 16 * size, 4 * size, 2 * size); g.fill()
  g.restore()
}

// Disparo enemigo: bola brillante
export function drawOrb(g, x, y, r, color) {
  g.save()
  g.fillStyle = color
  g.shadowColor = color
  g.shadowBlur = 12
  circle(g, x, y, r); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.7)'; circle(g, x - r * 0.3, y - r * 0.3, r * 0.35); g.fill()
  g.restore()
}

// Cristal lunar (se recoge para ganar monedas)
export function drawCrystal(g, x, y, t) {
  g.save()
  g.translate(x, y)
  g.fillStyle = 'rgba(0,0,0,0.2)'
  g.beginPath(); g.ellipse(3, 5, 10, 6, 0, 0, Math.PI * 2); g.fill()
  const glow = 0.5 + 0.5 * Math.sin(t * 4 + x)
  g.fillStyle = `rgba(103,232,249,${0.25 + glow * 0.25})`
  circle(g, 0, 0, 16); g.fill()
  for (const [dx, h, c] of [[-5, 14, '#22d3ee'], [0, 20, '#67e8f9'], [6, 12, '#06b6d4']]) {
    g.fillStyle = c
    g.beginPath(); g.moveTo(dx, -h); g.lineTo(dx + 4, 2); g.lineTo(dx, 5); g.lineTo(dx - 4, 2); g.closePath(); g.fill()
  }
  g.restore()
}

// Cofre del tesoro (abierto = ya cogido)
export function drawChest(g, x, y, t, open) {
  g.save()
  g.translate(x, y)
  g.fillStyle = 'rgba(0,0,0,0.3)'; rr(g, -18, -8, 40, 30, 6); g.fill()
  g.fillStyle = '#92400e'; rr(g, -20, -12, 40, 28, 5); g.fill()
  g.fillStyle = '#b45309'; rr(g, -20, -12, 40, open ? 6 : 12, 5); g.fill()
  g.fillStyle = '#facc15'; g.fillRect(-20, -2, 40, 3); g.fillRect(-3, -12, 6, 28)
  g.fillStyle = '#fde68a'; rr(g, -4, -3, 8, 7, 2); g.fill()
  if (!open) {
    const p = 0.5 + 0.5 * Math.sin(t * 3)
    g.strokeStyle = `rgba(250,204,21,${0.3 + p * 0.4})`; g.lineWidth = 2
    rr(g, -25, -17, 50, 38, 9); g.stroke()
  } else {
    g.fillStyle = '#facc15'; for (const [cx, cy] of [[-8, -10], [0, -14], [8, -10]]) { circle(g, cx, cy, 3); g.fill() }
  }
  g.restore()
}
