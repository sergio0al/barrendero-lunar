// Colores teñidos sin `ctx.filter`. El filtro del canvas (hue-rotate, saturate…) es muy lento: obliga
// a pintar por software cada vez. Aquí se aplica la misma cuenta del filtro CSS a cada color que se usa
// (fillStyle, strokeStyle, shadowColor y las paradas de los degradados), así que se ve igual y va rápido.

// Matriz 3×3 + brillo/contraste a partir de un texto de filtro CSS ('hue-rotate(120deg) saturate(1.3)')
function parse(filter) {
  let M = [1, 0, 0, 0, 1, 0, 0, 0, 1]
  const mul = (A) => {
    const R = new Array(9)
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) R[i * 3 + j] = A[i * 3] * M[j] + A[i * 3 + 1] * M[3 + j] + A[i * 3 + 2] * M[6 + j]
    M = R
  }
  const ops = []
  for (const [, name, arg] of filter.matchAll(/([a-z-]+)\(([^)]*)\)/g)) {
    const v = parseFloat(arg)
    if (name === 'hue-rotate') {
      const a = (v * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a)
      mul([
        0.213 + c * 0.787 - s * 0.213, 0.715 - c * 0.715 - s * 0.715, 0.072 - c * 0.072 + s * 0.928,
        0.213 - c * 0.213 + s * 0.143, 0.715 + c * 0.285 + s * 0.14, 0.072 - c * 0.072 - s * 0.283,
        0.213 - c * 0.213 - s * 0.787, 0.715 - c * 0.715 + s * 0.715, 0.072 + c * 0.928 + s * 0.072,
      ])
    } else if (name === 'saturate') {
      mul([
        0.213 + 0.787 * v, 0.715 - 0.715 * v, 0.072 - 0.072 * v,
        0.213 - 0.213 * v, 0.715 + 0.285 * v, 0.072 - 0.072 * v,
        0.213 - 0.213 * v, 0.715 - 0.715 * v, 0.072 + 0.928 * v,
      ])
    } else if (name === 'brightness') mul([v, 0, 0, 0, v, 0, 0, 0, v])
    else if (name === 'contrast') ops.push(['contrast', v, M]) // se aplica después de lo anterior
  }
  return { M, ops }
}

let norm = null // canvas de 1×1 para pasar cualquier color CSS a '#rrggbb' / 'rgba(…)'
function rgba(color) {
  norm ??= document.createElement('canvas').getContext('2d')
  norm.fillStyle = '#000'
  norm.fillStyle = color
  const c = norm.fillStyle
  if (c[0] === '#') return [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16), 1]
  const m = c.match(/[\d.]+/g)
  return m ? [+m[0], +m[1], +m[2], m[3] !== undefined ? +m[3] : 1] : [0, 0, 0, 1]
}

const cache = new Map() // filtro → { f, colors: Map(color → color teñido) }
function tinter(filter) {
  let t = cache.get(filter)
  if (!t) { t = { f: parse(filter), colors: new Map() }; cache.set(filter, t) }
  return t
}

export function tintColor(filter, color) {
  if (typeof color !== 'string') return color
  const t = tinter(filter)
  let out = t.colors.get(color)
  if (out) return out
  const [r, g, b, a] = rgba(color)
  const M = t.f.M
  let R = (M[0] * r + M[1] * g + M[2] * b) / 255, G = (M[3] * r + M[4] * g + M[5] * b) / 255, B = (M[6] * r + M[7] * g + M[8] * b) / 255
  for (const [op, v] of t.f.ops) if (op === 'contrast') { R = (R - 0.5) * v + 0.5; G = (G - 0.5) * v + 0.5; B = (B - 0.5) * v + 0.5 }
  const c = (x) => Math.round(Math.max(0, Math.min(1, x)) * 255)
  out = `rgba(${c(R)},${c(G)},${c(B)},${a})`
  if (t.colors.size > 3000) t.colors.clear() // colores con alfa que cambia: que no crezca sin fin
  t.colors.set(color, out)
  return out
}

// Contexto «teñido»: se usa igual que el de verdad, pero los colores salen ya con el filtro aplicado
const proxies = new WeakMap()
export function tintCtx(g, filter) {
  let byF = proxies.get(g)
  if (!byF) proxies.set(g, (byF = new Map()))
  let p = byF.get(filter)
  if (p) return p
  const bound = new Map()
  const wrapGrad = (grad) => ({ __real: grad, addColorStop: (o, c) => grad.addColorStop(o, tintColor(filter, c)) })
  p = new Proxy(g, {
    get(target, prop) {
      if (prop === 'createLinearGradient' || prop === 'createRadialGradient' || prop === 'createConicGradient')
        return (...a) => wrapGrad(target[prop](...a))
      const v = target[prop]
      if (typeof v !== 'function') return v
      let fn = bound.get(prop)
      if (!fn) bound.set(prop, (fn = v.bind(target)))
      return fn
    },
    set(target, prop, value) {
      if (prop === 'fillStyle' || prop === 'strokeStyle' || prop === 'shadowColor') target[prop] = value?.__real ?? tintColor(filter, value)
      else target[prop] = value
      return true
    },
  })
  byF.set(filter, p)
  return p
}
