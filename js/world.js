// Generación procedural del mundo: elevación con distorsión de dominio, cordilleras, clima, biomas,
// ríos con caudal, lagos, masas de tierra, recursos y puntos de inicio.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const { Rand, makeNoise, clamp } = PX;
  const B = PX.B, BI = PX.BIOMES;

  PX.SCENARIOS = {
    isla: { n: 'La Isla Solitaria', d: 'Veinte personas desembarcan en una isla fértil. Más allá del mar esperan otras tierras vírgenes.', tribes: 1, pop: 20, land: 0.30 },
    archipielago: { n: 'El Archipiélago', d: 'Tres clanes de veinte personas en islas dispersas por un mar cálido.', tribes: 3, pop: 20, land: 0.30 },
    continente: { n: 'El Gran Continente', d: 'Cinco tribus (100 personas) en un vasto continente de ríos, montañas y desiertos.', tribes: 5, pop: 20, land: 0.46 },
    dos_mundos: { n: 'Dos Mundos', d: 'Dos continentes separados por el océano. Cuatro tribus que tardarán siglos en encontrarse.', tribes: 4, pop: 25, land: 0.40 },
    salvaje: { n: 'Mundo Salvaje', d: 'Continentes e islas al azar. Seis pueblos dispersos por un mundo inmenso y desconocido.', tribes: 6, pop: 20, land: 0.38 },
  };
  PX.SIZES = {
    pequeno: { n: 'Pequeño (128×96)', W: 128, H: 96 },
    mediano: { n: 'Mediano (180×128)', W: 180, H: 128 },
    grande: { n: 'Grande (256×180)', W: 256, H: 180 },
    enorme: { n: 'Enorme (340×240)', W: 340, H: 240 },
  };

  // parámetros ajustables de la generación
  PX.WGEN = { ridge: 0.45, chanF: 3.2, chan: { archipielago: 1.8, salvaje: 1.8, isla: 0.5 } };

  function shapeVal(key, nx, ny, base, hi, P) {
    switch (key) {
      case 'continente': {
        const d = Math.sqrt(nx * nx * 0.9 + ny * ny * 1.15);
        return (base - 0.5) * 2.6 + 0.7 - 1.5 * d * d;
      }
      case 'archipielago': {
        const d = Math.sqrt(nx * nx + ny * ny);
        return (hi - 0.5) * 3.0 + (base - 0.5) * 0.5 - 0.3 * d * d;
      }
      case 'dos_mundos': {
        const d1 = Math.hypot(nx - P.c1x, (ny - P.c1y) * 0.85), d2 = Math.hypot(nx - P.c2x, (ny - P.c2y) * 0.85);
        const d = Math.min(d1, d2);
        return (base - 0.5) * 2.4 + 0.7 - 3.2 * d * d;
      }
      case 'salvaje': {
        const d = Math.sqrt(nx * nx * 0.7 + ny * ny);
        return (base - 0.5) * 2.6 + (hi - 0.5) * 0.9 - 0.35 * d * d;
      }
      default: { // isla
        const d = Math.hypot(nx - P.ix, (ny - P.iy) * 1.15);
        const main = (base - 0.5) * 1.6 + 0.8 - 4.6 * d * d;
        const isl = (hi - 0.5) * 2.5 - 0.32;
        const far = (base - 0.5) * 1.9 + (P.side * nx - 0.68) * 3.0;
        return Math.max(main, isl, far);
      }
    }
  }

  function gen(scKey, seed, W, H) {
    const sc = PX.SCENARIOS[scKey];
    const r = new Rand(seed);
    const n1 = makeNoise(seed), n2 = makeNoise(seed + 101), n3 = makeNoise(seed + 202), n4 = makeNoise(seed + 303);
    const nw1 = makeNoise(seed + 404), nw2 = makeNoise(seed + 505), nr = makeNoise(seed + 606), nc = makeNoise(seed + 707);
    const G = PX.WGEN;
    const chanW = G.chan[scKey] || 0;
    const N = W * H;
    const elev = new Float32Array(N), moist = new Float32Array(N), temp = new Float32Array(N);
    const biome = new Uint8Array(N), river = new Int32Array(N).fill(-1), flow = new Uint8Array(N), food = new Float32Array(N);
    const land = new Int32Array(N).fill(-1), coast = new Uint8Array(N), site = new Float32Array(N), res = new Int8Array(N).fill(-1);
    const asp = W / H;
    // la escala del ruido crece con el mapa: un mapa grande tiene más detalle, no manchas más grandes
    const sc0 = Math.sqrt(W * H / (180 * 128));
    const P = {
      side: r.chance(0.5) ? 1 : -1, iy: r.range(-0.15, 0.15),
      c1x: -0.52 + r.range(-0.05, 0.05), c1y: r.range(-0.15, 0.15), c2x: 0.52 + r.range(-0.05, 0.05), c2y: r.range(-0.15, 0.15),
    };
    P.ix = -P.side * r.range(0.05, 0.22);
    const ox = r.range(0, 100), oy = r.range(0, 100);
    const fb = 3.4 * Math.max(1, sc0 * 0.85);

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const u = x / W, v = y / H;
      // distorsión de dominio: deforma las coordenadas con ruido para costas y formas orgánicas
      const wx = (nw1.fbm(u * 3 * asp + 7, v * 3 + 7, 4) - 0.5) * 0.55;
      const wy = (nw2.fbm(u * 3 * asp + 3, v * 3 + 3, 4) - 0.5) * 0.55;
      const uu = u + wx * 0.35, vv = v + wy * 0.35;
      const nx = (uu - 0.5) * 2, ny = (vv - 0.5) * 2;
      const base = n1.fbm(ox + uu * fb * asp / 1.4, oy + vv * fb, 7, 0.52);
      const hi = n3.fbm(ox + uu * 9 * sc0 * asp / 1.4, oy + vv * 9 * sc0, 5);
      let e = shapeVal(scKey, nx, ny, base, hi, P);
      // cordilleras: ruido "ridged" que forma cadenas montañosas alargadas
      const rg = 1 - Math.abs(nr.fbm(uu * 5 * sc0 * asp / 1.4 + 31, vv * 5 * sc0 + 31, 4) * 2 - 1);
      e += Math.pow(rg, 4) * G.ridge * clamp((e + 0.15) * 2, 0, 1);
      // canales marinos: líneas de ruido que separan masas de tierra
      if (chanW) {
        const ch = 1 - Math.abs(nc.fbm(uu * G.chanF * asp / 1.4 + 71, vv * G.chanF + 71, 3) * 2 - 1);
        e -= Math.pow(ch, 6) * chanW;
      }
      const bd = Math.min(x, y, W - 1 - x, H - 1 - y);
      if (bd < 6) e -= (6 - bd) * 0.1;
      elev[i] = e;
    }
    // Nivel del mar por cuantil
    const sorted = Float32Array.from(elev).sort();
    const SL = sorted[Math.floor(N * (1 - sc.land))];
    const maxE = sorted[N - 1], minE = sorted[0];
    const eqOff = r.range(-0.3, 0.3);

    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const e = elev[i];
      let m = n2.fbm(x / W * 5 * sc0 * asp / 1.4 + 50, y / H * 5 * sc0 + 50, 5);
      m = clamp((m - 0.5) * 2.5 + 0.5, 0, 1);
      const ny = (y / H - 0.5) * 2;
      const lat = Math.abs(ny - eqOff) + (n4.fbm(x / W * 6, y / H * 6, 3) - 0.5) * 0.25;
      if (e < SL) {
        biome[i] = (SL - e) / (SL - minE) > 0.28 ? B.DEEP : B.OCEAN;
        temp[i] = 0.88 - lat * 0.78;
        moist[i] = m;
        continue;
      }
      const h = (e - SL) / (maxE - SL);
      // sombra orográfica: tierras altas cercanas resecan
      const t = 0.9 - lat * 0.8 - h * 0.6;
      temp[i] = t;
      moist[i] = m;
      let b;
      if (h > 0.56) b = t < 0.32 ? B.SNOW : B.MOUNTAIN;
      else if (h > 0.38) b = t < 0.12 ? B.SNOW : t < 0.24 ? B.TUNDRA : (m > 0.72 && t > 0.4 ? B.FOREST : B.HILLS);
      else if (t < 0.1) b = B.SNOW;
      else if (t < 0.24) b = m > 0.45 ? B.TAIGA : B.TUNDRA;
      else if (t > 0.66) b = m < 0.28 ? B.DESERT : m < 0.43 ? B.SAVANNA : m < 0.6 ? B.GRASS : (h < 0.06 && m > 0.86 ? B.SWAMP : B.JUNGLE);
      else b = m < 0.18 ? (t > 0.5 ? B.DESERT : B.PLAINS) : m < 0.38 ? B.PLAINS : m < 0.58 ? B.GRASS : m < 0.85 ? B.FOREST : (h < 0.07 ? B.SWAMP : B.FOREST);
      biome[i] = b;
    }

    const inb = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    const isWater = i => BI[biome[i]].water;
    const D4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const D8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

    // limpieza: casillas de tierra o agua aisladas (ruido de un píxel)
    for (let pass = 0; pass < 2; pass++) for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x; let wn = 0;
      for (const [dx, dy] of D8) if (isWater((y + dy) * W + x + dx)) wn++;
      if (!isWater(i) && wn >= 7) { biome[i] = B.OCEAN; elev[i] = SL - 0.01; }
      else if (isWater(i) && wn <= 1) { biome[i] = biome[i - 1] <= B.LAKE ? B.GRASS : biome[i - 1]; elev[i] = SL + 0.01; }
    }

    // Lagos: agua no conectada con el borde
    const ocean = new Uint8Array(N);
    const stack = [];
    for (let x = 0; x < W; x++) stack.push(x, (H - 1) * W + x);
    for (let y = 0; y < H; y++) stack.push(y * W, y * W + W - 1);
    while (stack.length) {
      const i = stack.pop();
      if (ocean[i] || !isWater(i)) continue;
      ocean[i] = 1;
      const x = i % W, y = (i / W) | 0;
      for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (inb(nx, ny)) { const j = ny * W + nx; if (!ocean[j] && isWater(j)) stack.push(j); } }
    }
    for (let i = 0; i < N; i++) if (isWater(i) && !ocean[i]) biome[i] = B.LAKE;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!ocean[i]) continue;
      for (const [dx, dy] of D8) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && !isWater(ny * W + nx)) { biome[i] = B.SHALLOW; break; } }
    }
    // segundo anillo de aguas someras con ruido: plataformas costeras irregulares
    const shallow2 = [];
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (biome[i] !== B.OCEAN) continue;
      for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && biome[ny * W + nx] === B.SHALLOW && n4.noise(x * 0.3, y * 0.3) > 0.5) { shallow2.push(i); break; } }
    }
    for (const i of shallow2) biome[i] = B.SHALLOW;

    // Ríos con caudal: los que se unen engrosan
    const nRiv = Math.round(N / 520);
    const srcs = [];
    for (let k = 0; k < nRiv * 10; k++) {
      const i = r.int(0, N - 1);
      if (isWater(i)) continue;
      const h = (elev[i] - SL) / (maxE - SL);
      if (h > 0.28 && moist[i] > 0.38 && biome[i] !== B.SNOW) srcs.push(i);
    }
    let made = 0;
    for (const s of srcs) {
      if (made >= nRiv) break;
      if (river[s] !== -1) continue;
      const path = [s]; const seen = new Set([s]);
      let cur = s, ok = false, carve = 0, joined = -1;
      for (let step = 0; step < 400; step++) {
        const x = cur % W, y = (cur / W) | 0;
        let best = -1, be = elev[cur];
        for (const [dx, dy] of D4) {
          const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue;
          const j = ny * W + nx; if (seen.has(j)) continue;
          // pequeño sesgo aleatorio para meandros
          const ej = elev[j] + (r.next() - 0.5) * 0.004;
          if (ej < be) { be = ej; best = j; }
        }
        if (best < 0) {
          if (carve++ > 8) break;
          let le = 1e9;
          for (const [dx, dy] of D4) {
            const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue;
            const j = ny * W + nx; if (seen.has(j)) continue;
            if (elev[j] < le) { le = elev[j]; best = j; }
          }
          if (best < 0) break;
        }
        path.push(best); seen.add(best);
        if (isWater(best)) { ok = true; break; }
        if (river[best] !== -1) { ok = true; joined = best; break; }
        cur = best;
      }
      if (!ok && path.length > 12 && r.chance(0.5)) {
        // el río muere en una cuenca: forma un lago
        const end = path[path.length - 1], ex = end % W, ey = (end / W) | 0;
        for (const [dx, dy] of [[0, 0], ...D4]) { const nx = ex + dx, ny = ey + dy; if (inb(nx, ny)) biome[ny * W + nx] = B.LAKE; }
        ok = true;
      }
      if (!ok || path.length < 6) continue;
      for (let k = 0; k < path.length - 1; k++) if (!isWater(path[k])) { river[path[k]] = path[k + 1]; flow[path[k]] = Math.min(255, flow[path[k]] + 1 + (k >> 4)); }
      // el caudal se propaga aguas abajo del afluente
      let j = joined, g = 0;
      while (j >= 0 && river[j] >= 0 && g++ < 500) { flow[j] = Math.min(255, flow[j] + 2); j = river[j]; }
      made++;
    }

    // Costas y playas
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (isWater(i)) continue;
      let c = false;
      for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && biome[ny * W + nx] === B.SHALLOW) c = true; }
      if (c) {
        coast[i] = 1;
        const h = (elev[i] - SL) / (maxE - SL);
        const b = biome[i];
        if (h < 0.035 && temp[i] > 0.25 && (b === B.GRASS || b === B.PLAINS || b === B.SAVANNA || b === B.DESERT || b === B.JUNGLE) && n4.noise(x * 0.4, y * 0.4) > 0.45) biome[i] = B.BEACH;
      }
    }

    // Comida por casilla
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      let f = BI[biome[i]].food;
      if (river[i] >= 0) f += biome[i] === B.DESERT ? 2.6 : 1.2 + Math.min(1, flow[i] / 8);
      if (!isWater(i)) for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && biome[ny * W + nx] === B.LAKE) { f += 0.4; break; } }
      food[i] = f;
    }

    // Recursos
    const RES = PX.RES;
    const byBiome = new Map();
    RES.forEach((rs, idx) => rs.b.forEach(b => { if (!byBiome.has(b)) byBiome.set(b, []); byBiome.get(b).push(idx); }));
    const resNear = (x, y) => { for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (inb(nx, ny) && res[ny * W + nx] >= 0) return true; } return false; };
    for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
      const i = y * W + x, b = biome[i];
      const opts = byBiome.get(b); if (!opts) continue;
      if (b === B.SHALLOW && !(() => { for (const [dx, dy] of D8) if (!isWater((y + dy) * W + x + dx)) return true; return false; })()) continue;
      if (PX.hash2(x, y, seed & 0xffff) > (b === B.SHALLOW ? 0.02 : 0.045)) continue;
      if (resNear(x, y)) continue;
      // cada región tiene sus propios recursos: el ruido elige cuál
      const pick = opts[Math.floor(n3.noise(x * 0.07 + 13, y * 0.07 + 17) * 997 + PX.hash2(x >> 4, y >> 4, 9) * opts.length) % opts.length];
      res[i] = pick;
    }

    // Calidad de emplazamiento
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (isWater(i)) { site[i] = -99; continue; }
      let s = 0;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const nx = x + dx, ny = y + dy; if (inb(nx, ny)) { const j = ny * W + nx; s += food[j] + (res[j] >= 0 ? 1.5 : 0); } }
      site[i] = s + (coast[i] ? 2 : 0) + (river[i] >= 0 ? 3 : 0) - (biome[i] === B.HILLS ? 1 : 0);
    }

    // Masas de tierra
    const landSize = [];
    let landTiles = 0;
    for (let i = 0; i < N; i++) {
      if (isWater(i) || land[i] >= 0) continue;
      const id = landSize.length; let cnt = 0;
      const st = [i]; land[i] = id;
      while (st.length) {
        const k = st.pop(); cnt++;
        const x = k % W, y = (k / W) | 0;
        for (const [dx, dy] of D4) { const nx = x + dx, ny = y + dy; if (!inb(nx, ny)) continue; const j = ny * W + nx; if (land[j] < 0 && !isWater(j)) { land[j] = id; st.push(j); } }
      }
      landSize.push(cnt); landTiles += cnt;
    }

    // Puntos de inicio
    const GOOD = new Set([B.GRASS, B.PLAINS, B.FOREST, B.SAVANNA, B.HILLS, B.BEACH]);
    const minLand = scKey === 'archipielago' ? 25 : 50;
    const cands = [];
    for (let y = 3; y < H - 3; y++) for (let x = 3; x < W - 3; x++) {
      const i = y * W + x;
      if (!GOOD.has(biome[i]) || land[i] < 0 || landSize[land[i]] < minLand) continue;
      cands.push({ i, x, y, lm: land[i], s: site[i] + r.next() * 2 });
    }
    cands.sort((a, b) => b.s - a.s);
    const starts = [];
    const far = (c, d) => starts.every(s => Math.hypot(s.x - c.x, s.y - c.y) >= d);
    const lmOrder = landSize.map((s, id) => ({ s, id })).sort((a, b) => b.s - a.s).map(o => o.id);
    if (scKey === 'isla') {
      const cx = (P.ix / 2 + 0.5) * W, cy = (P.iy / 2 + 0.5) * H;
      let bestLm = -1, bd = 1e9;
      for (let i = 0; i < N; i++) if (land[i] >= 0 && landSize[land[i]] >= 40) {
        const d = Math.hypot(i % W - cx, ((i / W) | 0) - cy); if (d < bd) { bd = d; bestLm = land[i]; }
      }
      const c = cands.find(c => c.lm === bestLm) || cands[0];
      if (c) starts.push(c);
    } else if (scKey === 'archipielago' || scKey === 'salvaje') {
      const used = new Set();
      const dd = scKey === 'salvaje' ? 0.18 : 0.15;
      for (const c of cands) { if (starts.length >= sc.tribes) break; if (!used.has(c.lm) && far(c, W * dd)) { starts.push(c); used.add(c.lm); } }
      for (const c of cands) { if (starts.length >= sc.tribes) break; if (far(c, W * dd * 0.8)) starts.push(c); }
    } else if (scKey === 'continente') {
      const big = lmOrder[0];
      for (const d of [0.22, 0.16, 0.1]) {
        for (const c of cands) { if (starts.length >= sc.tribes) break; if (c.lm === big && far(c, Math.max(W, H) * d)) starts.push(c); }
        if (starts.length >= sc.tribes) break;
      }
    } else {
      for (const lm of lmOrder.slice(0, 2)) {
        let k = 0;
        for (const c of cands) { if (k >= 2) break; if (c.lm === lm && far(c, W * 0.14)) { starts.push(c); k++; } }
      }
    }

    return { W, H, seed, scKey, elev, moist, temp, biome, river, flow, food, land, landSize, landTiles, coast, site, res, starts, SL };
  }

  PX.generateWorld = function (scKey, seed, sizeKey) {
    const { W, H } = PX.SIZES[sizeKey] || PX.SIZES.mediano;
    const want = PX.SCENARIOS[scKey].tribes;
    const maxShare = { archipielago: 0.55, salvaje: 0.72 }[scKey] || 1;
    let w = null, best = null;
    for (let a = 0; a < 8; a++) {
      w = gen(scKey, (seed + a * 7919) >>> 0, W, H);
      if (w.starts.length < want) continue;
      const share = Math.max(...w.landSize) / w.landTiles;
      if (!best || share < best.share) best = { w, share };
      if (share <= maxShare) break;
    }
    if (best) w = best.w;
    w.sizeKey = sizeKey;
    return w;
  };
})();
