import { useEffect, useRef, useState } from 'react'
import GameCanvas from './components/GameCanvas'
import Hud from './components/Hud'
import Shop from './components/Shop'
import ToolShop from './components/ToolShop'
import Minimap from './components/Minimap'
import Garage from './components/Garage'
import Vehicles from './components/Vehicles'
import { VEHICLES } from './game/vehicles'
import { ROBOTS, robotCost } from './game/robots'
import { DONE_AT, START_ZONE, UNLOCK_AT, ZONES, neighbors, zoneReward } from './game/map'
import { moon } from './game/moons'
import { UPGRADES, cost, fmt, goal, newState } from './game/config'

const SAVE_KEY = 'barrendero_v2' // v2: partida nueva con las herramientas

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(SAVE_KEY))
    if (saved) {
      const base = newState()
      const st = { ...base, ...saved, lv: { ...base.lv, ...saved.lv } }
      for (const u of UPGRADES) if (u.max !== undefined) st.lv[u.id] = Math.min(st.lv[u.id], u.max)
      // partida del mapa antiguo (25 zonas): se conserva el dinero y las mejoras, el mapa empieza de nuevo
      if (st.zones !== ZONES) Object.assign(st, { zones: ZONES, sector: START_ZONE, unlocked: [START_ZONE], done: [] })
      return st
    }
  } catch {
    /* partida corrupta: empezamos de cero */
  }
  return { ...newState(), zones: ZONES }
}

