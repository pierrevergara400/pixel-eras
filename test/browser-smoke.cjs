"use strict";
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn, execFileSync } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const root = path.join(__dirname, "..");
const binary = process.env.PIXEL_ERAS_BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const type = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };
const token = randomUUID();
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "pixel-eras-browser-"));
const useBaseline = process.argv.includes("--baseline");
const screenshotPrefix = process.argv[3] && !process.argv[3].startsWith("--") ? process.argv[3] : null;
const onlyStrategy = process.argv.includes("--strategy-screenshots");
const onlyInstitutions = process.argv.includes("--institution-screenshots");
const onlyEnvironment = process.argv.includes("--environment-screenshots");
const onlyWorks = process.argv.includes("--works-screenshots");
const onlyRenaissance = process.argv.includes("--renaissance-screenshots");
const onlyPartII = process.argv.includes("--part-ii-screenshots");
const onlyHumanAge = process.argv.includes("--human-age-screenshots");
const onlyFinalFoundations = process.argv.includes("--final-foundations-screenshots");

function page() {
  return `<!doctype html><meta charset="utf-8"><style>html,body,iframe{width:100%;height:100%;margin:0;border:0;display:block;overflow:hidden}</style><iframe src="/index.html" onload="check(this.contentWindow)"></iframe>
<script>
async function check(w) {
  const tests = [];
  const ok = (value, label) => { if (!value) throw new Error(label); tests.push(label); };
  const wait = async (predicate) => {
    for (let i = 0; i < 240; i++) {
      if (predicate()) return;
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    throw new Error("Se agotó la espera de una transición");
  };
  let failure;
  let historyTimings;
  let observerTimings;
  const screenshot = async name => {
    if (!${Boolean(screenshotPrefix)} || ${onlyStrategy} && !["estrategia", "decision-estrategica"].includes(name) ||
        ${onlyInstitutions} && !name.startsWith("institucion-") || ${onlyEnvironment} && !name.startsWith("ambiente-") ||
        ${onlyWorks} && !name.startsWith("obras-") || ${onlyRenaissance} && !name.startsWith("renaissance-") || ${onlyPartII} && !name.startsWith("part-ii-") ||
        ${onlyHumanAge} && !name.startsWith("human-age-") ||
        ${onlyFinalFoundations} && !name.startsWith("foundations-")) return;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    const response = await fetch("/capture/" + name);
    if (!response.ok) throw new Error("Captura " + name + ": " + await response.text());
  };
  try {
    const g = w.GAME, px = w.PX, doc = w.document;
    ok(g.sim.year === 1 && g.speed === 0, "El mundo de fondo arranca pausado");
    w.localStorage.setItem("px-welcome", "1");
    const seed = Number(doc.querySelector("#opt-seed").value);
    const reference = px.createSimulation("isla", seed, "mediano", px.FINAL_FOUNDATIONS_RULES_VERSION ? { finalFoundations: true } : {});
    const projection = world => JSON.stringify([world.rng.s,world.cities,world.factions,world.chars,world.chron]);
    ok(projection(g.sim) === projection(reference), "El fondo usa las extensiones completas");
    doc.querySelector("#opt-start").click();
    g.setSpeed(0);
    ok(projection(g.sim) === projection(reference), "El modal funda el mismo mundo con la misma semilla");
    if (g.sim.humanAge) {
      const city = g.sim.cities[0], state = g.sim.factions[city.faction];
      const inspector = doc.querySelector("#tab-inspector");
      g.ui.inspect({ k: "f", id: state.id });
      ok(inspector.textContent.includes("Era estatal") && inspector.textContent.includes("Era mundial"),
        "La ficha identifica por separado las eras estatal y mundial");
      const draw = g.rend.ctx;
      draw.save();
      draw.font = '14px monospace';
      const prior = g.rend._placed;
      g.rend._placed = [];
      const first = g.rend.placeMapLabel(draw, city.name, 200, 130, 160);
      const second = g.rend.placeMapLabel(draw, city.name, 200, 130, 160);
      const third = g.rend.placeMapLabel(draw, city.name, 200, 130, 160);
      ok(first && second && third && new Set([first[1], second[1], third[1]]).size === 3,
        "Las etiquetas próximas usan tres posiciones disponibles sin solapamiento");
      g.rend._placed = prior;
      draw.restore();
      await screenshot("human-age-eras");
    }
    if (g.sim.finalFoundations) {
      const previous = g.sim, probe = px.createSimulation("isla", seed, "mediano", { finalFoundations: true });
      const city = probe.cities[0], state = probe.factions[city.faction];
      state.era = 6; city.level = 4; city.pop = city.peak = 4200; state.invs = { vapor: {} };
      city.eco = { p: [70, 40, 10, 0, 0], n: [60, 15, 5, 0, 35], sat: [1, 1, 1, 1, 1], year: probe.year };
      probe.allocateLabor(city, state); probe.industryEnergy(city, state, 3);
      g.sim = probe; g.rend.attach(probe); g.ui.attach(probe, g.rend);
      g.ui.inspect({ k: "c", id: city.id });
      const inspector = doc.querySelector("#tab-inspector");
      ok(inspector.textContent.includes("Estimación laboral") && inspector.textContent.includes("Energía industrial"),
        "La ciudad presenta capacidad laboral estimada y consumo energético industrial");
      g.rend.cam.x = (city.x + 0.5) * px.T;
      g.rend.cam.y = (city.y + 0.5) * px.T;
      g.rend.cam.z = 3;
      const industry = [...inspector.querySelectorAll("p")].find(p => p.textContent.startsWith("Energía industrial"));
      industry?.scrollIntoView({ block: "center" });
      await screenshot("foundations-ciudad");
      g.sim = previous; g.rend.attach(previous); g.ui.attach(previous, g.rend);
    }
    const initial = await px.saveBlob(g.sim, { name: "Laboratory smoke" });
    await px.saves.put("laboratory-smoke", { meta: { name: "Laboratory smoke" }, blob: initial });
    ok((await px.saves.list()).some(s => s.slot === "laboratory-smoke"), "IndexedDB escribe y enumera la ranura aislada");
    const record = await px.saves.get("laboratory-smoke");
    const reloaded = await px.loadBlob(record.blob);
    ok(projection(reloaded.sim) === projection(g.sim), "IndexedDB conserva la proyección del mundo");
    const legacy = await px.loadBlob(await (await fetch("/test/fixtures/pixel-eras-v1.pxe")).blob());
    ok(legacy.formatVersion === 1 && legacy.sim.year === 100, "El navegador carga el fixture V1");
    legacy.sim.step();
    ok(legacy.sim.year === 101, "El fixture V1 reanuda en navegador");
    doc.querySelector('.scn[data-k="continente"]').click();
    doc.querySelector("#opt-seed").value = "42";
    doc.querySelector("#opt-size").value = "pequeno";
    doc.querySelector("#opt-start").click();
    g.setSpeed(0);
    const [a, b] = g.sim.factions;
    const war = g.sim.startWar([a], [b], "conquista");
    g.sim.endWar(war, "white");
    const start = g.sim.historyWarCause(war);
    const peace = g.sim.historyQuery(start).effects[0];
    const mark = w.performance.now();
    g.ui.inspect({ k: "e", id: peace });
    historyTimings = { openMs: w.performance.now() - mark };
    const inspector = doc.querySelector("#tab-inspector");
    const cause = inspector.querySelector('[data-k="e"][data-id="' + start + '"]');
    ok(cause && inspector.textContent.includes("Causas verificadas"), "La ficha de paz muestra la declaración como causa verificada");
    await screenshot("causal");
    const begin = w.performance.now();
    inspector.querySelector('[data-k="e"][data-id="' + start + '"]').click();
    historyTimings.navigateMs = w.performance.now() - begin;
    ok(g.ui.cur.id === start && inspector.textContent.includes("Consecuencias posteriores verificadas"), "El enlace navega al acontecimiento y muestra el vínculo inverso");
    g.ui.inspect({ k: "e", id: 999999999 });
    ok(inspector.textContent.includes("no se conserva"), "La ficha expresa la ausencia");
    g.ui.setTab("atlas");
    ok(g.ui.tab === "atlas" && doc.querySelector("#atlas-bar").children.length > 0, "Atlas abre con sus categorías");
    await screenshot("atlas");
    g.ui.inspect({ k: "p", id: a.ruler });
    ok(g.ui.cur.k === "p" && inspector.textContent.length > 0, "La ficha personal sigue disponible");
    inspector.querySelector('[data-tree="p"]').click();
    ok(doc.querySelector("#lineage:not(.hidden) .lt-stage [data-pid]"), "La genealogía abre y dibuja sus personajes");
    doc.querySelector('#lineage [data-lt="close"]').click();
    const director = doc.querySelector("#btn-director");
    const previous = director.classList.contains("on");
    director.click();
    ok(director.classList.contains("on") !== previous, "El Director cambia de estado con su control");
    director.click();
    doc.querySelector("#btn-cronista").click();
    ok(doc.querySelector("#cr-modal:not(.hidden) #cr-body").textContent.length > 0, "El Cronista abre y muestra su contenido");
    doc.querySelector('#cr-modal [data-t="x"]').click();
    g.setSpeed(0);
    const archived = (await px.loadBlob(await px.saveBlob(g.sim))).sim;
    ok(archived.historyQuery(peace).entry.causes[0] === start, "El navegador conserva el vínculo causal al guardar y cargar");
    if (px.Observer) {
      const s = g.sim, O = px.Observer, ui = g.ui;
      const checkpoint = g.recovery;
      const measure = (name, fn) => {
        const t = w.performance.now(), value = fn();
        observerTimings[name] = +(w.performance.now() - t).toFixed(2);
        return value;
      };
      observerTimings = {};
      const control = px.createSimulation("continente", 43, "pequeno"), watched = px.createSimulation("continente", 43, "pequeno");
      const project = world => ({ rng: world.rng.s, serial: world.nextEid, cities: world.cities, factions: world.factions,
        chars: world.chars, wars: world.wars, cultures: world.cultures, religions: world.religions, chron: world.chron });
      const proof = world => JSON.stringify(project(world), (key, value) => key === "_t" ? undefined : value);
      const difference = (x, y, label = "") => {
        if (x === y) return null;
        if (typeof x !== "object" || typeof y !== "object" || x == null || y == null) return { label, x, y };
        for (const key of new Set([...Object.keys(x), ...Object.keys(y)])) {
          if (key === "_t") continue;
          const delta = difference(x[key], y[key], label + "/" + key);
          if (delta) return delta;
        }
        return null;
      };
      g.director.setMode("featured");
      g.sim = watched;
      g.rend.attach(watched);
      ui.attach(watched, g.rend);
      g.director.tick();
      for (let i = 0; i < 50; i++) {
        watched.step(); control.step();
        g.director.tick();
        if (i % 10 === 0) {
          for (const k of ["f", "c", "r", "u", "p"]) ui.inspect({ k, id: 0 });
          O.lookup(watched, watched.cities[0].name); O.recommend(watched);
          if (i === 0) ui.toggleFollow({ k: "c", id: 0 });
          ui.closeDrawer();
        }
        if (!observerTimings.firstDifference && proof(watched) !== proof(control)) {
          const detail = difference(project(watched), project(control));
          if (detail) observerTimings.firstDifference = { year: watched.year, ...detail };
        }
      }
      g.director.setMode("free");
      g.sim = s;
      g.rend.attach(s);
      ui.attach(s, g.rend);
      ok(proof(watched) === proof(control), "A/B · Fichas, favoritos y Director en modo de observación conservan la proyección");
      s.recordMap(); s.recordPowers();
      const click = selector => {
        const element = doc.querySelector(selector);
        if (!element) throw new Error("Control ausente " + selector);
        element.click();
      };
      const form = (selector, values) => {
        const element = doc.querySelector(selector);
        for (const [name, value] of Object.entries(values)) element.elements[name].value = value;
        element.requestSubmit();
      };
      // Prueba dirigida de integración. Conserva la identidad que luego consulta el Atlas.
      const target = s.cities[b.cities[0]];
      s.log(2, "fundacion", [s.rf(b), " funda ", s.rc(target), "."]);
      b.merged = a.id;
      for (const id of b.cities.slice()) s.transferCity(s.cities[id], a, true);
      b.alive = true;
      s.destroyFaction(b);
      ui.setTab("atlas");
      click('#atlas-bar [data-cat="observer"]');
      measure("atlasSearchMs", () => {
        form('[data-ob-form="atlas"]', { k: "f", q: b.baseName });
        form('[data-ob-form="atlas"]', { k: "f", q: b.baseName, status: "histórico" });
      });
      click('#atlas-list [data-k="f"][data-id="' + b.id + '"]');
      ok(inspector.textContent.includes("ESTADO DESAPARECIDO") && inspector.textContent.includes("funda") &&
        inspector.textContent.includes("Primer gobernante") && inspector.textContent.includes("Integración política"), "A · Estado extinto, fundación, gobernantes y sucesor por ID");
      await screenshot("extinto");
      ui.inspect({ k: "e", id: start });
      for (let i = 0; i < 22; i++) {
        const e = s.log(2, "guerra", [s.rw(war), " · registro de ensayo " + i]);
        s.historyRecord(e, { rule: "ensayo de paginación", causes: [start], war: war.id });
      }
      ui.renderInspector();
      measure("causalPageMs", () => click('#tab-inspector [data-ob="causal-page"][data-value="1"]'));
      ok(inspector.textContent.includes("2 / 3"), "B · Paginación causal tras la declaración de guerra");
      await screenshot("archivo-paginado");
      const original = s.chars[a.ruler];
      s.artifacts ||= [];
      const piece = s.newArtifact("obra", "Pieza de ensayo", a, original, "", "", target);
      s.loseArtifact(piece, target, "saqueo");
      const lost = s.historySource("loseArtifact", piece.id);
      const year = s.year;
      s.year += 150; a.era = 6;
      s.cityOf[target.i] = target.id;
      const chance = s.rng.chance;
      s.rng.chance = p => p === 0.02;
      s.artifactStep();
      s.rng.chance = chance;
      const found = s.historyEffects(lost)[0];
      ui.inspect({ k: "a", id: piece.id });
      ok(found > lost && inspector.querySelector('[data-k="e"][data-id="' + found + '"]'), "C · Artefacto, pérdida y recuperación enlazadas");
      ui.inspect({ k: "h", id: original.house });
      measure("lineageMs", () => click('#tab-inspector [data-tree="h"]'));
      ok(doc.querySelector("#lineage:not(.hidden) .lt-stage [data-pid]"), "D · Dinastía enlazada con su genealogía");
      click('#lineage [data-lt="close"]');
      ui.toggleFollow({ k: "a", id: piece.id });
      s.loseArtifact(piece, target, "saqueo");
      const alertId = s.historySource("loseArtifact", piece.id);
      ui.toasts(0);
      ok(doc.querySelector('#toasts [data-k="e"][data-id="' + alertId + '"]')?.textContent.includes("FAVORITO"), "E · Favorito y aviso real de pérdida");
      click("#btn-cronista");
      click('#cr-modal [data-t="anuario"]');
      s.reconcileCityOwners();
      s.recordMap(); s.recordPowers();
      measure("epochsMs", () => form('[data-book="compare"]', { first: 1, second: s.year }));
      ok(doc.querySelector("#cr-body [data-book]") && doc.querySelectorAll("#cr-body canvas").length === 2 &&
        doc.querySelector("#cr-body").textContent.includes("Año " + s.year), "F · Comparación con fechas de capturas reales");
      await screenshot("anuario");
      doc.querySelector(".observer-epochs").scrollIntoView({ block: "end" });
      await screenshot("comparacion");
      click('#cr-modal [data-t="x"]');
      measure("placeMs", () => ui.inspect({ k: "t", id: target.i }));
      ok(inspector.textContent.includes("HISTORIA DEL LUGAR") && inspector.textContent.includes("Asentamientos en la casilla"), "G · Casilla y asentamientos consultables");
      g.director.setMode("cinema");
      g.director.fly = { simulated: true };
      g.director.setMode("free");
      ok(g.director.fly === null && !g.director.on && g.speed === 0, "H · Control de cámara devuelto sin alterar la velocidad previa");
      ok(legacy.sim.historyQuery(legacy.sim.chron[0].id).entry == null &&
        O.search(legacy.sim, { k: "e", limit: 5 }).total > 0, "I · V1 consultable con causalidad previa desconocida");
      const beforeSave = w.performance.now();
      const preferred = await px.saveBlob(s, { observer: ui.observerPreferences() });
      observerTimings.saveMs = +(w.performance.now() - beforeSave).toFixed(2);
      const beforeLoad = w.performance.now();
      const restored = await px.loadBlob(preferred);
      observerTimings.loadMs = +(w.performance.now() - beforeLoad).toFixed(2);
      ui.attach(restored.sim, g.rend, restored.meta.observer);
      ok(ui.isFollowed({ k: "a", id: piece.id }) && restored.sim.historyEffects(lost).includes(found), "J · Guardado V2 conserva preferencias y enlaces causales");
      ui.attach(s, g.rend);
      s.year = year;
      ui.setTab("atlas"); click('#atlas-bar [data-cat="observer"]'); click('[data-ob="atlas-section"][data-value="stories"]');
      ok(doc.querySelector("#atlas-list [data-k=e]"), "Descubrimiento de historias reales sin conocer IDs");
      await screenshot("historias");
      const iframe = document.querySelector("iframe");
      iframe.style.width = "1024px";
      await screenshot("ancho-1024");
      iframe.style.width = "100%";
      const perfSamples = [];
      for (const size of ["pequeno", "mediano", "grande"]) {
        const t = w.performance.now();
        const sim = px.createSimulation("continente", 42, size);
        const generationMs = w.performance.now() - t;
        g.rend.attach(sim);
        const draw = w.performance.now(); g.rend.draw();
        const drawMs = w.performance.now() - draw;
        const indexStart = w.performance.now(); O.search(sim, { k: "f", q: "a" });
        const searchMs = w.performance.now() - indexStart;
        const frames = [];
        await new Promise(resolve => {
          let previous;
          const sample = now => {
            if (previous != null) frames.push(now - previous);
            previous = now;
            if (frames.length < 12) w.requestAnimationFrame(sample);
            else resolve();
          };
          w.requestAnimationFrame(sample);
        });
        const frameMs = frames.reduce((sum, ms) => sum + ms, 0) / frames.length;
        perfSamples.push({ size, width: sim.w.W, height: sim.w.H, generationMs, drawMs, searchMs,
          frameMs, fps: 1000 / frameMs, jsHeapBytes: w.performance.memory?.usedJSHeapSize });
      }
      observerTimings.worlds = perfSamples;
      g.rend.attach(s);
      ui.attach(s, g.rend);
      g.recovery = checkpoint;
    }
    if (px.NationalStrategy) {
      const before = g.sim, checkpoint = g.recovery, ui = g.ui;
      const strategic = px.createSimulation("continente", 42, "pequeno");
      g.sim = strategic;
      g.rend.attach(strategic);
      ui.attach(strategic, g.rend);
      strategic.setStrategyMode("active");
      strategic.year = 200;
      const [nation, rival] = strategic.factions;
      nation.neighbors = [rival.id]; nation.mil = 45; rival.mil = 220;
      nation.wars = 2;
      strategic.getRel(nation.id, rival.id).op = -76;
      strategic.strategyStep();
      const stateCardStart = w.performance.now();
      ui.inspect({ k: "f", id: nation.id });
      observerTimings.strategyStateCardMs = w.performance.now() - stateCardStart;
      const visible = inspector.querySelector('[data-k="n"]');
      ok(visible && inspector.textContent.includes("PROYECTOS NACIONALES"), "La ficha de Estado muestra el objetivo y la situación estratégica");
      if (${Boolean(screenshotPrefix)}) visible.closest("h4").scrollIntoView({ block: "center" });
      await screenshot("estrategia");
      const projectCardStart = w.performance.now();
      inspector.querySelector('[data-k="n"]').click();
      observerTimings.strategyProjectCardMs = w.performance.now() - projectCardStart;
      doc.querySelector('#tab-inspector [data-act="follow"]').click();
      ok(ui.cur.k === "n" && ui.isFollowed(ui.cur), "Un proyecto nacional abre su ficha y puede seguirse");
      const plan = strategic.strategyOf(nation.id).plans[0], relation = strategic.getRel(nation.id, rival.id);
      const trace = strategic.strategyAggression(nation, rival, relation, 0.1);
      const war = strategic.startWar([nation], [rival], "conquista", { observed: { p: trace.after, op: relation.op,
        truce: relation.truce, attack: nation.mil, defense: rival.mil, strategy: trace } });
      const event = strategic.historyWarCause(war);
      const decisionCardStart = w.performance.now();
      ui.inspect({ k: "e", id: event });
      observerTimings.strategyDecisionCardMs = w.performance.now() - decisionCardStart;
      const cause = inspector.querySelector('[data-k="n"]');
      ok(inspector.textContent.includes("DECISION ESTRATEGICA") && cause, "La crónica explica la decisión y enlaza el proyecto");
      if (${Boolean(screenshotPrefix)}) cause.scrollIntoView({ block: "center" });
      await screenshot("decision-estrategica");
      const loaded = await px.loadBlob(await px.saveBlob(strategic, { observer: ui.observerPreferences() }));
      ok(loaded.rulesVersion === 3 && loaded.sim.strategyOf(nation.id).plans[0].id === plan.id && loaded.meta.observer.favorites.some(x => x.startsWith("n:")),
        "V2 conserva proyectos de reglas 3 y sus favoritos");
      g.sim = before;
      g.rend.attach(before);
      ui.attach(before, g.rend);
      g.recovery = checkpoint;
    }
    if (px.Institutions) {
      const before = g.sim, checkpoint = g.recovery, ui = g.ui;
      const sim = px.createSimulation("continente", 42, "pequeno");
      sim.year = 220;
      sim.setInstitutionMode("active");
      g.sim = sim;
      g.rend.attach(sim);
      ui.attach(sim, g.rend);
      const [seat, branch] = sim.cities, state = sim.factions[seat.faction];
      sim.transferCity(branch, state, true);
      sim.reconcileCityOwners();
      state.era = 4; state.wars = 1; state.gold = 100; state.income = 12;
      const house = sim.foundTradeHouse(seat);
      house.wealth = 115;
      house.peak = Math.max(house.peak, house.wealth);
      house.branches.push(branch.id);
      sim.houseLend(house);
      const row = sim.institutionOf(house), ids = px.Observer.search(sim, { k: "z", q: house.name }).rows.map(item => item.id);
      ok(ids.includes(row.id), "El Atlas encuentra el nombre de la casa y conserva su identidad");
      ui.inspect({ k: "c", id: seat.id });
      inspector.querySelector('[data-k="z"]').click();
      doc.querySelector('#tab-inspector [data-act="follow"]').click();
      ok(ui.cur.k === "z" && ui.isFollowed(ui.cur) && inspector.textContent.includes("FINANZAS Y DIRECCION"), "La ficha institucional muestra finanzas y puede seguirse");
      inspector.querySelector('[data-institution-map]').click();
      ok(g.rend.institutionPresence?.id === row.id, "La ficha muestra la sede y sucursales en el mapa bajo demanda");
      inspector.scrollTop = 0;
      await screenshot("institucion-ficha");
      ok(row.events.length && sim.historyQuery(row.events[0]).entry.decision.institution.applied, "La decisión de crédito conserva evidencia causal");
      ui.inspect({ k: "e", id: row.events[0] });
      const institutionLink = inspector.querySelector('[data-k="z"]');
      ok(institutionLink, "La crónica enlaza la institución que decidió");
      await screenshot("institucion-cronica");
      const loaded = await px.loadBlob(await px.saveBlob(sim, { observer: ui.observerPreferences() }));
      ok(loaded.rulesVersion === 4 && loaded.sim.institutionOf(loaded.sim.houses2[0]).id === row.id && loaded.meta.observer.favorites.includes("z:" + row.id),
        "El guardado V2 conserva las referencias canónicas y los favoritos institucionales");
      g.sim = before;
      g.rend.attach(before);
      ui.attach(before, g.rend);
      g.recovery = checkpoint;
    }
    if (px.Environment) {
      const before = g.sim, checkpoint = g.recovery, beforeMode = g.rend.mode, ui = g.ui;
      const local = px.createSimulation("continente", 42, "pequeno");
      local.setEnvironmentMode("active");
      g.sim = local;
      g.rend.attach(local);
      ui.attach(local, g.rend);
      const city = local.cities[0], region = local.environmentAt(city.x, city.y);
      local.year = 220;
      region.fertility = 0.64; region.degradation = 0.36; region.water = 0.76; region.cover = 0.24;
      const oldRng = local.rng.s, oldSerial = local.nextEid;
      const results = px.Observer.search(local, { k: "v", q: local.environmentRef(region).n });
      ok(results.rows.some(row => row.id === region.id), "El Atlas encuentra las regiones ambientales");
      ui.inspect({ k: "c", id: city.id });
      inspector.querySelector('[data-k="v"]').click();
      ok(ui.cur.k === "v" && inspector.textContent.includes("CONDICIONES REGIONALES"), "La ficha urbana abre las condiciones de la región");
      doc.querySelector('[data-mode="env-water"]').click();
      const start = w.performance.now();
      g.rend.draw(local.year, start);
      observerTimings.environmentCanvasBuildMs = w.performance.now() - start;
      const cached = g.rend.environmentOverlay.canvas;
      const next = w.performance.now();
      g.rend.draw(local.year, next);
      observerTimings.environmentCanvasCachedMs = w.performance.now() - next;
      ok(g.rend.environmentOverlay.canvas === cached && doc.querySelector('#legend').textContent.includes("Disponibilidad de agua"), "La capa de agua reutiliza su Canvas y muestra su escala");
      ok(local.rng.s === oldRng && local.nextEid === oldSerial, "Mapa, Atlas y ficha ambiental conservan RNG y serial");
      inspector.scrollTop = 0;
      await screenshot("ambiente-agua");
      const loaded = await px.loadBlob(await px.saveBlob(local));
      ok(loaded.rulesVersion === 5 && loaded.sim.environmentAt(city.x, city.y).fertility === 0.64, "V2 conserva la región y sus reglas ambientales");
      g.sim = before;
      g.rend.attach(before);
      g.rend.mode = beforeMode;
      ui.attach(before, g.rend);
      g.recovery = checkpoint;
    }
    if (px.GreatWorks) {
      const before = g.sim, checkpoint = g.recovery, ui = g.ui;
      const sim = px.createSimulation("continente", 42, "pequeno");
      sim.year = 220;
      sim.initLand();
      sim.setEnvironmentMode("active");
      sim.setGreatWorksMode("active", ["irrigation"]);
      const city = sim.cities[0], state = sim.factions[city.faction], r = sim.environmentAt(city.x, city.y);
      city.level = 3; city.pop = 900; city.fields = [city.i, city.i + 1, city.i + sim.w.W];
      state.gold = 600; state.era = 3; state.invs = { riego: { y: 205 } };
      city.eco = { p: [600, 60, 42, 0, 0], n: [800, 15, 12, 0, 0], sat: [0.75, 1, 1, 1, 1] };
      const project = sim.greatWorksProposal("irrigation", city, state, { region: r.id, fields: 3, need: 0.2 });
      sim.greatWorksMarket(new w.Map([[state.id, [city]]]));
      g.sim = sim; g.rend.attach(sim); ui.attach(sim, g.rend);
      const begin = w.performance.now();
      ui.inspect({ k: "c", id: city.id });
      inspector.querySelector('[data-k="j"]').click();
      observerTimings.worksCardMs = w.performance.now() - begin;
      ok(ui.cur.k === "j" && inspector.textContent.includes("CONSTRUCCION Y SERVICIO"), "Una ciudad enlaza el progreso y las cuentas de su obra");
      doc.querySelector('#tab-inspector [data-act="follow"]').click();
      ok(ui.isFollowed(ui.cur) && px.Observer.lookup(sim, project.name).some(row => row.k === "j" && row.id === project.id), "Buscador y favoritos conservan la identidad de la obra");
      inspector.querySelector('[data-work-map]').click();
      const draw = w.performance.now();
      g.rend.draw(sim.year, draw);
      observerTimings.worksMapMs = w.performance.now() - draw;
      ok(g.rend.workPresence.id === project.id, "La ficha muestra la presencia de la obra bajo demanda");
      inspector.scrollTop = 0;
      await screenshot("obras-ficha");
      ui.inspect({ k: "e", id: project.events[0] });
      ok(inspector.querySelector('[data-k="j"]') && inspector.textContent.includes("INFRAESTRUCTURA"), "La crónica enlaza la decisión y la obra");
      await screenshot("obras-cronica");
      const loaded = await px.loadBlob(await px.saveBlob(sim, { observer: ui.observerPreferences() }));
      ok(loaded.rulesVersion === 6 && loaded.sim.greatWork(project.id).paid === project.paid && loaded.meta.observer.favorites.includes("j:" + project.id), "V2 conserva la obra en construcción y su favorito");
      g.sim = before; g.rend.attach(before); ui.attach(before, g.rend); g.recovery = checkpoint;
    }
    if (px.Mythology) {
      const before = g.sim, checkpoint = g.recovery, ui = g.ui;
      const sim = px.createSimulation("continente", 42, "pequeno");
      sim.year = 1700;
      const [city, other] = sim.cities;
      city.level = 3; city.pop = 2100; city.owners.push(other.faction); city.wonders.push({ n: "Monumento", y: 900 });
      sim.setMythologyMode("active");
      sim.mythReviewCity(city);
      const legend = sim.legendOf(0);
      g.sim = sim; g.rend.attach(sim); ui.attach(sim, g.rend);
      ui.inspect({ k: "c", id: city.id });
      inspector.querySelector('[data-k="b"]').click();
      ok(ui.cur.k === "b" && inspector.textContent.includes("EVIDENCIAS DEL MOTOR"), "Una ciudad enlaza su tradición y sus evidencias");
      inspector.querySelector('[data-act="follow"]').click();
      ok(ui.isFollowed(ui.cur) && px.Observer.lookup(sim, "Ciudad Eterna").some(row => row.k === "b" && row.id === legend.id), "El Observador busca y guarda la tradición por ID");
      await screenshot("mitologia-ficha");
      ui.inspect({ k: "e", id: legend.event });
      ok(inspector.querySelector('[data-k="b"]'), "El archivo causal enlaza la tradición reconocida");
      const loaded = await px.loadBlob(await px.saveBlob(sim, { observer: ui.observerPreferences() }));
      ok(loaded.rulesVersion === 7 && loaded.sim.legendOf(0).city === city.id && loaded.meta.observer.favorites.includes("b:0"), "La partida y las preferencias recuperan la misma leyenda");
      g.sim = before; g.rend.attach(before); ui.attach(before, g.rend); g.recovery = checkpoint;
    }
    if (px.emperorEligibleWorld) {
      const before = g.sim, checkpoint = g.recovery, detail = g.rend.detail;
      const local = px.createSimulation("continente", 42, "pequeno", { renaissance: true });
      local.year = 201;
      const city = local.cities[0], faction = local.factions[city.faction];
      city.level = 4; city.pop = 6500; city.walls = true; city.school = { n: "Academia", y: 200 };
      faction.era = 4; local.chars[faction.ruler].born = 165;
      local.rebuildFactions(); local.updateTerritory(); local.buildGrid();
      local.notePassage('refugee', local.cities[1], city, 150);
      local.notePassage('migration', local.cities[2], city, 40);
      g.sim = local; g.rend.attach(local); g.ui.attach(local, g.rend);
      g.ui.inspect({ k: "c", id: city.id });
      ok(inspector.textContent.includes("DESPLAZAMIENTOS OBSERVADOS") && inspector.textContent.includes("Refugiados de guerra"),
        "La ficha urbana enlaza origen y destino de los desplazamientos");
      const beforeDraw = [local.nextEid, local.rng.s, local.worldPop()].join("/");
      const samples = mode => {
        g.rend.detail = mode;
        const times = [];
        for (let i = 0; i < 12; i++) {
          const now = w.performance.now();
          g.rend.draw(local.year, now);
          times.push(w.performance.now() - now);
        }
        return times.sort((a, b) => a - b);
      };
      g.rend.cam.x = (city.x + 0.5) * px.T;
      g.rend.cam.y = (city.y + 0.5) * px.T;
      g.rend.cam.z = 4;
      observerTimings.renaissanceFullMs = samples("full");
      await screenshot("renaissance-ciudad-completa");
      observerTimings.renaissanceFastMs = samples("fast");
      await screenshot("renaissance-ciudad-rapida");
      g.rend.detail = "full";
      faction.era = 8;
      g.rend.draw(local.year, w.performance.now());
      await screenshot("renaissance-ciudad-moderna");
      ok(beforeDraw === [local.nextEid, local.rng.s, local.worldPop()].join("/"), "El detalle gráfico no modifica azar, serial ni población");
      const { rulesVersion } = await px.loadBlob(await px.saveBlob(local));
      ok(rulesVersion === 8 && local.passages.length === 2, "Las reglas Renaissance y los traslados observados se conservan");
      g.sim = before; g.rend.detail = detail; g.rend.attach(before); g.ui.attach(before, g.rend); g.recovery = checkpoint;
    }
    if (px.RenaissanceAtlas) {
      const before = g.sim, checkpoint = g.recovery, ui = g.ui;
      const sim = px.createSimulation("continente", 42, "pequeno", { partII: true });
      sim.year = 251;
      const center = sim.cities[0], state = sim.factions[center.faction], rival = sim.factions[sim.cities[1].faction];
      state.era = 3; state.tp = 0;
      center.level = 4; center.pop = 6500; center.walls = true;
      const points = [];
      for (let y = center.y - 10; y <= center.y + 10; y++) for (let x = center.x - 12; x <= center.x + 12; x++) {
        if (x < 0 || y < 0 || x >= sim.w.W || y >= sim.w.H || sim.w.biome[y*sim.w.W+x] <= px.B.SHALLOW) continue;
        if (Math.hypot(x - center.x, y - center.y) < 6 || points.some(([xx, yy]) => Math.hypot(xx - x, yy - y) < 7)) continue;
        points.push([x,y]);
      }
      for (const [i, [x,y]] of points.slice(0,4).entries()) {
        const faction = i % 2 ? rival : state;
        const c = sim.foundCity(x, y, faction, 850 + i * 3100, sim.cultures[faction.culture], sim.religions[faction.religion]);
        c.level = 2 + i; c.radius = 3 + i;
      }
      sim.rebuildFactions(); sim.updateTerritory(); sim.buildGrid();
      const landArmy = { id: 1, f: state.id, depart: 250, arrive: 252, str: 55, era: 3,
        track: sim.lineTrack(center.x - 5, center.y + 4, center.x + 7, center.y + 4), sea: false };
      sim.armies.push(landArmy);
      sim.notePassage("migration", sim.cities[1], center, 70);
      sim.notePassage("refugee", sim.cities[2], center, 110);
      g.sim = sim; g.rend.attach(sim); ui.attach(sim, g.rend);
      ui.inspect({ k: "f", id: state.id });
      ok(inspector.textContent.includes("Saber por debajo del umbral") && !inspector.textContent.includes("-117%"),
        "La ficha separa un déficit tecnológico del avance hacia la siguiente era");
      ok(inspector.scrollWidth <= inspector.clientWidth + 1, "La ficha visible no requiere desplazamiento horizontal");
      const frame = (zoom, mode, era) => {
        g.rend.cam.x = (center.x + 0.5) * px.T;
        g.rend.cam.y = (center.y + 0.5) * px.T;
        g.rend.cam.z = zoom; g.rend.detail = mode; state.era = era;
        landArmy.era = era; g.rend.draw(sim.year, w.performance.now());
      };
      const serial = sim.nextEid, rng = sim.rng.s;
      frame(3.5, "full", 1); await screenshot("part-ii-antigua-cercana");
      frame(2.3, "balanced", 3); await screenshot("part-ii-medieval-media");
      frame(3.5, "full", 7); await screenshot("part-ii-industrial-cercana");
      frame(0.75, "fast", 8); await screenshot("part-ii-moderna-lejana");
      const coastal = sim.cities.find(c => c.coastal && c.port >= 0);
      if (coastal) {
        const x = coastal.port % sim.w.W, y = (coastal.port / sim.w.W) | 0;
        sim.armies.push({ id: 2, f: coastal.faction, depart: 250, arrive: 252, str: 50, sea: true, era: 7,
          track: sim.lineTrack(x, y, x + 0.005, y) });
        g.rend.cam.x = (x + 0.5) * px.T; g.rend.cam.y = (y + 0.5) * px.T; g.rend.cam.z = 4;
        g.rend.detail = "full"; g.rend.draw(sim.year, w.performance.now());
        await screenshot("part-ii-flota-costera");
        sim.humanAge = true;
        const coastalState = sim.factions[coastal.faction], oldEra = coastalState.era;
        coastalState.era = 7;
        coastal.level = Math.max(3, coastal.level);
        const atlas = g.rend.drawCityDetails, seenPorts = new Set();
        g.rend.drawCityDetails = function (ctx, city, faction, scale) {
          if (city.port === coastal.port) seenPorts.add(city.id);
          return atlas.call(this, ctx, city, faction, scale);
        };
        g.rend.draw(sim.year, w.performance.now());
        ok(seenPorts.has(coastal.id), "La flota y su puerto se dibujan en la misma vista costera");
        ui.inspect({ k: "c", id: coastal.id });
        await screenshot("human-age-puerto");
        g.rend.drawCityDetails = atlas;
        coastalState.era = oldEra;
        delete sim.humanAge;
      }
      ok(sim.nextEid === serial && sim.rng.s === rng, "Los tres perfiles renderizan sin alterar serial ni azar");
      const nearby = sim.cities.at(-1), host = sim.factions[nearby.faction];
      nearby.religion = center.religion; host.gold = 250; state.gold = 500; state.era = 4;
      state.invs = { riego: { y: 200 } };
      sim.initLand();
      center.eco = { p: [100, 50, 30, 0, 0], n: [50, 5, 5, 0, 0], sat: [1, 1, 1, 1, 1], prosp: 0.75 };
      const road = { a: center.id, b: nearby.id, key: center.id * 100000 + nearby.id, since: 210, v: 9,
        track: sim.lineTrack(center.x, center.y, nearby.x, nearby.y) };
      sim.routes = [road]; sim.pilgrimJourney(sim.religions[center.religion], center, 40, [road]);
      sim.setGreatWorksMode("active", ["irrigation"]);
      const work = sim.greatWorksProposal("irrigation", center, state, { region: 0, fields: 3 });
      ok(work?.completed == null && work != null, "La muestra de obra usa un proyecto real en construcción");
      g.rend.workPresence = { world: sim, id: work.id };
      frame(4, "full", 4); g.rend.mode = "comercio"; g.rend.draw(sim.year + 0.4, w.performance.now());
      await screenshot("part-ii-obra-y-peregrinos");
      for (let i = 0; i < 3; i++) sim.setUse(center.i + 2 + i, px.USE.RUIN, -1);
      const figure = sim.spawnDemigod(center, "destino", "sabio");
      if (figure) figure.demigod.phase = "reina";
      sim.spawnEmperor(nearby, "destino", "errante");
      g.rend.mode = "politica"; g.rend.workPresence = null;
      frame(3.5, "full", 4); await screenshot("part-ii-ruinas-y-sobrenatural");

      g.sim = before; g.rend.detail = "balanced"; g.rend.attach(before); ui.attach(before, g.rend); g.recovery = checkpoint;
    }
    const originalDraw = g.rend.draw;
    g.rend.draw = function () { g.rend.draw = originalDraw; throw new Error("Prueba de render"); };
    await wait(() => g.errShown);
    ok(!g.sim.yearFailure, "Error de render no invalida la partida");
    const broken = g.sim;
    broken.stepPhases = () => [function testError() { throw new Error("Prueba de motor"); }];
    g.acc = 1.5;
    g.setSpeed("max");
    await wait(() => broken.yearFailure);
    ok(g.speed === 0 && broken.yearFailure.phase === "testError", "El error de motor detiene la fase");
    try { await px.saveBlob(broken); throw new Error("Guardado parcial aceptado"); }
    catch (e) { ok(/años completos/.test(e.message), "El error crítico bloquea .pxe"); }
    doc.querySelector("#statusbar button").click();
    await wait(() => g.sim !== broken);
    ok(g.sim.year === 1 && !g.sim.yearFailure, "La interfaz recupera el checkpoint válido");
  } catch (error) { failure = error.stack || String(error); }
  await fetch("/result/${token}", { method: "POST", body: JSON.stringify({ tests, failure, historyTimings, observerTimings }) });
}
</script>`;
}

