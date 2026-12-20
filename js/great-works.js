/* Obras que consumen flujos del mercado y conservan identidad histórica. */
(() => {
  'use strict';
  const P = PX.Sim.prototype, runtime = new WeakMap();
  const modes = ['off', 'shadow', 'active'];
  const terminal = new Set(['abandoned', 'destroyed']);
  const part = (k, id) => ({ k, id });
  const round = value => Math.round(value * 1000) / 1000;
  const paidRate = [3, 4, 5];
  const woodRate = [1.4, 0.9, 0.5], metalRate = [0.15, 0.45, 0.35];
  const limits = [0.25, 0.75, 1];
  const definitions = {
    irrigation: { name: 'Sistema de riego', work: 20, upkeep: 12, era: 1, tech: 'riego',
      opportunity(s, c, f) {
        const r = s.environmentAt?.(c.x, c.y);
        if (s.environment?.mode !== 'active' || !r?.river || !(c.fields?.length >= 3) || c.pop < 170) return null;
        const known = s.environment.recentCities.get(c.id);
        const need = Math.max(1 - r.water, 1 - r.fertility, known?.state === f.id ? known.loss : 0);
        return need >= 0.075 ? { region: r.id, need: round(need), water: round(r.water), fields: c.fields.length } : null;
      } },
    transport: { name: 'Calzada comercial', work: 25, upkeep: 14, era: 3, tech: 'rueda',
      opportunity(s, c, f) {
        const route = s.routes.find(rt => !rt.sea && !rt.river && !rt.blocked && !rt.dead && rt.v >= 2.1 &&
          rt.a === c.id && s.cities[rt.b]?.alive && s.cities[rt.b].faction === f.id && s.year - rt.since >= 15);
        if (!route?.track || !s.land) return null;
        const tiles = new Set();
        s.walkTrack(route.track, t => tiles.add(t));
        if (tiles.size < 4 || tiles.size > 34 || [...tiles].some(t => !s.land.road[t] || s.cities[s.cityOf[t]]?.faction !== f.id)) return null;
        return { other: route.b, route: route.key, tiles: [...tiles], extraWork: Math.ceil(tiles.size / 3), need: round(route.v) };
      }, valid(s, p, f) { return s.cities[p.location.other]?.alive && s.cities[p.location.other].faction === f.id &&
        p.location.tiles.every(t => s.cities[s.cityOf[t]]?.faction === f.id); } },
    restoration: { name: 'Restauración de suelo y bosque', work: 22, upkeep: 8, era: 2, tech: 'agricultura',
      opportunity(s, c) {
        const r = s.environmentAt?.(c.x, c.y);
        if (s.environment?.mode !== 'active' || !r?.land || r.fertility > 0.81 || r.naturalForest < r.land * 0.06 ||
          index(s).regions.has(r.id) || !c.fields?.length) return null;
        return { region: r.id, need: round(1 - r.fertility), fertility: round(r.fertility), forest: round(r.cover) };
      } },
    library: { name: 'Biblioteca universitaria', work: 28, upkeep: 13, era: 4, tech: 'escritura',
      opportunity(s, c, f) {
        const operator = c.school && s.institutionOf?.(c.school);
        const master = c.school && s.chars[c.school.by];
        if (operator?.status !== 'active' || !master?.fig?.works.length || c.culture !== f.culture || c.pop < 240) return null;
        return { institution: operator.id, designer: master.id, works: master.fig.works.length, need: master.fig.works.length };
      }, valid(s, p) {
        const city = s.cities[p.city], institution = s.institutionOfId?.(p.operator);
        return institution?.status === 'active' && institution.seat === city.id && city.school === institution.source;
      } },
  };
  const families = ['irrigation', 'transport', 'restoration', 'library'];
  const active = s => s.greatWorks?.mode === 'active';
  const count = (s, key, n = 1) => { const stats = s.greatWorks.stats; stats[key] = (stats[key] || 0) + n; };
  const bounded = (a, item, cap) => { a.push(item); if (a.length > cap) a.shift(); };

  function index(s) {
    let result = runtime.get(s);
    if (result?.root === s.greatWorks) return result;
    result = { root: s.greatWorks, live: new Set(), cities: new Map(), regions: new Map(), corridors: new Map(), served: new Set(), tiles: null };
    runtime.set(s, result);
    for (const p of s.greatWorks.rows) register(result, p);
    return result;
  }
  function register(i, p) {
    if (!i.cities.has(p.city)) i.cities.set(p.city, new Map());
    i.cities.get(p.city).set(p.type, p);
    if (!terminal.has(p.status)) i.live.add(p);
    if (p.type === 'restoration' && p.location.region != null) i.regions.set(p.location.region, p);
    if (p.type === 'transport') {
      i.corridors.set(p.location.route, p);
      if (p.roadService) i.served.add(p);
    }
  }
  P.setGreatWorksMode = function (mode, selected = families) {
    if (!modes.includes(mode) || !selected.every(name => families.includes(name))) throw new RangeError('Configuración de obras inválida');
    if (!this.greatWorks && mode === 'off') return;
    const prior = this.greatWorks?.mode;
    this.greatWorks ||= { schema: 1, since: this.year, rows: [], stats: {}, candidates: [], highlights: {} };
    this.greatWorks.mode = mode;
    this.greatWorks.families = [...new Set(selected)];
    if (mode === 'active') this.greatWorks.activated = true;
    if (prior != null && this.greatWorks.rows.some(p => p.type === 'transport' && p.completed != null)) invalidateTracks(this);
  };
  P.greatWork = function (id) { return this.greatWorks?.rows[id]; };
  P.greatWorksAt = function (city) { return this.greatWorks ? [...(index(this).cities.get(city)?.values() || [])] : []; };
  P.greatWorkRef = function (p) { return { k: 'j', id: p.id, n: p.name }; };
  const tech = (f, spec) => f.era >= spec.era && !!f.invs?.[spec.tech];

  function record(s, p, what, motive) {
    const city = s.cities[p.city], spec = definitions[p.type];
    const action = { founded: ' inicia su construcción en ', completed: ' entra en servicio en ', suspended: ' suspende sus obras en ',
      abandoned: ' queda inconclusa en ', adopted: ' cambia de administración en ', closed: ' deja de prestar servicio en ',
      restored: ' recupera capacidad en ', resumed: ' reanuda sus trabajos en ', destroyed: ' termina en ruinas en ' }[what];
    const event = s.log(what === 'completed' ? 2 : 1, what === 'destroyed' ? 'desastre' : 'economia', [s.greatWorkRef(p), action, s.rc(city), '.'], motive);
    const entry = { y: s.year, id: p.id, type: p.type, action: what, event: event?.id, city: p.city, founder: p.founder,
      owner: p.owner, reason: motive, paid: p.paid, work: p.progress, required: p.required, condition: round(p.condition),
      material: { ...p.material }, cause: p.lastEvent ?? null };
    if (event) {
      s.historyRecord?.(event, { rule: 'greatWorks.' + what, primary: [s.greatWorkRef(p), part('c', p.city), part('f', p.owner)],
        secondary: [part('p', p.founder), { k: 'tech', id: spec.tech }], causes: p.lastEvent != null ? [p.lastEvent] : [],
        decision: { mode: 'obra', project: entry } });
      p.lastEvent = event.id;
      bounded(p.events, event.id, 14);
    }
    const history = s.greatWorks.highlights[what] ||= [];
    bounded(history, entry, 10);
    count(s, what); count(s, p.type + '/' + what);
  }
  function setStatus(s, p, status, cause) {
    if (p.status === status) return;
    p.status = status;
    p.reason = cause;
    if (status === 'abandoned') p.abandonedSince = s.year;
    if (terminal.has(status)) index(s).live.delete(p);
    if (['suspended', 'closed', 'abandoned', 'destroyed'].includes(status)) record(s, p, status, cause);
  }
  P.greatWorksProposal = function (type, city, state, location) {
    const root = this.greatWorks, spec = definitions[type];
    if (!root || root.mode === 'off' || !root.families.includes(type) || !spec || !tech(state, spec) || !location) return null;
    const previous = index(this).cities.get(city.id)?.get(type);
    if (previous && (previous.status !== 'abandoned' || this.year - previous.lastProgress < (previous.owner === state.id ? 65 : 30))) return null;
    const required = spec.work + (location.extraWork || 0);
    const estimate = Math.ceil(required * 4.2);
    count(this, 'proposed'); count(this, type + '/proposed');
    const available = state.gold >= Math.max(62, estimate / 3) + 65 && !(state.brokeUntil > this.year);
    const viable = city.eco?.p[1] - city.eco?.n[1] >= woodRate[0] && city.eco?.p[2] - city.eco?.n[2] >= metalRate[0];
    if (!available || !viable) count(this, available ? 'rejectedMaterials' : 'rejectedFunds');
    if (root.mode === 'shadow' || !available || !viable) {
      bounded(root.candidates, { y: this.year, type, city: city.id, state: state.id, estimate, available, viable, location }, 36);
      return null;
    }
    if (previous) {
      if (previous.abandonedSince != null) {
        previous.abandonedYears = (previous.abandonedYears || 0) + this.year - previous.abandonedSince;
        delete previous.abandonedSince;
      }
      previous.status = 'construction'; previous.reason = null; previous.lastProgress = this.year;
      index(this).live.add(previous);
      counsel(this, previous, city, state);
      record(this, previous, 'resumed', 'El operador volvió a comprometer trabajo y excedentes al proyecto histórico.');
      return previous;
    }
    const p = { id: root.rows.length, type, name: `${spec.name} de ${city.name}`, city: city.id, location,
      founder: state.ruler, foundedBy: state.id, owner: state.id, operator: location.institution ?? null, overseer: state.ruler,
      start: this.year, expected: this.year + Math.ceil(required / 3) * 5, required, estimate, paid: 0, progress: 0,
      material: { wood: 0, metal: 0 }, labor: 0, upkeepPaid: 0, condition: 0, status: 'construction',
      lastProgress: this.year, events: [], owners: [], sponsors: [], activeYears: 0 };
    root.rows.push(p); register(index(this), p);
    record(this, p, 'founded', 'Obra aprobada con necesidad, conocimientos, excedente material y capacidad fiscal observados.');
    return p;
  };

  function counsel(s, p, city, state) {
    if (p.owner !== state.id) {
      p.sovereigntyChanges = (p.sovereigntyChanges ?? p.owners.length) + 1;
      bounded(p.owners, { y: s.year, from: p.owner, to: state.id }, 10);
      p.owner = state.id; p.overseer = state.ruler;
      record(s, p, 'adopted', 'La jurisdicción de la sede cambió y la autoridad local se hizo cargo de la obra.');
      count(s, 'sovereignty');
    }
    if (state.ruler !== p.overseer) {
      p.overseer = state.ruler;
      p.successions = (p.successions || 0) + 1; count(s, 'succession');
    }
    if (city.conquered != null && city.conquered > (p.lastDamage ?? p.start) && p.completed != null) {
      p.lastDamage = city.conquered; p.condition = Math.max(0, p.condition - 0.22);
    }
  }
  function suspend(s, p, reason) {
    if (s.year - p.lastProgress >= 35) setStatus(s, p, 'abandoned', reason);
    else if (s.year - p.lastProgress >= 5) setStatus(s, p, 'suspended', reason);
  }
  const surplus = (city, good) => Math.max(0, city.eco.p[good] - city.eco.n[good]);
  function debit(s, p, city, state, amount, wood, metal, labor) {
    state.gold -= amount;
    city.eco.p[1] -= wood; city.eco.p[2] -= metal;
    if (s.renaissanceII) { city.eco.p[1] = Math.max(0, city.eco.p[1]); city.eco.p[2] = Math.max(0, city.eco.p[2]); }
    city.eco.p[0] -= Math.min(city.eco.p[0], labor * 0.25);
    p.material.wood += wood; p.material.metal += metal; p.labor += labor;
    if (!p.sponsors.includes(state.id)) bounded(p.sponsors, state.id, 12);
    count(s, 'coins', amount); count(s, 'wood', wood); count(s, 'metal', metal); count(s, 'labor', labor);
  }
  function auditAttempt(s, p, city, state, labor, unavailable) {
    const spec = definitions[p.type], constructing = p.completed == null;
    const stage = constructing ? limits.findIndex(fraction => p.progress < Math.ceil(p.required * fraction)) : -1;
    const reserve = constructing ? 45 : 50;
    const required = { coins: constructing ? paidRate[stage] : spec.upkeep * (p.condition < 0.5 ? 2 : 1),
      wood: constructing ? woodRate[stage] : 0.7, metal: constructing ? metalRate[stage] : 0.25, labor: 1 };
    const available = { coins: state ? Math.max(0, state.gold - reserve) : null,
      wood: city?.eco ? surplus(city, 1) : null, metal: city?.eco ? surplus(city, 2) : null, labor };
    const technical = !!state && tech(state, spec), causes = [];
    const valid = !!city?.alive && !!state?.alive && (!spec.valid || spec.valid(s, p, state));
    if (unavailable) causes.push(unavailable);
    if (state?.brokeUntil > s.year) causes.push('bancarrota');
    for (const [good, reason] of [['coins', 'fondos'], ['wood', 'madera'], ['metal', 'metal'], ['labor', 'trabajo']]) {
      if (available[good] != null && available[good] < required[good]) causes.push(reason);
    }
    if (state && !technical) causes.push('tecnología');
    if (city?.alive && state?.alive && !valid) causes.push(p.type === 'library' ? 'institución' : 'conectividad');
    const unstable = city?.stability < (constructing ? 0.6 : 0.52);
    if (state?.wars > 0 && (unstable || constructing && s.year - (city?.conquered ?? -999) <= 10)) {
      causes.push('guerra');
      if (unstable) causes.push('inestabilidad');
    }
    return { year: s.year, work: p.id, family: p.type, operator: p.operator, city: p.city, state: state?.id ?? null,
      treasury: state?.gold ?? null, reserve, required, available, technology: technical, wars: state?.wars ?? null,
      alive: !!city?.alive, stability: city?.stability ?? null, before: p.status, condition: p.condition,
      transfer: state != null && p.owner !== state.id,
      action: constructing ? 'construcción' : p.status === 'closed' ? 'reapertura' : p.condition < 0.5 ? 'reparación' : 'conservación', causes };
  }
  function finishAudit(s, attempt, p, city, spent) {
    if (!attempt) return;
    const spec = definitions[p.type], state = city && s.factions[city.faction];
    const operational = operating(p) && !!city?.alive && !!state?.alive && (!spec.valid || spec.valid(s, p, state));
    const benefit = {
      grain: p.recoveredGrain ?? 0, soil: p.recoveredSoil ?? 0, forest: p.recoveredForest ?? 0,
      scienceFactor: p.type === 'library' && city?.alive ? s.greatWorksAcademic(city) : 0,
      tradeFactor: p.type === 'transport' && p.roadService ? s.greatWorksTradeFactor(p.location.route, false) : 1,
    };
    s.workAudit({ ...attempt, after: p.status, afterCondition: p.condition, operational, benefit,
      result: spent ? 'desembolso' : p.lastDeferral === s.year ? 'aplazamiento preventivo' : 'sin desembolso', cumulativeConstruction: p.paid, cumulativeMaintenance: p.upkeepPaid });
  }

  // Compra finalista en el pulso, con un único saldo físico por ciudad.
  function supplyMaterials(s, p, city, state, wood, metal, reserve) {
    if (!s.renaissanceII || !active(s) || !city.eco) return false;
    const missing = [[1, wood - surplus(city, 1)], [2, metal - surplus(city, 2)]].filter(([, q]) => q > 1e-9);
    if (!missing.length) return true;
    const orders = [];
    const links = s.routes.filter(route => !route.dead && !route.blocked && route.v >= 1 &&
      (route.a === city.id || route.b === city.id));
    for (const [good, quantity] of missing) {
      const reserved = new Map();
      let remaining = quantity;
      for (const route of links) {
        const source = s.cities[route.a === city.id ? route.b : route.a];
        const supplier = source && s.factions[source.faction];
        if (!source?.alive || !source.eco || !supplier?.alive ||
            s.peekRel(state.id, supplier.id)?.st === 'guerra') continue;
        const shipped = Math.min(remaining / 0.8, surplus(source, good) - (reserved.get(source.id) || 0), route.v);
        if (!(shipped > 0)) continue;
        reserved.set(source.id, (reserved.get(source.id) || 0) + shipped);
        const received = shipped * 0.8;
        orders.push({ good, shipped, received, source, supplier,
          coins: supplier === state ? 0 : shipped * (good === 1 ? 2 : 3) });
        remaining -= received;
        if (remaining <= 1e-9) break;
      }
      if (remaining > 1e-9) return false;
    }
    const price = orders.reduce((total, order) => total + order.coins, 0);
    if (state.gold < price + reserve) return false;
    state.gold -= price;
    for (const { good, shipped, received, source, supplier, coins } of orders) {
      source.eco.p[good] -= shipped;
      city.eco.p[good] += received;
      supplier.gold += coins;
      count(s, good === 1 ? 'imports/wood' : 'imports/metal', received);
      count(s, 'imports/loss', shipped - received);
    }
    p.importCost = (p.importCost || 0) + price;
    return true;
  }
  P.greatWorksSupplyMaterials = function (p, city, state, wood, metal, reserve) {
    return supplyMaterials(this, p, city, state, wood, metal, reserve);
  };

  function construct(s, p, city, state, labor) {
    const spec = definitions[p.type];
    if (!tech(state, spec)) { suspend(s, p, 'La administración carece de la técnica necesaria.'); return 0; }
    if (spec.valid && !spec.valid(s, p, state)) { suspend(s, p, 'La ubicación y su jurisdicción dejaron de cumplir las condiciones.'); return 0; }
    if (state.wars > 0 && (city.stability < 0.6 || s.year - (city.conquered ?? -999) <= 10)) { suspend(s, p, 'La guerra interrumpió los trabajos.'); return 0; }
    const stage = limits.findIndex(fraction => p.progress < Math.ceil(p.required * fraction));
    if (s.renaissanceII && labor >= 1 && !(state.brokeUntil > s.year)) {
      supplyMaterials(s, p, city, state, woodRate[stage], metalRate[stage], paidRate[stage] + 45);
      if (surplus(city, 1) + 1e-9 >= woodRate[stage] && surplus(city, 2) + 1e-9 >= metalRate[stage]) {
        if (state.gold >= 45) s.workCredit?.(p, state, city, paidRate[stage] + 45 - state.gold, 'construcción');
      }
    }
    const tolerance = s.renaissanceII ? 1e-9 : 0;
    const available = Math.floor(Math.min(labor, Math.ceil(p.required * limits[stage]) - p.progress,
      (surplus(city, 1) + tolerance) / woodRate[stage], (surplus(city, 2) + tolerance) / metalRate[stage], Math.max(0, state.gold - 45 + tolerance) / paidRate[stage]));
    if (!(available > 0) || state.brokeUntil > s.year) { suspend(s, p, 'Faltan fondos, excedentes materiales o capacidad de trabajo.'); return 0; }
    const cost = available * paidRate[stage];
    debit(s, p, city, state, cost, available * woodRate[stage], available * metalRate[stage], available);
    s.mythWorkPaid?.(p, state, cost, 'construction');
    p.paid += cost; p.progress += available; p.status = 'construction'; p.lastProgress = s.year;
    if (p.progress === p.required) {
      p.status = 'operational'; p.completed = s.year; p.condition = 1;
      record(s, p, 'completed', 'Se completaron todas las etapas con desembolsos, excedente material y trabajo efectivos.');
    }
    return available;
  }
  function maintain(s, p, city, state, labor) {
    const spec = definitions[p.type], original = p.condition;
    // Reglas 12: una instalación en servicio puede mantenerse con práctica viva aunque su técnica se haya olvidado; no puede ampliarse ni construirse otra.
    const known = tech(state, spec) || !!spec.practice?.(s, p, state);
    const repair = p.condition < 0.5;
    const cost = repair ? spec.upkeep * 2 : spec.upkeep;
    if (s.renaissanceII && labor >= 1 && !(state.brokeUntil > s.year) && known &&
      (!spec.valid || spec.valid(s, p, state)) && !(state.wars > 0 && city.stability < 0.52)) {
      // Una obra sana espera mientras el desgaste de este pulso preserve servicio.
      if (p.condition >= 0.82 && (!state.wars || state.gold < 120)) {
        p.condition = Math.max(0, p.condition - 0.12);
        p.activeYears += 5;
        p.lastDeferral = s.year;
        count(s, 'maintenance/deferred');
        return 0;
      }
      supplyMaterials(s, p, city, state, 0.7, 0.25, cost + 50);
      if (surplus(city, 1) + 1e-9 >= 0.7 && surplus(city, 2) + 1e-9 >= 0.25) {
        if (state.gold >= 50) s.workCredit?.(p, state, city, cost + 50 - state.gold, 'conservación');
      }
    }
    const tolerance = s.renaissanceII ? 1e-9 : 0;
    if (labor >= 1 && !(state.brokeUntil > s.year) && state.gold + tolerance >= cost + 50 && surplus(city, 1) + tolerance >= 0.7 && surplus(city, 2) + tolerance >= 0.25 &&
      known && (!spec.valid || spec.valid(s, p, state)) && !(state.wars > 0 && city.stability < 0.52)) {
      if (!tech(state, spec)) { p.practiceMaintenance = (p.practiceMaintenance || 0) + 1; count(s, 'maintenance/practice'); }
      debit(s, p, city, state, cost, 0.7, 0.25, 1);
      s.mythWorkPaid?.(p, state, cost, 'maintenance');
      p.upkeepPaid += cost; count(s, 'maintenance', cost);
      p.condition = Math.min(1, p.condition + (repair ? 0.24 : 0.12));
      if (original < 0.34 && p.condition >= 0.34) {
        p.status = 'operational'; p.restorations = (p.restorations || 0) + 1;
        record(s, p, 'restored', 'Una reparación financiada devolvió capacidad de servicio.');
      }
      if (p.condition >= 0.34) p.activeYears += 5;
      return 1;
    }
    p.condition = Math.max(0, p.condition - 0.16);
    if (p.condition < 0.34) setStatus(s, p, 'closed', 'La falta de mantenimiento redujo la capacidad por debajo del umbral.');
    else p.activeYears += 5;
    return 0;
  }
  P.greatWorksMarket = function (byState) {
    const started = this.phaseProfile ? performance.now() : 0;
    const root = this.greatWorks, i = index(this);
    for (const [id, cities] of byState) {
      const state = this.factions[id];
      for (const city of cities) if ((Math.floor(this.year / 5) + city.id) % 5 === 0 && city.level >= 2) {
        for (const type of root.families) {
          const spec = definitions[type];
          const existing = i.cities.get(city.id)?.get(type);
          if (!spec || !tech(state, spec) || existing && existing.status !== 'abandoned') continue;
          const location = existing ? (!spec.valid || spec.valid(this, existing, state) ? existing.location : null) : spec.opportunity(this, city, state);
          if (location) this.greatWorksProposal(type, city, state, location);
        }
      }
    }
    if (active(this)) {
      const capacity = new Map();
      const priority = p => {
        const f = this.factions[this.cities[p.city]?.faction], plan = f && this.strategyMode?.() === 'active' && this.strategyOf(f.id)?.plans[0];
        if (plan?.status !== 'active') return 0;
        if (this.humanAge && plan.family === 'development' && plan.baseline.project === p.id) return 2;
        if (this.agePower && PX.POWER_PLANS?.includes(plan.family) && plan.baseline.project === p.id) return 2;
        if (plan.family === 'survival' && (p.type === 'irrigation' || p.type === 'restoration')) return 2;
        return plan.family === 'trade' && p.type === 'transport' ? 1 : 0;
      };
      const queue = [...i.live].map(p => ({ p, priority: priority(p) })).sort((a, b) => b.priority - a.priority || a.p.id - b.p.id);
      for (const { p } of queue) {
        if (p.lastPulse === this.year || !root.families.includes(p.type)) continue;
        const city = this.cities[p.city], state = city && this.factions[city.faction];
        const previousRoad = p.type === 'transport' ? p.roadService : undefined;
        p.lastPulse = this.year;
        if (!city?.alive || !state?.alive) {
          const attempt = this.workAudit && auditAttempt(this, p, city, state, null, 'sede destruida');
          setStatus(this, p, 'destroyed', 'El asentamiento que sostenía la obra dejó de operar.');
          if (previousRoad) setRoadService(this, p, false);
          this.mythWorkPulse?.(p, city, false);
          finishAudit(this, attempt, p, city, 0);
          continue;
        }
        if (!city.eco || !byState.has(state.id)) {
          if (this.workAudit) finishAudit(this, auditAttempt(this, p, city, state, null, 'mercado ausente'), p, city, 0);
          continue;
        }
        const labor = capacity.get(city.id) ?? (this.humanAge ? city.labor.constructionReserve : Math.min(10, Math.floor(Math.sqrt(city.pop) / 5)));
        const transferred = p.owner !== state.id;
        counsel(this, p, city, state);
        const attempt = this.workAudit && auditAttempt(this, p, city, state, labor);
        if (attempt) attempt.transfer = transferred;
        const spent = p.completed != null ? maintain(this, p, city, state, labor) : construct(this, p, city, state, labor);
        capacity.set(city.id, labor - spent);
        if (this.renaissanceII && city.labor) city.labor.construction += spent;
        if (p.type === 'transport') {
          const service = operating(p) && definitions.transport.valid(this, p, state);
          if (!!previousRoad !== service) setRoadService(this, p, service);
        }
        if (this.mythology?.mode === 'active' || this.mythology?.mode === 'shadow') {
          const valid = definitions[p.type].valid;
          this.mythWorkPulse(p, city, operating(p) && (!valid || valid(this, p, state)));
        }
        finishAudit(this, attempt, p, city, spent);
      }
    }
    if (this.phaseProfile) {
      if (!this.phaseProfile.has('grandes obras (en economía)')) this.phaseProfile.set('grandes obras (en economía)', []);
      this.phaseProfile.get('grandes obras (en economía)').push(performance.now() - started);
    }
  };
  const operating = p => p?.status === 'operational' && p.condition >= 0.34;
  P.greatWorksIrrigation = function (city, region) {
    if (!active(this) || !this.greatWorks.families.includes('irrigation') || !city.alive || !region.river || !city.fields?.length) return 0;
    const p = index(this).cities.get(city.id)?.get('irrigation');
    if (!operating(p)) return 0;
    return Math.min(0.14, Math.max(0, region.water - 0.59) * 0.22) * p.condition * Math.min(1, city.fields.length / p.location.fields);
  };
  P.greatWorksCropEffect = function (city, grain) {
    const p = index(this).cities.get(city.id).get('irrigation');
    p.recoveredGrain = (p.recoveredGrain || 0) + grain;
    count(this, 'irrigation/grain', grain);
  };
  function invalidateTracks(s) {
    index(s).tiles = null;
    // Una calzada nueva puede mejorar cualquier alternativa terrestre, incluso una antes descartada.
    s.invalidateLandPaths();
  }
  function setRoadService(s, p, service) {
    p.roadService = service;
    const served = index(s).served;
    if (service) served.add(p); else served.delete(p);
    invalidateTracks(s);
  }
  P.greatWorksTerritoryChanged = function () {
    if (!active(this) || !this.greatWorks.families.includes('transport')) return;
    for (const p of index(this).served) if (!definitions.transport.valid(this, p, this.factions[p.owner])) setRoadService(this, p, false);
  };
  P.greatWorksRoadTiles = function () {
    if (!active(this) || !this.greatWorks.families.includes('transport')) return null;
    const i = index(this);
    if (!i.tiles) {
      i.tiles = new Set();
      for (const p of i.served) for (const t of p.location.tiles) i.tiles.add(t);
    }
    return i.tiles.size ? i.tiles : null;
  };
  P.greatWorksTradeFactor = function (key, sea) {
    if (sea || !active(this) || !this.greatWorks.families.includes('transport')) return 1;
    const p = index(this).corridors.get(key);
    return p?.roadService ? 1 + 0.22 * p.condition : 1;
  };
  P.greatWorksTradeEffect = function (income) { if (income > 0 && active(this)) count(this, 'transport/income', income); };
  P.greatWorksRestoration = function (region) {
    if (!active(this) || !this.greatWorks.families.includes('restoration')) return 0;
    const p = index(this).regions.get(region.id);
    return operating(p) && this.cities[p.city]?.alive ? p.condition : 0;
  };
  P.greatWorksRestorationEffect = function (region, soil, forest) {
    const p = index(this).regions.get(region.id);
    p.recoveredSoil = (p.recoveredSoil || 0) + soil;
    p.recoveredForest = (p.recoveredForest || 0) + forest;
    if (soil > 0) count(this, 'restoration/soil', soil);
    if (forest > 0) count(this, 'restoration/forest', forest);
  };
  P.greatWorksAcademic = function (city) {
    if (!active(this) || !this.greatWorks.families.includes('library')) return 0;
    const p = index(this).cities.get(city.id)?.get('library');
    if (!operating(p) || !definitions.library.valid(this, p)) return 0;
    const author = this.chars[p.location.designer];
    return Math.min(0.035, 0.01 * (author?.fig?.works.length || 0)) * p.condition;
  };
  P.greatWorksMetrics = function () {
    const root = this.greatWorks;
    if (!root) return { mode: 'off' };
    const statuses = {}, types = {};
    for (const p of root.rows) {
      statuses[p.status] = (statuses[p.status] || 0) + 1;
      const t = types[p.type] ||= { opened: 0, completed: 0, constructionCoins: 0, maintenanceCoins: 0, years: 0 };
      t.opened++; t.constructionCoins += p.paid; t.maintenanceCoins += p.upkeepPaid;
      if (p.completed != null) { t.completed++; t.years += p.completed - p.start; }
    }
    return { mode: root.mode, stats: { ...root.stats }, statuses, types, candidates: root.candidates.slice(),
      highlights: Object.fromEntries(Object.entries(root.highlights).map(([key, list]) => [key, list.slice()])),
      samples: root.rows.slice(0, 24).map(p => ({ ...p, cityName: this.cities[p.city]?.name })) };
  };
  PX.GreatWorks = { families, modes, definitions, operating };
})();
