"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { loadEngine } = require("../tools/engine.cjs");

test("F-02 el clima distingue costa, puerto cero, interior y abandono", () => {
  const { create } = loadEngine(), sim = create();
  sim.year = 2000;
  sim.eraFirstY = [];
  sim.eraFirstY[8] = 1900;
  sim.climate = { y0: 1950, y1: null, lost: 4 };
  const cases = [[false, -1, true], [true, 12, true], [false, 0, true], [true, -1, true], [true, 12, false]];
  cases.forEach(([coastal, port, alive], i) => Object.assign(sim.cities[i], { coastal, port, alive, pop: 1000 }));
  sim.climateStep();
  assert.deepEqual(Array.from(sim.cities, c => c.pop), [1000, 980, 980, 980, 1000]);
  assert.equal(sim.climate.deaths, 64);
  assert.equal(sim.climate.lost, 64);
  assert.equal(sim.ppl, undefined);
});

function crusade(cityCount) {
  const engine = loadEngine(), sim = engine.create();
  const cities = sim.cities.slice(0, cityCount), state = sim.factions[cities[0].faction];
  for (const city of cities.slice(1)) sim.transferCity(city, state, true);
  sim.rebuildFactions();
  const emperor = sim.spawnEmperor(cities[0], "prueba", "cruzada");
  sim.year = 200;
  sim.empRise(emperor);
  return { ...engine, sim, state, emperor, arc: emperor.emperor };
}

test("F-01 una y tres ciudades resuelven el proyecto sin ordenar una muerte", () => {
  for (const size of [1, 3]) {
    const { sim, state, emperor, arc } = crusade(size);
    assert.equal(sim.empBetrayal(emperor, state), false);
    assert.equal(arc.attemptResult, "territorio_insuficiente");
    arc.betrayed = true; // marca de una partida V1
    sim.year = arc.dl + 10;
    sim.emperorStep();
    assert.equal(arc.ended, "abandonado");
    assert.equal(emperor.died, null);
    assert.notEqual(state.gov, "humanidad");
    assert.equal(sim.spawnEmperor(sim.cities[0], "prueba", "cruzada"), null);
  }
});

test("F-01 sin traidor vivo se puede consolidar", () => {
  const { sim, state, emperor, arc } = crusade(4);
  for (const id of arc.sons) sim.chars[id].died = sim.year;
  assert.equal(sim.empBetrayal(emperor, state), false);
  assert.equal(arc.attemptResult, "sin_traidor");
  sim.year = arc.dl + 10;
  sim.emperorStep();
  assert.equal(arc.ended, "consolidado");
  assert.equal(emperor.died, null);
});

test("F-01 una guerra rechazada no marca traición ni duplica Estado al reintentar", () => {
  const { sim, state, emperor, arc } = crusade(4);
  sim.chars[arc.fav].died = sim.year;
  const original = sim.startWar;
  sim.startWar = () => null;
  const oldStates = sim.factions.length;
  assert.equal(sim.empBetrayal(emperor, state), false);
  assert.equal(arc.attemptResult, "guerra_rechazada");
  assert.equal(arc.betrayed, false);
  assert.equal(sim.wars.length, 0);
  assert.equal(sim.factions.length, oldStates + 1);
  sim.startWar = original;
  assert.equal(sim.empBetrayal(emperor, state), true);
  assert.equal(sim.factions.length, oldStates + 1);
  assert.equal(sim.wars.length, 1);
  assert.equal(arc.phase, "traicion");
  assert.notEqual(arc.traitor, arc.fav);
});

test("F-01 guardar durante traición y honrar el resultado de guerra una vez", async () => {
  for (const winner of ["A", "D", "white"]) {
    const { PX, sim, state, emperor, arc } = crusade(5);
    assert.equal(sim.empBetrayal(emperor, state), true);
    const { sim: loaded } = await PX.loadBlob(await PX.saveBlob(sim));
    const character = loaded.chars[emperor.id], war = loaded.wars[arc.war];
    assert.ok(war.active);
    loaded.endWar(war, winner);
    loaded.emperorStep();
    const finished = character.emperor;
    assert.equal(finished.crisisResolved, loaded.year);
    if (winner === "A") assert.notEqual(character.died, null);
    else assert.equal(character.died, null);
    if (winner === "D") assert.equal(finished.ended, "trono");
    const cultCount = loaded.religions.filter(religion => religion.name === "El Culto del Trono").length;
    loaded.emperorStep();
    assert.equal(loaded.religions.filter(religion => religion.name === "El Culto del Trono").length, cultCount);
    assert.equal(cultCount, winner === "D" ? 1 : 0);
  }
});

