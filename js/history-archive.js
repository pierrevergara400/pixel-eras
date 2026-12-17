/* Archivo observacional. La crónica operativa y su serial siguen siendo la autoridad. */
(() => {
  'use strict';
  const P = PX.Sim.prototype;
  const runtime = new WeakMap();
  const state = sim => {
    if (!runtime.has(sim)) runtime.set(sim, { pending: new Map(), summaries: new Map(), wars: new Map(), peace: [], reverse: null });
    return runtime.get(sim);
  };
  const archive = sim => sim.historyArchive || (sim.historyArchive = {
    schema: 1, since: state(sim).since ?? sim.year, records: new Map(), summaries: new Map(),
  });
  const kinds = new Set(['f', 'c', 'p', 'h', 'u', 'r', 'i', 't', 'w', 'tech', 'a', 'g', 'e', 'q', 'z', 'v', 'j', 'b']);
  const reference = item => item && kinds.has(item.k) &&
    (Number.isInteger(item.id) && item.id >= 0 || item.k === 'tech' && typeof item.id === 'string');
  const refs = items => [...new Map(items.filter(reference).map(({ k, id }) => [k + '/' + id, { k, id }])).values()];
  const get = (sim, id) => state(sim).pending.get(id)?.event || sim.getEvent(id);
  const key = (event, type) => Math.floor((event.y - 1) / 100) * 100 + 1 + '/' + type;

  P.historyStart = function () { state(this).since = this.year; };

  P.historyRecord = function (event, data) {
    if (this.historyDisabled || this.yearFailure || !event || event.retracted || !data.rule || get(this, event.id) !== event) return;
    const log = archive(this), local = state(this);
    if (log.records.has(event.id) || local.pending.has(event.id)) return;
    const causes = [...new Set(data.causes || [])].filter(id => {
      const cause = get(this, id);
      return Number.isInteger(id) && id < event.id && cause && cause.y <= event.y && !cause.retracted;
    });
    const entry = {
      id: event.id, year: event.y, type: event.type, rule: data.rule,
      primary: refs(data.primary || []), secondary: refs(data.secondary || []),
      affected: refs(data.affected || event.parts), causes,
      conditions: data.conditions || [], factors: data.factors || [],
      decision: data.decision, effects: data.effects || [],
      evidence: 'motor', retention: 'ancla',
    };
    if (data.war != null) entry.war = data.war;
    const death = data.legacy && this.chars[data.legacy.id]?.died;
    if (death != null && death <= event.y) entry.legacy = data.legacy;
    local.pending.set(event.id, { event, entry });
    if (!this.phaseStatus) this.historyCommit();
    return entry;
  };

  P.historySummarize = function (event) {
    if (this.historyDisabled) return;
    const type = event.type, id = key(event, type);
    const buckets = state(this).summaries;
    const bucket = buckets.get(id) || { type, from: event.y, to: event.y, firstId: event.id, lastId: event.id, count: 0 };
    bucket.count++;
    bucket.from = Math.min(bucket.from, event.y);
    bucket.to = Math.max(bucket.to, event.y);
    bucket.firstId = Math.min(bucket.firstId, event.id);
    bucket.lastId = Math.max(bucket.lastId, event.id);
    buckets.set(id, bucket);
  };

  P.historyCommit = function () {
    if (this.historyDisabled || !runtime.has(this)) return;
    const local = state(this);
    if (!local.pending.size && !local.summaries.size) return;
    const samples = this.historyProfile?.confirm;
    const started = samples ? performance.now() : 0;
    const log = archive(this);
    for (const [id, { event, entry }] of local.pending) {
      if (event.retracted) continue;
      this.eventAnchors ||= new Map();
      this.eventAnchors.set(id, event);
      entry.importance = event.imp;
      entry.confirmed = true;
      for (const cause of entry.causes) {
        const origin = get(this, cause);
        if (origin && !origin.retracted) this.eventAnchors.set(cause, origin);
        if (local.reverse) {
          if (!local.reverse.has(cause)) local.reverse.set(cause, []);
          local.reverse.get(cause).push(id);
        }
      }
      log.records.set(id, entry);
      if (entry.legacy) local.legacies = null;
    }
    for (const [id, summary] of local.summaries) {
      const old = log.summaries.get(id);
      log.summaries.set(id, old ? { ...summary, from: Math.min(old.from, summary.from), to: Math.max(old.to, summary.to),
        firstId: Math.min(old.firstId, summary.firstId), lastId: Math.max(old.lastId, summary.lastId), count: old.count + summary.count } : summary);
    }
    local.pending.clear();
    local.summaries.clear();
    if (samples) samples.push(performance.now() - started);
  };

  P.historyRetract = function (event) {
    if (!runtime.has(this) && !this.historyArchive?.records.has(event.id)) return;
    const local = state(this);
    local.pending.delete(event.id);
    this.historyArchive?.records.delete(event.id);
    local.reverse = null;
    local.legacies = null;
  };

  P.historyEffects = function (id) {
    const local = state(this);
    if (!local.reverse) {
      local.reverse = new Map();
      for (const entry of this.historyArchive?.records.values() || []) for (const cause of entry.causes) {
        if (!local.reverse.has(cause)) local.reverse.set(cause, []);
        local.reverse.get(cause).push(entry.id);
      }
    }
    return local.reverse.get(id) || [];
  };

  P.historyQuery = function (id, limit = 5) {
    const event = this.getEvent(id);
    const firstPending = (this.yearFailure || this.phaseStatus)?.firstEvent;
    const status = !event ? 'ausente' : event.retracted ? 'retirado' : id >= firstPending ? 'sin confirmar' : 'registrado';
    const entry = status === 'registrado' ? this.historyArchive?.records.get(id) : undefined;
    const effects = status === 'registrado' ? this.historyEffects(id) : [];
    const relevance = event && !event.retracted ? {
      original: entry?.importance ?? event.imp,
      political: ['politica', 'guerra', 'diplomacia', 'dinastia'].includes(event.type) ? event.imp : null,
      cultural: event.type === 'cultura' ? event.imp : null,
      religious: event.type === 'religion' ? event.imp : null,
      economic: event.type === 'economia' ? event.imp : null,
      scientific: event.type === 'tecnologia' ? event.imp : null,
      rarity: event.rare ?? null,
      causal: Math.min(12, effects.length),
      later: effects.length,
    } : undefined;
    return { status, event, entry, effects: effects.slice(0, limit), effectCount: effects.length, relevance,
      since: this.historyArchive?.since ?? runtime.get(this)?.since };
  };

  P.historyLegacies = function (id) {
    const local = state(this);
    if (!local.legacies) {
      local.legacies = new Map();
      for (const entry of this.historyArchive?.records.values() || []) if (entry.legacy) {
        if (!local.legacies.has(entry.legacy.id)) local.legacies.set(entry.legacy.id, []);
        local.legacies.get(entry.legacy.id).push(entry);
      }
    }
    return local.legacies.get(id) || [];
  };

  P.historyWarOpen = function (event, war, extra, attacker, defender) {
    if (this.historyDisabled) return;
    state(this).wars.set(war.id, event.id);
    this.historyRecord(event, { rule: 'startWar', war: war.id,
      primary: [{ k: 'f', id: attacker.id }, { k: 'f', id: defender.id }],
      secondary: war.leaders.map(id => ({ k: 'p', id })).concat(war.joined.map(({ f }) => ({ k: 'f', id: f }))),
      decision: { mode: extra.observed ? 'probabilidad' : 'disparador contextual', kind: war.type, reason: war.cause,
        ...(extra.observed?.strategy ? { strategy: { ...extra.observed.strategy } } : {}) },
      conditions: extra.observed ? [{ name: 'tregua hasta', value: extra.observed.truce }] :
        extra.target ? [{ name: 'objetivo de la regla', value: extra.target.name }] : [],
      factors: extra.observed ? [{ name: 'probabilidad aplicada', value: extra.observed.p }, { name: 'opinión bilateral', value: extra.observed.op },
        { name: 'fuerza atacante', value: extra.observed.attack }, { name: 'fuerza defensora base', value: extra.observed.defense }] : [],
      effects: [{ name: 'guerra iniciada', ref: { k: 'w', id: war.id } }],
    });
  };

  function opening(sim, war) {
    const local = state(sim);
    if (!local.openingsRestored) {
      for (const entry of sim.historyArchive?.records.values() || []) {
        if (entry.rule === 'startWar' && !local.wars.has(entry.war)) local.wars.set(entry.war, entry.id);
      }
      local.openingsRestored = true;
    }
    return local.wars.get(war.id);
  }

  P.historyPeaceEvent = function (event, war) {
    const context = runtime.get(this)?.peace.at(-1);
    if (context && context.war === war) context.event = event;
    const decision = this.strategyPeaceEvent?.(event, war);
    if (context && decision) context.strategy = { ...decision };
  };

  P.historyRefugeeOrigin = function (queue, event) {
    if (!this.historyDisabled && queue && event) {
      const log = archive(this);
      (log.refugees ||= new Map()).set(queue, event.id);
      const active = new Set(this.ppl.refs);
      for (const item of log.refugees.keys()) if (!active.has(item)) log.refugees.delete(item);
    }
  };

  P.historyCapture = function (event, war, city, from, priorQueue, general) {
    if (this.historyDisabled) return;
    const queued = this.ppl?.refs?.at(-1);
    this.historyRecord(event, { rule: 'updateArmies.captura', war: war.id, causes: [opening(this, war)],
      secondary: [{ k: 'p', id: general }], affected: [{ k: 'c', id: city.id }, { k: 'w', id: war.id }],
      effects: [{ name: 'soberanía', ref: { k: 'c', id: city.id }, from, to: city.faction }] });
    if (queued !== priorQueue && queued?.c === city.id && queued.f === from) this.historyRefugeeOrigin(queued, event);
  };

  const endWar = P.endWar;
  P.endWar = function (war, outcome) {
    if (this.historyDisabled || !war.active) return endWar.call(this, war, outcome);
    const local = state(this), context = { war };
    const owners = this.cities.map(c => c.alive ? c.faction : null);
    const states = this.factions.map(f => ({ alive: f.alive, overlord: f.overlord, gold: f.gold }));
    const queuedBefore = new Set(this.ppl?.refs);
    local.peace.push(context);
    try {
      const result = endWar.call(this, war, outcome);
      if (context.event) {
        const effects = [{ name: 'resultado', value: war.winner }, { name: 'bajas acumuladas de la guerra', value: war.deaths || 0 }];
        if (war.peace) effects.push({ name: 'tratado', value: war.peace });
        const affected = [{ k: 'w', id: war.id }];
        for (const city of this.cities) if (city.alive && owners[city.id] != null && owners[city.id] !== city.faction) {
          const ref = { k: 'c', id: city.id };
          affected.push(ref);
          effects.push({ name: 'soberanía', ref, from: owners[city.id], to: city.faction });
        }
        for (const f of this.factions) {
          const previous = states[f.id], ref = { k: 'f', id: f.id };
          if (!previous && f.alive) effects.push({ name: 'Estado fundado', ref });
          else if (previous?.alive && !f.alive) effects.push({ name: 'Estado desaparecido', ref });
          if (previous?.alive && f.alive && previous.overlord !== f.overlord) effects.push({ name: 'vasallaje', ref, from: previous.overlord, to: f.overlord });
          if (previous?.alive && previous.gold !== f.gold) effects.push({ name: 'saldo durante la resolución', ref, from: previous.gold, to: f.gold });
        }
        for (const a of war.att) for (const d of war.def) {
          const relation = this.peekRel(a, d);
          if (relation?.lastWar === war.id) effects.push({ name: 'tregua y agravio', from: a, to: d, until: relation.truce, value: relation.grief });
        }
        this.historyRecord(context.event, { rule: 'endWar', war: war.id, causes: [opening(this, war)],
          ...(context.strategy ? { decision: { mode: 'probabilidad', strategy: context.strategy } } : {}),
          primary: war.att.concat(war.def).map(id => ({ k: 'f', id })), affected, effects });
        for (const item of this.ppl?.refs || []) if (!queuedBefore.has(item)) this.historyRefugeeOrigin(item, context.event);
      }
      return result;
    } finally { local.peace.pop(); }
  };

  P.historyWarCause = function (war) { return this.historyDisabled ? undefined : opening(this, war); };

  P.historySource = function (rule, entity) {
    if (this.historyDisabled) return;
    const local = state(this);
    if (!local.sources) {
      local.sources = new Map();
      for (const entry of this.historyArchive?.records.values() || []) {
        if (entry.source != null) local.sources.set(entry.rule + '/' + entry.source, entry.id);
      }
    }
    return local.sources.get(rule + '/' + entity);
  };

  P.historySourceRecord = function (event, data, entity) {
    if (this.historyDisabled) return;
    this.historySource(data.rule, entity);
    const entry = this.historyRecord(event, data);
    if (entry) {
      entry.source = entity;
      state(this).sources.set(data.rule + '/' + entity, event.id);
    }
  };

  P.historyContext = function (kind, data, run) {
    if (this.historyDisabled) return run();
    const local = state(this);
    const previous = local[kind];
    local[kind] = data;
    try { return run(); } finally { local[kind] = previous; }
  };

  P.historyCoronation = function (event, f, ch, prev) {
    if (this.historyDisabled || !prev || prev === ch || ch.pred !== prev.id || ch.how !== 'herencia') return;
    const context = runtime.get(this)?.coronation;
    const royal = context?.f === f.id && context.ch === ch.id ? context : undefined;
    this.historyRecord(event, { rule: royal ? 'succession.hijoDeCoronas' : 'setRuler.herencia', causes: royal ? [royal.marriage] : [],
      primary: [{ k: 'p', id: ch.id }, { k: 'p', id: prev.id }, { k: 'f', id: f.id }],
      secondary: [{ k: 'h', id: ch.house }, { k: 'p', id: royal?.spouse }],
      conditions: prev.died != null ? [{ name: 'fallecimiento del predecesor', value: prev.died }] : [],
      effects: [{ name: 'sucesión', ref: { k: 'f', id: f.id }, from: prev.id, to: ch.id }] });
  };

  P.historyRegimeEvent = function (event, f, from, effect) {
    const context = runtime.get(this)?.regime;
    if (context?.f !== f.id) return;
    this.historyRecord(event, { rule: context.rule, primary: [{ k: 'f', id: f.id }, { k: 'p', id: context.ruler }],
      decision: { mode: 'probabilidad', kind: context.kind }, conditions: context.conditions, factors: context.factors,
      effects: effect ? [effect] : [{ name: 'régimen', from, to: f.gov }] });
  };

  const U = PX.UI.prototype;
  const escape = value => String(value).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const link = (sim, id) => {
    const event = sim.getEvent(id);
    const years = event ? ' · año ' + event.y : '';
    const text = !event ? 'Registro ausente' : event.retracted ? 'Registro retirado' : event.parts.map(p => typeof p === 'string' ? p : p.n).join('');
    return `<a href="#" data-k="e" data-id="${id}">#${id}${years} · ${escape(text.slice(0, 155))}</a>`;
  };
  const items = list => '<ul>' + list.map(value => '<li>' + value + '</li>').join('') + '</ul>';
  const entity = (ui, { k, id }) => {
    const s = ui.sim;
    const table = { f: s.factions, p: s.chars, c: s.cities, h: s.houses, r: s.religions, u: s.cultures, w: s.wars, a: s.artifacts, g: s.geo };
    const object = table[k]?.[id];
    return object ? ui.L(k, id, object.name, '#e0c786') : escape(k + '/' + id);
  };
  const detail = (id, label, body) => body.length
    ? `<details class="history-detail" data-history-detail="${id}"><summary>${label}</summary>${items(body)}</details>` : '';
  const facts = (ui, values) => values.map(({ name, value, ref, from, to, until, status }) => {
    const number = typeof value === 'number' ? Number(value.toPrecision(6)) : value;
    return escape(name) + (ref ? ' · ' + entity(ui, ref) : '') + (number != null ? ' · ' + escape(number) : '')
      + (from != null || to != null ? ' · ' + escape(from ?? 'origen desconocido') + ' → ' + escape(to ?? 'destino desconocido') : '')
      + (until != null ? ' · hasta el año ' + escape(until) : '') + (status ? ' · ' + escape(status) : '');
  });
  const pEvent = U.pEvent;
  U.pEvent = function (id) {
    const s = this.sim, advanced = this.observerRelations, q = s.historyQuery(id, advanced ? 0 : 24);
    if (q.status === 'sin confirmar') return '<p class="muted">Acontecimiento sin confirmar. El año todavía no tiene un cierre válido.</p>';
    const h = pEvent.call(this, id);
    if (q.status !== 'registrado') return h;
    const entry = q.entry;
    let body = '<h3>ARCHIVO HISTÓRICO</h3>';
    if (entry) {
      body += `<p class="small">Registro #${id} · evidencia del motor · ${escape(entry.rule)}${q.since ? ' · observación desde el año ' + q.since : ''}</p>`;
      if (entry.decision) body += '<p><b>Decisión</b> · ' + [entry.decision.mode, entry.decision.kind, entry.decision.reason].filter(Boolean).map(escape).join(' · ') + '</p>';
      if (entry.primary.length) body += '<p><b>Actores</b> · ' + entry.primary.map(ref => entity(this, ref)).join(' · ') + '</p>';
      if (entry.causes.length && !advanced) body += '<b>Causas verificadas</b>' + items(entry.causes.slice(0, 3).map(c => link(s, c)));
      if (!entry.causes.length) body += '<p class="muted">Antecedente directo desconocido o sin registro.</p>';
      if (!advanced) body += detail('causas', 'Más causas', entry.causes.slice(3, 24).map(c => link(s, c)));
      body += detail('condiciones', 'Condiciones habilitantes', facts(this, entry.conditions));
      body += detail('factores', 'Factores observados', facts(this, entry.factors));
      body += detail('consecuencias', 'Consecuencias observadas', facts(this, entry.effects.slice(0, 24)));
      body += detail('entidades', 'Entidades secundarias y afectadas', [...entry.secondary, ...entry.affected].slice(0, 24).map(ref => entity(this, ref)));
    } else body += '<p class="muted">Causalidad estructurada desconocida para este acontecimiento.</p>';
    if (advanced) body += advanced.call(this, id);
    else if (q.effectCount) {
      body += '<b>Consecuencias posteriores verificadas</b>' + items(q.effects.slice(0, 3).map(c => link(s, c)));
      body += detail('posteriores', 'Más consecuencias', q.effects.slice(3).map(c => link(s, c)));
      body += `<p class="small muted">${q.effectCount} vínculos posteriores · relevancia causal ${q.relevance.causal}</p>`;
    }
    return h + body;
  };
  const pWar = U.pWar;
  U.pWar = function (war) {
    const h = pWar.call(this, war);
    const id = war && this.sim.historyWarCause(war);
    return id ? h + '<h3>ARCHIVO HISTÓRICO</h3>' + items([link(this.sim, id)]) : h;
  };
  const pChar = U.pChar;
  U.pChar = function (ch) {
    const h = pChar.call(this, ch), entries = ch ? this.sim.historyLegacies(ch.id) : [];
    return entries.length ? h + '<h3>LEGADO PÓSTUMO</h3>' + items(entries.slice(-8).reverse().map(e => link(this.sim, e.id))) : h;
  };
})();
