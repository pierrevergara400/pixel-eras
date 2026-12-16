// PIXEL ERAS · fase 8: interfaz con jerarquía — Ahora · Crónica (hechos/épocas) · Atlas, ficha como cajón
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const U = PX.UI.prototype;
  const { fmtNum, fmtYear } = PX;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ico = PX.ico;

  // ───────── tu pueblo
  U.mineRef = function () {
    const s = this.sim; if (!s) return null;
    if (s.player && s.playerRealm) { const f = s.playerRealm(); if (f) return f; }
    for (const k of this.follow) { const [kk, id] = k.split(':'); if (kk === 'f') return s.factions[+id]; }
    return null;
  };
  const isMine = (ui, e) => { const f = ui.mineRef(); return f && e.parts.some(p => p && p.k === 'f' && p.id === f.id); };

  // ───────── una línea de crónica
  U.entryHTML = function (e, brief) {
    const why = !brief && e.imp >= 4 && e.why ? `<div class="e-why">${esc(e.why.length > 170 ? e.why.slice(0, 167).replace(/\s\S*$/, '') + '…' : e.why)}</div>` : '';
    return `<div class="entry i${e.imp} t-${e.type}">${PX.typeIco(e.type)}<a class="yr" data-k="e" data-id="${e.id}" title="Ver el acontecimiento${e.why ? ' y sus causas' : ''}">${e.y}</a><span class="et">${e.parts.map(p => this.ref(p)).join('')}</span>${why}</div>`;
  };

  // ───────── pestañas: Crónica agrupa hechos y épocas; la ficha es un cajón
  const _set = U.setTab;
  U.setTab = function (t) {
    const panel = $('#panel');
    if (t === 'inspector') {
      this.tab = 'inspector';
      panel.classList.add('drawer');
      $('#tab-inspector').classList.add('on');
      this.renderInspector();
      return;
    }
    panel.classList.remove('drawer');
    this.baseTab = t;
    _set.call(this, t);
    const main = t === 'history' ? 'chronicle' : t;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === main));
    $('#subtabs').classList.toggle('hidden', main !== 'chronicle');
    document.querySelectorAll('#subtabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  };
  U.closeDrawer = function () { this.setTab(this.baseTab || 'world'); };
  const _nav = U.navBar;
  U.navBar = function () { return _nav.call(this).replace(/<\/div>$/, `<button data-x="close" class="nb-close" title="Cerrar ficha (Esc)">${ico('close')}</button></div>`); };

  // ───────── avisos: uno a la vez; solo hitos y lo de tu pueblo
  U.toasts = function () {
    const s = this.sim, box = $('#toasts');
    let pick = null, favorite = null;
    const after = this.observerSeen ?? (s.chron[this.seen - 1]?.id || 0);
    for (let i = s.chron.length - 1; i >= 0 && s.chron[i].id > after; i--) {
      const e = s.chron[i], own = e.imp >= 3 && isMine(this, e);
      if (!favorite && (e.imp >= 2 || s.historyArchive?.records.has(e.id)) && this.followHit(e)) favorite = { e, own: true, favorite: true };
      if (!pick && (own || e.imp >= 4)) pick = { e, own };
      if (favorite && pick) break;
    }
    this.observerSeen = s.nextEid - 1;
    this.seen = s.chron.length; s.toastQ.length = 0;
    pick = favorite || pick;
    if (!pick) return;
    const { e, own } = pick;
    if (own && this.autoPause && this.onPause && e.imp >= 3) this.onPause();
    box.innerHTML = `<div class="toast t-${e.type}${own ? ' own' : ''}${e.imp >= 4 ? ' hito' : ''}"><a href="#" class="t-k" data-k="e" data-id="${e.id}">${own ? ico('star') + (pick.favorite ? ' FAVORITO' : ' TU PUEBLO') : ico(PX.TYPE_ICON[e.type] || 'scroll') + ' HITO'} · ${e.y}</a><div class="t-body">${e.parts.map(p => this.ref(p)).join('')}</div></div>`;
    clearTimeout(this._tt); this._tt = setTimeout(() => { box.innerHTML = ''; }, own ? 8000 : 6000);
  };

  // ───────── hilos en curso
  U.threads = function (max) {
    const s = this.sim, out = [], mine = this.mineRef();
    const sizeW = ids => ids.reduce((a, id) => a + (s.factions[id] && s.factions[id].alive ? s.factions[id].cities.length : 0), 0);
    for (const f of s.factions) {
      if (!f.alive) continue;
      const ru = s.chars[f.ruler];
      if (ru && ru.conqueror && ru.died == null) out.push({ w: 1000, h: `<div class="thr conq">${ico('war')}<div><b>Gran conquistador</b> ${this.lp(ru, true)}<div class="meta">${this.lf(f)} · de ${ru.conqC0 || '?'} a ${f.cities.length} ciudades desde el ${ru.conqueror}</div></div></div>` });
      if (f.gov === 'hegemonia') out.push({ w: 900, h: `<div class="thr heg">${ico('crown')}<div><b>Hegemonía</b> ${this.lf(f)}<div class="meta">${Math.round(f.cities.length / Math.max(1, s.aliveCities) * 100)}% del mundo${f.hegY ? ' · desde el ' + f.hegY : ''}</div></div></div>` });
    }
    for (const w of s.wars) {
      if (!w.active) continue;
      const a = sizeW(w.att), d = sizeW(w.def);
      const mineIn = mine && (w.att.includes(mine.id) || w.def.includes(mine.id));
      const sc = Math.max(-100, Math.min(100, w.score || 0));
      out.push({ w: (mineIn ? 2000 : 0) + Math.min(a, d) * 4 + Math.max(a, d), h: `<div class="thr war${mineIn ? ' mine' : ''}">${ico('war')}<div><b>${this.lw(w)}</b><div class="meta">${s.factions[w.att[0]] ? this.lf(s.factions[w.att[0]]) : '?'} contra ${s.factions[w.def[0]] ? this.lf(s.factions[w.def[0]]) : '?'} · ${s.year - w.start} años · ${w.captured || 0} ciud.</div><span class="wbar"><i style="left:${sc < 0 ? 50 + sc / 2 : 50}%;width:${Math.max(1, Math.abs(sc) / 2)}%"></i></span></div></div>` });
    }
    for (const pt of s.partitions || []) {
      if (pt.unified || pt.ended || s.year - pt.y > 200) continue;
      const lv = pt.realms.filter(id => s.factions[id].alive);
      if (lv.length >= 2) out.push({ w: 600 - (s.year - pt.y), h: `<div class="thr part">${ico('split')}<div><b>${pt.diadocos ? 'Los sucesores' : 'La Partición'} de ${esc(pt.base)}</b><div class="meta">${lv.slice(0, 3).map(id => this.lf(s.factions[id])).join(', ')}${lv.length > 3 ? ' y ' + (lv.length - 3) + ' más' : ''} · ${s.year - pt.y} años</div></div></div>` });
    }
    return out.sort((a, b) => b.w - a.w).slice(0, max).map(x => x.h).join('');
  };

  // ───────── AHORA
  U.renderWorld = function () {
    const s = this.sim, el = $('#tab-world');
    const ages = s.worldAges(), age = ages[ages.length - 1];
    let h = `<div class="hero"><div class="h-y">${fmtYear(s.year)} · ${esc(PX.century(s.year))} · ${esc(PX.ERAS[s.leadingEra()].n)}</div><div class="h-n">${esc(age ? age.n.replace(/:.*$/, '') : 'Los comienzos')}</div>${age && age.y0 > 1 ? `<div class="h-s">desde el ${age.y0}</div>` : ''}</div>`;
    // tu pueblo
    const f = this.mineRef();
    if (f && f.alive) {
      const ru = s.chars[f.ruler];
      const rank = s.factions.filter(o => o.alive && o.cities.length > f.cities.length).length + 1;
      let last = null; for (let i = s.chron.length - 1; i >= 0 && i > s.chron.length - 3000; i--) { const e = s.chron[i]; if (e.imp >= 2 && e.parts.some(p => p && p.k === 'f' && p.id === f.id)) { last = e; break; } }
      h += `<div class="mine-card" style="--fc:${f.css}"><div class="mc-h"><span class="k">${ico('star')} TU PUEBLO</span>${this.lf(f)}</div>`
        + `<div class="mc-sub">${ru ? this.pp(ru) + ' ' + this.lp(ru, true) + ' · ' : ''}${esc(PX.GOV[f.gov].n)}</div>`
        + `<div class="kpi"><div><b>${f.cities.length}</b><span>ciudades</span></div><div><b>${fmtNum(f.pop)}</b><span>habitantes</span></div><div><b>${s.wars.filter(w => w.active && (w.att.includes(f.id) || w.def.includes(f.id))).length}</b><span>en guerra</span></div><div><b>${rank}º</b><span>potencia</span></div></div>`
        + (last ? this.entryHTML(last, true) : '') + '</div>';
    } else {
      const dead = f && !f.alive ? f : null;
      const sug = dead ? s.factions.filter(o => o.alive && (o.parent === dead.id || o.culture === dead.culture)).sort((a, b) => b.cities.length - a.cities.length).slice(0, 3) : [];
      const top = (sug.length ? sug : s.factions.filter(o => o.alive).sort((a, b) => b.cities.length - a.cities.length).slice(0, 4));
      h += `<div class="mine-card pick"><div class="mc-h"><span class="k">${ico('starO')} ${dead ? 'TU PUEBLO DESAPARECIÓ' : 'ELIGE UN PUEBLO'}</span></div><div class="mc-sub">${dead ? `${esc(dead.name)} cayó en el ${dead.died}. Sigue con un heredero:` : 'Sigue su historia: avisos, guerras y hechos girarán en torno a él.'}</div><div class="picks">${top.map(o => `<button data-x="pick" data-id="${o.id}"><img class="flag sm" src="${PX.flagURL(o)}"> ${esc(o.baseName)} <span class="muted">${o.cities.length}</span></button>`).join('')}</div></div>`;
    }
    // en curso
    const th = this.threads(4);
    if (th) h += `<h3>${ico('eye')} EN CURSO</h3>` + th;
    // hitos
    const big = []; for (let i = s.chron.length - 1; i >= 0 && big.length < 4; i--) if (s.chron[i].imp >= 4) big.push(s.chron[i]);
    h += `<h3>${ico('star')} ÚLTIMOS HITOS</h3>` + (big.length ? big.map(e => this.entryHTML(e, true)).join('') : '<p class="muted small">Aún no ha ocurrido nada que cambie el mundo.</p>');
    // otros seguidos
    const fol = [...this.follow].map(k => { const [kk, id] = k.split(':'); return { k: kk, id: +id }; }).filter(r => !(f && r.k === 'f' && r.id === f.id));
    if (fol.length) h += `<h3>${ico('starO')} SIGUES</h3>` + fol.map(r => `<div class="row">${this.refLink(r)}<span class="grow"></span><a class="x" data-act="unfollow" data-key="${r.k}:${r.id}" title="Dejar de seguir">${ico('close')}</a></div>`).join('');
    // cifras
    const pop = s.worldPop() || 1, alive = s.factions.filter(x => x.alive);
    let nl = 0; for (const u of s.cultures) if (u.alive && u.cities > 0 && !u.dialect) nl++;
    let nr = 0; for (const r of s.religions) if (r.alive) nr++;
    const nw = s.wars.filter(w => w.active).length;
    const T = (ic, v, l) => `<div>${ico(ic)}<b>${v}</b><span>${l}</span></div>`;
    h += `<h3>${ico('globe')} EL MUNDO</h3><div class="stats">${T('person', fmtNum(pop), 'habitantes')}${T('flag', alive.length, 'Estados')}${T('city', s.aliveCities, 'ciudades')}${T('war', nw, 'guerras')}${T('faith', nr, 'religiones')}${T('lang', nl, 'lenguas')}</div>`;
    h += `<canvas class="spark" id="spark" width="360" height="56"></canvas><div class="legend small"><i class="lg y"></i> población <i class="lg r"></i> Estados</div>`;
    // potencias
    const topP = alive.slice().sort((a, b) => b.cities.length - a.cities.length).slice(0, 6);
    const tc = Math.max(1, s.aliveCities);
    h += `<h3>${ico('crown')} POTENCIAS</h3>` + topP.map((o, i) => `<div class="prow"><span class="n">${i + 1}</span><span class="grow">${this.lf(o)}<span class="g">${esc(PX.GOV[o.gov].n)}</span></span><span class="pb"><i style="width:${Math.round(o.cities.length / tc * 100 * 2.5)}%;background:${o.css}"></i></span><span class="num">${Math.round(o.cities.length / tc * 100)}%</span></div>`).join('');
    const gc = new Map(); for (const o of alive) gc.set(o.gov, (gc.get(o.gov) || 0) + 1);
    h += `<h3>${ico('pol')} GOBIERNOS</h3><div class="govs">` + [...gc.entries()].sort((a, b) => b[1] - a[1]).map(([g, n]) => `<span class="chip" title="${esc(PX.GOV[g].d)}"><b>${n}</b> ${esc(PX.GOV[g].n)}</span>`).join('') + '</div>';
    this.paint(el, h);
    this.drawSpark();
  };

  // ───────── CRÓNICA: niveles + hilos (una guerra = una tarjeta)
  const TYPES = { guerra: 'Guerra', politica: 'Política', dinastia: 'Dinastías', diplomacia: 'Diplomacia', religion: 'Religión', cultura: 'Cultura', fundacion: 'Fundaciones', tecnologia: 'Saber', desastre: 'Desastres' };
  U.buildFilters = function () {
    const el = $('#chron-filters');
    if (!this._mi8) { this._mi8 = true; this.minImp = 3; }
    el.innerHTML = `<div class="cf-row"><span class="inp">${ico('search')}<input id="chron-q" placeholder="Buscar en la crónica"></span><div class="seg" id="chron-tier">${[[4, 'Hitos'], [3, 'Importante'], [2, 'Todo']].map(([v, n]) => `<button data-v="${v}"${this.minImp === v ? ' class="on"' : ''}>${n}</button>`).join('')}</div><button id="chron-fol" class="tg${this.chronFol ? ' on' : ''}" title="Solo tu pueblo y lo que sigues">${ico('star')}</button></div>`
      + `<div class="cf-row types">` + Object.entries(TYPES).map(([k, n]) => `<button data-f="${k}" class="tg${this.filters.has(k) ? ' on' : ''}" title="${n} (Mayús+clic: solo este tipo)">${ico(PX.TYPE_ICON[k])}</button>`).join('') + '</div>';
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = e => {
      const k = b.dataset.f;
      if (e.shiftKey || e.altKey) { this.filters = new Set([k]); }
      else if (this.filters.has(k)) this.filters.delete(k); else this.filters.add(k);
      el.querySelectorAll('[data-f]').forEach(x => x.classList.toggle('on', this.filters.has(x.dataset.f)));
      this.chronKey = ''; this.renderChronicle();
    });
    el.querySelectorAll('#chron-tier button').forEach(b => b.onclick = () => { this.minImp = +b.dataset.v; el.querySelectorAll('#chron-tier button').forEach(x => x.classList.toggle('on', x === b)); this.chronKey = ''; this.renderChronicle(); });
    el.querySelector('#chron-q').oninput = e => { this.chronQ = e.target.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); this.chronKey = ''; this.renderChronicle(); };
    el.querySelector('#chron-fol').onclick = e => { this.chronFol = !this.chronFol; e.currentTarget.classList.toggle('on', this.chronFol); this.chronKey = ''; this.renderChronicle(); };
  };
  U.renderChronicle = function () {
    const s = this.sim; if (!s) return;
    const list = $('#chron-list');
    const key = [...this.filters].join(',') + '|' + this.minImp + '|' + this.chronQ + '|' + this.chronFol + '|' + this.follow.size;
    if (key === this.chronKey && this.chronRendered === s.chron.length) return;
    if (key === this.chronKey && performance.now() - this.lastChron < 1000) return;
    this.lastChron = performance.now();
    const q = this.chronQ;
    const ok = e => (this.chronFol ? (this.followHit(e) || isMine(this, e)) && e.imp >= 2 : e.imp >= this.minImp) && this.filters.has(e.type) && (!q || this.entryText(e).includes(q));
    const items = [], groups = new Map();
    for (let i = s.chron.length - 1; i >= 0 && items.length < 300; i--) {
      const e = s.chron[i]; if (!ok(e)) continue;
      const wr = !q && e.parts.find(p => p && p.k === 'w');
      if (wr) { const g = groups.get(wr.id); if (g) { g.ev.push(e); continue; } const ng = { war: wr.id, ev: [e] }; groups.set(wr.id, ng); items.push(ng); }
      else items.push({ ev: [e] });
    }
    let h = '', cen = '';
    for (const it of items) {
      const e0 = it.ev[0], c = PX.century(e0.y);
      if (c !== cen) { cen = c; h += `<div class="century">${c}</div>`; }
      if (it.war == null || it.ev.length < 2) { h += this.entryHTML(e0); continue; }
      const w = s.wars[it.war];
      h += `<details class="thread"><summary>${ico('war')}<span class="tt">${this.lw(w)}<span class="meta">${w.start}–${w.active ? 'hoy' : w.end} · ${w.captured || 0} ciudades · ${it.ev.length} hechos</span></span>${ico('down', 'chev')}</summary>${it.ev.map(e => this.entryHTML(e, true)).join('')}</details>`;
    }
    const st = list.scrollTop, fresh = key === this.chronKey;
    list.innerHTML = h || '<p class="muted" style="padding:8px">Nada coincide con los filtros.</p>';
    list.scrollTop = fresh ? st : 0;
    this.chronKey = key; this.chronRendered = s.chron.length;
  };

  // ───────── saltar de hito en hito (J / K)
  U.stepEvent = function (dir) {
    const s = this.sim; if (!s) return;
    const want = e => e.imp >= 4 || ((e.imp >= 3) && (this.followHit(e) || isMine(this, e)));
    let i = this.evCur != null ? s.chron.findIndex(e => e.id === this.evCur) : s.chron.length;
    if (i < 0) i = s.chron.length;
    for (let j = i + (dir < 0 ? -1 : 1); j >= 0 && j < s.chron.length; j += dir < 0 ? -1 : 1) {
      const e = s.chron[j];
      if (!want(e)) continue;
      this.evCur = e.id;
      const at = e.parts.find(p => p && (p.k === 'c' || p.k === 'f' || p.k === 'w'));
      if (at && this.focusRef) this.focusRef(at);
      this.inspect({ k: 'e', id: e.id });
      return;
    }
  };

  // ───────── barra: tu pueblo + subpestañas
  const _refresh = U.refresh;
  U.refresh = function (force) {
    _refresh.call(this, force);
    const b = $('#btn-mine'); if (!b || !this.sim) return;
    const f = this.mineRef();
    if (f && f.alive) { b.classList.remove('hidden'); const k = f.id + '|' + f.name; if (b.dataset.k !== k) { b.dataset.k = k; b.innerHTML = `<img class="flag sm" src="${PX.flagURL(f)}"> ${esc(f.baseName)}`; } }
    else b.classList.add('hidden');
  };

  // ───────── acciones propias (data-x)
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-x]'); if (!b) return;
    const ui = PX._ui; if (!ui || !ui.sim) return;
    const x = b.dataset.x;
    if (x === 'close') ui.closeDrawer();
    if (x === 'pick') { const f = ui.sim.factions[+b.dataset.id]; for (const k of [...ui.follow]) if (k.startsWith('f:')) ui.follow.delete(k); ui.follow.add('f:' + f.id); ui.refresh(true); }
    if (x === 'mine') { const f = ui.mineRef(); if (f) { ui.inspect({ k: 'f', id: f.id }); ui.focusRef && ui.focusRef({ k: 'f', id: f.id }); } }
    if (x === 'sub') ui.setTab(b.dataset.tab);
  });
  const _attach = U.attach;
  U.attach = function (sim) { PX._ui = this; return _attach.apply(this, arguments); };
})();

