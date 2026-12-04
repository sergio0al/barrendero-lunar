// Pantallas pequeñas (móvil, tablet) y táctiles.
// - uiScale: en una pantalla más pequeña que la de un portátil todo (juego e interfaz) se
//   dibuja más pequeño para que quepa lo mismo; en pantallas normales es 1 y no cambia nada.
// - useTouch: ¿se está jugando con el dedo? Empieza según el dispositivo y cambia según
//   lo último que se haya usado (dedo o ratón), por si es un portátil con pantalla táctil.
import { useEffect, useState } from 'react'

const BASE_W = 1100, BASE_H = 640
export const uiScale = () => Math.max(0.45, Math.min(1, window.innerWidth / BASE_W, window.innerHeight / BASE_H))

export function useUiScale() {
  const [k, setK] = useState(uiScale)
  useEffect(() => {
    const f = () => setK(uiScale())
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return k
}

const coarse = () => window.matchMedia?.('(pointer: coarse)').matches ?? false

export function useTouch() {
  const [touch, setTouch] = useState(coarse)
  useEffect(() => {
    const f = (e) => setTouch(e.pointerType !== 'mouse')
    window.addEventListener('pointerdown', f, true)
    return () => window.removeEventListener('pointerdown', f, true)
  }, [])
  useEffect(() => {
    document.documentElement.classList.toggle('is-touch', touch)
  }, [touch])
  return touch
}

// En vertical, un móvil es demasiado estrecho: se pide girarlo (las tablets sí caben)
export function usePortraitPhone() {
  const check = () => window.innerHeight > window.innerWidth && window.innerWidth < 600
  const [p, setP] = useState(check)
  useEffect(() => {
    const f = () => setP(check())
    window.addEventListener('resize', f)
    return () => window.removeEventListener('resize', f)
  }, [])
  return p
}

export function toggleFullscreen() {
  const d = document
  if (d.fullscreenElement) d.exitFullscreen?.()
  else d.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch?.(() => {})
}
