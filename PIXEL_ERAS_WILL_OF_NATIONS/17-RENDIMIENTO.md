# Rendimiento

El laboratorio mide mundos sintéticos reproducibles con Node 24. El RSS es un pico por muestreo y varía con el recolector y la coexistencia de procesos. Los tamaños corresponden a guardados gzip generados en memoria.

| Corrida continental | Tiempo de simulación | RSS muestreado | Guardado gzip |
| --- | ---: | ---: | ---: |
| 500, desactivada, mediana de tres corridas | 1,608 s | 114,9 MiB | 364.674 B |
| 500, sombra, mediana de tres corridas | 1,670 s | 113,9 MiB | 370.168 B |
| 500, activa, mediana de tres corridas | 1,618 s | 114,9 MiB | 367.819 B |
| 5.000, desactivada | 177,1 s | 432,3 MiB | 5.382.320 B |
| 5.000, activa | 179,9 s | 478,8 MiB | 6.509.797 B |
| 5.000, activa, repetición con medición de tamaño | 170,2 s | 571,2 MiB | 6.531.385 B |
| 10.000, referencia histórica | 336,2 s | 507,0 MiB | 8.232.302 B |
| 10.000, activa | 369,9 s | 676,9 MiB | 10.196.379 B |

La repetición a 5.000 años produjo la misma huella que la primera corrida activa. Al quitar temporalmente el registro estratégico de una copia del mismo mundo, el guardado pasó de 6.531.385 a 6.299.160 B. Los 232.225 B del registro representan el 3,6 % de ese guardado y el 20,2 % del aumento frente al caso desactivado. Los 916.840 B restantes incluyen la trayectoria diferente del mundo y sus registros causales. La corrida activa produjo 5.010 entradas adicionales de crónica y 1.124 registros causales retenidos adicionales. La repetición también muestra que el RSS varió aun con la misma huella.

A 1.000 años, en la semilla 42, la fase estratégica tomó 181 ms. Las revisiones acumularon 146 ms, incluidos 55 ms de observación y 42 ms de generación y puntuación de candidatos. La puntuación sola tomó 15 ms de esos 42 ms. Rutas y deuda tomaron otros 18 ms. Los registros de operaciones sumaron 2,2 ms y las 22 escrituras de decisiones en el archivo causal, 0,6 ms. Los productores del motor incluyen el resto del coste de ejecutar cada acción. Edge midió 21 ms para abrir la ficha de Estado, 1,5 ms la de proyecto y 3,4 ms la de decisión en una corrida local. [Perfil detallado](perfil-activo-1000.json) · [Navegador](edge-publicacion.json).

Los tres modos quedaron dentro de los presupuestos iniciales a 500 años. El guardado activo superó el +15 % a 5.000 y 10.000 años, y el RSS muestreado superó el +20 % en la repetición a 5.000 y en la corrida a 10.000. El coste marginal de memoria a largo plazo sigue sin aislarse. La comparación a 10.000 años usa una referencia de The Weight of History. [Repeticiones JSON](repeticiones-500.json) · [Repeticiones CSV](repeticiones-500.csv) · [Base 5.000](base-5000.json) · [Medición de tamaño 5.000](tamano-5000.json) · [Activa 10.000](activa-10000.json) · [Referencia 10.000](../PIXEL_ERAS_WEIGHT_OF_HISTORY/continental-10000.json).
