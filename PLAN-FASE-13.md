# Fase 13 · De crónica a historia

Revisión crítica de tu partida (año 5000, mapa mediano 180×128). La leí en solo lectura, sin tocarla.

## 1. Lo que dicen los datos

| Medida | Valor | Lectura |
|---|---|---|
| Estados que existieron | 457 (15 vivos al final) | mucho recambio |
| Vida mediana de un Estado | **23 años**; el 25% dura **menos de 7**; 287 de 442 duran menos de 50 | el mapa parpadea; nadie puede encariñarse con un reino |
| Hechos en la crónica | 18.702 (186 hitos, 1.973 importantes) | el volumen es ruido |
| Elecciones registradas | ~3.300 (la forma de frase más repetida: 1.313 veces) | burocracia, no historia |
| Bodas y alianzas matrimoniales | ~2.160 | ídem |
| Conversiones de ciudades | ~1.870 | ídem |
| Asedios fracasados | 664 | ídem |
| Guerras | 632; duración mediana **4 años** | las guerras son trámites, no acontecimientos |
| Religiones fundadas | 366 (14 vivas) | las fes nacen y mueren como hongos |
| Personajes | 50.438 | nadie los ve; los «personajes de hoy» son una novelista con un libro y un magnate de 37 años |
| Era moderna | llega en el **3915** | y luego… |
| Población 4250 → 5000 | 2,13 M → 2,14 M | **750 años congelados**: el mundo se acaba antes que la partida |
| Gobiernos al final | 15 Estados, **todos** en era 8; 7 federaciones, 5 repúblicas, 3 monarquías constitucionales; ideología: liberalismo o tecnocracia | fin de la historia: todos iguales |
| Lenguas vivas | 18 | razonable |

Errores que vi en los hitos:
- «Muere Beeho el Longevo, el gran conquistador: en 55 años llevó el Imperio de **20 a 20 ciudades**» (el contador inicial se fija tarde).
- «**Sexto** Concilio» dos veces en la misma fe: la numeración se tranca en el sexto, y además hay demasiados concilios.
- «los fieles **de el** Camino de…».
- Hitos de rutina: «X declara la guerra a Y (3 reinos implicados)», «obliga a convertirse», «Sexto Concilio… sobre el calendario de las fiestas». Un hito debería cambiar el mundo.
- Las épocas: 7 de 13 se llaman «La Rivalidad de A y B».

## 2. Cómo se siente, siendo honesto

**Lo que esperaba y no estamos cumpliendo:**

1. **Que se cuente una historia.** Producimos *hechos*, no *historias*. Una historia tiene protagonistas que duran, causas que llevan a consecuencias y un final. Hoy, el que vuelve tras 2.000 años no puede responder «¿qué pasó?» sin leer 18.000 líneas. No hay arcos, no hay un resumen escrito de cada siglo, no hay «la caída de Roma».
2. **Que el mundo tenga una forma.** Con Estados de 23 años de vida mediana, el mapa político es estática de televisión. Los grandes Estados (Opobr, Khakhaipund) sí duran 5.000 años, pero quedan enterrados bajo cientos de efímeros.
3. **Que la historia no se acabe.** La era moderna llega en el 3915 y después no pasa nada en 1.000 años. No hay guerras mundiales, ni bloques, ni descolonización, ni crisis, ni colapso. Y nunca hay **retroceso**: ninguna civilización cae a una edad oscura y pierde saber. La historia real no es una escalera.
4. **Diversidad.** Al final todos son federaciones liberales. Las culturas convergen. Falta una fuerza que mantenga a los pueblos distintos.
5. **Un mapa legible y bello.** En la vista Política se ve un mosaico saturado: bordes gruesos de casilla, líneas de ducado, colores vecinos parecidos (rosa con magenta), todas las ciudades con el mismo icono de rascacielos, sin jerarquía, y una leyenda que no coincide con lo que dice el tooltip. Es pixel art, pero no es *composición*.
6. **Personas que importen.** Hay 50.000 personajes y no conocemos a ninguno. La fama solo existe para las figuras nuevas. Los reyes, conquistadores y profetas no compiten por ser «los personajes del siglo».
7. **Economía que se sienta.** No hay hambrunas visibles, ni bienes, ni crisis, ni prosperidad que cambie el paisaje. En Song of Syx todo gira en torno a qué produces y qué falta; aquí el oro es un número oculto.
8. **Que no se pierda nada.** No se puede **guardar ni cargar** una partida. Simulas 5.000 años y al cerrar la pestaña se pierden.

