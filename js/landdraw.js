// Capa del mundo construido: campos, barrios, murallas, minas, puertos, ruinas, caminos y puentes.
// Se redibuja por casillas a partir de sim.land.dirty.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const T = 8;
  const { hash2, hexRgb, shade, rgbCss } = PX;
  const B = PX.B;
  const css = (hex, f) => rgbCss(shade(hexRgb(hex), f));
  const memo = new Map();
  const tone = (hex, f) => { const k = hex + f; let v = memo.get(k); if (!v) { v = css(hex, f); memo.set(k, v); } return v; };

  // tejados por estilo cultural y estilo de era: [tejado, tejado sombra, muro]
  const ROOF = {
    clasico: [['#c9563a', '#913d2a', '#dcc897'], ['#c9563a', '#913d2a', '#efe9db'], ['#5574ad', '#3c5686', '#bab3a5']],
    oriental: [['#e6d3a3', '#c4b07e', '#efe9db'], ['#efe9db', '#cfc6b0', '#e6d3a3'], ['#6fb0c8', '#3f7f9a', '#efe9db']],
    estepario: [['#e8dcc0', '#b9ab8a', '#e8dcc0'], ['#b5483a', '#7d2f26', '#d8c8a0'], ['#c8a06a', '#9a7448', '#d8c8a0']],
    nordico: [['#6a4a30', '#4a3220', '#8a6a48'], ['#5a7a3a', '#3f5a28', '#7a5a3a'], ['#3a3a44', '#26262e', '#8a8478']],
    solar: [['#c89a5a', '#9a7040', '#d8b078'], ['#d8b078', '#a8804a', '#e8c890'], ['#2e8a6a', '#1f6048', '#d8b078']],
    selvatico: [['#6f8f3a', '#4c6a26', '#c8b080'], ['#d8cdb0', '#a89c80', '#e4dac0'], ['#2e8a6a', '#1f6048', '#c8b080']],
    montanes: [['#5c5f6e', '#3c3e4a', '#b0a898'], ['#7a5a3a', '#5a3e24', '#c8b8a0'], ['#4a5a7a', '#34405a', '#bab2a2']],
    maritimo: [['#f0ece2', '#c8c2b4', '#f4f0e6'], ['#3a6aa8', '#28508a', '#f4f0e6'], ['#c9563a', '#913d2a', '#f0ece2']],
  };
  const GROUND = ['#9c8058', '#a48a60', '#b49a6c', '#b4a27a', '#8f8a80', '#77706a', '#5e5e64'];

  class BuiltLayer {
    constructor(sim) {
      this.sim = sim;
      const w = sim.w;
      this.cv = document.createElement('canvas');
      this.cv.width = w.W * T; this.cv.height = w.H * T;
      this.g = this.cv.getContext('2d');
      this.full = true;
    }
    px(x, y, c) { this.g.fillStyle = c; this.g.fillRect(x, y, 1, 1); }
    rect(x, y, w, h, c) { this.g.fillStyle = c; this.g.fillRect(x, y, w, h); }

    update() {
      const s = this.sim; if (!s.land) return 0;
      const L = s.land;
      if (this.full) {
        this.full = false; L.dirty.clear();
        this.g.clearRect(0, 0, this.cv.width, this.cv.height);
        for (let t = 0; t < L.use.length; t++) if (L.use[t] || L.road[t]) this.tile(t);
        return 1;
      }
      if (!L.dirty.size) return 0;
      // con presupuesto: lo que no da tiempo a dibujar en este cuadro se dibuja en el siguiente
      const t0 = performance.now(), budget = this.budget || 1e9;
      let n = 0;
      for (const t of L.dirty) {
        this.tile(t); L.dirty.delete(t);
        if ((++n & 31) === 0 && performance.now() - t0 > budget) break;
      }
      return 1;
    }

    tile(t) {
      const s = this.sim, w = s.w, W = w.W, L = s.land, U = PX.USE;
      const x = t % W, y = (t / W) | 0, X = x * T, Y = y * T;
      this.g.clearRect(X, Y, T, T);
      const u = L.use[t], own = L.owner[t];
      const c = own >= 0 ? s.cities[own] : null;
      switch (u) {
        case U.FIELD: this.field(t, x, y, X, Y, c, false); break;
        case U.FALLOW: this.field(t, x, y, X, Y, c, true); break;
        case U.CLEARED: this.cleared(x, y, X, Y); break;
        case U.MINE: this.mine(t, x, y, X, Y, c); break;
        case U.URBAN: if (c) this.urban(t, x, y, X, Y, c); break;
        case U.RUIN: this.ruin(x, y, X, Y); break;
        case U.PORT: if (c) this.port(t, x, y, X, Y, c); break;
      }
      if (L.road[t]) this.road(t, x, y, X, Y);
    }

    // ── campos de cultivo
    field(t, x, y, X, Y, c, fallow) {
      const s = this.sim, w = s.w, b = w.biome[t];
      const era = c && c.alive ? s.factions[c.faction].era : 3;
      const h = hash2(x, y, 401), h2 = hash2(x, y, 402);
      const wet = b === B.JUNGLE || b === B.SWAMP;
      const dry = b === B.DESERT;
      const crops = wet ? ['#7fae5a', '#6f9f4a', '#8fbf6a'] : dry ? ['#8fb84a', '#a8c45a', '#7fa840']
        : b === B.TAIGA || b === B.TUNDRA ? ['#a9b060', '#8f9a50', '#7a6a48'] : ['#d8be5c', '#c9a94a', '#9cba4e', '#8a6a40', '#b8c45a', '#d0b050'];
      const vert = h < 0.5;
      const split = era >= 7 ? 8 : 3 + ((h2 * 3) | 0);
      for (let part = 0; part < 2; part++) {
        let col = crops[(hash2(x, y, 410 + part) * crops.length) | 0];
        if (fallow) col = hash2(x, y, 420 + part) < 0.5 ? '#9a9a58' : '#8a9a50';
        const a0 = part ? split : 0, a1 = part ? 8 : split;
        if (a1 <= a0) continue;
        for (let k = a0; k < a1; k++) for (let j = 0; j < 8; j++) {
          // bordes orgánicos: esquinas redondeadas
          const ex = vert ? k : j, ey = vert ? j : k;
          if ((ex === 0 || ex === 7) && (ey === 0 || ey === 7) && hash2(X + ex, Y + ey, 430) < 0.7) continue;
          let cc = col;
          if (wet) cc = (j % 3 === 0) ? '#5f9fa8' : col;            // arrozales inundados
          else if (j % 2 === 0) cc = tone(col, 0.86);                 // surcos
          if (fallow && hash2(X + ex, Y + ey, 431) < 0.25) cc = '#5a8a3a';
          this.px(X + ex, Y + ey, cc);
        }
      }
      // acequias en el desierto, setos en la Edad Media
      if (dry && !fallow) for (let k = 0; k < 8; k++) this.px(vert ? X + 3 : X + k, vert ? Y + k : Y + 3, '#4f8fc8');
      if (!dry && !wet && era >= 4 && era <= 6 && !fallow) {
        for (let k = 0; k < 8; k++) if (hash2(X + k, Y, 440) < 0.8) this.px(X + k, Y + 7, '#4a7a32');
      }
    }

    cleared(x, y, X, Y) {
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const hh = hash2(X + i, Y + j, 450);
        if ((i === 0 || i === 7) && (j === 0 || j === 7)) continue;
        this.px(X + i, Y + j, hh < 0.2 ? '#7f9a42' : hh > 0.9 ? '#a8b85a' : '#93a84c');
      }
      for (let k = 0; k < 3; k++) {
        const sx = X + 1 + ((hash2(x, y, 460 + k) * 6) | 0), sy = Y + 1 + ((hash2(x, y, 470 + k) * 6) | 0);
        this.px(sx, sy, '#6a4a28'); this.px(sx + 1, sy, '#4a3018');
      }
    }

    // ── minas y canteras
    mine(t, x, y, X, Y, c) {
      const s = this.sim, ri = s.w.res[t];
      const k = ri >= 0 ? PX.RES[ri].k : 'hierro';
      const era = c && c.alive ? s.factions[c.faction].era : 3;
      if (k === 'marmol') { // cantera escalonada
        for (let j = 0; j < 4; j++) this.rect(X + 1 + j, Y + 2 + j, 6 - j, 1, j % 2 ? '#c7bfab' : '#efe9db');
        this.rect(X + 1, Y + 6, 6, 1, '#8c867b'); return;
      }
      if (k === 'sal') { // salinas
        for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) this.rect(X + 1 + i * 3, Y + 1 + j * 3, 2, 2, i + j ? '#f4f4f0' : '#cfe4ee');
        return;
      }
      if (k === 'petroleo') { // torre de perforación
        this.rect(X + 3, Y, 1, 7, '#2a2420'); this.px(X + 2, Y + 3, '#2a2420'); this.px(X + 4, Y + 3, '#2a2420');
        this.rect(X + 1, Y + 6, 5, 1, '#2a2420'); this.px(X + 2, Y + 5, '#2a2420'); this.px(X + 4, Y + 5, '#2a2420');
        this.rect(X + 5, Y + 6, 2, 1, '#151010'); return;
      }
      // escombrera + bocamina
      const heap = k === 'carbon' ? '#2e2a28' : k === 'oro' ? '#b8a060' : '#8a8274';
      this.rect(X + 1, Y + 6, 5, 1, heap); this.rect(X + 2, Y + 5, 3, 1, heap); this.px(X + 3, Y + 4, heap);
      this.rect(X + 5, Y + 2, 3, 3, '#6a4a28'); this.rect(X + 6, Y + 3, 1, 2, '#151010');
      if (era >= 7) { // castillete
        this.rect(X + 6, Y, 1, 2, '#3a3a40'); this.px(X + 5, Y, '#3a3a40'); this.px(X + 7, Y, '#3a3a40');
      }
      if (k === 'oro' || k === 'plata' || k === 'gemas') this.px(X + 2, Y + 5, k === 'oro' ? '#f1c94b' : k === 'plata' ? '#e8e8f0' : '#e04a8a');
    }

    // ── barrios
    urban(t, x, y, X, Y, c) {
      const s = this.sim, w = s.w, W = w.W, L = s.land, U = PX.USE;
      const f = s.factions[c.faction], era = f.era, st = PX.ERAS[era].style;
      const cs = s.cultures[c.culture].style || 'clasico';
      const set = ROOF[cs] || ROOF.clasico;
      const same = (dx, dy) => { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= w.H) return false; const n = ny * W + nx; return L.use[n] === U.URBAN && L.owner[n] === c.id; };
      const ground = GROUND[st];
      const nL = same(-1, 0), nR = same(1, 0), nU = same(0, -1), nD = same(0, 1);
      // suelo con bordes redondeados hacia el campo
      for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
        const corner = (i === 0 && j === 0 && !nL && !nU) || (i === 7 && j === 0 && !nR && !nU) || (i === 0 && j === 7 && !nL && !nD) || (i === 7 && j === 7 && !nR && !nD);
        if (corner) continue;
        this.px(X + i, Y + j, hash2(X + i, Y + j, 500) < 0.15 ? tone(ground, 0.9) : ground);
      }
      const center = t === c.i;
      // manzanas: 4 solares de 3x3 separados por calles
      const slots = [[0, 0], [4, 0], [0, 4], [4, 4]];
      for (let q = 0; q < 4; q++) {
        const [sx, sy] = slots[q];
        const hh = hash2(x * 4 + q, y, 510);
        if (center && q === 0) continue; // plaza
        if (hh < (st <= 1 ? 0.35 : 0.12)) { if (st >= 5 && hh < 0.06) this.rect(X + sx, Y + sy, 3, 3, '#5a8a3a'); continue; } // solar vacío / parque
        this.building(X + sx, Y + sy, st, set, hash2(x * 4 + q, y, 520), hash2(x * 4 + q, y, 530), cs);
      }
      if (center) { // plaza mayor
        this.rect(X, Y, 3, 3, st >= 4 ? '#c8c0b0' : tone(ground, 1.12));
        this.px(X + 1, Y + 1, st >= 3 ? '#6fb0c8' : '#d8c08a');
      }
      // murallas
      if (c.walls) {
        const wc = st >= 4 ? '#8c867b' : '#a08860', wd = st >= 4 ? '#65605a' : '#7a6440';
        if (!nU) for (let i = 0; i < 8; i++) this.px(X + i, Y, i % 2 ? wc : wd);
        if (!nD) for (let i = 0; i < 8; i++) this.px(X + i, Y + 7, i % 2 ? wc : wd);
        if (!nL) for (let j = 0; j < 8; j++) this.px(X, Y + j, j % 2 ? wc : wd);
        if (!nR) for (let j = 0; j < 8; j++) this.px(X + 7, Y + j, j % 2 ? wc : wd);
        const tw = (tx, ty) => { this.rect(tx, ty, 2, 2, wd); this.px(tx, ty, wc); };
        if (!nU && !nL) tw(X, Y); if (!nU && !nR) tw(X + 6, Y); if (!nD && !nL) tw(X, Y + 6); if (!nD && !nR) tw(X + 6, Y + 6);
      }
    }

    building(bx, by, st, set, h, h2, cs) {
      if (st === 0) { // tiendas
        this.px(bx + 1, by, '#c8a06a'); this.rect(bx, by + 1, 3, 2, h < 0.5 ? '#c8a06a' : '#9a7448'); this.px(bx + 1, by + 2, '#2a1a0e'); return;
      }
      if (st === 1) { // chozas de paja
        this.rect(bx, by, 3, 2, '#dcb65a'); this.px(bx + 2, by + 1, '#a9853a'); this.rect(bx, by + 2, 3, 1, '#8e6640'); this.px(bx + 1, by + 2, '#2a1a0e'); return;
      }
      if (st === 6) { // bloques modernos
        if (h < 0.4) { this.rect(bx, by, 3, 3, '#5f8fb0'); this.rect(bx + 2, by, 1, 3, '#3d5f7c'); this.px(bx, by + 1, h2 < 0.5 ? '#ffe58a' : '#9fd0ea'); this.px(bx + 1, by + 2, '#ffe58a'); }
        else { this.rect(bx, by, 3, 3, h < 0.7 ? '#b8b4ac' : '#9a948a'); this.rect(bx, by + 2, 3, 1, '#6a6660'); this.px(bx + 1, by + 1, '#ffe58a'); }
        return;
      }
      if (st === 5 && h < 0.25) { // fábrica
        this.rect(bx, by + 1, 3, 2, '#ad5d3e'); this.rect(bx, by + 1, 3, 1, '#7d422c'); this.px(bx + 2, by, '#555'); return;
      }
      const tier = st >= 5 ? 2 : st === 4 ? (h2 < 0.5 ? 2 : 0) : st >= 3 ? (h2 < 0.6 ? 1 : 0) : 0;
      const [roof, roofD, wall] = set[h < 0.18 ? 1 : tier];
      if (cs === 'estepario' && st <= 4) { // yurtas
        this.rect(bx, by + 1, 3, 2, roof); this.px(bx + 1, by, roof); this.px(bx + 2, by + 1, roofD); this.px(bx + 1, by + 2, '#3a2a1a'); return;
      }
      if (cs === 'oriental' && h2 < 0.25) { // cúpula
        this.rect(bx, by + 1, 3, 2, wall); this.px(bx + 1, by, set[2][0]); this.rect(bx, by + 1, 3, 1, set[2][0]); this.px(bx + 1, by + 2, '#3a2c20'); return;
      }
      if (cs === 'selvatico' && st <= 4 && h2 < 0.3) { // templo escalonado
        this.rect(bx, by + 2, 3, 1, wall); this.rect(bx, by + 1, 3, 1, set[1][0]); this.px(bx + 1, by, set[1][1]); return;
      }
      if (cs === 'montanes' && h2 < 0.2) { // torre de piedra
        this.rect(bx + 1, by, 1, 3, '#8a8478'); this.px(bx + 1, by, roof); this.rect(bx, by + 2, 3, 1, wall); this.px(bx + 1, by + 2, '#3a2c20'); return;
      }
      if (cs === 'oriental' || cs === 'solar' || cs === 'selvatico' || (cs === 'maritimo' && h2 < 0.6)) { // terrazas planas
        this.rect(bx, by, 3, 3, wall); this.rect(bx, by, 3, 1, roof); this.px(bx + 2, by + 1, roofD); this.px(bx + 1, by + 2, '#3a2c20'); return;
      }
      this.rect(bx, by, 3, 2, roof); this.px(bx + 2, by, roofD); this.px(bx + 2, by + 1, roofD);
      this.rect(bx, by + 2, 3, 1, wall); this.px(bx + 1, by + 2, h2 < 0.5 ? '#3a2c20' : '#ffe58a');
    }

    ruin(x, y, X, Y) {
      for (let k = 0; k < 5; k++) {
        const rx = X + ((hash2(x, y, 600 + k) * 7) | 0), ry = Y + 1 + ((hash2(x, y, 610 + k) * 6) | 0);
        const hh = 1 + ((hash2(x, y, 620 + k) * 3) | 0);
        this.rect(rx, ry - hh + 1, 1, hh, k % 2 ? '#8a8478' : '#6a645a');
      }
      if (hash2(x, y, 630) < 0.5) this.rect(X + 2, Y + 6, 3, 1, '#a8a294');
      this.px(X + 5, Y + 6, '#4f7a32'); this.px(X + 1, Y + 3, '#4f7a32');
    }

    // ── puertos: muelle hacia tierra firme
    port(t, x, y, X, Y, c) {
      const s = this.sim, era = s.factions[c.faction].era;
      const dx = Math.sign(c.x - x), dy = Math.sign(c.y - y);
      const wood = '#8a5a30', woodD = '#5a3a1e', stone = '#b8b0a0';
      if (era >= 5) { // muelle de piedra en L
        const col = era >= 7 ? '#8c8c90' : stone;
        if (dx) { const ex = dx > 0 ? X + 4 : X; this.rect(ex, Y + 2, 4, 3, col); this.rect(dx > 0 ? X + 1 : X + 4, Y + 3, 3, 1, col); }
        else { const ey = dy > 0 ? Y + 4 : Y; this.rect(X + 2, ey, 3, 4, col); this.rect(X + 3, dy > 0 ? Y + 1 : Y + 4, 1, 3, col); }
        if (era >= 7) { this.rect(X + 1, Y + 1, 1, 3, '#d8a030'); this.rect(X + 1, Y + 1, 3, 1, '#d8a030'); }
        return;
      }
      if (dx) { const x0 = dx > 0 ? X + 1 : X; for (let i = 0; i < 7; i++) { this.px(x0 + i, Y + 3, wood); this.px(x0 + i, Y + 4, i % 2 ? woodD : wood); } }
      else { const y0 = dy > 0 ? Y + 1 : Y; for (let j = 0; j < 7; j++) { this.px(X + 3, y0 + j, wood); this.px(X + 4, y0 + j, j % 2 ? woodD : wood); } }
    }

    // ── caminos: serpentean un poco, con ancho y textura según su clase (senda, camino, calzada, ferrocarril, autopista)
    road(t, x, y, X, Y) {
      const s = this.sim, w = s.w, W = w.W, H = w.H, L = s.land;
      const lv = L.road[t];
      const R = (xx, yy) => (xx < 0 || yy < 0 || xx >= W || yy >= H) ? 0 : L.road[yy * W + xx];
      // un centro por casilla, algo desplazado; los trenes y autopistas van más rectos
      const ctr = (xx, yy) => { const l = R(xx, yy), j = l >= 3 ? 0 : 1; return [xx * T + 3 + (j ? Math.floor(hash2(xx, yy, 811) * 3) - 1 : 0), yy * T + 3 + (j ? Math.floor(hash2(xx, yy, 812) * 3) - 1 : 0)]; };
      // sin «escaleras»: dentro de una banda de dos casillas de ancho no se dibujan los peldaños
      const link = (dx, dy) => {
        if (!R(x + dx, y + dy)) return false;
        if (dx && dy) return !R(x + dx, y) && !R(x, y + dy);
        if (dy === 0) { const a = Math.min(x, x + dx); return !(R(a, y - 1) && R(a + 1, y - 1) && R(a, y + 1) && R(a + 1, y + 1)); }
        const a = Math.min(y, y + dy); return !(R(x - 1, a) && R(x - 1, a + 1) && R(x + 1, a) && R(x + 1, a + 1));
      };
      const P = {
        1: (px, py, k, hz) => { if (k % 3 !== 2) this.px(px, py, '#c8ae80'); },
        2: (px, py, k, hz) => { this.px(px, py, '#b59466'); if (hz) this.px(px, py + 1, '#80603a'); else this.px(px + 1, py, '#80603a'); },
        3: (px, py, k, hz) => { const c = k % 4 === 0 ? '#a8a090' : '#c4bcaa'; this.px(px, py, c); if (hz) { this.px(px, py + 1, c); this.px(px, py + 2, '#7e776a'); } else { this.px(px + 1, py, c); this.px(px + 2, py, '#7e776a'); } },
        4: (px, py, k, hz) => {
          for (let o = -1; o <= 1; o++) hz ? this.px(px, py + o, '#5a524a') : this.px(px + o, py, '#5a524a');
          if (k % 2 === 0) { hz ? this.px(px, py, '#7a5232') : this.px(px, py, '#7a5232'); }
          hz ? (this.px(px, py - 1, '#c0c0c8'), this.px(px, py + 1, '#c0c0c8')) : (this.px(px - 1, py, '#c0c0c8'), this.px(px + 1, py, '#c0c0c8'));
        },
        5: (px, py, k, hz) => {
          for (let o = -1; o <= 1; o++) hz ? this.px(px, py + o, '#46464c') : this.px(px + o, py, '#46464c');
          hz ? (this.px(px, py - 1, '#6c6c72'), this.px(px, py + 2, '#2c2c30')) : (this.px(px - 1, py, '#6c6c72'), this.px(px + 2, py, '#2c2c30'));
          if (k % 3 === 0) this.px(px, py, '#e8c84a');
        },
      };
      if (L.roadEra && L.roadEra[t] >= 7 && (lv === 2 || lv === 3)) P[lv] = (px, py, k, hz) => { this.px(px, py, '#5a5a60'); if (hz) { this.px(px, py + 1, '#4a4a50'); } else { this.px(px + 1, py, '#4a4a50'); } if (lv === 3 && k % 4 === 0) this.px(px, py, '#c8c8c8'); };
      const brush = P[lv] || P[1];
      const [cx, cy] = ctr(x, y);
      const line = (x0, y0, x1, y1, hz) => { // Bresenham, del centro al punto medio
        let ddx = Math.abs(x1 - x0), ddy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1, e = ddx + ddy, k = 0;
        for (;;) { brush(x0, y0, k++, hz); if (x0 === x1 && y0 === y1) break; const e2 = 2 * e; if (e2 >= ddy) { e += ddy; x0 += sx; } if (e2 <= ddx) { e += ddx; y0 += sy; } }
      };
      let n = 0, dry = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        if (!link(dx, dy)) continue;
        const nt = (y + dy) * W + x + dx; if (w.river[nt] < 0) dry++;
        const [nx, ny] = ctr(x + dx, y + dy);
        const mx = Math.floor((cx + nx) / 2), my = Math.floor((cy + ny) / 2);
        line(cx, cy, mx, my, Math.abs(nx - cx) >= Math.abs(ny - cy));
        n++;
      }
      if (!n) brush(cx, cy, 0, true);
      if (w.river[t] >= 0 && dry >= 1) { // puente, solo donde el camino cruza el río: tablero y barandillas
        const stone = lv >= 3, deck = stone ? '#b0a898' : '#94643a', rail = stone ? '#6a645a' : '#5a3a1e';
        const hz = !(link(0, 1) || link(0, -1)) || link(1, 0) || link(-1, 0);
        if (hz) { this.rect(cx - 2, cy - 1, 5, 3, deck); this.rect(cx - 2, cy - 2, 5, 1, rail); this.rect(cx - 2, cy + 2, 5, 1, rail); }
        else { this.rect(cx - 1, cy - 2, 3, 5, deck); this.rect(cx - 2, cy - 2, 1, 5, rail); this.rect(cx + 2, cy - 2, 1, 5, rail); }
        if (lv >= 4) this.px(cx, cy, lv === 5 ? '#e8c84a' : '#c0c0c8');
      }
    }
  }
  PX.BuiltLayer = BuiltLayer;
})();
