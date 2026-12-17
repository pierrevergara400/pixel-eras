# Handoff para ChatGPT

Pixel Eras incorpora en Fase IX cuatro pilotos de Great Works. La simulación modela riego, calzada terrestre, recuperación de suelo y bosque y biblioteca escolar. La identidad es `j` y la colección persistida es `sim.greatWorks`. El productor comparte el pulso quinquenal de la economía, después de calcular salidas locales y antes de formar las reservas redistribuibles del mercado. `js/great-works.js` reúne reglas, contabilidad, transiciones e índices. `js/great-works-ui.js` expone el Atlas y las fichas. Los consumidores canónicos están en ambiente, rutas y saga.

Los mundos nuevos usan sombra por defecto. La actividad real puede habilitarse en el laboratorio con `--works active` y limitarse por familia con `--works-families irrigation,transport,restoration,library`. El formato de guardado sigue siendo 2 y las partidas que activaron las obras declaran reglas 6. Las pruebas muestran paridad de la trayectoria previa en sombra y recarga reproducible en actividad.

```powershell
node --test test/*.test.cjs
node test/browser-smoke.cjs PIXEL_ERAS_GREAT_WORKS/verificacion-local.json PIXEL_ERAS_GREAT_WORKS/captura-local --works-screenshots
node tools/laboratory.cjs --seed 42 --scenario continente --size pequeno --years 1000 --strategy active --institutions active --institution-families house,school,museum,organization --environment active --works active --save --collection-bytes greatWorks --json PIXEL_ERAS_GREAT_WORKS/verificacion-mundo.json
```

El resumen enlaza a la auditoría y sirve de índice. El cuadro de rendimiento documenta coste y tamaño marginal. Las historias citan únicamente resultados observados y dejan constancia de sus lagunas. La ampliación mítica puede reutilizar hitos y legados después de medir exposición, rareza y unicidad. Los préstamos específicos, las obras que alteran topología y la mitología nueva quedan fuera de la implementación. [Resumen](00-RESUMEN.md) · [Pruebas](14-PRUEBAS-DETERMINISMO-Y-COMPATIBILIDAD.md) · [Rendimiento](15-RENDIMIENTO-FINAL.md) · [Historias](17-HISTORIAS-DE-GRANDES-OBRAS.md) · [Myths of Eternity](18-PENDIENTES-Y-PREPARACION-MYTHS.md)