**Lo que sí funciona** y hay que proteger: la variedad de gobiernos en las eras medias, la capa de títulos, las lenguas, los nombres de lugares, los hitos con su porqué, la gente en el mapa y la ficha de ciudad.

## 3. Plan de la fase 13 (por orden de impacto)

### A. Guardar y cargar (base de todo lo demás)
- Guardar la partida completa (comprimida) en el navegador y en archivo; cargar desde el menú.
- Autoguardado cada 250 años.
- **Hecho cuando:** una partida de 5000 años se guarda y se carga idéntica.

### B. Historia con forma: menos ruido, más arcos
- **Silenciar la burocracia:** las elecciones, bodas, conversiones, asedios fracasados y muertes de mandatarios menores no van a la crónica, sino a la ficha de cada uno. Objetivo: menos de 6.000 hechos en 5.000 años.
- **Arcos:** agrupar los hechos en historias con principio y final («El ascenso de Khakhaipund», «El Cisma de Saembau», «La Guerra de los Cien Años»), cada una con su línea de tiempo, protagonistas y desenlace.
- **Crónica del siglo:** un párrafo escrito por siglo que resume lo que cambió, quién subió, quién cayó y qué se inventó; más un «resumen desde la última vez que miraste».
- **Hitos de verdad:** solo lo que cambia el mapa, la fe o la era. Las declaraciones de guerra y las persecuciones pasan a Importante.
- **Épocas con nombres variados,** sin abusar de «La Rivalidad de…».

### C. Estados que duran y caen con sentido
- Menos Estados efímeros: las rebeliones pequeñas fracasan más a menudo o se reabsorben en silencio; un Estado de menos de 10 años no ensucia la crónica.
- **Ciclo de vida de una civilización:** auge, apogeo, decadencia (corrupción, sobreextensión, élites que se enquistan) y caída. La decadencia se ve en la ficha y en el mapa.
- **Colapsos y edades oscuras:** a veces una región entera pierde saber y retrocede de era (invasiones, plagas, cambio climático); las ciudades se encogen y quedan ruinas; luego, un renacimiento.
- **Hecho cuando:** vida mediana de los Estados de más de 80 años, y al menos un colapso regional por partida.

### D. La historia no se acaba
- La era moderna se alcanza más tarde (hacia el 4300–4500), con ritmo ajustado.
- **Dinámicas modernas:** bloques ideológicos y guerra fría, guerras mundiales con alianzas, descolonización de los imperios de ultramar, organismos internacionales, crisis económicas, ecológicas y climáticas.
- **Divergencia:** cultura, religión e ideología empujan a los pueblos a ser distintos. Ninguna forma de gobierno puede superar el 40% de los Estados.

### E. Personajes que se recuerdan
- **Fama para todos:** reyes, conquistadores, profetas, rebeldes y figuras compiten en un solo ranking de «los nombres del siglo».
- **Protagonistas:** el panel Ahora muestra los 3–5 personajes que mueven el mundo hoy, con su retrato grande y una línea de lo que están haciendo.
- **Biografías con arco:** cómo empezó, qué quiso, qué consiguió, cómo acabó.
- Retratos más grandes y detallados; la ficha de persona con una línea de vida visual.

### F. Mapa legible y bello
- **Colores:** coloreado de grafo, para que dos vecinos nunca tengan colores parecidos, con una paleta cuidada y estable en el tiempo.
- **Bordes:** el borde nacional grueso y limpio; los bordes internos solo de cerca.
- **Jerarquía de ciudades:**
  - de lejos solo capitales y metrópolis;
  - sprites distintos por tamaño y cultura;
  - en la era moderna, rascacielos solo en las grandes.
- **Marcas de sucesos** en el mapa (batallas, plagas, revueltas, hambrunas, fundaciones), que se desvanecen con el tiempo; así se ve *dónde* pasan las cosas.
- **Leyenda coherente** con el tooltip.
- **Hecho cuando:** a 5000 años, una captura del mapa político se entiende sin el panel.

### G. Economía que se siente (camino a Song of Syx)
- Bienes por región (grano, madera, metal, lujo, industria) con producción, comercio y escasez.
- **Hambrunas** visibles en el mapa, que despueblan regiones; **auges** que hacen crecer ciudades; **crisis** y quiebras.
- El paisaje cambia por la economía: deforestación, minas, canales.
- La ficha de ciudad dice qué produce, qué le falta y a quién vende.

### H. Arreglos inmediatos
- «De 20 a 20 ciudades», la numeración de los concilios, «de el», menos revueltas campesinas (128 en tu partida) y menos concilios.

