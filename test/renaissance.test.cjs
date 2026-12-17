"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadEngine } = require("../tools/engine.cjs");

test("La huella territorial cacheada coincide con un recálculo al ampliar, conquistar y perder ciudades", () => {
  const { create } = loadEngine();
  const sim = create({ seed: 42, renaissance: true });
  const state = () => JSON.stringify([Array.from(sim.cityOf), sim.cities.map(c => [c.tiles, c.food, c.res])]);
  sim.updateTerritory();
  const [city, other, lost] = sim.cities;
  city.radius++; other.pop *= 5; sim.transferCity(other, sim.factions[city.faction], true);
  lost.alive = false; sim.buildGrid();
  sim.updateTerritory();
  const cached = state();
  sim.invalidateTerritoryFootprints();
  sim.updateTerritory();
  assert.equal(state(), cached);
});

test("El presupuesto de búsqueda y los costes terrestres no reutilizan rutas incompatibles", () => {
  const { create, PX } = loadEngine();
  const sim = create({ seed: 42, renaissance: true });
  sim.initLand();
  const [city] = sim.cities;
  const goal = city.i + 4;
  sim.pathBetween(city.i, goal, "land", 1);
  const result = sim.pathBetween(city.i, goal, "land", 15000);
  const fresh = new PX.Pather(sim.w);
  fresh.land = sim.land;
  const path = fresh.find(city.i, goal, "land", 15000);
  assert.equal(JSON.stringify(result), JSON.stringify(path ? PX.mkTrack(sim.w, path) : null));
  assert.equal(sim.pathCache.size, 2);
  sim.pathCache.set("seaSaved", "sea");
  sim.invalidateLandPaths();
  assert.equal(sim.pathCache.size, 1);
  assert.equal(sim.pathCache.get("seaSaved"), "sea");
});

test("La compuerta mundial es estable, no usa la crónica y preserva el perfil al cargar", async () => {
  const { create, PX } = loadEngine();
  let eligible = 0, first = null, rejected = null;
  for (let seed = 0; seed < 200000; seed++) {
    if (PX.emperorEligibleWorld(seed)) { eligible++; first ??= seed; }
    else rejected ??= seed;
  }
  assert.ok(eligible > 850 && eligible < 1150);
  for (const [seed, expected] of [[first, true], [rejected, false]]) {
    let sim = create({ seed, renaissance: true });
    sim.year = 2000;
    sim.cities[0].level = 2;
    sim.maxEra = 1;
    sim.emperorStep();
    assert.equal(sim.emperor, undefined);
    sim.maxEra = 3;
    const { sim: copy, rulesVersion } = await PX.loadBlob(await PX.saveBlob(sim));
    assert.equal(rulesVersion, 8);
    copy.log(1, "politica", ["Entrada de prueba"]);
    sim.emperorStep();
    copy.emperorStep();
    assert.equal(sim.empChar()?.emperor.city, copy.empChar()?.emperor.city);
    assert.equal(sim.emperor != null, expected);
    assert.equal(copy.emperor != null, expected);
  }
});

test("Una transferencia intermedia cumple la profecía y una posterior al plazo no la cambia", () => {
  const { create } = loadEngine();
  const sim = create({ renaissance: true });
  const [city, other] = sim.cities;
  const prediction = { y: 100, c: city.id, f: city.faction, t: "Cambiará de manos", deadline: 139, ownerCursor: city.owners.length };
  sim.ghostProphs = [prediction];
  sim.year = 110; city.owners.push(other.faction, city.faction);
  sim.ghostProphecyStep();
  assert.deepEqual([prediction.result, prediction.transfer.year, prediction.transfer.owner], ["cumplida", 110, other.faction]);
  const failed = { ...prediction, ownerCursor: city.owners.length, transfer: undefined, done: false };
  sim.ghostProphs.push(failed);
  sim.year = 139; sim.ghostProphecyStep();
  sim.year = 140; city.owners.push(other.faction); sim.ghostProphecyStep();
  assert.equal(failed.result, "incumplida");
});

