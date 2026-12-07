// Lo que te cuenta el encargado de cada sala cuando la compras (el barrendero entra solo y
// se gira a hablar con él). lines = lo que dice · buys = lo que se compra allí (resumen corto).
export const ROOM_INTRO = {
  upgrades: {
    lines: [
      '¡Bienvenido al Laboratorio! Aquí investigamos cómo limpiar más y ganar más.',
      'Las mejoras están en un árbol de habilidades: activa primero el Laboratorio y se abren cinco ramas.',
      'Cada nodo desbloquea los que cuelgan de él. Muchos se multiplican entre sí: ¡invierte y verás cómo se dispara todo!',
    ],
    buys: ['Limpieza: cerdas, cabezal ancho, paso ligero, motor turbo, aura', 'Economía: bidón, valor del polvo, sinergia, balizas', 'Robots, Combate y Exploración'],
  },
  tools: {
    lines: [
      '¡Hola! Esto es el Taller: aquí fabricamos lo que llevas en las manos.',
      'Cada herramienta es bastante más ancha que la anterior, así que limpias más polvo en cada pasada.',
      'Las dos últimas solo se pueden fabricar con materiales de las lunas siguientes.',
    ],
    buys: ['Herramientas: del Bastoncillo a la Escoba galáctica'],
  },
  vehicles: {
    lines: [
      '¡Ruedas, motores y propulsores! Bienvenido al Garaje.',
      'Cada vehículo va más rápido y lleva delante un cepillo que barre a la vez que tu herramienta.',
      'Las naves con luz (Aerodeslizador y mejores) son las únicas que pueden bajar a las cuevas.',
    ],
    buys: ['Vehículos: velocidad y cepillo delantero', 'Luz para entrar en las cuevas'],
  },
  weapons: {
    lines: [
      'Armería. Ahí fuera hay bichos que no quieren que limpies.',
      'Las balas son infinitas, pero cada arma dispara a su ritmo. Las mejores atraviesan a varios enemigos.',
      'Con más compañeros en la partida los enemigos aguantan más: id bien armados.',
    ],
    buys: ['Armas: de la Pistola láser al Cañón cuásar'],
  },
  suits: {
    lines: [
      '¡Pasa, pasa! En el Vestuario tenemos trajes de todos los colores.',
      'No te protegen más, pero así se te distingue en la Luna (y vas a la moda).',
      'Los que ya compraste te los puedes cambiar gratis cuando quieras.',
    ],
    buys: ['Trajes de colores'],
  },
  robots: {
    lines: [
      'Hangar de robots. Mis pequeños limpian la Luna solos mientras tú haces otras cosas.',
      'Tienes cuatro bahías: en cada una puedes poner un robot y mejorarlo al siguiente modelo.',
      'Se pagan a plazos: aporta lo que tengas y, cuando esté pagado, sale a trabajar.',
    ],
    buys: ['Robots que barren solos', 'Cuatro bahías mejorables'],
  },
  super: {
    lines: [
      'Shhh… Este es el Hangar secreto. Aquí guardamos los planos de la Supernave estelar.',
      'Los jefes de las cuevas tienen las cuatro piezas que faltan. Tráemelas y la construimos.',
      'Es el vehículo más rápido que existe, y su escudo para a los aliens de la superficie.',
    ],
    buys: ['Supernave estelar (con las 4 piezas de los jefes)'],
  },
  refinery: {
    lines: [
      '¡Por fin alguien abre la Refinería! Aquí convertimos polvo en monedas sin que tengas que barrer.',
      'Cada nivel de refinado produce más por segundo, y se paga al precio de tu polvo: cuanto más valga, más ganas.',
      'Sigue trabajando aunque no juegues (a medio ritmo). Al volver, te espera tu dinero.',
    ],
    buys: ['Refinado: monedas por segundo', 'Ingresos mientras no juegas'],
  },
}
