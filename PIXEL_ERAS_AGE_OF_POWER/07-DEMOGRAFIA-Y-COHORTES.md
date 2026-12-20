# Demografía por grupos de edad

## Grupos

Cada ciudad de reglas 12 guarda `city.ages`, que tiene seis grupos: 0–4, 5–14, 15–24, 25–44, 45–64 y 65 o más. La suma siempre es igual a `city.pop`. El laboratorio lo comprueba cada año (anomalía `ageBalance`).

Un asentamiento sin historia recibe una estructura estable calculada con su mortalidad vigente y un crecimiento del 0,8 %. Queda marcado en `city.agesOrigin` como estimación y no como registro de nacimientos. Las colonias heredan la estructura de los colonos que partieron.

## Transición anual (`demographyStep`)

Sustituye al crecimiento logístico neto de reglas 11:

1. Mortalidad por grupo `q[i]` según la salud, el hacinamiento y el servicio hospitalario ([salud y mortalidad](08-SALUD-Y-MORTALIDAD.md)).
2. La fecundidad parte de la **fecundidad de reemplazo** de la mortalidad vigente, `2,05 / supervivencia hasta 27 años`. Después se ajusta con el crecimiento permitido por la era, la estabilidad, la edad de oro y la distancia a la capacidad. Si las condiciones sociales lo favorecen, reduce el crecimiento positivo y resta el efecto de la alimentación insuficiente. Queda entre 1,1 y 8,5 hijos por mujer.
3. Nacimientos: el 40 % de la fecundidad corresponde a 15–24 años y el 60 % a 25–44.
4. Defunciones por grupo; los supervivientes envejecen 1/anchura del grupo cada año.
5. `city.vital` conserva nacimientos, defunciones, fecundidad, mortalidad infantil anual, esperanza de vida estimada, salud y presión.

El coeficiente 1,12 del crecimiento compensa el retraso de la estructura por edades frente al crecimiento instantáneo de reglas 11. Con la semilla 42, la población de reglas 12 en los años 100, 500 y 1.000 fue 295, 7.711 y 51.340. En reglas 11 fue 299, 7.830 y 60.365. La [comparación de mundos](16-COMPARACION-DE-MUNDOS.md) recoge las demás semillas.

La transición demográfica no depende de una fecha. Cuando baja la mortalidad, baja la fecundidad necesaria para reemplazar a la población. Cuando un Estado alcanza una fecundidad inferior a 3,2 y una supervivencia hasta los cinco años superior al 90 %, se registra `power.demographicTransition`.

## Causas de muerte distintas

`ageLoss(city, n, causa)` retira personas con un perfil por edades distinto para cada causa:

| Causa | Más afectados |
|---|---|
| epidemias | 0–4 y 65+ |
| hambruna | 0–4 y 65+ |
| conflicto | 15–44 |

Estas defunciones se suman a las naturales en grupos separados de `demo.current.deaths`. No hay doble mortalidad: cada productor sigue restando `city.pop` una sola vez, y la estructura de edades lo acompaña.

## Conservación en movimientos

- `movePeople` (comercio, refugio, persecución, hambruna, ambiente, migración laboral) transfiere personas con un perfil migratorio concentrado en 15–44 años.
- La conurbación (`mergeCity`) suma la estructura entera de la ciudad absorbida.
- La colonización toma la estructura de los colonos al zarpar. Mientras viajan, `populationAuthority` los cuenta como población en tránsito y no como residentes. Al desembarcar fundan la ciudad con esa estructura. Si regresan, vuelven a su ciudad de origen. La parte perdida se registra como `transitLoss`.
- Cualquier diferencia entre la suma de edades y la población se concilia con `reconcileAges`. Si sobra estructura, se reduce de forma proporcional. Si faltan personas, se añaden con el perfil migratorio. La cantidad conciliada queda registrada.

## Autoridad de población

Cada año `demographyYear` registra residentes, población en tránsito, nómadas, desplazados, nacimientos, defunciones por causa, traslados, ajustes y estimaciones. Los desplazados se cuentan como diásporas no mercantiles y se muestrean cada diez años. Las filas recientes se guardan en `powerData.demo.years`; la serie decenal, en `powerData.series`.