## 4. Orden que propongo
1. **A + H + B** (guardar, arreglos y crónica con forma): mejora todo lo que ya existe.
2. **C + D** (ciclo de vida, colapsos, era moderna viva).
3. **F + E** (mapa y personajes).
4. **G** (economía): la más grande; merece su propia fase.

## 5. Estado

**Bloque 1 hecho** (A + H + B). Probado hasta el año 5000 en continente 4242 y archipiélago 5150, sin errores.
- **A, guardar y cargar:** listo. Ranuras en el navegador, archivo `.pxe` y autoguardado al pausar. Una partida de 5000 años pesa unos 4 MB. Al cargarla y simular 20–50 años más, la historia sale idéntica a la original.
- **H, arreglos:** listos.
  - El conquistador que no conquistó tiene su propia frase.
  - Los concilios van numerados hasta el noveno y son menos (8 por partida).
  - Se corrigió «de el».
  - Revueltas de clase: de 128 a 79.
- **B, crónica con forma:** lista.
  - **Menos ruido:** las elecciones, bodas, conversiones de ciudades y asedios fracasados pasan a «menores». Siguen en las fichas, pero no en la crónica: de 7.900 a 4.900 hechos visibles.
  - **Hitos:** de 186 a unos 100. Ya no cuentan como hito las declaraciones de guerra, las persecuciones, los concilios, los profetas menores ni las capitales de principados.
  - **Épocas:** las rivalidades tienen nombres variados.
  - **Crónica del siglo:** cada siglo tiene título y párrafo. Se ve en Historia → Épocas y, el último, en Ahora.
  - **Grandes historias:** imperios, guerras, fes y nombres.

Pendiente del bloque B: el «resumen desde la última vez que miraste» quedó cubierto por «El último siglo»; los arcos son derivados, sin línea de tiempo propia.

**Bloque 2 hecho** (C + D). Probado hasta el año 5000 en continente 4242 y archipiélago 5150, sin errores.

| Medida | Antes | Ahora (continente · archipiélago) |
|---|---|---|
| Vida mediana de un Estado | 11–23 años | 56 · 61 años (objetivo 80: no alcanzado) |
| Llegada de la era moderna | 3691–3915 | 4170 · no llega (industrial en 4317) |
| Colapsos y edades oscuras | 0 | 5 colapsos, 4 edades oscuras de unos 150 años · 4 y 3 |
| Guerras mundiales, guerras frías, depresiones | 0 | 3, 6 y 4 · 0, 1 y 3 |
| Gobiernos al final | todo federaciones liberales | ninguno pasa del 40% |

- **C:** el ciclo de vida (`js/decline.js`) va de auge a apogeo, decadencia y crisis, según el desgaste: corrupción, tamaño, pueblos ajenos, malos reyes y guerras.
  - Una dinastía o un régimen nuevo lo renuevan.
  - Con desgaste ≥72% puede venir el derrumbe: el Estado se parte en 3–7 y su región retrocede una era, en unos siglos oscuros con menos población y menos ciencia, hasta un renacimiento.
  - Hay menos secesiones, guerras civiles, teocracias, revueltas e infantazgos.
  - Los Estados nuevos tienen fervor (+30% militar) y sus vecinos los respetan 25 años.
  - Las rebeliones que fracasan antes de 20 años pasan a «menores».
- **D:** el ritmo del saber se frena desde la era clásica (`PX.ERA_PACE`). La era moderna (`js/modern.js`) trae:
  - guerra fría con bloques y guerras subsidiarias;
  - Grandes Guerras con bajas masivas y una organización internacional que media;
  - descolonización y la Gran Depresión;
  - cambio del clima, que despuebla las costas hasta unos acuerdos mundiales;
  - un tope del 40% para cualquier gobierno, y más cansancio de las ideologías dominantes.
- **Interfaz:** «Ciclo de vida» en la ficha de Estado, «El mundo hoy» en Ahora, y la crónica del siglo cuenta los derrumbes, las guerras mundiales y los bloques.
- **Pendiente:**
  - el archipiélago avanza más lento y no llega a la era moderna en 5000 años;
  - la vida mediana sigue por debajo de 80 años;
  - la decadencia aún no se ve en el mapa (bloque F).

