"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loadEngine, digest } = require("../tools/engine.cjs");

const cityPair = sim => [sim.cities[0], sim.cities.find(c => c.faction !== sim.cities[0].faction)];
function school(sim, city) {
  const state = sim.factions[city.faction];
  city.school = { n: "Escuela", y: sim.year, by: state.ruler, f: state.id };
  return sim.institutionFound("school", city.school, city.id);
}

test("La invalidación regional conserva rutas lejanas y recalcula costes leídos por A* y el alisado", () => {
  const { create, PX } = loadEngine();
  const sim = create({ renaissance: true });
  sim.initLand();
  const start = sim.cities[0].i, goal = start + 5;
  const paths = (mode, budget) => sim.pathBetween(start, goal, mode, budget);
  const first = paths("land", 400);
  const key = [...sim.pathCache.keys()][0];
  const outside = sim.pather.regions[start] > 16 ? 0 : sim.w.W * sim.w.H - 1;
  sim.invalidateLandPaths([outside]);
  assert.ok(sim.pathCache.has(key));
  assert.equal(paths("land", 400), first);
  sim.land.road[start + 1] = 3;
  sim.invalidateLandPaths([start + 1]);
  const changed = paths("land", 400);
  const fresh = new PX.Pather(sim.w);
  fresh.land = sim.land;
  const path = fresh.find(start, goal, "land", 400);
  assert.equal(JSON.stringify(changed), JSON.stringify(path ? PX.mkTrack(sim.w, path) : null));
});

test("Cambiar caché global por regional conserva proyección, azar y serial de reglas 8", () => {
  const a = loadEngine().create({ seed: 43, renaissance: true });
  const b = loadEngine().create({ seed: 43, renaissance: true });
  b.fullPathInvalidation = true;
  while (a.year < 280) { a.step(); b.step(); }
  assert.equal(digest(a), digest(b));
  assert.deepEqual(Array.from(a.cityOf), Array.from(b.cityOf));
});

test("La partida nueva inicializa máximos urbanos y el índice de personas se reconstruye al cargar", async () => {
  const { create, PX } = loadEngine();
  const sim = create({ partII: true });
  assert.ok(sim.factions.every(f => !f.cities.length || f.peakCities >= f.cities.length));
  const c = sim.cities[0], f = sim.factions[c.faction], parent = sim.chars[f.ruler];
  sim.year = 61;
  const child = sim.newChar({ f, city: c, born: 61, father: parent, culture: sim.cultures[c.culture] });
  assert.ok(sim.indexedDescendants(parent.id).includes(child.id));
  assert.deepEqual(Array.from(sim.personIndex().court.get(f.id) || []), Array.from(sim.courtOf(f), person => person.id));
  const profile = {};
  const { sim: restored, rulesVersion } = await PX.loadBlob(await PX.saveBlob(sim, {}, profile), profile);
  assert.equal(rulesVersion, 9);
  assert.ok(restored.indexedDescendants(parent.id).includes(child.id));
  assert.ok(profile.graphMs > 0 && profile.rebuildMs > 0);
});

test("Una obra compra sólo excedente real y no desabastece al proveedor", () => {
  const { create } = loadEngine();
  const sim = create({ partII: true });
  sim.setGreatWorksMode('active');
  const [buyer, donor] = cityPair(sim), a = sim.factions[buyer.faction], b = sim.factions[donor.faction];
  buyer.eco = { p: [20, 5, 0], n: [20, 5, 0] };
  donor.eco = { p: [20, 15, 5], n: [20, 5, 3] };
  a.gold = 100; b.gold = 70;
  const route = { a: buyer.id, b: donor.id, key: 1, blocked: true, v: 9 };
  sim.routes = [route];
  const work = {};
  assert.equal(sim.greatWorksSupplyMaterials(work, buyer, a, 4, 0.8, 60), false);
  route.blocked = false;
  assert.equal(sim.greatWorksSupplyMaterials(work, buyer, a, 4, 0.8, 60), true);
  assert.equal(buyer.eco.p[1], 9);
  assert.equal(donor.eco.p[1], 10);
  assert.equal(donor.eco.p[2], 4);
  assert.equal(a.gold + b.gold, 170);
  assert.equal(work.importCost, 13);
});

