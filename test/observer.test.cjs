"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { loadEngine, digest } = require("../tools/engine.cjs");

test("el índice reconoce alias y fechas, recupera anclas y presenta estados explícitos", () => {
  const { PX, create } = loadEngine();
  const s = create(), owner = s.factions[0], city = s.cities[0], O = PX.Observer;
  const record = s.log(1, "fundacion", [{ k: "f", id: owner.id, n: "Época Mítica" }, " funda ", s.rc(city)]);
  s.pinEvent(record.id);
  for (let i = 0; i < 20000; i++) s.log(1, "cultura", ["Relleno"]);
  assert.ok(!s.chron.includes(record));
  assert.ok(O.search(s, { k: "e", q: "epoca mitica", from: 1, to: 1 }).rows.some(row => row.id === record.id));
  assert.ok(O.search(s, { k: "f", q: "epoca mitica" }).rows.some(row => row.id === owner.id));
  assert.equal(O.search(s, { k: "e", q: "epoca mitica", from: 2, to: 5 }).total, 0);
  assert.equal(O.eventState(s, 999999), "ausente");
  const removed = s.log(1, "fundacion", ["Entrada retractada"]);
  s.pinEvent(removed.id);
  s.retractEventAt(s.chron.indexOf(removed));
  assert.equal(O.eventState(s, removed.id), "retirado");
  assert.equal(O.search(s, { k: "e", q: "entrada retractada" }).total, 0);
});

test("paginación causal mantiene dirección, referencias y lagunas", () => {
  const { PX, create } = loadEngine();
  const s = create(), city = s.cities[0], O = PX.Observer;
  const first = s.log(1, "politica", ["Origen"]);
  const outcomes = [];
  for (let i = 0; i < 23; i++) {
    const effect = s.log(1, "politica", ["Cambio ", s.rc(city)]);
    s.historyRecord(effect, { rule: "ensayo", causes: [first.id] });
    outcomes.push(effect);
  }
  const all = [0, 1, 2].flatMap(page => [...O.relations(s, first.id, { page, direction: "effects", entity: "c:" + city.id }).rows]);
  assert.deepEqual(all.map(e => e.id), outcomes.map(e => e.id));
  assert.equal(O.relations(s, first.id, { direction: "effects", from: 2 }).total, 0);
  s.retractEventAt(s.chron.indexOf(first));
  const missing = O.relations(s, outcomes[0].id);
  assert.equal(missing.gaps, 1);
  assert.equal(missing.rows[0].status, "retirado");
  assert.ok(O.episode(s, outcomes[0].id).gaps.some(row => row.status === "retirado"));
});

test("la proximidad de un asentamiento queda separada de la referencia exacta", () => {
  const { PX, create } = loadEngine(), s = create(), c = s.cities[0];
  const city = s.log(1, "fundacion", ["Asentamiento ", s.rc(c)]);
  const exact = s.log(1, "cultura", ["Casilla ", { k: "t", id: c.i, n: "Casilla" }]);
  const data = PX.Observer.place(s, "t", c.i);
  assert.ok(data.exactCities.includes(c.id));
  assert.ok(data.exact.includes(exact));
  assert.ok(!data.exact.includes(city));
  assert.ok(data.nearby.includes(city));
});

test("los períodos cuentan grupos completos y dejan explícito el solapamiento parcial", () => {
  const { PX, create } = loadEngine(), sim = create();
  sim.historyArchive = { since: 1, schema: 1, records: new Map(), summaries: new Map() };
  sim.historyArchive.summaries.set("1/guerra", { count: 6, from: 2, to: 92, type: "guerra" });
  const partial = PX.Observer.period(sim, 1, 50);
  assert.equal(partial.pruned, 0);
  assert.equal(partial.partialBuckets, 1);
  assert.equal(PX.Observer.period(sim, 1, 100).pruned, 6);
  sim.recordMap();
  const epochs = PX.Observer.epochs(sim, 0, 100);
  assert.equal(epochs[0].map, null);
  assert.ok(epochs[1].map.y <= sim.year);
});

test("consultar con frecuencia conserva proyección, RNG, serial y archivo al reanudar", async () => {
  const { PX, create } = loadEngine(), normal = create(), observed = create(), O = PX.Observer;
  for (let i = 0; i < 300; i++) {
    normal.step(); observed.step();
    if (i % 12 !== 0) continue;
    const city = observed.cities[0];
    O.lookup(observed, city.name.slice(0, 4));
    O.place(observed, "c", city.id);
    O.period(observed, observed.year - 100, observed.year);
    O.records(observed);
    O.pantheon(observed, "political");
    const selected = O.recommend(observed);
    if (selected[0]) O.episode(observed, selected[0].id);
    if (observed.chron.length) O.relations(observed, observed.chron.at(-1).id, { direction: "effects" });
  }
  assert.equal(digest(observed), digest(normal));
  const blob = await PX.saveBlob(observed, { observer: { favorites: ["c:0"], notifications: "quiet" } });
  const loaded = await PX.loadBlob(blob);
  assert.deepEqual([...loaded.meta.observer.favorites], ["c:0"]);
  assert.equal(digest(loaded.sim), digest(normal));
  assert.ok(!Object.hasOwn(loaded.sim, "observer"));
  normal.step(); loaded.sim.step();
  assert.equal(digest(loaded.sim), digest(normal));
});
