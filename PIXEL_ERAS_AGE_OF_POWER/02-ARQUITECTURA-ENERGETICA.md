# Arquitectura energética

La energía de reglas 12 vive en `js/age-of-power.js`, montada sobre el pulso económico quinquenal de `js/economy.js`. No hay un segundo bucle: la economía llama a seis puntos de enganche en orden y cada uno deja estado verificable.

| Momento del pulso | Función | Qué hace |
|---|---|---|
| Tras asignar el trabajo | `powerPrepare` | Indexa instalaciones por ciudad y asigna su personal dentro del sector laboral correspondiente. |
| Recorrido de casillas | `powerDepositTile` | Registra los yacimientos de carbón y petróleo del territorio y fecha su descubrimiento. |
| Antes de producir | `powerMarketStart` | Extrae combustible y lo transporta por rutas vivas. |
| Producción de cada ciudad | `powerCity` | Calcula la demanda y aplica las fuentes sin combustible. |
| Tras producir | `powerGrid` | Reparte la electricidad de la red de cada Estado y despacha el combustible. |
| Tras satisfacer necesidades | `powerAfterMarket` | Resume cada Estado, abre o cierra crisis, amplía instalaciones y aplica medidas nacionales. |

## Unidades

Todo se mide en unidades energéticas abstractas (ue). No representan julios ni kilovatios: sirven para comparar fuentes y consumidores dentro del motor. El combustible se mide en unidades de combustible y se convierte a ue con un rendimiento por uso.

## Balance por ciudad

Cada ciudad guarda `eco.energy` con demanda, uso, insumo, pérdidas y fuentes. Cada fuente registra `[insumo, útil]`. Se cumple siempre que insumo − pérdidas = útil y que el uso no supera la demanda. El laboratorio comprueba ambas condiciones cada año con `--audit-invariants` (anomalía `energyBalance`).

## Demanda

- Industrial: un tercio de la necesidad de manufacturas de la ciudad; un 30 % más si hay una fábrica operativa. Se divide en 60 % mecánica y 40 % calor; el calor es el complemento exacto para que la suma no exceda la demanda por redondeo.
- Eléctrica (era 8): población^0,8 × 0,004 más la carga de un hospital operativo.

## Orden de despacho

1. Trabajo humano: hasta 0,035 ue por trabajador industrial.
2. Tracción animal: requiere domesticación y ganado o caballos; consume excedente de alimento.
3. Hidráulica: molino hidráulico operativo; su potencia depende del agua regional.
4. Eólica: molino de viento operativo; rinde más en costa y terreno abierto.
5. Electricidad asignada por la red del Estado.
6. Vapor: carbón almacenado con rendimiento 0,55.
7. Petróleo mecánico en era 8.
8. Calor: la leña cubre como máximo la mitad; después carbón vegetal (dos de madera por uno), carbón mineral (0,8) y petróleo (0,72).

La electricidad es un portador: se produce en centrales y se descuenta de la red con pérdidas. No es una fuente primaria.

## Integración con la manufactura

La producción industrial usa `0,70 + 0,55 × fracción de energía industrial servida`. La energía tiene efecto real sobre las manufacturas. La [cadena de insumos](05-INDUSTRIA-Y-CADENAS.md) usa madera y metal una sola vez.

## Persistencia

`sim.powerData` contiene depósitos (`Map`), contabilidad, crisis, interrupciones, flujos, serie y demografía. Se guarda con el formato 2 existente. Los campos transitorios `_power`, `_powerFacilities` y `_powerTiles` se crean y se borran dentro del pulso. Las comprobaciones `samePower` y `sameNextPower` del laboratorio comparan este estado antes y después de guardar y cargar.
