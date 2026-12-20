#!/usr/bin/env node
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { createHash } = require("node:crypto");
const { parseArgs } = require("node:util");
const { loadEngine, digest, diagnostics } = require("./engine.cjs");
const history = require("./history-report.cjs");
const national = require("./strategy-report.cjs");

const { values } = parseArgs({ options: {
  seed: { type: "string", default: "42" }, scenario: { type: "string", default: "continente" },
  size: { type: "string", default: "pequeno" }, years: { type: "string", default: "100" },
  trial: { type: "string", default: "natural" }, json: { type: "string" }, csv: { type: "string" },
  compare: { type: "string" }, save: { type: "boolean" }, help: { type: "boolean" },
  "resume-years": { type: "string", default: "1" },
  "history-off": { type: "boolean" }, episodes: { type: "string" },
  dossier: { type: "string" },
  strategy: { type: "string", default: "off" },
  "strategy-stories": { type: "string" },
  "strategy-bytes": { type: "boolean" },
  "collection-bytes": { type: "string" },
  institutions: { type: "string", default: "off" },
  "institution-families": { type: "string", default: "house" },
  environment: { type: "string", default: "off" },
  "environment-families": { type: "string", default: "soil,mines,forest,climate,migration,adaptation" },
  works: { type: "string", default: "off" },
  mythology: { type: "string", default: "off" },
  renaissance: { type: "boolean" },
  "part-ii": { type: "boolean" },
  "human-age": { type: "boolean" },
  "final-foundations": { type: "boolean" },
  "age-of-power": { type: "boolean" },
  "coarse-paths": { type: "boolean" },
  "path-profile": { type: "boolean" },
  "full-path-invalidation": { type: "boolean" },
  "audit-invariants": { type: "boolean" },
  "profile-human": { type: "boolean" },
  "exposure": { type: "boolean" },
  "political-audit": { type: "boolean" },
  "work-audit": { type: "string" },
  "works-families": { type: "string" },
} });
const variants = new Set(["cruzada", "razon", "tirano", "errante"]);
const demi = new Set(["guerra", "profeta", "mar", "libertador", "sabio"]);
const measuredRssMiB = () => process.memoryUsage().rss / 1048576;
const measuredHeapMiB = () => process.memoryUsage().heapUsed / 1048576;
const sum = (items, map) => items.reduce((total, item) => total + map(item), 0);
const countAlive = items => items.filter(item => item.alive).length;
const rounded = n => Math.round(n * 1000) / 1000;
const environmentalState = world => world.environment && JSON.stringify({ ...world.environment,
  mines: [...world.environment.mines], recentCities: [...world.environment.recentCities] });
const producerDigest = sim => createHash("sha256").update(JSON.stringify([
  sim.houses2, sim.artifacts, sim.sites, sim.sph, sim.league, sim.historyArchive && [...sim.historyArchive.records],
])).digest("hex");
function physicalDigest(sim) {
  const hash = createHash("sha256");
  for (const field of [sim.w.biome, sim.w.elev, sim.w.moist, sim.w.temp, sim.w.river, sim.w.land, sim.w.res,
    sim.land?.use, sim.land?.owner, sim.land?.road, sim.cityOf]) if (field) hash.update(Buffer.from(field.buffer, field.byteOffset, field.byteLength));
  return hash.update(JSON.stringify([sim.routes, sim.econ, sim.econFlows, sim.ashfall, sim.climate, sim.ppl?.nomads])).digest("hex");
}

function metrics(sim, observations) {
  const cities = sim.cities.filter(c => c.alive);
  const people = sim.worldPop();
  const states = sim.factions.filter(f => f.alive).map(f => ({
    id: f.id, name: f.name, cities: f.cities.length,
    population: sum(f.cities, id => sim.cities[id].pop), era: f.era,
  }));
  const tiles = new Map();
  for (const id of sim.cityOf) {
    const city = sim.cities[id];
    if (city?.alive) tiles.set(city.faction, (tiles.get(city.faction) || 0) + 1);
  }
  for (const state of states) state.controlledTiles = tiles.get(state.id) || 0;
  const ended = sim.wars.filter(w => !w.active && w.end != null);
  const extinct = sim.factions.filter(f => !f.alive && f.died != null);
  const imperial = sim.empChar();
  const figures = (sim.demigods || []).map(id => {
    const ch = sim.chars[id], d = ch.demigod;
    return { id, year: d.y, origin: d.by, variant: d.arq, phase: d.phase, outcome: d.gone || ch.cause || null, died: ch.died };
  });
  if (imperial) {
    const e = imperial.emperor;
    figures.unshift({ id: imperial.id, year: e.y, origin: e.by, variant: e.v, phase: e.phase, outcome: e.ended || null, died: imperial.died });
  }
  return {
    year: sim.year, rng: sim.rng.s, digest: digest(sim), population: people, populationByState: states,
    cities: [cities.length, sim.cities.length], states: [states.length, sim.factions.length],
    stateDuration: { completed: extinct.length, mean: extinct.length ? sum(extinct, f => f.died - f.founded) / extinct.length : null,
      max: Math.max(0, ...extinct.map(f => f.died - f.founded)) },
    concentrationCities: Math.max(0, ...states.map(f => f.cities)) / (cities.length || 1),
    concentrationTiles: Math.max(0, ...tiles.values()) / (sum([...tiles.values()], n => n) || 1),
    concentrationPopulation: Math.max(0, ...states.map(f => f.population)) / (people || 1),
    wars: [sim.wars.filter(w => w.active).length, sim.wars.length], warDuration: {
      completed: ended.length, mean: ended.length ? sum(ended, w => w.end - w.start) / ended.length : null,
      max: Math.max(0, ...ended.map(w => w.end - w.start)),
    },
    cultures: [countAlive(sim.cultures), sim.cultures.length], religions: [countAlive(sim.religions), sim.religions.length],
    characters: [sim.living.length, sim.chars.length], houses: sim.houses.length,
    populationInTransit: sum((sim.ppl?.nomads || []).filter(n => n.alive), n => n.pop),
    institutions: {
      merchantHouses: [countAlive(sim.houses2 || []), (sim.houses2 || []).length],
      schools: cities.filter(c => c.school).length, banks: cities.filter(c => c.bank).length, museums: cities.filter(c => c.museum).length,
      urbanHistoricalRecords: sum(sim.cities, c => (c.urbanArchive || []).length),
    },
    era: [sim.leadingEra(), sim.maxEra], eventSerial: sim.nextEid - 1, chronicle: sim.chron.length, eventAnchors: sim.eventAnchors?.size || 0,
    mythic: { natural: figures.filter(f => f.origin === "azar"), directed: figures.filter(f => f.origin !== "azar") },
    state: observations.failure ? "failed" : sim.pending ? "decision-pending" : cities.length ? "active" : "empty",
  };
}

