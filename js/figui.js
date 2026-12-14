// PIXEL ERAS · fase 11: interfaz de las grandes figuras (personajes de hoy, obras, inmortales, vida de la ciudad)
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const U = PX.UI.prototype, $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const ico = (k, c) => (PX.ico ? PX.ico(k, c) : '');
  const WK = { libro: 'book', maestra: 'star', obra: 'starO', viaje: 'anchor', casa: 'coin', negocio: 'coin', mision: 'faith', milagro: 'faith', reforma: 'scroll', prohibida: 'scroll' };

  U.figCard = function (ch) {
    const s = this.sim, last = ch.fig.works[ch.fig.works.length - 1];
    const c = s.cities[ch.city];
    return `<div class="figcard">${this.pp(ch)}<div class="grow"><div>${this.lp(ch)}</div><div class="muted small">${ico(PX.FIG_ICON[ch.fig.k])} ${esc(ch.role)}${c ? ' · ' + this.lc(c) : ''} · ${s.age(ch)} años</div>${last ? `<div class="small fc-w">«${esc(last.n)}» <span class="muted">${last.y}</span></div>` : '<div class="small muted">Aún no ha dado que hablar.</div>'}</div></div>`;
  };

  // ── panel Ahora: personajes de hoy
  const _rw = U.renderWorld;
  U.renderWorld = function () {
    _rw.call(this);
    const s = this.sim, root = $('#tab-world'); if (!s || !root) return;
    const old = root.querySelector('.figsec'); if (old) old.remove();
    const figs = s.livingFigures ? s.livingFigures(6) : [];
    if (!figs.length) return;
    const html = `<div class="figsec"><h3>${ico('person')} PERSONAJES DE HOY</h3><div class="figgrid">${figs.map(ch => this.figCard(ch)).join('')}</div></div>`;
    const anchor = [...root.querySelectorAll('h3')].find(h => /ÚLTIMOS HITOS/.test(h.textContent));
    if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else root.insertAdjacentHTML('beforeend', html);
  };

  // ── ficha de persona: obras y legado
  const _pc = U.pChar;
  U.pChar = function (ch) {
    let h = _pc.call(this, ch);
    if (!ch || !ch.fig) return h;
    const s = this.sim;
    let b = `<h3>${ico(PX.FIG_ICON[ch.fig.k])} OBRA · ${esc(PX.FIG_N[ch.fig.k].toUpperCase())}</h3>`;
    b += this.kv([
      ['Fama', String(Math.round(ch.fame || 0))],
      ch.master >= 0 && s.chars[ch.master] && ['Maestro', this.lp(s.chars[ch.master])],
      ch.disciples && ch.disciples.length && ['Discípulos', ch.disciples.map(id => this.lp(s.chars[id])).join(', ')],
    ]);
    if (ch.fig.works.length) b += ch.fig.works.map(w => `<div class="row work">${ico(WK[w.k] || 'starO')}<span class="grow">«${esc(w.n)}»${w.k === 'maestra' ? ' <span class="tag lang">obra maestra</span>' : ''}</span><span class="num">${w.y}</span></div>`).join('');
    else b += '<p class="muted small">Todavía no ha creado nada que se recuerde.</p>';
    const legacy = [];
    for (const c of s.cities) {
      if (c.school && c.school.by === ch.id) legacy.push(`Fundó ${c.school.a || 'la'} ${esc(c.school.n)} en ${this.lc(c)}`);
      if (c.bank && c.bank.by === ch.id) legacy.push(`Fundó la ${esc(c.bank.n)} en ${this.lc(c)}`);
    }
    for (const sh of s.shrines || []) if (sh.ch === ch.id) legacy.push(`Su tumba en ${this.lc(s.cities[sh.city])} es lugar de peregrinación`);
    if (legacy.length) b += `<div class="small legacy">${legacy.join('<br>')}</div>`;
    const i = h.indexOf('<h3');
    return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b;
  };

  // ── ficha de ciudad: su vida cultural
  const _pcity = U.pCity;
  U.pCity = function (c) {
    let h = _pcity.call(this, c);
    const s = this.sim;
    const parts = [];
    if (c.school) parts.push(`<div class="row">${ico('book')}<span class="grow">${esc(c.school.n)} <span class="muted small">desde el ${c.school.y}${s.chars[c.school.by] ? ' · fundada por ' + this.lp(s.chars[c.school.by]) : ''}</span></span></div>`);
    if (c.bank) parts.push(`<div class="row">${ico('coin')}<span class="grow">${esc(c.bank.n)} <span class="muted small">desde el ${c.bank.y}</span></span></div>`);
    for (const sh of s.shrines || []) if (sh.city === c.id) parts.push(`<div class="row">${ico('faith')}<span class="grow">Santuario de ${this.lp(s.chars[sh.ch])} <span class="muted small">${this.lr(s.religions[sh.rel])}</span></span></div>`);
    for (const o of (c.art || []).slice(-6)) parts.push(`<div class="row">${ico('star')}<span class="grow">«${esc(o.n)}» <span class="muted small">${s.chars[o.by] ? this.lp(s.chars[o.by]) : ''}</span></span><span class="num">${o.y}</span></div>`);
    const figs = (s.figures || []).map(id => s.chars[id]).filter(ch => ch && ch.fig && ch.city === c.id).slice(-6);
    if (figs.length) parts.push(figs.map(ch => this.figCard(ch)).join(''));
    if (!parts.length) return h;
    const b = `<h3>${ico('star')} VIDA DE LA CIUDAD</h3>` + parts.join('');
    const i = h.indexOf('<h3');
    return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b;
  };

  // ── Atlas: los inmortales de la historia
  const _ra = U.renderAtlas;
  U.renderAtlas = function () {
    const k0 = this.atlasKey;
    _ra.call(this);
    if (this.atlasKey === k0 || this.atlasCat !== 'p' || this.atlasQ) return;
    const s = this.sim, el = $('#atlas-list'); if (!s || !el) return;
    const im = s.immortals ? s.immortals(15) : [];
    if (!im.length) return;
    el.insertAdjacentHTML('afterbegin', `<h3>${ico('star')} INMORTALES</h3><p class="hint">Quienes cambiaron el mundo sin llevar corona.</p>` + im.map(ch => `<div class="row">${this.pp(ch)}<span class="grow">${this.lp(ch, true)}<br><span class="muted small">${ico(PX.FIG_ICON[ch.fig.k])} ${esc(ch.role)} · ${ch.died != null ? PX.fmtYear(ch.born) + '–' + ch.died : 'vive'} · ${ch.fig.works.length} obra${ch.fig.works.length === 1 ? '' : 's'}</span></span><span class="num">${Math.round(ch.fame)}</span></div>`).join('') + `<h3>${ico('person')} PERSONAJES</h3>`);
  };
})();

