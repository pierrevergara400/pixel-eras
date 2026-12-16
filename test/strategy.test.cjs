"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { loadEngine, digest } = require("../tools/engine.cjs");

function fixture(mode = "active") {
  const engine = loadEngine(), sim = engine.create();
  sim.setStrategyMode(mode);
  sim.year = 100;
  const [state, rival, partner] = sim.factions;
  for (const f of sim.factions) f.neighbors = [];
  state.neighbors = [rival.id, partner.id];
  state.mil = 100;
  rival.mil = 350;
  partner.mil = 30;
  const relation = sim.getRel(state.id, rival.id);
  relation.op = -85;
  sim.getRel(state.id, partner.id).op = 58;
  return { ...engine, sim, state, rival, partner, relation };
}

function revise(sim, state) {
  const current = sim.strategyOf(state.id);
  if (current) { sim.year++; current.nextReview = sim.year; }
  else sim.year += (5 - (sim.year + state.id) % 5) % 5;
  sim.strategyStep();
  return sim.strategyOf(state.id);
}

function claim(sim, state, rival) {
  const target = sim.cities[rival.cities[0]];
  sim.titles = [{ id: 0, tier: 2, base: "Ducado documentado", holder: state.id, seat: target.id, de: [target.id], parent: -1, hist: [] }];
  target.duchy = 0;
  return target;
}

test("1–2, 8 y 14 · amenaza regional, sobreextensión y guerra demasiado cara conservan las guardas", () => {
  const { sim, state, rival, relation } = fixture();
  state.wars = 3;
  const strategy = revise(sim, state);
  assert.equal(strategy.plans[0].family, "survival");
  assert.equal(strategy.review.threat, rival.id);
  assert.equal(strategy.review.wars, 3);
  let draws = 0;
  sim.rng.next = () => { draws++; return 0.08; };
  const ca = sim.strategyWarRoll(state, rival, relation, 0.1);
  assert.equal(draws, 1);
  assert.equal(ca.pass, false);
  assert.ok(ca.trace.changed);
  assert.equal(sim.strategyWarRoll(state, rival, relation, 0).trace, undefined);
  const war = { id: 1, type: "conquista", start: 70, exA: 0.9, exD: 0.2 };
  const peace = sim.strategyPeaceRoll(war, state, rival, 0.07);
  assert.ok(peace.pass);
  assert.equal(peace.trace.changed, true);
  assert.equal(sim.strategyPeaceRoll({ ...war, world: true }, state, rival, 0.07).trace, undefined);
});

test("3 · dependencia y deuda usan rutas y préstamos reales y el éxito exige conservar flujo", () => {
  const { sim, state, rival, partner, relation } = fixture();
  state.era = rival.era = partner.era = 2;
  relation.op = 50;
  state.gold = 80;
  state.income = 25;
  sim.houses2 = [{ alive: true, seat: sim.cities[rival.capital].id, loans: [{ f: state.id, amt: 120 }] }];
  sim.routes = [{ a: state.capital, b: rival.capital, v: 10 }];
  let strategy = revise(sim, state);
  const trade = strategy.plans.find(p => p.family === "trade");
  assert.ok(trade);
  assert.equal(trade.target, partner.id);
  assert.equal(strategy.review.debt, 120);
  assert.equal(strategy.review.partnerShare, 1);
  // Una segunda ruta que reduce la concentración y mantiene el valor total.
  sim.routes = [{ a: state.capital, b: rival.capital, v: 7 }, { a: state.capital, b: partner.capital, v: 5 }];
  strategy = revise(sim, state);
  assert.equal(strategy.past.find(p => p.id === trade.id).status, "completed");
  assert.equal(state.gold, 80);
  assert.equal(sim.houses2[0].loans[0].amt, 120);
});