test("La ciudad cambia de categoría con evidencia y conserva ID y reconocimiento inicial", () => {
  const { create } = loadEngine();
  const sim = create({ renaissance: true });
  sim.setMythologyMode("active");
  const [city, other] = sim.cities;
  sim.year = 1601; city.pop = 900; city.level = 2;
  city.owners.push(other.faction); city.wonders.push({ n: "Monumento" });
  sim.mythReviewCity(city);
  const first = sim.legendOf(0);
  assert.match(first.name, /milenaria/);
  sim.year = 3100; city.pop = 2500; city.level = 3;
  city.owners.push(80, 81);
  sim.mythReviewCity(city);
  assert.equal(first.tiers.at(-1).name, "Ciudad ancestral");
  assert.equal(first.recognized, 1601);
  assert.equal(sim.mythology.rows.length, 1);
});

test("El Heredero Imposible exige rama biológica, rastrea la pretensión y conserva el fracaso", () => {
  const { create } = loadEngine();
  const sim = create({ renaissance: true });
  sim.setMythologyMode("active");
  const [city, refuge] = sim.cities;
  const old = sim.factions[city.faction], ancestor = sim.chars[old.ruler];
  const host = sim.factions[refuge.faction];
  sim.year = 310;
  ancestor.born = 180;
  old.alive = false; old.rulers.push(ancestor.id);
  const exile = { id: 2, fid: old.id, y: 270, originRuler: ancestor.id, host: host.id };
  const heir = sim.newChar({ f: host, city: refuge, born: 250, culture: sim.cultures[city.culture], father: ancestor, parentKind: "adoptivo" });
  sim.mythHeirClaim(exile, heir, refuge, 0.05);
  assert.equal(sim.mythology.rows.length, 0);
  delete heir.parentKind;
  sim.mythHeirClaim(exile, heir, refuge, 0.05);
  assert.deepEqual(Array.from(sim.legendOf(0).facts.descent), [heir.id, ancestor.id]);
  sim.mythHeirOutcome(exile, "pretensión expirada");
  assert.equal(sim.legendOf(0).outcome.result, "pretensión expirada");
});

test("La peregrinación usa una ruta abierta y transfiere gastos sin añadir residentes", () => {
  const { create } = loadEngine();
  const sim = create({ renaissance: true });
  const [city, other] = sim.cities;
  const source = sim.factions[other.faction], dest = sim.factions[city.faction];
  source.gold = 60; dest.gold = 30;
  other.religion = city.religion; other.pop = 200;
  const route = { a: city.id, b: other.id, v: 2, key: 123, blocked: true };
  const population = sim.worldPop();
  assert.equal(sim.pilgrimJourney(sim.religions[city.religion], city, 30, [route]), 0);
  route.blocked = false;
  assert.ok(sim.pilgrimJourney(sim.religions[city.religion], city, 30, [route]) > 0);
  assert.equal(sim.worldPop(), population);
  assert.ok(Math.abs(source.gold + dest.gold - 90) < 1e-9);
  assert.equal(sim.passages.at(-1).kind, "pilgrim");
});

test("La auditoría de obras clasifica impedimentos simultáneos sin debitar fondos", () => {
  const { create } = loadEngine();
  const sim = create({ renaissance: true });
  const [city] = sim.cities, f = sim.factions[city.faction];
  sim.year = 101; sim.setGreatWorksMode("active", ["irrigation"]);
  f.era = 2; f.invs = { riego: { y: 90 } }; f.gold = 600;
  city.pop = 900; city.level = 3;
  city.eco = { p: [600, 50, 50], n: [500, 15, 10] };
  const p = sim.greatWorksProposal("irrigation", city, f, {});
  assert.ok(p);
  const rows = []; sim.workAudit = row => rows.push(row);
  f.gold = 0; f.wars = 1; city.stability = 0.3; city.eco.p = [600, 15, 10];
  sim.greatWorksMarket(new Map([[f.id, [city]]]));
  assert.deepEqual(Array.from(rows[0].causes), ["fondos", "madera", "metal", "guerra", "inestabilidad"]);
  assert.equal(rows[0].result, "sin desembolso");
  assert.equal(p.progress, 0);
});
