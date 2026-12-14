# Pixel Eras — Análisis de la partida y plan de la fase 8

Partida analizada: año 5000, mapa grande (340×240). 7,8 millones de habitantes, 741 ciudades y 32 Estados vivos.
A lo largo de la historia: 655 Estados, 1317 guerras y 73 624 personajes.

---

## 1. Diagnóstico

### 1.1 Lenguas: 135 para 7,8 millones. Son demasiadas, y por un motivo concreto

| Dato | Valor |
|---|---|
| Lenguas vivas | 135, de las que solo 3 son dialectos |
| Lenguas con 1 o 2 ciudades | **91 de 135** |
| Hablantes por lengua | mediana de 14 000; las 5 mayores tienen entre 0,5 y 1 millón |
| Familias lingüísticas | 6 |
| Lenguas nacidas en la partida | 270: 110 por frontera, 112 por mar y 48 por lejanía |
| Dialectos que llegaron a lengua | 138, casi todos |

**¿Es un número normal?** Depende de lo que se cuente:
- En la Tierra hay unas 7000 lenguas para 8000 millones de personas, pero casi todas son pequeñas y sin Estado.
- En un mundo de 32 Estados y 741 ciudades, lo creíble serían unas **30–60 lenguas con peso propio**, más varios dialectos regionales.
- Lo esperable es que las lenguas **aumenten hasta la Edad Media** (40–80), porque el mundo está fragmentado. Después **bajan en la era moderna**, porque la escuela, la imprenta y el Estado-nación unifican el habla.

**Por qué salen tantas:**
- Las lenguas solo nacen; **nunca mueren ni se asimilan**. Una lengua de una sola ciudad dentro de un Estado que habla otra sobrevive 3000 años.
- Los dialectos se vuelven lenguas casi siempre (138 de 141), aunque no tengan un Estado propio. Como dice el refrán, «una lengua es un dialecto con ejército». Aquí los dialectos no necesitan ejército.
- En la era moderna no hay ninguna fuerza que unifique el habla.

### 1.2 Gobiernos: salieron 22 de los 25 tipos, pero el mundo acaba demasiado uniforme

**Cuántos Estados tuvieron cada gobierno alguna vez:**

| Gobierno | Estados | Por qué sale tanto o tan poco |
|---|---|---|
| Principado | 366 | Es lo que recibe casi cualquier Estado pequeño al nacer de una secesión, un reparto o una revuelta. |
| República | 144 | Sale de dinastías extinguidas en la era 4 o posterior, de revoluciones liberales y de secesiones modernas. |
| Reino | 112 | Es lo normal en los Estados medianos. |
| Imperio | 48 | — |
| Jefatura | 37 | — |
| Federación | 19 | — |
| Teocracia | 16 | — |
| Constitucional | 16 | — |
| Mercante | 14 | — |
| Virreinato | 13 | — |
| Junta militar | 11 | — |
| Polis | 11 | — |
| Taifa, Liga, Protectorado, Tiranía, Dictadura (régimen) | entre 5 y 7 cada uno | — |
| Confederación | 4 | — |
| Tribu | 4 | — |
| Hegemonía | 2 | — |
| Orden militar | 2 | — |
| Califato | 1 | — |
| **Horda** | **0** | Solo nace al pasar de tribu a jefatura en un pueblo nómada. Los nómadas crecen y se saltan ese paso. |
| **República popular** | **0** | La revolución socialista solo derriba monarquías. En la era 7, cuando nace el socialismo, casi no quedan monarquías. |
| **República pirata** | **0** | Las condiciones son demasiado estrictas: una isla pequeña, de otra tierra, poco estable y en la era 3–5. |

**Al final de la partida hay:** 14 federaciones, 5 ligas, 4 repúblicas mercantes, 4 repúblicas, 2 monarquías constitucionales, 1 virreinato, 1 reino y 1 teocracia.

**El problema es un trinquete.** Pasar a un gobierno electivo es fácil, pero volver es casi imposible. En 5000 años todo acaba en república o federación. Además se cuelan anacronismos:
- **Ligas en la era moderna:** en la historia real eran medievales; aquí 5 de ellas son grandes potencias en el año 5000.
- **Un virreinato colonial en la era moderna.**
- **Una época mal nombrada:** se sigue llamando «La época de los Muchos Reinos» en un mundo sin reinos.

### 1.3 La crónica: esta es la causa principal de que «no se entiende»

