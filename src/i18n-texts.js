// Traducciones de los textos del juego que están escritos en español en los datos (salas, armas,
// vehículos, tripulación, tutorial, diálogos, avisos…). tr('texto en español') devuelve el texto
// en inglés o alemán. Los avisos con números se reconocen con patrones ($1, $2… = lo que cambia).
// Así también se traducen los avisos que manda el anfitrión a los invitados: cada uno los lee en su idioma.

// 'español': ['english', 'deutsch']
export const D = {
  // ---- salas de la base
  'Tolva': ['Hopper', 'Trichter'], 'Descarga el polvo': ['Unload dust', 'Staub abladen'],
  'Taller': ['Workshop', 'Werkstatt'], 'Herramientas': ['Tools', 'Werkzeuge'],
  'Laboratorio': ['Laboratory', 'Labor'], 'Mejoras': ['Upgrades', 'Verbesserungen'],
  'Armería': ['Armory', 'Waffenkammer'], 'Armas': ['Weapons', 'Waffen'],
  'Dormitorio': ['Dormitory', 'Schlafsaal'], 'Enfermería': ['Infirmary', 'Krankenstation'],
  'Vestuario': ['Locker room', 'Umkleide'], 'Trajes': ['Suits', 'Anzüge'],
  'Hangar secreto': ['Secret hangar', 'Geheimer Hangar'], 'Supernave': ['Supership', 'Superschiff'],
  'Garaje': ['Garage', 'Garage'], 'Vehículos': ['Vehicles', 'Fahrzeuge'],
  'Hangar de robots': ['Robot hangar', 'Roboterhangar'], 'Robots': ['Robots', 'Roboter'],
  'Refinería': ['Refinery', 'Raffinerie'], 'Ingresos pasivos': ['Passive income', 'Passives Einkommen'],
  'SALIDA': ['EXIT', 'AUSGANG'], 'SALIDA (E)': ['EXIT (E)', 'AUSGANG (E)'], 'ENTRADA': ['ENTRANCE', 'EINGANG'],
  // ---- armas
  'Sin arma': ['No weapon', 'Keine Waffe'], 'Pistola láser': ['Laser pistol', 'Laserpistole'], 'Rifle de plasma': ['Plasma rifle', 'Plasmagewehr'],
  'Blaster triple': ['Triple blaster', 'Dreifach-Blaster'], 'Cañón de rayos': ['Ray cannon', 'Strahlenkanone'], 'Lanzador nova': ['Nova launcher', 'Nova-Werfer'],
  'Tormenta iónica': ['Ion storm', 'Ionensturm'], 'Cañón cuásar': ['Quasar cannon', 'Quasarkanone'], 'Lanza púlsar': ['Pulsar lance', 'Pulsarlanze'],
  'Desintegrador nebular': ['Nebula disintegrator', 'Nebel-Desintegrator'], 'Cañón supernova': ['Supernova cannon', 'Supernova-Kanone'],
  // ---- enemigos
  'Saltarín': ['Hopper', 'Hüpfer'], 'Bruto': ['Brute', 'Brutalo'], 'Titán': ['Titan', 'Titan'], 'Escupidor': ['Spitter', 'Spucker'],
  'Chispa': ['Spark', 'Funke'], 'Devastador': ['Ravager', 'Verwüster'], 'Robot averiado': ['Broken robot', 'Kaputter Roboter'],
  'Robot de carga': ['Cargo robot', 'Lastroboter'], 'Centinela': ['Sentry', 'Wächter'],
  // ---- vehículos
  'A pie': ['On foot', 'Zu Fuß'], 'Patinete lunar': ['Moon scooter', 'Mondroller'], 'Bici de cráteres': ['Crater bike', 'Kraterrad'],
  'Moto lunar': ['Moon bike', 'Mondmotorrad'], 'Quad barredor': ['Sweeper quad', 'Kehr-Quad'], 'Buggy lunar': ['Moon buggy', 'Mondbuggy'],
  'Aerodeslizador': ['Hovercraft', 'Luftkissenboot'], 'Nave personal': ['Personal ship', 'Privatschiff'], 'Supernave estelar': ['Stellar supership', 'Stellares Superschiff'],
  'Manta solar': ['Solar manta', 'Sonnenmanta'], 'Cometa errante': ['Wandering comet', 'Wanderkomet'], 'Colmena orbital': ['Orbital hive', 'Orbitalstock'],
  'Leviatán del vacío': ['Void leviathan', 'Leere-Leviathan'], 'Singularidad': ['Singularity', 'Singularität'],
  'Cepillo trasero: barre también por detrás': ['Rear brush: also sweeps behind you', 'Heckbürste: kehrt auch hinter dir'],
  'Imán: atrae los cristales de lejos': ['Magnet: pulls crystals from afar', 'Magnet: zieht Kristalle von weitem an'],
  'Dos drones barredores giran a tu alrededor': ['Two sweeper drones orbit you', 'Zwei Kehrdrohnen kreisen um dich'],
  'Cepillos en las alas: barre a los dos lados': ['Wing brushes: sweeps on both sides', 'Flügelbürsten: kehrt auf beiden Seiten'],
  'Anillo que barre todo alrededor e imán enorme': ['Ring that sweeps all around and a huge magnet', 'Ring, der rundherum kehrt, und riesiger Magnet'],
  'Nave de la Fortuna': ['Fortune Ship', 'Glücksschiff'], 'Todos los trucos de las naves de luna, y aún más rápida': ['Every moon-ship trick, and even faster', 'Alle Tricks der Mondschiffe, und noch schneller'],
  '¡Tienes una tirada nueva en la ruleta de la base!': ['You have a new spin on the base roulette!', 'Du hast einen neuen Dreh am Glücksrad der Basis!'], '¡Luna limpia! +1 tirada en la ruleta de la base': ['Moon cleaned! +1 spin on the base roulette', 'Mond gesäubert! +1 Dreh am Glücksrad der Basis'],
  // ---- regalos (eventos)
  'Polvo dorado': ['Golden dust', 'Goldstaub'], 'El polvo vale ×2': ['Dust is worth ×2', 'Staub ist ×2 wert'],
  'Herramienta gigante': ['Giant tool', 'Riesenwerkzeug'], 'Tu herramienta es ×1,6 más grande': ['Your tool is ×1.6 bigger', 'Dein Werkzeug ist ×1,6 größer'],
  'Bidón enorme': ['Huge bucket', 'Riesenbehälter'], 'Tu bidón cabe ×3': ['Your bucket holds ×3', 'Dein Behälter fasst ×3'],
  'Turbo robots': ['Turbo robots', 'Turbo-Roboter'], 'Robots ×2 de rápidos y fuertes': ['Robots ×2 faster and stronger', 'Roboter ×2 schneller und stärker'],
  'Venta exprés': ['Express sale', 'Expressverkauf'], 'La plataforma vende ×5 de rápido': ['The platform sells ×5 faster', 'Die Plattform verkauft ×5 schneller'],
  'Cofre de monedas': ['Coin chest', 'Münztruhe'], 'Monedas al instante': ['Instant coins', 'Sofort Münzen'],
  // ---- tripulación
  'Barriendo': ['Sweeping', 'Fegt'], 'Llevando cajas': ['Carrying boxes', 'Trägt Kisten'], 'Reparando': ['Repairing', 'Repariert'],
  'Revisando datos': ['Checking data', 'Prüft Daten'], 'Descansando': ['Resting', 'Ruht sich aus'], 'De camino': ['On the way', 'Unterwegs'],
  'Tiene un encargo': ['Has a job for you', 'Hat einen Auftrag'], 'Espera tu entrega': ['Waiting for delivery', 'Wartet auf Lieferung'],
  '¡Me he perdido!': ["I'm lost!", 'Ich habe mich verirrt!'], 'Te sigue': ['Following you', 'Folgt dir'],
  'Mecánica de robots': ['Robot mechanic', 'Robotermechanikerin'], 'Tus robots van un 20 % más rápido': ['Your robots are 20% faster', 'Deine Roboter sind 20 % schneller'],
  'Tasadora': ['Appraiser', 'Gutachterin'], 'El polvo vale un 10 % más': ['Dust is worth 10% more', 'Staub ist 10 % mehr wert'],
  'Explorador': ['Explorer', 'Entdecker'], 'Andas un 12 % más rápido por la Luna': ['You walk 12% faster on the Moon', 'Du gehst 12 % schneller auf dem Mond'],
  'Enfermera': ['Nurse', 'Krankenschwester'], 'Te curas el doble de rápido': ['You heal twice as fast', 'Du heilst doppelt so schnell'],
  'Cargador': ['Loader', 'Lader'], 'Tu bidón cabe un 15 % más': ['Your bucket holds 15% more', 'Dein Behälter fasst 15 % mehr'],
  // ---- lunas (sueltas: los nombres compuestos los arma moonName)
  'Empuja contra ella para picarla': ['Push against it to mine it', 'Drück dagegen, um ihn abzubauen'],
  'CRÍTICO': ['CRITICAL', 'KRITISCH'], 'INVULNERABLE': ['INVULNERABLE', 'UNVERWUNDBAR'], '⚠ TERREMOTO ⚠': ['⚠ EARTHQUAKE ⚠', '⚠ ERDBEBEN ⚠'],
  'La Luna está limpia… y algo despierta bajo tus pies': ['The Moon is clean… and something wakes beneath your feet', 'Der Mond ist sauber… und unter deinen Füßen erwacht etwas'],

  // ---- tutorial
  'Bienvenido, operario B-07': ['Welcome, operator B-07', 'Willkommen, Bediener B-07'],
  'Tu nave se estrelló en una luna cubierta de polvo. Tu trabajo es dejarla limpia.': ['Your ship crashed on a moon covered in dust. Your job is to clean it.', 'Dein Schiff ist auf einem staubigen Mond abgestürzt. Deine Aufgabe: ihn sauber machen.'],
  'Esta es tu base': ['This is your base', 'Das ist deine Basis'],
  'Anda con W A S D o con las flechas. Aquí trabajan otros astronautas de la estación.': ['Walk with W A S D or the arrow keys. Other station astronauts work here.', 'Lauf mit W A S D oder den Pfeiltasten. Hier arbeiten andere Astronauten der Station.'],
  'Sal a la Luna': ['Go out to the Moon', 'Raus auf den Mond'],
  'El polvo está fuera. Baja por la esclusa hasta la salida: sigue la flecha amarilla.': ['The dust is outside. Go down the airlock to the exit: follow the yellow arrow.', 'Der Staub ist draußen. Geh durch die Schleuse zum Ausgang: folge dem gelben Pfeil.'],
  'Barre el polvo': ['Sweep the dust', 'Fege den Staub'],
  'Vuelve a la base': ['Go back to base', 'Zurück zur Basis'],
  'El polvo se vende en la base. Sigue la flecha amarilla y entra por la puerta.': ['Dust is sold at the base. Follow the yellow arrow and go through the door.', 'Staub wird in der Basis verkauft. Folge dem gelben Pfeil und geh durch die Tür.'],
  'Descarga en la Tolva': ['Unload at the Hopper', 'Im Trichter abladen'],
  'Pisa la placa de la Tolva y quédate encima hasta vaciar el bidón: cada kg son monedas.': ['Step on the Hopper pad and stay there until your bucket is empty: every kg is coins.', 'Stell dich auf die Trichterplatte, bis dein Behälter leer ist: jedes kg bringt Münzen.'],
  'Compra salas': ['Buy rooms', 'Räume kaufen'],
  'Las demás salas de la base están cerradas con candado. Ve a la puerta del Laboratorio y pulsa E para comprarlo: allí se venden las mejoras.': ['The other base rooms are locked. Go to the Laboratory door and press E to buy it: upgrades are sold there.', 'Die anderen Räume der Basis sind verschlossen. Geh zur Labortür und drück E, um es zu kaufen: dort gibt es Verbesserungen.'],
  'Mejora tu equipo': ['Upgrade your gear', 'Verbessere deine Ausrüstung'],
  'Pisa la placa del Laboratorio: las mejoras forman un árbol de habilidades. Activa el nodo del centro (Laboratorio) y se abrirán las ramas: bidón más grande, polvo más valioso, barrer más fuerte…': ['Step on the Laboratory pad: upgrades form a skill tree. Activate the centre node (Laboratory) and the branches open: bigger bucket, more valuable dust, stronger sweeping…', 'Stell dich auf die Laborplatte: Verbesserungen bilden einen Fähigkeitenbaum. Aktiviere den mittleren Knoten (Labor) und die Zweige öffnen sich: größerer Behälter, wertvollerer Staub, kräftiger fegen…'],
  'Tu libro de guía': ['Your guide book', 'Dein Handbuch'],
  'En la mesa del Dormitorio está tu diario, el libro de guía del juego. Acércate y pulsa E: apunta todo lo que descubres (criaturas, minerales, jefes, cuevas, tripulación…) y te explica cómo funciona cada cosa. Cuando tenga algo nuevo, la mesa parpadea.': ['Your diary, the game guide, is on the Dormitory desk. Go up to it and press E: it records everything you discover (creatures, minerals, bosses, caves, crew…) and explains how things work. When it has something new, the desk blinks.', 'Auf dem Tisch im Schlafsaal liegt dein Tagebuch, das Handbuch des Spiels. Geh hin und drück E: Es notiert alles, was du entdeckst (Kreaturen, Mineralien, Bosse, Höhlen, Crew…) und erklärt, wie alles funktioniert. Gibt es Neues, blinkt der Tisch.'],
  '¡A trabajar!': ['Get to work!', 'An die Arbeit!'],
  'Vuelve a salir por la esclusa y sigue barriendo. Las órdenes de trabajo (arriba) dan pagos extra. Barriendo descubrirás cuevas con jefes, y en la base te quedan por comprar el Taller, el Garaje, la Armería y más salas.': ['Head back out through the airlock and keep sweeping. Work orders (top) give extra pay. While sweeping you will find caves with bosses, and at the base you can still buy the Workshop, the Garage, the Armory and more rooms.', 'Geh wieder durch die Schleuse und fege weiter. Arbeitsaufträge (oben) bringen Extrageld. Beim Fegen findest du Höhlen mit Bossen, und in der Basis kannst du noch Werkstatt, Garage, Waffenkammer und mehr kaufen.'],
  'Más tarde': ['Later', 'Später'], '¡Entendido!': ['Got it!', 'Verstanden!'], 'Siguiente': ['Next', 'Weiter'],

  // ---- consejos
  '¡Un jefe!': ['A boss!', 'Ein Boss!'],
  'Esquiva sus disparos y las zonas rojas del suelo. Cuando caiga soltará una pieza de tu nave: ve a por ella.': ['Dodge its shots and the red zones on the ground. When it falls it drops a part of your ship: go get it.', 'Weiche seinen Schüssen und den roten Zonen aus. Fällt er, lässt er ein Schiffsteil fallen: hol es dir.'],
  'Aliens': ['Aliens', 'Aliens'],
  'Apunta con el ratón y haz clic para disparar, o pulsa Espacio y apunta solo. Si aún no tienes arma, cómprala en la Armería de la base.': ['Aim with the mouse and click to shoot, or press Space to auto-aim. If you have no weapon yet, buy one at the base Armory.', 'Ziele mit der Maus und klicke zum Schießen, oder drück die Leertaste zum automatischen Zielen. Ohne Waffe: kauf eine in der Waffenkammer.'],
  'Bidón lleno': ['Bucket full', 'Behälter voll'],
  'Ya no te cabe más polvo. Vuelve a la base y descárgalo en la Tolva para cobrarlo.': ['No more room for dust. Go back to base and unload it at the Hopper to get paid.', 'Kein Platz mehr für Staub. Geh zur Basis und lade ihn im Trichter ab.'],
  'Has encontrado una cueva': ['You found a cave', 'Du hast eine Höhle gefunden'],
  'Dentro está oscuro: necesitas una nave con luz para entrar. Al fondo de cada cueva espera un jefe con una pieza de tu nave.': ['It is dark inside: you need a ship with a light to enter. At the end of each cave a boss waits with a part of your ship.', 'Drinnen ist es dunkel: du brauchst ein Schiff mit Licht. Am Ende jeder Höhle wartet ein Boss mit einem Schiffsteil.'],
  'Un astronauta perdido': ['A lost astronaut', 'Ein verirrter Astronaut'],
  'Sale en el mapa con una flecha amarilla. Háblale para que te siga y llévalo a la base: se quedará en tu tripulación.': ['They show on the map with a yellow arrow. Talk to them so they follow you and take them to base: they will join your crew.', 'Er erscheint auf der Karte mit einem gelben Pfeil. Sprich ihn an, damit er dir folgt, und bring ihn zur Basis: er wird Teil deiner Crew.'],
  'Estación abandonada': ['Abandoned station', 'Verlassene Station'],
  'Los robots se han averiado y atacan. Lee los terminales para saber qué pasó.': ['The robots have broken down and attack. Read the terminals to find out what happened.', 'Die Roboter sind defekt und greifen an. Lies die Terminals, um zu erfahren, was passiert ist.'],
  'Nueva entrada en tu diario': ['New diary entry', 'Neuer Tagebucheintrag'],
  'Cada vez que descubras algo nuevo se apunta en tu diario. Léelo en la mesa del Dormitorio, en la base.': ['Every time you discover something new it goes in your diary. Read it at the Dormitory desk, in the base.', 'Alles Neue wird in deinem Tagebuch notiert. Lies es am Tisch im Schlafsaal der Basis.'],

  // ---- lo que cuentan los encargados al comprar una sala
  '¡Bienvenido al Laboratorio! Aquí investigamos cómo limpiar más y ganar más.': ['Welcome to the Laboratory! Here we research how to clean more and earn more.', 'Willkommen im Labor! Hier erforschen wir, wie man mehr putzt und mehr verdient.'],
  'Las mejoras están en un árbol de habilidades: activa primero el Laboratorio y se abren cinco ramas.': ['Upgrades are in a skill tree: activate the Laboratory first and five branches open.', 'Die Verbesserungen sind ein Fähigkeitenbaum: aktiviere zuerst das Labor, dann öffnen sich fünf Zweige.'],
  'Cada nodo desbloquea los que cuelgan de él. Muchos se multiplican entre sí: ¡invierte y verás cómo se dispara todo!': ['Each node unlocks the ones below it. Many multiply each other: invest and watch everything skyrocket!', 'Jeder Knoten schaltet die darunter frei. Viele multiplizieren sich: investiere und sieh zu, wie alles explodiert!'],
  'Limpieza: cerdas, cabezal ancho, paso ligero, motor turbo, aura': ['Cleaning: bristles, wide head, light step, turbo motor, aura', 'Reinigung: Borsten, breiter Kopf, leichter Schritt, Turbomotor, Aura'],
  'Economía: bidón, valor del polvo, sinergia, balizas': ['Economy: bucket, dust value, synergy, beacons', 'Wirtschaft: Behälter, Staubwert, Synergie, Baken'],
  'Robots, Combate y Exploración': ['Robots, Combat and Exploration', 'Roboter, Kampf und Erkundung'],
  '¡Hola! Esto es el Taller: aquí fabricamos lo que llevas en las manos.': ['Hi! This is the Workshop: we make what you hold in your hands.', 'Hallo! Das ist die Werkstatt: Hier bauen wir, was du in den Händen hältst.'],
  'Cada herramienta es bastante más ancha que la anterior, así que limpias más polvo en cada pasada.': ['Each tool is a lot wider than the last, so you clean more dust per pass.', 'Jedes Werkzeug ist deutlich breiter als das vorige, so fegst du pro Zug mehr Staub.'],
  'Las dos últimas solo se pueden fabricar con materiales de las lunas siguientes.': ['The last two can only be made with materials from later moons.', 'Die letzten beiden lassen sich nur mit Material von späteren Monden bauen.'],
  'Herramientas: del Bastoncillo a la Escoba galáctica': ['Tools: from the Cotton Swab to the Galactic Broom', 'Werkzeuge: vom Wattestäbchen bis zum Galaktischen Besen'],
  '¡Ruedas, motores y propulsores! Bienvenido al Garaje.': ['Wheels, engines and thrusters! Welcome to the Garage.', 'Räder, Motoren und Triebwerke! Willkommen in der Garage.'],
  'Cada vehículo va más rápido y lleva delante un cepillo que barre a la vez que tu herramienta.': ['Each vehicle is faster and has a front brush that sweeps along with your tool.', 'Jedes Fahrzeug ist schneller und hat vorne eine Bürste, die mit deinem Werkzeug mitfegt.'],
  'Las naves con luz (Aerodeslizador y mejores) son las únicas que pueden bajar a las cuevas.': ['Only ships with a light (Hovercraft and better) can go down into caves.', 'Nur Schiffe mit Licht (Luftkissenboot und besser) können in Höhlen fahren.'],
  'Vehículos: velocidad y cepillo delantero': ['Vehicles: speed and front brush', 'Fahrzeuge: Tempo und Frontbürste'],
  'Luz para entrar en las cuevas': ['Light to enter caves', 'Licht für die Höhlen'],
  'Armería. Ahí fuera hay bichos que no quieren que limpies.': ['Armory. Out there are critters that do not want you cleaning.', 'Waffenkammer. Da draußen gibt es Viecher, die nicht wollen, dass du putzt.'],
  'Las balas son infinitas, pero cada arma dispara a su ritmo. Las mejores atraviesan a varios enemigos.': ['Ammo is infinite, but each weapon fires at its own pace. The best ones pierce several enemies.', 'Munition ist unendlich, aber jede Waffe hat ihr Tempo. Die besten durchschlagen mehrere Gegner.'],
  'Con más compañeros en la partida los enemigos aguantan más: id bien armados.': ['With more teammates in the game enemies are tougher: go well armed.', 'Mit mehr Mitspielern halten Gegner mehr aus: seid gut bewaffnet.'],
  'Armas: de la Pistola láser al Cañón cuásar': ['Weapons: from the Laser pistol to the Quasar cannon', 'Waffen: von der Laserpistole bis zur Quasarkanone'],
  '¡Pasa, pasa! En el Vestuario tenemos trajes de todos los colores.': ['Come in! In the Locker room we have suits of every colour.', 'Komm rein! In der Umkleide haben wir Anzüge in allen Farben.'],
  'No te protegen más, pero así se te distingue en la Luna (y vas a la moda).': ['They do not protect you more, but you stand out on the Moon (and look stylish).', 'Sie schützen nicht besser, aber man erkennt dich auf dem Mond (und du bist modisch).'],
  'Los que ya compraste te los puedes cambiar gratis cuando quieras.': ['You can switch between the ones you bought for free anytime.', 'Gekaufte Anzüge kannst du jederzeit gratis wechseln.'],
  'Trajes de colores': ['Coloured suits', 'Bunte Anzüge'],
  'Hangar de robots. Mis pequeños limpian la Luna solos mientras tú haces otras cosas.': ['Robot hangar. My little ones clean the Moon by themselves while you do other things.', 'Roboterhangar. Meine Kleinen putzen den Mond allein, während du anderes machst.'],
  'Tienes cuatro bahías: en cada una puedes poner un robot y mejorarlo al siguiente modelo.': ['You have four bays: each can hold a robot that you can upgrade to the next model.', 'Du hast vier Buchten: In jede passt ein Roboter, den du aufrüsten kannst.'],
  'Se pagan a plazos: aporta lo que tengas y, cuando esté pagado, sale a trabajar.': ['They are paid in instalments: put in what you have and once paid off it goes to work.', 'Sie werden in Raten bezahlt: zahl ein, was du hast, und wenn er abbezahlt ist, legt er los.'],
  'Robots que barren solos': ['Robots that sweep on their own', 'Roboter, die allein fegen'],
  'Cuatro bahías mejorables': ['Four upgradable bays', 'Vier ausbaubare Buchten'],
  'Shhh… Este es el Hangar secreto. Aquí guardamos los planos de la Supernave estelar.': ['Shhh… This is the Secret hangar. We keep the plans for the Stellar supership here.', 'Pssst… Das ist der Geheime Hangar. Hier liegen die Pläne des Stellaren Superschiffs.'],
  'Los jefes de las cuevas tienen las cuatro piezas que faltan. Tráemelas y la construimos.': ['The cave bosses have the four missing parts. Bring them to me and we will build it.', 'Die Höhlenbosse haben die vier fehlenden Teile. Bring sie mir und wir bauen es.'],
  'Es el vehículo más rápido que existe, y su escudo para a los aliens de la superficie.': ['It is the fastest vehicle there is, and its shield stops surface aliens.', 'Es ist das schnellste Fahrzeug überhaupt, und sein Schild hält Oberflächen-Aliens ab.'],
  'Supernave estelar (con las 4 piezas de los jefes)': ['Stellar supership (with the 4 boss parts)', 'Stellares Superschiff (mit den 4 Bossteilen)'],
  '¡Por fin alguien abre la Refinería! Aquí convertimos polvo en monedas sin que tengas que barrer.': ['Finally someone opens the Refinery! Here we turn dust into coins without you sweeping.', 'Endlich öffnet jemand die Raffinerie! Hier wird Staub zu Münzen, ohne dass du fegen musst.'],
  'Cada nivel de refinado produce más por segundo, y se paga al precio de tu polvo: cuanto más valga, más ganas.': ['Each refining level produces more per second, paid at your dust price: the more it is worth, the more you earn.', 'Jede Raffineriestufe produziert mehr pro Sekunde, zum Preis deines Staubs: je wertvoller, desto mehr verdienst du.'],
  'Sigue trabajando aunque no juegues (a medio ritmo). Al volver, te espera tu dinero.': ['It keeps working while you are away (at half pace). When you come back, your money is waiting.', 'Sie arbeitet weiter, auch wenn du nicht spielst (halbes Tempo). Wenn du zurückkommst, wartet dein Geld.'],
  'Refinado: monedas por segundo': ['Refining: coins per second', 'Raffinieren: Münzen pro Sekunde'],
  'Ingresos mientras no juegas': ['Income while you are away', 'Einnahmen, während du weg bist'],

  // ---- avisos fijos
  '¡Sin estamina! Descansa un poco antes de volver a correr': ['Out of stamina! Rest a bit before running again', 'Keine Ausdauer! Ruh dich kurz aus, bevor du wieder rennst'],
  'Estación abandonada: cuidado con los robots averiados': ['Abandoned station: watch out for the broken robots', 'Verlassene Station: Vorsicht vor den kaputten Robotern'],
  'Estación abandonada: sin arma, los robots averiados te harán daño': ['Abandoned station: without a weapon, the broken robots will hurt you', 'Verlassene Station: ohne Waffe verletzen dich die kaputten Roboter'],
  'El radar ya marca la boca de la cueva que toca y el teletransportador de la entrada te lleva a la base': ['The radar now marks the next cave entrance and the entrance teleporter takes you to base', 'Das Radar zeigt jetzt den nächsten Höhleneingang und der Teleporter am Eingang bringt dich zur Basis'],
  '¡Te han derribado! Tus compañeros siguen luchando: si ganan, cobras igual': ['You were knocked down! Your teammates keep fighting: if they win, you get paid too', 'Du bist am Boden! Deine Mitspieler kämpfen weiter: gewinnen sie, wirst du auch bezahlt'],
  '¡Te han derrotado! Pierdes el polvo del bidón': ['You were defeated! You lose the dust in your bucket', 'Du wurdest besiegt! Du verlierst den Staub im Behälter'],
  '¡Te han derribado! Tus compañeros siguen luchando…': ['You were knocked down! Your teammates keep fighting…', 'Du bist am Boden! Deine Mitspieler kämpfen weiter…'],
  'El anfitrión ha caído: ¡seguid vosotros!': ['The host is down: keep going!', 'Der Gastgeber ist am Boden: macht weiter!'],
  'No tienes arma: cómprala en la Armería de la base': ['You have no weapon: buy one at the base Armory', 'Du hast keine Waffe: kauf eine in der Waffenkammer'],
  '¡Has descubierto la boca de una cueva!': ['You discovered a cave entrance!', 'Du hast einen Höhleneingang entdeckt!'],
  '¡La Luna entera está limpia! Algo cae del cielo…': ['The whole Moon is clean! Something falls from the sky…', 'Der ganze Mond ist sauber! Etwas fällt vom Himmel…'],
  '¡Una piedra de lava! Sigue la flecha naranja y pulsa E junto a ella': ['A lava rock! Follow the orange arrow and press E next to it', 'Ein Lavastein! Folge dem orangen Pfeil und drück E daneben'],
  '¡Ha caído una piedra de lava! Id todos: pulsad E junto a ella para luchar contra el Núcleo Lunar': ['A lava rock has fallen! Everyone go: press E next to it to fight the Lunar Core', 'Ein Lavastein ist gefallen! Alle hin: drückt E daneben, um gegen den Mondkern zu kämpfen'],
  '¡La Luna entera tiembla! Tus robots se han apagado…': ['The whole Moon shakes! Your robots have shut down…', 'Der ganze Mond bebt! Deine Roboter sind ausgefallen…'],
  '¡El Núcleo Lunar ha despertado! Luchad todos juntos': ['The Lunar Core has awoken! Fight together', 'Der Mondkern ist erwacht! Kämpft alle zusammen'],
  '¡Hay cosas nuevas en las tiendas de la base!': ['There is new stuff in the base shops!', 'In den Läden der Basis gibt es Neues!'],
  '¡El Núcleo Lunar os ha vencido! La piedra de lava sigue ahí: volved a intentarlo': ['The Lunar Core beat you! The lava rock is still there: try again', 'Der Mondkern hat euch besiegt! Der Lavastein ist noch da: versucht es nochmal'],
  '¡El Núcleo Lunar te ha vencido! Vuelves a la base…': ['The Lunar Core beat you! Back to base…', 'Der Mondkern hat dich besiegt! Zurück zur Basis…'],
  'La piedra de lava sigue ahí: sigue la flecha naranja y pulsa E para volver a pelear': ['The lava rock is still there: follow the orange arrow and press E to fight again', 'Der Lavastein ist noch da: folge dem orangen Pfeil und drück E, um erneut zu kämpfen'],
  'El regalo ha desaparecido…': ['The gift has disappeared…', 'Das Geschenk ist verschwunden…'],
  '¡Ha aparecido un regalo cerca! Míralo en el mapa': ['A gift appeared nearby! Check the map', 'In der Nähe ist ein Geschenk aufgetaucht! Schau auf die Karte'],
  '¡Nueva cueva! Su zona está marcada en el radar: barre por ahí para encontrar la boca': ['New cave! Its area is marked on the radar: sweep there to find the entrance', 'Neue Höhle! Ihr Gebiet ist auf dem Radar markiert: fege dort, um den Eingang zu finden'],
  'Hay una cueva escondida en la zona morada del radar: barre por ahí para encontrar su boca': ['There is a hidden cave in the purple radar area: sweep there to find its entrance', 'Im lila Radarbereich ist eine versteckte Höhle: fege dort, um den Eingang zu finden'],
  'Pierdes el polvo que llevabas en el bidón. Reapareces en la base.': ['You lose the dust in your bucket. You respawn at the base.', 'Du verlierst den Staub im Behälter. Du erscheinst in der Basis wieder.'],
  // ---- en pantalla (canvas)
  'TE HAN DERRIBADO': ['YOU WERE KNOCKED DOWN', 'DU BIST AM BODEN'],
  'Si tus compañeros ganan, cobras igual. Si caen todos, volvéis a la base': ['If your teammates win, you get paid too. If everyone falls, you all go back to base', 'Gewinnen deine Mitspieler, wirst du auch bezahlt. Fallen alle, geht ihr zurück zur Basis'],
  '¡Lleno! Clic': ['Full! Click', 'Voll! Klick'],
  'Núcleo Lunar': ['Lunar Core', 'Mondkern'],
  // ---- radar (minimapa)
  'Aquí trabaja un robot': ['A robot works here', 'Hier arbeitet ein Roboter'], 'Estación (reactivada)': ['Station (reactivated)', 'Station (reaktiviert)'],
  '¡Regalo!': ['Gift!', 'Geschenk!'], 'Cueva (jefe derrotado)': ['Cave (boss defeated)', 'Höhle (Boss besiegt)'],
  'Cueva descubierta: entra con una nave con luz': ['Cave discovered: enter with a ship with a light', 'Höhle entdeckt: fahr mit einem Schiff mit Licht hinein'],
  'Cueva escondida: barre por esta zona para encontrar la boca': ['Hidden cave: sweep this area to find the entrance', 'Versteckte Höhle: fege dieses Gebiet, um den Eingang zu finden'],
  'Piedra de lava: pulsa E junto a ella para despertar al Núcleo Lunar': ['Lava rock: press E next to it to wake the Lunar Core', 'Lavastein: drück E daneben, um den Mondkern zu wecken'],
  'Base lunar': ['Moon base', 'Mondbasis'], 'Tú': ['You', 'Du'],
  // ---- notas de los terminales de la estación
  'Diario de la jefa de estación · día 112': ['Station chief’s log · day 112', 'Tagebuch der Stationsleiterin · Tag 112'],
  'Seguimos sin entender por qué el polvo de esta luna brilla cuando lo barres. Los robots de mantenimiento lo recogen sin parar y lo traemos al laboratorio. Hoy ha llegado otro cargamento de cristales. Todo el equipo está contento.': ['We still do not understand why this moon’s dust glows when you sweep it. The maintenance robots collect it non-stop and we bring it to the lab. Another crystal shipment arrived today. The whole team is happy.', 'Wir verstehen immer noch nicht, warum der Staub dieses Mondes beim Fegen leuchtet. Die Wartungsroboter sammeln ihn ununterbrochen und wir bringen ihn ins Labor. Heute kam eine weitere Kristalllieferung. Das ganze Team ist zufrieden.'],
  'Informe técnico · robots de mantenimiento': ['Technical report · maintenance robots', 'Technischer Bericht · Wartungsroboter'],
  'Tres unidades han dejado de responder después de la tormenta de polvo. Se quedan quietas mirando la pared y, si te acercas, levantan las pinzas. He desconectado la red de órdenes hasta saber qué pasa. No os acerquéis al taller.': ['Three units stopped responding after the dust storm. They stand still staring at the wall and, if you get close, raise their claws. I have disconnected the command network until we know what is going on. Stay away from the workshop.', 'Drei Einheiten reagieren seit dem Staubsturm nicht mehr. Sie stehen still und starren die Wand an, und wenn man näher kommt, heben sie die Zangen. Ich habe das Befehlsnetz getrennt, bis wir wissen, was los ist. Haltet euch von der Werkstatt fern.'],
  'Nota pegada en una litera': ['Note stuck to a bunk', 'Zettel an einer Koje'],
  'Marco: si lees esto, me he ido en la última lanzadera. Los robots ya no obedecen a nadie y han cortado la luz. Dejé las monedas del bote de cumpleaños en la taquilla de los dormitorios. Coge lo que quieras.': ['Marco: if you read this, I left on the last shuttle. The robots no longer obey anyone and they cut the power. I left the birthday kitty coins in the dormitory locker. Take whatever you want.', 'Marco: Wenn du das liest, bin ich mit dem letzten Shuttle weg. Die Roboter gehorchen niemandem mehr und haben den Strom abgestellt. Die Münzen aus der Geburtstagskasse liegen im Spind im Schlafsaal. Nimm dir, was du willst.'],
  'Registro del laboratorio · experimento 7': ['Lab log · experiment 7', 'Laborprotokoll · Experiment 7'],
  'Conclusión: el polvo guarda energía. Mucha. Los robots que lo almacenan dentro sin descargarlo se recalientan y su programación se corrompe. Recomiendo vaciar sus depósitos a diario. Nadie ha leído esto todavía.': ['Conclusion: the dust stores energy. A lot. Robots that keep it inside without unloading overheat and their programming gets corrupted. I recommend emptying their tanks daily. Nobody has read this yet.', 'Fazit: Der Staub speichert Energie. Viel. Roboter, die ihn behalten, ohne ihn abzuladen, überhitzen und ihre Programmierung wird beschädigt. Ich empfehle, ihre Tanks täglich zu leeren. Niemand hat das bisher gelesen.'],
  'Mensaje de evacuación': ['Evacuation message', 'Evakuierungsmeldung'],
  'Se ordena abandonar la estación. La sala de control se ha quedado sin energía y la red de radar está caída. Quien la vuelva a encender recuperará el mapa de cuevas de toda la luna y el teletransportador de la entrada. Suerte.': ['Order to abandon the station. The control room has lost power and the radar network is down. Whoever turns it back on will recover the cave map of the whole moon and the entrance teleporter. Good luck.', 'Befehl, die Station zu verlassen. Der Kontrollraum hat keinen Strom mehr und das Radarnetz ist ausgefallen. Wer ihn wieder einschaltet, bekommt die Höhlenkarte des ganzen Mondes und den Teleporter am Eingang zurück. Viel Glück.'],
  'Pizarra del comedor': ['Canteen board', 'Tafel in der Kantine'],
  'Menú del jueves: puré de algas y tarta de cristal (no es de cristal). PD: el robot cocinero ha vuelto a servir tornillos en la sopa. Si alguien sabe reiniciarlo, que lo haga ANTES de la cena.': ['Thursday menu: seaweed purée and crystal cake (not made of crystal). PS: the cook robot served screws in the soup again. If anyone knows how to reboot it, do it BEFORE dinner.', 'Donnerstagsmenü: Algenpüree und Kristallkuchen (nicht aus Kristall). PS: Der Kochroboter hat wieder Schrauben in die Suppe getan. Wer weiß, wie man ihn neu startet, bitte VOR dem Abendessen.'],
  'Registro de la red de robots': ['Robot network log', 'Protokoll des Roboternetzes'],
  'Error 0x7F en 34 unidades. Las unidades afectadas ignoran las órdenes y forman grupos alrededor de la sala de control. Hipótesis: protegen la fuente de energía. Recomendación: no entrar sin escolta armada.': ['Error 0x7F in 34 units. The affected units ignore orders and gather around the control room. Hypothesis: they are protecting the power source. Recommendation: do not enter without an armed escort.', 'Fehler 0x7F in 34 Einheiten. Die betroffenen Einheiten ignorieren Befehle und sammeln sich um den Kontrollraum. Hypothese: Sie schützen die Energiequelle. Empfehlung: nicht ohne bewaffnete Eskorte betreten.'],
  // ---- logros

  'Primeros pasos': ['First steps', 'Erste Schritte'], 'Barre 10 kg de polvo': ['Sweep 10 kg of dust', 'Fege 10 kg Staub'],
  'Barrendero': ['Sweeper', 'Straßenfeger'], 'Barre 1.000 kg de polvo': ['Sweep 1,000 kg of dust', 'Fege 1.000 kg Staub'],
  'Huracán lunar': ['Lunar hurricane', 'Mondorkan'], 'Barre 1.000.000 kg de polvo': ['Sweep 1,000,000 kg of dust', 'Fege 1.000.000 kg Staub'],
  'Primera venta': ['First sale', 'Erster Verkauf'], 'Descarga polvo en la Tolva de la base': ['Unload dust at the base Hopper', 'Lade Staub im Trichter der Basis ab'],
  'Millonario': ['Millionaire', 'Millionär'], 'Ten 1.000.000 de monedas a la vez': ['Have 1,000,000 coins at once', 'Hab 1.000.000 Münzen auf einmal'],
  'Rincón impecable': ['Spotless corner', 'Blitzblanke Ecke'], 'Deja una mini-zona limpia al 100 %': ['Clean a mini-zone to 100%', 'Mach eine Minizone zu 100 % sauber'],
  'Barrio limpio': ['Clean neighbourhood', 'Sauberes Viertel'], 'Limpia 9 mini-zonas': ['Clean 9 mini-zones', 'Mach 9 Minizonen sauber'],
  'Luna reluciente': ['Gleaming moon', 'Glänzender Mond'], 'Limpia una luna entera': ['Clean a whole moon', 'Mach einen ganzen Mond sauber'],
  'Corazón partido': ['Broken heart', 'Gebrochenes Herz'], 'Derrota al Núcleo Lunar, el jefe final de la luna': ['Defeat the Lunar Core, the moon’s final boss', 'Besiege den Mondkern, den Endboss des Mondes'],
  'Ayudante': ['Helper', 'Helfer'], 'Compra tu primer robot': ['Buy your first robot', 'Kauf deinen ersten Roboter'],
  'Flota completa': ['Full fleet', 'Volle Flotte'], 'Ten robots en las 4 bahías': ['Have robots in all 4 bays', 'Hab Roboter in allen 4 Buchten'],
  'Encuentro cercano': ['Close encounter', 'Unheimliche Begegnung'], 'Consigue un robot OVNI': ['Get a UFO robot', 'Hol dir einen UFO-Roboter'],
  'Sobre ruedas': ['On wheels', 'Auf Rädern'], 'Compra tu primer vehículo': ['Buy your first vehicle', 'Kauf dein erstes Fahrzeug'],
  'Con luz propia': ['Own light', 'Eigenes Licht'], 'Consigue una nave con luz para entrar en las cuevas': ['Get a ship with a light to enter caves', 'Hol dir ein Schiff mit Licht für die Höhlen'],
  'Armado': ['Armed', 'Bewaffnet'], 'Compra tu primera arma': ['Buy your first weapon', 'Kauf deine erste Waffe'],
  'Primera caza': ['First hunt', 'Erste Jagd'], 'Derrota a un enemigo': ['Defeat an enemy', 'Besiege einen Gegner'],
  'Cazador': ['Hunter', 'Jäger'], 'Derrota a 50 enemigos': ['Defeat 50 enemies', 'Besiege 50 Gegner'],
  'Exterminador': ['Exterminator', 'Vernichter'], 'Derrota a 500 enemigos': ['Defeat 500 enemies', 'Besiege 500 Gegner'],
  'Caza mayor': ['Big game', 'Großwild'], 'Derrota a un Titán': ['Defeat a Titan', 'Besiege einen Titan'],
  'Brillos lunares': ['Moon sparkles', 'Mondglitzer'], 'Recoge 10 cristales': ['Collect 10 crystals', 'Sammle 10 Kristalle'],
  'Espeleólogo': ['Caver', 'Höhlenforscher'], 'Descubre una cueva oculta': ['Discover a hidden cave', 'Entdecke eine versteckte Höhle'],
  'Mapa completo': ['Complete map', 'Komplette Karte'], 'Descubre las 4 cuevas': ['Discover all 4 caves', 'Entdecke alle 4 Höhlen'],
  'Abre 10 cofres en las cuevas': ['Open 10 chests in caves', 'Öffne 10 Truhen in Höhlen'],
  'Matagigantes': ['Giant slayer', 'Riesentöter'], 'Derrota a un jefe de cueva': ['Defeat a cave boss', 'Besiege einen Höhlenboss'],
  'Leyenda lunar': ['Lunar legend', 'Mondlegende'], 'Derrota a los 4 jefes': ['Defeat all 4 bosses', 'Besiege alle 4 Bosse'],
  'De vuelta a casa': ['Back home', 'Zurück nach Hause'], 'Construye la Supernave estelar': ['Build the Stellar supership', 'Bau das Stellare Superschiff'],
  'Gajes del oficio': ['Occupational hazard', 'Berufsrisiko'], 'Que te derroten una vez': ['Get defeated once', 'Werde einmal besiegt'],
  // ---- diario: secciones, pistas, jefes, minerales y fichas
  'Criaturas': ['Creatures', 'Kreaturen'], 'Jefes': ['Bosses', 'Bosse'], 'Minerales': ['Minerals', 'Mineralien'], 'Tripulación': ['Crew', 'Crew'],
  'Sigue explorando la Luna y las cuevas: anda por ahí.': ['Keep exploring the Moon and the caves: it is out there.', 'Erkunde weiter den Mond und die Höhlen: es ist irgendwo da draußen.'],
  'Vive al fondo de alguna cueva.': ['It lives at the end of some cave.', 'Er lebt am Ende irgendeiner Höhle.'],
  'Busca rocas con vetas de colores y pícalas.': ['Look for rocks with coloured veins and mine them.', 'Such Felsen mit bunten Adern und bau sie ab.'],
  'Alguien de la estación anda perdido por la Luna.': ['Someone from the station is lost on the Moon.', 'Jemand von der Station hat sich auf dem Mond verirrt.'],
  'Reina Larva': ['Larva Queen', 'Larvenkönigin'], 'Golem de Cristal': ['Crystal Golem', 'Kristallgolem'], 'Ojo Abisal': ['Abyssal Eye', 'Abgrundauge'], 'Rey Alien': ['Alien King', 'Alienkönig'],
  'Roca': ['Rock', 'Fels'], 'Hierro': ['Iron', 'Eisen'], 'Cuarzo': ['Quartz', 'Quarz'], 'Oro': ['Gold', 'Gold'], 'Esmeralda': ['Emerald', 'Smaragd'], 'Diamante lunar': ['Lunar diamond', 'Monddiamant'],
  'Normal': ['Normal', 'Normal'], 'Común': ['Common', 'Häufig'], 'Poco común': ['Uncommon', 'Ungewöhnlich'], 'Raro': ['Rare', 'Selten'], 'Muy raro': ['Very rare', 'Sehr selten'], 'Legendario': ['Legendary', 'Legendär'],
  'Derrotado': ['Defeated', 'Besiegt'], 'Sin derrotar': ['Not defeated', 'Unbesiegt'], 'En la tripulación': ['In the crew', 'In der Crew'],
  'Perdido: aún no lo has rescatado': ['Lost: you have not rescued them yet', 'Verirrt: noch nicht gerettet'],
  'Aparece a partir de la segunda luna. Se agacha un momento y carga en línea recta a toda velocidad: cuando lo veas encogerse, apártate de su camino.': ['Appears from the second moon on. It crouches for a moment and charges in a straight line at full speed: when you see it crouch, get out of its way.', 'Taucht ab dem zweiten Mond auf. Er duckt sich kurz und stürmt mit vollem Tempo geradeaus: wenn er sich duckt, geh aus dem Weg.'],
  'Pequeño y rapidísimo. Suele ir en grupo y se lanza a por ti. Un disparo basta.': ['Small and very fast. Usually comes in groups and rushes at you. One shot is enough.', 'Klein und blitzschnell. Kommt meist in Gruppen und stürzt sich auf dich. Ein Schuss reicht.'],
  'Lento, pero pega muy fuerte. Mantén la distancia y no dejes de disparar.': ['Slow, but hits very hard. Keep your distance and keep shooting.', 'Langsam, aber schlägt sehr hart zu. Halte Abstand und schieß weiter.'],
  'Guarda los cofres al fondo de los ramales de las cuevas. Aguanta muchísimo.': ['Guards the chests at the end of cave branches. Extremely tough.', 'Bewacht die Truhen am Ende der Höhlengänge. Hält enorm viel aus.'],
  'Escupe bolas de ácido desde lejos y se aparta si te acercas. Muévete de lado.': ['Spits acid balls from afar and backs off if you get close. Strafe sideways.', 'Spuckt Säurekugeln aus der Ferne und weicht zurück, wenn du näher kommst. Bewege dich seitlich.'],
  'Corre hacia ti y explota. Dispárale antes de que llegue.': ['Runs at you and explodes. Shoot it before it arrives.', 'Rennt auf dich zu und explodiert. Schieß, bevor er ankommt.'],
  'Un robot de la estación que se volvió loco. Rápido y pesado.': ['A station robot that went haywire. Fast and annoying.', 'Ein Stationsroboter, der durchgedreht ist. Schnell und lästig.'],
  'Robot de carga de la estación: lento, enorme y muy resistente.': ['Station cargo robot: slow, huge and very tough.', 'Lastroboter der Station: langsam, riesig und sehr zäh.'],
  'Torreta de la estación que dispara a todo lo que se acerca.': ['Station turret that shoots at anything that comes close.', 'Stationsgeschütz, das auf alles schießt, was sich nähert.'],
  'Un gusano gigante hecho de segmentos. Se mueve sin parar por su guarida.': ['A giant segmented worm. It never stops moving around its lair.', 'Ein riesiger Wurm aus Segmenten. Er bewegt sich ständig durch seinen Bau.'],
  'Un coloso de cristal. Lento, pero cada golpe suyo duele de verdad.': ['A crystal colossus. Slow, but every hit really hurts.', 'Ein Koloss aus Kristall. Langsam, aber jeder Treffer tut richtig weh.'],
  'El más duro de todos: cambia de fase y se protege con un escudo. Ve bien preparado.': ['The toughest of all: it changes phase and protects itself with a shield. Go well prepared.', 'Der härteste von allen: wechselt die Phase und schützt sich mit einem Schild. Sei gut vorbereitet.'],
  'El jefe de todos los aliens de la Luna.': ['The boss of all the aliens on the Moon.', 'Der Anführer aller Aliens auf dem Mond.'],
  'Vetas naranjas de óxido. El mineral más fácil de encontrar.': ['Orange rust veins. The easiest mineral to find.', 'Orange Rostadern. Das am leichtesten zu findende Mineral.'],
  'Cristales rosas que brillan con la luz.': ['Pink crystals that shine in the light.', 'Rosa Kristalle, die im Licht glänzen.'],
  'Pepitas amarillas. Ya merece la pena desviarse para picarlas.': ['Yellow nuggets. Worth a detour to mine them.', 'Gelbe Nuggets. Ein Umweg zum Abbauen lohnt sich.'],
  'Verde intenso. Muy pocas rocas lo tienen.': ['Deep green. Very few rocks have it.', 'Tiefgrün. Nur sehr wenige Felsen haben es.'],
  'Casi imposible de encontrar. Brilla en azul con luz propia.': ['Almost impossible to find. It glows blue with its own light.', 'Fast unmöglich zu finden. Leuchtet blau mit eigenem Licht.'],
  // ---- herramientas
  'Bastoncillo': ['Cotton swab', 'Wattestäbchen'], 'Paño': ['Cloth', 'Tuch'], 'Esponja': ['Sponge', 'Schwamm'], 'Cepillo': ['Brush', 'Bürste'],
  'Escoba': ['Broom', 'Besen'], 'Fregona': ['Mop', 'Wischmopp'], 'Mopa ancha': ['Wide mop', 'Breiter Mopp'], 'Barredora lunar': ['Lunar sweeper', 'Mondkehrmaschine'],
  'Escoba doble': ['Double broom', 'Doppelbesen'], 'Escoba mágica': ['Magic broom', 'Zauberbesen'], 'Escoba cósmica': ['Cosmic broom', 'Kosmischer Besen'],
  'Aspiradora nebular': ['Nebula vacuum', 'Nebelsauger'], 'Escoba galáctica': ['Galactic broom', 'Galaktischer Besen'], 'Barredora de plasma': ['Plasma sweeper', 'Plasmakehrer'],
  'Aspiradora vórtice': ['Vortex vacuum', 'Wirbelsauger'], 'Escoba cuántica': ['Quantum broom', 'Quantenbesen'], 'Escoba Big Bang': ['Big Bang broom', 'Urknall-Besen'],
  // ---- trajes
  'Clásico': ['Classic', 'Klassisch'], 'Naranja de obra': ['Builder orange', 'Bauarbeiter-Orange'], 'Rojo bombero': ['Firefighter red', 'Feuerwehrrot'],
  'Azul marino': ['Navy blue', 'Marineblau'], 'Verde explorador': ['Explorer green', 'Entdeckergrün'], 'Morado cósmico': ['Cosmic purple', 'Kosmisches Lila'],
  'Rosa chicle': ['Bubblegum pink', 'Kaugummi-Rosa'], 'Negro sigilo': ['Stealth black', 'Tarnschwarz'], 'Menta helada': ['Icy mint', 'Eisminze'], 'Dorado de lujo': ['Luxury gold', 'Luxusgold'],
  // ---- piezas de la Supernave
  'Motor de fusión': ['Fusion engine', 'Fusionstriebwerk'], 'Alas estelares': ['Stellar wings', 'Sternenflügel'], 'Cabina blindada': ['Armored cockpit', 'Gepanzertes Cockpit'],
  'Núcleo de antimateria': ['Antimatter core', 'Antimateriekern'],
  // ---- robots
  'Robotito': ['Little robot', 'Robötchen'], 'Aspiradora disco': ['Disc vacuum', 'Scheibensauger'], 'Barredora de arrastre': ['Drag sweeper', 'Schleppkehrer'],
  'Fregadora con tanque': ['Tank scrubber', 'Tank-Schrubber'], 'Camión barredor': ['Sweeper truck', 'Kehrlaster'], 'Dron aspirador lunar': ['Lunar vacuum drone', 'Mond-Saugdrohne'],
  'Todoterreno lunar': ['Lunar off-roader', 'Mond-Geländewagen'], 'Coche monstruo': ['Monster truck', 'Monstertruck'], 'Platillo volante': ['Flying saucer', 'Fliegende Untertasse'],
  'Nave nodriza OVNI': ['UFO mothership', 'UFO-Mutterschiff'], 'Enjambre estelar': ['Stellar swarm', 'Sternenschwarm'],
  // ---- refinería
  'Triturador': ['Crusher', 'Zerkleinerer'], 'Horno de fusión': ['Smelting furnace', 'Schmelzofen'], 'Compresor': ['Compressor', 'Kompressor'],
  'Tritura el polvo: cuántos kg refina cada segundo.': ['Crushes the dust: how many kg it refines per second.', 'Zerkleinert den Staub: wie viele kg pro Sekunde raffiniert werden.'],
  'Funde lo triturado en lingotes: multiplica lo que vale.': ['Smelts the crushed dust into ingots: multiplies its value.', 'Schmilzt das Zerkleinerte zu Barren: vervielfacht den Wert.'],
  'Guarda presión para cuando no juegas: más ritmo y más horas sin ti.': ['Stores pressure for when you are away: faster pace and more hours without you.', 'Speichert Druck für deine Abwesenheit: mehr Tempo und mehr Stunden ohne dich.'],
  // ---- árbol de habilidades: ramas y nodos

  'Limpieza': ['Cleaning', 'Reinigung'], 'Economía': ['Economy', 'Wirtschaft'], 'Combate': ['Combat', 'Kampf'], 'Exploración': ['Exploration', 'Erkundung'],
  'Cerdas duras': ['Hard bristles', 'Harte Borsten'], 'Cabezal ancho': ['Wide head', 'Breiter Kopf'], 'Paso ligero': ['Light step', 'Leichter Schritt'],
  'Motor turbo': ['Turbo motor', 'Turbomotor'], 'Aura limpiadora': ['Cleaning aura', 'Reinigungsaura'], 'Bidón más grande': ['Bigger bucket', 'Größerer Behälter'],
  'Polvo valioso': ['Valuable dust', 'Wertvoller Staub'], 'Vaciado rápido': ['Fast unloading', 'Schnelles Abladen'], 'Balizas de venta': ['Sales beacons', 'Verkaufsbaken'],
  'Geólogo': ['Geologist', 'Geologe'], 'Sinergia de sectores': ['Sector synergy', 'Sektorsynergie'], 'Memoria lunar': ['Lunar memory', 'Mondgedächtnis'],
  'Recogida de robots': ['Robot pickup', 'Roboterabholung'], 'Servomotores': ['Servomotors', 'Servomotoren'], 'Depósitos XL': ['XL tanks', 'XL-Tanks'],
  'Cepillos industriales': ['Industrial brushes', 'Industriebürsten'], 'Munición mejorada': ['Improved ammo', 'Verbesserte Munition'], 'Gatillo rápido': ['Quick trigger', 'Schneller Abzug'],
  'Puntería': ['Aim', 'Zielgenauigkeit'], 'Blindaje': ['Armor', 'Panzerung'], 'Nanobots médicos': ['Medical nanobots', 'Medizinische Nanobots'],
  'Pulmones de acero': ['Steel lungs', 'Stahllungen'], 'Cazatesoros': ['Treasure hunter', 'Schatzjäger'], 'Suerte lunar': ['Lunar luck', 'Mondglück'],
  // ---- «Pulsa E» y taquillas de la estación

  'Pulsa E: rebuscar en la taquilla': ['Press E: search the locker', 'Drück E: Spind durchsuchen'],
  'Rebuscando…': ['Searching…', 'Suche…'], 'Taquilla vacía': ['Empty locker', 'Leerer Spind'],
  'Pulsa E: abrir el cofre': ['Press E: open the chest', 'Drück E: Truhe öffnen'],
  'Pulsa E: leer el terminal': ['Press E: read the terminal', 'Drück E: Terminal lesen'],
  'Pulsa E: volver a leer el terminal': ['Press E: read the terminal again', 'Drück E: Terminal erneut lesen'],
  'Pulsa E para salir de la cueva': ['Press E to leave the cave', 'Drück E, um die Höhle zu verlassen'],
  'Pulsa E: reactivar la sala de control': ['Press E: reactivate the control room', 'Drück E: Kontrollraum reaktivieren'],
  'Sala de control funcionando': ['Control room running', 'Kontrollraum läuft'],
  'Pulsa E: teletransporte a la base': ['Press E: teleport to base', 'Drück E: Teleport zur Basis'],
  'Teletransportador sin energía': ['Teleporter has no power', 'Teleporter ohne Energie'],
  'Pulsa E: leer tu diario': ['Press E: read your diary', 'Drück E: Tagebuch lesen'],
  'Solo hay un calcetín desparejado': ['Just an odd sock', 'Nur eine einzelne Socke'],
  'Dentro hay un bocadillo de hace años. Mejor no': ['There is a years-old sandwich inside. Better not', 'Drin liegt ein jahrealtes Sandwich. Lieber nicht'],
  'Vacía. Alguien llegó antes': ['Empty. Someone got here first', 'Leer. Jemand war schneller'],
  'Un manual de robots en blanco': ['A blank robot manual', 'Ein leeres Roboterhandbuch'],
  'Solo tornillos sueltos': ['Only loose screws', 'Nur lose Schrauben'],
}

