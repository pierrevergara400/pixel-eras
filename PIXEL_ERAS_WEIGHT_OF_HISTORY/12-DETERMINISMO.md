# Determinismo

La referencia inicial fue el árbol local de Foundations sobre `ee50409` (`main`), formato 2 y reglas 2. Su diff de archivos ya rastreados, calculado con `git diff --binary | git hash-object --stdin` antes de editar, dio `5691f627f254a5a4d35cf82dd162d6bc88a63f63`. La línea base representa también las extensiones locales no rastreadas que cargaba el HTML.

La proyección compara año, RNG, serial, ciudades, Estados, personajes, guerras, religiones, culturas y crónica. Las tres semillas continentales a 1.000 años coincidieron entre activo e inactivo. La semilla 42 coincidió también con la línea base posterior a Foundations. La comparación se limita al conjunto medido y a la proyección publicada.

La instrumentación escribe en su registro, anclas e índices. El filtro de poda mantiene la selección previa de la crónica y sigue disponible para el Director, las rarezas, el Cronista y las memorias. El archivo no usa RNG ni emite noticias. Las fórmulas de aparición de Emperador y semidioses quedaron intactas.

| Mundo natural | Comparación | Resultado |
| --- | --- | --- |
| Continental pequeño, 42, 43, 44 a 1.000 | A/B | Proyección, RNG y serial idénticos. |
| Continental pequeño, 42 a 5.000 | A/B | Proyección, RNG y serial idénticos. |
| Continental pequeño, 42 a 10.000 | Foundations | Proyección, RNG y serial idénticos. |
| Archipiélago pequeño, 808 a 5.000 | Foundations | Proyección, RNG y serial idénticos. |
| Continental mediano, 42 a 1.000 | Foundations | Proyección, RNG y serial idénticos. |

Las huellas y configuraciones se encuentran en [1.000 años](continental-1000.json), [A/B a 5.000](continental-5000-off.json), [10.000 años](continental-10000.json), [archipiélago](archipielago-5000.json) y [mundo mediano](mediano-1000.json).

Los hooks de `log` preexistentes están en `events.js`, `mapview.js` y `memory.js`. `decline.js` lo silencia temporalmente y cambia importancia de algunas noticias. Las promociones o reclasificaciones posteriores incluyen `events.js`, `coin.js`, `doctrine.js`, `legends.js` y `merchants.js`. Las retractaciones observadas proceden de `peoples.js`, `memory.js` y `doctrine.js`. Referencias a vigilar incluyen hitos, mitos, rarezas, cola de sagas y presagios.

Las extensiones como `legends.js`, `peoples.js` y `spheres.js` pueden capturar excepciones dentro de la fase. El laboratorio registra su salida de error. El archivo certifica solo que el productor instrumentado emitió la entrada y se alcanzó el cierre anual.

El inventario textual entrega archivo, línea, columna y expresión para 434 emisiones directas y 142 capturas de excepción, además de envoltorios, cambios de importancia, anclas y retractaciones. Los recuentos son coincidencias estáticas en el árbol de entrega. Las llamadas a través de alias, las frecuencias de ejecución y la criticidad requieren análisis adicional. [Inventario CSV](inventario-productores.csv).
