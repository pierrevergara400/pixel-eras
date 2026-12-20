"use strict";
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");
const crypto = require("node:crypto");
const root = path.join(__dirname, "..");
const omit = new Set(["js/main.js", "js/director.js", "js/ux.js"]);
const noop = () => {};
function element() {
  return { appendChild: noop, insertBefore: noop, after: noop, before: noop, addEventListener: noop,
    classList: { add: noop, remove: noop, toggle: noop, contains: () => true },
    querySelector: () => null, querySelectorAll: () => [] };
}

function loadEngine({ read = file => fs.readFileSync(path.join(root, file), "utf8") } = {}) {
  const errors = [];
  let current;
  const sandbox = vm.createContext({
    console: { ...console, error: (...args) => errors.push({
      year: current?.year, phase: current?.phaseStatus?.phase, rng: current?.rng.s,
      message: args.map(item => item?.stack || String(item)).join(" "),
    }) },
    performance, CompressionStream, DecompressionStream, Blob, Response, btoa, atob,
    document: { head: element(), body: element(), createElement: element,
      querySelector: selector => selector === "#btn-saves" ? element() : null,
      querySelectorAll: () => [], getElementById: id => id === "btn-saves" ? element() : null, addEventListener: noop },
    localStorage: { getItem: () => null, setItem: noop }, addEventListener: noop,
    setInterval: noop, setTimeout: noop, requestAnimationFrame: noop, GAME: { speed: 0 },
  });
  sandbox.window = sandbox;
  const html = read("index.html");
  const scripts = [...html.matchAll(/<script src="([^"]+)"/g)].map(match => match[1]);
  for (const script of scripts.filter(script => !omit.has(script))) {
    vm.runInContext(read(script), sandbox, { filename: script });
  }
  const { PX } = sandbox;
  return { PX, errors, omittedScripts: [...omit],
    track(sim) { current = sim; },
    create({ seed = 42, scenario = "continente", size = "pequeno", noResources = false, renaissance = false, partII = false, humanAge = false, finalFoundations = false, agePower = false } = {}) {
      if (!noResources && PX.createSimulation) {
        current = PX.createSimulation(scenario, seed, size, { renaissance, partII, humanAge, finalFoundations, agePower });
        return current;
      }
      const world = PX.generateWorld(scenario, seed, size);
      if (noResources) world.res.fill(-1);
      current = new PX.Sim(world, scenario, seed, { renaissance, partII, humanAge, finalFoundations, agePower });
      return current;
    },
  };
}

function digest(sim) {
  const projection = [sim.year, sim.rng.s, sim.nextEid, sim.cities, sim.factions, sim.chars, sim.wars, sim.religions, sim.cultures, sim.chron];
  return crypto.createHash("sha256").update(JSON.stringify(projection)).digest("hex");
}

function readFixture(name) {
  return JSON.parse(fs.readFileSync(path.join(root, "SIMSIM_AUDIT", name), "utf8").replace(/^\uFEFF/, ""));
}

function diagnostics(sim, configuration, failure) {
  return { ...configuration, year: sim.year, phase: sim.phaseStatus?.phase ?? null,
    rulesVersion: sim.rulesVersion ?? (sim.minParentAge == null ? 1 : 2), iteration: sim.version, rng: sim.rng.s,
    ...(failure ? { failure: failure.stack || String(failure) } : {}) };
}

module.exports = { loadEngine, digest, readFixture, diagnostics };
