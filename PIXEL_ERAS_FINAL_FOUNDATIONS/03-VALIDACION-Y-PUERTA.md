# Validación y puerta de entrada

## Pruebas y partidas naturales

La suite de Node superó 122 pruebas. Cubre asignación, energía, procedencia, depósitos, treguas, traducciones por contacto, tratados diferidos, sucesión de varias coronas y reconocimientos con evidencia. Brave superó 67 comprobaciones, entre ellas la carga del guardado V1, IndexedDB y la ficha laboral y energética. Una continuación de control cargó en el año 100 y reprodujo las huellas en el 130. [Suite dirigida](../test/final-foundations.test.cjs) · [Suite completa](suite-verificada.txt) · [Brave](interfaz-final.json) · [Vista de ciudad](captura-foundations-ciudad.png) · [Continuación de control](continuacion-corta.json)

Las tres semillas de 1.000 años y las dos corridas de 5.000 años verificaron balances y referencias y reprodujeron el año siguiente tras guardar y cargar. En cada informe, los contadores de exposición son consultas o pulsos. Una misma persona o guerra puede aparecer en varios pulsos. La atribución de colonos, conurbaciones y desastres reprodujo las tres huellas de simulación, productores y mundo físico en cada semilla de 1.000 años. [Semillas de 1.000 años](semillas-final-1000.json) · [Continente de 5.000 años](continente-5000.json) · [Archipiélago de 5.000 años](archipielago-5000.json)

El archipiélago observó un tratado técnico, una mediación y 46 depósitos mercantiles. Los balances registraron 44 reembolsos y dos impagos. El continente observó dos tratados técnicos. Ambas partidas registraron cero mentorías y cero créditos bancarios finalistas. En sus 310 solicitudes válidas de crédito, 305 carecían de banco local capitalizado y cinco alcanzaron el límite de deuda. Los informes de reglas 11 distinguen los depósitos de los préstamos para obras.

Una primera trayectoria de reglas 11 llegó a 10.000 años sin errores, diferencias de balance ni vacancias al cierre. Verificó 512.926 traslados y 73 conurbaciones. Capitalizó 217 bancos y pagó cuatro préstamos para obras. De 13 depósitos mercantiles se reembolsaron los 13. Se registraron 52.197 comunidades por combinación de origen, cultura, religión, causa y destino, y 208.504 personas equivalentes retornadas. En esa semilla no aparecieron mentorías, mediaciones ni tratados técnicos. [Primera corrida larga](continente-10000.json)

### Corrida final y continuación

Con la corrección de doble titularidad, el Continente de semilla 42 llegó a 10.000 años sin errores del motor, vacancias al cierre ni infracciones de los balances comprobados. Se verificaron 441.219 traslados y 81 conurbaciones. Tras guardar y cargar, la partida original y la cargada avanzaron al año 10.030 y conservaron las mismas huellas de simulación, productores, estado físico y datos de The Final Foundations.

El diagnóstico muestral encontró 37 observaciones de mandos de ejército con titular no vivo y 104 observaciones de responsables institucionales fallecidos o ausentes. Son referencias para revisar durante los relevos de mando, no vacancias de soberanía. La trayectoria final capitalizó 193 bancos y registró una mentoría y una mediación antes del guardado. Los contadores de exposición de ese informe abarcan también la continuación instrumentada de la partida original. [Informe final](continente-final-10000.json) · [Comparación en CSV](metricas.csv)

### Historias emergentes

- En Continente, semilla 17, el soberano 839 perdió su Estado en 363. Su hijo 915 restauró una corona en 392. Los reconocimientos conservan los hechos 465 y 530 de la crónica.
- En el Archipiélago, el titular 1453 se exilió en 750. Su hijo 1455 obtuvo la restauración en 787. Esa partida también produjo una mediación y una Gran Restauración que pueden rastrearse por sus IDs de acontecimiento.

### Crecimiento histórico medido

| Corrida | Personas vivas / registradas | Registros causales | Capturas cartográficas | Guardado gzip |
|--|--:|--:|--:|--:|
| Reglas 11, Archipiélago de 5.000 años | 72 / 22.037 | 7.549 | 200 | 5.675.182 bytes |
| Reglas 11, Continente de 5.000 años | 103 / 22.137 | 10.643 | 200 | 7.586.729 bytes |
| Reglas 10, Continente de 10.000 años | 86 / 45.211 | 27.344 | 400 | — |
| Reglas 11, primera corrida de 10.000 años | 85 / 41.505 | 25.691 | 400 | 14.355.114 bytes |

