// PIXEL ERAS · fase 11: grandes figuras que no gobiernan pero transforman el mundo
// (sabios, artistas, exploradores, mercaderes, santos, reformadores), con obras, escuelas,
// santuarios y expediciones; y huellas visibles de la fe (misioneros) para el mapa.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, Lang = PX.Lang;
  const has = (a, k) => a.indexOf(k) >= 0;
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  const fem = (ch, m, f) => (ch.female ? f : m);

  // ───────── tipos de figura
  const ROLE = {
    sabio: e => e <= 3 ? ['Sabio', 'Sabia'] : e <= 5 ? ['Filósofo', 'Filósofa'] : e === 6 ? ['Humanista', 'Humanista'] : ['Científico', 'Científica'],
    artista: (e, r) => e <= 2 ? ['Cantor de gestas', 'Cantora de gestas'] : e <= 4 ? r.pick([['Escultor', 'Escultora'], ['Poeta', 'Poetisa'], ['Dramaturgo', 'Dramaturga']]) : e === 5 ? r.pick([['Trovador', 'Trovadora'], ['Maestro de catedrales', 'Maestra de catedrales'], ['Poeta', 'Poetisa']]) : e === 6 ? r.pick([['Pintor', 'Pintora'], ['Escultor', 'Escultora'], ['Dramaturgo', 'Dramaturga']]) : e === 7 ? r.pick([['Compositor', 'Compositora'], ['Novelista', 'Novelista'], ['Pintor', 'Pintora']]) : r.pick([['Cineasta', 'Cineasta'], ['Novelista', 'Novelista'], ['Compositor', 'Compositora']]),
    explorador: () => ['Explorador', 'Exploradora'],
    mercader: e => e <= 5 ? ['Mercader', 'Mercader'] : e === 6 ? ['Banquero', 'Banquera'] : e === 7 ? ['Industrial', 'Industrial'] : ['Magnate', 'Magnate'],
    santo: (e, r) => r.pick([['Santo', 'Santa'], ['Místico', 'Mística'], ['Asceta', 'Asceta'], ['Predicador', 'Predicadora']]),
    reformador: e => e <= 5 ? ['Legislador', 'Legisladora'] : e === 6 ? ['Reformador', 'Reformadora'] : e === 7 ? ['Agitador', 'Sufragista'] : ['Activista', 'Activista'],
  };
  PX.FIG_ICON = { sabio: 'book', artista: 'star', explorador: 'anchor', mercader: 'coin', santo: 'faith', reformador: 'scroll' };
  PX.FIG_N = { sabio: 'Saber', artista: 'Arte', explorador: 'Exploración', mercader: 'Comercio', santo: 'Fe', reformador: 'Reformas' };

  const TOPIC = [
    ['las estrellas', 'los números', 'los dioses', 'las plantas que curan', 'el buen gobierno', 'los sueños', 'el origen del mundo'],
    ['la lógica', 'la geometría', 'el alma', 'la virtud', 'la naturaleza de las cosas', 'la república', 'la historia de los pueblos', 'el movimiento de los astros'],
    ['la anatomía del cuerpo humano', 'la órbita de los planetas', 'la mecánica', 'la óptica', 'el derecho de gentes', 'la dignidad del hombre', 'las fortificaciones'],
    ['el origen de las especies', 'la electricidad', 'la riqueza de las naciones', 'la química de los elementos', 'el inconsciente', 'los gérmenes', 'la luz y el tiempo', 'el átomo'],
  ];
  const topicOf = e => TOPIC[e <= 3 ? 0 : e <= 5 ? 1 : e === 6 ? 2 : 3];

  P.figWork = function (ch, k, c, f) {
    let n = '';
    for (let i = 0; i < 6; i++) { n = this.figWork0(ch, k, c, f).replace(/\bde el /g, 'del ').replace(/\ba el /g, 'al '); if (!ch.fig.works.some(w => w.n === n)) break; }
    return n;
  };
  P.figWork0 = function (ch, k, c, f) {
    const r = this.rng, e = f.era, u = this.cultures[ch.culture];
    const w = () => Lang.word(u.lang, r, 1, 2);
    if (k === 'sabio') {
      const t = r.pick(topicOf(e));
      return r.pick([`Tratado sobre ${t}`, `Sobre ${t}`, `Diálogos acerca de ${t}`, `${ROMAN[r.int(3, 9)]} libros sobre ${t}`, `Las tablas de ${c.name}`, `El libro de ${w()}`]);
    }
    if (k === 'artista') {
      const role = ch.role.toLowerCase();
      const ru = this.chars[f.ruler];
      const hero = (this.heroes || []).map(id => this.chars[id]).filter(Boolean);
      if (/gestas/.test(role)) return `El cantar de ${hero.length && r.chance(0.6) ? r.pick(hero).name : ru ? ru.name : w()}`;
      if (/escult/.test(role)) return r.pick([`La ${r.pick(['Victoria', 'Diosa', 'Madre', 'Guardiana'])} de ${c.name}`, `El ${r.pick(['Coloso', 'Discóbolo', 'Pensador', 'Guerrero'])} de ${c.name}`, ru ? `Estatua ecuestre de ${ru.name}` : `El jinete de ${c.name}`]);
      if (/poet|trovador/.test(role)) return r.pick([`Cantos de ${c.name}`, `Elegías a ${w()}`, `Las rosas de ${w()}`, `Romance de ${w()}`, `El libro del buen amor de ${w()}`]);
      if (/dramat/.test(role)) return r.pick([`La tragedia de ${w()}`, `${w()} y ${w()}`, `El rey ${ru ? ru.name : w()}`, `La comedia de los ${r.pick(['avaros', 'enamorados', 'mentirosos', 'ricos'])}`]);
      if (/catedral/.test(role)) return `La catedral de ${c.name}`;
      if (/pint/.test(role)) return r.pick([`La dama de ${w()}`, `Vista de ${c.name}`, `La batalla de ${w()}`, ru ? `Retrato de ${ru.name}` : `Retrato de un desconocido`, `Las hilanderas`, `El jardín de las delicias`, `La ronda de noche en ${c.name}`]);
      if (/compos/.test(role)) return r.pick([`Sinfonía n.º ${r.int(1, 9)} «${w()}»`, `Réquiem por ${ru ? ru.name : w()}`, `La ópera «${w()}»`, `Las estaciones de ${c.name}`]);
      if (/novel/.test(role)) return r.pick([`Cien años en ${c.name}`, `Los ${r.pick(['miserables', 'hermanos', 'náufragos', 'olvidados'])} de ${c.name}`, `${w()}`, `Memorias de ${w()}`, `Guerra y paz en ${w()}`]);
      if (/cine/.test(role)) return r.pick([`${w()} (película)`, `El ciudadano ${w()}`, `Lluvia sobre ${c.name}`, `Los siete de ${w()}`]);
      return `Obra de ${w()}`;
    }
    return '';
  };

  // ¿qué clase de figura da este pueblo?
  P.figKind = function (f, c) {
    const r = this.rng, cul = this.cultures[f.culture], e = f.era;
    const rel = this.religions[c.religion];
    const tr = cul.traditions || [];
    const W = {
      sabio: e >= 1 ? 3 * (has(tr, 'escribas') ? 1.8 : 1) * (has(tr, 'astronomos') ? 1.4 : 1) * (e >= 4 ? 1.4 : 1) : 0,
      artista: e >= 1 ? 3 * (has(tr, 'festivales') ? 1.6 : 1) * (f.golden > 0 ? 2 : 1) : 0,
      explorador: e >= 2 && e <= 7 && c.coastal ? 3 * (e >= 5 ? 2 : 1) : 0,
      mercader: e >= 2 ? 2 * (has(tr, 'mercaderes') ? 2 : 1) * (f.gov === 'mercante' || f.gov === 'liga' ? 2 : 1) : 0,
      santo: e >= 1 && rel && !rel.folk ? 2.2 * (has(rel.tenets || [], 'ascetismo') ? 1.5 : 1) * (e >= 7 ? 0.4 : 1) : 0,
      reformador: e >= 4 ? 1.4 * (e >= 6 ? 2 : 1) : 0,
    };
    const ks = Object.keys(W).filter(k => W[k] > 0);
    return ks.length ? r.weighted(ks, k => W[k]) : null;
  };

  P.newFigure = function (f, c, k, master) {
    const r = this.rng, y = this.year, u = this.cultures[c.culture];
    const tr = { sabio: ['sabio', 'genio', 'diligente'], artista: ['genio', 'carismatico'], explorador: ['valiente', 'ambicioso'], mercader: ['codicioso', 'diplomatico', 'ambicioso'], santo: ['piadoso', 'compasivo', 'zelote'], reformador: ['justo', 'carismatico', 'compasivo'] }[k];
    const female = r.chance(k === 'santo' ? 0.4 : f.era >= 7 ? 0.45 : k === 'artista' ? 0.3 : 0.18);
    const ch = this.newChar({ female, born: y - r.int(20, 32), culture: u, city: c, traits: [r.pick(tr)], boost: k === 'explorador' ? 'mar' : k === 'mercader' ? 'ste' : k === 'santo' ? 'lea' : 'lea' });
    const R = ROLE[k](f.era, r);
    ch.role = R[female ? 1 : 0];
    ch.fig = { k, f: f.id, works: [], y0: y, last: y };
    ch.fame = 0;
    if (master) { ch.master = master.id; ch.deeds.push(`Fue discípul${fem(ch, 'o', 'a')} de ${master.name}.`); (master.disciples || (master.disciples = [])).push(ch.id); }
    (this.figures || (this.figures = [])).push(ch.id);
    return ch;
  };

  // ───────── paso anual
  P.figureStep = function () {
    const r = this.rng, y = this.year;
    if (!this.figures) this.figures = [];
    if (!this.shrines) this.shrines = [];
    if (!this.expeditions) this.expeditions = [];
    // nacen figuras
    for (const f of this.factions) {
      if (!f.alive || f.era < 1 || !f.cities.length) continue;
      const n = f.cities.length;
      let p = 0.0026 * Math.sqrt(n) * (1 + f.era * 0.18) * (f.golden > 0 ? 1.8 : 1) * (f.wars ? 0.7 : 1);
      if (!r.chance(p)) continue;
      const cs = f.cities.map(id => this.cities[id]);
      const c = r.weighted(cs, c => c.pop * (c.id === f.capital ? 1.5 : 1) * (c.school ? 2 : 1));
      if (!c) continue;
      const k = this.figKind(f, c);
      if (!k) continue;
      // discípulos: quien nace junto a una escuela viva suele ser alumno de su fundador
      let master = null;
      if (k === 'sabio' && c.school && r.chance(0.6)) { const m = this.chars[c.school.by]; if (m) master = m; }
      const ch = this.newFigure(f, c, k, master);
      if (k === 'reformador' || k === 'explorador' || k === 'santo' || master) {
        // se presentan cuando hacen algo; los demás también, pero en voz baja
      }
      if (master) this.log(1, k === 'santo' ? 'religion' : 'cultura', [`En `, this.rc(c), ` destaca ${fem(ch, 'un joven', 'una joven')} ${ch.role.toLowerCase()}: `, this.rp(ch), master ? [', discípul' + fem(ch, 'o', 'a') + ' de ', this.rp(master)] : '', '.']);
    }
    // viven, crean y mueren
    const alive = [];
    for (const id of this.figures) {
      const ch = this.chars[id];
      if (!ch || ch.died != null) continue;
      alive.push(id);
      const c = this.cities[ch.city];
      const f = this.factions[ch.fig.f];
      if (!c || !c.alive || !f) continue;
      const of = this.factions[c.faction];
      const age = this.age(ch);
      if (age < 22 || age > 78 || (y + ch.id) % 3) continue;
      if (this.humanAge && ['sabio', 'filosofo'].includes(ch.fig.k) && c.school &&
          c.labor && c.labor.scholarship === 0) continue;
      const busy = ch.fig.works.length;
      if (!r.chance(busy ? 0.09 : 0.16)) continue;
      this.figAct(ch, c, of && of.alive ? of : f);
    }
    this.figures = alive.concat(this.figures.filter(id => { const c = this.chars[id]; return c && c.died != null && (c.fame || 0) >= 6; }).slice(-300));
    // expediciones que vuelven
    for (const ex of this.expeditions) {
      if (ex.done || y < ex.arrive) continue;
      ex.done = true;
      const ch = this.chars[ex.ch], f = this.factions[ex.f];
      if (!ch || !f) continue;
      if (ex.lost) {
        if (ch.died == null) this.kill(ch, 'naufragio');
        this.log(2, 'cultura', ['La expedición de ', this.rp(ch), ' nunca regresó. Lo último que se supo de ella llegó desde ', ...ex.last, '.'], 'Durante generaciones, los marineros juraron haber visto sus velas en el horizonte en las noches de niebla.');
        continue;
      }
      if (f.alive) f.tp += 40 + f.era * 30;
      ch.fame += 4;
      ch.fig.works.push({ y, n: `Diario de viaje: ${ex.names.join(', ')}`, k: 'viaje' });
      const parts = [this.rp(ch), ' regresa a ', this.rc(this.cities[ex.from]), ' tras ', ex.arrive - ex.depart > 1 ? `${ex.arrive - ex.depart} años` : 'un año', ' de viaje por '];
      ex.refs.forEach((g, i) => parts.push(i ? (i === ex.refs.length - 1 ? ' y ' : ', ') : '', ...g));
      parts.push('.');
      this.log(ex.refs.length >= 3 ? 3 : 2, 'cultura', parts, `Volvió con mapas, semillas y animales que nadie había visto. ${f.alive ? 'Los cartógrafos de ' + f.name + ' tardaron años en dibujar todo lo que contó.' : ''}`);
      ch.deeds.push(`Exploró ${ex.names.join(', ')} (año ${y}).`);
    }
    this.expeditions = this.expeditions.filter(ex => !ex.done || y - ex.arrive < 3);
  };

  P.figAct = function (ch, c, f) {
    const r = this.rng, y = this.year, k = ch.fig.k;
    const work = (n, kind, fame) => {
      const written = { y, n, k: kind };
      ch.fig.works.push(written); ch.fame += fame; ch.fig.last = y;
      if (kind === 'libro' && this.renaissanceII) this.registerManuscript?.(written, ch, c, f);
    };
    if (k === 'sabio') {
      const n = this.figWork(ch, k, c, f);
      work(n, 'libro', 2);
      f.tp += 15 + f.era * 12;
      const school = !c.school && c.level >= 3 && ch.fig.works.length >= 2 && r.chance(0.22) && !f.cities.some(id => this.cities[id].school && y - this.cities[id].school.y < 80);
      if (school) {
        const [sa, sn] = f.era >= 6 ? ['la', `Universidad de ${c.name}`] : f.era >= 4 ? r.pick([['la', `Academia de ${c.name}`], ['el', `Liceo de ${c.name}`]]) : ['la', `Casa de los Sabios de ${c.name}`];
        c.school = { n: sn, a: sa, y, by: ch.id, f: f.id };
        ch.fame += 3;
        const event = this.log(3, 'tecnologia', [this.rp(ch), ` funda en `, this.rc(c), ` ${sa} ${sn}.`], `Acudían discípulos de todas partes. Mientras sus puertas sigan abiertas, ${f.name} aprenderá más deprisa que sus vecinos.`);
        this.institutionFound?.('school', c.school, c.id, null, event);
        ch.deeds.push(`Fundó ${sa} ${sn} (año ${y}).`);
      } else this.log(ch.fame >= 6 ? 2 : 1, 'tecnologia', [this.rp(ch), ` escribe «${n}».`], ch.fig.works.length === 1 ? `${fem(ch, 'El', 'La')} ${ch.role.toLowerCase()} de ${c.name} se hizo famos${fem(ch, 'o', 'a')} con su primer libro.` : '');
      ch.deeds.push(`Escribió «${n}» (año ${y}).`);
      return;
    }
    if (k === 'artista') {
      const n = this.figWork(ch, k, c, f);
      const master = r.chance(0.35 + ch.fig.works.length * 0.1);
      work(n, master ? 'maestra' : 'obra', master ? 4 : 1.5);
      if (master) {
        (c.art || (c.art = [])).push({ n, by: ch.id, y });
        this.log(2, 'cultura', [this.rp(ch), ` termina «${n}», que ${f.era >= 7 ? 'el público aclama' : 'la ciudad de '}`, f.era >= 7 ? '' : this.rc(c), f.era >= 7 ? ' como una obra maestra.' : ' venera como una obra maestra.'], r.pick(['Siglos después, la gente seguía viajando para verla.', 'Los críticos de su tiempo la despreciaron; la posteridad no.', 'Se convirtió en orgullo de todo un pueblo.']));
        // un Siglo de Oro cuando coinciden varias obras maestras
        const recent = f.cities.reduce((a, id) => a + ((this.cities[id].art || []).filter(o => y - o.y < 50).length), 0);
        if (recent >= 3 && !(f.golden > 0) && y - (f.lastGoldenArt || -999) > 150) {
          f.golden = r.int(25, 40); f.goldenStart = y; f.lastGoldenArt = y;
          this.log(3, 'cultura', ['Comienza el Siglo de Oro de ', this.rf(f), ': poetas, pintores y músicos llenan sus ciudades.'], `${recent} obras maestras en una sola generación. Nunca antes ${f.name} había sido tan admirada.`);
        }
      } else this.log(1, 'cultura', [this.rp(ch), ` presenta «${n}» en `, this.rc(c), '.']);
      ch.deeds.push(`${master ? 'Creó la obra maestra' : 'Creó'} «${n}» (año ${y}).`);
      return;
    }
    if (k === 'explorador') {
      if (ch.fig.works.length >= 2 || (this.expeditions || []).some(e => e.ch === ch.id && !e.done)) return;
      this.launchExpedition(ch, c, f);
      return;
    }
    if (k === 'mercader') {
      const sur = ch.house >= 0 ? this.houses[ch.house].name : Lang.word(this.cultures[ch.culture].lang, r, 2, 2);
      const name = f.era >= 7 ? `${r.pick(['Compañía', 'Siderúrgica', 'Naviera', 'Sociedad Anónima'])} ${sur}` : f.era >= 6 ? `Banca ${sur}` : `Casa ${sur}`;
      if (ch.fig.works.length && r.chance(0.6)) {
        const rts = (this.routes || []).filter(rt => (rt.a === c.id || rt.b === c.id) && !rt.blocked);
        if (rts.length) { const rt = r.pick(rts); rt.v += 1; const o = this.cities[rt.a === c.id ? rt.b : rt.a]; work(`Monopolio de la ruta a ${o.name}`, 'negocio', 1.5); f.gold += 20 + f.era * 10; this.log(1, 'cultura', ['La ', name, ' de ', this.rp(ch), ' se adueña del comercio entre ', this.rc(c), ' y ', this.rc(o), '.']); return; }
      }
      if (ch.fig.works.length) return;
      work(name, 'casa', 3);
      this.institutionUrbanReplaced?.('bank', c.bank, c.id);
      c.bank = { n: name, y, by: ch.id };
      this.institutionFound?.('bank', c.bank, c.id);
      f.gold += 40 + f.era * 15;
      this.log(2, 'cultura', [this.rp(ch), ` funda en `, this.rc(c), ` la ${name}.`], f.era >= 7 ? `Sus chimeneas cambiaron el horizonte de ${c.name}: miles de campesinos llegaron buscando trabajo.` : `Prestaba a reyes y a obispos; ${f.era >= 6 ? 'se decía que ningún trono se sostenía sin sus pagarés' : 'sus barcos y caravanas llegaban a todas partes'}.`);
      ch.deeds.push(`Fundó la ${name} (año ${y}).`);
      return;
    }
    if (k === 'santo') {
      const rel = this.religions[c.religion];
      if (!rel || rel.folk) return;
      // milagros, conversiones y curaciones
      const near = this.citiesNear(c, 12).filter(o => o.alive && o.religion !== c.religion);
      if (near.length && r.chance(0.5)) {
        const o = r.pick(near); const old = this.religions[o.religion];
        o.religion = rel.id; this.noteMission(c, o, rel.id);
        work(`Conversión de ${o.name}`, 'mision', 2);
        this.log(2, 'religion', [this.rp(ch), ' predica en ', this.rc(o), ' y la ciudad abandona ', this.relArt(old), this.rr(old), ' por ', this.relArt(rel), this.rr(rel), '.'], r.pick(['Dicen que hablaba a las multitudes sin alzar la voz, y que todos lo entendían.', 'Caminó descalz' + fem(ch, 'o', 'a') + ' desde ' + c.name + ' con un solo discípulo.', 'Los sacerdotes del viejo culto quisieron apedrear' + fem(ch, 'lo', 'la') + '; acabaron bautizándose.']));
        ch.deeds.push(`Convirtió ${o.name} a ${rel.name} (año ${y}).`);
        return;
      }
      const sick = c.plague > 0;
      if (sick) c.plague = Math.max(0, c.plague - 2);
      c.stability = Math.min(1, c.stability + 0.1);
      const what = sick ? 'cura a los apestados' : r.pick(['devuelve la vista a un ciego', 'hace brotar agua en el desierto', 'calma una tormenta', 'resucita a un niño', 'multiplica el pan en una hambruna']);
      work(`Milagro: ${what}`, 'milagro', 2);
      this.log(sick ? 2 : 1, 'religion', ['En ', this.rc(c), ', ', this.rp(ch), ` ${what}.`], 'Los fieles lo contaron como milagro; los escépticos, como casualidad. Pero la ciudad entera acudía a escucharl' + fem(ch, 'o', 'a') + '.');
      ch.deeds.push(`Se le atribuyó un milagro: ${what} (año ${y}).`);
      return;
    }
    if (k === 'reformador') {
      const RF = [
        { k: 'codigo', e: 4, n: 'código de leyes', t: 'escribe un código de leyes para', why: 'Por primera vez, la ley era la misma para todos y estaba escrita donde cualquiera podía leerla.' },
        { k: 'servidumbre', e: 6, n: 'abolición de la servidumbre', t: 'consigue la abolición de la servidumbre en', why: 'Los campesinos dejaron de pertenecer a la tierra que trabajaban.' },
        { k: 'esclavitud', e: 6, n: 'abolición de la esclavitud', t: 'logra abolir la esclavitud en', why: 'Hubo quien lo llamó la ruina de la economía. Hubo quien lloró de alegría en los puertos.' },
        { k: 'escuela', e: 7, n: 'escuela pública', t: 'impulsa la escuela pública y obligatoria en', why: 'En una generación, casi todos los niños sabían leer.' },
        { k: 'sufragio', e: 7, n: 'sufragio universal', t: 'conquista el sufragio universal en', why: 'Por primera vez votaron los pobres; poco después, también las mujeres.', el: true },
        { k: 'sanidad', e: 8, n: 'sanidad pública', t: 'crea la sanidad pública en', why: 'Los hospitales dejaron de ser cosa de caridad.' },
        { k: 'derechos', e: 8, n: 'declaración de derechos', t: 'redacta la declaración de derechos de', why: 'Se leía en las escuelas y se citaba en los tribunales.' },
      ];
      if (!f.reforms) f.reforms = {};
      const opts = RF.filter(x => f.era >= x.e && !f.reforms[x.k] && (!x.el || PX.GOV[f.gov].elective) && !(x.k === 'codigo' && f.code));
      if (!opts.length || ch.fig.works.length >= 2) return;
      const x = opts[0];
      const ru = this.chars[f.ruler];
      const tyrant = !PX.GOV[f.gov].elective && ru && (has(ru.traits, 'cruel') || has(ru.traits, 'paranoico'));
      if (tyrant && r.chance(0.3)) {
        work(`Defensa de la ${x.n} (prohibida)`, 'prohibida', 3);
        const exe = r.chance(0.3);
        this.log(2, 'politica', [this.rp(ch), ' es ', exe ? 'ejecutad' + fem(ch, 'o', 'a') : 'desterrad' + fem(ch, 'o', 'a'), ' por ', this.rp(ru), ` por defender la ${x.n}.`], exe ? 'Su muerte l' + fem(ch, 'o', 'a') + ' convirtió en mártir: sus escritos circularon en secreto durante décadas.' : 'Desde el exilio siguió escribiendo cartas que se leían en voz baja en las tabernas.');
        ch.deeds.push(`Fue ${exe ? 'ejecutad' : 'desterrad'}${fem(ch, 'o', 'a')} por defender la ${x.n} (año ${y}).`);
        if (exe) this.kill(ch, 'ejecutado'); else ch.city = -1;
        return;
      }
      f.reforms[x.k] = y;
      if (x.k === 'codigo') f.code = { n: `Código de ${ch.name}`, y, by: ch.id, laws: ['la ley es la misma para todos', 'las leyes se escriben y se exponen en la plaza', 'nadie puede ser castigado sin juicio'] };
      if (x.k === 'escuela') f.tp += 200;
      work(x.n.charAt(0).toUpperCase() + x.n.slice(1), 'reforma', 4);
      this.log(x.k === 'codigo' || x.k === 'sufragio' || x.k === 'esclavitud' ? 3 : 2, 'politica', [this.rp(ch), ` ${x.t} `, this.rf(f), '.'], x.why);
      ch.deeds.push(`Logró la ${x.n} (año ${y}).`);
    }
  };

  // ───────── expediciones
  P.launchExpedition = function (ch, c, f) {
    const r = this.rng, y = this.year;
    if (!this.geo) return;
    const range = 30 + f.era * 18;
    const cand = this.geo.filter(g => g.name && (g.k === 'isla' || g.k === 'mar' || g.k === 'oceano' || g.k === 'golfo' || g.k === 'tierra' || g.k === 'desierto' || g.k === 'selva' || g.k === 'monte') && Math.hypot(g.x - c.x, g.y - c.y) > 10 && Math.hypot(g.x - c.x, g.y - c.y) < range);
    if (cand.length < 2) return;
    // los destinos menos visitados por su pueblo, y lejanos
    const pts = r.shuffle(cand.slice()).sort((a, b) => Math.hypot(b.x - c.x, b.y - c.y) - Math.hypot(a.x - c.x, a.y - c.y)).slice(0, 6);
    const route = r.shuffle(pts).slice(0, r.int(2, 4)).sort((a, b) => Math.atan2(a.y - c.y, a.x - c.x) - Math.atan2(b.y - c.y, b.x - c.x));
    const xs = [c.x], ys = [c.y];
    for (const g of route) { xs.push(g.x); ys.push(g.y); }
    xs.push(c.x); ys.push(c.y);
    const cum = [0]; for (let i = 1; i < xs.length; i++) cum.push(cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
    const len = cum[cum.length - 1] || 1;
    const dur = Math.max(1, Math.round(len / (25 + f.era * 10)));
    const lost = r.chance(0.18);
    const ex = { id: this.expeditions.length + y * 100, ch: ch.id, f: f.id, from: c.id, depart: y, arrive: y + dur, track: { xs, ys, cum, len }, names: route.map(g => g.name), refs: route.map(g => this.gp('', g)), lost, done: false };
    if (lost) { const g = route[r.int(0, route.length - 1)]; ex.last = this.gp('', g); }
    this.expeditions.push(ex);
    ch.fig.last = y;
    this.log(2, 'cultura', [this.rp(ch), ' parte de ', this.rc(c), ' rumbo a lo desconocido, al frente de una expedición de ', this.rf(f), '.'], `Llevaba ${f.era >= 5 ? 'tres naves' : 'una nave'}, ${r.int(20, 120)} hombres y un cartógrafo. ${f.era >= 5 ? 'Los banqueros pagaron la mitad a cambio de las especias que trajera.' : 'Nadie sabía qué había más allá.'}`);
  };

  // ───────── huellas de la fe: el mapa mostrará al misionero caminando
  P.noteMission = function (from, to, rel) {
    if (!this.missions) this.missions = [];
    this.missions.push({ a: from.id, b: to.id, rel, y: this.year });
    if (this.missions.length > 80) this.missions.splice(0, this.missions.length - 80);
  };
  const _ur = P.updateReligion;
  P.updateReligion = function () {
    const before = this.cities.map(c => c.religion);
    _ur.call(this);
    for (const c of this.cities) {
      if (!c.alive || before[c.id] === c.religion) continue;
      let best = null, bd = 16;
      for (const o of this.citiesNear(c, 16)) if (o.religion === c.religion && o.id !== c.id) { const d = Math.hypot(o.x - c.x, o.y - c.y); if (d < bd) { bd = d; best = o; } }
      if (best) this.noteMission(best, c, c.religion);
    }
  };

  // ───────── muerte y legado
  const _od = P.onDeath;
  P.onDeath = function (ch) {
    if (_od) _od.call(this, ch);
    if (!ch.fig) return;
    const c = this.cities[ch.city];
    if (ch.fig.k === 'santo' && c && c.alive && ch.fig.works.length >= 2 && (ch.fame || 0) >= 4 && ch.cause !== 'naufragio' && !this.shrines.some(sh => sh.city === c.id && this.year - sh.y < 500)) {
      const rel = this.religions[c.religion];
      if (rel && !rel.folk) {
        this.shrines.push({ city: c.id, ch: ch.id, rel: rel.id, y: this.year });
        ch.fame += 4;
        this.log(2, 'religion', ['Muere ', this.rp(ch), '. Su tumba en ', this.rc(c), ` se convierte en lugar de peregrinación para los fieles de `, this.relArt(rel), this.rr(rel), '.'], 'Los peregrinos llegaban descalzos y se llevaban un puñado de tierra de su sepulcro.');
        return;
      }
    }
    if ((ch.fame || 0) >= 9) {
      const w = ch.fig.works.filter(x => x.k !== 'viaje' && x.k !== 'milagro').map(x => x.n).slice(0, 2);
      this.log(2, 'cultura', ['Muere ', this.rp(ch), `, ${ch.role.toLowerCase()}${w.length ? `, autor${fem(ch, '', 'a')} de «${w.join('» y «')}»` : ''}.`], `Tenía ${this.age(ch)} años. ${ch.disciples && ch.disciples.length ? `Dejó ${ch.disciples.length} discípul${ch.disciples.length > 1 ? 'os' : 'o'} que continuaron su obra.` : 'Su nombre sobrevivió a los reyes de su tiempo.'}`);
    }
  };

  // ───────── efectos duraderos: escuelas, obras maestras, santuarios y reformas
  const _et = P.ethosTech;
  P.ethosTech = function (f) {
    let t = _et ? _et.call(this, f) : 0;
    let sch = 0, libraries = 0;
    for (const id of f.cities) {
      const c = this.cities[id];
      if (c.school && c.culture === f.culture) { sch++; libraries += (this.greatWorksAcademic?.(c) || 0) + (this.strategyResearchBonus?.(c, f) || 0); }
    }
    t += Math.min(0.25, sch * 0.08) + Math.min(0.09, libraries);
    if (f.reforms && f.reforms.escuela) t += 0.1;
    return t;
  };
  const _es = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _es ? _es.call(this, f, c) : 0;
    if (c.art) s += Math.min(0.06, c.art.length * 0.02);
    if (this.shrines) for (const sh of this.shrines) if (sh.city === c.id && sh.rel === c.religion) { s += 0.05; break; }
    if (f.reforms) s += Math.min(0.06, Object.keys(f.reforms).length * 0.012);
    return s;
  };
  // una escuela cierra si la ciudad cae en manos de otro pueblo
  const _tc = P.transferCity;
  P.transferCity = function (c, nf, soft) {
    const r = _tc.call(this, c, nf, soft);
    if (c.school && !soft && this.cultures[nf.culture] && nf.culture !== c.culture && this.rng.chance(0.5)) {
      const event = this.log(2, 'tecnologia', ['Los conquistadores de ', this.rf(nf), ` cierran ${c.school.a || 'la'} ${c.school.n}.`], `Había enseñado durante ${this.year - c.school.y} años. Sus libros se dispersaron por medio mundo.`);
      this.institutionSchoolClosed?.(c.school, c, event);
      c.school = null;
    }
    return r;
  };

  // los más famosos, vivos o muertos
  P.immortals = function (n) {
    return this.chars.filter(c => c.fig && (c.fame || 0) >= 6).sort((a, b) => b.fame - a.fame).slice(0, n || 20);
  };
  P.livingFigures = function (n) {
    return (this.figures || []).map(id => this.chars[id]).filter(c => c && c.died == null && c.fig).sort((a, b) => (b.fame || 0) - (a.fame || 0)).slice(0, n || 8);
  };

  const _saga = P.sagaStep;
  P.sagaStep = function () { _saga.call(this); this.figureStep(); };
})();
