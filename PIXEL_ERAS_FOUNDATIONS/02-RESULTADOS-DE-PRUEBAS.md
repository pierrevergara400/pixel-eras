# 02 · Resultados de pruebas de Pixel Eras

La línea base 42 en años 100 y 1.000 se verificó antes de alterar reglas mediante `PIXEL_ERAS_AUDIT_BASELINE=1` y el runner aislado. En las reglas actuales, la prueba de Node compara replays. El smoke de navegador usa Edge, origen local y un perfil temporal. Tras el primer intento restringido, se ejecutó con la autorización concedida.

- **Node.** Casos focales de clima, Cruzada, cohortes, refugiados, persecuciones, paro, nómadas, propiedad, conurbación, genealogía, V1/V2, corrupción, fallo en generador, patrimonio, contratos de hooks, inicio, ceniza y anclas históricas. [Pruebas nativas](../test/foundations.test.cjs) · [Replay](../test/baseline.test.cjs)
- **Edge.** Once verificaciones: fondo/modal equivalentes, IndexedDB, V1, reanudación, clasificación de errores, bloqueo de guardado parcial y recuperación. [Salida](navegador.json) · [Ejecutor](../test/browser-smoke.cjs)
- **Casos dirigidos.** La Cruzada invocada en 127 terminó en mandato abandonado, con el personaje vivo. Se probó también consolidación, guerra rechazada sin duplicación, victoria de ambos bandos y paz sin muerte en la suite. La hegemonía controlada y la eliminación de depósitos solo afectaron copias aisladas. [Cruzada](cruzada-dirigida.json) · [Hegemonía](hegemonia-dirigida.json) · [Sin depósitos](sin-depositos.json)
- **Iteraciones.** `continental-largo.json` y `archipielago-808.json` son corridas largas del primer cierre de Foundations, previas a conservar explícitamente las cohortes nómadas. Las salidas con nombre `fundaciones-` corresponden a la verificación posterior, con contadores de conservación para fusiones, traslados y tránsito. Esta distinción se mantiene también en el informe de rendimiento.

El contraste exige separar invariante y huella. Las reglas cambiadas pueden alterar población, guerras y nombres. Una misma regla y configuración se comparan tras reanudar una copia. La auditoría mide genealogía sobre el estado final y propiedad/población/mezcla al cierre de los años; no garantiza propiedades que su instrumento no observe.

## Matriz de verificación

| Criterio | Evidencia observada | Alcance |
|---|---|---|
| Fallos focales corregidos | Suite Node y dos ejecutores experimentales | Incluye casos controlados con rechazo de guerra y nacimiento incompatible. |
| Propiedad y conservación | Comprobación de dueño, pertenencia, cuotas, cabezas antes/después en operaciones focales y laboratorio | Propiedad verificada al cierre; ninguna afirmación de atomicidad dentro de un wrapper legado. |
| Compatibilidad | Fixture V1, gzip V2 con tipos y referencia cíclica, rechazo de futuro/truncado e IndexedDB | No se usaron partidas personales. |
| Recuperación | Fallo parcial inyectado y archivo válido recuperado, también en Edge | Los catches internos de extensiones se observan en logs, no todos se convierten en fallo del motor. |
| Aparición y final mítico | Hash natural sin cambio, una aparición dirigida y casos de victoria/paz/derrota | No se estimó frecuencia de rarezas. |
| Rendimiento | Perfil por fase, RSS de proceso y prueba comparada de 400 ticks | Las corridas largas concurrentes y tamaños distintos no son benchmarks de FPS. |

## Corridas y salida final

Hubo **24 pruebas Node aprobadas y 0 fallidas** en el [informe nativo](pruebas-node.json), y **11 comprobaciones aprobadas** en [Edge](navegador.json). En esta tabla, ciudades y Estados indican activos / históricos. Población urbana redondeada, sin incluir los grupos todavía en tránsito. Guardado significa misma huella al cargar y tras avanzar otro año.

| Configuración | Año | Habitantes | Ciudades | Estados | Guerras | Errores / anomalías | Guardado | Datos |
|---|---:|---:|---:|---:|---:|---:|---|---|
| continente 42 · pequeno · natural | 100 | 299 | 5/5 | 5/5 | 0 | 0 / 0 | Coincide | [JSON](continentes-100.json) |
| continente 43 · pequeno · natural | 100 | 287 | 5/5 | 5/5 | 0 | 0 / 0 | Coincide | [JSON](continentes-100.json) |
| continente 44 · pequeno · natural | 100 | 277 | 5/5 | 5/5 | 0 | 0 / 0 | Coincide | [JSON](continentes-100.json) |
| continente 42 · pequeno · natural | 1.000 | 64.651 | 175/175 | 15/59 | 61 | 0 / 0 | Coincide | [JSON](fundaciones-1000.json) |
| continente 43 · pequeno · natural | 1.000 | 57.988 | 178/178 | 22/64 | 68 | 0 / 0 | Coincide | [JSON](fundaciones-1000.json) |
| continente 44 · pequeno · natural | 1.000 | 57.418 | 179/179 | 21/58 | 48 | 0 / 0 | Coincide | [JSON](fundaciones-1000.json) |
| continente 42 · mediano · natural | 1.000 | 63.776 | 220/220 | 25/78 | 70 | 0 / 0 | Coincide | [JSON](fundaciones-mediano.json) |
| archipielago 808 · pequeno · natural | 5.000 | 923.227 | 114/161 | 8/351 | 649 | 0 / 0 | Coincide | [JSON](fundaciones-808-5000.json) |
| continente 42 · pequeno · natural | 10.000 | 1.255.086 | 96/235 | 5/735 | 1.165 | 0 / 0 | Coincide | [JSON](fundaciones-42-10000.json) |
| continente 42 · pequeno · no-resources | 1.000 | 53.601 | 182/182 | 13/73 | 89 | 0 / 0 | Sin guardado | [JSON](fundaciones-sin-depositos.json) |
| continente 42 · pequeno · hegemonia | 500 | 7.369 | 39/39 | 5/10 | 3 | 0 / 0 | Sin guardado | [JSON](fundaciones-hegemonia.json) |
| continente 42 · pequeno · cruzada | 500 | 9.408 | 52/52 | 6/8 | 4 | 0 / 0 | Coincide | [JSON](fundaciones-cruzada.json) |

El continente 42 pasó por el año 5.000 con 1.374.386 habitantes y 126 ciudades vivas. Su huella al año 1.000 coincidió de la corrida de 1.000 años. En la trayectoria final de 10.000 se comprobaron 303.529 traslados, 139 conurbaciones y 9.999 pulsos nómadas con el observador de conservación. No se detectaron discrepancias en esos saldos ni anomalías genealógicas o territoriales instrumentadas. El medio 42 llegó a 1.000 y reanudó tras conservar su huella. [Larga](fundaciones-42-10000.json) · [Mediana](fundaciones-mediano.json)

En la hegemonía artificial, la potencia mayor cerró el año 500 con 74,4 % de ciudades activas; no se añadió tope por cuota de territorio. En la Cruzada artificial final el Emperador apareció en 127 y abandonó vivo el mandato. En la corrida natural final de 10.000 no apareció un Emperador y sí hubo dos semidioses. Son resultados de casos concretos, no una estimación de sus frecuencias. [Hegemonía](fundaciones-hegemonia.json) · [Cruzada](fundaciones-cruzada.json) · [Registro natural](fundaciones-42-10000.json)
