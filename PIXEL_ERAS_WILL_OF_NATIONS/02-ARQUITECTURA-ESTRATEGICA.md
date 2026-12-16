# Arquitectura estratégica

`sim.national` es un registro lateral versión 1. `states` indexa por ID de Estado. Cada ficha estratégica guarda serial local, gobernante revisado, doctrina vigente, intereses, hasta tres planes ordenados, última revisión y hasta ocho resultados. Cada plan conserva identidad local, actor, familia, objeto, fechas, condiciones, nivel de riesgo, progreso y hasta seis operaciones.

La fase «estrategia» se intercala después de vecinos y antes de diplomacia solo cuando un modo la necesita. Se revisa por `(año + id) % 5`, y se adelanta si cambia el gobernante o llega una señal de paz o soberanía pertinente. Los índices de rutas y préstamos se generan una vez por pulso con candidatos. No se escanean pares globales.

Una operación cruza del plan a un productor existente. Las noticias, costes y pérdidas proceden de dicho productor. El id de un proyecto se resuelve como Estado más serial local, separado del serial de crónica. Las estadísticas y el muestreo de ejemplos mantienen límites explícitos.

La fase anual y el checkpoint ya existentes delimitan la confirmación. El formato V2 guarda los Map, referencias y contexto. [Compatibilidad](18-COMPATIBILIDAD.md).
