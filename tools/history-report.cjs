"use strict";

function inspect(sim) {
  const archive = sim.historyArchive;
  if (!archive) return { enabled: !sim.historyDisabled, records: 0, edges: 0, anchors: sim.eventAnchors?.size || 0 };
  const coverage = {};
  const stats = { enabled: true, since: archive.since, records: archive.records.size, anchors: sim.eventAnchors?.size || 0,
    edges: 0, valid: 0, absent: 0, retracted: 0, orderErrors: 0, maximumDepth: 0, withEffects: 0,
    entities: 0, legacies: 0, metadataBytes: 0, summaries: archive.summaries.size, summarizedEvents: 0, coverage };
  const entities = new Set(), depths = new Map(), sources = new Set();
  const ordered = [...archive.records.values()].sort((a, b) => a.id - b.id);
  for (const event of sim.chron) (coverage[event.type] ||= { active: 0, structured: 0, summarized: 0 }).active++;
  for (const summary of archive.summaries.values()) {
    stats.summarizedEvents += summary.count;
    (coverage[summary.type] ||= { active: 0, structured: 0, summarized: 0 }).summarized += summary.count;
    stats.metadataBytes += Buffer.byteLength(JSON.stringify(summary));
  }
  for (const record of ordered) {
    (coverage[record.type] ||= { active: 0, structured: 0, summarized: 0 }).structured++;
    stats.metadataBytes += Buffer.byteLength(JSON.stringify(record));
    if (record.legacy) stats.legacies++;
    for (const ref of [...record.primary, ...record.secondary, ...record.affected]) entities.add(ref.k + '/' + ref.id);
    let depth = 0;
    for (const id of record.causes) {
      const event = sim.getEvent(id);
      stats.edges++;
      if (!event) stats.absent++;
      else if (event.retracted) stats.retracted++;
      else if (id >= record.id || event.y > record.year) stats.orderErrors++;
      else {
        stats.valid++;
        sources.add(id);
        depth = Math.max(depth, 1 + (depths.get(id) || 0));
      }
    }
    depths.set(record.id, depth);
    stats.maximumDepth = Math.max(stats.maximumDepth, depth);
  }
  stats.pathLengths = {};
  for (const n of depths.values()) stats.pathLengths[n] = (stats.pathLengths[n] || 0) + 1;
  stats.withEffects = sources.size;
  stats.entities = entities.size;
  const sample = ordered.slice(-400);
  const time = fn => {
    const start = performance.now();
    for (const { id } of sample) fn(id);
    return +(performance.now() - start).toFixed(3);
  };
  stats.query = { count: sample.length, lookupMs: time(id => sim.getEvent(id)), expandColdMs: time(id => sim.historyQuery(id)),
    expandWarmMs: time(id => sim.historyQuery(id)) };
  return stats;
}

function episode(sim, id) {
  const ids = new Set([id]), links = [], nodes = [], gaps = [];
  for (const node of ids) {
    const { event, entry, status, effects } = sim.historyQuery(node, 4);
    if (!event || status !== "registrado") { gaps.push({ id: node, reason: status }); continue; }
    const text = event.parts.map(part => typeof part === "string" ? part : part.n || "").join("");
    nodes.push({ id: node, year: event.y, text, rule: entry?.rule ?? null,
      actors: entry?.primary ?? [], secondary: entry?.secondary ?? [], affected: entry?.affected ?? [],
      conditions: entry?.conditions ?? [], factors: entry?.factors ?? [], effects: entry?.effects ?? [],
      legacy: entry?.legacy ?? null,
      versions: (sim.myths || []).filter(m => m.ev === node).map(m => ({
        id: m.id, type: m.k, public: m.versions, revealed: m.revealed, internalAccount: m.real,
      })),
    });
    if (!entry || !entry.causes.length) gaps.push({ id: node, reason: "Sin antecedente directo confirmado" });
    for (const cause of entry?.causes || []) {
      if (!ids.has(cause) && ids.size < 12) ids.add(cause);
      if (ids.has(cause)) links.push({ from: cause, to: node, status: sim.historyQuery(cause, 0).status });
    }
    for (const next of effects) if (ids.size < 12) ids.add(next);
  }
  return { initial: id, chronology: nodes.sort((a, b) => a.id - b.id), links, gaps };
}

function select(sim, count) {
  const records = [...(sim.historyArchive?.records.values() || [])], taken = new Set(), result = [];
  const collectors = [
    record => record.rule === "succession.hijoDeCoronas" && record.causes.length,
    record => record.rule === "uniteCrowns" && record.causes.length,
    record => record.rule === "refugeeStep" && record.causes.length,
    record => record.rule === "artifactStep.hallazgo" && record.legacy,
    record => record.rule === "conurbStep" && record.effects.length > 1,
    record => record.rule === "endWar" && record.effects.some(x => x.name === "soberanía"),
    record => !!record.legacy,
    record => record.rule.startsWith("revolutionStep"),
    record => (sim.myths || []).some(m => m.ev === record.id),
    record => record.rule === "endWar" && sim.wars[record.war]?.end - sim.wars[record.war]?.start >= 20,
  ];
  for (const match of collectors.concat(Array(count).fill(record => record.causes.length))) {
    if (result.length === count) break;
    const pick = records.find(record => !taken.has(record.id) && match(record));
    if (!pick) continue;
    const item = episode(sim, pick.id);
    if (item.chronology.length === 0) continue;
    for (const event of item.chronology) taken.add(event.id);
    result.push(item);
  }
  return result;
}

