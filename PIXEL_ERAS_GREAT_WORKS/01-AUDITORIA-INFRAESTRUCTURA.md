# Auditoría de infraestructura

| Infraestructura | Fuente, productor y representación | Coste y alcance comprobable |
| --- | --- | --- |
| Senderos, calzadas, ferrocarril y carreteras | `land.traffic`, `road`, `roadEra` y `updateRoads`. Pather lee el nivel, y el render dibuja los tramos por casilla. | El tráfico y la era generan caminos y deterioro. El camino espontáneo carece de una cuenta de construcción por tramo. |
| Puertos y comercio | `portOf`, `city.port`, rutas de `politics`, división de ríos y tasas de navegación. | Costes e ingresos usan tesorería, alcance y bienes legados. El signo de puerto no acredita una obra financiada. |
| Minas y parcelas | `land.use`, `city.fields`, `fallow`, `w.res`, reservas de hierro y cobre. | La extracción medida alimenta producción. La geología sola carece de autoridad para abastecer el constructor. |
| Barrios, murallas, ruinas y capacidad | `build`, `city.level`, `walls`, `urban`, `founded` y `merged`. Los sprites reflejan los estados del productor. | La escala de ciudad y la propiedad cambian por desarrollo, asedio o conurbación. No hay etapas contables registradas por barrio. |
| Maravillas, monumentos y templos | `living`, `saga`, personajes, `city.wonders` y crónica regional. | Prestigio, religión o relato histórico proceden de esos productores. La fase conserva sus identidades y efectos. |
| Escuela, biblioteca y museo | `city.school`, fichas institucionales, artefactos nativos, sabios y obras. | La organización y la custodia poseen referencias. Los edificios legados carecen de cuenta plurianual común. |
| Riego y adaptación | `state.invs.riego`, campos, presupuesto de `environmentCrop` y ventana de 30 años. | Efecto acotado observado sobre grano. Las obras nuevas comparten ese consumidor. |
| Tesorería, crédito y patrocinio | `coin`, `merchants`, `institutions`, proyectos nacionales. | El tesoro tiene saldo operable. El préstamo tiene acreedor y deuda, pero el dinero estatal es fungible. |

[Paisaje](../js/build.js) · [Rutas físicas](../js/paths.js) · [Comercio](../js/politics.js) · [Mercado](../js/economy.js) · [Instituciones](../js/institutions.js) · [Preparación anterior](../PIXEL_ERAS_LIVING_WORLD/18-PREPARACION-GREAT-WORKS.md).
