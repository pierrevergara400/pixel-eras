# Compatibilidad

El formato permanece V2 y conserva la lectura V1. El campo adicional `national` tiene esquema interno 1. Una partida que guardó estrategia activa conserva la marca de reglas 3 incluso si la estrategia se desactiva más tarde. Las partidas activas y sombra guardan los proyectos y su revisión. Las partidas sin este campo entran en modo desactivado sin rellenar el pasado.

El código restaura el archivo causal, la estrategia y las preferencias del observador desde sus respectivos campos. Un ensayo cruzó estados de guerra, sucesión, deuda, objetivo activo y suspensión. Se comprobó igualdad del siguiente año tras cargar. El chequeo de Edge mantuvo el fixture V1 y abrió un proyecto V2 con su favorito.

[Casos Node](../test/strategy.test.cjs) · [Edge](edge-publicacion.json) · [Persistencia de Laboratory](comparacion-activa-1000.json).
