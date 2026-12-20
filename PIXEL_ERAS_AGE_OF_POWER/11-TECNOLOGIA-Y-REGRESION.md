# Tecnología y regresión

## Práctica y teoría

Las técnicas siguen viviendo en `state.invs`, con su pérdida y su redescubrimiento. Reglas 12 separa dos capacidades:

- **Construir o ampliar** una instalación exige la técnica vigente.
- **Mantener** una instalación que ya funciona admite práctica viva. Si la técnica se perdió, el mantenimiento puede seguir cuando el Estado no retrocedió más de una era respecto de la familia y la instalación prestó servicio en los últimos 25 años (`practice`). Cada mantenimiento sostenido así se cuenta en `maintenance/practice` y en `p.practiceMaintenance`.

Cuando la práctica se interrumpe, la instalación no recibe mantenimiento, se degrada y termina por cerrar. Reabrirla exige recuperar la técnica.

## Acceso a recursos

La parte explotable de los yacimientos depende de la técnica del Estado que posee la ciudad. Si se pierden el vapor y el hierro, la extracción se detiene. Si se recuperan, se reanuda sobre lo que quedaba del mismo yacimiento. La prueba dirigida «Extracción de carbón» cubre ambos casos.

## Regresión industrial

Una etapa industrial puede retroceder por:

- cierre de instalaciones por mantenimiento impagado, guerra con inestabilidad, bancarrota, falta de madera o de metal;
- agotamiento de un yacimiento (`power.depletion`);
- interrupción del transporte de combustible (`power.interruption`);
- pérdida de una central (`power.gridLoss`);
- pérdida de la técnica sin práctica reciente.

En una corrida de 4.000 años con auditoría de obras (`--work-audit`), las causas de cierre de las instalaciones nuevas fueron las mismas que en las obras de reglas 11: guerra con inestabilidad, falta de fondos, falta de madera, bancarrota y falta de metal.

En el continente de 5.000 años (`works.stats`), los cierres fueron frecuentes y casi siempre seguidos de restauración:

| Familia | Cierres | Abandonos |
|---|---:|---:|
| hospital | 293 | 30 |
| mina de carbón | 97 | 3 |
| molino hidráulico | 96 | 9 |
| depósito de combustible | 71 | 4 |
| central de vapor | 38 | 4 |
| fábrica | 38 | 12 |
| molino de viento | 13 | 3 |
| central térmica | 1 | 5 |

Hubo además 62.001 propuestas de obra rechazadas por falta de materiales y 14.950 por falta de fondos. La práctica sostuvo 50 mantenimientos sin técnica vigente. Este ciclo de cierre y restauración es la principal razón por la que la industrialización natural sigue siendo débil ([comparación de mundos](16-COMPARACION-DE-MUNDOS.md)).

## Ciencia y manuscritos

La formación técnica de la estrategia `training` se financia en una escuela activa y queda en `city.training`. Los manuscritos técnicos, los tratados y el redescubrimiento de reglas 10 y 11 siguen sin cambios. La energía no inventa ni transmite conocimiento por su cuenta.
