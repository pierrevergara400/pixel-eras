# Recursos y bosques

El piloto mide hierro y cobre de casillas con uso `MINE` y un operador coherente con el territorio. La reserva inicial de 720–2.159 se expresa en **unidades del bien metal ya usado por la economía**, asignadas determinísticamente cuando comienza la cobertura de explotación. Cada pulso transfiere a la producción el menor valor entre capacidad del productor y saldo restante. El cambio de controlador conserva la casilla, el ID y el saldo. Al agotarse, se actualiza la disponibilidad comercial y la geología queda como referencia histórica. La roca y las canteras del productor original conservan su función. Otros recursos carecen de una cuenta de extracción separada en esta fase.

El bosque tiene cobertura como fracción terrestre. Campos, barrios, minas y talas reducen el espacio potencial del bosque original. La cobertura evoluciona gradualmente hacia su capacidad, con recuperación más lenta que la pérdida y limitada por el agua. El productor mantiene su inventario de madera de parcelas y aplica un ajuste modesto por condición de la región sede. Los biomas de origen siguen disponibles para caminos y mapas.

[Contabilidad y cobertura](../js/environment.js) · [Prueba de cambio de operador](../test/environment.test.cjs).