// ───────── ficha: tres cifras clave bajo la cabecera
(function () {
  'use strict';
  const U = PX.UI.prototype;
  const kpi = cells => '<div class="kpi">' + cells.map(([v, l]) => `<div><b>${v}</b><span>${l}</span></div>`).join('') + '</div>';
  const add = (h, cells) => h + '<template class="kpi-src">' + kpi(cells) + '</template>';
  const _ri = U.renderInspector;
  U.renderInspector = function () {
    _ri.call(this);
    const el = document.getElementById('tab-inspector'), t = el.querySelector('template.kpi-src'), hd = el.querySelector('.insp-head');
    if (t && hd) hd.after(t.content.cloneNode(true));
    if (t) t.remove();
  };
  const _f = U.pFaction;
  U.pFaction = function (f) {
    const h = _f.call(this, f), s = this.sim;
    if (!f.alive) return add(h, [[f.founded, 'fundado'], [f.died || '?', 'caído'], [f.peakCities || 0, 'máx. ciudades'], [(f.died || s.year) - f.founded, 'años']]);
    const rank = s.factions.filter(o => o.alive && o.cities.length > f.cities.length).length + 1;
    return add(h, [[f.cities.length, 'ciudades'], [PX.fmtNum(f.pop), 'habitantes'], [rank + 'º', 'potencia'], [s.year - f.founded, 'años']]);
  };
  const _c = U.pCity;
  if (_c) U.pCity = function (c) {
    const h = _c.call(this, c), s = this.sim;
    if (!c.alive) return h;
    return add(h, [[PX.fmtNum(c.pop), 'habitantes'], [c.level, 'nivel'], [s.year - (c.founded || 0), 'años']]);
  };
})();

