// Generador de idiomas: cada cultura tiene fonemas propios para nombrar ciudades, personas y casas.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const CONS = ['b', 'c', 'd', 'f', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'z', 'th', 'sh', 'ch', 'kh', 'qu', 'x', 'j', 'll', 'rr', 'nd', 'mb', 'gr', 'tr', 'br', 'dr', 'kr', 'st', 'sk', 'ph', 'w'];
  const VOW = ['a', 'e', 'i', 'o', 'u', 'a', 'e', 'o', 'ae', 'ai', 'au', 'ei', 'ia', 'io', 'ou', 'y', 'aa', 'uu', 'ea'];
  const SIMPLE = ['a', 'e', 'i', 'o', 'u'];
  const PATS = ['CV', 'CVC', 'CV', 'V', 'VC', 'CVV', 'CV'];
  const PEND = ['ia', 'or', 'um', 'heim', 'gard', 'ton', 'ar', 'eth', 'os', 'an', 'ul', 'ka', 'ra', 'is', 'dor', 'mar', 'grad', 'polis', 'avia', 'und', 'esh', 'ir', 'ath', 'ond', 'ira', 'oth', 'al', 'en', 'ek', 'ova', 'tlan', 'kai', 'ung', 'abad', 'ume'];
  const MEND = ['o', 'us', 'ar', 'an', 'ir', 'ek', 'or', 'as', 'on', 'el', 'ius', 'ard', 'im', 'ok', 'en', 'ul'];
  const FEND = ['a', 'ia', 'ena', 'is', 'e', 'ys', 'ine', 'ara', 'eth', 'elle', 'ya', 'wen', 'ika', 'ah'];
  const isV = ch => 'aeiouy'.includes(ch);

  function createLang(r) {
    const C = r.shuffle(CONS.slice()).slice(0, r.int(7, 12));
    let V = r.shuffle(VOW.slice()).slice(0, r.int(3, 6));
    const simples = V.filter(v => SIMPLE.includes(v));
    while (simples.length < 2) { const v = r.pick(SIMPLE); if (!simples.includes(v)) { simples.push(v); V.push(v); } }
    const P = r.shuffle(PATS.slice()).slice(0, r.int(2, 3));
    if (!P.includes('CV')) P.push('CV');
    return { C, V, P, pe: r.shuffle(PEND.slice()).slice(0, 4), me: r.shuffle(MEND.slice()).slice(0, 3), fe: r.shuffle(FEND.slice()).slice(0, 3) };
  }

  function syl(L, r) {
    const p = r.pick(L.P); let s = '';
    for (const ch of p) s += ch === 'C' ? r.pick(L.C) : r.pick(L.V);
    return s;
  }

  function cleanup(w) {
    let prev;
    do {
      prev = w;
      w = w.replace(/(.)\1\1+/g, '$1$1');
      w = w.replace(/([^aeiouy])([^aeiouy])([^aeiouy])/g, '$1$2');
      w = w.replace(/([aeiouy])([aeiouy])([aeiouy])/g, '$1$2');
    } while (w !== prev);
    w = w.replace(/^(rr|ll|nd|mb|x)/, m => m[0]);
    return w;
  }
  const cap = w => w.charAt(0).toUpperCase() + w.slice(1);

  function rawWord(L, r, min, max) {
    let w = ''; const n = r.int(min, max);
    for (let i = 0; i < n; i++) w += syl(L, r);
    w = cleanup(w);
    if (w.length < 3) w += r.pick(L.V) + r.pick(L.C);
    if (w.length > 9) w = w.slice(0, 9);
    return w;
  }
  function word(L, r, min, max) { return cap(cleanup(rawWord(L, r, min || 2, max || 3))); }
  function withEnd(w, ends, r) {
    const e = r.pick(ends);
    if (isV(e[0])) w = w.replace(/[aeiouy]+$/, '');
    return cleanup(w + e);
  }
  function place(L, r) {
    let w = rawWord(L, r, 1, 2);
    if (r.chance(0.55)) w = withEnd(w, L.pe, r);
    return cap(w.slice(0, 11));
  }
  function male(L, r) {
    let w = rawWord(L, r, 1, 2);
    if (r.chance(0.6)) w = withEnd(w, L.me, r);
    return cap(w.slice(0, 10));
  }
  function female(L, r) {
    let w = rawWord(L, r, 1, 2);
    if (r.chance(0.75)) w = withEnd(w, L.fe, r);
    return cap(w.slice(0, 10));
  }
  function mutate(L, r) {
    const M = { C: L.C.slice(), V: L.V.slice(), P: L.P.slice(), pe: L.pe.slice(), me: L.me.slice(), fe: L.fe.slice() };
    for (let k = 0, n = r.int(2, 3); k < n; k++) M.C[r.int(0, M.C.length - 1)] = r.pick(CONS);
    M.V[r.int(0, M.V.length - 1)] = r.pick(VOW);
    if (!M.V.some(v => SIMPLE.includes(v))) M.V.push('a');
    if (r.chance(0.4)) M.P[r.int(0, M.P.length - 1)] = r.pick(PATS);
    if (!M.P.includes('CV')) M.P.push('CV');
    M.pe[r.int(0, M.pe.length - 1)] = r.pick(PEND);
    M.me[r.int(0, M.me.length - 1)] = r.pick(MEND);
    M.fe[r.int(0, M.fe.length - 1)] = r.pick(FEND);
    return M;
  }

  // cambio fonético regular: las mismas palabras, pronunciadas como en la lengua hija (cognados)
  function shift(w, A, B) {
    const map = new Map();
    A.C.forEach((c, i) => { if (B.C[i] && B.C[i] !== c && !map.has(c)) map.set(c, B.C[i]); });
    A.V.forEach((v, i) => { if (B.V[i] && B.V[i] !== v && !map.has(v)) map.set(v, B.V[i]); });
    const keys = [...map.keys()].sort((a, b) => b.length - a.length);
    const s = w.toLowerCase(); let out = '', i = 0;
    while (i < s.length) { const k = keys.find(k => s.startsWith(k, i)); if (k) { out += map.get(k); i += k.length; } else { out += s[i]; i++; } }
    return cleanup(out) || s;
  }
  PX.Lang = { createLang, word, place, male, female, mutate, shift };
})();
