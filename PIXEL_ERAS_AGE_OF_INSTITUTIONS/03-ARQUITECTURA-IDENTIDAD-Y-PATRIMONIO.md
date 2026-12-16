# Arquitectura de identidad y patrimonio

`sim.institutions` contiene el modo, las familias habilitadas y filas de identidad por ID `z`. Cada fila apunta al objeto del productor. El formato guarda la referencia una vez y conserva la identidad del objeto compartido al cargar. Las casas se localizan por su objeto `houses2`, las sedes educativas y patrimoniales por sus objetos urbanos, y los monasterios, órdenes y organizaciones por su registro canónico.

La fila separa sede, soberanía observada, fundación documentada, estado, traslados, cambios de control y hechos confirmados. Las últimas doce sedes, cambios de soberanía y referencias destacadas se conservan por ficha. Los acontecimientos anclados permanecen consultables independientemente de esa ventana. La ficha toma el patrimonio y las finanzas del productor, y la riqueza de una casa extinta se muestra como última riqueza conservada.

El índice de objetos y sedes y el conjunto de trabajo usan memoria reconstruible. La inicialización recorre las entidades una vez y comparte las referencias de las conurbaciones. Si se vuelve a encender el módulo, la identificación por objeto evita duplicar las filas que se conservaban.

[Implementación](../js/institutions.js) · [Formato](../js/save.js).