test("4–6 · una reclamación puede recuperarse, suspenderse o quedarse sin objeto", () => {
  const first = fixture(), target = claim(first.sim, first.state, first.rival);
  first.rival.mil = 50;
  const a = revise(first.sim, first.state);
  const plan = a.plans.find(p => p.family === "recovery");
  assert.equal(plan.city, target.id);
  first.sim.transferCity(target, first.state, true);
  revise(first.sim, first.state);
  assert.equal(a.past.find(p => p.id === plan.id).status, "completed");

  const second = fixture(), c = claim(second.sim, second.state, second.rival);
  second.rival.mil = 50;
  const b = revise(second.sim, second.state);
  const other = b.plans.find(p => p.family === "recovery");
  second.rival.mil = 1200;
  revise(second.sim, second.state);
  assert.equal(other.status, "suspended");
  second.sim.transferCity(c, second.partner, true);
  revise(second.sim, second.state);
  assert.equal(b.past.find(p => p.id === other.id).status, "abandoned");
});

test("7 · una alianza no supera el umbral y un tribunal veta una guerra estratégica", () => {
  const { sim, state, rival, partner, relation } = fixture();
  partner.neighbors = [rival.id];
  const s = revise(sim, state);
  sim.year += (5 - (sim.year + state.id + partner.id) % 5) % 5;
  assert.ok(s.plans.some(p => p.family === "survival"));
  const neutral = sim.getRel(state.id, partner.id);
  neutral.op = 38;
  const serial = sim.nextEid;
  assert.equal(sim.strategyAllianceRoll(state, partner, neutral, 0.02).pass, false);
  assert.equal(neutral.st, "paz");
  assert.equal(sim.nextEid, serial);
  assert.equal(sim.national.stats.rejected["opinión insuficiente para una alianza ordinaria"], 1);
  sim.sph = { orgs: [{ k: "tribunal", n: "Tribunal", members: [state.id, rival.id] }], gap: {} };
  sim.rng.chance = () => true;
  const strategy = sim.strategyAggression(state, rival, relation, 0.1);
  assert.equal(sim.startWar([state], [rival], "conquista", { observed: { strategy } }), null);
  assert.equal(strategy.veto, "arbitraje del tribunal");
  assert.ok(sim.historyArchive.records.get(strategy.event).decision.strategy.veto);
});

test("9–10 · una sucesión puede continuar una defensa o abandonar una reclamación", () => {
  const first = fixture(), a = revise(first.sim, first.state), old = a.plans[0];
  const successor = first.sim.chars[first.partner.ruler];
  first.sim.setRuler(first.state, successor, true);
  revise(first.sim, first.state);
  assert.ok(a.plans.includes(old));
  assert.equal(old.successions, 1);
  const second = fixture();
  claim(second.sim, second.state, second.rival);
  second.rival.mil = 55;
  const b = revise(second.sim, second.state);
  const recovery = b.plans.find(p => p.family === "recovery");
  const other = second.sim.chars[second.partner.ruler];
  other.traits.push("diplomatico");
  // Presión fiscal fuerte conserva la legalidad del objetivo, pero cambia su prioridad.
  second.state.gold = 10; second.state.income = 0;
  second.sim.houses2 = [{ alive: true, seat: second.rival.capital, loans: [{ f: second.state.id, amt: 400 }] }];
  second.sim.setRuler(second.state, other, true);
  revise(second.sim, second.state);
  assert.equal(b.past.find(p => p.id === recovery.id)?.status, "abandoned");
});

test("11–13, 15 · fin de Estado, unión, restauración y unificación conservan IDs y autoridad", () => {
  const { sim, state, rival, partner } = fixture();
  const old = revise(sim, state), loser = old.plans[0].id;
  assert.ok(sim.uniteCrowns(partner, state, "boda", sim.chars[partner.ruler], "Unión dirigida"));
  sim.reconcileCityOwners();
  if (state.alive) sim.destroyFaction(state);
  sim.strategyStep();
  assert.equal(old.past.find(p => p.id === loser).status, "abandoned");
  assert.equal(state.merged, partner.id);
  const c = sim.cities[partner.capital], prior = sim.factions.length;
  const restored = sim.spawnState(partner, [c], "reino", { how: "restauracion", baseName: state.baseName, seat: c, origin: "exilio" });
  assert.equal(restored.id, prior);
  assert.equal(sim.strategyOf(restored.id), undefined);
  for (const city of sim.cities) if (city.alive && city.faction !== partner.id) sim.transferCity(city, partner, true);
  sim.reconcileCityOwners();
  sim.strategyStep();
  assert.ok(sim.cities.filter(c => c.alive).every(c => c.faction === partner.id));
  assert.equal(rival.cities.length, 0);
});