// ───────── títulos feudales: enlaces, ficha de título, señorío en la ficha del reino y tooltip
(function () {
  'use strict';
  const U = PX.UI.prototype;
  const { fmtNum, rgbCss, shade } = PX;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ico = PX.ico;
  const TI = { 2: 'shield', 3: 'crown', 4: 'crown' };

  const _ref = U.ref;
  U.ref = function (p) {
    if (p && typeof p === 'object' && p.k === 'i') { const t = this.sim.titles && this.sim.titles[p.id]; return this.L('i', p.id, p.n, t ? rgbCss(shade(t.color, 1.45)) : '#e8b84a'); }
    return _ref.call(this, p);
  };
  const _rl = U.refLabel;
  U.refLabel = function (r) { if (r && r.k === 'i') { const t = this.sim.titles[r.id]; return t ? this.sim.tname(t) : ''; } return _rl.call(this, r); };
  const _fr = U.focusRef;
  U.focusRef = function (r) { if (r && r.k === 'i') { const t = this.sim.titles[r.id]; if (t) return _fr.call(this, { k: 'c', id: t.seat }); return; } return _fr.call(this, r); };
  U.lt = function (t) { return this.ref(this.sim.rT(t)); };

  const subjName = (s, f) => PX.SUBJ[s.subjKind(f)] || 'vasallo';

  // ficha de un título
  U.pTitle = function (t) {
    const s = this.sim, T = s.titles, F = s.factions;
    const holder = t.holder >= 0 ? F[t.holder] : null;
    let h = `<div class="insp-head"><span class="tbadge" style="--tc:${rgbCss(t.color)}">${ico(TI[t.tier] || 'flag')}</span><div><h2 style="color:${rgbCss(shade(t.color, 1.5))}">${esc(s.tname(t))}</h2><div class="sub">Título de jure · creado en el ${t.y0}${t.gone ? ' · desaparecido' : ''}</div></div></div>`;
    const kids = t.tier === 2 ? t.de.map(id => s.cities[id]).filter(c => c.alive) : t.de.map(id => T[id]).filter(x => !x.gone);
    const mine = t.tier === 2 ? kids.filter(c => holder && c.faction === holder.id).length : kids.filter(x => holder && (x.holder === holder.id || (x.holder >= 0 && F[x.holder].overlord === holder.id))).length;
    h += `<div class="kpi"><div><b>${kids.length}</b><span>${t.tier === 2 ? 'condados' : t.tier === 3 ? 'ducados' : 'reinos'}</span></div><div><b>${holder ? mine : 0}</b><span>en manos del titular</span></div><div><b>${s.year - (holder ? t.since : (t.vacantY || t.since))}</b><span>${holder ? 'años con él' : 'años vacante'}</span></div></div>`;
    h += this.kv([
      ['Titular', holder ? this.lf(holder) : '<span class="muted">vacante: lo obtendrá quien reúna la mayor parte</span>'],
      t.parent >= 0 ? ['Parte de', this.lt(T[t.parent])] : null,
      ['Sede', this.L('c', t.seat, s.cities[t.seat].name, '#f4eee0')],
    ]);
    h += `<h3>${t.tier === 2 ? 'CONDADOS' : t.tier === 3 ? 'DUCADOS' : 'REINOS'}</h3>`;
    for (const x of kids) {
      if (t.tier === 2) { const f = F[x.faction]; h += `<div class="row"><span class="grow">${this.L('c', x.id, x.name, '#f4eee0')}</span><span class="num">${f && (!holder || f.id !== holder.id) ? this.lf(f) : '<span class="muted">del titular</span>'}</span></div>`; }
      else { const f = x.holder >= 0 ? F[x.holder] : null; h += `<div class="row"><span class="grow">${this.lt(x)}</span><span class="num">${f ? this.lf(f) : '<span class="muted">vacante</span>'}</span></div>`; }
    }
    if (t.hist.length) h += '<h3>TITULARES</h3>' + t.hist.slice(-12).reverse().map(x => `<div class="row"><span class="num" style="width:44px">${x.y}</span><span class="grow">${x.f >= 0 ? this.lf(F[x.f]) : '<span class="muted">vacante</span>'}</span></div>`).join('');
    return h;
  };
  const _ri = U.renderInspector;
  U.renderInspector = function () {
    if (this.cur && this.cur.k === 'i' && this.sim && this.sim.titles) {
      const el = document.getElementById('tab-inspector');
      const t = this.sim.titles[this.cur.id];
      this.paint(el, this.navBar() + (t ? this.pTitle(t) : ''));
      return;
    }
    return _ri.call(this);
  };

  // señorío en la ficha del reino
  U.realmHTML = function (f) {
    const s = this.sim, T = s.titles; if (!T) return '';
    const F = s.factions;
    let h = '';
    if (f.overlord >= 0 && F[f.overlord]) h += `<div class="row">${ico('shield')}<span class="grow">${esc(subjName(s, f)[0].toUpperCase() + subjName(s, f).slice(1))} de ${this.lf(F[f.overlord])}</span></div>`;
    const held = T.filter(t => !t.gone && t.holder === f.id).sort((a, b) => b.tier - a.tier || b.de.length - a.de.length);
    for (const t of held.slice(0, 8)) {
      const n = t.tier === 2 ? t.de.filter(id => s.cities[id].alive && s.cities[id].faction === f.id).length : t.de.filter(id => T[id].holder === f.id || (T[id].holder >= 0 && F[T[id].holder].overlord === f.id)).length;
      h += `<div class="row">${ico(TI[t.tier])}<span class="grow">${this.lt(t)}</span><span class="num">${n}/${t.de.length}</span></div>`;
    }
    if (held.length > 8) h += `<div class="muted small">y ${held.length - 8} títulos más</div>`;
    const vas = F.filter(o => o.alive && o.overlord === f.id);
    if (vas.length) h += `<div class="sublbl">VASALLOS</div>` + vas.map(o => `<div class="row"><span class="grow">${this.lf(o)}</span><span class="num">${esc(subjName(s, o))} · ${o.cities.length} ciud.</span></div>`).join('');
    const ks = new Set(); for (const t of held) { if (t.tier === 3) ks.add(t.id); if (t.tier === 4) for (const k of t.de) ks.add(k); }
    const claims = T.filter(d => d.tier === 2 && !d.gone && d.parent >= 0 && ks.has(d.parent) && d.holder >= 0 && d.holder !== f.id && F[d.holder].overlord !== f.id);
    if (claims.length) h += `<div class="sublbl">RECLAMA (casus belli)</div>` + claims.slice(0, 5).map(d => `<div class="row">${ico('war')}<span class="grow">${this.lt(d)}</span><span class="num">${this.lf(F[d.holder])}</span></div>`).join('') + (claims.length > 5 ? `<div class="muted small">y ${claims.length - 5} más</div>` : '');
    return h ? '<h3>SEÑORÍO</h3>' + h : '';
  };
  const _pf = U.pFaction;
  U.pFaction = function (f) {
    const h = _pf.call(this, f);
    const x = this.realmHTML(f); if (!x) return h;
    const i = h.indexOf('<h3>');
    return i < 0 ? h + x : h.slice(0, i) + x + h.slice(i);
  };

  // tooltip del mapa
  PX.realmTip = function (s, f, c) {
    let t = '';
    if (f.overlord >= 0 && s.liegeOf) { const L = s.liegeOf(f); if (L !== f) t += `<br><span style="color:#8d8a82">${esc(PX.SUBJ[s.subjKind(f)] || 'vasallo')} de</span> ${esc(L.name)}`; }
    const d = c && s.duchyOfCity ? s.duchyOfCity(c) : null;
    if (d) { const k = d.parent >= 0 ? s.titles[d.parent] : null; t += `<br><span style="color:#8d8a82">${esc(s.tname(d))}${k ? ' · ' + esc(s.tname(k)) : ''}</span>`; }
    return t;
  };
})();
