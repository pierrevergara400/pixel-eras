// PIXEL ERAS · fase 7: lenguas y dialectos, formas de Estado de la historia y grandes conquistadores
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  const P = PX.Sim.prototype, GOV = PX.GOV, Lang = PX.Lang;
  const has = (a, x) => a.indexOf(x) >= 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const sum = (g, k) => g.reduce((s, c) => s + c[k], 0);
  const push = (m, k, v) => { let a = m.get(k); if (!a) m.set(k, a = []); a.push(v); };

  // ═════════════════════════ LENGUAS
  const LEX = ['rey', 'agua', 'pan', 'madre', 'dios', 'mar', 'guerra', 'hogar'];
  PX.LEX = LEX;
  const hf = (n, k) => { let x = (n * 2654435761 + k * 40503) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; return (x >>> 0) / 4294967296; };
  // nombre de la lengua: «el eaithés», «el uuzano»
  PX.tongueAdj = u => {
    const b = u.name.toLowerCase(), h = (PX.hashStr ? PX.hashStr(b) : b.length) % 4;
    if (/[aeiou]$/.test(b)) return b.slice(0, -1) + ['ano', 'és', 'io', 'ino'][h];
    return b + ['és', 'ano', 'i', 'io'][h];
  };
  PX.tongueName = u => { const a = PX.tongueAdj(u); return a.charAt(0).toUpperCase() + a.slice(1); };
  // vocabulario: las lenguas hijas heredan palabras transformadas (cognados)
  PX.lexOf = function (s, u, store = true) {
    if (u.lex) return u.lex;
    const p = u.parent >= 0 ? s.cultures[u.parent] : null;
    const r = new PX.Rand(u.id * 7919 + 13);
    const lex = {};
    if (p && p.lang && p.lang.C.length === u.lang.C.length) { const pl = PX.lexOf(s, p, store); for (const k of LEX) lex[k] = Lang.shift(pl[k], p.lang, u.lang); }
    else for (const k of LEX) lex[k] = Lang.word(u.lang, r, 1, 2).toLowerCase();
    if (store) u.lex = lex;
    return lex;
  };
  // colores de la capa Idioma: las lenguas hermanas comparten tono
  function rgb2hsl(c) {
    const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  }
  PX.langHsl = function (s, u) {
    const M = s._lhsl || (s._lhsl = new Map());
    let v = M.get(u.id); if (v) return v;
    const p = u.parent >= 0 ? s.cultures[u.parent] : null;
    if (!p) { const h = rgb2hsl(u.color); v = [h[0], clamp(h[1], 0.5, 0.75), clamp(h[2], 0.42, 0.56)]; }
    else {
      const ph = PX.langHsl(s, p), d = u.dialect ? 9 : 16 + hf(u.id, 2) * 22;
      v = [(ph[0] + (hf(u.id, 1) < 0.5 ? -d : d) + 360) % 360, clamp(ph[1] + (hf(u.id, 3) - 0.5) * 0.15, 0.4, 0.8), clamp(ph[2] + (hf(u.id, 4) - 0.5) * 0.16, 0.36, 0.62)];
    }
    M.set(u.id, v); return v;
  };
  PX.langColor = function (s, u) {
    const M = s._lcol || (s._lcol = new Map());
    let v = M.get(u.id); if (v) return v;
    const h = PX.langHsl(s, u); v = PX.hsl2rgb(h[0], h[1], h[2]);
    M.set(u.id, v); return v;
  };
  PX.langCss = (s, u) => { const c = PX.langColor(s, u); return `rgb(${c[0]},${c[1]},${c[2]})`; };

  P.rt = function (u, cap) { return { k: 'u', id: u.id, n: (cap ? PX.tongueName(u) : PX.tongueAdj(u)) }; };

  P.langStep = function () {
    const r = this.rng, y = this.year;
    if (y % 10 !== 3) return;
    // los dialectos maduran hasta ser lenguas
    for (const u of this.cultures) if (u.alive && u.dialect && y - u.founded >= 130 && u.cities > 0 && r.chance(0.13)) this.promoteDialect(u);
    let budget = 2;
    for (const u of this.cultures) {
      if (budget <= 0) break;
      if (!u.alive || u.cities < 2 || y - (u.lastSplit || u.founded) < 90) continue;
      const byLand = new Map(), byFac = new Map();
      for (const c of this.cities) if (c.alive && c.culture === u.id) { push(byLand, c.land, c); push(byFac, c.faction, c); }
      // 1) al otro lado del mar
      if (byLand.size >= 2) {
        const arr = [...byLand.values()].sort((a, b) => sum(b, 'pop') - sum(a, 'pop'));
        let done = false;
        for (const g of arr.slice(1)) {
          const age = y - Math.min(...g.map(c => c.cultureSince || c.founded));
          if (age < 120 || sum(g, 'pop') < 180) continue;
          const contact = g.some(c => this.routes && this.routes.some(rt => (rt.a === c.id || rt.b === c.id) && this.cities[rt.a === c.id ? rt.b : rt.a].culture === u.id));
          if (r.chance(contact ? 0.015 : 0.045)) { this.newTongue(u, g, 'mar', age); done = true; break; }
        }
        if (done) { budget--; continue; }
      }
      // 2) un Estado cerrado al mundo
      let done = false;
      for (const [fid, g] of byFac) {
        const f = this.factions[fid];
        if (f.closed > y && y - f.closedY > 60 && g.length < u.cities && r.chance(0.12)) { this.newTongue(u, g, 'aislamiento', y - f.closedY); done = true; break; }
      }
      if (done) { budget--; continue; }
      // 3) fronteras: los súbditos de otro Estado acaban hablando distinto
      if (byFac.size >= 2) {
        const sep = u.sep || (u.sep = {});
        const arr = [...byFac.entries()].sort((a, b) => sum(b[1], 'pop') - sum(a[1], 'pop'));
        const core = arr[0][0];
        for (const k in sep) if (!byFac.has(+k) || +k === core) delete sep[k];
        for (const [fid, g] of arr.slice(1)) {
          if (g.length < 2) continue;
          if (sep[fid] == null) { sep[fid] = y; continue; }
          const age = y - sep[fid];
          if (age < 120 || sum(g, 'pop') < 220) continue;
          if (r.chance(0.07)) { this.newTongue(u, g, 'frontera', age, this.factions[fid]); delete sep[fid]; done = true; break; }
        }
        if (done) { budget--; continue; }
      }
      // 4) la distancia: un pueblo muy extendido acaba con hablas regionales
      if (u.cities >= 9 && r.chance(0.03)) {
        const all = [...byLand.values()].sort((a, b) => b.length - a.length)[0];
        const seat = this.cities[u.origin] && this.cities[u.origin].alive && this.cities[u.origin].culture === u.id ? this.cities[u.origin] : all.reduce((a, b) => (b.pop > a.pop ? b : a));
        const far = all.filter(c => Math.hypot(c.x - seat.x, c.y - seat.y) > 38);
        if (far.length >= 3 && far.length <= all.length * 0.5) { this.newTongue(u, far, 'lejania', 0); budget--; }
      }
    }
  };

  P.newTongue = function (u, g, why, age, fac) {
    const r = this.rng, y = this.year;
    const seat = g.reduce((a, b) => (b.pop > a.pop ? b : a));
    const plex = PX.lexOf(this, u);
    const nu = this.newCulture(u, seat);
    const dial = why === 'frontera' || why === 'lejania';
    if (nu.lang.C.length !== u.lang.C.length) nu.lang = Lang.mutate(u.lang, r);
    if (!dial) nu.lang = Lang.mutate(nu.lang, r);
    nu.name = this.uniqueName(() => Lang.word(nu.lang, r, 1, 2));
    nu.dialect = dial; nu.tongueY = y; nu.splitWhy = why;
    nu.lex = {}; for (const k of LEX) nu.lex[k] = r.chance(dial ? 0.08 : 0.2) ? Lang.word(nu.lang, r, 1, 2).toLowerCase() : Lang.shift(plex[k], u.lang, nu.lang);
    this._lhsl && this._lhsl.delete(nu.id); this._lcol && this._lcol.delete(nu.id);
    if (nu.ethos && u.ethos) for (const k in nu.ethos) nu.ethos[k] = clamp(nu.ethos[k] + r.range(-0.25, 0.25), -1, 1);
    for (const c of g) { c.culture = nu.id; c.cultureSince = y; }
    for (const fid of new Set(g.map(c => c.faction))) { const f = this.factions[fid]; if (f.culture === u.id && (has(g, this.cities[f.capital]) || f.cities.every(id => this.cities[id].culture === nu.id || !this.cities[id].alive))) f.culture = nu.id; }
    u.lastSplit = y; nu.lastSplit = y;
    (this.tongues || (this.tongues = [])).push({ id: nu.id, from: u.id, y, why });
    const isl = this.geoOf && this.geoOf.isl[seat.i] >= 0 ? this.geo[this.geoOf.isl[seat.i]] : null;
    const where = isl && isl.name && why === 'mar' ? [...this.gp('en', isl)] : ['en ', this.rc(seat)];
    const cmp = k => `«${plex[k]}» → «${nu.lex[k]}»`;
    const ex = `${cmp('rey')} (rey), ${cmp('agua')} (agua)`;
    if (why === 'mar') this.log(3, 'cultura', ['Separados de los ', this.ru(u), ' por el mar durante ', String(age), ' años, los colonos ', ...where, ' hablan ya una lengua propia: nace el ', this.rt(nu), '.'], `Sus antepasados no entenderían ni una palabra. Así ha cambiado el habla: ${ex}.`);
    else if (why === 'aislamiento') this.log(3, 'cultura', ['Siglos de aislamiento ', ...where, ' han hecho de su habla una lengua distinta: nace el ', this.rt(nu), '.'], `Cerrados al mundo, nadie les corregía; hoy los ${u.name} los llaman «los que hablan raro». ${ex}.`);
    else if (why === 'frontera') this.log(2, 'cultura', ['Tras ', String(age), ' años bajo ', fac ? this.rf(fac) : 'otro señor', ', los ', this.ru(u), ' de ', this.rc(seat), ' hablan un dialecto propio: el ', this.rt(nu), '.'], `La frontera los separó de sus hermanos: otras leyes, otras escuelas, otros acentos. Ya dicen ${ex}.`);
    else this.log(2, 'cultura', ['En las tierras lejanas de los ', this.ru(u), ', en torno a ', this.rc(seat), ', nace un dialecto propio: el ', this.rt(nu), '.'], `A tantas jornadas de camino de su cuna, el habla fue cambiando poco a poco: ${ex}.`);
    return nu;
  };

  P.promoteDialect = function (u) {
    const r = this.rng;
    const p = this.cultures[u.parent];
    const old = u.lang; u.lang = Lang.mutate(u.lang, r);
    const lex = PX.lexOf(this, u); for (const k of LEX) lex[k] = Lang.shift(lex[k], old, u.lang);
    u.dialect = false; u.langY = this.year;
    this._lhsl && this._lhsl.clear(); this._lcol && this._lcol.clear();
    const pl = p ? PX.lexOf(this, p) : null;
    this.log(3, 'cultura', ['El ', this.rt(u), ' ya no es un dialecto', p ? [' del ', this.rt(p)] : '', ': es una lengua propia, con escritura, poetas y gramática.'].flat(),
      pl ? `Un ${p.name} y un ${u.name} ya no se entienden: donde uno dice «${pl.mar}» (mar) el otro dice «${lex.mar}», y «${pl.dios}» (dios) se ha vuelto «${lex.dios}».` : 'Los escribas fijaron por fin sus palabras en los libros.');
  };

  // ═════════════════════════ FORMAS DE ESTADO
  Object.assign(GOV, {
    polis: { n: 'Ciudad-Estado', rank: 2, t: ['Arconte', 'Arconta'], fmt: n => 'Polis de ' + n, art: 'la', elective: true, term: [1, 4], keep: true, d: 'Una sola ciudad libre que se gobierna a sí misma: sus ciudadanos eligen magistrados cada pocos años.' },
    tirania: { n: 'Tiranía', rank: 2, t: ['Tirano', 'Tirana'], fmt: n => 'Tiranía de ' + n, art: 'la', keep: true, d: 'Un hombre fuerte se ha adueñado de una ciudad libre, por la fuerza o con el favor de la plebe.' },
    liga: { n: 'Liga', rank: 3, t: ['Síndico Mayor', 'Síndica Mayor'], fmt: n => 'Liga de ' + n, art: 'la', elective: true, term: [6, 12], keep: true, d: 'Ciudades mercantes unidas por un mismo tratado: comparten flota, leyes y monopolios.' },
    califato: { n: 'Califato', rank: 4, t: ['Califa', 'Califa'], fmt: n => 'Califato de ' + n, art: 'el', keep: true, warB: 1.3, d: 'El soberano es a la vez cabeza de la fe y del Estado: sus guerras son guerras santas.' },
    taifa: { n: 'Taifa', rank: 2, t: ['Rey de Taifa', 'Reina de Taifa'], fmt: n => 'Taifa de ' + n, art: 'la', keep: true, d: 'Uno de los pequeños reinos nacidos de las ruinas de un califato: ricos, cultos y siempre en guerra entre sí.' },
    orden: { n: 'Orden militar', rank: 2, t: ['Gran Maestre', 'Gran Maestra'], fmt: n => 'Orden de ' + n, art: 'la', elective: true, celibate: true, keep: true, milB: 1.4, warB: 1.8, d: 'Monjes guerreros que juraron defender la fe con la espada y gobiernan las tierras que ganaron (+40% militar).' },
    protectorado: { n: 'Protectorado', rank: 3, t: ['Lord Protector', 'Lady Protectora'], fmt: n => 'Protectorado de ' + n, art: 'el', keep: true, milB: 1.15, d: 'Tras derribar al rey, un caudillo del ejército gobierna en nombre de la república… sin convocar elecciones.' },
    junta: { n: 'Junta militar', rank: 3, t: ['General Presidente', 'Generala Presidenta'], fmt: n => 'Junta Militar de ' + n, art: 'la', elective: true, keep: true, milB: 1.2, warB: 1.3, d: 'Los generales han dado un golpe de Estado y gobiernan por decreto.' },
    constitucional: { n: 'Monarquía constitucional', rank: 3, t: ['Rey', 'Reina'], fmt: n => 'Monarquía de ' + n, art: 'la', keep: true, d: 'El rey reina pero no gobierna: un parlamento elegido hace las leyes.' },
    federacion: { n: 'Federación', rank: 4, t: ['Presidente', 'Presidenta'], fmt: n => 'Federación de ' + n, art: 'la', elective: true, term: [4, 8], keep: true, d: 'Muchos territorios y pueblos con gobiernos propios, unidos bajo una constitución común.' },
    regimen: { n: 'Dictadura', rank: 3, t: ['Líder Supremo', 'Líder Suprema'], fmt: n => 'Estado Nacional de ' + n, art: 'el', keep: true, milB: 1.25, warB: 1.6, d: 'Un dictador gobierna con mano de hierro en nombre de la nación.' },
    virreinato: { n: 'Virreinato', rank: 3, t: ['Virrey', 'Virreina'], fmt: n => 'Virreinato de ' + n, art: 'el', elective: true, keep: true, d: 'Colonias de ultramar gobernadas en nombre de un monarca lejano, que nombra a cada virrey.' },
    pirata: { n: 'República pirata', rank: 1, t: ['Capitán', 'Capitana'], fmt: n => 'República Pirata de ' + n, art: 'la', elective: true, keep: true, warB: 1.5, d: 'Corsarios y desertores que eligen a su capitán y viven de asaltar las rutas comerciales.' },
  });
  GOV.republica.term = [4, 10];
  GOV.horda.milB = 1.4;
  GOV.hegemonia.d = 'Un imperio que ha sometido a otros imperios: el poder supremo de su tiempo. Cuando cae, arrastra al mundo entero.';

  // los gobiernos especiales no cambian de rango por tamaño
  const _upd = P.updateGov;
  P.updateGov = function (f) {
    const G = GOV[f.gov];
    if (!G.keep) return _upd.call(this, f);
    const n = f.cities.length;
    if (f.gov === 'califato' && n < 5) this.changeGov(f, 'reino', 'down');
    else if (f.gov === 'taifa' && n >= 7) this.changeGov(f, 'reino', 'event', `Las demás taifas habían caído una tras otra: ${f.baseName} era ya un reino de verdad.`);
    else if (f.gov === 'polis' && n >= 4) this.changeGov(f, 'republica', 'event', `La ciudad libre había sometido a ${n - 1} ciudades vecinas: ya no era una polis, sino una república con súbditos.`);
    else if (f.gov === 'tirania' && n >= 5) this.changeGov(f, 'principado', 'event', 'El tirano ya no gobernaba una ciudad, sino un pequeño Estado: se hizo coronar príncipe.');
  };

  // elección y nombramiento según el tipo de Estado
  const _elect = P.electLeader;
  const ELECT = {
    polis: ['es elegid@ ', 'por la asamblea de ciudadanos', [], 'ste'],
    liga: ['es elegid@ ', 'por la dieta de las ciudades', ['codicioso'], 'ste'],
    orden: ['es elegid@ ', 'por el capítulo de caballeros', ['valiente', 'piadoso'], 'mar'],
    junta: ['es nombrad@ ', 'por los generales', ['cruel', 'estratega', 'ambicioso'], 'mar'],
    virreinato: ['es nombrad@ ', 'por la corona de ultramar', [], 'ste'],
    pirata: ['es elegid@ ', 'por la tripulación', ['valiente', 'cruel', 'ambicioso'], 'mar'],
    federacion: ['es elegid@ ', 'en las urnas', ['carismatico', 'diplomatico'], 'dip'],
  };
  P.electLeader = function (f) {
    const E = ELECT[f.gov];
    if (!E) return _elect.call(this, f);
    const r = this.rng, cul = this.cultures[f.culture];
    const prev = this.chars[f.ruler];
    if (prev && prev.died == null && prev.reignEnd == null) prev.reignEnd = this.year;
    let house = null;
    if (!GOV[f.gov].celibate) { if (f.nobles.length && r.chance(0.6)) house = this.houses[r.pick(f.nobles)]; if (!house) house = this.newHouse(f, cul, null, true); }
    const fem = r.chance(f.gov === 'orden' ? 0.05 : f.era >= 7 ? 0.35 : 0.15);
    const ch = this.newChar({ f, house, female: fem, born: this.year - r.int(f.gov === 'pirata' ? 25 : 35, f.gov === 'pirata' ? 45 : 62), culture: cul, court: f.id, traits: E[2].length && r.chance(0.7) ? [r.pick(E[2])] : [], boost: E[3] });
    if (house && house.founder < 0) house.founder = ch.id;
    if (f.gov === 'orden') ch.role = fem ? 'Caballera' : 'Caballero';
    ch.how = 'eleccion'; ch.pred = prev ? prev.id : -1;
    const T = GOV[f.gov].term;
    f.termEnd = T ? this.year + r.int(T[0], T[1]) : 1e9;
    if (GOV[f.gov].celibate) f.house = -1;
    this.setRuler(f, ch, true);
    const v = E[0].replace('@', ch.female ? 'a' : 'o');
    this.log(1, 'politica', [this.rp(ch), house ? [' de la ', this.rh(house)] : '', ` ${v}${this.titleOf(ch)} de `, this.art(f), this.rf(f), ` ${E[1]}.`].flat());
  };

  // un nuevo Estado separado de otro, con su propio gobierno
  P.spawnState = function (parent, group, gov, o) {
    const r = this.rng;
    const seat = o.seat || group.reduce((a, b) => (b.pop > a.pop ? b : a));
    const cul = this.cultures[seat.culture], rel = this.religions[o.religion != null ? o.religion : seat.religion];
    const nf = this.newFaction({ culture: cul, religion: rel, baseName: o.baseName || seat.name, era: parent.era, tp: parent.tp * 0.95, parent: parent.id, origin: o.origin || gov });
    for (const g of group) { if (g.faction !== nf.id) { const o2 = this.factions[g.faction]; g.faction = nf.id; g.owners.push(nf.id); if (o2.capital === g.id) o2.capital = -1; } g.stability = Math.max(g.stability, 0.6); g.conquered = this.year - 30; g.lastRevolt = this.year; }
    nf.capital = seat.id; nf.cities = group.map(g => g.id); nf.pop = sum(group, 'pop');
    for (const o2 of this.factions) if (o2.alive && o2 !== nf) o2.cities = o2.cities.filter(id => this.cities[id].faction === o2.id);
    nf.gov = gov; this.renameFaction(nf);
    nf.gold = Math.round((parent.gold || 0) * group.length / Math.max(1, parent.cities.length + group.length));
    this.markCityOwnershipChanged();
    if (GOV[gov].elective) this.electLeader(nf);
    else {
      const house = this.newHouse(nf, cul, null);
      const ch = o.leader || this.newChar({ f: nf, house, female: r.chance(this.femaleChance(cul) * 0.7), born: this.year - r.int(28, 50), culture: cul, court: nf.id, city: seat, traits: o.traits ? [r.pick(o.traits)] : [], boost: o.boost || 'mar' });
      if (o.leader) { ch.house = house.id; house.members && house.members.push(ch.id); }
      house.founder = ch.id; ch.how = o.how || 'rebelion';
      this.setRuler(nf, ch, true);
      if (this.addFamily) this.addFamily(nf, ch);
    }
    return nf;
  };

  const avgStab = function (s, f) { if (s.avgStab) return s.avgStab(f); let t = 0, n = 0; for (const id of f.cities) { t += s.cities[id].stability; n++; } return n ? t / n : 1; };
  const coastal = (s, c) => { const w = s.w, W = w.W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const x = c.x + dx, y = c.y + dy; if (x >= 0 && y >= 0 && x < W && y < w.H && w.elev[y * W + x] < w.SL) return true; } return false; };

  P.govStep = function () {
    const r = this.rng, y = this.year;
    let tot = 0; for (const c of this.cities) if (c.alive) tot++;
    for (const f of this.factions) {
      if (!f.alive || !f.cities.length || !this.cities[f.capital]) continue;
      // Estados recién nacidos de un califato: taifas
      if (f.founded === y && f.parent >= 0 && this.factions[f.parent].gov === 'califato' && !GOV[f.gov].elective && f.cities.length <= 6 && f.gov !== 'taifa') { f.gov = 'taifa'; this.renameFaction(f); f.govHist.push({ y, g: 'taifa' }); }
      if ((y + f.id) % 5) continue;
      const G = GOV[f.gov], n = f.cities.length, ru = this.chars[f.ruler], cul = this.cultures[f.culture];
      const rel = this.religions[f.religion], st = avgStab(this, f);
      const fmtR = () => (ru ? ru.name : 'el soberano');
      // ciudad libre
      if (n === 1 && f.era >= 2 && f.era <= 5 && (f.gov === 'jefatura' || f.gov === 'principado' || f.gov === 'tribu') && f.pop > 350 && !has(cul.traditions, 'nomadas')) {
        let p = 0.03; if (has(cul.traditions, 'consejo') || has(cul.traditions, 'escribas') || has(cul.traditions, 'mercaderes')) p *= 2.5;
        if (r.chance(p)) { if (ru && ru.died == null) ru.deeds.push(`Fue expulsad${ru.female ? 'a' : 'o'} por sus propios ciudadanos (año ${y}).`); this.changeGov(f, 'polis', 'event', `Los ciudadanos de ${f.baseName} se reunieron en la plaza y votaron expulsar a ${fmtR()}: desde entonces la ciudad elige a sus magistrados.`); f.house = -1; this.electLeader(f); continue; }
      }
      // un tirano se adueña de la ciudad libre
      if ((f.gov === 'polis' || (f.gov === 'republica' && n <= 3)) && f.era <= 5 && (st < 0.8 || f.wars) && r.chance(0.035)) {
        const house = this.newHouse(f, cul, null);
        const ty = this.newChar({ f, house, female: r.chance(0.1), born: y - r.int(30, 48), culture: cul, court: f.id, traits: [r.pick(['ambicioso', 'carismatico', 'cruel'])], boost: 'mar' });
        house.founder = ty.id; ty.how = 'usurpacion'; ty.pred = ru ? ru.id : -1;
        const old = f.gov; this.changeGov(f, 'tirania', 'event', f.wars ? `En plena guerra, ${ty.name} se presentó como el único capaz de salvar la ciudad; la asamblea le dio poderes extraordinarios y nunca los devolvió.` : `${ty.name}, con una guardia armada y el favor de los pobres, se adueñó de la acrópolis. La ${GOV[old].n.toLowerCase()} había muerto.`);
        this.setRuler(f, ty); f.house = house.id; f.termEnd = 0;
        ty.deeds.push(`Se hizo con el poder en ${f.baseName} (año ${y}).`);
        continue;
      }
      // las repúblicas mercantes forman una liga
      if (f.gov === 'mercante' && n >= 5 && f.era >= 3 && f.era <= 6 && f.cities.filter(id => coastal(this, this.cities[id])).length >= 4 && r.chance(0.03)) {
        this.changeGov(f, 'liga', 'event', `Los puertos de ${f.baseName} firmaron un tratado: una sola flota, una sola moneda y el monopolio de las rutas del norte. Había nacido una liga.`); continue;
      }
      if (f.gov === 'liga') {
        for (const nid of f.neighbors) {
          const g = this.factions[nid];
          if (!g || !g.alive || g.cities.length > 3 || !(g.gov === 'polis' || g.gov === 'mercante' || g.gov === 'republica')) continue;
          const rl = this.getRel(f.id, g.id);
          if (rl.st !== 'guerra' && rl.op > 25 && r.chance(0.06)) {
            const gn = { k: 'f', id: g.id, n: g.name };
            for (const id of g.cities.slice()) this.transferCity(this.cities[id], f, true);
            g.merged = f.id;
            this.log(2, 'diplomacia', [gn, ' ingresa en ', this.art(f), this.rf(f), '.'], 'Sus mercaderes ganaban más dentro de la liga que fuera de ella.');
            this.territoryDirty = true;
            break;
          }
        }
      }
      // califato: el soberano que custodia la ciudad santa
      if ((f.gov === 'imperio' || f.gov === 'teocracia') && n >= 8 && f.era >= 2 && f.era <= 5 && !rel.folk && rel.holy >= 0 && this.cities[rel.holy] && this.cities[rel.holy].faction === f.id && (f.gov === 'teocracia' || (ru && (has(ru.traits, 'piadoso') || has(ru.traits, 'zelote')) ) || has(rel.tenets, 'guerra_santa')) && r.chance(0.05)) {
        const holy = this.cities[rel.holy];
        if (f.gov === 'teocracia' && ru) { const house = this.newHouse(f, cul, null); ru.house = house.id; house.founder = ru.id; f.house = house.id; f.termEnd = 0; }
        this.changeGov(f, 'califato', 'event', `Señor de ${holy.name}, la ciudad santa de ${this.relArt(rel)}${rel.name}, ${fmtR()} se proclamó sucesor del profeta y cabeza de todos los fieles. Desde entonces sus guerras son guerras de fe.`);
        continue;
      }
      // revolución militar contra el rey
      if ((f.gov === 'reino' || f.gov === 'imperio') && f.era >= 4 && f.era <= 5 && n >= 4 && (st < 0.6 || (f.wars && st < 0.85)) && r.chance(f.wars ? 0.012 : 0.004)) {
        const house = this.newHouse(f, cul, null);
        const lp = this.newChar({ f, house, female: r.chance(0.06), born: y - r.int(35, 55), culture: cul, court: f.id, traits: [r.pick(['estratega', 'piadoso', 'ambicioso', 'justo'])], boost: 'mar' });
        house.founder = lp.id; lp.how = 'usurpacion'; lp.pred = ru ? ru.id : -1;
        f.oldHouse = f.house;
        this.changeGov(f, 'protectorado', 'event', `El Parlamento se alzó contra ${fmtR()}; su ejército, mandado por ${lp.name}, ganó la guerra. La monarquía fue abolida, pero ${lp.name} no convocó elecciones: gobernó como Protector.`);
        if (ru && ru.died == null) { ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por el ejército del Parlamento (año ${y}).`); f.ruler = -1; ru.reignEnd = y; if (r.chance(0.5)) this.kill(ru, 'ejecutado'); }
        this.setRuler(f, lp); f.house = house.id; f.termEnd = 0;
        lp.deeds.push(`Derrocó a la monarquía y gobernó como Protector (año ${y}).`);
        continue;
      }
      // monarquía constitucional en lugar de revolución
      if ((f.gov === 'reino' || f.gov === 'imperio') && f.era >= 5 && (f.ideo === 'liberalismo' || (f.ideo && f.era >= 7)) && r.chance(0.05)) {
        this.changeGov(f, 'constitucional', 'event', `Para no perder la corona, ${fmtR()} juró una constitución: desde entonces un parlamento elegido hace las leyes y el monarca solo reina.`); continue;
      }
      // federación
      if (f.gov === 'republica' && n >= 16 && f.era >= 5 && new Set(f.cities.map(id => this.cities[id].culture)).size >= 3 && r.chance(0.025)) {
        this.changeGov(f, 'federacion', 'event', `Para que ${new Set(f.cities.map(id => this.cities[id].culture)).size} pueblos distintos convivieran sin guerras, la república se refundó como federación: cada territorio con su gobierno, todos bajo una misma constitución.`); continue;
      }
      // golpe militar
      if ((f.gov === 'republica' || f.gov === 'popular' || f.gov === 'federacion' || f.gov === 'constitucional') && f.era >= 5 && (st < 0.6 || (f.wars && st < 0.85)) && r.chance(f.wars ? 0.014 : 0.006)) {
        const old = f.gov;
        f.juntaEnd = y + r.int(12, 40);
        this.changeGov(f, 'junta', 'event', `Con el país ${f.wars ? 'perdiendo la guerra' : 'sumido en el caos'}, ${f.era >= 7 ? 'los tanques salieron a las calles' : 'los regimientos ocuparon la capital'}. Los generales disolvieron ${old === 'constitucional' ? 'el parlamento' : 'la asamblea'} «para salvar la patria».`);
        f.house = -1; this.electLeader(f); continue;
      }
      if (f.gov === 'junta' && y >= (f.juntaEnd || 0) && !f.wars) {
        this.changeGov(f, 'republica', 'event', 'Desprestigiados y sin dinero, los generales pactaron su salida: se convocaron elecciones libres por primera vez en una generación.');
        this.electLeader(f); continue;
      }
      // dictadura nacionalista
      if ((f.gov === 'republica' || f.gov === 'constitucional' || f.gov === 'reino') && f.era >= 6 && f.ideo === 'nacionalismo' && st < 0.92 && r.chance(0.02)) {
        const house = this.newHouse(f, cul, null);
        const d = this.newChar({ f, house, female: r.chance(0.08), born: y - r.int(35, 50), culture: cul, court: f.id, traits: [r.pick(['carismatico', 'cruel', 'ambicioso', 'paranoico'])], boost: 'dip' });
        house.founder = d.id; d.how = 'usurpacion'; d.pred = ru ? ru.id : -1;
        this.changeGov(f, 'regimen', 'event', `${d.name} llegó al poder prometiendo devolver a ${f.baseName} su grandeza. Prohibió los partidos, llenó las plazas de banderas y las cárceles de opositores.`);
        this.setRuler(f, d); f.house = house.id; f.termEnd = 0;
        continue;
      }
      // virreinato: las colonias de ultramar de un imperio
      if (!G.elective && G.rank >= 3 && f.era >= 3 && f.era <= 5 && n >= 8 && r.chance(0.035)) {
        const cap = this.cities[f.capital];
        const by = new Map(); for (const id of f.cities) { const c = this.cities[id]; if (c.land !== cap.land && id !== f.capital) push(by, c.land, c); }
        const g = [...by.values()].sort((a, b) => b.length - a.length)[0];
        if (g && g.length >= 3 && g.length <= n * 0.45) {
          const vf = this.spawnState(f, g, 'virreinato', { origin: 'virreinato' });
          vf.overlord = f.id;
          const rl = this.getRel(f.id, vf.id); rl.op = 40; rl.st = 'paz';
          const isl = this.geoOf && this.geoOf.isl[vf.capital >= 0 ? this.cities[vf.capital].i : 0] >= 0 ? this.geo[this.geoOf.isl[this.cities[vf.capital].i]] : null;
          this.log(3, 'politica', [this.art(f, true), this.rf(f), ' organiza sus colonias de ultramar como ', this.art(vf), this.rf(vf), ', gobernado por un virrey.'], `Las ${g.length} ciudades ${isl && isl.name ? 'de ' + isl.name : 'del otro lado del mar'} quedaban a semanas de navegación: hacía falta alguien que gobernara allí en nombre de la corona.`);
          continue;
        }
      }
      // una república pirata en una isla lejana
      if (f.era >= 3 && f.era <= 5 && n >= 4 && st < 0.6 && r.chance(0.02)) {
        const cap = this.cities[f.capital];
        const cand = f.cities.map(id => this.cities[id]).filter(c => c.land !== cap.land && c.stability < 0.55 && coastal(this, c) && this.w.landSize && this.w.landSize[c.land] < 260);
        if (cand.length) {
          const c = r.pick(cand);
          const pf = this.spawnState(f, [c], 'pirata', { origin: 'piratas' });
          this.log(3, 'politica', ['Marineros amotinados y desertores se adueñan de ', this.rc(c), ' y fundan ', this.art(pf), this.rf(pf), '.'], `Abandonada por ${f.name}, la isla se llenó de contrabandistas. Pronto ninguna flota mercante se atrevería a navegar cerca sin pagar.`);
          if (r.chance(0.6)) this.startWar([f], [pf], 'independencia');
          continue;
        }
      }
    }
    // los piratas viven de las rutas
    if (y % 2 === 0) for (const pf of this.factions) {
      if (!pf.alive || pf.gov !== 'pirata') continue;
      for (const nid of pf.neighbors) { const g = this.factions[nid]; if (!g || !g.alive || !g.income) continue; const t = Math.min(g.gold * 0.04, g.income * 0.3); g.gold -= t; pf.gold += t; }
    }
  };

  // órdenes militares: nacen de las guerras santas
  P.orderStep = function () {
    const r = this.rng, y = this.year;
    for (const w of this.wars) {
      if (!w.active || w.type !== 'santa' || y - w.start < 2 || !r.chance(0.04)) continue;
      const A = this.factions[w.att[0]];
      if (!A || !A.alive || A.era < 2 || A.era > 5 || A.cities.length < 5) continue;
      const cap = this.cities[A.capital];
      const taken = cap ? A.cities.map(id => this.cities[id]).filter(c => c.conquered >= w.start && c.id !== A.capital && Math.hypot(c.x - cap.x, c.y - cap.y) > 8) : [];
      if (!taken.length) continue;
      const seat = taken.reduce((a, b) => (b.pop > a.pop ? b : a));
      const g = [seat].concat(taken.filter(c => c !== seat && Math.hypot(c.x - seat.x, c.y - seat.y) < 9).slice(0, 2));
      const rel = this.religions[A.religion];
      const L = this.cultures[A.culture].lang;
      const base = r.pick(['la Espada', 'el Templo', 'la Llama', 'la Cruz Roja', 'el Sepulcro', 'la Estrella', 'el Escudo']) + ' de ' + (rel.name.split(' ').pop());
      const nf = this.spawnState(A, g, 'orden', { origin: 'orden', religion: A.religion, baseName: base });
      nf.culture = A.culture;
      const rl = this.getRel(A.id, nf.id); rl.op = 60; rl.st = 'alianza';
      for (const ww of this.wars) if (ww === w) { ww.att.push(nf.id); nf.wars = (nf.wars || 0) + 1; }
      this.log(3, 'religion', ['Los caballeros que tomaron ', this.rc(seat), ' en la ', { k: 'w', id: w.id, n: w.name }, ' fundan ', this.art(nf), this.rf(nf), ': monjes guerreros al servicio de ', this.relArt(rel), this.rr(rel), '.'], `Juraron pobreza, castidad y obediencia… y guerra perpetua contra los infieles. ${A.name} les cedió las tierras ganadas para que las defendieran.`);
    }
  };

  // sucesiones especiales: tiranos, protectores, dictadores, conquistadores
  const _succ = P.succession;
  P.succession = function (f, dead) {
    if (!f.alive) return _succ.call(this, f, dead);
    const r = this.rng, y = this.year;
    if (f.gov === 'tirania' && r.chance(0.5)) {
      this.changeGov(f, f.cities.length <= 1 ? 'polis' : 'republica', 'event', `Muerto el tirano ${dead ? dead.name : ''}, los ciudadanos derribaron su estatua y nadie quiso jurar lealtad a su hijo: la ciudad volvía a ser libre.`); f.house = -1; this.electLeader(f); return;
    }
    if (f.gov === 'protectorado') {
      const oh = this.houses[f.oldHouse];
      const heirs = oh ? this.living.map(id => this.chars[id]).filter(c => c.house === oh.id && c.died == null && this.age(c) >= 16) : [];
      if (heirs.length && r.chance(0.55)) {
        const k = heirs.sort((a, b) => a.born - b.born)[0];
        this.changeGov(f, 'reino', 'event', `Sin el Protector, el país estaba agotado de guerras y puritanismo. El Parlamento llamó del exilio a ${k.name}, de la vieja ${oh.name}: la Restauración.`);
        k.how = 'restauracion'; k.pred = dead ? dead.id : -1; this.setRuler(f, k); f.house = oh.id; return;
      }
      this.changeGov(f, 'republica', 'event', 'El hijo del Protector no tenía ni su talento ni su ejército: el Parlamento proclamó por fin una verdadera república.');
      f.house = -1; this.electLeader(f); return;
    }
    if (f.gov === 'regimen' && r.chance(0.6)) {
      this.changeGov(f, 'republica', 'event', `La muerte de ${dead ? dead.name : 'el dictador'} dejó el régimen sin cabeza. Hubo manifestaciones, amnistías y, al fin, elecciones.`);
      f.house = -1; this.electLeader(f); return;
    }
    const conq = dead && dead.conqueror && dead.rulerOf === f.id;
    const before = f.lastPartition;
    _succ.call(this, f, dead);
    if (!conq || !f.alive) return;
    const reign = y - (dead.reignStart || y);
    const gained = f.cities.length - (dead.conqC0 || 0);
    if (dead.conqC0 == null || gained < 3) {
      const lost = gained < 0;
      this.log(2, 'dinastia', ['Muere ', this.rp(dead), lost ? ': soñó con conquistar el mundo y deja ' : ': juró conquistar el mundo, pero deja ', this.art(f), this.rf(f), lost ? ` con ${-gained} ciudades menos.` : ' casi como la encontró.'], lost ? 'Sus campañas acabaron en derrotas; los cronistas prefirieron no recordarlas.' : 'Pasó el reinado preparando una guerra que nunca terminó de empezar.');
      return;
    }
    this.log(3, 'dinastia', ['Muere ', this.rp(dead), ', el gran conquistador: en ', String(reign), ' años llevó ', this.art(f), this.rf(f), ` de ${dead.conqC0 || '?'} a ${f.cities.length} ciudades.`], this.hasLegend(dead, 'conquistador') ? 'Los cronistas de los pueblos vencidos escribieron que, por donde pasaba su ejército, no volvía a crecer la hierba.' : 'Sus soldados lloraron; los pueblos que había sometido, no tanto.');
    if (f.lastPartition !== before) return;
    if (gained >= 6 && f.cities.length >= 10 && r.chance(Math.min(0.92, 0.5 + gained / 60))) {
      const cul = this.cultures[f.culture];
      const gens = [];
      for (let k = 0, n = Math.min(4, 1 + Math.floor(f.cities.length / 8)); k < n; k++) {
        const house = this.newHouse(f, cul, null, true);
        const g = this.newChar({ f, house, female: r.chance(0.06), born: y - r.int(30, 50), culture: cul, court: f.id, role: 'General', traits: [r.pick(['ambicioso', 'estratega', 'cruel', 'valiente'])], boost: 'mar' });
        house.founder = g.id; gens.push(g);
      }
      const n0 = this.factions.length;
      this.partition(f, dead, gens.concat([this.chars[f.ruler]]), 'diadocos');
      for (let i = n0; i < this.factions.length; i++) { const nf = this.factions[i], ru = this.chars[nf.ruler]; if (ru && this.houses[ru.house]) this.houses[ru.house].faction = nf.id; }
      return;
    }
    // sin reparto: lo conquistado se tambalea
    for (const id of f.cities) { const c = this.cities[id]; if (c.conquered >= (dead.conqueror || 0) && c.culture !== f.culture) c.stability = Math.min(c.stability, 0.32); }
  };

  // ═════════════════════════ GRANDES CONQUISTADORES
  P.conquerorStep = function () {
    const r = this.rng, y = this.year;
    let alive = 0; for (const f of this.factions) if (f.alive) { const ru = this.chars[f.ruler]; if (ru && ru.conqueror && ru.died == null) alive++; }
    if (alive >= 1 || y - (this.lastConq || -999) < 120) return;
    for (const f of this.factions) {
      if (!f.alive || f.era < 1 || f.cities.length < 3 || f.overlord >= 0) continue;
      const G = GOV[f.gov];
      if (G.elective && f.gov !== 'junta') continue;
      const ru = this.chars[f.ruler];
      if (!ru || ru.conqueror || ru.died != null) continue;
      const age = this.age(ru);
      if (age < 18 || age > 42 || y - (ru.reignStart || y) < 2) continue;
      const tr = ru.traits;
      let p = 0;
      if (ru.mar >= 12) p += 0.004;
      if (has(tr, 'estratega')) p += 0.004;
      if (has(tr, 'ambicioso')) p += 0.004;
      if (has(tr, 'valiente') || has(tr, 'cruel')) p += 0.002;
      if (!p) continue;
      let nm = 0, nn = 0; for (const id of f.neighbors) { const g = this.factions[id]; if (g && g.alive) { nm += g.mil; nn++; } }
      if (nn && f.mil < (nm / nn) * 1.1) continue;
      if (has(this.cultures[f.culture].traditions, 'guerreros') || f.gov === 'horda') p *= 1.6;
      if (!r.chance(p)) continue;
      ru.conqueror = y; ru.conqC0 = f.cities.length; this.lastConq = y;
      ru.deeds.push(`Juró conquistar el mundo (año ${y}).`);
      const why = [];
      if (ru.mar >= 12) why.push('un genio de la guerra');
      if (has(tr, 'ambicioso')) why.push('de una ambición sin límites');
      if (has(tr, 'cruel')) why.push('despiadad' + (ru.female ? 'a' : 'o'));
      this.log(3, 'guerra', [this.rp(ru), ` jura que no descansará hasta que el mundo entero se postre ante `, this.art(f), this.rf(f), '.'],
        `${ru.name} era ${why.join(', ') || 'temid' + (ru.female ? 'a' : 'o') + ' por sus propios generales'}. ${r.pick(['De niño había leído las hazañas de los antiguos reyes y lloró porque ya no quedaba nada por conquistar.', 'Un adivino le había dicho que reinaría sobre tres imperios.', 'Sus soldados le seguían a donde fuera: compartía su pan y dormía en el suelo con ellos.', 'Había crecido como rehén en una corte extranjera, y no lo había olvidado.'])}`);
      return;
    }
  };

  // un general ambicioso derroca a un soberano débil
  P.coupStep = function () {
    const r = this.rng, y = this.year;
    if (y % 3) return;
    for (const f of this.factions) {
      if (!f.alive || f.cities.length < 6 || GOV[f.gov].elective || !f.generals.length) continue;
      const ru = this.chars[f.ruler]; if (!ru) continue;
      const weak = this.age(ru) < 16 || ru.mar < 6 || has(ru.traits, 'incapaz') || has(ru.traits, 'cobarde');
      if (!weak || !(f.wars || avgStab(this, f) < 0.5)) continue;
      const g = f.generals.map(id => this.chars[id]).filter(c => c && c.died == null && c.mar >= 12 && this.age(c) >= 25 && this.age(c) <= 55 && c.rulerOf < 0)[0];
      if (!g || !r.chance(0.03)) continue;
      const house = g.house >= 0 ? this.houses[g.house] : this.newHouse(f, this.cultures[f.culture], g);
      if (g.house < 0) { g.house = house.id; }
      house.noble = false;
      g.how = 'usurpacion'; g.pred = ru.id;
      ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por su general ${g.name} (año ${y}).`);
      const killed = r.chance(0.5); f.ruler = -1; ru.reignEnd = y; if (killed) this.kill(ru, 'asesinato');
      this.setRuler(f, g); f.house = house.id;
      g.deeds.push(`Se apoderó del trono de ${f.name} con el apoyo del ejército (año ${y}).`);
      const becomes = r.chance(0.55);
      if (becomes && y - (this.lastConq || -999) > 80) { g.conqueror = y; g.conqC0 = f.cities.length; this.lastConq = y; }
      this.log(3, 'politica', ['El general ', this.rp(g), ' marcha sobre la capital y ', killed ? 'manda matar a ' : 'destrona a ', this.rp(ru), ': se proclama ', this.titleOf(g), ' de ', this.art(f), this.rf(f), '.'],
        `${this.age(ru) < 16 ? ru.name + ' era un niño' : ru.name + ' no sabía mandar un ejército'}, ${f.wars ? 'la guerra iba mal' : 'el reino se hundía'}, y las tropas solo obedecían a ${g.name}.${becomes ? ' Y no pensaba conformarse con un solo reino.' : ''}`);
    }
  };

  // ambición desmedida: guerras y ejército
  const _aggr = P.aggression;
  P.aggression = function (a, b, rl) {
    let p = _aggr.call(this, a, b, rl);
    if (!p && !(this.chars[a.ruler] && this.chars[a.ruler].conqueror)) return p;
    const ru = this.chars[a.ruler];
    p *= GOV[a.gov].warB || 1;
    if (b.gov === 'pirata') p *= 3;
    if (ru && ru.conqueror && ru.died == null && this.age(ru) <= 62 && a.overlord < 0 && b.overlord !== a.id && a.mil > b.mil * 0.6 && a.cities.length < (ru.conqC0 || 0) * 4 + 20) {
      if (!p) p = 0.004;
      p *= a.wars > 0 ? 2 : 4;
      if (GOV[b.gov].rank >= 4) p *= 1.5;
    }
    return Math.min(p, 0.35);
  };

  // hegemonías: se ganan sometiendo imperios
  P.hegemonyStep = function () {
    const y = this.year;
    if (y % 5 !== 1) return;
    let tot = 0; for (const c of this.cities) if (c.alive) tot++;
    for (const f of this.factions) {
      if (!f.alive) continue;
      const share = f.cities.length / Math.max(1, tot), n = f.cities.length;
      const ru = this.chars[f.ruler], conq = ru && ru.conqueror && ru.died == null;
      // un conquistador convierte su reino en imperio antes de tiempo
      if (conq && (f.gov === 'reino' || f.gov === 'principado' || f.gov === 'jefatura' || f.gov === 'horda') && n >= 9) {
        this.changeGov(f, 'imperio', 'event', `${ru.name} había sometido a tantos pueblos que ya no era un simple ${GOV[f.gov].t[0].toLowerCase()}: se hizo coronar emperador${ru.female ? 'a' : ''} sobre los escudos de sus soldados.`);
        continue;
      }
      const taken = (f.empTaken || []).filter(e => y - e.y < 100);
      const imperial = GOV[f.gov].rank === 4 && !GOV[f.gov].elective && y - (f.hegLost || -999) > 150;
      const fresh = taken.filter(e => e.y > (f.hegLost || -999));
      if (imperial && n >= 14 && ((fresh.length >= 2) || (fresh.length >= 1 && (share >= 0.16 || conq)))) {
        const names = [...new Set(fresh.map(e => e.n))].slice(-3);
        this.changeGov(f, 'hegemonia', 'set', `Tras someter ${names.length > 1 ? 'a ' + names.slice(0, -1).join(', ') + ' y a ' + names[names.length - 1] : 'al ' + names[0]}, y con ${n} ciudades (${Math.round(share * 100)}% del mundo), ningún título de emperador bastaba.${ru ? ` ${ru.name} se hizo llamar ${ru.female ? 'Hegemona' : 'Hegemón'}: señor de señores.` : ''}`);
        if (ru) ru.deeds.push(`Se proclamó ${ru.female ? 'Hegemona' : 'Hegemón'} (año ${y}).`);
        f.hegY = y;
      } else if (f.gov === 'hegemonia' && (share < 0.08 || n < 10)) {
        f.hegLost = y;
        this.changeGov(f, n >= 12 ? 'imperio' : 'reino', 'event', `La hegemonía se desmoronó: de sus ${f.peakCities} ciudades solo le quedaban ${n}. Los pueblos sometidos ya no temían a ${f.baseName}.`);
      }
    }
  };

  // el reparto de los generales: textos propios
  const _part = P.partition;
  P.partition = function (f, dead, kids, mode) {
    if (mode !== 'diadocos') return _part.call(this, f, dead, kids);
    const n0 = this.chron.length;
    _part.call(this, f, dead, kids);
    const pt = this.partitions && this.partitions[this.partitions.length - 1];
    if (!pt || pt.y !== this.year || pt.f0 !== f.id) return;
    pt.diadocos = true;
    for (let i = n0; i < this.chron.length; i++) {
      const e = this.chron[i];
      if (e.type !== 'politica' || !e.parts.some(p => typeof p === 'string' && p.includes('se reparte entre'))) continue;
      e.parts = e.parts.map(p => (typeof p === 'string' ? p.replace(/ se reparte entre sus \d+ hijos: /, ' se rompe en pedazos: sus generales se reparten el imperio. ').replace(' recibe ', ' se queda con ') : p));
      e.why = `Nadie más que ${dead.name} podía mantener unido un imperio forjado a golpe de espada. Sus generales, que habían compartido con él cada batalla, no tardaron en volverse unos contra otros.`;
    }
    for (const id of pt.realms) for (const id2 of pt.realms) if (id < id2) { const rl = this.getRel(id, id2); rl.op = Math.min(rl.op, -20); rl.grief += 15; }
    const ep = f.epochs && f.epochs[f.epochs.length - 1]; if (ep && /^La Partición/.test(ep.n)) { ep.n = 'Las Guerras de los Sucesores de ' + dead.name; ep.base = ep.n; }
  };

  // ═════════════════════════ ganchos
  const _setRuler = P.setRuler;
  P.setRuler = function (f, ch, quiet) { const r = _setRuler.call(this, f, ch, quiet); if (ch.conqueror && ch.conqC0 == null) ch.conqC0 = f.cities.length; return r; };
  const _ideo = P.ideoPressure;
  if (_ideo) P.ideoPressure = function (f) { if (f.gov === 'constitucional' && f.ideo === 'liberalismo') return; if (GOV[f.gov].keep && !GOV[f.gov].elective && f.ideo === 'socialismo') return _ideo.call(this, f); if (f.gov === 'orden' || f.gov === 'pirata' || f.gov === 'virreinato') return; return _ideo.call(this, f); };

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    this.govStep();
    this.orderStep();
    this.conquerorStep();
    this.coupStep();
  };
})();
