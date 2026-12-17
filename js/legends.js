// Fase 17 · historia verdadera frente a historia percibida, fantasmas y acontecimientos de rareza legendaria.
// El observador conoce la verdad; los habitantes del mundo solo conocen sus versiones: la oficial (propaganda del Estado),
// la de la fe, la del pueblo y, siglos después, la de los historiadores. A veces un fantasma vuelve para revelarlo todo.
// Aparte, un catálogo de sucesos rarísimos (raro / excepcional / legendario / mítico) que salen con requisitos, no solo al azar.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype, R = PX.Renderer.prototype, T = 8;
  const GOV = PX.GOV, fmtYear = PX.fmtYear;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const alive = c => c && c.died == null;
  const has = (a, k) => !!a && a.indexOf(k) >= 0;
  const g = (ch, m, f) => (ch.female ? f : m);
  const txtOf = e => e.parts.map(p => (typeof p === 'string' ? p : (p && p.n) || '')).join('');
  const low = t => t.charAt(0).toLowerCase() + t.slice(1);
  // nombres de Estado con artículo y contracciones: «el Reino de X», «del Reino de X», «al Reino de X»
  const UP = t => t.charAt(0).toUpperCase() + t.slice(1);
  const EL = (s, f) => s.art(f) + f.name;
  const DEL = (s, f) => (s.art(f) === 'el ' ? 'del ' : 'de la ') + f.name;
  const AL = (s, f) => (s.art(f) === 'el ' ? 'al ' : 'a la ') + f.name;
  const list = (s, fs) => { const o = []; fs.forEach((f, i) => { if (i) o.push(i === fs.length - 1 ? ' y ' : ', '); o.push(s.art(f), s.rf(f)); }); return o; };
  const ORO = PX.RES ? PX.RES.findIndex(r => r.k === 'oro') : -1;

  // ═════════ los cuatro escalones de rareza
  const TI = {
    raro: { seal: '· raro', p: 0.01, ord: 1, n: 'Raros' },
    excepcional: { seal: '◇ EXCEPCIONAL', p: 0.001, ord: 2, n: 'Excepcionales' },
    legendario: { seal: '◆ LEGENDARIO', p: 0.0001, ord: 3, n: 'Legendarios' },
    mitico: { seal: '◆ MÍTICO', p: 0.00001, ord: 4, n: 'Míticos' },
  };
  const COOL = { raro: 40, excepcional: 150, legendario: 600, mitico: 99999 };

  // contexto barato, una vez por año
  let CX = null;
  const ctx = s => {
    if (CX && CX.s === s && CX.y === s.year) return CX;
    const facs = s.factions.filter(f => f.alive && f.cities.length), cs = s.cities.filter(c => c.alive);
    return (CX = { s, y: s.year, facs, cs, tot: cs.length });
  };
  const capOf = (s, f) => s.cities[f.capital] && s.cities[f.capital].alive ? s.cities[f.capital] : s.cities.find(c => c.alive && c.faction === f.id);
  const newScholar = (s, f, role, traits) => {
    const r = s.rng, fem = r.chance(0.4);
    const ch = s.newChar({ f, female: fem, born: s.year - r.int(30, 55), culture: s.cultures[f.culture], court: f.id, traits: traits || ['sabio'], boost: 'lea' });
    ch.role = role[fem ? 1 : 0]; ch.fame = (ch.fame || 0) + 5;
    return ch;
  };

  // ═════════ el catálogo de acontecimientos raros
  // det: se comprueba cada `every` años (en el año ≡ `at`) y salta cuando se da la condición.
  // pre/run: se tira el dado (p del escalón × s) y solo entonces se miran los requisitos.
  // tag: suceso que ya genera otro módulo; solo se detecta y se etiqueta.
  const CAT = [
    // ───── político
    { k: 'unif', tier: 'raro', cat: 'Político', type: 'politica', n: 'Unificación de una cultura', every: 5, at: 2, cool: 300,
      det(s, X) {
        if (!s.rng.chance(0.4)) return;
        const m = new Map();
        for (const c of X.cs) { let o = m.get(c.culture); if (!o) m.set(c.culture, o = { n: 0, fs: new Set() }); o.n++; o.fs.add(c.faction); }
        for (const [uid, o] of m) {
          const u = s.cultures[uid]; if (!u) continue;
          u._maxF = Math.max(u._maxF || 0, o.fs.size);
          if (o.fs.size !== 1 || o.n < 8 || u._maxF < 3 || u._unif) continue;
          const f = s.factions[[...o.fs][0]]; if (!f || !f.alive) continue;
          u._unif = s.year; f.prestige += 8;
          s.rareLog('unif', ['Por primera vez, todas las ciudades de la cultura ', s.ru(u), ' obedecen a un solo Estado: ', s.art(f), s.rf(f), '.'], 'Hasta entonces los suyos vivían partidos en reinos que se hacían la guerra; ahora rezan, hablan y tributan bajo una misma corona.');
          return;
        }
      } },
    { k: 'abdica', tier: 'excepcional', cat: 'Político', type: 'politica', n: 'Abdicación de un emperador', s: 2,
      pre(s, X) {
        const c = X.facs.filter(f => f.cities.length >= 12 && GOV[f.gov] && GOV[f.gov].rank >= 4 && f.ruler >= 0 && f.heir >= 0 && !s.isElective(f)).map(f => ({ f, ru: s.chars[f.ruler] }))
          .filter(o => o.ru && alive(o.ru) && !o.ru.demigod && s.age(o.ru) >= 55 && s.year - o.ru.reignStart >= 12 && alive(s.chars[o.f.heir]));
        return c.length ? s.rng.pick(c) : null;
      },
      run(s, X, o) {
        const { f, ru } = o, title = s.titleOf(ru);
        ru.deeds.push(`Abdicó voluntariamente la corona ${DEL(s, f)} (${fmtYear(s.year)}).`); ru.abdicated = s.year;
        s.rareLog('abdica', [title + ' ', s.rp(ru), ' abdica voluntariamente la corona de ', s.art(f), s.rf(f), ' en favor de su heredero. Pocos recordaban algo parecido.'], 'Tenía todo el poder del mundo y eligió dejarlo en vida. En palacio no se hablaba de otra cosa.');
        ru.reignEnd = s.year; if (!ru.epithet) ru.epithet = g(ru, 'el Renunciante', 'la Renunciante');
        if (s.onReignEnd) s.onReignEnd(f, ru);
        s.succession(f, ru);
      } },
    { k: 'mil', tier: 'mitico', cat: 'Político', type: 'dinastia', n: 'Una dinastía de mil años', every: 10, at: 6,
      det(s, X) {
        // f._dyn = { h: casa, y: año en que esa casa tomó el trono }: se reinicia si el trono cambia de casa
        for (const f of X.facs) {
          const d = f._dyn, h = s.houses[f.house]; if (!d || !h || h._mil || d.h !== f.house || s.year - d.y < 1000) continue;
          h._mil = s.year; f.prestige += 25;
          s.rareLog('mil', ['La ', s.rh(h), ' cumple mil años ininterrumpidos en el trono de ', s.art(f), s.rf(f), ': ninguna otra dinastía había durado tanto.'], 'Los cronistas llevan generaciones sin atreverse a imaginar cómo sería este reino sin ellos.');
          return;
        }
      } },
    { k: 'paz', tier: 'legendario', cat: 'Político', type: 'politica', n: 'Una paz de siglos', every: 1, at: 0, cool: 600,
      det(s, X) {
        if (s.year - s._warY < 200 || X.facs.length < 4) return;
        s._warY = s.year;
        s.rareLog('paz', ['Hace doscientos años que ningún Estado del mundo declara una guerra. Los niños de hoy no conocen a nadie que haya visto una batalla.'], 'Una paz tan larga que los historiadores dudan si creerla: lo llaman, sin saber cuánto durará, la Gran Calma.');
        for (const f of X.facs) f.prestige += 3;
      } },
    { k: 'hegem', tier: 'legendario', cat: 'Político', type: 'politica', n: 'Hegemonía mundial', every: 5, at: 3,
      det(s, X) {
        if (X.tot < 24 || X.facs.length < 4) return;
        for (const f of X.facs) {
          if (f.cities.length / X.tot < 0.5 || (f._world && s.year - f._world < 400)) continue;
          f._world = s.year; f.prestige += 20; const ru = s.chars[f.ruler];
          s.rareLog('hegem', [s.art(f, true), s.rf(f), ' controla más de la mitad de las ciudades del mundo conocido', ru ? ', bajo ' : '', ru ? s.rp(ru) : '', '.'], 'Pocas veces un solo Estado ha llegado tan lejos. Hasta sus enemigos empiezan a hablar de él como de una fuerza de la naturaleza.');
          return;
        }
      } },
    { k: 'desint', tier: 'excepcional', cat: 'Político', type: 'politica', n: 'Desintegración de una superpotencia', every: 5, at: 4,
      det(s, X) {
        for (const f of s.factions) {
          if (!f.alive) continue;
          const a = f._h || (f._h = []), old = a.length >= 2 ? a[0] : 0, n = f.cities.length;
          const hit = old >= 25 && n <= old * 0.4 && !f._desint;
          a.push(n); if (a.length > 2) a.shift();
          if (!hit) continue;
          f._desint = s.year;
          s.rareLog('desint', [s.art(f, true), s.rf(f), ' se desintegra en pocos años: de ' + old + ' ciudades le quedan ' + n + '.'], 'Pocos vieron venir tan rápido el final de la mayor potencia de su tiempo. Los cronistas hablan de «el año en que el mundo cambió de dueño».');
          return;
        }
      } },
    { k: 'unionpac', tier: 'legendario', cat: 'Político', type: 'politica', n: 'Unión pacífica de dos grandes imperios', cool: 800, tag: /^Unión de las coronas/,
      // el tamaño se mide ANTES de la unión (uniteCrowns lo anota en s._bigUnion); después el Estado resultante ya es grande
      chk: (s, e) => !!s._bigUnion && s._bigUnion.y === e.y && s._bigUnion.ids.every(id => e.parts.some(p => p && p.k === 'f' && p.id === id)) },
    // ───── económico
    { k: 'oro', tier: 'raro', cat: 'Económico', type: 'cultura', n: 'Fiebre del oro', s: 0.4, cool: 80,
      pre(s, X) { if (ORO < 0) return null; const c = X.cs.filter(c => c.level >= 1 && !c.goldY && c.res && c.res.indexOf(ORO) >= 0); return c.length ? s.rng.pick(c) : null; },
      run(s, X, c) {
        c.goldY = s.year; c.pop *= 1.4; c.cap = Math.max(c.cap || 0, c.pop * 1.2); c.stability = Math.max(0, c.stability - 0.1);
        const f = s.factions[c.faction]; if (f) { f.gold = (f.gold || 0) + 80; f.prestige += 3; }
        for (const o of s.citiesNear(c, 10)) if (o.alive && o.id !== c.id && o.level <= 2) o.pop *= 0.93;
        s.rareLog('oro', ['Fiebre del oro: se encuentran filones en las colinas de ', s.rc(c), ' y miles de aventureros abandonan sus aldeas para buscar fortuna.'], 'Los campos de alrededor se quedaron sin brazos; la ciudad, sin casas para tanta gente.');
      } },
    { k: 'supereco', tier: 'excepcional', cat: 'Económico', type: 'politica', n: 'Una ciudad más rica que los imperios', every: 10, at: 5,
      det(s, X) {
        const big = X.facs.filter(f => f.cities.length >= 15); if (!big.length) return;
        const top = Math.max(...big.map(f => f.income || 0));
        for (const f of X.facs) {
          if (f.cities.length > 3 || f._rico || !(f.income > 0) || f.income <= top) continue;
          const cap = capOf(s, f); if (!cap) continue;
          f._rico = s.year; f.prestige += 10;
          s.rareLog('supereco', [s.rc(cap), ', capital de ', s.art(f), s.rf(f), ', ya mueve más riqueza que cualquiera de los grandes imperios.'], 'Sus banqueros prestan dinero a los reyes; sus soldados son mercenarios; sus murallas, un mero detalle.');
          return;
        }
      } },
    { k: 'inflac', tier: 'raro', cat: 'Económico', type: 'desastre', n: 'Hiperinflación', s: 0.4, cool: 80,
      pre(s, X) { const c = X.facs.filter(f => f.era >= 3 && f.cities.length >= 4 && f.wars > 0); return c.length ? s.rng.pick(c) : null; },
      run(s, X, f) {
        f.gold = 0; f.prestige = Math.max(0, f.prestige - 2);
        for (const id of f.cities) { const c = s.cities[id]; if (c) c.stability = Math.max(0, c.stability - 0.12); }
        s.rareLog('inflac', ['La moneda de ', s.art(f), s.rf(f), ' pierde su valor de un día para otro: para comprar pan hay que llevar el dinero en carretillas.'], 'La corte había pagado la guerra rebajando la plata de las monedas, una vez, y otra, y otra.');
      } },
    // ───── científico y cultural
    { k: 'genio', tier: 'excepcional', cat: 'Cultural', type: 'tecnologia', n: 'Nace un genio universal', every: 5, at: 0,
      det(s, X) {
        if (!s.rng.chance(0.4)) return;
        for (const id of s.figures || []) {
          const ch = s.chars[id]; if (!ch || !ch.fig || ch._genio || ch.fig.works.length < 5) continue;
          if (new Set(ch.fig.works.map(w => w.k)).size < 2) continue;
          const f = s.factions[ch.court >= 0 ? ch.court : ch.faction]; ch._genio = s.year; ch.fame = (ch.fame || 0) + 6;
          if (!ch.epithet) ch.epithet = g(ch, 'el Universal', 'la Universal');
          s.rareLog('genio', [s.rp(ch), ', ' + (ch.role || 'sabi' + g(ch, 'o', 'a')).toLowerCase(), f ? ' de ' : '', f ? s.art(f) : '', f ? s.rf(f) : '', ', es el genio de su tiempo: ' + ch.fig.works.length + ' obras en campos que nadie creía poder dominar a la vez.'], 'Los sabios de tres reinos discuten si lo que hace es ciencia, arte o magia. Él no discute: trabaja.');
          return;
        }
      } },
    { k: 'lengua', tier: 'raro', cat: 'Cultural', type: 'tecnologia', n: 'Desciframiento de una lengua muerta', s: 0.5, cool: 80,
      pre(s, X) {
        const d = s.cultures.filter(u => !u.alive && u.died != null && s.year - u.died >= 80 && !u._deciph), fs = X.facs.filter(f => f.era >= 4);
        return d.length && fs.length ? { u: s.rng.pick(d), f: s.rng.pick(fs) } : null;
      },
      run(s, X, o) {
        const ch = newScholar(s, o.f, ['Filólogo', 'Filóloga']); o.u._deciph = s.year; o.f.tp += 30; o.f.prestige += 2;
        ch.deeds.push(`Descifró la lengua de ${o.u.name} (${fmtYear(s.year)}).`);
        s.rareLog('lengua', [s.rp(ch), ', de ', s.art(o.f), s.rf(o.f), ', consigue descifrar la lengua de la desaparecida cultura ', s.ru(o.u), ': por fin se pueden leer sus tablillas.'], 'Durante siglos fueron signos sin sentido grabados en piedras que los pastores usaban de mojones.');
      } },
    { k: 'biblio', tier: 'excepcional', cat: 'Cultural', type: 'tecnologia', n: 'Hallazgo de una biblioteca perdida', s: 1.2,
      pre(s, X) { const c = (s.sites || []).filter(m => m.books && m.books.length && !m._found && (!m.alive || m.books.length >= 2)); return c.length ? s.rng.pick(c) : null; },
      run(s, X, m) {
        const best = m.books.reduce((a, b) => (b.era > a.era ? b : a)), near = X.facs.filter(f => f.era < best.era && f.cities.some(id => Math.hypot(s.cities[id].x - m.x, s.cities[id].y - m.y) < 50));
        m._found = s.year; const f = near.length ? s.rng.pick(near) : null; if (f) { f.tp += Math.max(40, (best.tp - f.tp) * 0.3); f.prestige += 3; }
        s.rareLog('biblio', [m.alive ? 'Tras un muro falso de ' : 'Entre las ruinas de ', { k: 'm', id: m.id, n: m.name }, ' aparece una biblioteca olvidada con los libros de ', best.n, '.', f ? ' Los sabios de ' : '', f ? s.art(f) : '', f ? s.rf(f) : '', f ? ' acuden a copiarlos.' : ''], 'Los monjes que la escondieron murieron sin contar dónde. Lo que contienen reescribe lo que se creía saber.');
      } },
    { k: 'olvidada', tier: 'excepcional', cat: 'Cultural', type: 'cultura', n: 'Descubrimiento de una civilización olvidada', s: 1,
      pre(s, X) {
        const d = s.cities.filter(c => !c.alive && (c.peak || 0) >= 1500 && c.destroyed != null && s.year - c.destroyed >= 200 && !c._redisc);
        if (!d.length) return null; const c = s.rng.pick(d);
        const fs = X.facs.filter(f => f.era >= 2).map(f => ({ f, d: Math.min(...f.cities.map(id => Math.hypot(s.cities[id].x - c.x, s.cities[id].y - c.y))) })).filter(o => o.d < 70).sort((a, b) => a.d - b.d);
        return fs.length ? { c, f: fs[0].f } : null;
      },
      run(s, X, o) {
        const u = s.cultures[o.c.culture]; o.c._redisc = s.year; o.f.tp += 25 + o.f.era * 8; o.f.prestige += 4;
        s.rareLog('olvidada', ['Exploradores de ', s.art(o.f), s.rf(o.f), ' descubren bajo la maleza las ruinas de ', s.rc(o.c), u ? ', ciudad de la olvidada cultura ' : ', una ciudad olvidada', u ? s.ru(u) : '', ': calles, templos y silos de una civilización de la que nadie guardaba memoria.'], 'Los campesinos de la comarca llevaban siglos construyendo sus casas con sus piedras sin saberlo.');
      } },
    { k: 'circun', tier: 'legendario', cat: 'Cultural', type: 'cultura', n: 'La primera vuelta al mundo', s: 15, once: true,
      pre(s, X) { if (s.maxEra < 6) return null; const c = X.facs.filter(f => f.era >= 6 && f.cities.some(id => s.cities[id].coastal)); return c.length ? s.rng.pick(c) : null; },
      run(s, X, f) {
        const port = f.cities.map(id => s.cities[id]).find(c => c.coastal), r = s.rng, fem = r.chance(0.25);
        const ch = s.newChar({ f, female: fem, born: s.year - r.int(32, 50), culture: s.cultures[f.culture], city: port, court: f.id, traits: ['valiente', 'sabio'], boost: 'mar' });
        ch.role = 'Navegante'; ch.fame = (ch.fame || 0) + 10; f.prestige += 15; f.tp += 80;
        ch.deeds.push(`Dio la primera vuelta al mundo (${fmtYear(s.year)}).`);
        s.rareLog('circun', [s.rp(ch), ' regresa a ', s.rc(port), ' tras dar la primera vuelta completa al mundo: salió con cinco barcos y vuelve con uno.'], 'Los que se quedaron en tierra juraban que el mar acababa en un precipicio. Los marineros que volvieron dicen que no acaba nunca.');
      } },
    // ───── natural
    { k: 'sinverano', tier: 'excepcional', cat: 'Natural', type: 'desastre', n: 'El año sin verano', s: 1,
      pre(s, X) { return X.tot >= 8 ? true : null; },
      run(s, X) {
        s.addAshfall(null, null, null, 0.3);
        for (const c of X.cs) { c.pop *= 0.94; c.stability = Math.max(0, c.stability - 0.08); }
        s.rareLog('sinverano', ['Es el año sin verano: la nieve cae en pleno estío, las cosechas se pudren en el campo y el hambre recorre el mundo entero.'], r0(s, ['Nadie supo explicarlo entonces: los cronistas hablan de un velo oscuro sobre el sol.', 'Los campesinos de todas las tierras comieron semillas, cortezas y, dicen, hasta los zapatos.']));
      } },
    { k: 'tsunami', tier: 'raro', cat: 'Natural', type: 'desastre', n: 'Un gran tsunami', s: 0.4, cool: 80,
      pre(s, X) { const c = X.cs.filter(c => c.coastal && c.level >= 2); return c.length ? s.rng.pick(c) : null; },
      run(s, X, c) {
        c.pop *= 0.55; c.stability = Math.max(0, c.stability - 0.25); if (c.level > 0 && s.rng.chance(0.5)) c.level--;
        for (const o of s.citiesNear(c, 8)) if (o.alive && o.id !== c.id && o.coastal) o.pop *= 0.8;
        s.rareLog('tsunami', ['Una ola gigantesca arrasa la costa y borra el puerto de ', s.rc(c), ': el mar se retiró y, un rato después, volvió.'], 'Los que se internaron a mirar los peces varados en la arena no tuvieron tiempo de huir.');
      } },
    { k: 'meteoro', tier: 'legendario', cat: 'Natural', type: 'desastre', n: 'Impacto de meteorito', s: 4,
      pre(s, X) { const c = X.cs.filter(c => c.level >= 1 && c.id !== (s.factions[c.faction] || {}).capital); return c.length ? s.rng.pick(c) : null; },
      run(s, X, c) {
        c.pop *= 0.1; c.level = Math.max(0, c.level - 2); c.stability = 0.1; c.crater = s.year; if (c.wonders && s.rng.chance(0.5)) c.wonders = [];
        s.rareLog('meteoro', ['Una bola de fuego cruza el cielo y se estrella junto a ', s.rc(c), ': la ciudad queda reducida a un anillo de ruinas alrededor de un cráter humeante.'], 'Quienes sobrevivieron lo llamaron castigo; siglos después, los sabios hablarán de «piedras caídas del cielo».');
      } },
    // ───── sobrenatural
    { k: 'oraculo', tier: 'raro', cat: 'Sobrenatural', type: 'religion', n: 'Un oráculo famoso', s: 0.2, cool: 150,
      pre(s, X) { const c = X.cs.filter(c => c.level >= 2 && !c.oracle && s.religions[c.religion] && !s.religions[c.religion].folk); return c.length ? s.rng.pick(c) : null; },
      run(s, X, c) {
        const r = s.rng, f = s.factions[c.faction]; c.oracle = { y: s.year }; if (f) f.prestige += 3;
        const k = s.citiesNear(c, 40).filter(o => o.alive && o.id !== c.id && o.level <= 2 && o.id !== (s.factions[o.faction] || {}).capital);
        let extra = '';
        if (k.length) { const t = r.pick(k); (s.oraProphs || (s.oraProphs = [])).push({ y: s.year, c: t.id, t: `De ${t.name} saldrá quien someta a sus vecinos`, done: false }); extra = ` Su primera profecía, «De ${t.name} saldrá quien someta a sus vecinos», hace reír a los poderosos.`; }
        s.rareLog('oraculo', ['En ', s.rc(c), ' se hace famoso un oráculo: de todo el mundo llegan peregrinos a consultarlo.', extra], 'Habla en versos que nadie entiende hasta que ya es tarde.');
      } },
    { k: 'profecia', tier: 'legendario', cat: 'Sobrenatural', type: 'religion', n: 'Se cumple una profecía milenaria', every: 5, at: 1,
      det(s, X) {
        for (const p of s.oraProphs || []) {
          if (p.done) continue; const c = s.cities[p.c];
          if (s.year - p.y > 500 && (!c || !c.alive)) { p.done = true; continue; }
          if (!c || !c.alive || s.year - p.y < 60) continue;
          const f = s.factions[c.faction]; if (!f || !f.alive || f.capital !== c.id || f.cities.length < 12) continue;
          p.done = true; f.prestige += 12;
          s.rareLog('profecia', ['Se cumple la profecía del oráculo, dicha hace ' + (s.year - p.y) + ' años: «' + p.t + '». ', s.rc(c), ' es hoy capital de ', s.art(f), s.rf(f), '.'], 'Los sacerdotes que la recordaban murieron hace generaciones; la memoria del oráculo, en cambio, no.');
          return;
        }
      } },
    { k: 'prodigio', tier: 'excepcional', cat: 'Sobrenatural', type: 'desastre', n: 'Un prodigio visto por todos los pueblos', s: 1,
      pre(s, X) {
        const by = new Map(); for (const f of X.facs) if (!by.has(f.culture)) by.set(f.culture, f);
        return by.size >= 3 ? s.rng.shuffle([...by.values()]).slice(0, 4) : null;
      },
      run(s, X, fs) {
        const r = s.rng, what = r.pick(['Una estrella se enciende a plena luz del día', 'El cielo se tiñe de rojo durante tres noches seguidas', 'Una lluvia de estrellas incendia el firmamento entero']);
        for (const f of fs) f.prestige += 2;
        s.rareLog('prodigio', [what + ' y se ve a la vez desde ', ...list(s, fs), '.'], 'Cada pueblo lo interpretó a su manera, pero ninguno dudó de que se lo decían a él.');
        const f = r.pick(fs), rel = s.religions[f.religion], cap = capOf(s, f);
        if (rel && !rel.folk && cap && s.newSect && r.chance(0.5)) s.newSect(rel, cap, 'milenaristas');
      } },
    { k: 'encuentro', tier: 'mitico', cat: 'Sobrenatural', type: 'religion', n: 'Se encuentran dos semidioses', every: 5, at: 3,
      det(s, X) {
        const gods = (s.demigods || []).map(id => s.chars[id]).filter(c => alive(c) && c.demigod && c.demigod.phase !== 'fieles');
        const spot = ch => { const f = ch.rulerOf >= 0 && ch.reignEnd == null ? s.factions[ch.rulerOf] : null; const c = s.cities[f && f.alive ? f.capital : ch.demigod.city]; return c && c.alive ? c : null; };
        for (let i = 0; i < gods.length; i++) for (let j = i + 1; j < gods.length; j++) {
          const a = gods[i], b = gods[j], ca = spot(a), cb = spot(b), key = a.id + '-' + b.id;
          if (!ca || !cb || Math.hypot(ca.x - cb.x, ca.y - cb.y) > 35 || (s._meet || (s._meet = {}))[key]) continue;
          const route = s.mythology && s.mythology.mode !== 'off' && ca.id !== cb.id && s.routes.find(rt => !rt.blocked && !rt.dead && rt.v >= 1 &&
            (rt.a === ca.id && rt.b === cb.id || rt.b === ca.id && rt.a === cb.id));
          const contact = ca.id === cb.id || !!route;
          if (!contact && (s.mythology?.mode === 'active' || s.mythology?.mode === 'shadow')) s.mythRejectEncounter?.(key, ca);
          if (s.mythology?.mode === 'active' && !contact) continue;
          s.rareExposure?.('encuentro', 'eligiblePair');
          s._meet[key] = s.year; a.fame = (a.fame || 0) + 3; b.fame = (b.fame || 0) + 3;
          const event = s.rareLog('encuentro', [s.rp(a), ' y ', s.rp(b), ', dos semidioses vivos, se encuentran frente a frente en ', s.rc(ca), '.'], 'Los sacerdotes de las dos fes contuvieron el aliento: nunca el mundo había alojado a dos dioses a la vez, y nadie sabía qué esperar.');
          if (contact) s.mythSupernatural?.('encounter', key, ca, event, [{ k: 'p', id: a.id }, { k: 'p', id: b.id }, { k: 'c', id: cb.id }],
            'rareStep.encuentro', [], { otherCity: cb.id, route: route?.key ?? null, famePerPerson: 3 });
          return;
        }
      } },
    { k: 'fantasma', tier: 'legendario', cat: 'Sobrenatural', type: 'religion', n: 'Un fantasma revela la verdad', ext: true },
    // ───── sucesos que ya generan otros módulos: aquí solo se detectan y se etiquetan
    { k: 'semidios', tier: 'excepcional', cat: 'Sobrenatural', type: 'religion', n: 'Aparece un semidiós', tag: /a quien sus fieles llaman (hijo|hija) de los dioses/ },
    { k: 'reencarna', tier: 'legendario', cat: 'Sobrenatural', type: 'religion', n: 'Reencarnación de un personaje legendario', tag: /que ha vuelto como prometió/ },
    { k: 'dioses', tier: 'excepcional', cat: 'Sobrenatural', type: 'guerra', n: 'La guerra de los dioses', tag: /^La guerra de los dioses/ },
    { k: 'artefacto', tier: 'raro', cat: 'Sobrenatural', type: 'cultura', n: 'Un artefacto de origen desconocido', tag: /campesinos de .* desentierran/ },
    { k: 'eclipse', tier: 'raro', cat: 'Natural', type: 'desastre', n: 'Un eclipse detiene una guerra', tag: /Aterrados, los dos bandos deponen las armas/ },
    { k: 'volcan', tier: 'raro', cat: 'Natural', type: 'desastre', n: 'Un volcán sepulta una ciudad', tag: /sepultan media ciudad/ },
    { k: 'cometa', tier: 'raro', cat: 'Natural', type: 'tecnologia', n: 'Se calcula la órbita de un cometa', tag: /calcula la órbita del cometa/ },
  ];
  function r0(s, a) { return s.rng.pick(a); }
  const BY = {}; for (const d of CAT) BY[d.k] = d;
  PX.RARE = CAT; PX.RARE_TIERS = TI;

  // ═════════ registrar y rotular un suceso raro
  P.markRare = function (e, k) {
    const d = BY[k], tier = d.tier;
    this.rareExposure?.(k, d.tag ? 'tagged' : 'natural');
    e.rare = tier; e.rareK = k;
    if (tier !== 'raro') e.great = true;
    if (tier === 'legendario' || tier === 'mitico') { e.rareBig = true; if (e.imp < 4) { e.imp = 4; if (this.toastQ.indexOf(e) < 0) this.toastQ.push(e); } }
    else if (tier === 'excepcional' ? e.imp < 3 : e.imp < 2) e.imp = tier === 'excepcional' ? 3 : 2;
    const a = this.rareSeen || (this.rareSeen = []);
    a.push({ k, y: this.year, tier, txt: txtOf(e), ev: e.id });
    if (a.length > 400) a.splice(0, a.length - 400);
    (this.rareCool || (this.rareCool = {}))[k] = this.year; this.rareLast = this.year;
    const N = this.rareN || (this.rareN = {}); N[k] = (N[k] || 0) + 1;
  };
  P.rareLog = function (k, parts, why, type) {
    const d = BY[k], e = this.log(d.tier === 'raro' ? 2 : 3, type || d.type || 'cultura', parts, why);
    if (e) this.markRare(e, k);
    else { (this.rareCool || (this.rareCool = {}))[k] = this.year; this.rareLast = this.year; }
    return e;
  };
  if (P.uniteCrowns) {
    const _uc = P.uniteCrowns;
    P.uniteCrowns = function (keep, lose) {
      try {
        const big = f => f && (f.peakCities || 0) >= 12 && f.cities.length >= 10 && GOV[f.gov] && GOV[f.gov].rank >= 3;
        this._bigUnion = big(keep) && big(lose) ? { y: this.year, ids: [keep.id, lose.id] } : null;
      } catch (e) { this._bigUnion = null; }
      return _uc.apply(this, arguments);
    };
  }
  // tope global: ~1-2 raros por siglo y como mucho un excepcional o superior cada 60 años
  P.rareOk = function (tier) {
    const a = this.rareSeen || [], y = this.year;
    if (tier === 'raro') { let n = 0; for (let i = a.length - 1; i >= 0 && y - a[i].y < 100; i--) if (a[i].tier === 'raro') n++; return n < 2; }
    for (let i = a.length - 1; i >= 0 && y - a[i].y < 60; i--) if (a[i].tier !== 'raro') return false;
    return true;
  };
  // etiqueta lo que otros módulos han escrito en la crónica
  P.rareScan = function () {
    const ch = this.chron; if (!ch.length) return;
    if (this._rareId == null) { this._rareId = ch[ch.length - 1].id; return; }
    const news = []; for (let i = ch.length - 1; i >= 0 && ch[i].id > this._rareId; i--) news.push(ch[i]);
    this._rareId = ch[ch.length - 1].id;
    for (const e of news) {
      if (e.rare) continue;
      const t = txtOf(e);
      for (const d of CAT) if (d.tag && d.tag.test(t) && (!d.chk || d.chk(this, e, t)) && (d.tier === 'excepcional' || this.rareOk(d.tier)) && !(d.cool != null && (this.rareCool || {})[d.k] != null && this.year - this.rareCool[d.k] < d.cool)) { this.markRare(e, d.k); break; }
    }
  };

  // ═════════ el paso anual del catálogo
  P.rareStep = function () {
    const r = this.rng, y = this.year;
    const X = ctx(this), cool = this.rareCool || {};
    for (const f of X.facs) if (!f._dyn || f._dyn.h !== f.house) f._dyn = { h: f.house, y };
    if (y < 30) return;
    if (this._warY == null || X.facs.some(f => f.wars > 0)) this._warY = y;
    for (const d of CAT) {
      if (d.tag || d.ext) continue;
      if (d.once && cool[d.k] != null) continue;
      if (cool[d.k] != null && y - cool[d.k] < (d.cool != null ? d.cool : COOL[d.tier])) continue;
      if (d.det) {
        if (y % d.every === d.at && this.rareOk(d.tier)) { this.rareExposure?.(d.k, 'pulse'); d.det(this, X); }
        continue;
      }
      if (d.tier === 'raro' && y - (this.rareLast || -99) < 6) continue;
      if (!this.rareOk(d.tier)) continue;
      this.rareExposure?.(d.k, 'gate');
      if (!r.chance(TI[d.tier].p * (d.s || 1) * Math.pow(0.5, Math.floor(((this.rareN || {})[d.k] || 0) / 3)))) continue;
      this.rareExposure?.(d.k, 'rollHit');
      const o = d.pre(this, X); if (!o) continue;
      this.rareExposure?.(d.k, 'eligibleAfterRoll');
      d.run(this, X, o);
    }
  };

  // ═════════ la verdad y las versiones
  const WHO = { oficial: 'Versión oficial', fe: 'Tradición de la fe', pueblo: 'Lo que dice el pueblo', historiadores: 'Los historiadores' };
  const KIND = { muerte: 'Una muerte envuelta en dudas', guerra: 'El primer golpe', caida: 'La caída de un imperio', partida: 'La partida de un semidiós', falsificacion: 'Un documento falso', fundacion: 'El mito fundacional', negacion: 'Una matanza negada', desaparicion: 'Una desaparición' };
  P.mkMyth = function (o) {
    const ms = this.myths || (this.myths = []);
    const m = { id: (this.mythN = (this.mythN || 0) + 1), y: this.year, ev: o.ev == null ? null : o.ev, sub: o.sub, sk: o.sk || 'p', fs: o.fs || [], k: o.k, real: o.real, versions: o.versions || [], revealed: null, cons: o.cons || [] };
    this.pinEvent(m.ev);
    ms.push(m); if (ms.length > 450) ms.splice(0, ms.length - 400);
    return m;
  };
  P.mythsFor = function (sk, id) { return (this.myths || []).filter(m => (m.sk === sk && m.sub === id) || (sk === 'f' && m.fs.indexOf(id) >= 0)); };
  P.evNear = function (pred) { const c = this.chron; for (let i = c.length - 1; i >= 0 && i > c.length - 40; i--) if (pred(c[i])) return c[i].id; return null; };
  const hasP = (e, id) => e.parts.some(p => p && p.k === 'p' && p.id === id);
  const hasF = (e, id) => e.parts.some(p => p && p.k === 'f' && p.id === id);
  P.mythBlame = function (f, foe, why, war) {
    // la versión oficial culpa a un Estado extranjero: opinión negativa y, a veces, crisis o guerra
    const rl = this.getRel(f.id, foe.id); rl.op = Math.max(-100, rl.op - 20);
    if (this.addMemory && f.culture !== foe.culture) { try { this.addMemory(f.culture, 'traicion', 30, { tgt: foe.id, tc: foe.culture, name: foe.name }); } catch (er) { /* sin memoria */ } }
    if (rl.st === 'guerra' || !foe.alive || f.overlord === foe.id || foe.overlord === f.id || f.cities.length < 3 || !this.rng.chance(0.2)) return;
    if (war && this.rng.chance(0.5)) this.startWar([f], [foe], 'conquista', { cause: { k: 'mito', why } });
    else { rl.op = Math.max(-100, rl.op - 15); this.log(2, 'politica', ['Crisis diplomática: ', this.art(f), this.rf(f), ' expulsa a los embajadores de ', this.art(foe), this.rf(foe), '.'], why); }
  };

  // — muerte envuelta en dudas (soberanos): asesinato, batalla, mar…
  const DEATH = { asesinato: 0.55, ejecutado: 0.2, batalla: 0.2, duelo: 0.25, naufragio: 0.5 };
  P.mythDeath = function (ch, f, cause) {
    const r = this.rng, p = DEATH[cause];
    if (!p || !r.chance(p) || (f.cities.length < 2 && (f.peakCities || 0) < 3) || this.mythsFor('p', ch.id).length) return;
    const y = this.year, F = f.name, N = ch.name, ar = this.art(f), succ = this.chars[f.ruler] && this.chars[f.ruler].id !== ch.id && alive(this.chars[f.ruler]) ? this.chars[f.ruler] : null;
    const war = this.wars.find(w => w.active && (has(w.att, f.id) || has(w.def, f.id)));
    let foe = war ? this.factions[has(war.att, f.id) ? war.def[0] : war.att[0]] : null;
    if (!foe || !foe.alive) foe = f.neighbors.map(i => this.factions[i]).filter(o => o && o.alive).sort((a, b) => ((this.peekRel(f.id, a.id) || { op: 0 }).op) - ((this.peekRel(f.id, b.id) || { op: 0 }).op))[0] || null;
    let real, vs = [];
    if (cause === 'asesinato') real = succ && r.chance(0.6) ? `${N} fue envenenad${g(ch, 'o', 'a')} por orden de su propio sucesor, ${succ.name}, que no quiso esperar a heredar.` : `${N} murió a manos de un noble de su corte, que temía perder sus privilegios; ningún enemigo extranjero tuvo parte.`;
    else if (cause === 'batalla') real = `${N} no cayó al frente de sus tropas, como se cuenta: murió por una flecha perdida mientras huía del campo.`;
    else if (cause === 'ejecutado') real = `${N} fue ejecutad${g(ch, 'o', 'a')} tras un juicio amañado por quienes iban a repartirse su herencia.`;
    else if (cause === 'duelo') real = `El duelo en que murió ${N} estaba amañado: su rival llevaba semanas pagado por la corte.`;
    else real = `El barco de ${N} no se hundió por la tormenta: el capitán sobrecargó la bodega con mercancía propia y se negó a aligerarla.`;
    const blame = foe && cause !== 'naufragio' && r.chance(0.7);
    vs.push({ who: 'oficial', by: f.id, y, blame: blame ? foe.id : null, txt: blame ? (cause === 'batalla' ? `${N} cayó traicionad${g(ch, 'o', 'a')} por los espías ${DEL(this, foe)}.` : `${N} fue víctima de una conjura ${DEL(this, foe)}.`) : `${N} murió como había vivido: sirviendo a su pueblo hasta el último aliento.` });
    const rel = this.religions[f.religion];
    if (rel && !rel.folk && r.chance(0.45)) { const back = has(ch.traits, 'piadoso') || r.chance(0.5); vs.push({ who: 'fe', by: rel.id, y, returns: back, saint: !back, txt: back ? `${N} no murió: ascendió al cielo y volverá en la hora de mayor necesidad.` : `${N} es ${g(ch, 'un mártir', 'una mártir')} de la fe, y su sangre limpió los pecados del reino.` }); }
    if (r.chance(0.7)) vs.push({ who: 'pueblo', by: f.id, y, txt: succ && r.chance(0.5) ? `En las tabernas se dice que lo mandó matar ${succ.name}.` : (ch.spouses || []).length ? `Dicen que ${g(ch, 'su esposa', 'su esposo')} tuvo algo que ver.` : 'Dicen que hay cosas que el palacio no cuenta.' });
    const m = this.mkMyth({ ev: this.evNear(e => hasP(e, ch.id)), sub: ch.id, sk: 'p', fs: [f.id], k: 'muerte', real, versions: vs });
    ch.deeds.push('Su muerte quedó envuelta en versiones contradictorias.');
    // consecuencias
    if (blame) {
      m.cons.push(`${UP(EL(this, f))} y ${EL(this, foe)} quedan enemistados.`);
      this.log(3, 'politica', [ar.charAt(0).toUpperCase() + ar.slice(1), this.rf(f), ' acusa a ', this.art(foe), this.rf(foe), ' de la muerte de ', this.rp(ch), '.'], 'Los cronistas oficiales lo repetirán durante generaciones.');
      this.mythBlame(f, foe, `${UP(EL(this, f))} culpaba ${AL(this, foe)} de la muerte de ${N}.`, true);
    }
    const fv = vs.find(v => v.who === 'fe'), cap = capOf(this, f);
    if (fv && cap) {
      if (fv.saint && this.newSect && r.chance(0.5)) { this.newSect(rel, cap, 'culto', ch); m.cons.push(`Nace una veneración en torno a ${N}.`); }
      if (fv.returns) {
        f.restor = { ch: ch.id, y }; m.cons.push(`Surge un movimiento que aguarda el regreso de ${N}.`);
        if (this.addMemory) { try { this.addMemory(f.culture, 'edad_dorada', 40, { name: `el reinado de ${N}` }); } catch (er) { /* sin memoria */ } }
        if (r.chance(0.4)) this.log(2, 'religion', ['En ', this.rc(cap), ' crece el movimiento de quienes aguardan el regreso de ', this.rp(ch), '.'], 'Cada año se deja un asiento vacío en su mesa.');
      }
    }
    return m;
  };

  // — el primer golpe de una guerra
  const _sw = P.startWar;
  P.startWar = function (att, def, type, extra) {
    const war = _sw.call(this, att, def, type, extra);
    try {
      if (war && type === 'conquista' && this.rng.chance(0.05) && att[0] && def[0] && !(extra && extra.cause)) {
        const A = att[0], D = def[0], y = this.year;
        this.mkMyth({ ev: this.nextEid - 1, sub: A.id, sk: 'f', fs: [A.id, D.id], k: 'guerra', real: `Fue ${EL(this, A)} quien buscó el pretexto: el incidente en la frontera lo provocaron sus propios soldados, vestidos con ropas ${DEL(this, D)}.`,
          versions: [{ who: 'oficial', by: A.id, y, blame: D.id, txt: `Los hombres ${DEL(this, D)} atacaron primero una caravana indefensa.` }, { who: 'oficial', by: D.id, y, blame: A.id, txt: `Fue una emboscada: ${EL(this, A)} llevaba años preparando la invasión.` }], cons: [`Cada bando cuenta la guerra a su manera.`] });
        const rl = this.getRel(A.id, D.id); rl.grief += 10;
      }
    } catch (e) { console.error(e); }
    return war;
  };

  // — negacionismo tras una matanza o una derrota
  const _ew = P.endWar;
  P.endWar = function (war, outcome) {
    const res = _ew.call(this, war, outcome);
    try {
      if ((outcome === 'A' || outcome === 'D') && war.captured >= 3 && this.rng.chance(0.1)) {
        const W = this.factions[outcome === 'A' ? war.att[0] : war.def[0]], L = this.factions[outcome === 'A' ? war.def[0] : war.att[0]], c = this.cities[war.target] || (L && this.cities[L.capital]);
        if (W && L && c) {
          this.mkMyth({ ev: this.evNear(e => e.parts.some(p => p && p.k === 'w' && p.id === war.id)), sub: W.id, sk: 'f', fs: [W.id, L.id], k: 'negacion', real: `${c.name} fue saqueada durante tres días y buena parte de sus habitantes pasada a cuchillo.`,
            versions: [{ who: 'oficial', by: W.id, y: this.year, txt: `${c.name} se rindió sin resistencia y fue tratada con clemencia.` }, { who: 'pueblo', by: L.id, y: this.year, txt: `Las familias de ${c.name} no olvidan lo que vieron aquellos días.` }], cons: [`${UP(EL(this, L))} no perdona la afrenta.`] });
          this.getRel(W.id, L.id).grief += 15;
          if (this.addMemory && W.culture !== L.culture) { try { this.addMemory(L.culture, 'humillacion', 40, { tgt: W.id, tc: W.culture, name: W.name }); } catch (er) { /* sin memoria */ } }
        }
      }
    } catch (e) { console.error(e); }
    return res;
  };

  // — la caída de un gran Estado
  const _df = P.destroyFaction;
  P.destroyFaction = function (f) {
    const res = _df.call(this, f);
    try {
      const r = this.rng, y = this.year;
      if (((f.peakCities || 0) >= 10 || ((f.peakCities || 0) >= 8 && f.era >= 3)) && r.chance(0.4) && f.merged == null) {
        const nb = f.neighbors.map(i => this.factions[i]).filter(o => o && o.alive).sort((a, b) => b.cities.length - a.cities.length)[0], rel = this.religions[f.religion];
        const vs = [];
        if (nb) { vs.push({ who: 'oficial', by: nb.id, y, txt: `Nuestros ejércitos liberaron a sus pueblos de la tiranía.` }); nb.prestige += 3; }
        if (rel && !rel.folk && r.chance(0.7)) vs.push({ who: 'fe', by: rel.id, y, txt: 'Fue el castigo de los dioses por la soberbia de sus reyes.' });
        vs.push({ who: 'pueblo', by: nb ? nb.id : f.id, y, txt: 'Un general traidor abrió las puertas del reino a cambio de oro.' });
        this.mkMyth({ ev: this.evNear(e => hasF(e, f.id)), sub: f.id, sk: 'f', fs: nb ? [f.id, nb.id] : [f.id], k: 'caida', real: r.pick([`${UP(EL(this, f))} cayó por dentro: sus gobernadores vendieron las provincias una a una y nadie quiso defender lo que ya no era suyo.`, `Nadie conquistó ${EL(this, f)}: se vació cuando los campesinos dejaron de pagar tributo.`, `Una epidemia silenciada por la corte mató a media nobleza antes de que llegara el primer enemigo.`]), versions: vs });
      }
    } catch (e) { console.error(e); }
    return res;
  };

  // — la partida de un semidiós
  if (P.demiLeave) {
    const _dl = P.demiLeave;
    P.demiLeave = function (ch, done) {
      const fid = ch.rulerOf >= 0 && ch.reignEnd == null ? ch.rulerOf : -1;
      const res = _dl.call(this, ch, done);
      try {
        const r = this.rng, y = this.year, f = this.factions[fid], rel = this.religions[ch.demigod && ch.demigod.rel];
        if (r.chance(0.7)) {
          const vs = [];
          if (rel) vs.push({ who: 'fe', by: rel.id, y, returns: true, txt: `${ch.name} ascendió y volverá cuando el mundo lo necesite.` });
          if (f) vs.push({ who: 'oficial', by: f.id, y, txt: `${ch.name} designó heredero antes de partir: así lo atestiguan sus generales.` });
          vs.push({ who: 'pueblo', by: f ? f.id : (this.cities[ch.demigod.city] || {}).faction, y, txt: r.pick(['Dicen que sus propios generales lo mataron de noche.', 'Dicen que se cansó de los hombres y se fue a vivir entre las montañas.']) });
          this.mkMyth({ ev: this.evNear(e => e.dios && hasP(e, ch.id)), sub: ch.id, sk: 'p', fs: f ? [f.id] : [], k: 'partida', versions: vs,
            real: r.chance(0.6) ? `${ch.name} murió de fiebre una noche; sus discípulos ocultaron el cadáver y difundieron la historia de la ascensión.` : `${ch.name} se marchó de verdad, hacia un lugar que ningún mapa recoge, y no volverá.` });
        }
      } catch (e) { console.error(e); }
      return res;
    };
  }

  // — muertes: soberanos y exploradores perdidos
  const _kill = P.kill;
  P.kill = function (ch, cause) {
    const was = ch && ch.died == null && !ch.demigod, f = was && ch.rulerOf >= 0 ? this.factions[ch.rulerOf] : null, ruled = !!(f && f.alive && f.ruler === ch.id);
    const res = _kill.call(this, ch, cause);
    try {
      if (was && ch.died != null) {
        if (ruled) this.mythDeath(ch, f, cause);
        else if (cause === 'naufragio' && ch.fig && (ch.fame || 0) >= 3 && this.rng.chance(0.45) && !this.mythsFor('p', ch.id).length) {
          const fa = this.factions[ch.court >= 0 ? ch.court : ch.faction], y = this.year;
          this.mkMyth({ sub: ch.id, sk: 'p', fs: fa ? [fa.id] : [], k: 'desaparicion', real: `${ch.name} no se perdió en la tormenta: sus marineros se amotinaron, se repartieron las provisiones y volvieron por otra ruta sin decir nada.`,
            versions: [{ who: 'pueblo', by: fa ? fa.id : 0, y, txt: `Los marineros juran haber visto sus velas en el horizonte en las noches de niebla.` }].concat(fa ? [{ who: 'oficial', by: fa.id, y, txt: `${ch.name} murió como un héroe, abriendo camino para los que vengan después.` }] : []) });
        }
      }
    } catch (e) { console.error(e); }
    return res;
  };

  // — forjas y mitos fundacionales
  P.mythForge = function (X) {
    const r = this.rng, y = this.year, fs = X.facs.filter(f => f.era >= 2 && f.cities.length >= 4);
    if (!fs.length) return;
    const f = r.pick(fs), tg = f.neighbors.map(i => this.factions[i]).filter(o => o && o.alive && o.mil < f.mil * 1.3 && f.overlord !== o.id)[0];
    if (!tg) return;
    // distancia de cada ciudad objetivo a la más cercana propia, calculada una vez (no en cada comparación)
    const dmin = new Map();
    const dOf = c => { let d = dmin.get(c.id); if (d == null) { d = Math.min(...f.cities.map(i => Math.hypot(this.cities[i].x - c.x, this.cities[i].y - c.y))); dmin.set(c.id, d); } return d; };
    const k = tg.cities.map(id => this.cities[id]).filter(c => c && c.alive).sort((a, b) => dOf(a) - dOf(b))[0];
    if (!k) return;
    const nm = PX.Lang.male(this.cultures[f.culture].lang, r), doc = `Donación de ${nm}`;
    const m = this.mkMyth({ sub: f.id, sk: 'f', fs: [f.id, tg.id], k: 'falsificacion', real: `La «${doc}» la redactó hace pocos años un monje de la cancillería ${DEL(this, f)}; ${nm} nunca existió.`,
      versions: [{ who: 'oficial', by: f.id, y, txt: `Un decreto antiguo de ${nm} concede ${k.name} y su comarca ${AL(this, f)}.` }, { who: 'pueblo', by: tg.id, y, txt: 'Dicen que el pergamino huele todavía a tinta fresca.' }], cons: [`${UP(EL(this, f))} reclama ${k.name} en nombre de la «${doc}».`] });
    m.forge = { f: f.id, g: tg.id, c: k.id, nm: doc };
    this.log(2, 'politica', [this.art(f, true), this.rf(f), ` presenta la «${doc}», un antiguo decreto que le daría derecho sobre `, this.rc(k), ', ciudad de ', this.art(tg), this.rf(tg), '.'], 'Los escribas de la otra corte se rieron del documento. Los de esta lo consideraron suficiente.');
    this.mythBlame(f, tg, `${UP(EL(this, f))} esgrimía la «${doc}» para reclamar ${k.name}.`, false);
    if (this.getRel(f.id, tg.id).st !== 'guerra' && r.chance(0.35)) this.startWar([f], [tg], 'conquista', { name: `Guerra de la ${doc}`, target: k, cause: { k: 'falso', why: `${UP(EL(this, f))} esgrimía la «${doc}» para reclamar ${k.name}.` } });
  };
  P.mythFound = function (X) {
    const r = this.rng, y = this.year, fs = X.facs.filter(f => !f._fmyth && y - f.founded >= 150 && f.cities.length >= 3 && f.rulers && f.rulers.length && this.chars[f.rulers[0]]);
    if (!fs.length) return;
    const f = r.pick(fs), fo = this.chars[f.rulers[0]], cap = capOf(this, f); if (!cap) return;
    f._fmyth = y; f.prestige += 5;
    const vs = [{ who: 'oficial', by: f.id, y, txt: `${UP(EL(this, f))} nació cuando los dioses guiaron a ${fo.name}, ${g(fo, 'hijo', 'hija')} de una divinidad, hasta ${cap.name}.` }];
    if (r.chance(0.4)) vs.push({ who: 'pueblo', by: f.id, y, txt: `Los abuelos cuentan que ${g(fo, 'el primero', 'la primera')} de sus reyes era ${g(fo, 'un simple pastor con suerte', 'una simple pastora con suerte')}.` });
    this.mkMyth({ sub: f.id, sk: 'f', fs: [f.id], k: 'fundacion', real: `${fo.name} no era ni ${g(fo, 'héroe', 'heroína')} ni ${g(fo, 'elegido', 'elegida')}: encabezaba una banda de salteadores que se hizo con el poder a punta de espada.`, versions: vs });
  };

  // — los historiadores, siglos después
  P.mythStep = function () {
    const r = this.rng, y = this.year, X = ctx(this);
    const sch = X.facs.filter(f => f.era >= 5 || f.cities.some(id => this.cities[id] && this.cities[id].school));
    if (sch.length) for (const m of this.myths || []) {
      if (m.revealed != null || y - m.y < 150 || m.versions.some(v => v.who === 'historiadores') || !r.chance(0.07)) continue;
      const F = r.pick(sch);
      m.versions.push({ who: 'historiadores', by: F.id, y, txt: `Los estudios de los historiadores ${DEL(this, F)} apuntan a esto: ${m.real}` });
      m.revealed = y;
      const forged = m.k === 'falsificacion', pr = forged ? 10 : 5;
      for (const v of m.versions) if (v.who === 'oficial') { const f = this.factions[v.by]; if (f && f.alive) { f.prestige = Math.max(0, f.prestige - pr); if (forged || m.k === 'fundacion') for (const id of f.cities) { const c = this.cities[id]; if (c) c.stability = Math.max(0, c.stability - 0.05); } } }
      const sf = this.factions[m.sub] && m.sk === 'f' ? this.factions[m.sub] : null;
      if (forged && m.forge) { const f = this.factions[m.forge.f]; this.log(f && f.alive ? 2 : 1, 'cultura', ['Un erudito de ', this.art(F), this.rf(F), ` demuestra que la «${m.forge.nm}» es una falsificación`, f ? ', y deja sin base ' : '', f ? 'la reclamación de ' : '', f ? this.art(f) : '', f ? this.rf(f) : '', '.'], 'La tinta, el latín y hasta el sello delataban a un copista de otro siglo.'); }
      else if (sf && sf.alive && sf.cities.length >= 10) this.log(2, 'cultura', ['Los historiadores de ', this.art(F), this.rf(F), ' cuestionan el relato oficial de ', this.art(sf), this.rf(sf), '.'], 'Los archivos no dicen lo que las crónicas llevan siglos repitiendo.');
    }
    // profecías de fantasmas
    for (const p of this.ghostProphs || []) {
      if (p.deadline != null || p.done || y < p.y + 40) continue; p.done = true;
      const c = this.cities[p.c]; if (c && c.alive && c.faction !== p.f) this.log(3, 'religion', ['Se cumple la profecía del fantasma: ', this.rc(c), ' ha cambiado de manos.'], p.t);
    }
  };

  P.ghostProphecyStep = function () {
    for (const p of this.ghostProphs || []) {
      if (p.done || p.deadline == null) continue;
      const c = this.cities[p.c];
      const owners = c?.owners || [];
      if (this.year <= p.deadline) {
        for (let i = p.ownerCursor; i < owners.length; i++) {
          if (owners[i] !== p.f) { p.transfer = { year: this.year, owner: owners[i] }; break; }
        }
        p.ownerCursor = owners.length;
      }
      if (!p.transfer && this.year < p.deadline) continue;
      p.done = true;
      p.result = p.transfer ? 'cumplida' : !c ? 'indeterminada' : 'incumplida';
      p.resolved = this.year;
      if (p.transfer) {
        const event = this.log(3, 'religion', ['Se cumple la profecía del fantasma: ', this.rc(c), ' ha cambiado de manos.'], p.t);
        p.resolutionEvent = event.id;
        this.historyRecord?.(event, { rule: 'ghostProphecyStep', primary: [{ k: 'c', id: p.c }, { k: 'p', id: p.author }],
          causes: [p.sourceEvent], conditions: [{ name: 'transferencia observada dentro del plazo', value: p.transfer }] });
      }
    }
  };

  // ═════════ fantasmas
  P.ghostStep = function () {
    const r = this.rng, y = this.year;
    this.ghosts = (this.ghosts || []).filter(gh => y <= gh.y1);
    if (y - (this._ghostY || -999) < 300 || !this.rareOk('legendario') || !(this.myths || []).length) return;
    this.rareExposure?.('fantasma', 'gate');
    if (!r.chance(0.04)) return;
    this.rareExposure?.('fantasma', 'rollHit');
    const X = this.renownCtx ? this.renownCtx() : null, c0 = [];
    for (const m of this.myths) {
      if (m.sk !== 'p' || m.revealed != null || m.ghost || y - m.y < 120) continue;
      const ch = this.chars[m.sub]; if (!ch || ch.died == null) continue;
      const f = this.factions[ch.rulerOf >= 0 ? ch.rulerOf : ch.court];
      let c = this.cities[ch.city]; if (!c || !c.alive) c = f && f.alive ? capOf(this, f) : null; if (!c) continue;
      const w = this.renown ? this.renown(ch, X) : (ch.fame || 0) * 3;
      if (w >= 18) c0.push({ m, ch, c, w });
    }
    if (!c0.length) return;
    const { m, ch, c } = r.weighted(c0, o => o.w);
    this._ghostY = y; m.revealed = y; m.ghost = { y, c: c.id };
    m.versions.push({ who: 'pueblo', by: c.faction, y, txt: `El fantasma de ${ch.name} contó en la plaza lo que de verdad ocurrió.` });
    (this.ghosts || (this.ghosts = [])).push({ ch: ch.id, c: c.id, y0: y, y1: y + 6 });
    const event = this.rareLog('fantasma', ['Una noche de niebla, el fantasma de ', this.rp(ch), ' recorre las calles de ', this.rc(c), ' y cuenta a los vivos cómo murió de verdad.'], m.real);
    this.mythSupernatural?.('ghost', m.id, c, event, [{ k: 'p', id: ch.id }], 'ghostStep', [m.ev],
      { priorMyth: m.id, apparitionUntil: y + 6 });
    for (const v of m.versions) {
      if (v.who !== 'oficial') continue;
      const f = this.factions[v.by]; if (!f || !f.alive) continue;
      f.prestige = Math.max(0, f.prestige - 12);
      for (const id of f.cities) { const k = this.cities[id]; if (k) k.stability = Math.max(0, k.stability - 0.12); }
      if (v.blame != null && this.factions[v.blame]) { const rl = this.getRel(f.id, v.blame); rl.op = Math.min(100, rl.op + 25); }
      this.log(3, 'politica', [this.art(f, true), this.rf(f), ' se tambalea: su versión oficial sobre ', this.rp(ch), ' se ha derrumbado.'], 'Quienes la repitieron durante siglos no saben si les duele más la mentira o haberla creído.');
      m.cons.push(`La versión oficial ${DEL(this, f)} se derrumba.`);
      const ru = this.chars[f.ruler], gens = (f.generals || []).map(id => this.chars[id]).filter(o => alive(o) && o.id !== f.ruler);
      if (r.chance(0.2) && ru && alive(ru) && ru.reignStart != null && y - ru.reignStart <= 15 && gens.length && f.cities.length >= 4) this.civilWar(f, ru, gens[0]); // solo si el soberano es de coronación reciente: los rebeldes lo discuten
      else { const rel = this.religions[f.religion], cap = capOf(this, f); if (r.chance(0.2) && rel && !rel.folk && cap && this.newSect) this.newSect(rel, cap, 'hereje'); }
      break;
    }
    if (r.chance(0.25)) {
      const t = 'Esta ciudad cambiará de manos antes de que pasen cuarenta años.';
      const prediction = { y, c: c.id, f: c.faction, t, done: false };
      if (this.renaissance) {
        Object.assign(prediction, { deadline: y + 39, ownerCursor: c.owners.length, author: ch.id, sourceEvent: event.id, culture: c.culture, religion: c.religion });
        this.pinEvent(event.id);
      }
      (this.ghostProphs ||= []).push(prediction);
      m.cons.push(`Antes de desvanecerse, el espectro anunció: «${t}»`);
    }
  };

  // ═════════ el gancho anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const y = this.year, r = this.rng, X = () => ctx(this);
    const run = fn => { try { fn(); } catch (e) { console.error(e); } };
    run(() => this.rareScan());
    run(() => this.rareStep());
    if (y > 120) { run(() => { if (r.chance(1 / 260)) this.mythForge(X()); }); run(() => { if (r.chance(1 / 160)) this.mythFound(X()); }); }
    if (y % 10 === 4) run(() => this.mythStep());
    if (y % 7 === 2) run(() => this.ghostStep());
  };

  // ═════════ interfaz
  const mythBlock = (ui, list) => {
    const s = ui.sim; if (!list.length) return '';
    return '<h3>LO QUE SE CUENTA</h3>' + list.slice(-4).reverse().map(m => {
      const vs = m.versions.map(v => {
        const by = v.who === 'fe' ? ui.lr(s.religions[v.by]) : ui.lf(s.factions[v.by]);
        return `<div class="myth-v"><b>${WHO[v.who] || v.who}</b> <span class="muted small">· ${by}, ${fmtYear(v.y)}</span><br>«${esc(v.txt)}»</div>`;
      }).join('');
      const gh = m.ghost && s.cities[m.ghost.c] ? `<div class="why">Un fantasma lo contó en ${ui.lc(s.cities[m.ghost.c])} en el ${fmtYear(m.ghost.y)}.</div>` : '';
      return `<div class="myth"><div class="myth-t">${esc(KIND[m.k] || 'Un mito')} <span class="muted small">· ${fmtYear(m.y)}</span></div>`
        + (m.revealed != null && m.real ? `<div class="myth-real"><b>Versión revelada</b><br>${esc(m.real)}</div>` : '')
        + `${vs}<details class="myth-real" data-history-detail="mito-${m.id}"><summary>Vista omnisciente</summary>${m.real ? `<b>Relato interno registrado</b><br>${esc(m.real)}` : 'El motor no conserva un relato interno.'}</details>`
        + (m.revealed != null ? `<div class="why">La versión se reveló en el ${fmtYear(m.revealed)}.</div>` : '<div class="muted small">Vista del historiador · versiones públicas.</div>') + gh
        + (m.cons.length ? '<div class="small muted">' + m.cons.map(c => '· ' + esc(c)).join('<br>') + '</div>' : '') + '</div>';
    }).join('');
  };
  const putBefore = (h, blk) => { if (!blk) return h; const j = h.lastIndexOf('<h3>CRÓNICA'); return j >= 0 ? h.slice(0, j) + blk + h.slice(j) : h + blk; };
  const _pChar = U.pChar;
  U.pChar = function (ch) { const h = _pChar.call(this, ch); try { return ch ? putBefore(h, mythBlock(this, this.sim.myths ? this.sim.mythsFor('p', ch.id) : [])) : h; } catch (e) { return h; } };
  const _pFac = U.pFaction;
  U.pFaction = function (f) { const h = _pFac.call(this, f); try { return f ? putBefore(h, mythBlock(this, this.sim.myths ? this.sim.mythsFor('f', f.id) : [])) : h; } catch (e) { return h; } };
  const _pEv = U.pEvent;
  U.pEvent = function (id) {
    const h = _pEv.call(this, id);
    try {
      const s = this.sim, e = s.getEvent(id); if (!e || e.retracted) return h;
      let pre = '';
      if (e.rare && TI[e.rare]) pre = `<div class="rare-seal rr-${e.rare}">${TI[e.rare].seal} · ${esc(BY[e.rareK] ? BY[e.rareK].n : '')}</div>`;
      const ms = (s.myths || []).filter(m => m.ev === id);
      return pre + putBefore(h, mythBlock(this, ms));
    } catch (er) { return h; }
  };
  // el sello en cada línea de la crónica
  const _eh = U.entryHTML;
  U.entryHTML = function (e, brief) {
    const h = _eh.call(this, e, brief);
    if (!e || !e.rare || !TI[e.rare]) return h;
    const seal = `<b class="rr rr-${e.rare}">${TI[e.rare].seal}</b> `;
    const out = h.replace('class="entry ', `class="entry rare-${e.rare} `);
    return out.indexOf('<span class="et">') >= 0 ? out.replace('<span class="et">', '<span class="et">' + seal) : out.replace('</a>', '</a>' + seal);
  };

  // el «Libro de prodigios» como una pestaña más del Atlas
  const nz = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const _ba = U.buildAtlas;
  // el constructor de la UI ya llamó a buildAtlas antes de cargar este módulo: la pestaña se añade también a la instancia existente
  const addProdigyTab = ui => {
    try {
      const bar = document.getElementById('atlas-bar'); if (!ui || !bar || bar.querySelector('[data-cat="x"]')) return false;
      const b = document.createElement('button'); b.dataset.cat = 'x'; b.textContent = 'Prodigios'; b.title = 'Libro de prodigios: los sucesos rarísimos de la historia';
      if (ui.atlasCat === 'x') b.classList.add('on');
      const q = bar.querySelector('.atlas-q'); bar.insertBefore(b, q || null);
      b.onclick = () => { ui.atlasCat = 'x'; bar.querySelectorAll('[data-cat]').forEach(x => x.classList.toggle('on', x === b)); ui.atlasKey = ''; ui.renderAtlas(); };
      bar.addEventListener('click', ev => { const o = ev.target.closest('[data-cat]'); if (o && o !== b) b.classList.remove('on'); });
      return true;
    } catch (e) { console.error(e); return false; }
  };
  U.buildAtlas = function () { _ba.call(this); addProdigyTab(this); };
  {
    const G = window.GAME;
    if (G && G.ui) addProdigyTab(G.ui);
    else if (typeof document !== 'undefined' && document.addEventListener) {
      const again = () => { if (window.GAME && window.GAME.ui) addProdigyTab(window.GAME.ui); };
      setTimeout(again, 0); document.addEventListener('DOMContentLoaded', again);
    }
  }
  const _ra = U.renderAtlas;
  U.renderAtlas = function () {
    if (this.atlasCat !== 'x') return _ra.call(this);
    const s = this.sim, el = document.getElementById('atlas-list'); if (!s || !el) return;
    const key = 'x|' + this.atlasQ + '|' + (s.rareSeen || []).length + '|' + (s.myths || []).length + '|' + Math.floor(s.year / 5);
    if (key === this.atlasKey) return;
    this.atlasKey = key;
    const q = this.atlasQ || '', seen = s.rareSeen || [], by = {}; for (const o of seen) (by[o.k] || (by[o.k] = [])).push(o);
    const total = CAT.length, got = CAT.filter(d => by[d.k]).length;
    let h = `<div class="muted small" style="margin:2px 0 6px">${got} de ${total} prodigios vistos en esta historia. Lo que aún no ha ocurrido aparece como «???».</div>`;
    for (const t of ['mitico', 'legendario', 'excepcional', 'raro']) {
      const ds = CAT.filter(d => d.tier === t); if (!ds.length) continue;
      h += `<h3 class="rr rr-${t}">${{ mitico: '◆ MÍTICO', legendario: '◆ LEGENDARIO', excepcional: '◇ EXCEPCIONAL', raro: '· RARO' }[t]} · ${ds.filter(d => by[d.k]).length} de ${ds.length}</h3>`;
      for (const d of ds) {
        const o = by[d.k];
        if (!o) { if (!q) h += `<div class="row prod unseen"><span class="grow">??? <span class="muted small">· ${esc(d.cat)}</span></span></div>`; continue; }
        for (const x of o.slice(-6).reverse()) { if (q && nz(x.txt + d.n).indexOf(q) < 0) continue; h += `<div class="row prod"><span class="num" style="width:66px"><a class="yr" data-k="e" data-id="${x.ev}">${fmtYear(x.y)}</a></span><span class="grow"><b>${esc(d.n)}</b><br><span class="muted small">${esc(x.txt)}</span></span></div>`; }
        if (o.length > 6) h += `<div class="muted small">… y ${o.length - 6} más.</div>`;
      }
    }
    const ms = s.myths || [], rev = ms.filter(m => m.revealed != null).length;
    h += `<h3>HISTORIA VERDADERA Y PERCIBIDA</h3><div class="muted small">${ms.length} mitos en circulación, ${rev} desvelados.</div>`;
    for (const m of ms.slice(-8).reverse()) {
      const sub = m.sk === 'p' ? this.lp(s.chars[m.sub]) : this.lf(s.factions[m.sub]);
      h += `<div class="row"><span class="num" style="width:66px">${fmtYear(m.y)}</span><span class="grow">${sub}<br><span class="muted small">${esc(KIND[m.k] || 'Mito')}${m.revealed != null ? ' · desvelado en ' + fmtYear(m.revealed) : ''}</span></span></div>`;
    }
    this.paint ? this.paint(el, h) : (el.innerHTML = h);
  };

  // el espectro en el mapa
  const SPEC = ['..XXXXX..', '.XXXXXXX.', 'XXXXXXXXX', 'XX..X..XX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XXXXXXXXX', 'XX.XXX.XX', 'X..XXX..X'];
  const _dll = R.drawLifeLabels;
  R.drawLifeLabels = function (ctx2, toS, zc) {
    if (_dll) _dll.call(this, ctx2, toS, zc);
    const s = this.sim; if (!s || !s.ghosts || !s.ghosts.length) return;
    const t = performance.now() / 1000;
    ctx2.save();
    try {
    ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle'; ctx2.lineJoin = 'round';
    for (const gh of s.ghosts) {
      if (s.year > gh.y1) continue;
      const c = s.cities[gh.c], ch = s.chars[gh.ch]; if (!c || !ch) continue;
      const [sx, sy] = toS(c.x * T + T / 2, c.y * T + T / 2);
      if (sx < -60 || sy < -60 || sx > ctx2.canvas.width + 60 || sy > ctx2.canvas.height + 60) continue;
      const px = Math.max(2, Math.round(zc * 1.8)), bob = Math.sin(t * 1.6 + gh.c) * 3, x0 = Math.round(sx + 6), y0 = Math.round(sy - 10 * px - 6 + bob);
      ctx2.globalAlpha = 0.35 + 0.15 * Math.sin(t * 2.2);
      ctx2.fillStyle = '#d8e8ff';
      SPEC.forEach((row, j) => { for (let i = 0; i < row.length; i++) if (row[i] === 'X') ctx2.fillRect(x0 + i * px, y0 + j * px, px, px); });
      ctx2.fillStyle = '#10182a';
      ctx2.fillRect(x0 + 2 * px, y0 + 3 * px, px, px); ctx2.fillRect(x0 + 6 * px, y0 + 3 * px, px, px);
      if (zc >= 0.45) {
        ctx2.globalAlpha = 0.8; ctx2.font = 'italic 14px "VT323", monospace'; ctx2.lineWidth = 3; ctx2.strokeStyle = 'rgba(10,12,24,0.85)';
        const label = ch.name;
        const at = this.placeMapLabel(ctx2, label, x0 + 4.5 * px, y0 - 8, sy + 23);
        if (at) { ctx2.strokeText(label, ...at); ctx2.fillStyle = '#cfe0ff'; ctx2.fillText(label, ...at); }
      }
    }
    } finally { ctx2.restore(); }
  };
})();
