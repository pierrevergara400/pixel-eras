(() => {
  'use strict';
  const U = PX.UI.prototype, NS = PX.NationalStrategy;
  const escape = value => String(value ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const names = { survival: 'Seguridad y consolidación', recovery: 'Recuperación territorial', trade: 'Diversificación económica', science: 'Patrocinio científico', maritime: 'Proyección marítima', development: 'Desarrollo económico', religion: 'Pacificación religiosa', reform: 'Reforma institucional', restoration: 'Restauración constitucional' };
  const statuses = { active: 'Activo', suspended: 'Suspendido', abandoned: 'Abandonado', completed: 'Completado', failed: 'Fracasado' };
  const projectNumber = (state, goal) => state * 1000000 + goal;
  const pvalue = n => typeof n === 'number' ? new Intl.NumberFormat('es', { maximumFractionDigits: 3 }).format(n) : n ?? 'desconocido';
  const eventLink = (id, label = 'Acontecimiento #' + id) => `<a href="#" class="lk" data-k="e" data-id="${id}">${escape(label)}</a>`;
  const projectLink = (state, goal, label) => `<a href="#" class="lk" data-k="n" data-id="${projectNumber(state, goal)}">${escape(label)}</a>`;
  function lookup(ui, id) {
    const state = Math.floor(id / 1000000), goal = id % 1000000, info = ui.sim.strategyOf(state);
    return { state, plan: info?.plans.find(p => p.id === goal) || info?.past.find(p => p.id === goal) };
  }
  function operations(ui, rows) {
    if (!rows?.length) return '<p class="muted">Sin operación documentada para este proyecto.</p>';
    return '<ul>' + rows.slice().reverse().map(row => '<li>Año ' + row.year + ' · ' +
      escape(row.result || row.reason || row.operation) + (row.event != null ? ' · ' + eventLink(row.event) : '') + '</li>').join('') + '</ul>';
  }
  function project(ui, f, plan) {
    const target = ui.sim.factions[plan.target], city = ui.sim.cities[plan.city], sponsor = ui.sim.chars[plan.sponsor];
    return `<h4>${escape(statuses[plan.status] || plan.status)} · ${projectLink(f.id, plan.id, names[plan.family])}</h4>
      <p>Año ${plan.start}${plan.deadline ? '–' + plan.deadline : ''}${sponsor ? ' · Impulsado por ' + ui.lp(sponsor, true) : ''}</p>
      <p>${escape(plan.reason)}${target ? ' · ' + ui.lf(target) : ''}${city ? ' · ' + ui.lc(city) : ''}</p>`
      + operations(ui, plan.operations);
  }
  const faction = U.pFaction;
  U.pFaction = function (f) {
    const html = faction.call(this, f);
    const mode = this.sim.strategyMode(), state = f && this.sim.strategyOf(f.id);
    if (!f || mode === 'off' && !state) return html;
    const main = state?.plans[0];
    const banner = mode === 'shadow' ? '<p class="muted">Modo sombra. Los proyectos representan recomendaciones sin aplicación.</p>' :
      mode === 'off' ? '<p class="muted">La planificación está desactivada para este mundo.</p>' : '';
    const facts = state?.review;
    const terms = state?.review?.proposals || [];
    return html + '<h3>PROYECTOS NACIONALES</h3>' + banner +
      (state?.doctrine ? '<p>Doctrina · ' + escape(NS.doctrines[state.doctrine.family]) + ' · desde el año ' + state.doctrine.since + '</p>' : '') +
      (state?.interests?.length ? '<p class="small muted">Intereses estructurales · ' + state.interests.map(escape).join(' · ') + '</p>' : '') +
      (main ? project(this, f, main) : '<p class="muted">Sin proyecto principal registrado.</p>') +
      (state?.plans.length > 1 ? '<details data-history-detail="national-secondary"><summary>Objetivos secundarios</summary>' +
        state.plans.slice(1).map(item => project(this, f, item)).join('') + '</details>' : '') +
      (facts ? `<details data-history-detail="national-observer"><summary>Vista del observador · revisión del año ${facts.year}</summary>
        <p>Reservas ${pvalue(facts.reserves)} · deuda ${pvalue(facts.debt)} · guerras ${facts.wars} · concentración de rutas ${pvalue(facts.partnerShare)}.</p>
        <p class="muted">La fuerza del vecino es una estimación tomada durante la revisión.</p>
        <ul>${terms.map(p => '<li>' + escape(names[p.family]) + ' · utilidad ' + pvalue(p.adjusted) + ' · coste normalizado ' + pvalue(p.expectedCost) + ' · riesgo ' + pvalue(p.expectedRisk) + '</li>').join('')}</ul></details>` : '') +
      (state?.past.length ? '<details data-history-detail="national-past"><summary>Proyectos anteriores</summary>' + state.past.slice().reverse().map(item => project(this, f, item)).join('') + '</details>' : '');
  };
  const card = U.observerCard;
  U.observerCard = function (k, id) {
    if (k !== 'n') return card.call(this, k, id);
    const { state, plan } = lookup(this, id), f = this.sim.factions[state];
    return f ? '<h2>Proyecto nacional #' + (id % 1000000) + '</h2><p>' + this.lf(f) + '</p>' +
      (plan ? project(this, f, plan) : '<p class="muted">El resumen del proyecto dejó de conservarse.</p>') : '<p class="muted">El Estado citado está ausente.</p>';
  };
  const follow = U.canFollow;
  U.canFollow = function (r) { return r?.k === 'n' ? !!lookup(this, r.id).plan : follow.call(this, r); };
  const followHit = U.followHit;
  U.followHit = function (e) {
    if (this.observerNotifications !== 'off' && (this.observerNotifications !== 'quiet' || e.imp >= 3)) {
      const operation = this.sim.historyArchive?.records.get(e.id)?.decision?.strategy;
      if (operation) {
        const id = projectNumber(operation.state, operation.goal);
        if (this.follow.has('n:' + id)) return { k: 'n', id };
      }
    }
    return followHit.call(this, e);
  };
  const label = U.refLabel, link = U.refLink, event = U.pEvent;
  U.refLabel = function (r) { return r?.k === 'n' ? 'Proyecto nacional #' + (r.id % 1000000) : label.call(this, r); };
  U.refLink = function (r) { return r.k === 'n' ? projectLink(Math.floor(r.id / 1000000), r.id % 1000000, this.refLabel(r)) : link.call(this, r); };
  U.pEvent = function (id) {
    const html = event.call(this, id), decision = this.sim.historyArchive?.records.get(id)?.decision?.strategy;
    return decision && !this.sim.getEvent(id)?.retracted ? html + '<h3>DECISIÓN ESTRATÉGICA</h3><p>' +
      projectLink(decision.state, decision.goal, names[decision.family]) + ' · ' + escape(decision.veto || decision.reason) + '</p><p>' +
      (decision.operation === 'trade' ? 'Puntuación de ruta' : 'Probabilidad') + ' ' + pvalue(decision.before) + ' → ' + pvalue(decision.after) +
      (decision.changed ? ' · la tirada cruzó un umbral distinto' : '') + '</p>' : html;
  };
})();
