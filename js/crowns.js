// Fase 14 · bodas reales y uniones de coronas.
// Dos herederos de reinos vecinos se casan; si llegan a reinar a la vez, las coronas se unen (como los Reyes Católicos).
// Un hijo que hereda la corona de su madre y luego la de su padre las une también (como Austria-Hungría o la Unión de Kalmar).
// Una unión de pueblos distintos puede romperse generaciones después.
(function () {
  const P = PX.Sim.prototype, GOV = PX.GOV;
  const has = (a, k) => a.indexOf(k) >= 0;
  const hered = (s, f) => f && f.alive && !s.isElective(f) && f.house >= 0 && f.gov !== 'teocracia' && (GOV[f.gov].rank || 0) >= 2 && f.overlord < 0;
  const free = (s, c) => c && c.died == null && (c.spouse < 0 || !s.chars[c.spouse] || s.chars[c.spouse].died != null);
  const reigning = (c, f) => c && c.died == null && c.rulerOf === f.id && c.reignEnd == null && f.ruler === c.id;
  const short = n => n.length <= 9 && n.indexOf('-') < 0 && n.indexOf(' ') < 0;

  // ───────── quién puede casarse por el reino: el soberano o su heredero, si están libres
  P.royalCands = function (f) {
    const out = [], y = this.year;
    const ru = this.chars[f.ruler];
    if (free(this, ru) && y - ru.born >= 16 && y - ru.born <= 45) out.push(ru);
    let h = f.heir >= 0 ? this.chars[f.heir] : null;
    if (!h && ru) h = this.findHeir(f, ru);
    if (h && h !== ru && free(this, h) && y - h.born >= 15 && y - h.born <= 40) out.push(h);
    return out;
  };

  P.royalMatchStep = function () {
    const r = this.rng, y = this.year;
    const M = this.crownMatch || (this.crownMatch = []);
    let n = 0;
    for (const f of this.factions) {
      if (n >= 2 || !hered(this, f)) continue;
      const A = this.royalCands(f); if (!A.length) continue;
      for (const gid of f.neighbors) {
        const g = this.factions[gid];
        if (!g || g.id <= f.id || !hered(this, g)) continue;
        const rl = this.peekRel(f.id, g.id);
        if (rl && (rl.st === 'guerra' || rl.op < -10)) continue;
        if (f.religion !== g.religion && r.chance(0.6)) continue;
        const B = this.royalCands(g); if (!B.length) continue;
        let pair = null;
        for (const a of A) for (const b of B) if (a.female !== b.female && Math.abs(a.born - b.born) <= 12 && a.house !== b.house) { pair = [a, b]; break; }
        if (!pair || !r.chance(0.1)) continue;
        const [a, b] = pair;
        this.marry(a, b);
        const rel = this.getRel(f.id, g.id); rel.op = Math.min(100, rel.op + 35); rel.mar = (rel.mar || 0) + 30;
        M.push({ a: a.id, b: b.id, fa: f.id, fb: g.id, y, done: false });
        const role = (c, h) => c.rulerOf === h.id && c.reignEnd == null ? this.titleOf(c) + ' ' : (c.female ? 'la heredera ' : 'el heredero ');
        const e = this.log(3, 'dinastia', ['Boda real: ', role(a, f), this.rp(a), ', de ', this.art(f), this.rf(f), ', se casa con ', role(b, g), this.rp(b), ', de ', this.art(g), this.rf(g), '.'],
          `Si los dos llegan a reinar, las dos coronas se unirán bajo un mismo trono. Toda la nobleza ${this.art(f) === 'el ' ? 'del ' : 'de la '}${f.name} y ${this.art(g) === 'el ' ? 'del ' : 'de la '}${g.name} asistió a la ceremonia; los embajadores de los demás reinos tomaron nota.`);
        this.historySourceRecord?.(e, { rule: 'royalMatchStep', primary: [{ k: 'p', id: a.id }, { k: 'p', id: b.id }] },
          Math.min(a.id, b.id) + '/' + Math.max(a.id, b.id) + '/' + y);
        a.deeds.push(`Se casó con ${b.name}, de ${g.name}, en una boda real (año ${y}).`);
        b.deeds.push(`Se casó con ${a.name}, de ${f.name}, en una boda real (año ${y}).`);
        if (rel.st === 'paz' && r.chance(0.5)) this.makeAlliance(f, g);
        n++;
        break;
      }
    }
  };

  // ───────── la unión
  P.uniteCrowns = function (keep, lose, how, who, why, historyMarriage) {
    if (!keep.alive || !lose.alive || keep === lose || keep.merged != null || lose.merged != null || !lose.cities.length || !keep.cities.length) return false;
    const rl = this.peekRel(keep.id, lose.id); if (rl && rl.st === 'guerra') return false;
    for (const w of this.wars) if (w.active && ((has(w.att, keep.id) && has(w.def, lose.id)) || (has(w.def, keep.id) && has(w.att, lose.id)))) return false;
    const y = this.year;
    const oldLose = lose.name, oldKeep = keep.name;
    const loseBase = lose.baseName, keepBase = keep.baseName;
    const cities = lose.cities.slice();
    const loseCul = lose.culture, loseRel = lose.religion;
    // las guerras de un reino pasan al otro
    for (const w of this.wars) if (w.active) {
      if (has(w.att, lose.id) && !has(w.att, keep.id) && !has(w.def, keep.id)) w.att.push(keep.id);
      if (has(w.def, lose.id) && !has(w.def, keep.id) && !has(w.att, keep.id)) w.def.push(keep.id);
    }
    for (const o of this.factions) if (o.alive && o.overlord === lose.id) o.overlord = keep.id;
    for (const id of lose.nobles || []) if (!has(keep.nobles, id)) keep.nobles.push(id);
    for (const id of this.living) { const c = this.chars[id]; if (c.court === lose.id) c.court = keep.id; }
    lose.merged = keep.id;
    for (const id of cities) { const c = this.cities[id]; if (c.alive) { this.transferCity(c, keep, true); if (c.culture !== keep.culture) c.stability = Math.max(0.3, c.stability - 0.1); } }
    keep.gold += lose.gold || 0; keep.tp = Math.max(keep.tp, lose.tp || 0); keep.era = Math.max(keep.era, lose.era);
    keep.prestige = (keep.prestige || 0) + (lose.prestige || 0) * 0.5;
    const lr = this.chars[lose.ruler];
    if (lr && lr.rulerOf === lose.id && lr.reignEnd == null && lr !== who) {
      lr.reignEnd = y; lr.coRuler = keep.id;
      lr.deeds.push(`Unió su corona a la de ${keep.name} (año ${y}).`);
    }
    if (short(keepBase) && short(loseBase) && keepBase !== loseBase) { keep.baseName = keepBase + '-' + loseBase; this.renameFaction(keep); }
    keep.union = { y, how, base: keepBase, lost: loseBase, name: oldLose, cities, culture: loseCul, religion: loseRel, broken: null };
    (this.unions || (this.unions = [])).push({ y, keep: keep.id, lose: lose.id, how, who: who ? who.id : -1 });
    if (who) who.deeds.push(`Unió las coronas de ${keepBase} y ${loseBase} (año ${y}).`);
    this.territoryDirty = true;
    const parts = ['Unión de las coronas: ', ...(who ? [this.rp(who), ' reúne bajo su cetro '] : ['se unen ']), { k: 'f', id: keep.id, n: oldKeep }, ' y ', { k: 'f', id: lose.id, n: oldLose }];
    if (keep.baseName !== keepBase) parts.push('. Nace ', this.art(keep), this.rf(keep), '.'); else parts.push('.');
    const event = this.log(3, 'dinastia', parts, why);
    this.historyRecord?.(event, { rule: 'uniteCrowns', causes: [historyMarriage],
      primary: [{ k: 'f', id: keep.id }, { k: 'f', id: lose.id }, { k: 'p', id: who?.id }],
      conditions: [{ name: 'vía de unión', value: how }],
      effects: cities.filter(id => this.cities[id].faction === keep.id).map(id => ({ name: 'soberanía', ref: { k: 'c', id }, from: lose.id, to: keep.id })) });
    return true;
  };

  // dos esposos que reinan a la vez
  P.crownUnionStep = function () {
    for (const m of this.crownMatch || []) {
      if (m.done) continue;
      const a = this.chars[m.a], b = this.chars[m.b];
      if (!a || !b || a.died != null && b.died != null) { m.done = true; continue; }
      if (a.rulerOf < 0 || b.rulerOf < 0 || a.rulerOf === b.rulerOf) continue;
      const fa = this.factions[a.rulerOf], fb = this.factions[b.rulerOf];
      if (!reigning(a, fa) || !reigning(b, fb) || !hered(this, fa) || !hered(this, fb)) continue;
      m.done = true;
      const [keep, lose, who] = fa.cities.length >= fb.cities.length ? [fa, fb, a] : [fb, fa, b];
      const sp = who === a ? b : a;
      const marriage = this.historySource?.('royalMatchStep', Math.min(m.a, m.b) + '/' + Math.max(m.a, m.b) + '/' + m.y);
      this.uniteCrowns(keep, lose, 'boda', who, `${a.name} y ${b.name} se habían casado en el ${m.y}. Ahora los dos reinaban: ${sp.name} cedió el gobierno a su cónyuge y los dos reinos pasaron a tener un mismo trono, aunque cada uno conservó sus leyes y sus fueros.`, marriage);
    }
  };

  // ───────── la herencia: el hijo de una boda real hereda la corona del otro progenitor
  const _succ = P.succession;
  P.succession = function (f, dead) {
    if (dead && f.alive && hered(this, f) && this.year > 50) {
      const kids = (dead.children || []).map(id => this.chars[id]).filter(c => c && c.died == null);
      // a) un hijo que ya reina en otro reino hereda también este: unión
      const k1 = kids.find(c => c.rulerOf >= 0 && c.rulerOf !== f.id && reigning(c, this.factions[c.rulerOf]) && hered(this, this.factions[c.rulerOf]));
      if (k1 && this.rng.chance(0.75)) {
        const g = this.factions[k1.rulerOf];
        const [keep, lose] = g.cities.length >= f.cities.length ? [g, f] : [f, g];
        const done = this.uniteCrowns(keep, lose, 'herencia', k1, `${k1.name} ya reinaba en ${g.name}; a la muerte de ${dead.female ? 'su madre' : 'su padre'}, ${dead.name}, heredó también ${f.name}. Por primera vez, los dos reinos obedecían a la misma persona.`);
        if (done) {
          if (keep.ruler !== k1.id) { const prev = this.chars[keep.ruler]; if (prev && prev.died == null && prev.reignEnd == null) prev.reignEnd = this.year; k1.reignEnd = this.year; k1.how = 'herencia'; k1.pred = dead.id; this.setRuler(keep, k1, true); }
          return;
        }
      }
      // b) el cónyuge reina en otro reino: el hijo común hereda esta corona (y heredará la otra)
      const sp = this.chars[dead.spouse];
      if (sp && sp.died == null && sp.rulerOf >= 0 && sp.rulerOf !== f.id && reigning(sp, this.factions[sp.rulerOf])) {
        const common = kids.filter(c => (c.father === sp.id || c.mother === sp.id) && c.rulerOf < 0).sort((p, q) => p.born - q.born)[0];
        if (common) {
          common.how = 'herencia'; common.pred = dead.id; common.house = f.house >= 0 && this.rng.chance(0.3) ? f.house : common.house;
          if (!this.historyDisabled && this.historyContext) {
            const match = (this.crownMatch || []).find(m => (m.a === dead.id && m.b === sp.id) || (m.b === dead.id && m.a === sp.id));
            const marriage = match && this.historySource('royalMatchStep', Math.min(match.a, match.b) + '/' + Math.max(match.a, match.b) + '/' + match.y);
            this.historyContext('coronation', { f: f.id, ch: common.id, spouse: sp.id, marriage }, () => this.setRuler(f, common));
          } else this.setRuler(f, common);
          common.deeds.push(`Heredó ${f.name} de ${dead.female ? 'su madre' : 'su padre'}; por su otro progenitor, era heredero también de ${this.factions[sp.rulerOf].name} (año ${this.year}).`);
          return;
        }
      }
      // c) línea extinguida: un rey extranjero con sangre de la dinastía reclama el trono
      if (!this.findHeir(f, dead)) {
        let best = null;
        for (const g of this.factions) {
          if (g === f || !hered(this, g)) continue;
          const ru = this.chars[g.ruler]; if (!ru || ru.died != null) continue;
          const mo = this.chars[ru.mother], fa = this.chars[ru.father];
          if ((mo && mo.house === f.house) || (fa && fa.house === f.house)) { if (!best || g.cities.length > best[0].cities.length) best = [g, ru]; }
        }
        if (best && this.rng.chance(0.65)) {
          const [g, ru] = best;
          const [keep, lose] = g.cities.length >= f.cities.length ? [g, f] : [f, g];
          const lineal = this.houses[f.house];
          if (this.uniteCrowns(keep, lose, 'sangre', ru, `La ${lineal ? 'Casa ' + lineal.name : 'dinastía'} se extinguió sin herederos en ${this.art(f) === 'el ' ? 'el' : 'la'} ${f.name}. ${ru.name}, ${this.titleOf(ru)} de ${g.name}, llevaba la sangre de esa casa por ${(this.chars[ru.mother] && this.chars[ru.mother].house === f.house) ? 'su madre' : 'su padre'}, y los grandes del reino lo aceptaron antes que arriesgarse a una guerra.`)) {
            if (keep.ruler !== ru.id) { ru.reignEnd = this.year; this.setRuler(keep, ru, true); }
            return;
          }
        }
      }
    }
    return _succ.call(this, f, dead);
  };

  // ───────── las uniones de pueblos distintos se pueden romper
  P.unionBreakStep = function () {
    const r = this.rng, y = this.year;
    for (const f of this.factions) {
      const u = f.union;
      if (!f.alive || !u || u.broken != null || y - u.y < 30) continue;
      const mine = u.cities.map(id => this.cities[id]).filter(c => c.alive && c.faction === f.id);
      if (mine.length < 2) { u.broken = -1; continue; }
      const other = mine.filter(c => c.culture === u.culture).length / mine.length;
      let p = 0.015 + (f.decay || 0) * 0.05 + (u.culture !== f.culture ? 0.02 * other : -0.006) + (u.religion !== f.religion ? 0.01 : 0) + (f.wars ? 0.006 : 0);
      const ru = this.chars[f.ruler]; if (ru && this.age(ru) < 16) p += 0.02;
      if (y - u.y > 300) p *= 0.3; // tras siglos, la unión es ya una sola nación
      if (y - u.y > 300 && u.culture === f.culture) { u.broken = -1; continue; }
      if (!r.chance(p)) continue;
      const seed = mine.slice().sort((a, b) => b.pop - a.pop)[0];
      if (seed.id === f.capital) continue;
      u.broken = y;
      const nf = this.secede(f, seed, mine.filter(c => c.id !== f.capital));
      if (!nf) continue;
      nf.baseName = u.lost; this.renameFaction(nf);
      if (f.baseName === u.base + '-' + u.lost) { f.baseName = u.base; this.renameFaction(f); }
      this.log(3, 'politica', ['Se rompe la unión de las coronas: ', this.art(nf), this.rf(nf), ` vuelve a tener rey propio tras ${y - u.y} años bajo el trono ${this.art(f) === 'el ' ? 'del' : 'de la'} `, this.rf(f), '.'],
        `${u.culture !== f.culture ? 'Nunca dejaron de hablar su propia lengua ni de sentirse un pueblo aparte. ' : ''}La corte estaba lejos, los cargos se repartían entre los del otro reino y los impuestos se gastaban en guerras ajenas.`);
    }
  };

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const y = this.year;
    if (y > 300 && y % 3 === 1) this.royalMatchStep();
    if (y % 2 === 0) this.crownUnionStep();
    if (y % 10 === 3) this.unionBreakStep();
  };
})();
