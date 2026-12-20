# Redes y distribución

## Combustible por rutas comerciales

El combustible viaja por las rutas comerciales existentes. No se crea una red paralela. En cada pulso:

1. Cada ciudad calcula su necesidad de carbón y petróleo según la demanda mecánica y térmica del pulso anterior y sus instalaciones.
2. El excedente de cada ciudad es su reserva menos su necesidad.
3. Una ciudad con déficit recorre sus rutas vivas (`!dead`, `!blocked`, volumen ≥ 1) por volumen descendente y compra al vecino con excedente.
4. Pérdida de transporte: 4 % por mar y 7 % por tierra, divididos por el factor de una estación de carga operativa.
5. Capacidad por ruta y pulso: volumen × 4 × factor de estación.
6. Entre Estados distintos el comprador paga 1,4 (carbón) o 2,4 (petróleo) por unidad, con una prima de hasta el 80 % si su suministro es escaso. Siempre conserva 30 monedas. Un Estado en guerra con el vendedor no compra.

Cada envío queda en `powerData.flows` con origen, destino, ruta, cantidad enviada y recibida, coste y Estados. La contabilidad global registra lo enviado, lo recibido, lo perdido en transporte, lo vendido y el coste de importación.

Balance verificado cada año:

```
extraído (carbón + petróleo + gas) − consumido − pérdida de transporte − quemado en antorcha − existencias perdidas = existencias almacenadas
```

Cuando una ciudad desaparece, su reserva pasa a `lostStock`.

## Interrupciones

Una interrupción se registra cuando falta combustible tras recorrer las rutas actuales y desapareció una ruta que abasteció a la ciudad en el pulso anterior. Una misma ciudad no registra otra interrupción en 15 años. Las causas posibles son:

- `ruta perdida`: la ruta murió.
- `guerra`: la ruta quedó bloqueada; se enlaza la guerra activa que involucra a sus extremos.
- `ruta degradada`: la ruta sigue, pero ya no cumple el umbral de volumen.

La interrupción crea el acontecimiento `power.interruption` y deja una causa en `state.powerCauses`, que una crisis posterior puede citar.

## Red eléctrica lógica

La red es lógica por Estado y no se dibuja casilla por casilla. Una ciudad queda conectada si tiene una central propia o una red eléctrica operativa a 45 casillas o menos de alguna central del Estado. La red registra:

| Campo | Contenido |
|---|---|
| `generators` | Centrales operativas. |
| `capacity` | Capacidad instalada. |
| `requested` | Demanda eléctrica más la parte mecánica que la red puede sustituir (hasta el 60 %). |
| `generated`, `delivered`, `losses` | Producción, entrega y pérdidas, con `generated = delivered + losses`. |
| `lossRate` | 7 % + 0,2 % por casilla de distancia media, con un máximo del 25 %. |
| `burned` | Combustible quemado por las térmicas. |

Si la generación cae por debajo del 60 % del pulso anterior y hay demanda, o si la red se queda sin centrales operativas, se busca la central cerrada. La red registra `power.gridLoss` enlazando el último acontecimiento de esa obra.

El reparto es proporcional y se calcula una sola vez por Estado y pulso, sin recorridos globales del mapa.