function verifyYear(sim, out) {
  const owners = new Set();
  for (const f of sim.factions) if (f.alive) for (const id of f.cities) {
    if (owners.has(id) || !sim.cities[id]?.alive || sim.cities[id].faction !== f.id) out("cityOwner", { id, owner: f.id });
    owners.add(id);
  }
  for (const c of sim.cities) if (c.alive) {
    if (!owners.has(c.id) || !sim.factions[c.faction]?.alive) out("cityOwner", { id: c.id, owner: c.faction });
    if (!Number.isFinite(c.pop) || c.pop < 0) out("population", c.id);
    if (c.mix?.length && (c.mix.some(group => !Number.isFinite(group.p) || group.p < 0)
        || Math.abs(sum(c.mix, group => group.p) - 1) > 1e-6)) out("cohort", c.id);
  }
}

function verifyReferences(sim, out) {
  for (const state of sim.factions) if (state.alive && state.ruler >= 0) {
    const ruler = sim.chars[state.ruler];
    if (!ruler || ruler.died != null) out("rulerStatus", { state: state.id, ruler: state.ruler, death: ruler?.died });
  }
  for (const army of sim.armies) if (!sim.wars[army.war]?.active || !sim.factions[army.f]?.alive) {
    out("armyAuthority", { id: army.id, war: army.war, state: army.f });
  }
  for (const route of sim.routes) if (!route.dead && !route.blocked &&
    (!sim.cities[route.a]?.alive || !sim.cities[route.b]?.alive)) out("routeEndpoint", { route: route.key, a: route.a, b: route.b });
  for (const row of sim.institutions?.rows || []) if (row.status === "active" && row.seat != null && !sim.cities[row.seat]?.alive) {
    out("institutionSeat", { id: row.id, seat: row.seat, type: row.type });
  }
  if (sim.humanAge) {
    for (const city of sim.cities) if (city.alive && city.labor) {
      const l = city.labor;
      const assigned = sum(["agriculture", "mining", "industry", "trade", "services",
        "administration", "scholarship", "constructionReserve"], sector => l[sector]);
      if (assigned !== l.workforce || l.construction > l.constructionReserve) out("laborBalance", city.id);
    }
    for (const bank of sim.urbanBanks || []) {
      const assets = bank.cash + bank.returned + sum(bank.loans, loan => loan.amt);
      if (Math.abs(assets - bank.equity - bank.income + bank.losses - (bank.deposited || 0) + (bank.redeemed || 0)) > 1e-7) {
        out("bankBalance", bank.id);
      }
      for (const deposit of bank.deposits || []) if (deposit.status !== "vigente" &&
          Math.abs(deposit.principal - deposit.paid - deposit.loss) > 1e-7) out("depositBalance", bank.id);
      for (const loan of bank.loans) if (sim.greatWorks?.rows[loan.project]?.contracts?.[loan.id] !== loan) out("loanIdentity", loan.project);
    }
  }
  if (sim.finalFoundationsData) {
    for (const row of sim.finalFoundationsData.guarantees) if (Math.abs(row.held + row.returned + row.losses - 2 * row.bond) > 1e-8) {
      out("guaranteeBalance", row.id);
    }
    for (const city of sim.cities) if (city.alive && city.eco?.energy) {
      const e = city.eco.energy;
      if (Math.abs(e.production - e.loss - e.used - e.unused) > 1e-8 * Math.max(1, e.production) || e.used > e.demand * (1 + 1e-12) + 1e-12) out("energyBalance", city.id);
    }
    if (sim.agePower) {
      for (const city of sim.cities) if (city.alive && city.ages) {
        const total = sum(city.ages, n => n);
        if (city.ages.some(n => !Number.isFinite(n) || n < -1e-9) || Math.abs(total - city.pop) > Math.max(1e-6, city.pop * 1e-9)) out("ageBalance", city.id);
        const l = city.labor, f = l?.facility;
        if (f && ["mining", "industry", "trade", "services"].some(k => f[k] > l[k])) out("facilityLabor", city.id);
      }
      const L = sim.powerData?.ledger;
      if (L) {
        let stock = 0;
        for (const city of sim.cities) if (city.fuel) stock += city.fuel.coal + city.fuel.oil + city.fuel.gas;
        const extracted = L.extracted.coal + L.extracted.oil + L.extracted.gas, consumed = L.consumed.coal + L.consumed.oil + L.consumed.gas;
        if (Math.abs(extracted - consumed - L.transportLoss - L.flared - L.lostStock - stock) > 1e-6 * Math.max(1, extracted)) out("fuelBalance", sim.year);
        if (Math.abs(L.generation - L.delivered - L.gridLoss) > 1e-6 * Math.max(1, L.generation)) out("gridBalance", sim.year);
        for (const row of sim.powerData.deposits.values()) if (Math.abs(row.potential - row.left - row.extracted) > 1e-6 || row.left < -1e-9) out("depositBalance", row.tile);
      }
      for (const state of sim.factions) if (state.alive && state.powerGrid?.generated != null &&
          Math.abs(state.powerGrid.generated - state.powerGrid.delivered - state.powerGrid.losses) > 1e-2) out("stateGridBalance", state.id);
    }
    const census = sim.finalFoundationsData.years.at(-1);
    if (census && Math.abs(census.closing - census.opening - sum(Object.values(census.changes), n => n)) > 1e-7) {
      out("settlementBalance", census.year);
    }
  }
  for (const p of sim.greatWorks?.rows || []) if (p.roadService && (p.status !== "operational" || !sim.cities[p.city]?.alive)) {
    out("workRoadService", { id: p.id, status: p.status, city: p.city });
  }
  for (const legend of sim.mythology?.rows || []) {
    if (!sim.cities[legend.city] || !sim.getEvent(legend.event)) out("legendEvidence", { legend: legend.id, city: legend.city, evidence: legend.event });
  }
}
function observePopulation(sim, record) {
  const totals = { moves: 0, conurbations: 0, nomadPulses: 0 };
  const totalResidents = world => world.worldPop() + sum((world.ppl?.nomads || []).filter(n => n.alive), n => n.pop);
  const nomads = sim.nomadStep;
  sim.nomadStep = function () {
    const before = totalResidents(this);
    nomads.call(this);
    const after = totalResidents(this);
    totals.nomadPulses++;
    if (Math.abs(after - before) > Math.max(1e-7, Math.abs(before) * 1e-10)) record("populationConservation", { method: "nomadStep", before, after });
  };
  for (const [method, metric] of [["movePeople", "moves"], ["mergeCity", "conurbations"]]) {
    const previous = sim[method];
    sim[method] = function (from, to, ...rest) {
      if (!from || !to || from === to) return previous.call(this, from, to, ...rest);
      const before = from.pop + to.pop;
      const result = previous.call(this, from, to, ...rest);
      if (result) {
        totals[metric]++;
        const after = from.pop + to.pop;
        if (Math.abs(after - before) > Math.max(1e-7, Math.abs(before) * 1e-10)) {
          record("populationConservation", { method, cities: [from.id, to.id], before, after });
        }
      }
      return result;
    };
  }
  return totals;
}

