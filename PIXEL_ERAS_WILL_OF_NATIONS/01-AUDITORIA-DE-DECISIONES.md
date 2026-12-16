# Auditoría de decisiones

La referencia fue `4e7b4a6` en `main` con árbol limpio. Antes de introducir reglas se ejecutaron 41 pruebas Node y 32 comprobaciones en Edge, además de una nueva corrida continental para las semillas 42, 43 y 44. El inventario usa [auditoría](../SIMSIM_AUDIT/README.md), [plan de evolución](../SIMSIM_EVOLUTION/03-INTELIGENCIA-ESTRATEGICA.md), [Foundations](../PIXEL_ERAS_FOUNDATIONS/00-RESUMEN.md), [contrato causal](../PIXEL_ERAS_WEIGHT_OF_HISTORY/03-CONTRATO-DE-ACONTECIMIENTOS.md) y [dossier de The Observer](../PIXEL_ERAS_OBSERVER/17-DOSSIER-DE-MUNDO.md).

| Productor | Condiciones, RNG y efectos | Punto de integración |
| --- | --- | --- |
| `sim.updateDiplomacy`, `aggression` y `declareWar` | Vecinos vivos, relación en paz y año posterior a la tregua. Opinión actualizada con ruido, religión, cultura, vasallaje, comercio, ideología, matrimonio y agravio. Cada lado que llega a su prueba consume una tirada. | Umbral de agresión ordinaria después de sus guardas. |
| `titles.dejureClaim` y `memory.casusBelli` | Derecho de título, condados, vigencia y propietario. Los agravios de memoria influyen en la hostilidad y tienen sus caducidades. La selección de reclamación de jure usa su propia tirada al declarar. | Reusar la reclamación como condición y mantener la selección original del motivo. |
| `sim.makeAlliance` y `spheres` | La rama ordinaria requiere opinión mayor de 45 y dos rechazos previos de agresión. Los árbitros, mediadores y acreedores conservan vetos independientes. | Ajustar la probabilidad de cooperación defensiva, conservando el umbral y la relación en paz. |
| `sim.updateWars`, `warfare` y `endWar` | Desgaste, puntuación, asedio y diplomacia influyen en la tirada de paz. Ausencia de un bando fuerza desenlace. El resultado aplica cesión, vasallaje, memoria, títulos y tregua. | Umbral de paz en conflictos ordinarios y costosos, con el mismo resultado por puntuación. |
| `politics.tradeGen` y `tradeStep` | Complementariedad, tamaño, distancia, puertos, cupo y ruta trazable. Guerra y cierre bloquean comercio exterior. El orden de candidatos carece de tirada. | Ajustar el orden de alternativas conocidas, manteniendo valor y contabilidad. |
| `merchants.debtOf`, `coin.ecoStep`, `economy` | Préstamos, reservas, ingresos, precios, acreedores y condiciones estamentales. Un acreedor puede vetar o reclamar pagos en guerra. | Usar deuda observada y reservas como insumo; conservar las reglas de crédito y pago. |
| `ambitions` y `polities` | Los personajes conservan ambiciones y usan poder, prestigio, oportunidades, incompatibilidades y tiradas propias. Las facciones políticas pueden sustituir al gobernante. | Revisar el mandato tras una sucesión sin cambiar el sistema personal. |
| `merchants.revolutionStep` y `laws.lawStep` | Legitimidad, presión de estamentos, regímenes, era y probabilidades condicionan reformas y revoluciones. | Una futura integración requiere conservar veto, presión y coste. |
| `knowledge.knownStep` y `doctrine` | Descubrimiento, mapas compartidos, saber, religión e influencia con registros y cadencias distintos. | El piloto usa contactos propios; espionaje, patrocinio y religión permanecen en sus productores. |

[Línea base JSON](base-observer.json) · [Edge de base](base-edge.json) · [Guerras prolongadas](12-GUERRAS-Y-PAZ.md).
