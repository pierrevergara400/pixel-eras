# Arquitectura de proyectos

`sim.greatWorks` es un registro lateral de esquema 1. Cada obra usa `j:ID` y guarda sede, propósito por familia, fundador, administrador, operador institucional cuando procede, etapas, materiales, cuentas, condición y referencias causales. La ciudad y el Estado conservan sus propios objetos. El registro referencia las entidades por ID.

El índice reconstruible agrupa obras por sede, región o corredor. Un conjunto de obras visitables contiene proyectos en ejecución y obras susceptibles de mantenimiento. Los IDs destruidos e inconclusos se conservan en el archivo, y un operador elegible puede retomar una obra inconclusa bajo condiciones de financiación y espera. Las calzadas en servicio tienen su propio conjunto activo. Cada sede puede conservar una obra por familia y el historial conserva ventanas acotadas por obra.

Las oportunidades se escalonan sobre el pulso económico. `off` mantiene productores originales. `shadow` conserva muestras de ofertas y rechazos sin crear proyectos ni gastar recursos, emitir noticias o tocar el RNG. `active` habilita las familias elegidas. Una fase económica fallida impide guardar y permite recuperar el checkpoint previo.

[Registro](../js/great-works.js) · [Mercado](../js/economy.js) · [Compatibilidad](14-PRUEBAS-DETERMINISMO-Y-COMPATIBILIDAD.md)
