# Historias emergentes

Los ejemplos salen del continente de 5.000 años, semilla 42, en reglas 12. `civ-runs/final/historias.cjs` repite la corrida con la misma configuración del laboratorio y guarda cada acontecimiento con su texto y su causa. Los recuentos coinciden con los de la corrida original: 173 interrupciones, 21 ampliaciones, 18 primeros servicios hospitalarios, 1 yacimiento agotado y 1 pérdida de red. Ningún texto está escrito a mano. Todos son del Cronista, con la causa que el motor guardó.

## Recuento

| Acontecimiento | Veces | Primera vez |
|---|---:|---:|
| Primer servicio de un hospital | 18 | año 1.571 |
| Ampliación de una instalación | 21 | año 1.656 |
| Pérdida de abastecimiento de combustible | 173 | año 3.586 |
| Transición demográfica de un Estado | 44 (41 nombres distintos) | año 4.431 |
| Yacimiento agotado | 1 | año 4.731 |
| Red eléctrica sin generación | 1 | año 4.946 |
| Crisis energética | 0 | — |

## Primeros hospitales (siglo XVI del mundo)

> **1571** — Hospital de Jum atiende a unas 396 personas de Jum.
> *Causa:* el servicio comprobado reduce la mortalidad de la población cubierta en proporción a su capacidad, personal y conocimiento médico.

En los 50 años siguientes abren Nyiqis (540 personas), Cheqis (540) y Quaheim (372). En 1656 el hospital de Nyiqis ya trabajaba cerca de su límite y se amplió («hubo fondos, materiales y conocimiento»). Cheqis y Sormum se ampliaron en 2731. A lo largo de la partida, los hospitales evitaron unas 32.000 muertes.

## La ciudad que dependía del carbón ajeno

Quoqu fue la ciudad que más veces perdió el carbón: **12 interrupciones**, la primera en 3.586.

> **3586** — Quoqu pierde el abastecimiento de carbón que llegaba por una ruta comercial.
> *Causa:* el corredor que transportaba combustible dejó de operar.

Treinta años después, en 3.616, volvió a ocurrir. Siete de las 173 interrupciones aparecían como pérdida de «petróleo», aunque eran rutas de carbón. El fallo de atribución ya está corregido ([pruebas](14-PRUEBAS-Y-COMPATIBILIDAD.md)). Le siguen Dai (11), Skoo (10), Byyfath (8) y Sath (8). Son ciudades que importaban carbón por rutas comerciales. El Cronista registra que la ruta dejó de operar, no por qué. Cada interrupción queda registrada como causa en el Estado (`powerCauses`). Si la cobertura energética cae del 72 % o más a menos del 62 %, esa causa permite abrir una crisis.

## Un yacimiento que se acaba

> **4731** — Se agota un yacimiento de carbón explotado por Khath.
> *Causa:* la extracción acumulada alcanzó el potencial geológico del depósito.

Es el único agotamiento en 5.000 años: se extrajeron 2.270 unidades de 10.844 de potencial conocido.

## La red de la Federación de Chul

> **4946** — La red eléctrica de Federación de Chul pierde generación tras el cierre de Central térmica de Oydris.
> *Causa:* una central cerrada no puede seguir suministrando energía a las ciudades conectadas.

Es la única red eléctrica de la partida. Las instalaciones se cierran con las mismas reglas de mantenimiento que las grandes obras ([tecnología y regresión](11-TECNOLOGIA-Y-REGRESION.md)). Con la central se fue la generación de toda la red, y el Estado queda con la red marcada como interrumpida (`state.powerGrid.interrupted`) hasta que haya otra central en servicio. Oydris había abierto también un hospital que atendía a unas 672 personas.

## Transiciones demográficas

> **4431** — República de Skoo completa su transición demográfica: menos nacimientos y más supervivencia infantil.
> *Causa:* la fecundidad estimada bajó a 3,0 hijos por mujer con una supervivencia hasta los cinco años del 90 %.

Después llegan Deaphath (4441), Veaatr (4476) y Sormum (4541). Hasta el año 5.000, 44 Estados cruzan el umbral. Algunos nombres se repiten (Skoo, Veaatr, Phaeheim) porque un Estado nuevo heredó el nombre de otro desaparecido. Ninguna transición está fechada de antemano: ocurre cuando la mortalidad infantil baja lo bastante y la fecundidad la sigue.

## Lo que no ocurrió

**Ninguna crisis energética.** El motor exige que la cobertura caiga del 72 % o más a menos del 62 % y que haya una causa registrada en los últimos 10 años. En esta partida, los Estados industriales cubren alrededor de la mitad de su demanda energética de forma estable, así que nunca hay una caída. La exposición del laboratorio (`--exposure`) contó 384 pulsos con déficit y causa pero sin caída, y 3.061 con déficit pero sin causa registrada. Las interrupciones fueron reales, pero locales. La prueba dirigida 16 comprueba que la crisis sí se abre y se cierra cuando se dan las condiciones ([pruebas](14-PRUEBAS-Y-COMPATIBILIDAD.md)).
