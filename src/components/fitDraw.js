// Dibuja algo en un lienzo auxiliar grande, lo recorta a lo que ocupa y lo
// encaja en `canvas` (width × height). Sirve para miniaturas de herramientas y robots.
export function renderFit(canvas, width, height, draw, { silhouette = false, bottom = false, maxScale = 3 } = {}) {
  const S = 800
  const off = document.createElement('canvas')
  off.width = off.height = S
  const o = off.getContext('2d')
  o.translate(S / 2, S / 2)
  draw(o)
  o.setTransform(1, 0, 0, 1, 0, 0)
  if (silhouette) {
    o.globalCompositeOperation = 'source-in'
    o.fillStyle = '#0b0d14'
    o.fillRect(0, 0, S, S)
  }
  const d = o.getImageData(0, 0, S, S).data
  let x0 = S, y0 = S, x1 = 0, y1 = 0
  for (let y = 0; y < S; y += 2)
    for (let x = 0; x < S; x += 2)
      if (d[(y * S + x) * 4 + 3] > 20) {
        if (x < x0) x0 = x
        if (x > x1) x1 = x
        if (y < y0) y0 = y
        if (y > y1) y1 = y
      }
  const dpr = window.devicePixelRatio || 1
  canvas.width = width * dpr
  canvas.height = height * dpr
  const g = canvas.getContext('2d')
  g.scale(dpr, dpr)
  if (x1 < x0) return
  const bw = x1 - x0 + 2, bh = y1 - y0 + 2
  const k = Math.min(width / bw, height / bh, maxScale)
  const dw = bw * k, dh = bh * k
  g.drawImage(off, x0, y0, bw, bh, (width - dw) / 2, bottom ? height - dh : (height - dh) / 2, dw, dh)
}
