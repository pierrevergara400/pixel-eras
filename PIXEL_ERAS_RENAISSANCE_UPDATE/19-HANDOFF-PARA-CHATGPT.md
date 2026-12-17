# Handoff para ChatGPT · Renaissance 1.8.5

## Entrega

Perfil Renaissance para mundos nuevos con guardado de reglas 8. El formato 2 permanece compatible y las partidas anteriores mantienen su perfil. La caché de geometría territorial es equivalente en las trayectorias comparadas. La actualización añade auditoría de Grandes Obras, control de rareza mundial, reclasificación urbana, el Heredero Imposible dentro del exilio, evaluación temporal de la profecía de cambio de manos, peregrinos sobre rutas existentes y renovaciones visuales y de Observador.

| Área | Cambios principales |
|--|--|
| Motor y rutas | [sim.js](../js/sim.js), [build.js](../js/build.js), [politics.js](../js/politics.js), [save.js](../js/save.js) |
| Obras y conservación | [great-works.js](../js/great-works.js), [Laboratory](../tools/laboratory.cjs) |
| Exilio, religiones y mito | [peoples.js](../js/peoples.js), [doctrine.js](../js/doctrine.js), [emperor.js](../js/emperor.js), [legends.js](../js/legends.js), [mythology.js](../js/mythology.js) |
| Escena, estado visual e inspección | [renaissance-map.js](../js/renaissance-map.js), [render.js](../js/render.js), [main.js](../js/main.js), [mythology-ui.js](../js/mythology-ui.js), [observer-stories.js](../js/observer-stories.js) |
| Validación | [renaissance.test.cjs](../test/renaissance.test.cjs), [browser-smoke.cjs](../test/browser-smoke.cjs), [resultados](17-RESULTADOS.md), [matriz](02-MATRIZ.md) |

La compuerta del Emperador se verifica analíticamente sobre semillas uniformes y por barrido de 200.000. A 10.000 años y trayectoria equivalente, territorio bajó un 89,8 % y el avance observado un 14,5 %. La corrida con reglas nuevas acumuló mayor coste en rutas. El tiempo total depende de comercio y fases restantes. El diagnóstico de conservación registró 34.072 intentos a 10.000 años. La falta de madera, metal y la bancarrota encabezaron los bloqueos y quedó una obra operativa. Los préstamos finalistas y nuevos sistemas de precios quedan pendientes, y se mantienen los costes vigentes.

## Pendientes que condicionan la consolidación

- La [matriz](02-MATRIZ.md) recoge los 79 apartados. Prioridades pendientes incluyen gasto por individuo o sector, contratos patrimoniales y financiación de obras, custodia de libros por copia, validación integral de sucesiones, genealogías lingüísticas, indicadores largos de degradación y renovación gráfica de ejércitos, barcos y más escenarios urbanos.
- Una corrida a 20.000 años necesita tiempo y medición adicionales. Las pruebas actuales no establecen ausencia de fugas de memoria ni una aceleración global del 20–30 %. El I/O de auditoría y la revisión de rutas en Renaissance tienen costes que se deben medir con la misma trayectoria.
- Las alertas, mapas cartográficos y fichas de eras existentes pueden ampliarse desde los eventos y snapshots confirmados. Falta disponibilidad histórica para reconstruir cobertura cultural, ferroviaria o religiosa exacta entre capturas.

## Dependencias de Beyond the Human Age

- **Trabajo y energía.** La economía de [economy.js](../js/economy.js) modela producción y demanda agregadas por bienes. Un mercado laboral por sector, energía y cadenas industriales necesitan identidades y balances antes de estudiar automatización. El comercio y las obras ya ofrecen consumidores de capacidad verificables.
- **Innovación y ciencia.** [knowledge.js](../js/knowledge.js) y [figures.js](../js/figures.js) dan adopción, descubrimientos y conocimiento perdido. Hay que medir descubrimientos originales frente a adopciones, y enlazar proyectos de ciencia y custodia documental sin dar progreso por año.
- **Salud y demografía.** Los agregados de cohortes y productores de desplazamiento necesitan contabilidad anual por nacimientos, muertes y cambios legítimos antes de usar salud o longevidad como consumidores de política.
- **Instituciones y política.** Créditos, objetivos nacionales y escuelas pueden alojar decisiones nuevas una vez que se distingan financiación finalista, autoridad de investigación y sostenibilidad. Las tensiones nuevas deben entrar en productores de decisiones existentes.
- **Escala.** El siguiente presupuesto debe medir rutas, economía, archivo y persistencia sobre la trayectoria de referencia, y añadir escenarios grandes con series de RSS, latencia y, si es viable, 20.000 años. La caché de relieve ya libera margen dentro de territorio.
