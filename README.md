# Cleanse the Moon

Juego incremental hecho con React + Tailwind (Vite). Manejas a un astronauta barrendero (vista desde arriba) con **WASD** o las flechas. La cámara te sigue y la Luna es un mundo continuo que da la vuelta: no hay bordes. Barre el polvo gris con la herramienta que llevas en las manos y vuelve a la base para venderlo y comprar mejoras.

- **Estamina**: mantén **Shift** (o el botón *Correr* en móvil) para correr un 60 % más rápido. Gasta estamina (barra azul en el panel de arriba a la izquierda); se recupera sola al dejar de correr, más rápido si estás quieto. Si se agota vas **cansado** (un poco más lento y sin poder correr) hasta recuperar algo de aliento.
- **Base lunar**: en el centro del mapa (sigue la flecha azul). Al entrar caminando apareces dentro, con la misma vista desde arriba. Entre sala y sala hay una puerta automática de nave que se abre al acercarte, y las salas están vacías. La cámara no baja más allá del borde de la base. Cada sala tiene una plataforma: písala para abrir su tienda. Fuera de la base no se puede comprar.
  - **Laboratorio** (mejoras), **Taller** (herramientas), **Armería** (armas), **Garaje** (vehículos) y **Hangar de robots**.
  - **Tolva**: quédate encima para descargar el polvo del bidón y cobrar. **Enfermería**: recupera vida.
  - **Hangar secreto**: con las 8 piezas perdidas construyes la **Supernave estelar**, el vehículo más potente (y con escudo contra los aliens).
  - Herramientas y robots son finos/autónomos: los robots limpian solos las mini-zonas más cercanas sin terminar y vuelven a la base a vaciarse.
- **Historia**: tu nave se estrelló en la Luna. Para volver a casa tienes que reconstruirla con las piezas que guardan los jefes de las cuevas.
- **Enemigos** (en la Luna y en las cuevas): *Saltarín* (pequeño y muy rápido, muere de 1 bala, te mata de 6 golpes), *Bruto* (más grande y lento, 3 balas, te mata de 3 golpes), *Titán* (miniboss raro y muy lento, 10 balas, te mata de 2 golpes, da más dinero), *Escupidor* (dispara ácido desde lejos y se aparta) y *Chispa* (corre hacia ti y explota; si la derribas antes, su explosión daña a los demás). Escupidores y Chispas solo salen en la Luna cuando ya tienes arma.
- Al entrar o salir de la base el barrendero sigue andando solo y la pantalla se cierra en un círculo sobre él.
- **Vehículos**: los de ruedas levantan polvo y dejan marcas al girar fuerte o al correr; las naves dejan una estela de chispas de su color. El barrendero va sentado: en patinete, bici, moto, quad y trineo con las rodillas a los lados y las manos en el manillar; en el buggy, con volante; y en las naves, dentro de una cúpula de cristal. Se inclina hacia dentro en las curvas, los de ruedas traquetean y las naves flotan (la sombra se queda en el suelo). La herramienta va sujeta a un brazo mecánico del vehículo.
- **Armas**: compra en la Armería. Balas ilimitadas pero lentas (cada bala cuenta). Dispara con el **ratón** (apunta y haz clic) o con **espacio** (apunta solo). Mientras disparas te cuelgas la herramienta a la espalda (no barre) y la vuelves a sacar al dejar de disparar. Si te derrotan pierdes el polvo del bidón y vuelves a la base.
- **Cuevas ocultas**: 4 cuevas cuya boca está bajo el polvo (salen en el mapa con ?). Encima de la boca, pulsa **E**. Solo se entra con una nave con luz (Aerodeslizador, Nave personal o Supernave): dentro está oscuro y solo ves una esfera de luz. Son largas, con túneles, salas, cofres con dinero y enemigos.
- **Jefes**: al fondo de cada cueva hay una arena grande con un jefe distinto (Reina Larva, Golem de Cristal, Ojo Abisal y Rey Alien), cada uno con sus ataques. Por debajo de la mitad de vida se enfurecen. El **Ojo Abisal** es muy difícil: mucha más vida, 3 fases (al 66 % y al 33 % se pone un escudo, suelta una onda y llama Escupidores y Chispas), más balas y más daño, un ataque nuevo en la fase 3 y, mientras peleas con él, no te curas solo. Cada jefe derrotado suelta una de las 4 piezas de la **Supernave estelar**: ve a recogerla.
- **Jefe final: el Núcleo Lunar**. Al limpiar la luna entera hay un terremoto: la interfaz se esconde (solo queda tu vida), se abre el suelo y sale el corazón de la luna, con su barra de vida arriba. Es extremadamente difícil: vas a pie, no te curas, el escudo de la Supernave no sirve y unas rocas que orbitan a su alrededor paran tus balas. Tiene 3 fases que van a más (*Despertar*, *Furia* y *Cataclismo*): oleadas de bolas en todas direcciones (hay que colarse entre ellas), meteoritos, embestidas, espirales, láseres que barren la arena, grietas que estallan, agujero negro y, en la última, la arena se encoge y llueven meteoritos sin parar. Al cambiar de fase se pone un escudo, llama refuerzos y la pantalla destella a cámara lenta. Si te gana vuelves a la base, la mini-zona de la base se llena de polvo y los robots siguen apagados: límpiala tú para volver a pelear. Si le ganas pasas a la siguiente luna.
- **Efectos y recompensas**: cada vez que ganas monedas saltan monedas que vuelan al contador de arriba. Derribar bichos seguidos (menos de 2,6 s entre uno y otro) hace **combo**: cartel (*¡DOBLE!*, *¡TRIPLE!*, *¡MASACRE!*, *¡LEYENDA!*…), un instante a cámara lenta y hasta un 60 % de monedas extra. Cada disparo que acierta a un bicho suelta trocitos (más con los críticos, que además destellan) y los bichos estallan al morir. En la **Tolva** las monedas salen de la máquina hacia el contador y al terminar sale *¡VENDIDO!* con lo ganado. En la **ruleta**, el premio trae destello, lluvia de monedas, chispas, la rueda tiembla y el número sube; si no toca nada, la rueda dice que no. Limpiar un sector, completar un encargo o comprar también tienen su estallido. Los jefes no llevan estos efectos.
- **Cristales lunares**: aparecen cerca y dan monedas al recogerlos.
- **Logros y estadísticas** (tecla **L**): 27 logros, cada uno con un premio en monedas, y una pestaña de estadísticas con el diario de la partida.
- **Menú de administrador** (tecla **º** o **F2**): dinero, modo dios, velocidad, equipo, teletransporte a la base, cuevas y jefes, generar enemigos, descubrir cuevas, piezas, limpiar sectores, limpiar la luna entera (sale el jefe final), logros y reinicio. Para hacer pruebas.
- **Menú de inicio** con 3 partidas guardadas (continuar, nueva y borrar) y ajustes (todavía sin efecto). En partida, **Esc** abre la pausa para guardar y volver al menú.
- Todo se guarda en el navegador (localStorage).

## Ejecutar

```bash
npm install
npm run dev
```

Abre http://localhost:5180

Desde otro equipo de la misma wifi (por ejemplo un portátil para jugar online), abre la dirección «Network» que muestra `npm run dev` (http://IP-del-PC:5180). Si un invitado no consigue unirse, el juego lo reintenta solo y, como último intento, pasa por un servidor de apoyo (TURN) que funciona aunque las redes no se dejen hablar directamente.
