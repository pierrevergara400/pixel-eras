# Compatibilidad de partidas

El formato de guardado sigue siendo V2. El archivo es un objeto aditivo con `schema: 1`. El serializador de Foundations ya soporta Map y referencias compartidas, incluidos los objetos de cola que siguen pendientes. Los índices temporales se reconstruyen al consultar. El interruptor del laboratorio queda fuera del estado guardado.

Se comprobó la lectura del fixture V1 original en Node y Edge. La prueba V2 equivalente a un guardado previo se produce con el archivo deshabilitado, se abre con la versión instrumentada y conserva su pasado sin rellenar causalidad. Una partida preexistente empieza a observar en el año en el que se abre y siguen disponibles sus anclas conocidas. Si todavía no se ha consolidado nada, la cobertura inicial es un dato de sesión.

Las corridas de larga duración guardan y abren un blob aislado, comparan la proyección y el contenido del archivo y avanzan un año adicional desde ambos estados. Las pruebas emplean fixtures o partidas creadas en laboratorio.

Las comprobaciones de proyección, metadatos y continuación pasaron a [1.000](continental-1000.json), [5.000](continental-5000-final.json) y [10.000](continental-10000.json) años.
