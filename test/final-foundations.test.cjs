"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loadEngine, digest } = require("../tools/engine.cjs");
const { instrument, politicalRecorder } = require("../tools/foundations-audit.cjs");

function world() {
  const engine = loadEngine(), sim = engine.create({ finalFoundations: true });
  const [city, neighbor] = sim.cities;
  const state = sim.factions[city.faction], other = sim.factions[neighbor.faction];
  return { ...engine, sim, city, neighbor, state, other };
}
function school(sim, city, state) {
  sim.setInstitutionMode("active", ["school"]);
  city.school = { n: "Escuela de prueba", y: sim.year, by: state.ruler };
  sim.institutionFound("school", city.school, city.id);
}

test("Una sola población laboral abastece la manufactura y contabiliza combustible y pérdidas", () => {
  const { sim, city, state } = world();
  city.pop = 950;
  state.era = 6;
  state.invs = { vapor: {} };
  city.eco = { p: [0, 45, 0, 0, 0], n: [0, 35, 0, 0, 50] };
  const labor = sim.allocateLabor(city, state);
  const { children, workingAge, elders, workforce, residents } = city.laborPopulation;
  assert.equal(children + workingAge + elders, residents);
  assert.equal(labor.workforce, workforce);
  assert.equal(labor.agriculture + labor.mining + labor.industry + labor.trade +
    labor.services + labor.administration + labor.scholarship + labor.constructionReserve, workforce);
  sim.industryEnergy(city, state, 2);
  const e = city.eco.energy;
  assert.equal(city.eco.p[1], 45 - e.wood);
  assert.ok(e.coal > 0);
  assert.ok(Math.abs(e.production - e.loss - e.used - e.unused) < 1e-8);
  assert.ok(e.used <= e.demand);
});

test("Refugio y persecución conservan procedencias separadas y no alteran el balance de residentes", () => {
  const { sim, city, neighbor } = world();
  city.pop = 700;
  const before = city.pop + neighbor.pop;
  assert.ok(sim.movePeople(city, neighbor, city.culture, city.religion, 90, "refugiados") > 0);
  assert.ok(sim.movePeople(city, neighbor, city.culture, city.religion, 40, "persecución religiosa") > 0);
  assert.equal(neighbor.diasporas.length, 2);
  assert.equal(neighbor.diasporas[0].origin, city.id);
  assert.deepEqual(Array.from(neighbor.diasporas, row => row.kind), ["refugiados", "persecución religiosa"]);
  assert.ok(Math.abs(city.pop + neighbor.pop - before) < 1e-8);
});

test("Tres pulsos con convivencia observada abren una traducción auténtica antes de la era cinco", () => {
  const { sim, city, neighbor, state, other } = world();
  sim.setInstitutionMode("active", ["school"]);
  for (const [seat, owner] of [[city, state], [neighbor, other]]) {
    seat.school = { n: "Escuela de prueba", y: sim.year, by: owner.ruler };
    sim.institutionFound("school", seat.school, seat.id);
    owner.gold = 145;
    owner.era = 4;
  }
  city.pop = neighbor.pop = 450;
  sim.movePeople(city, neighbor, city.culture, city.religion, 50, "mercantil");
  sim.routes = [{ a: city.id, b: neighbor.id, since: 1, key: 72, v: 5 }];
  const original = sim.registerManuscript({ n: "Crónica de prueba", k: "libro" }, sim.chars[state.ruler], city, state);
  const exemplar = sim.artifacts[original.copies[0]];
  for (const year of [6, 11]) { sim.year = year; sim.languageContactStep(); }
  assert.equal(sim.copyManuscript(exemplar, neighbor), undefined);
  sim.year = 16;
  sim.languageContactStep();
  const translation = sim.copyManuscript(exemplar, neighbor);
  assert.equal(translation.translatedFrom, exemplar.id);
  assert.equal(other.gold, 125);
});

test("El autor vivo de un descubrimiento puede depositar posteriormente un libro estudiable", async () => {
  const { PX, sim, city, state } = world();
  school(sim, city, state);
  const author = sim.chars[state.ruler];
  author.city = city.id;
  state.era = 4;
  state.gold = 170;
  state.invs = { riego: {} };
  sim.firstInv = { riego: { by: author.id, c: city.id, f: state.id, y: 1 } };
  sim.year = 21;
  city.pop = 850;
  sim.allocateLabor(city, state);
  sim.researchArchives();
  assert.equal(sim.manuscripts.length, 1);
  const work = sim.manuscripts[0];
  assert.equal(work.discovery.year, 1);
  assert.equal(work.author, author.id);
  assert.equal(work.year, 21);
  assert.ok(state.gold < 170);
  sim.researchArchives();
  assert.equal(sim.manuscripts.length, 1);
  sim.year = 45;
  state.lostInv = { riego: 38 };
  delete state.invs.riego;
  const { sim: copy } = await PX.loadBlob(await PX.saveBlob(sim));
  const evidence = copy.manuscripts[0];
  assert.equal(copy.studyTechnique(evidence, copy.artifacts[evidence.copies[0]]), true);
  assert.equal(copy.factions[state.id].invs.riego.document, evidence.copies[0]);
});

