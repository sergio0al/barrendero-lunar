import { CELL, UNIT, fmt, stats, tool } from './config'
import { HANDLE, drawTool } from './tools'
import { BASE, BIG, DONE_AT, MAP_W, START_ZONE, WORLD_H, WORLD_W, ZH, ZONES, ZW, average, decode, encode, mod, resample, wrapD, zoneAt, zoneDist, moonMapSize, setMapSize } from './map'
import { ROBOTS, drawRobot } from './robots'
import { VOLC_TEXT, ashK, clearVolcano, migrateVolc, robotFireK, isVolc } from './volcano'
import { volcBullet, volcCaveType, volcDraw, volcHud, volcMoonType, volcPhoenix, volcRobotTarget, volcTick, volcTouch } from './volcEngine'
import { COLD_CAVE, COLD_DRAIN, COLD_MAX, coldRamp, COLD_WARM, FREEZE_T, HEATER_R, ICE_TEXT, clearGeysers, coldK, geyserOf, glide, hasGrip, iceMove, isIce, isWarm, migrateIce, nearGeyser, robotIceK, snowK } from './ice'
import { drawColdBar, drawFrost, drawGeyser, drawIceBlock, drawSnow } from './iceDraw'
import { canisterScale, drawDustParticle, drawSweepCombo, sweepJuice, tickSweepFx } from './sweepfx'
import { moon } from './moons'
import { renderRock } from './surface'
import { atBaseDoor, drawBase, pushBase, underBase } from './station'
import { SUPER, brushOffset, drawVehicle, rideIdx, vehicle, vehicleExtras } from './vehicles'
import { trailDraw, trailTick } from './drive'
import { drawCanopy, drawKnees, drawSteer, drawToolArm, riderFrame, riderHands, riderLift, riderStyle, withRiderScale } from './rider'
import { ENEMY_COL, banner, bitBurst, coinBurst, comboKill, drawJuice, flash, tickJuice } from './juice'
import { SPIN_MOON, SPIN_NEW, addSpin, spin, tickSpins, wheelPrompt } from './roulette'
import { ENTRY, IH, IW, ROOMS, basePath, canWalk, drawInteriorDynamic, isExit, isLocked, lockedDoorNear, machineNear, nearDesk, nearWheel, padAt, renderInterior, roomAt, roomEntry, setUnlocked } from './interior'
import { ENEMIES, MAX_HP, WEAPONS, drawBlast, drawBullet, drawChest, drawCrystal, drawEnemy, drawOrb, drawWeapon, GRIP, iceType, makeEnemy, moonDmg, moonK, partyDmg, partyHp, weapon } from './aliens'
import { BOSSES, BOSS_DMG, caveBossFor, CONTACT_DMG, PHASE_NAMES, drawBoss, makeBoss, phaseOf, updateBoss } from './bosses'
import { drawPart } from './parts'
import { PARTS } from './parts'
import { moonUnlocks } from './unlocks'
import { CAVES, MOUTH_R, TILE, activeCave, caveOpen, caveWalk, drawCaveMouth, generateCave, renderCaveTile } from './cave'
import { BODY_R, SPRINT_MUL, STAMINA_DRAIN, STAMINA_REGEN, STAMINA_WAIT, TIRED_MUL, TIRED_UNTIL, drawPlayer } from './player'
import { suitById } from './suits'
import { drawCrew, drawStray, makeCrew, roomHost, updateCrew } from './crew'
import { LOST_EVERY, LOST_LEAVE, LOST_TALK, VISITORS, hasSkill, visitorById } from './visitors'
import { FIRST_QUEST, QUESTS, QUEST_GAP, makeQuest, questDone } from './quests'
import { foeNear, fireMate, freeId, makeMate, mateShooting, mateTip, moonPlayers, playerSuit, tickTeam, updateMate } from './coop'
import { t } from '../i18n'
import { fx, gunOf, lvOf } from './skills'
import { BEACON_R, MACHINES, beacons, drawBeacon, drawCaveExit, refineRate } from './structures'
import { caveFlow, navStep } from './nav'

// Críticos: cada impacto tiene esta probabilidad (más con «Puntería») de hacer CRIT_MULT veces el daño
const CRIT_CHANCE = 0.15
const CRIT_MULT = 2
const MOON_TRANS = 6.5 // s que dura el viaje a la luna siguiente (tras el jefe final)

// Vida del Núcleo Lunar en cada luna. Se calcula con el arma más potente que se vende en esa luna
// (su daño «útil»: de cada ráfaga, como mucho 3 balas le dan) para que con ella dure ~75 s solo, y
// un 25 % más por luna, porque el árbol (Munición, Gatillo, Puntería) también sube: así sigue siendo
// difícil con lo que tienes. Antes crecía ×1,8 por luna sin mirar las armas (a partir de la luna 3,
// sin armas nuevas, era imposible). Con más jugadores aguanta mucho más: +95 % por cada uno de más.
export function finalHp(moonLv, party = 1) {
  const w = [...WEAPONS].reverse().find((q) => (q.moon ?? 0) <= moonLv) ?? WEAPONS[WEAPONS.length - 1]
  const dps = w.dmg * w.rate * Math.min(w.shots, 3)
  return Math.round(75 * dps * 1.25 ** moonLv * (1 + 0.95 * Math.max(0, party - 1)))
}
const CHEST_OPEN = 0.9 // s que tarda un cofre en abrirse
const CHEST_REACH = 62 // px desde los que se puede abrir un cofre
const BEACON_SPEED = 0.6 // las balizas venden más despacio que la tolva de la base
const BEACON_PRICE = 0.8 // y pagan el 80 % del precio
const fmtDmg = (d) => String(Math.round(d * 10) / 10)
import { setWorldSeed, boulders, bouldersNear, drawBoulder, drawMineralTag, hitsBoulder, liveBoulders, localHit, mineralById, pushOut, setMined } from './boulders'
import { SITE_R, doorXY, drawStation, padXY, siteXY } from './sites'
import { LOCKERS, drawStationDoor, drawStationLive, lampGlow, lampHoles, makeStation, renderStationTile } from './research'
import { EVENT_GAP, EVENT_TTL, FIRST_EVENT, drawGift, kindById, pickKind } from './events'
import { uiScale } from '../ui'
import { settings } from '../settings'
import { setMood, sfx } from './audio'
import { COOL_T, MAGMA } from './finalboss'
import { FINAL, GLACIER, LAVA_TALK, ROCK_FALL_T, drawFinalBoss, drawFinalGround, drawFinalOrb, drawFinalScreen, drawFinalWarnings, drawLavaRock, drawMark, drawRockFall, finalBlocks, finalHits, finalName, lightFire, makeFinal, nearLitFire, updateFinal } from './finalboss'

const BOSS_DEATH = 1.4 // segundos que tarda el jefe en reventar

const COLS = ZW / CELL
const ROWS = ZH / CELL
const TRANS_T = 0.55 // s que dura cada mitad de la animación de entrar/salir de la base
const EXTRACT_T = 1.3 // s que dura el haz de extracción antes de salir de una cueva
const RETURN_T = 6 // s que tarda un robot lleno en ir a la base a vaciarse
// puntos (en radios) donde mira un robot para saber cuánto polvo hay
const PROBE = [[0, 0], [0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5], [0.35, 0.35], [-0.35, 0.35], [0.35, -0.35], [-0.35, -0.35]]
const zoneX = (i) => (i % MAP_W) * ZW
const zoneY = (i) => Math.floor(i / MAP_W) * ZH

// Placa con esquinas recortadas (estilo de la interfaz) centrada en x
// Bidón bajo el barrendero: dibujito del bidón que se llena, «26 / 80 KG», porcentaje y barra por tramos.
// El color va de verde (vacío) a amarillo, naranja y rojo (lleno); lleno, el marco late en rojo.
function drawBidon(g, x, y, kg, cap, gulp, t) {
  const k = Math.min(1, kg / Math.max(1e-9, cap)), full = kg >= cap
  const col = full ? '#ef4444' : k < 0.5 ? '#4ade80' : k < 0.8 ? '#facc15' : '#fb923c'
  g.save()
  g.font = '700 12px "Chakra Petch", system-ui'
  const num = fmt(Math.floor(kg)), tot = ` / ${fmt(cap)}`
  const nw = g.measureText(num).width
  g.font = '600 11px "Chakra Petch", system-ui'
  const tw = g.measureText(tot + ' KG').width
  g.font = '700 11px "Chakra Petch", system-ui'
  const pw = g.measureText(full ? 'LLENO' : '100%').width
  const W = Math.max(112, 7 + 13 + 7 + nw + tw + 8 + pw + 7), H = 27, L = x - W / 2, T = y - 2
  // fondo y marco (lleno: rojo que late)
  const pulse = full ? 0.5 + 0.5 * Math.sin(t * 7) : 0
  g.fillStyle = 'rgba(0,0,0,0.3)'; g.beginPath(); g.roundRect(L + 2, T + 3, W, H, 8); g.fill()
  const bg = g.createLinearGradient(0, T, 0, T + H)
  bg.addColorStop(0, full ? `rgba(127,29,29,${0.92 + pulse * 0.08})` : 'rgba(30,41,59,0.95)'); bg.addColorStop(1, full ? 'rgba(69,10,10,0.95)' : 'rgba(15,23,42,0.95)')
  g.fillStyle = bg; g.beginPath(); g.roundRect(L, T, W, H, 8); g.fill()
  g.strokeStyle = col; g.globalAlpha = full ? 0.6 + pulse * 0.4 : 0.85; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1
  // el bidón: cuerpo, polvo dentro (con olas cuando entra), aros y tapón
  const bx = L + 7, by = T + 5, bw = 13, bh = 17
  g.fillStyle = '#0f172a'; g.beginPath(); g.roundRect(bx, by, bw, bh, 3); g.fill()
  if (k > 0) {
    g.save(); g.beginPath(); g.roundRect(bx + 1.5, by + 1.5, bw - 3, bh - 3, 2); g.clip()
    const lvl = by + 1.5 + (bh - 3) * (1 - k), wv = gulp * 1.5
    g.fillStyle = col
    g.beginPath(); g.moveTo(bx, by + bh)
    for (let i = 0; i <= 6; i++) g.lineTo(bx + (i / 6) * bw, lvl + Math.sin(t * 9 + i * 1.3) * wv)
    g.lineTo(bx + bw, by + bh); g.closePath(); g.fill()
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(bx + 2.5, lvl, 2, bh) // brillo
    g.restore()
  }
  g.strokeStyle = '#cbd5e1'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(bx, by, bw, bh, 3); g.stroke()
  g.strokeStyle = 'rgba(203,213,225,0.45)'; g.lineWidth = 1
  for (const r of [0.33, 0.66]) { g.beginPath(); g.moveTo(bx + 1, by + bh * r); g.lineTo(bx + bw - 1, by + bh * r); g.stroke() }
  g.fillStyle = '#f97316'; g.fillRect(bx + 3.5, by - 2.5, 6, 3)
  // números
  const tx = bx + bw + 7
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'
  g.font = '700 12px "Chakra Petch", system-ui'; g.fillStyle = '#fff'; g.fillText(num, tx, T + 13)
  g.font = '600 11px "Chakra Petch", system-ui'; g.fillStyle = '#94a3b8'; g.fillText(tot + ' KG', tx + nw, T + 13)
  g.textAlign = 'right'; g.font = '700 11px "Chakra Petch", system-ui'; g.fillStyle = col
  g.fillText(full ? 'LLENO' : `${Math.floor(k * 100)}%`, L + W - 7, T + 13)
  // barra por tramos
  const n = 10, x0 = tx, x1 = L + W - 7, gap = 1.5, sw = (x1 - x0 - gap * (n - 1)) / n, sy = T + 18
  for (let i = 0; i < n; i++) {
    const f = Math.max(0, Math.min(1, k * n - i)), sx = x0 + i * (sw + gap)
    g.fillStyle = 'rgba(255,255,255,0.1)'; g.fillRect(sx, sy, sw, 4)
    if (f > 0) { g.fillStyle = col; g.fillRect(sx, sy, sw * f, 4) }
  }
  // brillo en la punta mientras entra polvo
  if (gulp > 0 && !full) { const px = x0 + (x1 - x0) * k; g.fillStyle = `rgba(255,255,255,${gulp})`; g.fillRect(px - 2, sy - 1, 4, 6) }
  g.restore()
}

function plate(g, x, y, w, h, fill, stroke) {
  const c = Math.min(7, h / 3)
  g.beginPath()
  g.moveTo(x - w / 2 + c, y); g.lineTo(x + w / 2, y); g.lineTo(x + w / 2, y + h - c)
  g.lineTo(x + w / 2 - c, y + h); g.lineTo(x - w / 2, y + h); g.lineTo(x - w / 2, y + c); g.closePath()
  g.fillStyle = fill; g.fill()
  if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke() }
}

// Punto de aparición: justo fuera de la puerta de la base
// (se lee de BASE cada vez: la base cambia de sitio con el tamaño del mapa)
// Lo que hay en una cueva mientras se juega en ella (online: el anfitrión lleva a la vez las cuevas
// en las que hay invitados, y se las cambia por las suyas un momento para moverlas; ver online.js)
export const FIGHT = ['cave', 'caveSpawned', 'enemies', 'bullets', 'orbs', 'rings', 'marks', 'boss', 'bossDeath', 'dropAt', 'blasts', 'floats']

export const SPAWN = { get x() { return BASE.x }, get y() { return BASE.y + BASE.r * 1.9 } }

export class Engine {
  // mapKey = dónde se guarda el polvo de esta partida (cada ranura tiene la suya)
  constructor({ bg, dust, ov }, store, mapKey = 'barrendero_slot1_map') {
    this.mapKey = mapKey
    this.c = { bg, dust, ov }
    this.store = store // ref.current con el estado de la partida
    const s0 = store.current
    if (s0?.newStuff != null) { s0.newRooms = [...new Set(moonUnlocks(s0.newStuff).map((x) => x.roomId))]; delete s0.newStuff } // aviso viejo → paseo por las salas
    migrateIce(store.current) // partidas de antes de la Luna Glacial (escaleras de objetos con 2 puestos más)
    migrateVolc(store.current) // y de antes de la Luna Volcánica (3 puestos más)
    clearVolcano() // volcanes de otra partida abierta antes (otro mapa)
    this.cold = COLD_MAX // frío (Luna Glacial): a 0 te congelas un momento
    this.frozen = 0
    this.pl = { a: -Math.PI / 2, walk: 0, moving: false } // animación del barrendero
    this.keys = new Set()
    this.mates = [] // compañeros (cooperativo): de momento el jugador 2 local
    this.tip = null // dónde está la herramienta (mundo)
    this.brush = null // dónde está el cepillo del vehículo (mundo)
    this.particles = []
    this.floats = []
    this.robots = [] // robots que se simulan de verdad (en mini-zonas cargadas)
    this.zones = new Map() // mini-zonas cargadas: i → { dust, floor, small, img, dirty, cleanDirty }
    this.packed = {} // polvo comprimido del resto: i → { c, r, s, cl }
    this.zoneClean = new Array(ZONES).fill(0)
    this.event = null // { zone, x, y, kind, ttl } (x, y dentro de la mini-zona)
    this.eventTimer = FIRST_EVENT
    this.buffs = {}
    this.notices = []
    this.paused = false // con un menú abierto no te mueves
    this.inBase = false
    this.interior = null // lienzo con el interior de la base (se dibuja una vez)
    this.pad = null // plataforma de la base que pisas
    this.padEntered = null // lo recoge App para abrir la tienda de esa sala
    this.enemies = [] // enemigos (en la Luna o en la cueva)
    this.bullets = [] // tus disparos
    this.orbs = [] // disparos de los jefes
    this.rings = [] // ondas expansivas
    this.marks = [] // zonas marcadas que van a explotar
    this.blasts = [] // explosiones (solo se ven): { x, y, r, t, cave, color }
    this.boss = null
    this.bossDeath = null // animación de muerte del jefe: { b, t, pops, boom }
    this.final = null // jefe final (al limpiar la luna entera): ver finalboss.js
    this.slow = 0 // cámara lenta (s que quedan)
    this.crystals = []
    this.firing = false // botón del ratón pulsado
    this.aim = null // punto de la pantalla al que apuntas
    this.aimA = 0
    this.fireCd = 0
    this.alienTimer = 8
    this.crystalTimer = 3
    this.hurtCd = 0
    this.regenWait = 0
    this.hurtFlash = 0
    this.sellFloat = 0
    this.cave = null // plano de la cueva en la que estás
    this.caveMap = null // dibujo de esa cueva
    this.dark = null // lienzo de oscuridad (cuevas)
    this.prompt = null // aviso "pulsa E" que se muestra encima del barrendero
    this.ePressed = false
    this.stick = null // joystick táctil: { x, y } de -1 a 1 (lo pone TouchControls)
    this.touch = false // jugando con el dedo: los avisos no dicen «Pulsa E»
    if (!this.s.rescued) this.s.rescued = [] // astronautas perdidos que ya llevaste a la base
    this.crew = makeCrew(this.s.rescued.map(visitorById).filter(Boolean)) // astronautas que trabajan en la base
    this.talkTo = null // astronauta con el que acabas de hablar (lo recoge Game.jsx)
    this.guide = null // flecha del tutorial: { scene, x, y } (Game.jsx la pone)
    this.god = false // admin: no recibes daño
    this.speedMul = 1 // admin: multiplicador de velocidad
    // estamina: correr (Shift) la gasta; si se agota vas cansado hasta recuperar un poco
    this.stamina = 100
    this.runK = 0 // 0..1: lo que llevas de carrerilla (Shift acelera poco a poco)
    this.staminaWait = 0
    this.tired = false
    this.selling = false
    this.shake = 0
    this.autoTimer = 0
    this.zoneTimer = 0
    this.cleanTimer = 0
    this.manageTimer = 0
    this.last = performance.now()
    setWorldSeed(this.s.seed ?? 0) // rocas y cuevas de esta partida
    this.loadMap()
    if (this.s.px === undefined) { this.s.px = SPAWN.x; this.s.py = SPAWN.y }
    this.s.sector = zoneAt(this.s.px, this.s.py)
    if (this.s.hp === undefined) this.s.hp = MAX_HP
    this.chestAnim = new Map() // cofre → segundos desde que se abrió (animación)
    this.chestSeen = new Map() // cofre → ¿estaba abierto la última vez que se dibujó?
    if (!this.s.parts) this.s.parts = []
    if (!this.s.scene) this.s.scene = 'moon'
    if (!this.s.caves) this.s.caves = [] // cuevas descubiertas
    if (!this.s.caveLoot) this.s.caveLoot = [] // cristales de cueva ya recogidos
    if (!this.s.rooms) this.s.rooms = [] // salas de la base compradas
    setUnlocked(this.s.rooms)
    if (!this.s.mined) this.s.mined = [] // rocas con mineral ya picadas en esta luna
    if (!this.s.notes) this.s.notes = [] // notas de la estación abandonada ya leídas
    this.readNote = null // terminal que acabas de leer (lo recoge Game.jsx)
    this.openDiary = false // has pulsado E en la mesa del diario (lo recoge Game.jsx)
    this.diaryNew = 0 // entradas del diario sin leer (Game.jsx lo mantiene al día): la mesa parpadea
    setMined(this.s.mined)
    this.mineProg = new Map() // roca → segundos picando
    this.shards = [] // trozos de roca al romperse
    if (this.s.scene === 'cave') this.loadCave(this.s.cave)
    this.resize()
  }

  get s() {
    return this.store.current
  }

  // En pantallas pequeñas se dibuja a más resolución y el navegador lo encoge (k = uiScale):
  // así en el móvil se ve el mismo trozo de Luna que en el ordenador, solo que más pequeño.
  resize() {
    const parent = this.c.ov.parentElement
    this.k = uiScale()
    this.cw = parent.clientWidth
    this.ch = parent.clientHeight
    this.W = Math.max(1, Math.round(this.cw / this.k))
    this.H = Math.max(1, Math.round(this.ch / this.k))
    for (const k in this.c) {
      this.c[k].width = this.W
      this.c[k].height = this.H
    }
  }

  // ---------- mini-zonas ----------
  // Devuelve la mini-zona i, cargándola si hace falta
  zone(i) {
    let z = this.zones.get(i)
    if (!z) {
      z = { dust: this.unpack(i), floor: null, small: null, img: null, dirty: true, cleanDirty: false }
      this.zones.set(i, z)
    }
    return z
  }

  // Polvo de la mini-zona i: descomprimido si ya la visitaste, lleno si no.
  // Si los robots la han limpiado sin ti, se aplican sus pasadas.
  unpack(i) {
    const p = this.packed[i]
    delete this.packed[i]
    const arr = p ? resample(decode(p.s, p.c * p.r), p.c, p.r, COLS, ROWS) : new Float32Array(COLS * ROWS).fill(1)
    const target = this.zoneClean[i] || 0
    if (target >= DONE_AT) arr.fill(0)
    else if (target > (p ? p.cl ?? target : 0) + 0.002) this.strokes(arr, target)
    for (const b of boulders(i)) {
      const rr = b.r * 0.8
      for (let cy = Math.max(0, Math.floor((b.y - rr) / CELL)); cy <= Math.min(ROWS - 1, Math.floor((b.y + rr) / CELL)); cy++)
        for (let cx = Math.max(0, Math.floor((b.x - rr) / CELL)); cx <= Math.min(COLS - 1, Math.floor((b.x + rr) / CELL)); cx++)
          if (Math.hypot((cx + 0.5) * CELL - b.x, (cy + 0.5) * CELL - b.y) < rr) arr[cy * COLS + cx] = 0
    }
    // alrededor y debajo de la base hay polvo como en el resto de la Luna. Una versión anterior lo quitaba
    // y dejaba halos limpios: en las partidas de entonces se vuelve a poner una sola vez
    if (i === START_ZONE && !this.s.baseDust) {
      this.s.baseDust = true
      if (target < DONE_AT) {
        const R = BASE.r * 4
        for (let cy = Math.max(0, Math.floor((ZH / 2 - R) / CELL)); cy <= Math.min(ROWS - 1, Math.floor((ZH / 2 + R) / CELL)); cy++)
          for (let cx = Math.max(0, Math.floor((ZW / 2 - R) / CELL)); cx <= Math.min(COLS - 1, Math.floor((ZW / 2 + R) / CELL)); cx++)
            if (underBase((cx + 0.5) * CELL - ZW / 2, (cy + 0.5) * CELL - ZH / 2, BASE.r)) arr[cy * COLS + cx] = 1
      }
    }
    return arr
  }

  // Pasadas de robot al azar sobre `arr` hasta que esté limpio al `target`
  strokes(arr, target) {
    const r = 30
    for (let k = 0; k < 900; k++) {
      if (k % 8 === 0 && average(arr) >= target) break
      let x = Math.random() * ZW, y = Math.random() * ZH, a = Math.random() * 6.28
      for (let j = 0; j < 30; j++) {
        this.sweepDust(arr, x, y, r, 1, Infinity)
        a += (Math.random() - 0.5) * 0.7
        x = Math.max(0, Math.min(ZW, x + Math.cos(a) * r * 0.6))
        y = Math.max(0, Math.min(ZH, y + Math.sin(a) * r * 0.6))
      }
    }
  }

  unload(i) {
    const z = this.zones.get(i)
    if (!z) return
    this.packed[i] = { c: COLS, r: ROWS, s: encode(z.dust), cl: this.zoneClean[i] }
    this.zones.delete(i)
  }

  // Mini-zonas que se ven en pantalla: [{ i, sx, sy }] (sx, sy = esquina en pantalla)
  visibleTiles() {
    const camX = this.s.px - this.W / 2, camY = this.s.py - this.H / 2
    const out = []
    for (let cy = Math.floor(camY / ZH); cy <= Math.floor((camY + this.H) / ZH); cy++)
      for (let cx = Math.floor(camX / ZW); cx <= Math.floor((camX + this.W) / ZW); cx++)
        out.push({ i: mod(cy, ZONES / MAP_W) * MAP_W + mod(cx, MAP_W), sx: cx * ZW - camX, sy: cy * ZH - camY })
    return out
  }

  // Se quedan cargadas las mini-zonas a tu alrededor (3x3) y las que se ven
  manageZones() {
    const here = zoneAt(this.s.px, this.s.py)
    const keep = new Set(this.visibleTiles().map((t) => t.i))
    // online: también las de alrededor de los invitados (el anfitrión barre por ellos)
    const near = this.mates.filter((m) => m.remote && !m.hidden).map((m) => zoneAt(m.x, m.y))
    for (const [i] of this.zones) if (zoneDist(i, here) > 1 && !keep.has(i) && !near.some((n) => zoneDist(i, n) <= 1)) this.unload(i)
  }

  saveMap() {
    try {
      const z = { ...this.packed }
      for (const [i, zz] of this.zones) z[i] = { c: COLS, r: ROWS, s: encode(zz.dust), cl: this.zoneClean[i] }
      localStorage.setItem(this.mapKey, JSON.stringify({ z, clean: this.zoneClean }))
    } catch {
      /* sin espacio: solo se pierde el detalle del polvo */
    }
  }

  loadMap() {
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    try {
      for (const k of ['barrendero_v2_map', 'barrendero_v3_map']) localStorage.removeItem(k) // mapas antiguos
      const m = JSON.parse(localStorage.getItem(this.mapKey))
      if (!m || m.clean?.length !== ZONES) return
      this.packed = m.z
      this.zoneClean = m.clean
    } catch {
      /* mapa corrupto: empezamos con todo el polvo */
    }
  }

  reset() {
    localStorage.removeItem(this.mapKey)
    this.zones.clear()
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    this.robots = []
    this.s.px = SPAWN.x
    this.s.py = SPAWN.y
    this.s.scene = 'moon'
    this.clearFight()
    this.crystals = []
    this.s.mined = []
    setMined([])
    this.mineProg.clear()
  }

  // Luna nueva: todo el polvo vuelve, con los colores de la siguiente luna
  newMoon() {
    clearGeysers() // los géiseres de la Luna Glacial dependen del mapa (rocas, tamaño)
    clearVolcano() // y los volcanes, ríos y costras de la Volcánica
    // cada luna es más grande que la anterior (nunca encoge: las partidas de antes ya eran grandes)
    const size = this.s.seed ? Math.max(moonMapSize(this.s.moon), BIG) : BIG // (el mapa clásico no cambia)
    if (size !== BIG) {
      setMapSize(size)
      this.s.mapSize = size
      setWorldSeed(this.s.seed ?? 0) // rocas y cuevas repartidas por el mapa nuevo
      this.beaconList = null
      this.s.lost = null
      this.event = null
      this.crystals = []
    }
    this.s.scene = 'moon'
    this.s.px = SPAWN.x
    this.s.py = SPAWN.y
    this.s.sector = zoneAt(SPAWN.x, SPAWN.y)
    for (const m of this.mates) if (!m.remote) { m.x = mod(SPAWN.x + 45, WORLD_W); m.y = SPAWN.y }
    this.s.mined = [] // en la luna nueva vuelven a salir todos los minerales
    setMined([])
    this.mineProg.clear()
    this.zones.clear()
    this.packed = {}
    this.zoneClean = new Array(ZONES).fill(0)
    for (const b of this.s.bays) b.zone = null
    this.robots = []
    this.particles = []
    this.saveMap()
  }

  // ---------- lógica ----------
  // p = de quién: la partida (jugador 1) o la ficha de un invitado online (mate.p), con sus propias mejoras
  // valor del polvo: mejora «Polvo valioso» × luna × sinergia (sectores limpios) × memoria lunar (lunas completadas)
  price(p = this.s) {
    return stats.value(p.lv.value) * moon(this.s.moon).mult * (this.buffs.gold ? 2 : 1) * (hasSkill(this.s, 'value') ? 1.1 : 1)
      * fx.synergy(p, this.s.done?.length ?? 0) * fx.prestige(p, this.s.moon)
  }
  toolRadius(p = this.s) {
    return stats.radius(p.lv.size) * (this.buffs.giant ? 1.6 : 1) * fx.reach(p)
  }
  maxHp(p = this.s) {
    return fx.maxHp(p)
  }
  maxStamina() {
    return fx.maxStamina(this.s)
  }
  // Jugadores en la partida (tú y tus compañeros, locales u online): la dificultad sube con ellos
  party() {
    return 1 + this.mates.length
  }
  // Depósito, velocidad, radio y fuerza de un robot con las mejoras del Laboratorio (las de la partida)
  bot(b) {
    const m = ROBOTS[b.model], s = this.s
    const heart = s.glacialHeart ? 1.1 : 1 // Corazón Glacial (ganar al Glaciar Vivo): +10 % para siempre
    return { ...m, tank: m.tank * fx.bottank(s), v: m.v * fx.botspeed(s) * heart, r: m.r * (1 + (fx.botpow(s) - 1) * 0.4), /* los cepillos industriales agrandan poco al robot (antes ×1,5) */ pow: m.pow * fx.botpow(s) * robotIceK(s.moon, b.model) * robotFireK(s.moon, b.model) * heart } // en el hielo, los robots normales rinden menos
  }
  capacity(p = this.s) {
    return stats.capacity(p.lv.cap) * (this.buffs.bag ? 3 : 1) * (hasSkill(this.s, 'cap') ? 1.15 : 1)
  }
  // Kilos «de botín»: rocas, cofres, taquillas y cristales pagan como N bidones de este tamaño. Crece
  // mucho más despacio que el bidón (antes pagaban bidones enteros y, con el bidón mejorado, daban
  // muchísimo): con el bidón inicial es igual, con uno 50 veces más grande, unas 5 veces menos.
  lootKg(p = this.s) {
    return Math.max(20, 6 * stats.capacity(p.lv.cap) ** 0.6)
  }
  room(p = this.s) {
    return Math.max(0, this.capacity(p) - p.bucket)
  }
  vehicle(p = this.s) {
    return vehicle(rideIdx(p))
  }
  // Aviso para un jugador: el 1 lo ve como siempre; a un invitado se le manda por la red
  tell(p, text) {
    if (p === this.s) this.notices.push(text)
    else (p.notes ||= []).push(text)
  }
  isDone(i) {
    return this.zoneClean[i] >= DONE_AT || this.s.done.includes(i)
  }

  // Barre un círculo en el polvo de una mini-zona (coordenadas locales). Devuelve kg (como mucho `room`).
  sweepDust(dust, x, y, r, pow, room) {
    if (room <= 0) return 0
    const r2 = r * r
    const c0 = Math.max(0, Math.floor((x - r) / CELL)), c1 = Math.min(COLS - 1, Math.floor((x + r) / CELL))
    const r0 = Math.max(0, Math.floor((y - r) / CELL)), r1 = Math.min(ROWS - 1, Math.floor((y + r) / CELL))
    let got = 0
    for (let cy = r0; cy <= r1; cy++) {
      const dy = (cy + 0.5) * CELL - y
      const h2 = r2 - dy * dy
      if (h2 < 0) continue
      // solo las celdas de esta fila que caen dentro del círculo (antes se miraba el cuadrado entero)
      const h = Math.sqrt(h2)
      const a0 = Math.max(c0, Math.ceil((x - h) / CELL - 0.5)), a1 = Math.min(c1, Math.floor((x + h) / CELL - 0.5))
      for (let cx = a0; cx <= a1; cx++) {
        const dx = (cx + 0.5) * CELL - x
        const d2 = dx * dx + dy * dy
        if (d2 > r2) continue
        const i = cy * COLS + cx
        const v = dust[i]
        if (v < 0.003) {
          dust[i] = 0
          continue
        }
        const w = Math.min(1, (r - Math.sqrt(d2)) / CELL)
        let take = Math.min(v, (v * pow + 0.01) * w)
        if ((got + take) * UNIT > room) {
          take = room / UNIT - got
          dust[i] -= take
          got += take
          return got * UNIT
        }
        dust[i] -= take
        got += take
      }
    }
    return got * UNIT
  }

