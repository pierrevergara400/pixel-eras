"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loadEngine, digest } = require("../tools/engine.cjs");

function setup() {
  const engine = loadEngine();
  const sim = engine.create({ humanAge: true }), city = sim.cities[0], state = sim.factions[city.faction];
  sim.setInstitutionMode("active", ["school"]);
  city.school = { n: "Escuela de prueba", y: sim.year, by: state.ruler };
  sim.institutionFound("school", city.school, city.id);
  city.pop = 600;
  state.era = 4;
  state.gold = 350;
  sim.allocateLabor(city, state);
  return { ...engine, sim, city, state };
}

test("La reserva de construcción y los siete sectores cuentan una sola vez", () => {
  const { sim, city, state } = setup();
  for (const population of [0, 4, 60, 20000]) {
    city.pop = population;
    const l = sim.allocateLabor(city, state);
    const occupied = l.agriculture + l.mining + l.industry + l.trade + l.services + l.administration + l.scholarship;
    assert.equal(occupied + l.constructionReserve, l.workforce);
    assert.equal(l.construction, 0);
    assert.ok(sim.laborEffect(city, "agriculture") <= 1);
  }
  city.pop = 5000;
  const normal = sim.allocateLabor(city, state).agriculture;
  city.eco = { sat: [0.5] };
  assert.ok(sim.allocateLabor(city, state).agriculture > normal);
});

test("La cartera bancaria comparte deuda con la obra y conserva caja, cobro e impago", async () => {
  const { PX, sim, city, state } = setup();
  city.bank = { n: "Banco de prueba", y: sim.year, by: state.ruler };
  sim.institutionFound("bank", city.bank, city.id);
  const equityBefore = state.gold;
  const bank = sim.capitalizeBank(city);
  assert.ok(bank);
  assert.equal(sim.capitalizeBank(city), undefined);
  assert.equal(bank.cash + state.gold, equityBefore);
  sim.setGreatWorksMode("active");
  const work = { id: 0, owner: state.id, city: city.id };
  sim.greatWorks.rows.push(work);
  state.income = 12;
  const cashBefore = bank.cash + state.gold;
  assert.ok(sim.bankWorkCredit(work, state, city, 8, "construcción"));
  assert.equal(bank.cash + state.gold, cashBefore);
  assert.equal(sim.debtOf(state).bank, 8);
  assert.equal(bank.loans[0], work.contracts[0]);
  assert.equal(sim.bankWorkCredit(work, state, city, 1, "conservación"), false);

  const { sim: copy, rulesVersion } = await PX.loadBlob(await PX.saveBlob(sim));
  const restoredBank = copy.urbanBanks[0], restoredCity = copy.cities[city.id], borrower = copy.factions[state.id];
  assert.equal(rulesVersion, 10);
  assert.equal(restoredBank.loans[0], copy.greatWorks.rows[0].contracts[0]);
  copy.year += 5;
  copy.urbanBankStep();
  assert.equal(restoredBank.loans[0].status, "pagado");
  assert.equal(copy.debtOf(borrower).bank, 0);
  assert.ok(Math.abs(borrower.gold + restoredBank.cash - cashBefore) < 1e-8);

  assert.ok(copy.bankWorkCredit(copy.greatWorks.rows[0], borrower, restoredCity, 7, "conservación"));
  borrower.gold = 0;
  restoredCity.bank = null;
  copy.year += 5;
  copy.urbanBankStep();
  assert.equal(restoredBank.closed, copy.year);
  assert.equal(restoredBank.losses, 7);
  assert.equal(restoredBank.cash, 0);
  assert.ok(Math.abs(restoredBank.returned + restoredBank.losses - restoredBank.equity - restoredBank.income) < 1e-8);
});

test("Sólo un tratado con autoría verificada y estudio pagado recupera una técnica perdida", () => {
  const { PX, sim, city, state } = setup();
  const author = sim.chars[state.ruler], technique = PX.INV_BY.riego;
  assert.equal(sim.documentTechnique(author, city, state, technique), undefined);
  sim.firstInv = { riego: { y: sim.year, f: state.id, by: author.id, c: city.id } };
  const work = sim.documentTechnique(author, city, state, technique);
  assert.equal(work.technique, "riego");
  assert.equal(sim.documentTechnique(author, city, state, technique), undefined);
  const copy = sim.artifacts[work.copies[0]];
  sim.year += 20;
  assert.equal(sim.studyTechnique(work, copy), false);
  state.invs = {};
  state.lostInv = { riego: sim.year - 3 };
  const money = state.gold;
  assert.equal(sim.studyTechnique(work, { ...copy }), false);
  assert.equal(sim.studyTechnique(work, copy), true);
  assert.equal(state.invs.riego.origin, "redescubrimiento");
  assert.equal(state.invs.riego.document, copy.id);
  assert.ok(state.gold < money);
  assert.equal(sim.studyTechnique(work, copy), false);
});

