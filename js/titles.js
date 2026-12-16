// PIXEL ERAS · fase 9: títulos feudales — condados, ducados, reinos e imperios de jure;
// herencia por títulos, reclamaciones como casus belli, reyes vasallos, virreinatos y protectorados.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, GOV = PX.GOV;
  const has = (a, k) => a.indexOf(k) >= 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const TIER = { 1: 'Condado', 2: 'Ducado', 3: 'Reino', 4: 'Imperio' };
  PX.TITLE_TIER = TIER;

  // ── nuevos rangos de Estado
  GOV.condado = { n: 'Condado', rank: 2, t: ['Conde', 'Condesa'], fmt: n => 'Condado de ' + n, art: 'el', d: 'Un señorío pequeño: una o pocas ciudades con sus aldeas, gobernadas por un conde.' };
  GOV.ducado = { n: 'Ducado', rank: 2, t: ['Duque', 'Duquesa'], fmt: n => 'Ducado de ' + n, art: 'el', d: 'Varios condados unidos bajo un duque: el escalón entre el condado y el reino.' };
  const ST = PX.STYLES || {};
  if (ST.oriental) { ST.oriental.condado = { t: ['Bey', 'Beya'], fmt: n => 'Beylicato de ' + n, art: 'el' }; ST.oriental.ducado = { t: ['Emir', 'Emira'], fmt: n => 'Emirato de ' + n, art: 'el' }; }
  if (ST.nordico) { ST.nordico.condado = { t: ['Jarl', 'Jarl'], fmt: n => 'Jarlazgo de ' + n, art: 'el' }; }
  if (ST.estepario) { ST.estepario.condado = { t: ['Bek', 'Beka'], fmt: n => 'Ulus de ' + n, art: 'el' }; ST.estepario.ducado = { t: ['Noyan', 'Noyana'], fmt: n => 'Tumen de ' + n, art: 'el' }; }
  const RK = { tribu: 0, jefatura: 1, horda: 1, condado: 1.5, principado: 2, ducado: 2, reino: 3, imperio: 4 };
  const FEUD = new Set(['tribu', 'jefatura', 'principado', 'condado', 'ducado', 'reino', 'imperio']);

  // ── utilidades
  P.tname = function (t) { return TIER[t.tier] + ' de ' + t.base; };
  P.rT = function (t) { return { k: 'i', id: t.id, n: this.tname(t) }; };
  P.liegeOf = function (f) { let o = f, n = 0; while (o.overlord >= 0 && n++ < 6) { const u = this.factions[o.overlord]; if (!u || !u.alive) break; o = u; } return o; };
  P.titlesOf = function (f, tier) { return (this.titles || []).filter(t => t.holder === f.id && !t.gone && (tier == null || t.tier === tier)); };
  P.topTier = function (f) { let m = 0; for (const t of this.titles || []) if (t.holder === f.id && !t.gone && t.tier > m) m = t.tier; return m; };
  P.primaryTitle = function (f) { let b = null; for (const t of this.titles || []) if (t.holder === f.id && !t.gone && (!b || t.tier > b.tier || (t.tier === b.tier && t.de.length > b.de.length))) b = t; return b; };
  P.duchyOfCity = function (c) { return c.duchy != null && c.duchy >= 0 ? this.titles[c.duchy] : null; };
  P.subjKind = function (f) { if (f.overlord < 0) return null; if (f.gov === 'virreinato') return 'virreinato'; return f.subj || 'vasallo'; };
  PX.SUBJ = { vasallo: 'vasallo', apanage: 'infantazgo (vasallo de su hermano)', rey: 'rey vasallo', virreinato: 'virreinato', protectorado: 'protectorado' };

  const newTitle = (s, tier, base, seat, de, color) => {
    const t = { id: s.titles.length, tier, base, seat, de: de.slice(), parent: -1, holder: -1, since: s.year, y0: s.year, color: color || [140, 130, 110], hist: [] };
    s.titles.push(t);
    return t;
  };
  P.setTitleHolder = function (t, fid) { setHolder(this, t, fid); };
  const setHolder = (s, t, fid) => { if (t.holder === fid) return; t.holder = fid; t.since = s.year; t.hist.push({ y: s.year, f: fid }); if (t.hist.length > 40) t.hist.shift(); };

  // ═════════ 1. el mapa de jure: los ducados nacen alrededor de las ciudades mayores
  P.duchyStep = function () {
    const T = this.titles, R = 11, MAX = 7;
    const duchies = T.filter(t => t.tier === 2 && !t.gone);
    const near = (c, maxD) => {
      let best = null, bd = maxD;
      for (const d of duchies) {
        if (d.de.length >= MAX) continue;
        const sc = this.cities[d.seat];
        const dd = Math.hypot(c.x - sc.x, c.y - sc.y) + (c.land !== sc.land ? 6 : 0);
        if (dd < bd) { bd = dd; best = d; }
      }
      return best;
    };
    const free = this.cities.filter(c => c.alive && !(c.duchy >= 0) && this.factions[c.faction].era >= 1).sort((a, b) => b.pop - a.pop);
    for (const c of free) {
      if (c.duchy >= 0) continue;
      const d = near(c, R * 0.75);
      if (d) { d.de.push(c.id); c.duchy = d.id; continue; }
      const grp = [c];
      for (const o of free) {
        if (o === c || o.duchy >= 0 || o.faction !== c.faction || grp.length >= 5) continue;
        if (Math.hypot(o.x - c.x, o.y - c.y) + (o.land !== c.land ? 6 : 0) < R) grp.push(o);
      }
      const f = this.factions[c.faction];
      if (grp.length < 2 && f.cities.length > 1) continue;
      const nd = newTitle(this, 2, c.name, c.id, grp.map(g => g.id), PX.shade ? PX.shade(f.color, 0.9) : f.color);
      for (const g of grp) g.duchy = nd.id;
      duchies.push(nd);
    }
  };

  // ═════════ 2. quién tiene cada título (de facto)
  P.titleHolders = function () {
    const T = this.titles, F = this.factions;
    for (const d of T) {
      if (d.tier !== 2 || d.gone) continue;
      d.de = d.de.filter(id => this.cities[id].alive);
      if (!d.de.length) { d.gone = true; setHolder(this, d, -1); continue; }
      const cnt = new Map(); for (const id of d.de) { const k = this.cities[id].faction; cnt.set(k, (cnt.get(k) || 0) + 1); }
      let best = -1, bv = 0; for (const [k, v] of cnt) if (v > bv) { bv = v; best = k; }
      const cur = d.holder >= 0 && F[d.holder].alive ? cnt.get(d.holder) || 0 : 0;
      if (cur > 0 && cur * 2 >= d.de.length && cur >= bv * 0.75) continue;
      setHolder(this, d, bv * 2 >= d.de.length ? best : cur > 0 ? d.holder : -1);
    }
    // reinos e imperios: los tiene quien controla (directamente o por sus vasallos) la mayor parte
    for (const tier of [3, 4]) for (const k of T) {
      if (k.tier !== tier || k.gone) continue;
      k.de = k.de.filter(id => !T[id].gone && T[id].parent === k.id);
      if (!k.de.length) { k.gone = true; setHolder(this, k, -1); continue; }
      const cnt = new Map();
      const add = fid => cnt.set(fid, (cnt.get(fid) || 0) + 1);
      for (const id of k.de) { const h = T[id].holder; if (h < 0) continue; add(h); const o = F[h].overlord; if (o >= 0 && F[o].alive) add(o); }
      const cur = k.holder >= 0 && F[k.holder].alive ? cnt.get(k.holder) || 0 : 0;
      if (cur > 0 && cur * 3 >= k.de.length) continue;
      let best = -1, bv = 0; for (const [fid, v] of cnt) if (v > bv || (v === bv && F[fid].overlord < 0)) { bv = v; best = fid; }
      if (best >= 0 && bv * 2 > k.de.length) {
        // un señor no usurpa el título de su propio vasallo
        if (k.holder >= 0 && F[k.holder].alive && F[k.holder].overlord === best && cur > 0) continue;
        const old = k.holder, vacant = old < 0 || !F[old].alive;
        setHolder(this, k, best);
        const f = F[best];
        if (GOV[f.gov].elective || !FEUD.has(f.gov)) continue;
        const ru = this.chars[f.ruler];
        if (vacant && this.year - (k.vacantY || k.y0) >= 60) {
          this.crown(f, k, `${this.tname(k)} llevaba ${this.year - (k.vacantY || k.y0)} años sin señor. Al reunir la mayor parte de sus tierras, ${ru ? ru.name : f.name} reclamó la vieja corona.`, true);
        } else if (!vacant) this.log(2, 'politica', [this.art(f, true), this.rf(f), ' se hace con el título de ', this.rT(k), ', que perdió ', this.rf(F[old]), '.']);
      } else if (cur === 0 && k.holder >= 0) { setHolder(this, k, -1); k.vacantY = this.year; }
    }
  };

  // ═════════ 3. crear reinos e imperios (o reclamar los antiguos)
  P.crown = function (f, t, why, restore) {
    const ru = this.chars[f.ruler];
    const g = t.tier >= 4 ? 'imperio' : 'reino';
    const old = { k: 'f', id: f.id, n: f.name }, oldArt = this.art(f);
    const renamed = !this.factions.some(o => o.alive && o !== f && o.baseName === t.base);
    if (renamed) f.baseName = t.base;
    if (RK[f.gov] < RK[g]) { f.gov = g; f.govHist.push({ y: this.year, g }); if (ru) ru.govAt = g; }
    this.renameFaction(f);
    f.lastCrown = this.year;
    const T = ru ? this.govDef(f).t[ru.female ? 1 : 0] : '';
    if (restore) this.log(3, 'politica', [ru ? this.rp(ru) : this.rf(f), renamed ? ` se corona ${T} y restaura el ` : ` se corona ${T} y reclama el viejo `, this.rT(t), ': ', oldArt, old, ' se convierte en ', this.art(f), this.rf(f), '.'], why);
    else this.log(3, 'politica', [ru ? this.rp(ru) : this.rf(f), ` se proclama ${T}: `, oldArt, old, ' se convierte en ', this.art(f), this.rf(f), '.'], why);
  };
  P.titleCreate = function () {
    const T = this.titles, F = this.factions;
    for (const f of F) {
      if (!f.alive || f.era < 2 || GOV[f.gov].elective || !FEUD.has(f.gov) || f.overlord >= 0 && f.subj !== 'rey') continue;
      const mineD = T.filter(t => t.tier === 2 && !t.gone && t.holder >= 0 && (t.holder === f.id || (F[t.holder].overlord === f.id)));
      const myK = T.filter(t => t.tier === 3 && !t.gone && t.holder >= 0 && (t.holder === f.id || F[t.holder].overlord === f.id));
      // reino nuevo con los ducados que aún no pertenecen a ningún reino
      if (!myK.some(k => k.holder === f.id) && f.overlord < 0) {
        const loose = mineD.filter(d => d.parent < 0);
        const want = (mineD.length >= 2 && f.cities.length >= 5) || RK[f.gov] >= 3;
        if (want && loose.length >= (RK[f.gov] >= 3 ? 1 : 2)) {
          const cap = this.cities[f.capital];
          const k = newTitle(this, 3, f.baseName, cap ? cap.id : loose[0].seat, loose.map(d => d.id), f.color);
          for (const d of loose) d.parent = k.id;
          setHolder(this, k, f.id);
          if (RK[f.gov] < 3) this.crown(f, k, `${f.name} gobernaba ya ${loose.length} ducados y ${f.cities.length} ciudades: un trono ducal se le quedaba pequeño.`);
          continue;
        }
      }
      // imperio: dos reinos o más, o un gran reino de pueblos diversos
      const ownK = myK.filter(k => k.holder === f.id);
      if (f.overlord < 0 && f.era >= 3 && !T.some(t => t.tier === 4 && !t.gone && t.holder === f.id) && (myK.length >= 2 || (RK[f.gov] >= 4 && myK.length >= 1))) {
        const loose = myK.filter(k => k.parent < 0);
        if (loose.length >= (RK[f.gov] >= 4 ? 1 : 2)) {
          const cap = this.cities[f.capital];
          const e = newTitle(this, 4, f.baseName, cap ? cap.id : this.titles[loose[0].de[0]].seat, loose.map(k => k.id), f.color);
          for (const k of loose) k.parent = e.id;
          setHolder(this, e, f.id);
          if (RK[f.gov] < 4) this.crown(f, e, `Bajo su cetro había ${myK.length} reinos${ownK.length < myK.length ? ', algunos gobernados por reyes vasallos' : ''}. Ninguna corona real bastaba ya: hacía falta una imperial.`);
        }
      }
    }
    // el de jure sigue al de facto con el tiempo: un ducado suelto o retenido un siglo pasa al reino de su señor
    for (const d of T) {
      if (d.tier < 2 || d.tier > 3 || d.gone || d.holder < 0) continue;
      if (this.year - d.since < 100) continue;
      const lf = this.liegeOf(F[d.holder]);
      const up = T.find(k => k.tier === d.tier + 1 && !k.gone && (k.holder === d.holder || k.holder === lf.id));
      if (!up || up.id === d.parent) continue;
      if (d.parent >= 0) { const p = T[d.parent]; p.de = p.de.filter(x => x !== d.id); }
      d.parent = up.id; up.de.push(d.id);
    }
  };

  // ═════════ 4. el rango del Estado sigue a sus títulos
  const _upd = P.updateGov;
  P.updateGov = function (f) {
    if (!this.titles || f.era < 2 || !FEUD.has(f.gov) || GOV[f.gov].elective) return _upd.call(this, f);
    const tier = this.topTier(f);
    let g = tier >= 4 ? 'imperio' : tier === 3 ? 'reino' : tier === 2 ? 'ducado' : 'condado';
    if (g === f.gov) return;
    if (has(this.cultures[f.culture].traditions, 'nomadas') && f.era <= 3 && RK[g] < 2) return _upd.call(this, f);
    const lastG = f.govHist.length ? f.govHist[f.govHist.length - 1].y : f.founded;
    if (RK[g] < RK[f.gov]) {
      // perder la corona: se da margen para que los títulos se formen y para recuperar lo perdido
      if (this.year - lastG < 40 || this.year - (this.titlesY || 0) < 40 || this.year - (f.lastCrown || -999) < 40) return;
      if (RK[f.gov] >= 3 && f.cities.length >= (RK[f.gov] >= 4 ? 14 : 6)) return; // grandes de hecho aunque no de jure
    }
    if (f.gov === 'principado' || f.gov === 'tribu' || f.gov === 'jefatura' || this.year - f.founded < 3) {
      f.gov = g; this.renameFaction(f); f.govHist.push({ y: this.year, g }); const ru = this.chars[f.ruler]; if (ru) ru.govAt = g;
      return;
    }
    if (RK[g] > RK[f.gov] && RK[g] >= 3) return; // las coronas se proclaman en titleCreate
    this.changeGov(f, g, RK[g] > RK[f.gov] ? 'up' : 'down');
  };

  // ═════════ 5. herencia por títulos
  const _canP = P.canPartition;
  P.canPartition = function (f, dead) {
    if (this.titles && f.era >= 2 && this.topTier(f) >= 2) return null; // los reinos con títulos se heredan por títulos
    return _canP.call(this, f, dead);
  };
  P.grantRealm = function (f, kid, dead, cities, title, gov, subj) {
    const seat = this.cities[title.seat] && this.cities[title.seat].alive && cities.includes(this.cities[title.seat]) ? this.cities[title.seat] : cities.reduce((a, b) => (b.pop > a.pop ? b : a));
    const nf = this.newFaction({ culture: this.cultures[seat.culture], religion: this.religions[f.religion], baseName: title.base, era: f.era, tp: f.tp, parent: f.id, origin: 'herencia' });
    for (const c of cities) { c.faction = nf.id; c.owners.push(nf.id); c.conquered = this.year - 30; c.stability = Math.max(c.stability, 0.6); }
    nf.capital = seat.id; nf.cities = cities.map(c => c.id); nf.pop = cities.reduce((a, c) => a + c.pop, 0);
    f.cities = f.cities.filter(id => this.cities[id].faction === f.id);
    nf.gov = gov; this.renameFaction(nf);
    nf.gold = Math.round(f.gold * cities.length / Math.max(1, f.cities.length + cities.length)); f.gold -= nf.gold;
    kid.how = 'herencia'; kid.pred = dead.id;
    this.setRuler(nf, kid, true);
    nf.house = kid.house;
    if (subj) { nf.overlord = f.id; nf.subj = subj; }
    const rl = this.getRel(f.id, nf.id); rl.op = subj ? this.rng.int(5, 30) : this.rng.int(-20, 15); rl.st = 'paz';
    nf.subjY = this.year;
    setHolder(this, title, nf.id);
    if (title.tier === 3) for (const id of title.de) { const d = this.titles[id]; if (d.holder === f.id && d.de.some(x => this.cities[x].faction === nf.id)) setHolder(this, d, nf.id); }
    this.markCityOwnershipChanged();
    kid.deeds.push(`Heredó ${this.tname(title)}${subj ? ' como vasallo de ' + f.name : ''} (año ${this.year}).`);
    return nf;
  };
  P.titleSplit = function (f, dead, heir) {
    const r = this.rng, y = this.year, T = this.titles;
    if (f.era < 2 || f.era >= 7) return;
    const kids = dead.children.map(id => this.chars[id]).filter(k => k && k.died == null && k.id !== heir.id && this.age(k) >= 14 && k.house === dead.house && !(k.rulerOf >= 0 && k.reignEnd == null)).sort((a, b) => a.born - b.born).slice(0, 3);
    if (!kids.length) return;
    const cul = this.cultures[f.culture];
    const gavel = has(cul.traditions, 'nomadas') || has(cul.traditions, 'clanes') || cul.law === 'antiguedad';
    let p = gavel ? 0.8 : 0.4;
    if (f.era >= 5) p *= 0.6;
    if (this.player && this.player.house === dead.house) p *= 0.6;
    const cap = this.cities[f.capital];
    const capD = cap ? this.duchyOfCity(cap) : null;
    const capK = capD && capD.parent >= 0 ? T[capD.parent] : null;
    const emp = T.find(t => t.tier === 4 && !t.gone && t.holder === f.id);
    const ks = T.filter(t => t.tier === 3 && !t.gone && t.holder === f.id && t !== capK);
    const own = t => t.de.flatMap(id => T[id].tier === 2 ? T[id].de : []).map(id => this.cities[id]).filter(c => c.alive && c.faction === f.id && c.id !== f.capital);
    const given = [];
    // varios reinos: el mayor hereda la corona principal; los demás, un reino cada uno
    if (ks.length && r.chance(p)) {
      for (const k of ks) {
        if (!kids.length) break;
        const cs = own(k); if (cs.length < 2) continue;
        const kid = kids.shift();
        const nf = this.grantRealm(f, kid, dead, cs, k, 'reino', emp ? 'rey' : null);
        given.push([kid, nf, k]);
      }
      if (given.length) {
        const parts = ['A la muerte de ', this.rp(dead), ', ', this.rp(heir), emp ? ' hereda el ' : ' hereda la corona de ', emp ? this.rT(emp) : this.rf(f), '; '];
        given.forEach(([kid, nf, k], i) => parts.push(i ? (i === given.length - 1 ? ' y ' : ', ') : '', this.rp(kid), ' recibe ', this.rf(nf)));
        parts.push(emp ? ', como reyes vasallos.' : '.');
        const why = emp ? `En ${f.name} cada reino conservaba su corona y sus leyes: el emperador reinaba sobre reyes, y los reyes eran sus hermanos.` : gavel ? 'Entre los suyos, las tierras del padre se repartían entre todos los hijos.' : `${dead.name} tenía más coronas que hijos dispuestos a esperar: cada uno se llevó un reino.`;
        if (!emp) this.registerSplit(f, dead, given.map(g => g[1]));
        this.log(3, 'dinastia', parts, why);
        f.lastPartition = y;
        return;
      }
    }
    // un solo reino: los hijos menores reciben un ducado como infantazgo, vasallos de su hermano
    const ds = T.filter(t => t.tier === 2 && !t.gone && t.holder === f.id && t !== capD);
    if (ds.length >= 2 && RK[f.gov] >= 3 && r.chance(p * 0.45)) {
      const pick = ds.sort((a, b) => a.de.length - b.de.length);
      for (const d of pick) {
        if (!kids.length || given.length >= 2) break;
        const cs = d.de.map(id => this.cities[id]).filter(c => c.alive && c.faction === f.id && c.id !== f.capital);
        if (cs.length < 2 || cs.length > f.cities.length * 0.35) continue;
        const kid = kids.shift();
        given.push([kid, this.grantRealm(f, kid, dead, cs, d, 'ducado', 'apanage'), d]);
      }
      if (given.length) {
        const parts = [this.rp(heir), ' hereda ', this.rf(f), '; '];
        given.forEach(([kid, nf], i) => parts.push(i ? ' y ' : '', this.rp(kid), ' recibe en infantazgo ', this.rf(nf)));
        parts.push(', como vasall', given.length > 1 ? 'os' : (given[0][0].female ? 'a' : 'o'), ' de la corona.');
        this.log(2, 'dinastia', parts, `La corona no se dividía, pero a los hijos menores de ${dead.name} les correspondía una tierra propia: ducados que gobernarían jurando lealtad a su hermano.`);
      }
    }
  };
  P.registerSplit = function (f, dead, realms) {
    const pid = (this.partitions || (this.partitions = [])).length;
    const pt = { id: pid, y: this.year, name: f.name, base: f.baseName, f0: f.id, house: dead.house, father: dead.id, realms: [f.id, ...realms.map(x => x.id)], cities: [], unified: null, ended: null, wars: 0 };
    this.partitions.push(pt);
    for (const x of pt.realms) { this.factions[x].claim = pid; this.factions[x].lastPartition = this.year; }
  };
  const _succ = P.succession;
  P.succession = function (f, dead) {
    const ok = f.alive && dead && this.titles && !GOV[f.gov].elective, was = f.lastPartition;
    _succ.call(this, f, dead);
    if (!ok || !f.alive || f.lastPartition !== was) return;
    const heir = this.chars[f.ruler];
    if (!heir || heir.id === dead.id || heir.house !== dead.house || GOV[f.gov].elective) return;
    this.titleSplit(f, dead, heir);
  };

  // ═════════ 6. reclamaciones: los títulos dan motivos para la guerra
  P.dejureClaim = function (a, b) {
    if (!this.titles || a.overlord >= 0) return null;
    const T = this.titles;
    let best = null, bn = 0;
    const mine = T.filter(t => !t.gone && (t.tier === 3 || t.tier === 4 || t.tier === 2) && t.holder === a.id);
    if (!mine.length) return null;
    const ks = new Set(); for (const t of mine) { if (t.tier === 3) ks.add(t.id); if (t.tier === 4) for (const k of t.de) ks.add(k); }
    // el heredero de una hegemonía conserva el derecho sobre el imperio que no heredó
    for (const e of T) if (e.tier === 4 && !e.gone && e.claim && e.claim.f === a.id && this.year < e.claim.until && e.holder !== a.id) for (const k of e.de) ks.add(k);
    for (const id of b.cities) {
      const c = this.cities[id], d = this.duchyOfCity(c); if (!d) continue;
      const ok = d.holder === a.id || (d.parent >= 0 && ks.has(d.parent));
      if (!ok) continue;
      const n = d.de.filter(x => this.cities[x].faction === b.id).length;
      if (n > bn) { bn = n; best = d; }
    }
    if (!best) return null;
    const via = best.holder === a.id ? null : T[best.parent];
    const target = this.cities[best.de.find(x => this.cities[x].faction === b.id)];
    const why = via ? `${b.name} retenía ${bn} ${bn > 1 ? 'condados' : 'condado'} del ${this.tname(best)}, que por derecho pertenecía al ${this.tname(via)}. Los juristas de ${a.name} lo llamaban «la tierra irredenta».`
      : `${a.name} era señor del ${this.tname(best)}, pero ${bn > 1 ? bn + ' de sus condados seguían' : 'uno de sus condados seguía'} en manos de ${b.name}.`;
    return { k: 'dejure', w: 4.5 + bn * 0.5, why, target, duchy: best.id, n: bn };
  };
  const _aggr = P.aggression;
  P.aggression = function (a, b, rl) {
    let p = _aggr.call(this, a, b, rl);
    if (p > 0 && this.titles && (this.year + a.id) % 3 === 0 && this.dejureClaim(a, b)) p *= 1.15;
    return p;
  };
  const _decl = P.declareWar;
  P.declareWar = function (a, b, observed) {
    const cl = this.dejureClaim(a, b);
    if (cl && this.rng.chance(0.55)) {
      const d = this.titles[cl.duchy];
      const w = this.startWar([a], [b], 'reclamacion', { target: cl.target, cause: cl, observed, name: 'Guerra por el ' + this.tname(d) });
      if (w && w.type === 'reclamacion') w.goal = d.id;
      return w;
    }
    return _decl.call(this, a, b, observed);
  };
  const _end = P.endWar;
  P.endWar = function (war, outcome) {
    if (war.goal != null && outcome === 'A') {
      const A = this.factions[war.att[0]], D = this.factions[war.def[0]], d = this.titles[war.goal];
      if (A && D && A.alive && d) {
        const cs = d.de.map(id => this.cities[id]).filter(c => c.alive && (c.faction === D.id || this.factions[c.faction].overlord === D.id));
        for (const c of cs) this.transferCity(c, A, false);
        if (cs.length) war.extraRes = `${A.name} se queda con ${cs.length > 1 ? cs.length + ' condados' : 'un condado'} del ${this.tname(d)}.`;
      }
    }
    return _end.call(this, war, outcome);
  };

  // ═════════ 7. súbditos: virreinatos sin metrópoli, protectorados, tributo
  P.subjectStep = function () {
    const r = this.rng, y = this.year, F = this.factions;
    for (const f of F) {
      if (!f.alive) continue;
      const o = f.overlord >= 0 ? F[f.overlord] : null;
      // tributo anual del vasallo
      if (o && o.alive && f.income > 0) { const t = f.income * (f.subj === 'protectorado' ? 0.05 : 0.1); f.gold -= t; o.gold += t; }
      // un virreinato sin corona a la que servir se declara independiente
      if (f.gov === 'virreinato' && (!o || !o.alive)) {
        const ru = this.chars[f.ruler];
        const lost = f.metro != null ? F[f.metro] : null;
        const why = lost && !lost.alive ? `${lost.name}, la metrópoli que nombraba a sus virreyes, había desaparecido en el ${lost.died}. Nadie quedaba al otro lado del mar para mandar.` : `Rota la obediencia a la metrópoli, los criollos de ${f.baseName} no quisieron otro virrey.`;
        f.overlord = -1; f.subj = null;
        if (f.era >= 5 || !ru || ru.house < 0 || r.chance(0.4)) { this.changeGov(f, f.era >= 7 ? 'federacion' : 'republica', 'event', why + ' Se proclamó una república.'); this.electLeader(f); }
        else { f.house = ru.house; const h = this.houses[ru.house]; if (h) h.noble = false; this.changeGov(f, 'reino', 'event', why + ` ${ru.name} se coronó en la vieja sede del virrey.`); }
        continue;
      }
      if (f.gov === 'virreinato' && o) f.metro = o.id;
      if (o && o.alive && (y + f.id) % 10 === 0 && f.subj !== 'protectorado' && f.subj !== 'titere' && f.gov !== 'virreinato') {
        // el infantazgo es cosa de una generación; después es un vasallo más
        if (f.subj === 'apanage' && y - (f.subjY || 0) > 60) f.subj = 'vasallo';
        // la lealtad se enfría cuando las casas se separan, o cuando el vasallo crece demasiado
        const rl = this.getRel(f.id, o.id);
        const sameHouse = f.house >= 0 && f.house === o.house;
        rl.op += sameHouse ? 1 : -4;
        if (f.cities.length > o.cities.length * 0.6) rl.op -= 6;
        rl.op = clamp(rl.op, -60, 60);
        // en la era moderna el vasallaje entre Estados sin rey no tiene sentido: se integra o se emancipa
        if (f.era >= 6 && (GOV[f.gov].elective || GOV[o.gov].elective) && r.chance(0.25)) {
          if (f.culture === o.culture && f.cities.length <= o.cities.length / 3 && rl.op > 0) {
            this.log(2, 'politica', [this.art(f, true), this.rf(f), ' se integra en ', this.rf(o), ': el viejo vasallaje se convierte en una provincia más.']);
            for (const id of f.cities.slice()) this.transferCity(this.cities[id], o, true);
          } else {
            f.overlord = -1; f.subj = null;
            this.log(3, 'politica', [this.art(f, true), this.rf(f), ' se emancipa de ', this.rf(o), ' sin disparar un tiro.'], `El vasallaje era una reliquia feudal: ${f.name} tenía sus propias leyes, su ejército y su parlamento. Ya nadie en ${o.baseName} pensaba en impedirlo.`);
          }
          continue;
        }
      }
      // protectorados: se apagan cuando la potencia se debilita o llega el nacionalismo
      if (f.subj === 'protectorado' && o && (y + f.id) % 5 === 0) {
        const rl = this.getRel(f.id, o.id);
        if (r.chance((f.era >= 7 ? 0.03 : 0.008) + (rl.op < 0 ? 0.02 : 0) + (o.mil < f.mil * 2 ? 0.03 : 0))) {
          f.overlord = -1; f.subj = null;
          this.log(2, 'diplomacia', [this.art(f, true), this.rf(f), ' recupera su plena soberanía: termina el protectorado de ', this.rf(o), '.'], o.mil < f.mil * 2 ? `${o.name} ya no tenía fuerza para imponer su tutela.` : 'Una nueva generación ya no aceptaba que su política exterior se decidiera en una capital extranjera.');
        }
      }
    }
    // nuevos protectorados: una gran potencia pone bajo su tutela a un vecino pequeño
    if (y % 5 === 4 && this.maxEra >= 5) {
      const big = F.filter(f => f.alive && f.overlord < 0 && f.era >= 5 && f.cities.length >= 12).sort((a, b) => b.cities.length - a.cities.length).slice(0, 5);
      for (const A of big) for (const nid of A.neighbors) {
        const b = F[nid];
        if (!b || !b.alive || b.overlord >= 0 || b.cities.length > 3 || b.wars || A.wars || b.gov === 'pirata') continue;
        if (this.factions.some(x => x.alive && x.overlord === b.id)) continue;
        const rl = this.getRel(A.id, b.id);
        if (rl.st === 'guerra' || A.mil < b.mil * 5 || !r.chance(rl.op > 15 ? 0.03 : 0.012)) continue;
        b.overlord = A.id; b.subj = 'protectorado';
        this.log(3, 'diplomacia', [this.art(b, true), this.rf(b), ' queda bajo la protección de ', this.rf(A), ': conserva su gobierno, pero su política exterior se decide en ', this.rc(this.cities[A.capital]), '.'], rl.op > 15 ? `Pequeño y rodeado de enemigos, ${b.baseName} prefirió un protector poderoso a una conquista segura.` : `${A.name} no quiso anexionarse a ${b.name}: le bastaba con controlarlo. Los cañoneros en el puerto hicieron el resto.`);
        break;
      }
    }
  };

  // ═════════ paso anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const y = this.year;
    if (!this.titles) { if (this.maxEra < 1) return; this.titles = []; this.titlesY = y; }
    if (y % 10 === 5) this.duchyStep();
    if (y % 5 === 1) { this.titleHolders(); this.titleCreate(); }
    this.subjectStep();
  };

  // las crónicas de guerra cuentan lo ganado
  const _vs = P.vassalStep;
  P.vassalStep = function (f) {
    const o = this.factions[f.overlord];
    if (f.subj === 'protectorado' && o && o.alive) return; // un protectorado no se integra ni se rebela por la fuerza
    return _vs.call(this, f);
  };
})();
