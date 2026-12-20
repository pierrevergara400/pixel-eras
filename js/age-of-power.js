/* Pixel Eras 1.9.0 · Beyond the Human Age · Capítulo I: The Age of Power. Reglas 12.
   Demografía por grupos de edad, salud pública, energía distribuida, combustible transportado e industria con insumos.
   Las unidades energéticas son abstractas (ue): sirven para comparar fuentes y consumidores dentro del motor. */
(() => {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype, GW = PX.GreatWorks;
  const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
  const round = v => Math.round(v * 1000) / 1000;
  const ref = (k, id) => ({ k, id });
  const add = (o, k, n) => { o[k] = (o[k] || 0) + n; };
  const signal = (sim, producer, outcome, n = 1) => sim.foundationExposure?.(producer, outcome, n);

  // ═════════ grupos de edad
  const AGES = PX.AGE_GROUPS = ['0-4', '5-14', '15-24', '25-44', '45-64', '65+'];
  const WIDTH = [5, 10, 10, 20, 20];
  const MID = [2, 10, 20, 35, 55, 72];
  // Mortalidad anual de referencia con salud nula, reducción máxima atribuible a la salud y efecto de un servicio hospitalario.
  const BASE_Q = [0.1, 0.012, 0.012, 0.0155, 0.031, 0.125];
  const REDUCE = [0.93, 0.88, 0.8, 0.8, 0.66, 0.5];
  const HOSPITAL = [1, 0.6, 0.5, 0.5, 0.7, 0.8];
  const PROFILE = {
    migración: [0.08, 0.12, 0.32, 0.34, 0.10, 0.04],
    epidemias: [1.8, 0.7, 0.6, 0.7, 1.2, 2.4],
    hambruna: [1.9, 0.9, 0.7, 0.7, 1.1, 2.0],
    conflicto: [0.6, 0.6, 1.6, 1.6, 0.9, 0.7],
  };
  const DEATH_KINDS = ['natural', 'epidemias', 'hambruna', 'conflicto'];

  // ═════════ instalaciones (familias de Great Works)
  const ENERGY_TECHS = ['domesticacion', 'molino', 'hierro', 'vapor', 'acero', 'ferrocarril', 'electricidad'];
  const CAP = { watermill: 6, windmill: 4, colliery: 14, steamworks: 16, factory: 0, depot: 120, station: 2,
    oilfield: 16, hydroplant: 34, thermalplant: 44, grid: 1, hospital: 600 };
  const STAFF = { watermill: 4, windmill: 3, colliery: 22, steamworks: 14, factory: 40, depot: 3, station: 8,
    oilfield: 14, hydroplant: 16, thermalplant: 20, grid: 6, hospital: 18 };
  const SECTOR = { colliery: 'mining', oilfield: 'mining', watermill: 'industry', windmill: 'industry', steamworks: 'industry',
    hydroplant: 'industry', thermalplant: 'industry', grid: 'industry', depot: 'trade', station: 'trade', hospital: 'services', factory: null };
  const GENERATORS = new Set(['hydroplant', 'thermalplant']);
  const POWER_TYPES = Object.keys(CAP);
  PX.POWER_FACILITIES = POWER_TYPES;
  const operating = p => GW.operating(p);
  const scale = p => 1 + 0.5 * (p.capacityLevel || 0);

  const layer = sim => sim.powerData ||= {
    schema: 1, since: sim.year, deposits: new Map(), crises: [], interruptions: [], flows: [], highlights: [], series: [],
    ledger: { extracted: { coal: 0, oil: 0, gas: 0 }, consumed: { coal: 0, oil: 0, gas: 0, wood: 0, charcoal: 0, feed: 0 },
      shipped: { coal: 0, oil: 0, gas: 0 }, received: { coal: 0, oil: 0, gas: 0 }, transportLoss: 0, flared: 0, lostStock: 0,
      sold: 0, importCost: 0, generation: 0, delivered: 0, gridLoss: 0, charcoalMade: 0, charcoalWood: 0, refined: 0, refineLoss: 0 },
    stats: {}, demo: { years: [], cumulative: { births: 0, deaths: {} }, estimated: { cities: 0, people: 0 }, current: null, transitions: [] },
    hospitals: { served: 0, averted: 0, firstService: {} },
  };
  const count = (sim, key, n = 1) => add(layer(sim).stats, key, n);
  const demoCurrent = sim => {
    const demo = layer(sim).demo;
    return demo.current ||= { year: sim.year, births: 0, deaths: Object.fromEntries(DEATH_KINDS.map(k => [k, [0, 0, 0, 0, 0, 0]])),
      byGroupBirths: 0, moved: 0, adjusted: { proporcional: 0, llegadas: 0 }, transitLoss: 0, estimated: 0 };
  };

  // ═════════ demografía
  function qFor(health, pressure, cover, effectiveness, out) {
    const effect = Math.pow(health, 1.5);
    for (let i = 0; i < 6; i++) {
      const crowd = 1 + (i === 0 || i === 5 ? 0.8 : 0.4) * pressure;
      out[i] = clamp(BASE_Q[i] * (1 - REDUCE[i] * effect) * crowd * (1 - cover * effectiveness * HOSPITAL[i]), 0.0004, 0.6);
    }
    return out;
  }
  function lifeExpectancy(q) {
    let alive = 1, years = 0;
    for (let i = 0; i < 5; i++) {
      const survive = Math.pow(1 - q[i], WIDTH[i]);
      years += alive * (1 - survive) / q[i];
      alive *= survive;
    }
    return years + alive / q[5] + 0; // la edad media dentro del grupo abierto se aproxima con su riesgo constante
  }
  PX.lifeExpectancy = lifeExpectancy;
  function survivalTo(q, age) {
    let alive = 1, start = 0;
    for (let i = 0; i < 6 && start < age; i++) {
      const span = Math.min(i < 5 ? WIDTH[i] : Infinity, age - start);
      alive *= Math.pow(1 - q[i], span); start += span;
    }
    return alive;
  }
  function structure(pop, q, growth) {
    let alive = 1;
    const weights = [];
    for (let i = 0; i < 5; i++) {
      const survive = Math.pow(1 - q[i], WIDTH[i]);
      weights.push(alive * (1 - survive) / q[i] * Math.exp(-growth * MID[i]));
      alive *= survive;
    }
    weights.push(alive / q[5] * Math.exp(-growth * MID[5]));
    const all = weights.reduce((a, b) => a + b, 0);
    return weights.map(w => pop * w / all);
  }
  const scratch = [0, 0, 0, 0, 0, 0];
  function baselineHealth(sim, city, state) {
    const region = sim.environmentAt?.(city.x, city.y);
    const food = clamp(city.eco?.sat?.[0] ?? 1);
    const water = region?.land ? clamp(region.water * (region.river > 0.02 ? 1 : 0.88)) : sim.w.river[city.i] >= 0 ? 0.92 : 0.8;
    const aqueduct = state.invs?.acueducto ? 0.22 : 0;
    const sanitation = clamp(0.3 + aqueduct + Math.max(0, state.era - 4) * 0.075 - Math.max(0, city.level - 2) * 0.07 * (1 - aqueduct * 3));
    const knowledge = clamp((state.invMed || 0) / 0.75);
    const epidemic = city.plague > 0 ? 1 : 0;
    const index = clamp(0.24 * food + 0.12 * water + 0.26 * sanitation + 0.38 * knowledge - 0.08 * epidemic, 0.02, 1);
    return { food, water, sanitation, knowledge, epidemic, index };
  }
  P.ensureAges = function (city) {
    if (city.ages) return city.ages;
    const state = this.factions[city.faction];
    const health = city.health?.index ?? baselineHealth(this, city, state).index;
    city.ages = structure(city.pop, qFor(health, 0, 0, 0, scratch), 0.008);
    // Estimación: la estructura de un asentamiento sin historial se deriva de las tasas vigentes, no de nacimientos registrados.
    city.agesOrigin = { year: this.year, estimated: true, basis: 'estructura estable con las tasas observadas' };
    const demo = layer(this).demo;
    demo.estimated.cities++; demo.estimated.people += city.pop;
    demoCurrent(this).estimated += city.pop;
    return city.ages;
  };
  P.reconcileAges = function (city) {
    const ages = this.ensureAges(city);
    let sum = 0; for (let i = 0; i < 6; i++) sum += ages[i];
    const diff = city.pop - sum;
    if (Math.abs(diff) <= 1e-9 * Math.max(1, city.pop)) return 0;
    const adjusted = demoCurrent(this).adjusted;
    if (!(city.pop > 0)) { ages.fill(0); adjusted.proporcional += sum; return diff; }
    if (diff < 0 || !(sum > 0)) {
      if (sum > 0) { const f = city.pop / sum; for (let i = 0; i < 6; i++) ages[i] *= f; }
      else { const est = structure(city.pop, qFor(0.4, 0, 0, 0, scratch), 0.008); for (let i = 0; i < 6; i++) ages[i] = est[i]; }
      adjusted.proporcional += Math.abs(diff);
    } else {
      addProfile(ages, diff, PROFILE.migración);
      adjusted.llegadas += diff;
    }
    return diff;
  };
  function addProfile(ages, n, profile) {
    const w = profile.reduce((a, b) => a + b, 0);
    for (let i = 0; i < 6; i++) ages[i] += n * profile[i] / w;
  }
  function takeProfile(ages, n, profile) {
    const taken = [0, 0, 0, 0, 0, 0];
    let left = n;
    for (let pass = 0; pass < 4 && left > 1e-12; pass++) {
      let weight = 0;
      for (let i = 0; i < 6; i++) if (ages[i] > 1e-12) weight += profile[i] * ages[i];
      if (!(weight > 0)) break;
      let used = 0;
      for (let i = 0; i < 6; i++) {
        if (!(ages[i] > 1e-12)) continue;
        const want = left * profile[i] * ages[i] / weight, take = Math.min(ages[i], want);
        ages[i] -= take; taken[i] += take; used += take;
      }
      left -= used;
    }
    return taken;
  }
  P.ageLoss = function (city, n, kind) {
    if (!this.agePower || !(n > 0) || !city?.alive) return;
    this.reconcileAges(city);
    const taken = takeProfile(city.ages, n, PROFILE[kind] || PROFILE.hambruna);
    const row = demoCurrent(this).deaths[kind] || demoCurrent(this).deaths.natural;
    for (let i = 0; i < 6; i++) row[i] += taken[i];
  };
  P.demographyStep = function (city, state, draw) {
    const ages = this.ensureAges(city);
    this.reconcileAges(city);
    const opening = city.pop;
    const health = city.health?.year != null ? city.health : null;
    const H = health?.index ?? baselineHealth(this, city, state).index;
    const pressure = clamp((city.pop / city.cap - 0.82) / 0.18, 0, 3);
    const q = qFor(H, pressure, health?.coverage || 0, health?.effectiveness || 0, scratch);
    // Fecundidad: se parte de la fecundidad de reemplazo que exige la mortalidad vigente y se añade el crecimiento que
    // permiten la era, la estabilidad, la alimentación y la presión sobre la capacidad. Al bajar la mortalidad baja también
    // la fecundidad necesaria: la transición demográfica surge de las condiciones observadas, no de una fecha.
    const food = clamp(city.eco?.sat?.[0] ?? 1);
    const survival = Math.pow(1 - q[0], 5);
    const pull = clamp((survival - 0.8) / 0.15);
    const labor = city.labor;
    const industry = labor?.workforce ? clamp(labor.industry / labor.workforce * 4) : 0;
    const social = clamp(0.3 * clamp(city.level / 5) + 0.25 * (city.school ? 1 : 0) + 0.25 * industry + 0.2 * clamp((state.era - 5) / 3));
    const replacement = 2.05 / survivalTo(q, 27);
    const era = PX.ERAS[state.era];
    // 1,12 compensa el retardo de la estructura por edades frente al crecimiento logístico instantáneo de reglas 11.
    let growth = 1.12 * era.growth * (0.5 + 0.8 * clamp(city.stability ?? 0.5)) * (state.golden > 0 ? 1.4 : 1) * (1 - city.pop / city.cap);
    if (growth > 0) growth *= 1 - 0.7 * pull * social;
    growth -= 0.012 * (1 - food);
    const tfr = clamp(replacement * Math.exp(growth * 27) * (1 + draw * 0.1), 1.1, 8.5);
    const births = 0.5 * (ages[2] * tfr * 0.40 / 10 + ages[3] * tfr * 0.60 / 20);
    const current = demoCurrent(this), natural = current.deaths.natural;
    let deaths = 0, moving = 0;
    for (let i = 0; i < 6; i++) {
      const d = ages[i] * q[i];
      natural[i] += d; deaths += d;
      const alive = ages[i] - d;
      const out = i < 5 ? alive / WIDTH[i] : 0;
      ages[i] = alive - out + moving;
      moving = out;
    }
    ages[0] += births;
    city.pop = opening + births - deaths;
    let sum = 0; for (let i = 0; i < 6; i++) sum += ages[i];
    if (sum > 0 && city.pop > 0) { const f = city.pop / sum; for (let i = 0; i < 6; i++) ages[i] *= f; }
    current.births += births;
    // La esperanza de vida estimada se recalcula con cada pulso económico; entre pulsos se conserva la última estimación.
    const e0 = city.vital?.e0 == null || this.year % 5 === 0 ? round(lifeExpectancy(q)) : city.vital.e0;
    city.vital = { year: this.year, births: round(births), deaths: round(deaths), tfr: round(tfr), q0: round(q[0]),
      e0, health: round(H), pressure: round(pressure) };
    this.populationChange('nacimientos', births);
    this.populationChange('defunciones', -deaths);
    return births - deaths;
  };
  P.transferAges = function (from, to, n) {
    if (!(n > 0)) return;
    const taken = takeProfile(from.ages, n, PROFILE.migración);
    const ages = this.ensureAges(to);
    for (let i = 0; i < 6; i++) ages[i] += taken[i];
    demoCurrent(this).moved += n;
  };
  const movePeople = P.movePeople;
  P.movePeople = function (from, to, ...rest) {
    if (!this.agePower || !from?.alive || !to?.alive || from === to) return movePeople.call(this, from, to, ...rest);
    this.reconcileAges(from); this.reconcileAges(to);
    const moved = movePeople.call(this, from, to, ...rest);
    if (moved > 0) this.transferAges(from, to, moved);
    return moved;
  };
  const mergeCity = P.mergeCity;
  P.mergeCity = function (big, small) {
    if (!this.agePower || !big?.alive || !small?.alive) return mergeCity.call(this, big, small);
    this.reconcileAges(big); this.reconcileAges(small);
    const incoming = small.ages.slice();
    const merged = mergeCity.call(this, big, small);
    if (merged) { for (let i = 0; i < 6; i++) big.ages[i] += incoming[i]; small.ages.fill(0); demoCurrent(this).moved += total(incoming); }
    return merged;
  };
  const total = list => { let t = 0; for (const n of list) t += n; return t; };
  const colonize = P.tryColonize;
  P.tryColonize = function (city, state) {
    if (!this.agePower) return colonize.call(this, city, state);
    const before = this.voyages.length;
    this.reconcileAges(city);
    const result = colonize.call(this, city, state);
    if (this.voyages.length > before) {
      const voyage = this.voyages[this.voyages.length - 1];
      voyage.ages = takeProfile(city.ages, voyage.settlers, PROFILE.migración);
    }
    return result;
  };
  const settle = P.settle;
  P.settle = function (voyage) {
    if (!this.agePower || !voyage.ages) return settle.call(this, voyage);
    const origin = this.cities[voyage.from], cities = this.cities.length;
    const before = origin?.alive ? origin.pop : null;
    if (origin?.alive) this.reconcileAges(origin);
    const result = settle.call(this, voyage);
    const carried = total(voyage.ages);
    if (this.cities.length > cities) {
      const city = this.cities[this.cities.length - 1];
      const f = carried > 0 ? city.pop / carried : 0;
      city.ages = voyage.ages.map(n => n * f);
      city.agesOrigin = { year: this.year, estimated: false, basis: 'colonos con estructura registrada', from: voyage.from };
    } else if (origin?.alive && origin.pop > before) {
      const back = origin.pop - before, f = carried > 0 ? back / carried : 0;
      for (let i = 0; i < 6; i++) origin.ages[i] += voyage.ages[i] * f;
      demoCurrent(this).transitLoss += Math.max(0, carried - back);
    } else demoCurrent(this).transitLoss += carried;
    return result;
  };

  // Autoridad de población: residentes, en tránsito y nómadas con nacimientos y defunciones diferenciados.
  // Los desplazados se cuentan recorriendo las diásporas; es costoso, así que la contabilidad anual lo muestrea cada diez años.
  P.populationAuthority = function (countDisplaced = true) {
    const residents = this.worldPop();
    let transit = 0; for (const v of this.voyages) if (v.kind === 'colonos') transit += v.settlers;
    let nomads = 0; for (const n of this.ppl?.nomads || []) if (n.alive) nomads += n.pop;
    let displaced = countDisplaced ? 0 : null;
    if (countDisplaced) for (const city of this.cities) if (city.alive) for (const row of city.diasporas || []) {
      if (row.kind && row.kind !== 'mercantil' && row.kind !== 'retorno') displaced += Math.max(0, row.arrived - row.returned);
    }
    return { residents, transit, nomads, displaced: displaced == null ? null : Math.min(displaced, residents), absent: 0 };
  };
  P.demographyYear = function () {
    const data = layer(this), demo = data.demo, current = demoCurrent(this);
    for (const city of this.cities) if (city.alive) this.reconcileAges(city);
    const census = this.finalFoundationsData?.years.at(-1);
    const sampled = this.year % 10 === 0 || demo.displaced == null;
    const authority = this.populationAuthority(sampled);
    if (sampled) demo.displaced = { year: this.year, people: authority.displaced };
    const ages = [0, 0, 0, 0, 0, 0];
    for (const city of this.cities) if (city.alive && city.ages) for (let i = 0; i < 6; i++) ages[i] += city.ages[i];
    const deaths = Object.fromEntries(DEATH_KINDS.map(k => [k, round(total(current.deaths[k]))]));
    const previous = demo.last;
    const closing = authority.residents + authority.transit + authority.nomads;
    const changes = census?.year === this.year ? census.changes : {};
    const attributed = Object.values(changes).reduce((a, b) => a + b, 0);
    const row = { year: this.year, opening: previous?.closing ?? null, closing: round(closing), residents: round(authority.residents),
      transit: round(authority.transit), nomads: round(authority.nomads), displaced: round(demo.displaced.people), displacedYear: demo.displaced.year, births: round(current.births),
      deaths, transitLoss: round(current.transitLoss), moved: round(current.moved), adjusted: { ...current.adjusted },
      estimated: round(current.estimated), residentChanges: round(attributed), unattributed: round(changes.unattributed || 0),
      ages: ages.map(round) };
    demo.last = row;
    demo.cumulative.births += current.births;
    for (const k of DEATH_KINDS) add(demo.cumulative.deaths, k, total(current.deaths[k]));
    add(demo.cumulative, 'transitLoss', current.transitLoss);
    demo.years.push(row);
    if (demo.years.length > 60) demo.years.shift();
    if (this.year % 10 === 0) {
      const q = worldRates(this);
      data.series.push({ y: this.year, pop: Math.round(closing), b: round(current.births), d: round(total(Object.values(deaths))),
        e0: round(q.e0), tfr: round(q.tfr), young: round((ages[0] + ages[1]) / (total(ages) || 1)),
        old: round(ages[5] / (total(ages) || 1)), energy: round(data.lastPulse?.production || 0), used: round(data.lastPulse?.used || 0) });
      if (data.series.length > 1200) data.series.splice(0, data.series.length - 1200);
    }
    demo.current = null;
  };
  function worldRates(sim) {
    let pop = 0, tfr = 0, e0 = 0, deaths = 0, age = 0;
    for (const city of sim.cities) if (city.alive && city.vital?.year === sim.year) {
      pop += city.pop; tfr += city.vital.tfr * city.pop; e0 += city.vital.e0 * city.pop;
    }
    const demo = layer(sim).demo.current;
    if (demo) for (const k of DEATH_KINDS) for (let i = 0; i < 6; i++) { deaths += demo.deaths[k][i]; age += demo.deaths[k][i] * MID[i]; }
    return { tfr: pop ? tfr / pop : 0, e0: pop ? e0 / pop : 0, meanDeathAge: deaths ? age / deaths : null };
  }
  P.demographicRates = function () { return worldRates(this); };

  // ═════════ salud pública y hospitales
  P.powerHealth = function (city, state, facilities) {
    const base = baselineHealth(this, city, state);
    const hospital = facilities?.get('hospital');
    let capacity = 0, served = 0, staffing = 0, effectiveness = 0, energy = 1;
    if (hospital && operating(hospital) && city.alive) {
      capacity = CAP.hospital * scale(hospital) * (state.era >= 7 ? 1.6 : 1) * hospital.condition;
      staffing = hospital.staffing ?? 0;
      if (state.era >= 8) energy = 0.7 + 0.3 * clamp(city.eco?.energy?.hospitalRatio ?? 1);
      served = Math.min(city.pop, capacity * staffing * energy);
      effectiveness = clamp(0.08 + 0.5 * (state.invMed || 0), 0, 0.5);
      hospital.lastService = this.year;
      hospital.served = round(served);
      if (served > 0 && hospital.firstService == null) this.hospitalService(hospital, city, served, effectiveness);
    }
    const coverage = city.pop > 0 ? served / city.pop : 0;
    city.health = { year: this.year, ...Object.fromEntries(Object.entries(base).map(([k, v]) => [k, round(v)])),
      capacity: round(capacity), served: round(served), coverage: round(coverage), staffing: round(staffing),
      effectiveness: round(effectiveness), energy: round(energy) };
    if (hospital && coverage < 0.5 && operating(hospital)) signal(this, 'sanidad', 'capacidad insuficiente');
    if (served > 0) {
      const q = qFor(base.index, 0, 0, 0, [0, 0, 0, 0, 0, 0]), treated = qFor(base.index, 0, coverage, effectiveness, [0, 0, 0, 0, 0, 0]);
      let averted = 0; for (let i = 0; i < 6; i++) averted += (city.ages?.[i] || 0) * (q[i] - treated[i]) * 5;
      layer(this).hospitals.averted += averted;
      layer(this).hospitals.served += served;
      if (hospital) hospital.averted = round((hospital.averted || 0) + averted);
    }
    return city.health;
  };
  P.hospitalService = function (hospital, city, served, effectiveness) {
    hospital.firstService = this.year;
    const event = this.log(1, 'economia', [this.greatWorkRef(hospital), ' atiende a unas ', PX.fmtNum(Math.round(served)), ' personas de ', this.rc(city), '.'],
      'El servicio comprobado reduce la mortalidad de la población cubierta en proporción a su capacidad, personal y conocimiento médico.');
    this.historyRecord?.(event, { rule: 'power.hospitalService', causes: hospital.events.length ? [hospital.events.at(-1)] : [],
      primary: [this.greatWorkRef(hospital), ref('c', city.id), ref('f', city.faction)],
      effects: [{ name: 'población cubierta', value: round(served) }, { name: 'eficacia', value: round(effectiveness) }] });
    layer(this).hospitals.firstService[hospital.id] = event.id;
  };

  // ═════════ trabajo
  const laborPopulation = P.laborPopulation;
  P.laborPopulation = function (city, state) {
    if (!this.agePower) return laborPopulation.call(this, city, state);
    this.reconcileAges(city);
    const ages = city.ages, sum = total(ages) || 1;
    const residents = Math.max(0, Math.floor(city.pop));
    const children = Math.floor(residents * (ages[0] + ages[1]) / sum);
    const elders = Math.min(residents - children, Math.floor(residents * ages[5] / sum));
    const workingAge = residents - children - elders;
    const H = city.health?.index ?? 0.5;
    const participation = 0.72 + 0.09 * H;
    const elderWork = state.era >= 7 ? 0.06 : 0.22;
    const workforce = Math.min(residents, Math.floor(workingAge * participation + elders * elderWork));
    city.laborPopulation = { year: this.year, residents, children, workingAge, elders, workforce,
      participation: round(participation), estimated: !!city.agesOrigin?.estimated };
    return workforce;
  };
  // Tareas agregadas: una representación neutral para futuras sustituciones técnicas.
  P.laborTasks = function (city) {
    const l = city?.labor;
    if (!l) return null;
    const facility = l.facility || {};
    return { manual: l.agriculture + l.mining - (facility.mining || 0) + l.constructionReserve, mechanical: l.industry - (facility.industry || 0),
      energy: (facility.industry || 0) + (facility.mining || 0), logistics: l.trade, clerical: l.administration,
      care: l.services, intellectual: l.scholarship };
  };
  function staffing(sim, city, facilities) {
    const labor = city.labor;
    if (!labor) return;
    const used = { mining: 0, industry: 0, trade: 0, services: 0 };
    for (const p of facilities.values()) {
      const need = Math.ceil(STAFF[p.type] * scale(p));
      const sector = SECTOR[p.type];
      if (!operating(p)) { p.staffing = 0; p.staff = 0; continue; }
      if (!sector) { p.staff = Math.min(need, labor.industry); p.staffing = round(need ? p.staff / need : 1); continue; }
      const free = Math.max(0, labor[sector] - used[sector]);
      const assigned = Math.min(need, free);
      used[sector] += assigned;
      p.staff = assigned;
      p.staffing = round(need ? assigned / need : 1);
      if (p.staffing < 1) signal(sim, 'personal de instalaciones', p.type + ' incompleto');
    }
    labor.facility = used;
  }

  // ═════════ reservas
  const hashFraction = (sim, tile, salt) => PX.hash2(tile % sim.w.W, Math.floor(tile / sim.w.W), (sim.w.seed | 0) + salt);
  function deposit(sim, tile, kind) {
    const deposits = layer(sim).deposits;
    let row = deposits.get(tile);
    if (!row) {
      const potential = kind === 'carbon' ? Math.round(300 + 900 * hashFraction(sim, tile, 611)) : Math.round(400 + 1100 * hashFraction(sim, tile, 977));
      row = { tile, kind, potential, left: potential, extracted: 0, known: null, knownBy: null, gas: kind === 'petroleo' ? Math.round(potential * 0.35) : 0,
        gasExtracted: 0, exhausted: null };
      deposits.set(tile, row);
    }
    return row;
  }
  // Fracción del potencial geológico que la técnica disponible permite explotar.
  function access(row, state) {
    if (row.kind === 'carbon') return state.invs?.vapor ? 1 : state.era >= 5 && state.invs?.hierro ? 0.35 : 0;
    return state.invs?.acero && state.era >= 7 ? 1 : 0;
  }
  const accessible = (row, state) => Math.max(0, row.left - row.potential * (1 - access(row, state)));
  P.powerDepositTile = function (tile, city, kind) {
    const buffer = this._powerTiles ||= new Map();
    let list = buffer.get(city);
    if (!list) buffer.set(city, list = []);
    list.push(tile);
    const row = deposit(this, tile, kind), state = this.factions[this.cities[city].faction];
    if (row.known == null && state && state.era >= (kind === 'carbon' ? 5 : 7)) { row.known = this.year; row.knownBy = state.id; }
  };
  const storage = (city, facilities) => {
    const depot = facilities.get('depot');
    return 20 + (depot && operating(depot) ? CAP.depot * scale(depot) * depot.condition * clamp(depot.staffing ?? 1) : 0);
  };
  const stock = city => city.fuel ||= { coal: 0, oil: 0, gas: 0 };
  const stored = fuel => fuel.coal + fuel.oil + fuel.gas;

  function extract(sim, city, state, facilities, tiles) {
    const fuel = stock(city), ledger = layer(sim).ledger, works = sim.greatWorks?.mode === 'active';
    const space = () => Math.max(0, storage(city, facilities) - stored(fuel));
    const run = (kind, capacity) => {
      let left = Math.min(capacity, space()), got = 0;
      for (const tile of tiles) {
        if (left <= 1e-9) break;
        const row = layer(sim).deposits.get(tile);
        if (row?.kind !== kind || row.known == null) continue;
        const take = Math.min(left, accessible(row, state));
        if (!(take > 0)) continue;
        row.left -= take; row.extracted += take; left -= take; got += take;
        if (row.left <= 1e-9 && row.exhausted == null) {
          row.left = 0; row.exhausted = sim.year;
          depletion(sim, row, city, state);
        }
        if (kind === 'petroleo' && state.invs?.electricidad && row.gas > 0) {
          const gas = Math.min(row.gas, take * 0.3, space());
          row.gas -= gas; row.gasExtracted += gas; fuel.gas += gas; ledger.extracted.gas += gas;
        }
      }
      return got;
    };
    const colliery = facilities.get('colliery'), oilfield = facilities.get('oilfield');
    const mines = tiles.filter(t => layer(sim).deposits.get(t)?.kind === 'carbon').length;
    const coalCap = colliery ? (operating(colliery) ? CAP.colliery * scale(colliery) * colliery.condition * (colliery.staffing ?? 0) : 0)
      : !works && mines && state.invs?.hierro && state.era >= 5 ? 3 * mines * sim.laborEffect(city, 'mining') : 0;
    const oilCap = oilfield ? (operating(oilfield) ? CAP.oilfield * scale(oilfield) * oilfield.condition * (oilfield.staffing ?? 0) : 0)
      : !works && state.invs?.acero && state.era >= 7 ? 3 * tiles.filter(t => layer(sim).deposits.get(t)?.kind === 'petroleo').length : 0;
    const coal = coalCap > 0 ? run('carbon', coalCap) : 0;
    const oil = oilCap > 0 ? run('petroleo', oilCap) : 0;
    fuel.coal += coal; fuel.oil += oil;
    ledger.extracted.coal += coal; ledger.extracted.oil += oil;
    if (colliery) colliery.output = round(coal);
    if (oilfield) oilfield.output = round(oil);
    city.extraction = { year: sim.year, coal: round(coal), oil: round(oil), capacity: { coal: round(coalCap), oil: round(oilCap) } };
  }
  function depletion(sim, row, city, state) {
    const name = row.kind === 'carbon' ? 'carbón' : 'petróleo';
    const event = sim.log(2, 'economia', ['Se agota un yacimiento de ', name, ' explotado por ', sim.rc(city), '.'],
      'La extracción acumulada alcanzó el potencial geológico del depósito.');
    sim.historyRecord?.(event, { rule: 'power.depletion', primary: [ref('c', city.id), ref('f', state.id), ref('t', row.tile)],
      effects: [{ name: 'extraído', value: round(row.extracted) }] });
    row.event = event.id;
    (state.powerCauses ||= []).push({ year: sim.year, kind: 'agotamiento', event: event.id });
    count(sim, 'depletions');
  }

  // ═════════ necesidades y transporte de combustible
  function needs(city, facilities, state) {
    const e = city.eco?.energy;
    const mech = e?.mechDemand || 0, heat = e?.heatDemand || 0;
    let coal = 0, oil = 0;
    const steam = facilities.get('steamworks');
    if (steam && operating(steam)) coal += Math.min(mech, CAP.steamworks * scale(steam)) / 0.55;
    if (state.era >= 5 && state.invs?.hierro) coal += heat * 0.5 / 0.8;
    const thermal = facilities.get('thermalplant');
    if (thermal && operating(thermal)) coal += (thermal.generated || CAP.thermalplant * scale(thermal) * 0.5) / 0.38;
    if (state.era >= 8 && state.invs?.electricidad) oil += mech * 0.3 / 0.54;
    return { coal, oil };
  }
  function ship(sim, byState, facilitiesOf) {
    const data = layer(sim), ledger = data.ledger, flows = [];
    const links = new Map();
    for (const route of sim.routes) {
      if (route.dead || route.blocked || !(route.v >= 1)) continue;
      for (const id of [route.a, route.b]) { if (!links.has(id)) links.set(id, []); links.get(id).push(route); }
    }
    const plans = new Map();
    for (const [, cities] of byState) for (const city of cities) {
      const facilities = facilitiesOf(city.id), state = sim.factions[city.faction], need = needs(city, facilities, state);
      const fuel = stock(city);
      plans.set(city.id, { need, surplus: { coal: Math.max(0, fuel.coal - need.coal), oil: Math.max(0, fuel.oil - need.oil) } });
    }
    const station = id => { const p = facilitiesOf(id).get('station'); return p && operating(p) ? CAP.station * p.condition : 1; };
    for (const [, cities] of byState) for (const city of cities) {
      const plan = plans.get(city.id), fuel = stock(city), state = sim.factions[city.faction];
      const used = {};
      for (const kind of ['coal', 'oil']) {
        let shortage = plan.need[kind] - fuel[kind];
        if (shortage <= 0.5) continue;
        const routes = (links.get(city.id) || []).slice().sort((a, b) => b.v - a.v || a.key - b.key);
        for (const route of routes) {
          if (shortage <= 1e-9) break;
          const source = sim.cities[route.a === city.id ? route.b : route.a];
          const sourcePlan = source && plans.get(source.id), owner = source && sim.factions[source.faction];
          if (!source?.alive || !sourcePlan || sourcePlan.surplus[kind] <= 1e-9 || !owner?.alive) continue;
          if (owner.id !== state.id && sim.peekRel(owner.id, state.id)?.st === 'guerra') continue;
          const factor = Math.max(station(city.id), station(source.id));
          const loss = (route.sea ? 0.04 : 0.07) / factor;
          let shipped = Math.min(shortage / (1 - loss), sourcePlan.surplus[kind], route.v * 4 * factor);
          const unit = kind === 'coal' ? 1.4 : 2.4;
          const premium = 1 + clamp(1 - (state.power?.ratio ?? 1), 0, 0.8);
          if (owner.id !== state.id) shipped = Math.min(shipped, Math.max(0, (state.gold - 30) / (unit * premium)));
          if (!(shipped > 1e-9)) continue;
          const received = shipped * (1 - loss), price = owner.id !== state.id ? shipped * unit * premium : 0;
          sourcePlan.surplus[kind] -= shipped;
          stock(source)[kind] -= shipped; fuel[kind] += received;
          state.gold -= price; owner.gold += price;
          ledger.shipped[kind] += shipped; ledger.received[kind] += received; ledger.transportLoss += shipped - received;
          ledger.sold += owner.id !== state.id ? shipped : 0; ledger.importCost += price;
          shortage -= received;
          (used[kind] ||= []).includes(route.key) || used[kind].push(route.key);
          flows.push({ kind, from: source.id, to: city.id, route: route.key, shipped: round(shipped), received: round(received), cost: round(price),
            states: [owner.id, state.id] });
          (state.powerImports ||= { year: sim.year, received: 0, cost: 0 });
          if (state.powerImports.year !== sim.year) state.powerImports = { year: sim.year, received: 0, cost: 0 };
          if (owner.id !== state.id) { state.powerImports.received += received; state.powerImports.cost += price; }
        }
        if (shortage > 2) interruption(sim, city, state, kind, shortage, links);
      }
      // Rutas usadas por combustible: una interrupción solo se atribuye al combustible que llegaba por la ruta perdida.
      if (Object.keys(used).length) city.fuelRoutes = used; else delete city.fuelRoutes;
    }
    data.flows = flows.slice(0, 160);
    return flows;
  }
  function interruption(sim, city, state, kind, shortage, links) {
    const previous = city.fuelRoutes?.[kind] || [];
    if (!previous.length) return;
    const lost = previous.filter(key => !(links.get(city.id) || []).some(route => route.key === key));
    if (!lost.length) return;
    const data = layer(sim);
    const route = sim.routes.find(rt => rt.key === lost[0]);
    const war = route?.blocked ? sim.wars.find(w => w.active && [route.a, route.b].some(id => {
      const owner = sim.cities[id]?.faction;
      return (w.att.includes(owner) || w.def.includes(owner));
    })) : null;
    const cause = !route || route.dead ? 'ruta perdida' : route.blocked ? 'guerra' : 'ruta degradada';
    const recent = data.interruptions.findLast(row => row.city === city.id);
    if (recent && sim.year - recent.year < 15) return;
    const event = sim.log(1, 'economia', [sim.rc(city), ' pierde el abastecimiento de ', kind === 'coal' ? 'carbón' : 'petróleo', ' que llegaba por una ruta comercial.'],
      cause === 'guerra' ? 'La guerra bloqueó el corredor por el que llegaba el combustible.' : 'El corredor que transportaba combustible dejó de operar.');
    sim.historyRecord?.(event, { rule: 'power.interruption', primary: [ref('c', city.id), ref('f', state.id), ...(war ? [ref('w', war.id)] : [])],
      effects: [{ name: 'déficit', value: round(shortage) }] });
    data.interruptions.push({ year: sim.year, city: city.id, state: state.id, kind, routes: lost, cause, shortage: round(shortage), event: event.id, war: war?.id ?? null });
    if (data.interruptions.length > 200) data.interruptions.shift();
    (state.powerCauses ||= []).push({ year: sim.year, kind: 'interrupción', event: event.id });
    count(sim, 'interruptions');
  }

  // ═════════ demanda y fuentes
  P.powerCity = function (city, state, facilities) {
    facilities ||= (this._powerFacilities ||= facilityIndex(this))(city.id);
    const e = city.eco, p = e.p, n = e.n;
    const factory = facilities.get('factory');
    const industrial = n[4] > 0 ? n[4] / 3 * (factory && operating(factory) ? 1.3 : 1) : 0;
    const hospital = facilities.get('hospital');
    const electric = state.era >= 8 ? Math.pow(Math.max(1, city.pop), 0.8) * 0.004 + (hospital && operating(hospital) ? 0.6 * scale(hospital) : 0) : 0;
    const mech = industrial * 0.6, heat = industrial - mech; // complemento exacto: mecánica + calor = demanda
    const sources = {};
    const put = (k, input, output) => { if (output > 0 || input > 0) { const s = sources[k] ||= [0, 0]; s[0] += input; s[1] += output; } };
    let remMech = mech;
    // fuentes sin combustible: trabajo humano, tracción animal, agua y viento
    const human = Math.min(remMech, (city.labor?.industry || 0) * 0.035);
    put('humana', human, human); remMech -= human;
    if (remMech > 0 && state.invs?.domesticacion && (this.hasRes(state, 'ganado') || this.hasRes(state, 'caballos'))) {
      const animal = Math.min(remMech, mech * 0.15, city.pop * 0.0015, Math.max(0, p[0] - n[0]) * 0.6);
      if (animal > 0) { p[0] -= animal * 0.6; layer(this).ledger.consumed.feed += animal * 0.6; put('animal', animal / 0.45, animal); remMech -= animal; }
    }
    const region = this.environmentAt?.(city.x, city.y);
    const mill = facilities.get('watermill');
    const works = this.greatWorks?.mode === 'active';
    let hydraulicCap = 0;
    if (mill && operating(mill)) hydraulicCap = CAP.watermill * scale(mill) * mill.condition * (mill.staffing ?? 0) * clamp(region?.water ?? 1, 0.4, 1.2);
    else if (!works && state.invs?.molino && (region?.river > 0.02 || this.w.river[city.i] >= 0)) hydraulicCap = mech * 0.25;
    const hydraulic = Math.min(remMech, hydraulicCap);
    put('hidráulica', hydraulic / 0.9, hydraulic); remMech -= hydraulic;
    if (mill) mill.output = round(hydraulic);
    const windmill = facilities.get('windmill');
    if (windmill && operating(windmill)) {
      const factor = city.coastal ? 0.9 : [PX.B.GRASS, PX.B.PLAINS, PX.B.BEACH, PX.B.HILLS, PX.B.SAVANNA, PX.B.TUNDRA].includes(this.w.biome[city.i]) ? 0.75 : 0.5;
      const wind = Math.min(remMech, CAP.windmill * scale(windmill) * windmill.condition * (windmill.staffing ?? 0) * factor);
      put('eólica', wind / 0.9, wind); remMech -= wind; windmill.output = round(wind);
    }
    city._power = { industrial, mech, heat, electric, remMech, remHeat: heat, sources, elecMech: 0, elecOther: 0, request: 0 };
  };
  function dispatch(sim, city, state, facilities) {
    const w = city._power, e = city.eco, p = e.p, n = e.n, fuel = stock(city), ledger = layer(sim).ledger;
    const put = (k, input, output) => { if (output > 0 || input > 0) { const s = w.sources[k] ||= [0, 0]; s[0] += input; s[1] += output; } };
    // electricidad asignada por la red del Estado
    const elecMech = Math.min(w.remMech, w.elecMech);
    put('eléctrica', elecMech, elecMech); w.remMech -= elecMech;
    const steam = facilities.get('steamworks');
    const works = sim.greatWorks?.mode === 'active';
    const steamCap = steam && operating(steam) ? CAP.steamworks * scale(steam) * steam.condition * (steam.staffing ?? 0)
      : !works && state.invs?.vapor && state.era >= 6 ? w.mech * 0.5 : 0;
    const steamOut = Math.min(w.remMech, steamCap, fuel.coal * 0.55);
    if (steamOut > 0) { fuel.coal -= steamOut / 0.55; ledger.consumed.coal += steamOut / 0.55; put('carbón', steamOut / 0.55, steamOut); w.remMech -= steamOut; }
    if (steam) steam.output = round(steamOut);
    if (w.remMech > 0 && state.era >= 8 && state.invs?.electricidad) {
      const out = Math.min(w.remMech, fuel.oil * 0.54);
      if (out > 0) { refine(ledger, out / 0.54); fuel.oil -= out / 0.54; ledger.consumed.oil += out / 0.54; put('petróleo', out / 0.54, out); w.remMech -= out; }
    }
    // calor: la leña sólo cubre la mitad del calor industrial; el resto exige carbón vegetal, carbón mineral, petróleo o electricidad
    const woodFree = Math.max(0, p[1] - n[1]);
    const woodOut = Math.min(w.remHeat * 0.5, woodFree * 0.6);
    if (woodOut > 0) { p[1] -= woodOut / 0.6; ledger.consumed.wood += woodOut / 0.6; put('leña', woodOut / 0.6, woodOut); w.remHeat -= woodOut; }
    if (w.remHeat > 0 && (state.invs?.hierro || state.invs?.bronce)) {
      const wood = Math.max(0, p[1] - n[1]), charcoal = Math.min(w.remHeat / 0.85, wood * 0.5);
      if (charcoal > 0) {
        p[1] -= charcoal * 2; ledger.consumed.wood += charcoal * 2; ledger.charcoalMade += charcoal; ledger.charcoalWood += charcoal * 2; ledger.consumed.charcoal += charcoal;
        put('carbón vegetal', charcoal * 2, charcoal * 0.85); w.remHeat -= charcoal * 0.85;
      }
    }
    if (w.remHeat > 0 && state.era >= 5 && state.invs?.hierro) {
      const out = Math.min(w.remHeat, fuel.coal * 0.8);
      if (out > 0) { fuel.coal -= out / 0.8; ledger.consumed.coal += out / 0.8; put('carbón', out / 0.8, out); w.remHeat -= out; }
    }
    if (w.remHeat > 0 && state.era >= 8 && state.invs?.electricidad) {
      const out = Math.min(w.remHeat, fuel.oil * 0.72);
      if (out > 0) { refine(ledger, out / 0.72); fuel.oil -= out / 0.72; ledger.consumed.oil += out / 0.72; put('petróleo', out / 0.72, out); w.remHeat -= out; }
    }
    const elecOther = Math.min(w.electric, w.elecOther);
    put('eléctrica', elecOther, elecOther);
    let production = 0, loss = 0, used = 0;
    for (const [input, output] of Object.values(w.sources)) { production += input; loss += input - output; used += output; }
    const industryUsed = w.industrial - w.remMech - w.remHeat;
    const hospital = facilities.get('hospital');
    const hospitalLoad = state.era >= 8 && hospital && operating(hospital) ? 0.6 * scale(hospital) : 0;
    e.energy = { year: sim.year, demand: w.industrial + w.electric, industryDemand: w.industrial, electricDemand: w.electric,
      mechDemand: w.mech, heatDemand: w.heat, used, industryUsed, electricUsed: elecOther, production, loss, unused: 0,
      hospitalRatio: hospitalLoad > 0 && w.electric > 0 ? elecOther / w.electric : 1,
      sources: Object.fromEntries(Object.entries(w.sources).map(([k, [i, o]]) => [k, [round(i), round(o)]])) };
    delete city._power;
  }
  function refine(ledger, crude) { ledger.refined += crude * 0.9; ledger.refineLoss += crude * 0.1; }

  // Red eléctrica lógica por Estado: generadores, ciudades conectadas, pérdidas y suministro proporcional.
  function grid(sim, state, cities, facilitiesOf) {
    const generators = [], connected = [];
    for (const city of cities) {
      const facilities = facilitiesOf(city.id);
      for (const type of GENERATORS) { const p = facilities.get(type); if (p && operating(p)) generators.push({ p, city }); }
    }
    const previous = state.powerGrid;
    if (!generators.length) {
      if (previous?.generators?.length) gridLoss(sim, state, previous);
      if (previous?.generators?.length) state.powerGrid = { year: sim.year, generators: [], capacity: 0, delivered: 0, cities: 0, interrupted: true };
      else delete state.powerGrid;
      return;
    }
    for (const city of cities) {
      const facilities = facilitiesOf(city.id), w = city._power;
      if (!w) continue;
      const line = facilities.get('grid');
      const own = generators.some(g => g.city === city);
      let distance = Infinity;
      for (const g of generators) distance = Math.min(distance, Math.hypot(g.city.x - city.x, g.city.y - city.y));
      if (!own && !(line && operating(line) && distance <= 45)) continue;
      const request = w.electric + Math.min(w.mech * 0.6, w.remMech);
      if (request > 0) connected.push({ city, w, request, distance: own ? 0 : distance });
    }
    const requested = connected.reduce((t, c) => t + c.request, 0);
    const meanDistance = connected.length ? connected.reduce((t, c) => t + c.distance, 0) / connected.length : 0;
    const lossRate = Math.min(0.25, 0.07 + 0.002 * meanDistance);
    let capacity = 0, need = requested / (1 - lossRate), generated = 0, fuelCost = 0;
    const burned = { coal: 0, oil: 0, gas: 0 };
    for (const { p, city } of generators.sort((a, b) => (a.p.type === 'hydroplant' ? 0 : 1) - (b.p.type === 'hydroplant' ? 0 : 1) || a.p.id - b.p.id)) {
      const region = sim.environmentAt?.(city.x, city.y);
      const installed = CAP[p.type] * scale(p);
      let available = installed * p.condition * (p.staffing ?? 0) * (p.type === 'hydroplant' ? clamp(region?.water ?? 1, 0.4, 1.2) : 1);
      capacity += installed;
      let out = Math.min(available, need);
      if (p.type === 'thermalplant') {
        const fuel = stock(city);
        let produced = 0;
        for (const [kind, efficiency] of [['gas', 0.45], ['oil', 0.42], ['coal', 0.38]]) {
          const take = Math.min(out - produced, fuel[kind] * efficiency);
          if (take <= 0) continue;
          fuel[kind] -= take / efficiency; burned[kind] += take / efficiency; produced += take;
        }
        out = produced;
      }
      p.generated = round(out);
      p.output = round(out);
      generated += out; need -= out;
    }
    const ledger = layer(sim).ledger;
    for (const kind of ['coal', 'oil', 'gas']) ledger.consumed[kind] += burned[kind];
    const delivered = generated * (1 - lossRate);
    ledger.generation += generated; ledger.delivered += delivered; ledger.gridLoss += generated - delivered;
    const share = requested > 0 ? Math.min(1, delivered / requested) : 0;
    for (const c of connected) {
      const other = Math.min(c.w.electric, c.request) * share;
      c.w.elecOther = other;
      c.w.elecMech = c.request * share - other;
    }
    state.powerGrid = { year: sim.year, generators: generators.map(g => g.p.id), cities: connected.length, capacity: round(capacity),
      requested: round(requested), generated: round(generated), delivered: round(delivered), losses: round(generated - delivered),
      lossRate: round(lossRate), burned: Object.fromEntries(Object.entries(burned).map(([k, v]) => [k, round(v)])), cost: round(fuelCost) };
    if (previous?.generated > 0 && generated < previous.generated * 0.6 && requested > 2) gridLoss(sim, state, previous);
  }
  function gridLoss(sim, state, previous) {
    const closed = (previous.generators || []).map(id => sim.greatWork(id)).find(p => p && !operating(p));
    if (!closed) return;
    const city = sim.cities[closed.city];
    const event = sim.log(2, 'economia', ['La red eléctrica de ', sim.rf(state), ' pierde generación tras el cierre de ', sim.greatWorkRef(closed), '.'],
      'Una central cerrada no puede seguir suministrando energía a las ciudades conectadas.');
    sim.historyRecord?.(event, { rule: 'power.gridLoss', causes: closed.lastEvent != null ? [closed.lastEvent] : [],
      primary: [ref('f', state.id), sim.greatWorkRef(closed), ...(city ? [ref('c', city.id)] : [])] });
    (state.powerCauses ||= []).push({ year: sim.year, kind: 'cierre de central', event: event.id });
    count(sim, 'gridLosses');
  }

  // ═════════ pulso económico: preparación, red y cierre
  function facilityIndex(sim) {
    const index = new Map();
    for (const p of sim.greatWorks?.rows || []) {
      if (!CAP[p.type] && p.type !== 'factory' || p.status === 'destroyed' || p.status === 'abandoned') continue;
      if (!index.has(p.city)) index.set(p.city, new Map());
      index.get(p.city).set(p.type, p);
    }
    const empty = new Map();
    return id => index.get(id) || empty;
  }
  P.powerPrepare = function () {
    if (!this.agePower) return;
    const facilitiesOf = this._powerFacilities = facilityIndex(this);
    for (const city of this.cities) if (city.alive && city.labor) staffing(this, city, facilitiesOf(city.id));
    this._powerTiles = new Map();
  };
  P.powerMarketStart = function (byState) {
    if (!this.agePower) return;
    const facilitiesOf = this._powerFacilities || facilityIndex(this);
    for (const [, cities] of byState) for (const city of cities) {
      const tiles = this._powerTiles?.get(city.id) || [];
      extract(this, city, this.factions[city.faction], facilitiesOf(city.id), tiles);
    }
    ship(this, byState, facilitiesOf);
  };
  P.powerGrid = function (byState) {
    if (!this.agePower) return;
    const facilitiesOf = this._powerFacilities || facilityIndex(this);
    for (const [id, cities] of byState) grid(this, this.factions[id], cities, facilitiesOf);
    for (const [id, cities] of byState) for (const city of cities) if (city._power) dispatch(this, city, this.factions[id], facilitiesOf(city.id));
  };
  P.energyServiceRatio = function (city) {
    const e = city.eco?.energy;
    if (!e) return 1;
    return e.industryDemand > 0 ? e.industryUsed / e.industryDemand : 1;
  };
  // Manufactura con insumos explícitos: metal y madera excedentes se consumen una sola vez.
  P.powerManufacture = function (city, pool, inputs) {
    const e = city.eco, need = e.n[4];
    const required = [0, need * 0.06, need * 0.10];
    let factor = 1;
    const own = [0, Math.max(0, e.p[1] - e.n[1]), Math.max(0, e.p[2] - e.n[2])];
    const share = [0, 0, 0];
    for (const g of [1, 2]) {
      const pooled = inputs.total > 0 ? Math.max(0, pool[g]) * need / inputs.total : 0;
      share[g] = pooled;
      factor = Math.min(factor, required[g] > 0 ? (own[g] + pooled) / required[g] : 1);
    }
    factor = clamp(factor);
    const consumed = [0, 0, 0];
    for (const g of [1, 2]) {
      const use = required[g] * factor, local = Math.min(own[g], use);
      e.p[g] -= local; consumed[g] = use;
      inputs.drawn[g] += use - local;
    }
    city.industry = { year: this.year, inputs: { wood: round(consumed[1]), metal: round(consumed[2]), energy: round(e.energy?.industryUsed || 0) },
      factor: round(factor) };
    return factor;
  };
  P.powerAfterMarket = function (byState) {
    if (!this.agePower) return;
    const data = layer(this), facilitiesOf = this._powerFacilities || facilityIndex(this);
    let production = 0, used = 0, demand = 0;
    const mix = {};
    for (const city of this.cities) if (!city.alive && city.fuel && stored(city.fuel) > 0) {
      data.ledger.lostStock += stored(city.fuel); city.fuel = { coal: 0, oil: 0, gas: 0 };
    }
    for (const [id, cities] of byState) {
      const state = this.factions[id];
      let sDemand = 0, sUsed = 0, sElectric = 0, sElectricUsed = 0, output = 0, consumed = 0;
      const sMix = {}, infra = {};
      for (const city of cities) {
        const e = city.eco.energy, facilities = facilitiesOf(city.id);
        if (e) {
          sDemand += e.industryDemand; sUsed += e.industryUsed; sElectric += e.electricDemand; sElectricUsed += e.electricUsed;
          production += e.production; used += e.used; demand += e.demand;
          for (const [k, [, o]] of Object.entries(e.sources)) { add(sMix, k, o); add(mix, k, o); }
          consumed += (e.sources['carbón']?.[0] || 0) + (e.sources['petróleo']?.[0] || 0);
        }
        output += city.eco.p[4];
        this.powerHealth(city, state, facilities);
        for (const p of facilities.values()) add(infra, p.type + '/' + (operating(p) ? 'operativa' : p.completed == null ? 'construcción' : p.status), 1);
        for (const p of facilities.values()) if (operating(p)) p.lastService = this.year;
      }
      const ratio = sDemand > 0 ? sUsed / sDemand : null;
      const imports = state.powerImports?.year === this.year ? state.powerImports.received : 0;
      const known = ENERGY_TECHS.filter(k => state.invs?.[k]).length;
      const dominant = Object.entries(sMix).sort((a, b) => b[1] - a[1])[0];
      const totalMix = Object.values(sMix).reduce((a, b) => a + b, 0);
      const before = state.power;
      state.power = { year: this.year, demand: round(sDemand), used: round(sUsed), ratio: ratio == null ? null : round(ratio),
        electric: round(sElectric), electricUsed: round(sElectricUsed), output: round(output),
        dependence: consumed > 0 ? round(Math.min(1, imports / consumed)) : 0, dominant: dominant?.[0] ?? null,
        dominantShare: totalMix > 0 ? round(dominant[1] / totalMix) : 0,
        mix: Object.fromEntries(Object.entries(sMix).map(([k, v]) => [k, round(v)])), infrastructure: infra,
        knowledge: known, adoption: state.br?.ene ?? 0, metallurgy: state.br?.met ?? 0,
        stage: industrialStage(state, sDemand, ratio, infra), crisis: before?.crisis ?? null,
        population: round(cities.reduce((t, c) => t + c.pop, 0)), peak: Math.max(before?.peak || 0, cities.reduce((t, c) => t + c.pop, 0)),
        history: [...(before?.history || []).slice(-9), { y: this.year, p: Math.round(cities.reduce((t, c) => t + c.pop, 0)), r: ratio == null ? null : round(ratio) }] };
      crisisStep(this, state, before, cities);
      expansion(this, state, cities, facilitiesOf);
      this.powerStrategyActions(state, cities, facilitiesOf);
      transitionStep(this, state, cities);
      if (state.powerCauses) state.powerCauses = state.powerCauses.filter(c => this.year - c.year <= 15);
    }
    data.lastPulse = { year: this.year, production: round(production), used: round(used), demand: round(demand),
      mix: Object.fromEntries(Object.entries(mix).map(([k, v]) => [k, round(v)])) };
    delete this._powerFacilities;
    delete this._powerTiles;
  };
  function industrialStage(state, demand, ratio, infra) {
    const operatingTypes = Object.entries(infra).filter(([k]) => k.endsWith('/operativa')).map(([k]) => k.split('/')[0]);
    const industrialInfra = operatingTypes.filter(t => ['steamworks', 'factory', 'thermalplant', 'hydroplant'].includes(t)).length;
    if (!state.invs?.vapor) return demand > 0 ? 'artesanal' : 'agraria';
    if (!industrialInfra) return 'conocimiento sin infraestructura';
    if ((ratio ?? 0) < 0.6) return 'industrialización parcial';
    return state.invs?.electricidad && operatingTypes.includes('grid') ? 'electrificada' : 'industrial';
  }

  // ═════════ crisis energéticas con causa registrada
  function crisisStep(sim, state, before, cities) {
    const data = layer(sim), now = state.power;
    const open = now.crisis != null ? data.crises[now.crisis] : null;
    if (open) {
      if (now.ratio != null && now.ratio >= 0.82) {
        const recovery = recoveryCauses(sim, state, open);
        open.status = 'superada'; open.end = sim.year; open.endRatio = now.ratio; open.recovery = recovery.map(r => r.kind);
        const event = sim.log(2, 'economia', [sim.rf(state), ' recupera el suministro energético de su industria.'],
          recovery.length ? 'La recuperación coincide con medidas registradas: ' + recovery.map(r => r.kind).join(', ') + '.' : 'La demanda volvió a quedar cubierta por las fuentes disponibles.');
        sim.historyRecord?.(event, { rule: 'power.crisisEnd', causes: [open.event, ...recovery.map(r => r.event).filter(id => id != null)],
          primary: [ref('f', state.id)], effects: [{ name: 'suministro', value: now.ratio }] });
        open.endEvent = event.id;
        now.crisis = null;
        count(sim, 'crisesClosed');
      } else {
        open.pulses++;
        if (open.pulses >= 2) laborMigration(sim, state, cities, open);
        if (!state.alive || !state.cities.length) { open.status = 'extinguida'; open.end = sim.year; now.crisis = null; }
      }
      return;
    }
    if (now.ratio == null || now.demand < 5 || now.ratio >= 0.62) return;
    const causes = (state.powerCauses || []).filter(c => sim.year - c.year <= 10);
    if (before?.demand && now.demand >= before.demand * 1.25 && (before.ratio ?? 1) >= 0.75) causes.push({ year: sim.year, kind: 'demanda creciente' });
    if (state.wars > 0 && causes.some(c => c.kind === 'interrupción')) causes.push({ year: sim.year, kind: 'conflicto' });
    const fell = before?.ratio != null && before.ratio >= 0.72;
    if (!causes.length || !fell) { signal(sim, 'crisis energética', causes.length ? 'déficit sin caída observada' : 'déficit sin causa registrada'); return; }
    const crisis = { id: data.crises.length, state: state.id, start: sim.year, ratio: now.ratio, previous: before.ratio,
      causes: causes.map(c => ({ kind: c.kind, event: c.event ?? null })), pulses: 1, status: 'abierta' };
    const event = sim.log(2, 'economia', ['Crisis energética en ', sim.art(state), sim.rf(state), ': la industria sólo obtiene el ', Math.round(now.ratio * 100) + ' % de la energía que necesita.'],
      'Causas registradas: ' + [...new Set(causes.map(c => c.kind))].join(', ') + '.');
    sim.historyRecord?.(event, { rule: 'power.crisis', causes: causes.map(c => c.event).filter(id => id != null),
      primary: [ref('f', state.id)], effects: [{ name: 'suministro', value: now.ratio }, { name: 'anterior', value: before.ratio }] });
    crisis.event = event.id;
    data.crises.push(crisis);
    now.crisis = crisis.id;
    sim.strategyChangedFor?.(state.id, 'crisis energética');
    count(sim, 'crises');
  }
  function recoveryCauses(sim, state, crisis) {
    const out = [];
    for (const p of sim.greatWorks?.rows || []) {
      if (p.owner !== state.id || !CAP[p.type] && p.type !== 'factory') continue;
      if (p.completed != null && p.completed >= crisis.start) out.push({ kind: 'nueva instalación', event: p.events.at(-1) });
      else if ((p.restorations || 0) > 0 && p.lastEvent != null && sim.getEvent(p.lastEvent)?.y >= crisis.start) out.push({ kind: 'reparación', event: p.lastEvent });
    }
    if ((state.powerImports?.year === sim.year ? state.powerImports.received : 0) > 0) out.push({ kind: 'comercio' });
    return out.slice(0, 6);
  }
  function laborMigration(sim, state, cities, crisis) {
    const ranked = cities.filter(c => c.eco?.energy?.industryDemand > 0).map(c => ({ c, r: sim.energyServiceRatio(c) }));
    const target = ranked.filter(x => x.r >= 0.9).sort((a, b) => b.c.pop - a.c.pop)[0]?.c;
    if (!target) return;
    for (const { c, r } of ranked) {
      if (c === target || r >= 0.6 || !(c.labor?.industry > 20)) continue;
      const linked = sim.routes.some(rt => !rt.dead && !rt.blocked && (rt.a === c.id && rt.b === target.id || rt.b === c.id && rt.a === target.id));
      if (!linked) continue;
      const moved = sim.movePeople(c, target, null, null, Math.min(c.labor.industry * 0.08, c.pop * 0.015), 'migración laboral');
      if (moved > 0) { crisis.migrants = (crisis.migrants || 0) + moved; count(sim, 'laborMigrants', moved); sim.notePassage?.('migration', c, target, moved); }
    }
  }
  function expansion(sim, state, cities, facilitiesOf) {
    if (sim.greatWorks?.mode !== 'active' || state.gold < 150) return;
    for (const city of cities) for (const p of facilitiesOf(city.id).values()) {
      const spec = GW.definitions[p.type];
      if (!operating(p) || p.condition < 0.7 || (p.capacityLevel || 0) >= 3 || !state.invs?.[spec.tech] || state.gold < 150) continue;
      const utilization = p.type === 'hospital' ? (p.served || 0) / Math.max(1, CAP.hospital * scale(p)) * (city.pop > (p.served || 0) * 1.5 ? 1 : 0)
        : CAP[p.type] > 0 && GENERATORS.has(p.type) || ['watermill', 'windmill', 'steamworks', 'colliery', 'oilfield'].includes(p.type)
          ? (p.output || 0) / Math.max(1e-9, CAP[p.type] * scale(p) * p.condition) : 0;
      if (utilization < 0.92 || Math.max(0, city.eco.p[1] - city.eco.n[1]) < 1.2 || Math.max(0, city.eco.p[2] - city.eco.n[2]) < 0.6) continue;
      state.gold -= 40; city.eco.p[1] -= 1.2; city.eco.p[2] -= 0.6;
      p.capacityLevel = (p.capacityLevel || 0) + 1;
      p.expansionPaid = (p.expansionPaid || 0) + 40;
      const event = sim.log(1, 'economia', [sim.greatWorkRef(p), ' amplía su capacidad en ', sim.rc(city), '.'], 'La instalación operaba cerca de su límite y hubo fondos, materiales y conocimiento.');
      sim.historyRecord?.(event, { rule: 'power.expansion', causes: p.lastEvent != null ? [p.lastEvent] : [], primary: [sim.greatWorkRef(p), ref('c', city.id), ref('f', state.id)] });
      p.lastEvent = event.id; p.events.push(event.id); if (p.events.length > 14) p.events.shift();
      count(sim, 'expansions');
    }
  }
  function transitionStep(sim, state, cities) {
    let pop = 0, tfr = 0, q0 = 0;
    for (const c of cities) if (c.vital) { pop += c.pop; tfr += c.vital.tfr * c.pop; q0 += c.vital.q0 * c.pop; }
    if (!pop) return;
    tfr /= pop; q0 /= pop;
    state.power.tfr = round(tfr); state.power.q0 = round(q0);
    const survival = Math.pow(1 - q0, 5);
    if (state.demographicTransition == null && tfr < 3.2 && survival > 0.9) {
      state.demographicTransition = sim.year;
      const event = sim.log(2, 'pueblos', [sim.rf(state), ' completa su transición demográfica: menos nacimientos y más supervivencia infantil.'],
        `La fecundidad estimada bajó a ${tfr.toFixed(1).replace(".", ",")} hijos por mujer con una supervivencia hasta los cinco años del ${Math.round(survival * 100)} %.`);
      sim.historyRecord?.(event, { rule: 'power.demographicTransition', primary: [ref('f', state.id)],
        effects: [{ name: 'fecundidad', value: round(tfr) }, { name: 'supervivencia infantil', value: round(survival) }] });
      layer(sim).demo.transitions.push({ state: state.id, year: sim.year, tfr: round(tfr), survival: round(survival), event: event.id });
    }
  }

  // ═════════ estrategias nacionales
  const POWER_PLANS = PX.POWER_PLANS = ['energy', 'diversification', 'industry', 'health', 'training', 'demography'];
  P.powerStrategyCandidates = function (f, d, score, out) {
    if (!this.agePower || this.greatWorks?.mode !== 'active' || d.wars >= 2) return;
    const power = f.power, traits = this.chars[f.ruler]?.traits || [];
    const cities = f.cities.map(id => this.cities[id]).filter(c => c?.alive);
    const opportunity = (types, city) => {
      for (const type of types) {
        const spec = GW.definitions[type];
        if (!spec || !this.greatWorks.families.includes(type) || f.era < spec.era || !f.invs?.[spec.tech]) continue;
        const existing = this.greatWorksAt(city.id).find(p => p.type === type);
        if (existing && existing.status !== 'abandoned') continue;
        const location = spec.opportunity(this, city, f);
        if (location) return { type, location };
      }
      return null;
    };
    if (power?.ratio != null && power.ratio < 0.75 && power.demand >= 5 && f.gold >= 90) {
      const city = cities.filter(c => c.eco?.energy?.industryDemand > 0).sort((a, b) => this.energyServiceRatio(a) - this.energyServiceRatio(b) || a.id - b.id)[0];
      const found = city && opportunity(['thermalplant', 'hydroplant', 'steamworks', 'colliery', 'oilfield', 'watermill', 'windmill'], city);
      if (found) out.push(score('energy', { city: city.id, value: 0.86, feasible: 0.72, urgency: clamp(1 - power.ratio + (power.crisis != null ? 0.2 : 0)),
        alignment: traits.includes('constructor') ? 0.9 : 0.55, risk: d.wars * 0.2, cost: 0.24,
        baseline: { ratio: power.ratio, type: found.type, project: null, paid: 0 } }));
    }
    if (power?.dominantShare >= 0.7 && power.dependence >= 0.5 && power.demand >= 5 && f.gold >= 90) {
      const city = cities.find(c => c.eco?.energy?.industryDemand > 0);
      const types = ['watermill', 'windmill', 'hydroplant', 'colliery', 'oilfield'].filter(t => t !== power.dominant);
      const found = city && opportunity(types, city);
      if (found) out.push(score('diversification', { city: city.id, value: 0.78, feasible: 0.7, urgency: clamp(power.dependence * 0.8),
        alignment: 0.6, risk: d.wars * 0.2, cost: 0.22, baseline: { share: power.dominantShare, dependence: power.dependence, dominant: power.dominant, type: found.type, project: null, paid: 0 } }));
    }
    if (f.era >= 6 && f.invs?.vapor && power?.stage && ['artesanal', 'conocimiento sin infraestructura'].includes(power.stage) && f.gold >= 110) {
      const city = cities.filter(c => c.level >= 3 && c.eco?.n?.[4] > 0).sort((a, b) => b.pop - a.pop)[0];
      const found = city && opportunity(['steamworks', 'factory'], city);
      if (found) out.push(score('industry', { city: city.id, value: 0.84, feasible: 0.68, urgency: 0.52,
        alignment: traits.includes('ambicioso') ? 0.85 : 0.55, risk: d.wars * 0.2, cost: 0.26,
        baseline: { output: power.output, type: found.type, project: null, paid: 0 } }));
    }
    if (f.invs?.medicina && f.gold >= 90) {
      const city = cities.filter(c => c.level >= 2 && c.pop >= 350 && (c.health?.coverage ?? 0) < 0.4).sort((a, b) => b.pop - a.pop)[0];
      const found = city && opportunity(['hospital'], city);
      if (found) out.push(score('health', { city: city.id, value: 0.8, feasible: 0.74, urgency: clamp(0.35 + (city.vital?.q0 ?? 0) * 3 + (city.plague > 0 ? 0.2 : 0)),
        alignment: traits.includes('justo') ? 0.85 : 0.55, risk: d.wars * 0.2, cost: 0.2,
        baseline: { coverage: city.health?.coverage ?? 0, type: 'hospital', project: null, paid: 0 } }));
    }
    const short = cities.find(c => this.institutionOf?.(c.school)?.status === 'active' && this.greatWorksAt(c.id).some(p => CAP[p.type] != null && operating(p) && (p.staffing ?? 1) < 0.8));
    if (short && f.gold >= 100 && !(short.training?.until > this.year)) {
      const lacking = this.greatWorksAt(short.id).filter(p => CAP[p.type] != null && operating(p));
      out.push(score('training', { city: short.id, value: 0.7, feasible: 0.8, urgency: 0.5, alignment: traits.includes('sabio') ? 0.85 : 0.55,
        risk: d.wars * 0.15, cost: 0.15, baseline: { staffing: round(Math.min(...lacking.map(p => p.staffing ?? 1))), project: null } }));
    }
    const history = power?.history || [];
    const peak = Math.max(0, ...history.map(h => h.p));
    if (history.length >= 4 && power.population <= peak * 0.85 && f.gold >= 90) {
      const city = cities.sort((a, b) => b.pop - a.pop)[0];
      const found = city && opportunity(['hospital', 'watermill'], city);
      out.push(score('demography', { city: city?.id, value: 0.8, feasible: found ? 0.7 : 0.5, urgency: clamp((peak - power.population) / peak * 3),
        alignment: 0.6, risk: d.wars * 0.2, cost: 0.2, baseline: { population: power.population, peak, type: found?.type ?? null, project: null, paid: 0 } }));
    }
  };
  P.powerStrategyEvaluate = function (f, plan, d) {
    const city = this.cities[plan.city];
    if (!city?.alive || city.faction !== f.id) return { status: 'abandoned', reason: 'se perdió la sede del objetivo' };
    if (d.wars >= 2 || d.leverage >= 1) return { status: 'suspended', reason: 'presión militar o fiscal' };
    const work = plan.baseline.project != null ? this.greatWork(plan.baseline.project) : null;
    if (work && (work.owner !== f.id || work.status === 'destroyed')) return { status: 'abandoned', reason: 'instalación perdida' };
    const serving = work && operating(work) && work.paid > (plan.baseline.paid || 0);
    const power = f.power || {};
    if (plan.family === 'energy') {
      if (serving && power.ratio != null && (power.ratio >= 0.85 || power.ratio >= plan.baseline.ratio + 0.1)) return { status: 'completed', reason: 'nueva generación con suministro industrial mejorado' };
      return { status: 'active', reason: work ? 'instalación en curso o suministro todavía insuficiente' : 'pendiente de iniciar una instalación' };
    }
    if (plan.family === 'diversification') {
      if (serving && power.dominantShare <= plan.baseline.share - 0.15) return { status: 'completed', reason: 'menor peso de la fuente dominante' };
      return { status: 'active', reason: 'diversificación pendiente de efecto medible' };
    }
    if (plan.family === 'industry') {
      if (serving && power.output > plan.baseline.output * 1.1) return { status: 'completed', reason: 'producción industrial aumentada tras la puesta en servicio' };
      return { status: 'active', reason: 'industrialización sin efecto medible todavía' };
    }
    if (plan.family === 'health') {
      if (serving && (city.health?.coverage ?? 0) >= plan.baseline.coverage + 0.25) return { status: 'completed', reason: 'cobertura sanitaria comprobada' };
      return { status: 'active', reason: 'servicio sanitario pendiente' };
    }
    if (plan.family === 'training') {
      const worst = Math.min(1, ...this.greatWorksAt(city.id).filter(p => CAP[p.type] != null && operating(p)).map(p => p.staffing ?? 1));
      if (plan.grant != null && worst >= Math.min(0.95, plan.baseline.staffing + 0.15)) return { status: 'completed', reason: 'personal técnico suficiente tras la formación' };
      if (this.institutionOf?.(city.school)?.status !== 'active') return { status: 'suspended', reason: 'escuela inactiva' };
      return { status: 'active', reason: 'formación en curso' };
    }
    if (plan.family === 'demography') {
      if (power.population >= plan.baseline.peak * 0.95) return { status: 'completed', reason: 'población recuperada' };
      return { status: 'active', reason: 'recuperación demográfica incompleta' };
    }
    return { status: 'active', reason: 'pendiente' };
  };
  P.powerStrategyActions = function (state, cities, facilitiesOf) {
    if (this.strategyMode?.() !== 'active') return;
    const plans = this.strategyOf(state.id)?.plans || [];
    for (const plan of plans) {
      if (!POWER_PLANS.includes(plan.family) || plan.status !== 'active') continue;
      const city = this.cities[plan.city];
      if (!city?.alive || city.faction !== state.id) continue;
      if (plan.family === 'training') {
        if (plan.grant == null && state.gold >= 100 && this.institutionOf?.(city.school)?.status === 'active') {
          state.gold -= 15; plan.grant = this.year;
          city.training = { state: state.id, year: this.year, until: this.year + 15, paid: 15, technical: true };
          (plan.operations ||= []).push({ year: this.year, action: 'formación técnica financiada', paid: 15 });
        }
        continue;
      }
      if (plan.baseline.project != null || !plan.baseline.type) continue;
      const spec = GW.definitions[plan.baseline.type];
      const location = spec?.opportunity(this, city, state);
      const work = location && this.greatWorksProposal(plan.baseline.type, city, state, location);
      if (work) {
        plan.baseline.project = work.id; plan.baseline.paid = work.paid;
        (plan.operations ||= []).push({ year: this.year, action: 'instalación priorizada', project: work.id });
      }
    }
  };

  // ═════════ familias de Great Works
  const regionOf = (s, c) => s.environmentAt?.(c.x, c.y);
  const facilitiesAt = (s, c) => { const m = new Map(); for (const p of s.greatWorksAt(c.id)) m.set(p.type, p); return m; };
  const open = (s, c, type) => { const p = s.greatWorksAt(c.id).find(w => w.type === type); return p && operating(p) ? p : null; };
  const anyOpen = (s, f, type) => f.cities.some(id => open(s, s.cities[id], type));
  const hasFuelAccess = (s, c, f) => stock(c).coal + stock(c).oil + stock(c).gas > 3 || anyOpen(s, f, 'colliery') || anyOpen(s, f, 'oilfield') ||
    !!c.fuelRoutes;
  const practice = function (s, p, f) { return !!s.agePower && f.era >= this.era - 1 && p.lastService != null && s.year - p.lastService <= 25; };
  const families = {
    watermill: { name: 'Molino hidráulico', work: 18, upkeep: 8, era: 5, tech: 'molino',
      opportunity(s, c) {
        if (!s.agePower) return null;
        const r = regionOf(s, c), demand = c.eco?.energy?.mechDemand || 0;
        if (!(r?.river > 0.02 || s.w.river[c.i] >= 0) || demand < 1.5 || (c.eco.energy.sources?.['hidráulica']?.[1] || 0) >= demand * 0.5) return null;
        return { need: round(demand), water: round(r?.water ?? 1) };
      } },
    windmill: { name: 'Molino de viento', work: 16, upkeep: 7, era: 5, tech: 'molino',
      opportunity(s, c) {
        if (!s.agePower) return null;
        const demand = c.eco?.energy?.mechDemand || 0, b = s.w.biome[c.i];
        const open = c.coastal || [PX.B.GRASS, PX.B.PLAINS, PX.B.BEACH, PX.B.HILLS, PX.B.SAVANNA, PX.B.TUNDRA].includes(b);
        if (!open || demand < 1.5 || c.eco.energy.industryUsed >= c.eco.energy.industryDemand * 0.95) return null;
        return { need: round(demand), coastal: !!c.coastal };
      } },
    colliery: { name: 'Mina de carbón', work: 24, upkeep: 11, era: 5, tech: 'hierro',
      opportunity(s, c, f) {
        if (!s.agePower) return null;
        const reserve = [...layer(s).deposits.values()].filter(row => row.kind === 'carbon' && row.known != null && s.cityOf[row.tile] === c.id)
          .reduce((t, row) => t + accessible(row, f), 0);
        const demand = f.cities.some(id => (s.cities[id].eco?.energy?.industryDemand || 0) > 0);
        return reserve > 20 && demand ? { reserve: round(reserve) } : null;
      } },
    steamworks: { name: 'Central de vapor', work: 30, upkeep: 14, era: 6, tech: 'vapor',
      opportunity(s, c, f) {
        if (!s.agePower) return null;
        const e = c.eco?.energy;
        if (!e || e.mechDemand < 4 || e.industryUsed >= e.industryDemand * 0.9 || !hasFuelAccess(s, c, f)) return null;
        return { need: round(e.mechDemand) };
      } },
    factory: { name: 'Fábrica', work: 32, upkeep: 15, era: 6, tech: 'vapor',
      opportunity(s, c) {
        if (!s.agePower || c.level < 3 || !(c.eco?.n?.[4] >= 6) || s.energyServiceRatio(c) < 0.7) return null;
        return { need: round(c.eco.n[4]) };
      } },
    depot: { name: 'Depósito de combustible', work: 12, upkeep: 5, era: 6, tech: 'vapor',
      opportunity(s, c, f) {
        if (!s.agePower) return null;
        const fuel = stock(c), cap = storage(c, facilitiesAt(s, c));
        const full = stored(fuel) >= cap * 0.9 && (c.extraction?.coal > 0 || c.extraction?.oil > 0);
        const hub = layer(s).flows.filter(x => x.from === c.id || x.to === c.id).reduce((t, x) => t + x.shipped, 0) >= 10;
        return full || hub && f.era >= 6 ? { stored: round(stored(fuel)) } : null;
      } },
    station: { name: 'Estación de carga', work: 22, upkeep: 10, era: 7, tech: 'ferrocarril',
      opportunity(s, c) {
        if (!s.agePower) return null;
        const flows = layer(s).flows.filter(x => (x.from === c.id || x.to === c.id) && !s.routes.find(r => r.key === x.route)?.sea);
        const volume = flows.reduce((t, x) => t + x.shipped, 0);
        return volume >= 8 ? { volume: round(volume) } : null;
      } },
    oilfield: { name: 'Pozo petrolífero', work: 26, upkeep: 12, era: 7, tech: 'acero',
      opportunity(s, c, f) {
        if (!s.agePower) return null;
        const reserve = [...layer(s).deposits.values()].filter(row => row.kind === 'petroleo' && row.known != null && s.cityOf[row.tile] === c.id)
          .reduce((t, row) => t + accessible(row, f), 0);
        return reserve > 20 ? { reserve: round(reserve) } : null;
      } },
    hydroplant: { name: 'Central hidroeléctrica', work: 45, upkeep: 20, era: 8, tech: 'electricidad',
      opportunity(s, c, f) {
        if (!s.agePower) return null;
        const r = regionOf(s, c), power = f.power;
        if (!(r?.river > 0.04) || (r.water ?? 0) < 0.85 || !power || power.electric + power.demand * 0.6 < 4) return null;
        return { water: round(r.water), need: round(power.electric) };
      } },
    thermalplant: { name: 'Central térmica', work: 42, upkeep: 20, era: 8, tech: 'electricidad',
      opportunity(s, c, f) {
        if (!s.agePower) return null;
        const power = f.power, grid = f.powerGrid;
        const unmet = (power?.electric || 0) - (power?.electricUsed || 0) + (power?.demand || 0) * 0.3;
        if (unmet < 4 || grid && grid.delivered >= grid.requested * 0.95 || !hasFuelAccess(s, c, f)) return null;
        return { need: round(unmet) };
      } },
    grid: { name: 'Red eléctrica', work: 20, upkeep: 9, era: 8, tech: 'electricidad',
      opportunity(s, c, f) {
        if (!s.agePower) return null;
        const generators = (f.powerGrid?.generators || []).map(id => s.greatWork(id)).filter(p => p && operating(p));
        const near = generators.some(p => Math.hypot(s.cities[p.city].x - c.x, s.cities[p.city].y - c.y) <= 45);
        const demand = c.eco?.energy?.electricDemand || 0;
        return near && demand >= 1 ? { need: round(demand) } : null;
      } },
    hospital: { name: 'Hospital', work: 26, upkeep: 13, era: 4, tech: 'medicina',
      opportunity(s, c, f) {
        if (!s.agePower || c.level < 2 || c.pop < 350 || (c.health?.coverage ?? 0) >= 0.6 || (c.labor?.services || 0) < 8) return null;
        return { population: Math.round(c.pop), coverage: c.health?.coverage ?? 0, operator: f.id };
      } },
  };
  for (const [type, spec] of Object.entries(families)) {
    GW.definitions[type] = { ...spec, power: true, practice };
    if (!GW.families.includes(type)) GW.families.push(type);
  }

  // ═════════ métricas
  P.powerMetrics = function () {
    if (!this.agePower) return null;
    const data = layer(this), deposits = [...data.deposits.values()];
    const facilities = {}, statuses = {};
    for (const p of this.greatWorks?.rows || []) if (families[p.type]) {
      const row = facilities[p.type] ||= { opened: 0, operational: 0, closed: 0, abandoned: 0, destroyed: 0, construction: 0, restorations: 0, expansions: 0, adopted: 0 };
      row.opened++; row[operating(p) ? 'operational' : p.completed == null && p.status === 'construction' ? 'construction' : p.status] = (row[operating(p) ? 'operational' : p.completed == null && p.status === 'construction' ? 'construction' : p.status] || 0) + 1;
      row.restorations += p.restorations || 0; row.expansions += p.capacityLevel || 0; row.adopted += p.owners?.length || 0;
      add(statuses, p.status, 1);
    }
    const states = this.factions.filter(f => f.alive && f.power).map(f => ({ id: f.id, stage: f.power.stage, ratio: f.power.ratio, demand: f.power.demand,
      dependence: f.power.dependence, dominant: f.power.dominant, knowledge: f.power.knowledge, tfr: f.power.tfr, crisis: f.power.crisis }));
    const stages = {}; for (const s of states) add(stages, s.stage, 1);
    const fuelStock = { coal: 0, oil: 0, gas: 0 };
    for (const c of this.cities) if (c.fuel) for (const k of ['coal', 'oil', 'gas']) fuelStock[k] += c.fuel[k];
    const rates = worldRates(this);
    return { ledger: JSON.parse(JSON.stringify(data.ledger)), fuelStock, lastPulse: data.lastPulse || null, stats: { ...data.stats },
      deposits: { count: deposits.length, known: deposits.filter(d => d.known != null).length, potential: round(deposits.reduce((t, d) => t + d.potential, 0)),
        left: round(deposits.reduce((t, d) => t + d.left, 0)), extracted: round(deposits.reduce((t, d) => t + d.extracted, 0)), exhausted: deposits.filter(d => d.exhausted != null).length },
      facilities, statuses, stages, states: states.slice(0, 40), crises: data.crises.slice(-30), crisesTotal: data.crises.length,
      interruptions: data.interruptions.slice(-20), interruptionsTotal: data.stats.interruptions || 0,
      demography: { last: data.demo.years.at(-1) || null, cumulative: data.demo.cumulative, estimated: data.demo.estimated,
        transitions: data.demo.transitions.slice(0, 20), rates: { tfr: round(rates.tfr), e0: round(rates.e0) } },
      hospitals: { served: round(data.hospitals.served), averted: round(data.hospitals.averted), firstService: Object.keys(data.hospitals.firstService).length },
      series: data.series.slice() };
  };

  // ═════════ ciclo anual
  P.powerYear = function () {
    if (!this.agePower) return;
    this.demographyYear();
  };
  PX.AgeOfPower = { AGES, CAP, STAFF, SECTOR, families, PROFILE, BASE_Q, REDUCE, HOSPITAL, lifeExpectancy, structure, qFor, POWER_PLANS };
})();