export default function App() {
  // El estado vive en un ref (el motor lo muta 60 veces/s);
  // React solo toma una "foto" unas 10 veces por segundo para pintar la UI.
  const store = useRef(null)
  if (store.current === null) store.current = load()
  const engineRef = useRef(null)
  const [snap, setSnap] = useState(() => ({ ...store.current, clean: 0, zoneClean: [], event: null, buffs: {} }))
  const [shop, setShop] = useState(null)
  const [toast, setToast] = useState(null)

  const refresh = () =>
    setSnap({
      ...store.current,
      lv: { ...store.current.lv },
      bays: store.current.bays.map((b) => ({ ...b })),
      clean: engineRef.current?.clean ?? 0,
      zoneClean: [...(engineRef.current?.zoneClean ?? [])],
      event: engineRef.current?.event ? { ...engineRef.current.event } : null,
      buffs: { ...(engineRef.current?.buffs ?? {}) },
    })

  useEffect(() => {
    const ui = setInterval(() => {
      const s = store.current
      // ¿objetivo cumplido?
      const g = goal(s.goal)
      if (s.total >= g.target) {
        s.coins += g.reward
        s.goal++
        setToast({ text: `¡Objetivo cumplido! +${fmt(g.reward)} monedas`, id: Date.now() })
      }
      // mini-zonas (también las que limpian los robots sin ti): abrir vecinas y premiar las terminadas
      const zcAll = engineRef.current?.zoneClean ?? []
      let opened = false
      for (const z of [...s.unlocked]) {
        if ((zcAll[z] ?? 0) < UNLOCK_AT) continue
        for (const n of neighbors(z)) if (!s.unlocked.includes(n)) { s.unlocked.push(n); opened = true }
      }
      if (opened) setToast({ text: '¡Nuevas mini-zonas en el mapa!', id: Date.now() })
      const fin = s.unlocked.find((z) => (zcAll[z] ?? 0) >= DONE_AT && !s.done.includes(z))
      if (fin !== undefined) {
        const reward = zoneReward(s.done.length) * moon(s.moon).mult
        s.done.push(fin)
        s.coins += reward
        setToast({ text: `${fin === s.sector ? '¡Mini-zona limpia!' : '¡Tus robots han limpiado una mini-zona!'} +${fmt(reward)} monedas`, id: Date.now() })
        // ¿luna entera limpia? → siguiente luna, de otro color y con polvo más valioso
        if (s.done.length >= ZONES) {
          s.moon++
          s.sector = START_ZONE
          s.unlocked = [START_ZONE]
          s.done = []
          engineRef.current?.newMoon()
          const m = moon(s.moon)
          setToast({ text: `¡Luna completada! Ahora: ${m.name} · polvo ×${fmt(m.mult)}`, id: Date.now() })
        }
      }
      // avisos del motor (regalos, mejoras que se acaban...)
      const n = engineRef.current?.notices
      if (n?.length) setToast({ text: n.splice(0).pop(), id: Date.now() })
      refresh()
    }, 100)
    const saveState = () => localStorage.setItem(SAVE_KEY, JSON.stringify(store.current))
    const save = setInterval(saveState, 3000)
    const saveMap = setInterval(() => engineRef.current?.saveMap(), 10000)
    const onUnload = () => {
      saveState()
      engineRef.current?.saveMap()
    }
    window.addEventListener('beforeunload', onUnload)
    return () => {
      clearInterval(ui)
      clearInterval(save)
      clearInterval(saveMap)
      window.removeEventListener('beforeunload', onUnload)
    }
  }, [])

  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2500)
    return () => clearTimeout(t)
  }, [toast])

  useEffect(() => {
    const onKey = (e) => {
      const k = e.key.toLowerCase()
      if (k === 'p') setShop((v) => (v === 'upgrades' ? null : 'upgrades'))
      else if (k === 'h') setShop((v) => (v === 'tools' ? null : 'tools'))
      else if (k === 'r') setShop((v) => (v === 'robots' ? null : 'robots'))
      else if (k === 'v') setShop((v) => (v === 'vehicles' ? null : 'vehicles'))
      else if (k === 'escape') setShop(null)
      else if (k === 'e') goSell()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const buy = (id) => {
    const s = store.current
    const u = UPGRADES.find((x) => x.id === id)
    const c = cost(u, s.lv[id])
    if (s.coins < c || (u.max !== undefined && s.lv[id] >= u.max)) return
    s.coins -= c
    s.lv[id]++
    refresh()
  }

  // Comprar el siguiente vehículo
  const buyVehicle = () => {
    const s = store.current
    const next = (s.lv.veh || 0) + 1
    if (next >= VEHICLES.length || s.coins < VEHICLES[next].cost) return
    s.coins -= VEHICLES[next].cost
    s.lv.veh = next
    setToast({ text: `¡Ahora vas en ${VEHICLES[next].name}!`, id: Date.now() })
    refresh()
  }

  // Ir a la primera casilla, donde está el punto de venta
  const goSell = () => {
    engineRef.current?.goTo(START_ZONE)
    refresh()
  }

  // Garaje: aporta todo lo que puedas al siguiente robot de la bahía i
  const payBay = (i) => {
    const s = store.current
    const bay = s.bays[i]
    const next = bay.model + 1
    if (next >= ROBOTS.length) return
    const price = robotCost(i, next)
    const amount = Math.min(Math.floor(s.coins), price - bay.paid)
    if (amount <= 0) return
    s.coins -= amount
    bay.paid += amount
    if (bay.paid >= price) {
      bay.model = next
      bay.paid = 0
      setToast({ text: `Bahía ${i + 1}: ¡${ROBOTS[next].name}!`, id: Date.now() })
    }
    refresh()
  }

  const reset = () => {
    if (!confirm('¿Borrar toda la partida?')) return
    store.current = { ...newState(), zones: ZONES }
    localStorage.removeItem(SAVE_KEY)
    engineRef.current?.reset()
    setShop(null)
  }

  return (
    <div className="relative h-full flex bg-black">
      <GameCanvas store={store} engineRef={engineRef} />
      <Hud
        snap={snap}
        onShop={() => setShop('upgrades')}
        onTools={() => setShop('tools')}
        onRobots={() => setShop('robots')}
        onVehicles={() => setShop('vehicles')}
        onSell={goSell}
      />
      <Minimap snap={snap} onGo={(i) => { engineRef.current?.goTo(i); refresh() }} />
      {toast && (
        <div
          key={toast.id}
          className="pointer-events-none absolute top-24 left-1/2 -translate-x-1/2 z-10 font-game rounded-full bg-emerald-500 px-5 py-2 text-lg font-semibold text-white shadow-lg shadow-black/30"
        >
          {toast.text}
        </div>
      )}
      {shop === 'upgrades' && <Shop snap={snap} onBuy={buy} onClose={() => setShop(null)} onReset={reset} />}
      {shop === 'robots' && <Garage snap={snap} onPay={payBay} onClose={() => setShop(null)} />}
      {shop === 'vehicles' && <Vehicles snap={snap} onBuy={buyVehicle} onClose={() => setShop(null)} />}
      {shop === 'tools' && <ToolShop snap={snap} onBuy={buy} onClose={() => setShop(null)} />}
    </div>
  )
}