const cohort = (city, culture, religion) => city.pop * (city.mix || []).filter(m => m.cul === culture && m.rel === religion).reduce((sum, m) => sum + m.p, 0);
const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);

test("F-04 la solicitud superior a una cohorte conserva cabezas y fe", () => {
  const sim = loadEngine().create(), [a, b] = sim.cities;
  a.pop = b.pop = 100;
  const cult = a.culture, faith = b.religion;
  a.mix = [{ cul: cult, rel: a.religion, p: 0.95 }, { cul: cult, rel: faith, p: 0.05 }];
  const moved = sim.movePeople(a, b, cult, faith, 20);
  assert.ok(moved > 0 && moved <= 5);
  close(a.pop + b.pop, 200);
  const compacted = Object.values(a.mixCompaction).find(group => group.cul === cult && group.rel === faith);
  close(cohort(a, cult, faith) + cohort(b, cult, faith) + compacted.people, 5);
  assert.equal(sim.movePeople(a, a, cult, faith, 20), 0);
});

test("F-04 refugiados conservan la fe de las cohortes elegibles", () => {
  const sim = loadEngine().create(), [a, b, c] = sim.cities;
  a.pop = b.pop = 1000;
  b.x = a.x + 1; b.y = a.y;
  const { culture: cul, religion: rel } = sim.factions[b.faction];
  a.mix = [{ cul, rel, p: 0.4 }, { cul, rel: c.religion, p: 0.4 }, { cul: a.culture, rel: a.religion, p: 0.2 }];
  sim.ppl = { refs: [{ c: a.id, cul, rel, y: sim.year }], gap: {} };
  const before = sim.worldPop();
  sim.refugeeStep();
  close(sim.worldPop(), before);
  close(b.pop, 1120);
  close(cohort(b, cul, c.religion), 60);
});

test("F-04 persecución y paro trasladan cohortes desde sus productores reales", () => {
  const sim = loadEngine().create(), [a, b, c, d] = sim.cities;
  const f = sim.factions[a.faction], g = sim.factions[b.faction];
  for (const city of [c, d]) sim.transferCity(city, f, true);
  sim.rebuildFactions();
  a.pop = b.pop = 1000;
  b.x = a.x + 1; b.y = a.y;
  a.mix = [{ cul: a.culture, rel: a.religion, p: 0.5 }, { cul: a.culture, rel: b.religion, p: 0.5 }];
  sim.chars[f.ruler].traits.push("zelote");
  sim.year = 10;
  sim.rng.chance = () => false;
  const total = sim.worldPop();
  sim.persecutionStep();
  close(sim.worldPop(), total);
  close(cohort(b, a.culture, b.religion), 175);
  f.era = g.era = 6;
  f.eco = { unemp: 50 }; g.eco = { unemp: 10, prod: 100 };
  f.partners = [g.id];
  const before = b.pop;
  sim.ecoEffects(f);
  assert.ok(b.pop > before);
  close(sim.worldPop(), total);
  assert.ok(f.eco.emig > 0);
});

function checkOwners(sim) {
  const listed = new Map();
  for (const state of sim.factions.filter(f => f.alive)) {
    for (const id of state.cities) {
      assert.equal(listed.has(id), false);
      assert.equal(sim.cities[id].alive, true);
      assert.equal(sim.cities[id].faction, state.id);
      listed.set(id, state.id);
    }
  }
  for (const city of sim.cities.filter(c => c.alive)) assert.equal(listed.get(city.id), city.faction);
  assert.equal(sim.aliveCities, listed.size);
}

test("F-03 la barrera reconcilia fundación, captura, anexión, restauración y desaparición", () => {
  const sim = loadEngine().create(), [a, b, c] = sim.cities;
  const f = sim.factions[a.faction], g = sim.factions[b.faction];
  const founded = sim.foundCity(a.x, a.y, f, 20, sim.cultures[a.culture], sim.religions[a.religion]);
  sim.reconcileCityOwners();
  checkOwners(sim);
  assert.ok(f.cities.includes(founded.id));
  sim.transferCity(b, f, false);
  sim.reconcileCityOwners();
  checkOwners(sim);
  assert.deepEqual(Array.from(g.cities), []);
  sim.destroyFaction(g);
  const restored = sim.spawnState(f, [b], "reino", { origin: "restauracion" });
  sim.reconcileCityOwners();
  checkOwners(sim);
  assert.equal(b.faction, restored.id);
  sim.transferCity(b, f, true);
  sim.transferCity(c, f, true);
  sim.reconcileCityOwners();
  sim.mergeCity(a, c);
  sim.abandonCity(founded);
  sim.reconcileCityOwners();
  checkOwners(sim);
  assert.ok(f.cities.includes(b.id));
  assert.equal(c.merged, a.id);
  assert.equal(founded.alive, false);
});

