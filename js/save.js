// PIXEL ERAS · guardar y cargar partidas.
// Serializa la simulación entera conservando las referencias compartidas (un objeto que aparece
// en dos sitios vuelve a ser el mismo objeto al cargar), los arrays tipados, Map, Set y las clases.
// Comprime con gzip y guarda en IndexedDB (ranuras) o en un archivo .pxe.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const VERSION = PX.SAVE_FORMAT = 2;
  PX.RULES_VERSION = 2;
  PX.STRATEGY_RULES_VERSION = 3;
  PX.INSTITUTION_RULES_VERSION = 4;
  PX.ENVIRONMENT_RULES_VERSION = 5;
  PX.WORKS_RULES_VERSION = 6;
  PX.MYTHS_RULES_VERSION = 7;
  PX.RENAISSANCE_RULES_VERSION = 8;
  PX.RENAISSANCE_II_RULES_VERSION = 9;
  PX.HUMAN_AGE_RULES_VERSION = 10;
  PX.FINAL_FOUNDATIONS_RULES_VERSION = 11;
  PX.AGE_OF_POWER_RULES_VERSION = 12;
  PX.rulesFor = sim => sim.agePower ? PX.AGE_OF_POWER_RULES_VERSION
    : sim.finalFoundations ? PX.FINAL_FOUNDATIONS_RULES_VERSION
    : sim.humanAge ? PX.HUMAN_AGE_RULES_VERSION
    : sim.renaissanceII ? PX.RENAISSANCE_II_RULES_VERSION
    : sim.renaissance ? PX.RENAISSANCE_RULES_VERSION
    : sim.mythology?.activated ? PX.MYTHS_RULES_VERSION
    : sim.greatWorks?.activated ? PX.WORKS_RULES_VERSION
    : sim.environment?.activated ? PX.ENVIRONMENT_RULES_VERSION
    : sim.institutions?.activated ? PX.INSTITUTION_RULES_VERSION
    : sim.national?.activated ? PX.STRATEGY_RULES_VERSION : PX.RULES_VERSION;
  // lo que se puede reconstruir no se guarda
  const SKIP = new Set(['pather', 'pathCache', '_best', '_seen', '_cost', 'toastQ', 'grid', '_gcx', '_gcy', '_mapCache', 'phaseStatus', 'yearFailure', 'phaseProfile', 'pathProfile', 'fullPathInvalidation', 'workAudit', 'historyProfile', 'historyDisabled', 'strategyProfile', 'institutionProfile', 'coarsePathDependencies', 'foundationExposure']);
  const CLASSES = () => ({ Rand: PX.Rand });
  const TYPED = { Int32Array, Uint8Array, Float32Array, Int16Array, Uint16Array, Int8Array, Uint32Array, Float64Array, Uint8ClampedArray };

  function b64(view) {
    const u8 = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    if (typeof u8.toBase64 === 'function') return u8.toBase64();
    let s = ''; const CH = 0x8000;
    for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
    return btoa(s);
  }
  function unb64(type, d) {
    if (typeof Uint8Array.fromBase64 === 'function') return new TYPED[type](Uint8Array.fromBase64(d).buffer);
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
      for (const k of Object.keys(v)) {
        if (v === root && SKIP.has(k)) continue;
        const x = v[k];
        if (x !== null && typeof x === 'object') st.push(x);
      }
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
        for (const k of Object.keys(v)) {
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
    const register = (id, value) => {
      if (!Number.isSafeInteger(id) || id < 0 || Object.hasOwn(ids, id)) throw new Error('Identificador de objeto inválido');
      ids[id] = value;
    };
    const dec = (v, isRoot) => {
      if (v === null || typeof v !== 'object') return v;
      if (Array.isArray(v)) { const a = new Array(v.length); for (let i = 0; i < v.length; i++) a[i] = dec(v[i]); return a; }
      if (v.$r !== undefined) {
        if (!Number.isSafeInteger(v.$r) || !Object.hasOwn(ids, v.$r)) throw new Error('Referencia de objeto inexistente');
        return ids[v.$r];
      }
      if (v.$u) return undefined;
      if (v.$n !== undefined) return Number(v.$n);
      let out;
      if (v.$t) {
        if (!Object.hasOwn(TYPED, v.$t) || typeof v.d !== 'string') throw new Error('Vector inválido');
        out = unb64(v.$t, v.d); if (v.$i !== undefined) register(v.$i, out); return out;
      }
      if (v.$m) { out = new Map(); if (v.$i !== undefined) register(v.$i, out); for (const [k, x] of v.$m) out.set(dec(k), dec(x)); return out; }
      if (v.$s) { out = new Set(); if (v.$i !== undefined) register(v.$i, out); for (const x of v.$s) out.add(dec(x)); return out; }
      if (v.$a) { out = new Array(v.$a.length); if (v.$i !== undefined) register(v.$i, out); for (let i = 0; i < v.$a.length; i++) out[i] = dec(v.$a[i]); return out; }
      const K = !isRoot && Object.hasOwn(C, v.$c) ? C[v.$c] : null;
      out = isRoot ? Object.create(rootProto) : K ? Object.create(K.prototype) : {};
      if (v.$i !== undefined) register(v.$i, out);
      for (const k of Object.keys(v)) {
        if (k === '$i' || k === '$c') continue;
        const value = dec(v[k]);
        if (isRoot || K || k === '__proto__') Object.defineProperty(out, k, { value, writable: true, configurable: true, enumerable: true });
        else out[k] = value;
      }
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
  PX.saveBlob = async function (sim, meta, profile) {
    if (sim.phaseStatus || sim.yearFailure) throw new Error('Solo se pueden guardar años completos sin errores');
    const start = profile ? performance.now() : 0;
    sim.reconcileCityOwners();
    const snapshot = profile ? performance.now() : 0;
    const data = { v: VERSION, rules: PX.rulesFor(sim), meta, sim: encode(sim) };
    const graph = profile ? performance.now() : 0;
    const text = JSON.stringify(data);
    if (profile) {
      profile.snapshotMs = snapshot - start;
      profile.graphMs = graph - snapshot;
      profile.stringifyMs = performance.now() - graph;
      profile.encodeMs = performance.now() - start;
    }
    const compressed = await gzip(text);
    if (profile) profile.gzipMs = performance.now() - start - profile.encodeMs;
    return compressed;
  };
  PX.loadBlob = async function (blob, profile) {
    let data;
    const start = profile ? performance.now() : 0;
    try {
      const text = await gunzip(blob);
      const decompressed = profile ? performance.now() : 0;
      data = JSON.parse(text);
      if (profile) { profile.gunzipMs = decompressed - start; profile.parseMs = performance.now() - decompressed; }
    }
    catch (error) { throw new Error('Partida truncada o dañada', { cause: error }); }
    if (!Number.isInteger(data?.v)) throw new Error('La partida no declara una versión de formato válida');
    if (data.v !== 1 && data.v !== VERSION) throw new Error(`Versión de partida no compatible: ${data.v}`);
    if (!data.sim || typeof data.sim !== 'object') throw new Error('La partida no contiene un estado válido');
    try {
      const startDecode = profile ? performance.now() : 0;
      const sim = decode(data.sim, PX.Sim.prototype);
      const decoded = profile ? performance.now() : 0;
      if (profile) profile.decodeMs = decoded - startDecode;
      const width = sim.w?.W, height = sim.w?.H;
      if (!Number.isInteger(sim.year) || sim.year < 1 || !Number.isSafeInteger(width * height) || width <= 0 || height <= 0
          || sim.w.biome?.length !== width * height || sim.cityOf?.length !== width * height
          || !(sim.rng instanceof PX.Rand) || !Number.isInteger(sim.rng.s)
          || !['cities', 'factions', 'chars', 'wars', 'chron', 'living', 'houses', 'cultures', 'religions'].every(key => Array.isArray(sim[key]))) {
        throw new Error('Estado de simulación incompleto');
      }
      sim.pather = new PX.Pather(sim.w);
      sim.pathCache = new Map();
      sim.grid = new Map();
      sim.toastQ = [];
      for (const map of sim.mapHist || []) if (Object.hasOwn(map, '_keys')) delete map._keys;
      if (data.v === 1) sim.reconcileCityOwners(true);
      if (!sim.eventAnchors) {
        for (const century of sim.centuries || []) for (const id of century.hitos || []) sim.pinEvent(id);
        for (const myth of sim.myths || []) sim.pinEvent(myth.ev);
      }
      sim.buildGrid();
      if (!sim.historyArchive) sim.historyStart?.();
      if (profile) profile.rebuildMs = performance.now() - decoded;
      return { sim, meta: data.meta || {}, formatVersion: data.v, rulesVersion: data.rules ?? 1 };
    } catch (error) {
      throw new Error('El estado guardado está dañado o incompleto', { cause: error });
    }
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
