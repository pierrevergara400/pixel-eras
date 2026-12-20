// Fase 13 · G — economía que se siente: bienes, cosechas, comercio, hambrunas, auges, bancarrotas y paisaje.
(function () {
  const P = PX.Sim.prototype, U = PX.UI.prototype;
  const { clamp, hash2 } = PX;
  const B = PX.B;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const ico = (k, c) => (PX.ico ? PX.ico(k, c) : '');

  const GOODS = PX.GOODS = [
    { k: 'grano', n: 'Grano', c: '#e8cf5a', w: 0.35 },
    { k: 'madera', n: 'Madera', c: '#a8743a', w: 0.15 },
    { k: 'metal', n: 'Metal', c: '#aab0ba', w: 0.15 },
    { k: 'lujo', n: 'Lujo', c: '#d070e0', w: 0.1 },
    { k: 'manuf', n: 'Manufacturas', c: '#e08a50', w: 0.25 },
  ];
  const NG = GOODS.length;
  const buffers = new WeakMap();
  const ring = (radius, exact) => {
    const points = [];
    for (let r = 1; r <= radius; r++) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) {
      if (!exact || Math.max(Math.abs(x), Math.abs(y)) === r) points.push([x, y]);
    }
    return points;
  };
  const forestRing = ring(6, true), quarryRing = ring(5, false);
  const FOREST = new Set([B.FOREST, B.JUNGLE, B.TAIGA]), ROCK = new Set([B.HILLS, B.MOUNTAIN]);

  // ───────── cosechas: un campo de clima que cambia cada lustro; las sequías vienen por regiones
  const CELL = 22;
  P.addAshfall = function (x, y, radius, severity) {
    const events = this.ashfall || (this.ashfall = []);
    events.push({ x, y, radius, severity, start: this.year, until: this.year + 2 });
  };

  P.harvestAt = function (x, y) {
    const per = Math.floor(this.year / 5), gx = x / CELL, gy = y / CELL, x0 = Math.floor(gx), y0 = Math.floor(gy), fx = gx - x0, fy = gy - y0;
    const v = (i, j) => hash2(i + per * 131, j + per * 71, 913 + (this.w.seed | 0));
    const a = v(x0, y0) * (1 - fx) + v(x0 + 1, y0) * fx, b = v(x0, y0 + 1) * (1 - fx) + v(x0 + 1, y0 + 1) * fx;
    const n = a * (1 - fy) + b * fy;
    let h = n < 0.2 ? 0.55 + n * 1.2 : n > 0.8 ? 1.08 + (n - 0.8) * 0.5 : 1;
    if (this.climate && this.climate.y1 == null) h -= 0.04;
    let ash = 0;
    for (const event of this.ashfall || []) {
      if (event.radius != null && Math.hypot(x - event.x, y - event.y) >= event.radius) continue;
      const exposedYears = Math.max(0, Math.min(this.year + 1, event.until) - Math.max(this.year - 4, event.start));
      ash += event.severity * exposedYears / 5;
    }
    h *= 1 - Math.min(0.35, ash);
    return h;
  };

  // ───────── el paso económico, cada cinco años
  P.econStep = function () {
    const profile = this.phaseProfile, started = profile ? performance.now() : 0;
    if (this.ashfall) this.ashfall = this.ashfall.filter(event => event.until > this.year - 4);
    const s = this, W = s.w.W, own = s.cityOf, use = s.land ? s.land.use : null, Uu = PX.USE;
    const n = s.cities.length;
    let work = buffers.get(s);
    if (!work || work.forest.length < n) {
      const size = Math.max(32, n, (work?.forest.length || 0) * 2);
      work = { forest: new Float32Array(size), rock: new Float32Array(size), mines: new Float32Array(size),
        lux: new Float32Array(size), coal: new Float32Array(size), measuredMetal: new Float64Array(size) };
      buffers.set(s, work);
    }
    const { forest, rock, mines, lux, coal, measuredMetal } = work;
    forest.fill(0, 0, n); rock.fill(0, 0, n); mines.fill(0, 0, n); lux.fill(0, 0, n);
    if (s.finalFoundations) coal.fill(0, 0, n);
    const environment = s.environment && s.environment.mode !== 'off';
    if (environment) measuredMetal.fill(0, 0, n);
    if (s.humanAge) for (const c of s.cities) {
      if (c.alive) s.allocateLabor(c, s.factions[c.faction]);
    }
    if (s.agePower) s.powerPrepare();
    let segment = started;
    const sample = profile ? name => {
      const now = performance.now(), list = profile.get(name) || [];
      list.push(now - segment); profile.set(name, list); segment = now;
    } : null;
    for (let t = 0; t < own.length; t++) {
      const o = own[t]; if (o < 0) continue;
      const b = s.w.biome[t], u = use ? use[t] : 0;
      if (FOREST.has(b) && u !== Uu.CLEARED && u !== Uu.URBAN && u !== Uu.FIELD) forest[o]++;
      if (ROCK.has(b)) rock[o]++;
      const ri = s.w.res[t], R = ri >= 0 ? PX.RES[ri] : null;
      const deposit = R?.k === 'hierro' || R?.k === 'cobre';
      const city = deposit && environment ? s.cities[o] : null;
      const output = city?.alive ? s.environmentMine(t, city, 16 * (1 + s.factions[city.faction].era * 0.25) *
        (s.humanAge ? s.laborEffect(city, 'mining') : 1)) : null;
      if (output != null) measuredMetal[o] += output;
      else { if (u === Uu.MINE) mines[o]++; if (deposit) mines[o]++; }
      if (R?.lux) lux[o] += R.lux;
      if (s.finalFoundations && R?.k === 'carbon' && u === Uu.MINE) coal[o]++;
      if (s.agePower && (R?.k === 'carbon' || R?.k === 'petroleo')) s.powerDepositTile(t, o, R.k);
      if (R?.k === 'madera') forest[o] += 4;
    }
    sample?.('economía / recursos');
    if (s.agePower) {
      // Extracción y transporte de combustible antes de producir: la energía usa inventarios reales.
      const present = new Map();
      for (const c of s.cities) if (c.alive && s.factions[c.faction]?.alive && c.eco) {
        if (!present.has(c.faction)) present.set(c.faction, []);
        present.get(c.faction).push(c);
      }
      s.powerMarketStart(present);
      sample?.('economía / combustible');
    }
    // producción y necesidad por ciudad
    const byF = new Map();
    for (const c of s.cities) {
      if (!c.alive) continue;
      const f = s.factions[c.faction]; if (!f || !f.alive) continue;
      const era = f.era, pop = c.pop;
      const H = era >= 1 ? s.harvestAt(c.x, c.y) : 1;
      const e = c.eco || (c.eco = { p: new Array(NG).fill(0), n: new Array(NG).fill(0), sat: new Array(NG).fill(1), prosp: 0.6, h: 1, pop0: pop, y0: s.year });
      e.h = H;
      const p = e.p, nd = e.n;
      p[0] = c.cap * H; nd[0] = pop;
      if (s.humanAge) p[0] *= s.laborEffect(c, 'agriculture');
      if (environment && era >= 1) p[0] = s.environmentCrop(c, f, p[0]);
      const pp = Math.pow(Math.max(1, pop), 0.8);
      p[1] = forest[c.id] * 5 * (1 + era * 0.15) + (era >= 2 ? 0 : 6); nd[1] = era >= 1 ? pp * 0.03 * (era >= 6 ? 0.9 - (era - 6) * 0.2 : 1) : 0; // con el hierro, el ladrillo y el hormigón, la madera pesa menos
      p[2] = (rock[c.id] * 0.9 + mines[c.id] * 8) * (1 + era * 0.25); nd[2] = era >= 2 ? pp * 0.012 * (1 + era * 0.15) : 0;
      if (s.humanAge) p[2] *= s.laborEffect(c, 'mining');
      if (environment) {
        const fallback = era >= 2 ? 0 : 6;
        if (s.environmentActive('forest')) p[1] = fallback + (p[1] - fallback) * s.environmentWood(c);
        p[2] += measuredMetal[c.id];
      }
      p[3] = lux[c.id] * 5 * (1 + era * 0.1); nd[3] = era >= 1 ? pp * 0.006 : 0;
      p[4] = 0; nd[4] = era >= 5 ? pp * 0.02 * (era - 4) : 0;
      if (s.agePower) s.powerCity(c, f);
      else if (s.finalFoundations) s.industryEnergy(c, f, coal[c.id]);
      if (s.renaissanceII && !s.humanAge) {
        const workforce = Math.floor(pop * 0.48);
        const constructionReserve = Math.min(workforce, 10, Math.floor(Math.sqrt(pop) / 5));
        let remaining = workforce - constructionReserve;
        const labor = { year: s.year, workforce, constructionReserve, construction: 0 };
        const weights = [['agriculture', 0.45], ['mining', p[2] > 0 ? 0.10 : 0], ['industry', era >= 5 ? 0.16 : 0.02],
          ['trade', 0.08], ['administration', 0.06], ['scholarship', c.school ? 0.04 : 0]];
        for (const [name, weight] of weights) {
          const workers = Math.floor((workforce - constructionReserve) * weight);
          labor[name] = workers; remaining -= workers;
        }
        labor.services = remaining;
        c.labor = labor;
      }
      let L = byF.get(f.id); if (!L) byF.set(f.id, L = []); L.push(c);
    }
    sample?.('economía / producción');
    if (s.agePower) { s.powerGrid(byF); sample?.('economía / red eléctrica'); }
    if (s.greatWorks?.mode && s.greatWorks.mode !== 'off') s.greatWorksMarket(byF);
    sample?.('economía / obras');
    // mercado interior: el excedente viaja por los caminos con pérdidas; luego, el comercio exterior con los socios
    const pool = new Map(); // f.id -> {sur:[], def:[]}
    for (const [fid, cs] of byF) {
      const f = s.factions[fid], eff = Math.min(0.95, 0.35 + 0.08 * f.era);
      const sur = new Array(NG).fill(0), def = new Array(NG).fill(0);
      for (const c of cs) for (let g = 0; g < 4; g++) { const d = c.eco.p[g] - c.eco.n[g]; if (d > 0) sur[g] += d * eff; else def[g] -= d; }
      const trade = s.humanAge ? cs.reduce((total, city) => total + s.laborEffect(city, 'trade'), 0) / cs.length : 1;
      pool.set(fid, { sur, def, eff, cs, trade, imp: new Array(NG).fill(0), exp: new Array(NG).fill(0), from: [], to: [] });
    }
    // comercio exterior: de los socios con excedente a quien le falta
    for (const [fid, A] of pool) {
      const f = s.factions[fid];
      for (let g = 0; g < 4; g++) {
        let need = A.def[g] - A.sur[g]; if (need <= 0) continue;
        for (const pid of f.partners || []) {
          const Bp = pool.get(pid); if (!Bp) continue;
          const avail = Bp.sur[g] - Bp.def[g] - Bp.exp[g]; if (avail <= 0) continue;
          const q = Math.min(need, avail * 0.6) * 0.8 *
            (s.humanAge ? Math.min(A.trade, Bp.trade) : 1);
          if (q <= 0) continue;
          A.imp[g] += q; Bp.exp[g] += q / 0.8; need -= q;
          A.from.push([g, pid, q]); Bp.to.push([g, fid, q]);
          if (need <= 0) break;
        }
      }
    }
    sample?.('economía / intercambio');
    // satisfacción por ciudad, manufacturas, prosperidad y sus efectos
    const famines = [];
    for (const [fid, A] of pool) {
      const f = s.factions[fid];
      const fill = new Array(NG).fill(0);
      for (let g = 0; g < 4; g++) fill[g] = A.def[g] > 0 ? Math.min(1, (A.sur[g] + A.imp[g]) / A.def[g]) : 1;
      let tP = 0, tN = 0, coalFactor;
      const pooled = s.agePower ? [0, A.sur[1] + A.imp[1] - A.def[1], A.sur[2] + A.imp[2] - A.def[2]] : null;
      const inputs = s.agePower ? { total: A.cs.reduce((t, city) => t + city.eco.n[4], 0), drawn: [0, 0, 0] } : null;
      for (const c of A.cs) {
        const e = c.eco;
        for (let g = 0; g < 4; g++) {
          if (e.n[g] <= 0) { e.sat[g] = 1; continue; }
          const own = Math.min(e.p[g], e.n[g]), gap = e.n[g] - own;
          e.sat[g] = clamp((own + gap * fill[g]) / e.n[g], 0, 1);
        }
        // la industria transforma metal y madera en manufacturas
        if (e.n[4] > 0) { const inp = s.agePower ? s.powerManufacture(c, pooled, inputs) : Math.min(e.sat[1], e.sat[2]); e.p[4] = e.n[4] * (0.5 + 0.9 * inp) * (s.agePower ? 0.70 + 0.55 * s.energyServiceRatio(c) : s.finalFoundations ? 0.70 + 0.55 * e.energy.used / e.energy.demand : (coalFactor ??= (s.hasRes(f, 'carbon') ? 1.25 : 1))) * (c.level >= 3 ? 1.15 : 0.8) * (s.humanAge ? s.laborEffect(c, 'industry') : 1); tP += e.p[4]; tN += e.n[4]; }
      }
      const mfill = tN > 0 ? Math.min(1, tP / tN) : 1;
      // las manufacturas que sobran se venden: ingresos
      if (tP > tN) f.income += Math.min(40, (tP - tN) * 0.02);
      for (const c of A.cs) {
        const e = c.eco;
        e.sat[4] = e.n[4] > 0 ? clamp(Math.min(1, e.p[4] / e.n[4]) * 0.5 + mfill * 0.5, 0, 1) : 1;
        let pr = 0, ws = 0;
        for (let g = 0; g < NG; g++) { if (e.n[g] <= 0) continue; pr += GOODS[g].w * e.sat[g]; ws += GOODS[g].w; }
        pr = ws ? pr / ws : 0.7;
        const routes = c.routesN || 0;
        pr = clamp(pr * (s.humanAge ? 0.75 + 0.10 * s.laborEffect(c, 'services') : 0.85) *
          (s.agePower && e.energy?.electricDemand > 0 ? 0.9 + 0.1 * e.energy.electricUsed / e.energy.electricDemand : 1) +
          Math.min(0.15, routes * 0.03), 0, 1);
        e.prosp = e.prosp * 0.6 + pr * 0.4;
        // hambre
        if (f.era >= 1 && e.sat[0] < 0.82 && c.pop > 60) {
          const loss = Math.min(0.22, (0.82 - e.sat[0]) * 0.55);
          const dead = c.pop * loss;
          if (s.finalFoundations) s.populationChange('hambruna', -dead);
          if (s.agePower) s.ageLoss(c, dead, 'hambruna');
          c.pop -= dead; if (c.unrest != null) c.unrest = Math.min(1, c.unrest + loss);
          c.stability = Math.max(0.05, (c.stability || 0.5) - loss * 0.6);
          famines.push({ c, f, dead, h: e.h });
        }
      }
    }
    // registrar flujos para la interfaz
    s.econFlows = {};
    for (const [fid, A] of pool) s.econFlows[fid] = { from: A.from.map(x => [x[0], x[1], Math.round(x[2])]), to: A.to.map(x => [x[0], x[1], Math.round(x[2])]), def: A.def.map((d, g) => Math.max(0, Math.round(d - A.sur[g] - A.imp[g]))) };
    sample?.('economía / satisfacción');
    if (s.agePower) { s.powerAfterMarket(byF); sample?.('economía / energía, salud y crisis'); }
    this.famineReport(famines);
    if (environment) this.environmentAfterMarket();
    this.boomStep(byF);
    sample?.('economía / demografía');
    this.landscapeStep();
    if (this.renaissanceII) this.secondaryForestStep?.();
    this.bankruptStep();
    sample?.('economía / paisaje y deuda');
    if (profile) {
      if (!profile.has('economía (en saga)')) profile.set('economía (en saga)', []);
      profile.get('economía (en saga)').push(performance.now() - started);
    }
  };

  // las hambrunas se cuentan por Estado, con su causa
  P.famineReport = function (list) {
    if (!list.length) return;
    const by = new Map();
    for (const x of list) { let a = by.get(x.f.id); if (!a) by.set(x.f.id, a = []); a.push(x); }
    const E = this.econ || (this.econ = { famines: [], booms: [], broke: [] });
    for (const [fid, a] of by) {
      const f = this.factions[fid], dead = a.reduce((m, x) => m + x.dead, 0);
      if (dead < 150) continue;
      a.sort((p, q) => q.dead - p.dead);
      const w = a[0].c, drought = a[0].h < 0.85, war = f.wars > 0;
      const last = E.famines.filter(x => x.f === fid).slice(-1)[0];
      if (last && this.year - last.y < 15) { last.dead += dead; continue; }
      E.famines.push({ y: this.year, f: fid, c: w.id, dead: Math.round(dead), n: a.length });
      if (E.famines.length > 200) E.famines.shift();
      const why = drought ? `La sequía arruinó las cosechas en torno a ${w.name}${war ? ', y la guerra cortó los caminos por donde llegaba el grano' : ''}. ${f.partners && f.partners.size ? 'Ni siquiera los socios comerciales pudieron vender suficiente trigo.' : 'Sin socios comerciales, nadie trajo grano de fuera.'}` : `Hay más bocas que tierra: ${w.name} creció más de lo que sus campos pueden alimentar${war ? ', y la guerra impidió importar' : ''}.`;
      const big = dead > 3000 || a.length >= 5;
      this.log(big ? 3 : 2, 'desastre', [big ? 'Gran hambruna en ' : 'Hambruna en ', this.art(f), this.rf(f), ': ', a.length > 1 ? `${a.length} ciudades pasan hambre, sobre todo ` : '', this.rc(w), `. Mueren unas ${PX.fmtNum(Math.round(dead))} personas.`], why);
    }
  };

  // auges: ciudades prósperas que crecen deprisa
  P.boomStep = function (byF) {
    const E = this.econ || (this.econ = { famines: [], booms: [], broke: [] });
    for (const [fid, cs] of byF) for (const c of cs) {
      const e = c.eco; if (!e) continue;
      if (this.year - e.y0 >= 25) { e.g25 = e.pop0 > 0 ? c.pop / e.pop0 : 1; e.pop0 = c.pop; e.y0 = this.year; }
      if (c.level < 3 || e.prosp < 0.86 || (e.g25 || 1) < 1.25 || (c.lastBoom && this.year - c.lastBoom < 250)) continue;
      if (this.year - (E.lastBoomY || -99) < 12 || !this.rng.chance(0.3)) continue; // un auge cada tanto, no una plaga de auges
      E.lastBoomY = this.year;
      c.lastBoom = this.year;
      const f = this.factions[fid];
      let best = -1, bv = 0;
      for (let g = 1; g < NG; g++) { const v = e.p[g] - e.n[g]; if (v > bv) { bv = v; best = g; } }
      const what = best === 4 ? 'sus fábricas' : best === 3 ? 'el comercio de lujo' : best === 2 ? 'sus minas' : best === 1 ? 'la madera de sus bosques' : (c.routesN || 0) >= 3 ? 'sus rutas comerciales' : 'sus cosechas';
      E.booms.push({ y: this.year, c: c.id, f: fid, what });
      if (E.booms.length > 200) E.booms.shift();
      this.log(2, 'cultura', ['Auge en ', this.rc(c), ` (${f.name}): ${what} atraen gente de todas partes; en 25 años ha crecido un ${Math.round(((e.g25 || 1) - 1) * 100)}%.`]);
    }
  };

  // el paisaje cambia: talas donde falta madera, canteras y minas donde falta metal
  P.landscapeStep = function () {
    if (!this.land) return;
    const L = this.land, Uu = PX.USE, W = this.w.W, H = this.w.H;
    for (const c of this.cities) {
      if (!c.alive || !c.eco) continue;
      const f = this.factions[c.faction]; if (!f || f.era < 2) continue;
      const e = c.eco;
      if (e.sat[1] < 0.75 && c.level >= 2) {
        let cut = c.level >= 4 ? 3 : 2;
        for (const [dx, dy] of forestRing) {
          if (cut <= 0) break;
          const x = c.x + dx, y = c.y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const t = y * W + x; if (this.cityOf[t] !== c.id || L.use[t] !== Uu.WILD || !FOREST.has(this.w.biome[t])) continue;
          this.setUse(t, Uu.CLEARED, c.id); cut--; c.cut = (c.cut || 0) + 1;
        }
        if (c.cut >= 12 && !c.cutLogged) { c.cutLogged = this.year; this.log(1, 'cultura', ['Los bosques en torno a ', this.rc(c), ' han desaparecido: la ciudad tiene que traer la madera de lejos.']); }
      }
      if (e.sat[2] < 0.7 && f.era >= 3 && (!c.lastQuarry || this.year - c.lastQuarry >= 40)) {
        for (const [dx, dy] of quarryRing) {
          const x = c.x + dx, y = c.y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const t = y * W + x; if (this.cityOf[t] !== c.id || L.use[t] !== Uu.WILD || !ROCK.has(this.w.biome[t])) continue;
          this.setUse(t, Uu.MINE, c.id); c.lastQuarry = this.year; break;
        }
      }
    }
  };

  // bancarrotas: la guerra cuesta más de lo que entra
  P.bankruptStep = function () {
    const E = this.econ || (this.econ = { famines: [], booms: [], broke: [] });
    const load = new Map();
    for (const w of this.wars) {
      if (!w.active) continue;
      const k = 1 + Math.min(3, (this.year - w.start) / 10); // las guerras largas cuestan cada vez más
      for (const id of w.att.concat(w.def)) load.set(id, (load.get(id) || 0) + k);
    }
    for (const f of this.factions) {
      if (!f.alive || f.era < 3 || f.cities.length < 4) continue;
      const ld = load.get(f.id) || 0, cost = ld * (f.income * 0.4 + f.cities.length * 0.8); // la guerra se come la economía, y más cuanto más dura
      if (cost > f.income) f.gold = Math.max(0, f.gold - (cost - f.income) * 5);
      if (cost > f.income * 1.1 && f.gold <= f.income * 3) f.brokeN = (f.brokeN || 0) + 1; else f.brokeN = 0;
      if (f.brokeN < 2 || (f.lastBroke && this.year - f.lastBroke < 100)) continue;
      f.brokeN = 0; f.lastBroke = this.year; f.brokeUntil = this.year + 15;
      for (const id of f.cities) { const c = this.cities[id]; c.stability = Math.max(0.05, c.stability - 0.12); }
      f.decay = Math.min(1, (f.decay || 0) + 0.06);
      E.broke.push({ y: this.year, f: f.id });
      if (E.broke.length > 100) E.broke.shift();
      this.log(f.cities.length >= 15 ? 3 : 2, 'politica', [this.art(f, true), this.rf(f), ' se declara en bancarrota: no puede pagar a sus soldados ni a sus acreedores.'], `Llevaba años gastando en guerra mucho más de lo que recaudaba (${Math.round(f.income)} de ingresos al año frente a ${Math.round(cost)} de gasto). Los banqueros dejaron de prestarle y las tropas, sin paga, empezaron a desertar.`);
    }
  };

  // ───────── enganches con la simulación
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    if (this.year % 5 === 1) {
      // rutas por ciudad, para la prosperidad del comercio
      for (const c of this.cities) c.routesN = 0;
      for (const rt of this.routes) if (!rt.blocked) { const a = this.cities[rt.a], b = this.cities[rt.b]; if (a) a.routesN = (a.routesN || 0) + 1; if (b) b.routesN = (b.routesN || 0) + 1; }
      this.econStep();
    }
  };
  // la prosperidad cambia cuánta gente puede vivir en la ciudad: auges y declives
  const _uc = P.updateCities;
  P.updateCities = function () {
    const saved = [];
    for (const c of this.cities) if (c.alive && c.eco) { const m = 0.86 + 0.28 * c.eco.prosp; saved.push([c, c.food]); c.food *= m; }
    try { return _uc.call(this); } finally { for (const [c, v] of saved) c.food = v; }
  };
  // ejército sin paga
  const _uf = P.updateFactions;
  P.updateFactions = function () {
    _uf.call(this);
    for (const f of this.factions) if (f.alive && f.brokeUntil > this.year) f.mil *= 0.75;
  };
  const _crh = P.writeCentury;
  P.writeCentury = function (S) {
    _crh.call(this, S);
    const A = this.centuries; if (!A || !A.length || !this.econ) return;
    const a = A[A.length - 1], E = this.econ, y0 = a.y0, y1 = a.y1;
    const fam = E.famines.filter(x => x.y >= y0 && x.y <= y1), br = E.broke.filter(x => x.y >= y0 && x.y <= y1), bo = E.booms.filter(x => x.y >= y0 && x.y <= y1);
    const add = [];
    const famB = fam.filter(x => x.dead >= 800);
    if (famB.length) { const w = famB.slice().sort((p, q) => q.dead - p.dead)[0], f = this.factions[w.f]; add.push(famB.length > 1 ? `Hubo ${famB.length} grandes hambrunas; la peor, en ` : 'Hubo una gran hambruna en ', this.art(f), this.rf(f), ` (${PX.fmtNum(w.dead)} muertos). `); }
    if (br.length) { const f = this.factions[br[0].f]; add.push(br.length > 1 ? `${br.length} Estados quebraron, empezando por ` : 'Quebró ', this.art(f), this.rf(f), '. '); }
    if (bo.length) { const b = bo[bo.length - 1], c = this.cities[b.c]; add.push('Vivió un auge ', this.rc(c), `, gracias a ${b.what}. `); }
    if (add.length) a.parts = a.parts.concat(add.flat());
  };

  // ───────── interfaz
  const satWord = v => v >= 0.98 ? ['de sobra', '#8fd08a'] : v >= 0.85 ? ['justo', '#e0c060'] : v >= 0.6 ? ['escaso', '#e8964a'] : ['falta', '#e0483a'];
  U.econCity = function (c) {
    const s = this.sim, e = c.eco; if (!e) return '';
    const f = s.factions[c.faction];
    const pr = Math.round(e.prosp * 100);
    let h = `<h3>${ico('coin')} ECONOMÍA</h3><div class="small">Prosperidad <b style="color:${pr >= 80 ? '#8fd08a' : pr >= 60 ? '#e0c060' : '#e0483a'}">${pr}%</b>${e.h < 0.85 ? ' · <b style="color:#e8964a">sequía</b>' : e.h > 1.05 ? ' · buena cosecha' : ''}${c.routesN ? ` · ${c.routesN} ruta${c.routesN > 1 ? 's' : ''}` : ''}</div><div class="phbar"><i style="width:${pr}%;background:${pr >= 80 ? '#8fd08a' : pr >= 60 ? '#e0c060' : '#e0483a'}"></i></div>`;
    h += '<div class="eco-goods">';
    for (let g = 0; g < NG; g++) {
      if (e.n[g] <= 0 && e.p[g] <= 0) continue;
      const [w, col] = e.n[g] > 0 ? satWord(e.sat[g]) : ['solo vende', '#8fd08a'];
      const surplus = e.p[g] > e.n[g] * 1.15 && e.p[g] > 0;
      h += `<div class="row"><span class="sw" style="background:${GOODS[g].c}"></span><span class="grow">${GOODS[g].n}${surplus ? ' <span class="muted small">· produce de más</span>' : ''}</span><span class="small" style="color:${col}">${w}</span></div>`;
    }
    h += '</div>';
    const fl = s.econFlows && s.econFlows[f.id];
    if (fl) {
      const short = [];
      for (let g = 0; g < NG; g++) if (e.n[g] > 0 && e.sat[g] < 0.85) short.push(g);
      const buys = fl.from.filter(x => short.includes(x[0]));
      if (buys.length) h += '<div class="small">' + buys.slice(0, 3).map(x => `Compra ${GOODS[x[0]].n.toLowerCase()} a ${this.lf(s.factions[x[1]])}`).join('<br>') + '</div>';
      const sells = fl.to.filter(x => e.p[x[0]] > e.n[x[0]]);
      if (sells.length) h += '<div class="small">' + sells.slice(0, 3).map(x => `Vende ${GOODS[x[0]].n.toLowerCase()} a ${this.lf(s.factions[x[1]])}`).join('<br>') + '</div>';
    }
    return h;
  };
  U.econFaction = function (f) {
    const s = this.sim, fl = s.econFlows && s.econFlows[f.id];
    let h = `<h3>${ico('coin')} ECONOMÍA</h3>` + this.kv([
      ['Tesoro', `${PX.fmtNum(Math.round(f.gold))} monedas`],
      ['Ingresos', `${Math.round(f.income)} al año`],
      f.brokeUntil > s.year && ['Estado', '<b style="color:#e0483a">en bancarrota</b>'],
    ]);
    if (!fl) return h;
    const sum = arr => { const m = new Map(); for (const [g, fid, q] of arr) { const k = g + ':' + fid; m.set(k, (m.get(k) || 0) + q); } return [...m].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k]) => k.split(':').map(Number)); };
    const ex = sum(fl.to), im = sum(fl.from);
    if (ex.length) h += '<div class="small"><span class="muted">Exporta:</span> ' + ex.map(([g, fid]) => `${GOODS[g].n.toLowerCase()} a ${this.lf(s.factions[fid])}`).join(', ') + '</div>';
    if (im.length) h += '<div class="small"><span class="muted">Importa:</span> ' + im.map(([g, fid]) => `${GOODS[g].n.toLowerCase()} de ${this.lf(s.factions[fid])}`).join(', ') + '</div>';
    const lack = fl.def.map((d, g) => [d, g]).filter(x => x[0] > 0).map(x => GOODS[x[1]].n.toLowerCase());
    if (lack.length) h += `<div class="small" style="color:#e8964a">Le falta: ${lack.join(', ')}</div>`;
    return h;
  };
  const insert = (h, b) => { const i = h.indexOf('<h3'); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b; };
  const _pc = U.pCity;
  U.pCity = function (c) { const h = _pc.call(this, c); try { return c && c.alive ? insert(h, this.econCity(c)) : h; } catch (e) { return h; } };
  const _pf = U.pFaction;
  U.pFaction = function (f) {
    const h = _pf.call(this, f); if (!f || !f.alive) return h;
    try { const b = this.econFaction(f); const i = h.indexOf('CICLO DE VIDA'); if (i >= 0) { const j = h.indexOf('<h3', i + 5); return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b; } return insert(h, b); } catch (e) { return h; }
  };
  // Ahora: la economía del mundo
  const _rw = U.renderWorld;
  U.renderWorld = function () {
    _rw.call(this);
    const s = this.sim, root = document.getElementById('tab-world'); if (!s || !root || !s.econ) return;
    const old = root.querySelector('.eco-now'); if (old) old.remove();
    const E = s.econ, rows = [];
    for (const x of E.famines.filter(x => s.year - x.y <= 15).slice(-3).reverse()) rows.push(`<div class="mn-row">${ico('skull')} <b>Hambruna</b> en ${this.lf(s.factions[x.f])} <span class="muted small">${x.y} · ${PX.fmtNum(x.dead)} muertos</span></div>`);
    for (const x of E.broke.filter(x => s.year - x.y <= 20).slice(-2).reverse()) rows.push(`<div class="mn-row">${ico('coin')} <b>Bancarrota</b> de ${this.lf(s.factions[x.f])} <span class="muted small">${x.y}</span></div>`);
    for (const x of E.booms.filter(x => s.year - x.y <= 30).slice(-2).reverse()) rows.push(`<div class="mn-row">${ico('star')} <b>Auge</b> de ${this.lc(s.cities[x.c])} <span class="muted small">${x.y} · ${esc(x.what)}</span></div>`);
    const rich = s.factions.filter(f => f.alive).sort((a, b) => b.income - a.income)[0];
    if (rich) rows.push(`<div class="mn-row">${ico('coin')} La economía más rica: ${this.lf(rich)} <span class="muted small">${Math.round(rich.income)} al año</span></div>`);
    const html = `<div class="eco-now modern-now"><h3>${ico('coin')} ECONOMÍA DEL MUNDO</h3>${rows.join('')}</div>`;
    const anchor = root.querySelector('.protag') || root.querySelector('.cent-now') || root.querySelector('.figsec');
    if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else root.insertAdjacentHTML('beforeend', html);
  };

  // ───────── mapa: en la vista Comercio, el color es la prosperidad
  const PROSP = [[200, 60, 50], [225, 140, 60], [220, 200, 80], [140, 200, 90], [70, 180, 110]];
  PX.PROSP = PROSP;
  const R = PX.Renderer.prototype, _ok = R.overlayColorKey;
  R.overlayColorKey = function (c) {
    if (this.mode === 'comercio' && Number.isFinite(c.eco?.prosp)) { const b = clamp(Math.floor((c.eco.prosp - 0.45) / 0.11), 0, 4); return [9e6 + b, PROSP[b]]; }
    return _ok.call(this, c);
  };
  const _lg = U.renderLegend;
  U.renderLegend = function () {
    _lg.call(this);
    if (this.rend.mode !== 'comercio' || !this.sim) return;
    const el = document.querySelector('#legend');
    const L = ['Miseria', 'Pobreza', 'Suficiencia', 'Prosperidad', 'Riqueza'];
    el.innerHTML = '<div class="lg-t">Prosperidad</div>' + L.map((n, i) => `<div class="lg-r"><span class="sw" style="background:rgb(${PROSP[i].join(',')})"></span><span>${n}</span></div>`).reverse().join('') + '<div class="lg-x muted small">rutas: amarillo por tierra, azul por mar, turquesa por río</div>';
    el.classList.remove('hidden');
  };
})();