// Avisos con números o nombres: [patrón, english, deutsch]
const P = [
  [/^🏆 Logro: (.+) \(\+(.+)\)$/, (m) => `🏆 Achievement: ${tr1(m[1], 0)} (+${m[2]})`, (m) => `🏆 Erfolg: ${tr1(m[1], 1)} (+${m[2]})`],
  [/^Derrotados: (.+)$/, 'Defeated: $1', 'Besiegt: $1'],
  [/^Daño: explota$/, 'Damage: explodes', 'Schaden: explodiert'],
  [/^Daño: (.+)$/, 'Damage: $1', 'Schaden: $1'],
  [/^Vida: (.+)$/, 'Health: $1', 'Leben: $1'],
  [/^Guarda: (.+)$/, (m) => `Guards: ${tr1(m[1], 0)}`, (m) => `Bewacht: ${tr1(m[1], 1)}`],
  [/^Picados: (.+)$/, 'Mined: $1', 'Abgebaut: $1'],
  [/^Rareza: (.+)$/, (m) => `Rarity: ${tr1(m[1], 0)}`, (m) => `Seltenheit: ${tr1(m[1], 1)}`],
  [/^Salen en el (.+) % de las rocas$/, 'Found in $1% of rocks', 'In $1 % der Felsen'],

  [/^Pulsa E para hablar con (.+)$/, 'Press E to talk to $1', 'Drück E, um mit $1 zu sprechen'],
  [/^Pulsa E: leer tu diario \((\d+) nuevos?\)$/, 'Press E: read your diary ($1 new)', 'Drück E: Tagebuch lesen ($1 neu)'],

  [/^NÚCLEO LUNAR · (\d+) M$/, 'LUNAR CORE · $1 M', 'MONDKERN · $1 M'],
  [/^TE HAN DERRIBADO · OBSERVANDO A J(\d+)$/, 'KNOCKED DOWN · WATCHING P$1', 'AM BODEN · BEOBACHTEST S$1'],
  [/^eco de cueva bajo el polvo · (\d+) m$/, 'cave echo under the dust · $1 m', 'Höhlenecho unter dem Staub · $1 m'],
  [/^SECTOR (\d+)$/, 'SECTOR $1', 'SEKTOR $1'],
  [/^(.+) · ¡FURIOSO!$/, '$1 · ENRAGED!', '$1 · WÜTEND!'],
  [/^(.+) · ESCUDO(.*)$/, '$1 · SHIELD$2', '$1 · SCHILD$2'],
  [/^ESCUDO(.*)$/, 'SHIELD$1', 'SCHILD$1'],
  [/^¡Cofre! \+(.+) monedas$/, 'Chest! +$1 coins', 'Truhe! +$1 Münzen'],
  [/^¡Objetivo cumplido! \+(.+) monedas$/, 'Goal complete! +$1 coins', 'Ziel erreicht! +$1 Münzen'],
  [/^Rebuscando en la taquilla: \+(.+) monedas$/, 'Searching the locker: +$1 coins', 'Spind durchsucht: +$1 Münzen'],
  [/^Quedan (\d+) robots? en la sala: acaba con ellos para reactivarla$/, '$1 robot(s) left in the room: defeat them to reactivate it', 'Noch $1 Roboter im Raum: besiege sie, um ihn zu reaktivieren'],
  [/^¡Sala de control reactivada! \+(.+) monedas$/, 'Control room reactivated! +$1 coins', 'Kontrollraum reaktiviert! +$1 Münzen'],
  [/^(.+) tiene un encargo para ti: búscalo en la base \(!\)$/, '$1 has a job for you: find them in the base (!)', '$1 hat einen Auftrag für dich: such ihn in der Basis (!)'],
  [/^¡Has comprado (.+)!$/, 'You bought $1!', 'Du hast $1 gekauft!'],
  [/^(.+) te espera fuera$/, '$1 is waiting for you outside', '$1 wartet draußen auf dich'],
  [/^(.+) se ha quedado atrás: vuelve a por él$/, '$1 fell behind: go back for them', '$1 ist zurückgeblieben: hol ihn ab'],
  [/^Un astronauta se ha perdido cerca: (.+)\. Búscalo en el radar y llévalo a la base$/, 'An astronaut got lost nearby: $1. Find them on the radar and take them to base', 'Ein Astronaut hat sich in der Nähe verirrt: $1. Such ihn auf dem Radar und bring ihn zur Basis'],
  [/^Se ha perdido un astronauta \((.+)\): búscalo en el radar$/, 'An astronaut got lost ($1): find them on the radar', 'Ein Astronaut hat sich verirrt ($1): such ihn auf dem Radar'],
  [/^(.+) te sigue: llévalo a la base$/, '$1 is following you: take them to base', '$1 folgt dir: bring ihn zur Basis'],
  [/^El jugador (\d+) ha caído$/, 'Player $1 is down', 'Spieler $1 ist am Boden'],
  [/^¡Pieza recogida: (.+)! \((.+)\)$/, 'Part collected: $1! ($2)', 'Teil eingesammelt: $1! ($2)'],
  [/^¡Contra el Núcleo Lunar entre (\d+)! Es más duro, pero sois más$/, 'Against the Lunar Core with $1! Tougher, but there are more of you', 'Gegen den Mondkern zu $1! Härter, aber ihr seid mehr'],
  [/^¡Habéis derrotado al Núcleo Lunar! \+(.+) monedas$/, 'You all defeated the Lunar Core! +$1 coins', 'Ihr habt den Mondkern besiegt! +$1 Münzen'],
  [/^¡Has derrotado al Núcleo Lunar! \+(.+) monedas$/, 'You defeated the Lunar Core! +$1 coins', 'Du hast den Mondkern besiegt! +$1 Münzen'],
  [/^¡Luna completada! Ahora: (.+) · polvo ×(.+)$/, (m) => `Moon complete! Now: ${moonName(m[1], 0)} · dust ×${m[2]}`, (m) => `Mond geschafft! Jetzt: ${moonName(m[1], 1)} · Staub ×${m[2]}`],
  [/^Se acabó: (.+)$/, (m) => `Over: ${tr1(m[1], 0)}`, (m) => `Vorbei: ${tr1(m[1], 1)}`],
  [/^(.+): \+(\d+) monedas$/, (m) => `${tr1(m[1], 0)}: +${m[2]} coins`, (m) => `${tr1(m[1], 1)}: +${m[2]} Münzen`],
  [/^¡(.+)! (.+) durante (\d+) s$/, (m) => `${tr1(m[1], 0)}! ${tr1(m[2], 0)} for ${m[3]} s`, (m) => `${tr1(m[1], 1)}! ${tr1(m[2], 1)} für ${m[3]} s`],
  [/^¡(.+) \((.+)\)! \+(\d+) monedas$/, (m) => `${tr1(m[1], 0)} (${tr1(m[2][0].toUpperCase() + m[2].slice(1), 0).toLowerCase()})! +${m[3]} coins`, (m) => `${tr1(m[1], 1)} (${tr1(m[2][0].toUpperCase() + m[2].slice(1), 1).toLowerCase()})! +${m[3]} Münzen`],

  [/^¡Has abierto (.+) para todos! \(-(.+)\)$/, (m) => `You opened ${tr1(m[1], 0)} for everyone! (-${m[2]})`, (m) => `Du hast ${tr1(m[1], 1)} für alle geöffnet! (-${m[2]})`],
]

