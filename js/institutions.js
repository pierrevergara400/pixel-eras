/* Identidad institucional y decisiones sobre activos de los productores existentes. */
(() => {
  'use strict';
  const P = PX.Sim.prototype, caches = new WeakMap();
  const urban = ['school', 'bank', 'museum'];
  const modes = ['off', 'shadow', 'active'];
  const ref = (k, id) => Number.isInteger(id) && id >= 0 ? { k, id } : null;
  const houseLevels = { house: 2, school: 1, bank: 0, museum: 1, monastery: 2, order: 2, organization: 3 };
  const bounded = (list, item, capacity) => { list.push(item); if (list.length > capacity) list.shift(); };
  const sourceSeat = (type, object) => object.seat ?? (type === 'order' ? object.c : type === 'organization' && object.city >= 0 ? object.city : null);
  const sourceName = object => object.name ?? object.n ?? null;
  const enabled = sim => sim.institutions?.mode && sim.institutions.mode !== 'off';
  const count = (sim, key) => { const stats = sim.institutions.stats; stats[key] = (stats[key] || 0) + 1; };
  const runtime = sim => {
    if (caches.has(sim)) return caches.get(sim);
    const index = { objects: new WeakMap(), working: new Set(), cities: new Map() };
    for (const record of sim.institutions.rows) indexRecord(index, record);
    caches.set(sim, index);
    return index;
  };
  function indexRecord(index, record) {
    index.objects.set(record.source, record);
    if (record.status !== 'extinct') index.working.add(record);
    addCity(index, record);
  }
  function addCity(index, record) {
    if (record.seat == null) return;
    if (!index.cities.has(record.seat)) index.cities.set(record.seat, new Set());
    index.cities.get(record.seat).add(record);
  }
  function recordEnd(sim, record, reason, year = sim.year) {
    if (!record || record.status === 'extinct') return;
    record.status = 'extinct'; record.end = year; record.reason = reason;
    runtime(sim).working.delete(record);
    count(sim, record.type + '/extinct');
  }
  function changedSeat(sim, record, seat, reason) {
    if (seat == null || seat === record.seat) return;
    const index = runtime(sim), prior = record.seat;
    index.cities.get(prior)?.delete(record);
    record.seat = seat;
    record.sovereign = sim.cities[seat]?.faction ?? null;
    addCity(index, record);
    bounded(record.seats, { y: sim.year, from: prior, to: seat, reason }, 12);
    count(sim, record.type + '/relocated');
  }
  P.institutionMode = function () { return this.institutions?.mode || 'off'; };
  P.setInstitutionMode = function (mode, families = ['house']) {
    if (!modes.includes(mode) || !families.every(family => Object.hasOwn(houseLevels, family))) throw new RangeError('Configuración institucional inválida');
    if (!this.institutions && mode === 'off') return;
    const resume = !this.institutions || this.institutions.mode === 'off' && mode !== 'off';
    this.institutions ||= { schema: 1, mode, since: this.year, families: [], rows: [], stats: {}, examples: [] };
    this.institutions.mode = mode;
    this.institutions.families = [...new Set(families)];
    if (mode === 'active') this.institutions.activated = true;
    if (resume) {
      for (const h of this.houses2 || []) this.institutionFound('house', h, h.seat);
      for (const c of this.cities) for (const type of urban) if (c[type]) this.institutionFound(type, c[type], c.id);
      for (const c of this.cities) for (const row of c.urbanArchive || []) if (urban.includes(row.type) && row.institution) {
        this.institutionFound(row.type, row.institution, row.to, row.status === 'histórica' ? row.y : null);
      }
      for (const o of this.sph?.orgs || []) this.institutionFound('organization', o, o.seat);
      if (this.league) this.institutionFound('organization', this.league, sourceSeat('organization', this.league));
      for (const site of this.sites || []) if (site.k === 'monasterio') this.institutionFound('monastery', site);
      for (const faith of this.religions) for (const o of faith.orders || []) this.institutionFound('order', o, o.c);
    }
  };
  P.institutionActive = function (family) {
    return this.institutionMode() === 'active' && this.institutions.families.includes(family);
  };
  P.institutionFound = function (type, source, seat = null, archived = null, event = null) {
    if (!enabled(this) || !source) return null;
    const index = runtime(this), old = index.objects.get(source);
    if (old) return old;
    const closed = archived ?? source.endY ?? source.y1 ?? source.gone ?? source.died ?? null;
    const city = this.cities[seat];
    const record = { id: this.institutions.rows.length, type, source, seat, sovereign: city?.faction ?? null,
      founderState: source.f ?? (event ? city?.faction : null) ?? null, name: sourceName(source),
      status: closed != null ? 'extinct' : source.alive === false || seat != null && !city?.alive ? 'suspended' : 'active',
      seats: [], changes: [], events: [] };
    if (closed != null) { record.end = closed; record.reason = source.endHow ?? null; }
    this.institutions.rows.push(record);
    indexRecord(index, record);
    count(this, type + '/registered');
    if (event) {
      if (this.institutionMode() === 'active') this.institutionEvidence(record, event, 'institutionFoundation', [ref('c', seat),
        ref('p', source.founder ?? source.by), ref('f', record.founderState)], { action: 'foundation', type });
      else bounded(record.events, event.id, 12);
      record.foundationEvent = event.id;
    }
    return record;
  };
  P.institutionOf = function (source) { return source && this.institutions ? runtime(this).objects.get(source) : undefined; };
  P.institutionsAt = function (seat) { return this.institutions ? [...(runtime(this).cities.get(seat) || [])] : []; };
  P.institutionOfId = function (id) { return this.institutions?.rows[id]; };
  P.institutionSeatChanged = function (source, seat, reason) {
    if (!enabled(this)) return;
    const record = this.institutionOf(source);
    if (record) changedSeat(this, record, seat, reason);
  };
  P.institutionHouseClosed = function (source) {
    if (enabled(this)) recordEnd(this, this.institutionOf(source), source.endHow);
  };

  P.institutionUrbanMerged = function (type, source, from, to, kept) {
    if (!enabled(this)) return;
    const record = this.institutionOf(source) || this.institutionFound(type, source, from.id);
    changedSeat(this, record, to.id, 'conurbación');
    if (!kept) recordEnd(this, record, 'la sede receptora ya tenía una institución de esa clase');
  };
  P.institutionUrbanReplaced = function (type, source, seat) {
    if (!enabled(this) || !source) return;
    recordEnd(this, this.institutionOf(source) || this.institutionFound(type, source, seat), 'reemplazo del productor urbano');
  };
  P.institutionSchoolClosed = function (school, city, event) {
    if (!enabled(this)) return;
    const row = this.institutionOf(school) || this.institutionFound('school', school, city.id);
    row.status = 'suspended';
    row.closed = this.year;
    row.closure = event?.id;
    count(this, 'school/suspended');
    if (this.institutionMode() === 'active' && event) this.institutionEvidence(row, event, 'transferCity.school', [ref('c', city.id),
      ref('f', city.faction)], { action: 'suspend' }, row.foundationEvent == null ? [] : [row.foundationEvent]);
  };

  function observe(sim, record) {
    const { source, type } = record;
    if (type === 'house' && !source.alive || type === 'organization' && source.y1 != null ||
        type === 'monastery' && source.alive === false || type === 'order' && source.gone != null) {
      recordEnd(sim, record, source.endHow ?? null, source.endY ?? source.y1 ?? source.gone ?? sim.year);
      return;
    }
    const seat = sourceSeat(type, source);
    if (seat != null) changedSeat(sim, record, seat, 'sede registrada por el productor');
    const name = sourceName(source);
    if (name && name !== record.name) {
      if (record.name) bounded(record.names ||= [], { name: record.name, until: sim.year }, 6);
      record.name = name;
    }
    const city = sim.cities[record.seat], sovereign = city?.faction ?? null;
    if (sovereign !== record.sovereign) {
      bounded(record.changes, { y: sim.year, from: record.sovereign, to: sovereign }, 12);
      record.sovereign = sovereign;
      count(sim, type + '/sovereignty');
    }
    if (city && (!city.alive || urban.includes(type) && city[type] !== source)) record.status = 'suspended';
    else record.status = 'active';
    if (type === 'house') evaluateHouse(sim, record);
    if (type === 'school' && record.status === 'suspended') planSchool(sim, record, city);
    if (type === 'museum' && record.status === 'active' && city) planMuseum(sim, record, city);
    if (type === 'organization' && city && !city.alive) planOrganization(sim, record, city);
  }

  function planOrganization(sim, row, from) {
    const o = row.source;
    const members = o.members.map(id => sim.factions[id]).filter(f => f?.alive);
    if (members.length < (o.k === 'tribunal' ? 3 : 2)) return;
    const choice = members.map(f => sim.cities[f.capital]).filter(c => c?.alive && c.stability >= 0.55)
      .sort((a, b) => b.level - a.level || b.pop - a.pop || a.id - b.id)[0];
    if (!choice) return;
    if (!sim.institutionActive('organization')) { count(sim, 'organization/relocation-counterfactual'); return; }
    if (o.seat == null) o.city = choice.id; else o.seat = choice.id;
    finishMove(sim, row, from, choice, { action: 'organization-relocation', members: members.length }, [ref('f', choice.faction)],
      ' restablece su sede en ', row.foundationEvent == null ? [] : [row.foundationEvent]);
  }

  function routeHosts(sim, origin, type, accept) {
    const hosts = [];
    for (const route of sim.routes || []) {
      if (route.dead || route.blocked || (route.a !== origin.id && route.b !== origin.id)) continue;
      const city = sim.cities[route.a === origin.id ? route.b : route.a];
      const host = city && sim.factions[city.faction];
      if (!city?.alive || !host?.alive || city[type] || city.level < 3 || !accept(city, host)) continue;
      hosts.push({ city, host });
    }
    hosts.sort((a, b) => b.city.level - a.city.level || b.city.pop - a.city.pop || a.city.id - b.city.id);
    return hosts[0];
  }
  function planSchool(sim, row, origin) {
    if (!origin || row.closed == null) return;
    if (sim.year - row.closed > 24 && sim.institutionActive('school')) {
      recordEnd(sim, row, 'sin una sede viable antes del cierre del proyecto');
      count(sim, 'school/exile-failed');
      return;
    }
    if (sim.year - row.closed > 24) return;
    const founder = sim.chars[row.source.by];
    const scholar = [founder, ...(founder?.disciples || []).map(id => sim.chars[id])]
      .find(ch => ch && ch.died == null && ch.city === origin.id && ch.fig?.k === 'sabio' && ch.fig.works.length && ch.rulerOf < 0);
    if (!scholar) return;
    const cost = 24 + 4 * Math.min(6, scholar.fig.works.length);
    const choice = routeHosts(sim, origin, 'school', (city, host) => {
      if (city.faction === origin.faction || city.culture !== scholar.culture || host.culture !== scholar.culture || host.gold < cost + 60) return false;
      const relation = sim.peekRel(origin.faction, host.id);
      return relation?.st !== 'guerra' && (relation?.op ?? -100) >= 10;
    });
    if (!choice) return;
    const { city, host } = choice;
    const evidence = { action: 'academic-exile', target: city.id, sponsor: host.id, scholar: scholar.id, cost, works: scholar.fig.works.length };
    if (!sim.institutionActive('school')) { count(sim, 'school/relocation-counterfactual'); return; }
    host.gold -= cost;
    city.school = row.source;
    scholar.city = city.id;
    finishMove(sim, row, origin, city, evidence, [ref('p', scholar.id), ref('f', host.id)],
      ' reabre sus aulas en el exilio, en ', row.closure == null ? [] : [row.closure]);
  }
  function planMuseum(sim, row, origin) {
    const owner = sim.factions[origin.faction];
    if (!(owner?.wars > 0) || origin.stability >= 0.48 || sim.year - (row.moved ?? -999) < 30) return;
    const pieces = (sim.artifacts || []).filter(piece => !piece.lost && piece.city === origin.id && piece.f === owner.id);
    if (!pieces.length) return;
    const cost = 22 + pieces.length * 3;
    if (owner.gold < cost + 80) return;
    const choice = routeHosts(sim, origin, 'museum', city => city.faction === owner.id && city.stability >= 0.65);
    if (!choice) return;
    const { city } = choice;
    if (!sim.institutionActive('museum')) { count(sim, 'museum/relocation-counterfactual'); return; }
    owner.gold -= cost;
    city.museum = row.source;
    delete origin.museum;
    for (const piece of pieces) {
      piece.city = city.id;
      piece.hist.push({ y: sim.year, from: origin.id, to: city.id, t: 'Traslado de custodia del museo por riesgo de guerra.' });
    }
    const evidence = { action: 'museum-evacuation', artefacts: pieces.length, sponsor: owner.id, cost };
    finishMove(sim, row, origin, city, evidence, [ref('f', owner.id), ...pieces.slice(0, 6).map(piece => ref('a', piece.id))],
      ' evacúa su colección por la guerra hacia ', row.foundationEvent == null ? [] : [row.foundationEvent]);
  }
  function finishMove(sim, row, from, to, evidence, refs, phrase, causes) {
    changedSeat(sim, row, to.id, evidence.action);
    row.status = 'active'; row.moved = sim.year;
    delete row.closed;
    count(sim, row.type + '/relocation-executed');
    const event = sim.log(2, 'cultura', [sim.institutionRef(row), phrase, sim.rc(to), '.']);
    sim.institutionEvidence(row, event, evidence.action, [ref('c', from.id), ref('c', to.id), ...refs], evidence, causes);
    bounded(sim.institutions.examples, { id: row.id, y: sim.year, event: event?.id, from: from.id, to: to.id, ...evidence }, 48);
  }
  function evaluateHouse(sim, record) {
    const { source } = record;
    const exposure = source.loans.reduce((sum, l) => sum + l.amt, 0);
    const reserve = Math.min(160, Math.max(80, 50 + 10 * source.branches.length + 15 * source.army));
    const prior = record.goal;
    if (prior && (sim.year >= prior.until || source.wealth >= reserve * 2 && exposure < source.wealth * 0.45)) {
      count(sim, sim.year >= prior.until ? 'house/goal-expired' : 'house/goal-completed');
      delete record.goal;
    }
    if (!record.goal && (source.wealth < reserve * 1.7 || exposure >= source.wealth * 0.45)) {
      record.goal = { kind: 'liquidity', start: sim.year, until: sim.year + 24, reserve, initial: source.wealth,
        motivation: exposure ? 'exposición de cartera' : 'reserva operativa' };
      count(sim, 'house/goal-adopted');
    }
  }
  P.institutionStep = function () {
    if (!enabled(this)) return;
    for (const record of runtime(this).working) {
      if ((this.year + record.id) % 6 !== 0) continue;
      if (!this.institutionProfile) { observe(this, record); continue; }
      const start = performance.now();
      observe(this, record);
      const sample = this.institutionProfile.get(record.type) || { reviews: 0, totalMs: 0, maxMs: 0 };
      const elapsed = performance.now() - start;
      sample.reviews++; sample.totalMs += elapsed; sample.maxMs = Math.max(sample.maxMs, elapsed);
      this.institutionProfile.set(record.type, sample);
    }
  };

  P.institutionCredit = function (house, state, amount, debt) {
    if (!enabled(this)) return false;
    const row = this.institutionOf(house) || this.institutionFound('house', house, house.seat);
    if (!row.goal && (house.wealth < 140 || house.loans.length)) evaluateHouse(this, row);
    if (!row.goal) return false;
    const national = this.strategyOf?.(state.id)?.plans[0], war = state.wars > 0;
    const expansion = national?.status === 'active' && national.family === 'recovery';
    const burden = (debt.tot + amount) / Math.max(40, state.income);
    const after = house.wealth - amount;
    const keepReserve = after < row.goal.reserve;
    const localExposure = this.environmentCreditExposure?.(house, state);
    const cropRisk = localExposure?.loss >= 0.11 && burden > 4 && after < 1.8 * row.goal.reserve;
    const risk = burden > 5 && (war || expansion) && after < 2.2 * row.goal.reserve || cropRisk;
    if (!(keepReserve || risk)) return false;
    const applied = this.institutionActive('house');
    const reason = keepReserve ? 'reserva insuficiente tras el desembolso' : cropRisk ? 'cosecha observada y deuda elevan el riesgo de pago' : 'deuda y expansión presionan el riesgo de pago';
    const sample = { id: row.id, type: 'credit', y: this.year, state: state.id, amount, after, burden, war, project: expansion ? national.id : null, reason, applied };
    if (cropRisk) { sample.crop = localExposure; if (applied) this.environmentDecision?.('creditDecisions'); }
    count(this, applied ? 'house/credit-rejected' : 'house/credit-counterfactual');
    if (war || expansion) count(this, applied ? 'house/state-conflict' : 'house/state-conflict-shadow');
    if (applied && (row.lastCreditEvent == null || this.year - row.lastCreditEvent >= 30)) {
      const event = this.hlog(1, 'politica', [this.institutionRef(row), ' rechaza un préstamo de ', String(amount), ' monedas a ', this.rf(state), '.'], reason);
      row.lastCreditEvent = this.year;
      this.institutionEvidence(row, event, 'houseLend', [ref('f', state.id)], sample);
      sample.event = event?.id;
    }
    bounded(this.institutions.examples, sample, 48);
    return applied;
  };
  P.institutionCreditGranted = function (house, state, amount) {
    if (!enabled(this)) return;
    count(this, 'house/credit-granted');
    const record = this.institutionOf(house);
    if (record) record.lastLoan = { y: this.year, state: state.id, amount };
  };
  P.institutionRef = function (row) { return { k: 'z', id: row.id, n: sourceName(row.source) || row.name }; };
  P.institutionEvidence = function (row, event, rule, others, decision, causes = []) {
    if (!event) return;
    bounded(row.events, event.id, 12);
    this.historyRecord?.(event, { rule, primary: [this.institutionRef(row), ...others.filter(Boolean)], causes,
      decision: { mode: 'institución', institution: decision } });
  };
  P.institutionMetrics = function () {
    if (!this.institutions) return { mode: 'off' };
    const groups = {}, seen = new Set(), index = runtime(this);
    const examples = this.institutions.examples.map(sample => {
      const row = this.institutionOfId(sample.id), event = this.getEvent(sample.event);
      return { ...sample, label: row?.name, stateLabel: this.factions[sample.state]?.name,
        eventText: event && PX.Observer.eventText(event), causes: event && this.historyArchive?.records.get(event.id)?.causes };
    });
    const continuity = {};
    let duplicateSources = 0, invalidReferences = 0;
    for (const row of this.institutions.rows) {
      const group = groups[row.type] ||= { active: 0, suspended: 0, extinct: 0, ages: 0, dated: 0,
        movesRetained: 0, sovereigntiesRetained: 0, principal: 0, arrears: 0, liquid: 0, artifactsInCustody: 0,
        documentedWorks: 0, books: 0, members: 0, goals: 0 };
      group[row.status]++;
      const start = row.source.y ?? row.source.y0;
      if (start != null) { group.ages += (row.end ?? this.year) - start; group.dated++; }
      group.movesRetained += row.seats.length; group.sovereigntiesRetained += row.changes.length;
      group.goals += Number(!!row.goal && row.status === 'active');
      for (const [key, eligible] of [['survived', row.status === 'active' && !!row.changes.length],
        ['closed', row.status === 'extinct' && row.end != null]]) {
        const list = continuity[key] ||= [];
        if (eligible && list.length < 16) list.push({ id: row.id, type: row.type, name: row.name, start,
          end: row.end, reason: row.reason, sovereign: row.sovereign, changes: row.changes.slice(), formerSeat: row.seats[0]?.from, seat: row.seat });
      }
      if (seen.has(row.source)) duplicateSources++;
      seen.add(row.source);
      if (row.id !== this.institutions.rows[row.id]?.id || index.objects.get(row.source) !== row ||
          row.seat != null && !this.cities[row.seat]) invalidReferences++;
      if (row.status !== 'active') continue;
      const o = row.source;
      if (row.type === 'house') {
        group.liquid += Math.max(0, o.wealth);
        for (const loan of o.loans) { group.principal += loan.amt; group.arrears += loan.arr || 0; }
      }
      if (row.type === 'school') group.documentedWorks += this.chars[o.by]?.fig?.works.length || 0;
      if (row.type === 'monastery') group.books += o.books?.length || 0;
      if (row.type === 'organization') group.members += o.members.length;
    }
    for (const piece of this.artifacts || []) if (!piece.lost) {
      const museum = this.cities[piece.city]?.museum, row = museum && index.objects.get(museum);
      if (row?.status === 'active') groups.museum.artifactsInCustody++;
    }
    return { mode: this.institutionMode(), groups, stats: { ...this.institutions.stats }, examples, continuity,
      profile: Object.fromEntries(this.institutionProfile || []),
      duplicateSources, invalidReferences };
  };
  PX.Institutions = { levels: houseLevels, name: sourceName, modes, families: ['house', 'school', 'museum', 'organization'] };
})();
