# Rendimiento final

## Coste de reglas 12 frente a reglas 11

Misma semilla (42), continente pequeño, cuatro familias institucionales y perfil de productores. Datos completos en [`productores-5000.csv`](productores-5000.csv).

| | Reglas 11 | Reglas 12 |
|---|---:|---:|
| 1.000 años | 6,3–8,8 s | 7,5 s |
| 5.000 años | 117,7 s | 126,8 s (+7,8 %) |
| Guardado a 5.000 años | 8,2 MB, 5,4 s | 9,0 MB, 5,9 s |
| Carga a 5.000 años | 1,8 s | 2,0 s |

A 1.000 años la diferencia es menor que el ruido de la máquina (ver [línea base](01-LINEA-BASE-Y-OPTIMIZACION.md)). A 5.000 años, los productores nuevos explican el aumento.

## Productores nuevos (tiempo propio a 5.000 años)

| Productor | Llamadas | Propio | Qué hace |
|---|---:|---:|---|
| demografía por cohortes | 939.703 | 7,3 s | nacimientos, defunciones y envejecimiento por ciudad y año |
| conciliación de edades | 3.267.327 | 2,3 s | ajusta edades y población tras cada movimiento |
| autoridad de población | 5.000 | 1,5 s | balance anual de población, tránsito y desplazados |
| salud pública | 188.069 | 1,5 s | índice de salud y servicio hospitalario |
| red y despacho energético | 1.000 | 0,8 s | generación, red y despacho por pulso |
| extracción y transporte de combustible | 1.000 | 0,6 s | yacimientos, reservas y rutas de combustible |
| energía, salud y crisis | 1.000 | 0,6 s | crisis, recuperación y estrategias |
| cierre demográfico anual | 5.000 | 0,4 s | censo y tasas del mundo |
| **Total** | | **15,1 s** | 12 % del tiempo total |

Las fases que reglas 12 no modifica (estados, personajes, comercio) varían en ambos sentidos entre corridas: estados 8,4 s frente a 6,4 s, personajes 5,1 s frente a 4,6 s. Eso es ruido y no se atribuye al código. La fase «ciudades» pasa de 5,8 s a 12,3 s inclusivos porque ahora contiene la demografía por cohortes.

## Regresiones encontradas y corregidas

| Problema | Coste antes | Corrección | Después |
|---|---|---|---|
| `populationAuthority` contaba desplazados todos los años | 10,8 s propios (4.000 años) | muestreo cada 10 años; el valor se guarda con su año | 1,5 s (5.000 años) |
| esperanza de vida recalculada cada año en cada ciudad | parte de 9,3 s | se recalcula cada 5 años o si falta | demografía 7,3 s con 30 % más llamadas |
| `Math.pow(salud, 1,5)` dentro del bucle de grupos | 6 potencias por ciudad y año | una sola por ciudad | (incluida arriba) |

## Corridas largas

| Corrida | Tiempo | Guardado | Continuación tras cargar |
|---|---:|---:|---|
| continente 5.000 | 126,8 s | 9,0 MB | idéntica |
| archipiélago 5.000 | 74,4 s | 5,9 MB | idéntica |
| grande 2.000 (479 ciudades) | 104,0 s | 6,4 MB | idéntica |
| mediano 3.000* | 124,3 s | 8,0 MB | idéntica tras la corrección** |
| continente 10.000* | 348,9 s | 15,7 MB | idéntica tras la corrección** |

\* Solo con la familia institucional `house`. La batería con cuatro familias se detuvo antes de llegar a estas dos corridas.
\*\* En la corrida original, la huella del año siguiente difería por el orden de claves (`fuelRoutes`, `powerGrid`; ver [pruebas](14-PRUEBAS-Y-COMPATIBILIDAD.md)). Después de corregirlo, `civ-runs/final/nextyear.cjs` comprobó la continuación en el mundo mediano cada 250 años hasta el 3.000, con cuatro familias. La continuación de 30 años tras cargar en el año 10.000 (`--resume-years 30`) fue idéntica incluso antes de la corrección.

Las corridas de 10.000 años son viables (menos de 6 minutos). El crecimiento histórico está instrumentado: población por ciudad, edades, nacimientos y defunciones por causa, comunidades de diáspora y rutas tienen contadores en el informe del laboratorio.

## Costes principales que quedan

1. **saga** (33 s a 5.000 años), **rutas** (24,6 s) y **economía** (13 s inclusivos) siguen siendo los más caros, igual que en reglas 11.
2. **Conciliación de edades**: 3,3 millones de llamadas. La mayoría no cambian nada porque la suma ya cuadra. Se podría comprobar antes de llamar.
3. **Demografía por cohortes**: es proporcional a ciudades × años. En el mundo grande (479 ciudades) será el siguiente candidato a optimizar.
