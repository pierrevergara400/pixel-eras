// Fase 17 · memoria colectiva e identidad de los pueblos. Los pueblos recuerdan: el imperio que fue suyo, el yugo extranjero,
// el día en que se libraron, la fe perseguida, el aliado que ayudó y el que traicionó, la hambruna, la derrota, la edad de oro,
// el exilio, la tierra de los padres. Los recuerdos viven en la CULTURA (no en el Estado: sobreviven a su caída), se debilitan
// con los siglos salvo que algo los sostenga (un monumento, una fe, un cantar, una fiesta) y empujan la política: restauraciones
// de imperios, disputas por la herencia, revanchas e irredentismos, renacimientos culturales, regionalismo, pueblos mestizos
// y reclamaciones de tesoros.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI && PX.UI.prototype, GOV = PX.GOV;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const agoTxt = n => (n <= 0 ? 'este año' : n === 1 ? 'hace 1 año' : 'hace ' + n + ' años');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
  const dl = m => (m.art === 'la ' ? 'de la ' : m.art === 'los ' ? 'de los ' : m.art === 'las ' ? 'de las ' : 'del ') + m.name; // «del Imperio de X» / «de la República de X»

  // ───────── catálogo de tipos de recuerdo (otros módulos pueden usarlo)
  const CAT = {
    gloria: { n: 'Gloria perdida', ico: '♛', c: '#f1c94b', pos: 1, v: 'recuerda con nostalgia', t: m => (m.art === 'la ' ? 'la antigua ' : 'el antiguo ') + m.name },
    ocupacion: { n: 'Ocupación', ico: '⛓', c: '#c0584a', pos: 0, v: 'resiste el yugo de', t: m => 'el dominio ' + dl(m) },
    independencia: { n: 'Independencia', ico: '⚑', c: '#7fe08a', pos: 1, v: 'celebra', t: m => 'la independencia de ' + m.name },
    persecucion: { n: 'Persecución', ico: '✠', c: '#b08adf', pos: 0, v: 'no perdona las persecuciones de', t: m => 'las persecuciones ' + dl(m) },
    alianza: { n: 'Amistad', ico: '⚭', c: '#6fc3e8', pos: 1, v: 'recuerda la amistad con', t: m => 'la amistad con ' + m.name },
    traicion: { n: 'Traición', ico: '✂', c: '#d9764a', pos: 0, v: 'no olvida la traición de', t: m => 'la traición de ' + m.name },
    hambruna: { n: 'Gran hambruna', ico: '∅', c: '#d8b060', pos: 0, v: 'llora la hambruna de', t: m => 'la gran hambruna de ' + m.name },
    humillacion: { n: 'Humillación', ico: '⚔', c: '#e0483a', pos: 0, v: 'quiere revancha contra', t: m => 'la derrota ante ' + m.name },
    edad_dorada: { n: 'Edad de oro', ico: '☉', c: '#ffe08a', pos: 1, v: 'añora la edad de oro de', t: m => 'la edad de oro ' + dl(m) },
    exilio: { n: 'Exilio', ico: '➳', c: '#9aa7b8', pos: 0, v: 'sueña con volver tras la caída de', t: m => 'el exilio tras la caída ' + dl(m) },
    liberacion: { n: 'Liberación', ico: '✦', c: '#8fe0c0', pos: 1, v: 'agradece su liberación a', t: m => 'la liberación de ' + m.name + (m.by ? ', con ayuda de ' + m.by : '') },
    tierra_perdida: { n: 'Tierra perdida', ico: '⌂', c: '#e08a50', pos: 0, v: 'reclama', t: m => 'la tierra perdida de ' + m.name },
  };
  PX.MEM = CAT;
  const SUS = { monumento: 'sostenido por sus monumentos', fe: 'sostenido por la fe', cantar: 'sostenido por los cantares', fiesta: 'sostenido por su fiesta' };

  // ───────── estado y caché
  const XS = s => s.memX || (s.memX = { al: {}, occ: {}, lost: {}, hyb: {}, cul: {}, claims: [], lastRest: -999, lastRen: -999, lastHyb: -999, lastClaim: -999, lastFest: -999, lastWar: -999 });
  const MS = s => s.memories || (s.memories = []);
  const CACHE = new WeakMap();
  const cache = s => {
    const v = s.memVer || 0; let c = CACHE.get(s);
    if (c && c.v === v && c.n === MS(s).length) return c;
    c = { v, n: MS(s).length, by: new Map(), stab: new Map(), res: new Map() };
    for (const m of MS(s)) {
      let a = c.by.get(m.cul); if (!a) c.by.set(m.cul, a = []); a.push(m);
      if (m.k === 'ocupacion' && m.int >= 25) { let r = c.res.get(m.cul); if (!r) c.res.set(m.cul, r = []); r.push(m); }
      if (m.k === 'independencia' && m.int >= 25) c.stab.set(m.cul, Math.max(c.stab.get(m.cul) || 0, m.int * 0.0004));
    }
    CACHE.set(s, c);
    return c;
  };
  const mems = (s, cul) => (s.memories && s.memories.length ? cache(s).by.get(cul) : undefined);
  const bump = s => { s.memVer = (s.memVer || 0) + 1; };

  // ───────── API pública
  // cul: id de cultura · k: tipo · int: 0..100 · o: { tgt, tc (cultura objetivo), name, by, keep (no sumar al fusionar), extra }
  P.addMemory = function (cul, k, int, o) {
    o = o || {};
    const u = this.cultures[cul];
    if (!u || !CAT[k] || !u.alive) return null;
    const A = MS(this), y = this.year, tgt = o.tgt == null ? null : o.tgt;
    int = clamp(Math.round(int), 1, 100);
    let m = null;
    for (const x of A) if (x.cul === cul && x.k === k && (x.tgt === tgt || ((k === 'hambruna' || k === 'edad_dorada') && y - x.y2 < 40))) { m = x; break; }
    if (m) {
      m.int = o.keep ? Math.max(m.int, int) : clamp(Math.max(m.int, int) + Math.round(Math.min(m.int, int) * 0.25), 1, 100);
      m.y2 = y;
      if (o.name) m.name = o.name;
      if (o.tc != null) m.tc = o.tc;
      if (o.by) m.by = o.by;
      if (o.art) m.art = o.art;
    } else {
      m = { id: (this.memNext = (this.memNext || 0) + 1), cul, k, y, y2: y, int, tgt, tc: o.tc == null ? -1 : o.tc, name: o.name || '', fest: null, sus: null };
      if (o.by) m.by = o.by;
      if (o.art) m.art = o.art;
      if (o.extra) Object.assign(m, o.extra);
      A.push(m);
      let n = 0, w = null;
      for (const x of A) if (x.cul === cul) { n++; if (x !== m && (!w || x.int < w.int)) w = x; }
      if (n > 14 && w) A.splice(A.indexOf(w), 1);
    }
    bump(this);
    return m;
  };
  // recuerdos vivos de una cultura (por intensidad), opcionalmente de un tipo o lista de tipos
  P.memOf = function (cul, k) {
    const a = (mems(this, cul) || []).slice();
    const ks = k == null ? null : Array.isArray(k) ? k : [k];
    return a.filter(m => !ks || ks.indexOf(m.k) >= 0).sort((p, q) => q.int - p.int);
  };
  P.memText = function (m) { const d = CAT[m.k]; return d ? d.t(m) : ''; };

  // opinión que el recuerdo de a pone sobre b (se suma a la opinión de a hacia b)
  const OPW = { alianza: 0.12, liberacion: 0.15, traicion: -0.2, humillacion: -0.15, ocupacion: -0.12, tierra_perdida: -0.1, persecucion: -0.15 };
  P.memOpinion = function (a, b) {
    const L = mems(this, a.culture); if (!L) return 0;
    let v = 0;
    for (const m of L) {
      const w = OPW[m.k]; if (!w || m.int < 20) continue;
      if (m.k === 'persecucion') { if (b.religion === m.tgt) v += w * m.int; continue; }
      if (b.culture === a.culture) continue;
      if (m.tgt === b.id && (m.k === 'traicion' || m.k === 'humillacion' || m.k === 'ocupacion' || m.k === 'alianza' || m.k === 'liberacion')) v += w * m.int;
      else if (m.tc === b.culture) v += w * m.int * 0.6;
    }
    return clamp(v, -20, 20);
  };

  // ───────── opinión, agresión y causas de guerra
  const _ir = P.ideoRel;
  P.ideoRel = function (f, g) {
    let v = _ir ? _ir.call(this, f, g) : 0;
    try {
      if (this.memories && this.memories.length) {
        v += this.memOpinion(f, g) + this.memOpinion(g, f);
        if (f.heirOf && g.heirOf && f.heirOf.m === g.heirOf.m) v -= 14;
        const cl = this.memX && this.memX.claims;
        if (cl) for (const c of cl) if ((c.by === f.id && c.vs === g.id) || (c.by === g.id && c.vs === f.id)) { v -= 8; break; }
      }
    } catch (e) { console.error(e); }
    return v;
  };
  const _ag = P.aggression;
  P.aggression = function (a, b, rl) {
    let p = _ag.call(this, a, b, rl);
    try {
      if (p > 0) {
        const L = mems(this, a.culture);
        if (L) for (const m of L) {
          if (m.int < 40) continue;
          if (m.k === 'humillacion' && m.tgt === b.id) p *= 1 + m.int / 100 * 1.2;
          else if (m.k === 'tierra_perdida') { const c = this.cities[m.tgt]; if (c && c.alive && c.faction === b.id) p *= 1 + m.int / 100; }
        }
        if (a.heirOf && b.heirOf && a.heirOf.m === b.heirOf.m) p *= 1.3;
      }
    } catch (e) { console.error(e); }
    return p;
  };
  const _cb = P.casusBelli;
  P.casusBelli = function (a, b) {
    const cb = _cb.call(this, a, b);
    try {
      const r = this.rng;
      if (a.heirOf && b.heirOf && a.heirOf.m === b.heirOf.m && r.chance(0.6)) {
        return { k: 'herencia', w: 5, target: cb.target, why: `${a.name} y ${b.name} se proclamaban herederos ${dl(a.heirOf)} y ninguno aceptaba compartir la corona.` };
      }
      const L = mems(this, a.culture);
      if (L) for (const m of L) {
        if (m.int < 50) continue;
        if (m.k === 'tierra_perdida') {
          const c = this.cities[m.tgt];
          if (c && c.alive && c.faction === b.id && r.chance(0.2 + 0.4 * m.int / 100)) return { k: 'irredenta', w: 5, target: c, why: `${c.name}, tierra de los antepasados de los ${this.cultures[a.culture].name}, seguía en manos de ${b.name}. «La tierra de nuestros padres» fue el grito de guerra de ${a.name}.` };
        } else if (m.k === 'humillacion' && m.tgt === b.id && r.chance(0.15 + 0.45 * m.int / 100)) {
          return { k: 'revancha', w: 5, target: cb.target, why: `${a.name} no había olvidado la humillación sufrida ante ${b.name}: toda una generación creció prometiendo revancha.` };
        }
      }
    } catch (e) { console.error(e); }
    return cb;
  };

  // ───────── estabilidad: resistencia a la ocupación, regionalismo e identidad nacional
  const _es = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _es ? _es.call(this, f, c) : 0;
    try {
      if (this.memories && this.memories.length) {
        const C = cache(this);
        if (c.culture !== f.culture) {
          const rs = C.res.get(c.culture);
          if (rs) {
            let v = 0;
            for (const m of rs) { const k = m.tgt === f.id ? 1 : m.tc === f.culture ? 0.6 : 0; if (k) v = Math.max(v, m.int * k); }
            if (v) s -= v * 0.001 * (f.cities.length >= 12 ? 1.35 : 1);
          }
        } else { const b = C.stab.get(c.culture); if (b) s += b; }
      }
    } catch (e) { console.error(e); }
    return s;
  };
  // menos asimilación en las ciudades que resisten bajo dominio extranjero (sin crear objetos por ciudad: búferes reutilizados)
  const _ucul = P.updateCulture;
  let BC = new Int16Array(0), BS = new Float64Array(0);
  P.updateCulture = function () {
    let C = null, any = false, n = 0;
    try {
      if (this.memories && this.memories.length) {
        C = cache(this);
        if (C.res.size) {
          n = this.cities.length;
          if (BC.length < n) { BC = new Int16Array(n + 64); BS = new Float64Array(n + 64); }
          for (let i = 0; i < n; i++) {
            const c = this.cities[i]; BC[i] = -1;
            if (!c.alive || !C.res.has(c.culture)) continue;
            const f = this.factions[c.faction]; if (!f || f.culture === c.culture) continue;
            BC[i] = c.culture; BS[i] = c.cultureSince; any = true;
          }
        } else C = null;
      }
    } catch (e) { console.error(e); any = false; }
    const n0 = this.nextEid;
    const out = _ucul.apply(this, arguments);
    try {
      if (any && C) {
        let back = null;
        for (let i = 0; i < n; i++) {
          const cu = BC[i]; if (cu < 0) continue;
          const c = this.cities[i];
          if (c.culture === cu || !this.cultures[cu].alive) continue;
          const f = this.factions[c.faction], rs = C.res.get(cu); if (!rs) continue;
          let v = 0; for (const m of rs) v = Math.max(v, m.int * (m.tgt === f.id ? 1 : m.tc === f.culture ? 0.6 : 0.3));
          if (v < 20 || !this.rng.chance(Math.min(0.85, v * 0.0085))) continue;
          c.culture = cu; c.cultureSince = BS[i];
          (back || (back = new Set())).add(c.id);
        }
        if (back) {
          for (let i = this.chron.length - 1; i >= 0; i--) {
            const e = this.chron[i]; if (e.id < n0) break;
            if (e.imp <= 1 && e.parts.some(p => p && p.k === 'c' && back.has(p.id)) && e.parts.some(p => typeof p === 'string' && p.indexOf('adopta la cultura') >= 0)) this.chron.splice(i, 1);
          }
        }
      }
    } catch (e) { console.error(e); }
    return out;
  };

  // ───────── nacimiento de recuerdos (envoltorios)
  const bigState = f => f.peakCities >= 12 || (GOV[f.gov] && GOV[f.gov].rank >= 4 && f.peakCities >= 8);
  const snapOf = (s, f) => ({ name: f.name, base: f.baseName, gov: f.gov, rank: GOV[f.gov] ? GOV[f.gov].rank : 3, peak: f.peakCities, culture: f.culture, art: s.art(f), id: f.id });
  const glory = (s, f, sn) => {
    if (f.memGl) return;
    f.memGl = s.year;
    s.addMemory(sn.culture, 'gloria', 45 + Math.min(40, sn.peak * 1.5), { tgt: sn.id, name: sn.name, extra: { art: sn.art, fid: sn.id, base: sn.base, gov: sn.gov, rank: sn.rank, peak: sn.peak } });
  };
  const _col = P.collapse;
  if (_col) P.collapse = function (f) {
    let n0 = 0, sn = null;
    try { n0 = f.cities.length; sn = snapOf(this, f); } catch (e) { console.error(e); }
    const out = _col.apply(this, arguments);
    try { if (sn && f.collapsed === this.year && n0 >= 12) glory(this, f, sn); } catch (e) { console.error(e); }
    return out;
  };
  const _df = P.destroyFaction;
  P.destroyFaction = function (f) {
    let was = false, sn = null;
    try { was = f.alive; sn = snapOf(this, f); } catch (e) { console.error(e); }
    const out = _df.apply(this, arguments);
    try { if (sn && was && f.merged == null && bigState(f)) glory(this, f, sn); } catch (e) { console.error(e); }
    return out;
  };
  const _sec = P.secede;
  if (_sec) P.secede = function (f) {
    const nf = _sec.apply(this, arguments);
    try { if (nf && nf !== f && nf.culture !== f.culture) this.addMemory(nf.culture, 'independencia', 30, { tgt: f.id, tc: f.culture, name: nf.baseName }); } catch (e) { console.error(e); }
    return nf;
  };
  const _rev = P.revolt;
  if (_rev) P.revolt = function (c) {
    const n0 = this.factions ? this.factions.length : 0;
    const out = _rev.apply(this, arguments);
    try {
      const nf = this.factions[n0], old = nf && this.factions[nf.parent];
      if (nf && old && nf.culture !== old.culture) this.addMemory(nf.culture, 'independencia', 30, { tgt: old.id, tc: old.culture, name: nf.baseName });
    } catch (e) { console.error(e); }
    return out;
  };
  const _fam = P.famineReport;
  if (_fam) P.famineReport = function (list) {
    const out = _fam.apply(this, arguments);
    try {
      const E = this.econ;
      if (E && E.famines) for (let i = E.famines.length - 1; i >= 0; i--) {
        const e = E.famines[i]; if (e.y !== this.year) break;
        if (e.mem) continue; e.mem = 1;
        if (e.dead < 2500 && e.n < 4) continue;
        const c = this.cities[e.c]; if (!c) continue;
        this.addMemory(c.culture, 'hambruna', clamp(25 + e.dead / 120, 25, 80), { tgt: c.id, name: c.name });
      }
    } catch (e) { console.error(e); }
    return out;
  };
  const _end = P.endWar;
  P.endWar = function (war, outcome) {
    const out = _end.apply(this, arguments);
    try { warEnded(this, war, outcome); } catch (e) { console.error(e); }
    return out;
  };
  const warEnded = (s, war, outcome) => {
    const F = s.factions, A = F[war.att[0]], D = F[war.def[0]];
    if (!A || !D) return;
    const typ = war.type;
    if ((typ === 'independencia' && outcome === 'D') || (typ === 'vasallo' && outcome === 'A')) {
      const reb = typ === 'independencia' ? D : A, mom = typ === 'independencia' ? A : D, side = typ === 'independencia' ? war.def : war.att;
      s.addMemory(reb.culture, 'independencia', reb.culture === mom.culture ? 35 : 60, { tgt: mom.id, tc: mom.culture, name: reb.baseName });
      let n = 0;
      for (const fid of side) {
        const h = F[fid]; if (!h || h === reb || h.culture === reb.culture || n >= 2) continue;
        n++; s.addMemory(reb.culture, 'liberacion', 50, { tgt: h.id, tc: h.culture, name: reb.baseName, by: h.baseName });
      }
    }
    if (outcome === 'A' && typ !== 'civil' && typ !== 'independencia' && typ !== 'vasallo' && war.captured >= 3 && A.culture !== D.culture) {
      s.addMemory(D.culture, 'humillacion', clamp(30 + war.captured * 7, 30, 85), { tgt: A.id, tc: A.culture, name: A.baseName });
    }
    // la revancha cobrada apacigua el rencor; la revancha fallida lo aviva
    if (war.cause === 'revancha' || war.cause === 'irredenta') {
      const want = war.cause === 'revancha' ? 'humillacion' : 'tierra_perdida';
      for (const m of mems(s, A.culture) || []) {
        if (m.k !== want || (want === 'humillacion' && m.tgt !== D.id)) continue;
        m.int = outcome === 'A' ? Math.round(m.int * 0.5) : Math.min(100, m.int + 8);
      }
      bump(s);
    }
    if (war.cause === 'herencia' && outcome === 'A') D.heirOf = null;
  };
  // persecuciones religiosas: se detectan en la crónica (society.js no deja otro rastro)
  const _log = P.log;
  P.log = function (imp, type, parts, why) {
    const e = _log.apply(this, arguments);
    try { if (e && type === 'religion') sniffReligion(this, e); } catch (err) { console.error(err); }
    return e;
  };
  const sniffReligion = (s, e) => {
    const ps = e.parts;
    if (!ps.some(p => typeof p === 'string' && (p.indexOf('obliga a convertirse a los fieles de') >= 0 || p.indexOf(' expulsa de ') >= 0))) return;
    const rp = ps.find(p => p && p.k === 'r'), who = ps[0];
    if (!rp || !who) return;
    let f = null;
    if (who.k === 'f') f = s.factions[who.id];
    else if (who.k === 'p') { const ch = s.chars[who.id]; if (ch) f = s.factions[ch.rulerOf >= 0 ? ch.rulerOf : ch.court]; }
    const old = s.religions[rp.id];
    if (!f || !old || old.folk || f.religion === old.id) return;
    s.addMemory(old.culture, 'persecucion', 55, { tgt: f.religion, tc: f.culture, name: s.religions[f.religion].name, art: s.relArt(s.religions[f.religion]) });
  };

  // ───────── el paso de cada década
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    try { this.memoryStep(); } catch (e) { console.error(e); }
  };
  P.memoryStep = function () {
    const y = this.year;
    if (y % 10 !== 7 || y < 20) return;
    const X = XS(this), ctx = { cnt: {}, wond: {}, sing: {}, rel: {}, states: {}, prosp: {}, fests: 0 };
    const safe = (n, fn) => { try { fn(); } catch (e) { console.error('memory.' + n, e); } };
    safe('factions', () => scanFactions(this, y, X, ctx));
    safe('cities', () => scanCities(this, y, X, ctx));
    safe('alliances', () => scanAlliances(this, y, X));
    safe('decay', () => decay(this, y, X, ctx));
    safe('restore', () => restore(this, y, X));
    for (const f of this.factions) if (f.alive && f.heirOf && y - f.heirOf.y > 150) f.heirOf = null;
    safe('heirWars', () => heirWars(this, y, X));
    safe('revenge', () => revenge(this, y, X));
    safe('renaissance', () => renaissance(this, y, X, ctx));
    safe('hybrid', () => hybrid(this, y, X));
    safe('treasure', () => treasure(this, y, X));
    bump(this);
  };

  const scanFactions = (s, y, X, ctx) => {
    for (const f of s.factions) {
      if (f.sagas && f.sagas.length) ctx.sing[f.culture] = 1;
      if (!f.alive) continue;
      if (f.golden > 0) {
        if (!f.memG) { f.memG = y; s.addMemory(f.culture, 'edad_dorada', 50 + Math.min(20, f.cities.length * 1.5), { tgt: f.id, name: f.name, art: s.art(f) }); }
      } else if (f.memG) f.memG = 0;
      let st = ctx.states[f.culture]; if (!st) ctx.states[f.culture] = st = { n: 0, c: 0, name: '' };
      st.n++; if (f.cities.length > st.c) { st.c = f.cities.length; st.name = f.name; st.art = s.art(f); }
      // un grande que se ha quedado en nada (conquistado a trozos, no destruido)
      if (!f.memGl && f.peakCities >= 14 && f.cities.length <= f.peakCities * 0.3 && y - (f.peakY || 0) >= 10) glory(s, f, snapOf(s, f));
      if (f.era >= 2 && f.cities.length >= 3 && !f.wars && f.pop >= 0.55 * (f.peakPop || f.pop) && (f.decay || 0) < 0.7 && f.income >= 0) {
        const b = ctx.prosp[f.culture]; if (!b || f.pop > b.pop) ctx.prosp[f.culture] = f;
      }
    }
    for (const r of s.religions) if (r.alive && r.cities > 0) ctx.rel[r.culture] = 1;
    // exilio: un pueblo que tenía Estado (≥3 ciudades) y ya no
    for (const u of s.cultures) {
      if (!u.alive) continue;
      const rec = X.cul[u.id] || (X.cul[u.id] = { had: 0, name: '' }), st = ctx.states[u.id];
      if (st && st.c >= 3) { rec.had = y; rec.name = st.name; rec.art = st.art; }
      else if (!st && rec.had && y - rec.had <= 60) {
        rec.had = 0;
        s.addMemory(u.id, 'exilio', 55, { name: rec.name, art: rec.art });
      }
    }
  };

  const scanCities = (s, y, X, ctx) => {
    const F = s.factions, occN = new Map(), mix = new Map();
    for (const c of s.cities) {
      if (!c.alive) continue;
      const f = F[c.faction]; if (!f || !f.alive) continue;
      ctx.cnt[c.culture] = (ctx.cnt[c.culture] || 0) + 1;
      if (c.wonders && c.wonders.length) ctx.wond[c.culture] = (ctx.wond[c.culture] || 0) + c.wonders.length;
      let mx = mix.get(f.id); if (!mx) mix.set(f.id, mx = { own: 0, by: new Map() });
      if (c.culture === f.culture) mx.own++;
      else {
        const key = c.culture + ':' + f.id; occN.set(key, (occN.get(key) || 0) + 1);
        let a = mx.by.get(c.culture); if (!a) mx.by.set(c.culture, a = []); a.push(c);
      }
    }
    // ocupación: ≥2 ciudades de una cultura bajo el mismo Estado extranjero durante ≥30 años
    for (const key in X.occ) if (!(occN.get(key) >= 2)) delete X.occ[key];
    for (const [key, n] of occN) {
      if (n < 2) continue;
      const d = X.occ[key] = (X.occ[key] || 0) + 1;
      if (d < 3) continue;
      const [u, fid] = key.split(':').map(Number), f = F[fid];
      s.addMemory(u, 'ocupacion', clamp(30 + d * 3 + n * 2, 30, 80), { tgt: fid, tc: f.culture, name: f.name, art: s.art(f), keep: true });
    }
    // tierra perdida: la ciudad natal o la ciudad santa en manos ajenas
    const seen = new Set();
    const lose = (key, cul, c, h) => {
      seen.add(key);
      const d = X.lost[key] = (X.lost[key] || 0) + 1;
      if (d >= 3) s.addMemory(cul, 'tierra_perdida', clamp(35 + d * 3, 35, 75), { tgt: c.id, tc: h.culture, name: c.name, keep: true });
    };
    for (const u of s.cultures) {
      if (!u.alive || u.origin == null || u.origin < 0) continue;
      const c = s.cities[u.origin]; if (!c || !c.alive || c.culture !== u.id) continue;
      const h = F[c.faction]; if (!h || !h.alive || h.culture === u.id) continue;
      if (!(ctx.cnt[u.id] >= 2 || ctx.states[u.id])) continue;
      lose('o' + u.id, u.id, c, h);
    }
    for (const r of s.religions) {
      if (!r.alive || r.folk || r.holy < 0) continue;
      const c = s.cities[r.holy]; if (!c || !c.alive) continue;
      const h = F[c.faction], u = s.cultures[r.culture];
      if (!h || !h.alive || !u || !u.alive || h.religion === r.id || h.culture === r.culture) continue;
      if (!(ctx.cnt[u.id] >= 2 || ctx.states[u.id])) continue;
      lose('h' + r.id, u.id, c, h);
    }
    for (const key in X.lost) if (!seen.has(key)) delete X.lost[key];
    // mestizaje: una cultura gobernada largo tiempo por otra, conviviendo en el mismo Estado
    const hs = new Set();
    for (const [fid, mx] of mix) {
      if (mx.own < 2) continue;
      let best = null, bn = 0; for (const [A, arr] of mx.by) if (arr.length > bn) { bn = arr.length; best = A; }
      if (best == null || bn < 2) continue;
      const key = best + ':' + F[fid].culture; hs.add(key);
      const h = X.hyb[key] || (X.hyb[key] = { n: 0, f: fid }); h.n++; h.f = fid;
    }
    for (const key in X.hyb) if (!hs.has(key)) { const h = X.hyb[key]; h.n -= 2; if (h.n <= 0) delete X.hyb[key]; }
  };

  const scanAlliances = (s, y, X) => {
    const F = s.factions;
    for (const [key, rl] of s.rels) if (rl.st === 'alianza' && !X.al[key]) X.al[key] = { y: rl.since == null ? y : rl.since, m: 0 };
    for (const key in X.al) {
      const t = X.al[key], rl = s.rels.get(+key), a = Math.floor(+key / 100000), b = +key % 100000, A = F[a], B = F[b];
      if (!rl || !A || !B || !A.alive || !B.alive) { delete X.al[key]; continue; }
      if (rl.st === 'alianza') {
        if (!t.m && y - t.y >= 40 && A.culture !== B.culture) {
          t.m = 1;
          s.addMemory(A.culture, 'alianza', 40, { tgt: B.id, tc: B.culture, name: B.baseName });
          s.addMemory(B.culture, 'alianza', 40, { tgt: A.id, tc: A.culture, name: A.baseName });
        }
        continue;
      }
      if (rl.st === 'guerra') {
        const w = s.wars[rl.war], atk = w ? (w.att.indexOf(a) >= 0 ? A : w.att.indexOf(b) >= 0 ? B : null) : null;
        if (atk) { const vic = atk === A ? B : A; if (vic.culture !== atk.culture) s.addMemory(vic.culture, 'traicion', 55, { tgt: atk.id, tc: atk.culture, name: atk.baseName }); }
      }
      delete X.al[key];
    }
  };

  // ───────── decadencia, sostenes y fiestas
  const MONU = { gloria: 1, edad_dorada: 1, independencia: 1, liberacion: 1, alianza: 1 };
  const SONG = { gloria: 1, humillacion: 1, independencia: 1, edad_dorada: 1, liberacion: 1, tierra_perdida: 1, exilio: 1 };
  const FAITH = { persecucion: 1, exilio: 1, tierra_perdida: 1 };
  const festName = m => {
    switch (m.k) {
      case 'independencia': return 'el Día de la Independencia';
      case 'liberacion': return 'la Fiesta de la Liberación de ' + m.name;
      case 'gloria': return 'el Día del Recuerdo ' + dl(m);
      case 'humillacion': return 'el Duelo de la Derrota';
      case 'hambruna': case 'tierra_perdida': return 'el Duelo de ' + m.name;
      case 'exilio': return 'el Día del Regreso';
      case 'edad_dorada': return 'la Fiesta de la Edad Dorada';
      case 'persecucion': return 'la Vigilia de los Mártires';
      case 'alianza': return 'la Fiesta de la Amistad con ' + m.name;
      case 'ocupacion': return 'el Día de la Resistencia';
    }
    return null;
  };
  const decay = (s, y, X, ctx) => {
    const A = MS(s), keep = [], inh = [];
    for (const m of A) {
      const u = s.cultures[m.cul];
      if (!u) continue;
      if (!u.alive) {
        // memoria heredada: pasa a una cultura hija viva con menos fuerza
        const ch = s.cultures.find(c => c.alive && c.parent === m.cul);
        if (ch && m.int * 0.6 >= 5) inh.push([ch.id, m]);
        continue;
      }
      let sus = null;
      if (m.fest) sus = 'fiesta';
      else if (FAITH[m.k] && ctx.rel[m.cul]) sus = 'fe';
      else if (MONU[m.k] && ctx.wond[m.cul]) sus = 'monumento';
      else if (SONG[m.k] && ctx.sing[m.cul]) sus = 'cantar';
      m.sus = sus;
      let d = sus ? (m.fest ? 0.25 : 0.5) : 2;
      if (m.k === 'ocupacion') d = (X.occ[m.cul + ':' + m.tgt] || 0) >= 3 ? 0 : d * 3;
      else if (m.k === 'tierra_perdida') { const c = s.cities[m.tgt], h = c && c.alive ? s.factions[c.faction] : null; d = h && h.culture !== m.cul ? 0 : d * 4; }
      else if (m.k === 'exilio' && ctx.states[m.cul]) d *= 4;
      m.int -= d;
      if (m.int < 5) continue;
      keep.push(m);
      // instituir una fiesta cuando el recuerdo es intenso
      if (!m.fest && m.int >= 62 && ctx.fests < 1 && y - X.lastFest >= 80) {
        const fn = festName(m);
        if (fn && s.rng.chance(0.12)) {
          m.fest = fn; m.sus = 'fiesta'; ctx.fests++; X.lastFest = y;
          const tx = s.memText(m), cites = fn.indexOf(m.name) >= 0 || (m.k === 'gloria' && /Recuerdo/.test(fn));
          const big2 = y - (X.lastFest2 == null ? -999 : X.lastFest2) >= 450; if (big2) X.lastFest2 = y;
          s.log(big2 ? 2 : 1, 'cultura', ['Los ', s.ru(u), ' instituyen ', fn, cites ? '.' : [' en memoria ', /^el /.test(tx) ? 'del ' + tx.slice(3) : 'de ' + tx, '.']].flat(),
            CAT[m.k].pos ? 'Cada año, ese día, se cantan las viejas canciones y los niños aprenden por qué no debe olvidarse.' : 'Cada año, ese día, los pueblos guardan luto y los ancianos cuentan a los jóvenes lo que ellos vieron.');
        }
      }
    }
    A.length = 0; for (const m of keep) A.push(m);
    for (const [cid, m] of inh) {
      const n = s.addMemory(cid, m.k, m.int * 0.6, { tgt: m.tgt, tc: m.tc, name: m.name, by: m.by, art: m.art, keep: true });
      if (n && m.k === 'gloria' && n.fid == null) { n.fid = m.fid; n.base = m.base; n.gov = m.gov; n.rank = m.rank; n.peak = m.peak; }
      if (n && m.fest && !n.fest) n.fest = m.fest;
    }
  };

  // ───────── consecuencias políticas
  const restore = (s, y, X) => {
    if (y - X.lastRest < 80) return;
    const F = s.factions;
    for (const m of s.memories || []) {
      if (m.k !== 'gloria' || m.int < 35 || y - m.y < 120 || m.restored) continue;
      if (!s.rng.chance(0.3 * m.int / 100)) continue;
      const cands = F.filter(f => f.alive && f.culture === m.cul && f.id !== m.fid && f.cities.length >= 4 && f.overlord < 0 && !f.heirOf && f.era >= 1);
      if (!cands.length) continue;
      const f = s.rng.weighted(cands, c => c.cities.length);
      m.restored = y; X.lastRest = y;
      f.heirOf = { m: m.id, name: m.name, art: m.art || 'el ', y, base: m.base || '' };
      const ru = s.chars[f.ruler], oldName = f.name, oldArtC = s.art(f, true);
      const big = f.cities.length >= Math.max(8, (m.peak || 12) * 0.4);
      let renamed = false;
      if (big) {
        if (m.base && !F.some(o => o.alive && o !== f && o.baseName === m.base)) { f.baseName = m.base; renamed = true; }
        const want = m.rank >= 4 ? 'imperio' : null, feud = ['jefatura', 'principado', 'ducado', 'condado', 'reino'];
        if (want && GOV[f.gov].rank < GOV[want].rank && feud.indexOf(f.gov) >= 0 && f.cities.length >= 10) {
          f.gov = want; f.govHist.push({ y, g: want }); if (ru) ru.govAt = want; renamed = true;
        }
        if (renamed) s.renameFaction(f);
      }
      f.prestige += 20;
      const ago = y - m.y, fall = m.art === 'la ' ? 'caída' : 'caído';
      const why = `Durante generaciones los ${s.cultures[m.cul].name} recordaron la grandeza ${dl(m)}; ${ru ? ru.name : f.name} decidió que había llegado la hora de resucitarla.`;
      const same = f.gov === m.gov, heir = s.art(f) === 'la ' ? 'heredera' : 'heredero';
      const e = renamed && !same
        ? s.log(3, 'politica', [oldArtC, { k: 'f', id: f.id, n: oldName }, ` recupera el nombre de ${m.base} y se proclama ${heir} ${dl(m)}, ${fall} hace ${ago} años: nace `, s.art(f), s.rf(f), '.'], why)
        : renamed
        ? s.log(3, 'politica', [oldArtC, { k: 'f', id: f.id, n: oldName }, ' restaura ', m.art || 'el ', m.name, `, ${fall} hace ${ago} años: nace `, s.art(f), s.rf(f), '.'], why)
        : s.log(3, 'politica', [oldArtC, s.rf(f), ' proclama restaurar ', m.art || 'el ', m.name, `, ${fall} hace ${ago} años.`], why);
      if (e) e.great = true;
      // ¿hay otros herederos?
      const rivals = F.filter(g => g.alive && g.culture === m.cul && g.id !== f.id && g.id !== m.fid && g.cities.length >= 4 && g.overlord < 0 && !g.heirOf);
      if (rivals.length && s.rng.chance(0.35)) {
        const rv = rivals.sort((p, q) => q.cities.length - p.cities.length).slice(0, 2);
        for (const g of rv) g.heirOf = { m: m.id, name: m.name, art: m.art || 'el ', y, base: m.base || '' };
        const e2 = s.log(3, 'politica', [s.rf(f), rv.length > 1 ? [', ', s.rf(rv[0]), ' y ', s.rf(rv[1])] : [' y ', s.rf(rv[0])], ' se disputan la herencia ', dl(m), '.'].flat(),
          'Todos se decían herederos legítimos y ninguno aceptaba inclinarse ante los demás: la grandeza del pasado se volvió motivo de rencor entre hermanos.');
        if (e2) e2.great = true;
      }
      return;
    }
  };

  const heirWars = (s, y, X) => {
    if (y - X.lastWar < 12 || y - (X.lastHW == null ? -999 : X.lastHW) < 150) return;
    const F = s.factions, byM = new Map();
    for (const f of F) if (f.alive && f.heirOf) { let a = byM.get(f.heirOf.m); if (!a) byM.set(f.heirOf.m, a = []); a.push(f); }
    for (const [, hs] of byM) {
      if (hs.length < 2) continue;
      for (const a of hs) {
        if (a.wars || a.overlord >= 0) continue;
        for (const b of hs) {
          if (b === a || b.overlord >= 0 || !a.neighbors || a.neighbors.indexOf(b.id) < 0) continue;
          const rl = s.peekRel(a.id, b.id);
          if (rl && (rl.st !== 'paz' || y <= rl.truce)) continue;
          if (a.mil < b.mil * 0.7 || !s.rng.chance(0.03)) continue;
          const h = a.heirOf, cap = s.cities[b.capital];
          s.startWar([a], [b], 'conquista', { target: cap, name: 'Guerra por la herencia ' + dl(h), cause: { k: 'herencia', w: 5, why: `${a.name} y ${b.name} se proclamaban herederos ${dl(h)} y ninguno aceptaba compartir su gloria.` } });
          X.lastWar = y; X.lastHW = y;
          return;
        }
      }
    }
  };

  const revenge = (s, y, X) => {
    if (y - X.lastWar < 12) return;
    const F = s.factions, r = s.rng;
    for (const m of s.memories || []) {
      if ((m.k !== 'humillacion' && m.k !== 'tierra_perdida') || m.int < 55 || y - m.y < 15) continue;
      if (!r.chance(0.05 * m.int / 100)) continue;
      let a = null;
      for (const f of F) if (f.alive && f.culture === m.cul && f.cities.length >= 3 && f.overlord < 0 && !f.wars && (!a || f.mil > a.mil)) a = f;
      if (!a) continue;
      let b = null, city = null;
      if (m.k === 'humillacion') b = F[m.tgt];
      else { city = s.cities[m.tgt]; b = city && city.alive ? F[city.faction] : null; }
      if (!b || !b.alive || b === a || b.culture === a.culture || !a.neighbors || a.neighbors.indexOf(b.id) < 0) continue;
      const rl = s.peekRel(a.id, b.id);
      if (rl && (rl.st !== 'paz' || y <= rl.truce)) continue;
      if (a.mil < b.mil * 0.65) continue;
      const irr = m.k === 'tierra_perdida', u = s.cultures[m.cul];
      const target = city || s.cities[b.capital];
      s.startWar([a], [b], 'conquista', {
        target, name: irr ? 'Guerra por ' + city.name : 'Guerra de la Revancha',
        cause: irr ? { k: 'irredenta', w: 5, why: `${city.name}, tierra de los antepasados de los ${u.name}, seguía en manos de ${b.name}. «La tierra de nuestros padres» fue el grito de guerra de ${a.name}.` }
          : { k: 'revancha', w: 5, why: `${a.name} no había olvidado la humillación sufrida ante ${b.name}: toda una generación creció prometiendo revancha.` },
      });
      X.lastWar = y;
      return;
    }
  };

  const renaissance = (s, y, X, ctx) => {
    if (y - X.lastRen < 450) return;
    for (const u of s.cultures) {
      if (!u.alive || y - (u.renaisY || -999) < 500) continue;
      const L = mems(s, u.id); if (!L) continue;
      const m = L.find(x => (x.k === 'gloria' || x.k === 'edad_dorada') && y - x.y >= 60 && x.int >= 20);
      const f = ctx.prosp[u.id];
      if (!m || !f || !s.rng.chance(0.15)) continue;
      u.renaisY = y; X.lastRen = y;
      f.prestige += 30;
      const nx = PX.ERAS[Math.min(PX.ERAS.length - 1, f.era + 1)]; if (nx && nx.tp > f.tp) f.tp += (nx.tp - f.tp) * 0.06;
      m.int = Math.min(100, m.int + 10);
      const e = s.log(3, 'cultura', ['Renacimiento de la cultura ', s.ru(u), ': ', s.art(f), s.rf(f), m.k === 'gloria' ? ` revive el recuerdo de la grandeza ${dl(m)}` : ' revive el recuerdo de su edad de oro', ' y una nueva generación de artistas y sabios florece.'],
        `Hacía ${y - m.y} años que los ${u.name} miraban hacia atrás con nostalgia. Esta vez, con paz, riqueza y escuelas llenas, miraron hacia delante.`);
      if (e) e.great = true;
      return;
    }
  };

  const blend = (a, b) => {
    const x = a.slice(0, Math.max(2, Math.ceil(a.length / 2))), z = b.slice(Math.floor(b.length / 2)).toLowerCase();
    return cap1((x + z).toLowerCase());
  };
  const hybrid = (s, y, X) => {
    if (y - X.lastHyb < 800) return;
    for (const key in X.hyb) {
      const h = X.hyb[key]; if (h.n < 10 || !s.rng.chance(0.25)) continue;
      const [A, B] = key.split(':').map(Number), f = s.factions[h.f], uA = s.cultures[A], uB = s.cultures[B];
      if (!f || !f.alive || !uA || !uB || !uA.alive || !uB.alive) continue;
      const cs = f.cities.map(id => s.cities[id]).filter(c => c.alive && (c.culture === A || c.culture === B));
      const seed = cs.filter(c => c.culture === A).sort((p, q) => q.pop - p.pop)[0]; if (!seed) continue;
      const grp = cs.filter(c => Math.hypot(c.x - seed.x, c.y - seed.y) <= 14);
      if (grp.length < 3 || !grp.some(c => c.culture === A) || !grp.some(c => c.culture === B)) continue;
      const nu = s.newCulture(uB, seed);
      let name = blend(uA.name, uB.name);
      for (let k = 0; k < 6 && s.usedNames.has(name); k++) name = blend(uA.name, uB.name) + s.rng.pick(['a', 'o', 'i', 'u', 'en']);
      s.usedNames.add(name); nu.name = name; nu.hybrid = [A, B];
      const tr = [uA.traditions[0], uB.traditions[0]].filter((t, i, a) => a.indexOf(t) === i);
      for (const t of nu.traditions) if (tr.length < 3 && tr.indexOf(t) < 0) tr.push(t);
      nu.traditions = tr.slice(0, 3);
      for (const c of grp) { c.culture = nu.id; c.cultureSince = y; }
      if (grp.length >= f.cities.length * 0.6 || (grp.some(c => c.id === f.capital) && grp.length >= f.cities.length * 0.4)) f.culture = nu.id;
      X.lastHyb = y; delete X.hyb[key];
      const e = s.log(3, 'cultura', ['Nace el pueblo de los ', s.ru(nu), ', hijos de los ', s.ru(uA), ' y de los ', s.ru(uB), ', en torno a ', s.rc(seed), '.'],
        `Tras ${h.n * 10} años viviendo bajo el mismo techo político, casándose entre sí y hablando una lengua mezclada, ya no se sentían del todo ${uA.name} ni del todo ${uB.name}.`);
      if (e) e.great = true;
      return;
    }
  };

  const treasure = (s, y, X) => {
    const F = s.factions;
    X.claims = X.claims.filter(c => { const a = s.artifacts && s.artifacts[c.a]; return a && !a.lost && a.f === c.vs && y - c.y < 60 && F[c.by] && F[c.by].alive && F[c.vs] && F[c.vs].alive; });
    if (!s.artifacts || y - X.lastClaim < 330) return;
    for (const a of s.artifacts) {
      if (a.lost || a.f == null) continue;
      const H = F[a.f], O = F[a.f0];
      if (!H || !O || !H.alive || H.culture === O.culture || X.claims.some(c => c.a === a.id)) continue;
      const L = mems(s, O.culture); if (!L) continue;
      if (!L.some(m => m.int >= 25 && (m.tc === H.culture || m.tgt === H.id || m.k === 'gloria' || m.k === 'exilio'))) continue;
      let g = null;
      for (const f of F) if (f.alive && f.culture === O.culture && f.id !== H.id && f.cities.length >= 2 && f.overlord < 0 && (!g || f.cities.length > g.cities.length)) g = f;
      if (!g || !s.rng.chance(0.5)) continue;
      X.claims.push({ a: a.id, by: g.id, vs: H.id, y }); X.lastClaim = y;
      s.getRel(g.id, H.id).op -= 6;
      s.log(2, 'diplomacia', [s.art(g, true), s.rf(g), ' reclama ', s.artArt ? s.artArt(a) : '', s.ra ? s.ra(a) : a.name, ', que custodia ', s.art(H), s.rf(H), '.'],
        `Perteneció ${s.art(O) === 'la ' ? 'a la ' : 'al '}${O.name}, y para los ${s.cultures[O.culture].name} su pérdida sigue siendo una herida sin cerrar.`);
      return;
    }
  };

  // ───────── interfaz
  if (!U) return;
  const fy = n => (PX.fmtYear ? PX.fmtYear(n) : String(n));
  const _pc = U.pCulture;
  U.pCulture = function (u) {
    const h = _pc.call(this, u);
    try {
      const s = this.sim, L = s.memOf(u.id);
      if (!L.length) return h;
      const rows = L.map(m => {
        const d = CAT[m.k];
        return `<div class="memrow" title="${esc(d.v)}"><div class="row"><span class="mico" style="color:${d.c}">${d.ico}</span><span class="grow"><b>${esc(d.n)}</b> · ${esc(s.memText(m))}<br><span class="muted small">${agoTxt(s.year - m.y)}${m.fest ? ' · ' + esc(m.fest) : ''}${m.sus && !m.fest ? ' · ' + SUS[m.sus] : ''}</span></span><span class="num">${Math.round(m.int)}</span></div><div class="membar"><i style="width:${clamp(m.int, 2, 100)}%;background:${d.c}"></i></div></div>`;
      }).join('');
      const b = '<h3>MEMORIA</h3>' + rows;
      let k = h.indexOf('<h3>REINOS DE ESTA CULTURA'); if (k < 0) k = h.indexOf('<h3>HISTORIA');
      return k >= 0 ? h.slice(0, k) + b + h.slice(k) : h + b;
    } catch (e) { console.error(e); return h; }
  };
  const _pf = U.pFaction;
  U.pFaction = function (f) {
    const h = _pf.call(this, f);
    try {
      if (!f || !f.alive) return h;
      const s = this.sim, ls = [];
      if (f.heirOf) {
        const m = f.heirOf, la = s.art(f) === 'la ';
        ls.push(`♛ Se proclama ${la ? 'heredera' : 'heredero'} ${esc(dl(m))}, ${m.art === 'la ' ? 'caída' : 'caído'} ${agoTxt(s.year - m.y)}`);
      }
      for (const m of s.memOf(f.culture, ['humillacion', 'tierra_perdida'])) {
        if (m.int < 45) continue;
        if (m.k === 'humillacion') { const t = s.factions[m.tgt]; if (t && t.alive) ls.push(`⚔ Revancha contra ${esc(t.name)}`); }
        else { const c = s.cities[m.tgt]; if (c && c.alive && s.factions[c.faction] && s.factions[c.faction].culture !== f.culture) ls.push(`⌂ Reclama ${esc(c.name)}, la tierra de sus padres`); }
      }
      if (!ls.length) return h;
      const b = `<p class="small memline">${ls.slice(0, 3).join('<br>')}</p>`;
      const i = h.indexOf('<h3');
      return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b;
    } catch (e) { console.error(e); return h; }
  };
})();