function intervene(sim, trial) {
  if (trial === "hegemonia") {
    const active = sim.cities.filter(c => c.alive), home = sim.factions[active[0]?.faction];
    if (!home || active.length < 4) return null;
    for (const c of active.slice(0, Math.ceil(active.length * 0.8))) if (c.faction !== home.id) sim.transferCity(c, home, true);
    sim.reconcileCityOwners();
    return { year: sim.year, faction: home.id };
  }
  const c = sim.cities.find(city => city.alive && city.level >= 1);
  if (!c) return null;
  const ch = variants.has(trial) ? sim.spawnEmperor(c, "laboratorio", trial) : sim.spawnDemigod(c, "laboratorio", trial.slice(5));
  return ch ? { year: sim.year, character: ch.id } : null;
}

function phaseMetrics(profile) {
  return Object.fromEntries([...profile].map(([name, samples]) => {
    const sorted = samples.slice().sort((a, b) => a - b);
    const percentile = p => rounded(sorted[Math.min(sorted.length - 1, Math.ceil(sorted.length * p) - 1)]);
    return [name, { count: samples.length, totalMs: rounded(sum(samples, n => n)), p50Ms: percentile(0.5), p95Ms: percentile(0.95), p99Ms: percentile(0.99), maxMs: percentile(1) }];
  }));
}

