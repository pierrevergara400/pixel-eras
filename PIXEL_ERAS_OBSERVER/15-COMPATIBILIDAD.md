# Compatibilidad

El guardado sigue en V2 y el motor mantiene lectura V1. La copia de preferencias usa el campo opcional `meta.observer`. Los índices de consulta, progreso de paginación, búsquedas y sugerencias descartadas carecen de representación en el mundo persistido.

Las pruebas verifican que el fixture V1 carga, avanza y puede consultarse con datos incompletos. La ronda V2 comprueba referencias del archivo y favoritos, y Laboratory verifica la proyección y el siguiente año tras guardar y cargar. Se usaron partidas nuevas o fixtures dedicados. [Edge](validacion-observer.json) y [Laboratory](dossier.json).
