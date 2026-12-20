// Lore vivo: inventos con autor y consecuencias, títulos legendarios, conjuras y rivalidades,
// profecías, cantares de héroes, épocas con nombre, mitos de origen y panteones.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype;
  const TR = PX.TRAITS;
  const has = (a, x) => a.indexOf(x) >= 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ───────────────────────── inventos
  // e: era desde la que puede descubrirse · t: con artículo · fx: efectos permanentes
  // w(sim, f): multiplicador por causa (y texto de por qué) · role: [m, f]
  const near = (s, f, test) => f.cities.some(id => test(s.cities[id]));
  const INV = [
    { k: 'agricultura', n: 'Agricultura', t: 'la agricultura', e: 0, fx: { food: 0.12 }, big: 1, role: ['Sembrador', 'Sembradora'],
      w: (s, f) => [s.hasRes(f, 'trigo') ? 3 : 1, s.hasRes(f, 'trigo') ? 'Observando cómo el trigo silvestre rebrotaba donde caían las semillas, entendieron que podían sembrarlo.' : 'Cansados de seguir a las manadas, aprendieron a plantar las semillas de las hierbas que comían.'] },
    { k: 'ceramica', n: 'Cerámica', t: 'la cerámica', e: 0, fx: { food: 0.03 }, role: ['Alfarero', 'Alfarera'],
      w: () => [1, 'Necesitaban guardar el grano y el agua; descubrieron que el barro se endurecía junto al fuego.'] },
    { k: 'domesticacion', n: 'Domesticación', t: 'la domesticación de animales', e: 0, fx: { food: 0.06, mil: 0.03 }, role: ['Pastor', 'Pastora'],
      w: (s, f) => [(s.hasRes(f, 'ganado') || s.hasRes(f, 'caballos')) ? 3 : 0.6, 'Las crías huérfanas de las manadas salvajes crecieron entre los hombres y ya no quisieron marcharse.'] },
    { k: 'canoa', n: 'Canoa', t: 'la canoa de tronco', e: 0, fx: { sea: 0.15 }, role: ['Navegante', 'Navegante'],
      w: (s, f) => [near(s, f, c => c.coastal) ? 2.5 : 0.1, 'Las islas que se veían en el horizonte eran una tentación demasiado grande.'] },
    { k: 'rueda', n: 'Rueda', t: 'la rueda', e: 1, fx: { trade: 0.08, mil: 0.04 }, big: 1, role: ['Carretero', 'Carretera'],
      w: (s, f) => [(s.hasRes(f, 'ganado') || s.hasRes(f, 'caballos')) ? 2 : 1, 'Arrastrar las cosechas y la piedra a hombros agotaba a la gente; los troncos rodantes dieron la idea.'] },
    { k: 'bronce', n: 'Bronce', t: 'la fundición del bronce', e: 1, fx: { mil: 0.12 }, big: 1, role: ['Fundidor', 'Fundidora'],
      w: (s, f) => [s.hasRes(f, 'cobre') ? 4 : 0.5, 'En los hornos de alfarero, el cobre mezclado con otra piedra dio un metal más duro que ninguno.'] },
    { k: 'escritura', n: 'Escritura', t: 'la escritura', e: 1, fx: { tech: 0.12, stab: 0.02 }, big: 1, role: ['Escriba', 'Escriba'], cons: 'escritura',
      w: (s, f) => [f.cities.length >= 4 || f.income > 4 ? 2.5 : 0.8, 'Los almacenes del reino eran demasiados para recordarlos: hubo que inventar signos para contar los sacos y las deudas.'] },
    { k: 'riego', n: 'Riego', t: 'los canales de riego', e: 1, fx: { food: 0.1 }, role: ['Ingeniero', 'Ingeniera'],
      w: (s, f) => [near(s, f, c => s.w.river[c.i] >= 0) ? 2.5 : 0.7, 'Las sequías arruinaban las cosechas mientras el río corría a pocos pasos.'] },
    { k: 'vela', n: 'Vela', t: 'la vela', e: 1, fx: { sea: 0.25 }, role: ['Navegante', 'Navegante'],
      w: (s, f) => [near(s, f, c => c.coastal) ? 2.5 : 0.05, 'Un pescador vio cómo el viento hinchaba una piel tendida y empujaba su barca.'] },
    { k: 'calendario', n: 'Calendario', t: 'el calendario', e: 1, fx: { food: 0.03, tech: 0.04 }, role: ['Astrónomo', 'Astrónoma'],
      w: (s, f) => [has(s.cultures[f.culture].traditions, 'astronomos') || has(s.religions[f.religion].tenets, 'culto_solar') ? 4 : 1, 'Los sacerdotes necesitaban saber cuándo vendrían las crecidas y cuándo celebrar a los dioses.'] },
    { k: 'hierro', n: 'Hierro', t: 'la forja del hierro', e: 2, fx: { mil: 0.15 }, big: 1, role: ['Herrero', 'Herrera'],
      w: (s, f) => [s.hasRes(f, 'hierro') ? 4 : 0.6, 'El estaño escaseaba y el bronce encarecía las guerras; alguien probó a calentar más la piedra rojiza.'] },
    { k: 'moneda', n: 'Moneda', t: 'la moneda', e: 2, fx: { trade: 0.15 }, big: 1, role: ['Tesorero', 'Tesorera'], cons: 'moneda',
      w: (s, f) => [(s.hasRes(f, 'oro') || s.hasRes(f, 'plata')) ? 3 : 1 + Math.min(2, f.income / 10), 'El trueque ya no bastaba para tanto comercio: hacía falta una medida común del valor.'] },
    { k: 'alfabeto', n: 'Alfabeto', t: 'el alfabeto', e: 2, fx: { tech: 0.1 }, role: ['Escriba', 'Escriba'],
      w: (s, f) => [f.partners && f.partners.size ? 2 : 0.8, 'Los mercaderes necesitaban escribir lenguas extranjeras con pocos signos.'] },
    { k: 'caballeria', n: 'Caballería', t: 'la caballería', e: 2, fx: { mil: 0.08 }, role: ['Jinete', 'Amazona'],
      w: (s, f) => [s.hasRes(f, 'caballos') ? 4 : 0.2, 'Los mejores jinetes descubrieron que podían combatir sin bajarse del caballo.'] },
    { k: 'filosofia', n: 'Filosofía', t: 'la filosofía', e: 3, fx: { tech: 0.1, stab: 0.01 }, big: 1, role: ['Filósofo', 'Filósofa'],
      w: (s, f) => [f.golden > 0 ? 3 : 1, 'En las plazas, ociosos y sabios empezaron a preguntarse por qué existía el mundo.'] },
    { k: 'matematicas', n: 'Matemáticas', t: 'las matemáticas', e: 3, fx: { tech: 0.08 }, role: ['Geómetra', 'Geómetra'],
      w: () => [1, 'Medir campos tras cada crecida y levantar templos exigía calcular con exactitud.'] },
    { k: 'arco', n: 'Arco de piedra', t: 'el arco de piedra', e: 3, fx: { stab: 0.02 }, role: ['Arquitecto', 'Arquitecta'],
      w: (s, f) => [s.hasRes(f, 'marmol') ? 3 : 1, 'Los dinteles se partían con el peso; las piedras en cuña se sostenían unas a otras.'] },
    { k: 'acueducto', n: 'Acueducto', t: 'el acueducto', e: 3, fx: { food: 0.05, stab: 0.02 }, role: ['Ingeniero', 'Ingeniera'],
      w: (s, f) => [f.cities.some(id => s.cities[id].level >= 4) ? 3 : 0.7, 'La ciudad había crecido tanto que sus pozos ya no daban agua para todos.'] },
    { k: 'medicina', n: 'Medicina', t: 'la medicina', e: 3, fx: { med: 0.2 }, role: ['Médico', 'Médica'],
      w: (s, f) => [s.plague ? 4 : 1, 'Tras ver morir a tantos, alguien empezó a anotar qué remedios curaban y cuáles mataban.'] },
    { k: 'cartografia', n: 'Cartografía', t: 'la cartografía', e: 3, fx: { sea: 0.15 }, role: ['Cartógrafo', 'Cartógrafa'],
      w: (s, f) => [near(s, f, c => c.coastal) ? 2 : 0.5, 'Los capitanes perdían barcos por no saber dónde estaban los arrecifes.'] },
    { k: 'papel', n: 'Papel', t: 'el papel', e: 4, fx: { tech: 0.08 }, role: ['Artesano', 'Artesana'],
      w: () => [1, 'Las pieles y las tablillas eran caras; una pasta de trapos y fibras resultó barata y ligera.'] },
    { k: 'estribo', n: 'Estribo', t: 'el estribo', e: 4, fx: { mil: 0.1 }, role: ['Jinete', 'Amazona'],
      w: (s, f) => [s.hasRes(f, 'caballos') ? 4 : 0.4, 'Los jinetes caían al chocar con la lanza; dos lazos de cuero bastaron para mantenerlos firmes.'] },
    { k: 'molino', n: 'Molino', t: 'el molino de agua', e: 4, fx: { food: 0.1 }, role: ['Molinero', 'Molinera'],
      w: (s, f) => [near(s, f, c => s.w.river[c.i] >= 0) ? 2 : 0.7, 'Moler el grano a mano ocupaba a media ciudad; el río podía hacerlo sin descanso.'] },
    { k: 'brujula', n: 'Brújula', t: 'la brújula', e: 4, fx: { sea: 0.3 }, big: 1, role: ['Navegante', 'Navegante'], cons: 'exploracion',
      w: (s, f) => [near(s, f, c => c.coastal) ? 2 : 0.2, 'Una aguja imantada señalaba siempre al norte, incluso bajo las nubes.'] },
    { k: 'banca', n: 'Banca', t: 'la letra de cambio', e: 4, fx: { trade: 0.15 }, role: ['Banquero', 'Banquera'],
      w: (s, f) => [f.gov === 'mercante' ? 4 : 1 + Math.min(2, f.income / 20), 'Transportar oro por caminos llenos de bandidos era una locura; bastaba con un papel firmado.'] },
    { k: 'arado', n: 'Arado pesado', t: 'el arado pesado', e: 5, fx: { food: 0.12 }, role: ['Labrador', 'Labradora'],
      w: (s, f) => [s.year - (f.lastFamine || -999) < 40 ? 5 : 1, s.year - (f.lastFamine || -999) < 40 ? 'Tras la gran hambruna, el reino juró que jamás volvería a pasar hambre y buscó cómo labrar las tierras duras.' : 'Las tierras arcillosas del norte resistían a los arados ligeros.'] },
    { k: 'imprenta', n: 'Imprenta', t: 'la imprenta', e: 5, fx: { tech: 0.2 }, big: 1, role: ['Impresor', 'Impresora'], cons: 'imprenta',
      w: (s, f) => [s.knows(f, 'papel') ? 2.5 : 0.5, 'Los copistas no daban abasto; letras de metal móviles permitían copiar un libro cien veces.'] },
    { k: 'polvora', n: 'Pólvora', t: 'la pólvora', e: 5, fx: { mil: 0.25 }, big: 1, role: ['Alquimista', 'Alquimista'], cons: 'polvora',
      w: (s, f) => [f.wars ? 3 : 1, 'Buscando el elixir de la vida, un alquimista mezcló salitre, azufre y carbón… y casi pierde las manos.'] },
    { k: 'universidad', n: 'Universidad', t: 'la universidad', e: 5, fx: { tech: 0.1 }, role: ['Maestro', 'Maestra'],
      w: (s, f) => [f.golden > 0 ? 3 : 1, 'Los estudiantes acudían de todas partes a escuchar a los maestros; hubo que darles casa y leyes propias.'] },
    { k: 'carabela', n: 'Carabela', t: 'la carabela', e: 6, fx: { sea: 0.3 }, big: 1, role: ['Navegante', 'Navegante'], cons: 'descubrimiento',
      w: (s, f) => [near(s, f, c => c.coastal) ? 3 : 0.05, 'Las galeras no aguantaban el océano abierto; hacía falta un barco ligero que navegase contra el viento.'] },
    { k: 'telescopio', n: 'Telescopio', t: 'el telescopio', e: 6, fx: { tech: 0.08 }, role: ['Astrónomo', 'Astrónoma'],
      w: () => [1, 'Un pulidor de lentes miró por dos cristales alineados y vio las montañas de la luna.'] },
    { k: 'vapor', n: 'Máquina de vapor', t: 'la máquina de vapor', e: 6, fx: { tech: 0.1, food: 0.05 }, big: 1, role: ['Inventor', 'Inventora'],
      w: (s, f) => [s.hasRes(f, 'carbon') ? 4 : 0.5, 'Las minas de carbón se inundaban; hacía falta una bomba que no se cansara nunca.'] },
    { k: 'ferrocarril', n: 'Ferrocarril', t: 'el ferrocarril', e: 7, fx: { trade: 0.15 }, big: 1, role: ['Ingeniero', 'Ingeniera'],
      w: (s, f) => [s.knows(f, 'vapor') ? 3 : 0.3, 'Si una máquina de vapor podía bombear agua, también podía tirar de vagones sobre raíles.'] },
    { k: 'acero', n: 'Acero', t: 'el acero industrial', e: 7, fx: { mil: 0.15 }, role: ['Metalúrgico', 'Metalúrgica'],
      w: (s, f) => [s.hasRes(f, 'hierro') && s.hasRes(f, 'carbon') ? 4 : 0.6, 'Insuflar aire en el hierro fundido dio un metal fuerte y barato.'] },
    { k: 'telegrafo', n: 'Telégrafo', t: 'el telégrafo', e: 7, fx: { tech: 0.08, stab: 0.02 }, role: ['Inventor', 'Inventora'],
      w: () => [1, 'Los mensajeros tardaban semanas en cruzar el reino; un cable podía llevar la noticia en un instante.'] },
    { k: 'vacunas', n: 'Vacunas', t: 'las vacunas', e: 7, fx: { med: 0.35 }, big: 1, role: ['Médico', 'Médica'],
      w: (s, f) => [s.plague ? 4 : 1, 'Una médica notó que las lecheras que enfermaban de una peste leve nunca enfermaban de la grave.'] },
    { k: 'fertilizantes', n: 'Fertilizantes', t: 'los fertilizantes químicos', e: 7, fx: { food: 0.15 }, role: ['Químico', 'Química'],
      w: (s, f) => [s.year - (f.lastFamine || -999) < 60 ? 4 : 1, 'La población crecía más deprisa que las cosechas.'] },
    { k: 'electricidad', n: 'Electricidad', t: 'la electricidad', e: 8, fx: { tech: 0.12 }, big: 1, role: ['Físico', 'Física'],
      w: () => [1, 'Los experimentos con imanes y ranas muertas acabaron iluminando ciudades enteras.'] },
    { k: 'radio', n: 'Radio', t: 'la radio', e: 8, fx: { stab: 0.03 }, role: ['Ingeniero', 'Ingeniera'],
      w: () => [1, 'Las ondas invisibles podían llevar una voz al otro lado del mar.'] },
    { k: 'avion', n: 'Aviación', t: 'el avión', e: 8, fx: { sea: 0.4, mil: 0.1 }, big: 1, role: ['Aviador', 'Aviadora'],
      w: () => [1, 'Desde siempre, la gente había soñado con volar como los pájaros.'] },
    { k: 'antibioticos', n: 'Antibióticos', t: 'los antibióticos', e: 8, fx: { med: 0.35 }, role: ['Médico', 'Médica'],
      w: (s) => [s.plague ? 4 : 1, 'Un moho olvidado en una placa mató a las bacterias que la rodeaban.'] },
    { k: 'computadora', n: 'Computadora', t: 'la computadora', e: 8, fx: { tech: 0.2 }, big: 1, role: ['Matemático', 'Matemática'],
      w: () => [1, 'Los cálculos del Estado eran ya demasiados para cualquier ejército de contables.'] },
  ];
  PX.INVENTIONS = INV;
  const INV_BY = {}; INV.forEach((d, i) => { d.i = i; INV_BY[d.k] = d; });
  PX.INV_BY = INV_BY;
  PX.INV_FX = { food: 'alimento', mil: 'poder militar', tech: 'saber', trade: 'comercio', sea: 'alcance naval', stab: 'estabilidad', med: 'resistencia a las plagas' };

  P.knows = function (f, k) { return !!(f.invs && f.invs[k]); };

  // recalcula los efectos acumulados de los inventos conocidos
  P.invFx = function (f) {
    const fx = { food: 0, mil: 0, tech: 0, trade: 0, sea: 0, stab: 0, med: 0 };
    for (const k in f.invs) { const d = INV_BY[k]; for (const e in d.fx) fx[e] += d.fx[e]; }
    f.invFood = fx.food * 0.3; f.invMil = fx.mil; f.invTech = fx.tech * 0.15; f.invTrade = fx.trade; f.invSea = fx.sea; f.invStab = fx.stab; f.invMed = Math.min(0.75, fx.med);
  };

  P.learn = function (f, d, from, by) {
    if (!f.invs) f.invs = {};
    const entry = f.invs[d.k] = { y: this.year, from: from == null ? -1 : from, by: by == null ? -1 : by };
    if (this.renaissanceII) {
      entry.origin = f.lostInv?.[d.k] || this.kno?.lost?.[d.k] && !this.kno.lost[d.k].back ? 'redescubrimiento'
        : entry.from >= 0 ? 'difusión' : this.firstInv?.[d.k] ? 'descubrimiento independiente' : 'primer descubrimiento registrado';
    }
    this.invFx(f);
  };

  P.updateInventions = function () {
    const r = this.rng;
    if (!this.firstInv) this.firstInv = {};
    for (const f of this.factions) {
      if (!f.alive || !f.cities.length) continue;
      if (!f.invs) f.invs = {};
      // los saberes de eras pasadas se dan por sabidos
      if (f._invEra !== f.era) {
        f._invEra = f.era;
        let ch = false;
        for (const d of INV) if (d.e < f.era - 1 && !f.invs[d.k]) { f.invs[d.k] = { y: this.year, from: -2, by: -1 }; ch = true; }
        if (ch) this.invFx(f);
      }
      if ((this.year + f.id) % 2) continue;
      const ruler = this.chars[f.ruler];
      let tm = 1;
      if (ruler) { tm += ruler.lea / 25; if (has(ruler.traits, 'sabio')) tm += 0.5; if (has(ruler.traits, 'genio')) tm += 1; if (has(ruler.traits, 'necio')) tm -= 0.4; }
      if (f.golden > 0) tm += 0.6;
      const cul = this.cultures[f.culture];
      if (has(cul.traditions, 'escribas') || has(cul.traditions, 'astronomos')) tm += 0.3;
      for (const d of INV) {
        if (d.e > f.era || f.invs[d.k]) continue;
        // difusión desde vecinos y socios
        let src = -1;
        for (const nid of f.neighbors) { const n = this.factions[nid]; if (n.alive && n.invs && n.invs[d.k]) { src = nid; break; } }
        if (src < 0 && f.partners) for (const nid of f.partners) { const n = this.factions[nid]; if (n && n.alive && n.invs && n.invs[d.k]) { src = nid; break; } }
        if (src >= 0) { if (r.chance(0.05)) this.learn(f, d, src); continue; }
        const [w, why] = d.w(this, f);
        const p = 0.0045 * (1 + (f.era - d.e) * 1.5) * w * Math.max(0.3, tm) * Math.min(2.5, 0.6 + Math.sqrt(f.cities.length) * 0.25);
        if (r.chance(p)) this.invent(f, d, why);
      }
    }
    // consecuencias aplazadas
    if (this.sagaQ && this.sagaQ.length) {
      const now = this.sagaQ.filter(q => q.y <= this.year);
      if (now.length) { this.sagaQ = this.sagaQ.filter(q => q.y > this.year); for (const q of now) this.consequence(q); }
    }
  };

  P.invent = function (f, d, why) {
    const r = this.rng;
    const first = this.firstInv[d.k] == null;
    const cities = f.cities.map(id => this.cities[id]).filter(c => c.alive);
    if (!cities.length) return;
    let city = r.weighted(cities, c => c.pop * (d.k === 'vela' || d.k === 'canoa' || d.k === 'carabela' || d.k === 'cartografia' || d.k === 'brujula' ? (c.coastal ? 3 : 0.05) : 1));
    if (!city) city = cities[0];
    if (!first) {
      this.learn(f, d, -1, -1);
      if (d.big) this.log(1, 'tecnologia', [this.art(f, true), this.rf(f), ` descubre por su cuenta ${d.t}, sin saber que otros pueblos ya la conocían.`]);
      return;
    }
    const cul = this.cultures[city.culture];
    const female = r.chance(f.era >= 7 ? 0.35 : 0.2);
    const ruler = this.chars[f.ruler];
    // a veces el inventor es el propio soberano sabio
    const inv = ruler && ruler.died == null && (has(ruler.traits, 'sabio') || has(ruler.traits, 'genio')) && r.chance(0.25) ? ruler
      : this.newChar({ f, female, born: this.year - r.int(25, 55), culture: cul, role: d.role[female ? 1 : 0], traits: [r.pick(['sabio', 'diligente', 'genio', 'sabio'])], boost: 'lea', city });
    this.learn(f, d, -1, inv.id);
    this.firstInv[d.k] = { f: f.id, y: this.year, by: inv.id, c: city.id };
    if (this.humanAge) this.documentTechnique(inv, city, f, d);
    inv.deeds.push(`Inventó ${d.t} en ${city.name} (año ${this.year}).`);
    if (!inv.invs) inv.invs = [];
    inv.invs.push(d.k);
    f.prestige += 5 + d.e;
    const fxTxt = Object.keys(d.fx).map(k => PX.INV_FX[k]).join(', ');
    const e = this.log(d.big ? 3 : 2, 'tecnologia', [this.rp(inv), ' de ', this.rc(city), ' inventa ', d.t, '. ', this.art(f, true), this.rf(f), ' es el primer pueblo del mundo en conocerla.'],
      `${why} Desde entonces, ${d.t} mejora ${fxTxt} de quienes la conocen, y se difundirá por el comercio y la vecindad.`);
    e.inv = d.k;
    if (d.cons) {
      if (!this.sagaQ) this.sagaQ = [];
      this.sagaQ.push({ y: this.year + r.int(8, 35), k: d.cons, f: f.id, c: city.id, by: inv.id, ev: e.id });
    }
  };

  // ───────────────────────── consecuencias de los inventos
  P.consequence = function (q) {
    const r = this.rng;
    const f = this.factions[q.f];
    if (!f || !f.alive) return;
    const c = this.cities[q.c] && this.cities[q.c].alive ? this.cities[q.c] : this.cities[f.capital];
    if (!c) return;
    const inv = this.chars[q.by];
    switch (q.k) {
      case 'escritura': {
        f.writtenSince = this.year;
        this.log(1, 'cultura', ['Los escribas de ', this.rc(c), ' empiezan a anotar los hechos de sus soberanos: comienzan los anales escritos ', this.deF(f), this.rf(f), '.'], 'La escritura nació para contar sacos de grano, pero pronto los reyes quisieron que se recordaran sus hazañas.');
        break;
      }
      case 'moneda': {
        const ru = this.chars[f.ruler];
        f.gold += 60;
        this.log(1, 'cultura', ['En ', this.rc(c), ' se acuñan las primeras monedas', ru && ru.died == null ? [' con el rostro de ', this.rp(ru)] : '', '.'], 'Con una moneda reconocida por todos, los mercados se llenaron y el tesoro del reino creció.');
        break;
      }
      case 'imprenta': {
        const rel = this.religions[f.religion];
        let alive = 0; for (const rr of this.religions) if (rr.alive) alive++;
        if (rel && !rel.folk && alive < 18 && r.chance(0.65)) {
          this.log(2, 'religion', ['Las prensas de ', this.rc(c), ' multiplican los panfletos contra el clero ', this.relArt(rel) === 'el ' ? 'del ' : 'de ' + this.relArt(rel), this.rr(rel), '.'],
            `Desde que ${inv ? inv.name : 'un impresor'} inventó la imprenta, cualquiera podía leer los textos sagrados y discutirlos. Lo que antes se susurraba ahora corría impreso de mano en mano.`);
          this.foundReligion(f, rel, c);
        } else this.log(1, 'cultura', ['Las imprentas de ', this.rc(c), ' publican libros a millares: el saber deja de ser privilegio de unos pocos.']);
        break;
      }
      case 'polvora': {
        this.log(2, 'guerra', ['Los primeros cañones ', this.deF(f), this.rf(f), ' rugen ante las murallas: las viejas fortalezas ya no son seguras.'], 'La pólvora convirtió en inútiles las murallas que habían resistido siglos; desde entonces, las ciudades derriban sus muros y la guerra se decide con artillería.');
        break;
      }
      case 'exploracion': case 'descubrimiento': {
        const big = q.k === 'descubrimiento';
        this.log(big ? 3 : 2, 'politica', [big ? 'Comienza la era de los descubrimientos: ' : 'Los navegantes ', big ? 'las carabelas ' : '', this.deF(f), this.rf(f), big ? ' cruzan océanos que nadie había surcado.' : ' se atreven a perder de vista la costa.'],
          big ? 'Con barcos capaces de navegar contra el viento e instrumentos para orientarse, el mar dejó de ser una frontera y se convirtió en un camino.' : 'Con la brújula, los capitanes podían orientarse lejos de la costa y bajo las nubes.');
        f.prestige += 10;
        break;
      }
    }
  };

  // ───────────────────────── títulos legendarios
  const LEG = {
    conquistador: { n: ['Gran Conquistador', 'Gran Conquistadora'], d: 'Sometió pueblos enteros con la espada. Mientras viva, sus vecinos temen su ambición (+50% de belicosidad).' },
    legislador: { n: ['Legislador', 'Legisladora'], d: 'Dio a su pueblo un código de leyes que le sobrevive (+4% de estabilidad).' },
    mecenas: { n: ['Mecenas', 'Mecenas'], d: 'Protegió a artistas y sabios: su corte vivió un siglo de oro.' },
    tirano: { n: ['Tirano', 'Tirana'], d: 'Gobernó mediante el terror y las purgas.' },
    santo: { n: ['Santo', 'Santa'], d: 'Venerado por los fieles por su piedad y sus milagros.' },
    reformador: { n: ['Reformador', 'Reformadora'], d: 'Transformó las instituciones de su reino.' },
    constructor: { n: ['Gran Constructor', 'Gran Constructora'], d: 'Llenó su reino de grandes obras.' },
  };
  PX.LEGEND = LEG;
  const LAWS = [
    'establece jueces en cada ciudad', 'fija pesos y medidas comunes', 'castiga con la muerte el robo de ganado', 'protege a viudas y huérfanos',
    'garantiza el paso libre de los mercaderes', 'prohíbe la venganza de sangre', 'reparte las tierras comunales', 'obliga a los nobles a pagar tributo',
    'protege a los peregrinos', 'regula los intereses de los préstamos', 'limita el poder de los sacerdotes', 'exige el servicio militar a todo varón libre',
    'prohíbe la esclavitud por deudas', 'reconoce derechos a los gremios', 'impone un solo idioma en la corte', 'castiga la blasfemia',
  ];
  const REFORMS = ['reforma el ejército y crea tropas profesionales', 'ordena un catastro de todas las tierras', 'sanea la moneda y persigue a los falsificadores',
    'divide el reino en provincias con gobernadores', 'abre escuelas en todas las ciudades', 'reorganiza la recaudación de impuestos', 'funda una academia de sabios'];
  const WORKS = ['el fresco «El triunfo de %R»', 'el poema «La %C eterna»', 'la sinfonía «Amanecer en %C»', 'la estatua ecuestre de %R', 'el tratado «Del buen gobierno»', 'la gran pintura «La batalla de %C»', 'el tapiz de las hazañas de %R'];

  P.giveLegend = function (ch, k) {
    if (!ch.legend) ch.legend = [];
    if (ch.legend.some(l => l.k === k)) return false;
    ch.legend.push({ k, y: this.year });
    return true;
  };
  P.hasLegend = function (ch, k) { return !!(ch && ch.legend && ch.legend.some(l => l.k === k)); };

  P.legendStep = function (f) {
    const r = this.rng, ch = this.chars[f.ruler];
    if (!ch || ch.died != null || this.age(ch) < 18) return;
    const reign = this.year - ch.reignStart;
    const T = k => has(ch.traits, k);
    const g = ch.female ? 1 : 0;
    const cities = f.cities.map(id => this.cities[id]).filter(c => c.alive);
    if (!cities.length) return;
    if (ch.conq >= 4 && this.giveLegend(ch, 'conquistador')) {
      f.prestige += 20;
      this.log(3, 'guerra', [this.rp(ch), ` ya es llamad${g ? 'a' : 'o'} «${LEG.conquistador.n[g]}» en todo el mundo conocido.`],
        `Bajo su mando se han tomado ${Math.round(ch.conq)} ciudades. ${T('ambicioso') ? 'Su ambición no conoce límites, y' : 'Embriagad' + (g ? 'a' : 'o') + ' por la victoria,'} sus vecinos temen ser los siguientes.`);
      return;
    }
    const wonders = []; for (const c of this.cities) for (const w of c.wonders) if (w.by === ch.id) wonders.push(w.n);
    if (wonders.length >= 2 && this.giveLegend(ch, 'constructor')) {
      this.log(2, 'cultura', [this.rp(ch), ` es recordad${g ? 'a' : 'o'} como «${LEG.constructor.n[g]}».`], `Ordenó levantar ${wonders.join(' y ')}; los canteros trabajaron para su gloria durante toda una generación.`);
      return;
    }
    if (f.era >= 2 && reign >= 8 && !f.code && (T('justo') || T('diligente') || ch.ste >= 14) && r.chance(0.05) && this.giveLegend(ch, 'legislador')) {
      const laws = r.shuffle(LAWS.slice()).slice(0, 3);
      f.code = { n: `Código de ${ch.name}`, y: this.year, by: ch.id, laws };
      this.log(2, 'politica', [this.rp(ch), ` promulga el Código de ${ch.name}: `, laws.join('; '), '.'],
        `${T('justo') ? 'Su sentido de la justicia' : 'Su afán de orden'} no soportaba que cada ciudad juzgara a su manera. El código se grabó en piedra en ${this.cities[f.capital] ? this.cities[f.capital].name : 'la capital'} y se leyó en todas las plazas.`);
      return;
    }
    if (f.era >= 2 && f.gold > 250 && (T('sabio') || T('constructor') || T('carismatico') || T('genio') || ch.lea >= 15) && r.chance(0.015) && this.giveLegend(ch, 'mecenas')) {
      if (!f.golden) { f.golden = r.int(25, 40); f.goldenStart = this.year; f.goldenRuler = ch.id; }
      f.gold *= 0.7;
      const c = r.weighted(cities, c => c.pop);
      const work = r.pick(f.era >= 6 ? WORKS : WORKS.filter(w => !/sinfonía/.test(w))).replace('%R', ch.name).replace('%C', c.name);
      this.greatPerson(f);
      this.log(2, 'cultura', [this.rp(ch), ` llena su corte de artistas y sabios; en `, this.rc(c), ` se crea ${work}.`],
        `Con un tesoro rebosante y amor por ${T('sabio') || T('genio') ? 'el saber' : 'la belleza'}, gastó fortunas en pintores, poetas y filósofos. Comienza una edad de oro.`);
      return;
    }
    if (reign >= 5 && (T('cruel') || T('paranoico')) && r.chance(0.02)) {
      const victims = this.courtOf(f).filter(o => o.id !== ch.id && o.id !== f.heir && this.age(o) >= 16 && o.house >= 0 && o.house !== ch.house).slice(0, r.int(1, 3));
      if (!victims.length) return;
      this.giveLegend(ch, 'tirano');
      for (const v of victims) { v.deeds.push(`Fue ejecutad${v.female ? 'a' : 'o'} por orden de ${ch.name} (año ${this.year}).`); this.kill(v, 'ejecutado'); }
      for (const c of cities) c.stability = Math.max(0, c.stability - 0.12);
      const vh = this.houses[victims[0].house];
      if (vh) this.startFeud(vh, this.houses[ch.house], 'purga', `${ch.name} hizo ejecutar a ${victims.map(v => v.name).join(', ')}`);
      this.log(2, 'dinastia', [this.rp(ch), ' desata una purga: ', ...victims.flatMap((v, i) => [i ? (i === victims.length - 1 ? ' y ' : ', ') : '', this.rp(v)]), victims.length > 1 ? ' son ejecutados.' : (victims[0].female ? ' es ejecutada.' : ' es ejecutado.')],
        `${T('paranoico') ? 'Convencid' + (g ? 'a' : 'o') + ' de que la nobleza conspiraba contra su vida' : 'Para que nadie osara discutir su poder'}, ${ch.name} mandó al verdugo a quienes consideraba peligrosos.`);
      return;
    }
    if (reign >= 10 && (T('piadoso') || T('zelote')) && r.chance(0.03) && this.giveLegend(ch, 'santo')) {
      const rel = this.religions[f.religion];
      let conv = 0;
      for (const nid of f.neighbors) { const n = this.factions[nid]; if (!n.alive) continue; for (const id of n.cities) { const c = this.cities[id]; if (c.religion !== rel.id && conv < 3 && r.chance(0.3)) { c.religion = rel.id; conv++; } } }
      for (const c of cities) if (c.religion !== rel.id && conv < 6 && r.chance(0.4)) { c.religion = rel.id; conv++; }
      this.log(2, 'religion', conv ? ['Se atribuyen milagros a ', this.rp(ch), `: los peregrinos acuden a verl${g ? 'a' : 'o'} y ${conv === 1 ? 'una ciudad abraza' : conv + ' ciudades abrazan'} `, this.relArt(rel), this.rr(rel), '.'] : ['Se atribuyen milagros a ', this.rp(ch), `: los peregrinos acuden a verl${g ? 'a' : 'o'} desde todos los rincones de `, this.art(f), this.rf(f), '.'],
        `Su vida austera y su devoción ${T('zelote') ? 'fanática' : 'sincera'} impresionaban a todos; se decía que curaba a los enfermos con solo tocarlos.`);
      return;
    }
    if (f.era >= 3 && reign >= 4 && (T('diligente') || T('sabio') || T('justo'))) {
      let st = 0; for (const c of cities) st += c.stability; st /= cities.length;
      if (st < 0.6 && r.chance(0.06) && this.giveLegend(ch, 'reformador')) {
        const ref = r.pick(REFORMS);
        for (const c of cities) c.stability = Math.min(1, c.stability + 0.15);
        f.tp += 40 * f.era;
        this.log(2, 'politica', [this.rp(ch), ` ${ref}.`], `El reino estaba al borde del desorden (estabilidad media del ${Math.round(st * 100)}%). En lugar de mano dura, ${ch.name} eligió cambiar las cosas desde dentro.`);
      }
    }
  };

  // ───────────────────────── rivalidades entre casas y conjuras
  P.startFeud = function (ha, hb, cause, why) {
    if (!ha || !hb || ha.id === hb.id) return null;
    if (!this.feuds) this.feuds = [];
    let fd = this.feuds.find(x => !x.end && ((x.a === ha.id && x.b === hb.id) || (x.a === hb.id && x.b === ha.id)));
    if (fd) { fd.events.push({ y: this.year, t: why }); return fd; }
    fd = { id: this.feuds.length, a: ha.id, b: hb.id, y: this.year, cause, why, end: null, events: [{ y: this.year, t: why }] };
    this.feuds.push(fd);
    this.log(1, 'dinastia', ['Comienza la enemistad entre la ', this.rh(ha), ' y la ', this.rh(hb), '.'], why + '.');
    return fd;
  };
  const alive = (s, h) => h && h.members.some(id => s.chars[id].died == null);

  P.plotStep = function (f) {
    const r = this.rng, ru = this.chars[f.ruler];
    if (!ru || ru.died != null || this.age(ru) < 14) return;
    // conspiradores: ambiciosos de la corte o miembros de casas enemigas
    const court = this.courtOf(f).filter(o => o.id !== ru.id && this.age(o) >= 18 && this.age(o) < 70);
    let plotter = null, motive = '';
    const feud = this.feuds && this.feuds.find(x => !x.end && (x.a === ru.house || x.b === ru.house));
    if (feud) {
      const enemy = feud.a === ru.house ? feud.b : feud.a;
      const cand = court.filter(o => o.house === enemy);
      if (cand.length && r.chance(0.04)) { plotter = r.pick(cand); motive = `La ${'Casa ' + this.houses[enemy].name} no había olvidado su enemistad con la Casa ${this.houses[ru.house].name} (${feud.why.charAt(0).toLowerCase() + feud.why.slice(1)}).`; }
    }
    if (!plotter) {
      const amb = court.filter(o => has(o.traits, 'ambicioso') || (has(o.traits, 'cruel') && o.mar >= 12));
      let p = 0.0015 * amb.length;
      if (has(ru.traits, 'cruel')) p *= 2;
      if (this.hasLegend(ru, 'tirano')) p *= 2;
      if (has(ru.traits, 'carismatico')) p *= 0.5;
      if (amb.length && r.chance(p)) {
        plotter = r.pick(amb);
        motive = this.hasLegend(ru, 'tirano') || has(ru.traits, 'cruel') ? `Harta de la crueldad de ${ru.name}, parte de la corte buscó a alguien capaz de acabar con su reinado.`
          : f.heir === plotter.id ? `${plotter.name} no quería esperar a heredar el trono.` : `${plotter.name} ansiaba el poder y creía que nadie le detendría.`;
      }
    }
    if (!plotter) return;
    let disc = 0.45 + ru.dip / 60 + (has(ru.traits, 'paranoico') ? 0.25 : 0) - plotter.dip / 80;
    const g = plotter.female;
    if (r.chance(clamp(disc, 0.15, 0.9))) {
      plotter.deeds.push(`Conspiró contra ${ru.name} y fue descubiert${g ? 'a' : 'o'} (año ${this.year}).`);
      this.kill(plotter, 'ejecutado');
      const e = this.log(2, 'dinastia', ['Se descubre la conjura de ', this.rp(plotter), ' contra ', this.rp(ru), `: ${g ? 'la conspiradora' : 'el conspirador'} es ejecutad${g ? 'a' : 'o'}.`], motive);
      if (plotter.house >= 0 && plotter.house !== ru.house) this.startFeud(this.houses[plotter.house], this.houses[ru.house], 'conjura', `${ru.name} ejecutó a ${plotter.name} por conspirar contra su vida`);
      return e;
    }
    plotter.deeds.push(`Asesinó a ${ru.name} (año ${this.year}).`);
    if (!plotter.epithet && r.chance(0.5)) plotter.epithet = g ? 'la Regicida' : 'el Regicida';
    this.log(3, 'dinastia', [this.rp(ru), ` es asesinad${ru.female ? 'a' : 'o'} por `, this.rp(plotter), '.'], motive);
    this.kill(ru, 'asesinato');
    if (plotter.house >= 0 && plotter.house !== ru.house) this.startFeud(this.houses[ru.house], this.houses[plotter.house], 'regicidio', `${plotter.name} asesinó a ${ru.name}`);
  };

  P.feudStep = function () {
    if (!this.feuds) return;
    const r = this.rng;
    for (const fd of this.feuds) {
      if (fd.end) continue;
      const ha = this.houses[fd.a], hb = this.houses[fd.b];
      if (!alive(this, ha) || !alive(this, hb)) { fd.end = this.year; fd.endWhy = 'extinción'; continue; }
      if (this.year - fd.y > 80 && r.chance(0.01)) {
        fd.end = this.year; fd.endWhy = 'paz';
        this.log(1, 'dinastia', ['Tras ', String(this.year - fd.y), ' años de odio, la ', this.rh(ha), ' y la ', this.rh(hb), ' sellan la paz con un matrimonio.'], 'Ya nadie recordaba bien cómo había empezado la enemistad, y las dos casas necesitaban aliados.');
      }
    }
  };

  // ───────────────────────── profecías
  const PROPH = [
    { k: 'long', t: 'Reinarás hasta que tus cabellos sean de plata', ok: (s, ch) => (ch.reignEnd - ch.reignStart) >= 30 },
    { k: 'short', t: 'Tu corona pesará poco tiempo sobre tu cabeza', ok: (s, ch) => (ch.reignEnd - ch.reignStart) <= 5 },
    { k: 'blade', t: 'Morirás por el acero', ok: (s, ch) => ch.cause === 'batalla' || ch.cause === 'asesinato' || ch.cause === 'ejecutado' },
    { k: 'conquer', t: 'Tu estandarte ondeará sobre ciudades extranjeras', ok: (s, ch) => ch.conq >= 2 },
    { k: 'golden', t: 'Bajo tu mano florecerán las artes', ok: (s, ch) => !!ch._golden },
    { k: 'bed', t: 'Morirás en tu lecho, rodeado de los tuyos', ok: (s, ch) => ch.cause === 'natural' },
  ];
  PX.PROPH = PROPH;
  const SEERS = [['una vidente', 'la vidente'], ['un oráculo ciego', 'el oráculo'], ['una anciana del templo', 'la anciana'], ['un astrólogo', 'el astrólogo'], ['un ermitaño', 'el ermitaño']];

  P.onCrown = function (f, ch) {
    const r = this.rng;
    if (!f.epochs) f.epochs = [];
    // usurpación: nace una enemistad entre casas
    const pred = this.chars[ch.pred];
    if (ch.how === 'usurpacion' && pred && pred.house >= 0 && ch.house >= 0 && pred.house !== ch.house)
      this.startFeud(this.houses[pred.house], this.houses[ch.house], 'usurpacion', `${ch.name} arrebató el trono que la Casa ${this.houses[pred.house].name} consideraba suyo`);
    // época de muchos reyes
    const R = f.rulers;
    if (R.length >= 4 && !PX.GOV[f.gov].elective) {
      const c4 = this.chars[R[R.length - 4]];
      if (c4 && c4.reignStart != null && this.year - c4.reignStart <= 12 && this.year - (f.lastChaos || -999) > 40) {
        f.lastChaos = this.year;
        const pl = { reino: 'Reyes', imperio: 'Emperadores', principado: 'Príncipes', jefatura: 'Jefes', tribu: 'Jefes', horda: 'Kanes' }[f.gov] || 'Soberanos';
        this.addEpoch(f, `La Época de los Cuatro ${pl}`, c4.reignStart, this.year, `Entre ${PX.fmtYear(c4.reignStart)} y ${PX.fmtYear(this.year)} se sucedieron cuatro soberanos: el trono era un lugar peligroso.`);
      }
    }
    // profecía
    if (this.age(ch) >= 8 && r.chance(has(this.religions[f.religion].tenets, 'misticismo') ? 0.14 : 0.06)) {
      const pr = r.pick(PROPH);
      const cap = this.cities[f.capital];
      const seer = r.pick(SEERS);
      ch.prophecy = { k: pr.k, t: pr.t, y: this.year, seer: seer[1] };
      this.log(1, 'dinastia', ['Al coronar a ', this.rp(ch), `, ${seer[0]} de `, cap ? this.rc(cap) : 'la capital', ` profetiza: «${pr.t}».`]);
    }
  };

  P.onReignEnd = function (f, ch) {
    const r = this.rng;
    const yrs = this.year - ch.reignStart;
    const recent = (f.epochs || []).filter(e => this.year - e.y1 < 120 && /^La Era de/.test(e.n)).length;
    if (yrs >= 48 && !recent && !PX.GOV[f.gov].elective) this.addEpoch(f, `La Era de ${this.charName(ch)}`, ch.reignStart, this.year, `Un reinado de ${yrs} años marcó a varias generaciones: muchos no conocieron otro soberano.`);
    if (ch.prophecy) {
      const pr = PROPH.find(p => p.k === ch.prophecy.k);
      ch.reignEnd = this.year;
      const ok = pr.ok(this, ch);
      ch.prophecy.ok = ok;
      this.log(ok ? 2 : 1, 'dinastia', ok ? ['Se cumple la profecía: ', `«${ch.prophecy.t}», había dicho ${ch.prophecy.seer} a `, this.rp(ch), ` en el ${PX.fmtYear(ch.prophecy.y)}.`]
        : [`La profecía sobre `, this.rp(ch), ` («${ch.prophecy.t}») nunca se cumplió.`]);
    }
    if (this.hasLegend(ch, 'santo')) this.log(2, 'religion', [this.rp(ch), ` es venerad${ch.female ? 'a' : 'o'} como sant${ch.female ? 'a' : 'o'} tras su muerte; su tumba se convierte en lugar de peregrinación.`]);
    // cantar de gesta para los grandes conquistadores
    if (ch.conq >= 4 || this.hasLegend(ch, 'conquistador')) this.queueSaga(f, ch);
  };

  P.onDeath = function (ch) {
    if (ch.rulerOf >= 0 && this.factions[ch.rulerOf].ruler === ch.id) return;
    if (ch.role === 'General' && ch.conq >= 3) {
      const f = this.factions[ch.court >= 0 ? ch.court : ch.faction];
      if (f) this.queueSaga(f, ch);
    }
  };

  P.queueSaga = function (f, ch) {
    const r = this.rng;
    const cul = this.cultures[f.culture];
    if (!r.chance(has(cul.traditions, 'poesia') ? 0.9 : 0.45)) return;
    if (!this.sagaQ) this.sagaQ = [];
    this.sagaQ.push({ y: this.year + r.int(15, 70), k: 'cantar', f: f.id, c: f.capital, by: ch.id });
  };

  const SAGA_N = ['Cantar de %N', 'Gesta de %N', 'Romance de %N', 'Balada de %N', 'Saga de %N', 'Epopeya de %N'];
  const consOld = P.consequence;
  P.consequence = function (q) {
    if (q.k !== 'cantar') return consOld.call(this, q);
    const f = this.factions[q.f], ch = this.chars[q.by];
    if (!f || !f.alive || !ch) return;
    const n = this.rng.pick(SAGA_N).replace('%N', ch.name);
    if (!f.sagas) f.sagas = [];
    f.sagas.push({ n, ch: ch.id, y: this.year });
    ch.saga = n;
    const cap = this.cities[f.capital];
    this.log(1, 'cultura', ['Los bardos ', this.deF(f), this.rf(f), ` cantan el «${n}», que narra las hazañas de `, this.rp(ch), '.'],
      `Habían pasado ${this.year - ch.died} años desde su muerte, pero ${Math.round(ch.conq)} conquistas no se olvidan: en las tabernas de ${cap ? cap.name : 'la capital'} su nombre ya es leyenda.`);
  };

  // ───────────────────────── épocas
  P.addEpoch = function (f, n, y0, y1, why) {
    if (!f.epochs) f.epochs = [];
    const last = f.epochs[f.epochs.length - 1];
    if (last && last.n === n && y0 - last.y1 <= 30) { last.y1 = y1; return last; }
    const rep = f.epochs.filter(e => e.base === n).length;
    const base = n;
    if (rep) n += ' ' + ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][Math.min(8, rep - 1)];
    const e = { n, base, y0, y1, why };
    f.epochs.push(e);
    return e;
  };

  P.epochStep = function (f) {
    if (f.golden > 0 && f.goldenStart == null) { f.goldenStart = this.year; f.goldenRuler = f.ruler; }
    if (f.golden > 0) { const ru = this.chars[f.ruler]; if (ru) ru._golden = true; }
    if (f.golden === 0 && f.goldenStart != null) {
      const ru = this.chars[f.goldenRuler];
      let n = ru ? `El Siglo de Oro de ${this.charName(ru)}` : 'El Siglo de Oro';
      const lux = f.res.filter(i => PX.RES[i].lux >= 1.2);
      if (lux.length && this.rng.chance(0.4)) n = `El Siglo ${/^(Oro|Vino|Incienso)$/.test(PX.RES[lux[0]].n) ? 'del' : 'de la'} ${PX.RES[lux[0]].n}`;
      this.addEpoch(f, n, f.goldenStart, this.year, `Una edad de oro: prosperidad, artes y saber${ru ? ' bajo ' + ru.name : ''}.`);
      f.goldenStart = null;
    }
  };

  P.onWarEnd = function (war) {
    const dur = war.end - war.start;
    if (war.type === 'civil' && dur >= 4) {
      const f = this.factions[war.att[0]];
      if (f) this.addEpoch(f, 'La Gran Anarquía', war.start, war.end, `La ${war.name} desgarró el reino durante ${dur} años.`);
    }
    const winSide = war.winner === 'A' ? war.att : war.winner === 'D' ? war.def : null;
    if (winSide && war.captured >= 5 && war.type !== 'civil') {
      const f = this.factions[winSide[0]];
      if (f) this.addEpoch(f, 'La Edad de las Conquistas', war.start, war.end, `Victoria en la ${war.name}, con ${war.captured} ciudades tomadas.`);
    }
    if (war.winner && war.winner !== 'white' && war.captured >= 5) {
      const loser = this.factions[(war.winner === 'A' ? war.def : war.att)[0]];
      if (loser && loser.alive) this.addEpoch(loser, 'Los Años de la Derrota', war.start, war.end, `La ${war.name} terminó en derrota y en la pérdida de muchas ciudades.`);
    }
  };

  // ───────────────────────── paso anual
  P.sagaStep = function () {
    this.updateInventions();
    const y = this.year;
    for (const f of this.factions) {
      if (!f.alive) continue;
      this.epochStep(f);
      if ((y + f.id) % 5 === 0) this.legendStep(f);
      if ((y + f.id) % 3 === 0 && f.ruler >= 0) this.plotStep(f);
    }
    if (y % 10 === 0) this.feudStep();
  };

  // ───────────────────────── mitos de origen y panteones (generados al consultarlos)
  const DOMAINS = [['el cielo', 'del Cielo'], ['el mar', 'del Mar'], ['la guerra', 'de la Guerra'], ['la cosecha', 'de la Cosecha'], ['la muerte', 'de la Muerte'], ['el fuego', 'del Fuego'],
    ['los ríos', 'de los Ríos'], ['la caza', 'de la Caza'], ['la luna', 'de la Luna'], ['el sol', 'del Sol'], ['las tormentas', 'de las Tormentas'], ['el amor', 'del Amor'],
    ['la sabiduría', 'de la Sabiduría'], ['los caminos', 'de los Caminos'], ['la forja', 'de la Forja'], ['los sueños', 'de los Sueños']];
  P.pantheon = function (rel, store = true) {
    if (rel._pantheon) return rel._pantheon;
    const R = new PX.Rand(rel.id * 7919 + 17);
    const cul = this.cultures[rel.culture] || this.cultures[0];
    const L = cul.lang;
    const poly = has(rel.tenets, 'politeismo') || rel.folk;
    const gods = [];
    const main = { n: rel.deity, female: R.chance(0.4), dom: has(rel.tenets, 'culto_solar') ? DOMAINS[9] : has(rel.tenets, 'madre_tierra') ? DOMAINS[3] : R.pick(DOMAINS), main: true };
    if (has(rel.tenets, 'madre_tierra')) main.female = true;
    gods.push(main);
    if (poly) {
      const n = R.int(3, 5); const used = new Set([main.dom[0]]);
      for (let i = 0; i < n; i++) {
        const female = R.chance(0.5);
        let dom = R.pick(DOMAINS); let g = 0; while (used.has(dom[0]) && g++ < 10) dom = R.pick(DOMAINS);
        used.add(dom[0]);
        gods.push({ n: female ? PX.Lang.female(L, R) : PX.Lang.male(L, R), female, dom });
      }
    }
    if (has(rel.tenets, 'dualismo')) gods.push({ n: PX.Lang.male(L, R), female: false, dom: ['la oscuridad', 'de la Oscuridad'], foe: true });
    if (store) rel._pantheon = gods;
    return gods;
  };

  P.godTitle = function (g) { return (g.female ? 'Diosa ' : 'Dios ') + g.dom[1]; };

  P.mythOf = function (cul, store = true) {
    if (cul._myth) return cul._myth;
    const R = new PX.Rand(cul.id * 104729 + 3);
    const out = [];
    const L = cul.lang;
    const oc = this.cities[cul.origin];
    const coastal = oc ? oc.coastal : R.chance(0.5);
    const biome = oc ? this.w.biome[oc.i] : 5;
    const B = PX.B;
    const tr = cul.traditions;
    const rel = this.religions.find(r => r.culture === cul.id) || this.religions[0];
    const god = rel ? rel.deity : PX.Lang.male(L, R);
    const origin = biome === B.DESERT ? 'un desierto de arena infinita' : biome === B.FOREST || biome === B.JUNGLE ? 'un bosque sin fin, más antiguo que el tiempo' : biome === B.TAIGA || biome === B.TUNDRA || biome === B.SNOW ? 'un hielo eterno y silencioso' : coastal ? 'un océano oscuro y sin orillas' : 'una llanura gris donde nada crecía';
    const act = R.pick(['soñó con un mundo y despertó dentro de él', 'derramó una lágrima que se convirtió en el primer río', 'golpeó la piedra con su bastón y de ella brotó la vida', 'cantó durante mil años, y cada nota se volvió una montaña o un árbol', 'luchó contra la serpiente del caos y con su cuerpo hizo la tierra', 'sembró estrellas en el barro']);
    out.push([`Según los ${cul.name}, al principio solo existía ${origin}, hasta que ${god} ${act}.`]);
    const first = R.pick(['moldeó a los primeros hombres y mujeres con arcilla roja', 'talló a la primera pareja en dos ramas de un mismo árbol', 'hizo nacer a los primeros humanos de los huevos de un ave de fuego', 'dio aliento a dos estatuas de piedra que guardaban la entrada del mundo']);
    out.push([`Después, ${first}. A ellos les enseñó ${R.pick(['el uso del fuego', 'el nombre de todas las cosas', 'a escuchar al viento', 'a enterrar a sus muertos', 'a contar las estaciones'])}.`]);
    // héroe fundador: el primer soberano de su pueblo
    const ff = this.factions.find(f => f.culture === cul.id && f.rulers.length);
    const hero = ff ? this.chars[ff.rulers[0]] : null;
    if (hero) out.push(['Sus leyendas cuentan que ', this.rp(hero), ` ${R.pick(['recibió en sueños la orden de buscar una tierra nueva', 'fue amamantad' + (hero.female ? 'a' : 'o') + ' por una loba y criad' + (hero.female ? 'a' : 'o') + ' entre bestias', 'robó el secreto del fuego a los dioses', 'venció a un gigante que custodiaba el paso a estas tierras', 'siguió a un ave blanca durante cuarenta días'])} antes de guiar a su pueblo.`]);
    const dest = has(tr, 'navegantes') ? 'el mar es su destino y su tumba' : has(tr, 'guerreros') ? 'solo los caídos en combate se sientan a la mesa de los dioses' : has(tr, 'agricultores') ? 'la tierra devuelve con creces lo que se le entrega con esfuerzo' : has(tr, 'astronomos') ? 'el destino de cada persona está escrito en las estrellas' : has(tr, 'nomadas') ? 'quien se detiene demasiado tiempo en un lugar pierde el alma' : has(tr, 'mercaderes') ? 'la palabra dada vale más que el oro' : has(tr, 'pacifistas') ? 'derramar sangre ofende a la tierra' : 'los antepasados vigilan a sus descendientes';
    out.push([`Por eso creen que ${dest}.`]);
    const ends = R.pick(['el mundo acabará cuando el último río se seque', 'un día el sol se cansará y los dioses harán un mundo nuevo', 'la serpiente del caos despertará al final de los tiempos', 'cuando se olvide el último nombre de sus antepasados, el mundo se desvanecerá']);
    out.push([`Sus sabios enseñan que ${ends}.`]);
    if (store) cul._myth = out;
    return out;
  };
})();