La primera corrida larga de reglas 11 tardó 616,83 s de simulación, 18,56 s de guardado y 7,55 s de carga. El diagnóstico de reglas 10 tardó 584,60 s. Corresponden a trayectorias distintas y se solaparon parcialmente con otras corridas. La comparación aislada y equivalente está en el [perfil de 1.000 años](01-PERFIL-Y-DIAGNOSTICO.md).

La corrida final tardó 504,55 s. De ese tiempo, Saga acumuló 137,08 s, rutas 115,16 s, personajes 41,71 s y el pulso económico 33,17 s dentro de Saga. El guardado comprimido ocupó 14.515.559 bytes y tardó 13,25 s. La carga tardó 4,84 s. La trayectoria y la concurrencia cambiaron entre corridas, por lo que el menor tiempo total no se atribuye al índice bancario.

## Evaluación

| Dependencia | Estado | Condición técnica |
|--|--|--|
| Economía laboral | Preparada con limitaciones | Una fuerza de trabajo y ocho sectores. La estructura de edades y la participación son estimaciones. |
| Energía | Bloqueante | El piloto local ya afecta manufacturas. Faltan abastecimiento transportado, redes e infraestructura que enlacen productores y consumidores. |
| Producción industrial | Preparada con limitaciones | Fabricación ligada a insumos, trabajo y capacidad energética local. Faltan cadenas industriales de varios pasos. |
| Ciencia | Preparada con limitaciones | Escuelas, fondos, capacidad de investigación y descubrimientos trazables. Faltan mejora y transmisión verificable de más técnicas. |
| Conocimiento documental | Preparada con limitaciones | Autor, primer descubrimiento, obra, ejemplar, custodia, traducción y recuperación enlazados. La exposición depende de habilitación institucional. |
| Salud y demografía | Bloqueante | El censo urbano separa contribuciones y residual. Falta determinar nacimientos y muertes brutos y comprobar continuidad de la población en tránsito. |
| Instituciones financieras | Preparada con limitaciones | Bancos con depósitos y crédito finalista. Los fondos externos y los impagos tienen contrapartidas. Falta intermediación a escala superior. |
| Autonomía política | Preparada con limitaciones | Mandato, regencia, sucesión y acuerdos consumen autoridades existentes. Faltan gobierno regional estable y pilotos de otros cuerpos políticos. |
| Infraestructura | Preparada con limitaciones | Obras con materiales, trabajo, financiación y mantenimiento. Faltan consumidores que justifiquen hospitales y redes de abastecimiento. |
| Rendimiento | Bloqueante | La comparación pequeña verifica equivalencia. Quedan por aislar los cuellos de botella de rutas, población e historial a escala larga. |
| Persistencia | Preparada | Guardados versionados, carga del fixture V1 y continuidad comprobada de reglas 10 y 11. |
| Experiencia del Observador | Preparada con limitaciones | Inspección y relaciones causales utilizables. Falta seguimiento de comunidades, redes y proyectos científicos como entidades persistentes. |

**Recomendación técnica · Todavía bloqueado.** Los problemas de energía distribuida, demografía bruta y rendimiento largo afectan a los productores que necesitaría la siguiente expansión. El cierre de los acontecimientos secundarios puede hacerse en paralelo dentro de las reglas actuales.

## Handoff para ChatGPT

Usar `--final-foundations` para reglas 11 y `--human-age` para reproducir reglas 10. `--profile-human`, `--exposure` y `--political-audit` controlan mediciones independientes. Mantener la misma semilla y opciones al verificar una optimización. Ejecutar los perfiles de comparación secuencialmente. Las corridas de aceptación largas y las pruebas de interfaz tienen cargas distintas y se identifican en sus informes.

Las siguientes iteraciones deberían ampliar la atribución de población por productor, añadir energía transportable dentro del mercado de bienes, y usar los contadores de exposición para investigar crédito y mentoría antes de ajustar condiciones. [Código de autoridades](../js/final-foundations.js) · [Auditoría](../tools/foundations-audit.cjs) · [Laboratorio](../tools/laboratory.cjs)

```powershell
node --test test/*.test.cjs
node tools/laboratory.cjs --final-foundations --scenario continente --size pequeno --seed 42 --years 10000 --strategy active --institutions active --institution-families house,school,museum,organization --environment active --works active --mythology active --audit-invariants --political-audit --profile-human --exposure --save --resume-years 30 --json repeticion-reglas11.json
```
