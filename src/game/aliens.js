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
  // de las lunas siguientes (moon = luna desde la que se venden): los enemigos allí aguantan más.
  // Dos por luna, cada una con su forma de jugar (no solo más daño). La segunda hace ~40 % más daño
  // que la primera y cuesta ×4,5: con la primera, la luna cuesta; con la segunda vuelve a ir bien.
  // Trucos: chain (salta a 2 bichos cercanos), slow (los congela un rato), burn (los quema unos segundos),
  // homing (busca al bicho más cercano y explota), boomerang (vuelve y golpea otra vez), life (alcance, s)
  { id: 'storm', name: 'Tormenta iónica', dmg: 7, rate: 2.2, shots: 3, spread: 0.25, speed: 1100, cost: 3e9, pierce: true, color: '#22d3ee', moon: 1, chain: 2, perk: 'Rayo en cadena: salta a 2 bichos cercanos' },
  { id: 'frostgun', name: 'Escopeta de hielo', dmg: 4.6, rate: 2, shots: 7, spread: 0.5, speed: 1000, life: 0.45, cost: 1.35e10, color: '#bae6fd', moon: 1, slow: 1.6, perk: 'Corto alcance: 7 perdigones que congelan (van más lentos)' },
  { id: 'quasar', name: 'Cañón cuásar', dmg: 12, rate: 2.5, shots: 5, spread: 0.35, speed: 1200, cost: 2e11, pierce: true, color: '#f472b6', moon: 2, perk: 'Abanico de 5 rayos que atraviesan' },
  { id: 'flamer', name: 'Lanzallamas', dmg: 14, rate: 10, shots: 1, spread: 0.22, speed: 620, life: 0.38, cost: 9e11, pierce: true, color: '#fb923c', moon: 2, burn: 2.5, kind: 'flame', perk: 'Corto alcance: quema a todos los que toca' },
  { id: 'pulsar', name: 'Lanza púlsar', dmg: 20, rate: 2.8, shots: 5, spread: 0.32, speed: 1300, cost: 1.4e13, pierce: true, color: '#facc15', moon: 3, perk: 'Ráfaga de 5 rayos rapidísimos' },
  { id: 'homing', name: 'Lanzamisiles', dmg: 70, rate: 2, shots: 2, spread: 0.6, speed: 640, life: 1.6, cost: 6.3e13, color: '#a3e635', moon: 3, homing: true, splash: 80, kind: 'missile', perk: 'Misiles que buscan al bicho y explotan en área' },
  { id: 'nebulon', name: 'Desintegrador nebular', dmg: 34, rate: 3, shots: 6, spread: 0.4, speed: 1350, cost: 1e15, pierce: true, color: '#34d399', moon: 4, perk: 'Seis rayos que atraviesan' },
  { id: 'boomerang', name: 'Bumerán prismático', dmg: 90, rate: 1.6, shots: 3, spread: 0.5, speed: 900, life: 1.2, cost: 4.5e15, pierce: true, color: '#e879f9', moon: 4, boomerang: true, kind: 'disc', perk: 'Discos que vuelven y golpean otra vez' },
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
  // ---- bichos de las lunas con tema (themes.js)
  // hielo: escupe escarcha que te congela · va bajo el hielo (no le das) y sale de golpe a tu lado
  frostling: { name: 'Escarchín', hp: 2.5, dmg: 9, hitCd: 0.8, v: 125, r: 13, coins: 20, ranged: true, frost: true },
  burrower: { name: 'Gusano de hielo', hp: 5, dmg: 28, hitCd: 0.8, v: 150, r: 16, coins: 40, burrow: true },
  // volcánica: deja un rastro de fuego · corre hacia ti y revienta dejando un charco de lava
  salamander: { name: 'Salamandra', hp: 4, dmg: 20, hitCd: 0.7, v: 175, r: 14, coins: 32, trail: true },
  beetle: { name: 'Escarabajo bomba', hp: 4, dmg: 0, hitCd: 9, v: 190, r: 16, coins: 30, bomb: true, big: true },
  // jungla tóxica: planta quieta que dispara esporas · esporas pequeñas que van en grupo y sueltan gas al morir
  flytrap: { name: 'Planta carnívora', hp: 14, dmg: 30, hitCd: 1, v: 0, r: 22, coins: 70, ranged: true, plant: true },
  sporeling: { name: 'Espora', hp: 0.7, dmg: 10, hitCd: 0.5, v: 250, r: 8, coins: 6, spore: true },
  // cristal: salta de sitio y dispara cristales que se parten · golem que al romperse suelta esquirlas
  prism: { name: 'Prisma', hp: 5, dmg: 12, hitCd: 0.9, v: 90, r: 15, coins: 45, ranged: true, prism: true },
  golemite: { name: 'Golem de cuarzo', hp: 11, dmg: 38, hitCd: 1.1, v: 60, r: 22, coins: 60, splits: true },
  shard: { name: 'Esquirla', hp: 1, dmg: 12, hitCd: 0.5, v: 240, r: 8, coins: 4 },
}