**Bloque 3 hecho** (F + E). Probado hasta el año 5000 en continente 4242 y archipiélago 5150, sin errores.
- **F, mapa** (`js/mapview.js` y `js/render.js`):
  - **Colores:** cada 5 años, si dos reinos vecinos (o separados por un estrecho) tienen colores parecidos, el más pequeño cambia al color más cercano al suyo que no se confunda. A 5000 años no queda ningún par de vecinos parecido: 56 fronteras en el continente y 19 en el archipiélago.
  - **Bordes:** el borde nacional tiene dos líneas. Las fronteras de vasallos y provincias van en otra capa, que solo aparece de cerca; los ducados siguen visibles en la vista Títulos.
  - **Ciudades:**
    - de lejos desaparecen las aldeas;
    - en la era moderna, los rascacielos solo en ciudades grandes;
    - el nombre de las metrópolis y capitales grandes se ve desde más lejos, sin tapar el de los reinos.
  - **Decadencia visible:** rayas en los reinos en decadencia y más rayas en crisis. Los siglos oscuros son una sombra con su nombre.
  - **Marcas de sucesos:** revueltas, plagas, catástrofes, derrumbes, ciudades fundadas y fes nuevas. Se desvanecen en 90 años y el tooltip dice qué pasó.
  - **Leyenda y tooltip:** el cuadrito de color del vasallo es el de su señor, como en el mapa. La leyenda explica las rayas, la sombra y las marcas.
- **E, personajes** (`js/renown.js`):
  - **Fama para todos:** reinado (y el tamaño del Estado), conquistas, leyendas, epítetos, obras, fes fundadas (según cuánto crecieron), Estados fundados y hazañas. Hay un solo gobernante por Estado en cada lista, para que haya variedad.
  - **Protagonistas** en Ahora: los 4 personajes vivos más famosos, con retrato mediano, por qué se les conoce y qué están haciendo; por ejemplo «Hace la guerra a… en la…», «Gobierna… en plena decadencia» o «Predica…». Sustituye a «Personajes del momento».
  - **Nombres del siglo** en cada crónica del siglo.
  - **Ficha de persona:** una línea de vida con el reinado y marcas de hazañas, leyendas y obras (pasando el ratón, qué fue), más su fama. Si no había biografía, se escribe una con principio, nudo y final.
- **Arreglos:**
  - el relato de la guerra se veía roto: tenía el formato viejo y los nombres quedaban en columnas estrechas;
  - ahora agrupa a los aliados («A, B y C acuden en defensa de…»);
  - se corrigió «1 ciudades tomadas».
- **Pendiente:**
  - muchos reinos tienen enclaves (ciudades de otro reino dentro del suyo), que de lejos ensucian el mapa; es cosa de la simulación, no del dibujo;
  - los retratos siguen siendo de 20×24.

**Bloque 4 hecho** (G, economía), más caminos, sprites y vasallos. Probado hasta el año 5000 en continente 4242 y archipiélago 5150, sin errores. Guardar y cargar conserva la economía (4,1 MB).
- **Bienes** (`js/economy.js`), cada cinco años por ciudad:
  - **grano:** capacidad del campo por la cosecha;
  - **madera:** bosques sin talar;
  - **metal:** colinas, montañas y minas;
  - **lujo:** oro, gemas, especias…;
  - **manufacturas:** desde la era industrial, con metal y madera como insumos.
  - La necesidad crece con la población, más despacio que ella. En la era moderna la madera pesa menos.
- **Comercio:** el excedente viaja dentro del Estado, con pérdidas que bajan con la era. Lo que falta se compra a los socios con los que hay rutas. Las manufacturas que sobran dan ingresos.
- **Cosechas:** un clima por regiones que cambia cada lustro, con sequías locales; el cambio climático las empeora.
- **Hambrunas con causa:** sequía, guerra que corta los caminos, falta de socios o ciudades que crecieron demasiado. Matan, traen malestar y dejan marca en el mapa. La hambruna aleatoria antigua ahora es rara.
- **Auges:** ciudades prósperas que crecen más de un 25% en 25 años, por sus fábricas, el lujo, las minas o sus rutas.
- **Bancarrotas:** las guerras largas se comen el tesoro. Al quebrar, el Estado pierde estabilidad, gana desgaste y su ejército rinde un 25% menos durante 15 años.
- **Paisaje:** donde falta madera se talan los bosques (con un aviso cuando desaparecen) y donde falta metal se abren canteras.
- **La prosperidad cambia la capacidad de la ciudad** (entre 86% y 114%).
- **Interfaz:**
  - «Economía» en la ficha de ciudad: prosperidad, cosecha, cada bien y a quién compra o vende;
  - «Economía» en la ficha de Estado: tesoro, exportaciones, importaciones y lo que le falta;
  - «Economía del mundo» en Ahora;
  - la vista Comercio pinta la prosperidad, de miseria a riqueza;
  - la crónica del siglo cuenta las grandes hambrunas, las quiebras y los auges.

| Medida a 5000 años | Continente | Archipiélago |
|---|---|---|
| Hambrunas | 80 | 99 |
| Auges | 27 | 20 |
| Bancarrotas | 11 | 11 |
| Abastecimiento medio (grano · madera · metal · lujo · manufacturas) | 100 · 30 · 72 · 70 · 90% | 100 · 34 · 61 · 74 · 88% |

