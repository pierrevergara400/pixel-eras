# Historias emergentes de Pixel Eras

Selección de corridas del laboratorio. Cada ID pertenece a su semilla y escenario.

Ocho episodios de una sola trayectoria natural. La boda de Koeris une dos Estados. La guerra de Dyyphea enlaza asaltos y refugiados mediante seis ítems de la cola. La espada de Mojine vuelve a aparecer 275 años después de perderse. La unión de Phaimaa y Dyyphea cambia el destino de un museo y de un artefacto. Echeamar conserva versiones incompatibles hasta una revelación posterior. La selección carece de una trayectoria cultural confirmada después del reasentamiento y de una cadena dinástica que abarque más de dos Estados. [Datos estructurados](continental-10000.json).

## Semilla 42 · continente · año 10000

### Koeris reúne las coronas de Aichai y Toatul · #31408

- Año 4603 · #31390 · Boda real: la heredera Koeris, de la Monarquía de Aichai, se casa con Rey Vouhon, de la Monarquía de Toatul. Regla `royalMatchStep`. Entidades p/19245, p/19229, f/367, f/394.
- Año 4604 · #31408 · Unión de las coronas: Koeris reúne bajo su cetro Monarquía de Aichai y Monarquía de Toatul. Nace la Monarquía de Aichai-Toatul. Regla `uniteCrowns`. Entidades f/367, f/394, p/19245.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":23},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":57},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":61},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":72},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":115},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":125},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":145},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":159},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":162},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":166},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":219},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":224},"from":394,"to":367}`, `{"name":"soberanía","ref":{"k":"c","id":227},"from":394,"to":367}`.

Relaciones directas #31390 → #31408 (registrado).

- Laguna #31390 · Sin antecedente directo confirmado.

### Seis ciudades tomadas y un refugio común en Mae · #3255

La probabilidad aplicada a la declaración #3195 fue 1,29 %. El reasentamiento asciende a unas 509 personas del pueblo Atr. Cada traslado cita la toma de su ciudad de origen. La cadena confirmada va de diplomacia a conquista y de conquista a reasentamiento.

- Año 1039 · #3195 · Reino de Khe declara la guerra a Reino de Traidar: comienza la Guerra de Dyyphea (6 reinos implicados). Regla `startWar`. Entidades f/1, f/38, p/3702, p/3497, f/41, f/44, f/45, f/63, w/67.
  - Consecuencias observadas `{"name":"guerra iniciada","ref":{"k":"w","id":67}}`.
- Año 1042 · #3219 · Reino de Khe conquista Phiaga (Reino de Traidar). Regla `updateArmies.captura`. Entidades c/12, w/67.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":12},"from":38,"to":1}`.
- Año 1042 · #3220 · Horda de Khebze conquista Ysem (Reino de Traidar) bajo el mando de Thaathuuk. Regla `updateArmies.captura`. Entidades p/3859, c/66, w/67.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":66},"from":38,"to":45}`.
- Año 1043 · #3230 · Reino de Khe conquista Dyyphea, la capital de Ducado de Traidar. Regla `updateArmies.captura`. Entidades c/9, w/67.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":9},"from":38,"to":1}`.
- Año 1043 · #3231 · Ducado de Kiokhung conquista Ymsaipolis (Ducado de Traidar) bajo el mando de Iolim. Regla `updateArmies.captura`. Entidades p/4060, c/94, w/67.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":94},"from":38,"to":44}`.
- Año 1045 · #3245 · Horda de Khebze conquista Phia, la capital de Ducado de Traidar bajo el mando de Thaathuuk. Regla `updateArmies.captura`. Entidades p/3859, c/82, w/67.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":82},"from":38,"to":45}`.
- Año 1046 · #3254 · Reino de Khe conquista Ykh, la capital de Ducado de Traidar bajo el mando de Kaa. Regla `updateArmies.captura`. Entidades p/4065, c/89, w/67.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":89},"from":38,"to":1}`.
- Año 1046 · #3255 · 509 los Atr huyen de la guerra en Phiaga y buscan refugio en Mae. Regla `refugeeStep`. Entidades u/2, c/12, c/124, c/66, c/9, c/94, c/82, c/89.
  - Consecuencias observadas `{"name":"población reasentada","value":85.52614342672805,"from":12,"to":124,"cause":3219}`, `{"name":"población reasentada","value":33.01352877087487,"from":66,"to":124,"cause":3220}`, `{"name":"población reasentada","value":122.11636157405752,"from":9,"to":124,"cause":3230}`, `{"name":"población reasentada","value":92.91047563834532,"from":94,"to":124,"cause":3231}`, `{"name":"población reasentada","value":108.78322901927588,"from":82,"to":124,"cause":3245}`, `{"name":"población reasentada","value":66.34495909892595,"from":89,"to":124,"cause":3254}`.

