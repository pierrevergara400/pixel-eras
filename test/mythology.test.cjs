"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { loadEngine, digest } = require("../tools/engine.cjs");

function setup(mode = "active") {
  const { create, PX } = loadEngine();
  const sim = create();
  sim.setMythologyMode(mode);
  return { sim, PX, city: sim.cities[0], other: sim.cities[1] };
}
function oldCity(sim, city, other) {
  sim.year = 1726;
  city.pop = 2100; city.level = 3;
  city.owners.push(other.faction);
  city.wonders.push("Monumento");
}
const copy = async (PX, sim) => (await PX.loadBlob(await PX.saveBlob(sim))).sim;

test("La identidad urbana se conserva por ID y el reconocimiento sobrevive a su desaparición", async () => {
  let { sim, PX, city, other } = setup();
  oldCity(sim, city, other);
  city.merged = other.id; city.alive = false;
  sim.mythReviewCity(city);
  other.name = city.name; other.founded = sim.year;
  sim.mythReviewCity(other);
  assert.equal(sim.mythology.rows.length, 0);
  city.merged = null; city.alive = true;
  sim = await copy(PX, sim);
  city = sim.cities[city.id];
  sim.mythReviewCity(city);
  sim.mythReviewCity(city);
  const row = sim.legendOf(0);
  assert.equal(row.origin, city.founded);
  assert.equal(row.recognized, 1726);
  assert.equal(sim.mythology.rows.length, 1);
  assert.equal(sim.historyQuery(row.event).entry.rule, "mythology.city");
  assert.equal(PX.Observer.search(sim, { k: "b", q: "ciudad eterna" }).rows[0].id, row.id);
  assert.equal(PX.UI.prototype.canFollow.call({ sim }, { k: "b", id: row.id }), row);
  city.alive = false;
  sim.mythologyStep();
  assert.equal(sim.legendOf(0).state, "tradición olvidada");
  assert.equal((await copy(PX, sim)).legendOf(row.id).state, "tradición olvidada");
});

test("Una ruta permite transmitir y recuperar una versión con procedencia", async () => {
  let { sim, PX, city, other } = setup();
  oldCity(sim, city, other);
  sim.mythReviewCity(city);
  sim.year = 1756;
  const route = { a: city.id, b: other.id, key: "fixture", blocked: true, since: 1700, v: 2 };
  sim.routes = [route];
  sim.mythologyStep();
  assert.equal(sim.legendOf(0).versions.length, 1);
  route.blocked = false;
  sim.mythologyStep();
  assert.equal(sim.legendOf(0).versions[1].via.from, city.id);
  assert.equal(sim.legendOf(0).state, "leyenda extendida");
  route.blocked = true;
  sim.year = 1886;
  sim.mythologyStep();
  assert.equal(sim.legendOf(0).versions[1].forgotten, 1886);
  sim = await copy(PX, sim);
  sim.routes[0].blocked = false;
  sim.year = 1896;
  sim.mythologyStep();
  assert.equal(sim.legendOf(0).versions[1].recovered, 1896);
  assert.equal(sim.legendOf(0).state, "tradición recuperada");
  assert.equal((await copy(PX, sim)).legendOf(0).versions[1].recovered, 1896);
});

function worksSetup(type) {
  const { sim, PX, city, other } = setup();
  sim.year = 201;
  sim.setGreatWorksMode("active", [type]);
  sim.setInstitutionMode("active", ["school"]);
  const state = sim.factions[city.faction], successor = sim.factions[other.faction];
  for (const f of [state, successor]) { f.era = 5; f.invs = { escritura: {}, riego: {} }; }
  city.level = 3; city.pop = 900;
  const author = sim.chars[state.ruler];
  author.fig = { k: "sabio", works: [{ n: "Geometría" }] };
  city.school = { n: "Academia", y: 160, by: author.id, f: state.id };
  const institute = sim.institutionFound("school", city.school, city.id);
  function supply(funds) {
    sim.factions[city.faction].gold = funds;
    city.eco = { p: [900, 65, 50, 0, 0], n: [700, 15, 12, 0, 0] };
  }
  supply(900);
  const p = sim.greatWorksProposal(type, city, state,
    type === "library" ? { institution: institute.id, designer: author.id, works: 1 } : { region: 0, fields: 3 });
  function pulse(funds = 900) {
    supply(funds);
    sim.greatWorksMarket(new Map([[city.faction, [city]]]));
    sim.year += 5;
  }
  for (let i = 0; i < 9; i++) pulse();
  assert.ok(p.completed);
  return { sim, PX, city, other, state, successor, p, pulse };
}

