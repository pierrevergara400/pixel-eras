# Pixel Eras 1.9.0: Beyond the Human Age, capítulo I, The Age of Power

## Qué es

Reglas 12 se construyen sobre Final Foundations (reglas 11) y resuelven sus tres dependencias abiertas, con distinto grado:

| Dependencia | Estado | Dónde |
|---|---|---|
| Energía distribuida | **limitada**: el mecanismo funciona y está verificado, pero la industrialización natural es débil | [02](02-ARQUITECTURA-ENERGETICA.md)–[05](05-INDUSTRIA-Y-CADENAS.md), [11](11-TECNOLOGIA-Y-REGRESION.md), [16](16-COMPARACION-DE-MUNDOS.md) |
| Demografía y continuidad de población | **resuelta** | [07](07-DEMOGRAFIA-Y-COHORTES.md)–[09](09-HOSPITALES-Y-MEDICINA.md) |
| Rendimiento a largo plazo | **suficientemente preparado** | [01](01-LINEA-BASE-Y-OPTIMIZACION.md), [15](15-RENDIMIENTO-FINAL.md) |

El detalle con evidencia está en el [handoff](19-HANDOFF-PARA-CHATGPT.md).

## Qué añade reglas 12

- **Energía y combustible**: yacimientos finitos de carbón y petróleo con acceso según la técnica, existencias por ciudad, transporte por rutas comerciales con pérdida y pago, interrupciones con causa, y despacho de fuentes: humana, animal, leña, carbón vegetal, hidráulica, eólica, carbón (vapor), petróleo y eléctrica.
- **Instalaciones**: doce familias nuevas de grandes obras (molinos, minas, pozos, centrales, fábrica, depósito, estación, red y hospital). Tienen capacidad, personal por sector, ampliaciones y práctica, y pasan por los estados construcción, operativa, dañada, restaurada, cerrada, abandonada y en ruinas.
- **Red lógica** por Estado, con pérdida de generación cuando cierra una central.
- **Industria**: la manufactura consume madera y metal una sola vez y escala con la energía recibida. Etapas: agraria, artesanal, conocimiento sin infraestructura, industrialización parcial, industrial y electrificada.
- **Trabajo**: el personal de cada instalación sale de la asignación laboral existente, sin doble asignación. Hay tareas agregadas (manuales, mecánicas, energéticas, logísticas, administrativas, de cuidados y de saber).
- **Demografía por cohortes**: seis grupos de edad, fecundidad ligada a la mortalidad, muertes por causa con perfiles de edad distintos, y migraciones, conurbaciones y colonias que transportan su estructura de edades.
- **Salud y hospitales**: índice de salud (alimentación, agua, saneamiento, conocimiento médico, epidemias), mortalidad por edad y servicio hospitalario con capacidad, personal y eficacia.
- **Estrategias nacionales** de energía, diversificación, industria, salud, formación y demografía, que proponen medidas y no ordenan resultados.
- **Interfaz**: sprites por estado, siete capas de mapa, fichas de ciudad, de Estado y de obra, y ocho tipos de historia del Cronista.

No añade inteligencia artificial, automatización avanzada, ingeniería genética, transhumanismo ni espacio, y no empieza The Digital Revolution ([preparación](18-PREPARACION-DIGITAL-REVOLUTION.md)).

## Compatibilidad

- Las partidas antiguas conservan sus reglas. **Reglas 11 es idéntica byte a byte** a la línea base a 1.000 y 5.000 años: huella, física, RNG y serie de acontecimientos.
- Las partidas nuevas del navegador nacen en reglas 12.
- **139 pruebas superadas** de 139 ([pruebas y compatibilidad](14-PRUEBAS-Y-COMPATIBILIDAD.md)).

## Resultados principales (continente, semilla 42, 5.000 años)

| | Reglas 11 | Reglas 12 |
|---|---:|---:|
| Población final | 970.855 | 871.278 |
| Muertes por hambruna | 6,76 M | 5,05 M |
| Esperanza de vida al final | — | 55,6 años |
| Transiciones demográficas registradas | — | 44 |
| Carbón extraído / consumido | — | 2.270 / 2.157 |
| Tiempo | 117,7 s | 126,8 s |
| Anomalías de invariantes | 0 | 0 |
| Guardar, cargar y continuar | idéntico | idéntico |

## Hallazgos de la verificación

1. Una divergencia aparente de reglas 11 a 5.000 años era de configuración (una familia institucional frente a cuatro), no de código.
2. Dos claves que quedaban con valor `undefined` cambiaban la huella al continuar tras cargar. Corregido.
3. Las interrupciones de combustible se atribuían al combustible equivocado. Corregido, con prueba.
4. La industrialización natural no despega: las instalaciones se cierran y restauran en ciclo, la electricidad casi no aparece y no hay ninguna crisis energética natural.

## Pendiente

Prueba de humo del navegador (Edge estaba abierto), corridas de 10.000 años y del mundo mediano con cuatro familias institucionales, y la decisión de diseño sobre el mantenimiento de las instalaciones energéticas. Nada está confirmado en git.
