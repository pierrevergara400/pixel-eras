/* Indicadores ambientales relativos. El mapa original conserva su topología. */
(() => {
  'use strict';
  const P = PX.Sim.prototype, { clamp, B, USE } = PX;
  const SIZE = 16, PERIOD = 5;
  const forests = new Set([B.FOREST, B.JUNGLE, B.TAIGA]);
  const families = ['soil', 'mines', 'forest', 'climate', 'migration', 'adaptation'];
  const modes = ['off', 'shadow', 'active'];
  const metal = new Set(['hierro', 'cobre']);
  const round = n => Math.round(n * 1000) / 1000;
  const lossy = u => u === USE.FIELD || u === USE.CLEARED || u === USE.URBAN || u === USE.MINE;
  const enabled = s => s.environment && s.environment.mode !== 'off';
  const tally = (s, key, n = 1) => { const stats = s.environment.stats; stats[key] = (stats[key] || 0) + n; };
  const push = (a, row, max) => { a.push(row); if (a.length > max) a.shift(); };
  const ref = (k, id) => ({ k, id });
  const regionID = (w, x, y) => Math.floor(y / SIZE) * Math.ceil(w.W / SIZE) + Math.floor(x / SIZE);

  P.setEnvironmentMode = function (mode, selected = families) {
    if (!modes.includes(mode) || !selected.every(f => families.includes(f))) throw new RangeError('Configuración ambiental inválida');
    if (mode === 'off' && !this.environment) return;
    const survey = !this.environment || this.environment.mode === 'off' && mode !== 'off';
    this.environment ||= { schema: 1, since: this.year, regions: [], mines: new Map(), stats: {}, examples: [], recentCities: new Map() };
    this.environment.mode = mode;
    this.environment.families = [...new Set(selected)];
    if (mode === 'active') this.environment.activated = true;
    if (survey) surveyLand(this);
  };
  P.environmentActive = function (family) { return this.environment?.mode === 'active' && this.environment.families.includes(family); };
  P.environmentAt = function (x, y) {
    return this.environment?.regions[regionID(this.w, x, y)];
  };
  P.environmentRef = function (r) { return { k: 'v', id: r.id, n: `Región ambiental ${r.x + 1}, ${r.y + 1}` }; };
  function surveyLand(s) {
    const w = s.w, e = s.environment, columns = Math.ceil(w.W / SIZE), rows = Math.ceil(w.H / SIZE);
    if (!e.regions.length) for (let id = 0; id < columns * rows; id++) e.regions.push({ id, x: id % columns, y: Math.floor(id / columns),
      land: 0, moist: 0, temperature: 0, river: 0, naturalForest: 0, cover: 0, field: 0, fallow: 0, cleared: 0,
      fertility: 1, degradation: 0, water: 1, rain: 0, heat: 0, updated: s.year, series: [] });
    const initialized = e.regions.some(r => r.land > 0);
    for (const r of e.regions) { r.field = 0; r.fallow = 0; r.cleared = 0; }
    for (let t = 0; t < w.biome.length; t++) {
      if (PX.BIOMES[w.biome[t]].water) continue;
      const r = e.regions[regionID(w, t % w.W, Math.floor(t / w.W))];
      const forest = forests.has(w.biome[t]), use = s.land?.use[t] || USE.WILD;
      if (!initialized) {
        r.land++; r.moist += w.moist[t]; r.temperature += w.temp[t]; r.river += w.river[t] >= 0 ? 1 : 0;
        if (forest) r.naturalForest++;
      }
      r.field += Number(use === USE.FIELD); r.fallow += Number(use === USE.FALLOW);
      r.cleared += Number(forest && lossy(use));
    }
    if (!initialized) for (const r of e.regions) if (r.land) {
      r.moist /= r.land; r.temperature /= r.land; r.river /= r.land;
      r.cover = (r.naturalForest - r.cleared) / r.land;
    }
  }
  P.environmentLandUse = function (tile, from, to) {
    if (!enabled(this) || PX.BIOMES[this.w.biome[tile]].water) return;
    const r = this.environmentAt(tile % this.w.W, Math.floor(tile / this.w.W));
    r.field += Number(to === USE.FIELD) - Number(from === USE.FIELD);
    r.fallow += Number(to === USE.FALLOW) - Number(from === USE.FALLOW);
    if (forests.has(this.w.biome[tile])) r.cleared += Number(lossy(to)) - Number(lossy(from));
  };

  function climate(s, r) {
    if (!s.environment.families.includes('climate')) return;
    const window = Math.floor((s.year + r.id % 9) / 15);
    const rain = (PX.hash2(r.x + window * 91, r.y + window * 61, s.w.seed ^ 1581) - 0.5) * 0.66;
    const heat = (PX.hash2(r.x + window * 37, r.y - window * 29, s.w.seed ^ 8867) - 0.5) * 0.34;
    r.rain += (rain - r.rain) * 0.62; r.heat += (heat - r.heat) * 0.53;
    const exposure = clamp(1.14 - r.moist * 0.5 - r.river * 2, 0.55, 1.14);
    const flooded = (r.floodUntil ?? -1) >= s.year ? 0.08 : 0;
    r.water = clamp(1 + (r.rain - Math.max(0, r.heat) * 0.25) * exposure + flooded, 0.6, 1.35);
  }
  function update(s, r) {
    const before = { fertility: round(r.fertility), cover: round(r.cover), water: round(r.water) };
    climate(s, r);
    const f = s.environment.families;
    const restoration = s.environmentActive('soil') || s.environmentActive('forest') ? s.greatWorksRestoration?.(r) || 0 : 0;
    let forestGain = 0, soilGain = 0;
    if (f.includes('forest')) {
      const target = Math.max(0, (r.naturalForest - r.cleared) / r.land);
      r.cover += clamp(target - r.cover, -0.038, 0.019 * clamp(r.water, 0.7, 1.15));
      if (restoration && s.environmentActive('forest')) {
        forestGain = Math.min(Math.max(0, target - r.cover), 0.022 * restoration * clamp(r.water, 0.7, 1.15));
        r.cover += forestGain;
      }
    }
    if (f.includes('soil')) {
      const natural = r.naturalForest / r.land;
      const erosion = Math.max(0, r.field / r.land - 0.055) * (0.26 + Math.max(0, 0.98 - r.water) * 0.68);
      const runoff = Math.max(0, natural - r.cover) * 0.035;
      const recovery = (0.012 + r.fallow / r.land * 0.20 + r.cover * 0.025) * clamp(r.water, 0.75, 1.1);
      const next = clamp(r.degradation + erosion + runoff - recovery, 0, 0.62);
      soilGain = restoration && s.environmentActive('soil') ? Math.min(next, 0.018 * restoration * clamp(r.water, 0.65, 1.1)) : 0;
      r.degradation = next - soilGain;
      r.fertility = 1 - r.degradation;
    }
    if (soilGain || forestGain) s.greatWorksRestorationEffect(r, soilGain, forestGain);
    r.updated = s.year;
    if ((s.year + r.id) % 50 === 0) push(r.series, { y: s.year, f: Math.round(r.fertility * 1000), w: Math.round(r.water * 1000), b: Math.round(r.cover * 1000) }, 16);
    const stress = r.water < 0.81 || r.fertility < 0.76;
    r.streak = stress ? (r.streak || 0) + 1 : 0;
    if (r.streak >= 2 && !r.crisis) {
      r.crisis = s.year;
      delete r.crisisEvent;
      change(s, r, 'crisis', before, s.environmentActive('climate') || s.environmentActive('soil'));
    } else if (r.crisis && r.water >= 0.9 && r.fertility >= 0.81) {
      tally(s, 'recoveryYears', s.year - r.crisis);
      delete r.crisis;
      change(s, r, 'recovery', before, s.environmentActive('climate') || s.environmentActive('soil'));
    }
  }
  function change(s, r, action, before, applied) {
    tally(s, action);
    const after = { fertility: round(r.fertility), cover: round(r.cover), water: round(r.water) };
    const data = { y: s.year, region: r.id, action, before, after, applied, causes: [] };
    const city = s.cities.find(c => c.alive && regionID(s.w, c.x, c.y) === r.id);
    if (city) data.city = city.id;
    if (applied && city && (r.lastNotice == null || s.year - r.lastNotice >= 35)) {
      const event = s.log(1, 'desastre', [s.environmentRef(r), action === 'crisis' ? ' registra presión ambiental cerca de ' : ' recupera sus condiciones cerca de ', s.rc(city), '.']);
      if (action === 'recovery' && r.crisisEvent != null) data.causes.push(r.crisisEvent);
      if (action === 'crisis') r.crisisEvent = event?.id;
      evidence(s, r, event, 'environment.' + action, data, [ref('c', city.id)]);
      r.lastNotice = s.year;
    }
    push(s.environment.examples, data, 80);
  }
  function evidence(s, r, event, rule, data, others) {
    if (!event) return;
    data.event = event.id;
    s.historyRecord?.(event, { rule, primary: [s.environmentRef(r), ...others], causes: data.causes,
      decision: { mode: 'ambiente', environment: data } });
  }
  P.environmentStep = function () {
    if (!enabled(this)) return;
    for (const r of this.environment.regions) if (r.land && (this.year + r.id) % PERIOD === 0) update(this, r);
  };
  P.environmentDisaster = function (kind, x, y, magnitude, duration, event, city) {
    if (!enabled(this) || x == null || y == null) return;
    const r = this.environmentAt(x, y);
    if (!r) return;
    if (kind === 'flood') r.floodUntil = this.year + duration;
    const data = { y: this.year, region: r.id, action: kind, magnitude, duration, city: city?.id, applied: this.environmentActive('climate'), causes: [] };
    if (event && data.applied) evidence(this, r, event, 'environment.' + kind, data, city ? [ref('c', city.id)] : []);
    else if (event) data.event = event.id;
    tally(this, kind);
    push(this.environment.examples, data, 80);
  };
  P.environmentMine = function (tile, city, nominal) {
    const layer = this.environment;
    const applied = this.environmentActive('mines');
    if (!enabled(this) || !layer.families.includes('mines')) return null;
    const kind = PX.RES[this.w.res[tile]]?.k;
    if (!metal.has(kind)) return null;
    if (this.land?.use[tile] !== USE.MINE || this.land.owner[tile] !== city.id) return applied ? 0 : null;
    let mine = layer.mines.get(tile);
    if (!mine) {
      const initial = 720 + Math.floor(PX.hash2(tile, this.w.seed, 336) * 1440);
      mine = { tile, kind, initial, left: initial, since: this.year };
      layer.mines.set(tile, mine);
    }
    if (mine.sample === this.year) return applied ? (mine.city === city.id ? mine.last : 0) : null;
    const before = mine.left, produced = Math.min(before, nominal);
    mine.left -= produced; mine.sample = this.year; mine.city = city.id; mine.last = produced;
    tally(this, 'metalExtracted', produced);
    if (before > 0 && mine.left === 0) {
      mine.exhausted = this.year;
      tally(this, 'exhausted');
      const r = this.environmentAt(city.x, city.y);
      const region = this.environmentAt(tile % this.w.W, Math.floor(tile / this.w.W)) || r;
      const data = { y: this.year, region: region.id, action: 'exhausted', tile, kind, initial: mine.initial, since: mine.since,
        before, after: 0, city: city.id, state: city.faction, applied, causes: [] };
      if (applied) {
        const event = this.log(1, 'economia', ['Se agota un depósito de ', kind, ' explotado desde ', this.rc(city), ' en ', this.environmentRef(region), '.']);
        evidence(this, region, event, 'environment.extraction', data, [ref('c', city.id), ref('t', tile), ref('f', city.faction)]);
        this.territoryDirty = true;
      }
      push(layer.examples, data, 80);
      const stories = layer.exhaustionStories ||= [];
      if (stories.length < 12) stories.push(data);
    }
    return applied ? produced : null;
  };
  P.environmentCrop = function (city, state, grain) {
    if (!enabled(this)) return grain;
    const r = this.environmentAt(city.x, city.y), e = this.environment;
    const has = family => e.families.includes(family);
    const soil = has('soil') ? r.fertility : 1;
    const climate = has('climate') ? clamp(1 + (r.water - 1) * 0.42 - Math.max(0, Math.abs(r.heat) - 0.07) * 0.21, 0.82, 1.15) : 1;
    const pressure = Math.max(0, 1 - soil * climate);
    const soilUsed = this.environmentActive('soil') ? soil : 1;
    const climateUsed = this.environmentActive('climate') ? climate : 1;
    const technique = has('adaptation') && (state.invs?.riego != null || state.invs?.arado != null);
    const prior = e.recentCities.get(city.id);
    let works = prior?.works;
    const irrigation = this.greatWorksIrrigation?.(city, r) || 0;
    const cost = 32 + city.level * 4;
    if (technique && this.environmentActive('adaptation') && soilUsed * climateUsed <= 0.92 && city.pop >= 160 && city.fields?.length &&
      irrigation === 0 && (!works || works.until < this.year) && state.gold >= cost + 65) {
      state.gold -= cost;
      works = { paid: this.year, until: this.year + 30, method: state.invs?.riego != null ? 'riego' : 'arado', cost, state: state.id };
      tally(this, 'investments'); tally(this, 'investmentCost', cost);
      const data = { y: this.year, region: r.id, action: 'investment', city: city.id, state: state.id, ...works,
        before: round(grain * soilUsed * climateUsed), after: round(grain * (soilUsed * climateUsed + Math.min(0.08, pressure * (works.method === 'riego' ? 0.4 : 0.24)))), applied: true, causes: [] };
      if (this.year - (r.lastInvestmentNotice ?? -999) >= 55) {
        const event = this.log(1, 'economia', [this.rf(state), ' financia mejoras agrícolas en ', this.rc(city), ' para sostener la cosecha de ', this.environmentRef(r), '.']);
        evidence(this, r, event, 'environment.adaptation', data, [ref('c', city.id), ref('f', state.id), { k: 'tech', id: works.method }]);
        r.lastInvestmentNotice = this.year;
        const stories = e.investmentStories ||= [];
        if (stories.length < 16) stories.push(data);
      }
      push(e.examples, data, 80);
    }
    const mitigation = technique ? Math.min(0.08, pressure * (state.invs?.riego != null ? 0.4 : 0.24)) : 0;
    const mitigated = this.environmentActive('adaptation') && works?.until >= this.year && soilUsed * climateUsed < 1 ? mitigation : 0;
    const supplied = Math.min(Math.max(0, 1 - soilUsed * climateUsed), irrigation);
    const multiplier = soilUsed * climateUsed + Math.max(mitigated, supplied);
    if (supplied > mitigated) this.greatWorksCropEffect?.(city, grain * (supplied - mitigated));
    const next = { year: this.year, state: state.id, region: r.id, natural: grain, candidate: grain * (soil * climate + mitigation),
      actual: grain * multiplier, factor: multiplier, loss: Math.max(0, 1 - multiplier), lastMove: prior?.lastMove,
      lastAdaptation: prior?.lastAdaptation, works, food: null };
    if (mitigated > 0) {
      tally(this, 'adaptedCrops'); tally(this, 'savedGrain', grain * mitigated);
      if ((next.lastAdaptation == null || this.year - next.lastAdaptation >= 30) && (e.adaptations || []).length < 20) {
        const sample = { action: 'adaptation', y: this.year, region: r.id, city: city.id, state: state.id,
          method: state.invs?.riego != null ? 'riego' : 'arado', before: round(grain * soilUsed * climateUsed), after: round(next.actual), applied: true, causes: [] };
        (e.adaptations ||= []).push(sample);
        next.lastAdaptation = this.year;
      }
    }
    e.recentCities.set(city.id, next);
    tally(this, 'grainObserved', next.actual);
    return next.actual;
  };
  P.secondaryForestStep = function () {
    if (!this.environmentActive('forest') || !this.land) return;
    const stands = this.secondaryForest ||= new Map();
    const land = this.land, year = this.year;
    for (const [tile, stand] of stands) {
      if (land.use[tile] !== USE.CLEARED || this.cityOf[tile] !== stand.city || !this.cities[stand.city]?.alive) {
        stands.delete(tile);
        continue;
      }
      if (year < stand.mature) continue;
      const city = this.cities[stand.city], region = this.environmentAt(city.x, city.y);
      if (!region || region.water < 0.72) continue;
      this.setUse(tile, USE.WILD, city.id);
      stands.delete(tile);
      tally(this, 'secondaryForestMature');
    }
    for (const city of this.cities) {
      if (!city.alive || city.level < 2 || (Math.floor(year / 5) + city.id) % 5) continue;
      const state = this.factions[city.faction], region = this.environmentAt(city.x, city.y);
      if (state.era < 2 || state.gold < 105 || !region || region.water < 0.78 || !city.eco || city.eco.sat[0] < 0.95) continue;
      // Solo parcelas forestales taladas; ninguna parcela agrícola activa se convierte.
      for (let dy = -3, done = false; dy <= 3 && !done; dy++) for (let dx = -3; dx <= 3; dx++) {
        const x = city.x + dx, y = city.y + dy, tile = y * this.w.W + x;
        if (x < 0 || x >= this.w.W || y < 0 || y >= this.w.H || this.cityOf[tile] !== city.id ||
            land.use[tile] !== USE.CLEARED || !forests.has(this.w.biome[tile]) || stands.has(tile)) continue;
        state.gold -= 5;
        stands.set(tile, { city: city.id, planter: state.id, year, mature: year + 30 });
        tally(this, 'secondaryForestPlanted'); done = true; break;
      }
    }
  };

  P.environmentWood = function (city) {
    if (!this.environmentActive('forest')) return 1;
    const r = this.environmentAt(city.x, city.y), natural = r.naturalForest / Math.max(1, r.land);
    return natural ? clamp(0.7 + 0.3 * r.cover / natural, 0.7, 1) : 1;
  };
  P.environmentAfterMarket = function () {
    if (!enabled(this)) return;
    const layer = this.environment;
    for (const [id, row] of layer.recentCities) {
      const city = this.cities[id];
      if (!city?.alive || row.year !== this.year) { layer.recentCities.delete(id); continue; }
      row.food = city.eco?.sat[0] ?? null;
      if (row.loss >= 0.075) tally(this, 'personObservations', city.pop);
    }
    if (!this.environmentActive('migration')) return;
    for (const [id, row] of layer.recentCities) {
      if (row.loss < 0.075 || row.food >= 0.91 || this.year - (row.lastMove ?? -999) < 20) continue;
      const c = this.cities[id];
      if (c.pop < 160) continue;
      const r = layer.regions[row.region];
      const target = this.citiesNear(c, 19).filter(d => d.alive && d.id !== id && d.land === c.land && d.faction === c.faction &&
        (layer.recentCities.get(d.id)?.food ?? 0) >= 0.95 && (layer.recentCities.get(d.id)?.loss ?? 1) < row.loss - 0.03 &&
        d.pop < d.cap * 0.85).sort((a, b) => Math.hypot(a.x - c.x, a.y - c.y) - Math.hypot(b.x - c.x, b.y - c.y) || a.id - b.id)[0];
      if (!target) continue;
      const before = c.pop;
      const people = this.movePeople(c, target, null, null, Math.min(140, c.pop * 0.06, target.cap * 0.85 - target.pop), 'desplazamiento ambiental');
      if (!(people > 0)) continue;
      row.lastMove = this.year;
      this.notePassage?.('migration', c, target, people);
      tally(this, 'migrations'); tally(this, 'migrants', people);
      const causes = r.crisis && r.crisisEvent != null && this.year - r.crisis <= 30 ? [r.crisisEvent] : [];
      const data = { y: this.year, region: r.id, action: 'migration', from: c.id, to: target.id, state: c.faction,
        people: round(people), before: round(before), after: round(c.pop), food: round(row.food), loss: round(row.loss), applied: true, causes };
      if (people >= 15 && this.year - (r.lastMigrationNotice ?? -999) >= 15) {
        const event = this.log(1, 'cultura', [String(Math.round(people)), ' habitantes de ', this.rc(c), ' se trasladan a ', this.rc(target), ' tras malas cosechas en ', this.environmentRef(r), '.']);
        evidence(this, r, event, 'environment.migration', data, [ref('c', c.id), ref('c', target.id), ref('f', c.faction)]);
        r.lastMigrationNotice = this.year;
      }
      push(layer.examples, data, 80);
      const stories = layer.migrationStories ||= [];
      if (data.event != null && stories.length < 12) stories.push(data);
    }
  };
  P.environmentKnown = function (state) {
    if (!this.environment || this.environment.mode !== 'active') return null;
    let total = 0, weighted = 0, latest = 0;
    for (const id of state.cities) {
      const row = this.environment.recentCities.get(id), c = this.cities[id];
      if (!row || !c?.alive || row.state !== state.id || this.year - row.year > 9) continue;
      weighted += row.loss * c.pop; total += c.pop; latest = Math.max(latest, row.year);
    }
    return total ? { loss: weighted / total, year: latest, source: 'cosecha propia observada' } : null;
  };
  P.environmentCreditExposure = function (house, state) {
    if (this.environment?.mode !== 'active') return null;
    let loss = 0, sites = 0;
    for (const id of new Set([house.seat, ...house.branches])) {
      const row = this.environment.recentCities.get(id);
      if (row?.state !== state.id || this.cities[id]?.faction !== state.id || this.year - row.year > 9) continue;
      loss += row.loss; sites++;
    }
    return sites ? { loss: round(loss / sites), sites } : null;
  };
  P.environmentDecision = function (key) { if (this.environment?.mode === 'active') tally(this, key); };
  P.environmentMetrics = function () {
    if (!this.environment) return { mode: 'off' };
    const env = this.environment, rows = env.regions.filter(r => r.land);
    const mean = key => round(rows.reduce((n, r) => n + r[key], 0) / Math.max(1, rows.length));
    const mines = [...env.mines.values()];
    const decline = rows.slice().sort((a, b) => a.fertility - b.fertility || a.id - b.id).slice(0, 5);
    const rising = rows.filter(r => r.series.length > 2).sort((a, b) => {
      const gain = r => r.fertility - Math.min(...r.series.map(x => x.f / 1000));
      return gain(b) - gain(a) || a.id - b.id;
    }).slice(0, 5);
    const samples = [...env.examples, ...(env.migrationStories || []), ...(env.exhaustionStories || []), ...(env.adaptations || []), ...(env.investmentStories || [])];
    return { mode: env.mode, since: env.since, families: env.families.slice(), regions: rows.length, fertility: mean('fertility'), forest: mean('cover'), water: mean('water'),
      degraded: rows.filter(r => r.fertility < 0.8).length, crises: rows.filter(r => r.crisis).length, anomalies: rows.filter(r => Math.abs(r.rain) >= 0.15).length,
      fertilityDistribution: [0.6, 0.8, 0.95, 1].map(n => rows.filter(r => r.fertility <= n).length),
      deposits: mines.length, reserve: round(mines.reduce((n, m) => n + m.left, 0)), exhausted: mines.filter(m => m.left === 0).length,
      snapshots: rows.reduce((n, r) => n + r.series.length, 0), invalid: rows.filter(r => ![r.fertility, r.cover, r.water].every(Number.isFinite) ||
        r.fertility < 0 || r.fertility > 1 || r.cover < 0 || r.cover > 1 || r.water < 0.6 || r.water > 1.35).length + mines.filter(m => !(m.left >= 0 && m.left <= m.initial)).length,
      sampledRegions: [...new Set([...decline, ...rising])].map(r => ({ id: r.id, years: r.series.slice(), fertility: round(r.fertility), forest: round(r.cover) })),
      stats: { ...env.stats }, episodes: [...new Set(samples)].map(e => ({ ...e, cityName: this.cities[e.city ?? e.from]?.name, targetName: this.cities[e.to]?.name,
        stateName: this.factions[e.state]?.name })) };
  };
  PX.Environment = { size: SIZE, modes, families, metal };
})();
