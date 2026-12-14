// Núcleo: RNG con semilla, ruido, utilidades de color y texto.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';

  function hashStr(s) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // Hash determinista 2D -> [0,1)
  function hash2(x, y, s) {
    let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul((s | 0) + 1, 1274126177);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }

  class Rand {
    constructor(seed) { this.s = (seed >>> 0) || 1; }
    next() {
      let t = (this.s = (this.s + 0x6D2B79F5) | 0);
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); }
    range(a, b) { return a + this.next() * (b - a); }
    chance(p) { return this.next() < p; }
    pick(a) { return a[Math.floor(this.next() * a.length)]; }
    weighted(arr, wf) {
      let tot = 0; const ws = new Array(arr.length);
      for (let i = 0; i < arr.length; i++) { const w = Math.max(0, wf(arr[i])); ws[i] = w; tot += w; }
      if (tot <= 0) return null;
      let r = this.next() * tot;
      for (let i = 0; i < arr.length; i++) { r -= ws[i]; if (r <= 0) return arr[i]; }
      return arr[arr.length - 1];
    }
    shuffle(a) {
      for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(this.next() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
      return a;
    }
  }

  // Ruido de valor 2D con fbm
  function makeNoise(seed) {
    const r = new Rand(seed);
    const perm = []; for (let i = 0; i < 256; i++) perm.push(i);
    r.shuffle(perm);
    const p = new Uint16Array(512); for (let i = 0; i < 512; i++) p[i] = perm[i & 255];
    const g = new Float32Array(256); for (let i = 0; i < 256; i++) g[i] = r.next();
    const lat = (ix, iy) => g[p[p[ix & 255] + (iy & 255)]];
    const sm = t => t * t * (3 - 2 * t);
    function noise(x, y) {
      const ix = Math.floor(x), iy = Math.floor(y);
      const fx = x - ix, fy = y - iy;
      const a = lat(ix, iy), b = lat(ix + 1, iy), c = lat(ix, iy + 1), d = lat(ix + 1, iy + 1);
      const u = sm(fx), v = sm(fy);
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
    }
    function fbm(x, y, oct, gain) {
      oct = oct || 5; gain = gain || 0.5;
      let s = 0, amp = 1, f = 1, n = 0;
      for (let o = 0; o < oct; o++) { s += noise(x * f + o * 17.31, y * f + o * 9.17) * amp; n += amp; amp *= gain; f *= 2; }
      return s / n;
    }
    return { noise, fbm };
  }

  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const lerp = (a, b, t) => a + (b - a) * t;

  function hsl2rgb(h, s, l) {
    const k = n => (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const f = n => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
    return [Math.round(f(0) * 255), Math.round(f(8) * 255), Math.round(f(4) * 255)];
  }
  const rgbCss = (c, a) => (a == null ? `rgb(${c[0]},${c[1]},${c[2]})` : `rgba(${c[0]},${c[1]},${c[2]},${a})`);
  const hexRgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
  const shade = (c, f) => [clamp(Math.round(c[0] * f), 0, 255), clamp(Math.round(c[1] * f), 0, 255), clamp(Math.round(c[2] * f), 0, 255)];
  const mix = (a, b, t) => [Math.round(lerp(a[0], b[0], t)), Math.round(lerp(a[1], b[1], t)), Math.round(lerp(a[2], b[2], t))];

  function roman(n) {
    const m = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
    let s = ''; for (const [v, r] of m) { while (n >= v) { s += r; n -= v; } } return s;
  }

  function fmtNum(n) {
    n = Math.round(n);
    const s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (n < 0 ? '-' : '') + s;
  }
  function fmtYear(y) { return y >= 1 ? 'año ' + y : (1 - y) + ' a.L.'; }

  PX.TYPE_ICO = { guerra: '⚔', politica: '♛', dinastia: '♚', diplomacia: '✉', religion: '✝', cultura: '✦', fundacion: '⌂', tecnologia: '⚙', desastre: '☄' };
  Object.assign(PX, { hashStr, hash2, Rand, makeNoise, clamp, lerp, hsl2rgb, rgbCss, hexRgb, shade, mix, roman, fmtNum, fmtYear });
})();
