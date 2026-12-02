# Barrendero Lunar

Juego incremental hecho con React + Tailwind (Vite). Limpias el polvo gris de la superficie de la Luna con el ratón, llenas tu bidón, lo vacías para ganar monedas y compras mejoras.

- **Herramientas** (H): catálogo de 8 herramientas, del bastoncillo a la barredora lunar. Se desbloquean en orden.
- **Tienda** (P): fuerza de limpieza, capacidad del bidón, valor del polvo, vaciado rápido y recogida de robots.
- **Robots** (R): garaje con 4 bahías. Cada robot se mejora a modelos con diseños distintos y se puede pagar a plazos.
- **Mapa**: 25 zonas. Al limpiar el 75 % de una zona se abren sus vecinas; haz clic en el minimapa para moverte.
- **Lunas**: el polvo no vuelve. Al limpiar las 25 zonas pasas a una luna nueva de otro color (nunca se repite) y el polvo vale ×3 más.
- **Punto de venta** (E para ir): está en la primera casilla. Pon el cursor sobre la plataforma y el bidón se vacía poco a poco; la mejora "Vaciado rápido" lo acelera. Haz clic en un robot lleno para cobrarlo.
- **Eventos**: de vez en cuando aparece un regalo en alguna casilla (marcado con ? en el minimapa). Tócalo antes de 60 s para conseguir una mejora temporal o monedas.

## Ejecutar

```bash
npm install
npm run dev
```

Abre http://localhost:5180
