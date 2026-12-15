# PIXEL ERAS — Simulador de civilizaciones (prototipo)

Simulación histórica en pixel art: unas pocas personas llegan a un mundo generado
proceduralmente y, año a año, fundan aldeas, reinos e imperios; nacen religiones y
culturas; las dinastías se casan, heredan, se extinguen o se rebelan; hay guerras,
alianzas, vasallajes, plagas y grandes obras… durante hasta 10.000 años.

## Cómo jugar

Abre `index.html` con doble clic en cualquier navegador moderno. No necesita instalar nada.
(Si tu navegador bloquea archivos locales, ejecuta `python -m http.server` en esta
carpeta y abre <http://localhost:8000>.)

| Control | Acción |
|---|---|
| Rueda del ratón / `+` `-` | Zoom |
| Arrastrar / flechas | Mover el mapa |
| Clic en ciudad | Ver la ciudad |
| Clic en territorio | Ver el reino (o la religión / cultura / idioma / casa según la capa) |
| Clic en el año de una entrada | Ver el acontecimiento: por qué pasó, protagonistas, antecedentes y consecuencias |
| `Espacio` | Pausa |
| `1`–`7` | Velocidad: cuánto tiempo pasa en un segundo (semana, mes, año, lustro, década, siglo o máximo). A escala de semana o mes se ve el calendario del año y los avisos salen mes a mes |
| `Q` `W` `E` `R` `T` `Y` `U` | Capas: político, terreno, religión, cultura, idioma, casas, comercio |
| `/` o `Ctrl+K` | Buscar cualquier reino, personaje, casa, ciudad, cultura, religión o guerra |
| `Mayús+1`…`5` | Pestañas: Mundo, Crónica, Historia, Atlas, Ficha |
| `Alt+←` `Alt+→` / `Esc` | Atrás y adelante entre fichas |
| `F` / `C` / `P` | Seguir la ficha abierta / centrar el mapa en ella / ocultar el panel |
| `H` | Mapa del pasado |
| `1`–`4` en una decisión | Elegir opción |
| `?` | Todos los atajos |

El panel derecho tiene cinco pestañas:

- **Mundo**: la edad actual del mundo, cifras, grandes potencias, guerras en curso,
  personajes del momento, últimos grandes hechos y lo que sigues.
- **Crónica**: con buscador, filtros por tipo (Mayús+clic deja solo uno), nivel de importancia,
  separadores por siglo y un filtro ★ para ver solo lo que sigues.
- **Historia**: gráfico de qué Estados dominaron cada época y las **edades del mundo** con nombre
  («La Hegemonía de…», «La Rivalidad de… y…», «La Época de los Reinos Combatientes»), cada una
  con su resumen y sus hechos clave.
- **Atlas**: todo lo que existe o existió, por categorías y con filtro.
- **Ficha**: la entidad seleccionada, con atrás/adelante, migas de pan, «☆ Seguir», «⌖ centrar»
  y secciones plegables (se recuerdan entre partidas).

**Modo rol.** Abre la ficha de una casa, de un personaje o de un reino y pulsa **♛ Vivir esta
dinastía**. La partida se detiene en los momentos clave para que decidas: os declaran la guerra
(resistir, comprar la paz, pedir ayuda), la guerra va mal (rendirse o resistir), un vecino es débil
(atacar, exigir tributo, ofrecer amistad), la boda del heredero, una conjura en palacio y el consejo
(grandes obras, academias, impuestos, artistas, tesoros, fe oficial, fiestas). Si tu casa pierde el
trono, decides su papel en la corte (servir, conspirar por la corona o buscar fortuna lejos). Cuando
muere tu personaje pasas a su sucesor; si la casa se extingue, puedes seguir con la que hereda el reino.
La pestaña Mundo muestra tu dinastía, sus generaciones y tus últimas decisiones.

**Árboles genealógicos.** En la ficha de cualquier personaje o casa, **🌳 Árbol genealógico** abre su árbol:
antepasados, hermanos y descendientes de una persona, o la dinastía entera desde su fundador. Clic en alguien para
centrar el árbol en esa persona, «ficha» para abrir su ficha; se arrastra y se acerca con la rueda.

**El Emperador de la Humanidad.** Rarísimo: como mucho una vez por partida (y en la mayoría, nunca), aparece alguien
que dice haber vivido desde el principio de los tiempos y quiere a toda la humanidad bajo un solo trono. Hay cuatro
versiones: **la Gran Unificación** (conquista con sus Hijos hasta que el favorito le traiciona), **la Verdad Imperial**
(une a la humanidad y prohíbe a los dioses… que acabarán adorándole), **el Emperador Caído** (el salvador que se vuelve
tirano y contra el que se alza el mundo entero) y **el Vigilante Errante** (no reina: recorre los reinos, para guerras,
enseña y se va prometiendo volver). También se puede invocar con la mano del destino.

**Mapa del pasado.** Pulsa `H` (o «⌛ Ver el mapa del pasado» en Historia, o Mayús+clic en el gráfico)
para recorrer las fronteras de cualquier época con un deslizador o reproducir la historia entera.

Sigue un reino, personaje o casa para vivir su historia: sus noticias aparecen como avisos
destacados aunque la simulación vaya rápida, y puedes hacer que la partida se pause sola cuando
les pase algo importante. El mapa muestra una leyenda de la capa activa.

## Escenarios

- **La Isla Solitaria** — 20 personas en una isla; el resto del mundo espera al otro lado del mar.
- **El Archipiélago** — 3 clanes en islas dispersas.
- **El Gran Continente** — 5 tribus (100 personas) en un continente.
- **Dos Mundos** — 4 tribus en dos continentes separados por el océano.
- **Mundo Salvaje** — 6 pueblos en continentes e islas al azar.

Tamaños: pequeño, mediano, grande (256×180) y enorme (340×240). En los mapas grandes las ciudades
están más separadas y caben más (el máximo de ciudades depende de la tierra disponible).

La semilla hace el mundo y su historia reproducibles: misma semilla + escenario + tamaño = misma historia.

## Qué se simula

- **Mundo**: elevación con distorsión de dominio, cordilleras, canales marinos entre islas, clima,
  17 biomas con bordes mezclados, ríos que se ensanchan al recibir afluentes, lagos, costas.
- **Recursos** (20): trigo, pescado, ganado, caballos, cobre, hierro, madera noble, mármol, oro, plata,
  gemas, especias, seda, vino, incienso, sal, pieles, púrpura, carbón y petróleo. Dan alimento,
  fuerza militar, alcance naval, grandes obras o riqueza.
- **Comercio**: rutas terrestres (caravanas) y marítimas (barcos) entre ciudades, que siguen caminos
  reales por el mapa. Generan oro, importan recursos, mejoran las relaciones y difunden el saber;
  la guerra las bloquea. El oro paga mercenarios, maravillas y edades de oro.
- **Mundo construido**: las ciudades crecen en barrios que ocupan varias casillas, con plaza, murallas
  (de la Edad del Bronce al Renacimiento) y tejados según su cultura (terrazas y cúpulas, yurtas,
  casas nórdicas de madera, adobe…). Alrededor aparecen campos de cultivo (arrozales, acequias en el
  desierto, setos medievales), minas, canteras, salinas, pozos de petróleo, bosques talados y muelles.
  Los caminos nacen del tráfico real de comercio y vecindad: sendero → camino → calzada empedrada →
  ferrocarril → carretera, con puentes sobre los ríos. Las grandes obras se ven junto a su ciudad,
  las ciudades industriales echan humo, las caravanas se alargan con las rutas ricas y antiguas, y
  las ciudades destruidas dejan ruinas y campos abandonados. Los campos de batalla quedan marcados
  con tumbas durante un siglo.
- **Barcos visibles**: balsas, galeras, carabelas, galeones, vapores y buques modernos según la era.
  Los colonos cruzan el mar en expediciones, las flotas desembarcan para conquistar otras islas,
  los mercantes recorren las rutas y las barcas de pesca faenan junto a los puertos.
- **Ciudades**: crecimiento logístico según el alimento de su territorio y la era; 6 niveles
  (campamento → metrópolis); colonizan por tierra y, con navegación, por mar.
- **Gobiernos**: tribu, jefatura, horda (nómadas), principado, reino, imperio, confederación,
  república, república mercante y teocracia. Los títulos cambian con la cultura (Sultanato, Kanato,
  Jarlazgo, Ducado, Reino Solar…).
  - *Teocracias*: las fundan profetas o el clero de una ciudad santa; las gobierna un Sumo Sacerdote
    elegido en cónclave. Difunden su fe, bendicen o excomulgan a los reyes fieles y convocan cruzadas.
    Un general puede secularizarlas.
  - *Repúblicas mercantes* (Dux): los mercaderes toman el poder en reinos costeros ricos.
  - *Confederaciones*: pueblos hermanos aliados se unen; un caudillo puede coronarse.
  - Las repúblicas enormes pueden caer en manos de un emperador.
- **Reinos**: capital, poder militar, tesoro, prestigio, saber (9 eras, de la Edad de Piedra a la Moderna).
- **Personajes importantes**: gobernantes, consortes, herederos, generales, profetas, sabios y
  grandes figuras. Tienen 25 rasgos posibles, 4 habilidades, padres, hijos, cónyuges, hazañas y epítetos
  («el Conquistador», «la Sabia»…). Números regios (Kael II).
- **Casas nobles**: escudo de armas generado, prestigio, miembros, gobernantes producidos, reinos regidos.
- **Sucesión** según la cultura: primogenitura masculina/femenina/absoluta, antigüedad o electiva.
  Las crisis sucesorias pueden acabar en guerra civil y división del reino.
- **Religiones**: fes tradicionales, profetas que fundan nuevas religiones con dogmas, cismas,
  conversión de ciudades, religión oficial, guerras santas.
- **Culturas**: cada una con su idioma generado (nombres propios), costumbres y ley de sucesión;
  divergen con el tiempo y asimilan ciudades conquistadas.
- **Diplomacia**: opinión entre reinos (cultura, religión, rasgos, matrimonios, agravios),
  alianzas, matrimonios dinásticos, vasallaje.
- **Guerra**: cada guerra tiene una causa (guerra santa, cruzada, reconquista, reclamación dinástica,
  venganza, codicia de recursos, ambición, saqueo, honor ofendido, frontera…). Ejércitos que siguen
  caminos por tierra y flotas por mar, asedios, héroes, bajas, anexiones, rebeliones e independencias.
- **Inventos** (42): de la agricultura y la rueda a la imprenta, la pólvora, la máquina de vapor y la
  computadora. Cada uno lo inventa un personaje con nombre en una ciudad concreta, por una causa
  (la hambruna trae el arado pesado; el cobre, el bronce; las costas, la vela), da ventajas
  permanentes y se difunde por vecindad y comercio. Algunos tienen consecuencias: la imprenta
  provoca cismas, la pólvora deja obsoletas las murallas, la carabela abre la era de los descubrimientos.
- **Leyendas en vida**: los soberanos pueden ganarse títulos como Gran Conquistador, Legislador
  (promulga un código de leyes), Mecenas (siglo de oro), Tirano (purgas), Santo (milagros y
  conversiones), Reformador o Gran Constructor, con efectos en su reino.
- **Intrigas**: rivalidades entre casas nacidas de usurpaciones, purgas y regicidios; conjuras de
  cortesanos ambiciosos que pueden fracasar o acabar con el soberano; profecías al coronarse que se
  cumplen o no; cantares de gesta compuestos años después sobre los grandes conquistadores.
- **Épocas con nombre** en la historia de cada reino («La Época de los Cuatro Reyes», «La Gran
  Anarquía», «El Siglo de la Seda», «La Era de…»), **mitos de origen** de cada cultura y **panteones**
  de cada religión.
- **Civilizaciones distintas**: cada cultura nace marcada por su tierra natal (costas, desiertos,
  estepas, selvas, montañas, tierras frías…), que decide sus tradiciones, su arquitectura y sus
  títulos (Talasocracia, Cacicazgo, Clan, Kanato, Sultanato, Jarlazgo…). Tiene un carácter propio
  (marcial o pacífica, devota o escéptica, cosmopolita o recelosa, jerárquica o igualitaria) que
  cambia con su historia y pesa en sus guerras, su comercio, su saber y su fe; costumbres (comida,
  fiestas, ritos funerarios), linaje y familia de pueblos, y grandes obras propias de su estilo.
- **Ideologías** (desde el Renacimiento): un pensador publica el libro que funda el absolutismo, el
  liberalismo, el tradicionalismo, el nacionalismo, el socialismo o la tecnocracia; los Estados las
  adoptan según su carácter y sus vecinos, y traen revoluciones, golpes de Estado, repúblicas
  populares, enemistades ideológicas y movimientos nacionales que dividen los imperios.
- **Lore**: biografías generadas de cada personaje, retratos pixel (corona, mitra, turbante, yelmo…;
  en gris al morir), anales de cada reino, leyendas de fundación de las ciudades, relato de cada
  guerra y el «por qué» de los grandes acontecimientos.
- **Eventos**: plagas que se propagan, hambrunas, terremotos, edades de oro, maravillas.
- **Un mundo con nombre**: los pueblos bautizan los mares, océanos, golfos, lagos, ríos, cordilleras,
  desiertos, selvas, bosques e islas que descubren, con un mito para cada lugar. Los nombres aparecen
  en el mapa y en la crónica («a orillas del Río…», «al pie de los Montes…»).
- **Prodigios y catástrofes**: cometas (y un astrónomo que calcula su regreso), eclipses que detienen
  batallas, terremotos que derriban maravillas, volcanes, crecidas de los ríos y grandes incendios.
- **Tesoros**: coronas, espadas de conquistadores, libros sagrados, reliquias de santos y joyas de las
  edades de oro. Pasan de mano en mano como botín, se pierden en saqueos y ruinas y, siglos después,
  los arqueólogos los desentierran y acaban en un museo.
- **Gente corriente y vida privada**: héroes populares (cazadores de bestias, bandidos generosos,
  viajeros, rebeldes), amores secretos y fugas de la corte, duelos entre casas enemigas, lemas de los
  soberanos y últimas palabras.
- **Un mundo que se fragmenta**: los grandes reinos pueden repartirse entre los hijos del rey
  («la Partición»), y sus herederos lucharán en guerras de reunificación o seguirán caminos
  separados para siempre. Los imperios demasiado grandes pierden provincias, que se proclaman
  independientes, y las colonias de ultramar se emancipan.
- **Lenguas que se separan**: cada pueblo habla su propia lengua, con un vocabulario que se hereda
  transformado (cognados: «kaor» → «kaur»). Nacen dialectos tras las fronteras y en las tierras lejanas,
  y con los siglos se vuelven lenguas; los colonos de ultramar y los Estados cerrados desarrollan lenguas
  propias. La capa **Idioma** pinta las lenguas hermanas en tonos parecidos, y el Atlas tiene un
  **árbol de lenguas**.
- **Formas de Estado de toda la historia**: polis y tiranías, ligas mercantes, califatos y taifas,
  órdenes militares, protectorados con restauración monárquica, monarquías constitucionales,
  federaciones, juntas militares, dictaduras nacionalistas, virreinatos de ultramar y repúblicas piratas.
- **Grandes conquistadores**: un soberano (o un general golpista) ambicioso y genial en la guerra jura
  conquistar el mundo; su ejército crece y declara guerra tras guerra. Si somete imperios se proclama
  Hegemón; cuando muere, sus generales pueden repartirse el imperio y lo conquistado se tambalea.
- **Hegemonías**: un emperador que somete a otro imperio y domina buena parte del mundo se proclama
  Hegemón.
- **Islas aislacionistas** que cierran sus puertos durante siglos (hasta que una flota extranjera
  las obliga a abrirlos) y **monasterios** en islas remotas que salvan los libros de los Estados
  caídos, a veces redescubiertos siglos después… o arrasados por saqueadores.
- **Ciudades con carácter**: epítetos («la Eterna», «la Docta», «la Mil Veces Conquistada»…),
  barrios, gremios, tesoros y héroes locales.

### Fase 8 · jerarquía y una interfaz técnica

- **Cada hecho pesa** (`js/events.js`): un peso de 0 a 100 según cuánto del mundo toca (el tamaño de los reinos implicados frente a la mayor potencia; en una guerra cuenta sobre todo el bando pequeño) y según su clase (hegemonías, particiones, conquistadores, primeros en entrar en una era…). Hay cuatro niveles: **Hito**, Importante, Normal y Menor. Los umbrales se ajustan solos para dar unos 3–4 hitos y unos 40 hechos importantes por siglo, en un continente o en un archipiélago de mil islas.
- **Avisos**: uno a la vez, solo para hitos y para tu pueblo.
- **Épocas con nombre propio**: cuando un tipo de régimen domina el mundo, la época se llama así («La Era de las Federaciones», «El Tiempo de las Ligas», «La Edad de la Fe»…). Si no domina ninguno, el nombre depende de cuánto se guerreó. Dos épocas seguidas con el mismo nombre se funden en una.
- **Interfaz** (`js/icons.js`, `js/ui8.js`): iconos pixel propios de 9×9 en vez de emoji. Tema plano con líneas de 1px, sin degradados ni sombras, y color solo cuando significa algo.
  - Barra superior: año, velocidad, tu pueblo y buscar.
  - Capas sobre el mapa: Política, Terreno, Pueblos (cultura, lengua o religión), Casas y Comercio.
  - Panel con tres pestañas:
    - **Ahora**: tu pueblo, lo que está en curso, los últimos hitos, cifras y potencias.
    - **Crónica**: dos vistas, Hechos y Épocas. Filtros Hitos, Importante y Todo; cada guerra se agrupa en una sola tarjeta desplegable.
    - **Atlas**.
  - La ficha se abre como un cajón sobre el panel, con las cifras clave arriba. Se cierra con Esc.
- **Atajos**:
  - <kbd>F</kbd> va a tu pueblo; <kbd>Mayús+F</kbd> sigue la ficha abierta.
  - <kbd>J</kbd> y <kbd>K</kbd> saltan de hito en hito y centran el mapa.

### Fase 9 · títulos feudales y lenguas realistas

- **Títulos de jure** (`js/titles.js`): cada ciudad es un condado. Desde la Edad del Bronce, las ciudades cercanas se agrupan en **ducados**, que tienen nombre y sede propios.
  - Un señor con dos ducados y cinco ciudades se proclama rey y crea un **reino**. Con dos reinos, o un gran reino en la Edad del Hierro, se proclama emperador y crea un **imperio**.
  - Los títulos duran más que sus dueños. Un reino puede quedar vacante y otro señor puede reclamarlo siglos después («restaura el viejo Reino de…»).
- **El rango sigue a los títulos**: tribu → condado → ducado → reino → imperio. Hay nombres según la cultura: beylicato, emirato, jarlazgo, ulus, tumen.
- **Herencia por títulos**:
  - Un emperador deja el imperio a su primogénito; los otros hijos reciben los demás reinos como **reyes vasallos**.
  - Un rey con varios reinos los reparte entre sus hijos.
  - Un rey con un solo reino da a los menores ducados en **infantazgo**, como vasallos de su hermano.
  - La lealtad se enfría cuando las casas se separan, y los vasallos acaban rebelándose o siendo absorbidos.
- **Reclamaciones**: un nuevo casus belli. Un ducado que pertenece de jure a tu reino, pero está en manos de otro, permite declarar la «Guerra por el Ducado de X»; si ganas, te quedas con sus condados.
- **Súbditos**: vasallos, infantazgos, reyes vasallos, virreinatos y protectorados.
  - Un virreinato cuya metrópoli desaparece se proclama independiente como reino o república.
  - En la Edad Media tardía y en la modernidad, las grandes potencias imponen protectorados a vecinos pequeños.
  - En la era moderna, los vasallajes entre repúblicas se resuelven por integración o por independencia.
- **Mapa**:
  - Capa Política: cada reino aparece con sus vasallos en su color, separados por una línea fina. La etiqueta muestra el nombre corto en grande y, debajo, el tipo de Estado y el número de vasallos.
  - Capa nueva **Títulos** (<kbd>O</kbd>): reinos de jure por color y ducados por línea fina.
  - Al pasar el ratón por una ciudad se ve su ducado, su reino y su señor.
  - Cada título tiene su ficha: condados o ducados, titulares e historia. La ficha de un reino tiene una sección **Señorío**: títulos, vasallos y reclamaciones.
- **Lenguas realistas** (`js/tongues.js`):
  - Las identidades regionales nacen como dialectos, no como lenguas.
  - Un dialecto solo llega a lengua con Estado propio o con siglos de aislamiento.
  - La lengua del Estado se impone, sobre todo desde el Renacimiento: escuela e imprenta.
  - Las lenguas mueren («muere el último hablante del…») y nacen lenguas mezcladas en las ciudades comerciales.
  - Resultado: las lenguas suben hasta la Edad Media y bajan en la era moderna.


### Fase 10 · imperios, hegemonías y gobiernos con ciclos (`js/cycles.js`)
- **Política imperial**: reinos e imperios anexionan vasallos (pacíficamente tras décadas de lealtad, por la fuerza si desobedecen, o por falta de herederos), obligan a vecinos pequeños a rendir homenaje y, cuando son demasiado grandes, entregan provincias lejanas como ducados vasallos.
- **Estabilidad por legitimidad**: gobernar tus propios títulos de jure da estabilidad; la tierra de títulos ajenos la quita; un señor en paz estabiliza a sus vasallos.
- **Hegemonía = imperio de imperios**: hace falta poseer dos títulos imperiales (directamente o por un vasallo). No se hereda: al morir el hegemón, el heredero conserva un imperio y los otros pasan a otro hijo o se independizan; durante 200 años puede reclamarlos por la guerra.
- **Ciclos (parte D)**: generales que coronan repúblicas (o se hacen Caudillo en la era moderna), ligas que se convierten en Estados, virreinatos que proclaman la independencia, órdenes que se secularizan, repúblicas populares nacidas de crisis, federaciones que se separan por referéndum (también por puro tamaño), repúblicas piratas en islas lejanas y hordas nómadas.
- **Nombres con carácter**: Reino Unido de A y B, Gran Reino, Sacro Imperio y Sacra Hegemonía (si poseen la ciudad santa).

### Fase 11 · un mundo vivo (`js/figures.js`, `js/lifedraw.js`, `js/figui.js`)
- **Grandes figuras** que no gobiernan pero cambian el mundo:
  - sabios y científicas escriben obras y fundan escuelas o universidades que aceleran el saber;
  - artistas crean obras maestras; si coinciden varias, llega un **Siglo de Oro**;
  - exploradores hacen expediciones que se ven en el mapa (y a veces no vuelven);
  - mercaderes y banqueras fundan casas de comercio;
  - santos hacen milagros y convierten ciudades; su tumba se vuelve **santuario de peregrinación**;
  - reformadores consiguen códigos de leyes, abolición, sufragio o sanidad, o acaban en el exilio o el patíbulo.
- **Gente en el mapa** (al acercarse): vecinos que van y vienen, campesinos en los campos, misioneros cuando una ciudad cambia de fe, peregrinos hacia ciudades santas y santuarios. Los soberanos (con corona) y las figuras célebres aparecen junto a su ciudad, con su nombre; al hacer clic se abre su ficha.
- **Interfaz**: «Personajes de hoy» en el panel Ahora, sección «Obra» en la ficha de persona, «Vida de la ciudad» en la ficha de ciudad, e «Inmortales» en el Atlas (Personajes).

### Fase 12 · sociedad, religión viva y rendimiento (`js/society.js`)
- **Pausa real**: en pausa nada se mueve (carros, barcos, gente, humo).
- **Rendimiento**: presupuesto por cuadro para simular y para redibujar el terreno construido; la capa de territorio se calcula por ciudad y no por casilla; el panel se refresca menos a gran velocidad. A 80× pasa de ~13 a ~27 cuadros por segundo y simula el doble de años.
- **Mapa con intención**: un solo vehículo por tramo de camino, solo en las rutas importantes y de cerca (en la capa Comercio se ven todas); recursos solo en Comercio o muy de cerca.
- **Conurbaciones**: las aldeas pegadas a una gran ciudad se vuelven barrios, y dos ciudades grandes vecinas (8.000+ y 10.000+ habitantes) se funden en una sola. El sitio no se vuelve a ocupar.
- **Clases sociales** por ciudad (campesinos, artesanos, burgueses, clero, nobleza, obreros), cada una con su humor. El malestar quita estabilidad y provoca revueltas de clase: guerras campesinas, motines gremiales, barricadas burguesas (que pueden traer una constitución), frondas nobiliarias, huelgas generales (sufragio, sanidad). Éxodo rural en la era industrial.
- **Religión viva**: concilios que fijan el dogma o provocan cismas, órdenes religiosas (predicadores, hospitalarios, mendicantes, misioneros, copistas) que actúan en el mundo, y persecuciones (conversiones forzosas o expulsiones con refugiados).
- **Pixel art**: edificios notables dentro de las ciudades (palacio, templo o catedral, escuela, mercado o banca, santuario, fábrica con humo).

### Fase 13 · de crónica a historia (`js/save.js`, `js/annals.js`)
- **Partidas**: botón «Partidas» (Ctrl+S). Guarda en el navegador o descarga un archivo `.pxe`, y carga desde cualquiera de los dos. Hay autoguardado al pausar.
- **Crónica con forma**: la burocracia (elecciones, bodas, conversiones) queda en las fichas. Los hitos son solo lo que cambia el mundo.
- **Crónica de los siglos**: un título y un párrafo por siglo. **Las grandes historias** cuentan imperios, guerras, fes y nombres de principio a fin.
- **Ciclo de vida** (`js/decline.js`): auge, apogeo, decadencia y crisis. Los grandes Estados pueden derrumbarse y hundir su región en unos **siglos oscuros**, que retroceden una era hasta un renacimiento. Hay menos Estados efímeros.
- **Era moderna viva** (`js/modern.js`): guerra fría y bloques, Grandes Guerras, una organización internacional, descolonización, la Gran Depresión y el cambio del clima. Ningún gobierno pasa del 40% de los Estados. El saber avanza más despacio en las eras tardías.
- **Mapa legible** (`js/mapview.js`): dos reinos vecinos nunca tienen colores parecidos; el borde nacional es grueso y las fronteras internas solo se ven de cerca. De lejos solo se ven las ciudades importantes, y en la era moderna los rascacielos quedan para las grandes. Los reinos en decadencia se ven rayados, los siglos oscuros como una sombra, y el mapa marca dónde hubo revueltas, plagas, catástrofes, derrumbes, ciudades nuevas y fes nuevas. El tooltip y la leyenda usan los colores del mapa.
- **Personajes que se recuerdan** (`js/renown.js`): una sola fama para reyes, conquistadores, profetas, fundadores y figuras. «Protagonistas» en Ahora, con qué está haciendo cada uno; «nombres del siglo» en la crónica de los siglos; línea de vida en la ficha de persona.
- **Relato de la guerra**: los aliados que se suman el mismo año por la misma razón van en una sola línea.
- **Economía** (`js/economy.js`): cinco bienes (grano, madera, metal, lujo, manufacturas) con producción, necesidad y comercio, primero dentro del Estado y después con sus socios. Las cosechas dependen de un clima por regiones con sequías. Hay hambrunas con causa, auges de ciudades prósperas y bancarrotas de los Estados que alargan sus guerras. Donde falta madera se talan los bosques; donde falta metal se abren canteras. La prosperidad cambia cuánta gente cabe en una ciudad. La vista Comercio pinta la prosperidad. Ficha de ciudad y de Estado con «Economía»; «Economía del mundo» en Ahora.
- **Caminos y ciudades**: los caminos serpentean y cambian de ancho y textura según su clase (senda, camino, calzada, carretera, ferrocarril con traviesas, autopista con línea amarilla). Los puentes solo aparecen donde se cruza un río. En la era moderna hay menos autopistas y más carreteras. Torres de cristal con remates, bloques de pisos, parques y casas adosadas de ladrillo.
- **Vasallos** con la paleta de su señor: el mismo tono, más claro u oscuro.
- **Enclaves** (`js/enclaves.js`): un trozo suelto de un reino rodeado casi por completo por otro estorba a sus vecinos. El que lo rodea lo compra, lo absorbe (si comparten lengua o fe), se lo cede su dueño o lo conquista. Las ciudades santas se respetan, como el Vaticano.
- **Ríos**: las ciudades del mismo río comercian en barcazas (rutas turquesa). Valen mucho en las eras antiguas y pierden peso cuando llegan el ferrocarril y la carretera. No abren caminos por la orilla.
- **Retratos** (`js/portrait.js`): las fichas usan retratos de 40×50 a escala ×3, con:
  - ropa según la época que vivió el personaje (pieles, túnica, toga, manto, jubón con gorguera, levita, traje y corbata) y según su cultura (túnica cruzada oriental, pieles de la estepa);
  - según su cargo: armadura o uniforme, sotana y mitra, birrete, armiño para los reyes, laurel para los cónsules y nada en la cabeza para los presidentes;
  - peinados, barbas, arrugas, cicatrices y expresión según su carácter;
  - un marco de oro (soberanos), plata (célebres) o madera (los demás), una estrella para los legendarios y color sepia para los muertos.
- **Ficha de personaje**: una galería «Familia y sucesión» con las caras de padres, cónyuges, hijos, predecesor y sucesor; cada cara se abre con un clic.
- Plan completo y crítica: `PLAN-FASE-13.md`.

## Fase 14 · De simulador a juego (en curso)
- Visión y orden de trabajo: `PLAN-FASE-14.md`.
- **Cámara de director** (`js/director.js`, botón «Director» o tecla **V**; activa por defecto):
  - a ×20 o más, la cámara vuela a los grandes momentos (bodas reales, uniones de coronas, plagas, caídas de reinos, nuevas fes, nuevas eras, crisis del trono) y muestra una tarjeta con retrato o bandera, el suceso y su porqué;
  - el tiempo baja a ×1 unos 4 s y luego vuelve a su ritmo, con al menos 8 s entre momento y momento;
  - el menú ▾ permite **pausar** en las categorías que elijas (por defecto, en lo que sigues); se reanuda con «Continuar» o Intro.
- **Mapa antiguo** (`js/cartography.js`):
  - el mundo se presenta como una carta, con marco de madera, banda graduada en blanco y negro, filetes dorados y rombos en las esquinas;
  - una cartela con el nombre del mundo, el año y la era;
  - una rosa de los vientos en el mar más abierto;
  - el mar se funde en una bruma leve en los bordes, solo sobre el mar y a más de 2 casillas de la costa;
  - hay monstruos marinos en las aguas más hondas, que se desvanecen al llegar el Renacimiento y desaparecen con la era industrial;
  - destellos que derivan sobre el agua.
- **Guerras que se ven** (`js/warfare.js`):
  - **Asedios:** las ciudades amuralladas (nivel 2 o más) y las capitales no caen de un golpe. Se sitian durante años: el campamento rodea la ciudad con tiendas, estandarte, humo e incendios, y con arietes, trebuchets o cañones según la época, más una barra de progreso. La ciudad pasa hambre y el sitiador puede rendirse y levantar el cerco.
  - **Socorro:** el sitiado manda un ejército a romper el cerco.
  - **Batallas campales:** los ejércitos enemigos que se cruzan por el camino luchan, y cada batalla tiene nombre («Segunda batalla de Aacan»). En el mapa se ven dos líneas de soldados con lanzas, polvo, chispas y el estandarte del vencedor durante unos segundos.
  - **Arengas y últimas palabras:** los generales hablan antes de la carga y sus frases quedan en su ficha (bloque «Frases»).
  - **Más largas y con más peso:** las guerras duran más (mediana de 8 años, el 10% más largo pasa de 15) y nadie firma la paz con un asedio a medias.
  - **Ejércitos:** cada uno se dibuja como una columna de 1 a 5 soldados con estandarte. Las bajas van a escala de la población.
- **Momentos decisivos:** el director tiene una categoría nueva, activada por defecto, que pausa el juego en uniones y rupturas de coronas, grandes batallas (unas 20 por partida, como mucho una cada 120 años) y caídas de reinos grandes («Cae el Reino de X: Y toma Z, su último bastión»).
- **La mano del destino** (`js/destiny.js`, contador ✦ en la barra):
  - Cada 30 años ganas un punto, hasta 12, y lo gastas desde las fichas.
  - **Ciudad:** una cosecha prodigiosa (1), que nazca un genio (3), que surja un profeta (5), que resistan los muros (2).
  - **Estado:** un invierno para el invasor (2), vientos de paz (3), una edad dorada (4).
  - **Personaje:** que sobreviva a la fiebre (2), inspirarle (2), que tenga un heredero (3).
- **El cronista** (`js/chronicler.js`, botón 📜 o tecla C):
  - **Apuestas:** cuando el mundo tiene al menos 4 reinos de 3 ciudades, el cronista pregunta qué Estado será el mayor, qué fe tendrá más ciudades y qué ciudad será la más grande unos 800 años después. Acertar el primer puesto da 3 puntos; el segundo o el tercero, 1. Al vencer el plazo ajusta cuentas y abre otra ronda.
  - **Logros:** 21 logros que se guardan en el navegador y valen para todas las partidas («Un imperio de mil años», «El regente que no se fue», «El rey que volvió del exilio»…).
  - **Portadas del siglo:** al cerrar cada siglo aparece una portada pequeña en la esquina, con el título del siglo, sus tres grandes noticias y un mapa. Hasta la Edad Media es un códice; desde el Renacimiento, un periódico. Con un clic se lee entera, y todas quedan archivadas. En el menú ▾ del director se puede pedir que el juego se pause en cada portada.
- **Servidor sin caché** (`serve.py`): `python serve.py` sirve el juego sin que el navegador guarde versiones viejas de los archivos.
- **La corte** (`js/court.js`):
  - **Regencias:** un rey menor de 16 años gobierna por boca de un regente (su madre o su padre, un tío o un gran señor). Al llegar a la mayoría de edad, el regente le entrega el poder… o se corona, o provoca una guerra civil.
  - **Rivalidades y amistades:** reyes enfrentados en guerras largas, hermanos que no aceptan ser segundos, artistas que compiten, aliados que se hacen amigos y mecenas.
    - Los reyes rivales enfrían las relaciones entre sus reinos.
    - Los rivales dentro de una corte urden conjuras.
    - Al morir alguien, sus rivales y amigos reaccionan.
  - **Bastardos y pretendientes:** los reyes tienen hijos ilegítimos, y las casas depuestas huyen a cortes extranjeras.
    - Si el reino se debilita, el pretendiente se alza en guerra civil o un reino vecino lo invade para sentarlo en el trono; si gana, es coronado.
  - En las fichas aparecen los bloques «En la corte» (rivales, amigos, regencia, pretensiones) y «El trono en disputa».
- **Bodas reales y uniones de coronas** (`js/crowns.js`):
  - herederos o soberanos de reinos vecinos se casan, y si reinan a la vez las coronas se unen;
  - el hijo que hereda las dos coronas une los reinos;
  - una dinastía extinguida pasa a un rey extranjero con su sangre;
  - la unión lleva un nombre doble y se puede romper.
- **Caminos:** ya no recorren los ríos, solo los cruzan con puentes. Se trazan rectos (sin escaleras) y aprovechan los caminos ya existentes.
- **Estilo:**
  - relieve suave píxel a píxel con sol del noroeste, paleta del terreno armonizada y cumbres más frías;
  - sombra proyectada bajo los edificios;
  - fronteras con línea oscura y filo de color, sin neón.

## Fase 15 · Un mundo con más historia

- **Gobiernos curiosos** (`js/govs.js`). Aparecen con poca probabilidad y solo en las circunstancias justas, y cada uno tiene su forma de acabar:
  - consejo de ancianos, diarquía (dos reyes de dos casas) y monarquía electiva (la Mancomunidad);
  - shogunato (un general gobierna en nombre de un soberano sin poder, hasta la «restauración»);
  - sultanato mameluco, principado episcopal y compañía comercial;
  - triunvirato (acaba en imperio), tetrarquía (puede partirse en guerra civil a la muerte de un augusto);
  - comuna, territorio libre y tecnocracia;
  - dominio divino (el de un semidiós).
- **Estados títere**: en la era moderna, un vencedor puede convertir al vencido en títere, con un gobierno colaboracionista. Los títeres no pagan tributo como un vasallo: esperan su revolución. Los vasallos de otra cultura sueñan con la independencia («Despierta la nación»).
- **Espías y desestabilizadores** (`js/intrigue.js`): cada Estado mediano tiene su maestro de espías, que roba secretos, agita provincias, siembra propaganda, compra golpes de Estado o envenena soberanos. Si los pillan, hay ejecuciones, crisis diplomáticas y guerras de venganza.
- **Sectas** dentro de cada gran fe: místicos, penitentes (más en tiempos de peste), milenaristas con su fecha del fin del mundo, herejes (perseguidos en la hoguera o convertidos en una fe nueva) y sociedades secretas que derriban reyes. Se ven en la ficha de la religión y de la ciudad.
- **Semidioses** (`js/demigods.js`): muy de vez en cuando, o por 8 puntos de destino, aparece alguien a quien adoran como a un dios. Funda una fe, se alza con las ciudades vecinas, proclama un dominio divino y conquista. No muere de viejo ni de peste y casi nunca a manos de un asesino, pero sí cae en la guerra. Cuando muere, sus fieles fundan su culto.
- **Museos y tesoros** (`js/museums.js`):
  - gabinetes de maravillas y museos reales o nacionales en las capitales;
  - obras maestras de los artistas, mapas de los exploradores, instrumentos de los sabios y códices de leyes como nuevos tesoros;
  - el robo del siglo; reclamaciones y devoluciones entre países; exposiciones universales.
- **Más mano del destino**: semidiós, secta, tesoro enterrado, terremoto, cometa, golpe de los espías, boda real y traidor.
- **Guerras**: batallas navales, tratados de paz con nombre («Paz de…», «Tratado de…») y la lista de batallas en la ficha de cada guerra.
- **Experiencia de juego** (`js/ux.js`):
  - barra superior por grupos;
  - interruptor claro **Director / Libre** (tecla V);
  - al crear un mundo, eliges **Con director** o **Simulación libre**;
  - índice de secciones arriba de cada ficha larga;
  - bienvenida la primera vez y ayuda al día.

## Estructura del código

```
index.html        página y paneles
css/style.css     estilo pixel de la interfaz
js/core.js        RNG con semilla, ruido, utilidades
js/data.js        biomas, eras, rasgos, dogmas, costumbres, gobiernos
js/lang.js        generador de idiomas por cultura
js/world.js       generación del mundo, recursos y escenarios
js/paths.js       búsqueda de caminos A* por tierra y por mar
js/sim.js         simulación anual (ciudades, reinos, dinastías, religión, guerra…)
js/politics.js    comercio, teocracias, repúblicas mercantes, confederaciones
js/build.js       uso del suelo, caminos por tráfico, campos de batalla
js/landdraw.js    dibujo por casillas del mundo construido
js/lore.js        causas de guerra, leyendas, biografías y anales
js/saga.js        inventos, títulos legendarios, conjuras, profecías, épocas, mitos y panteones
js/ethos.js       tierra natal, carácter, estilos, costumbres e ideologías
js/living.js      geografía con nombre, prodigios y catástrofes, tesoros, héroes, amores y duelos
js/fracture.js    repartos, reunificaciones, secesiones, aislamiento, monasterios
js/polities.js    lenguas y dialectos, formas de Estado históricas, conquistadores, hegemonías, golpes
js/roleplay.js    modo rol: encarnar una dinastía y decidir en los momentos clave
js/history.js     registro de potencias y fronteras, edades del mundo, personajes notables
js/portrait.js    retratos pixel de los personajes
js/render.js      dibujo pixel art: terreno, ciudades por era, barcos, caravanas, capas
js/ui.js          fichas, crónica, avisos y navegación
js/hud.js         paneles Mundo, Historia y Atlas, buscador, seguimiento, leyenda del mapa
js/livingui.js    fichas de lugares y tesoros, ventana de decisiones, mapa del pasado
js/main.js        bucle, velocidad, ratón y teclado
js/govs.js        gobiernos curiosos y Estados títere
js/intrigue.js    espías, desestabilizadores y sectas
js/demigods.js    semidioses y más empujones del destino
js/museums.js     museos, obras maestras, robos y devoluciones
js/ux.js          barra superior, modo de juego, índice de fichas, bienvenida
```

## Ideas para las siguientes iteraciones

- Guardar / cargar partidas.
- Árbol genealógico gráfico.
- Más decisiones del modo rol (herejías, sucesiones disputadas, reformas) y un «modo dios».
- Animación del agua; dibujo por fragmentos para mapas aún mayores.
- Ajustes de ritmo desde el menú (`PX.TECH_K` controla la velocidad del progreso técnico).

## Fase 16 · Dioses que se marchan

- **Cinco clases de semidiós**, cada una con una misión que se ve en su ficha con una barra de progreso:
  - **de la guerra:** conquistar un número de ciudades;
  - **profeta:** llevar su fe a muchas ciudades, también al otro lado de las fronteras, con un libro sagrado; los reyes se convierten o lo persiguen, y si lo persiguen, se alza;
  - **señor del mar:** dominar puertos, también los del otro lado del mar;
  - **libertador:** romper el imperio que oprime a los suyos, sublevando sus provincias; al final rechaza la corona y deja una república;
  - **sabio:** empujar a su pueblo a una nueva era; a veces le ofrecen la corona.
- **Hazañas:** cada pocos años, un hecho legendario queda en la crónica y en su ficha.
- **La partida:** no mueren de viejos. Cuando cumplen su misión, o cuando se les acaba el tiempo, se marchan: cabalgan hacia el sol, suben a la montaña, se adentran en el mar, vuelven a su campo o se encierran en su torre. Pueden caer en la guerra como un mortal.
  - Dejan una **reliquia** (la espada, el manto, el timón, el arado o los escritos).
  - Su fe se parte en **sectas**: los que esperan su regreso y los «verdaderos discípulos».
  - Si su imperio era grande, **sus generales se lo reparten** (los diádocos) y suelen acabar en guerra entre ellos.
- **La promesa del regreso:**
  - las fes de un dios desaparecido esperan su vuelta (se ve en la ficha de la religión);
  - aparecen falsos mesías;
  - a veces llega uno nuevo a quien los fieles reconocen como el que se fue.
- **Guerra de los dioses:** dos semidioses vecinos acaban luchando entre ellos.
- **Mano del destino:** cinco opciones, una por clase de semidiós (8 puntos cada una).
- **En el mapa:** un halo dorado con rayos marca dónde está cada semidiós vivo.
- **Cámara del director:**
  - Tras un cambio de fronteras (capital tomada, reino caído, independencia, unión o ruptura de coronas, leyenda de un dios), la cámara se aleja despacio hasta enmarcar a los Estados implicados. Las ciudades que han cambiado de manos laten con el color de su nuevo dueño.
  - Si pasa un rato sin momentos, abre un **plano general** del mundo con todos los cambios desde la última vez («Desde el año X, N ciudades han cambiado de manos»).
  - Para que no maree, es un solo movimiento lento, sin rebotes, y se puede desactivar en el menú ▾ del director. Si mueves la cámara a mano, el director no te la quita durante un rato.


## Fase 17 · La memoria de los pueblos

- **Memoria de los pueblos** (`js/memory.js`):
  - cada cultura guarda recuerdos de sus glorias y agravios, con su intensidad y su paso del tiempo (se ven en la ficha);
  - los recuerdos felices se vuelven **fiestas**; los amargos alimentan la **revancha** y las **tierras irredentas**;
  - un imperio caído puede ser **restaurado**, y los herederos se **disputan la herencia**;
  - **renacimientos culturales** y **pueblos híbridos** que nacen de la mezcla de dos culturas.
- **Ambiciones y carácter** (`js/ambitions.js`):
  - los personajes persiguen ambiciones (imperio, restauración, venganza, escuela, patria…) que cumplen o frustran;
  - su carácter cambia con lo que viven; todo queda en su ficha y, si es notable, en la crónica.
- **Casas de comercio y poderes del Estado** (`js/merchants.js`):
  - casas y bancas prestan a los reyes, compran puertos, arman flotas y absorben a sus rivales; pueden fundar una **república mercante** o quebrar con estrépito (bancarrotas soberanas incluidas);
  - cada Estado tiene **estamentos** (quién pesa en él) y una **legitimidad por fuentes**, visibles en su ficha;
  - de su combinación salen **golpes, revoluciones y reformas con causa** explícita.
- **Lo que se cuenta frente a lo que pasó** (`js/legends.js`):
  - mitos, versiones oficiales y **falsificaciones** (con eruditos que las descubren) y **fantasmas** que revelan la verdad;
  - **sellos de rareza** en la crónica y un **Libro de prodigios** (pestaña «Prodigios» del Atlas).
- **Integración:** los cuatro módulos se cargan tras `js/demigods.js` en `index.html`; `js/events.js` pondera sus grandes hechos y `js/ux.js` los explica en la ayuda.

## Fase 18 · El mundo en movimiento

- **Economía avanzada** (`js/coin.js`):
  - monedas propias con su metal y su ley, envilecimientos, hiperinflaciones, papel moneda y reformas;
  - sistemas económicos (subsistencia, esclavista, feudal, mercantilista, capitalista, planificado, mixto) que cambian con la era y el gobierno;
  - préstamos entre Estados, bancarrotas soberanas, aranceles, sanciones, uniones monetarias, una moneda internacional y burbujas;
  - la sección **HACIENDA** de la ficha del Estado.
- **Pueblos en movimiento** (`js/peoples.js`):
  - cada ciudad tiene una **mezcla de pueblos y fes** que se asimila poco a poco (sección **POBLACIÓN**);
  - refugiados de guerra, expulsiones por la fe, diásporas mercantiles y huidas del hambre;
  - **gobiernos en el exilio** que a veces vuelven y **movimientos nacionales** de pueblos sin Estado;
  - **nómadas** que cruzan el mapa durante generaciones (se ven sobre el mapa) y **etnogénesis** donde dos pueblos conviven;
  - secciones **DIÁSPORA** (cultura) y **MINORÍAS** (Estado).
- **Doctrinas** (`js/doctrine.js`):
  - cada fe tiene una **doctrina de doce ejes** derivada de sus dogmas; cada cisma cambia uno a tres ejes y explica la disputa;
  - efectos suaves en la conversión, el comercio, el saber, los estamentos y la opinión entre vecinos;
  - fe oficial, fe del pueblo y fe del soberano, con conversiones de reinos;
  - santos, reyes divinizados, reliquias que viajan, Reforma y Contrarreforma, peregrinaciones y jubileos, iconoclasia, concilios de unión, sincretismos, Estados laicos, fes que renacen y el milagro que parte una Iglesia.
- **Esferas de influencia** (`js/spheres.js`):
  - las potencias influyen por las armas, el dinero, la fe, la cultura y las ideas; los Estados cambian de órbita;
  - intervenciones en guerras ajenas, guerras por delegación, crisis diplomáticas, carreras de armamento y tecnológicas;
  - **congresos** tras las grandes guerras que crean Estados tapón, restauran reinos y fundan un **orden** con reglas;
  - **repartos** de Estados débiles; ligas defensivas, uniones aduaneras, tribunales de arbitraje, comunidades de lengua y los No Alineados;
  - secciones **INFLUENCIA** y **ORGANIZACIONES**, y el bloque **ORDEN MUNDIAL** en la pestaña Mundo.
- **Saber y mundo conocido** (`js/knowledge.js`):
  - doce ramas del saber con etapas (conocida, adoptada, industrializada, madura);
  - saltos de los rezagados, saberes olvidados y redescubiertos;
  - cada Estado conoce sólo parte del mundo: primeros contactos, expediciones, descubrimiento de continentes y mapas antiguos con islas que no existen;
  - secciones **SABER** y **MUNDO CONOCIDO**.
- **Leyes y cultura** (`js/laws.js`):
  - un orden legal por Estado (poder, derechos, voto, religión, ciudadanía, propiedad, esclavitud) que evoluciona;
  - cartas, edictos de tolerancia, constituciones con nombre propio, suspensiones y restauraciones;
  - **movimientos culturales** bautizados por el mundo que se extienden y provocan su reacción, obras convertidas en **símbolos nacionales** y artes nuevas;
  - secciones **LEYES**, **CULTURA** y **CUNA DE** (ciudad).
- **Integración:** los seis módulos se cargan tras `js/legends.js` (con su CSS en `css/peoples.css`, `css/doctrine.css` y `css/knowledge.css`); `js/events.js` pondera sus hechos, `js/ui.js` conoce las nuevas causas de guerra y `js/ux.js` los explica en la ayuda.
