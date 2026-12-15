# Fase 19 · Escalas de tiempo, árboles genealógicos y el Emperador de la Humanidad

Tres bloques independientes. Cada uno tiene sus archivos; `index.html` y `README.md` se tocan
con ediciones pequeñas y localizadas (relee antes de editar si otro agente pudo cambiarlos).

Reglas comunes:
- Mismo estilo del proyecto: IIFE `(function(){ 'use strict'; ... })()`, extender `PX.Sim.prototype` (P)
  y `PX.UI.prototype` (U) envolviendo funciones existentes (`const _x = P.x; P.x = function(){ _x.call(this); ... }`).
- Textos en español, tono de crónica como el resto del juego.
- La simulación debe seguir siendo determinista con la semilla: usar solo `this.rng`, nunca `Math.random` dentro de la simulación.
- Partidas guardadas antiguas deben seguir cargando (campos nuevos opcionales, con valores por defecto).
- Nada de nombres ni términos registrados de Warhammer (nada de "Imperium", "Astartes", "Primarcas",
  "Trono Dorado", "Horus", "Dios-Emperador", "Herejía de Horus", "Caos"...). El concepto se inspira, los nombres son originales.

---

## A · Velocidades por escalas de tiempo  (main.js, index.html #speed, ui.js toasts, ux.js, css/style.css, README)

Problema: a 1× pasa un año por segundo y el tester dice que todo va demasiado rápido.

Nuevas velocidades = "cuánto tiempo del mundo pasa en un segundo real":

| Tecla | Botón   | Años/segundo (G.speed) |
|-------|---------|------------------------|
| Espacio | ⏸     | 0 |
| 1 | Semana  | 1/52 |
| 2 | Mes     | 1/12 |
| 3 | Año     | 1 |
| 4 | Lustro  | 5 |
| 5 | Década  | 10 |
| 6 | Siglo   | 100 |
| 7 | MAX     | 300 (lo que dé el ordenador) |

- `index.html`: los botones de `#speed` con `data-speed` como clave (`week`, `month`, `year`, `lustrum`,
  `decade`, `century`, `max`) y una tabla `SPEEDS` en main.js que mapee clave → años/s; el resaltado del botón
  activo compara claves, no flotantes. Título de cada botón:
  «1 semana por segundo (1)», etc. Etiquetas cortas: `Sem`, `Mes`, `Año`, `Lus`, `Déc`, `Sig`, `MAX`.
- `main.js`: `setSpeed` acepta la clave o el número; los atajos de teclado 1–7. Las comparaciones existentes
  (`G.speed >= 20`, `>= 80`, `>= 300`) siguen funcionando con los valores numéricos.
  Velocidad por defecto al reanudar (`G.lastSpeed`): **Mes** (un año = 12 s).
- **Calendario dentro del año**: con velocidades < 1 año/s, `#year` muestra también el mes y la semana del
  año en curso, calculados de `G.acc` (0→1): «Año 342 · Mes 5 (Siembra) · Sem. 19». Crea 12 nombres de mes
  propios y neutrales (p. ej. Hielo, Deshielo, Siembra, Flores, Pastos, Siega, Calor, Uvas, Vendimia, Nieblas,
  Lluvias, Lumbre). Debe actualizarse cada cuadro (o cada ~100 ms) sin forzar `ui.refresh`.
  A velocidad ≥ 1 se muestra solo el año como ahora.
- **Avisos repartidos en el año**: el año N se simula entero al empezar; con velocidades < 1 año/s, los avisos
  (`ui.toasts`) de las entradas del año no deben salir todos de golpe: asigna a cada entrada de la crónica un mes
  determinista (p. ej. hash de su índice en el log, 0–11, sin usar el rng de la sim) y muestra el aviso cuando el
  calendario llega a ese mes. A velocidad ≥ 1 se comporta como ahora. Si `toasts` no se presta a esto sin un
  cambio grande, haz la versión más simple que funcione y explícalo.