  // Barre un círculo en coordenadas del mundo (puede tocar varias mini-zonas a la vez)
  sweepWorld(x, y, r, pow, room) {
    x = mod(x, WORLD_W)
    y = mod(y, WORLD_H)
    let got = 0
    for (let cy = Math.floor((y - r) / ZH); cy <= Math.floor((y + r) / ZH); cy++)
      for (let cx = Math.floor((x - r) / ZW); cx <= Math.floor((x + r) / ZW); cx++) {
        const i = mod(cy, ZONES / MAP_W) * MAP_W + mod(cx, MAP_W)
        const z = this.zone(i)
        const g = this.sweepDust(z.dust, x - cx * ZW, y - cy * ZH, r, pow, room - got)
        if (g > 0) { this.dirtyRect(z, x - cx * ZW, y - cy * ZH, r); z.cleanDirty = true; this.markDust(i, x - cx * ZW, y - cy * ZH, r) }
        got += g
      }
    return got
  }

  // Apunta el trozo de la textura de polvo de la mini-zona que hay que repintar (en vez de repintarla entera)
  dirtyRect(z, x, y, r) {
    if (z.dirty) return // ya se va a repintar entera
    const c0 = Math.max(0, Math.floor((x - r) / CELL)), c1 = Math.min(COLS - 1, Math.floor((x + r) / CELL))
    const r0 = Math.max(0, Math.floor((y - r) / CELL)), r1 = Math.min(ROWS - 1, Math.floor((y + r) / CELL))
    if (c1 < c0 || r1 < r0) return
    const d = z.dr
    if (!d) z.dr = [c0, r0, c1, r1]
    else { if (c0 < d[0]) d[0] = c0; if (r0 < d[1]) d[1] = r0; if (c1 > d[2]) d[2] = c1; if (r1 > d[3]) d[3] = r1 }
  }

  // Online (anfitrión): apunta qué trozo del polvo de la mini-zona i ha cambiado, para mandárselo a los invitados
  markDust(i, x, y, r) {
    if (!this.dustRects) return
    const c0 = Math.max(0, Math.floor((x - r) / CELL)), c1 = Math.min(COLS - 1, Math.floor((x + r) / CELL))
    const r0 = Math.max(0, Math.floor((y - r) / CELL)), r1 = Math.min(ROWS - 1, Math.floor((y + r) / CELL))
    if (c1 < c0 || r1 < r0) return
    let list = this.dustRects.get(i)
    if (!list) this.dustRects.set(i, (list = []))
    list.push([c0, r0, c1, r1])
  }

  // Barre una línea con un círculo de radio r. Lo recogido va al bidón.
  sweepLine(x0, y0, x1, y1, r, pow, p = this.s) {
    const dist = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(1, Math.ceil(dist / (r * 0.35)))
    let got = 0
    for (let k = 1; k <= steps; k++) {
      if (this.room(p) <= 0) { if (p === this.s) this.shake = 1; break }
      const taken = this.sweepWorld(x0 + ((x1 - x0) * k) / steps, y0 + ((y1 - y0) * k) / steps, r, pow, this.room(p))
      p.bucket += taken
      got += taken
    }
    return got
  }

  // Coloca la herramienta (y el cepillo del vehículo) y barre lo que hayan recorrido
  sweepPlayer() {
    const p = this.pl
    const { px, py } = this.s
    const r = this.toolRadius()
    const veh = this.vehicle()
    const ux = Math.cos(p.a), uy = Math.sin(p.a) // delante
    const rx = -uy, ry = ux // derecha
    let tip
    if (veh.w) tip = { x: px + rx * (BODY_R + r + 6) + ux * 6, y: py + ry * (BODY_R + r + 6) + uy * 6 }
    else {
      const reach = BODY_R + 6 + r
      const sway = p.moving ? Math.sin(p.walk * 0.5) * Math.max(4, r * 0.7) : 0
      tip = { x: px + ux * reach + rx * sway, y: py + uy * reach + ry * sway }
    }
    const bo = brushOffset(veh)
    const brush = veh.w ? { x: px + ux * bo, y: py + uy * bo } : null
    const pow = stats.power(this.s.lv.power) * snowK(this.s.moon, this.s) * ashK(this.s.moon, this.s) // nieve compacta (Luna Glacial) · ceniza ardiente (Volcánica)
    // el recorrido se mide con la diferencia más corta (por si acabas de dar la vuelta al mundo)
    const from = (prev, now) => ({ x: now.x - wrapD(now.x - prev.x, WORLD_W), y: now.y - wrapD(now.y - prev.y, WORLD_H) })
    let got = 0
    const away = this.toolAway() // disparando: la herramienta va a la espalda y no barre (el cepillo del vehículo sí)
    if (this.tip && p.moving && !away) { const f = from(this.tip, tip); got += this.sweepLine(f.x, f.y, tip.x, tip.y, r, pow) }
    if (brush && this.brush && p.moving) { const f = from(this.brush, brush); got += this.sweepLine(f.x, f.y, brush.x, brush.y, veh.w * fx.motor(this.s), pow) }
    // Aura limpiadora: un círculo alrededor del barrendero
    const ar = fx.aura(this.s)
    const me = { x: px, y: py }
    if (ar > 0 && this.auraP && p.moving) { const f = from(this.auraP, me); got += this.sweepLine(f.x, f.y, px, py, BODY_R + ar, pow) }
    this.auraP = me
    // naves de luna: cepillos de más (trasero, alas, drones que giran)
    const ex = this.extraBrushes(rideIdx(this.s), px, py, p.a)
    ex.forEach((b, k) => { const q = this.extraP?.[k]; if (q && (p.moving || b.orbit)) { const f = from(q, b); got += this.sweepLine(f.x, f.y, b.x, b.y, b.r, pow) } })
    this.extraP = ex
    this.heldTip = tip // dónde la llevaría en la mano (para dibujarla mientras se guarda)
    this.tip = away ? null : tip
    this.brush = brush
    if (got > 0) this.s.total += got
    if (got > 0) sweepJuice(this, got, tip, r) // chispitas, racha de «+kg», notas y botecito del bidón
  }

  // Cepillos extra de las naves de luna en el mundo (orbit = drones/anillo: barren aunque estés quieto)
  extraBrushes(lv, x, y, a) {
    if (lv < 9 || this.s.scene !== 'moon' || this.final) return []
    const t = performance.now() / 1000
    const ux = Math.cos(a), uy = Math.sin(a), rx = -uy, ry = ux
    const mt = fx.motor(this.s)
    return vehicleExtras(lv, t).brushes.map((b) => ({ x: x + ux * b.f + rx * b.s, y: y + uy * b.f + ry * b.s, r: b.r * mt, orbit: b.orbit }))
  }

  // Hacia dónde quieres ir: el joystick táctil (si lo estás usando) o WASD / flechas
  moveDir() {
    const st = this.stick
    if (st && Math.hypot(st.x, st.y) > 0.18) return [st.x, st.y]
    const K = this.keys
    return [(K.has('right') ? 1 : 0) - (K.has('left') ? 1 : 0), (K.has('down') ? 1 : 0) - (K.has('up') ? 1 : 0)]
  }

  // Teclado: WASD o flechas
  onKey(e, down) {
    // con el jugador 2 activado, las flechas y Enter son suyos
    if (this.mates.some((m) => !m.remote)) {
      const k2 = { arrowup: 'p2up', arrowdown: 'p2down', arrowleft: 'p2left', arrowright: 'p2right', enter: 'p2fire' }[e.key.toLowerCase()]
      if (k2) {
        e.preventDefault()
        if (down) this.keys.add(k2)
        else this.keys.delete(k2)
        return
      }
    }
    if (e.key.toLowerCase() === 'e') {
      if (down) this.ePressed = true
      return
    }
    const k = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', ' ': 'fire', shift: 'sprint' }[e.key.toLowerCase()]
    if (!k) return
    if (e.key.startsWith('Arrow') || e.key === ' ') e.preventDefault()
    if (down) this.keys.add(k)
    else this.keys.delete(k)
  }

  // Activa o quita el jugador 2 (local, mismo teclado)
  setCoop(on) {
    this.mates = this.mates.filter((m) => m.remote) // los de online se quedan
    if (on) this.mates.push(makeMate(freeId(this.mates)))
    for (const k of ['p2up', 'p2down', 'p2left', 'p2right', 'p2fire']) this.keys.delete(k)
  }

  // Estamina: devuelve el multiplicador de velocidad de este fotograma y la gasta o la recupera
  staminaMul(dt, moving) {
    const run = moving && !this.paused && this.keys.has('sprint') && !this.tired
    // la carrerilla sube y baja poco a poco: el cambio de velocidad no da tirones
    this.runK = run ? Math.min(1, this.runK + dt * 2.2) : Math.max(0, this.runK - dt * 3.5)
    const ease = this.runK * this.runK * (3 - 2 * this.runK)
    const boost = 1 + (SPRINT_MUL - 1) * ease
    if (run) {
      if (!this.god) this.stamina = Math.max(0, this.stamina - STAMINA_DRAIN * dt)
      this.staminaWait = STAMINA_WAIT
      if (this.stamina <= 0) {
        this.tired = true
        this.notices.push('¡Sin estamina! Descansa un poco antes de volver a correr')
      }
      return boost
    }
    this.staminaWait -= dt
    if (this.staminaWait <= 0) this.stamina = Math.min(this.maxStamina(), this.stamina + STAMINA_REGEN * (moving ? 0.6 : 1) * dt)
    if (this.tired && this.stamina >= TIRED_UNTIL) this.tired = false
    return (this.tired && moving ? TIRED_MUL : 1) * (moving ? boost : 1)
  }

  // Herramienta guardada: al disparar el barrendero se cuelga la herramienta a la espalda (no barre) y
  // la vuelve a sacar un momento después de dejar de disparar. 0 = en las manos … 1 = guardada
  shooting() {
    return weapon(this.s.lv.gun).dmg > 0 && this.s.scene !== 'base' && !this.dead && (this.firing || this.keys.has('fire') || performance.now() - (this.shotAt ?? -1e9) < 650)
  }
  tickStow(dt) {
    const want = this.shooting()
    this.stowK = Math.max(0, Math.min(1, (this.stowK ?? 0) + (want ? dt * 7 : -dt * 3.2)))
  }
  toolAway() { return (this.stowK ?? 0) > 0.5 }

