(() => {
  'use strict';
  const U = PX.UI.prototype;
  const labels = { house: 'Casa mercantil', school: 'Institución educativa', bank: 'Banco urbano', museum: 'Museo',
    order: 'Orden religiosa', monastery: 'Monasterio', organization: 'Organización internacional' };
  const status = { active: 'Activa', suspended: 'Suspendida', extinct: 'Extinta' };
  const name = row => PX.Institutions.name(row.source) || row.name || labels[row.type];
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = value => PX.fmtNum(Math.round(value));
  const link = (k, id, label) => `<a href="#" class="lk" data-k="${k}" data-id="${id}">${esc(label)}</a>`;
  const list = rows => rows.length ? '<ul>' + rows.map(item => '<li>' + item + '</li>').join('') + '</ul>' : '';
  const institution = (row, label = name(row)) => link('z', row.id, label);

  function finance(ui, row) {
    const h = row.source, s = ui.sim;
    const loans = row.status === 'active' ? h.loans : [];
    return `<h3>FINANZAS Y DIRECCIÓN</h3><p>${row.status === 'active' ? 'Liquidez actual' : 'Última riqueza conservada'} ${money(h.wealth)} · Máximo observado ${money(h.peak)} monedas.</p>` +
      (loans.length ? '<h4>Crédito registrado</h4>' + list(loans.map(l => ui.lf(s.factions[l.f]) + ' · Principal ' + money(l.amt) +
        ' · Mora ' + money(l.arr || 0))) : '<p class="muted">Sin créditos abiertos registrados.</p>') +
      '<h4>Directores registrados</h4>' + list((h.heads || []).slice(-8).reverse().map(head => ui.lp(s.chars[head.id], true) +
        ' · ' + head.y0 + (head.y1 == null ? '' : '–' + head.y1))) +
      (h.into == null ? '' : '<p>Sucesora mercantil · ' + (s.institutionOf(s.houses2[h.into]) ? institution(s.institutionOf(s.houses2[h.into])) : ui.lq(s.houses2[h.into])) + '</p>');
  }
  function details(ui, row) {
    const s = ui.sim, o = row.source;
    if (row.type === 'house') return finance(ui, row);
    if (row.type === 'museum') {
      const pieces = row.status === 'active' ? (s.artifacts || []).filter(a => !a.lost && a.city === row.seat) : [];
      return '<h3>CUSTODIA DOCUMENTADA</h3><p>' + pieces.length + ' piezas conservadas actualmente en la sede.</p>' +
        list(pieces.slice(0, 24).map(a => link('a', a.id, a.name) + (s.factions[a.f] ? ' · Titular ' + ui.lf(s.factions[a.f]) : '')));
    }
    if (row.type === 'school') {
      const scholar = s.chars[o.by], works = scholar?.fig?.works || [];
      return '<h3>CONOCIMIENTO</h3>' + (works.length ? '<p>Obras registradas del fundador.</p>' + list(works.map(w => esc(w.n))) : '<p class="muted">Sin obras del fundador conservadas.</p>');
    }
    if (row.type === 'monastery') return '<h3>MANUSCRITOS</h3>' + list((o.books || []).map(book => `Año ${book.y} · ${esc(book.n)}`));
    if (row.type === 'organization') return '<h3>ESTADOS MIEMBROS</h3>' + list(o.members.map(id => ui.lf(s.factions[id])));
    if (row.type === 'order' && s.religions[o.rel]) return '<h3>AFILIACIÓN RELIGIOSA</h3><p>' + ui.lr(s.religions[o.rel]) + '</p>';
    return '';
  }
  const base = U.observerCard;
  U.observerCard = function (k, id) {
    if (k !== 'z') return base.call(this, k, id);
    const s = this.sim, row = s.institutionOfId(id);
    if (!row) return '<p class="muted">Identidad institucional ausente.</p>';
    const o = row.source, city = s.cities[row.seat], founder = s.chars[o.by ?? o.founder];
    const native = row.type === 'house' ? { k: 'q', id: o.id } : row.type === 'monastery' ? { k: 'm', id: o.id } : null;
    const foundation = o.y ?? o.y0, events = [...PX.Observer.mentions(s, { k, id }), ...(native ? PX.Observer.mentions(s, native) : [])]
      .map(e => e.id).concat(row.events);
    const branches = row.type === 'house' && row.status === 'active' ? [...new Set(o.branches)].filter(id => s.cities[id]?.alive && id !== row.seat) : [];
    const on = this.rend.institutionPresence?.world === s && this.rend.institutionPresence.id === id;
    const level = s.institutionActive(row.type) ? (row.type === 'house' ? 3 : Math.max(2, PX.Institutions.levels[row.type])) : PX.Institutions.levels[row.type];
    return `<h2>${esc(name(row))}</h2><p class="muted">${labels[row.type]} · ${status[row.status]} · Autonomía ${level}</p>
      <p>Fundación ${foundation == null ? 'sin fecha conocida' : 'en ' + foundation} · ${founder ? this.lp(founder, true) : 'fundador desconocido'}</p>
      <p>Sede ${city ? this.lc(city) : o.isl != null && s.geo?.[o.isl] ? link('g', o.isl, s.geo[o.isl].name) : 'sin ciudad registrada'}
      ${city && s.factions[city.faction] ? ' · Soberanía ' + this.lf(s.factions[city.faction]) : ''}</p>` +
      (row.end != null ? `<p>Cierre en ${row.end}${row.reason ? ' · ' + esc(row.reason) : ''}</p>` : '') +
      (city || Number.isFinite(o.x) ? `<button type="button" data-institution-map="${id}">${on ? 'Ocultar presencia en el mapa' : 'Mostrar presencia en el mapa'}</button>` : '') +
      (branches.length ? '<h3>SUCURSALES</h3>' + list(branches.map(id => this.lc(s.cities[id]))) : '') +
      (row.seats.length ? '<h3>CAMBIOS DE SEDE</h3>' + list(row.seats.map(item => `Año ${item.y} · ${this.lc(s.cities[item.from])} → ${this.lc(s.cities[item.to])} · ${esc(item.reason)}`)) : '') +
      (row.changes.length ? '<h3>CAMBIOS DE SOBERANÍA OBSERVADOS</h3>' + list(row.changes.map(item => `Año ${item.y} · ${this.lf(s.factions[item.from])} → ${this.lf(s.factions[item.to])}`)) : '') +
      (row.goal ? `<h3>OBJETIVO INSTITUCIONAL</h3><p>Mantener liquidez · ${esc(row.goal.motivation)} · Año ${row.goal.start}–${row.goal.until}.</p>
        <p>Reserva objetivo ${money(row.goal.reserve)} monedas · Saldo al inicio ${money(row.goal.initial)} monedas.</p>` : '') +
      details(this, row) + (events.length ? '<h3>ACONTECIMIENTOS VINCULADOS</h3>' + list([...new Set(events)].sort((a, b) => b - a).slice(0, 12).map(id => {
        const e = s.getEvent(id);
        return link('e', id, e ? `Año ${e.y} · ${PX.Observer.eventText(e).slice(0, 160)}` : `Acontecimiento #${id} · registro ausente`);
      })) : '');
  };
  const ref = U.ref, label = U.refLabel, focus = U.focusRef;
  U.ref = function (part) { return part?.k === 'z' ? link('z', part.id, part.n || this.refLabel(part)) : ref.call(this, part); };
  U.refLabel = function (r) { const row = r?.k === 'z' && this.sim.institutionOfId(r.id); return row ? name(row) : label.call(this, r); };
  U.focusRef = function (r) {
    const row = r?.k === 'z' && this.sim.institutionOfId(r.id);
    if (!row) return focus.call(this, r);
    if (row.seat != null) return focus.call(this, { k: 'c', id: row.seat });
    if (Number.isFinite(row.source.x) && Number.isFinite(row.source.y)) this.rend.focusTile(row.source.x, row.source.y, 2);
  };
  const eventCard = U.pEvent;
  U.pEvent = function (id) {
    const html = eventCard.call(this, id);
    const entry = this.sim.historyArchive?.records.get(id), decision = entry?.decision?.institution;
    if (!decision || PX.Observer.eventState(this.sim, id) !== 'conservado') return html;
    const row = this.sim.institutionOfId(entry.primary.find(actor => actor.k === 'z')?.id);
    if (!row) return html;
    const project = decision.project == null ? '' : this.refLink({ k: 'n', id: decision.state * 1000000 + decision.project });
    const summary = decision.type === 'credit' ? `${esc(decision.reason)} · ${money(decision.amount)} monedas solicitadas.` :
      decision.cost != null ? `Gasto documentado de ${money(decision.cost)} monedas.` : '';
    return html + '<h3>DECISIÓN INSTITUCIONAL</h3><p>' + institution(row) + (summary ? ' · ' + summary : '') +
      (project ? ' · ' + project : '') + '</p>';
  };
  const pCity = U.pCity, pFaction = U.pFaction;
  U.pCity = function (city) {
    const html = pCity.call(this, city), rows = city ? this.sim.institutionsAt(city.id) : [];
    return rows.length ? html + '<h3>INSTITUCIONES</h3>' + list(rows.map(row => institution(row) + ' · ' + status[row.status])) : html;
  };
  U.pFaction = function (f) {
    const html = pFaction.call(this, f);
    if (!f || !this.sim.institutions) return html;
    const rows = [...new Set(f.cities.flatMap(id => this.sim.institutionsAt(id)))].filter(row => row.status === 'active');
    return rows.length ? html + '<h3>INSTITUCIONES CON SEDE EN EL ESTADO</h3>' + list(rows.slice(0, 24).map(row => institution(row))) : html;
  };
  PX.Renderer.prototype.drawInstitutionPresence = function (ctx, scale) {
    const s = this.sim, row = s.institutionOfId(this.institutionPresence.id);
    if (!row) return;
    const { source } = row, T = PX.T;
    const seat = s.cities[row.seat] || source;
    if (!Number.isFinite(seat.x) || !Number.isFinite(seat.y)) return;
    const branches = row.type === 'house' && row.status === 'active' ? new Set(source.branches) : new Set();
    ctx.save();
    ctx.strokeStyle = '#74e5d4'; ctx.lineWidth = scale * 1.5; ctx.setLineDash([scale * 4, scale * 3]);
    if (branches.size > 1) for (const route of s.routes) {
      if (route.blocked || route.dead || !branches.has(route.a) || !branches.has(route.b) || !route.track?.xs.length) continue;
      ctx.beginPath();
      for (let i = 0; i < route.track.xs.length; i++) {
        const x = (route.track.xs[i] + 0.5) * T, y = (route.track.ys[i] + 0.5) * T;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    function marker(city, color, size) {
      const x = (city.x + 0.5) * T, y = (city.y + 0.5) * T, r = size * scale;
      ctx.strokeStyle = '#101a26'; ctx.lineWidth = scale * 4;
      ctx.strokeRect(x - r, y - r, r * 2, r * 2);
      ctx.strokeStyle = color; ctx.lineWidth = scale * 2;
      ctx.strokeRect(x - r, y - r, r * 2, r * 2);
    }
    for (const id of branches) if (id !== row.seat && s.cities[id]?.alive) marker(s.cities[id], '#74e5d4', 5);
    marker(seat, '#ffd98a', 8);
    ctx.restore();
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-institution-map]');
    if (!button || !window.GAME?.sim) return;
    const game = window.GAME, id = +button.dataset.institutionMap, row = game.sim.institutionOfId(id);
    if (!row) return;
    const previous = game.rend.institutionPresence;
    game.rend.institutionPresence = previous?.world === game.sim && previous.id === id ? null : { world: game.sim, id };
    if (game.rend.institutionPresence) game.ui.focusRef({ k: 'z', id });
    game.ui.renderInspector();
  });
})();
