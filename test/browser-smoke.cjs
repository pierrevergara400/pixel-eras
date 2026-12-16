"use strict";
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { randomUUID } = require("node:crypto");
const root = path.join(__dirname, "..");
const binary = process.env.PIXEL_ERAS_BROWSER || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";
const type = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8" };
const token = randomUUID();
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "pixel-eras-browser-"));

function page() {
  return `<!doctype html><meta charset="utf-8"><iframe src="/index.html" onload="check(this.contentWindow)"></iframe>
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
  try {
    const g = w.GAME, px = w.PX, doc = w.document;
    ok(g.sim.year === 1 && g.speed === 0, "El mundo de fondo arranca pausado");
    const seed = Number(doc.querySelector("#opt-seed").value);
    const reference = px.createSimulation("isla", seed, "mediano");
    const projection = world => JSON.stringify([world.rng.s,world.cities,world.factions,world.chars,world.chron]);
    ok(projection(g.sim) === projection(reference), "El fondo usa las extensiones completas");
    doc.querySelector("#opt-start").click();
    g.setSpeed(0);
    ok(projection(g.sim) === projection(reference), "El modal funda el mismo mundo con la misma semilla");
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
    const begin = w.performance.now();
    cause.click();
    historyTimings.navigateMs = w.performance.now() - begin;
    ok(g.ui.cur.id === start && inspector.textContent.includes("Consecuencias posteriores verificadas"), "El enlace navega al acontecimiento y muestra el vínculo inverso");
    g.ui.inspect({ k: "e", id: 999999999 });
    ok(inspector.textContent.includes("no se conserva"), "La ficha expresa la ausencia");
    g.ui.setTab("atlas");
    ok(g.ui.tab === "atlas" && doc.querySelector("#atlas-bar").children.length > 0, "Atlas abre con sus categorías");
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
  await fetch("/result/${token}", { method: "POST", body: JSON.stringify({ tests, failure, historyTimings }) });
}
</script>`;
}

async function run() {
  let complete;
  const result = new Promise(resolve => { complete = resolve; });
  const server = http.createServer((req, res) => {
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
    if (name === "/index.html") {
      res.end(fs.readFileSync(source, "utf8").replace(/^.*fonts\.googleapis\.com.*$\r?\n?/gm, "").replace(/^.*fonts\.gstatic\.com.*$\r?\n?/gm, ""));
      return;
    }
    const stream = fs.createReadStream(source);
    stream.on("error", () => res.writeHead(404).end());
    stream.pipe(res);
  });
  await new Promise((resolve, reject) => { server.once("error", reject); server.listen(0, "127.0.0.1", resolve); });
  const url = `http://127.0.0.1:${server.address().port}/`;
  const child = spawn(binary, ["--headless=new", "--disable-gpu", "--disable-background-networking", "--no-first-run",
    "--disable-default-apps", "--disable-extensions", "--user-data-dir=" + profile, url], { windowsHide: true, stdio: ["ignore", "ignore", "pipe"] });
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
run().catch(error => { console.error(error.stack); process.exitCode = 1; });
