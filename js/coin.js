// Fase 18 · economía avanzada agregada. Cada Estado tiene unas cuentas (producción, demanda, inflación, deuda, reservas,
// desigualdad, presión fiscal, paro, infraestructura, dependencia y concentración de la riqueza) que se recalculan cada
// cinco años a partir de lo que ya existe (cosechas, rutas, guerras, población, oro, era, casas de comercio y su deuda).
// De ahí salen una moneda propia con nombre, metal y envilecimiento; uniones monetarias y monedas internacionales;
// deuda pública, bancarrotas soberanas (que alimentan las de merchants.js), préstamos entre Estados, aranceles y
// sanciones; burbujas especulativas; revoluciones financieras; y sistemas económicos que cambian con la era, el gobierno,
// los estamentos, las ideologías, los pensadores y las crisis. Todo ello empuja la estabilidad, los estamentos y la política.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI && PX.UI.prototype, GOV = PX.GOV;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const has = (a, k) => !!a && a.indexOf(k) >= 0;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const fmt = n => (PX.fmtNum ? PX.fmtNum(Math.round(n)) : String(Math.round(n)));
  const ico = (k, c) => (PX.ico ? PX.ico(k, c) : '');
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  const DLf = (s, f) => (s.art(f) === 'el ' ? 'del ' : 'de la ');
  const ALf = (s, f) => (s.art(f) === 'el ' ? 'al ' : 'a la ');
  const txtOf = e => e.parts.map(p => (typeof p === 'string' ? p : (p && p.n) || '')).join('');
  const listF = (s, fs) => { const o = []; fs.forEach((f, i) => { if (i) o.push(i === fs.length - 1 ? ' y ' : ', '); o.push(s.art(f), s.rf(f)); }); return o; };

  // ───────── sistemas económicos
  const SYS = {
    subs: { n: 'economía de subsistencia', a: 'la ', de: 'de la ', ineq: 18, conc: 20, tax: 12, unemp: 4, prod: -8, inc: -0.02 },
    escl: { n: 'esclavismo', a: 'el ', de: 'del ', ineq: 48, conc: 50, tax: 20, unemp: 2, prod: 0, inc: 0 },
    feud: { n: 'feudalismo', a: 'el ', de: 'del ', ineq: 42, conc: 44, tax: 30, unemp: 6, prod: -2, inc: 0 },
    merc: { n: 'mercantilismo', a: 'el ', de: 'del ', ineq: 40, conc: 50, tax: 44, unemp: 9, prod: 6, inc: 0.05 },
    cap: { n: 'capitalismo industrial', a: 'el ', de: 'del ', ineq: 52, conc: 60, tax: 34, unemp: 14, prod: 12, inc: 0.08 },
    plan: { n: 'economía planificada', a: 'la ', de: 'de la ', ineq: 16, conc: 12, tax: 62, unemp: 3, prod: 2, inc: -0.02 },
    mixta: { n: 'economía mixta', a: 'la ', de: 'de la ', ineq: 32, conc: 36, tax: 50, unemp: 9, prod: 9, inc: 0.05 },
  };
  PX.ECOSYS = SYS;
  const SW = k => SYS[k].a + SYS[k].n;
  const SWHY = {
    escl: 'Las guerras traían cautivos por millares, y los campos, las minas y los talleres dependían ya de sus brazos.',
    feud: 'Los campesinos, ya sin cautivos que los reemplazaran, quedaron atados a la tierra de sus señores a cambio de su protección.',
    merc: 'Los mercaderes pesaban ya más que los señores: aduanas, monopolios y compañías con patente pasaron a ser política de Estado.',
    cap: 'Las fábricas, el vapor y los bancos lo cambiaron todo: quien tenía capital compraba trabajo y el mercado fijaba los precios.',
    plan: 'El Estado se hizo dueño de las fábricas y de la tierra, y los planes sustituyeron a los precios.',
    mixta: 'Tras las crisis, el mercado quedó vigilado por el Estado: seguros, pensiones, bancos centrales y servicios públicos.',
    subs: 'Los mercados se hundieron y cada comarca volvió a vivir de lo suyo.',
  };

  // ───────── monedas
  const UN = [ // [nombre, artículo, era mín., era máx.]
    ['dracma', 'la ', 2, 4], ['siclo', 'el ', 2, 4], ['óbolo', 'el ', 2, 4], ['denario', 'el ', 3, 5], ['sestercio', 'el ', 3, 5],
    ['dinar', 'el ', 4, 8], ['dirham', 'el ', 4, 6], ['sueldo', 'el ', 5, 6], ['florín', 'el ', 5, 7], ['ducado', 'el ', 5, 7],
    ['marco', 'el ', 5, 8], ['libra', 'la ', 5, 8], ['corona', 'la ', 5, 8], ['táler', 'el ', 6, 7], ['escudo', 'el ', 6, 8],
    ['peso', 'el ', 6, 8], ['franco', 'el ', 7, 8], ['lira', 'la ', 7, 8], ['rublo', 'el ', 7, 8],
  ];
  const METAL = { cobre: 'cobre', plata: 'plata', oro: 'oro', papel: 'papel' };
  const X = s => s.coinX || (s.coinX = { paper: null, fin: {}, intl: null, hold: null, lost: 0, hist: [], abolint: null, firstAbol: null, firstCoin: null });

  // límites de crónica: pocas entradas, buenas
  P.cgap = function (key, gap) {
    const T = this._cl || (this._cl = {});
    if (this.year - (T[key] != null ? T[key] : -999) < gap) return false;
    T[key] = this.year; return true;
  };
  P.clog = function (imp, type, parts, why) {
    const T = this._cl || (this._cl = {});
    if (imp === 2) { if (this.year - (T.c2 != null ? T.c2 : -999) < 14) imp = 1; else T.c2 = this.year; }
    const e = this.log(imp, type, parts, why);
    if (e && imp < 3 && e.imp > imp) e.imp = imp;
    return e;
  };

  // sucesos de rareza: el catálogo de legends.js no admite entradas ajenas, así que se registran aquí con el mismo formato
  const RDEF = [
    { k: 'monedaint', tier: 'excepcional', cat: 'Económico', type: 'politica', n: 'Una moneda se vuelve internacional', ext: true },
    { k: 'burbuja', tier: 'raro', cat: 'Económico', type: 'desastre', n: 'Una burbuja especulativa estalla', ext: true },
    { k: 'abolint', tier: 'legendario', cat: 'Económico', type: 'politica', n: 'La esclavitud, abolida en todo el mundo', ext: true },
  ];
  if (PX.RARE) for (const d of RDEF) if (!PX.RARE.some(x => x.k === d.k)) PX.RARE.push(d);
  const RB = {}; for (const d of RDEF) RB[d.k] = d;
  P.coinRare = function (k, parts, why) {
    const d = RB[k], tier = d.tier;
    const e = this.log(tier === 'raro' ? 2 : 3, d.type, parts, why);
    if (e) {
      e.rare = tier; e.rareK = k;
      if (tier !== 'raro') e.great = true;
      if (tier === 'legendario' || tier === 'mitico') { e.rareBig = true; if (e.imp < 4) { e.imp = 4; if (this.toastQ && this.toastQ.indexOf(e) < 0) this.toastQ.push(e); } }
      else if (tier === 'excepcional' ? e.imp < 3 : e.imp < 2) e.imp = tier === 'excepcional' ? 3 : 2;
      const a = this.rareSeen || (this.rareSeen = []);
      a.push({ k, y: this.year, tier, txt: txtOf(e), ev: e.id });
      if (a.length > 400) a.splice(0, a.length - 400);
    }
    (this.rareCool || (this.rareCool = {}))[k] = this.year; this.rareLast = this.year;
    const N = this.rareN || (this.rareN = {}); N[k] = (N[k] || 0) + 1;
    return e;
  };
  const rok = (s, tier) => (s.rareOk ? s.rareOk(tier) : true);

  // ───────── moneda: nombre, metal, uso
  P.coinOf = function (f) {
    const c = f && f.coin; if (!c) return null;
    if (c.union != null) { const u = (this.coinUnions || [])[c.union]; if (u && u.alive) { const L = this.factions[u.lead]; if (L && L.coin) return L.coin; } }
    return c;
  };
  P.coinTxt = function (f, cap) { const c = this.coinOf(f); if (!c) return ''; const t = c.art + c.name; return cap ? cap1(t) : t; };
  P.coinDe = function (f) { const c = this.coinOf(f); if (!c) return ''; return (c.art === 'el ' ? 'del ' : 'de la ') + c.name; };
  P.coinMetal = function (f) {
    const e = f.era, r = this.rng, hs = k => (this.hasRes ? this.hasRes(f, k) : false);
    if (e <= 2) return hs('plata') || hs('oro') ? 'plata' : 'cobre';
    if (e <= 5) return hs('oro') && r.chance(0.5) ? 'oro' : 'plata';
    if (e === 6) return this.housesIn && this.housesIn(f).length >= 2 && r.chance(0.35) ? 'papel' : hs('oro') && r.chance(0.4) ? 'oro' : 'plata';
    if (e === 7) return r.chance(0.55) ? 'papel' : 'oro';
    return 'papel';
  };
  P.coinName = function (f) {
    const r = this.rng, u = this.cultures[f.culture], e = f.era;
    let w = '';
    try { w = u && u.lang && PX.Lang ? PX.Lang.word(u.lang, r, 1, 2) : ''; } catch (er) { w = ''; }
    if (!w) w = f.baseName || f.name;
    if (r.chance(0.3)) { const lw = w.toLowerCase(); return { art: /a$/.test(lw) ? 'la ' : 'el ', name: lw }; }
    const opts = UN.filter(x => e >= x[2] && e <= x[3]);
    const un = opts.length ? r.pick(opts) : UN[0];
    return { art: un[1], name: un[0] + ' de ' + w };
  };
  P.mintCoin = function (f) {
    const nm = this.coinName(f);
    f.coin = { art: nm.art, name: nm.name, metal: this.coinMetal(f), y: this.year, debase: 0, union: null, hyper: null, refs: 0 };
    const x = X(this);
    if (x.firstCoin == null && f.era >= 2) { x.firstCoin = this.year; if (this.cgap('firstcoin', 9999)) this.clog(1, 'cultura', [cap1(this.art(f)), this.rf(f), ' acuña por primera vez moneda propia: ' + nm.art + nm.name + '.']); }
    return f.coin;
  };

  // ───────── restricciones de comercio (aranceles y sanciones)
  P.coinRestr = function (f) {
    const o = { sancR: 0, tarR: 0, sancI: 0, tarI: 0 };
    for (const t of this.coinTrade || []) {
      if (t.b === f.id) { if (t.k === 'sancion') o.sancR++; else o.tarR++; }
      if (t.a === f.id) { if (t.k === 'sancion') o.sancI++; else o.tarI++; }
    }
    return o;
  };

  // ───────── las cuentas del Estado
  const blankEco = () => ({ prod: 40, dem: 40, infl: 8, debt: 0, res: 30, ineq: 35, tax: 30, unemp: 5, infra: 10, dep: 5, conc: 35, debtAbs: 0, debtR: 0, owed: 0, emig: 0, crisis: -999, fin: null, y: 0 });
  P.ecoCalc = function (f) {
    const y = this.year, e = f.era, R = f.reforms || {}, r = this.rng;
    let pop = 0, pr = 0, routes = 0, n = 0;
    for (const id of f.cities) {
      const c = this.cities[id]; if (!c || !c.alive) continue;
      const p = Math.max(1, c.pop); pop += p; n++; pr += (c.eco ? c.eco.prosp : 0.6) * p; routes += c.routesN || 0;
    }
    if (!n) return;
    const prosp = pr / pop, init = !f.eco;
    const E = f.eco || (f.eco = blankEco());
    const sys = SYS[f.sys || 'subs'], est = f.est || null, rs = this.coinRestr(f), coin = this.coinOf(f) || { debase: 0, metal: 'cobre' };
    const dt = this.debtOf ? this.debtOf(f) : { tot: 0, by: [] };
    let foreign = 0, owed = 0;
    for (const x of dt.by) { const sc = this.cities[x.h.seat]; if (sc && sc.faction !== f.id) foreign += x.amt; }
    for (const l of this.coinLoans || []) if (l.b === f.id) { owed += l.amt; foreign += l.amt; }
    const inc = Math.max(8, f.income || 0), debtAbs = dt.tot + (f.pubDebt || 0) + owed, debtR = debtAbs / inc;
    const K = !!(this.crisis && this.crisis.y1 >= y && e >= 7);
    const bub = this.coinBub && this.coinBub.f === f.id ? this.coinBub : null;
    const hs = this.housesIn ? this.housesIn(f).length : 0;
    const mer = est ? est.mer : 10, ari = est ? est.ari : 12, nR = Object.keys(R).length;
    const T = {};
    T.conc = clamp(sys.conc + (mer - 14) * 0.5 + (ari - 14) * 0.3 + Math.min(10, hs * 3) + (bub ? 8 : 0) - (R.sufragio ? 4 : 0) - (R.sanidad ? 3 : 0), 3, 95);
    T.ineq = clamp(0.5 * sys.ineq + 0.4 * T.conc + 8 - nR * 1.5 + (e >= 7 && f.sys === 'cap' ? 4 : 0), 3, 95);
    T.prod = clamp(16 + e * 6.5 + prosp * 28 + Math.min(14, n * 1.1) + sys.prod + E.infra * 0.1 - (f.lastFamine && y - f.lastFamine < 15 ? 8 : 0) - Math.min(16, (f.wars || 0) * 4) - (f.decay || 0) * 20 - rs.sancR * 6 - rs.tarR * 2 + (bub ? 7 : 0) - (K ? 10 : 0), 5, 100);
    T.dem = clamp(22 + prosp * 45 + (100 - T.ineq) * 0.15 + Math.min(14, routes * 1.2) - E.unemp * 0.3 + (bub ? 8 : 0) - (K ? 8 : 0), 5, 100);
    T.unemp = clamp(sys.unemp + (E.prod - E.dem) * 0.3 + (1 - prosp) * 15 + (K ? 14 : 0) + (y - E.crisis < 12 ? 10 : 0) + rs.sancR * 5 + (e >= 7 ? 3 : 0), 0, 60);
    T.tax = clamp(sys.tax + Math.min(24, (f.wars || 0) * 8) + Math.min(20, debtR * 2.2) + (f.brokeUntil > y ? 8 : 0) + (e >= 8 ? 6 : 0), 3, 100);
    T.infra = clamp(e * 9 + Math.min(15, routes * 0.8) + hs * 2 + (R.sanidad ? 6 : 0) + (R.escuela ? 4 : 0), 3, 100);
    const issuer = X(this).intl && X(this).intl.f !== f.id ? this.factions[X(this).intl.f] : null;
    T.dep = clamp(foreign / inc * 9 + (f.overlord >= 0 ? 18 : 0) + (issuer && issuer.alive && f.partners && f.partners.has && f.partners.has(issuer.id) ? 10 : 0) + Math.min(10, (f.imports || []).length * 2), 0, 100);
    T.res = clamp((f.gold || 0) / (inc * 12) * 100, 0, 100);
    let ti = 5 + coin.debase * 0.45 + Math.min(22, (f.wars || 0) * 7) + Math.max(0, debtR - 5) * 1.8 + (coin.metal === 'papel' ? 5 : 0) + Math.max(0, E.dem - E.prod) * 0.25 + (K ? 10 : 0) + (f.brokeUntil > y ? 8 : 0) - (E.fin === 'central' ? 5 : E.fin ? 2 : 0);
    if (f.sys === 'plan') ti *= 0.55;
    if (coin.hyper != null && y - coin.hyper < 8) ti = 95;
    T.infl = clamp(ti, 0, 100);
    const k = init ? 1 : 0.35;
    for (const q of ['prod', 'dem', 'ineq', 'conc', 'unemp', 'tax', 'dep', 'res']) E[q] += (T[q] - E[q]) * k;
    E.infra += (T.infra - E.infra) * (init ? 1 : 0.15);
    E.infl += (T.infl - E.infl) * (init ? 1 : 0.5);
    E.debtAbs = debtAbs; E.debtR = debtR; E.owed = owed; E.debt = clamp(debtR * 7, 0, 100); E.y = y;
    if (bub) bub.lvl = Math.min(1, (y - bub.y0) / Math.max(1, bub.y1 - bub.y0));
    return E;
  };

  // ───────── paso por Estado (cada cinco años, escalonado)
  P.ecoOne = function (f) {
    const r = this.rng, y = this.year, e = f.era;
    if (!f.sys) { f.sys = this.sysTarget(f); f.sysY = y; f.sysHist = [{ k: f.sys, y }]; }
    if (!f.coin && e >= 2 && f.cities.length >= 3) this.mintCoin(f);
    // deuda pública propia: se endeuda en la guerra y amortiza en la paz
    const inc = Math.max(8, f.income || 0);
    if (e >= 4) {
      if ((f.wars || 0) > 0) f.pubDebt = Math.min(inc * 30, (f.pubDebt || 0) + inc * r.range(0.4, 1.2) * Math.min(2, f.wars) * (e >= 5 ? 1 : 0.5));
      else if (f.pubDebt) f.pubDebt = Math.max(0, f.pubDebt - (f.gold > inc * 5 ? inc * 0.8 : inc * 0.15));
      if (f.pubDebt) f.gold = Math.max(0, f.gold - f.pubDebt * 0.06);
    }
    this.ecoCalc(f);
    const E = f.eco;
    try { this.coinEvents(f); } catch (er) { console.error(er); }
    try { this.sysStep(f); } catch (er) { console.error(er); }
    try { this.finStep(f); } catch (er) { console.error(er); }
    try { this.ecoEffects(f); } catch (er) { console.error(er); }
    if (E.debtR >= 11 && e >= 3 && y - (f.sovDefault || -999) > 40 && (f.gold < inc * 2 || E.infl > 40 || (f.wars || 0) > 0) && r.chance(0.35)) this.sovBankrupt(f);
  };
  P.ecoStep = function () {
    const y = this.year;
    for (const f of this.factions) {
      if (!f.alive || !f.cities.length || f.era < 1 || (y + f.id) % 5 !== 2) continue;
      try { this.ecoOne(f); } catch (e) { console.error(e); }
    }
  };

  // ───────── eventos de la moneda: envilecimiento, reforma, hiperinflación
  P.coinEvents = function (f) {
    const r = this.rng, y = this.year, E = f.eco, c = f.coin; if (!c) return;
    const own = c.union == null;
    const big = f.cities.length >= 8, inc = Math.max(8, f.income || 0);
    // el metal progresa con la era: se cambia con una reforma
    const want = f.era >= 8 ? 'papel' : f.era >= 7 && c.metal !== 'papel' && c.metal !== 'oro' ? 'oro' : f.era >= 3 && c.metal === 'cobre' ? 'plata' : c.metal;
    if (own && want !== c.metal && r.chance(0.4)) { this.coinReform(f, 'metal', want); return; }
    if (f.era >= 7 && c.metal === 'oro' && r.chance(0.05) && own) { this.coinReform(f, 'metal', 'papel'); return; }
    if (!own) return;
    // guerras caras: se rebaja la moneda (o se imprime sin respaldo)
    if ((f.wars || 0) > 0 && f.gold < inc * 5 && r.chance(0.2 + Math.min(0.2, c.debase / 250))) {
      const was = c.debase; c.debase = Math.min(100, c.debase + r.int(5, 12));
      if (was < 40 && c.debase >= 40 && f.cities.length >= 5 && this.cgap('debase', 14)) {
        const pap = c.metal === 'papel';
        this.clog(big ? 2 : 1, 'politica', [cap1(this.art(f)), this.rf(f), pap ? ' imprime moneda sin respaldo para pagar la guerra: ' : ' rebaja la ley de ', pap ? '' : this.coinTxt(f) + '.', pap ? this.coinTxt(f) + ' pierde valor cada año.' : ''],
          pap ? 'Los billetes no costaban nada de hacer. Los precios, en cambio, subían cada primavera, y los soldados cobraban en papel que nadie quería.' : 'La corte mezcló cobre con la plata para acuñar más monedas con el mismo metal. Los mercaderes lo notaron a los pocos meses: los precios subieron, y con ellos el descontento.');
      }
    } else if ((f.wars || 0) === 0 && c.debase > 0) c.debase = Math.max(0, c.debase - 2);
    // hiperinflación (rara): la tarea de quien lleva años imprimiendo
    if (E.infl >= 80 && c.debase >= 60 && (c.hyper == null || y - c.hyper > 150) && f.era >= 3 && f.cities.length >= 4 && r.chance(0.15)) {
      const cool = (this.rareCool || {}).inflac;
      if (rok(this, 'raro') && (cool == null || y - cool >= 80) && this.rareLog) {
        c.hyper = y; f.gold = 0; f.prestige = Math.max(0, (f.prestige || 0) - 2);
        for (const id of f.cities) { const ci = this.cities[id]; if (ci) ci.stability = Math.max(0, ci.stability - 0.12); }
        E.infl = 95; E.crisis = y;
        this.rareLog('inflac', ['La moneda de ', this.art(f), this.rf(f), ' pierde su valor de un día para otro: para comprar pan hay que llevar el dinero en carretillas.'], c.metal === 'papel' ? 'Durante años se había pagado la guerra con billetes recién impresos; un día nadie quiso aceptarlos.' : 'La corte había pagado la guerra rebajando la plata de las monedas, una vez, y otra, y otra.');
      }
    }
    // reforma monetaria tras el envilecimiento o la hiperinflación
    if ((c.debase >= 45 && (f.wars || 0) === 0 && r.chance(0.4)) || c.debase >= 75 || (c.hyper != null && y - c.hyper >= 6 && y - c.hyper < 20 && !c.hyperRef)) this.coinReform(f, 'crisis');
  };
  P.coinReform = function (f, how, metal) {
    const r = this.rng, c = f.coin, E = f.eco, big = f.cities.length >= 8, x = X(this);
    const old = c.art + c.name, oldM = c.metal;
    if (how === 'crisis') {
      if (c.hyper != null) c.hyperRef = true;
      const fresh = c.hyper != null || r.chance(0.5);
      if (fresh) { const nm = this.coinName(f); c.art = nm.art; c.name = nm.name; }
      c.debase = 4; E.infl *= 0.5; c.refs = (c.refs || 0) + 1;
      if (this.cgap('coinref', 12) && f.cities.length >= 4) this.clog(big ? 2 : 1, 'politica', [cap1(this.art(f)), this.rf(f), fresh ? ' retira la moneda vieja y lanza ' + c.art + c.name + '.' : ' reforma su moneda y devuelve a ' + old + ' su valor.'],
        'Los ministros prometieron que esta vez habría tanto metal como monedas. Tardaron una generación en convencer al mercado.');
      return;
    }
    c.metal = metal || c.metal; c.refs = (c.refs || 0) + 1;
    if (c.metal === 'papel' && oldM !== 'papel') {
      const first = x.paper == null; if (first) x.paper = { f: f.id, y: this.year };
      if (first || this.cgap('paper', 25)) this.clog(first ? 2 : 1, 'tecnologia', [cap1(this.art(f)), this.rf(f), first ? ' emite el primer papel moneda del mundo: ' : ' adopta el papel moneda: ', c.art + c.name + '.'],
        first ? 'Un billete no valía nada por sí mismo; valía lo que todos creyeran que valía. Los banqueros lo entendieron antes que los reyes.' : 'Los cofres de plata dejaron de viajar: bastaba un papel firmado por el banco.');
    } else if (this.cgap('metalref', 20) && f.cities.length >= 6) this.clog(1, 'politica', [cap1(this.art(f)), this.rf(f), ` pasa a acuñar ${c.art}${c.name} en ${METAL[c.metal]}.`]);
    E.infl *= 0.85;
  };

  // ───────── uniones monetarias
  P.unionStep = function () {
    const y = this.year, r = this.rng, Us = this.coinUnions || (this.coinUnions = []);
    for (const u of Us) {
      if (!u.alive) continue;
      const L = this.factions[u.lead];
      u.members = u.members.filter(id => {
        const m = this.factions[id]; if (!m || !m.alive || !m.coin) return false;
        if (id === u.lead) return !!(L && L.alive);
        const rl = this.peekRel(id, u.lead);
        return !!rl && rl.st === 'alianza';
      });
      if (!L || !L.alive || u.members.length < 2) {
        u.alive = false;
        for (const f of this.factions) if (f.coin && f.coin.union === u.id) f.coin.union = null;
        if (L && L.alive && this.cgap('unbreak', 15)) this.clog(1, 'politica', ['Se disuelve la unión monetaria de ', this.art(L), this.rf(L), ': cada Estado vuelve a su propia moneda.']);
        continue;
      }
      for (const f of this.factions) if (f.coin && f.coin.union === u.id && u.members.indexOf(f.id) < 0) f.coin.union = null;
    }
    if (y % 20 !== 1) return;
    for (const [k, rl] of this.rels) {
      if (rl.st !== 'alianza' || y - (rl.since || y) < 25) continue;
      const a = this.factions[Math.floor(k / 100000)], b = this.factions[k % 100000];
      if (!a || !b || !a.alive || !b.alive || a.era < 3 || b.era < 3 || a.cities.length < 3 || b.cities.length < 3 || !a.coin || !b.coin) continue;
      if (a.coin.union != null || b.coin.union != null) continue;
      const same = a.culture === b.culture || (a.bloc != null && a.bloc >= 0 && a.bloc === b.bloc);
      if (!r.chance(0.05 + (same ? 0.07 : 0) + (a.gov === 'confederacion' || b.gov === 'confederacion' ? 0.05 : 0))) continue;
      const lead = (a.income || 0) >= (b.income || 0) ? a : b, oth = lead === a ? b : a;
      const u = { id: Us.length, lead: lead.id, members: [lead.id, oth.id], y, alive: true };
      Us.push(u); a.coin.union = u.id; b.coin.union = u.id; lead.coin.union = u.id;
      const bigU = a.cities.length + b.cities.length >= 14;
      if (bigU || this.cgap('union', 20)) this.clog(bigU ? 2 : 1, 'diplomacia', [cap1(this.art(a)), this.rf(a), ' y ', this.art(b), this.rf(b), ' forman una unión monetaria: ambos pagarán en ', this.coinTxt(lead), '.'],
        'Los mercaderes de las dos orillas perdían un tercio de cada trato en el cambio de monedas. Los ministros acabaron por darles la razón.');
      break;
    }
  };

  // ───────── la moneda internacional
  P.intlStep = function () {
    const y = this.year, x = X(this);
    if (this.leadingEra() < 3) return;
    let best = null, sec = null;
    for (const f of this.factions) {
      if (!f.alive || !f.coin || f.era < 3 || f.cities.length < 3) continue;
      const s = (f.income || 0) + (f.partners ? f.partners.size : 0) * 3 + Math.min(f.gold || 0, 3000) * 0.01;
      if (!best || s > best.s) { sec = best; best = { f, s }; } else if (!sec || s > sec.s) sec = { f, s };
    }
    if (!best) return;
    const lead = !sec || best.s >= sec.s * 1.2;
    if (lead && x.hold && x.hold.f === best.f.id) x.hold.n++; else x.hold = lead ? { f: best.f.id, n: 1 } : null;
    if (x.intl && !x.intl.y1) {
      if (!x.hold || x.hold.f !== x.intl.f) x.lost++; else x.lost = 0;
      if (x.lost >= 3) {
        const o = this.factions[x.intl.f]; x.intl.y1 = y; x.lost = 0; x.hist.push({ f: x.intl.f, y0: x.intl.y, y1: y });
        if (o && o.coin && this.cgap('intlend', 40)) this.clog(1, 'politica', [cap1(this.coinTxt(o)), ' deja de ser la moneda de referencia del mundo.'], 'Otros puertos, otros bancos y otras monedas más fiables le habían quitado los mercaderes.');
        x.intl = null;
      }
      return;
    }
    if (!x.hold || x.hold.n < 8 || best.f.era < 4 || !rok(this, 'excepcional')) return;
    const f = best.f;
    x.intl = { f: f.id, y };
    this.coinRare('monedaint', [cap1(this.coinTxt(f)), ', moneda ', DLf(this, f), this.rf(f), ', es hoy aquella en que se pagan los tratos de medio mundo: desde hace ' + (x.hold.n * 10) + ' años los mercaderes la prefieren a la suya propia.'],
      'Nadie lo decretó. Sus monedas no se rebajaron nunca, sus puertos no cerraron nunca, y quien quería ahorrar lo hacía en ella.');
  };

  // ───────── quiebra soberana (alimenta las de merchants.js y economy.js)
  P.sovBankrupt = function (f) {
    const y = this.year, r = this.rng, E = f.eco, n0 = this.chron.length;
    const d = this.debtOf ? this.debtOf(f) : { by: [] };
    for (const x of d.by.slice(0, 2)) if (x.h.alive) { try { this.sovDefault(x.h, f); } catch (e) { console.error(e); } }
    const L = (this.coinLoans || []).filter(l => l.b === f.id), lenders = [];
    for (const l of L) {
      const g = this.factions[l.l]; if (!g || !g.alive) continue;
      lenders.push(g);
      const rl = this.getRel(g.id, f.id); rl.op = Math.max(-100, rl.op - 35);
      g.prestige = Math.max(0, (g.prestige || 0) - 0.5);
    }
    this.coinLoans = (this.coinLoans || []).filter(l => l.b !== f.id);
    f.pubDebt = (f.pubDebt || 0) * 0.35;
    f.noCredit = y + 25; f.sovDefault = y; f.brokeUntil = y + 12; if (f.cities.length >= 4) f.lastBroke = y;
    f.decay = Math.min(1, (f.decay || 0) + 0.03);
    if (this.econ && this.econ.broke) { this.econ.broke.push({ y, f: f.id }); if (this.econ.broke.length > 100) this.econ.broke.shift(); }
    for (const id of f.cities) { const c = this.cities[id]; if (c) c.stability = Math.max(0.05, c.stability - 0.06); }
    if (f.coin && f.coin.union == null) f.coin.debase = Math.min(100, f.coin.debase + r.int(8, 15));
    E.crisis = y; E.debtR *= 0.5; E.debt = clamp(E.debtR * 7, 0, 100);
    if ((this.chron.length === n0 || lenders.length) && f.cities.length >= 6 && this.cgap('sovb', 12)) {
      const g = lenders.length ? lenders.slice(0, 2) : null;
      this.clog(f.cities.length >= 10 ? 2 : 1, 'politica', [cap1(this.art(f)), this.rf(f), ' declara la bancarrota soberana', ...(g ? [': deja de pagar a ', ...listF(this, g), '.'] : ['.'])],
        `Debía ${fmt(E.debtAbs)} monedas, muchas más de lo que cobraba en años. Durante una generación ningún prestamista volvió a fiarse de ${f.name}.`);
    }
    // el acreedor ofendido puede responder con las armas
    for (const g of lenders) {
      if (g.era >= 4 && g.cities.length > f.cities.length * 1.5 && g.mil > f.mil * 1.5 && !g.wars && !f.wars && r.chance(0.06) && this.startWar) {
        try { this.startWar([g], [f], 'conquista', { cause: { k: 'deuda', why: `${f.name} no pagó lo que debía a ${g.name}, y sus cañones fueron a cobrarlo.` } }); } catch (e) { console.error(e); }
        break;
      }
    }
  };

  // ───────── préstamos entre Estados
  P.loanStep = function () {
    const y = this.year, r = this.rng, L = this.coinLoans || (this.coinLoans = []);
    if (L.length >= 40) return;
    const bors = this.factions.filter(f => f.alive && f.era >= 3 && f.cities.length >= 2 && !(f.noCredit > y) && f.overlord < 0 && ((f.wars || 0) > 0 || f.gold < (f.income || 0) * 4) && (!f.eco || f.eco.debtR < 9));
    if (!bors.length) return;
    const lends = this.factions.filter(f => f.alive && f.era >= 4 && f.cities.length >= 3 && (f.income || 0) >= 10 && f.gold >= (f.income || 0) * 24 && L.filter(l => l.l === f.id).length < 4);
    if (!lends.length) return;
    for (const b of bors) {
      if (!r.chance(0.35)) continue;
      const cands = lends.filter(g => g !== b && (g.neighbors.indexOf(b.id) >= 0 || (g.partners && g.partners.has && g.partners.has(b.id))));
      const ok = cands.filter(g => { const rl = this.peekRel(g.id, b.id); return !rl || (rl.st !== 'guerra' && rl.op > -30); });
      const g = r.weighted(ok, q => q.gold * (b.partners && b.partners.has && b.partners.has(q.id) ? 2 : 1)); if (!g) continue;
      const amt = Math.round(clamp((b.income || 10) * r.int(2, 5), 20, g.gold * 0.3));
      if (amt < 20) continue;
      L.push({ l: g.id, b: b.id, amt, y, arr: 0 });
      g.gold -= amt; b.gold += amt;
      if (amt >= 60 && this.cgap('iloan', 15)) this.clog(1, 'diplomacia', [cap1(this.art(g)), this.rf(g), ` presta ${fmt(amt)} monedas `, ALf(this, b), this.rf(b), '.'], b.wars ? `${b.name} necesitaba pagar a sus soldados y ningún banquero propio le adelantaba tanto.` : `Las arcas de ${b.name} estaban vacías, y los ministros de ${g.name} vieron en ello una oportunidad.`);
    }
  };
  P.loanPay = function () {
    const y = this.year, r = this.rng, L = this.coinLoans; if (!L || !L.length) return;
    const bad = new Set(), keep = [];
    for (const l of L) {
      const g = this.factions[l.l], b = this.factions[l.b];
      if (!g || !g.alive || !b || !b.alive) continue;
      const it = l.amt * 0.08;
      if (b.gold >= it * 1.2) { b.gold -= it; g.gold += it; l.arr = 0; } else l.arr = (l.arr || 0) + 1;
      if (l.arr >= 2) { bad.add(b.id); continue; }
      if (y - l.y > 25 && b.gold > l.amt * 1.5 && r.chance(0.25)) { b.gold -= l.amt; g.gold += l.amt; continue; }
      keep.push(l);
    }
    this.coinLoans = keep;
    for (const id of bad) { const b = this.factions[id]; if (b && b.alive && b.eco) this.sovBankrupt(b); }
    // dependencia: el que debe casi todo a un solo prestamista pierde su libertad
    const by = new Map();
    for (const l of this.coinLoans) { let m = by.get(l.b); if (!m) by.set(l.b, m = new Map()); m.set(l.l, (m.get(l.l) || 0) + l.amt); }
    for (const [bid, m] of by) {
      const b = this.factions[bid]; if (!b || !b.alive) continue;
      let tot = 0, topId = -1, top = 0; for (const [gid, a] of m) { tot += a; if (a > top) { top = a; topId = gid; } }
      const g = this.factions[topId]; if (!g || !g.alive || top / tot < 0.7 || tot < Math.max(30, (b.income || 0) * 6)) continue;
      const rl = this.getRel(g.id, b.id); rl.op = Math.max(-100, rl.op - 3);
      const oldest = Math.min(...this.coinLoans.filter(l => l.b === bid && l.l === topId).map(l => l.y));
      if (y - oldest >= 15 && g.cities.length >= b.cities.length * 2 && b.cities.length <= 6 && b.overlord < 0 && g.overlord < 0 && rl.st !== 'guerra' && r.chance(0.05)) {
        b.overlord = g.id; b.subj = 'vasallo'; b.subjY = y;
        this.clog(2, 'diplomacia', [cap1(this.art(b)), this.rf(b), ' pierde su independencia: sus aduanas y sus impuestos pasan a manos de ', this.art(g), this.rf(g), ' y queda como vasallo.'],
          `Debía ${fmt(tot)} monedas casi todas a ${g.name}. Cuando no pudo pagar, sus acreedores no pidieron el dinero: pidieron las llaves.`);
      }
    }
  };

  // ───────── aranceles y sanciones
  P.tradeWarStep = function () {
    const y = this.year, r = this.rng, T = this.coinTrade || (this.coinTrade = []);
    this.coinTrade = T.filter(t => {
      const a = this.factions[t.a], b = this.factions[t.b];
      if (!a || !b || !a.alive || !b.alive || y >= t.until) return false;
      const rl = this.getRel(a.id, b.id);
      if (rl.st === 'guerra') return false;
      rl.op = Math.max(-100, rl.op - (t.k === 'sancion' ? 2 : 1));
      if (rl.op > 18) { if (t.k === 'sancion' && this.cgap('lift', 45)) this.clog(1, 'diplomacia', [cap1(this.art(a)), this.rf(a), ' levanta las sanciones contra ', this.art(b), this.rf(b), '.']); return false; }
      return true;
    });
    const live = this.coinTrade; if (live.length >= 12) return;
    const cold = this.cold && this.cold.y1 == null;
    for (const a of this.factions) {
      if (!a.alive || a.era < 4 || a.cities.length < 3 || a.overlord >= 0) continue;
      if (live.filter(t => t.a === a.id).length >= 2) continue;
      for (const id of a.neighbors.concat(a.partners ? [...a.partners] : [])) {
        const b = this.factions[id]; if (!b || !b.alive || b.cities.length < 2 || b.overlord >= 0 || live.some(t => (t.a === a.id && t.b === id) || (t.a === id && t.b === a.id))) continue;
        const rl = this.peekRel(a.id, id); if (!rl || rl.st === 'guerra' || rl.op > -12) continue;
        const bloc = cold && a.bloc != null && a.bloc >= 0 && b.bloc >= 0 && a.bloc !== b.bloc;
        const opp = this.ideoRel && this.ideoRel(a, b) < 0;
        let k = null;
        if (a.era >= 5 && (rl.op < -35 || bloc || opp) && r.chance(bloc ? 0.1 : 0.04)) k = 'sancion';
        else if ((rl.trade || 0) >= 2 && (b.income || 0) > (a.income || 0) * 1.2 && has(['merc', 'plan', 'feud'], a.sys) && r.chance(0.05)) k = 'arancel';
        if (!k) continue;
        const t = { k, a: a.id, b: id, y, until: y + r.int(15, 40) };
        live.push(t);
        const bigP = a.cities.length >= 8 && b.cities.length >= 6;
        if (k === 'sancion' && this.cgap(bigP ? 'sancB' : 'sanc', bigP ? 25 : 40)) this.clog(bigP ? 2 : 1, 'diplomacia', [cap1(this.art(a)), this.rf(a), ' impone sanciones económicas a ', this.art(b), this.rf(b), '.'],
          bloc ? 'Los dos bloques se disputaban el mundo, y cada barco que cruzaba la frontera se convirtió en un arma.' : `Las relaciones con ${b.name} llevaban años deteriorándose; cerrar los puertos era más barato que declarar la guerra.`);
        else if (k === 'arancel' && bigP && this.cgap('tariff', 25)) this.clog(1, 'diplomacia', [cap1(this.art(a)), this.rf(a), ' sube los aranceles a las mercancías de ', this.art(b), this.rf(b), '.'], 'Sus talleres no podían competir con los géneros extranjeros, más baratos y mejores.');
        break;
      }
    }
  };

  // ───────── burbujas especulativas
  const BUBS = [
    { e: [5, 6], g: ['los bulbos de {W}', 'la fiebre de los bulbos de {W}'] },
    { e: [5, 6], g: ['las perlas de {W}', 'la fiebre de las perlas de {W}'] },
    { e: [5, 7], g: ['las acciones de la Compañía de {W}', 'la burbuja de la Compañía de {W}'] },
    { e: [7, 7], g: ['las acciones de los ferrocarriles de {W}', 'la manía ferroviaria de {W}'] },
    { e: [7, 8], g: ['las minas de plata de {W}', 'la fiebre de la plata de {W}'] },
    { e: [8, 8], g: ['los solares de {W}', 'la burbuja inmobiliaria de {W}'] },
    { e: [8, 8], g: ['las acciones de las empresas de {W}', 'la burbuja de las empresas de {W}'] },
  ];
  P.bubbleStep = function () {
    const y = this.year, r = this.rng, B = this.coinBub;
    if (B) {
      if (y < B.y1) return;
      this.coinBub = null;
      const f = this.factions[B.f]; if (!f || !f.alive) return;
      const E = f.eco || blankEco();
      f.gold *= 0.5; E.crisis = y; E.unemp = Math.min(60, E.unemp + 10); E.prod = Math.max(5, E.prod - 8);
      for (const id of f.cities) { const c = this.cities[id]; if (c) c.stability = Math.max(0.05, c.stability - 0.1); }
      if (this.housesIn) for (const h of this.housesIn(f)) h.wealth = Math.max(0, h.wealth * 0.7);
      for (const p of f.partners || []) { const g = this.factions[p]; if (g && g.alive && g.eco && g.eco.dep >= 40) for (const id of g.cities) { const c = this.cities[id]; if (c) c.stability = Math.max(0.05, c.stability - 0.04); } }
      const parts = ['Estalla ', B.fever, ': los precios de ' + B.good + ', multiplicados por cien en una década, caen a la nada en una semana, y con ellos las fortunas de ', this.art(f), this.rf(f), '.'];
      const why = 'Todos compraban porque todos compraban, y nadie se preguntó para qué servía lo que compraban. Cuando los primeros vendieron, ya no quedaba nadie a quien vendérselo.';
      if (rok(this, 'raro')) this.coinRare('burbuja', parts, why); else if (this.cgap('bub', 30)) this.clog(1, 'desastre', parts, why);
      return;
    }
    if (y % 10 !== 8) return;
    const c = this.factions.filter(f => f.alive && f.era >= 5 && f.cities.length >= 4 && f.eco && (f.est ? f.est.mer >= 18 : f.partners && f.partners.size >= 3) && (f.income || 0) >= 20 && f.gold > (f.income || 0) * 10);
    if (!c.length || !r.chance(0.05)) return;
    const f = r.pick(c), u = this.cultures[f.culture];
    const opts = BUBS.filter(b => f.era >= b.e[0] && f.era <= b.e[1]); if (!opts.length) return;
    const d = r.pick(opts);
    let w = ''; try { w = u && u.lang ? PX.Lang.word(u.lang, r, 1, 2) : ''; } catch (e) { w = ''; }
    if (!w) w = f.baseName || f.name;
    this.coinBub = { f: f.id, y0: y, y1: y + r.int(10, 18), good: d.g[0].replace('{W}', w), fever: d.g[1].replace('{W}', w), lvl: 0 };
  };

  // ───────── revoluciones financieras: banco público, bolsa y banco central
  const FIN = [
    { k: 'banco', e: 5, hs: 1, n: 'un banco público', w: 'Por primera vez, el Estado pedía prestado a un banco suyo y no al de un particular.' },
    { k: 'bolsa', e: 6, hs: 2, prev: 'banco', n: 'una bolsa de valores', w: 'Las deudas del reino y las acciones de las compañías se compraban y se vendían a diario, a la vista de todos.' },
    { k: 'central', e: 7, hs: 2, prev: 'bolsa', n: 'un banco central', w: 'Un solo banco, con el monopolio de emitir moneda, decidía ya cuánto dinero había en el reino.' },
  ];
  P.finStep = function (f) {
    const E = f.eco, r = this.rng, x = X(this);
    if (!E || f.cities.length < 4 || (f.est && f.est.mer < 14)) return;
    const hs = this.housesIn ? this.housesIn(f).length : 0;
    const st = FIN[['banco', 'bolsa', 'central'].indexOf(E.fin) + 1];
    if (st && (f.era < st.e || hs < st.hs)) return;
    if (!st || !r.chance(0.12)) return;
    E.fin = st.k; E.finY = this.year;
    const first = !x.fin[st.k]; if (first) x.fin[st.k] = { f: f.id, y: this.year };
    if (first) this.clog(2, 'politica', [cap1(this.art(f)), this.rf(f), ' crea ' + st.n + ': el primero del mundo.'], st.w);
    else if (this.cgap('fin' + st.k, 25)) this.clog(1, 'politica', [cap1(this.art(f)), this.rf(f), ' crea ' + st.n + '.'], st.w);
  };

  // ───────── sistemas económicos
  P.sysTarget = function (f) {
    const e = f.era, est = f.est || {}, R = f.reforms || {}, id = f.ideo, G = GOV[f.gov] || {}, n = f.cities.length;
    const mer = est.mer != null ? est.mer : 10;
    const merc = has(['mercante', 'liga', 'compania', 'republica', 'constitucional', 'federacion'], f.gov);
    const tribal = has(['tribu', 'jefatura', 'horda', 'ancianos', 'pirata'], f.gov);
    const comm = has(['popular', 'regimen', 'junta'], f.gov);
    if (e <= 1) return 'subs';
    if (e <= 3) return !R.esclavitud && n >= 3 && !(tribal && n < 4) ? 'escl' : 'subs';
    if (e === 4) return tribal && n < 4 ? 'subs' : R.esclavitud ? 'feud' : 'escl';
    if (e === 5) return merc && mer >= 24 ? 'merc' : 'feud';
    if (e === 6) return merc || mer >= 16 ? 'merc' : 'feud';
    if (e === 7) return id === 'socialismo' && comm ? 'plan' : f.gov === 'popular' ? 'plan' : merc || mer >= 12 || id === 'liberalismo' ? 'cap' : 'merc';
    if (id === 'socialismo' && (comm || G.elective)) return 'plan';
    if (f.gov === 'popular') return 'plan';
    return id === 'liberalismo' || (merc && mer >= 22 && !R.sanidad) ? 'cap' : 'mixta';
  };
  P.thinkerOf = function (f) {
    for (const id of this.figures || []) {
      const ch = this.chars[id];
      if (ch && ch.died == null && ch.fig && ch.fig.f === f.id && (ch.fig.k === 'sabio' || ch.fig.k === 'reformador') && (ch.fame || 0) >= 4 && this.age(ch) >= 25) return ch;
    }
    return null;
  };
  P.sysStep = function (f) {
    const y = this.year, r = this.rng, e = f.era, E = f.eco, R = f.reforms || {};
    f.reforms = f.reforms || R;
    // abolición de la esclavitud por vía propia (los pensadores de figures.js la abolen por la suya)
    if (e >= 6 && !f.reforms.esclavitud && f.cities.length >= 2) {
      const p = 0.012 + (f.est ? f.est.int * 0.0015 : 0) + (f.ideo === 'liberalismo' ? 0.03 : 0) + (E && E.infl > 30 ? 0 : 0);
      if (r.chance(p)) this.abolishSlavery(f, false);
    }
    let tgt = this.sysTarget(f), cur = f.sys;
    // la crisis o el fracaso empujan hacia otro sistema
    const crisis = E && y - E.crisis < 12;
    if (e >= 7 && cur === 'cap' && crisis && r.chance(0.3)) tgt = f.ideo === 'socialismo' ? 'plan' : 'mixta';
    if (e >= 8 && cur === 'plan' && E && E.prod < 32 && E.infl > 25 && r.chance(0.25)) tgt = 'mixta';
    if (tgt === cur) return;
    const forced = (cur === 'escl' && (R.esclavitud || e >= 6)) || (cur === 'subs' && e >= 4 && f.cities.length >= 3) || (cur === 'feud' && e >= 7) || (cur === 'merc' && e >= 8 && tgt !== 'merc');
    if (!forced && !crisis && f.sysY != null && y - f.sysY < 45) return;
    const th = this.thinkerOf(f);
    if (!r.chance(0.22 + (th ? 0.35 : 0) + (crisis ? 0.3 : 0) + (forced ? 0.5 : 0))) return;
    this.sysChange(f, tgt, th, crisis);
  };
  P.sysChange = function (f, to, th, crisis) {
    const y = this.year, from = f.sys;
    f.sys = to; f.sysY = y; (f.sysHist || (f.sysHist = [])).push({ k: to, y }); if (f.sysHist.length > 12) f.sysHist.shift();
    const big = f.cities.length >= 8, rank = this.factions.filter(x => x.alive && x.cities.length > f.cities.length).length < 4;
    if (!(big || rank) && !this.cgap('sys', 6)) return;
    if (f.cities.length < 3) return;
    let why = (SWHY[to] || '') + (th ? ` Los escritos de ${th.name} habían preparado el terreno.` : '') + (crisis ? ' La crisis había desacreditado el sistema anterior.' : '');
    if (from === 'escl' && to === 'feud') why = SWHY.feud;
    this.clog(big || rank ? 2 : 1, 'politica', [cap1(this.art(f)), this.rf(f), ' abandona ' + SW(from) + ' y adopta ' + SW(to) + '.'], why);
  };
  P.abolishSlavery = function (f, quiet) {
    const y = this.year, x = X(this), first = x.firstAbol == null;
    f.reforms = f.reforms || {}; f.reforms.esclavitud = y;
    if (first) x.firstAbol = { f: f.id, y };
    if (f.sys === 'escl') { f.sys = this.sysTarget(f); f.sysY = y; (f.sysHist || (f.sysHist = [])).push({ k: f.sys, y }); }
    if (quiet) return;
    const big = f.cities.length >= 8;
    if (first || big || this.cgap('abol', 20)) this.clog(first || big ? 2 : 1, 'politica', [cap1(this.art(f)), this.rf(f), first ? ' es el primer Estado en abolir la esclavitud.' : ' abole la esclavitud.'],
      'Hubo quien lo llamó la ruina de la economía. Hubo quien lloró de alegría en los puertos. Los dueños de esclavos fueron indemnizados; los esclavos, no.');
  };
  P.abolStep = function () {
    const x = X(this), y = this.year;
    if (x.abolint) return;
    const fs = this.factions.filter(f => f.alive && f.era >= 6 && f.cities.length >= 2);
    if (fs.length < 5) return;
    const done = fs.filter(f => f.reforms && f.reforms.esclavitud);
    if (done.length < 4 || done.length / fs.length < 0.7 || !this.rng.chance(0.25) || !rok(this, 'legendario')) return;
    const rest = fs.filter(f => !(f.reforms && f.reforms.esclavitud));
    for (const f of rest) this.abolishSlavery(f, true);
    for (const f of this.factions) if (f.alive && f.sys === 'escl') { f.sys = this.sysTarget(f); f.sysY = y; }
    x.abolint = { y, n: fs.length };
    this.coinRare('abolint', ['La esclavitud queda abolida en todo el mundo conocido: ' + fs.length + ' Estados la han prohibido, y los pocos que la conservaban cedieron a la presión de los demás.'],
      'Durante milenios había sido tan natural como el hambre. En una sola generación pasó a ser un crimen de todos los códigos, y los cronistas dudaron si creerlo.');
  };

  // ───────── consecuencias
  P.ecoEffects = function (f) {
    const y = this.year, r = this.rng, E = f.eco, e = f.era;
    // presión fiscal alta: revueltas fiscales
    if (E.tax > 72 && (E.infl > 25 || E.ineq > 55) && r.chance(0.07)) {
      const cs = f.cities.map(id => this.cities[id]).filter(c => c && c.alive && c.id !== f.capital);
      const c = cs.length ? r.pick(cs) : null;
      if (c) {
        c.unrest = Math.min(1, (c.unrest || 0) + 0.2); c.stability = Math.max(0.05, c.stability - 0.1);
        if (f.legit) f.legit.pop = Math.max(0, f.legit.pop - 2);
        if (f.cities.length >= 6 && this.cgap('taxrev', 25)) this.clog(1, 'politica', ['Revuelta fiscal en ', this.rc(c), ': sus vecinos se niegan a pagar los nuevos impuestos de ', this.art(f), this.rf(f), '.'], 'Entre la guerra, las deudas y los recaudadores, a los campesinos no les quedaba ni para sembrar.');
      }
    }
    // paro alto: emigración hacia los socios más prósperos
    E.emig = 0;
    if (e >= 6 && E.unemp >= 26 && f.partners) {
      let dst = null, bv = 0;
      for (const id of f.partners) { const g = this.factions[id]; if (!g || !g.alive || !g.eco || g.era < 6 || g.eco.unemp > E.unemp - 8) continue; const v = g.eco.prod - g.eco.unemp; if (v > bv) { bv = v; dst = g; } }
      const dc = dst ? this.cities[dst.capital] : null;
      if (dc && dc.alive) {
        let tot = 0, srcs = [];
        for (const id of f.cities) { const c = this.cities[id]; if (c && c.alive) { tot += c.pop; srcs.push(c); } }
        const m = Math.min(tot * 0.02, tot * 0.004 * (E.unemp - 22) / 10);
        srcs.sort((a, b) => b.pop - a.pop);
        let left = m;
        for (const c of srcs.slice(0, 3)) { const t = Math.min(c.pop * 0.05, left); c.pop -= t; left -= t; }
        dc.pop += m - left; E.emig = Math.round(m - left);
        dst.eco.immig = (dst.eco.immig || 0) + E.emig;
      }
    }
    // dependencia exterior: el acreedor domina la opinión
    if (E.dep > 55) {
      const d = this.debtOf ? this.debtOf(f) : null;
      if (d && d.dep && d.main) { const sc = this.cities[d.main.seat]; if (sc && sc.faction !== f.id && f.overlord < 0) { const rl = this.getRel(f.id, sc.faction); rl.op = Math.min(100, rl.op + 1); } }
    }
  };

  // ───────── gancho anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const y = this.year;
    try { this.ecoStep(); } catch (e) { console.error(e); }
    try { if (y % 5 === 1) this.loanPay(); } catch (e) { console.error(e); }
    try { if (y % 10 === 4) this.loanStep(); } catch (e) { console.error(e); }
    try { if (y % 5 === 3) this.tradeWarStep(); } catch (e) { console.error(e); }
    try { if (y % 10 === 1 || y % 20 === 1) this.unionStep(); } catch (e) { console.error(e); }
    try { if (y % 10 === 5) this.intlStep(); } catch (e) { console.error(e); }
    try { this.bubbleStep(); } catch (e) { console.error(e); }
    try { if (y % 5 === 4) this.abolStep(); } catch (e) { console.error(e); }
  };

  // ingresos: la inflación, los aranceles, las sanciones y las uniones afectan al comercio
  const _ts = P.tradeStep;
  P.tradeStep = function () {
    const res = _ts.apply(this, arguments);
    try {
      const x = X(this), T = this.coinTrade || [];
      for (const f of this.factions) {
        if (!f.alive || !f.eco) continue;
        let m = 1 + (SYS[f.sys || 'subs'].inc || 0) - Math.min(0.15, Math.max(0, f.eco.infl - 30) / 300);
        for (const t of T) {
          if (t.b === f.id) m -= t.k === 'sancion' ? 0.15 : 0.06;
          else if (t.a === f.id) m += t.k === 'sancion' ? -0.03 : 0.04;
        }
        if (f.coin && f.coin.union != null && this.coinOf(f) !== f.coin) m += 0.05;
        if (x.intl && x.intl.f === f.id) m += 0.07;
        m = clamp(m, 0.6, 1.3);
        const d = (f.income || 0) * (m - 1);
        if (d) { f.income += d; f.gold = Math.max(0, f.gold + d); }
      }
    } catch (e) { console.error(e); }
    return res;
  };

  // estabilidad: la inflación, la desigualdad, el fisco y el paro descontentan
  const _es = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _es ? _es.call(this, f, c) : 0;
    const E = f && f.eco;
    if (E) {
      let d = -clamp((E.infl - 22) / 100, 0, 0.5) * 0.12 - clamp((E.ineq - 58) / 100, 0, 0.4) * 0.1 - clamp((E.tax - 62) / 100, 0, 0.4) * 0.1 - clamp((E.unemp - 16) / 100, 0, 0.5) * 0.12;
      if (E.prod > 60 && E.infl < 20) d += 0.01;
      s += Math.max(-0.12, d);
    }
    return s;
  };
  // estamentos: la riqueza concentrada fortalece a mercaderes (o a la aristocracia en los sistemas agrarios)
  if (P.estateTarget) {
    const _et = P.estateTarget;
    P.estateTarget = function (f, D, rec) {
      const t = _et.call(this, f, D, rec), E = f.eco;
      if (t && E) {
        const k = (E.conc - 40) * 0.1;
        if (has(['escl', 'feud'], f.sys)) t.ari = Math.max(1, t.ari + k); else t.mer = Math.max(1, t.mer + k);
        if (f.sys === 'plan') t.tra = Math.max(1, t.tra + 4);
        if (E.unemp > 20) t.tra = Math.max(1, t.tra + (E.unemp - 20) * 0.2);
      }
      return t;
    };
  }

  // ═════════════════════════ INTERFAZ
  const colBad = v => (v < 30 ? '#8fd08a' : v < 60 ? '#e0c060' : '#e0483a');
  const bar = (label, v, txt, col) => `<div class="row hac-row"><span class="grow">${label}</span><span class="num" style="color:${col}">${txt}</span></div><div class="phbar"><i style="width:${clamp(v, 0, 100).toFixed(0)}%;background:${col}"></i></div>`;
  const inflWord = v => (v < 12 ? 'estable' : v < 25 ? 'moderada' : v < 45 ? 'alta' : v < 75 ? 'galopante' : 'hiperinflación');
  const insertAfterEco = (h, b) => {
    const i = h.indexOf('ECONOMÍA</h3>');
    if (i >= 0) { const j = h.indexOf('<h3', i + 5); if (j >= 0) return h.slice(0, j) + b + h.slice(j); return h + b; }
    const k = h.indexOf('<h3'); return k >= 0 ? h.slice(0, k) + b + h.slice(k) : h + b;
  };
  if (U) {
    U.hacHTML = function (f) {
      const s = this.sim, E = f.eco; if (!E) return '';
      let h = `<h3>${ico('coin')} HACIENDA</h3>`;
      const c = s.coinOf(f), x = X(s);
      if (c) {
        const own = f.coin.union == null;
        h += `<div class="row"><span class="grow">Moneda</span><span class="num">${esc(cap1(c.art + c.name))} <span class="muted small">· ${METAL[c.metal]}${f.coin.debase >= 20 ? ' · envilecida ' + Math.round(f.coin.debase) + '%' : ''}</span></span></div>`;
        if (!own) {
          const u = (s.coinUnions || [])[f.coin.union];
          if (u) h += `<div class="small">Unión monetaria con ${u.members.filter(id => id !== f.id).map(id => this.lf(s.factions[id])).join(', ')}${u.lead === f.id ? ' <span class="muted">(la encabeza)</span>' : ''}.</div>`;
        } else if (s.coinUnions) {
          const u = s.coinUnions.find(q => q.alive && q.lead === f.id);
          if (u) h += `<div class="small">Su moneda rige en la unión con ${u.members.filter(id => id !== f.id).map(id => this.lf(s.factions[id])).join(', ')}.</div>`;
        }
        if (x.intl && x.intl.f === f.id) h += '<div class="banner good">Su moneda es la moneda internacional del mundo</div>';
      }
      if (f.sys) h += `<div class="row"><span class="grow">Sistema económico</span><span class="num">${esc(cap1(SYS[f.sys].n))} <span class="muted small">· desde ${PX.fmtYear ? PX.fmtYear(f.sysY) : f.sysY}</span></span></div>`;
      h += bar('Inflación', E.infl, `${inflWord(E.infl)} · ${Math.round(E.infl)}`, colBad(E.infl));
      h += bar('Deuda pública', E.debt, `${fmt(E.debtAbs)} · ${E.debtR.toFixed(1)} años de ingresos`, colBad(E.debt));
      h += `<div class="small muted">Ingresos ${Math.round(f.income || 0)} al año · reservas ${Math.round(E.res)}%${f.noCredit > s.year ? ' · sin crédito' : ''}</div>`;
      h += bar('Desigualdad', E.ineq, String(Math.round(E.ineq)), colBad(E.ineq));
      h += bar('Presión fiscal', E.tax, String(Math.round(E.tax)), colBad(E.tax));
      if (E.unemp >= 8) h += bar('Paro', E.unemp * 1.6, Math.round(E.unemp) + '%', colBad(E.unemp * 1.6));
      if (E.dep >= 20) h += bar('Dependencia exterior', E.dep, String(Math.round(E.dep)), colBad(E.dep));
      const loans = (s.coinLoans || []).filter(l => l.b === f.id || l.l === f.id);
      for (const l of loans.slice(0, 4)) { const o = s.factions[l.b === f.id ? l.l : l.b]; if (o) h += `<div class="small muted">${l.b === f.id ? 'Debe' : 'Presta'} ${fmt(l.amt)} ${l.b === f.id ? 'a' : 'a'} ${this.lf(o)}</div>`; }
      for (const t of (s.coinTrade || []).filter(q => q.a === f.id || q.b === f.id).slice(0, 4)) {
        const o = s.factions[t.a === f.id ? t.b : t.a]; if (!o) continue;
        const what = t.k === 'sancion' ? (t.a === f.id ? 'Sanciona a' : 'Sancionada por') : (t.a === f.id ? 'Aranceles a' : 'Aranceles de');
        h += `<div class="small" style="color:#e8964a">${what} ${this.lf(o)} <span class="muted">· hasta ${PX.fmtYear ? PX.fmtYear(t.until) : t.until}</span></div>`;
      }
      if (E.fin) h += `<div class="small muted">Finanzas: ${({ banco: 'banco público', bolsa: 'bolsa de valores', central: 'banco central' })[E.fin]}.</div>`;
      if (E.emig > 0) h += `<div class="small muted">Emigración por falta de trabajo: ${fmt(E.emig)} personas.</div>`;
      return h;
    };
    const _pf = U.pFaction;
    U.pFaction = function (f) {
      const h = _pf.call(this, f); if (!f || !f.alive) return h;
      try { const b = this.hacHTML(f); return b ? insertAfterEco(h, b) : h; } catch (e) { console.error(e); return h; }
    };
    const _rw = U.renderWorld;
    U.renderWorld = function () {
      _rw.call(this);
      try {
        const s = this.sim, root = document.getElementById('tab-world'); if (!s || !root) return;
        const old = root.querySelector('.coin-now'); if (old) old.remove();
        const x = s.coinX; if (!x || !x.intl) return;
        const f = s.factions[x.intl.f]; if (!f || !f.alive || !f.coin) return;
        const html = `<div class="coin-now modern-now"><h3>${ico('coin')} MONEDA INTERNACIONAL</h3><div class="mn-row">${esc(s.coinTxt(f, true))} <span class="muted small">· ${this.lf(f)} · desde ${PX.fmtYear ? PX.fmtYear(x.intl.y) : x.intl.y}</span></div></div>`;
        const anchor = root.querySelector('.merch-now') || root.querySelector('.eco-now') || root.querySelector('.protag') || root.querySelector('.cent-now') || root.querySelector('.figsec');
        if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else root.insertAdjacentHTML('beforeend', html);
      } catch (e) { console.error(e); }
    };
  }
})();
