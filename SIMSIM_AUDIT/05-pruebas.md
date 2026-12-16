# 05 · Experimentos reproducibles y límites

## Método

Base `ee50409`, Node.js 24.24.0. El [ejecutor](experimento.cjs) carga 62 de los 65 scripts del HTML en el mismo orden, en un VM distinto por proceso. Sustituye DOM, almacenamiento y temporizadores por objetos inertes y omite `main.js`, `director.js` y `ux.js`. Construye el mundo y usa `PX.Sim.step()`, que drena los generadores de las mismas fases anuales llamadas por la aplicación. Sin acceso a partidas, navegador o archivos de usuario. Todas las corridas usan mapa pequeño de 128×96. El motor arranca en **año 1**; el objetivo “año 100” ejecuta 99 pasos. Los ensayos no cambian archivos originales ni config del repositorio.

La huella SHA-256 incluye año, estado RNG, serial, ciudades, Estados, personajes, guerras, religiones, culturas y crónica. Es una proyección. El guardado/carga ensayado usa las funciones gzip del motor y datos en memoria, seguido de un avance de ambos estados. `sameSharedEvent` en el JSON comprueba únicamente que la cola de avisos vuelve vacía cuando contenía entradas; la identidad de referencia efectivamente compartida se verificó por separado en la prueba focal. Se contaron años-ciudad con ausencias en índices de propietario, población inválida y propietaria inactiva. Al final se verificaron ciclos, enlaces recíprocos de parentesco y cónyuges, referencias inexistentes y años incompatibles con los umbrales indicados en el ejecutor.

## A–E y G · Corridas sin invocaciones

“Vivas/total” cuenta registros históricos. Guerras es total, con activas entre paréntesis. La era corresponde al índice de `PX.ERAS`. El dominio máximo usa el número de ciudades que lista la potencia mayor dividido por ciudades vivas del mundo. El índice territorial puede quedar pendiente de reconstrucción hasta el siguiente año.

| Escenario y semilla | Año | Población | Ciudades | Estados | Guerras | Era | Evidencia |
|---|---:|---:|---:|---:|---:|---:|---|
| Continente, 42 | 100 | 291 | 5/5 | 5/5 | 0 (0) | 0 | [A](prueba-42-100.json) |
| Continente, 42 | 500 | 7.658 | 45/45 | 3/8 | 4 (0) | 1 | [B, punto intermedio](prueba-42-10000.json) |
| Continente, 42 | 1.000 | 58.851 | 196/196 | 21/86 | 90 (6) | 2 | [C](prueba-42-1000.json) |
| Continente, 43 | 1.000 | 58.761 | 185/185 | 24/89 | 87 | 3 | [G](prueba-43-1000.json) |
| Continente, 44 | 1.000 | 47.985 | 167/167 | 19/48 | 43 | 2 | [G](prueba-44-1000.json) |
| Continente, 42 | 5.000 | 1.675.039 | 111/240 | 8/551 | 834 (1) | 8 | [D, punto intermedio](prueba-42-10000.json) |
| Archipiélago, 808 | 5.000 | 420.506 | 142/152 | 9/381 | 662 (3) | 7 | [D](prueba-808-5000.json) |
| Continente, 42 | 10.000 | 1.579.012 | 78/240 | 4/867 | 1.339 (1) | 8 | [E](prueba-42-10000.json) |