test("16 · un país sin contactos no obtiene una estimación inventada", () => {
  const { sim, state } = fixture();
  state.neighbors = [];
  sim.cities[state.capital].stability = 0.9;
  const s = revise(sim, state);
  assert.equal(s.review.estimates.length, 0);
  assert.equal(s.review.partnerShare, null);
  assert.equal(s.plans.length, 0);
});

test("17 · V2 conserva objetivo activo, revisión, sucesión, guerra, suspensión y deuda", async () => {
  const { sim, state, rival, partner, PX } = fixture();
  claim(sim, state, rival);
  rival.mil = 45;
  let live = revise(sim, state);
  assert.ok(live.plans.length);
  for (const round of [0, 1]) {
    if (round) {
      sim.startWar([state], [partner], "conquista");
      sim.setRuler(state, sim.chars[partner.ruler], true);
      sim.houses2 = [{ alive: true, seat: rival.capital, loans: [{ f: state.id, amt: 350 }] }];
      state.gold = 20;
      rival.mil = 900;
      live = revise(sim, state);
      assert.ok(live.plans.some(p => p.status === "suspended"));
    }
    const restored = await PX.loadBlob(await PX.saveBlob(sim));
    assert.equal(restored.rulesVersion, 3);
    assert.equal(restored.sim.strategyMode(), "active");
    assert.equal(JSON.stringify(restored.sim.strategyOf(state.id)), JSON.stringify(live));
  }
});

test("18 · la Cruzada conserva su resolución especial con estrategia activa", () => {
  const { sim, state, rival, relation } = fixture();
  state.wars = 3;
  revise(sim, state);
  const emperor = sim.spawnEmperor(sim.cities[state.capital], "prueba", "cruzada");
  sim.empRise(emperor);
  assert.equal(sim.strategyAggression(state, rival, relation, 0.1), null);
  const arc = emperor.emperor;
  sim.year = arc.dl + 10;
  sim.emperorStep();
  assert.equal(arc.ended, "abandonado");
  assert.equal(emperor.died, null);
});

test("19–20 · desactivada/sombra coinciden y activa se reproduce tras guardar", async () => {
  const { create, PX } = loadEngine();
  const off = create(), shadow = create(), on = create(), replay = create();
  shadow.setStrategyMode("shadow"); on.setStrategyMode("active"); replay.setStrategyMode("active");
  for (let i = 0; i < 260; i++) { off.step(); shadow.step(); on.step(); replay.step(); }
  assert.equal(digest(off), digest(shadow));
  assert.equal(off.nextEid, shadow.nextEid);
  assert.equal(off.rng.s, shadow.rng.s);
  assert.equal(digest(on), digest(replay));
  assert.ok(shadow.national.stats.reviews > 0);
  const { sim: loaded } = await PX.loadBlob(await PX.saveBlob(on));
  loaded.step(); on.step();
  assert.equal(digest(on), digest(loaded));
  assert.equal(JSON.stringify(on.strategyMetrics()), JSON.stringify(loaded.strategyMetrics()));
});

test("Observer agrupa una guerra una sola vez y exige versiones distintas para una disputa", () => {
  const { sim, state, rival, PX } = fixture();
  const w = sim.startWar([state], [rival], "conquista");
  sim.endWar(w, "white");
  const first = sim.historyWarCause(w);
  const myths = sim.myths ||= [];
  const solo = sim.log(3, "cultura", ["Relato con una versión"]);
  myths.push({ id: 100, ev: solo.id, versions: [{ txt: "Una versión", who: "pueblo" }] });
  const dispute = sim.log(3, "cultura", ["Relato con dos versiones"]);
  myths.push({ id: 101, ev: dispute.id, versions: [{ txt: "Una versión" }, { txt: "Contradicha" }] });
  const rows = [...PX.Observer.recommend(sim)];
  assert.equal(rows.filter(r => r.group === "war/" + w.id).length, 1);
  assert.ok(rows.some(r => r.id === dispute.id && r.category === "Relatos en disputa"));
  assert.ok(!rows.some(r => r.id === solo.id && r.category === "Relatos en disputa"));
  assert.ok(!PX.Observer.recommend(sim, new Set([first])).some(r => r.group === "war/" + w.id));
});
