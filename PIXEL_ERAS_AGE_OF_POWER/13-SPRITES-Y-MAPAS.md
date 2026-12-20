# Sprites y mapas

La interfaz está en `js/age-of-power-ui.js`. Solo dibuja y no cambia la simulación.

## Sprites de instalaciones

Hay doce formas originales de 9×9 píxeles, una por familia: molino hidráulico, molino de viento, mina, central de vapor, fábrica, depósito, estación, pozo, central hidroeléctrica, central térmica, red e hospital. Hay además dos formas compartidas: cimientos y ruina. El color indica el estado:

| Estado | Representación |
|---|---|
| construcción | cimientos ocres |
| operativa | color de la familia; las centrales y fábricas añaden humo |
| dañada | color de la familia con una marca roja |
| restaurada | color de la familia con una marca verde |
| cerrada | gris |
| abandonada | marrón apagado |
| ruina | forma de ruina |

Cada combinación de familia y estado se dibuja una vez en un lienzo de 11×11 con contorno y se reutiliza en todos los mundos (`atlas`). En el mapa aparecen hasta seis instalaciones alrededor de su ciudad cuando el nivel de detalle dibuja detalles urbanos. El botón «Mostrar obra en el mapa» de la ficha usa el mismo sprite.

![Sprites alrededor de una ciudad con la capa de salud](captura-sprites-capa-salud.jpg)

## Capas «Energía y población»

| Capa | Representación |
|---|---|
| Energía | disco por demanda; color de rojo (sin suministro) a verde (cubierta) |
| Producción industrial | disco por manufactura; naranja claro si faltan insumos |
| Suministro de combustible | líneas de envíos (gris = carbón, violeta = petróleo) y disco por reserva |
| Dependencia | color de azul (autosuficiente) a naranja (importado) |
| Salud | color por índice sanitario y anillo blanco por cobertura hospitalaria |
| Demografía | color por peso de jóvenes y mayores; disco por habitantes |
| Migración | líneas de desplazamientos de los últimos 25 años y disco de diásporas residentes |

La leyenda muestra la producción y el consumo del último pulso, la esperanza de vida y la fecundidad medias del mundo.

## Fichas

- **Ciudad**: pirámide de edades, nacimientos, defunciones, fecundidad y e0, componentes sanitarios, hospital, trabajo y tareas, demanda y fuentes de energía con pérdidas, combustible almacenado, extracción, rutas de abastecimiento, insumos industriales e instalaciones con su estado, personal y producción.
- **Estado**: etapa industrial, conocimiento y adopción, suministro, dependencia, fuente principal, electricidad, red, crisis abierta, fecundidad, transición demográfica, infraestructura por estado e historial de población y suministro.
- **Instalación**: propósito, estado, capacidad instalada y disponible, personal, producción efectiva, personas atendidas, defunciones evitadas y ampliaciones pagadas, además de la contabilidad de Great Works.

![Ficha de ciudad con población, salud y energía](captura-ficha-ciudad-energia.jpg)

Las capturas se hicieron en el navegador integrado con la semilla 42. Para mostrar todos los estados de los sprites sin esperar a la era 8, se añadieron instalaciones a una ciudad. Ese estado inyectado solo se usó en la captura, no en la validación.