function markdown(runs) {
  const lines = ["# Historias emergentes de Pixel Eras", "", "Selección de corridas del laboratorio. Cada ID pertenece a su semilla y escenario.", ""];
  for (const run of runs) {
    if (!run.episodes?.length) continue;
    const c = run.configuration;
    lines.push("## Semilla " + c.seed + " · " + c.scenario + " · año " + run.final.year, "");
    for (const item of run.episodes) {
      lines.push("### Acontecimiento #" + item.initial, "");
      for (const node of item.chronology) {
        const refs = [...node.actors, ...node.secondary, ...node.affected];
        const actors = [...new Set(refs.map(r => r.k + "/" + r.id))].join(", ");
        lines.push("- Año " + node.year + " · #" + node.id + " · " + node.text + " Regla `" + (node.rule || "sin registrar") + "`." + (actors ? " Entidades " + actors + "." : ""));
        if (node.effects.length) lines.push("  - Consecuencias observadas " + node.effects.map(e => "`" + JSON.stringify(e) + "`").join(", ") + ".");
        if (node.conditions.length) lines.push("  - Condiciones " + node.conditions.map(x => x.name + " (" + x.value + ")").join(", ") + ".");
        if (node.factors.length) lines.push("  - Factores " + node.factors.map(x => x.name + " (" + x.value + ")").join(", ") + ".");
        if (node.legacy) lines.push("  - Legado " + node.legacy.kind + " de p/" + node.legacy.id + " por el hallazgo de a/" + node.legacy.artifact + ".");
        if (node.versions.length) lines.push("  - Versiones registradas " + node.versions.map(v => "`" + JSON.stringify(v) + "`").join(", ") + ".");
      }
      lines.push("", "Relaciones directas " + (item.links.map(link => "#" + link.from + " → #" + link.to + " (" + link.status + ")").join(", ") || "sin registro") + ".", "");
      for (const gap of item.gaps) lines.push("- Laguna #" + gap.id + " · " + gap.reason + ".");
      lines.push("");
    }
  }
  return lines.join("\n");
}

function dossierMarkdown(runs) {
  const lines = ["# Dossier de mundo · Pixel Eras", "", "Resultados de una simulación. Las recomendaciones usan una heurística de selección. Los récords tienen la cobertura de su fuente.", ""];
  for (const { dossier: d } of runs) {
    lines.push("## " + d.world.scenario + " · semilla " + d.world.seed + " · año " + d.world.year, "",
      "El índice recupera " + d.coverage.retained + " acontecimientos y " + d.coverage.summaries + " grupos de poda.", "", "### Estados y personajes", "");
    for (const f of d.states) lines.push("- Estado f/" + f.id + " · " + f.name + " · " + f.peakCities + " ciudades en su pico.");
    for (const [kind, rows] of Object.entries(d.people)) if (rows.length) lines.push("- " + kind + " · " + rows.map(p => p.name + " (p/" + p.id + ", " + p.value + ")").join(", ") + ".");
    lines.push("", "### Récords observados", "");
    for (const r of d.records) lines.push("- " + r.name + " · " + r.value + " " + r.unit + " · " + r.ref.k + "/" + r.ref.id + " · " + (r.from ?? "año desconocido") + "–" + (r.to ?? "año desconocido") + ". " + r.source + ".");
    lines.push("", "### Guerras por duración registrada", "");
    for (const war of d.wars) lines.push("- w/" + war.id + " · " + war.name + " · " + war.from + "–" + war.to + " · " + war.duration + " años." +
      (war.treaty ? " Acuerdo " + war.treaty + "." : "") + (war.opening ? " Declaración #" + war.opening + "." : ""));
    lines.push("", "### Continuidad patrimonial documentada", "", "Intervalo entre creación y última anotación disponible.", "");
    for (const artifact of d.artifacts) lines.push("- a/" + artifact.id + " · " + artifact.name + " · " + artifact.created + "–" + artifact.lastMention + "." +
      (artifact.records.length ? " Acontecimientos " + artifact.records.map(id => "#" + id).join(", ") + "." : " Sin acontecimiento consultable."));
    lines.push("", "### Historias recomendadas", "");
    for (const story of d.stories) {
      lines.push("#### " + story.category + " · #" + story.episode.initial, "");
      for (const node of story.episode.nodes) lines.push("- Año " + node.year + " · #" + node.id + " · " + node.text + (node.rule ? " Regla `" + node.rule + "`." : ""));
      const links = story.episode.links.map(link => "#" + link.from + " → #" + link.to + " (" + link.status + ")");
      lines.push("", links.length ? "Relaciones documentadas " + links.join(", ") + "." : "Sin aristas directas en este episodio.", "");
      if (story.episode.gaps.length) lines.push("Lagunas " + story.episode.gaps.map(row => "#" + row.id + " " + row.status).join(", ") + ".", "");
    }
    lines.push("### Profundidad causal observada", "");
    for (const item of d.deepEpisodes) lines.push("- #" + item.episode.initial + " · " + item.depth + " aristas en la cadena ascendente más larga observada. " +
      item.episode.links.map(link => "#" + link.from + " → #" + link.to).join(", ") + ".");
    lines.push("");
    lines.push("### Cobertura por siglo", "", "| Años | Hechos conservados | Salidas agregadas | Grupos parciales |", "| --- | ---: | ---: | ---: |");
    for (const p of d.periods) lines.push("| " + p.from + "–" + p.to + " | " + p.retained + " | " + p.pruned + " | " + p.partialBuckets + " |");
    lines.push("");
  }
  return lines.join("\n");
}

module.exports = { inspect, select, markdown, dossierMarkdown };
