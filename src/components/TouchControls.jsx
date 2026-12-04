import { useEffect, useRef, useState } from 'react'
import { WEAPONS } from '../game/aliens'

const R = 58 // radio del joystick (px de pantalla)

// Controles para jugar con el dedo (móvil y tablet):
// - joystick: aparece donde pongas el pulgar en la parte izquierda de la pantalla
// - USAR (como la E): se ilumina cuando hay algo que hacer
// - DISPARAR (como Espacio, apunta solo): solo si tienes arma y no estás en la base
// - CORRER (como Shift): mantenlo pulsado mientras mueves el joystick; gasta estamina
// - arriba: pausa y logros
// Tocar en el resto de la pantalla dispara hacia ahí, igual que el ratón.
export default function TouchControls({ engineRef, snap, k, onPause, onAchievements }) {
  const [stick, setStick] = useState(null) // { ox, oy, x, y } en px de pantalla
  const active = useRef(null)
  const [ready, setReady] = useState(false) // ¿hay algo que hacer con USAR?

  // el motor sabe que se juega con el dedo (cambia los avisos) y nos dice si hay algo que usar
  useEffect(() => {
    const e = engineRef.current // el motor no cambia mientras dura la partida
    if (e) e.touch = true
    const id = setInterval(() => setReady(!!engineRef.current?.prompt?.ok), 120)
    return () => {
      clearInterval(id)
      if (e) { e.touch = false; e.stick = null; e.keys.delete('fire'); e.keys.delete('sprint') }
    }
  }, [engineRef])

  const zoneDown = (e) => {
    if (active.current !== null) return
    active.current = e.pointerId
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* algunos navegadores no dejan */ }
    setStick({ ox: e.clientX, oy: e.clientY, x: 0, y: 0 })
  }
  const zoneMove = (e) => {
    if (e.pointerId !== active.current) return
    setStick((st) => {
      if (!st) return st
      let x = e.clientX - st.ox, y = e.clientY - st.oy
      const d = Math.hypot(x, y)
      if (d > R) { x = (x / d) * R; y = (y / d) * R }
      const en = engineRef.current
      if (en) en.stick = { x: x / R, y: y / R }
      return { ...st, x, y }
    })
  }
  const zoneUp = (e) => {
    if (e.pointerId !== active.current) return
    active.current = null
    setStick(null)
    const en = engineRef.current
    if (en) en.stick = null
  }

  const use = (e) => {
    e.preventDefault()
    const en = engineRef.current
    if (en) en.ePressed = true
  }
  const hold = (key, on) => (e) => {
    e.preventDefault()
    const en = engineRef.current
    if (!en) return
    if (on) en.keys.add(key)
    else en.keys.delete(key)
  }
  const fire = (on) => hold('fire', on)
  const sprint = (on) => hold('sprint', on)

  const armed = (WEAPONS[snap.lv?.gun || 0]?.dmg ?? 0) > 0 && snap.scene !== 'base'
  // los botones de arriba van en el hueco entre la orden de trabajo y los paneles de la derecha
  const topRight = Math.round(224 * k + 10)

  return (
    <div className="touch-ui pointer-events-none absolute inset-0 select-none">
      {/* zona del joystick: mitad izquierda, por debajo de los paneles de arriba */}
      <div
        className="pointer-events-auto absolute bottom-0 left-0 w-[42%] h-[62%]"
        style={{ touchAction: 'none' }}
        onPointerDown={zoneDown}
        onPointerMove={zoneMove}
        onPointerUp={zoneUp}
        onPointerCancel={zoneUp}
        onLostPointerCapture={zoneUp}
      />
      {/* joystick: donde has puesto el dedo, o una pista tenue donde ponerlo */}
      {stick ? (
        <div className="absolute" style={{ left: stick.ox - R, top: stick.oy - R, width: R * 2, height: R * 2 }}>
          <div className="absolute inset-0 rounded-full border-2 border-white/35 bg-slate-900/35" />
          <div
            className="absolute size-14 rounded-full border-2 border-white/80 bg-white/30 shadow-lg"
            style={{ left: R - 28 + stick.x, top: R - 28 + stick.y }}
          />
        </div>
      ) : (
        <div className="absolute bottom-4 left-5 grid size-[96px] place-items-center rounded-full border-2 border-dashed border-white/20">
          <div className="size-10 rounded-full border-2 border-white/25" />
        </div>
      )}

      {/* botones de acción (abajo a la derecha) */}
      <div className="absolute bottom-6 right-6 flex items-end gap-4">
        <button
          className={`pointer-events-auto grid size-[64px] place-items-center rounded-full border-2 text-[11px] font-bold uppercase tracking-wide text-white shadow-lg active:scale-95 ${
            snap.tired ? 'border-yellow-200/50 bg-yellow-600/40 text-white/60' : 'border-cyan-200/70 bg-cyan-600/55 active:bg-cyan-500/90'
          }`}
          style={{ touchAction: 'none' }}
          onPointerDown={sprint(true)}
          onPointerUp={sprint(false)}
          onPointerCancel={sprint(false)}
          onPointerLeave={sprint(false)}
        >
          Correr
        </button>
        {armed && (
          <button
            className="pointer-events-auto grid size-[72px] place-items-center rounded-full border-2 border-red-200/70 bg-red-500/60 text-[12px] font-bold uppercase tracking-wide text-white shadow-lg active:scale-95 active:bg-red-500/90"
            style={{ touchAction: 'none' }}
            onPointerDown={fire(true)}
            onPointerUp={fire(false)}
            onPointerCancel={fire(false)}
            onPointerLeave={fire(false)}
          >
            Disparar
          </button>
        )}
        <button
          className={`pointer-events-auto mb-10 grid size-[84px] place-items-center rounded-full border-2 text-[14px] font-bold uppercase tracking-wide shadow-lg transition active:scale-95 ${
            ready ? 'border-violet-200 bg-violet-600/85 text-white animate-pulse' : 'border-white/30 bg-slate-900/45 text-white/60'
          }`}
          style={{ touchAction: 'none' }}
          onPointerDown={use}
        >
          Usar
        </button>
      </div>

      {/* pausa y logros (arriba, junto a los paneles de la derecha) */}
      <div className="absolute top-2.5 flex flex-col gap-2" style={{ right: topRight }}>
        <button onPointerDown={(e) => { e.preventDefault(); onPause() }} className="pointer-events-auto grid size-10 place-items-center rounded-full border border-white/30 bg-slate-900/70 text-white shadow" aria-label="Pausa">
          <svg viewBox="0 0 16 16" className="size-4" fill="currentColor"><rect x="3" y="2" width="3.5" height="12" rx="1" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" /></svg>
        </button>
        <button onPointerDown={(e) => { e.preventDefault(); onAchievements() }} className="pointer-events-auto grid size-10 place-items-center rounded-full border border-white/30 bg-slate-900/70 text-amber-300 shadow" aria-label="Logros">
          <svg viewBox="0 0 16 16" className="size-[18px]" fill="currentColor"><path d="M4 1h8v2h3v2a3 3 0 0 1-3 3h-.3A4 4 0 0 1 9 10.9V13h2v2H5v-2h2v-2.1A4 4 0 0 1 4.3 8H4a3 3 0 0 1-3-3V3h3zm0 3.5H2.5V5A1.5 1.5 0 0 0 4 6.5zm8 0v2A1.5 1.5 0 0 0 13.5 5v-.5z" /></svg>
        </button>
      </div>
    </div>
  )
}
