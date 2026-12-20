# Línea base y optimización

## Línea base

La línea base es reglas 11 (Final Foundations 1.8.8), semilla 42, continente pequeño, con todos los sistemas activos: estrategia, instituciones (`house, school, museum, organization`), ambiente, grandes obras, mitología y auditoría de invariantes.

| Corrida | Archivo | Años | Tiempo |
|---|---|---|---|
| base 1.000 | `civ-runs/base11-1000.json` | 1.000 | 6,3 s |
| base 5.000 | `civ-runs/base11-5000.json` | 5.000 | 117,7 s |
| perfil de rutas | `civ-runs/base11-3000-paths.json` | 3.000 | 57,4 s |

El perfil de productores (`--profile-human`) separa el tiempo **propio** (el productor solo) del **inclusivo** (con los productores que llama). La comparación por productor a 5.000 años está en [`productores-5000.csv`](productores-5000.csv).

## Optimizaciones puras (no cambian resultados)

Todas mantienen reglas 11 idénticas byte a byte: huella, huella física, productores institucionales, estado del RNG y serie de acontecimientos.

1. **Dependencias exactas de rutas** (`js/paths.js`, `js/sim.js`). Cada ruta en caché recuerda las casillas por las que pasa de verdad. Cuando cambia un camino, solo se invalidan las rutas que pasan por las casillas cambiadas, no todas las de la región. `--coarse-paths` recupera la invalidación anterior para comparar.
2. **Evaluación de tramos rectos** (`evalLine`). Al suavizar un camino, el tramo recto se evalúa mientras se recorre, sin construir antes la lista de casillas. La lista solo se construye si el tramo se acepta.
3. **Índice de diásporas** (`js/human-age.js`). Con Final Foundations, buscar una comunidad (origen, cultura, tipo, religión) recorría toda la lista cada vez. Ahora usa un índice por clave guardado en un `WeakMap` por lista, así que nunca se guarda en disco.
4. **Retornos vacíos** (`diasporaReturnStep`). Se omiten las comunidades que ya no tienen a nadie por volver. Antes se recorrían sin efecto.

### Efecto en rutas (3.000 años, misma configuración)

| Medida | Base | Optimizada |
|---|---:|---:|
| Consultas | 61.172 | 61.172 |
| Búsquedas | 38.120 | 25.648 (−33 %) |
| Aciertos de caché | 23.052 | 35.524 |
| Entradas invalidadas | 37.890 | 25.234 |
| Casillas expandidas | 1.720.231 | 1.509.214 |
| Tiempo de búsqueda | 7,9 s | 7,0 s |
| Fase «rutas» | 8,7 s | 7,7 s |

El número de consultas es idéntico: la simulación pidió las mismas rutas y solo recalculó menos. El coste es más memoria de dependencias (de 752 B a 58,7 KB en el perfil), que no se guarda en disco.

### Crecimiento de la diáspora

La diáspora no crece sin límite por error: en reglas 11, 5.000 años producen 23.232 comunidades y 42.627 registros, los mismos en la base y en la optimizada (reglas 12: 44.771 registros). Con el índice, el registro cuesta en total 85–102 ms en 5.000 años y los retornos 0,4–0,5 s. La diáspora no está entre los costes principales.

## Verificación de equivalencia

| Comparación | Huella | Física | RNG | Serie de acontecimientos | Guardar y cargar |
|---|---|---|---|---|---|
| reglas 11, 1.000 años (`final/r11-opt-1000.json`) | igual | igual | igual | igual | idéntica |
| reglas 11, 5.000 años (`final/r11-opt-5000b.json`) | igual | igual | igual | igual | idéntica |

Una comparación anterior a 5.000 años (`final/r11-opt-5000.json`) divergía. La causa era la configuración: esa corrida usó solo la familia institucional `house` y la línea base usaba cuatro. Repetida con la misma configuración es idéntica. A 1.000 años la diferencia no aparecía porque las otras tres familias todavía no actúan.

## Los tiempos no se comparan entre condiciones distintas

Los tiempos de arriba son de momentos distintos de la sesión, con otros programas en la máquina. Por ejemplo, el mismo código de reglas 11 tardó 6,3 s, 7,6 s y 8,8 s a 1.000 años en tres ocasiones. A 5.000 años tardó 117,7 s, 130,6 s y 140,7 s (la última junto a otro proceso). En esas repeticiones todas las fases se frenaron por igual, también las que el código no toca, así que es la máquina y no una regresión. Las diferencias de tiempo entre reglas 11 y 12 solo se atribuyen al código cuando hay productores perfilados que las explican ([rendimiento final](15-RENDIMIENTO-FINAL.md)).
