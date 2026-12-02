# Barrendero Lunar

Juego incremental hecho con React + Tailwind (Vite). Manejas a un astronauta barrendero (vista desde arriba) con **WASD** o las flechas: barre el polvo gris de la Luna con la herramienta que lleva en las manos, llena el bidón de su mochila, lo vacía para ganar monedas y compra mejoras.

- **Herramientas** (H): 11 herramientas, del bastoncillo a la escoba cósmica. Son finas: para limpiar mucho necesitas robots y vehículos.
- **Vehículos** (V): patinete, bici, moto, quad, buggy, aerodeslizador y nave. Cada uno es más rápido y lleva delante un cepillo más ancho; la herramienta va a un lado.
- **Robots** (R): garaje con 4 bahías y 10 modelos (hasta coches y ovnis). Trabajan solos en las mini-zonas abiertas aunque no estés, buscando el polvo. Cuando se llenan vuelven a la base a vaciarse y cobras.
- **Mapa**: 25 zonas, cada una con 3×3 mini-zonas (225 en total). Al salir por un borde pasas caminando a la mini-zona de al lado. Al limpiar el 75 % de una se abren sus vecinas, y al llegar al 95 % se limpia sola al 100 %.
- **Tienda** (P): fuerza de limpieza, capacidad del bidón, valor del polvo, vaciado rápido y recogida de robots.
- **Lunas**: al limpiar las 225 mini-zonas pasas a una luna nueva de otro color y el polvo vale más.
- **Punto de venta** (E para ir): en la mini-zona central. Ponte encima de la plataforma y el bidón se vacía poco a poco.
- **Eventos**: de vez en cuando aparece un regalo en alguna mini-zona. Tócalo antes de 60 s.
- Todo se guarda en el navegador (localStorage).

## Ejecutar

```bash
npm install
npm run dev
```

Abre http://localhost:5180
