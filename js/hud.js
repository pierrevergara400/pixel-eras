// Interfaz renovada: panel Mundo, Historia del mundo, Atlas, buscador global, seguimiento y leyenda del mapa.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const U = PX.UI.prototype;
  const { fmtNum, fmtYear, rgbCss, shade } = PX;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ROM = n => { const v = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]; let s = ''; for (const [a, r] of v) while (n >= a) { s += r; n -= a; } return s; };
  PX.century = y => 'Siglo ' + ROM(Math.floor((Math.max(1, y) - 1) / 100) + 1);
  const KIND = { f: 'Reino', p: 'Personaje', h: 'Casa', c: 'Ciudad', u: 'Cultura', r: 'Religión', w: 'Guerra', e: 'Suceso', t: 'Lugar', g: 'Geografía', a: 'Tesoro', m: 'Monasterio' };
  const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

  // ───────── utilidades
  U.refLabel = function (r) {
    const s = this.sim; if (!r || !s) return '';
    switch (r.k) {
      case 'f': return s.factions[r.id] ? s.factions[r.id].name : '';
      case 'p': return s.chars[r.id] ? s.charName(s.chars[r.id]) : '';
      case 'h': return s.houses[r.id] ? 'Casa ' + s.houses[r.id].name : '';
      case 'c': return s.cities[r.id] ? s.cities[r.id].name : '';
      case 'u': return s.cultures[r.id] ? s.cultures[r.id].name : '';
      case 'r': return s.religions[r.id] ? s.religions[r.id].name : '';
      case 'w': return s.wars[r.id] ? s.wars[r.id].name : '';
      case 'e': return 'Suceso';
      case 't': return 'Lugar';
      case 'g': return s.geo && s.geo[r.id] ? s.geo[r.id].name || '' : '';
      case 'a': return s.artifacts && s.artifacts[r.id] ? s.artifacts[r.id].name : '';
      case 'm': return s.sites && s.sites[r.id] ? s.sites[r.id].name : '';
    }
    return '';
  };
  U.isFollowed = function (r) { return !!r && this.follow.has(r.k + ':' + r.id); };
  U.toggleFollow = function (r) {
    if (!r || !'fphcurw'.includes(r.k)) return;
    const k = r.k + ':' + r.id;
    if (this.follow.has(k)) this.follow.delete(k); else this.follow.add(k);
    this.refresh(true);
  };
  // un suceso afecta a algo que sigues
  U.followHit = function (e) {
    if (!this.follow.size) return null;
    for (const p of e.parts) if (typeof p === 'object' && this.follow.has(p.k + ':' + p.id)) return p;
    return null;
  };

  // ───────── secciones plegables
  U.sectionize = function (el) {
    let closed = false;
    for (const n of el.children) {
      if (n.tagName === 'H3') {
        const t = n.textContent.trim();
        n.classList.add('sec-h'); n.dataset.sec = t;
        closed = this.collapsed.has(t);
        n.classList.toggle('closed', closed);
        continue;
      }
      if (closed) n.classList.add('sec-hidden');
    }
  };

  // ───────── barra de navegación del inspector
  U.navBar = function () {
    const r = this.cur;
    const crumbs = this.hist.slice(-3).map((h, i, a) => `<a class="crumb" data-act="hist" data-i="${this.hist.length - a.length + i}">${esc(this.refLabel(h).slice(0, 18))}</a>`).join('<span class="sep">›</span>');
    const canF = this.canFollow ? this.canFollow(r) : r && 'fphcurw'.includes(r.k);
    const on = this.isFollowed(r);
    return `<div class="navbar"><button data-act="back" title="Atrás (Alt+←)"${this.hist.length ? '' : ' disabled'}>◀</button><button data-act="fwd" title="Adelante (Alt+→)"${this.fwd.length ? '' : ' disabled'}>▶</button><span class="crumbs">${crumbs}</span>`
      + (canF ? `<button data-act="follow" class="fol${on ? ' on' : ''}" title="Seguir: avisos y crónica propia (F)">${on ? '★ Siguiendo' : '☆ Seguir'}</button>` : '')
      + `<button data-act="center" title="Ver en el mapa (C)">⌖</button></div>`;
  };

  // ───────── MUNDO
  U.renderWorld = function () {
    const s = this.sim, el = $('#tab-world');
    const pop = s.worldPop() || 1;
    const alive = s.factions.filter(f => f.alive);
    const ages = s.worldAges();
    const age = ages[ages.length - 1];
    let nr = 0; for (const r of s.religions) if (r.alive) nr++;
    const wars = s.wars.filter(w => w.active);
    let h = `<div class="hero"><div class="hero-y">${fmtYear(s.year)} · ${esc(PX.century(s.year))}</div><div class="hero-n">${esc(age ? age.n : 'Los comienzos')}</div><div class="muted">${esc(PX.ERAS[s.humanAge ? s.kno?.worldEra ?? s.leadingEra() : s.leadingEra()].n)}${age && age.y0 > 1 ? ` · desde el ${fmtYear(age.y0)}` : ''}</div></div>`;
    let nl = 0, nd = 0; for (const u of s.cultures) if (u.alive && u.cities > 0) { if (u.dialect) nd++; else nl++; }
    const T = (ico, v, l, cls) => `<div class="${cls || ''}"><i>${ico}</i><b>${v}</b><span>${l}</span></div>`;
    h += `<div class="tiles">${T('☺', fmtNum(pop), 'habitantes')}${T('⚑', alive.length, 'Estados')}${T('⌂', s.aliveCities, 'ciudades')}${T('⚔', wars.length, 'guerras', wars.length ? 'hot' : '')}${T('✝', nr, 'religiones')}${T('✎', nl + (nd ? `<small>+${nd}</small>` : ''), nd ? 'lenguas +dial.' : 'lenguas')}</div>`;
    h += `<canvas class="spark" id="spark" width="360" height="70"></canvas><div class="legend">Población mundial (amarillo) y número de Estados (rojo)</div>`;
    // seguidos
    const fol = [...this.follow].map(k => { const [kk, id] = k.split(':'); return { k: kk, id: +id }; });
    if (!fol.length) h += '<p class="hint">☆ Consejo: sigue un reino, personaje o casa desde su ficha para ver aquí sus noticias.</p>';
    else {
      h += '<h3>SIGUES</h3>';
      h += fol.map(r => {
        let last = null; for (let i = s.chron.length - 1; i >= 0 && i > s.chron.length - 4000; i--) { const e = s.chron[i]; if (e.imp >= 1 && e.parts.some(p => typeof p === 'object' && p.k === r.k && p.id === r.id)) { last = e; break; } }
        return `<div class="fcard"><div>${this.refLink(r)} <a class="x" data-act="unfollow" data-key="${r.k}:${r.id}" title="Dejar de seguir">✕</a></div>${last ? this.entryHTML(last) : '<p class="muted">Sin noticias.</p>'}</div>`;
      }).join('');
      h += `<label class="opt"><input type="checkbox" id="opt-autopause"${this.autoPause ? ' checked' : ''}> Pausar cuando ocurra algo importante a lo que sigues</label>`;
    }
    // el mundo ahora: lo que está pasando
    const now = [];
    for (const f of alive) { const ru = s.chars[f.ruler]; if (ru && ru.conqueror && ru.died == null) now.push(`<div class="now-card conq"><span class="ni">⚔</span><div><b>Un gran conquistador</b><br>${this.pp(ru)} ${this.lp(ru, true)} lleva ${this.lf(f)} de ${ru.conqC0 || '?'} a ${f.cities.length} ciudades desde el ${ru.conqueror}.</div></div>`); }
    for (const f of alive) if (f.gov === 'hegemonia') now.push(`<div class="now-card heg"><span class="ni">♛</span><div><b>Hegemonía</b><br>${this.lf(f)} domina el ${Math.round(f.cities.length / Math.max(1, s.aliveCities) * 100)}% del mundo${f.hegY ? ' desde el ' + f.hegY : ''}.</div></div>`);
    for (const pt of (s.partitions || []).filter(p => !p.unified && !p.ended && s.year - p.y < 200).slice(-2)) {
      const lv = pt.realms.filter(id => s.factions[id].alive);
      if (lv.length >= 2) now.push(`<div class="now-card part"><span class="ni">✂</span><div><b>${pt.diadocos ? 'Los sucesores' : 'La Partición'} de ${esc(pt.base)}</b><br>${lv.slice(0, 4).map(id => this.lf(s.factions[id])).join(', ')} se disputan la herencia (${s.year - pt.y} años).</div></div>`);
    }
    const nt = (s.tongues || []).slice(-1)[0];
    if (nt && s.year - nt.y < 120) { const u = s.cultures[nt.id], p0 = s.cultures[nt.from]; now.push(`<div class="now-card lang"><span class="ni">✎</span><div><b>${u.dialect ? 'Un dialecto nuevo' : 'Una lengua nueva'}</b><br>El ${this.ref({ k: 'u', id: u.id, n: PX.tongueAdj(u) })} nació del ${this.ref({ k: 'u', id: p0.id, n: PX.tongueAdj(p0) })} en el ${nt.y}.</div></div>`); }
    for (const f of alive) if (f.closed > s.year) { now.push(`<div class="now-card iso"><span class="ni">⚓</span><div><b>Un reino cerrado</b><br>${this.lf(f)} vive de espaldas al mundo desde el ${f.closedY}.</div></div>`); break; }
    if (now.length) h += '<h3>EL MUNDO AHORA</h3>' + now.slice(0, 5).join('');
    // formas de gobierno
    const gc = new Map(); for (const f of alive) gc.set(f.gov, (gc.get(f.gov) || 0) + 1);
    h += '<h3>FORMAS DE GOBIERNO</h3><div class="govs">' + [...gc.entries()].sort((a, b) => b[1] - a[1]).map(([g, n]) => `<span class="chip" title="${esc(PX.GOV[g].d)}"><b>${n}</b> ${esc(PX.GOV[g].n)}</span>`).join('') + '</div>';
    // potencias
    const top = alive.slice().sort((a, b) => b.pop - a.pop).slice(0, 6);
    h += '<h3>GRANDES POTENCIAS</h3>' + top.map(f => {
      const ru = s.chars[f.ruler]; const pct = f.pop / pop * 100;
      return `<div class="row">${ru ? this.pp(ru) : ''}<span class="grow">${this.lf(f)}<br><span class="muted small">${esc(PX.GOV[f.gov].n)}${f.ideo ? ' · ' + esc(PX.IDEO[f.ideo].n) : ''} · ${ru ? esc(s.titleOf(ru) + ' ' + s.charName(ru)) : ''}</span><span class="bar"><i style="width:${Math.min(100, pct)}%;background:${f.css}"></i></span></span><span class="num">${Math.round(pct)}%<br>${f.cities.length} ciud.</span></div>`;
    }).join('');
    // guerras
    if (wars.length) h += '<h3>GUERRAS EN CURSO</h3>' + wars.slice(0, 8).map(w => {
      const A = s.factions[w.att[0]], D = s.factions[w.def[0]];
      const sc = Math.max(-100, Math.min(100, w.score || 0));
      return `<div class="row"><span class="grow">${this.lw(w)}<br><span class="muted small">${A ? esc(A.name) : '?'} contra ${D ? esc(D.name) : '?'} · ${s.year - w.start} años</span><span class="bar war"><i style="left:${sc < 0 ? 50 + sc / 2 : 50}%;width:${Math.max(1, Math.abs(sc) / 2)}%"></i></span></span></div>`;
    }).join('');
    // personajes
    const nb = s.notables(8);
    if (nb.length) h += '<h3>PERSONAJES DEL MOMENTO</h3>' + nb.map(c => {
      const bits = [];
      if (c.rulerOf >= 0 && s.factions[c.rulerOf]) bits.push(s.titleOf(c) + ' de ' + s.factions[c.rulerOf].baseName);
      if (c.legend) bits.push(c.legend.map(l => '«' + PX.LEGEND[l.k].n[c.female ? 1 : 0] + '»').join(' '));
      if (c.role) bits.push(c.role);
      return `<div class="row">${this.pp(c)}<span class="grow">${this.lp(c)}<br><span class="muted small">${esc(bits.join(' · '))} · ${s.age(c)} años</span></span></div>`;
    }).join('');
    // hechos recientes
    const big = []; for (let i = s.chron.length - 1; i >= 0 && big.length < 8; i--) if (s.chron[i].imp >= 3) big.push(s.chron[i]);
    h += '<h3>ÚLTIMOS GRANDES HECHOS</h3>' + (big.length ? big.map(e => this.entryHTML(e)).join('') : '<p class="muted">Aún no ha ocurrido nada memorable.</p>');
    this.paint(el, h);
    this.drawSpark();
  };
  U.refLink = function (r) {
    const s = this.sim;
    switch (r.k) {
      case 'f': return this.lf(s.factions[r.id]);
      case 'p': return this.pp(s.chars[r.id]) + ' ' + this.lp(s.chars[r.id], true);
      case 'h': return this.lh(s.houses[r.id]);
      case 'c': return this.lc(s.cities[r.id]);
      case 'u': return this.lu(s.cultures[r.id]);
      case 'r': return this.lr(s.religions[r.id]);
      case 'w': return this.lw(s.wars[r.id]);
    }
    return '';
  };
  U.paint = function (el, h) {
    const st = el.scrollTop;
    el.innerHTML = h.replace(/<h3>([^<]*)<\/h3>/g, (m, t) => '<h3>' + t.normalize('NFD').replace(/[̀-ͯ]/g, '') + '</h3>');
    this.sectionize(el);
    el.scrollTop = st;
  };
  U.drawSpark = function () {
    const cv = document.getElementById('spark'); if (!cv) return;
    const g = cv.getContext('2d'), s = this.sim, H = s.hist;
    g.fillStyle = '#0d0b09'; g.fillRect(0, 0, cv.width, cv.height);
    if (H.length < 2) return;
    let maxP = 1, maxF = 1; for (const h of H) { if (h.pop > maxP) maxP = h.pop; if (h.nf > maxF) maxF = h.nf; }
    const plot = (key, max, col) => {
      g.fillStyle = col;
      for (let x = 0; x < cv.width; x++) {
        const h = H[Math.floor(x / cv.width * (H.length - 1))];
        g.fillRect(x, cv.height - 2 - Math.round(h[key] / max * (cv.height - 6)), 1, 2);
      }
    };
    plot('nf', maxF, '#d9533f');
    plot('pop', maxP, '#f1c94b');
  };

  // ───────── HISTORIA DEL MUNDO
  U.renderHistory = function () {
    const s = this.sim, el = $('#tab-history');
    const ages = s.worldAges();
    let h = '<h2>HISTORIA DEL MUNDO</h2><div class="sub">Qué Estados dominaron cada época. Pasa el ratón por el gráfico; clic abre un Estado, Mayús+clic muestra el mapa de ese año.</div>';
    h += `<button class="btn-past" data-act="past">⌛ Ver el mapa del pasado</button>`;
    h += '<canvas id="powers" width="372" height="170"></canvas><div id="powers-tip" class="legend">&nbsp;</div>';
    h += '<h3>EDADES DEL MUNDO</h3>';
    if (!ages.length) h += '<p class="muted">La historia acaba de empezar.</p>';
    h += ages.slice().reverse().map((a, i) => {
      const f = a.fid >= 0 ? s.factions[a.fid] : null;
      const pr = a.pair ? a.pair.map(id => this.lf(s.factions[id])).join(' · ') : '';
      const evs = s.ageEvents(a, 5);
      return `<div class="age${i === 0 ? ' now' : ''}"><div class="age-h"><span class="num">${a.y0}–${i === 0 ? 'hoy' : a.y1}</span> <b>${esc(a.n)}</b></div>${f ? '<div>' + this.lf(f) + '</div>' : pr ? '<div>' + pr + '</div>' : ''}<p>${esc(a.desc)}</p>${evs.length ? '<div class="age-ev">' + evs.map(e => this.entryHTML(e, true)).join('') + '</div>' : ''}</div>`;
    }).join('');
    const eras = (s.eraFirst || []).map((v, i) => [v, i]).filter(([v]) => v != null);
    if (eras.length) h += '<h3>EL PROGRESO</h3>' + eras.map(([v, i]) => { const f = s.factions[v]; const y = s.eraFirstY && s.eraFirstY[i]; return `<div class="row"><span class="num" style="width:50px">${y != null ? y : ''}</span><span class="grow"><b>${esc(PX.ERAS[i].n)}</b>${f ? ' · primero: ' + this.lf(f) : ''}</span></div>`; }).join('');
    this.paint(el, h);
    this.drawPowers();
  };
  U.powerModel = function () {
    const s = this.sim, H = s.powerHist || [];
    const peak = new Map();
    for (const h of H) for (const [id, n] of h.d) peak.set(id, Math.max(peak.get(id) || 0, n / Math.max(1, h.tot)));
    const top = [...peak.entries()].sort((a, b) => b[1] - a[1]).slice(0, 14).map(x => x[0]);
    return { H, top };
  };
  U.drawPowers = function () {
    const cv = document.getElementById('powers'); if (!cv) return;
    const g = cv.getContext('2d'), s = this.sim;
    const { H, top } = this.powerModel();
    const W = cv.width, Hh = cv.height - 12;
    g.fillStyle = '#0d0b09'; g.fillRect(0, 0, W, cv.height);
    this._pw = null;
    if (H.length < 2) return;
    const cols = [];
    for (let x = 0; x < W; x++) {
      const h = H[Math.floor(x / (W - 1) * (H.length - 1))];
      const map = new Map(h.d.map(e => [e[0], e[1]]));
      let y = Hh; const bands = [];
      for (const id of top) {
        const n = map.get(id); if (!n) continue;
        const hh = n / Math.max(1, h.tot) * Hh;
        g.fillStyle = s.factions[id].css; g.fillRect(x, Math.round(y - hh), 1, Math.ceil(hh));
        bands.push([id, y - hh, y]); y -= hh;
      }
      g.fillStyle = '#3a332b'; g.fillRect(x, 0, 1, Math.max(0, Math.round(y)));
      cols.push({ y: h.y, bands });
    }
    // edades
    const ages = s.worldAges(), y0 = H[0].y, y1 = H[H.length - 1].y;
    g.fillStyle = '#f1c94b';
    for (const a of ages) { const x = Math.round((a.y0 - y0) / Math.max(1, y1 - y0) * (W - 1)); if (x > 0) g.fillRect(x, 0, 1, Hh); }
    g.fillStyle = '#a8987e'; g.font = '12px VT323, monospace';
    for (let k = 1000; k < y1; k += 1000) { const x = Math.round((k - y0) / Math.max(1, y1 - y0) * (W - 1)); g.fillRect(x, Hh, 1, 4); g.fillText(String(k), Math.min(W - 26, x + 2), cv.height - 1); }
    this._pw = cols;
  };
  U.powerAt = function (ev) {
    const cv = document.getElementById('powers'); if (!cv || !this._pw) return null;
    const r = cv.getBoundingClientRect();
    const x = Math.floor((ev.clientX - r.left) / r.width * cv.width), y = (ev.clientY - r.top) / r.height * cv.height;
    const col = this._pw[Math.max(0, Math.min(this._pw.length - 1, x))]; if (!col) return null;
    const b = col.bands.find(b => y >= b[1] && y <= b[2]);
    return { y: col.y, f: b ? this.sim.factions[b[0]] : null };
  };

  // ───────── ATLAS
  const CATS = [['f', 'Estados'], ['p', 'Personajes'], ['h', 'Casas'], ['c', 'Ciudades'], ['u', 'Culturas'], ['l', 'Lenguas'], ['r', 'Religiones'], ['w', 'Guerras'], ['g', 'Geografía'], ['a', 'Tesoros'], ['s', 'Saber']];
  U.buildAtlas = function () {
    const bar = $('#atlas-bar');
    bar.innerHTML = CATS.map(([k, n]) => `<button data-cat="${k}"${k === this.atlasCat ? ' class="on"' : ''}>${n}</button>`).join('') +
      `<div class="atlas-q"><input id="atlas-q" placeholder="Filtrar por nombre…"><label><input type="checkbox" id="atlas-dead"> desaparecidos</label></div>`;
    bar.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { this.atlasCat = b.dataset.cat; bar.querySelectorAll('[data-cat]').forEach(x => x.classList.toggle('on', x === b)); this.atlasKey = ''; this.renderAtlas(); });
    $('#atlas-q').oninput = e => { this.atlasQ = norm(e.target.value.trim()); this.atlasKey = ''; this.renderAtlas(); };
    $('#atlas-dead').onchange = e => { this.atlasDead = e.target.checked; this.atlasKey = ''; this.renderAtlas(); };
  };
  U.renderAtlas = function () {
    const s = this.sim, el = $('#atlas-list'); if (!s) return;
    const key = this.atlasCat + '|' + this.atlasQ + '|' + this.atlasDead + '|' + Math.floor(s.year / 5);
    if (key === this.atlasKey) return;
    this.atlasKey = key;
    const q = this.atlasQ, D = this.atlasDead;
    const m = n => !q || norm(n).includes(q);
    const pop = s.worldPop() || 1;
    let rows = [], h = '';
    switch (this.atlasCat) {
      case 'f': rows = s.factions.filter(f => (f.alive || D) && m(f.name)).sort((a, b) => (b.alive - a.alive) || (b.alive ? b.pop - a.pop : b.peakPop - a.peakPop)).slice(0, 200).map(f => {
        const ru = s.chars[f.ruler];
        return f.alive ? `<div class="row">${ru ? this.pp(ru) : ''}<span class="grow">${this.lf(f)}<br><span class="muted small">${esc(PX.GOV[f.gov].n)} · ${esc(PX.ERAS[f.era].n)}${f.ideo ? ' · ' + esc(PX.IDEO[f.ideo].n) : ''}${f.overlord >= 0 ? ' · vasallo' : ''}</span></span><span class="num">${f.cities.length} ciud.<br>${fmtNum(f.pop)}</span></div>`
          : `<div class="row"><span class="grow">${this.lf(f)}</span><span class="num">${f.founded}–${f.died} · máx. ${f.peakCities} ciud.</span></div>`;
      }); break;
      case 'p': {
        let list;
        if (!q) list = D ? s.chars.filter(c => c.died != null && (c.legend || c.rulerOf >= 0 && c.reignEnd - c.reignStart >= 30)).slice(-150).reverse() : s.notables(120);
        else { list = []; for (let i = s.chars.length - 1; i >= 0 && list.length < 150; i--) { const c = s.chars[i]; if ((D || c.died == null) && m(s.charName(c))) list.push(c); } }
        rows = list.map(c => `<div class="row">${this.pp(c)}<span class="grow">${this.lp(c, true)}<br><span class="muted small">${c.died != null ? fmtYear(c.born) + '–' + c.died : s.age(c) + ' años'}${c.legend ? ' · «' + esc(PX.LEGEND[c.legend[0].k].n[c.female ? 1 : 0]) + '»' : ''}${c.role ? ' · ' + esc(c.role) : ''}</span></span></div>`);
        break;
      }
      case 'h': rows = s.houses.filter(x => (x.rulers > 0 || q) && m(x.name)).sort((a, b) => b.prestige - a.prestige).slice(0, 150).map(x => `<div class="row"><span class="grow">${this.lh(x)}</span><span class="num">${x.rulers} gob. · ${fmtNum(x.prestige)} prest.</span></div>`); break;
      case 'c': rows = s.cities.filter(c => (c.alive || D) && m(c.name)).sort((a, b) => (b.alive - a.alive) || b.pop - a.pop).slice(0, 200).map(c => `<div class="row"><span class="grow">${this.lc(c)} <span class="muted small">${c.alive ? esc(PX.LEVEL_NAME[c.level]) + ' · ' + esc(s.factions[c.faction].name) : 'ruinas'}</span></span><span class="num">${c.alive ? fmtNum(c.pop) : ''}</span></div>`); break;
      case 'u': rows = s.cultures.filter(u => (u.alive || D) && m(u.name)).sort((a, b) => b.pop - a.pop).slice(0, 200).map(u => `<div class="row"><span class="grow">${this.lu(u)} <span class="muted small">${u.style && PX.STYLES[u.style] ? esc(PX.STYLES[u.style].n) : ''}${u.home && PX.ENV ? ' · ' + esc(PX.ENV[u.home].n) : ''}</span></span><span class="num">${u.alive ? Math.round(u.pop / pop * 100) + '% · ' + u.cities + ' ciud.' : u.founded + '–' + (u.died || '')}</span></div>`); break;
      case 'l': {
        // árbol de lenguas: familias, lenguas hijas y dialectos
        const kids = new Map(); for (const u of s.cultures) if (u.parent >= 0) { let a = kids.get(u.parent); if (!a) kids.set(u.parent, a = []); a.push(u); }
        const live = new Map(); const L = u => { if (live.has(u.id)) return live.get(u.id); let v = u.alive && u.cities > 0 ? u.pop : 0; for (const k of kids.get(u.id) || []) v += L(k); live.set(u.id, v); return v; };
        const fams = s.cultures.filter(u => u.parent < 0 && (D || L(u) > 0)).sort((a, b) => L(b) - L(a));
        const node = (u, d) => {
          if (!D && L(u) === 0) return '';
          if (q && d > 0 && !m(u.name) && !m(PX.tongueAdj(u))) { let any = ''; for (const k of kids.get(u.id) || []) any += node(k, d + 1); return any; }
          const lx = PX.lexOf(s, u, false);
          const tag = u.dialect ? '<span class="tag dial">dialecto</span>' : u.tongueY ? '<span class="tag lang">lengua</span>' : '';
          const st = u.alive && u.cities > 0 ? `${Math.max(1, Math.round(u.pop / pop * 100))}% · ${u.cities} ciud.` : '<span class="muted">extinta</span>';
          let o = `<div class="ltree" style="padding-left:${6 + d * 14}px"><span class="lsw" style="background:${PX.langCss(s, u)}"></span><span class="grow">${this.ref({ k: 'u', id: u.id, n: PX.tongueName(u) })} ${tag}<br><span class="muted small">«${esc(lx.rey)}» rey · «${esc(lx.agua)}» agua · ${u.tongueY || u.founded}</span></span><span class="num">${st}</span></div>`;
          for (const k of (kids.get(u.id) || []).sort((a, b) => L(b) - L(a))) o += node(k, d + 1);
          return o;
        };
        h += '<p class="hint">Cada pueblo habla su propia lengua; las sangrías muestran de cuál desciende. Los dialectos se convierten en lenguas con los siglos.</p>';
        rows = fams.slice(0, 60).map(u => '<div class="lfam">' + node(u, 0) + '</div>');
        break;
      }
      case 'r': rows = s.religions.filter(r => (r.alive || (D && !r.folk)) && m(r.name)).sort((a, b) => b.followers - a.followers).slice(0, 200).map(r => `<div class="row"><span class="grow">${this.lr(r)}</span><span class="num">${r.alive ? Math.round(r.followers / pop * 100) + '% · ' + r.cities + ' ciud.' : r.founded + '–' + r.died}</span></div>`); break;
      case 'w': rows = s.wars.filter(w => (w.active || D || q) && m(w.name)).sort((a, b) => (b.active - a.active) || b.start - a.start).slice(0, 200).map(w => `<div class="row"><span class="grow">${this.lw(w)}<br><span class="muted small">${w.start}–${w.end || 'en curso'} · ${w.captured} ciudades tomadas</span></span></div>`);
        if (!D && !q && !rows.length) h += '<p class="muted">No hay guerras en curso. Marca «desaparecidos» para ver las pasadas.</p>'; break;
      case 'g': {
        const order = ['tierra', 'isla', 'oceano', 'mar', 'golfo', 'lago', 'rio', 'monte', 'desierto', 'selva', 'bosque'];
        rows = (s.geo || []).filter(g => g.name && m(g.name)).sort((a, b) => order.indexOf(a.k) - order.indexOf(b.k) || b.size - a.size).map(g => `<div class="row"><span class="grow">${PX.GEO_ICON[g.k]} ${this.lg(g)} <span class="muted small">${esc(PX.GEO_KIND[g.k].n)} · nombrado en ${g.y0}</span></span><span class="num">${g.size}</span></div>`);
        const ms = (s.sites || []).filter(x => (x.alive || D) && m(x.name));
        if (ms.length) rows.push('<h3>MONASTERIOS</h3>', ...ms.map(x => `<div class="row"><span class="grow">✝ ${this.L('m', x.id, x.name, '#e8d8ff', !x.alive)} <span class="muted small">${x.alive ? x.monks + ' monjes' : 'en ruinas'}${x.books.length ? ' · ' + x.books.length + ' bibliotecas salvadas' : ''}</span></span><span class="num">${x.y0}</span></div>`));
        if (!rows.length && !q) h += '<p class="muted">Ningún lugar tiene nombre todavía.</p>';
        break;
      }
      case 'a': rows = (s.artifacts || []).filter(a => (!a.lost || D || q) && m(a.name)).sort((a, b) => a.lost - b.lost || a.y - b.y).map(a => `<div class="row"><span class="grow">${PX.ART_ICON[a.k]} ${this.la(a)}<br><span class="muted small">${a.lost ? 'perdido desde ' + a.lostY : 'en manos de ' + esc(s.factions[a.f].name)}${a.museum ? ' · museo' : ''}</span></span><span class="num">${a.y}</span></div>`);
        if (!rows.length && !q) h += '<p class="muted">Todavía no hay tesoros. Marca «desaparecidos» para ver los perdidos.</p>'; break;
      case 's': {
        const ids = Object.entries(s.ideos || {}).sort((a, b) => a[1].y - b[1].y);
        if (ids.length) h += '<h3>IDEOLOGÍAS</h3>' + ids.map(([k, v]) => { const n = s.factions.filter(f => f.alive && f.ideo === k).length; return `<div class="row"><span class="num" style="width:44px">${v.y}</span><span class="grow" style="white-space:normal"><b>${esc(PX.IDEO[k].n)}</b> · «${esc(v.book)}», de ${this.lp(s.chars[v.by])}<br><span class="muted small">${esc(PX.IDEO[k].d)} ${n ? n + (n > 1 ? ' Estados la siguen.' : ' Estado la sigue.') : 'Ningún Estado la sigue.'}</span></span></div>`; }).join('');
        const fi = Object.entries(s.firstInv || {}).sort((a, b) => a[1].y - b[1].y).filter(([k]) => m(PX.INV_BY[k].n));
        h += '<h3>GRANDES INVENTOS</h3>' + (fi.length ? fi.map(([k, v]) => `<div class="row"><span class="num" style="width:44px">${v.y}</span><span class="grow"><b>${esc(PX.INV_BY[k].n)}</b> · ${this.lp(s.chars[v.by])} <span class="muted">(${esc(s.factions[v.f].name)})</span></span></div>`).join('') : '<p class="muted">Todavía nadie ha inventado nada.</p>');
        break;
      }
    }
    if (this.atlasCat !== 's') h = `<div class="muted small" style="margin:2px 0 6px">${rows.length}${rows.length >= 150 ? '+' : ''} resultados</div>` + h + rows.join('');
    this.paint(el, h);
  };

  // ───────── buscador global
  U.openSearch = function () {
    if (!this.sim) return;
    $('#search').classList.remove('hidden');
    const inp = $('#search-in'); inp.value = ''; inp.focus();
    this.searchSel = 0; this.searchRes = [];
    $('#search-res').innerHTML = '<p class="muted">Escribe el nombre de un reino, personaje, casa, ciudad, cultura, religión o guerra.</p>';
  };
  U.closeSearch = function () { $('#search').classList.add('hidden'); };
  U.runSearch = function (txt) {
    const s = this.sim, q = norm(txt.trim());
    if (q.length < 2) { this.searchRes = []; $('#search-res').innerHTML = ''; return; }
    const res = [];
    const add = (k, id, n, sub, score) => { const nn = norm(n); const i = nn.indexOf(q); if (i < 0) return; res.push({ k, id, n, sub, sc: score + (i === 0 ? 50 : 0) + (nn === q ? 100 : 0) }); };
    for (const f of s.factions) add('f', f.id, f.name, f.alive ? PX.GOV[f.gov].n : `${f.founded}–${f.died}`, (f.alive ? 40 : 10) + (norm(f.baseName).startsWith(q) ? 55 : 0));
    for (const c of s.cities) add('c', c.id, c.name, c.alive ? s.factions[c.faction].name : 'ruinas', c.alive ? 25 : 5);
    for (const x of s.houses) if (x.rulers > 0 || x.prestige > 10) add('h', x.id, 'Casa ' + x.name, x.rulers + ' gobernantes', 20);
    for (const u of s.cultures) add('u', u.id, u.name, 'cultura', u.alive ? 22 : 6);
    for (const r of s.religions) add('r', r.id, r.name, 'religión', r.alive ? 22 : 6);
    for (const w of s.wars) add('w', w.id, w.name, `${w.start}–${w.end || '…'}`, w.active ? 30 : 8);
    for (const g of s.geo || []) if (g.name) add('g', g.id, g.name, PX.GEO_KIND[g.k].n, 24);
    for (const a of s.artifacts || []) add('a', a.id, a.name, a.lost ? 'perdido' : 'tesoro', 26);
    for (const m of s.sites || []) add('m', m.id, m.name, m.alive ? 'monasterio' : 'ruinas', 24);
    let nc = 0;
    for (let i = s.chars.length - 1; i >= 0 && nc < 400; i--) {
      const c = s.chars[i], n = s.charName(c);
      if (norm(n).includes(q)) { nc++; add('p', c.id, n, (c.rulerOf >= 0 ? s.titleOf(c) + ' · ' : '') + (c.died != null ? `${c.born}–${c.died}` : s.age(c) + ' años'), (c.died == null ? 20 : 4) + (c.rulerOf >= 0 ? 10 : 0) + (c.legend ? 15 : 0)); }
    }
    res.sort((a, b) => b.sc - a.sc);
    this.searchRes = res.slice(0, 40); this.searchSel = 0;
    this.paintSearch();
  };
  U.paintSearch = function () {
    $('#search-res').innerHTML = this.searchRes.length ? this.searchRes.map((r, i) => `<div class="sres${i === this.searchSel ? ' sel' : ''}" data-i="${i}"><span class="kind">${KIND[r.k]}</span><span class="grow">${esc(r.n)}</span><span class="muted small">${esc(r.sub || '')}</span></div>`).join('') : '<p class="muted">Sin resultados.</p>';
    const sel = $('#search-res .sel'); if (sel) sel.scrollIntoView({ block: 'nearest' });
  };
  U.pickSearch = function (i) {
    const r = this.searchRes[i]; if (!r) return;
    this.closeSearch();
    this.inspect({ k: r.k, id: r.id }); this.focusRef({ k: r.k, id: r.id });
  };

  // ───────── leyenda del mapa
  U.renderLegend = function () {
    const s = this.sim, el = $('#legend'), mode = this.rend.mode;
    if (!s || !['politico', 'religion', 'cultura', 'idioma', 'casas', 'titulos'].includes(mode)) { el.classList.add('hidden'); return; }
    const acc = new Map();
    for (const c of s.cities) {
      if (!c.alive) continue;
      const f = s.factions[c.faction];
      let k, ref;
      if (mode === 'politico') { const L = s.liegeOf ? s.liegeOf(f) : f; k = 'f' + L.id; ref = { k: 'f', id: L.id, n: L.baseName, col: L.css }; }
      else if (mode === 'titulos') { const d = s.duchyOfCity && s.duchyOfCity(c); const t = d && d.parent >= 0 ? s.titles[d.parent] : null; if (!t) continue; k = 'i' + t.id; ref = { k: 'i', id: t.id, n: s.tname(t), col: rgbCss(t.color) }; }
      else if (mode === 'religion') { const r = s.religions[c.religion]; k = 'r' + r.id; ref = { k: 'r', id: r.id, n: r.name, col: r.css }; }
      else if (mode === 'cultura') { const u = s.cultures[c.culture]; k = 'u' + u.id; ref = { k: 'u', id: u.id, n: u.name, col: u.css }; }
      else if (mode === 'idioma') { const u = s.cultures[c.culture]; k = 'l' + u.id; ref = { k: 'u', id: u.id, n: PX.tongueName(u) + (u.dialect ? ' (dialecto)' : ''), col: PX.langCss(s, u) }; }
      else { if (f.house < 0) continue; const hh = s.houses[f.house]; k = 'h' + hh.id; ref = { k: 'h', id: hh.id, n: 'Casa ' + hh.name, col: rgbCss(hh._col || PX.houseColor(hh)) }; }
      const a = acc.get(k); if (a) a.p += c.pop; else acc.set(k, Object.assign(ref, { p: c.pop }));
    }
    const tot = [...acc.values()].reduce((a, b) => a + b.p, 0) || 1;
    const top = [...acc.values()].sort((a, b) => b.p - a.p).slice(0, 7);
    const T = { titulos: 'Reinos de jure', politico: 'Reinos y sus vasallos', religion: 'Religiones', cultura: 'Culturas', idioma: 'Lenguas', casas: 'Casas reinantes' }[mode];
    el.innerHTML = `<div class="lg-t">${T}</div>` + top.map(r => `<div class="lg-r"><span class="sw" style="background:${r.col}"></span><a class="lk" data-k="${r.k}" data-id="${r.id}">${esc(r.n)}</a><span class="muted">${Math.round(r.p / tot * 100)}%</span></div>`).join('') + (acc.size > 7 ? `<div class="muted small">y ${acc.size - 7} más</div>` : '');
    el.classList.remove('hidden');
  };
})();
