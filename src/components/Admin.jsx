import { TOOLS } from '../game/config'
import { VEHICLES, rideIdx } from '../game/vehicles'
import { WEAPONS } from '../game/aliens'
import { ROBOTS } from '../game/robots'
import { CAVES } from '../game/cave'
import { BOSSES } from '../game/bosses'
import { btn, Key, panel } from './Hud'
import { Close } from './Icons'

// Piezas del panel
const B = ({ children, on, danger, ...p }) => (
  <button
    {...p}
    className={`${btn} px-2.5 py-1.5 text-xs ${danger ? 'bg-red-600 hover:bg-red-500' : on ? 'bg-emerald-500 text-slate-950' : 'bg-slate-700 hover:bg-slate-600'} text-white`}
  >
    {children}
  </button>
)
const Sec = ({ title, children }) => (
  <section className="flex flex-col gap-2">
    <span className="ui-label text-amber-400/90">{title}</span>
    <div className="flex flex-wrap gap-1.5">{children}</div>
  </section>
)
const Sel = ({ value, options, onChange }) => (
  <select
    value={value}
    onChange={(e) => onChange(Number(e.target.value))}
    className="bg-slate-800 border border-slate-600 px-2 py-1 text-xs font-bold text-white"
  >
    {options.map((o, i) => (
      <option key={i} value={o.value ?? i}>
        {o.label ?? o}
      </option>
    ))}
  </select>
)


// Menú de administrador para hacer pruebas (tecla º o F2). `act(nombre, valor)` lo ejecuta App.
export default function Admin({ snap, flags, act, onClose }) {
  return (
    <div className="absolute inset-0 z-30 grid place-items-center bg-slate-950/50 font-game text-white" onMouseDown={onClose}>
      <div className={`${panel} w-[min(900px,95%)] max-h-[90%] min-h-0 flex flex-col`} onMouseDown={(e) => e.stopPropagation()}>
        <div className="ui-hazard h-2" />
        <header className="flex items-center justify-between px-5 py-3 border-b border-white/10">
          <div>
            <h2 className="text-xl font-bold tracking-wide">MENÚ DE ADMINISTRADOR</h2>
            <p className="text-xs text-slate-400">Herramientas de prueba. Los cambios se guardan en la partida.</p>
          </div>
          <button onClick={onClose} className={`${btn} size-8 bg-white/10 hover:bg-white/20`} aria-label="Cerrar">
            <Close className="size-4" />
          </button>
        </header>
        <div className="grid md:grid-cols-2 gap-5 p-5 overflow-y-auto">
          <Sec title="Dinero y bidón">
            <B onClick={() => act('coins', 1e3)}>+1 K</B>
            <B onClick={() => act('coins', 1e6)}>+1 M</B>
            <B onClick={() => act('coins', 1e9)}>+1 B</B>
            <B onClick={() => act('coins', 1e12)}>+1 T</B>
            <B onClick={() => act('zeroCoins')}>Monedas a 0</B>
            <B onClick={() => act('bucket', 'fill')}>Llenar bidón</B>
            <B onClick={() => act('bucket', 'empty')}>Vaciar bidón</B>
            <B onClick={() => act('spins', 1)}>+1 tirada ruleta</B>
            <B onClick={() => act('spins', 10)}>+10 tiradas ruleta</B>
            <B onClick={() => act('spins', 0)}>Tiradas a 0</B>
          </Sec>
          <Sec title="Jugador">
            <B on={flags.god} onClick={() => act('god')}>Modo dios {flags.god ? 'ON' : 'OFF'}</B>
            <B onClick={() => act('speed')}>Velocidad ×{flags.speed}</B>
            <B onClick={() => act('heal')}>Curar</B>
            <B onClick={() => act('hurt')}>Recibir 25 de daño</B>
          </Sec>
          <Sec title="Equipo">
            <span className="flex items-center gap-1 text-xs">Herramienta <Sel value={snap.lv.size} options={TOOLS.map((t) => t.name)} onChange={(v) => act('tool', v)} /></span>
            <span className="flex items-center gap-1 text-xs">Vehículo <Sel value={rideIdx(snap)} options={VEHICLES
.map((v, i) => ({ label: v.name, value: i }))} onChange={(v) => act('veh', v)} /></span>
            <span className="flex items-center gap-1 text-xs">Arma <Sel value={snap.lv.gun || 0} options={WEAPONS.map((w) => w.name)} onChange={(v) => act('gun', v)} /></span>
            <span className="flex items-center gap-1 text-xs">Robots (4 bahías) <Sel value={-1} options={[{ label: '—', value: -1 }, ...ROBOTS.map((r, i) => ({ label: r.name, value: i }))]} onChange={(v) => v >= 0 && act('robots', v)} /></span>
            <B onClick={() => act('maxUpgrades')}>Mejoras al máximo</B>
            <B onClick={() => act('maxMoon')}>Todo al máximo de esta luna</B>
            <B onClick={() => act('maxAll')}>Todo al máximo</B>
          </Sec>
          <Sec title="Teletransporte">
            <B onClick={() => act('tp', ['base'])}>Base</B>
            {CAVES.map((c, i) => (
              <B key={'m' + i} onClick={() => act('tp', ['mouth', i])}>Boca cueva {i + 1}</B>
            ))}
            {CAVES.map((c, i) => (
              <B key={'c' + i} onClick={() => act('tp', ['cave', i])}>Dentro cueva {i + 1}</B>
            ))}
            {CAVES.map((c, i) => (
              <B key={'b' + i} onClick={() => act('tp', ['boss', i])}>Arena: {BOSSES[c.boss].name}</B>
            ))}
          </Sec>
          <Sec title="Combate">
            <B onClick={() => act('spawn', 'runner')}>Saltarín</B>
            <B onClick={() => act('spawn', 'brute')}>Bruto</B>
            <B onClick={() => act('spawn', 'titan')}>Titán</B>
            <B onClick={() => act('spawn', 'spitter')}>Escupidor</B>
            <B onClick={() => act('spawn', 'bomber')}>Chispa</B>
            <B onClick={() => act('killAll')}>Matar a todos (y al jefe)</B>
            <B onClick={() => act('resetBosses')}>Revivir jefes</B>
          </Sec>
          <Sec title="Progreso">
            <B onClick={() => act('discover')}>Descubrir cuevas</B>
            <B onClick={() => act('parts')}>Todas las piezas</B>
            <B onClick={() => act('cleanHere')}>Limpiar sector actual</B>
            <B danger onClick={() => act('finalBoss')}>Limpiar luna entera (sale el jefe final)</B>
            <B onClick={() => act('achAll')}>Todos los logros</B>
            <B onClick={() => act('achReset')}>Borrar logros</B>
            <B danger onClick={() => act('reset')}>Reiniciar partida</B>
          </Sec>
        </div>
        <footer className="flex items-center gap-2 px-5 pb-3 text-xs text-slate-400">
          <Key k="º" /> o <Key k="F2" /> abrir / cerrar
        </footer>
      </div>
    </div>
  )
}
