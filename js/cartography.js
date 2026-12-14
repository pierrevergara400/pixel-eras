// Fase 14 · el mapa antiguo.
// El mundo se presenta como una carta: el mar se funde en bruma en los bordes, un marco con escala graduada,
// una rosa de los vientos y una cartela con el nombre del mundo; monstruos marinos en los mares que nadie ha cartografiado,
// y destellos que se mueven sobre el agua.
(function () {
  'use strict';
  const R = PX.Renderer.prototype, B = PX.B, T = 8;
  const { hash2 } = PX;
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

  // ───────── rosa de los vientos (pixel art, 33×33)
  let ROSE = null;
  function rose() {
    if (ROSE) return ROSE;
    const N = 41, c = mk(N, N), g = c.getContext('2d'), m = 20;
    const px = (x, y, col) => { g.fillStyle = col; g.fillRect(x, y, 1, 1); };
    // anillo
    for (let a = 0; a < 360; a += 2) { const r = a * Math.PI / 180; px(Math.round(m + Math.cos(r) * 13), Math.round(m + Math.sin(r) * 13), a % 30 < 4 ? '#f1c94b' : '#2a2016'); px(Math.round(m + Math.cos(r) * 14), Math.round(m + Math.sin(r) * 14), '#e9dcb8'); }
    // puntas: 8 rumbos, las 4 principales largas
    const point = (ang, len, w, light, dark) => {
      const ca = Math.cos(ang), sa = Math.sin(ang);
      for (let t = 0; t <= len; t++) {
        const half = Math.max(0, Math.round(w * (1 - t / len)));
        for (let k = -half; k <= half; k++) {
          const x = Math.round(m + ca * t - sa * k), y = Math.round(m + sa * t + ca * k);
          px(x, y, k <= 0 ? light : dark);
        }
      }
    };
    for (let i = 0; i < 4; i++) point(Math.PI / 4 + i * Math.PI / 2, 10, 2, '#cbb991', '#6a5a40');
    for (let i = 0; i < 4; i++) point(-Math.PI / 2 + i * Math.PI / 2, 19, 3, i === 0 ? '#e0483a' : '#efe6cc', i === 0 ? '#8a2018' : '#3a2e20');
    g.fillStyle = '#f1c94b'; g.fillRect(m - 1, m - 1, 3, 3); px(m, m, '#2a2016');
    ROSE = c; return c;
  }

  // ───────── monstruos marinos (5 modelos de mascarilla)
  const MON = {
    serpiente: ['.......gg.', '......gGGg', '.g...gG.Gg', 'gGg..gG...', 'G.Gg.gG...', '..GggG....', '...GG.....'],
    ballena: ['.....w....', '....w.w...', '..bbbbbb..', '.bBBBBBBb.', 'bBBeBBBBBb', 'bBBBBBBBbb', '.bbbbbbb.b'],
    kraken: ['.r...r...r', 'rR..rR..rR', 'R.r.R.r.R.', '.RrRRRrR..', '..RRRRR...', '..ReRRe...', '...RRR....'],
    pez: ['....ff....', '..fFFFf..f', '.fFeFFFffF', 'fFFFFFFFF.', '.fFFFFFffF', '..fFFFf..f', '....ff....'],
  };
  const MCOL = { g: '#2f6a4a', G: '#4f9a6a', w: '#bfe4ff', b: '#2a3a5a', B: '#4a5f88', e: '#f1c94b', r: '#7a2a3a', R: '#b04a5a', f: '#6a4a8a', F: '#9a7ac0' };
  const monCache = new Map();
  function monster(k, flip) {
    const key = k + (flip ? 'f' : ''); let c = monCache.get(key); if (c) return c;
    const rows = MON[k], W = rows[0].length, H = rows.length;
    c = mk(W + 2, H + 2); const g = c.getContext('2d');
    const at = (i, j) => (i < 0 || j < 0 || i >= W || j >= H ? '.' : rows[j][flip ? W - 1 - i : i]);
    for (let j = -1; j <= H; j++) for (let i = -1; i <= W; i++) {
      const ch = at(i, j);
      if (ch !== '.') { g.fillStyle = MCOL[ch]; g.fillRect(i + 1, j + 1, 1, 1); }
      else if ([[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => at(i + a, j + b) !== '.')) { g.fillStyle = 'rgba(16,20,30,0.75)'; g.fillRect(i + 1, j + 1, 1, 1); }
    }
    monCache.set(key, c); return c;
  }

  // ───────── preparación al cargar un mundo
  function prepare(r) {
    const s = r.sim, w = s.w, W = w.W, H = w.H, bio = w.biome;
    const water = (x, y) => x < 0 || y < 0 || x >= W || y >= H || bio[y * W + x] <= B.LAKE && bio[y * W + x] !== B.LAKE;
    // distancia a tierra (aprox.) para colocar monstruos y la rosa en mar abierto
    const dist = new Uint8Array(W * H).fill(255);
    const q = [];
    for (let i = 0; i < W * H; i++) if (bio[i] > B.LAKE) { dist[i] = 0; q.push(i); }
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % W, y = (i / W) | 0, d = dist[i] + 1; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= H) continue; const j = yy * W + xx; if (dist[j] > d) { dist[j] = d; q.push(j); } } }
    // rosa de los vientos: la esquina con más mar abierto
    const corners = [[0.12, 0.14], [0.88, 0.14], [0.12, 0.86], [0.88, 0.86]].map(([fx, fy]) => { const x = Math.round(W * fx), y = Math.round(H * fy); return { x, y, d: dist[y * W + x] }; });
    corners.sort((a, b) => b.d - a.d);
    r.carto = { dist, rose: corners[0].d >= 5 ? corners[0] : null, mons: [], glints: [] };
    // monstruos: en lo más hondo, lejos unos de otros
    const kinds = Object.keys(MON), cand = [];
    for (let y = 10; y < H - 10; y += 2) for (let x = 10; x < W - 10; x += 2) { const d = dist[y * W + x]; if (d >= 7 && d < 255) cand.push({ x, y, d }); }
    cand.sort((a, b) => b.d - a.d || hash2(a.x, a.y, 5) - hash2(b.x, b.y, 5));
    for (const c of cand) {
      if (r.carto.mons.length >= 5) break;
      if (r.carto.rose && Math.hypot(c.x - r.carto.rose.x, c.y - r.carto.rose.y) < 10) continue;
      if (r.carto.mons.some(m => Math.hypot(m.x - c.x, m.y - c.y) < 32)) continue;
      r.carto.mons.push({ x: c.x, y: c.y, k: kinds[(c.x * 7 + c.y * 3) % kinds.length], flip: (c.x + c.y) % 2 === 0, ph: hash2(c.x, c.y, 9) * 6.28 });
    }
    // bruma precalculada por casilla: crece hacia el borde y se aparta de la costa
    {
      const fc = mk(W, H), fg = fc.getContext('2d'), im = fg.createImageData(W, H), dd = im.data;
      const F = Math.max(6, Math.min(W, H) * 0.07);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (bio[i] > B.LAKE) continue;
        const e = Math.min(x, y, W - 1 - x, H - 1 - y);
        let a = Math.max(0, 1 - e / F); a = a * a * 0.5;
        a *= Math.min(1, Math.max(0, (dist[i] - 2) / 4)); // a 2 casillas de tierra no hay bruma
        if (a <= 0) continue;
        const o = i * 4; dd[o] = 70; dd[o + 1] = 92; dd[o + 2] = 112; dd[o + 3] = Math.round(a * 255);
      }
      fg.putImageData(im, 0, 0);
      r.carto.fog = fc;
    }
    // destellos: una muestra fija de casillas de mar
    for (let i = 0; i < W * H; i++) if (water(i % W, (i / W) | 0) && hash2(i % W, (i / W) | 0, 77) < 0.16) r.carto.glints.push(i);
    const G = r.carto.glints, n = G.length;
    r.carto.gx = new Int16Array(n); r.carto.gy = new Int16Array(n); r.carto.gph = new Float32Array(n); r.carto.gsp = new Float32Array(n); r.carto.gdx = new Float32Array(n); r.carto.goy = new Uint8Array(n);
    for (let k = 0; k < n; k++) { const x = G[k] % W, y = (G[k] / W) | 0; r.carto.gx[k] = x; r.carto.gy[k] = y; r.carto.gph[k] = hash2(x, y, 31) * 6.283; r.carto.gsp[k] = 0.7 + hash2(x, y, 32) * 0.8; r.carto.gdx[k] = hash2(x, y, 33) * 8; r.carto.goy[k] = (hash2(x, y, 34) * 7) | 0; }
  }

  // el encuadre inicial deja ver el marco
  const _fit = R.fit;
  R.fit = function () { _fit.call(this); if (this.sim) { this.cam.z *= 0.93; this.minZ = this.cam.z * 0.7; } };
  const _attach = R.attach;
  R.attach = function (sim) {
    _attach.call(this, sim);
    this.backdrop = '#14100c';
    prepare(this);
  };

  // ───────── bajo las fronteras: agua viva, bruma de los bordes, rosa y monstruos
  R.underlay = function (ctx, now, past) {
    const s = this.sim; if (!s || !this.carto) return;
    const w = s.w, W = w.W, H = w.H, PW = W * T, PH = H * T, zc = this.cam.z, C = this.carto;
    const t = now / 1000;
    const cw = this.cv.clientWidth, ch = this.cv.clientHeight;
    const v0 = this.screenToWorld(0, 0), v1 = this.screenToWorld(cw, ch);
    // destellos que derivan con el viento
    if (zc >= 0.7) {
      const x0 = Math.floor(v0.x / T) - 1, x1 = Math.ceil(v1.x / T) + 1, y0 = Math.floor(v0.y / T) - 1, y1 = Math.ceil(v1.y / T) + 1;
      ctx.fillStyle = 'rgba(220,240,255,0.55)';
      const step = zc < 1.2 ? 3 : 1;
      const GX = C.gx, GY = C.gy;
      for (let n = 0; n < GX.length; n += step) {
        const x = GX[n], y = GY[n];
        if (x < x0 || x > x1 || y < y0 || y > y1) continue;
        const b = Math.sin(t * C.gsp[n] + C.gph[n]);
        if (b < 0.55) continue;
        const dx = ((t * 1.5 + C.gdx[n]) % 8) | 0;
        ctx.fillRect(x * T + dx - 1, y * T + C.goy[n], b > 0.85 ? 3 : 2, 1);
      }
      // espuma que respira en la orilla (muestra)
    }
    // rosa de los vientos
    if (C.rose) {
      const sp = rose(), sz = sp.width * Math.max(1.2, 2.4 / zc);
      ctx.globalAlpha = zc > 3 ? 0.35 : 0.85;
      ctx.drawImage(sp, C.rose.x * T - sz / 2, C.rose.y * T - sz / 2, sz, sz);
      ctx.globalAlpha = 1;
    }
    // monstruos: solo en los mapas de antes de la cartografía moderna, y de lejos
    const era = s.leadingEra ? s.leadingEra() : 0;
    const mA = era >= 7 ? 0 : era === 6 ? 0.45 : 0.9;
    if (mA > 0 && zc < 3.2) {
      ctx.globalAlpha = mA * Math.min(1, (3.2 - zc) / 1.2);
      const kk = Math.max(2, 2.6 / zc);
      for (const m of C.mons) {
        const sp = monster(m.k, m.flip);
        const bob = Math.sin(t * 0.9 + m.ph) * 1.2;
        ctx.drawImage(sp, m.x * T - sp.width * kk / 2, m.y * T - sp.height * kk / 2 + bob, sp.width * kk, sp.height * kk);
        // estela
        ctx.fillStyle = 'rgba(220,240,255,0.35)';
        ctx.fillRect(m.x * T + (m.flip ? sp.width * kk / 2 : -sp.width * kk / 2 - 3), m.y * T + sp.height * kk / 2 - 1 + bob, 3, 1);
      }
      ctx.globalAlpha = 1;
    }
    // bruma: el mar se pierde hacia los bordes, leve y nunca sobre la tierra ni junto a la costa
    if (C.fog) { ctx.imageSmoothingEnabled = true; ctx.drawImage(C.fog, 0, 0, PW, PH); ctx.imageSmoothingEnabled = false; }
  };

  // ───────── marco y cartela, por encima de todo pero fuera del mapa
  const _draw = R.draw;
  R.draw = function (simTime, now) {
    _draw.call(this, simTime, now);
    const s = this.sim; if (!s || !this.carto) return;
    const ctx = this.ctx, cv = this.cv, dpr = this.dpr, z = this.cam.z * dpr;
    const ox = cv.width / 2 - this.cam.x * z, oy = cv.height / 2 - this.cam.y * z;
    ctx.setTransform(z, 0, 0, z, ox, oy);
    ctx.imageSmoothingEnabled = false;
    const PW = s.w.W * T, PH = s.w.H * T;
    const u = Math.max(1, 1.2 / this.cam.z); // grosor mínimo visible en pantalla
    const B1 = 6 * u, B2 = 3 * u;
    // marco de madera y pergamino
    ctx.fillStyle = '#2a1e14'; ctx.fillRect(-B1 - B2 - 2 * u, -B1 - B2 - 2 * u, PW + 2 * (B1 + B2 + 2 * u), B1 + B2 + 2 * u);
    ctx.fillRect(-B1 - B2 - 2 * u, PH, PW + 2 * (B1 + B2 + 2 * u), B1 + B2 + 2 * u);
    ctx.fillRect(-B1 - B2 - 2 * u, 0, B1 + B2 + 2 * u, PH); ctx.fillRect(PW, 0, B1 + B2 + 2 * u, PH);
    // banda graduada (escala de grados): alterna oscuro y pergamino
    const seg = T * 4;
    for (let x = 0; x < PW; x += seg) {
      const on = (x / seg) % 2 === 0;
      ctx.fillStyle = on ? '#e9dcb8' : '#1a120c';
      ctx.fillRect(x, -B2, Math.min(seg, PW - x), B2); ctx.fillRect(x, PH, Math.min(seg, PW - x), B2);
    }
    for (let y = 0; y < PH; y += seg) {
      const on = (y / seg) % 2 === 0;
      ctx.fillStyle = on ? '#e9dcb8' : '#1a120c';
      ctx.fillRect(-B2, y, B2, Math.min(seg, PH - y)); ctx.fillRect(PW, y, B2, Math.min(seg, PH - y));
    }
    // filetes dorados
    ctx.fillStyle = '#c9a23a';
    ctx.fillRect(-B2 - u, -B2 - u, PW + 2 * (B2 + u), u); ctx.fillRect(-B2 - u, PH + B2, PW + 2 * (B2 + u), u);
    ctx.fillRect(-B2 - u, -B2, u, PH + 2 * B2); ctx.fillRect(PW + B2, -B2, u, PH + 2 * B2);
    ctx.fillStyle = '#e9dcb8';
    ctx.fillRect(-B1 - B2 - u, -B1 - B2 - u, PW + 2 * (B1 + B2 + u), u); ctx.fillRect(-B1 - B2 - u, PH + B1 + B2, PW + 2 * (B1 + B2 + u), u);
    ctx.fillRect(-B1 - B2 - u, -B1 - B2 - u, u, PH + 2 * (B1 + B2 + u)); ctx.fillRect(PW + B1 + B2, -B1 - B2 - u, u, PH + 2 * (B1 + B2 + u));
    // esquinas: rombos dorados
    for (const [cx, cy] of [[-B2 - B1 / 2, -B2 - B1 / 2], [PW + B2 + B1 / 2, -B2 - B1 / 2], [-B2 - B1 / 2, PH + B2 + B1 / 2], [PW + B2 + B1 / 2, PH + B2 + B1 / 2]]) {
      ctx.fillStyle = '#c9a23a'; ctx.beginPath(); ctx.moveTo(cx, cy - B1 * 0.7); ctx.lineTo(cx + B1 * 0.7, cy); ctx.lineTo(cx, cy + B1 * 0.7); ctx.lineTo(cx - B1 * 0.7, cy); ctx.fill();
      ctx.fillStyle = '#e0483a'; ctx.fillRect(cx - u, cy - u, 2 * u, 2 * u);
    }
    // cartela con el nombre del mundo, abajo en el centro (solo de lejos)
    if (this.cam.z < 1.6) {
      const name = (s.worldName || 'El Mundo Conocido').toUpperCase();
      const era = PX.ERAS[s.leadingEra()].n;
      const fs = Math.max(9, 13 / this.cam.z);
      ctx.font = `${Math.round(fs)}px "VT323", monospace`;
      const tw = Math.max(ctx.measureText(name).width, ctx.measureText(`Año ${PX.fmtNum(s.year)} · ${era}`).width) + fs * 2;
      const th = fs * 2.4, cx = PW / 2, cy = PH + B1 + B2 - th * 0.35;
      ctx.fillStyle = '#2a1e14'; ctx.fillRect(cx - tw / 2 - u * 2, cy - th / 2 - u * 2, tw + u * 4, th + u * 4);
      ctx.fillStyle = '#e9dcb8'; ctx.fillRect(cx - tw / 2, cy - th / 2, tw, th);
      ctx.fillStyle = '#c9a23a'; ctx.fillRect(cx - tw / 2 + u, cy - th / 2 + u, tw - 2 * u, u); ctx.fillRect(cx - tw / 2 + u, cy + th / 2 - 2 * u, tw - 2 * u, u);
      // volutas a los lados
      for (const sx of [-1, 1]) { ctx.fillStyle = '#e9dcb8'; ctx.beginPath(); ctx.arc(cx + sx * (tw / 2 + th * 0.18), cy, th * 0.3, 0, 6.3); ctx.fill(); ctx.fillStyle = '#2a1e14'; ctx.beginPath(); ctx.arc(cx + sx * (tw / 2 + th * 0.18), cy, th * 0.13, 0, 6.3); ctx.fill(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#3a2414'; ctx.fillText(name, cx, cy - fs * 0.45);
      ctx.font = `${Math.round(fs * 0.8)}px "VT323", monospace`; ctx.fillStyle = '#6a4a2a';
      ctx.fillText(`Año ${PX.fmtNum(s.year)} · ${era}`, cx, cy + fs * 0.55);
      ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    }
  };

  // un nombre para el mundo, tomado del pueblo más antiguo o del primer gran reino
  const _step = PX.Sim.prototype.sagaStep;
  PX.Sim.prototype.sagaStep = function () {
    _step.call(this);
    if (!this.worldName && this.year >= 50) {
      const u = this.cultures && this.cultures[0];
      const base = u && u.name ? u.name : 'los Pueblos';
      const pre = ['Tierras de ', 'Orbe de ', 'Mundo de ', 'Carta de '][this.year % 4];
      this.worldName = pre + base.replace(/^(los|las|el|la) /i, '');
    }
  };
})();
