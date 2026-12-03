// Logros: se comprueban continuamente y cada uno da un premio en monedas al conseguirlo.
// test(s) recibe el estado de la partida.
const st = (s, k) => (s.stats && s.stats[k]) || 0
const robots = (s) => s.bays.filter((b) => b.model >= 0)

export const ACHIEVEMENTS = [
  { id: 'sweep1', icon: '🧹', name: 'Primeros pasos', desc: 'Barre 10 kg de polvo', reward: 20, test: (s) => s.total >= 10 },
  { id: 'sweep2', icon: '🧹', name: 'Barrendero', desc: 'Barre 1.000 kg de polvo', reward: 300, test: (s) => s.total >= 1000 },
  { id: 'sweep3', icon: '🌪️', name: 'Huracán lunar', desc: 'Barre 1.000.000 kg de polvo', reward: 100000, test: (s) => s.total >= 1e6 },
  { id: 'sell', icon: '💰', name: 'Primera venta', desc: 'Descarga polvo en la Tolva de la base', reward: 25, test: (s) => st(s, 'sold') > 0 },
  { id: 'rich', icon: '🤑', name: 'Millonario', desc: 'Ten 1.000.000 de monedas a la vez', reward: 50000, test: (s) => s.coins >= 1e6 },
  { id: 'zone1', icon: '✨', name: 'Rincón impecable', desc: 'Deja una mini-zona limpia al 100 %', reward: 100, test: (s) => s.done.length >= 1 },
  { id: 'zone9', icon: '🗺️', name: 'Barrio limpio', desc: 'Limpia 9 mini-zonas', reward: 2000, test: (s) => s.done.length >= 9 },
  { id: 'moon2', icon: '🌕', name: 'Luna reluciente', desc: 'Limpia una luna entera', reward: 1e6, test: (s) => s.moon >= 1 },
  { id: 'robot1', icon: '🤖', name: 'Ayudante', desc: 'Compra tu primer robot', reward: 150, test: (s) => robots(s).length >= 1 },
  { id: 'robot4', icon: '🤖', name: 'Flota completa', desc: 'Ten robots en las 4 bahías', reward: 5000, test: (s) => robots(s).length >= 4 },
  { id: 'ufo', icon: '🛸', name: 'Encuentro cercano', desc: 'Consigue un robot OVNI', reward: 200000, test: (s) => s.bays.some((b) => b.model >= 8) },
  { id: 'veh1', icon: '🛴', name: 'Sobre ruedas', desc: 'Compra tu primer vehículo', reward: 100, test: (s) => (s.lv.veh || 0) >= 1 },
  { id: 'light', icon: '🔦', name: 'Con luz propia', desc: 'Consigue una nave con luz para entrar en las cuevas', reward: 100000, test: (s) => (s.lv.veh || 0) >= 6 },
  { id: 'gun', icon: '🔫', name: 'Armado', desc: 'Compra tu primera arma', reward: 50, test: (s) => (s.lv.gun || 0) >= 1 },
  { id: 'kill1', icon: '👾', name: 'Primera caza', desc: 'Derrota a un enemigo', reward: 30, test: (s) => st(s, 'kills') >= 1 },
  { id: 'kill50', icon: '👾', name: 'Cazador', desc: 'Derrota a 50 enemigos', reward: 3000, test: (s) => st(s, 'kills') >= 50 },
  { id: 'kill500', icon: '☠️', name: 'Exterminador', desc: 'Derrota a 500 enemigos', reward: 80000, test: (s) => st(s, 'kills') >= 500 },
  { id: 'titan', icon: '🦑', name: 'Caza mayor', desc: 'Derrota a un Titán', reward: 1500, test: (s) => st(s, 'kill_titan') >= 1 },
  { id: 'crystal', icon: '💎', name: 'Brillos lunares', desc: 'Recoge 10 cristales', reward: 500, test: (s) => st(s, 'crystals') >= 10 },
  { id: 'cave1', icon: '🕳️', name: 'Espeleólogo', desc: 'Descubre una cueva oculta', reward: 1000, test: (s) => (s.caves || []).length >= 1 },
  { id: 'cave4', icon: '🧭', name: 'Mapa completo', desc: 'Descubre las 4 cuevas', reward: 50000, test: (s) => (s.caves || []).length >= 4 },
  { id: 'chest', icon: '🧰', name: 'Cazatesoros', desc: 'Abre 10 cofres en las cuevas', reward: 20000, test: (s) => st(s, 'chests') >= 10 },
  { id: 'boss1', icon: '⚔️', name: 'Matagigantes', desc: 'Derrota a un jefe de cueva', reward: 100000, test: (s) => (s.bosses || []).length >= 1 },
  { id: 'boss4', icon: '👑', name: 'Leyenda lunar', desc: 'Derrota a los 4 jefes', reward: 1e6, test: (s) => (s.bosses || []).length >= 4 },
  { id: 'super', icon: '🌟', name: 'De vuelta a casa', desc: 'Construye la Supernave estelar', reward: 2e6, test: (s) => s.superShip },
  { id: 'build1', icon: '🛠️', name: 'Ingeniero lunar', desc: 'Construye tu primera estructura (tecla B)', reward: 40, test: (s) => st(s, 'built') >= 1 },
  { id: 'belt50', icon: '➡️', name: 'Red de cintas', desc: 'Ten 50 cintas transportadoras', reward: 4000, test: (s) => (s.builds || []).filter((b) => b.k === 'belt').length >= 50 },
  { id: 'beltSold', icon: '📦', name: 'Entrega automática', desc: 'Vende 1.000 kg de polvo con las cintas', reward: 8000, test: (s) => st(s, 'beltSold') >= 1000 },
  { id: 'death', icon: '🪦', name: 'Gajes del oficio', desc: 'Que te derroten una vez', reward: 50, test: (s) => st(s, 'deaths') >= 1 },
]
