(() => {
  'use strict';
  const U = PX.UI.prototype;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const link = (k, id, label) => '<a href="#" class="lk" data-k="' + k + '" data-id="' + id + '">' + esc(label) + '</a>';
  const list = items => items.length ? '<ul>' + items.map(item => '<li>' + item + '</li>').join('') + '</ul>' : '';
  const card = U.observerCard, originalRef = U.ref, label = U.refLabel, focus = U.focusRef;
  const cityCard = U.pCity, eventCard = U.pEvent;
  U.refLabel = function (r) { return r?.k === 'b' ? this.sim.legendOf(r.id)?.name : label.call(this, r); };
  U.ref = function (r) { return r?.k === 'b' ? link('b', r.id, r.n || this.refLabel(r)) : originalRef.call(this, r); };
  U.focusRef = function (r) {
    const legend = r?.k === 'b' && this.sim.legendOf(r.id);
    return focus.call(this, legend ? { k: 'c', id: legend.city } : r);
  };
  U.pCity = function (c) {
    const legends = c ? this.sim.legendsAt(c.id) : [];
    return cityCard.call(this, c) + (legends.length ? '<h3>MITOS Y LEYENDAS</h3>' + list(legends.map(row => this.ref(this.sim.legendRef(row)))) : '');
  };
  U.pEvent = function (id) {
    const row = this.sim.legendOf(this.sim.getEvent(id)?.legendId);
    return eventCard.call(this, id) + (row ? '<p>' + this.ref(this.sim.legendRef(row)) + '</p>' : '');
  };
  U.observerCard = function (k, id) {
    if (k !== 'b') return card.call(this, k, id);
    const sim = this.sim, row = sim.legendOf(id);
    if (!row) return '<p class="muted">La tradición no se conserva.</p>';
    const fact = row.facts, source = sim.cities[row.city];
    const ruler = row.family === 'emperor' ? sim.chars[row.subject] : null;
    const outcome = ruler?.emperor;
    const legacy = outcome?.ended ? '<h3>DESENLACE REGISTRADO</h3><p>Año ' + outcome.endY + ' · ' +
      esc(outcome.text || outcome.ended) + '</p>' : '';
    const tiers = row.tiers?.length ? '<h3>RECONOCIMIENTOS</h3>' + list(row.tiers.map(t => esc(t.name) + ' � a�o ' + t.year)) : '';
    const claim = row.outcome ? '<h3>DESENLACE DE LA PRETENSI�N</h3><p>' + esc(row.outcome.result) + ' � a�o ' + row.outcome.year + '</p>' : '';
    const prophecy = (sim.ghostProphs || []).find(p => p.sourceEvent === row.event);
    const prediction = prophecy ? '<h3>PROFEC�A</h3><p>' + esc(prophecy.t) + ' � ' + esc(prophecy.result ?? 'pendiente') +
      ' � plazo hasta ' + prophecy.deadline + '.</p>' : '';
    const evidence = [...new Set([row.event, ...row.evidence])].sort((a, b) => a - b);
    return '<h2>' + esc(row.name) + '</h2><p>' + esc(row.nature === 'sobrenatural' ? 'Fenómeno sobrenatural confirmado' : 'Hazaña histórica comprobada') +
      ' · ' + esc(row.state) + '</p><p>' + this.lc(source) + ' · ' + esc(!source.alive ? source.merged != null ? 'Sede absorbida' : 'Sede desaparecida' : 'Sede habitada') +
      '</p><p>Origen ' + row.origin + ' · Reconocimiento ' + row.recognized + ' · ' +
      (row.documented == null ? 'primera documentación desconocida' : 'primera documentación ' + row.documented) + '.</p><h3>EVIDENCIAS DEL MOTOR</h3><p>' +
      esc(fact.reason) + (fact.years == null ? '' : ' ' + fact.years + (fact.project == null ? ' años de identidad urbana.' : ' años de servicio verificado.')) + '</p>' +
      list(evidence.map(eventId => { const event = sim.getEvent(eventId); return link('e', eventId, event?.parts ? 'Año ' + event.y + ' · ' + PX.Observer.eventText(event) : 'Evidencia #' + eventId + ' · ' + PX.Observer.eventState(sim, eventId)); })) +
      list([...new Map(row.participants.map(ref => [PX.Observer.keyOf(ref), ref])).values()].map(ref => this.refLink(ref)).filter(Boolean)) +
      legacy + tiers + claim + prediction + '<h3>VERSIONES CULTURALES</h3>' + list(row.versions.map(v => this.refLink({ k: 'u', id: v.culture }) + ' · ' + this.lc(sim.cities[v.city]) +
        ' · año ' + v.since + ' · ' + esc(v.stance) +
        (v.epithet ? ' · ' + esc(v.epithet.name) : '') +
        (v.via ? ' · ' + esc(v.via.kind || 'Ruta') + ' desde ' + this.lc(sim.cities[v.via.from]) : '') +
        (v.document != null ? ' · Documentada en ' + v.document : ' · Oral') +
        (v.forgotten != null ? ' · Olvidada en ' + v.forgotten : v.recovered != null ? ' · Recuperada en ' + v.recovered : '')));
  };
})();
