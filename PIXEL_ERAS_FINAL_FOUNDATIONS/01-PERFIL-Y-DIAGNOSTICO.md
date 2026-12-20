# Perfil y diagnóstico

## Comparación equivalente

Los tres perfiles se ejecutaron sucesivamente en Node, con Continente pequeño, semilla 42, 1.000 años, reglas 10 y auditoría de invariantes. Se mantuvieron los sistemas activos y la configuración de la partida. El guardado y el navegador se midieron por separado.

| Variante | Tiempo | Huella de simulación, productores y mundo físico |
|--|--:|--|
| Base | 10,793 s | Igual |
| Índice bancario y contadores desactivados | 9,750 s | Igual |
| Índice, medición y exposición | 10,652 s | Igual |

Son medidas individuales. La diferencia de 1,043 s entre base y variante optimizada del conjunto incluye la variación de medición. La activación conjunta de exposición y medición añadió 0,902 s frente a la variante sin instrumentos. Las tres corridas acabaron con 68.089,30 habitantes urbanos. [Base](perfil-reglas10-base.json) · [Índice](perfil-reglas10-indice.json) · [Instrumentos](perfil-reglas10-instrumentado.json)

El perfil registra tiempo inclusivo y propio por productor. En la variante instrumentada, los planes nacionales emplearon 338 ms, el reparto laboral 159 ms, la consulta de deuda 18 ms, el pulso bancario 7 ms, los retornos 3 ms, la mediación 4 ms, la mentoría 2 ms, la custodia manuscrita 3 ms y la legitimidad 1 ms. El mantenimiento institucional empleó 19 ms y el índice bancario 2,2 ms dentro del tiempo de consulta. El índice de personas tuvo cero llamadas en ese perfil. Estos valores no justifican atribuir el tiempo total de Saga a una sola mecánica.

El incremento histórico de 342,78 a 578,48 segundos corresponde a dos trayectorias diferentes y a ejecuciones con distinta concurrencia. El perfil pequeño aísla las opciones de medición y verifica equivalencia. Los informes largos separan la fase simulada, el guardado y la carga. La prueba de Brave mide el renderizado por separado y usa perfiles de detalle sin cambiar el estado del motor.

## Índices e historial

La clave del índice de deudas es el Estado titular. El índice se reconstruye del catálogo cuando cambia su longitud o su identidad y se reconstruye naturalmente tras cargar. Se conserva el orden de cada cartera y se excluyen los bancos liquidados y préstamos cerrados de la deuda vigente. Los contratos siguen siendo referencias compartidas en el guardado.

Un microbenchmark dirigido de 45.000 consultas sobre 1.500 bancos obtuvo una mediana de 186,44 ms con el catálogo recorrido completo y de 41,73 ms con el índice. Ambas variantes devolvieron la misma deuda. La carga sintética mide el crecimiento de esa consulta, no el ahorro total durante una partida. [Muestras del microbenchmark](perfil-indice-bancario.json)

El procesamiento de mentorías comprueba vida, oficio, sede y escuela y trabaja por sedes. Los tratados retrospectivos recorren primeros descubrimientos en una ventana de cinco a cuarenta años y exigen que el inventor siga vivo. La cronología causal, los mapas y las genealogías conservan sus registros completos para la investigación histórica. Queda pendiente medir marginalmente su crecimiento y separar más catálogos históricos de sus trabajos activos.

## Lectura de la auditoría política

El diagnóstico distingue un Estado sin ciudades, una regencia con persona viva, un interregno sin autoridad registrada y una referencia inválida. Anota la primera evidencia y observa la resolución en turnos posteriores. El muestreo de otros cargos se hace cada 25 años. Una referencia en la nómina de generales puede seguir presente hasta el siguiente reclutamiento. El productor de combate ya evita atribuir la bonificación de mando a un fallecido.

El inspector distingue número de ciudades, forma de gobierno y quién ejerce la administración. Los gobernadores regionales carecen de un registro universal de titulares en el motor actual. El examen religioso y de responsables institucionales se limita a los campos que sus productores realmente conservan.

### Las dos vacancias reproducidas

La corrida de diagnóstico de reglas 10 reprodujo la misma huella final de The Human Age. Ambas vacancias fueron referencias inválidas, con dos Estados activos que conservaban al mismo soberano. El fallecimiento en batalla activó la sucesión sólo para el Estado de su ficha biográfica. Una repetición hasta el año 1.207 comprobó el Estado al que se remitió cada muerte.

| Año | Estado omitido | Ciudades | Soberano fallecido | Sucesión ejecutada tras la batalla | Resolución de la referencia omitida |
|--|--:|--:|--:|--|--|
| 1.148 | 85 | 28 | 4812 | Estado 88, titular 5187 | Estado 85, titular 5198, por usurpación en 1.149 |
| 1.205 | 105 | 19 | 5564 | Estado 108, titular 5756 | Estado 105, titular 5767, por usurpación en 1.206 |

Reglas 11 tramita también la sucesión de los otros Estados con territorio que todavía tuvieran por titular a la persona fallecida. Cada trono usa su sucesión existente. La prueba dirigida impone una doble titularidad, mata al soberano en batalla y comprueba los dos reemplazos en el mismo turno. [Diagnóstico reproducido](diagnostico-reglas10-10000.json) · [Prueba dirigida](../test/final-foundations.test.cjs)

## Exposición

El caso equivalente de reglas 10 registró 58 consultas de crédito y las 58 tenían un importe fuera de rango. Por separado, cinco de 61 candidatos a capitalización pudieron constituir un banco. Las 85 observaciones de figuras candidatas a mentoría carecían de escuela activa. De 418 consultas de mediación, cuatro guerras llegaron a la búsqueda de tercero. En esas búsquedas se examinaron 51 terceros y ninguna terminó en tratado. Los 20 descubrimientos considerados para documentación se repartieron entre 14 rechazos por era y seis por capacidad intelectual.

La evaluación distingue crédito ordinario, aprendizaje y comercio como mecanismos cotidianos o históricos, tratados y restauraciones como hechos históricos dependientes del contexto, y reconocimientos como hechos excepcionales de trayectorias comprobadas. Las tradiciones míticas y el Emperador conservan sus productores y compuertas. Estas categorías sirven para diseñar precondiciones, no para extrapolar frecuencia de una semilla.

En los 10.000 años de reglas 10 hubo 226 solicitudes válidas de crédito y 225 se encontraron sin banco local capitalizado. El préstamo restante se concedió y pagó. Una observación de cada 2.564 figuras candidatas a mentoría produjo una tutoría. Las 2.563 restantes se repartieron entre falta de escuela activa, maestro publicado, discípulo o capacidad. De 12.122 consultas de mediación, 56 ventanas llegaron a examinar terceros y una produjo un tratado. De 42 primeros descubrimientos, 14 se descartaron por era y 28 por falta de trabajo intelectual en la sede. La ventana posterior para el autor y el depósito mercantil amplían opciones con evidencia o fondos existentes. [Exposición larga de reglas 10](diagnostico-reglas10-10000.json)
