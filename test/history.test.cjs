"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { loadEngine, digest } = require("../tools/engine.cjs");

test("reclamación y tratado cambian la frontera y se enlazan el mismo año", async () => {
  const { create, PX } = loadEngine();
  const sim = create(), [a, b] = sim.factions, city = sim.cities[b.cities[0]];
  a.mil = 500;
  b.mil = 5;
  b.culture = a.culture;
  const war = sim.startWar([a], [b], "reclamacion", { target: city, cause: { k: "reclamo", why: "Reclamación territorial de prueba" } });
  const origin = sim.historyWarCause(war);
  sim.endWar(war, "A");
  const result = sim.historyQuery(origin);
  assert.equal(result.entry.decision.reason, "reclamo");
  assert.equal(result.effectCount, 1);
  const treaty = sim.historyQuery(result.effects[0]).entry;
  assert.equal(treaty.year, result.entry.year);
  assert.ok(treaty.id > origin);
  assert.deepEqual([...treaty.causes], [origin]);
  assert.ok(treaty.effects.some(x => x.name === "soberanía" && x.ref.id === city.id && x.to === a.id));
  const loaded = (await PX.loadBlob(await PX.saveBlob(sim))).sim;
  assert.equal(loaded.historyWarCause(loaded.wars[war.id]), origin);
  assert.equal(loaded.historyQuery(origin).effects[0], treaty.id);
  assert.equal(digest(sim), digest(loaded));
});

test("la ruta probabilística conserva el valor y un arbitraje conserva la ausencia de guerra", () => {
  const { create } = loadEngine();
  const sim = create(), [a, b] = sim.factions;
  sim.declareWar(a, b, { p: 0.23, op: -50, truce: 0, attack: 100, defense: 10 });
  const war = sim.wars.at(-1), entry = sim.historyQuery(sim.historyWarCause(war)).entry;
  assert.equal(entry.decision.mode, "probabilidad");
  assert.equal(entry.factors[0].value, 0.23);
  const sim2 = create(), [att, def] = sim2.factions;
  sim2.sph = { orgs: [{ k: "tribunal", n: "Tribunal", members: [att.id, def.id] }], gap: {} };
  sim2.rng.chance = () => true;
  const before = sim2.wars.length;
  assert.equal(sim2.startWar([att], [def], "conquista"), null);
  assert.equal(sim2.wars.length, before);
  assert.ok(!sim2.historyArchive?.records.size);
});

test("un asentamiento usa la cola real de un tratado después de cargar", async () => {
  const { create, PX } = loadEngine();
  const sim = create(), [a, b, host] = sim.factions, city = sim.cities[b.cities[0]], refuge = sim.cities[host.cities[0]];
  a.mil = 500;
  b.mil = 5;
  b.culture = city.culture = a.culture === 0 ? 1 : 0;
  city.pop = 10000;
  const war = sim.startWar([a], [b], "conquista");
  sim.rng.chance = () => true; // fuerza la anexión de una cultura distinta
  sim.endWar(war, "A");
  const treaty = sim.historyQuery(sim.historyWarCause(war)).effects[0];
  assert.ok(sim.ppl.refs.some(item => sim.historyArchive.refugees.get(item) === treaty));
  const loaded = (await PX.loadBlob(await PX.saveBlob(sim))).sim;
  loaded.haven = () => loaded.cities[refuge.id]; // garantiza que haya un destino en el ensayo
  loaded.refugeeStep();
  const flow = [...loaded.historyArchive.records.values()].find(entry => entry.rule === "refugeeStep");
  assert.deepEqual([...flow.causes], [treaty]);
  assert.ok(flow.effects.some(x => x.from === city.id && x.to === refuge.id && x.value >= 120));
});

test("una conurbación registra población, continuidad urbana e institución", () => {
  const { create } = loadEngine();
  const sim = create(), [big, small] = sim.cities, f = sim.factions[big.faction];
  sim.year = 7;
  f.era = 5;
  Object.assign(big, { level: 4, pop: 18000 });
  Object.assign(small, { level: 4, pop: 9000, faction: f.id, land: big.land, x: big.x + 1, y: big.y, school: { name: "Escuela" } });
  sim.citiesNear = () => [small];
  sim.rng.chance = () => true;
  sim.conurbStep();
  const record = [...sim.historyArchive.records.values()].find(entry => entry.rule === "conurbStep");
  assert.equal(small.merged, big.id);
  assert.equal(big.pop, 27000);
  assert.ok(record.effects.some(x => x.name === "institución urbana" && x.status === "trasladada"));
});

