# Determinismo

Las consultas de The Observer almacenan derivaciones en WeakMap. La selección de historias usa importancia, rareza, número de vínculos y el ID para resolver empates. Los mapas de comparación generan su paleta a partir de ID. El RNG y la asignación de `nextEid` permanecen en el motor.

La prueba A/B de Node avanza dos mundos idénticos 300 años. Uno recibe consultas de Atlas, archivo, lugar, recomendaciones, récords y periodos. Compara la huella de la proyección y reanuda ambos lados después del guardado. La corrida continental a 1.000 años se compara con la línea base de The Weight of History. [Pruebas reproducibles](../test/observer.test.cjs) y [proyección a 1.000 años](dossier.json).

El ensayo de Edge avanza 50 años entre mundos equivalentes. Solo un lado abre fichas, usa favoritos y pasa sucesos por el Director. Coincidieron la proyección, el RNG y el serial. La comparación detectó lectores antiguos que materializaban cohortes, leyes, doctrina, fe o textos de presentación al abrir fichas. Esas rutas se hicieron de solo lectura; los productores conservan sus reglas. Las corridas de 1.000 años con archivo activo e inactivo también coincidieron con sus respectivas referencias de la fase anterior. [Edge](validacion-observer.json) y [archivo apagado](archivo-inactivo.json).

Las preferencias y entradas del Director se almacenan en la interfaz. Cambiar velocidad o detener la cámara modifica el tiempo de presentación. Las apuestas y el control de dinastías son intervenciones previas que tienen rutas propias.
