"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loadEngine, digest } = require("../tools/engine.cjs");

function world(mode = "active", families = ["irrigation"]) {
  const engine = loadEngine();
  const sim = engine.create({ seed: 42 });
  sim.year = 201;
  sim.initLand();
  sim.setEnvironmentMode("active");
  sim.setGreatWorksMode(mode, families);
  const city = sim.cities[0], state = sim.factions[city.faction];
  const region = sim.environmentAt(city.x, city.y);
  city.level = 3; city.pop = 900; city.fields = [city.i, city.i + 1, city.i + sim.w.W];
  state.gold = 600; state.era = 4; state.invs = { riego: { y: 101 } };
  region.river = 0.1; region.water = 0.8; region.fertility = 0.7;
  supply(city);
  return { ...engine, sim, city, state, region, location: { region: region.id, fields: 3, need: 0.25 } };
}
function supply(city) { city.eco = { p: [600, 60, 42, 0, 0], n: [800, 15, 12, 0, 0], sat: [0.75, 1, 1, 1, 1] }; }
function pulse(sim, city) { sim.greatWorksMarket(new Map([[city.faction, [city]]])); }
function build(sim, city, p) {
  for (let i = 0; i < 12 && p.completed == null; i++) { pulse(sim, city); if (!p.completed) { sim.year += 5; supply(city); } }
  assert.ok(p.completed > p.start);
}
async function verifyWorkRoundTrip(PX, sim, p, state) {
  const { sim: copy } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(JSON.stringify(copy.greatWork(p.id)), JSON.stringify(p));
  assert.equal(copy.factions[state.id].gold, state.gold);
  assert.equal(copy.factions[state.id].wars, state.wars);
}

test("El riego exige técnica, fondos y excedentes antes de aprobar la propuesta", () => {
  const { sim, city, state, location } = world();
  state.gold = 10;
  assert.equal(sim.greatWorksProposal("irrigation", city, state, location), null);
  assert.equal(state.gold, 10);
  state.gold = 600; state.invs = {};
  assert.equal(sim.greatWorksProposal("irrigation", city, state, location), null);
  state.invs.riego = { y: 180 }; city.eco.p[2] = city.eco.n[2];
  assert.equal(sim.greatWorksProposal("irrigation", city, state, location), null);
  assert.equal(sim.greatWorks.rows.length, 0);
});

test("Cada etapa consume excedente y trabajo una vez y la obra terminada produce riego", () => {
  const { sim, city, state, region, location } = world();
  const p = sim.greatWorksProposal("irrigation", city, state, location);
  const residents = city.pop;
  pulse(sim, city);
  assert.ok(p.progress > 0 && p.progress < p.required);
  const first = p.progress, money = state.gold;
  assert.ok(city.eco.p[1] < 60 && city.eco.p[2] < 42 && city.eco.p[0] < 600);
  pulse(sim, city);
  assert.equal(p.progress, first);
  assert.equal(state.gold, money);
  sim.year += 5; supply(city);
  build(sim, city, p);
  assert.equal(city.pop, residents);
  assert.equal(600 - state.gold, p.paid);
  assert.equal(p.progress, p.required);
  assert.equal(p.labor, p.required);
  assert.ok(sim.greatWorksIrrigation(city, region) > 0);
  assert.equal(sim.historyQuery(p.lastEvent).entry.rule, "greatWorks.completed");
});

test("El mantenimiento cierra y recupera la misma obra, con cosecha sin sumar dos mejoras", async () => {
  const { sim, PX, city, state, region, location } = world();
  const p = sim.greatWorksProposal("irrigation", city, state, location);
  build(sim, city, p);
  const existing = { until: sim.year + 40 };
  sim.environment.recentCities.set(city.id, { works: existing });
  const previous = state.gold;
  const expected = 100 * (region.fertility * 0.916 + Math.max(0.08, sim.greatWorksIrrigation(city, region)));
  assert.ok(Math.abs(sim.environmentCrop(city, state, 100) - expected) < 1e-8);
  sim.environment.recentCities.delete(city.id);
  sim.environmentCrop(city, state, 100);
  assert.ok(p.recoveredGrain > 0);
  assert.equal(p.recoveredGrain, sim.greatWorks.stats["irrigation/grain"]);
  const cropRecord = PX.Observer.records(sim).find(row => row.name === "Mayor recuperación agrícola registrada");
  assert.equal(cropRecord.ref.id, p.id);
  assert.equal(cropRecord.value, p.recoveredGrain);
  assert.equal(state.gold, previous);
  state.gold = 0;
  for (let i = 0; i < 5; i++) { sim.year += 5; supply(city); pulse(sim, city); }
  assert.equal(p.status, "closed");
  assert.equal(sim.greatWorksIrrigation(city, region), 0);
  await verifyWorkRoundTrip(PX, sim, p, state);
  state.gold = 600;
  sim.year += 5; supply(city); pulse(sim, city);
  assert.equal(p.status, "operational");
  assert.equal(p.restorations, 1);
  assert.equal(sim.greatWork(p.id), p);
  await verifyWorkRoundTrip(PX, sim, p, state);
});

