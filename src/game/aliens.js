// Enemigos (5 tipos) y armas para defenderte. Las balas son ilimitadas pero se disparan
// despacio: cada bala cuenta.

// Armas (ranura de arma). dmg = daño por bala, rate = disparos/s, shots = balas por disparo, spread = apertura (rad)
export const WEAPONS = [
  { id: 'none', name: 'Sin arma', dmg: 0, rate: 0, shots: 0, spread: 0, speed: 0, cost: 0 },
  { id: 'pistol', name: 'Pistola láser', dmg: 1, rate: 1.2, shots: 1, spread: 0, speed: 700, cost: 250, color: '#f87171' },
  { id: 'rifle', name: 'Rifle de plasma', dmg: 1.5, rate: 1.5, shots: 1, spread: 0, speed: 850, cost: 3500, color: '#38bdf8' },
  { id: 'triple', name: 'Blaster triple', dmg: 1.5, rate: 1.3, shots: 3, spread: 0.2, speed: 800, cost: 45000, color: '#a3e635' },
  { id: 'ray', name: 'Cañón de rayos', dmg: 3, rate: 1.6, shots: 1, spread: 0, speed: 1050, cost: 600000, pierce: true, color: '#e879f9' },
  { id: 'nova', name: 'Lanzador nova', dmg: 4, rate: 1.8, shots: 3, spread: 0.3, speed: 950, cost: 9000000, pierce: true, color: '#facc15' },
  // de las lunas siguientes (moon = luna desde la que se venden): los enemigos allí aguantan más
  // Luna Glacial: heat = rompe la armadura de hielo (los cristálidos solo reciben el 35 % de las demás);
  // freeze = s que deja lento al bicho; splash = daño en área al tocar; life = alcance (s de vuelo)
  { id: 'flamer', name: 'Lanzallamas', dmg: 2.6, rate: 9, shots: 1, spread: 0.12, speed: 560, cost: 7e8, pierce: true, color: '#fb923c', moon: 1, heat: true, life: 0.42, perk: 'Corto alcance; derrite la armadura de hielo' },
  { id: 'icicle', name: 'Cañón de carámbanos', dmg: 8, rate: 2, shots: 2, spread: 0.08, speed: 1150, cost: 3e9, pierce: true, color: '#a5f3fc', moon: 1, freeze: 1.4, perk: 'Atraviesa y deja lentos a los bichos' },
  { id: 'storm', name: 'Granada de deshielo', dmg: 8, rate: 2.2, shots: 3, spread: 0.25, speed: 900, cost: 1.2e10, color: '#f97316', moon: 1, heat: true, splash: 70, perk: 'Explota en área y derrite la armadura de hielo' },
  { id: 'quasar', name: 'Cañón cuásar', dmg: 12, rate: 2.5, shots: 5, spread: 0.35, speed: 1200, cost: 2e11, pierce: true, color: '#f472b6', moon: 2 },
  // Luna Volcánica: cold = frío (el doble de daño a los bichos de fuego y enfría al Gólem de magma y al Titán)
  { id: 'cryo', name: 'Cañón criogénico', dmg: 14, rate: 2.4, shots: 3, spread: 0.18, speed: 1150, cost: 7e11, pierce: true, color: '#67e8f9', moon: 2, cold: true, freeze: 1.2, needHeart: true, perk: 'Congela: el doble de daño a los bichos de fuego y enfría al Gólem y al Titán. Pide el Corazón Glacial' },
  { id: 'shotgun', name: 'Escopeta de obsidiana', dmg: 12, rate: 1.6, shots: 9, spread: 0.6, speed: 1000, life: 0.45, cost: 2.6e12, color: '#c4b5fd', moon: 2, perk: 'Nueve perdigones de corto alcance: destroza de cerca' },
  { id: 'mortar', name: 'Mortero de agua', dmg: 24, rate: 2.2, shots: 2, spread: 0.2, speed: 900, cost: 8e12, color: '#38bdf8', moon: 2, cold: true, splash: 80, perk: 'Bombas de agua que explotan en área, enfrían y hacen el doble a los bichos de fuego' },
  { id: 'pulsar', name: 'Lanza púlsar', dmg: 20, rate: 2.8, shots: 5, spread: 0.32, speed: 1300, cost: 1.4e13, pierce: true, color: '#facc15', moon: 3 },
  { id: 'nebulon', name: 'Desintegrador nebular', dmg: 34, rate: 3, shots: 6, spread: 0.4, speed: 1350, cost: 1e15, pierce: true, color: '#34d399', moon: 4 },
  { id: 'supernova', name: 'Cañón supernova', dmg: 58, rate: 3.2, shots: 7, spread: 0.45, speed: 1400, cost: 7e16, pierce: true, color: '#fb7185', moon: 5 },
]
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
  // desde la segunda luna: se para, carga y embiste en línea recta
  ravager: { name: 'Devastador', hp: 7, dmg: 30, hitCd: 0.8, v: 120, r: 20, coins: 55, charger: true },
  // robots averiados de la estación abandonada
  scrapbot: { name: 'Robot averiado', hp: 2, dmg: 18, hitCd: 0.7, v: 150, r: 13, coins: 14 },
  loader: { name: 'Robot de carga', hp: 9, dmg: 36, hitCd: 1.1, v: 62, r: 24, coins: 70 },
  sentry: { name: 'Centinela', hp: 4, dmg: 12, hitCd: 0.9, v: 55, r: 16, coins: 30, ranged: true },
  // Luna Glacial. chill = frío que te quita al tocarte (también con escudo: el frío no es daño)
  frostling: { name: 'Escarchito', hp: 2, dmg: 12, hitCd: 0.7, v: 175, r: 12, coins: 18, chill: 24 },
  // se desliza sobre el hielo: se para, apunta y sale disparada en línea recta (no puede girar)
  seal: { name: 'Foca de hielo', hp: 4, dmg: 26, hitCd: 0.8, v: 80, r: 16, coins: 32, charger: true, chargeV: 760, chill: 10 },
  // armadura de hielo: solo recibe el 35 % del daño si el arma no es de calor; al morir revienta en escarcha
  crystalid: { name: 'Cristálido', hp: 6, dmg: 24, hitCd: 1, v: 68, r: 19, coins: 48, armor: 0.35, burst: 34 },
  // casi invisible en la ventisca: de lejos solo se ve su sombra
  moth: { name: 'Polilla de nieve', hp: 1.5, dmg: 14, hitCd: 0.6, v: 215, r: 10, coins: 22, hidden: true, chill: 12 },
  // los de la Luna Glacial sustituyen a TODOS los de la primera luna y son más duros que ellos
  // (en vez del bruto) yeti: aguanta mucho, pega fuerte y te enfría
  yeti: { name: 'Yeti', hp: 6, dmg: 40, hitCd: 0.9, v: 110, r: 21, coins: 40, chill: 16 },
  // (en vez del escupidor) escupe bolas de hielo que te enfrían; dispara más a menudo que el escupidor
  icespitter: { name: 'Escupehielo', hp: 3, dmg: 14, hitCd: 0.8, v: 125, r: 14, coins: 26, ranged: true, shotCd: 1.6, shotV: 380, shotColor: '#7dd3fc', shotChill: 14 },
  // (en vez de la chispa) bola de escarcha que rueda hacia ti y revienta: daña y te deja helado
  shardbomb: { name: 'Bola de escarcha', hp: 1.5, dmg: 0, hitCd: 9, v: 285, r: 12, coins: 18, bomb: true, chill: 45 },
  // (en vez del titán) gigante con armadura de hielo: al morir revienta en escarcha
  frostgiant: { name: 'Gigante de hielo', hp: 18, dmg: 60, hitCd: 1.1, v: 52, r: 32, coins: 150, armor: 0.5, chill: 22, burst: 40 },
  // Luna Volcánica. fire = bicho de fuego (el frío le hace el doble) · burn = calor que te da al tocarte
  // salamandra de fuego: rápida, deja un rastro de fuego que quema
  firesal: { name: 'Salamandra de fuego', hp: 3, dmg: 16, hitCd: 0.7, v: 190, r: 12, coins: 26, fire: true, burn: 14, trail: true },
  // gólem de magma: lento y casi invulnerable; enfríalo (arma de frío) y se vuelve piedra: entonces se rompe. Si lo golpeas caliente salpica lava
  golem: { name: 'Gólem de magma', hp: 16, dmg: 55, hitCd: 1.2, v: 46, r: 28, coins: 140, fire: true, burn: 20, armor: 0.25, golem: true },
  // murciélago de ceniza: débil y rapidísimo; salen en enjambre
  ashbat: { name: 'Murciélago de ceniza', hp: 1, dmg: 9, hitCd: 0.5, v: 260, r: 9, coins: 9, fire: true, swarm: 4 },
  // escarabajo bomba: corre hacia tus robots, se les pega y explota (los deja parados); si no hay, a por ti
  beetle: { name: 'Escarabajo bomba', hp: 2, dmg: 0, hitCd: 9, v: 240, r: 11, coins: 20, bomb: true, fire: true, robotBomb: true },
  // escupefuego (en vez del escupidor): bolas de lava que te calientan
  lavaspitter: { name: 'Escupefuego', hp: 3.5, dmg: 15, hitCd: 0.8, v: 120, r: 14, coins: 30, ranged: true, shotCd: 1.7, shotV: 360, shotColor: '#f97316', fire: true, burn: 10 },
}
// Luna Glacial: qué sale en lugar de cada bicho de la primera luna (cuevas y refuerzos de los jefes)
export const ICE_SWAP = { runner: 'frostling', brute: 'yeti', titan: 'frostgiant', spitter: 'icespitter', bomber: 'shardbomb', ravager: 'seal' }
export const iceType = (type, moon) => (moon === 1 ? ICE_SWAP[type] ?? type : type)

