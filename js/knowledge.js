// Fase 18 · el saber no es una escalera. Los 42 inventos se agrupan en doce ramas, y cada Estado está en una etapa
// distinta en cada una: puede conocer la pólvora y no haberla adoptado, o haber industrializado el hierro sin saber
// leer. Los rezagados dan saltos al tocar a los adelantados; el saber se pierde en las épocas oscuras y se redescubre
// siglos después. Y cada Estado tiene su propio mundo conocido: primeros contactos, expediciones que descubren
// continentes enteros (o se pierden en el mar), y mapas antiguos con islas que nunca existieron.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI && PX.UI.prototype;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const fy = y => (PX.fmtYear ? PX.fmtYear(y) : String(y));
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  const txtOf = e => e.parts.map(p => (typeof p === 'string' ? p : (p && p.n) || '')).join('');
  const INV = PX.INVENTIONS || [], INV_BY = PX.INV_BY || {};
  const pron = d => (/^las /.test(d.t) ? 'las' : /^los /.test(d.t) ? 'los' : /^la /.test(d.t) ? 'la' : 'lo');

  // ═════════ las doce ramas
  const BR = [
    { k: 'agr', n: 'Agricultura', inv: ['agricultura', 'domesticacion', 'riego', 'arado', 'molino', 'fertilizantes'] },
    { k: 'art', n: 'Oficios', inv: ['ceramica', 'rueda', 'arco', 'acueducto'] },
    { k: 'met', n: 'Metalurgia', inv: ['bronce', 'hierro', 'acero'] },
    { k: 'esc', n: 'Escritura', inv: ['escritura', 'alfabeto', 'papel', 'imprenta'] },
    { k: 'mat', n: 'Cálculo y astros', inv: ['calendario', 'matematicas', 'telescopio', 'computadora'] },
    { k: 'nav', n: 'Navegación', inv: ['canoa', 'vela', 'cartografia', 'brujula', 'carabela'] },
    { k: 'gue', n: 'Arte de la guerra', inv: ['caballeria', 'estribo', 'polvora', 'avion'] },
    { k: 'fil', n: 'Pensamiento', inv: ['filosofia', 'universidad'] },
    { k: 'med', n: 'Medicina', inv: ['medicina', 'vacunas', 'antibioticos'] },
    { k: 'eco', n: 'Dinero', inv: ['moneda', 'banca'] },
    { k: 'ene', n: 'Energía', inv: ['vapor', 'electricidad'] },
    { k: 'com', n: 'Transporte y señales', inv: ['ferrocarril', 'telegrafo', 'radio'] },
  ];
  // los inventos que no estén en ninguna rama van a la más parecida (por si se añaden más)
  for (const d of INV) if (!BR.some(b => b.inv.indexOf(d.k) >= 0)) BR[d.fx && d.fx.mil ? 6 : d.fx && d.fx.food ? 0 : d.fx && d.fx.sea ? 5 : 7].inv.push(d.k);
  PX.KBRANCH = BR;
  const BR_OF = {}; for (const b of BR) for (const k of b.inv) BR_OF[k] = b.k;
  const ST = ['desconocida', 'conocida', 'adoptada', 'industrializada', 'madura'];
  const STC = ['#555', '#a89060', '#8fd08a', '#e0c060', '#6fb0e0'];
  const X = s => s.kno || (s.kno = { gap: {}, lost: {}, contacts: {}, exp: [], disc: [], myths: 0, worldEra: 0, lead: -1 });
  const gap = (s, k, g) => { const G = X(s).gap; if (s.year - (G[k] != null ? G[k] : -9999) < g) return false; G[k] = s.year; return true; };

  // etapa de un Estado en una rama
  P.branchStage = function (f, b) {
    const ks = b.inv.filter(k => INV_BY[k]);
    const kn = ks.filter(k => f.invs && f.invs[k]);
    if (!kn.length) return 0;
    const y = this.year, first = Math.min(...kn.map(k => f.invs[k].y));
    const frac = kn.length / ks.length;
    if (frac >= 0.999 && y - first >= 150 && f.era >= 6) return 4;
    if (f.era >= 7 && frac >= 0.6 && kn.some(k => INV_BY[k].e >= 6)) return 3;
    if (y - first >= 25 || frac >= 0.5) return 2;
    return 1;
  };
  P.techStep2 = function () {
    const y = this.year, x = X(this);
    for (const f of this.factions) {
      if (!f.alive || (y + f.id) % 10 !== 4) continue;
      const br = f.br || (f.br = {});
      for (const b of BR) {
        const st = this.branchStage(f, b), old = br[b.k] || 0;
        br[b.k] = st;
        // el primer Estado del mundo que industrializa (o madura) una rama
        if (st >= 3 && old < 3) {
          const key = b.k + st;
          if (!(x.firstSt || (x.firstSt = {}))[key]) {
            x.firstSt[key] = { f: f.id, y };
            if (gap(this, 'ind', 30)) this.log(2, 'tecnologia', [cap1(this.art(f)), this.rf(f), st === 3 ? ` es el primer Estado del mundo que industrializa ${b.n === 'Agricultura' ? 'el campo' : 'su ' + b.n.toLowerCase()}.` : ` lleva su ${b.n.toLowerCase()} a la madurez antes que nadie.`], st === 3 ? 'Lo que antes hacían los artesanos de uno en uno lo hacían ahora las fábricas por miles.' : 'Ya no inventaban: perfeccionaban, enseñaban y exportaban.');
          }
        }
      }
    }
  };
  // efecto en el progreso: las ramas maduras y el pensamiento empujan; la doctrina también
  const _te = P.ethosTech;
  P.ethosTech = function (f) {
    let t = _te ? _te.call(this, f) : 0;
    try {
      const br = f.br; if (br) { t += (br.fil || 0) * 0.04 + (br.esc || 0) * 0.03 + (br.mat || 0) * 0.02; }
      if (this.docKnow) t += this.docKnow(f);
      if (f.catchUp && f.catchUp > this.year) t += 0.5;
    } catch (e) { /* */ }
    return t;
  };

  // ═════════ la era del mundo y los saltos de los rezagados
  P.worldEraStep = function () {
    const x = X(this), y = this.year;
    if (y % 10 !== 0) return;
    const fs = this.factions.filter(f => f.alive && f.cities.length);
    if (!fs.length) return;
    let lead = fs[0]; for (const f of fs) if (f.tp > lead.tp) lead = f;
    const pops = fs.map(f => [f.era, f.pop || 1]).sort((a, b) => a[0] - b[0]);
    let tot = 0; for (const p of pops) tot += p[1];
    let acc = 0, med = 0; for (const p of pops) { acc += p[1]; if (acc >= tot / 2) { med = p[0]; break; } }
    x.worldEra = med; x.lead = lead.id; x.leadEra = lead.era;
    // un rezagado que toca a un adelantado da un salto: no repite el camino, copia el final
    for (const f of fs) {
      if (f.era > lead.era - 2 || f.cities.length < 3 || (f.catchY && y - f.catchY < 150)) continue;
      const ties = [...(f.neighbors || []), ...(f.partners ? [...f.partners] : [])].map(id => this.factions[id]).filter(g => g && g.alive && g.era >= f.era + 2);
      if (!ties.length || !this.rng.chance(0.08)) continue;
      const t = ties.reduce((a, b) => (b.era > a.era ? b : a));
      f.catchY = y; f.catchUp = y + 60;
      const ERAS = PX.ERAS, nx = ERAS[f.era + 1];
      if (nx) f.tp = Math.max(f.tp, f.tp + (nx.tp - f.tp) * 0.6);
      // aprende de golpe varios inventos del maestro
      let n = 0; for (const d of INV) if (d.e <= f.era + 1 && t.invs && t.invs[d.k] && !(f.invs && f.invs[d.k]) && n < 4) { this.learn(f, d, t.id); n++; }
      if (gap(this, 'leap', 60) || f.cities.length >= 10) this.log(2, 'tecnologia', [cap1(this.art(f)), this.rf(f), ' da un salto: copia de ', this.art(t), this.rf(t), ` en una generación lo que a otros les costó siglos${n ? ` (${n} inventos de golpe)` : ''}.`], 'Contrataron a sus ingenieros, tradujeron sus libros y enviaron a sus hijos a estudiar a sus universidades. No necesitaban inventar la rueda: podían comprarla.');
    }
  };

  // ═════════ saber perdido y redescubierto
  P.loseStep = function () {
    const y = this.year, r = this.rng, x = X(this);
    if (y % 5 !== 3) return;
    for (const f of this.factions) {
      if (!f.alive || !f.invs) continue;
      const dark = f.darkUntil > y, crisis = (f.decay || 0) > 0.7;
      if (!dark && !crisis) continue;
      if (!r.chance(dark ? 0.25 : 0.06)) continue;
      // se olvida lo más reciente y frágil: lo de la frontera de su era
      const cand = Object.keys(f.invs).filter(k => INV_BY[k] && INV_BY[k].e >= f.era - 1 && INV_BY[k].e >= 1 && k !== 'agricultura');
      if (!cand.length) continue;
      const k = r.pick(cand), d = INV_BY[k];
      (f.lostInv || (f.lostInv = {}))[k] = { y, was: f.invs[k].y };
      delete f.invs[k];
      this.invFx(f);
      // ¿lo sabe todavía alguien en el mundo?
      const still = this.factions.some(g => g.alive && g.invs && g.invs[k]);
      if (!still && !x.lost[k]) {
        x.lost[k] = { y, f: f.id };
        if (this.rareOk ? this.rareOk('excepcional') : true) this.knoRare('saberperdido', [`Se pierde ${d.t}: con la decadencia `, this.art(f) === 'la ' ? 'de la ' : 'del ', this.rf(f), ', ya no queda en el mundo nadie que sepa hacer' + pron(d) + '.'], 'Quedaron las ruinas de lo que habían construido, y nadie que supiera cómo. Los viajeros las miraban como obra de gigantes.');
        else this.log(2, 'tecnologia', [`Se pierde ${d.t}: ya nadie en el mundo sabe hacer${pron(d)}.`]);
      } else if (f.cities.length >= 4 && gap(this, 'lose', 40)) this.log(1, 'tecnologia', [cap1(this.art(f)), this.rf(f), ` olvida ${d.t}: en sus ciudades ya no queda quien ${pron(d)} domine.`], 'Los maestros murieron sin discípulos, y los libros se pudrieron en los sótanos.');
    }
  };
  const _learn = P.learn;
  P.learn = function (f, d, from, by, manuscript) {
    const res = _learn.apply(this, arguments);
    try {
      const x = X(this), L = x.lost[d.k];
      if (L && !L.back) {
        L.back = this.year; L.bf = f.id;
        const e = this.log(3, 'tecnologia', [cap1(this.art(f)), this.rf(f), ` redescubre ${d.t}, ${this.year - L.y} años después de que el mundo ${pron(d)} olvidara.`], manuscript ? 'La escuela cotejó y estudió un ejemplar conservado del tratado técnico.' :
          this.renaissanceII ? 'El método de redescubrimiento queda sin documentar.' : 'Un erudito encontró en un manuscrito medio roído la descripción de un ingenio antiguo, y no paró hasta hacerlo funcionar.');
        if (e) e.great = true;
      }
      if (f.lostInv && f.lostInv[d.k]) delete f.lostInv[d.k];
    } catch (e) { console.error(e); }
    return res;
  };

  // ═════════ rarezas propias
  const RDEF = [
    { k: 'saberperdido', tier: 'excepcional', cat: 'Saber', type: 'tecnologia', n: 'Un saber que el mundo entero olvida', ext: true },
    { k: 'continente', tier: 'excepcional', cat: 'Saber', type: 'tecnologia', n: 'El descubrimiento de un continente', ext: true },
  ];
  const RB = {}; for (const d of RDEF) RB[d.k] = d;
  if (PX.RARE) for (const d of RDEF) if (!PX.RARE.some(q => q.k === d.k)) PX.RARE.push(d);
  P.knoRare = function (k, parts, why) {
    const d = RB[k], tier = d.tier;
    const e = this.log(3, d.type, parts, why);
    if (e) {
      e.rare = tier; e.rareK = k; e.great = true;
      const a = this.rareSeen || (this.rareSeen = []);
      a.push({ k, y: this.year, tier, txt: txtOf(e), ev: e.id });
      if (a.length > 400) a.splice(0, a.length - 400);
    }
    (this.rareCool || (this.rareCool = {}))[k] = this.year; this.rareLast = this.year;
    const N = this.rareN || (this.rareN = {}); N[k] = (N[k] || 0) + 1;
    return e;
  };

  // ═════════ el mundo conocido
  const geoName = (s, g) => g.name || (g.k === 'tierra' ? 'una tierra sin nombre' : g.k === 'isla' ? 'una isla sin nombre' : 'un lugar sin nombre');
  const geoArt = g => { if (!g.name) return ''; const gk = PX.GEO_KIND && PX.GEO_KIND[g.k]; const a = gk ? gk.art : ''; return a ? a + ' ' : ''; };
  const LANDK = { tierra: 1, isla: 1 };
  P.reachOf = function (f) { return 10 + f.era * 3 + (f.invSea || 0) * 25; };
  P.knownStep = function () {
    const y = this.year, r = this.rng, x = X(this);
    if (!this.geo || !this.geo.length) return;
    for (const f of this.factions) {
      if (!f.alive || (y + f.id) % 20 !== 6) continue;
      const K = f.known || (f.known = {});
      const R = this.reachOf(f);
      const cs = f.cities.map(id => this.cities[id]).filter(c => c && c.alive);
      let added = 0;
      for (const g of this.geo) {
        if (K[g.id] != null) continue;
        let ok = false;
        for (const c of cs) { const d = Math.hypot(c.x - g.x, c.y - g.y); if (d <= R * (LANDK[g.k] ? 1.1 : 0.9) || (this.geoOf && this.geoOf.isl[c.i] === g.id)) { ok = true; break; } }
        if (ok) { K[g.id] = y; added++; }
      }
      // los mapas viajan con los mercaderes y los aliados
      for (const id of f.partners ? [...f.partners] : []) {
        const o = this.factions[id]; if (!o || !o.alive || !o.known || !r.chance(0.3)) continue;
        for (const k in o.known) if (K[k] == null && r.chance(0.25)) { K[k] = y; added++; }
      }
      // ¿a quién conoce ya?
      this.contactCheck(f);
      if (f.mapMyth && !f.mapMyth.gone) this.mythCheck(f);
    }
  };
  P.knownFrac = function (f) { if (!this.geo || !f.known) return 0; let n = 0; for (const k in f.known) n++; return n / this.geo.length; };
  // primer contacto: dos pueblos que no se conocían se encuentran
  P.contactCheck = function (f) {
    const x = X(this), K = f.known; if (!K) return;
    const isl = this.geoOf ? this.geoOf.isl : null; if (!isl) return;
    const myL = new Set(f.cities.map(id => this.cities[id]).filter(c => c && c.alive).map(c => isl[c.i]));
    for (const g of this.factions) {
      if (!g.alive || g === f || !g.cities.length) continue;
      const key = f.id < g.id ? f.id + '-' + g.id : g.id + '-' + f.id;
      if (x.contacts[key] != null) continue;
      const gc = this.cities[g.capital]; if (!gc || !gc.alive) continue;
      const gl = isl[gc.i];
      const sameLand = myL.has(gl);
      const knows = gl >= 0 && K[gl] != null;
      const rl = this.peekRel(f.id, g.id);
      if (!(sameLand || knows || (rl && rl.trade))) continue;
      x.contacts[key] = this.year;
      if (sameLand || this.year < 200) continue;
      // sólo cuenta como acontecimiento si eran mundos separados: distinta tierra y distinta familia cultural
      const ua = this.cultures[f.culture], ub = this.cultures[g.culture];
      if (ua && ub && ua.family === ub.family) continue;
      if (f.cities.length < 4 || g.cities.length < 4 || !gap(this, 'contact', 90)) continue;
      const land = this.geo[gl];
      const e = this.log(2, 'diplomacia', ['Primer contacto: los navegantes ', this.art(f) === 'la ' ? 'de la ' : 'del ', this.rf(f), ' llegan a las costas ', this.art(g) === 'la ' ? 'de la ' : 'del ', this.rf(g), land && land.name ? [', en ', geoArt(land), land.name] : '', '. Ninguno de los dos pueblos sabía que el otro existía.'], 'Se miraron con asombro: otros dioses, otras ropas, otra lengua. Se entendieron por señas, intercambiaron regalos, y cada uno volvió a casa contando que había encontrado un mundo nuevo.');
      if (e) e.great = true;
      const r2 = this.getRel(f.id, g.id); r2.op = clamp(r2.op + (this.rng.chance(0.6) ? 10 : -15), -100, 100);
    }
  };
  // expediciones a lo desconocido
  P.expeditionStep = function () {
    const y = this.year, r = this.rng, x = X(this);
    // las que están en el mar
    for (const q of x.exp) {
      if (q.end != null || y < q.due) continue;
      q.end = y;
      const f = this.factions[q.f], g = this.geo[q.g];
      if (!f || !f.alive || !g) continue;
      if (!q.ok) {
        if (gap(this, 'expLost', 30)) this.log(1, 'tecnologia', ['La expedición que ', this.art(f), this.rf(f), ' envió hacia lo desconocido no regresa nunca.'], 'Durante años, las familias de los marineros siguieron subiendo cada tarde al faro.');
        continue;
      }
      const K = f.known || (f.known = {});
      const first = !this.factions.some(o => o !== f && o.alive && o.known && o.known[g.id] != null) && !(g.by >= 0 && this.cultures[g.by] && this.cultures[g.by].id !== f.culture && this.cities.some(c => c.alive && this.geoOf.isl[c.i] === g.id));
      K[g.id] = y;
      for (const h of this.geo) if (Math.hypot(h.x - g.x, h.y - g.y) < 14 && K[h.id] == null) K[h.id] = y;
      q.found = true;
      const nm = geoName(this, g);
      const big = g.k === 'tierra';
      const inhabited = this.cities.some(c => c.alive && this.geoOf.isl[c.i] === g.id);
      const leader = q.by != null ? this.chars[q.by] : null;
      if (big && first && (this.rareOk ? this.rareOk('excepcional') : true)) {
        x.disc.push({ g: g.id, f: f.id, y });
        this.knoRare('continente', [leader ? [this.rp(leader), ', al servicio '] : 'Una expedición ', leader ? (this.art(f) === 'la ' ? 'de la ' : 'del ') : (this.art(f) === 'la ' ? 'de la ' : 'del '), this.rf(f), ', descubre ', geoArt(g), nm, inhabited ? ': una tierra inmensa, y habitada por pueblos que nadie conocía.' : ': una tierra inmensa y vacía que no figuraba en ningún mapa.'], 'Durante generaciones se había creído que más allá del horizonte solo había agua y monstruos. Volvieron con plantas desconocidas, oro y muestras de una tierra que no se acababa nunca.');
      } else if (gap(this, 'exp', 25)) {
        x.disc.push({ g: g.id, f: f.id, y });
        this.log(first ? 2 : 1, 'tecnologia', [leader ? [this.rp(leader), ' regresa'] : 'Regresa la expedición', ' ', this.art(f) === 'la ' ? 'de la ' : 'del ', this.rf(f), ': ha llegado hasta ', geoArt(g), nm, first ? ', donde nunca había llegado nadie de su mundo.' : '.'], inhabited ? 'Allí vivían otros pueblos, que los recibieron con tanta curiosidad como recelo.' : 'Volvieron con mapas nuevos y con la certeza de que el mundo era más grande de lo que creían.');
      }
    }
    x.exp = x.exp.filter(q => q.end == null || y - q.end < 300).slice(-40);
    if (y % 10 !== 8 || !this.geo) return;
    // las que zarpan
    for (const f of this.factions) {
      if (!f.alive || f.era < 3 || f.cities.length < 3 || !r.chance(0.04)) continue;
      if (x.exp.some(q => q.f === f.id && q.end == null)) continue;
      const nav = (f.invs && (f.invs.carabela || f.invs.brujula)) ? 1 : f.invs && f.invs.cartografia ? 0.5 : 0;
      if (!nav) continue;
      const coast = f.cities.map(id => this.cities[id]).find(c => c && c.alive && c.coastal); if (!coast) continue;
      const K = f.known || (f.known = {});
      const R = this.reachOf(f) * (nav === 1 ? 3 : 1.8);
      const tg = this.geo.filter(g => LANDK[g.k] && K[g.id] == null && Math.hypot(g.x - coast.x, g.y - coast.y) <= R);
      if (!tg.length) continue;
      const g = r.weighted(tg, q => q.size);
      const ex = (this.figures || []).map(id => this.chars[id]).find(ch => ch && ch.died == null && ch.fig && ch.fig.k === 'explorador' && ch.court === f.id);
      const ok = r.chance(nav === 1 ? 0.8 : 0.55);
      x.exp.push({ f: f.id, g: g.id, y, due: y + r.int(2, 6), ok, by: ex ? ex.id : null, end: null });
    }
  };
  // mapas antiguos: islas que nunca existieron
  const MYTH = ['la Isla de las Siete Ciudades', 'la Isla Bienaventurada', 'el Continente Austral', 'la Isla de Plata', 'la Tierra de los Hombres sin Cabeza', 'la Isla Errante', 'el País del Oro', 'la Isla de las Mujeres', 'la Isla del Fuego Eterno'];
  P.mapMythStep = function () {
    const y = this.year, r = this.rng;
    if (y % 25 !== 12) return;
    for (const f of this.factions) {
      if (!f.alive || f.mapMyth || f.era < 2 || f.era > 5 || f.cities.length < 3 || !r.chance(0.06)) continue;
      const coast = f.cities.map(id => this.cities[id]).find(c => c && c.alive && c.coastal); if (!coast) continue;
      const used = new Set(this.factions.filter(g => g.mapMyth).map(g => g.mapMyth.n));
      const opts = MYTH.filter(n => !used.has(n)); if (!opts.length) return;
      const ang = r.next() * Math.PI * 2, d = this.reachOf(f) * 2;
      f.mapMyth = { n: r.pick(opts), y, x: Math.round(coast.x + Math.cos(ang) * d), yy: Math.round(coast.y + Math.sin(ang) * d), gone: null };
      if (f.cities.length >= 6 && r.chance(0.5)) this.log(1, 'cultura', ['Los cartógrafos ', this.art(f) === 'la ' ? 'de la ' : 'del ', this.rf(f), ` dibujan en sus mapas ${f.mapMyth.n}, más allá del mar.`], 'Nadie la había visto, pero todos los marineros conocían a alguien que conocía a alguien que había estado allí.');
    }
  };
  P.mythCheck = function (f) {
    const m = f.mapMyth, y = this.year;
    if (y - m.y < 150) return;
    // cuando sus barcos ya alcanzan aquel lugar, o la isla lleva siglos sin aparecer
    const R = this.reachOf(f) * 2.2;
    const coast = f.cities.map(id => this.cities[id]).find(c => c && c.alive && c.coastal);
    const reach = coast && Math.hypot(m.x - coast.x, m.yy - coast.y) <= R && f.era >= 5;
    if (!reach && y - m.y < 600) return;
    m.gone = y;
    if (gap(this, 'myth', 50)) this.log(f.cities.length >= 8 ? 2 : 1, 'cultura', ['Los cartógrafos ', this.art(f) === 'la ' ? 'de la ' : 'del ', this.rf(f), ` borran de sus mapas ${m.n}: ${reach ? 'sus barcos han surcado aquel mar y allí no hay nada' : 'en siglos, nadie ha conseguido encontrarla'}.`], `Había figurado en sus cartas durante ${y - m.y} años. Algunos viejos marineros siguieron jurando que existía, y que se escondía de quien la buscaba.`);
  };

  // ═════════ gancho anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const run = (k, fn) => { try { fn(); } catch (e) { console.error(k, e); } };
    run('tech2', () => this.techStep2());
    run('wera', () => this.worldEraStep());
    run('lose', () => this.loseStep());
    run('known', () => this.knownStep());
    run('exp', () => this.expeditionStep());
    run('mmyth', () => this.mapMythStep());
  };

  // ═════════ interfaz
  const insBefore = (h, mark, b) => { const i = h.indexOf(mark); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : null; };
  if (U) {
    U.knoHTML = function (f) {
      const s = this.sim; if (!f.br) return '';
      let h = '<h3>SABER</h3><div class="kno-grid">';
      for (const b of BR) {
        const st = f.br[b.k] || 0;
        h += `<div class="kno-cell" title="${esc(b.n)}: ${ST[st]}"><span class="kno-n">${esc(b.n)}</span><span class="kno-pips">${[1, 2, 3, 4].map(i => `<i style="background:${i <= st ? STC[st] : '#0006'}"></i>`).join('')}</span><span class="kno-st" style="color:${STC[st]}">${ST[st]}</span></div>`;
      }
      h += '</div>';
      const lost = Object.keys(f.lostInv || {});
      if (lost.length) h += `<div class="small" style="color:#e8964a">Saber olvidado: ${lost.slice(0, 5).map(k => INV_BY[k] ? INV_BY[k].n : k).join(', ')}.</div>`;
      if (f.catchUp > s.year) h += '<div class="small muted">Está dando un salto: aprende de sus vecinos más adelantados.</div>';
      // el mundo conocido
      const fr = s.knownFrac(f);
      if (f.known) {
        h += `<h3>MUNDO CONOCIDO</h3><div class="row"><span class="grow">Del mundo, conoce</span><span class="num">${Math.round(fr * 100)}%</span></div><div class="phbar"><i style="width:${Math.round(fr * 100)}%;background:#6fb0e0"></i></div>`;
        const disc = (s.kno ? s.kno.disc : []).filter(q => q.f === f.id).slice(-4);
        for (const q of disc) { const g = s.geo[q.g]; if (g) h += `<div class="small">Descubrió ${esc(geoArt(g) + geoName(s, g))} en ${fy(q.y)}.</div>`; }
        if (f.mapMyth) h += `<div class="small muted">${f.mapMyth.gone ? `Sus mapas antiguos mostraban ${esc(f.mapMyth.n)}, que nunca existió (borrada en ${fy(f.mapMyth.gone)}).` : `Sus mapas muestran ${esc(f.mapMyth.n)}, más allá del mar.`}</div>`;
      }
      return h;
    };
    const _pf = U.pFaction;
    U.pFaction = function (f) {
      const h = _pf.call(this, f); if (!f || !f.alive) return h;
      try { const b = this.knoHTML(f); if (!b) return h; return insBefore(h, '<h3>INVENTOS', b) || insBefore(h, '<h3>CIUDADES', b) || h + b; } catch (e) { console.error(e); return h; }
    };
  }
})();