test("La sucesión, guerra y falta de recursos dejan rastro sin duplicar pagos", async () => {
  const { sim, PX, city, state, location } = world();
  const p = sim.greatWorksProposal("irrigation", city, state, location);
  pulse(sim, city); sim.year += 5; supply(city);
  state.ruler = sim.cities[1].founder ?? (state.ruler + 1);
  state.wars = 1; city.stability = 0.35;
  const paid = p.paid;
  pulse(sim, city);
  assert.equal(p.status, "suspended");
  assert.equal(p.paid, paid);
  assert.equal(p.successions, 1);
  await verifyWorkRoundTrip(PX, sim, p, state);
  sim.year += 35;
  pulse(sim, city);
  assert.equal(p.status, "abandoned");
  assert.equal(p.paid, paid);
  assert.equal(p.abandonedSince, sim.year);
  await verifyWorkRoundTrip(PX, sim, p, state);
});

test("El guardado en construcción conserva la contabilidad y sombra no altera la huella", async () => {
  const off = world("off"), shadow = world("shadow"), run = world();
  for (let i = 0; i < 30; i++) { off.sim.step(); shadow.sim.step(); }
  assert.equal(digest(off.sim), digest(shadow.sim));
  const { sim, PX, city, state, location } = run;
  const p = sim.greatWorksProposal("irrigation", city, state, location);
  await verifyWorkRoundTrip(PX, sim, p, state);
  pulse(sim, city);
  const { sim: loaded, rulesVersion } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(rulesVersion, 6);
  assert.equal(JSON.stringify(sim.greatWork(p.id)), JSON.stringify(loaded.greatWork(p.id)));
  sim.step(); loaded.step();
  assert.equal(digest(sim), digest(loaded));
});

test("La calzada mejora un corredor real, invalida alternativas terrestres y deja las marítimas intactas", () => {
  const { sim, PX, city, state } = world("active", ["transport"]);
  state.invs.rueda = { y: 150 };
  const other = sim.cities[1];
  const route = new PX.Pather(sim.w).find(city.i, other.i, "land");
  assert.ok(route?.length > 3);
  other.faction = state.id;
  for (const t of route) sim.cityOf[t] = city.id;
  const key = city.id * 100000 + other.id;
  const p = sim.greatWorksProposal("transport", city, state, { other: other.id, route: key, tiles: route });
  sim.pathCache.set("landFixture", null);
  sim.pathCache.set("seaFixture", null);
  build(sim, city, p);
  assert.equal(sim.pathCache.has("landFixture"), false);
  assert.equal(sim.pathCache.has("seaFixture"), true);
  assert.ok(sim.greatWorksTradeFactor(key, false) > 1);
  assert.equal(sim.greatWorksTradeFactor(key, true), 1);
  const reference = new PX.Pather(sim.w);
  reference.land = sim.land;
  reference.workRoad = sim.greatWorksRoadTiles();
  assert.equal(JSON.stringify(sim.pathBetween(city.i, other.i, "land")), JSON.stringify(PX.mkTrack(sim.w, reference.find(city.i, other.i, "land"))));
  state.gold = 0;
  for (let i = 0; i < 5; i++) { sim.year += 5; supply(city); pulse(sim, city); }
  assert.equal(sim.greatWorksRoadTiles(), null);
  assert.equal(sim.greatWorksTradeFactor(key, false), 1);
});

test("Restauración pagada recupera suelo y cobertura gradualmente dentro de sus límites", () => {
  const { sim, PX, city, state, region } = world("active", ["restoration"]);
  state.invs.agricultura = { y: 150 };
  region.naturalForest = Math.floor(region.land / 2); region.cleared = 0; region.cover = 0;
  region.field = 0; region.degradation = 0.4; region.fertility = 0.6;
  const p = sim.greatWorksProposal("restoration", city, state, { region: region.id, fertility: region.fertility, forest: region.cover });
  build(sim, city, p);
  sim.year += (5 - (sim.year + region.id) % 5) % 5 + 5;
  sim.environmentStep();
  assert.ok(region.fertility > 0.6 && region.fertility < 0.72);
  assert.ok(region.cover > 0 && region.cover <= region.naturalForest / region.land);
  assert.ok(sim.greatWorks.stats["restoration/soil"] > 0);
  assert.equal(p.recoveredSoil, sim.greatWorks.stats["restoration/soil"]);
  assert.equal(p.recoveredForest, sim.greatWorks.stats["restoration/forest"]);
  const forestRecord = PX.Observer.records(sim).find(row => row.name === "Mayor restauración forestal registrada");
  assert.equal(forestRecord.ref.id, p.id);
  assert.equal(forestRecord.value, p.recoveredForest * 100);
  assert.equal(sim.greatWork(p.id), p);
});

