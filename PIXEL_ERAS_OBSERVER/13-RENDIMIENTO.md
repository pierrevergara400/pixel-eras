# Rendimiento

El perfil de Edge aísla tiempos de apertura y navegación, búsqueda en el Atlas, paginación causal, genealogía, consulta de lugar, comparación, carga y guardado. También mide generación, dibujo y búsqueda en mapas pequeños, medianos y grandes. Cada tiempo corresponde a una operación dirigida y sirve como muestra de diagnóstico.

| Línea base de The Weight of History | Apertura de ficha | Navegación causal |
| --- | ---: | ---: |
| Edge, antes de editar | 21,3 ms | 7,4 ms |
| Edge con historial visual servido desde `d94e345` | 11,9 ms | 11,0 ms |
| The Observer, ejecución final | 17,5 ms | 7,0 ms |

Atlas 8,5 ms, página causal 3,3 ms, genealogía 1,4 ms, comparación 8,0 ms y lugar 1,6 ms. El guardado y la lectura del ensayo de navegador tardaron 65,6 y 9,0 ms. El perfil de Canvas arrojó 2,0, 4,7 y 12,8 ms en tamaños pequeño, mediano y grande. Los 12 intervalos de animación por tamaño promediaron 25,0, 16,7 y 16,7 ms, con aproximadamente 40, 60 y 60 FPS en esta muestra. El heap de JavaScript disponible en Edge fue de 55, 61 y 86 MB acumulados en el proceso, con las pruebas previas aún en memoria.

El índice añade acontecimientos nuevos en secuencia cuando puede verificar que la crónica conservó su cola. Podas y retractaciones que rompen esa condición fuerzan reconstrucción. El DOM renderiza lotes paginados y la comparación lee RLE de los dos mapas solicitados. La corrida grande de 1.000 años tardó 11,54 s, con un pico RSS muestreado de 192,5 MiB y un guardado de 1,41 MB. Son muestras aisladas de una máquina, sin estimaciones de percentiles sostenidos. [Edge JSON](validacion-observer.json), [Edge CSV](rendimiento-edge.csv), [línea base](base-laboratory.json), [mundo mediano](mundo-mediano.json) y [mundo grande](mundo-grande.json).
