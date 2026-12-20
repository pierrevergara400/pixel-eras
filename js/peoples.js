// Fase 18 · pueblos en movimiento. Cada ciudad tiene una mezcla de pueblos y fes que cambia despacio: la asimilación
// es gradual, los refugiados huyen de las guerras, los perseguidos se van a tierras de su fe, los mercaderes forman
// diásporas a lo largo de las rutas y los hambrientos buscan pan. Los reyes destronados mantienen gobiernos en el
// exilio y a veces vuelven; los pueblos sin Estado despiertan; los nómadas cruzan el mapa durante generaciones y se
// asientan donde pueden; y donde dos pueblos conviven el tiempo suficiente nace uno nuevo.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI && PX.UI.prototype, R = PX.Renderer && PX.Renderer.prototype, T = 8;
  const GOV = PX.GOV;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const fmt = n => (PX.fmtNum ? PX.fmtNum(Math.round(n)) : String(Math.round(n)));
  const fy = y => (PX.fmtYear ? PX.fmtYear(y) : String(y));
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  const pct = p => (p >= 0.995 ? '100' : p < 0.01 ? '<1' : String(Math.round(p * 100))) + '%';
  const X = s => s.ppl || (s.ppl = { refs: [], exiles: [], nomads: [], lastNomad: -999, lastEthno: -999, natl: {}, gap: {}, famY: -1 });
  const gap = (s, k, g) => { const G = X(s).gap; if (s.year - (G[k] != null ? G[k] : -9999) < g) return false; G[k] = s.year; return true; };
  const los = u => 'los ' + u.name;
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  // ═════════ la mezcla de cada ciudad
  P.mixOf = function (c) {
    if (!c.mix || !c.mix.length) c.mix = [{ cul: c.culture, rel: c.religion, p: 1 }];
    return c.mix;
  };
  const norm = (c, y) => {
    const M = c.mix; let tot = 0;
    for (const m of M) tot += Math.max(0, m.p);
    if (tot <= 0) { c.mix = [{ cul: c.culture, rel: c.religion, p: 1 }]; return; }
    for (const m of M) m.p = Math.max(0, m.p) / tot;
    M.sort((a, b) => b.p - a.p);
    // lo que queda por debajo del 1,5% se disuelve en la mayoría; como mucho cinco grupos
    while (M.length > 1 && (M[M.length - 1].p < 0.015 || M.length > 5)) {
      const z = M.pop(), into = M[0], people = z.p * c.pop;
      if (people > 0) {
        const groups = c.mixCompaction || (c.mixCompaction = {});
        const key = [z.cul, z.rel, into.cul, into.rel].join('/');
        const record = groups[key] || (groups[key] = { cul: z.cul, rel: z.rel, intoCul: into.cul, intoRel: into.rel, people: 0, first: y });
        record.people += people;
        record.last = y;
      }
      into.p += z.p;
    }
  };
  P.mixAdd = function (c, cul, rel, share) {
    const M = this.mixOf(c); share = clamp(share, 0, 0.9); if (share <= 0) return;
    for (const m of M) m.p *= 1 - share;
    const o = M.find(m => m.cul === cul && m.rel === rel);
    if (o) o.p += share; else M.push({ cul, rel, p: share });
    norm(c, this.year);
  };
  P.mixCul = function (c) {
    const by = new Map();
    for (const m of this.mixOf(c)) by.set(m.cul, (by.get(m.cul) || 0) + m.p);
    return [...by].sort((a, b) => b[1] - a[1]);
  };
  P.shareOf = function (c, cul) { let s = 0; for (const m of this.mixOf(c)) if (m.cul === cul) s += m.p; return s; };
  P.receiveCohorts = function (city, cohorts, previousPopulation) {
    const totals = new Map();
    const add = (cul, rel, n) => {
      if (n <= 0) return;
      const key = cul + '/' + rel;
      const entry = totals.get(key);
      if (entry) entry.p += n;
      else totals.set(key, { cul, rel, p: n });
    };
    for (const m of this.mixOf(city)) add(m.cul, m.rel, m.p * previousPopulation);
    for (const m of cohorts) add(m.cul, m.rel, m.n);
    city.mix = [...totals.values()];
    norm(city, this.year);
  };
  // Las cohortes elegibles viajan en proporción a su tamaño.
  P.movePeople = function (from, to, cul, rel, n, kind) {
    if (!from?.alive || !to?.alive || from === to || !Number.isFinite(n) || n <= 0 || !(from.pop > 0)) return 0;
    const eligible = this.mixOf(from).filter(m => (cul == null || m.cul === cul) && (rel == null || m.rel === rel));
    const available = eligible.reduce((sum, m) => sum + m.p * from.pop, 0);
    const amount = Math.min(n, available * 0.9, from.pop * 0.4);
    if (amount <= 0 || (cul != null && amount < 1)) return 0;
    const fraction = amount / available;
    const moved = eligible.map(m => {
      const share = m.p * fraction;
      m.p -= share;
      return { cul: m.cul, rel: m.rel, n: share * from.pop };
    });
    const transferred = moved.reduce((sum, m) => sum + m.n, 0);
    const previous = to.pop;
    from.pop -= transferred; norm(from, this.year);
    to.pop += transferred; to.peak = Math.max(to.peak || 0, to.pop);
    this.receiveCohorts(to, moved, previous);
    if (this.finalFoundations) this.recordMovement(from, to, moved, kind);
    return transferred;
  };

  // ═════════ deriva lenta: asimilación, conversión y convivencia
  P.mixDrift = function (c) {
    const f = this.factions[c.faction]; if (!f) return;
    const M = this.mixOf(c), y = this.year;
    const u = this.cultures[f.culture];
    let a = c.level >= 4 ? 0.022 : 0.015;
    if (u && u.traditions && u.traditions.indexOf('tatuajes') >= 0) a *= 0.5;
    if (this.memOf) { try { const m = this.memOf(this.cultures[c.culture] ? c.culture : -1, 'ocupacion'); if (m && m.length) a *= 0.6; } catch (e) { /* */ } }
    if (f.law && f.law.cit === 'universal') a *= 1.3;
    for (const m of M) {
      if (m.cul !== f.culture) { const t = m.p * a; m.p -= t; const o = M.find(q => q.cul === f.culture && q.rel === m.rel); if (o) o.p += t; else M.push({ cul: f.culture, rel: m.rel, p: t }); }
    }
    // la fe de la ciudad gana fieles despacio
    for (const m of M.slice()) {
      if (m.rel !== c.religion && m.p > 0) { const t = m.p * 0.03; m.p -= t; const o = M.find(q => q.cul === m.cul && q.rel === c.religion); if (o) o.p += t; else M.push({ cul: m.cul, rel: c.religion, p: t }); }
    }
    norm(c, this.year);
    // la mayoría decide la cultura de la ciudad
    const cs = this.mixCul(c), top = cs[0];
    if (top && top[0] !== c.culture && top[1] >= 0.5 && this.cultures[top[0]] && this.cultures[top[0]].alive !== false) {
      const old = this.cultures[c.culture];
      c.culture = top[0]; c.cultureSince = y;
      if (c.level >= 4 && old && gap(this, 'asim', 20)) this.log(1, 'cultura', ['En ', this.rc(c), ' ya son mayoría ', los(this.cultures[top[0]]), ': la ciudad deja de ser de ', los(old), '.'], 'Nadie lo decretó: fueron los matrimonios, las escuelas, los mercados y los nietos.');
    }
    // convivencia de dos pueblos (para la etnogénesis)
    const co = c.coY || (c.coY = {});
    const big = cs.filter(q => q[1] >= 0.28).map(q => q[0]).sort((p, q) => p - q);
    const key = big.length >= 2 ? big[0] + '-' + big[1] : null;
    for (const k in co) if (k !== key) delete co[k];
    if (key && co[key] == null) co[key] = y;
  };

  // la asimilación de sim.js era un salto al azar: ahora la decide la mezcla
  const _uc = P.updateCulture;
  P.updateCulture = function () {
    const y = this.year, snap = new Map();
    for (const c of this.cities) if (c.alive && c.mix) snap.set(c.id, [c.culture, c.cultureSince]);
    const n0 = this.chron ? this.chron.length : 0;
    const res = _uc.apply(this, arguments);
    try {
      for (const [id, [cul, since]] of snap) {
        const c = this.cities[id]; if (!c.alive || c.culture === cul) continue;
        const nu = this.cultures[c.culture];
        if (nu && nu.parent === cul && nu.founded === y) { for (const m of c.mix) if (m.cul === cul) m.cul = nu.id; norm(c, y); continue; } // identidad propia: la mezcla se rebautiza
        // salto de asimilación: se deshace y se deja a la mezcla
        c.culture = cul; c.cultureSince = since;
        const old = this.cultures[cul];
        if (old && old.alive === false && old.died === y) { old.alive = true; delete old.died; }
        if (this.chron) for (let i = this.chron.length - 1; i >= n0; i--) {
          const e = this.chron[i]; if (!e || !e.parts) continue;
          const isC = e.parts.some(p => p && p.k === 'c' && p.id === id) && e.parts.some(p => typeof p === 'string' && p.indexOf('adopta la cultura') >= 0);
          const isU = old && e.parts.some(p => p && p.k === 'u' && p.id === old.id) && e.parts.some(p => typeof p === 'string' && p.indexOf('desaparece, absorbida') >= 0);
          if (isC || isU) this.retractEventAt(i);
        }
      }
    } catch (e) { console.error(e); }
    return res;
  };

  // ═════════ migraciones
  const _tc = P.transferCity;
  P.transferCity = function (c, nf, soft) {
    const of = this.factions[c.faction];
    const res = _tc.apply(this, arguments);
    try { if (!soft && of && of.culture !== nf.culture && c.pop > 60) { const R0 = X(this).refs; R0.push({ c: c.id, f: of.id, cul: of.culture, rel: of.religion, y: this.year }); if (R0.length > 60) R0.splice(0, R0.length - 60); } } catch (e) { console.error(e); }
    return res;
  };
  // ciudad de acogida más cercana para un pueblo (de su cultura o de su fe)
  P.haven = function (c, cul, rel, maxD, notF) {
    let best = null, bd = 1e9;
    for (const o of this.cities) {
      if (!o.alive || o === c || o.faction === notF) continue;
      const f = this.factions[o.faction]; if (!f || !f.alive) continue;
      if (cul != null && f.culture !== cul) continue;
      if (rel != null && f.religion !== rel) continue;
      const d = dist(c, o); if (d < bd && d <= maxD) { bd = d; best = o; }
    }
    return best;
  };
  P.refugeeStep = function () {
    const x = X(this), y = this.year;
    const fresh = x.refs.filter(r0 => y - r0.y <= 5); x.refs = [];
    const origins = this.historyArchive?.refugees;
    if (origins) this.historyArchive.refugees = new Map();
    const tot = new Map();
    for (const r0 of fresh) {
      const c = this.cities[r0.c]; if (!c || !c.alive) continue;
      const own = this.factions[c.faction]; if (own && own.culture === r0.cul) continue;
      const dst = this.haven(c, r0.cul, null, 30, c.faction) || this.haven(c, null, r0.rel, 22, c.faction); if (!dst) continue;
      const n = this.movePeople(c, dst, r0.cul, null, c.pop * this.shareOf(c, r0.cul) * 0.15, 'refugiados');
      if (n > 0) {
        this.notePassage?.('refugee', c, dst, n);
        const k = r0.cul + '>' + dst.faction, t = tot.get(k) || { n: 0, cul: r0.cul, dst, src: c };
        t.n += n;
        if (!this.historyDisabled) (t.flows ||= []).push({ n, from: c.id, to: dst.id, cause: origins?.get(r0) });
        tot.set(k, t);
      }
    }
    for (const t of tot.values()) {
      if (t.n < 120) continue;
      const big = t.n >= 600;
      if (!gap(this, big ? 'refB' : 'ref', big ? 40 : 25)) continue;
      const event = this.log(big ? 2 : 1, 'guerra', [cap1(fmt(t.n)) + ' ' + los(this.cultures[t.cul]) + ' huyen de la guerra en ', this.rc(t.src), ' y buscan refugio en ', this.rc(t.dst), '.'], 'Cargaron lo que podían llevar a la espalda. Muchos no volverían nunca.');
      if (t.flows) this.historyRecord?.(event, { rule: 'refugeeStep', causes: t.flows.map(f => f.cause),
        primary: [{ k: 'u', id: t.cul }], affected: t.flows.flatMap(f => [{ k: 'c', id: f.from }, { k: 'c', id: f.to }]),
        effects: t.flows.map(({ n, from, to, cause }) => ({ name: 'población reasentada', value: n, from, to, cause })) });
    }
  };
  P.persecutionStep = function () {
    const y = this.year;
    for (const f of this.factions) {
      if (!f.alive || f.cities.length < 3 || (y + f.id) % 10) continue;
      const ru = this.chars[f.ruler]; if (!ru) continue;
      const zeal = (ru.traits && (ru.traits.indexOf('zelote') >= 0 || ru.traits.indexOf('fanatico') >= 0)) || (ru.psy && ru.psy.fan >= 78 && ru.psy.tol <= 30) || (f.law && f.law.relf === 0 && f.gov === 'teocracia');
      if (!zeal || this.rng.chance(0.6)) continue;
      let moved = 0, dst0 = null, relX = null;
      for (const id of f.cities) {
        const c = this.cities[id]; if (!c || !c.alive) continue;
        for (const m of this.mixOf(c).slice()) {
          if (m.rel === f.religion || m.p < 0.08) continue;
          const dst = this.haven(c, null, m.rel, 40, f.id); if (!dst) continue;
          const n = this.movePeople(c, dst, m.cul, m.rel, c.pop * m.p * 0.35, 'persecución religiosa');
          if (n > 0) { moved += n; dst0 = dst0 || dst; relX = relX != null ? relX : m.rel; if (this.addMemory) try { this.addMemory(m.cul, 'persecucion', 30, { tgt: f.religion }); } catch (e) { /* */ } }
        }
      }
      if (moved >= 250 && dst0 && gap(this, 'exodo', 45)) {
        const rel = this.religions[relX];
        const event = this.log(moved >= 900 ? 2 : 1, 'religion', [this.rp(ru), ' expulsa de ', this.art(f), this.rf(f), ' a quienes no comparten su fe: ' + fmt(moved) + ' fieles ', rel ? 'de ' : '', rel ? this.rr(rel) : '', ' parten hacia ', this.rc(dst0), ' y otras tierras.'], 'Les dieron un plazo para convertirse o marcharse. Se llevaron sus oficios, sus libros y sus deudas, y las ciudades que los acogieron prosperaron.');
        this.historyRecord?.(event, { rule: 'persecutionStep', primary: [{ k: 'p', id: ru.id }, { k: 'f', id: f.id }],
          conditions: [{ name: 'criterio de intolerancia satisfecho', value: true }],
          effects: [{ name: 'población reasentada total', value: moved }] });
      }
    }
  };
  // diásporas mercantiles a lo largo de las rutas
  P.diasporaStep = function () {
    const rs = this.routes || []; if (!rs.length) return;
    const r = this.rng;
    for (let k = 0; k < 18; k++) {
      const ro = rs[r.int(0, rs.length - 1)]; if (!ro || this.humanAge && (ro.dead || ro.blocked)) continue;
      let a = this.cities[ro.a], b = this.cities[ro.b]; if (!a || !b || !a.alive || !b.alive) continue;
      if (a.pop > b.pop) { const t = a; a = b; b = t; }
      if (a.culture === b.culture || a.pop < 100) continue;
      const moved = this.movePeople(a, b, a.culture, null, a.pop * (ro.sea ? 0.006 : 0.004), 'mercantil');
      if (this.humanAge && !this.finalFoundations && moved > 0) this.recordDiaspora(a, b, a.culture, moved);
    }
  };
  P.famineFlight = function () {
    const E = this.econ; if (!E || !E.famines) return;
    const x = X(this), y = this.year;
    for (const w of E.famines) {
      if (w.y <= x.famY || w.dead < 60) continue;
      const c = this.cities[w.c]; if (!c || !c.alive) continue;
      let dst = null, bd = 1e9;
      for (const o of this.citiesNear ? this.citiesNear(c, 16) : []) { if (o.faction === c.faction || !o.alive) continue; const d = dist(c, o); if (d < bd) { bd = d; dst = o; } }
      if (dst) this.movePeople(c, dst, c.culture, null, c.pop * 0.05, 'hambruna');
    }
    x.famY = y;
  };

  // ═════════ gobiernos en el exilio
  const _df = P.destroyFaction;
  P.destroyFaction = function (f) {
    let ru = null, cap = null;
    try {
      ru = this.chars[f.ruler]; cap = this.cities[f.capital];
      if (!cap || !cap.alive) { let bv = -1; for (const c of this.cities) { if (!c.alive || c.owners.indexOf(f.id) < 0) continue; const v = this.shareOf(c, f.culture) * c.pop + (c.id === f.capital ? 1e6 : 0); if (v > bv) { bv = v; cap = c; } } }
    } catch (e) { /* */ }
    const res = _df.apply(this, arguments);
    try {
      if (f.merged == null && ru && ru.died == null && (f.peakCities || 0) >= 4 && GOV[f.gov] && !GOV[f.gov].elective) {
        let host = null, bv = -1e9;
        for (const g of this.factions) {
          if (!g.alive || g === f) continue;
          const rl = this.peekRel(g.id, f.id); const op = rl ? rl.op : 0;
          const v = op + (g.religion === f.religion ? 25 : 0) + (g.culture === f.culture ? 20 : 0) + Math.min(20, g.cities.length);
          if (v > bv && (g.religion === f.religion || g.culture === f.culture || op > 10)) { bv = v; host = g; }
        }
        if (host) {
          const ex = { id: X(this).exiles.length, fid: f.id, name: f.name, base: f.baseName, gov: f.gov, art: this.art(f), head: ru.id, host: host.id, y: this.year, cul: f.culture, rel: f.religion, cap: cap ? cap.id : -1, alive: true };
          if (this.renaissance) ex.originRuler = ru.id;
          X(this).exiles.push(ex); ru.exile = ex.id; ru.court = host.id;
          if (this.finalFoundations || gap(this, 'exile', 30)) { const event = this.log(2, 'politica', [this.rp(ru), ', ' + (ru.female ? 'última soberana' : 'último soberano') + ' ', f.art === 'la ' || this.art(f) === 'la ' ? 'de la ' : 'del ', this.rf(f), ', huye a la corte ', this.art(host) === 'la ' ? 'de la ' : 'del ', this.rf(host), ': allí mantiene un gobierno en el exilio.'], 'Llevaba consigo el sello real, unos pocos fieles y la certeza de que volvería.');
            if (this.renaissance) { ex.departure = event.id; if (this.mythology?.mode === 'active') this.pinEvent(event.id); }
            if (this.finalFoundations) this.distinguishHistory('Rey sin Reino', ru.id, event,
              [{ k: 'f', id: f.id }, { k: 'f', id: host.id }]);
          }
        }
      }
    } catch (e) { console.error(e); }
    return res;
  };
  P.exileStep = function () {
    const y = this.year, r = this.rng;
    for (const ex of X(this).exiles) {
      if (!ex.alive) continue;
      let h = this.chars[ex.head];
      if (!h || h.died != null) {
        const kid = h && (h.children || []).map(id => this.chars[id]).find(k => k && k.died == null && this.age(k) >= 16 && !this.factions.some(g => g.alive && g.ruler === k.id));
        if (kid) { ex.head = kid.id; kid.exile = ex.id; kid.court = ex.host; h = kid; } else { ex.alive = false; ex.end = y; this.mythHeirOutcome?.(ex, 'rama sin sucesor'); continue; }
      }
      if (y - ex.y > 180) { ex.alive = false; ex.end = y; this.mythHeirOutcome?.(ex, 'pretensión expirada'); continue; }
      const host = this.factions[ex.host]; if (!host || !host.alive) { ex.alive = false; ex.end = y; this.mythHeirOutcome?.(ex, 'pérdida de la corte de acogida'); continue; }
      if (this.factions.some(g => g.alive && g.ruler === h.id)) { ex.alive = false; continue; }
      if (this.humanAge && !(h.amb || []).some(goal => goal.exile === ex.id)) {
        this.addAmbition(h, 'patria', ex.fid, { exile: ex.id });
      }
      const cap = this.cities[ex.cap]; if (!cap || !cap.alive) continue;
      const own = this.factions[cap.faction]; if (!own || !own.alive || own.cities.length < 2) continue;
      const rl = this.peekRel(host.id, own.id);
      if (y - ex.y < 15) continue;
      let chance = own.id === host.id ? 0.05 : (rl && rl.st === 'guerra' ? 0.12 : 0) + (cap.stability < 0.35 ? 0.08 : 0) + (this.shareOf(cap, ex.cul) > 0.5 && own.culture !== ex.cul ? 0.04 : 0);
      if (this.humanAge) chance += this.exileSupport(ex, h, cap, own, host);
      this.mythHeirClaim?.(ex, h, cap, chance);
      if (!r.chance(chance)) continue;
      const group = [cap, ...this.citiesNear(cap, 8).filter(o => o.alive && o.faction === own.id && o.id !== cap.id && this.shareOf(o, ex.cul) >= 0.4).slice(0, 2)];
      if (group.length >= own.cities.length) continue;
      const gov = GOV[ex.gov] && !GOV[ex.gov].elective ? ex.gov : 'reino';
      let nf = null;
      try { nf = this.spawnState(own, group, gov, { leader: h, how: 'restauracion', baseName: ex.base, seat: cap, religion: ex.rel, origin: 'exilio' }); } catch (e) { console.error(e); }
      if (!nf) continue;
      ex.alive = false; ex.end = y; ex.back = nf.id; h.exile = null;
      if (own.id !== host.id) { const rr = this.getRel(nf.id, host.id); rr.op = Math.min(100, rr.op + 40); }
      const eX = this.log(3, 'politica', ['Tras ' + (y - ex.y) + ' años de exilio, ', this.rp(h), ' regresa a ', this.rc(cap), ' y restaura ', this.art(nf), this.rf(nf), '.'], own.id === host.id ? `La corte que le dio asilo le devolvió también el trono: ${own.name} prefería un aliado agradecido a una provincia rebelde.` : `Los suyos nunca habían dejado de esperarlo, y ${own.name} no pudo retener la ciudad.`);
      if (eX) eX.great = true;
      if (this.humanAge && ex.support?.year === y) {
        const { spouse, general } = ex.support;
        const patrons = [spouse, general].filter(id => id != null).map(id => this.rp(this.chars[id]));
        const support = this.log(2, 'dinastia', [this.rp(h), ' obtiene apoyo para la restauración de ', this.rf(nf),
          ' de ', ...patrons.flatMap((patron, i) => i ? [' y ', patron] : [patron]), '.']);
        ex.support.event = support.id;
        this.historyRecord(support, { rule: 'exile.restorationSupport', causes: [eX.id],
          primary: [{ k: 'p', id: h.id }, { k: 'f', id: nf.id }, ...patrons.map(patron => ({ k: 'p', id: patron.id }))] });
      }
      this.mythHeirOutcome?.(ex, 'restauración', eX);
      if (this.finalFoundations) {
        if (h.id !== ex.originRuler && this.chars[h.father]?.children.includes(h.id) && h.father === ex.originRuler ||
            h.id !== ex.originRuler && this.chars[h.mother]?.children.includes(h.id) && h.mother === ex.originRuler) {
          this.distinguishHistory('Hijos del Exilio', h.id, eX, [{ k: 'p', id: ex.originRuler }, { k: 'f', id: nf.id }]);
        }
        if (y - ex.y >= 50 && group.length >= 3) this.distinguishHistory('Gran Restauración', h.id, eX,
          [{ k: 'f', id: ex.fid }, { k: 'f', id: nf.id }]);
      }
    }
  };

  // ═════════ pueblos sin Estado: el despertar nacional
  P.nationStep = function () {
    const y = this.year, r = this.rng, x = X(this);
    if (this.leadingEra && this.leadingEra() < 5) return;
    const has = new Set(this.factions.filter(f => f.alive && f.cities.length >= 1).map(f => f.culture));
    const by = new Map();
    for (const c of this.cities) { if (!c.alive || has.has(c.culture)) continue; let a = by.get(c.culture); if (!a) by.set(c.culture, a = []); a.push(c); }
    for (const [cul, cs] of by) {
      if (cs.length < 3 || (x.natl[cul] != null && y - x.natl[cul] < 120)) continue;
      const byF = new Map(); for (const c of cs) { let a = byF.get(c.faction); if (!a) byF.set(c.faction, a = []); a.push(c); }
      for (const [fid, grp] of byF) {
        const f = this.factions[fid]; if (!f || !f.alive || grp.length < 2 || f.cities.length < grp.length + 4) continue;
        const st = grp.reduce((s, c) => s + c.stability, 0) / grp.length;
        if (st > 0.55 || !r.chance(0.12) || !gap(this, 'nat', 70)) continue;
        x.natl[cul] = y;
        const seed = grp.reduce((a, b) => (b.pop > a.pop ? b : a));
        const u = this.cultures[cul];
        this.log(2, 'politica', ['Despierta el movimiento nacional de ', los(u), ': en ', this.rc(seed), ' reclaman un Estado propio frente a ', this.art(f), this.rf(f), '.'], `Eran ${fmt(grp.reduce((s, c) => s + c.pop * this.shareOf(c, cul), 0))} y no tenían un rey, ni una ley, ni una bandera que fueran suyos. Unos poetas les recordaron que antes sí los habían tenido.`);
        if (r.chance(0.5) && this.secede) { try { this.secede(f, seed, grp.slice(0, 4)); } catch (e) { console.error(e); } }
        else for (const c of grp) c.stability = Math.max(0.05, c.stability - 0.15);
        break;
      }
    }
  };

  // ═════════ pueblos nómadas
  const STEPPE = new Set([PX.B.GRASS, PX.B.PLAINS, PX.B.DESERT, PX.B.SAVANNA, PX.B.TUNDRA]);
  const landOf = (s, c) => (s.geoOf && s.geoOf.isl ? s.geoOf.isl[c.i] : 0);
  P.nomadStep = function () {
    const y = this.year, r = this.rng, x = X(this);
    // los que caminan
    for (const n of x.nomads) {
      if (!n.alive) continue;
      const t = clamp((y - n.y0) / Math.max(1, n.eta - n.y0), 0, 1);
      n.x = n.sx + (n.tx - n.sx) * t; n.y = n.sy + (n.ty - n.sy) * t;
      if (y < n.eta) continue;
      const c = this.successorCity(n.tc) || this.citiesNear({ x: n.tx, y: n.ty }, 14).find(city => city.alive);
      const u = this.cultures[n.cul];
      if (!c || !u) continue; // el grupo sigue en tránsito hasta encontrar un asentamiento
      const own = this.factions[c.faction];
      const weak = own && (own.cities.length <= 6 || (own.mil || 0) < n.pop / 60 || c.stability < 0.4);
      let nf = null;
      if (own && weak && r.chance(0.7) && own.cities.length > 1) {
        const grp = [c, ...this.citiesNear(c, 7).filter(o => o.alive && o.faction === own.id && o.id !== c.id).slice(0, 2)];
        if (grp.length >= own.cities.length) grp.length = Math.max(1, own.cities.length - 1);
        nf = this.spawnState(own, grp, GOV.horda && own.era <= 3 ? 'horda' : 'reino', { how: 'conquista', seat: c, religion: n.rel, origin: 'nomadas' });
      }
      const before = c.pop;
      c.pop += n.pop;
      c.peak = Math.max(c.peak || 0, c.pop);
      this.receiveCohorts(c, n.cohorts || [{ cul: n.cul, rel: n.rel, n: n.pop }], before);
      n.alive = false; n.end = y;
      if (nf) {
        c.culture = nf.culture = n.cul; c.cultureSince = y;
        const e = this.log(3, 'guerra', ['Tras ' + (y - n.y0) + ' años de camino, ', los(u), ' llegan a ', this.rc(c), ', la toman y fundan ', this.art(nf), this.rf(nf), '.'], n.why + ' Los que esperaban saqueadores se encontraron con colonos: venían para quedarse.');
        if (e) e.great = true;
        continue;
      }
      this.log(2, 'cultura', ['Tras ' + (y - n.y0) + ' años de camino, ', los(u), ' se asientan en paz en ', this.rc(c), (own ? ', bajo la protección ' + (this.art(own) === 'la ' ? 'de la ' : 'del ') : ''), own ? this.rf(own) : '', '.'], n.why + ' Llegaron cansados, y les dieron tierras a cambio de soldados.');
    }
    x.nomads = x.nomads.filter(n => n.alive || y - n.end < 1);
    // los que se ponen en marcha
    if (y % 10 !== 6 || y - x.lastNomad < 300 || x.nomads.some(n => n.alive)) return;
    const era = this.leadingEra ? this.leadingEra() : 3; if (era < 1 || era > 6) return;
    const W = this.w;
    const cand = [];
    for (const f of this.factions) {
      if (!f.alive || f.cities.length > 3 || f.cities.length < 1) continue;
      const u = this.cultures[f.culture]; if (!u) continue;
      const cs = f.cities.map(id => this.cities[id]).filter(c => c && c.alive);
      const steppe = cs.filter(c => W && STEPPE.has(W.biome[c.i])).length;
      const nom = (u.traditions || []).indexOf('nomadas') >= 0 || f.gov === 'horda';
      if (!nom && steppe < cs.length) continue;
      const press = (f.lastFamine && y - f.lastFamine < 30 ? 2 : 0) + (f.wars ? 1 : 0) + (nom ? 2 : 0);
      if (press < 2) continue;
      cand.push({ f, cs, w: press });
    }
    if (!cand.length || !r.chance(0.5)) return;
    const pk = r.weighted(cand, q => q.w), f = pk.f, src = pk.cs.reduce((a, b) => (b.pop > a.pop ? b : a));
    const land = landOf(this, src);
    const tg = this.cities.filter(c => c.alive && c.faction !== f.id && landOf(this, c) === land && dist(c, src) >= 30 && dist(c, src) <= 90 && c.level >= 2);
    if (!tg.length) return;
    const tc = r.weighted(tg, c => (c.food || 1) * (this.factions[c.faction].cities.length <= 6 ? 3 : 1));
    let take = 0;
    const cohorts = new Map();
    for (const c of pk.cs) {
      const moving = c.pop * 0.4;
      for (const m of this.mixOf(c)) {
        const key = m.cul + '/' + m.rel;
        const group = cohorts.get(key) || { cul: m.cul, rel: m.rel, n: 0 };
        group.n += m.p * moving; cohorts.set(key, group);
      }
      c.pop -= moving; take += moving;
    }
    const u = this.cultures[f.culture];
    const why = f.lastFamine && y - f.lastFamine < 30 ? 'La hierba se había secado y los rebaños morían.' : f.wars ? 'Sus vecinos los empujaban desde todos lados.' : 'Los ancianos contaban que más allá del horizonte había tierras mejores.';
    const n = { id: x.nomads.length, cul: f.culture, rel: f.religion, pop: take, cohorts: [...cohorts.values()], sx: src.x, sy: src.y, x: src.x, y: src.y, tx: this.cities[tc.id].x, ty: this.cities[tc.id].y, tc: tc.id, y0: y, eta: y + r.int(60, 200), alive: true, why };
    x.nomads.push(n); x.lastNomad = y;
    this.log(2, 'cultura', [cap1(los(u)) + ' abandonan sus tierras en torno a ', this.rc(src), ' y emprenden un largo camino: ' + fmt(take) + ' personas, con sus rebaños y sus carros.'], why);
  };

  // ═════════ etnogénesis
  P.ethnoStep = function () {
    const y = this.year, r = this.rng, x = X(this);
    if (y - x.lastEthno < 500) return;
    const groups = new Map();
    for (const c of this.cities) {
      if (!c.alive || !c.coY) continue;
      for (const k in c.coY) if (y - c.coY[k] >= 120) { let a = groups.get(k); if (!a) groups.set(k, a = []); a.push(c); }
    }
    for (const [k, cs] of groups) {
      if (cs.length < 3 || !r.chance(0.3)) continue;
      const [a, b] = k.split('-').map(Number), A = this.cultures[a], B = this.cultures[b];
      if (!A || !B || A.alive === false || B.alive === false) continue;
      const seat = cs.reduce((p, q) => (q.pop > p.pop ? q : p));
      const nu = this.newCulture(A, seat);
      const n1 = A.name, n2 = B.name;
      let nm = n1.slice(0, Math.ceil(n1.length / 2)) + n2.slice(Math.floor(n2.length / 2)).toLowerCase();
      if (this.usedNames && this.usedNames.has(nm)) nm = n2.slice(0, Math.ceil(n2.length / 2)) + n1.slice(Math.floor(n1.length / 2)).toLowerCase();
      if (this.usedNames) this.usedNames.add(nm);
      nu.name = nm; nu.hybrid = [a, b];
      const ca = A.color, cb = B.color;
      if (ca && cb) { nu.color = [Math.round((ca[0] + cb[0]) / 2), Math.round((ca[1] + cb[1]) / 2), Math.round((ca[2] + cb[2]) / 2)]; nu.css = PX.rgbCss(nu.color); }
      for (const c of cs) {
        for (const m of this.mixOf(c)) if (m.cul === a || m.cul === b) m.cul = nu.id;
        const M = c.mix, mg = new Map(); for (const m of M) { const kk = m.cul + ':' + m.rel; const o = mg.get(kk); if (o) o.p += m.p; else mg.set(kk, { cul: m.cul, rel: m.rel, p: m.p }); }
        c.mix = [...mg.values()]; norm(c, y);
        if (this.mixCul(c)[0][0] === nu.id) { c.culture = nu.id; c.cultureSince = y; }
        delete c.coY;
        const f = this.factions[c.faction]; if (f && f.capital === c.id && (f.culture === a || f.culture === b)) f.culture = nu.id;
      }
      x.lastEthno = y;
      const e = this.log(3, 'cultura', ['En torno a ', this.rc(seat), ', después de generaciones de vivir juntos, ', los(A), ' y ', los(B), ' ya no se distinguen: nace un pueblo nuevo, ', this.ru(nu), ', con su propia lengua y sus propias fiestas.'], 'Los abuelos aún hablaban dos lenguas; los nietos, una sola, que no era ninguna de las dos.');
      if (e) e.great = true;
      break;
    }
  };

  // ═════════ gancho anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const y = this.year;
    const run = (k, fn) => { try { fn(); } catch (e) { console.error(k, e); } };
    if (this.memX) this.memX.lastHyb = y; // la etnogénesis la lleva este módulo
    run('drift', () => { for (const c of this.cities) if (c.alive && (c.id + y) % 5 === 0) this.mixDrift(c); });
    if (y % 5 === 1) { run('ref', () => this.refugeeStep()); run('dias', () => this.diasporaStep()); run('fam', () => this.famineFlight()); }
    run('pers', () => this.persecutionStep());
    if (y % 5 === 2) run('exile', () => this.exileStep());
    if (y % 20 === 9) run('nat', () => this.nationStep());
    run('nomad', () => this.nomadStep());
    if (y % 10 === 3) run('ethno', () => this.ethnoStep());
  };

  // ═════════ dibujo: la columna de los nómadas
  if (R) {
    const _dll = R.drawLifeLabels;
    R.drawLifeLabels = function (ctx, toS, zc) {
      if (_dll) _dll.call(this, ctx, toS, zc);
      const s = this.sim; if (!s || !s.ppl || !s.ppl.nomads.length) return;
      ctx.save();
      try {
        for (const n of s.ppl.nomads) {
          if (!n.alive) continue;
          const u = s.cultures[n.cul]; if (!u) continue;
          const [sx, sy] = toS(n.x * T + T / 2, n.y * T + T / 2);
          if (sx < -60 || sy < -60 || sx > ctx.canvas.width + 60 || sy > ctx.canvas.height + 60) continue;
          const dx = n.tx - n.sx, dy = n.ty - n.sy, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
          const sc = Math.max(1, Math.min(3, zc * 1.2)), k = Math.round(2 * sc);
          for (let i = 0; i < 7; i++) {
            const bx = Math.round(sx - ux * i * 5 * sc), by = Math.round(sy - uy * i * 5 * sc + ((i % 2) ? 1 : 0));
            ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(bx - k, by - k + 1, k * 2 + 1, k * 2);
            ctx.fillStyle = i % 3 === 0 ? '#d9c39a' : u.css; ctx.fillRect(bx - k + 1, by - k, k * 2 - 1, k * 2 - 1);
          }
          ctx.font = `${Math.round(9 * Math.min(1.3, sc))}px monospace`; ctx.textAlign = 'center';
          ctx.fillStyle = 'rgba(0,0,0,0.7)'; ctx.fillText(los(u), sx + 1, sy - 9 * sc + 1);
          ctx.fillStyle = '#f0e2c0'; ctx.fillText(los(u), sx, sy - 9 * sc);
        }
      } catch (e) { console.error(e); } finally { ctx.restore(); }
    };
  }

  // ═════════ interfaz
  const insBefore = (h, mark, b) => { const i = h.indexOf(mark); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : null; };
  const firstH3 = (h, b) => { const i = h.indexOf('<h3'); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b; };
  if (U) {
    const populationView = c => c.mix?.length ? c.mix : [{ cul: c.culture, rel: c.religion, p: 1 }];
    U.popHTML = function (c) {
      const s = this.sim; if (!c.mix || c.mix.length < 2) return '';
      let h = '<h3>POBLACIÓN</h3><div class="ppl-stack">';
      for (const m of c.mix) { const u = s.cultures[m.cul]; h += `<i style="width:${(m.p * 100).toFixed(1)}%;background:${u ? u.css : '#777'}" title="${u ? esc(u.name) : ''} ${pct(m.p)}"></i>`; }
      h += '</div>';
      for (const m of c.mix) {
        const u = s.cultures[m.cul], r = s.religions[m.rel];
        h += `<div class="row"><span class="grow">${u ? this.lu(u) : '—'} <span class="muted small">· ${r ? esc(r.name) : ''}</span></span><span class="num">${pct(m.p)}</span></div>`;
      }
      return h;
    };
    const _pc = U.pCity;
    U.pCity = function (c) {
      const h = _pc.call(this, c); if (!c || !c.alive) return h;
      try { const b = this.popHTML(c); return b ? firstH3(h, b) : h; } catch (e) { console.error(e); return h; }
    };
    U.diaHTML = function (u) {
      const s = this.sim; let home = 0, out = 0; const top = [];
      for (const c of s.cities) {
        if (!c.alive || !c.mix) continue;
        const sh = populationView(c).reduce((share, group) => share + (group.cul === u.id ? group.p : 0), 0); if (sh <= 0) continue;
        const n = c.pop * sh, f = s.factions[c.faction];
        if (f && f.culture === u.id) home += n; else { out += n; top.push([c, n]); }
      }
      if (out < 40) return '';
      top.sort((a, b) => b[1] - a[1]);
      const stateless = !s.factions.some(f => f.alive && f.culture === u.id);
      let h = '<h3>DIÁSPORA</h3>';
      if (stateless) h += '<div class="banner">Un pueblo sin Estado propio</div>';
      h += `<div class="row"><span class="grow">Viven bajo gobiernos ajenos</span><span class="num">${fmt(out)}${home ? ' · ' + pct(out / (out + home)) : ''}</span></div>`;
      for (const [c, n] of top.slice(0, 5)) h += `<div class="row"><span class="grow small">${this.lc(c)} <span class="muted">· ${this.lf(s.factions[c.faction])}</span></span><span class="num small">${fmt(n)}</span></div>`;
      return h;
    };
    const _pu = U.pCulture;
    U.pCulture = function (u) {
      const h = _pu.call(this, u); if (!u) return h;
      try { const b = this.diaHTML(u); if (!b) return h; return insBefore(h, '<h3>REINOS DE ESTA CULTURA', b) || insBefore(h, '<h3>MEMORIA', b) || h + b; } catch (e) { console.error(e); return h; }
    };
    U.minHTML = function (f) {
      const s = this.sim, by = new Map(); let tot = 0;
      for (const id of f.cities) { const c = s.cities[id]; if (!c || !c.alive) continue; tot += c.pop; for (const m of populationView(c)) if (m.cul !== f.culture) by.set(m.cul, (by.get(m.cul) || 0) + c.pop * m.p); }
      const L = [...by].filter(q => q[1] / tot >= 0.03).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const ex = (s.ppl ? s.ppl.exiles : []).filter(e => e.alive && e.host === f.id);
      if (!L.length && !ex.length) return '';
      let h = '<h3>MINORÍAS</h3>';
      for (const [cul, n] of L) h += `<div class="row"><span class="grow">${this.lu(s.cultures[cul])}</span><span class="num">${fmt(n)} · ${pct(n / tot)}</span></div>`;
      for (const e of ex) h += `<div class="small">Acoge al gobierno en el exilio ${e.art === 'la ' ? 'de la' : 'del'} ${esc(e.name)} (desde ${fy(e.y)}): ${this.lp(s.chars[e.head])}.</div>`;
      return h;
    };
    const _pf = U.pFaction;
    U.pFaction = function (f) {
      const h = _pf.call(this, f); if (!f || !f.alive) return h;
      try { const b = this.minHTML(f); if (!b) return h; return insBefore(h, '<h3>CIUDADES', b) || h + b; } catch (e) { console.error(e); return h; }
    };
    const _pch = U.pChar;
    U.pChar = function (ch) {
      const h = _pch.call(this, ch);
      try {
        const s = this.sim; if (!ch || ch.exile == null || !s.ppl) return h;
        const e = s.ppl.exiles[ch.exile]; if (!e || !e.alive) return h;
        return firstH3(h, `<div class="banner">En el exilio desde ${fy(e.y)}, en la corte ${s.art(s.factions[e.host]) === 'la ' ? 'de la' : 'del'} ${this.lf(s.factions[e.host])}: reclama el trono ${e.art === 'la ' ? 'de la' : 'del'} ${esc(e.name)}.</div>`);
      } catch (er) { console.error(er); return h; }
    };
  }
})();
