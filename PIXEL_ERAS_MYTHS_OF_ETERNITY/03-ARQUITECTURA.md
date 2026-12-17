# Reglas, causalidad y Observador

## Pilotos

| Familia | Requisitos y evidencia | Resultado, fracaso y coste |
|--|--|--|
| Ciudad Eterna | Misma ciudad, viva, sin absorción, fundada hace al menos 1.600 años. Nivel 3, 1.000 habitantes, dos soberanías y un monumento, institución activa u obra operativa. Fecha de origen en la ciudad. | Una fila por ciudad. Evaluación escalonada por ID cada 20 años. Puede desaparecer y sus comunidades pueden olvidar el reconocimiento. La ciudad de destino de una fusión conserva su propio historial. |
| Biblioteca Eterna | Gran obra de biblioteca terminada hace 300 años que suma 120 años verificados de servicio junto a la organización original que está activa en la sede. Registra personas, obra, escuela y eventos retenidos. | Cuenta intervalos de cinco años entre dos pulsos operativos consecutivos. Una interrupción o traslado corta el cómputo, que continúa tras la reapertura. El conocimiento individual sigue con su productor y su evidencia original. Una fila por obra. |
| Obra de las Naciones | 500 años tras la puesta en servicio, 250 años verificados de actividad, al menos un cambio de jurisdicción y pagos positivos de dos Estados distintos. | Distingue construcción y mantenimiento, dueño, pagadores y periodos interrumpidos. Una ocupación sin pago queda fuera del libro de aportantes. Una fila por obra. |
| Encuentro extraordinario | Productor previo `rareStep.encuentro`. Ambos semidioses deben vivir y haber superado la fase inicial. La revisión activa exige la misma sede o un corredor comercial válido además del umbral de distancia anterior. | Una entrada de crónica preexistente por pareja, reconocimiento del encuentro y fama +3 para cada participante desde el productor previo. Un encuentro puede quedar sin consecuencias políticas adicionales. La revisión depende de la lista pequeña de semidioses. |

Las cotas de ciudad y obra se contrastaron con ciudades y muestras operativas de Great Works. Son criterios de esta versión y admiten variación entre mapas. En las bibliotecas se exige continuidad verificable del servicio a intervalos observados. Los pagos de la obra se empiezan a desglosar cuando se habilita el sistema y el servicio se cuenta desde los primeros pulsos verificables. Una partida antigua puede reconocer una hazaña más tarde con las fechas de origen, cómputo y reconocimiento explícitas.

## Hechos y versiones

`sim.mythology.rows` guarda interpretaciones e identidades por familia, referencia original, sede, fechas, participantes, condiciones, evidencias y versiones. El ID es una posición estable y se reconstruyen índices transitorios por familia y sede al primer uso después de cargar. Las versiones tienen cultura, religión, autoridad, ciudad, fecha de primera documentación y procedencia. Se mantienen hasta 12 versiones por leyenda.

Una ruta regular y abierta permite transmisión entre ciudades vivas de culturas distintas. Se exige diez años de ruta y 25 años desde que la comunidad emisora recibió la versión. Las rutas se revisan cada diez años. Las incorporaciones se aplican tras revisar los contactos, evitando que un relato atraviese varios enlaces en el mismo pulso. Escuela, testimonio material de la sede y piezas realmente recuperadas pueden sostener una versión. La memoria se olvida después de 120 años sin contacto o cuando se pierde la comunidad local. Una ruta o evidencia accesible permite recuperación. Una escuela documenta la versión contemporánea de su comunidad; su redacción carece de autoridad para certificar hechos retrospectivos.

El hallazgo arqueológico usa `artifactStep.hallazgo`, cita la pérdida y comprueba la identidad del creador o de la persona a quien pertenece la reliquia. La recuperación acredita la pieza y su custodia. Una versión comunitaria asociada a la pieza puede recuperarse. Las disputas oficiales, populares y religiosas siguen accesibles en los relatos anteriores de `legends.js`. Los pilotos nuevos registran versiones y perspectivas culturales, con debate y epítetos culturales explícitos pendientes.

El único efecto nuevo sobre otro productor es el incremento de afluencia del museo en una ciudad con una versión vigente documentada de su cultura. Se añade el 0,5 % de la población por versión local, con un máximo del 1 % de población por pulso. El laboratorio cuenta esos visitantes. La conservación, los inventos, la sucesión y la guerra siguen sus condiciones propias.

## Archivo y presentación

El reconocimiento histórico emite un acontecimiento causal con referencias y observaciones. Los fenómenos reutilizan el acontecimiento que ya produjo el motor. Antecedentes disponibles de obras y fantasmas se anclan. El hecho sobrenatural del motor, la narración del productor, la fuente conservada y la versión cultural se consultan por separado. La crónica muestra fecha, participantes y contexto. Un expediente sin original conservado puede mostrar las condiciones verificadas y la laguna documental.

En Atlas → Archivo histórico → Tipo → Mitos y leyendas se puede buscar, filtrar y paginar. Cada ficha enlaza la ciudad, evidencia, personaje, institución, obra y culturas correspondientes. El favorito usa el tipo `b` y el ID de fila. Desde una ficha urbana se abre el expediente y se puede enfocar la sede. El Cronista incluye hazañas y diferencia las apariciones sobrenaturales. El director presenta los fenómenos confirmados con etiqueta propia y prioriza hazañas cuando el usuario sigue la referencia.

## Modos y persistencia

Desactivado preserva productores previos. Sombra registra oportunidades y pagos observados en un estado lateral, sin acontecimientos, RNG adicional, efectos ni cambios de serial. Activo usa el mismo calendario de observación y registra hechos y mitos. El reconocimiento histórico sí puede mover `nextEid` y por ello cambiar el resultado futuro de un hash del Emperador. La misma configuración y semilla se reproducen, incluyendo el avance tras recarga. El formato del archivo permanece en 2 y el encabezado pasa a reglas 7 al activar mitología. Una partida V1 o V2 anterior carga sin inicializar leyendas históricas.
