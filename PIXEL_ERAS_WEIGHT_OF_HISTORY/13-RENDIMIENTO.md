# Rendimiento

Los perfiles se ejecutaron con Node 24.24.0 en Windows. La corrida usa los perfiles de fase de Foundations e informa tiempo total, muestras de RSS, pico del proceso, tamaño comprimido y tiempos de escritura y lectura. El tiempo de guardado combina codificación y compresión. Los tamaños de metadatos son estimaciones serializadas antes de comprimir.

| Semilla 42 continental pequeña, 500 años | Archivo apagado | Archivo activo |
| --- | ---: | ---: |
| Mediana de tres tiempos de simulación | 2.475 ms | 2.482 ms |
| Mediana de tres picos RSS muestreados | 113,7 MiB | 113,5 MiB |
| Guardado comprimido | 354.589 B | 364.674 B |

Esta serie corta arrojó +0,3 % en la mediana de tiempo, RSS dentro de la variación y +2,8 % en tamaño. Las corridas largas avanzaban en la misma máquina, por lo que los tiempos de pared tienen ruido de concurrencia. Se usa la comparación larga para carga y densidad del archivo, y se evitan inferencias universales con una sola trayectoria.

En Edge, la última medición dio 20,6 ms para abrir la ficha y 7,0 ms para navegar desde la paz a la declaración con actualización del DOM. La corrida de 5.000 años también mide en 400 consultas la búsqueda por ID y el coste combinado de consultas con índice frío y caliente. [Edge](edge-verificado.json) y [Laboratory](continental-5000.json).

| Horizonte continental, semilla 42 | Tiempo activo | Pico RSS muestreado | Guardado activo | Comparación de tamaño |
| --- | ---: | ---: | ---: | ---: |
| 5.000 | 140,3 s | 518,9 MiB | 5.382.320 B | +7,0 % frente a A/B apagado |
| 10.000 | 336,2 s | 507,0 MiB | 8.232.302 B | +7,7 % frente a Foundations |

El par a 5.000 años dio +11,0 % de RSS y una variación favorable de tiempo en esta medición concurrente. A 10.000 años, frente al informe de Foundations, el tiempo varió +0,3 %. El guardado y la carga tardaron 5,99 y 4,32 s. El archivo contenía 8.231 registros, 4.873 aristas válidas, 8.579 anclas totales y 45.009 salidas de la ventana activa agregadas. Para 400 consultas, los tiempos de búsqueda, expansión con índice frío y expansión caliente fueron 0,286, 4,551 y 0,589 ms en total.

Las cifras observadas quedaron dentro de los presupuestos iniciales en las comparaciones disponibles. Un perfil adicional a 5.000 años midió 27,74 ms en tres podas y 24,90 ms en 2.913 confirmaciones del archivo. El guardado de esa corrida consumió 2,43 s en preparación y codificación y 0,73 s en la ruta gzip. El perfil conserva el desglose de fases y compara la misma trayectoria con el archivo apagado. [Perfil de poda JSON](perfil-poda-5000.json), [fases CSV](perfil-poda-5000.csv) y [corrida a 10.000](continental-10000.json).
