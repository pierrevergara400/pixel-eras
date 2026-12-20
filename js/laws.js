// Fase 18 · leyes y movimientos culturales. Cada Estado tiene un orden legal propio (derechos, ciudadanía, libertad
// religiosa, propiedad, sufragio, límites al poder, esclavitud) que evoluciona despacio: cartas arrancadas al rey,
// códigos, constituciones con nombre propio que se suspenden y se restauran. Y la cultura se mueve en corrientes que
// el propio mundo bautiza: nacen en una ciudad, se extienden por los reinos, provocan su reacción y mueren; algunas
// obras se convierten en símbolos de una nación, y de vez en cuando aparece un arte que nunca había existido.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI && PX.UI.prototype;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const has = (a, k) => !!a && a.indexOf(k) >= 0;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const fy = y => (PX.fmtYear ? PX.fmtYear(y) : String(y));
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  const txtOf = e => e.parts.map(p => (typeof p === 'string' ? p : (p && p.n) || '')).join('');
  const GOV = PX.GOV;
  const ORDF = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima', 'Octava', 'Novena'];
  const X = s => s.lawX || (s.lawX = { gap: {}, forms: {} });
  const gap = (s, k, g) => { const G = X(s).gap; if (s.year - (G[k] != null ? G[k] : -9999) < g) return false; G[k] = s.year; return true; };
  const dl = (s, f) => (s.art(f) === 'la ' ? 'de la ' : 'del ');

  // ═════════ el orden legal
  const L_POL = ['sin derechos', 'privilegios de los nobles', 'fueros y cartas', 'derechos civiles', 'derechos plenos'];
  const L_VOTE = ['nadie vota', 'votan los notables', 'votan los hombres', 'sufragio universal'];
  const L_LIM = ['poder absoluto', 'limitado por cartas', 'constitución', 'separación de poderes'];
  const L_REL = ['fe obligatoria', 'minorías toleradas', 'libertad de culto', 'Estado laico'];
  const L_CIT = { sangre: 'por la sangre', suelo: 'por nacimiento en su suelo', fe: 'por la fe', universal: 'abierta a todos' };
  const L_PROP = { senorial: 'tierras de los señores', comunal: 'tierras comunales', privada: 'propiedad privada', colectiva: 'propiedad colectiva' };
  const DEMO = ['republica', 'mercante', 'constitucional', 'federacion', 'confederacion', 'polis', 'liga', 'comuna', 'popular', 'libre', 'pirata'];
  const AUTO = ['regimen', 'junta', 'tirania', 'protectorado', 'shogunato', 'mameluco'];
  P.lawOf = function (f) {
    if (f.law) return f.law;
    const e = f.era, g = f.gov, R = new PX.Rand(f.id * 977 + 3);
    const L = { pol: 0, vote: 0, lim: 0, relf: 1, cit: 'sangre', prop: 'comunal', slav: true, y: this.year, hist: [] };
    if (e >= 2) { L.pol = 1; L.prop = 'senorial'; }
    if (DEMO.indexOf(g) >= 0) { L.pol = Math.max(L.pol, 2); L.vote = 1; L.lim = Math.max(L.lim, 1); }
    if (g === 'teocracia' || g === 'califato' || g === 'episcopal') { L.relf = 0; L.cit = 'fe'; }
    if (g === 'mercante' || g === 'compania') L.prop = 'privada';
    const rel = this.religions[f.religion], d = rel && this.docOf ? this.docOf(rel) : null;
    if (d) L.relf = d.tol >= 70 ? 2 : d.tol <= 30 ? 0 : L.relf;
    if (f.reforms && f.reforms.esclavitud) L.slav = false;
    if (f.sys && f.sys !== 'escl' && e >= 6) L.slav = false;
    if (R.chance(0.3) && e >= 3) L.cit = 'suelo';
    f.law = L;
    return L;
  };
  const histPush = (s, f, k, txt) => { const L = s.lawOf(f); L.hist.push({ y: s.year, k, txt }); if (L.hist.length > 14) L.hist.splice(0, L.hist.length - 14); };

  // nombres de leyes: cartas, edictos y constituciones
  P.lawName = function (f, kind) {
    const r = this.rng, cap = this.cities[f.capital], cn = cap ? cap.name : f.baseName;
    const L = this.lawOf(f), n = (L.nConst || 0);
    if (kind === 'carta') return r.pick([`la Carta de ${cn}`, `los Fueros de ${cn}`, `el Privilegio General de ${cn}`, `la Gran Carta de ${f.baseName}`, `la Bula de Oro de ${cn}`]);
    if (kind === 'edicto') return r.pick([`el Edicto de ${cn}`, `el Edicto de Tolerancia de ${cn}`, `la Paz de las Religiones de ${cn}`]);
    if (kind === 'const') {
      const ord = n >= 1 ? ORDF[Math.min(8, n)] + ' ' : '';
      const nick = r.chance(0.35) ? r.pick([' (la Pepa)', ' (la de los Doce Artículos)', ' (la Constitución de Hierro)', ' (la Carta de los Pobres)', ' (la Constitución Breve)', ' (la del Año Nuevo)']) : '';
      return `la ${ord}Constitución de ${cn} de ${this.year}${nick}`;
    }
    return `la ley de ${cn}`;
  };
  // los objetivos hacia los que tiende el orden legal de un Estado
  P.lawTarget = function (f) {
    const e = f.era, g = f.gov, ide = f.ideo, est = f.est || {};
    const t = { pol: 1, vote: 0, lim: 0, relf: 1 };
    if (e >= 4) t.pol = 2;
    if (e >= 6) { t.pol = 3; t.lim = 1; }
    if (e >= 7) { t.lim = 2; t.vote = 1; }
    if (e >= 8) { t.vote = 2; t.pol = 3; }
    if (DEMO.indexOf(g) >= 0) { t.lim = Math.max(t.lim, e >= 6 ? 3 : 2); t.vote = Math.max(t.vote, e >= 7 ? 3 : e >= 5 ? 2 : 1); t.pol = Math.max(t.pol, e >= 6 ? 4 : 2); }
    if (g === 'constitucional') { t.lim = Math.max(t.lim, 2); t.vote = Math.max(t.vote, e >= 7 ? 2 : 1); }
    if (ide === 'liberalismo') { t.pol = Math.max(t.pol, 3); t.lim = Math.max(t.lim, 2); t.relf = 2; }
    if (ide === 'absolutismo') { t.lim = 0; t.vote = 0; }
    if (ide === 'tradicionalismo') t.relf = 0;
    if (ide === 'socialismo' || g === 'popular') { t.vote = 3; t.pol = Math.min(t.pol, 2); t.lim = 1; }
    if (AUTO.indexOf(g) >= 0) { t.lim = 0; t.vote = 0; t.pol = Math.min(t.pol, 1); }
    if ((est.ari || 0) >= 30 && t.lim === 0 && e >= 2) t.lim = 1; // los nobles arrancan cartas
    if ((est.mer || 0) >= 25 && e >= 5) t.vote = Math.max(t.vote, 1);
    if ((est.tra || 0) >= 25 && e >= 7) t.vote = Math.max(t.vote, 3);
    const rel = this.religions[f.religion], d = rel && this.docOf ? this.docOf(rel) : null;
    if (d) { if (d.tol >= 65) t.relf = Math.max(t.relf, 2); if (d.tol <= 30 && !f.secular) t.relf = 0; }
    if (f.secular) t.relf = 3;
    return t;
  };
  P.lawStep = function () {
    const y = this.year, r = this.rng;
    for (const f of this.factions) {
      if (!f.alive || (y + f.id) % 10 !== 6 || !f.cities.length) continue;
      const L = this.lawOf(f), t = this.lawTarget(f), ru = this.chars[f.ruler];
      const big = f.cities.length >= 6;
      // esclavitud: la decide coin.js (y los reformadores); aquí sólo se refleja
      if (L.slav && ((f.reforms && f.reforms.esclavitud) || (f.sys && f.sys !== 'escl' && f.era >= 7))) { L.slav = false; histPush(this, f, 'escl', 'Abolición de la esclavitud'); }
      if (f.reforms && f.reforms.sufragio && L.vote < 3) { L.vote = 3; histPush(this, f, 'voto', 'Sufragio universal'); }
      // constitución suspendida: la restaura un gobierno nuevo
      if (L.susp && AUTO.indexOf(f.gov) < 0 && t.lim >= 2) {
        const S = L.susp; L.susp = null; L.lim = Math.max(L.lim, 2);
        histPush(this, f, 'rest', 'Restaurada ' + S.n);
        const restoration = this.strategyLawPlan?.(f, 'restoration');
        if (restoration?.baseline.suspended === S.y) restoration.applied = y;
        if (big || gap(this, 'rest', 30)) this.log(2, 'politica', [cap1(this.art(f)), this.rf(f), ` restaura ${S.n}, suspendida desde ${fy(S.y)}.`], `Los presos políticos salieron a la calle, los periódicos volvieron a los quioscos y el parlamento, polvoriento, abrió de nuevo sus puertas.`);
        continue;
      }
      // límites al poder: cartas y constituciones
      const reform = this.strategyLawPlan?.(f, 'reform');
      if (t.lim > L.lim && !L.susp && r.chance((L.lim === 0 ? 0.08 : 0.15) + (reform ? 0.18 : 0))) {
        if (reform) reform.applied = y;
        const nl = L.lim + 1;
        if (nl === 1) {
          const n = this.lawName(f, 'carta'); L.lim = 1; L.pol = Math.max(L.pol, 2); L.charter = { n, y };
          histPush(this, f, 'carta', cap1(n));
          if (big && gap(this, 'carta', 40)) this.log(2, 'politica', [ru ? this.rp(ru) : cap1(this.art(f)) + f.name, ` concede ${n}: `, ru ? '' : '', 'el soberano ya no puede cobrar impuestos ni encarcelar a nadie sin el consentimiento de los grandes del reino.'], (f.est && f.est.ari >= 30) ? 'Se la arrancaron los nobles con la espada en la mano. No pensaban en los derechos de nadie más que en los suyos, pero el pergamino sobreviviría a todos ellos.' : 'Los mercaderes de las ciudades pagaron la guerra del rey a cambio de una promesa escrita.');
        } else {
          const n = this.lawName(f, 'const'); L.nConst = (L.nConst || 0) + 1;
          L.lim = nl; L.pol = Math.max(L.pol, t.pol); L.vote = Math.max(L.vote, Math.min(t.vote, nl === 3 ? 3 : 2)); L.cons = { n, y, k: nl };
          if (L.relf < t.relf) L.relf = t.relf;
          histPush(this, f, 'const', cap1(n));
          const e = this.log(big ? 3 : 2, 'politica', [cap1(this.art(f)), this.rf(f), ` proclama ${n}`, nl === 3 ? ': separación de poderes, derechos de los ciudadanos y un parlamento elegido.' : ': el soberano gobernará según una ley escrita que no puede cambiar a su antojo.'], L.nConst > 1 ? `Era su ${ORDF[Math.min(8, L.nConst - 1)].toLowerCase()} constitución: las anteriores se habían quedado en papel mojado.` : 'Se leyó en voz alta en todas las plazas. Muchos no entendían la mitad de los artículos, pero todos entendieron que algo había cambiado.');
          if (e && big) e.great = true;
        }
        continue;
      }
      // un régimen autoritario suspende la constitución
      if (L.lim >= 2 && t.lim === 0 && !L.susp) {
        L.susp = { y, n: L.cons ? L.cons.n : 'la constitución', by: ru ? ru.id : -1 }; L.lim = 0; L.vote = 0; L.pol = Math.min(L.pol, 1);
        histPush(this, f, 'susp', 'Suspendida ' + L.susp.n);
        if (big || gap(this, 'susp', 25)) this.log(2, 'politica', [ru ? this.rp(ru) : cap1(this.art(f)) + f.name, ` suspende ${L.susp.n} y gobierna por decreto.`], 'Se dijo que sería por poco tiempo, mientras durase la emergencia. La emergencia duró lo que duró el régimen.');
        continue;
      }
      // el voto se extiende (o se recorta)
      if (t.vote > L.vote && L.lim >= 1 && r.chance(0.12)) {
        L.vote++;
        const T = ['', 'Sufragio censitario: votan los notables', 'Sufragio universal masculino', 'Sufragio universal: votan también las mujeres'][L.vote];
        histPush(this, f, 'voto', T);
        if (big && L.vote >= 2 && gap(this, 'voto', 40)) this.log(2, 'politica', [cap1(this.art(f)), this.rf(f), L.vote === 3 ? ' concede el voto a las mujeres: ya votan todos sus ciudadanos.' : ' extiende el voto a todos los hombres, sean ricos o pobres.'], L.vote === 3 ? 'Llevaban generaciones manifestándose, encadenándose a las verjas del parlamento y llenando las cárceles. Ganaron.' : 'Los notables auguraron el fin de la civilización. Las primeras elecciones transcurrieron con bastante calma.');
        continue;
      }
      if (t.vote < L.vote && AUTO.indexOf(f.gov) >= 0) { L.vote = t.vote; histPush(this, f, 'voto', 'Se suprimen las elecciones'); }
      // libertad religiosa
      const religious = t.relf > L.relf && this.strategyLawPlan?.(f, 'religion');
      if (t.relf !== L.relf && r.chance(religious ? 0.3 : 0.1)) {
        if (religious) religious.applied = y;
        const up = t.relf > L.relf; L.relf += up ? 1 : -1;
        if (up && L.relf === 1 && f.cities.length >= 4) {
          const n = this.lawName(f, 'edicto'); histPush(this, f, 'fe', cap1(n));
          if (gap(this, 'edicto', 35)) this.log(2, 'religion', [ru ? this.rp(ru) : cap1(this.art(f)) + f.name, ` promulga ${n}: quienes no comparten la fe oficial podrán rezar a su dios sin ser perseguidos.`], 'No los quería; simplemente ya no podía permitirse perder a sus mejores artesanos y mercaderes.');
        } else histPush(this, f, 'fe', cap1(L_REL[L.relf]));
        continue;
      }
      // derechos y ciudadanía
      if (t.pol > L.pol && r.chance(0.1)) { L.pol++; histPush(this, f, 'pol', cap1(L_POL[L.pol])); if (L.pol === 3 && big && gap(this, 'pol', 50)) this.log(1, 'politica', [cap1(this.art(f)), this.rf(f), ' reconoce a sus súbditos derechos que ningún gobernante puede arrebatar: a no ser detenido sin juez, a hablar, a reunirse.']); continue; }
      if (t.pol < L.pol && AUTO.indexOf(f.gov) >= 0) { L.pol = t.pol; histPush(this, f, 'pol', 'Se recortan los derechos'); }
      if (f.era >= 6 && L.cit !== 'universal' && f.ideo !== 'nacionalismo' && r.chance(0.04)) { L.cit = r.chance(0.5) ? 'suelo' : 'universal'; histPush(this, f, 'cit', 'Ciudadanía ' + L_CIT[L.cit]); }
      if (f.ideo === 'nacionalismo' && L.cit !== 'sangre' && r.chance(0.08)) { L.cit = 'sangre'; histPush(this, f, 'cit', 'Ciudadanía ' + L_CIT.sangre); if (big && gap(this, 'cit', 50)) this.log(2, 'politica', [cap1(this.art(f)), this.rf(f), ' sólo reconoce como ciudadanos a los de su sangre: las minorías pierden sus derechos.'], 'Familias que llevaban siglos en el país descubrieron de un día para otro que eran extranjeras.'); }
      // propiedad
      const wantProp = f.sys === 'plan' || f.gov === 'popular' ? 'colectiva' : f.sys === 'cap' || f.sys === 'merc' || f.sys === 'mixta' ? 'privada' : f.sys === 'feud' ? 'senorial' : L.prop;
      if (wantProp !== L.prop && r.chance(0.2)) { L.prop = wantProp; histPush(this, f, 'prop', cap1(L_PROP[wantProp])); }
    }
  };
  // los cambios de gobierno revisan de inmediato el orden legal
  const _cg = P.changeGov;
  P.changeGov = function (f, g, how, why) {
    const res = _cg.apply(this, arguments);
    try { if (f && f.law) { const L = f.law; if (AUTO.indexOf(f.gov) >= 0 && L.lim >= 2 && !L.susp) { L.susp = { y: this.year, n: L.cons ? L.cons.n : 'la constitución', by: f.ruler }; L.lim = 0; L.vote = 0; histPush(this, f, 'susp', 'Suspendida ' + L.susp.n); } } } catch (e) { console.error(e); }
    return res;
  };
  // efectos
  const _es = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _es ? _es.call(this, f, c) : 0;
    const L = f && f.law; if (!L) return s;
    if (c && c.religion !== f.religion && L.relf >= 2) s += 0.04;
    if (c && c.religion !== f.religion && L.relf === 0) s -= 0.02;
    if (f.era >= 7) s += L.lim >= 2 && L.vote >= 2 ? 0.02 : L.lim === 0 && !L.susp ? -0.02 : 0;
    if (L.susp) s -= 0.02;
    if (c && f.culture !== c.culture && L.cit === 'sangre' && f.era >= 6) s -= 0.03;
    return s;
  };
  if (P.estateTarget) {
    const _et = P.estateTarget;
    P.estateTarget = function (f, D, rec) {
      const t = _et.call(this, f, D, rec), L = f.law;
      if (t && L) { if (L.vote >= 2) t.tra = Math.max(1, t.tra + L.vote * 2); if (L.lim >= 2) t.ari = Math.max(1, t.ari - 4); if (L.charter && L.lim === 1) t.ari = Math.max(1, t.ari + 3); }
      return t;
    };
  }

  // ═════════ movimientos culturales
  const ARTS = [
    { k: 'epica', e: 1, n: 'la poesía épica' }, { k: 'teatro', e: 3, n: 'el teatro' }, { k: 'escultura', e: 2, n: 'la escultura monumental' },
    { k: 'pintura', e: 4, n: 'la pintura al óleo' }, { k: 'novela', e: 5, n: 'la novela' }, { k: 'opera', e: 5, n: 'la ópera' },
    { k: 'foto', e: 7, n: 'la fotografía' }, { k: 'cine', e: 8, n: 'el cine' }, { k: 'radio', e: 8, n: 'el radioteatro' },
  ];
  const FIELD = e => (e <= 2 ? ['poesía', 'escultura'] : e <= 4 ? ['poesía', 'arquitectura', 'escultura', 'teatro'] : e <= 6 ? ['pintura', 'música', 'arquitectura', 'teatro', 'poesía'] : ['pintura', 'novela', 'música', 'arquitectura', 'cine']);
  const STYLE = {
    nature: ['de la Naturaleza', 'de los Paisajes', 'del Agua y la Luz'], form: ['Geométrico', 'de las Formas Puras', 'Severo'], feel: ['del Sentimiento', 'de las Lágrimas', 'Sublime', 'de la Noche'],
    old: ['Neoclásico', 'del Retorno', 'de los Antiguos'], new: ['Nuevo', 'de Vanguardia', 'de la Máquina', 'del Futuro'], ornate: ['Florido', 'del Oro', 'Exuberante', 'Retorcido'],
  };
  const ARTWORD = { poesía: 'poetas', escultura: 'escultores', arquitectura: 'arquitectos', teatro: 'dramaturgos', pintura: 'pintores', música: 'compositores', novela: 'novelistas', cine: 'cineastas' };
  const IDEA = {
    nature: 'Querían pintar el mundo tal como era, sin dioses ni reyes, a la luz del día.', form: 'Buscaban la regla, la proporción y el orden; despreciaban todo adorno inútil.',
    feel: 'Para ellos, el arte debía conmover hasta las lágrimas: la pasión por encima de la razón.', old: 'Miraban hacia atrás, a los maestros antiguos, convencidos de que todo lo bello ya estaba inventado.',
    new: 'Querían romper con todo lo anterior: ni reglas, ni maestros, ni museos.', ornate: 'Cubrían cada muro de oro y de curvas; la sobriedad les parecía pobreza.',
  };
  const AGAINST = { nature: 'ornate', form: 'feel', feel: 'form', old: 'new', new: 'old', ornate: 'form' };
  P.movName = function (u, c, field, idea, against) {
    const r = this.rng;
    const opts = [];
    if (against) opts.push(`la Nueva Escuela de ${c.name}`, `el Anti${against.n.replace(/^(el|la|los) /, '').replace(/^(Nueva )?Escuela de /, '').replace(/^Estilo /, '').replace(/^(anti)+/i, '').toLowerCase()}`);
    if (u && u.lang && PX.Lang) { const w = PX.Lang.word(u.lang, r, 2, 3); opts.push(`el ${w.replace(/[aeiou]$/, '')}ismo`); }
    opts.push(`la Escuela de ${c.name}`);
    opts.push(`el Estilo ${r.pick(STYLE[idea])}`);
    opts.push(`los ${cap1(ARTWORD[field] || 'artistas')} ${r.pick(STYLE[idea].filter(q => /^del? /.test(q)).concat(['de ' + c.name]))}`);
    let n = r.pick(opts); let g = 0;
    while (((this.usedNames && this.usedNames.has(n)) || (against && n === against.n)) && g++ < 8) n = r.pick(opts);
    if ((this.usedNames && this.usedNames.has(n)) || (against && n === against.n)) n = `el Estilo ${r.pick(STYLE[idea])} de ${c.name}`;
    if (this.usedNames) this.usedNames.add(n);
    return n;
  };
  P.movStep = function () {
    const y = this.year, r = this.rng;
    const M = this.movements || (this.movements = []);
    // los vivos se extienden o mueren
    for (const m of M) {
      if (m.y1 != null) continue;
      const src = this.factions[m.f];
      if (y - m.y0 >= m.life) {
        m.y1 = y;
        const c = this.cities[m.c];
        if (m.fs.length >= 3 && gap(this, 'movEnd', 25)) this.log(1, 'cultura', [cap1(m.n), ` pasa de moda tras ${y - m.y0} años: para los jóvenes, ya es cosa de viejos.`]);
        // la reacción
        if (r.chance(0.7) && c && c.alive) this.newMovement(this.factions[c.faction] || src, null, m);
        continue;
      }
      if ((y - m.y0) % 10 !== 5) continue;
      const near = new Set();
      for (const id of m.fs) { const f = this.factions[id]; if (!f || !f.alive) continue; for (const n of f.neighbors || []) near.add(n); if (f.partners) for (const n of f.partners) near.add(n); }
      for (const id of near) {
        if (m.fs.indexOf(id) >= 0) continue;
        const f = this.factions[id]; if (!f || !f.alive || f.era < m.era - 1) continue;
        const u = this.cultures[f.culture], mu = this.cultures[m.cul];
        const p = 0.15 + (u && mu && u.family === mu.family ? 0.15 : 0) + (f.religion === (src && src.religion) ? 0.05 : 0);
        if (!r.chance(p)) continue;
        m.fs.push(f.id);
        if (f.cities.length >= 10 && m.fs.length <= 4 && gap(this, 'movSpread', 30)) this.log(1, 'cultura', [cap1(m.n), ' llega ', this.art(f) === 'la ' ? 'a la ' : 'al ', this.rf(f), `: sus ${m.who} imitan ahora a los de `, this.rc(this.cities[m.c]), '.']);
      }
    }
    if (M.length > 120) { const keep = M.filter(m => m.y1 == null || y - m.y1 < 600); this.movements = keep.length > 120 ? keep.slice(-120) : keep; }
    // nacen nuevos en las grandes ciudades de las edades de oro
    if (y % 10 !== 3) return;
    const alive = M.filter(m => m.y1 == null).length;
    if (alive >= 6 || !r.chance(0.18)) return;
    const cand = this.factions.filter(f => f.alive && f.era >= 2 && f.cities.length >= 4 && (f.golden > 0 || (f.income || 0) > 30));
    if (!cand.length) return;
    const f = r.weighted(cand, q => (q.golden > 0 ? 3 : 1) * Math.sqrt(q.cities.length));
    this.newMovement(f, null, null);
  };
  P.newMovement = function (f, c, against) {
    const y = this.year, r = this.rng;
    if (!f || !f.alive) return null;
    if (!c) { const cs = f.cities.map(id => this.cities[id]).filter(q => q && q.alive); if (!cs.length) return null; c = cs.reduce((a, b) => (b.pop > a.pop ? b : a)); }
    const u = this.cultures[c.culture];
    const field = against ? against.field : r.pick(FIELD(f.era));
    const idea = against ? AGAINST[against.idea] : r.pick(Object.keys(IDEA));
    const art = (this.figures || []).map(id => this.chars[id]).find(ch => ch && ch.died == null && ch.fig && ch.fig.k === 'artista' && ch.city === c.id);
    const m = { id: (this.movements || (this.movements = [])).length, n: this.movName(u, c, field, idea, against), field, idea, who: ARTWORD[field] || 'artistas', y0: y, y1: null, life: r.int(60, 180), c: c.id, f: f.id, cul: c.culture, era: f.era, fs: [f.id], by: art ? art.id : -1, vs: against ? against.id : -1 };
    this.movements.push(m);
    if (art && art.fig) art.fig.works.push({ y, n: `Manifiesto de ${m.n.replace(/^(el|la|los) /, '')}`, k: 'manifiesto' });
    const imp = f.cities.length >= 12 && !against ? 2 : 1;
    if (gap(this, 'mov', 20) || imp >= 2) this.log(imp, 'cultura', ['En ', this.rc(c), /^los /.test(m.n) ? ' nacen ' : ' nace ', m.n, `, un movimiento de ${field}`, art ? [' encabezado por ', this.rp(art)] : '', against ? [' que reniega ', against.n.startsWith('la ') ? 'de la ' + against.n.slice(3) : against.n.startsWith('los ') ? 'de los ' + against.n.slice(4) : 'del ' + against.n.replace(/^el /, '')] : '', '.'], IDEA[idea]);
    return m;
  };
  // obras que se vuelven símbolos de una nación
  P.symbolStep = function () {
    const y = this.year, r = this.rng;
    if (y % 10 !== 1 || this.maxEra < 4 || !r.chance(0.25)) return;
    const fs = this.factions.filter(f => f.alive && f.cities.length >= 5 && (!f.symbols || f.symbols.length < 3) && (f.ideo === 'nacionalismo' || f.era >= 6 || (this.ppl && f.cities.length >= 8)));
    if (!fs.length) return;
    const f = r.pick(fs);
    const arts = (this.figures || []).map(id => this.chars[id]).filter(ch => ch && ch.fig && ch.fig.k === 'artista' && ch.culture === f.culture && ch.fig.works.length && (ch.died != null || this.age(ch) >= 50));
    if (!arts.length) return;
    const a = r.weighted(arts, ch => 1 + (ch.fame || 0));
    const w = a.fig.works.filter(q => q.k !== 'manifiesto' && q.n)[0]; if (!w) return;
    const S = f.symbols || (f.symbols = []);
    if (S.some(q => q.n === w.n)) return;
    S.push({ n: w.n, by: a.id, y, wy: w.y });
    if (gap(this, 'sym', 40)) this.log(2, 'cultura', [`«${w.n}», de `, this.rp(a), ', se convierte en símbolo nacional ', dl(this, f), this.rf(f), '.'], `${w.y ? `Había sido creada en ${fy(w.y)}` : 'Era una obra antigua'}; ahora se enseñaba en las escuelas, se reproducía en los billetes y se cantaba en los estadios. Cada generación la entendía de una manera distinta.`);
  };
  // artes que nunca habían existido
  const RDEF = [{ k: 'nuevoarte', tier: 'raro', cat: 'Cultural', type: 'cultura', n: 'Nace un arte nuevo', ext: true }];
  if (PX.RARE) for (const d of RDEF) if (!PX.RARE.some(q => q.k === d.k)) PX.RARE.push(d);
  P.artFormStep = function () {
    const y = this.year, r = this.rng, F = X(this).forms;
    if (y % 10 !== 7) return;
    for (const a of ARTS) {
      if (F[a.k]) continue;
      const fs = this.factions.filter(f => f.alive && f.era >= a.e && f.cities.length >= 3);
      if (!fs.length || !r.chance(0.12)) continue;
      const f = r.weighted(fs, q => (q.golden > 0 ? 3 : 1) * q.cities.length);
      const c = this.cities[f.capital]; if (!c) continue;
      const art = (this.figures || []).map(id => this.chars[id]).find(ch => ch && ch.died == null && ch.fig && ch.fig.k === 'artista' && ch.court === f.id);
      F[a.k] = { y, f: f.id, c: c.id, by: art ? art.id : -1 };
      const parts = ['Nace ', a.n, ' en ', this.rc(c), art ? [': ', this.rp(art), ' la presenta ante un público que no sabe qué pensar'] : ', y pronto no habrá ciudad sin ella', '.'];
      const why = 'Nadie había visto nada igual. Los críticos la llamaron una moda pasajera; sus nietos no imaginaban un mundo sin ella.';
      if (this.rareOk && !this.rareOk('raro')) { this.log(1, 'cultura', parts, why); break; }
      const e = this.log(2, 'cultura', parts, why);
      if (e) {
        e.rare = 'raro'; e.rareK = 'nuevoarte';
        const s = this.rareSeen || (this.rareSeen = []); s.push({ k: 'nuevoarte', y, tier: 'raro', txt: txtOf(e), ev: e.id });
        (this.rareCool || (this.rareCool = {})).nuevoarte = y; const N = this.rareN || (this.rareN = {}); N.nuevoarte = (N.nuevoarte || 0) + 1;
      }
      break;
    }
  };

  // ═════════ gancho anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const run = (k, fn) => { try { fn(); } catch (e) { console.error(k, e); } };
    run('law', () => this.lawStep());
    run('mov', () => this.movStep());
    run('sym', () => this.symbolStep());
    run('artf', () => this.artFormStep());
  };

  // ═════════ interfaz
  const insBefore = (h, mark, b) => { const i = h.indexOf(mark); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : null; };
  if (U) {
    U.lawHTML = function (f) {
      const s = this.sim, L = f.law; if (!L) return '<h3>ORDEN LEGAL</h3><p class="muted">El Estado aún carece de un orden legal registrado.</p>';
      let h = '<h3>ORDEN LEGAL</h3>';
      if (L.cons && L.lim >= 2) h += `<div class="banner">Se rige por ${esc(L.cons.n)}</div>`;
      else if (L.susp) h += `<div class="banner" style="color:#e8964a">${esc(cap1(L.susp.n))}, suspendida desde ${fy(L.susp.y)}</div>`;
      else if (L.charter && L.lim === 1) h += `<div class="small">Limitado por ${esc(L.charter.n)} (${fy(L.charter.y)}).</div>`;
      const row = (a, b) => `<div class="row"><span class="grow small">${a}</span><span class="num small">${esc(b)}</span></div>`;
      h += row('Poder', L_LIM[L.lim]) + row('Derechos', L_POL[L.pol]) + row('Voto', L_VOTE[L.vote]) + row('Religión', L_REL[L.relf]) + row('Ciudadanía', L_CIT[L.cit]) + row('Propiedad', L_PROP[L.prop]) + row('Esclavitud', L.slav ? 'legal' : 'abolida');
      if (L.hist.length) h += `<div class="small muted law-hist">${L.hist.slice(-5).map(q => `${fy(q.y)}: ${esc(q.txt)}`).join(' · ')}</div>`;
      // la cultura
      const movs = (s.movements || []).filter(m => m.y1 == null && m.fs.indexOf(f.id) >= 0);
      const S = f.symbols || [];
      if (movs.length || S.length) {
        h += '<h3>CULTURA</h3>';
        for (const m of movs.slice(0, 4)) h += `<div class="row"><span class="grow">${esc(cap1(m.n))} <span class="muted small">· ${esc(m.field)}</span></span><span class="num small">${m.f === f.id ? 'nació aquí' : 'desde ' + this.lc(s.cities[m.c])}</span></div>`;
        for (const q of S) h += `<div class="small">Símbolo nacional: «${esc(q.n)}», de ${this.lp(s.chars[q.by])}</div>`;
      }
      return h;
    };
    const _pf = U.pFaction;
    U.pFaction = function (f) {
      const h = _pf.call(this, f); if (!f || !f.alive) return h;
      try { const b = this.lawHTML(f); return insBefore(h, '<h3>SABER', b) || insBefore(h, '<h3>CIUDADES', b) || h + b; } catch (e) { console.error(e); return h; }
    };
    const _pc = U.pCity;
    U.pCity = function (c) {
      const h = _pc.call(this, c); if (!c || !c.alive) return h;
      try {
        const s = this.sim, ms = (s.movements || []).filter(m => m.c === c.id).slice(-3);
        const F = s.lawX ? s.lawX.forms : {}; const born = Object.keys(F).filter(k => F[k].c === c.id).map(k => ARTS.find(a => a.k === k)).filter(Boolean);
        if (!ms.length && !born.length) return h;
        let b = '<h3>CUNA DE</h3>';
        for (const a of born) b += `<div class="small">${esc(cap1(a.n))} (${fy(F[a.k].y)})</div>`;
        for (const m of ms) b += `<div class="small">${esc(cap1(m.n))} · ${esc(m.field)} · ${fy(m.y0)}${m.y1 ? '–' + fy(m.y1) : ''}</div>`;
        return insBefore(h, '<h3>HISTORIA', b) || h + b;
      } catch (e) { console.error(e); return h; }
    };
  }
})();
