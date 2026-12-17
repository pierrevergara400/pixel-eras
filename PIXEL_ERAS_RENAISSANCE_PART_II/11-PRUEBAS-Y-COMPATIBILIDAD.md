# Pruebas y compatibilidad

## Casos dirigidos

Pasaron 103 pruebas de la suite completa de Node y la prueba de Brave con un perfil temporal. Las regresiones heredadas cubren guardados V1/V2, guerras, tierras, conurbación, economía, cronología, instituciones, obras, muertos extraordinarios y Observador. Los casos nuevos incluyen caché distante y vecina, comparación contra Pather fresco, equivalencia completa de rutas, índice genealógico reconstruido, máximo urbano inicial, economía de materiales y tesorería, contrato compartido tras recargar, maduración del bosque, presupuesto laboral, manuscrito prestado y mapa histórico sin caché serializada. [Pruebas nuevas](../test/renaissance-ii.test.cjs)

La prueba de navegador comprobó 63 transiciones. Entre ellas se incluyen perfiles que preservan serial y azar, ficha estrecha sin desplazamiento horizontal, explicación de la brecha tecnológica, guardado del Observador, consulta causal y captura de una obra auténtica en construcción. El humo del navegador usa escenarios dirigidos; ninguna imagen implica una aparición natural. [Registro visual](navegador-entrega.json)

## Corridas naturales

Las configuraciones activan estrategia, instituciones, ambiente, Great Works y mitología. Para repetir reglas nuevas se agrega `--part-ii`. Se usó `--path-profile` para aislar rutas y `--work-audit archivo.ndjson` para intentos de conservación. Las comparaciones del motor usan reglas 8 y mantienen los demás parámetros. Las medidas atraviesan carga concurrente en Windows, Node y CPU de 12 procesadores lógicos descritos en los JSON.

| Horizonte y configuración | Verificación |
|--|--|
| 1.000 años, continente pequeño, 42/43/44 | Cero errores y anomalías muestreadas. Siguiente año equivalente al recargar. [Final](final-1000.json) |
| 1.000 años, repetición semilla 42 con reglas 9 | Huella, RNG, archivo y serial coinciden. [Repetición](repeticion-final-1000.json) |
| 5.000 años, archipiélago pequeño, 808, reglas 9 | Cero errores. 7.456 intentos de obra, 551,73 unidades de madera, 56,75 de metal, 423 parcelas maduras, 1.135 aplazamientos preventivos, 49 subvenciones y 61 contactos de transmisión por peregrinación. Dos obras operativas al cierre. El siguiente año de recarga coincide. [Informe](final-archipielago-5000.json) · [Intentos](obras-final-5000.ndjson) |
| 10.000 años, continente pequeño, 42, reglas 8 | Huella y estado físico iguales a 1.8.5. 283,84 s de avance, 73,35 de rutas y 6,72 de codificación. [Comparación](motor-10000.json) |
| 10.000 años, continente pequeño, 42, reglas 9 | 342,78 s de avance, sin errores ni anomalías muestreadas, siguiente año reproducible. Al corte había 44.421 personajes, 108.758 acontecimientos y 28.180 entradas causales. Tamaño comprimido de 14.352.927 B. [Informe](final-10000.json) |

En el continente final hubo 3.085,78 unidades de madera y 411,15 de metal importadas para obras, 1.423 parcelas forestales maduras, 1.926 aplazamientos voluntarios y 798 subvenciones científicas. Terminaron 21 obras cerradas, ocho destruidas y cuatro inconclusas. Las compras y los bosques reducen escaseces concretas, pero no garantizan supervivencia a largo plazo. En el archipiélago quedaron dos en operación. Entre ambas corridas cambian geografía, historia y propietarios, por lo que los conteos no miden una tasa causal universal.

## Estrés insular a 20.000 años

Escenario isla pequeño, semilla 73, reglas 9 con todos los sistemas activos y sin auditoría de escritura ni guardado. La corrida completó 20.000 años en 501,41 s, con RSS máximo muestreado de avance de 931,04 MiB. Tuvo 74.050 personajes registrados, 193.136 acontecimientos y 54.427 entradas causales. Quedaron siete grandes obras operativas. No se observaron errores del motor ni anomalías en los controles básicos. La prueba de recarga larga corresponde al continente de 10.000 años. [Corrida de estrés](isla-20000.json) · [Comparación CSV](comparacion.csv)

## Historias con contabilidad

- En el archipiélago 808 de reglas 9, **obra 2** recibió principal finalista en 2641 y 3046. El primer préstamo, de 4,61 monedas, estaba amortizado en 2663; el segundo, de 15,83, en 3074. Los saldos y la historia del contrato se consultan desde el ID de proyecto. [Registro de obras](final-archipielago-5000.json)
- En el continente 42, **obra 6** recibió 12,22 monedas en 4461. La extinción del deudor en 4469 dejó 10,19 de capital perdido. El hecho cambia el estado del contrato, no la identidad física de la obra ni el deudor a otro Estado por transferencia de la sede. [Continente final](final-10000.json)
- En el archipiélago 808, **El libro de Thefsesh** quedó registrado en 2751 en la ciudad `c:51` como obra 0 del autor `p:14670`. Se conservaron referencias a los ejemplares físicos `a:153`, `a:177`, `a:218` y `a:237`. A 5.000 años el mundo tenía diez obras intelectuales, quince ejemplares, cuatro traducciones y dos ejemplares perdidos en el total. La repetición sin auditoría de I/O conservó huella, causalidad, RNG, serial y balance físico. [Repetición y fichas originales](historias-5000.json)
- Las escuelas, ciudades y tradiciones conectadas se enumeran con IDs de entidad en los informes. La evidencia de publicación y el saldo de cada financiador siguen sus autoridades. Los efectos de una subvención y la existencia de una publicación no prueban que el autor no hubiera escrito sin ella.

La batería no prueba todos los casos de diáspora, cisma, ciencia o grandes obras a cualquier escala. Tampoco establece ausencia de fugas al alternar mundos o al mantener abiertas consultas largas.
