# Arquitectura causal

El módulo `js/history-archive.js` se instala después de las extensiones de PX. Los productores entregan a `historyRecord` la entrada que su regla ya emitió y los valores observados en ese punto. `Sim.log` conserva la asignación de ID, los tipos, el orden y la poda de la crónica.

La ruta anual guarda candidatos en un `WeakMap` asociado al simulador. Tras el retorno de la última fase, `advanceYear` confirma los candidatos, consolida los resúmenes y coloca anclas antes de cerrar el año. Las acciones independientes fuera de un cursor se confirman al concluir su punto de instrumentación. En caso de error crítico, el cursor inválido bloquea el guardado y la restauración vuelve al checkpoint.

El archivo lateral persiste registros compactos y resúmenes. Los índices de consecuencias, aperturas de guerra, fuentes y legados se levantan al consultarlos. La expansión de ficha recorre un salto. La instrumentación anual evita recorrer todas las entradas y la medición exhaustiva se hace al final de una corrida del laboratorio.

El piloto de tratados toma una instantánea de campos escalares de ciudades y Estados durante la resolución de una guerra, incluidas las extensiones. Su coste depende del tamaño de ese mundo y del número de tratados. Las referencias conservan IDs tipados y comparten el objeto de evento mediante las anclas de Foundations.
