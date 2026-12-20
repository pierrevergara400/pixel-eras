# Pruebas y compatibilidad

## Versiones de reglas

`PX.rulesFor` (`js/save.js`) elige la versión más alta que la partida tiene activa:

| Reglas | Bandera | Sistema |
|---|---|---|
| 1–2 | ninguna | partidas originales (V1 y V2) |
| 3–8 | estrategia, instituciones, ambiente, obras, mitología, `renaissance` | fases V a 1.8.6 |
| 9 | `renaissanceII` | Renaissance II |
| 10 | `humanAge` | Human Age |
| 11 | `finalFoundations` | autoridades de población y censo |
| **12** | `agePower` (incluye las anteriores) | energía, industria, trabajo por instalación, cohortes, salud y hospitales |

La versión se decide con lo que trae el guardado. Una partida de reglas 11 o anterior **no** crea `city.ages`, no registra instalaciones energéticas y no llama a `demographyStep`. Las partidas nuevas del navegador nacen en reglas 12 (`js/main.js`). El laboratorio solo usa reglas 12 si se le pasa `--age-of-power`.

`js/save.js` guarda `AGE_OF_POWER_RULES_VERSION = 12`. Las claves de herramienta (`coarsePathDependencies`, `foundationExposure`) no se guardan.

## Suite

`node --test test/*.test.cjs`: **139 pruebas, 139 superadas, 0 fallidas** ([`suite-verificada.txt`](suite-verificada.txt)).

| Archivo | Pruebas | Cubre |
|---|---|---|
| `age-of-power.test.cjs` | 17 | reglas 12 (lista abajo) |
| `final-foundations.test.cjs` | 10 | reglas 11 |
| `human-age.test.cjs`, `renaissance-ii.test.cjs` | 18 | reglas 10 y 9 |
| `foundations.test.cjs`, `baseline.test.cjs` | 24 | partidas V1 y V2 de `test/fixtures` |
| resto (`history`, `strategy`, `institutions`, `great-works`, `environment`, `mythology`, `observer`, `renaissance`) | 70 | sistemas que reglas 12 extiende |

## Pruebas dirigidas de reglas 12

1. Reglas 12 se declaran en el guardado; reglas 11 no crean estructura por edades.
2. Conservación anual: las edades suman la población; nacimientos y defunciones cierran el censo.
3. Nacimiento, defunción y envejecimiento siguen la estructura de edades.
4. Epidemia, hambruna y conflicto descuentan edades con perfiles distintos sin doble mortalidad.
5. Migración y conurbación conservan personas y transportan su estructura.
6. Extracción de carbón: potencial = restante + extraído, y exige técnica.
7. Transporte de combustible por una ruta viva, con pérdida y pago, y balance energético.
8. Consumo industrial: la manufactura usa madera y metal una sola vez.
9. Pérdida de suministro: perder la ruta registra una interrupción con causa; sin rutas, la clave `fuelRoutes` desaparece.
10. Cierre de central: la red pierde generación y lo registra; la reparación la restablece.
11. Hospital: cobertura comprobada, defunciones evitadas y capacidad insuficiente.
12. Pérdida técnica: una instalación se mantiene por práctica reciente, no sin servicio.
13. Guardado y carga conservan demografía, energía y continuación.
14. Determinismo de la historia demográfica y energética.
15. Esperanza de vida: la salud la lleva de niveles preindustriales a modernos.
16. Crisis energética: exige caída y causa registrada; se cierra cuando vuelve el suministro.
17. Interrupción por combustible: perder una ruta de carbón no se atribuye al petróleo que nunca llegó.

## Invariantes del laboratorio (`--audit-invariants`)

Con `--age-of-power`, el laboratorio comprueba cada año y lo registra como anomalía si falla:

- `ageBalance`: la suma de edades coincide con `city.pop`.
- `facilityLabor`: ninguna instalación tiene más personal que el trabajo industrial asignado a la ciudad.
- `fuelBalance`: extraído − consumido − pérdida de transporte − quemado − existencias perdidas = existencias.
- `gridBalance` y `stateGridBalance`: lo entregado por la red no supera la generación menos la pérdida.
- `depositBalance`: potencial = restante + extraído.
- `energyBalance`: lo usado no supera la demanda ni lo producido (tolerancia relativa de 1e-8 para el redondeo).

Ninguna corrida final registró anomalías ([comparación de mundos](16-COMPARACION-DE-MUNDOS.md)).

## Persistencia

Cada corrida con `--save` guarda, carga y compara: huella, historia, estrategia, instituciones, ambiente, obras, mitología, físico, Human Age, Foundations y energía (`samePower`). Después avanza un año en ambas copias y compara de nuevo (`sameNext*`).

Las corridas largas encontraron un fallo que las pruebas cortas no veían: `city.fuelRoutes` y `state.powerGrid` se dejaban con valor `undefined` en lugar de borrarse. El guardado omite esas claves, así que al volver a asignarlas tras cargar quedaban en otra posición del objeto y la huella del año siguiente cambiaba (en el mundo mediano, a partir del año 2.750) aunque ningún valor fuera distinto. Ahora se borran. La prueba 9 lo vigila y `civ-runs/final/nextyear.cjs` lo comprobó entre los años 250 y 3.000.

Las mismas corridas largas mostraron 7 interrupciones de «petróleo» en partidas donde nunca se transportó petróleo. `city.fuelRoutes` guardaba las rutas sin indicar qué combustible llevaban, así que perder una ruta de carbón se atribuía al petróleo si en ese momento faltaba petróleo y no carbón. Ahora las rutas se guardan por combustible (`fuelRoutes.coal`, `fuelRoutes.oil`) y la prueba 17 lo comprueba: falla con la lógica anterior y pasa con la nueva. Las cifras de las corridas de 5.000 y 10.000 años son anteriores a esta corrección. La corrida de control de 1.000 años posterior (`civ-runs/final/r12-1000-tras-correccion.json`) no tiene anomalías y su persistencia es idéntica.

## Lo que no se pudo verificar

`test/browser-smoke.cjs` usa Edge sin interfaz. En esta máquina Edge ya estaba abierto (28 procesos) y el navegador de la prueba se cerró sin informar («El navegador cerró antes de informar, código 0»). La interfaz se verificó a mano en el navegador integrado: reglas 12 activas, fichas, capas, sprites y sin errores de consola ([sprites y mapas](13-SPRITES-Y-MAPAS.md)). La prueba de humo no está superada; queda pendiente repetirla con Edge cerrado.
