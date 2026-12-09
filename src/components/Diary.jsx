import { useEffect, useMemo, useRef, useState } from 'react'
import { DIARY_CATS, diaryShown } from '../game/diary'
import { drawEnemy, makeEnemy } from '../game/aliens'
import { drawBoss, makeBoss } from '../game/bosses'
import { drawBoulder } from '../game/boulders'
import { drawMember } from '../game/crew'
import { visitorById } from '../game/visitors'
import { moon } from '../game/moons'
import { renderFit } from './fitDraw'
import { Key } from './Hud'
import { Close } from './Icons'
import { L, tr } from '../i18n'

// Roca de muestra para dibujar un mineral (siempre la misma forma)
function sampleRock(mineral) {
  const r = 42
  const pts = Array.from({ length: 9 }, (_, k) => {
    const a = (k / 9) * Math.PI * 2
    return [Math.cos(a) * r * (0.9 + 0.1 * Math.sin(k * 2.7)), Math.sin(a) * r * (0.86 + 0.1 * Math.cos(k * 1.9))]
  })
  const gems = [[-12, -8, 9, 0.4], [10, -12, 8, 1.2], [4, 8, 10, 2.1], [-14, 12, 7, 0.9], [18, 6, 6, 2.6]].map(([x, y, s, a]) => ({ x, y, s, a }))
  return { r, pts, tone: 1, big: false, mineral, gems }
}

// Dibujo de cada entrada (con las mismas funciones que el juego)
function drawEntry(o, d) {
  if (d.cat === 'creatures') drawEnemy(o, makeEnemy(d.id, 0, 0), 0, 0, 0)
  else if (d.cat === 'bosses') {
    const b = makeBoss(d.id, 0, 0)
    if (b.id === 'larva') b.trail = Array.from({ length: 40 }, (_, k) => [-k * 3.2, 0]) // que se vea el cuerpo
    drawBoss(o, b, 0, 0, 0, (x, y) => [x, y])
  } else if (d.cat === 'minerals') drawBoulder(o, 0, 0, sampleRock(d.id), moon(0), 0.6)
  else drawMember(o, { ...visitorById(d.id), k: 3 })
}

function Picture({ d, found, w, h }) {
  const ref = useRef(null)
  useEffect(() => {
    renderFit(ref.current, w, h, (o) => drawEntry(o, d), { silhouette: !found, maxScale: 3 })
  }, [d, found, w, h])
  return <canvas ref={ref} style={{ width: w, height: h }} />
}

const HINT = {
  creatures: 'Sigue explorando la Luna y las cuevas: anda por ahí.',
  bosses: 'Vive al fondo de alguna cueva.',
  minerals: 'Busca rocas con vetas de colores y pícalas.',
  crew: 'Alguien de la estación anda perdido por la Luna.',
} // (se traducen con tr al enseñarlos, como el resto de textos del diario)