- **Caminos** (`js/landdraw.js`):
  - cada casilla tiene un centro algo desplazado, así que el camino serpentea;
  - dentro de las bandas de dos casillas ya no se dibujan peldaños;
  - ancho y textura por clase: senda punteada, camino de tierra, calzada, carretera de asfalto en la era moderna, ferrocarril con traviesas y raíles, y autopista con arcén y línea amarilla;
  - los puentes, con barandillas, solo donde el camino cruza el río;
  - las autopistas piden más tráfico;
  - de cerca, el color del reino se atenúa más para que se vea el paisaje.
- **Sprites:**
  - las torres modernas tienen cristal de cuatro colores y remates (antena, escalonado, baliza);
  - hay bloques de pisos y parques, y casas adosadas de ladrillo en la era industrial.
- **Vasallos:** su color sale de la paleta de su señor (el mismo tono, más claro, más oscuro o algo desplazado). También cambia su bandera, y el tooltip lo muestra igual.
- **Pendiente:**
  - los enclaves siguen ensuciando el mapa de lejos;
  - la madera escasea en casi todas partes en las eras tardías (30%);
  - las bancarrotas se concentran entre los años 1000 y 2000;
  - los retratos siguen siendo pequeños.

**Arreglo:** la partida se detenía al abrir la ficha de ciertos Estados.
- Dos sucesos (la reforma del código de leyes y la carta de los señores) guardaban el código como `true` en vez de como un objeto con sus leyes, y la ficha fallaba al leerlas.
- Ahora se guardan bien, la ficha tolera los guardados antiguos, y un fallo de la interfaz ya no detiene la simulación: se avisa en la barra de estado y la partida sigue.

**Enclaves y ríos** (`js/enclaves.js`). Probado hasta el año 5000 en continente 4242 y archipiélago 5150, sin errores; todas las fichas de Estado se abren.
- **Detección:** cada 10 años se buscan las manchas sueltas de cada reino. Una es enclave si al menos el 60% de su borde es con un solo vecino y no es el corazón del reino. Un Estado diminuto (1–2 ciudades) rodeado por otro 4 veces mayor también lo es.
- **Qué pasa con él:**
  - un trozo suelto se compra (precio según población), se toma por las armas («la Guerra de…», con la causa escrita: sus aduanas cortaban los caminos y las ciudades vecinas no podían crecer) o lo cede su dueño;
  - un Estado encerrado se une sin violencia si comparte lengua o fe, o se le conquista.
- **Excepción:** la ciudad santa de una fe viva sigue independiente, con su propio aviso, como el Vaticano.
- **Resultado** en el continente a 5000 años: de 189 manchas de territorio para unos 13 reinos a **28**. De lejos, el mapa vuelve a tener bloques.
- **Ríos:**
  - dos ciudades se conectan si sus caminos río abajo se encuentran, a menos de 55 casillas;
  - el valor de la ruta es ×1,5 hasta la Edad Media, ×1,1 en el Renacimiento, ×0,6 con el ferrocarril y ×0,35 en la era moderna;
  - las rutas cuentan para el comercio y la prosperidad, y se dibujan con barcazas;
  - hay unas 50 activas en el continente.

**Retratos y personajes.**
- **Retrato grande nuevo** (`draw2` en `portrait.js`): 40×50 en vez de 20×24. El pequeño de 20×24 se mantiene en las listas porque a ese tamaño se lee mejor.
- **Era del retrato:** la del mundo a mitad de la vida del personaje, menos lo que su pueblo iba rezagado.
- **Contenido:**
  - ropa por época, cultura y cargo;
  - 7 peinados y 5 tipos de barba;
  - arrugas, cicatrices de los guerreros y cejas y boca según el carácter;
  - tocados: corona según el rango, con arco a partir del imperio; plumas en las tribus; gorro de piel en la estepa; sombrero oriental; mitra; yelmo con penacho o gorra de plato; laurel; corno del dux; birrete; chistera.
- **Ningún gobernante electo lleva corona.** Las juntas y órdenes militares visten de uniforme.
- **Tamaños:** md 40×50, big 80×100, y el nuevo xl 120×150 en la cabecera de la ficha. Cada retrato tarda unos 4 ms y queda en caché.
- **Ficha:** la galería «Familia y sucesión» sustituye la lista de hijos cuando hay 8 o menos.
- **Prueba:** continente 4242 hasta el año 5000, sin errores al abrir todas las fichas de Estado y 40 de personajes.

