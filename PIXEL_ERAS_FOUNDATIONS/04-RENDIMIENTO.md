# 04 · Rendimiento medido

Node.js 24.24.0. El medidor de fases registra tiempo de ejecución activo, suma por fase y percentiles por año, incluidas continuaciones de generador. El tiempo de corrida incluye la instrumentación e invariantes, excluye guardar/cargar. El RSS muestreado se lee cada 25 años y el máximo de proceso puede incluir gzip, parseo, postprocesamiento o corridas anteriores si se pasan varias semillas en un proceso. Las corridas largas solaparon procesos y no miden cuadros de Canvas.

## Comparación corta controlada

Semilla 42, continente pequeño, calentamiento hasta año 100 y medición hasta 500, dos repeticiones secuenciales por modalidad dentro del mismo proceso. Base histórica: 1,19–1,46 s. Reglas actuales sin perfil: 1,59–2,02 s. Con perfil: 1,63–1,66 s. Las cuatro corridas actuales produjeron exactamente la misma huella con y sin instrumentación. La carga del equipo y las trayectorias diferentes hacen que dos muestras no aíslen cuánto corresponde a una corrección, ni que se pueda inferir que perfilar acelera el motor. [Datos](comparacion-perfil-500.json)

Las barreras de propiedad reconstruyen solo cuando un escritor marca la revisión, en lugar de recalcular el mapa a cada conquista. La medición de tiempo por fase es opcional y no se serializa. Las anclas se consultan por ID con mapa de anclas y búsqueda binaria en crónica activa. En corridas largas las fases con más tiempo acumulado fueron principalmente **saga**, **territorio** y **rutas**. El futuro perfil en navegador debe separar cuadros, archivo y render antes de optimizar por intuición. [Medidor](../js/sim.js#L415) · [Laboratorio](../tools/laboratory.cjs)

## Corridas finales y persistencia tardía

| Escenario | Año | Tiempo de corrida (s) | Pico RSS muestreado durante simulación (MiB) | Pico de proceso (MiB) | Guardado (s) | Carga (s) | Gzip (bytes) |
|---|---:|---:|---:|---:|---:|---:|---:|
| 42 pequeño | 1.000 | 14,00 | 188,9 | 262,5 | 0,64 | 0,49 | 785.488 |
| 42 mediano | 1.000 | 14,93 | 194,0 | 289,3 | 0,95 | 0,62 | 1.066.377 |
| 808 archipiélago | 5.000 | 123,47 | 416,4 | 640,5 | 3,25 | 2,29 | 4.270.737 |
| 42 largo | 10.000 | 335,28 | 573,8 | 954,6 | 4,90 | 3,93 | 7.644.165 |

El continente de 10.000 acumuló 117,4 s en saga y 81,6 s en territorio. Los p95 por tick de esas fases fueron 45,3 y 14,1 ms. El archivado creó 374 anclas sin medir un aumento aislado de bytes por cada una. La corrida larga auditada había durado 282,65 s frente a 335,28 s en la verificación final. Cambiaron las trayectorias, el número y la duración de conflictos, los saldos e índices observados, el perfil y la concurrencia; la diferencia total es real en estas ejecuciones, pero no cuantifica el coste aislado de la reparación. La prueba corta emparejada también fue más lenta en ambas repeticiones actuales. Para un límite de producción conviene comparar más repeticiones, con carga de máquina fijada y mapas grandes. [Perfil largo](fundaciones-42-10000.json) · [Archipiélago](fundaciones-808-5000.json) · [CSV](metricas-42-1000.csv)
