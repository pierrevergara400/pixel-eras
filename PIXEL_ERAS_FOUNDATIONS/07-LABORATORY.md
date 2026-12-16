# 07 · Pixel Eras Laboratory

El laboratorio ejecuta scripts reales del juego en un contexto aislado de Node. No abre navegador ni IndexedDB; simula año a año y cuantifica el estado observado. Para comprobar IndexedDB y la interfaz se usa el smoke de Edge con perfil temporal, no el laboratorio.

```powershell
node tools/laboratory.cjs --seed 42 --scenario continente --size pequeno --years 100 --save
node tools/laboratory.cjs --seed 42,43,44 --years 1000 --json resultados-nuevos.json --csv metricas-nuevas.csv
node tools/laboratory.cjs --seed 42 --trial cruzada --years 500
node tools/laboratory.cjs --seed 42 --trial no-resources --years 1000 --compare SIMSIM_AUDIT/prueba-42-1000-no-resources.json
node --test test/*.test.cjs
node test/browser-smoke.cjs
```

- `--seed`: entero sin signo de 32 bits o lista separada por comas. `--scenario` usa las claves de `PX.SCENARIOS`; tamaños `pequeno`, `mediano`, `grande`, `enorme`. `--years` acepta 1–10.000. Los mundos arrancan en 1 y el valor es año final, no número de ticks.
- `--trial`: `natural`, `no-resources`, `hegemonia`, `cruzada`, `razon`, `tirano`, `errante` o `demi:CLASE` (guerra, profeta, mar, libertador, sabio). Los tratamientos usan solo el mundo de esa corrida. El JSON distingue intervención, fecha, origen de cada entidad mítica y estado final.
- `--save`: hace un viaje de ida y vuelta en memoria y compara también el siguiente año. `--compare`: lee reporte anterior del laboratorio o fixture JSON de auditoría y coteja configuraciones equivalentes. Las huellas cubren una proyección, no cada byte del grafo.
- `--json` y `--csv`: rutas nuevas, se escriben de forma exclusiva y solo con extensión adecuada. Si se omite JSON, sale por stdout. CSV tiene una fila mundial y una por fase para cada ejecución. Un error de simulación o de persistencia se reporta en JSON con código de salida distinto de cero.
- El informe contiene semilla, configuración, formato, reglas, RNG, población mundial/por Estado, concentraciones, guerras y duración, eras, instituciones localizadas, familias y referencias, hitos míticos, anclas, tiempos y memoria. Los valores pico RSS de proceso incluyen el resto de la ejecución; los snapshots por corrida son muestras.

[Implementación](../tools/laboratory.cjs) · [Cargador](../tools/engine.cjs) · [CSV de ejemplo](metricas-42-100.csv) · [Pruebas](02-RESULTADOS-DE-PRUEBAS.md)
