# Fase 14 · De simulador a juego

## El diagnóstico, sin rodeos

Hoy PIXEL ERAS es un **generador de historia para leer**. Tiene mucho: reinos, dinastías, guerras, religiones, economía y personajes. Pero el espectador solo tiene un gesto: poner ×20 y mirar. Lo que ya engancha es pausar, leer un suceso, abrir una ciudad y descubrir por qué pasó algo. El juego tiene que **potenciar ese gesto** y darle tres cosas que hoy no tiene:

1. **No perderse lo importante.** A ×20 pasan diez cosas por segundo, y la boda que unirá dos reinos queda enterrada entre hambrunas menores.
2. **Apego.** Hay que tener a alguien por quien sufrir: una dinastía, un pueblo, una ciudad.
3. **Un poco de mano.** No hace falta jugar como en un juego de estrategia. Basta con poder tocar la historia de vez en cuando y ver qué cambia.

Los modelos son los juegos de «dios» y de dinastías, y los generadores de mundos tipo crónica: el placer está en las historias que surgen solas, no en optimizar.

## Cómo se juega (la propuesta)

### A. El Cronista: no perderse nada
- **Cámara de director.** Opcional. A velocidad alta, la cámara vuela sola a cada suceso grande (una boda real, una unión de coronas, una caída de imperio, una gran batalla). Muestra una tarjeta de cine durante 3 segundos (retrato, título y una frase) y sigue.
- **Pausa en los momentos.** Opcional. El juego se detiene solo en los sucesos que tú elijas: «mi dinastía», «guerras grandes», «nacimiento de religiones».
- **Titulares del siglo.** Al cerrar cada siglo, una portada de periódico o códice con 3 noticias y un mapa pequeño.

### B. Elegir un bando: el apego
- **Seguir una dinastía** (ya existe «Vivir esta dinastía»). Hay que profundizarlo con un árbol genealógico vivo, el aviso de que «tu heredero tiene 6 años» y las bodas que se te proponen.
- **Apuestas del cronista.** Al empezar, eliges qué reino dominará en el año 3000, qué fe será la mayor o qué ciudad será la más grande. Al final se puntúa.
- **Logros.** Por ejemplo: «Viste una unión de coronas que se rompió», «Un imperio de mil años», «Una dinastía de 20 reyes», «Sobreviviste a tres plagas».

### C. La mano del destino: un poco de agencia
- **Puntos de destino** que se acumulan con el tiempo y se gastan en empujones: una buena cosecha, inspirar a un genio, que nazca un profeta, un mal invierno para el invasor, o que un heredero sobreviva a la fiebre.
- Nada de órdenes directas. Son empujones, y la historia sigue siendo de ellos.

### D. El libro final
- Al terminar (o cuando quieras) se genera **un libro**: capítulos por edades, mapas de cada siglo, retratos de los protagonistas, árboles dinásticos y las grandes guerras. Se puede exportar como página o PDF para compartir. Es lo que convierte una partida en algo que enseñar.

## El mapa: ¿rectangular?

**Recomendación: mantener la rejilla rectangular para la simulación y cambiar cómo se presenta.**
- La rejilla es lo que hace posibles los caminos, la economía y las fronteras. Cambiarla a hexágonos o a una esfera costaría meses y no se notaría en la historia.
- Lo que se nota es el **borde**: el mundo parece una caja. Solución:
  - el océano se funde en niebla en los bordes;
  - un marco de **mapa antiguo** con rosa de los vientos, cartela con el nombre del mundo y monstruos marinos en los mares inexplorados;
  - un mapa que se «descubre»: lo que ningún pueblo ha visto sigue en blanco de pergamino hasta que llegan los exploradores.
- **Opcional, más adelante:** mundo que da la vuelta de este a oeste (cilindro). Las rutas oceánicas lo agradecerían, pero exige tocar el pathfinding y el render.
- Mundos más grandes («Gran continente») cuando el rendimiento lo permita.

## Estilo visual homogéneo

