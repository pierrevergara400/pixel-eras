// Fase 17 · ambiciones y psicología que evoluciona.
// Los personajes importantes tienen un carácter en ejes (ambición, prudencia, lealtad, fanatismo...) que sale de sus
// rasgos y cambia con lo que viven: una traición vuelve desconfiado a un rey, las victorias envalentonan a un general,
// la persecución radicaliza a un filósofo. Además persiguen 1–3 ambiciones (conquistar un reino, fundar una dinastía,
// construir una maravilla, vengar a su familia...) que condicionan, con suavidad, lo que deciden hacer.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype, TR = PX.TRAITS, GOV = PX.GOV;
  const has = (a, k) => a && a.indexOf(k) >= 0;
  const alive = c => c && c.died == null;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
  const gen = (ch, m, f) => ch.female ? f : m;
  const AX = ['amb', 'pru', 'car', 'lea', 'cod', 'fan', 'com', 'par', 'hon', 'cur', 'est', 'tol'];

  // ───────── ruido determinista (no toca this.rng: la interfaz puede pedir la psicología sin alterar la partida)
  const hn = (id, i) => { let x = (Math.imul(id + 1, 374761393) + Math.imul(i + 1, 668265263)) | 0; x = Math.imul(x ^ (x >>> 13), 1274126177); x ^= x >>> 16; return (x >>> 0) % 1000 / 1000; };

  // efecto de cada rasgo sobre los ejes
  const TRX = {
    valiente: { pru: -10, hon: 8, par: -5 }, cobarde: { pru: 18, amb: -10, hon: -6 },
    ambicioso: { amb: 30, cod: 6 }, humilde: { amb: -25, cod: -10, hon: 5 },
    cruel: { com: -32, par: 8, hon: -8 }, compasivo: { com: 30, tol: 8 },
    sabio: { cur: 20, est: 14, tol: 6 }, necio: { cur: -25, est: -15 },
    piadoso: { fan: 16, hon: 5, lea: 4 }, cinico: { fan: -26, par: 6, lea: -8 },
    justo: { hon: 20, cod: -10, com: 8 }, codicioso: { cod: 30, hon: -10 },
    diplomatico: { car: 10, tol: 10, est: 10, pru: 8 }, paranoico: { par: 35, lea: -10, tol: -8 },
    carismatico: { car: 30, lea: 4 }, estratega: { est: 30, amb: 8 }, constructor: { cur: 8, amb: 6 },
    diligente: { amb: 8, pru: 5 }, perezoso: { amb: -12 }, genio: { cur: 25, est: 20 },
    enfermizo: { pru: 8 }, zelote: { fan: 40, tol: -30, com: -6 }, loco: { par: 20, pru: -25, hon: -5 },
  };

  // ───────── psicología perezosa
  P.ensurePsy = function (ch) {
    if (!ch) return null;
    if (ch.psy) return ch.psy;
    const p = {};
    for (const k of AX) p[k] = 50;
    for (const t of ch.traits || []) { const d = TRX[t]; if (d) for (const k in d) p[k] += d[k]; }
    p.amb += (ch.mar - 6) * 0.8; p.car += (ch.dip - 6) * 1.4; p.est += (ch.ste - 6) * 0.8 + (ch.lea - 6) * 0.5; p.cur += (ch.lea - 6) * 1.4;
    const f = ch.court >= 0 ? this.factions[ch.court] : null, rel = f && this.religions[f.religion];
    if (rel && rel.tenets) {
      if (has(rel.tenets, 'guerra_santa')) { p.fan += 10; p.tol -= 10; }
      if (has(rel.tenets, 'pacifismo')) p.com += 10;
      if (has(rel.tenets, 'proselitismo')) p.fan += 5;
    }
    AX.forEach((k, i) => { p[k] = Math.round(clamp(p[k] + (hn(ch.id, i) - 0.5) * 20, 3, 97)); });
    ch.psy = p;
    return p;
  };
  const trySetTrait = (ch, k) => {
    if (!TR[k] || has(ch.traits, k) || ch.traits.length >= 4) return;
    if (TR[k].opp && has(ch.traits, TR[k].opp)) return;
    ch.traits.push(k);
  };

  // ───────── experiencias que cambian el carácter
  // cada frase lleva sus propios efectos
  const EV = {
    traicion: { def: 'una traición', w: ['se volvió desconfiad@', 'dejó de fiarse de los suyos'], fx: [{ par: 14, lea: -3, tol: -3 }, { par: 10, car: -4, com: -3, pru: 4 }], tr: ['paranoico', 'par', 78, 1] },
    conjura: { def: 'una conjura', w: ['se volvió suspicaz y reservad@', 'empezó a ver enemigos en cada rincón de la corte'], fx: [{ par: 11, pru: 6, com: -3 }, { par: 14, pru: 3, tol: -4 }], tr: ['paranoico', 'par', 78, 1] },
    victoria: { def: 'sus victorias', w: ['se volvió más ambicios@', 'empezó a soñar con empresas mayores'], fx: [{ amb: 6, pru: -3 }, { amb: 4, car: 2, hon: -2 }], tr: ['ambicioso', 'amb', 88, 1] },
    derrota: { def: 'una derrota humillante', w: ['se volvió más prudente', 'se volvió amargad@ y rencoros@'], fx: [{ pru: 9, amb: -3 }, { com: -4, par: 5, amb: 2, hon: -2 }] },
    persecucion: { def: 'la persecución que sufrió', w: ['se volvió más fanátic@', 'se radicalizó'], fx: [{ fan: 12, tol: -8, par: 3 }, { fan: 9, tol: -10, com: -3, amb: 3 }], tr: ['zelote', 'fan', 88, 1] },
    luto: { def: 'una muerte en su familia', w: ['se volvió más dur@ y sombrí@', 'se encerró en sí mism@'], fx: [{ com: -7, par: 2, pru: 3 }, { com: -5, amb: -3, car: -3 }], tr: ['cruel', 'com', 12, -1] },
    paz: { def: 'largos años de paz y prosperidad', w: ['se volvió más compasiv@'], fx: [{ com: 5, pru: 3, amb: -3 }], tr: ['compasivo', 'com', 88, 1] },
    fracaso: { def: 'una ambición frustrada', w: ['se volvió más amargad@'], fx: [{ amb: -4, par: 3, pru: 3 }] },
  };
  P.psyEvent = function (ch, kind, txt) {
    if (!ch || ch.died != null) return false;
    const ev = EV[kind]; if (!ev) return false;
    const p = this.ensurePsy(ch), y = this.year;
    const T = ch.psyT || (ch.psyT = {});
    if (T[kind] != null && y - T[kind] < 4) return false;
    T[kind] = y;
    const i = ev.w.length > 1 ? (ch.id + y) % ev.w.length : 0;
    const fx = Object.assign({}, ev.fx[i]);
    if (kind === 'victoria') { if (this.isRulerCh(ch)) fx.car = (fx.car || 0) + 2; else fx.lea = (fx.lea || 0) - 4; } // el general triunfante deja de ser tan leal
    for (const k in fx) p[k] = clamp(p[k] + fx[k], 0, 100);
    if (ev.tr) { const [t, ax, th, dir] = ev.tr; if (dir > 0 ? p[ax] >= th : p[ax] <= th) trySetTrait(ch, t); }
    const log = ch.psyLog || (ch.psyLog = []);
    log.push({ y, txt: `Tras ${txt || ev.def} en el ${PX.fmtYear(y)}, ${ev.w[i].replace(/@/g, gen(ch, 'o', 'a'))}.` });
    while (log.length > 6) log.shift();
    return true;
  };
  P.isRulerCh = function (ch) { const f = ch && ch.rulerOf >= 0 ? this.factions[ch.rulerOf] : null; return !!(f && ch.reignEnd == null && f.ruler === ch.id); };
  const homeF = (s, ch) => { if (s.isRulerCh(ch)) return s.factions[ch.rulerOf]; const id = ch.court >= 0 ? ch.court : ch.faction; return id >= 0 ? s.factions[id] : null; };

  // ───────── catálogo de ambiciones
  const KIND = {
    conquistar: { t: 'politica', big: 1 }, dinastia: { t: 'politica', big: 1 }, imperio: { t: 'politica', big: 1 },
    comercio: { t: 'politica' }, casa: { t: 'politica' }, fortuna: { t: 'politica' },
    invento: { t: 'tecnologia' }, escuela: { t: 'tecnologia', big: 1 }, filosofia: { t: 'tecnologia' },
    reformar: { t: 'religion' }, unificar: { t: 'religion', big: 1 }, santidad: { t: 'religion', big: 1 },
    maravilla: { t: 'cultura' }, restaurar: { t: 'politica', big: 1 }, eterno: { t: 'cultura' },
    venganza: { t: 'dinastia', big: 1 }, patria: { t: 'politica', big: 1 }, rival: { t: 'dinastia' },
  };
  const nameOf = (s, F) => s.art(F) + F.name;
  P.ambText = function (ch, a) {
    const F = a.tgt != null && typeof a.tgt === 'number' ? this.factions[a.tgt] : null;
    switch (a.k) {
      case 'conquistar': return F ? `conquistar ${nameOf(this, F)}` : 'conquistar un reino vecino';
      case 'dinastia': return 'fundar una dinastía propia';
      case 'imperio': return `convertirse en ${gen(ch, 'emperador', 'emperatriz')}`;
      case 'comercio': return 'controlar el comercio del mundo conocido';
      case 'casa': return 'fundar una gran casa de comercio';
      case 'fortuna': return 'acumular una fortuna sin igual';
      case 'invento': return 'descubrir un invento que cambie el mundo';
      case 'escuela': return 'fundar una escuela de sabios';
      case 'filosofia': return 'desarrollar una filosofía propia';
      case 'reformar': return 'reformar su religión';
      case 'unificar': return 'unificar a todos sus súbditos bajo una sola fe';
      case 'santidad': return 'alcanzar la santidad';
      case 'maravilla': return 'construir una maravilla que perdure siglos';
      case 'restaurar': return F ? `restaurar ${nameOf(this, F)}` : 'restaurar un imperio caído';
      case 'eterno': return `ser ${gen(ch, 'recordado', 'recordada')} eternamente`;
      case 'venganza': return `vengar la muerte de ${a.who || 'los suyos'}`;
      case 'patria': return F ? (ch.pretender === F.id ? `reclamar el trono de ${F.name}` : `recuperar ${F.name}, su patria`) : 'recuperar su patria';
      case 'rival': { const T = this.chars[a.tgt]; return T ? `superar a ${T.name}` : 'superar a su rival'; }
    }
    return a.k;
  };
  const activeAmb = ch => (ch.amb || []).filter(a => !a.done && !a.failed);

  P.addAmbition = function (ch, k, tgt, extra) {
    if (!ch || !KIND[k]) return null;
    this.ensurePsy(ch);
    const list = ch.amb || (ch.amb = []);
    if (list.some(a => a.k === k && !a.done && !a.failed && a.tgt === tgt)) return null;
    if (activeAmb(ch).length >= 3) return null;
    const a = { k, y: this.year };
    if (tgt != null) a.tgt = tgt;
    if (k === 'invento') a.n0 = (ch.invs || []).length;
    if (k === 'filosofia' || k === 'escuela') a.n0 = ch.fig ? ch.fig.works.length : 0;
    if (k === 'fortuna' && a.tgt == null) { const f = homeF(this, ch); a.tgt = Math.round(Math.max(500, (f ? f.gold : 0) * 2.2 + 300)); }
    if (k === 'reformar') { const f = homeF(this, ch); if (f) a.rel0 = f.religion; }
    if (extra) Object.assign(a, extra);
    list.push(a);
    while (list.length > 8) { const j = list.findIndex(x => x.done || x.failed); if (j < 0) break; list.splice(j, 1); }
    ch.ambY = this.year;
    return a;
  };

  // elige ambiciones nuevas según psicología, cargo y situación
  P.pickAmbitions = function (ch, X) {
    const r = this.rng, y = this.year, p = this.ensurePsy(ch);
    const ruler = this.isRulerCh(ch), f = homeF(this, ch), n = v => v / 100;
    const fig = ch.fig ? ch.fig.k : '';
    const L = [];
    const add = (k, w, tgt, extra) => { if (w > 0.03) L.push({ k, w, tgt, extra }); };
    const general = f && has(f.generals, ch.id);
    if (ruler && f) {
      const nb = f.neighbors.map(id => this.factions[id]).filter(F => F && F.alive && F.id !== f.id && F.overlord < 0 && f.overlord !== F.id && F.cities.length >= 1 && F.mil <= f.mil * 1.4 && (this.peekRel(f.id, F.id) || {}).st !== 'alianza');
      if (nb.length) add('conquistar', n(p.amb) * 1.0 + n(p.est) * 0.2 + (has(ch.traits, 'ambicioso') ? 0.25 : 0), r.pick(nb).id);
      if (f.gov !== 'imperio' && f.cities.length >= 4 && GOV[f.gov] && GOV[f.gov].rank < 4) add('imperio', n(p.amb) * 0.8);
      const pn = f.partners ? (f.partners.size != null ? f.partners.size : f.partners.length) : 0;
      if (pn < 5) add('comercio', n(p.cod) * 0.9 + (f.gov === 'mercante' ? 0.4 : 0));
      add('fortuna', n(p.cod) * 0.8);
      if (f.era >= 1 && f.capital >= 0) add('maravilla', 0.25 + n(p.est) * 0.2 + n(p.amb) * 0.3 + (has(ch.traits, 'constructor') ? 0.6 : 0));
      if (p.fan >= 50 && this.religions[f.religion] && !this.religions[f.religion].folk) add('reformar', n(p.fan) * 0.5);
      if (p.fan >= 55 && f.cities.length >= 4 && f.cities.some(id => this.cities[id] && this.cities[id].religion !== f.religion)) add('unificar', n(p.fan) * 0.6 + (1 - n(p.tol)) * 0.3);
      if (f.era >= 1 && p.cur >= 55 && f.cities.some(id => { const c = this.cities[id]; return c && c.level >= 3 && !c.school; })) add('escuela', n(p.cur) * 0.7);
      const dead = this.factions.filter(F => !F.alive && F.culture === f.culture && (F.peakCities || 0) >= 8 && F.died != null && F.died < y - 10 && F.id !== f.id && this.cities[F.capital] && this.cities[F.capital].faction !== F.id && this.cities[F.capital].alive);
      if (dead.length) { const F = dead.sort((a, b) => (b.peakCities || 0) - (a.peakCities || 0))[0]; let bonus = 0; try { const m = this.memOf ? this.memOf(F.culture) : null; if (m && m.some && m.some(x => x.k === 'gloria' || x.k === 'tierra_perdida')) bonus = 0.2; } catch (e) { } add('restaurar', n(p.amb) * 0.8 + n(p.hon) * 0.1 + bonus, F.id); }
    } else if (f) {
      if (general || ch.regentOf >= 0 || (ch.house >= 0 && f.nobles && has(f.nobles, ch.house))) { const a = this.age(ch); if (a >= 22 && a <= 60 && !GOV[f.gov].elective) add('dinastia', n(p.amb) * 0.7 * (1.15 - n(p.lea))); }
      if (ch.pretender != null && this.factions[ch.pretender] && this.factions[ch.pretender].alive) add('patria', 1.4, ch.pretender);
    }
    // patria perdida
    const home = ch.faction >= 0 ? this.factions[ch.faction] : null;
    if (!ruler && home && !home.alive && home.cities && (home.peakCities || 0) >= 2 && this.cities[home.capital]) add('patria', 1.1, home.id);
    // comercio y casas de comercio
    if (fig === 'mercader') { if (this.foundTradeHouse) add('casa', 0.9 * (0.4 + n(p.cod))); const F = this.factions[ch.fig.f]; if (F && F.alive) add('comercio', n(p.cod) * 0.8 + 0.2); }
    else if (ruler && has(ch.traits, 'codicioso')) if (this.foundTradeHouse) add('casa', 0.7 * (0.4 + n(p.cod)));
    // saber
    if (fig === 'sabio' || has(ch.traits, 'sabio') || has(ch.traits, 'genio')) { add('invento', n(p.cur) * 0.9); if (fig === 'sabio') { add('filosofia', n(p.cur) * 0.7 + (has(ch.traits, 'genio') ? 0.3 : 0)); add('escuela', n(p.cur) * 0.6); } }
    // espíritu
    if (!this.hasLegend || !this.hasLegend(ch, 'santo')) add('santidad', (p.fan >= 60 || fig === 'santo' || has(ch.traits, 'piadoso') ? n(p.fan) * 0.5 : 0) + (fig === 'santo' ? 0.8 : 0));
    if (fig === 'santo' || fig === 'reformador') add('reformar', 0.3);
    // legado y rivales
    if (this.renown(ch, X) < 28) add('eterno', n(p.amb) * 0.6 + n(p.car) * 0.3 + 0.1);
    const rv = (ch.rivals || []).map(x => this.chars[x.id]).find(alive);
    if (rv) add('rival', 0.7, rv.id);
    return L;
  };
  P.assignAmbitions = function (ch, X) {
    const y = this.year, p = this.ensurePsy(ch);
    const act = activeAmb(ch);
    const want = Math.min(3, (this.isRulerCh(ch) ? 2 : 1) + (p.amb >= 65 ? 1 : 0));
    if (act.length >= want || y - (ch.ambY || -99) < 8 || this.age(ch) < 16 || this.age(ch) > 68) return;
    const used = new Set((ch.amb || []).filter(a => !a.failed || y - a.failed < 40).map(a => a.k + ':' + a.tgt));
    const usedK = new Set((ch.amb || []).filter(a => !a.failed || y - a.failed < 40).map(a => a.k));
    const L = this.pickAmbitions(ch, X).filter(c => !used.has(c.k + ':' + c.tgt) && !usedK.has(c.k));
    if (!L.length) return;
    const c = this.rng.weighted(L, c => c.w);
    if (c) this.addAmbition(ch, c.k, c.tgt, c.extra);
  };

  // ───────── comprobación con datos reales: 1 cumplida, -1 frustrada, 0 en curso
  const WIN_CAUSE = ['asesinato', 'ejecutado', 'batalla', 'duelo'];
  P.checkAmbition = function (ch, a, X) {
    const y = this.year, ruler = this.isRulerCh(ch), f = homeF(this, ch);
    if (!(this.humanAge && a.exile != null) && y - a.y > 45) return -1;
    switch (a.k) {
      case 'conquistar': {
        const F = this.factions[a.tgt]; if (!F) return -1;
        const capC = this.cities[F.capital];
        if (f && F.id !== f.id && ((capC && capC.faction === f.id) || F.overlord === f.id) && ruler) return 1;
        if (!F.alive || !ruler) return -1;
        return 0;
      }
      case 'imperio': if (ruler && f.gov === 'imperio') return 1; return ruler ? 0 : -1;
      case 'dinastia': {
        if (ruler && ch.reignStart >= a.y) {
          const pred = this.chars[ch.pred];
          if (!pred || pred.house !== ch.house) return 1;
        }
        // o un hijo suyo ocupa el trono tras él
        if (ch.rulerOf >= 0 && ch.reignStart >= a.y && (ch.children || []).some(id => { const k = this.chars[id]; return k && k.rulerOf === ch.rulerOf && k.reignStart != null && k.reignStart >= ch.reignStart && k.id !== ch.id; })) return 1;
        return 0;
      }
      case 'comercio': {
        const F = ch.fig && ch.fig.k === 'mercader' ? this.factions[ch.fig.f] : f;
        if (!F || !F.alive) return -1;
        const pn = F.partners ? (F.partners.size != null ? F.partners.size : F.partners.length) : 0;
        return pn >= 6 ? 1 : 0;
      }
      case 'casa': return a.th || ch.tradeHouse ? 1 : 0;
      case 'fortuna': if (!ruler) return -1; return f.gold >= a.tgt ? 1 : 0;
      case 'invento': return ch.invs && ch.invs.length > (a.n0 || 0) ? 1 : 0;
      case 'escuela': return this.cities.some(c => c.school && c.school.by === ch.id) ? 1 : 0;
      case 'filosofia': if (!ch.fig) return -1; return ch.fig.works.length >= (a.n0 || 0) + 3 ? 1 : 0;
      case 'reformar': {
        if (this.religions.some(r => r.founder === ch.id && r.parent >= 0 && r.founded >= a.y)) return 1;
        const rel = f && this.religions[f.religion];
        if (ruler && a.rel0 != null && this.religions.some(r => r.parent === a.rel0 && r.founded >= a.y && (f.religion === r.id || f.cities.some(id => this.cities[id] && this.cities[id].religion === r.id)))) return 1;
        return 0;
      }
      case 'unificar': {
        if (!ruler) return -1;
        const cs = f.cities.map(id => this.cities[id]).filter(c => c && c.alive);
        return cs.length >= 4 && cs.every(c => c.religion === f.religion) ? 1 : 0;
      }
      case 'santidad': return (this.hasLegend && this.hasLegend(ch, 'santo')) || (ch.fig && ch.fig.k === 'santo' && (ch.fame || 0) >= 10) ? 1 : 0;
      case 'maravilla': {
        if (!ruler) return -1;
        for (const id of f.cities) { const c = this.cities[id]; if (c && c.wonders.some(w => w.by === ch.id && w.y >= a.y)) return 1; }
        return 0;
      }
      case 'restaurar': {
        const F = this.factions[a.tgt]; if (!F) return -1;
        const capC = this.cities[F.capital];
        if (ruler && capC && capC.alive && capC.faction === f.id) return 1;
        return F.alive || !ruler ? -1 : 0;
      }
      case 'eterno': return this.renown(ch, X) >= 40 ? 1 : 0;
      case 'venganza': {
        const T = this.chars[a.tgt]; if (!T) return -1;
        if (T.died == null) return 0;
        return has(WIN_CAUSE, T.cause) ? 1 : -1;
      }
      case 'patria': {
        const F = this.factions[a.tgt]; if (!F) return -1;
        if (this.humanAge && a.exile != null) {
          const claim = this.ppl?.exiles[a.exile];
          if (!claim || claim.fid !== F.id || claim.head !== ch.id) return -1;
          return claim.back != null && this.factions[claim.back]?.ruler === ch.id ? 1 : claim.alive ? 0 : -1;
        }
        if (ruler && (f.id === F.id || (this.cities[F.capital] && this.cities[F.capital].faction === f.id))) return 1;
        if (ch.pretender === F.id && !F.alive) return -1;
        return 0;
      }
      case 'rival': {
        const T = this.chars[a.tgt]; if (!T) return -1;
        if (T.died != null) return T.died >= a.y ? 1 : -1;
        return 0;
      }
    }
    return -1;
  };

  // cumplimiento o fracaso: queda en las hazañas; en la crónica, solo lo notable
  P.finishAmbition = function (ch, a, ok) {
    const y = this.year, t = this.ambText(ch, a), K = KIND[a.k] || {};
    if (ok) {
      a.done = y;
      ch.deeds.push(`Cumplió su ambición: ${t} (año ${y}).`);
      const known = this.isRulerCh(ch) || (ch.fame || 0) >= 5 || ch.rulerOf >= 0;
      if ((K.big || a.k === 'maravilla') && known && this._ambLogY !== y) {
        this._ambLogY = y;
        const top = has(['conquistar', 'dinastia', 'imperio', 'restaurar', 'venganza', 'maravilla'], a.k) && y - (this._amb2Y == null ? -99 : this._amb2Y) >= 10;
        if (top) this._amb2Y = y;
        const e = this.log(top ? 2 : 1, K.t || 'politica', [this.rp(ch), ' cumple al fin su juramento: ', t, '.'], `Lo ambicionaba desde el ${PX.fmtYear(a.y)}: ${y - a.y} año${y - a.y === 1 ? '' : 's'} de espera.`);
        if (e && (a.k === 'imperio' || a.k === 'restaurar')) e.great = true;
      }
    } else {
      a.failed = y;
      ch.deeds.push(`Vio frustrada su ambición de ${t} (año ${y}).`);
      if (K.big) this.psyEvent(ch, 'fracaso', `la frustración de su ambición de ${t}`);
    }
  };

  // ───────── decisiones: moderadas, de baja probabilidad y siempre por causas existentes
  const warOn = (s, ch, f, F, kind, extra) => {
    const y = s.year;
    if (!f || !F || !f.alive || !F.alive || f.id === F.id || f.wars > 0 || f.overlord >= 0 || F.overlord === f.id || f.cities.length < 2) return false;
    if (!has(f.neighbors, F.id)) return false;
    const rl = s.peekRel(f.id, F.id);
    if (rl && (rl.st === 'guerra' || rl.st === 'alianza' || rl.truce > y)) return false;
    if (f.mil < F.mil * 0.6) return false;
    let cb = s.casusBelli ? s.casusBelli(f, F) : null;
    if (kind || !cb || cb.k === 'insulto' || cb.k === 'frontera' || cb.k === 'saqueo' || cb.k === 'ambicion') cb = { k: kind || 'ambicion', target: (cb && cb.target) || s.cities[F.capital], why: extra };
    else cb = Object.assign({}, cb, { why: cb.why + ' ' + extra });
    return !!s.startWar([f], [F], cb.k === 'santa' || cb.k === 'cruzada' ? 'santa' : 'conquista', { target: cb.target, cause: cb });
  };
  const courtOf = (s, c) => { const f = c && c.court >= 0 ? s.factions[c.court] : null; return f && f.alive ? f : null; };

  P.actAmbition = function (ch, a) {
    const r = this.rng, y = this.year, p = ch.psy, f = homeF(this, ch), ruler = this.isRulerCh(ch);
    switch (a.k) {
      case 'conquistar': {
        if (!ruler || !r.chance(0.1 + p.amb / 500)) return false;
        const F = this.factions[a.tgt];
        return warOn(this, ch, f, F, null, `Era, además, la vieja ambición de ${ch.name}: había jurado someter ${nameOf(this, F)}.`);
      }
      case 'imperio': {
        if (!ruler || !r.chance(0.07 + p.amb / 700)) return false;
        const nb = f.neighbors.map(id => this.factions[id]).filter(F => F && F.alive && F.mil < f.mil * 0.9 && F.overlord < 0);
        if (!nb.length) return false;
        const F = nb.sort((x, z) => x.mil - z.mil)[0];
        return warOn(this, ch, f, F, null, `${ch.name} soñaba con ceñirse la corona imperial, y para eso necesitaba más tierras.`);
      }
      case 'maravilla': {
        const cp = f && this.cities[f.capital];
        if (!ruler || !cp || !cp.alive || cp.wonders.length >= 4 || !r.chance(0.3)) return false;
        const cost = 100 + 30 * f.era;
        if (f.gold < cost + 40) return false;
        const n0 = cp.wonders.length;
        this.buildWonder(f, cp, ch);
        if (cp.wonders.length > n0) { f.gold -= cost; return true; }
        return false;
      }
      case 'escuela': {
        if (!ruler || !r.chance(0.15)) return false;
        const c = r.pick(f.cities.map(id => this.cities[id]).filter(c => c && c.alive && c.level >= 3 && !c.school));
        if (!c) return false;
        const [sa, sn] = f.era >= 6 ? ['la', `Universidad de ${c.name}`] : f.era >= 4 ? r.pick([['la', `Academia de ${c.name}`], ['el', `Liceo de ${c.name}`]]) : ['la', `Casa de los Sabios de ${c.name}`];
        c.school = { n: sn, a: sa, y, by: ch.id, f: f.id };
        ch.fame = (ch.fame || 0) + 2;
        ch.deeds.push(`Fundó ${sa} ${sn} (año ${y}).`);
        const event = this.log(2, 'tecnologia', [this.rp(ch), ' funda en ', this.rc(c), ` ${sa} ${sn}.`], `Era su viejo sueño: que el saber de ${f.name} no dependiera de la suerte de un solo maestro.`);
        this.institutionFound?.('school', c.school, c.id, null, event);
        return true;
      }
      case 'reformar': {
        if (!ruler || a.tried || p.fan < 55 || !r.chance(0.07)) return false;
        const rel = this.religions[f.religion]; if (!rel || rel.folk) return false;
        a.tried = y;
        const cp = this.cities[f.capital];
        const n0 = this.religions.length;
        if (this.foundReligion) this.foundReligion(f, rel, cp && cp.alive ? cp : null);
        return this.religions.length > n0;
      }
      case 'casa': {
        if (!this.foundTradeHouse || a.tried && y - a.tried < 10 || !r.chance(0.3)) return false;
        a.tried = y;
        const cc = this.cities[ch.city], city = cc && cc.alive ? cc : (f ? this.cities[f.capital] : null);
        if (!city) return false;
        try { const res = this.foundTradeHouse(city, ch); if (res) { a.th = res.id != null ? res.id : 1; ch.tradeHouse = a.th; } } catch (e) { console.error(e); }
        return true;
      }
      case 'restaurar': {
        if (!ruler || !r.chance(0.08)) return false;
        const F = this.factions[a.tgt], capC = F && this.cities[F.capital];
        const O = capC ? this.factions[capC.faction] : null;
        return warOn(this, ch, f, O, 'ambicion', `${ch.name} se consideraba heredero de ${nameOf(this, F)} y quería devolverle su antigua gloria.`);
      }
      case 'rival': {
        const T = this.chars[a.tgt];
        if (!ruler || !alive(T) || !this.isRulerCh(T) || !r.chance(0.08)) return false;
        return warOn(this, ch, f, this.factions[T.rulerOf], 'ambicion', `El odio personal entre ${ch.name} y ${T.name} pesó más que la razón.`);
      }
      case 'venganza': {
        const T = this.chars[a.tgt];
        if (!alive(T)) return false;
        const TF = T.rulerOf >= 0 && T.reignEnd == null ? this.factions[T.rulerOf] : courtOf(this, T);
        if (ruler) {
          if (TF && TF.id !== f.id && TF.alive && r.chance(0.12)) return warOn(this, ch, f, TF, 'venganza', `${ch.name} no había olvidado la muerte de ${a.who || 'los suyos'}, y quería la cabeza de ${T.name}.`);
          if (TF && TF.id === f.id && T.id !== ch.id && r.chance(0.15)) {
            ch.deeds.push(`Se vengó de ${T.name}, que había matado a ${a.who || 'los suyos'} (año ${y}).`);
            this.log(2, 'dinastia', [this.rp(ch), ' manda ejecutar a ', this.rp(T), '.'], `Hacía años que ${gen(ch, 'él', 'ella')} esperaba este día: ${T.name} había matado a ${a.who || 'los suyos'}.`);
            this.kill(T, 'ejecutado');
            return true;
          }
          return false;
        }
        // un noble contra el soberano que mató a los suyos
        if (TF && TF.ruler === T.id && ch.court === TF.id && this.age(ch) >= 18 && r.chance(0.05)) {
          if (r.chance(0.4)) {
            ch.deeds.push(`Mató a ${T.name} para vengar a ${a.who || 'los suyos'} (año ${y}).`);
            this.kill(T, 'asesinato');
            this.log(3, 'dinastia', [this.rp(T), ', soberano de ', this.rf(TF), ', muere asesinad' + gen(T, 'o', 'a') + '. Todos señalan a ', this.rp(ch), '.'], `${T.name} había matado a ${a.who || 'los suyos'}, y ${ch.name} no lo olvidó.`);
          } else {
            this.log(2, 'dinastia', ['Se descubre una conjura contra ', this.rp(T), ' en ', this.rf(TF), ': ', this.rp(ch), ' es ejecutad' + gen(ch, 'o', 'a') + '.'], `Quería vengar a ${a.who || 'los suyos'}.`);
            this.kill(ch, 'ejecutado');
            this.psyEvent(T, 'conjura', `la conjura de ${ch.name}`);
          }
          return true;
        }
        return false;
      }
    }
    return false;
  };

  // un general victorioso, ambicioso y poco leal se alza contra su señor
  P.generalCoup = function (ch) {
    const r = this.rng, y = this.year, p = ch.psy, f = courtOf(this, ch);
    if (!f || !has(f.generals, ch.id) || ch.rulerOf >= 0 && ch.reignEnd == null || GOV[f.gov].elective || f.cities.length < 3) return false;
    const ru = this.chars[f.ruler]; if (!alive(ru) || ru.id === ch.id) return false;
    const wins = (ch.conq || 0) + (ch.wins || 0), age = this.age(ch);
    if (wins < 3 || age < 25 || age > 62) return false;
    const dyn = activeAmb(ch).some(a => a.k === 'dinastia');
    if (!(dyn || (p.amb >= 75 && p.lea <= 40)) || p.lea > 55 || !r.chance(0.05)) return false;
    if (r.chance(0.5 - (ch.mar - ru.mar) * 0.02)) {
      ch.deeds.push(`Dirigió una conjura contra ${ru.name}, pero fue descubierto y ejecutado (año ${y}).`);
      this.log(2, 'dinastia', ['Se descubre la conjura del general ', this.rp(ch), ' contra ', this.rp(ru), ' en ', this.rf(f), `: ${gen(ch, 'es ejecutado', 'es ejecutada')}.`], `Sus victorias le habían dado fama, ejército y ambición; no le dieron suerte.`);
      this.psyEvent(ru, 'conjura', `la conjura del general ${ch.name}`);
      this.kill(ch, 'ejecutado');
      return true;
    }
    const house = ch.house >= 0 ? this.houses[ch.house] : this.newHouse(f, this.cultures[f.culture], ch);
    if (ch.house < 0) ch.house = house.id;
    house.noble = false;
    ch.how = 'usurpacion'; ch.pred = ru.id;
    ru.deeds.push(`Fue derrocad${gen(ru, 'o', 'a')} por su general ${ch.name} (año ${y}).`);
    const killed = r.chance(0.5); f.ruler = -1; ru.reignEnd = y; if (killed) this.kill(ru, 'asesinato');
    this.setRuler(f, ch); f.house = house.id;
    ch.deeds.push(`Se alzó contra ${ru.name} y tomó el trono de ${f.name} (año ${y}).`);
    this.log(3, 'politica', ['El general ', this.rp(ch), `, vencedor en ${wins} campañas, se alza contra `, this.rp(ru), ' y se proclama ', this.titleOf(ch), ' de ', this.art(f), this.rf(f), '.'],
      `${ch.name} llevaba años ganando las guerras de otro. ${killed ? ru.name + ' murió en el golpe.' : ru.name + ' fue derrocado.'}`);
    return true;
  };

  // ───────── paso de cada personaje (cada 5 años, por turnos)
  const PERSEC = [[/^Fue (excomulgad|desterrad)[oa]/, 'persecucion', 'la persecución que sufrió'], [/^Fue (derrocad|encerrad)[oa]/, 'traicion', 'la traición que sufrió']];
  P.psyTick = function (ch, X) {
    const y = this.year;
    this.ensurePsy(ch);
    // lo que le pasó desde la última vez
    const ds = ch.deeds || [];
    for (let i = ch.psyD || 0; i < ds.length; i++) {
      const m = /\(año (-?\d+)\)/.exec(ds[i]); if (!m || +m[1] < y - 10) continue;
      for (const [re, kind, txt] of PERSEC) if (re.test(ds[i])) this.psyEvent(ch, kind, txt);
    }
    ch.psyD = ds.length;
    if (ch.prisoner && !ch._prs) { ch._prs = 1; this.psyEvent(ch, 'traicion', `la traición de ${(this.chars[ch.prisoner.by] || {}).name || 'su regente'}`); }
    // larga paz próspera
    const f = homeF(this, ch);
    if (this.isRulerCh(ch) && f) {
      if (f.wars > 0) ch.peaceN = 0;
      else { ch.peaceN = (ch.peaceN || 0) + 1; if (ch.peaceN >= 4) { this.psyEvent(ch, 'paz'); ch.peaceN = 0; } }
    }
    // ambiciones
    if (this.age(ch) >= 16) this.assignAmbitions(ch, X);
    let acted = false;
    for (const a of activeAmb(ch)) {
      const res = this.checkAmbition(ch, a, X);
      if (res) { this.finishAmbition(ch, a, res > 0); continue; }
      if (!acted && alive(ch)) { try { acted = this.actAmbition(ch, a); } catch (e) { console.error(e); } }
    }
    if (!acted && alive(ch) && !this.isRulerCh(ch)) this.generalCoup(ch);
  };

  P.ambStep = function () {
    const y = this.year;
    if (y < 5) return;
    const turn = ((y % 5) + 5) % 5, seen = new Set(), todo = [];
    const add = ch => { if (ch && ch.died == null && !seen.has(ch.id)) { seen.add(ch.id); if (((ch.id % 5) + 5) % 5 === turn) todo.push(ch); } };
    for (const f of this.factions) {
      if (!f.alive) continue;
      const ru = this.chars[f.ruler];
      add(ru); add(this.chars[f.heir]);
      if (ru) for (const id of (ru.spouses || []).slice(-2)) add(this.chars[id]);
      for (const id of (f.generals || []).slice(-6)) add(this.chars[id]);
      for (const id of f.pretenders || []) add(this.chars[id]);
    }
    for (const id of this.figures || []) { const c = this.chars[id]; if (c && c.died == null && c.fig && (c.fame || 0) >= 4) add(c); }
    if (!todo.length) return;
    const X = this.renownCtx();
    for (const ch of todo.slice(0, 40)) { try { this.psyTick(ch, X); } catch (e) { console.error(e); } }
  };

  // ───────── ganchos
  const _saga = P.sagaStep;
  P.sagaStep = function () { _saga.call(this); try { this.ambStep(); } catch (e) { console.error(e); } };

  // nuevos soberanos: ambiciones desde el trono
  const _setRuler = P.setRuler;
  P.setRuler = function (f, ch, quiet) {
    const res = _setRuler.call(this, f, ch, quiet);
    try { if (this.year > 1 && ch && ch.died == null && this.age(ch) >= 16) { this.ensurePsy(ch); this.assignAmbitions(ch, this.renownCtx()); } } catch (e) { console.error(e); }
    return res;
  };

  // muertes: luto, venganza, conjuras descubiertas y ambiciones que se quedan a medias
  const _kill = P.kill;
  P.kill = function (ch, cause) {
    if (!ch || ch.died != null) return _kill.call(this, ch, cause);
    const f0 = ch.rulerOf >= 0 ? this.factions[ch.rulerOf] : null, wasRuler = !!(f0 && f0.ruler === ch.id && ch.reignEnd == null);
    const res = _kill.call(this, ch, cause);
    try {
      for (const a of ch.amb || []) if (!a.done && !a.failed) { a.failed = this.year; a.dead = 1; }
      const y = this.year, r = this.rng, rel = c => alive(c) && (c.psy || this.isRulerCh(c) || (c.amb && c.amb.length));
      // quién lo mató, a falta de dato mejor
      let killer = null;
      if (cause === 'asesinato') {
        killer = (ch.rivals || []).map(x => this.chars[x.id]).find(alive) || null;
        if (!killer && wasRuler && f0.alive) { const nr = this.chars[f0.ruler]; if (alive(nr) && nr.id !== ch.id && nr.how === 'usurpacion') killer = nr; }
      } else if (cause === 'ejecutado') {
        const fc = courtOf(this, ch), ru = fc && this.chars[fc.ruler];
        if (alive(ru) && ru.id !== ch.id) killer = ru;
      }
      // el soberano que descubrió la conjura / el sucesor de un asesinado
      if (killer && cause === 'ejecutado' && (ch.rivals || []).some(x => x.id === killer.id) && this.isRulerCh(killer)) this.psyEvent(killer, 'conjura', `la conjura de ${ch.name}`);
      if (cause === 'asesinato' && wasRuler && f0.alive) { const nr = this.chars[f0.ruler]; if (alive(nr) && nr.id !== ch.id && (!killer || killer.id !== nr.id)) this.psyEvent(nr, 'traicion', `el asesinato de ${ch.name}`); }
      // los suyos
      const kin = [];
      for (const id of ch.spouses || []) kin.push(this.chars[id]);
      for (const id of ch.children || []) kin.push(this.chars[id]);
      for (const id of [ch.father, ch.mother]) kin.push(this.chars[id]);
      const age = this.age(ch);
      for (const k of kin) {
        if (!k || !rel(k) || k.id === ch.id) continue;
        const child = k.father === ch.id || k.mother === ch.id, parent = ch.father === k.id || ch.mother === k.id;
        if (parent && age <= 40 && r.chance(0.7)) this.psyEvent(k, 'luto', `la muerte de ${gen(ch, 'su hijo', 'su hija')} ${ch.name}`);
        else if (!parent && !child && r.chance(0.5)) this.psyEvent(k, 'luto', `la muerte de ${gen(ch, 'su esposo', 'su esposa')} ${ch.name}`);
        if ((cause === 'asesinato' || cause === 'ejecutado') && killer && killer.id !== k.id && this.age(k) >= 16 && r.chance(0.55)) this.addAmbition(k, 'venganza', killer.id, { who: ch.name });
      }
    } catch (e) { console.error(e); }
    return res;
  };

  // guerras: victorias que envalentonan, derrotas que humillan
  const _endWar = P.endWar;
  P.endWar = function (war, outcome) {
    const res = _endWar.call(this, war, outcome);
    try {
      const r = this.rng, dur = this.year - war.start;
      const winners = outcome === 'A' ? war.att : outcome === 'D' ? war.def : [], losers = outcome === 'A' ? war.def : outcome === 'D' ? war.att : [];
      for (const fid of winners) {
        const F = this.factions[fid], ru = F && this.chars[F.ruler];
        if (alive(ru) && dur >= 2) { ru.wins = (ru.wins || 0) + 1; if (ru.psy || this.isRulerCh(ru)) this.psyEvent(ru, 'victoria', `la victoria en la ${war.name}`); }
      }
      for (const fid of losers) {
        const F = this.factions[fid], ru = F && this.chars[F.ruler];
        if (alive(ru) && Math.abs(war.score) >= 40 && dur >= 2) {
          this.psyEvent(ru, 'derrota', `la derrota en la ${war.name}`);
          const W = this.factions[winners[0]];
          if (W && W.alive && ru.psy && ru.psy.amb >= 55 && r.chance(0.3)) this.addAmbition(ru, 'conquistar', W.id);
        }
      }
      for (const id in war.heroes || {}) {
        const g = this.chars[id]; if (!alive(g)) continue;
        g.wins = (g.wins || 0) + war.heroes[id];
        const won = winners.some(fid => g.court === fid);
        if (won && g.rulerOf < 0 && dur >= 2) this.psyEvent(g, 'victoria', `sus victorias en la ${war.name}`);
      }
    } catch (e) { console.error(e); }
    return res;
  };

  // ───────── biografía
  P.ambLine = function (ch) {
    const done = (ch.amb || []).filter(a => a.done), failed = (ch.amb || []).filter(a => a.failed);
    const parts = [];
    const list = (arr) => arr.map(a => this.ambText(ch, a)).join(' y de ');
    if (done.length) parts.push(`Cumplió su ambición de ${list(done)}.`);
    if (failed.length) parts.push(ch.died != null ? `Murió sin ver cumplida su ambición de ${list(failed)}.` : `Vio frustrada su ambición de ${list(failed)}.`);
    const lg = ch.psyLog && ch.psyLog.length ? ch.psyLog[ch.psyLog.length - 1].txt : '';
    if (lg) parts.push(lg);
    return parts.join(' ');
  };
  const _bio = P.biography;
  P.biography = function (ch) {
    const out = _bio.call(this, ch);
    try { const t = this.ambLine(ch); if (t && out && out.length > 1) out.splice(out.length - 1, 0, [t]); } catch (e) { console.error(e); }
    return out;
  };

  // ───────── ficha
  const WORD = {
    amb: ['ambicios@', 'conformista'], pru: ['prudente', 'temerari@'], car: ['carismátic@', 'de trato áspero'], lea: ['leal', 'desleal'],
    cod: ['codicios@', 'desprendid@'], fan: ['fanátic@', 'escéptic@'], com: ['compasiv@', 'despiadad@'], par: ['desconfiad@', 'confiad@'],
    hon: ['honorable', 'carente de escrúpulos'], cur: ['curios@', 'de mente cerrada'], est: ['astut@', 'ingenu@'], tol: ['tolerante', 'intolerante'],
  };
  P.psyWords = function (ch, n) {
    const p = ch.psy; if (!p) return '';
    const ax = AX.map(k => [k, p[k], Math.abs(p[k] - 50)]).filter(x => x[2] >= 14).sort((a, b) => b[2] - a[2]).slice(0, n || 4);
    if (!ax.length) return 'de carácter equilibrado';
    return ax.map(([k, v, d]) => {
      let w = WORD[k][v >= 50 ? 0 : 1];
      if (k === 'fan' && v >= 50 && v < 80) w = 'piados@';
      return (d >= 38 && !/^(de|carente|sin)\b/.test(w) ? 'muy ' : '') + w.replace(/@/g, gen(ch, 'o', 'a'));
    }).join(', ');
  };
  const _pChar = U.pChar;
  U.pChar = function (ch) {
    const h = _pChar.call(this, ch);
    try {
      if (!ch || (!ch.psy && !(ch.amb && ch.amb.length))) return h;
      const s = this.sim;
      let b = '';
      if (ch.amb && ch.amb.length) {
        b += '<h3>AMBICIONES</h3>' + ch.amb.map(a => {
          const st = a.done ? `<span class="amb-ok">cumplida ✓</span> <span class="muted small">${PX.fmtYear(a.done)}</span>` : a.failed ? `<span class="amb-no">frustrada ✗</span> <span class="muted small">${PX.fmtYear(a.failed)}</span>` : '<span class="muted">en curso</span>';
          const sub = a.done ? `desde el ${PX.fmtYear(a.y)}` : a.failed ? `desde el ${PX.fmtYear(a.y)}${a.dead ? ' · la muerte se lo impidió' : ''}` : `desde el ${PX.fmtYear(a.y)}`;
          return `<div class="row"><span class="grow">${esc(cap(s.ambText(ch, a)))}<br><span class="muted small">${sub}</span></span><span class="num">${st}</span></div>`;
        }).join('');
      }
      if (ch.psy) {
        b += '<h3>CARÁCTER</h3><div class="row"><span class="grow">' + esc(cap(s.psyWords(ch, 4))) + '</span></div>';
        for (const l of ch.psyLog || []) b += `<div class="small muted amb-log">${esc(l.txt)}</div>`;
      }
      if (!b) return h;
      const j = h.indexOf('<h3>RASGOS');
      return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b;
    } catch (e) { return h; }
  };
})();