test("F-03 propiedad canónica al cierre de 300 años", () => {
  const { create, errors } = loadEngine(), sim = create();
  while (sim.year < 300) { sim.step(); checkOwners(sim); }
  assert.deepEqual(errors, []);
});

test("F-05 conurbación pondera cultura y fe, conserva ID y registra compactación", () => {
  const sim = loadEngine().create(), [big, small] = sim.cities;
  sim.transferCity(small, sim.factions[big.faction], true);
  big.pop = 300; small.pop = 100;
  const c1 = big.culture, r1 = big.religion, c2 = small.culture, r2 = small.religion;
  small.mix = [{ cul: c2, rel: r2, p: 0.96 }, { cul: c2, rel: r1, p: 0.04 }];
  const wonder = { n: "Torre" };
  big.wonders.push(wonder); small.wonders.push(wonder);
  assert.equal(sim.mergeCity(big, small), true);
  close(big.pop, 400);
  close(cohort(big, c2, r2), 96);
  close(cohort(big, c1, r1), 304);
  assert.equal(small.merged, big.id);
  assert.equal(small.alive, false);
  assert.equal(big.wonders.length, 1);
  const discarded = Object.values(big.mixCompaction);
  assert.equal(discarded.length, 1);
  close(discarded[0].people, 4);
  assert.equal(discarded[0].cul, c2);
  assert.equal(discarded[0].rel, r1);
  assert.equal(sim.mergeCity(big, small), false);
  close(big.pop, 400);
});

test("F-07 nacimiento válido para ambos padres y filiaciones no biológicas", () => {
  const sim = loadEngine().create(), culture = sim.cultures[0];
  sim.year = 100;
  const father = sim.newChar({ culture, born: 60 });
  const mother = sim.newChar({ culture, born: 82, female: true });
  assert.throws(() => sim.newChar({ culture, born: 99, father, mother }), /cronología/);
  const valid = sim.newChar({ culture, born: 100, father, mother });
  assert.equal(valid.mother, mother.id);
  for (const kind of ["adoptivo", "legitimado", "mitico"]) {
    const relation = sim.newChar({ culture, born: 99, father, mother, parentKind: kind });
    assert.equal(relation.parentKind, kind);
  }
  sim.minParentAge = 20;
  assert.throws(() => sim.newChar({ culture, born: 100, father, mother }), /cronología/);
  sim.minParentAge = 18;
  mother.died = 99;
  assert.throws(() => sim.newChar({ culture, born: 100, father, mother }), /cronología/);
  assert.equal(valid.born, 100); // no reescribe hechos legados
});

test("F-08 matrimonios recíprocos e historial intacto ante anomalías legadas", () => {
  const sim = loadEngine().create(), culture = sim.cultures[0];
  sim.year = 100;
  const [a, b, c] = Array.from({ length: 3 }, () => sim.newChar({ culture, born: 60 }));
  assert.equal(sim.marry(a, a), false);
  assert.equal(sim.marry(a, {}), false);
  sim.marry(a, b); sim.marry(a, b); sim.marry(c, a);
  assert.deepEqual(Array.from(a.spouses), [b.id, c.id]);
  assert.equal(b.spouse, -1);
  assert.equal(c.spouse, a.id);
  a.father = b.id; b.mother = a.id; a.children.push(a.id, a.id);
  sim.factions[0].heir = 90000;
  const before = JSON.stringify(sim.chars);
  const issues = sim.auditGenealogy();
  for (const code of ["parentCycle", "parentChronology", "duplicateLink", "missingHeir"]) assert.ok(issues.some(issue => issue.code === code), code);
  assert.equal(JSON.stringify(sim.chars), before);
});

