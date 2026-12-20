# Causalidad y observador

Todos los acontecimientos nuevos pasan por el archivo causal existente (`historyRecord`) con su regla, sus causas, sus referencias primarias y sus efectos.

| Regla | Acontecimiento | Causas enlazadas | Efectos |
|---|---|---|---|
| `power.depletion` | se agota un yacimiento | — | extraído |
| `power.interruption` | una ciudad pierde el combustible que le llegaba por ruta | guerra cuando la ruta está bloqueada | déficit |
| `power.gridLoss` | la red pierde generación tras cerrar una central | último acontecimiento de la central | — |
| `power.crisis` | crisis energética de un Estado | interrupciones, agotamientos o cierres de los 10 años previos; demanda creciente; conflicto | suministro actual y anterior |
| `power.crisisEnd` | recuperación del suministro | crisis y medidas de recuperación (nueva instalación, reparación, comercio) | suministro |
| `power.expansion` | ampliación de una instalación | último acontecimiento de la obra | — |
| `power.hospitalService` | primer servicio hospitalario comprobado | último acontecimiento de la obra | población cubierta, eficacia |
| `power.demographicTransition` | transición demográfica de un Estado | — | fecundidad, supervivencia infantil |

## Crisis sin causas inventadas

Una crisis exige tres condiciones: que la industria reciba menos del 62 % de la energía, que el pulso anterior recibiera al menos el 72 %, y que haya alguna causa registrada en los diez años previos. Si una de las dos últimas falta, no se abre y se deja una señal de exposición (`déficit sin causa registrada` o `déficit sin caída observada`). Las consecuencias tienen límite: suministro reducido, migración laboral moderada y cambio de prioridades estratégicas. La crisis se cierra al recuperar el 82 %.

## Observador y Cronista

`js/observer-stories.js` reconoce ocho categorías nuevas para recomendar episodios: crisis energética, recuperación energética, combustible interrumpido, yacimiento agotado, red eléctrica interrumpida, salud pública, transición demográfica y ampliación industrial. Las referencias a obras (`j`), ciudades, Estados y guerras siguen los enlaces del inspector.

## Exposición

Con `--exposure`, el laboratorio cuenta las señales de los productores nuevos:

- `personal de instalaciones`
- `sanidad`
- `crisis energética`
