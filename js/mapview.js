// Fase 13 · F — mapa legible: colores que no se confunden entre vecinos, marcas de sucesos y siglos oscuros visibles.
(function () {
  const { hsl2rgb, rgbCss, clamp } = PX;
  const P = PX.Sim.prototype, R = PX.Renderer.prototype, U = PX.UI.prototype;
  const T = PX.T;

  // ───────── colores: paleta de candidatos y distancia perceptual sencilla (redmean)
  const CAND = [];
  for (let h = 0; h < 360; h += 12) for (const [sa, li] of [[0.68, 0.5], [0.55, 0.62], [0.72, 0.4]]) CAND.push(hsl2rgb(h, sa, li));
  const dist = (a, b) => { const rm = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2]; return Math.sqrt((2 + rm / 256) * dr * dr + 4 * dg * dg + (2 + (255 - rm) / 256) * db * db); };
  const CLASH = 125, GOOD = 165;
  PX.colorDist = dist;

  // Cada pocos años: si dos reinos vecinos tienen colores parecidos, el más pequeño cambia al más cercano a su color que no se confunda.
  P.recolorStep = function () {
    const W = this.w.W, H = this.w.H, own = this.cityOf;
    const rootOfCity = new Int32Array(this.cities.length).fill(-1);
    const size = new Map();
    for (const c of this.cities) {
      if (!c.alive) continue;
      const f = this.factions[c.faction]; if (!f || !f.alive) continue;
      const L = this.liegeOf ? this.liegeOf(f) : f;
      rootOfCity[c.id] = L.id; size.set(L.id, (size.get(L.id) || 0) + 1);
    }
    const adj = new Map();
    const link = (a, b) => { if (a === b || a < 0 || b < 0) return; let s = adj.get(a); if (!s) adj.set(a, s = new Set()); s.add(b); let t = adj.get(b); if (!t) adj.set(b, t = new Set()); t.add(a); };
    // vecinos a una y a dos casillas: un estrecho no separa colores en el mapa
    const ODX = [1, 2, 0, 0, 1, -1], ODY = [0, 0, 1, 2, 1, 1];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const o = own[y * W + x]; if (o < 0) continue;
      const a = rootOfCity[o]; if (a < 0) continue;
      for (let q = 0; q < 6; q++) {
        const xx = x + ODX[q], yy = y + ODY[q]; if (xx < 0 || xx >= W || yy >= H) continue;
        const o2 = own[yy * W + xx]; if (o2 < 0) continue;
        const b = rootOfCity[o2]; if (b !== a && b >= 0) link(a, b);
      }
    }
    const roots = [...size.keys()].sort((a, b) => size.get(b) - size.get(a) || a - b);
    const done = new Set();
    for (const id of roots) {
      const f = this.factions[id];
      const nb = [...(adj.get(id) || [])].filter(n => done.has(n)).map(n => this.factions[n].color);
      done.add(id);
      if (!nb.length) continue;
      const md = c => nb.reduce((m, b) => Math.min(m, dist(c, b)), 1e9);
      if (md(f.color) >= CLASH) continue;
      let best = null, bs = -1e9;
      for (const c of CAND) {
        const m = md(c);
        const sc = (m >= GOOD ? 1000 : m) - dist(c, f.color) * (m >= GOOD ? 1 : 0.05);
        if (sc > bs) { bs = sc; best = c; }
      }
      if (best) { f.color = best.slice(); f.css = rgbCss(f.color); f.recolored = this.year; }
    }
    this.vassalColors();
  };

  // Los vasallos llevan la paleta de su señor: el mismo tono, más claro u oscuro, algo desplazado.
  const rgb2hsl = c => {
    const r = c[0] / 255, g = c[1] / 255, b = c[2] / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
    if (mx === mn) return [0, 0, l];
    const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    const h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, s, l];
  };
  PX.rgb2hsl = rgb2hsl;
  const VAR = [[0, -0.13, 0.95], [10, 0.12, 0.85], [-10, -0.2, 1], [18, 0.18, 0.75], [-18, 0.06, 0.7], [26, -0.08, 0.9], [-26, 0.2, 0.8], [6, -0.26, 1]];
  P.vassalColors = function () {
    const by = new Map();
    for (const f of this.factions) {
      if (!f.alive || f.overlord < 0) continue;
      const L = this.liegeOf(f); if (L === f) continue;
      let a = by.get(L.id); if (!a) by.set(L.id, a = []); a.push(f);
    }
    for (const [lid, vs] of by) {
      const L = this.factions[lid], [h, sa, li] = rgb2hsl(L.color);
      vs.sort((a, b) => a.id - b.id);
      vs.forEach((f, i) => {
        const v = VAR[i % VAR.length], extra = Math.floor(i / VAR.length) * 7;
        const c = hsl2rgb((h + v[0] + extra + 360) % 360, clamp(sa * v[2], 0.25, 0.85), clamp(li + v[1], 0.24, 0.76));
        if (!f.color || dist(f.color, c) > 4) { f.color = c; f.css = rgbCss(c); f.vassalOf = lid; }
      });
    }
  };

  // ───────── marcas de sucesos: dónde pasan las cosas
  const MK = [
    [/^Se derrumba/, 'colapso'],
    [/hambruna|hambre/i, 'hambruna'],
    [/^Auge en/, 'auge'],
    [/bancarrota/i, 'quiebra'],
    [/plaga|peste|epidemia|fiebre|viruela|muerte negra|pestilencia/i, 'plaga'],
    [/hambre|hambruna|sequía|terremoto|inunda|erupci|incendio|huracán|tormenta|maremoto/i, 'desastre'],
    [/revuelta|rebel|se alza|alzamiento|insurrec|motín|levantamiento|revoluci/i, 'revuelta'],
  ];
  PX.MARK = {
    colapso: { n: 'Derrumbe de un Estado', c: '#e0483a' },
    plaga: { n: 'Plaga', c: '#8fdc5a' },
    desastre: { n: 'Catástrofe', c: '#e8964a' },
    revuelta: { n: 'Revuelta o revolución', c: '#ff7a5a' },
    fundacion: { n: 'Ciudad fundada', c: '#f1c94b' },
    fe: { n: 'Nace una fe', c: '#c8a8ff' },
    hambruna: { n: 'Hambruna', c: '#d8b060' },
    auge: { n: 'Auge económico', c: '#7fe08a' },
    quiebra: { n: 'Bancarrota', c: '#e0c040' },
  };
  const _log = P.log;
  P.log = function (imp, type, parts, why) {
    const e = _log.call(this, imp, type, parts, why);
    try {
      if (e && e.imp >= 2) {
        const txt = e.parts.map(p => typeof p === 'string' ? p : p.n || '').join('');
        let k = null;
        for (const [re, kk] of MK) if (re.test(txt)) { k = kk; break; }
        if (!k && type === 'fundacion' && /funda/i.test(txt)) k = 'fundacion';
        if (!k && type === 'religion' && /nace|funda|nueva fe|predica/i.test(txt) && e.imp >= 3) k = 'fe';
        if (k) {
          let x = -1, y = -1;
          const rc = e.parts.find(p => p && p.k === 'c'), rfc = e.parts.find(p => p && p.k === 'f');
          if (rc && this.cities[rc.id]) { x = this.cities[rc.id].x; y = this.cities[rc.id].y; }
          else if (rfc) { const f = this.factions[rfc.id], c = f && this.cities[f.capital]; if (c) { x = c.x; y = c.y; } }
          if (x >= 0) {
            const M = this.marks || (this.marks = []);
            if (!M.some(m => m.k === k && this.year - m.yr < 12 && Math.abs(m.x - x) + Math.abs(m.y - y) < 4)) {
              M.push({ x, y, yr: this.year, k, e: e.id });
              if (M.length > 400) M.splice(0, M.length - 400);
            }
          }
        }
      }
    } catch (err) { /* las marcas nunca deben romper la crónica */ }
    return e;
  };

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    if (this.year % 5 === 3) this.recolorStep(); else this.vassalColors();
  };

  // ───────── dibujo: siglos oscuros como una sombra sobre su región, y las marcas
  const MARK_LIFE = 90;
  const ICON = {
    plaga: ['.###.', '#.#.#', '#####', '.#.#.', '.....'],
    desastre: ['..#..', '.###.', '##.##', '.###.', '..#..'],
    revuelta: ['#...#', '.#.#.', '..#..', '.#.#.', '#...#'],
    fundacion: ['..#..', '.###.', '#####', '.###.', '.#.#.'],
    fe: ['..#..', '#####', '..#..', '..#..', '..#..'],
    colapso: ['#.#.#', '.###.', '##.##', '.###.', '#.#.#'],
    hambruna: ['#.#.#', '#.#.#', '#####', '..#..', '..#..'],
    auge: ['..#..', '.###.', '#.#.#', '..#..', '..#..'],
    quiebra: ['.###.', '#.#..', '.###.', '..#.#', '.###.'],
  };
  const _dl = R.drawLife;
  R.drawLife = function (ctx, o) {
    const s = this.sim;
    if (s.darkAges && s.darkAges.length && this.mode !== 'terreno') for (const d of s.darkAges) {
      if (d.y1 != null && s.year - d.y1 > 30) continue;
      const fade = d.y1 != null ? 1 - (s.year - d.y1) / 30 : Math.min(1, (s.year - d.y0) / 10);
      const cx = (d.x + 0.5) * T, cy = (d.y + 0.5) * T, rr = d.R * T;
      const g = ctx.createRadialGradient(cx, cy, rr * 0.2, cx, cy, rr);
      g.addColorStop(0, `rgba(18,10,28,${0.38 * fade})`); g.addColorStop(1, 'rgba(18,10,28,0)');
      ctx.fillStyle = g; ctx.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    }
    if (_dl) _dl.call(this, ctx, o);
    const M = s.marks; if (!M || !M.length || o.zc < 0.4) return;
    const kk = Math.max(1, 0.9 / o.zc) * 1.1;
    for (const m of M) {
      const age = s.year - m.yr; if (age > MARK_LIFE || age < 0) continue;
      const wx = m.x * T + T / 2 + 5, wy = m.y * T - 6;
      if (!o.vis(wx, wy, 20)) continue;
      const ic = ICON[m.k]; if (!ic) continue;
      const a = age < 3 ? 1 : clamp(1 - age / MARK_LIFE, 0.15, 0.9);
      ctx.globalAlpha = a;
      ctx.fillStyle = '#120c08'; ctx.fillRect(wx - 3.5 * kk, wy - 3.5 * kk, 7 * kk, 7 * kk);
      ctx.fillStyle = PX.MARK[m.k].c;
      for (let yy = 0; yy < 5; yy++) for (let xx = 0; xx < 5; xx++) if (ic[yy][xx] === '#') ctx.fillRect(wx + (xx - 2.5) * kk, wy + (yy - 2.5) * kk, kk, kk);
    }
    ctx.globalAlpha = 1;
  };
  const _dll = R.drawLifeLabels;
  R.drawLifeLabels = function (ctx, toS, zc) {
    if (_dll) _dll.call(this, ctx, toS, zc);
    const s = this.sim;
    if (!s.darkAges || zc > 2.2 || this.mode === 'terreno') return;
    ctx.font = 'italic 14px "VT323", monospace';
    for (const d of s.darkAges) {
      if (d.y1 != null) continue;
      const [sx, sy] = toS((d.x + 0.5) * T, (d.y + 0.5 + d.R * 0.55) * T);
      const t = d.n.charAt(0).toUpperCase() + d.n.slice(1);
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,6,16,0.85)'; ctx.strokeText(t, sx, sy);
      ctx.fillStyle = 'rgba(200,180,230,0.9)'; ctx.fillText(t, sx, sy);
    }
  };

  // ───────── qué es cada marca: un vistazo en el tooltip
  PX.markAt = function (s, tx, ty) {
    const M = s.marks; if (!M) return null;
    let best = null;
    for (const m of M) { const age = s.year - m.yr; if (age > MARK_LIFE || age < 0) continue; if (Math.abs(m.x - tx) <= 1 && Math.abs(m.y - 1 - ty) <= 1 && (!best || m.yr > best.yr)) best = m; }
    return best;
  };

  // ───────── leyenda: explica la raya de la decadencia y las marcas
  const _lg = U.renderLegend;
  U.renderLegend = function () {
    _lg.call(this);
    const el = document.querySelector('#legend'); if (!el || el.classList.contains('hidden')) return;
    if (this.rend.mode !== 'politico') return;
    const s = this.sim;
    const used = new Set((s.marks || []).filter(m => s.year - m.yr <= MARK_LIFE).map(m => m.k));
    let h = '<div class="lg-x"><span class="sw hatch"></span><span class="muted">rayado: en decadencia o crisis</span></div>';
    if (s.darkAges && s.darkAges.some(d => d.y1 == null)) h += '<div class="lg-x"><span class="sw dark"></span><span class="muted">sombra: siglos oscuros</span></div>';
    if (used.size) h += '<div class="lg-x muted small">' + [...used].map(k => `<span style="color:${PX.MARK[k].c}">■</span> ${PX.MARK[k].n.toLowerCase()}`).join(' · ') + '</div>';
    el.insertAdjacentHTML('beforeend', h);
  };
})();
