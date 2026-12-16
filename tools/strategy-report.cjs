"use strict";

function evidence(sim, strategic) {
  if (strategic.mode === "off") return undefined;
  const highlights = Object.values(strategic.highlights || {}).flat();
  const rows = highlights.concat(highlights.flatMap(item => item.operations || []));
  const ids = new Set(rows.map(item => item.event).filter(Number.isInteger));
  const events = {};
  const eventText = event => event.parts.map(p => typeof p === "string" ? p : p.n || "").join("");
  for (const id of ids) {
    const { event, entry, status, effects } = sim.historyQuery(id, 3);
    if (!event || event.retracted) { events[id] = { status }; continue; }
    events[id] = { status, year: event.y, text: eventText(event), rule: entry?.rule, war: entry?.war,
      causes: entry?.causes || [], effects, decision: entry?.decision, conditions: entry?.conditions, factors: entry?.factors };
    for (const cause of entry?.causes || []) if (!events[cause]) {
      const previous = sim.getEvent(cause);
      events[cause] = previous && !previous.retracted ? { year: previous.y, status: "registrado", text: eventText(previous) }
        : { status: previous ? "retirado" : "ausente" };
    }
  }
  const states = Object.fromEntries([...new Set(rows.flatMap(row => [row.state, row.target]).filter(Number.isInteger))]
    .filter(id => sim.factions[id]).map(id => [id, sim.factions[id].name]));
  return { states, events };
}

function stories(reports) {
  const lines = ["# Historias estratégicas de Pixel Eras", "", "Episodios naturales con estrategia activa. Cada ID pertenece a su semilla y escenario. Los nombres de Estado son los conservados al final de la corrida.", ""];
  const selectors = [
    ["Proyecto conservado tras una sucesión", "survival/continued", row => row.year - row.start >= 5],
    ["Menos concentración comercial con el flujo preservado", "trade/completed", row => row.observed?.share != null],
    ["Una reclamación se abandonó", "recovery/abandoned", () => true],
    ["La defensa cambió el resultado de una tirada de paz", "operation/peace/executed", row => !!row.changed && !!row.event],
    ["La consolidación redujo la agresión en una oportunidad", "operation/aggression/prevented", row => !!row.changed],
    ["Cooperación frente a una amenaza vecina", "operation/alliance/executed", row => !!row.changed && !!row.event],
    ["Se agotó el horizonte del proyecto", "trade/failed", () => true],
  ];
  const used = new Set();
  for (const [title, key, accepts] of selectors) {
    const run = reports.find(candidate => candidate.strategy.highlights?.[key]?.some(accepts));
    const row = run?.strategy.highlights?.[key]?.find(accepts);
    if (!row) continue;
    const config = run.configuration, id = config.seed + "/" + config.scenario + "/" + row.state + "/" + (row.goal ?? row.id);
    if (used.has(id)) continue;
    used.add(id);
    const ev = run.strategy.evidence?.events || {}, states = run.strategy.evidence?.states || {};
    lines.push("## " + title, "",
      "Semilla " + config.seed + " · " + config.scenario + " · " + config.size + " · Estado f/" + row.state +
      (states[row.state] ? " " + states[row.state] : "") + " · gobernante p/" + row.ruler + ".",
      "Proyecto #" + (row.goal ?? row.id) + " · " + row.family + " · " +
      (row.start != null ? "adoptado en " + row.start + ", " : row.reviewed != null ? "revisado en " + row.reviewed + ", " : "") + "registro del año " + row.year + ".");
    if (row.target != null) lines.push("Interlocutor o rival f/" + row.target + (states[row.target] ? " " + states[row.target] : "") + ".");
    if (row.city != null) lines.push("Ciudad objetivo c/" + row.city + ".");
    lines.push("", (row.result || row.reason) + ".", "");
    if (row.baseline) lines.push("Situación inicial `" + JSON.stringify(row.baseline) + "`.", "");
    if (row.observed) lines.push("Medición del desenlace `" + JSON.stringify(row.observed) + "`.", "");
    const links = [row, ...(row.operations || [])];
    for (const operation of links) {
      if (operation.operation) lines.push("- Año " + operation.year + " · " + operation.operation + " · " + operation.status +
        " · valor base " + operation.before + " · valor aplicado " + operation.after +
        (operation.draw != null ? " · tirada " + operation.draw : "") + ". " + (operation.result || operation.reason) + ".");
      const e = ev[operation.event];
      if (!e || e.status !== "registrado") continue;
      lines.push("- #" + operation.event + " · año " + e.year + " · " + e.text);
      for (const from of e.causes || []) lines.push("  - #" + from + " → #" + operation.event + " · " + (ev[from]?.text || ev[from]?.status || "origen desconocido"));
      if (e.conditions?.length || e.factors?.length) lines.push("  - Condiciones y factores `" + JSON.stringify([...(e.conditions || []), ...(e.factors || [])]) + "`.");
    }
    if (!links.some(op => op.event != null && ev[op.event]?.status === "registrado")) lines.push("Laguna. Se conserva la revisión estratégica; el desenlace carece de un acontecimiento consultable.");
    lines.push("");
  }
  lines.push("## Cobertura", "", "Una oportunidad descartada solo describe esa tirada. Los cambios de rango de rutas se verifican en la selección; el trazado de una alternativa aún no intentada permanece desconocido.", "");
  return lines.join("\n");
}

module.exports = { evidence, stories };
