import { useEffect } from 'react'
import { btn, panel } from './Hud'

// Pantalla al caer: «Has muerto» con Reaparecer, o (cooperativo contra el jefe final) «Te han
// derribado» con Observar, para mirar cómo siguen luchando tus compañeros.
// Enter, Espacio o E también la cierran.
export default function DeathScreen({ kind, onClose }) {
  useEffect(() => {
    const key = (ev) => { if (ev.code === 'Enter' || ev.code === 'Space' || ev.code === 'KeyE') { ev.preventDefault(); onClose() } }
    // un instante antes de aceptar teclas: si estabas disparando con Espacio no se cierra sola
    const t = setTimeout(() => window.addEventListener('keydown', key), 600)
    return () => { clearTimeout(t); window.removeEventListener('keydown', key) }
  }, [onClose])
  const down = kind === 'down'
  return (
    <div className="absolute inset-0 z-30 grid place-items-center font-game text-white" style={{ background: 'radial-gradient(circle at 50% 45%, rgba(60,0,0,0.55), rgba(10,0,0,0.88))' }}>
      <div className={`${panel} w-[min(380px,92%)] text-center`}>
        <div className="ui-hazard h-2" />
        <div className="p-6">
          <div className={`text-4xl font-black tracking-widest ${down ? 'text-amber-300' : 'text-red-400'} drop-shadow-[0_2px_0_rgba(0,0,0,0.6)]`}>
            {down ? 'TE HAN DERRIBADO' : 'HAS MUERTO'}
          </div>
          <p className="mt-3 text-sm text-slate-300">
            {down
              ? 'Tus compañeros siguen luchando contra el jefe. Si ganan, cobras igual.'
              : 'Pierdes el polvo que llevabas en el bidón. Reapareces en la base.'}
          </p>
          <button autoFocus onClick={onClose} className={`${btn} mt-5 w-full py-3 text-lg ${down ? 'bg-amber-400' : 'bg-[var(--color-hazard)]'} text-slate-950 hover:brightness-110`}>
            {down ? '👁 Observar' : '↻ Reaparecer'}
          </button>
        </div>
      </div>
    </div>
  )
}
