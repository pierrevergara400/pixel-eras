# Rendimiento y optimización previa

La puerta técnica partió del commit `cfaf91f`, con estrategia nacional activa. Pasaron 52 pruebas de Node y 36 comprobaciones de Edge. Las tres semillas de 1.000 años y el continente 42 de 5.000 y 10.000 reprodujeron sus huellas de The Will of Nations. El laboratorio midió por separado la fase de simulación, guardado, carga y tamaño comprimido. RSS y heap se muestrean cada 25 años. El pico de proceso incluye también serialización y carga.

| Continente 42 | Guardado | Registro estratégico marginal | Archivo causal marginal | Anclas marginales | Casas marginales | Personajes vivos / acumulados |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1.000 | 836.953 B | 30.209 B | 26.968 B | 6.065 B | 3.377 B | 280 / 3.488 |
| 5.000 | 6.531.385 B | 232.225 B | 339.103 B | 156.732 B | 22.542 B | 115 / 26.404 |
| 10.000 | 10.230.723 B | 371.684 B | 506.247 B | 297.433 B | 48.151 B | 32 / 40.219 |

Cada margen compara el mismo mundo recargado con una copia de su raíz que omite una colección. Las cifras no se suman porque la compresión y las referencias son compartidas. Las anclas conservan hechos que pueden haber salido de la crónica operativa. En la repetición activa a 1.000 años, personajes, ciudades y guerras aportaron 251.878, 65.458 y 19.163 B marginales, respectivamente. El aumento de actores históricos es mucho mayor que el del conjunto vivo. [Medición marginal por colecciones](evidencia-1000.json).

| Años | Simulación | RSS muestreado | Heap muestreado | Guardar | Cargar |
| --- | ---: | ---: | ---: | ---: | ---: |
| 1.000 | 11,16 s | 199,33 MiB | 113,08 MiB | 0,64 s | 0,37 s |
| 5.000 | 183,90 s | 544,70 MiB | 384,70 MiB | 5,03 s | 3,26 s |
| 10.000 | 361,52 s | 683,29 MiB | 453,17 MiB | 6,47 s | 4,58 s |

La consulta de relaciones causales reutiliza el acontecimiento ya obtenido y forma el texto solo para la página visible. Conserva el recuento y las lagunas antes de paginar. El índice inverso causal y el índice del Observador se reconstruyen a demanda; el codificador comparte objetos citados en más de una colección. La fase institucional usa un conjunto en memoria de filas que aún operan o pueden reactivarse, reconstruido al cargar. La fase retiene los acontecimientos históricos y evita un recorrido periódico por las filas extinguidas.

La ampliación se acotó a cuatro familias activables. Se adoptó un objetivo de menos de 2 % de crecimiento marginal del guardado por el registro institucional y se compararon tiempo y memoria contra las mismas semillas. Un aumento global superior a 15 % de tiempo o guardado o a 20 % de memoria requiere perfilar antes de añadir familias. Las simulaciones activas pueden producir mundos de distinto tamaño.

[Base 1.000](base-1000.json) · [Base 5.000](base-5000.json) · [Base 10.000](base-10000.json) · [Rendimiento de la fase anterior](../PIXEL_ERAS_WILL_OF_NATIONS/17-RENDIMIENTO.md).
