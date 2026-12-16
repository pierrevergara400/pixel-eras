# 01 · Arquitectura y reloj

**Base revisada:** `ee50409`. Aplicación web estática con JavaScript clásico, HTML y CSS. Sin manifiesto de dependencias, proceso de compilación, servidor de juego, red de agentes ni modelos de lenguaje identificados. `serve.py` sirve archivos localmente. GitHub Actions publica el sitio. Google Fonts es una dependencia visual externa. [Punto de entrada](../index.html#L7) · [Servidor](../serve.py) · [Publicación](../.github/workflows/pages.yml)

```mermaid
flowchart LR
  I["index.html · orden de scripts"] --> PX["Espacio global PX · clases y prototipos"]
  I --> MAIN["main.js · GAME y requestAnimationFrame"]
  PX --> GEN["world.js · terreno, clima, recursos y puntos de partida"]
  MAIN --> GEN
  GEN --> SIM["Sim · estado mutable e historial"]
  PX --> EXT["Extensiones · wrappers de sagaStep, guerra, religión y otros"]
  EXT <--> SIM
  SIM --> PATH["Pather · ruta terrestre y naval"]
  SIM --> UI["Canvas 2D, capas, Atlas y ficha"]
  UI --> MAIN
  MAIN --> CTRL["Director, rol y Mano del destino"]
  CTRL --> SIM
  MAIN --> SAVE["save.js · grafo JSON + gzip"]
  SAVE <--> STORAGE["IndexedDB / archivo .pxe"]
  SAVE --> SIM
```

1. [main.start](../js/main.js#L37) llama primero a `PX.generateWorld` y entrega el resultado a `new PX.Sim`. [setup](../js/sim.js#L240) fija año 1, crea un núcleo por punto de inicio (cultura, fe popular, Estado, ciudad, familia gobernante), calcula territorio, propietarios, cuadrícula espacial, vecinos y estadísticas. El mundo inicial de fondo arranca pausado. Los módulos cargados después de `main.js` aún no interceptaron ese constructor de fondo. El mundo creado desde el modal sí usa la cadena instalada completa. [Orden de scripts](../index.html#L176) · [Arranque](../js/main.js#L424)
2. `Sim` contiene arreglos históricos con IDs posicionales, mapas de relaciones, conjuntos de nombres, vectores tipados para propiedad y proximidad, RNG, caché espacial, rutas, guerras, personas y crónica. La vida y la vigencia se representan mediante campos de estado. El registro de una entidad puede perdurar tras su muerte o destrucción. Actualmente hay lectura y escritura de los mismos objetos desde distintos módulos. [Constructor](../js/sim.js#L21) · [Nuevos personajes](../js/sim.js#L172)
3. [core.js](../js/core.js#L13) aporta hash de 32 bits y PRNG con estado, con `chance(p) = next() < p`, rangos, muestreo ponderado y permutación. El mundo y la simulación usan flujos distintos derivados de la misma semilla. `Math.random` solo se encontró para sugerir una semilla en el formulario. La secuencia del PRNG de simulación depende del orden de llamadas. La semilla permite repetir el mismo código y las mismas intervenciones. La fecha o secuencia de un cambio de código no forma parte del contrato. [Generación](../js/world.js#L55) · [Semilla](../js/main.js#L25)
4. [frameBody](../js/main.js#L338) acumula fracciones de año según velocidad, inicia fases con un año disponible y conserva el progreso entre cuadros con presupuestos de 0–22 ms. Los generadores de rutas y construcción ceden entre lotes. Una llamada ordinaria larga puede superar el presupuesto. El render usa interpolación y el calendario muestra 52 semanas y 12 meses. Las noticias a baja velocidad pueden revelarse por mes. Las mutaciones de fondo son anuales. Pausar o guardar fuerza el cierre de la fase pendiente. Las decisiones de rol impiden comenzar el siguiente año. [finishYear](../js/main.js#L48) · [UI de calendario](../js/ui8.js) · [Modo rol](../js/roleplay.js#L212)
5. [Renderer](../js/render.js) compone terreno y capas Canvas, con geografía nombrada, edificios, flotas, movimiento de tropas y caravanas. [HUD](../js/hud.js) y [UI8](../js/ui8.js) agregan navegación, búsqueda, fichas y crónica. [Mapview](../js/mapview.js#L136) captura cambios políticos y mapas históricos. [Director](../js/director.js#L205) consume acontecimientos y ajusta cámara/pausa. [Cronista](../js/chronicler.js#L354) ejecuta trabajo de interfaz con temporizador. [Destino](../js/destiny.js) aplica cambios opcionales al mundo. [Linaje](../js/lineage.js) visualiza el grafo familiar.
6. [save.js](../js/save.js#L25) codifica el grafo de objetos con referencias, Map, Set, arrays tipados y `Rand`. Usa gzip, ranuras IndexedDB y archivos `.pxe`. Al leer repone prototipo, Pather, caché de caminos, cuadrícula y avisos. La escritura marca versión 1. El lector solo comprueba que exista `sim` y no valida el número de versión. [Guardar/cargar](../js/save.js#L111) · [Autoguardado aproximado cada 100 años](../js/main.js#L318). La compatibilidad con partidas antiguas y la integración de IndexedDB quedan sin prueba.
7. No hay grafo de imports ES ni de paquetes. Hay acoplamiento bidireccional por comportamiento entre comercio, política, religión y guerra, y dependencias implícitas por orden. Ejemplo, la capa de economía depende de datos y muta `updateCities`; la de pueblos llama la anterior `updateCulture`, examina textos emitidos y revierte ciertos cambios. `startWar`, `endWar`, `kill`, `log` y `sagaStep` son puntos de alta densidad. [Índice de redefiniciones](06-cobertura.md) · [Reversión](../js/peoples.js#L96)
8. El cuadro principal atrapa excepciones y reprograma animación. El cursor de fase se incrementa al invocar una fase y no hay rollback. Algunos sistemas atrapan, registran y continúan localmente. Esto permite seguir observando, pero un año puede quedar parcialmente aplicado. El repositorio no trae suite automatizada ni workflow de pruebas identificados. La auditoría añade scripts aislados de observación. [Cuadro](../js/main.js#L331) · [Ejemplo de aislamiento parcial](../js/doctrine.js#L536)

## Flujo completo de un año

```mermaid
flowchart TD
  A["Tiempo acumulado ≥ un año y sin decisión pendiente"] --> B["Incrementar año · territorio"]
  B --> C["Reconstruir Estados · demografía y colonización · cuadrícula"]
  C --> D["Actualizar Estados"]
  D --> E["Personajes · religión · cultura"]
  E --> F["Vecinos cada 5 años · diplomacia"]
  F --> G["Guerras · ejércitos · viajes"]
  G --> H["Recalcular comercio en años ≡ 2 mod 5"]
  H --> I["Aplicar comercio · construir paisaje"]
  I --> J["Saga y extensiones"]
  J --> K["Teocracias · sucesos aleatorios · estadísticas decenales"]
  K --> L["Caducar efectos · aumentar versión · consumir un año del cuadro"]
```

| Fase | Qué lee o cambia y unidad dominante |
|---|---|
| 1 | Incrementa `year`. Recalcula control desde cada ciudad hacia casillas con coste territorial cuando toca, acumulando comida y recursos. |
| 2 | Reconstruye agrupaciones de ciudades/facciones, calcula alimento y crecimiento, nivel, contagio, abandono y expediciones. Regenera índice de ciudades vivas. |
| 3 | Por Estado calcula población, ejército, recursos, tech, ingresos, estabilidad y cambios de gobierno, junto con vasallaje. |
| 4 | Por personaje vivo aplica mortalidad y dinámica familiar, sucesiones y elecciones. Conversión y cambios culturales recorren ciudades y religiones. |
| 5–6 | Vecindad territorial cada múltiplo de cinco; opiniones y estado bilateral, decisiones periódicas de guerra y alianza. |
| 7–8 | Resuelve guerras y agotamiento, inicia o actualiza ejércitos, batallas, asedios y viajes coloniales según sus marcas temporales. |
| 9–11 | Reconstruye rutas cuando `año % 5 === 2`; ingresos, importación, difusión y red comercial anual. Generador del paisaje y tráfico. |
| 12 | Saga base y cadena de extensiones. Cada una decide elegibilidad y módulo temporal. |
| 13 | Teocracias, sucesos anuales, estadísticas si múltiplo de diez, poda de efectos después de dos años, aumento de versión. |

[Orden autoritativo](../js/sim.js#L274) · [Cierre síncrono](../js/sim.js#L268) · [Cierre por cuadros](../js/main.js#L358)

**Saga efectiva.** La cadena comienza con [inventos, leyendas y conjuras](../js/saga.js#L535). Sus envoltorios proceden, en orden de carga, de `ethos → living → fracture → polities → roleplay → history → titles → cycles → figures → society → annals → decline → modern → mapview → economy → enclaves → crowns → cartography → court → govs → intrigue → museums → chronicler → destiny → demigods → emperor → memory → ambitions → merchants → legends → coin → peoples → doctrine → spheres → knowledge → laws`. Consultar el cuerpo de cada envoltorio cuando importe el orden de efectos respecto a la llamada anterior. Los eventos azarosamente programados al final de `stepPhases` pueden quedar para el siguiente escaneo de crónica. [Índice de cadena](06-cobertura.md)

| Cadencia | Ejemplos |
|---|---|
| Día, semana, mes | Calendario y dosificación visual de noticias. Sin una fase demográfica o económica en esa escala. |
| Año | Ciudades y personas vivas, Estado, pares elegibles y conflicto, ejército, mundo mítico, ambiciones y agregados según elegibilidad. |
| 3–10 años | Peregrinaciones y otros pulsos según módulo; rutas en residuos de cinco; economía de bienes a lustros; estadísticas a décadas; moneda, congresos potenciales y conocimiento con su propia cadencia. |
| Siglos | Resumen del cronista y anales, memoria sujeta a vida de recuerdo, cambios de largo plazo por umbral de edad o de tiempo transcurrido. |
| Provincia/territorio | Casillas para control, bioma y costes. Condados/ducados y provincias agrupadas en procesos de títulos, secesión o administración. Las ciudades son la unidad demográfica local. |

El [índice de cadencias](cadencias.tsv) reúne expresiones modulares y líneas. Los intervalos relativos como mandatos, plazos, cooldowns y tiempos de viaje requieren leer su método.
