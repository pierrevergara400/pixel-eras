// PIXEL ERAS · fase 13, bloque 2: los Estados envejecen. Auge, apogeo, decadencia y crisis;
// a veces un gran Estado se derrumba y arrastra a su región a unos siglos oscuros, hasta que renace.
// Las rebeliones que fracasan pronto no ensucian la crónica.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, ERAS = PX.ERAS;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const has = (a, x) => a && a.indexOf(x) >= 0;
  const BAD = ['incapaz', 'perezoso', 'loco', 'codicioso', 'cruel'], GOOD = ['justo', 'sabio', 'diligente', 'carismatico'];

  PX.PHASE = {
    auge: { n: 'Auge', c: '#7fd07a', d: 'Un Estado joven y vigoroso: sus instituciones funcionan y sus soldados creen en la victoria.' },
    apogeo: { n: 'Apogeo', c: '#f1c94b', d: 'En la cumbre de su poder. Todavía nadie habla de decadencia.' },
    decadencia: { n: 'Decadencia', c: '#e8964a', d: 'La corte se enriquece, las provincias se alejan y los ejércitos ya no son lo que eran.' },
    crisis: { n: 'Crisis', c: '#e0483a', d: 'Todo cruje. Una derrota, una peste o una mala cosecha pueden derrumbarlo.' },
  };
  P.phaseOf = function (f) {
    const d = f.decay || 0;
    return d < 0.2 ? 'auge' : d < 0.45 ? 'apogeo' : d < 0.7 ? 'decadencia' : 'crisis';
  };
  const young = (s, f) => f.parent >= 0 && f.founded > 1 && s.year - f.founded < 30;

  // ── por qué decae: las causas, en palabras
  P.decayCauses = function (f) {
    const y = this.year, out = [];
    const age = y - (f.renewY || f.founded);
    if (age > 250) out.push(`el mismo régimen llevaba ${age} años en el poder y la corte se había llenado de favoritos`);
    if (f.cities.length > 25) out.push(`${f.cities.length} ciudades eran demasiadas para gobernarlas desde un solo trono`);
    if (this.foreignShare(f) > 0.3) out.push('la mitad de sus súbditos hablaba otra lengua y rezaba a otros dioses');
    const ru = this.chars[f.ruler];
    if (ru && ru.died == null) { const t = ru.traits.find(k => BAD.indexOf(k) >= 0); if (t) out.push(`${ru.name} era ${PX.TRAITS[t].n.toLowerCase()}`); }
    if (f.wars) out.push('las guerras vaciaban el tesoro');
    if (!out.length) out.push('las viejas familias se repartían los cargos y nadie quería cambiar nada');
    return out;
  };

  // ── el paso de los años (cada década)
  P.decayStep = function () {
    const y = this.year, r = this.rng;
    for (const f of this.factions) {
      if (!f.alive || !f.cities.length) continue;
      if (f.decay == null) { f.decay = 0.05; f._lastHouse = f.house; }
      const n = f.cities.length;
      let d = 0.005 + Math.min(0.02, n / 60 * 0.012) + this.foreignShare(f) * 0.008;
      if (y - (f.renewY || f.founded) > 300) d += 0.004;
      if (f.wars) d += 0.003;
      const ru = this.chars[f.ruler];
      if (ru && ru.died == null) { for (const t of ru.traits) { if (BAD.indexOf(t) >= 0) d += 0.006; if (GOOD.indexOf(t) >= 0) d -= 0.006; } }
      if (f.golden > 0) d -= 0.03;
      if (n <= 2) d *= 0.5;
      const before = f.decay;
      // una dinastía nueva trae gente nueva
      if (f.house >= 0 && f._lastHouse != null && f.house !== f._lastHouse) { f.decay *= 0.7; f.renewY = y; f.renewWhy = 'una dinastía nueva llegó al trono con gente nueva'; }
      f._lastHouse = f.house;
      f.decay = clamp(f.decay + d, 0, 1);
      // cambios de fase que cuentan
      if (n >= 8 && before < 0.45 && f.decay >= 0.45 && y - (f.declineY || -999) > 150) {
        f.declineY = y;
        this.log(3, 'politica', ['Comienza la decadencia de ', this.art(f), this.rf(f), '.'], 'Nadie lo vio entonces, pero los cronistas posteriores lo situaron aquí: ' + this.decayCauses(f).slice(0, 2).join(', y ') + '.');
      } else if (n >= 6 && before >= 0.45 && f.decay < 0.3) {
        this.log(3, 'politica', [this.art(f, true), this.rf(f), ' se renueva y deja atrás su decadencia.'], f.renewWhy ? 'Fue posible porque ' + f.renewWhy + '.' : 'Una nueva generación tomó las riendas.');
        f.renewWhy = null;
      }
      // el derrumbe
      const since = y - (this.lastCollapse || 0);
      if (f.decay >= 0.72 && n >= 10 && since > 700 && r.chance(0.035 + (since > 1500 ? 0.2 : 0) + (f.wars ? 0.03 : 0))) this.collapse(f);
    }
  };

  // un régimen nuevo, una revolución o un siglo de oro rejuvenecen el Estado
  const _cg = P.changeGov;
  P.changeGov = function (f, g, how, why) {
    const r = _cg.call(this, f, g, how, why);
    if (how !== 'down' && f.decay != null) { f.decay *= 0.55; f.renewY = this.year; f.renewWhy = 'un régimen nuevo barrió a la vieja corte'; }
    return r;
  };

  // ── efectos
  const _st = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _st.call(this, f, c);
    const d = f.decay || 0;
    if (d < 0.2) s += 0.03;
    s -= 0.2 * Math.max(0, d - 0.35);
    if (young(this, f)) s += 0.08;
    return s;
  };
  const _te = P.ethosTech;
  P.ethosTech = function (f) {
    let t = _te.call(this, f);
    t -= 0.25 * Math.max(0, (f.decay || 0) - 0.45);
    if (f.darkUntil > this.year) t -= 0.6;
    return t;
  };
  const _uf = P.updateFactions;
  P.updateFactions = function () {
    _uf.call(this);
    for (const f of this.factions) {
      if (!f.alive) continue;
      const d = f.decay || 0;
      let m = 1 - 0.35 * Math.max(0, d - 0.4);
      if (d < 0.2) m *= 1.08;
      if (young(this, f)) m *= 1.3; // fervor de los recién nacidos
      f.mil = Math.max(1, f.mil * m);
    }
  };

  // ── el derrumbe y los siglos oscuros
  P.collapse = function (f) {
    const r = this.rng, y = this.year;
    const cap = this.cities[f.capital]; if (!cap) return;
    const cs = f.cities.map(id => this.cities[id]).filter(c => c.alive);
    const n0 = cs.length, era0 = f.era, causes = this.decayCauses(f);
    const k = clamp(Math.round(n0 / 6), 3, 7);
    const seeds = [];
    while (seeds.length < k - 1) {
      let best = null, bd = -1;
      for (const c of cs) {
        if (c === cap || seeds.indexOf(c) >= 0) continue;
        let dd = Math.hypot(c.x - cap.x, c.y - cap.y) + (c.land !== cap.land ? 25 : 0);
        for (const s of seeds) dd = Math.min(dd, Math.hypot(c.x - s.x, c.y - s.y) + (c.land !== s.land ? 25 : 0));
        if (dd > bd) { bd = dd; best = c; }
      }
      if (!best) break; seeds.push(best);
    }
    const groups = seeds.map(s => [s]);
    for (const c of cs) {
      if (c === cap || seeds.indexOf(c) >= 0) continue;
      let bi = -1, bd = Math.hypot(c.x - cap.x, c.y - cap.y) * 0.85 + (c.land !== cap.land ? 25 : 0);
      seeds.forEach((s, i) => { const dd = Math.hypot(c.x - s.x, c.y - s.y) + (c.land !== s.land ? 25 : 0); if (dd < bd) { bd = dd; bi = i; } });
      if (bi >= 0) groups[bi].push(c);
    }
    // los pedazos se separan sin guerra: el centro ya no tiene con qué impedirlo
    const L = this.log, newFs = [];
    this.log = function () { return null; };
    try {
      for (const g of groups) { if (g.length < 2) continue; f.mil = 0; const nf = this.secede(f, g[0], g, g[0].land !== cap.land); if (nf) newFs.push(nf); }
    } finally { this.log = L; }
    if (!newFs.length) return;
    this.lastCollapse = y;
    f.decay = 0.35; f.renewY = y; f.collapsed = y;
    // la región entera se hunde con él
    let dark = null;
    if (era0 >= 2 && era0 <= 6) {
      const R = 16 + Math.sqrt(n0) * 2;
      const fs = new Set();
      for (const c of this.cities) {
        if (!c.alive || Math.hypot(c.x - cap.x, c.y - cap.y) > R) continue;
        c.pop = Math.max(40, Math.round(c.pop * r.range(0.55, 0.78)));
        c.stability = Math.min(c.stability, 0.45);
        fs.add(c.faction);
      }
      for (const id of fs) {
        const g = this.factions[id]; if (!g || !g.alive || g.era < 2 || g.era > 6) continue;
        g.era -= 1;
        g.tp = ERAS[g.era].tp + (ERAS[g.era + 1].tp - ERAS[g.era].tp) * 0.3;
        g.darkUntil = y + r.int(150, 250);
      }
      dark = { id: (this.darkAges || (this.darkAges = [])).length, n: `los Siglos Oscuros de ${f.baseName}`, y0: y, y1: null, x: cap.x, y: cap.y, R, f: f.id, era0, fs: [...fs] };
      this.darkAges.push(dark);
    }
    const parts = ['Se derrumba ', this.art(f), this.rf(f), `: de sus ${n0} ciudades nacen ${newFs.length + 1} Estados, entre ellos `];
    newFs.slice(0, 3).forEach((nf, i) => parts.push(i ? (i === Math.min(3, newFs.length) - 1 ? ' y ' : ', ') : '', this.art(nf), this.rf(nf)));
    parts.push(dark ? `. Comienzan ${dark.n}.` : '.');
    this.log(3, 'politica', parts, 'Llevaba generaciones pudriéndose: ' + causes.slice(0, 2).join(', y ') + '. ' + (dark ? `Al romperse, se cortaron los caminos, las ciudades se vaciaron y en pocas generaciones se olvidó lo que antes sabía cualquier artesano. Su gente retrocedió a ${ERAS[Math.max(1, era0 - 1)].n.toLowerCase()}.` : 'Las provincias dejaron de obedecer una tras otra, sin que nadie pudiera impedirlo.'));
  };

  P.darkStep = function () {
    const y = this.year;
    for (const d of this.darkAges || []) {
      if (d.y1 != null || y - d.y0 < 150) continue;
      let best = null, se = 0, sp = 0;
      for (const c of this.cities) { if (!c.alive || Math.hypot(c.x - d.x, c.y - d.y) > d.R) continue; const g = this.factions[c.faction]; if (!g || !g.alive) continue; se += g.era * c.pop; sp += c.pop; if (!best || g.cities.length > best.cities.length) best = g; }
      if (!best || !sp) continue;
      if (se / sp >= d.era0 - 0.15 || y - d.y0 > 450) {
        d.y1 = y;
        this.log(3, 'cultura', ['Terminan ', d.n, `, tras ${y - d.y0} años: `, this.art(best), this.rf(best), ' recupera el saber perdido.'], 'Copistas, viajeros y maestros volvieron a encontrar en viejos libros y en tierras lejanas lo que sus abuelos habían olvidado. Empezó un renacimiento.');
      }
    }
  };

  // ── las rebeliones que fracasan pronto no dejan huella en la crónica
  const _df = P.destroyFaction;
  P.destroyFaction = function (f) {
    const n0 = this.chron.length;
    _df.call(this, f);
    const life = this.year - f.founded;
    if (f.merged != null || f.founded <= 1 || life >= 20 || f.peakCities > 5 || f.parent < 0) return;
    const hit = e => e.parts.some(p => p && typeof p === 'object' && p.k === 'f' && p.id === f.id);
    for (let i = this.chron.length - 1, k = 0; i >= 0 && k < 4000; i--, k++) {
      const e = this.chron[i]; if (e.y < f.founded) break;
      if (e.imp >= 2 && e.imp <= 3 && hit(e)) e.imp = 1;
    }
    if (this.chron.length > n0) { const e = this.chron[this.chron.length - 1]; if (hit(e) && e.imp < 4) e.imp = 1; }
  };

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    if (this.year % 10 === 4) this.decayStep();
    if (this.year % 10 === 6) this.darkStep();
  };

  // ───────── interfaz: la fase de cada Estado en su ficha
  const U = PX.UI && PX.UI.prototype; if (!U) return;
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const insert = (h, b) => { const i = h.indexOf('<h3'); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b; };
  const _pf = U.pFaction;
  U.pFaction = function (f) {
    const h = _pf.call(this, f);
    const s = this.sim; if (!f.alive || f.decay == null) return h;
    const k = s.phaseOf(f), ph = PX.PHASE[k];
    const pct = Math.round(f.decay * 100);
    let b = `<h3>${PX.ico ? PX.ico('hourglass') : ''} CICLO DE VIDA</h3><div class="phase"><b style="color:${ph.c}">${ph.n}</b> <span class="muted small">· desgaste ${pct}%</span></div><div class="phbar"><i style="width:${pct}%;background:${ph.c}"></i></div><p class="small">${esc(ph.d)}</p>`;
    if (f.decay >= 0.35) b += `<p class="small muted">Por qué: ${esc(s.decayCauses(f).join('; '))}.</p>`;
    if (f.darkUntil > s.year) b += `<p class="small" style="color:#e8964a">Vive unos siglos oscuros: el saber avanza a duras penas.</p>`;
    return insert(h, b);
  };
})();
