// Conexión entre navegadores con PeerJS (WebRTC).
// El servidor gratuito de PeerJS solo sirve para que los dos navegadores se encuentren con el código de sala;
// después los mensajes van directos de uno a otro. No se guarda nada fuera.
import Peer from 'peerjs'

const PREFIX = 'barrendero-lunar-'
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // sin letras que se confunden (I/1, O/0)
const newCode = () => Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('')
export const cleanCode = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

// Servidores para que dos ordenadores se encuentren aunque estén en redes distintas (casa, wifi del portátil,
// datos del móvil…). STUN: averigua tu dirección pública. TURN: si no hay camino directo (routers estrictos,
// redes de empresa o de universidad), los mensajes pasan por él. Son los de PeerJS más algunos STUN de repuesto.
const ICE = [
  { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] },
  { urls: ['turn:eu-0.turn.peerjs.com:3478', 'turn:us-0.turn.peerjs.com:3478'], username: 'peerjs', credential: 'peerjsp' },
]
const opts = (relay = false) => ({ config: { iceServers: ICE, ...(relay ? { iceTransportPolicy: 'relay' } : {}) } })

// Mensajes de error de PeerJS, en cristiano
export function netError(err) {
  const t = err?.type
  if (t === 'peer-unavailable') return 'No existe ninguna sala con ese código (o el anfitrión la ha cerrado). Revisa el código y que el anfitrión tenga la sala abierta'
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'No se puede conectar con el servidor de salas. ¿Tienes internet?'
  if (t === 'browser-incompatible') return 'Este navegador no permite jugar online'
  if (t === 'timeout' || t === 'negotiation-failed') return 'No se ha podido conectar con el anfitrión: vuestras redes no se dejan hablar. Prueba con otra wifi o con los datos del móvil'
  return 'Error de conexión' + (t ? ` (${t})` : '')
}

// Anfitrión: abre una sala y acepta invitados. onJoin(conn) devuelve false si no cabe.
// Si se corta la conexión con el servidor de salas (wifi que se cae, pestaña en segundo plano mucho rato…),
// se vuelve a conectar con el mismo código: si no, los invitados nuevos ya no encuentran la sala.
export function hostRoom({ onReady, onJoin, onLeave, onData, onError }) {
  let peer = null
  let tries = 0
  let closed = false
  let ready = false
  let retry = null
  const again = () => {
    if (closed || retry || !peer || peer.destroyed) return
    retry = setTimeout(() => { retry = null; if (!closed && peer.disconnected && !peer.destroyed) peer.reconnect() }, 1500)
  }
  const open = () => {
    const code = newCode()
    peer = new Peer(PREFIX + code, opts())
    peer.on('open', () => { tries = 0; if (!ready) { ready = true; onReady(code) } })
    peer.on('disconnected', again)
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id' && !ready && tries++ < 5) { peer.destroy(); open() } // código ya en uso: otro
      else if (ready && ['network', 'server-error', 'socket-error', 'socket-closed', 'disconnected'].includes(err.type)) again() // ya había sala: reintenta
      else if (ready && err.type === 'peer-unavailable') { /* un invitado que se fue: no pasa nada */ }
      else if (!closed) onError(err)
    })
    peer.on('connection', (conn) => {
      let joined = false
      conn.on('open', () => {
        joined = onJoin(conn)
        if (!joined) { conn.send({ t: 'full' }); setTimeout(() => conn.close(), 500) }
      })
      conn.on('data', (d) => joined && onData(conn, d))
      const leave = () => { if (joined) { joined = false; onLeave(conn) } }
      conn.on('close', leave)
      conn.on('error', leave)
    })
  }
  open()
  // al volver a la pestaña, si se había cortado, reconecta ya
  const vis = () => { if (!document.hidden && peer?.disconnected) again() }
  document.addEventListener('visibilitychange', vis)
  return { close: () => { closed = true; clearTimeout(retry); document.removeEventListener('visibilitychange', vis); peer?.destroy() } }
}

// Invitado: se conecta a la sala del código. Si no lo consigue en un rato, lo vuelve a intentar
// (el último intento, forzando el servidor TURN, que funciona aunque las redes no se dejen hablar directamente)
const TRY_MS = 12000
export function joinRoom(code, { onOpen, onData, onClose, onError }) {
  let peer = null
  let conn = null
  let done = false
  let opened = false
  let attempt = 0
  let timer = null
  const end = (fn, arg) => { if (done) return; done = true; clearTimeout(timer); fn(arg) }
  const fail = (err) => {
    if (done || opened) return
    clearTimeout(timer)
    const last = attempt >= 2
    // sala que no existe: un reintento corto (puede que el anfitrión se esté reconectando) y luego error
    if (last || (err?.type === 'peer-unavailable' && attempt >= 1) || err?.type === 'browser-incompatible') { const old = peer; peer = null; old?.destroy(); end(onError, err); return }
    attempt++
    const old = peer
    peer = null
    old?.destroy()
    setTimeout(start, err?.type === 'peer-unavailable' ? 2500 : 500)
  }
  const start = () => {
    if (done) return
    const relay = attempt === 2
    const me = new Peer(opts(relay))
    peer = me
    const cur = () => peer === me // los avisos de un intento anterior (ya cerrado) no cuentan
    timer = setTimeout(() => cur() && fail({ type: 'timeout' }), TRY_MS)
    me.on('open', () => {
      if (!cur()) return
      const c = me.connect(PREFIX + cleanCode(code), { reliable: true })
      conn = c
      c.on('open', () => { if (done || !cur()) return; opened = true; clearTimeout(timer); onOpen() })
      c.on('data', (d) => cur() && onData(d))
      c.on('close', () => cur() && (opened ? end(onClose) : fail({ type: 'negotiation-failed' })))
      c.on('error', (err) => cur() && (opened ? end(onError, err) : fail(err)))
    })
    me.on('error', (err) => cur() && (opened ? end(onError, err) : fail(err)))
  }
  start()
  return {
    send: (d) => { if (conn?.open) conn.send(d) },
    close: () => { done = true; clearTimeout(timer); peer?.destroy() },
  }
}
