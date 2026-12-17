# Handoff para la siguiente entrega de Renaissance

## Integrado

- Caché regional conservadora y A* equivalente en reglas 8. [paths.js](../js/paths.js), [sim.js](../js/sim.js), [build.js](../js/build.js).
- Reutilización de buffers, perfiles económicos, codec de guardado e índices de personas. [economy.js](../js/economy.js), [save.js](../js/save.js), [renaissance-ii.js](../js/renaissance-ii.js).
- Cadena física de materiales, repoblación forestal, presupuesto de construcción, contratos mercantiles y conservación intermitente. [great-works.js](../js/great-works.js), [environment.js](../js/environment.js), [merchants.js](../js/merchants.js).
- Escuelas con subvención y publicaciones, ejemplares con identidad material, peregrinos como transmisores, genealogía observacional y registros de época. [national-strategy.js](../js/national-strategy.js), [renaissance-ii.js](../js/renaissance-ii.js), [mythology.js](../js/mythology.js), [history.js](../js/history.js).
- Atlas modular, jerarquía de etiquetas, panel, artefactos y obras con enlaces a sus antecedentes. [renaissance-atlas.js](../js/renaissance-atlas.js), [render.js](../js/render.js), [ui.js](../js/ui.js), [observer-ui.js](../js/observer-ui.js).

Las reglas 9 sólo se aplican a nuevos mundos de navegador o laboratorio explícito. Las optimizaciones de equivalencia se aplican también a partidas legadas. Mantener las pruebas de RNG, serial, huella física, compatibilidad V1/V2 y reposición de archivo después de cargar.

## Dependencias restantes

1. **Economía laboral.** La cuenta sectorial limita capacidad de obra, pero no rige toda la producción. Se necesita una fuente de empleo efectiva, demanda de trabajo, salario, movilidad y una unidad de trabajo común antes de que dos productores compitan por esa capacidad.
2. **Banca y autonomía.** Los bancos urbanos no tienen capital y cartera como las casas mercantiles. Antes de prestar desde esas entidades, registrar origen del capital, responsabilidades de balance y liquidación. Gremios, partidos y sindicatos requieren afiliación y consumo de recursos; órdenes religiosas requieren presupuesto y sucesión institucional verificados.
3. **Política y sociedad.** El objetivo científico ya consume presupuesto. Hegemonía marítima requiere arsenal y control de corredor; reforma requiere costes y competencias; reconciliación religiosa y restauración deben entrar a sus productores. Las ramas iniciadas por matrimonio o guerra civil necesitan una autoridad de legitimidad desvinculada de filiación.
4. **Cultura.** Diásporas, lenguas híbridas y revitalización precisan seguir comunidades de origen y descendencia con continuidad. La influencia de una leyenda sobre legitimidad y protección patrimonial requiere un consumidor legítimo con límites y una prueba de efectos.
5. **Conocimiento.** El índice tecnológico del primer descubrimiento y el modelo de copia son independientes. Un vínculo entre texto e invención necesita evidencia de que el texto describe una técnica reconocida y una revisión confiable por un actor experto.
6. **Visual.** Faltan variantes completas de conurbación, daño, nómadas, comercio y personajes. La vista cartográfica consume puntos históricos; para capas consultables de detalle hacen falta deltas versionadas y comparación de identidad, no sólo el relato del presente.
7. **Rendimiento.** No se investigó un grafo de caminos jerárquico que conserve los empates exactos. La compresión asíncrona fuera del hilo requiere presupuesto de transferencia o un snapshot preparado de forma incremental. La memoria por colección y detección de fugas tras cambiar mundos necesitan una batería más larga y repetida.

Los estados y referencias para los 79 puntos originales están en la [matriz de cierre](01-MATRIZ-DE-CIERRE.md). La expansión Beyond the Human Age sigue fuera de esta entrega.
