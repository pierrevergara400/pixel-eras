# 05 · Compatibilidad de partidas

| Aspecto | Comportamiento |
|---|---|
| V1 | El lector soporta un archivo real de la base de auditoría. Reconcilia la pertenencia derivada e inicializa anclas verificables en memoria. No cambia el archivo de origen, nombres, IDs o hechos pasados. |
| V2 | El contenedor lleva versión de formato `v:2` y versión de reglas `rules:2`. Conserva arrays tipados, RNG, ciclos Map/Set y referencias compartidas del grafo. Perfiles, cursor y estados de fallo no forman parte del archivo. |
| Futuras/desconocidas | Rechazo controlado antes de decodificar el grafo. Gzip truncado, JSON corrupto y referencias internas inválidas también se rechazan. |
| Sueños y linajes | Los nuevos arcos resuelven la marca inválida de Cruzada en la siguiente etapa aplicable. Las fechas V1 incompatibles se señalan; ni movimiento demográfico ni fusiones antiguas se inventan a partir de datos faltantes. |
| Año en curso/fallo | El botón de guardar completa una fase sana. Ante fallo crítico no guarda ni exporta la partida parcial. La interfaz ofrece un checkpoint anterior o permite abrir la lista de guardados. Recuperar vuelve al año del último checkpoint, no al inicio del año dañado automáticamente. |

El fixture [V1](../test/fixtures/pixel-eras-v1.pxe) se generó con `git show ee50409` para los scripts publicados, escenario isla, tamaño pequeño, semilla 42, año 100. Se probó cargar, guardar como V2 y reproducir el año siguiente; en Edge también se cargó el V1 y se reanudó hasta 101. El propio laboratorio mide persistencia de mundos nuevos con `--save`. No hubo prueba de cada versión experimental previa a V1. [Serializador](../js/save.js) · [Pruebas](../test/foundations.test.cjs) · [Navegador](../test/browser-smoke.cjs)
