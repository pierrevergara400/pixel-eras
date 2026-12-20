# Comparación de mundos

Todas las corridas tienen todos los sistemas activos (estrategia, instituciones, ambiente, obras, mitología) y auditoría de invariantes. Tabla completa: [`comparacion-mundos.csv`](comparacion-mundos.csv) y [`comparacion-mundos.json`](comparacion-mundos.json). Serie demográfica y energética del continente de 5.000 años: [`serie-continente-5000.csv`](serie-continente-5000.csv).

**En ninguna corrida hubo errores ni anomalías de invariantes**: edades, combustible, red, yacimientos y energía cuadraron todos los años.

## Semillas 17, 42 y 73 (1.000 años)

| Semilla | Reglas | Población | Ciudades | Estados | Era | e0 | Fecundidad | Muertes por hambruna | Tiempo |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 17 | 11 | 25.615 | 175 | 20 | 3 | — | — | 23 | 15,9 s |
| 17 | 12 | 26.421 | 172 | 20 | 2 | 32,8 | 4,72 | 3 | 7,0 s |
| 42 | 11 | 60.365 | 178 | 17 | 3 | — | — | 1.061 | 13,3 s |
| 42 | 12 | 51.340 | 195 | 19 | 3 | 35,8 | 4,53 | 4.328 | 7,9 s |
| 73 | 11 | 57.580 | 202 | 12 | 3 | — | — | 1.521 | 12,1 s |
| 73 | 12 | 50.415 | 197 | 17 | 3 | 30,8 | 5,06 | 3.455 | 7,5 s |

Los tiempos de reglas 11 son de la sesión de 1.8.8, en otras condiciones: no sirven para comparar. A 1.000 años la población de reglas 12 queda entre un 3 % por encima y un 15 % por debajo de la de reglas 11, con una esperanza de vida preindustrial de 31 a 36 años y una fecundidad de 4,5 a 5,1 hijos por mujer.

## Continente, 5.000 años (semilla 42)

| | Reglas 11 | Reglas 12 |
|---|---:|---:|
| Población final | 970.855 | 871.278 |
| Población en el año 1.000 | 60.365 | 51.340 |
| Ciudades / Estados | 203 / 12 | 217 / 9 |
| Muertes por hambruna (acumuladas) | 6,76 M | 5,05 M |
| Esperanza de vida (e0) | — | 55,6 |
| Fecundidad | — | 3,10 |
| Estados con transición demográfica | — | 20 |
| Carbón extraído / transportado | — | 2.270 / 1.444 |
| Interrupciones de suministro | — | 173 |
| Instalaciones operativas / abiertas | — | 3 / 66 |
| Muertes evitadas por hospitales | — | 32.432 |
| Energía usada / demandada (último pulso) | — | 2.017 / 4.836 |

La serie muestra una transición clara. Del año 100 al 1.600, e0 está entre 32 y 41 años y la fecundidad entre 3,9 y 5,1. Del 3.600 al 5.000, e0 sube de 42 a 57 años, la fecundidad baja de 4,0 a 3,0 y la proporción de mayores de 65 años pasa del 7 % al 11 %.

## Archipiélago, 5.000 años

| | Reglas 11 (semilla 17) | Reglas 12 (semilla 42) |
|---|---:|---:|
| Población | 242.828 | 274.014 |
| Ciudades / Estados / Era | 141 / 8 / 7 | 142 / 9 / 7 |
| e0 / fecundidad | — | 48,9 / 3,71 |
| Carbón extraído | — | 45 |
| Instalaciones operativas / abiertas | — | 0 / 9 |

La corrida de referencia de 1.8.8 usó la semilla 17, así que las cifras **no son una comparación equivalente**. Lo que sí muestran es que en islas casi no hay industrialización: 45 unidades de carbón y ninguna instalación en servicio al final.

## Continente, 10.000 años

| | Reglas 11 | Reglas 12 (solo `house`) |
|---|---:|---:|
| Población | 1.023.279 | 1.020.973 |
| Ciudades / Estados | 150 / 8 | 152 / 14 |
| Muertes por hambruna | 49,2 M | 27,1 M |
| e0 / fecundidad | — | 58,9 / 2,90 |
| Carbón extraído | — | 3.238 |
| Generación eléctrica acumulada | — | 159 |
| Instalaciones operativas / abiertas | — | 8 / 106 |
| Tiempo | 504,5 s | 348,9 s |

La configuración institucional no es la misma, así que los tiempos no se comparan.

## Mundos mediano y grande

| | Mediano, 3.000 años (solo `house`) | Grande, 2.000 años |
|---|---:|---:|
| Población | 944.973 | 365.048 |
| Ciudades / Estados / Era | 401 / 10 / 7 | 479 / 30 / 5 |
| e0 / fecundidad | 48,4 / 3,65 | 41,9 / 3,82 |
| Hospitales en servicio | 12 | 21 |
| Muertes evitadas | 38.504 | 11.463 |
| Carbón extraído | 526 | 40 |
| Instalaciones operativas / abiertas | 41 / 162 | 22 / 31 |
| Tiempo | 124,3 s | 104,0 s |

## Lectura de conjunto

- **Demografía**: el comportamiento es coherente en todos los mundos. Pasa de mortalidad alta y fecundidad alta a una transición tardía, y no se fija ninguna fecha. Las muertes por hambruna bajan respecto a reglas 11 en el continente: −25 % a 5.000 años y −45 % a 10.000.
- **Salud**: los hospitales existen y evitan muertes medibles en todos los mundos con medicina.
- **Energía**: el carbón se extrae, se transporta con pérdidas y se quema. Las interrupciones tienen causa registrada. Pero la industrialización natural es débil: al final de cada corrida, la energía humana sigue dominando y la mayoría de las instalaciones abiertas están cerradas o abandonadas. Ninguna corrida registró una crisis energética, porque la cobertura se queda baja y estable en vez de caer. La generación eléctrica solo apareció a 10.000 años. Ver [tecnología y regresión](11-TECNOLOGIA-Y-REGRESION.md) y el [handoff](19-HANDOFF-PARA-CHATGPT.md).