  walk(dt) {
    this.tickStow(dt)
    if (this.trans) return this.walkTrans(dt)
    if (this.cut && this.s.scene === 'base') return this.walkCut(dt)
    if (this.moonTrans) { this.pl.moving = false; return }
    if (this.dead && this.s.scene !== 'base') { this.pl.moving = false; this.tip = this.brush = this.auraP = null; return } // muerto: quieto hasta Reaparecer
    if (this.s.scene === 'base') return this.walkInterior(dt)
    if (this.s.scene === 'cave') return this.walkCave(dt)
    if (this.final) return this.walkFinal(dt)
    const p = this.pl
    let [dx, dy] = this.moveDir()
    if (this.paused || this.frozen > 0) dx = dy = 0 // congelado: no te mueves
    const want = !!(dx || dy)
    // Luna Glacial: sin agarre resbalas (llevas inercia) y con la Aurora vas más rápido sobre el hielo
    const ice = isIce(this.s.moon), slip = ice && !hasGrip(this.s) && this.frozen <= 0
    let mv = [0, 0]
    const veh = this.vehicle()
    // velocidad punta de este fotograma (con turbo, habilidades, carrera…)
    const top = veh.v * (this.buffs.turbo ? 1.5 : 1) * (hasSkill(this.s, 'speed') ? 1.12 : 1) * fx.stride(this.s) * this.speedMul * (ice ? glide(this.s) : 1)
    if (want) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 11) // giro suave
      mv = iceMove(p, dx, dy, top * this.staminaMul(dt, true), dt, slip)
    } else mv = iceMove(p, 0, 0, 0, dt, slip)
    if (this.frozen > 0) { p.vx = p.vy = 0; mv = [0, 0] }
    p.moving = want || (slip && Math.hypot(p.vx || 0, p.vy || 0) > 25)
    if (p.moving) {
      p.walk += dt * 12
      // el mundo da la vuelta: no hay bordes
      const pr = BODY_R + 2 + veh.w * 0.4
      const [nx, ny, rock] = pushOut(this.s.px + mv[0], this.s.py + mv[1], pr)
      if (rock) { p.vx = (p.vx || 0) * 0.6; p.vy = (p.vy || 0) * 0.6 } // chocar con una roca te frena el deslizamiento
      if (rock && want && rock.b.mineral !== 'stone') this.mine(rock, dt)
      const [qx, qy] = this.pushSites(nx, ny, pr)
      this.s.px = mod(qx, WORLD_W)
      this.s.py = mod(qy, WORLD_H)
      this.s.sector = zoneAt(this.s.px, this.s.py)
    }
    trailTick(this, veh, this.s.px, this.s.py, p.a, top, this.runK > 0.5 || !!this.buffs.turbo, dt) // polvo, marcas y estela
    this.sweepPlayer()
    // ¿has entrado en la base? (solo por la puerta grande)
    if (this.atDoor(this.s.px, this.s.py, BODY_R + 2 + veh.w * 0.4)) this.startTrans('enter')
  }

  // ¿Hay alguien delante de la puerta? (se abre sola)
  doorNear() {
    const near = (x, y) => {
      const dx = wrapD(x - BASE.x, WORLD_W), dy = wrapD(y - BASE.y, WORLD_H)
      return Math.abs(dx) < BASE.r * 1.1 && dy > BASE.r * 0.6 && dy < BASE.r * 2.3
    }
    if (this.s.scene === 'moon' && !this.final && near(this.s.px, this.s.py)) return true
    if (this.underRoof()) return true
    return this.mates.some((m) => !m.hidden && near(m.vx ?? m.x, m.vy ?? m.y))
  }

  // ¿(x, y) está tocando la puerta de la base? (pr = radio del que entra)
  atDoor(x, y, pr) {
    return atBaseDoor(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H), pr, BASE.r)
  }

  // ---------- minerales ----------
  // Empujando contra una roca con mineral la vas picando; al romperse paga según su rareza
  mine(rock, dt, p = this.s) {
    const { b, wx, wy } = rock
    const m = mineralById(b.mineral)
    const speed = 1 + p.lv.power * 0.15 // con mejor herramienta se pica antes
    const t = (this.mineProg.get(b.id) || 0) + dt * speed
    this.mineProg.set(b.id, t)
    if (Math.random() < dt * 12) this.shards.push(this.shard(wx, wy, b.r * 0.6, m.color, 0.5))
    if (t < m.hp) return
    // ¡roto!
    this.mineProg.delete(b.id)
    this.s.mined.push(b.id)
    setMined(this.s.mined)
    const coins = Math.max(15, Math.round(this.lootKg(p) * this.price(p) * m.reward * fx.geo(p)))
    p.coins += coins
    this.stat('minerals', 1, p)
    if (p === this.s) this.stat('mineral_' + m.id)
    this.floats.push({ x: wx, y: wy - b.r, t: 0, text: `+${coins}` })
    this.tell(p, `¡${m.name} (${m.rarity.toLowerCase()})! +${coins} monedas`)
    for (let k = 0; k < 24; k++) this.shards.push(this.shard(wx, wy, b.r, k % 3 ? m.color : '#94a3b8', 0.9))
  }

  // ---------- mercado y estación abandonada ----------
  // Los edificios no se atraviesan: si te metes dentro, te empuja hacia fuera
  pushSites(x, y, pr) {
    for (const id of ['station']) {
      const [cx, cy] = siteXY(id)
      const dx = wrapD(x - cx, WORLD_W), dy = wrapD(y - cy, WORLD_H)
      const d = Math.hypot(dx, dy), min = SITE_R[id] + pr
      if (d < min && d > 0.01) { x = cx + (dx / d) * min; y = cy + (dy / d) * min }
    }
    // la base también es sólida (módulos y pasillos)
    const bx = wrapD(x - BASE.x, WORLD_W), by = wrapD(y - BASE.y, WORLD_H)
    if (Math.abs(bx) < BASE.r * 3.2 + pr && Math.abs(by) < BASE.r * 2.6 + pr) {
      const [qx, qy] = pushBase(bx, by, pr, BASE.r)
      x = BASE.x + qx; y = BASE.y + qy
    }
    return [x, y]
  }

  // Distancia a la que sale «Pulsa E» en las bocas de cueva y la estación: más grande cuanto más
  // grande y rápida es la nave (a mucha velocidad te pasabas la boca antes de poder pulsar)
  reach(base) {
    const v = this.vehicle()
    return base + Math.min(170, (v.w || 0) * 0.6 + Math.max(0, (v.v || 150) - 150) * 0.06)
  }

  // Junto a la puerta: «Pulsa E para entrar» · junto al teletransportador (reactivado): a la base
  checkSites() {
    const [sx, sy] = doorXY('station')
    if (this.dist(sx, sy) < this.reach(60)) {
      const dark = !this.s.stationOn && !this.vehicle().light
      this.prompt = { text: dark ? 'Pulsa E: entrar en la estación (¡está a oscuras!)' : 'Pulsa E para entrar en la estación abandonada', ok: true, site: 'station' }
      return
    }
    const [px, py] = padXY()
    if (this.dist(px, py) < 40) this.prompt = this.s.stationOn ? { text: 'Pulsa E: teletransporte a la base', ok: true, teleport: true } : { text: 'Teletransportador sin energía', ok: false }
  }

  enterSite() {
    const s = this.s
    this.startTrans('site', () => {
      this.net?.keepMoon()
      this.clearFight()
      this.tip = this.brush = this.auraP = null
      s.scene = 'cave'
      s.cave = 'station'
      this.loadCave('station')
      s.cx = this.cave.start.x
      s.cy = this.cave.start.y
      this.pl.a = -Math.PI / 2
      if (!s.stationOn) this.notices.push(weapon(s.lv.gun).dmg > 0 ? 'Estación abandonada: cuidado con los robots averiados' : 'Estación abandonada: sin arma, los robots averiados te harán daño')
    })
  }

  // Dentro de la estación: salir, leer terminales y reactivar la sala de control
  stationPrompt() {
    const s = this.s, cv = this.cave
    for (const tm of cv.terminals)
      if (Math.hypot(s.cx - tm.x, s.cy - tm.y) < 62) return (this.prompt = { text: s.notes.includes(tm.note) ? 'Pulsa E: volver a leer el terminal' : 'Pulsa E: leer el terminal', ok: true, note: tm.note })
    for (const [i, l] of cv.lockers.entries()) {
      if (Math.hypot(s.cx - (l.x + l.w / 2), s.cy - (l.y + l.h)) > 56) continue
      if (this.search?.i === i) return (this.prompt = { text: 'Rebuscando…', ok: false })
      if (s.caveLoot.includes(`station-L${i}`)) return (this.prompt = { text: 'Taquilla vacía', ok: false })
      return (this.prompt = { text: 'Pulsa E: rebuscar en la taquilla', ok: true, search: i })
    }
    const k = cv.control
    if (Math.abs(s.cx - k.x) < 150 && s.cy > k.y && s.cy - k.y < 110) {
      if (s.stationOn) return (this.prompt = { text: 'Sala de control funcionando', ok: false })
      return (this.prompt = { text: 'Pulsa E: reactivar la sala de control', ok: true, power: true })
    }
    this.prompt = null
  }

  // Rebuscar en una taquilla: tarda un poco y te puedes ir antes (se cancela)
  searchLocker(dt) {
    const s = this.s, q = this.search, l = this.cave.lockers?.[q.i]
    if (!l || this.pl.moving || Math.hypot(s.cx - (l.x + l.w / 2), s.cy - (l.y + l.h)) > 60) { this.search = null; return }
    q.t += dt
    if (q.t < q.dur) return
    this.search = null
    this.lootLocker(q.i)
  }

  // Vacía la taquilla i de la estación: cobra quien rebusca (tú o un invitado online, p = su ficha)
  lootLocker(i, p = this.s) {
    const s = this.s, l = LOCKERS[i], key = `station-L${i}`
    if (!l || s.caveLoot.includes(key)) return
    s.caveLoot.push(key)
    if (Math.random() < 0.2) {
      const why = ['Solo hay un calcetín desparejado', 'Dentro hay un bocadillo de hace años. Mejor no', 'Vacía. Alguien llegó antes', 'Un manual de robots en blanco', 'Solo tornillos sueltos']
      this.tell(p, why[Math.floor(Math.random() * why.length)])
      return
    }
    const coins = Math.max(20, Math.round(this.lootKg(p) * this.price(p) * (0.3 + Math.random() * 0.9) * fx.loot(p)))
    p.coins += coins
    this.floats.push({ cave: true, x: l.x + l.w / 2, y: l.y - 10, t: 0, text: `+${fmt(coins)}` })
    this.tell(p, `Rebuscando en la taquilla: +${fmt(coins)} monedas`)
  }

  // Reactiva la sala de control: cobra quien la enciende (tú o un invitado online, p = su ficha)
  powerStation(p = this.s) {
    const s = this.s, cv = this.cave
    if (s.stationOn) return
    const left = this.enemies.filter((e) => cv.inControl(e.x, e.y)).length
    if (left) { this.tell(p, `Quedan ${left} robot${left > 1 ? 's' : ''} en la sala: acaba con ellos para reactivarla`); return }
    s.stationOn = true
    cv.spawns = []
    const ac = activeCave(s) // la red de radar encuentra la boca de la cueva que toca (no todas: van en orden)
    if (ac != null && !s.caves.includes(ac)) s.caves.push(ac)
    const coins = Math.max(300, Math.round(this.lootKg(p) * this.price(p) * 6))
    p.coins += coins
    if (p === s) this.stat('stationOn')
    this.floats.push({ cave: true, x: cv.control.x, y: cv.control.y - 40, t: 0, text: `+${fmt(coins)}` })
    this.tell(p, `¡Sala de control reactivada! +${fmt(coins)} monedas`)
    // el radar y el teletransportador son para todos: se avisa a todos
    const radar = 'El radar ya marca la boca de la cueva que toca y el teletransportador de la entrada te lleva a la base'
    this.notices.push(radar)
    for (const m of this.mates) if (m.p) this.tell(m.p, radar)
  }

  shard(x, y, r, color, life) {
    const a = Math.random() * Math.PI * 2, v = 80 + Math.random() * 160
    return { x: x + Math.cos(a) * r * 0.5, y: y + Math.sin(a) * r * 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life, color, s: 2 + Math.random() * 3 }
  }

  updateShards(dt) {
    for (const p of this.shards) {
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= 1 - dt * 3
      p.vy *= 1 - dt * 3
      p.t += dt
    }
    this.shards = this.shards.filter((p) => p.t < p.life)
  }

  // ---------- animación de entrar / salir de la base ----------
  // Primera mitad: el barrendero sigue andando solo hacia la puerta y la pantalla se cierra
  // en un círculo sobre él. Se cambia de escena y la segunda mitad abre el círculo.
  // kind 'enter' | 'exit' = base (anda solo); cualquier otro: go() cambia de escena a mitad de la cortinilla
  startTrans(kind, go) {
    this.trans = { kind, t: 0, phase: 'close', go }
    this.keys.clear()
    this.pl.vx = this.pl.vy = 0 // Luna Glacial: sin esto, al salir seguías deslizando hacia la puerta y volvías a entrar
    this.tip = this.brush = this.auraP = null
  }

  walkTrans(dt) {
    const tr = this.trans
    const p = this.pl
    const s = this.s
    tr.t += dt
    // andar solo: hacia el centro de la base al entrar, pasillo abajo al salir
    if (tr.go) p.moving = false
    else if (tr.phase === 'close') {
      p.moving = true
      p.walk += dt * 10
      if (tr.kind === 'enter') {
        const dx = wrapD(BASE.x - s.px, WORLD_W), dy = wrapD(BASE.y - s.py, WORLD_H)
        const d = Math.hypot(dx, dy) || 1
        p.a = Math.atan2(dy, dx)
        const v = Math.min(d, 120 * dt)
        s.px = mod(s.px + (dx / d) * v, WORLD_W)
        s.py = mod(s.py + (dy / d) * v, WORLD_H)
      } else {
        p.a = Math.PI / 2
        s.iy += 160 * dt
      }
    } else {
      // al aparecer da unos pasos hacia dentro / hacia la Luna
      p.moving = tr.t < TRANS_T * 0.8
      if (p.moving) {
        p.walk += dt * 10
        if (tr.kind === 'enter') { p.a = -Math.PI / 2; s.iy -= 120 * dt * (1 - tr.t / TRANS_T) }
        else {
          p.a = Math.PI / 2
          const k = Math.min(1, tr.t / (TRANS_T * 0.8)), e = k * (2 - k)
          s.py = mod(BASE.y + BASE.r * 0.35 + (SPAWN.y - BASE.y - BASE.r * 0.35) * e, WORLD_H)
        }
      }
    }
    // extracción: te lleva al centro de la plataforma mientras sube el haz
    if (tr.extract && tr.phase === 'close' && this.cave) {
      const st = this.cave.start
      s.cx += (st.x - s.cx) * Math.min(1, dt * 6)
      s.cy += (st.y - s.cy) * Math.min(1, dt * 6)
    }
    if (tr.t < this.transT(tr)) return
    if (tr.phase === 'close') {
      if (tr.go) tr.go()
      else if (tr.kind === 'enter') this.enterBase()
      else this.exitBase()
      tr.phase = 'open'
      tr.t = 0
    } else this.trans = null
  }

  transT(tr) {
    return tr.extract && tr.phase === 'close' ? EXTRACT_T : TRANS_T
  }

  // Salir de una cueva o de la estación: animación de extracción y luego a la Luna
  extract(go) {
    this.startTrans('site', go)
    this.trans.extract = true
  }

  // ¿Está el barrendero pasando por debajo de la cúpula de la base?
  underRoof() {
    const tr = this.trans
    return !!tr && !tr.go && this.s.scene === 'moon' && (tr.kind === 'enter' || tr.kind === 'exit')
  }

  // Cortinilla en círculo centrada en el barrendero, con un cartel
  drawTrans(g) {
    const tr = this.trans
    if (!tr) return
    const k = Math.min(1, tr.t / this.transT(tr))
    const e = k * k * (3 - 2 * k) // suavizado
    const shut = tr.phase === 'close' ? e : 1 - e // 0 = abierto, 1 = cerrado
    const [hx, hy] = this.heroScreen || [this.W / 2, this.H / 2]
    const maxR = Math.hypot(Math.max(hx, this.W - hx), Math.max(hy, this.H - hy))
    const r = Math.max(0, maxR * (1 - shut))
    g.save()
    g.beginPath()
    g.rect(0, 0, this.W, this.H)
    g.arc(hx, hy, r, 0, Math.PI * 2, true)
    g.fillStyle = '#020617'
    g.fill('evenodd')
    // aro de luz en el borde del círculo
    if (r > 2) {
      g.strokeStyle = `rgba(56,189,248,${0.5 * (1 - shut)})`
      g.lineWidth = 4
      g.beginPath(); g.arc(hx, hy, r, 0, Math.PI * 2); g.stroke()
    }
    g.restore()
  }

  // ---------- viaje a la luna siguiente (tras ganar al jefe final) ----------
  // El blanco del estallido se abre al espacio: la luna limpia se aleja, llega la nueva, la cámara se acerca a
  // ella y se abre un círculo desde el barrendero ya en la superficie
  tickMoonTrans(dt) {
    const M = this.moonTrans
    if (!M) return
    M.t += dt
    if (M.t >= MOON_TRANS) this.moonTrans = null
  }

  drawMoonTrans(g) {
    const M = this.moonTrans
    if (!M) return
    const t = M.t, W = this.W, H = this.H, T = MOON_TRANS
    const sm = (a, b, x) => { const k = Math.max(0, Math.min(1, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
    const old = moon(M.from), nw = moon(M.to)
    // Final limpio: la cámara se acerca a la luna nueva hasta que su suelo llena la pantalla (zoom) y entonces
    // se abre un círculo suave desde el barrendero, ya en la superficie (iris), en vez de fundirse de golpe
    const zoom = sm(4.6, 5.7, t)
    const iris = sm(5.5, T, t)
    // todo se pinta en una capa aparte para poder abrirle el agujero del final
    const c = (this.moonTransC ??= document.createElement('canvas'))
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H }
    const o = c.getContext('2d')
    o.setTransform(1, 0, 0, 1, 0, 0)
    o.globalAlpha = 1
    o.globalCompositeOperation = 'source-over'
    o.fillStyle = '#020617'
    o.fillRect(0, 0, W, H)
    // estrellas: van más deprisa a mitad del viaje y se apagan al acercarse a la luna
    const sp = sm(1.2, 2.2, t) * (1 - sm(4.0, 5.0, t))
    o.globalAlpha = 1 - zoom
    for (let k = 0; k < 140; k++) {
      const h = Math.sin(k * 91.7) * 43758.5453, r = h - Math.floor(h)
      const h2 = Math.sin(k * 37.1) * 24634.6345, r2 = h2 - Math.floor(h2)
      const span = W * 1.3
      const x = ((((r * span - t * (40 + 1100 * sp) * (0.3 + r2)) % span) + span) % span) - W * 0.15
      o.fillStyle = `rgba(255,255,255,${0.3 + r2 * 0.6})`
      o.fillRect(x, r2 * H, 1.5 + sp * 40 * r2, 1.5)
    }
    o.globalAlpha = 1
    const R = Math.min(W, H) * 0.2
    const a = sm(1.0, 4.4, t)
    const [hx, hy] = this.heroScreen || [W / 2, H / 2]
    this.moonDisc(o, W / 2 - a * W * 0.75, H / 2, R * (1 - a * 0.6), old, 1 - a * 0.7)
    // la luna nueva llega al centro y luego crece hasta tapar la pantalla (hacia donde está el barrendero)
    const big = Math.hypot(W, H) * 0.9
    const nr = R * (0.4 + a * 0.6) + (big - R) * zoom * zoom
    this.moonDisc(o, W / 2 + (1 - a) * W * 0.75 + (hx - W / 2) * zoom, H / 2 + (hy - H / 2) * zoom, nr, nw, Math.min(1, a * 1.6))
    o.textAlign = 'center'
    o.textBaseline = 'middle'
    const text = (k, bigT, small, color) => {
      if (k <= 0) return
      o.globalAlpha = k
      o.font = '700 44px "Chakra Petch", system-ui'
      o.fillStyle = color
      o.fillText(bigT, W / 2, H * 0.16 + (1 - k) * 12)
      o.font = '600 18px "Chakra Petch", system-ui'
      o.fillStyle = 'rgba(255,255,255,0.9)'
      o.fillText(small, W / 2, H * 0.16 + 40 + (1 - k) * 12)
      o.globalAlpha = 1
    }
    text(sm(0.6, 1.2, t) * (1 - sm(2.6, 3.2, t)), '¡LUNA COMPLETADA!', `${old.name} queda reluciente`, '#fde68a')
    text(sm(3.5, 4.2, t) * (1 - sm(4.7, 5.2, t)), nw.name.toUpperCase(), `Rumbo a la luna ${M.to + 1} · el polvo vale ×${fmt(nw.mult)}`, nw.accent)
    // el blanco del estallido del jefe, que se va abriendo
    const wh = 1 - sm(0, 1.1, t)
    if (wh > 0) { o.globalAlpha = wh; o.fillStyle = '#ffffff'; o.fillRect(0, 0, W, H); o.globalAlpha = 1 }
    // iris: agujero de borde suave centrado en el barrendero que crece hasta dejar ver toda la partida
    if (iris > 0) {
      const maxR = Math.hypot(Math.max(hx, W - hx), Math.max(hy, H - hy)) + 80
      const ir = iris * maxR, F = 70
      const hole = o.createRadialGradient(hx, hy, Math.max(0, ir - F), hx, hy, Math.max(1, ir))
      hole.addColorStop(0, 'rgba(0,0,0,1)')
      hole.addColorStop(1, 'rgba(0,0,0,0)')
      o.globalCompositeOperation = 'destination-out'
      o.fillStyle = hole
      o.fillRect(0, 0, W, H)
      o.globalCompositeOperation = 'source-over'
    }
    g.drawImage(c, 0, 0)
  }

  // Una luna vista desde el espacio, con el color de su suelo
  moonDisc(g, x, y, r, P, alpha) {
    if (r < 2 || alpha <= 0) return
    g.save()
    g.globalAlpha *= Math.min(1, alpha)
    const glow = g.createRadialGradient(x, y, r * 0.9, x, y, r * 1.5)
    glow.addColorStop(0, `rgba(${P.floorRgb.join(',')},0.35)`); glow.addColorStop(1, `rgba(${P.floorRgb.join(',')},0)`)
    g.fillStyle = glow; g.beginPath(); g.arc(x, y, r * 1.5, 0, Math.PI * 2); g.fill()
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = P.floor; g.fill()
    g.save(); g.clip()
    for (let k = 0; k < 9; k++) {
      const cx = x + Math.sin(k * 12.9) * r * 0.7, cy = y + Math.cos(k * 7.7) * r * 0.7, cr = r * (0.08 + (k % 4) * 0.05)
      g.fillStyle = P.craterShadow; g.beginPath(); g.arc(cx + cr * 0.15, cy + cr * 0.15, cr, 0, Math.PI * 2); g.fill()
      g.fillStyle = P.craterFloor; g.beginPath(); g.arc(cx, cy, cr * 0.85, 0, Math.PI * 2); g.fill()
    }
    const sh = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.2, x, y, r * 1.1)
    sh.addColorStop(0, 'rgba(255,255,255,0.15)'); sh.addColorStop(0.6, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,0.55)')
    g.fillStyle = sh; g.fillRect(x - r, y - r, r * 2, r * 2)
    g.restore()
    g.restore()
  }

  // ---------- misiones de la tripulación ----------
  // Bocadillos: «!» ofrece una misión, «?» la has cumplido, «…» la estás haciendo
  questMarks() {
    const s = this.s, m = {}
    if (s.questOffer) m[s.questOffer.npc] = '!'
    if (s.quest) m[s.quest.npc] = questDone(s, s.quest) ? '?' : '…'
    return m
  }

  // De vez en cuando a un astronauta (de una sala abierta) le sale una misión. p = de quién: tú o un
  // invitado online (cada uno tiene las suyas; el astronauta, si puede, uno que no esté ocupado con otro)
  updateQuests(dt, p = this.s) {
    if (p.quest || p.questOffer || (p === this.s && (p.tut ?? -1) >= 0)) return
    p.questCd = (p.questCd ?? FIRST_QUEST) - dt
    if (p.questCd > 0) return
    const free = this.crew.filter((m) => !isLocked(m.room))
    if (!free.length) return
    const busy = new Set([this.s, ...this.mates.map((m) => m.p).filter(Boolean)].flatMap((q) => [q.quest?.npc, q.questOffer?.npc]))
    const idle = free.filter((m) => !busy.has(m.name))
    const pool = idle.length ? idle : free
    const npc = pool[Math.floor(Math.random() * pool.length)]
    p.questOffer = makeQuest(p, this, npc.name)
    p.questCd = QUEST_GAP[0] + Math.random() * (QUEST_GAP[1] - QUEST_GAP[0])
    this.tell(p, `${npc.name} tiene un encargo para ti: búscalo en la base (!)`)
  }

  // Lo que hace un jugador con su misión (act: accept, decline, claim, abandon). Devuelve el aviso o null
  questAct(p, act) {
    if (act === 'accept' && p.questOffer) {
      const o = p.questOffer
      p.quest = { ...o, start: QUESTS[o.type].value(p) }
      p.questOffer = null
      return `Misión aceptada: ${QUESTS[o.type].short(fmt(o.target))}`
    }
    if (act === 'decline') { p.questOffer = null; return null }
    if (act === 'abandon') { p.quest = null; return null }
    if (act === 'claim' && p.quest && questDone(p, p.quest)) {
      const r = p.quest.reward
      p.coins += r
      this.stat('quests', 1, p)
      p.quest = null
      return `¡Misión cumplida! +${fmt(r)} monedas`
    }
    return null
  }

  // ---------- salas de la base que se compran ----------
  // Junto a una puerta con candado: "Pulsa E para comprar…"; junto a un astronauta con bocadillo: "Pulsa E para hablar"
  checkLocks() {
    const s = this.s
    const d = lockedDoorNear(s.ix, s.iy)
    this.prompt = d
      ? s.coins >= d.cost
        ? { text: `Pulsa E: comprar por ${fmt(d.cost)}`, ok: true, unlock: d.id }
        : { text: `Te faltan ${fmt(Math.ceil(d.cost - s.coins))} monedas`, ok: false }
      : null
    if (this.prompt) return
    const mk = machineNear(s.ix, s.iy)
    if (mk >= 0) {
      const M = MACHINES[mk], l = lvOf(s, M.id)
      this.prompt = { text: `Pulsa E: ${M.name} (${l ? 'nivel ' + l : 'apagado'})`, ok: true, machine: mk }
      return
    }
    if (nearWheel(s.ix, s.iy)) {
      this.prompt = wheelPrompt(s)
      return
    }
    if (nearDesk(s.ix, s.iy)) {
      this.prompt = { text: this.diaryNew ? `Pulsa E: leer tu diario (${this.diaryNew} nuevo${this.diaryNew > 1 ? 's' : ''})` : 'Pulsa E: leer tu diario', ok: true, diary: true }
      return
    }
    const marks = this.questMarks()
    const m = this.crew.find((c) => marks[c.name] && !isLocked(c.room) && Math.hypot(c.x - s.ix, c.y - s.iy) < 75)
    if (m) this.prompt = { text: `Pulsa E para hablar con ${m.name}`, ok: true, talk: m.name }
  }

  // ---------- ruleta de la base ----------
  // Tiradas: una cada 10 min de juego (tú y cada invitado, cada uno las suyas); el premio se cobra al parar
  tickRoulette(dt) {
    if (tickSpins(this, this.s, dt)) this.notices.push(SPIN_NEW)
    for (const m of this.mates) if (m.p && tickSpins(this, m.p, dt)) this.tell(m.p, SPIN_NEW) // cada invitado, su reloj y sus tiradas
  }
  spinWheel(p = this.s) { return spin(this, p) }

  buyRoom(id) {

    const s = this.s
    const d = lockedDoorNear(s.ix, s.iy)
    if (!d || d.id !== id || s.coins < d.cost) return
    s.coins -= d.cost
    s.rooms.push(id)
    setUnlocked(s.rooms)
    this.notices.push(`¡Has comprado ${d.name}!`)
    this.startRoomIntro(id)
  }

  // ---------- escena al comprar una sala ----------
  // Entras solo por la puerta, su astronauta viene hacia ti y te cuenta qué se compra ahí
  // (el diálogo lo enseña la interfaz cuando this.roomIntro tiene la sala; al cerrarlo, endRoomIntro)
  startRoomIntro(id) {
    const s = this.s // (el «bla-bla» suena en cada burbuja del diálogo: RoomIntro.jsx)
    const e = roomEntry(id, s.ix, s.iy)
    if (!e) { this.roomIntro = id; return }
    // desde donde estás, hacia dentro: primero te pones en línea con la puerta (de lado, sin retroceder)
    // y luego cruzas. Antes ibas a un punto delante de la puerta y, si ya estabas pegado, dabas un paso atrás
    const along = e.dir[0] ? 0 : 1 // eje por el que se cruza la puerta (0 = x, 1 = y)
    const here = [s.ix, s.iy]
    const line = [...e.door]
    line[along] = here[along] * e.dir[along] > e.door[along] * e.dir[along] ? e.door[along] : here[along]
    const path = Math.hypot(line[0] - s.ix, line[1] - s.iy) > 4 ? [line, e.door, e.inside] : [e.door, e.inside]
    this.cut = { id, path, i: 0, t: 0 }
    this.keys.clear()
    const host = roomHost(this.crew, id)
    if (host) {
      const far = [e.inside[0] + e.dir[0] * 75, e.inside[1] + e.dir[1] * 75]
      host.cue = canWalk(far[0], far[1]) ? far : [e.inside[0] + e.dir[0] * 45, e.inside[1] + e.dir[1] * 45]
    }
  }

  walkCut(dt) {
    const c = this.cut, s = this.s, p = this.pl
    const turn = (a) => { let d = a - p.a; d = Math.atan2(Math.sin(d), Math.cos(d)); p.a += d * Math.min(1, dt * 10) }
    if (c.i < c.path.length) {
      const [tx, ty] = c.path[c.i]
      const dx = tx - s.ix, dy = ty - s.iy, d = Math.hypot(dx, dy)
      const v = 210 * dt
      p.moving = true
      p.walk += dt * 11
      if (d > 1) turn(Math.atan2(dy, dx))
      if (d <= v) { s.ix = tx; s.iy = ty; c.i++ }
      else { s.ix += (dx / d) * v; s.iy += (dy / d) * v }
      return
    }
    p.moving = false
    c.t += dt
    const host = roomHost(this.crew, c.id)
    if (host) turn(Math.atan2(host.y - s.iy, host.x - s.ix))
    const ready = !host || !host.cue || Math.hypot(host.cue[0] - host.x, host.cue[1] - host.y) < 2
    if (c.news) { if (!this.roomNews && c.t > 0.35 && (ready || c.t > 3)) { this.roomNews = c.id; this.onPoke?.() } return }
    if (!this.roomIntro && c.t > 0.35 && (ready || c.t > 3)) { this.roomIntro = c.id; this.onPoke?.() }
  }

  // ---------- lo nuevo de cada luna ----------
  // Al pasar de luna, s.newRooms = salas con cosas nuevas a la venta. Un solo aviso: al llegar a la Tolva
  // (extracción de polvo) su encargado te dice que mires las tiendas, y con eso queda visto todo.
  // Devuelve true si empieza el aviso
  checkNews() {
    const s = this.s
    const room = roomAt(s.ix, s.iy)
    if (this.paused || this.trans || this.cut || this.roomNews || this.roomIntro || room === this.lastRoom) return false
    this.lastRoom = room
    if (!(s.newRooms ?? []).length || !room) return false
    // un solo aviso: en la Tolva (extracción de polvo) te dicen que mires las tiendas, y ya
    if (room === 'tolva') this.newsQ = ['tolva']
    else return false
    return this.nextNews()
  }
  nextNews() {
    const s = this.s
    const id = this.newsQ?.shift()
    if (!id) return false
    const path = basePath(s.ix, s.iy, id) ?? []
    this.cut = { id, path, i: 0, t: 0, news: true }
    this.keys.clear()
    this.pl.moving = false
    const host = roomHost(this.crew, id)
    if (host) {
      if (path.length) { // te espera un poco más adentro de donde vas a acabar
        const [lx, ly] = path[path.length - 1], [ax, ay] = path[path.length - 2] ?? [s.ix, s.iy]
        const d = Math.hypot(lx - ax, ly - ay) || 1, ux = (lx - ax) / d, uy = (ly - ay) / d
        const far = [lx + ux * 75, ly + uy * 75]
        host.cue = canWalk(far[0], far[1]) ? far : [lx + ux * 45, ly + uy * 45]
      } else { // ya estás dentro: viene hacia ti
        const d = Math.hypot(host.x - s.ix, host.y - s.iy) || 1
        const to = [s.ix + ((host.x - s.ix) / d) * 70, s.iy + ((host.y - s.iy) / d) * 70]
        host.cue = canWalk(to[0], to[1]) ? to : null
      }
    }
    return true
  }
  // La interfaz cierra el diálogo de lo nuevo: esa sala ya está vista; si quedan más, a la siguiente
  endRoomNews(skip) {
    if (skip) this.newsQ = []
    const s = this.s
    const id = this.roomNews ?? this.cut?.id
    const host = id && roomHost(this.crew, id)
    if (host) host.cue = null
    this.cut = null
    this.roomNews = null
    s.newRooms = id === 'tolva' ? [] : (s.newRooms ?? []).filter((x) => x !== id) // el aviso de la Tolva vale por todas
    this.lastRoom = roomAt(s.ix, s.iy)
    if (this.newsQ?.length) this.nextNews()
  }

  // La interfaz cierra el diálogo: todos vuelven a lo suyo
  endRoomIntro() {
    const id = this.cut?.id ?? this.roomIntro
    const host = id && roomHost(this.crew, id)
    if (host) host.cue = null
    this.cut = null
    this.roomIntro = null
  }

  // ---------- astronautas perdidos ----------
  // Muy de vez en cuando aparece uno en la Luna (si quedan por rescatar). Si le hablas te sigue.
  // Online: sale cerca de cualquiera que esté en la Luna (tú o un invitado), lo puede llevar cualquiera
  // (L.by = número del jugador al que sigue) y, al rescatarlo, se queda en la tripulación de todos
  updateLost(dt) {
    const s = this.s
    const here = [
      ...(s.scene === 'moon' ? [{ id: 1, x: s.px, y: s.py, p: s }] : []),
      ...this.mates.filter((m) => m.p && m.input && m.loc === 'moon' && !m.down).map((m) => ({ id: m.id, x: m.x, y: m.y, p: m.p, m })),
    ]
    if (!s.lost) {
      if (here.length && !this.trans && !this.final && Math.random() < dt / LOST_EVERY) this.spawnLost(here[Math.floor(Math.random() * here.length)]) // muy poco probable cada fotograma
      return
    }
    const L = s.lost
    const by = L.by ?? 1
    const lead = L.follow ? here.find((q) => q.id === by) : null
    if (L.follow && !lead) {
      // el que lo llevaba ya no está fuera: si ha entrado en la base, rescatado; si no, se queda esperando
      const mate = by !== 1 && this.mates.find((m) => m.id === by && m.p)
      if (mate?.loc === 'base') return this.rescueLost(mate.p)
      if (by === 1 && s.scene === 'base') return this.rescueLost()
      L.follow = false
      if (mate || by === 1) this.tell(mate ? mate.p : s, `${visitorById(L.id).name} te espera fuera`)
      return
    }
    // mira al que lo lleva (o, si espera, al que tenga más cerca)
    const near = lead ?? here.reduce((a, q) => (!a || Math.hypot(wrapD(q.x - L.x, WORLD_W), wrapD(q.y - L.y, WORLD_H)) < Math.hypot(wrapD(a.x - L.x, WORLD_W), wrapD(a.y - L.y, WORLD_H)) ? q : a), null)
    L.moving = false
    if (!near) return
    const dx = wrapD(near.x - L.x, WORLD_W), dy = wrapD(near.y - L.y, WORLD_H), d = Math.hypot(dx, dy)
    if (L.follow) {
      if (d > LOST_LEAVE) { L.follow = false; this.tell(near.p, `${visitorById(L.id).name} se ha quedado atrás: vuelve a por él`); return }
      // va detrás de ti, sin pegarse (y se aparta de las rocas)
      if (d > 60) {
        const v = Math.min(d * 2.6, 460) * dt
        const [nx, ny] = pushOut(L.x + (dx / d) * v, L.y + (dy / d) * v, 14)
        L.x = mod(nx, WORLD_W); L.y = mod(ny, WORLD_H)
        L.walk += dt * 12
        L.moving = true
      }
    }
    // mira hacia ti
    let ta = Math.atan2(dy, dx) - L.a
    ta = Math.atan2(Math.sin(ta), Math.cos(ta))
    L.a += ta * Math.min(1, dt * 6)
  }

  // at = jugador cerca del que sale ({ x, y, p }; sin él, tú)
  spawnLost(at = null) {
    const s = this.s
    const left = VISITORS.filter((v) => !s.rescued.includes(v.id))
    if (!left.length) return
    const v = left[Math.floor(Math.random() * left.length)]
    const c = at ?? { x: s.px, y: s.py, p: s }
    // a una o dos mini-zonas de él, en un sitio libre (ni rocas ni la base)
    for (let k = 0; k < 60; k++) {
      const a = Math.random() * Math.PI * 2, r = ZW * (0.9 + Math.random() * 0.9)
      const x = mod(c.x + Math.cos(a) * r, WORLD_W), y = mod(c.y + Math.sin(a) * r, WORLD_H)
      if (hitsBoulder(x, y, 40) || Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) < BASE.r * 4) continue
      s.lost = { id: v.id, x, y, a: Math.random() * 6.28, walk: 0, follow: false, by: null }
      this.tell(c.p, `Un astronauta se ha perdido cerca: ${v.name}. Búscalo en el radar y llévalo a la base`)
      for (const m of this.mates) if (m.p && m.p !== c.p) this.tell(m.p, `Se ha perdido un astronauta (${v.name}): búscalo en el radar`)
      if (c.p !== s) this.notices.push(`Se ha perdido un astronauta (${v.name}): búscalo en el radar`)
      return
    }
  }

  // Pulsa E cerca de él: te sigue
  checkLost() {
    const L = this.s.lost
    if (!L || L.follow || this.dist(L.x, L.y) > LOST_TALK) return
    const v = visitorById(L.id)
    this.prompt = { text: `Pulsa E: ayudar a ${v.name} (${v.role})`, ok: true, lost: true }
  }

  // m = invitado online que le habla (sin él, tú)
  followLost(m = null) {
    const L = this.s.lost
    if (!L || L.follow) return
    if (m && Math.hypot(wrapD(m.x - L.x, WORLD_W), wrapD(m.y - L.y, WORLD_H)) > LOST_TALK + 60) return
    L.follow = true
    L.by = m ? m.id : 1
    if (!(this.s.met ||= []).includes(L.id)) this.s.met.push(L.id) // para el diario
    this.tell(m ? m.p : this.s, `${visitorById(L.id).name} te sigue: llévalo a la base`)
  }

  // p = quién lo ha traído; se queda en la tripulación de la partida (su habilidad es para todos)
  rescueLost(p = this.s) {
    const s = this.s, v = visitorById(s.lost.id)
    s.lost = null
    if (!v || s.rescued.includes(v.id)) return
    s.rescued.push(v.id)
    this.crew = makeCrew(s.rescued.map(visitorById).filter(Boolean))
    this.stat('rescued', 1, p)
    const msg = `¡${v.name} se une a la tripulación! ${v.role}: ${v.desc.charAt(0).toLowerCase()}${v.desc.slice(1)}`
    this.notices.push(msg)
    for (const m of this.mates) if (m.p) this.tell(m.p, msg)
  }

  // Flecha amarilla hacia el astronauta perdido que espera ayuda (si no se ve en pantalla)
  drawLostArrow(g) {
    const L = this.s.lost
    if (!L || L.follow) return
    const dx = wrapD(L.x - this.s.px, WORLD_W), dy = wrapD(L.y - this.s.py, WORLD_H)
    if (Math.abs(dx) < this.W / 2 - 40 && Math.abs(dy) < this.H / 2 - 40) return
    const a = Math.atan2(dy, dx), R = 150
    const x = this.W / 2 + Math.cos(a) * R, y = this.H / 2 + Math.sin(a) * R
    g.save()
    g.translate(x, y); g.rotate(a)
    g.fillStyle = 'rgba(250,204,21,0.95)'; g.strokeStyle = '#0f172a'; g.lineWidth = 2
    g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -10); g.lineTo(-3, 0); g.lineTo(-8, 10); g.closePath(); g.fill(); g.stroke()
    g.restore()
    const label = `${visitorById(L.id).name.toUpperCase()} · ${Math.round(Math.hypot(dx, dy) / 20)} M`
    g.font = '700 12px "Chakra Petch", system-ui'; g.textAlign = 'center'
    // la etiqueta va más allá de la punta de la flecha, sin taparla
    const w = g.measureText(label).width + 14
    const tx = this.W / 2 + Math.cos(a) * (R + 22 + (w / 2) * Math.abs(Math.cos(a))), ty = this.H / 2 + Math.sin(a) * (R + 30)
    plate(g, tx, ty - 10, w, 20, 'rgba(15,23,42,0.9)', '#facc15')
    g.fillStyle = '#fde68a'; g.fillText(label, tx, ty + 4)
  }

  // ---------- dentro de la base ----------
  enterBase() {
    this.net?.keepMoon() // online: fuera sigue todo para los invitados
    if (this.s.lost?.follow && (this.s.lost.by ?? 1) === 1) this.rescueLost()
    this.s.scene = 'base'
    this.s.ix = ENTRY.x
    this.s.iy = ENTRY.y
    this.pl.a = -Math.PI / 2
    this.clearFight()
    this.tip = this.brush = this.auraP = null
    this.pad = null
  }

  exitBase() {
    this.s.scene = 'moon'
    this.s.px = SPAWN.x
    this.s.py = BASE.y + BASE.r * 0.35 // sale de debajo de la cúpula y anda hasta SPAWN
    this.s.sector = zoneAt(SPAWN.x, SPAWN.y)
    this.pl.a = Math.PI / 2
    this.pl.vx = this.pl.vy = 0
    this.tip = this.brush = this.auraP = null
    this.pad = null
    this.net?.takeMoon() // online: vuelves a la Luna tal como la han dejado los invitados
  }

  // Dentro de la base vas a pie; al pisar una plataforma se abre su sala
  walkInterior(dt) {
    const p = this.pl
    const s = this.s
    if (this.checkNews()) return // hay cosas nuevas en una sala: vas hacia allí y te lo cuentan
    const [dx, dy] = this.moveDir()
    p.moving = !this.paused && !!(dx || dy)
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 11) // giro suave
      const len = Math.hypot(dx, dy)
      p.walk += dt * 12
      const v = 280 * fx.stride(this.s) * this.speedMul * this.staminaMul(dt, true) * dt
      const nx = s.ix + (dx / len) * v, ny = s.iy + (dy / len) * v
      // las paredes bloquean: si no cabes, intenta deslizarte en un solo eje
      if (canWalk(nx, ny)) { s.ix = nx; s.iy = ny }
      else if (canWalk(nx, s.iy)) s.ix = nx
      else if (canWalk(s.ix, ny)) s.iy = ny
      if (isExit(s.ix, s.iy)) return this.startTrans('exit')
    }
    const pad = padAt(s.ix, s.iy)
    if (pad && pad !== this.pad) { this.padEntered = pad; this.onPoke?.() }
    this.pad = pad
    if (pad === 'heal') s.hp = Math.min(this.maxHp(s), s.hp + 50 * dt)
  }

  // Refinería (ingresos pasivos) y balizas de venta de la Luna, para ti y para cada invitado online
  updateStructures(dt) {
    const s = this.s
    const who = [[s, s.scene === 'moon' && !this.trans && !this.final ? [s.px, s.py] : null]]
    for (const m of this.mates) if (m.remote && m.p) who.push([m.p, m.loc === 'moon' ? [m.x, m.y] : null])
    this.beaconSelling = null
    for (const [p, at] of who) {
      const kg = refineRate(p)
      if (kg > 0) {
        const got = kg * this.price(p) * dt
        p.coins += got
        if (p === s) this.passiveGain = (this.passiveGain || 0) + got
        else p.passiveAcc = (p.passiveAcc || 0) + got // al invitado se le dice en su foto (para que tampoco le suene)
      }
      const b = at && this.beaconAt(at[0], at[1])
      if (!b) continue
      if (!lvOf(p, 'beacon')) {
        if (p === s && !this.prompt) this.prompt = { text: 'Baliza de venta apagada: actívala en el Laboratorio', ok: false }
        continue
      }
      if (p.bucket <= 0) continue
      const sold = Math.min(p.bucket, stats.drain(p.lv.drain) * BEACON_SPEED * dt)
      p.bucket -= sold
      if (p.bucket < 1e-6) p.bucket = 0
      p.coins += sold * this.price(p) * BEACON_PRICE
      ;(this.beaconSelling ||= new Set()).add(b.i)
      if (p === s) this.selling = true
      this.stat('sold', sold, p)
    }
  }

  beaconAt(x, y) {
    return (this.beaconList ||= beacons()).find((b) => Math.hypot(wrapD(x - b.x, WORLD_W), wrapD(y - b.y, WORLD_H)) < BEACON_R)
  }

  // Con el menú de la base abierto, el bidón se descarga a "drain" kg/s
  sell(dt) {
    const s = this.s
    this.selling = s.scene === 'base' && this.pad === 'tolva' && s.bucket > 0
    if (!this.selling) {
      if (this.sellAcc > 0) this.flushSell()
      // se acabó la venta: cartel con lo ganado, destello y chispas en la Tolva
      if (this.sellTotal >= 1) {
        const tv = ROOMS.find((r) => r.id === 'tolva')
        banner(this, '¡VENDIDO!', '#4ade80', 48, `+${fmt(Math.floor(this.sellTotal))} MONEDAS`, 'sell')
        flash(this, 0.18, '74,222,128')
        bitBurst(this, 'base', tv.px, tv.py, '#fde047', 30, 380)
        coinBurst(this, 'base', tv.px, tv.py - 40, this.sellTotal, 2)
        sfx('streak', 30)
      }
      this.sellTotal = 0
      return
    }
    const kg = Math.min(s.bucket, stats.drain(s.lv.drain) * (this.buffs.express ? 5 : 1) * dt)
    s.bucket -= kg
    if (s.bucket < 1e-6) s.bucket = 0
    s.coins += kg * this.price()
    this.stat('sold', kg)
    this.sellAcc = (this.sellAcc || 0) + kg * this.price()
    this.sellTotal = (this.sellTotal || 0) + kg * this.price()
    this.sellFloat -= dt
    if (this.sellFloat <= 0 || s.bucket === 0) this.flushSell()
  }

  flushSell() {
    const tv = ROOMS.find((r) => r.id === 'tolva')
    if (this.sellAcc >= 1) {
      // un solo número que va subiendo mientras vacías el bidón (y rebota cada vez que suma)
      const live = this.sellF && this.floats.includes(this.sellF) && this.sellF.t < 1
      if (live) { this.sellF.n += Math.floor(this.sellAcc); this.sellF.t = Math.min(this.sellF.t, 0.4); this.sellF.bump = 1; this.sellF.scale = Math.min(1.5, (this.sellF.scale || 1) + 0.04) }
      else { this.sellF = { base: true, x: tv.px, y: tv.py - 80, t: 0, n: Math.floor(this.sellAcc), text: '' }; this.floats.push(this.sellF) }
      sfx('coin') // una moneda cada vez que el número de arriba sube
      coinBurst(this, 'base', tv.px, tv.py - 40, this.sellAcc) // salen de la Tolva y vuelan al contador
      bitBurst(this, 'base', tv.px, tv.py, '#94a3b8', 8, 160, false) // el polvo cae en la Tolva
    }
    this.sellAcc = 0
    this.sellFloat = 0.4
  }

  // ---------- combate (en la Luna y en las cuevas) ----------
  // Dónde estás: 'moon', 'base', 'cave:<cueva>' (cueva o estación) o 'trans' (entrando/saliendo)
  loc() {
    const s = this.s
    return this.trans ? 'trans' : s.scene === 'base' ? 'base' : s.scene === 'cave' ? 'cave:' + s.cave : 'moon'
  }

  dist(x, y) {
    return Math.hypot(wrapD(x - this.s.px, WORLD_W), wrapD(y - this.s.py, WORLD_H))
  }

  // Ratón: clic sobre un robot con carga = cobrarlo; si no, disparar hacia el cursor
  mouseDown(sx, sy) {
    this.aim = [sx, sy]
    if (this.s.scene === 'moon' && this.clickRobot(sx, sy)) return
    this.firing = true
  }
  mouseUp() {
    this.firing = false
  }
  mouseMove(sx, sy) {
    this.aim = [sx, sy]
  }

  // "Espacio" donde se combate: en la Luna las distancias dan la vuelta al mundo; en la cueva no
  space() {
    const s = this.s
    if (s.scene === 'cave') {
      const cv = this.cave
      return {
        px: s.cx, py: s.cy,
        d: (ax, ay, bx, by) => [bx - ax, by - ay],
        fix: (x, y) => [x, y],
        free: (x, y, r) => caveWalk(cv, x, y, r),
      }
    }
    return {
      px: s.px, py: s.py,
      d: (ax, ay, bx, by) => [wrapD(bx - ax, WORLD_W), wrapD(by - ay, WORLD_H)],
      fix: (x, y) => [mod(x, WORLD_W), mod(y, WORLD_H)],
      free: (x, y, r = 16) => Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) > BASE.r * 3.5 && !hitsBoulder(x, y, r), // ni base ni rocas
    }
  }

  // p = de quién es (los invitados online llevan sus propios contadores, para sus misiones)
  stat(key, n = 1, p = this.s) {
    const st = (p.stats ||= {})
    st[key] = (st[key] || 0) + n
  }

  // who = jugador al que le dan (los invitados online tienen su propia vida; el resto, la de la partida)
  hurt(dmg, who) {
    dmg *= partyDmg(this.party()) * moonDmg(this.s.moon) // con más jugadores y en lunas avanzadas, todo pega más
    if (who?.p) return this.hurtMate(who, dmg)
    if (this.god || this.down) return // modo dios (menú de administrador) · derribado contra el jefe final
    // escudo de la Supernave: solo ella (no las naves de las lunas siguientes, que van detrás en la lista) y solo
    // en la primera luna, que es la suya; en la superficie y nunca contra el jefe final
    if (rideIdx(this.s) === SUPER && this.s.moon === 0 && this.s.scene === 'moon' && !this.final) return
    this.s.hp -= dmg
    this.regenWait = 4
    this.hurtFlash = 1
    this.shake = 1
  }

  // Coloca un enemigo cerca de ti en la Luna (los titanes salen poco: son difíciles de encontrar)
  // at = jugador cerca del que sale (online: a veces al lado de un invitado)
  spawnMoonEnemy(at = null) {
    const s = this.s
    const r = Math.random()
    const c = at ?? { x: s.px, y: s.py }
    // los escupidores y las chispas salen cuando ya tienes arma (si no, sería imposible)
    const armed = ((at?.p ?? s).lv.gun || 0) >= 1
    let type = r < 0.07 ? 'titan' : armed && r < 0.2 ? 'spitter' : armed && r < 0.32 ? 'bomber' : r < 0.6 ? 'brute' : 'runner'
    if (s.moon >= 1 && armed && type === 'brute' && Math.random() < 0.4) type = 'ravager' // desde la segunda luna
    // Luna Glacial: SOLO bichos del hielo (los que disparan, embisten o llevan armadura, solo si ya tienes arma)
    if (isIce(s.moon)) {
      const q = Math.random()
      type = !armed ? (q < 0.7 ? 'frostling' : 'yeti')
        : q < 0.2 ? 'frostling' : q < 0.32 ? 'moth' : q < 0.46 ? 'yeti' : q < 0.58 ? 'seal' : q < 0.7 ? 'icespitter' : q < 0.8 ? 'crystalid' : q < 0.9 ? 'shardbomb' : q < 0.96 ? 'frostgiant' : 'yeti'
    }
    if (isVolc(s.moon)) type = volcMoonType(armed)
    const a = Math.random() * Math.PI * 2, d = 650 + Math.random() * 300
    const x = mod(c.x + Math.cos(a) * d, WORLD_W), y = mod(c.y + Math.sin(a) * d, WORLD_H)
    if (Math.hypot(wrapD(x - BASE.x, WORLD_W), wrapD(y - BASE.y, WORLD_H)) > 900)
      for (let k = 0; k < (ENEMIES[type].swarm ?? 1); k++) this.enemies.push(makeEnemy(type, mod(x + k * 26, WORLD_W), mod(y + (k % 2) * 24, WORLD_H), s.moon, this.party())) // murciélagos: en enjambre
  }

  // ---------- Luna Glacial ----------
  // Frío: baja en la superficie y en las cuevas; sube junto a la base, un géiser, una baliza encendida,
  // un Dron calefactor o una hoguera del jefe. A 0 te congelas un momento. Cada jugador lleva el suyo
  // (lo calcula su propio navegador; los golpes de los bichos le llegan con chill)
  tickCold(dt) {
    const s = this.s
    if (!isIce(s.moon) || this.moonTrans) { this.cold = COLD_MAX; this.frozen = 0; this.coldT = 0; return }
    if (this.frozen > 0) {
      this.frozen -= dt
      if (this.frozen <= 0) this.cold = 40
      return
    }
    if (this.warmHere()) { this.cold = Math.min(COLD_MAX, this.cold + COLD_WARM * dt); this.coldT = 0 }
    // nave caliente (Rompehielos, Aurora…): fuera no te congelas; contra el Glaciar Vivo (a pie) solo pasas la mitad de frío
    else if ((!isWarm(s) || this.final) && !this.dead && !this.god && s.scene !== 'base') {
      const gear = (tool(s.lv.size).warmK ?? 1) * (this.final && isWarm(s) ? 0.5 : 1)
      // contra el jefe el equipo como mucho te quita la mitad del frío (las hogueras siguen haciendo falta)
      const k = coldK(s) * (s.scene === 'cave' ? COLD_CAVE : 1) * (this.final ? Math.max(0.5, gear) : gear) * (this.final?.chillK ?? 1)

      // cuanto más rato seguido pasas frío, más aprieta (sube cada 20 s; ver coldRamp)
      const before = coldRamp(this.coldT)
      this.coldT = (this.coldT || 0) + dt
      const ramp = coldRamp(this.coldT)
      if (ramp > before) this.notices.push(`El frío aprieta: te congelas un ${Math.round((ramp - 1) * 100)} % más rápido. Busca calor`)
      this.cold -= COLD_DRAIN * k * ramp * dt
    }
    if (this.cold <= 0) this.freeze()
    if (this.cold < 30 && !this.coldWarned) { this.coldWarned = true; this.notices.push(ICE_TEXT.cold) }
    else if (this.cold > 70) this.coldWarned = false
  }
  freeze() {
    this.cold = 0
    this.frozen = FREEZE_T
    this.shake = 1
    sfx('freeze')
    if ((this.freezes = (this.freezes || 0) + 1) <= 2) this.notices.push(ICE_TEXT.frozen) // el aviso, solo las primeras veces
  }
  // ¿Estás junto a algo caliente?
  warmHere() {
    const s = this.s
    if (s.scene === 'base') return true
    if (s.scene !== 'moon') return false
    const x = s.px, y = s.py
    const near = (qx, qy, r) => Math.hypot(wrapD(x - qx, WORLD_W), wrapD(y - qy, WORLD_H)) < r
    if (this.final) return this.nearFire() // pelea con el Glaciar Vivo: solo las hogueras encendidas calientan
    if (near(BASE.x, BASE.y, BASE.r * 4)) return true
    if (nearGeyser(x, y)) return true
    if (lvOf(s, 'beacon') > 0 && (this.beaconList ||= beacons()).some((b) => near(b.x, b.y, BEACON_R * 1.6))) return true
    return (this.robots ?? []).some((rb) => ROBOTS[s.bays?.[rb.bay]?.model]?.heater && near(zoneX(rb.zone) + rb.x, zoneY(rb.zone) + rb.y, HEATER_R))
  }
  nearFire() {
    if (!this.final || !this.arena) return false
    const [lx, ly] = this.toLocal(this.s.px, this.s.py)
    return nearLitFire(this.final, lx, ly)
  }
  // Un bicho del hielo te quita calor (who = jugador: tú o un invitado, al que se lo manda en su ficha)
  chill(who, amt) {
    if (!isIce(this.s.moon)) return
    if (who?.p) { who.p.chillAcc = (who.p.chillAcc || 0) + amt; return }
    if (this.god || this.frozen > 0) return
    this.cold = Math.max(0, this.cold - amt * (isWarm(this.s) ? 0.5 : 1))
    if (this.cold <= 0) this.freeze()
  }
  // Escarcha alrededor de (x, y): les quita calor a los jugadores que pillen (cristálido al reventar)
  chillNear(x, y, r, amt) {
    const s = this.s, sp = this.space()
    if (Math.hypot(...sp.d(x, y, sp.px, sp.py)) < r + BODY_R) this.chill(null, amt)
    if (s.scene === 'moon') for (const m of this.mates) if (m.p && m.loc === 'moon' && Math.hypot(wrapD(m.x - x, WORLD_W), wrapD(m.y - y, WORLD_H)) < r + BODY_R) this.chill(m, amt)
  }
  // Granada de deshielo: la mitad del daño a los que están alrededor del que ha tocado
  splashAt(e, b, sp) {
    this.blasts.push({ x: e.x, y: e.y, r: b.splash, t: 0, cave: this.s.scene === 'cave', color: '#fb923c' })
    for (const o of this.enemies) {
      if (o === e || o.hp <= 0.001) continue
      const [dx, dy] = sp.d(e.x, e.y, o.x, o.y)
      if (Math.hypot(dx, dy) > b.splash + ENEMIES[o.type].r) continue
      o.hp -= b.dmg * 0.5
      o.hit = 0.15
      if (o.hp <= 0.001) this.killEnemy(o, b.owner ?? this.s)
    }
  }

  // Invitado online herido: solo baja su vida
  hurtMate(m, dmg) {
    const p = m.p
    if (m.down) return
    if (rideIdx(p) === SUPER && this.s.moon === 0 && this.s.scene === 'moon' && !this.final) return // escudo de la Supernave (ver hurt)
    p.hp -= dmg
    m.regenWait = 4
  }

  // p = quién lo ha derribado (cobra él)
  killEnemy(e, p = this.s) {
    const T = ENEMIES[e.type]
    const coins = Math.round(T.coins * this.price(p) * (1 + this.s.moon)) // aguantan más en cada luna: pagan más
    p.coins += coins
    this.stat('kills', 1, p)
    if (p === this.s) this.stat('kill_' + e.type)
    const cave = this.s.scene === 'cave'
    this.floats.push({ cave, x: e.x, y: e.y - 20, t: 0, text: `+${coins}` })
    // estallido de trocitos y combo (derribos seguidos: cartel, cámara lenta y monedas extra)
    if (!this.ghost) bitBurst(this, cave ? 'cave' : 'moon', e.x, e.y, ENEMY_COL[e.type] ?? '#a3e635', 12 + Math.min(20, T.r), 200 + T.r * 6)
    if (p === this.s && !this.ghost) {
      const bonus = comboKill(this, coins)
      if (bonus > 0) { p.coins += bonus; this.floats.push({ cave, x: e.x, y: e.y - 48, t: 0, life: 1.2, big: false, text: `COMBO +${fmt(bonus)}` }) }
    }
    // cristálido: revienta en escarcha que enfría a quien esté cerca
    if (T.burst) { this.blasts.push({ x: e.x, y: e.y, r: 90, t: 0, cave, color: '#bae6fd' }); this.chillNear(e.x, e.y, 90, T.burst) }
    // una chispa derribada explota y daña a los enemigos de alrededor (a ti no)
    if (T.bomb) {
      this.blasts.push({ x: e.x, y: e.y, r: 90, t: 0, cave, color: '#facc15' })
      const sp = this.space()
      for (const o of this.enemies) {
        if (o === e || o.hp <= 0.001) continue
        const [dx, dy] = sp.d(e.x, e.y, o.x, o.y)
        if (Math.hypot(dx, dy) > 90 + ENEMIES[o.type].r) continue
        o.hp -= 3
        o.hit = 0.15
        if (o.hp <= 0.001) this.killEnemy(o, p)
      }
    }
  }

  killBoss() {
    const s = this.s
    const b = this.boss
    const B = BOSSES[b.i]
    this.boss = null
    this.bossDeath = { b, t: 0, pops: 0, boom: false }
    this.orbs = []
    this.rings = []
    this.marks = []
    const base = B.base ?? b.i // jefes de hielo: cuentan como el de su cueva
    for (const id of [base, b.i]) if (!(s.bosses || []).includes(id)) s.bosses = [...(s.bosses || []), id]
    if (B.ice && !(s.iceBosses ||= []).includes(base)) s.iceBosses.push(base)
    const wantPart = this.partWanted()
    if (wantPart) this.dropAt = { x: b.x, y: b.y } // la pieza cae donde muere el jefe: hay que ir a cogerla
    // cobra cada uno de los que están en la cueva (online: también los invitados, con su ficha)
    let shown = 0
    for (const pl of this.cavePlayers()) {
      const p = pl.p ?? s
      const coins = Math.round(400 * this.price(p) * (1 + s.moon))
      p.coins += coins
      shown ||= coins
    }
    if (!this.ghost) this.stat('bossKills')
    this.floats.push({ cave: true, x: b.x, y: b.y - 40, t: 0, text: `+${shown}`, plain: true }) // sin monedas que vuelan (jefes: sin efectos de recompensa)
    this.caveNotice(wantPart ? `¡${B.name} derrotado! Ha soltado una pieza de la nave: la recoge uno que no la tenga` : `¡${B.name} derrotado! +${fmt(shown)} monedas`, true)
  }

  // Jugadores en la cueva en la que se está jugando: tú (si estás) y los invitados que hay dentro
  cavePlayers() {
    const s = this.s, here = 'cave:' + s.cave
    const out = this.ghost ? [] : [{ id: 1, host: true, x: s.cx, y: s.cy }]
    for (const m of this.mates) if (m.p && m.loc === here) out.push(m)
    return out
  }

  // Aviso para todos los de la cueva (all: también para ti aunque no estés dentro: cosas de tu Luna)
  caveNotice(text, all = false) {
    if (!this.ghost || all) this.notices.push(text)
    const here = 'cave:' + this.s.cave
    for (const m of this.mates) if (m.p && m.loc === here) this.tell(m.p, text)
  }

  // Invitados online: su vida se recupera sola; si se queda a 0, pierden su bidón y vuelven a la base
  updateMatesHp(dt) {
    for (const m of this.mates) {
      const p = m.p
      if (!p) continue
      if (m.down || m.dead) continue // derribado (jefe final) o muerto esperando a Reaparecer
      m.regenWait = (m.regenWait ?? 0) - dt
      const fighting = this.final && m.loc === 'moon' // contra el jefe final nadie se cura solo
      if (m.regenWait <= 0 && !fighting) p.hp = Math.min(this.maxHp(p), p.hp + 4 * dt * (hasSkill(this.s, 'heal') ? 2 : 1) * fx.regen(p))
      if (p.hp <= 0 && fighting) {
        // cooperativo: queda derribado mientras los demás siguen; si era el último en pie, perdéis todos
        p.hp = 0
        m.down = true
        if (this.down && !this.finalAlive().length) { this.wipeFinal(); return }
        this.tell(p, '¡Te han derribado! Tus compañeros siguen luchando: si ganan, cobras igual')
        this.notices.push(`El jugador ${m.id} ha caído`)
        continue
      }
      if (p.hp <= 0) {
        p.hp = 0
        p.bucket = 0
        m.dead = true // se queda donde ha caído; los bichos van a por los demás
        this.tell(p, '¡Te han derrotado! Pierdes el polvo del bidón')
      }
    }
  }

  // ghost (this.ghost): una cueva con invitados en la que no estás tú (online); solo se mueve lo de ellos
  updateCombat(dt) {
    const s = this.s
    const sp = this.space()
    const gun = gunOf(s)
    const ghost = this.ghost
    // enemigos: van a por el jugador más cercano (cada uno tiene su vida).
    // Online, si estás en pausa el juego sigue para los demás, pero a ti no te buscan ni te pegan
    const away = this.paused || document.hidden || ghost // ghost: tú no estás aquí
    // los muertos (esperando a Reaparecer) no cuentan: los bichos van a por los demás
    const players = (s.scene === 'moon' ? moonPlayers(this) : this.cavePlayers()).filter((q) => !((away || this.down || this.dead) && q.host) && !q.dead)
    if (!players.length) return // no hay nadie jugando aquí
    // aparecen enemigos: en la Luna al azar, en la cueva los que hay colocados al acercarte
    if (this.final) {
      // durante el jefe final solo hay los enemigos que llama él
    } else if (s.scene === 'moon') {
      this.alienTimer -= dt
      if (this.alienTimer <= 0) {
        const party = this.party()
        this.alienTimer = (Math.max(1.5, 5 - s.moon * 0.4) * (0.6 + Math.random() * 0.8)) / (1 + 0.3 * (party - 1))
        const all = moonPlayers(this)
        // más jugadores en la partida → salen más a menudo y caben más a la vez
        if (this.enemies.length < Math.min(14, 4 + s.moon * 2) * Math.min(2, all.length) * (1 + 0.35 * (party - 1))) this.spawnMoonEnemy(all[Math.floor(Math.random() * all.length)])
      }
    } else {
      this.cave.spawns.forEach((p, k) => {
        // durante la pelea con el jefe no entran enemigos de fuera (solo los que llama él)
        if (this.boss || this.caveSpawned.has(k) || !players.some((q) => Math.hypot(p.x - q.x, p.y - q.y) <= 650)) return
        this.caveSpawned.add(k)
        // desde la segunda luna, uno de cada tres brutos de las cuevas es un devastador
        let type = s.moon >= 1 && p.type === 'brute' && k % 3 === 0 ? 'ravager' : p.type
        if (isIce(s.moon)) type = k % 4 === 1 && type === 'runner' ? 'moth' : k % 5 === 2 && type === 'brute' ? 'crystalid' : iceType(type, s.moon) // cuevas de hielo: solo bichos del hielo
        if (isVolc(s.moon)) type = volcCaveType(type, k) // tubos de lava: solo bichos del fuego
        this.enemies.push(makeEnemy(type, p.x, p.y, s.moon, this.party()))
      })
    }
    const flow = s.scene === 'cave' && this.enemies.length ? caveFlow(this.cave, players, performance.now() / 1000) : null
    for (const e of this.enemies) {
      const T = ENEMIES[e.type]
      if (e.hp <= 0.001) continue
      let dx = 0, dy = 0, d = Infinity, tgt = null
      for (const pl of players) {
        const [qx, qy] = sp.d(e.x, e.y, pl.x, pl.y)
        const qd = Math.hypot(qx, qy)
        if (qd < d) { dx = qx; dy = qy; d = qd; tgt = pl }
      }
      if (T.robotBomb) { const r = volcRobotTarget(this, e, d); if (r) { dx = r.dx; dy = r.dy; d = r.d; tgt = r.tgt } }
      e.a = Math.atan2(dy, dx)
      e.hit = Math.max(0, e.hit - dt)
      if (e.slow > 0) e.slow -= dt
      e.cd -= dt
      // chispa: al llegar a tu lado se para, parpadea y explota
      if (T.bomb) {
        if (e.fuse != null) {
          e.fuse -= dt
          if (e.fuse <= 0) {
            e.hp = 0 // explota sola: no da monedas
            this.blasts.push({ x: e.x, y: e.y, r: 90, t: 0, cave: s.scene === 'cave', color: T.chill ? '#bae6fd' : '#f97316' })
            if (tgt?.robot) { tgt.robot.stun = 6; this.notices.push('¡Un escarabajo bomba ha parado a uno de tus robots!') } // se pega a un robot y lo deja tirado
            else if (d < 90 + BODY_R) { this.hurt(30, tgt); if (T.chill) this.chill(tgt, T.chill) } // bola de escarcha: además te deja helado
          }
          continue
        }
        if (d < 55) { e.fuse = 0.6; continue }
      }
      // devastador: se para, brilla en rojo y embiste en línea recta
      if (T.charger) {
        e.ccd = (e.ccd ?? 1.5) - dt
        if (e.charge === 'wind') {
          e.cht -= dt
          e.a = e.chA
          if (e.cht <= 0) { e.charge = 'dash'; e.cht = 0.55 }
          continue
        }
        if (e.charge === 'dash') {
          e.cht -= dt
          e.a = e.chA
          const v = (T.chargeV ?? 560) * dt
          const [nx, ny] = sp.fix(e.x + Math.cos(e.chA) * v, e.y + Math.sin(e.chA) * v)
          if (sp.free(nx, ny, T.r)) { e.x = nx; e.y = ny } else e.cht = 0
          if (d < T.r + BODY_R + 6 && e.cd <= 0) { e.cd = T.hitCd; this.hurt(T.dmg * 1.4, tgt); if (T.chill) this.chill(tgt, T.chill) }
          if (e.cht <= 0) { e.charge = null; e.ccd = 2.4 + Math.random() }
          continue
        }
        if (d < 340 && d > 80 && e.ccd <= 0) { e.charge = 'wind'; e.cht = 0.7; e.chA = e.a; continue }
      }
      // escupidor: se queda a media distancia, rodeándote, y dispara bolas de ácido
      let dir = 0
      if (T.ranged) {
        e.side ||= Math.random() < 0.5 ? 1 : -1
        dir = d > 400 ? 0 : d < 250 ? Math.PI : (Math.PI / 2) * e.side
        if (d < 560 && e.cd <= 0) {
          e.cd = T.shotCd ?? 2.2
          const a = e.a + (Math.random() - 0.5) * 0.12, v = T.shotV ?? 320
          this.orbs.push({ x: e.x + Math.cos(a) * T.r, y: e.y + Math.sin(a) * T.r, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: 7, dmg: T.dmg, color: T.shotColor ?? '#a3e635', life: 2.5, chill: T.shotChill, burn: T.fire ? T.burn : 0 })
        }
      }
      if (d < 1600 && (d > T.r + BODY_R - 4 || T.ranged)) {
        // rodea rocas y paredes en vez de quedarse empujándolas; en las cuevas sigue el túnel
        const moved = navStep(e, e.a + dir, T.v * dt * (e.slow > 0 ? 0.45 : 1), sp, T.r, dt, flow && dir === 0 ? flow : null)
        if (!moved && T.ranged) e.side = -e.side
      }
      if (!T.bomb && d < T.r + BODY_R + 2 && e.cd <= 0) {
        e.cd = T.hitCd
        this.hurt(T.dmg, tgt)
        if (T.chill) this.chill(tgt, T.chill) // bichos del hielo: te quitan calor (también con escudo)
        if (T.burn) volcTouch(this, tgt, T.burn) // bichos del fuego: te dan calor
        if (!this.ghost && !tgt?.p) sfx('bite', e.type)
      }
    }
    // jefe
    if (this.boss) {
      const b = this.boss
      const A = this.cave.arena
      // va a por el que tenga más cerca
      let tg = players[0]
      for (const q of players) if (Math.hypot(q.x - b.x, q.y - b.y) < Math.hypot(tg.x - b.x, tg.y - b.y)) tg = q
      updateBoss(b, dt, {
        px: tg.x, py: tg.y, arena: A,
        shoot: (x, y, a, speed, r, dmg, color) => this.orbs.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, dmg: dmg * BOSS_DMG, color, life: 4, chill: BOSSES[b.i].ice ? 6 : 0 }),
        ring: (x, y, max, speed, dmg, color) => this.rings.push({ x, y, r: 10, max, speed, dmg: dmg * BOSS_DMG, color, hit: false, chill: BOSSES[b.i].ice ? 14 : 0 }),
        mark: (x, y, r, delay, dmg, color) => this.marks.push({ x, y, r, t: delay, total: delay, dmg: dmg * BOSS_DMG, color }),
        spawn: (type, x, y) => { if (this.enemies.length < 12 && caveWalk(this.cave, x, y, 12)) this.enemies.push(makeEnemy(type, x, y, s.moon, this.party())) },
      })
      b.cd = (b.cd || 0) - dt
      for (const q of players) if (Math.hypot(b.x - q.x, b.y - q.y) < BOSSES[b.i].r + BODY_R && b.cd <= 0) { b.cd = 1; this.hurt(BOSSES[b.i].contact ?? CONTACT_DMG, q) }
    }
    if (this.final) this.updateFinalFight(dt)
    // disparos enemigos (jefes en la cueva; escupidores en la Luna y en la cueva)
    for (const o of this.orbs) {
      ;[o.x, o.y] = sp.fix(o.x + o.vx * dt, o.y + o.vy * dt)
      o.life -= dt
      const blocked = o.fin ? false : s.scene === 'cave' ? !caveWalk(this.cave, o.x, o.y, 0) : hitsBoulder(o.x, o.y, 2) // las del jefe final atraviesan las rocas
      if (blocked) o.life = 0
      else {
        const pl = players.find((q) => Math.hypot(...sp.d(o.x, o.y, q.x, q.y)) < o.r + BODY_R - 2)
        if (pl) { o.life = 0; this.hurt(o.dmg, pl); if (o.chill) this.chill(pl, o.chill); if (o.burn) volcTouch(this, pl, o.burn) } // bolas de hielo: te enfrían

      }
    }
    this.orbs = this.orbs.filter((o) => o.life > 0)
    for (const w of this.rings) {
      if (w.delay > 0) { w.delay -= dt; continue } // todavía avisando
      const r0 = w.r
      w.r += w.speed * dt
      for (const q of players) {
        const key = q.id ?? 1
        if (w.hitBy?.includes(key)) continue
        const [rdx, rdy] = sp.d(w.x, w.y, q.x, q.y)
        const rd = Math.hypot(rdx, rdy)
        // te da si la onda te ha pasado por encima en este paso (y no estás en un hueco)
        if (rd > r0 - 20 && rd < w.r + 20) {
          const ra = Math.atan2(rdy, rdx)
          const safe = w.gaps?.some((gp) => Math.abs(Math.atan2(Math.sin(ra - gp.a), Math.cos(ra - gp.a))) < gp.w / 2)
          if (!safe) { (w.hitBy ||= []).push(key); this.hurt(w.dmg, q); if (w.chill) this.chill(q, w.chill) } // ondas heladas: te enfrían
        }
      }
    }
    this.rings = this.rings.filter((w) => w.r < w.max)
    for (const m of this.marks) {
      m.t -= dt
      if (m.t <= 0) for (const q of players) if (Math.hypot(...sp.d(m.x, m.y, q.x, q.y)) < m.r + BODY_R * 0.5) this.hurt(m.dmg, q)
      if (m.t <= 0 && m.fin) { this.blasts.push({ x: m.x, y: m.y, r: m.r * 1.3, t: 0, cave: false, color: m.color }); if (this.final) this.final.kick = Math.max(this.final.kick, m.meteor ? 7 : 4) }
    }
    this.marks = this.marks.filter((m) => m.t > 0)
    // vida: se recupera sola si llevas un rato sin recibir daño
    if (!ghost) {
      this.regenWait -= dt
      if (this.regenWait <= 0 && !this.dead && !(this.boss && BOSSES[this.boss.i].hard) && !this.final) s.hp = Math.min(this.maxHp(), s.hp + 4 * dt * (hasSkill(s, 'heal') ? 2 : 1) * fx.regen(s))
      this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2)
    }
    if (!ghost && s.hp <= 0 && !this.down && !this.dead) {
      // contra el jefe final, con invitados aún en pie: te quedas derribado mirando (si ganan, cobras igual)
      if (this.final && this.finalAlive().length) {
        s.hp = 0
        this.down = true
        this.death = 'down' // pantalla «Te han derribado» → Observar
        sfx('die')
        this.notices.push('¡Te han derribado! Tus compañeros siguen luchando…')
        for (const m of this.mates) if (m.p) this.tell(m.p, 'El anfitrión ha caído: ¡seguid vosotros!')
        return
      }
      if (volcPhoenix(this)) return // Fénix: revives una vez por luna
      // te quedas tirado donde caíste (los bichos dejan de perseguirte) hasta que pulsas Reaparecer
      s.hp = 0
      s.bucket = 0
      this.stat('deaths')
      this.dead = true
      this.death = 'dead' // pantalla «Has muerto» → Reaparecer
      sfx('die')
      if (this.final) this.loseFinal()
      else this.notices.push('¡Te han derrotado! Pierdes el polvo del bidón')
      return
    }
    // disparar: ratón (apuntas tú) o espacio (apunta al enemigo más cercano). Balas ilimitadas, pero despacio.
    // invitados dentro de la cueva: disparan con su arma (en la Luna lo hace updateMate)
    if (s.scene === 'cave') for (const q of players) if (q.p) fireMate(this, q, dt, q.input?.fire)
    this.fireCd -= dt
    const wantFire = !ghost && !away && !this.down && !this.dead && !(this.frozen > 0) && (this.firing || this.keys.has('fire'))
    if (ghost) { /* tú no estás en esta cueva */ } else if (gun.dmg > 0) {
      let target = null, best = Infinity
      if (this.firing && this.aim) target = Math.atan2(this.aim[1] - this.H / 2, this.aim[0] - this.W / 2)
      else {
        best = 700
        const cands = [...this.enemies, ...(this.boss ? [this.boss] : []), ...(this.final?.state === 'fight' ? [this.finalWorld()] : [])]
        for (const e of cands) {
          const [dx, dy] = sp.d(sp.px, sp.py, e.x, e.y)
          const d = Math.hypot(dx, dy)
          if (d < best) { best = d; target = Math.atan2(dy, dx) }
        }
      }
      this.aimA = target ?? this.pl.a
      this.aimNear = !this.firing && target != null && best < 450
      if (wantFire && this.fireCd <= 0) {
        this.fireCd = 1 / gun.rate
        this.shotAt = performance.now() // para el retroceso, el fogonazo y que el barrendero se gire a apuntar
        for (let i = 0; i < gun.shots; i++) {
          const a = this.aimA + (gun.shots > 1 ? (i / (gun.shots - 1) - 0.5) * gun.spread * 2 : 0)
          this.bullets.push({ x: sp.px + Math.cos(a) * 20, y: sp.py + Math.sin(a) * 20, sx: sp.px, sy: sp.py, a, life: gun.life ?? 1.1, dmg: gun.dmg, pierce: gun.pierce, hits: new Set(), color: gun.color, speed: gun.speed, crit: fx.crit(s), heat: gun.heat, freeze: gun.freeze, splash: gun.splash, cold: gun.cold })
        }
        if (gun.shots) sfx('shoot', s.lv.gun)
      }
    } else if (wantFire && this.fireCd <= 0) {
      this.fireCd = 2
      this.notices.push('No tienes arma: cómprala en la Armería de la base')
    }
    for (const b of this.bullets) {
      // tramo que recorre la bala en este fotograma (el primero empieza en el cuerpo del que dispara: así le das
      // también a un bicho pegado a ti, y una bala rápida no se salta a uno pequeño entre fotograma y fotograma)
      const ox = b.sx ?? b.x, oy = b.sy ?? b.y
      b.sx = b.sy = undefined
      ;[b.x, b.y] = sp.fix(b.x + Math.cos(b.a) * b.speed * dt, b.y + Math.sin(b.a) * b.speed * dt)
      b.life -= dt
      const [vx, vy] = sp.d(ox, oy, b.x, b.y), len = Math.hypot(vx, vy)
      const ux = len ? vx / len : Math.cos(b.a), uy = len ? vy / len : Math.sin(b.a)
      // distancia de (x, y) al tramo y en qué punto del tramo queda (para darle primero al más cercano)
      const seg = (x, y) => { const [dx, dy] = sp.d(ox, oy, x, y), t = Math.max(0, Math.min(len, dx * ux + dy * uy)); return [Math.hypot(dx - ux * t, dy - uy * t), t] }
      const near = []
      for (const e of this.enemies) {
        if (e.hp <= 0 || b.hits.has(e)) continue
        const [d, t] = seg(e.x, e.y)
        if (d < ENEMIES[e.type].r + 4) near.push([t, e])
      }
      near.sort((p, q) => p[0] - q[0])
      if (s.scene === 'cave' && !caveWalk(this.cave, b.x, b.y, 0)) b.life = 0
      if (s.scene === 'moon' && hitsBoulder(b.x, b.y, 2)) b.life = 0
      if (b.life <= 0 && !near.length) continue // contra la pared sin haber tocado a nadie
      for (const [, e] of near) {
        const crit = Math.random() < (b.crit ?? CRIT_CHANCE)
        const T = ENEMIES[e.type]
        const dmg = b.dmg * (crit ? CRIT_MULT : 1) * (T.armor && !b.heat ? T.armor : 1) * volcBullet(this, e, T, b) // armadura de hielo: solo el calor la rompe bien · frío contra el fuego
        e.hp -= dmg
        this.dmgFloat(e.x, e.y - T.r, dmg, crit)
        if (!this.ghost) bitBurst(this, s.scene === 'cave' ? 'cave' : 'moon', b.x, b.y, ENEMY_COL[e.type] ?? '#a3e635', crit ? 10 : 5, crit ? 260 : 150, crit) // trocitos al impactar
        e.hit = 0.15
        if (b.freeze) e.slow = b.freeze // carámbanos: lo dejan lento
        b.hits.add(e)
        if (b.splash) this.splashAt(e, b, sp) // granada de deshielo: daño en área
        if (e.hp <= 0.001) this.killEnemy(e, b.owner ?? s)
        if (!b.pierce) { b.life = 0; break }
      }
      if (b.life > 0 && this.final) this.bulletFinal(b, sp)
      const boss = this.boss
      if (b.life > 0 && boss && !b.hits.has(boss) && seg(boss.x, boss.y)[0] < BOSSES[boss.i].r + 4) {
        if (!(boss.shield > 0)) { // con el escudo de fase no le haces nada
          const crit = Math.random() < (b.crit ?? CRIT_CHANCE)
          const dmg = b.dmg * (crit ? CRIT_MULT : 1)
          boss.hp -= dmg
          this.dmgFloat(boss.x, boss.y - BOSSES[boss.i].r, dmg, crit, undefined, true)
        } else this.dmgFloat(boss.x, boss.y - BOSSES[boss.i].r, 0, false, 'ESCUDO')
        boss.hit = 0.15
        b.hits.add(boss)
        if (!b.pierce) b.life = 0
        if (boss.hp <= 0) this.killBoss()
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0)
    const nearAny = (x, y, r) => players.some((q) => Math.hypot(wrapD(x - q.x, WORLD_W), wrapD(y - q.y, WORLD_H)) < r)
    this.enemies = this.enemies.filter((e) => e.hp > 0.001 && (s.scene === 'cave' || nearAny(e.x, e.y, 1800)))
    // cristales lunares (solo en la superficie): aparecen cerca y dan monedas
    if (s.scene !== 'moon' || this.final) return
    this.crystalTimer -= dt
    if (this.crystalTimer <= 0) {
      this.crystalTimer = 5 + Math.random() * 5
      if (this.crystals.length < 6) {
        const a = Math.random() * Math.PI * 2, d = 350 + Math.random() * 600
        const at = players[Math.floor(Math.random() * players.length)]
        const cx = mod(at.x + Math.cos(a) * d, WORLD_W), cy = mod(at.y + Math.sin(a) * d, WORLD_H)
        if (!hitsBoulder(cx, cy, 30)) this.crystals.push({ x: cx, y: cy })
      }
    }
    for (const c of this.crystals) {
      // las naves con imán los atraen de lejos
      let pl = null, best = Infinity
      for (const q of players) {
        const dx = wrapD(q.x - c.x, WORLD_W), dy = wrapD(q.y - c.y, WORLD_H), d = Math.hypot(dx, dy)
        if (d < 28) { pl = q; break }
        const mg = vehicleExtras(rideIdx(q.p ?? s)).magnet
        if (mg && d < 28 + mg && d < best) { best = d; c.x = mod(c.x + (dx / d) * Math.min(d, 420 * dt), WORLD_W); c.y = mod(c.y + (dy / d) * Math.min(d, 420 * dt), WORLD_H) }
      }
      if (pl) {
        const p = pl.p ?? s // lo cobra quien lo coge
        const coins = Math.max(10, Math.round(this.lootKg(p) * this.price(p) * 0.25 * fx.geo(p)))
        p.coins += coins
        c.taken = true
        this.stat('crystals', 1, p)
        this.floats.push({ x: c.x, y: c.y - 20, t: 0, text: `+${coins}` })
      }
    }
    this.crystals = this.crystals.filter((c) => !c.taken && nearAny(c.x, c.y, 2200))
  }

  // El jefe tiembla, parpadea y se va llenando de explosiones; al final revienta.
  updateBossDeath(dt) {
    const d = this.bossDeath
    if (!d) return
    const B = BOSSES[d.b.i]
    d.t += dt
    while (d.t < BOSS_DEATH && d.pops < Math.floor(d.t * 10)) {
      d.pops++
      const a = Math.random() * Math.PI * 2, r = Math.random() * B.r
      this.blasts.push({ x: d.b.x + Math.cos(a) * r, y: d.b.y + Math.sin(a) * r, r: 24 + Math.random() * 30, t: 0, cave: true, color: Math.random() < 0.5 ? B.color : '#fde68a' })
    }
    if (d.t >= BOSS_DEATH && !d.boom) {
      d.boom = true
      this.blasts.push({ x: d.b.x, y: d.b.y, r: B.r * 3.2, t: 0, cave: true, color: '#fff7ed' })
      this.blasts.push({ x: d.b.x, y: d.b.y, r: B.r * 2.2, t: 0, cave: true, color: B.color })
    }
    if (d.t > BOSS_DEATH + 0.5) this.bossDeath = null
  }

  clearFight() {
    this.enemies = []
    this.bullets = []
    this.orbs = []
    this.rings = []
    this.marks = []
    this.boss = null
    this.dropAt = null
    this.blasts = []
    this.bossDeath = null
  }

  // ---------- cuevas ----------
  caveXY(c) {
    return [zoneX(c.zone) + c.fx * ZW, zoneY(c.zone) + c.fy * ZH]
  }

  // En la Luna: descubrir bocas de cueva al barrer y avisar si estás encima
  checkCaves() {
    const s = this.s
    this.prompt = null
    CAVES.forEach((c, i) => {
      if (!caveOpen(s, i)) return // aún no: las cuevas se abren de una en una
      const [x, y] = this.caveXY(c)
      if (!s.caves.includes(i)) {
        const z = this.zones.get(c.zone)
        const clean = this.isDone(c.zone) || (z && this.dustAround(z.dust, c.fx * ZW, c.fy * ZH, MOUTH_R * 0.8) < 0.35)
        if (!clean) return
        s.caves.push(i)
        this.notices.push('¡Has descubierto la boca de una cueva!')
      }
      if (this.dist(x, y) < this.reach(MOUTH_R)) {
        const light = this.vehicle().light || 0
        this.prompt = light ? { text: 'Pulsa E para entrar en la cueva', ok: true, cave: i } : { text: 'Está oscuro: necesitas una nave con luz (Aerodeslizador o mejor)', ok: false }
      }
    })
  }

  // Una cueva recién abierta (sin nadie dentro todavía)
  newCave(i) {
    const cave = i === 'station' ? makeStation() : generateCave(CAVES[i].seed)
    if (i === 'station' && this.s.stationOn) cave.spawns = [] // reactivada: los robots se apagaron
    return { id: i, cave, caveSpawned: new Set(), enemies: [], bullets: [], orbs: [], rings: [], marks: [], boss: null, bossDeath: null, dropAt: null, blasts: [], floats: [] }
  }

  // Al entrar: si hay invitados dentro (online), te metes en la suya, con sus enemigos y su jefe
  loadCave(i) {
    const inst = this.net?.takeCave(i) ?? this.newCave(i)
    for (const k of FIGHT) this[k] = inst[k]
    this.caveTiles = new Map()
  }

  enterCave(i) {
    const s = this.s
    this.net?.keepMoon()
    s.scene = 'cave'
    s.cave = i
    this.loadCave(i)
    this.lightL = 0 // la luz se va abriendo
    s.cx = this.cave.start.x
    s.cy = this.cave.start.y + 40
    this.pl.a = Math.PI / 2
    this.tip = this.brush = this.auraP = null
  }

  exitCave() {
    const s = this.s
    const [x, y] = s.cave === 'station' ? doorXY('station') : this.caveXY(CAVES[s.cave])
    this.net?.keepCave(s.cave) // si se quedan invitados dentro, la cueva sigue
    this.floats = []
    s.scene = 'moon'
    s.px = x
    s.py = y + (s.cave === 'station' ? 30 : MOUTH_R * 1.6)
    s.sector = zoneAt(s.px, s.py)
    this.pl.a = Math.PI / 2
    this.cave = null
    this.caveTiles = null
    this.clearFight()
    this.tip = this.brush = this.auraP = null
    this.net?.takeMoon()
  }

  // Pieza que espera en el suelo (jefe derrotado pero pieza sin recoger)
  partDrop() {
    const s = this.s
    if (!this.cave || this.cave.kind || !this.dropAt) return null
    const B = BOSSES[CAVES[s.cave].boss]
    return { id: B.part, x: this.dropAt.x, y: this.dropAt.y }
  }

  // Dentro de la cueva vas a pie (con cuidado, solo con el arma) y las paredes bloquean.
  // Durante la pelea con el jefe no puedes salir de la arena.
  walkCave(dt) {
    const p = this.pl
    const s = this.s
    const cv = this.cave
    const A = cv.arena
    // si estás en la arena con el jefe, no sales (si lo ha despertado otro estando tú fuera, puedes entrar)
    const locked = this.boss && Math.hypot(s.cx - A.x, s.cy - A.y) < A.r - 18
    const ok = (x, y) => caveWalk(cv, x, y) && (!locked || Math.hypot(x - A.x, y - A.y) < A.r - 18)
    // si estás dentro de la roca (p. ej. partida guardada con una versión antigua), vuelves a la entrada
    if (!caveWalk(cv, s.cx, s.cy)) { s.cx = cv.start.x; s.cy = cv.start.y + 40 }
    let [dx, dy] = this.moveDir()
    if (this.frozen > 0) dx = dy = 0 // congelado: tampoco te mueves en la cueva ni en la estación
    p.moving = !this.paused && !!(dx || dy)
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 9) // giro suave
      const len = Math.hypot(dx, dy)
      // en las cuevas y la estación vas a pie, con cuidado
      const v = 175 * fx.stride(this.s) * this.speedMul * this.staminaMul(dt, true) * dt
      p.walk += dt * 11
      const nx = s.cx + (dx / len) * v, ny = s.cy + (dy / len) * v
      if (ok(nx, ny)) { s.cx = nx; s.cy = ny }
      else if (ok(nx, s.cy)) s.cx = nx
      else if (ok(s.cx, ny)) s.cy = ny
    }
    // cofres con dinero: cerca de uno, «Pulsa E: abrir el cofre»
    this.chestNear = this.chestAt(s.cx, s.cy)
    // pieza que soltó el jefe
    const drop = this.partDrop()
    if (drop && !this.bossDeath && !s.parts.includes(drop.id) && Math.hypot(s.cx - drop.x, s.cy - drop.y) < 40) {
      s.parts.push(drop.id)
      this.dropAt = null
      const pt = PARTS.find((q) => q.id === drop.id)
      this.notices.push(`¡Pieza recogida: ${pt.name}! (${s.parts.length}/${PARTS.length})`)
      this.partLeft(drop.id, 'El anfitrión')
    }
    if (cv.kind) {
      // puerta de salida: como en la base, al andar hacia ella sales (sin pulsar E)
      const D = cv.door
      if (p.moving && dy > 0 && !this.trans && s.cy > D.y - 34 && Math.abs(s.cx - D.x) < 60) return this.startTrans('site', () => this.exitCave())
      if (this.search) this.searchLocker(dt)
      this.stationPrompt()
      return this.chestPrompt()
    }
    this.bossCheck(s.cx, s.cy)
    this.prompt = Math.hypot(s.cx - cv.start.x, s.cy - cv.start.y) < 80 ? { text: 'Pulsa E para salir de la cueva', ok: true } : null
    this.chestPrompt()
  }

  // Cofre sin abrir al alcance de (x, y) en esta cueva (su índice) o null
  chestAt(x, y) {
    const s = this.s, cv = this.cave
    if (!cv) return null
    const k = cv.chests.findIndex((c, k) => !s.caveLoot.includes(`${s.cave}-${k}`) && Math.hypot(x - c.x, y - c.y) < CHEST_REACH)
    return k < 0 ? null : k
  }

  chestPrompt() {
    if (this.chestNear != null && !this.prompt?.ok) this.prompt = { text: 'Pulsa E: abrir el cofre', ok: true, chest: this.chestNear }
  }

  // Abre el cofre k: cobra quien lo abre (tú o un invitado online, p = su ficha)
  openChest(k, p = this.s) {
    const s = this.s, c = this.cave?.chests[k]
    const key = `${s.cave}-${k}`
    if (!c || s.caveLoot.includes(key)) return
    s.caveLoot.push(key)
    const coins = Math.round(Math.max(150, this.lootKg(p) * this.price(p) * 2.5 + 100 * (1 + s.moon)) * fx.loot(p))
    p.coins += coins
    this.floats.push({ cave: true, x: c.x, y: c.y - 40, t: 0, text: `+${fmt(coins)}` })
    if (p === s) { this.stat('chests'); this.notices.push(`¡Cofre! +${fmt(coins)} monedas`) }
    else this.tell(p, `¡Cofre! +${fmt(coins)} monedas`)
    this.chestNear = null
  }

  // Tras recoger una pieza: si a alguien de la cueva aún le falta, el jefe volverá a salir para él
  partLeft(id, who) {
    const pt = PARTS.find((q) => q.id === id)
    const left = this.cavePlayers().filter((pl) => !((pl.p ?? this.s).parts || []).includes(id)).length
    this.caveNotice(left ? `${who} se lleva la pieza ${pt.name}. Aún le falta a ${left === 1 ? 'un jugador' : left + ' jugadores'}: ¡el jefe volverá a salir!` : `${who} se lleva la pieza ${pt.name}`, true)
  }

  // ¿Alguien de los que están en esta cueva aún no tiene la pieza de su jefe? (entonces el jefe sale)
  partWanted() {
    const B = BOSSES[CAVES[this.s.cave].boss]
    return this.cavePlayers().some((pl) => !((pl.p ?? this.s).parts || []).includes(B.part))
  }

  // Alguien entra en la arena del jefe (x, y): se despierta
  bossCheck(x, y) {
    const s = this.s, A = this.cave.arena
    const base = CAVES[s.cave].boss, bi = caveBossFor(base, s.moon)
    // sale si a alguien de los que están aquí le falta su pieza (cada uno la suya: con 3 jugadores, 3 veces);
    // en la Luna Glacial, además, si aún no habéis vencido al jefe de hielo de esta cueva
    const iceLeft = isIce(s.moon) && !(s.iceBosses || []).includes(base)
    if (this.boss || this.bossDeath || this.dropAt || !(this.partWanted() || iceLeft) || Math.hypot(x - A.x, y - A.y) >= A.r - 90) return

    const a = Math.atan2(y - A.y, x - A.x) + Math.PI
    this.boss = makeBoss(bi, A.x + Math.cos(a) * A.r * 0.4, A.y + Math.sin(a) * A.r * 0.4, s.moon)
    // los jefes normales crecen con la luna como los bichos (el difícil ya lo hace en makeBoss), y con más jugadores también
    const k = (BOSSES[bi].hard ? 1 : 1.5 * moonK(s.moon)) * partyHp(this.party())
    this.boss.hp = this.boss.max = Math.round(this.boss.hp * k)
    this.enemies = []
    this.caveNotice(`¡JEFE: ${BOSSES[bi].name}!`)
    if (!(s.seenBoss ||= []).includes(bi)) s.seenBoss.push(bi) // para el diario
  }

  // Invitados online dentro de la cueva: abren cofres (cobran ellos), recogen la pieza (es de esta Luna) y despiertan al jefe
  caveMateChecks() {
    const s = this.s, cv = this.cave, here = 'cave:' + s.cave
    for (const m of this.mates) {
      if (!m.p || m.loc !== here) continue
      const drop = this.partDrop()
      const mp = (m.p.parts ||= [])
      if (drop && !this.bossDeath && !mp.includes(drop.id) && Math.hypot(m.x - drop.x, m.y - drop.y) < 40) {
        mp.push(drop.id)
        this.dropAt = null
        const pt = PARTS.find((q) => q.id === drop.id)
        this.tell(m.p, `¡Pieza recogida: ${pt.name}! (${mp.length}/${PARTS.length})`)
        this.partLeft(drop.id, `El jugador ${m.id}`)
      }
      if (!cv.kind) this.bossCheck(m.x, m.y)
    }
  }

  // ---------- jefe final (al limpiar la luna entera) ----------
  // De coordenadas de la arena (0, 0 = centro) al mundo y al revés
  toWorld(lx, ly) {
    return [mod(this.arena.x + lx, WORLD_W), mod(this.arena.y + ly, WORLD_H)]
  }
  toLocal(x, y) {
    return [wrapD(x - this.arena.x, WORLD_W), wrapD(y - this.arena.y, WORLD_H)]
  }
  finalWorld() {
    const [x, y] = this.toWorld(this.final.x, this.final.y)
    return { x, y }
  }

  // ---- la piedra de lava: al limpiar la luna entera cae del cielo cerca de ti (lejos de la base).
  // Se queda en el suelo (y en la partida guardada) hasta que le ganes al Núcleo Lunar
  spawnLavaRock() {
    const s = this.s
    if (s.lavaRock || this.rockFall || this.final || s.scene !== 'moon') return
    const at = this.lavaSpot(s.px, s.py, 480)
    if (!at) return
    this.rockFall = { x: at[0], y: at[1], t: 0, hit: false }
    this.notices.push('¡La Luna entera está limpia! Algo cae del cielo…')
  }

  // ¿Cabe aquí la arena del Núcleo Lunar sin tapar la base (con sus módulos y el hangar), la
  // estación abandonada ni ninguna boca de cueva? (las rocas no importan: al caer desaparecen)
  lavaClear(x, y) {
    const far = (px, py, r) => Math.hypot(wrapD(x - px, WORLD_W), wrapD(y - py, WORLD_H)) > FINAL.R + r
    if (!far(BASE.x, BASE.y, BASE.r * 4.2)) return false
    const [sx, sy] = siteXY('station')
    if (!far(sx, sy, SITE_R.station + 80)) return false
    return CAVES.every((c) => { const [cx, cy] = this.caveXY(c); return far(cx, cy, MOUTH_R + 80) })
  }

  // Un sitio libre para la piedra, empezando a unos d px de (x0, y0) y alejándose poco a poco
  lavaSpot(x0, y0, d0 = 0) {
    for (let k = 0; k < 400; k++) {
      const a = Math.random() * Math.PI * 2, d = d0 + Math.random() * 260 + k * 30
      const x = mod(x0 + Math.cos(a) * d, WORLD_W), y = mod(y0 + Math.sin(a) * d, WORLD_H)
      if (this.lavaClear(x, y)) return [x, y]
    }
    return null
  }

  // Las rocas que quedan dentro de la arena se deshacen (el impacto las pulveriza)
  clearArenaRocks(x, y) {
    const s = this.s
    const ids = bouldersNear(x, y, FINAL.R + 30).filter((id) => !s.mined.includes(id))
    if (!ids.length) return
    s.mined.push(...ids)
    setMined(s.mined)
    for (const id of ids) this.mineProg.delete(id)
  }

  // Partidas de antes: la piedra que ya estaba en el suelo, si tapa algo, se cambia a un sitio libre
  fixLavaRock() {
    const s = this.s, L = s.lavaRock
    if (!L || this.final) return
    if (!this.lavaClear(L.x, L.y)) {
      const at = this.lavaSpot(L.x, L.y)
      if (at) [L.x, L.y] = at
    }
    this.clearArenaRocks(L.x, L.y)
  }

  // Animación de la caída (también la ven los invitados: ver GuestEngine.receive)
  updateRockFall(dt) {
    const R = this.rockFall
    this.rockShake = Math.max(0, (this.rockShake || 0) - dt * 20)
    if (!R) return
    R.t += dt
    if (!R.hit) this.rockShake = Math.max(this.rockShake, 1 + R.t * 2.5)
    if (!R.hit && R.t >= ROCK_FALL_T) {
      R.hit = true
      this.s.lavaRock = { x: R.x, y: R.y }
      if (!this.link) this.clearArenaRocks(R.x, R.y) // (el invitado se entera con la copia de la partida)
      this.rockShake = 26
      const ice = isIce(this.s.moon)
      for (const [r, c] of ice ? [[260, '#e0f2fe'], [170, '#38bdf8'], [90, '#ffffff']] : [[260, '#fde68a'], [170, '#f97316'], [90, '#ffffff']]) this.blasts.push({ x: R.x, y: R.y, r, t: 0, cave: false, color: c })
      for (let k = 0; k < 40; k++) this.shards.push(this.shard(R.x, R.y, 40, ice ? (k % 3 ? '#7dd3fc' : '#ffffff') : k % 3 ? '#f97316' : '#57534e', 1.2))
      if (!this.link) { // (en el invitado no: se lo cuenta el anfitrión)
        this.notices.push(ice ? '¡Ha caído un cristal glacial! Sigue la flecha azul y pulsa E junto a él' : '¡Una piedra de lava! Sigue la flecha naranja y pulsa E junto a ella')
        for (const m of this.mates) if (m.p) this.tell(m.p, ice ? '¡Ha caído un cristal glacial! Id todos: pulsad E junto a él para luchar contra el Glaciar Vivo' : '¡Ha caído una piedra de lava! Id todos: pulsad E junto a ella para luchar contra el Núcleo Lunar')
      }
    }
    if (R.t >= ROCK_FALL_T + 1.5) this.rockFall = null
  }

  // Junto a la piedra: «Pulsa E»
  checkLava() {
    const L = this.s.lavaRock
    if (!L || this.final || (this.rockFall && !this.rockFall.hit) || this.dist(L.x, L.y) > LAVA_TALK) return
    const who = isIce(this.s.moon) ? 'Glaciar Vivo' : isVolc(this.s.moon) ? 'Titán de Magma' : 'Núcleo Lunar'
    this.prompt = { text: this.mates.length ? `Pulsa E: despertar al ${who} (lucharéis todos)` : `Pulsa E: despertar al ${who}`, ok: true, lava: true }
  }

  // Flecha naranja hacia la piedra de lava (si no se ve en pantalla)
  drawLavaArrow(g) {
    const L = this.s.lavaRock
    if (!L || this.final) return
    const dx = wrapD(L.x - this.s.px, WORLD_W), dy = wrapD(L.y - this.s.py, WORLD_H)
    if (Math.abs(dx) < this.W / 2 - 60 && Math.abs(dy) < this.H / 2 - 60) return
    const a = Math.atan2(dy, dx), R = 180
    const pulse = 1 + 0.15 * Math.sin(performance.now() / 160)
    const x = this.W / 2 + Math.cos(a) * R, y = this.H / 2 + Math.sin(a) * R
    g.save()
    g.translate(x, y); g.rotate(a); g.scale(pulse, pulse)
    const ice = isIce(this.s.moon), col = ice ? '#38bdf8' : '#f97316' // Luna Glacial: flecha azul hacia el cristal
    g.shadowColor = col; g.shadowBlur = 14
    g.fillStyle = col; g.strokeStyle = '#0f172a'; g.lineWidth = 2
    g.beginPath(); g.moveTo(18, 0); g.lineTo(-10, -13); g.lineTo(-4, 0); g.lineTo(-10, 13); g.closePath(); g.fill(); g.stroke()
    g.restore()
    const label = `${ice ? 'GLACIAR VIVO' : isVolc(this.s.moon) ? 'TITÁN DE MAGMA' : 'NÚCLEO LUNAR'} · ${Math.round(Math.hypot(dx, dy) / 20)} M`
    g.font = '700 12px "Chakra Petch", system-ui'; g.textAlign = 'center'
    const w = g.measureText(label).width + 14
    const tx = this.W / 2 + Math.cos(a) * (R + 26 + (w / 2) * Math.abs(Math.cos(a))), ty = this.H / 2 + Math.sin(a) * (R + 32)
    plate(g, tx, ty - 10, w, 20, 'rgba(15,23,42,0.92)', col)
    g.fillStyle = ice ? '#e0f2fe' : '#fed7aa'; g.fillText(label, tx, ty + 4)
  }

  // Empieza el terremoto: la arena se forma alrededor de la piedra de lava y todos los que estáis en
  // la superficie entráis en ella (los invitados online se colocan ellos solos al recibirlo)
  startFinal() {
    const s = this.s
    if (this.final || s.scene !== 'moon') return
    const R = FINAL.R
    if (!s.lavaRock) { const at = this.lavaSpot(s.px, s.py, 300) ?? [s.px, mod(s.py - 300, WORLD_H)]; s.lavaRock = { x: at[0], y: at[1] } } // (admin) sin piedra: cerca de ti, en un sitio libre
    this.fixLavaRock()
    this.arena = { x: s.lavaRock.x, y: s.lavaRock.y }
    this.rockFall = null
    // te pones en la arena, alrededor de la piedra (no encima: de ahí sale él)
    const [lx, ly] = this.toLocal(s.px, s.py), ld = Math.hypot(lx, ly)
    const a = ld > 1 ? Math.atan2(ly, lx) : Math.PI / 2, rr = Math.max(300, Math.min(R - 120, ld))
    ;[s.px, s.py] = this.toWorld(Math.cos(a) * rr, Math.sin(a) * rr)
    s.sector = zoneAt(s.px, s.py)
    for (const m of this.mates) if (!m.remote) { m.x = mod(s.px + 45, WORLD_W); m.y = mod(s.py + 30, WORLD_H) }
    const party = this.party()
    this.clearFight()
    this.final = makeFinal(finalHp(s.moon, party), isIce(s.moon) ? GLACIER : isVolc(s.moon) ? MAGMA : null)
    const name = { 'GLACIAR VIVO': 'Glaciar Vivo', 'TITÁN DE MAGMA': 'Titán de Magma' }[finalName(this.final)] ?? 'Núcleo Lunar'
    // más deprisa en cada luna (hasta +45 %) y un 12 % más por cada jugador de más
    this.final.pace = Math.min(1.45, 1 + 0.06 * s.moon) * (1 + 0.12 * (party - 1))
    this.final.party = party
    this.down = false
    for (const m of this.mates) m.down = false
    this.focus = { i: 0, t: 3 }
    s.finalLock = true // los robots se apagan hasta que le ganes
    this.tip = this.brush = this.auraP = null
    this.stat('finalTries')
    if ((s.stats.finalTries || 0) <= 1) this.notices.push('¡La Luna entera tiembla! Tus robots se han apagado…')
    if (party > 1) this.notices.push(`¡Contra el ${name} entre ${party}! Es más duro, pero sois más`)
    if (name === 'Glaciar Vivo') this.notices.push('Hace un frío terrible: enciende las hogueras a tiros y quédate cerca')
    for (const m of this.mates) if (m.p && m.loc !== 'base') this.tell(m.p, m.loc === 'moon' ? `¡El ${name} ha despertado! Luchad todos juntos` : `¡El ${name} ha despertado! Sal de la cueva para ayudar`) // los de la base salen solos a la pelea
  }

  // Invitados online que siguen en pie en la pelea (en la superficie y sin derribar)
  finalAlive() {
    return this.mates.filter((m) => m.remote && m.input && m.loc === 'moon' && !m.down && !m.dead)
  }

  updateFinalFight(dt) {
    const F = this.final
    const s = this.s
    // jugadores en pie (coordenadas de la arena): tú, tu compañero local y los invitados de la superficie
    const list = []
    if (!this.down && !this.dead) list.push({ x: s.px, y: s.py })
    for (const m of this.mates) if (!m.hidden && !m.down && !m.dead) list.push({ x: m.x, y: m.y, who: m })
    if (!list.length) return
    const players = list.map((q) => { const [x, y] = this.toLocal(q.x, q.y); return { x, y, who: q.who } })
    // en cooperativo va cambiando de objetivo cada pocos segundos (así os ataca a todos)
    this.focus ??= { i: 0, t: 3 }
    this.focus.t -= dt
    if (this.focus.t <= 0) { this.focus.i++; this.focus.t = 3.5 }
    const tg = players[this.focus.i % players.length]
    const toW = (x, y) => this.toWorld(x, y)
    updateFinal(F, dt, {
      px: tg.x, py: tg.y, players,
      shoot: (x, y, a, speed, r, dmg, color) => { const [wx, wy] = toW(x, y); this.orbs.push({ x: wx, y: wy, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r, dmg, color, life: 4.5, fin: true }) },
      mark: (x, y, r, delay, dmg, color, meteor) => { const [wx, wy] = toW(x, y); this.marks.push({ x: wx, y: wy, r, t: delay, total: delay, dmg, color, meteor, fin: true }) },
      spawn: (type, x, y) => { const [wx, wy] = toW(x, y); if (this.enemies.length < 14 && !hitsBoulder(wx, wy, 20)) this.enemies.push(makeEnemy(type, wx, wy, s.moon, this.party())) },
      hurt: (d, who) => this.hurt(d, who),
      blast: (x, y, r, color) => { const [wx, wy] = toW(x, y); this.blasts.push({ x: wx, y: wy, r, t: 0, cave: false, color }) },
      slow: (t) => { this.slow = Math.max(this.slow, t) },
    })
    if (F.state === 'done') this.winFinal()
  }

  // Una de tus balas contra el jefe final (las rocas que orbitan la paran)
  bulletFinal(b, sp) {
    const F = this.final
    void sp
    const [lx, ly] = this.toLocal(b.x, b.y)
    if (lightFire(F, lx, ly)) { b.life = 0; return } // Glaciar Vivo: un disparo enciende la hoguera
    if (finalBlocks(F, lx, ly)) {
      b.life = 0
      this.blasts.push({ x: b.x, y: b.y, r: 14, t: 0, cave: false, color: '#d6d3d1' })
      return
    }
    if (b.hits.has(F) || !finalHits(F, lx, ly)) return
    b.hits.add(F)
    if (!b.pierce) b.life = 0
    const [wx, wy] = this.toWorld(F.x, F.y - FINAL.r)
    if (F.shield > 0) return this.dmgFloat(wx, wy, 0, false, 'ESCUDO')
    if (F.kind === MAGMA) { // Titán de Magma: el frío lo enfría; en la fase 3 solo se daña enfriado
      if (b.cold) F.cooled = Math.max(F.cooled, COOL_T * 0.7)
      if (F.phase === 2 && F.cooled <= 0) return this.dmgFloat(wx, wy, 0, false, '¡ENFRÍALO!')
    }
    const crit = Math.random() < (b.crit ?? CRIT_CHANCE)
    const dmg = b.dmg * (crit ? CRIT_MULT : 1)
    F.hp -= dmg
    F.hit = 0.12
    this.dmgFloat(wx, wy, dmg, crit, undefined, true)
    if (F.hp <= 0) this.finalDies()
  }

  // Empieza a reventar: se acaba todo lo que había en la arena
  finalDies() {
    const F = this.final
    F.hp = 0
    F.state = 'dying'
    F.t = 0
    F.lasers = []
    F.queue = []
    F.spin = F.dash = null
    F.pull = 0
    this.orbs = []
    this.rings = []
    this.marks = []
    for (const e of this.enemies) this.blasts.push({ x: e.x, y: e.y, r: 40, t: 0, cave: false, color: '#f5d0fe' })
    this.enemies = []
    this.slow = 0.8
  }

  // ¡Ganado! Siguiente luna (cobráis todos, también los que estaban derribados)
  winFinal() {
    const s = this.s
    const name = this.final?.kind === GLACIER ? 'Glaciar Vivo' : this.final?.kind === MAGMA ? 'Titán de Magma' : 'Núcleo Lunar'
    // Brasa Eterna: al ganar al Titán de Magma, Refinería +50 %, robots que vuelven el doble de rápido y +40 % de luz
    if (this.final?.kind === MAGMA && !s.emberHeart) {
      s.emberHeart = true
      this.notices.push(VOLC_TEXT.relic)
      for (const m of this.mates) if (m.p) this.tell(m.p, VOLC_TEXT.relicMate)
    }
    // Corazón Glacial (efecto bola de nieve): al ganar al Glaciar Vivo tus robots trabajan un 10 % más para siempre
    if (this.final?.kind === GLACIER && !s.glacialHeart) {
      s.glacialHeart = true
      this.notices.push(ICE_TEXT.heart)
      for (const m of this.mates) if (m.p) this.tell(m.p, ICE_TEXT.heartMate)
    }
    addSpin(s) // la ruleta de la base: una tirada más por luna limpia (a cada uno, la suya)
    this.notices.push(SPIN_MOON)
    for (const m of this.mates) if (m.p) { addSpin(m.p); this.tell(m.p, SPIN_MOON) }
    const coins = Math.round(5000 * this.price() * (1 + s.moon))
    s.coins += coins
    for (const m of this.mates) if (m.p) {
      const c = Math.round(5000 * this.price(m.p) * (1 + s.moon))
      m.p.coins += c
      m.p.hp = this.maxHp(m.p)
      this.tell(m.p, `¡Habéis derrotado al ${name}! +${fmt(c)} monedas`)
    }
    for (const m of this.mates) m.down = false
    this.down = false
    this.specId = null
    this.stat('finalKills')
    this.final = null
    this.clearFight()
    s.finalLock = false
    s.lavaRock = null
    s.hp = this.maxHp(s)
    s.moonTimes = { ...(s.moonTimes ?? {}), [s.moon]: s.moonTime ?? 0 } // lo que has tardado en limpiar esta luna
    s.moonTime = 0
    s.moon++
    s.done = []
    this.newMoon()
    this.moonTrans = { t: 0, from: s.moon - 1, to: s.moon }
    s.newRooms = [...new Set(moonUnlocks(s.moon).map((x) => x.roomId))] // al volver a la base te enseñan lo nuevo, sala por sala

    if (moonUnlocks(s.moon).length) for (const q of this.mates) if (q.p) this.tell(q.p, '¡Hay cosas nuevas en las tiendas de la base!')
    // (sin avisos arriba de «jefe derrotado» ni «luna completada»: ya lo cuenta la animación del viaje)
    // (la bienvenida a la Luna Glacial sale como primera tarjeta de novedades, abajo a la izquierda: tips.js)
    if (isIce(s.moon)) for (const q of this.mates) if (q.p) this.tell(q.p, ICE_TEXT.intro)
    if (isVolc(s.moon)) for (const q of this.mates) if (q.p) this.tell(q.p, VOLC_TEXT.intro)
  }

  // Os ha ganado a todos: cada uno vuelve a la base (los robots siguen apagados). La piedra de lava
  // se queda donde estaba: vuelve a ella y pulsa E para intentarlo otra vez
  loseFinal() {
    const name = this.final?.kind === GLACIER ? 'Glaciar Vivo' : this.final?.kind === MAGMA ? 'Titán de Magma' : 'Núcleo Lunar'
    this.final = null
    this.clearFight()
    this.down = false
    this.specId = null
    for (const m of this.mates) {
      if (m.p && m.loc === 'moon') {
        m.p.hp = this.maxHp(m.p)
        m.p.bucket = 0
        m.deaths = (m.deaths ?? 0) + 1 // su navegador le devuelve a la puerta de la base
        this.tell(m.p, name === 'Glaciar Vivo' ? '¡El Glaciar Vivo os ha vencido! El cristal glacial sigue ahí: volved a intentarlo' : `¡El ${name} os ha vencido! La piedra de lava sigue ahí: volved a intentarlo`)
      }
      m.down = false
    }
    this.stat('finalDeaths')
    this.notices.push(`¡El ${name} te ha vencido! Vuelves a la base…`)
    this.notices.push(name === 'Glaciar Vivo' ? 'El cristal glacial sigue ahí: sigue la flecha azul y pulsa E para volver a pelear' : 'La piedra de lava sigue ahí: sigue la flecha naranja y pulsa E para volver a pelear')
  }

  // Todos derribados (el último ha sido un invitado mientras tú ya estabas en el suelo): a la base
  wipeFinal() {
    const s = this.s
    s.hp = 0
    s.bucket = 0
    this.stat('deaths')
    this.dead = true
    this.death = 'dead'
    this.loseFinal()
  }

  // Botón Reaparecer: vuelves a la base con la vida llena
  respawn() {
    const s = this.s
    this.death = null
    if (!this.dead) return
    this.dead = false
    s.hp = this.maxHp()
    this.hurtFlash = 0
    if (s.scene === 'cave') this.exitCave()
    if (s.scene !== 'base') this.enterBase()
  }

  // Derribado contra el jefe final: la cámara (tu posición, que ya no cuenta) sigue a un compañero vivo.
  // Si al que mirabas lo derriban, pasa al siguiente
  spectate(dt, alive) {
    if (!alive.length) { this.specId = null; return }
    const tg = alive.find((m) => m.id === this.specId) ?? alive[0]
    this.specId = tg.id
    const s = this.s, x = tg.vx ?? tg.x, y = tg.vy ?? tg.y
    const k = Math.min(1, dt * 6)
    s.px = mod(s.px + wrapD(x - s.px, WORLD_W) * k, WORLD_W)
    s.py = mod(s.py + wrapD(y - s.py, WORLD_H) * k, WORLD_H)
  }

  // Cosas del jefe final de cada fotograma: si ya no queda nadie en pie, se acaba
  checkFinalWipe() {
    if (this.final && this.down && !this.finalAlive().length) this.wipeFinal()
  }

  // A pie (el terremoto no deja ir en vehículo), sin barrer y sin poder salir de la arena.
  // Derribado (cooperativo): no te mueves; miras cómo luchan los demás
  walkFinal(dt) {
    const F = this.final
    const s = this.s
    const p = this.pl
    this.tip = this.brush = this.auraP = null
    if (this.down) { p.moving = false; this.spectate(dt, this.finalAlive()); return }
    let [dx, dy] = this.moveDir()
    if (this.frozen > 0) dx = dy = 0 // congelado (Glaciar Vivo)
    p.moving = !this.paused && !!(dx || dy)
    let nx = s.px, ny = s.py
    if (p.moving) {
      let d = Math.atan2(dy, dx) - p.a
      d = Math.atan2(Math.sin(d), Math.cos(d))
      p.a += d * Math.min(1, dt * 12)
      p.walk += dt * 12
    }
    // fase 3 del Glaciar Vivo: el suelo resbala (a pie no hay clavos que valgan)
    const speed = 210 * fx.stride(this.s) * this.speedMul * this.staminaMul(dt, p.moving) // con Shift esprintas para esquivar
    const [mx, my] = iceMove(p, this.paused ? 0 : dx, this.paused ? 0 : dy, speed, dt, F.kind === GLACIER && F.phase === 2)
    nx += mx
    ny += my

    // agujero negro: te arrastra hacia el jefe
    if (F.pull > 0 && !this.paused) {
      const [bx, by] = this.toWorld(F.x, F.y)
      const ddx = wrapD(bx - nx, WORLD_W), ddy = wrapD(by - ny, WORLD_H), dd = Math.hypot(ddx, ddy) || 1
      nx += (ddx / dd) * 150 * dt
      ny += (ddy / dd) * 150 * dt
    }
    ;[nx, ny] = pushOut(nx, ny, BODY_R + 2)
    let [lx, ly] = this.toLocal(nx, ny)
    const ld = Math.hypot(lx, ly), m = F.R - BODY_R - 6
    if (ld > m) { lx *= m / ld; ly *= m / ld; [nx, ny] = this.toWorld(lx, ly) }
    s.px = mod(nx, WORLD_W)
    s.py = mod(ny, WORLD_H)
    s.sector = zoneAt(s.px, s.py)
  }

  // Admin: deja la luna entera limpia y empieza el jefe final ya
  adminFinal() {
    const s = this.s
    this.trans = null
    if (s.scene === 'cave') this.exitCave()
    if (s.scene === 'base') this.exitBase()
    this.final = null
    this.adminCompleteMoon()
    this.startFinal()
  }

  // ---------- administrador (pruebas) ----------
  adminSpawn(type) {
    const sp = this.space()
    const a = Math.random() * Math.PI * 2
    for (let k = 0; k < 20; k++) {
      const [x, y] = sp.fix(sp.px + Math.cos(a + k) * 260, sp.py + Math.sin(a + k) * 260)
      if (this.s.scene === 'moon' || caveWalk(this.cave, x, y, 20)) return this.enemies.push(makeEnemy(type, x, y, this.s.moon, this.party()))
    }
  }

  adminKillAll() {
    for (const e of this.enemies) if (e.hp > 0.001) { e.hp = 0; this.killEnemy(e) }
    this.enemies = []
    if (this.boss) this.killBoss()
    if (this.final?.state === 'fight') { this.final.hp = 0; this.finalDies() }
  }

  // Deja la mini-zona donde estás limpia al 100 %
  adminCleanHere() {
    if (this.s.scene !== 'moon') return
    const i = zoneAt(this.s.px, this.s.py)
    const z = this.zone(i)
    z.dust.fill(0)
    z.dirty = true
    this.zoneClean[i] = 1
  }

  adminCompleteMoon() {
    this.s.done = Array.from({ length: ZONES }, (_, i) => i)
    this.zoneClean = new Array(ZONES).fill(1)
    for (const [, z] of this.zones) { z.dust.fill(0); z.dirty = true }
  }

  // kind: 'base' | 'mouth' | 'cave' | 'boss'; i = número de cueva
  adminTeleport(kind, i = 0) {
    const s = this.s
    if (s.scene === 'cave' && kind !== 'boss' && kind !== 'cave') this.exitCave()
    if (s.scene === 'base') this.exitBase()
    if (kind === 'base') { s.px = SPAWN.x; s.py = SPAWN.y }
    else if (kind === 'mouth') {
      const [x, y] = this.caveXY(CAVES[i])
      s.px = x; s.py = y + MOUTH_R * 1.6
      if (!s.caves.includes(i)) s.caves.push(i)
    } else {
      if (s.scene !== 'cave' || s.cave !== i) this.enterCave(i)
      if (kind === 'boss') { const A = this.cave.arena; s.cx = A.x; s.cy = A.y + A.r - 130 }
    }
    s.sector = zoneAt(s.px, s.py)
    this.tip = this.brush = this.auraP = null
  }

  // ---------- eventos ----------
  updateEvents(dt) {
    for (const id in this.buffs) {
      this.buffs[id] -= dt
      if (this.buffs[id] <= 0) {
        delete this.buffs[id]
        this.notices.push(`Se acabó: ${kindById(id).name}`)
      }
    }
    if (this.event) {
      const e = this.event
      e.ttl -= dt
      const wx = zoneX(e.zone) + e.x, wy = zoneY(e.zone) + e.y
      const near = (q) => q && Math.hypot(wrapD(q.x - wx, WORLD_W), wrapD(q.y - wy, WORLD_H)) < 34
      if (e.ttl <= 0) {
        this.event = null
        this.notices.push('El regalo ha desaparecido…')
      } else if (near({ x: this.s.px, y: this.s.py }) || near(this.tip)) this.claimEvent()
      return
    }
    if (this.s.scene !== 'moon') return // los regalos solo salen en la superficie
    this.eventTimer -= dt
    if (this.eventTimer <= 0) this.spawnEvent()
  }

  spawnEvent() {
    const here = zoneAt(this.s.px, this.s.py)
    const near = Array.from({ length: ZONES }, (_, i) => i).filter((i) => zoneDist(i, here) <= 2)
    const zone = near[Math.floor(Math.random() * near.length)]
    let x, y
    do {
      x = ZW * (0.1 + Math.random() * 0.8)
      y = ZH * (0.1 + Math.random() * 0.8)
    } while ((zone === START_ZONE && Math.hypot(x - ZW / 2, y - ZH / 2) < BASE.r * 3) || localHit(zone, x, y, 50))
    this.event = { zone, x, y, kind: pickKind().id, ttl: EVENT_TTL }
    this.eventTimer = (EVENT_GAP[0] + Math.random() * (EVENT_GAP[1] - EVENT_GAP[0])) / fx.lucky(this.s)
    this.notices.push('¡Ha aparecido un regalo cerca! Míralo en el mapa')
  }

  claimEvent() {
    const e = this.event
    const k = kindById(e.kind)
    this.event = null
    if (k.id === 'chest') {
      const coins = Math.max(50, this.lootKg() * this.price() * 1.5 * fx.loot(this.s))
      this.s.coins += coins
      this.floats.push({ x: zoneX(e.zone) + e.x, y: zoneY(e.zone) + e.y - 30, t: 0, text: `+${Math.floor(coins)}` })
      this.notices.push(`${k.name}: +${Math.floor(coins)} monedas`)
    } else {
      this.buffs[k.id] = (this.buffs[k.id] || 0) + k.dur
      this.notices.push(`¡${k.name}! ${k.desc} durante ${k.dur} s`)
    }
  }

  // ---------- robots ----------
  // Cada robot trabaja en la mini-zona sin terminar más cercana a ti que no tenga ya otro robot
  assignZones() {
    const s = this.s
    const here = zoneAt(s.px, s.py)
    if (this.final) { for (const b of s.bays) b.zone = null; return } // en plena pelea con el jefe final tampoco salen
    const free = Array.from
({ length: ZONES }, (_, i) => i)
      .filter((i) => !this.isDone(i))
      .sort((a, b) => zoneDist(a, here) - zoneDist(b, here))
    s.bays.forEach((b, i) => {
      if (b.model < 0) return
      if (b.zone != null && !this.isDone(b.zone)) return
      const taken = new Set(s.bays.filter((o, j) => j !== i && o.model >= 0).map((o) => o.zone))
      // luna entera limpia: no les queda nada que barrer y se quedan guardados (antes te seguían por todas partes)
      b.zone = free.find((z) => !taken.has(z)) ?? free[0] ?? null
    })
  }

  // Se simulan de verdad los robots cuya mini-zona está cargada; los demás, en segundo plano
  syncRobots() {
    const bays = this.s.bays
    this.robots = this.robots.filter((rb) => bays[rb.bay]?.model >= 0 && bays[rb.bay].zone === rb.zone && this.zones.has(rb.zone))
    bays.forEach((b, i) => {
      if (b.model < 0 || b.zone == null || !this.zones.has(b.zone) || this.robots.some((rb) => rb.bay === i)) return
      this.robots.push({ bay: i, zone: b.zone, x: Math.random() * ZW, y: Math.random() * ZH, a: Math.random() * 6.28, da: 0, turn: 0, tx: null, ty: null, retarget: 0, k: 1 })
    })
  }

  dustAround(dust, x, y, r) {
    let sum = 0, n = 0
    for (const [ox, oy] of PROBE) {
      const cx = Math.floor((x + ox * r) / CELL), cy = Math.floor((y + oy * r) / CELL)
      if (cx < 0 || cy < 0 || cx >= COLS || cy >= ROWS) continue
      sum += dust[cy * COLS + cx]
      n++
    }
    return n ? sum / n : 0
  }

  // Elige hacia dónde ir: un sitio con polvo, cerca y delante, lejos de los objetivos de los otros robots
  pickTarget(rb, m, dust) {
    let best = null, bestScore = 0.015
    for (let k = 0; k < 60; k++) {
      const near = k < 30
      const x = near ? rb.x + Math.cos(rb.a) * m.r * 3 + (Math.random() - 0.5) * m.r * 8 : Math.random() * ZW
      const y = near ? rb.y + Math.sin(rb.a) * m.r * 3 + (Math.random() - 0.5) * m.r * 8 : Math.random() * ZH
      if (x < 0 || y < 0 || x > ZW || y > ZH) continue
      if (localHit(rb.zone, x, y, m.r * 0.9)) continue
      let score = this.dustAround(dust, x, y, m.r * 0.4) / (1 + Math.hypot(x - rb.x, y - rb.y) / (m.r * 10))
      score *= 0.55 + 0.45 * Math.cos(Math.atan2(y - rb.y, x - rb.x) - rb.a)
      for (const o of this.robots) if (o !== rb && o.zone === rb.zone && o.tx !== null && Math.hypot(o.tx - x, o.ty - y) < m.r * 2.5) score *= 0.3
      if (rb.zone === START_ZONE && Math.hypot(x - ZW / 2, y - ZH / 2) < BASE.r * 2.6) score *= 0.1
      if (score > bestScore) { bestScore = score; best = [x, y] }
    }
    if (best) [rb.tx, rb.ty] = best
    rb.retarget = 4 + Math.random() * 2
    if (!best) { rb.tx = rb.ty = null; rb.retarget = 0.6 } // nada a la vista: vuelve a mirar en un rato
  }

  updateRobots(dt) {
    const s = this.s
    const turbo = (this.buffs.turbo ? 2 : 1) * (hasSkill(s, 'robots') ? 1.2 : 1)
    for (const rb of this.robots) {
      const b = s.bays[rb.bay]
      const m = this.bot(b)
      if (b.load >= m.tank) continue // lleno: espera a volver a la base
      if (rb.stun > 0) { rb.stun -= dt; continue } // un escarabajo bomba lo ha parado
      const z = this.zones.get(rb.zone)
      rb.retarget -= dt
      const arrived = rb.tx !== null && Math.hypot(rb.tx - rb.x, rb.ty - rb.y) < m.r * 0.3
      // sin objetivo: no se busca otro en cada fotograma (con la zona casi limpia eran 60 pruebas por robot y fotograma)
      if ((rb.tx === null ? rb.retarget <= 0 : arrived || rb.retarget <= 0 || this.dustAround(z.dust, rb.tx, rb.ty, m.r * 0.4) < 0.02)) this.pickTarget(rb, m, z.dust)
      if (rb.avoid > 0) { rb.avoid -= dt; rb.k = 1 } // bordeando una roca: sigue de lado un momento
      else if (rb.tx !== null) {
        let d = Math.atan2(rb.ty - rb.y, rb.tx - rb.x) - rb.a
        d = Math.atan2(Math.sin(d), Math.cos(d))
        const maxTurn = 3.2 * turbo * dt
        rb.a += Math.max(-maxTurn, Math.min(maxTurn, d))
        rb.k = Math.max(0.5, Math.cos(d))
      } else {
        rb.k = 1
        rb.turn -= dt
        if (rb.turn <= 0) { rb.da = (Math.random() - 0.5) * 2; rb.turn = 0.5 + Math.random() * 2 }
        rb.a += rb.da * dt
      }
      rb.x += Math.cos(rb.a) * m.v * turbo * rb.k * dt
      rb.y += Math.sin(rb.a) * m.v * turbo * rb.k * dt
      {
        const ox = zoneX(rb.zone), oy = zoneY(rb.zone)
        const [nx, ny, hit] = pushOut(ox + rb.x, oy + rb.y, m.r * 0.7)
        if (hit) {
          rb.x = nx - ox
          rb.y = ny - oy
          // la bordea: va por la tangente de la roca (siempre hacia el mismo lado) un momento, sin girar
          // hacia el objetivo (antes giraba un poco y el objetivo lo volvía a meter contra la roca)
          const side = (rb.side ||= rb.bay % 2 ? 1 : -1)
          rb.a = Math.atan2(ny - hit.wy, nx - hit.wx) + side * Math.PI / 2
          rb.avoid = 0.4
          rb.retarget = Math.min(rb.retarget, 1.5)
        }
      }
      // ¿atascado? (entre rocas, o contra el borde): cada 1,5 s mira si ha avanzado; si no, cambia de rumbo y de objetivo
      rb.chk = (rb.chk ?? 1.5) - dt
      if (rb.chk <= 0) {
        if (rb.cx != null && Math.hypot(rb.x - rb.cx, rb.y - rb.cy) < m.r * 0.8) {
          rb.a += Math.PI * (0.6 + Math.random() * 0.8)
          rb.side = -(rb.side || 1)
          rb.tx = rb.ty = null
          rb.retarget = 0.5
          rb.avoid = 0.8
        }
        rb.cx = rb.x; rb.cy = rb.y; rb.chk = 1.5
      }
      const pad = m.r * 0.6
      if (rb.x < pad || rb.x > ZW - pad) { rb.a = Math.PI - rb.a; rb.x = Math.max(pad, Math.min(ZW - pad, rb.x)) }
      if (rb.y < pad || rb.y > ZH - pad) { rb.a = -rb.a; rb.y = Math.max(pad, Math.min(ZH - pad, rb.y)) }
      const got = this.sweepDust(z.dust, rb.x, rb.y, m.r, Math.min(1, m.pow * turbo), m.tank - b.load)
      if (got > 0) { this.dirtyRect(z, rb.x, rb.y, m.r); z.cleanDirty = true; this.markDust(rb.zone, rb.x, rb.y, m.r) }
      b.load += got
      s.total += got
    }
  }

  // Robots en mini-zonas que no están cargadas: limpian a un ritmo según su tamaño y velocidad
  workAway(dt) {
    const s = this.s
    const turbo = (this.buffs.turbo ? 2 : 1) * (hasSkill(s, 'robots') ? 1.2 : 1)
    const area = ZW * ZH
    s.bays.forEach((b) => {
      if (b.model < 0 || b.zone == null || this.zones.has(b.zone)) return
      const m = this.bot(b)
      if (b.load >= m.tank) return
      const c = this.zoneClean[b.zone] || 0
      if (c >= DONE_AT) return
      let dc = ((2 * m.r * m.v * turbo * 0.6 * Math.min(1, m.pow * 3)) / area) * dt
      let kg = dc * area * 0.001 // 1 px² de polvo = 0,001 kg
      const room = m.tank - b.load
      if (kg > room) { dc *= room / kg; kg = room }
      this.zoneClean[b.zone] = c + dc >= DONE_AT ? 1 : c + dc // al 95 % se limpia sola al 100 %
      b.load += kg
      s.total += kg
    })
  }

  // Vacía el depósito de la bahía i y cobra
  sellBay(i, wx, wy) {
    const b = this.s.bays[i]
    if (b.load <= 0) return
    const coins = b.load * this.price()
    this.s.coins += coins
    b.load = 0
    b.wait = null
    if (wx !== undefined) this.floats.push({ x: wx, y: wy - 30, t: 0, text: `+${Math.floor(coins)}` })
  }

  // Robots llenos: tardan unos segundos en ir a la base, se vacían solos y vuelven
  returnFull(dt) {
    this.s.bays.forEach((b, i) => {
      if (b.model < 0 || b.load < this.bot(b).tank) return
      b.wait = (b.wait ?? RETURN_T) - dt * (this.s.emberHeart ? 2 : 1) // Brasa Eterna: vuelven el doble de rápido
      if (b.wait <= 0) {
        const rb = this.robots.find((r) => r.bay === i)
        if (rb) this.sellBay(i, zoneX(rb.zone) + rb.x, zoneY(rb.zone) + rb.y)
        else this.sellBay(i)
      }
    })
  }

  // Clic en pantalla: si es sobre un robot con carga, lo cobras ya (devuelve true)
  clickRobot(sx, sy) {
    const wx = this.s.px + sx - this.W / 2, wy = this.s.py + sy - this.H / 2
    for (const rb of this.robots) {
      const m = this.bot(this.s.bays[rb.bay])
      const rx = zoneX(rb.zone) + rb.x, ry = zoneY(rb.zone) + rb.y
      if (Math.hypot(wrapD(wx - rx, WORLD_W), wrapD(wy - ry, WORLD_H)) < m.r * 1.3 + 10 && this.s.bays[rb.bay].load > 0) {
        this.sellBay(rb.bay, rx, ry)
        return true
      }
    }
    return false
  }

  update(dt) {
    const s = this.s
    this.tickMoonTrans(dt)
    if (!this.moonTrans) s.moonTime = (s.moonTime ?? 0) + dt // cronómetro: lo que llevas en esta luna (sin contar el viaje)
    // cámara lenta (cambios de fase del jefe final)
    if (this.slow > 0) { this.slow -= dt; dt *= 0.3 }
    // el jefe final solo existe en la superficie (p. ej. si el admin te lleva a otro sitio)
    if (this.final && s.scene !== 'moon') { this.final = null; this.clearFight() }
    this.stat('time', dt) // tiempo jugado (estadísticas)
    for (const b of this.blasts) b.t += dt * 2.5
    this.blasts = this.blasts.filter((b) => b.t < 1)
    this.updateBossDeath(dt)
    this.walk(dt)
    for (const m of this.mates) updateMate(this, m, dt)
    tickTeam(this, (g, coins) => this.notices.push(t('team.reached', { g: fmt(g), c: fmt(coins) }))) // contador del equipo (cooperativo)
    this.tickRoulette(dt)
    this.tickCold(dt)
    volcTick(this, dt) // Luna Volcánica: calor, lava, bombas, ceniza y volcanes

    if (!this.pl.moving || this.trans) this.staminaMul(dt, false) // quieto (o entrando/saliendo): recuperas estamina
    this.updateShards(dt)
    tickJuice(this, dt) // monedas que vuelan, combos, carteles, destellos…
    this.updateLost(dt)
    this.lavaChk = (this.lavaChk ?? 0) - dt
    if (this.lavaChk <= 0 && s.scene === 'moon') { this.lavaChk = 1; this.fixLavaRock() } // la arena de la piedra, siempre libre (partidas de antes incluidas)
    this.updateRockFall(dt)
    this.checkFinalWipe()
    if (this.final) this.prompt = null // en plena pelea no se entra en ningún sitio
    else if (s.scene === 'moon') { this.checkCaves(); if (!this.prompt) this.checkLava(); if (!this.prompt) this.checkSites(); if (!this.prompt) this.checkLost() }
    else if (s.scene === 'base') { if (this.cut) this.prompt = null; else this.checkLocks() }
    // la tripulación trabaja si hay alguien en la base (tú o un invitado online, que la ve igual que tú)
    if (s.scene === 'base' || this.mates.some((m) => m.loc === 'base')) updateCrew(this.crew, dt, new Set(Object.keys(this.questMarks())), s.ix, s.iy)
    this.updateQuests(dt)
    if (this.ePressed) {
      this.ePressed = false
      if (!this.paused && this.prompt?.ok) {
        if (this.prompt.talk) { this.talkTo = this.prompt.talk; sfx('talk') }
        else if (this.prompt.diary) this.openDiary = true
        else if (this.prompt.wheel) this.openWheel = true
        else if (this.prompt.machine != null) this.openMachine = this.prompt.machine
        else if (this.prompt.unlock) this.buyRoom(this.prompt.unlock)
        else if (this.prompt.site) this.enterSite()
        else if (this.prompt.teleport) this.startTrans('site', () => this.enterBase())
        else if (this.prompt.note != null) { this.readNote = this.prompt.note; if (!s.notes.includes(this.prompt.note)) s.notes.push(this.prompt.note) }
        else if (this.prompt.power) this.powerStation()
        else if (this.prompt.lost) this.followLost()
        else if (this.prompt.lava) this.startFinal()
        else if (this.prompt.search != null) this.search = { i: this.prompt.search, t: 0, dur: 1.2 }
        else if (s.scene === 'moon') { const i = this.prompt.cave; this.startTrans('site', () => this.enterCave(i)) }
        else if (this.prompt.chest != null) this.openChest(this.prompt.chest)
        else if (s.scene === 'cave') this.extract(() => this.exitCave())
        this.prompt = null
        this.onPoke?.() // la interfaz abre ya lo que toque (sin esperar a su repaso de cada 100 ms)
      }
    }
    this.manageTimer -= dt
    if (this.manageTimer <= 0) { this.manageTimer = 1; this.manageZones() }
    this.zoneTimer -= dt
    if (this.zoneTimer <= 0) { this.zoneTimer = 0.5; this.assignZones() }
    // tras limpiar la luna el terremoto deja los robots apagados hasta que ganes al jefe final
    if (s.finalLock) this.robots = []
    else {
      this.syncRobots()
      this.updateRobots(dt)
      this.workAway(dt)
    }
    this.returnFull(dt)
    this.sell(dt)
    this.updateStructures(dt)
    // en pausa todo espera, salvo online con invitados: para ellos el juego sigue (ver updateCombat)
    const live = !this.paused || this.net?.guests.size > 0
    if ((s.scene === 'moon' || s.scene === 'cave') && live) this.updateCombat(dt)
    if (s.scene === 'cave' && this.cave && live) this.caveMateChecks()
    this.updateMatesHp(dt)
    this.updateEvents(dt)
    const every = stats.autoEvery(s.lv.auto)
    if (every > 0) {
      this.autoTimer += dt
      if (this.autoTimer >= every) { this.autoTimer = 0; s.bays.forEach((_, i) => this.sellBay(i)) }
    }
    // % limpio de las mini-zonas cargadas; al 95 % se terminan de limpiar solas
    this.cleanTimer -= dt
    if (this.cleanTimer <= 0) {
      this.cleanTimer = 0.3
      for (const [i, z] of this.zones) {
        if (!z.cleanDirty) continue
        z.cleanDirty = false
        let c = average(z.dust)
        if (c >= DONE_AT && c < 1) {
          z.dust.fill(0)
          z.dirty = true
          this.dustClears?.add(i)
          c = 1
          const mine = i === zoneAt(s.px, s.py) // si es el tuyo, sale encima de ti
          if (mine && s.scene === 'moon' && !this.final) { flash(this, 0.25, '253,224,71'); banner(this, '¡SECTOR LIMPIO!', '#fde047', 46); bitBurst(this, 'moon', s.px, s.py, '#fde047', 36, 480) } // el tuyo: cartel grande y estallido dorado
          else this.floats.push({ x: zoneX(i) + ZW / 2, y: zoneY(i) + ZH / 2, t: 0, life: 2, text: '¡SECTOR LIMPIO!' })
        }
        this.zoneClean[i] = c
      }
    }
    this.clean = this.zoneClean[zoneAt(s.px, s.py)]
    this.shake = Math.max(0, this.shake - dt * 3)
    for (const p of this.particles) p.t += dt / p.d
    tickSweepFx(this, dt) // (cuenta las que llegan a la mochila antes de quitarlas)
    this.particles = this.particles.filter((p) => p.t < 1)
    for (const f of this.floats) { f.t += dt; if (f.bump) f.bump = Math.max(0, f.bump - dt * 6) }
    this.floats = this.floats.filter((f) => f.t < (f.life ?? 1.4))
    this.net?.tickCaves(dt) // online: las cuevas en las que hay invitados sin ti
    this.net?.tick(dt) // online: manda el estado a los invitados
  }

  // ---------- dibujo ----------
  // Posición en pantalla de un punto del mundo (el barrendero siempre está en el centro)
  // Lo mismo dentro de la base (la cámara no baja más allá del borde de abajo, ver drawInteriorScene)
  baseScreen(x, y) {
    const camY = Math.min(this.s.iy, Math.max(this.H / 2, IH - this.H / 2))
    return [this.W / 2 + x - this.s.ix, this.H / 2 + y - camY]
  }

  toScreen(x, y) {
    return [this.W / 2 + wrapD(x - this.s.px, WORLD_W), this.H / 2 + wrapD(y - this.s.py, WORLD_H)]
  }

  onScreen(sx, sy, m = 200) {
    return sx > -m && sy > -m && sx < this.W + m && sy < this.H + m
  }

  drawTile(g, t, P) {
    const z = this.zone(t.i)
    if (!z.floor) {
      z.floor = document.createElement('canvas')
      z.floor.width = ZW
      z.floor.height = ZH
      renderRock(z.floor.getContext('2d'), ZW, ZH, P, t.i * 977 + this.s.moon * 31 + 1)
      CAVES.forEach((c, i) => { if (c.zone === t.i && caveOpen(this.s, i)) drawCaveMouth(z.floor.getContext('2d'), c.fx * ZW, c.fy * ZH, P) })
    }
    if (!z.small) {
      z.small = document.createElement('canvas')
      z.small.width = COLS
      z.small.height = ROWS
      z.img = z.small.getContext('2d').createImageData(COLS, ROWS)
      z.dirty = true
    }
    if (z.dirty || z.dr) {
      const d = z.img.data, dust = z.dust
      const [cr, cg, cb] = P.dust
      z.sctx ??= z.small.getContext('2d')
      if (z.dirty || z.dustRgb !== P.dust) { // entera (zona nueva, limpiada de golpe, copia del anfitrión…)
        for (let i = 0, k = 0; i < dust.length; i++, k += 4) {
          d[k] = cr; d[k + 1] = cg; d[k + 2] = cb
          d[k + 3] = Math.min(1, dust[i]) * 255
        }
        z.sctx.putImageData(z.img, 0, 0)
        z.dustRgb = P.dust
      } else { // solo el trozo que han barrido (el color ya está puesto: basta con la transparencia)
        const [c0, r0, c1, r1] = z.dr
        for (let cy = r0; cy <= r1; cy++)
          for (let i = cy * COLS + c0, k = i * 4 + 3, e = cy * COLS + c1; i <= e; i++, k += 4) d[k] = Math.min(1, dust[i]) * 255
        z.sctx.putImageData(z.img, 0, 0, c0, r0, c1 - c0 + 1, r1 - r0 + 1)
      }
      z.dirty = false
      z.dr = null
    }
    g.drawImage(z.floor, t.sx, t.sy)
    g.imageSmoothingEnabled = true
    g.drawImage(z.small, t.sx, t.sy, ZW, ZH)
    // borde de la mini-zona, muy suave
    g.strokeStyle = 'rgba(15,23,42,0.12)'
    g.lineWidth = 2
    g.setLineDash([10, 14])
    g.strokeRect(t.sx, t.sy, ZW, ZH)
    g.setLineDash([])
  }

  // Etiqueta con lo que llevas en el bidón y aviso si está lleno
  drawCanister(g) {
    const s = this.s
    const cap = Math.floor(this.capacity())
    const full = s.bucket >= cap
    const x = this.W / 2 + Math.sin(performance.now() / 22) * 3 * this.shake * (settings().shake ? 1 : 0)
    const y = this.H / 2 + BODY_R + 26
    drawSweepCombo(g, this, this.W / 2, this.H / 2, y)
    // botecito al tragar polvo
    const sc = canisterScale(this)
    g.save(); g.translate(x, y + 10); g.scale(sc, sc); g.translate(-x, -y - 10)
    drawBidon(g, x, y, s.bucket, cap, this.sweepFx?.gulp || 0, performance.now() / 1000)
    g.restore()
    if (full) {
      const a = 0.65 + 0.35 * Math.sin(performance.now() / 150)
      g.font = '700 13px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
      const msg = 'BIDÓN LLENO · VUELVE A LA BASE'
      const mw = g.measureText(msg).width + 18
      plate(g, x, this.H / 2 - BODY_R - 46, mw, 22, `rgba(220,38,38,${a})`, '#fecaca')
      g.fillStyle = '#fff'
      g.fillText(msg, x, this.H / 2 - BODY_R - 31)
    }
  }

  // Flecha alrededor del barrendero que apunta a la base (si no se ve)
  drawCompass(g) {
    const dx = wrapD(BASE.x - this.s.px, WORLD_W), dy = wrapD(BASE.y - this.s.py, WORLD_H)
    if (Math.abs(dx) < this.W / 2 - 60 && Math.abs(dy) < this.H / 2 - 60) return
    const a = Math.atan2(dy, dx)
    const R = 120
    const x = this.W / 2 + Math.cos(a) * R, y = this.H / 2 + Math.sin(a) * R
    g.save()
    g.translate(x, y)
    g.rotate(a)
    g.fillStyle = 'rgba(14,165,233,0.95)'
    g.strokeStyle = '#0f172a'; g.lineWidth = 2
    g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -10); g.lineTo(-3, 0); g.lineTo(-8, 10); g.closePath(); g.fill(); g.stroke()
    g.restore()
    const m = Math.round(Math.hypot(dx, dy) / 20)
    g.font = '700 12px "Chakra Petch", system-ui'
    g.textAlign = 'center'
    const label = `BASE · ${m} M`
    const tx = this.W / 2 + Math.cos(a) * (R + 34), ty = this.H / 2 + Math.sin(a) * (R + 28)
    const w = g.measureText(label).width + 14
    plate(g, tx, ty - 10, w, 20, 'rgba(15,23,42,0.9)', '#0ea5e9')
    g.fillStyle = '#7dd3fc'
    g.fillText(label, tx, ty + 4)
  }

  // Flecha morada hacia la cueva sin descubrir más cercana (si está a menos de ~1 mini-zona)
  drawCaveRadar(g) {
    let best = null, bd = 1400
    CAVES.forEach((c, i) => {
      if (this.s.caves.includes(i) || !caveOpen(this.s, i)) return
      const [x, y] = this.caveXY(c)
      const d = this.dist(x, y)
      if (d < bd) { bd = d; best = [x, y] }
    })
    if (!best) return
    const dx = wrapD(best[0] - this.s.px, WORLD_W), dy = wrapD(best[1] - this.s.py, WORLD_H)
    const a = Math.atan2(dy, dx), R = 150
    g.save()
    g.translate(this.W / 2 + Math.cos(a) * R, this.H / 2 + Math.sin(a) * R)
    g.rotate(a)
    g.globalAlpha = 0.6 + 0.4 * Math.sin(performance.now() / 200)
    g.fillStyle = '#a78bfa'
    g.strokeStyle = '#1e1b4b'; g.lineWidth = 2
    g.beginPath(); g.moveTo(12, 0); g.lineTo(-7, -9); g.lineTo(-3, 0); g.lineTo(-7, 9); g.closePath(); g.fill(); g.stroke()
    g.restore()
    g.font = '600 12px Fredoka, system-ui'
    g.textAlign = 'center'
    g.fillStyle = '#c4b5fd'
    g.fillText(`eco de cueva bajo el polvo · ${Math.round(bd / 20)} m`, this.W / 2 + Math.cos(a) * (R + 30), this.H / 2 + Math.sin(a) * (R + 26))
  }

  // Aviso encima del barrendero ("Pulsa E…")
  drawPrompt(g) {
    if (!this.prompt) return
    const t = performance.now() / 1000
    g.font = '700 15px "Chakra Petch", system-ui'
    g.textAlign = 'center'
    // con el dedo no hay tecla E: se usa el botón USAR (que se ilumina)
    let text = this.prompt.text
    if (this.touch) text = text.replace(/^Pulsa E( para|:)s*/i, '').replace(/^./, (c) => c.toUpperCase())
    text = text.toUpperCase()
    const w = g.measureText(text).width + 34
    const x = this.W / 2, y = this.H / 2 - 108 - Math.sin(t * 4) * 3
    plate(g, x, y, w, 32, this.prompt.ok ? 'rgba(76,29,149,0.96)' : 'rgba(15,23,42,0.94)', this.prompt.ok ? '#c4b5fd' : '#64748b')
    // franja de acento a la izquierda
    g.fillStyle = this.prompt.ok ? '#a78bfa' : '#f97316'
    g.fillRect(x - w / 2, y + 6, 4, 20)
    g.fillStyle = '#fff'
    g.fillText(text, x, y + 21)
  }

  // Dentro de la cueva: todo oscuro menos una esfera de luz alrededor de tu nave.
  // En la arena del jefe hay más luz para poder pelear.
  drawCaveScene(g, t) {
    const s = this.s
    const cv = this.cave
    const P = moon(s.moon)
    const ox = this.W / 2 - s.cx, oy = this.H / 2 - s.cy
    g.fillStyle = '#000'
    g.fillRect(0, 0, this.W, this.H)
    // trozos de la cueva que se ven (se dibujan la primera vez y se guardan)
    const need = new Set()
    for (let ty = Math.floor((s.cy - this.H / 2) / TILE); ty <= Math.floor((s.cy + this.H / 2) / TILE); ty++)
      for (let tx = Math.floor((s.cx - this.W / 2) / TILE); tx <= Math.floor((s.cx + this.W / 2) / TILE); tx++) {
        const key = tx + ',' + ty
        need.add(key)
        if (!this.caveTiles.has(key)) this.caveTiles.set(key, cv.kind ? renderStationTile(cv, TILE, tx, ty) : renderCaveTile(cv, P, tx, ty))
        g.drawImage(this.caveTiles.get(key), tx * TILE + ox, ty * TILE + oy)
      }
    if (this.caveTiles.size > 16) for (const k of [...this.caveTiles.keys()]) if (!need.has(k)) this.caveTiles.delete(k)
    g.save()
    g.translate(ox, oy)
    if (cv.kind) drawStationLive(g, cv, t, s.notes, s.stationOn, s.caveLoot, this.search)
    cv.chests.forEach((c, k) => {
      const key = `${s.cave}-${k}`, open = s.caveLoot.includes(key)
      if (open && this.chestSeen.get(key) === false) this.chestAnim.set(key, t) // se acaba de abrir (tú o un compañero)
      this.chestSeen.set(key, open)
      const t0 = this.chestAnim.get(key)
      drawChest(g, c.x, c.y, t, open, open && t0 != null ? Math.min(1, (t - t0) / CHEST_OPEN) : null, !open && this.chestNear === k)
    })
    for (const m of this.marks) {
      const k = 1 - m.t / m.total
      g.strokeStyle = m.color; g.lineWidth = 3
      g.beginPath(); g.arc(m.x, m.y, m.r, 0, Math.PI * 2); g.stroke()
      g.fillStyle = `rgba(239,68,68,${0.15 + k * 0.35})`
      g.beginPath(); g.arc(m.x, m.y, m.r * k, 0, Math.PI * 2); g.fill()
    }
    for (const e of this.enemies) drawEnemy(g, e, e.x, e.y, t)
    if (this.boss) drawBoss(g, this.boss, this.boss.x, this.boss.y, t, (x, y) => [x, y])
    const dying = this.bossDeath
    if (dying && dying.t < BOSS_DEATH) {
      const b = dying.b, k = dying.t / BOSS_DEATH
      const j = 2 + k * 9 // tiembla cada vez más
      const jx = (Math.random() - 0.5) * j, jy = (Math.random() - 0.5) * j
      b.hit = Math.floor(dying.t * (8 + k * 16)) % 2 ? 0.15 : 0 // parpadea en blanco
      b.dash = null
      b.shield = 0
      g.save()
      g.translate(b.x, b.y); g.scale(1 + k * 0.3, 1 + k * 0.3); g.translate(-b.x, -b.y)
      drawBoss(g, b, b.x + jx, b.y + jy, t, (x, y) => [x + jx, y + jy])
      g.restore()
      // brillo que crece hasta el estallido
      const R = BOSSES[b.i].r * (1.2 + k)
      const fl = g.createRadialGradient(b.x, b.y, 0, b.x, b.y, R)
      fl.addColorStop(0, `rgba(255,247,237,${k * 0.9})`)
      fl.addColorStop(1, 'rgba(255,247,237,0)')
      g.fillStyle = fl; g.beginPath(); g.arc(b.x, b.y, R, 0, Math.PI * 2); g.fill()
    }
    const drop = !this.bossDeath && this.partDrop() // la pieza aparece al terminar de explotar
    if (drop) {
      // haz de luz sobre la pieza
      const beam = g.createRadialGradient(drop.x, drop.y, 4, drop.x, drop.y, 90)
      beam.addColorStop(0, 'rgba(196,181,253,0.55)'); beam.addColorStop(1, 'rgba(196,181,253,0)')
      g.fillStyle = beam; g.beginPath(); g.arc(drop.x, drop.y, 90, 0, Math.PI * 2); g.fill()
      g.save(); g.translate(drop.x, drop.y - 6 - Math.sin(t * 3) * 6); g.scale(1.6, 1.6); drawPart(g, drop.id, 0, 0, t); g.restore()
    }
    // los demás jugadores que están en esta misma cueva (online)
    const here = this.loc()
    for (const m of this.mates) if (m.loc === here) this.drawMateInside(g, m, m.vx ?? m.x, m.vy ?? m.y, t, true)
    g.restore()
    this.drawHero(g, t, false, true) // a pie, solo con el arma
    for (const b of this.blasts) if (b.cave) drawBlast(g, this.W / 2 + b.x - s.cx, this.H / 2 + b.y - s.cy, b.r, b.t, b.color)
    // oscuridad con un agujero de luz
    const A = cv.arena
    const inArena = Math.hypot(s.cx - A.x, s.cy - A.y) < A.r
    if (!this.dark || this.dark.width !== this.W || this.dark.height !== this.H) {
      this.dark = document.createElement('canvas')
      this.dark.width = this.W
      this.dark.height = this.H
    }
    const d = this.dark.getContext('2d')
    // la luz no cambia de golpe: se abre al entrar, crece en la arena y mengua al salir de ella
    const want = (this.vehicle().light || 120) * (inArena ? 1.7 : 1) * (this.s.emberHeart ? 1.4 : 1) // Brasa Eterna: +40 % de luz
    const ldt = Math.min(0.1, Math.max(0, t - (this.lightT ?? t)))
    this.lightT = t
    if (this.lightL == null) this.lightL = want
    this.lightL += (want - this.lightL) * Math.min(1, ldt * 3.5)
    const L = Math.max(1, this.lightL) * (1 + Math.sin(t * 7) * 0.015)
    d.globalCompositeOperation = 'source-over'
    d.clearRect(0, 0, this.W, this.H)
    // muy oscuro, pero no negro del todo (la estación con la luz devuelta, casi nada)
    d.fillStyle = cv.kind && s.stationOn ? 'rgba(4,5,12,0.1)' : inArena ? 'rgba(4,5,12,0.7)' : 'rgba(4,5,12,0.86)'
    d.fillRect(0, 0, this.W, this.H)
    d.globalCompositeOperation = 'destination-out'
    const hole = d.createRadialGradient(this.W / 2, this.H / 2, L * 0.25, this.W / 2, this.H / 2, L)
    hole.addColorStop(0, 'rgba(0,0,0,1)')
    hole.addColorStop(0.75, 'rgba(0,0,0,0.85)')
    hole.addColorStop(1, 'rgba(0,0,0,0)')
    d.fillStyle = hole
    d.beginPath(); d.arc(this.W / 2, this.H / 2, L, 0, Math.PI * 2); d.fill()
    if (cv.lamps && !s.stationOn) lampHoles(d, cv, t, ox, oy, this.W, this.H)
    const lit = (x, y, r) => {
      const sx = x + ox, sy = y + oy
      if (sx < -r || sy < -r || sx > this.W + r || sy > this.H + r) return
      const h = d.createRadialGradient(sx, sy, 0, sx, sy, r)
      h.addColorStop(0, 'rgba(0,0,0,0.9)'); h.addColorStop(1, 'rgba(0,0,0,0)')
      d.fillStyle = h; d.beginPath(); d.arc(sx, sy, r, 0, Math.PI * 2); d.fill()
    }
    lit(cv.start.x, cv.start.y, 120)
    cv.chests.forEach((c, k) => { if (!s.caveLoot.includes(`${s.cave}-${k}`)) lit(c.x, c.y, 70 + Math.sin(t * 3 + k) * 6) })
    g.drawImage(this.dark, 0, 0)
    // punto de extracción (por encima de la oscuridad)
    {
      const tr = this.trans
      const lift = tr?.extract ? (tr.phase === 'close' ? Math.min(1, tr.t / EXTRACT_T) : 1) : 0
      g.save(); g.translate(ox, oy)
      if (cv.kind) drawStationDoor(g, cv.door.x, cv.door.y, t, Math.hypot(s.cx - cv.door.x, s.cy - cv.door.y) < 120)
      else drawCaveExit(g, cv.start.x, cv.start.y, t, Math.hypot(s.cx - cv.start.x, s.cy - cv.start.y) < 80, lift)
      g.restore()
    }
    if (cv.lamps) lampGlow(g, cv, t, ox, oy, this.W, this.H)
    const glow = g.createRadialGradient(this.W / 2, this.H / 2, 0, this.W / 2, this.H / 2, L)
    glow.addColorStop(0, 'rgba(254,240,138,0.10)')
    glow.addColorStop(1, 'rgba(254,240,138,0)')
    g.fillStyle = glow
    g.beginPath(); g.arc(this.W / 2, this.H / 2, L, 0, Math.PI * 2); g.fill()
    // los disparos brillan: se ven también en la oscuridad
    g.save()
    g.translate(ox, oy)
    for (const w of this.rings) {
      g.strokeStyle = w.color; g.lineWidth = 10; g.globalAlpha = 0.7
      g.beginPath(); g.arc(w.x, w.y, w.r, 0, Math.PI * 2); g.stroke()
    }
    g.globalAlpha = 1
    for (const o of this.orbs) drawOrb(g, o.x, o.y, o.r, o.color)
    for (const b of this.bullets) drawBullet(g, b.x, b.y, b.a, b.color)
    g.restore()
    // barra de vida del jefe
    if (this.boss) {
      const B = BOSSES[this.boss.i]
      const w = Math.min(560, this.W - 80), x = this.W / 2 - w / 2, y = 96
      g.fillStyle = 'rgba(15,23,42,0.9)'; g.beginPath(); g.roundRect(x - 6, y - 26, w + 12, 50, 12); g.fill()
      g.font = '700 16px Fredoka, system-ui'; g.textAlign = 'center'; g.fillStyle = '#fff'
      g.fillText(B.hard ? B.name + (this.boss.shield > 0 ? ' · ESCUDO' : PHASE_NAMES[phaseOf(this.boss)]) + '  ' + Math.ceil(this.boss.hp) + ' / ' + this.boss.max : B.name + (this.boss.hp < this.boss.max / 2 ? ' · ¡FURIOSO!' : ''), this.W / 2, y - 6)
      g.fillStyle = '#334155'; g.beginPath(); g.roundRect(x, y + 2, w, 12, 6); g.fill()
      g.fillStyle = B.color; g.beginPath(); g.roundRect(x, y + 2, w * Math.max(0, this.boss.hp / this.boss.max), 12, 6); g.fill()
    }
    this.drawCanister(g)
    this.drawPrompt(g)
    this.drawFloats(g, 'cave')
    if (this.hurtFlash > 0) {
      g.fillStyle = `rgba(220,38,38,${this.hurtFlash * 0.25})`
      g.fillRect(0, 0, this.W, this.H)
    }
  }

  drawFloats(g, where) {
    for (const f of this.floats) {
      const fw = f.base ? true : f.cave ? 'cave' : false
      if (fw !== where) continue
      const [fx, fy] = where === 'cave' ? [this.W / 2 + f.x - this.s.cx, this.H / 2 + f.y - this.s.cy]
        : where ? [this.W / 2 + f.x - this.s.ix, this.H / 2 + f.y - this.s.iy] : this.toScreen(f.x, f.y)
      if (f.dmg) { this.drawDmg(g, f, fx, fy); continue }
      this.drawGain(g, f, fx, fy)
    }
  }

  // Monedas que saltan: aparecen con un rebote, con moneda que gira y brillo dorado. Cuanto más
  // grande es la ganancia (comparada con lo que llevas), más grande y brillante sale.
  drawGain(g, f, fx, fy) {
    const life = f.life ?? 1.4
    const m = /^\+(\d+(?:\.\d+)?)$/.exec(f.text)
    const n = f.n ?? (m ? Number(m[1]) : null)
    const k = f.t / life
    const a = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3
    // subida rápida que frena (ease-out)
    const rise = 58 * (1 - (1 - Math.min(1, f.t / 0.9)) ** 3)
    const x = fx, y = fy - rise
    // rebote elástico al aparecer (y otro pequeño cada vez que suma más, ver flushSell)
    const e = Math.min(1, f.t / 0.35)
    const pop = 1 + Math.sin(e * Math.PI * 2.2) * (1 - e) * 0.55 + (f.bump || 0) * 0.35
    g.save()
    g.globalAlpha = Math.max(0, a)
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'
    if (n == null) { // texto especial (¡100 %!, avisos)
      const big = f.big ?? true
      const size = (big ? 34 : 22) * pop
      g.font = `700 ${size}px Fredoka, system-ui`
      // rayos que giran detrás
      g.save(); g.translate(x, y); g.rotate(f.t * 1.5)
      g.fillStyle = `rgba(250,204,21,${0.25 * a})`
      for (let i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(size * 2, -size * 0.18); g.lineTo(size * 2, size * 0.18); g.closePath(); g.fill() }
      g.restore()
      g.lineWidth = 6; g.strokeStyle = 'rgba(15,23,42,0.9)'; g.strokeText(f.text, x, y)
      const gr = g.createLinearGradient(0, y - size / 2, 0, y + size / 2)
      gr.addColorStop(0, '#fef9c3'); gr.addColorStop(0.5, '#facc15'); gr.addColorStop(1, '#f97316')
      g.fillStyle = f.color ?? gr; g.shadowColor = '#facc15'; g.shadowBlur = 16
      g.fillText(f.text, x, y)
      g.restore()
      return
    }
    // tamaño según lo gorda que es la ganancia respecto a tu dinero
    const ratio = n / Math.max(50, this.s.coins || 0)
    const tier = Math.max(0, Math.min(1, (Math.log10(ratio) + 3) / 3)) // 0,1 % → 0 · 100 % → 1
    const size = (20 + tier * 16) * pop * (f.scale ?? 1)
    const label = '+' + fmt(n)
    g.font = `700 ${size}px Fredoka, system-ui`
    const tw = g.measureText(label).width
    const cx = x - tw / 2 - size * 0.45
    // destellos alrededor si es gorda
    if (tier > 0.35) {
      g.fillStyle = '#fef08a'
      for (let i = 0; i < 6; i++) {
        const q = i * 1.05 + f.t * 3, d = size * (0.9 + 0.6 * k) + tw * 0.4
        const s = (1 - k) * 4 * tier
        g.save(); g.translate(x + Math.cos(q) * d, y + Math.sin(q) * d * 0.55); g.rotate(q)
        g.fillRect(-s, -s * 0.25, s * 2, s * 0.5); g.fillRect(-s * 0.25, -s, s * 0.5, s * 2)
        g.restore()
      }
    }
    // moneda que gira
    const sx = Math.abs(Math.cos(f.t * 9)) * 0.85 + 0.15, cr = size * 0.36
    g.save(); g.translate(cx, y); g.scale(sx, 1)
    g.fillStyle = '#0f172a'; g.beginPath(); g.arc(0, 0, cr + 2.5, 0, Math.PI * 2); g.fill()
    const cg = g.createRadialGradient(-cr * 0.3, -cr * 0.3, 1, 0, 0, cr)
    cg.addColorStop(0, '#fef9c3'); cg.addColorStop(0.6, '#facc15'); cg.addColorStop(1, '#ca8a04')
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, cr, 0, Math.PI * 2); g.fill()
    g.strokeStyle = '#a16207'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, 0, cr * 0.62, 0, Math.PI * 2); g.stroke()
    g.restore()
    // número con contorno grueso y degradado dorado
    const tx = x + size * 0.18
    g.lineWidth = Math.max(4, size * 0.22); g.strokeStyle = 'rgba(15,23,42,0.92)'
    g.strokeText(label, tx, y)
    const gr = g.createLinearGradient(0, y - size * 0.5, 0, y + size * 0.5)
    if (f.color) { gr.addColorStop(0, '#fff'); gr.addColorStop(1, f.color) }
    else { gr.addColorStop(0, '#f0fdf4'); gr.addColorStop(0.45, '#86efac'); gr.addColorStop(1, '#16a34a') }
    g.fillStyle = gr
    if (tier > 0.35) { g.shadowColor = '#4ade80'; g.shadowBlur = 8 + tier * 14 }
    g.fillText(label, tx, y)
    g.shadowBlur = 0
    // brillo blanco que cruza el número al aparecer
    if (f.t < 0.45) {
      g.save(); g.beginPath(); g.rect(tx - tw / 2, y - size / 2, tw, size); g.clip()
      const sx2 = tx - tw / 2 - 20 + (tw + 40) * (f.t / 0.45)
      g.fillStyle = 'rgba(255,255,255,0.7)'
      g.beginPath(); g.moveTo(sx2 - 6, y - size / 2); g.lineTo(sx2 + 6, y - size / 2); g.lineTo(sx2 - 4, y + size / 2); g.lineTo(sx2 - 16, y + size / 2); g.closePath(); g.fill()
      g.restore()
    }
    g.restore()
  }

  // Número de daño que salta del enemigo: blanco normal; crítico más grande, amarillo/rojo y con un golpe de escala
  dmgFloat(x, y, dmg, crit, text, boss = false) {
    if (!this.ghost) sfx(crit && !text ? 'crit' : 'hit')
    if (crit && !text) { this.critKick = Math.min(9, (this.critKick || 0) + 5); if (!boss) flash(this, 0.1, '254,215,170') } // sacudida corta de pantalla y destello
    this.floats.push({
      dmg: true, crit, cave: this.s.scene === 'cave', life: crit ? 1.1 : 0.8, t: 0,
      x: x + (Math.random() - 0.5) * 24, y, vx: (Math.random() - 0.5) * 50,
      text: text ?? (crit ? fmtDmg(dmg) + '!' : fmtDmg(dmg)),
    })
  }

  drawDmg(g, f, fx, fy) {
    const k = f.t / f.life
    const a = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4
    // salta hacia arriba y cae un poco (como un arco)
    const x = fx + f.vx * f.t
    const y = fy - 46 * f.t + 30 * f.t * f.t
    const pop = f.crit ? 1 + 1.2 * Math.max(0, 1 - f.t / 0.15) : 1 + 0.55 * Math.max(0, 1 - f.t / 0.1)
    const size = (f.crit ? 34 : 19) * pop
    g.save()
    g.globalAlpha = Math.max(0, a)
    if (f.crit) { // estallido de rayos detrás del crítico
      const b = Math.min(1, f.t / 0.25)
      g.save(); g.translate(x, y - size * 0.3); g.rotate(f.vx * 0.01)
      g.fillStyle = `rgba(251,146,60,${0.55 * (1 - b)})`
      for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.beginPath(); g.moveTo(0, -4); g.lineTo(size * (0.8 + b * 1.4), 0); g.lineTo(0, 4); g.closePath(); g.fill() }
      g.strokeStyle = `rgba(254,240,138,${0.8 * (1 - b)})`; g.lineWidth = 3
      g.beginPath(); g.arc(0, 0, size * (0.4 + b * 1.2), 0, Math.PI * 2); g.stroke()
      g.restore()
    }
    g.textAlign = 'center'
    g.font = `700 ${size}px Fredoka, system-ui`
    g.lineJoin = 'round'
    g.lineWidth = f.crit ? 6 : 4
    g.strokeStyle = 'rgba(15,23,42,0.9)'
    if (f.crit) {
      g.shadowColor = '#f97316'; g.shadowBlur = 14
      g.strokeText(f.text, x, y)
      g.shadowBlur = 0
      const grd = g.createLinearGradient(0, y - size * 0.8, 0, y)
      grd.addColorStop(0, '#fef08a'); grd.addColorStop(1, '#f97316')
      g.fillStyle = grd
      g.fillText(f.text, x, y)
      g.font = `700 ${Math.round(size * 0.38)}px "Chakra Petch", system-ui`
      g.lineWidth = 3
      g.strokeText('CRÍTICO', x, y - size * 0.85)
      g.fillStyle = '#fca5a5'
      g.fillText('CRÍTICO', x, y - size * 0.85)
    } else {
      g.strokeText(f.text, x, y)
      if (f.text === 'ESCUDO') g.fillStyle = '#94a3b8'
      else { const gr = g.createLinearGradient(0, y - size * 0.8, 0, y); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#fde68a'); g.fillStyle = f.t < 0.06 ? '#fff' : gr }
      g.fillText(f.text, x, y)
    }
    g.restore()
  }

  // Flecha del tutorial: anillo que late sobre el destino y, si está lejos, una flecha junto al barrendero
  drawGuide(g, tx, ty, hx, hy, t) {
    const d = Math.hypot(tx - hx, ty - hy)
    const pulse = 0.5 + 0.5 * Math.sin(t * 5)
    g.save()
    if (this.onScreen(tx, ty, 0)) {
      g.strokeStyle = `rgba(251,191,36,${0.5 + pulse * 0.5})`
      g.lineWidth = 5
      g.beginPath(); g.arc(tx, ty, 40 + pulse * 10, 0, Math.PI * 2); g.stroke()
      // flecha que rebota encima del destino
      const by = ty - 70 - pulse * 12
      g.fillStyle = '#fbbf24'; g.strokeStyle = '#0f172a'; g.lineWidth = 3
      g.beginPath(); g.moveTo(tx, by + 22); g.lineTo(tx - 16, by); g.lineTo(tx - 6, by); g.lineTo(tx - 6, by - 18); g.lineTo(tx + 6, by - 18); g.lineTo(tx + 6, by); g.lineTo(tx + 16, by); g.closePath()
      g.stroke(); g.fill()
    }
    if (d > 140) {
      const a = Math.atan2(ty - hy, tx - hx), R = 64 + pulse * 6
      g.translate(hx + Math.cos(a) * R, hy + Math.sin(a) * R)
      g.rotate(a)
      g.fillStyle = '#fbbf24'; g.strokeStyle = '#0f172a'; g.lineWidth = 3
      g.beginPath(); g.moveTo(16, 0); g.lineTo(-8, -13); g.lineTo(-3, 0); g.lineTo(-8, 13); g.closePath()
      g.stroke(); g.fill()
    }
    g.restore()
  }

  // Barrendero en el centro de la pantalla (vehículo solo fuera de la base)
  // Cooperativo contra el jefe final: te han derribado y miras cómo siguen los demás
  drawDowned(g) {
    const cx = this.W / 2
    g.save()
    // marco rojizo: estás mirando, no jugando
    const v = g.createRadialGradient(cx, this.H / 2, Math.min(this.W, this.H) * 0.35, cx, this.H / 2, Math.max(this.W, this.H) * 0.75)
    v.addColorStop(0, 'rgba(127,29,29,0)'); v.addColorStop(1, 'rgba(127,29,29,0.45)')
    g.fillStyle = v; g.fillRect(0, 0, this.W, this.H)
    g.font = '700 22px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
    const msg = this.specId ? `TE HAN DERRIBADO · OBSERVANDO A J${this.specId}` : 'TE HAN DERRIBADO', sub = 'Si tus compañeros ganan, cobras igual. Si caen todos, volvéis a la base'
    const w = Math.max(g.measureText(msg).width, 420) + 40
    plate(g, cx, this.H - 260, w, 62, 'rgba(15,23,42,0.92)', '#f43f5e')
    g.fillStyle = '#fecdd3'; g.fillText(msg, cx, this.H - 232)
    g.font = '600 13px "Chakra Petch", system-ui'; g.fillStyle = '#cbd5e1'; g.fillText(sub, cx, this.H - 212)
    g.restore()
  }

  // Cepillos extra (discos que giran) y drones de las naves de luna
  drawExtras(g, lv, x, y, a, t) {
    for (const b of this.extraBrushes(lv, x, y, a)) {
      const [sx, sy] = this.toScreen(b.x, b.y)
      g.save(); g.translate(sx, sy)
      if (b.orbit) { // dron: cuerpo con hélices y disco barredor debajo
        g.fillStyle = 'rgba(250,204,21,0.25)'; g.beginPath(); g.arc(0, 0, b.r, 0, Math.PI * 2); g.fill()
        g.strokeStyle = 'rgba(250,204,21,0.7)'; g.lineWidth = 2; g.setLineDash([5, 5]); g.lineDashOffset = -t * 30; g.stroke(); g.setLineDash([])
        g.fillStyle = '#78350f'; g.beginPath(); g.arc(0, 0, 9, 0, Math.PI * 2); g.fill()
        g.fillStyle = '#fde047'; g.beginPath(); g.arc(0, 0, 4, 0, Math.PI * 2); g.fill()
        g.rotate(t * 30); g.fillStyle = 'rgba(226,232,240,0.7)'; g.fillRect(-14, -1.5, 28, 3); g.fillRect(-1.5, -14, 3, 28)
      } else { // disco cepillo (semitransparente para que se vea la nave)
        g.globalAlpha = 0.45
        g.rotate(t * 9)
        g.fillStyle = '#fbcfe8'; g.beginPath(); g.arc(0, 0, b.r, 0, Math.PI * 2); g.fill()
        g.strokeStyle = 'rgba(131,24,67,0.5)'; g.lineWidth = 2
        for (let k = 0; k < 8; k++) { const q = (k * Math.PI) / 4; g.beginPath(); g.moveTo(Math.cos(q) * b.r * 0.3, Math.sin(q) * b.r * 0.3); g.lineTo(Math.cos(q) * b.r * 0.95, Math.sin(q) * b.r * 0.95); g.stroke() }
        g.fillStyle = '#831843'; g.beginPath(); g.arc(0, 0, b.r * 0.22, 0, Math.PI * 2); g.fill()
      }
      g.restore()
    }
  }

  drawHero(g, t, onVehicle, inCave = false) {
    if (this.down && this.final) return // derribado: ver drawDowned
    const cx = this.W / 2, cy = this.H / 2
    const p = this.pl
    const veh = this.vehicle()
    const r = this.toolRadius()
    const look = suitById(this.mySuit ?? this.s.suit) // mySuit: el invitado online lleva el suyo
    // dentro de la base va con las manos libres: ni herramienta ni arma
    if (this.s.scene === 'base') {
      drawPlayer(g, cx, cy, p.a, p.walk, false, null, this.s.bucket / this.capacity(), p.moving, t, look)
      return
    }
    // en la cueva y la estación vas a pie y solo llevas el arma: a la espalda al andar, en las manos al disparar
    if (inCave && !onVehicle) {
      const gun = weapon(this.s.lv.gun)
      if (gun.dmg <= 0) { drawPlayer(g, cx, cy, p.a, p.walk, false, null, this.s.bucket / this.capacity(), p.moving, t, look); return }
      this.drawArmed(g, cx, cy, t, look, gun, this.armK(t, gun, !!this.final), null, false)
      return
    }
    if (onVehicle) drawVehicle(g, veh.id, cx, cy, p.a, t, !inCave, riderLift(veh, t)) // en la cueva no se barre: sin cepillo
    if (onVehicle && !inCave) this.drawExtras(g, rideIdx(this.s), this.s.px, this.s.py, p.a, t)
    let tx, ty
    if (onVehicle && this.heldTip && !inCave) [tx, ty] = this.toScreen(this.heldTip.x, this.heldTip.y)
    else {
      const reach = BODY_R + 6 + r
      const sway = p.moving && !(onVehicle && veh.w) ? Math.sin(p.walk * 0.5) * Math.max(4, r * 0.7) : 0
      tx = cx + Math.cos(p.a) * reach - Math.sin(p.a) * sway
      ty = cy + Math.sin(p.a) * reach + Math.cos(p.a) * sway
    }
    const toolHands = this.drawHeldTool(g, cx, cy, tx, ty, r, p.a, this.stowK ?? 0, this.room() <= 0, t)
    const gun = weapon(this.s.lv.gun)
    const fill = this.s.bucket / this.capacity()
    // montado: sentado con las manos en los mandos (o en la cabina) y la herramienta en el brazo mecánico
    if (onVehicle && riderStyle(veh)) {
      this.drawRider(g, veh, cx, cy, p.a, t, this.leanOf(p, p.a, t), p.moving, look, toolHands, (x, y, hands) =>
        gun.dmg <= 0 ? drawPlayer(g, x, y, p.a, p.walk, true, hands, fill, p.moving, t, look) : this.drawArmed(g, x, y, t, look, gun, this.armK(t, gun, false), hands, true))
      return
    }
    if (gun.dmg <= 0) { drawPlayer(g, cx, cy, p.a, p.walk, !!veh.w && onVehicle, toolHands, this.s.bucket / this.capacity(), p.moving, t, look); return }
    this.drawArmed(g, cx, cy, t, look, gun, this.armK(t, gun, false), toolHands, !!veh.w && onVehicle)
  }

  // Inclinación en las curvas (-1 … 1) según lo deprisa que gira el morro (o = quién: tú o un compañero)
  leanOf(o, a, t) {
    const dt = Math.min(0.05, Math.max(0, t - (o.leanT ?? t))); o.leanT = t
    const da = Math.atan2(Math.sin(a - (o.leanA ?? a)), Math.cos(a - (o.leanA ?? a))); o.leanA = a
    const want = dt > 0 ? Math.max(-1, Math.min(1, da / dt / 6)) : (o.lean ?? 0)
    o.lean = (o.lean ?? 0) + (want - (o.lean ?? 0)) * Math.min(1, dt * 10)
    return o.lean
  }

  // Barrendero montado: brazo de la herramienta, rodillas, volante, cuerpo (body) y cúpula de las naves
  drawRider(g, veh, cx, cy, a, t, lean, moving, look, toolHands, body) {
    const f = riderFrame(veh, cx, cy, a, t, lean, moving)
    if (toolHands) drawToolArm(g, f, toolHands.x, toolHands.y)
    drawKnees(g, f, look)
    drawSteer(g, f, lean)
    const hands = riderHands(veh, f, lean)
    withRiderScale(g, f, () => body(f.x, f.y, hands))
    drawCanopy(g, f, t)
  }

  // Herramienta en las manos (stow = 0) o colgada a la espalda (stow = 1) mientras disparas; entre medias
  // pasa de una a otra encogiéndose (es plegable). Devuelve dónde van las manos, o null si está guardada
  drawHeldTool(g, cx, cy, tx, ty, r, a, stow, full, t, id = tool(this.s.lv.size).id) {
    const e = stow * stow * (3 - 2 * stow)
    const ux = Math.cos(a), uy = Math.sin(a), rx = -uy, ry = ux
    // a la espalda: detrás del hombro izquierdo (el arma va cruzada al otro lado)
    const bx = cx - ux * 9 - rx * 6, by = cy - uy * 9 - ry * 6
    const x = tx + (bx - tx) * e, y = ty + (by - ty) * e
    // se encoge entera (cabezal y mango) hasta caber en la espalda
    const sc = 1 + (Math.min(1, 4.5 / Math.max(1, r)) - 1) * e
    const held = Math.atan2(cy - y, cx - x) - HANDLE
    const stowed = a + Math.PI / 2 - 0.3 - HANDLE // guardada: el mango cruza la espalda hacia el hombro derecho
    const ang = held + Math.atan2(Math.sin(stowed - held), Math.cos(stowed - held)) * e
    g.save()
    g.translate(x, y); g.scale(sc, sc)
    drawTool(g, id, 0, 0, r, ang, full && e < 0.5, t)
    g.restore()
    if (e > 0.5) return null
    const k = (BODY_R + 5) / Math.max(1, Math.hypot(x - cx, y - cy))
    return { x: cx + (x - cx) * k, y: cy + (y - cy) * k }
  }

  // 0 = arma a la espalda … 1 = arma en las manos apuntando. Sube deprisa al disparar (o al mantener el botón)
  // y baja despacio cuando llevas un rato sin disparar. always = siempre en las manos (contra el jefe final)
  armK(t, gun, always) {
    const dt = Math.min(0.05, Math.max(0, t - (this.aimDrawT ?? t))); this.aimDrawT = t
    const want = always || (gun.dmg > 0 && this.s.scene !== 'base' && (performance.now() - (this.shotAt ?? -1e9) < 900 || this.firing || this.keys.has('fire') || !!this.aimNear))
    this.armWant = want
    this.aimK = Math.max(0, Math.min(1, (this.aimK ?? 0) + (want ? dt * 9 : -dt * 3)))
    return this.aimK
  }

  // Lo mismo para un compañero: m.arm lo manda el anfitrión (online, en el invitado); si no, se calcula aquí
  mateArmWant(m) {
    if (m.arm != null) return m.arm
    return performance.now() - (m.shotAt ?? -1e9) < 900 || !!m.input?.fire || (!m.remote && this.keys.has('p2fire')) || foeNear(this, m)
  }
  mateArmK(m, t, gun, always) {
    const dt = Math.min(0.05, Math.max(0, t - (m.armT ?? t))); m.armT = t
    const want = always || (gun.dmg > 0 && this.mateArmWant(m))
    m.armK = Math.max(0, Math.min(1, (m.armK ?? 0) + (want ? dt * 9 : -dt * 3)))
    return m.armK
  }

  // El barrendero con el arma, visto desde arriba (inspirado en cómo se agarran en los juegos de disparos cenitales):
  // - a la espalda (K = 0): cruzada en diagonal sobre la espalda, como colgada de una correa
  // - en las manos (K = 1): de lado, con el hombro izquierdo hacia el blanco; el arma sale del hombro derecho,
  //   la mano derecha en la empuñadura y la izquierda en el guardamanos. La pistola, con los brazos estirados
  //   y las dos manos juntas delante del pecho
  // Entre medias (K de 0 a 1) el arma pasa de la espalda a las manos con un giro
  drawArmed(g, cx, cy, t, look, gun, K, toolHands, riding, st = null) {
    const p = st ?? this.pl
    const G = GRIP[gun.id] ?? { fore: 12 }
    const e = K * K * (3 - 2 * K)
    const aim = (st ? st.aimA : this.aimA) ?? p.a
    const da = Math.atan2(Math.sin(aim - p.a), Math.cos(aim - p.a))
    const turn = G.one ? 0 : 0.38 // de lado al apuntar con armas largas
    const body = p.a + (da + turn) * e
    const fill = st ? st.fill : this.s.bucket / this.capacity()
    // en la espalda (según hacia dónde mira el cuerpo)
    const bdx = Math.cos(body), bdy = Math.sin(body)
    // cruzada sobre la espalda (vista desde arriba se ve encima del traje), centrada un poco detrás del cuerpo
    const ba = body + Math.PI / 2 - 0.6, half = (G.fore + 10) * 0.85 * 0.6
    const back = { x: cx - bdx * 6 - Math.cos(ba) * half, y: cy - bdy * 6 - Math.sin(ba) * half, a: ba, k: 0.85 }
    // en las manos (según hacia dónde apunta)
    const ax = Math.cos(aim), ay = Math.sin(aim), rx = -ay, ry = ax
    const hold = G.one
      ? { x: cx + ax * 19, y: cy + ay * 19, a: aim, k: 1 }
      : { x: cx + ax * 8 + rx * 6, y: cy + ay * 8 + ry * 6, a: aim, k: 1 }
    // retroceso: el arma (y las manos) se van un poco hacia atrás al disparar
    const fl = st ? Math.max(0, 1 - (performance.now() - (st.shotAt ?? -1e9)) / 120) : this.shotFlash()
    hold.x -= ax * 3 * fl; hold.y -= ay * 3 * fl
    const ga = back.a + Math.atan2(Math.sin(hold.a - back.a), Math.cos(hold.a - back.a)) * e
    const gx = back.x + (hold.x - back.x) * e, gy = back.y + (hold.y - back.y) * e, gk = back.k + (hold.k - back.k) * e
    const inHands = e > 0.45
    const hands = inHands
      ? { x: gx, y: gy, x2: gx + Math.cos(ga) * G.fore, y2: gy + Math.sin(ga) * G.fore }
      : toolHands
    drawPlayer(g, cx, cy, body, p.walk, riding, hands, fill, p.moving, t, look)
    drawWeapon(g, gun.id, gx, gy, ga, gk, inHands ? fl : 0)
  }

  // Fogonazo del último disparo: 1 justo al disparar … 0 a los 120 ms
  shotFlash() { return Math.max(0, 1 - (performance.now() - (this.shotAt ?? -1e9)) / 120) }

  // Compañero (cooperativo): a pie, con la herramienta, el arma y una etiqueta encima
  // Con su propio equipo si se sabe (m.lv: lo manda el anfitrión · m.p: invitado online); si no, el de la partida y a pie
  drawMate(g, m, t) {
    const mx = m.vx ?? m.x, my = m.vy ?? m.y // online: se dibuja donde está suavizado
    const [cx, cy] = this.toScreen(mx, my)
    // contra el jefe final todos van a pie y solo con el arma, como tú (derribado: no se dibuja)
    if (this.final && this.s.scene === 'moon') { if (!m.down) this.drawMateInside(g, m, cx, cy, t, true); return }
    const lv = m.lv ?? m.p?.lv
    const L = lv ?? this.s.lv
    const r = stats.radius(L.size) * (this.buffs.giant ? 1.6 : 1)
    const off = m.tipOff ?? (m.input?.tip ? [wrapD(m.input.tip.x - m.x, WORLD_W), wrapD(m.input.tip.y - m.y, WORLD_H)] : null)
    const tip = off ? { x: mx + off[0], y: my + off[1] } : mateTip(this, m, r)
    const vi = m.lv ? m.lv.veh || 0 : rideIdx(m.p ?? this.s)
    const veh = lv ? vehicle(vi) : null
    if (veh) { drawVehicle(g, veh.id, cx, cy, m.a, t, true, riderLift(veh, t)); if (!this.cave) this.drawExtras(g, vi, mx, my, m.a, t) }
    const fill = m.fill ?? (m.p ? m.p.bucket / this.capacity(m.p) : this.s.bucket / this.capacity())
    const [tx, ty] = this.toScreen(tip.x, tip.y)
    // también guarda la herramienta mientras dispara
    const gunM = weapon(L.gun), shootM = gunM.dmg > 0 && mateShooting(this, m)
    m.stowK = Math.max(0, Math.min(1, (m.stowK ?? 0) + (shootM ? 0.12 : -0.055)))
    const toolHands = this.drawHeldTool(g, cx, cy, tx, ty, r, m.a, m.stowK, fill >= 0.999, t, tool(L.size).id)
    const look = suitById(m.suit ?? playerSuit(m.id, this.s.suit))
    const gun = weapon(L.gun)
    const body = (x, y, hands, riding) => gun.dmg > 0
      ? this.drawArmed(g, x, y, t, look, gun, this.mateArmK(m, t, gun, false), hands, riding, { a: m.a, walk: m.walk, moving: m.moving, aimA: m.aimA ?? m.a, fill, shotAt: m.shotAt })
      : drawPlayer(g, x, y, m.a, m.walk, riding, hands, fill, m.moving, t, look)
    if (veh && riderStyle(veh)) this.drawRider(g, veh, cx, cy, m.a, t, this.leanOf(m, m.a, t), m.moving, look, toolHands, (x, y, hands) => body(x, y, hands, true))
    else body(cx, cy, toolHands, !!veh?.w)
    plate(g, cx, cy - BODY_R - 30, 30, 16, 'rgba(15,23,42,0.85)', '#60a5fa')
    g.fillStyle = '#bfdbfe'
    g.font = 'bold 11px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('J' + m.id, cx, cy - BODY_R - 22)
  }

  // Otro jugador dentro de un interior (base o cueva), en coordenadas de ese interior (ya trasladadas)
  drawMateInside(g, m, x, y, t, armed = false) {
    const look = suitById(m.suit ?? playerSuit(m.id, this.s.suit))
    const gun = weapon((m.lv ?? m.p?.lv)?.gun || 0)
    if (armed && gun.dmg > 0) this.drawArmed(g, x, y, t, look, gun, this.mateArmK(m, t, gun, !!this.final), null, false, { a: m.a, walk: m.walk, moving: m.moving, aimA: m.aimA ?? m.a, fill: m.fill ?? 0, shotAt: m.shotAt })
    else drawPlayer(g, x, y, m.a, m.walk, false, null, m.fill ?? 0, m.moving, t, look)
    plate(g, x, y - BODY_R - 30, 30, 16, 'rgba(15,23,42,0.85)', '#60a5fa')
    g.fillStyle = '#bfdbfe'
    g.font = 'bold 11px sans-serif'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.fillText('J' + m.id, x, y - BODY_R - 22)
  }

  // Fondo de la nave entre las salas: casi negro y liso, como el casco entre salas de la estación abandonada
  drawHull(g) {
    g.fillStyle = '#080c16'
    g.fillRect(0, 0, this.W, this.H)
  }

  // Sombra de las salas sobre la pared (se calcula una vez): las salas parecen excavadas en ella
  interiorShadow() {
    if (this.interiorSh) return this.interiorSh
    const P = 40
    const c = document.createElement('canvas')
    c.width = IW + P * 2; c.height = IH + P * 2
    const x = c.getContext('2d')
    x.filter = 'blur(16px)'
    x.drawImage(this.interior, P, P)
    x.filter = 'none'
    x.globalCompositeOperation = 'source-in'
    x.fillStyle = 'rgba(0,0,0,0.85)'
    x.fillRect(0, 0, c.width, c.height)
    this.interiorSh = { c, P }
    return this.interiorSh
  }

  drawInteriorScene(g, t) {
    if (!this.interior) this.interior = renderInterior()
    // la cámara sigue al barrendero, pero no baja más allá del borde de abajo de la base:
    // al salir por el pasillo él sigue bajando por la pantalla y no se ve el negro de debajo
    const camY = Math.min(this.s.iy, Math.max(this.H / 2, IH - this.H / 2))
    const heroDy = this.s.iy - camY
    const ox = this.W / 2 - this.s.ix, oy = this.H / 2 - camY
    // fuera de las salas: el casco de la base (planchas de metal remachadas), no el cielo
    this.drawHull(g)
    const sh = this.interiorShadow()
    g.drawImage(sh.c, ox - sh.P + 6, oy - sh.P + 12)
    g.drawImage(this.interior, ox, oy)
    g.save()
    g.translate(ox, oy)
    const others = this.mates.filter((m) => m.loc === 'base').map((m) => ({ x: m.vix ?? m.ix, y: m.viy ?? m.iy }))
    drawInteriorDynamic(g, this.s, t, this.pad, this.diaryNew, others, MACHINES.map((M) => lvOf(this.s, M.id)), this.s.spins ?? 0)
    drawCrew(g, this.crew, t, this.s.ix, this.s.iy, this.questMarks())
    for (const m of this.mates) if (m.loc === 'base') this.drawMateInside(g, m, m.vix ?? m.ix, m.viy ?? m.iy, t) // online: otros jugadores en la base
    g.restore()
    g.save()
    g.translate(0, heroDy)
    this.drawHero(g, t, false)
    this.drawCanister(g)
    this.drawFloats(g, true)
    this.drawPrompt(g)
    g.restore()
    if (this.guide?.scene === 'base') this.drawGuide(g, this.guide.x + ox, this.guide.y + oy, this.W / 2, this.H / 2 + heroDy, t)
    this.heroScreen = [this.W / 2, this.H / 2 + heroDy]
  }

  draw() {
    this.heroScreen = [this.W / 2, this.H / 2]
    const g = this.c.ov.getContext('2d')
    const F = this.s.scene === 'moon' ? this.final : null
    // terremoto: tiembla toda la pantalla (menos la barra del jefe)
    this.sounds()
    const shakeOn = settings().shake ? 1 : 0 // ajustes: temblor de pantalla
    const sh = ((F && !this.paused ? (F.shake + F.kick) * 0.6 : this.s.scene === 'moon' ? this.rockShake || 0 : 0) + (this.critKick || 0)) * shakeOn // (o la piedra de lava al caer; o un crítico)
    this.critKick = Math.max(0, (this.critKick || 0) * 0.82 - 0.05)
    if (sh > 0.2) { g.save(); g.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh) }
    this.drawScene()
    if (sh > 0.2) g.restore()
    if (F) drawFinalScreen(g, F, this.W, this.H, performance.now() / 1000)
    this.drawIce(g)
    drawJuice(g, this, performance.now() / 1000)
    if (F && this.down) this.drawDowned(g)
    this.drawTrans(g)
    this.drawMoonTrans(g)
    if (settings().fps) this.drawFps(g)
  }

  // Luna Glacial: ventisca en la superficie, escarcha en la pantalla con mucho frío, bloque de hielo
  // si estás congelado y el termómetro debajo de ti
  drawIce(g) {
    const s = this.s
    volcHud(this, g) // Luna Volcánica: humo, chispas y la barra de calor
    if (!isIce(s.moon) || s.scene === 'base' || this.moonTrans || this.trans) return
    const t = performance.now() / 1000
    if (s.scene === 'moon') drawSnow(g, this.W, this.H, t, s.px, s.py, this.final?.blizzard > 0 ? 1 : 0)
    drawFrost(g, this.W, this.H, this.frozen > 0 ? 0 : this.cold)
    const [hx, hy] = this.heroScreen ?? [this.W / 2, this.H / 2]
    if (this.frozen > 0) drawIceBlock(g, hx, hy, (FREEZE_T - this.frozen) / FREEZE_T)
    if (!this.dead && !(this.final && this.down)) drawColdBar(g, hx, hy - 46, this.cold, this.frozen > 0) // encima de la cabeza (debajo va el bidón)
  }

  // Contador de fotogramas por segundo (ajustes → Mostrar FPS)
  drawFps(g) {
    const now = performance.now()
    const f = (this.fpsF ||= { t: now, n: 0, v: 0 })
    f.n++
    if (now - f.t >= 500) { f.v = Math.round((f.n * 1000) / (now - f.t)); f.t = now; f.n = 0 }
    g.save()
    g.font = '700 12px "Chakra Petch", system-ui'; g.textAlign = 'center'; g.textBaseline = 'alphabetic'
    g.fillStyle = 'rgba(15,23,42,0.8)'; g.fillRect(8, this.H - 26, 68, 18) // abajo a la izquierda (arriba lo tapan los paneles)
    g.fillStyle = f.v >= 50 ? '#86efac' : f.v >= 30 ? '#fde68a' : '#fca5a5'
    g.fillText(`${f.v} FPS`, 42, this.H - 13)
    g.restore()
  }

  // Sonido: mira qué ha cambiado desde el último fotograma (dinero, vida, muertes, cristales…) y suena
  // lo que toque; también elige la música según dónde estás. Sirve igual para el anfitrión y el invitado
  // (el invitado recibe su dinero, su vida y sus contadores del anfitrión)
  // La cueva que toca buscar: al cambiar (has derrotado al jefe de la anterior) su boca aparece en el
  // suelo y se avisa (también en el invitado: lo ve con la copia de la partida)
  caveProgress() {
    const s = this.s, ac = activeCave(s)
    if (ac === this.lastCave) return
    const first = this.lastCave === undefined
    this.lastCave = ac
    if (ac == null) return
    const z = this.zones.get(CAVES[ac].zone)
    if (z) z.floor = null
    if (s.caves.includes(ac)) return
    if (!first) { this.notices.push('¡Nueva cueva! Su zona está marcada en el radar: barre por ahí para encontrar la boca'); sfx('notify') }
    else if ((s.caveHint ?? -1) !== ac) this.notices.push('Hay una cueva escondida en la zona morada del radar: barre por ahí para encontrar su boca')
    s.caveHint = ac
  }

  sounds() {
    this.caveProgress()
    const s = this.s, st = s.stats || {}
    const F = this.final
    const now = {
      coins: s.coins, hp: s.hp, kills: st.kills || 0, crystals: st.crystals || 0, minerals: st.minerals || 0,
      heart: !!s.glacialHeart, ember: !!s.emberHeart,
      quests: st.quests || 0, rescued: st.rescued || 0, done: s.done?.length || 0, trans: !!this.trans,
      final: !!F, boss: !!this.boss, bossDeath: !!this.bossDeath, scene: s.scene,
      blasts: this.blasts.filter((b) => b.t < 0.17).length, full: s.scene === 'moon' && s.bucket >= this.capacity() - 1e-6,
      orbs: this.orbs.length, rings: this.rings.length, marks: this.marks.length, lasers: F?.lasers?.length || 0,
      enemies: this.enemies.length, winding: this.enemies.filter((e) => e.charge === 'wind').length,
      quest: !!s.quest, offer: !!s.questOffer, follow: !!s.lost?.follow, bucket: s.bucket || 0,
    }
    const A = this.aud
    this.aud = now
    // la Refinería (y lo que da sola) no suena: solo se ve en el marcador
    const passive = this.passiveGain || 0
    this.passiveGain = 0
    if (!A) return
    const gain = now.coins - A.coins - passive
    const same = A.scene === now.scene && !now.trans && !A.trans // (al cambiar de sitio se vacía todo: no cuenta)
    if (now.coins < A.coins - 0.5) sfx('buy')
    else if (gain > 0.5 && !this.selling && !this.sellAcc) sfx(s.scene === 'base' ? 'sell' : 'coin') // vendiendo en la Tolva suena con cada número (flushSell)

    if (now.hp < A.hp - 0.5) sfx('hurt')
    if (now.kills > A.kills) sfx('kill')
    else if (same && now.enemies < A.enemies && !now.boss) sfx('pop') // lo ha derribado otro (o ha explotado)
    if (now.crystals > A.crystals) sfx('pick')
    if (now.minerals > A.minerals) sfx('mine')
    if (now.quests > A.quests) { sfx('questDone'); flash(this, 0.15, '74,222,128'); banner(this, '¡ENCARGO COMPLETADO!', '#4ade80', 34) }
    else if (now.rescued > A.rescued || now.done > A.done) sfx('zone')
    if (now.coins < A.coins - 0.5 && same) bitBurst(this, 'screen', this.W / 2, this.H / 2, '#fde047', 22, 300) // has comprado algo: chispas doradas
    if (now.minerals > A.minerals) flash(this, 0.12, '186,230,253')
    if (now.quest && !A.quest) sfx('accept')
    if (now.offer && !A.offer) sfx('notify') // un astronauta tiene un encargo para ti
    if (now.follow && !A.follow) sfx('talk') // el astronauta perdido te sigue
    // ataques: bolas (escupidores y jefes), ondas, zonas marcadas (aviso y explosión), láseres, embestidas
    if (same && now.orbs > A.orbs) sfx(now.boss || now.final ? 'bossShot' : 'spit')
    if (same && now.rings > A.rings) sfx('ring')
    if (same && now.marks > A.marks) sfx('warn')
    else if (same && now.marks < A.marks) sfx('boom')
    if (now.lasers > A.lasers) sfx('laser')
    if (same && now.winding > A.winding) sfx('charge')
    if (same && now.enemies > A.enemies && s.scene === 'moon' && !now.final) sfx('growl') // sale un bicho por ahí cerca
    if (now.trans && !A.trans) sfx('whoosh')
    if ((now.final && !A.final) || (now.boss && !A.boss)) sfx('roar')
    if (now.bossDeath && !A.bossDeath) sfx('boom', true)
    else if (now.blasts > A.blasts) sfx('boom')
    if (now.full && !A.full) sfx('full')
    else if (s.scene === 'moon' && !now.trans && now.bucket > A.bucket + 1e-9) sfx('sweep', now.bucket / Math.max(1e-9, this.capacity())) // barriendo
    // música: jefe, cueva, base, pelea (bichos cerca, y un rato después) o la Luna tranquila
    const near = s.scene !== 'base' && this.enemies.some((e) => (s.scene === 'cave' ? Math.hypot(e.x - s.cx, e.y - s.cy) : this.dist(e.x, e.y)) < 750)
    const t = performance.now()
    if (near) this.fightUntil = t + 4000
    const fight = t < (this.fightUntil || 0)
    setMood(this.final || this.boss ? 'boss' : fight ? 'fight' : s.scene === 'cave' ? 'cave' : s.scene === 'base' ? 'base' : 'moon', s.scene)
  }

  drawScene() {
    const g = this.c.ov.getContext('2d')
    const P = moon(this.s.moon)
    const t = performance.now() / 1000
    if (this.s.scene === 'base') return this.drawInteriorScene(g, t)
    if (this.s.scene === 'cave') return this.drawCaveScene(g, t)
    g.fillStyle = '#000'
    g.fillRect(0, 0, this.W, this.H)
    const tiles = this.visibleTiles()
    for (const tile of tiles) this.drawTile(g, tile, P)
    const tags = []
    for (const tile of tiles)
      for (const b of liveBoulders(tile.i)) {
        const sx = tile.sx + b.x, sy = tile.sy + b.y
        if (!this.onScreen(sx, sy, b.r * 1.5)) continue
        const m = b.mineral !== 'stone' && mineralById(b.mineral)
        const prog = m ? (this.mineProg.get(b.id) || 0) / m.hp : 0
        drawBoulder(g, sx, sy, b, P, t, prog)
        // cartel si estás cerca
        if (m && Math.hypot(sx - this.W / 2, sy - this.H / 2) < b.r + 170) tags.push([sx, sy, b, prog])
      }
    for (const p of this.shards) {
      const [sx, sy] = this.toScreen(p.x, p.y)
      g.globalAlpha = 1 - p.t / p.life
      g.fillStyle = p.color
      g.fillRect(sx - p.s / 2, sy - p.s / 2, p.s, p.s)
    }
    g.globalAlpha = 1
    // base
    const [bx, by] = this.toScreen(BASE.x, BASE.y)
    if (this.onScreen(bx, by, BASE.r * 3)) drawBase(g, bx, by, BASE.r, t, this.doorNear())
    if (isVolc(this.s.moon) && !this.final) volcDraw(this, g, t) // Luna Volcánica: ríos de lava, volcanes, costras y bombas
    // géiseres termales (Luna Glacial): aquí te calientas
    if (isIce(this.s.moon) && !this.final) {
      const z0 = zoneAt(this.s.px, this.s.py), zx = z0 % MAP_W, zy = Math.floor(z0 / MAP_W)
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const gz = geyserOf(mod(zy + j, ZONES / MAP_W) * MAP_W + mod(zx + i, MAP_W))
        if (!gz) continue
        const [sx, sy] = this.toScreen(gz.x, gz.y)
        if (this.onScreen(sx, sy, 140)) drawGeyser(g, sx, sy, t)
      }
    }
    // balizas de venta
    {
      const on = lvOf(this.s, 'beacon') > 0
      for (const b of (this.beaconList ||= beacons())) {
        const [sx, sy] = this.toScreen(b.x, b.y)
        if (this.onScreen(sx, sy, 120)) drawBeacon(g, sx, sy, t, on, !!this.beaconSelling?.has(b.i))
      }
    }
    // estación abandonada
    {
      const [sx, sy] = this.toScreen(...siteXY('station'))
      if (this.onScreen(sx, sy, 300)) drawStation(g, sx, sy, t, !!this.s.stationOn)
    }
    // piedra de lava (al limpiar la luna) y su caída
    const RF = this.rockFall
    if (this.s.lavaRock && !this.final && !(RF && !RF.hit)) {
      const [sx, sy] = this.toScreen(this.s.lavaRock.x, this.s.lavaRock.y)
      if (this.onScreen(sx, sy, 300)) drawLavaRock(g, sx, sy, t, this.prompt?.lava, isIce(this.s.moon))
    }
    if (RF && !RF.hit) {
      const [sx, sy] = this.toScreen(RF.x, RF.y)
      drawRockFall(g, sx, sy, Math.min(1, RF.t / ROCK_FALL_T), t, isIce(this.s.moon))
    }
    // jefe final: grietas del suelo y muro de la arena
    const F = this.final
    const fS = F ? (x, y) => this.toScreen(this.arena.x + x, this.arena.y + y) : null
    if (F) drawFinalGround(g, F, fS, t)
    // regalo
    if (this.event) {
      const [ex, ey] = this.toScreen(zoneX(this.event.zone) + this.event.x, zoneY(this.event.zone) + this.event.y)
      if (this.onScreen(ex, ey)) drawGift(g, ex, ey, t, this.event.ttl)
    }
    // astronauta perdido
    if (this.s.lost) {
      const L = this.s.lost
      const [lx, ly] = this.toScreen(L.x, L.y)
      if (this.onScreen(lx, ly, 120)) drawStray(g, visitorById(L.id), lx, ly, L.a, L.walk, L.moving, t, !L.follow, this.dist(L.x, L.y) < 160)
    }
    // robots
    for (const rb of this.robots) {
      const b = this.s.bays[rb.bay]
      const m = this.bot(b)
      const [sx, sy] = this.toScreen(zoneX(rb.zone) + rb.x, zoneY(rb.zone) + rb.y)
      if (this.onScreen(sx, sy, m.r * 2)) drawRobot(g, m.id, sx, sy, m.r, rb.a, t, b.load, m.tank)
    }
    // cristales y piezas
    for (const c of this.crystals) {
      const [sx, sy] = this.toScreen(c.x, c.y)
      if (this.onScreen(sx, sy)) drawCrystal(g, sx, sy, t)
    }
    // zonas marcadas y avisos del jefe final (en el suelo)
    if (F) {
      for (const m of this.marks) { const [sx, sy] = this.toScreen(m.x, m.y); if (this.onScreen(sx, sy)) drawMark(g, sx, sy, m, t) }
      drawFinalWarnings(g, F, fS)
    }
    // estela del vehículo (polvo, marcas de neumático, chispas), debajo del barrendero
    trailDraw(g, this, (x, y) => this.toScreen(x, y))
    // barrendero, vehículo, herramienta y arma (contra el jefe final, a pie y solo con el arma)
    if (F) this.drawHero(g, t, false, true)
    else this.drawHero(g, t, true)
    for (const m of this.mates) if (!m.hidden) this.drawMate(g, m, t)
    // entrando o saliendo de la base: la cúpula tapa al barrendero (pasa por debajo, no por encima)
    if (this.underRoof() && this.onScreen(bx, by, BASE.r * 3)) {
      g.save()
      g.beginPath(); g.arc(bx, by, BASE.r * 1.02, 0, Math.PI * 2); g.clip()
      drawBase(g, bx, by, BASE.r, t, this.doorNear())
      g.restore()
    }
    // enemigos y disparos
    for (const e of this.enemies) {
      const [sx, sy] = this.toScreen(e.x, e.y)
      if (!this.onScreen(sx, sy)) continue
      // polilla de nieve: de lejos solo se ve su sombra
      if (ENEMIES[e.type].hidden && isIce(this.s.moon) && Math.hypot(sx - this.W / 2, sy - this.H / 2) > 170) {
        g.fillStyle = 'rgba(15,23,42,0.18)'; g.beginPath(); g.ellipse(sx + 3, sy + 5, 11, 8, 0, 0, Math.PI * 2); g.fill()
        continue
      }
      drawEnemy(g, e, sx, sy, t)
    }
    if (F) drawFinalBoss(g, F, fS, t)

    for (const b of this.bullets) {
      const [sx, sy] = this.toScreen(b.x, b.y)
      drawBullet(g, sx, sy, b.a, b.color)
    }
    for (const o of this.orbs) {
      const [sx, sy] = this.toScreen(o.x, o.y)
      if (this.onScreen(sx, sy)) (o.fin ? drawFinalOrb : drawOrb)(g, sx, sy, o.r, o.color)
    }
    g.globalAlpha = 1
    for (const b of this.blasts) {
      if (b.cave) continue
      const [sx, sy] = this.toScreen(b.x, b.y)
      drawBlast(g, sx, sy, b.r, b.t, b.color)
    }
    const cx = this.W / 2, cy = this.H / 2
    const p = this.pl
    // partículas volando a la mochila
    const bpx = cx - Math.cos(p.a) * (BODY_R + 1), bpy = cy - Math.sin(p.a) * (BODY_R + 1)
    const dustCol = `rgba(${P.dust.join(',')},0.95)`
    for (const q of this.particles) {
      const [x0, y0] = this.toScreen(q.x0, q.y0)
      const k = q.t * q.t
      let tx = bpx, ty = bpy
      if (q.mate) { const [mx, my] = this.toScreen(q.mate.x, q.mate.y); tx = mx - Math.cos(q.mate.a) * (BODY_R + 1); ty = my - Math.sin(q.mate.a) * (BODY_R + 1) }
      drawDustParticle(g, q, x0 + (tx - x0) * k + Math.sin(q.t * Math.PI) * q.arc * 0.3, y0 + (ty - y0) * k - Math.sin(q.t * Math.PI) * 18, dustCol)
    }
    for (const [sx, sy, b, prog] of tags) drawMineralTag(g, sx, sy, b, prog)
    // durante el jefe final sobra todo lo que no es la pelea
    if (!F) {
      this.drawCanister(g)
      this.drawCompass(g)
      this.drawLostArrow(g)
      this.drawLavaArrow(g)
      this.drawCaveRadar(g)
      this.drawPrompt(g)
    }
    this.drawFloats(g, false)
    if (!F && this.guide?.scene === 'moon') { const [gx, gy] = this.toScreen(this.guide.x, this.guide.y); this.drawGuide(g, gx, gy, this.W / 2, this.H / 2, t) }
    if (this.hurtFlash > 0) {
      g.fillStyle = `rgba(220,38,38,${this.hurtFlash * 0.25})`
      g.fillRect(0, 0, this.W, this.H)
    }
  }

  start() {
    this.kd = (e) => !e.repeat && this.onKey(e, true)
    this.ku = (e) => this.onKey(e, false)
    this.blur = () => this.keys.clear()
    window.addEventListener('keydown', this.kd)
    window.addEventListener('keyup', this.ku)
    window.addEventListener('blur', this.blur)
    const loop = (now) => {
      const dt = Math.min(0.1, (now - this.last) / 1000)
      this.last = now
      this.update(dt)
      this.draw()
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
    this.vis = () => this.setBackground(document.hidden)
    document.addEventListener('visibilitychange', this.vis)
    if (document.hidden) this.setBackground(true)
  }

  // ¿Tiene que seguir el juego aunque la ventana quede detrás? Solo online: los demás siguen jugando
  keepAlive() {
    return !!this.net
  }

  // Con la ventana detrás (alt-tab, otra pestaña) el navegador deja de llamar a requestAnimationFrame
  // y los relojes de la página van a 1 vez por segundo; los de un worker no, así que se mueve con uno
  setBackground(on) {
    if (!on) { this.bgWorker?.terminate(); this.bgWorker = null; return }
    if (this.bgWorker) return
    const url = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' }))
    this.bgWorker = new Worker(url)
    this.bgWorker.onmessage = () => {
      const now = performance.now()
      const dt = Math.min(0.1, (now - this.last) / 1000)
      this.last = now
      if (this.keepAlive()) this.update(dt) // sin dibujar: no se ve
    }
  }

  stop() {
    cancelAnimationFrame(this.raf)
    document.removeEventListener('visibilitychange', this.vis)
    this.setBackground(false)
    window.removeEventListener('keydown', this.kd)
    window.removeEventListener('keyup', this.ku)
    window.removeEventListener('blur', this.blur)
  }
}
