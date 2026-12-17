// Mundo vivo: geografía con nombre, prodigios y catástrofes, objetos legendarios, personas y ciudades con carácter.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, B = PX.B, Lang = PX.Lang;
  const has = (a, k) => a.indexOf(k) >= 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const isW = b => b <= B.SHALLOW;

  P.rg = function (g) { return { k: 'g', id: g.id, n: g.name || g.tmp }; };
  // artículo de un nombre geográfico y contracciones: de + el = del, a + el = al
  P.geoArt = function (g) {
    const n = g.name || '';
    if (/^(Montes|Picos) /.test(n)) return 'los';
    if (/^(Cordillera|Sierra|Selva|Isla) /.test(n)) return 'la';
    if (/^(Mar|Golfo|Lago|Río|Océano|Desierto|Bosque) /.test(n)) return 'el';
    return '';
  };
  // devuelve [texto, ref] con la preposición ya contraída: P.gp('a orillas de', g) → ['a orillas del ', ref]
  P.gp = function (prep, g) {
    const a = this.geoArt(g);
    let t = prep ? prep + ' ' + (a ? a + ' ' : '') : (a ? a + ' ' : '');
    t = t.replace(/\bde el /, 'del ').replace(/\ba el /, 'al ').replace(/^el /, 'el ');
    return [t, this.rg(g)];
  };
  P.ra = function (a) { return { k: 'a', id: a.id, n: a.name }; };
  P.artArt = function (a, cap) { const t = { corona: 'la ', reliquia: 'las ', libro: 'el ', joya: 'el ', espada: '' }[a.k] || ''; return cap && t ? t.charAt(0).toUpperCase() + t.slice(1) : t; };

  // ───────────────────────── GEOGRAFÍA
  const GK = {
    oceano: { n: 'océano', fmt: w => 'Océano ' + w, art: 'el' }, mar: { n: 'mar', fmt: w => 'Mar de ' + w, art: 'el' }, golfo: { n: 'golfo', fmt: w => 'Golfo de ' + w, art: 'el' },
    lago: { n: 'lago', fmt: w => 'Lago ' + w, art: 'el' }, monte: { n: 'cordillera', fmt: (w, r) => r.pick(['Montes ', 'Cordillera de ', 'Sierra de ', 'Picos de ']) + w, art: 'los' },
    rio: { n: 'río', fmt: w => 'Río ' + w, art: 'el' }, isla: { n: 'isla', fmt: w => 'Isla de ' + w, art: 'la' }, tierra: { n: 'tierra', fmt: w => w, art: '' },
    desierto: { n: 'desierto', fmt: w => 'Desierto de ' + w, art: 'el' }, selva: { n: 'selva', fmt: w => 'Selva de ' + w, art: 'la' }, bosque: { n: 'bosque', fmt: w => 'Bosque de ' + w, art: 'el' },
  };
  PX.GEO_KIND = GK;

  P.buildGeo = function () {
    const w = this.w, W = w.W, H = w.H, N = W * H;
    const geo = []; this.geo = geo;
    const gOf = { sea: new Int16Array(N).fill(-1), mtn: new Int16Array(N).fill(-1), riv: new Int16Array(N).fill(-1), reg: new Int16Array(N).fill(-1), isl: new Int16Array(N).fill(-1) };
    this.geoOf = gOf;
    const add = (k, tiles) => {
      let sx = 0, sy = 0; for (const t of tiles) { sx += t % W; sy += (t / W) | 0; }
      const cx = sx / tiles.length, cy = sy / tiles.length;
      // punto representativo: la casilla más cercana al centroide
      let best = tiles[0], bd = 1e9; for (const t of tiles) { const d = (t % W - cx) ** 2 + (((t / W) | 0) - cy) ** 2; if (d < bd) { bd = d; best = t; } }
      const g = { id: geo.length, k, size: tiles.length, x: best % W, y: (best / W) | 0, name: null, by: -1, y0: null, tmp: GK[k].n };
      geo.push(g); return g;
    };
    const comp = (ok, min, cb) => {
      const seen = new Uint8Array(N);
      for (let i = 0; i < N; i++) {
        if (seen[i] || !ok(i)) continue;
        const st = [i], tiles = []; seen[i] = 1;
        while (st.length) { const t = st.pop(); tiles.push(t); const x = t % W, y = (t / W) | 0;
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx; if (!seen[n] && ok(n)) { seen[n] = 1; st.push(n); } } }
        if (tiles.length >= min) cb(tiles);
      }
    };
    // mares: regiones de agua de tamaño parecido (semillas repartidas y crecimiento simultáneo)
    const D = Math.max(16, Math.round(Math.min(W, H) / 3.2));
    const seeds = [];
    for (let y = 2; y < H; y += D) for (let x = 2; x < W; x += D) {
      let bi = -1, bd = 1e9;
      for (let j = 0; j < D; j += 2) for (let i = 0; i < D; i += 2) { const xx = x + i, yy = y + j; if (xx >= W || yy >= H) continue; const t = yy * W + xx; if (!isW(w.biome[t])) continue; const d = (i - D / 2) ** 2 + (j - D / 2) ** 2; if (d < bd) { bd = d; bi = t; } }
      if (bi >= 0) seeds.push(bi);
    }
    const lab = new Int32Array(N).fill(-1); let q = [];
    seeds.forEach((t, i) => { lab[t] = i; q.push(t); });
    while (q.length) { const nq = []; for (const t of q) { const x = t % W, y = (t / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const n = ny * W + nx; if (lab[n] < 0 && isW(w.biome[n])) { lab[n] = lab[t]; nq.push(n); } } } q = nq; }
    const groups = new Map(); for (let i = 0; i < N; i++) if (lab[i] >= 0) { let a = groups.get(lab[i]); if (!a) groups.set(lab[i], a = []); a.push(i); }
    for (const tiles of groups.values()) {
      if (tiles.length < 25) continue;
      let shore = 0; for (const t of tiles) if (w.coast && w.biome[t] === B.SHALLOW) shore++;
      const deep = tiles.filter(t => w.biome[t] === B.DEEP).length / tiles.length;
      const k = tiles.length > D * D * 0.8 && deep > 0.55 ? 'oceano' : shore / tiles.length > 0.6 && tiles.length < D * D * 0.4 ? 'golfo' : 'mar';
      const g = add(k, tiles); for (const t of tiles) gOf.sea[t] = g.id;
    }
    comp(i => w.biome[i] === B.LAKE, 5, tiles => { const g = add('lago', tiles); for (const t of tiles) gOf.sea[t] = g.id; });
    comp(i => w.biome[i] === B.MOUNTAIN || w.biome[i] === B.SNOW, 7, tiles => { const g = add('monte', tiles); for (const t of tiles) gOf.mtn[t] = g.id; });
    comp(i => w.biome[i] === B.DESERT, 18, tiles => { const g = add('desierto', tiles); for (const t of tiles) gOf.reg[t] = g.id; });
    comp(i => w.biome[i] === B.JUNGLE || w.biome[i] === B.SWAMP, 18, tiles => { const g = add('selva', tiles); for (const t of tiles) gOf.reg[t] = g.id; });
    comp(i => w.biome[i] === B.FOREST || w.biome[i] === B.TAIGA, 30, tiles => { const g = add('bosque', tiles); for (const t of tiles) gOf.reg[t] = g.id; });
    // islas y continentes
    comp(i => !isW(w.biome[i]), 4, tiles => { if (tiles.length > N * 0.25 && this.scKey !== 'archipielago') { const g = add('tierra', tiles); for (const t of tiles) gOf.isl[t] = g.id; return; } const g = add(tiles.length > 400 ? 'tierra' : 'isla', tiles); for (const t of tiles) gOf.isl[t] = g.id; });
    // ríos: se agrupan por su desembocadura
    const mouth = new Int32Array(N).fill(-2);
    const findMouth = i => { const path = []; let j = i, g = 0; while (j >= 0 && w.river[j] >= 0 && mouth[j] === -2 && g++ < 2000) { path.push(j); j = w.river[j]; } const m = j >= 0 && mouth[j] !== -2 ? mouth[j] : j; for (const p of path) mouth[p] = m; return m; };
    const byMouth = new Map();
    for (let i = 0; i < N; i++) if (w.river[i] >= 0) { const m = findMouth(i); let a = byMouth.get(m); if (!a) byMouth.set(m, a = []); a.push(i); }
    for (const tiles of byMouth.values()) { if (tiles.length < 12) continue; const g = add('rio', tiles); for (const t of tiles) gOf.riv[t] = g.id; }
  };

  // los pueblos dan nombre a lo que tienen cerca
  P.nameGeo = function () {
    const W = this.w.W, H = this.w.H, r = this.rng, gOf = this.geoOf;
    const ARRS = [gOf.sea, gOf.mtn, gOf.riv, gOf.reg, gOf.isl], geo = this.geo; // fuera del bucle: antes se creaba por casilla
    for (const c of this.cities) {
      if (!c.alive) continue;
      const R = 4 + (this.factions[c.faction].era >= 2 ? 2 : 0);
      const seen = new Set();
      for (let dy = -R; dy <= R; dy += 1) for (let dx = -R; dx <= R; dx += 1) {
        const x = c.x + dx, y = c.y + dy; if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const t = y * W + x;
        for (let q = 0; q < 5; q++) { const id = ARRS[q][t]; if (id >= 0 && !geo[id].name) seen.add(id); }
      }
      for (const id of seen) {
        const g = this.geo[id], u = this.cultures[c.culture];
        const word = g.k === 'tierra' || g.k === 'isla' ? Lang.place(u.lang, r) : Lang.word(u.lang, r, 1, 2);
        g.name = this.uniqueName(() => GK[g.k].fmt(g.k === 'tierra' ? Lang.place(u.lang, r) : word, r));
        g.by = u.id; g.y0 = this.year; g.city = c.id;
        g.myth = this.geoMyth(g, u);
        if (g.size >= 40 || g.k === 'rio') this.log(1, 'cultura', ['Los ', this.ru(u), ' de ', this.rc(c), ` llaman `, this.rg(g), ` ${g.k === 'tierra' ? 'a la tierra en la que viven' : g.k === 'isla' ? 'a la isla en la que viven' : 'a' + ({ monte: ' las montañas cercanas', rio: 'l río que riega sus campos', mar: 'l mar que baña sus costas', oceano: 'l gran océano', golfo: 'l golfo junto a su ciudad', lago: 'l lago cercano', desierto: 'l desierto que los rodea', selva: ' la selva vecina', bosque: 'l bosque vecino' }[g.k] || '')}.`]);
      }
    }
  };

  const MYTH = {
    rio: ['nació de las lágrimas de una diosa que perdió a su hijo', 'es el camino que siguen los muertos hacia el mar', 'lo cavó con su lanza el primer rey', 'guarda en su fondo una ciudad hundida'],
    monte: ['son los huesos de un gigante que desafió a los dioses', 'en sus cumbres viven los espíritus de los antepasados', 'allí duerme un dragón que despertará al final de los tiempos', 'sostienen el cielo para que no caiga sobre la tierra'],
    mar: ['es el lecho de un dios que duerme', 'se tragó a una flota entera que navegaba hacia el fin del mundo', 'cada siete años reclama una vida', 'en sus profundidades hay una serpiente tan larga como la costa'],
    oceano: ['no tiene fin: quien navega demasiado lejos cae al vacío', 'al otro lado está la isla de los bienaventurados', 'lo creó una diosa al llorar durante mil años'],
    golfo: ['lo abrió de un mordisco una bestia marina', 'en sus aguas se ve a veces el reflejo de una ciudad que no existe'],
    lago: ['es un ojo de la diosa de la tierra', 'en sus orillas se aparece una dama de agua', 'no tiene fondo'],
    desierto: ['fue un jardín hasta que un rey orgulloso enfadó al sol', 'en él se pierden quienes persiguen los espejismos de oro', 'bajo sus arenas duerme un imperio olvidado'],
    selva: ['tiene voluntad propia y devora a quien la ofende', 'la habitan espíritus que cambian de forma', 'sus árboles más viejos hablan con quien sabe escuchar'],
    bosque: ['en su corazón hay un árbol que no envejece', 'lo habitan lobos que fueron hombres', 'quien entra en él la noche del solsticio no vuelve'],
    isla: ['flotaba a la deriva hasta que los dioses la ataron al fondo del mar', 'surgió del mar el día en que nació el primer rey'],
    tierra: ['la sacó del mar una tortuga gigante', 'es el cuerpo de una diosa dormida'],
  };
  P.geoMyth = function (g, u) {
    const r = new PX.Rand(g.id * 977 + 13);
    return `Según los ${u.name}, ${GK[g.k].art ? (g.k === 'monte' ? 'esas montañas' : g.k === 'isla' ? 'la isla' : 'el ' + GK[g.k].n) : 'su tierra'} ${r.pick(MYTH[g.k] || MYTH.tierra)}.`;
  };

  // describe dónde está una casilla
  P.placeOf = function (x, y) {
    if (!this.geoOf) return '';
    const W = this.w.W, gOf = this.geoOf, t = y * W + x;
    const near = (arr, R) => { for (let d = 0; d <= R; d++) for (let dy = -d; dy <= d; dy++) for (let dx = -d; dx <= d; dx++) { const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= W || yy >= this.w.H) continue; const id = arr[yy * W + xx]; if (id >= 0 && this.geo[id].name) return this.geo[id]; } return null; };
    const out = [];
    const rv = near(gOf.riv, 1); if (rv) out.push([this.gp('a orillas de', rv)[0], rv]);
    const mt = near(gOf.mtn, 3); if (mt) out.push([this.gp('al pie de', mt)[0], mt]);
    const sea = near(gOf.sea, 2); if (sea && out.length < 2) out.push([this.gp(sea.k === 'lago' ? 'junto a' : 'en la costa de', sea)[0], sea]);
    if (!out.length) { const rg = near(gOf.reg, 1) || (gOf.isl[t] >= 0 && this.geo[gOf.isl[t]].name ? this.geo[gOf.isl[t]] : null); if (rg) out.push([this.gp('en', rg)[0], rg]); }
    return out;
  };
  P.geoNear = function (c) { return this.placeOf(c.x, c.y); };

  // ───────────────────────── PRODIGIOS Y CATÁSTROFES
  P.prodigyStep = function () {
    const r = this.rng, y = this.year;
    const alive = this.cities.filter(c => c.alive);
    if (!alive.length) return;
    const facs = this.factions.filter(f => f.alive && f.cities.length);
    // cometa
    if (this.comet && y === this.comet.next) {
      const cm = this.comet; cm.next = y + cm.period; cm.seen++;
      this.log(2, 'desastre', [`Regresa el ${cm.name}, como predijo `, this.rp(this.chars[cm.by]), ` hace ${y - cm.y0} años. Esta vez nadie tiene miedo.`]);
    } else if (r.chance(1 / 90)) this.comet_(facs);
    // eclipse
    if (r.chance(1 / 70)) {
      const f = r.pick(facs), cap = this.cities[f.capital]; if (!cap) return;
      const war = this.wars.find(w => w.active && (has(w.att, f.id) || has(w.def, f.id)) && w.type !== 'civil');
      if (war && f.era <= 5 && r.chance(0.35)) {
        this.log(3, 'desastre', ['En plena ', this.rw(war), ', el sol se oscurece a mediodía sobre ', this.rc(cap), '. Aterrados, los dos bandos deponen las armas.'], 'Un eclipse total: ambos ejércitos lo tomaron como una señal de que los dioses desaprobaban la guerra.');
        this.endWar(war, 'white');
      } else this.log(1, 'desastre', ['Un eclipse de sol oscurece el cielo de ', this.rc(cap), '. ', this.eclipseReading(f)]);
    }
    // terremoto
    if (r.chance(1 / 60)) {
      const cs = alive.filter(c => this.geoNear(c).some(([, g]) => g.k === 'monte') || this.w.biome[c.y * this.w.W + c.x] === B.HILLS);
      if (cs.length) { const c = r.pick(cs); this.quake(c); }
    }
    // erupción
    if (r.chance(1 / 260)) {
      const mts = this.geo ? this.geo.filter(g => g.k === 'monte' && g.name) : [];
      if (mts.length) {
        const g = r.pick(mts);
        const hit = alive.filter(c => Math.hypot(c.x - g.x, c.y - g.y) < 14);
        for (const c of hit) c.pop *= 0.88;
        const nearC = hit.sort((a, b) => Math.hypot(a.x - g.x, a.y - g.y) - Math.hypot(b.x - g.x, b.y - g.y))[0];
        let event;
        if (nearC && r.chance(0.25) && nearC.level <= 3 && nearC.id !== this.factions[nearC.faction].capital) {
          nearC.pop *= 0.3;
          event = this.log(3, 'desastre', ['Un volcán despierta en ', ...this.gp('', g), ': la lava y la ceniza sepultan media ciudad de ', this.rc(nearC), '.'], `Hacía siglos que la montaña dormía; los mitos decían que ${g.myth ? g.myth.replace(/^Según los \w+, /, '').replace(/\.$/, '') : 'algo vivía en su interior'}.`);
        } else event = this.log(2, 'desastre', ['Un volcán entra en erupción en ', ...this.gp('', g), '. La ceniza oscurece el cielo durante meses' + (hit.length ? ` y arruina las cosechas de ${hit.length} ciudades.` : '.')]);
        this.addAshfall(g.x, g.y, 14, 0.2);
        this.environmentDisaster?.('ash', g.x, g.y, 0.2, 2, event, nearC);
      }
    }
    // inundación
    if (r.chance(1 / 55)) {
      const cs = alive.filter(c => c.level >= 2 && this.geoOf && this.geoNear(c).some(([, g]) => g.k === 'rio'));
      if (cs.length) {
        const c = r.pick(cs), rv = this.geoNear(c).find(([, g]) => g.k === 'rio')[1];
        c.pop *= 0.9; c.stability = Math.max(0, c.stability - 0.1);
        const event = this.log(2, 'desastre', ['El ', this.rg(rv), ' se desborda y anega ', this.rc(c), '.'], c.level >= 4 ? 'Los diques no bastaron: el agua llegó hasta las escaleras de los templos.' : 'Las lluvias de primavera fueron las más fuertes que recordaban los ancianos.');
        this.environmentDisaster?.('flood', c.x, c.y, 0.1, 5, event, c);
      }
    }
    // gran incendio
    if (r.chance(1 / 70)) {
      const cs = alive.filter(c => c.level >= 4);
      if (cs.length) {
        const c = r.pick(cs); c.pop *= 0.94;
        const f = this.factions[c.faction], ru = this.chars[f.ruler];
        const lostW = c.wonders.length && r.chance(0.15) ? c.wonders.splice(r.int(0, c.wonders.length - 1), 1)[0] : null;
        this.log(2, 'desastre', ['El Gran Incendio de ', this.rc(c), ' arde durante nueve días' + (lostW ? `; ${lostW.n} queda reducido a cenizas.` : '.')], `Empezó en ${r.pick(['una panadería', 'los almacenes del puerto', 'un taller de tintoreros', 'el barrio de los curtidores'])} y el viento hizo el resto.${ru ? ` ${ru.name} ordenó reconstruir la ciudad en piedra.` : ''}`);
      }
    }
  };
  P.comet_ = function (facs) {
    const r = this.rng;
    const sage = facs.filter(f => f.era >= 6).sort((a, b) => b.tp - a.tp)[0];
    if (sage && !this.comet) {
      const cul = this.cultures[sage.culture];
      const ch = this.newChar({ f: sage, female: r.chance(0.3), born: this.year - r.int(30, 60), culture: cul, court: sage.id, traits: ['sabio'], boost: 'lea' });
      ch.role = ch.female ? 'Astrónoma' : 'Astrónomo';
      const period = r.int(68, 82);
      this.comet = { name: 'Cometa de ' + ch.name, by: ch.id, y0: this.year, period, next: this.year + period, seen: 1 };
      ch.deeds.push(`Calculó la órbita del cometa que lleva su nombre y predijo su regreso para el año ${this.comet.next}.`);
      this.log(3, 'tecnologia', [`${ch.female ? 'La astrónoma' : 'El astrónomo'} `, this.rp(ch), ' calcula la órbita del cometa que cruza el cielo y anuncia que volverá en el año ' + this.comet.next + '.'], 'Hasta entonces los cometas se tenían por presagios; ahora eran cuerpos que obedecían a leyes.');
      return;
    }
    const f = r.pick(facs), ru = this.chars[f.ruler];
    const e = this.ethos ? this.ethos(f) : { fe: 0 };
    const reading = e.fe > 0.2 ? 'Los sacerdotes lo anuncian como castigo de los dioses' : e.guerra > 0.3 ? 'Los generales lo leen como presagio de victoria' : r.pick(['Muchos lo creen anuncio de la muerte de un rey', 'Los astrólogos discuten qué significa', 'Los campesinos esconden a sus hijos']);
    const ev = this.log(2, 'desastre', ['Un cometa con una larga cola de fuego cruza el cielo de ', this.rf(f), `. ${reading}.`]);
    if (ru) this.omens = (this.omens || []).concat([{ y: this.year, f: f.id, ch: ru.id, ev: ev && ev.id }]).slice(-20);
  };
  P.eclipseReading = function (f) {
    const e = this.ethos ? this.ethos(f) : { fe: 0 };
    if (f.era >= 5) return 'Los astrónomos lo habían anunciado y la gente sale a la calle a mirarlo.';
    return e.fe > 0.2 ? 'Los sacerdotes ordenan ayunos y sacrificios para que vuelva la luz.' : 'Durante unos minutos reina el silencio; después, la vida sigue.';
  };
  P.quake = function (c) {
    const r = this.rng;
    const sev = r.range(0.05, 0.2);
    c.pop *= 1 - sev; c.stability = Math.max(0, c.stability - 0.15);
    const lostW = c.wonders.length && r.chance(0.3) ? c.wonders.splice(r.int(0, c.wonders.length - 1), 1)[0] : null;
    this.log(sev > 0.14 || lostW ? 3 : 2, 'desastre', ['Un terremoto sacude ', this.rc(c), ...this.placeParts(c), lostW ? `: ${lostW.n} se derrumba.` : sev > 0.14 ? ': miles de personas mueren bajo los escombros.' : '.'],
      lostW ? `${lostW.n} llevaba en pie desde el año ${lostW.y}. Sus piedras se usarían durante siglos para construir casas.` : undefined);
  };
  P.placeParts = function (c) { const p = this.geoNear(c)[0]; return p ? [', ' + p[0], this.rg(p[1])] : []; };

  // ───────────────────────── OBJETOS LEGENDARIOS
  const MAT = ['hueso tallado', 'piedra pulida', 'bronce', 'hierro', 'plata', 'oro', 'oro y esmeraldas', 'acero', 'platino'];
  P.artifactStep = function () {
    const r = this.rng, y = this.year;
    if (!this.artifacts) this.artifacts = [];
    const A = this.artifacts;
    // coronas de los grandes reinos
    for (const f of this.factions) {
      if (!f.alive || PX.GOV[f.gov].rank < 3 || PX.GOV[f.gov].elective || f.era < 2) continue;
      if (A.some(a => a.k === 'corona' && a.f === f.id && !a.lost)) continue;
      if (!r.chance(0.06)) continue;
      const ru = this.chars[f.ruler]; if (!ru) continue;
      const mat = MAT[Math.min(MAT.length - 1, f.era + (f.gold > 300 ? 1 : 0))];
      this.newArtifact('corona', `Corona de ${f.baseName}`, f, ru, `Una corona de ${mat} labrada para ${ru.name}${this.cities[f.capital] ? ' en ' + this.cities[f.capital].name : ''}.`, 'La forjaron cuando ' + f.baseName + ' se convirtió en ' + PX.GOV[f.gov].n.toLowerCase() + '; desde entonces cada soberano se corona con ella.');
    }
    // espadas de los conquistadores
    for (const id of this.living) {
      const ch = this.chars[id];
      if (!ch || ch.rulerOf < 0 || !this.hasLegend(ch, 'conquistador') || ch._sword) continue;
      const f = this.factions[ch.rulerOf]; if (!f || !f.alive) continue;
      ch._sword = true;
      const sw = Lang.word(this.cultures[ch.culture].lang, r, 2, 3);
      this.newArtifact('espada', `${sw}, la espada de ${ch.name}`, f, ch, `La espada con la que ${ch.name} conquistó ${ch.conq >= 6 ? 'medio mundo' : 'sus reinos'}.`, `Sus soldados decían que ${r.pick(['nunca se había mellado', 'cantaba antes de cada batalla', 'había sido forjada con el hierro de una estrella caída', 'brillaba en la oscuridad'])}.`);
    }
    // libros sagrados
    for (const rel of this.religions) {
      if (!rel.alive || rel.folk || rel._book || rel.founder < 0 || this.year - rel.founded < 20 || !r.chance(0.05)) continue;
      rel._book = true;
      const c = this.cities[rel.holy]; if (!c || !c.alive) continue;
      const f = this.factions[c.faction], founder = this.chars[rel.founder];
      this.newArtifact('libro', `Libro de ${rel.deity}`, f, founder, `Las palabras de ${founder.name}, puestas por escrito por sus discípulos.`, `Se guarda en ${c.name}, la ciudad santa de ${rel.name}.`, c, rel.id);
    }
    // reliquias de los santos
    for (const ch of this.chars.slice(-400)) {
      if (ch.died !== y - 1 || !this.hasLegend(ch, 'santo') || ch._relic) continue;
      ch._relic = true;
      const f = this.factions[ch.court >= 0 ? ch.court : ch.faction]; if (!f || !f.alive) continue;
      const rel = this.religions[f.religion], c = this.cities[rel.holy] && this.cities[rel.holy].alive ? this.cities[rel.holy] : this.cities[f.capital];
      this.newArtifact('reliquia', `Reliquias de ${ch.female ? 'Santa' : 'San'} ${ch.name}`, f, ch, `Los huesos de ${ch.name}, guardados en un relicario.`, 'Los peregrinos aseguran que curan a los enfermos.', c, rel.id);
    }
    // joyas de las edades de oro
    for (const f of this.factions) {
      if (!f.alive || f.golden <= 0 || f.gold < 200 || !r.chance(0.01)) continue;
      const ru = this.chars[f.ruler]; if (!ru) continue;
      const kind = r.pick(['Cáliz', 'Collar', 'Cetro', 'Espejo', 'Trono']);
      this.newArtifact('joya', `${kind} de ${ru.name}`, f, ru, `Un ${kind.toLowerCase()} de ${MAT[Math.min(MAT.length - 1, f.era + 1)]} encargado en plena edad de oro.`, 'Los orfebres tardaron siete años en terminarlo.');
    }
    // custodia: capturas, pérdidas y hallazgos
    for (const a of A) {
      if (a.lost) {
        if (y - a.lostY < 150) continue;
        const t = a.ty * this.w.W + a.tx, own = this.cityOf[t];
        const c = own >= 0 ? this.cities[own] : null;
        if (!c || !c.alive) continue;
        const f = this.factions[c.faction];
        if (f.era < 6 || !r.chance(0.02)) continue;
        const ar = this.newChar({ f, female: r.chance(0.35), born: y - r.int(30, 55), culture: this.cultures[f.culture], court: f.id, traits: ['diligente'], boost: 'lea' });
        ar.role = ar.female ? 'Arqueóloga' : 'Arqueólogo';
        const capC = this.cities[f.capital] || c;
        a.lost = false; a.f = f.id; a.city = capC.id; a.museum = true;
        a.hist.push({ y, t: `Desenterrado por ${ar.name} cerca de ${c.name}, tras ${y - a.lostY} años perdido.` });
        ar.deeds.push(`Desenterró ${a.name} (año ${y}).`);
        f.prestige += 30;
        const event = this.log(3, 'cultura', [`${ar.female ? 'La arqueóloga' : 'El arqueólogo'} `, this.rp(ar), ' desentierra ', this.artArt(a), this.ra(a), ' cerca de ', this.rc(c), `, perdido desde el año ${a.lostY}.`], `Se expone en ${capC.name} y miles de personas hacen cola para verlo.`);
        this.historyRecord?.(event, { rule: 'artifactStep.hallazgo', causes: [this.historySource?.('loseArtifact', a.id)],
          primary: [{ k: 'p', id: ar.id }, { k: 'a', id: a.id }], secondary: [{ k: 'p', id: a.maker }],
          conditions: [{ name: 'año de la pérdida', value: a.lostY }],
          effects: [{ name: 'custodia recuperada', ref: { k: 'a', id: a.id }, to: capC.id, custodian: f.id }],
          legacy: { id: a.maker, kind: a.k === 'instrumento' ? 'científico' : 'cultural', artifact: a.id } });
        this.mythArtifactFound?.(a, capC, event);
        continue;
      }
      const c = this.cities[a.city];
      const owner = this.factions[a.f];
      if (a.rel != null) { // objetos sagrados: siguen a su ciudad santa
        if (!c || !c.alive) this.loseArtifact(a, c, 'ruinas');
        else if (c.faction !== a.f) a.f = c.faction;
        continue;
      }
      if (!c || !c.alive) { this.loseArtifact(a, c, 'ruinas'); continue; }
      if (c.faction !== a.f) {
        const taker = this.factions[c.faction];
        if (r.chance(0.25)) { this.loseArtifact(a, c, 'saqueo'); continue; }
        a.f = taker.id; a.city = taker.capital;
        if (a.manuscript != null && a.loan) {
          a.hist.push({ y, t: 'Préstamo interrumpido por captura' });
          delete a.loan;
        }
        a.hist.push({ y, t: `Botín de ${taker.name} al tomar ${c.name}.` });
        taker.prestige += 15;
        const event = this.log(2, 'guerra', [this.rf(taker), ' se lleva ', this.artArt(a), this.ra(a), ' como botín tras tomar ', this.rc(c), '.'], owner ? `Para ${owner.baseName} fue una humillación peor que la derrota.` : undefined);
        this.historyRecord?.(event, { rule: 'artifactStep.botin', primary: [{ k: 'f', id: taker.id }, { k: 'a', id: a.id }],
          effects: [{ name: 'custodia y ubicación', ref: { k: 'a', id: a.id }, from: c.id, to: a.city, previousCustodian: owner?.id, custodian: taker.id }] });
      } else if (a.manuscript == null && owner && owner.alive && a.city !== owner.capital && this.cities[owner.capital]) a.city = owner.capital;
    }
  };
  P.newArtifact = function (k, name, f, maker, desc, legend, city, rel, copy = false) {
    const c = city || this.cities[f.capital]; if (!c) return null;
    if (this.artifacts.some(x => x.name === name)) name = (k === 'corona' ? 'Nueva ' : '') + name + (k === 'corona' ? '' : ' II');
    const a = { id: this.artifacts.length, k, name, desc, legend, y: this.year, maker: maker ? maker.id : -1, f: f.id, f0: f.id, city: c.id, rel: rel != null ? rel : null, lost: false, hist: [{ y: this.year, t: 'Creado.' }] };
    this.artifacts.push(a);
    if (!copy) f.prestige += 10;
    if (maker && !copy) maker.deeds.push(`Mandó hacer ${name} (año ${this.year}).`);
    const art = this.artArt(a);
    const parts = k === 'libro' ? ['Los discípulos de ', this.rp(maker), ' ponen por escrito sus enseñanzas: nace ', art, this.ra(a), '.']
      : k === 'reliquia' ? [this.rc(c), ' guarda desde hoy ', art, this.ra(a), '.']
      : k === 'obra' && maker ? [this.rp(maker), ' termina su obra maestra: ', art, this.ra(a), '.']
      : k === 'mapa' && maker ? [this.rp(maker), ' traza ', art, this.ra(a), '.']
      : k === 'instrumento' && maker ? [this.rp(maker), ' construye ', art, this.ra(a), '.']
      : k === 'codice' ? [this.rc(c), ' graba sus leyes en piedra: ', art, this.ra(a), '.']
      : !maker ? [this.rc(c), ' guarda desde hoy ', art, this.ra(a), '.']
      : k === 'espada' ? [this.rp(maker), ' empuña ', this.ra(a), '.'] : [this.rp(maker), ' manda hacer ', art, this.ra(a), '.'];
    if (!this._artQuiet && !copy) this.log(k === 'corona' || k === 'espada' ? 2 : 1, 'cultura', parts, legend);
    return a;
  };
  P.loseArtifact = function (a, c, how) {
    a.lost = true; a.lostY = this.year;
    a.tx = c ? c.x : 0; a.ty = c ? c.y : 0;
    const t = how === 'saqueo' ? `Desapareció en el saqueo de ${c.name}.` : `Quedó sepultado entre las ruinas de ${c ? c.name : 'una ciudad olvidada'}.`;
    a.hist.push({ y: this.year, t });
    const event = this.log(2, 'cultura', [this.artArt(a, true), this.ra(a), how === 'saqueo' ? ' desaparece en el saqueo de ' : ' queda sepultado entre las ruinas de ', c ? this.rc(c) : 'una ciudad olvidada', '. Nadie sabe dónde está.']);
    this.historySourceRecord?.(event, { rule: 'loseArtifact', primary: [{ k: 'a', id: a.id }],
      effects: [{ name: 'pérdida de custodia', ref: { k: 'a', id: a.id }, from: c?.id, previousCustodian: a.f, value: how }] }, a.id);
  };

  // ───────────────────────── PERSONAS
  const LAST = {
    batalla: ['¡No retrocedáis!', 'Decidle a mi madre que no tuve miedo.', '¿Hemos ganado?', 'Seguid sin mí.'],
    asesinato: ['Sabía que serías tú.', 'Mi sangre caerá sobre tus hijos.', 'Al menos ha sido rápido.'],
    ejecutado: ['Que la historia me juzgue.', 'Apuntad bien.', 'Muero inocente.'],
    plaga: ['Quemad mis cosas.', 'Cuidad de los niños.'],
    sabio: ['Me quedaba tanto por aprender.', 'Abrid la ventana: quiero ver las estrellas.', 'Terminad mi libro.'],
    cruel: ['Que ardan todos.', 'No os perdono nada.'],
    piadoso: ['Ya veo la luz.', 'Los dioses me esperan.'],
    compasivo: ['Cuidad de mi pueblo.', 'Perdonad a mis enemigos.'],
    ambicioso: ['Todavía no he terminado.', 'Era demasiado pronto.'],
    loco: ['¡Las ranas! ¡Que no entren las ranas!', 'Soy inmortal.'],
    any: ['Ha sido una buena vida.', 'Tengo frío.', 'Cuidad de la casa.', 'Que no me olviden.', 'Ya voy.'],
  };
  const MOTTO = {
    valiente: ['Nunca de rodillas.', 'Primero en la carga, último en la retirada.'], sabio: ['El saber es la única corona.', 'Medir antes de cortar.'],
    piadoso: ['Por la fe y por el pueblo.', 'Nada sin los dioses.'], justo: ['A cada uno lo suyo.', 'La ley por encima del rey.'],
    cruel: ['Que me teman.', 'Ni olvido ni perdón.'], ambicioso: ['Más allá.', 'El mundo es pequeño.'], compasivo: ['Servir.', 'Pan para todos.'],
    constructor: ['Construir para mil años.', 'Piedra sobre piedra.'], diplomatico: ['La palabra antes que la espada.'], estratega: ['Paciencia y acero.'],
    any: ['Siempre fieles.', 'Sin miedo.', 'Por mi casa.', 'Resistir es vencer.', 'Firmes.'],
  };
  const _setRuler = P.setRuler;
  P.setRuler = function (f, ch, quiet) {
    _setRuler.call(this, f, ch, quiet);
    if (ch.motto || !this.rng.chance(0.35)) return;
    const k = ch.traits.find(t => MOTTO[t]);
    ch.motto = this.rng.pick(MOTTO[k] || MOTTO.any);
  };
  const _onDeath = P.onDeath;
  P.onDeath = function (ch) {
    _onDeath.call(this, ch);
    const notable = ch.rulerOf >= 0 || ch.legend || ch.role || ch.conq >= 2;
    if (!notable || !this.rng.chance(0.4)) return;
    const k = LAST[ch.cause] && this.rng.chance(0.7) ? ch.cause : ch.traits.find(t => LAST[t]) || 'any';
    ch.lastWords = this.rng.pick(LAST[k] || LAST.any);
  };

  // héroes populares, amores y duelos
  const HERO = [
    { k: 'bestia', w: s => s.geo && s.geo.some(g => (g.k === 'monte' || g.k === 'bosque' || g.k === 'selva') && g.name) ? 3 : 0,
      do(s, c, ch, r) { const g = r.pick(s.geo.filter(g => (g.k === 'monte' || g.k === 'bosque' || g.k === 'selva') && g.name)); const beast = r.pick(['un oso blanco', 'una serpiente gigante', 'un lobo enorme', 'un jabalí monstruoso', 'una bestia que nadie supo nombrar']); return [[this_(ch), ' mata a ', beast, ' que aterrorizaba ', ...s.gp('', g), '. Su hazaña se canta en todas las tabernas.'], `Durante años, ${beast} había devorado rebaños y pastores. ${ch.name}, ${ch.female ? 'una simple cazadora' : 'un simple cazador'} de ${c.name}, subió a buscarla con una lanza y no volvió hasta tener su cabeza.`, ch.female ? 'Cazadora' : 'Cazador']; } },
    { k: 'bandido', w: () => 2,
      do(s, c, ch, r) { const f = s.factions[c.faction]; return [[this_(ch), ', ', ch.female ? 'bandida' : 'bandido', ' de los caminos de ', s.rc(c), ', roba a los recaudadores de ', s.rf(f), ' y reparte el botín entre los pobres.'], `Los campesinos la${ch.female ? '' : ''} esconden y nadie consigue atrapar${ch.female ? 'la' : 'lo'}. Las canciones dicen que ${r.pick(['nunca mató a nadie', 'era hijo de un noble arruinado', 'tenía un caballo más rápido que el viento'])}.`, ch.female ? 'Bandida' : 'Bandido']; } },
    { k: 'viaje', w: s => s.geo && s.geo.some(g => (g.k === 'mar' || g.k === 'oceano') && g.name) ? 2 : 0,
      do(s, c, ch, r) { const g = r.pick(s.geo.filter(g => (g.k === 'mar' || g.k === 'oceano') && g.name)); return [[this_(ch), ' cruza ', ...s.gp('', g), ' en una barca y regresa a ', s.rc(c), ' años después contando maravillas.'], `Habló de ciudades de cristal, de gentes con la piel pintada y de peces tan grandes como islas. Nadie supo nunca cuánto era verdad.`, ch.female ? 'Viajera' : 'Viajero']; } },
    { k: 'rebelde', w: s => s.factions.some(f => f.alive && f.cities.length > 6) ? 1.5 : 0,
      do(s, c, ch, r) { const f = s.factions[c.faction]; c.stability = Math.max(0, c.stability - 0.2); return [[this_(ch), ' encabeza una revuelta campesina en ', s.rc(c), ' contra los impuestos de ', s.rf(f), '.'], `La revuelta fue aplastada, pero el nombre de ${ch.name} se convirtió en grito de guerra de los pobres durante generaciones.`, ch.female ? 'Rebelde' : 'Rebelde']; } },
  ];
  function this_(ch) { return { k: 'p', id: ch.id, n: ch.name }; }

  P.peopleStep = function () {
    const r = this.rng, y = this.year;
    // héroes populares
    if (r.chance(1 / 30)) {
      const cs = this.cities.filter(c => c.alive && c.level >= 1);
      if (cs.length) {
        const c = r.pick(cs), u = this.cultures[c.culture];
        const opts = HERO.filter(h => h.w(this) > 0);
        const h = r.weighted(opts, h => h.w(this));
        if (h) {
          const ch = this.newChar({ female: r.chance(0.35), born: y - r.int(18, 35), culture: u, city: c, traits: [r.pick(['valiente', 'valiente', 'carismatico', 'robusto'])], boost: 'mar' });
          const [parts, why, role] = h.do(this, c, ch, r);
          ch.role = role; ch.hero = h.k; ch.deeds.push(why);
          if (!this.heroes) this.heroes = [];
          this.heroes.push(ch.id);
          this.log(2, 'cultura', parts, why);
        }
      }
    }
    // amores prohibidos
    if (y % 3 === 0 && r.chance(0.08)) {
      const cand = this.living.map(id => this.chars[id]).filter(c => c && c.court >= 0 && c.house >= 0 && c.spouse < 0 && c.rulerOf < 0 && this.age(c) >= 17 && this.age(c) <= 30);
      if (cand.length) {
        const ch = r.pick(cand), f = this.factions[ch.court];
        if (f && f.alive) {
          const u = this.cultures[f.culture];
          const job = r.pick(ch.female ? ['un músico de la corte', 'un soldado de la guardia', 'un pintor extranjero', 'el hijo de un pescador'] : ['una cantante del puerto', 'una criada de palacio', 'una curandera', 'la hija de un herrero']);
          const lover = this.newChar({ female: !ch.female, born: y - r.int(17, 30), culture: u, traits: [r.pick(['carismatico', 'humilde', 'valiente'])] });
          lover.role = job.replace(/^(un|una|el|la) /, '').replace(/^hijo de un /, 'Hijo de un ').replace(/^hija de un /, 'Hija de un ');
          const heir = f.heir === ch.id;
          if (r.chance(0.5)) {
            this.marry(ch, lover); ch.court = -1; ch.love = { with: lover.id, y, k: 'fuga' };
            ch.deeds.push(`Huyó de la corte para casarse con ${lover.name}, ${job} (año ${y}).`);
            this.log(heir ? 2 : 1, 'dinastia', heir ? [this.rp(ch), ch.female ? ', heredera del trono de ' : ', heredero del trono de ', this.rf(f), ', huye para casarse con ', this.rp(lover), `, ${job}.`] : ['En la corte de ', this.rf(f), ', ', this.rp(ch), ' huye para casarse con ', this.rp(lover), `, ${job}.`], heir ? 'Renunció a la corona por amor; la corte no habló de otra cosa en años.' : 'Su familia lo consideró una deshonra; el pueblo, una historia de amor.');
          } else {
            ch.love = { with: lover.id, y, k: 'secreto' };
            ch.deeds.push(`Mantuvo un amor secreto con ${lover.name}, ${job}.`);
            lover.deeds.push(`Fue el gran amor secreto de ${ch.name}.`);
            this.log(1, 'dinastia', ['Se rumorea en la corte de ', this.rf(f), ' que ', this.rp(ch), ' vive un amor secreto con ', this.rp(lover), `, ${job}.`]);
          }
        }
      }
    }
    // duelos entre casas enemigas
    if (this.feuds && y % 2 === 0) for (const fd of this.feuds) {
      if (fd.end || !r.chance(0.02)) continue;
      const pickM = hid => { const h = this.houses[hid]; const ms = h ? h.members.map(id => this.chars[id]).filter(c => c.died == null && !c.female && this.age(c) >= 18 && this.age(c) <= 45 && c.rulerOf < 0) : []; return ms.length ? r.pick(ms) : null; };
      const a = pickM(fd.a), b = pickM(fd.b);
      if (!a || !b) continue;
      const win = a.mar + r.int(0, 8) >= b.mar + r.int(0, 8) ? a : b, lose = win === a ? b : a;
      this.log(2, 'dinastia', [this.rp(a), ' y ', this.rp(b), ' se baten en duelo por el honor de sus casas. ', this.rp(lose), ' muere atravesado por la espada de ', this.rp(win), '.'], `La enemistad entre la Casa ${this.houses[fd.a].name} y la Casa ${this.houses[fd.b].name} venía de lejos: ${fd.why}.`);
      win.deeds.push(`Mató en duelo a ${lose.name} (año ${y}).`);
      this.kill(lose, 'duelo');
      fd.events.push({ y, t: `Duelo: ${win.name} mató a ${lose.name}.` });
    }
  };

  // ───────────────────────── CIUDADES
  P.cityEpithet = function (c) {
    const s = this, f = s.factions[c.faction];
    const hold = s.religions.find(r => r.alive && r.holy === c.id && !r.folk);
    if (hold) return c.female ? 'la Santa' : 'la Ciudad Santa';
    const caps = (c.owners || []).length;
    if (caps >= 6) return 'la Mil Veces Conquistada';
    if (c.wonders.length >= 3) return 'la Ciudad de las Maravillas';
    const inv = Object.values(s.firstInv || {}).filter(v => v.c === c.id).length;
    if (inv >= 2) return 'la Docta';
    if (f && f.capital === c.id && s.year - c.founded > 1200 && c.level >= 4) return 'la Eterna';
    if (c.level >= 5) return 'la Grande';
    if (c.coastal && c.level >= 3 && s.routes && s.routes.filter(rt => rt.a === c.id || rt.b === c.id).length >= 3) return 'la Puerta del Mar';
    return '';
  };
  const DISTRICT = [
    [0, 'el barrio de los alfareros'], [0, 'la plaza del mercado'], [1, 'el barrio de los templos'], [2, 'la calle de los herreros'], [2, 'el barrio de los tintoreros'],
    [3, 'el foro'], [3, 'el barrio de los escribas'], [4, 'el barrio de los gremios'], [4, 'la judería de los extranjeros'], [5, 'el barrio de las fábricas'], [6, 'el distrito financiero'], [6, 'los rascacielos del centro'],
  ];
  P.cityLife = function (c) {
    const r = new PX.Rand(c.id * 7919 + 3);
    const f = this.factions[c.faction], era = f ? f.era : 0;
    const style = PX.ERAS[era].style;
    const opts = DISTRICT.filter(d => d[0] <= style && (d[0] >= style - 3));
    const n = Math.min(opts.length, 1 + Math.floor(c.level / 1.5));
    const ds = r.shuffle(opts.slice()).slice(0, n).map(d => d[1].replace('la judería de los extranjeros', 'el barrio de los extranjeros'));
    if (c.coastal) ds.push(era >= 7 ? 'el puerto de contenedores' : 'el puerto');
    const guilds = [];
    if (era >= 4 && c.level >= 3) {
      const RG = { oro: 'orfebres', plata: 'plateros', seda: 'tejedores de seda', vino: 'vinateros', pescado: 'pescadores', hierro: 'herreros', madera: 'carpinteros de ribera', marmol: 'canteros', especias: 'especieros', sal: 'salineros', pieles: 'peleteros', purpura: 'tintoreros' };
      for (const k of new Set(c.res)) { const n2 = RG[PX.RES[k].k]; if (n2 && guilds.length < 3) guilds.push('Gremio de ' + n2); }
    }
    return { districts: ds, guilds };
  };

  // ───────────────────────── paso anual
  const _setup = P.setup;
  P.setup = function () { _setup.apply(this, arguments); this.buildGeo(); this.artifacts = []; this.heroes = []; this.nameGeo(); };
  const _sagaStep = P.sagaStep;
  P.sagaStep = function () {
    _sagaStep.call(this);
    const y = this.year;
    if (y % 10 === 5) this.nameGeo();
    this.prodigyStep();
    if (y % 5 === 4) this.artifactStep();
    this.peopleStep();
  };
})();