- La barra de estado / panel siguen refrescando como ahora (no más trabajo por cuadro).
- `ux.js`: actualizar la ayuda de atajos (`?`) y cualquier referencia a 1–5. `README.md`: tabla de controles.
- Comprobar que pausar/guardar/las decisiones de modo rol siguen funcionando (usan `setSpeed(0)` y `G.resume`).

Hecho cuando: los 7 botones y teclas funcionan, a «Semana» un año dura 52 s y el calendario avanza semana a
semana, a «Siglo» va como el antiguo 80×/MAX, sin errores en consola.

---

## B · Árboles genealógicos  (nuevo js/lineage.js + css/lineage.css, enganches en index.html)

Los personajes ya tienen `father`, `mother`, `spouses[]`, `children[]`, `house`, `born`, `died`, `rulerOf`,
`reignStart/End`, `female`, `bastard`. Hoy la ficha de casa (`U.pHouse` en ui.js) solo lista nombres por generación.

Crear un visor de árbol genealógico real:
- Botón **«🌳 Árbol genealógico»** en la ficha de personaje (`U.pChar`, envolver) y en la de casa (`U.pHouse`,
  envolver; sustituye o acompaña la lista «ÁRBOL FAMILIAR»).
- Abre un modal/ventana grande (estilo de los modales existentes, mirar `#modal` y css/style.css) con un árbol
  dibujado en SVG o en HTML+CSS posicionado:
  - **Desde un personaje**: ancestros hasta 3 generaciones arriba (padres, abuelos, bisabuelos) y descendientes
    hasta 3 generaciones abajo; cónyuges junto a cada persona, hermanos del foco.
  - **Desde una casa**: árbol dinástico desde el fundador hacia abajo (solo miembros de la casa + cónyuges),
    con límite razonable (p. ej. 8 generaciones visibles, botón para subir/bajar) para que no explote en casas enormes.
  - Cada nodo: nombre (`s.charName`), años (n.–m.), color/borde según su casa (puedes usar el escudo
    `PX.coatURL(house.coat)` en pequeño), ♛ si reinó, † si murió, cursiva si ilegítimo, resaltado el foco
    y el personaje que juega el usuario en modo rol si lo hay.
  - Líneas padre/madre → hijo y unión de cónyuges.
  - Clic en un nodo: recentra el árbol en esa persona. Botón/doble clic «Ver ficha» abre su ficha
    (usar el mecanismo existente de enlaces de la UI, mirar `this.lp` / cómo se navega a una ficha `p`).
  - Arrastrar para desplazarse y rueda para zoom dentro del modal (o scroll nativo si es más simple).
  - Leyenda pequeña de símbolos. `Esc` cierra.
- Pausar la partida mientras el árbol está abierto no es obligatorio; si se hace, restaurar la velocidad al cerrar.
- Rendimiento: generar el árbol solo al abrir/recentrar, nunca por cuadro.

Hecho cuando: desde cualquier personaje o casa se abre un árbol legible, navegable y sin errores en consola,
también con personajes sin padres conocidos o casas de 1 miembro.

---

## C · El Emperador de la Humanidad  (nuevo js/emperor.js + css si hace falta, enganche en index.html tras demigods.js)

Un evento **rarísimo**: como mucho una vez por partida. Aparece un ser que dice haber caminado entre los hombres
desde el principio de los tiempos y que se proclama Emperador de la Humanidad, decidido a unir a toda la
humanidad bajo un solo trono. Inspirado en el concepto de Warhammer 40k, con nombres y textos originales.

Molde: `js/demigods.js` (spawnDemigod, demiRise, demiTake, demiWar, demiLeave, diadochi, kill, el gancho en
`P.sagaStep`, la ficha en `U.pChar`, las acciones de la mano del destino al final del archivo). Reutiliza sus
funciones (`spawnState`, `startWar`, `newReligion`, `newArtifact`, `newChar`, `log(...).great = true`) en vez de duplicarlas.