- **Desarrollo inicial:** los cinco núcleos surgieron en el año 1. Al año 100 todavía eran cinco Estados, culturas y religiones. Se habían registrado 253 personajes (104 vivos) y 82 acontecimientos. Al año 500 la dispersión aceleró a 45 ciudades y 4 guerras acumuladas.
- **Determinismo controlado:** coincidió la huella del año 100 de la corrida corta con el hito de la corrida larga, y la huella de las 1.000 con su hito equivalente `10cacc76…`. Cargadas desde gzip, las corridas de hasta 1.000 años conservaron la huella comparada y volvieron a coincidir un año después. El archivo de la semilla 42 pasó de 194.537 bytes en año 100 a 901.974 en año 1.000.
- **Diversidad:** las tres semillas continentales variaron entre 43 y 90 guerras acumuladas, 48–89 Estados históricos, eras 2–3 y 6–9 culturas vivas. Es evidencia de diversidad agregada y temporal. Cambiar escenario y semilla a la vez, como en archipiélago, impide aislar cuál produjo la diferencia. No se midió distancia narrativa normalizada.
- **Crecimiento del archivo:** el continente largo conservó 35.822 personas, 867 Estados, 545 artefactos, 220 mitos y 400 capturas de mapa. Se habían asignado 64.801 IDs de eventos y quedaban 18.013 entradas. La diferencia incluye podas y posibles supresiones anteriores. Al 5.000 el archipiélago tenía 27.285 personas, 137 mitos, 241 artefactos y 19.060 entradas. Las pruebas de 5.000 y 10.000 no hicieron guardado comprimido.
- **Rendimiento observado:** 0,48 s a 100, 19,8–22,8 s en las tres semillas a 1.000, 93,45 s en archipiélago a 5.000, y 282,65 s en continente a 10.000. La memoria residente al cierre reportó 526 y 565 MiB en las dos corridas largas. Los procesos se lanzaron con concurrencia durante la auditoría. Estas cifras no son un benchmark de cuadros, memoria máxima ni una comparación controlada de costes por fase.
- **Integridad:** las corridas llegaron a sus años objetivo sin excepciones propagadas ni `console.error` del motor. El continente largo produjo 5.169 observaciones año-ciudad de divergencia entre el propietario de la ciudad y la lista de ese propietario, desde el año 149. [rebuildFactions](../js/sim.js#L344) se ejecuta antes de [transferCity](../js/sim.js#L594) y de otras altas/bajas de ciudades. Es una inconsistencia de vista al cierre, en general compatible con reconstrucción diferida; otros consumidores del año pueden leerla. No se comprobó uno por uno que cada registro se reparase en la siguiente fase.
- **Genealogía:** una alerta al año 10.000, persona 34.302 nacida en 9.373, padre o madre 34.299 nacido en 9.362, diferencia de 11 años. No hubo otros fallos de los chequeos instrumentados en las salidas. `addFamily` crea hijos retroactivamente con límite basado solo en la edad del personaje principal; es una ruta candidata, sin atribución de ese registro concreto al método. El conteo de enlaces vivos no cubre matrimonio simultáneo, solapamiento de reinados ni toda coherencia social. [addFamily](../js/sim.js#L1037)

## F · Mito y desenlaces

| Corrida | Resultado |
|---|---|
| Aparición natural en continente 42, año 10.000 | Semidiós de guerra natural con misión cumplida y muerte/partida en 990. Emperador Tirano aparece en 5.309, alcanza 36 ciudades propias, entra en caída en 5.338 y termina asesinado en 5.350 tras activarse su coalición. [Salida](prueba-42-10000.json) |
| Aparición natural en archipiélago 808, año 5.000 | Cuatro semidioses naturales registrados (sabio, guerra y dos profetas); dos misiones logradas y dos fallidas. No apareció el Emperador. [Salida](prueba-808-5000.json) |
| Cruzada dir., año 130 → 500 | Imperio con pico de 16 y Emperador aún en `reina`; `betrayed=true`, sin traidor, pasada la fecha de activación 193. [Salida](prueba-42-500-cruzada.json) |
| Razón dir., año 130 → 500 | Asesinato en 215, máximo de una ciudad controlada por su Estado durante el arco, sin unificación. [Salida](prueba-42-500-razon.json) |
| Tirano dir., año 130 → 500 | Batalla en 192, pico de cuatro ciudades. [Salida](prueba-42-500-tirano.json) |
| Errante dir., año 130 → 500 | Partió en 278 tras sus visitas y no tuvo trono. [Salida](prueba-42-500-errante.json) |
| Sabio dir., año 130 → 500 | El sabio concluyó sin cumplir misión y con salida en 203. También surgieron dos semidioses naturales en esta historia intervenida. [Salida](prueba-42-500-demi-sabio.json) |

Las apariciones dirigidas llaman al método real en la primera ciudad elegible a partir del año 100. Se ejecutaron al año 130. No pasan por el coste o por el botón de destino y no se usaron para calcular tasas. El supuesto de una sede limpia y temprana explora el fracaso de misión. No se probaron de forma dirigida las otras cuatro clases de semidiós, las dos ramas de traición en Cruzada ni la reencarnación. Con estas corridas la frecuencia mítica real sigue por estimar.

## H · Recursos y pruebas focales

- **Sin recursos depositados**, continente 42 hasta año 1.000. Se rellenó con −1 el vector de depósitos del mundo aislado antes de construir la simulación. El bioma, alimento basal, árboles y producción abstracta del terreno siguen operativos. Resultado 64.111 habitantes, 182 ciudades, 16 Estados activos, 90 guerras acumuladas y era 3 frente a 58.851 habitantes, 196 ciudades, 21 Estados, 90 guerras y era 2 en el control. Como el azar compartido diverge, la diferencia ilustra sensibilidad y capacidad de continuar, sin demostrar un beneficio de eliminar recursos. [Salida](prueba-42-1000-no-resources.json)
- **Migración dirigida.** Cohorte cultura/fe de cinco personas. Solicitó 20 y movió 20, aunque la población total quedó en 200. El límite usa toda la cultura y después sustrae por la fe exacta. El faltante no reduce `n` y se crea composición religiosa de forma implícita en el destino. La ruta de persecución normal calcula la petición como una fracción de la cohorte, de modo que este ensayo confirma el fallo del método ante una solicitud superior, no la frecuencia en condiciones normales. [movePeople](../js/peoples.js#L49) · [Salida](prueba-focal.json)
- **Conurbación dirigida.** Dos ciudades de veinte habitantes conservaron 40 en total, el ID absorbido quedó unido a la receptora, su cultura pasó a 0 % en la mezcla de destino y prevaleció la escuela receptora. La rutina no pondera la mezcla por población. [mergeCity](../js/society.js#L12) · [Salida](prueba-focal.json)
- **Clima dirigido.** Ciudad interior, `port = -1`, bajó de 1.000 a 980 en un pulso de crisis activa. `c.coast || c.port` toma −1 como verdadero; el atributo de la ciudad es `coastal`. Este fallo confunde el alcance y el conteo de desplazados. [Definición de ciudad](../js/sim.js#L206) · [Pulso](../js/modern.js#L189) · [Salida](prueba-focal.json)
- **Persistencia dirigida.** Un objeto compartido por dos propiedades conservó identidad tras cargar. Un archivo sintético con payload válido y versión 999 fue aceptado. Se alteró exclusivamente una copia generada en memoria. [LoadBlob](../js/save.js#L116) · [Salida](prueba-focal.json)

**Pendiente.** Pruebas forzadas de fragmentación extrema, hegemonía preconstruida, colapso demográfico y desaparición de instituciones científicas. La trayectoria larga contiene hegemonía y contracción observadas, sin control contrafactual para cada una. Quedan pendientes UI/Canvas/IndexedDB en navegador, mapas mayores, guardado tardío, pruebas de interacción durante fases y compatibilidad con archivos de versiones históricas.

## Comandos de reproducción

Desde la raíz, cada comando imprime JSON y usa únicamente estado aislado.

```powershell
node SIMSIM_AUDIT/experimento.cjs 42 10000 continente
node SIMSIM_AUDIT/experimento.cjs 808 5000 archipielago
node SIMSIM_AUDIT/experimento.cjs 43 1000 continente
node SIMSIM_AUDIT/experimento.cjs 44 1000 continente
node SIMSIM_AUDIT/experimento.cjs 42 500 continente cruzada
node SIMSIM_AUDIT/experimento.cjs 42 1000 continente '' no-resources
node SIMSIM_AUDIT/experimento.cjs 42 1 continente '' focused
node SIMSIM_AUDIT/indices.cjs
```
