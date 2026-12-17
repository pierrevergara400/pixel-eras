# Laboratorio, rendimiento y pruebas

## Reproducción

```powershell
node tools/laboratory.cjs --seed 42 --years 1000 --strategy active --institutions active --institution-families house,school,museum,organization --environment active --works active --mythology active --save
node tools/laboratory.cjs --seed 42 --years 10000 --strategy active --institutions active --institution-families house,school,museum,organization --environment active --works active --mythology active --renaissance --work-audit nueva-serie.ndjson --save
node --test test/*.test.cjs
```

Los informes contienen configuración completa y versión de Node. Las pruebas usaron Windows 10.0.19045 x64, Intel Core i7-9750H con 12 procesadores lógicos y 17,04 GB de memoria instalada declarada al proceso. Algunas corridas se ejecutaron con otros procesos de Laboratory y pruebas de navegador concurrentes. Las medidas de pared no aíslan coste del sistema y el perfil de cada fase también puede verse afectado por planificación del sistema operativo.

## Línea base y equivalencia

| Comparación con reglas 7 | Tiempo de avance | Fase de territorio | Huella |
|--|--|--|--|
| Base 1.000, dos pasadas | 8,94 y 8,81 s | 1,803 y 1,783 s | Referencia |
| Optimizado 1.000, dos pasadas | 11,91 y 10,62 s | 0,428 y 0,387 s | Coincide en ambos |
| Base continental 10.000 | 418,08 s | 86,09 s | Referencia |
| Optimizado continental 10.000 | 357,65 s | 8,82 s | Coinciden huella, RNG, serial, archivo y estado físico |

La comparación equivalente de 10.000 redujo el avance observado un 14,5 % y territorio un 89,8 %. A 1.000, territorio bajó aproximadamente un 76–78 %. Las corridas cortas no demostraron una mejora del tiempo total con la carga concurrente. Base 10.000 terminó con 47.030 personajes, 105.094 eventos y 26.061 registros causales. Guardado de 13.292.099 B, con 11,45 s de codificación, 2,77 s de gzip y 10,52 s de carga. RSS máximo muestreado de avance de 658,38 MiB. Territorio tuvo p95 de 15,88 ms y las rutas acumularon 33,19 s. El motor optimizado sigue leyendo población nueva en cada año. [Base 1.000](base-1000.json) · [Base 10.000](base-10000.json) · [Comparación 1](optimizado-1000.json) · [Comparación 2](optimizado-repeticion-1000.json) · [Equivalencia larga](optimizado-10000.json)

## Batería de reglas Renaissance

| Escenario, semilla y corte | Observación |
|--|--|
| Continente pequeño, 73, 100 años | Sin errores de motor. [Registro](final-100.json) |
| Continente grande, 44, 500 años | Avance y siguiente año reproducibles. [Registro](final-grande-500.json) |
| Continente pequeño, 42, 43, 44 y 808, 1.000 años | Cero anomalías en la comprobación periódica ejecutada y siguiente año reproducido tras cargar en las cuatro semillas. [Registro](final-1000.json) |
| Continente mediano, 43, 2.000 años | 63 reconocimientos urbanos, 38 pretensiones de exilio y ocho obras operativas. [Registro](final-mediano-2000.json) |
| Archipiélago pequeño, 808, 5.000 años | 133 reconocimientos milenarios iniciales, 105 promociones ancestrales y siete eternas. Seis restauraciones del Heredero Imposible y cuatro obras operativas. [Registro](final-archipielago-5000.json) |

## Continental final de 10.000 años

Reglas 8, pequeño, semilla 42 y sistemas activos. Terminó sin errores del motor. La recarga reprodujo huella, archivo, paisajes, instituciones, obras y mitología, también tras el siguiente año. Se observaron 45.731 personajes, 101.583 acontecimientos, 25.462 entradas causales y 243 ciudades registradas. Se reconocieron 234 ciudades en uno o más niveles, de las cuales 84 llegaron a eternas. En la línea base de la misma semilla hubo 200 Ciudades Eternas entre 234 ciudades registradas. Las trayectorias y denominadores difieren. Hubo 81 pretensiones del Heredero Imposible, 21 restauraciones y 56 ramas sin sucesor elegible.

