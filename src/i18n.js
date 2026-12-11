// Idiomas de la interfaz: español (el de siempre), inglés y alemán. Se elige en Ajustes y se guarda
// en este navegador (settings.lang). t('clave', { n: 3 }) devuelve el texto en el idioma elegido;
// si a un idioma le falta una clave, sale en español.
import { useEffect, useState } from 'react'
import { onSettings, settings } from './settings'
import { translate } from './i18n-texts'

export const LANGS = [
  { id: 'es', name: 'Español' },
  { id: 'en', name: 'English' },
  { id: 'de', name: 'Deutsch' },
]

const T = {
  es: {
    // ajustes
    'set.title': 'AJUSTES', 'set.sound': 'Sonido', 'set.music': 'Música', 'set.sfx': 'Efectos', 'set.image': 'Imagen',
    'set.full': 'Pantalla completa', 'set.shake': 'Temblor de pantalla', 'set.fps': 'Mostrar FPS', 'set.lang': 'Idioma', 'set.ok': 'Aceptar',
    // menú de inicio
    'menu.tagline': 'Flota de Limpieza Estelar · Estación B-07. Tu nave se estrelló. La Luna está llena de polvo. Hay trabajo que hacer.',
    'menu.pick': 'Selecciona una partida', 'menu.join': 'Unirse a partida online', 'menu.settings': '⚙ Ajustes', 'menu.patches': 'Últimas actualizaciones',
    'menu.keys': 'En partida:', 'menu.kPause': 'pausa', 'menu.kAch': 'logros', 'menu.kCave': 'entrar en cuevas',
    'slot.slot': 'Ranura {n}', 'slot.saved': 'Guardada', 'slot.savedAt': 'Guardada {d}', 'slot.game': 'Partida {n}', 'slot.moon': 'Satélite',
    'slot.sectors': 'Sectores', 'slot.robots': 'Robots', 'slot.ship': 'Nave', 'slot.built': 'Montada ✓', 'slot.parts': '{n}/{m} piezas',
    'slot.continue': 'Continuar', 'slot.sure': '¿Seguro?', 'slot.delete': 'Borrar', 'slot.empty': 'Vacía', 'slot.noData': 'Sin datos de operario', 'slot.new': 'Nueva partida',
    'join.title': 'UNIRSE A PARTIDA', 'join.help': 'Pide el código a tu amigo: lo ve en su menú de pausa (Esc → Jugar online → Crear sala).',
    'join.code': 'CÓDIGO', 'join.with': 'Entrar con', 'join.emptySlot': 'Ranura {n} vacía', 'join.emptyHint': '(empiezas de cero y se guarda aquí)',
    'join.none': 'Sin partida', 'join.noneHint': '(empiezas de cero y no se guarda)', 'join.cancel': 'Cancelar', 'join.go': 'Unirse',
    // pausa
    'pause.sub': 'Partida {n} · en pausa', 'pause.title': 'PAUSA', 'pause.resume': 'Continuar', 'pause.p2off': 'Quitar jugador 2',
    'pause.p2on': 'Añadir jugador 2 (mismo teclado)', 'pause.p2help': 'J1: WASD · Espacio dispara · J2: flechas · Enter dispara. Compartís bidón, dinero y vida.',
    'pause.online': 'Jugar online', 'pause.opening': 'Abriendo sala…', 'pause.host': 'Crear sala',
    'pause.codeHelp': 'Dile este código a tus amigos (Menú de inicio → Unirse a partida online):',
    'pause.connected': 'Conectados: {n} / {m}. Se juega en tu partida (y se guarda en ella).', 'pause.close': 'Cerrar sala', 'pause.retry': 'Reintentar',
    'pause.exit': 'Guardar y salir al menú', 'pause.back': 'volver al juego',
    // muerte
    'death.down': 'TE HAN DERRIBADO', 'death.dead': 'HAS MUERTO', 'death.downText': 'Tus compañeros siguen luchando contra el jefe. Si ganan, cobras igual.',
    'death.deadText': 'Pierdes el polvo que llevabas en el bidón. Reapareces en la base.', 'death.watch': '👁 Observar', 'death.respawn': '↻ Reaparecer',
    // HUD
    'hud.operator': 'Operario B-07', 'hud.hp': 'Integridad', 'hud.stamina': 'Estamina', 'hud.tired': 'CANSADO', 'hud.refinery': 'Refinería',
    'hud.difficulty': 'Dificultad', 'hud.diffVal': '×{hp} vida · ×{dmg} daño ({n} jugadores)', 'hud.weapon': 'Arma', 'hud.vehicle': 'Vehículo',
    'hud.parts': 'Piezas nave', 'hud.built': 'Montada ✓', 'hud.ach': 'Logros', 'hud.help': 'Instrucciones',
    'team.title': 'Contador del equipo', 'team.players': '{n} jugadores', 'team.swept': 'kg barridos entre todos', 'team.next': 'Meta del equipo: {g} kg',
    'team.reached': '¡Meta del equipo: {g} kg! +{c} monedas para cada uno',
  },
  en: {
    'set.title': 'SETTINGS', 'set.sound': 'Sound', 'set.music': 'Music', 'set.sfx': 'Effects', 'set.image': 'Display',
    'set.full': 'Fullscreen', 'set.shake': 'Screen shake', 'set.fps': 'Show FPS', 'set.lang': 'Language', 'set.ok': 'OK',
    'menu.tagline': 'Stellar Cleaning Fleet · Station B-07. Your ship crashed. The Moon is full of dust. There is work to do.',
    'menu.pick': 'Choose a save', 'menu.join': 'Join online game', 'menu.settings': '⚙ Settings', 'menu.patches': 'Latest updates',
    'menu.keys': 'In game:', 'menu.kPause': 'pause', 'menu.kAch': 'achievements', 'menu.kCave': 'enter caves',
    'slot.slot': 'Slot {n}', 'slot.saved': 'Saved', 'slot.savedAt': 'Saved {d}', 'slot.game': 'Save {n}', 'slot.moon': 'Moon',
    'slot.sectors': 'Sectors', 'slot.robots': 'Robots', 'slot.ship': 'Ship', 'slot.built': 'Built ✓', 'slot.parts': '{n}/{m} parts',
    'slot.continue': 'Continue', 'slot.sure': 'Sure?', 'slot.delete': 'Delete', 'slot.empty': 'Empty', 'slot.noData': 'No operator data', 'slot.new': 'New game',
    'join.title': 'JOIN GAME', 'join.help': 'Ask your friend for the code: it is in their pause menu (Esc → Play online → Create room).',
    'join.code': 'CODE', 'join.with': 'Join with', 'join.emptySlot': 'Empty slot {n}', 'join.emptyHint': '(start from scratch, saved here)',
    'join.none': 'No save', 'join.noneHint': '(start from scratch, not saved)', 'join.cancel': 'Cancel', 'join.go': 'Join',
    'pause.sub': 'Save {n} · paused', 'pause.title': 'PAUSED', 'pause.resume': 'Continue', 'pause.p2off': 'Remove player 2',
    'pause.p2on': 'Add player 2 (same keyboard)', 'pause.p2help': 'P1: WASD · Space shoots · P2: arrows · Enter shoots. You share bucket, money and health.',
    'pause.online': 'Play online', 'pause.opening': 'Opening room…', 'pause.host': 'Create room',
    'pause.codeHelp': 'Give this code to your friends (Start menu → Join online game):',
    'pause.connected': 'Connected: {n} / {m}. You play in your save (and it is saved there).', 'pause.close': 'Close room', 'pause.retry': 'Retry',
    'pause.exit': 'Save and quit to menu', 'pause.back': 'back to the game',
    'death.down': 'YOU WERE KNOCKED DOWN', 'death.dead': 'YOU DIED', 'death.downText': 'Your teammates keep fighting the boss. If they win, you get paid too.',
    'death.deadText': 'You lose the dust in your bucket. You respawn at the base.', 'death.watch': '👁 Spectate', 'death.respawn': '↻ Respawn',
    'hud.operator': 'Operator B-07', 'hud.hp': 'Integrity', 'hud.stamina': 'Stamina', 'hud.tired': 'TIRED', 'hud.refinery': 'Refinery',
    'hud.difficulty': 'Difficulty', 'hud.diffVal': '×{hp} health · ×{dmg} damage ({n} players)', 'hud.weapon': 'Weapon', 'hud.vehicle': 'Vehicle',
    'hud.parts': 'Ship parts', 'hud.built': 'Built ✓', 'hud.ach': 'Achievements', 'hud.help': 'Instructions',
    'team.title': 'Team counter', 'team.players': '{n} players', 'team.swept': 'kg swept by everyone', 'team.next': 'Team goal: {g} kg',
    'team.reached': 'Team goal: {g} kg! +{c} coins for everyone',
  },
  de: {
    'set.title': 'EINSTELLUNGEN', 'set.sound': 'Ton', 'set.music': 'Musik', 'set.sfx': 'Effekte', 'set.image': 'Bild',
    'set.full': 'Vollbild', 'set.shake': 'Bildschirmwackeln', 'set.fps': 'FPS anzeigen', 'set.lang': 'Sprache', 'set.ok': 'OK',
    'menu.tagline': 'Stellare Reinigungsflotte · Station B-07. Dein Schiff ist abgestürzt. Der Mond ist voller Staub. Es gibt Arbeit.',
    'menu.pick': 'Spielstand wählen', 'menu.join': 'Online-Spiel beitreten', 'menu.settings': '⚙ Einstellungen', 'menu.patches': 'Neueste Updates',
    'menu.keys': 'Im Spiel:', 'menu.kPause': 'Pause', 'menu.kAch': 'Erfolge', 'menu.kCave': 'Höhlen betreten',
    'slot.slot': 'Platz {n}', 'slot.saved': 'Gespeichert', 'slot.savedAt': 'Gespeichert {d}', 'slot.game': 'Spielstand {n}', 'slot.moon': 'Mond',
    'slot.sectors': 'Sektoren', 'slot.robots': 'Roboter', 'slot.ship': 'Schiff', 'slot.built': 'Gebaut ✓', 'slot.parts': '{n}/{m} Teile',
    'slot.continue': 'Weiter', 'slot.sure': 'Sicher?', 'slot.delete': 'Löschen', 'slot.empty': 'Leer', 'slot.noData': 'Keine Bedienerdaten', 'slot.new': 'Neues Spiel',
    'join.title': 'SPIEL BEITRETEN', 'join.help': 'Frag deinen Freund nach dem Code: Er steht in seinem Pausenmenü (Esc → Online spielen → Raum erstellen).',
    'join.code': 'CODE', 'join.with': 'Beitreten mit', 'join.emptySlot': 'Leerer Platz {n}', 'join.emptyHint': '(du fängst neu an, wird hier gespeichert)',
    'join.none': 'Kein Spielstand', 'join.noneHint': '(du fängst neu an, wird nicht gespeichert)', 'join.cancel': 'Abbrechen', 'join.go': 'Beitreten',
    'pause.sub': 'Spielstand {n} · pausiert', 'pause.title': 'PAUSE', 'pause.resume': 'Weiter', 'pause.p2off': 'Spieler 2 entfernen',
    'pause.p2on': 'Spieler 2 hinzufügen (gleiche Tastatur)', 'pause.p2help': 'S1: WASD · Leertaste schießt · S2: Pfeile · Enter schießt. Ihr teilt Behälter, Geld und Leben.',
    'pause.online': 'Online spielen', 'pause.opening': 'Raum wird geöffnet…', 'pause.host': 'Raum erstellen',
    'pause.codeHelp': 'Gib deinen Freunden diesen Code (Startmenü → Online-Spiel beitreten):',
    'pause.connected': 'Verbunden: {n} / {m}. Gespielt wird in deinem Spielstand (und dort gespeichert).', 'pause.close': 'Raum schließen', 'pause.retry': 'Erneut versuchen',
    'pause.exit': 'Speichern und zum Menü', 'pause.back': 'zurück zum Spiel',
    'death.down': 'DU BIST AM BODEN', 'death.dead': 'DU BIST GESTORBEN', 'death.downText': 'Deine Mitspieler kämpfen weiter gegen den Boss. Gewinnen sie, wirst du auch bezahlt.',
    'death.deadText': 'Du verlierst den Staub in deinem Behälter. Du erscheinst in der Basis wieder.', 'death.watch': '👁 Zuschauen', 'death.respawn': '↻ Wiedererscheinen',
    'hud.operator': 'Bediener B-07', 'hud.hp': 'Integrität', 'hud.stamina': 'Ausdauer', 'hud.tired': 'ERSCHÖPFT', 'hud.refinery': 'Raffinerie',
    'hud.difficulty': 'Schwierigkeit', 'hud.diffVal': '×{hp} Leben · ×{dmg} Schaden ({n} Spieler)', 'hud.weapon': 'Waffe', 'hud.vehicle': 'Fahrzeug',
    'hud.parts': 'Schiffsteile', 'hud.built': 'Gebaut ✓', 'hud.ach': 'Erfolge', 'hud.help': 'Anleitung',
    'team.title': 'Teamzähler', 'team.players': '{n} Spieler', 'team.swept': 'kg von allen gefegt', 'team.next': 'Teamziel: {g} kg',
    'team.reached': 'Teamziel: {g} kg! +{c} Münzen für alle',
  },
}

