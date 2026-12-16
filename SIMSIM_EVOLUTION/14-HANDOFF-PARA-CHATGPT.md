# 14 · Handoff autónomo para ChatGPT — Pixel Eras

Este documento permite evaluar el plan sin acceso al repositorio. Las rutas y funciones se citan como evidencia reproducible para un asistente con acceso posterior. **Pixel Eras** es el nombre del juego. Los nombres `SIMSIM_AUDIT` y `SIMSIM_EVOLUTION` identifican las carpetas de entregas. La fase actual termina con un plan: no se modificó motor, configuración ni guardados. No se autorizaron dependencias, implementación, refactorización ni operaciones destructivas.

## 1. Estado actual del juego

Pixel Eras es un simulador autónomo de civilizaciones y observación histórica, con intervención opcional por rol y Mano del Destino. El código base y HEAD coinciden en **ee5040962dc79c9a865f701a830216c01acbf961**. Es un sitio estático, sin compilador ni servidor de simulación. HTML carga 65 scripts JavaScript clásicos que comparten `PX`. `main.js` crea `GAME`, mundo, Canvas y motor. `Sim` contiene arrays históricos con IDs posicionales y auxiliares de activos, RNG, relaciones y territorio. Cinco escenarios y tamaños 128×96, 180×128, 256×180 y 340×240. El calendario del observador puede mostrar meses/semanas; la simulación avanza por años. `js/sim.js:274 stepPhases` contiene 13 fases: territorio → pertenencia y ciudades → Estado → personajes/fe/cultura → vecinos → diplomacia → guerras → ejércitos/viajes → regeneración periódica de rutas → comercio → paisaje → saga → teocracias/eventos/estadísticas/versión. Dos generadores pueden repartirse entre cuadros. La cadena de saga añade dinámicas por prototipos.

**Lo observado**: VM de Node 24.24.0, 62 de 65 scripts, mapas pequeños y sin UI de navegador. Continente semilla 42 al año 10.000: 1.579.012 habitantes, 78 ciudades vivas/240 registradas, 4 Estados vivos/867 históricos, 35.822 personajes/61 vivos, 1.339 guerras, 64.801 IDs de crónica y 18.013 entradas conservadas. Máximo top-1 registrado de 93,6 % de ciudades en año 9.998. Archipiélago 808 a 5.000: 420.506 habitantes y 662 guerras. Semillas continentales 42/43/44 a 1.000 produjeron 90/87/43 guerras y eras 2/3/2. Dos corridas coincidieron en huella de proyección a 100 y a 1.000. La simulación se guardó/cargó en memoria hasta 1.000, mismo estado proyectado y siguiente año. Tiempos 93,45 s a 5.000 y 282,65 s a 10.000 con procesos concurrentes, RSS final 526/565 MiB; no equivalen a un perfil de navegador ni a picos de memoria. El límite actual de mundo estándar es 10.000. Navegador, mapas grandes y guardado tardío permanecen pendientes.

## 2. Problemas vigentes y evidencia

| Prioridad | Observación o riesgo vigente | Evidencia de código |
|---|---|---|
| P0 | Cruzada marca traición intentada aun sin candidato o imperio con <4 ciudades y puede no salir. En prueba dirigida, año 500 en fase reina con plazo 193 y sin traidor. | `js/emperor.js:280 empBetrayal`, `:380 emperorStep`. |
| P0 | `c.coast || c.port` considera verdadero −1. Ciudad interior de 1.000 terminó en 980. | `js/modern.js:189 climateStep`, `js/sim.js:206 foundCity`. |
| P0 | Migración focal movió 20 de una cohorte de 5, conservando población total pero falseando mezcla. | `js/peoples.js:49 movePeople`. |
| P0 | Obsolescencia al cierre en 5.169 observaciones año-ciudad. Reconstrucción estatal antecede a altas, transferencias y fusiones. | `js/sim.js:274 stepPhases`, `:344 rebuildFactions`, `:594 transferCity`. Consecuencias de cada observación pendientes. |
| P0 | El formato V1 admite un contenedor sintético V999. Por lectura, una excepción de fase puede quedar atrapada por el catch general y siguiente cursor seguir; no se observó excepción en corridas base. | `js/save.js:116 loadBlob`, `js/main.js:331 frame`, `:366` avance. |
| P1 | Conurbación suma habitantes pero no pondera mezcla, y aplica selección de escuela/banco y reubicación parcial de activos. | `js/society.js:12 mergeCity`, `js/living.js:329 newArtifact`, `js/museums.js:29 museumStep`. |
| P1 | Una relación filial de once años al cierre. `addFamily` retrodata usando edad de un solo progenitor, fuente posible todavía sin atribuir. No se demostraron ciclos de parentesco en la muestra. | `js/sim.js:1037 addFamily`, `:172 newChar`, `js/lineage.js`. |
| P1 | El mundo de fondo se crea antes de las últimas extensiones. Cadenas de prototipo implícitas y campos escritos sin lectores, como `ashYears`. Referencias de crónica pueden apuntar a entrada podada. | `index.html:176`, `js/main.js:424`, `js/peoples.js:96`, `js/living.js:188`, `js/legends.js:207`, `js/sim.js:62`, `js/ui.js:485 pEvent`. |

