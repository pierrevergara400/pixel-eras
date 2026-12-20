# Recursos y generación

## Yacimientos

Las casillas con recurso `carbon` o `petroleo` del territorio de una ciudad crean un yacimiento la primera vez que entran en un pulso. Cada yacimiento conserva:

| Campo | Significado |
|---|---|
| `potential` | Potencial geológico fijo, derivado del hash de la casilla y la semilla: carbón 300–1.200, petróleo 400–1.500. |
| `known`, `knownBy` | Año y Estado del descubrimiento: carbón desde la era 5, petróleo desde la era 7. |
| `left`, `extracted` | Restante y extraído acumulado. Siempre `potential = left + extracted`. |
| `gas`, `gasExtracted` | Gas asociado al petróleo (35 % del potencial); solo se extrae con electricidad. |
| `exhausted`, `event` | Año y acontecimiento del agotamiento. |

La fracción accesible depende de la técnica del Estado que posee la ciudad. Con hierro en era 5 o superior se accede al 35 % del carbón; con vapor, al 100 %. El petróleo exige acero y era 7. Una pérdida técnica reduce la parte accesible sin borrar el yacimiento. Ningún recurso es gratuito: la extracción necesita una instalación operativa con personal, o, si las grandes obras no están activas, trabajo minero de la ciudad.

Estados del recurso que se pueden reconstruir: potencial, conocido, accesible, en extracción, almacenado (`city.fuel`), vendido (`ledger.sold`), consumido (`ledger.consumed`) y perdido (`transportLoss`, `lostStock`).

## Instalaciones

Las instalaciones son familias de Great Works con identidad, sede, técnica, presupuesto, construcción por trabajo, materiales, mantenimiento, cambios de soberanía y ruina. Se registran en `PX.GreatWorks.definitions` junto a riego, calzadas, restauración y bibliotecas.

| Familia | Técnica | Era | Capacidad base | Personal | Sector |
|---|---|---|---|---|---|
| Molino hidráulico | molino | 5 | 6 ue | 4 | industria |
| Molino de viento | molino | 5 | 4 ue | 3 | industria |
| Mina de carbón | hierro | 5 | 14 unidades | 22 | minería |
| Central de vapor | vapor | 6 | 16 ue | 14 | industria |
| Fábrica | vapor | 6 | — | 40 | industria (sin reserva sectorial) |
| Depósito de combustible | vapor | 6 | 120 unidades | 3 | comercio |
| Estación de carga | ferrocarril | 7 | ×2 transporte | 8 | comercio |
| Pozo petrolífero | acero | 7 | 16 unidades | 14 | minería |
| Central hidroeléctrica | electricidad | 8 | 34 ue | 16 | industria |
| Central térmica | electricidad | 8 | 44 ue | 20 | industria |
| Red eléctrica | electricidad | 8 | conexión | 6 | industria |
| Hospital | medicina | 4 | 600 pacientes | 18 | servicios |

Cada familia tiene su propia oportunidad: demanda mecánica no cubierta, río, terreno abierto, reserva conocida y accesible, almacenamiento lleno, volumen de transporte o cobertura sanitaria baja.

## Capacidad instalada y disponible

- Instalada: capacidad base × (1 + 0,5 × ampliaciones). Hay tres ampliaciones como máximo.
- Disponible: instalada × condición física × fracción de personal × factor natural (agua o viento).
- Efectiva: la parte realmente usada en el pulso, guardada en `output`.

Una instalación cerrada, abandonada, en ruinas o con condición inferior a 0,34 no suministra nada. Una ampliación exige uso ≥ 92 %, condición ≥ 0,7, técnica vigente, 150 monedas de tesoro (paga 40) y excedente de 1,2 de madera y 0,6 de metal. Deja un acontecimiento `power.expansion`.

## Generación eléctrica

Las centrales hidroeléctricas se despachan antes que las térmicas. Las térmicas queman gas (0,45), petróleo (0,42) y carbón (0,38) de la reserva de su ciudad, en ese orden. Sin combustible no generan.
