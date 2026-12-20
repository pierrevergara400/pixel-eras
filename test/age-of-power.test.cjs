"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { loadEngine, digest } = require("../tools/engine.cjs");

const total = list => list.reduce((a, b) => a + b, 0);
const near = (a, b, eps = 1e-6) => assert.ok(Math.abs(a - b) <= eps * Math.max(1, Math.abs(a), Math.abs(b)), `${a} ≉ ${b}`);
function world(options = {}) {
  const engine = loadEngine(), sim = engine.create({ agePower: true, ...options });
  const [city, neighbor] = sim.cities;
  const state = sim.factions[city.faction], other = sim.factions[neighbor.faction];
  return { ...engine, sim, city, neighbor, state, other };
}
function facility(sim, city, type, extra = {}) {
  if (!sim.greatWorks) sim.setGreatWorksMode("active");
  const root = sim.greatWorks;
  const p = { id: root.rows.length, type, name: "Prueba " + type, city: city.id, location: {}, founder: null, foundedBy: city.faction,
    owner: city.faction, operator: null, overseer: null, start: sim.year, expected: sim.year, required: 1, estimate: 1, paid: 1, progress: 1,
    material: { wood: 0, metal: 0 }, labor: 0, upkeepPaid: 0, condition: 1, status: "operational", completed: sim.year,
    lastProgress: sim.year, events: [], owners: [], sponsors: [], activeYears: 0, ...extra };
  root.rows.push(p);
  sim.greatWorks = { ...root };
  return p;
}
function economy(city, p = [0, 40, 20, 0, 0], n = [0, 10, 5, 0, 30]) {
  city.eco = { p: p.slice(), n: n.slice(), sat: [1, 1, 1, 1, 1] };
}
function industrial(state) {
  state.era = 6;
  state.invs = { ...(state.invs || {}), hierro: {}, vapor: {}, molino: {}, domesticacion: {} };
}

test("Reglas 12 se declaran en el guardado y las reglas 11 no crean estructura por edades", async () => {
  const { sim, PX } = world();
  assert.equal(PX.rulesFor(sim), 12);
  const legacy = loadEngine().create({ finalFoundations: true });
  for (let i = 0; i < 12; i++) legacy.step();
  assert.equal(PX.rulesFor(legacy), 11);
  assert.ok(legacy.cities.every(c => c.ages == null));
});

test("Conservación demográfica anual: las edades suman la población y los nacimientos y defunciones cierran el censo", () => {
  const { sim } = world();
  for (let year = 0; year < 40; year++) {
    sim.step();
    for (const c of sim.cities) if (c.alive && c.ages) near(total(c.ages), c.pop, 1e-9);
    const census = sim.finalFoundationsData.years.at(-1);
    if (census) near(census.closing, census.opening + total(Object.values(census.changes)), 1e-7);
    const row = sim.powerData.demo.years.at(-1);
    assert.equal(row.year, sim.year);
    assert.ok(row.births >= 0 && row.deaths.natural >= 0);
  }
  assert.ok(sim.powerData.demo.cumulative.births > 0);
});

test("Nacimiento, defunción y envejecimiento siguen la estructura de edades", () => {
  const { sim, city, state } = world();
  city.pop = 1000; city.cap = 4000;
  city.ages = [0, 0, 500, 500, 0, 0];
  const delta = sim.demographyStep(city, state, 0);
  assert.ok(city.ages[0] > 0, "los nacimientos entran en 0-4");
  assert.ok(city.ages[4] > 0, "25-44 envejece hacia 45-64");
  assert.ok(Math.abs(city.vital.births - city.vital.deaths - delta) < 0.002);
  near(total(city.ages), city.pop, 1e-9);
  city.ages = [1000, 0, 0, 0, 0, 0]; city.pop = 1000;
  sim.demographyStep(city, state, 0);
  assert.ok(city.ages[1] > 150, "un quinto del grupo 0-4 pasa a 5-14 cada año");
  assert.equal(city.ages[5], 0);
});

