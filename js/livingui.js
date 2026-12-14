// Interfaz del mundo vivo: fichas de lugares y tesoros, vida de las ciudades y de las personas.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const U = PX.UI.prototype;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmtYear = PX.fmtYear, fmtNum = PX.fmtNum;
  const ICON = { oceano: '≋', mar: '≈', golfo: '≈', lago: '◌', monte: '▲', rio: '∿', isla: '◍', tierra: '◍', desierto: '∴', selva: '♣', bosque: '♠' };
  const AICON = { corona: '♛', espada: '⚔', libro: '✎', reliquia: '✝', joya: '◆' };
  PX.GEO_ICON = ICON; PX.ART_ICON = AICON;

  const _ref = U.ref;
  U.ref = function (p) {
    if (p && typeof p === 'object') {
      if (p.k === 'g') return this.L('g', p.id, p.n, '#9fd8e8');
      if (p.k === 'a') return this.L('a', p.id, p.n, '#ffe08a');
      if (p.k === 'm') return this.L('m', p.id, p.n, '#e8d8ff');
    }
    return _ref.call(this, p);
  };
  U.lg = function (g) { return g && g.name ? this.L('g', g.id, g.name, '#9fd8e8') : '—'; };
  U.la = function (a) { return a ? this.L('a', a.id, a.name, '#ffe08a', a.lost) : '—'; };

  const _focus = U.focusRef;
  U.focusRef = function (r) {
    const s = this.sim;
    if (r && r.k === 'g') { const g = s.geo[r.id]; if (g) this.rend.focusTile(g.x, g.y, 0); return; }
    if (r && r.k === 'm') { const m = s.sites[r.id]; if (m) this.rend.focusTile(m.x, m.y, 1.5); return; }
    if (r && r.k === 'a') { const a = s.artifacts[r.id]; if (!a) return; if (a.lost) this.rend.focusTile(a.tx, a.ty, 1.5); else { const c = s.cities[a.city]; if (c) this.rend.focusTile(c.x, c.y, 1.5); } return; }
    return _focus.call(this, r);
  };

  // lista corta de sitios: «a orillas del Río X, al pie de los Montes Y»
  U.placeHTML = function (x, y) {
    const s = this.sim; if (!s.placeOf) return '';
    return s.placeOf(x, y).map(([t, g]) => esc(t) + this.lg(g)).join(', ');
  };

  U.pGeo = function (g) {
    const s = this.sim;
    if (!g) return '';
    const kind = PX.GEO_KIND[g.k].n;
    let h = `<div class="insp-head"><div class="geo-ico">${ICON[g.k] || '◍'}</div><div><h2>${esc(g.name || 'Sin nombre')}</h2><div class="sub">${esc(kind.charAt(0).toUpperCase() + kind.slice(1))} · ${fmtNum(g.size)} casillas</div></div></div>`;
    if (!g.name) return h + '<p class="muted">Ningún pueblo ha llegado aún hasta aquí para darle nombre.</p>';
    const u = s.cultures[g.by];
    h += this.kv([
      ['Nombrado por', u ? 'los ' + this.lu(u) + (g.city >= 0 && s.cities[g.city] ? ' de ' + this.lc(s.cities[g.city]) : '') : '—'],
      ['Desde', fmtYear(g.y0)],
    ]);
    if (g.myth) h += `<div class="legend-box">${esc(g.myth)}</div>`;
    // ciudades y Estados que lo bordean
    const W = s.w.W, arr = g.k === 'rio' ? s.geoOf.riv : g.k === 'monte' ? s.geoOf.mtn : (g.k === 'isla' || g.k === 'tierra') ? s.geoOf.isl : (g.k === 'desierto' || g.k === 'selva' || g.k === 'bosque') ? s.geoOf.reg : s.geoOf.sea;
    const R = g.k === 'isla' || g.k === 'tierra' ? 0 : g.k === 'monte' ? 3 : 2;
    const near = s.cities.filter(c => {
      if (!c.alive) return false;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const x = c.x + dx, y = c.y + dy; if (x < 0 || y < 0 || x >= W || y >= s.w.H) continue; if (arr[y * W + x] === g.id) return true; }
      return false;
    }).sort((a, b) => b.pop - a.pop);
    if (near.length) {
      const fs = new Map(); for (const c of near) fs.set(c.faction, (fs.get(c.faction) || 0) + 1);
      h += '<h3>QUIÉN VIVE AQUÍ</h3>' + [...fs.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([fid, n]) => `<div class="row"><span class="grow">${this.lf(s.factions[fid])}</span><span class="num">${n} ciud.</span></div>`).join('');
      h += `<p class="small" style="margin-top:4px">${near.slice(0, 14).map(c => this.lc(c)).join(', ')}${near.length > 14 ? ` y ${near.length - 14} más` : ''}.</p>`;
    }
    const lost = (s.artifacts || []).filter(a => a.lost && Math.hypot(a.tx - g.x, a.ty - g.y) < 10);
    if (lost.length) h += '<h3>TESOROS PERDIDOS</h3>' + lost.map(a => `<div class="row"><span class="grow">${AICON[a.k]} ${this.la(a)}</span><span class="num">desde ${a.lostY}</span></div>`).join('');
    h += '<h3>HISTORIA</h3>' + this.events(this.mentions('g', g.id), 25);
    return h;
  };

  U.pArtifact = function (a) {
    const s = this.sim;
    if (!a) return '';
    const kn = { corona: 'Corona', espada: 'Espada legendaria', libro: 'Libro sagrado', reliquia: 'Reliquia', joya: 'Joya' }[a.k];
    let h = `<div class="insp-head"><div class="geo-ico gold">${AICON[a.k]}</div><div><h2>${esc(a.name)}</h2><div class="sub">${kn}${a.lost ? ' · perdido' : a.museum ? ' · en un museo' : ''}</div></div></div>`;
    h += `<p>${esc(a.desc)}</p>`;
    if (a.legend) h += `<div class="legend-box">${esc(a.legend)}</div>`;
    const c = s.cities[a.city];
    h += this.kv([
      ['Creado', fmtYear(a.y)],
      a.maker >= 0 && ['Por', this.lpp(s.chars[a.maker])],
      ['Origen', this.lf(s.factions[a.f0])],
      a.lost ? ['Paradero', `perdido desde el ${fmtYear(a.lostY)} · ${this.placeHTML(a.tx, a.ty) || 'lugar desconocido'}`] : ['Lo guarda', this.lf(s.factions[a.f])],
      !a.lost && c && ['Dónde', this.lc(c)],
      a.rel != null && ['Fe', this.lr(s.religions[a.rel])],
    ]);
    h += '<h3>VIAJES DEL OBJETO</h3>' + a.hist.map(x => `<div class="row"><span class="num" style="width:44px">${x.y}</span><span class="grow" style="white-space:normal">${esc(x.t)}</span></div>`).join('');
    h += '<h3>CRÓNICA</h3>' + this.events(this.mentions('a', a.id), 15);
    return h;
  };

  U.pSite = function (m) {
    const s = this.sim; if (!m) return '';
    const g = s.geo[m.isl];
    let h = `<div class="insp-head"><div class="geo-ico" style="color:#e8d8ff">✝</div><div><h2>${esc(m.name)}</h2><div class="sub">Monasterio${m.alive ? ` · ${m.monks} monjes` : ' · en ruinas'}</div></div></div>`;
    h += this.kv([
      ['Lugar', g ? this.lg(g) : '—'],
      ['Fundado', fmtYear(m.y0)],
      ['Fundador', this.lpp(s.chars[m.by])],
      ['Fe', this.lr(s.religions[m.rel])],
      ['Llegados de', this.lc(s.cities[m.from])],
      !m.alive && ['Destruido', fmtYear(m.died)],
    ]);
    if (g && g.myth) h += `<div class="legend-box">${esc(g.myth)}</div>`;
    if (m.books.length) h += '<h3>BIBLIOTECA</h3>' + m.books.map(b => `<div class="row"><span class="grow">✎ Libros de ${this.lf(s.factions[b.f])}</span><span class="num">${esc(PX.ERAS[b.era].n)}</span></div>`).join('');
    h += '<h3>HISTORIA</h3>' + m.hist.map(x => `<div class="row"><span class="num" style="width:44px">${x.y}</span><span class="grow" style="white-space:normal">${esc(x.t)}</span></div>`).join('');
    h += '<h3>CRÓNICA</h3>' + this.events(this.mentions('m', m.id), 15);
    return h;
  };

  // bloques añadidos a la ficha de ciudad
  U.cityExtra = function (c) {
    const s = this.sim;
    let h = '';
    if (!c.alive) return h;
    const life = s.cityLife(c);
    const ep = s.cityEpithet(c);
    if (life.districts.length || life.guilds.length) {
      h += '<h3>VIDA EN LA CIUDAD</h3>';
      h += `<p>${esc(c.name)}${ep ? ', ' + esc(ep) + ',' : ''} es ${c.level >= 4 ? 'una gran ciudad' : c.level >= 2 ? 'una ciudad' : 'un pueblo'} de ${fmtNum(c.pop)} almas. ${life.districts.length ? 'Sus lugares más conocidos son ' + esc(life.districts.join(', ').replace(/, ([^,]*)$/, ' y $1')) + '.' : ''}</p>`;
      if (life.guilds.length) h += `<p class="small">${life.guilds.map(g => '⚒ ' + esc(g)).join(' · ')}</p>`;
    }
    const arts = (s.artifacts || []).filter(a => !a.lost && a.city === c.id);
    if (arts.length) h += '<h3>TESOROS</h3>' + arts.map(a => `<div class="row"><span class="grow">${AICON[a.k]} ${this.la(a)}</span><span class="num">${a.y}</span></div>`).join('');
    const heroes = (s.heroes || []).map(id => s.chars[id]).filter(ch => ch && ch.city === c.id);
    if (heroes.length) h += '<h3>HÉROES DEL PUEBLO</h3>' + heroes.slice(-6).map(ch => `<div class="row">${this.pp(ch)}<span class="grow">${this.lp(ch)}<br><span class="muted small">${esc(ch.role)} · ${ch.born + 20}</span></span></div>`).join('');
    return h;
  };

  // bloques añadidos a la ficha de personaje
  U.charExtra = function (ch) {
    const s = this.sim;
    let h = '';
    if (ch.motto) h += `<div class="quote">«${esc(ch.motto)}» <span class="muted">— su lema</span></div>`;
    if (ch.lastWords) h += `<div class="quote">«${esc(ch.lastWords)}» <span class="muted">— sus últimas palabras</span></div>`;
    if (ch.love) { const l = s.chars[ch.love.with]; if (l) h += `<div class="why"><b>${ch.love.k === 'fuga' ? 'Amor y fuga.' : 'Amor secreto.'}</b> ${this.lp(l)}, ${esc((l.role || '').toLowerCase())}. <span class="muted">${ch.love.y}</span></div>`; }
    const arts = (s.artifacts || []).filter(a => a.maker === ch.id);
    if (arts.length) h += `<div class="small" style="margin-top:6px">${arts.map(a => AICON[a.k] + ' ' + this.la(a)).join(' · ')}</div>`;
    return h;
  };
})();

