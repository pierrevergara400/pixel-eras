# Handoff: Pixel Eras 1.9.0, The Age of Power

## Estado en una frase

Reglas 12 añade energía, combustible, industria, trabajo por instalación, demografía por edades, salud y hospitales sobre Final Foundations. Reglas 11 sigue siendo idéntica byte a byte. La demografía y el rendimiento cumplen los criterios de aceptación. La energía funciona y está verificada, pero la industrialización natural sigue siendo débil, así que **la energía distribuida queda como dependencia limitada**, no resuelta.

## Las tres dependencias

### 1. Energía distribuida: LIMITADA

**Lo que está resuelto, con pruebas:**

- La generación se consume de verdad. El combustible se extrae de yacimientos finitos, se almacena, se transporta por rutas comerciales con pérdida y pago, y se quema. Continente de 5.000 años: 2.270 unidades de carbón extraídas, 1.444 transportadas, 100 perdidas en el transporte, 2.157 consumidas.
- Los balances se comprueban cada año (combustible, red, yacimientos, energía, personal) y no hubo **ninguna anomalía** en ninguna corrida.
- Los consumidores reaccionan: la manufactura escala con `0,70 + 0,55 × cobertura energética` y la prosperidad con el servicio eléctrico.
- Las interrupciones tienen causa: 173 pérdidas de suministro registradas, cada una con su evento y su causa en el Estado (7 de ellas mal etiquetadas como petróleo; ver abajo).
- Reparación y recuperación: la prueba de cierre de central y la de crisis comprueban que la red pierde generación y la recupera al repararse, y que la crisis se abre con caída y causa y se cierra al volver el suministro.

**Lo que no está resuelto:**

- **Industrialización natural débil.** Al final del continente de 5.000 años, la energía humana domina, solo 3 de 66 instalaciones abiertas siguen en servicio, y los Estados industriales cubren alrededor del 50 % de su demanda. Las instalaciones se cierran y restauran en ciclo con las reglas de mantenimiento de las grandes obras ([tecnología y regresión](11-TECNOLOGIA-Y-REGRESION.md)).
- **Electricidad casi ausente.** Solo aparece a 10.000 años (159 unidades de generación acumulada). En el resto de corridas, cero.
- **Ninguna crisis energética natural.** La cobertura se queda baja y estable en lugar de caer. Hubo 384 pulsos con déficit y causa pero sin caída.
- **Red lógica.** La red agrupa centrales y ciudades del mismo Estado conectadas por rutas vivas. No hay trazado físico de líneas.
- **Petróleo y gas.** Existen en el modelo, pero en ninguna corrida se extrajo ni transportó petróleo. Las 7 interrupciones de «petróleo» del continente de 5.000 años eran rutas de carbón mal atribuidas. Está corregido (rutas por combustible, prueba 17), pero las cifras de las corridas largas son anteriores a la corrección.

**Siguiente paso recomendado:** medir por qué se cierran las instalaciones energéticas (`--work-audit` en 5.000 años) y decidir si su mantenimiento debe seguir exactamente las reglas de las grandes obras. Cambiarlo es una decisión de diseño, no una corrección.

### 2. Demografía y continuidad de población: RESUELTA

- Nacimientos y defunciones diferenciados: muerte natural por edad, epidemias, hambruna y conflicto, cada causa con su perfil de edades ([demografía](07-DEMOGRAFIA-Y-COHORTES.md)).
- Envejecimiento representado: seis grupos de edad. La proporción de mayores de 65 años pasa del 6 % al 11 % a lo largo del continente de 5.000 años.
- Balances verificados: la suma de edades es igual a la población cada año en cada ciudad (`ageBalance`: 0 anomalías). El censo cierra nacimientos, defunciones, migraciones y colonias.
- Tránsito no duplicado: los colonos en viaje se cuentan aparte y se registran las pérdidas en el mar (`transitLoss`).
- La salud afecta resultados medibles: la esperanza de vida sube de 31–36 a 55–59 años con el conocimiento médico, y los hospitales evitaron unas 32.000 muertes en el continente de 5.000 años. Las muertes por hambruna bajan un 25 % (5.000 años) y un 45 % (10.000 años) frente a reglas 11.

