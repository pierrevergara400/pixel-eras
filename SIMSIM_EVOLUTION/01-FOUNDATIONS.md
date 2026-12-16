# 01 · Foundations — correcciones verificables

HEAD coincide con la base auditada. **O** indica una observación en la auditoría, **C** una condición confirmada por lectura del código, **I** una inferencia y **P** una propuesta. La prioridad de cada tarea, dependencias y reversión están en el [backlog](12-BACKLOG.md). La regla general de compatibilidad es preservar IDs, atributos históricos y partidas originales. Los arreglos pueden cambiar la historia futura de una semilla; las pruebas distinguen cambios intencionales de divergencias por orden de ejecución.

### F-01 · Terminar la Cruzada con o sin traición

- **O/C · Causa y reproducción.** `empBetrayal` escribe `E.betrayed` incluso si falta el candidato o el Estado tiene menos de cuatro ciudades. `emperorStep` requiere que la marca sea falsa para volver a intentar; el plazo activa ese mismo camino. La invocación controlada del año 130 seguía en `reina` al 500 con `dl=193`. [emperor.js, `empBetrayal` y transición](../js/emperor.js#L280) · [Rama anual](../js/emperor.js#L380) · [JSON](../SIMSIM_AUDIT/prueba-42-500-cruzada.json)
- **P · Mínimo.** Validar soberano, capital, grupo y traidor antes de marcar el éxito. Si las condiciones faltan, reintentar con cadencia estable hasta un plazo absoluto. Agotado el plazo, aplicar retirada, pérdida del mandato o un final político acorde al estado. Capturar el ID real de la guerra si `startWar` pudo rechazarla, nunca la última guerra por posición.
- **P · Estructural.** Fases explícitas con transición idempotente, plazo y causas `noCandidate`, `weakRealm`, `lostThrone` y resultado confirmado; reutilizar `empEnd` y los dos desenlaces existentes.
- **Pruebas/riesgo/versiones.** Escenarios con 1/3/4 ciudades, capital ausente, favorito muerto, guerra rechazada o ya terminada, ambos bandos ganadores, carga entre fases y final registrado una vez. Riesgo de doble culto o pérdida indebida de inmortalidad. En carga, interpretar `betrayed && phase === 'reina' && traitor == null` como intento pendiente únicamente para Cruzada sin desenlace; preservar trono y muertos históricos.

### F-02 · Aplicar el clima a ciudades costeras

- **O/C.** `climateStep` usa `c.coast || c.port`. `foundCity` define `coastal` y `port=-1` sin puerto. La ciudad interior pasó de 1.000 a 980. [Pulso](../js/modern.js#L189) · [Ciudad](../js/sim.js#L206) · [Prueba](../SIMSIM_AUDIT/prueba-focal.json)
- **P · Mínimo.** Usar el dato `coastal === true`; si el diseño quiere exposición portuaria adicional, comprobar entero ≥0 y coherencia geométrica. Tratar el contador legado como pérdida poblacional; añadir desplazamiento solo cuando haya origen y destino o reserva explícita.
- **P · Estructural.** Calcular exposición litoral por región y vulnerabilidad local. Separar pérdidas, evacuación, asentamiento y ausencia de destino.
- **Pruebas/riesgo/versiones.** Interior con −1, litoral con puerto válido incluso índice 0, costa sin puerto, marcador viejo faltante, ciudad muerta. No recalcular pérdidas antiguas. Derivar costa faltante desde el mapa cuando sea inequívoca. El alcance del evento y la historia futura cambian de forma deliberada.

### F-03 · Propietario e índices estatales del mismo año

- **O/C.** Al principio se reconstruye `f.cities`; `foundCity`, `transferCity`, `abandonCity` y `mergeCity` cambian el estado canónico después. Hubo 5.169 años-ciudad con ausencia de la ciudad viva en la lista de su dueño. **I:** parte del efecto se repara al siguiente año; queda por medir qué lectores del mismo año toman decisiones con datos anteriores. [Fases](../js/sim.js#L274) · [Reconstrucción](../js/sim.js#L344) · [Transferencia](../js/sim.js#L594) · [Conurbación](../js/society.js#L12)
- **P · Mínimo.** Fijar `c.faction`, `c.alive` como autoridad y registrar Estados tocados. Cerrar el índice de membresía en barreras después de demografía, combate y saga y antes del guardado. Conservar el orden por ID de la reconstrucción existente. Separar membresía de actualizar capital, fuerza y población; mapear qué escritores del mismo bloque requieren actualización inmediata antes de su siguiente lectura.
- **P · Estructural.** Mutaciones territoriales por comandos con registro de afectados y reconciliación local. La propiedad territorial de casillas puede usar una época distinta documentada; no convertir cada captura en Dijkstra global.
- **Pruebas/riesgo/versiones.** Fundación, abandono, conquista, vasallo anexado, partición y fusión múltiple; cada ciudad viva aparece una vez en el dueño correcto; sumas agregadas dentro de la fase declarada. Probar callbacks que iteran listas mientras transfieren. Carga reconstruye derivadas sin cambiar ID, dueño, registro de guerra ni elecciones.

### F-04 · Migración limitada por cohorte

- **O/C.** `movePeople` limita por cultura total y luego filtra por religión sin ajustar `n` al saldo real. De cinco miembros de la cohorte solicitada movió veinte en la prueba focal. La ruta de persecución común pide una fracción del grupo; no se midió incidencia espontánea. [MovePeople](../js/peoples.js#L49) · [Persecución](../js/peoples.js#L159)
- **P · Mínimo.** Calcular cabezas disponibles en cultura y fe coincidentes, aplicar topes vigentes, descontar y trasladar exactamente las cantidades retiradas. Para fe no especificada preservar la distribución de lo transferido y normalizar una sola vez por ciudad. `coin.ecoEffects` mantiene su ruta hasta que pueda migrar a ese contrato con prueba propia.
- **P · Estructural.** Movimiento por vector de cohortes, ledger de entradas y salidas, compactación minoritaria explícita. Los topes de cinco grupos y 1,5 % son una política de representación separada de conservación física.
- **Pruebas/riesgo/versiones.** Cohorte exacta, mezcla multirreligiosa, destino igual, origen muerto, cantidades no finitas y repetición; conservación de población y distribución antes de compactar. Riesgo de cambiar conversiones derivadas y orden de cohortes. Datos legados se preservan; no hay fuente para reconstruir movimientos históricos omitidos.

### F-05 · Composición de una conurbación

- **O/C.** `mergeCity` suma población y deja `big.mix` como estaba. La mezcla de la absorbida se perdió en el ensayo. [MergeCity](../js/society.js#L12) · [MixOf](../js/peoples.js#L22)
- **P · Mínimo.** Capturar ambos vectores antes de sumar y ponderar por población, agrupar pares de IDs, normalizar y aplicar la política de minorías. Diferir la reasignación de cultura y fe oficiales de ciudad hasta sus pasos existentes; modelar los migrantes como habitantes, no como cambio legal inmediato.
- **P · Estructural.** Comando de conurbación con debida genealogía urbana, barrios, legado de cohortes y trazabilidad de compresión.
- **Pruebas/riesgo/versiones.** Mezclas 80/20 y 20/80, redondeo y grupos pequeños, ciudad sin mezcla, fusiones consecutivas, crónica con dos IDs. Riesgo de doble asimilación. Fusionadas antiguas suelen tener población cero; conservar enlace y declarar composición histórica desconocida.

### F-06 · Continuidad de instituciones y artefactos

- **C.** `mergeCity` copia un banco/escuela solo si el destino carece de él y mueve santuarios/figuras, mientras museos/artefactos tienen datos propios de ubicación. Algunos consumidores pueden seguir viendo objetos urbanos históricos. [MergeCity](../js/society.js#L12) · [NewArtifact](../js/living.js#L329) · [Museos](../js/museums.js#L29) · [Escuelas y bancos](../js/figures.js#L159)
- **P · Mínimo.** Añadir al comando una política por tipo: artefacto/santuario trasladable, centro con sede histórica y sucesora, institución paralela preservada. Distinguir ubicación de custodia, propiedad, procedencia y pérdida. Mantener `c.school`/`c.bank` como vista de la principal mientras se adapta la UI.
- **P · Estructural.** Registro de identidades y adaptadores institucionales; intervalos de sede, controlador y procedencia. Fusión institucional solo como evento con causa propia.
- **Pruebas/riesgo/versiones.** Dos escuelas/bancos, museo con piezas prestadas, reliquia vinculada, edificio destruido, traslados en cadena. Sin duplicar creadores, subvenciones o bonificaciones. Resolver al sucesor solo ante referencias válidas y evento probado, conservar lo ambiguo como legado.

### F-07 · Validar el año de nacimiento para ambos padres

- **O/C.** Un par de edades 9.362/9.373 quedó a once años. `addFamily` retrodata con la edad del gobernante y no valida simultáneamente al cónyuge; es candidato y no productor confirmado. `newChar` también recibe padres de otros caminos. [Resultado](../SIMSIM_AUDIT/prueba-42-10000.json) · [AddFamily](../js/sim.js#L1037) · [NewChar](../js/sim.js#L172)
- **P · Mínimo.** Intersectar ventana del nacimiento con ambos progenitores, mínimo común de edad calibrado y límites de vida; si la ventana queda vacía, omitir el hijo retrospectivo mediante una rama explícita. El valor de doce años de la auditoría era un detector, no el nuevo mínimo del juego. Propuesta de 16 para casos ordinarios, con gestación paterna representable dentro de un año e inmortales sujetos a su cronología explícita.
- **P · Estructural.** Validación común de nacimiento previo a asignar ID; distinguir filiación biológica, adoptiva y mítica/atribuida si el creador lo aprueba.
- **Pruebas/riesgo/versiones.** Progenitor más joven, fecha póstuma, hijo de año inicial negativo, Hijos del Emperador y envejecimiento regular. Mantener datos legados marcados como incompatibles en vista histórica. Evitar corregir fechas arbitrariamente o alterar una sucesión consumada.

### F-08 · Integridad familiar y lectura de genealogías

- **C/I.** `newChar` enlaza `children` y padres; `marry` escribe punteros y listas; existen rematrimonios, parientes históricos y referencias por ID. La auditoría no encontró ciclos ni enlaces rotos en sus muestras, por lo que este es un frente preventivo, no un defecto general demostrado. [Mutaciones](../js/sim.js#L172) · [Sucesión](../js/sim.js#L944) · [Árbol](../js/lineage.js)
- **P · Mínimo.** Validar existencia, reciprocidad, unicidad y ausencia de autociclos al crear vínculo; deduplicar relaciones repetidas y distinguir cónyuge actual de pareja pasada. Revisar quién puede anular el enlace actual sin borrar historia.
- **P · Estructural.** Registro de relaciones tipadas con intervalo y procedencia, y recorrido acotado por persona/generación usando índices portátiles.
- **Pruebas/riesgo/versiones.** Viudez, segundas nupcias, sucesión, bastardía, autovínculo, ciclo, archivo con padres faltantes; no deshacer sucesiones previas. Reconstruir inversos demostrables en cargas, aislar contradictorios, mantener el original exportado intacto.

### F-09 · Versionar formato y migrar partidas

- **O/C.** `saveBlob` emite `v=1`; `loadBlob` pide `sim` y aceptó un contenedor sintético `v=999`. `main` termina un año antes de guardar. [Save/Load](../js/save.js#L111) · [Prueba](../SIMSIM_AUDIT/prueba-focal.json) · [Cierre](../js/main.js#L48)
- **P · Mínimo.** Validar sobre gzip descomprimido, reconocer V1 y errores de corrupción, rechazar versiones futuras con opción de conservar/exportar el original, validar tipos/IDs básicos y reconstruir derivadas. Los migradores operan sobre copia. Leer V1 antes de habilitar un escritor V2.
- **P · Estructural.** Separar versión de formato, esquema de mundo y reglas/semilla. Cadena V1→V2→… con fixtures y migradores idempotentes en su dominio; preservar referencias compartidas y evitar importar cachés no canónicas.
- **Pruebas/riesgo/versiones.** Formato válido, número desconocido, corrupto, Map/Set/typed arrays y ciclos permitidos, huella tras avance y ranura IndexedDB transaccional. Riesgo de bloquear partidas de origen ambiguo. Si aparecen archivos sin versión, inventariarlos antes de decidir su soporte y mantener lectura segura del último guardado.

### F-10 · Error de fase y recuperación de año

- **C/I.** `frame` atrapa errores del cuadro, y el cursor avanza antes de completar la llamada. Un error tras mutar estado o fallar un generador puede continuar un año incompleto. No se observó excepción en las corridas base. [Frame](../js/main.js#L331) · [Ejecutor](../js/sim.js#L268)
- **P · Mínimo.** Cursor confirmado al finalizar cada fase. Ante error del motor, poner partida en estado fallido, detener avance, exportar diagnóstico semilla/año/fase sin tratarlo como UI y ofrecer abrir el último checkpoint completo. Impedir autoguardado del estado parcial. Un fallo de render puede seguir recuperándose por cuadro.
- **P · Estructural.** Comandos validados y aplicados en unidades pequeñas, eventos al confirmar y rollback local solo donde esté probado. Retomar un iterador fallado requiere reconstrucción desde checkpoint, pues puede haber cambiado RNG y estado.
- **Pruebas/riesgo/versiones.** Inyección antes/después de mutar, fallo en `next()`, pausa durante fase, guardado manual y automático, error de Canvas. No serializar funciones o ámbito parcial. Partidas V1 completas conservan lectura normal.

### F-11 · Consistencia entre extensiones

- **C.** `sagaStep`, `log`, `kill`, `startWar` y `updateCulture` están encadenados por orden HTML. `peoples.updateCulture` revierte cambios ya emitidos, y `polities.hegemonyStep` sustituye la versión anterior. [Cobertura de hooks](../SIMSIM_AUDIT/06-cobertura.md) · [Reversión](../js/peoples.js#L96)
- **P · Mínimo.** Inventario ejecutable de orden y pruebas de efectos/llamadas. Migrar un hook lateral por vez a suscriptor ordenado; armonizar productores de efectos semánticos antes del render. Reservar `eventModifiers` y `afterCommit` para efectos distintos.
- **P · Estructural.** Registro de sistemas con ID, dependencias, fase, contrato de mutación y trazas comparables. Sustituir wrappers en parejas con adaptador temporal y fecha de retirada determinada por pruebas.
- **Pruebas/riesgo/versiones.** Grafo cíclico/faltante, orden, `this`, resultado, RNG y exactamente una llamada. Cargar V1 mediante mismos constructores/prototipos hasta completar la transición. Cambiar orden de consumo de RNG es cambio de reglas y exige separar huellas.

### F-12 · Arranque uniforme

- **C.** La instancia de fondo nace en `main.js` antes de extensiones que siguen en HTML; las del modal nacen con la cadena completa. [index](../index.html#L176) · [Constructor](../js/main.js#L37) · [Arranque](../js/main.js#L424)
- **P · Mínimo.** Posponer el primer `start` hasta que acabe el registro de scripts. Separar instalación de `GAME` y construcción del primer mundo, preservando los consumidores tempranos del objeto.
- **P · Estructural.** Contratos `install → createWorld → attachUI`, una entrada reutilizable en navegador y sin DOM, migraciones específicas en `load`.
- **Pruebas/riesgo/versiones.** Misma semilla y escenario en vista de fondo/modal y runner, controles disponibles en orden, partidas cargadas que no ejecutan de nuevo fundación. Riesgo de dependencias de `G.sim` en la instalación y un año inicial históricamente diferente. V1 cargado conserva sus fundadores.

### F-13 · Campos con escritor sin efecto

- **C.** `ashYears` solo se encontró como escritura en dos desastres. `harvestAt` ya lee un clima global. El texto de cosechas dañadas no acredita por sí mismo ese efecto. [Volcán](../js/living.js#L177) · [Año sin verano](../js/legends.js#L204) · [Cosechas](../js/economy.js#L21)
- **P · Mínimo.** Conectar una anomalía de ceniza regional con vencimiento al cálculo de grano en años afectados; el próximo pulso de mercado debe poder ver el daño o acumularlo. Tratar `ashYears` legado como indicador histórico si no se conoce alcance.
- **P · Estructural.** Catálogo de campos con autoridad, lectores, cadencia y TTL, y distinguir efecto pactado de metadato narrativo. Auditar los restantes campos antes de proponer cambios.
- **Pruebas/riesgo/versiones.** Inicio entre lustros, expiración, ceniza local/global, sequía simultánea, saturación de multiplicador y fecha legada. Riesgo de contar dos veces un desastre o activar efectos retroactivos.

### F-14 · Preservar referencias históricas

- **O/C.** Se asignaron 64.801 IDs y quedaron 18.013 entradas en la prueba larga. Los resúmenes y mitos apuntan a IDs, `pEvent` busca en la crónica viva y existen podas por importancia o por cadenas de reasignación. [Log](../js/sim.js#L62) · [Anales](../js/annals.js#L109) · [Mitos](../js/legends.js#L356) · [Ficha](../js/ui.js#L485)
- **P · Mínimo.** Usar `getEvent(id)` como resolver con cabecera de última instancia. Anclar entradas referidas por fichas, mitos, anales y decisiones; distinguir suprimido/retractado de un hueco legado. Mantener el ID aun bajo poda.
- **P · Estructural.** Archivo causal por páginas con índices invertidos y un contrato de retención. Sellar evento después de las extensiones y de los cambios del año. [Diseño](02-CAUSALIDAD-HISTORICA.md)
- **Pruebas/riesgo/versiones.** Poda de un hecho referenciado, enlaces de viejos reinados, recuperación de ancla por ID, guardado y restauración de índice. Sin sintetizar causas inexistentes ni reciclar ID. Los huecos históricos de V1 muestran ausencia de datos cuando solo queda un ID.