test("Una biblioteca aumenta la actividad escolar existente y pierde esa función si la institución cambia de sede", () => {
  const { sim, city, state } = world("active", ["library"]);
  sim.setInstitutionMode("active");
  state.invs.escritura = { y: 150 };
  const author = sim.chars[state.ruler];
  author.fig = { k: "sabio", works: [{ n: "Geometría" }, { n: "Cartas" }] };
  city.school = { n: "Academia", y: 160, by: author.id, f: state.id };
  const operator = sim.institutionFound("school", city.school, city.id);
  const p = sim.greatWorksProposal("library", city, state, { institution: operator.id, designer: author.id, works: 2 });
  const prior = sim.ethosTech(state);
  build(sim, city, p);
  assert.ok(sim.ethosTech(state) > prior);
  assert.equal(p.operator, operator.id);
  assert.equal(operator.source, city.school);
  const target = sim.cities[1];
  target.school = city.school; city.school = null;
  sim.institutionSeatChanged(target.school, target.id, "exilio");
  assert.equal(sim.greatWorksAcademic(city), 0);
  assert.equal(sim.institutionOf(target.school), operator);
  assert.equal(sim.greatWork(p.id).city, city.id);
});

test("Dos obras comparten tesoro, excedentes y capacidad de trabajo sin doble uso", () => {
  const { sim, city, state, region, location } = world("active", ["irrigation", "restoration"]);
  state.invs.agricultura = { y: 150 };
  const first = sim.greatWorksProposal("irrigation", city, state, location);
  const second = sim.greatWorksProposal("restoration", city, state, { region: region.id });
  const wood = city.eco.p[1], metal = city.eco.p[2], grain = city.eco.p[0];
  state.gold = 63;
  pulse(sim, city);
  assert.equal(first.progress + second.progress, 6);
  assert.ok(first.progress > 0 && second.progress > 0);
  assert.equal(63 - state.gold, first.paid + second.paid);
  assert.ok(Math.abs(wood - city.eco.p[1] - first.material.wood - second.material.wood) < 1e-6);
  assert.ok(Math.abs(metal - city.eco.p[2] - first.material.metal - second.material.metal) < 1e-6);
  assert.equal(grain - city.eco.p[0], (first.labor + second.labor) * 0.25);
});

test("Una obra sigue sujeta a la nueva soberanía tras desaparecer el Estado fundador", () => {
  const { sim, city, state, location } = world();
  const p = sim.greatWorksProposal("irrigation", city, state, location);
  pulse(sim, city); sim.year += 5; supply(city);
  const other = sim.factions.find(f => f.alive && f.id !== state.id);
  other.era = 3; other.gold = 600; other.invs = { riego: { y: 200 } };
  sim.transferCity(city, other, true);
  sim.reconcileCityOwners();
  const oldGold = state.gold;
  pulse(sim, city);
  assert.equal(sim.greatWork(p.id), p);
  assert.equal(p.owner, other.id);
  assert.equal(p.foundedBy, state.id);
  assert.equal(state.gold, oldGold);
  assert.ok(p.sponsors.includes(other.id));
  assert.equal(p.sovereigntyChanges, 1);
  sim.destroyFaction(state);
  sim.year += 5;
  supply(city);
  pulse(sim, city);
  assert.equal(state.alive, false);
  assert.equal(p.foundedBy, state.id);
  assert.equal(p.owner, other.id);
  assert.equal(p.status, "construction");
});

test("Un fallo durante el pulso de obras impide guardar y permite volver al último checkpoint", async () => {
  const { sim, PX, city, state, location } = world();
  const p = sim.greatWorksProposal("irrigation", city, state, location);
  sim.year = 205;
  const checkpoint = await PX.saveBlob(sim);
  sim.greatWorksMarket = () => { state.gold -= 4; throw new Error("fallo de obra dirigido"); };
  assert.throws(() => sim.step(), /fallo de obra dirigido/);
  await assert.rejects(PX.saveBlob(sim), /años completos/);
  const loaded = await PX.loadBlob(checkpoint);
  assert.equal(loaded.sim.greatWork(p.id).paid, 0);
  assert.equal(loaded.sim.factions[state.id].gold, 600);
  assert.doesNotThrow(() => loaded.sim.step());
});