El problema es que cada capa se hizo por separado (terreno, edificios, fronteras, interfaz). Reglas para unificarlas:
1. **Una sola luz:** sol del noroeste y sombras al sureste en todo (terreno, edificios, árboles, retratos). *Hecho en esta fase: relieve suave píxel a píxel y sombras proyectadas bajo los edificios.*
2. **Una sola paleta maestra** de unos 48 colores, compartida por todos los generadores, con saturación contenida. *Primer paso hecho: el terreno se armoniza (menos saturado, luz cálida, cumbres más frías).*
3. **Una sola regla de contorno:** los objetos (edificios, barcos, gente) llevan contorno oscuro; el suelo no; las fronteras son una línea oscura con un filo de color, como en un atlas. *Hecho: fronteras sin neón.*
4. **Agua viva:** reflejos animados, orillas con espuma que se mueve y ríos con corriente.
5. **Estaciones y clima:** nieve en invierno en el norte, campos verdes y luego dorados, tormentas sobre el mar.
6. **Interfaz con el mismo lenguaje:** marcos de pergamino en 9 piezas, iconos con la misma paleta y una tipografía pixel coherente.

## Personajes vivos

*Hecho en esta fase:* **bodas reales y uniones de coronas** (`js/crowns.js`).
- Dos herederos o soberanos de reinos vecinos se casan. Si llegan a reinar a la vez, las coronas se unen, como con los Reyes Católicos.
- El hijo de esa boda hereda la corona de un progenitor y luego la del otro, y así se unen los reinos, como en Austria-Hungría.
- Si una dinastía se extingue, un rey extranjero con sangre de esa casa reclama el trono.
- La unión crea un nombre doble («Reino de Ziebrolis-Dru»). Si los pueblos son distintos, puede **romperse** décadas después.

**Siguiente, en este orden:**
1. **Regencias:** un rey niño gobierna con un regente, que a veces no quiere soltar el poder.
2. **Rivalidades y amistades** entre personajes: los dos generales que se odian, el maestro y el discípulo, el favorito del rey.
3. **Bastardos y pretendientes** que reclaman tronos años después.
4. **Ambiciones:** cada personaje importante quiere algo (la corona, venganza, una catedral, un amor) y lo persigue, aunque a veces no lo consigue.
5. **Cartas y frases:** los personajes hablan. Hay correspondencia entre reyes, discursos antes de las batallas y testamentos.

## Orden de trabajo propuesto

| Bloque | Qué | Por qué primero |
|---|---|---|
| 1 | ✅ Cámara de director y pausa en los momentos | Cambia cómo se vive cada partida, con poco código |
| 2 | ✅ Marco de mapa antiguo, niebla en los bordes y agua animada | Lo más visible del estilo |
| 3 | ✅ Regencias, rivalidades y pretendientes | Más historias que seguir |
| 4 | ✅ Apuestas, logros y titulares del siglo | Motivos para volver a jugar |
| 5 | ✅ Puntos de destino | Agencia ligera |
| 6 | El libro final exportable | Algo que compartir |

## Hecho: bloque 1 · cámara de director
- **Puntuación de momentos:** cada suceso se puntúa por tipo (unión de coronas 10, boda real 8, plaga 8, caída de un reino 8, nueva fe 7, nueva era 7, crisis del trono 6…). Suma +1 si es de importancia 3, hasta +2 por el tamaño de los reinos implicados y +5 si es de lo que sigues. Se muestran los de 7,5 o más.
- **Cola:** guarda los 6 mejores, olvida los de más de 25 años y deja 8 s a velocidad normal entre momentos (3 s si el momento pausa).
- **Vuelo:** 0,9 s con curva suave y un leve alejamiento a mitad del trayecto, como un plano de grúa. El destino es la ciudad, la guerra, la ciudad santa o la capital del suceso.
- **Prueba:** a ×20 desde el año 900, unos 4 s de momento por cada 8 s de juego normal, y la pausa con «Continuar» funciona. La partida del usuario no se tocó.

