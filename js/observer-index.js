/* Consultas de solo lectura sobre las referencias que ya conserva el mundo. */
(() => {
  'use strict';
  const cache = new WeakMap();
  const textCache = new WeakMap();
  const names = { f: 'Estados', c: 'Ciudades', p: 'Personajes', h: 'Dinastías', u: 'Culturas', r: 'Religiones',
    l: 'Lenguas', w: 'Guerras', treaty: 'Tratados', i: 'Títulos', m: 'Instituciones', a: 'Artefactos',
    z: 'Organizaciones', v: 'Regiones ambientales', j: 'Grandes obras', b: 'Mitos y leyendas', g: 'Lugares', e: 'Acontecimientos', myth: 'Entidades míticas' };
  const tables = { f: 'factions', c: 'cities', p: 'chars', h: 'houses', u: 'cultures', r: 'religions',
    l: 'cultures', w: 'wars', treaty: 'wars', i: 'titles', m: 'sites', a: 'artifacts', g: 'geo' };
  const normal = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const eventText = event => (event?.parts || []).map(part => typeof part === 'string' ? part : part?.n || '').join('');
  const keyOf = ({ k, id }) => k + ':' + id;
  const uniqueRefs = (event, entry) => [...new Map([...(event?.parts || []), ...(entry?.primary || []),
    ...(entry?.secondary || []), ...(entry?.affected || []), ...(entry?.effects || []).map(e => e.ref)]
    .filter(ref => ref && typeof ref === 'object' && ref.k && Number.isInteger(ref.id)).map(ref => [keyOf(ref), ref])).values()];
  const eventState = (s, id, event = s.getEvent(id)) => {
    if (!event) return 'ausente';
    if (event.retracted) return 'retirado';
    return id >= (s.yearFailure || s.phaseStatus)?.firstEvent ? 'sin confirmar' : 'conservado';
  };
  const post = (map, key, value) => {
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(value);
  };
  const lower = (rows, value, year = row => row.y) => {
    let a = 0, b = rows.length;
    while (a < b) { const m = (a + b) >>> 1; if (year(rows[m]) < value) a = m + 1; else b = m; }
    return a;
  };
  const eventsIn = (rows, from, to) => rows.slice(lower(rows, from), lower(rows, to + 1));
  function indexEvent(s, event, entities, aliases) {
    for (const ref of uniqueRefs(event, s.historyArchive?.records.get(event.id))) post(entities, keyOf(ref), event);
    for (const ref of event.parts) if (ref?.k === 'f' || ref?.k === 'c') {
      const key = keyOf(ref);
      if (!aliases.has(key)) aliases.set(key, new Set());
      if (ref.n) aliases.get(key).add(ref.n);
    }
  }
  function indexed(s) {
    const old = cache.get(s);
    if ((s.phaseStatus || s.yearFailure) && old) return old;
    const stamp = [s.year, s.nextEid, s.chron.length, s.eventAnchors?.size, s.historyArchive?.records.size, s.myths?.length, s.institutions?.rows.length, s.mythology?.rows.length].join('/');
    if (old?.stamp === stamp) return old;
    const delta = old ? s.nextEid - old.serial : -1;
    const changed = (s.historyArchive?.records.size || 0) - (old?.structured || 0);
    const append = old && delta >= 0 && changed >= 0 && changed <= delta && s.chron.length === old.length + delta &&
      s.chron[old.length - 1]?.id === old.tail && (s.eventAnchors?.size || 0) >= old.anchors;
    const entities = append ? old.entities : new Map(), aliases = append ? old.aliases : new Map();
    const cells = append ? old.cells : new Map(), myths = new Map();
    let events;
    if (append) {
      events = old.events;
      for (let i = old.length; i < s.chron.length; i++) {
        const event = s.chron[i];
        events.push(event);
        indexEvent(s, event, entities, aliases);
      }
    } else {
      const byId = new Map();
      for (const event of s.eventAnchors?.values() || []) if (eventState(s, event.id, event) === 'conservado') byId.set(event.id, event);
      for (const event of s.chron) if (event.id < ((s.phaseStatus || s.yearFailure)?.firstEvent ?? Infinity)) byId.set(event.id, event);
      events = [...byId.values()].sort((a, b) => a.y - b.y || a.id - b.id);
      for (const event of events) indexEvent(s, event, entities, aliases);
    }
    for (let i = append ? old.cities : 0; i < s.cities.length; i++) {
      const c = s.cities[i];
      if (Number.isInteger(c.i)) post(cells, c.i, c.id);
    }
    for (const myth of s.myths || []) if (myth.ev != null) post(myths, myth.ev, myth);
    const value = { stamp, events, entities, aliases, cells, myths, catalog: new Map(), results: new Map(), cities: s.cities.length,
      serial: s.nextEid, length: s.chron.length, tail: s.chron.at(-1)?.id, anchors: s.eventAnchors?.size || 0,
      structured: s.historyArchive?.records.size || 0 };
    cache.set(s, value);
    return value;
  }
  const get = (s, k, id) => k === 'b' ? s.legendOf(id) : k === 'j' ? s.greatWork(id) : k === 'v' ? s.environment?.regions[id] : k === 'z' ? s.institutionOfId(id) : k === 'e' ? s.getEvent(id) : k === 'myth'
    ? (s.myths || []).find(item => item.id === id) : s[tables[k]]?.[id];
  function describe(s, k, object) {
    const id = object.id;
    if (k === 'b') return { k, id, label: object.name, first: object.origin, last: object.state === 'tradición olvidada' ? object.updated : null,
      status: object.state === 'tradición olvidada' ? 'perdido' : 'activo', type: object.family,
      culture: object.versions[0]?.culture, religion: object.versions[0]?.religion };
    if (k === 'j') return { k, id, label: object.name, first: object.start, last: object.status === 'destroyed' ? object.lastPulse : null,
      status: object.status === 'destroyed' ? 'histórico' : 'activo', type: object.type };
    if (k === 'v') return { k, id, label: s.environmentRef(object).n, first: s.environment.since, last: null, status: 'activo', type: object.crisis ? 'crisis' : 'región' };
    if (k === 'z') {
      const city = s.cities[object.seat], source = object.source;
      return { k, id, label: PX.Institutions.name(source) || object.name, first: source.y ?? source.y0 ?? null,
        last: object.end ?? null, status: { active: 'activo', suspended: 'suspendido', extinct: 'histórico' }[object.status],
        type: object.type, culture: city?.culture, religion: source.rel ?? city?.religion,
        region: city?.i == null ? null : s.geoOf?.reg?.[city.i] };
    }
    const first = k === 'l' ? object.tongueY || object.founded : object.founded ?? object.born ?? object.start ?? object.y0 ?? object.y ?? null;
    const last = object.died ?? object.destroyed ?? object.end ?? null;
    const city = k === 'c' ? object : s.cities[object.capital ?? object.city ?? object.seat];
    const label = k === 'e' ? eventText(object) : k === 'l' ? PX.tongueName(object) : k === 'i' ? s.tname(object)
      : k === 'treaty' ? object.peace : k === 'myth' ? 'Relato de ' + object.k
      : k === 'p' ? s.charName(object) : k === 'h' ? 'Casa ' + object.name : object.name;
    const status = k === 'e' || k === 'treaty' || k === 'myth' ? 'registrado' : object.lost ? 'perdido'
      : k === 'c' && object.merged != null ? 'absorbida' : k === 'c' && object.alive === false ? 'abandonada'
      : object.alive === false || object.active === false || last != null || object.gone ? 'histórico'
      : object.alive === true || object.active === true || k === 'p' || k === 'i' || k === 'a' ? 'activo' : 'desconocido';
    return { k, id, label, first: k === 'treaty' ? object.end : first, last, status, type: object.type, rare: object.rare,
      importance: object.imp, culture: object.culture ?? city?.culture, religion: object.religion ?? object.rel ?? city?.religion,
      house: object.house, region: city?.i == null ? null : s.geoOf?.reg?.[city.i] };
  }
  function catalog(s, k) {
    const index = indexed(s);
    if (index.catalog.has(k)) return index.catalog.get(k);
    const source = k === 'e' ? index.events : k === 'myth' ? s.myths : k === 'b' ? s.mythology?.rows : k === 'j' ? s.greatWorks?.rows : k === 'z' ? s.institutions?.rows : k === 'v' ? s.environment?.regions.filter(r => r.land) : s[tables[k]];
    const rows = [];
    for (const object of source || []) {
      if (k === 'treaty' && !object.peace || k === 'g' && !object.name) continue;
      const row = describe(s, k, object);
      if (row.label) {
        row.searchText = k === 'e' ? normalizedEvent(object) : normal(k === 'z' ? [row.label, ...(object.names || []).map(n => n.name)].join(' ') : row.label);
        rows.push(row);
      }
    }
    if (k === 'e') rows.reverse();
    index.catalog.set(k, rows);
    return rows;
  }
  function search(s, options = {}) {
    const { k = 'e', q = '', year, from, to, status, type, rare, importance, culture, religion, house, region,
      page = 0, limit = 20 } = options;
    const term = normal(q), index = indexed(s);
    const cacheKey = JSON.stringify([k, term, year, from, to, status, type, rare, importance, culture, religion, house, region]);
    let matching = index.results.get(cacheKey);
    if (!matching) {
      let unknownDates = 0;
      const rows = catalog(s, k).filter(row => {
        if (status && row.status !== status || type && row.type !== type || rare && row.rare !== rare ||
          importance != null && !(row.importance >= importance) || culture != null && row.culture !== culture ||
          religion != null && row.religion !== religion || house != null && row.house !== house || region != null && row.region !== region) return false;
        if (term && !row.searchText.includes(term) && ![...(index.aliases.get(keyOf(row)) || [])].some(alias => normal(alias).includes(term))) return false;
        if (year == null && from == null && to == null) return true;
        if (row.first == null) { unknownDates++; return false; }
        const end = row.last ?? (['e', 'treaty', 'myth'].includes(k) ? row.first : row.status === 'activo' ? s.year : null);
        if (end == null && (year ?? from) > row.first) { unknownDates++; return false; }
        return row.first <= (year ?? to ?? Infinity) && (end ?? row.first) >= (year ?? from ?? -Infinity);
      });
      matching = { rows, unknownDates };
      if (index.results.size >= 12) index.results.delete(index.results.keys().next().value);
      index.results.set(cacheKey, matching);
    }
    const offset = Math.max(0, page) * limit;
    return { rows: matching.rows.slice(offset, offset + limit), total: matching.rows.length, unknownDates: matching.unknownDates };
  }
  function lookup(s, value, limit = 40) {
    const q = normal(value);
    if (q.length < 2) return [];
    const choices = Object.keys(names).flatMap(k => search(s, { k, q, limit }).rows);
    const matchRank = row => normal(row.label) === q ? 0 : normal(row.label).startsWith(q) ? 1 : 2;
    return choices.sort((a, b) => matchRank(a) - matchRank(b)).slice(0, limit);
  }
  function relations(s, id, { direction = 'causes', from = -Infinity, to = Infinity, entity, page = 0, limit = 10 } = {}) {
    const status = eventState(s, id);
    const record = status === 'conservado' ? s.historyArchive?.records.get(id) : null;
    const ids = status !== 'conservado' ? [] : direction === 'effects' ? s.historyEffects(id) : record?.causes || [];
    const rows = [];
    let gaps = 0, total = 0;
    const offset = page * limit;
    for (const other of ids) {
      const event = s.getEvent(other), state = eventState(s, other, event);
      if (state !== 'conservado') gaps++;
      if (event && (event.y < from || event.y > to)) continue;
      if (entity && state === 'conservado' && !uniqueRefs(event, s.historyArchive?.records.get(other)).some(ref => keyOf(ref) === entity)) continue;
      if (total >= offset && rows.length < limit) rows.push({ id: other, year: event?.y, status: state, text: state === 'conservado' ? eventText(event) : '' });
      total++;
    }
    return { id, status, direction, gaps, total, rows };
  }
  function place(s, k, id, radius = 5) {
    const index = indexed(s), W = s.w.W;
    const city = k === 'c' ? s.cities[id] : null;
    const tile = city?.i ?? (k === 't' ? id : null);
    const exactCities = tile == null ? [] : index.cells.get(tile) || [];
    const exact = index.entities.get(k + ':' + id) || [];
    const nearby = new Set(), nearbyCities = [];
    const geo = k === 'g' ? s.geo?.[id] : null;
    const x = geo?.x ?? (tile == null ? null : tile % W), y = geo?.y ?? (tile == null ? null : Math.floor(tile / W));
    if (Number.isInteger(x) && Number.isInteger(y)) for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      const xx = x + dx, yy = y + dy;
      if (xx < 0 || yy < 0 || xx >= W || yy >= s.w.H || dx * dx + dy * dy > radius * radius) continue;
      for (const cid of index.cells.get(yy * W + xx) || []) {
        if (!exactCities.includes(cid)) nearbyCities.push(cid);
        if (cid !== city?.id) for (const e of index.entities.get('c:' + cid) || []) nearby.add(e);
      }
    }
    for (const e of exact) nearby.delete(e);
    return { exactCities, nearbyCities, exact, nearby: [...nearby].sort((a, b) => b.y - a.y || b.id - a.id), radius };
  }
  function mentions(s, ref) {
    return indexed(s).entities.get(keyOf(ref)) || [];
  }
  function normalizedEvent(event) {
    if (!textCache.has(event)) textCache.set(event, normal(eventText(event)));
    return textCache.get(event);
  }
  PX.Observer = { names, get, describe, catalog, search, lookup, indexed, eventText, normalizedEvent, eventState,
    eventsIn, mentions, relations, place, keyOf, normal, uniqueRefs };
})();
