# Barrendero Lunar

Juego incremental hecho con React + Tailwind (Vite). Manejas a un astronauta barrendero (vista desde arriba) con **WASD** o las flechas. La cámara te sigue y la Luna es un mundo continuo que da la vuelta: no hay bordes. Barre el polvo gris con la herramienta que llevas en las manos y vuelve a la base para venderlo y comprar mejoras.

- **Base lunar**: en el centro del mapa (sigue la flecha azul). Al entrar caminando apareces dentro, con la misma vista desde arriba. Cada sala tiene una plataforma: písala para abrir su tienda. Fuera de la base no se puede comprar.
  - **Laboratorio** (mejoras), **Taller** (herramientas), **Armería** (armas), **Garaje** (vehículos) y **Hangar de robots**.
  - **Tolva**: quédate encima para descargar el polvo del bidón y cobrar. **Enfermería**: recupera vida.
  - **Hangar secreto**: con las 8 piezas perdidas construyes la **Supernave estelar**, el vehículo más potente (y con escudo contra los aliens).
  - Herramientas y robots son finos/autónomos: los robots limpian solos las mini-zonas más cercanas sin terminar y vuelven a la base a vaciarse.
- **Historia**: al empezar, una intro muestra cómo tu nave se estrella en la Luna y sales de ella. Para volver a casa tienes que reconstruirla.
- **Enemigos** (en la Luna y en las cuevas): *Saltarín* (pequeño y muy rápido, muere de 1 bala, te mata de 6 golpes), *Bruto* (más grande y lento, 3 balas, te mata de 3 golpes) y *Titán* (miniboss raro y muy lento, 10 balas, te mata de 2 golpes, da más dinero).
- **Armas**: compra en la Armería. Balas ilimitadas pero lentas (cada bala cuenta). Dispara con el **ratón** (apunta y haz clic) o con **espacio** (apunta solo). Si te derrotan pierdes el polvo del bidón y vuelves a la base.
- **Cuevas ocultas**: 4 cuevas cuya boca está bajo el polvo (salen en el mapa con ?). Encima de la boca, pulsa **E**. Solo se entra con una nave con luz (Aerodeslizador, Nave personal o Supernave): dentro está oscuro y solo ves una esfera de luz. Son largas, con túneles, salas, cofres con dinero y enemigos.
- **Jefes**: al fondo de cada cueva hay una arena grande con un jefe distinto (Reina Larva, Golem de Cristal, Ojo Abisal y Rey Alien), cada uno con sus ataques. Por debajo de la mitad de vida se enfurecen. Cada jefe derrotado da una de las 4 piezas de la **Supernave estelar**.
- **Cristales lunares**: aparecen cerca y dan monedas al recogerlos.
- **Logros** (tecla **L**): 27 logros, cada uno con un premio en monedas.
- Todo se guarda en el navegador (localStorage).

## Ejecutar

```bash
npm install
npm run dev
```

Abre http://localhost:5180
