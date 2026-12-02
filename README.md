# Barrendero Lunar

Juego incremental hecho con React + Tailwind (Vite). Manejas a un astronauta barrendero (vista desde arriba) con **WASD** o las flechas. La cámara te sigue y la Luna es un mundo continuo que da la vuelta: no hay bordes. Barre el polvo gris con la herramienta que llevas en las manos y vuelve a la base para venderlo y comprar mejoras.

- **Base lunar**: en el centro del mapa (sigue la flecha azul). Al entrar caminando se abre su menú: allí se descarga el polvo del bidón y están los módulos de compra. Fuera de la base no se puede comprar.
  - **Laboratorio**: fuerza de limpieza, capacidad del bidón, valor del polvo, vaciado rápido y recogida de robots.
  - **Taller**: 11 herramientas, del bastoncillo a la escoba cósmica. Son finas: para limpiar mucho hacen falta robots y vehículos.
  - **Hangar de robots**: 4 bahías y 10 modelos (hasta coches y ovnis). Trabajan solos en las mini-zonas más cercanas sin terminar, aunque no estés. Cuando se llenan vuelven a la base a vaciarse y cobras.
  - **Garaje**: patinete, bici, moto, quad, buggy, aerodeslizador y nave. Más rápidos y con un cepillo delantero más ancho.
- **Mapa**: 25 zonas de 3×3 mini-zonas (225 en total). Al llegar al 95 % una mini-zona se limpia sola al 100 %.
- **Lunas**: al limpiar las 225 mini-zonas pasas a una luna nueva de otro color y el polvo vale más.
- **Eventos**: de vez en cuando aparece un regalo cerca (punto rosa en el mapa). Tócalo antes de 60 s.
- Todo se guarda en el navegador (localStorage).

## Ejecutar

```bash
npm install
npm run dev
```

Abre http://localhost:5180
