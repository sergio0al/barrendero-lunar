import { fmt } from '../game/config'
import { btn } from './Hud'
import { Cart, Coin, UpgradeIcon } from './Icons'

// Estrellas fijas para el fondo (posición pseudoaleatoria estable)
const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n) => { const s = Math.sin((i + 1) * n) * 43758.5453; return s - Math.floor(s) }
  return { x: r(12.9) * 100, y: r(78.2) * 100, s: 1 + r(3.1) * 2, o: 0.3 + r(9.7) * 0.7 }
})

const MODULES = [
  { id: 'upgrades', name: 'Laboratorio', sub: 'Mejoras: fuerza, bidón, valor del polvo…', color: 'from-amber-400 to-orange-500', ring: 'ring-amber-300', Icon: Cart },
  { id: 'tools', name: 'Taller', sub: 'Herramientas para barrer', color: 'from-violet-400 to-fuchsia-600', ring: 'ring-violet-300', Icon: UpgradeIcon.size },
  { id: 'robots', name: 'Hangar de robots', sub: 'Compra y mejora tus robots', color: 'from-teal-300 to-cyan-600', ring: 'ring-teal-200', Icon: UpgradeIcon.robot },
  { id: 'vehicles', name: 'Garaje', sub: 'Vehículos más rápidos y anchos', color: 'from-rose-400 to-red-600', ring: 'ring-rose-300', emoji: '🛵' },
]

// Cúpula de la base dibujada en SVG (decorativa)
function Dome() {
  return (
    <svg viewBox="0 0 320 120" className="w-full max-w-md" aria-hidden="true">
      <defs>
        <radialGradient id="glass" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#f0f9ff" />
          <stop offset="100%" stopColor="#38bdf8" stopOpacity="0.85" />
        </radialGradient>
      </defs>
      <ellipse cx="160" cy="112" rx="155" ry="8" fill="#0f172a" opacity="0.6" />
      <rect x="20" y="88" width="80" height="20" rx="6" fill="#64748b" />
      <rect x="220" y="88" width="80" height="20" rx="6" fill="#64748b" />
      <path d="M40 108 a32 32 0 0 1 64 0z" fill="url(#glass)" stroke="#94a3b8" strokeWidth="3" />
      <path d="M216 108 a32 32 0 0 1 64 0z" fill="url(#glass)" stroke="#94a3b8" strokeWidth="3" />
      <path d="M90 108 a70 70 0 0 1 140 0z" fill="url(#glass)" stroke="#cbd5e1" strokeWidth="4" />
      <path d="M160 38 v70 M110 60 q50 30 100 0 M98 86 q62 26 124 0" fill="none" stroke="#475569" strokeOpacity="0.35" strokeWidth="2" />
      <rect x="146" y="84" width="28" height="24" rx="6" fill="#0f172a" />
      <rect x="150" y="88" width="20" height="20" rx="4" fill="#4ade80" opacity="0.8" />
      <line x1="252" y1="78" x2="252" y2="50" stroke="#94a3b8" strokeWidth="3" />
      <circle cx="252" cy="48" r="5" fill="#f97316" className="animate-pulse" />
    </svg>
  )
}

export default function BaseMenu({ snap, onOpen, onClose }) {
  const fill = snap.cap > 0 ? Math.min(1, snap.bucket / snap.cap) : 0
  const empty = snap.bucket <= 0

  return (
    <div className="absolute inset-0 z-20 overflow-y-auto font-game text-white bg-gradient-to-b from-slate-950 via-indigo-950 to-slate-900">
      {STARS.map((s, i) => (
        <span key={i} className="absolute rounded-full bg-white" style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s, opacity: s.o }} />
      ))}
      {/* suelo lunar */}
      <div className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-500/40 to-transparent" />

      <div className="relative mx-auto flex min-h-full w-[min(980px,94vw)] flex-col items-center gap-5 py-8">
        <div className="text-center">
          <p className="text-sm font-bold tracking-[0.3em] text-sky-300">BIENVENIDO A LA</p>
          <h1 className="text-4xl font-bold">Base Lunar</h1>
        </div>
        <Dome />

        {/* Descarga del bidón */}
        <div className="w-full rounded-2xl bg-slate-900/80 ring-2 ring-sky-400/40 p-5 shadow-xl shadow-black/40">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="text-lg font-bold">Descarga de polvo</div>
              <div className="text-sm text-slate-400">
                {empty ? 'Bidón vacío. ¡Sal a barrer!' : 'Vaciando tu bidón en la tolva de la base…'}
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-right">
                <div className="text-xs font-semibold text-slate-400">Ganado en esta visita</div>
                <div className="flex items-center justify-end gap-1 text-2xl font-bold text-emerald-400 tabular-nums">
                  +<Coin className="size-6" /> {fmt(snap.sold)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold text-slate-400">Monedas</div>
                <div className="flex items-center justify-end gap-1 text-2xl font-bold text-amber-300 tabular-nums">
                  <Coin className="size-6" /> {fmt(snap.coins)}
                </div>
              </div>
            </div>
          </div>
          <div className="relative mt-3 h-7 rounded-full bg-slate-950/80 overflow-hidden">
            <div
              className={`h-full transition-[width] ${empty ? 'bg-slate-700' : 'bg-gradient-to-r from-slate-400 to-slate-300'}`}
              style={{ width: `${fill * 100}%` }}
            />
            <span className="absolute inset-0 grid place-items-center text-sm font-bold">
              {fmt(snap.bucket)} / {fmt(snap.cap)} kg en el bidón
            </span>
          </div>
        </div>

        {/* Módulos de compra */}
        <div className="grid w-full grid-cols-2 lg:grid-cols-4 gap-4">
          {MODULES.map((m) => (
            <button
              key={m.id}
              onClick={() => onOpen(m.id)}
              className={`group cursor-pointer rounded-2xl bg-slate-900/80 p-4 text-left ring-1 ring-white/10 hover:ring-2 hover:ring-white/40 transition hover:-translate-y-1 shadow-lg shadow-black/40`}
            >
              <div className={`mb-3 grid size-14 place-items-center rounded-full bg-gradient-to-br ${m.color} shadow-inner`}>
                {m.Icon ? <m.Icon className="size-7" /> : <span className="text-2xl">{m.emoji}</span>}
              </div>
              <div className="text-lg font-bold">{m.name}</div>
              <div className="text-sm text-slate-400">{m.sub}</div>
            </button>
          ))}
        </div>

        <button onClick={onClose} className={`${btn} mt-2 bg-white/10 hover:bg-white/20 px-6 py-3 text-lg`}>
          Salir de la base <span className="text-sm text-slate-300">(o camina con WASD)</span>
        </button>
      </div>
    </div>
  )
}
