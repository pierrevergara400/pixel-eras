/* Identidad y custodia. Las copias físicas son artefactos del inventario original. */
(() => {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype, personIndexes = new WeakMap();
  const ref = (k, id) => ({ k, id });
  const post = (map, key, id) => {
    if (!Number.isInteger(key) || key < 0) return;
    let list = map.get(key);
    if (!list) map.set(key, list = []);
    list.push(id);
  };
  P.personIndex = function () {
    const stamp = [this.year, this.version, this.chars.length, this.living.length, this.nextEid,
      this.institutions?.rows.length].join('/');
    const old = personIndexes.get(this);
    if (old?.stamp === stamp && !this.phaseStatus) return old;
    const index = { stamp, alive: [], dead: [], important: [], house: new Map(), children: new Map(),
      court: new Map(), state: new Map(), city: new Map(), office: new Map(), institution: new Map() };
    for (const person of this.chars) {
      (person.died == null ? index.alive : index.dead).push(person.id);
      if (person.died == null) post(index.court, person.court, person.id);
      post(index.house, person.house, person.id);
      post(index.city, person.city, person.id);
      post(index.state, person.faction, person.id);
      post(index.office, person.rulerOf, person.id);
      for (const id of new Set([person.father, person.mother])) if (this.chars[id]?.children.includes(person.id)) {
        post(index.children, id, person.id);
      }
      if (person.reignStart != null || person.fig || person.emperor || person.demigod || person.fame >= 8) index.important.push(person.id);
    }
    for (const row of this.institutions?.rows || []) post(index.institution, row.source.by ?? row.source.founder ?? row.source.head, row.id);
    if (!this.phaseStatus) personIndexes.set(this, index);
    return index;
  };
  P.indexedDescendants = function (id, depth = 6, maximum = 320) {
    const index = this.personIndex(), seen = new Set([id]), queue = [[id, 0]], result = [];
    const limit = Math.max(0, Math.min(320, maximum)), generation = Math.max(0, Math.min(12, depth));
    for (let i = 0; i < queue.length && result.length < limit; i++) {
      const [parent, distance] = queue[i];
      if (distance >= generation) continue;
      for (const child of index.children.get(parent) || []) {
        if (seen.has(child)) continue;
        seen.add(child);
        result.push(child);
        if (result.length === limit) break;
        queue.push([child, distance + 1]);
      }
    }
    return result;
  };

  const institutionAt = (sim, city) => {
    const school = city?.alive && city.school && sim.institutionOf?.(city.school);
    return school?.status === 'active' && school.seat === city.id ? school : null;
  };
  P.registerManuscript = function (written, author, city, state) {
    if (!this.renaissanceII || !institutionAt(this, city) || !author || written.manuscript != null) return;
    if (state.gold < 65) return;
    const catalog = this.manuscripts ||= [];
    const volume = this.newArtifact('libro', written.n, state, author, 'Manuscrito original documentado por su escuela.',
      '', city, null, true);
    if (!volume) return;
    state.gold -= 5;
    const record = { id: catalog.length, written, author: author.id, year: this.year, city: city.id,
      language: city.culture, copies: [volume.id] };
    volume.manuscript = record.id;
    volume.manuscriptOwner = state.id;
    written.manuscript = record.id;
    catalog.push(record);
    const school = institutionAt(this, city);
    school.publications = (school.publications || 0) + 1;
    const e = this.log(1, 'cultura', [this.rp(author), ' deposita ', this.ra(volume), ' en ', this.rc(city), '.']);
    this.historyRecord?.(e, { rule: 'manuscript.original', primary: [ref('p', author.id), ref('a', volume.id), ref('c', city.id)] });
    return record;
  };

  const linked = (sim, a, b) => a.alive && b.alive && (a.id === b.id || sim.routes.some(r => !r.dead && !r.blocked && r.v >= 1 &&
    (r.a === a.id && r.b === b.id || r.a === b.id && r.b === a.id))) &&
    sim.peekRel(a.faction, b.faction)?.st !== 'guerra';
  P.copyManuscript = function (source, destination) {
    if (!this.renaissanceII || source?.lost || source?.manuscript == null || source.loan) return;
    const original = this.manuscripts[source.manuscript], from = this.cities[source.city];
    const operator = institutionAt(this, destination), payer = destination && this.factions[destination.faction];
    if (!original || !from || !operator || !payer || payer.gold < 80 || from === destination || !linked(this, from, destination)) return;
    if (original.copies.length >= 5 || original.copies.some(id => !this.artifacts[id]?.lost && this.artifacts[id]?.city === destination.id)) return;
    const sameLanguage = from.culture === destination.culture;
    if (!sameLanguage && payer.era < 5 && !this.hasTranslationContact?.(from.culture, destination.culture)) return;
    const brief = sameLanguage ? 'Copia cotejada con el manuscrito de origen.' : 'Traducción cotejada con el manuscrito de origen.';
    const copy = this.newArtifact('libro', original.written.n, payer, this.chars[original.author], brief, '', destination, null, true);
    if (!copy) return;
    payer.gold -= sameLanguage ? 12 : 20;
    copy.manuscript = original.id;
    copy.manuscriptOwner = payer.id;
    copy.translatedFrom = sameLanguage ? null : source.id;
    copy.copyOf = source.id;
    copy.copyLanguage = destination.culture;
    original.copies.push(copy.id);
    const e = this.log(1, 'cultura', ['En ', this.rc(destination), sameLanguage ? ' se copia ' : ' se traduce ', this.ra(source), ' como ', this.ra(copy), '.']);
    this.historyRecord?.(e, { rule: 'manuscript.copy', primary: [ref('a', source.id), ref('a', copy.id), ref('z', operator.id)] });
    return copy;
  };
  P.moveManuscript = function (copy, destination, operation) {
    if (!this.renaissanceII || copy?.lost || copy?.manuscript == null || !institutionAt(this, destination) ||
        !['donación', 'préstamo', 'traslado'].includes(operation) || copy.loan) return false;
    const origin = this.cities[copy.city];
    if (!origin || origin === destination || copy.f !== copy.manuscriptOwner || !linked(this, origin, destination) ||
      operation === 'traslado' && destination.faction !== copy.manuscriptOwner) return false;
    if (operation === 'préstamo') copy.loan = { from: origin.id, to: destination.id, until: this.year + 20 };
    if (operation === 'donación') copy.manuscriptOwner = destination.faction;
    copy.city = destination.id;
    copy.f = destination.faction;
    copy.hist.push({ y: this.year, t: operation, from: origin.id, to: destination.id });
    return true;
  };
  P.manuscriptStep = function () {
    if (!this.renaissanceII || !this.manuscripts?.length || this.year % 25 !== 13) return;
    for (const record of this.manuscripts) for (const id of record.copies) {
      const copy = this.artifacts[id];
      if (!copy?.loan || copy.loan.until > this.year) continue;
      if (copy.lost) { copy.hist.push({ y: this.year, t: 'Préstamo interrumpido por pérdida' }); delete copy.loan; continue; }
      const from = this.cities[copy.city], home = this.cities[copy.loan.from];
      if (from && home && institutionAt(this, home) && copy.manuscriptOwner === home.faction && linked(this, from, home)) {
        copy.city = home.id; copy.f = home.faction; delete copy.loan;
        copy.hist.push({ y: this.year, t: 'Devuelto del préstamo', from: from.id, to: home.id });
      }
    }
    const routeByCity = new Map();
    for (const route of this.routes) if (!route.dead && !route.blocked) for (const id of [route.a, route.b]) {
      if (!routeByCity.has(id)) routeByCity.set(id, []);
      routeByCity.get(id).push(route.a === id ? route.b : route.a);
    }
    for (let i = (this.year - 13) / 25 % 7; i < this.manuscripts.length; i += 7) {
      const work = this.manuscripts[i], source = work.copies.map(id => this.artifacts[id]).find(a => a && !a.lost && !a.loan);
      if (!source || this.year - work.year < 10) continue;
      for (const id of routeByCity.get(source.city) || []) if (this.copyManuscript(source, this.cities[id])) break;
    }
  };

  const eventCity = U.pCity;
  U.pCity = function (city) {
    const html = eventCity.call(this, city), labor = city?.labor;
    if (!city || !labor) return html;
    const names = { agriculture: 'Agricultura', mining: 'Minería', industry: 'Manufactura', trade: 'Comercio',
      services: 'Servicios', administration: 'Administración', scholarship: 'Actividad intelectual', construction: 'Construcción' };
    return html + '<details><summary>Capacidad laboral · año ' + labor.year + '</summary><p>' + PX.fmtNum(labor.workforce) +
      ' personas disponibles</p><dl>' + Object.entries(names).map(([k, n]) => '<dt>' + n + '</dt><dd>' +
      PX.fmtNum(labor[k] || 0) + '</dd>').join('') + '</dl></details>';
  };
  const artifactCard = U.pArtifact;
  U.pArtifact = function (copy) {
    const html = artifactCard.call(this, copy), record = this.sim.manuscripts?.[copy?.manuscript];
    if (!record) return html;
    const available = record.copies.filter(id => !this.sim.artifacts[id]?.lost).length;
    const owner = this.sim.factions[copy.manuscriptOwner];
    return html + '<h3>TRADICIÓN MANUSCRITA</h3><p>' + this.lp(this.sim.chars[record.author]) +
      ' · ' + record.year + ' · ' + available + ' ejemplares conservados</p><p>Propietario · ' + this.lf(owner) +
      (copy.loan ? ' · Préstamo desde ' + this.lc(this.sim.cities[copy.loan.from]) : '') + '</p>';
  };
})();