test("La financiación finalista conserva el principal compartido y registra cierre del acreedor", async () => {
  const { create, PX } = loadEngine();
  const sim = create({ partII: true }), city = sim.cities[0], state = sim.factions[city.faction];
  sim.setGreatWorksMode("active");
  const work = { id: 0, status: "operational", owner: state.id, city: city.id };
  sim.greatWorks.rows.push(work);
  const house = { id: 0, wealth: 200, seat: city.id, branches: [city.id], alive: true, loans: [], ports: [],
    banned: {}, hist: [], name: "Casa A", peak: 200 };
  sim.houses2 = [house]; state.gold = 52; state.income = 20;
  assert.ok(sim.workCredit(work, state, city, 6, "conservación"));
  assert.equal(house.wealth + state.gold, 252);
  assert.equal(house.loans[0], work.contracts[0]);
  assert.equal(sim.workCredit(work, state, city, 6, "conservación"), false);
  const { sim: copy } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(copy.houses2[0].loans[0], copy.greatWork(0).contracts[0]);
  copy.closeHouse(copy.houses2[0], "cierre de prueba");
  assert.equal(copy.greatWork(0).contracts[0].loss, 6);
});

test("Un manuscrito auténtico conserva original, copia y traducción al cambiar la custodia", async () => {
  const { create, PX } = loadEngine();
  const sim = create({ partII: true });
  sim.setInstitutionMode("active", ["school"]);
  const [origin, target] = cityPair(sim);
  const a = sim.factions[origin.faction], b = sim.factions[target.faction];
  school(sim, origin); school(sim, target);
  a.gold = b.gold = 140; b.era = 5;
  sim.routes = [{ a: origin.id, b: target.id, blocked: false, v: 3 }];
  const authored = { n: "Observaciones", k: "libro" };
  const work = sim.registerManuscript(authored, sim.chars[a.ruler], origin, a);
  const source = sim.artifacts[work.copies[0]];
  const book = sim.copyManuscript(source, target);
  assert.equal(book.copyOf, source.id);
  assert.equal(book.manuscript, source.manuscript);
  assert.equal(book.translatedFrom, source.id);
  assert.ok(sim.moveManuscript(source, target, "préstamo"));
  assert.equal(source.manuscriptOwner, a.id);
  assert.equal(source.f, b.id);
  sim.year = 38; sim.manuscriptStep();
  assert.equal(source.city, origin.id);
  sim.loseArtifact(source, origin, "ruinas");
  const { sim: copy } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(copy.artifacts[source.id].lost, true);
  assert.equal(copy.artifacts[book.id].lost, false);
  assert.equal(copy.manuscripts[work.id].author, a.ruler);
});

test("Las capturas históricas preservan población política, usos y catálogo sin serializar cachés", async () => {
  const { create, PX } = loadEngine();
  const sim = create({ partII: true }), city = sim.cities[0];
  school(sim, city);
  sim.year = 25; sim.recordMap();
  const map = sim.mapAt(25);
  assert.equal(map.urban[0].culture, city.culture);
  assert.ok(Object.hasOwn(map, "_keys"));
  city.culture++;
  assert.notEqual(map.urban[0].culture, city.culture);
  Object.defineProperty(map, '_keys', { value: map._keys, enumerable: true, configurable: true });
  const { sim: copy } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(copy.mapHist.at(-1)._keys, undefined);
  assert.equal(copy.mapAt(25)._keys.length, sim.cityOf.length);
});

test("El pulso laboral reparte una sola capacidad agregada y mantiene reserva de construcción", () => {
  const { create } = loadEngine();
  const sim = create({ partII: true });
  sim.econStep();
  for (const city of sim.cities) {
    const l = city.labor;
    assert.ok(l);
    const assigned = ["agriculture", "mining", "industry", "trade", "services", "administration", "scholarship"]
      .reduce((total, key) => total + l[key], 0);
    assert.equal(assigned + l.constructionReserve, l.workforce);
    assert.ok(l.construction <= l.constructionReserve);
  }
});

test("La repoblación forestal cobra la plantación y espera una fase de maduración", () => {
  const { create, PX } = loadEngine();
  const sim = create({ partII: true }), city = sim.cities[0], state = sim.factions[city.faction];
  sim.initLand();
  sim.setEnvironmentMode("active", ["forest"]);
  sim.year = 126;
  city.level = 2; state.era = 2; state.gold = 200; city.eco = { sat: [1, 1, 1] };
  const tile = city.i + 1;
  sim.cityOf[tile] = city.id;
  sim.w.biome[tile] = PX.B.FOREST;
  sim.setUse(tile, PX.USE.CLEARED, city.id);
  sim.environmentAt(city.x, city.y).water = 0.95;
  sim.secondaryForestStep();
  const stand = [...sim.secondaryForest].find(([, item]) => item.city === city.id);
  assert.ok(stand);
  assert.equal(state.gold, 195);
  assert.equal(sim.land.use[stand[0]], PX.USE.CLEARED);
  sim.year = stand[1].mature;
  sim.secondaryForestStep();
  assert.equal(sim.land.use[stand[0]], PX.USE.WILD);
  assert.equal(sim.environment.stats.secondaryForestMature, 1);
});