async function run(config) {
  const engine = loadEngine(), { PX } = engine;
  if (!Object.hasOwn(PX.SCENARIOS, config.scenario) || !Object.hasOwn(PX.SIZES, config.size)) throw new Error("Escenario o tamaño desconocido");
  const sim = engine.create({ ...config, noResources: config.trial === "no-resources" });
  sim.setStrategyMode(config.strategy);
  sim.setEnvironmentMode(config.environment, config.environmentFamilies);
  sim.setGreatWorksMode(config.works, config.workFamilies || PX.GreatWorks.families);
  sim.setMythologyMode(config.mythology);
  sim.startRareExposure();
  if (config.fullPathInvalidation) sim.fullPathInvalidation = true;
  if (config.coarsePaths) sim.coarsePathDependencies = true;
  if (config.pathProfile) sim.pathProfile = { queries: 0, searches: 0, hits: 0, invalidations: 0, invalidatedEntries: 0,
    changedRoadTiles: 0, expanded: 0, discarded: 0, budgetExhausted: 0, searchMs: 0, evicted: 0, portMissing: 0 };

  sim.setInstitutionMode(config.institutions, config.institutionFamilies);
  if (config.institutions !== "off") sim.institutionProfile = new Map();
  sim.strategyProfile = new Map();
  sim.historyDisabled = !config.history;
  sim.phaseProfile = new Map();
  sim.historyProfile = { prune: [], confirm: [] };
  const anomalyCounts = {}, anomalyExamples = {};
  const record = (key, value) => {
    anomalyCounts[key] = (anomalyCounts[key] || 0) + 1;
    const examples = anomalyExamples[key] || (anomalyExamples[key] = []);
    if (examples.length < 4) examples.push({ year: sim.year, value });
  };
  const observations = { yearsDifferentEras: 0, vacancies: 0, oldestOrdinary: null,
    oldestException: null, vacancyExamples: [], successionWithoutHeir: 0, successionExamples: [] };
  const succession = sim.succession;
  sim.succession = function (state, predecessor) {
    const noHeir = predecessor && !this.isElective(state) && !this.findHeir(state, predecessor);
    const outcome = succession.call(this, state, predecessor);
    if (noHeir) {
      observations.successionWithoutHeir++;
      if (observations.successionExamples.length < 8) observations.successionExamples.push({
        year: this.year, state: state.id, predecessor: predecessor.id, successor: state.ruler, government: state.gov });
    }
    return outcome;
  };
  const observeHumanState = () => {
    const worldEra = sim.leadingEra();
    let differs = false;
    for (const state of sim.factions) if (state.alive) {
      differs ||= state.era !== worldEra;
      const ruler = sim.chars[state.ruler];
      if (ruler?.died != null || !ruler) {
        observations.vacancies++;
        if (observations.vacancyExamples.length < 12) observations.vacancyExamples.push({ year: sim.year,
          state: state.id, government: state.gov, cities: state.cities.length, person: state.ruler,
          death: ruler?.died ?? null, cause: ruler?.cause ?? null });
      }
      if (!ruler || ruler.died != null) continue;
      const age = sim.year - ruler.born;
      const exception = ruler.emperor || ruler.demigod || ruler.empSon != null;
      const key = exception ? "oldestException" : "oldestOrdinary";
      if ((observations[key]?.age ?? -1) < age) observations[key] = {
        age, person: ruler.id, state: state.id, year: sim.year, name: ruler.name };
      if (!exception && age > 105) record("ordinaryRulerOver105", { age, person: ruler.id, state: state.id });
      if (state.peakCities < state.cities.length || state.peakPop + 1e-6 < state.pop) record("statePeak", state.id);
    }
    if (differs) observations.yearsDifferentEras++;
  };
  const auditTools = require("./foundations-audit.cjs");
  const instrumentation = auditTools.instrument(sim, config);
  const political = config.politicalAudit ? auditTools.politicalRecorder(sim) : null;
  const conservation = observePopulation(sim, record);
  const attempts = { total: 0, outcomes: {}, blockers: {}, projects: {} };
  const tail = [];
  const writeAttemptBatch = () => {
    if (tail.length) fs.appendFileSync(config.workAudit, tail.splice(0).join(""));
  };
  if (config.workAudit) sim.workAudit = row => {
    attempts.total++;
    const outcome = row.action + "/" + row.result;
    attempts.outcomes[outcome] = (attempts.outcomes[outcome] || 0) + 1;
    if (row.result === "sin desembolso") for (const cause of row.causes) {
      attempts.blockers[cause] = (attempts.blockers[cause] || 0) + 1;
    }
    const project = attempts.projects[row.work] ||= { operationalYears: 0, closedYears: 0, reopenings: 0, closedPeriods: [], conflictPulses: 0, peacePulses: 0 };
    if (row.after === "closed" && row.before !== "closed") project.closedAt = row.year;
    if (row.before === "closed" && row.operational) {
      project.reopenings++;
      if (project.closedAt != null) project.closedPeriods.push(row.year - project.closedAt);
      delete project.closedAt;
    }
    if (row.year - project.lastYear === 5) {
      if (project.operational && row.operational) project.operationalYears += 5;
      if (project.closed && !row.operational) project.closedYears += 5;
    }
    project.operational = row.operational; project.closed = row.after === "closed"; project.lastYear = row.year;
    if (row.wars > 0) project.conflictPulses++; else project.peacePulses++;
    project.construction = row.cumulativeConstruction; project.maintenance = row.cumulativeMaintenance;
    project.benefit = row.benefit;
    tail.push(JSON.stringify({ seed: config.seed, ...row }) + "\n");
    if (tail.length >= 200) writeAttemptBatch();
  };
  const yearsMs = [];
  const t = performance.now();
  let rssPeakSample = measuredRssMiB(), injected = config.trial === "no-resources" ? { year: 1, depositsCleared: true } : null;
  let heapPeakSample = measuredHeapMiB();
  let failure;
  const checkpoints = [];
  try {
    verifyYear(sim, record);
    while (sim.year < config.years && !sim.pending) {
      const yearStarted = performance.now();
      sim.step();
      yearsMs.push(performance.now() - yearStarted);
      if (!injected && config.trial !== "natural" && sim.year >= 100) injected = intervene(sim, config.trial);
      verifyYear(sim, record);
      if (config.auditInvariants) observeHumanState();
      political?.year(sim.year % 25 === 0);
      if (config.auditInvariants && sim.year % 25 === 0) verifyReferences(sim, record);
      if (sim.year % 25 === 0) {
        rssPeakSample = Math.max(rssPeakSample, measuredRssMiB());
        heapPeakSample = Math.max(heapPeakSample, measuredHeapMiB());
      }
      if ([100, 500, 1000, 2500, 5000, 7500].includes(sim.year) && sim.year < config.years) {
        const snap = metrics(sim, {});
        delete snap.populationByState;
        checkpoints.push(snap);
      }
    }
  } catch (error) { failure = diagnostics(sim, config, error); }
  const elapsedMs = rounded(performance.now() - t);
  if (config.workAudit) { writeAttemptBatch(); delete sim.workAudit; }
  const heap = { endMiB: rounded(measuredHeapMiB()), sampledPeakMiB: rounded(heapPeakSample) };
  const final = metrics(sim, { failure });
  final.producerDigest = producerDigest(sim);
  final.physicalDigest = physicalDigest(sim);
  const humanAge = config.humanAge ? {
    banks: sim.urbanBanks?.length || 0,
    bankLoans: sum(sim.urbanBanks || [], bank => bank.loans.length),
    bankLosses: sum(sim.urbanBanks || [], bank => bank.losses),
    mentorships: sim.chars.filter(person => person.mentor).length,
    diasporas: sum(sim.cities, city => city.diasporas?.length || 0),
    returned: sum(sim.cities, city => sum(city.diasporas || [], row => row.returned)),
    technicalManuscripts: sim.manuscripts?.filter(work => work.technique).length || 0,
    mediations: sim.wars.filter(war => war.mediation).length,
  } : undefined;
  const foundationsState = world => JSON.stringify(world.finalFoundationsData,
    (_key, value) => value && Object.prototype.toString.call(value) === "[object Map]" ? [...value] : value);
  const foundations = config.finalFoundations && sim.finalFoundationsData ? JSON.parse(foundationsState(sim)) : undefined;
  const humanState = world => JSON.stringify({ banks: world.urbanBanks, labor: world.cities.map(city => city.labor),
    diasporas: world.cities.map(city => city.diasporas), mentors: world.chars.flatMap(person => person.mentor ? [person.mentor] : []),
    manuscripts: world.manuscripts, mediations: world.wars.flatMap(war => war.mediation ? [war.mediation] : []) });
  const power = config.agePower ? sim.powerMetrics() : undefined;
  const powerState = world => JSON.stringify({ power: world.powerData, ages: world.cities.map(c => c.ages), fuel: world.cities.map(c => c.fuel),
    health: world.cities.map(c => c.health), states: world.factions.map(f => [f.power, f.powerGrid]) },
    (_key, value) => value && Object.prototype.toString.call(value) === "[object Map]" ? [...value] : value);
  const institutions = sim.institutionMetrics?.();
  const environment = sim.environmentMetrics?.();
  const works = sim.greatWorksMetrics?.();
  const routes = sim.pathMetrics?.();
  const mythology = sim.mythologyMetrics();
  const civilization = config.partII ? {
    worksWritten: sim.manuscripts?.length ?? 0,
    copies: (sim.artifacts || []).filter(a => a.manuscript != null).length,
    copiesLost: (sim.artifacts || []).filter(a => a.manuscript != null && a.lost).length,
    translations: (sim.artifacts || []).filter(a => a.translatedFrom != null).length,
    contracts: (sim.greatWorks?.rows || []).flatMap(p => p.contracts || []).map(l => ({ ...l })),
    passages: sim.passages?.length || 0, captures: (sim.mapHist || []).filter(m => m.urban).length,
    manuscriptSamples: (sim.manuscripts || []).slice(0, 8).map(row => ({ ...row, copies: row.copies.slice() })),
  } : undefined;
  const rarity = { exposure: sim.rareExposureMetrics(), catalog: PX.RARE.map(({ k, tier, s, cool, once, every, at, tag, ext }) => ({
    k, tier, probabilityBeforeDecay: !every && !tag && !ext ? PX.RARE_TIERS[tier].p * (s || 1) : null, cool, once, every, at, tagged: !!tag, external: !!ext,
  })) };
  const populationChecks = { ...conservation };
  const phases = phaseMetrics(sim.phaseProfile);
  if (yearsMs.length) phases["año completo"] = phaseMetrics([["annual", yearsMs]]).annual;
  const strategy = { ...sim.strategyMetrics(), profile: Object.fromEntries(sim.strategyProfile) };
  strategy.evidence = national.evidence(sim, strategy);
  const historical = history.inspect(sim);
  historical.operations = phaseMetrics(Object.entries(sim.historyProfile).filter(([, samples]) => samples.length));
  const episodes = config.episodes ? history.select(sim, 8) : undefined;
  const dossier = config.dossier ? PX.Observer.dossier(sim) : undefined;
  for (const issue of sim.auditGenealogy()) record("genealogy:" + issue.code, issue);
  const persistence = {};
  if (config.save && !failure) {
    try {
      const end = performance.now();
      const profile = {};
      const blob = await PX.saveBlob(sim, { laboratory: true }, profile);
      persistence.bytes = blob.size;
      persistence.afterSave = process.memoryUsage();
      persistence.saveMs = rounded(performance.now() - end);
      persistence.encodeMs = rounded(profile.encodeMs);
      persistence.gzipMs = rounded(profile.gzipMs);
      const load = performance.now();
      const loadProfile = {};
      const { sim: another, rulesVersion } = await PX.loadBlob(blob, loadProfile);
      persistence.timing = { ...profile, ...loadProfile };
      persistence.rulesVersion = rulesVersion;
      another.historyDisabled = sim.historyDisabled;
      if (config.fullPathInvalidation) another.fullPathInvalidation = true;
      if (config.coarsePaths) another.coarsePathDependencies = true;
      persistence.loadMs = rounded(performance.now() - load);
      persistence.afterLoad = process.memoryUsage();
      persistence.sameDigest = digest(another) === final.digest;
      const archiveState = world => JSON.stringify(world.historyArchive && {
        since: world.historyArchive.since, records: [...world.historyArchive.records], summaries: [...world.historyArchive.summaries],
      });
      persistence.sameHistory = archiveState(sim) === archiveState(another);
      const strategicState = world => world.national && JSON.stringify({ ...world.national, states: [...world.national.states] });
      persistence.sameStrategy = strategicState(sim) === strategicState(another);
      persistence.sameInstitutionProducers = producerDigest(another) === final.producerDigest;
      persistence.sameInstitutions = JSON.stringify(sim.institutions) === JSON.stringify(another.institutions);
      persistence.sameEnvironment = environmentalState(sim) === environmentalState(another);
      persistence.sameWorks = JSON.stringify(sim.greatWorks) === JSON.stringify(another.greatWorks);
      persistence.sameMythology = JSON.stringify(sim.mythology) === JSON.stringify(another.mythology);
      persistence.samePhysical = physicalDigest(another) === final.physicalDigest;
      if (config.humanAge) persistence.sameHumanAge = humanState(sim) === humanState(another);
      if (config.finalFoundations) persistence.sameFoundations = foundationsState(sim) === foundationsState(another);
      if (config.agePower) persistence.samePower = powerState(sim) === powerState(another);
      if (config.strategyBytes && another.national) {
        // Copia aislada del mundo recargado. Medir el mismo grafo sin el registro lateral.
        const savedStrategy = another.national;
        try {
          delete another.national;
          const stripped = await PX.saveBlob(another, { laboratory: true });
          persistence.withoutStrategyBytes = stripped.size;
          persistence.strategyBytes = blob.size - stripped.size;
        } finally { another.national = savedStrategy; }
      }
      if (config.collections.length) {
        persistence.collections = {};
        for (const key of config.collections) {
          const value = another[key];
          if (value == null) continue;
          const sample = Object.assign(Object.create(Object.getPrototypeOf(another)), another);
          delete sample[key];
          const stripped = await PX.saveBlob(sample, { laboratory: true });
          persistence.collections[key] = { entries: value.size ?? value.length ?? value.records?.size ?? null,
            withoutBytes: stripped.size, marginalBytes: blob.size - stripped.size };
          if (key === "environment") {
            sample.environment = { ...value, regions: value.regions.map(region => ({ ...region, series: [] })) };
            const past = await PX.saveBlob(sample, { laboratory: true });
            persistence.collections[key].snapshotBytes = blob.size - past.size;
          }
        }
      }
      if (!sim.pending) {
        sim.step(); another.step();
        persistence.sameNextYear = digest(another) === digest(sim);
        persistence.sameNextInstitutionProducers = producerDigest(another) === producerDigest(sim);
        persistence.sameNextInstitutions = JSON.stringify(sim.institutions) === JSON.stringify(another.institutions);
        persistence.sameNextEnvironment = environmentalState(sim) === environmentalState(another);
        persistence.sameNextWorks = JSON.stringify(sim.greatWorks) === JSON.stringify(another.greatWorks);
        persistence.sameNextMythology = JSON.stringify(sim.mythology) === JSON.stringify(another.mythology);
        persistence.sameNextPhysical = physicalDigest(another) === physicalDigest(sim);
        if (config.humanAge) persistence.sameNextHumanAge = humanState(sim) === humanState(another);
        if (config.finalFoundations) persistence.sameNextFoundations = foundationsState(sim) === foundationsState(another);
        if (config.agePower) persistence.sameNextPower = powerState(sim) === powerState(another);
        if (config.resumeYears > 1) {
          const lastYear = final.year + config.resumeYears;
          while (sim.year < lastYear && !sim.pending && !another.pending) { sim.step(); another.step(); }
          persistence.continuation = { target: lastYear, year: sim.year, loadedYear: another.year,
            same: sim.year === lastYear && another.year === lastYear && digest(sim) === digest(another) &&
              producerDigest(sim) === producerDigest(another) && physicalDigest(sim) === physicalDigest(another) &&
              foundationsState(sim) === foundationsState(another) && (!config.agePower || powerState(sim) === powerState(another)) };
        }
      }
    } catch (error) { persistence.error = error.stack; }
  }
  return { configuration: config, version: { format: PX.SAVE_FORMAT, rules: PX.rulesFor(sim) },
    final, checkpoints, elapsedMs, phases, heap, rss: { endMiB: rounded(measuredRssMiB()), sampledPeakMiB: rounded(rssPeakSample), processPeakKiB: process.resourceUsage().maxRSS },
    history: historical, strategy, institutions, environment, works, routes, workAudit: config.workAudit ? attempts : undefined, mythology, civilization, humanAge, foundations, power, observations, instrumentation, political, rarity, episodes, dossier, anomalyCounts, anomalyExamples, populationChecks, errors: engine.errors, failure, directedIntervention: injected, persistence, omittedScripts: engine.omittedScripts };
}