// ───────────────────────── biografía y anales enriquecidos
(function () {
  'use strict';
  const P = PX.Sim.prototype;
  const bioOld = P.biography;
  P.biography = function (ch) {
    const out = bioOld.call(this, ch);
    const extra = [];
    const g = ch.female;
    if (ch.legend && ch.legend.length) {
      const L = ch.legend.map(l => `«${PX.LEGEND[l.k].n[g ? 1 : 0]}» (desde el ${PX.fmtYear(l.y)})`);
      extra.push([`En vida se ganó ${L.length > 1 ? 'los títulos de ' : 'el título de '}${L.join(' y ')}. `, PX.LEGEND[ch.legend[0].k].d]);
    }
    if (ch.invs && ch.invs.length) extra.push([`Su nombre quedó unido para siempre a ${ch.invs.map(k => PX.INV_BY[k].t).join(' y ')}, que inventó antes que nadie en el mundo.`]);
    if (ch.prophecy) extra.push([`Al subir al trono, ${ch.prophecy.seer} le profetizó: «${ch.prophecy.t}». `, ch.prophecy.ok == null ? 'Aún está por ver si se cumplirá.' : ch.prophecy.ok ? 'La profecía se cumplió.' : 'La profecía nunca se cumplió.']);
    if (this.feuds && ch.house >= 0) {
      const fd = this.feuds.filter(x => x.a === ch.house || x.b === ch.house).filter(x => x.y <= (ch.died ?? this.year) && (x.end == null || x.end >= ch.born));
      if (fd.length) {
        const other = fd.map(x => this.houses[x.a === ch.house ? x.b : x.a]);
        extra.push(['Vivió marcad' + (g ? 'a' : 'o') + ' por la enemistad de su casa con ', ...other.slice(0, 3).flatMap((h, i) => [i ? ' y ' : '', 'la ', this.rh(h)]), '.']);
      }
    }
    if (ch.saga) extra.push([`Los bardos cantan aún el «${ch.saga}».`]);
    out.splice(Math.max(0, out.length - 1), 0, ...extra);
    return out;
  };

  const annOld = P.annals;
  P.annals = function (f) {
    const out = annOld.call(this, f);
    const extra = [];
    if (f.writtenSince) extra.push([`Su historia escrita comienza en el ${PX.fmtYear(f.writtenSince)}; lo anterior solo se conoce por leyendas.`]);
    const mine = Object.keys(f.invs || {}).filter(k => f.invs[k].from === -1 && this.firstInv && this.firstInv[k] && this.firstInv[k].f === f.id);
    if (mine.length) extra.push([`Fue el primer pueblo del mundo en conocer ${mine.slice(0, 5).map(k => PX.INV_BY[k].t).join(', ')}${mine.length > 5 ? ' y otros inventos' : ''}.`]);
    if (f.code && f.code.n) extra.push([`Se rige por el ${f.code.n}, promulgado en el ${PX.fmtYear(f.code.y)}.`]);
    if (f.epochs && f.epochs.length) extra.push(['Sus cronistas dividen su historia en épocas: ', f.epochs.slice(-5).map(e => `${e.n} (${e.y0}–${e.y1})`).join(', '), '.']);
    out.splice(Math.max(1, out.length - 1), 0, ...extra);
    return out;
  };
})();
