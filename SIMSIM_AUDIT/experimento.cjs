"use strict";
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const crypto = require("node:crypto");
const { gzipSync, gunzipSync } = require("node:zlib");
const root = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(match => match[1]);
const omit = new Set(["js/main.js", "js/director.js", "js/ux.js"]);
const args = process.argv.slice(2);
const [seedText = "42", endText = "1000", scenario = "continente", variant = "", intervention = ""] = args;
const seed = Number(seedText);
const end = Number(endText);
let sim;
const errors = new Map();
const reportError = (...values) => {
  const signature = values.map(value => value?.stack?.split("\n").slice(0, 4).join("\n") || String(value)).join(" ");
  const group = errors.get(signature) || { signature, firstYear: sim?.year, count: 0 };
  group.lastYear = sim?.year;
  group.count++;
  errors.set(signature, group);
};
const nothing = () => {};
function element() {
  return { appendChild: nothing, insertBefore: nothing, after: nothing, before: nothing, addEventListener: nothing,
    classList: { add: nothing, remove: nothing, toggle: nothing, contains: () => true },
    querySelector: () => null, querySelectorAll: () => [] };
}
const sandbox = vm.createContext({
  console: { ...console, error: reportError },
  performance, CompressionStream, DecompressionStream, Blob, Response, btoa, atob,
  document: { head: element(), body: element(), createElement: element,
    querySelector: selector => selector === "#btn-saves" ? element() : null, querySelectorAll: () => [], getElementById: id => id === "btn-saves" ? element() : null, addEventListener: nothing },
  localStorage: { getItem: () => null, setItem: nothing }, addEventListener: nothing,
  setInterval: nothing, setTimeout: nothing, requestAnimationFrame: nothing, GAME: { speed: 0 },
});
sandbox.window = sandbox;
for (const script of scripts.filter(script => !omit.has(script))) {
  vm.runInContext(fs.readFileSync(path.join(root, script), "utf8"), sandbox, { filename: script });
}
const { PX } = sandbox;
const size = "pequeno";
const counts = {};
const seen = new Set();
const anomalies = {};
const examples = {};
let lastEvent = 0;
let maximum = { cities: 0, dominance: 0 };
const record = (name, value) => {
  anomalies[name] = (anomalies[name] || 0) + 1;
  if (!(name in examples)) examples[name] = { year: sim.year, value };
};
function checkGenealogy() {
  const visiting = new Set(), checked = new Set();
  function visit(ch) {
    if (visiting.has(ch.id)) { record("parentCycle", ch.id); return; }
    if (checked.has(ch.id)) return;
    visiting.add(ch.id);
    for (const k of ["father", "mother"]) {
      const parent = sim.chars[ch[k]];
      if (ch[k] < 0) continue;
      if (!parent) { record("missingParent", [ch.id, k, ch[k]]); continue; }
      if (ch.born - parent.born < 12) record("parentAgeBelow12", [ch.id, ch.born, parent.id, parent.born]);
      if (parent.died != null && ch.born - parent.died > (k === "father" ? 1 : 0)) record("posthumousBirth", [ch.id, ch.born, parent.id, parent.died]);
      if (!parent.children.includes(ch.id)) record("missingChildBacklink", [ch.id, parent.id]);
      visit(parent);
    }
    if (ch.died != null && ch.died < ch.born) record("deathBeforeBirth", ch.id);
    for (const id of ch.children) {
      const child = sim.chars[id];
      if (!child || child.father !== ch.id && child.mother !== ch.id) record("invalidChildLink", [ch.id, id]);
    }
    for (const id of ch.spouses) {
      const spouse = sim.chars[id];
      if (!spouse?.spouses.includes(ch.id)) record("missingSpouseBacklink", [ch.id, id]);
    }
    visiting.delete(ch.id);
    checked.add(ch.id);
  }
  for (const ch of sim.chars) visit(ch);
}
function collect() {
  for (let i = sim.chron.length - 1; i >= 0 && sim.chron[i].id > lastEvent; i--) {
    const e = sim.chron[i];
    if (seen.has(e.id)) continue;
    seen.add(e.id);
    counts[e.type] = (counts[e.type] || 0) + 1;
  }
  lastEvent = sim.nextEid - 1;
  const occupied = new Set();
  for (const c of sim.cities) if (c.alive) {
    occupied.add(c.id);
    if (!Number.isFinite(c.pop) || c.pop < 0) record("invalidPopulationCityYears", [c.id, String(c.pop)]);
    if (!sim.factions[c.faction]?.alive) record("ownerInactiveCityYears", [c.id, c.faction]);
    if (c.faction >= 0 && !sim.factions[c.faction]?.cities.includes(c.id)) record("ownerListMissingCityYears", [c.id, c.faction]);
  }
  const active = sim.factions.filter(f => f.alive);
  const biggest = Math.max(0, ...active.map(f => f.cities.length));
  maximum.cities = Math.max(maximum.cities, occupied.size);
  if (occupied.size && biggest / occupied.size > maximum.dominance) {
    maximum.dominance = biggest / occupied.size;
    maximum.dominanceYear = sim.year;
  }
}
function summary() {
  const alive = list => list.filter(item => item.alive).length;
  const governments = Object.keys(PX.GOV);
  const active = sim.factions.filter(f => f.alive);
  const signature = [sim.year, sim.rng.s, sim.nextEid, sim.cities, sim.factions, sim.chars, sim.wars, sim.religions, sim.cultures, sim.chron];
  return { year: sim.year, rng: sim.rng.s, digest: crypto.createHash("sha256").update(JSON.stringify(signature)).digest("hex"),
    population: Math.round(sim.worldPop()), cities: [alive(sim.cities), sim.cities.length],
    states: [alive(sim.factions), sim.factions.length], governments: Object.fromEntries(governments.map(g => [g, active.filter(f => f.gov === g).length]).filter(x => x[1])),
    characters: [sim.living.length, sim.chars.length], houses: sim.houses.length,
    religions: [alive(sim.religions), sim.religions.length], cultures: [alive(sim.cultures), sim.cultures.length],
    wars: [sim.wars.filter(war => war.active).length, sim.wars.length],
    era: [sim.leadingEra(), sim.maxEra], chronicle: sim.chron.length, eventSerial: sim.nextEid - 1,
    archive: { myths: sim.myths?.length || 0, maps: sim.mapHist?.length || 0, items: sim.artifacts?.length || 0 },
    emperor: sim.empChar()?.emperor || null, demigods: (sim.demigods || []).map(id => ({ id, by: sim.chars[id].demigod.by, archetype: sim.chars[id].demigod.arq, terminal: sim.chars[id].demigod.done, died: sim.chars[id].died })),
  };
}
function advance() {
  const year = sim.year;
  sim.step();
  if (sim.year !== year + 1) throw Error("Year did not advance");
}
(async () => {
  const t0 = performance.now();
  const world = PX.generateWorld(scenario, seed, size);
  if (intervention === "focused") {
    const create = () => new PX.Sim(PX.generateWorld(scenario, seed, size), scenario, seed);
    const s = create();
    const [from, to] = s.cities;
    from.pop = 100;
    to.pop = 100;
    from.mix = [{ cul: from.culture, rel: from.religion, p: 0.95 }, { cul: from.culture, rel: to.religion, p: 0.05 }];
    const moved = s.movePeople(from, to, from.culture, to.religion, 20);
    const migration = { targetCohortBefore: 5, requested: 20, moved, totalAfter: from.pop + to.pop };

    const m = create();
    const [big, small] = m.cities;
    small.faction = big.faction;
    const populationBefore = big.pop + small.pop;
    const nativeCulture = big.culture;
    small.school = { n: "Escuela absorbida" };
    big.school = { n: "Escuela receptora" };
    const smallCulture = small.culture;
    m.mixOf(big);
    m.mixOf(small);
    m.mergeCity(big, small);
    const conurbation = { populationBefore, populationAfter: big.pop, oldId: small.id, successor: small.merged,
      nativeCulture, smallCulture, smallCultureShareAfter: m.shareOf(big, smallCulture), school: big.school.n };

    const c = create();
    const inland = c.cities.find(city => !city.coastal && city.port === -1);
    const climate = { foundInland: !!inland };
    if (inland) {
      inland.pop = 1000;
      c.year = 2000;
      c.eraFirstY = [];
      c.eraFirstY[8] = 1900;
      c.climate = { y0: 1950, y1: null, lost: 0 };
      c.climateStep();
      climate.port = inland.port;
      climate.populationAfter = inland.pop;
    }

    const p = create();
    p.auditShared1 = { value: 9 };
    p.auditShared2 = p.auditShared1;
    const blob = await PX.saveBlob(p, { audit: true });
    const loaded = await PX.loadBlob(blob);
    const raw = JSON.parse(gunzipSync(Buffer.from(await blob.arrayBuffer())));
    raw.v = 999;
    const unknown = await PX.loadBlob(new Blob([gzipSync(JSON.stringify(raw))]));
    const persistence = { sharedReferencePreserved: loaded.sim.auditShared1 === loaded.sim.auditShared2,
      unknownVersion: raw.v, unknownVersionAccepted: !!unknown.sim };
    console.log(JSON.stringify({ seed, scenario, size, migration, conurbation, climate, persistence,
      errors: [...errors.values()] }, null, 2));
    return;
  }
  if (intervention === "no-resources") {
    if (!world.res || !ArrayBuffer.isView(world.res)) throw Error("Unexpected world resource format");
    world.res.fill(-1);
  }
  sim = new PX.Sim(world, scenario, seed);
  collect();
  const checkpoints = [summary()];
  let interventionYear;
  let failure;
  try {
    while (sim.year < end) {
      advance();
      if (!interventionYear && variant && sim.year >= 100) {
        const city = sim.cities.find(c => c.alive && c.level >= 1);
        const character = city && (variant.startsWith("demi:") ? sim.spawnDemigod(city, "auditoria", variant.slice(5)) : sim.spawnEmperor(city, "auditoria", variant));
        if (character) interventionYear = sim.year;
      }
      collect();
      if ([100, 500, 1000, 2500, 5000, 7500].includes(sim.year) && sim.year < end) checkpoints.push(summary());
    }
  } catch (error) { failure = error.stack; }
  const elapsedMs = Math.round(performance.now() - t0);
  checkGenealogy();
  const final = summary();
  const persistence = {};
  if (!failure && sim.year <= 1000) {
    try {
      const original = sim;
      const blob = await PX.saveBlob(original, { audit: true });
      const loaded = await PX.loadBlob(blob);
      sim = loaded.sim;
      persistence.bytes = blob.size;
      persistence.meta = loaded.meta;
      persistence.sameProjection = summary().digest === final.digest;
      persistence.sameSharedEvent = !original.toastQ.length || sim.toastQ.length === 0;
      advance();
      const loadedNext = summary().digest;
      sim = original;
      advance();
      persistence.nextYearMatches = summary().digest === loadedNext;
    } catch (error) { persistence.failure = error.stack; }
  }
  console.log(JSON.stringify({ seed, scenario, size, requestedYear: end, variant, intervention, interventionYear, checkpoints, final,
    maximum, counts, anomalies, examples, elapsedMs, failure, errors: [...errors.values()], persistence,
    memoryMiB: Math.round(process.memoryUsage().rss / 1048576), scriptsLoaded: scripts.length - omit.size, scriptsOmitted: [...omit] }, null, 2));
})().catch(error => { console.error(error); process.exitCode = 1; });


