# Industria y cadenas productivas

## Cadena de manufactura

En reglas 12 la manufactura de cada ciudad (`powerManufacture`) exige insumos explícitos:

| Insumo | Cantidad por unidad de necesidad manufacturera | Origen |
|---|---|---|
| Madera | 6 % | excedente local y, si falta, el excedente común del Estado |
| Metal | 10 % | excedente local y, si falta, el excedente común del Estado |
| Energía | demanda industrial del pulso | despacho de [arquitectura energética](02-ARQUITECTURA-ENERGETICA.md) |

El factor de insumos es el mínimo entre lo disponible y lo necesario. La parte local se descuenta de la producción de la ciudad. La parte común se anota en `inputs.drawn` y se descuenta del excedente estatal. Así un insumo no se cuenta dos veces.

La producción resultante sigue la fórmula previa, con dos sustituciones: el factor de insumos reemplaza al mínimo de satisfacción de madera y metal, y el factor energético reemplaza a la bonificación fija por poseer carbón.

`city.industry` conserva los insumos usados y el rendimiento del último pulso.

## Transformaciones registradas

| Transformación | Entrada | Salida | Pérdida |
|---|---|---|---|
| Carbón vegetal | 2 de madera | 1 de carbón vegetal → 0,85 ue | conversión |
| Vapor | carbón | 0,55 ue por unidad | 45 % |
| Refinado del petróleo | crudo | 90 % utilizable | 10 % (`refineLoss`) |
| Generación térmica | gas, petróleo o carbón | 0,45 / 0,42 / 0,38 ue | resto |
| Transmisión | ue generadas | ue entregadas | 7–25 % |

## Industrialización desigual

Cada Estado recibe una etapa observada en cada pulso:

| Etapa | Condición |
|---|---|
| agraria | sin demanda industrial |
| artesanal | demanda industrial sin vapor |
| conocimiento sin infraestructura | conoce el vapor, pero no tiene central de vapor, fábrica ni central eléctrica operativas |
| industrialización parcial | tiene esa infraestructura, pero cubre menos del 60 % de su demanda industrial |
| industrial | cubre al menos el 60 % |
| electrificada | además conoce la electricidad y opera una red eléctrica |

El conocimiento (`knowledge`, técnicas energéticas conocidas), la adopción (`state.br.ene`), la infraestructura (`infrastructure`) y la producción efectiva (`output`) se guardan por separado. Un Estado puede saber más de lo que construye y retroceder de etapa si sus instalaciones cierran.
