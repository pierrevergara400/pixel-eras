// Comercio (rutas terrestres y marítimas), teocracias, repúblicas mercantes y confederaciones.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const ERAS = PX.ERAS, GOV = PX.GOV;
  const has = (arr, k) => arr.indexOf(k) >= 0;
  const P = PX.Sim.prototype;

  // ───────────────────────── comercio
  // el comercio se recalcula como generador: cede el turno cada 40 ciudades para que el juego pueda
  // repartir el cálculo entre varios cuadros (mismo orden, mismo resultado). updateTrade lo ejecuta entero.
  P.updateTrade = function () { const it = this.tradeGen(); while (!it.next().done); };
  P.tradeGen = function* () {
    const old = new Map(this.routes.map(rt => [rt.key, rt]));
    const routes = [];
    const used = new Set();
    const links = new Map(); // ciudad -> nº de rutas
    const cities = this.cities.filter(c => c.alive && (c.level >= 2 || c.id === this.factions[c.faction].capital) && this.factions[c.faction].era >= 1)
      .sort((a, b) => b.pop - a.pop).slice(0, 240);
    const RES = PX.RES;
    const luxC = new Map(); // los lujos de cada ciudad, calculados una vez por llamada
    const luxOf = c => { let s = luxC.get(c.id); if (s) return s; s = new Set(); for (const k of c.res) if (RES[k].lux) s.add(k); luxC.set(c.id, s); return s; };
    let nC = 0;
    for (const c of cities) {
      if (++nC % 40 === 0) yield;
      const f = this.factions[c.faction];
      const maxR = 1 + (c.level >= 3 ? 1 : 0) + (c.level >= 5 ? 1 : 0) + (c.coastal ? 1 : 0);
      if ((links.get(c.id) || 0) >= maxR) continue;
      const landR = 12 + f.era * 3, seaR = c.coastal ? Math.min(110, this.seaRange(f, c) * 1.1) : 0;
      const myLux = luxOf(c);
      const cands = [];
      for (const o of this.citiesNear(c, Math.max(landR, seaR))) {
        if (o.level < 1) continue;
        const g = this.factions[o.faction];
        if (g.era < 1) continue;
        const d = Math.hypot(o.x - c.x, o.y - c.y);
        const sea = o.land !== c.land;
        if (sea) { if (!c.coastal || !o.coastal || d > seaR) continue; }
        else if (d > landR) continue;
        if (o.faction !== c.faction) { const rl = this.peekRel(c.faction, o.faction); if (rl && rl.st === 'guerra') continue; if (g.closed > this.year || f.closed > this.year) continue; }
        const key = c.id < o.id ? c.id * 100000 + o.id : o.id * 100000 + c.id;
        if (used.has(key) || (links.get(o.id) || 0) >= 1 + (o.level >= 3 ? 1 : 0) + (o.level >= 5 ? 1 : 0) + (o.coastal ? 1 : 0)) continue;
        const oLux = luxOf(o);
        let comp = 0; for (const k of oLux) if (!myLux.has(k)) comp += RES[k].lux; for (const k of myLux) if (!oLux.has(k)) comp += RES[k].lux;
        let v = 1 + comp + Math.sqrt(Math.min(c.pop, o.pop)) / 25;
        if (o.faction === c.faction) v *= 0.6;
        if (sea) v *= 1.3;
        const access = this.greatWorksTradeFactor?.(key, sea) ?? 1;
        const plan = sea && this.humanAge && this.national?.mode === 'active' &&
          this.strategyOf(f.id)?.plans.find(p => p.family === 'maritime' && p.city === c.id &&
            p.grant != null && this.year - p.grant < 15 && p.status === 'active');
        const portPlan = plan && { state: f.id, year: plan.grant };
        const base = v / (1 + d / (sea ? 60 : 30)) * (sea ? 1.6 : 1) * access * (portPlan ? 1.14 : 1);
        const strategy = this.national?.mode === 'active' ? this.strategyRouteScore(f, g, base) : null;
        cands.push({ o, d, sea, key, v, s: strategy?.after ?? base, base, strategy, portPlan });
      }
      cands.sort((a, b) => b.s - a.s);
      for (let i = 0; i < cands.length; i++) {
        const cd = cands[i];
        if ((links.get(c.id) || 0) >= maxR) break;
        const o = cd.o;
        let track;
        if (cd.sea) track = this.seaTrack(c, o.x, o.y);
        else track = this.pathBetween(Math.min(c.i, o.i), Math.max(c.i, o.i), 'land', 15000);
        if (!track) continue;
        used.add(cd.key);
        links.set(c.id, (links.get(c.id) || 0) + 1); links.set(o.id, (links.get(o.id) || 0) + 1);
        const prev = old.get(cd.key);
        const a = c.id < o.id ? c : o, b = c.id < o.id ? o : c;
        const rt = { key: cd.key, a: a.id, b: b.id, sea: cd.sea, track, v: cd.v, since: prev ? prev.since : this.year, rev: track === null ? false : (c.id !== a.id && !cd.sea) };
        if (cd.portPlan || prev?.portPlan) rt.portPlan = cd.portPlan || prev.portPlan;
        routes.push(rt);
        const e = !prev && c.faction !== o.faction ? this.noteRoute(rt, c, o) : undefined;
        if (cd.strategy) {
          const alternative = cands.slice(i + 1).find(other => other.base > cd.base && other.o.faction !== cd.o.faction);
          this.strategyRouteResult(cd.strategy, e, rt, !!alternative, alternative?.o.faction);
          if (e) this.historyRecord?.(e, { rule: 'tradeGen', primary: [{ k: 'f', id: f.id }, { k: 'f', id: o.faction }],
            decision: { mode: 'prioridad', strategy: { ...cd.strategy, alternative: alternative?.o.faction } },
            effects: [{ name: 'ruta trazada', from: c.id, to: o.id, value: rt.v }] });
        }
      }
    }
    this.routes = routes;
    for (const c of this.cities) c.routes = 0;
    for (const rt of routes) { this.cities[rt.a].routes++; this.cities[rt.b].routes++; }
  };

  P.noteRoute = function (rt, c, o) {
    const f = this.factions[c.faction], g = this.factions[o.faction];
    const rl = this.getRel(f.id, g.id);
    if (rl.tradeLogged) return;
    rl.tradeLogged = this.year;
    const goods = [...new Set(c.res.concat(o.res).filter(k => PX.RES[k].lux))].slice(0, 3).map(k => PX.RES[k].n.toLowerCase());
    const what = goods.length ? ', intercambiando ' + (goods.length > 1 ? goods.slice(0, -1).join(', ') + ' y ' + goods[goods.length - 1] : goods[0]) : '';
    return this.log(rt.sea ? 2 : 1, 'diplomacia', [rt.sea ? 'Los mercaderes de ' : 'Las caravanas de ', this.rc(c), ' (', this.rf(f), ') abren una ruta ', rt.sea ? 'marítima' : 'comercial', ' con ', this.rc(o), ' (', this.rf(g), ')', what, '.'],
      'El comercio enriquece a ambos reinos, acerca a sus pueblos y difunde ideas y técnicas.');
  };

  P.tradeStep = function () {
    for (const f of this.factions) if (f.alive) { f.income = 0; f.partners = new Set(); f._imp = new Set(); }
    for (const rt of this.routes) {
      const a = this.cities[rt.a], b = this.cities[rt.b];
      if (!a?.alive || !b?.alive || this.renaissance && rt.sea && !rt.river && (a.port < 0 || b.port < 0)) {
        rt.dead = true;
        continue;
      }
      if (this.renaissance && rt.dead) continue;
      const fa = this.factions[a.faction], fb = this.factions[b.faction];
      if (fa.id !== fb.id) { const rl = this.peekRel(fa.id, fb.id); if (rl && rl.st === 'guerra') { rt.blocked = true; continue; } }
      rt.blocked = false;
      const service = this.greatWorksTradeFactor?.(rt.key, rt.sea || rt.river) ?? 1;
      for (const [f, mine, other] of [[fa, a, b], [fb, b, a]]) {
        const cul = this.cultures[f.culture];
        let m = 1;
        if (has(cul.traditions, 'mercaderes')) m *= 1.3;
        if (f.gov === 'mercante') m *= 1.5;
        if (f.golden > 0) m *= 1.2;
        if (rt.sea) m *= 1.15;
        m *= Math.max(0.5, 1 + (f.invTrade || 0) + this.ethosTrade(f));
        const staffing = this.humanAge ? Math.min(this.laborEffect(mine, 'trade'), this.laborEffect(other, 'trade')) : 1;
        const gross = rt.v * m * 0.5 * staffing;
        f.income += gross * service;
        if (service > 1) this.greatWorksTradeEffect(gross * (service - 1));
        if (other.faction !== f.id) { f.partners.add(other.faction); for (const k of other.res) f._imp.add(k); }
      }
      if (fa.id !== fb.id) { const rl = this.getRel(fa.id, fb.id); rl.trade = (rl.trade || 0) + 1; }
    }
    this.routes = this.routes.filter(rt => !rt.dead);
    for (const f of this.factions) {
      if (!f.alive) continue;
      f.imports = [...f._imp].filter(k => f.res.indexOf(k) < 0);
      delete f._imp;
      // ingresos del territorio: lujos propios y población
      let own = 0; for (const k of f.res) if (PX.RES[k].lux) own += PX.RES[k].lux * 0.4;
      if (has(this.cultures[f.culture].traditions, 'orfebres') && (this.hasRes(f, 'oro') || this.hasRes(f, 'plata'))) own *= 1.5;
      const collection = this.humanAge ? this.laborEffect(this.cities[f.capital], 'administration') : 1;
      f.income += (own + Math.sqrt(f.pop) * 0.01 * f.era) * collection;
      f.gold = Math.max(0, f.gold * 0.97 + f.income - f.wars * f.cities.length * 0.3);
    }
  };

  P.routesBetween = function (a, b) { const rl = this.peekRel(a, b); return rl && rl.trade ? rl.trade : 0; };

  // ───────────────────────── teocracias
  P.foundTheocracy = function (city, priest, rel, why) {
    const r = this.rng;
    const old = this.factions[city.faction];
    const group = [city];
    for (const o of this.citiesNear(city, 8)) if (o.faction === old.id && o.id !== old.capital && o.religion === rel.id && group.length < 3) group.push(o);
    const cul = this.cultures[city.culture];
    const nf = this.newFaction({ culture: cul, religion: rel, baseName: city.name, era: old.era, tp: old.tp * 0.95, parent: old.id, origin: 'teocracia' });
    nf.gov = 'teocracia'; this.renameFaction(nf); nf.govHist.push({ y: this.year, g: 'teocracia' });
    for (const g of group) { g.faction = nf.id; g.owners.push(nf.id); g.stability = 0.8; g.conquered = this.year - 30; g.lastRevolt = this.year; }
    nf.capital = city.id; nf.cities = group.map(g => g.id); nf.pop = group.reduce((s, g) => s + g.pop, 0);
    priest.court = nf.id; priest.faction = nf.id; priest.how = 'profeta';
    nf.termEnd = 1e9; nf.house = -1;
    this.setRuler(nf, priest, true);
    priest.deeds.push(`Fundó la teocracia de ${city.name} (año ${this.year}).`);
    rel.seat = nf.id; rel.lastTheo = this.year;
    this.markCityOwnershipChanged();
    this.log(3, 'religion', [this.rp(priest), ' proclama en ', this.rc(city), ' un Estado sagrado gobernado por los sacerdotes: nace ', this.art(nf), this.rf(nf), ', independiente de ', this.rf(old), '.'],
      why || `Los fieles de ${rel.name} veían en su líder espiritual una autoridad mayor que la de cualquier rey.`);
    if (old.religion !== rel.id && old.mil > nf.mil * 1.5 && r.chance(0.6)) this.startWar([old], [nf], 'independencia', { cause: { k: 'independencia', why: `${old.name} no toleraba que los sacerdotes de ${rel.name} gobernaran sus tierras.` } });
    return nf;
  };

  P.updateTheocracies = function () {
    const r = this.rng, y = this.year;
    // teocracias que nacen en ciudades santas
    if (y % 10 === 3) {
      for (const rel of this.religions) {
        if (!rel.alive || rel.folk || rel.holy < 0 || rel.cities < 5) continue;
        if (rel.seat != null && this.factions[rel.seat] && this.factions[rel.seat].alive && this.factions[rel.seat].gov === 'teocracia') continue;
        if (y - (rel.lastTheo || -999) < 300) continue;
        const c = this.cities[rel.holy];
        if (!c.alive || c.religion !== rel.id) continue;
        const f = this.factions[c.faction];
        if (f.capital === c.id || f.era < 2 || f.gov === 'teocracia') continue;
        let p = 0.003 + (has(rel.tenets, 'sacerdocio') ? 0.01 : 0) + (c.stability < 0.5 ? 0.006 : 0) + (f.religion !== rel.id ? 0.01 : 0);
        if (!r.chance(p)) continue;
        rel.lastTheo = y;
        const cul = this.cultures[c.culture];
        const priest = this.newChar({ f, female: r.chance(0.15), born: y - r.int(40, 65), culture: cul, role: 'Sacerdote', traits: ['piadoso', r.pick(['carismatico', 'zelote', 'sabio'])], boost: 'lea', city: c });
        this.foundTheocracy(c, priest, rel, `${c.name} era la ciudad santa donde nació ${rel.name}; ${f.religion !== rel.id ? 'sus señores profesaban otra fe y' : 'sus sacerdotes,'} cada vez más poderosos, reclamaron gobernarla en nombre de los dioses.`);
      }
    }
    for (const T of this.factions) {
      if (!T.alive || T.gov !== 'teocracia') continue;
      const rel = this.religions[T.religion];
      rel.seat = T.id;
      const pope = this.chars[T.ruler];
      if (!pope) continue;
      const faithful = this.factions.filter(f => f.alive && f.id !== T.id && f.religion === T.religion);
      // levantar excomuniones al morir el excomulgado
      for (const f of faithful) if (f.excom > y && f.excomRuler !== f.ruler) { f.excom = 0; this.log(1, 'religion', [this.rf(f), ' se reconcilia con ', this.rf(T), ' tras la muerte de su soberano excomulgado.']); }
      if (!faithful.length) continue;
      // bendición
      if (r.chance(0.012)) {
        const cands = faithful.filter(f => f.excom <= y && this.chars[f.ruler]);
        const f = r.weighted(cands, f => { const ru = this.chars[f.ruler]; return 1 + (has(ru.traits, 'piadoso') ? 4 : 0) + Math.max(0, this.getRel(f.id, T.id).op) / 20; });
        if (f) {
          const ru = this.chars[f.ruler];
          f.blessed = y + 25; f.prestige += 5;
          ru.deeds.push(`Recibió la bendición de ${this.charName(pope)} (año ${y}).`);
          this.getRel(f.id, T.id).op += 15;
          this.log(2, 'religion', [`${this.titleOf(pope)} `, this.rp(pope), ' bendice y unge a ', this.rp(ru), ` como ${this.titleOf(ru)} legítim${ru.female ? 'a' : 'o'} de `, this.art(f), this.rf(f), '.'],
            has(ru.traits, 'piadoso') ? `La devoción de ${ru.name} era conocida en todo el mundo ${rel.name}.` : `${f.name} era el más firme aliado de la ${T.name}.`);
        }
      }
      // excomunión
      if (r.chance(0.008)) {
        const cands = faithful.filter(f => {
          if (f.excom > y) return false;
          const ru = this.chars[f.ruler]; if (!ru) return false;
          const rl = this.getRel(f.id, T.id);
          const warFaith = this.wars.some(w => w.active && (has(w.att, f.id) && w.def.some(id => this.factions[id].religion === T.religion) || has(w.att, f.id) && has(w.def, T.id)));
          return has(ru.traits, 'cruel') || has(ru.traits, 'cinico') || rl.op < -20 || warFaith;
        });
        const f = cands.length ? r.pick(cands) : null;
        if (f) {
          const ru = this.chars[f.ruler];
          const rl = this.getRel(f.id, T.id);
          const warFaith = this.wars.some(w => w.active && has(w.att, f.id) && w.def.some(id => this.factions[id].religion === T.religion || id === T.id));
          const why = warFaith ? `${ru.name} había hecho la guerra contra otros fieles de ${rel.name}.` : has(ru.traits, 'cruel') ? `Las crueldades de ${ru.name} escandalizaban al clero.` : has(ru.traits, 'cinico') ? `${ru.name} se burlaba abiertamente de los sacerdotes.` : `${f.name} había desafiado la autoridad de la ${T.name}.`;
          f.excom = y + 40; f.excomRuler = f.ruler;
          rl.op -= 40; rl.grief += 15;
          ru.deeds.push(`Fue excomulgad${ru.female ? 'a' : 'o'} por ${this.charName(pope)} (año ${y}).`);
          for (const g of faithful) if (g !== f) { const r2 = this.getRel(g.id, f.id); r2.grief += 12; }
          this.log(3, 'religion', [`${this.titleOf(pope)} `, this.rp(pope), ' excomulga a ', this.rp(ru), ' de ', this.art(f), this.rf(f), '. Sus súbditos quedan libres de obedecerle.'], why);
        }
      }
      // cruzada
      // secularización: un caudillo militar se hace con el poder en una teocracia grande
      if (T.cities.length >= 5 && r.chance(0.004)) {
        const cul = this.cultures[T.culture];
        const house = this.newHouse(T, cul, null);
        const gen = this.newChar({ f: T, house, female: r.chance(0.1), born: y - r.int(30, 50), culture: cul, court: T.id, role: 'General', traits: ['ambicioso', r.pick(['cinico', 'estratega', 'valiente'])], boost: 'mar' });
        house.founder = gen.id;
        gen.how = 'usurpacion'; gen.pred = pope.id;
        gen.deeds.push(`Derrocó al clero de ${T.name} y se coronó (año ${y}).`);
        pope.deeds.push(`Fue depuesto por ${gen.name} (año ${y}).`);
        const g = T.cities.length >= 12 && T.era >= 3 ? 'imperio' : T.cities.length >= 5 ? 'reino' : 'principado';
        const oldName = T.name;
        T.gov = g; this.renameFaction(T); T.govHist.push({ y, g });
        this.setRuler(T, gen, true);
        this.addFamily(T, gen);
        this.log(3, 'politica', ['El general ', this.rp(gen), ' depone a ', this.rp(pope), ' y se proclama soberano: ', { k: 'f', id: T.id, n: oldName }, ' se convierte en ', this.art(T), this.rf(T), '.'],
          `Un Estado de ${T.cities.length} ciudades necesitaba ejércitos y recaudadores más que plegarias; el ejército dejó de obedecer a los sacerdotes.`);
        continue;
      }
      if (T.era >= 2 && r.chance(0.0015) && !this.wars.some(w => w.active && w.cause === 'cruzada')) {
        let target = null, holy = null;
        const hc = this.cities[rel.holy];
        if (hc && hc.alive && this.factions[hc.faction].religion !== T.religion) { target = this.factions[hc.faction]; holy = hc; }
        if (!target) {
          const infidels = new Map();
          for (const f of faithful.concat([T])) for (const nid of f.neighbors) { const g = this.factions[nid]; if (g.alive && g.religion !== T.religion && !this.religions[g.religion].folk) infidels.set(nid, (infidels.get(nid) || 0) + 1); }
          if (infidels.size) target = this.factions[r.weighted([...infidels.keys()], k => infidels.get(k) * Math.sqrt(this.factions[k].cities.length))];
        }
        if (target) {
          const joiners = faithful.filter(f => f.excom <= y && f.overlord < 0 && this.getRel(f.id, T.id).op > 10 && f.id !== target.id && r.chance(0.65))
            .filter(f => { const rl = this.peekRel(f.id, target.id); return !rl || rl.st !== 'alianza'; });
          if (joiners.length >= (holy ? 1 : 2)) {
            joiners.sort((a, b) => b.mil - a.mil);
            const att = joiners.concat([T]);
            const why = holy ? `${this.charName(pope)} llamó a todos los fieles de ${rel.name} a liberar la ciudad santa de ${holy.name}, en manos de infieles.` : `${this.charName(pope)} predicó la guerra santa contra ${target.name}, enemigo de la fe.`;
            const war = this.startWar(att, [target], 'santa', { target: holy || this.cities[target.capital], cause: { k: 'cruzada', why } });
            if (war) {
              war.cause = 'cruzada';
              pope.deeds.push(`Convocó la ${war.name} (año ${y}).`);
            }
          }
        }
      }
    }
    // repúblicas mercantes: los comerciantes toman el poder en reinos pequeños y ricos
    if (y % 5 === 1) for (const f of this.factions) {
      if (!f.alive || !this.cities[f.capital] || GOV[f.gov].elective || f.gov === 'imperio' || f.gov === 'horda' || f.era < 3 || f.era > 6 || f.cities.length > 6) continue;
      let coast = 0; for (const id of f.cities) if (this.cities[id].coastal) coast++;
      if (coast < f.cities.length * 0.6 || f.income < 10 + f.cities.length * 2.5) continue;
      if (this.factions.filter(o => o.alive && o.gov === 'mercante').length >= 3) continue;
      if (!r.chance(0.006 + (has(this.cultures[f.culture].traditions, 'mercaderes') ? 0.012 : 0))) continue;
      const ru = this.chars[f.ruler];
      this.changeGov(f, 'mercante', 'event', `Las rutas comerciales habían enriquecido tanto a los mercaderes de ${this.cities[f.capital].name} que ${ru ? 'ya no necesitaban a ' + ru.name : 'ya no necesitaban un rey'}: el Gran Consejo tomó el poder.`);
      if (ru && ru.died == null) { ru.deeds.push(`Fue apartad${ru.female ? 'a' : 'o'} del poder por el Gran Consejo de mercaderes (año ${y}).`); }
      f.house = -1;
      this.electLeader(f);
    }
    // confederaciones de pueblos hermanos
    if (y % 10 === 7) for (const f of this.factions) {
      if (!f.alive || GOV[f.gov].rank > 1 || GOV[f.gov].elective || f.overlord >= 0 || f.era < 1) continue;
      const bros = f.neighbors.map(id => this.factions[id]).filter(g => g.alive && g.culture === f.culture && GOV[g.gov].rank <= 1 && !GOV[g.gov].elective && g.overlord < 0 && g.cities.length <= f.cities.length && this.getRel(f.id, g.id).st === 'alianza' && this.getRel(f.id, g.id).op > 50);
      if (!bros.length || !r.chance(0.05)) continue;
      const cul = this.cultures[f.culture];
      const members = [f, ...bros.slice(0, 4)];
      for (const g of members.slice(1)) {
        g.merged = f.id;
        for (const id of g.cities.slice()) this.transferCity(this.cities[id], f, true);
      }
      f.baseName = cul.name;
      if (this.factions.some(o => o.alive && o !== f && o.baseName === f.baseName)) f.baseName = this.cities[f.capital].name;
      this.changeGov(f, 'confederacion', 'event', `Los pueblos ${cul.name}, unidos por la sangre, la lengua y largas alianzas, decidieron hacer frente juntos a sus enemigos.`);
      this.log(2, 'diplomacia', ['Se unen en la confederación: ', ...members.flatMap((g, i) => [i ? (i === members.length - 1 ? ' y ' : ', ') : '', { k: 'f', id: g.id, n: g.id === f.id ? f.name : g.name }]), '.']);
      f.house = -1;
      this.electLeader(f);
    }
  };
})();