test("El retorno registrado usa la autoridad de cohortes y conserva residentes", () => {
  const { sim, city: origin } = setup();
  const destination = sim.cities.find(city => city !== origin);
  destination.pop = 800;
  origin.stability = 0.91;
  destination.stability = 0.65;
  const initial = origin.pop + destination.pop;
  const moved = sim.movePeople(origin, destination, origin.culture, null, 190);
  sim.recordDiaspora(origin, destination, origin.culture, moved);
  sim.routes = [{ a: origin.id, b: destination.id, blocked: true, v: 9 }];
  sim.year += 25;
  sim.diasporaReturnStep();
  assert.equal(destination.diasporas[0].returned, 0);
  sim.routes[0].blocked = false;
  sim.diasporaReturnStep();
  assert.ok(destination.diasporas[0].returned > 0);
  assert.ok(Math.abs(origin.pop + destination.pop - initial) < 1e-8);
});

test("Una mediación exige contactos con ambos bandos y concluye por el tratado ordinario", () => {
  const { sim } = setup();
  const [attacker, defender, neutral] = sim.factions;
  const war = sim.startWar([attacker], [defender], "conquista");
  sim.year = 20;
  war.score = 3;
  war.exA = war.exD = 0.3;
  attacker.neighbors = [neutral.id];
  neutral.neighbors = [attacker.id];
  const mediator = sim.chars[neutral.ruler];
  mediator.traits = ["diplomatico"];
  neutral.gold = 110;
  sim.getRel(neutral.id, attacker.id).op = 45;
  sim.getRel(neutral.id, defender.id).op = 45;
  assert.equal(sim.mediateWar(war, attacker, defender), false);
  neutral.neighbors.push(defender.id);
  assert.equal(sim.mediateWar(war, attacker, defender), true);
  assert.equal(war.winner, "white");
  assert.equal(war.mediation.by, neutral.id);
  assert.equal(sim.mediateWar(war, attacker, defender), false);
  assert.equal(neutral.gold, 98);
  assert.equal(sim.peekRel(attacker.id, defender.id).truce, sim.year + 30);
});

test("La mentoría escolar conserva la obra y consume recursos en el productor", () => {
  const { sim, city, state } = setup();
  const author = id => sim.newChar({ f: state, city, born: sim.year - id, culture: sim.cultures[city.culture] });
  const master = author(52), student = author(24);
  const work = { k: "libro", n: "Ideas de la escuela", y: sim.year - 5 };
  master.fig = { k: "filosofo", works: [work, { k: "libro" }] };
  student.fig = { k: "sabio", works: [] };
  sim.figures = [master.id, student.id];
  const knowledge = student.lea, treasury = state.gold;
  sim.mentorStep();
  assert.equal(student.lea, knowledge + 1);
  assert.equal(student.mentor.work, work);
  assert.equal(master.disciples[0], student.id);
  sim.mentorStep();
  assert.equal(state.gold, treasury - 10);
});

test("Un matrimonio sólo refuerza una pretensión en crisis con respaldo cultural local", () => {
  const { sim, city, state } = setup();
  const host = sim.factions.find(candidate => candidate !== state);
  const claimant = sim.newChar({ f: host, born: sim.year - 37, culture: sim.cultures[city.culture], court: host.id });
  const ruler = sim.chars[host.ruler];
  sim.year += 40;
  const spouse = sim.newChar({ f: host, born: sim.year - 26, culture: sim.cultures[city.culture], court: host.id, father: ruler });
  claimant.spouse = spouse.id;
  spouse.spouse = claimant.id;
  const exile = { fid: state.id, cul: city.culture };
  city.stability = 0.7;
  assert.equal(sim.exileSupport(exile, claimant, city, state, host), 0);
  city.stability = 0.3;
  assert.equal(sim.exileSupport(exile, claimant, city, state, host), 0.04);
  assert.equal(exile.support.spouse, spouse.id);
  assert.equal(exile.support.priorState, state.id);
});

test("La deliberación financiada sólo se cumple cuando el orden legal aprueba el cambio", () => {
  const { sim, state, city } = setup();
  sim.setStrategyMode("active");
  state.era = 7;
  state.gov = "republica";
  state.ideo = "liberalismo";
  state.law = { lim: 0, pol: 1, vote: 0, relf: 0, hist: [] };
  const plan = { id: 1, family: "reform", city: city.id, status: "active", grant: 1, deadline: 30,
    baseline: { level: 0 } };
  sim.national.states.set(state.id, { plans: [plan] });
  sim.year = 6 + (10 - state.id % 10) % 10;
  sim.rng.chance = probability => probability >= 0.2;
  assert.equal(sim.strategyLawPlan(state, "reform"), plan);
  assert.equal(plan.applied, undefined);
  sim.lawStep();
  assert.equal(state.law.lim, 1);
  assert.equal(plan.applied, sim.year);
  assert.ok(state.law.hist.some(row => row.k === "carta"));
});

test("The Human Age retoma el mismo año siguiente y una partida Part II conserva sus reglas", async () => {
  const { PX, sim } = setup();
  while (sim.year < 42) sim.step();
  const { sim: copy } = await PX.loadBlob(await PX.saveBlob(sim));
  const next = sim.year + 20;
  while (sim.year < next) { sim.step(); copy.step(); }
  assert.equal(digest(sim), digest(copy));
  assert.equal(JSON.stringify(sim.cities.map(city => city.labor)), JSON.stringify(copy.cities.map(city => city.labor)));
  const legacy = loadEngine().create({ partII: true });
  const old = await PX.loadBlob(await PX.saveBlob(legacy));
  assert.equal(old.rulesVersion, 9);
  assert.equal(old.sim.humanAge, undefined);
});
