# Motor y equivalencia

## Rutas

El A* de `paths.js` conserva heurística, orden de empates, coste y presupuesto. Guarda las regiones de 8 × 8 consultadas al evaluar costes: incluye vecinos que perdieron la comparación, resultados inviables y accesos probados durante el alisado. El evento de cambio de clase de coste invalida sólo búsquedas que leyeron alguna región afectada. La región es una sobreaproximación y puede invalidar de más. Las calzadas que cambian de servicio conservan la invalidación global segura. Los puertos siguen usando los extremos y controles existentes, sin modificación de la topología base.

En una búsqueda determinista, si ningún valor leído cambia, la evaluación recorre las mismas decisiones en el mismo orden, inclusive las alternativas descartadas. Si se cambia una regla o un relieve base sin lista de zonas afectadas se requiere invalidación completa. Caduca la metadata de dependencias al evacuar resultados. El valor de la caché sigue siendo una pista o una ausencia comprobada, con claves separadas por modo, origen, destino y presupuesto. El perfil informa consultas, búsquedas, hits, fallos por diferencia de consultas e hits, invalidaciones, entradas eliminadas, exploraciones, resultados nulos, presupuesto y bytes de buffers. El contador portuario mide consultas rechazadas con puerto ausente, no existe aún una serie de modificaciones de puerto base.

| Prueba a 1.000 años, semilla 42 | Consultas | Búsquedas | Aciertos | Entradas invalidadas | Nodos |
|--|--:|--:|--:|--:|--:|
| Invalidación global, instrumentada | 4.848 | 4.411 | 437 | 4.404 | 282.651 |
| Invalidación regional, instrumentada | 4.848 | 3.020 | 1.828 | 2.931 | 266.553 |

Se hizo también comprobación de una ruta con Pather fresco tras cambiar el coste de la carretera. La comparación natural del archipiélago llega a 5.000 años, con 104.157 consultas, 73.949 hits y 30.208 búsquedas. Los arrays de pistas al corte sumaron 520.512 B y los de dependencias 956 B. Es una estimación de payload sin overhead de objetos ni mapas. [Global](global-1000.json) · [Regional](regional-1000.json) · [Archipiélago](motor-archipielago-5000.json)

## Economía y guardado

El motor reutiliza buffers per cápita y de depósitos. Precalcula el orden espacial de tala y canteras, incluidas las repeticiones que mantenían el orden, y evita consultar carbón para cada ciudad de un mismo Estado. Se perfilan recursos, producción, mercado de obras, intercambio, satisfacción, población y paisaje/deuda. La economía agregada sigue aplicando el mismo balance de reglas 8 en la prueba equivalente.

La primera pasada del códec sólo recorre propiedades propias y apila objetos. La segunda conserva referencias compartidas. Los navegadores compatibles pueden usar Base64 nativo de vectores, con ruta anterior disponible. Los objetos ordinarios se reconstruyen directamente, manteniendo tratamiento seguro de prototipo. Los índices y los snapshots cartográficos descomprimidos quedan fuera de la serialización. Los nuevos informes miden snapshot de preparación, grafo, stringify, gzip, gunzip, JSON, decodificación y reconstrucción; memoria de proceso y muestras puntuales se mantienen separadas. Los 15,31 segundos de la referencia eran un agregado de codificación. Con el nuevo perfil, el grafo tomó 6,09 s, stringify 0,64 s y gzip 1,64 s. La reconstrucción inicial tras decodificar quedó bajo 1 ms en esa ronda; caches perezosas se reconstruyen al consultar por primera vez.

| Reglas 8, continente pequeño, semilla 42, 10.000 años | 1.8.5 | Motor Part II |
|--|--:|--:|
| Tiempo de avance | 486,23 s | 283,84 s |
| Territorio | 10,05 s | 7,31 s |
| Rutas | 115,25 s | 73,35 s |
| Economía inclusiva | 89,42 s | 11,99 s |
| Codificación | 15,31 s | 6,72 s |

La referencia incluía escritura de auditoría de obras; el motor optimizado se midió sin ella. El tiempo global de pared no sirve para atribuir toda la diferencia a optimización. Los informes verifican misma configuración de reglas, huellas, RNG, serial y población. En corto las mediciones de pared con procesos concurrentes no mostraron una mejora universal. Nunca se exige igualdad entre reglas 8 y 9. La implementación no traslada el snapshot a un worker: el códec necesita una representación transferible y la primera copia del grafo seguiría teniendo coste en el hilo principal. [Referencia](../PIXEL_ERAS_RENAISSANCE_UPDATE/final-10000.json) · [Equivalencia larga](motor-10000.json) · [Comparación corta](motor-1000.json)

## Personas

`personIndex()` reconstruye estado vital, corte, casa, Estado, cargo, ciudad, relevancia, filiación recíproca e instituciones vinculadas. La cache del Observador sólo se reutiliza sobre un estado de año completo. `indexedDescendants()` acota generaciones, IDs y ciclos. La ficha de Estado toma cortes de ese índice. Los productores políticos conservan su acceso a las entidades canónicas en fases en curso. Los límites del árbol visible no eliminan personajes ni filiaciones. La rama política persistente sigue en las autoridades de sucesión y exilio.