async function run() {
  let complete;
  const result = new Promise(resolve => { complete = resolve; });
  let pageUrl;
  const server = http.createServer((req, res) => {
    const match = /^\/capture\/([a-z0-9-]+)$/.exec(req.url);
    if (match && screenshotPrefix) {
      captureScreen(pageUrl, screenshotPrefix + "-" + match[1] + ".png").then(() => res.end("ok"), error => {
        res.writeHead(500).end(error.message);
      });
      return;
    }
    if (req.method === "POST" && req.url === "/result/" + token) {
      let body = "";
      req.on("data", part => { body += part; if (body.length > 32768) req.destroy(); });
      req.on("end", () => { res.end("ok"); complete(JSON.parse(body)); });
      return;
    }
    if (req.url === "/") { res.setHeader("Content-Type", type[".html"]); res.end(page()); return; }
    const name = new URL(req.url, "http://127.0.0.1").pathname;
    if (!/^\/(?:index\.html|(?:js|css)\/[\w.-]+|test\/fixtures\/pixel-eras-v1\.pxe)$/.test(name)) { res.writeHead(404).end(); return; }
    const source = path.join(root, name);
    res.setHeader("Content-Type", type[path.extname(source)] || "application/octet-stream");
    if (useBaseline) {
      try {
        const data = execFileSync("git", ["show", "d94e345:" + name.slice(1)], { cwd: root });
        res.end(name === "/index.html" ? withoutFonts(data.toString("utf8")) : data);
      } catch { res.writeHead(404).end(); }
      return;
    }
    if (name === "/index.html") {
      res.end(withoutFonts(fs.readFileSync(source, "utf8")));
      return;
    }
    const stream = fs.createReadStream(source);
    stream.on("error", () => res.writeHead(404).end());
    stream.pipe(res);
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const url = `http://127.0.0.1:${server.address().port}/`;
  pageUrl = url;
  const captureFlags = screenshotPrefix ? ["--remote-debugging-port=0", "--window-size=1440,900"] : [];
  const child = spawn(binary, ["--headless=new", "--disable-gpu", "--disable-background-networking", "--no-first-run",
    "--disable-default-apps", "--disable-extensions", ...captureFlags, "--user-data-dir=" + profile, url], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", text => { stderr = (stderr + text).slice(-4000); });
  child.once("error", error => complete({ failure: error.message }));
  child.once("exit", code => complete({ failure: "El navegador cerró antes de informar, código " + code, stderr }));
  const alarm = setTimeout(() => complete({ failure: "El navegador no informó a tiempo", stderr }), 30000);
  try {
    const report = await result;
    const output = JSON.stringify(report, null, 2) + "\n";
    const destination = process.argv[2];
    if (destination) {
      if (path.extname(destination).toLowerCase() !== ".json") throw new Error("El informe requiere una ruta .json nueva");
      fs.writeFileSync(destination, output, { flag: "wx" });
    }
    process.stdout.write(output);
    if (report.failure) process.exitCode = 1;
  } finally {
    clearTimeout(alarm);
    child.kill();
    server.close();
  }
}
const withoutFonts = text => text.replace(/^.*fonts\.googleapis\.com.*$\r?\n?/gm, "").replace(/^.*fonts\.gstatic\.com.*$\r?\n?/gm, "");
async function captureScreen(url, destination) {
  const port = fs.readFileSync(path.join(profile, "DevToolsActivePort"), "utf8").split(/\r?\n/)[0];
  const tabs = await (await fetch("http://127.0.0.1:" + port + "/json/list")).json();
  const target = tabs.find(tab => tab.url === url);
  if (!target) throw new Error("No se encontró la pestaña aislada");
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  const narrow = destination.endsWith("-ancho-1024.png");
  const result = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => { socket.close(); reject(new Error("Edge no devolvió la captura")); }, 5000);
    const settle = (fn, value) => { clearTimeout(timer); socket.close(); fn(value); };
    const screenshot = clip => socket.send(JSON.stringify({ id: 1, method: "Page.captureScreenshot", params: { format: "png", clip } }));
    socket.addEventListener("open", () => narrow ? socket.send(JSON.stringify({ id: 2, method: "Page.getLayoutMetrics" })) : screenshot());
    socket.addEventListener("error", () => settle(reject, new Error("Falló la conexión de captura")));
    socket.addEventListener("message", e => {
      const response = JSON.parse(e.data);
      if (response.id === 2) {
        if (response.error) return settle(reject, new Error(response.error.message));
        screenshot({ x: 0, y: 0, width: 1024, height: response.result.cssVisualViewport.clientHeight, scale: 1 });
      }
      if (response.id === 1) response.error ? settle(reject, new Error(response.error.message)) : settle(resolve, response.result.data);
    });
  });
  fs.writeFileSync(destination, Buffer.from(result, "base64"), { flag: "wx" });
}
run().catch(error => { console.error(error.stack); process.exitCode = 1; });
