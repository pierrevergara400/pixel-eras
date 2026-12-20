(() => {
  'use strict';
  const U = PX.UI.prototype;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const link = (k, id, label) => `<a href="#" class="lk" data-k="${k}" data-id="${id}">${esc(label)}</a>`;
  const status = { construction: 'En construcción', suspended: 'Suspendida', completed: 'Terminada', operational: 'Operativa',
    abandoned: 'Inconclusa', closed: 'Fuera de servicio', destroyed: 'En ruinas' };
  const purpose = {
    irrigation: 'Sostener la cosecha local cuando el agua y el suelo limitan el rendimiento.',
    transport: 'Reducir el coste de desplazamiento y reforzar el intercambio del corredor terrestre.',
    restoration: 'Recuperar gradualmente la fertilidad y la cobertura forestal de la región.',
    library: 'Ampliar la capacidad científica de la escuela que opera en esta sede.',
  };
  const num = new Intl.NumberFormat('es', { maximumFractionDigits: 2 });
  const coins = n => num.format(n) + ' monedas';
  const workLink = p => link('j', p.id, p.name);
  const list = items => items.length ? '<ul>' + items.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  const cards = rows => rows.length ? '<h3>GRANDES OBRAS</h3>' + list(rows.map(p => workLink(p) + ' · ' + status[p.status])) : '';
  const label = U.refLabel, ref = U.ref, focus = U.focusRef, city = U.pCity, faction = U.pFaction, card = U.observerCard;
  U.refLabel = function (r) { return r?.k === 'j' ? this.sim.greatWork(r.id)?.name || 'Obra histórica' : label.call(this, r); };
  U.ref = function (r) { return r?.k === 'j' ? link('j', r.id, r.n || this.refLabel(r)) : ref.call(this, r); };
  U.focusRef = function (r) {
    const p = r?.k === 'j' && this.sim.greatWork(r.id);
    return p ? focus.call(this, { k: 'c', id: p.city }) : focus.call(this, r);
  };
  U.pCity = function (c) { return city.call(this, c) + (c ? cards(this.sim.greatWorksAt(c.id)) : ''); };
  U.pFaction = function (f) { return faction.call(this, f) + (f ? cards(f.cities.flatMap(id => this.sim.greatWorksAt(id))) : ''); };
  U.observerCard = function (k, id) {
    const s = this.sim;
    if (k === 'z') return card.call(this, k, id) + cards((s.greatWorks?.rows || []).filter(p => p.operator === id));
    if (k !== 'j') return card.call(this, k, id);
    const p = s.greatWork(id);
    if (!p) return '<p class="muted">Obra ausente.</p>';
    const spec = PX.GreatWorks.definitions[p.type], site = s.cities[p.city], operator = s.institutionOfId?.(p.operator);
    const owner = this.lf(s.factions[p.owner]), designer = s.chars[p.location.designer];
    const target = s.cities[p.location.other], region = s.environment?.regions[p.location.region];
    const on = this.rend.workPresence?.world === s && this.rend.workPresence.id === id;
    const eventIds = new Set([...p.events, ...PX.Observer.mentions(s, { k, id }).map(e => e.id)]);
    const available = PX.GreatWorks.operating(p) && site?.alive &&
      (p.type !== 'transport' || p.roadService) && (p.type !== 'library' || spec.valid(s, p));
    const current = available ? Math.round(p.condition * 100) : 0;
    const abandonedYears = (p.abandonedYears || 0) + (p.abandonedSince == null ? 0 : s.year - p.abandonedSince);
    const stage = p.completed != null ? 'Terminada en ' + p.completed : p.progress < Math.ceil(p.required * 0.25) ? 'Preparación' :
      p.progress < Math.ceil(p.required * 0.75) ? 'Estructura principal' : 'Acabados';
    return `<div class="insp-head"><div><h2>${esc(p.name)}</h2><div class="sub">${status[p.status]} · Desde ${p.start}</div></div></div>
      <p>${purpose[p.type] || PX.GreatWorks.purpose?.[p.type] || ''}</p>
      <p>${this.lc(site)}${target ? ' ↔ ' + this.lc(target) : ''}${region ? ' · ' + link('v', region.id, s.environmentRef(region).n) : ''}</p>
      <button type="button" data-work-map="${p.id}">${on ? 'Ocultar obra en el mapa' : 'Mostrar obra en el mapa'}</button>
      <h3>CONSTRUCCIÓN Y SERVICIO</h3><p>${stage} · ${p.progress} de ${p.required} unidades de trabajo.</p>
      <p>Condición física ${Math.round(p.condition * 100)} % · Capacidad efectiva ${current} % · ${p.activeYears} años de servicio registrados.</p>
      ${abandonedYears ? `<p>Tiempo abandonada · ${abandonedYears} años.</p>` : ''}
      ${p.recoveredGrain > 0 ? `<p>Recuperación agrícola registrada · ${num.format(p.recoveredGrain)} unidades de grano.</p>` : ''}
      ${p.recoveredForest > 0 ? `<p>Restauración forestal registrada · ${num.format(p.recoveredForest * 100)} puntos porcentuales acumulados.</p>` : ''}
      ${p.completed == null ? `<p>Fecha estimada inicialmente · ${p.expected}.</p>` : ''}${p.reason && p.status !== 'operational' ? '<p class="muted">' + esc(p.reason) + '</p>' : ''}
      <h3>CUENTAS</h3><p>Presupuesto inicial ${coins(p.estimate)} · Construcción ${coins(p.paid)} · Mantenimiento ${coins(p.upkeepPaid)}.</p>
      <p>Material utilizado · ${num.format(p.material.wood)} de madera y ${num.format(p.material.metal)} de metal.</p>
      <h3>RESPONSABILIDAD</h3><p>Administración ${owner} · Operación ${operator ? link('z', operator.id, operator.name) : owner}.</p>
      <p>Fundación ${this.lp(s.chars[p.founder], true)} · Supervisión política ${this.lp(s.chars[p.overseer], true)}.</p>` +
      (designer ? '<p>Referente de la escuela · ' + this.lp(designer, true) + '.</p>' : '') +
      (p.importCost ? '<p>Materiales importados · ' + coins(p.importCost) + '.</p>' : '') +
      (p.contracts?.length ? '<h3>FINANCIACIÓN FINALISTA</h3>' + list(p.contracts.map(l =>
        esc(s.houses2?.[l.lender]?.name || 'Acreedor histórico') + ' · ' + this.lf(s.factions[l.f]) +
        ' · ' + esc(l.purpose) + ' · principal ' + coins(l.principal) + ' · amortizado ' + coins(l.paid) +
        ' · ' + esc(l.status) + (l.loss > 0 ? ' · pérdida ' + coins(l.loss) : ''))) : '') +
      (p.sponsors.length ? '<p>Tesoros pagadores · ' + p.sponsors.map(id => this.lf(s.factions[id])).join(', ') + '.</p>' : '') +
      (p.owners.length ? '<h3>CAMBIOS DE SOBERANÍA</h3>' + list(p.owners.map(o => `Año ${o.y} · ${this.lf(s.factions[o.from])} → ${this.lf(s.factions[o.to])}`)) : '') +
      (eventIds.size ? '<h3>HISTORIA DOCUMENTADA</h3>' + list([...eventIds].sort((a, b) => b - a).slice(0, 16).map(id => {
        const event = s.getEvent(id);
        return link('e', id, event ? 'Año ' + event.y + ' · ' + PX.Observer.eventText(event) : 'Acontecimiento #' + id);
      })) : '') + `<p class="small muted">Tecnología requerida · ${esc(spec.tech)}.</p>`;
  };
  const eventCard = U.pEvent;
  U.pEvent = function (id) {
    const html = eventCard.call(this, id), decision = this.sim.historyArchive?.records.get(id)?.decision;
    const p = decision?.mode === 'obra' && this.sim.greatWork(decision.project.id);
    if (!p || PX.Observer.eventState(this.sim, id) !== 'conservado') return html;
    return html + '<h3>INFRAESTRUCTURA</h3><p>' + workLink(p) + ' · Trabajo registrado ' + decision.project.work +
      ' de ' + decision.project.required + ' · Desembolso acumulado ' + coins(decision.project.paid) + '.</p>';
  };
  PX.Renderer.prototype.drawGreatWork = function (ctx, zoom) {
    const s = this.sim, p = s.greatWork(this.workPresence.id), site = p && s.cities[p.city];
    if (!site) return;
    const palette = { operational: '#80edcc', construction: '#ffcc77', suspended: '#e7ac72', abandoned: '#cf8a6e', closed: '#b7947e', destroyed: '#c8a1a1' };
    const T = PX.T, r = 10 / Math.max(1, zoom), x = (site.x + 0.5) * T, y = (site.y + 0.5) * T;
    ctx.strokeStyle = palette[p.status] || '#ffd98a'; ctx.lineWidth = Math.max(1, 2.6 / zoom);
    if (p.location.tiles?.length) {
      ctx.beginPath();
      p.location.tiles.forEach((tile, i) => {
        const xx = (tile % s.w.W + 0.5) * T, yy = (Math.floor(tile / s.w.W) + 0.5) * T;
        if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      });
      ctx.stroke();
    }
    ctx.strokeRect(x - r, y - r, 2 * r, 2 * r);
    if (this.detail !== 'fast') PX.drawWorkGlyph?.(ctx, p, x, y, r * 1.4);
  };
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-work-map]'), game = window.GAME;
    if (!button || !game?.sim) return;
    const id = +button.dataset.workMap;
    if (!game.sim.greatWork(id)) return;
    const shown = game.rend.workPresence;
    game.rend.workPresence = shown?.world === game.sim && shown.id === id ? null : { world: game.sim, id };
    if (game.rend.workPresence) game.ui.focusRef({ k: 'j', id });
    game.ui.renderInspector();
  });
})();
