(() => {
  'use strict';
  const O = PX.Observer;
  const summaries = new WeakMap();
  const ref = (k, id) => ({ k, id });
  const observed = (name, value, unit, k, id, from, to, source) => ({ name, value, unit, ref: ref(k, id), from, to, source });
  const categories = { fame: 'Fama registrada', cultural: 'Legado cultural', scientific: 'Legado científico', political: 'Reinados registrados',
    dynasty: 'Prestigio de la casa', mythical: 'Trayectorias míticas', military: 'Conquistas registradas', foundation: 'Fundadores documentados',
    heritage: 'Artefactos asociados' };
  function pantheon(s, category, start = -Infinity, end = Infinity) {
    const index = O.indexed(s);
    const params = [category, start, end].join('/');
    const cached = summaries.get(index);
    if (cached?.has(params)) return cached.get(params);
    const data = new Map();
    if (!cached) summaries.set(index, new Map());
    const add = (id, value, year, source) => {
      if (!Number.isFinite(value) || value <= 0 || !s.chars[id]) return;
      const item = data.get(id) || { id, value: 0, year, sources: [] };
      item.value += value;
      if (source && item.sources.length < 12) item.sources.push(source);
      data.set(id, item);
    };
    if (category === 'cultural' || category === 'scientific') {
      const kind = category === 'cultural' ? 'cultural' : 'científico';
      for (const record of s.historyArchive?.records.values() || []) if (record.legacy?.kind === kind && record.year >= start && record.year <= end) {
        add(record.legacy.id, 1, record.year, ref('e', record.id));
      }
    } else if (category === 'heritage') {
      for (const a of s.artifacts || []) if (a.y >= start && a.y <= end) add(a.maker, 1, a.y, ref('a', a.id));
    } else if (category === 'foundation') {
      for (const house of s.houses) {
        const ch = s.chars[house.founder];
        if (ch && (ch.born <= end && (ch.died ?? s.year) >= start)) add(ch.id, 1, null, ref('h', house.id));
      }
      for (const site of s.sites || []) if (site.y0 >= start && site.y0 <= end) add(site.by, 1, site.y0, ref('m', site.id));
    } else {
      for (const ch of s.chars) {
        const from = category === 'political' ? ch.reignStart : ch.born;
        const to = category === 'political' ? ch.reignEnd : ch.died;
        if (from == null || from > end || (to ?? s.year) < start) continue;
        if (category === 'fame') add(ch.id, ch.fame, null);
        if (category === 'political' && ch.rulerOf >= 0) add(ch.id, 1, from, ref('f', ch.rulerOf));
        if (category === 'dynasty' && s.houses[ch.house]?.founder === ch.id) add(ch.id, s.houses[ch.house].prestige, null, ref('h', ch.house));
        if (category === 'mythical' && (ch.demigod || ch.emperor)) add(ch.id, 1, ch.demigod?.y ?? ch.emperor?.y);
        if (category === 'military') add(ch.id, ch.conq, null);
      }
    }
    const rows = [...data.values()].sort((a, b) => b.value - a.value || a.id - b.id);
    const memo = summaries.get(index);
    if (memo.size >= 16) memo.delete(memo.keys().next().value);
    memo.set(params, rows);
    return rows;
  }
  const recordCache = new WeakMap();
  function records(s) {
    const index = O.indexed(s);
    if (recordCache.has(index)) return recordCache.get(index);
    const best = new Map();
    const consider = row => {
      if (Number.isFinite(row.value) && row.value >= 0 && (!best.has(row.name) || best.get(row.name).value < row.value)) best.set(row.name, row);
    };
    for (const f of s.factions) {
      consider(observed('Población máxima registrada', f.peakPop, 'habitantes', 'f', f.id, f.founded, f.died, 'Máximo acumulado del Estado; año exacto desconocido'));
      consider(observed('Mayor número de ciudades', f.peakCities, 'ciudades', 'f', f.id, f.peakY, f.peakY, 'Pico de ciudades del Estado'));
      if (f.died != null) consider(observed('Estado desaparecido más longevo', f.died - f.founded, 'años', 'f', f.id, f.founded, f.died, 'Fundación y desaparición registradas'));
    }
    for (const city of s.cities) {
      const end = city.destroyed ?? s.year;
      consider(observed('Mayor continuidad urbana observada', end - city.founded, 'años', 'c', city.id, city.founded, end, 'Identidad del mismo asentamiento hasta su desaparición o el presente.'));
      consider(observed('Ciudad con más soberanías registradas', new Set(city.owners).size, 'Estados', 'c', city.id, city.founded, end, 'Administraciones distintas del mismo identificador urbano.'));
    }
    for (const ch of s.chars) {
      if (ch.reignEnd != null && ch.reignStart != null) consider(observed('Reinado concluido más largo', ch.reignEnd - ch.reignStart, 'años', 'p', ch.id, ch.reignStart, ch.reignEnd, 'Último reinado conservado por personaje'));
      const children = (ch.children || []).filter(id => s.chars[id]?.father === ch.id || s.chars[id]?.mother === ch.id);
      consider(observed('Mayor descendencia directa registrada', new Set(children).size, 'hijos', 'p', ch.id, ch.born, ch.died, 'Filiación registrada en ambas direcciones'));
    }
    for (const w of s.wars) {
      if (w.end != null) consider(observed('Guerra concluida más larga', w.end - w.start, 'años', 'w', w.id, w.start, w.end, 'Inicio y fin registrados'));
      consider(observed('Mayor número de participantes conservados', new Set([...w.att, ...w.def, ...w.joined.map(j => j.f)]).size, 'Estados', 'w', w.id, w.start, w.end, 'Bandos conservados y adhesiones registradas'));
      consider(observed('Mayor número de tomas de ciudades', w.captured, 'tomas', 'w', w.id, w.start, w.end, 'Contador del motor; puede incluir reconquistas'));
    }
    for (const a of s.artifacts || []) {
      consider(observed('Artefacto más antiguo conservado en el registro', s.year - a.y, 'años desde creación', 'a', a.id, a.y, s.year, 'Fecha de creación'));
      if (a.lost) consider(observed('Mayor desaparición aún abierta', s.year - a.lostY, 'años', 'a', a.id, a.lostY, s.year, 'Última pérdida registrada'));
    }
    const custody = new Map();
    for (const a of s.artifacts || []) if (!a.lost) custody.set(a.city, (custody.get(a.city) || 0) + 1);
    for (const row of s.institutions?.rows || []) {
      const o = row.source, start = o.y ?? o.y0, last = row.end ?? s.year;
      if (start != null) {
        consider(observed('Institución registrada más antigua', s.year - start, 'años desde fundación', 'z', row.id, start, s.year, 'La fecha procede del productor.'));
        if (row.status === 'active') consider(observed('Institución activa más longeva', s.year - start, 'años', 'z', row.id, start, s.year, 'Antigüedad de una institución actualmente activa.'));
      }
      if (row.status !== 'active') continue;
      consider(observed('Mayor continuidad institucional registrada', row.changes.length, 'cambios de soberanía', 'z', row.id, start, last, 'Conteo de cambios conservados, con un máximo de doce por ficha.'));
      if (row.type === 'house') {
        consider(observed('Casa mercantil con máxima riqueza observada', o.peak, 'monedas', 'z', row.id, start, last, 'Máximo histórico del productor.'));
        consider(observed('Mayor presencia mercantil actual', new Set(o.branches.filter(id => s.cities[id]?.alive)).size, 'sedes', 'z', row.id, s.year, s.year, 'Sucursales en ciudades vigentes.'));
      }
      if (row.type === 'museum') consider(observed('Mayor colección museística documentada', custody.get(row.seat) || 0, 'piezas', 'z', row.id, s.year, s.year, 'Piezas no perdidas en la ciudad sede.'));
    }
    for (const record of s.historyArchive?.records.values() || []) if (record.rule === 'artifactStep.hallazgo') {
      const year = record.conditions.find(c => c.name === 'año de la pérdida')?.value;
      const artifact = record.primary.find(r => r.k === 'a');
      if (artifact && year != null) consider(observed('Mayor pérdida cerrada documentada', record.year - year, 'años', 'a', artifact.id, year, record.year, 'Pérdida y hallazgo registrados por el archivo causal'));
    }
    for (const [k, rows, start, end, label] of [
      ['c', s.cities, 'founded', 'destroyed', 'Ciudad más antigua del registro'],
      ['u', s.cultures, 'founded', 'died', 'Cultura más antigua del registro'],
      ['r', s.religions, 'founded', 'died', 'Religión más antigua del registro'],
      ['m', s.sites || [], 'y0', 'died', 'Monasterio más longevo documentado'],
    ]) for (const item of rows) {
      const last = k === 'm' ? item[end] ?? s.year : s.year;
      consider(observed(label, last - item[start], k === 'm' ? 'años activos' : 'años desde fundación', k, item.id, item[start], last, 'Fechas conservadas por entidad'));
    }
    for (const p of s.greatWorks?.rows || []) {
      consider(observed('Gran obra más antigua registrada', s.year - p.start, 'años desde inicio', 'j', p.id, p.start, s.year, 'Año de aprobación registrado.'));
      consider(observed('Mayor coste de una obra registrado', p.paid + p.upkeepPaid, 'monedas', 'j', p.id, p.start, s.year, 'Construcción, mantenimiento y reparación.'));
      const ledger = s.mythology?.service?.[p.id], sponsors = Object.keys(ledger?.contributors || {});
      if (sponsors.length) consider(observed('Más tesoros pagadores verificados', sponsors.length, 'Estados', 'j', p.id,
        s.mythology.since, s.year, 'Pagos desde que se habilitó la contabilidad mitológica.'));
      if (ledger?.years > 0) consider(observed('Mayor servicio verificado de una obra', ledger.years, 'años', 'j', p.id,
        s.mythology.since, ledger.lastPulse, 'Intervalos operativos contiguos observados por el registro de obras.'));
      if (p.completed != null) consider(observed('Mayor duración de construcción concluida', p.completed - p.start, 'años', 'j', p.id, p.start, p.completed, 'Incluye interrupciones.'));
      if (p.status === 'operational' && p.activeYears) consider(observed('Obra operativa con más años de servicio', p.activeYears, 'años de servicio muestreados', 'j', p.id, p.completed, s.year, 'Cuenta pulsos con servicio, excluye cierres.'));
      const changes = p.sovereigntyChanges ?? p.owners.length;
      if (changes) consider(observed('Mayor continuidad de una obra entre soberanías', changes, 'cambios documentados', 'j', p.id, p.start, s.year, 'Cambios registrados en los pulsos de administración.'));
      if (p.restorations) consider(observed('Más reaperturas de infraestructura', p.restorations, 'reaperturas', 'j', p.id, p.completed, s.year, 'Cruces de capacidad tras reparaciones.'));
      if (p.type === 'transport' && p.completed != null) consider(observed('Mayor corredor construido', p.location.tiles.length, 'casillas de trazado', 'j', p.id, p.start, p.completed, 'Corredor territorial realmente construido.'));
      if (p.recoveredGrain > 0) consider(observed('Mayor recuperación agrícola registrada', p.recoveredGrain, 'unidades de grano recuperadas', 'j', p.id, p.completed, s.year, 'Efecto acumulado del riego por encima de la adaptación ordinaria.'));
      if (p.recoveredForest > 0) consider(observed('Mayor restauración forestal registrada', p.recoveredForest * 100, 'puntos porcentuales acumulados', 'j', p.id, p.completed, s.year, 'Incrementos de cobertura aplicados por la obra a lo largo de su servicio.'));
    }
    const result = [...best.values()];
    recordCache.set(index, result);
    return result;
  }
  function recommend(s, excluded = new Set(), limit = 8) {
    const index = O.indexed(s);
    const categories = { 'school.mentorship': ['Escuelas y discípulos', 'c'],
      'manuscript.rediscovery': ['Redescubrimiento documentado', 'a'],
      'diaspora.return': ['Retorno de la diáspora', 'c'], 'exile.restorationSupport': ['Pretendientes y apoyos', 'p'],
      'diplomacy.mediation': ['Mediación diplomática', 'f'], 'diplomacy.guarantee': ['Garantías de paz', 'f'],
      'diplomacy.breach': ['Treguas incumplidas', 'f'], 'guild.apprenticeship': ['Formación gremial', 'c'],
      'power.crisis': ['Crisis energética', 'f'], 'power.crisisEnd': ['Recuperación energética', 'f'],
      'power.interruption': ['Combustible interrumpido', 'c'], 'power.depletion': ['Yacimiento agotado', 'c'],
      'power.gridLoss': ['Red eléctrica interrumpida', 'f'], 'power.hospitalService': ['Salud pública', 'c'],
      'power.demographicTransition': ['Transición demográfica', 'f'], 'power.expansion': ['Ampliación industrial', 'c'] };
    const group = id => {
      const entry = s.historyArchive?.records.get(id);
      const [category, kind] = categories[entry?.rule] || [];
      const war = entry?.war ?? s.getEvent(id)?.parts?.find(ref => ref?.k === 'w')?.id;
      if (war != null) return 'war/' + war;
      const anchor = entry?.primary.find(ref => ref.k === kind);
      return anchor ? category + '/' + anchor.id : 'event/' + id;
    };
    const disputed = id => (index.myths.get(id) || []).some(m => new Set((m.versions || []).map(v => O.normal(v.txt)).filter(Boolean)).size > 1);
    if (!index.recommended) {
      const ranks = new Map();
      for (const entry of s.historyArchive?.records.values() || []) {
        if (O.eventState(s, entry.id) !== 'conservado') continue;
        const event = s.getEvent(entry.id), related = s.historyEffects(entry.id).length;
        const category = categories[entry.rule]?.[0] || (entry.rule === 'artifactStep.hallazgo' ? 'Hallazgo patrimonial' : entry.rule === 'refugeeStep' ? 'Migración documentada'
          : entry.rule === 'uniteCrowns' ? 'Unión dinástica' : entry.rule === 'endWar' && s.wars[entry.war]?.peace ? 'Tratado'
            : disputed(entry.id) ? 'Relatos en disputa' : entry.decision?.strategy ? 'Proyecto nacional en acción' : null);
        if (!category && !related && event.imp < 3) continue;
        const weight = (event.imp || 0) + Math.min(6, related + entry.causes.length) + (event.rare ? 2 : 0) + (category ? 2 : 0);
        ranks.set(entry.id, { id: entry.id, year: entry.year, category: category || (entry.rule === 'endWar' ? 'Fin de una guerra' : 'Episodio causal'),
          heuristic: weight, related, group: group(entry.id) });
      }
      for (const [id] of index.myths) {
        const event = s.getEvent(id);
        if (event && O.eventState(s, id) === 'conservado' && !ranks.has(id)) ranks.set(id, { id, year: event.y,
          category: disputed(id) ? 'Relatos en disputa' : 'Relato documentado', heuristic: 4, group: group(id) });
      }
      for (const f of s.factions) if (!f.alive && f.died != null) {
        const key = 'f:' + f.id;
        const event = (index.entities.get(key) || []).findLast(e => e.y === f.died && (e.type === 'politica' || e.type === 'guerra'));
        if (event && !ranks.has(event.id)) ranks.set(event.id, { id: event.id, year: event.y, category: 'Estado desaparecido', heuristic: 4, group: group(event.id) });
      }
      if (!ranks.size) for (const event of index.events) if (event.imp >= 3) {
        ranks.set(event.id, { id: event.id, year: event.y, category: 'Hecho destacado de crónica', heuristic: event.imp, group: group(event.id) });
      }
      index.recommended = [...ranks.values()].sort((a, b) => b.heuristic - a.heuristic || a.id - b.id);
    }
    const out = [], used = new Set(), groups = new Set([...excluded].map(group));
    for (const row of index.recommended) {
      if (groups.has(row.group) || used.has(row.category)) continue;
      out.push(row); used.add(row.category); groups.add(row.group);
      if (out.length >= limit) return out;
    }
    for (const row of index.recommended) {
      if (!groups.has(row.group)) { out.push(row); groups.add(row.group); }
      if (out.length >= limit) return out;
    }
    return out;
  }
  function episode(s, initial, limit = 24) {
    const ids = new Set([initial]), nodes = [], links = [], gaps = [];
    for (const id of ids) {
      const status = O.eventState(s, id), e = s.getEvent(id), record = s.historyArchive?.records.get(id);
      if (status !== 'conservado') { gaps.push({ id, status }); continue; }
      const versions = (O.indexed(s).myths.get(id) || []).map(m => ({ id: m.id, type: m.k, revealed: m.revealed, public: m.versions }));
      nodes.push({ id, year: e.y, text: O.eventText(e), rule: record?.rule, refs: O.uniqueRefs(e, record), conditions: record?.conditions,
        factors: record?.factors, effects: record?.effects, interpretations: versions });
      for (const cause of record?.causes || []) {
        links.push({ from: cause, to: id, status: O.eventState(s, cause) });
        if (ids.size < limit) ids.add(cause);
      }
      for (const next of s.historyEffects(id)) if (ids.size < limit) ids.add(next);
      if (!record?.causes.length) gaps.push({ id, status: 'antecedente sin registro' });
    }
    return { initial, limit, truncated: ids.size >= limit, nodes: nodes.sort((a, b) => a.year - b.year || a.id - b.id), links, gaps };
  }
  function period(s, from, to, page = 0, size = 20) {
    const events = O.eventsIn(O.indexed(s).events, from, to);
    const types = Object.create(null);
    for (const e of events) types[e.type] = (types[e.type] || 0) + 1;
    const compact = [...(s.historyArchive?.summaries.values() || [])].filter(summary => summary.from <= to && summary.to >= from);
    const contained = compact.filter(summary => summary.from >= from && summary.to <= to);
    return { from, to, retained: events.length, types, rows: events.slice().reverse().slice(page * size, (page + 1) * size),
      pruned: contained.reduce((total, b) => total + b.count, 0), partialBuckets: compact.length - contained.length };
  }
  function dossier(s) {
    const choices = recommend(s), periods = [];
    for (let from = 1; from <= s.year; from += 100) {
      const { rows, ...summary } = period(s, from, Math.min(s.year, from + 99), 0, 0);
      periods.push(summary);
    }
    const highlighted = choices.map(({ id, ...row }) => ({ ...row, episode: episode(s, id) }));
    const depths = new Map();
    for (const e of O.indexed(s).events) {
      const entries = s.historyArchive?.records.get(e.id)?.causes || [];
      let depth = 0;
      for (const cause of entries) if (depths.has(cause)) depth = Math.max(depth, depths.get(cause) + 1);
      depths.set(e.id, depth);
    }
    const deepEpisodes = [...depths].filter(([, depth]) => depth > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 5)
      .map(([id, depth]) => ({ depth, episode: episode(s, id) }));
    const wars = s.wars.filter(w => w.end != null).sort((a, b) => b.end - b.start - (a.end - a.start) || a.id - b.id).slice(0, 6)
      .map(w => ({ id: w.id, name: w.name, from: w.start, to: w.end, duration: w.end - w.start, treaty: w.peace ?? null, opening: s.historyWarCause(w) ?? null }));
    const artifacts = (s.artifacts || []).map(a => ({ id: a.id, name: a.name, created: a.y, lastMention: a.hist?.at(-1)?.y ?? a.y,
      records: O.mentions(s, ref('a', a.id)).slice(-8).map(e => e.id) }))
      .sort((a, b) => b.lastMention - b.created - (a.lastMention - a.created) || a.id - b.id).slice(0, 6);
    return { world: { seed: s.w.seed, scenario: s.scKey, size: s.w.sizeKey, year: s.year },
      coverage: { archiveSince: s.historyArchive?.since ?? null, retained: O.indexed(s).events.length, summaries: s.historyArchive?.summaries.size || 0 },
      states: s.factions.filter(f => f.peakCities > 0).sort((a, b) => b.peakCities - a.peakCities).slice(0, 6)
        .map(f => ({ id: f.id, name: f.name, from: f.founded, to: f.died, peakCities: f.peakCities })),
      people: Object.fromEntries(Object.keys(categories).map(k => [k, pantheon(s, k).slice(0, 5).map(row => ({ ...row, name: s.charName(s.chars[row.id]) }))])),
      records: records(s), stories: highlighted, wars, artifacts, deepEpisodes, periods };
  }
  function epochs(s, first, second) {
    const pick = requested => {
      const map = (s.mapHist || []).findLast(m => m.y <= requested);
      if (!map) return { requested, map: null };
      const powers = (s.powerHist || []).find(p => p.y === map.y);
      const century = (s.centuries || []).find(c => c.y1 === map.y);
      const leader = powers?.d.reduce((best, row) => !best || row[1] > best[1] ? row : best, null);
      return { requested, map, states: powers?.d.length, cities: powers?.tot,
        population: century?.pop ?? powers?.d.reduce((sum, row) => sum + row[2], 0),
        populationSource: century?.pop == null ? 'suma de Estados muestreados' : 'población mundial de cierre',
        era: century?.era, cultures: map.urban ? new Set(map.urban.map(c => c.culture)).size : century?.cultures,
        religions: map.urban ? new Set(map.urban.map(c => c.religion)).size : century?.religions,
        layers: map.urban ? { capitals: map.urban.filter(c => c.capital).length, languages: new Set(map.urban.map(c => c.language).filter(Boolean)).size,
          institutions: map.institutions.length, works: map.works.length } : null,
        leader: leader && { id: leader[0], share: powers.tot ? leader[1] / powers.tot : null } };
    };
    return [pick(first), pick(second)];
  }
  Object.assign(O, { categories, pantheon, records, recommend, episode, period, dossier, epochs });
})();
