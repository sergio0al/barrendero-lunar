import { useEffect, useRef } from 'react'
import { drawTool } from '../game/tools'
import { renderFit } from './fitDraw'

const HANDLE = 0.8 // mismo ángulo de mango que en tools.js
const WITH_HANDLE = new Set(['swab', 'broom', 'mop', 'wide', 'broom2', 'magic', 'cosmic'])

// Miniatura de una herramienta.
// upright: gira la herramienta para que el mango quede hacia arriba (como colgada).
// silhouette: la pinta en negro (herramienta aún bloqueada).
export default function ToolPreview({ tool, width = 64, height = 64, upright = false, silhouette = false }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(
      ref.current,
      width,
      height,
      (o) => {
        if (upright && WITH_HANDLE.has(tool.id)) o.rotate(-HANDLE - Math.PI / 2)
        drawTool(o, tool.id, 0, 0, tool.r * 3, 0, false, 0.3) // se dibuja más grande para que se vea bien
      },
      { silhouette, bottom: upright, maxScale: upright ? 1.6 : 3 }
    )
  }, [tool, width, height, upright, silhouette])
  return <canvas ref={ref} style={{ width, height }} />
}
