# SimSim · Auditoría del universo y la simulación

**Base** `ee50409` · **Fecha** 15 de diciembre de 2026 · **Fase** Investigación y planificación preliminar

SimSim, presentado como **Pixel Eras** en el repositorio, ya simula un mundo autónomo con retroalimentación entre población, territorio, economía, política, guerra, cultura y personajes. Una corrida continental llegó al año 10.000 con 4 Estados activos, 78 ciudades vivas, 1.339 guerras históricas y 35.822 personajes registrados. La misma semilla produjo la misma huella de estado al año 1.000 en dos ejecuciones independientes; otras semillas divergieron bajo condiciones equivalentes. El resultado acredita continuidad y variación agregada en mundos pequeños. La diversidad de historias a largo plazo aún requiere medir repetición, permanencia y causalidad. [Resultados](05-pruebas.md)

## Hallazgos que cambian las prioridades

| Prioridad | Hallazgo y efecto | Evidencia |
|---|---|---|
| P0 | **La Gran Unificación puede quedarse sin desenlace.** La traición se da por intentada incluso sin candidato o sin cuatro ciudades. La semilla dirigida conservó al soberano en fase de conquista hasta el año 500, con plazo de activación 193. La bonificación militar imperial puede prolongarse fuera del arco diseñado. | [Rama](../js/emperor.js#L280) · [Resultado](prueba-42-500-cruzada.json) |
| P0 | **Una tragedia costera también reduce población interior.** El índice de puerto usa −1 como ausencia y la condición de clima lo interpreta como verdadero. La ciudad interior del ensayo perdió el 2 % de sus habitantes. La variable de pérdidas no reasienta personas. | [Clima](../js/modern.js#L189) · [Resultado](prueba-focal.json) |
| P1 | **La propiedad puede quedar incoherente al cierre del año.** El propietario directo y el índice de ciudades se actualizan en fases distintas. Hubo 5.169 observaciones año-ciudad en la trayectoria de 10.000 años, con potencial para contaminar recuentos y decisiones de ese año. | [Fases](../js/sim.js#L274) · [Traslado](../js/sim.js#L594) · [Resultado](prueba-42-10000.json) |
| P1 | **La ciudad absorbida pierde parte de su continuidad.** Conserva enlace y habitantes en total. La mezcla de culturas de la receptora no incorpora la absorbida y solo se conserva una escuela o banco operativo bajo el atributo del destino. Los artefactos y museos tienen referencias propias sin migración general en el método. | [Fusión](../js/society.js#L12) · [Resultado](prueba-focal.json) |
| P1 | **El método de migración puede transferir más que la cohorte especificada.** Una solicitud focal de veinte movió veinte desde un grupo de cinco; el total mundial se conservó y la composición se distorsionó. El caso utiliza deliberadamente una solicitud superior a la cohorte. | [Método](../js/peoples.js#L49) · [Resultado](prueba-focal.json) |
| P1 | **El árbol retiene parentescos antiguos, con una anomalía cronológica.** Se observó un vínculo filial cuya diferencia de nacimiento era 11 años. El motor de altas familiares retroactivas requiere validar la edad de ambos padres. Sin atribución de ese caso a un productor concreto. | [Alta de familia](../js/sim.js#L1037) · [Resultado](prueba-42-10000.json) |
| P1 | **La crónica explica hechos de manera desigual.** Graba IDs, entidades y texto causal opcional, conserva relatos rivales, pero poda registros y carece de un grafo causal universal. El contador llegó a 64.801 y quedaron 18.013 entradas. Los mapas históricos se limitaron a 400. | [Log](../js/sim.js#L62) · [Mapas](../js/mapview.js#L126) · [Resultado](prueba-42-10000.json) |
| P2 | **Guardar y reanudar funcionó en memoria hasta el año 1.000.** La versión del contenedor se escribe y no se valida, como demostró la aceptación de la versión sintética 999. El navegador y la compatibilidad histórica quedan pendientes. | [Carga](../js/save.js#L116) · [Resultado](prueba-focal.json) |
| P2 | **Varias capas aparentan mayor autonomía de la que tienen.** La tetrarquía no reparte control efectivo en cuatro; la Talasocracia es denominación cultural; las etapas de rama derivan de inventos/era. Casas mercantes sí acumulan patrimonio y ejercen poder. Algunos desastres escriben `ashYears` sin consumidor localizado. | [Inventario](02-inventario.md) · [Interacciones](03-interacciones.md) |

## Qué conviene preservar

- La geografía restringe trayectorias: el terreno y las costas condicionan caminos, tolerancia a déficits, defensa, expansión y saber. El sistema de cosecha, mercado y hambruna convierte el mapa en una fuente de historia. [Matriz](03-interacciones.md)
- Los mismos módulos pueden sostener historias de observación sin órdenes del usuario. Las ambiciones, el crédito mercantil, la memoria colectiva, la mezcla de población y los episodios míticos ya producen consecuencias políticas y narrativas. [Inventario](02-inventario.md)
- La interfaz está orientada a observar y reencontrar historias. Mapa, Atlas, búsqueda, cronología, enlaces y seguimiento dan rutas complementarias para explorar. El principal límite de “¿por qué ocurrió?” está en la estructura de datos y la supervivencia del archivo. La experiencia visual, rendimiento interactivo y accesibilidad quedan sin evaluación directa en navegador. [Arquitectura](01-arquitectura.md)

## Secuencia preliminar para una fase posterior

1. **Cerrar reglas e invariantes.** Cubrir con escenarios reproducibles los finales míticos, conservación de población por cohorte, localización de clima, continuidad de instituciones, integridad de parentescos y convivencia anual entre relaciones de propiedad. Definir qué valores deben ser correctos dentro de la fase o al cierre y cuáles pueden calcularse de forma diferida. Criterio de salida: casos focales resueltos y estabilidad de controles de varios miles de años.
2. **Registrar causas, actores y efectos.** En puntos de alta ganancia (guerra/paz, migración, crisis y cambio de régimen) incorporar IDs causales y señales de decisión, con retención de hechos ancla y compatibilidad de guardado. Criterio de salida: explicar una cascada real desde el desencadenante hasta sus consecuencias, incluso después de podar la crónica menor.
3. **Medir variedad y rendimiento juntos.** Medir exposición real de eventos, concentración política, edad tecnológica, duración de regímenes, secuencias narrativas recurrentes, integridad y tiempo por fase. Repetir varios tamaños y semillas, incluyendo guardados tardíos. Criterio de salida: distinguir por métricas cambios de escala, estancamiento, divergencia y patrones raros.
4. **Profundizar donde ya hay conexión.** Empezar por decisiones multianuales de Estados, continuidad institucional y canales de resiliencia. Reutilizar vecinos, memoria, comercio y presupuesto, con evaluación espaciada. Criterio de salida: estrategias observables con explicaciones y diferencias persistentes, dentro de un presupuesto medido.

## Documentos y evidencia

- [Arquitectura y ciclo anual](01-arquitectura.md) · diagramas, estructura, ejecución, estado, entrada, RNG, interfaz, persistencia y fallos.
- [Inventario del universo](02-inventario.md) · sistemas A–Q, genealogía, absorciones, instituciones y gobiernos.
- [Matriz de interacción](03-interacciones.md) · origen, destino, condiciones, efectos, intensidad, duración, estados, ciclos causales, decisiones y emergencia.
- [Probabilidades y mitología](04-probabilidades.md) · tasas y exposición, cadencias, enfriamientos, rarezas, semidioses y Emperador.
- [Experimentos y límites](05-pruebas.md) · método, controles, resultados y salidas JSON reproducibles.
- [Registro de cobertura](06-cobertura.md) · 65 scripts, raíces del HTML y orden de redefiniciones. [Cadencias](cadencias.tsv) · [Operaciones de azar](azar.tsv).

La revisión combina un índice estático de todo el JavaScript, lectura focal de las principales rutas y ejecución de los subsistemas en el motor aislado. El registro léxico de probabilidades no equivale a una distribución empírica de todos los sucesos. Las pruebas son muestra de trayectorias, con una semilla a 10.000 años. El cambio de trabajo se limita a `SIMSIM_AUDIT/`.
