// Ajustes del jugador (se guardan en este navegador): volumen de la música y de los efectos,
// temblor de pantalla, contador de FPS e idioma (i18n.js). La pantalla completa la lleva el navegador (ui.js).
const KEY = 'barrendero_settings'
const DEFAULTS = { music: 60, sfx: 80, shake: true, fps: false, lang: 'es', name: '' }

let cur = { ...DEFAULTS }
try { cur = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { /* ajustes rotos: los de siempre */ }
const subs = new Set()

export const settings = () => cur
// Nombre para el cooperativo: letras, números, espacios y _ - . (máx. 12). Vacío = «J2», «J3»…
export const cleanName = (s) => String(s ?? '').replace(/[^\p{L}\p{N} _.-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 12)
export const myName = () => cleanName(cur.name)
export function setSetting(k, v) {
  cur = { ...cur, [k]: v }
  try { localStorage.setItem(KEY, JSON.stringify(cur)) } catch { /* sin espacio: solo para esta sesión */ }
  for (const f of subs) f(cur)
}
// Avisa cuando cambian (devuelve la función para dejar de escuchar)
export function onSettings(f) {
  subs.add(f)
  return () => subs.delete(f)
}
