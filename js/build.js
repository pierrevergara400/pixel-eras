// Mundo construido: uso del suelo (campos, barrios, minas, puertos, ruinas), caminos que nacen
// del tráfico, campos de batalla. La simulación marca las casillas cambiadas; el render las redibuja.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const B = PX.B, BI = PX.BIOMES;
  const P = PX.Sim.prototype;
  // usos del suelo
  const U = PX.USE = { WILD: 0, FIELD: 1, CLEARED: 2, MINE: 3, URBAN: 4, RUIN: 5, FALLOW: 6, PORT: 8 };
  // nombres de los caminos
  PX.ROAD_NAME = ['', 'Sendero', 'Camino', 'Calzada empedrada', 'Ferrocarril', 'Carretera'];
  const MINERAL = new Set(['cobre', 'hierro', 'oro', 'plata', 'gemas', 'marmol', 'carbon', 'sal', 'petroleo']);
  const URBAN_N = [1, 1, 2, 4, 8, 13];
  const hash = (a, b) => PX.hash2(a, b, 777);

  P.initLand = function () {
    const N = this.w.W * this.w.H;
    this.land = {
      use: new Uint8Array(N), owner: new Int32Array(N).fill(-1), road: new Uint8Array(N),
      traffic: new Float32Array(N), roadEra: new Uint8Array(N), dirty: new Set(), all: true,
    };
    this.battlefields = [];
    this.firstRoad = {};
  };

  P.setUse = function (t, u, city) {
    const L = this.land;
    if (L.use[t] === u && L.owner[t] === city) return;
    if (L.use[t] !== u && this.environment) this.environmentLandUse(t, L.use[t], u);
    L.use[t] = u; L.owner[t] = city; L.dirty.add(t);
    const W = this.w.W;
    if (t % W) L.dirty.add(t - 1); if ((t + 1) % W) L.dirty.add(t + 1);
    if (t >= W) L.dirty.add(t - W); if (t + W < L.use.length) L.dirty.add(t + W);
  };

  // estilo visual de una ciudad: si cambia, se redibujan sus casillas
  P.cityLook = function (c) {
    const f = this.factions[c.faction];
    const style = PX.ERAS[f.era].style;
    const walls = c.level >= 3 && f.era >= 2 && f.era <= 6 ? 1 : 0;
    const key = style * 10 + walls + c.level * 100 + (this.cultures[c.culture].style || '').length * 1000;
    if (c.look !== key) {
      c.look = key; c.walls = walls; c.style = style;
      for (const t of c.urban || []) this.land.dirty.add(t);
      for (const t of c.fields || []) this.land.dirty.add(t);
      if (c.port >= 0) this.land.dirty.add(c.port);
    }
  };

  P.fieldOK = function (t, era) {
    const w = this.w, b = w.biome[t];
    const riv = w.river[t] >= 0;
    switch (b) {
      case B.GRASS: case B.PLAINS: case B.SAVANNA: return era >= 1;
      case B.FOREST: return era >= 1;
      case B.HILLS: return era >= 2;
      case B.JUNGLE: return era >= 3;
      case B.TAIGA: return era >= 4;
      case B.SWAMP: return era >= 5;
      case B.DESERT: return riv && era >= 1;
      case B.TUNDRA: return riv && era >= 6;
      default: return false;
    }
  };

  // ───────────────────────── uso del suelo (cada 5 años)
  // como generador: cede el turno cada 60 ciudades para repartir el cálculo entre cuadros (mismo orden y resultado)
  P.updateLand = function () { const it = this.landGen(); while (!it.next().done); };
  P.landGen = function* () {
    const w = this.w, W = w.W, H = w.H, L = this.land;
    let nC = 0;
    for (const c of this.cities) {
      if (++nC % 60 === 0) yield;
      if (!c.urban) { c.urban = []; c.fields = []; c.mines = []; }
      if (!c.alive) {
        if (c.urban.length || c.fields.length || c.mines.length) {
          for (const t of c.urban) if (L.owner[t] === c.id) this.setUse(t, U.RUIN, c.id);
          for (const t of c.fields) if (L.owner[t] === c.id) this.setUse(t, U.FALLOW, c.id);
          for (const t of c.mines) if (L.owner[t] === c.id) this.setUse(t, U.WILD, -1);
          if (c.port >= 0 && L.owner[c.port] === c.id) this.setUse(c.port, U.WILD, -1);
          c.ruinTiles = c.urban; c.fallow = c.fields;
          c.urban = []; c.fields = []; c.mines = [];
        }
        // los barbechos vuelven a ser naturaleza
        if (c.fallow && c.fallow.length && this.rng.chance(0.15)) {
          const t = c.fallow.pop(); if (L.use[t] === U.FALLOW && L.owner[t] === c.id) this.setUse(t, U.WILD, -1);
        }
        continue;
      }
      const f = this.factions[c.faction];
      const era = f.era;
      this.cityLook(c);
      // casillas del territorio de la ciudad, de cerca a lejos
      const R = c.radius + 2;
      const cand = [];
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const x = c.x + dx, y = c.y + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const t = y * W + x;
        if (this.cityOf[t] !== c.id || (w.biome[t] <= B.LAKE)) continue;
        cand.push({ t, d: Math.hypot(dx, dy) + hash(x, y) * 1.2 - (w.river[t] >= 0 ? 0.8 : 0) });
      }
      cand.sort((a, b) => a.d - b.d);
      // barrios urbanos
      let nU = URBAN_N[c.level] + (era >= 7 && c.level >= 3 ? Math.round(URBAN_N[c.level] * 0.4) : 0);
      const urban = [];
      for (const cd of cand) {
        if (urban.length >= nU) break;
        const b = w.biome[cd.t];
        if (b === B.MOUNTAIN || b === B.SNOW) continue;
        if (L.owner[cd.t] >= 0 && L.owner[cd.t] !== c.id && L.use[cd.t] === U.URBAN) continue;
        urban.push(cd.t);
      }
      if (!urban.length) urban.push(c.i);
      for (const t of c.urban) if (urban.indexOf(t) < 0 && L.owner[t] === c.id) this.setUse(t, U.WILD, -1);
      for (const t of urban) this.setUse(t, U.URBAN, c.id);
      c.urban = urban;
      // minas
      const mines = [];
      for (const cd of cand) {
        const ri = w.res[cd.t]; if (ri < 0) continue;
        const rs = PX.RES[ri];
        if (!MINERAL.has(rs.k) || era < Math.max(1, rs.era || 0)) continue;
        if (L.use[cd.t] === U.URBAN) continue;
        mines.push(cd.t); this.setUse(cd.t, U.MINE, c.id);
      }
      for (const t of c.mines) if (mines.indexOf(t) < 0 && L.owner[t] === c.id && L.use[t] === U.MINE) this.setUse(t, U.WILD, -1);
      c.mines = mines;
      // campos de cultivo
      const want = era < 1 ? 0 : Math.min(30, Math.round(Math.sqrt(c.pop) * (era >= 7 ? 0.11 : 0.15)));
      const fields = [];
      for (const cd of cand) {
        if (fields.length >= want) break;
        const t = cd.t, u = L.use[t];
        if (u === U.URBAN || u === U.MINE) continue;
        if (L.owner[t] >= 0 && L.owner[t] !== c.id && (u === U.FIELD || u === U.URBAN)) continue;
        if (!this.fieldOK(t, era)) continue;
        if (w.res[t] >= 0 && PX.RES[w.res[t]].lux && !PX.RES[w.res[t]].food) continue; // deja visibles los lujos
        fields.push(t);
      }
      if (!c.fallow) c.fallow = [];
      for (const t of c.fields) if (fields.indexOf(t) < 0 && L.owner[t] === c.id && L.use[t] === U.FIELD) { this.setUse(t, U.FALLOW, c.id); c.fallow.push(t); }
      if (c.fallow.length && this.rng.chance(0.3)) { const t = c.fallow.shift(); if (L.use[t] === U.FALLOW && L.owner[t] === c.id) this.setUse(t, U.WILD, -1); }
      for (const t of fields) this.setUse(t, U.FIELD, c.id);
      c.fields = fields;
      // tala: los bosques junto a las ciudades grandes se despejan
      if (era >= 3 && c.level >= 3) {
        let cut = Math.round(fields.length * 0.25);
        for (const cd of cand) {
          if (cut <= 0) break;
          const t = cd.t;
          if (L.use[t] !== U.WILD) continue;
          const b = w.biome[t];
          if (b !== B.FOREST && b !== B.JUNGLE && b !== B.TAIGA) continue;
          this.setUse(t, U.CLEARED, c.id); cut--;
        }
      }
      // puerto
      if (c.port >= 0 && c.level >= 1 && era >= 1) this.setUse(c.port, U.PORT, c.id);
    }
  };

  // ───────────────────────── caminos
  // recorre las casillas de una pista (segmentos rectos u octogonales)
  P.walkTrack = function (tr, fn) {
    const W = this.w.W;
    for (let k = 1; k < tr.xs.length; k++) {
      const x0 = tr.xs[k - 1], y0 = tr.ys[k - 1], x1 = tr.xs[k], y1 = tr.ys[k];
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
      for (let s = k === 1 ? 0 : 1; s <= n; s++) {
        const x = Math.round(x0 + (x1 - x0) * s / (n || 1)), y = Math.round(y0 + (y1 - y0) * s / (n || 1));
        fn(y * W + x);
      }
    }
  };

  P.addTraffic = function (tr, amount, era) {
    const L = this.land, bio = this.w.biome;
    this.walkTrack(tr, t => {
      if (bio[t] <= B.LAKE) return;
      L.traffic[t] += amount;
      if (era > L.roadEra[t]) L.roadEra[t] = era;
    });
  };

  P.updateRoads = function () {
    const L = this.land, w = this.w;
    // caminos locales: cada pueblo con la ciudad propia más cercana
    if (this.year % 25 === 4 || !this._linksDone) {
      this._linksDone = true;
      for (const c of this.cities) {
        if (!c.alive || c.level < 2) { c.link = null; continue; }
        let best = null, bd = 16;
        for (const o of this.citiesNear(c, 16)) {
          if (o.faction !== c.faction || o.land !== c.land || o.pop < c.pop * 0.5) continue;
          const d = Math.hypot(o.x - c.x, o.y - c.y);
          if (d < bd) { bd = d; best = o; }
        }
        c.link = best ? this.pathBetween(Math.min(c.i, best.i), Math.max(c.i, best.i), 'land', 4000) : null;
      }
    }
    for (const c of this.cities) if (c.alive && c.link) this.addTraffic(c.link, 1 + c.level * 0.6, this.factions[c.faction].era);
    for (const rt of this.routes) {
      if (rt.blocked || rt.river || this.renaissance && rt.dead) continue; // las barcazas no abren caminos
      const a = this.cities[rt.a], b = this.cities[rt.b];
      const era = Math.max(this.factions[a.faction].era, this.factions[b.faction].era);
      this.addTraffic(rt.track, rt.v * (rt.sea ? 0.6 : 1.2), era);
    }
    // nivel de cada casilla según tráfico y era; degradación lenta sin uso
    const tr = L.traffic, road = L.road, re = L.roadEra;
    // umbrales de tráfico (régimen estable ≈ 12× el tráfico de cada quinquenio)
    const TH = [0, 7, 24, 60, 75, 48];
    const changedCosts = this.renaissance ? [] : null;
    for (let t = 0; t < tr.length; t++) {
      if (tr[t] < 0.05 && !road[t]) continue;
      tr[t] *= 0.92;
      const e = re[t], v = tr[t];
      let lv = 0;
      if (e >= 1 && v >= TH[1]) lv = 1;
      if (e >= 2 && v >= TH[2]) lv = 2;
      if (e >= 4 && v >= TH[3]) lv = 3;
      if (e >= 7 && v >= TH[2] * 1.3) lv = Math.max(lv, 3); // en la era industrial, los caminos se pavimentan
      if (e >= 7 && v >= TH[4]) lv = 4;
      if (e >= 8 && v >= TH[5]) lv = v >= 90 ? 4 : 5; // autopistas solo en los ejes con tráfico; el resto, carreteras
      const cur = road[t];
      if (lv < cur && v > TH[cur] * 0.4 && !(cur === 3 && e >= 8)) lv = cur;
      if (lv !== cur) {
        if (changedCosts && (!cur || !lv || (cur >= 3) !== (lv >= 3))) changedCosts.push(t);
        road[t] = lv;
        L.dirty.add(t);
        const W = w.W, x = t % W, y = (t / W) | 0;
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < W && ny < w.H) L.dirty.add(ny * W + nx); }
        if (lv >= 3 && lv > cur) this.noteRoad(t, lv);
      }
    }
    if (changedCosts?.length) {
      if (this.fullPathInvalidation && this.pathProfile) this.pathProfile.changedRoadTiles += changedCosts.length;
      this.invalidateLandPaths(this.fullPathInvalidation ? undefined : changedCosts);
    }
  };

  P.noteRoad = function (t, lv) {
    const own = this.cityOf[t]; if (own < 0) return;
    const c = this.cities[own], f = this.factions[c.faction];
    const key = f.id + ':' + lv;
    if (this.firstRoad[key]) return;
    this.firstRoad[key] = this.year;
    const what = { 3: 'las primeras calzadas empedradas', 4: 'el primer ferrocarril', 5: 'las primeras carreteras asfaltadas' }[lv];
    const why = { 3: 'El tráfico de mercaderes y ejércitos había convertido los viejos caminos en lodazales; empedrarlos aceleraba el comercio y las marchas.', 4: 'La máquina de vapor permitía mover mercancías y tropas a una velocidad nunca vista.', 5: 'Los vehículos a motor exigían vías rápidas entre las grandes ciudades.' }[lv];
    this.log(lv === 3 ? 1 : 2, 'tecnologia', [this.art(f, true), this.rf(f), ` construye ${what} cerca de `, this.rc(c), '.'], why);
  };

  // ───────────────────────── campos de batalla
  P.addBattlefield = function (a, city, won, losses) {
    let x = city.x, y = city.y;
    if (a.track) { const p = PX.trackPos(a.track, 0.85); x = Math.round(p.x); y = Math.round(p.y); }
    if (this.w.biome[y * this.w.W + x] <= B.LAKE) { x = city.x; y = city.y; }
    this.battlefields.push({ x, y, yr: this.year, big: losses > 3000 ? 1 : 0, f: a.f, war: a.war });
    if (this.battlefields.length > 500) this.battlefields.splice(0, 100);
  };

  // ───────────────────────── paso anual
  P.buildStep = function () { const it = this.buildGen(); while (!it.next().done); };
  P.buildGen = function* () {
    if (!this.land) this.initLand();
    if (this.year % 5 === 4) { yield* this.landGen(); this.updateRoads(); }
    if (this.year % 50 === 0) this.battlefields = this.battlefields.filter(b => this.year - b.yr < 120);
  };
})();