const tr1 = (s, i) => D[s]?.[i] ?? s

// Nombre de una luna («Luna Rosa Pálida», «Luna Nº 120») en el idioma i (0 inglés, 1 alemán)
const COLOR = {
  Gris: ['Grey', 'Grauer'], Azul: ['Blue', 'Blauer'], Rosa: ['Pink', 'Rosa'], Verde: ['Green', 'Grüner'], Dorada: ['Golden', 'Goldener'],
  Violeta: ['Violet', 'Violetter'], Roja: ['Red', 'Roter'], Turquesa: ['Turquoise', 'Türkiser'], Naranja: ['Orange', 'Oranger'], Lima: ['Lime', 'Limettengrüner'],
  'Índigo': ['Indigo', 'Indigoblauer'], Magenta: ['Magenta', 'Magenta'], 'Ámbar': ['Amber', 'Bernsteinfarbener'], Esmeralda: ['Emerald', 'Smaragdgrüner'],
  Coral: ['Coral', 'Korallenroter'], Celeste: ['Sky', 'Himmelblauer'],
}
const VARIANT = { 'Pálida': ['Pale', 'Blasser'], Intensa: ['Vivid', 'Intensiver'], Profunda: ['Deep', 'Tiefer'], Brillante: ['Bright', 'Strahlender'], Helada: ['Frozen', 'Eisiger'] }
export function moonName(name, i) {
  const num = name.match(/^Luna Nº (\d+)$/)
  if (num) return i === 0 ? `Moon No. ${num[1]}` : `Mond Nr. ${num[1]}`
  const m = name.match(/^Luna (\S+)(?: (\S+))?$/)
  if (!m || !COLOR[m[1]]) return name
  const c = COLOR[m[1]][i], v = m[2] ? VARIANT[m[2]]?.[i] : null
  if (i === 0) return `${v ? v + ' ' : ''}${c} Moon`
  // alemán: «Blasser Rosa Mond» suena raro → «Rosa Mond (blass)»
  return `${c} Mond${v ? ` (${v.replace(/er$/, '').toLowerCase()})` : ''}`
}

// Texto en español → idioma i (0 inglés, 1 alemán). Si no se conoce, se queda como está.
let UP = null // los mismos textos en mayúsculas (rótulos como «LABORATORIO»)
export function translate(s, i) {
  if (typeof s !== 'string' || !s) return s
  if (D[s]) return D[s][i]
  if (s.length > 2 && s === s.toUpperCase() && /[A-ZÁÉÍÓÚÑ]/.test(s)) {
    UP ??= Object.fromEntries(Object.entries(D).map(([k, v]) => [k.toUpperCase(), v.map((x) => x.toUpperCase())]))
    if (UP[s]) return UP[s][i]
  }

  if (s.startsWith('Luna ')) return moonName(s, i)
  for (const [re, en, de] of P) {
    const m = s.match(re)
    if (!m) continue
    const out = i === 0 ? en : de
    return typeof out === 'function' ? out(m) : s.replace(re, out)
  }
  return s
}
