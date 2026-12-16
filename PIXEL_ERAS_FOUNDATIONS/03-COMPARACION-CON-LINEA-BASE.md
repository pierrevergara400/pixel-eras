# 03 · Comparación con la línea base

**Base** `ee50409`. Las proyecciones originales de semilla 42 antes de los arreglos coincidieron con los artefactos de auditoría. Las comparaciones posteriores usan los mismos ajustes de escenario, tamaño y horizonte cuando existe un control base. Los habitantes de la base están redondeados en el JSON original; para la tabla se redondean también los del laboratorio nuevo.

| Caso reproducido | Base | Después | Qué se verificó |
|---|---|---|---|
| Costa falsa | Interior pierde el 2 % con `port=-1`. | Interior intacto; costa y puerto 0 sí sujetos al pulso. | La pérdida de habitantes queda registrada como mortalidad sin destinos inventados. |
| Cruzada dirigida | Año 500 seguía en expansión con marca de traición inválida. | Año 500 el proyecto se había cerrado y el personaje seguía vivo. | El Estado volvió a un régimen ordinario; la prueba fue intervención controlada. |
| Cohorte | 20 movidos de una fe/cultura de 5. | Se trasladan 4,5 respetando el límite previo de 90 %; 0,5 permanece físicamente y queda registrado como detalle compactado. | Cabezas de ambas ciudades conservadas. |
| Conurbación | Población conservada, grupo absorbido sin representación. | En fixture de 400, 96 retienen el par minoritario y 4 se registran como compactados. | La ciudad sucesora y las referencias patrimoniales permanecen. |
| Familia | Una alerta de diferencia de 11 años en la prueba larga. | Los productores validan 18 años ordinarios para ambos padres; vínculos antiguos se informan, nunca se corrigen automáticamente. | Tests de parentescos biológicos y de atribución. |
| Archivo futuro | Un contenedor V999 sintético fue admitido antes. | Se rechaza con un error controlado; el V1 histórico sigue legible. | Ejecución real del fixture y archivo V2. |

Las divergencias de huella son esperadas. Edades y nacimientos alteran sucesiones y consumo de RNG; coherencia de dueños cambia el conjunto de decisiones de cada facción; conservar cohortes y nómadas cambia migración y mezcla; la ceniza tiene consecuencias que antes no afectaban cosechas. Todos interactúan en el mismo año y a largo plazo no se puede atribuir un delta a un solo arreglo. Menos guerras en una semilla y más en otra no prueban un cambio universal de agresividad. Las desigualdades de tamaño/dominio se observan, sin poner un límite a hegemonías.

[Base 42/100](../SIMSIM_AUDIT/prueba-42-100.json) · [Base 42/1.000](../SIMSIM_AUDIT/prueba-42-1000.json) · [Base 808/5.000](../SIMSIM_AUDIT/prueba-808-5000.json) · [Base 42/10.000](../SIMSIM_AUDIT/prueba-42-10000.json)

## Trayectorias emparejadas

| Semilla y año | Habitantes base → Foundations | Ciudades activas base → Foundations | Estados activos base → Foundations | Guerras acumuladas base → Foundations |
|---|---:|---:|---:|---:|
| 42 / 100 | 291 → 299 | 5 → 5 | 5 → 5 | 0 → 0 |
| 42 / 1.000 | 58.851 → 64.651 | 196 → 175 | 21 → 15 | 90 → 61 |
| 43 / 1.000 | 58.761 → 57.988 | 185 → 178 | 24 → 22 | 87 → 68 |
| 44 / 1.000 | 47.985 → 57.418 | 167 → 179 | 19 → 21 | 43 → 48 |
| 808 / 5.000 | 420.506 → 923.227 | 142 → 114 | 9 → 8 | 662 → 649 |
| 42 / 10.000 | 1.579.012 → 1.255.086 | 78 → 96 | 4 → 5 | 1.339 → 1.165 |

El 42 largo de la base registró 5.169 observaciones de pertenencia incorrecta y una alerta de cronología parental de 11 años. En la corrida final no se observaron discrepancias de pertenencia al cierre ni alertas bajo la regla ordinaria nueva. Registró 64.460 eventos en total, 17.007 entradas de crónica caliente y 374 anclas explícitas. Su mayor potencia **al cierre** listó 52,1 % de ciudades. Ese valor final no equivale al máximo histórico de 93,6 % observado en la base. [Corrida final](fundaciones-42-10000.json)