- **Importancia:** 5953 hechos son «importantes» (nivel 3). Es el 30 % de los 19 770 hechos registrados.
- **Guerra:** 3906 de esos «importantes» son de guerra. Por ejemplo:
  - 820 tomas de una capital, en su mayoría de Estados minúsculos;
  - 490 declaraciones de guerra;
  - 470 finales de guerra «sin vencedor».
- **Consecuencia:** el filtro «Importante» no filtra nada. Los avisos, el panel «Mundo» y la crónica muestran lo mismo con el mismo peso, y el jugador pierde el hilo.
- **Causa:** la importancia depende del *tipo* de hecho, no de *a quién afecta*. La capital de un principado de 2 ciudades pesa lo mismo que la de una hegemonía.

### 1.4 Mapa y ciudades
- **Vista lejana en la era moderna:** el mapa es confeti. Cada casilla tiene su color, más los puntos de ciudad, las manzanas urbanas y la nieve.
- **Ciudades modernas:** todas usan el mismo sprite de rascacielos. El estilo de cada cultura solo llega hasta la era 4.
- **Tamaño:** una metrópolis de un millón de habitantes ocupa lo mismo que una aldea; solo cambia el dibujo.
- **Lo que funciona:** el terreno, los mares, los bosques talados, los trenes y los caminos.

### 1.5 Interfaz
- Todo tiene el mismo peso visual: tarjetas, cifras, listas y avisos. No hay un «primero mira esto».
- **Demasiados sitios para lo mismo:**
  - 5 pestañas, 7 capas, Atlas con 12 categorías y una ficha que se abre dentro de una pestaña;
  - las noticias salen en avisos, en «Mundo», en «Crónica» y en «Historia».
- **Estilo:** los degradados y adornos de la fase 7 visten, pero no ordenan. Tienes razón en que hace falta un estilo plano y técnico, con iconos y jerarquía.

---

## 2. Qué mejoraría

1. **Que haya un foco.** El juego necesita un protagonista: «tu pueblo». Todo debería contarse en relación con él, y el resto del mundo, como contexto.
2. **Que cada hecho valga según su peso en el mundo, no según su tipo.**
3. **Que la historia tenga ciclos y no un trinquete.** Monarquías que vuelven, imperios que se reconstruyen, lenguas que mueren.
4. **Que la ciudad sea la unidad visual del juego:** que crezca de verdad en el mapa y se reconozca su cultura en todas las épocas.

---

## 3. Plan de la fase 8 — «Foco y claridad»

Está ordenado por impacto. Las partes A y B son las que más se notan al jugar.

### A. Sistema de hechos con jerarquía (sim + crónica)
- [ ] **Peso de cada hecho** de 0 a 100. Depende de:
  - el tamaño de los Estados implicados respecto al mundo;
  - si es la primera vez que pasa;
  - si cambia el mapa (capital de una gran potencia, imperio, fin de una dinastía);
  - si toca a tu pueblo o a lo que sigues.
- [ ] **4 niveles:**
  - **Hito:** 1–3 por siglo; se muestran en grande.
  - **Importante:** se avisa.
  - **Normal:** solo en la crónica.
  - **Menor:** solo en las fichas.
  - **Meta:** unos 200 hitos en 5000 años, en lugar de 5953 «importantes».
- [ ] **Hilos:** una guerra es **una tarjeta**, que se actualiza con sus batallas, capitales y final, en lugar de 10 líneas sueltas. Igual las particiones, las sucesiones disputadas y los conquistadores.
- [ ] **Avisos:** solo hitos y lo de tu pueblo, como mucho uno a la vez.
- [ ] **Épocas:** nombres que dependen del estado real del mundo. Por ejemplo, «La era de las Federaciones», «El siglo de las Ligas» o «La Hegemonía de X».

### B. Interfaz nueva: plana, técnica y con jerarquía
- [ ] **Guía de estilo:**
  - colores planos, sin degradados ni sombras decorativas, líneas de 1 px y una rejilla de 8 px;
  - cifras en monoespaciado;
  - el color solo con significado: el del Estado, rojo para la guerra, dorado para lo destacado y gris para lo secundario.
