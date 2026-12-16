# 09 · Rendimiento y arquitectura

## Riesgos sobre el código actual

| Riesgo | Evidencia y efecto | Intervención incremental |
|---|---|---|
| Orden HTML y mundo inicial | Scripts clásicos registran sobre `PX`; `main.js` crea mundo antes de extensiones posteriores. | Cerrar instalación antes del primer mundo, capturar traza por fase. [HTML](../index.html#L130) · [Bootstrap](../js/main.js#L424) |
| Dependencias implícitas y wrappers | Los contenedores llaman la versión previa y algunos necesitan `PX.UI` o `PX.Renderer` para cargar. `sagaStep` tiene decenas de capas. `hegemonyStep` antiguo es reemplazado, y compensaciones de cultura pueden dejar efectos previos. | Congelar contrato de orden, `this`, mutaciones y RNG. Migrar por hook y cohabitar con adaptador. [Cobertura](../SIMSIM_AUDIT/06-cobertura.md) · [Reversión](../js/peoples.js#L96) · [Hegemonía](../js/polities.js#L527) |
| Mutaciones globales, carrera de presentación y rollback | `Sim` y `GAME` son mutables. Cursor de cuadros y simulación síncrona difieren en el manejo de fase. Catch de UI tolera error de motor. | Unificar ejecutor con estado de ciclo, límites de commit, control de año bloqueado y clasificación error de simulación/UI. [Fases](../js/sim.js#L268) · [Cuadro](../js/main.js#L331) |
| Escaneos sobre históricos y memoria | `chars`, `factions`, `wars` y `chron` crecen; algunos lectores filtran todos. El mundo largo registró 35.822 personas, 61 en `living` al cierre y 867 Estados, 4 activos. | Usar índices activos ordenados por IDs y archivo direccionable. Mantener arrays históricos como fuente de identidad. Medir uso real antes de indexar todo. [Sim](../js/sim.js#L21) · [Muestra larga](../SIMSIM_AUDIT/prueba-42-10000.json) |
| Reconstrucción e índices obsoletos | `c.faction` cambia después de `rebuildFactions`; vecinos se rehacen por cadencia, y `pathCache` tiene tope y puede limpiar globalmente. | Tratar membresía y vecindad/coste como contratos distintos con barrera o versión; invalidación local bajo pruebas de equivalencia. [Transferencia](../js/sim.js#L594) · [Rutas](../js/sim.js#L468) |
| Trazado | A* expande nodos según modo, comercio recomputa rutas por pulso y genera trayectorias. Cambio de terreno añade invalidación. | Instrumentar búsquedas, expansión, hit/miss y presupuesto. Reutilizar corredores y entradas versionadas antes de cambiar heurística. [Pather](../js/paths.js#L9) · [Fase tradeGen](../js/sim.js#L274) |
| Genealogía y crónica | Árbol, fichas y mitos exploran referencias que pueden crecer o quedar podadas. `chron.find` es lineal. | Índice por ID y por entidad, descendientes/segmentos paginados, limitar recorridos por demanda. Tiles de mapa históricos con snapshots ya limitados. [Lineage](../js/lineage.js) · [UI](../js/ui.js#L485) · [Mapa](../js/mapview.js#L126) |
| Canvas y trabajo de cuadro | Dibujado, refrescos de panel y fases compiten en el hilo principal. Inicio dentro de presupuesto no limita una función monolítica. | Medir tiempo de cuadro dividido por dibujo, UI, terreno y simulación; ampliar generadores en un cuello demostrado. Reusar capas, producir lotes sobre región sucia y virtualizar listas. [FrameBody](../js/main.js#L338) · [Render](../js/render.js#L724) |
| Guardado tardío | Dos pasadas sobre el grafo, JSON y gzip, reconstrucción de estructuras. La cifra de ~0,86 MiB es de año 1.000. Guardar a 10.000 queda pendiente. | Medir encode, compresión, decodificación, reconstrucción y picos; separar derivadas primero y versionar archivo. No sacrificar integridad para reducir bytes. [Encode](../js/save.js#L25) · [Load](../js/save.js#L116) |

## Trayectoria técnica

1. **Observar.** Nombres y medición de fases actuales. Añadir traza estable en un ejecutor compartido. Extraer estructuras de observación de memoria y medir errores con seed/año/fase. Los generadores conservan orden y puntos de cesión.
2. **Registrar.** Descriptor futuro `{id,phase,after,before,run,outputs,schedule}`, con validación de duplicados, dependencias ausentes y ciclos, y orden topológico estable por orden histórico en empates. La primera fase migrada debe ser una extensión de lectura o una operación con efecto acotado. Instalar legado bajo registro monolítico inicialmente. Cuando una extensión cambia decisiones, migrar wrapper y no duplicar llamada. [F-11](01-FOUNDATIONS.md)
3. **Separar derivadas.** Arrays históricos estables, conjuntos activos y listas activas de iteración determinista, índice por propietario con cambios registrados y memoización por revisión del estado. Los índices se reconstruyen al cargar. Validar contra escaneo de referencia en tests y permitir doble lectura en modo diagnóstico. Reciclar IDs de ejércitos temporales solo donde el contrato histórico lo permita.
4. **Confirmar.** Mover eventos y efectos irreversibles detrás de la mutación validada. Para un error de fase, detener y volver a un checkpoint completo. Adoptar journaling de comandos primero en transferencias y archivo causal. Guardar una instantánea completa cada año o revertir arbitrariamente el grafo tendría un coste alto que todavía no se justifica.
5. **Aislar si la evidencia lo pide.** Una entrada al motor sin DOM facilita benchmark y eventual Worker. Antes de mover hilos, medir costes de transferir snapshots, lectura simultánea, orden de comandos UI, pausa y guardado. Empaquetado modular puede seguir siendo estático y sin dependencias de runtime; evitar migración masiva a otro framework.

```mermaid
flowchart LR
  B["Bootstrap"] --> R["Registro ordenado de fases"]
  R --> S["Ejecutor anual compartido"]
  S --> W["Estado canónico"]
  W --> A["Índices derivados"]
  W --> C["Hechos confirmados"]
  A --> U["Consultas de UI"]
  C --> U
  W --> P["Serialización con versión"]
  C --> P
```

## Prioridad de medición y coste esperado

- **Primero:** cronómetro por fases y suscriptores, escenario de 100/1.000/10.000 y p95/p99 de cuadro. Impacto esperado pequeño si se muestrea; riesgo bajo. Comparar escritorio y navegador por separado sin procesos paralelos en el benchmark.
- **Después:** índices activos para el consumidor medido más costoso. Por ejemplo un barrido de personajes pasa de 35.822 históricos a los ~61 vivos del último año si la regla solo opera sobre vivos. No extrapolar esa razón a la aceleración total. Prueba decorrelada de orden, filtros y resultados.
- **Luego:** caché de rutas y regiones con solo datos tocados, listas UI virtualizadas y bootstrap neutral. Perfil de estrés con mapa enorme y guerra fragmentada. Desactivar cada optimización independientemente de las nuevas reglas.
- **Umbrales de piloto, por medir:** ≤10 % incremento p95 por estrategia, ≤5 MiB de gzip adicional por causalidad a 10.000 y ninguna regresión >15 % en guardado/carga o cuadro p95 en la máquina/escenario controlados. Medir intervalos de repeticiones y contrastar degradación funcional. Una corrección de integridad puede justificar coste cuantificado y presupuesto explícito.

[Plan de pruebas](10-PLAN-DE-PRUEBAS.md) · [Entorno regional](05-MUNDO-VIVIENTE.md) · [Roadmap](11-ROADMAP-MAESTRO.md)