## Hecho: bloque 2 · mapa antiguo
- **Ganchos en el renderizador:** `render.js` admite `backdrop` (el color de la mesa) y `underlay`, que dibuja encima del terreno y debajo de las fronteras. `cartography.js` dibuja el marco y la cartela tras el dibujo normal, fuera del rectángulo del mundo. El encuadre inicial se aleja un 7% para que el marco se vea.
- **Rosa de los vientos:** va en la esquina con más mar abierto (distancia a tierra calculada al cargar el mundo).
- **Monstruos:** 4 modelos (serpiente, ballena, kraken, pez), hasta 5 en el mundo, separados al menos 32 casillas y a 10 o más del borde. Se balancean suavemente.
- **Destellos:** sobre una muestra fija del 16% de las casillas de mar, con fase y velocidad precalculadas.
- **Nombre del mundo:** se toma del pueblo más antiguo hacia el año 50 («Mundo de Stiphaa»).
- **Coste:** 1–2 ms por cuadro de cerca, menos de lejos.
- **Pendiente para más adelante:** las zonas sin descubrir en blanco de pergamino y el mundo que da la vuelta de este a oeste.

**Ajuste de la bruma** (a petición del usuario): se precalcula por casilla y solo sobre el mar. Llega como mucho al 50% de opacidad en el borde mismo, crece al cuadrado y desaparece a 2 casillas de tierra, así que ninguna ciudad costera queda tapada.

## Hecho: bloque 3 · la corte (`js/court.js`)
- **Regencias:**
  - se abren al coronarse un menor de 16 años en una monarquía de 2 o más ciudades;
  - el regente es la madre o el padre (80% cada uno), un tío o una tía (70%) o un gran señor creado para la ocasión;
  - si el regente muere, otro ocupa su lugar;
  - a la mayoría de edad, la ambición decide: base según el parentesco (gran señor 20%, tío 22%, madre 3%), +25% si es ambicioso, +10% si es cruel, −10% si es justo, +15% si ya eran rivales;
  - el regente usurpador encierra o asesina al rey (y sigue al mando), o provoca una guerra civil.
- **Vínculos** (`rivals` y `friends` en cada personaje, cada 5 años):
  - guerra de 5 años o más: los dos reyes, rivales (30%);
  - aliados: amigos (3,5% por soberano);
  - hermano ambicioso o cruel en la corte: rival (20%);
  - mecenas de un genio de su reino: amigo (8%);
  - genios del mismo arte: rivales (8% por pareja).
- **Consecuencias:**
  - reyes rivales: −6 de opinión entre sus reinos cada 5 años;
  - rivales en la misma corte: conjura (5% cada 5 años; en el 40% el soberano muere asesinado, si no el conspirador es ejecutado);
  - al morir alguien, sus rivales reaccionan (brindan, no van al funeral…) y sus amigos lo lloran.
- **Bastardos:** el 2% de los reyes, cada 3 años, tiene un hijo ilegítimo con una dama, una cantante o la hija de un molinero.
- **Pretendientes:**
  - a la muerte de un rey, su bastardo ambicioso reclama el trono;
  - un usurpador deja como pretendientes a dos miembros de la casa depuesta, que huyen a una corte vecina;
  - cada 5 años pueden alzarse: 2% de base, más si el reino está en decadencia, en guerra o en regencia, o si el pretendiente es ambicioso;
  - se alzan con una invasión del reino anfitrión (guerra de sucesión) o con una guerra civil;
  - si la invasión gana, el pretendiente es coronado.
- **Director:** nuevos momentos «LA REGENCIA», «CONJURA» y «EL PRETENDIENTE».
- **Prueba:** continente 4242 hasta el año 5000, sin errores. Unas 42 regencias (26 entregas registradas), 14 rivalidades entre reyes, 38 entre hermanos, 8 conjuras, 21 bastardos, 11 pretendientes y 3 pretendientes coronados tras una guerra. Las amistades (237) se redujeron después.

**Arreglo:** al suavizar la bruma quedó un fragmento suelto en `cartography.js` que rompía la carga del mapa antiguo (marco, rosa, monstruos y bruma). Se quitó, y ahora los 46 archivos se comprueban de una vez. Se añadió `serve.py`, un servidor sin caché.