- [ ] **Iconos:** un juego propio de iconos pixel de 12×12 en SVG (guerra, corona, fe, lengua, ciudad, comercio, muerte, nacimiento…) en lugar de emoji.
- [ ] **Tres niveles de pantalla:**
  1. **Barra superior:** año, velocidad, tu pueblo (escudo y nombre) y buscador. Nada más.
  2. **Mapa:** limpio, con una leyenda que solo aparece con capas distintas de la política.
  3. **Panel lateral con 3 pestañas:**
     - **Ahora:** tu pueblo, 3 hilos activos y el hito más reciente.
     - **Crónica:** hilos y niveles, con filtro.
     - **Atlas:** buscador único con categorías como filtro.
     - La **ficha** se abre como un cajón encima del panel y se cierra con Esc, sin cambiar de pestaña.
- [ ] **Fichas con jerarquía:** primero una cabecera con 3 cifras clave, luego la historia y al final los detalles plegados.
- [ ] **Flujo con teclado:**
  - espacio para pausa, 1–5 para la velocidad y F para ir a tu pueblo;
  - J y K para el hecho siguiente y el anterior, con el mapa centrado en el lugar;
  - / para buscar.
- [ ] **Capas:** menos botones. Se agrupan en Política, Pueblos (cultura, lengua y religión en un submenú), Casas y Comercio.

### C. Lenguas realistas — hecho (fase 9, `js/tongues.js`)
- [ ] **Asimilación:** una lengua minoritaria dentro de un Estado con otra lengua oficial pierde ciudades con el tiempo. Pasa más rápido en la era 6 o posterior (escuela e imprenta). Habrá hitos como «muere el último hablante de…».
- [ ] **Lengua oficial:** cada Estado tiene una, y sus ciudades tienden a ella.
- [ ] **De dialecto a lengua:** solo si el dialecto tiene **Estado propio** o un aislamiento largo.
- [ ] **Lenguas mezcladas** donde dos pueblos conviven mucho tiempo (criollo o mestizaje).
- [ ] **Meta:** subir a 60–80 en la Edad Media y bajar a 30–50 en la era moderna, con dialectos aparte.

### D. Gobiernos con ciclos — HECHO (fase 10, js/cycles.js)
- [ ] **Transiciones de ida y vuelta:**
  - de república a monarquía (Césares, restauraciones);
  - de federación a imperio, o de federación a secesiones;
  - de junta militar a república y vuelta.
- [ ] **Evolución según la era:**
  - las ligas pasan a federación o república desde la era 6;
  - los virreinatos se independizan desde la era 6;
  - las órdenes militares se secularizan.
- [ ] **Los tres que faltan:**
  - **Horda:** los nómadas la forman al crecer, en cualquier rango hasta la era 3.
  - **República popular:** también puede salir de una república en crisis.
  - **República pirata:** condiciones más amplias y un aviso propio.
- [ ] **Medidor de diversidad en las pruebas:** que ningún tipo supere el 40 % de los Estados vivos en ninguna era.

### E. Ciudades y mapa
- [ ] **Huella real:** la ciudad crece en casillas según su nivel. Una metrópolis ocupa de 3×3 a 5×5, con barrios, puerto y murallas que se ven.
- [ ] **Estilo de la cultura en todas las eras:** rascacielos orientales, nórdicos, solares…, y monumentos propios en las capitales.
- [ ] **Vista lejana limpia:** relleno político sólido, fronteras nítidas, 5–7 nombres y ciudades como puntos jerarquizados. Nada de manzanas ni recursos.
- [ ] **Mapa de noche** (opcional) en la era moderna: las luces de las ciudades muestran la población.

### F. Tu pueblo como protagonista
- [ ] Al empezar se elige un pueblo (o el juego propone uno), y la cámara, los avisos y «Ahora» giran en torno a él.
- [ ] **Al morir tu pueblo:** el juego propone seguir con su heredero cultural, como en el modo rol.
- [ ] **Libro de la partida** al llegar al año 5000 (o cuando quieras): un resumen ilustrado de hitos, mapas de cada época y árboles de dinastías y de lenguas.

### G. Pruebas con números objetivo
Un script de prueba que simula 5000 años y comprueba:
- hitos por siglo;
- lenguas por era;
- diversidad de gobiernos;
- reparto de las potencias.

Así cada cambio se mide en lugar de juzgarse a ojo.

---

## 4. Orden recomendado

1. **A + B:** jerarquía de hechos e interfaz nueva. Es lo que más se nota y lo que hace que «se entienda».
2. **C + D:** lenguas y gobiernos con ciclos. Son cambios de simulación medidos con G.
3. **E:** ciudades y mapa limpio.
4. **F:** el foco en tu pueblo y el libro final.