El avance con auditoría y reglas nuevas tomó 486,23 s. Territorio acumuló 10,05 s, rutas 115,25 s y economía 89,42 s. El p50/p95/p99 por año fue 36,38/104,36/153,88 ms; el máximo, 313,70 ms. Con la invalidación de caminos, el sistema paga nuevas búsquedas y el resultado de pared no implica un coste marginal exclusivo de ningún cambio. Guardado de 13.139.966 B, 15,31 s de codificación, 2,11 s de gzip y 6,94 s de carga. RSS máximo de avance 827,25 MiB; pico del proceso incluyendo persistencia 1.307.812 KiB. [Informe final](final-10000.json)

Se registraron 34.072 intentos de obra. Los principales impedimentos fueron madera (22.676), metal (8.266), bancarrota (3.805), guerra e inestabilidad simultáneas (2.348), conectividad (1.217) y tesoro insuficiente (616). Cada intento puede contribuir a varias causas. Quedó una obra operativa, 23 cerradas, cinco destruidas y cinco inconclusas. Los proyectos sumaron 30.000 años-pulso operativos y 134.780 cerrados. Los 264 cierres que terminaron en reapertura duraron en promedio 272,18 años. Los cierres que seguían abiertos al corte quedan censurados y no entran en esa media.

En mantenimiento, reparación y reapertura, el servicio se observó en 2.646 de 17.575 pulsos con sede estable (estabilidad ≥0,6, sin guerra ni transferencia en el pulso) y en 2.326 de 12.502 pulsos con guerra. Son estratos observacionales con edades y proyectos distintos. Un mayor porcentaje durante la guerra en esta muestra no demuestra que la guerra favorezca el servicio. La madera faltó incluso con paz y excedente fiscal. El resumen por proyecto incluye mantenimiento por año de servicio y unidades de beneficio disponibles. [Intentos NDJSON](obras-final-10000.ndjson) · [Desglose por contexto](contexto-mantenimiento.json)

La pasada intermedia de 10.000 años de reglas 8, anterior a la conservación de gasto en peregrinaciones y a la nueva invalidación de caminos ordinarios, permite comparar cobertura operativa del diagnóstico. Registró 32.262 intentos, 23.888 bloqueos asociados a madera, 8.203 a metal y 662 a tesoro insuficiente. Hubo 2.640 por bancarrota y 1.936 por guerra, con solapamiento. Los 326 periodos cerrados concluidos duraron 178,57 años de media. Quedaron dos obras operativas. Este resultado es intermedio y no se atribuye a una reducción de precios. [Diagnóstico intermedio](renaissance-10000.json)

La batería visual en Brave comprobó 59 transiciones de interfaz y render. La apertura causal midió 39,3 ms y el enlace siguiente 8,9 ms en esa sesión. Los fotogramas dirigidos con la misma ciudad dieron cerca de 0,2 ms de mediana en ambos niveles de detalle en el bucle local de dibujo; el perfil de movimiento real varió por tamaño y escena. La prueba completa de motor pasó 94 casos. [Brave](navegador-final.json)

## Historia auténtica de un exilio

En el continente pequeño con semilla 42, la caída del Estado `f:2` dejó el exilio de `p:839` en la corte `f:7` en 348, evidencia #503. Su descendiente biológico `p:931`, de la casa `h:4`, fue reconocido en la sede histórica `c:2` en 367 (expediente `b:0`, acontecimiento #577). El productor ya tenía una oportunidad política y ese mismo año creó el Estado sucesor `f:12` (#578). En el mismo mundo, la pretensión del descendiente `p:2719` de la casa `h:252`, reconocida en `c:105` en 897 (#2546), concluyó en 937 como rama sin sucesor elegible. No quedó conservado un evento de salida para el segundo expediente. [Corrida y filiaciones](final-1000.json)
