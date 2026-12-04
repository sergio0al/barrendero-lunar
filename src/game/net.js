// Conexión entre navegadores con PeerJS (WebRTC).
// El servidor gratuito de PeerJS solo sirve para que los dos navegadores se encuentren con el código de sala;
// después los mensajes van directos de uno a otro. No se guarda nada fuera.
import Peer from 'peerjs'

const PREFIX = 'barrendero-lunar-'
const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // sin letras que se confunden (I/1, O/0)
const newCode = () => Array.from({ length: 5 }, () => ABC[Math.floor(Math.random() * ABC.length)]).join('')
export const cleanCode = (code) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')

// Mensajes de error de PeerJS, en cristiano
export function netError(err) {
  const t = err?.type
  if (t === 'peer-unavailable') return 'No existe ninguna sala con ese código (o el anfitrión la ha cerrado)'
  if (t === 'network' || t === 'server-error' || t === 'socket-error' || t === 'socket-closed') return 'No se puede conectar con el servidor de salas. ¿Tienes internet?'
  if (t === 'browser-incompatible') return 'Este navegador no permite jugar online'
  return 'Error de conexión' + (t ? ` (${t})` : '')
}

// Anfitrión: abre una sala y acepta invitados. onJoin(conn) devuelve false si no cabe.
export function hostRoom({ onReady, onJoin, onLeave, onData, onError }) {
  let peer = null
  let tries = 0
  let closed = false
  const open = () => {
    const code = newCode()
    peer = new Peer(PREFIX + code)
    peer.on('open', () => onReady(code))
    peer.on('error', (err) => {
      if (err.type === 'unavailable-id' && tries++ < 5) { peer.destroy(); open() } // código ya en uso: otro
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
  return { close: () => { closed = true; peer?.destroy() } }
}

// Invitado: se conecta a la sala del código
export function joinRoom(code, { onOpen, onData, onClose, onError }) {
  const peer = new Peer()
  let conn = null
  let done = false
  const end = (fn, arg) => { if (done) return; done = true; fn(arg) }
  peer.on('open', () => {
    conn = peer.connect(PREFIX + cleanCode(code), { reliable: true })
    conn.on('open', () => onOpen())
    conn.on('data', (d) => onData(d))
    conn.on('close', () => end(onClose))
    conn.on('error', (err) => end(onError, err))
  })
  peer.on('error', (err) => end(onError, err))
  return {
    send: (d) => { if (conn?.open) conn.send(d) },
    close: () => { done = true; peer.destroy() },
  }
}