test("Epidemia, hambruna y conflicto descuentan edades con perfiles distintos sin doble mortalidad", () => {
  const { sim, city } = world();
  city.pop = 1200;
  city.ages = [200, 200, 200, 200, 200, 200];
  sim.ageLoss(city, 120, "epidemias");
  city.pop -= 120;
  near(total(city.ages), city.pop, 1e-9);
  assert.ok(200 - city.ages[5] > 200 - city.ages[2], "la epidemia golpea más a los mayores que a los jóvenes adultos");
  const deaths = sim.powerData.demo.current.deaths;
  near(total(deaths.epidemias), 120, 1e-9);
  assert.equal(total(deaths.conflicto), 0);
  const before = city.ages.slice();
  sim.ageLoss(city, 60, "conflicto");
  city.pop -= 60;
  assert.ok(before[2] - city.ages[2] > before[0] - city.ages[0], "el conflicto recae sobre todo en adultos jóvenes");
});

test("Migración y conurbación conservan las personas y transportan su estructura de edades", () => {
  const { sim, city, neighbor } = world();
  city.pop = 800; neighbor.pop = 400;
  sim.reconcileAges(city); sim.reconcileAges(neighbor);
  const before = total(city.ages) + total(neighbor.ages);
  const moved = sim.movePeople(city, neighbor, city.culture, city.religion, 100, "migración");
  assert.ok(moved > 0);
  near(total(city.ages), city.pop, 1e-9);
  near(total(neighbor.ages), neighbor.pop, 1e-9);
  near(total(city.ages) + total(neighbor.ages), before, 1e-9);
  neighbor.x = city.x + 1; neighbor.y = city.y;
  const people = city.pop + neighbor.pop;
  if (sim.mergeCity(city, neighbor)) {
    const big = city.alive ? city : neighbor;
    near(total(big.ages), big.pop, 1e-9);
    near(big.pop, people, 1e-9);
  }
});

test("Extracción de carbón: el depósito conserva potencial = restante + extraído y exige técnica", () => {
  const { sim, city, state } = world();
  industrial(state);
  economy(city);
  sim.powerPrepare();
  const tile = city.i;
  sim.powerDepositTile(tile, city.id, "carbon");
  const row = sim.powerData.deposits.get(tile);
  assert.ok(row.known != null, "una era 6 conoce el carbón");
  city.labor = sim.allocateLabor(city, state);
  sim.powerMarketStart(new Map([[state.id, [city]]]));
  assert.ok(row.extracted > 0);
  near(row.potential, row.left + row.extracted, 1e-9);
  near(sim.powerData.ledger.extracted.coal, city.fuel.coal, 1e-9);
  // Pérdida técnica: sin hierro ni vapor no hay acceso al depósito.
  state.invs = {};
  const extracted = row.extracted;
  sim.powerPrepare(); sim.powerDepositTile(tile, city.id, "carbon");
  sim.powerMarketStart(new Map([[state.id, [city]]]));
  assert.equal(row.extracted, extracted, "sin técnica no se extrae");
  // Recuperación del conocimiento: al volver el vapor se reanuda la extracción.
  industrial(state);
  sim.powerPrepare(); sim.powerDepositTile(tile, city.id, "carbon");
  sim.powerMarketStart(new Map([[state.id, [city]]]));
  assert.ok(row.extracted > extracted);
});

