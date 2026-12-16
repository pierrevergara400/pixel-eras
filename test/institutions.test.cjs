"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loadEngine, digest } = require("../tools/engine.cjs");

function world(mode, wealth = 115, families = ["house"]) {
  const engine = loadEngine();
  const sim = engine.create({ seed: 42 });
  sim.year = 220;
  sim.setInstitutionMode(mode, families);
  const seat = sim.cities[0], state = sim.factions[seat.faction];
  state.era = 4;
  state.gold = 100;
  state.income = 12;
  state.wars = 1;
  const second = sim.cities.find(c => c.faction !== state.id);
  sim.transferCity(second, state, true);
  sim.reconcileCityOwners();
  const house = sim.foundTradeHouse(seat);
  house.wealth = wealth;
  return { ...engine, sim, seat, state, house, second };
}

test("Una casa en sombra observa el crédito. La decisión activa conserva la liquidez y la deuda", () => {
  const off = world("off"), shadow = world("shadow"), active = world("active");
  for (const run of [off, shadow, active]) run.sim.houseLend(run.house);
  assert.equal(digest(off.sim), digest(shadow.sim));
  assert.equal(JSON.stringify(off.house), JSON.stringify(shadow.house));
  assert.equal(shadow.house.loans.length, 1);
  assert.equal(shadow.state.gold + shadow.house.wealth, 215);
  assert.equal(shadow.house.loans[0].amt, shadow.state.gold - 100);
  assert.equal(shadow.sim.institutions.stats["house/credit-counterfactual"], 1);
  assert.equal(active.house.loans.length, 0);
  assert.equal(active.house.wealth, 115);
  assert.equal(active.state.gold, 100);
  assert.equal(active.sim.rng.s, off.sim.rng.s);
  const [rejection] = active.sim.institutions.examples;
  assert.equal(rejection.state, active.state.id);
  assert.equal(rejection.war, true);
  assert.equal(active.sim.historyQuery(rejection.event).entry.decision.institution.applied, true);
  active.sim.houseLend(active.house);
  assert.equal(active.sim.institutionOf(active.house).events.length, 1);
});

test("Los préstamos existentes pagan al acreedor y la quiebra y fusión conservan sus referencias", () => {
  const { sim, seat, house, state } = world("active", 500);
  sim.houseLend(house);
  const [loan] = house.loans;
  assert.ok(loan.amt > 0);
  const before = state.gold;
  sim.year++;
  sim.houseTick(house, new Map());
  assert.ok(state.gold < before);
  const other = sim.foundTradeHouse(seat);
  const wealth = other.wealth;
  sim.houseAbsorb(other, house, "fusion");
  assert.equal(house.into, other.id);
  assert.equal(sim.institutionOf(house).status, "extinct");
  assert.equal(other.loans[0], loan);
  assert.equal(house.loans.length, 0);
  const fused = other.wealth;
  assert.ok(fused > wealth);
  sim.houseAbsorb(other, house, "fusion");
  assert.equal(other.wealth, fused);
  sim.houseBreak(other, "prueba dirigida");
  assert.equal(sim.institutionOf(other).status, "extinct");
  assert.equal(other.wealth, 0);
  assert.equal(other.loans.length, 0);
});

test("El registro recargado referencia a la casa original y preserva un dato histórico desconocido", async () => {
  const { PX, sim, seat, house } = world("active");
  seat.school = { n: "Colegio sin fecha" };
  const school = sim.institutionFound("school", seat.school, seat.id);
  const { sim: loaded, rulesVersion } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(rulesVersion, 4);
  assert.equal(loaded.institutionOf(loaded.houses2[house.id]).source, loaded.houses2[house.id]);
  assert.equal(loaded.institutionOfId(school.id).source, loaded.cities[seat.id].school);
  assert.equal(loaded.institutionOfId(school.id).source.y, undefined);
  assert.equal(loaded.institutionOfId(school.id).founderState, null);
  const n = loaded.institutions.rows.length;
  loaded.setInstitutionMode("active");
  loaded.institutionFound("school", loaded.cities[seat.id].school, seat.id);
  assert.equal(loaded.institutions.rows.length, n);
  sim.step(); loaded.step();
  assert.equal(digest(sim), digest(loaded));
});

test("Una escuela cerrada reabre en otro Estado con el investigador, fondos existentes y el mismo ID", () => {
  const { sim, seat, state } = world("active", 500, ["school"]);
  const target = sim.cities.find(c => c.alive && c.faction !== state.id);
  const host = sim.factions[target.faction];
  target.level = 3;
  target.culture = host.culture = seat.culture;
  host.gold = 500;
  sim.getRel(state.id, host.id).op = 20;
  sim.routes = [{ a: seat.id, b: target.id, v: 1 }];
  const scholar = sim.newChar({ born: 174, city: seat, culture: sim.cultures[seat.culture], role: "Sabio" });
  scholar.fig = { k: "sabio", works: [{ k: "libro", n: "Estudio" }] };
  const school = { by: scholar.id, n: "Universidad", y: 210, f: state.id };
  seat.school = school;
  const row = sim.institutionFound("school", school, seat.id);
  const closure = sim.log(2, "tecnologia", ["Se cierran las aulas."]);
  sim.institutionSchoolClosed(school, seat, closure);
  seat.school = null;
  sim.year += (6 - (sim.year + row.id) % 6) % 6;
  sim.institutionStep();
  assert.equal(target.school, school);
  assert.equal(row.seat, target.id);
  assert.equal(row.status, "active");
  assert.equal(scholar.city, target.id);
  assert.equal(scholar.fig.works.length, 1);
  assert.equal(host.gold, 472);
  assert.equal(sim.historyQuery(row.events.at(-1)).entry.causes[0], closure.id);
  sim.institutionStep();
  assert.equal(host.gold, 472);
});

