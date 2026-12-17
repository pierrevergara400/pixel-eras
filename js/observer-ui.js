(() => {
  'use strict';
  const O = PX.Observer, U = PX.UI.prototype;
  const $ = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const link = (k, id, label) => `<a href="#" class="lk" data-k="${esc(k)}" data-id="${id}">${esc(label)}</a>`;
  const empty = text => '<p class="muted">' + esc(text) + '</p>';
  const list = rows => rows.length ? '<ul class="observer-list">' + rows.map(row => '<li>' + row + '</li>').join('') + '</ul>' : '';
  const number = val => val === '' || val == null ? undefined : Number(val);
  const option = (value, text, selected) => `<option value="${esc(value)}"${value === selected ? ' selected' : ''}>${esc(text)}</option>`;
  const range = (label, name, value) => `<label>${label} <input type="number" name="${name}" value="${esc(value)}" min="0"></label>`;
  const pages = (action, total, page, size, channel = '') => {
    const count = Math.ceil(total / size);
    if (count < 2) return '';
    return `<nav class="observer-pages" aria-label="Paginación"><button data-ob="${action}" data-value="${page - 1}" data-channel="${channel}"${page ? '' : ' disabled'}>Anterior</button>
      <span>${page + 1} / ${count}</span><button data-ob="${action}" data-value="${page + 1}" data-channel="${channel}"${page + 1 >= count ? ' disabled' : ''}>Siguiente</button></nav>`;
  };
  const ref = (ui, k, id) => {
    const item = O.get(ui.sim, k, id);
    if (!item) return link(k, id, 'Referencia ausente #' + id);
    const row = O.describe(ui.sim, k, item);
    return link(k === 'l' ? 'u' : k === 'treaty' ? 'w' : k, id, row.label || O.names[k] + ' #' + id);
  };
  const event = (ui, e, status) => link('e', e?.id ?? status.id, e && e.parts
    ? `Año ${e.y} · ${O.eventText(e).slice(0, 190)}` : `#${status.id} · ${status.status}`);
  const uiState = ui => ui.observer ||= { atlas: { k: 'e', page: 0 }, causal: new Map() };
  const preferenceKey = sim => 'px-observer-1/' + [sim.scKey, sim.w.sizeKey, sim.w.seed].join('/');
  const favoriteKinds = new Set(['f', 'c', 'p', 'h', 'u', 'r', 'm', 'z', 'v', 'j', 'b', 'i', 'a', 'w', 'e']);
  const atlasSections = { catalog: 'Enciclopedia', stories: 'Descubrir', pantheon: 'Panteón', records: 'Récords' };

  function atlasButton(ui, bar) {
    if (bar.querySelector('[data-cat="observer"]')) return;
    const button = document.createElement('button');
    button.dataset.cat = 'observer';
    button.textContent = 'Archivo histórico';
    button.onclick = () => {
      ui.atlasCat = 'observer';
      bar.querySelectorAll('[data-cat]').forEach(b => b.classList.toggle('on', b === button));
      ui.atlasKey = '';
      ui.renderAtlas();
    };
    bar.prepend(button);
  }
  const buildAtlas = U.buildAtlas;
  U.buildAtlas = function () { buildAtlas.call(this); atlasButton(this, $('atlas-bar')); };
  const renderAtlas = U.renderAtlas;
  U.renderAtlas = function () {
    const bar = $('atlas-bar');
    atlasButton(this, bar);
    const active = this.atlasCat === 'observer';
    const quick = bar.querySelector('.atlas-q');
    if (quick) quick.hidden = active;
    if (!active) return renderAtlas.call(this);
    const a = uiState(this).atlas, panel = $('atlas-list'), s = this.sim;
    const stamp = [Math.floor(s.year / 10), s.mythology?.rows.length, JSON.stringify(a)].join('/');
    if (panel.dataset.observerStamp === stamp && panel.querySelector('[data-ob-form="atlas"]')) return;
    panel.dataset.observerStamp = stamp;
    const navigation = '<nav class="observer-pages" aria-label="Secciones del archivo">' +
      Object.entries(atlasSections).map(([k, n]) => `<button data-ob="atlas-section" data-value="${k}" aria-pressed="${(a.section || 'catalog') === k}">${n}</button>`).join('') + '</nav>';
    if (a.section && a.section !== 'catalog') {
      panel.innerHTML = navigation + atlasCollection(this, a);
      return;
    }
    const historical = a.k === 'e';
    const form = `<form class="observer-form" data-ob-form="atlas">
      <label>Tipo <select name="k">${Object.entries(O.names).map(([k, n]) => option(k, n, a.k)).join('')}</select></label>
      <label>Nombre o texto <input name="q" value="${esc(a.q)}" type="search"></label>
      ${range('Desde', 'from', a.from)}${range('Hasta', 'to', a.to)}
      ${historical ? `<label>Tipo de hecho <select name="type">${option('', 'Todos', a.type)}${Object.keys(PX.TYPE_ICO).map(type => option(type, type, a.type)).join('')}</select></label>
      <label>Rareza <select name="rare">${['', 'raro', 'excepcional', 'legendario', 'mitico'].map(x => option(x, x || 'Todas', a.rare)).join('')}</select></label>${range('Importancia mínima', 'importance', a.importance)}` :
      `<label>Estado <select name="status">${['', 'activo', 'histórico', 'absorbida', 'abandonada', 'perdido', 'desconocido'].map(x => option(x, x || 'Todos', a.status)).join('')}</select></label>`}
      <button type="submit">Buscar</button>
      ${historical ? '' : `<details><summary>Filtrar por referencias</summary>${range('Cultura (ID)', 'culture', a.culture)}${range('Religión (ID)', 'religion', a.religion)}${range('Dinastía (ID)', 'house', a.house)}${range('Región (ID)', 'region', a.region)}</details>`}
      </form>`;
    const result = O.search(s, a);
    panel.innerHTML = navigation + form + `<p class="muted small" aria-live="polite">${result.total} resultados${result.unknownDates ? ' · ' + result.unknownDates + ' sin fecha fiable para el intervalo' : ''}.</p>`
      + (result.rows.length ? list(result.rows.map(row => ref(this, row.k, row.id) +
        `<span class="muted small"> · ${esc(row.first ?? 'fecha desconocida')}${row.last != null && row.last !== row.first ? '–' + row.last : ''} · ${esc(row.status)}</span>`))
        : empty('No hay registros que coincidan con estos filtros.')) + pages('atlas-page', result.total, a.page, 20);
  };
  function atlasCollection(ui, a) {
    const s = ui.sim;
    if (a.section === 'records') return '<p class="muted">Máximos observados en los registros disponibles.</p>' +
      list(O.records(s).map(row => `<b>${esc(row.name)}</b> · ${PX.fmtNum(row.value)} ${esc(row.unit)}<br>${ref(ui, row.ref.k, row.ref.id)}
        · ${row.from ?? 'fecha desconocida'}–${row.to ?? 'fecha desconocida'}<br><small>${esc(row.source)}</small>`));
    if (a.section === 'pantheon') {
      const category = a.category || 'fame', rows = O.pantheon(s, category, a.from, a.to);
      return `<form class="observer-form" data-ob-form="pantheon"><label>Categoría <select name="category">${Object.entries(O.categories).map(([k, n]) => option(k, n, category)).join('')}</select></label>
        ${range('Desde', 'from', a.from)}${range('Hasta', 'to', a.to)}<button>Consultar</button></form>`
        + '<p class="muted">Cada categoría conserva su propia unidad. La influencia religiosa y otros legados carecen de cobertura sistemática.</p>'
        + (list(rows.slice(a.page * 20, (a.page + 1) * 20).map(row => ref(ui, 'p', row.id) + ' · ' + PX.fmtNum(row.value) +
          (row.sources.length ? '<br>' + row.sources.map(r => ref(ui, r.k, r.id)).join(' · ') : ''))) || empty('No se encontró evidencia para esta categoría y período.'))
        + pages('atlas-page', rows.length, a.page, 20);
    }
    const hidden = new Set(a.dismissed || []);
    const stories = O.recommend(s, hidden);
    return '<p class="muted">Historias sugeridas por rareza, importancia y relaciones registradas.</p>'
      + (list(stories.map(row => `<b>${esc(row.category)}</b><br>${event(ui, s.getEvent(row.id))}<div class="observer-story-actions">
        <button data-ob="follow-story" data-value="${row.id}" type="button">${ui.follow.has('e:' + row.id) ? 'Dejar de seguir' : 'Seguir episodio'}</button>
        <button data-ob="dismiss-story" data-value="${row.id}" type="button">Siguiente sugerencia</button></div>`))
        || empty('Todavía no hay otra historia destacada entre los registros disponibles.'));
  }
  const search = U.runSearch;
  U.runSearch = function (query) {
    if (!this.sim || query.trim().length < 2) return search.call(this, query);
    this.searchRes = O.lookup(this.sim, query).map(row => ({ k: row.k === 'l' ? 'u' : row.k === 'treaty' ? 'w' : row.k,
      id: row.id, n: row.label.slice(0, 145), sub: row.first, kind: O.names[row.k] }));
    this.searchSel = 0;
    $('search-res').innerHTML = this.searchRes.length ? this.searchRes.map((row, i) => `<div class="sres${i ? '' : ' sel'}" data-i="${i}"><span class="kind">${esc(row.kind)}</span><span class="grow">${esc(row.n)}</span><span class="muted small">${esc(row.sub)}</span></div>`).join('') : empty('Sin resultados.');
  };
  const paintSearch = U.paintSearch;
  U.paintSearch = function () {
    if (!this.searchRes[0]?.kind) return paintSearch.call(this);
    const rows = [...$('search-res').querySelectorAll('.sres')];
    rows.forEach((row, i) => row.classList.toggle('sel', i === this.searchSel));
    rows[this.searchSel]?.scrollIntoView({ block: 'nearest' });
  };

  U.observerCard = function (k, id) {
    const s = this.sim, item = O.get(s, k, id);
    if (!item) return empty('La referencia no se conserva en la partida.');
    if (k === 'i') return `<h2>${esc(s.tname(item))}</h2><p>Registrado en el año ${item.y0 ?? 'desconocido'}.</p>`
      + (item.seat >= 0 ? '<p>Sede · ' + ref(this, 'c', item.seat) + '</p>' : empty('Sede desconocida.'))
      + '<h3>POSESIÓN REGISTRADA</h3>' + (list((item.hist || []).slice(-30).map(x => `Año ${x.y} · ${x.f >= 0 ? ref(this, 'f', x.f) : 'sin titular registrado'}`)) || empty('Sin sucesión registrada.'));
    if (k === 'myth') {
      const source = s.getEvent(item.ev);
      return `<h2>Relato de ${esc(item.k)}</h2><p>Año ${item.y} · Tradición registrada</p>` +
        (source ? event(this, source, { id: item.ev, status: O.eventState(s, item.ev) }) : empty('El acontecimiento citado no se conserva.')) +
        list((item.versions || []).map(v => esc(v.who + ' · año ' + v.y + ' · ' + v.txt))) +
        (item.revealed != null ? '<p>Versión revelada · ' + esc(item.real) + '</p>' : '') +
        '<details data-history-detail="myth-observer"><summary>Vista omnisciente</summary>' + esc(item.real || 'Relato interno desconocido.') + '</details>';
    }
    return empty('La ficha de esta referencia no está disponible.');
  };
  const inspect = U.renderInspector;
  U.renderInspector = function () {
    const r = this.cur, s = this.sim;
    if (r && s && !['e', 't'].includes(r.k) && (O.names[r.k] || r.k === 'm') && !O.get(s, r.k, r.id)) {
      $('tab-inspector').innerHTML = this.navBar() + empty('La referencia no se conserva en la partida.');
      return;
    }
    return inspect.call(this);
  };
  const renderRef = U.ref;
  U.ref = function (part) {
    if (part?.k && this.sim && O.names[part.k] && !O.get(this.sim, part.k, part.id)) {
      return link(part.k, part.id, part.n || 'Referencia ausente #' + part.id);
    }
    return renderRef.call(this, part);
  };
  const safeFocus = U.focusRef;
  U.focusRef = function (r) {
    if (!r || !this.sim || r.k !== 't' && O.names[r.k] && !O.get(this.sim, r.k, r.id)) return;
    if (r.k === 'g' || r.k === 'a' || r.k === 'm' || r.k === 'i') {
      const item = O.get(this.sim, r.k, r.id);
      const city = this.sim.cities[item?.city ?? item?.seat ?? item?.from];
      const place = item?.lost ? { x: item.tx, y: item.ty } : city || item;
      if (Number.isFinite(place?.x) && Number.isFinite(place?.y)) this.rend.focusTile(place.x, place.y, 2);
      return;
    }
    return safeFocus.call(this, r);
  };
  const faction = U.pFaction;
  U.pFaction = function (f) {
    const original = faction.call(this, f);
    if (!f || f.alive) return original;
    const s = this.sim, mentions = O.mentions(s, { k: 'f', id: f.id });
    const foundation = mentions.filter(e => e.y === f.founded && e.type === 'fundacion' && e.parts.some(p => p?.k === 'f' && p.id === f.id));
    const names = [...(O.indexed(s).aliases.get('f:' + f.id) || [])].filter(n => n !== f.name);
    const successors = new Set((s.unions || []).filter(u => u.lose === f.id).map(u => u.keep));
    if (f.merged != null) successors.add(f.merged);
    const references = mentions.filter(e => e.type === 'guerra' || e.type === 'politica').slice(-12).reverse();
    return original + '<h3>ESTADO DESAPARECIDO</h3>' + `<p>Año de fundación ${f.founded ?? 'desconocido'} · desaparición ${f.died ?? 'sin fecha'}</p>` +
      (list(foundation.slice(0, 6).map(e => event(this, e))) || empty('La crónica conservada carece de una entrada de fundación asociada.')) +
      (f.rulers.length ? '<p>Primer gobernante registrado · ' + ref(this, 'p', f.rulers[0]) + '</p>' : empty('Fundador desconocido.')) +
      (names.length ? '<p>Nombres citados · ' + names.slice(0, 12).map(esc).join(' · ') + '</p>' : '') +
      (successors.size ? '<p>Integración política o territorial documentada</p>' + list([...successors].map(id => ref(this, 'f', id))) : empty('Sucesor político o territorial desconocido.')) +
      '<p class="muted">Sucesión cultural y dinástica sin vínculo verificado en esta ficha.</p>' + list(references.map(e => event(this, e)));
  };
  function places(ui, k, id) {
    const data = O.place(ui.sim, k, id);
    const events = rows => list(rows.slice(0, 12).map(e => event(ui, e)));
    return '<h3>HISTORIA DEL LUGAR</h3><p class="small">Registros que citan esta referencia</p>' +
      (events(data.exact.slice().reverse()) || empty('No se conserva una entrada con esta referencia exacta.')) +
      (data.exactCities.length ? '<p>Asentamientos en la casilla · ' + data.exactCities.map(cid => ref(ui, 'c', cid)).join(' · ') + '</p>' : '') +
      `<details data-history-detail="places-near"><summary>Contexto de asentamientos en ${data.radius} casillas del punto</summary>` +
      (events(data.nearby) || empty('No hay acontecimientos conservados de los asentamientos consultados.')) + '</details>';
  }
  for (const [method, k] of [['pCity', 'c'], ['pGeo', 'g'], ['pTile', 't']]) {
    const previous = U[method];
    U[method] = function (value) {
      const id = typeof value === 'number' ? value : value?.id;
      return previous.call(this, value) + (id == null ? '' : places(this, k, id));
    };
  }
  const artifact = U.pArtifact;
  U.pArtifact = function (a) {
    const original = artifact.call(this, a);
    return a ? original + '<h3>PROCEDENCIA DOCUMENTADA</h3>' + (list(O.mentions(this.sim, { k: 'a', id: a.id }).slice(-20).map(e => event(this, e)))
      || empty('El historial del objeto carece de una entrada conservada que pueda abrirse.')) : original;
  };

  U.observerRelations = function (id) {
    const state = uiState(this), initial = state.causal.get(id) || {};
    const constrol = `<form class="observer-form" data-ob-form="causal" data-id="${id}">
      ${range('Desde', 'from', initial.from)}${range('Hasta', 'to', initial.to)}
      <label>Entidad (tipo:ID) <input name="entity" value="${esc(initial.entity)}" placeholder="c:12"></label>
      <label>Relación <select name="direction">${[['', 'Ambas'], ['causes', 'Causas'], ['effects', 'Consecuencias']].map(([k, n]) => option(k, n, initial.direction)).join('')}</select></label>
      <button type="submit">Filtrar</button><button type="button" data-ob="episode" data-value="${id}">Exportar episodio</button>
      </form>`;
    const rows = (direction, title) => {
      const page = initial[direction] || 0;
      const report = O.relations(this.sim, id, { ...initial, direction, page });
      return `<h4>${title} · ${report.total}</h4>` +
        (list(report.rows.map(row => event(this, row.status === 'conservado' ? this.sim.getEvent(row.id) : null, row))) || empty('No hay vínculos confirmados en esta consulta.')) +
        (report.gaps ? empty(report.gaps + ' referencias ausentes, retiradas o sin confirmar.') : '') + pages('causal-page', report.total, page, 10, direction);
    };
    return '<div class="observer-relations">' + constrol +
      (initial.direction !== 'effects' ? rows('causes', 'Causas verificadas') : '') +
      (initial.direction !== 'causes' ? rows('effects', 'Consecuencias posteriores verificadas') : '') + '</div>';
  };
  function submit(ui, form) {
    const values = Object.fromEntries(new FormData(form));
    for (const k of ['from', 'to', 'importance', 'culture', 'religion', 'house', 'region']) if (k in values) values[k] = number(values[k]);
    const state = uiState(ui);
    if (form.dataset.obForm === 'atlas') {
      if (state.atlas.k !== values.k) state.atlas = { k: values.k, q: values.q, page: 0 };
      else state.atlas = { ...values, page: 0 };
      ui.renderAtlas();
    } else if (form.dataset.obForm === 'pantheon') {
      state.atlas = { ...state.atlas, ...values, page: 0 };
      ui.renderAtlas();
    } else if (form.dataset.obForm === 'causal') {
      state.causal.set(+form.dataset.id, values);
      ui.renderInspector();
    }
  }
  function action(ui, button) {
    const state = uiState(ui), a = button.dataset.ob;
    if (a === 'atlas-page') { state.atlas.page = +button.dataset.value; ui.renderAtlas(); }
    if (a === 'atlas-section') {
      state.atlas = { k: 'e', section: button.dataset.value, page: 0, dismissed: state.atlas.dismissed };
      ui.renderAtlas();
    }
    if (a === 'dismiss-story') {
      state.atlas.dismissed = [...(state.atlas.dismissed || []), +button.dataset.value].slice(-100);
      ui.renderAtlas();
    }
    if (a === 'follow-story') {
      ui.toggleFollow({ k: 'e', id: +button.dataset.value });
      $('atlas-list').dataset.observerStamp = '';
      ui.renderAtlas();
    }
    if (a === 'causal-page') {
      state.causal.set(ui.cur.id, { ...state.causal.get(ui.cur.id), [button.dataset.channel]: +button.dataset.value });
      ui.renderInspector();
    }
    if (a === 'episode' && O.episode) {
      const data = JSON.stringify(O.episode(ui.sim, +button.dataset.value), null, 2);
      const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
      const download = document.createElement('a');
      download.href = url; download.download = 'pixel-eras-episodio-' + button.dataset.value + '.json';
      download.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  }
  U.observerPreferences = function () {
    return { favorites: [...this.follow], notifications: this.observerNotifications || 'all', autoPause: this.autoPause,
      descendants: Boolean(this.observerDescendants) };
  };
  U.saveObserverPreferences = function () {
    if (!this.sim) return;
    try { localStorage.setItem(preferenceKey(this.sim), JSON.stringify(this.observerPreferences())); } catch (e) { /* almacenamiento opcional */ }
  };
  const attach = U.attach;
  U.attach = function (sim, rend, saved) {
    this.observer = null;
    this.observerSeen = sim.nextEid - 1;
    this.toastLater = [];
    attach.call(this, sim, rend);
    let local;
    try { local = JSON.parse(localStorage.getItem(preferenceKey(sim))); } catch (e) { /* preferencias ausentes */ }
    const pref = local || saved;
    this.follow = new Set((Array.isArray(pref?.favorites) ? pref.favorites : []).filter(key => typeof key === 'string' && /^[abfchirupwmenzvj]:\d+$/.test(key)));
    this.autoPause = pref?.autoPause === true;
    this.observerDescendants = pref?.descendants === true;
    this.observerNotifications = ['all', 'changes', 'quiet', 'off'].includes(pref?.notifications) ? pref.notifications : 'all';
    this.refresh(true);
  };
  U.canFollow = function (r) { return !!r && favoriteKinds.has(r.k) && this.sim && O.get(this.sim, r.k, r.id); };
  U.toggleFollow = function (r) {
    if (!this.canFollow(r)) return;
    const key = O.keyOf(r);
    if (this.follow.has(key)) this.follow.delete(key); else this.follow.add(key);
    this.saveObserverPreferences();
    this.refresh(true);
  };
  U.followHit = function (e) {
    const s = this.sim;
    if (!this.follow.size || this.observerNotifications === 'off') return null;
    const record = s.historyArchive?.records.get(e.id);
    if (this.observerNotifications === 'changes' && !record && !['dinastia', 'fundacion', 'politica', 'guerra', 'religion'].includes(e.type)) return null;
    if (this.observerNotifications === 'quiet' && e.imp < 3) return null;
    if (this.follow.has('e:' + e.id) || record?.causes.some(id => this.follow.has('e:' + id))) return { k: 'e', id: e.id };
    const refs = O.uniqueRefs(e, record);
    for (const actor of refs) if (this.follow.has(O.keyOf(actor))) return actor;
    if (this.observerDescendants) for (const actor of refs) if (actor.k === 'p') {
      const ch = s.chars[actor.id];
      if (ch && [ch.father, ch.mother].some(id => this.follow.has('p:' + id) && s.chars[id]?.children?.includes(ch.id))) return actor;
    }
    return null;
  };
  const refLink = U.refLink;
  U.refLink = function (r) { return refLink.call(this, r) || (favoriteKinds.has(r.k) ? ref(this, r.k, r.id) : ''); };
  const world = U.renderWorld;
  U.renderWorld = function () {
    world.call(this);
    if (!this.follow.size) return;
    $('tab-world').insertAdjacentHTML('beforeend', `<h3>AVISOS DE FAVORITOS</h3><label>Frecuencia <select id="observer-alerts">${[['all','Importantes'],['changes','Cambios políticos, familiares y causales'],['quiet','Solo grandes hechos'],['off','Silencio']].map(([v,n]) => option(v,n,this.observerNotifications)).join('')}</select></label>
      <label class="opt"><input id="observer-children" type="checkbox"${this.observerDescendants ? ' checked' : ''}> Incluir hijos directos documentados</label>`);
  };
  if (window.GAME?.ui && $('panel')) {
    const ui = window.GAME.ui;
    atlasButton(ui, $('atlas-bar'));
    $('panel').addEventListener('submit', e => {
      if (!e.target.matches('[data-ob-form]')) return;
      e.preventDefault();
      submit(ui, e.target);
    });
    $('panel').addEventListener('change', e => {
      if (e.target.name === 'k' && e.target.form?.dataset.obForm === 'atlas') submit(ui, e.target.form);
      if (e.target.id === 'observer-alerts') { ui.observerNotifications = e.target.value; ui.saveObserverPreferences(); }
      if (e.target.id === 'observer-children') { ui.observerDescendants = e.target.checked; ui.saveObserverPreferences(); }
      if (e.target.id === 'opt-autopause') ui.saveObserverPreferences();
    });
    $('panel').addEventListener('click', e => {
      const button = e.target.closest('[data-ob]');
      if (button) action(ui, button);
    });
  }
  function drawEpoch(cv, map, w) {
    const scale = Math.max(1, Math.ceil(w.W / 400)), W = Math.ceil(w.W / scale), H = Math.ceil(w.H / scale);
    cv.width = W; cv.height = H;
    const ctx = cv.getContext('2d'), image = ctx.createImageData(W, H);
    const colors = new Map([[-1, [34, 52, 61]]]);
    let run = 0, at = map.rle[1];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const offset = y * scale * w.W + x * scale;
      while (offset >= at && run + 3 < map.rle.length) { run += 2; at += map.rle[run + 1]; }
      const id = map.rle[run];
      if (!colors.has(id)) {
        const hashed = Math.imul(id + 1, 0x9e3779b1) >>> 0;
        colors.set(id, [75 + (hashed & 127), 75 + ((hashed >>> 8) & 127), 75 + ((hashed >>> 16) & 127)]);
      }
      image.data.set([...colors.get(id), 255], (y * W + x) * 4);
    }
    ctx.putImageData(image, 0, 0);
  }
  function renderYearbook(ui, panel) {
    const state = uiState(ui), s = ui.sim;
    state.book ||= { from: Math.max(1, s.year - 99), to: s.year, first: (s.mapHist || [])[0]?.y ?? 1, second: s.year, page: 0 };
    const b = state.book, report = O.period(s, b.from, b.to, b.page);
    const frames = O.epochs(s, b.first, b.second);
    const facts = snapshot => !snapshot.map ? empty('Sin captura al año solicitado.') :
      `<b>Año ${snapshot.map.y}</b><canvas data-epoch aria-label="Mapa político del año ${snapshot.map.y}"></canvas>
       <p>${snapshot.states ?? 'Cantidad desconocida de'} Estados · ${snapshot.cities ?? snapshot.map.urban?.length ?? 'cantidad desconocida de'} ciudades</p>
       ${snapshot.layers ? `<p>${snapshot.layers.capitals} capitales · ${snapshot.cultures} culturas · ${snapshot.religions} religiones · ${snapshot.layers.languages} lenguas · ${snapshot.layers.institutions} instituciones · ${snapshot.layers.works} obras</p>` : ''}
       <p>${snapshot.population == null ? 'Población sin muestra coincidente' : PX.fmtNum(snapshot.population) + ' habitantes · ' + esc(snapshot.populationSource)}</p>
       <p>${snapshot.era == null ? 'Era sin registro coincidente' : esc(PX.ERAS[snapshot.era]?.n || 'Era desconocida')}${snapshot.leader ? ' · ' + ref(ui, 'f', snapshot.leader.id) + ' · ' + Math.round(snapshot.leader.share * 100) + '% de ciudades' : ''}</p>`;
    panel.innerHTML = `<div class="observer-yearbook"><h3>ANUARIO</h3>
      <form data-book="period" class="observer-form"><label>Período <select name="preset">${option('', 'Intervalo', '')}${option('10', 'Década', '')}${option('100', 'Siglo', '')}${option('1000', 'Milenio', '')}</select></label>
      ${range('Desde', 'from', b.from)}${range('Hasta', 'to', b.to)}<button>Consultar</button></form>
      <p>${report.retained} hechos conservados · ${report.pruned} salidas de la crónica agregadas en grupos completos · ${report.partialBuckets} grupos con solapamiento parcial.</p>
      <p class="muted small">Las anclas pueden figurar también entre las salidas de la crónica. Los grupos parciales carecen de un total exacto para este intervalo.</p>
      <p>${Object.entries(report.types).map(([type, count]) => esc(type) + ' ' + count).join(' · ') || 'Sin hechos conservados.'}</p>
      ${list(report.rows.map(e => event(ui, e)))}${pages('book-page', report.retained, b.page, 20)}
      <h3>COMPARAR ÉPOCAS</h3>
      <form data-book="compare" class="observer-form">${range('Año A', 'first', b.first)}${range('Año B', 'second', b.second)}<button>Comparar</button></form>
      <p class="muted small">Se usa la captura previa más cercana. Los mismos colores identifican Estados en ambos mapas. Gris oscuro indica casillas sin soberanía registrada. Los recuentos culturales, religiosos e institucionales proceden de la captura cuando está disponible.</p>
      <div class="observer-epochs">${frames.map(frame => '<section>' + facts(frame) + '</section>').join('')}</div></div>`;
    [...panel.querySelectorAll('.observer-epochs section')].forEach((el, i) => {
      const canvas = el.querySelector('canvas');
      if (canvas) drawEpoch(canvas, frames[i].map, s.w);
    });
    panel.querySelectorAll('[data-book]').forEach(form => {
      form.onsubmit = e => {
        e.preventDefault();
        const values = new FormData(form);
        if (form.dataset.book === 'period') {
          b.to = Number(values.get('to')) || s.year;
          const preset = Number(values.get('preset'));
          b.from = preset ? Math.max(1, b.to - preset + 1) : Number(values.get('from')) || 1;
          b.page = 0;
        } else {
          b.first = Number(values.get('first')) || 1; b.second = Number(values.get('second')) || s.year;
        }
        renderYearbook(ui, panel);
      };
    });
    panel.querySelectorAll('[data-ob="book-page"]').forEach(button => { button.onclick = () => { b.page = +button.dataset.value; renderYearbook(ui, panel); }; });
    panel.querySelectorAll('[data-k="e"]').forEach(anchor => {
      anchor.onclick = e => { e.preventDefault(); panel.closest('#cr-modal').querySelector('[data-t="x"]').click(); ui.inspect({ k: 'e', id: +anchor.dataset.id }); };
    });
    panel.querySelectorAll('[data-k="f"]').forEach(anchor => {
      anchor.onclick = e => { e.preventDefault(); panel.closest('#cr-modal').querySelector('[data-t="x"]').click(); ui.inspect({ k: 'f', id: +anchor.dataset.id }); };
    });
  }
  PX.ObserverView = { renderYearbook };
})();
