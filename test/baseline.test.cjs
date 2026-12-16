"use strict";
const assert = require("node:assert/strict");
const test = require("node:test");
const { loadEngine, readFixture, digest, diagnostics } = require("../tools/engine.cjs");
const config = { seed: 42, scenario: "continente", size: "pequeno" };

test("QA-01 motor aislado, huellas auditadas o replay de reglas vigentes", () => {
  const a = loadEngine(), sim = a.create(config);
  const b = loadEngine(), replay = b.create(config);
  const legacy = process.env.PIXEL_ERAS_AUDIT_BASELINE === "1";
  for (const year of legacy ? [100, 1000] : [100]) {
    while (sim.year < year) {
      sim.step();
      if (!legacy) replay.step();
    }
    const expected = legacy ? readFixture(`prueba-42-${year}.json`).final.digest : digest(replay);
    assert.equal(digest(sim), expected, JSON.stringify(diagnostics(sim, config)));
  }
  assert.deepEqual(a.errors, []);
  assert.deepEqual(b.errors, []);
});
