// Fase 18 · doctrinas. Cada fe tiene una doctrina de doce ejes que nace de sus dogmas y cambia con la historia:
// un cisma ya no es un nombre nuevo, sino una disputa concreta (sobre las imágenes, el clero, la usura...) que se
// queda escrita. Las doctrinas pesan poco pero pesan: en la guerra, en las conversiones, en el comercio y en el saber.
// Hay fe oficial, fe del pueblo y fe del soberano, y una vida religiosa con santos, reyes divinizados, reliquias que
// viajan, reformas y contrarreformas, peregrinaciones, iconoclastas, concilios de unión, sincretismos, Estados
// laicos, fes muertas que renacen y, muy de tarde en tarde, un milagro que parte una Iglesia en dos.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI && PX.UI.prototype;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const has = (a, k) => !!a && a.indexOf(k) >= 0;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const fy = y => (PX.fmtYear ? PX.fmtYear(y) : String(y));
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  const fem = (ch, m, f) => (ch && ch.female ? f : m);
  const txtOf = e => e.parts.map(p => (typeof p === 'string' ? p : (p && p.n) || '')).join('');

  // ═════════ los doce ejes
  const DIM = [
    { k: 'clero', n: 'Clero', lo: 'sin sacerdotes', hi: 'jerarquía sagrada' },
    { k: 'guerra', n: 'Violencia', lo: 'pacifista', hi: 'guerra santa' },
    { k: 'pros', n: 'Misión', lo: 'fe de un pueblo', hi: 'misionera' },
    { k: 'tol', n: 'Otras fes', lo: 'exclusiva', hi: 'tolerante' },
    { k: 'com', n: 'Riqueza', lo: 'condena la usura', hi: 'bendice el comercio' },
    { k: 'saber', n: 'Saber', lo: 'solo revelación', hi: 'razón y estudio' },
    { k: 'imag', n: 'Imágenes', lo: 'iconoclasta', hi: 'imágenes sagradas' },
    { k: 'mujer', n: 'Mujeres', lo: 'excluidas', hi: 'sacerdotisas' },
    { k: 'poder', n: 'El trono', lo: 'separado del altar', hi: 'el rey es sagrado' },
    { k: 'mist', n: 'Camino', lo: 'ley y rito', hi: 'éxtasis místico' },
    { k: 'muertos', n: 'Los muertos', lo: 'olvidados', hi: 'reliquias y ancestros' },
    { k: 'rigor', n: 'Pureza', lo: 'laxa', hi: 'rigorista' },
  ];
  PX.DOCDIM = DIM;
  const DK = DIM.map(d => d.k);
  const TEN = {
    monoteismo: { tol: -10, rigor: 5 }, politeismo: { tol: 12, imag: 20, poder: 5 }, guerra_santa: { guerra: 40, tol: -12 }, pacifismo: { guerra: -40, tol: 5 },
    proselitismo: { pros: 35 }, ascetismo: { com: -25, rigor: 15, mist: 10 }, sacerdocio: { clero: 30 }, reencarnacion: { muertos: -15, mist: 10 },
    sacrificios: { rigor: 20, imag: 10, clero: 5 }, peregrinaje: { muertos: 20, pros: 5 }, culto_solar: { poder: 25, imag: 5 }, madre_tierra: { mujer: 25, com: -5 },
    ancestros: { muertos: 30, poder: 10 }, dualismo: { rigor: 15, tol: -10 }, misticismo: { mist: 30, clero: -10 }, tolerancia: { tol: 35, guerra: -5 },
  };
  // la doctrina, calculada la primera vez que se pide (y guardada con la partida)
  P.docOf = function (rel) {
    if (!rel) return null;
    if (rel.doc) return rel.doc;
    const R = new PX.Rand(rel.id * 4513 + 71), d = {};
    for (const k of DK) d[k] = 50 + R.int(-10, 10);
    if (rel.folk) { d.clero -= 15; d.pros -= 20; d.muertos += 10; d.saber -= 10; }
    for (const t of rel.tenets || []) { const m = TEN[t]; if (m) for (const k in m) d[k] += m[k]; }
    for (const k of DK) d[k] = Math.round(clamp(d[k], 3, 97));
    rel.doc = d;
    return d;
  };
  const dd = (s, rel, k) => { const d = s.docOf(rel); return d ? d[k] : 50; };
  const docDist = (a, b) => { let s = 0; for (const k of DK) s += Math.abs(a[k] - b[k]); return s; };
  const shift = (d, k, v) => { d[k] = Math.round(clamp(d[k] + v, 2, 98)); };
  // lo que se discute cuando se rompe una Iglesia, por eje
  const WHY = {
    clero: ['si los sacerdotes son necesarios para hablar con {D}', 'la autoridad de los obispos'],
    guerra: ['si era lícito matar en nombre de {D}', 'la guerra contra los infieles'],
    pros: ['si había que predicar a los extranjeros', 'el bautismo de los pueblos vencidos'],
    tol: ['la salvación de los que no creen', 'el trato debido a los herejes'],
    com: ['el préstamo con interés', 'las riquezas de los templos'],
    saber: ['si la razón puede juzgar las escrituras', 'los libros de los antiguos'],
    imag: ['el culto a las imágenes sagradas', 'si {D} puede ser pintado'],
    mujer: ['el sacerdocio de las mujeres', 'si las mujeres podían predicar'],
    poder: ['la santidad de los reyes', 'quién nombra a los sacerdotes, el rey o el templo'],
    mist: ['si la verdad se alcanza en el éxtasis o en la ley', 'las visiones de los ermitaños'],
    muertos: ['el culto a las reliquias', 'las oraciones por los muertos'],
    rigor: ['las leyes de la comida y la pureza', 'el ayuno y la penitencia'],
  };
  const pl = (s, rel, sg, pv) => (s.relArt(rel) === 'los ' ? pv : sg);
  const deR = (s, rel) => { const a = s.relArt(rel); return a === 'la ' ? 'de la ' : a === 'el ' ? 'del ' : 'de los '; };
  const why1 = (s, rel, k) => s.rng.pick(WHY[k]).replace('{D}', rel.deity || 'su dios');

  // ═════════ rarezas propias
  const RDEF = [
    { k: 'milagro', tier: 'legendario', cat: 'Religioso', type: 'religion', n: 'Un milagro parte una Iglesia en dos', ext: true },
    { k: 'renacefe', tier: 'excepcional', cat: 'Religioso', type: 'religion', n: 'Una fe muerta vuelve a la vida', ext: true },
    { k: 'deificado', tier: 'raro', cat: 'Religioso', type: 'religion', n: 'Un soberano convertido en dios', ext: true },
    { k: 'unionfe', tier: 'excepcional', cat: 'Religioso', type: 'religion', n: 'Dos Iglesias separadas se reconcilian', ext: true },
  ];
  const RB = {}; for (const d of RDEF) RB[d.k] = d;
  if (PX.RARE) for (const d of RDEF) if (!PX.RARE.some(x => x.k === d.k)) PX.RARE.push(d);
  P.docRare = function (k, parts, why) {
    const d = RB[k], tier = d.tier;
    const e = this.log(tier === 'raro' ? 2 : 3, d.type, parts, why);
    if (e) {
      e.rare = tier; e.rareK = k;
      if (tier !== 'raro') e.great = true;
      if (tier === 'legendario' || tier === 'mitico') { e.rareBig = true; if (e.imp < 4) { e.imp = 4; if (this.toastQ && this.toastQ.indexOf(e) < 0) this.toastQ.push(e); } }
      else if (tier === 'excepcional' ? e.imp < 3 : e.imp < 2) e.imp = tier === 'excepcional' ? 3 : 2;
      const a = this.rareSeen || (this.rareSeen = []);
      a.push({ k, y: this.year, tier, txt: txtOf(e), ev: e.id });
      if (a.length > 400) a.splice(0, a.length - 400);
    }
    (this.rareCool || (this.rareCool = {}))[k] = this.year; this.rareLast = this.year;
    const N = this.rareN || (this.rareN = {}); N[k] = (N[k] || 0) + 1;
    return e;
  };
  const rareOk = (s, tier) => (s.rareOk ? s.rareOk(tier) : true);
  const X = s => s.docX || (s.docX = { gap: {}, sync: {}, ruler: {} });
  const gap = (s, k, g) => { const G = X(s).gap; if (s.year - (G[k] != null ? G[k] : -9999) < g) return false; G[k] = s.year; return true; };

  // ═════════ cismas con causa
  const _fr = P.foundReligion;
  P.foundReligion = function (f, parent, city) {
    const n0 = this.religions.length, c0 = this.chron.length;
    const res = _fr.apply(this, arguments);
    try {
      if (parent && this.religions.length > n0) {
        const rel = this.religions[this.religions.length - 1];
        this.docSplit(rel, parent, this._docForce || null);
        // la entrada del cisma explica ahora la disputa
        for (let i = this.chron.length - 1; i >= c0; i--) {
          const e = this.chron[i];
          if (e && e.parts.some(p => p && p.k === 'r' && p.id === rel.id)) { e.why = (e.why ? e.why + ' ' : '') + rel.split.txt; break; }
        }
      }
    } catch (e) { console.error(e); }
    return res;
  };
  P.docSplit = function (rel, parent, force) {
    const r = this.rng, pd = this.docOf(parent), d = {};
    for (const k of DK) d[k] = pd[k];
    const ch = [];
    if (force) for (const k in force) { shift(d, k, force[k]); ch.push(k); }
    else {
      const n = r.int(1, 3), keys = r.shuffle(DK.slice());
      for (let i = 0; i < n; i++) { const k = keys[i]; const dir = pd[k] >= 65 ? -1 : pd[k] <= 35 ? 1 : r.chance(0.5) ? 1 : -1; shift(d, k, dir * r.int(25, 45)); ch.push(k); }
    }
    rel.doc = d;
    const k0 = ch[0], up = d[k0] > pd[k0];
    const D0 = DIM.find(q => q.k === k0);
    const txt = `Se discutía ${why1(this, parent, k0)}: los disidentes ${up ? 'defendían' : 'rechazaban'} lo que la vieja Iglesia ${up ? 'condenaba' : 'enseñaba'}, y su nueva fe ${up ? 'se inclinó hacia ' + D0.hi : 'se volvió ' + D0.lo}.`;
    rel.split = { from: parent.id, y: this.year, dims: ch, txt };
    return rel.split;
  };

  // ═════════ efectos (suaves)
  const _fm = P.faithMul;
  P.faithMul = function (c) {
    const m = _fm ? _fm.call(this, c) : 1;
    const rel = this.religions[c.religion]; if (!rel) return m;
    return m * (1 + (dd(this, rel, 'pros') - 50) / 260 + (dd(this, rel, 'clero') - 50) / 500);
  };
  const _ts = P.tradeStep;
  P.tradeStep = function () {
    const res = _ts.apply(this, arguments);
    try {
      for (const f of this.factions) {
        if (!f.alive || !f.income) continue;
        const rel = this.religions[f.religion]; if (!rel) continue;
        let m = (dd(this, rel, 'com') - 50) / 700;
        if (f.secular) m *= 0.3;
        const d = f.income * m; f.income += d; f.gold = Math.max(0, f.gold + d);
      }
    } catch (e) { console.error(e); }
    return res;
  };
  P.docKnow = function (f) { const rel = this.religions[f.religion]; if (!rel) return 0; return ((dd(this, rel, 'saber') - 50) / 500) * (f.secular ? 0.3 : 1); };
  // guerra y tolerancia: la opinión entre vecinos de fes distintas
  P.docOpinion = function () {
    for (const f of this.factions) {
      if (!f.alive || (this.year + f.id) % 10) continue;
      const ra = this.religions[f.religion]; if (!ra) continue;
      const g = dd(this, ra, 'guerra'), t = dd(this, ra, 'tol');
      for (const id of f.neighbors || []) {
        const o = this.factions[id]; if (!o || !o.alive || o.religion === f.religion) continue;
        const rl = this.peekRel(f.id, id); if (!rl) continue;
        let d = 0; if (g >= 70) d -= (g - 65) / 10; if (t >= 70) d += (t - 65) / 12; if (t <= 25) d -= 1;
        if (f.secular) d *= 0.4;
        rl.op = clamp(rl.op + d, -100, 100);
      }
    }
  };
  // estamentos: el clero pesa según la doctrina; el Estado laico lo aparta
  if (P.estateTarget) {
    const _et = P.estateTarget;
    P.estateTarget = function (f, D, rec) {
      const t = _et.call(this, f, D, rec);
      try {
        const rel = this.religions[f.religion];
        if (t && rel) { t.cle = Math.max(1, t.cle + (dd(this, rel, 'clero') - 50) / 8 - (f.secular ? 8 : 0)); }
      } catch (e) { /* */ }
      return t;
    };
  }

  // ═════════ tres fes: la oficial, la del pueblo y la del soberano
  P.popFaith = function (f) {
    const by = new Map(); let tot = 0;
    for (const id of f.cities) {
      const c = this.cities[id]; if (!c || !c.alive) continue;
      tot += c.pop;
      if (c.mix && c.mix.length) for (const m of c.mix) by.set(m.rel, (by.get(m.rel) || 0) + c.pop * m.p);
      else by.set(c.religion, (by.get(c.religion) || 0) + c.pop);
    }
    let best = f.religion, bv = -1; for (const [k, v] of by) if (v > bv) { bv = v; best = k; }
    return { rel: best, p: tot ? bv / tot : 1, off: tot ? (by.get(f.religion) || 0) / tot : 1 };
  };
  P.faithOf = function (ch) {
    if (!ch) return null;
    if (!ch.faith) {
      const f = this.factions[ch.rulerOf != null && ch.rulerOf >= 0 ? ch.rulerOf : ch.court];
      const u = this.cultures[ch.culture];
      let rel = f ? f.religion : -1;
      if (rel < 0 && u) { const c = this.cities[ch.city]; rel = c ? c.religion : 0; }
      const R = new PX.Rand(ch.id * 131 + 7);
      let pi = 35 + R.int(0, 40);
      if (has(ch.traits, 'piadoso')) pi += 30; if (has(ch.traits, 'zelote')) pi += 40; if (has(ch.traits, 'cinico') || has(ch.traits, 'ambicioso')) pi -= 15;
      if (ch.psy && ch.psy.fan != null) pi = (pi + ch.psy.fan) / 2;
      ch.faith = { rel, pi: Math.round(clamp(pi, 2, 99)) };
    }
    return ch.faith;
  };
  // el soberano que cree otra cosa: la conversión de un reino
  P.rulerFaithStep = function () {
    const y = this.year, r = this.rng;
    for (const f of this.factions) {
      if (!f.alive || f.cities.length < 3 || (y + f.id) % 15) continue;
      const ru = this.chars[f.ruler]; if (!ru) continue;
      const fa = this.faithOf(ru);
      const pop = this.popFaith(f);
      // un soberano tibio adopta en privado la fe de su pueblo; uno ferviente conserva la suya
      if (pop.rel !== f.religion && pop.p >= 0.55 && fa.pi < 55 && fa.rel === f.religion && r.chance(0.25)) fa.rel = pop.rel;
      if (fa.rel === f.religion || !this.religions[fa.rel] || !this.religions[fa.rel].alive) continue;
      const nu = this.religions[fa.rel], old = this.religions[f.religion];
      const est = f.est ? f.est.cle : 15;
      const p = (pop.rel === fa.rel ? 0.35 : 0.06) * (fa.pi >= 70 ? 1.5 : 1) * (est >= 30 ? 0.5 : 1);
      if (!r.chance(p)) continue;
      f.religion = nu.id; f.convY = y;
      if (pop.rel !== nu.id) for (const id of f.cities) { const c = this.cities[id]; if (c && c.alive && c.id !== f.capital) c.stability = Math.max(0.05, c.stability - 0.12); }
      if (gap(this, 'conv', 25) || f.cities.length >= 8) this.log(pop.rel === nu.id ? 2 : 3, 'religion', [this.rp(ru), ' se convierte públicamente a ', this.relArt(nu), this.rr(nu), pl(this, nu, ', que pasa a ser la fe oficial ', ', que pasan a ser la fe oficial '), this.art(f) === 'la ' ? 'de la ' : 'del ', this.rf(f), ' en lugar de ', this.relArt(old), this.rr(old), '.'],
        pop.rel === nu.id ? `Su pueblo llevaba generaciones rezando a ${nu.deity || 'otro dios'}; ${fem(ru, 'el soberano', 'la soberana')} solo se rindió a la evidencia.` : `Lo hizo por convicción, contra el consejo de sus sacerdotes y contra la fe de la mayoría de sus súbditos.`);
    }
  };
  // el que hereda también hereda la fe de su casa... salvo cuando no
  const _sr = P.setRuler;
  if (_sr) P.setRuler = function (f, ch) {
    const res = _sr.apply(this, arguments);
    try { if (ch && !ch.faith) this.faithOf(ch); } catch (e) { /* */ }
    return res;
  };

  // ═════════ santos y reyes divinizados
  P.saintStep = function () {
    const y = this.year, r = this.rng;
    for (const sh of this.shrines || []) {
      if (sh.saint || y - sh.y < 40) continue;
      const rel = this.religions[sh.rel], ch = this.chars[sh.ch], c = this.cities[sh.city];
      if (!rel || !rel.alive || !ch || !c || !c.alive) continue;
      const d = this.docOf(rel);
      if (d.muertos < 40 || d.clero < 30) { sh.saint = -1; continue; }
      if (!r.chance(0.04)) continue;
      sh.saint = y;
      ch.saint = { y, rel: rel.id };
      (rel.saints || (rel.saints = [])).push({ ch: ch.id, y, c: c.id, k: 'santo' });
      if (gap(this, 'saint', 30)) this.log(2, 'religion', [cap1(this.relArt(rel)), this.rr(rel), pl(this, rel, ' proclama ', ' proclaman ') + fem(ch, 'santo', 'santa') + ' a ', this.rp(ch), `, muert${fem(ch, 'o', 'a')} hace ${y - (ch.died || sh.y)} años en `, this.rc(c), '.'], `Los milagros que se le atribuían habían llenado de exvotos su sepulcro. Desde entonces, ${c.name} es ciudad de peregrinos.`);
    }
  };
  const _od = P.onDeath;
  P.onDeath = function (ch) {
    if (_od) _od.apply(this, arguments);
    try {
      if (ch.rulerOf == null || ch.rulerOf < 0) return;
      const f = this.factions[ch.rulerOf]; if (!f) return;
      const rel = this.religions[f.religion]; if (!rel || !rel.alive) return;
      const d = this.docOf(rel), reign = (ch.reignEnd || this.year) - (ch.reignStart != null ? ch.reignStart : this.year);
      const great = (ch.fame || 0) >= 8 || ((ch.conq || 0) >= 4 && reign >= 15) || ((f.peakCities || f.cities.length) >= 8 && reign >= 25);
      if (!great) return;
      // reyes santos (fes con clero y reliquias) o reyes dioses (fes que sacralizan el trono)
      if (d.poder >= 60 && (has(rel.tenets, 'politeismo') || has(rel.tenets, 'ancestros') || has(rel.tenets, 'culto_solar') || rel.folk || d.poder >= 72) && reign >= 15 && this.rng.chance(0.35) && (rel.deified || []).length < 4 && rareOk(this, 'raro')) {
        (rel.deified || (rel.deified = [])).push({ ch: ch.id, y: this.year, female: !!ch.female, n: ch.name });
        ch.deified = { y: this.year, rel: rel.id };
        this.docRare('deificado', ['A su muerte, ', this.rp(ch), ' es ' + fem(ch, 'divinizado', 'divinizada') + ': los sacerdotes ', this.relArt(rel) === 'la ' ? 'de la ' : this.relArt(rel) === 'el ' ? 'del ' : 'de los ', this.rr(rel), ' l' + fem(ch, 'o', 'a') + ' cuentan desde ahora entre los dioses.'], `Había reinado ${reign} años. Se le levantaron templos en ${this.art(f)}${f.name}, y sus sucesores juraron por su nombre.`);
      } else if (d.clero >= 45 && d.muertos >= 45 && (has(ch.traits, 'piadoso') || has(ch.traits, 'justo')) && this.rng.chance(0.25)) {
        ch.saintPending = this.year; (X(this).rsq || (X(this).rsq = [])).push(ch.id);
      }
    } catch (e) { console.error(e); }
  };
  P.royalSaintStep = function () {
    const y = this.year;
    if (y % 10 !== 7) return;
    const Q = X(this).rsq || [];
    for (const id of Q.slice()) {
      const ch = this.chars[id];
      if (!ch || ch.saintPending == null || ch.saint || y - ch.saintPending < 50) continue;
      Q.splice(Q.indexOf(id), 1);
      const f = this.factions[ch.rulerOf]; const rel = f && this.religions[f.religion];
      ch.saintPending = null;
      if (!rel || !rel.alive) continue;
      ch.saint = { y, rel: rel.id };
      (rel.saints || (rel.saints = [])).push({ ch: ch.id, y, c: f.capital, k: 'rey' });
      if (gap(this, 'saint', 30)) this.log(2, 'religion', [cap1(this.relArt(rel)), this.rr(rel), pl(this, rel, ' proclama ', ' proclaman ') + fem(ch, 'santo', 'santa') + ' a ', this.rp(ch), ', que reinó sobre ', this.rf(f), '.'], 'Había sido un soberano justo y piadoso; con los años, las historias de su bondad se convirtieron en milagros.');
      break;
    }
  };
  const _pan = P.pantheon;
  if (_pan) P.pantheon = function (rel, store) {
    const g = _pan.call(this, rel, store);
    if (!rel.deified || !rel.deified.length) return g;
    return g.concat(rel.deified.map(q => ({ n: q.n, female: q.female, dom: ['el trono', q.female ? 'del Trono, la Reina Divinizada' : 'del Trono, el Rey Divinizado'], deified: q.ch })));
  };

  // ═════════ reliquias que viajan
  const _tc = P.transferCity;
  P.transferCity = function (c, nf, soft) {
    const res = _tc.apply(this, arguments);
    try {
      if (soft) return res;
      for (const sh of this.shrines || []) {
        if (sh.city !== c.id || sh.moved) continue;
        const rel = this.religions[sh.rel]; if (!rel || nf.religion === sh.rel) continue;
        const saint = this.chars[sh.ch];
        const d = this.docOf(this.religions[nf.religion]);
        // el vencedor se las lleva como trofeo, o los fieles las ponen a salvo
        const safe = this.citiesNear(c, 25).filter(o => o.alive && o.religion === sh.rel && o.faction !== nf.id).sort((a, b) => b.pop - a.pop)[0];
        const trophy = d && d.muertos >= 55 && this.cities[nf.capital];
        const dst = trophy && this.rng.chance(0.5) ? this.cities[nf.capital] : safe;
        if (!dst) continue;
        sh.moved = { y: this.year, from: c.id, to: dst.id, trophy: dst.faction === nf.id };
        sh.city = dst.id;
        if (gap(this, 'relic', 30)) this.log(2, 'religion', sh.moved.trophy ? ['Los vencedores se llevan a ', this.rc(dst), ' las reliquias de ', saint ? this.rp(saint) : 'los santos', ' que se veneraban en ', this.rc(c), '.'] : ['Los fieles sacan a escondidas de ', this.rc(c), ' las reliquias de ', saint ? this.rp(saint) : 'sus santos', ' y las ponen a salvo en ', this.rc(dst), '.'],
          sh.moved.trophy ? 'Las pusieron en el templo mayor, entre los estandartes capturados. Los peregrinos siguieron llegando, ahora a otra ciudad y bajo otra bandera.' : 'Las llevaron de noche, en un carro de heno, mientras el enemigo entraba por la otra puerta.');
        break;
      }
    } catch (e) { console.error(e); }
    return res;
  };

  // ═════════ reforma y contrarreforma
  P.reformStep = function () {
    const y = this.year, r = this.rng;
    if (this.maxEra < 4 || !gap(this, 'reformChk', 10)) return;
    for (const rel of this.religions) {
      if (!rel.alive || rel.folk || rel.cities < 12 || y - rel.founded < 400 || y - (rel.reformY || rel.founded) < 600) continue;
      const d = this.docOf(rel);
      if (d.clero < 52 || !r.chance(0.05)) continue;
      const cs = this.cities.filter(c => c.alive && c.religion === rel.id && c.level >= 3);
      const holy = this.cities[rel.holy];
      const far = cs.filter(c => !holy || Math.hypot(c.x - holy.x, c.y - holy.y) > 14);
      if (!far.length) continue;
      const c = r.weighted(far, q => q.pop);
      rel.reformY = y;
      this._docForce = { clero: -r.int(30, 45), imag: -r.int(10, 30), saber: r.int(8, 20), com: r.int(0, 15) };
      const n0 = this.religions.length;
      try { this.foundReligion(this.factions[c.faction], rel, c); } finally { this._docForce = null; }
      if (this.religions.length === n0) continue;
      const nu = this.religions[this.religions.length - 1];
      nu.reform = rel.id;
      for (const o of this.citiesNear(c, 12)) if (o.alive && o.religion === rel.id && r.chance(0.45)) o.religion = nu.id;
      const eR = this.log(3, 'religion', ['Comienza la Reforma: ', cap1(this.relArt(nu)), this.rr(nu), pl(this, nu, ' se extiende desde ', ' se extienden desde '), this.rc(c), ' contra la jerarquía ', this.relArt(rel) === 'la ' ? 'de la ' : this.relArt(rel) === 'el ' ? 'del ' : 'de los ', this.rr(rel), '.'], 'Acusaban a los sacerdotes de vender el perdón y de esconder las escrituras al pueblo. Las imprentas y los predicadores hicieron el resto.');
      if (eR) eR.great = true;
      // la Iglesia vieja responde
      const od = this.docOf(rel); shift(od, 'rigor', 15); shift(od, 'pros', 15); shift(od, 'tol', -12);
      rel.counter = y;
      const holyC = holy && holy.alive ? holy : cs[0];
      this.log(2, 'religion', [cap1(this.relArt(rel)), this.rr(rel), pl(this, rel, ' responde', ' responden') + ' con la Contrarreforma: un concilio en ', this.rc(holyC), ' endurece el dogma y lanza a sus predicadores a reconquistar las almas perdidas.'], 'Se purgaron los abusos que había denunciado la Reforma, y también a quienes la habían escuchado.');
      break;
    }
  };

  // ═════════ peregrinaciones
  P.pilgrimJourney = function (rel, city, limit, routes) {
    const target = this.factions[city.faction];
    if (!target?.alive) return;
    let remaining = limit, visitors = 0;
    for (const route of routes || []) {
      const other = this.cities[route.a === city.id ? route.b : route.a];
      if (!other?.alive || other.religion !== rel.id || route.blocked || route.dead || route.v < 1) continue;
      const source = this.factions[other.faction];
      if (!source?.alive || this.peekRel(source.id, target.id)?.st === 'guerra') continue;
      const people = Math.min(remaining, other.pop * 0.02, Math.max(0, source.gold - 30) / 0.6);
      if (!(people >= 1)) continue;
      const fee = people * 0.6;
      if (source !== target) { source.gold -= fee; target.gold += fee; }
      remaining -= people; visitors += people;
      this.notePassage?.('pilgrim', other, city, people, route.key, rel.id);
      if (this.renaissanceII && people >= 4) this.mythPilgrimage?.(other, city, rel, route, people);
      if (remaining < 1) break;
    }
    if (visitors > 0) city.pilg = (city.pilg || 0) + visitors * 0.6;
    return visitors;
  };

  P.pilgrimStep = function () {
    const y = this.year, r = this.rng;
    if (y % 25 !== 11) return;
    const routes = new Map();
    if (this.renaissance) for (const route of this.routes) for (const city of [route.a, route.b]) {
      if (!routes.has(city)) routes.set(city, []);
      routes.get(city).push(route);
    }
    for (const rel of this.religions) {
      if (!rel.alive || rel.folk) continue;
      const d = this.docOf(rel);
      if (d.muertos < 50 && !has(rel.tenets, 'peregrinaje')) continue;
      const dests = [];
      const holy = this.cities[rel.holy]; if (holy && holy.alive) dests.push(holy);
      for (const sh of this.shrines || []) if (sh.rel === rel.id && this.cities[sh.city] && this.cities[sh.city].alive) dests.push(this.cities[sh.city]);
      if (!dests.length) continue;
      const flow = Math.sqrt(rel.followers || rel.cities * 200) * (has(rel.tenets, 'peregrinaje') ? 1.6 : 1);
      let holyVisitors = 0;
      for (const c of (this.renaissance ? [...new Set(dests)] : dests).slice(0, 4)) {
        if (this.renaissance) {
          const n = this.pilgrimJourney(rel, c, flow / dests.length, routes.get(c.id));
          if (c === holy) holyVisitors = n;
          continue;
        }
        const f = this.factions[c.faction]; if (!f) continue;
        const g = flow / dests.length * 0.6;
        f.gold = (f.gold || 0) + g;
        c.pop += flow / dests.length * 0.05;
        c.pilg = (c.pilg || 0) + g;
      }
      if ((!this.renaissance || holyVisitors > 0) && holy && holy.alive && (rel.followers || 0) > 3000 && r.chance(0.12) && gap(this, 'jubileo', 90)) {
        const hf = this.factions[holy.faction];
        this.log(2, 'religion', ['Gran jubileo en ', this.rc(holy), ': peregrinos de todas las tierras ', this.relArt(rel) === 'la ' ? 'de la ' : this.relArt(rel) === 'el ' ? 'del ' : 'de los ', this.rr(rel), ' llenan la ciudad santa', hf && hf.religion !== rel.id ? [', aunque ahora la gobierne ', this.art(hf), this.rf(hf), ', de otra fe'] : '', '.'], 'Las posadas no daban abasto: dormían en las plazas, en los portales y en los tejados.');
      }
    }
  };

  // ═════════ iconoclasia
  P.iconoStep = function () {
    const y = this.year, r = this.rng;
    if (y % 10 !== 3) return;
    for (const f of this.factions) {
      if (!f.alive || f.cities.length < 4 || f.era < 2) continue;
      const rel = this.religions[f.religion]; if (!rel || rel.folk) continue;
      const d = this.docOf(rel), ru = this.chars[f.ruler];
      if (!ru || y - (rel.iconoY || -999) < 250) continue;
      const fa = this.faithOf(ru);
      const want = (d.imag <= 40 && fa.pi >= 55) || (d.imag <= 50 && has(ru.traits, 'zelote'));
      if (!want || !r.chance(0.08)) continue;
      rel.iconoY = y; shift(d, 'imag', -10);
      let n = 0;
      for (const id of f.cities) { const c = this.cities[id]; if (c && c.alive && c.religion === rel.id) { c.stability = Math.max(0.05, c.stability - 0.08); n++; } }
      if (gap(this, 'icono', 60)) this.log(2, 'religion', [this.rp(ru), ' ordena destruir las imágenes sagradas en ', this.art(f), this.rf(f), `: en ${n} ciudades se rompen estatuas, se raspan los frescos y se queman los iconos.`], `Para los iconoclastas, adorar una imagen de ${rel.deity || 'Dios'} era adorar un trozo de madera. Para los demás, fue un sacrilegio que no olvidarían.`);
      if (this.addMemory) try { this.addMemory(f.culture, 'iconoclasia', 20, {}); } catch (e) { /* */ }
    }
  };

  // ═════════ concilios de unión
  P.unionStep2 = function () {
    const y = this.year, r = this.rng;
    if (y % 20 !== 13 || this.maxEra < 3 || !gap(this, 'unionChk', 20)) return;
    const live = this.religions.filter(q => q.alive && !q.folk && q.parent >= 0);
    for (const ch of live) {
      const pa = this.religions[ch.parent]; if (!pa || !pa.alive || y - ch.founded < 150) continue;
      const dist = docDist(this.docOf(ch), this.docOf(pa));
      if (dist > 70) continue;
      // un soberano poderoso que gobierna a fieles de las dos lo convoca
      const host = this.factions.filter(f => f.alive && (f.religion === pa.id || f.religion === ch.id) && f.cities.length >= 6).sort((a, b) => b.cities.length - a.cities.length)[0];
      if (!host || !r.chance(0.1)) continue;
      const seat = this.cities[host.capital]; if (!seat) continue;
      if (!rareOk(this, 'excepcional')) continue;
      // la menor se reintegra en la mayor
      const [big, small] = (pa.cities >= ch.cities ? [pa, ch] : [ch, pa]);
      for (const c of this.cities) {
        if (!c.alive) continue;
        if (c.religion === small.id) c.religion = big.id;
        if (c.mix) for (const m of c.mix) if (m.rel === small.id) m.rel = big.id;
      }
      for (const f of this.factions) if (f.religion === small.id) f.religion = big.id;
      small.alive = false; small.died = y; small.merged = big.id;
      const bd = this.docOf(big), sd = this.docOf(small); for (const k of DK) bd[k] = Math.round((bd[k] * 2 + sd[k]) / 3);
      this.docRare('unionfe', ['Concilio de Unión en ', this.rc(seat), ': tras ' + (y - ch.founded) + ' años de separación, ', this.relArt(small), this.rr(small), ' y ', this.relArt(big), this.rr(big), ' se reconcilian y vuelven a ser una sola Iglesia.'], ch.split ? `La vieja disputa —${ch.split.txt.replace(/^Se discutía /, '').split(':')[0]}— ya no importaba a nadie; ${host.name} necesitaba a todos sus súbditos rezando en el mismo templo.` : 'Los teólogos tardaron años en redactar una fórmula que ambos bandos pudieran firmar sin mentir.');
      break;
    }
  };

  // ═════════ sincretismo: la fe del pueblo y la del conquistador se funden
  P.syncStep = function () {
    const y = this.year, r = this.rng, S = X(this).sync;
    if (y % 10 !== 8) return;
    for (const c of this.cities) {
      if (!c.alive || !c.mix || c.mix.length < 2) continue;
      const by = new Map(); for (const m of c.mix) by.set(m.rel, (by.get(m.rel) || 0) + m.p);
      const L = [...by].filter(q => q[1] >= 0.25).map(q => q[0]);
      const folk = L.find(id => this.religions[id] && this.religions[id].folk), maj = L.find(id => this.religions[id] && !this.religions[id].folk);
      const key = c.id;
      if (folk == null || maj == null) { delete S[key]; continue; }
      if (!S[key] || S[key].a !== folk || S[key].b !== maj) { S[key] = { a: folk, b: maj, y }; continue; }
      if (y - S[key].y < 150 || !r.chance(0.15) || !gap(this, 'sync', 200)) continue;
      const A = this.religions[folk], B = this.religions[maj], f = this.factions[c.faction];
      const nu = this.newReligion({ culture: this.cultures[c.culture], city: c, parent: B });
      for (const t of A.tenets || []) if (!has(nu.tenets, t) && nu.tenets.length < 4 && !(PX.TENETS[t] && PX.TENETS[t].opp && has(nu.tenets, PX.TENETS[t].opp))) { nu.tenets.push(t); break; }
      const ad = this.docOf(A), bd = this.docOf(B), d = {}; for (const k of DK) d[k] = Math.round((ad[k] + bd[k] * 2) / 3); nu.doc = d;
      nu.sync = [folk, maj];
      nu.split = { from: maj, y, dims: ['muertos', 'imag'], txt: `Nadie la fundó: los fieles siguieron rezando a ${B.deity || 'su dios'}, pero también a los espíritus de sus abuelos, y con el tiempo ya no supieron distinguirlos.` };
      for (const o of [c, ...this.citiesNear(c, 8)]) {
        if (!o.alive || !o.mix) continue;
        if (o === c || (o.religion === maj || o.religion === folk) && r.chance(0.6)) {
          for (const m of o.mix) if (m.rel === folk || m.rel === maj) m.rel = nu.id;
          o.religion = nu.id;
        }
      }
      delete S[key];
      this.log(2, 'religion', ['En ', this.rc(c), ' nace ', this.relArt(nu), this.rr(nu), ': la fe de los conquistadores, ', this.relArt(B), this.rr(B), ', y los viejos cultos ', this.relArt(A) === 'la ' ? 'de la ' : this.relArt(A) === 'el ' ? 'del ' : 'de los ', this.rr(A), ' se han fundido en una sola.'], nu.split.txt);
      break;
    }
  };

  // ═════════ Estados laicos
  P.secularStep = function () {
    const y = this.year, r = this.rng;
    if (this.maxEra < 6 || y % 10 !== 9) return;
    for (const f of this.factions) {
      if (!f.alive || f.secular || f.era < 6 || f.cities.length < 3) continue;
      if (has(['teocracia', 'califato', 'episcopal', 'orden'], f.gov)) continue;
      const rel = this.religions[f.religion], d = rel ? this.docOf(rel) : null;
      const lib = f.ideo === 'liberalismo' || f.ideo === 'socialismo' || f.gov === 'republica' || f.gov === 'popular' || (f.law && f.law.relf >= 2);
      const p = (lib ? 0.12 : 0.03) * (d && d.poder >= 70 ? 0.5 : 1) * (d && d.saber >= 60 ? 1.4 : 1);
      if (!r.chance(p)) continue;
      f.secular = y;
      if (f.est) f.est.cle = Math.max(1, f.est.cle * 0.6);
      if (gap(this, 'secular', 20) || f.cities.length >= 10) this.log(2, 'religion', [cap1(this.art(f)), this.rf(f), ' separa la Iglesia del Estado: ', this.relArt(rel), this.rr(rel), pl(this, rel, ' deja de ser la fe oficial.', ' dejan de ser la fe oficial.')], f.ideo === 'socialismo' ? 'Los templos pasaron a ser escuelas, almacenes y museos. Los sacerdotes que protestaron fueron los primeros en marcharse.' : 'Las escuelas, los registros de nacimientos y los cementerios pasaron a manos del Estado. Los obispos protestaron desde el púlpito; ya no tenían otro sitio.');
    }
  };

  // ═════════ fes muertas que renacen
  P.reviveStep = function () {
    const y = this.year, r = this.rng;
    if (this.maxEra < 6 || y % 25 !== 17 || !r.chance(0.12)) return;
    const dead = this.religions.filter(q => !q.alive && q.merged == null && q.died != null && y - q.died >= 300 && !q.revived && (q.followersPeak || q.cities || 1) && this.cultures[q.culture]);
    if (!dead.length || !rareOk(this, 'excepcional')) return;
    const rel = r.pick(dead);
    const cs = this.cities.filter(c => c.alive && (c.culture === rel.culture || (this.cultures[c.culture] && this.cultures[c.culture].family === this.cultures[rel.culture].family)) && c.level >= 3);
    if (!cs.length) return;
    const c = r.weighted(cs, q => q.pop);
    rel.alive = true; rel.revived = y; rel.deadY = rel.died; rel.died = null;
    c.religion = rel.id; if (this.mixAdd) this.mixAdd(c, c.culture, rel.id, 0.2);
    const d = this.docOf(rel); shift(d, 'tol', 15); shift(d, 'mist', 10);
    const f = this.factions[c.faction];
    const who = this.newChar ? this.newChar({ f, female: r.chance(0.45), born: y - r.int(30, 50), culture: this.cultures[c.culture], city: c, role: 'Erudito', traits: ['carismatico'], boost: 'lea' }) : null;
    this.docRare('renacefe', ['En ', this.rc(c), ', ', who ? this.rp(who) : 'un grupo de eruditos', ' devuelve a la vida ', this.relArt(rel), this.rr(rel), `, extinguida hace ${y - rel.deadY} años: sus primeros fieles vuelven a rezar a ${rel.deity || 'los viejos dioses'}.`], 'Reconstruyeron los ritos con lo que contaban las inscripciones, las crónicas de sus enemigos y las canciones de las abuelas. Lo que no sabían, lo inventaron.');
  };

  // ═════════ el milagro que parte una Iglesia
  P.miracleStep = function () {
    const y = this.year, r = this.rng;
    if (y % 5 !== 2 || !r.chance(0.15)) return;
    for (const c of this.cities) {
      if (!c.alive || !(c.plague > 0) || c.level < 3) continue;
      const rel = this.religions[c.religion]; if (!rel || rel.folk || !rel.alive) continue;
      const d = this.docOf(rel); if (d.clero < 55 || d.mist > 60) continue;
      const saint = (this.figures || []).map(id => this.chars[id]).find(ch => ch && ch.died == null && ch.fig && ch.fig.k === 'santo' && ch.city === c.id);
      if (!saint || !rareOk(this, 'legendario') || (this.rareN && this.rareN.milagro >= 2)) continue;
      c.plague = 0;
      this._docForce = { mist: r.int(25, 40), clero: -r.int(20, 35) };
      const n0 = this.religions.length;
      try {
        const c0 = this.chron.length;
        this.foundReligion(this.factions[c.faction], rel, c);
        for (let i = this.chron.length - 1; i >= c0; i--) if (/Cisma/.test(txtOf(this.chron[i]))) { this.retractEventAt(i); break; }
      } finally { this._docForce = null; }
      if (this.religions.length === n0) return;
      const nu = this.religions[this.religions.length - 1];
      nu.miracle = { y, c: c.id, by: saint.id };
      saint.fame = (saint.fame || 0) + 6;
      if (saint.fig && saint.fig.works) saint.fig.works.push({ y, n: `El milagro de ${c.name}`, k: 'milagro' });
      this.docRare('milagro', ['Milagro en ', this.rc(c), ': la peste se detiene de un día para otro cuando ', this.rp(saint), ' bendice la ciudad. La jerarquía ', this.relArt(rel) === 'la ' ? 'de la ' : this.relArt(rel) === 'el ' ? 'del ' : 'de los ', this.rr(rel), ' lo niega, y los que lo vieron fundan ', this.relArt(nu), this.rr(nu), '.'], 'Los sacerdotes dijeron que la peste se había ido sola, como siempre. Los que habían visto morir a sus hijos la víspera no les creyeron, y dejaron de necesitarlos.');
      return;
    }
  };

  // ═════════ gancho anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const run = (k, fn) => { try { fn(); } catch (e) { console.error(k, e); } };
    if (this.year % 50 === 0) for (const rel of this.religions) if (rel.alive && !rel.doc) this.docOf(rel);
    run('docOp', () => this.docOpinion());
    // las Iglesias viejas y grandes se vuelven jerarquías; las perseguidas, más rigoristas
    if (this.year % 100 === 37) run('drift', () => { for (const rel of this.religions) { if (!rel.alive || rel.folk) continue; const d = this.docOf(rel); if (rel.cities >= 15 && this.year - rel.founded >= 200 && d.clero < 85) shift(d, 'clero', 3); if (rel.cities <= 2 && d.rigor < 90) shift(d, 'rigor', 2); if (this.maxEra >= 6 && d.tol < 80) shift(d, 'tol', 2); } });
    run('rfaith', () => this.rulerFaithStep());
    if (this.year % 5 === 0) run('saint', () => this.saintStep());
    run('rsaint', () => this.royalSaintStep());
    run('reform', () => this.reformStep());
    run('pilg', () => this.pilgrimStep());
    run('icono', () => this.iconoStep());
    run('union', () => this.unionStep2());
    run('sync', () => this.syncStep());
    run('secular', () => this.secularStep());
    run('revive', () => this.reviveStep());
    run('miracle', () => this.miracleStep());
  };

  // ═════════ interfaz
  const insBefore = (h, mark, b) => { const i = h.indexOf(mark); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : null; };
  const firstH3 = (h, b) => { const i = h.indexOf('<h3'); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b; };
  if (U) {
    U.docHTML = function (rel) {
      const s = this.sim, d = rel.doc; if (!d) return '<h3>DOCTRINA</h3><p class="muted">La doctrina todavía no está registrada.</p>';
      let h = '<h3>DOCTRINA</h3>';
      if (rel.split) {
        const pa = s.religions[rel.split.from];
        h += `<div class="small">Se separó ${pa ? (s.relArt(pa) === 'la ' ? 'de la ' : s.relArt(pa) === 'el ' ? 'del ' : 'de los ') + this.lr(pa) : ''} en ${fy(rel.split.y)}. ${esc(rel.split.txt)}</div>`;
      }
      const pd = rel.split ? s.religions[rel.split.from]?.doc : null;
      for (const D of DIM) {
        const v = d[D.k], chg = pd && rel.split.dims.indexOf(D.k) >= 0;
        h += `<div class="doc-row${chg ? ' chg' : ''}" title="${esc(D.n)}: ${v}"><span class="doc-lo">${esc(D.lo)}</span><span class="doc-bar"><i style="left:${clamp(v, 2, 98)}%"></i>${chg ? `<b style="left:${clamp(pd[D.k], 2, 98)}%"></b>` : ''}</span><span class="doc-hi">${esc(D.hi)}</span></div>`;
      }
      if (rel.reform != null && s.religions[rel.reform]) h += `<div class="small muted">Nació de la Reforma contra ${this.lr(s.religions[rel.reform])}.</div>`;
      if (rel.counter) h += `<div class="small muted">Contrarreforma en ${fy(rel.counter)}.</div>`;
      if (rel.sync) h += `<div class="small muted">Fe sincrética: ${rel.sync.map(id => this.lr(s.religions[id])).join(' + ')}.</div>`;
      if (rel.revived) h += `<div class="small muted">Renació en ${fy(rel.revived)}, tras extinguirse en ${fy(rel.deadY)}.</div>`;
      if (rel.miracle) h += `<div class="small muted">Nació de un milagro en ${this.lc(s.cities[rel.miracle.c])} (${fy(rel.miracle.y)}).</div>`;
      if (rel.merged != null && s.religions[rel.merged]) h += `<div class="small muted">Se reunió con ${this.lr(s.religions[rel.merged])} en ${fy(rel.died)}.</div>`;
      const sts = rel.saints || [], dei = rel.deified || [], rel2 = (s.shrines || []).filter(q => q.rel === rel.id && q.moved);
      if (sts.length || dei.length || rel2.length) {
        h += '<h3>SANTOS Y RELIQUIAS</h3>';
        for (const q of dei.slice(-4)) h += `<div class="row"><span class="grow">☀ ${this.lp(s.chars[q.ch])}</span><span class="num small">${q.female ? 'divinizada' : 'divinizado'} · ${fy(q.y)}</span></div>`;
        for (const q of sts.slice(-8)) { const ch = s.chars[q.ch]; h += `<div class="row"><span class="grow">✝ ${this.lp(ch)}</span><span class="num small">${q.k === 'rey' ? (ch && ch.female ? 'reina santa' : 'rey santo') : (ch && ch.female ? 'santa' : 'santo')} · ${fy(q.y)}</span></div>`; }
        for (const q of rel2.slice(-3)) h += `<div class="small muted">Reliquias de ${this.lp(s.chars[q.ch])}: de ${this.lc(s.cities[q.moved.from])} a ${this.lc(s.cities[q.moved.to])} (${fy(q.moved.y)}${q.moved.trophy ? ', como botín' : ''}).</div>`;
      }
      return h;
    };
    const _pr = U.pReligion;
    U.pReligion = function (r) {
      const h = _pr.call(this, r); if (!r) return h;
      try { const b = this.docHTML(r); return insBefore(h, '<h3>RELIGIÓN OFICIAL', b) || insBefore(h, '<h3>HISTORIA', b) || h + b; } catch (e) { console.error(e); return h; }
    };
    U.faithHTML = function (f) {
      const s = this.sim, ru = s.chars[f.ruler];
      const pop = s.popFaith(f), fa = ru?.faith;
      const diffPop = pop.rel !== f.religion, diffRu = fa && fa.rel !== f.religion;
      if (!diffPop && !diffRu && !f.secular && !(pop.off < 0.75)) return '';
      let h = '<h3>FE</h3>';
      h += `<div class="row"><span class="grow">${f.secular ? 'Estado laico desde ' + fy(f.secular) : 'Fe oficial'}</span><span class="num">${this.lr(s.religions[f.religion])} <span class="muted small">· ${Math.round(pop.off * 100)}% del pueblo</span></span></div>`;
      if (diffPop) h += `<div class="row"><span class="grow">Fe de la mayoría</span><span class="num">${this.lr(s.religions[pop.rel])} <span class="muted small">· ${Math.round(pop.p * 100)}%</span></span></div>`;
      if (diffRu) h += `<div class="row"><span class="grow">Fe ${ru.female ? 'de la soberana' : 'del soberano'}</span><span class="num">${this.lr(s.religions[fa.rel])}</span></div>`;
      return h;
    };
    const _pf = U.pFaction;
    U.pFaction = function (f) {
      const h = _pf.call(this, f); if (!f || !f.alive) return h;
      try { const b = this.faithHTML(f); if (!b) return h; return insBefore(h, '<h3>MINORÍAS', b) || insBefore(h, '<h3>CIUDADES', b) || h + b; } catch (e) { console.error(e); return h; }
    };
    const _pch = U.pChar;
    U.pChar = function (ch) {
      const h = _pch.call(this, ch); if (!ch) return h;
      try {
        const s = this.sim; let b = '';
        if (ch.deified) b += `<div class="banner good">${ch.female ? 'Divinizada' : 'Divinizado'} en ${fy(ch.deified.y)}: ${s.relArt(s.religions[ch.deified.rel])}${esc(s.religions[ch.deified.rel].name)} ${ch.female ? 'la' : 'lo'} venera como ${ch.female ? 'diosa' : 'dios'}</div>`;
        if (ch.saint) b += `<div class="banner good">${ch.female ? 'Santa' : 'Santo'} de ${s.relArt(s.religions[ch.saint.rel])}${esc(s.religions[ch.saint.rel].name)} desde ${fy(ch.saint.y)}</div>`;
        if (ch.faith && ch.rulerOf != null && ch.rulerOf >= 0) {
          const f = s.factions[ch.rulerOf], r = s.religions[ch.faith.rel];
          const pi = ch.faith.pi, w = pi >= 80 ? 'ferviente' : pi >= 60 ? 'devot' + (ch.female ? 'a' : 'o') : pi >= 35 ? 'practicante' : pi >= 15 ? 'tibi' + (ch.female ? 'a' : 'o') : 'descreíd' + (ch.female ? 'a' : 'o');
          if (r) b += `<div class="small muted">Fe personal: ${this.lr(r)} · ${w}${f && f.religion !== r.id ? ' <span style="color:#e8964a">(no es la fe de su reino)</span>' : ''}</div>`;
        }
        return b ? firstH3(h, b) : h;
      } catch (e) { console.error(e); return h; }
    };
  }
})();