// Dificultad según cuántos jugadores hay en la partida (solo los bichos y los jefes; la economía no
// cambia): con 2 los enemigos aguantan ×1,75, con 3 ×2,5… y pegan un 25 % más por cada jugador de más
export const partyHp = (n = 1) => 1 + 0.75 * Math.max(0, n - 1)
export const partyDmg = (n = 1) => 1 + 0.25 * Math.max(0, n - 1)

// Cuánto más aguantan los enemigos en cada luna. Sigue a las armas que se venden allí (cada luna trae
// un arma ~2 veces más fuerte): al llegar a una luna, con el arma de la anterior, cuesta; con la mejor
// de esa luna vuelve a ir bien. Desde la luna 6 ya no hay armas nuevas y crece más despacio (×1,6).
const MOON_K = [1, 8, 19, 40, 84, 170] // (las dos armas de cada luna: con la segunda va bien)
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

// Armas con truco: su propio dibujo
const DRAW_GUN = {
  frostgun(g, w) { // escopeta de cañón ancho con escarcha
    g.fillStyle = '#1e293b'; rr(g, -6, -6, 30, 12, 4); g.fill()
    g.fillStyle = w.color; rr(g, 18, -7, 10, 14, 3); g.fill()
    g.fillStyle = '#e0f2fe'; for (const y of [-3, 3]) { circle(g, 28, y, 2.2); g.fill() }
  },
  flamer(g, w, t) { // depósito y boquilla con llamita
    g.fillStyle = '#7c2d12'; circle(g, -2, 0, 7); g.fill()
    g.fillStyle = '#1f2937'; rr(g, 0, -3, 26, 6, 2); g.fill()
    g.fillStyle = `hsla(${25 + 15 * Math.sin(t * 20)},100%,60%,0.9)`; circle(g, 29, 0, 3 + Math.sin(t * 25)); g.fill()
  },
  homing(g, w) { // tubo lanzamisiles con dos ojivas
    g.fillStyle = '#365314'; rr(g, -6, -7, 32, 14, 4); g.fill()
    g.fillStyle = w.color; for (const y of [-3.5, 3.5]) { circle(g, 26, y, 3); g.fill() }
    g.fillStyle = '#ef4444'; circle(g, 6, 0, 2.5); g.fill()
  },
  boomerang(g, w, t) { // lanzador con un disco que gira
    g.fillStyle = '#3b0764'; rr(g, -6, -4, 22, 8, 3); g.fill()
    g.save(); g.translate(22, 0); g.rotate(t * 8)
    g.fillStyle = w.color; for (let k = 0; k < 3; k++) { g.rotate((Math.PI * 2) / 3); rr(g, 0, -2.5, 10, 5, 2.5); g.fill() }
    g.restore()
  },
}