test("Transporte de combustible por una ruta viva con pérdida y pago, y producción con balance energético", () => {
  const { sim, city, neighbor, state } = world();
  industrial(state);
  neighbor.faction = state.id;
  if (!state.cities.includes(neighbor.id)) state.cities.push(neighbor.id);
  economy(city); economy(neighbor);
  city.pop = neighbor.pop = 900;
  for (const c of [city, neighbor]) c.labor = sim.allocateLabor(c, state);
  neighbor.fuel = { coal: 0, oil: 0, gas: 0 };
  city.fuel = { coal: 60, oil: 0, gas: 0 };
  sim.powerData.ledger.extracted.coal += 60;
  sim.routes.push({ key: 99991, a: city.id, b: neighbor.id, v: 5, sea: false });
  facility(sim, neighbor, "steamworks", { staffing: 1 });
  const byState = new Map([[state.id, [city, neighbor]]]);
  // Un primer pulso registra la demanda mecánica y térmica que determina el pedido de combustible.
  sim.powerPrepare(); for (const c of [city, neighbor]) sim.powerCity(c, state); sim.powerGrid(byState);
  sim.powerPrepare();
  sim.powerMarketStart(byState);
  const L = sim.powerData.ledger;
  assert.ok(L.shipped.coal > 0, "se envía carbón");
  near(L.shipped.coal - L.received.coal, L.transportLoss, 1e-9);
  assert.ok(neighbor.fuel.coal > 0);
  for (const c of [city, neighbor]) sim.powerCity(c, state);
  sim.powerGrid(byState);
  const e = neighbor.eco.energy;
  assert.ok(e.sources["carbón"], "la central de vapor quema carbón");
  near(e.production - e.loss, e.used, 1e-9);
  assert.ok(e.used <= e.demand + 1e-9);
  const stock = sim.cities.reduce((t, c) => t + (c.fuel ? c.fuel.coal + c.fuel.oil + c.fuel.gas : 0), 0);
  near(L.extracted.coal - L.consumed.coal - L.transportLoss - L.lostStock, stock, 1e-9);
});

test("Consumo industrial: la manufactura usa madera y metal una sola vez", () => {
  const { sim, city, state } = world();
  industrial(state);
  economy(city, [0, 50, 30, 0, 0], [0, 10, 10, 0, 40]);
  const wood = city.eco.p[1], metal = city.eco.p[2];
  const inputs = { total: 0, drawn: [0, 0, 0] };
  const factor = sim.powerManufacture(city, [0, 0, 0], inputs);
  assert.equal(factor, 1);
  near(wood - city.eco.p[1], 40 * 0.06, 1e-9);
  near(metal - city.eco.p[2], 40 * 0.10, 1e-9);
  economy(city, [0, 10, 10, 0, 0], [0, 10, 10, 0, 40]);
  assert.equal(sim.powerManufacture(city, [0, 0, 0], inputs), 0, "sin excedentes no hay insumos");
});

test("Pérdida de suministro: perder la ruta que traía carbón registra una interrupción con causa", () => {
  const { sim, city, neighbor, state } = world();
  industrial(state);
  neighbor.faction = state.id;
  if (!state.cities.includes(neighbor.id)) state.cities.push(neighbor.id);
  economy(city); economy(neighbor);
  for (const c of [city, neighbor]) { c.pop = 900; c.labor = sim.allocateLabor(c, state); }
  city.fuel = { coal: 80, oil: 0, gas: 0 }; neighbor.fuel = { coal: 0, oil: 0, gas: 0 };
  const route = { key: 99992, a: city.id, b: neighbor.id, v: 5, sea: false };
  sim.routes.push(route);
  facility(sim, neighbor, "steamworks", { staffing: 1 });
  const byState = new Map([[state.id, [city, neighbor]]]);
  sim.powerPrepare(); for (const c of [city, neighbor]) sim.powerCity(c, state); sim.powerGrid(byState);
  sim.powerPrepare(); sim.powerMarketStart(byState);
  assert.deepEqual([...neighbor.fuelRoutes.coal], [99992]);
  assert.equal(neighbor.fuelRoutes.oil, undefined);
  route.dead = true;
  neighbor.fuel.coal = 0;
  sim.powerPrepare(); sim.powerMarketStart(byState);
  const row = sim.powerData.interruptions.at(-1);
  assert.equal(row?.city, neighbor.id);
  assert.equal(row.cause, "ruta perdida");
  assert.equal(row.kind, "coal", "la interrupción se atribuye al combustible que llegaba por la ruta");
  assert.ok(sim.getEvent(row.event));
  assert.ok(state.powerCauses.some(c => c.kind === "interrupción"));
  // Sin rutas usadas la clave desaparece: una clave con undefined cambiaría el orden tras guardar y cargar.
  assert.equal(Object.hasOwn(neighbor, "fuelRoutes"), false);
});

