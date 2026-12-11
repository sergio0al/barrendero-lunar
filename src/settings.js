// Ajustes del jugador (se guardan en este navegador): volumen de la música y de los efectos,
// temblor de pantalla, contador de FPS e idioma (i18n.js). La pantalla completa la lleva el navegador (ui.js).
const KEY = 'barrendero_settings'
const DEFAULTS = { music: 60, sfx: 80, shake: true, fps: false, lang: 'en' } // el juego empieza en inglés (se cambia en Ajustes)

let cur = { ...DEFAULTS }
try { cur = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') } } catch { /* ajustes rotos: los de siempre */ }
const subs = new Set()

export const settings = () => cur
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
