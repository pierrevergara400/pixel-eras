"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loadEngine, digest } = require("../tools/engine.cjs");

function world(mode, families) {
  const engine = loadEngine();
  const sim = engine.create({ seed: 42 });
  sim.setEnvironmentMode(mode, families);
  const city = sim.cities[0], state = sim.factions[city.faction];
  return { ...engine, sim, city, state, region: sim.environmentAt(city.x, city.y) };
}

test("Una mina entrega solo lo que extrae, conserva su reserva al cambiar de ciudad y queda agotada", () => {
  const { PX, sim, city } = world("active", ["mines"]);
  sim.initLand();
  const tile = city.i, next = sim.cities[1];
  sim.w.res[tile] = PX.RES.findIndex(r => r.k === "hierro");
  sim.setUse(tile, PX.USE.MINE, city.id);
  const first = sim.environmentMine(tile, city, 17), record = sim.environment.mines.get(tile);
  assert.equal(first, 17);
  assert.equal(sim.environmentMine(tile, city, 17), first);
  assert.equal(record.left, record.initial - 17);
  sim.setUse(tile, PX.USE.MINE, next.id);
  assert.equal(sim.environmentMine(tile, next, 99999), 0);
  sim.year += 5;
  assert.equal(sim.environmentMine(tile, next, 99999), record.initial - 17);
  assert.equal(record.left, 0);
  assert.equal(sim.environment.stats.metalExtracted, record.initial);
  sim.year += 5;
  assert.equal(sim.environmentMine(tile, next, 20), 0);
  assert.equal(sim.w.res[tile], PX.RES.findIndex(r => r.k === "hierro"));
});

test("Uso intensivo reduce fertilidad y bosque, el reposo los recupera y el grano incorpora una sola vez el suelo", () => {
  const { PX, sim, city, state, region } = world("active", ["soil", "forest"]);
  sim.initLand();
  const tiles = [];
  for (let tile = 0; tile < sim.w.biome.length; tile++) {
    const x = tile % sim.w.W, y = Math.floor(tile / sim.w.W);
    if (!PX.BIOMES[sim.w.biome[tile]].water && sim.environmentAt(x, y) === region) tiles.push(tile);
  }
  for (const tile of tiles) sim.setUse(tile, PX.USE.FIELD, city.id);
  const forestBefore = region.cover;
  for (let i = 0; i < 30; i++) { sim.year++; sim.environmentStep(); }
  const degraded = region.fertility;
  assert.ok(degraded < 0.8);
  assert.ok(region.cover <= forestBefore);
  assert.equal(sim.environmentCrop(city, state, 100), 100 * degraded);
  for (const tile of tiles) sim.setUse(tile, PX.USE.FALLOW, city.id);
  for (let i = 0; i < 100; i++) { sim.year++; sim.environmentStep(); }
  assert.ok(region.fertility > degraded);
  assert.ok(region.cover >= forestBefore - 0.001);
  assert.equal(sim.environmentMetrics().invalid, 0);
});

test("La ceniza original mantiene su efecto y una anomalía regional es acotada y reversible", () => {
  const { sim, city, state, region } = world("active", ["climate"]);
  sim.year = 90;
  const normal = sim.harvestAt(city.x, city.y);
  sim.addAshfall(city.x, city.y, 14, 0.2);
  const ash = sim.harvestAt(city.x, city.y);
  assert.ok(ash < normal);
  region.water = 0.72;
  assert.ok(sim.environmentCrop(city, state, 100 * ash) < 100 * ash);
  const beforeRng = sim.rng.s, wet = [];
  for (let i = 0; i < 90; i++) { sim.year++; sim.environmentStep(); wet.push(region.water); }
  assert.ok(Math.max(...wet) > 0.97);
  assert.ok(Math.min(...wet) >= 0.6);
  assert.equal(sim.rng.s, beforeRng);
  assert.ok(sim.ashfall[0].until < sim.year - 4);
});