test("la sucesión del hijo común enlaza la boda real que utilizó la regla", () => {
  const { create } = loadEngine(), sim = create(), [a, b] = sim.factions;
  const father = sim.chars[a.ruler], mother = sim.chars[b.ruler];
  sim.year = 80;
  for (const state of sim.factions) state.neighbors = [];
  a.neighbors = [b.id];
  a.gov = b.gov = "reino";
  b.religion = a.religion;
  Object.assign(father, { born: 48, female: false, spouse: -1, children: [] });
  Object.assign(mother, { born: 52, female: true, spouse: -1, children: [] });
  sim.rng.chance = () => true;
  sim.royalMatchStep();
  const marriage = [...sim.historyArchive.records.values()].find(e => e.rule === "royalMatchStep");
  assert.ok(marriage);
  const child = sim.newChar({ f: a, house: sim.houses[a.house], born: 76, culture: sim.cultures[a.culture], father, mother });
  sim.year = 100;
  father.died = 100;
  sim.succession(a, father);
  assert.equal(a.ruler, child.id);
  const crowning = sim.historyQuery(sim.historyQuery(marriage.id).effects[0]).entry;
  assert.equal(crowning.rule, "succession.hijoDeCoronas");
  assert.deepEqual([...crowning.causes], [marriage.id]);
});

test("una revolución usa presión económica sostenida antes de cambiar el régimen", () => {
  const { create } = loadEngine(), sim = create(), [f] = sim.factions;
  sim.year = 300;
  f.gov = "reino";
  f.era = 6;
  f.est = { mer: 32, ari: 24, mil: 0, cle: 0, cam: 0, tra: 0 };
  f.mood = { mer: -0.25, ari: 0.9 };
  f.legit = { mil: 100, rel: 100 };
  f.sust = { burgues: 1 };
  if (f.cities.length < 2) sim.transferCity(sim.cities.find(c => c.faction !== f.id), f, true);
  sim.rebuildFactions();
  sim.rng.chance = p => p > 0 && p < 0.2; // pasa la decisión de revolución, mantiene la monarquía constitucional
  sim.revolutionStep(f, { lose: 0 });
  const record = [...sim.historyArchive.records.values()].find(e => e.rule === "revolutionStep.burgues");
  assert.equal(f.gov, "constitucional");
  assert.equal(record.factors.find(factor => factor.name === "peso del estamento mer").value, 32);
  assert.equal(record.conditions.find(x => x.name.includes("consecutivas")).value, 2);
});

test("identidad, poda, múltiples causas, retractación, orden y relevancia", () => {
  const { create } = loadEngine(), sim = create();
  const a = sim.log(1, "cultura", ["Fuente"]);
  const b = sim.log(1, "cultura", ["Otra fuente"]);
  const target = sim.log(1, "cultura", ["Resultado"]);
  const future = sim.log(1, "cultura", ["Posterior"]);
  const serial = sim.nextEid;
  sim.historyRecord(target, { rule: "prueba", causes: [b.id, a.id, a.id, future.id, target.id, -1] });
  assert.equal(sim.nextEid, serial);
  assert.deepEqual([...sim.historyQuery(target.id).entry.causes], [b.id, a.id]);
  assert.equal(sim.historyQuery(a.id).relevance.causal, 1);
  assert.equal(sim.historyQuery(-1).status, "ausente");
  sim.retractEventAt(sim.chron.indexOf(b));
  assert.equal(sim.historyQuery(b.id).status, "retirado");
  for (let i = 0; i < 20000; i++) sim.log(1, "cultura", ["Relleno de prueba"]);
  assert.equal(sim.getEvent(a.id), a);
  assert.ok(!sim.chron.includes(a));
  assert.ok(sim.historyArchive.summaries.size);
  assert.equal(sim.historyQuery(target.id).entry.confirmed, true);
});

