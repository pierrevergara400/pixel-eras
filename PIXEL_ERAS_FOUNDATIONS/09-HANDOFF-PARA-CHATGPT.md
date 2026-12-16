# 09 · Handoff para ChatGPT — Pixel Eras

**Pixel Eras** es un universo autónomo de observación histórica. Base antes de Foundations: `ee5040962dc79c9a865f701a830216c01acbf961`. Se trabajó en el checkout compartido, sin cambios remotos ni partidas personales. Las fases previas siguen documentadas en `SIMSIM_AUDIT` y `SIMSIM_EVOLUTION`. Esta entrega pone en código los dos paquetes de Foundations y un laboratorio Node; no inicia expansiones.

## Implementación entregada

| ID | Entrada concreta y decisión |
|---|---|
| QA-01 y QA-02 | [tools/engine.cjs](../tools/engine.cjs) y [test/foundations.test.cjs](../test/foundations.test.cjs) trabajan con el motor y fixtures; [browser-smoke.cjs](../test/browser-smoke.cjs) usa Edge y perfil separado. Se reprodujeron las huellas 42/100 y 42/1.000 antes de cambiar reglas. |
| F-02/F-13 | [modern.climateStep](../js/modern.js#L189) distingue costa válida y mortalidad. [economy.harvestAt](../js/economy.js#L21) consume ceniza regional o global como peso del lustro. |
| F-01 | [emperor.crusade](../js/emperor.js#L280) separa intentos, secesión, guerra activa, paz/victoria/derrota y cierre político. La variante puede abandonar viva la unificación y mantener una corona ordinaria. Preserva unicidad y tasa natural. |
| F-04/F-05/F-06 | [peoples](../js/peoples.js#L30) conserva pares cultura/fe, y registra compactación. Nómadas conservan cabezas en tránsito. [society.mergeCity](../js/society.js#L48) pondera habitantes y registra procedencia/sedes, distingue activo e histórico y conserva ciudad sucesora. |
| F-03 | [sim.reconcileCityOwners](../js/sim.js#L529) declara autoridad de dueño y vida en la ciudad. Reconcilia activos en barreras y conserva orden por ID. |
| F-07/F-08 | [sim.js](../js/sim.js) valida ventana de nacimiento de ambos progenitores, distingue filiaciones, valida matrimonio nuevo y reporta genealogía legada sin reescritura. Edad ordinaria 18 configurable. |
| F-09/F-10 | [save.js](../js/save.js#L120) lee V1/V2, rechaza versiones desconocidas y guarda el mismo grafo. [sim.advanceYear](../js/sim.js#L415) comparte cursor con [main.js](../js/main.js), no confirma una fase fallida y soporta recuperar un checkpoint anterior. |
| F-11/F-12 | [PX.extendSaga](../js/sim.js#L1922) migra cronista y museo preservando la cadena. Mundo inicial espera registro de scripts y usa la misma fábrica que el modal. |
| R-01 y Laboratory | [tools/laboratory.cjs](../tools/laboratory.cjs) parametriza semillas, escala, horizonte, ensayos, JSON/CSV, perfiles, memoria y comparación. Separar dirigidos de naturales. |

## Resultados y lectura

Los escenarios pequeños, el tamaño mediano y los ensayos dirigidos están en el [registro de pruebas](02-RESULTADOS-DE-PRUEBAS.md). Las huellas actuales difieren de la base debido a requisitos intencionales: edad de progenitores, reconciliación de ciudades, flujo de población, límite de Cruzada y ceniza. Como el PRNG es compartido y el Emperador usa un hash con el serial de crónica, una divergencia temprana cambia eventos posteriores aunque la tasa natural sea idéntica. Usar [comparación](03-COMPARACION-CON-LINEA-BASE.md) para resultados emparejados y [rendimiento](04-RENDIMIENTO.md) para coste por fase. Las pruebas no acreditan la frecuencia de rarezas ni toda la compatibilidad histórica.

El smoke con Edge verificó mundo inicial/modal equivalentes, ranura real de IndexedDB en origen separado, carga V1 y reanudación, error visual recuperable, fallo de motor bloqueante y recuperación de checkpoint. No hay acceso a partidas personales en navegador ni laboratorio. Persistencia tardía del laboratorio es gzip en memoria. [JSON del navegador](navegador.json)

## Causalidad y oportunidades siguientes

- Primero aprovechar [anclas](../js/sim.js#L77), IDs ya existentes y estadísticas de retención. Añadir anotaciones de guerra/paz sin incrementar `nextEid`. Decidir quién confirma anotaciones después de una fase sana y cómo reanudar desde checkpoint sin reutilizar evidencia inválida.
- La compacción de minorías es una transformación de datos, no una desaparición de habitantes. En los relatos de migración distinguir registros medidos, hábitat, familias en tránsito y fuentes incompletas.
- La conurbación conserva huellas de custodia y sede; una biblioteca trasladada puede ser ejemplo de una futura narrativa de patrimonio. Una traición rechazada puede dejar una secesión real y final sin muerte, útil para probar relatos divergentes.
- Siguiente orden sugerido: inventariar referencias no ancladas y catches locales, probar carga tardía en navegador, instrumentar productor piloto de causa de guerra y consumo de la ficha; decidir retención antes de ampliar registro. [Puertas pendientes](06-PROBLEMAS-PENDIENTES.md)
- Revisar propuestas anteriores que daban una muerte de Cruzada por fecha, trataban “desplazado” como resta o exigían reescribir mezclas pasadas. No atribuir las nuevas divergencias a un único parche sin controles contrafactuales. Las insuficiencias de archivo V1 y la cronología legada permanecen visibles.
