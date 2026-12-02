# Barrendero Lunar

Juego incremental hecho con React + Tailwind (Vite). Manejas a un astronauta barrendero (vista desde arriba) con **WASD** o las flechas. La cámara te sigue y la Luna es un mundo continuo que da la vuelta: no hay bordes. Barre el polvo gris con la herramienta que llevas en las manos y vuelve a la base para venderlo y comprar mejoras.

- **Base lunar**: en el centro del mapa (sigue la flecha azul). Al entrar caminando apareces dentro, con la misma vista desde arriba. Cada sala tiene una plataforma: písala para abrir su tienda. Fuera de la base no se puede comprar.
  - **Laboratorio** (mejoras), **Taller** (herramientas), **Armería** (armas), **Garaje** (vehículos) y **Hangar de robots**.
  - **Tolva**: quédate encima para descargar el polvo del bidón y cobrar. **Enfermería**: recupera vida.
  - **Hangar secreto**: con las 8 piezas perdidas construyes la **Supernave estelar**, el vehículo más potente (y con escudo contra los aliens).
  - Herramientas y robots son finos/autónomos: los robots limpian solos las mini-zonas más cercanas sin terminar y vuelven a la base a vaciarse.
- **Aliens**: te persiguen por la Luna y te quitan vida. Compra un arma en la Armería y dispara con el **ratón** (apunta y haz clic) o con **espacio** (apunta sola al más cercano). Si te derrotan pierdes el polvo del bidón y vuelves a la base.
- **Cuevas ocultas**: 4 cuevas cuya boca está bajo el polvo; aparece al barrer (un eco morado avisa si hay una cerca). Encima de la boca, pulsa **E** para entrar. Solo se puede entrar con una nave con luz (Aerodeslizador, Nave personal o Supernave): dentro está oscuro y solo ves una esfera de luz alrededor. Tienen túneles estrechos, salas grandes y ramales con cristales. Al fondo de cada una hay 2 piezas de la Supernave. Para salir, vuelve a la entrada y pulsa **E**.
- **Cristales lunares**: aparecen cerca y dan monedas al recogerlos.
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