Relaciones directas #3219 → #3255 (registrado), #3220 → #3255 (registrado), #3230 → #3255 (registrado), #3231 → #3255 (registrado), #3245 → #3255 (registrado), #3254 → #3255 (registrado), #3195 → #3219 (registrado), #3195 → #3220 (registrado), #3195 → #3230 (registrado), #3195 → #3231 (registrado), #3195 → #3245 (registrado), #3195 → #3254 (registrado).

- Laguna #3195 · Sin antecedente directo confirmado.

### La espada de Mojine reaparece tras 275 años · #14249

El hallazgo da una nueva mención al personaje registrado en la procedencia de la espada, p/7655. El evento de pérdida aporta el año y la ciudad que la pieza conserva.

- Año 2214 · #12552 · Veillombe, la espada de Mojine desaparece en el saqueo de Moohum. Nadie sabe dónde está. Regla `loseArtifact`. Entidades a/73, c/75.
  - Consecuencias observadas `{"name":"pérdida de custodia","ref":{"k":"a","id":73},"from":75,"previousCustodian":201,"value":"saqueo"}`.
- Año 2489 · #14249 · La arqueóloga Iole desentierra Veillombe, la espada de Mojine cerca de Moohum, perdido desde el año 2214. Regla `artifactStep.hallazgo`. Entidades p/12164, a/73, p/7655, c/75.
  - Consecuencias observadas `{"name":"custodia recuperada","ref":{"k":"a","id":73},"to":1,"custodian":1}`.

Relaciones directas #12552 → #14249 (registrado).

- Laguna #12552 · Sin antecedente directo confirmado.

### Dyyphea se convierte en un barrio de Phaimaa · #17907

- Año 3117 · #17907 · Phaimaa y Dyyphea crecen hasta tocarse: forman una sola gran ciudad, y Dyyphea pasa a ser uno de sus barrios. Regla `conurbStep`. Entidades c/9, c/2.
  - Consecuencias observadas `{"name":"población incorporada","from":9,"to":2,"value":8631.824617909822}`, `{"name":"institución urbana","value":"museum","status":"histórica","from":9,"to":2}`, `{"name":"patrimonio trasladado","ref":{"k":"a","id":92},"from":9,"to":2}`.

Relaciones directas sin registro.

- Laguna #17907 · Sin antecedente directo confirmado.

### Dieciséis años de guerra antes del Tratado de Nichae · #583

- Año 364 · #540 · Jefatura de Nichae declara la guerra a Tribu de Aichai: comienza la Guerra de Sucesión de Aichai. Regla `startWar`. Entidades f/0, f/5, p/937, p/1070, w/3.
  - Consecuencias observadas `{"name":"guerra iniciada","ref":{"k":"w","id":3}}`.
- Año 368 · #562 · Jefatura de Nichae conquista Ruagr (Tribu de Aichai) bajo el mando de Irea. Regla `updateArmies.captura`. Entidades p/937, c/34, w/3.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":34},"from":5,"to":0}`.
- Año 371 · #574 · Jefatura de Nichae conquista Aichai, la capital de Tribu de Aichai bajo el mando de Phi. Regla `updateArmies.captura`. Entidades p/1098, c/6, w/3.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":6},"from":5,"to":0}`.
- Año 374 · #577 · Jefatura de Nichae conquista Dunaa (Tribu de Aichai) bajo el mando de Irea. Regla `updateArmies.captura`. Entidades p/937, c/18, w/3.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":18},"from":5,"to":0}`.
- Año 379 · #581 · Jefatura de Nichae conquista Ekaigr (Tribu de Aichai) bajo el mando de Phi. Regla `updateArmies.captura`. Entidades p/1098, c/28, w/3.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":28},"from":5,"to":0}`.
- Año 380 · #583 · Termina la Guerra de Sucesión de Aichai tras 16 años y 4 ciudades tomadas. Jefatura de Nichae se anexiona a Tribu de Aichai. Se firma el Tratado de Nichae. Regla `endWar`. Entidades f/0, f/5, w/3, c/7, c/30.
  - Consecuencias observadas `{"name":"resultado","value":"A"}`, `{"name":"bajas acumuladas de la guerra","value":343}`, `{"name":"tratado","value":"Tratado de Nichae"}`, `{"name":"soberanía","ref":{"k":"c","id":7},"from":5,"to":0}`, `{"name":"soberanía","ref":{"k":"c","id":30},"from":5,"to":0}`, `{"name":"tregua y agravio","from":0,"to":5,"until":410,"value":25}`.

Relaciones directas #540 → #583 (registrado), #540 → #562 (registrado), #540 → #574 (registrado), #540 → #577 (registrado), #540 → #581 (registrado).