test("el checkpoint conserva evidencia anterior y descarta un año fallido", async () => {
  const { create, PX } = loadEngine(), sim = create();
  const original = sim.log(1, "cultura", ["Original"]);
  sim.historyRecord(original, { rule: "prueba" });
  const prior = await PX.saveBlob(sim);
  let failed;
  sim.stepPhases = () => [function fallo() {
    failed = sim.log(1, "cultura", ["Fase fallida"]);
    sim.historyRecord(failed, { rule: "prueba", causes: [original.id] });
    throw new Error("Fallo dirigido");
  }];
  assert.throws(() => sim.step(), /Fallo dirigido/);
  assert.equal(sim.historyQuery(failed.id).entry, undefined);
  await assert.rejects(PX.saveBlob(sim), /años completos/);
  const loaded = (await PX.loadBlob(prior)).sim;
  assert.equal(loaded.nextEid, failed.id);
  assert.equal(loaded.historyQuery(failed.id).status, "ausente");
  assert.equal(loaded.historyQuery(original.id).entry.confirmed, true);
  assert.equal(loaded.historyQuery(original.id).effectCount, 0);
});

test("una falsificación registrada sigue siendo testimonio y el legado se cuenta una vez", () => {
  const { create, PX } = loadEngine(), sim = create(), [maker] = sim.chars;
  sim.year = 400;
  maker.died = 399;
  const event = sim.log(1, "cultura", ["Hallazgo"]);
  const data = { rule: "artifactStep.hallazgo", legacy: { id: maker.id, kind: "cultural", artifact: 0 } };
  sim.historyRecord(event, data);
  sim.historyRecord(event, data);
  sim.mkMyth({ ev: event.id, sub: maker.id, k: "falsificacion", real: "Acta adulterada",
    versions: [{ who: "oficial", by: sim.factions[0].id, txt: "Acta auténtica", y: sim.year }] });
  const ui = Object.create(PX.UI.prototype);
  ui.sim = sim;
  ui.lf = actor => actor.name;
  const html = ui.pEvent(event.id);
  assert.match(html, /Versión oficial/);
  assert.match(html, /<details class="myth-real".*Vista omnisciente.*Acta adulterada/);
  assert.equal(sim.historyLegacies(maker.id).length, 1);
  assert.equal(sim.historyQuery(event.id).entry.causes.length, 0);
});

test("el hallazgo real cita la pérdida y atribuye legado solo al personaje fallecido", () => {
  const { create } = loadEngine(), sim = create(), [state] = sim.factions;
  const maker = sim.chars[state.ruler], living = sim.chars[sim.factions[1].ruler], city = sim.cities[state.capital];
  sim.artifacts = [];
  sim.year = 30;
  const work = sim.newArtifact("obra", "Obra de prueba", state, maker, "", "", city);
  const other = sim.newArtifact("obra", "Otra obra de prueba", state, living, "", "", city);
  for (const item of [work, other]) sim.loseArtifact(item, city, "saqueo");
  maker.died = 60;
  sim.year = 400;
  state.era = 6;
  sim.cityOf[city.i] = city.id;
  sim.rng.chance = p => p === 0.02;
  sim.artifactStep();
  const found = [...sim.historyArchive.records.values()].filter(e => e.rule === "artifactStep.hallazgo");
  assert.equal(found.length, 2);
  assert.equal(found[0].causes[0], sim.historySource("loseArtifact", work.id));
  assert.equal(sim.historyLegacies(maker.id)[0].legacy.artifact, work.id);
  assert.equal(sim.historyLegacies(living.id).length, 0);
});

test("un guardado V2 anterior al archivo se lee sin rellenar el pasado", async () => {
  const { create, PX } = loadEngine(), sim = create();
  sim.historyDisabled = true;
  sim.step();
  const fixture = await PX.saveBlob(sim, { fixture: "V2 previo al archivo" });
  const loaded = await PX.loadBlob(fixture);
  assert.equal(loaded.formatVersion, 2);
  assert.equal(loaded.sim.historyArchive, undefined);
  assert.equal(loaded.sim.historyDisabled, undefined);
  assert.equal(loaded.sim.historyQuery(sim.chron[0].id).entry, undefined);
  assert.equal(loaded.sim.historyQuery(sim.chron[0].id).since, sim.year);
});

test("observación activada y desactivada conservan la misma trayectoria", () => {
  const { create } = loadEngine(), on = create(), off = create();
  off.historyDisabled = true;
  for (let i = 0; i < 130; i++) {
    on.step();
    off.step();
  }
  assert.equal(digest(on), digest(off));
  assert.equal(on.nextEid, off.nextEid);
  assert.equal(on.rng.s, off.rng.s);
  assert.equal(off.historyArchive, undefined);
});