// Arma vista desde arriba, apuntando hacia +x
export function drawWeapon(g, id, x, y, a, k = 1) {
  if (id === 'none') return
  const w = WEAPONS.find((q) => q.id === id)
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(k, k)
  if (DRAW_GUN[id]) { DRAW_GUN[id](g, w, performance.now() / 1000); g.restore(); return }
  const len = { pistol: 14, rifle: 22, triple: 20, ray: 26, nova: 28, storm: 30, quasar: 32, pulsar: 34, nebulon: 35, supernova: 37 }[id] ?? 30
  const big = id === 'pulsar' || id === 'nebulon' || id === 'supernova'
  g.fillStyle = '#1f2937'
  rr(g, -6, -4, len + 6, 8, 3); g.fill()
  if (id === 'triple') for (const yy of [-5, 5]) { rr(g, 2, yy - 2, len - 4, 4, 2); g.fill() }
  g.fillStyle = w.color
  rr(g, len - 4, -3, 6, 6, 2); g.fill()
  if (id === 'ray' || id === 'nova' || id === 'storm' || id === 'quasar' || big) { g.fillStyle = w.color; circle(g, 4, 0, 5); g.fill() }
  if (id === 'storm' || id === 'quasar' || big) { g.strokeStyle = w.color; g.lineWidth = 1.5; for (const yy of [-6, 6]) { g.beginPath(); g.moveTo(0, yy); g.lineTo(len - 6, yy * 0.6); g.stroke() } }
  if (id === 'quasar' || big) { g.fillStyle = '#fff'; circle(g, len, 0, 2.5); g.fill() }
  if (big) { // aletas y núcleo que late
    g.fillStyle = w.color
    for (const yy of [-1, 1]) { g.beginPath(); g.moveTo(-4, yy * 4); g.lineTo(-10, yy * 11); g.lineTo(4, yy * 5); g.closePath(); g.fill() }
    g.globalAlpha = 0.5 + 0.5 * Math.sin(performance.now() / 120); g.fillStyle = '#fff'; circle(g, 4, 0, 2.5); g.fill(); g.globalAlpha = 1
    if (id === 'supernova') { g.strokeStyle = w.color; g.lineWidth = 1.5; circle(g, len - 2, 0, 7); g.stroke() }
  }
  g.restore()
}

