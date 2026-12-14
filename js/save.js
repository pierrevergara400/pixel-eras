// PIXEL ERAS · guardar y cargar partidas.
// Serializa la simulación entera conservando las referencias compartidas (un objeto que aparece
// en dos sitios vuelve a ser el mismo objeto al cargar), los arrays tipados, Map, Set y las clases.
// Comprime con gzip y guarda en IndexedDB (ranuras) o en un archivo .pxe.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const VERSION = 1;
  // lo que se puede reconstruir no se guarda
  const SKIP = new Set(['pather', 'pathCache', '_best', '_seen', '_cost', 'toastQ', 'grid', '_gcx', '_gcy']);
  const CLASSES = () => ({ Rand: PX.Rand });
  const TYPED = { Int32Array, Uint8Array, Float32Array, Int16Array, Uint16Array, Int8Array, Uint32Array, Float64Array, Uint8ClampedArray };

  function b64(view) {
    const u8 = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    let s = ''; const CH = 0x8000;
    for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
    return btoa(s);
  }
  function unb64(type, d) {
    const bin = atob(d), u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new TYPED[type](u8.buffer);
  }

  function encode(root) {
    // 1.ª pasada: cuántas veces aparece cada objeto
    const cnt = new Map(), st = [root];
    while (st.length) {
      const v = st.pop();
      if (v === null || typeof v !== 'object') continue;
      const c = cnt.get(v); if (c) { cnt.set(v, c + 1); continue; }
      cnt.set(v, 1);
      if (ArrayBuffer.isView(v)) continue;
      if (v instanceof Map) { for (const [k, x] of v) st.push(k, x); continue; }
      if (v instanceof Set) { for (const x of v) st.push(x); continue; }
      for (const k in v) { if (v === root && SKIP.has(k)) continue; st.push(v[k]); }
    }
    // 2.ª pasada: los objetos compartidos llevan un número; las demás apariciones lo citan
    const ids = new Map(); let next = 0;
    const enc = v => {
      if (v === undefined) return { $u: 1 };
      if (v === null || typeof v !== 'object') {
        if (typeof v === 'number' && !isFinite(v)) return { $n: String(v) };
        return typeof v === 'function' ? null : v;
      }
      const seen = ids.get(v); if (seen !== undefined) return { $r: seen };
      const shared = cnt.get(v) > 1;
      let id = -1; if (shared) { id = next++; ids.set(v, id); }
      let out;
      if (ArrayBuffer.isView(v)) out = { $t: v.constructor.name, d: b64(v) };
      else if (v instanceof Map) { out = { $m: [] }; if (shared) out.$i = id; for (const [k, x] of v) out.$m.push([enc(k), enc(x)]); return out; }
      else if (v instanceof Set) { out = { $s: [] }; if (shared) out.$i = id; for (const x of v) out.$s.push(enc(x)); return out; }
      else if (Array.isArray(v)) {
        const a = new Array(v.length);
        if (shared) { out = { $i: id, $a: a }; for (let i = 0; i < v.length; i++) a[i] = enc(v[i]); return out; }
        for (let i = 0; i < v.length; i++) a[i] = enc(v[i]);
        return a;
      } else {
        out = {};
        if (shared) out.$i = id;
        const cn = v.constructor && v.constructor.name;
        if (cn && cn !== 'Object' && v !== root) out.$c = cn;
        for (const k in v) {
          if (v === root && SKIP.has(k)) continue;
          const x = v[k];
          if (typeof x === 'function' || x === undefined) continue;
          if (typeof HTMLCanvasElement !== 'undefined' && (x instanceof HTMLCanvasElement || x instanceof ImageData)) continue;
          out[k] = enc(x);
        }
        return out;
      }
      if (shared) out.$i = id;
      return out;
    };
    return enc(root);
  }

  function decode(data, rootProto) {
    const ids = [], C = CLASSES();
    const dec = (v, isRoot) => {
      if (v === null || typeof v !== 'object') return v;
      if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = dec(v[i]); return a; }
      if (v.$r !== undefined) return ids[v.$r];
      if (v.$u) return undefined;
      if (v.$n !== undefined) return Number(v.$n);
      let out;
      if (v.$t) { out = unb64(v.$t, v.d); if (v.$i !== undefined) ids[v.$i] = out; return out; }
      if (v.$m) { out = new Map(); if (v.$i !== undefined) ids[v.$i] = out; for (const [k, x] of v.$m) out.set(dec(k), dec(x)); return out; }
      if (v.$s) { out = new Set(); if (v.$i !== undefined) ids[v.$i] = out; for (const x of v.$s) out.add(dec(x)); return out; }
      if (v.$a) { out = new Array(v.$a.length); if (v.$i !== undefined) ids[v.$i] = out; for (let i = 0; i < v.$a.length; i++) out[i] = dec(v.$a[i]); return out; }
      const K = isRoot ? null : v.$c && C[v.$c];
      out = isRoot ? Object.create(rootProto) : K ? Object.create(K.prototype) : {};
      if (v.$i !== undefined) ids[v.$i] = out;
      for (const k in v) { if (k === '$i' || k === '$c') continue; out[k] = dec(v[k]); }
      return out;
    };
    return dec(data, true);
  }

  async function gzip(str) {
    const cs = new CompressionStream('gzip');
    const blob = new Blob([str]).stream().pipeThrough(cs);
    return await new Response(blob).blob();
  }
  async function gunzip(blob) {
    const ds = new DecompressionStream('gzip');
    return await new Response(blob.stream().pipeThrough(ds)).text();
  }

  // ── la partida → archivo comprimido
  PX.saveBlob = async function (sim, meta) {
    const data = { v: VERSION, meta, sim: encode(sim) };
    return await gzip(JSON.stringify(data));
  };
  PX.loadBlob = async function (blob) {
    const data = JSON.parse(await gunzip(blob));
    if (!data || !data.sim) throw new Error('Archivo no válido');
    const sim = decode(data.sim, PX.Sim.prototype);
    sim.pather = new PX.Pather(sim.w);
    sim.pathCache = new Map();
    sim.grid = new Map();
    sim.toastQ = [];
    if (sim.buildGrid) sim.buildGrid();
    return { sim, meta: data.meta || {} };
  };

  // ── ranuras en el navegador (IndexedDB: cabe una partida de varios megas)
  const DB = 'pixeleras', STORE = 'saves';
  function db() {
    return new Promise((res, rej) => {
      const rq = indexedDB.open(DB, 1);
      rq.onupgradeneeded = () => rq.result.createObjectStore(STORE);
      rq.onsuccess = () => res(rq.result); rq.onerror = () => rej(rq.error);
    });
  }
  const tx = async (mode, fn) => { const d = await db(); return new Promise((res, rej) => { const t = d.transaction(STORE, mode); const st = t.objectStore(STORE); const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }); };
  PX.saves = {
    put: (slot, rec) => tx('readwrite', st => st.put(rec, slot)),
    get: slot => tx('readonly', st => st.get(slot)),
    del: slot => tx('readwrite', st => st.delete(slot)),
    list: async () => {
      const d = await db();
      return new Promise((res, rej) => {
        const out = []; const t = d.transaction(STORE, 'readonly'); const rq = t.objectStore(STORE).openCursor();
        rq.onsuccess = () => { const c = rq.result; if (c) { out.push({ slot: c.key, meta: c.value.meta, size: c.value.blob.size }); c.continue(); } else res(out); };
        rq.onerror = () => rej(rq.error);
      });
    },
  };
})();
