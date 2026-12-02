# Barrendero Lunar

Juego incremental hecho con React + Tailwind (Vite). Limpias el polvo gris de la superficie de la Luna moviéndote con **WASD** (o las flechas), llenas tu bidón, lo vacías para ganar monedas y compras mejoras.

- **Herramientas** (H): catálogo de 8 herramientas, del bastoncillo a la barredora lunar. Se desbloquean en orden.
- **Tienda** (P): fuerza de limpieza, capacidad del bidón, valor del polvo, vaciado rápido y recogida de robots.
- **Robots** (R): garaje con 4 bahías. Cada robot se mejora a modelos con diseños distintos y se puede pagar a plazos. Los robots buscan solos el polvo que queda y, en la zona de venta, cuando se llenan van a la plataforma a vaciarse.
- **Mapa**: 25 zonas grandes, cada una dividida en 3×3 mini-zonas (225 en total). Al limpiar el 75 % de una mini-zona se abren sus vecinas; haz clic en el minimapa para moverte.
- **Lunas**: el polvo no vuelve. Al limpiar las 225 mini-zonas pasas a una luna nueva de otro color (nunca se repite) y el polvo vale ×3 más.
- **Punto de venta** (E para ir): está en la primera casilla. Colócate con WASD sobre la plataforma y el bidón se vacía poco a poco; la mejora "Vaciado rápido" lo acelera. Haz clic en un robot lleno para cobrarlo.
- **Eventos**: de vez en cuando aparece un regalo en alguna casilla (marcado con ? en el minimapa). Tócalo antes de 60 s para conseguir una mejora temporal o monedas.

## Ejecutar

```bash
npm install
npm run dev
```

Abre http://localhost:5180