// ───────── modo rol
(function () {
  'use strict';
  const U = PX.UI.prototype, $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // casa que se puede encarnar desde la ficha abierta
  U.playableHouse = function (r) {
    const s = this.sim; if (!r || !s) return -1;
    if (r.k === 'h') return s.houses[r.id] && s.houses[r.id].members.some(id => s.chars[id].died == null) ? r.id : -1;
    if (r.k === 'p') { const c = s.chars[r.id]; return c && c.died == null && c.house >= 0 ? c.house : -1; }
    if (r.k === 'f') { const f = s.factions[r.id]; return f && f.alive && f.house >= 0 && s.chars[f.ruler] && s.chars[f.ruler].house === f.house ? f.house : -1; }
    return -1;
  };
  const _nav = U.navBar;
  U.navBar = function () {
    let h = _nav.call(this);
    const s = this.sim, hid = this.playableHouse(this.cur);
    const mine = s.player && s.player.house === hid;
    if (hid >= 0 && !mine) h = h.replace(/<\/div>$/, `<button data-act="play" data-id="${hid}" class="play" title="Encarna esta dinastía y decide en los momentos clave">♛ Vivir esta dinastía</button></div>`);
    else if (mine) h = h.replace(/<\/div>$/, `<button class="play on" data-act="noop" title="Es tu dinastía">♛ Tu dinastía</button></div>`);
    return h;
  };
  U.onAct = function (act, b) {
    const s = this.sim;
    if (act === 'play') {
      const hid = +b.dataset.id;
      if (s.player && !confirm(`Dejarás de guiar a la Casa ${s.houses[s.player.house].name}. ¿Continuar?`)) return;
      if (s.startPlay(hid)) {
        const h = s.houses[hid];
        this.follow.add('h:' + hid);
        const f = s.playerRealm(); if (f) this.follow.add('f:' + f.id);
        this.toast && this.toast(`Ahora guías a la Casa ${h.name}.`);
        this.setTab('world');
      }
    }
    if (act === 'quitplay') { if (confirm('¿Dejar de guiar a esta dinastía?')) { s.stopPlay(); $('#decision').classList.add('hidden'); this.refresh(true); } }
    if (act === 'decide') {
      const res = s.decide(+b.dataset.i);
      const box = $('#decision .dec-box');
      if (res) { $('#decision').dataset.res = '1'; box.querySelector('.dec-opts').innerHTML = `<p class="dec-res">${esc(res)}</p><button class="dec-ok" data-act="decok">Continuar</button>`; }
      else this.closeDecision();
      if (s.pending) this.showDecision();
      this.refresh(true);
    }
    if (act === 'decok') { this.closeDecision(); if (s.pending) this.showDecision(); }
  };
  U.closeDecision = function () { $('#decision').classList.add('hidden'); if (this.onResume) this.onResume(); };
  U.showDecision = function () {
    const s = this.sim, d = s.pending; if (!d) return;
    const el = $('#decision');
    if (!el.classList.contains('hidden') && el.dataset.id === String(d.y + d.k)) return;
    el.dataset.id = d.y + d.k; el.dataset.res = '';
    const h = s.player ? s.houses[s.player.house] : null;
    const pc = d.portrait != null && d.portrait >= 0 ? s.chars[d.portrait] : null;
    el.querySelector('.dec-box').innerHTML = `<div class="dec-top">${h ? `<img class="coat" src="${PX.coatURL(h.coat)}">` : ''}<div><div class="dec-y">${PX.fmtYear(d.y)}${h ? ' · Casa ' + esc(h.name) : ''}</div><h2>${esc(d.title)}</h2></div>${pc ? PX.portraitHTML(s, pc, 'big') : ''}</div>`
      + `<div class="dec-txt">${this.para(d.text)}</div>`
      + `<div class="dec-opts">${d.opts.map((o, i) => `<button data-act="decide" data-i="${i}"><b>${i + 1}. ${esc(o.t)}</b>${o.hint ? `<span>${esc(o.hint)}</span>` : ''}</button>`).join('')}</div>`
      + (d.k !== 'fin' ? `<div class="dec-foot"><a data-act="quitplay">Dejar de guiar esta dinastía</a></div>` : '');
    el.classList.remove('hidden');
  };

  // una ventana abierta que ya no corresponde a ninguna decisión pendiente se cierra sola
  const _refresh = U.refresh;
  U.refresh = function (force) {
    const el = $('#decision');
    if (el && !el.classList.contains('hidden') && !el.dataset.res) { const d = this.sim && this.sim.pending; if (!d || el.dataset.id !== String(d.y + d.k)) { el.classList.add('hidden'); if (d) this.showDecision(); } }
    return _refresh.call(this, force);
  };
  // panel «Tu dinastía» en la pestaña Mundo
  const _world = U.renderWorld;
  U.renderWorld = function () {
    _world.call(this);
    const s = this.sim; if (!s || !s.player) return;
    const pl = s.player, h = s.houses[pl.house], hd = s.playerHead(), f = s.playerRealm();
    const el = $('#tab-world .hero'); if (!el) return;
    const gens = pl.heads.map(x => s.chars[x.id]).filter(Boolean);
    let b = `<div class="mydyn"><div class="md-head"><img class="coat" src="${PX.coatURL(h.coat)}"><div class="grow"><div class="muted small">TU DINASTÍA · desde el ${pl.since}</div>${this.lh(h)}<div class="small">${hd ? this.lpp(hd, true) + ` · ${s.age(hd)} años` : 'extinta'}</div>${f ? `<div class="small">${s.playerRules() ? 'Gobierna' : 'En la corte de'} ${this.lf(f)}</div>` : ''}</div></div>`;
    b += `<div class="small muted">Prestigio ${PX.fmtNum(h.prestige)} · ${gens.length} generación${gens.length > 1 ? 'es' : ''} · ${pl.log.length} decisiones${f ? ` · ${Math.round(f.gold)} de oro` : ''}</div>`;
    if (gens.length > 1) b += `<div class="small">${gens.length > 5 ? '… › ' : ''}${gens.slice(-5).map(c => this.lp(c)).join(' › ')}</div>`;
    if (pl.log.length) b += pl.log.slice(-3).reverse().map(x => `<div class="small md-dec"><b>${x.y}</b> ${esc(x.t)}: <i>${esc(x.c)}</i></div>`).join('');
    b += '</div>';
    el.insertAdjacentHTML('afterend', b);
  };
})();

