// Historia del mundo: registro de potencias a lo largo del tiempo y «edades del mundo» con nombre.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype;
  const ROMAN = ['', ' II', ' III', ' IV', ' V', ' VI', ' VII', ' VIII', ' IX', ' X'];

  // cada 10 años: ciudades y población de cada Estado
  const _sagaStep = P.sagaStep;
  P.sagaStep = function () {
    _sagaStep.call(this);
    if (this.year % 10 === 0) this.recordPowers();
    if (this.year % 25 === 0 || this.year === 1) this.recordMap();
  };

  // cada 25 años: fronteras comprimidas (Estado de cada casilla, por tramos)
  P.recordMap = function () {
    if (!this.mapHist) this.mapHist = [];
    const own = this.cityOf, N = own.length, out = [];
    let prev = -2, run = 0;
    for (let t = 0; t < N; t++) {
      const o = own[t], v = o < 0 ? -1 : this.cities[o].faction;
      if (v === prev) run++; else { if (run) out.push(prev, run); prev = v; run = 1; }
    }
    out.push(prev, run);
    const names = {};
    for (let i = 0; i < out.length; i += 2) if (out[i] >= 0 && !names[out[i]]) names[out[i]] = this.factions[out[i]].name;
    const map = { y: this.year, rle: Int32Array.from(out), names };
    if (this.renaissanceII) {
      map.urban = this.cities.filter(c => c.alive).map(c => ({ id: c.id, faction: c.faction, level: c.level,
        era: this.factions[c.faction].era, capital: this.factions[c.faction].capital === c.id, culture: c.culture,
        religion: c.religion, language: PX.tongueName?.(this.cultures[c.culture]) ?? null }));
      map.institutions = (this.institutions?.rows || []).filter(r => r.status === 'active').map(r => [r.id, r.seat, r.type]);
      map.works = (this.greatWorks?.rows || []).filter(p => p.status !== 'destroyed').map(p => [p.id, p.city, p.status]);
    }
    this.mapHist.push(map);
  };
  P.mapAt = function (y) {
    const H = this.mapHist; if (!H || !H.length) return null;
    let best = H[0]; for (const m of H) if (m.y <= y) best = m; else break;
    if (best._keys) return best;
    const keys = new Int32Array(this.cityOf.length);
    let t = 0; const r = best.rle;
    for (let i = 0; i < r.length; i += 2) { keys.fill(r[i], t, t + r[i + 1]); t += r[i + 1]; }
    Object.defineProperty(best, '_keys', { value: keys, configurable: true });
    // sólo guardamos descomprimidos los dos últimos mapas consultados
    this._mapCache = (this._mapCache || []).filter(m => m !== best).concat([best]);
    while (this._mapCache.length > 2) { const old = this._mapCache.shift(); delete old._keys; delete old._urban; }
    return best;
  };
  P.recordPowers = function () {
    if (!this.powerHist) this.powerHist = [];
    const d = [];
    let tot = 0;
    for (const f of this.factions) if (f.alive && f.cities.length) { d.push([f.id, f.cities.length, Math.round(f.pop)]); tot += f.cities.length; }
    let wars = 0; for (const w of this.wars) if (w.active) wars++;
    this.powerHist.push({ y: this.year, d, tot, wars });
    this._ages = null;
  };

  // edades del mundo: hegemonías y épocas de muchos reinos
  P.worldAges = function () {
    const H = this.powerHist || [];
    if (this._ages && this._agesN === H.length) return this._ages;
    // estado dominante de cada siglo
    const cent = [];
    for (const h of H) {
      let top = null, sec = null;
      for (const e of h.d) { if (!top || e[1] > top[1]) { sec = top; top = e; } else if (!sec || e[1] > sec[1]) sec = e; }
      const share = top && h.tot ? top[1] / h.tot : 0;
      const s2 = sec && h.tot ? sec[1] / h.tot : 0;
      const key = share >= 0.3 && h.tot >= 6 ? 'h' + top[0] : share >= 0.14 && s2 >= 0.1 && h.tot >= 8 ? 'r' + Math.min(top[0], sec[0]) + '-' + Math.max(top[0], sec[0]) : 'm';
      const ci = Math.floor((h.y - 1) / 100);
      let c = cent[cent.length - 1];
      if (!c || c.ci !== ci) { c = { ci, votes: {}, peak: {}, wars: 0, n: 0 }; cent.push(c); }
      c.votes[key] = (c.votes[key] || 0) + 1; c.peak[key] = Math.max(c.peak[key] || 0, share); c.wars += h.wars; c.n++;
    }
    const runs = [];
    for (const c of cent) {
      let key = 'm', bv = -1; for (const k in c.votes) if (c.votes[k] > bv) { bv = c.votes[k]; key = k; }
      const y0 = c.ci * 100 + 1, y1 = c.ci * 100 + 100;
      const last = runs[runs.length - 1];
      if (last && last.key === key) { last.y1 = y1; last.peak = Math.max(last.peak, c.peak[key]); last.wars += c.wars; last.n += c.n; }
      else runs.push({ key, y0, y1, peak: c.peak[key], wars: c.wars, n: c.n, fid: key[0] === 'h' ? +key.slice(1) : -1, pair: key[0] === 'r' ? key.slice(1).split('-').map(Number) : null });
    }
    // un siglo aislado entre dos tramos iguales no rompe la edad
    const merged = [];
    for (let i = 0; i < runs.length; i++) {
      const r = runs[i], last = merged[merged.length - 1], next = runs[i + 1];
      if (last && r.y1 - r.y0 < 100 && next && next.key === last.key) { last.y1 = next.y1; last.wars += r.wars + next.wars; last.n += r.n + next.n; last.peak = Math.max(last.peak, next.peak); i++; continue; }
      if (last && last.key === r.key) { last.y1 = r.y1; continue; }
      merged.push(Object.assign({}, r));
    }
    // las edades muy largas se dividen al cambiar de era
    const EY = (this.eraFirstY || []).map((y, i) => [y, i]).filter(([y]) => y != null);
    const parts = [];
    for (const r of merged) {
      const cuts = EY.filter(([y]) => y - r.y0 >= 250 && r.y1 - y >= 250 && r.y1 - r.y0 > 700);
      let cur = Object.assign({}, r, { era: null });
      if (cuts.length) cur.era = (EY.filter(([y]) => y <= r.y0).pop() || [0, 0])[1];
      for (const [y, ei] of cuts) {
        cur.y1 = y - 1; parts.push(cur);
        cur = Object.assign({}, r, { y0: y, era: ei });
      }
      parts.push(cur);
    }
    merged.length = 0; merged.push(...parts);
    const used = {}, pairName = {}, pairN = [0, 0];
    const PAIR = [['La Rivalidad de', 'El Equilibrio de', 'El Tiempo de', 'La Paz Armada de', 'El Pulso entre'], ['Las Guerras entre', 'La Pugna de', 'El Duelo de', 'La Larga Guerra de']];
    const ages = merged.map((r, i) => {
      const y1 = i < merged.length - 1 ? merged[i + 1].y0 : this.year;
      let n;
      if (r.pair) {
        const [a, b] = r.pair.map(id => this.factions[id].baseName);
        const pk = r.pair.slice().sort((x, y) => x - y).join('-');
        if (!pairName[pk]) { const w = r.wars / Math.max(1, r.n) >= 2.5 ? 1 : 0; pairName[pk] = PAIR[w][pairN[w]++ % PAIR[w].length]; }
        n = `${pairName[pk]} ${a} y ${b}`;
      } else if (r.key === 'm') {
        const warry = r.wars / Math.max(1, r.n) >= 2.5;
        n = i === 0 && r.y0 <= 10 ? 'La Edad de los Primeros Pueblos' : warry ? 'La Época de los Reinos Combatientes' : 'La Época de los Muchos Reinos';
      } else {
        const f = this.factions[r.fid];
        n = r.peak >= 0.6 ? `La Paz de ${f.baseName}` : `La Hegemonía de ${f.baseName}`;
      }
      if (r.era != null) n += ': ' + PX.ERAS[r.era].n;
      used[n] = (used[n] || 0) + 1;
      if (used[n] > 1) n += ROMAN[Math.min(9, used[n] - 1)];
      return { n, y0: r.y0 <= 10 ? 1 : r.y0, y1, fid: r.fid, pair: r.pair, peak: r.peak, wars: r.wars / Math.max(1, r.n) };
    });
    for (const a of ages) a.desc = this.ageSummary(a);
    this._ages = ages; this._agesN = H.length;
    return ages;
  };

  P.ageSummary = function (a) {
    const inR = y => y >= a.y0 && y < a.y1;
    const out = [];
    if (a.fid >= 0) {
      const f = this.factions[a.fid];
      out.push(`${f.baseName} llegó a dominar el ${Math.round(a.peak * 100)}% de las ciudades del mundo.`);
    } else if (a.pair) {
      const [x, y] = a.pair.map(id => this.factions[id].baseName);
      out.push(`${x} y ${y} se disputaron la primacía sin que ninguno lograra imponerse.`);
    } else if (a.n !== 'La Edad de los Primeros Pueblos') out.push('Ningún Estado logró imponerse a los demás.');
    const wars = this.wars.filter(w => inR(w.start)).length;
    const rels = this.religions.filter(r => !r.folk && inR(r.founded)).length;
    const invs = Object.entries(this.firstInv || {}).filter(([, v]) => inR(v.y)).map(([k]) => PX.INV_BY[k].n.toLowerCase());
    const falls = this.factions.filter(f => !f.alive && inR(f.died) && f.peakCities >= 8);
    const bits = [];
    if (wars) bits.push(`${wars} guerra${wars > 1 ? 's' : ''}`);
    if (rels) bits.push(`${rels} religi${rels > 1 ? 'ones nuevas' : 'ón nueva'}`);
    if (bits.length) out.push('Vio ' + bits.join(' y ') + '.');
    if (invs.length) out.push('Nuevos inventos: ' + (invs.length > 4 ? invs.slice(0, 4).join(', ') + ' y otros ' + (invs.length - 4) + ' inventos' : invs.length > 1 ? invs.slice(0, -1).join(', ') + ' y ' + invs[invs.length - 1] : invs[0]) + '.');
    if (falls.length) out.push('Cayeron grandes Estados: ' + falls.slice(0, 3).map(f => f.name).join(', ') + (falls.length > 3 ? ` y ${falls.length - 3} más` : '') + '.');
    return out.join(' ');
  };

  // hechos clave de una edad
  P.ageEvents = function (a, max) {
    const out = [];
    const pri = { politica: 3, tecnologia: 3, religion: 2, guerra: 2, cultura: 2, desastre: 2 };
    for (const e of this.chron) {
      if (e.y < a.y0) continue;
      if (e.y >= a.y1) break;
      if (e.imp < 3 || !pri[e.type]) continue;
      const tx = e.parts.map(p => typeof p === 'string' ? p : '').join('');
      const m = /tras (\d+) años/.exec(tx);
      if (m && /desaparece/.test(tx) && +m[1] < 60) continue;
      out.push(e);
    }
    if (out.length <= max) return out;
    // reparte los hechos a lo largo de la edad
    const step = out.length / max, sel = [];
    for (let i = 0; i < max; i++) sel.push(out[Math.floor(i * step)]);
    return sel;
  };

  // personajes notables vivos
  P.notables = function (n) {
    const list = [];
    for (const id of this.living) {
      const c = this.chars[id];
      if (!c || c.died != null) continue;
      let v = 0;
      if (c.rulerOf >= 0) { const f = this.factions[c.rulerOf]; if (f && f.alive) v += 10 + f.cities.length * 0.8; }
      if (c.legend) v += 25;
      if (c.role) v += 8;
      if (c.conq) v += c.conq * 3;
      if (c.prophecy) v += 3;
      v += (c.lea + c.mar + c.dip + c.ste) * 0.1;
      if (v > 5) list.push([v, c]);
    }
    return list.sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
  };
})();