## 3. Sistemas realmente profundos

La ciudad combina capacidad de cultivo, población, composición, explotación local, comercio, conquista, crónica y movilidad. La política combina territorio, gobernantes, guerras, títulos, legitimidad, deuda y esferas. La religión distingue fe oficial, popular y del gobernante, doctrina, misiones, conversión, reliquias y cismas. Las casas mercantiles otorgan préstamos, intervienen en elecciones, poseen derechos de puerto y pueden fundar Estados. La memoria cultural pesa en agravios y restauración. `js/economy.js:32 econStep`, `js/sim.js:605 updateFactions`, `js/titles.js`, `js/doctrine.js:190 popFaith`, `js/merchants.js:328 houseLend`, `js/memory.js:93 memOpinion`.

## 4. Sistemas de apariencia más profunda que sus efectos

Talasocracia es denominación cultural del régimen, aunque la cultura sí tiene efectos. La tetrarquía no simula cuatro controladores regionales simultáneos en la transición. Etapas de conocimiento derivan de invento, edad y era en lugar de cadenas independientes de producción. Algunas escuelas, bancos y academias son atributos o suceso, no actores con presupuesto. El mapa conocido no gobierna todas las decisiones estatales. Los logros de una figura inmortal a veces son relato. `js/ethos.js:15`, `js/govs.js:28 oddGovStep`, `js/knowledge.js:42 branchStage`, `js/figures.js:166`, `js/roleplay.js:182`, `js/emperor.js:179 empVisit`.

## 5. Mejores oportunidades emergentes

- Bloqueo → falta de grano → migración → minoría y memoria → presión por secesión o protección. El jugador puede seguir causa, pobladores e instituciones.
- Crédito → patrocinio político → cambios de legitimidad → política exterior → riesgo de nuevo crédito. Los Estados pueden diversificar en vez de expandir.
- Caída estatal → exilio institucional y custodia → continuidad de saber → futura restitución o reinvención. Un mismo archivo respalda arqueología y mitos.
- Hegemonía → sobreextensión y reacción externa → pactos, rebeliones o estabilidad. Las trayectorias pueden sostener imperios largos o producir recuperación.
- Anomalía regional → cosecha/producción → desplazamiento de núcleos → nueva geopolítica de rutas. `js/economy.js:21 harvestAt`, `js/peoples.js:141 refugeeStep`, `js/spheres.js:123 intervene`.

## 6. Propuestas con equivalentes existentes

`js/legends.js:176–193` ya tiene biblioteca perdida y civilización olvidada. `:92` registra paz de doscientos años. `:258` registra encuentro de semidioses. `js/living.js:473` da el epíteto “la Eterna” a una capital longeva. `js/memory.js:333 memoryStep` y `js/titles.js` ya permiten restauraciones. Los concilios de fe, cismas y culto tras muerte ya existen. Hay archivo de mapas, buscador, Atlas, genealogía, listas de fama, Director, coronas, conocimiento perdido y órdenes internacionales. Ampliar estos puntos con custodia, actor real, consecuencias y procedencia. El Último Emperador es un relato de legado del título o una variante del único arco imperial, nunca otra aparición del cargo único.

## 7. Propuestas que deben descartarse o esperar