function compare(run, prior) {
  const candidate = Array.isArray(prior.runs) ? prior.runs.find(r => r.configuration.seed === run.configuration.seed
    && r.configuration.scenario === run.configuration.scenario && r.configuration.size === run.configuration.size
    && r.configuration.trial === run.configuration.trial && r.final.year === run.final.year) : prior;
  if (!candidate?.final) return { available: false };
  if (!candidate.configuration && (candidate.seed !== run.configuration.seed || candidate.scenario !== run.configuration.scenario
      || candidate.size !== run.configuration.size || candidate.final.year !== run.final.year
      || (candidate.variant || candidate.intervention || "natural") !== run.configuration.trial)) return { available: false };
  const b = candidate.final;
  return { available: true, priorDigest: b.digest, sameDigest: b.digest === run.final.digest,
    samePhysical: b.physicalDigest == null ? undefined : b.physicalDigest === run.final.physicalDigest,
    sameInstitutionProducers: b.producerDigest == null ? undefined : b.producerDigest === run.final.producerDigest,
    sameRng: b.rng === run.final.rng, sameEventSerial: b.eventSerial === run.final.eventSerial,
    population: run.final.population - b.population, activeCities: run.final.cities[0] - b.cities[0],
    activeStates: run.final.states[0] - b.states[0], wars: run.final.wars[1] - b.wars[1],
    historicalPeople: run.final.characters[1] - b.characters[1], events: run.final.eventSerial - b.eventSerial };
}

