// Carácter de las civilizaciones: tierra natal, valores, estilos propios, costumbres e ideologías.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, B = PX.B;
  const has = (a, k) => a.indexOf(k) >= 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ZERO = { guerra: 0, fe: 0, apertura: 0, orden: 0 };
  const AX = ['guerra', 'fe', 'apertura', 'orden'];

  // ───────────────────────── estilos nuevos (títulos y nombres de Estado)
  Object.assign(PX.STYLES, {
    selvatico: { n: 'Selvático', jefatura: { t: ['Cacique', 'Cacica'], fmt: n => 'Cacicazgo de ' + n, art: 'el' }, reino: { t: ['Rey Jaguar', 'Reina Jaguar'], fmt: n => 'Reino Jaguar de ' + n, art: 'el' }, imperio: { t: ['Señor de las Cuatro Partes', 'Señora de las Cuatro Partes'], fmt: n => 'Imperio de las Cuatro Partes de ' + n, art: 'el' } },
    montanes: { n: 'Montañés', jefatura: { t: ['Jefe de Clan', 'Jefa de Clan'], fmt: n => 'Clan de ' + n, art: 'el' }, principado: { t: ['Conde', 'Condesa'], fmt: n => 'Condado de ' + n, art: 'el' }, imperio: { t: ['Emperador de las Cumbres', 'Emperatriz de las Cumbres'], fmt: n => 'Imperio de las Cumbres de ' + n, art: 'el' } },
    maritimo: { n: 'Marítimo', jefatura: { t: ['Capitán', 'Capitana'], fmt: n => 'Hermandad de ' + n, art: 'la' }, reino: { t: ['Rey del Mar', 'Reina del Mar'], fmt: n => 'Talasocracia de ' + n, art: 'la' }, imperio: { t: ['Señor de los Mares', 'Señora de los Mares'], fmt: n => 'Imperio de los Mares de ' + n, art: 'el' } },
  });
  PX.STYLE_DESC = {
    clasico: 'Tejados de teja roja, foros y templos de columnas.',
    oriental: 'Casas de terraza encaladas, cúpulas y bazares cubiertos.',
    estepario: 'Yurtas de fieltro y campamentos que se mueven con los rebaños.',
    nordico: 'Casas largas de madera con tejados de turba y grandes salones.',
    solar: 'Terrazas de adobe dorado y pirámides consagradas al sol.',
    selvatico: 'Chozas de palma entre templos escalonados de piedra.',
    montanes: 'Casas de piedra con tejados de pizarra y torres en las alturas.',
    maritimo: 'Casas blancas junto al puerto, faros y astilleros.',
  };
  // grandes obras propias de cada estilo, por estilo de era (1..5)
  PX.STYLE_WONDERS = {
    oriental: { 1: ['Jardines Colgantes'], 2: ['Gran Mausoleo'], 3: ['Gran Bazar', 'Palacio de las Mil Columnas'], 4: ['Gran Cúpula', 'Madraza'], 5: ['Gran Bazar Cubierto'] },
    estepario: { 1: ['Kurgán Real'], 2: ['Kurganes de los Kanes'], 3: ['Gran Ordu', 'Ciudad de las Tiendas'], 4: ['Gran Ordu de Oro'] },
    nordico: { 1: ['Barco Funerario de Piedra'], 2: ['Piedras Rúnicas'], 3: ['Gran Salón'], 4: ['Gran Salón de los Jarls', 'Iglesia de Madera'], 5: ['Astillero Real'] },
    solar: { 1: ['Templo del Sol'], 2: ['Pirámide del Sol'], 3: ['Pirámide de la Luna', 'Calzada Sagrada'], 4: ['Templo del Sol Dorado'] },
    selvatico: { 1: ['Cabezas Colosales'], 2: ['Pirámide de la Selva'], 3: ['Gran Juego de Pelota', 'Observatorio del Caracol'], 4: ['Templo Mayor'] },
    montanes: { 1: ['Terrazas de Cultivo'], 2: ['Fortaleza de Piedra'], 3: ['Ciudadela de las Nubes', 'Puente Colgante'], 4: ['Monasterio de la Cumbre'], 5: ['Gran Túnel'] },
    maritimo: { 1: ['Gran Embarcadero'], 2: ['Faro de los Navegantes'], 3: ['Gran Puerto', 'Arsenal'], 4: ['Faro de Bronce'], 5: ['Gran Astillero'] },
  };

  // ───────────────────────── tierras natales
  const ENV = {
    costa: { n: 'costas e islas', style: { maritimo: 5, nordico: 1, clasico: 2 }, trad: { navegantes: 4, mercaderes: 3, festivales: 1, hospitalidad: 1 }, eth: { apertura: 0.4 } },
    desierto: { n: 'desiertos', style: { oriental: 5, solar: 1 }, trad: { mercaderes: 2, astronomos: 3, hospitalidad: 3, nomadas: 2 }, eth: { fe: 0.4 } },
    estepa: { n: 'estepas y sabanas', style: { estepario: 6, clasico: 1 }, trad: { nomadas: 4, guerreros: 3, cazadores: 1, tatuajes: 1 }, eth: { guerra: 0.4, orden: -0.2 } },
    bosque: { n: 'bosques', style: { clasico: 3, nordico: 2, montanes: 1 }, trad: { cazadores: 3, poesia: 2, festivales: 2, constructores: 1 }, eth: { apertura: -0.1 } },
    selva: { n: 'selvas y pantanos', style: { selvatico: 6, solar: 2 }, trad: { tatuajes: 3, cazadores: 2, astronomos: 2, festivales: 1 }, eth: { fe: 0.3, apertura: -0.3 } },
    montana: { n: 'montañas y colinas', style: { montanes: 6, clasico: 1 }, trad: { orfebres: 3, duelos: 2, constructores: 2, guerreros: 1 }, eth: { orden: 0.3, apertura: -0.3 } },
    frio: { n: 'tierras frías', style: { nordico: 6 }, trad: { cazadores: 3, poesia: 2, navegantes: 1, guerreros: 2, duelos: 1 }, eth: { guerra: 0.3 } },
    llanura: { n: 'llanuras fértiles', style: { clasico: 4, solar: 2, oriental: 1 }, trad: { agricultores: 4, constructores: 2, escribas: 2, consejo: 1 }, eth: { orden: 0.3 } },
  };
  PX.ENV = ENV;
  const BIO_ENV = {};
  BIO_ENV[B.BEACH] = { costa: 0.6 }; BIO_ENV[B.GRASS] = { llanura: 1 }; BIO_ENV[B.PLAINS] = { llanura: 0.5, estepa: 0.5 };
  BIO_ENV[B.FOREST] = { bosque: 1 }; BIO_ENV[B.JUNGLE] = { selva: 1.2 }; BIO_ENV[B.SWAMP] = { selva: 0.8 }; BIO_ENV[B.DESERT] = { desierto: 1.2 };
  BIO_ENV[B.SAVANNA] = { estepa: 1 }; BIO_ENV[B.HILLS] = { montana: 0.8 }; BIO_ENV[B.MOUNTAIN] = { montana: 1.3 };
  BIO_ENV[B.SNOW] = { frio: 1.2 }; BIO_ENV[B.TUNDRA] = { frio: 1.2 }; BIO_ENV[B.TAIGA] = { frio: 0.7, bosque: 0.5 };
  const TRAD_ETH = { guerreros: { guerra: 0.3 }, duelos: { guerra: 0.2, orden: 0.1 }, pacifistas: { guerra: -0.5 }, hospitalidad: { apertura: 0.25 }, mercaderes: { apertura: 0.3 }, consejo: { orden: -0.35 }, escribas: { fe: -0.15 }, astronomos: { fe: -0.1 }, tatuajes: { apertura: -0.2 }, matriarcado: { orden: -0.1 }, festivales: { fe: 0.1 }, navegantes: { apertura: 0.2 } };
  const ADJ = { guerra: [['Pacífica', 'Pacífico'], ['Marcial', 'Marcial']], fe: [['Escéptica', 'Escéptico'], ['Devota', 'Devoto']], apertura: [['Recelosa', 'Receloso'], ['Cosmopolita', 'Cosmopolita']], orden: [['Igualitaria', 'Igualitario'], ['Jerárquica', 'Jerárquico']] };
  PX.ETHOS_AX = { guerra: ['Pacífica', 'Marcial'], fe: ['Escéptica', 'Devota'], apertura: ['Recelosa', 'Cosmopolita'], orden: ['Igualitaria', 'Jerárquica'] };

  P.homeland = function (c) {
    const w = this.w, W = w.W, H = w.H, sc = {};
    let water = 0, n = 0;
    for (let dy = -5; dy <= 5; dy++) for (let dx = -5; dx <= 5; dx++) {
      if (dx * dx + dy * dy > 26) continue;
      const x = c.x + dx, y = c.y + dy;
      if (x < 0 || y < 0 || x >= W || y >= H) continue;
      const b = w.biome[y * W + x]; n++;
      if (b <= B.SHALLOW) { water++; continue; }
      const m = BIO_ENV[b]; if (m) for (const k in m) sc[k] = (sc[k] || 0) + m[k];
    }
    if (water / n > 0.3) sc.costa = (sc.costa || 0) + water * 0.55;
    let best = 'llanura', bv = 0;
    for (const k in sc) if (sc[k] > bv) { bv = sc[k]; best = k; }
    return best;
  };

  // da forma a una cultura nueva según su tierra natal y su cultura madre
  P.shapeCulture = function (u, parent, city) {
    const r = this.rng;
    const home = city ? this.homeland(city) : parent && parent.home ? parent.home : 'llanura';
    const E = ENV[home];
    u.home = home;
    // tradiciones: herencia parcial + tierra
    const keys = Object.keys(PX.TRADITIONS);
    const trad = parent ? r.shuffle(parent.traditions.slice()).slice(0, r.chance(0.5) ? 1 : 2) : [];
    let guard = 0;
    while (trad.length < 3 && guard++ < 30) {
      const k = r.chance(0.75) ? r.weighted(Object.keys(E.trad), k => E.trad[k]) : r.pick(keys);
      if (!has(trad, k) && !(k === 'pacifistas' && has(trad, 'guerreros')) && !(k === 'guerreros' && has(trad, 'pacifistas'))) trad.push(k);
    }
    while (trad.length < 3) { const k = r.pick(keys); if (!has(trad, k)) trad.push(k); }
    u.traditions = trad;
    // estilo
    const sameHome = parent && parent.home === home;
    if (parent && sameHome && r.chance(0.65)) u.style = parent.style;
    else {
      const wts = Object.assign({}, E.style);
      if (parent) wts[parent.style] = (wts[parent.style] || 0) + 1.5;
      if (has(trad, 'nomadas')) wts.estepario = (wts.estepario || 0) + 2;
      u.style = r.weighted(Object.keys(wts), k => wts[k]);
    }
    // valores
    const e = {};
    for (const a of AX) {
      let v = parent && parent.ethos ? parent.ethos[a] * 0.7 + r.range(-0.3, 0.3) : r.range(-0.55, 0.55);
      v += (E.eth[a] || 0) * (parent ? 0.5 : 1);
      for (const t of trad) if (TRAD_ETH[t] && TRAD_ETH[t][a]) v += TRAD_ETH[t][a] * (parent ? 0.4 : 1);
      e[a] = clamp(v, -1, 1);
    }
    u.ethos = e; u.ethos0 = Object.assign({}, e);
    // ley de sucesión
    if (has(trad, 'matriarcado')) u.law = 'primo_f';
    else if (has(trad, 'consejo')) u.law = 'electiva';
    else if (!parent || u.law === 'primo_f' || u.law === 'electiva' || r.chance(0.4)) u.law = e.orden > 0.25 ? r.pick(['primo_m', 'primo_m', 'antiguedad']) : e.orden < -0.25 ? r.pick(['primo_abs', 'electiva', 'primo_abs']) : r.pick(['primo_m', 'primo_abs', 'antiguedad']);
    // idioma: más deriva si la tierra es distinta
    if (parent && !sameHome) { u.lang = PX.Lang.mutate(u.lang, r); u.name = this.uniqueName(() => PX.Lang.word(u.lang, r, 1, 2)); }
    u.family = parent ? (parent.family != null ? parent.family : parent.id) : u.id;
  };

  const _newCulture = P.newCulture;
  P.newCulture = function (parent, city) {
    const u = _newCulture.call(this, parent, city);
    if (parent || city) this.shapeCulture(u, parent, city);
    return u;
  };
  const _setup = P.setup;
  P.setup = function () {
    _setup.apply(this, arguments);
    for (const u of this.cultures) if (!u.ethos) {
      const c = this.cities[u.origin];
      this.shapeCulture(u, null, c || null);
    }
    for (const f of this.factions) this.renameFaction(f);
    this.ideos = {};
  };

  P.ethos = function (f) { const u = this.cultures[f.culture]; return (u && u.ethos) || ZERO; };
  P.ethosAdj = function (u, n, masc) {
    const e = u.ethos || ZERO;
    return AX.filter(a => Math.abs(e[a]) >= 0.3).sort((a, b) => Math.abs(e[b]) - Math.abs(e[a])).slice(0, n || 2).map(a => ADJ[a][e[a] > 0 ? 1 : 0][masc ? 1 : 0].toLowerCase());
  };

  // ───────────────────────── efectos en la simulación
  P.ethosTrade = function (f) { return 0.12 * this.ethos(f).apertura + (f.ideo === 'liberalismo' ? 0.1 : 0); };
  P.ethosTech = function (f) { return 0.08 * this.ethos(f).apertura - 0.05 * this.ethos(f).fe + (f.ideo === 'tecnocracia' ? 0.15 : f.ideo === 'tradicionalismo' ? -0.08 : 0); };
  P.ethosStab = function (f, c) {
    let s = 0.025 * this.ethos(f).orden;
    const el = PX.GOV[f.gov].elective;
    if (f.ideo === 'absolutismo' && !el) s += 0.03;
    if ((f.ideo === 'liberalismo' || f.ideo === 'socialismo') && !el) s -= 0.04;
    if (f.ideo === 'nacionalismo' && c.culture !== f.culture) s -= 0.05;
    return s;
  };
  const OPP = { liberalismo: ['absolutismo', 'socialismo', 'tradicionalismo'], absolutismo: ['liberalismo', 'socialismo'], socialismo: ['liberalismo', 'absolutismo', 'tradicionalismo'], tradicionalismo: ['socialismo', 'tecnocracia', 'liberalismo'], tecnocracia: ['tradicionalismo'], nacionalismo: [] };
  const opposed = (a, b) => !!(a && b && OPP[a] && has(OPP[a], b));
  P.ethosWar = function (a, b) {
    let m = 1 + 0.4 * this.ethos(a).guerra;
    if (opposed(a.ideo, b.ideo)) m *= 1.4;
    else if (a.ideo && a.ideo === b.ideo && a.ideo !== 'nacionalismo') m *= 0.6;
    if (a.ideo === 'nacionalismo') m *= 1.2;
    return Math.max(0.2, m);
  };
  P.ideoRel = function (f, g) {
    if (!f.ideo || !g.ideo) return 0;
    if (f.ideo === g.ideo) return f.ideo === 'nacionalismo' ? 2 : 12;
    return opposed(f.ideo, g.ideo) || opposed(g.ideo, f.ideo) ? -18 : 0;
  };
  P.faithMul = function (c) { const u = this.cultures[c.culture]; return 1 + 0.35 * ((u && u.ethos) ? u.ethos.fe : 0); };

  // ───────────────────────── paso anual
  const _sagaStep = P.sagaStep;
  P.sagaStep = function () {
    _sagaStep.call(this);
    const y = this.year;
    if (y % 5 === 2) this.restyleFactions();
    if (y % 5 === 3 && this.leadingEra() >= 6) this.ideologyStep();
    if (y % 20 === 7) this.ethosDrift();
  };

  P.restyleFactions = function () {
    for (const f of this.factions) {
      if (!f.alive) continue;
      const nn = this.govDef(f).fmt(f.baseName);
      if (nn === f.name) continue;
      const old = { k: 'f', id: f.id, n: f.name };
      this.renameFaction(f);
      const u = this.cultures[f.culture];
      this.log(1, 'cultura', [old, ' pasa a llamarse ', this.rf(f), '.'], `Sus gobernantes adoptaron la lengua, las costumbres y los títulos de la cultura ${u.name} (estilo ${PX.STYLES[u.style].n.toLowerCase()}).`);
    }
  };

  // los valores cambian lentamente con la historia
  P.ethosDrift = function () {
    const acc = new Map();
    for (const f of this.factions) {
      if (!f.alive) continue;
      const u = this.cultures[f.culture]; if (!u || !u.ethos) continue;
      let d = acc.get(u.id); if (!d) { d = { n: 0, guerra: 0, fe: 0, apertura: 0, orden: 0 }; acc.set(u.id, d); }
      d.n++;
      if (f.wars > 0) d.guerra += 0.012;
      if (f.golden > 0) d.apertura += 0.012;
      if (f.partners && f.partners.length >= 3) d.apertura += 0.006;
      if (f.gov === 'teocracia') d.fe += 0.012;
      if (f.era >= 7) d.fe -= 0.008;
      if (PX.GOV[f.gov].elective) d.orden -= 0.008; else if (f.gov === 'imperio') d.orden += 0.008;
    }
    for (const [id, d] of acc) {
      const u = this.cultures[id], e = u.ethos;
      if (!u.ethos0) u.ethos0 = Object.assign({}, e);
      for (const a of AX) {
        const b = u.ethos0[a];
        let v = e[a] + d[a] / d.n;
        v = b + clamp(v - b, -0.45, 0.45) * 0.98; // la cultura cambia, pero no olvida de dónde viene
        e[a] = clamp(v, -1, 1);
      }
    }
  };

  // ───────────────────────── costumbres
  const FOOD = {
    costa: 'pescado seco, algas y pan de cebada', desierto: 'dátiles, pan sin levadura y leche de camella', estepa: 'carne de caballo y leche de yegua fermentada',
    bosque: 'carne de caza, setas y cerveza de cebada', selva: 'tubérculos, frutos dulces y una bebida amarga de cacao', montana: 'queso de cabra curado y gachas de cebada tostada',
    frio: 'pescado ahumado, grasa de foca y bayas', llanura: 'pan de trigo, aceite, legumbres y vino aguado',
  };
  const FUNERAL = {
    costa: 'despiden a sus muertos en barcas que la marea se lleva', desierto: 'envuelven a sus muertos en lino y los entierran mirando al este',
    estepa: 'entierran a sus jefes bajo grandes túmulos junto a sus caballos', bosque: 'plantan un árbol sobre cada tumba',
    selva: 'guardan los huesos de sus antepasados en vasijas pintadas', montana: 'dejan a sus muertos en las cumbres para que los lleven las aves',
    frio: 'queman a sus muertos en grandes piras para que el humo los lleve al cielo', llanura: 'incineran a sus muertos y guardan las cenizas en urnas familiares',
  };
  const SOC = {
    guerra: ['Derramar sangre bajo un techo es el peor de los crímenes.', 'Nadie es adulto hasta volver vivo de su primera batalla.'],
    fe: ['Se burlan con gusto de los sacerdotes y de sus presagios.', 'Ningún viaje ni ningún negocio empiezan sin una ofrenda a los dioses.'],
    apertura: ['Desconfían de los extranjeros y casi nunca se casan con ellos.', 'Un extranjero es huésped sagrado durante tres días y tres noches.'],
    orden: ['Los jefes comen en la misma mesa que los campesinos.', 'Nadie habla ante un superior sin haber sido invitado a hacerlo.'],
  };
  P.customsOf = function (u) {
    const r = new PX.Rand(u.id * 131 + 7);
    const home = u.home || 'llanura', e = u.ethos || ZERO;
    const out = [];
    out.push(`Su dieta se basa en ${FOOD[home]}.`);
    const fest = 'Festival de ' + PX.Lang.word(u.lang, r, 1, 2);
    const why = e.fe > 0.3 ? 'en honor a sus dioses, con procesiones que duran nueve días' : e.guerra > 0.3 ? 'con torneos, carreras y juegos de guerra' : e.apertura > 0.3 ? 'con un gran mercado al que acuden gentes de tierras lejanas' : r.pick(['cuando llega la primera cosecha', 'la noche más larga del año', 'cuando vuelven las aves en primavera']);
    out.push(`Cada año celebran el ${fest} ${why}.`);
    out.push(`Según su costumbre, ${FUNERAL[home]}.`);
    const ax = AX.filter(a => Math.abs(e[a]) >= 0.25).sort((a, b) => Math.abs(e[b]) - Math.abs(e[a])).slice(0, 2);
    for (const a of ax) out.push(SOC[a][e[a] > 0 ? 1 : 0]);
    if (PX.STYLE_DESC[u.style]) out.push('Arquitectura: ' + PX.STYLE_DESC[u.style].charAt(0).toLowerCase() + PX.STYLE_DESC[u.style].slice(1));
    return out;
  };

  // ───────────────────────── ideologías (desde el Renacimiento)
  const IDEO = {
    absolutismo: { n: 'Absolutismo', a: 'el', e: 6, d: 'El soberano gobierna por derecho divino y sin límites.', eth: { orden: 1, fe: 0.4 },
      books: ['Del poder sin límites', 'La espada y la corona', 'El príncipe ungido'] },
    liberalismo: { n: 'Liberalismo', a: 'el', e: 6, d: 'Libertad, comercio y gobierno de los ciudadanos.', eth: { apertura: 1, orden: -0.6, fe: -0.3 }, wants: 'republica',
      books: ['Discurso sobre la libertad', 'El contrato de los ciudadanos', 'Cartas desde el mercado'] },
    tradicionalismo: { n: 'Tradicionalismo', a: 'el', e: 6, d: 'La fe y las viejas costumbres por encima de todo.', eth: { fe: 1, apertura: -0.5 },
      books: ['Elogio de los antepasados', 'La fe de nuestros padres', 'Contra las ideas nuevas'] },
    nacionalismo: { n: 'Nacionalismo', a: 'el', e: 7, d: 'Cada pueblo debe tener su propio Estado.', eth: { guerra: 0.6, apertura: -0.6 },
      books: ['La voz de la sangre', 'Discursos a la nación', 'El alma de un pueblo'] },
    socialismo: { n: 'Socialismo', a: 'el', e: 7, d: 'La riqueza pertenece a quien la trabaja.', eth: { orden: -1, fe: -0.5 }, wants: 'popular',
      books: ['Manifiesto de los obreros', 'La tierra para quien la trabaja', 'Sobre la propiedad'] },
    tecnocracia: { n: 'Tecnocracia', a: 'la', e: 8, d: 'Que gobiernen los sabios y los ingenieros.', eth: { apertura: 0.5, fe: -0.8, orden: 0.3 },
      books: ['El gobierno de los ingenieros', 'La máquina perfecta', 'Razón y cálculo'] },
  };
  PX.IDEO = IDEO;
  PX.GOV.popular = { n: 'República popular', rank: 3, t: ['Presidente del Consejo', 'Presidenta del Consejo'], fmt: n => 'República Popular de ' + n, art: 'la', elective: true, d: 'Gobernada por el consejo de los trabajadores en nombre del pueblo.' };

  P.foreignShare = function (f) {
    let tot = 0, fo = 0;
    for (const id of f.cities) { const c = this.cities[id]; tot += c.pop; if (c.culture !== f.culture) fo += c.pop; }
    return tot ? fo / tot : 0;
  };
  P.avgStab = function (f) { let s = 0; for (const id of f.cities) s += this.cities[id].stability; return f.cities.length ? s / f.cities.length : 1; };

  P.ideoFit = function (f, k) {
    const I = IDEO[k], e = this.ethos(f), y = this.year;
    let v = 1;
    for (const a in I.eth) v += I.eth[a] * e[a] * 1.3;
    const el = PX.GOV[f.gov].elective;
    if (k === 'absolutismo') { if (f.gov === 'reino' || f.gov === 'imperio') v += 0.8; if (el) v -= 0.8; if (f.lastCivil && y - f.lastCivil < 120) v += 0.6; }
    if (k === 'liberalismo') { if (f.gov === 'republica' || f.gov === 'mercante') v += 0.6; v += Math.min(0.6, (f.income || 0) / 80); if (this.knows && this.knows(f, 'imprenta')) v += 0.3; }
    if (k === 'tradicionalismo') { if (f.gov === 'teocracia') v += 1.2; }
    if (k === 'nacionalismo') { v += this.foreignShare(f) * 2; if (f.wars > 0) v += 0.3; }
    if (k === 'socialismo') { if (f.lastFamine && y - f.lastFamine < 60) v += 0.8; v += Math.max(0, 0.65 - this.avgStab(f)) * 3; if (f.era >= 8) v += 0.2; }
    if (k === 'tecnocracia') { if (this.knows && this.knows(f, 'computadora')) v += 0.8; }
    // novedad y desgaste: las ideas nuevas atraen; las que dominan el mundo cansan
    const born = this.ideos && this.ideos[k];
    if (born && y - born.y < 150) v += 0.4;
    const sh = this.ideoShare ? this.ideoShare[k] || 0 : 0;
    if (sh > 0.3) v *= Math.max(0.25, 1 - (sh - 0.3) * 2.2);
    return Math.max(0.05, v);
  };

  const BIRTH_WHY = {
    absolutismo: (s, f) => f.lastCivil && s.year - f.lastCivil < 150 ? `La última guerra civil había dejado ${f.name} en ruinas; muchos soñaban con un soberano tan fuerte que nadie se atreviera a desafiarlo.` : 'Las rebeliones de los nobles y las guerras de religión hicieron que muchos soñaran con un rey fuerte que pusiera orden.',
    liberalismo: (s, f) => `La imprenta había llenado de libros las ciudades de ${f.name}, y los mercaderes, cada vez más ricos, querían voz en el gobierno.`,
    tradicionalismo: (s, f) => 'Los libros, las máquinas y las ideas nuevas amenazaban la fe y las viejas costumbres: muchos quisieron volver atrás.',
    nacionalismo: (s, f) => s.foreignShare(f) > 0.3 ? `En ${f.name} convivían muchos pueblos; los ${s.cultures[f.culture].name} empezaron a preguntarse qué los hacía distintos de los demás.` : 'Los periódicos y los ferrocarriles unieron a gentes que antes no se conocían: descubrieron que hablaban la misma lengua y cantaban las mismas canciones.',
    socialismo: (s, f) => 'Las fábricas habían llenado los barrios de obreros que trabajaban catorce horas al día por un pedazo de pan.',
    tecnocracia: (s, f) => 'Las computadoras y la ciencia parecían capaces de resolverlo todo: ¿por qué no dejar que gobernaran los que sabían?',
  };

  P.ideologyStep = function () {
    const r = this.rng, y = this.year;
    this.ideos = this.ideos || {};
    const alive = this.factions.filter(f => f.alive && f.era >= 6);
    this.ideoShare = {};
    for (const f of alive) if (f.ideo) this.ideoShare[f.ideo] = (this.ideoShare[f.ideo] || 0) + 1 / alive.length;
    for (const f of this.factions) {
      if (!f.alive || f.era < 6 || !f.cities.length) continue;
      // nacimiento de una ideología
      for (const k in IDEO) {
        if (this.ideos[k] || f.era < IDEO[k].e) continue;
        if (r.chance(0.02 * this.ideoFit(f, k) * Math.min(2, 0.5 + f.cities.length / 10))) { this.bearIdeology(f, k); break; }
      }
      // adopción
      const opts = Object.keys(this.ideos).filter(k => f.era >= IDEO[k].e);
      if (opts.length) {
        const score = k => {
          let v = this.ideoFit(f, k);
          let nb = 0;
          for (const id of f.neighbors.concat(f.partners || [])) { const o = this.factions[id]; if (o && o.alive && o.ideo === k) nb++; }
          return v + Math.min(0.9, nb * 0.3);
        };
        if (!f.ideo) {
          if (r.chance(0.07)) { const k = r.weighted(opts, k => Math.pow(score(k), 2)); this.adoptIdeology(f, k); }
        } else {
          let best = f.ideo, bv = score(f.ideo);
          for (const k of opts) { const v = score(k); if (v > bv) { bv = v; best = k; } }
          if (best !== f.ideo && bv > score(f.ideo) * 1.2 && this.year - f.ideoY > 40 && r.chance(0.06)) this.adoptIdeology(f, best, f.ideo);
        }
      }
      if (f.ideo) this.ideoPressure(f);
    }
  };

  P.bearIdeology = function (f, k) {
    const r = this.rng, I = IDEO[k], cul = this.cultures[f.culture];
    const cs = f.cities.map(id => this.cities[id]).sort((a, b) => b.pop - a.pop);
    const city = cs[r.int(0, Math.min(2, cs.length - 1))];
    const female = r.chance(f.era >= 7 ? 0.35 : 0.2);
    const th = this.newChar({ f, female, born: this.year - r.int(30, 55), culture: cul, court: f.id, traits: ['sabio'], boost: 'lea' });
    th.role = female ? 'Pensadora' : 'Pensador';
    const book = r.pick(I.books);
    th.deeds.push(`Escribió «${book}», texto fundador del ${I.n.toLowerCase()} (año ${this.year}).`);
    this.ideos[k] = { y: this.year, by: th.id, f: f.id, c: city.id, book };
    this.log(3, 'cultura', [`${female ? 'La pensadora' : 'El pensador'} `, this.rp(th), ' publica en ', this.rc(city), ` «${book}»: nace ${I.a} ${I.n.toLowerCase()}.`], BIRTH_WHY[k](this, f) + ` Su idea central: ${I.d.charAt(0).toLowerCase() + I.d.slice(1)}`);
    this.adoptIdeology(f, k, null, true);
  };

  P.adoptIdeology = function (f, k, prev, quiet) {
    const I = IDEO[k];
    f.ideo = k; f.ideoY = this.year;
    (f.ideoHist || (f.ideoHist = [])).push({ k, y: this.year });
    if (quiet) return;
    const adj = this.ethosAdj(this.cultures[f.culture], 2, true);
    const nbs = f.neighbors.concat(f.partners || []).map(id => this.factions[id]).filter(o => o && o.alive && o.ideo === k).slice(0, 2).map(o => o.name);
    let why = adj.length ? `Su pueblo, ${adj.join(' y ')}, se reconocía en sus ideas.` : 'Sus ideas prendieron entre los letrados y en las tabernas.';
    if (nbs.length) why += ` Llegaban noticias de ${nbs.join(' y ')}, que ya ${nbs.length > 1 ? 'lo habían adoptado' : 'lo había adoptado'}.`;
    if (k === 'socialismo' && this.avgStab(f) < 0.6) why += ' El descontento de los obreros era enorme.';
    if (k === 'nacionalismo' && this.foreignShare(f) > 0.3) why += ' Muchos de sus súbditos hablaban otras lenguas.';
    const what = prev ? ['abandona ', IDEO[prev].a, ' ', IDEO[prev].n.toLowerCase(), ' y abraza ', I.a, ' ', I.n.toLowerCase(), '.'] : ['abraza ', I.a, ' ', I.n.toLowerCase(), '.'];
    this.log(2, 'politica', [this.art(f, true), this.rf(f), ' ', ...what], why);
  };

  // revoluciones, golpes y movimientos nacionales
  P.ideoPressure = function (f) {
    const r = this.rng, I = IDEO[f.ideo], el = PX.GOV[f.gov].elective;
    const ru = this.chars[f.ruler];
    const canRev = f.ideo === 'socialismo' ? f.gov !== 'popular' : !el;
    if (I.wants && canRev && f.gov !== 'horda' && f.gov !== 'tribu' && f.gov !== 'teocracia' && this.avgStab(f) < 0.66 && r.chance(f.ideo === 'socialismo' ? 0.05 : 0.03)) {
      const cap = this.cities[f.capital];
      const rev = 'Revolución de ' + (cap ? cap.name : f.baseName);
      const why = f.ideo === 'socialismo'
        ? `La ${rev}: los obreros de ${cap ? cap.name : 'la capital'} se alzaron en huelga, el ejército se negó a disparar${ru ? ' y ' + ru.name + ' huyó del palacio' : ''}. Los consejos de trabajadores tomaron el poder.`
        : `La ${rev}: ${ru ? ru.name + ' se negó a convocar una asamblea' : 'la corona se negó a convocar una asamblea'}; los ciudadanos tomaron las calles al grito de «libertad» y proclamaron la república.`;
      this.changeGov(f, I.wants, 'event', why);
      if (ru && ru.died == null) ru.deeds.push(`Fue derrocad${ru.female ? 'a' : 'o'} por la ${rev} (año ${this.year}).`);
      f.house = -1;
      this.electLeader(f);
      return;
    }
    if ((f.ideo === 'absolutismo' || f.ideo === 'nacionalismo' || f.ideo === 'tradicionalismo') && (f.gov === 'republica' || f.gov === 'popular') && ru && ru.house >= 0 && r.chance(0.03)) {
      this.crownConfederation(f);
      return;
    }
    // movimientos nacionales: las minorías se independizan
    if (this.ideos.nacionalismo && f.cities.length >= 5) {
      const p = f.ideo === 'nacionalismo' ? 0.06 : 0.025;
      if (!r.chance(p)) return;
      const groups = new Map();
      for (const id of f.cities) {
        const c = this.cities[id];
        if (c.id === f.capital || c.culture === f.culture || this.year - (c.lastRevolt || -999) < 60) continue;
        groups.set(c.culture, (groups.get(c.culture) || []).concat([c]));
      }
      let best = null;
      for (const [, cs] of groups) if (cs.length >= 2 && (!best || cs.length > best.length)) best = cs;
      if (!best) return;
      const seat = best.reduce((a, b) => (b.pop > a.pop ? b : a));
      for (const c of best) c.stability = Math.min(c.stability, 0.3);
      const n0 = this.factions.length;
      this.revolt(seat);
      const nf = this.factions[n0];
      if (!nf) return;
      nf.ideo = 'nacionalismo'; nf.ideoY = this.year; nf.ideoHist = [{ k: 'nacionalismo', y: this.year }];
      const u = this.cultures[seat.culture];
      this.log(3, 'politica', ['Los ', this.ru(u), ' de ', this.rc(seat), ' proclaman su propia nación: nace ', this.art(nf), this.rf(nf), '.'],
        `Llevaban generaciones bajo el gobierno de ${f.name}, que hablaba otra lengua${f.ideo === 'nacionalismo' ? ' y que, en nombre de su propia nación, había prohibido sus escuelas y sus fiestas' : ''}. El nacionalismo les dio una bandera.`);
    }
  };
})();
