# Ingeniería y compatibilidad

## Territorio

Antes se repetía un Dijkstra por ciudad en cada año. La geometría del radio, el bioma y la tabla de costes permanecen constantes en la implementación actual. Se conserva en una WeakMap por simulación el vector de casillas y costes por centro y radio. El acumulador recalcula influencia con la población contemporánea, recorre ciudades en orden canónico y suma comida y recursos en el mismo orden de casillas. La destrucción borra la caché de la ciudad. La carga reconstruye huellas al primer avance. Si un productor futuro cambia el coste base puede invalidar explícitamente mediante `invalidateTerritoryFootprints`. No se introdujo una autoridad territorial alternativa.

Las dos comparaciones de 1.000 años conservaron huella, RNG, serial, archivo y proyección física frente a la línea base. La prueba dirigida compara contra el Dijkstra sin reutilización tras crecimiento, cambio de dueño y pérdida de ciudad. La caché aplana las huellas en arrays tipados. El empleo total de memoria y el muro de tiempo siguen condicionados por rutas, economía, crónica y persistencia.

## Rutas y puertos

Las búsquedas Renaissance incluyen presupuesto de nodos en la clave. Evitan reutilizar el resultado de una búsqueda de 4.000 nodos en una consulta de 15.000. Infraestructura ordinaria invalida caminos terrestres una vez por pulso sólo si cambia la clase de coste de alguna casilla. Las calzadas reutilizan esa invalidación. Las rutas marítimas quedan fuera del coste terrestre. El comercio deja inactiva una ruta mercante marítima si cualquiera de sus extremos pierde el puerto. La reconstrucción parcial por ruta requiere conocer el ámbito completo de una búsqueda, incluidas alternativas sin usar. Son cambios de reglas nuevas y pueden mover la trayectoria.

## Persistencia e invariantes

Formato 2 continuo. Reglas 8 se distinguen por un perfil persistente desde creación. Las partidas legadas retienen su semántica y las nuevas reconstruyen la caché de relieve con los mismos datos originales. El códec omite los callbacks diagnósticos. La suite verifica V1, V2, años completos, recuperación de errores de motor y propagación persistente.

Laboratory mide fases, años completos, p50, p95, p99 y máximo, e informa tiempos de codificación, gzip y carga. Se incluyen memoria tras guardado y carga, pico de proceso durante la corrida y RSS/heap del avance. La medición puntual al terminar I/O no equivale al pico exclusivo de esa operación. El perfil de almacenamiento compacto y los workers quedan pendientes. La medición marginal vuelve a codificar el mismo grafo, con una sola colección retirada cada vez.

El laboratorio comprueba propietarios, población y cohortes al cierre. `--audit-invariants` añade clases de anomalías por cargo político, ejército, ruta, sede institucional, calzada y anclas de leyenda cada 25 años. Los ejemplos de anomalías quedan acotados por clase y tienen año y contexto de configuración en el informe. Las reglas sobrenaturales conservan sus propias excepciones en los productores. Esta validación es observacional y no corrige los datos que detecta.