function csv(runs) {
  const columns = ["seed", "scenario", "size", "trial", "year", "population", "activeCities", "historicalCities", "activeStates", "historicalStates", "concentrationCities", "concentrationTiles", "concentrationPopulation", "wars", "meanWarDuration", "cultures", "religions", "living", "historicalPeople", "houses", "era", "events", "chronicle", "naturalMyths", "directedMyths", "elapsedMs", "saveBytes", "rssMiB", "anomalies", "mode", "history", "records", "edges", "anchors", "missing", "retracted", "depth", "strategy", "adopted", "completed", "failed", "abandoned", "reviews", "continuity", "phase", "phaseCount", "phaseTotalMs", "phaseP95Ms"];
  columns.splice(-4, 0, "environment", "fertility", "forest", "water", "remainingMetal", "extractedMetal", "exhausted", "migrants", "investments");
  columns.splice(-4, 0, "worksMode", "proposedWorks", "foundedWorks", "completedWorks", "abandonedWorks", "worksCoins", "worksWood", "worksMetal", "worksLabor", "worksMaintenance");
  return [columns, ...runs.flatMap(r => {
    const f = r.final, c = r.configuration;
    const row = [c.seed, c.scenario, c.size, c.trial, f.year, f.population, ...f.cities, ...f.states, f.concentrationCities, f.concentrationTiles, f.concentrationPopulation, f.wars[1],
      f.warDuration.mean, f.cultures[0], f.religions[0], ...f.characters, f.houses, f.era[0], f.eventSerial, f.chronicle, f.mythic.natural.length, f.mythic.directed.length,
      r.elapsedMs, r.persistence.bytes, r.rss.endMiB, sum(Object.values(r.anomalyCounts), n => n), f.state,
      r.history.enabled, r.history.records, r.history.edges, r.history.anchors, r.history.absent, r.history.retracted, r.history.maximumDepth,
      c.strategy, r.strategy.outcomes?.adopted, r.strategy.outcomes?.completed, r.strategy.outcomes?.failed,
      r.strategy.outcomes?.abandoned, r.strategy.reviews, r.strategy.continuity, c.environment, r.environment?.fertility, r.environment?.forest,
      r.environment?.water, r.environment?.reserve, r.environment?.stats?.metalExtracted, r.environment?.exhausted,
      r.environment?.stats?.migrants, r.environment?.stats?.investments, c.works, r.works?.stats?.proposed, r.works?.stats?.founded,
      r.works?.stats?.completed, r.works?.stats?.abandoned, r.works?.stats?.coins, r.works?.stats?.wood, r.works?.stats?.metal,
      r.works?.stats?.labor, r.works?.stats?.maintenance];
    return [[...row], ...Object.entries(r.phases).map(([name, p]) => [...row, name, p.count, p.totalMs, p.p95Ms])];
  })].map(row => columns.map((_, i) => row[i] ?? "").join(",")).join("\n") + "\n";
}