test("F-09 lee una partida V1 producida por la base y reanuda un V2", async () => {
  const fs = require("node:fs");
  const { PX, track } = loadEngine();
  const legacy = new Blob([fs.readFileSync(require("node:path").join(__dirname, "fixtures", "pixel-eras-v1.pxe"))]);
  const { sim, meta, formatVersion, rulesVersion } = await PX.loadBlob(legacy);
  assert.equal(formatVersion, 1);
  assert.equal(rulesVersion, 1);
  assert.equal(meta.fixture, true);
  assert.equal(sim.year, 100);
  sim.sharedFixture = { note: "test" };
  sim.sharedFixture.self = sim.sharedFixture;
  sim.sameFixture = sim.sharedFixture;
  const { sim: saved, formatVersion: version } = await PX.loadBlob(await PX.saveBlob(sim, {}));
  assert.equal(version, PX.SAVE_FORMAT);
  assert.equal(saved.sharedFixture, saved.sameFixture);
  assert.equal(saved.sharedFixture, saved.sharedFixture.self);
  assert.equal(saved.rng.s, sim.rng.s);
  const { digest } = require("../tools/engine.cjs");
  track(sim); sim.step();
  track(saved); saved.step();
  assert.equal(digest(saved), digest(sim));
});

test("F-09 rechaza formatos futuros, datos truncados y referencias corruptas", async () => {
  const { gzipSync } = require("node:zlib");
  const { PX, create } = loadEngine();
  const pack = value => new Blob([gzipSync(JSON.stringify(value))]);
  await assert.rejects(PX.loadBlob(pack({ v: 999, sim: {} })), /999/);
  await assert.rejects(PX.loadBlob(pack({ v: 2, sim: { data: { $r: 1234 } } })), /dañado/);
  await assert.rejects(PX.loadBlob(new Blob(["corrupto"])), /dañada/);
  const blob = await PX.saveBlob(create(), {});
  await assert.rejects(PX.loadBlob(blob.slice(0, Math.floor(blob.size / 2))), /truncada/);
});

test("F-10 el ejecutor no confirma un generador fallido ni permite guardarlo", async () => {
  const { PX, create } = loadEngine(), sim = create();
  const checkpoint = await PX.saveBlob(sim);
  const original = sim.stepPhases.bind(sim);
  sim.stepPhases = () => {
    const phases = original();
    phases[8] = function* averiaRutas() { yield; sim.cities[0].pop = -1; throw new Error("fallo inyectado"); };
    return phases;
  };
  const cursor = sim.beginYear();
  while (cursor.i < 8) sim.advanceYear(cursor);
  assert.equal(sim.advanceYear(cursor), false);
  assert.equal(sim.advanceYear(cursor), false);
  assert.equal(cursor.i, 8);
  assert.throws(() => sim.advanceYear(cursor), /Año 2, fase averiaRutas/);
  assert.equal(cursor.i, 8);
  assert.equal(sim.yearFailure.year, 2);
  assert.throws(() => sim.step(), /no puede iniciar/);
  await assert.rejects(PX.saveBlob(sim), /años completos/);
  const loaded = await PX.loadBlob(checkpoint);
  assert.equal(loaded.sim.year, 1);
  assert.equal(loaded.sim.cities[0].pop, 20);
  loaded.sim.step();
  assert.equal(loaded.sim.year, 2);
});

test("F-10 cursor por cuadros y avance síncrono consumen el mismo año", async () => {
  const { PX, create } = loadEngine();
  const { digest } = require("../tools/engine.cjs");
  const direct = create(), segmented = create();
  const cursor = segmented.beginYear();
  await assert.rejects(PX.saveBlob(segmented), /años completos/);
  while (!segmented.advanceYear(cursor));
  direct.step();
  assert.equal(digest(direct), digest(segmented));
});

test("F-06 conurbación preserva escuelas, patrimonio y procedencia sin duplicar", async () => {
  const { PX, create } = loadEngine(), sim = create();
  const [big, small] = sim.cities;
  const owner = sim.factions[big.faction];
  sim.transferCity(small, owner, true);
  small.school = { n: "Escuela menor" };
  big.school = { n: "Escuela mayor" };
  small.bank = { n: "Banco menor" };
  small.museum = { name: "Museo menor" };
  sim.artifacts = [];
  const relic = sim.newArtifact("reliquia", "Testimonio", owner, null, "", "", small);
  const lost = sim.newArtifact("joya", "Objeto perdido", owner, null, "", "", small);
  lost.lost = true;
  assert.equal(sim.mergeCity(big, small), true);
  assert.equal(big.school.n, "Escuela mayor");
  assert.equal(big.urbanHeritage.find(entry => entry.type === "school").status, "histórica");
  assert.equal(big.bank.n, "Banco menor");
  assert.equal(big.museum.name, "Museo menor");
  assert.equal(relic.city, big.id);
  assert.equal(relic.home, small.id);
  assert.equal(relic.f0, owner.id);
  assert.equal(lost.city, small.id);
  assert.equal(new Set(sim.artifacts).size, 2);
  const { sim: loaded } = await PX.loadBlob(await PX.saveBlob(sim));
  const source = loaded.cities[small.id], destination = loaded.cities[big.id];
  assert.equal(source.urbanArchive[0], destination.urbanHeritage[0]);
  assert.equal(loaded.successorCity(source.id), destination);
});

