// Fase 19 · el Emperador de la Humanidad. Una vez en toda la historia, quizá (y casi nunca), aparece alguien que
// dice haber caminado entre los hombres desde el principio de los tiempos, sin envejecer, esperando su hora. Se
// proclama Emperador de la Humanidad y quiere a toda la humanidad bajo un solo trono. Cómo termina depende de qué
// clase de ser sea:
//   · la Gran Unificación (cruzada): conquista sin descanso con sus Hijos, generales casi inmortales… hasta que su
//     favorito le traiciona. Si vence, queda moribundo en su trono para siempre y su imperio le adora como a un dios.
//   · la Verdad Imperial (razon): une a la humanidad y prohíbe a los dioses. Al morir, lo divinizan.
//   · el Emperador Caído (tirano): llega como salvador y se convierte en el peor de los tiranos; el mundo entero se
//     alza contra él.
//   · el Vigilante Errante (errante): no quiere trono. Recorre los reinos, para guerras, enseña y corrige a los reyes,
//     y se marcha prometiendo volver cuando la humanidad esté a punto de perderse.
(function () {
  'use strict';
  const P = PX.Sim.prototype, R = PX.Renderer.prototype, U = PX.UI.prototype, T = 8, GOV = PX.GOV;
  const has = (a, k) => a && a.indexOf(k) >= 0;
  const alive = c => c && c.died == null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const g = (ch, m, f) => (ch && ch.female ? f : m);
  const fill = (t, ch, c) => t.replace(/\{n\}/g, ch.name).replace(/\{c\}/g, c ? c.name : 'la ciudad').replace(/@/g, ch.female ? 'a' : 'o');
  // parte un texto por el nombre del personaje para que su nombre sea un enlace
  const linked = (s, t, ch) => t.split(ch.name).flatMap((part, i, arr) => (i < arr.length - 1 ? [part, s.rp(ch)] : [part])).filter(x => x !== '');

  GOV.humanidad = { n: 'Imperio de la Humanidad', rank: 4, t: ['Emperador de la Humanidad', 'Emperatriz de la Humanidad'], fmt: () => 'Imperio de la Humanidad', art: 'el', keep: true, milB: 2.5, warB: 2.5, d: 'Un solo trono para toda la humanidad. Lo ocupa alguien que dice haber vivido desde el principio de los tiempos, y sus ejércitos lo creen.' };

  const ORIG = [
    'Dice que vio levantar las primeras murallas del mundo, y describe a los que las levantaron.',
    'Los archivos más viejos de tres reinos mencionan a un viajero con su mismo rostro, siglos antes.',
    'No tiene sombra a mediodía, y los perros se tumban a su paso.',
    'Habla todas las lenguas del mundo, también las que ya nadie habla.',
    'Lleva una cicatriz que, dice, le hizo una piedra cuando los hombres aún no sabían forjar el bronce.',
    'Llegó caminando desde el desierto, sin agua y sin prisa, y nadie le vio comer en cuarenta días.',
  ];

  const V = {
    cruzada: {
      n: 'La Gran Unificación', ico: '♔', epi: ['el Unificador', 'la Unificadora'],
      d: 'Une a la humanidad por la espada, con sus Hijos al frente de los ejércitos. Su favorito le traicionará.',
      mision: 'Unir a toda la humanidad bajo un solo trono',
      feats: ['{n} cabalga delante de sus legiones en {c}; los enemigos arrojan las armas al verl@.', '{n} pasa una noche entera hablando con el rey vencido, y al alba el rey le jura lealtad.',
        '{n} levanta en {c} un estandarte de oro: «Una sola humanidad». Se ve desde tres leguas.', 'En {c}, {n} sana con las manos a un soldado que ya tenían por muerto.',
        '{n} recibe a la vez a doce embajadas en {c}, y responde a cada una en su propia lengua.', '{n} encuentra a uno de sus Hijos, perdido desde niño en tierras lejanas, y lo reconoce al instante.'],
    },
    razon: {
      n: 'La Verdad Imperial', ico: '☼', epi: ['el de la Verdad', 'la de la Verdad'],
      d: 'Une a la humanidad y prohíbe a los dioses: solo la razón. Persigue templos y sacerdotes. Al morir, lo adorarán.',
      mision: 'Liberar a la humanidad de sus dioses',
      feats: ['{n} manda cerrar los templos de {c}: «Ningún dios os dio el pan que coméis».', 'En {c}, {n} explica el rayo, el eclipse y la fiebre; los sacerdotes callan.',
        '{n} funda en {c} una escuela donde se enseña a dudar de todo.', '{n} quema en la plaza de {c} los libros de profecías: «Tenéis futuro, no destino».',
        'Los sabios de {c} reciben de {n} máquinas que no entienden, pero que funcionan.', 'Un sacerdote escupe a {n} en {c}. {n} le perdona y le da trabajo de maestro.'],
    },
    tirano: {
      n: 'El Emperador Caído', ico: '♚', epi: ['el Salvador', 'la Salvadora'], epi2: ['el Caído', 'la Caída'],
      d: 'Llega como salvador de la humanidad y se convierte en su peor tirano. El mundo entero se alzará contra él.',
      mision: 'Salvar a la humanidad… de sí misma',
      feats: ['{n} reparte el grano de los palacios entre los hambrientos de {c}.', '{n} perdona a los rebeldes de {c}: «Sois hijos míos, como todos».',
        '{n} levanta en {c} hospitales para pobres y caminos para todos.', '{n} acaba con los bandidos de los caminos de {c} en un solo verano.',
        'En {c} le llaman padre de los pueblos. {n} no sonríe.', '{n} jura en {c} que nadie volverá a pasar hambre mientras viva.'],
      dark: ['{n} manda ahorcar a los consejeros de {c} que le llevaron la contraria.', 'Las tropas de {n} arrasan {c} por no pagar el nuevo tributo.',
        '{n} ordena borrar de las crónicas a los reyes que hubo antes que él.', 'En {c}, {n} hace levantar una estatua suya de cien codos con el trabajo de diez mil esclavos.',
        '{n} prohíbe pronunciar su nombre sin arrodillarse. En {c}, cuelgan al primero que no lo hace.', '{n} encierra a sus propios hijos en la torre de {c}: «Me quieren quitar lo que es mío».'],
    },
    errante: {
      n: 'El Vigilante Errante', ico: '✧', epi: ['el Vigilante', 'la Vigilante'],
      d: 'No quiere trono: recorre los reinos, detiene guerras, enseña y corrige a los reyes. Un día se irá prometiendo volver.',
      mision: 'Guiar a la humanidad sin gobernarla',
      feats: ['{n} cruza la frontera de {c} sin escolta; los soldados le abren paso sin saber por qué.', 'En {c}, {n} se sienta con los niños y les enseña las estrellas.',
        '{n} duerme en el establo de {c} y deja al marcharse un pozo nuevo.', 'Los viejos de {c} juran que {n} ya pasó por allí cuando ellos eran niños, con la misma cara.',
        '{n} detiene con una sola palabra una pelea de cuchillos en el mercado de {c}.', 'En {c}, {n} dicta a los escribas un tratado de medicina y se va antes de que lo terminen de copiar.'],
    },
  };
  PX.EMPEROR = V;
  // los Hijos del Emperador: generales casi inmortales de la Gran Unificación
  const SONS = [['el León Rojo', 'la Leona Roja'], ['la Lanza de Plata', 'la Lanza de Plata'], ['el Señor de las Tormentas', 'la Señora de las Tormentas'], ['el Guardián del Alba', 'la Guardiana del Alba'],
    ['el Halcón Blanco', 'la Halcona Blanca'], ['el Martillo Negro', 'la Maza Negra'], ['el de la Máscara de Jade', 'la de la Máscara de Jade'], ['el Jinete del Desierto', 'la Jinete del Desierto'],
    ['el Constructor de Murallas', 'la Constructora de Murallas'], ['el Navegante Pálido', 'la Navegante Pálida'], ['el Ojo de Bronce', 'la de Ojos de Bronce'], ['el Domador de Bestias', 'la Domadora de Bestias']];
  const PH = { llegada: 'Reuniendo seguidores', reina: 'Unificando la humanidad', traicion: 'Guerra de la Traición', trono: 'En su trono, entre la vida y la muerte', caida: 'Tiranía', vaga: 'Recorriendo el mundo' };

  const ruled = (s, ch) => (ch.rulerOf >= 0 && ch.reignEnd == null && s.factions[ch.rulerOf] && s.factions[ch.rulerOf].alive ? s.factions[ch.rulerOf] : null);
  const share = (s, f) => (f && s.aliveCities ? f.cities.length / s.aliveCities : 0);
  const warsOf = (s, f) => s.wars.filter(w => w.active && (has(w.att, f.id) || has(w.def, f.id)));
  P.empChar = function () { return this.emperor != null ? this.chars[this.emperor] : null; };

  // ───────── aparición
  P.pickEmpVariant = function () {
    const r = this.rng, nW = this.wars.filter(w => w.active).length;
    let nRel = 0; for (const x of this.religions) if (x.alive && !x.folk) nRel++;
    return r.weighted(Object.keys(V), k => ({ cruzada: 3 + nW * 0.3, razon: this.maxEra >= 3 ? 1.5 + nRel * 0.15 : 0.4, tirano: 2.2, errante: 1.6 + (nW > 4 ? 1 : 0) })[k]);
  };
  P.spawnEmperor = function (c, by, v) {
    if (this.emperor != null) return null;
    const r = this.rng, f = this.factions[c.faction], cul = this.cultures[c.culture];
    if (!f || !f.alive) return null;
    v = V[v] ? v : this.pickEmpVariant();
    const fem = r.chance(0.2);
    const ch = this.newChar({ f, female: fem, born: this.year - r.int(32, 40), culture: cul, city: c, traits: v === 'tirano' ? ['carismatico', 'ambicioso', 'genio'] : v === 'errante' ? ['sabio', 'compasivo', 'genio'] : v === 'razon' ? ['genio', 'cinico', 'carismatico'] : ['carismatico', 'estratega', 'valiente'], boost: 'lea' });
    for (const k of ['mar', 'dip', 'ste', 'lea']) ch[k] = 25;
    ch.role = g(ch, 'Emperador de la Humanidad', 'Emperatriz de la Humanidad');
    ch.epithet = V[v].epi[fem ? 1 : 0];
    ch.fame = (ch.fame || 0) + 15;
    const legend = r.pick(ORIG);
    ch.emperor = { v, y: this.year, by: by || 'azar', city: c.id, phase: v === 'errante' ? 'vaga' : 'llegada', rise: this.year + r.int(2, 5), feats: [], nextFeat: this.year + r.int(2, 5), sons: [], visits: [], peak: 0, legend };
    ch.deeds.push(`Apareció en ${c.name} en el año ${this.year}. ${legend}`);
    this.emperor = ch.id;
    // su propia casa: la Casa Imperial
    const h = this.newHouse(f, cul, ch); ch.house = h.id; h.members.push(ch.id); h.imperial = true;
    const e = this.log(3, 'politica', ['En ', this.rc(c), ' aparece ', this.rp(ch), ', que dice haber caminado entre los hombres desde el principio de los tiempos y se proclama ', g(ch, 'Emperador', 'Emperatriz'), ' de la Humanidad.'], legend);
    e.great = true; e.dios = true; e.emperor = true;
    this.rareExposure?.('emperor', by === 'azar' || !by ? 'natural' : 'directed');
    this.mythSupernatural?.('emperor', ch.id, c, e, [{ k: 'p', id: ch.id }], 'spawnEmperor', [], { variant: v, origin: by || 'azar' });
    if (v === 'errante') this.empVisit(ch, c, true);
    return ch;
  };

  // ───────── toma el poder (todas menos el Vigilante)
  P.empRise = function (ch) {
    const r = this.rng, y = this.year, E = ch.emperor;
    let c = this.cities[E.city]; if (!c || !c.alive) c = this.cities.find(k => k.alive);
    const f = this.factions[c.faction]; if (!f || !f.alive) return;
    const old = this.chars[f.ruler], was = [this.art(f), this.rf(f)];
    if (old && old !== ch && old.reignEnd == null) { old.reignEnd = y; old.deeds.push(`Entregó la corona a ${ch.name} (año ${y}).`); }
    ch.how = 'aclamacion'; ch.court = f.id;
    this.setRuler(f, ch, true);
    this.changeGov(f, 'humanidad', 'event', `${ch.name} no pidió la corona: los grandes del reino se la ofrecieron de rodillas.`);
    f.house = ch.house;
    const top = this.factions.reduce((m, o) => (o.alive ? Math.max(m, o.mil || 0) : m), 0);
    f.mil = Math.max(f.mil || 0, top * 1.1);
    E.phase = 'reina'; E.riseY = y; E.f = f.id;
    E.dl = y + (E.v === 'cruzada' ? r.int(45, 70) : E.v === 'razon' ? r.int(60, 95) : r.int(70, 100));
    if (E.v === 'tirano') E.turn = y + r.int(20, 35);
    const e = this.log(3, 'politica', [...was, ' se arrodilla ante ', this.rp(ch), ', que funda el Imperio de la Humanidad: «Un solo pueblo, un solo trono».'], E.v === 'razon' ? 'En el mismo discurso anunció que los dioses no existían. Nadie se atrevió a aplaudir ni a protestar.' : 'Los reyes vecinos recibieron la misma carta: someteos, y seréis hermanos.');
    e.great = true; e.dios = true; e.emperor = true;
    if (E.v === 'cruzada') this.empSons(ch, f);
  };
  P.empSons = function (ch, f) {
    const r = this.rng, E = ch.emperor, n = r.int(4, 8), eps = r.shuffle(SONS.slice());
    const alive0 = this.cities.filter(k => k.alive);
    for (let i = 0; i < n; i++) {
      const fem = r.chance(0.25), home = r.pick(alive0), cul = this.cultures[home.culture];
      const s = this.newChar({ f, house: this.houses[ch.house], female: fem, born: this.year - r.int(18, 26), culture: cul, city: home, court: f.id, father: ch.female ? null : ch, mother: ch.female ? ch : null, parentKind: 'mitico', traits: ['valiente', 'estratega'], boost: 'mar' });
      s.mar = Math.max(s.mar, 22); s.lea = Math.max(s.lea, 16);
      s.role = g(s, 'Hijo del Emperador', 'Hija del Emperador');
      s.epithet = eps[i % eps.length][fem ? 1 : 0];
      s.empSon = ch.id; s.fame = (s.fame || 0) + 4;
      s.deeds.push(`Criad${g(s, 'o', 'a')} lejos, en ${home.name}, volvió junto a su padre en el año ${this.year}.`);
      E.sons.push(s.id); (f.generals || (f.generals = [])).push(s.id);
    }
    E.fav = E.sons.slice().sort((a, b) => this.chars[b].mar + this.chars[b].lea - (this.chars[a].mar + this.chars[a].lea))[0];
    const list = []; E.sons.forEach((id, i) => { if (i) list.push(i === E.sons.length - 1 ? ' y ' : ', '); list.push(this.rp(this.chars[id])); });
    const e = this.log(3, 'politica', [this.rp(ch), ' reúne a sus Hijos, dispersos por el mundo desde niños: ', ...list, '. Cada uno manda una de sus legiones.'], `El favorito era ${this.chars[E.fav].name}. Todos lo sabían.`);
    e.great = true; e.emperor = true;
  };

  // guerras de unificación y sumisiones
  P.empExpand = function (ch, f, power) {
    const r = this.rng, E = ch.emperor;
    const cap = this.cities[f.capital];
    // los pequeños se someten sin luchar
    if (cap && r.chance(0.35 * power)) {
      const small = f.neighbors.map(i => this.factions[i]).filter(o => o && o.alive && o !== f && o.cities.length <= 3 && !warsOf(this, o).some(w => has(w.att, f.id) || has(w.def, f.id)));
      const o = r.pick(small);
      if (o) {
        const ru = this.chars[o.ruler];
        for (const id of o.cities.slice()) { const k = this.cities[id]; if (k && k.alive) this.transferCity(k, f, true); }
        this.territoryDirty = true;
        this.log(2, 'politica', [this.art(o), this.rf(o), ' se somete a ', this.rp(ch), ' sin presentar batalla', ru ? [': ', this.rp(ru), ' le entrega las llaves de sus ciudades.'] : '.'], r.pick(['«Mejor hermanos que cenizas», dijo el viejo rey.', 'Los heraldos del Emperador traían una sola pregunta. Respondieron que sí.', 'Nadie quiso ser el último en arrodillarse.']));
        return;
      }
    }
    // la guerra
    if (f.wars === 0 && r.chance(0.45 * power)) {
      const tg = f.neighbors.map(i => this.factions[i]).filter(o => o && o.alive && o !== f && o.overlord !== f.id).sort((a, b) => a.mil - b.mil)[0];
      if (!tg) return;
      E.wars = (E.wars || 0) + 1;
      const name = E.wars === 1 ? (E.v === 'razon' ? 'Primera Guerra de la Verdad' : 'Primera Guerra de Unificación') : null;
      this.startWar([f], [tg], 'conquista', { name: name || undefined, cause: { k: 'conquista', why: `${ch.name} quería a toda la humanidad bajo un solo trono, y ${tg.name} no se había arrodillado.` } });
      const w = this.wars[this.wars.length - 1]; if (w && w.active) w.exD = (w.exD || 0) + 0.3;
      this.log(2, 'guerra', [this.rp(ch), ' marcha contra ', this.art(tg), this.rf(tg), '.'], r.pick(['«No vengo a conquistaros. Vengo a devolveros a casa.»', '«Toda la humanidad es una sola familia. Algunos aún no lo saben.»', '«Rendíos, y mañana seréis ciudadanos. Resistid, y mañana también.»']));
    }
  };

  // ───────── el Vigilante Errante visita un reino
  P.empVisit = function (ch, c, first) {
    const r = this.rng, y = this.year, E = ch.emperor, f = this.factions[c.faction];
    E.city = c.id; ch.city = c.id; if (f) ch.court = f.id;
    const ru = f && this.chars[f.ruler];
    const v = { y, c: c.id, f: f ? f.id : -1, t: '' };
    const ws = f ? warsOf(this, f) : [];
    if (!first && ws.length) {
      for (const w of ws) this.endWar(w, 'white');
      v.t = `paró ${ws.length === 1 ? 'una guerra' : ws.length + ' guerras'}`;
      this.log(3, 'guerra', [this.rp(ch), ' llega a ', this.rc(c), ' y se planta entre los dos ejércitos. ', this.art(f), this.rf(f), ' firma la paz.'], 'Nadie supo explicar después qué les dijo. Los generales de los dos bandos lloraron.').great = true;
    } else if (!first && ru && (has(ru.traits, 'cruel') || has(ru.traits, 'loco') || has(ru.traits, 'codicioso')) && r.chance(0.7)) {
      ru.traits = ru.traits.filter(t => t !== 'cruel' && t !== 'loco' && t !== 'codicioso');
      if (!has(ru.traits, 'justo') && !has(ru.traits, 'compasivo')) ru.traits.push('justo');
      for (const id of f.cities) { const k = this.cities[id]; if (k) k.stability = Math.min(1, k.stability + 0.2); }
      v.t = `corrigió a ${ru.name}`;
      this.log(3, 'politica', [this.rp(ch), ' pasa una noche en el palacio de ', this.rp(ru), '. A la mañana siguiente, ', this.rp(ru), ' abre las cárceles y perdona las deudas.'], 'Sus cortesanos juraron que el soberano había envejecido diez años en una noche, y que por fin sonreía.').great = true;
    } else if (f) {
      f.tp = (f.tp || 0) * 1.3 + 20;
      for (const id of f.cities) { const k = this.cities[id]; if (k) k.stability = Math.min(1, k.stability + 0.1); }
      v.t = 'enseñó a sus sabios';
      if (!first) this.log(2, 'cultura', [this.rp(ch), ' pasa un tiempo en ', this.rc(c), ' enseñando a los sabios de ', this.art(f), this.rf(f), '.'], r.pick(['Les dejó más preguntas que respuestas, y las preguntas eran mejores.', 'Lo que les enseñó en un año les habría costado un siglo descubrirlo.', 'Al irse, dejó dicho: «No me adoréis. Aprended».']));
    }
    E.visits.push(v);
  };

  // ───────── el final de cada uno
  P.empEnd = function (ch, how) {
    const r = this.rng, y = this.year, E = ch.emperor; if (E.ended) return;
    E.ended = how; E.endY = y;
    const f = this.factions[E.f];
    const c = f && f.alive && this.cities[f.capital] ? this.cities[f.capital] : this.cities[E.city];
    if (E.v === 'errante') {
      E.text = `Se despidió en ${c ? c.name : 'el camino'} en el año ${y}, prometiendo volver cuando la humanidad esté a punto de perderse.`;
      const e = this.log(3, 'religion', linked(this, `${ch.name} reúne a los reyes que le escucharon y se despide: volverá, dice, cuando la humanidad esté a punto de perderse. Echa a andar hacia el horizonte y nadie le vuelve a ver.`, ch), '«No me esperéis de rodillas. Esperadme de pie, y trabajando.»');
      e.great = true; e.dios = true; e.emperor = true;
      if (c && c.alive) {
        const rel = this.newReligion({ culture: this.cultures[c.culture], founder: ch, city: c });
        rel.name = 'Los que Esperan al Vigilante'; rel.god = ch.id; rel.awaits = ch.id; rel.awaitY = y;
        c.religion = rel.id; for (const o of this.citiesNear(c, 8)) if (r.chance(0.4)) o.religion = rel.id;
        if (this.newArtifact) { this._artQuiet = true; const a = this.newArtifact('reliquia', `El Bastón de ${ch.name}`, this.factions[c.faction], ch, `El bastón con el que ${ch.name} recorrió el mundo.`, 'Dicen que el día que vuelva, el bastón florecerá.', c, rel); this._artQuiet = false; if (a) a.relicOf = ch.id; }
      }
      ch.deeds.push(E.text);
      this._empDeath = true; this.kill(ch, 'partida'); this._empDeath = false;
      return;
    }
    if (E.v === 'cruzada' && how === 'trono') {
      // vence, pero queda moribundo: su imperio lo adorará como a un dios en su trono
      E.phase = 'trono';
      E.text = `Venció a ${this.chars[E.traitor] ? this.chars[E.traitor].name : 'su Hijo traidor'}, pero quedó herido de muerte. Desde el año ${y} está sentado en su trono, entre la vida y la muerte, y su imperio lo adora como a un dios.`;
      const e = this.log(3, 'religion', linked(this, `${ch.name} vence a su Hijo traidor en combate singular, pero cae herido de muerte. Sus fieles lo sientan en el trono de ${c ? c.name : 'su capital'}: no vive, pero tampoco muere.`, ch), 'Desde ese día, los sacerdotes velan junto al trono día y noche. Nadie le ha vuelto a oír hablar.');
      e.great = true; e.dios = true; e.emperor = true;
      ch.epithet = g(ch, 'el que no muere', 'la que no muere');
      if (f && f.alive && c) {
        const rel = this.newReligion({ culture: this.cultures[c.culture], founder: ch, city: c });
        rel.name = 'El Culto del Trono'; rel.god = ch.id;
        for (const id of f.cities) { const k = this.cities[id]; if (k && r.chance(0.8)) k.religion = rel.id; }
        f.religion = rel.id;
        ch.reignEnd = y; ch.court = -1;
        this.changeGov(f, 'teocracia', 'event', `${ch.name} ya no podía gobernar. Los sacerdotes de su culto gobiernan en su nombre.`);
        this.electLeader(f);
        if (this.newArtifact) { this._artQuiet = true; const a = this.newArtifact('corona', `El Trono de ${ch.name}`, f, ch, `El trono en el que ${ch.name} espera, ni vivo ni muerto.`, 'Los peregrinos esperan días para verlo de lejos un instante.', c, rel); this._artQuiet = false; if (a) a.relicOf = ch.id; }
      }
      ch.deeds.push(E.text);
      return;
    }
    // muere (en batalla, a manos de un fanático, de su guardia…)
    const cause = how === 'asesinato' ? 'asesinato' : 'batalla';
    if (f && f.alive && f.gov === 'humanidad') this.changeGov(f, 'imperio', 'event', `Sin ${ch.name}, el Imperio de la Humanidad volvió a ser un imperio como los demás.`);
    if (E.v === 'razon') {
      E.text = `Murió ${how === 'asesinato' ? 'asesinado por un fanático' : 'en el campo de batalla'} en el año ${y}. El pueblo al que libró de los dioses lo convirtió en uno.`;
      const e = this.log(3, 'religion', linked(this, `${ch.name} muere ${how === 'asesinato' ? 'apuñalado por un fanático' : 'en la batalla'}. En pocos años, los que él libró de los dioses levantan templos en su honor.`, ch), 'Prohibió a los dioses toda su vida. El pueblo le respondió convirtiéndole en uno.');
      e.great = true; e.dios = true; e.emperor = true;
      if (c && c.alive) {
        const rel = this.newReligion({ culture: this.cultures[c.culture], founder: ch, city: c });
        rel.name = `La Fe de ${ch.name}`; rel.god = ch.id;
        const land = f && f.alive ? f.cities.map(id => this.cities[id]).filter(Boolean) : this.citiesNear(c, 10);
        for (const k of land) if (k.alive && r.chance(0.6)) k.religion = rel.id;
        if (f && f.alive) f.religion = rel.id;
      }
    } else if (E.v === 'tirano') {
      E.text = `${how === 'asesinato' ? 'Lo mató su propia guardia' : 'Cayó en la guerra que el mundo entero libró contra él'} en el año ${y}. Lo recuerdan como el que pudo salvar a la humanidad y quiso poseerla.`;
      const e = this.log(3, 'guerra', linked(this, how === 'asesinato' ? `La guardia de ${ch.name} le da muerte en su propio palacio. Las campanas de medio mundo tocan a fiesta.` : `${ch.name} cae en la batalla, rodeado por los ejércitos de toda la humanidad.`, ch), 'Lo llamaron el que pudo salvarnos. Nunca sabremos de qué.');
      e.great = true; e.dios = true; e.emperor = true;
    } else if (E.traitor != null && this.chars[E.traitor]) {
      const tr = this.chars[E.traitor];
      E.text = `Cayó en el año ${y} a manos de su Hijo ${tr.name}, en la Guerra de la Traición. La humanidad no volvió a estar tan cerca de ser una sola.`;
      const e = this.log(3, 'guerra', [this.rp(tr), ' mata a su padre, ', this.rp(ch), ', en las puertas de su propio palacio. La Guerra de la Traición ha terminado.'], 'Dicen que el Emperador pudo haberle vencido, y que en el último momento bajó la espada.');
      e.great = true; e.dios = true; e.emperor = true;
      tr.deeds.push(`Mató a su padre ${ch.name} y se quedó con su imperio (año ${y}).`);
    } else {
      E.text = `Murió en el año ${y} sin terminar su obra.`;
      const e = this.log(3, 'guerra', linked(this, `Muere ${ch.name}. El Imperio de la Humanidad se queda sin su ${g(ch, 'Emperador', 'Emperatriz')}.`, ch), 'Sus Hijos no lloraron: empezaron a contar sus legiones.');
      e.great = true; e.dios = true; e.emperor = true;
    }
    ch.deeds.push(E.text);
    this._empDeath = true; this.kill(ch, cause); this._empDeath = false;
    // el reparto entre sus generales, al año siguiente (puede que estemos a mitad de una batalla)
    if (f && f.alive) E.split = f.id;
  };

  // ───────── la traición del Hijo favorito (Gran Unificación)
  P.empSettleCrusade = function (ch, f) {
    const E = ch.emperor;
    if (E.ended) return;
    const consolidated = f.cities.length >= 4 && share(this, f) >= 0.35 && !warsOf(this, f).length;
    E.phase = E.ended = consolidated ? 'consolidado' : 'abandonado';
    E.endY = this.year;
    E.text = consolidated ? 'Consolidó su Estado y dejó de exigir un solo trono para toda la humanidad.'
      : 'Abandonó el mandato de unificación. Conservó la corona de las tierras que aún lo reconocían.';
    if (f.gov === 'humanidad') this.changeGov(f, f.cities.length >= 8 ? 'imperio' : f.cities.length >= 4 ? 'reino' : 'principado', 'event', E.text);
    ch.deeds.push(`${E.text} (año ${this.year})`);
    const event = this.log(3, 'politica', [this.rp(ch), ' cierra su proyecto de unificación en ', this.rf(f), '.'], E.text);
    event.great = true; event.dios = true; event.emperor = true;
  };

  P.empBetrayal = function (ch, f) {
    const r = this.rng, E = ch.emperor;
    if (E.ended || E.phase !== 'reina') return false;
    E.attemptY = this.year;
    E.attempts = (E.attempts || 0) + 1;
    E.betrayed = false;
    const sons = E.sons.map(id => this.chars[id]).filter(alive);
    let tr = this.chars[E.rebelLeader], nf = this.factions[E.rebel];
    if (E.rebel != null && (!alive(tr) || !nf?.alive || nf.ruler !== tr.id)) {
      E.attemptResult = 'rebelion_disuelta';
      return false;
    }
    if (!nf) {
      const candidates = sons.filter(s => s !== ch && s.court === f.id && s.rulerOf < 0);
      tr = candidates.find(s => s.id === E.fav) || candidates.sort((a, b) => b.mar - a.mar)[0];
      const cap = this.cities[f.capital], cs = f.cities.map(id => this.cities[id]).filter(k => k?.alive && k.faction === f.id && k !== cap);
      if (!tr || !cap?.alive || cap.faction !== f.id || cs.length < 3) {
        E.attemptResult = tr ? 'territorio_insuficiente' : 'sin_traidor';
        return false;
      }
      const far = cs.reduce((a, b) => Math.hypot(b.x - cap.x, b.y - cap.y) > Math.hypot(a.x - cap.x, a.y - cap.y) ? b : a);
      const lean = k => Math.hypot(k.x - cap.x, k.y - cap.y) - Math.hypot(k.x - far.x, k.y - far.y);
      const group = cs.slice().sort((a, b) => lean(b) - lean(a)).slice(0, Math.max(2, Math.floor((cs.length + 1) * 0.45)));
      nf = this.spawnState(f, group, 'imperio', { leader: tr, how: 'usurpacion', origin: 'traicion', baseName: far.name, seat: far, traits: ['ambicioso'] });
      if (!nf) { E.attemptResult = 'secesion_rechazada'; return false; }
      E.rebel = nf.id; E.rebelLeader = tr.id;
      nf.mil = f.mil * 0.9;
      f.generals = (f.generals || []).filter(id => id !== tr.id);
    }
    const w = this.startWar([nf], [f], 'civil', { name: 'La Guerra de la Traición', cause: { k: 'civil', why: `${tr.name} reclamaba para sí el trono de la humanidad.` } });
    if (!w?.active || this.wars[w.id] !== w || !w.att.includes(nf.id) || !w.def.includes(f.id)) {
      E.attemptResult = 'guerra_rechazada';
      return false;
    }
    E.betrayed = true; E.traitor = tr.id; E.attemptResult = 'guerra_activa';
    // la mitad de sus hermanos se va con él
    const turn = sons.filter(s => s !== tr && r.chance(0.5));
    for (const s of turn) { s.court = nf.id; f.generals = (f.generals || []).filter(id => id !== s.id); (nf.generals || (nf.generals = [])).push(s.id); s.deeds.push(`Siguió a ${tr.name} en su traición (año ${this.year}).`); }
    E.turned = turn.map(s => s.id);
    tr.deeds.push(`Traicionó a su padre ${ch.name} y se alzó con la mitad del Imperio de la Humanidad (año ${this.year}).`);
    tr.epithet = g(tr, 'el Traidor', 'la Traidora');
    E.war = w.id; E.warEnd = this.year + r.int(5, 12);
    E.phase = 'traicion';
    const extra = turn.length ? [' Con él se van ', ...turn.flatMap((s, i) => (i ? [i === turn.length - 1 ? ' y ' : ', ', this.rp(s)] : [this.rp(s)])), '.'] : '';
    const e = this.log(3, 'guerra', [this.rp(tr), ', el Hijo favorito de ', this.rp(ch), ', se rebela contra su padre y se proclama señor de ', this.art(nf), this.rf(nf), '.', extra], 'La humanidad, a punto de ser una sola, se partió en dos por la mitad del corazón.');
    e.great = true; e.dios = true; e.emperor = true;
    return true;
  };
  P.empBetrayalEnd = function (ch, f) {
    const r = this.rng, E = ch.emperor, w = this.wars[E.war], tr = this.chars[E.traitor];
    if (E.ended) return;
    const tf = tr && tr.rulerOf >= 0 ? this.factions[tr.rulerOf] : null;
    const win = !f?.alive ? 'A' : !tf?.alive ? 'D' : w?.winner;
    E.crisisResolved = this.year;
    if (w?.active) this.endWar(w, 'white');
    if (win !== 'D' && win !== 'A') { this.empSettleCrusade(ch, f); return; }
    if (win === 'D') {
      // el Emperador vence: el traidor muere a sus manos y sus tierras vuelven al imperio
      if (tr && alive(tr)) { tr.deeds.push(`Murió a manos de su padre (año ${this.year}).`); this.kill(tr, 'batalla'); }
      if (tf && tf.alive) for (const id of tf.cities.slice()) { const k = this.cities[id]; if (k && k.alive) this.transferCity(k, f, true); }
      for (const id of E.turned || []) { const s = this.chars[id]; if (alive(s) && r.chance(0.5)) { s.deeds.push(`Fue ejecutad${g(s, 'o', 'a')} por traición (año ${this.year}).`); this.kill(s, 'ejecutado'); } }
      this.territoryDirty = true;
      this.empEnd(ch, 'trono');
    } else {
      // gana el traidor: se queda con todo
      if (f && f.alive && tf && tf.alive) for (const id of f.cities.slice()) { const k = this.cities[id]; if (k && k.alive) this.transferCity(k, tf, true); }
      this.territoryDirty = true;
      E.f = tf ? tf.id : E.f;
      this.empEnd(ch, 'batalla');
    }
  };

  // ───────── cada año
  const worldGate = Math.floor(0.005 * 2 ** 32) / 2 ** 32;
  const eligibleWorld = seed => PX.hash2(seed, 0x72656e, 0x65b) < worldGate;
  PX.emperorEligibleWorld = eligibleWorld;
  P.emperorStep = function () {
    const r = this.rng, y = this.year;
    // aparición natural: rarísima y una sola vez. Se decide con un hash fijo para no tocar el azar del resto de la historia.
    if (this.emperor == null) {
      if (this.renaissance) {
        if (!eligibleWorld(this.w.seed)) return;
        const due = 301 + Math.floor(PX.hash2(this.w.seed, 0x2a7, 0x335) * 1500);
        if (y < due || this.maxEra < 2) return;
        this.rareExposure?.('emperor', 'context');
        const seats = this.cities.filter(c => c.alive && c.level >= 1);
        if (seats.length) {
          const seat = Math.floor(PX.hash2(this.w.seed, y, 0x26a) * seats.length);
          this.spawnEmperor(seats[seat], 'azar');
        }
        return;
      }
      if (this.maxEra >= 2 && y > 300) this.rareExposure?.('emperor', 'gate');
      if (this.maxEra >= 2 && y > 300 && PX.hash2(y & 0xffff, (this.nextEid || 0) & 0xffff, 0x1e3) < 1 / 10000) {
        this.rareExposure?.('emperor', 'hashHit');
        const cs = this.cities.filter(c => c.alive && c.level >= 1);
        if (cs.length) { const c = cs[Math.floor(PX.hash2(y & 0xffff, cs.length, 0x2a7) * cs.length) % cs.length]; this.spawnEmperor(c, 'azar'); }
      }
      return;
    }
    const ch = this.empChar(); if (!ch || !ch.emperor) return;
    const E = ch.emperor;
    if (E.split != null) { const f = this.factions[E.split]; E.split = null; if (f && f.alive && f.cities.length >= 8) this.diadochi(f, ch); }
    if (!alive(ch)) return;
    if (E.phase === 'trono') { // su culto se extiende despacio
      const f = this.factions[E.f]; if (f && f.alive && r.chance(0.2)) { const rel = f.religion; for (const id of f.cities) { const k = this.cities[id]; if (k && r.chance(0.1)) k.religion = rel; } }
      return;
    }
    if (E.ended) return;
    // su ciudad
    let f = ruled(this, ch);
    let c = this.cities[f ? f.capital : E.city];
    if (!c || !c.alive) { const any = this.cities.filter(k => k.alive); if (!any.length) return; c = any[0]; E.city = c.id; }
    // hazañas
    if (y >= (E.nextFeat || 0)) {
      E.nextFeat = y + r.int(6, 13);
      const pool = (E.v === 'tirano' && E.phase === 'caida' ? V.tirano.dark : V[E.v].feats).filter(x => !E.feats.some(q => q.t === fill(x, ch, c)));
      const t = fill(r.pick(pool.length ? pool : V[E.v].feats), ch, c);
      E.feats.push({ y, t }); ch.fame = (ch.fame || 0) + 1;
      const e = this.log(2, E.phase === 'caida' ? 'guerra' : 'politica', [V[E.v].ico + ' ', ...linked(this, t, ch)]); e.emperor = true;
    }
    if (E.v === 'errante') {
      if (y >= (E.next || 0)) {
        E.next = y + r.int(7, 14);
        if (!E.dl) E.dl = E.y + r.int(90, 150);
        if (y >= E.dl) { this.empEnd(ch, 'partida'); return; }
        // va a donde más falta hace: reinos en guerra o grandes y atrasados
        const cand = this.factions.filter(o => o.alive && o.cities.length && this.cities[o.capital] && o.id !== (this.factions[(this.cities[E.city] || {}).faction] || {}).id);
        const o = r.weighted(cand, o => 1 + warsOf(this, o).length * 4 + o.cities.length * 0.3);
        if (o) this.empVisit(ch, this.cities[o.capital], false);
      }
      return;
    }
    if (E.phase === 'llegada') { if (y >= E.rise) this.empRise(ch); return; }
    if (!f) { // perdió su trono: si es en la Guerra de la Traición, la resuelve el final; si no, cae
      if (E.phase === 'traicion') this.empBetrayalEnd(ch, f); else this.empEnd(ch, 'batalla');
      return;
    }
    if (f.gov !== 'humanidad' && E.phase !== 'caida') this.changeGov(f, 'humanidad', 'event', `${ch.name} no consiente otro nombre para su imperio.`);
    E.peak = Math.max(E.peak || 0, f.cities.length);
    const sh = share(this, f);
    if (E.v === 'cruzada') {
      if (E.phase === 'traicion') { if (y >= E.warEnd || !this.wars[E.war] || !this.wars[E.war].active) this.empBetrayalEnd(ch, f); return; }
      const deadline = (E.dl ?? E.riseY + 70) + 10;
      if (y >= deadline) { this.empSettleCrusade(ch, f); return; }
      if (y - (E.attemptY ?? -Infinity) >= 5 && (sh >= 0.35 || y >= E.dl - r.int(0, 10)) && y - E.riseY >= 15) {
        if (this.empBetrayal(ch, f) || E.rebel != null) return;
      }
      this.empExpand(ch, f, 1.3);
      return;
    }
    if (E.v === 'razon') {
      if (y >= E.dl || (sh >= 0.45 && r.chance(0.1))) { this.empEnd(ch, 'asesinato'); return; }
      // ningún dios en su imperio
      if (r.chance(0.35)) {
        const fe = f.cities.map(id => this.cities[id]).filter(k => k && k.alive && this.religions[k.religion] && !this.religions[k.religion].folk);
        const k = r.pick(fe);
        if (k) {
          k.stability = Math.max(0, k.stability - 0.2);
          if (k.stability < 0.15 && k.id !== f.capital && r.chance(0.3)) {
            const nf = this.spawnState(f, [k], 'teocracia', { religion: k.religion, origin: 'rebelion', baseName: k.name, seat: k });
            this.startWar([f], [nf], 'santa', { cause: { k: 'santa', why: `Los fieles de ${k.name} prefirieron morir con sus dioses que vivir sin ellos.` } });
            this.log(3, 'religion', ['Los fieles de ', this.rc(k), ' se alzan contra ', this.rp(ch), ' para salvar sus templos.'], '«Puede quitarnos el pan. No nos quitará el cielo.»').great = true;
          } else if (r.chance(0.25)) this.log(2, 'religion', ['Por orden de ', this.rp(ch), ', se cierran los templos de ', this.rc(k), ' y sus sacerdotes se convierten en maestros.'], r.pick(['Algunos siguieron rezando a escondidas, en los sótanos.', 'Los templos se convirtieron en escuelas y bibliotecas.', 'Las campanas se fundieron para hacer arados.']));
        }
      }
      f.tp = (f.tp || 0) * 1.015;
      this.empExpand(ch, f, 0.9);
      return;
    }
    if (E.v === 'tirano') {
      if (E.phase === 'reina') {
        if (y >= E.turn) {
          E.phase = 'caida'; ch.epithet = V.tirano.epi2[ch.female ? 1 : 0];
          for (const t of ['compasivo', 'humilde', 'justo']) ch.traits = ch.traits.filter(x => x !== t);
          for (const t of ['cruel', 'paranoico']) if (!has(ch.traits, t)) ch.traits.push(t);
          E.coal = y + r.int(6, 14); E.fallDl = y + r.int(25, 45);
          const e = this.log(3, 'politica', linked(this, `Algo se rompe en ${ch.name}. El salvador de la humanidad ya no quiere salvarla: quiere poseerla.`, ch), 'Sus antiguos consejeros fueron los primeros en notarlo. También fueron los primeros en morir.');
          e.great = true; e.dios = true; e.emperor = true;
          return;
        }
        this.empExpand(ch, f, 1.1);
        return;
      }
      // la tiranía
      if (r.chance(0.3)) {
        const court = this.living.map(id => this.chars[id]).filter(o => alive(o) && o.court === f.id && o !== ch && o.rulerOf < 0);
        const vic = r.pick(court); if (vic) { vic.deeds.push(`Ejecutad${g(vic, 'o', 'a')} por orden de ${ch.name} (año ${y}).`); this.kill(vic, 'ejecutado'); }
      }
      for (const id of f.cities) { const k = this.cities[id]; if (k && r.chance(0.3)) k.stability = Math.max(0, k.stability - 0.08); }
      if (r.chance(0.15)) { const k = this.cities[r.pick(f.cities)]; if (k && k.alive && k.id !== f.capital) { k.pop *= 0.6; this.log(2, 'guerra', ['Las tropas de ', this.rp(ch), ' arrasan ', this.rc(k), ' por negarse a pagar.'], 'Dejaron en pie el templo. Para que rezaran.'); } }
      if (y >= E.coal && !E.coalWar) {
        const foes = this.factions.filter(o => o.alive && o !== f && o.cities.length).sort((a, b) => b.cities.length - a.cities.length).slice(0, 6);
        if (foes.length) {
          this.startWar(foes, [f], 'conquista', { name: 'La Guerra de Todos contra Uno', target: f, cause: { k: 'conquista', why: `El mundo entero se unió para derribar a ${ch.name}.` } });
          const w = this.wars[this.wars.length - 1]; if (w && w.active) { w.exD = (w.exD || 0) + 0.5; E.coalWar = w.id; }
          f.mil *= 0.7;
          const e = this.log(3, 'guerra', ['Por primera vez en la historia, los reinos de la humanidad se unen contra un solo enemigo: ', ...foes.flatMap((o, i) => (i ? [i === foes.length - 1 ? ' y ' : ', ', this.art(o), this.rf(o)] : [this.art(o), this.rf(o)])), ' declaran la guerra a ', this.rp(ch), '.'], 'Viejos enemigos firmaron la alianza en la misma mesa. Ninguno se atrevió a mirar al otro.');
          e.great = true; e.dios = true; e.emperor = true;
        } else E.coalWar = -1;
      }
      if (y >= E.fallDl || (E.coalWar >= 0 && this.wars[E.coalWar] && !this.wars[E.coalWar].active) || (E.peak >= 6 && f.cities.length < E.peak * 0.45)) { this.empEnd(ch, r.chance(0.5) ? 'asesinato' : 'batalla'); return; }
      if (E.coalWar >= 0 && r.chance(0.05)) { this.empEnd(ch, 'batalla'); return; }
    }
  };

  // ───────── inmortal a la vejez y a la peste; en su trono, a todo
  const _kill = P.kill;
  P.kill = function (ch, cause) {
    if (ch && ch.died == null && !this._empDeath) {
      if (ch.emperor) {
        const E = ch.emperor;
        if (E.phase === 'trono') return;
        if (cause === 'natural' || cause === 'plaga' || cause === 'duelo') return;
        if ((cause === 'asesinato' || cause === 'ejecutado') && this.rng.chance(0.85)) { this.log(2, 'politica', ['Intentan asesinar a ', this.rp(ch), '. Los asesinos aparecen al día siguiente en la plaza, de rodillas, pidiendo perdón.']); return; }
        // cualquier otra muerte pasa por su final, para que su historia se cierre bien
        if (!E.ended) { this.empEnd(ch, cause === 'asesinato' || cause === 'ejecutado' ? 'asesinato' : 'batalla'); return; }
      }
      if (ch.empSon != null && (cause === 'natural' || cause === 'plaga')) { const em = this.chars[ch.empSon]; if (em && (alive(em) && !em.emperor?.ended || em.emperor?.phase === 'trono') && this.age(ch) < 160) return; }
    }
    return _kill.call(this, ch, cause);
  };
  const _saga = P.sagaStep;
  P.sagaStep = function () { _saga.call(this); this.emperorStep(); };

  // ═════════ interfaz: la ficha
  const _pChar = U.pChar;
  U.pChar = function (ch) {
    const h = _pChar.apply(this, arguments);
    if (!ch) return h;
    const s = this.sim;
    let b = '';
    if (ch.emperor) {
      const E = ch.emperor, A = V[E.v];
      b += `<h3>${A.ico} ${esc(g(ch, 'EMPERADOR', 'EMPERATRIZ'))} DE LA HUMANIDAD</h3><div class="emp-box"><b>${esc(A.n)}</b><div class="muted small">${esc(A.d)}</div></div>`;
      b += `<div class="why">${esc(E.legend)}</div>`;
      if (E.text) b += `<div class="why"><b>Desenlace.</b> ${esc(E.text)}</div>`;
      b += `<div class="row"><span class="muted grow">Misión</span><b>${esc(A.mision)}</b></div>`;
      const phaseLabel = E.phase === 'consolidado' ? 'Proyecto consolidado' : E.phase === 'abandonado' ? 'Mandato abandonado' : PH[E.phase];
      b += `<div class="row"><span class="muted grow">Estado</span><b>${esc(phaseLabel || '—')}</b></div>`;
      const f = s.factions[E.f];
      if (f && E.v !== 'errante' && !E.ended) {
        const sh = share(s, f.alive ? f : null);
        b += `<div class="row"><span class="muted grow">Humanidad bajo su trono</span><b>${Math.round(sh * 100)}%</b></div><div class="emp-bar"><i style="width:${Math.min(100, Math.round(sh * 100))}%"></i></div>`;
      }
      if (E.sons && E.sons.length) b += '<div class="muted small" style="margin-top:6px">SUS HIJOS</div>' + E.sons.map(id => { const k = s.chars[id]; return k ? `<div class="row"><span class="grow">${this.lp(k)}${k.epithet ? ` <span class="muted">${esc(k.epithet)}</span>` : ''}</span>${id === E.traitor ? '<b style="color:#e0634a">traidor</b>' : (E.turned || []).includes(id) ? '<span class="muted">le siguió</span>' : id === E.fav ? '<span class="muted">favorito</span>' : ''}</div>` : ''; }).join('');
      if (E.visits && E.visits.length) b += '<div class="muted small" style="margin-top:6px">SU CAMINO</div>' + E.visits.slice(-10).map(v => `<div class="small">· <span class="muted">${v.y}</span> ${this.lc(s.cities[v.c])}${v.t ? ' — ' + esc(v.t) : ''}</div>`).join('');
      if (E.feats && E.feats.length) b += '<div class="muted small" style="margin-top:6px">HAZAÑAS</div>' + E.feats.map(q => `<div class="small" style="margin:2px 0">· <span class="muted">${q.y}</span> ${esc(q.t)}</div>`).join('');
    } else if (ch.empSon != null && s.chars[ch.empSon]) {
      b += `<div class="why">${g(ch, 'Hijo', 'Hija')} de ${this.lp(s.chars[ch.empSon])}, ${g(s.chars[ch.empSon], 'Emperador', 'Emperatriz')} de la Humanidad${ch.epithet ? `, llamad${g(ch, 'o', 'a')} <b>${esc(ch.epithet)}</b>` : ''}.</div>`;
    }
    if (!b) return h;
    const j = h.indexOf('<h3'); return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b;
  };

  // ═════════ el mapa: una corona de luz sobre su capital
  const _dll = R.drawLifeLabels;
  R.drawLifeLabels = function (ctx, toS, zc) {
    if (_dll) _dll.call(this, ctx, toS, zc);
    const s = this.sim; if (!s || s.emperor == null) return;
    const ch = s.chars[s.emperor]; if (!ch || !ch.emperor || (!alive(ch))) return;
    const E = ch.emperor, f = ruled(s, ch) || (E.phase === 'trono' ? s.factions[E.f] : null);
    const c = s.cities[f && f.alive ? f.capital : E.city]; if (!c || !c.alive) return;
    const [sx, sy] = toS(c.x * T + T / 2, c.y * T + T / 2);
    if (sx < -100 || sy < -100 || sx > ctx.canvas.width + 100 || sy > ctx.canvas.height + 100) return;
    const tNow = performance.now() / 1000, sc = Math.max(0.9, Math.min(1.6, zc * 0.7));
    const dark = E.phase === 'caida', col = dark ? [200, 40, 40] : E.phase === 'trono' ? [235, 225, 200] : [255, 210, 80];
    ctx.save();
    const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, 60 * sc);
    gr.addColorStop(0, `rgba(${col},0.6)`); gr.addColorStop(0.5, `rgba(${col},0.2)`); gr.addColorStop(1, `rgba(${col},0)`);
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(tNow * 1.5); ctx.fillStyle = gr; ctx.fillRect(sx - 60 * sc, sy - 60 * sc, 120 * sc, 120 * sc);
    // una corona de puntas alrededor
    ctx.globalAlpha = 0.9; ctx.fillStyle = dark ? '#ff6a5a' : '#fff0b0';
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2 - tNow * 0.15, r0 = 16 * sc, r1 = (i % 2 ? 26 : 34) * sc;
      for (let q = r0; q < r1; q += 3) ctx.fillRect(Math.round(sx + Math.cos(a) * q) - 1, Math.round(sy + Math.sin(a) * q) - 1, 3, 3);
    }
    ctx.globalAlpha = 1;
    if (zc >= 0.4) {
      const t = `${V[E.v].ico} ${ch.name.toUpperCase()}, ${g(ch, 'EMPERADOR', 'EMPERATRIZ')} DE LA HUMANIDAD`;
      ctx.font = '16px "VT323", monospace'; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,6,0.9)';
      const at = this.placeMapLabel(ctx, t, sx, sy - 46 * sc, sy + 39 * sc);
      if (at) {
        ctx.strokeText(t, ...at); ctx.fillStyle = dark ? '#ff8a7a' : '#ffe9a0'; ctx.fillText(t, ...at);
      }
    }
    ctx.restore();
  };
  const css = document.createElement('style');
  css.textContent = '.emp-box{border:1px solid #8a6a20;background:linear-gradient(90deg,#3a2a0a66,#0000);padding:4px 8px;margin:4px 0}.emp-box b{color:#ffe08a}.emp-bar{height:6px;background:#0006;border:1px solid #8a6a20;margin:2px 0 6px}.emp-bar i{display:block;height:100%;background:linear-gradient(90deg,#b8860b,#fff0b0)}.toast.emp{border-color:#f1c94b !important;box-shadow:0 0 14px #f1c94b88}';
  document.head.appendChild(css);

  // ═════════ la mano del destino
  const F = PX.FATE; if (!F) return;
  F.c.push(...Object.keys(V).map(k => ({
    k: 'emperador_' + k, n: 'El Emperador de la Humanidad: ' + V[k].n.replace(/^(La|El) /, m => m.toLowerCase()), c: 10, d: V[k].d,
    ok: (s, c) => s.emperor == null && c.level >= 1 && s.factions[c.faction] && s.factions[c.faction].era >= 1,
    do(s, c) { s.spawnEmperor(c, 'destino', k); return null; },
  })));
})();