test("Un depósito mueve caja existente y vuelve al acreedor al vencer", () => {
  const { sim, city, state } = world();
  school(sim, city, state);
  city.bank = { n: "Banco de prueba", y: sim.year, by: state.ruler };
  sim.institutionFound("bank", city.bank, city.id);
  state.gold = 350;
  const bank = sim.capitalizeBank(city);
  const house = { id: 0, alive: true, seat: city.id, branches: [], wealth: 180 };
  sim.houses2 = [house];
  const before = bank.cash + house.wealth;
  const deposit = sim.depositInBank(bank, house, 25);
  assert.equal(bank.cash + house.wealth, before);
  assert.equal(sim.depositInBank(bank, house, 25), false);
  sim.year = deposit.due;
  sim.redeemDeposits(bank);
  assert.equal(deposit.status, "reembolsado");
  assert.equal(bank.cash + house.wealth, before);
});

test("Una tregua garantizada pierde el depósito solamente ante un incumplimiento documentado", () => {
  const { sim, state, other } = world();
  const mediator = sim.factions.find(candidate => candidate !== state && candidate !== other);
  const war = sim.startWar([state], [other], "conquista");
  sim.year += 8;
  sim.endWar(war, "white");
  const peace = sim.log(1, "diplomacia", ["Paz de prueba."]);
  state.gold = other.gold = 90;
  sim.prepareGuarantee(war, mediator, state, other, peace);
  const guarantee = sim.finalFoundationsData.guarantees[0];
  assert.equal(state.gold + other.gold + guarantee.held, 180);
  sim.startWar([state], [other], "conquista");
  assert.equal(guarantee.status, "incumplida");
  assert.equal(guarantee.breaker, state.id);
  assert.equal(state.gold, 82);
  assert.equal(other.gold, 98);
  assert.equal(guarantee.held, 0);
  assert.equal(guarantee.returned, 16);
});

test("El diagnóstico político conserva la vacancia y su resolución con autoridad diferenciada", () => {
  const { sim, state } = world();
  const recorder = politicalRecorder(sim);
  const ruler = sim.chars[state.ruler];
  ruler.died = sim.year;
  ruler.cause = "natural";
  recorder.year(false);
  const row = recorder.rows[0];
  assert.equal(row.person, ruler.id);
  assert.equal(row.life, "fallecido");
  assert.equal(row.category, "referencia inválida");
  assert.equal(row.resolution, null);
  sim.year++;
  sim.succession(state, ruler);
  recorder.year(false);
  assert.equal(row.resolution.person, state.ruler);
});

test("La muerte de un soberano activa la sucesión de los dos Estados que lo tenían por titular", () => {
  const { sim, state, other } = world();
  const person = sim.chars[state.ruler];
  other.ruler = person.id;
  sim.year = 36;
  sim.kill(person, "batalla");
  assert.ok(state.ruler !== person.id && sim.chars[state.ruler]?.died == null);
  assert.ok(other.ruler !== person.id && sim.chars[other.ruler]?.died == null);
  assert.equal(sim.chron.filter(e => e.parts.some(p => typeof p === "string" && p.includes("abre la sucesión"))).length, 1);
});

test("Un reconocimiento conserva el mismo hecho histórico y evita duplicar al protagonista", () => {
  const { sim, state } = world();
  const subject = sim.chars[state.ruler];
  const evidence = sim.log(2, "dinastia", [sim.rp(subject), " abandona su corte en la escena dirigida."]);
  const refs = [{ k: "f", id: state.id }];
  const original = sim.distinguishHistory("Rey sin Reino", subject.id, evidence, refs);
  assert.equal(original.event, evidence.id);
  assert.equal(sim.distinguishHistory("Rey sin Reino", subject.id, evidence, refs), undefined);
  assert.equal(sim.finalFoundationsData.distinctions.length, 1);
  assert.equal(sim.getEvent(evidence.id).id, evidence.id);
});

test("Instrumentar reglas 10 conserva la trayectoria y las reglas 11 sobreviven al guardado", async () => {
  const a = loadEngine().create({ humanAge: true }), b = loadEngine().create({ humanAge: true });
  const report = instrument(b, { profileHuman: true, exposure: true });
  while (a.year < 24) { a.step(); b.step(); }
  assert.equal(digest(a), digest(b));
  assert.ok(report.timings["asignación laboral"].calls > 0);

  const { PX, sim } = world();
  while (sim.year < 28) sim.step();
  const { sim: copy, rulesVersion } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(rulesVersion, 11);
  while (sim.year < 49) { sim.step(); copy.step(); }
  assert.equal(digest(sim), digest(copy));
  assert.equal(JSON.stringify(sim.finalFoundationsData.years), JSON.stringify(copy.finalFoundationsData.years));
  for (const row of copy.finalFoundationsData.years) {
    const changes = Object.values(row.changes).reduce((a, b) => a + b, 0);
    assert.ok(Math.abs(row.closing - row.opening - changes) < 1e-7);
  }
});