// ───────── fase 12: sociedad y religión viva en las fichas
(function () {
  'use strict';
  const U = PX.UI.prototype;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const ico = k => (PX.ico ? PX.ico(k) : '');
  const MOOD = m => (m < 0.3 ? 'contentos' : m < 0.45 ? 'inquietos' : m < 0.6 ? 'descontentos' : 'furiosos');
  U.classBar = function (cls, mood) {
    const CL = PX.CLASSES.filter(k => cls[k] > 0.004);
    const bar = `<div class="clsbar">${CL.map(k => `<span style="flex:${cls[k]};background:${PX.CLASS[k].c}" title="${PX.CLASS[k].n} ${Math.round(cls[k] * 100)}%"></span>`).join('')}</div>`;
    const rows = CL.sort((a, b) => cls[b] - cls[a]).map(k => `<div class="row cls"><i class="sw" style="background:${PX.CLASS[k].c}"></i><span class="grow">${PX.CLASS[k].n}</span><span class="num">${Math.round(cls[k] * 100)}%</span>${mood ? `<span class="mood m${mood[k] < 0.3 ? 0 : mood[k] < 0.45 ? 1 : mood[k] < 0.6 ? 2 : 3}">${MOOD(mood[k])}</span>` : ''}</div>`).join('');
    return bar + rows;
  };
  const insert = (h, b) => { const i = h.indexOf('<h3'); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b; };
  const _pc = U.pCity;
  U.pCity = function (c) {
    let h = _pc.call(this, c);
    if (!c.cls || !c.alive) return h;
    let b = `<h3>${ico('person')} SOCIEDAD</h3>` + this.classBar(c.cls, c.mood);
    if (c.unrest != null) b += `<div class="small muted">Malestar: <b style="color:${c.unrest > 0.42 ? '#e07050' : c.unrest > 0.3 ? '#e0c060' : '#8fd08a'}">${Math.round(c.unrest * 100)}%</b>${c.unrest > 0.42 ? ' · riesgo de revuelta' : ''}</div>`;
    if (c.barrios && c.barrios.length) b += `<div class="small muted">Barrios que fueron ciudades: ${c.barrios.slice(-8).map(esc).join(', ')}</div>`;
    return insert(h, b);
  };
  const _pf = U.pFaction;
  U.pFaction = function (f) {
    let h = _pf.call(this, f);
    const s = this.sim; if (!f.alive) return h;
    const tot = {}; let n = 0;
    for (const id of f.cities) { const c = s.cities[id]; if (!c.cls) continue; for (const k of PX.CLASSES) tot[k] = (tot[k] || 0) + c.cls[k] * c.pop; n += c.pop; }
    if (!n) return h;
    for (const k of PX.CLASSES) tot[k] /= n;
    const R = f.reforms ? Object.keys(f.reforms) : [];
    const RN = { codigo: 'Código de leyes', servidumbre: 'Fin de la servidumbre', esclavitud: 'Abolición de la esclavitud', escuela: 'Escuela pública', sufragio: 'Sufragio universal', sanidad: 'Sanidad pública', derechos: 'Declaración de derechos' };
    let b = `<h3>${ico('person')} SOCIEDAD</h3>` + this.classBar(tot);
    if (R.length) b += `<div class="small">${R.map(k => `<span class="tag lang">${esc(RN[k] || k)} · ${f.reforms[k]}</span>`).join(' ')}</div>`;
    return insert(h, b);
  };
  const _pr = U.pReligion;
  U.pReligion = function (r) {
    let h = _pr.call(this, r);
    const s = this.sim;
    let b = '';
    if (r.orders && r.orders.length) b += `<h3>${ico('faith')} ÓRDENES</h3>` + r.orders.map(o => `<div class="row">${ico('faith')}<span class="grow">${esc(o.n)}${o.gone ? ' <span class="muted small">(extinguida)</span>' : ''}<br><span class="muted small">fundada en ${this.lc(s.cities[o.c])} en el ${o.y}${o.by >= 0 ? ' por ' + this.lp(s.chars[o.by]) : ''}</span></span></div>`).join('');
    if (r.councils && r.councils.length) b += `<h3>${ico('scroll')} CONCILIOS</h3>` + r.councils.map(k => `<div class="row"><span class="grow">Concilio de ${this.lc(s.cities[k.c])} <span class="muted small">sobre ${esc(k.t)}</span></span><span class="num">${k.y}</span></div>`).join('');
    const sh = (s.shrines || []).filter(x => x.rel === r.id);
    if (sh.length) b += `<h3>${ico('star')} SANTUARIOS</h3>` + sh.slice(-8).map(x => `<div class="row"><span class="grow">Tumba de ${this.lp(s.chars[x.ch])} en ${this.lc(s.cities[x.city])}</span><span class="num">${x.y}</span></div>`).join('');
    return b ? insert(h, b) : h;
  };
})();
