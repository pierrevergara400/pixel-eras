# Casas mercantiles y bancos

El contrato de crédito sigue siendo una entrada en `house.loans`. Al concederlo, `houseLend` debita la casa y acredita al Estado por el mismo importe. Si la casa activa rechaza la operación, los saldos y la cartera se conservan. El Estado puede acudir a otros productores o prestamistas conforme a las reglas existentes.

El piloto conserva el filtro de mercado, crédito previo, relaciones hostiles y el guardado de la tirada original. Examina cuánto quedaría en caja y la carga del deudor al considerar una guerra o proyecto activo de recuperación. El rechazo documenta el importe propuesto, la carga, la causa y el ID del proyecto cuando se conoce. Solo una parte de los rechazos se anuncia en la crónica para limitar el ruido.

El pago, mora, reclamación, expropiación y quiebra siguen en `merchants.js`. En la fusión, los créditos pasan a la sucesora y se vacía la cartera de la extinta. La regla heredada transfiere 90 % de la liquidez positiva. Se protege el productor contra una absorción repetida. La valoración monetaria de privilegios e indemnizaciones de impago sigue siendo parcial. Los préstamos soberanos entre Estados en `coin.js` y los bancos urbanos quedan fuera del piloto.

[Productor](../js/merchants.js) · [Pruebas](../test/institutions.test.cjs) · [Conflictos naturales](17-HISTORIAS-INSTITUCIONALES.md).
