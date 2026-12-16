# Pixel Eras · Fase II — Plan maestro de evolución

## Decisión central

Pixel Eras debe seguir siendo un universo autónomo. El observador puede seguir a un personaje, una ciudad o un Estado, y el modo rol sigue disponible. El desarrollo propuesto favorece situaciones que surgen de decisiones, dependencias y consecuencias duraderas. El primer resultado visible debería ser poder abrir una guerra, una migración o un colapso y seguir su historia desde las condiciones que lo hicieron posible hasta sus efectos posteriores.

**Base verificada:** HEAD `ee5040962dc79c9a865f701a830216c01acbf961`. Coincide con la auditoría y `git diff ee50409` no mostró cambios en archivos versionados. La carpeta de auditoría estaba presente como material no versionado. No se identificaron reparaciones posteriores. Que una ruta de riesgo siga presente no prueba que cause fallos en todas las partidas. [Auditoría](../SIMSIM_AUDIT/README.md) · [Foundations](01-FOUNDATIONS.md)

- **Verificado:** 65 scripts clásicos distribuidos por HTML, un año en 13 fases, generadores entre cuadros, guardado gzip versión 1. En una corrida aislada se alcanzó el año 10.000 con 35.822 personajes, 867 Estados históricos, 1.339 guerras, 64.801 IDs asignados de crónica y 18.013 entradas retenidas. En el año 9.998 la mayor potencia listó el 93,6 % de las ciudades vivas. Se reprodujeron huellas parciales en años 100 y 1.000. [Arquitectura](../SIMSIM_AUDIT/01-arquitectura.md) · [Evidencia larga](../SIMSIM_AUDIT/prueba-42-10000.json)
- **Verificado:** la Cruzada quedó sin resolución en la prueba dirigida, la máscara costera afectó una ciudad interior, la migración focal excedió una cohorte y la conurbación perdió composición. Se observó una diferencia de edad progenitor–hijo de once años, sin atribuir su productor concreto. [Cruzada](../SIMSIM_AUDIT/prueba-42-500-cruzada.json) · [Pruebas focales](../SIMSIM_AUDIT/prueba-focal.json)
- **Inferencia:** la oportunidad narrativa de mayor alcance es conectar los cambios ya simulados: crédito, comercio, guerra, hambre, migración y memoria. La oportunidad computacional más inmediata es medir y reducir trabajo repetido sobre históricos, rutas y render, con índices verificables y mantenimiento proporcional a cambios.
- **Propuesta:** primero congelar una línea base y corregir invariantes. Después añadir causalidad compatible, medirla, exponerla en las fichas existentes y probar estrategias que cambien decisiones reales. Instituciones, ecología, futuros y mitos amplían esos sistemas a través de pilotos.
- **Pendiente:** experiencia en navegador, mapas grandes, guardado tardío, atribución fina por fase, frecuencia empírica de sucesos raros y compatibilidad con archivos históricos. Los presupuestos y umbrales del plan son metas de diseño sujetas a medición.

La base consultada comprende los siete documentos de auditoría, sus trece salidas JSON, el ejecutor con VM y los índices de código, azar y cadencias. El plan conserva Pixel Eras como nombre del juego. `SIMSIM_AUDIT` y `SIMSIM_EVOLUTION` son nombres de carpetas existentes o solicitados. [Cobertura](../SIMSIM_AUDIT/06-cobertura.md) · [Experimentos](../SIMSIM_AUDIT/05-pruebas.md) · [Azar](../SIMSIM_AUDIT/azar.tsv) · [Cadencias](../SIMSIM_AUDIT/cadencias.tsv)

## Documentos

| Documento | Entregable |
|---|---|
| [01 · Foundations](01-FOUNDATIONS.md) | 14 problemas, mínimos, soluciones estructurales y compatibilidad |
| [02 · Causalidad histórica](02-CAUSALIDAD-HISTORICA.md) | Contrato del evento, archivo selectivo, coste y experiencia |
| [03 · Inteligencia estratégica](03-INTELIGENCIA-ESTRATEGICA.md) | Utilidad, cadencias, acciones e instrumentación |
| [04 · Instituciones](04-INSTITUCIONES.md) | Identidad y ciclo de vida con adaptación de entidades existentes |
| [05 · Mundo viviente](05-MUNDO-VIVIENTE.md) | Regiones, ambiente, invalidación y migración |
| [06 · Experiencia del observador](06-EXPERIENCIA-OBSERVADOR.md) | Atlas, crónica, fichas, mapas y dirección |
| [07 · Futuro tecnológico](07-FUTURO-TECNOLOGICO.md) | Trayectorias alternativas y alcance de los cambios |
| [08 · Mitos y leyendas](08-MITOS-Y-LEYENDAS.md) | Equivalencias, candidatos, desenlaces y medición |
| [09 · Arquitectura y rendimiento](09-ARQUITECTURA-Y-RENDIMIENTO.md) | Registro incremental de sistemas, índices y presupuestos |
| [10 · Plan de pruebas](10-PLAN-DE-PRUEBAS.md) | Pirámide, invariantes, semillas y métricas |
| [11 · Roadmap maestro](11-ROADMAP-MAESTRO.md) | Dependencias y puertas de salida |
| [12 · Backlog](12-BACKLOG.md) | Tareas priorizadas, alcance y reversión |
| [13 · Preguntas de diseño](13-PREGUNTAS-DE-DISENO.md) | Decisiones del creador y propuestas de partida |
| [14 · Handoff](14-HANDOFF-PARA-CHATGPT.md) | Evaluación autónoma y primeras diez tareas |

Esta fase entrega documentación. El repositorio del juego, sus configuraciones y partidas quedan fuera de la intervención.