test("F-11 las extensiones migradas preservan orden, contexto y huella", () => {
  const { PX, create, errors } = loadEngine(), sim = create();
  assert.deepEqual(Array.from(PX.sagaHookOrder()), ["museos", "cronista", "mythology"]);
  assert.throws(() => PX.extendSaga("museos", () => {}), /Contrato/);
  const { digest } = require("../tools/engine.cjs");
  while (sim.year < 250) sim.step();
  assert.equal(digest(sim), "1d31f7a7608b49dd5ac5be65fca0c3bb794ec15b18d7ec63aa2efb7e19f283f6");
  assert.deepEqual(errors, []);
  let executed = 0;
  PX.extendSaga("prueba", function () { assert.equal(this, sim); executed++; });
  sim.step();
  assert.equal(executed, 1);
});

test("F-12 el ejecutor y la entrada web comparten creación después del registro", () => {
  const { PX, create } = loadEngine(), sim = create({ seed: 42, scenario: "isla", size: "mediano" });
  const { digest } = require("../tools/engine.cjs");
  assert.equal(digest(sim), digest(PX.createSimulation("isla", 42, "mediano")));
  const main = require("node:fs").readFileSync(require("node:path").join(__dirname, "../js/main.js"), "utf8");
  assert.match(main, /DOMContentLoaded[\s\S]*start\('isla'/);
});

test("F-13 la ceniza regional entre lustros afecta cosechas y expira", () => {
  const sim = loadEngine().create(), control = loadEngine().create(), city = sim.cities[0];
  sim.year = 103;
  sim.addAshfall(city.x, city.y, 14, 0.2);
  sim.year = control.year = 106;
  assert.ok(sim.harvestAt(city.x, city.y) < control.harvestAt(city.x, city.y));
  close(sim.harvestAt(city.x + 15, city.y), control.harvestAt(city.x + 15, city.y));
  sim.year = control.year = 111;
  close(sim.harvestAt(city.x, city.y), control.harvestAt(city.x, city.y));
  sim.econStep();
  assert.equal(sim.ashfall.length, 0);
});

test("F-14 un mito conserva la entrada podada y una retractación queda distinguida", async () => {
  const { PX, create } = loadEngine(), sim = create();
  const first = sim.log(0, "cultura", ["Una historia antigua"]);
  sim.mkMyth({ ev: first.id, sub: 0, k: "fundacion" });
  for (let i = 0; i <= 20000; i++) sim.chron.push({ id: sim.nextEid++, y: 1, imp: 0, type: "cultura", parts: [] });
  const last = sim.log(0, "cultura", ["Otro relato"]);
  assert.equal(sim.chron.some(e => e.id === first.id), false);
  assert.equal(sim.getEvent(first.id), first);
  sim.pinEvent(last.id);
  sim.retractEventAt(sim.chron.length - 1);
  const { sim: loaded } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(loaded.getEvent(first.id).parts[0], "Una historia antigua");
  assert.equal(loaded.getEvent(last.id).retracted, true);
  assert.equal(loaded.getEvent(last.id + 1), undefined);
  assert.equal(loaded.nextEid, sim.nextEid);
});

test("F-04 los nómadas conservan población en tránsito y se asientan una sola vez", () => {
  const sim = loadEngine().create(), [source, target, other] = sim.cities;
  source.x = 25; source.y = 25; target.x = 65; target.y = 25;
  source.pop = 100; target.pop = 600; target.level = 2;
  sim.geoOf = null;
  sim.year = 106;
  sim.leadingEra = () => 2;
  sim.rng.chance = () => true;
  sim.cultures[source.culture].traditions.push("nomadas");
  const before = sim.worldPop();
  sim.nomadStep();
  const group = sim.ppl.nomads[0];
  assert.ok(group?.alive);
  close(group.pop, 40);
  close(sim.worldPop() + group.pop, before);
  sim.transferCity(other, sim.factions[target.faction], true);
  sim.reconcileCityOwners();
  sim.spawnState = () => null; // se rechaza el nuevo Estado y el grupo aún puede instalarse
  sim.year = group.eta;
  sim.nomadStep();
  close(target.pop, 640);
  close(sim.worldPop(), before);
  close(cohort(target, source.culture, source.religion), 40);
  sim.nomadStep();
  close(target.pop, 640);
});