// Diario del operario: un cuaderno de campo abierto sobre la mesa del Dormitorio.
// Izquierda: las fichas de la sección elegida (lo que no has encontrado sale en sombra).
// Derecha: la ficha elegida con su foto, sus datos y tus notas.
export default function Diary({ state, onClose }) {
  const s = state
  // lo que no habías leído al abrir sigue marcado como nuevo mientras el diario esté abierto
  const [read] = useState(() => new Set(s.diaryRead ?? []))
  // solo lo de las lunas a las que ya has llegado: lo de las siguientes se añade al empezar cada luna
  const ALL = useMemo(() => diaryShown(s), [s])
  const found = useMemo(() => new Set(ALL.filter((d) => d.found(s)).map((d) => d.key)), [ALL, s])
  const firstNew = ALL.find((d) => found.has(d.key) && !read.has(d.key))
  const [cat, setCat] = useState(firstNew?.cat ?? 'creatures')
  const list = ALL.filter((d) => d.cat === cat)
  const [sel, setSel] = useState(firstNew?.key ?? list[0].key)
  const cur = ALL.find((d) => d.key === sel) ?? list[0]
  const isFound = found.has(cur.key)
  const C = DIARY_CATS.find((c) => c.id === cat)
  const pickCat = (id) => {
    setCat(id)
    const l = ALL.filter((d) => d.cat === id)
    setSel((l.find((d) => found.has(d.key) && !read.has(d.key)) ?? l.find((d) => found.has(d.key)) ?? l[0]).key)
  }

  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-slate-950/70 backdrop-blur-sm font-game" onMouseDown={onClose}>
      <div className="diary-open relative mt-6 w-[min(1000px,96%)] h-[min(620px,88%)]" onMouseDown={(e) => e.stopPropagation()}>
        {/* cintas de las secciones, asomando por arriba del cuaderno */}
        <div className="absolute -top-8 left-12 flex gap-2">
          {DIARY_CATS.map((c) => {
            const n = ALL.filter((d) => d.cat === c.id)
            const f = n.filter((d) => found.has(d.key)).length
            const fresh = n.some((d) => found.has(d.key) && !read.has(d.key))
            const on = c.id === cat
            return (
              <button
                key={c.id}
                onClick={() => pickCat(c.id)}
                className={`relative cursor-pointer rounded-t-[4px] px-4 pt-1.5 text-[13px] font-bold uppercase tracking-wide text-white transition-all ${on ? 'h-12 pb-5' : 'h-10 pb-3 opacity-80 hover:opacity-100 hover:h-11'}`}
                style={{ background: c.color, boxShadow: 'inset 0 -6px 8px rgba(0,0,0,0.18)' }}
              >
                {tr(c.name)} <span className="opacity-75 tabular-nums">{f}/{n.length}</span>
                {fresh && <span className="absolute -top-1.5 -right-1.5 size-3.5 rounded-full bg-amber-300 ring-2 ring-[#4a2c17] animate-pulse" />}
              </button>
            )
          })}
        </div>
        {/* tapas de cuero */}
        <div className="absolute inset-0 rounded-[16px] bg-[#4a2c17]" style={{ boxShadow: '0 30px 80px rgba(0,0,0,0.6), inset 0 0 0 3px #2e1a0c, inset 0 0 40px rgba(0,0,0,0.45)' }} />
        <button onClick={onClose} className="absolute -right-3 -top-3 z-10 grid size-9 cursor-pointer place-items-center rounded-full bg-[#2e1a0c] text-amber-100 ring-2 ring-amber-900 hover:bg-[#3d2412]" aria-label={L('Cerrar diario', 'Close diary', 'Tagebuch schließen')}>
          <Close className="size-4" />
        </button>
        {/* hojas */}
        <div className="absolute inset-[14px] grid grid-cols-2 overflow-hidden rounded-[6px]">
          {/* hoja izquierda: fichas */}
          <section className="diary-page diary-left flex min-h-0 flex-col py-5 pl-14 pr-8">
            <span className="text-[11px] font-bold uppercase tracking-[0.25em] text-[#8a6f4e]">{L('Bitácora · Operario B-07', 'Logbook · Operator B-07', 'Logbuch · Bediener B-07')}</span>
            <h2 className="text-[26px] font-bold leading-tight" style={{ color: C.color, filter: 'brightness(0.7)' }}>{tr(C.name)}</h2>
            <Progress found={found.size} total={ALL.length} />
            <div className="mt-3 grid min-h-0 grid-cols-3 content-start gap-3 overflow-y-auto pr-1 pb-2">
              {list.map((d, k) => {
                const f = found.has(d.key)
                const on = d.key === cur.key
                return (
                  <button
                    key={d.key}
                    onClick={() => setSel(d.key)}
                    className={`relative cursor-pointer rounded-[3px] bg-[#fffaf0] px-1.5 pt-2 pb-1.5 text-center shadow-[0_2px_4px_rgba(60,40,20,0.25)] transition ${on ? 'ring-2 ring-[#6b4a2b] -translate-y-0.5' : 'hover:-translate-y-0.5'}`}
                    style={{ rotate: `${((k * 37) % 5) - 2}deg` }}
                  >
                    <span className="absolute -top-1.5 left-1/2 h-3 w-10 -translate-x-1/2 rotate-[-3deg] bg-amber-200/70" />
                    <div className="grid place-items-center rounded-[2px] bg-[#1e2433]" style={{ height: 62 }}>
                      <Picture d={d} found={f} w={92} h={56} />
                    </div>
                    <div className={`mt-1 truncate text-[13px] font-bold ${f ? 'text-[#2b2118]' : 'text-[#a8977d]'}`}>{f ? tr(d.name) : '???'}</div>
                    {f && !read.has(d.key) && <span className="diary-stamp absolute -right-1.5 top-6 bg-[#fffaf0] px-1 text-[10px]">{L('NUEVO', 'NEW', 'NEU')}</span>}
                  </button>
                )
              })}
            </div>
          </section>
          {/* hoja derecha: la ficha elegida (pasa la hoja al cambiar) */}
          <section key={cur.key} className="diary-page diary-turn flex min-h-0 flex-col items-center px-10 py-6">
            <div className="relative rotate-[1.5deg] bg-white p-3 pb-8 shadow-[0_6px_14px_rgba(60,40,20,0.35)]">
              <span className="absolute -top-3 left-1/2 h-6 w-24 -translate-x-1/2 rotate-[2deg] bg-amber-200/70" />
              <div className="grid place-items-center bg-[#1e2433]" style={{ width: 300, height: 170 }}>
                <Picture d={cur} found={isFound} w={280} h={150} />
              </div>
              <span className="absolute bottom-2 left-0 right-0 text-center text-[13px] italic text-slate-500">{isFound ? tr(cur.name) : L('sin identificar', 'unidentified', 'nicht identifiziert')}</span>
            </div>
            {isFound ? (
              <div className="mt-5 w-full">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-[28px] font-bold leading-none text-[#2b2118]">{tr(cur.name)}</h3>
                  {cur.facts(s)[0] === 'Derrotado' && <span className="diary-stamp px-2 py-0.5 text-[13px]">{L('DERROTADO', 'DEFEATED', 'BESIEGT')}</span>}
                  {cur.facts(s)[0] === 'En la tripulación' && <span className="diary-stamp diary-stamp-green px-2 py-0.5 text-[13px]">{L('RESCATADO', 'RESCUED', 'GERETTET')}</span>}
                </div>
                <p className="mt-3 text-[16px] leading-[28px] text-[#3a2c1e]">{tr(cur.text)}</p>
                <ul className="mt-2 space-y-0 text-[15px] leading-[28px] text-[#3a2c1e]">
                  {cur.facts(s).map((x) => (
                    <li key={x} className="flex items-center gap-2">
                      <span className="inline-block size-2 rotate-45 bg-[#6b4a2b]" /> {tr(x)}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="mt-6 text-center">
                <h3 className="text-[34px] font-bold leading-none text-[#a8977d]">???</h3>
                <p className="mt-3 text-[16px] leading-[28px] text-[#5c4a36]">{L('Aún no lo has encontrado.', 'You have not found it yet.', 'Noch nicht gefunden.')}</p>
                <p className="text-[15px] italic leading-[28px] text-[#8a6f4e]">{tr(HINT[cur.cat])}</p>
              </div>
            )}
            <div className="mt-auto flex items-center gap-1.5 self-end pt-3 text-xs text-[#8a6f4e]">
              <Key k="Esc" /> {L('cerrar el diario', 'close the diary', 'Tagebuch schließen')}
            </div>
          </section>
        </div>
        {/* lomo: sombra en el centro donde se doblan las hojas */}
        <div
          className="pointer-events-none absolute top-[14px] bottom-[14px] left-1/2 w-20 -translate-x-1/2"
          style={{ background: 'linear-gradient(90deg, transparent, rgba(60,35,15,0.18) 40%, rgba(40,20,5,0.4) 50%, rgba(60,35,15,0.18) 60%, transparent)' }}
        />
      </div>
    </div>
  )
}

function Progress({ found, total }) {
  return (
    <div className="mt-1 flex items-center gap-3">
      <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-[#b9a27f] bg-[#efe3c6]">
        <div className="h-full rounded-full bg-[#6b4a2b]" style={{ width: `${(found / total) * 100}%` }} />
      </div>
      <span className="text-[13px] font-bold tabular-nums text-[#6b4a2b]">
        {found} / {total} {L('descubierto', 'discovered', 'entdeckt')}
      </span>
    </div>
  )
}
