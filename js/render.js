// Render pixel art: terreno procedural, capas de territorio, ciudades, ejércitos, etiquetas.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const T = 8, OV = 4;
  const { hash2, clamp, Rand, hexRgb, shade, rgbCss } = PX;
  const B = PX.B;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const H = hexRgb;

  // Paletas por bioma: a = base, b = sombra, c = luz, extras
  const PAL = [];
  PAL[B.DEEP] = { a: H('#1c376a'), b: H('#19315f'), c: H('#27467e') };
  PAL[B.OCEAN] = { a: H('#22509b'), b: H('#1f498e'), c: H('#3666b5') };
  PAL[B.SHALLOW] = { a: H('#3479bf'), b: H('#2f6fb1'), c: H('#5395d3'), foam: H('#a8d8f0') };
  PAL[B.LAKE] = { a: H('#3c84c6'), b: H('#377bb9'), c: H('#62a2da') };
  PAL[B.BEACH] = { a: H('#e6d08a'), b: H('#d6bf78'), c: H('#f3e3a8') };
  PAL[B.GRASS] = { a: H('#5aa63b'), b: H('#4c9532'), c: H('#6cba48'), d: H('#3f7f2a'), fl: H('#f0e070') };
  PAL[B.PLAINS] = { a: H('#a3b64b'), b: H('#93a542'), c: H('#b6c75c'), d: H('#7f8f38') };
  PAL[B.FOREST] = { a: H('#3f8a32'), b: H('#377a2c'), c: H('#4b993b'), t1: H('#1e5321'), t2: H('#2b6f2a'), t3: H('#46963a'), tr: H('#5a3a1e') };
  PAL[B.JUNGLE] = { a: H('#2e7629'), b: H('#286a24'), c: H('#378530'), t1: H('#124a1c'), t2: H('#1f7a29'), t3: H('#3aa338'), tr: H('#4a3018') };
  PAL[B.DESERT] = { a: H('#e1bf70'), b: H('#d0ab5e'), c: H('#ecd08c'), d: H('#c49a50'), cac: H('#4f8a3a') };
  PAL[B.SAVANNA] = { a: H('#c8b056'), b: H('#b8a04a'), c: H('#d6c069'), t1: H('#5f7a2a'), t2: H('#7a9436'), tr: H('#5a4020') };
  PAL[B.SWAMP] = { a: H('#4e6a3a'), b: H('#435d33'), c: H('#5a7a44'), w: H('#3f6d68'), r: H('#7a8a40') };
  PAL[B.HILLS] = { a: H('#6c9a44'), b: H('#5a853a'), c: H('#84b157'), d: H('#4a7030') };
  PAL[B.MOUNTAIN] = { a: H('#7c7a64'), b: H('#5b574a'), c: H('#a49e8c'), d: H('#46423a'), s: H('#eef3f8') };
  PAL[B.SNOW] = { a: H('#e3ecf4'), b: H('#cfdce9'), c: H('#ffffff') };
  const PAL_ALP = { a: H('#8a877c'), b: H('#6c695f'), c: H('#dfe8f0') }; // roca de alta montaña con neveros
  PAL[B.TUNDRA] = { a: H('#8b9a7a'), b: H('#7c8b6c'), c: H('#a0ae8e') };
  PAL[B.TAIGA] = { a: H('#9eb0a2'), b: H('#8da092'), c: H('#c6d4cc'), t1: H('#1f4a33'), t2: H('#2f6346'), tr: H('#4a3420') };
  const RIVER = H('#3d86cc'), RIVER_L = H('#69a9e0');

  function buildTerrain(w) {
    const W = w.W, Hh = w.H, PW = W * T, PH = Hh * T;
    const cv = mk(PW, PH); const ctx = cv.getContext('2d');
    const img = ctx.createImageData(PW, PH); const d = img.data;
    const setp = (px, py, c, f) => {
      if (px < 0 || py < 0 || px >= PW || py >= PH) return;
      const o = (py * PW + px) * 4; f = f || 1;
      d[o] = clamp(c[0] * f, 0, 255); d[o + 1] = clamp(c[1] * f, 0, 255); d[o + 2] = clamp(c[2] * f, 0, 255); d[o + 3] = 255;
    };
    const bio = w.biome, el = w.elev;
    const water = b => b <= B.LAKE;
    const bAt = (x, y) => (x < 0 || y < 0 || x >= W || y >= Hh ? B.DEEP : bio[y * W + x]);

    // sprites de vegetación y relieve
    const tree = (X, Y, p, f) => { // árbol redondo 5x6
      const rows = ['.aaa.', 'abbba', 'abcba', 'abbba', '.aaa.', '..t..'];
      rows.forEach((row, j) => { for (let i = 0; i < 5; i++) { const ch = row[i]; if (ch === '.') continue; setp(X + i, Y + j, ch === 'a' ? p.t1 : ch === 'b' ? p.t2 : ch === 'c' ? p.t3 || p.t2 : p.tr, f); } });
    };
    const pine = (X, Y, p, f, snow) => { // pino 5x7
      const rows = ['..a..', '.aba.', '.aba.', 'abbba', '.aba.', 'abbba', '..t..'];
      rows.forEach((row, j) => { for (let i = 0; i < 5; i++) { const ch = row[i]; if (ch === '.') continue; let c = ch === 'a' ? p.t1 : ch === 'b' ? p.t2 : p.tr; if (snow && j < 2 && ch !== 't') c = H('#e8f0f4'); setp(X + i, Y + j, c, f); } });
    };
    const acacia = (X, Y, p, f) => {
      const rows = ['aaaaa', '.aba.', '..t..', '..t..'];
      rows.forEach((row, j) => { for (let i = 0; i < 5; i++) { const ch = row[i]; if (ch === '.') continue; setp(X + i, Y + j, ch === 'a' ? p.t1 : ch === 'b' ? p.t2 : p.tr, f); } });
    };

    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x, b = bio[i], p = b === B.SNOW && el[i] >= w.SL + (1 - w.SL) * 0.1 ? PAL_ALP : PAL[b];
      const X = x * T, Y = y * T;
      let f = 1;
      const wb = water(b);
      if (!wb) {
        f = 1; // la luz de la tierra se aplica después, suave, píxel a píxel
      } else if (b !== B.LAKE) f = clamp(1 + (el[i] - w.SL) * 0.5, 0.86, 1.04);
      for (let py = 0; py < T; py++) for (let px = 0; px < T; px++) {
        const h = hash2(X + px, Y + py, 3);
        // mezcla orgánica en los bordes entre biomas del mismo tipo (tierra-tierra, agua-agua)
        let pp = p;
        const jx = Math.floor(x + (px + 0.5) / T + (hash2(X + px, Y + py, 21) - 0.5) * 0.95);
        const jy = Math.floor(y + (py + 0.5) / T + (hash2(X + px, Y + py, 22) - 0.5) * 0.95);
        if (jx !== x || jy !== y) { const nb = bAt(jx, jy); if (nb !== b && water(nb) === wb && (nb === B.LAKE) === (b === B.LAKE)) pp = PAL[nb]; }
        setp(X + px, Y + py, h < 0.16 ? pp.b : h > 0.9 ? pp.c : pp.a, f);
      }
      const hh = hash2(x, y, 11), h2 = hash2(x, y, 12), h3 = hash2(x, y, 13);
      if (water(b)) {
        if (hh < (b === B.DEEP ? 0.25 : 0.35)) { const wx = X + ((h2 * 5) | 0), wy = Y + 1 + ((h3 * 6) | 0); setp(wx, wy, p.c); setp(wx + 1, wy, p.c); setp(wx + 2, wy - 1, p.c); }
        if (b === B.SHALLOW) {
          const fo = p.foam;
          for (let k = 0; k < T; k++) {
            if (!water(bAt(x - 1, y)) && hash2(X, Y + k, 5) < 0.8) setp(X, Y + k, fo);
            if (!water(bAt(x + 1, y)) && hash2(X + 7, Y + k, 5) < 0.8) setp(X + 7, Y + k, fo);
            if (!water(bAt(x, y - 1)) && hash2(X + k, Y, 5) < 0.8) setp(X + k, Y, fo);
            if (!water(bAt(x, y + 1)) && hash2(X + k, Y + 7, 5) < 0.8) setp(X + k, Y + 7, fo);
          }
        }
        continue;
      }
      switch (b) {
        case B.GRASS:
          if (hh < 0.45) { const tx = X + 1 + ((h2 * 5) | 0), ty = Y + 2 + ((h3 * 5) | 0); setp(tx, ty, p.d, f); setp(tx + 1, ty - 1, p.d, f); setp(tx + 2, ty, p.d, f); }
          if (h3 < 0.08) setp(X + ((hh * 7) | 0), Y + ((h2 * 7) | 0), p.fl);
          break;
        case B.PLAINS:
          for (let k = 0; k < 3; k++) { const tx = X + ((hash2(x, y, 20 + k) * 7) | 0), ty = Y + ((hash2(x, y, 30 + k) * 7) | 0); setp(tx, ty, p.d, f); setp(tx, ty - 1, p.c, f); }
          break;
        case B.FOREST:
          if (w.temp[i] < 0.42) { pine(X + ((hh * 3) | 0) - 1, Y - 2, p, f); pine(X + 3 + ((h2 * 2) | 0), Y + 2, p, f); }
          else { tree(X - 1 + ((hh * 3) | 0), Y - 2, p, f); tree(X + 3, Y + 2 + ((h3 * 2) | 0), p, f); }
          break;
        case B.JUNGLE:
          tree(X - 2, Y - 2, p, f); tree(X + 3, Y - 1, p, f); tree(X, Y + 3, p, f);
          break;
        case B.TAIGA:
          pine(X + ((hh * 3) | 0), Y - 1, p, f, true);
          if (h2 < 0.5) pine(X + 3, Y + 2, p, f, true);
          break;
        case B.SAVANNA:
          if (hh < 0.3) acacia(X + 1 + ((h2 * 2) | 0), Y + 1, p, f);
          else for (let k = 0; k < 3; k++) setp(X + ((hash2(x, y, 40 + k) * 8) | 0), Y + ((hash2(x, y, 50 + k) * 8) | 0), p.t2, f);
          break;
        case B.DESERT: {
          const oy = Y + 2 + ((hh * 4) | 0);
          for (let k = 0; k < 5; k++) setp(X + 1 + k, oy + (k === 2 ? -1 : k === 1 || k === 3 ? 0 : 1), p.d, f);
          if (h3 < 0.06) { const cx = X + 4, cy = Y + 2; for (let k = 0; k < 4; k++) setp(cx, cy + k, p.cac); setp(cx - 1, cy + 1, p.cac); setp(cx + 1, cy + 2, p.cac); }
          break;
        }
        case B.SWAMP:
          for (let k = 0; k < 2; k++) { const tx = X + 1 + ((hash2(x, y, 60 + k) * 4) | 0), ty = Y + 1 + ((hash2(x, y, 70 + k) * 5) | 0); setp(tx, ty, p.w); setp(tx + 1, ty, p.w); setp(tx + 2, ty, p.w); setp(tx + 1, ty + 1, p.w); }
          setp(X + 6, Y + 2, p.r); setp(X + 6, Y + 3, p.r); setp(X + 2, Y + 5, p.r);
          break;
        case B.HILLS: {
          const rows = ['..cc..', '.cbaa.', 'cbaaad'];
          const ox = X + 1, oy = Y + 3 + ((hh * 2) | 0);
          rows.forEach((row, j) => { for (let k = 0; k < 6; k++) { const ch = row[k]; if (ch === '.') continue; setp(ox + k, oy + j, ch === 'c' ? p.c : ch === 'b' ? p.a : ch === 'a' ? p.b : p.d, f); } });
          break;
        }
        case B.MOUNTAIN: case B.SNOW: {
          if (b === B.SNOW && w.elev[i] < w.SL + (1 - w.SL) * 0.1) { // nieve llana
            if (hh < 0.3) setp(X + ((h2 * 7) | 0), Y + ((h3 * 7) | 0), p.b);
            break;
          }
          const mp = PAL[B.MOUNTAIN];
          // relieve: picos de tamaño variable según la altura; luz desde el oeste
          const hgt = clamp((w.elev[i] - w.SL) / (1 - w.SL), 0, 1);
          const snowy = b === B.SNOW || w.temp[i] < 0.32 || hgt > 0.8;
          const peak = (cx, top, s, snowR) => {
            for (let j = 0; j < s; j++) {
              const half = Math.floor(j * 0.62);
              for (let k = -half; k <= half; k++) {
                let c = k < 0 ? mp.c : k === 0 ? (j % 3 === 2 ? mp.a : mp.c) : mp.b;
                if (k === half && j > 0) c = mp.d;
                if (k > 0 && k < half && hash2(cx + k, top + j, 7) < 0.18) c = mp.d;
                if (k < 0 && k > -half && hash2(cx + k, top + j, 8) < 0.14) c = mp.a;
                if (j < snowR - (Math.abs(k) > 1 && hash2(cx + k, top, 9) < 0.5 ? 1 : 0)) c = k <= 0 ? mp.s : H('#b8c6d4');
                setp(cx + k, top + j, c, f);
              }
            }
            for (let k = -Math.floor((s - 1) * 0.62); k <= Math.floor((s - 1) * 0.62); k++) setp(cx + k, top + s, mp.d, 0.85);
          };
          // en el interior de un macizo no todas las casillas tienen pico: quedan valles y laderas
          const inner = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => { const nb = bAt(x + dx, y + dy); return nb === B.MOUNTAIN || nb === B.SNOW; });
          if (inner && hash2(x, y, 14) < 0.4) { for (let k = 0; k < 4; k++) { const tx = X + ((hash2(x, y, 110 + k) * 7) | 0), ty = Y + ((hash2(x, y, 120 + k) * 7) | 0); setp(tx, ty, mp.d, f); setp(tx + 1, ty, mp.b, f); } break; }
          const big = 7 + Math.round(hgt * 4 + hh * 2);
          const small = 4 + ((h2 * 3) | 0);
          // un pico menor detrás, a un lado, y el principal delante
          if (h3 < 0.6) peak(X + (h3 < 0.3 ? 1 : 6), Y + 8 - small - 2, small, snowy ? 2 : 0);
          peak(X + 3 + ((hh * 2) | 0), Y + 8 - big + ((h2 * 2) | 0), big, snowy ? Math.max(2, Math.round(big * (0.25 + hgt * 0.2))) : hgt > 0.6 ? 1 : 0);
          break;
        }
        case B.TUNDRA:
          for (let k = 0; k < 3; k++) setp(X + ((hash2(x, y, 80 + k) * 8) | 0), Y + ((hash2(x, y, 90 + k) * 8) | 0), k ? p.c : H('#c7d3c9'));
          break;
        case B.BEACH:
          if (hh < 0.4) setp(X + ((h2 * 7) | 0), Y + ((h3 * 7) | 0), H('#fff3d0'));
          break;
      }
    }
    // luz: relieve suave (sol del noroeste), interpolado entre casillas; las alturas tiran a frío y la paleta se armoniza
    {
      const Lt = new Float32Array(W * Hh), Ht = new Float32Array(W * Hh);
      const E = (x, y) => el[clamp(y, 0, Hh - 1) * W + clamp(x, 0, W - 1)];
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
        const gx = E(x + 1, y) - E(x - 1, y), gy = E(x, y + 1) - E(x, y - 1);
        const h = clamp((el[y * W + x] - w.SL) / (1 - w.SL), 0, 1);
        Lt[y * W + x] = clamp(1 + (gx + gy) * 1.25 + h * 0.05, 0.74, 1.22); Ht[y * W + x] = h;
      }
      const Ls = (x, y, A) => A[clamp(y, 0, Hh - 1) * W + clamp(x, 0, W - 1)];
      for (let py = 0; py < PH; py++) {
        const v = (py + 0.5) / T - 0.5, y0 = Math.floor(v), fy = v - y0, ty = (py / T) | 0;
        for (let px = 0; px < PW; px++) {
          const tx = (px / T) | 0; if (water(bio[ty * W + tx])) continue;
          const u = (px + 0.5) / T - 0.5, x0 = Math.floor(u), fx = u - x0;
          const l = (Ls(x0, y0, Lt) * (1 - fx) + Ls(x0 + 1, y0, Lt) * fx) * (1 - fy) + (Ls(x0, y0 + 1, Lt) * (1 - fx) + Ls(x0 + 1, y0 + 1, Lt) * fx) * fy;
          const h = (Ls(x0, y0, Ht) * (1 - fx) + Ls(x0 + 1, y0, Ht) * fx) * (1 - fy) + (Ls(x0, y0 + 1, Ht) * (1 - fx) + Ls(x0 + 1, y0 + 1, Ht) * fx) * fy;
          const o = (py * PW + px) * 4;
          let r = d[o] * l, g = d[o + 1] * l, b = d[o + 2] * l;
          const lum = r * 0.3 + g * 0.59 + b * 0.11;
          r += (lum - r) * 0.1; g += (lum - g) * 0.1; b += (lum - b) * 0.1; // un poco menos saturado: casa con los edificios
          const cool = Math.max(0, h - 0.4) * 0.3; r += (lum * 0.95 - r) * cool; g += (lum * 1.0 - g) * cool; b += (lum * 1.08 - b) * cool;
          r += 4; g += 2; // luz cálida
          d[o] = clamp(r, 0, 255); d[o + 1] = clamp(g, 0, 255); d[o + 2] = clamp(b, 0, 255);
        }
      }
    }
    // ríos
    for (let i = 0; i < w.river.length; i++) {
      const n = w.river[i]; if (n < 0) continue;
      const fl = w.flow ? w.flow[i] : 1;
      const wid = fl >= 9 ? 3 : fl >= 4 ? 2 : 1;
      const x0 = (i % W) * T + 3, y0 = ((i / W) | 0) * T + 3, x1 = (n % W) * T + 3, y1 = ((n / W) | 0) * T + 3;
      const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let s = 0; s <= steps; s++) {
        const px = Math.round(x0 + (x1 - x0) * s / steps), py = Math.round(y0 + (y1 - y0) * s / steps);
        const wig = Math.round((hash2(px >> 1, py >> 1, 99) - 0.5) * 1.6);
        const qx = px + (y0 === y1 ? 0 : wig), qy = py + (x0 === x1 ? 0 : wig);
        for (let a = 0; a < wid; a++) for (let b2 = 0; b2 < wid; b2++) setp(qx + a, qy + b2, RIVER);
        setp(qx + wid, qy, RIVER); setp(qx, qy + wid, RIVER_L);
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  // ───────────────────────── sprites de ciudades
  const C = {
    out: '#1b140f', tent: ['#c8a06a', '#9a7448', '#5e4228'], thatch: ['#dcb65a', '#a9853a', '#6e5422'], mud: ['#b9895a', '#8e6640'],
    brick: ['#dcc897', '#b39d6c'], stone: ['#bab3a5', '#8c867b', '#65605a'], red: ['#c9563a', '#913d2a'], blue: ['#5574ad', '#3c5686'],
    marble: ['#efe9db', '#c7bfab'], glass: ['#9fd0ea', '#5f8fb0', '#3d5f7c'], ind: ['#ad5d3e', '#7d422c'], win: '#ffe58a', fire: '#ffae33', smoke: '#cfcfcf', gold: '#f1c94b',
  };
  const CSI = { clasico: 0, oriental: 1, estepario: 2, nordico: 3, solar: 4, selvatico: 5, montanes: 6, maritimo: 7 };
  // sombra proyectada hacia el sureste: asienta los edificios en el terreno
  function addShadow(cv) {
    const g = cv.getContext('2d'), Wd = cv.width, Hd = cv.height;
    const id = g.getImageData(0, 0, Wd, Hd), dd = id.data;
    const A = (x, y) => (x < 0 || y < 0 || x >= Wd || y >= Hd ? 0 : dd[(y * Wd + x) * 4 + 3]);
    const sh = [];
    for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) if (A(x, y) < 40 && (A(x - 1, y - 1) >= 200 || A(x - 1, y) >= 200 && A(x, y - 1) >= 200)) sh.push(x, y);
    for (let k = 0; k < sh.length; k += 2) { const o = (sh[k + 1] * Wd + sh[k]) * 4; dd[o] = 12; dd[o + 1] = 10; dd[o + 2] = 8; dd[o + 3] = 80; }
    g.putImageData(id, 0, 0);
    return cv;
  }
  function makeCitySprite(style, level, variant, cs) {
    const S = [9, 11, 13, 15, 17, 19][level];
    const cv = mk(S + 2, S + 4); const g = cv.getContext('2d');
    const r = new Rand(style * 1000 + level * 37 + variant * 7 + 3 + (CSI[cs] || 0) * 100003);
    const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x + 1, y + 3, w, h); };
    const P = (x, y, c) => R(x, y, 1, 1, c);
    const items = [];
    // piezas por estilo: {w,h,draw(x,y)}
    const tent = () => ({ w: 5, h: 4, d: (x, y) => { const c = r.chance(0.5) ? C.tent : [C.tent[1], C.tent[2], C.tent[2]]; P(x + 2, y, c[0]); R(x + 1, y + 1, 2, 1, c[0]); P(x + 3, y + 1, c[1]); R(x, y + 2, 2, 2, c[0]); R(x + 3, y + 2, 2, 2, c[1]); R(x + 2, y + 2, 1, 2, '#2a1a0e'); } });
    const hut = () => ({ w: 5, h: 5, d: (x, y) => { R(x + 1, y, 3, 1, C.thatch[0]); R(x, y + 1, 5, 1, C.thatch[0]); R(x, y + 2, 5, 1, C.thatch[1]); R(x, y + 3, 5, 2, C.mud[0]); R(x + 3, y + 3, 2, 2, C.mud[1]); P(x + 2, y + 4, '#2a1a0e'); } });
    const LIGHT = { [C.red[0]]: '#e8805c', [C.blue[0]]: '#7d9ad0', [C.thatch[0]]: '#f0d27a' };
    const house = (wall, roof, w) => () => ({ w: w || 5, h: 5, d: (x, y) => { const ww = w || 5; R(x + 1, y, ww - 2, 1, roof[0]); P(x + 1, y, LIGHT[roof[0]] || roof[0]); R(x, y + 1, ww, 1, roof[0]); P(x, y + 1, LIGHT[roof[0]] || roof[0]); R(x + ww - 2, y + 1, 2, 1, roof[1]); R(x, y + 2, ww, 3, wall[0]); R(x + ww - 1, y + 2, 1, 3, wall[1]); R(x, y + 2, ww, 1, wall[1]); P(x + 1, y + 3, '#3a2c20'); P(x + 1, y + 4, '#3a2c20'); P(x + ww - 2, y + 3, r.chance(0.5) ? C.win : '#3a2c20'); if (ww >= 6 && r.chance(0.5)) { P(x + ww - 2, y - 1, '#5a4a3a'); } } });
    const shrub = () => ({ w: 2, h: 3, d: (x, y) => { R(x, y, 2, 2, r.chance(0.5) ? '#4f8a3a' : '#3f7a34'); P(x, y, '#6aa84a'); P(x + 1, y + 2, '#5a3a20'); } });
    const flat = () => ({ w: 4, h: 4, d: (x, y) => { R(x, y, 4, 1, C.brick[0]); R(x, y + 1, 4, 3, C.brick[1]); P(x + 1, y + 2, '#3a2c20'); } });
    const tower = (cA) => () => ({ w: 3, h: 7, d: (x, y) => { P(x, y, cA[0]); P(x + 2, y, cA[0]); R(x, y + 1, 3, 6, cA[0]); R(x + 2, y + 1, 1, 6, cA[1]); P(x + 1, y + 3, '#2a2420'); } });
    const factory = () => ({ w: 6, h: 6, d: (x, y) => { R(x + 4, y, 1, 3, '#555'); P(x + 4, y - 1, C.smoke); P(x + 5, y - 2, C.smoke); R(x, y + 2, 6, 4, C.ind[0]); R(x, y + 2, 6, 1, C.ind[1]); P(x + 1, y + 4, C.win); P(x + 3, y + 4, C.win); } });
    const sky = (hgt) => () => ({ w: 4, h: hgt, d: (x, y) => { R(x, y, 4, hgt, C.glass[1]); R(x + 3, y, 1, hgt, C.glass[2]); for (let j = 1; j < hgt - 1; j += 2) { P(x + 1, y + j, r.chance(0.6) ? C.win : C.glass[0]); P(x + 2, y + j, r.chance(0.4) ? C.win : C.glass[0]); } } });
    const zig = () => ({ w: 7, h: 6, d: (x, y) => { R(x + 2, y, 3, 2, C.brick[0]); R(x + 1, y + 2, 5, 2, C.brick[0]); R(x, y + 4, 7, 2, C.brick[1]); P(x + 3, y + 5, '#3a2c20'); } });
    const temple = () => ({ w: 7, h: 6, d: (x, y) => { R(x + 1, y, 5, 1, C.marble[0]); R(x, y + 1, 7, 1, C.marble[1]); for (let k = 0; k < 7; k += 2) R(x + k, y + 2, 1, 3, C.marble[0]); R(x, y + 5, 7, 1, C.marble[1]); } });
    const castle = () => ({ w: 9, h: 8, d: (x, y) => { R(x, y + 1, 2, 7, C.stone[0]); R(x + 7, y + 1, 2, 7, C.stone[1]); P(x, y, C.stone[0]); P(x + 8, y, C.stone[1]); R(x + 2, y + 3, 5, 5, C.stone[1]); R(x + 3, y + 1, 3, 2, C.stone[0]); P(x + 4, y, C.red[0]); R(x + 4, y + 6, 1, 2, '#2a2420'); } });
    const bigTent = () => ({ w: 7, h: 6, d: (x, y) => { P(x + 3, y, C.tent[2]); R(x + 2, y + 1, 3, 1, C.tent[0]); R(x + 1, y + 2, 5, 1, C.tent[0]); R(x, y + 3, 7, 3, C.tent[0]); R(x + 4, y + 2, 2, 4, C.tent[1]); R(x + 3, y + 4, 1, 2, '#2a1a0e'); } });
    const long = () => ({ w: 8, h: 5, d: (x, y) => { R(x + 1, y, 6, 1, C.thatch[0]); R(x, y + 1, 8, 2, C.thatch[1]); R(x, y + 3, 8, 2, C.mud[0]); P(x + 3, y + 4, '#2a1a0e'); } });

    // ── piezas modernas: torres de cristal con remate, bloques de pisos, parques, casas adosadas de ladrillo
    const GL = [['#9fd0ea', '#5f8fb0', '#3d5f7c'], ['#8fd8c8', '#4f9a8c', '#2f6a60'], ['#d8b888', '#a88a5a', '#6a5638'], ['#c4c8d0', '#8a909c', '#5a606c']];
    const tower2 = (hgt, big) => () => {
      const w = big ? 5 : 4, gl = GL[r.int(0, GL.length - 1)], crown = r.int(0, 3);
      return { w, h: hgt + 2, d: (x, y) => {
        const top = y + 2;
        R(x, top, w, hgt, gl[1]); R(x + w - 1, top, 1, hgt, gl[2]); R(x, top, 1, hgt, gl[0]);
        for (let j = 1; j < hgt - 1; j += 2) for (let i = 1; i < w - 1; i++) P(x + i, top + j, r.chance(0.45) ? C.win : gl[0]);
        R(x, top + hgt - 1, w, 1, '#3a3a40');
        if (crown === 0) { R(x + 1, top - 1, w - 2, 1, gl[2]); P(x + Math.floor(w / 2), top - 2, '#d8d8d8'); } // antena
        else if (crown === 1) { R(x + 1, top - 1, w - 2, 1, gl[0]); } // escalonada
        else if (crown === 2) { R(x, top - 1, w, 1, '#5a5a60'); P(x + 1, top - 2, '#e04040'); } // azotea con baliza
        else { P(x + Math.floor(w / 2), top - 1, gl[0]); }
      } };
    };
    const midrise = () => ({ w: 5, h: 6, d: (x, y) => {
      const wall = r.pick([['#d8cfc0', '#a89c88'], ['#c8a088', '#98705a'], ['#b8bcc4', '#888c96']]);
      R(x, y, 5, 6, wall[0]); R(x + 4, y, 1, 6, wall[1]); R(x, y, 5, 1, '#6a6a70');
      for (let j = 1; j < 5; j += 2) for (let i = 0; i < 4; i += 2) P(x + i + 1, y + j, r.chance(0.5) ? C.win : '#4a5868');
      P(x + 2, y + 5, '#2a2420');
    } });
    const park = () => ({ w: 5, h: 4, d: (x, y) => {
      R(x, y + 1, 5, 3, '#5a9a44'); R(x, y + 3, 5, 1, '#477a36');
      P(x + 1, y, '#3f7a34'); R(x, y + 1, 2, 1, '#2f6a2a'); P(x + 3, y + 1, '#3f7a34'); R(x + 3, y + 2, 2, 1, '#2f6a2a');
      P(x + 2, y + 2, '#c8b890');
    } });
    const rowhouse = () => ({ w: 6, h: 5, d: (x, y) => {
      R(x, y, 6, 1, '#6a3a2a'); R(x, y + 1, 6, 4, '#a85a3a'); R(x + 5, y + 1, 1, 4, '#7d422c');
      for (let i = 0; i < 6; i += 2) { P(x + i, y + 2, C.win); P(x + i + 1, y + 4, '#3a2420'); }
      P(x + 1, y - 1, '#5a5a5a'); P(x + 4, y - 1, '#5a5a5a');
    } });

    // ── piezas propias de cada cultura
    const DOME = r.chance(0.5) ? ['#3f9ab8', '#2a6e88'] : ['#e0b040', '#a8802a'];
    const yurt = () => ({ w: 5, h: 4, d: (x, y) => { R(x + 1, y, 3, 1, '#f2ead8'); R(x, y + 1, 5, 1, '#e6dac0'); R(x, y + 2, 5, 1, r.chance(0.5) ? '#b84a3a' : '#3a6aa8'); R(x, y + 3, 5, 1, '#d2c4a2'); R(x + 3, y + 1, 2, 3, '#c9b994'); P(x + 2, y + 3, '#2a1a0e'); P(x + 2, y, '#7a6a50'); } });
    const bigYurt = () => ({ w: 7, h: 5, d: (x, y) => { R(x + 2, y, 3, 1, '#f6f0e2'); R(x + 1, y + 1, 5, 1, '#ece2ca'); R(x, y + 2, 7, 1, '#c03a2a'); R(x, y + 3, 7, 2, '#e0d4b6'); R(x + 5, y + 1, 2, 4, '#c8b88e'); R(x + 3, y + 3, 1, 2, '#2a1a0e'); P(x + 3, y - 1, C.gold); } });
    const mud = () => ({ w: 4, h: 4, d: (x, y) => { R(x, y, 4, 1, '#f4ecda'); R(x, y + 1, 4, 3, '#e4d6b6'); R(x + 3, y + 1, 1, 3, '#c6b48e'); P(x + 1, y + 2, '#4a3624'); P(x + 1, y + 3, '#4a3624'); if (r.chance(0.3)) { P(x + 1, y - 1, DOME[0]); R(x, y, 3, 1, DOME[0]); } } });
    const dome = () => ({ w: 8, h: 9, d: (x, y) => { R(x, y, 1, 8, '#f4ecda'); P(x, y - 1, DOME[0]); P(x, y + 2, '#8a7a5a'); R(x + 4, y + 1, 2, 1, DOME[0]); R(x + 3, y + 2, 4, 1, DOME[0]); R(x + 2, y + 3, 6, 1, DOME[0]); R(x + 6, y + 2, 1, 2, DOME[1]); P(x + 4, y, C.gold); R(x + 2, y + 4, 6, 4, '#f0e6d0'); R(x + 7, y + 4, 1, 4, '#cdbd98'); P(x + 3, y + 5, '#4a3624'); P(x + 5, y + 5, '#4a3624'); R(x + 4, y + 6, 1, 2, '#3a2a1a'); R(x + 1, y + 8, 7, 1, '#cdbd98'); } });
    const nordH = () => ({ w: 5, h: 6, d: (x, y) => { const rf = ['#6a4630', '#45301f']; P(x + 2, y, rf[0]); R(x + 1, y + 1, 3, 1, rf[0]); R(x, y + 2, 5, 1, rf[0]); R(x + 3, y + 1, 1, 2, rf[1]); R(x + 4, y + 2, 1, 1, rf[1]); R(x, y + 3, 5, 3, '#9a6a44'); R(x + 4, y + 3, 1, 3, '#7a5236'); P(x + 2, y + 5, '#2a1a0e'); P(x + 1, y + 4, r.chance(0.5) ? C.win : '#3a2a1a'); } });
    const stave = () => ({ w: 7, h: 10, d: (x, y) => { const rf = '#4a3020', rs = '#2e1e14'; P(x + 3, y, C.gold); R(x + 3, y + 1, 1, 1, rf); R(x + 2, y + 2, 3, 1, rf); P(x + 1, y + 2, rs); P(x + 5, y + 2, rs); R(x + 2, y + 3, 3, 1, '#8a5a38'); R(x + 1, y + 4, 5, 1, rf); R(x, y + 5, 7, 1, rf); P(x, y + 4, rs); P(x + 6, y + 4, rs); R(x + 1, y + 6, 5, 4, '#9a6a44'); R(x + 5, y + 6, 1, 4, '#6e4a30'); R(x + 3, y + 8, 1, 2, '#2a1a0e'); } });
    const adobe = () => ({ w: 4, h: 4, d: (x, y) => { R(x, y, 4, 1, '#d89a62'); R(x, y + 1, 4, 3, '#c4844e'); R(x + 3, y + 1, 1, 3, '#9e663a'); P(x + 1, y + 2, '#3a2418'); P(x, y - 1, '#7a5a3a'); P(x + 3, y - 1, '#7a5a3a'); } });
    const pyramid = (cA) => () => ({ w: 9, h: 7, d: (x, y) => { const a = cA[0], b = cA[1]; R(x + 3, y, 3, 1, C.red[0]); R(x + 3, y + 1, 3, 1, a); R(x + 2, y + 2, 5, 1, a); R(x + 2, y + 3, 5, 1, b); R(x + 1, y + 4, 7, 1, a); R(x, y + 5, 9, 1, a); R(x, y + 6, 9, 1, b); R(x + 4, y + 1, 1, 6, '#e8d4a8'); R(x + 6, y + 2, 1, 1, b); R(x + 7, y + 4, 1, 1, b); R(x + 8, y + 5, 1, 1, b); } });
    const roundhut = () => ({ w: 4, h: 4, d: (x, y) => { R(x + 1, y, 2, 1, C.thatch[0]); R(x, y + 1, 4, 1, C.thatch[0]); R(x + 3, y + 1, 1, 1, C.thatch[1]); R(x, y + 2, 4, 2, '#8a6440'); P(x + 1, y + 3, '#2a1a0e'); } });
    const lighthouse = () => ({ w: 3, h: 10, d: (x, y) => { P(x + 1, y, C.fire); R(x, y + 1, 3, 1, '#3a3a3a'); for (let j = 2; j < 9; j++) R(x, y + j, 3, 1, j % 3 === 0 ? C.red[0] : '#efe9db'); R(x + 2, y + 2, 1, 7, '#c7bfab'); R(x, y + 9, 3, 1, C.stone[1]); } });
    const SLATE = ['#64707e', '#46505c'], NORD = ['#6a4630', '#45301f'], BLUE = ['#3f7fae', '#2c5a80'], TILE = ['#3f9ab8', '#2a6e88'];
    let small, landmark = null;
    switch (style) {
      case 0: small = [tent]; if (level >= 2) landmark = bigTent; break;
      case 1: small = [hut, hut, tent]; if (level >= 2) landmark = long; break;
      case 2: small = [flat, house(C.brick, C.red)]; if (level >= 2) landmark = zig; break;
      case 3: small = [house(C.marble, C.red), house(C.marble, C.red, 6), flat]; if (level >= 2) landmark = temple; break;
      case 4: small = [house(C.stone, C.red), house(C.stone, C.blue), house(C.brick, C.red, 6)]; if (level >= 2) landmark = castle; break;
      case 5: small = [rowhouse, rowhouse, factory, house(C.stone, C.red, 6)]; if (level >= 2) landmark = level >= 4 ? midrise : factory; break;
      default: small = level >= 4 ? [tower2(8), tower2(10), midrise, midrise, park] : [midrise, midrise, tower2(8), park, house(C.stone, C.blue, 6)]; if (level >= 2) landmark = tower2(level >= 4 ? 15 : 12, true); break;
    }
    if (style <= 4) switch (cs) {
      case 'oriental': if (style >= 2) { small = [mud, mud, house(C.marble, TILE)]; if (level >= 2) landmark = dome; } break;
      case 'nordico': if (style >= 1) { small = style >= 4 ? [nordH, house(C.stone, NORD), nordH] : [nordH, nordH, hut]; if (level >= 2 && style >= 2) landmark = stave; } break;
      case 'solar': if (style >= 2) { small = [adobe, adobe, house(C.mud, C.red)]; if (level >= 2) landmark = pyramid(['#d8c08a', '#a8905e']); } break;
      case 'selvatico': if (style <= 3) { small = [roundhut, roundhut, hut]; if (level >= 2 && style >= 2) landmark = pyramid(['#8e9a78', '#64705a']); } break;
      case 'estepario': if (style <= 3) { small = [yurt, yurt, yurt, tent]; if (level >= 2) landmark = bigYurt; } else { small = [mud, house(C.marble, TILE), yurt]; if (level >= 2) landmark = dome; } break;
      case 'montanes': if (style >= 2) { small = [house(C.stone, SLATE), house(C.stone, SLATE, 6), tower(C.stone)]; if (level >= 2) landmark = castle; } break;
      case 'maritimo': if (style >= 2) { small = [house(C.marble, BLUE), house(C.brick, C.red), house(C.marble, BLUE, 6)]; if (level >= 3) landmark = lighthouse; } break;
    }
    const n = [2, 3, 4, 6, 8, 11][level];
    const rects = [];
    const fits = (x, y, w, h) => rects.every(q => x + w <= q.x || q.x + q.w <= x || y + h <= q.y + 1 || q.y + q.h <= y + 1);
    if (landmark) { const L = landmark(); const x = Math.floor((S - L.w) / 2), y = Math.max(0, Math.floor((S - L.h) / 2) - 1); rects.push({ x, y, w: L.w, h: L.h }); items.push({ x, y, it: L }); }
    for (let k = 0, tries = 0; k < n && tries < 80; tries++) {
      const it = r.pick(small)();
      const x = r.int(0, Math.max(0, S - it.w)), y = r.int(0, Math.max(0, S - it.h));
      if (!fits(x, y, it.w, it.h)) continue;
      rects.push({ x, y, w: it.w, h: it.h }); items.push({ x, y, it }); k++;
    }
    // suelo: tierra batida en las aldeas, empedrado en las ciudades
    {
      const gc = style <= 1 ? 'rgba(122,98,62,0.55)' : style <= 4 ? 'rgba(150,138,118,0.55)' : 'rgba(110,110,116,0.6)';
      g.fillStyle = gc;
      const cx = (S + 2) / 2, cy = S / 2 + 4, rx = S / 2, ry = S / 2.6;
      for (let y = 0; y < S + 4; y++) for (let x = 0; x < S + 2; x++) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d < 1 && (d < 0.75 || r.chance(0.5))) g.fillRect(x, y, 1, 1); }
    }
    // arbolillos entre las casas (no en las metrópolis)
    if (style <= 4) for (let k = 0, tries = 0; k < Math.min(3, level + 1) && tries < 30; tries++) {
      const it = shrub(); const x = r.int(0, S - 2), y = r.int(0, S - 3);
      if (!fits(x, y, 2, 3)) continue; rects.push({ x, y, w: 2, h: 3 }); items.push({ x, y, it }); k++;
    }
    if (style >= 2 && level >= 3) { // murallas
      const wc = style >= 5 ? C.stone[2] : C.stone[1];
      g.fillStyle = wc;
      g.fillRect(1, S + 1, S, 2);
      for (let k = 0; k < S; k += 3) g.fillRect(1 + k, S, 1, 1);
      g.fillStyle = '#2a2420'; g.fillRect(1 + Math.floor(S / 2), S + 1, 2, 2);
    }
    if (style === 0) { P(Math.floor(S / 2), S - 2, C.fire); P(Math.floor(S / 2), S - 3, '#ffe27a'); }
    items.sort((a, b) => a.y + a.it.h - (b.y + b.it.h));
    for (const o of items) o.it.d(o.x, o.y);
    // contorno
    const id = g.getImageData(0, 0, cv.width, cv.height), dd = id.data, Wd = cv.width, Hd = cv.height;
    const alpha = (x, y) => (x < 0 || y < 0 || x >= Wd || y >= Hd ? 0 : dd[(y * Wd + x) * 4 + 3]);
    const outl = [];
    const sol = (x, y) => alpha(x, y) >= 200; // el suelo semitransparente no lleva contorno
    for (let y = 0; y < Hd; y++) for (let x = 0; x < Wd; x++) if (!sol(x, y) && (sol(x - 1, y) || sol(x + 1, y) || sol(x, y - 1) || sol(x, y + 1))) outl.push(x, y);
    for (let k = 0; k < outl.length; k += 2) { const o = (outl[k + 1] * Wd + outl[k]) * 4; dd[o] = 27; dd[o + 1] = 20; dd[o + 2] = 15; dd[o + 3] = 200; }
    g.putImageData(id, 0, 0);
    return addShadow(cv);
  }

  // ───────────────────────── escudos y banderas
  const CHARGES = [
    ['..#..', '.###.', '#####', '.#.#.', '#...#'], // estrella
    ['..#..', '..#..', '#####', '..#..', '..#..'], // cruz
    ['.#.#.', '#####', '.###.', '#####', '.#.#.'], // sol
    ['#.#.#', '#####', '.###.', '.###.', '.###.'], // torre
    ['#.#.#', '#####', '#####', '.....', '.....'], // corona
    ['.###.', '##...', '#....', '##...', '.###.'], // luna
    ['.###.', '#####', '.###.', '..#..', '..#..'], // árbol
    ['.###.', '#...#', '#...#', '#...#', '.###.'], // anillo
    ['#...#', '#####', '.###.', '#.#.#', '.....'], // bestia
    ['..#..', '.#.#.', '#...#', '.#.#.', '..#..'], // rombo
  ];
  const METALS = ['#e8c547', '#ecebe2'];
  const TINCT = ['#b3312c', '#2b4fa3', '#2e7d3a', '#262626', '#7b2f8c', '#c46a26', '#24807f'];
  const coatCache = new Map();
  PX.coatURL = function (seed) {
    if (coatCache.has(seed)) return coatCache.get(seed);
    const r = new Rand(seed);
    const W = 12, Hh = 14; const cv = mk(W + 2, Hh + 2); const g = cv.getContext('2d');
    const field = r.pick(TINCT), metal = r.pick(METALS), field2 = r.pick(TINCT.filter(c => c !== field));
    const inside = (x, y) => (y < 9 ? true : (x >= (y - 8) * 0.95 && x < W - (y - 8) * 0.95));
    const div = r.int(0, 7);
    for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
      if (!inside(x, y)) continue;
      let c = field;
      switch (div) {
        case 1: if (x >= 4 && x <= 7) c = metal; break;
        case 2: if (y >= 5 && y <= 7) c = metal; break;
        case 3: if (Math.abs(x - y) <= 1) c = metal; break;
        case 4: if (x >= 6) c = field2; break;
        case 5: if (y >= 7) c = field2; break;
        case 6: if ((x >= 6) !== (y >= 7)) c = field2; break;
        case 7: if (y < 4) c = metal; break;
      }
      g.fillStyle = c; g.fillRect(x + 1, y + 1, 1, 1);
    }
    const ch = r.pick(CHARGES);
    const onMetal = div === 1 || div === 2 || div === 7;
    const cc = onMetal ? r.pick(TINCT) : metal;
    const oy = div === 7 ? 5 : 4;
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (ch[j][i] === '#') { g.fillStyle = cc; g.fillRect(i + 4, j + oy, 1, 1); }
    // contorno
    g.fillStyle = '#16100c';
    for (let y = -1; y <= Hh; y++) for (let x = -1; x <= W; x++) {
      const inn = x >= 0 && y >= 0 && x < W && y < Hh && inside(x, y);
      if (inn) continue;
      const adj = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => { const nx = x + dx, ny = y + dy; return nx >= 0 && ny >= 0 && nx < W && ny < Hh && inside(nx, ny); });
      if (adj) g.fillRect(x + 1, y + 1, 1, 1);
    }
    const url = cv.toDataURL();
    coatCache.set(seed, url);
    return url;
  };
  const flagCache = new Map();
  PX.flagURL = function (f) {
    const key = f.flag + ':' + f.css;
    if (flagCache.has(key)) return flagCache.get(key);
    const r = new Rand(f.flag);
    const W = 16, Hh = 11; const cv = mk(W, Hh); const g = cv.getContext('2d');
    const base = f.color, dark = rgbCss(shade(base, 0.55)), light = r.pick(METALS);
    g.fillStyle = f.css; g.fillRect(0, 0, W, Hh);
    const kind = r.int(0, 5);
    g.fillStyle = r.chance(0.5) ? light : dark;
    if (kind === 1) g.fillRect(0, 4, W, 3);
    else if (kind === 2) g.fillRect(6, 0, 3, Hh);
    else if (kind === 3) { g.fillRect(0, 4, W, 2); g.fillRect(5, 0, 2, Hh); }
    else if (kind === 4) g.fillRect(0, 0, 6, 5);
    else if (kind === 5) for (let k = 0; k < W; k++) g.fillRect(k, Math.round(k * Hh / W), 1, 2);
    const ch = r.pick(CHARGES);
    g.fillStyle = kind === 0 || kind === 5 ? light : (r.chance(0.5) ? light : dark);
    const ox = kind === 4 ? 0 : 10, oy = kind === 4 ? 0 : 3;
    if (kind !== 1 && kind !== 3) for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) if (ch[j][i] === '#') g.fillRect(ox + i, oy + j, 1, 1);
    g.strokeStyle = '#16100c'; g.lineWidth = 1; g.strokeRect(0.5, 0.5, W - 1, Hh - 1);
    const url = cv.toDataURL();
    flagCache.set(key, url);
    return url;
  };

  // ───────────────────────── barcos, caravanas y recursos
  const BOATS = [
    ['...f....', '...m....', '..sm....', '.ssm....', 'wwwwwww.', 'hhhhhhh.'],
    ['......f.....', '......m.....', '....sssss...', '....sffss...', '....sssss...', '......m.....', '.hwwwwwwwwh.', '..hhhhhhhh..', '..o.o.o.o...'],
    ['....f.....f..', '....m.....m..', '...ss....ssm.', '..sss...sssm.', '.ssss..ssssm.', '....m.....m..', 'hwwwwwwwwwwhh', '.hhhhhhhhhhh.', '..hhhhhhhhh..'],
    ['...f....f....f..', '...m....m....m..', '..sss..sss..sss.', '..sfs..sss..sss.', '..sss..sss..sss.', '...m....m....m..', 'hhwwwwwwwwwwwwhh', '.hwwwwwwwwwwwwh.', '..hhhhhhhhhhhh..'],
    ['......kk.....', '.....kk......', '......ff.....', '......ff.....', '...bbbbbbb...', 'hwwwwwwwwwwwh', '.hhhhhhhhhhh.'],
    ['.......m.....', '......bbb....', '....bbbbbb...', 'gggggfffggggg', '.gggggggggg..'],
  ];
  const FISH = ['..m..', '..ms.', 'wwwww', '.hhh.'];
  const WAGON = ['..f...', '.cccc.', 'cccccc', 'wwwwww', '.o..o.'];
  // vehículos por época (miran a la derecha; dos fotogramas para las patas)
  const VEH = {
    donkey: [['.........ad', '..vvVv..dda', '.vVvvVvddd.', '..ddddddd..', '..d.d..d.d.', '..d..d.d..d'],
             ['.........ad', '..vvVv..dda', '.vVvvVvddd.', '..ddddddd..', '..d.d..d.d.', '.d..d..d.d.']],
    ox: [['.wwww......X.', 'wffffw...xxxX', 'wwwwwwqqxxxxx', '.rRr..qxxxxx.', '.rRr...x.x.x.', '..r....x..x..'],
         ['.wwww......X.', 'wffffw...xxxX', 'wwwwwwqqxxxxx', '.RrR..qxxxxx.', '.RrR..x..x.x.', '..r.....x..x.']],
    wagon: [['..vvvvv......', '.vvvvvvv..nN.', '.vVvVvVv.nnN.', '.wwfffww.nn..', 'qwwwwwwwqnnnn', '.rRr.rRr.n..n', '..r...r..n..n'],
            ['..vvvvv......', '.vvvvvvv..nN.', '.vVvVvVv.nnN.', '.wwfffww.nn..', 'qwwwwwwwqnnnn', '.RrR.RrR..nn.', '..r...r..n..n']],
    coach: [['..KKKKK......', '.KffffK...nN.', '.KyKyKK..nnN.', '.KKKKKKqnnn..', 'qKKKKKKKqnnnn', '.rRr.rRr.n..n', '..r...r..n..n'],
            ['..KKKKK......', '.KffffK...nN.', '.KyKyKK..nnN.', '.KKKKKKqnnn..', 'qKKKKKKKqnnnn', '.RrR.RrR..nn.', '..r...r..n..n']],
    camel: [['...p......', '...ff..hh.', '.hhhhh.hh.', 'hhhhhhhh..', '.hhhhhh...', '.h.h..h.h.', '.h..h.h..h'],
            ['...p......', '...ff..hh.', '.hhhhh.hh.', 'hhhhhhhh..', '.hhhhhh...', '.h.h..h.h.', 'h..h..h.h.']],
    train: [['.k...........', 'kk...........', 'KKK...ffffff.', 'KKKK..ffffff.', 'KKKKKKKKKKKKK', '.rRr.r...r.r.'],
            ['..k..........', '.kk..........', 'KKK...ffffff.', 'KKKK..ffffff.', 'KKKKKKKKKKKKK', '.RrR.r...r.r.']],
    truck: [['ffffffff.....', 'ffffffff.ggg.', 'ffffffff.gyyg', 'ffffffffggggg', 'gggggggggggg.', '.rr.....rr...']],
  };
  // grandes obras visibles en el mapa
  const WSPR = {
    piedras: ['.a...a...a.', '.a.a.a.a.a.', '.b.b.b.b.b.', '.b.b.b.b.b.'],
    piramide: ['.....g.....', '....sst....', '...sssst...', '..ssssstt..', '.ssssssttt.', 'ssssssstttt'],
    templo: ['...aaaaa...', '.aaaaaaaaa.', 'bbbbbbbbbbb', 'a.a.a.a.a.a', 'a.a.a.a.a.a', 'a.a.a.a.a.a', 'ccccccccccc'],
    coloso: ['.z...', '.z.z.', '.zzz.', '..z..', '.zzz.', 'z.z.z', '..z..', '.z.z.', '.z.z.', 'ccccc', 'ccccc'],
    faro: ['..o..', '.ooo.', '.ccc.', '.aaa.', '.rrr.', '.aaa.', '.rrr.', '.aaa.', 'bbbbb', 'ccccc'],
    fortaleza: ['a.a.a.a.a.a', 'aaaaaaaaaaa', 'abbbbbbbbba', 'abkbbbbbkba', 'abbbbbbbbba', 'abbbcccbbba', 'abbbc.cbbba', 'ccccccccccc'],
    catedral: ['....g....', '....a....', '...aaa...', '...aba...', '...aka...', '.aaaaaaa.', '.abbbbba.', '.abkbkba.', '.abbbbba.', '.abbcbba.', 'ccccccccc'],
    fabrica: ['.m........m.', '.m..rrrr..m.', '.mrrrrrrrrm.', 'rrrrrrrrrrrr', 'rkrkrkrkrkrr', 'rrrrrrrrrrrr', 'cccccccccccc'],
    torre: ['..m..', '..m..', '.kkk.', '.kmk.', '.kkk.', '.kmk.', '.kkk.', '.kmk.', '.kkk.', '.kmk.', '.kkk.', '.kmk.', 'kkkkk', 'mmmmm'],
  };
  const WC = { a: '#efe9db', b: '#c7bfab', c: '#8c867b', g: '#f1c94b', s: '#e6c77e', t: '#c49a50', z: '#c08a3a', o: '#ffae33', r: '#c9563a', k: '#9fd0ea', m: '#4a4a56' };
  const wonderCache = new Map();
  function wonderKind(n) {
    if (/Círculo|Menhir|Túmulo|Kurg|Rúnicas|Cabezas|Terrazas/.test(n)) return 'piedras';
    if (/Puerto|Arsenal|Astillero|Embarcadero/.test(n)) return 'faro';
    if (/Cúpula|Madraza|Iglesia|Monasterio/.test(n)) return 'catedral';
    if (/Pirámide|Zigurat/.test(n)) return 'piramide';
    if (/Coloso/.test(n)) return 'coloso';
    if (/Faro/.test(n)) return 'faro';
    if (/Muralla|Ciudadela|Palacio|Fortaleza/.test(n)) return 'fortaleza';
    if (/Catedral|Monasterio/.test(n)) return 'catedral';
    if (/Fábrica|Estación|Puente|Exposición/.test(n)) return 'fabrica';
    if (/Torre|Rascacielos|Observatorio|Estadio/.test(n)) return 'torre';
    return 'templo';
  }
  function wonderSprite(kind) {
    let s = wonderCache.get(kind); if (s) return s;
    const rows = WSPR[kind], Wd = rows[0].length + 2, Hd = rows.length + 2;
    s = mk(Wd, Hd); const g = s.getContext('2d');
    const at = (i, j) => (j >= 0 && j < rows.length && i >= 0 && i < rows[0].length ? rows[j][i] : '.');
    for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= rows[0].length; i++) {
      const ch = at(i, j);
      if (ch !== '.') { g.fillStyle = WC[ch]; g.fillRect(i + 1, j + 1, 1, 1); continue; }
      if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => at(i + dx, j + dy) !== '.')) { g.fillStyle = 'rgba(20,14,10,0.85)'; g.fillRect(i + 1, j + 1, 1, 1); }
    }
    addShadow(s);
    wonderCache.set(kind, s);
    return s;
  }
  PX.wonderKind = wonderKind;
  const WOFF = [[-1, 1], [1, 1], [-1, 0], [1, 0], [0, 1], [-1, -1], [1, -1], [-2, 1], [2, 1], [0, 2]];
  const CAMEL = ['....hh', '.hh.h.', 'hhhhh.', '.h..h.'];
  const BC = { h: '#5a3a1e', w: '#8a5a30', s: '#efe7d0', m: '#3a2a1a', o: '#c9b48a', k: '#bdbdbd', b: '#e8e4dc', g: '#7d848c', c: '#e9dfc4', ' ': null,
    a: '#5a4a3e', d: '#8e7e6c', v: '#efe6cc', V: '#c9bb96', x: '#b89a6a', X: '#e8dcc0', q: '#5a3a20', r: '#2a2420', R: '#6a5a48', n: '#7a4a26', N: '#3a2414', K: '#2e2a30', y: '#ffd84a', p: '#d9a27a' };
  function maskSprite(rows, fcol, flip) {
    const Wd = rows[0].length + 2, Hd = rows.length + 2;
    const cv = mk(Wd, Hd), g = cv.getContext('2d');
    const at = (i, j) => (j >= 0 && j < rows.length && i >= 0 && i < rows[0].length ? rows[j][flip ? rows[0].length - 1 - i : i] : '.');
    for (let j = -1; j <= rows.length; j++) for (let i = -1; i <= rows[0].length; i++) {
      const ch = at(i, j);
      if (ch !== '.') { g.fillStyle = ch === 'f' ? fcol : BC[ch] || '#fff'; g.fillRect(i + 1, j + 1, 1, 1); continue; }
      let nb = false; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(i + dx, j + dy) !== '.') nb = true;
      if (nb) { g.fillStyle = 'rgba(20,14,10,0.85)'; g.fillRect(i + 1, j + 1, 1, 1); }
    }
    return cv;
  }
  const boatCache = new Map();
  function boatSprite(kind, tier, fcol, flip) {
    const key = kind + tier + fcol + (flip ? 1 : 0);
    let s = boatCache.get(key);
    if (!s) { const V = VEH[kind]; s = maskSprite(kind === 'b' ? BOATS[tier] : kind === 'fish' ? FISH : V ? V[Math.min(tier, V.length - 1)] : WAGON, fcol, flip); boatCache.set(key, s); }
    return s;
  }
  PX.vehSprite = boatSprite; PX.citySprite = makeCitySprite;
  PX.boatTier = era => (era <= 1 ? 0 : era <= 3 ? 1 : era <= 5 ? 2 : era === 6 ? 3 : era === 7 ? 4 : 5);
  const RES_ICON = {
    food: ['.a.a.', 'aaaaa', '.aaa.', '..b..', '..b..'],
    mil: ['....a', '...a.', 'b.a..', '.b...', 'b.b..'],
    lux: ['.aaa.', 'aabaa', 'aaaaa', '.aaa.', '..a..'],
    sea: ['.....', 'a.aa.', 'aaaab', 'a.aa.', '.....'],
    mat: ['.....', '.aa..', 'aaaa.', 'aaaab', '.....'],
  };
  const resCache = new Map();
  function resSprite(idx) {
    let s = resCache.get(idx); if (s) return s;
    const r = PX.RES[idx];
    const cat = r.b.indexOf(B.SHALLOW) >= 0 ? 'sea' : r.food ? 'food' : r.mil ? 'mil' : r.lux ? 'lux' : 'mat';
    const rows = RES_ICON[cat];
    const cv = mk(7, 7), g = cv.getContext('2d');
    g.fillStyle = 'rgba(20,14,10,0.8)'; g.fillRect(0, 0, 7, 7);
    for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) { const ch = rows[j][i]; if (ch === '.') continue; g.fillStyle = ch === 'a' ? r.c : '#2a1c10'; g.fillRect(i + 1, j + 1, 1, 1); }
    resCache.set(idx, cv);
    return cv;
  }
  PX.resIconURL = idx => resSprite(idx).toDataURL();
  PX.houseColor = h => PX.hsl2rgb((h.coat % 360), 0.55, 0.5);

  // ───────────────────────── renderer
  class Renderer {
    constructor(cv) {
      this.cv = cv; this.ctx = cv.getContext('2d');
      this.cam = { x: 0, y: 0, z: 1 };
      this.mode = 'politico';
      this.sprites = new Map();
      this.sel = null; this.hover = null;
      this.ovKey = ''; this.lastOv = 0;
      this.labels = [];
      this.dpr = 1;
    }
    attach(sim) {
      this.sim = sim; const w = sim.w;
      this.terrain = buildTerrain(w);
      this.built = new PX.BuiltLayer(sim);
      this.ov = mk(w.W * OV, w.H * OV); this.ovCtx = this.ov.getContext('2d');
      this.ovImg = this.ovCtx.createImageData(w.W * OV, w.H * OV);
      this.ovKey = '';
      this.resize(); this.fit();
    }
    resize() {
      const dpr = window.devicePixelRatio || 1;
      const w = this.cv.clientWidth, h = this.cv.clientHeight;
      this.cv.width = Math.max(1, Math.floor(w * dpr)); this.cv.height = Math.max(1, Math.floor(h * dpr));
      this.dpr = dpr;
    }
    fit() {
      if (!this.sim) return;
      const w = this.sim.w, cw = this.cv.clientWidth, ch = this.cv.clientHeight;
      this.cam.z = Math.min(cw / (w.W * T), ch / (w.H * T)) * 0.98;
      this.cam.x = w.W * T / 2; this.cam.y = w.H * T / 2;
      this.minZ = this.cam.z * 0.7;
    }
    focusTile(x, y, z) { this.cam.x = x * T + T / 2; this.cam.y = y * T + T / 2; if (z) this.cam.z = Math.max(this.cam.z, z); }
    screenToWorld(sx, sy) {
      const cw = this.cv.clientWidth, ch = this.cv.clientHeight, z = this.cam.z;
      return { x: (sx - cw / 2) / z + this.cam.x, y: (sy - ch / 2) / z + this.cam.y };
    }
    screenToTile(sx, sy) { const p = this.screenToWorld(sx, sy); return { x: Math.floor(p.x / T), y: Math.floor(p.y / T) }; }
    zoomAt(sx, sy, factor) {
      const before = this.screenToWorld(sx, sy);
      this.cam.z = clamp(this.cam.z * factor, this.minZ || 0.2, 10);
      const after = this.screenToWorld(sx, sy);
      this.cam.x += before.x - after.x; this.cam.y += before.y - after.y;
    }
    pan(dx, dy) { this.cam.x -= dx / this.cam.z; this.cam.y -= dy / this.cam.z; this.clampCam(); }
    clampCam() { const w = this.sim.w; this.cam.x = clamp(this.cam.x, 0, w.W * T); this.cam.y = clamp(this.cam.y, 0, w.H * T); }

    overlayColorKey(c) {
      const s = this.sim;
      if (this.mode === 'religion') return [c.religion, s.religions[c.religion].color];
      if (this.mode === 'cultura') return [c.culture, s.cultures[c.culture].color];
      const f = s.factions[c.faction];
      if (this.mode === 'idioma') return [c.culture, PX.langColor(s, s.cultures[c.culture])];
      if (this.mode === 'casas') { if (f.house < 0) return [1e6 + f.id, [120, 116, 110]]; const h = s.houses[f.house]; return [f.house, h._col || (h._col = PX.houseColor(h))]; }
      if (this.mode === 'titulos') {
        const d = s.duchyOfCity ? s.duchyOfCity(c) : null;
        if (!d) return [-1, null];
        const k = d.parent >= 0 ? s.titles[d.parent] : null;
        return k ? [k.id, k.color] : [d.id, shade(d.color, 0.75)];
      }
      if ((this.mode === 'politico' || this.mode === 'comercio') && f.overlord >= 0 && s.liegeOf) { const L = s.liegeOf(f); return [L.id, f.vassalOf === L.id ? f.color : shade(L.color, 0.82)]; } // el vasallo, con la paleta de su señor
      return [c.faction, f.color];
    }
    buildOverlay() {
      const WHITE = [255, 255, 255];
      const s = this.sim, w = s.w, W = w.W, Hh = w.H, own = s.cityOf;
      const d = this.ovImg.data; d.fill(0);
      const PW = W * OV;
      if (!this._ovKeys || this._ovKeys.length !== W * Hh) { this._ovKeys = new Int32Array(W * Hh); this._ovCols = new Array(W * Hh); this._ovSub = new Int32Array(W * Hh); }
      const keys = this._ovKeys.fill(-1);
      const cols = this._ovCols;
      const past = this.pastY != null && s.mapAt ? s.mapAt(this.pastY) : null;
      if (past) for (let t = 0; t < W * Hh; t++) { const k = past._keys[t]; if (k < 0) continue; keys[t] = k; cols[t] = s.factions[k].color; }
      const sub = (this.mode === 'politico' || this.mode === 'comercio' || this.mode === 'titulos') && !past ? this._ovSub.fill(-1) : null;
      if (!past) {
        // color y clave una sola vez por ciudad, no por casilla
        const ck = new Int32Array(s.cities.length).fill(-2), cc = new Array(s.cities.length);
        for (let t = 0; t < W * Hh; t++) {
          const o = own[t]; if (o < 0) continue;
          if (ck[o] === -2) { const kc = this.overlayColorKey(s.cities[o]); ck[o] = kc[0]; cc[o] = kc[1]; }
          const k = ck[o]; if (k < 0) continue;
          keys[t] = k; cols[t] = cc[o];
          if (sub) { const c = s.cities[o]; sub[t] = this.mode === 'titulos' ? c.duchy : c.faction; }
        }
      }
      const terr = this.mode === 'terreno' && !past;
      const fillA = past ? 105 : terr ? 0 : this.mode === 'comercio' ? 105 : this.mode === 'politico' ? 92 : 125;
      const selF = this.sel && this.sel.k === 'f' ? this.sel.id : -1;
      const sums = new Map(), bright = new Map(), bright2 = new Map();
      // los bordes internos (vasallos, ducados) van en su propia capa: solo se ven de cerca
      if (!this.ovSubCv || this.ovSubCv.width !== PW) { this.ovSubCv = document.createElement('canvas'); this.ovSubCv.width = PW; this.ovSubCv.height = Hh * OV; this.ovSubCtx = this.ovSubCv.getContext('2d'); this.ovSubImg = this.ovSubCtx.createImageData(PW, Hh * OV); }
      const ds = this.ovSubImg.data; ds.fill(0);
      // el reino en decadencia se ve rayado; en crisis, más
      const pol = this.mode === 'politico' && !past;
      const hatch = new Map();
      for (let y = 0; y < Hh; y++) for (let x = 0; x < W; x++) {
        const t = y * W + x, k = keys[t]; if (k < 0) continue;
        const col = cols[t];
        const isSel = this.mode === 'politico' && k === selF;
        const L = x > 0 ? keys[t - 1] : -2, R = x < W - 1 ? keys[t + 1] : -2, U = y > 0 ? keys[t - W] : -2, D = y < Hh - 1 ? keys[t + W] : -2;
        let bc = isSel ? WHITE : bright.get(col); if (!bc) { bc = terr ? shade(col, 0.8) : shade(col, 0.42); bright.set(col, bc); }
        const ba = terr ? 105 : 235;
        const fa = isSel ? 150 : fillA;
        const fa2 = terr ? 0 : Math.min(230, fa + 70); // segunda línea del borde: el borde nacional es grueso
        let hk = 0;
        if (pol) { hk = hatch.get(k); if (hk == null) { const df = s.factions[k] ? s.factions[k].decay || 0 : 0; hk = df >= 0.7 ? 2 : df >= 0.45 ? 1 : 0; hatch.set(k, hk); } }
        const sk = sub ? sub[t] : -1;
        const sL = sub && x > 0 && keys[t - 1] === k && sub[t - 1] !== sk, sU = sub && y > 0 && keys[t - W] === k && sub[t - W] !== sk;
        for (let py = 0; py < OV; py++) for (let px = 0; px < OV; px++) {
          const edge = (px === 0 && L !== k) || (px === OV - 1 && R !== k) || (py === 0 && U !== k) || (py === OV - 1 && D !== k);
          const edge2 = !edge && ((px === 1 && L !== k) || (px === OV - 2 && R !== k) || (py === 1 && U !== k) || (py === OV - 2 && D !== k));
          const o = ((y * OV + py) * PW + x * OV + px) * 4;
          if (edge) { d[o] = bc[0]; d[o + 1] = bc[1]; d[o + 2] = bc[2]; d[o + 3] = ba; continue; }
          if ((sL && px === 0) || (sU && py === 0)) { ds[o] = col[0] * 0.45; ds[o + 1] = col[1] * 0.45; ds[o + 2] = col[2] * 0.45; ds[o + 3] = 210; }
          if (edge2 && fa2) { const hb = bright2.get(col) || (bright2.set(col, shade(col, 1.18)), bright2.get(col)); d[o] = hb[0]; d[o + 1] = hb[1]; d[o + 2] = hb[2]; d[o + 3] = fa2; }
          else if (hk && ((x * OV + px) + (y * OV + py)) % (hk === 2 ? 3 : 5) === 0) { d[o] = col[0] * 0.4; d[o + 1] = col[1] * 0.4; d[o + 2] = col[2] * 0.4; d[o + 3] = Math.min(230, fa + 60); }
          else if (fa) { d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = fa; }
        }
        if (past) { let m = sums.get(k); if (!m) { m = { x: 0, y: 0, n: 0 }; sums.set(k, m); } m.x += x; m.y += y; m.n++; }
        else if (this.mode === 'politico' || this.mode === 'comercio' || terr) {
          const fk = k;
          let m = sums.get(fk); if (!m) { m = { x: 0, y: 0, n: 0 }; sums.set(fk, m); } m.x += x; m.y += y; m.n++;
        } else {
          let m = sums.get(k); if (!m) { m = { x: 0, y: 0, n: 0 }; sums.set(k, m); } m.x += x; m.y += y; m.n++;
        }
      }
      this.ovCtx.putImageData(this.ovImg, 0, 0);
      this.ovSubCtx.putImageData(this.ovSubImg, 0, 0);
      this.labels = [];
      for (const [k, m] of sums) {
        if (m.n < 5 || k >= 9e6) continue; // las capas sin nombre (prosperidad) no llevan etiqueta
        let name, col, sub = '';
        if (past) { const f = s.factions[k]; name = (past.names && past.names[k]) || f.name; col = f.color; }
        else if (this.mode === 'religion') { name = s.religions[k].name; col = s.religions[k].color; }
        else if (this.mode === 'cultura') { name = 'Cultura ' + s.cultures[k].name; col = s.cultures[k].color; }
        else if (this.mode === 'idioma') { name = PX.tongueName(s.cultures[k]) + (s.cultures[k].dialect ? ' (dial.)' : ''); col = PX.langColor(s, s.cultures[k]); }
        else if (this.mode === 'casas') { if (k >= 1e6) { const f = s.factions[k - 1e6]; name = f.name; col = [150, 145, 140]; } else { name = 'Casa ' + s.houses[k].name; col = s.houses[k]._col; } }
        else if (this.mode === 'titulos') { const t = s.titles[k]; if (!t) continue; name = t.base; sub = PX.TITLE_TIER[t.tier] + (t.holder >= 0 ? '' : ' · vacante'); col = t.color; }
        else {
          const f = s.factions[k]; name = f.baseName; col = f.color;
          const G = s.govDef(f); const nv = s.factions.filter(o => o.alive && o.overlord === f.id).length;
          sub = G.n + (nv ? ` · ${nv} vasallo${nv > 1 ? 's' : ''}` : '');
          if (terr) sub = '';
        }
        this.labels.push({ x: (m.x / m.n + 0.5) * T, y: (m.y / m.n + 0.5) * T, n: name, sub, size: m.n, col });
      }
    }

    // ¿toca recolorear el mapa político? (el bucle principal no simula en ese mismo cuadro)
    ovDue() { return !!this._ovPending && performance.now() - this.lastOv > (this.fast ? 260 : 140); }

    sprite(style, level, variant, cs) {
      const k = style * 100 + level * 10 + variant + (CSI[cs] || 0) * 1000;
      let s = this.sprites.get(k);
      if (!s) { s = makeCitySprite(style, level, variant, cs); this.sprites.set(k, s); }
      return s;
    }

    placeMapLabel(ctx, label, sx, preferredY, alternativeY, height = 16) {
      const width = ctx.measureText(label).width + 6, half = width / 2;
      const w = this.cv.clientWidth, h = this.cv.clientHeight;
      if (width + 12 >= w || sx < 0 || sx > w) return null;
      const x = clamp(sx, half + 6, w - half - 6);
      const occupied = this._placed ||= [];
      const positions = this.sim?.humanAge ? [preferredY, alternativeY, alternativeY + height + 4, preferredY - height - 4] :
        [preferredY, alternativeY];
      for (const y of positions) {
        if (y - height / 2 < 45 || y + height / 2 > h - 35) continue;
        const box = { x0: x - half, x1: x + half, y0: y - height / 2, y1: y + height / 2 };
        if (occupied.some(other => !(box.x1 < other.x0 || box.x0 > other.x1 || box.y1 < other.y0 || box.y0 > other.y1))) continue;
        occupied.push(box);
        return [x, y];
      }
      return null;
    }

    draw(simTime, now) {
      const s = this.sim; if (!s) return;
      const ctx = this.ctx, cv = this.cv, dpr = this.dpr;
      const cw = cv.clientWidth, chh = cv.clientHeight;
      if (cv.width !== Math.floor(cw * dpr) || cv.height !== Math.floor(chh * dpr)) this.resize();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = this.backdrop || '#152c57'; ctx.fillRect(0, 0, cv.width, cv.height);
      const z = this.cam.z * dpr;
      const ox = cv.width / 2 - this.cam.x * z, oy = cv.height / 2 - this.cam.y * z;
      ctx.setTransform(z, 0, 0, z, ox, oy);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(this.terrain, 0, 0);
      if (this.underlay) this.underlay(ctx, now, !!(this.pastY != null));
      const past = this.pastY != null && s.mapAt ? s.mapAt(this.pastY) : null;
      if (this.built && !past) { this.built.budget = this.fast ? 3 : 8; this.built.update(); ctx.drawImage(this.built.cv, 0, 0); }
      const key = s.version + '|' + this.mode + '|' + (this.sel ? this.sel.k + this.sel.id : '') + '|' + (past ? past.y : '');
      const environment = !past && this.mode.startsWith('env-');
      const rnow = performance.now();
      // holdOv: en este cuadro ya se simuló un año costoso; el recoloreado espera al siguiente
      if (!environment && key !== this.ovKey && ((rnow - this.lastOv > (this.fast ? 260 : 140) && !this.holdOv) || this.ovKey.split('|')[1] !== this.mode || this.paused)) { this.buildOverlay(); this.ovKey = key; this.lastOv = rnow; }
      this._ovPending = !environment && key !== this.ovKey;
      // al acercarse, el color del reino se atenúa para dejar ver el mundo construido
      ctx.globalAlpha = this.mode === 'terreno' ? 1 : this.cam.z > 3 ? 0.32 : this.cam.z > 2.2 ? 0.42 : this.cam.z > 1.2 ? 0.72 : 1;
      if (environment) { ctx.globalAlpha = 1; this.drawEnvironment?.(ctx); }
      else ctx.drawImage(this.ov, 0, 0, s.w.W * T, s.w.H * T);
      // fronteras internas: los ducados siempre en su vista; vasallos y provincias solo de cerca
      if (!environment && this.ovSubCv && (this.mode === 'titulos' || this.cam.z >= 1.3)) {
        ctx.globalAlpha = this.mode === 'titulos' ? 1 : clamp((this.cam.z - 1.3) / 0.6, 0, 1) * 0.9;
        ctx.drawImage(this.ovSubCv, 0, 0, s.w.W * T, s.w.H * T);
      }
      ctx.globalAlpha = 1;

      // vista visible en coordenadas de mundo
      const v0 = this.screenToWorld(0, 0), v1 = this.screenToWorld(cw, chh);
      const vis = (wx, wy, m) => wx > v0.x - m && wx < v1.x + m && wy > v0.y - m && wy < v1.y + m;
      const zc = this.cam.z;
      const k = clamp(0.85 / zc, 1, 1.45);

      // campos de batalla: espadas cruzadas recientes, después tumbas
      if (zc >= 1.1 && s.battlefields && !past) for (const bf of s.battlefields) {
        const age = s.year - bf.yr; if (age > 120) continue;
        const wx = bf.x * T + 1 + (bf.yr % 3), wy = bf.y * T + 2 + (bf.yr % 4);
        if (!vis(wx, wy, 10)) continue;
        if (age < 4) {
          ctx.fillStyle = '#d8d8d8'; for (let i = 0; i < 5; i++) { ctx.fillRect(wx + i, wy + i, 1, 1); ctx.fillRect(wx + 4 - i, wy + i, 1, 1); }
          ctx.fillStyle = '#8a3020'; ctx.fillRect(wx + 1, wy + 3, 1, 1); ctx.fillRect(wx + 3, wy + 3, 1, 1);
        } else {
          ctx.globalAlpha = clamp(1.3 - age / 100, 0.25, 1);
          const n = bf.big ? 3 : 1;
          for (let q = 0; q < n; q++) { const gx = wx + q * 2, gy = wy + (q % 2); ctx.fillStyle = '#e0ddd0'; ctx.fillRect(gx + 1, gy, 1, 3); ctx.fillRect(gx, gy + 1, 3, 1); ctx.fillStyle = '#5a4a3a'; ctx.fillRect(gx, gy + 3, 3, 1); }
          ctx.globalAlpha = 1;
        }
      }
      const tNow = now / 1000;
      const bk = Math.max(1, 0.85 / zc);
      const isWater = (x, y) => { const xi = Math.round(x), yi = Math.round(y); if (xi < 0 || yi < 0 || xi >= s.w.W || yi >= s.w.H) return true; return s.w.biome[yi * s.w.W + xi] <= B.LAKE; };
      const drawSp = (sp, wx, wy, kk) => ctx.drawImage(sp, wx - sp.width * kk / 2, wy - sp.height * kk + 2 * kk, sp.width * kk, sp.height * kk);
      if (!past) { // el presente: comercio, barcos, colonos
      // rutas comerciales
      if (this.mode === 'comercio') {
        ctx.lineWidth = 1.2 * k; ctx.setLineDash([3 * k, 2 * k]);
        for (const rt of s.routes) {
          const tr = rt.track;
          ctx.strokeStyle = rt.blocked ? 'rgba(200,60,50,0.6)' : rt.river ? 'rgba(110,230,200,0.9)' : rt.sea ? 'rgba(130,210,255,0.85)' : 'rgba(255,205,110,0.9)';
          ctx.beginPath(); ctx.moveTo(tr.xs[0] * T + T / 2, tr.ys[0] * T + T / 2);
          for (let q = 1; q < tr.xs.length; q++) ctx.lineTo(tr.xs[q] * T + T / 2, tr.ys[q] * T + T / 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
      }
      // recursos
      if (this.mode === 'comercio' || zc >= 4) {
        ctx.globalAlpha = this.mode === 'comercio' ? 1 : 0.7;
        const rk = this.mode === 'comercio' ? Math.max(0.9, 0.8 / zc) : 1;
        const res = s.w.res, W = s.w.W;
        const x0 = Math.max(0, Math.floor(v0.x / T)), x1 = Math.min(W - 1, Math.ceil(v1.x / T)), y0 = Math.max(0, Math.floor(v0.y / T)), y1 = Math.min(s.w.H - 1, Math.ceil(v1.y / T));
        for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
          const ri = res[y * W + x]; if (ri < 0) continue;
          const sp = resSprite(ri);
          ctx.drawImage(sp, x * T + T / 2 - 3.5 * rk, y * T + T / 2 - 3.5 * rk, 7 * rk, 7 * rk);
        }
        ctx.globalAlpha = 1;
      }
      if (zc >= 0.55) {
        // barcas de pesca
        if (zc >= 1.4) for (const c of s.cities) {
          if (!c.alive || c.port < 0 || c.level < 2) continue;
          const f = s.factions[c.faction];
          const px = c.port % s.w.W, py = (c.port / s.w.W) | 0;
          const n = Math.min(2, c.level - 1);
          for (let q = 0; q < n; q++) {
            const ph = c.id * 1.7 + q * 2.1;
            const ang = ph + tNow * 0.12 * (q % 2 ? 1 : -1);
            const rr = 1.2 + q * 0.7 + Math.sin(tNow * 0.3 + ph) * 0.3;
            const bx = px + Math.cos(ang) * rr, by = py + Math.sin(ang) * rr * 0.7;
            if (!isWater(bx, by)) continue;
            const wx = bx * T + T / 2, wy = by * T + T / 2;
            if (!vis(wx, wy, 10)) continue;
            drawSp(boatSprite('fish', 0, f.css, Math.cos(ang) < 0), wx, wy + Math.sin(tNow * 2 + ph) * 0.4, bk * 0.8);
          }
        }
        // mercantes y caravanas
        const lanes = new Set();
        for (const rt of s.routes) {
          if (rt.blocked || rt.dead || !rt.track || !s.cities[rt.a]?.alive || !s.cities[rt.b]?.alive) continue;
          if (this.detail === 'fast' && rt.v < 5) continue;
          const a = s.cities[rt.a], fa = s.factions[a.faction];
          const tr = rt.track;
          // con intención: de lejos solo las grandes rutas; un solo convoy por ruta, y nunca dos por el mismo camino
          const trade = this.mode === 'comercio';
          if (!trade && (zc < 1.6 || rt.v < (zc >= 3 ? 3 : 5))) continue;
          const nv = 1;
          const speed = rt.sea ? 1.6 : 0.9;
          // las caravanas crecen con el valor y la antigüedad de la ruta
          const convoy = trade && zc >= 1.6 ? Math.min(2, 1 + Math.floor(rt.v / 6)) : 1;
          const road = s.land ? s.land.road : null;
          for (let q = 0; q < nv; q++) {
            const ph = (rt.key % 997) / 997 + q / nv;
            let u0 = ((tNow * speed / tr.len + ph) % 2 + 2) % 2;
            const back = u0 > 1; if (back) u0 = 2 - u0;
            const f = back ? s.factions[s.cities[rt.b].faction] : fa;
            for (let m = 0; m < convoy; m++) {
              const u = clamp(u0 + (back ? 1 : -1) * m * (rt.sea ? 1.4 : 0.75) / tr.len, 0, 1);
              const p = PX.trackPos(tr, u);
              const wx = p.x * T + T / 2, wy = p.y * T + T / 2;
              if (!vis(wx, wy, 16)) continue;
              const dir = (back ? -p.dx : p.dx) < 0;
              // nunca dos vehículos amontonados: si ya hay uno cerca, este no se dibuja
              const cell = trade ? 2.5 : 5, gx = Math.round(p.x / cell), gy = Math.round(p.y / cell), gk = gx * 4096 + gy;
              if (m === 0) { if (lanes.has(gk)) break; lanes.add(gk); }
              if (rt.river) { if (m < 1) drawSp(boatSprite('fish', 0, f.css, dir), wx, wy + Math.sin(tNow * 2 + ph * 6) * 0.3, bk * 0.7); continue; } // barcaza fluvial
              if (isWater(p.x, p.y)) { if (m < 1) drawSp(boatSprite('b', PX.boatTier(f.era), f.css, dir), wx, wy + Math.sin(tNow * 2.5 + ph * 6 + m) * 0.5, bk * (m ? 0.6 : 0.75)); continue; }
              const ti = Math.round(p.y) * s.w.W + Math.round(p.x), rl = road ? road[ti] : 0;
              const cst = s.cultures[f.culture].style;
              const kind = rl === 4 ? 'train' : f.era >= 8 ? 'truck' : (cst === 'oriental' || cst === 'estepario') && f.era >= 1 ? 'camel' : f.era <= 1 ? 'donkey' : f.era <= 3 ? 'ox' : f.era <= 5 ? 'wagon' : 'coach';
              if (kind === 'train' && m > 0) continue;
              drawSp(boatSprite(kind, ((tNow * 5 + m + ph * 7) | 0) % 2, f.css, dir), wx, wy, bk * 0.62);
            }
          }
        }
      }
      // expediciones de colonos
      for (const v of s.voyages) {
        const f = s.factions[v.f];
        const u = clamp((simTime - v.depart) / Math.max(1, v.arrive - v.depart), 0, 1);
        const p = PX.trackPos(v.track, u);
        const wx = p.x * T + T / 2, wy = p.y * T + T / 2;
        if (!vis(wx, wy, 20)) continue;
        const kk = bk * 0.95;
        if (isWater(p.x, p.y)) drawSp(boatSprite('b', PX.boatTier(f.era), f.css, p.dx < 0), wx, wy + Math.sin(tNow * 2.5 + v.id) * 0.5, kk);
        else drawSp(boatSprite(f.era <= 3 ? 'ox' : 'wagon', ((tNow * 5) | 0) % 2, f.css, p.dx < 0), wx, wy, kk * 0.75);
        if (zc >= 1.2) { ctx.fillStyle = 'rgba(255,240,200,0.9)'; ctx.fillRect(wx - 0.5 * kk, wy - 12 * kk, 1 * kk, 1 * kk); }
      }
      if (this.detail !== 'fast' && zc >= 1.1) this.drawPassages?.(ctx, simTime, vis, k);
      } // fin del presente
      // monasterios
      if (s.sites && zc >= 0.6) for (const m of s.sites) {
        if (past && m.y0 > past.y) continue;
        const wx = m.x * T + T / 2, wy = m.y * T + T / 2;
        if (!vis(wx, wy, 20)) continue;
        const kk = Math.min(k, 1.3);
        const X = Math.round(wx - 4 * kk), Y = Math.round(wy - 8 * kk);
        const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(X + x * kk, Y + y * kk, w * kk, h * kk); };
        if (m.alive) {
          px(0, 4, 8, 5, '#2a2018'); px(1, 4, 6, 4, '#d8cfb8'); px(1, 3, 6, 1, '#8a3a2a'); px(2, 2, 4, 1, '#8a3a2a');
          px(5, 0, 2, 4, '#c8bfa8'); px(5, -1, 2, 1, '#8a3a2a'); px(5, -3, 2, 1, '#f1e6c0'); px(5.5, -4, 1, 3, '#f1e6c0');
          px(3, 6, 2, 2, '#3a2a1a'); px(2, 5, 1, 1, '#f1c94b');
        } else { px(0, 6, 8, 3, '#2a2018'); px(1, 5, 2, 3, '#8a8270'); px(5, 3, 2, 5, '#8a8270'); }
      }
      // ciudades
      const cityDraw = [];
      const pY = past ? past.y : 0;
      if (past?.urban && !past._urban) Object.defineProperty(past, '_urban', { value: new Map(past.urban.map(row => [row.id, row])), configurable: true });
      const urban = past?._urban;
      const ownerOf = c => past && !urban ? past._keys[c.i] : c.faction;
      for (const c of s.cities) {
        if (urban && !urban.has(c.id)) continue;
        if (!urban && (past ? !(c.founded <= pY && (c.alive || (c.destroyed || 0) > pY)) : !c.alive)) continue;
        const wx = c.x * T + T / 2, wy = c.y * T + T / 2;
        if (!vis(wx, wy, 40)) continue;
        const snapshot = urban?.get(c.id);
        cityDraw.push(snapshot ? { ...c, ...snapshot, wonders: [], urban: null } : c);
      }
      cityDraw.sort((a, b) => a.y - b.y);
      for (const c of cityDraw) {
        const f = s.factions[ownerOf(c)];
        if (!f) continue;
        const isCap = urban ? c.capital : f.capital === c.id;
        if (!isCap && ((zc < 0.75 && c.level < 2) || (zc < 0.5 && c.level < 3) || (zc < 0.32 && c.level < 4))) { // vista lejana: aldeas como puntos, o nada
          if (zc < 0.45 && c.level < 2) continue;
          ctx.fillStyle = '#1b140f'; ctx.fillRect(c.x * T + 2, c.y * T + 2, 4, 4);
          ctx.fillStyle = c.level >= 3 ? '#f4eee0' : '#b8ae9a'; ctx.fillRect(c.x * T + 3, c.y * T + 3, 2, 2);
          continue;
        }
        // los rascacielos, solo en las grandes; los pueblos siguen siendo pueblos
        let st = PX.ERAS[urban ? c.era : f.era].style;
        if (st >= 6 && c.level <= 2) st = 5;
        if (st === 5 && c.level <= 1) st = 4;
        const style = s.cultures[c.culture]?.style;
        const sp = this.detail !== 'fast' && zc >= 0.85 && PX.RenaissanceAtlas
          ? PX.RenaissanceAtlas.city(st, c.level, c.id % 3, style)
          : this.sprite(st, c.level, c.id % 3, style);
        const w = sp.width * k, h = sp.height * k;
        const wx = c.x * T + T / 2 - w / 2, wy = c.y * T + T / 2 - h + 3 * k;
        ctx.drawImage(sp, wx, wy, w, h);
        if (!past && this.detail !== 'fast' && zc >= (this.detail === 'full' ? 1.05 : 1.4)) this.drawCityDetails?.(ctx, c, f, k);
        // estandarte
        const fx = wx + w - 2 * k, fy = wy - (isCap ? 5 : 3) * k;
        ctx.fillStyle = '#2a2018'; ctx.fillRect(fx, fy, 0.7 * k, (isCap ? 6 : 4) * k);
        ctx.fillStyle = f.css; ctx.fillRect(fx + 0.7 * k, fy, (isCap ? 4 : 3) * k, (isCap ? 3 : 2) * k);
        if (isCap) { ctx.fillStyle = '#f1c94b'; ctx.fillRect(fx - 0.3 * k, fy - 1 * k, 1.3 * k, 1 * k); }
        if (c.wonders.length) { ctx.fillStyle = '#f1c94b'; ctx.fillRect(wx - 1 * k, wy + 1 * k, 2 * k, 2 * k); ctx.fillStyle = '#fff6c2'; ctx.fillRect(wx - 0.5 * k, wy + 1.5 * k, 1 * k, 1 * k); }
        if (zc >= 0.9 && c.wonders.length) { // grandes obras alrededor de la ciudad, en tierra firme
          let q = 0;
          for (const [ddx, ddy] of WOFF) {
            if (q >= c.wonders.length || q >= 5) break;
            const tx = c.x + ddx, ty = c.y + ddy;
            if (isWater(tx, ty)) continue;
            drawSp(wonderSprite(wonderKind(c.wonders[q].n)), tx * T + T / 2, ty * T + T / 2 + 3, Math.min(k, 1.2) * 0.85);
            q++;
          }
        }
        if (f.era >= 7 && c.level >= 3 && zc >= 0.7 && c.urban) for (let q = 0; q < Math.min(3, c.urban.length); q++) {
          const t2 = c.urban[c.urban.length - 1 - q], tx = (t2 % s.w.W) * T + 5, ty = ((t2 / s.w.W) | 0) * T + 2;
          for (let pq = 0; pq < 3; pq++) {
            const ph = (tNow * 0.45 + pq / 3 + c.id * 0.13 + q * 0.29) % 1;
            ctx.globalAlpha = (1 - ph) * (f.era >= 8 ? 0.35 : 0.7);
            ctx.fillStyle = ph < 0.2 ? '#6a6a6a' : '#bdbdbd';
            const sz = 1 + ph * 2.5;
            ctx.fillRect(tx + ph * 4 - sz / 2, ty - ph * 10 - sz / 2, sz, sz);
          }
          ctx.globalAlpha = 1;
        }
        if (c.plague > 0) { const a = 0.5 + 0.5 * Math.sin(now / 200); ctx.fillStyle = `rgba(120,220,80,${a})`; ctx.fillRect(wx + w / 2 - 1.5 * k, wy - 4 * k, 3 * k, 3 * k); ctx.fillStyle = '#1b2a10'; ctx.fillRect(wx + w / 2 - 0.5 * k, wy - 3.5 * k, 1 * k, 1 * k); }
        if (this.sel && this.sel.k === 'c' && this.sel.id === c.id) {
          const pulse = 1 + Math.sin(now / 180) * 0.5;
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1 * k;
          ctx.strokeRect(wx - (2 + pulse) * k, wy - (2 + pulse) * k, w + (4 + 2 * pulse) * k, h + (4 + 2 * pulse) * k);
        }
      }
      // ejércitos
      if (!past) for (const a of s.armies) {
        const t = clamp((simTime - a.depart) / Math.max(1, a.arrive - a.depart), 0, 1);
        const tr = a.track || { xs: [a.sx, a.tx], ys: [a.sy, a.ty], cum: [0, Math.hypot(a.tx - a.sx, a.ty - a.sy) || 1], len: Math.hypot(a.tx - a.sx, a.ty - a.sy) || 1 };
        const p = PX.trackPos(tr, t);
        const wx = p.x * T + T / 2, wy = p.y * T + T / 2;
        if (!vis(wx, wy, 20)) continue;
        const f = s.factions[a.f];
        const kk = k * 1.1;
        // camino restante
        ctx.strokeStyle = f.css; ctx.globalAlpha = 0.5; ctx.lineWidth = 0.8 * kk; ctx.setLineDash([2 * kk, 2 * kk]);
        ctx.beginPath(); ctx.moveTo(wx, wy);
        const dist = t * tr.len;
        for (let q = 1; q < tr.xs.length; q++) if (tr.cum[q] > dist) ctx.lineTo(tr.xs[q] * T + T / 2, tr.ys[q] * T + T / 2);
        ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha = 1;
        if (a.sea && isWater(p.x, p.y)) {
          const tier = PX.boatTier(a.era ?? f.era);
          const sp = this.detail !== 'fast' && PX.RenaissanceAtlas
            ? PX.RenaissanceAtlas.fleet(tier, f.css, p.dx < 0) : boatSprite('b', tier, f.css, p.dx < 0);
          drawSp(sp, wx, wy + Math.sin(tNow * 2.5 + a.id) * 0.5, Math.max(1, kk * 0.9));
          if (s.humanAge) {
            const trail = Math.atan2(-p.dy, -p.dx);
            const sideX = -Math.sin(trail), sideY = Math.cos(trail);
            for (const side of [1, -1]) {
              const dx = (Math.cos(trail) * 10 + sideX * side * 6) * kk;
              const dy = (Math.sin(trail) * 10 + sideY * side * 6) * kk;
              if (!isWater(p.x + dx / T, p.y + dy / T)) continue;
              drawSp(sp, wx + dx, wy + dy, Math.max(1, kk * 0.75));
              break;
            }
          } else drawSp(sp, wx + 5 * kk, wy + 3 * kk, Math.max(1, kk * 0.75));
        } else {
          // la columna: de uno a cinco soldados según su fuerza, con el estandarte delante
          const nS = this.detail === 'fast' ? 1 : a.siege ? 3 : clamp(Math.round(Math.sqrt(a.str) / 2.2), 1, 5);
          const back = Math.atan2(-(p.dy || 0), -(p.dx || 1));
          for (let q = nS - 1; q >= 0; q--) {
            const sx = wx + Math.cos(back) * q * 3.2 * kk + (q % 2 ? 1.2 : -1.2) * kk, sy = wy + Math.sin(back) * q * 2.4 * kk + Math.abs(Math.sin(tNow * 8 + q + a.id)) * -0.6 * kk;
            if (this.detail !== 'fast' && PX.RenaissanceAtlas) {
              const soldier = PX.RenaissanceAtlas.army(a.era ?? f.era, f.css, p.dx < 0);
              drawSp(soldier, sx, sy, kk * 0.76);
              continue;
            }
            ctx.fillStyle = '#1b140f'; ctx.fillRect(sx - 2.5 * kk, sy - 5.5 * kk, 5 * kk, 8 * kk);
            ctx.fillStyle = '#e9c39a'; ctx.fillRect(sx - 1.5 * kk, sy - 4.5 * kk, 2 * kk, 2 * kk);
            ctx.fillStyle = f.css; ctx.fillRect(sx - 2 * kk, sy - 2.5 * kk, 3 * kk, 3 * kk);
            ctx.fillStyle = '#4a3420'; ctx.fillRect(sx - 1.5 * kk, sy + 0.5 * kk, 1 * kk, 1.5 * kk); ctx.fillRect(sx, sy + 0.5 * kk, 1 * kk, 1.5 * kk);
            ctx.fillStyle = '#c9c9c9'; ctx.fillRect(sx + 1.5 * kk, sy - 7 * kk, 0.8 * kk, 8.5 * kk);
            ctx.fillStyle = '#e8e8e8'; ctx.fillRect(sx + 1.2 * kk, sy - 8 * kk, 1.4 * kk, 1.2 * kk);
          }
          ctx.fillStyle = '#2a2018'; ctx.fillRect(wx - 3.2 * kk, wy - 11 * kk, 0.7 * kk, 10 * kk);
          ctx.fillStyle = f.css; ctx.fillRect(wx - 2.5 * kk, wy - 11 * kk + Math.sin(tNow * 5 + a.id) * 0.5, 3.5 * kk, 2.4 * kk);
          ctx.fillStyle = '#000'; ctx.globalAlpha = 0.5; ctx.fillRect(wx - 2.5 * kk, wy - 8.6 * kk, 3.5 * kk, 0.4 * kk); ctx.globalAlpha = 1;
        }
      }
      // batallas
      if (!past) for (const e of s.fx) {
        const wx = e.cx * T + T / 2, wy = e.cy * T;
        if (!vis(wx, wy, 20)) continue;
        const age = simTime - e.yr; if (age > 1.5) continue;
        const kk = k * (1.2 + Math.sin(now / 120) * 0.15);
        ctx.globalAlpha = clamp(1.5 - age, 0, 1);
        ctx.fillStyle = e.t === 'win' ? '#ffcf40' : '#d84a3a';
        for (let i = -3; i <= 3; i++) { ctx.fillRect(wx + i * kk, wy + i * kk - 6 * kk, kk, kk); ctx.fillRect(wx - i * kk, wy + i * kk - 6 * kk, kk, kk); }
        ctx.globalAlpha = 1;
      }

      if (!past && this.drawLife) this.drawLife(ctx, { zc, vis, tNow, simTime, isWater, drawSp, cities: cityDraw });
      // etiquetas en espacio de pantalla
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const toS = (wx, wy) => [(wx - this.cam.x) * zc + cw / 2, (wy - this.cam.y) * zc + chh / 2];
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
      this._placed = [];
      if (zc < 2.2) {
        const sorted = this.labels.slice().sort((a, b) => b.size - a.size);
        const placed = [];
        const maxL = zc < 0.7 ? 7 : zc < 1.1 ? 14 : 99; // alejado: sólo los grandes
        this._placed = placed;
        let nl = 0;
        for (const L of sorted) {
          if (nl >= maxL) break;
          const fs = clamp(Math.sqrt(L.size) * T * zc * 0.2, 11, 30);
          if (fs < 11.5 && L.size < 30) continue;
          const [sx, sy] = toS(L.x, L.y);
          if (sx < -100 || sy < -40 || sx > cw + 100 || sy > chh + 40) continue;
          ctx.font = `${Math.round(fs)}px "VT323", monospace`;
          const tw = ctx.measureText(L.n.toUpperCase()).width;
          const fs2 = Math.max(10, Math.round(fs * 0.5));
          const box = { x0: sx - tw / 2, x1: sx + tw / 2, y0: sy - fs / 2, y1: sy + fs / 2 + (L.sub ? fs2 : 0) };
          if (placed.some(p => !(box.x1 < p.x0 || box.x0 > p.x1 || box.y1 < p.y0 || box.y0 > p.y1))) continue;
          placed.push(box); nl++;
          ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(10,8,6,0.85)'; ctx.strokeText(L.n.toUpperCase(), sx, sy);
          ctx.fillStyle = rgbCss(shade(L.col, 1.45)); ctx.fillText(L.n.toUpperCase(), sx, sy);
          if (L.sub && fs >= 13) {
            ctx.font = `${fs2}px "VT323", monospace`; ctx.lineWidth = 3;
            ctx.strokeText(L.sub.toUpperCase(), sx, sy + fs * 0.5 + fs2 * 0.45);
            ctx.fillStyle = 'rgba(235,228,210,0.85)'; ctx.fillText(L.sub.toUpperCase(), sx, sy + fs * 0.5 + fs2 * 0.45);
          }
        }
      }
      // nombres geográficos: mares y océanos sobre el agua; montes, ríos y regiones en el terreno o de cerca
      if (s.geo && zc < 3) {
        const terr = this.mode === 'terreno';
        const placedG = this._placed; // no tapar los nombres de los reinos
        for (const g of s.geo) {
          if (!g.name) continue;
          const water = g.k === 'oceano' || g.k === 'mar' || g.k === 'golfo' || g.k === 'lago';
          if (g.k === 'tierra' || g.k === 'isla') { if (!terr || g.size < 30) continue; }
          else if (!water && !terr && zc < 1.1) continue;
          if (g.k === 'lago' && zc < 0.9) continue;
          if (zc < 0.8 && water && g.k !== 'oceano' && g.size < 400) continue; // alejado: sólo los mares grandes
          if (g.k === 'rio' && zc < (terr ? 0.7 : 1.3)) continue;
          const fs = g.k === 'oceano' ? 17 : g.k === 'mar' ? 15 : g.k === 'tierra' ? 18 : 13;
          const [sx, sy] = toS((g.x + 0.5) * T, (g.y + 0.5) * T);
          if (sx < -80 || sy < -20 || sx > cw + 80 || sy > chh + 20) continue;
          ctx.font = `italic ${fs}px "VT323", monospace`;
          const tw = ctx.measureText(g.name).width;
          const box = { x0: sx - tw / 2 - 4, x1: sx + tw / 2 + 4, y0: sy - fs / 2, y1: sy + fs / 2 };
          if (placedG.some(p => !(box.x1 < p.x0 || box.x0 > p.x1 || box.y1 < p.y0 || box.y0 > p.y1))) continue;
          placedG.push(box);
          ctx.lineWidth = 3; ctx.strokeStyle = water ? 'rgba(8,20,45,0.8)' : 'rgba(20,14,8,0.75)'; ctx.strokeText(g.name, sx, sy);
          ctx.fillStyle = water ? 'rgba(170,215,240,0.85)' : g.k === 'rio' ? 'rgba(150,205,240,0.9)' : g.k === 'monte' ? 'rgba(230,225,215,0.9)' : 'rgba(235,220,170,0.85)';
          ctx.fillText(g.name, sx, sy);
        }
      }
      if (zc >= 0.7) {
        // jerarquía: de lejos solo las metrópolis y las capitales grandes; nunca tapan el nombre de un reino
        ctx.font = `${zc >= 2.5 ? 16 : zc < 1.1 ? 13 : 14}px "VT323", monospace`;
        const placedC = this._placed;
        const order = cityDraw.slice().sort((a, b) => b.level - a.level || b.pop - a.pop);
        for (const c of order) {
          const f = s.factions[ownerOf(c)];
          if (!f) continue;
          const isCap = urban ? c.capital : f.capital === c.id;
          if (zc < 1.1 && !(c.level >= 5 || (isCap && c.level >= 4))) continue;
          if (zc < 2.4 && !isCap && c.level < 3) continue;
          if (zc < 1.6 && !isCap && c.level < 5) continue;
          const [sx, sy] = toS(c.x * T + T / 2, c.y * T + T + 4 * k);
          const label = (isCap ? '★ ' : '') + c.name;
          if (s.humanAge) {
            const at = this.placeMapLabel(ctx, label, sx, sy + 4, sy - 25);
            if (!at) continue;
            ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,6,0.9)'; ctx.strokeText(label, ...at);
            ctx.fillStyle = isCap ? '#ffe9a8' : '#f4eee0'; ctx.fillText(label, ...at);
            continue;
          }
          const tw = ctx.measureText(label).width, box = { x0: sx - tw / 2, x1: sx + tw / 2, y0: sy - 4, y1: sy + 12 };
          if (placedC.some(p => !(box.x1 < p.x0 || box.x0 > p.x1 || box.y1 < p.y0 || box.y0 > p.y1))) continue;
          placedC.push(box);
          ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,6,0.9)'; ctx.strokeText(label, sx, sy + 4);
          ctx.fillStyle = isCap ? '#ffe9a8' : '#f4eee0'; ctx.fillText(label, sx, sy + 4);
        }
      }
      if (!past && this.drawLifeLabels) this.drawLifeLabels(ctx, toS, zc);
      if (!past && this.workPresence?.world === s) {
        ctx.save(); ctx.setTransform(z, 0, 0, z, ox, oy);
        this.drawGreatWork?.(ctx, zc);
        ctx.restore();
      }
      if (!past && this.institutionPresence?.world === s) {
        ctx.save();
        ctx.setTransform(z, 0, 0, z, ox, oy);
        this.drawInstitutionPresence?.(ctx, k / Math.max(1, zc));
        ctx.restore();
      }
      // casilla bajo el ratón
      if (this.hover) {
        const [sx, sy] = toS(this.hover.x * T, this.hover.y * T);
        ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 1;
        ctx.strokeRect(Math.round(sx) + 0.5, Math.round(sy) + 0.5, T * zc, T * zc);
      }
    }
  }

  PX.T = T;
  PX.boatSprite = boatSprite;
  PX.Renderer = Renderer;
})();
