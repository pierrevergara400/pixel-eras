# Salud y mortalidad

## Índice sanitario

En cada pulso económico, `powerHealth` calcula el índice sanitario de cada ciudad con sus componentes:

| Componente | Peso | Fuente |
|---|---|---|
| Alimentación | 0,24 | satisfacción de grano del pulso |
| Agua | 0,12 | agua de la región ambiental y presencia de río |
| Saneamiento | 0,26 | acueducto, era y penalización por tamaño urbano |
| Conocimiento médico | 0,38 | `state.invMed` del sistema técnico existente |
| Epidemia activa | −0,08 | la peste en curso de la ciudad |

Antes del primer pulso se usa el mismo cálculo sin hospital.

## Mortalidad por grupo

```
q[i] = BASE_Q[i] × (1 − REDUCE[i] × salud^1,5) × hacinamiento × (1 − cobertura × eficacia × HOSPITAL[i])
```

- `BASE_Q`: 10 %, 1,2 %, 1,2 %, 1,55 %, 3,1 % y 12,5 % anual.
- `REDUCE`: reducción máxima atribuible a la salud, mayor en la infancia.
- Hacinamiento: crece cuando la población supera el 82 % de la capacidad y afecta sobre todo a niños y mayores.
- La mortalidad anual por grupo queda entre 0,04 % y 60 %.

Esperanza de vida estimada que resulta:

| Salud | e0 sin hospital | e0 con 60 % de cobertura y eficacia 0,4 |
|---|---|---|
| 0 | 29,2 | 35,1 |
| 0,3 | 33,2 | 39,1 |
| 0,6 | 42,5 | 48,2 |
| 0,8 | 52,8 | 58,1 |
| 0,95 | 64,2 | 69,1 |

## Tres medidas distintas

- **Esperanza de vida estimada** (`vital.e0`): se calcula con la tabla de mortalidad vigente al nacer. Se actualiza en cada pulso económico.
- **Edad media observada de muerte**: `demographicRates().meanDeathAge` usa las defunciones registradas en el año.
- **Edad máxima de un personaje**: sigue las reglas de personajes. Los emperadores y semidioses conservan sus excepciones.

## Epidemias sin duplicar

La epidemia existente (`city.plague`) sigue siendo la autoridad de los brotes. En reglas 12, sus muertes se reparten por edades con el perfil `epidemias` y, además, la epidemia activa baja el índice sanitario. No existe un segundo sistema de epidemias.

## Efectos medibles

La salud cambia la mortalidad por grupo y, con ella, la fecundidad de reemplazo, la participación laboral y la esperanza de vida. Las corridas largas registraron un aumento de e0 de unos 36 años en la prehistoria a 57 en la era 8, con la semilla 42 ([comparación de mundos](16-COMPARACION-DE-MUNDOS.md)).
