// PIXEL ERAS · fase 11: la vida en el mapa. Vecinos que van y vienen, campesinos en los campos,
// misioneros, peregrinos, exploradores, y las figuras célebres y los soberanos junto a sus ciudades.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const R = PX.Renderer.prototype, T = 8;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const h01 = (a, b) => { const x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); };
  const FIGC = { sabio: ['#3a5aa8', '#f1e6c0'], artista: ['#b0304a', '#f1c94b'], explorador: ['#3f7a3a', '#c9a46a'], mercader: ['#6a3a8a', '#f1c94b'], santo: ['#e9e2cf', '#ffe680'], reformador: ['#2a2a32', '#e8e8e8'] };
  const SKIN = ['#f3d2b3', '#e8bf98', '#d6a57a', '#b98458', '#93623e'];

  // una persona de 3×6 px de mundo (k = escala): cabeza, cuerpo, piernas que alternan al andar
  // se pinta una vez en un lienzo pequeño (×4) y luego es un solo drawImage: cientos de figuritas
  // con 5-9 rectángulos cada una saturaban el lienzo y daban tirones al acercar la cámara
  const PSP = new Map(), PS = 4, POX = -1.5, POY = -8.5, PW = 5, PH = 9;
  function personShape(p, body, skin, step, extra) {
    p(-1, -6, 3, 6.2, 'rgba(15,10,6,0.55)');        // contorno
    p(-0.5, -5.5, 2, 2, skin);                       // cabeza
    p(-1, -3.5, 3, 2.5, body);                        // cuerpo
    p(step ? -1 : -0.5, -1, 1, 1, '#3a2a1a');          // piernas
    p(step ? 1 : 0.5, -1, 1, 1, '#3a2a1a');
    if (extra) extra(p);
  }
  // xk: nombre del adorno (herramienta, corona…); sin él, el adorno no se puede guardar y se pinta a mano
  function person(ctx, x, y, k, body, skin, step, extra, xk) {
    if (extra && xk == null) {
      personShape((dx, dy, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x + dx * k, y + dy * k, w * k, h * k); }, body, skin, step, extra);
      return;
    }
    const key = body + '|' + skin + '|' + (step ? 1 : 0) + '|' + (xk || '');
    let sp = PSP.get(key);
    if (!sp) {
      if (PSP.size > 3000) PSP.clear();
      sp = document.createElement('canvas'); sp.width = PW * PS; sp.height = PH * PS;
      const g = sp.getContext('2d');
      personShape((dx, dy, w, h, c) => { g.fillStyle = c; g.fillRect((dx - POX) * PS, (dy - POY) * PS, w * PS, h * PS); }, body, skin, step, extra);
      PSP.set(key, sp);
    }
    ctx.drawImage(sp, x + POX * k, y + POY * k, PW * k, PH * k);
  }

  R.lifeCache = function (s) {
    if (this._lifeV === s.version && this._lifeY === s.year) return this._life;
    this._lifeV = s.version; this._lifeY = s.year;
    // peregrinos: de ciudades de la misma fe hacia la ciudad santa o un santuario
    const pil = [];
    const goals = [];
    for (const rel of s.religions) if (rel.alive && !rel.folk && rel.holy >= 0 && s.cities[rel.holy] && s.cities[rel.holy].alive) goals.push({ c: s.cities[rel.holy], rel: rel.id, w: 3 });
    for (const sh of s.shrines || []) { const c = s.cities[sh.city]; if (c && c.alive && c.religion === sh.rel) goals.push({ c, rel: sh.rel, w: 2 }); }
    for (const g of goals) {
      let n = 0;
      for (const o of s.citiesNear(g.c, 18)) {
        if (o.id === g.c.id || o.religion !== g.rel || o.land !== g.c.land || n >= g.w * 2) continue;
        pil.push({ a: o, b: g.c, rel: g.rel }); n++;
      }
    }
    this._life = { pil };
    return this._life;
  };

  // ── edificios notables (9×10 px), en caché por clase, era y color
  const BLD = new Map();
  function bld(kind, era, col) {
    const key = kind + era + col; let cv = BLD.get(key); if (cv) return cv;
    cv = document.createElement('canvas'); cv.width = 11; cv.height = 12;
    const g = cv.getContext('2d');
    const p = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const out = '#1b140f', stone = era >= 7 ? '#b8b4ac' : '#d8cfb8', stoneD = era >= 7 ? '#8a8680' : '#a89c80';
    if (kind === 'templo') {
      if (era >= 5) { // catedral con torres
        p(1, 3, 9, 9, out); p(2, 5, 7, 6, stone); p(2, 4, 2, 1, stoneD); p(7, 4, 2, 1, stoneD); p(2, 1, 2, 4, stone); p(7, 1, 2, 4, stone); p(2, 0, 2, 1, col); p(7, 0, 2, 1, col);
        p(4, 6, 3, 3, col); p(5, 6, 1, 3, '#f1e6c0'); p(4, 9, 3, 2, out);
      } else { // templo de columnas
        p(0, 3, 11, 9, out); p(1, 2, 9, 2, col); p(2, 1, 7, 1, col); p(4, 0, 3, 1, col);
        p(1, 4, 9, 1, stone); for (let x = 1; x < 10; x += 2) p(x, 5, 1, 5, stone); p(1, 10, 9, 1, stoneD);
      }
    } else if (kind === 'palacio') {
      p(0, 3, 11, 9, out); p(1, 5, 9, 6, stone); p(1, 3, 3, 3, stone); p(7, 3, 3, 3, stone); p(4, 4, 3, 2, stone);
      p(1, 2, 1, 1, stone); p(3, 2, 1, 1, stone); p(7, 2, 1, 1, stone); p(9, 2, 1, 1, stone);
      p(5, 0, 1, 4, out); p(6, 0, 3, 2, col); p(4, 8, 3, 3, '#3a2a1a'); p(2, 6, 1, 1, '#f1c94b'); p(8, 6, 1, 1, '#f1c94b');
    } else if (kind === 'escuela') {
      p(0, 4, 11, 8, out); p(1, 5, 9, 6, stone); p(0, 2, 11, 3, '#3a5aa8'); p(2, 1, 7, 1, '#3a5aa8'); p(4, 0, 3, 1, '#3a5aa8');
      for (let x = 2; x < 10; x += 2) p(x, 6, 1, 4, stoneD); p(4, 3, 3, 1, '#f1e6c0');
    } else if (kind === 'mercado') {
      p(0, 3, 11, 9, out); p(1, 3, 9, 2, col); for (let x = 1; x < 10; x += 2) p(x, 3, 1, 2, '#f1e6c0');
      p(1, 5, 1, 6, '#6a4a2a'); p(9, 5, 1, 6, '#6a4a2a'); p(2, 8, 7, 2, '#8a6a3a'); p(3, 7, 1, 1, '#d84a3a'); p(5, 7, 1, 1, '#f1c94b'); p(7, 7, 1, 1, '#8fd08a');
    } else if (kind === 'banca') {
      p(0, 3, 11, 9, out); p(1, 4, 9, 7, stone); p(0, 2, 11, 2, stoneD); p(3, 1, 5, 1, stoneD);
      for (let x = 2; x < 10; x += 2) p(x, 5, 1, 5, '#f1e6c0'); p(4, 0, 3, 1, '#f1c94b');
    } else if (kind === 'santuario') {
      p(2, 5, 7, 7, out); p(3, 6, 5, 5, stone); p(4, 3, 3, 3, stone); p(4, 2, 3, 1, out); p(5, 7, 1, 3, '#3a2a1a');
      p(3, 0, 5, 1, '#ffe680'); p(2, 1, 1, 1, '#ffe680'); p(8, 1, 1, 1, '#ffe680');
    } else if (kind === 'fabrica') {
      p(0, 5, 11, 7, out); p(1, 6, 9, 5, '#8a4a3a'); p(1, 5, 3, 1, '#6a3a2a'); p(4, 5, 3, 1, '#6a3a2a'); p(7, 5, 3, 1, '#6a3a2a');
      p(8, 0, 2, 6, '#5a4a40'); p(2, 8, 1, 1, '#f1c94b'); p(5, 8, 1, 1, '#f1c94b');
    }
    BLD.set(key, cv); return cv;
  }
  PX.buildingSprite = bld;
  // qué edificios tiene una ciudad (los más importantes primero)
  R.cityBuildings = function (s, c, f) {
    const L = [];
    const rel = s.religions[c.religion];
    if (f.capital === c.id && c.level >= 2) L.push('palacio');
    if (rel && !rel.folk && c.level >= 2 && (rel.holy === c.id || c.level >= 3)) L.push('templo');
    if (c.school) L.push('escuela');
    if ((s.shrines || []).some(sh => sh.city === c.id)) L.push('santuario');
    if (c.bank) L.push('banca');
    else if (c.level >= 3 && f.era >= 2) L.push('mercado');
    if (f.era >= 7 && c.level >= 3 && c.cls && c.cls.obreros > 0.15) L.push('fabrica');
    return L;
  };

  R.drawLife = function (ctx, o) {
    const s = this.sim, { zc, vis, tNow, isWater } = o;
    const k = 1;
    this._figHits = [];
    if (zc < 1.0) return;
    const W = s.w.W;
    // ── edificios notables sobre los barrios de la ciudad
    // caché fuera de la partida (no se guarda): edificios una vez por año, barrios ordenados mientras no cambien
    const LC = this._lifeCity || (this._lifeCity = new WeakMap());
    if (zc >= 1.4) for (const c of o.cities) {
      if (!c.alive || !c.urban || !c.urban.length) continue;
      const f = s.factions[c.faction];
      let e = LC.get(c); if (!e) { e = {}; LC.set(c, e); }
      if (e.by !== s.year || e.bf !== c.faction) { e.by = s.year; e.bf = c.faction; e.B = this.cityBuildings(s, c, f); }
      const B = e.B; if (!B.length) continue;
      const rel = s.religions[c.religion];
      const uk = c.urban.length + ':' + c.urban[0] + ':' + c.urban[c.urban.length - 1];
      if (e.uk !== uk) { e.uk = uk; e.tiles = c.urban.slice().sort((a, b) => Math.hypot((a % W) - c.x, ((a / W) | 0) - c.y) - Math.hypot((b % W) - c.x, ((b / W) | 0) - c.y)); }
      const tiles = e.tiles;
      for (let q = 0; q < Math.min(B.length, tiles.length); q++) {
        const t = tiles[q]; const x = (t % W) * T - 1.5, y = ((t / W) | 0) * T - 3;
        if (!vis(x, y, 12)) continue;
        const kd = B[q];
        const col = kd === 'templo' || kd === 'santuario' ? (rel ? rel.css : '#c9a46a') : kd === 'palacio' ? f.css : '#b0304a';
        ctx.drawImage(bld(kd, f.era, col), x, y, 11, 12);
        if (kd === 'fabrica') for (let pq = 0; pq < 3; pq++) { const ph = (tNow * 0.4 + pq / 3 + c.id * 0.1) % 1; ctx.globalAlpha = (1 - ph) * 0.6; ctx.fillStyle = '#9a9a9a'; const sz = 1 + ph * 2; ctx.fillRect(x + 8.5 + ph * 3 - sz / 2, y - ph * 8 - sz / 2, sz, sz); ctx.globalAlpha = 1; }
      }
    }
    // ── vecinos y campesinos
    if (zc >= 1.5) {
      // tope de figuritas por cuadro: de lejos son puntos y cientos de ellas cuestan varios ms;
      // se reparten desde el centro de la pantalla, que es donde mira la cámara
      let budget = zc >= 2.6 ? 900 : zc >= 2 ? 550 : 320;
      const ccx = this.cam.x, ccy = this.cam.y;
      const near = o.cities.length > 12 ? o.cities.slice().sort((a, b) => ((a.x * T - ccx) ** 2 + (a.y * T - ccy) ** 2) - ((b.x * T - ccx) ** 2 + (b.y * T - ccy) ** 2)) : o.cities;
      for (const c of near) {
        if (budget <= 0) break;
        if (!c.alive || c.level < 1) continue;
        const f = s.factions[c.faction];
        const cx = c.x * T + T / 2, cy = c.y * T + T / 2 + 2;
        if (!vis(cx, cy, 60)) continue;
        const cloth = PX.rgbCss(PX.shade(f.color, 0.85));
        const sk = SKIN[c.culture % SKIN.length];
        // campesinos inclinados en los campos (no todos, y no en invierno del año)
        const fields = c.fields || [];
        const season = (tNow / 20 + c.id * 0.13) % 1;
        if (season < 0.75) for (let q = 0; q < fields.length; q += 3) {
          const t = fields[q]; const fx = (t % W) * T + 2 + h01(t, 1) * 4, fy = ((t / W) | 0) * T + 4 + h01(t, 2) * 3;
          if (!vis(fx, fy, 10)) continue;
          const bob = ((tNow * 1.5 + h01(t, 3) * 6) | 0) % 2;
          budget--;
          person(ctx, fx, fy, 0.75, f.era >= 7 ? '#4a5a6a' : '#8a6a3a', sk, bob, p => p(1.5, -3 + bob * 0.5, 1, 2.5, '#5a4a2a'), 'hoz');
        }
        // gente que va y viene entre la ciudad y sus alrededores
        const n = Math.min(6, 1 + c.level);
        const spots = (c.urban && c.urban.length ? c.urban : []).concat(fields);
        for (let q = 0; q < n; q++) {
          const t = spots.length ? spots[(q * 7 + c.id) % spots.length] : -1;
          const tx = t >= 0 ? (t % W) * T + T / 2 : cx + (h01(c.id, q) - 0.5) * 26, ty = t >= 0 ? ((t / W) | 0) * T + T / 2 + 2 : cy + (h01(q, c.id) - 0.5) * 20;
          const per = 7 + h01(c.id + q, 9) * 9;
          let u = ((tNow / per + h01(q, c.id + 3)) % 2);
          const back = u > 1; if (back) u = 2 - u;
          const px = cx + (tx - cx) * u, py = cy + (ty - cy) * u;
          if (isWater(px / T - 0.5, py / T - 0.5)) continue;
          if (!vis(px, py, 6)) continue;
          const step = ((tNow * 4 + q) | 0) % 2;
          const body = q % 4 === 0 ? cloth : ['#8a6a3a', '#6a7a4a', '#7a4a3a', '#5a5a7a'][q % 4];
          budget--;
          person(ctx, px, py, 0.8, body, sk, step, q % 5 === 1 ? p => p(1.5, -4, 1.5, 1.5, '#c9a46a') : null, q % 5 === 1 ? 'cesta' : '');
        }
      }
    }
    // ── misioneros en camino
    if (s.missions) for (const m of s.missions) {
      const age = s.year + (o.simTime % 1) - m.y; if (age < 0 || age > 3) continue;
      const a = s.cities[m.a], b = s.cities[m.b]; if (!a || !b) continue;
      const u = clamp(age / 2.2, 0, 1);
      const x = (a.x + (b.x - a.x) * u) * T + T / 2, y = (a.y + (b.y - a.y) * u) * T + T / 2;
      if (!vis(x, y, 10)) continue;
      const rel = s.religions[m.rel];
      if (isWater(x / T - 0.5, y / T - 0.5)) { const sp = PX.boatSprite && PX.boatSprite('fish', 0, rel.css, b.x < a.x); if (sp) o.drawSp(sp, x, y, 0.7); continue; }
      const step = ((tNow * 4 + m.a) | 0) % 2;
      person(ctx, x, y, 0.8, '#4a3a2a', '#d6a57a', step, p => { p(1.8, -6, 0.5, 6, '#8a6a4a'); p(-1, -7, 3, 0.8, rel.css); }, 'mis' + rel.css);
    }
    // ── peregrinos
    if (zc >= 1.3) {
      const L = this.lifeCache(s);
      for (const pg of L.pil) {
        for (let q = 0; q < 2; q++) {
          const per = 18 + h01(pg.a.id, q) * 10;
          const u = ((tNow / per + q * 0.5 + h01(pg.a.id, pg.b.id)) % 1);
          const x = (pg.a.x + (pg.b.x - pg.a.x) * u) * T + T / 2, y = (pg.a.y + (pg.b.y - pg.a.y) * u) * T + T / 2 + 2;
          if (!vis(x, y, 8) || isWater(x / T - 0.5, y / T - 0.5)) continue;
          const step = ((tNow * 3 + q) | 0) % 2;
          person(ctx, x, y, 0.8, '#d8cfb8', '#c99a6c', step, p => p(1.5, -6, 0.5, 6, '#8a6a4a'), 'pil');
        }
      }
    }
    // ── exploradores
    if (s.expeditions) for (const ex of s.expeditions) {
      if (ex.done) continue;
      const u = clamp((o.simTime - ex.depart) / Math.max(0.5, ex.arrive - ex.depart), 0, 1);
      if (ex.lost && u > 0.7) continue;
      const p = PX.trackPos(ex.track, u);
      const x = p.x * T + T / 2, y = p.y * T + T / 2;
      if (!vis(x, y, 20)) continue;
      const f = s.factions[ex.f];
      if (isWater(p.x, p.y)) {
        const sp = PX.boatSprite ? PX.boatSprite('b', PX.boatTier(f.era), f.css, p.dx < 0) : null;
        if (sp) o.drawSp(sp, x, y + Math.sin(tNow * 2.5 + ex.id) * 0.5, Math.max(1, 1.1 / zc * 1.2));
      } else person(ctx, x, y, 1, '#3f7a3a', '#d6a57a', ((tNow * 4) | 0) % 2, pp => pp(-1, -7, 3, 1, '#c9a46a'), 'exp');
      // estela punteada del viaje
      ctx.fillStyle = 'rgba(255,240,200,0.5)';
      for (let q = 1; q <= 6; q++) { const pq = PX.trackPos(ex.track, Math.max(0, u - q * 0.015)); ctx.fillRect(pq.x * T + T / 2, pq.y * T + T / 2, 0.8, 0.8); }
      this._figHits.push({ wx: x, wy: y - 4, id: ex.ch });
    }
    // ── soberanos y figuras célebres junto a su ciudad
    if (zc >= 1.25) {
      const shown = [];
      for (const f of s.factions) {
        if (!f.alive) continue;
        const ru = s.chars[f.ruler], c = s.cities[f.capital];
        if (!ru || !c || ru.died != null) continue;
        shown.push({ ch: ru, c, ruler: true, f });
      }
      const away = new Set(); for (const e of s.expeditions || []) if (!e.done) away.add(e.ch);
      for (const id of s.figures || []) {
        const ch = s.chars[id]; if (!ch || ch.died != null || !ch.fig) continue;
        if (away.has(id)) continue;
        const c = s.cities[ch.city]; if (!c || !c.alive) continue;
        shown.push({ ch, c, f: s.factions[c.faction] });
      }
      const slot = new Map();
      for (const it of shown) {
        const c = it.c; const n = slot.get(c.id) || 0; slot.set(c.id, n + 1);
        const ang = n * 2.2 + c.id * 0.7 + Math.sin(tNow * 0.15 + it.ch.id) * 0.25;
        const rr = 9 + n * 3;
        const x = c.x * T + T / 2 + Math.cos(ang) * rr, y = c.y * T + T / 2 + 4 + Math.sin(ang) * rr * 0.55;
        if (!vis(x, y, 12) || isWater(x / T - 0.5, y / T - 0.5)) continue;
        const step = ((tNow * 2 + it.ch.id) | 0) % 2;
        const sk = SKIN[it.ch.culture % SKIN.length];
        if (it.ruler) person(ctx, x, y, 1.15, PX.rgbCss(PX.shade(it.f.color, 1.05)), sk, step, p => { p(-1, -7, 3, 1, '#f1c94b'); p(-0.5, -8, 0.6, 1, '#f1c94b'); p(1, -8, 0.6, 1, '#f1c94b'); p(-1, -3.5, 0.6, 3, '#8a1a1a'); }, 'rey');
        else {
          const [col, acc] = FIGC[it.ch.fig.k];
          person(ctx, x, y, 1.05, col, sk, step, p => {
            const kd = it.ch.fig.k;
            if (kd === 'santo') { p(-1, -7.2, 3, 0.6, acc); }
            else if (kd === 'sabio') p(1.6, -3.5, 1.2, 1.6, acc);
            else if (kd === 'artista') p(-1, -6.5, 3, 1, acc);
            else if (kd === 'mercader') p(1.8, -2.5, 1, 1, acc);
            else if (kd === 'reformador') p(1.6, -4, 1.2, 1.8, acc);
            else if (kd === 'explorador') p(-1.2, -6.5, 3.4, 0.8, acc);
          }, 'fig' + it.ch.fig.k + acc);
        }
        this._figHits.push({ wx: x, wy: y - 3, id: it.ch.id, ruler: !!it.ruler, f: it.f });
      }
    }
  };

  // nombres de los personajes (en pantalla), y zona de clic
  R.drawLifeLabels = function (ctx, toS, zc) {
    const s = this.sim;
    if (!this._figHits) return;
    for (const h of this._figHits) { const [sx, sy] = toS(h.wx, h.wy); h.sx = sx; h.sy = sy; }
    if (zc < 1.9) return;
    ctx.font = '13px "VT323", monospace';
    ctx.textAlign = 'center';
    const placed = this._placed ||= [];
    const figures = s.humanAge ? [...this._figHits].sort((a, b) => Number(!!b.ruler) - Number(!!a.ruler)) : this._figHits;
    for (const h of figures) {
      const ch = s.chars[h.id]; if (!ch) continue;
      const txt = h.ruler ? s.charName(ch) : `${ch.name} · ${ch.role}`;
      const y = h.sy - 9 * zc * 0.55 - 6;
      let at = [h.sx, y];
      if (s.humanAge) {
        at = this.placeMapLabel(ctx, txt, h.sx, y, h.sy + 10 * zc, 14);
        if (!at) continue;
      } else {
        const tw = ctx.measureText(txt).width;
        const box = { x0: h.sx - tw / 2, x1: h.sx + tw / 2, y0: y - 7, y1: y + 7 };
        if (placed.some(p => !(box.x1 < p.x0 || box.x0 > p.x1 || box.y1 < p.y0 || box.y0 > p.y1))) continue;
        placed.push(box);
      }
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,6,0.85)'; ctx.strokeText(txt, ...at);
      ctx.fillStyle = h.ruler ? '#ffe9a8' : ch.fig ? FIGC[ch.fig.k][1] === '#e8e8e8' ? '#e8e8e8' : '#cfe6ff' : '#fff';
      if (ch.fig && ch.fig.k === 'santo') ctx.fillStyle = '#fff2b0';
      if (ch.fig && ch.fig.k === 'artista') ctx.fillStyle = '#ffc0cc';
      ctx.fillText(txt, ...at);
    }
  };
  // ¿hay un personaje bajo el ratón? (coordenadas de pantalla)
  R.figAt = function (sx, sy) {
    if (!this._figHits) return null;
    let best = null, bd = Math.max(8, 7 * this.cam.z);
    for (const h of this._figHits) { if (h.sx == null) continue; const d = Math.hypot(h.sx - sx, h.sy - sy); if (d < bd) { bd = d; best = h; } }
    return best;
  };
})();