Descartar duplicar bibliotecas, órdenes, moneda o casus belli mediante etiquetas aisladas; añadir un segundo Emperador único; dar éxito automático a un dios; simular individuos por toda la población, usar LLM como motor, reemplazar todo con otro framework o buscar estrategias para cada par de entidades por año. Posponer cambio de litoral permanente y mapa espacial hasta medir rutas y retorno narrativo. Evitar mantener un libro completo de cada evento menor o afirmar causas ausentes en V1. Una aparición sin autonomía ni consecuencia no justifica prioridad.

## 8. Mayor impacto narrativo

**Causalidad persistente + ficha de historia.** Extender `Sim.log(imp,type,parts,why)` mediante metadatos laterales por el mismo ID, sin cambiar `nextEid`, firmas de clientes ni texto. Ejemplo: la razón de una guerra apunta a reclamación y riesgo registrado; un bloqueo enlaza déficit real de mercado; una migración enlaza hambre y cambios en barrios. Una versión religiosa atribuye el mismo episodio a una profecía. La ficha separa qué hizo el motor de qué dijeron actores y cronistas. Mostrar huecos al cargar V1. `js/sim.js:62`, `js/events.js:52`, `js/ui.js:485`, `js/legends.js:356`.

## 9. Mayor impacto computacional

**Índices activos y archivo histórico paginado basados en perfil.** En el último año de la corrida larga, un lector que necesita solo vivos puede mirar 61 personas frente a 35.822 registros. Luego medir A*, territorio, coste de escritura y Canvas por separado. Mantener índices reconstruibles por ID, orden de iteración y compatibilidad semántica. En causalidad, una configuración objetivo de 15 % de anclas, 85 % resumido, seis postings por hecho y cabecera de 40 bytes estima **12,13 MiB crudos incrementales** para 64.801 IDs. Es hipótesis de diseño, no medición gzip; piloto con presupuesto objetivo de 5 MiB comprimidos. No reconstruir mapas completos cada año; el overlay enorme de 330 regiones y 12 campos de 4 bytes pesa 15.840 bytes antes de estructuras JS.

## 10. Qué puede romper partidas

| Cambio | Riesgo y manejo |
|---|---|
| RNG, orden de wrappers y `nextEid` | Mismo seed puede divergir; no consumir azar para métricas, ni generar logs solo para el lateral. Medir coincidencia de proyección donde el comportamiento deba ser idéntico. |
| Identidades/propiedad/linaje | IDs son posicionales. No compactar arrays de personas, ciudades o Estados. Restaurar derivadas. Datos biográficos incompatibles se marcan, no se inventan correcciones. |
| Custodia e instituciones | Migrar IDs una vez, conservar entidad canónica y nunca duplicar activos/deudas/bonificaciones. |
| Formato de partida y topología | `save.js` codifica el grafo, Maps, Sets y tipados; gzip en `.pxe` e IndexedDB. Separar esquema y versión de reglas. Leer V1 desde copia y rechazar futuro. Terreno derivado necesita versiones y cachés regenerables. |
| Año parcial | No guardar tras excepción crítica ni reintentar una mutación a medio aplicar. Ofrecer checkpoint previo. |

## 11. Arquitectura recomendada

Conservar aplicación estática y `Sim`. Separar instalación, construcción y UI. Usar un ejecutor anual con registro explícito de sistemas (`id, phase, after, before, run`), orden declarado y adaptador para un wrapper por vez. Estado canónico mutable con comandos cortos y validación; índices activos en orden determinista y archivo histórico por IDs. Las fases tienen commit y origen claro del error. Mantener capa de lectura compatible para UI. Tras medir, decidir si Worker o render por lotes compensa transferencia de datos. Una reescritura total tiene alto riesgo sobre el determinismo y la carga.

## 12. Qué implementar primero y prioridades

| Prioridad | Contenido | Condición de avance |
|---|---|---|
| P0 | QA-01, F-02, F-01, F-04, F-03, F-09, F-10 | Reproducir y cerrar fallos, versión segura del mundo y guardado. |
| P1 | F-05–F-08, F-11–F-14, R-01, H-01/H-02, O-01, QA-02 | Testear continuidad urbana/histórica, lograr primer arco navegable y perfil real. |
| P2 | S-01/S-02, I-01/I-02, pequeños cambios ambientales, archivo y Director, instrumentación mítica | Medir decisiones reales, coste y desenlaces, sin duplicar mecanismos. |
| P3 | Futuros extendidos, topología, espacio e instituciones adicionales | Validar beneficio narrativo, dependencia y presupuesto con decisión del creador. |

