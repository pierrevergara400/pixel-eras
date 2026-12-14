// PIXEL ERAS · fase 9 (parte C): lenguas realistas — asimilación, lengua oficial, dialectos que necesitan
// un Estado para ser lenguas, lenguas mezcladas y lenguas que mueren.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, Lang = PX.Lang;
  const has = (a, k) => a.indexOf(k) >= 0;

  // una identidad regional nueva no es una lengua nueva: nace como dialecto de la madre
  const _nc = P.newCulture;
  P.newCulture = function (parent, city) {
    const u = _nc.call(this, parent, city);
    if (this._idSplit && parent) { u.lang = parent.lang; u.dialect = true; u.tongueY = this.year; u.splitWhy = 'identidad'; u.lex = null; }
    return u;
  };

  // un dialecto solo llega a lengua con Estado propio («una lengua es un dialecto con ejército») o un largo aislamiento
  const _prom = P.promoteDialect;
  P.promoteDialect = function (u) {
    const own = this.factions.some(f => f.alive && f.culture === u.id && f.overlord < 0 && f.cities.length >= 2);
    let iso = false;
    if (!own && u.parent >= 0 && this.year - u.founded >= 300) {
      const lands = new Set(); for (const c of this.cities) if (c.alive && c.culture === u.parent) lands.add(c.land);
      iso = !this.cities.some(c => c.alive && c.culture === u.id && lands.has(c.land));
    }
    if (!own && !iso) return;
    return _prom.call(this, u);
  };

  // la lengua del Estado se impone: lenta en la Antigüedad, rápida con escuela e imprenta
  const _uc = P.updateCulture;
  P.updateCulture = function () {
    this._idSplit = true;
    try { _uc.call(this); } finally { this._idSplit = false; }
    const r = this.rng, y = this.year, U = this.cultures;
    for (const c of this.cities) {
      if (!c.alive) continue;
      const f = this.factions[c.faction];
      if (c.culture === f.culture) continue;
      const cu = U[c.culture], fu = U[f.culture];
      let p = f.era >= 7 ? 0.012 : f.era >= 6 ? 0.007 : f.era >= 5 ? 0.002 : 0;
      if (cu.family === fu.family) p *= 2;                 // lenguas hermanas se funden antes
      if (cu.dialect && cu.parent === fu.id) p *= 2.5;    // el dialecto vuelve a la norma
      if (has(cu.traditions, 'tatuajes')) p *= 0.3;
      if (c.level >= 4) p *= 0.7;                          // las grandes ciudades resisten
      if (!p || !r.chance(p)) continue;
      c.culture = f.culture; c.cultureSince = y;
      cu._last = c.id;
    }
    // recuento y lenguas que mueren
    const cnt = new Map(); for (const c of this.cities) if (c.alive) cnt.set(c.culture, (cnt.get(c.culture) || 0) + 1);
    for (const u of U) {
      if (u.alive) { const n = cnt.get(u.id) || 0; if (n > (u.peak || 0)) u.peak = n; continue; }
      if (u.died !== y || u._mourned) continue;
      u._mourned = true;
      if (!u.dialect && (u.peak || 0) >= 3) {
        const lc = this.cities[u._last];
        const by = lc ? U[this.factions[lc.faction].culture] : null;
        this.log(3, 'cultura', ['Muere el último hablante del ', this.rt(u), lc ? [' en ', this.rc(lc)] : '', ': la lengua de los ', this.ru(u), ', que llegó a hablarse en ', String(u.peak), ' ciudades, queda solo en los libros.'].flat(),
          by ? `Generación tras generación, las escuelas, los tribunales y los mercados hablaron ${PX.tongueName ? PX.tongueName(by) : by.name}. Los nietos ya no entendían las canciones de sus abuelos.` : 'Nadie la enseñó a sus hijos.');
      }
    }
    // lenguas mezcladas: dos pueblos que conviven siglos en una ciudad comercial
    if (y % 25 === 7 && y - (this._lastMix || -999) >= 60) {
      const cand = this.cities.filter(c => c.alive && c.level >= 3 && c.culture !== this.factions[c.faction].culture && y - (c.conquered || 0) >= 150 && y - (c.cultureSince || 0) >= 150
        && this.routes && this.routes.filter(rt => rt.a === c.id || rt.b === c.id).length >= 2);
      if (cand.length && r.chance(0.35)) {
        const c = r.pick(cand), f = this.factions[c.faction];
        this.mixTongue(c, U[c.culture], U[f.culture]);
      }
    }
  };
  P.mixTongue = function (c, a, b) {
    const r = this.rng, y = this.year;
    const nu = _nc.call(this, a, c);
    const la = PX.lexOf(this, a), lb = PX.lexOf(this, b);
    nu.lang = Lang.mutate(r.chance(0.5) ? a.lang : b.lang, r);
    nu.name = this.uniqueName(() => Lang.word(nu.lang, r, 1, 2));
    nu.dialect = false; nu.tongueY = y; nu.splitWhy = 'mezcla'; nu.mix = [a.id, b.id];
    nu.lex = {}; for (const k of PX.LEX) nu.lex[k] = r.chance(0.5) ? la[k] : lb[k];
    nu.traditions = [...new Set([...a.traditions.slice(0, 2), ...b.traditions.slice(0, 2)])].slice(0, 3);
    this._lhsl && this._lhsl.delete(nu.id); this._lcol && this._lcol.delete(nu.id);
    const moved = [c]; for (const o of this.citiesNear(c, 6)) if (o.culture === a.id && o.faction === c.faction && moved.length < 4) moved.push(o);
    for (const o of moved) { o.culture = nu.id; o.cultureSince = y; }
    (this.tongues || (this.tongues = [])).push({ id: nu.id, from: a.id, y, why: 'mezcla' });
    this._lastMix = y;
    const ex = ['rey', 'agua', 'mar'].map(k => `«${nu.lex[k]}» (${k}, del ${nu.lex[k] === la[k] ? a.name : b.name})`).join(', ');
    this.log(3, 'cultura', ['En ', this.rc(c), ', el habla de los ', this.ru(a), ' y la de los ', this.ru(b), ' se han mezclado tanto que ha nacido una lengua nueva: el ', this.rt(nu), '.'], `Siglos de mercado, matrimonios y vecindad. La lengua nueva toma palabras de ambas: ${ex}.`);
  };
})();