// --- dibujos de los enemigos (vista desde arriba, mirando hacia +x) ---
const designs = {
  // Escarchín: bola de nieve con ojos y pinchos de hielo
  frostling(g, r, t, hit) {
    g.fillStyle = hit ? '#fecaca' : '#e0f2fe'; circle(g, 0, 0, r); g.fill()
    g.strokeStyle = '#0369a1'; g.lineWidth = 2; g.stroke()
    g.fillStyle = '#7dd3fc'
    for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + Math.sin(t * 2) * 0.1; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); g.lineTo(Math.cos(a + 0.2) * r * 1.4, Math.sin(a + 0.2) * r * 1.4); g.lineTo(Math.cos(a + 0.4) * r * 0.8, Math.sin(a + 0.4) * r * 0.8); g.fill() }
    for (const s of [-1, 1]) { g.fillStyle = '#0c4a6e'; circle(g, r * 0.4, s * r * 0.3, 2.6); g.fill() }
  },
  // Gusano de hielo: cuerpo de anillos azules con boca de dientes
  burrower(g, r, t, hit) {
    for (let k = 3; k >= 0; k--) { g.fillStyle = hit ? '#fecaca' : k % 2 ? '#38bdf8' : '#0ea5e9'; circle(g, -k * r * 0.6, Math.sin(t * 8 + k) * 3, r * (1 - k * 0.15)); g.fill() }
    g.fillStyle = '#082f49'; circle(g, r * 0.5, 0, r * 0.45); g.fill()
    g.fillStyle = '#fff'; for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; circle(g, r * 0.5 + Math.cos(a) * r * 0.35, Math.sin(a) * r * 0.35, 1.8); g.fill() }
  },
  // Salamandra: lagarto naranja con cola que se mueve y manchas de lava
  salamander(g, r, t, hit) {
    const w = Math.sin(t * 12) * 0.5
    g.strokeStyle = hit ? '#fecaca' : '#ea580c'; g.lineWidth = r * 0.5; g.lineCap = 'round'
    g.beginPath(); g.moveTo(-r * 0.4, 0); g.quadraticCurveTo(-r * 1.2, w * r, -r * 1.9, -w * r * 0.6); g.stroke(); g.lineCap = 'butt'
    g.fillStyle = hit ? '#fecaca' : '#f97316'; g.beginPath(); g.ellipse(0, 0, r, r * 0.6, 0, 0, Math.PI * 2); g.fill()
    g.fillStyle = '#7c2d12'; for (const s of [-1, 1]) for (const x of [-0.4, 0.4]) { g.beginPath(); g.ellipse(r * x, s * r * 0.7, r * 0.25, r * 0.12, s * (0.6 + w * 0.3), 0, Math.PI * 2); g.fill() }
    g.fillStyle = `rgba(254,240,138,${0.6 + 0.4 * Math.sin(t * 6)})`; for (const [x, y] of [[-0.2, -0.2], [0.2, 0.15], [-0.5, 0.1]]) { circle(g, r * x, r * y, 2.2); g.fill() }
    g.fillStyle = '#000'; for (const s of [-1, 1]) { circle(g, r * 0.7, s * r * 0.25, 1.8); g.fill() }
  },
  // Escarabajo bomba: caparazón negro y rojo que brilla más cuanto más cerca está de reventar
  beetle(g, r, t, hit, e) {
    const fuse = e?.fuse != null
    g.fillStyle = '#1c1917'; for (const s of [-1, 1]) for (const x of [-0.5, 0, 0.5]) { g.fillRect(r * x - 1.5, s * r * 0.8, 3, s * r * 0.5) }
    g.fillStyle = hit ? '#fecaca' : fuse && Math.sin(t * 40) > 0 ? '#fde047' : '#b91c1c'; g.beginPath(); g.ellipse(0, 0, r, r * 0.8, 0, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#1c1917'; g.lineWidth = 2; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r * 0.6, 0); g.stroke()
    g.fillStyle = '#1c1917'; circle(g, r * 0.75, 0, r * 0.35); g.fill()
    g.fillStyle = `rgba(251,146,60,${0.5 + 0.5 * Math.sin(t * 8)})`; for (const s of [-1, 1]) { circle(g, -r * 0.3, s * r * 0.4, 2.5); g.fill() }
  },
  // Planta carnívora: hojas verdes y una boca con dientes que se abre y se cierra
  flytrap(g, r, t, hit) {
    g.fillStyle = '#3f6212'; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; g.beginPath(); g.ellipse(Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, r * 0.55, r * 0.25, a, 0, Math.PI * 2); g.fill() }
    const o = 0.25 + 0.2 * Math.sin(t * 4)
    g.fillStyle = hit ? '#fecaca' : '#84cc16'
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 0.75, s * o, s * (Math.PI - 0.3), s < 0); g.closePath(); g.fill() }
    g.fillStyle = '#be123c'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r * 0.6, -o, o); g.closePath(); g.fill()
    g.fillStyle = '#fff'; for (let k = 0; k < 4; k++) { const a = -o + (k / 3) * o * 2; circle(g, Math.cos(a) * r * 0.6, Math.sin(a) * r * 0.6, 1.6); g.fill() }
  },
  // Espora: bolita amarilla verdosa que palpita
  sporeling(g, r, t, hit) {
    const p = 1 + 0.15 * Math.sin(t * 14)
    g.fillStyle = hit ? '#fecaca' : '#d9f99d'; circle(g, 0, 0, r * p); g.fill()
    g.fillStyle = '#65a30d'; for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2 + t; circle(g, Math.cos(a) * r * 0.55, Math.sin(a) * r * 0.55, 1.6); g.fill() }
    g.fillStyle = '#1a2e05'; circle(g, r * 0.35, 0, 1.8); g.fill()
  },
  // Prisma: triángulo de cristal que gira y lanza destellos
  prism(g, r, t, hit) {
    g.save(); g.rotate(t * 2)
    g.fillStyle = hit ? '#fecaca' : 'rgba(240,171,252,0.9)'; g.strokeStyle = '#a21caf'; g.lineWidth = 2
    g.beginPath(); for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 1.2, Math.sin(a) * r * 1.2) } g.closePath(); g.fill(); g.stroke()
    g.restore()
    g.fillStyle = `hsla(${(t * 120) % 360},90%,80%,0.9)`; circle(g, 0, 0, r * 0.35); g.fill()
  },
  // Golem de cuarzo: roca violeta con cristales clavados
  golemite(g, r, t, hit) {
    g.fillStyle = hit ? '#fecaca' : '#6b21a8'
    g.beginPath(); for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2, rr = r * (0.85 + (k % 2) * 0.15); g[k ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr) } g.closePath(); g.fill()
    g.strokeStyle = '#3b0764'; g.lineWidth = 3; g.stroke()
    for (let k = 0; k < 4; k++) { const a = k * 1.7 + 0.4; g.fillStyle = k % 2 ? '#f0abfc' : '#e879f9'; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3); g.lineTo(Math.cos(a + 0.2) * r * 1.2, Math.sin(a + 0.2) * r * 1.2); g.lineTo(Math.cos(a + 0.45) * r * 0.35, Math.sin(a + 0.45) * r * 0.35); g.fill() }
    g.fillStyle = '#fde047'; for (const s of [-1, 1]) { circle(g, r * 0.5, s * r * 0.25, 2.5); g.fill() }
  },
  // Esquirla: trocito de cristal que corre
  shard(g, r, t, hit) {
    g.fillStyle = hit ? '#fecaca' : '#f5d0fe'; g.strokeStyle = '#a21caf'; g.lineWidth = 1.5
    g.beginPath(); g.moveTo(r * 1.3, 0); g.lineTo(-r * 0.8, -r * 0.8); g.lineTo(-r * 0.4, 0); g.lineTo(-r * 0.8, r * 0.8); g.closePath(); g.fill(); g.stroke()
  },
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
  if (e.under) { drawMound(g, x, y, T.r, t + e.t); return } // bajo el hielo: solo se ve el bulto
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