test("Un museo evacúa piezas intactas una sola vez y una conurbación conserva su ID y custodia", () => {
  const { sim, seat, state, second } = world("active", 500, ["museum"]);
  state.gold = 600;
  second.level = 3;
  second.stability = 0.8;
  seat.stability = 0.3;
  sim.routes = [{ a: seat.id, b: second.id, v: 1 }];
  seat.museum = { name: "Gabinete", y: 211, visitors: 0 };
  const record = sim.institutionFound("museum", seat.museum, seat.id);
  const artifact = sim.newArtifact("obra", "Una obra", state, null, "", "", seat);
  const lost = sim.newArtifact("obra", "Obra perdida", state, null, "", "", seat);
  lost.lost = true;
  const owners = [artifact.f, artifact.f0, artifact.home];
  sim.year += (6 - (sim.year + record.id) % 6) % 6;
  sim.institutionStep();
  assert.equal(sim.artifacts[artifact.id], artifact);
  assert.equal(artifact.city, second.id);
  assert.deepEqual([artifact.f, artifact.f0, artifact.home], owners);
  assert.equal(lost.city, seat.id);
  assert.equal(seat.museum, undefined);
  assert.equal(second.museum, record.source);
  assert.equal(state.gold, 575);
  assert.ok(sim.mergeCity(seat, second));
  assert.equal(sim.institutionOf(seat.museum), record);
  assert.equal(artifact.city, seat.id);
  assert.equal(record.seats.length, 2);
  assert.equal(sim.institutionMetrics().duplicateSources, 0);
});

test("Una organización mantiene miembros y autoridad al perder la sede del Estado anfitrión", () => {
  const { sim, state, seat } = world("active", 500, ["organization"]);
  const members = sim.factions.filter(f => f.alive && f.id !== state.id && sim.cities[f.capital]?.alive).slice(0, 3);
  assert.equal(members.length, 3);
  members.forEach(f => { sim.cities[f.capital].stability = 0.8; });
  const org = sim.newOrg("tribunal", members, seat);
  const row = sim.institutionOf(org);
  const before = Array.from(members, f => f.id);
  seat.alive = false;
  state.alive = false;
  sim.year += (6 - (sim.year + row.id) % 6) % 6;
  sim.institutionStep();
  assert.ok(before.includes(sim.cities[org.seat].faction));
  assert.equal(sim.institutionOf(org), row);
  assert.deepEqual([...org.members], before);
  assert.equal(org.k, "tribunal");
  assert.equal(row.status, "active");
  assert.equal(row.seats.length, 1);
});

test("La reactivación del registro reconoce instituciones nacidas tras apagarlo sin duplicar identidades", () => {
  const { sim, seat, state, house } = world("shadow");
  const row = sim.institutionOf(house);
  sim.setInstitutionMode("off");
  seat.school = { n: "Escuela registrada", y: sim.year, f: state.id };
  sim.setInstitutionMode("shadow");
  assert.equal(sim.institutionOf(house), row);
  assert.equal(sim.institutionOf(seat.school).type, "school");
  assert.equal(sim.institutions.rows.length, 2);
});

test("El checkpoint institucional válido permite recuperar un fallo en la fase de instituciones", async () => {
  const { sim, PX, house } = world("active");
  const checkpoint = await PX.saveBlob(sim);
  const before = digest(sim);
  const savedStep = sim.institutionStep;
  sim.institutionStep = function () { this.institutions.rows.length = 0; throw new Error("fallo dirigido"); };
  assert.throws(() => sim.step(), /fallo dirigido/);
  assert.equal(sim.yearFailure.phase, "instituciones");
  delete sim.institutionStep;
  assert.equal(sim.institutionStep, savedStep);
  await assert.rejects(PX.saveBlob(sim), /años completos/);
  const { sim: loaded } = await PX.loadBlob(checkpoint);
  assert.equal(digest(loaded), before);
  assert.equal(loaded.institutionOf(loaded.houses2[house.id]).source, loaded.houses2[house.id]);
  assert.doesNotThrow(() => loaded.step());
});

test("La expropiación transfiere el saldo una vez y extingue solo los créditos del Estado expropiante", () => {
  const { sim, state, house } = world("active", 500);
  const lender = sim.institutionOf(house);
  const other = sim.factions.find(f => f.id !== state.id && sim.cities[f.capital]?.alive);
  const claim = { f: other.id, amt: 40, y: sim.year };
  house.loans.push({ f: state.id, amt: 60, y: sim.year }, claim);
  const oldGold = state.gold;
  sim.houseExpropriate(house, state, sim.chars[state.ruler], true, false);
  assert.equal(state.gold, oldGold + 300);
  assert.equal(house.wealth, 200);
  assert.equal(house.loans.length, 1);
  assert.equal(house.loans[0], claim);
  assert.equal(sim.institutionOf(house), lender);
});

test("Una casa conserva su identidad tras perder la sede y el Estado anfitrión", () => {
  const { sim, seat, state, house } = world("active", 500);
  const survivor = sim.cities.find(c => c.alive && c.faction !== state.id);
  house.branches.push(survivor.id);
  const row = sim.institutionOf(house);
  seat.alive = false;
  state.alive = false;
  sim.houseTick(house, new Map());
  assert.equal(house.alive, true);
  assert.equal(house.seat, survivor.id);
  assert.equal(row.seat, survivor.id);
  assert.equal(sim.institutionOf(house), row);
  assert.equal(row.seats[0].from, seat.id);
  assert.equal(row.sovereign, survivor.faction);
});
