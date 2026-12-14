// Fase 13 · enclaves y ríos.
// Un enclave sin razón de ser estorba al país que lo rodea, que acaba comprándolo, absorbiéndolo o conquistándolo.
// Se salvan las ciudades santas (como el Vaticano). Los ríos son rutas de comercio hasta que el ferrocarril los supera.
(function () {
  const P = PX.Sim.prototype;
  const W8 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  // ───────── qué ciudades forman enclaves
  P.findEnclaves = function () {
    const s = this, W = s.w.W, H = s.w.H, own = s.cityOf, bio = s.w.biome;
    const root = new Int32Array(s.cities.length).fill(-1);
    for (const c of s.cities) if (c.alive) { const f = s.factions[c.faction]; if (f && f.alive) root[c.id] = s.liegeOf(f).id; }
    // manchas de territorio: casillas contiguas del mismo reino
    const seen = new Int32Array(own.length).fill(-1), patches = [];
    for (let t = 0; t < own.length; t++) {
      if (own[t] < 0 || seen[t] >= 0 || root[own[t]] < 0) continue;
      const R = root[own[t]], q = [t], fr = new Map(), cities = new Set(); let n = 0, open = 0;
      seen[t] = patches.length;
      while (q.length) {
        const u = q.pop(); n++; cities.add(own[u]);
        const x = u % W, y = (u / W) | 0;
        for (const [dx, dy] of W8) {
          const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue;
          const v = yy * W + xx, o = own[v];
          if (o < 0) { if (bio[v] > PX.B.LAKE) open++; continue; }
          const R2 = root[o]; if (R2 < 0) continue;
          if (R2 === R) { if (seen[v] < 0) { seen[v] = patches.length; q.push(v); } }
          else fr.set(R2, (fr.get(R2) || 0) + 1);
        }
      }
      patches.push({ R, n, fr, open, cities: [...cities] });
    }
    const big = new Map(), cnt = new Map();
    for (const p of patches) { big.set(p.R, Math.max(big.get(p.R) || 0, p.n)); cnt.set(p.R, (cnt.get(p.R) || 0) + 1); }
    const out = [];
    for (const p of patches) {
      if (!p.fr.size) continue; // una colonia aislada por el mar o la tierra salvaje no es un enclave
      let Hh = -1, hm = 0, tot = 0; for (const [k, v] of p.fr) { tot += v; if (v > hm) { hm = v; Hh = k; } }
      if (hm / tot < 0.6 || hm < p.open * 0.5) continue; // casi todo su borde es con un solo vecino
      const Hf = s.factions[Hh], Rf = s.factions[p.R];
      if (!Hf || !Hf.alive || !Rf || !Rf.alive) continue;
      const whole = cnt.get(p.R) === 1;
      if (!whole && p.n >= big.get(p.R)) continue; // es el corazón del reino
      if (whole && (Rf.cities.length > 2 || Hf.cities.length < Rf.cities.length * 4)) continue;
      out.push({ R: p.R, H: Hh, cities: p.cities.map(id => s.cities[id]).filter(c => c.alive), whole });
    }
    return out.filter(e => e.cities.length);
  };

  // ───────── qué hace el país que lo rodea
  P.enclaveStep = function () {
    const r = this.rng, y = this.year;
    let acted = 0;
    for (const E of this.findEnclaves()) {
      if (acted >= 3) break;
      const Rf = this.factions[E.R], Hf = this.factions[E.H];
      const key = Math.min(E.R, E.H) + ':' + Math.max(E.R, E.H);
      const M = this.enclaveMemo || (this.enclaveMemo = {});
      if (M[key] && y - M[key] < 40) continue;
      const main = E.cities.slice().sort((a, b) => b.pop - a.pop)[0];
      // la ciudad santa se respeta: es la razón de ser del enclave
      const holy = E.cities.find(c => this.religions.some(rl => rl.alive && rl.holy === c.id && (rl.cities >= 4 || rl.id === Rf.religion)));
      if (holy) {
        if (!Rf.holyEnclave) { Rf.holyEnclave = y; const rl = this.religions.find(q => q.alive && q.holy === holy.id); this.log(2, 'religion', [this.rc(holy), ', rodeada por ', this.art(Hf), this.rf(Hf), ', sigue siendo independiente: es la ciudad santa de ', this.relArt(rl), this.rr(rl), ' y nadie se atreve a tocarla.'], 'Los peregrinos de medio mundo la visitan cada año. Conquistarla sería un sacrilegio que ningún rey se puede permitir.'); }
        M[key] = y; continue;
      }
      const rel = this.peekRel(E.R, E.H);
      if (rel && rel.st === 'guerra') continue;
      if (!r.chance(E.whole ? 0.3 : 0.4)) continue;
      M[key] = y; acted++;
      const why = `${main.name} quedó rodeada por ${this.art(Hf)}${Hf.name}: sus aduanas cortaban los caminos y los mercados de las ciudades vecinas, que no podían crecer.`;
      const pop = E.cities.reduce((m, c) => m + c.pop, 0);
      const kin = Rf.culture === Hf.culture || Rf.religion === Hf.religion;
      const imp = E.cities.length >= 2 || main.level >= 3 ? 2 : 1; // la compra de una aldea va a la ficha, no a la crónica
      if (!E.whole) {
        // un pedazo suelto de otro reino: se compra, o se toma
        const price = Math.round(40 + pop / 40 + E.cities.length * 30);
        if (Hf.gold >= price * 1.2 && (!rel || rel.op > -40) && r.chance(0.6)) {
          Hf.gold -= price; Rf.gold += price;
          for (const c of E.cities) this.transferCity(c, Hf, true);
          this.log(imp, 'diplomacia', [this.art(Hf, true), this.rf(Hf), ' compra ', E.cities.length > 1 ? `${E.cities.length} ciudades, entre ellas ` : '', this.rc(main), ', a ', this.art(Rf), this.rf(Rf), ` por ${PX.fmtNum(price)} monedas de oro.`], why + ' Era más barato comprarla que conquistarla.');
        } else if (Hf.mil > Rf.mil * 0.9 && Hf.cities.length >= 3 && r.chance(0.5)) {
          this.startWar([Hf], [Rf], 'conquista', { target: main, cause: { k: 'enclave', why } });
        } else if (r.chance(0.3)) {
          // el dueño, débil y lejos, lo cede
          for (const c of E.cities) this.transferCity(c, Hf, true);
          this.log(imp, 'diplomacia', [this.art(Rf, true), this.rf(Rf), ' cede ', this.rc(main), ' a ', this.art(Hf), this.rf(Hf), ', que la rodeaba por todas partes.'], why + ' Defenderla tan lejos no tenía sentido.');
        }
      } else {
        // un pequeño Estado encerrado: se une, o se le conquista
        if (kin && (!rel || rel.op > -20) && r.chance(0.5)) {
          for (const c of E.cities) this.transferCity(c, Hf, true);
          this.log(2, 'politica', [this.art(Rf, true), this.rf(Rf), ' se une a ', this.art(Hf), this.rf(Hf), ', que la rodeaba por todas partes.'], why + ` Compartían ${Rf.culture === Hf.culture ? 'lengua y costumbres' : 'fe'}; la unión se firmó sin un solo disparo.`);
        } else if (Hf.mil > Rf.mil * 1.3 && r.chance(0.6)) {
          this.startWar([Hf], [Rf], 'conquista', { target: main, cause: { k: 'enclave', why } });
        }
      }
    }
  };

  // ───────── ríos: barcazas entre ciudades del mismo río
  const riverTileOf = (s, c) => {
    const W = s.w.W, H = s.w.H, rv = s.w.river;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const x = c.x + dx, y = c.y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue; const t = y * W + x; if (rv[t] >= 0) return t; }
    return -1;
  };
  const down = (s, t, max) => { const out = [t]; let j = t; for (let k = 0; k < max; k++) { const n = s.w.river[j]; if (n < 0 || out.indexOf(n) >= 0) break; out.push(n); j = n; if (s.w.biome[n] <= PX.B.LAKE) break; } return out; };
  const mkTrack = (W, tiles) => {
    const xs = tiles.map(t => t % W), ys = tiles.map(t => (t / W) | 0), cum = [0];
    for (let i = 1; i < xs.length; i++) cum.push(cum[i - 1] + Math.hypot(xs[i] - xs[i - 1], ys[i] - ys[i - 1]));
    return { xs, ys, cum, len: cum[cum.length - 1] || 0.001 };
  };
  P.riverRoutes = function () {
    const s = this, W = s.w.W;
    const have = new Set(s.routes.map(rt => rt.key));
    const cs = s.cities.filter(c => c.alive && c.level >= 1 && s.factions[c.faction].era >= 1);
    const info = new Map();
    for (const c of cs) { const t = riverTileOf(s, c); if (t >= 0) { const d = down(s, t, 90); info.set(c.id, { t, d, pos: new Map(d.map((q, i) => [q, i])) }); } }
    const links = new Map(), added = [];
    const ids = [...info.keys()].sort((a, b) => s.cities[b].pop - s.cities[a].pop);
    for (const ia of ids) {
      if ((links.get(ia) || 0) >= 2) continue;
      const A = info.get(ia), ca = s.cities[ia];
      let best = null;
      for (const ib of ids) {
        if (ib === ia || (links.get(ib) || 0) >= 2) continue;
        const cb = s.cities[ib]; if (Math.abs(cb.x - ca.x) + Math.abs(cb.y - ca.y) > 60) continue;
        const Bi = info.get(ib);
        // se encuentran donde el camino río abajo de uno toca el del otro
        let meet = -1, ia2 = 0, ib2 = 0;
        for (let k = 0; k < Bi.d.length; k++) { const p = A.pos.get(Bi.d[k]); if (p != null) { meet = Bi.d[k]; ia2 = p; ib2 = k; break; } }
        if (meet < 0) continue;
        const L = ia2 + ib2; if (L < 3 || L > 55) continue;
        const key = ia < ib ? ia * 100000 + ib : ib * 100000 + ia;
        if (have.has(key)) continue;
        const fa = s.factions[ca.faction], fb = s.factions[cb.faction];
        if (fa.id !== fb.id) { const rl = s.peekRel(fa.id, fb.id); if (rl && rl.st === 'guerra') continue; }
        if (!best || L < best.L) best = { ib, L, key, tiles: A.d.slice(0, ia2 + 1).concat(Bi.d.slice(0, ib2).reverse()) };
      }
      if (!best) continue;
      const cb = s.cities[best.ib], fa = s.factions[ca.faction], fb = s.factions[cb.faction];
      const era = Math.max(fa.era, fb.era);
      // el río manda hasta que llegan el ferrocarril y la carretera
      const mul = era <= 4 ? 1.5 : era <= 6 ? 1.1 : era === 7 ? 0.6 : 0.35;
      let v = (1 + Math.sqrt(Math.min(ca.pop, cb.pop)) / 25) * mul;
      if (fa.id === fb.id) v *= 0.7;
      if (v < 0.6) continue;
      const a = ca.id < cb.id ? ca : cb, b = ca.id < cb.id ? cb : ca;
      const tr = mkTrack(W, a === ca ? best.tiles : best.tiles.slice().reverse());
      const rt = { key: best.key, a: a.id, b: b.id, sea: false, river: true, track: tr, v, since: this.year, rev: false };
      s.routes.push(rt); have.add(best.key); added.push([rt, ca, cb]);
      links.set(ia, (links.get(ia) || 0) + 1); links.set(best.ib, (links.get(best.ib) || 0) + 1);
    }
    for (const c of s.cities) c.routes = 0;
    for (const rt of s.routes) { if (s.cities[rt.a]) s.cities[rt.a].routes++; if (s.cities[rt.b]) s.cities[rt.b].routes++; }
    // la primera vez que dos pueblos comercian por un río, se cuenta
    const RL = this.riverLogged || (this.riverLogged = {});
    for (const [rt, ca, cb] of added) {
      if (RL[rt.key]) continue; RL[rt.key] = this.year;
      if (ca.faction === cb.faction && this.rng.chance(0.85)) continue;
      const g = this.geo && this.geo.filter(q => q.k === 'rio' && q.name).sort((p, q) => Math.hypot(p.x - ca.x, p.y - ca.y) - Math.hypot(q.x - ca.x, q.y - ca.y))[0];
      const rname = g && Math.hypot(g.x - ca.x, g.y - ca.y) < 25 ? g.name : 'el río';
      this.log(1, 'diplomacia', ['Las barcazas de ', this.rc(ca), ' bajan por ', rname, ' hasta ', this.rc(cb), ': el río es el camino más barato para el grano, la madera y la piedra.']);
    }
  };

  const _tg = P.tradeGen;
  P.tradeGen = function* () { yield* _tg.call(this); this.riverRoutes(); };
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    if (this.year % 10 === 7 && this.year > 200) this.enclaveStep();
  };
})();
