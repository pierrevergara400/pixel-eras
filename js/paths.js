// Búsqueda de caminos A* sobre la rejilla: rutas marítimas (agua) y terrestres (tierra).
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const B = PX.B;
  // coste de movimiento por bioma en tierra (0 = infranqueable)
  const LAND_COST = [0, 0, 0, 0, 1, 1, 1, 1.6, 2.2, 1.6, 1.1, 2.4, 1.8, 5, 4, 1.6, 1.8];

  class Pather {
    constructor(w) {
      this.w = w;
      const N = w.W * w.H;
      this.g = new Float32Array(N);
      this.from = new Int32Array(N);
      this.stamp = new Int32Array(N);
      this.closed = new Int32Array(N);
      this.cur = 0;
      this.heap = []; this.hf = [];
      const across = Math.ceil(w.W / 8), down = Math.ceil(w.H / 8);
      this.regions = new Uint16Array(N);
      for (let i = 0; i < N; i++) this.regions[i] = (i % w.W >> 3) + (((i / w.W) | 0) >> 3) * across;
      this.regionSeen = new Uint32Array(across * down);
      // Reglas 12: dependencia exacta. Una búsqueda sólo depende del coste de las casillas que evaluó.
      this.tileSeen = new Int32Array(N);
    }
    push(i, f) {
      const h = this.heap, hf = this.hf; h.push(i); hf.push(f);
      let k = h.length - 1;
      while (k > 0) { const p = (k - 1) >> 1; if (hf[p] <= hf[k]) break; const id = h[p], score = hf[p]; h[p] = h[k]; hf[p] = hf[k]; h[k] = id; hf[k] = score; k = p; }
    }
    pop() {
      const h = this.heap, hf = this.hf; const top = h[0];
      const li = h.pop(), lf = hf.pop();
      if (h.length) {
        h[0] = li; hf[0] = lf; let k = 0;
        for (;;) {
          const a = 2 * k + 1, b = a + 1; let m = k;
          if (a < h.length && hf[a] < hf[m]) m = a;
          if (b < h.length && hf[b] < hf[m]) m = b;
          if (m === k) break;
          const id = h[m], score = hf[m]; h[m] = h[k]; hf[m] = hf[k]; h[k] = id; hf[k] = score; k = m;
        }
      }
      return top;
    }
    // tira de la cuerda: sustituye zigzags por rectas si la recta no es más cara ni cruza más ríos
    straighten(p, cost) {
      if (p.length < 4) return p;
      const W = this.w.W, rv = this.w.river;
      const line = (a, b) => {
        const x0 = a % W, y0 = (a / W) | 0, x1 = b % W, y1 = (b / W) | 0;
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), out = [];
        for (let s = 0; s <= n; s++) out.push(Math.round(y0 + (y1 - y0) * s / (n || 1)) * W + Math.round(x0 + (x1 - x0) * s / (n || 1)));
        return out;
      };
      const evalSeg = (tiles, from = 0, to = tiles.length - 1) => { let c = 0, r = 0; for (let k = from + 1; k <= to; k++) { const cc = cost(tiles[k]); if (cc <= 0) return null; const a = tiles[k - 1], b = tiles[k]; c += cc * ((a % W !== b % W) && (a - a % W !== b - b % W) ? 1.414 : 1); if (rv[b] >= 0) r++; } return [c, r]; };
      // Misma recta y mismo orden de suma que line + evalSeg, sin crear la lista para los intentos rechazados.
      const evalLine = (a, b) => {
        const x0 = a % W, y0 = (a / W) | 0, x1 = b % W, y1 = (b / W) | 0;
        const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)), d = n || 1;
        let c = 0, r = 0, prev = Math.round(y0 + (y1 - y0) * 0 / d) * W + Math.round(x0 + (x1 - x0) * 0 / d);
        for (let s = 1; s <= n; s++) {
          const t = Math.round(y0 + (y1 - y0) * s / d) * W + Math.round(x0 + (x1 - x0) * s / d);
          const cc = cost(t); if (cc <= 0) return null;
          c += cc * ((prev % W !== t % W) && (prev - prev % W !== t - t % W) ? 1.414 : 1);
          if (rv[t] >= 0) r++;
          prev = t;
        }
        return [c, r];
      };
      const out = [p[0]];
      let i = 0;
      while (i < p.length - 1) {
        let best = i + 1, bestTiles = null;
        for (let j = Math.min(p.length - 1, i + 48); j > i + 1; j--) {
          const e = evalLine(p[i], p[j]); if (!e) continue;
          const o = evalSeg(p, i, j);
          if (e[0] <= o[0] * 1.06 + 0.3 && e[1] <= o[1]) { best = j; bestTiles = line(p[i], p[j]); break; }
        }
        if (bestTiles) for (let k = 1; k < bestTiles.length; k++) out.push(bestTiles[k]);
        else out.push(p[best]);
        i = best;
      }
      return out;
    }
    // mode: 'sea' | 'land'
    find(start, goal, mode, maxNodes, regions) {
      const w = this.w, W = w.W, H = w.H, bio = w.biome;
      maxNodes = maxNodes || 60000;
      const st = ++this.cur;
      this.expanded = 0;
      this.exhaustedBudget = false;
      this.heap.length = 0; this.hf.length = 0;
      const gx = goal % W, gy = (goal / W) | 0;
      const road = mode === 'land' && this.land ? this.land.road : null;
      const works = mode === 'land' ? this.workRoad : null;
      const exact = regions?.tiles || null;
      const cost = i => {
        const b = bio[i];
        if (mode === 'sea') return b === B.DEEP ? 1.15 : b === B.OCEAN ? 1.05 : b === B.SHALLOW ? 1 : (i === goal ? 1 : 0);
        if (i === goal) return 1;
        // el río se cruza (puente) pero no se recorre: los caminos van por la orilla; los caminos ya hechos atraen el tráfico
        let c0 = LAND_COST[b]; if (!c0) return 0;
        if (regions) {
          const id = this.regions[i];
          if (this.regionSeen[id] !== st) { this.regionSeen[id] = st; regions.push(id); }
          if (exact && this.tileSeen[i] !== st) { this.tileSeen[i] = st; exact.push(i); }
        }
        if (w.river[i] >= 0) c0 += 2.2;
        if (works?.has(i)) c0 *= 0.42;
        else if (road && road[i]) c0 *= road[i] >= 3 ? 0.5 : 0.65;
        return c0;
      };
      this.g[start] = 0; this.stamp[start] = st; this.from[start] = -1;
      this.push(start, 0);
      let n = 0;
      while (this.heap.length) {
        const c = this.pop();
        if (c === goal) {
          const path = []; let k = c;
          while (k >= 0) { path.push(k); k = this.from[k]; }
          path.reverse();
          return mode === 'land' ? this.straighten(path, cost) : path;
        }
        if (this.closed[c] === st) continue;
        this.closed[c] = st;
        this.expanded = ++n;
        if (n > maxNodes) { this.exhaustedBudget = true; return null; }
        const x = c % W, y = (c / W) | 0, gc = this.g[c];
        for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = x + dx, ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
          const j = ny * W + nx;
          const cc = cost(j); if (cc <= 0) continue;
          const ng = gc + cc * (dx && dy ? 1.414 : 1);
          if (this.stamp[j] === st && this.g[j] <= ng) continue;
          this.stamp[j] = st; this.g[j] = ng; this.from[j] = c;
          const hx = Math.abs(nx - gx), hy = Math.abs(ny - gy);
          this.push(j, ng + (Math.max(hx, hy) + 0.414 * Math.min(hx, hy)) * (mode === 'sea' ? 1 : 0.9));
        }
      }
      return null;
    }
  }

  // casilla de agua costera más cercana a una ciudad (su puerto)
  PX.portOf = function (w, x, y) {
    let best = -1, bd = 1e9;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w.W || ny >= w.H) continue;
      const b = w.biome[ny * w.W + nx];
      if (b > B.SHALLOW) continue;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = ny * w.W + nx; }
    }
    return best;
  };

  // longitud geométrica de un camino
  PX.pathLen = function (w, p) {
    let L = 0;
    for (let k = 1; k < p.length; k++) { const a = p[k - 1], b = p[k]; L += (a % w.W !== b % w.W && ((a / w.W) | 0) !== ((b / w.W) | 0)) ? 1.414 : 1; }
    return L;
  };

  // simplifica un camino conservando giros (para dibujar y guardar menos)
  PX.simplifyPath = function (w, p) {
    if (p.length < 3) return p.slice();
    const out = [p[0]];
    let pdx = null, pdy = null;
    for (let k = 1; k < p.length; k++) {
      const a = p[k - 1], b = p[k];
      const dx = (b % w.W) - (a % w.W), dy = ((b / w.W) | 0) - ((a / w.W) | 0);
      if (dx !== pdx || dy !== pdy) { if (k > 1) out.push(a); pdx = dx; pdy = dy; }
    }
    out.push(p[p.length - 1]);
    return out;
  };

  // pista para animar: puntos (centros de casilla) + longitudes acumuladas
  PX.mkTrack = function (w, p) {
    const s = PX.simplifyPath(w, p);
    const xs = new Float32Array(s.length), ys = new Float32Array(s.length), cum = new Float32Array(s.length);
    for (let k = 0; k < s.length; k++) {
      xs[k] = s[k] % w.W; ys[k] = (s[k] / w.W) | 0;
      if (k) cum[k] = cum[k - 1] + Math.hypot(xs[k] - xs[k - 1], ys[k] - ys[k - 1]);
    }
    return { xs, ys, cum, len: cum[s.length - 1] || 0.001 };
  };
  // posición a la fracción t (0..1) de la pista
  PX.trackPos = function (tr, t) {
    const d = Math.max(0, Math.min(1, t)) * tr.len;
    let k = 1;
    while (k < tr.cum.length - 1 && tr.cum[k] < d) k++;
    const k0 = Math.max(0, k - 1);
    const seg = (tr.cum[k] - tr.cum[k0]) || 1;
    const u = Math.max(0, Math.min(1, (d - tr.cum[k0]) / seg));
    const x = tr.xs[k0] + (tr.xs[k] - tr.xs[k0]) * u, y = tr.ys[k0] + (tr.ys[k] - tr.ys[k0]) * u;
    return { x, y, dx: tr.xs[k] - tr.xs[k0], dy: tr.ys[k] - tr.ys[k0] };
  };

  PX.Pather = Pather;
})();
