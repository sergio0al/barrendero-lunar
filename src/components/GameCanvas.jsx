import { useEffect, useRef } from 'react'
import { Engine } from '../game/engine'

export default function GameCanvas({ store, engineRef }) {
  const bg = useRef(null)
  const dust = useRef(null)
  const ov = useRef(null)

  useEffect(() => {
    const engine = new Engine({ bg: bg.current, dust: dust.current, ov: ov.current }, store)
    engineRef.current = engine
    if (import.meta.env.DEV) window.__engine = engine // para depurar desde la consola
    engine.start()
    // Regenera el suelo cuando cambia el tamaño real del área de juego
    const ro = new ResizeObserver(() => {
      const p = bg.current.parentElement
      if (p.clientWidth !== engine.W || p.clientHeight !== engine.H) engine.resize()
    })
    ro.observe(bg.current.parentElement)
    return () => {
      engine.stop()
      ro.disconnect()
    }
  }, [store, engineRef])

  const pos = (e) => {
    const r = ov.current.getBoundingClientRect()
    return [e.clientX - r.left, e.clientY - r.top]
  }

  return (
    <div className="relative flex-1 overflow-hidden cursor-none">
      <canvas ref={bg} className="absolute inset-0" />
      <canvas ref={dust} className="absolute inset-0" />
      <canvas
        ref={ov}
        className="absolute inset-0"
        onMouseMove={(e) => engineRef.current?.move(...pos(e))}
        onMouseLeave={() => engineRef.current && (engineRef.current.mouse.in = false)}
        onMouseDown={(e) => engineRef.current?.click(...pos(e))} // clic: vaciar robot (si hay uno) o tu bidón
      />
    </div>
  )
}
