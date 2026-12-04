// Estructuras de la Luna en las que se entra: la estación de investigación abandonada.
// Aquí está cómo se ve por fuera y dónde está su puerta.
import { SITES } from './cave'
import { MAP_W, ZH, ZW } from './map'

export const SITE_R = { station: 120 } // radio del edificio (no se puede atravesar)

// Centro del edificio en el mundo
export function siteXY(id) {
  const c = SITES[id]
  return [(c.zone % MAP_W) * ZW + c.fx * ZW, Math.floor(c.zone / MAP_W) * ZH + c.fy * ZH]
}
// Puerta (abajo del edificio): ahí sale el «Pulsa E para entrar»
export function doorXY(id) {
  const [x, y] = siteXY(id)
  return [x, y + SITE_R[id] + 22]
}

const poly = (g, pts) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath() }
const ngon = (x, y, r, n, rot = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(rot + (i / n) * Math.PI * 2) * r, y + Math.sin(rot + (i / n) * Math.PI * 2) * r])

// Estación abandonada: módulo octogonal con polvo encima, antena doblada y luz de aviso.
// on = sala de control reactivada (luces verdes y teletransportador encendido)
export function drawStation(g, x, y, t, on) {
  const R = SITE_R.station
  g.save()
  g.fillStyle = 'rgba(0,0,0,0.32)'; poly(g, ngon(x + 10, y + 14, R, 8, Math.PI / 8)); g.fill()
  // casco
  g.fillStyle = '#64748b'; poly(g, ngon(x, y, R, 8, Math.PI / 8)); g.fill()
  g.strokeStyle = '#1e293b'; g.lineWidth = 3; g.stroke()
  g.fillStyle = '#475569'; poly(g, ngon(x, y, R * 0.74, 8, Math.PI / 8)); g.fill()
  // paneles del tejado (alguno roto)
  g.strokeStyle = '#334155'; g.lineWidth = 2
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; g.beginPath(); g.moveTo(x + Math.cos(a) * R * 0.74, y + Math.sin(a) * R * 0.74); g.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); g.stroke() }
  g.fillStyle = '#1e293b'
  poly(g, [[x + 30, y - 52], [x + 58, y - 40], [x + 44, y - 18]]); g.fill() // agujero del tejado
  // polvo acumulado
  g.fillStyle = 'rgba(203,213,225,0.35)'
  g.beginPath(); g.ellipse(x - 40, y + 30, 46, 20, 0.3, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.ellipse(x + 50, y + 40, 30, 14, -0.4, 0, Math.PI * 2); g.fill()
  // cúpula central
  g.fillStyle = on ? '#5eead4' : '#1e293b'
  g.beginPath(); g.arc(x, y, 30, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.stroke()
  g.fillStyle = 'rgba(255,255,255,0.25)'; g.beginPath(); g.ellipse(x - 9, y - 10, 10, 5, -0.6, 0, Math.PI * 2); g.fill()
  // antena doblada
  g.strokeStyle = '#94a3b8'; g.lineWidth = 4; g.lineCap = 'round'
  g.beginPath(); g.moveTo(x - 60, y - 50); g.lineTo(x - 78, y - 92); g.lineTo(x - 50, y - 112); g.stroke()
  g.fillStyle = '#94a3b8'; g.beginPath(); g.arc(x - 50, y - 112, 6, 0, Math.PI * 2); g.fill()
  // luz de aviso
  const blink = Math.sin(t * (on ? 2 : 6)) > 0
  g.fillStyle = blink ? (on ? '#4ade80' : '#ef4444') : '#334155'
  if (blink) { g.shadowColor = g.fillStyle; g.shadowBlur = 16 }
  g.beginPath(); g.arc(x + 70, y - 64, 7, 0, Math.PI * 2); g.fill()
  g.shadowBlur = 0
  // puerta
  const dy = y + R * 0.92
  g.fillStyle = '#1e293b'; g.fillRect(x - 26, dy - 10, 52, 30)
  g.fillStyle = on ? '#22c55e' : '#7f1d1d'; g.fillRect(x - 22, dy - 6, 44, 6)
  // franjas de peligro
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#111827' : '#facc15'; g.fillRect(x - 26 + i * 10.4, dy + 14, 10.4, 6) }
  // teletransportador (al lado de la puerta) cuando está reactivada
  const px = x + R + 30, py = y + R * 0.6
  g.fillStyle = '#334155'; g.beginPath(); g.arc(px, py, 26, 0, Math.PI * 2); g.fill()
  g.strokeStyle = '#0f172a'; g.lineWidth = 3; g.stroke()
  g.strokeStyle = on ? `rgba(94,234,212,${0.6 + Math.sin(t * 4) * 0.3})` : '#475569'; g.lineWidth = 4
  g.beginPath(); g.arc(px, py, 16, 0, Math.PI * 2); g.stroke()
  if (on) { g.fillStyle = 'rgba(94,234,212,0.25)'; g.beginPath(); g.arc(px, py, 16, 0, Math.PI * 2); g.fill() }
  g.restore()
}

// Teletransportador de la estación (en el mundo)
export function padXY() {
  const [x, y] = siteXY('station')
  return [x + SITE_R.station + 30, y + SITE_R.station * 0.6]
}
