# Validación y rendimiento

## Comparación natural a 1.000 años

Continente pequeño, semilla 42 y sistemas activos. Ambas corridas usaron el mismo laboratorio. Son trayectorias divergentes, con distinta población, rutas y producción de acontecimientos. Los tiempos son medidas de ejecución, sin aislar el coste de una mecánica.

| Medida | Part II | The Human Age |
|--|--:|--:|
| Tiempo de simulación | 16,12 s | 12,72 s |
| Guardado comprimido | 1.075.351 bytes | 935.755 bytes |
| Muestras con máximo estatal por debajo del valor observado | 2.166 | 0 |
| Soberanos ordinarios con más de 105 años | 0 | 0 |
| Mayor edad observada de un gobernante ordinario | 81 | 83 |
| Años con Estados por debajo de la frontera tecnológica | 254 | 473 |
| Sucesiones hereditarias resueltas sin heredero disponible | 39 | 15 |
| Vacancias registradas al cierre | 0 | 0 |
| Traslados entre asentamientos comprobados | 270 | 152 |

[Informe Part II](comparacion-part-ii-1000.json) · [Informe The Human Age](human-age-1000.json)

La edad se muestrea con el soberano vivo al final del turno. La mortalidad ordinaria aplica el límite a los mayores de 105. El Emperador, sus hijos bajo la protección prevista y los semidioses tienen excepciones propias. Una divergencia entre la frontera, la mediana poblacional y la era de un Estado se explica por sus distintas métricas. Los planes y el conocimiento aplican la era del Estado correspondiente.

Las primeras pruebas naturales de 1.8.7 detectaron dos Estados ya sin ciudades con un soberano muerto al cierre. En el año 944, el Estado 43 conservaba a su soberano ejecutado. En el año 969, el Estado 49 conservaba a su soberano asesinado. El cierre de 1.8.7 ahora usa el procedimiento de extinción existente cuando coinciden ambas condiciones. Los 15 casos sin heredero de la corrida final a 1.000 años tuvieron una salida por sucesión. [Medición diagnóstica](comparacion-human-age-1000.json)

El mundo de 1.000 años de 1.8.7 registró cinco bancos capitalizados, 19 comunidades mercantiles con procedencia y 2,31 personas equivalentes retornadas en los balances agregados. Ese tramo observó cero préstamos bancarios, mentorías, tratados técnicos y mediaciones. Las pruebas dirigidas validan esos productores por separado.

## Segunda semilla natural

La isla pequeña con semilla 17 llegó al año 2.500 en 21,79 s. No registró vacancias al cierre ni anomalías de invariantes. El mayor soberano ordinario observado tenía 87 años. Se registraron 14 bancos capitalizados, 144 comunidades de procedencia mercantil y 19,53 personas equivalentes retornadas. El guardado comprimido de 1.299.560 bytes reprodujo el estado y el año siguiente tras cargar. [Informe de la isla](isla-2500.json)

## Corrida natural de 10.000 años

Continente pequeño, semilla 42, reglas 10. La corrida completó 9.999 turnos sin errores del motor. El laboratorio verificó 442.787 traslados entre ciudades, 97 conurbaciones y 9.999 pulsos nómadas sin diferencias de conservación. Los muestreos de referencias, balances laborales, balances bancarios y máximos históricos quedaron sin infracciones. El contador anual de soberanía registró dos vacancias adicionales cuyo estado y causa no quedaron en esa salida. El laboratorio ya conserva ejemplos de vacancias para localizar esos casos al reproducirlos. El gobernador ordinario de mayor edad observado fue Qe, con 87 años. Hubo 257 sucesiones hereditarias sin heredero disponible y 1.290 años de divergencia con la frontera tecnológica.

La corrida capitalizó 148 bancos y registró un préstamo, una mentoría, una mediación, 5.143 comunidades mercantiles con procedencia y 17.405,94 personas equivalentes retornadas. No apareció un tratado técnico en la trayectoria natural. El redescubrimiento documental se comprobó con una prueba dirigida de autoría, custodia, pérdida previa, preparación y pago.

El guardado al año 10.000 conservó la proyección, la historia, las instituciones, el ambiente, las obras, la mitología y los datos de The Human Age. La partida original y la copia cargada coincidieron de nuevo después de avanzar al año 10.001. Una prueba dirigida también avanzó veinte años en paralelo tras cargar. [Informe de 10.000 años](human-age-10000.json)

### Historias emergentes

- El plan de desarrollo de la ciudad 11 se prolongó tras un cambio de soberano en 604 y agotó su horizonte en 629. Otra obra, en la ciudad 17, entró en servicio después de desembolsos efectivos y cerró su plan en 677.
- El plan marítimo del Estado 141 financió la búsqueda desde la ciudad 116. El Estado validó una nueva ruta navegable en 1529. En otro caso, una presión de dos guerras y 462 monedas de deuda suspendió la iniciativa en 945.
- Khe restituyó en 1765 su constitución de 1391, suspendida desde 1411. El programa de otro Estado se abandonó después de perder la jurisdicción en 2810.

### Perfil largo frente a Part II

| Medida | Part II | The Human Age |
|--|--:|--:|
| Tiempo de simulación | 342,78 s | 578,48 s |
| Mediana del turno | 26,99 ms | 44,80 ms |
| P95 del turno | 81,19 ms | 131,04 ms |
| Tiempo acumulado en rutas | 89,65 s | 135,32 s |
| Tiempo acumulado en economía | 16,60 s | 30,89 s |
| Tiempo acumulado en cierre | 1,92 s | 5,69 s |
| Pico de memoria muestreado durante la simulación | 676,55 MiB | 753,22 MiB |
| Guardado comprimido | 14.352.927 bytes | 14.604.074 bytes |

El tiempo largo observado subió un 69 %. Los informes corresponden a trayectorias diferentes y durante parte de la corrida 1.8.7 hubo otras pruebas en ejecución. Falta un perfil aislado para atribuir el aumento a productores concretos. [Perfil de Part II](../PIXEL_ERAS_RENAISSANCE_PART_II/final-10000.json) · [Perfil de The Human Age](human-age-10000.json)

## Pruebas dirigidas e interfaz

- Node superó 112 pruebas y verificó balances laborales, crédito y liquidación, integridad tras cargar, redescubrimiento auténtico, conservación de cohortes, condiciones de la mediación, mentoría con coste y apoyo matrimonial durante una crisis.
- Brave superó 66 comprobaciones y verificó la carga del fixture V1, la persistencia en IndexedDB, la distinción de eras, tres posiciones para etiquetas próximas y una vista conjunta de puerto y flota. Las vistas costeras y de eras son escenas de comprobación.

[Suite de Node](../test/human-age.test.cjs) · [Informe de Brave](validacion-navegador.json) · [Vista de eras](captura-human-age-eras.png) · [Vista de puerto y flota](captura-human-age-puerto.png)

## Reproducción

```powershell
node --test test/*.test.cjs
node tools/laboratory.cjs --human-age --seed 42 --years 10000 --strategy active --institutions active --institution-families house,school,museum,organization --environment active --works active --mythology active --audit-invariants --save --json human-age-repeticion.json
```