test("Cierre de central: la red pierde generación y lo registra; la reparación la restablece", () => {
  const { sim, city, state } = world();
  state.era = 8;
  state.invs = { hierro: {}, vapor: {}, acero: {}, electricidad: {} };
  economy(city, [0, 40, 20, 0, 0], [0, 10, 5, 0, 60]);
  city.pop = 3000; city.labor = sim.allocateLabor(city, state);
  city.fuel = { coal: 400, oil: 0, gas: 0 };
  sim.powerData.ledger.extracted.coal += 400;
  const plant = facility(sim, city, "thermalplant", { staffing: 1 });
  const byState = new Map([[state.id, [city]]]);
  const pulse = () => { sim.powerPrepare(); sim.powerMarketStart(byState); sim.powerCity(city, state); sim.powerGrid(byState); };
  pulse();
  assert.ok(state.powerGrid.generated > 0);
  near(state.powerGrid.generated, state.powerGrid.delivered + state.powerGrid.losses, 1e-2);
  const L = sim.powerData.ledger;
  near(L.generation, L.delivered + L.gridLoss, 1e-9);
  plant.status = "closed";
  pulse();
  assert.equal(state.powerGrid.generated ?? 0, 0, "una central cerrada no suministra");
  assert.ok(sim.powerData.stats.gridLosses >= 1);
  plant.status = "operational"; plant.restorations = 1;
  pulse();
  assert.ok(state.powerGrid.generated > 0, "la central reparada vuelve a generar");
});

test("Apertura de hospital: cobertura comprobada, defunciones evitadas y capacidad insuficiente", () => {
  const { sim, city, state } = world();
  state.era = 5; state.invMed = 0.4;
  city.pop = 400; city.ages = null; sim.reconcileAges(city);
  const hospital = facility(sim, city, "hospital", { staffing: 1 });
  const facilities = new Map([["hospital", hospital]]);
  const health = sim.powerHealth(city, state, facilities);
  assert.ok(health.coverage > 0.99, "un hospital completo cubre una ciudad pequeña");
  assert.ok(hospital.firstService === sim.year && sim.powerData.hospitals.averted > 0);
  city.pop = 20000; sim.reconcileAges(city);
  hospital.staffing = 0.5;
  const small = sim.powerHealth(city, state, facilities);
  assert.ok(small.coverage < 0.05, "la capacidad insuficiente deja a la mayoría sin servicio");
  hospital.status = "closed";
  assert.equal(sim.powerHealth(city, state, facilities).coverage, 0);
});

test("Pérdida técnica: una instalación puede mantenerse por práctica reciente pero no sin servicio", () => {
  const { sim, city, state, PX } = world();
  const spec = PX.GreatWorks.definitions.steamworks;
  const p = facility(sim, city, "steamworks", { lastService: sim.year });
  state.era = 6;
  assert.ok(spec.practice(sim, p, state));
  p.lastService = sim.year - 40;
  assert.ok(!spec.practice(sim, p, state));
});

test("Guardado y carga conservan demografía, energía y continuación", async () => {
  const { sim, PX } = world();
  sim.setGreatWorksMode("active");
  for (let i = 0; i < 60; i++) sim.step();
  const state = world => JSON.stringify({ power: world.powerData, ages: world.cities.map(c => c.ages), health: world.cities.map(c => c.health) },
    (_k, v) => v instanceof Map ? [...v] : v);
  const { sim: copy, rulesVersion } = await PX.loadBlob(await PX.saveBlob(sim));
  assert.equal(rulesVersion, 12);
  assert.equal(copy.agePower, true);
  assert.equal(state(copy), state(sim));
  for (let i = 0; i < 10; i++) { sim.step(); copy.step(); }
  assert.equal(digest(copy), digest(sim));
  assert.equal(state(copy), state(sim));
});

test("Determinismo: la misma semilla produce la misma historia demográfica y energética", () => {
  const a = world().sim, b = world().sim;
  for (let i = 0; i < 50; i++) { a.step(); b.step(); }
  assert.equal(digest(a), digest(b));
  assert.equal(JSON.stringify(a.powerData.demo.years), JSON.stringify(b.powerData.demo.years));
});

