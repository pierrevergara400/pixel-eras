# 12 · Backlog priorizado

P0 protege integridad y ejecución. P1 completa correcciones o habilita el primer valor narrativo. P2 profundiza sistemas medibles. P3 abre hipótesis sujetas a alcance. La complejidad relativa refleja productores y contratos implicados. Las reversiones preservan la evidencia y las copias de origen de las partidas; no implican degradar silenciosamente un archivo ya migrado. [Camino crítico](11-ROADMAP-MAESTRO.md)

## P0

### QA-01 · Línea base permanente

- **Descripción.** Convertir fixtures de semillas y casos focales en pruebas del ciclo real. **Problema u oportunidad.** El ejecutor de auditoría es aislado y temporal. [Evidencia](../SIMSIM_AUDIT/experimento.cjs)
- **Archivos afectados.** test/ propuesto, js/sim.js. **Dependencias.** Ninguna. **Prioridad / complejidad.** P0 / media.
- **Beneficio esperado.** Detecta divergencias y aporta diagnósticos reproducibles. **Coste computacional esperado.** Solo pruebas, escalonar CI.
- **Riesgo de regresión.** Diferencias de hooks entre runner y navegador. **Compatibilidad.** Sin cambios de formato.
- **Pruebas necesarias.** Huellas 42 en años 100 y 1.000, error inyectado. **Aceptación.** Repite la proyección auditada y emite semilla, año y fase ante fallos.
- **Reversión.** Retirar el gate de equivalencia si el runner omite un hook de motor.

### F-02 · Máscara litoral correcta