// Dificultad según cuántos jugadores hay en la partida (solo los bichos y los jefes; la economía no
// cambia): con 2 los enemigos aguantan ×1,75, con 3 ×2,5… y pegan un 25 % más por cada jugador de más
export const partyHp = (n = 1) => 1 + 0.75 * Math.max(0, n - 1)
export const partyDmg = (n = 1) => 1 + 0.25 * Math.max(0, n - 1)

// Cuánto más aguantan los enemigos en cada luna. Sigue a las armas que se venden allí (cada luna trae
// un arma ~2 veces más fuerte): al llegar a una luna, con el arma de la anterior, cuesta; con la mejor
// de esa luna vuelve a ir bien. Desde la luna 6 ya no hay armas nuevas y crece más despacio (×1,6).
const MOON_K = [1, 7, 16, 34, 70, 140]
export const moonK = (m = 0) => MOON_K[Math.min(m, 5)] * 1.6 ** Math.max(0, m - 5)
// Y cuánto más pegan (todo lo que hace daño): +12 % por luna
export const moonDmg = (m = 0) => 1 + 0.12 * m

// Crea un enemigo del tipo dado (más vida en lunas avanzadas y con más jugadores)
export function makeEnemy(type, x, y, moonLv = 0, party = 1) {
  const T = ENEMIES[type]
  const hp = T.hp * 1.4 * moonK(moonLv) * partyHp(party)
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

// Arma vista desde arriba, apuntando hacia +x (el origen es la empuñadura).
// fire = 0…1: acaba de disparar (retroceso y fogonazo en la boca). Cada arma tiene su forma y su gracia.
const poly2 = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
const glow = (g, x, y, r, col, a = 1) => {
  const gr = g.createRadialGradient(x, y, 0, x, y, r)
  gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)')
  g.globalAlpha *= a; g.fillStyle = gr; circle(g, x, y, r); g.fill(); g.globalAlpha /= a
}
const DARK = '#1e293b', MID = '#475569', LIGHT = '#94a3b8', EDGE = '#0f172a'
const body = (g, x, y, w, h, r, col = DARK) => { rr(g, x, y, w, h, r); g.fillStyle = col; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.2; g.stroke() }
const WDRAW = {
  // pistola de rayos retro: cuerpo redondo, aletas y bombilla roja
  pistol(g, t, c) {
    body(g, -4, -3, 9, 6, 2)
    body(g, 1, -5, 12, 10, 5, '#b91c1c')
    g.fillStyle = '#fecaca'; rr(g, 3, -4, 7, 2.5, 1); g.fill()
    for (const s of [-1, 1]) { poly2(g, [[4, s * 5], [9, s * 8.5], [11, s * 5]]); g.fillStyle = '#7f1d1d'; g.fill() }
    body(g, 12, -2, 5, 4, 1.5, MID)
    glow(g, 17, 0, 5, c, 0.6 + 0.4 * Math.sin(t * 6)); g.fillStyle = c; circle(g, 17, 0, 2); g.fill()
    return 18
  },
  // rifle de plasma: largo y fino, con mira y ranuras que brillan
  rifle(g, t, c) {
    body(g, -8, -3, 8, 6, 2, MID)
    body(g, -1, -3.5, 22, 7, 2.5)
    body(g, 4, -6, 9, 3, 1.5, MID); g.fillStyle = c; g.fillRect(11, -5.5, 2, 2) // mira
    for (let k = 0; k < 4; k++) { g.fillStyle = c; g.globalAlpha = 0.5 + 0.5 * Math.sin(t * 8 - k); g.fillRect(3 + k * 4, 0.5, 2.5, 1.8); g.globalAlpha = 1 }
    body(g, 20, -1.8, 7, 3.6, 1.5, LIGHT)
    return 27
  },
  // blaster triple: tres cañones en abanico y un tambor que gira
  triple(g, t, c) {
    for (const s of [-1, 0, 1]) { g.save(); g.rotate(s * 0.14); body(g, 4, -1.6, 17, 3.2, 1.5, s ? MID : DARK); g.fillStyle = c; g.fillRect(19, -1.2, 2.5, 2.4); g.restore() }
    body(g, -5, -6, 12, 12, 4, '#3f6212')
    g.save(); g.translate(1, 0); g.rotate(t * 3)
    for (let k = 0; k < 6; k++) { g.rotate(Math.PI / 3); g.fillStyle = '#d9f99d'; circle(g, 3, 0, 1.3); g.fill() }
    g.restore()
    return 21
  },
  // cañón de rayos: bobinas que se encienden en cadena
  ray(g, t, c) {
    body(g, -6, -4, 10, 8, 3)
    body(g, 2, -3, 22, 6, 2, MID)
    for (let k = 0; k < 4; k++) {
      const on = 0.35 + 0.65 * Math.max(0, Math.sin(t * 10 - k * 1.2))
      g.fillStyle = '#581c87'; rr(g, 5 + k * 4.5, -6, 3, 12, 1.5); g.fill()
      g.fillStyle = c; g.globalAlpha = on; rr(g, 5.5 + k * 4.5, -5.5, 2, 11, 1); g.fill(); g.globalAlpha = 1
    }
    glow(g, 25, 0, 6, c, 0.7); g.fillStyle = '#fff'; circle(g, 24, 0, 1.6); g.fill()
    return 25
  },
  // lanzador nova: robusto y dorado, con una estrella que gira dentro
  nova(g, t, c) {
    body(g, -6, -5, 12, 10, 3)
    body(g, 2, -6.5, 24, 13, 5, '#a16207')
    g.fillStyle = '#fde68a'; rr(g, 4, -5.5, 20, 3, 1.5); g.fill()
    g.save(); g.translate(12, 1.5); g.rotate(t * 2.5)
    poly2(g, Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 1.8 : 4.5, a = (i / 10) * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r] }))
    g.fillStyle = c; g.fill(); g.restore()
    for (const s of [-1, 1]) body(g, 22, s * 3 - 1.5, 7, 3, 1.5, MID)
    return 28
  },
  // lanzallamas: depósito rojo con manguera y llama piloto que baila
  flamer(g, t, c) {
    body(g, -8, 3, 16, 8, 4, '#b91c1c'); g.fillStyle = '#fca5a5'; g.fillRect(-6, 4.5, 12, 1.5)
    g.strokeStyle = EDGE; g.lineWidth = 2; g.beginPath(); g.moveTo(-2, 3); g.quadraticCurveTo(2, 0, 6, 0); g.stroke()
    body(g, -3, -3, 14, 6, 2)
    body(g, 10, -2.5, 12, 5, 1.5, MID)
    poly2(g, [[21, -2.5], [26, -4.5], [26, 4.5], [21, 2.5]]); g.fillStyle = LIGHT; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1; g.stroke()
    const f = 0.7 + 0.3 * Math.sin(t * 25) * Math.sin(t * 13)
    glow(g, 28, 0, 7 * f, '#fdba74', 0.9); g.fillStyle = c; circle(g, 27.5, 0, 2.5 * f); g.fill()
    return 28
  },
  // cañón de carámbanos: cuerpo de hielo con púas de cristal
  icicle(g, t, c) {
    body(g, -6, -4, 10, 8, 3, '#0c4a6e')
    poly2(g, [[0, -6], [22, -3.5], [34, 0], [22, 3.5], [0, 6]]); g.fillStyle = '#bae6fd'; g.fill(); g.strokeStyle = '#0369a1'; g.lineWidth = 1.2; g.stroke()
    g.fillStyle = 'rgba(255,255,255,0.8)'; poly2(g, [[3, -4], [20, -2.5], [20, -1], [3, -2]]); g.fill()
    for (const [x, s] of [[6, -1], [12, 1], [17, -1]]) { poly2(g, [[x, s * 4], [x + 3, s * 10], [x + 5, s * 3.5]]); g.fillStyle = c; g.fill() }
    glow(g, 33, 0, 5, '#e0f2fe', 0.5 + 0.5 * Math.sin(t * 4))
    return 34
  },
  // granada de deshielo: tambor de granadas naranjas que gira y boca ancha
  storm(g, t, c) {
    body(g, -7, -4, 10, 8, 3)
    body(g, 12, -4.5, 18, 9, 3, MID); g.fillStyle = EDGE; circle(g, 30, 0, 3.5); g.fill()
    g.save(); g.translate(7, 0); g.rotate(t * 1.5)
    g.fillStyle = DARK; circle(g, 0, 0, 8); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.2; g.stroke()
    for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.fillStyle = c; circle(g, Math.cos(a) * 5, Math.sin(a) * 5, 2.2); g.fill() }
    g.restore()
    return 31
  },
  // cañón criogénico: depósito de frío con escarcha que sale por la boca
  cryo(g, t, c) {
    body(g, -6, -4.5, 12, 9, 3)
    body(g, 4, -5, 22, 10, 4, '#0e7490')
    g.fillStyle = '#e0f2fe'; for (let k = 0; k < 3; k++) { circle(g, 9 + k * 7, 0, 2.2); g.fill() }
    body(g, 26, -3, 10, 6, 2, MID)
    glow(g, 38, 0, 7 + Math.sin(t * 6), c, 0.7)
    return 37
  },
  // escopeta de obsidiana: dos cañones negros con vetas violetas
  shotgun(g, t, c) {
    body(g, -6, -4.5, 12, 9, 3, '#57534e')
    body(g, 4, -5, 28, 4.5, 2, '#1c1917'); body(g, 4, 0.5, 28, 4.5, 2, '#1c1917')
    g.strokeStyle = c; g.lineWidth = 1; g.beginPath(); g.moveTo(8, -3); g.lineTo(20, -2); g.moveTo(12, 3); g.lineTo(26, 2); g.stroke()
    return 32
  },
  // mortero de agua: tubo ancho con un depósito de agua que se mueve
  mortar(g, t, c) {
    body(g, -6, -4.5, 12, 9, 3)
    body(g, 4, -6.5, 24, 13, 5, '#1e3a8a')
    g.fillStyle = c; g.globalAlpha = 0.8; circle(g, 12, 0, 4.5 + Math.sin(t * 5) * 0.8); g.fill(); g.globalAlpha = 1
    body(g, 26, -5.5, 6, 11, 2, MID)
    return 32
  },
  // cañón cuásar: anillo con una partícula que orbita el cañón
  quasar(g, t, c) {
    body(g, -6, -4.5, 12, 9, 3)
    body(g, 4, -3.5, 26, 7, 3, '#831843')
    g.fillStyle = '#fbcfe8'; g.fillRect(6, -2.5, 20, 1.5)
    g.strokeStyle = c; g.lineWidth = 1.5; g.beginPath(); g.ellipse(16, 0, 9, 6.5, 0, 0, Math.PI * 2); g.stroke()
    const a = t * 5, ox = 16 + Math.cos(a) * 9, oy = Math.sin(a) * 6.5
    glow(g, ox, oy, 5, c, 0.9); g.fillStyle = '#fff'; circle(g, ox, oy, 1.6); g.fill()
    glow(g, 31, 0, 4, c, 0.7)
    return 31
  },
  // lanza púlsar: muy larga, con ondas de luz que corren hacia la punta
  pulsar(g, t, c) {
    body(g, -8, -4, 12, 8, 3)
    body(g, 2, -2.5, 30, 5, 2, MID)
    poly2(g, [[31, -5], [40, 0], [31, 5]]); g.fillStyle = '#fef08a'; g.fill(); g.strokeStyle = '#a16207'; g.lineWidth = 1; g.stroke()
    for (let k = 0; k < 3; k++) { const f = (t * 1.6 + k / 3) % 1, x = 4 + f * 27; g.fillStyle = c; g.globalAlpha = Math.sin(f * Math.PI); rr(g, x, -4, 2.5, 8, 1); g.fill(); g.globalAlpha = 1 }
    for (const s of [-1, 1]) { poly2(g, [[-2, s * 4], [-9, s * 10], [3, s * 4]]); g.fillStyle = '#a16207'; g.fill() }
    return 40
  },
  // desintegrador nebular: una nube verde que se arremolina en una esfera
  nebulon(g, t, c) {
    body(g, -8, -5, 12, 10, 3)
    body(g, 16, -3, 18, 6, 2, MID)
    for (const s of [-1, 1]) body(g, 18, s * 6 - 1.5, 13, 3, 1.5, DARK)
    g.save(); g.translate(10, 0)
    g.fillStyle = '#064e3b'; circle(g, 0, 0, 8.5); g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1.2; g.stroke()
    g.rotate(t * 2)
    for (let k = 0; k < 3; k++) { g.rotate((Math.PI * 2) / 3); g.fillStyle = c; g.globalAlpha = 0.55; g.beginPath(); g.ellipse(2.5, 0, 4.5, 2.2, 0.6, 0, Math.PI * 2); g.fill() }
    g.globalAlpha = 1; g.fillStyle = '#d1fae5'; circle(g, 0, 0, 1.8); g.fill()
    g.restore()
    glow(g, 35, 0, 5, c, 0.7)
    return 35
  },
  // cañón supernova: el más gordo, con un sol que late dentro de un anillo que gira y aletas
  supernova(g, t, c) {
    for (const s of [-1, 1]) { poly2(g, [[-4, s * 5], [-12, s * 14], [6, s * 7]]); g.fillStyle = '#9f1239'; g.fill(); g.strokeStyle = EDGE; g.lineWidth = 1; g.stroke() }
    body(g, -8, -6, 14, 12, 4)
    body(g, 4, -7, 30, 14, 6, '#881337')
    body(g, 30, -4, 9, 8, 2, MID)
    const pu = 0.5 + 0.5 * Math.sin(t * 7)
    glow(g, 16, 0, 11, c, 0.5 + 0.4 * pu)
    g.fillStyle = '#fff1f2'; circle(g, 16, 0, 3 + pu * 1.2); g.fill()
    g.save(); g.translate(16, 0); g.rotate(t * 3)
    g.strokeStyle = c; g.lineWidth = 1.5; g.setLineDash([3, 2.5]); circle(g, 0, 0, 6.5); g.stroke(); g.setLineDash([])
    g.restore()
    glow(g, 40, 0, 6, c, 0.8)
    return 40
  },
}
// Cómo se agarra cada arma: fore = distancia (desde la empuñadura) a la que va la mano de delante;
// one = se lleva con las dos manos juntas en la empuñadura y los brazos estirados (pistola)
export const GRIP = { pistol: { fore: 0, one: true }, rifle: { fore: 13 }, triple: { fore: 9 }, ray: { fore: 12 }, nova: { fore: 14 }, flamer: { fore: 12 }, icicle: { fore: 15 }, storm: { fore: 16 }, quasar: { fore: 15 }, cryo: { fore: 15 }, shotgun: { fore: 14 }, mortar: { fore: 14 }, pulsar: { fore: 17 }, nebulon: { fore: 19 }, supernova: { fore: 21 } }
export function drawWeapon(g, id, x, y, a, k = 1, fire = 0) {
  if (id === 'none') return
  const w = WEAPONS.find((q) => q.id === id), d = WDRAW[id]
  if (!w || !d) return
  const t = performance.now() / 1000
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(k, k)
  g.translate(-3 * fire, 0) // retroceso
  g.lineJoin = 'round'
  // sombra en el suelo
  g.save(); g.translate(2, 3); g.globalAlpha = 0.22; g.fillStyle = '#000'; rr(g, -6, -4, 36, 8, 4); g.fill(); g.restore()
  const tip = d(g, t, w.color)
  // fogonazo al disparar
  if (fire > 0) {
    glow(g, tip + 4, 0, 6 + 10 * fire, w.color, fire)
    g.globalAlpha = fire; g.fillStyle = '#fff'
    poly2(g, [[tip, -2], [tip + 6 + 8 * fire, 0], [tip, 2]]); g.fill()
    g.globalAlpha = 1
  }
  g.restore()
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

// ---- Luna Glacial
// Escarchito: bolita de pelo blanco con cuernos de hielo y vaho azul
designs.frostling = (g, r, t, hit) => {
  g.fillStyle = 'rgba(186,230,253,0.35)'; circle(g, r * 1.1 + Math.sin(t * 6) * 2, 0, r * 0.45); g.fill() // vaho
  g.fillStyle = hit ? '#fecaca' : '#f8fafc'
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; circle(g, Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, r * 0.38); g.fill() } // pelo
  g.fillStyle = hit ? '#fee2e2' : '#e2e8f0'; circle(g, 0, 0, r * 0.85); g.fill()
  g.fillStyle = '#7dd3fc'
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(r * 0.2, s * r * 0.45); g.lineTo(r * 0.1, s * r * 1.15); g.lineTo(r * 0.5, s * r * 0.5); g.closePath(); g.fill() }
  for (const s of [-1, 1]) { g.fillStyle = '#0c4a6e'; circle(g, r * 0.45, s * r * 0.25, 2.2); g.fill() }
}
// Foca de hielo: cuerpo gris azulado alargado con aletas; en la embestida deja estela de escarcha
designs.seal = (g, r, t, hit, e) => {
  const charging = e?.charge === 'wind', dashing = e?.charge === 'dash'
  if (dashing) for (let i = 1; i <= 4; i++) { g.fillStyle = `rgba(224,242,254,${0.4 - i * 0.08})`; g.beginPath(); g.ellipse(-r * 0.9 * i, 0, r * 0.7, r * 0.45, 0, 0, Math.PI * 2); g.fill() }
  g.fillStyle = hit ? '#fecaca' : '#475569'
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-r * 0.1, s * r * 0.7, r * 0.45, r * 0.16, s * 0.6, 0, Math.PI * 2); g.fill() }
  g.beginPath(); g.moveTo(-r * 1.4, -r * 0.35); g.lineTo(-r * 1.7, 0); g.lineTo(-r * 1.4, r * 0.35); g.closePath(); g.fill()
  const body = g.createLinearGradient(0, -r * 0.6, 0, r * 0.6)
  body.addColorStop(0, hit ? '#fee2e2' : '#94a3b8'); body.addColorStop(1, hit ? '#dc2626' : '#334155')
  g.fillStyle = body; g.beginPath(); g.ellipse(0, 0, r * 1.35, r * 0.62, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(15,23,42,0.35)'; for (const [x, y] of [[-r * 0.5, -r * 0.2], [-r * 0.1, r * 0.25], [r * 0.3, -r * 0.15]]) { circle(g, x, y, r * 0.1); g.fill() }
  g.fillStyle = charging ? '#ef4444' : '#0f172a'; for (const s of [-1, 1]) { circle(g, r * 0.95, s * r * 0.22, 2.4); g.fill() }
  g.strokeStyle = '#e2e8f0'; g.lineWidth = 1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(r * 1.2, s * 2); g.lineTo(r * 1.6, s * 6); g.stroke() }
}
// Yeti: bola de pelo blanco con brazos largos, cara azul y colmillos
designs.yeti = (g, r, t, hit) => {
  const sw = Math.sin(t * 7) * 0.35
  g.fillStyle = hit ? '#fecaca' : '#e2e8f0'
  for (const s of [-1, 1]) { g.save(); g.rotate(s * (0.9 + sw * s)); g.beginPath(); g.ellipse(r * 0.7, 0, r * 0.65, r * 0.26, 0, 0, Math.PI * 2); g.fill(); g.restore() }
  g.fillStyle = hit ? '#fee2e2' : '#f8fafc'
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; circle(g, Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.75, r * 0.36); g.fill() }
  circle(g, 0, 0, r * 0.85); g.fill()
  g.fillStyle = '#7dd3fc'; g.beginPath(); g.ellipse(r * 0.45, 0, r * 0.38, r * 0.48, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#0c4a6e'; for (const s of [-1, 1]) { circle(g, r * 0.55, s * r * 0.2, 2.6); g.fill() }
  g.fillStyle = '#fff'; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(r * 0.72, s * r * 0.12); g.lineTo(r * 0.98, s * r * 0.18); g.lineTo(r * 0.75, s * r * 0.26); g.closePath(); g.fill() }
}
// Escupehielo: caracol de hielo con una boca-cañón que se carga de azul antes de disparar
designs.icespitter = (g, r, t, hit, e) => {
  const charge = e ? Math.max(0, 1 - Math.max(0, e.cd) / 0.6) : 0
  g.fillStyle = hit ? '#fecaca' : '#64748b'; g.beginPath(); g.ellipse(-r * 0.2, 0, r * 0.95, r * 0.75, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#bae6fd'; g.lineWidth = 2.5
  g.beginPath(); for (let i = 0; i <= 24; i++) { const a = i * 0.45, rr = r * 0.12 + i * r * 0.028; g[i ? 'lineTo' : 'moveTo'](-r * 0.25 + Math.cos(a) * rr, Math.sin(a) * rr) } g.stroke()
  g.fillStyle = hit ? '#fee2e2' : '#94a3b8'; g.fillRect(r * 0.3, -r * 0.28, r * 0.85, r * 0.56)
  g.fillStyle = `rgba(125,211,252,${0.4 + charge * 0.6})`; circle(g, r * 1.15, 0, r * (0.22 + charge * 0.18)); g.fill()
  g.fillStyle = '#0f172a'; for (const s of [-1, 1]) { circle(g, r * 0.35, s * r * 0.55, 2.2); g.fill() }
}
// Bola de escarcha: bola de nieve con pinchos de hielo que rueda; parpadea antes de reventar
designs.shardbomb = (g, r, t, hit, e) => {
  const fuse = e?.fuse != null, blink = fuse && Math.floor(t * 20) % 2
  g.save(); g.rotate(t * 9)
  g.fillStyle = '#7dd3fc'
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a - 0.2) * r * 0.8, Math.sin(a - 0.2) * r * 0.8); g.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.35); g.lineTo(Math.cos(a + 0.2) * r * 0.8, Math.sin(a + 0.2) * r * 0.8); g.closePath(); g.fill() }
  g.fillStyle = hit || blink ? '#ffffff' : '#e0f2fe'; circle(g, 0, 0, r * 0.9); g.fill()
  g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.stroke()
  g.restore()
  g.fillStyle = fuse ? '#ef4444' : '#0369a1'; for (const s of [-1, 1]) { circle(g, r * 0.35, s * r * 0.25, 2.2); g.fill() }
}
// Gigante de hielo: coloso de bloques de hielo con un núcleo azul y hombreras de escarcha
designs.frostgiant = (g, r, t, hit) => {
  const sw = Math.sin(t * 3) * 0.2
  g.fillStyle = hit ? '#fecaca' : '#0369a1'
  for (const s of [-1, 1]) { g.save(); g.rotate(s * (1.05 + sw * s)); g.fillRect(r * 0.5, -r * 0.22, r * 0.8, r * 0.44); g.fillStyle = hit ? '#fee2e2' : '#bae6fd'; g.fillRect(r * 1.15, -r * 0.3, r * 0.35, r * 0.6); g.fillStyle = hit ? '#fecaca' : '#0369a1'; g.restore() }
  g.fillStyle = hit ? '#fee2e2' : '#7dd3fc'
  g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2, rr = r * (i % 2 ? 0.95 : 0.8); g[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr) } g.closePath(); g.fill()
  g.strokeStyle = '#075985'; g.lineWidth = 3; g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.moveTo(-r * 0.5, -r * 0.5); g.lineTo(-r * 0.1, -r * 0.65); g.lineTo(-r * 0.3, -r * 0.2); g.closePath(); g.fill()
  const p = 0.6 + 0.4 * Math.sin(t * 4)
  g.fillStyle = `rgba(14,165,233,${p})`; circle(g, 0, 0, r * 0.32); g.fill()
  g.fillStyle = '#ecfeff'; for (const s of [-1, 1]) { circle(g, r * 0.55, s * r * 0.25, 3.2); g.fill() }
}
// Cristálido: bicho acorazado con placas de hielo transparentes; el núcleo azul late dentro
designs.crystalid = (g, r, t, hit) => {
  g.strokeStyle = '#0c4a6e'; g.lineWidth = 3; g.lineCap = 'round'
  for (let i = 0; i < 3; i++) { const w = Math.sin(t * 8 + i * 2) * 3; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-r * 0.4 + i * r * 0.4, s * r * 0.5); g.lineTo(-r * 0.5 + i * r * 0.4 + w, s * r * 1.15); g.stroke() } }
  g.lineCap = 'butt'
  const core = 0.6 + 0.4 * Math.sin(t * 4)
  g.fillStyle = hit ? '#fecaca' : `rgba(56,189,248,${core})`; circle(g, 0, 0, r * 0.45); g.fill()
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2
    g.fillStyle = hit ? 'rgba(254,202,202,0.75)' : `rgba(186,230,253,${0.55 + (i % 2) * 0.2})`
    g.beginPath(); g.moveTo(Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35); g.lineTo(Math.cos(a - 0.45) * r, Math.sin(a - 0.45) * r); g.lineTo(Math.cos(a) * r * 1.15, Math.sin(a) * r * 1.15); g.lineTo(Math.cos(a + 0.45) * r, Math.sin(a + 0.45) * r); g.closePath(); g.fill()
    g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; g.stroke()
  }
  g.fillStyle = '#082f49'; for (const s of [-1, 1]) { circle(g, r * 0.55, s * r * 0.18, 2.2); g.fill() }
}
// Polilla de nieve: alas blancas y peludas que aletean deprisa
designs.moth = (g, r, t, hit) => {
  const f = Math.abs(Math.sin(t * 24))
  g.fillStyle = hit ? 'rgba(254,202,202,0.9)' : 'rgba(241,245,249,0.85)'
  for (const s of [-1, 1]) { g.beginPath(); g.ellipse(-r * 0.1, s * r * (0.4 + f * 0.6), r * 0.85, r * (0.4 + f * 0.5), s * 0.4, 0, Math.PI * 2); g.fill() }
  g.fillStyle = 'rgba(148,163,184,0.5)'; for (const s of [-1, 1]) { circle(g, -r * 0.1, s * r * (0.45 + f * 0.6), r * 0.18); g.fill() }
  g.fillStyle = hit ? '#fca5a5' : '#cbd5e1'; g.beginPath(); g.ellipse(0, 0, r * 0.8, r * 0.28, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#94a3b8'; g.lineWidth = 1; for (const s of [-1, 1]) { g.beginPath(); g.moveTo(r * 0.7, 0); g.quadraticCurveTo(r * 1.1, s * r * 0.2, r * 1.3, s * r * 0.5); g.stroke() }
  g.fillStyle = '#1e293b'; for (const s of [-1, 1]) { circle(g, r * 0.65, s * r * 0.12, 1.6); g.fill() }
}

// ---- Luna Volcánica
// Salamandra de fuego: lagarto rojo con la cola que ondea y manchas que brillan
designs.firesal = (g, r, t, hit) => {
  const w = Math.sin(t * 14)
  g.strokeStyle = hit ? '#fecaca' : '#b91c1c'; g.lineCap = 'round'; g.lineWidth = r * 0.45
  g.beginPath(); g.moveTo(-r * 0.4, 0); g.quadraticCurveTo(-r * 1.2, w * r * 0.6, -r * 1.9, -w * r * 0.4); g.stroke()
  g.lineWidth = 3
  for (const [lx, s] of [[r * 0.5, 1], [r * 0.5, -1], [-r * 0.4, 1], [-r * 0.4, -1]]) { g.beginPath(); g.moveTo(lx, s * r * 0.3); g.lineTo(lx + Math.sin(t * 20 + lx) * 4, s * r * 0.95); g.stroke() }
  g.lineCap = 'butt'
  const b = g.createLinearGradient(-r, 0, r, 0); b.addColorStop(0, hit ? '#fca5a5' : '#dc2626'); b.addColorStop(1, hit ? '#fee2e2' : '#f97316')
  g.fillStyle = b; g.beginPath(); g.ellipse(0, 0, r * 1.05, r * 0.5, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = `rgba(253,224,71,${0.6 + 0.4 * Math.sin(t * 8)})`; for (const x of [-r * 0.4, 0.1, r * 0.5]) { circle(g, x, (x > 0 ? 1 : -1) * r * 0.15, 2.2); g.fill() }
  g.fillStyle = '#111'; for (const s of [-1, 1]) { circle(g, r * 0.8, s * r * 0.22, 1.8); g.fill() }
}
// Gólem de magma: roca negra con grietas de lava; enfriado (piedra) se vuelve gris azulado
designs.golem = (g, r, t, hit, e) => {
  const stone = e?.stone > 0
  g.fillStyle = hit ? '#fca5a5' : stone ? '#64748b' : '#1c1917'
  g.beginPath()
  for (let k = 0; k < 10; k++) { const a = (k / 10) * Math.PI * 2, q = r * (0.88 + 0.14 * Math.sin(k * 2.7)); g.lineTo(Math.cos(a) * q, Math.sin(a) * q) }
  g.closePath(); g.fill()
  for (const s of [-1, 1]) { g.fillStyle = stone ? '#475569' : '#292524'; circle(g, r * 0.3, s * r * 0.95, r * 0.38); g.fill() } // puños
  g.strokeStyle = stone ? 'rgba(186,230,253,0.8)' : `rgba(249,115,22,${0.7 + 0.3 * Math.sin(t * 5)})`; g.lineWidth = 2.5
  g.beginPath(); g.moveTo(-r * 0.6, -r * 0.2); g.lineTo(-r * 0.1, r * 0.1); g.lineTo(r * 0.3, -r * 0.3); g.moveTo(-r * 0.1, r * 0.1); g.lineTo(-r * 0.2, r * 0.6); g.stroke()
  g.fillStyle = stone ? '#e0f2fe' : '#fde047'; for (const s of [-1, 1]) { circle(g, r * 0.55, s * r * 0.25, 3); g.fill() }
}
// Murciélago de ceniza: alas grises que aletean rapidísimo
designs.ashbat = (g, r, t, hit) => {
  const f = Math.sin(t * 30)
  g.fillStyle = hit ? '#fecaca' : '#57534e'
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.lineTo(-r * 0.4, s * r * (1.2 + f * 0.4)); g.lineTo(r * 0.1, s * r * (0.9 + f * 0.3)); g.lineTo(r * 0.3, s * r * 0.3); g.closePath(); g.fill() }
  g.fillStyle = hit ? '#fca5a5' : '#292524'; g.beginPath(); g.ellipse(0, 0, r * 0.6, r * 0.38, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = '#fb923c'; for (const s of [-1, 1]) { circle(g, r * 0.4, s * r * 0.14, 1.6); g.fill() }
}
// Escarabajo bomba: caparazón negro con una mecha que chispea (parpadea en rojo cuando va a explotar)
designs.beetle = (g, r, t, hit, e) => {
  const fuse = e?.fuse != null
  g.strokeStyle = '#1c1917'; g.lineWidth = 2
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-r * 0.3 + i * r * 0.35, s * r * 0.5); g.lineTo(-r * 0.4 + i * r * 0.35 + Math.sin(t * 25 + i) * 3, s * r * 1.05); g.stroke() }
  g.fillStyle = hit ? '#fecaca' : fuse && Math.sin(t * 40) > 0 ? '#ef4444' : '#0c0a09'
  g.beginPath(); g.ellipse(0, 0, r, r * 0.75, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#f97316'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r * 0.7, 0); g.stroke()
  g.strokeStyle = '#a8a29e'; g.beginPath(); g.moveTo(-r * 0.8, 0); g.lineTo(-r * 1.4, -r * 0.4); g.stroke()
  g.fillStyle = `rgba(253,224,71,${0.5 + 0.5 * Math.sin(t * 30)})`; circle(g, -r * 1.4, -r * 0.4, 2.5); g.fill()
}
// Escupefuego: babosa de lava con la boca encendida
designs.lavaspitter = (g, r, t, hit, e) => {
  const charge = e && e.cd < 0.5 ? 1 - Math.max(0, e.cd) / 0.5 : 0
  g.fillStyle = hit ? '#fecaca' : '#7c2d12'
  for (let i = 0; i < 4; i++) { const w = Math.sin(t * 6 + i) * 2; circle(g, -r * 0.9 - i * 4, w, r * (0.55 - i * 0.1)); g.fill() }
  const b = g.createRadialGradient(0, 0, 1, 0, 0, r); b.addColorStop(0, hit ? '#fee2e2' : '#fb923c'); b.addColorStop(1, hit ? '#dc2626' : '#9a3412')
  g.fillStyle = b; circle(g, 0, 0, r); g.fill()
  g.fillStyle = '#fde047'; circle(g, r * 0.75, 0, r * (0.25 + charge * 0.25)); g.fill()
  g.fillStyle = '#111'; for (const s of [-1, 1]) { circle(g, r * 0.25, s * r * 0.4, 2); g.fill() }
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

// Devastador: bestia acorazada con cuernos; brilla en rojo mientras carga la embestida
designs.ravager = (g, r, t, hit, e) => {
  const charging = e?.charge === 'wind'
  const dashing = e?.charge === 'dash'
  g.strokeStyle = '#1c1917'; g.lineWidth = 5; g.lineCap = 'round'
  for (let i = 0; i < 2; i++) {
    const w = Math.sin(t * (dashing ? 30 : 8) + i * 2) * 5
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-r * 0.4 + i * r * 0.7, s * r * 0.6); g.lineTo(-r * 0.5 + i * r * 0.7 + w, s * r * 1.15); g.stroke() }
  }
  g.lineCap = 'butt'
  if (charging) { g.fillStyle = `rgba(239,68,68,${0.25 + 0.25 * Math.sin(t * 30)})`; circle(g, 0, 0, r * 1.6); g.fill() }
  g.fillStyle = hit ? '#fecaca' : '#57534e'
  g.beginPath(); g.ellipse(0, 0, r * 1.2, r * 0.9, 0, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#0c0a09'; g.lineWidth = 2.5; g.stroke()
  g.fillStyle = hit ? '#f87171' : '#78716c'
  for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(-r * 0.55 + k * r * 0.45, 0, r * 0.22, r * 0.7, 0, 0, Math.PI * 2); g.fill() }
  g.fillStyle = '#e7e5e4'
  g.beginPath(); g.moveTo(r * 1.05, -r * 0.3); g.lineTo(r * 1.75, -r * 0.05); g.lineTo(r * 1.05, r * 0.05); g.fill()
  g.beginPath(); g.moveTo(r * 0.9, r * 0.25); g.lineTo(r * 1.4, r * 0.45); g.lineTo(r * 0.9, r * 0.5); g.fill()
  g.fillStyle = charging || dashing ? '#ef4444' : '#fbbf24'
  for (const s of [-1, 1]) { circle(g, r * 0.75, s * r * 0.42, 3); g.fill() }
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
// Cofre de cueva. open = ya abierto · k = animación de abrirse (0 → 1, null si no se está abriendo)
// near = el jugador está al lado (brilla más y salta un poco, para que se vea que se puede abrir)
export function drawChest(g, x, y, t, open, k = null, near = false) {
  g.save()
  g.translate(x, y)
  const opening = k != null && k < 1
  if (!open || opening) {
    // halo dorado y haz de luz que sube: se ve desde lejos en la oscuridad
    const p = 0.5 + 0.5 * Math.sin(t * 3)
    const R = near ? 70 : 54
    const glow = g.createRadialGradient(0, 0, 6, 0, 0, R)
    glow.addColorStop(0, `rgba(250,204,21,${(near ? 0.45 : 0.28) + p * 0.15})`); glow.addColorStop(1, 'rgba(250,204,21,0)')
    g.fillStyle = glow; g.beginPath(); g.arc(0, 0, R, 0, Math.PI * 2); g.fill()
    const beam = g.createLinearGradient(0, 0, 0, -120)
    beam.addColorStop(0, `rgba(254,240,138,${0.32 + p * 0.12})`); beam.addColorStop(1, 'rgba(254,240,138,0)')
    g.fillStyle = beam; g.beginPath(); g.moveTo(-14, 0); g.lineTo(14, 0); g.lineTo(26, -120); g.lineTo(-26, -120); g.closePath(); g.fill()
    // chispas que suben
    for (let i = 0; i < 6; i++) {
      const q = (t * 0.6 + i / 6) % 1
      g.fillStyle = `rgba(254,249,195,${1 - q})`
      g.fillRect(Math.sin(i * 2.3 + t) * 14 - 1.5, -10 - q * 70, 3, 3)
    }
  }
  const bob = !open && near ? -Math.abs(Math.sin(t * 6)) * 3 : 0
  g.translate(0, bob)
  g.fillStyle = 'rgba(0,0,0,0.3)'; rr(g, -18, -8, 40, 30, 6); g.fill()
  g.fillStyle = '#92400e'; rr(g, -20, -12, 40, 28, 5); g.fill()
  // la tapa se levanta (se ve cada vez más corta, como si girase hacia atrás) y sale luz de dentro
  const lid = open ? (opening ? Math.min(1, k * 2) : 1) : 0
  if (lid > 0) {
    g.fillStyle = `rgba(254,240,138,${0.9 * lid})`; rr(g, -17, -10, 34, 10, 3); g.fill()
  }
  g.fillStyle = '#b45309'; rr(g, -20, -12 - lid * 10, 40, 12 - lid * 6, 5); g.fill()
  g.fillStyle = '#facc15'; g.fillRect(-20, -2, 40, 3); g.fillRect(-3, -12, 6, 28)
  g.fillStyle = '#fde68a'; rr(g, -4, -3, 8, 7, 2); g.fill()
  if (!open) {
    const p = 0.5 + 0.5 * Math.sin(t * 3)
    g.strokeStyle = `rgba(250,204,21,${(near ? 0.6 : 0.35) + p * 0.4})`; g.lineWidth = near ? 3 : 2
    rr(g, -25, -17, 50, 38, 9); g.stroke()
  } else if (opening) {
    // monedas que saltan del cofre
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + (i - 3.5) * 0.28, v = 60 + (i % 3) * 25
      const cx = Math.cos(a) * v * k, cy = -10 + Math.sin(a) * v * k + 120 * k * k
      g.globalAlpha = 1 - k
      g.fillStyle = '#facc15'; circle(g, cx, cy, 4); g.fill()
      g.strokeStyle = '#a16207'; g.lineWidth = 1; g.stroke()
    }
    g.globalAlpha = 1
  } else {
    g.fillStyle = '#facc15'; for (const [cx, cy] of [[-8, -10], [0, -14], [8, -10]]) { circle(g, cx, cy, 3); g.fill() }
  }
  g.restore()
}