Aparición:
- Natural: `maxEra >= 2`, ningún Emperador antes en la partida (`this.emperor == null`), prob. por año ≈ 1/6000
  (que salga en una minoría de partidas de 5000 años). Ciudad elegida ponderando ciudades grandes y época de guerras.
- Mano del destino: añadir una acción «Que aparezca el Emperador de la Humanidad» (variante al azar o elegible)
  junto a las de los semidioses, solo si aún no ha aparecido.
- El personaje: inmortal a la vejez y la peste (como los semidioses), estadísticas máximas, `ch.emperor = {variant, y, phase, ...}`,
  epíteto y rol propios. Entrada de crónica `great` y un aviso especial muy visible.

Las **4 variantes** (se elige una con pesos según el mundo; cada una con arco de inicio → auge → final y 6+ textos de hazañas):

1. **La Gran Unificación** (`cruzada`). Toma o funda un Estado («El Imperio de la Humanidad» o nombre generado),
   declara guerras de unificación sin parar y anexiona rápido. Engendra o adopta entre 4 y 8 **«Hijos del Emperador»**
   (generales casi inmortales, personajes con nombre y epíteto, cada uno con un ejército/frente). Al cabo de
   unas décadas, el hijo favorito **se rebela** (traición): guerra civil, la mitad de los hijos se va con él.
   Final: el Emperador vence al traidor pero queda moribundo: no muere, queda «sentado en el trono, entre la vida
   y la muerte», el Estado se vuelve teocracia de culto al Emperador (nueva religión) y se lo da por vivo para siempre
   (`phase: 'trono'`, sigue figurando en su ficha). Si el traidor gana: el Emperador muere y el imperio se parte (usar `diadochi`).

2. **La Verdad Imperial** (`razon`). Unificador racionalista: conquista y además **prohíbe las religiones** —
   persecución de templos, estabilidad baja en ciudades muy creyentes, revueltas de fieles; impulsa la era/ciencia
   de su Estado. Final irónico: al morir o desaparecer, sus súbditos lo divinizan (nueva religión que lo adora,
   justo lo que prohibía), y la crónica lo subraya.

3. **El Emperador Caído** (`tirano`). Empieza como salvador y se corrompe: tras unas décadas, crueldad, purgas
   de su corte, impuestos, ciudades arrasadas; el mundo entero se coaliga contra él (guerra de muchos Estados).
   Final: cae en batalla o es traicionado por su guardia; su imperio estalla en muchos Estados; queda en la memoria
   como «el que pudo salvarnos». Debe poder perder.

4. **El Vigilante Errante** (`errante`). No reclama trono: recorre el mundo de reino en reino durante décadas,
   detiene guerras (fuerza paces), enseña (sube la era o el conocimiento de los reinos que visita), corrige a
   reyes crueles. Final: se despide anunciando que volverá cuando la humanidad esté a punto de perderse; deja una
   reliquia y un culto que espera su regreso; durante siglos pueden aparecer impostores (como los falsos mesías de demigods).

Interfaz:
- Ficha del Emperador (envolver `U.pChar`): bloque propio con variante, fase, misión y progreso, Hijos (si los hay),
  hazañas y desenlace.
- Mapa: un aura o marcador dorado sobre la capital del Emperador si es sencillo (mirar el aura de demigods en
  `R`/render); opcional.
- Pestaña Mundo: mientras viva, una línea destacada «El Emperador de la Humanidad reina en…» si hay un hueco fácil
  para ello; opcional.

Hecho cuando: con la mano del destino se puede invocar cada variante, cada una recorre su arco completo en una
partida a velocidad alta sin errores en consola, y la aparición natural es muy rara.

---

## Revisión
Tras cada bloque, el revisor comprueba: el bloque cumple su «hecho cuando», no hay `Math.random` en la sim,
guardados antiguos cargan, no hay errores de sintaxis (`node --check js/archivo.js`), y no se rompió nada fuera de su zona.