// ───────── mapa del pasado
(function () {
  'use strict';
  const U = PX.UI.prototype, $ = s => document.querySelector(s);
  U.openPast = function (y) {
    const s = this.sim; if (!s || !s.mapHist || !s.mapHist.length) return;
    if (this.onPause) this.onPause();
    const H = s.mapHist, r = $('#tb-range');
    r.min = H[0].y; r.max = H[H.length - 1].y; r.step = 1;
    if (!this._tbWired) {
      this._tbWired = true;
      r.oninput = () => this.setPast(+r.value);
      $('#tb-close').onclick = () => this.closePast();
      $('#tb-play').onclick = () => this.playPast();
    }
    $('#timebar').classList.remove('hidden');
    this.setPast(y != null ? y : H[0].y);
  };
  U.setPast = function (y) {
    const s = this.sim, m = s.mapAt(y); if (!m) return;
    this.rend.pastY = m.y; this.rend.ovKey = '';
    $('#tb-range').value = m.y;
    $('#tb-year').textContent = PX.fmtYear(m.y);
    const a = s.worldAges().find(a => m.y >= a.y0 && m.y <= a.y1) || s.worldAges().slice(-1)[0];
    $('#tb-age').textContent = a ? a.n : '';
    $('#app').classList.add('past');
  };
  U.closePast = function () {
    this.stopPast();
    this.rend.pastY = null; this.rend.ovKey = '';
    $('#timebar').classList.add('hidden');
    $('#app').classList.remove('past');
  };
  U.stopPast = function () { if (this._pastT) { clearInterval(this._pastT); this._pastT = null; $('#tb-play').textContent = '▶'; } };
  U.playPast = function () {
    if (this._pastT) return this.stopPast();
    const s = this.sim, H = s.mapHist;
    let i = H.findIndex(m => m.y >= this.rend.pastY); if (i < 0 || i >= H.length - 1) i = 0;
    $('#tb-play').textContent = '❚❚';
    this._pastT = setInterval(() => { i++; if (i >= H.length) { this.stopPast(); return; } this.setPast(H[i].y); }, 140);
  };
  const _act = U.onAct;
  U.onAct = function (act, b) { if (act === 'past') return this.openPast(); return _act.call(this, act, b); };
})();