export const lang = () => (T[settings().lang] ? settings().lang : 'en')
export const locale = () => ({ es: 'es-ES', en: 'en-GB', de: 'de-DE' })[lang()]

export function t(key, vars) {
  let s = T[lang()][key] ?? T.es[key] ?? key
  if (vars) for (const k in vars) s = s.replaceAll(`{${k}}`, vars[k])
  return s
}

// Para los componentes: se vuelven a pintar al cambiar de idioma
export function useLang() {
  const [, setL] = useState(lang())
  useEffect(() => onSettings((v) => setL(v.lang)), [])
  return t
}

// Textos del juego escritos en español en los datos (salas, armas, avisos…) → idioma elegido
export const tr = (s) => (lang() === 'es' ? s : translate(s, lang() === 'en' ? 0 : 1))
// Texto con números en los tres idiomas a la vez: L(`Barre ${n} kg`, `Sweep ${n} kg`, `Fege ${n} kg`)
export const L = (es, en, de) => ({ es, en, de })[lang()]

// Texto dibujado en el canvas (rótulos de salas, tripulación, salidas, avisos en pantalla…): se traduce
// al dibujarlo, con caché, así no hace falta tocar cada dibujo. En español no hace nada.
const cache = new Map()
function trCanvas(s) {
  if (lang() === 'es' || typeof s !== 'string') return s
  const k = lang() + s
  let v = cache.get(k)
  if (v === undefined) {
    if (cache.size > 4000) cache.clear()
    v = tr(s)
    cache.set(k, v)
  }
  return v
}
if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.__tr) {
  for (const C of [CanvasRenderingContext2D, typeof OffscreenCanvasRenderingContext2D !== 'undefined' ? OffscreenCanvasRenderingContext2D : null]) {
    if (!C) continue
    const P = C.prototype
    P.__tr = true
    for (const f of ['fillText', 'strokeText', 'measureText']) {
      const orig = P[f]
      P[f] = function (text, ...rest) { return orig.call(this, trCanvas(text), ...rest) }
    }
  }
}