test("Un traslado ambiental conserva residentes y cohortes con destino registrado", () => {
  const { sim, city, state, region } = world("active", ["climate", "migration"]);
  const target = sim.cities[1];
  target.faction = state.id; target.land = city.land;
  city.pop = 310; target.pop = 200; target.cap = 500;
  city.eco = { sat: [0.82] }; target.eco = { sat: [1] };
  sim.environment.recentCities.set(city.id, { year: sim.year, state: state.id, region: region.id, loss: 0.15 });
  sim.environment.recentCities.set(target.id, { year: sim.year, state: state.id, region: region.id, loss: 0 });
  sim.citiesNear = () => [target];
  const before = city.pop + target.pop;
  sim.environmentAfterMarket();
  assert.equal(city.pop + target.pop, before);
  assert.ok(target.pop > 200);
  const example = sim.environment.migrationStories[0];
  assert.equal(example.to, target.id);
  assert.equal(sim.historyQuery(example.event).entry.rule, "environment.migration");
  assert.ok(Math.abs(target.mix.reduce((total, cohort) => total + cohort.p, 0) - 1) < 1e-6);
});

test("El riego financiado usa el tesoro y la técnica existente. Una revisión estratégica observa cosechas propias", () => {
  const { sim, city, state, region } = world("active", ["soil", "adaptation"]);
  sim.year = 160; city.pop = 450; city.fields = [city.i]; state.gold = 400; state.invs = { riego: { y: 130 } };
  region.fertility = 0.72;
  const output = sim.environmentCrop(city, state, 100);
  assert.ok(output > 72 && output <= 80);
  assert.equal(state.gold, 400 - 32 - city.level * 4);
  const balance = state.gold;
  sim.environmentCrop(city, state, 100);
  assert.equal(state.gold, balance);
  sim.setStrategyMode("active");
  sim.strategyStep();
  assert.ok(sim.environmentKnown(state).loss >= 0.09);
  assert.ok(sim.strategyOf(state.id).plans.some(p => p.family === "survival"));
  assert.ok(sim.environmentCreditExposure({ seat: city.id, branches: [] }, state).sites > 0);
});

test("Una casa expuesta deniega crédito por la cosecha de su sede sin tocar saldos ni préstamos", () => {
  const { sim, city, state, region } = world("active", ["soil"]);
  sim.year = 200;
  sim.setInstitutionMode("active");
  const house = sim.foundTradeHouse(city);
  house.wealth = 130;
  const before = state.gold;
  region.fertility = 0.75;
  sim.environmentCrop(city, state, 200);
  assert.equal(sim.institutionCredit(house, state, 40, { tot: 200 }), true);
  assert.equal(sim.environment.stats.creditDecisions, 1);
  assert.equal(state.gold, before);
  assert.equal(house.wealth, 130);
  assert.equal(house.loans.length, 0);
  assert.equal(sim.institutions.examples.at(-1).crop.loss, 0.25);
});

test("Sombra conserva proyección y reglas de legado; la simulación activa recargada reproduce su siguiente año", async () => {
  const off = world("off"), shadow = world("shadow"), on = world("active");
  for (let i = 0; i < 65; i++) { off.sim.step(); shadow.sim.step(); on.sim.step(); }
  assert.equal(digest(off.sim), digest(shadow.sim));
  assert.equal(off.sim.nextEid, shadow.sim.nextEid);
  for (const layer of ["biome", "land", "elev", "river", "coast", "res"]) {
    assert.deepEqual(Array.from(on.sim.w[layer]), Array.from(off.sim.w[layer]));
  }
  const legacy = await off.PX.loadBlob(await off.PX.saveBlob(off.sim));
  assert.equal(legacy.sim.environment, undefined);
  const loaded = await on.PX.loadBlob(await on.PX.saveBlob(on.sim));
  assert.equal(loaded.rulesVersion, 5);
  on.sim.step(); loaded.sim.step();
  assert.equal(digest(on.sim), digest(loaded.sim));
  assert.equal(JSON.stringify(on.sim.environmentMetrics()), JSON.stringify(loaded.sim.environmentMetrics()));
  const checkpoint = await on.PX.saveBlob(on.sim);
  on.sim.environmentStep = () => { throw new Error("fallo ambiental de prueba"); };
  assert.throws(() => on.sim.step(), /fallo ambiental de prueba/);
  await assert.rejects(on.PX.saveBlob(on.sim), /años completos/);
  assert.doesNotThrow(() => loaded.sim.step());
  assert.equal((await on.PX.loadBlob(checkpoint)).rulesVersion, 5);
});
