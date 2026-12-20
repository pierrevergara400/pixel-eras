# Economía laboral

## Una sola autoridad laboral

`allocateLabor` sigue siendo la única asignación de trabajo por ciudad. En reglas 12 cambia el cálculo de la población activa (`laborPopulation`), que ahora usa la estructura de edades:

- Menores: grupos 0–4 y 5–14.
- Mayores: 65 años o más. Trabajan un 22 % antes de la era 7 y un 6 % después.
- Edad activa: el resto, con una participación de 0,72 + 0,09 × índice sanitario.

`city.laborPopulation` registra residentes, menores, edad activa, mayores, población activa, participación y si la estructura es estimada.

## Personal de instalaciones sin doble asignación

`powerPrepare` asigna el personal de cada instalación dentro de su sector: minería para minas y pozos, industria para molinos, centrales y red, comercio para depósitos y estaciones, y servicios para hospitales. La suma asignada por sector nunca supera el trabajo de ese sector. El laboratorio lo comprueba cada año (anomalía `facilityLabor`). Si falta personal, la instalación funciona con la fracción disponible y deja una señal de exposición `personal de instalaciones`.

El efecto laboral de la minería y la industria (`laborEffect`) descuenta los trabajadores que ya están asignados a instalaciones. Así un minero de una mina de carbón no produce también metal.

## Tareas agregadas

`laborTasks(city)` traduce los sectores a tareas neutrales:

| Tarea | Composición |
|---|---|
| manual | agricultura + minería sin instalaciones + reserva de construcción |
| mecánica | industria sin instalaciones |
| energía | personal de instalaciones industriales y mineras |
| logística | comercio |
| administración | administración |
| cuidados | servicios |
| saber | erudición |

Esta representación no cambia ningún resultado. Prepara una sustitución futura de tareas por automatización sin tocar la autoridad laboral. Aquí no se introduce ninguna automatización.

## Migración laboral

Durante una crisis energética que dura dos pulsos o más, las ciudades con menos del 60 % de su energía industrial y más de 20 trabajadores industriales pueden enviar hasta el 8 % de esos trabajadores, con un límite del 1,5 % de su población. Solo pueden hacerlo hacia la ciudad más poblada del mismo Estado que esté servida al 90 % y conectada por una ruta viva. El traslado usa `movePeople`, conserva cohortes y edades y se registra como pasaje de migración.
