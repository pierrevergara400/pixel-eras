# Rendimiento final

Se midió el tiempo de avance, las fases del perfil, el máximo muestreado de heap y los bytes comprimidos con la misma codificación que usa el laboratorio. El tamaño marginal se obtiene recodificando el mismo mundo tras retirar únicamente `greatWorks`. El tiempo inclusivo de obras forma parte de economía y saga.

| Mundo | Años | Avance | Obras dentro de economía | Heap máximo muestreado | Guardado | Marginal de obras |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Continente pequeño 42 | 5.000 | 216,69 s | 730,80 ms | 364,54 MiB | 7.217.366 B | 4.890 B |
| Archipiélago pequeño 808 | 5.000 | 104,23 s | 348,72 ms | 243,50 MiB | 5.678.792 B | 3.961 B |
| Continente pequeño 42, primer pase | 10.000 | 451,15 s | 1.291,46 ms | 513,33 MiB | 12.580.862 B | 5.177 B |
| Continente pequeño 42, récords por obra y autonomía mercantil | 10.000 | 374,33 s | 1.091,15 ms | 482,09 MiB | 12.650.435 B | 4.313 B |

En el continente de 5.000 años, territorio consumió 44,86 s, economía 36,20 s, rutas 19,64 s y ambiente 0,76 s. En el archipiélago, los mismos tiempos fueron 17,97 s, 8,16 s, 11,00 s y 0,81 s. Los perfiles completos incluyen mediana, p95 y máximo por fase. El guardado continental tomó 7,02 s y la carga 4,11 s. El archipiélago tomó 4,36 s para guardar y 3,23 s para cargar.

La referencia de Fase VIII a 10.000 años en continente pequeño con semilla 42 registró 477,22 s de avance, 332,92 MiB de heap y 575,43 MiB de RSS máximos muestreados, 11.138.974 bytes comprimidos y 7,65 s de guardado. El primer pase activo midió 769,79 MiB de RSS muestreado, 10,19 s de guardado y 5,90 s de carga. Registró 95,79 s en territorio, 92,51 s en economía, 37,87 s en rutas y 1,27 s en ambiente. Las obras representaron el 1,40 % del tiempo inclusivo de economía, con p95 de 1,39 ms por pulso. Parte de las mediciones corrió con otros procesos del laboratorio activos. El tiempo de pared entre trayectorias distintas sirve como referencia de capacidad y el perfil inclusivo mide el productor directamente. [Referencia de la Fase VIII](../PIXEL_ERAS_LIVING_WORLD/final-10000.json) · [Continente a 5.000](activa-5000.json) · [Archipiélago a 5.000](archipielago-5000.json) · [Primer pase de 10.000](activa-10000.json)

El segundo pase largo usó el valor por defecto del laboratorio para autonomía institucional, que activa la familia mercantil. El primer pase activó las cuatro familias institucionales. El segundo pasó por una trayectoria distinta, que comprobó la persistencia de los contadores de récords y reprodujo el siguiente año tras recargar. El productor de obras ocupó el 1,48 % de economía, con p95 de 0,98 ms por pulso. Territorio ocupó 78,91 s, economía 73,94 s, rutas 30,82 s y ambiente 0,99 s. El máximo de RSS muestreado fue 714,18 MiB, con 8,17 s para guardar y 5,45 s para cargar. [Segundo pase de 10.000](activa-10000-final.json)