Camino crítico: **QA-01 → F-09 → F-14 → H-01 → H-02 → O-01**. F-10 y F-03 deben estar listos para entregar la ficha causal; F-11 habilita extender `log` con seguridad. Pilotos de estrategias y archivos se aíslan por bandera cuando corresponde.

## 13. Decisiones personales del creador

Cerrar la Cruzada sin traidor, umbral de parentesco y tratamiento de filiación atribuida, política de minorías, cuándo un gremio o partido merece agencia, verdad pública frente a vista omnisciente, cantidad de archivo, alcance de la cámara, permitir hegemonías duraderas, introducción de ramas futuras y migración litoral/espacial, soporte de versiones de reglas y si quiere horizonte oficial más allá del actual. Recomendación inicial: preservar libertad del observador y permitir fracaso y recuperación, antes de añadir nuevos tipos.

## 14. Ideas surgidas del código

Usar instituciones supervivientes como canales reales de evidencia cuando se redescubre saber; transformar “ciudad eterna” de epíteto en saldo de continuidad con pérdidas posibles; ligar migración ambiental a pretensiones y a crédito en regiones de llegada; usar una vieja victoria que se torna leyenda como fuente atribuida de decisión futura; crear un relato verificable de sucesores vía título, cultura e instituciones sin renombrar una entidad extinta. Todos aprovechan productores y consumidores existentes.

## 15. Funciones adicionales que merecen revisión

- **Cartografía de incertidumbre**, distinguir frontera registrada, inferida y desconocida, y comparar mapas según información de cada potencia.
- **Continuidad de testimonio**, cuándo dos fuentes se copian entre ellas y por qué no son dos evidencias independientes.
- **Resiliencia institucional**, medir continuidad de sede, caja y personal durante varias soberanías.
- **Reproducción de una decisión**, vista para diagnóstico que restaure un checkpoint aislado, muestre candidatos y cambie una sola entrada. La historia principal se conserva.
- **Recuerdos de larga duración con evidencia**, seguir mito → ley → inversión → cambio de régimen sin convertir relato en verdad.
- **Escenarios de observación**, comenzar a observar un mundo avanzado desde un checkpoint publicable con preguntas de exploración, sin otorgar al usuario control obligatorio.

## Primeras diez tareas, en orden exacto

| Orden | Tarea | Dependencias | Criterio de aceptación |
|---:|---|---|---|
| 1 | QA-01 · Runner y fixtures | Ninguna | Proyección 42 en años 100/1.000 reproducible y reporte con semilla, año y fase ante fallo. |
| 2 | F-02 · Predicado costero | QA-01 | Interior con puerto −1 no pierde población; costa elegible sí y el contador distingue pérdida de movimiento. |
| 3 | F-01 · Cruzada con desenlace | QA-01 | Caso con candidato válido y caso sin candidato terminan conforme a reglas; no hay guerra ni culto duplicado. |
| 4 | F-04 · Saldo por cohorte | QA-01 | En el caso 20 solicitado de cohorte 5 se mueve como máximo 5, con saldo por cohorte y total de origen/destino. |
| 5 | F-03 · Índice de propiedad | QA-01 | Captura, abandono, fundación y fusión cuadran en el cierre; lectores intra-anuales usan revisión declarada. |
| 6 | F-05 · Mezcla en fusión urbana | F-04, F-03 | Sellar la mezcla ponderada de ambas ciudades, conservar habitantes hasta compactación explícita y enlazar el ID absorbido. |
| 7 | F-07 · Ventana de nacimiento | QA-01 | Niño creado solo cuando ambos padres cumplen condiciones y dejar diagnóstico de anomalías antiguas. |
| 8 | F-08 · Vínculos genealógicos | F-07 | Casas/parejas/herederos consultables sin ciclos ni duplicados nuevos; no modificar sucesiones ya ocurridas. |
| 9 | F-09 · Versión y copia segura | QA-01 | V1 válido reanuda, V999 y archivo corrupto fallan de forma controlada y los archivos originales quedan intactos. |
| 10 | F-10 · Fallo y checkpoint | QA-01, F-09 | Un fallo inyectado en un iterador se distingue de un fallo visual; el año parcial se detiene y el último guardado válido queda disponible. |
