// Fase 17 · casas de comercio, deuda soberana, estamentos y legitimidad.
// Las casas de comercio (compañías, bancas, gremios y ligas) nacen en ciudades ricas, abren sucursales por las rutas,
// prestan a los reyes, compran puertos, arman ejércitos y a veces fundan un Estado; sobreviven a los reyes que
// las financian y quiebran con estrépito. Cada Estado tiene además estamentos (quién pesa en él) y una legitimidad
// por fuentes: de su combinación salen golpes, revoluciones y reformas con causa explícita.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype, GOV = PX.GOV;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const has = (a, k) => !!a && a.indexOf(k) >= 0;
  const alive = c => !!c && c.died == null;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const fmt = n => (PX.fmtNum ? PX.fmtNum(Math.round(n)) : String(Math.round(n)));
  const ico = (k, c) => (PX.ico ? PX.ico(k, c) : '');
  const AL = h => (h.art === 'el' ? 'al ' : 'a la '), DL = h => (h.art === 'el' ? 'del ' : 'de la ');
  const FY = y => (PX.fmtYear ? PX.fmtYear(y) : String(y));
  const AF = (s, f) => (s.art(f) === 'el ' ? 'al ' : 'a la ');
  const H2 = s => s.houses2 || (s.houses2 = []);
  const note = (h, txt, y) => { h.hist.push({ y, txt }); if (h.hist.length > 40) h.hist.shift(); };
  const KL = { compania: 'Compañía comercial', banca: 'Casa bancaria', gremio: 'Gremio', liga: 'Liga mercantil' };
  const PRE = { especias: 'de las Especias', seda: 'de la Seda', oro: 'del Oro', plata: 'de la Plata', gemas: 'de las Gemas', vino: 'del Vino', incienso: 'del Incienso', sal: 'de la Sal', pieles: 'de las Pieles', purpura: 'de la Púrpura', cobre: 'del Cobre', marmol: 'del Mármol' };
  const EK = ['ari', 'cle', 'mer', 'mil', 'cam', 'int', 'tra'];
  const EN = { ari: 'Aristocracia', cle: 'Clero', mer: 'Comerciantes', mil: 'Ejército', cam: 'Campesinado', int: 'Intelectuales', tra: 'Trabajadores' };
  const EC = { ari: '#b8963a', cle: '#d9d3c1', mer: '#8a62b0', mil: '#b4473b', cam: '#79994a', int: '#4b8bb8', tra: '#8c929b' };
  const LK = ['din', 'rel', 'mil', 'pop', 'con', 'eco'];
  const LN = { din: 'Dinástica', rel: 'Religiosa', mil: 'Militar', pop: 'Popular', con: 'Constitucional', eco: 'Económica' };
  const frac = n => (n >= 47 ? 'casi la mitad' : n >= 31 ? 'un tercio' : n >= 23 ? 'una cuarta parte' : 'el ' + Math.round(n) + '%');
  const roleFor = (era, female, kind) => {
    const R = (kind === 'banca' && era >= 5) || era === 6 ? ['Banquero', 'Banquera'] : era <= 5 ? ['Mercader', 'Mercader'] : era === 7 ? ['Industrial', 'Industrial'] : ['Magnate', 'Magnate'];
    return R[female ? 1 : 0];
  };

  // ───────── referencias y utilidades
  P.rh2 = function (h) { return { k: 'q', id: h.id, n: h.name }; };
  P.ah2 = function (h, cap) { const a = h.art === 'el' ? 'el ' : 'la '; return [cap ? a[0].toUpperCase() + a.slice(1) : a, this.rh2(h)]; };
  const seatF = (s, h) => { const c = s.cities[h.seat]; return c ? s.factions[c.faction] : null; };
  const atWar = (s, a, b) => { const rl = s.peekRel(a, b); return !!rl && rl.st === 'guerra'; };
  const portTaken = (s, id) => H2(s).some(o => o.alive && has(o.ports, id));
  const seatTaken = (s, id) => H2(s).some(o => o.alive && o.seat === id);
  // límites de crónica: las casas hablan poco (como mucho una entrada de importancia 2 cada 20 años en todo el mundo)
  P.hgap = function (key, gap) {
    const T = this._hl || (this._hl = {});
    if (this.year - (T[key] != null ? T[key] : -999) < gap) return false;
    T[key] = this.year; return true;
  };
  P.hlog = function (imp, type, parts, why) {
    const T = this._hl || (this._hl = {});
    if (imp === 2) { if (this.year - (T.h2 != null ? T.h2 : -999) < 20) imp = 1; else T.h2 = this.year; }
    const e = this.log(imp, type, parts, why);
    if (e && imp < 3 && e.imp > imp) e.imp = imp;
    return e;
  };
  P.routeAdj = function () {
    const m = new Map();
    const add = (a, b) => { let l = m.get(a); if (!l) m.set(a, l = []); l.push(b); };
    for (const rt of this.routes || []) { if (rt.blocked || rt.dead) continue; add(rt.a, rt.b); add(rt.b, rt.a); }
    return m;
  };
  // casas con sede o sucursales en un Estado
  P.housesIn = function (f) {
    const id = typeof f === 'object' ? f.id : f;
    return H2(this).filter(h => h.alive && (h.branches.concat([h.seat]).some(cid => { const c = this.cities[cid]; return c && c.alive && c.faction === id; })));
  };
  // casas que le han prestado a un Estado
  P.houseOf = function (f) {
    const id = typeof f === 'object' ? f.id : f;
    return H2(this).filter(h => h.alive && h.loans.some(l => l.f === id));
  };
  P.debtOf = function (f) {
    const id = typeof f === 'object' ? f.id : f, fa = this.factions[id];
    const by = []; let tot = 0;
    for (const h of H2(this)) {
      if (!h.alive) continue;
      let a = 0; for (const l of h.loans) if (l.f === id) a += l.amt;
      if (a > 0) { by.push({ h, amt: a }); tot += a; }
    }
    by.sort((p, q) => q.amt - p.amt);
    const top = by[0];
    const sc = top ? this.cities[top.h.seat] : null;
    const dep = !!(top && fa && top.amt / tot >= 0.7 && tot >= Math.max(30, (fa.income || 0) * 8) && sc && sc.faction !== id);
    return { tot, by, dep, main: dep ? top.h : null };
  };

  // ───────── fundación
  P.foundTradeHouse = function (city, founderCh) {
    const r = this.rng, y = this.year;
    if (!city || !city.alive) return null;
    const f = this.factions[city.faction]; if (!f) return null;
    const cul = this.cultures[city.culture], era = f.era;
    const H = H2(this);
    // clase de casa según la era y la geografía
    let kind;
    const w = era <= 4 ? [['gremio', 8], ['compania', city.coastal ? 3 : 1]]
      : era === 5 ? [['banca', 4], ['gremio', 3], ['compania', 3], ['liga', city.coastal ? 1.5 : 0]]
        : era === 6 ? [['banca', 4], ['compania', 4.5], ['liga', city.coastal ? 1.5 : 0], ['gremio', 1]]
          : [['banca', 5.5], ['compania', 3.5], ['gremio', 1]];
    kind = r.weighted(w, x => x[1])[0];
    // fundador: un mercader famoso de la ciudad o uno nuevo
    let ch = founderCh || null, dyn;
    if (!ch && r.chance(0.5)) ch = (this.figures || []).map(id => this.chars[id]).find(c => alive(c) && c.fig && c.fig.k === 'mercader' && c.city === city.id && c.mh == null && this.age(c) >= 22 && this.age(c) <= 66) || null;
    if (ch) {
      if (ch.house >= 0 && this.houses[ch.house]) dyn = this.houses[ch.house];
      else { dyn = this.newHouse(null, cul, null, false); ch.house = dyn.id; dyn.members.push(ch.id); }
    } else {
      dyn = this.newHouse(null, cul, null, false);
      const female = r.chance(era >= 7 ? 0.35 : 0.15);
      ch = this.newChar({ female, born: y - r.int(26, 52), culture: cul, city, house: dyn, traits: [r.pick(['codicioso', 'diplomatico', 'ambicioso'])], boost: 'ste', role: roleFor(era, female, kind) });
    }
    if (dyn.founder < 0) dyn.founder = ch.id;
    if (!ch.role) ch.role = roleFor(era, ch.female, kind);
    const famName = dyn.name;
    // nombre en la lengua de la cultura
    let name, art = 'la';
    if (kind === 'banca') name = era <= 5 ? 'Casa ' + famName : 'Banca de los ' + famName;
    else if (kind === 'compania') {
      const pool = (city.res || []).concat(f.imports || []).filter(k => PX.RES[k] && PX.RES[k].lux && PRE[PX.RES[k].k]);
      const g = pool.length ? r.weighted(pool, k => PX.RES[k].lux) : null;
      name = g != null ? `Compañía ${PRE[PX.RES[g].k]} de ${city.name}` : `Compañía Mercantil de ${city.name}`;
    } else if (kind === 'gremio') { name = `Gremio de los ${r.pick(['Mercaderes', 'Navegantes', 'Plateros', 'Tintoreros', 'Tejedores', 'Caravaneros'])} de ${city.name}`; art = 'el'; }
    else name = era <= 6 ? `Hansa de ${city.name}` : `Liga Mercantil de ${city.name}`;
    if (H.some(o => o.name === name)) name += ' (' + y + ')';
    const wealth = (80 + city.pop / 30 + (city.routesN || city.routes || 0) * 25) * (1 + Math.max(0, era - 3) * 0.3);
    const h = { id: H.length, name, art, kind, y, founder: ch.id, head: ch.id, dyn: dyn.id, culture: cul.id, seat: city.id, branches: [city.id], wealth, peak: wealth, infl: 12, rep: 50, loans: [], ports: [], army: 0, alive: true, hist: [], heads: [{ id: ch.id, y0: y, y1: null }], banned: {}, indep: -1 };
    H.push(h);
    this.institutionFound?.('house', h, city.id);
    ch.mh = h.id; ch.city = city.id;
    ch.deeds.push(`Fundó ${art === 'el' ? 'el' : 'la'} ${name} en ${city.name} (año ${y}).`);
    note(h, `Fundad${art === 'el' ? 'o' : 'a'} en ${city.name} por ${ch.name}`, y);
    if (kind !== 'gremio' || city.level >= 4) {
      const why = {
        banca: `Con oro de sobra y clientes en media docena de cortes, ${ch.name} descubrió que prestar rendía más que comerciar.`,
        compania: `Las rutas de ${city.name} enriquecían a todos, pero cada mercader arriesgaba solo su barco: ${ch.name} reunió a sus socios para repartir riesgos y beneficios.`,
        gremio: `Los comerciantes de ${city.name} se unieron para fijar pesos, precios y privilegios.`,
        liga: `Los mercaderes de ${city.name} pactaron defender juntos sus caminos y repartirse los mercados.`,
      }[kind];
      if (this.hgap('found', 12)) this.hlog(H.length <= 1 || city.pop >= 15000 ? 2 : 1, 'fundacion', kind === 'gremio' ? [this.rp(ch), ' reúne a los mercaderes de ', this.rc(city), ': nace ', ...this.ah2(h), '.'] : [this.rp(ch), ' funda ', ...this.ah2(h), ' en ', this.rc(city), '.'], why);
    }
    return h;
  };

  P.houseFoundStep = function () {
    const r = this.rng, y = this.year, H = H2(this);
    if (H.filter(h => h.alive).length >= 8 || y - (this._lastHouseY || -999) < 25) return;
    let made = 0;
    for (const f of this.factions) {
      if (!f.alive || f.era < 3 || f.cities.length < 2 || made >= 2) continue;
      const mine = this.housesIn(f).filter(h => seatF(this, h) === f).length;
      if (mine >= 1 + Math.floor(f.cities.length / 14)) continue;
      let best = null, bs = 0;
      for (const id of f.cities) {
        const c = this.cities[id];
        if (!c || !c.alive || c.level < 4 || c.pop < 2500 || seatTaken(this, c.id)) continue;
        const routes = c.routesN || c.routes || 0; if (routes < 3) continue;
        const sc = routes * 2 + Math.sqrt(c.pop) / 10 + (c.coastal ? 2 : 0) + (c.bank ? 3 : 0);
        if (sc > bs) { bs = sc; best = c; }
      }
      if (!best) continue;
      const cul = this.cultures[f.culture];
      const p = 0.002 * bs * (has(cul.traditions, 'mercaderes') ? 2 : 1) * (f.gov === 'mercante' || f.gov === 'liga' ? 2 : 1);
      if (!r.chance(Math.min(0.2, p))) continue;
      if (this.foundTradeHouse(best)) { made++; this._lastHouseY = y; }
    }
  };

  // ───────── vida de las casas
  P.houseHead = function (h) {
    const y = this.year, r = this.rng;
    const cur = this.chars[h.head];
    if (cur && alive(cur)) return;
    const last = h.heads[h.heads.length - 1]; if (last && last.y1 == null) last.y1 = cur && cur.died != null ? cur.died : y;
    const dyn = this.houses[h.dyn];
    let nx = (cur ? cur.children : []).map(id => this.chars[id]).filter(c => alive(c) && this.age(c) >= 16).sort((a, b) => b.born - a.born)[0] || null;
    if (!nx && dyn) nx = dyn.members.map(id => this.chars[id]).filter(c => alive(c) && this.age(c) >= 20 && c.mh == null && c.rulerOf < 0)[0] || null;
    let how = 'su hij' + (nx && nx.female ? 'a' : 'o'), rel = false;
    if (nx && cur && nx.father !== cur.id && nx.mother !== cur.id) { how = 'un pariente'; rel = true; }
    if (!nx) {
      const cul = this.cultures[h.culture], c = this.cities[h.seat], female = r.chance(0.2);
      nx = this.newChar({ female, born: y - r.int(24, 52), culture: cul, city: c, house: dyn, traits: [r.pick(['codicioso', 'diplomatico', 'ambicioso', 'justo'])], boost: 'ste', role: '' });
      how = 'un sobrin' + (female ? 'a' : 'o'); rel = true;
    }
    const f = seatF(this, h);
    nx.role = roleFor(f ? f.era : 5, nx.female, h.kind);
    nx.mh = h.id; nx.city = h.seat;
    h.head = nx.id; h.heads.push({ id: nx.id, y0: y, y1: null });
    nx.deeds.push(`Tomó las riendas ${h.art === 'el' ? 'del' : 'de la'} ${h.name} (año ${y}).`);
    note(h, `${nx.name} sucede a ${cur ? cur.name : 'su predecesor'} al frente de la casa`, y);
    if (h.peak >= 300 && y - h.y >= 90 && y - (h.headLog || -999) >= 60) {
      h.headLog = y;
      // la sucesión del jefe solo queda en la historia de la casa (hist y jefes)
    }
  };

  P.houseTick = function (h, adj) {
    const y = this.year, r = this.rng;
    let sc = this.cities[h.seat];
    if (!sc || !sc.alive) {
      h.branches = h.branches.filter(id => this.cities[id] && this.cities[id].alive);
      if (!h.branches.length) { this.closeHouse(h, 'desaparece con su ciudad', true); return; }
      const nid = h.branches.slice().sort((a, b) => this.cities[b].pop - this.cities[a].pop)[0];
      note(h, `Pierde su sede y se traslada a ${this.cities[nid].name}`, y);
      h.seat = nid; h.wealth *= 0.7; sc = this.cities[nid];
      this.institutionSeatChanged?.(h, nid, 'pérdida de la sede');
    }
    if (sc.conquered != null && sc.conquered >= y - 5 && sc.conquered > (h.sackY || -999)) { h.sackY = sc.conquered; h.wealth *= 0.65; h.rep -= 8; note(h, `El saqueo de ${sc.name} se lleva buena parte de sus almacenes`, y); }
    this.houseHead(h);
    // el comercio y los intereses
    const brs = h.branches.map(id => this.cities[id]).filter(c => c && c.alive);
    h.branches = brs.map(c => c.id);
    let trade = 4; for (const c of brs) trade += (c.routesN || c.routes || 0) * 3;
    const sf = this.factions[sc.faction];
    const m = (sf && sf.wars ? 0.6 : 1) * (h.kind === 'compania' || h.kind === 'liga' ? 1.2 : 1);
    // rendimientos decrecientes con la fortuna y gastos de mantenimiento (sucursales, puertos, ejército)
    const soft = 1 / (1 + Math.max(0, h.wealth) / 3000);
    h.wealth += (h.wealth * 0.06 * soft + trade) * m + h.ports.length * 6 - h.army * 5 - brs.length * 2 - h.wealth * 0.01;
    // los préstamos (se itera sobre una copia: un impago puede vaciar h.loans o arruinar la casa)
    const rm = l => { const k = h.loans.indexOf(l); if (k >= 0) h.loans.splice(k, 1); };
    for (const l of h.loans.slice()) {
      if (h.loans.indexOf(l) < 0) continue;
      const f = this.factions[l.f];
      if (l.project != null) {
        if (!f?.alive) { closeWorkLoan(l, y, 'extinción del deudor'); rm(l); continue; }
        const due = Math.min(l.amt, l.principal / 6);
        const paid = Math.min(due, Math.max(0, f.gold - 30));
        f.gold -= paid; h.wealth += paid; l.paid += paid; l.amt = Math.max(0, l.amt - paid);
        if (l.amt < 1e-8) { l.amt = 0; closeWorkLoan(l, y, 'amortizado'); rm(l); continue; }
        l.missed = paid + 1e-8 < due ? l.missed + 1 : 0;
        if (l.missed === 2 && !l.extended) { l.extended = y; l.missed = 0; }
        else if (l.missed >= 2 && l.extended) { closeWorkLoan(l, y, 'impago'); rm(l); f.noCredit = Math.max(f.noCredit || 0, y + 20); }
        continue;
      }
      if (!f || !f.alive) { rm(l); continue; }
      const ru = this.chars[f.ruler], sponsored = ru && ru.sponsor === h.id;
      const due = l.amt * 0.2 + (l.arr || 0);
      if (f.gold >= due) { f.gold -= due; h.wealth += due; l.arr = 0; }
      else {
        const paid = Math.max(0, f.gold * 0.8); f.gold -= paid; h.wealth += paid;
        l.arr = due - paid; l.amt += l.arr * 0.15;
        const broke = f.brokeUntil > y;
        if (!sponsored && (l.arr > l.amt * 0.6 || broke)) { this.sovDefault(h, f); if (!h.alive) return; continue; }
      }
      if (f.gold > l.amt * 2.5 + f.income * 8 && y - l.y >= 20 && r.chance(0.5)) { f.gold -= l.amt; h.wealth += l.amt; rm(l); }
    }
    if (!h.alive) return;
    // un tributo a su Estado
    if (sf && sf.alive) { const tax = h.wealth * 0.01; h.wealth -= tax; sf.gold += tax; }
    h.peak = Math.max(h.peak, h.wealth);
    h.rep = clamp(h.rep + (50 - h.rep) * 0.1, 0, 100);
    const tgt = clamp(Math.log2(1 + Math.max(0, h.wealth) / 60) * 12 + h.branches.length * 2 + h.ports.length * 5 + h.army * 3 + h.loans.length * 2 + Math.min(15, h.heads.length * 2), 0, 100);
    h.infl = clamp(h.infl + (tgt - h.infl) * 0.25, 0, 100);
    if (h.wealth < 0) { this.houseBreak(h, 'las deudas impagadas se la llevan por delante'); return; }
    if (y % 10 === 4) this.houseStage(h, adj);
  };

  P.houseStep = function () {
    const adj = this.routeAdj();
    for (const h of H2(this).slice()) {
      if (!h.alive) {
        // las casas muertas hace siglos se archivan (no se borran: la crónica puede seguir apuntando a ellas)
        if (!h.archived && h.endY != null && this.year - h.endY > 300) { h.archived = true; h.hist = h.hist.slice(-6); h.heads = h.heads.slice(-4); h.branches = []; }
        continue;
      }
      try { this.houseTick(h, adj); } catch (e) { console.error(e); }
    }
  };

  // lo que hace una casa cada década, según su riqueza
  P.houseStage = function (h, adj) {
    const y = this.year, r = this.rng, W = h.wealth;
    // sucursales por las rutas, también en otros Estados
    const maxB = Math.min(9, 2 + Math.floor(W / 150));
    if (h.branches.length < maxB && r.chance(0.55)) this.houseBranch(h, adj);
    // préstamos a los reyes
    if (W >= 100 && r.chance(h.kind === 'banca' ? 0.8 : h.kind === 'compania' ? 0.45 : 0.2)) this.houseLend(h);
    // puertos y privilegios
    if (W >= 220 && h.ports.length < 3 && r.chance(h.kind === 'banca' ? 0.12 : 0.3)) this.housePort(h);
    // ejército privado
    if (W >= 380 && h.ports.length >= 1 && h.army < 8 && r.chance(h.kind === 'compania' || h.kind === 'liga' ? 0.4 : 0.12)) {
      h.army++; note(h, `Arma una flota y contrata mercenarios (fuerza ${h.army})`, y);
      if (h.army === 2 && this.hgap('army', 30)) this.hlog(1, 'politica', [...this.ah2(h, true), ' arma su propia flota y contrata mercenarios para defender sus almacenes.'], 'Los reyes cobran impuestos, pero rara vez protegen las caravanas: la casa decidió pagarse su propia guardia.');
    }
    const sc = this.cities[h.seat], f = sc ? this.factions[sc.faction] : null;
    // autonomía: la ciudad sede se separa
    if (f && h.indep < 0 && h.army >= 3 && h.ports.length >= 1 && h.wealth >= 800 && h.infl >= 55 && f.era >= 4 && f.era <= 7 && H2(this).filter(o => o.indep >= 0).length < 4) {
      const owes = h.loans.some(l => l.f === f.id) || this.debtOf(f).by.some(x => x.h === h);
      const weak = (f.decay || 0) > 0.25 || f.wars > 0 || this.avgStab(f) < 0.62 || owes;
      if (weak && r.chance(0.07)) { if (this.houseAutonomy(h)) return; }
    }
    // un rey codicioso o un tirano la expropia
    if (f && f.alive && h.indep < 0 && h.wealth >= 150 && h.army < 3 && y - h.y > 60) {
      const ru = this.chars[f.ruler];
      if (ru && ru.sponsor !== h.id) {
        const greed = has(ru.traits, 'codicioso') || has(ru.traits, 'cruel');
        const force = has(['tirania', 'regimen', 'protectorado', 'junta'], f.gov);
        const needy = f.gold < f.income * 5 || f.wars > 0;
        const p = 0.004 + (greed ? 0.015 : 0) + (needy ? 0.008 : 0) + (force ? 0.01 : 0);
        if (r.chance(p)) { this.houseExpropriate(h, f, ru, greed, force); if (!h.alive) return; }
      }
    }
    // fusiones y absorciones
    if (h.alive && h.indep < 0) {
      for (const o of H2(this)) {
        if (!o.alive || o === h || o.id < h.id || o.indep >= 0) continue;
        const so = seatF(this, o);
        const linked = h.branches.some(b => has(o.branches, b)) || (f && so && (so === f || f.neighbors.indexOf(so.id) >= 0));
        if (!linked) continue;
        const lo = Math.min(h.wealth, o.wealth), hi = Math.max(h.wealth, o.wealth), a = h.wealth >= o.wealth ? h : o, b = a === h ? o : h;
        if (lo < hi * 0.3 && r.chance(0.03)) { this.houseAbsorb(a, b, 'absorbe'); break; }
        if (lo >= hi * 0.6 && (h.kind === o.kind || (h.kind !== 'gremio' && o.kind !== 'gremio')) && r.chance(0.015)) { this.houseAbsorb(a, b, 'fusion'); break; }
      }
    }
    if (!h.alive) return;
    // decadencia
    const out = h.loans.reduce((n, l) => n + l.amt, 0);
    if (h.wealth + out < h.peak * 0.2 && r.chance(0.05)) { this.closeHouse(h, 'se disuelve poco a poco, sin herederos a la altura', false); return; }
    if (y - h.y > 90 && h.rep < 25 && r.chance(0.02)) { this.closeHouse(h, 'se extingue tras años de mala fama', false); return; }
    if (r.chance(0.006)) { h.wealth *= 0.75; note(h, 'Un heredero derrochador dilapida parte de la fortuna', y); }
  };

  P.houseBranch = function (h, adj) {
    const y = this.year, r = this.rng, sf = seatF(this, h);
    const cand = new Map();
    for (const b of h.branches) for (const o of adj.get(b) || []) {
      if (has(h.branches, o)) continue;
      const c = this.cities[o]; if (!c || !c.alive || c.level < 2) continue;
      const g = this.factions[c.faction]; if (!g || !g.alive || g.era < 2) continue;
      if (sf && g.id !== sf.id && (atWar(this, g.id, sf.id) || g.closed > y || sf.closed > y)) continue;
      cand.set(o, c);
    }
    const arr = [...cand.values()]; if (!arr.length) return;
    const c = r.weighted(arr, c => c.pop * (sf && c.faction !== sf.id ? 1.2 : 1));
    if (!c) return;
    h.branches.push(c.id);
    note(h, `Abre sucursal en ${c.name}`, y);
    const states = new Set(h.branches.map(id => this.cities[id].faction));
    if (states.size >= 3 && !h.intlLog && h.wealth >= 250) {
      h.intlLog = y;
      if (this.hgap('intl', 30)) this.hlog(1, 'diplomacia', [...this.ah2(h, true), ` tiene ya sucursales en ${states.size} Estados: su correo viaja más deprisa que el de muchos reyes.`], 'Donde llega una ruta comercial, llega un agente con libros de cuentas.');
    }
  };

  function closeWorkLoan(loan, year, result) {
    loan.status = result;
    loan.ended = year;
    loan.loss = loan.amt;
  }
  P.workCredit = function (work, state, city, shortage, purpose) {
    if (!this.renaissanceII || !(shortage > 0) || shortage > 24 || state.brokeUntil > this.year ||
      state.noCredit > this.year || work.contracts?.some(loan => loan.status === 'vigente')) return false;
    const debt = this.debtOf(state);
    if (debt.tot + shortage > Math.max(35, state.income * 8)) return false;
    const house = H2(this).find(h => h.alive && h.wealth >= 65 + shortage && h.wealth * 0.15 >= shortage &&
      (!h.banned[state.id] || this.year - h.banned[state.id] >= 80) &&
      (h.seat === city.id || h.branches.includes(city.id)));
    if (!house || this.institutionCredit?.(house, state, shortage, debt)) return false;
    const loan = { id: work.contracts?.length || 0, f: state.id, amt: shortage, y: this.year,
      project: work.id, lender: house.id, principal: shortage, paid: 0, purpose, missed: 0, status: 'vigente' };
    house.wealth -= shortage;
    state.gold += shortage;
    house.loans.push(loan);
    (work.contracts ||= []).push(loan);
    this.institutionCreditGranted?.(house, state, shortage);
    return true;
  };

  P.houseLend = function (h) {
    const y = this.year, r = this.rng, sf = seatF(this, h);
    const cands = [];
    for (const f of this.factions) {
      if (!f.alive || f.era < 3 || f.cities.length < 2 || f.noCredit > y) continue;
      if (h.banned[f.id] && y - h.banned[f.id] < 80) continue;
      if (sf && f.id !== sf.id && atWar(this, f.id, sf.id)) continue; // no presta a quien ataca su sede
      const home = sf && f.id === sf.id;
      const branch = h.branches.some(id => this.cities[id].faction === f.id);
      if (!home && !branch && !(sf && sf.neighbors.indexOf(f.id) >= 0)) continue;
      const d = this.debtOf(f);
      if (d.tot >= Math.max(40, f.income) * 16) continue;
      const wgt = (home ? 3 : 1) * (branch ? 2 : 1) * (f.wars ? 3 : 1) * (f.gold < f.income * 6 ? 2 : 0.7);
      cands.push([f, wgt, d]);
    }
    if (!cands.length) return;
    const pick = r.weighted(cands, x => x[1]); if (!pick) return;
    const f = pick[0];
    const amt = Math.round(clamp(f.income * (f.wars ? r.int(5, 10) : r.int(2, 5)), 20, h.wealth * 0.35));
    if (amt < 20 || h.wealth - amt < 50) return;
    if (this.institutionCredit?.(h, f, amt, pick[2])) return;
    h.loans.push({ f: f.id, amt, y });
    h.wealth -= amt; f.gold += amt;
    this.institutionCreditGranted?.(h, f, amt);
    note(h, `Presta ${fmt(amt)} monedas a ${f.name}`, y);
    h.loanLog = h.loanLog || {};
    const first = !h.loanLog[f.id], gp = this.factions.filter(x => x.alive && x.cities.length > f.cities.length).length < 3;
    h.loanLog[f.id] = y;
    if ((amt > f.income * 3 || (first && gp)) && this.hgap('loan', 10)) {
      this.hlog(2, 'politica', [...this.ah2(h, true), ` presta ${fmt(amt)} monedas `, AF(this, f), this.rf(f), '.'], f.wars ? `${f.name} necesitaba pagar a sus ejércitos y ningún otro prestamista se atrevía a adelantarle tanto.` : `Las arcas de ${f.name} estaban vacías y sus obras, sus fiestas y sus pensiones, a medio pagar.`);
    }
  };

  P.housePort = function (h) {
    const y = this.year, r = this.rng, sf = seatF(this, h);
    const cands = h.branches.map(id => this.cities[id]).filter(c => c && c.alive && c.coastal && !portTaken(this, c.id) && c.id !== (this.factions[c.faction] || {}).capital);
    if (!cands.length) return;
    const c = r.weighted(cands, c => c.pop);
    if (!c) return;
    h.ports.push(c.id);
    const g = this.factions[c.faction];
    note(h, `Compra los derechos del puerto de ${c.name}`, y);
    if (g && sf && g !== sf && this.hgap('port', 30)) this.hlog(1, 'diplomacia', [...this.ah2(h, true), ' compra ', AF(this, g), this.rf(g), ' los derechos del puerto de ', this.rc(c), '.'], `Un rey apurado de dinero vende lo que no sabe defender: ${c.name} paga ahora sus aduanas a una casa de comercio.`);
  };

  // la ciudad sede se independiza como república mercante
  P.houseAutonomy = function (h) {
    const y = this.year, r = this.rng, c = this.cities[h.seat];
    if (!c || !c.alive) return false;
    const f = this.factions[c.faction];
    if (!f || !f.alive || f.capital === c.id || f.cities.length < 3) return false;
    const head = this.chars[h.head];
    if (!alive(head)) return false;
    const group = [c];
    for (const id of h.branches.concat(h.ports)) {
      const o = this.cities[id];
      if (o && o.alive && o.faction === f.id && o.id !== f.capital && group.indexOf(o) < 0 && Math.hypot(o.x - c.x, o.y - c.y) < 14 && group.length < 3) group.push(o);
    }
    const dyn = this.houses[h.dyn];
    const oldF = f;
    const nf = this.spawnState(f, group, 'principado', { origin: 'compania', baseName: c.name, leader: head, how: 'fundador' });
    if (!nf) return false;
    // el jefe de la casa es el primer Dux; su familia vuelve a su casa
    const nh = this.houses[nf.house];
    if (nh) { nh.members = nh.members.filter(id => id !== head.id); for (const id of [head.spouse].concat(head.children || [])) { const k = this.chars[id]; if (k && k.house === nh.id) { k.house = dyn ? dyn.id : -1; if (dyn) dyn.members.push(k.id); } } }
    head.house = dyn ? dyn.id : -1;
    if (dyn) { dyn.rulers++; if (!has(dyn.realms, nf.id)) dyn.realms.push(nf.id); }
    nf.gov = 'mercante'; this.renameFaction(nf); nf.govHist.push({ y, g: 'mercante' });
    nf.termEnd = 1e9; nf.house = -1; nf.founderHouse = h.id; nf.origin = 'compania';
    head.govAt = 'mercante';
    nf.gold += Math.round(h.wealth * 0.25); h.wealth *= 0.75;
    h.indep = nf.id;
    head.deeds.push(`Proclamó la independencia de ${c.name} y gobernó ${nf.name} (año ${y}).`);
    note(h, `Funda un Estado: ${nf.name}`, y);
    const e = this.log(3, 'politica', [...this.ah2(h, true), ' funda un Estado: ', this.rc(c), ' se separa de ', this.rf(oldF), ' y nace ', this.art(nf), this.rf(nf), ', gobernad', head.female ? 'a' : 'o', ' por ', this.rp(head), '.'], `Con ${h.ports.length} puerto${h.ports.length > 1 ? 's' : ''}, una fuerza armada propia (${h.army}) y una fortuna de ${fmt(h.wealth / 0.75)} monedas, ${h.art === 'el' ? 'el' : 'la'} ${h.name} había dejado de necesitar al rey. ${f.name} ya no era capaz de impedirlo.`);
    if (e) { e.great = true; }
    if (oldF.mil > nf.mil * 1.5 && r.chance(0.55)) this.startWar([oldF], [nf], 'independencia', { cause: { k: 'independencia', why: `${oldF.name} no aceptaba que una casa de comercio le arrebatara ${c.name}.` } });
    return true;
  };

  // un rey codicioso o un tirano se queda con lo ajeno
  P.houseExpropriate = function (h, f, ru, greed, force) {
    const y = this.year, r = this.rng;
    const take = h.wealth * 0.6;
    f.gold += take; h.wealth -= take; h.rep = Math.max(0, h.rep - 20); h.infl = Math.max(0, h.infl - 15);
    h.banned[f.id] = y;
    for (const l of h.loans) if (l.f === f.id && l.project != null) closeWorkLoan(l, y, 'expropiado');
    h.loans = h.loans.filter(l => l.f !== f.id);
    note(h, `${ru.name} la expropia`, y);
    const head = this.chars[h.head];
    const killed = head && alive(head) && head.rulerOf < 0 && r.chance(0.3);
    if (killed) { head.deeds.push(`Murió en prisión tras la expropiación de ${h.name} (año ${y}).`); this.kill(head, 'ejecutado'); }
    this.hlog(take >= 300 ? 3 : 2, 'politica', [this.rp(ru), ' expropia ', ...this.ah2(h), ' y se queda con ', fmt(take), ' monedas', killed && head ? [': su jefe, ', this.rp(head), ', acaba en prisión'] : '', '.'].flat(),
      force ? `Un gobierno que se sostiene por la fuerza necesita dinero rápido, y nada hay más a mano que los almacenes de los banqueros.` : greed ? `${ru.name} era conocido por su codicia, y ${h.art === 'el' ? 'el' : 'la'} ${h.name} guardaba más oro del que el tesoro había visto nunca.` : `${f.name} estaba arruinada y los banqueros, indefensos.`);
    if (h.wealth < 20) this.houseBreak(h, 'queda en la ruina tras la expropiación');
  };

  P.houseAbsorb = function (a, b, how) {
    if (a === b || !a.alive || !b.alive) return;
    const y = this.year;
    a.wealth += Math.max(0, b.wealth) * 0.9;
    for (const id of b.branches) if (!has(a.branches, id)) a.branches.push(id);
    for (const id of b.ports) if (!has(a.ports, id)) a.ports.push(id);
    for (const loan of b.loans) if (loan.project != null) loan.lender = a.id;
    a.loans = a.loans.concat(b.loans);
    a.army = Math.min(8, a.army + Math.floor(b.army / 2));
    a.rep = Math.max(a.rep, b.rep * 0.8);
    a.peak = Math.max(a.peak, a.wealth);
    b.alive = false; b.endY = y; b.endHow = how === 'fusion' ? 'fusión' : 'absorbida'; b.into = a.id; b.loans = []; b.ports = [];
    this.institutionHouseClosed?.(b);
    note(a, how === 'fusion' ? `Se fusiona con ${b.name}` : `Absorbe a ${b.name}`, y);
    note(b, how === 'fusion' ? `Se fusiona con ${a.name}` : `Es absorbid${b.art === 'el' ? 'o' : 'a'} por ${a.name}`, y);
    for (const ch of this.living) { const c = this.chars[ch]; if (c && c.mh === b.id && c.id !== b.head) c.mh = a.id; }
    if (a.wealth >= 800) this.hlog(2, 'politica', how === 'fusion' ? [...this.ah2(a, true), ' y ', ...this.ah2(b), ' se fusionan en una sola casa, la mayor de su región.'] : [...this.ah2(a, true), ' absorbe ', AL(b), this.rh2(b), '.'], how === 'fusion' ? 'Competían por los mismos caminos y los mismos deudores; casaron a sus herederos y juntaron los libros de cuentas.' : `Con sus deudas sin cobrar y sus deudores sin pagar, ${b.name} acabó vendiéndose a su rival.`);
  };

  P.closeHouse = function (h, how, loud) {
    const y = this.year;
    for (const l of h.loans) if (l.project != null) closeWorkLoan(l, y, 'cierre del acreedor');
    h.alive = false; h.endY = y; h.endHow = how; h.loans = []; h.ports = [];
    this.institutionHouseClosed?.(h);
    note(h, `La casa ${how}`, y);
    if (h.peak >= 300 || loud) this.hlog(1, 'politica', [...this.ah2(h, true), ' ' + how + '.'].flat());
  };

  // la quiebra: el hito de las finanzas
  P.houseBreak = function (h, why) {
    const y = this.year, H = H2(this);
    const debtors = new Set(h.loans.map(l => l.f));
    const abroad = new Set(h.branches.map(id => this.cities[id]).filter(c => c && c.alive).map(c => c.faction));
    const sc = this.cities[h.seat], home = sc ? sc.faction : -1;
    const hit = new Set([...debtors, ...abroad]); hit.delete(home);
    const N = hit.size;
    const biggest = h.peak >= 400 && H.every(o => o === h || o.peak <= h.peak);
    for (const l of h.loans) if (l.project != null) closeWorkLoan(l, y, 'quiebra del acreedor');
    h.alive = false; h.endY = y; h.endHow = 'quiebra'; h.loans = []; h.ports = []; h.wealth = 0;
    this.institutionHouseClosed?.(h);
    note(h, 'Quiebra', y);
    for (const fid of hit) {
      const f = this.factions[fid]; if (!f || !f.alive) continue;
      f.noCredit = Math.max(f.noCredit || 0, y + 20); f.gold *= 0.88;
    }
    for (const id of h.branches) { const c = this.cities[id]; if (c && c.alive) c.stability = Math.max(0.05, c.stability - (id === h.seat ? 0.08 : 0.04)); }
    if (h.peak < 200 && !N) return;
    const e = this.hlog(biggest ? 3 : 2, 'desastre', ['La quiebra ' + (h.art === 'el' ? 'del ' : 'de la '), this.rh2(h), N ? ` arrastra a ${N} Estado${N > 1 ? 's' : ''}` : ' no arrastra a nadie', '.'], `${why.charAt(0).toUpperCase() + why.slice(1)}. ${N ? 'Sus deudores perdieron el crédito y sus sucursales cerraron sus puertas.' : 'Sus sucursales cerraron sus puertas una tras otra.'}${biggest ? ' Nunca hubo en el mundo un banco más grande.' : ''}`);
    if (e && biggest) e.great = true;
  };

  // un Estado no paga: bancarrota soberana
  P.sovDefault = function (h, f) {
    const y = this.year, r = this.rng;
    const ls = h.loans.filter(l => l.f === f.id); if (!ls.length) return;
    const amt = ls.reduce((a, l) => a + l.amt, 0);
    for (const l of ls) if (l.project != null) closeWorkLoan(l, y, 'impago soberano');
    h.loans = h.loans.filter(l => l.f !== f.id);
    f.sovDefault = y; f.noCredit = y + 25; h.banned[f.id] = y;
    f.decay = Math.min(1, (f.decay || 0) + 0.02);
    if (this.econ && this.econ.broke) { this.econ.broke.push({ y, f: f.id }); if (this.econ.broke.length > 100) this.econ.broke.shift(); }
    const port = f.cities.map(id => this.cities[id]).filter(c => c && c.alive && c.coastal && c.id !== f.capital && !portTaken(this, c.id)).sort((a, b) => b.pop - a.pop)[0];
    const big = amt >= 120 || h.peak >= 300;
    if (h.army >= 2 && port && r.chance(0.7)) {
      h.ports.push(port.id); if (!has(h.branches, port.id)) h.branches.push(port.id);
      h.wealth += amt * 0.4; port.stability = Math.max(0.05, port.stability - 0.08);
      note(h, `Se cobra la deuda de ${f.name} con el puerto de ${port.name}`, y);
      if (big) this.hlog(2, 'politica', ['Bancarrota soberana: ', this.art(f), this.rf(f), ' no puede pagar y ', ...this.ah2(h), ' ocupa ', this.rc(port), ' para cobrarse la deuda.'], `Debía ${fmt(amt)} monedas, y ${h.art === 'el' ? 'el' : 'la'} ${h.name} tenía soldados de sobra para no esperar a que el rey las encontrara.`);
    } else if (h.infl >= 45 && r.chance(0.5)) {
      h.infl = Math.min(100, h.infl + 6); h.wealth += amt * 0.3;
      note(h, `${f.name} suspende pagos; la casa perdona parte a cambio de privilegios`, y);
      if (big) this.hlog(2, 'politica', ['Bancarrota soberana: ', this.art(f), this.rf(f), ' suspende el pago de su deuda con ', ...this.ah2(h), '.'], `La casa prefirió perdonar buena parte de las ${fmt(amt)} monedas a cambio de exenciones de aduanas y del derecho a recaudar en sus puertos.`);
    } else {
      h.wealth -= amt * 0.25; h.rep = Math.max(0, h.rep - 15);
      note(h, `${f.name} no paga ${fmt(amt)} monedas`, y);
      if (big) this.hlog(2, 'politica', ['Bancarrota soberana: ', this.art(f), this.rf(f), ' no paga lo que debe ', AL(h), this.rh2(h), '.'], `${fmt(amt)} monedas prestadas se perdieron para siempre. Ningún banquero volverá a fiarse de ${f.name} en una generación.`);
    }
    if (h.wealth < 0) this.houseBreak(h, `la bancarrota de ${f.name} la deja sin fondos`);
  };

  // ───────── dependencia de una banca extranjera
  P.debtWatch = function () {
    const y = this.year, seen = new Set();
    for (const h of H2(this)) if (h.alive) for (const l of h.loans) seen.add(l.f);
    for (const f of this.factions) {
      if (!f.alive) continue;
      if (!seen.has(f.id) && !f.depH) continue;
      const d = this.debtOf(f);
      if (d.dep && d.main) {
        if (f.depH !== d.main.id) {
          f.depH = d.main.id; f.depY = y;
          d.main.depLog = d.main.depLog || {}; if (f.cities.length >= 2 && !d.main.depLog[f.id]) { d.main.depLog[f.id] = y; this.hlog(1, 'politica', ['Las finanzas de ', this.art(f), this.rf(f), ' dependen ya por completo ', DL(d.main), this.rh2(d.main), '.'], `Debe ${fmt(d.tot)} monedas, casi todas ${AL(d.main)} ${d.main.name} de ${(this.cities[d.main.seat] || {}).name}. Ningún ministro firma un impuesto sin consultar a sus banqueros.`); }
        }
      } else if (f.depH != null) f.depH = null;
    }
  };

  // ───────── enganches con elecciones y guerras
  const _el = P.electLeader;
  P.electLeader = function (f) {
    const res = _el.call(this, f);
    try { this.houseSponsor(f); } catch (e) { console.error(e); }
    return res;
  };
  P.houseSponsor = function (f) {
    const y = this.year, r = this.rng;
    if (y < 20 || !f.alive || !H2(this).length) return;
    const ru = this.chars[f.ruler]; if (!ru || ru.sponsor != null) return;
    const hs = H2(this).filter(h => h.alive && h.infl >= 50 && (seatF(this, h) === f || h.loans.some(l => l.f === f.id) || h.branches.filter(id => this.cities[id] && this.cities[id].faction === f.id).length >= 2));
    if (!hs.length) return;
    hs.sort((a, b) => b.infl - a.infl);
    const h = hs[0];
    if (!r.chance(h.infl / 1000)) return;
    ru.sponsor = h.id;
    ru.deeds.push(`Debió su elección al dinero ${h.art === 'el' ? 'del' : 'de la'} ${h.name} (año ${y}).`);
    h.infl = Math.min(100, h.infl + 3);
    note(h, `Compra la elección de ${ru.name} en ${f.name}`, y);
    if (this.hgap('votes', 25)) this.hlog(this.factions.every(x => !x.alive || x.cities.length <= f.cities.length) || H2(this).every(x => !x.alive || x.wealth <= h.wealth) ? 2 : 1, 'politica', [...this.ah2(h, true), ' compra los votos que llevan a ', this.rp(ru), ' al poder en ', this.art(f), this.rf(f), '.'], `${ru.name} no era el favorito de nadie, salvo de los banqueros: sus préstamos y sus regalos inclinaron la elección.`);
  };

  const _sw = P.startWar;
  P.startWar = function (att, def, type, extra) {
    try {
      const A = att && att[0], D = def && def[0];
      if (A && D && this.year > 20 && (this.houses2 || []).length) {
        // una banca acreedora de quien ataca puede vetar la guerra contra su ciudad natal
        if (type === 'conquista' || type === 'reclamacion') {
          const d = this.debtOf(A);
          const hm = d.dep ? d.main : null;
          if (hm && this.cities[hm.seat] && this.cities[hm.seat].faction === D.id && this.rng.chance(0.75)) {
            let event;
            if (this.year - (hm.vetoY || -999) >= 40) { hm.vetoY = this.year; event = this.hlog(1, 'diplomacia', [...this.ah2(hm, true), ', de quien depende ', this.art(A), this.rf(A), ', le niega más crédito y evita una guerra contra ', this.rf(D), '.'], 'Los banqueros no prestan para atacar su propia casa.'); }
            this.strategyWarVeto?.(extra, 'veto del acreedor extranjero', event);
            return null;
          }
        }
        // y quien ataca a su sede ve reclamadas sus deudas
        const dids = def.map(x => x.id);
        for (const h of H2(this)) {
          if (!h.alive || !h.loans.length) continue;
          const sf = seatF(this, h); if (!sf || dids.indexOf(sf.id) < 0) continue;
          let got = 0;
          for (let i = h.loans.length - 1; i >= 0; i--) {
            const l = h.loans[i]; if (l.f !== A.id) continue;
            const paid = Math.min(A.gold * 0.5, l.amt); if (paid <= 0) continue;
            A.gold -= paid; h.wealth += paid; l.amt -= paid; got += paid;
            if (l.project != null) {
              l.paid += paid;
              if (l.amt < 1e-8) { l.amt = 0; closeWorkLoan(l, this.year, 'amortizado'); h.loans.splice(i, 1); }
            } else if (l.amt < 5) h.loans.splice(i, 1);
          }
          if (got > 0) { h.banned[A.id] = this.year; if (got >= 200 && this.hgap('call', 30)) this.hlog(1, 'diplomacia', [...this.ah2(h, true), ' reclama de golpe sus deudas ', AF(this, A), this.rf(A), ', que ataca a su ciudad: ', fmt(got), ' monedas.']); }
        }
      }
    } catch (e) { console.error(e); }
    return _sw.call(this, att, def, type, extra);
  };

  // ═════════════════════════ ESTAMENTOS Y LEGITIMIDAD
  P.warRecord = function (f, span) {
    let win = 0, lose = 0, lastLost = null;
    const W = this.wars;
    for (let i = W.length - 1, n = 0; i >= 0 && n < 300; i--, n++) {
      const w = W[i];
      if (w.active || w.end == null || this.year - w.end > span || w.type === 'civil') continue;
      const a = has(w.att, f.id), d = has(w.def, f.id); if (!a && !d) continue;
      if (w.winner === 'A') { if (a) win++; else { lose++; if (!lastLost) lastLost = w; } }
      else if (w.winner === 'D') { if (d) win++; else { lose++; if (!lastLost) lastLost = w; } }
    }
    return { win, lose, lastLost };
  };

  P.estateData = function (f) {
    let pop = 0, routes = 0, schools = 0, prosp = 0, pw = 0, stab = 0, rel = 0, cp = 0; const cl = {};
    for (const id of f.cities) {
      const c = this.cities[id]; if (!c || !c.alive) continue;
      const p = Math.max(1, c.pop); pop += p; routes += c.routesN || c.routes || 0; if (c.school) schools++;
      stab += (c.stability == null ? 0.6 : c.stability) * p;
      if (c.eco) { prosp += c.eco.prosp * p; pw += p; }
      if (c.religion === f.religion) rel += p;
      if (c.cls) { cp += p; for (const k in c.cls) cl[k] = (cl[k] || 0) + c.cls[k] * p; }
    }
    if (!pop) pop = 1;
    let cls = null;
    if (cp) { cls = {}; for (const k in cl) cls[k] = cl[k] / cp; }
    return { pop, routes, schools, prosp: pw ? prosp / pw : 0.6, stab: stab / pop, relShare: rel / pop, cls };
  };

  P.estateTarget = function (f, D, rec) {
    const y = this.year, e = f.era, R = f.reforms || {};
    const rel = this.religions[f.religion] || {}, cul = this.cultures[f.culture] || {}, tr = cul.traditions || [];
    const kn = k => (this.knows ? this.knows(f, k) : false);
    const hc = this.housesIn(f).length;
    const gens = (f.generals || []).reduce((n, id) => n + (alive(this.chars[id]) ? 1 : 0), 0);
    const G = GOV[f.gov] || {}, el = !!G.elective;
    const t = {};
    t.ari = Math.max(2, (e >= 2 ? 14 : 8) + Math.min(18, (f.nobles || []).length * 1.5) + (el ? -8 : 0) + (e >= 7 ? -9 : 0) + (e >= 8 ? -3 : 0) + (has(['electiva', 'shogunato', 'reino', 'principado', 'diarquia', 'tetrarquia', 'mameluco'], f.gov) ? 6 : 0) + (R.servidumbre ? -4 : 0) + (f.regency ? 4 : 0));
    t.cle = Math.max(3, 8 + (({ teocracia: 38, episcopal: 34, califato: 22, orden: 24 })[f.gov] || 0) + (has(rel.tenets, 'sacerdocio') ? 5 : 0) + (f.blessed > y ? 3 : 0) + (rel.folk ? -2 : 0) - (e >= 7 ? 6 : 0) - (e >= 8 ? 3 : 0) + D.relShare * 4);
    t.mer = 4 + Math.min(22, D.routes * 1.1) + (has(['mercante', 'liga', 'compania'], f.gov) ? 22 : 0) + Math.min(15, hc * 5) + (e >= 6 ? 6 : 0) + (e >= 7 ? 4 : 0) + (has(tr, 'mercaderes') ? 5 : 0);
    t.mil = 6 + Math.min(18, (f.wars || 0) * 5) + Math.min(12, rec.win * 3) + Math.min(6, gens * 1.2) + (has(['junta', 'regimen', 'protectorado', 'shogunato', 'mameluco', 'horda', 'orden'], f.gov) ? 22 : 0) + (has(['imperio', 'hegemonia', 'califato'], f.gov) ? 6 : 0) - (f.brokeUntil > y ? 4 : 0);
    t.cam = e <= 1 ? 50 : e <= 4 ? 40 : e === 5 ? 36 : e === 6 ? 29 : e === 7 ? 17 : 8;
    t.int = e < 2 ? 1 : 2 + (e >= 5 ? 3 : 0) + (kn('imprenta') ? 7 : 0) + (kn('universidad') ? 6 : 0) + Math.min(8, D.schools * 1.5) + (e >= 7 ? 6 : 0) + (e >= 8 ? 6 : 0) + (f.ideo ? 3 : 0);
    t.tra = e < 5 ? 1 : e === 5 ? 3 : e === 6 ? 6 : e === 7 ? 22 : 30;
    if (D.cls) {
      t.cam = t.cam * 0.75 + (D.cls.campesinos || 0) * 100 * 0.25;
      t.tra = t.tra * 0.75 + ((D.cls.obreros || 0) + (D.cls.artesanos || 0) * 0.5) * 100 * 0.25;
      t.mer = t.mer * 0.8 + (D.cls.burgueses || 0) * 100 * 0.2;
    }
    return t;
  };

  P.legitTarget = function (f, D, rec) {
    const y = this.year, G = GOV[f.gov] || {}, e = f.era, ru = this.chars[f.ruler], el = !!G.elective, R = f.reforms || {};
    const sp = ru && ru.sponsor != null ? ru.sponsor : -1;
    // dinástica
    let din = 40;
    if (ru) {
      const reign = y - (ru.reignStart != null ? ru.reignStart : y);
      din = el ? 58 : 45;
      din += ({ herencia: 18, fundador: 12, eleccion: 8, conclave: 14, usurpacion: -22, rebelion: -18, titere: -35 })[ru.how] || 0;
      const hs = this.houses[f.house]; if (hs && !el) din += Math.min(15, (y - hs.founded) / 12);
      din += Math.min(14, reign * 0.5);
      if (f.regency) din -= 8;
      if (this.age(ru) < 16) din -= 6;
      if (f.lastCivil && y - f.lastCivil < 30) din -= 10;
      if (sp >= 0) din -= 6;
    }
    const memory = this.humanAge ? this.documentedLegitimacy(f, ru) : 0;
    din += memory;
    // religiosa
    let rel = 22 + D.relShare * 68 + (f.gov === 'teocracia' ? 10 : 0) + (f.blessed > y ? 14 : 0) - (f.excom > y ? 35 : 0);
    // militar
    let mil = 50 + rec.win * 9 - rec.lose * 11 + (has(['junta', 'regimen', 'protectorado', 'shogunato', 'mameluco'], f.gov) ? 8 : 0);
    // popular
    let pop = 12 + D.prosp * 48 + D.stab * 36 - (f.wars ? 4 : 0) + Math.min(8, Object.keys(R).length * 2);
    if (f.lastFamine && y - f.lastFamine < 25) pop -= 22 * (1 - (y - f.lastFamine) / 25);
    // constitucional
    const C = { constitucional: 86, republica: 72, federacion: 76, mercante: 68, liga: 66, popular: 55, polis: 70, confederacion: 60, comuna: 50, electiva: 60, reino: 42, principado: 44, imperio: 36, hegemonia: 30, diarquia: 55, califato: 34, tribu: 55, jefatura: 50, horda: 40, teocracia: 35, tirania: 20, protectorado: 25, regimen: 14, junta: 12, shogunato: 30, mameluco: 30, orden: 50, virreinato: 35, pirata: 55, ancianos: 60, compania: 40, tecnocracia: 40, libre: 55, taifa: 40, episcopal: 40, triunvirato: 35, tetrarquia: 35, divino: 30 };
    let con = C[f.gov] != null ? C[f.gov] : 45;
    con = 50 + (con - 50) * (e >= 5 ? 1 : 0.6);
    con += (f.code ? 8 : 0) + (R.sufragio ? 6 : 0) - (f.lastCoupY && y - f.lastCoupY < 20 ? 15 : 0) - (sp >= 0 ? 8 : 0);
    // económica
    const dt = this.debtOf(f);
    let eco = 68 + Math.min(14, (f.income || 0) / 5) - clamp(dt.tot / (Math.max(10, f.income || 0) * 14), 0, 1.5) * 34 - (f.sovDefault && y - f.sovDefault < 25 ? 22 : 0) - (f.brokeUntil > y ? 18 : 0) + (this.housesIn(f).length ? 4 : 0);
    return { din: clamp(din, 0, 100), rel: clamp(rel, 0, 100), mil: clamp(mil, 0, 100), pop: clamp(pop, 0, 100), con: clamp(con, 0, 100), eco: clamp(eco, 0, 100) };
  };

  // cada estamento apoya o rechaza al gobernante según sus intereses
  P.estateMoods = function (f) {
    const G = GOV[f.gov] || {}, e = f.era, L = f.legit, ru = this.chars[f.ruler], R = f.reforms || {}, y = this.year, el = !!G.elective;
    const force = has(['junta', 'regimen', 'protectorado', 'shogunato', 'mameluco', 'tirania'], f.gov);
    const absolute = has(['reino', 'imperio', 'principado', 'hegemonia', 'califato', 'shogunato'], f.gov);
    const m = {};
    m.ari = (({ electiva: 0.5, shogunato: 0.3, reino: 0.2, principado: 0.2, diarquia: 0.3, tetrarquia: 0.1, imperio: -0.1, hegemonia: -0.15, constitucional: -0.2, republica: -0.4, popular: -0.8, federacion: -0.3, mercante: -0.2, tirania: -0.2, regimen: -0.4, junta: -0.4 })[f.gov] || 0) - (f.ideo === 'absolutismo' ? 0.3 : 0) - (R.servidumbre ? 0.25 : 0) + (f.regency ? 0.25 : 0) + (L.din - 50) / 120;
    m.cle = (L.rel - 50) / 55 + (has(['teocracia', 'califato', 'episcopal', 'orden'], f.gov) ? 0.35 : 0) - (f.ideo === 'liberalismo' || f.ideo === 'socialismo' ? 0.25 : 0) - (e >= 7 ? 0.05 : 0);
    m.mer = (L.eco - 50) / 70 + (has(['mercante', 'liga', 'compania', 'republica', 'constitucional', 'federacion'], f.gov) ? 0.4 : 0) - (force || f.ideo === 'absolutismo' ? 0.3 : 0) - (e >= 6 && absolute ? 0.25 : 0) - (ru && has(ru.traits, 'codicioso') ? 0.15 : 0) - Math.min(0.3, (f.wars || 0) * 0.08);
    m.mil = (L.mil - 50) / 45 + (has(['junta', 'regimen', 'protectorado', 'shogunato', 'mameluco', 'orden', 'horda'], f.gov) ? 0.5 : 0) - (f.brokeUntil > y ? 0.3 : 0) - (e >= 6 && has(['republica', 'popular'], f.gov) ? 0.1 : 0);
    m.cam = (L.pop - 50) / 50 - (e >= 5 && !el && !R.servidumbre ? 0.12 : 0) - Math.min(0.3, (f.wars || 0) * 0.08) - (f.lastFamine && y - f.lastFamine < 20 ? 0.25 : 0);
    m.int = (L.con - 50) / 65 + (f.ideo === 'liberalismo' ? 0.2 : f.ideo === 'tecnocracia' ? 0.15 : 0) - (f.ideo === 'tradicionalismo' || f.gov === 'teocracia' ? 0.35 : 0) - (has(['regimen', 'junta', 'protectorado'], f.gov) ? 0.35 : 0);
    m.tra = (L.pop - 50) / 55 + (R.sufragio ? 0.12 : 0) + (R.sanidad ? 0.12 : 0) + (R.escuela ? 0.06 : 0) + (f.gov === 'popular' ? 0.5 : 0) - (f.gov === 'junta' ? 0.35 : f.gov === 'regimen' ? 0.2 : 0);
    for (const k of EK) m[k] = Math.round(clamp(m[k], -1, 1) * 100) / 100;
    return m;
  };

  P.estateOne = function (f) {
    const D = this.estateData(f), rec = this.warRecord(f, 40);
    // estamentos: objetivo normalizado a 100 y suavizado por inercia
    const t = this.estateTarget(f, D, rec);
    let s = 0; for (const k of EK) s += t[k]; for (const k of EK) t[k] = t[k] / s * 100;
    if (!f.est) f.est = Object.assign({}, t);
    else { for (const k of EK) f.est[k] += (t[k] - f.est[k]) * 0.45; let s2 = 0; for (const k of EK) s2 += f.est[k]; for (const k of EK) f.est[k] = f.est[k] / s2 * 100; }
    // legitimidad
    const lt = this.legitTarget(f, D, rec);
    if (!f.legit) f.legit = Object.assign({}, lt);
    else for (const k of LK) f.legit[k] += (lt[k] - f.legit[k]) * 0.5;
    f.mood = this.estateMoods(f);
    let tot = 0; for (const k of LK) tot += f.legit[k];
    f.legitAvg = tot / LK.length;
    this.revolutionStep(f, rec);
  };

  P.estateStep = function () {
    const y = this.year;
    for (const f of this.factions) {
      if (!f.alive || f.era < 2 || !f.cities.length || (y + f.id) % 10 !== 0) continue;
      try { this.estateOne(f); } catch (e) { console.error(e); }
    }
  };

  // ───────── golpes y revoluciones con causa
  P.revolutionStep = function (f, rec) {
    const y = this.year, r = this.rng, est = f.est, L = f.legit, M = f.mood, G = GOV[f.gov] || {}, e = f.era;
    f.estPress = 0;
    const ru = this.chars[f.ruler];
    if (!ru || f.cities.length < 2 || !this.cities[f.capital]) return;
    const el = !!G.elective, mon = !el && f.house >= 0;
    // presiones de cada tipo, entre 0 y 1
    const press = {};
    const noMil = has(['junta', 'regimen', 'protectorado', 'shogunato', 'mameluco', 'horda', 'tribu', 'jefatura', 'teocracia'], f.gov);
    if (e >= 3 && !noMil && (mon || (el && e >= 5))) press.militar = rec.lose > 0 && est.mil >= 12 ? clamp((est.mil - 9) / 14, 0, 1) * clamp((56 - L.mil) / 30, 0, 1) : 0; // solo con causa por estamentos (derrota reciente + ejército pesado): los golpes de general y las juntas de polities.js y politics.js ya cubren el resto
    if (mon && G.rank >= 2) press.palaciego = clamp((est.ari - 16) / 12, 0, 1) * clamp((0.3 - M.ari) / 0.5, 0, 1);
    if (e >= 2 && f.gov !== 'teocracia' && mon) press.religioso = clamp((est.cle - 10) / 10, 0, 1) * clamp((58 - L.rel) / 30, 0, 1);
    if (e >= 6 && mon && has(['reino', 'imperio', 'principado', 'califato', 'shogunato', 'diarquia', 'tetrarquia', 'hegemonia'], f.gov)) press.burgues = f.gov === 'constitucional' ? 0 : clamp((est.mer - 12) / 10, 0, 1) * clamp((0.2 - M.mer) / 0.4, 0, 1) * clamp(est.ari / 24, 0.5, 1.2);
    if (e >= 4 && f.cities.length >= 3) { const w = est.cam + est.tra; press.popular = clamp((w - 35) / 20, 0, 1) * clamp((0.05 - (M.cam * est.cam + M.tra * est.tra) / Math.max(1, w)) / 0.4, 0, 1); }
    if (e >= 5 && has(['republica', 'federacion', 'constitucional', 'popular', 'mercante', 'liga'], f.gov) && (has(ru.traits, 'ambicioso') || has(ru.traits, 'cruel') || has(ru.traits, 'paranoico'))) press.autogolpe = clamp((est.mil - 8) / 10, 0, 1) * clamp((72 - L.con) / 40, 0, 1);
    // presión sostenida: hacen falta dos comprobaciones seguidas por encima del umbral
    const sust = f.sust || (f.sust = {});
    for (const k in press) { sust[k] = press[k] > 0.1 ? (sust[k] || 0) + 1 : 0; if (sust[k] < 2) press[k] = 0; }
    for (const k in sust) if (!(k in press)) sust[k] = 0;
    let mx = 0; for (const k in press) mx = Math.max(mx, press[k]);
    f.estPress = mx;
    const lastGov = f.govHist && f.govHist.length ? f.govHist[f.govHist.length - 1].y : f.founded;
    const calm = y - lastGov < 15 || y - (f.lastRevY || -999) < 40 || y - (this._lastRevW || -999) < 100;
    if (!calm) {
      const P2 = { militar: 0.16, palaciego: 0.14, religioso: 0.16, burgues: 0.1, popular: 0.14, autogolpe: 0.12 };
      const ks = Object.keys(press).filter(k => press[k] > 0.05); r.shuffle(ks);
      for (const k of ks) {
        if (!r.chance(press[k] * P2[k])) continue;
        let done = false;
        if (k === 'militar') done = this.revMilitary(f, ru, rec);
        else if (k === 'palaciego') done = this.revPalace(f, ru);
        else if (k === 'religioso') done = this.revReligious(f, ru);
        else if (k === 'burgues' || k === 'popular') {
          const run = () => k === 'burgues' ? this.revBourgeois(f, ru) : this.revPopular(f, ru);
          if (this.historyDisabled || !this.historyContext) done = run();
          else {
            const factors = [{ name: 'presión aplicada', value: press[k] }, { name: 'probabilidad aplicada', value: press[k] * P2[k] }];
            for (const group of k === 'burgues' ? ['mer', 'ari'] : ['cam', 'tra']) {
              factors.push({ name: 'peso del estamento ' + group, value: est[group] });
              if (k === 'popular' || group === 'mer') factors.push({ name: 'ánimo del estamento ' + group, value: M[group] });
            }
            done = this.historyContext('regime', { f: f.id, ruler: ru.id, rule: 'revolutionStep.' + k, kind: k, factors,
              conditions: [{ name: 'era', value: e }, { name: 'comprobaciones consecutivas de presión', value: sust[k] }] }, run);
          }
        }
        else if (k === 'autogolpe') done = this.revAutogolpe(f, ru);
        if (done) { this.revCount = (this.revCount || 0) + 1; f.lastRevY = y; this._lastRevW = y; f.lastCoupY = y; return; }
      }
    }
    // reforma pacífica: la monarquía absoluta se vuelve constitucional sin revolución
    if (!calm && e >= 6 && mon && has(['reino', 'imperio', 'principado'], f.gov) && est.mer + est.int >= 24 && est.ari < 26 && L.pop >= 45 && !f.estPress) {
      const p = 0.04 * clamp((est.mer + est.int - 20) / 20, 0, 1.5);
      if (r.chance(p)) {
        f.lastRevY = y;
        this.changeGov(f, 'constitucional', 'event', `Los comerciantes y los letrados, que pesan ya ${frac(est.mer + est.int)} del poder del Estado, pidieron una constitución sin levantar una sola barricada. ${ru.name}, con el país en paz y la aristocracia debilitada, prefirió ceder a esperar la revolución.`);
        f.legit.con = Math.min(100, f.legit.con + 20); f.est.ari = Math.max(2, f.est.ari - 3);
      }
    }
  };

  const hurt = (s, f, d) => { for (const id of f.cities) { const c = s.cities[id]; if (c) c.stability = Math.max(0.05, c.stability - d); } };
  const depose = (s, f, ru, fate) => {
    f.ruler = -1; ru.reignEnd = s.year;
    if (fate === 'kill') s.kill(ru, 'asesinato'); else if (fate === 'exec') s.kill(ru, 'ejecutado');
  };

  P.revMilitary = function (f, ru, rec) {
    const y = this.year, r = this.rng, est = f.est, G = GOV[f.gov] || {};
    const why = `El ejército, que pesa ya ${frac(est.mil)} del poder del Estado, ${rec.lastLost ? `no perdonó la derrota en la ${rec.lastLost.name}` : `había perdido la confianza en ${ru.name}`}. ${f.wars ? 'La guerra seguía y las soldadas llegaban tarde.' : 'Sin guerras que ganar, los generales empezaron a mirar hacia el palacio.'}`;
    if (!G.elective) {
      const gens = (f.generals || []).map(id => this.chars[id]).filter(c => alive(c) && c.id !== ru.id && c.mar >= 9 && this.age(c) >= 22 && this.age(c) <= 62 && c.rulerOf < 0).sort((a, b) => b.mar + b.conq * 3 - (a.mar + a.conq * 3));
      const g = gens[0]; if (!g) return false;
      const cul = this.cultures[f.culture];
      const house = g.house >= 0 ? this.houses[g.house] : this.newHouse(f, cul, g);
      if (g.house < 0) { g.house = house.id; house.members.push(g.id); }
      house.noble = false; g.how = 'usurpacion'; g.pred = ru.id;
      const killed = r.chance(0.4);
      ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por el ejército de su general ${g.name} (año ${y}).`);
      depose(this, f, ru, killed ? 'kill' : null);
      this.setRuler(f, g, true); f.house = house.id;
      g.deeds.push(`Tomó el poder en ${f.name} con el apoyo del ejército (año ${y}).`);
      hurt(this, f, 0.05);
      this.log(3, 'politica', ['Golpe militar en ', this.art(f), this.rf(f), g.female ? ': la general ' : ': el general ', this.rp(g), killed ? ' manda matar a ' : ' destrona a ', this.rp(ru), ' y se proclama ', this.titleOf(g), '.'], why);
      return true;
    }
    if (f.era < 5) return false;
    f.juntaEnd = y + r.int(12, 40);
    ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por un golpe militar (año ${y}).`);
    this.changeGov(f, 'junta', 'event', why);
    f.house = -1; this.electLeader(f);
    return true;
  };

  const newNoble = (s, f, o) => {
    const cul = s.cultures[f.culture];
    const hs = f.nobles.filter(id => id !== f.house && s.houses[id]);
    const house = hs.length && s.rng.chance(0.8) ? s.houses[s.rng.pick(hs)] : s.newHouse(f, cul, null, true);
    const ch = s.newChar(Object.assign({ f, house, female: s.rng.chance(0.1), born: s.year - s.rng.int(25, 50), culture: cul, court: f.id, boost: 'dip' }, o || {}));
    if (house.founder < 0) house.founder = ch.id;
    return ch;
  };

  P.revPalace = function (f, ru) {
    const y = this.year, r = this.rng, est = f.est;
    const heir = this.chars[f.heir];
    let nr = heir && alive(heir) && heir.id !== ru.id && this.age(heir) >= 16 && r.chance(0.6) ? heir : null;
    if (!nr) nr = newNoble(this, f, { traits: ['ambicioso'] });
    const reason = has(ru.traits, 'cruel') ? 'sus crueldades' : has(ru.traits, 'codicioso') ? 'su codicia con los impuestos' : has(ru.traits, 'cobarde') ? 'su cobardía' : 'su desprecio por los privilegios de los grandes señores';
    const killed = r.chance(0.35);
    nr.how = 'usurpacion'; nr.pred = ru.id;
    ru.deeds.push(`Fue depuest${ru.female ? 'a' : 'o'} por una conjura de palacio (año ${y}).`);
    depose(this, f, ru, killed ? 'kill' : null);
    this.setRuler(f, nr, true);
    nr.deeds.push(`Subió al trono de ${f.name} tras una conjura de palacio (año ${y}).`);
    f.est.ari = Math.max(2, f.est.ari - 2);
    this.log(f.cities.length >= 6 ? 3 : 2, 'politica', ['Golpe de palacio en ', this.art(f), this.rf(f), ': ', this.rp(nr), killed ? ' manda matar a ' : ' aparta del trono a ', this.rp(ru), '.'],
      `Los grandes nobles, que pesan ya ${frac(est.ari)} del poder del Estado, estaban hartos de ${reason}. Una noche, la guardia del palacio miró hacia otro lado.`);
    return true;
  };

  P.revReligious = function (f, ru) {
    const y = this.year, r = this.rng, est = f.est;
    const rel = this.religions[f.religion]; if (!rel) return false;
    const heresy = f.excom > y ? `, excomulgad${ru.female ? 'a' : 'o'} por la Iglesia` : f.legit.rel < 30 ? ', que apenas pisaba un templo' : '';
    const why = `El clero de ${rel.name}, que pesa ya ${frac(est.cle)} del poder del Estado, no toleraba más a ${ru.name}${heresy}. Desde los púlpitos se predicó que obedecerle era pecado.`;
    if (f.cities.length <= 5 && f.era <= 6 && !(GOV[f.gov] || {}).elective && r.chance(0.12)) {
      ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por el clero (año ${y}).`);
      this.changeGov(f, 'teocracia', 'event', why + ' Esta vez los sacerdotes no se conformaron con elegir un rey: tomaron el poder ellos mismos.');
      f.house = -1; this.electLeader(f); f.excom = 0;
      return true;
    }
    if ((GOV[f.gov] || {}).elective) return false;
    const nr = newNoble(this, f, { traits: ['piadoso'], boost: 'lea' });
    nr.how = 'usurpacion'; nr.pred = ru.id;
    ru.deeds.push(`Fue depuest${ru.female ? 'a' : 'o'} por el clero (año ${y}).`);
    depose(this, f, ru, r.chance(0.25) ? 'kill' : null);
    this.setRuler(f, nr, true);
    nr.deeds.push(`Subió al trono de ${f.name} con el apoyo de la Iglesia (año ${y}).`);
    f.excom = 0; f.blessed = y + 15;
    this.log(f.cities.length >= 6 ? 3 : 2, 'religion', ['Golpe religioso en ', this.art(f), this.rf(f), ': los sacerdotes de ', this.relArt(rel), this.rr(rel), ' deponen a ', this.rp(ru), ' y coronan a ', this.rp(nr), '.'], why);
    return true;
  };

  P.revBourgeois = function (f, ru) {
    const y = this.year, r = this.rng, est = f.est;
    const cap = this.cities[f.capital];
    const rev = 'Revolución burguesa de ' + (cap ? cap.name : f.baseName);
    const why = `La ${rev}: los comerciantes y banqueros, que pesan ya ${frac(est.mer)} del poder del Estado, se negaron a seguir pagando sin voz mientras la aristocracia (${frac(est.ari)}) se repartía los cargos.`;
    const republic = r.chance(0.5) && f.cities.length <= 16;
    if (republic) {
      ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por la ${rev} (año ${y}).`);
      this.changeGov(f, 'republica', 'event', why + ` ${ru.name} huyó de la capital y se proclamó la república.`);
      f.house = -1; this.electLeader(f);
    } else {
      this.changeGov(f, 'constitucional', 'event', why + ` ${ru.name} juró una constitución para conservar la corona.`);
    }
    hurt(this, f, 0.04);
    f.est.mer = Math.min(60, f.est.mer + 2); f.est.ari = Math.max(2, f.est.ari - 4);
    return true;
  };

  P.revPopular = function (f, ru) {
    const y = this.year, r = this.rng, est = f.est;
    const w = est.cam + est.tra;
    const why = `Los campesinos y los trabajadores, que suman ${frac(w)} del poder del Estado, no aguantaron más ${f.lastFamine && y - f.lastFamine < 25 ? 'el hambre' : f.wars ? 'las levas y los impuestos de la guerra' : 'la miseria'}.`;
    if (f.era >= 7) {
      const g = est.tra >= est.cam && GOV.popular ? 'popular' : 'republica';
      ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por una revolución popular (año ${y}).`);
      this.changeGov(f, g, 'event', `Revolución popular: ${why} El ejército se negó a disparar y ${ru.name} abandonó el poder.`);
      f.house = -1; this.electLeader(f);
    } else {
      const cul = this.cultures[f.culture];
      const house = this.newHouse(f, cul, null);
      const ch = this.newChar({ f, house, female: r.chance(0.15), born: y - r.int(28, 48), culture: cul, court: f.id, traits: [r.pick(['carismatico', 'valiente', 'justo'])], boost: 'lea' });
      house.founder = ch.id; ch.how = 'rebelion'; ch.pred = ru.id;
      ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por un alzamiento popular (año ${y}).`);
      depose(this, f, ru, r.chance(0.5) ? 'exec' : null);
      this.setRuler(f, ch, true); f.house = house.id;
      ch.deeds.push(`Se puso al frente del alzamiento popular y tomó el poder (año ${y}).`);
      if (f.era >= 5) (f.reforms || (f.reforms = {})).servidumbre = y;
      const event = this.log(3, 'politica', ['Alzamiento popular en ', this.art(f), this.rf(f), ': ', this.rp(ch), ' derroca a ', this.rp(ru), '.'], why + ' Los siervos quemaron los registros de sus señores y marcharon sobre la capital.');
      this.historyRegimeEvent?.(event, f, f.gov, { name: 'gobernante', from: ru.id, to: ch.id });
    }
    hurt(this, f, 0.08);
    f.legit.pop = Math.min(100, f.legit.pop + 15);
    return true;
  };

  P.revAutogolpe = function (f, ru) {
    const y = this.year, est = f.est;
    if (!ru || !alive(ru)) return false;
    let house = this.houses[ru.house];
    if (!house) { house = this.newHouse(f, this.cultures[f.culture], ru); ru.house = house.id; house.members.push(ru.id); }
    const old = GOV[f.gov].n.toLowerCase();
    ru.deeds.push(`Se quedó con todo el poder en un autogolpe (año ${y}).`);
    this.changeGov(f, 'regimen', 'event', `${ru.name}, ${has(ru.traits, 'cruel') ? 'cruel y sin escrúpulos' : 'ambicioso'}, disolvió las cámaras: el ejército, que pesa ya ${frac(est.mil)} del poder del Estado, le obedecía a él y no a la ${old}. Se acabaron las elecciones.`);
    f.house = ru.house; f.termEnd = 0; ru.how = 'usurpacion';
    hurt(this, f, 0.03);
    return true;
  };

  // ───────── efectos en la estabilidad
  const _es = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _es ? _es.call(this, f, c) : 0;
    if (f && f.legitAvg != null) s += clamp((f.legitAvg - 50) / 50, -1, 1) * 0.06 - (f.estPress || 0) * 0.05;
    return s;
  };

  // ───────── gancho anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const y = this.year;
    try { if (y % 10 === 3) this.houseFoundStep(); } catch (e) { console.error(e); }
    try { if (y % 5 === 4) this.houseStep(); } catch (e) { console.error(e); }
    try { if (y % 10 === 6) this.debtWatch(); } catch (e) { console.error(e); }
    try { this.estateStep(); } catch (e) { console.error(e); }
  };

  // ═════════════════════════ INTERFAZ
  const insert = (h, b) => { const i = h.indexOf('<h3'); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b; };
  const col = v => (v >= 65 ? '#8fd08a' : v >= 40 ? '#e0c060' : '#e0483a');

  const _ref = U.ref;
  U.ref = function (p) {
    if (p && typeof p === 'object' && p.k === 'q') return this.L('q', p.id, p.n, '#8fd0b0');
    return _ref.call(this, p);
  };
  const _rl = U.refLabel;
  U.refLabel = function (r) { if (r && r.k === 'q') { const h = (this.sim.houses2 || [])[r.id]; return h ? h.name : ''; } return _rl.call(this, r); };
  const _fr = U.focusRef;
  U.focusRef = function (r) { if (r && r.k === 'q') { const h = (this.sim.houses2 || [])[r.id]; if (h) return _fr.call(this, { k: 'c', id: h.seat }); return; } return _fr.call(this, r); };
  U.lq = function (h) { return h ? this.L('q', h.id, h.name, '#8fd0b0', !h.alive) : '—'; };

  const _ri = U.renderInspector;
  U.renderInspector = function () {
    if (this.cur && this.cur.k === 'q' && this.sim) {
      const el = document.getElementById('tab-inspector');
      const h = (this.sim.houses2 || [])[this.cur.id];
      this.paint(el, this.navBar() + (h ? this.pTradeHouse(h) : ''));
      return;
    }
    return _ri.call(this);
  };

  // ficha de una casa de comercio
  U.pTradeHouse = function (h) {
    const s = this.sim, F = s.factions, C = s.cities;
    const sc = C[h.seat], sf = sc ? F[sc.faction] : null;
    let o = `<div class="insp-head"><div class="geo-ico gold">◈</div><div><h2>${esc(h.name)}</h2><div class="sub">${KL[h.kind]} · desde el ${PX.fmtYear ? PX.fmtYear(h.y) : h.y}${h.alive ? '' : ` · ${esc(h.endHow || 'disuelta')} en el ${PX.fmtYear ? PX.fmtYear(h.endY) : h.endY}`}</div></div></div>`;
    o += this.kv([
      ['Sede', sc ? this.lc(sc) + (sf ? ' <span class="muted">· ' + this.lf(sf) + '</span>' : '') : '—'],
      h.alive && ['Jefe', this.lpp(s.chars[h.head])],
      ['Fundador', this.lpp(s.chars[h.founder])],
      s.houses[h.dyn] && ['Familia', this.lh(s.houses[h.dyn])],
      h.alive && ['Riqueza', `${fmt(h.wealth)} monedas <span class="muted">(máx. ${fmt(h.peak)})</span>`],
      h.alive && ['Influencia', `${Math.round(h.infl)}/100`],
      h.alive && h.army > 0 && ['Fuerza armada', String(h.army)],
      h.indep >= 0 && F[h.indep] && ['Estado fundado', this.lf(F[h.indep])],
      h.into != null && H2(s)[h.into] && [h.endHow === 'fusión' ? 'Fusionada con' : 'Absorbida por', this.lq(H2(s)[h.into])],
    ]);
    const bs = h.branches.map(id => C[id]).filter(c => c && c.alive);
    if (bs.length) o += '<h3>SUCURSALES</h3>' + bs.map(c => `<div class="row"><span class="grow">${this.lc(c)}${c.id === h.seat ? ' <span class="muted small">· sede</span>' : has(h.ports, c.id) ? ' <span class="muted small">· puerto</span>' : ''}</span><span class="num">${F[c.faction] ? this.lf(F[c.faction]) : ''}</span></div>`).join('');
    if (h.loans.length) o += '<h3>PRESTAMOS</h3>' + h.loans.map(l => `<div class="row"><span class="grow">${F[l.f] ? this.lf(F[l.f]) : '—'}${l.arr ? ' <span class="small" style="color:#e8964a">· atrasado</span>' : ''}</span><span class="num">${fmt(l.amt)} · ${FY(l.y)}</span></div>`).join('');
    o += '<h3>JEFES</h3>' + h.heads.slice().reverse().slice(0, 12).map(x => `<div class="row"><span class="grow">${this.lp(s.chars[x.id])}</span><span class="num">${FY(x.y0)} – ${x.y1 != null ? FY(x.y1) : (h.alive ? '' : FY(h.endY))}</span></div>`).join('');
    o += '<h3>HISTORIA</h3>' + h.hist.slice().reverse().map(x => `<div class="row"><span class="num" style="width:64px">${FY(x.y)}</span><span class="grow" style="white-space:normal">${esc(x.txt)}</span></div>`).join('');
    o += '<h3>CRÓNICA</h3>' + this.events(this.mentions('q', h.id), 15);
    return o;
  };

  // PODERES, LEGITIMIDAD y ACREEDORES en la ficha del Estado
  U.powersHTML = function (f) {
    const s = this.sim;
    if (!f.est || !f.legit) return '';
    let h = '<h3>PODERES</h3><div class="est-stack">' + EK.map(k => `<i style="width:${f.est[k].toFixed(1)}%;background:${EC[k]}" title="${EN[k]} ${Math.round(f.est[k])}%"></i>`).join('') + '</div>';
    for (const k of EK) {
      const m = f.mood ? f.mood[k] : 0, w = m >= 0.25 ? ['apoya', '#8fd08a'] : m <= -0.25 ? ['rechaza', '#e0705a'] : ['tibio', '#a8a49a'];
      h += `<div class="row est-row"><span class="sw" style="background:${EC[k]}"></span><span class="grow">${EN[k]}</span><span class="small" style="color:${w[1]}">${w[0]}</span><span class="num">${Math.round(f.est[k])}%</span></div>`;
    }
    const fh = f.founderHouse != null ? H2(s)[f.founderHouse] : null;
    if (fh) h += `<div class="small">Nació ${DL(fh)} ${this.lq(fh)}.</div>`;
    const hs = s.housesIn(f);
    if (hs.length) h += '<div class="small">' + ico('coin') + ' Casas de comercio: ' + hs.slice(0, 4).map(x => this.lq(x)).join(', ') + (hs.length > 4 ? ` y ${hs.length - 4} más` : '') + '</div>';
    h += '<h3>LEGITIMIDAD</h3>';
    for (const k of LK) { const v = Math.round(f.legit[k]); h += `<div class="row"><span class="grow">${LN[k]}</span><span class="num" style="color:${col(v)}">${v}</span></div><div class="phbar"><i style="width:${v}%;background:${col(v)}"></i></div>`; }
    const srt = LK.slice().sort((a, b) => f.legit[b] - f.legit[a]);
    h += `<div class="small muted">Lo que más lo sostiene: ${LN[srt[0]].toLowerCase()} · lo que más lo debilita: ${LN[srt[srt.length - 1]].toLowerCase()}</div>`;
    const d = s.debtOf(f);
    if (d.tot > 0) {
      h += '<h3>ACREEDORES</h3>';
      for (const x of d.by.slice(0, 5)) h += `<div class="row"><span class="grow">${this.lq(x.h)}</span><span class="num">${fmt(x.amt)}</span></div>`;
      h += `<div class="small muted">Deuda total: ${fmt(d.tot)} monedas${f.noCredit > s.year ? ' · sin crédito' : ''}</div>`;
      if (d.dep && d.main) h += `<div class="banner bad">Depende por completo ${DL(d.main)} ${esc(d.main.name)}, de ${esc((s.cities[d.main.seat] || {}).name || '?')}</div>`;
    }
    return h;
  };
  const _pf = U.pFaction;
  U.pFaction = function (f) {
    const h = _pf.call(this, f); if (!f || !f.alive) return h;
    try {
      const b = this.powersHTML(f); if (!b) return h;
      const i = h.indexOf('ECONOMÍA</h3>');
      const j = i >= 0 ? h.lastIndexOf('<h3', i) : -1;
      return j >= 0 ? h.slice(0, j) + b + h.slice(j) : insert(h, b);
    } catch (e) { console.error(e); return h; }
  };

  const _pc = U.pCity;
  U.pCity = function (c) {
    const h = _pc.call(this, c); if (!c || !c.alive) return h;
    try {
      const s = this.sim, rows = [];
      for (const x of H2(s)) {
        if (!x.alive) continue;
        const what = x.seat === c.id ? 'Sede' : has(x.ports, c.id) ? 'Puerto' : has(x.branches, c.id) ? 'Sucursal' : null;
        if (what) rows.push(`<div class="row">${ico('coin')}<span class="grow">${what} ${DL(x)}${this.lq(x)}</span><span class="num muted small">${fmt(x.wealth)}</span></div>`);
      }
      return rows.length ? insert(h, rows.slice(0, 3).join('')) : h;
    } catch (e) { return h; }
  };

  const _pChar = U.pChar;
  U.pChar = function (ch) {
    const h = _pChar.call(this, ch);
    try {
      if (!ch || ch.mh == null) return h;
      const x = H2(this.sim)[ch.mh]; if (!x) return h;
      const head = x.head === ch.id;
      const sp = ch.sponsor != null && ch.sponsor >= 0 && H2(this.sim)[ch.sponsor];
      return insert(h, `<div class="row">${ico('coin')}<span class="grow">${head ? (x.alive ? 'Cabeza' : 'Fue cabeza') : 'De la familia'} ${DL(x)}${this.lq(x)}</span></div>` + (sp ? `<div class="small muted">Llegó al poder con el dinero ${sp.art === 'el' ? 'del' : 'de la'} ${this.lq(sp)}.</div>` : ''));
    } catch (e) { return h; }
  };

  // Ahora: las mayores casas del mundo
  const _rw = U.renderWorld;
  U.renderWorld = function () {
    _rw.call(this);
    try {
      const s = this.sim, root = document.getElementById('tab-world'); if (!s || !root) return;
      const old = root.querySelector('.merch-now'); if (old) old.remove();
      const hs = H2(s).filter(h => h.alive).sort((a, b) => b.wealth - a.wealth).slice(0, 4);
      if (!hs.length) return;
      const rows = hs.map(h => `<div class="mn-row">${ico('coin')} ${this.lq(h)} <span class="muted small">${fmt(h.wealth)} · ${h.loans.length ? h.loans.length + ' préstamo' + (h.loans.length > 1 ? 's' : '') : KL[h.kind].toLowerCase()}</span></div>`).join('');
      const html = `<div class="merch-now modern-now"><h3>CASAS DE COMERCIO</h3>${rows}</div>`;
      const anchor = root.querySelector('.eco-now') || root.querySelector('.protag') || root.querySelector('.cent-now') || root.querySelector('.figsec');
      if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else root.insertAdjacentHTML('beforeend', html);
    } catch (e) { console.error(e); }
  };
})();