test("Una biblioteca acumula servicio solamente en sede con el operador original", () => {
  const { sim, city, other, p, pulse } = worksSetup("library");
  const school = city.school;
  other.school = school; city.school = null;
  sim.institutionSeatChanged(school, other.id, "traslado de prueba");
  for (let i = 0; i < 65; i++) pulse();
  assert.equal(sim.mythology.rows.length, 0);
  assert.ok(sim.mythology.service[p.id].years < 120);
  other.school = null; city.school = school;
  sim.institutionSeatChanged(school, city.id, "retorno de prueba");
  for (let i = 0; i < 31; i++) pulse();
  const row = sim.legendOf(0);
  assert.equal(row.family, "library");
  assert.equal(row.facts.gaps, 1);
  assert.ok(row.facts.years >= 120);
  assert.ok(sim.historyQuery(row.event).entry.causes.includes(p.events.at(-1)));
  assert.ok(sim.mythMuseumVisitors(city) > 0);
});

test("Una obra conserva sus pagos por tesoro y un cambio de jurisdicción sin pago no cuenta", () => {
  const { sim, city, state, successor, p, pulse } = worksSetup("irrigation");
  for (let i = 0; i < 110; i++) pulse();
  city.faction = successor.id;
  pulse(0);
  assert.deepEqual(Object.keys(sim.mythology.service[p.id].contributors), [String(state.id)]);
  assert.equal(sim.mythology.rows.length, 0);
  pulse();
  const row = sim.legendOf(0);
  assert.equal(row.family, "nations");
  assert.equal(row.facts.payments[successor.id].construction, 0);
  assert.ok(row.facts.payments[successor.id].maintenance > 0);
  assert.ok(row.facts.payments[state.id].construction > 0);
});

test("Encuentro requiere contacto y el Emperador conserva su unicidad tras cargar", async () => {
  let { sim, PX, city, other } = setup();
  sim.year = 303;
  const a = sim.spawnDemigod(city, "destino", "guerra");
  const b = sim.spawnDemigod(other, "destino", "profeta");
  a.demigod.phase = b.demigod.phase = "rise";
  other.x = city.x + 4; other.y = city.y;
  sim.routes = [];
  const encounter = PX.RARE.find(item => item.k === "encuentro");
  encounter.det(sim);
  assert.equal(sim.mythology.rows.length, 2);
  sim.routes.push({ a: city.id, b: other.id, key: "ruta", v: 2 });
  encounter.det(sim);
  encounter.det(sim);
  assert.equal(sim.mythology.rows.length, 3);
  assert.equal(sim.getEvent(sim.legendOf(2).event).supernaturalFact, true);
  assert.equal(sim.historyQuery(sim.legendOf(2).event).entry.rule, "rareStep.encuentro");
  assert.ok(sim.spawnEmperor(city, "destino", "errante"));
  sim = await copy(PX, sim);
  assert.equal(sim.spawnEmperor(sim.cities[city.id], "destino", "cruzada"), null);
  assert.equal(sim.legendOf(3).family, "emperor");
  assert.equal(PX.rulesFor(sim), 7);
});

test("Sombra conserva azar, serial y archivo y activo se reproduce tras recargar", async () => {
  const { sim: off, PX } = setup("off");
  const { sim: shadow } = setup("shadow");
  for (const s of [off, shadow]) {
    const [city, other] = s.cities;
    oldCity(s, city, other);
    s.mythReviewCity(city);
    s.spawnEmperor(city, "destino", "errante");
    s.step();
  }
  assert.equal(digest(off), digest(shadow));
  assert.equal(JSON.stringify([...(off.historyArchive?.records || [])]), JSON.stringify([...(shadow.historyArchive?.records || [])]));
  assert.equal(shadow.mythology.rows.length, 0);
  assert.ok(shadow.mythology.stats["city/eligible"]);
  const { sim: active, PX: activePX } = setup("active");
  oldCity(active, ...active.cities);
  const restored = await copy(activePX, active);
  for (const s of [active, restored]) { s.mythReviewCity(s.cities[0]); s.step(); }
  assert.equal(digest(restored), digest(active));
  assert.equal(JSON.stringify(restored.mythology), JSON.stringify(active.mythology));
  const fixture = new Blob([fs.readFileSync(require.resolve("./fixtures/pixel-eras-v1.pxe"))]);
  const { sim: legacy } = await PX.loadBlob(fixture);
  assert.equal(legacy.mythology, undefined);
  legacy.setMythologyMode("active");
  assert.equal(legacy.mythology.rows.length, 0);
});
