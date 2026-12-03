// Trajes del barrendero: se compran y se eligen en el Vestuario de la base.
// main/shade = degradado del traje · stripe = franja, guantes y puntera · helmet = casco · visor = cristal
export const SUITS = [
  { id: 'white', name: 'Clásico', cost: 0, main: '#ffffff', shade: '#cbd5e1', stripe: '#f97316', helmet: '#f8fafc', visor: ['#38bdf8', '#1e3a8a'] },
  { id: 'orange', name: 'Naranja de obra', cost: 500, main: '#fdba74', shade: '#ea580c', stripe: '#1f2937', helmet: '#ffedd5', visor: ['#fde047', '#a16207'] },
  { id: 'red', name: 'Rojo bombero', cost: 1500, main: '#fca5a5', shade: '#dc2626', stripe: '#facc15', helmet: '#fee2e2', visor: ['#38bdf8', '#1e3a8a'] },
  { id: 'blue', name: 'Azul marino', cost: 3000, main: '#93c5fd', shade: '#1d4ed8', stripe: '#f8fafc', helmet: '#dbeafe', visor: ['#a5f3fc', '#0e7490'] },
  { id: 'green', name: 'Verde explorador', cost: 6000, main: '#86efac', shade: '#15803d', stripe: '#78350f', helmet: '#dcfce7', visor: ['#bef264', '#3f6212'] },
  { id: 'purple', name: 'Morado cósmico', cost: 12000, main: '#d8b4fe', shade: '#7e22ce', stripe: '#f0abfc', helmet: '#f3e8ff', visor: ['#f0abfc', '#701a75'] },
  { id: 'pink', name: 'Rosa chicle', cost: 25000, main: '#fbcfe8', shade: '#db2777', stripe: '#ffffff', helmet: '#fdf2f8', visor: ['#f9a8d4', '#831843'] },
  { id: 'black', name: 'Negro sigilo', cost: 60000, main: '#475569', shade: '#0f172a', stripe: '#ef4444', helmet: '#334155', visor: ['#ef4444', '#450a0a'] },
  { id: 'mint', name: 'Menta helada', cost: 150000, main: '#ccfbf1', shade: '#14b8a6', stripe: '#0f766e', helmet: '#f0fdfa', visor: ['#e0f2fe', '#0369a1'] },
  { id: 'gold', name: 'Dorado de lujo', cost: 500000, main: '#fef08a', shade: '#ca8a04', stripe: '#7c2d12', helmet: '#fef9c3', visor: ['#fde68a', '#78350f'] },
]
export const suitById = (id) => SUITS.find((x) => x.id === id) || SUITS[0]