**Límites:** la fecundidad usa un coeficiente de calibración explícito (1,12). En el último año del continente de 5.000 años, la conciliación de edades ajustó de forma proporcional unas 1.400 personas, sobre 871.000 habitantes. La categoría de población «no atribuida» ya existía en reglas 11 y es de magnitud similar (−0,90 M frente a −0,87 M en 5.000 años).

### 3. Rendimiento a largo plazo: SUFICIENTEMENTE PREPARADO

- Costes principales conocidos, con tiempo propio e inclusivo por productor ([rendimiento final](15-RENDIMIENTO-FINAL.md), [`productores-5000.csv`](productores-5000.csv)).
- Comparaciones equivalentes: reglas 11 optimizada es idéntica a la línea base en huella, física, RNG y serie de acontecimientos a 1.000 y 5.000 años.
- Regresiones encontradas y corregidas: autoridad de población (de 10,8 s a 1,5 s), recálculo anual de la esperanza de vida, y orden de claves que rompía la continuación tras cargar.
- Corridas largas viables: 10.000 años en 349 s; mundo grande de 479 ciudades en 104 s para 2.000 años.
- Crecimiento histórico instrumentado (población, edades, diáspora, rutas).

**Límites:** el ruido de la máquina es grande (hasta un 40 % a 1.000 años y un 20 % a 5.000 en corridas repetidas), así que diferencias pequeñas no son atribuibles. Las corridas de 10.000 años y del mundo mediano solo existen con la familia institucional `house`, porque la batería con cuatro familias se detuvo antes de llegar a ellas.

## Archivos

| Archivo | Contenido |
|---|---|
| `js/age-of-power.js` | motor de reglas 12 (demografía, salud, trabajo, energía, industria, estrategias, métricas) |
| `js/age-of-power-ui.js` | sprites por estado, capas de mapa, fichas |
| `test/age-of-power.test.cjs` | 17 pruebas dirigidas |
| `tools/laboratory.cjs` | `--age-of-power`, `--coarse-paths`, invariantes y persistencia de energía |
| `tools/foundations-audit.cjs` | productores nuevos en el perfil |
| modificados | `paths.js`, `sim.js`, `human-age.js`, `economy.js`, `great-works.js`, `great-works-ui.js`, `national-strategy.js`, `final-foundations.js`, `observer-stories.js`, `save.js`, `main.js`, `index.html`, `tools/engine.cjs` |

Evidencia en esta carpeta: `comparacion-mundos.csv/.json`, `serie-continente-5000.csv`, `productores-5000.csv`, `historias-continente-5000.json`, `suite-verificada.txt` y dos capturas. Las corridas completas están fuera del repositorio, en `civ-runs/final/`.

## Pendiente

1. **Prueba de humo del navegador** (`test/browser-smoke.cjs`): no se pudo ejecutar porque Edge ya estaba abierto. La interfaz se verificó a mano.
2. **Continente de 10.000 años y mundo mediano con cuatro familias institucionales**: la batería se detuvo antes. Hay versiones con `house` y una comprobación de continuación del mediano.
3. **Industrialización natural** (ver dependencia 1).
4. **Optimizar la conciliación de edades**: 3,3 millones de llamadas en 5.000 años, la mayoría sin efecto.
5. **Nada está confirmado en git.** Los cambios de 1.8.8 y 1.9.0 están juntos en el árbol de trabajo.

## No hacer

No empezar The Digital Revolution sin antes resolver la industrialización natural: la demanda eléctrica de una era digital no tendría de dónde salir ([preparación](18-PREPARACION-DIGITAL-REVOLUTION.md)).