(async () => {
  if (values.help) return console.log("Pixel Eras Laboratory\nnode tools/laboratory.cjs --seed 42,43 --years 1000 --strategy active --institutions active --environment active --works active --mythology shadow --renaissance --work-audit obras.ndjson --save --json resultados.json --csv metricas.csv\nModos: off, shadow, active. --works-families irrigation,transport,restoration,library selecciona los pilotos. Usa --save --collection-bytes environment,institutions,greatWorks para medir tamaños marginales. --history-off mide la simulación sin archivo causal.");
  const seeds = values.seed.split(",").map(Number), years = Number(values.years), trial = values.trial;
  const resumeYears = Number(values["resume-years"]);
  if (!Number.isInteger(resumeYears) || resumeYears < 1 || resumeYears > 1000 ||
      resumeYears > 1 && !values.save) throw new Error("Horizonte de continuación inválido");
  if (values.seed.split(",").some(value => value.trim() === "") || seeds.some(n => !Number.isInteger(n) || n < 0 || n > 0xffffffff)
      || !Number.isInteger(years) || years < 1 || years > 20000 || !["natural", "no-resources", "hegemonia"].includes(trial)
        && !variants.has(trial) && !(trial.startsWith("demi:") && demi.has(trial.slice(5)))) throw new Error("Semilla, horizonte o ensayo inválido");
  if (!["off", "shadow", "active"].includes(values.strategy)) throw new Error("Modo estratégico inválido");
  const collections = values["collection-bytes"]?.split(",") || [];
  const institutionFamilies = values["institution-families"].split(",");
  const environmentFamilies = values["environment-families"].split(",");
  const workFamilies = values["works-families"] === "all" || !values["works-families"] && values["age-of-power"]
    ? null : (values["works-families"] || "irrigation,transport,restoration,library").split(",");
  if (collections.some(key => !["national", "historyArchive", "eventAnchors", "houses2", "institutions", "chars", "cities", "wars", "environment", "greatWorks", "mythology"].includes(key))) {
    throw new Error("Colección no disponible para la medición marginal");
  }
  const configured = [values.json, values.csv, values.episodes, values.dossier, values["strategy-stories"], values["work-audit"]].filter(Boolean);
  if (configured.some((file, i) => fs.existsSync(file) || configured.findIndex(other => path.resolve(other) === path.resolve(file)) !== i)
      || values.json && path.extname(values.json).toLowerCase() !== ".json"
      || values.csv && path.extname(values.csv).toLowerCase() !== ".csv"
      || [values.episodes, values.dossier, values["strategy-stories"]].some(file => file && path.extname(file).toLowerCase() !== ".md")) throw new Error("Elige rutas nuevas con extensión .json, .csv o .md");
  const reference = values.compare ? JSON.parse(fs.readFileSync(values.compare, "utf8").replace(/^\uFEFF/, "")) : null;
  if (values["work-audit"]) fs.writeFileSync(values["work-audit"], "", { flag: "wx" });
  const runs = [];
  for (const seed of seeds) {
    const result = await run({ seed, scenario: values.scenario, size: values.size, years, trial, save: values.save || false, resumeYears,
      history: !values["history-off"], episodes: !!values.episodes, dossier: !!values.dossier, strategy: values.strategy,
      strategyBytes: !!values["strategy-bytes"], collections, institutions: values.institutions, institutionFamilies,
      environment: values.environment, environmentFamilies, works: values.works, workFamilies, mythology: values.mythology, renaissance: !!values.renaissance || !!values["part-ii"] || !!values["human-age"] || !!values["age-of-power"], partII: !!values["part-ii"] || !!values["human-age"] || !!values["final-foundations"] || !!values["age-of-power"], humanAge: !!values["human-age"] || !!values["final-foundations"] || !!values["age-of-power"], finalFoundations: !!values["final-foundations"] || !!values["age-of-power"], agePower: !!values["age-of-power"], coarsePaths: !!values["coarse-paths"], pathProfile: !!values["path-profile"],
      profileHuman: !!values["profile-human"], exposure: !!values.exposure, politicalAudit: !!values["political-audit"],
      fullPathInvalidation: !!values["full-path-invalidation"], auditInvariants: !!values["audit-invariants"], workAudit: values["work-audit"] });
    if (reference) result.comparison = compare(result, reference);
    runs.push(result);
  }
  const report = { laboratory: "Pixel Eras", node: process.version,
    host: { platform: process.platform, release: os.release(), architecture: process.arch, logicalCPUs: os.cpus().length,
      cpu: os.cpus()[0]?.model, memoryBytes: os.totalmem() }, runs };
  const json = JSON.stringify(report, null, 2) + "\n";
  if (values.json) fs.writeFileSync(values.json, json, { flag: "wx" }); else process.stdout.write(json);
  if (values.csv) fs.writeFileSync(values.csv, csv(runs), { flag: "wx" });
  if (values.episodes) fs.writeFileSync(values.episodes, history.markdown(runs), { flag: "wx" });
  if (values.dossier) fs.writeFileSync(values.dossier, history.dossierMarkdown(runs), { flag: "wx" });
  if (values["strategy-stories"]) fs.writeFileSync(values["strategy-stories"], national.stories(runs), { flag: "wx" });
  if (runs.some(r => r.failure || r.errors.length || r.persistence.error || r.persistence.sameDigest === false || r.persistence.sameNextYear === false
      || r.persistence.sameMythology === false || r.persistence.sameNextMythology === false
      || r.persistence.sameHistory === false || r.persistence.sameStrategy === false || r.persistence.samePower === false
      || r.persistence.sameNextPower === false || r.history.orderErrors)) process.exitCode = 1;
})().catch(error => { console.error(error.stack || error); process.exitCode = 1; });
