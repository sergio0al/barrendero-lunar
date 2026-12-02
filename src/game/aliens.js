// Aliens que te persiguen por la Luna, y las armas para defenderte.

// Armas (ranura de arma). dmg = daño por disparo, rate = disparos/s, shots = balas por disparo, spread = apertura (rad)
export const WEAPONS = [
  { id: 'none', name: 'Sin arma', dmg: 0, rate: 0, shots: 0, spread: 0, speed: 0, cost: 0 },
  { id: 'pistol', name: 'Pistola láser', dmg: 1, rate: 3, shots: 1, spread: 0, speed: 650, cost: 200, color: '#f87171' },
  { id: 'rifle', name: 'Rifle de plasma', dmg: 2, rate: 5, shots: 1, spread: 0, speed: 800, cost: 2500, color: '#38bdf8' },
  { id: 'triple', name: 'Blaster triple', dmg: 2, rate: 4, shots: 3, spread: 0.25, speed: 750, cost: 25000, color: '#a3e635' },
  { id: 'ray', name: 'Cañón de rayos', dmg: 6, rate: 6, shots: 1, spread: 0, speed: 1000, cost: 300000, pierce: true, color: '#e879f9' },
  { id: 'nova', name: 'Lanzador nova', dmg: 10, rate: 7, shots: 5, spread: 0.5, speed: 900, cost: 4000000, pierce: true, color: '#facc15' },
]
export const weapon = (l) => WEAPONS[Math.min(l || 0, WEAPONS.length - 1)]

export const MAX_HP = 100
export const alienHp = (moonLv) => 3 + moonLv * 3
export const ALIEN_R = 14

const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2) }
function rr(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, Math.max(0, r)) } // radio nunca negativo

// Arma vista desde arriba, apuntando hacia +x
export function drawWeapon(g, id, x, y, a, k = 1) {
  if (id === 'none') return
  const w = WEAPONS.find((q) => q.id === id)
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.scale(k, k)
  const len = { pistol: 14, rifle: 22, triple: 20, ray: 26, nova: 28 }[id]
  g.fillStyle = '#1f2937'
  rr(g, -6, -4, len + 6, 8, 3); g.fill()
  if (id === 'triple') for (const yy of [-5, 5]) { rr(g, 2, yy - 2, len - 4, 4, 2); g.fill() }
  g.fillStyle = w.color
  rr(g, len - 4, -3, 6, 6, 2); g.fill()
  if (id === 'ray' || id === 'nova') { g.fillStyle = w.color; circle(g, 4, 0, 5); g.fill() }
  g.restore()
}

// Alien: bichito verde con tres ojos, antenas y patitas
export function drawAlien(g, x, y, a, t, hit, hpFrac) {
  g.save()
  g.translate(x, y)
  g.fillStyle = 'rgba(0,0,0,0.25)'
  g.beginPath(); g.ellipse(3, 5, ALIEN_R, ALIEN_R * 0.8, 0, 0, Math.PI * 2); g.fill()
  g.rotate(a)
  // patitas
  g.strokeStyle = '#166534'; g.lineWidth = 3; g.lineCap = 'round'
  for (let i = 0; i < 3; i++) {
    const w = Math.sin(t * 14 + i * 2) * 4
    for (const s of [-1, 1]) { g.beginPath(); g.moveTo(-4 + i * 5, s * 8); g.lineTo(-6 + i * 5 + w, s * 17); g.stroke() }
  }
  g.lineCap = 'butt'
  // cuerpo
  const body = g.createRadialGradient(-3, -3, 2, 0, 0, ALIEN_R)
  body.addColorStop(0, hit ? '#fecaca' : '#bef264'); body.addColorStop(1, hit ? '#dc2626' : '#16a34a')
  g.fillStyle = body
  circle(g, 0, 0, ALIEN_R); g.fill()
  // antenas
  g.strokeStyle = '#14532d'; g.lineWidth = 2
  for (const s of [-1, 1]) { g.beginPath(); g.moveTo(6, s * 5); g.lineTo(16, s * 11); g.stroke(); g.fillStyle = '#f472b6'; circle(g, 16, s * 11, 3); g.fill() }
  // tres ojos
  for (const [ex, ey] of [[6, -6], [8, 0], [6, 6]]) {
    g.fillStyle = '#fff'; circle(g, ex, ey, 3.5); g.fill()
    g.fillStyle = '#7f1d1d'; circle(g, ex + 1, ey, 1.8); g.fill()
  }
  g.restore()
  if (hpFrac < 1) {
    g.fillStyle = 'rgba(15,23,42,0.8)'; rr(g, x - 15, y - ALIEN_R - 12, 30, 5, 2); g.fill()
    g.fillStyle = '#ef4444'; rr(g, x - 15, y - ALIEN_R - 12, 30 * hpFrac, 5, 2); g.fill()
  }
}

export function drawBullet(g, x, y, a, color) {
  g.save()
  g.translate(x, y)
  g.rotate(a)
  g.fillStyle = color
  g.shadowColor = color
  g.shadowBlur = 8
  rr(g, -8, -2, 16, 4, 2); g.fill()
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
