// Fase 15 · formas de gobierno curiosas, inspiradas en casos reales de la historia, que solo aparecen con poca
// probabilidad y en las circunstancias adecuadas; y, en la era moderna, los Estados títere.
(function () {
  'use strict';
  const P = PX.Sim.prototype, GOV = PX.GOV;
  const has = (a, k) => a && a.indexOf(k) >= 0;
  const alive = c => c && c.died == null;

  Object.assign(GOV, {
    diarquia: { n: 'Diarquía', rank: 3, t: ['Rey', 'Reina'], fmt: n => 'Doble Reino de ' + n, art: 'el', keep: true, milB: 1.15, d: 'Dos reyes de dos casas distintas reinan a la vez y se vigilan el uno al otro. Ninguno puede declarar la guerra solo.' },
    electiva: { n: 'Monarquía electiva', rank: 3, t: ['Rey electo', 'Reina electa'], fmt: n => 'Mancomunidad de ' + n, art: 'la', elective: true, keep: true, d: 'Los grandes nobles eligen al rey en una dieta, y el elegido jura respetar sus privilegios. Un trono débil y una nobleza fortísima.' },
    shogunato: { n: 'Shogunato', rank: 3, t: ['Shogun', 'Shogun'], fmt: n => 'Shogunato de ' + n, art: 'el', keep: true, milB: 1.2, d: 'El emperador sigue en su palacio, sagrado e inútil; el país lo gobierna un caudillo militar en su nombre.' },
    mameluco: { n: 'Sultanato mameluco', rank: 3, t: ['Sultán mameluco', 'Sultana mameluca'], fmt: n => 'Sultanato Mameluco de ' + n, art: 'el', elective: true, term: [6, 16], keep: true, milB: 1.35, warB: 1.2, d: 'Los antiguos soldados esclavos se adueñaron del trono: eligen al sultán entre ellos, y el sultán rara vez muere en la cama.' },
    episcopal: { n: 'Principado episcopal', rank: 2, t: ['Príncipe-Obispo', 'Princesa-Abadesa'], fmt: n => 'Principado Episcopal de ' + n, art: 'el', elective: true, celibate: true, keep: true, d: 'Un obispo es a la vez señor de la tierra: el cabildo de la catedral elige a cada nuevo príncipe.' },
    compania: { n: 'Compañía comercial', rank: 3, t: ['Gobernador General', 'Gobernadora General'], fmt: n => 'Compañía de Comercio de ' + n, art: 'la', elective: true, term: [5, 10], keep: true, milB: 1.1, d: 'Una compañía de accionistas con ejército propio gobierna estas tierras para repartir dividendos.' },
    comuna: { n: 'Comuna', rank: 2, t: ['Delegado del Pueblo', 'Delegada del Pueblo'], fmt: n => 'Comuna de ' + n, art: 'la', elective: true, term: [1, 2], keep: true, d: 'El pueblo en armas ha tomado la ciudad y la gobierna en asamblea. Nadie cree que vaya a durar.' },
    tecnocracia: { n: 'Tecnocracia', rank: 3, t: ['Primer Ingeniero', 'Primera Ingeniera'], fmt: n => 'Tecnocracia de ' + n, art: 'la', elective: true, term: [6, 12], keep: true, d: 'Gobiernan los que saben: un consejo de científicos e ingenieros decide con datos y sin elecciones.' },
    libre: { n: 'Territorio libre', rank: 2, t: ['Delegado', 'Delegada'], fmt: n => 'Territorio Libre de ' + n, art: 'el', elective: true, term: [1, 3], keep: true, d: 'Sin rey, sin Estado y sin policía: comunas libres federadas. Sus enemigos esperan a que se hunda solo.' },
    ancianos: { n: 'Consejo de ancianos', rank: 1, t: ['Anciano Mayor', 'Anciana Mayor'], fmt: n => 'Consejo de Ancianos de ' + n, art: 'el', elective: true, keep: true, d: 'Los más viejos de cada clan deciden juntos. Nada cambia deprisa.' },
    triunvirato: { n: 'Triunvirato', rank: 3, t: ['Triunviro', 'Triunvira'], fmt: n => 'Triunvirato de ' + n, art: 'el', keep: true, milB: 1.2, d: 'Tres caudillos se reparten la república. Todo el mundo sabe que al final solo quedará uno.' },
    tetrarquia: { n: 'Tetrarquía', rank: 4, t: ['Augusto', 'Augusta'], fmt: n => 'Tetrarquía de ' + n, art: 'la', keep: true, d: 'El imperio es demasiado grande para una sola cabeza: cuatro soberanos lo gobiernan por regiones.' },
    divino: { n: 'Dominio divino', rank: 3, t: ['Dios Vivo', 'Diosa Viva'], fmt: n => 'Dominio Divino de ' + n, art: 'el', keep: true, milB: 2, warB: 2, d: 'Lo gobierna alguien a quien sus fieles adoran como a un dios. Mientras viva, sus ejércitos no conocen el miedo.' },
  });
  if (PX.SUBJ) PX.SUBJ.titere = 'Estado títere';

  // ═════════ cuándo nace cada forma de gobierno
  const monarchy = f => !GOV[f.gov].elective && f.house >= 0;
  P.oddGovStep = function () {
    const r = this.rng, y = this.year;
    for (const f of this.factions) {
      if (!f.alive || !f.cities.length || !this.cities[f.capital] || (y + f.id) % 5 !== 3) continue;
      const n = f.cities.length, ru = this.chars[f.ruler], e = f.era, g = f.gov;
      const gens = (f.generals || []).map(id => this.chars[id]).filter(c => alive(c) && c.id !== f.ruler);
      const set = (k, why, elect) => { this.changeGov(f, k, 'event', why); f.govY = y; if (elect) this.electLeader(f); return true; };
      if (f.govY && y - f.govY < 20) { /* recién cambiado */ }
      else if (this.oddExit(f)) continue;
      else if ((g === 'tribu' || g === 'jefatura') && e <= 1 && n <= 3 && ru && this.age(ru) >= 60 && r.chance(0.02)) set('ancianos', `${ru.name} era ya muy viejo y no tenía un heredero claro. Los jefes de los clanes decidieron que en adelante gobernarían los ancianos, juntos.`, true);
      else if (g === 'reino' && e >= 2 && e <= 4 && n >= 3 && n <= 12 && f.nobles.length >= 2 && r.chance(0.004)) {
        set('diarquia', 'Dos casas reales se disputaban el trono y ninguna podía vencer. La asamblea decidió que reinaran las dos a la vez, y que cada rey vigilara al otro.');
        this.newCoKing(f);
      }
      else if ((g === 'reino' || g === 'imperio') && e >= 4 && e <= 6 && f.nobles.length >= 4 && ru && (ru.how === 'eleccion' || this.age(ru) < 16 || (f.decay || 0) > 0.3) && r.chance(0.012)) set('electiva', 'La dinastía se había debilitado y los grandes nobles aprovecharon: desde ahora, el rey lo elegirían ellos, en una dieta, y tendría que jurar sus privilegios.', true);
      else if ((g === 'reino' || g === 'imperio') && e >= 4 && e <= 6 && ru && (this.age(ru) < 18 || ru.lea + ru.mar < 10) && gens.some(c => c.conq >= 2) && r.chance(0.02)) {
        const sh = gens.sort((a, b) => b.conq - a.conq)[0];
        f.figurehead = ru.id; ru.deeds.push(`Quedó como soberano sin poder, a la sombra de ${sh.name} (año ${y}).`);
        sh.how = 'usurpacion'; sh.pred = ru.id;
        set('shogunato', `${ru.name} conservó el trono y los rituales, pero ${sh.name}, el general victorioso, se quedó con el ejército, el tesoro y las decisiones.`);
        this.setRuler(f, sh, true);
      }
      else if ((g === 'califato' || g === 'reino' || g === 'imperio') && e >= 4 && e <= 6 && gens.length >= 2 && (f.decay || 0) > 0.25 && r.chance(0.01)) set('mameluco', 'Los soldados esclavos que formaban la guardia del sultán se hartaron de obedecer a sus amos: mataron al heredero y eligieron a uno de los suyos.', true);
      else if ((g === 'principado' || g === 'condado' || g === 'ducado' || g === 'polis') && n <= 3 && e >= 4 && e <= 6 && this.religions[f.religion] && !this.religions[f.religion].folk && r.chance(0.006)) set('episcopal', `El último señor murió sin herederos y dejó sus tierras a la Iglesia. Desde entonces, el obispo de ${f.baseName} es también su príncipe.`, true);
      else if ((g === 'virreinato' || g === 'mercante' || g === 'liga') && e >= 6 && e <= 7 && (f.income || 0) > 15 && r.chance(0.02)) set('compania', 'Los comerciantes compraron el derecho a gobernar: una compañía con acciones, flota y ejército propio administra estas tierras y reparte dividendos.', true);
      else if ((g === 'republica' || g === 'popular' || g === 'polis') && e >= 7 && n <= 2 && r.chance(0.02)) { f.comunaEnd = y + r.int(2, 12); set('comuna', 'Los obreros y la guardia nacional tomaron el ayuntamiento. Izaron la bandera roja y declararon que la ciudad se gobernaría a sí misma.', true); }
      else if ((g === 'republica' || g === 'federacion') && e >= 8 && f.tp > 0 && r.chance(0.004)) set('tecnocracia', 'Tras una crisis que los políticos no supieron resolver, un consejo de científicos tomó el mando, con el apoyo de la población.', true);
      else if (e >= 7 && y - f.founded <= 5 && (g === 'republica' || g === 'popular') && n <= 4 && r.chance(0.12)) set('libre', 'En medio del caos, los campesinos y los obreros no quisieron un nuevo gobierno: quemaron los registros de la propiedad y se organizaron en comunas libres.', true);
      else if (g === 'republica' && e >= 3 && e <= 5 && n >= 8 && (f.wars || (f.decay || 0) > 0.2) && gens.length >= 2 && r.chance(0.015)) {
        f.triumvirs = gens.slice(0, 2).map(c => c.id); f.triEnd = y + r.int(6, 20);
        set('triunvirato', `La república se ahogaba en guerras y facciones. ${gens[0].name} y ${gens[1].name}, sus dos generales más poderosos, se repartieron el poder con un tercer hombre. Era una tregua, no un gobierno.`);
      }
      else if ((g === 'imperio' || g === 'hegemonia') && e >= 3 && e <= 5 && n >= 28 && r.chance(0.02)) set('tetrarquia', `Con ${n} ciudades, ningún emperador podía gobernarlo todo desde ${this.cities[f.capital].name}. ${ru ? ru.name : 'El emperador'} dividió el imperio en cuatro regiones, cada una con su propio soberano.`);
    }
  };
  // y cómo se acaba
  P.oddExit = function (f) {
    const r = this.rng, y = this.year, e = f.era, g = f.gov, n = f.cities.length;
    const go = (k, why, elect) => { this.changeGov(f, k, 'event', why); f.govY = y; if (elect) this.electLeader(f); return true; };
    switch (g) {
      case 'ancianos': if (e >= 2 || n >= 4) return go(n >= 3 ? 'jefatura' : 'tribu', 'Los ancianos ya no bastaban: hacía falta un jefe que mandara en la guerra.', false) && this.oddMonarch(f); break;
      case 'diarquia': if (e >= 5 || r.chance(0.02)) { const co = this.chars[f.coKing]; if (alive(co)) co.deeds.push(`Fue el último rey de la doble monarquía (año ${y}).`); f.coKing = -1; return go('reino', 'Una de las dos casas se extinguió, y la otra no quiso compartir más el trono.'); } this.newCoKing(f); break;
      case 'electiva': if (e >= 7) return go('constitucional', 'La dieta de los nobles se convirtió en un parlamento, y el rey electo en un monarca constitucional.') && this.oddMonarch(f); if ((f.decay || 0) > 0.6 && r.chance(0.05)) { const ru = this.chars[f.ruler]; const gens = (f.generals || []).map(id => this.chars[id]).filter(c => alive(c) && c.id !== f.ruler); if (ru && gens.length && n >= 5) { this.log(3, 'politica', ['Los nobles de ', this.art(f), this.rf(f), ' no se ponen de acuerdo en la dieta: hay dos reyes electos y estalla la guerra.']); this.civilWar(f, ru, gens[0]); return true; } } break;
      case 'shogunato': if (e >= 7 && r.chance(0.3)) { const fig = this.chars[f.figurehead]; f.figurehead = -1; return go(r.chance(0.5) ? 'imperio' : 'constitucional', `La restauración: el emperador recuperó el poder que los caudillos le habían quitado durante siglos${fig ? '' : ', y abrió el país al mundo'}.`) && this.oddMonarch(f); } break;
      case 'mameluco': if (e >= 7) return go(r.chance(0.5) ? 'regimen' : 'republica', 'Los viejos regimientos de esclavos fueron disueltos. Lo que quedó del sultanato se convirtió en un Estado moderno.', true); break;
      case 'episcopal': if (n >= 5 || e >= 7) return go(n >= 5 ? 'principado' : 'ducado', 'La secularización: las tierras de la Iglesia pasaron a manos de un señor laico.') && this.oddMonarch(f); break;
      case 'compania': if (e >= 8 || n >= 14 || r.chance(0.02)) return go(r.chance(0.5) ? 'virreinato' : 'republica', 'La compañía quebró, o la nacionalizaron: el Estado se hizo cargo de sus tierras y de sus deudas.', true); break;
      case 'comuna': if (y >= (f.comunaEnd || 0)) return go('republica', `Tras ${y - (f.govY || y)} años de asamblea, las tropas entraron en la ciudad. Hubo fusilamientos; luego volvió el orden.`, true); break;
      case 'tecnocracia': if (r.chance(0.04)) return go('republica', 'El consejo científico convocó elecciones y perdió.', true); break;
      case 'libre': if (r.chance(0.2)) return go(r.chance(0.5) ? 'republica' : 'regimen', 'Las comunas libres no sobrevivieron a la guerra: unos milicianos se convirtieron en ejército, y el ejército en gobierno.', true); break;
      case 'triunvirato': if (y >= (f.triEnd || 0)) {
        const cands = (f.triumvirs || []).map(id => this.chars[id]).filter(alive).concat([this.chars[f.ruler]]).filter(alive);
        const w = cands.sort((a, b) => b.mar + b.conq * 3 - (a.mar + a.conq * 3))[0];
        if (w) { w.how = 'usurpacion'; w.pred = f.ruler; this.setRuler(f, w, true); w.deeds.push(`Fue el último triunviro en pie y se proclamó emperador (año ${y}).`); }
        f.triumvirs = null;
        return go('imperio', `Los triunviros acabaron enfrentados. ${w ? w.name : 'Uno de ellos'} venció a los otros y no devolvió el poder al senado: se proclamó emperador, y la república terminó.`);
      } break;
      case 'tetrarquia': if (n < 18 || e >= 6) return go('imperio', 'Los cuatro soberanos se habían convertido en uno: la tetrarquía había terminado.'); break;
      case 'divino': { const ru = this.chars[f.ruler]; if (!ru || !ru.demigod) return go(n >= 5 ? 'teocracia' : 'principado', 'Su dios había muerto. Los sacerdotes se quedaron con el gobierno.', n >= 5); } break;
    }
    return false;
  };
  // tras dejar una forma electiva, alguien tiene que llevar la corona
  P.oddMonarch = function (f) {
    if (!GOV[f.gov].elective && f.house < 0) { const ru = this.chars[f.ruler]; if (ru) { if (ru.house < 0) { const h = this.newHouse(f, this.cultures[f.culture], null); ru.house = h.id; h.members.push(ru.id); h.founder = ru.id; } f.house = ru.house; } }
    return true;
  };
  P.newCoKing = function (f) {
    if (alive(this.chars[f.coKing])) return;
    const r = this.rng, cul = this.cultures[f.culture];
    const hs = f.nobles.filter(id => id !== f.house);
    const house = hs.length ? this.houses[r.pick(hs)] : this.newHouse(f, cul, null, true);
    const ch = this.newChar({ f, house, female: r.chance(0.1), born: this.year - r.int(25, 50), culture: cul, court: f.id, boost: 'mar' });
    ch.role = ch.female ? 'Segunda reina' : 'Segundo rey';
    ch.deeds.push(`Fue proclamad${ch.female ? 'a' : 'o'} segund${ch.female ? 'a reina' : 'o rey'} de ${f.name} (año ${this.year}).`);
    f.coKing = ch.id;
  };
  // la tetrarquía: a la muerte de un augusto, el imperio puede partirse
  const _succ = P.succession;
  P.succession = function (f, dead) {
    const tet = f.gov === 'tetrarquia' && f.cities.length >= 12;
    const res = _succ.call(this, f, dead);
    if (tet && f.alive && this.rng.chance(0.5)) {
      const heir = this.chars[f.ruler];
      const gens = (f.generals || []).map(id => this.chars[id]).filter(c => alive(c) && c.id !== f.ruler);
      if (heir && gens.length) {
        this.log(3, 'politica', ['Los tetrarcas no reconocen a ', this.rp(heir), ': ', this.rp(gens[0]), ' se alza con las provincias de su región.'], 'La tetrarquía funcionaba mientras vivía quien la inventó.');
        this.civilWar(f, heir, gens[0]);
      }
    }
    return res;
  };

  // ═════════ Estados títere
  P.makePuppet = function (D, A, why) {
    if (!D.alive || !A.alive || D === A || D.overlord >= 0) return false;
    D.overlord = A.id; D.subj = 'titere'; D.subjY = this.year;
    for (const o of this.factions) if (o.alive && o.overlord === D.id) o.overlord = A.id;
    const r = this.rng;
    const mirror = { popular: 'popular', regimen: 'regimen', republica: 'republica', federacion: 'republica', constitucional: 'constitucional', junta: 'junta' }[A.gov] || (GOV[D.gov].elective ? D.gov : 'republica');
    if (D.gov !== mirror) { D.gov = mirror; this.renameFaction(D); D.govHist.push({ y: this.year, g: mirror }); }
    // un gobierno colaboracionista
    const cul = this.cultures[D.culture];
    const prev = this.chars[D.ruler];
    if (prev && prev.died == null && prev.reignEnd == null) { prev.reignEnd = this.year; prev.deeds.push(`Fue depuest${prev.female ? 'a' : 'o'} cuando ${A.name} convirtió su país en un Estado títere (año ${this.year}).`); }
    const ch = this.newChar({ f: D, female: r.chance(0.25), born: this.year - r.int(35, 60), culture: cul, court: D.id, traits: [r.pick(['ambicioso', 'codicioso', 'cobarde', 'diplomatico'])], boost: 'dip' });
    ch.role = ch.female ? 'Colaboracionista' : 'Colaboracionista'; ch.how = 'titere'; ch.pred = prev ? prev.id : -1;
    ch.deeds.push(`Gobernó ${D.name} al dictado de ${A.name} (desde el año ${this.year}).`);
    D.termEnd = 1e9;
    this.setRuler(D, ch, true);
    const rl = this.getRel(D.id, A.id); rl.st = 'paz'; rl.op = Math.max(rl.op, 20);
    this.log(3, 'politica', [this.art(D, true), this.rf(D), ' se convierte en un Estado títere ', this.art(A) === 'el ' ? 'del ' : 'de la ', this.rf(A), ': ', this.rp(ch), ' gobierna al dictado de ', (this.cities[A.capital] ? this.rc(this.cities[A.capital]) : A.name), '.'], why || `Conserva su bandera y su nombre, pero sus leyes, su ejército y su política exterior se deciden en otra capital.`);
    return true;
  };
  const _endWar = P.endWar;
  P.endWar = function (war, outcome) {
    const A = this.factions[war.att[0]], D = this.factions[war.def[0]];
    const res = _endWar.call(this, war, outcome);
    if (outcome === 'A' && A && D && A.alive && D.alive && war.type !== 'civil' && war.type !== 'independencia' && war.type !== 'vasallo' && A.era >= 7 && A.overlord < 0 && D.cities.length <= Math.max(10, A.cities.length / 3) && D.subj !== 'titere' && this.rng.chance(D.overlord === A.id ? 1 : 0.4)) {
      if (D.overlord === A.id) { D.overlord = -1; D.subj = null; }
      this.makePuppet(D, A, `Tras la ${war.name}, ${A.name} no quiso anexionarse un país entero lleno de enemigos: le bastaba con mandar en él.`);
      if (war.result) war.result += ` ${D.name} queda como Estado títere.`;
    }
    return res;
  };
  // los títeres no se integran ni se rebelan como un vasallo: esperan su momento
  const _vs = P.vassalStep;
  P.vassalStep = function (f) {
    if (f.subj !== 'titere') return _vs.call(this, f);
    const o = this.factions[f.overlord], r = this.rng;
    if (!o || !o.alive) { f.overlord = -1; f.subj = null; return; }
    const p = 0.003 + (o.wars ? 0.006 : 0) + (o.decay || 0) * 0.02 + (o.era < 7 ? 0.05 : 0);
    if (r.chance(p)) {
      f.overlord = -1; f.subj = null;
      const why = o.wars ? `${o.name} estaba demasiado ocupado en otras guerras para sostener a sus títeres.` : 'La gente salió a la calle durante semanas. Esta vez, los tanques no llegaron.';
      this.log(3, 'politica', ['Revolución en ', this.art(f), this.rf(f), ': cae el gobierno títere y el país se libera ', this.art(o) === 'el ' ? 'del ' : 'de la ', this.rf(o), '.'], why);
      const ru = this.chars[f.ruler]; if (ru) { ru.deeds.push(`Huyó del país cuando cayó su gobierno (año ${this.year}).`); }
      this.changeGov(f, 'republica', 'event', 'Tras la caída del gobierno títere, se convocaron las primeras elecciones libres.'); this.electLeader(f);
    }
  };
  // en la era moderna los vasallos feudales sueñan con la libertad
  P.libertyStep = function () {
    const r = this.rng;
    for (const f of this.factions) {
      if (!f.alive || f.overlord < 0 || f.subj === 'titere' || f.subj === 'protectorado' || f.gov === 'virreinato') continue;
      const o = this.factions[f.overlord]; if (!o || !o.alive || f.era < 6) continue;
      const rl = this.getRel(f.id, o.id);
      rl.op -= f.culture !== o.culture ? 5 : 2;
      if (f.culture !== o.culture && rl.op < 0 && f.mil > o.mil * 0.25 && r.chance(0.04 + (o.wars ? 0.04 : 0))) {
        f.overlord = -1; f.subj = null;
        this.log(3, 'politica', ['Despierta la nación: ', this.art(f), this.rf(f), ' se levanta contra ', this.rf(o), ' y declara su independencia.'], `Los poetas habían escrito en su propia lengua, los maestros habían enseñado su propia historia, y una generación entera creció pensando que no le debía nada a ${o.name}.`);
        this.startWar([f], [o], 'vasallo', { cause: { k: 'libertad', why: `${f.name} quería ser libre.` } });
      }
    }
  };

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    this.oddGovStep();
    if (this.year % 10 === 6) this.libertyStep();
  };
})();