- Laguna #540 · Sin antecedente directo confirmado.

### La corona de Moohum vuelve al registro tras 1.045 años · #14269

- Año 1449 · #6762 · La Corona de Moohum desaparece en el saqueo de Jauv. Nadie sabe dónde está. Regla `loseArtifact`. Entidades a/39, c/5.
  - Consecuencias observadas `{"name":"pérdida de custodia","ref":{"k":"a","id":39},"from":5,"previousCustodian":22,"value":"saqueo"}`.
- Año 2494 · #14269 · El arqueólogo Vus desentierra la Corona de Moohum cerca de Jauv, perdido desde el año 1449. Regla `artifactStep.hallazgo`. Entidades p/12176, a/39, p/4852, c/5.
  - Consecuencias observadas `{"name":"custodia recuperada","ref":{"k":"a","id":39},"to":146,"custodian":3}`.

Relaciones directas #6762 → #14269 (registrado).

- Laguna #6762 · Sin antecedente directo confirmado.

### Mohul pasa del imperio al régimen constitucional · #28140

El estamento mercantil tenía un peso de 27,26 y un ánimo de −0,07. La presión aplicada fue 0,3375 y la probabilidad de alzamiento 3,375 %. Esos valores proceden de la regla burguesa ejecutada.

- Año 4223 · #28140 · El Sacro Imperio de Mohul se convierte en la Monarquía de Mohul. Regla `revolutionStep.burgues`. Entidades f/287, p/17838.
  - Consecuencias observadas `{"name":"régimen","from":"imperio","to":"constitucional"}`.

Relaciones directas sin registro.

- Laguna #28140 · Sin antecedente directo confirmado.

### Echeamar conserva relatos enfrentados tras el Tratado de Khe · #4955

- Año 1238 · #4880 · Sacra Hegemonía de Khe declara la guerra a Reino de Phii: comienza la Guerra de Echeamar (5 reinos implicados). Regla `startWar`. Entidades f/1, f/88, p/4981, p/5116, f/44, f/45, f/77, w/107.
  - Consecuencias observadas `{"name":"guerra iniciada","ref":{"k":"w","id":107}}`.
- Año 1241 · #4902 · Sacro Imperio de Khe conquista Koi (Reino de Phii). Regla `updateArmies.captura`. Entidades c/159, w/107.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":159},"from":88,"to":1}`.
- Año 1242 · #4910 · Sacro Imperio de Khe conquista Echeamar (Reino de Phii). Regla `updateArmies.captura`. Entidades c/182, w/107.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":182},"from":88,"to":1}`.
- Año 1244 · #4934 · Ducado de Kiokhung conquista Radreheim (Reino de Phii) bajo el mando de Iochemben. Regla `updateArmies.captura`. Entidades p/5520, c/158, w/107.
  - Consecuencias observadas `{"name":"soberanía","ref":{"k":"c","id":158},"from":88,"to":44}`.
- Año 1246 · #4955 · Termina la Guerra de Echeamar tras 8 años y 3 ciudades tomadas. Victoria de Sacro Imperio de Khe. Se firma el Tratado de Khe. Regla `endWar`. Entidades f/1, f/44, f/45, f/77, f/88, w/107.
  - Consecuencias observadas `{"name":"resultado","value":"A"}`, `{"name":"bajas acumuladas de la guerra","value":1673}`, `{"name":"tratado","value":"Tratado de Khe"}`, `{"name":"tregua y agravio","from":1,"to":88,"until":1276,"value":40}`, `{"name":"tregua y agravio","from":44,"to":88,"until":1276,"value":25}`, `{"name":"tregua y agravio","from":45,"to":88,"until":1276,"value":25}`, `{"name":"tregua y agravio","from":77,"to":88,"until":1276,"value":25}`.
  - Versiones registradas `{"id":22,"type":"negacion","public":[{"who":"oficial","by":1,"y":1246,"txt":"Echeamar se rindió sin resistencia y fue tratada con clemencia."},{"who":"pueblo","by":88,"y":1246,"txt":"Las familias de Echeamar no olvidan lo que vieron aquellos días."},{"who":"historiadores","by":1,"y":1494,"txt":"Los estudios de los historiadores de la Tetrarquía de Khe apuntan a esto: Echeamar fue saqueada durante tres días y buena parte de sus habitantes pasada a cuchillo."}],"revealed":1494,"internalAccount":"Echeamar fue saqueada durante tres días y buena parte de sus habitantes pasada a cuchillo."}`.

Relaciones directas #4880 → #4955 (registrado), #4880 → #4902 (registrado), #4880 → #4910 (registrado), #4880 → #4934 (registrado).

- Laguna #4880 · Sin antecedente directo confirmado.
