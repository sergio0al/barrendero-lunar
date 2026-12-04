import { useEffect, useRef } from 'react'
import { Engine } from '../game/engine'
import { uiScale } from '../ui'

// create (opcional): crea otro tipo de motor (p. ej. el del invitado online)
export default function GameCanvas({ store, engineRef, mapKey, create }) {
  const bg = useRef(null)
  const dust = useRef(null)
  const ov = useRef(null)
  const aimId = useRef(null) // dedo (o ratón) que está disparando

  useEffect(() => {
    const canvases = { bg: bg.current, dust: dust.current, ov: ov.current }
    const engine = create ? create(canvases, store) : new Engine(canvases, store, mapKey)
    engineRef.current = engine
    if (import.meta.env.DEV) window.__engine = engine // para depurar desde la consola
    engine.start()
    // Regenera el suelo cuando cambia el tamaño real del área de juego (o la escala de la pantalla)
    const ro = new ResizeObserver(() => {
      const p = bg.current.parentElement
      if (p.clientWidth !== engine.cw || p.clientHeight !== engine.ch || uiScale() !== engine.k) engine.resize()
    })
    ro.observe(bg.current.parentElement)
    return () => {
      engine.stop()
      ro.disconnect()
    }
  }, [store, engineRef, mapKey, create])

  // de la pantalla a las coordenadas del juego (que pueden ser más grandes si la pantalla es pequeña)
  const pos = (e) => {
    const r = ov.current.getBoundingClientRect()
    const E = engineRef.current
    return [((e.clientX - r.left) * (E?.W ?? r.width)) / r.width, ((e.clientY - r.top) * (E?.H ?? r.height)) / r.height]
  }
  // ratón o dedo: tocar/clic = cobrar un robot o disparar hacia ahí (mientras sigas pulsando)
  const down = (e) => {
    if (aimId.current !== null) return
    aimId.current = e.pointerId
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* algunos navegadores no dejan */ }
    engineRef.current?.mouseDown(...pos(e))
  }
  const move = (e) => {
    if (e.pointerType === 'mouse' || e.pointerId === aimId.current) engineRef.current?.mouseMove(...pos(e))
  }
  const up = (e) => {
    if (e.pointerId !== aimId.current) return
    aimId.current = null
    engineRef.current?.mouseUp()
  }

  return (
    <div className="game-area relative flex-1 overflow-hidden cursor-crosshair">
      <canvas ref={bg} className="absolute inset-0 h-full w-full" />
      <canvas ref={dust} className="absolute inset-0 h-full w-full" />
      <canvas
        ref={ov}
        className="absolute inset-0 h-full w-full"
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        onLostPointerCapture={up}
      />
    </div>
  )
}