// Bulto que avanza bajo el suelo (gusano de hielo)
function drawMound(g, x, y, r, t) {
  g.save()
  g.fillStyle = 'rgba(186,230,253,0.55)'
  g.beginPath(); g.ellipse(x, y, r * 1.3, r * 0.8, 0, 0, Math.PI * 2); g.fill()
  g.fillStyle = 'rgba(255,255,255,0.8)'
  for (let i = 0; i < 4; i++) { const a = t * 6 + i * 1.6; g.beginPath(); g.arc(x + Math.cos(a) * r, y + Math.sin(a) * r * 0.5, 2.5, 0, Math.PI * 2); g.fill() }
  g.restore()
}

export function drawBullet(g, x, y, a, color, size = 1, kind = null, life = 1) {
  if (kind === 'flame') { // bola de fuego que crece y se apaga
    const k = Math.max(0, Math.min(1, life / 0.38))
    g.save(); g.globalAlpha = 0.25 + 0.6 * k
    g.fillStyle = k > 0.5 ? '#fde047' : '#f97316'; circle(g, x, y, 6 + (1 - k) * 14); g.fill()
    g.restore(); return
  }
  if (kind === 'missile') {
    g.save(); g.translate(x, y); g.rotate(a)
    g.fillStyle = 'rgba(253,224,71,0.6)'; circle(g, -10, 0, 4 + Math.random() * 2); g.fill()
    g.fillStyle = '#e5e7eb'; rr(g, -8, -3, 14, 6, 3); g.fill()
    g.fillStyle = color; rr(g, 3, -3, 6, 6, 3); g.fill()
    g.restore(); return
  }
  if (kind === 'disc') {
    g.save(); g.translate(x, y); g.rotate(performance.now() / 50)
    g.fillStyle = color; for (let k = 0; k < 3; k++) { g.rotate((Math.PI * 2) / 3); rr(g, 0, -3, 12, 6, 3); g.fill() }
    g.fillStyle = '#fff'; circle(g, 0, 0, 3); g.fill()
    g.restore(); return
  }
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

// Balas de un disparo del arma gun (con sus mejoras) desde (x, y) hacia aim. owner = quién cobra.
export function shotsOf(gun, x, y, aim, crit, owner = null) {
  const out = []
  for (let i = 0; i < gun.shots; i++) {
    const a = gun.kind === 'flame' ? aim + (Math.random() - 0.5) * gun.spread * 2 : aim + (gun.shots > 1 ? (i / (gun.shots - 1) - 0.5) * gun.spread * 2 : 0)
    const life = (gun.life ?? 1.1) * (gun.kind === 'flame' ? 0.85 + Math.random() * 0.3 : 1)
    out.push({
      x: x + Math.cos(a) * 20, y: y + Math.sin(a) * 20, a, life, life0: life, dmg: gun.dmg, pierce: gun.pierce, hits: new Set(),
      color: gun.color, speed: gun.speed, crit, owner, kind: gun.kind, chain: gun.chain, slow: gun.slow, burn: gun.burn,
      homing: gun.homing, splash: gun.splash, boomerang: gun.boomerang,
    })
  }
  return out
}
// Arma que lleva puesta p: la elegida en la Armería (arm) o, si no, la mejor que tiene
export const armOf = (p) => {
  const a = p?.lv?.arm, g = p?.lv?.gun || 0
  return a != null && a >= 0 && a <= g ? a : g
}
