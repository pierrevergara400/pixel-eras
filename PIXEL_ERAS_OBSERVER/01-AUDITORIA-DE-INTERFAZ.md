# Auditoría de interfaz

Punto de partida `d94e345` en `main`, con árbol limpio. Antes de editar pasaron 36 pruebas de Node y 20 comprobaciones de Edge. La línea base también se repitió en Laboratory a 1.000 años con el archivo activo y guardado aislado. [Edge](base-edge.json) y [Laboratory](base-laboratory.json).

| Superficie | Comportamiento comprobado en la base |
| --- | --- |
| Atlas y buscador | Filtros y ordenaciones propios por categoría. Varias listas se cortaban entre 150 y 200 filas; la búsqueda global recorría las entidades y ofrecía hasta 40 resultados. |
| Fichas y Crónica | El inspector navegaba por refs tipadas. El evento podía abrirse por ID, con un máximo de 24 relaciones por dirección. Muchas fichas consultaban la crónica activa. |
| Director | Recogía noticias por serial y reaccionaba a patrones e importancia. Algunas pausas y saltos de cámara venían activados por defecto. |
| Cronista y mapas | Portadas de siglos, apuestas, logros, capturas RLE cada 25 años, potencias cada 10 y mapas de cierre de siglo. Las cadencias rara vez coinciden en todas las fechas. |
| Genealogía | Árbol accesible desde personaje y dinastía. La interfaz mantiene su construcción previa y sus controles de cámara propios. |
| Retención | Anclas y ventanas de poda mantienen parte de las referencias. Marcas de mapa, referencias narrativas y huecos previos a Foundations pueden carecer de una entrada consultable. |

El código público de consulta se concentra en `observer-index.js`. Las ampliaciones aprovechan Atlas, fichas, Director y Cronista. Las rutas y superficies anteriores están documentadas en [auditoría previa](../SIMSIM_AUDIT/README.md), [plan de observación](../SIMSIM_EVOLUTION/06-EXPERIENCIA-OBSERVADOR.md), [Foundations](../PIXEL_ERAS_FOUNDATIONS/00-RESUMEN.md) y [The Weight of History](../PIXEL_ERAS_WEIGHT_OF_HISTORY/00-RESUMEN.md).