test("Esperanza de vida: la salud la eleva de niveles preindustriales a modernos", () => {
  const { PX } = world();
  const A = PX.AgeOfPower;
  const low = A.lifeExpectancy(A.qFor(0.2, 0, 0, 0, [0, 0, 0, 0, 0, 0]));
  const high = A.lifeExpectancy(A.qFor(0.95, 0, 0.6, 0.4, [0, 0, 0, 0, 0, 0]));
  assert.ok(low > 25 && low < 40, String(low));
  assert.ok(high > 60 && high < 80, String(high));
});

test("Crisis energética: exige caída y causa registrada, y se cierra con la recuperación del suministro", () => {
  const { sim, city, state } = world();
  industrial(state);
  const scarce = () => economy(city, [0, 10, 20, 0, 0], [0, 10, 5, 0, 90]);
  scarce();
  city.pop = 900; city.labor = sim.allocateLabor(city, state);
  const byState = new Map([[state.id, [city]]]);
  const pulse = () => { sim.powerPrepare(); sim.powerMarketStart(byState); sim.powerCity(city, state); sim.powerGrid(byState); sim.powerAfterMarket(byState); };
  // Sin causa registrada, un déficit no abre crisis.
  state.power = { year: sim.year - 5, demand: 30, used: 27, ratio: 0.9, history: [] };
  pulse();
  assert.ok(state.power.ratio < 0.62, "la ciudad no cubre su demanda industrial sin combustible");
  assert.equal(state.power.crisis, null);
  // Con una interrupción registrada y una caída desde el 90 %, se abre la crisis.
  state.power = { ...state.power, ratio: 0.9 };
  scarce();
  state.powerCauses = [{ year: sim.year, kind: "interrupción", event: null }];
  pulse();
  const crisis = sim.powerData.crises.at(-1);
  assert.ok(crisis && crisis.status === "abierta");
  assert.deepEqual(crisis.causes.map(c => c.kind), ["interrupción"]);
  assert.ok(sim.getEvent(crisis.event));
  // Una central de vapor con carbón restablece el suministro y cierra la crisis.
  facility(sim, city, "steamworks", { staffing: 1 });
  city.fuel = { coal: 500, oil: 0, gas: 0 };
  sim.powerData.ledger.extracted.coal += 500;
  for (let i = 0; i < 3 && crisis.status === "abierta"; i++) { economy(city, [0, 400, 20, 0, 0], [0, 10, 5, 0, 90]); pulse(); }
  assert.equal(crisis.status, "superada");
  assert.ok(crisis.end >= crisis.start);
});

test("Interrupción por combustible: perder una ruta de carbón no se atribuye al petróleo que nunca llegó", () => {
  const { sim, city, neighbor, state } = world();
  industrial(state);
  state.era = 8;
  state.invs = { ...state.invs, electricidad: {} };
  neighbor.faction = state.id;
  if (!state.cities.includes(neighbor.id)) state.cities.push(neighbor.id);
  economy(city); economy(neighbor);
  for (const c of [city, neighbor]) { c.pop = 900; c.labor = sim.allocateLabor(c, state); }
  city.fuel = { coal: 80, oil: 0, gas: 0 }; neighbor.fuel = { coal: 0, oil: 0, gas: 0 };
  const route = { key: 99993, a: city.id, b: neighbor.id, v: 5, sea: false };
  sim.routes.push(route);
  facility(sim, neighbor, "steamworks", { staffing: 1 });
  const byState = new Map([[state.id, [city, neighbor]]]);
  sim.powerPrepare(); for (const c of [city, neighbor]) sim.powerCity(c, state); sim.powerGrid(byState);
  sim.powerPrepare(); sim.powerMarketStart(byState);
  assert.deepEqual([...neighbor.fuelRoutes.coal], [99993]);
  route.dead = true;
  // El carbón queda cubierto con existencias propias; el petróleo falta, pero nunca llegó por esa ruta.
  neighbor.fuel.coal = 500;
  const before = sim.powerData.interruptions.length;
  sim.powerPrepare(); sim.powerMarketStart(byState);
  assert.equal(sim.powerData.interruptions.length, before);
});
