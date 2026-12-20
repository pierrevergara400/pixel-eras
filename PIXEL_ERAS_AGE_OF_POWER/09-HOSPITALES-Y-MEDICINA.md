# Hospitales y medicina

El hospital es una familia de Great Works que exige `medicina` y era 4.

## Ciclo de vida

| Estado | Cómo se alcanza |
|---|---|
| abierto | se aprueba cuando la ciudad tiene nivel 2, al menos 350 habitantes, cobertura inferior al 60 % y al menos 8 trabajadores de servicios |
| en construcción | trabajo, fondos y materiales del sistema de obras |
| operativo | se completa y su condición es al menos 0,34 |
| ampliado | uso alto, fondos y materiales; +50 % de capacidad por nivel, hasta 3 niveles |
| con poco personal | servicios insuficientes; atiende en proporción al personal |
| dañado | condición entre 0,34 y 0,55 |
| cerrado | falta de mantenimiento, guerra con inestabilidad, bancarrota o pérdida de la técnica sin práctica |
| restaurado | una reparación financiada lo devuelve a servicio |
| heredado | un cambio de soberanía lo transfiere al nuevo Estado |

## Servicio

```
capacidad = 600 × (1 + 0,5 × ampliaciones) × (1,6 desde la era 7) × condición
atendidos = mín(población, capacidad × personal × factor energético)
eficacia  = 0,08 + 0,5 × conocimiento médico, máximo 0,5
```

Desde la era 8 el hospital forma parte de la demanda eléctrica. Si no recibe electricidad, su servicio baja hasta el 70 %. La cobertura (atendidos / población) reduce la mortalidad por grupo con el factor `HOSPITAL`, mayor en la infancia.

El primer servicio comprobado registra `power.hospitalService`, con su población cubierta y su eficacia. El hospital acumula `served` y `averted`; esta última cifra estima las defunciones evitadas por diferencia entre la mortalidad con hospital y sin él.

## Capacidad insuficiente

Si la cobertura de un hospital operativo baja del 50 %, se envía la señal de exposición `sanidad · capacidad insuficiente`. Las estrategias sanitarias examinan esa cobertura antes de proponer nuevas obras.

## Relación con la medicina existente

El conocimiento médico (`invMed`) ya reducía la mortalidad epidémica en reglas anteriores, y aquí sigue haciéndolo. También determina la eficacia hospitalaria. El hospital no crea conocimiento: lo aplica.