## Hecho: bloque 4 · el cronista (`js/chronicler.js`)
- **Portadas:** al cerrar el siglo, annals.js escribe el título y el párrafo. El cronista añade las 3 mejores noticias (importancia ≥3, puntuadas por tipo), un mapa de propietarios a 1/3 de resolución (`Int16Array`, se guarda con la partida), la era y la población.
- **Apuestas:** se guardan en `s.bets`, cada una con `{y0, y1, picks, res}`. La ronda se abre desde el año 150 si hay al menos 4 Estados de 3 ciudades o más y quedan 300 años de partida. El plazo es de unos 800 años, redondeado al siglo. «Ahora no» salta la ronda.
- **Logros:** 21, guardados en `localStorage['px-logros']` (las pruebas usan `PX.ACH_KEY`). Se comprueban cada 10 años, y los contadores de crónica van en `s.stats`.
- **Prueba:**
  - continente 4242 hasta el año 2100: apuesta resuelta (1 punto) y portada en forma de códice;
  - archipiélago 5150 hasta el año 5000, sin errores: 49 portadas, periódico en la Era Moderna y 17 de 21 logros.

## Hecho: guerras que se ven (`js/warfare.js`) y momentos decisivos
- **Por qué:** el usuario veía que un ejército llegaba y la ciudad caía al instante. Ahora la guerra tiene tiempo y lugar.
- **Asedio** (`a.siege = {y0, prog}`):
  - progreso anual = clamp(ataque/defensa, 0.1, 3) × 0.12–0.4 + 0.03 × años;
  - la ciudad pierde un 2,5% de población al año y el sitiador un 2,5% de su fuerza;
  - al llegar a 1, asalto con +12% de fuerza por año de cerco, y el motor de siempre lo resuelve («… tras N años de asedio»);
  - desde el cuarto año, si la proporción es menor de 0,7, se levanta el cerco con un 30% de probabilidad al año;
  - para que el render dibuje al ejército en su sitio, `a.depart = a.arrive − 10000`.
- **Socorro:** en el 75% de los asedios, el defensor manda la mitad de su fuerza desde su ciudad más cercana. Al llegar hay batalla; los sitiadores atrincherados luchan con ×1,15.
- **Batalla campal:** dos ejércitos enemigos a 4 casillas o menos.
  - El nombre sale de la ciudad más cercana, con ordinal.
  - El estratega tiene ×1,15. El perdedor queda destruido; su general muere con un 20% de probabilidad (35% en las grandes batallas).
  - Las bajas son el 0,4–1,1% de la población de los dos Estados.
- **«Gran batalla»** (marcada con `e.great`): como mucho una por guerra y una cada 120 años en el mundo. Exige dos potencias (40 ciudades entre las dos y al menos 14 cada una) o un soberano en el campo (al menos 10 ciudades cada uno).
- **Guerras más largas:** el cansancio sube 0,016 al año, y la paz llega con probabilidad 0,006 + cansancio × 0,035 + |marcador|/420, a la mitad si hay un asedio en curso.
- **Director:** nueva categoría `epico`, activada por defecto (también en ajustes guardados, con `px-director-v=2`). Incluye uniones de coronas, rupturas, grandes batallas y caídas de reinos con 8 o más ciudades en su apogeo. Asedios y capitales van en «Guerras».
- **Prueba:** continente 4242 hasta el año 5000: 22 grandes batallas y 36 momentos decisivos en total. Mediana de 8 años por guerra (antes 6). La tarjeta de pausa aparece en una gran batalla.
- **Arreglos de paso:** las bajas ya no salían en decenas de millones; `greatPerson` y `artifactStep` fallaban con Estados sin ciudades o sin capital.

## Hecho: bloque 5 · la mano del destino (`js/destiny.js`)
- **Puntos:** `s.destiny = {pts, y, used}`. Se empieza con 3, se gana 1 cada 30 años y el tope es 12.
- **Empujones:** salen como botones en las fichas de ciudad, Estado y personaje, cada uno con su coste, y solo los que se pueden usar en ese momento. Cada uno deja su suceso en la crónica (`e.fate`).
- **«Que sobreviva a la fiebre»:** salva una vez de una muerte natural o por plaga durante 40 años.

