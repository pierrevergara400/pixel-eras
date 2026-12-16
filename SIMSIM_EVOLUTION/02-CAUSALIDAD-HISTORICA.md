# 02 · The Weight of History — causalidad histórica

**Verificado.** `Sim.log(imp,type,parts,why)` produce un ID global dentro de la partida, fecha, referencias presentables y motivo opcional. `events.js`, `mapview.js` y `memory.js` envuelven el método. La UI resuelve hechos por búsqueda de `chron`; el Director y el cronista seleccionan por importancia, texto o índices. `legends` guarda versiones y puede enlazarlas a IDs o buscar acontecimientos cercanos. La poda actual y los `splice` de asimilación permiten referencias huérfanas. El número de IDs emitidos afecta incluso la aparición del Emperador. [Log](../js/sim.js#L62) · [Importancia](../js/events.js#L52) · [Cambios de mapa](../js/mapview.js#L108) · [Rerrelato](../js/memory.js#L313) · [Ficha](../js/ui.js#L485) · [Versiones](../js/legends.js#L356) · [Hash mítico](../js/emperor.js#L330)

## Contrato incremental

| Campo propuesto | Representación e invariantes |
|---|---|
| `id, year, type, schema, ruleId` | Mantener `id`, `y` y `type` canónicos por mundo; una clave externa puede prefijar ID de mundo. El ID de regla describe la decisión y no el texto localizado. |
| `actors, affected` | Listas acotadas de `{kind,id,role}` para Estado, ciudad, cultura, personaje, fe, institución, título y otros. Etiqueta histórica opcional si cambia el nombre. Actor y afectado son roles distintos aun con igual ID. |
| `causes[]` y `evidence[]` | Causas como `{id,relation,evidenceLevel}` con ID anterior; condiciones como `{metric,value,unit,threshold,at,rule}`. Niveles: observado por el motor, inferido por un personaje o inferencia editorial, cada uno distinguible. No derivar causalidad del orden temporal a secas. |
| `decision` | Actor responsable, motivo, política aplicada, opción elegida, alternativas principales, saldo/riesgo, información disponible y decisión voluntaria/automática. Retener la tirada o valor cuantizado solo cuando explique el resultado y ya se haya consumido por la regla. |
| `consequences` | Deltas confirmados y nuevas entidades. Índice inverso de causas para consecuencias posteriores; vínculos retrospectivos de interpretación en una relación distinta. |
| `relevance` | Peso inicial existente, clase de retención, alcance y señales de interés posterior. El sello de rareza no obliga a que todo efecto sea legendario. |
| `interpretations` | Enlaces a `myths` y afirmaciones fechadas con autor, confianza, acceso y evidencia citada. La evidencia simulada puede quedar oculta al observador hasta que se revele en el modo elegido. |
| Compatibilidad | Mantener `parts`, `why`, `imp` y propiedades añadidas por wrappers. Guardar metadatos opcionales en un lateral por ID y resolver por `getEvent(id)`. No cambiar `nextEid` para estadísticas o diagnósticos. |

**Propuesta de API.** Paso inicial mediante `recordCause(eventId, metadata)` y resultado devuelto por `log`. Una vez inventariados los wrappers, admitir un quinto argumento opcional que se propague sin perderlo. Un evento visible sigue siendo el objeto actual. Las anotaciones se acumulan durante la fase y se sellen al cerrar sus mutaciones. Si la asimilación retracta un log antes del cierre, guardar un estado retraído y excluirlo de notificaciones/explicaciones, manteniendo el serial consumido. Evitar duplicar los datos textuales en el lateral.

```mermaid
flowchart LR
  D["Decisión, condiciones y deltas"] --> L["log actual con ID"]
  L --> C["Crónica caliente y clientes existentes"]
  D --> M["Metadatos laterales"]
  C --> F["Apertura por getEvent"]
  M --> A["Archivo por página e índices"]
  A --> F
  A --> V["Línea causal y versiones"]
```

## Retención e índices

1. **Caliente:** seguir sirviendo la ventana reciente a Director, notificaciones y filtros. Usar cursor por ID, no por posición, para sobrevivir a poda. `getEvent` busca mapa caliente y luego página/cabecera archivada. El cronista y la UI leen por consultas paginadas separadas.
2. **Ancla:** fundación/extinción, fusión, sucesión excepcional, cambio territorial relevante, guerra/paz, quiebra que desencadena otro sistema, migración relevante, era, institución y aparición/fin mítico. Mantener también hechos referidos por enlace explícito de resumen, biografía, mito, guerra, decisión o seguimiento persistente. Para ancestros causales fuera del presupuesto, retener cabecera `id,year,type,actors,summary` y el enlace, con marca de agregación.
3. **Resumen:** agrupar hechos repetitivos de bajo peso por siglo, familia de regla y entidad. Conservar cantidad, intervalo, máximos/deltas y muestras representativas. Nunca atribuir un ID comprimido a un hecho distinto. Un ID excluido puede resolver a su resumen/tombstone o a un hueco legado. Si hay millones de candidatos, indexar rangos por segmento y materializar cabeceras solo donde existe referencia.
4. **Promoción y olvido:** puntuar al cierre con alcance, efectos en sistemas, referencias e importancia de `events.js`. Reevaluar cambios cuando un hecho obtiene descendencia causal o una versión nueva. El límite de profundidad y la política de referencias evitan que un único ancla retenga toda una cadena de sucesos menores. Evitar ciclos: `causes` mira a ID menor, las lecturas retrospectivas no entran en esa DAG.
5. **Índices:** `eventId→(segment,offset)`, `entityKey→ids` ordenados, `causeId→effects` y `year→segment`. Índices reconstruibles y versionados, páginas por siglo o por límite de bytes; catálogo siempre visible. En primera versión, un `.pxe` sigue siendo autocontenido incluso si IndexedDB acelera cachés posteriores.

**Biografía e historia de Estados extintos.** Proyectar una biografía con fundación/nacimiento, roles, mentorías, fe y casa, decisiones, resultados y legado. Estados extintos conservan cronología de capitales, soberanos, gobiernos, guerras, instituciones, diásporas y títulos según IDs y ventanas de validez. Un país restaurado puede ser sucesor del anterior con enlace verificable en vez de sobrescribir su existencia. Mostrar fecha, alcance y huecos para periodos donde solo existe un resumen. `annals.greatStories` y mito son fuentes de contexto, no generadores de evidencia retrospectiva. [Anales](../js/annals.js#L113) · [Legado](../js/memory.js#L240) · [Títulos](../js/titles.js#L198)

**Ejemplo propuesto.** Tratado de bloqueo → ruta cerrada (guerra A actuante) → déficit regional de grano (satisfacción 0,64 ante umbral 0,82) → huida a ciudad B → nacimiento de barrio minoritario. Guardar condición del mercado y hechos previos que realmente entraron en la decisión. Si un cronista culpa a una deidad, mostrarlo como interpretación atribuida. Presentar hechos contemporáneos sin enlace como contexto cercano. [Rutas](../js/politics.js) · [Hambre](../js/economy.js#L105) · [Migración](../js/peoples.js#L194)

## Coste a 10.000 años

**Base observada:** 64.801 IDs, 18.013 entradas retenidas y archivo gzip de ~0,86 MiB en el año 1.000, no al 10.000. El modelo usa el serial como aproximación conservadora de eventos a evaluar. Los bytes son incrementales, sin incluir crónica actual, mundo o copias temporales de compresión. [Prueba larga](../SIMSIM_AUDIT/prueba-42-10000.json) · [Prueba de guardado](../SIMSIM_AUDIT/prueba-42-1000.json)

| Configuración propuesta | Cuenta y supuestos | Estimación sin comprimir |
|---|---|---:|
| Piloto | 10 % anclas × 300 B de metadatos, 90 % × 40 B agregados, 4 postings promedio × 8 B por evento | 6,06 MiB |
| Base objetivo | 15 % × 450 B, 85 % × 48 B, 6 postings × 8 B, 40 B de índice/cabecera por evento | 12,13 MiB |
| Extremo diagnóstico | 100 % × 750 B, 8 postings × 8 B y 40 B por ID | 52,78 MiB |

Cálculo = `64.801 × (metadato ponderado + postings + overhead de cabecera) / 1.048.576`. Para el piloto el valor de 40 B ya incluye cabeceras, sin sumar otras. Postings son una hipótesis de vectores compactos, no objetos JS. JSON puede superar esas estimaciones al repetir claves y separadores. Medir bytes escritos, gzip, heap, RSS y latencia en la misma corrida con lateral activo/inactivo. Meta inicial del piloto: delta gzip ≤5 MiB y p95 de abrir una ficha/causa ≤150 ms en perfil de laboratorio fijado, con reporte de hardware y carga. Son umbrales propuestos. Si se superan, limitar capas detalladas y paginar cargas antes de ampliar cobertura.

## Migración de clientes

Primero registrar solo guerra/paz y sus efectos directos. Fichas pasan a `getEvent`; mitos y biografías continúan usando sus referencias de siempre mientras suman trazas. Director mantiene feed caliente, sin volver a reproducir un hecho recuperado del archivo. La UI añade pestañas ligeras **Antes**, **Después** y **Versiones** dentro de la ficha. Mostrar hasta cinco vecinos por eje y expandir relación puntual, con búsqueda por entidad, fecha y evidencia. Probar un V1 sin efectos causales. La expansión a todos los dominios depende de preservar IDs, rareza, notificaciones y partidas reproducibles. [Director](../js/director.js#L205) · [Ficha actual](../js/ui.js#L485) · [Experiencia](06-EXPERIENCIA-OBSERVADOR.md)
