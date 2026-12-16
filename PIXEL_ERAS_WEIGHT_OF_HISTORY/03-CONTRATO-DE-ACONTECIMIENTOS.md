# Contrato de acontecimientos

| Campo | Semántica |
| --- | --- |
| `id, year, type, rule` | Identidad de la crónica y punto de instrumentación. |
| `primary, secondary, affected` | Actores, participantes secundarios y entidades afectadas. |
| `causes` | IDs de hechos anteriores efectivamente utilizados. Cada ID debe ser menor incluso dentro del mismo año. |
| `conditions, factors, decision` | Condiciones comprobadas, valores aplicados y modo de decisión. |
| `effects` | Transiciones observadas, con antes y después si está disponible. |
| `evidence, retention, confirmed` | Evidencia del motor, política de ancla y confirmación en el punto seguro. |
| `importance` | Importancia de crónica observada al confirmar. |
| `legacy, source, war` | Datos opcionales de procedencia, legado y apertura. |

Los códigos de referencia reutilizan los del motor, entre ellos `f` Estado, `c` ciudad, `p` personaje, `h` dinastía, `u` cultura, `r` religión, `i` título, `t` casilla, `w` guerra, `tech` tecnología, `a` artefacto, `g` lugar y `e` acontecimiento. La cobertura de productores es parcial. Las instituciones urbanas sin ID propio se expresan mediante tipo y ciudades de origen y destino.

Una causa directa debe tener un vínculo observado. El índice inverso deriva consecuencias posteriores de esas mismas aristas. El motor guarda versiones simuladas en su registro de mitos y la interfaz muestra las coincidencias temporales en secciones de contexto. El sistema evita reconstruir causalidad retrospectiva a partir de texto.