- **Descripción.** Aplicar el pulso por costa válida y distinguir pérdida de evacuación. **Problema u oportunidad.** El sentinel −1 se evalúa verdadero y el interior sufre daños. [Evidencia](../js/modern.js#L189)
- **Archivos afectados.** js/modern.js, js/sim.js. **Dependencias.** QA-01. **Prioridad / complejidad.** P0 / baja.
- **Beneficio esperado.** Daño geográfico representativo. **Coste computacional esperado.** Mismo recorrido de ciudades.
- **Riesgo de regresión.** Cambia la población futura de la semilla. **Compatibilidad.** No reescribir pérdidas pasadas; representar costa faltante desde terreno.
- **Pruebas necesarias.** Interior con −1, costa con 0, costa sin puerto, ciudad muerta. **Aceptación.** Solo ciudades litorales elegibles sufren el pulso.
- **Reversión.** Retirar el predicado modificado si la prueba de geometría falla y preservar el caso.

### F-01 · Salida de la Cruzada

- **Descripción.** Separar intento, guerra activa y final; aplicar desenlace al agotar plazo. **Problema u oportunidad.** Un falso intento impide que la traición vuelva a evaluarse. [Evidencia](../js/emperor.js#L280)
- **Archivos afectados.** js/emperor.js, js/sim.js. **Dependencias.** QA-01. **Prioridad / complejidad.** P0 / media.
- **Beneficio esperado.** Arco finito con derrota posible. **Coste computacional esperado.** Comprobación anual O(1) salvo apertura de guerra.
- **Riesgo de regresión.** Doble final o ID de guerra equivocado. **Compatibilidad.** Interpretar partidas bloqueadas con marca antigua; conservar finales válidos.
- **Pruebas necesarias.** 1/3/4 ciudades, favorito muerto, guerra rechazada, victoria de cada bando. **Aceptación.** Un final como máximo; sin candidato cierra a más tardar en el plazo absoluto acordado.
- **Reversión.** Suspender migrador de Cruzada si duplica culto o desenlace; recuperar copia.

### F-04 · Saldo exacto por cohorte

- **Descripción.** Calcular y trasladar solo la población retirada para la cultura y fe elegidas. **Problema u oportunidad.** El tope cultural permite exceder una cohorte religiosa menor. [Evidencia](../js/peoples.js#L49)
- **Archivos afectados.** js/peoples.js, js/coin.js (seguimiento). **Dependencias.** QA-01. **Prioridad / complejidad.** P0 / baja.
- **Beneficio esperado.** Conservación física y mezcla consistente. **Coste computacional esperado.** O(grupos de origen y destino), hoy acotados.
- **Riesgo de regresión.** Cambios futuros en asimilación y redondeos. **Compatibilidad.** Preservar movimientos históricos; usar contrato a partir de la corrección.
- **Pruebas necesarias.** Pedir 20 de una cohorte de 5 y mezclar fes sin filtro. **Aceptación.** La transferencia queda ≤5 y ambas ciudades cuadran antes de compactación.
- **Reversión.** Retirar el productor nuevo si el balance no cierra; mantener fixtures.

### F-03 · Propiedad coherente en barreras

- **Descripción.** Inventariar escritores, registrar afectados y reconciliar índices en orden estable. **Problema u oportunidad.** Hay divergencia anual entre dueño directo y lista estatal. [Evidencia](../js/sim.js#L344)
- **Archivos afectados.** js/sim.js, js/society.js, js/polities.js, js/warfare.js. **Dependencias.** QA-01. **Prioridad / complejidad.** P0 / alta.
- **Beneficio esperado.** Mejores recuentos y decisiones de Estado. **Coste computacional esperado.** O(afectados) en barreras, sin Dijkstra por captura.
- **Riesgo de regresión.** Lecturas en la misma fase, alias y orden RNG. **Compatibilidad.** Reconstruir índice de V1 desde autoridad canónica.
- **Pruebas necesarias.** Fundación, muerte, conquista, secesión, fusión y estado en exilio. **Aceptación.** Cero discrepancias al cierre; todo lector crítico usa la revisión acordada.
- **Reversión.** Volver a reconciliación en barrera por escaneo de referencia si falta un escritor.

### F-09 · Validar y versionar partidas

- **Descripción.** Validar copia del contenedor, admitir V1 y rechazar número futuro. **Problema u oportunidad.** El lector actual acepta una versión sintética 999. [Evidencia](../js/save.js#L116)
- **Archivos afectados.** js/save.js, js/main.js. **Dependencias.** QA-01. **Prioridad / complejidad.** P0 / media.
- **Beneficio esperado.** Base fiable para migraciones y recuperación. **Coste computacional esperado.** Validación lineal al cargar, medir picos.
- **Riesgo de regresión.** Rechazar legados ambiguos cuya procedencia no se conoce. **Compatibilidad.** Leer V1 y guardar copia antes de escribir V2.
- **Pruebas necesarias.** V1, V999, gzip corrupto, Map/Set, referencias y año siguiente. **Aceptación.** V1 reanuda; versión desconocida conserva exportable y emite error claro.
- **Reversión.** Desactivar escritor nuevo si la migración o reanudación válida falla.

### F-10 · Fase fallida con recuperación

- **Descripción.** Confirmar cursor tras fase y clasificar error de motor o UI; impedir guardado parcial. **Problema u oportunidad.** El incremento previo del cursor y el catch de cuadro pueden omitir una fase. [Evidencia](../js/main.js#L331)
- **Archivos afectados.** js/main.js, js/sim.js, js/save.js. **Dependencias.** QA-01, F-09. **Prioridad / complejidad.** P0 / alta.
- **Beneficio esperado.** Protege integridad anual y último checkpoint bueno. **Coste computacional esperado.** Estado O(1) por fase sin error.
- **Riesgo de regresión.** Pausa y autoguardado durante generadores. **Compatibilidad.** Cargar V1 completo; no serializar fase fallida.
- **Pruebas necesarias.** Inyectar fallo antes y después de mutación, en iterador y en Canvas. **Aceptación.** Motor fallido se detiene, conserva checkpoint y no guarda parcial; UI recuperable sigue funcionando.
- **Reversión.** Desactivar recuperación defectuosa manteniendo protección contra guardado parcial.

## P1

### F-05 · Conurbación con mezcla

- **Descripción.** Ponderar grupos de las dos ciudades por población antes de normalizar. **Problema u oportunidad.** La fusión suma habitantes y pierde composición de la absorbida. [Evidencia](../js/society.js#L12)
- **Archivos afectados.** js/society.js, js/peoples.js. **Dependencias.** F-04, F-03. **Prioridad / complejidad.** P1 / baja.
- **Beneficio esperado.** Continúan minorías y cultos urbanos. **Coste computacional esperado.** O(cohortes de ambas ciudades).
- **Riesgo de regresión.** Duplicar asimilación o perder grupos por compactación. **Compatibilidad.** No inferir la mezcla pasada de ciudades con población cero.
- **Pruebas necesarias.** Mezcla de dos religiones, grupos pequeños y fusión en cadena. **Aceptación.** Saldo por grupo conservado hasta compactación explícita y mismo total poblacional.
- **Reversión.** Detener fusión nueva si los saldos o enlaces discrepan.

### F-06 · Sedes y custodia después de fusión

- **Descripción.** Mover por tipo y conservar escuela, banco e institución paralela si corresponde. **Problema u oportunidad.** La ficha urbana solo copia la escuela/banco faltante y puede dejar custodia en la sede antigua. [Evidencia](../js/society.js#L12)
- **Archivos afectados.** js/society.js, js/figures.js, js/museums.js, js/living.js. **Dependencias.** F-05, F-09. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Procedencia y centros de saber sobreviven. **Coste computacional esperado.** O(objetos/sedes afectados).
- **Riesgo de regresión.** Doble bonificación, custodia equivocada. **Compatibilidad.** Mantener registros ambiguos como procedencia no confirmada.
- **Pruebas necesarias.** Dos escuelas, dos bancos, museo con préstamos y reliquia vinculada. **Aceptación.** Cada registro conserva identidad y custodia única con sede válida o histórica.
- **Reversión.** Desactivar adaptador del tipo que duplica activos y mantener vista antigua.

### F-07 · Nacimiento cronológicamente válido

- **Descripción.** Intersecar ventanas de ambos padres antes de crear un hijo. **Problema u oportunidad.** Alerta de progenitor con once años de diferencia; addFamily solo acota por edad principal. [Evidencia](../js/sim.js#L1037)
- **Archivos afectados.** js/sim.js, js/court.js, js/emperor.js. **Dependencias.** QA-01. **Prioridad / complejidad.** P1 / baja.
- **Beneficio esperado.** Árbol y sucesión temporalmente coherentes. **Coste computacional esperado.** O(1) por alta.
- **Riesgo de regresión.** Cambian candidatos futuros; casos míticos a validar. **Compatibilidad.** Marcar inconsistencias legadas sin modificar edades.
- **Pruebas necesarias.** Padre/madre joven, era inicial, póstumo e hijos míticos. **Aceptación.** No crear vínculo biológico nuevo fuera del contrato de edades de ambos padres.
- **Reversión.** Detener productor incompatible y conservar estado de partida para diagnóstico.

### F-08 · Vínculos familiares consistentes

- **Descripción.** Validar reciprocidad y unicidad, distinguir pareja vigente e histórica. **Problema u oportunidad.** Reglas y vistas comparten punteros y listas de persistencia diferente. [Evidencia](../js/sim.js#L172)
- **Archivos afectados.** js/sim.js, js/lineage.js. **Dependencias.** F-07. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Árbol fiable con segunda nupcia y sucesión. **Coste computacional esperado.** Chequeo local, auditoría de enlaces lineal.
- **Riesgo de regresión.** Eliminar por error un enlace legítimo de reinado. **Compatibilidad.** Reconciliar solo inversos probados, sin alterar sucesiones cerradas.
- **Pruebas necesarias.** Viudez, segundas nupcias, ciclo e ID ausente. **Aceptación.** Enlaces nuevos válidos y recíprocos; las anomalías viejas conservan identificadores.
- **Reversión.** Limitar a validación y etiqueta si un reconciliador altera datos históricos.

### F-11 · Contratos de wrappers

- **Descripción.** Fijar orden, entradas, salidas y efectos de log/saga/guerra para migrar un hook. **Problema u oportunidad.** Orden HTML y sobrescrituras afectan estado, RNG y observadores. [Evidencia](../SIMSIM_AUDIT/06-cobertura.md)
- **Archivos afectados.** index.html, js/sim.js, js/events.js, js/peoples.js. **Dependencias.** QA-01, F-10. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Reduce acoplamiento y doble ejecución. **Coste computacional esperado.** Orden y captura de contratos inicial.
- **Riesgo de regresión.** Cambios encubiertos del RNG o this. **Compatibilidad.** Conservar prototipos para V1.
- **Pruebas necesarias.** Traza anual, orden, retorno, RNG y una llamada por hook. **Aceptación.** Un adaptador conserva huella y efectos de control.
- **Reversión.** Reactivar cadena anterior si los efectos no coinciden.

### F-12 · Primer mundo con registro completo

- **Descripción.** Postergar primer start hasta instalar extensiones con GAME ya disponible. **Problema u oportunidad.** La instancia de fondo se construye antes de cargar módulos finales. [Evidencia](../index.html#L176)
- **Archivos afectados.** index.html, js/main.js, js/director.js, js/chronicler.js. **Dependencias.** QA-01. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Misma inicialización para fondo y modal. **Coste computacional esperado.** Una operación de arranque.
- **Riesgo de regresión.** Lectores que esperan G.sim durante registro. **Compatibilidad.** No ejecutar setup al cargar un V1.
- **Pruebas necesarias.** Fondo/modal/runner y carga del viejo fixture. **Aceptación.** Misma proyección inicial para igual modo, configuración y semilla.
- **Reversión.** Si un instalador lee un mundo prematuro, restaurar arranque anterior hasta corregirlo.

### F-13 · Ceniza con consecuencia de cosecha

- **Descripción.** Consumir anomalía regional con inicio, fin y efecto medible. **Problema u oportunidad.** ashYears tiene escritores y no alimenta harvestAt. [Evidencia](../js/living.js#L188)
- **Archivos afectados.** js/living.js, js/legends.js, js/economy.js. **Dependencias.** QA-01, F-02. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Desastre geográfico deriva en historia económica. **Coste computacional esperado.** Lectura regional constante por cosecha.
- **Riesgo de regresión.** Acumular sequía y ceniza dos veces. **Compatibilidad.** No activar anomalía retrospectiva sin alcance documentado.
- **Pruebas necesarias.** Pulso entre lustros, expira y afecta solo región correcta. **Aceptación.** Efecto local registrado, limitado y con vencimiento.
- **Reversión.** Apagar multiplicador y conservar rastro narrativo si se excede el daño esperado.

### F-14 · Referencias recuperables de crónica

- **Descripción.** Resolver por ID, anclar citados y tratar hueco legado. **Problema u oportunidad.** Entradas referidas pueden caer de chron. [Evidencia](../js/ui.js#L485)
- **Archivos afectados.** js/sim.js, js/ui.js, js/annals.js, js/chronicler.js, js/legends.js. **Dependencias.** F-09. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Enlaces duraderos desde mito, anales y biografía. **Coste computacional esperado.** O(1) caliente con índice regenerable.
- **Riesgo de regresión.** Reemitir notificación al recuperar archivo. **Compatibilidad.** Huecos V1 permanecen transparentes.
- **Pruebas necesarias.** Poda, retrospectiva y reanudación de cursor. **Aceptación.** ID citado resuelve a hecho/cabecera; nunca representa evento distinto.
- **Reversión.** Suspender poda nueva si se rompe un ancla y conservar el resolver.

### H-01 · Metadatos causales de guerra y paz

- **Descripción.** Añadir lateral con actores, condiciones, evidencia, opción y causa referida. **Problema u oportunidad.** why no estructura causalidad y nextEid se usa en el hash imperial. [Evidencia](../js/sim.js#L62)
- **Archivos afectados.** js/sim.js, js/events.js, js/warfare.js, js/save.js. **Dependencias.** F-11, F-14. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Primera explicación verificable de un conflicto. **Coste computacional esperado.** O(aristas reales registradas).
- **Riesgo de regresión.** Cambiar feed o serial y alterar mundo. **Compatibilidad.** Formato lateral opcional, V1 legible.
- **Pruebas necesarias.** Comparar log y huella con lateral activo e inactivo. **Aceptación.** Mismo serial y decisiones; el conflicto muestra motivo y efectos comprobables.
- **Reversión.** Apagar escritura lateral sin desechar notas existentes si rompe el feed.

### H-02 · Archivo selectivo e invertido

- **Descripción.** Archivar anclas, cabeceras y resúmenes paginados con índices por ID y entidad. **Problema u oportunidad.** El límite de crónica desconecta hechos y entidades. [Evidencia](../js/sim.js#L68)
- **Archivos afectados.** js/sim.js, js/save.js, js/annals.js, js/legends.js. **Dependencias.** H-01. **Prioridad / complejidad.** P1 / alta.
- **Beneficio esperado.** Historia milenaria navegable. **Coste computacional esperado.** Meta piloto ≤5 MiB gzip adicionales comparables.
- **Riesgo de regresión.** Sobrerretención, enlaces rotos o carga más lenta. **Compatibilidad.** V1 lee IDs preservados y ausencias marcadas.
- **Pruebas necesarias.** Poda, carga tardía, intervalos e índices regenerados. **Aceptación.** Todos los anclados resuelven y coste documentado a 10.000 años.
- **Reversión.** Detener compactación si se pierde vínculo o supera presupuesto.

### O-01 · Ficha causal en el panel existente

- **Descripción.** Mostrar Antes, Después y Versiones en la ficha actual. **Problema u oportunidad.** El motivo de un evento rara vez enlaza su cadena histórica. [Evidencia](../js/ui.js#L485)
- **Archivos afectados.** js/ui.js, js/legends.js, js/hud.js. **Dependencias.** H-02, F-10, F-03. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Primer valor visible del archivo. **Coste computacional esperado.** Consulta de vecindad paginada, meta p95 ≤150 ms.
- **Riesgo de regresión.** Saturación o revelar mito antes de tiempo. **Compatibilidad.** Fallback a ficha plana para partidas antiguas.
- **Pruebas necesarias.** Teclado, tres niveles, mito no revelado y evento suprimido. **Aceptación.** Se puede seguir una cadena sin salir de la ficha y sin enlaces sin destino.
- **Reversión.** Ocultar explorador nuevo y conservar ficha previa si navegación falla.

### R-01 · Perfil de fases, rutas y cuadros

- **Descripción.** Medir tiempos, memoria, A* y guardado sin alterar ejecución. **Problema u oportunidad.** Los tiempos de auditoría no atribuyen el coste por fase. [Evidencia](../js/main.js#L338)
- **Archivos afectados.** js/main.js, js/sim.js, js/paths.js, js/render.js. **Dependencias.** QA-01. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Encuentra cuellos con confianza. **Coste computacional esperado.** Muestreo opcional de baja frecuencia.
- **Riesgo de regresión.** El perfil introduce sobrecarga y pausas. **Compatibilidad.** Instrumentación fuera del save.
- **Pruebas necesarias.** 100/1.000/10.000, browser y modo aislado, prueba de huella. **Aceptación.** Trazas reproducibles por fase y comparación controlada.
- **Reversión.** Bajar frecuencia o desactivar si el muestreo cambia resultados o cuadros.

### QA-02 · Persistencia larga en navegador

- **Descripción.** Probar IndexedDB, .pxe, decisiones, render y carga del año 10.000 en perfil aislado. **Problema u oportunidad.** Base midió gzip solo hasta el año 1.000, fuera del navegador. [Evidencia](../js/save.js#L132)
- **Archivos afectados.** test/ propuesto, js/save.js, js/main.js, index.html. **Dependencias.** QA-01, F-09, F-10. **Prioridad / complejidad.** P1 / media.
- **Beneficio esperado.** Cobertura de integración real. **Coste computacional esperado.** Solo pruebas; corridas largas fuera de cada commit.
- **Riesgo de regresión.** Perfil inestable o interferencia con datos reales, usar almacenamiento aislado. **Compatibilidad.** Fixtures V1 y de versión futura prevista.
- **Pruebas necesarias.** Guardar, recargar, reanudar, dos navegadores cuando estén disponibles. **Aceptación.** La proyección de motor sigue igual tras guardar y cargar un estado tardío.
- **Reversión.** Retirar gate del entorno inestable y mantener prueba aislada de formato.

## P2

### H-03 · Cascada de comercio, hambre y migración

- **Descripción.** Instrumentar cierre de ruta, déficit y salida de población enlazados por IDs. **Problema u oportunidad.** La cadena ya existe, pero no puede atribuirse cada salto en una ficha. [Evidencia](../js/economy.js#L105)
- **Archivos afectados.** js/economy.js, js/peoples.js, js/coin.js, js/politics.js. **Dependencias.** H-01, F-04. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Arcos de varios sistemas explicables. **Coste computacional esperado.** O(hechos confirmados, no cada cálculo local).
- **Riesgo de regresión.** Confundir cercanía con causalidad o saturar cronista. **Compatibilidad.** Lateral opcional con huecos para V1.
- **Pruebas necesarias.** Una cascada real, caso sin bloqueo y evidencia incompleta. **Aceptación.** Traza enlaza al menos tres sistemas y distingue inferencia de hecho observado.
- **Reversión.** Retirar reglas de atribución débiles y conservar datos fiables.

### S-01 · Utilidad en sombra

- **Descripción.** Evaluar tres objetivos y guardar razones sin modificar votos ni azar. **Problema u oportunidad.** Estados sin política persistente y falta medir el coste de revisar candidatos. [Evidencia](../js/sim.js#L1330)
- **Archivos afectados.** js/sim.js, js/ambitions.js, js/spheres.js, js/knowledge.js. **Dependencias.** H-01, F-03, R-01. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Calibrar señales antes de actuar. **Coste computacional esperado.** ≤48 puntuaciones por revisión ordinaria.
- **Riesgo de regresión.** Usar información que el Estado no conoce o escanear todos los históricos. **Compatibilidad.** Sin estado nuevo obligatorio al guardar.
- **Pruebas necesarias.** Hoja de razones, límite y replay de control. **Aceptación.** Huella intacta y hay alternativas útiles en escenarios intencionados.
- **Reversión.** Apagar modo sombra si consume azar, serial o presupuesto.

### S-02 · Objetivos persistentes que actúan

- **Descripción.** Conectar puntuaciones con guerra, alianza y comercio usando actuadores actuales. **Problema u oportunidad.** Una descripción estratégica sola no cambia decisiones. [Evidencia](../js/sim.js#L1281)
- **Archivos afectados.** js/sim.js, js/spheres.js, js/politics.js, js/memory.js. **Dependencias.** S-01. **Prioridad / complejidad.** P2 / alta.
- **Beneficio esperado.** Diferencias comprobables entre agentes. **Coste computacional esperado.** Objetivo ≤10 % p95 de coste incremental del piloto.
- **Riesgo de regresión.** Aumento de guerra, monopolio o vaivén de objetivos. **Compatibilidad.** Estados V1 arrancan con estrategia vacía.
- **Pruebas necesarias.** Mejora, retirada, riesgo alto, aliado conocido y rol que veta. **Aceptación.** Al menos una decisión cambia y ninguna viola guardas duras de elegibilidad.
- **Reversión.** Apagar pesos y conservar intentos e historial.

### I-01 · Identidades de instituciones

- **Descripción.** Adaptar casa, escuela y museo con consulta común, manteniendo una autoridad de patrimonio. **Problema u oportunidad.** Sede y objeto son atributos específicos y pueden confundirse al trasladar. [Evidencia](../js/merchants.js#L85)
- **Archivos afectados.** js/merchants.js, js/figures.js, js/museums.js, js/save.js. **Dependencias.** F-06, H-01. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Registro duradero de sedes y propietarios. **Coste computacional esperado.** O(instancias activas o consultadas).
- **Riesgo de regresión.** Colisiones y duplicación de bonos. **Compatibilidad.** Asignar ID persistente en copia y conservar referencias nativas.
- **Pruebas necesarias.** Cambio de régimen, sede, activo e identidad tras guardar. **Aceptación.** Una identidad y un saldo autorizado por institución y tipo.
- **Reversión.** Volver a ficha nativa dejando adaptador de solo lectura.

### I-02 · Continuidad por exilio, toma y cierre

- **Descripción.** Movimientos de sede, absorciones, expropiación y disolución con balances. **Problema u oportunidad.** Algunas instituciones desaparecen con el dueño o reaparecen como duplicados. [Evidencia](../js/merchants.js#L407)
- **Archivos afectados.** js/merchants.js, js/museums.js, js/fracture.js, js/peoples.js. **Dependencias.** I-01. **Prioridad / complejidad.** P2 / alta.
- **Beneficio esperado.** Legado independiente del Estado. **Coste computacional esperado.** O(activos, sedes y acreedores afectados).
- **Riesgo de regresión.** Duplicación de deuda, territorio o custodia. **Compatibilidad.** V1 adquiere transiciones futuras; ambigüedad preservada.
- **Pruebas necesarias.** Exilio, retorno, dos casas se fusionan y museo cierra. **Aceptación.** Se conservan activos y relaciones con sucesor o estado terminal.
- **Reversión.** Suspender comando específico si incumple saldo o custodia.

### E-01 · Cosechas y suelo regionales

- **Descripción.** Overlay de ceniza, cosecha y fertilidad de regiones con regeneración. **Problema u oportunidad.** Cosechas lustrosas existentes y efectos climáticos globales de baja granularidad. [Evidencia](../js/economy.js#L21)
- **Archivos afectados.** js/world.js, js/economy.js, js/build.js, js/modern.js. **Dependencias.** F-02, F-13, R-01. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Cambio territorial funcional con pocas regiones. **Coste computacional esperado.** ≈330 regiones por pulso en mapa enorme.
- **Riesgo de regresión.** Multiplicar daño dos veces por clima y ceniza. **Compatibilidad.** V1 empieza con overlay neutro e inventario intacto.
- **Pruebas necesarias.** Fertilidad, agotamiento/regeneración y control sin overlay. **Aceptación.** Cosechas y producción reaccionan con causa trazable y pulso acotado.
- **Reversión.** Desactivar peso sin borrar anomalías registradas.

### E-02 · Éxodo ambiental y polos económicos

- **Descripción.** Dirigir migración real y traslado institucional tras desastre o pérdida persistente de suelo. **Problema u oportunidad.** El contador climático puede contar pérdidas como desplazados. [Evidencia](../js/peoples.js#L194)
- **Archivos afectados.** js/peoples.js, js/modern.js, js/society.js, js/economy.js. **Dependencias.** E-01, F-04, F-05, I-01. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Ciudades, diásporas y centros nuevos. **Coste computacional esperado.** Búsqueda por región y cupos de acción.
- **Riesgo de regresión.** Éxodo repetido o población sin destino que se pierde. **Compatibilidad.** Sin reconstrucción de migraciones históricas ausentes.
- **Pruebas necesarias.** Inundación, recepción, varados, institución trasladada, ciudad perdida. **Aceptación.** Habitantes y activos cuadran por origen/destino y el cambio se ve en archivo.
- **Reversión.** Deshabilitar productor ambiental si hay duplicación o fuga.

### O-02 · Archivo de extintos en Atlas

- **Descripción.** Agregar alias, filtros de estado/época y vínculo hacia sucesores; comparar fechas. **Problema u oportunidad.** La exploración histórica está repartida entre anales, ficha y capas. [Evidencia](../js/annals.js#L113)
- **Archivos afectados.** js/hud.js, js/annals.js, js/ui.js, js/mapview.js. **Dependencias.** O-01, H-02. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Descubre legados y mundos desaparecidos. **Coste computacional esperado.** Índice y consultas paginadas.
- **Riesgo de regresión.** Confundir homónimos o interpolar frontera no registrada. **Compatibilidad.** V1 muestra lo que conserva y explica huecos.
- **Pruebas necesarias.** Nombre antiguo, entidad extinta, sucesor y épocas comparadas. **Aceptación.** Entrar desde buscador y mapa sin duplicar ficha ni Atlas.
- **Reversión.** Volver a filtro antiguo si los alias resuelven mal.

### O-03 · Dirección cinematográfica por episodios

- **Descripción.** Construir escena enlazada a cadenas y seguirla desde la sesión actual. **Problema u oportunidad.** Director y cronista agregan hitos, con continuidad causal limitada. [Evidencia](../js/director.js#L205)
- **Archivos afectados.** js/director.js, js/chronicler.js, js/hud.js. **Dependencias.** O-01, H-03. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Observación con más continuidad narrativa. **Coste computacional esperado.** Cota por cola y subgrafo de episodio.
- **Riesgo de regresión.** Interruptor intrusivo, problemas de foco y pausa. **Compatibilidad.** Preferencias anteriores se respetan.
- **Pruebas necesarias.** Pausa, movimiento manual, escena repetida, teclado y Director apagado. **Aceptación.** Cámara cede al observador y el episodio no se reproduce dos veces.
- **Reversión.** Conmutar al Director actual si aumenta intrusión o coste.

### M-01 · Exposición mítica medible

- **Descripción.** Contar elegibilidad, bloqueos, tiradas, inicios y finales por semilla. **Problema u oportunidad.** Una invocación dirigida no mide frecuencia natural. [Evidencia](../js/legends.js#L334)
- **Archivos afectados.** js/legends.js, js/emperor.js, js/demigods.js, test/ propuesto. **Dependencias.** QA-01, F-01, H-01. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Probabilidades calibradas por contexto. **Coste computacional esperado.** O(recetas comprobadas), guardar agregados diagnósticos.
- **Riesgo de regresión.** Consumir azar o nextEid para métricas. **Compatibilidad.** Contadores fuera del estado de juego por defecto.
- **Pruebas necesarias.** Control sin instrumentación y separación de intervenciones. **Aceptación.** Huellas iguales y denominadores auditables por receta.
- **Reversión.** Apagar instrumentación si crea eventos o altera RNG.

### M-02 · Arco de biblioteca y memoria

- **Descripción.** Ampliar recuperación de manuscritos con custodia, fracaso y secuelas, reusar hallazgo si ya existe. **Problema u oportunidad.** Una biblioteca descubierta impacta saber en un evento breve. [Evidencia](../js/legends.js#L176)
- **Archivos afectados.** js/legends.js, js/fracture.js, js/knowledge.js. **Dependencias.** M-01, H-02, I-01. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Rareza útil que conecta archivo, institución y saber. **Coste computacional esperado.** Un chequeo mundial decenal, candidatos indexados.
- **Riesgo de regresión.** Duplicar biblioteca antigua o éxito automático. **Compatibilidad.** Receta opcional en V1, conserva artefactos e IDs.
- **Pruebas necesarias.** Desenlaces éxito/pérdida, doble hallazgo y causas. **Aceptación.** Mantiene procedencia, deja legado aún al fracasar y se mide exposición.
- **Reversión.** Apagar receta y conservar hechos si repite o domina trayectoria.

### R-02 · Registro de sistemas piloto

- **Descripción.** Registrar fases y migrar un suscriptor con dependencia validada y sin doble llamada. **Problema u oportunidad.** Wrappers implícitos y rutas síncronas/repartidas dificultan ver el orden. [Evidencia](../js/saga.js#L535)
- **Archivos afectados.** index.html, js/main.js, js/sim.js, js/saga.js. **Dependencias.** F-10, F-11, F-12. **Prioridad / complejidad.** P2 / alta.
- **Beneficio esperado.** Ejecución auditable por módulo. **Coste computacional esperado.** Ordenamiento único en inicio, dispatch proporcional a sistemas.
- **Riesgo de regresión.** Cambiar RNG, orden o retorno. **Compatibilidad.** Prototipo de V1 se conserva mediante adaptador.
- **Pruebas necesarias.** Ciclo, dependencia ausente, una llamada y replay. **Aceptación.** Control estable; una extensión migra manteniendo su posición.
- **Reversión.** Reactivar wrapper previo exclusivamente si diverge.

### R-03 · Índice activo guiado por perfil

- **Descripción.** Optimizar un barrido histórico o invalidación de rutas medido, con doble lectura de diagnóstico. **Problema u oportunidad.** Activos e históricos comparten arrays y algunos escaneos crecen por milenios. [Evidencia](../js/sim.js#L468)
- **Archivos afectados.** js/sim.js, js/paths.js o js/hud.js según perfil. **Dependencias.** R-01, F-03. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Disminuir coste de juego largo. **Coste computacional esperado.** Memoria O(activos o corredores), mantenimiento por mutación.
- **Riesgo de regresión.** Orden alterado o entidades omitidas. **Compatibilidad.** Derivadas se regeneran al cargar.
- **Pruebas necesarias.** Doble lectura, semilla larga y coste de carga. **Aceptación.** Coinciden resultados y mejora la fase objetivo sin perder presupuesto de carga.
- **Reversión.** Volver al escaneo de referencia si el índice difiere.

### QA-03 · Estadística narrativa escalonada

- **Descripción.** Medir diversidad, concentración, exposición mítica y repetición sin nombres. **Problema u oportunidad.** Tres semillas y una trayectoria larga no estiman distribuciones. [Evidencia](../SIMSIM_AUDIT/05-pruebas.md)
- **Archivos afectados.** test/ propuesto y reportes. **Dependencias.** R-01, M-01, H-01. **Prioridad / complejidad.** P2 / media.
- **Beneficio esperado.** Detectar congelamiento, patrones repetidos o explosión de rarezas. **Coste computacional esperado.** Trabajo en campañas de prueba, fuera del runtime.
- **Riesgo de regresión.** Intervalos amplios y sesgo por selección. **Compatibilidad.** Métricas externas sin nuevos campos obligatorios.
- **Pruebas necesarias.** Matriz estratificada, intervalos y lectura humana de muestra. **Aceptación.** Reporte reproducible con límites, semillas, exposición y variación.
- **Reversión.** Desactivar gates de tasas cuando haya poca potencia o entorno no comparable.

## P3

### I-03 · Instituciones adicionales con función

- **Descripción.** Probar un partido, sindicato o fundación solo cuando existe acción nueva específica. **Problema u oportunidad.** Clase y movimiento ya existen y pueden confundirse con un nuevo actor. [Evidencia](../js/laws.js#L212)
- **Archivos afectados.** js/laws.js, js/merchants.js, js/society.js. **Dependencias.** I-02, S-02, D-04. **Prioridad / complejidad.** P3 / alta.
- **Beneficio esperado.** Influencia política o patrocinio con legado. **Coste computacional esperado.** Actualizar pocas activas cada pulso.
- **Riesgo de regresión.** Duplicar movimientos y recursos. **Compatibilidad.** Nuevo tipo optativo en V1.
- **Pruebas necesarias.** Fundación, efecto de decisión, disolución y custodia. **Aceptación.** Cambios políticos verificables, con saldo y supervivencia.
- **Reversión.** Apagar nuevas fundaciones, conservar registro.

### E-03 · Topología litoral y biomas

- **Descripción.** Mutar costa/biomas con deltas, invalidación regional y revalidar navegación. **Problema u oportunidad.** El overlay actual no cambia conectividad real. [Evidencia](../js/paths.js#L68)
- **Archivos afectados.** js/world.js, js/paths.js, js/sim.js, js/render.js, js/save.js. **Dependencias.** E-02, R-03, D-05. **Prioridad / complejidad.** P3 / alta.
- **Beneficio esperado.** Geografía con consecuencias de largo plazo. **Coste computacional esperado.** Picos regionales, reconstrucción global solo ante cambio excepcional.
- **Riesgo de regresión.** Rutas obsoletas, puertos inválidos y conflicto de snapshots. **Compatibilidad.** Nuevo esquema de terreno, overlay neutro al cargar V1.
- **Pruebas necesarias.** Territorio, camino abierto/cerrado, refugiados y save/load. **Aceptación.** Ninguna ruta queda inválida de modo silente y mapa histórico es legible.
- **Reversión.** Mantener overlay si no se puede invalidar con coste acotado.

### T-01 · Digitalización como capacidad regional

- **Descripción.** Añadir un piloto de adopción, difusión y pérdida/sustitución basado en ramas. **Problema u oportunidad.** Una era escalar no refleja acceso efectivo y desigual. [Evidencia](../js/knowledge.js#L42)
- **Archivos afectados.** js/knowledge.js, js/saga.js, js/economy.js. **Dependencias.** I-01, H-01, R-01, D-06. **Prioridad / complejidad.** P3 / media.
- **Beneficio esperado.** Futuros divergentes en el mapa actual. **Coste computacional esperado.** Lotes de sedes alineados con saber.
- **Riesgo de regresión.** Bono duplicado por era y adopción. **Compatibilidad.** Estado vacío y bandera optativa en V1.
- **Pruebas necesarias.** Dos Estados en igual era, corte de red y recuperación. **Aceptación.** Capacidad difiere, se pierde y produce consecuencias medibles.
- **Reversión.** Apagar efectos, conservar historia de adopción.

### T-02 · Trabajo, automatización y longevidad ficticia

- **Descripción.** Conectar producción, trabajo, ley, formas de acceso y sucesión. **Problema u oportunidad.** El final de eras no modela cambios tardíos de clase o longevidad. [Evidencia](../js/society.js#L62)
- **Archivos afectados.** js/coin.js, js/society.js, js/sim.js, js/laws.js. **Dependencias.** T-01, F-07, S-02, D-06. **Prioridad / complejidad.** P3 / alta.
- **Beneficio esperado.** Transformaciones sociales y políticas alternativas. **Coste computacional esperado.** Actualización de indicadores agregados por lote.
- **Riesgo de regresión.** Reinados eternos, presión social uniforme. **Compatibilidad.** Ramas optativas, mantener edades pasadas y leyes V1.
- **Pruebas necesarias.** Acceso desigual, oposición, sucesión y elección de rechazo. **Aceptación.** Efectos reales en trabajo y gobierno con mundos que eligen trayectorias distintas.
- **Reversión.** Congelar adopción y desactivar multiplicadores si el modelo diverge a extremos.

### T-03 · Misiones espaciales con consecuencias

- **Descripción.** Prototipar misión abstracta con coste, tránsito, retorno y fracaso; evaluar mapa separado después. **Problema u oportunidad.** Un simple invento espacial no altera el mundo. [Evidencia](../js/knowledge.js#L230)
- **Archivos afectados.** js/knowledge.js, js/sim.js, js/paths.js. **Dependencias.** T-01, D-07. **Prioridad / complejidad.** P3 / alta.
- **Beneficio esperado.** Nueva dependencia logística con consecuencias. **Coste computacional esperado.** Limitar agentes y misiones, medir si se añade otra capa.
- **Riesgo de regresión.** Duplicación de rutas/soberanía y formato nuevo. **Compatibilidad.** Solo las partidas optativas guardan misiones/capa adicional.
- **Pruebas necesarias.** Coste, retraso, fallo, retorno, pérdida de contacto y repercusión. **Aceptación.** Una misión deja resultados económicos o geopolíticos verificables.
- **Reversión.** Descartar capa orbital si no tiene consecuencia funcional o exige rehacer el motor.

