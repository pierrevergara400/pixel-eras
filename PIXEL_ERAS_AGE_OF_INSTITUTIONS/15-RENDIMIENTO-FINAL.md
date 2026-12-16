# Rendimiento final

| Ensayo activo | Tiempo total | Fase institucional | RSS / heap muestreados | Guardado | Registro institucional marginal |
| --- | ---: | ---: | ---: | ---: | ---: |
| Continente 42, 5.000 | 201,82 s | 264 ms | 523,8 / 343,3 MiB | 6.523.080 B | 20.673 B |
| Continente 42, 10.000 | 369,12 s | 649 ms | 572,4 / 379,2 MiB | 9.877.789 B | 45.207 B |
| Archipiélago 808, 5.000 | 127,09 s | 242 ms | 425,5 / 246,9 MiB | 5.318.359 B | 19.827 B |
| Mundo mediano 42, 1.000 | 14,37 s | 13,4 ms | 193,5 / 100,8 MiB | 1.058.579 B | — |
| Mundo grande 42, 500 | 2,96 s | 5,2 ms | 118,1 / 39,3 MiB | 769.529 B | — |

En el continente, respecto a la línea base activa de The Will of Nations, el tiempo total subió 9,7 % a 5.000 y 2,1 % a 10.000. El RSS muestreado bajó 3,8 % y 16,2 %, y el guardado total bajó 0,1 % y 3,4 %. La capa institucional representó aproximadamente 0,32 % y 0,46 % de cada guardado activo del continente. Se comparan trayectorias completas y el número de entidades cambió. El experimento de omisión en la misma copia aísla mejor el coste de datos del registro.

El guardado continental de 10.000 tardó 9,26 s frente a 6,47 s en la base, y su carga tardó 4,74 s frente a 4,58 s. La serialización explica la mayor parte de ese aumento. El archipiélago superó el objetivo de tiempo global frente a su referencia de la Fase VI, de 98,30 s a 127,09 s, mientras la fase nueva tomó 0,24 s. El guardado archipelágico pasó de 4.654.742 a 5.318.359 B. Ambas simulaciones generaron historias distintas y los tiempos se obtuvieron bajo cargas diferentes del equipo.

Tres repeticiones alternadas por modo, en procesos separados para el mundo grande a 500 años, conservaron las mismas huellas del mundo y de los productores. La mediana pasó de 1,60 a 1,68 s (+4,6 %), el RSS de 119,58 a 119,74 MiB y el guardado de 769.352 a 769.529 B. La mediana de la fase institucional fue de 3,18 ms. [Repeticiones](repeticiones-grande-500.json).

En la medición por familia del archipiélago a 2.500 años, las revisiones de casas sumaron 19,0 ms, bancos urbanos 9,9 ms, órdenes 2,3 ms, monasterios 1,0 ms y organizaciones 0,8 ms. La fase completa empleó 60,1 ms. El continente a 3.100 años ejercitó también escuelas y museos. Sus revisiones sumaron 4,0 ms y 4,4 ms respectivamente. Las casas tomaron 18,5 ms, bancos urbanos 21,1 ms, órdenes 4,7 ms y organizaciones 1,1 ms. La fase completa empleó 91,6 ms. [Perfil continental por familia](perfil-continental-por-familia.json).

[Continente 5.000](activa-5000.json) · [Continente 10.000](activa-10000.json) · [Archipiélago 5.000](archipielago-5000.json) · [Perfil por familia](perfil-por-familia.json) · [Medición inicial](02-RENDIMIENTO-Y-OPTIMIZACION-PREVIA.md).
