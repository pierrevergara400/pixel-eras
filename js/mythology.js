/* Tradiciones vinculadas a fuentes del motor y transmitidas por contactos observados. */
(() => {
  'use strict';
  const P = PX.Sim.prototype, caches = new WeakMap(), exposures = new WeakMap();
  const names = { city: 'Ciudad Eterna', library: 'Biblioteca Eterna', nations: 'Obra de las Naciones',
    heir: 'El Heredero Imposible', encounter: 'Encuentro de semidioses', emperor: 'Emperador de la Humanidad', demigod: 'Aparición de un semidiós', ghost: 'Aparición de un fantasma' };
  const limits = { city: 1600, libraryAge: 300, libraryService: 120, nationsAge: 500, nationsService: 250 };
  const ref = (k, id) => ({ k, id });
  const enabled = s => s.mythology && s.mythology.mode !== 'off';
  const key = (family, subject) => family + '/' + subject;
  const count = (s, k, n = 1) => { const a = s.mythology.stats; a[k] = (a[k] || 0) + n; };
  function index(s) {
    let result = caches.get(s);
    if (result?.root === s.mythology) return result;
    result = { root: s.mythology, titles: new Map(), seats: new Map() };
    for (const row of s.mythology.rows) register(result, row);
    caches.set(s, result);
    return result;
  }
  function register(i, row) {
    i.titles.set(key(row.family, row.subject), row);
    for (const version of row.versions) {
      if (!i.seats.has(version.city)) i.seats.set(version.city, new Set());
      i.seats.get(version.city).add(row);
    }
  }
  P.setMythologyMode = function (mode) {
    if (!['off', 'shadow', 'active'].includes(mode)) throw new RangeError('Modo mitológico inválido');
    if (!this.mythology && mode === 'off') return;
    this.mythology ||= { schema: 1, since: this.year, rows: [], service: {}, stats: {}, candidates: [] };
    this.mythology.mode = mode;
    if (mode === 'active') this.mythology.activated = true;
  };
  P.legendOf = function (id) { return this.mythology?.rows[id]; };
  P.legendRef = function (row) { return { k: 'b', id: row.id, n: row.name }; };
  P.legendsAt = function (city) { return this.mythology ? [...(index(this).seats.get(city) || [])] : []; };

  P.startRareExposure = function () { exposures.set(this, new Map()); };
  P.rareExposure = function (phenomenon, stage) {
    const audit = exposures.get(this);
    if (!audit) return;
    const k = phenomenon + '/' + stage, period = audit.get(k) || {};
    for (const limit of [100, 1000, 5000, 10000, 20000]) {
      if (this.year >= limit) continue;
      period[limit] = (period[limit] || 0) + 1;
    }
    audit.set(k, period);
  };
  P.rareExposureMetrics = function () { return Object.fromEntries([...(exposures.get(this) || [])].map(([k, periods]) => [k, { ...periods }])); };

  function review(s, family, subject, city, reason) {
    const root = s.mythology;
    count(s, family + '/opportunities');
    if (index(s).titles.has(key(family, subject))) { count(s, family + '/alreadyRecognized'); return false; }
    if (reason) { count(s, family + '/rejected/' + reason); return false; }
    count(s, family + '/eligible');
    if (root.candidates.length < 36 || s.year > root.candidates.at(-1).year) {
      root.candidates.push({ year: s.year, family, subject, city });
      if (root.candidates.length > 36) root.candidates.shift();
    }
    return root.mode === 'active';
  }

  const schoolAt = (s, c) => c?.alive && c.school && (!s.institutions?.activated ||
    s.institutionOf(c.school)?.status === 'active');
  function addVersion(s, row, city, stance, via) {
    const document = schoolAt(s, city) ? s.year : null;
    const version = { city: city.id, culture: city.culture, state: city.faction, religion: city.religion,
      since: s.year, lastContact: s.year, stance, via, document, forgotten: null, recovered: null };
    row.versions.push(version);
    row.documented ??= document;
    row.updated = s.year;
    register(index(s), row);
    count(s, 'versions');
    return version;
  }

  function recognize(s, family, subject, city, origin, evidence, facts, participants, existing = null) {
    const root = s.mythology;
    const row = { id: root.rows.length, family, subject, name: names[family] + ' · ' + city.name,
      city: city.id, origin, recognized: s.year, documented: null, updated: s.year,
      state: 'recuerdo local', versions: [], evidence: [...new Set(evidence)].filter(id => Number.isInteger(id) && s.getEvent(id) && !s.getEvent(id).retracted),
      facts, participants: [...participants, ref('c', city.id), ref('f', city.faction), ref('u', city.culture), ref('r', city.religion)],
      nature: existing ? 'sobrenatural' : 'histórica' };
    if (family === 'city' && facts.tier) {
      row.name = facts.tier + ' · ' + city.name;
      row.tiers = [{ name: facts.tier, year: s.year }];
    }
    root.rows.push(row);
    addVersion(s, row, city, existing ? 'memoria local del testimonio' : 'orgullo por la continuidad local', null);
    if (row.documented != null) row.state = 'relato documentado';
    const event = existing || s.log(2, 'cultura', [s.rc(city), ' reconoce ', s.legendRef(row), '.'], facts.reason);
    row.event = event.id;
    event.legendId = row.id;
    event[existing ? 'supernaturalFact' : 'heritageRecognition'] = true;
    s.pinEvent(event.id);
    for (const id of row.evidence) s.pinEvent(id);
    s.historyRecord?.(event, { rule: facts.producer, primary: [s.legendRef(row), ...row.participants],
      causes: row.evidence, conditions: [{ name: 'evidencia observada', value: facts }],
      decision: { mode: 'mitología', legend: row.id, nature: row.nature } });
    count(s, family + '/recognized');
    return row;
  }

  P.mythRejectEncounter = function (subject, city) { review(this, 'encounter', subject, city.id, 'contacto'); };

  P.mythArtifactFound = function (artifact, city, event) {
    if (this.mythology?.mode !== 'active') return;
    for (const family of ['emperor', 'demigod']) {
      const row = index(this).titles.get(key(family, artifact.relicOf ?? artifact.maker));
      if (!row || row.evidence.length >= 24 || row.participants.some(r => r.k === 'a' && r.id === artifact.id)) continue;
      row.participants.push(ref('a', artifact.id));
      row.evidence.push(event.id);
      this.pinEvent(event.id);
      const version = row.versions.find(v => v.city === city.id && v.culture === city.culture);
      if (!version && row.versions.length < 12) {
        addVersion(this, row, city, 'memoria del personaje a partir de una pieza recuperada', null).artifact = artifact.id;
      } else if (version?.forgotten != null) {
        version.forgotten = null;
        version.recovered = this.year;
        version.lastContact = this.year;
        version.artifact = artifact.id;
        count(this, 'recovered');
      }
      row.updated = this.year;
      count(this, 'artifactLinks');
    }
  };

  P.mythSupernatural = function (family, subject, city, event, participants, producer, evidence = [], details = {}) {
    if (!enabled(this) || !city || !event) return;
    if (review(this, family, subject, city.id)) recognize(this, family, subject, city, event.y, evidence,
      { producer, reason: 'Fenómeno confirmado por el productor de la simulación.', ...details }, participants, event);
  };

  const cityRanks = ['Ciudad milenaria', 'Ciudad ancestral', 'Ciudad eterna'];
  P.mythReviewCity = function (city) {
    if (this.renaissance) {
      if (!enabled(this) || !city.alive || city.merged != null || this.year - city.founded < 1000) return;
      const age = this.year - city.founded, owners = [...new Set(city.owners)];
      const institutions = this.institutionsAt(city.id).filter(o => o.status === 'active');
      const works = this.greatWorksAt(city.id).filter(p => PX.GreatWorks.operating(p) &&
        (!PX.GreatWorks.definitions[p.type].valid || PX.GreatWorks.definitions[p.type].valid(this, p, this.factions[city.faction])));
      const monuments = city.wonders.length;
      const kinds = Number(monuments > 0) + Number(institutions.length > 0) + Number(works.length > 0);
      const rank = age >= 4000 && city.level >= 4 && city.pop >= 6000 && owners.length >= 8 && kinds >= 2 ? 2
        : age >= 2400 && city.level >= 3 && city.pop >= 1500 && owners.length >= 4 && kinds >= 1 ? 1
        : city.level >= 2 && city.pop >= 350 && owners.length >= 2 && (kinds || city.level >= 3) ? 0 : -1;
      const old = index(this).titles.get(key('city', city.id));
      if (old) {
        if (this.mythology.mode === 'active' && old.tiers && rank > cityRanks.indexOf(old.tiers.at(-1).name)) {
          old.name = cityRanks[rank] + ' · ' + city.name;
          old.tiers.push({ name: cityRanks[rank], year: this.year, age, population: city.pop, owners: owners.length, kinds });
          old.updated = this.year;
          count(this, 'city/promoted/' + cityRanks[rank]);
        }
        return;
      }
      if (review(this, 'city', city.id, city.id, rank < 0 ? 'continuidad y patrimonio' : null)) {
        recognize(this, 'city', city.id, city, city.founded, [], {
          producer: 'mythology.city', reason: 'Continuidad del asentamiento bajo varias soberanías, con población y patrimonio documentados.',
          tier: cityRanks[rank], years: age, population: city.pop, owners, monuments,
        }, [...owners.map(id => ref('f', id)), ...institutions.map(o => ref('z', o.id)), ...works.map(p => ref('j', p.id))]);
        count(this, 'city/recognized/' + cityRanks[rank]);
      }
      return;
    }
    if (!enabled(this) || !city.alive || city.merged != null || this.year - city.founded < limits.city) return;
    const owners = [...new Set(city.owners || [])];
    const institution = this.institutionsAt?.(city.id).find(record => record.status === 'active');
    const reason = city.level < 3 || city.pop < 1000 ? 'continuidad urbana' : owners.length < 2 ? 'jurisdicción'
      : !city.wonders?.length && !institution && !this.greatWorksAt(city.id).some(p => PX.GreatWorks.operating(p)) ? 'patrimonio' : null;
    if (!review(this, 'city', city.id, city.id, reason)) return;
    recognize(this, 'city', city.id, city, city.founded, [], {
      producer: 'mythology.city', reason: 'El mismo asentamiento mantuvo su identidad y población urbana bajo distintas soberanías y conservó patrimonio.',
      years: this.year - city.founded, population: city.pop, owners, monuments: city.wonders.length,
    }, [...owners.map(id => ref('f', id)), ...(institution ? [ref('z', institution.id)] : [])]);
  };

  P.verifiedDescent = function (heir, ancestor) {
    if (!heir || !ancestor || heir === ancestor) return null;
    const queue = [[heir]], seen = new Set([heir.id]);
    for (let i = 0; i < queue.length && i < 256; i++) {
      const path = queue[i], child = path.at(-1);
      if (path.length > 12 || child.parentKind && child.parentKind !== 'biologico') continue;
      for (const id of [child.father, child.mother]) {
        const parent = this.chars[id];
        if (!parent?.children.includes(child.id) || seen.has(id) || path.some(p => p.id === id)) continue;
        const { first, last } = this.biologicalBirthWindow(parent, null);
        if (child.born < first || child.born > last) continue;
        const next = [...path, parent];
        if (parent === ancestor) return next.map(p => p.id);
        seen.add(id);
        queue.push(next);
      }
    }
    return null;
  };
  P.mythHeirClaim = function (exile, heir, city, chance) {
    if (!this.renaissance || !enabled(this) || !(chance > 0)) return;
    const state = this.factions[exile.fid], ancestor = this.chars[exile.originRuler];
    const descent = !state?.alive && state?.rulers.includes(ancestor?.id) && this.verifiedDescent(heir, ancestor);
    if (!review(this, 'heir', exile.id, city.id, descent ? null : 'filiación verificable')) return;
    recognize(this, 'heir', exile.id, city, exile.y, [exile.departure], {
      producer: 'exileStep.pretension', reason: 'El gobierno en el exilio conserva una pretensión con filiación comprobada y una oportunidad política.',
      descent, dynasty: ancestor.house, state: state.id,
    }, [ref('f', state.id), ref('f', exile.host), ref('h', ancestor.house), ...descent.map(id => ref('p', id))]);
  };
  P.mythHeirOutcome = function (exile, outcome, event) {
    if (!this.renaissance || this.mythology?.mode !== 'active') return;
    const row = index(this).titles.get(key('heir', exile.id));
    if (!row || row.outcome) return;
    row.outcome = { result: outcome, year: this.year, event: event?.id, successor: exile.back ?? null };
    if (this.renaissanceII && outcome === 'restauración') {
      const heir = this.chars[row.facts.descent[0]];
      const home = row.versions[0];
      if (heir && home) {
        home.epithet = { person: heir.id, name: heir.female ? 'la Restauradora' : 'el Restaurador', event: event?.id };
        for (const other of row.versions) if (other.culture !== home.culture && other.state !== home.state) {
          other.epithet = { person: heir.id, name: 'Aspirante de la corte exiliada', event: row.event };
        }
      }
    }
    row.updated = this.year;
    if (event) {
      row.evidence.push(event.id);
      this.pinEvent(event.id);
      this.historyRecord?.(event, { rule: 'exileStep.restauracion', primary: [this.legendRef(row), ref('f', exile.back)],
        causes: [row.event], effects: [{ name: 'restauración de la corona', from: exile.fid, to: exile.back }] });
    }
    count(this, 'heir/' + outcome);
  };

  const ledger = (s, p) => s.mythology.service[p.id] ||= { years: 0, contributors: {}, gaps: 0, lastPulse: null };
  P.mythWorkPaid = function (p, state, amount, purpose) {
    if (!enabled(this)) return;
    const payments = ledger(this, p).contributors[state.id] ||= { construction: 0, maintenance: 0 };
    payments[purpose] += amount;
  };

  P.mythWorkPulse = function (p, city, operational) {
    if (!enabled(this) || p.completed == null) return;
    const m = ledger(this, p);
    if (m.lastPulse === this.year) return;
    const continuous = m.lastPulse === this.year - 5;
    if (continuous && operational && m.operational) m.years += 5;
    if (m.operational && (!operational || !continuous)) m.gaps++;
    m.operational = operational;
    m.lastPulse = this.year;
    if (!operational) return;
    const state = this.factions[city.faction], age = this.year - p.completed;
    const sponsors = Object.keys(m.contributors).map(Number);
    const institution = this.institutionOfId(p.operator);
    if (p.completed === this.year) m.completion = p.lastEvent;
    const evidence = [...new Set([m.completion, ...p.events, p.lastEvent])];
    const facts = { project: p.id, age, years: m.years, gaps: m.gaps, owner: p.owner, observedSince: this.mythology.since };
    if (p.type === 'library' && age >= limits.libraryAge &&
        review(this, 'library', p.id, city.id, m.years < limits.libraryService ? 'servicio' : !institution ? 'operador' : null)) {
      recognize(this, 'library', p.id, city, p.completed, evidence, { ...facts, producer: 'mythology.library',
        reason: 'La biblioteca y su escuela identificada prestaron servicio efectivo durante los intervalos contabilizados.' },
      [ref('j', p.id), ref('z', institution.id), ref('p', p.founder), ref('p', p.location.designer)]);
    }
    if (age >= limits.nationsAge && review(this, 'nations', p.id, city.id, m.years < limits.nationsService ? 'servicio'
      : sponsors.length < 2 ? 'tesoros pagadores' : !p.sovereigntyChanges && !p.owners.length ? 'administración' : null)) {
      recognize(this, 'nations', p.id, city, p.completed, evidence, { ...facts, producer: 'mythology.nations',
        reason: 'Múltiples tesoros pagaron construcción o mantenimiento de una sola obra que sobrevivió a un cambio de autoridad.',
        payments: Object.fromEntries(sponsors.map(id => [id, { ...m.contributors[id] }])),
        changes: p.sovereigntyChanges ?? p.owners.length, construction: p.paid, maintenance: p.upkeepPaid,
      }, [ref('j', p.id), ...sponsors.map(id => ref('f', id)), ref('f', state.id)]);
    }
  };

  function remember(s, row, version, city) {
    const living = city?.alive && city.culture === version.culture;
    const institution = living && !!schoolAt(s, city);
    const artifact = version.artifact == null ? null : s.artifacts?.[version.artifact];
    const exhibited = living && artifact && !artifact.lost && artifact.city === city.id && city.museum;
    const familyHasSeat = row.facts.project != null;
    const ledger = s.mythology.service[row.facts.project];
    const original = city?.id === row.city;
    const visible = original && living && (row.family === 'city' || familyHasSeat && ledger?.operational && s.year - ledger.lastPulse < 10);
    if (institution || visible || exhibited) {
      version.lastContact = s.year;
      if (institution && version.document == null) {
        version.document = s.year;
        row.documented ??= s.year;
        row.updated = s.year;
      }
    }
    if (version.forgotten != null && (exhibited || institution && s.getEvent(row.event)?.parts || visible && version.document != null)) {
      version.recovered = s.year;
      version.forgotten = null;
      row.updated = s.year;
      count(s, 'recovered');
    } else if (version.forgotten == null && (!living || s.year - version.lastContact >= 120)) {
      version.forgotten = s.year;
      row.updated = s.year;
      count(s, 'forgotten');
    }
  }

  P.mythologyStep = function () {
    if (!enabled(this)) return;
    const t = this.phaseProfile ? performance.now() : 0;
    const y = this.year, root = this.mythology;
    for (let id = y % 20; id < this.cities.length; id += 20) this.mythReviewCity(this.cities[id]);
    if (root.mode === 'active' && root.rows.length && y % 10 === 6) {
      const i = index(this);
      for (const row of root.rows) for (const version of row.versions) remember(this, row, version, this.cities[version.city]);
      const incoming = new Map();
      for (const route of this.routes) {
        if (route.dead || route.blocked || !(route.v >= 1) || y - route.since < 10) continue;
        for (const [from, to] of [[route.a, route.b], [route.b, route.a]]) {
          const destination = this.cities[to], source = this.cities[from];
          if (!source?.alive || !destination?.alive || source.culture === destination.culture) continue;
          for (const row of i.seats.get(from) || []) {
            if (!row.versions.some(v => v.city === from && v.culture === source.culture && v.forgotten == null && y - v.since >= 25)) continue;
            const existing = row.versions.find(v => v.city === to && v.culture === destination.culture);
            if (existing) {
              existing.lastContact = y;
              if (existing.forgotten != null) { existing.forgotten = null; existing.recovered = y; row.updated = y; count(this, 'recovered'); }
            } else if (row.versions.length < 12 && !incoming.has(key(row.id, to))) {
              incoming.set(key(row.id, to), { row, destination, via: { key: route.key, from, culture: source.culture, year: y } });
            }
          }
        }
      }
      for (const { row, destination, via } of incoming.values()) if (row.versions.length < 12) {
        addVersion(this, row, destination, destination.culture === this.cities[row.city]?.culture
          ? 'continuidad de la comunidad de origen' : row.family === 'nations' ? 'recuerdo del trabajo compartido entre pueblos'
            : row.nature === 'sobrenatural' ? 'testimonio transmitido por viajeros' : 'relato recibido sobre una comunidad vecina', via);
      }
      for (const row of root.rows) {
        const retained = row.versions.filter(v => v.forgotten == null);
        const state = !retained.length ? 'tradición olvidada' : retained.some(v => v.recovered != null && y - v.recovered < 40) ? 'tradición recuperada'
          : new Set(retained.map(v => v.culture)).size > 1 ? 'leyenda extendida'
          : retained.some(v => v.document != null) ? 'relato documentado' : y - row.recognized >= 25 ? 'tradición oral' : 'recuerdo local';
        if (row.state !== state) { row.state = state; row.updated = y; }
      }
    }
    if (this.phaseProfile) {
      if (!this.phaseProfile.has('mitología (en saga)')) this.phaseProfile.set('mitología (en saga)', []);
      this.phaseProfile.get('mitología (en saga)').push(performance.now() - t);
    }
  };

  P.mythPilgrimage = function (origin, sacred, religion, route, people) {
    if (this.mythology?.mode !== 'active') return;
    for (const row of index(this).seats.get(sacred.id) || []) {
      const testimony = row.versions.find(v => v.city === sacred.id && v.forgotten == null && v.religion === religion.id);
      if (!testimony || testimony.document == null && row.nature !== 'sobrenatural') continue;
      const existing = row.versions.find(v => v.city === origin.id && v.culture === origin.culture);
      if (existing) {
        existing.lastContact = this.year;
        if (existing.forgotten != null) {
          existing.forgotten = null; existing.recovered = this.year; count(this, 'recovered');
        }
      } else if (row.versions.length < 12) {
        addVersion(this, row, origin, 'relato transmitido por peregrinos de la misma fe',
          { kind: 'peregrinación', key: route.key, from: sacred.id, religion: religion.id, people, year: this.year });
      } else continue;
      row.updated = this.year;
      count(this, 'pilgrimageVersions');
    }
  };

  P.mythMuseumVisitors = function (city) {
    if (this.mythology?.mode !== 'active') return 0;
    const local = [...(index(this).seats.get(city.id) || [])].filter(row => row.versions.some(v =>
      v.city === city.id && v.culture === city.culture && v.document != null && v.forgotten == null));
    const visitors = Math.round(city.pop * 0.005 * Math.min(2, local.length));
    if (visitors > 0) count(this, 'museumVisitors', visitors);
    return visitors;
  };
  P.mythologyMetrics = function () {
    const root = this.mythology;
    if (!root) return { mode: 'off' };
    const states = {}, byFamily = {};
    for (const row of root.rows) {
      states[row.state] = (states[row.state] || 0) + 1;
      const sample = byFamily[row.family] ||= [];
      if (sample.length < 4) sample.push(row);
    }
    return { mode: root.mode, stats: { ...root.stats }, states, candidates: root.candidates, samples: root.rows.slice(0, 30), byFamily };
  };
  PX.Mythology = { limits };
  PX.extendSaga('mythology', function () { this.mythologyStep(); });
})();
