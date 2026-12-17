// Fase 15–16 · semidioses. Muy de vez en cuando (o porque la mano del destino lo quiere) aparece alguien a quien
// los suyos adoran como a un dios. Cada uno trae una misión según su naturaleza: el de la guerra conquista, el profeta
// predica, el señor del mar domina las costas, el libertador rompe imperios y el sabio empuja a su pueblo hacia el
// futuro. No mueren de viejos ni de peste: cuando cumplen su obra (o se les acaba el tiempo) se marchan —al sol, a la
// montaña, al mar— y dejan detrás una reliquia, una fe que se parte en sectas, generales que se reparten su imperio
// y la promesa de que volverán. Pueden caer en la guerra como cualquier mortal.
(function () {
  'use strict';
  const P = PX.Sim.prototype, R = PX.Renderer.prototype, U = PX.UI.prototype, T = 8;
  const has = (a, k) => a && a.indexOf(k) >= 0;
  const alive = c => c && c.died == null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ORIG = [
    'Dicen que su madre l@ concibió de un rayo, una noche de tormenta.', 'Dicen que salió del mar siendo ya adult@, sin una sola cicatriz.',
    'Los pastores juran que a su paso florecen los almendros en invierno.', 'Cuentan que habló a los tres días de nacer, y que lo primero que dijo fue su propio nombre.',
    'Una estrella nueva brilló en el cielo la noche en que nació.', 'Sobrevivió a una caída que habría matado a cualquiera, y se levantó riendo.',
    'L@ encontraron de niñ@ dormid@ entre dos leones, que no l@ tocaron.', 'Su sombra, dicen, no siempre sigue a su cuerpo.',
  ];
  // ───────── las cinco naturalezas
  const AR = {
    guerra: {
      n: 'de la guerra', rol: ['Semidiós de la guerra', 'Semidiosa de la guerra'], mision: 'Conquistar el mundo conocido', ico: '⚔',
      feats: ['{n} vence en combate singular al campeón enemigo, delante de los dos ejércitos.', 'En {c}, {n} doma un caballo salvaje que había matado a doce jinetes.',
        '{n} cruza el río crecido al frente de sus tropas: el agua no le llega a las rodillas.', 'Dicen que en la última batalla las flechas se desviaban al acercarse a {n}.',
        '{n} pasa siete días en las murallas de {c} sin comer ni dormir, y no se le ve cansancio.', '{n} parte con un solo golpe el escudo de bronce del rey enemigo.'],
      leave: ['{n} entrega la espada a sus generales, monta su caballo y cabalga hacia el sol poniente. Nadie volvió a verl@.', 'Ya no quedaba nada que conquistar. «El mundo es vuestro», les dijo. «Yo tengo otro que ver.»', 'espada', 'La Espada de {n}'],
    },
    profeta: {
      n: 'profeta', rol: ['Profeta', 'Profetisa'], mision: 'Llevar su fe a muchas ciudades', ico: '✶',
      feats: ['{n} predica en la plaza de {c} y miles se convierten en un solo día.', 'En {c}, {n} devuelve la vista a un ciego. Sus fieles lo cuentan por todos los caminos.',
        '{n} ayuna cuarenta días en el desierto y vuelve hablando lenguas que nadie le enseñó.', 'Durante la sequía, {n} reza en {c} y llueve tres días seguidos.',
        '{n} camina entre los apestados de {c} sin enfermar, y los cura uno a uno.', 'Los soldados que iban a detener a {n} se quedan escuchándol@ hasta el amanecer.'],
      leave: ['{n} sube a la montaña a orar y no vuelve a bajar. En la cima solo encuentran su manto, todavía caliente.', 'Antes de subir dijo a sus discípulos: «No me busquéis. Volveré cuando haga falta».', 'reliquia', 'El Manto de {n}'],
    },
    mar: {
      n: 'del mar', rol: ['Señor del mar', 'Señora del mar'], mision: 'Dominar las costas', ico: '⚓',
      feats: ['{n} navega a través de la tormenta que hundió a toda la flota enemiga.', 'Los pescadores de {c} juran que los delfines siguen la nave de {n}.',
        '{n} descubre un paso entre los arrecifes que nadie había cruzado.', '{n} nada de una isla a otra en una sola noche.',
        'Cuando {n} levanta la mano, dicen en {c}, el viento cambia.', '{n} vuelve de alta mar con un barco cargado de oro y sin un solo tripulante perdido.'],
      leave: ['Una mañana de calma, {n} se adentra en el mar en una barca sin remos. Las olas no l@ devolvieron.', 'Desde la playa l@ vieron hacerse pequeñ@ en el horizonte, hasta que el mar l@ tapó.', 'reliquia', 'El Timón de {n}'],
    },
    libertador: {
      n: 'libertador', rol: ['Libertador', 'Libertadora'], mision: 'Romper el imperio que oprime a los suyos', ico: '⛓',
      feats: ['{n} rompe con sus manos las cadenas de los esclavos de {c}.', 'Los soldados enviados a arrestar a {n} se pasan a su bando.',
        '{n} quema en la plaza de {c} los libros de deudas de los campesinos.', '{n} entra en {c} sin un solo soldado y la ciudad le abre las puertas.',
        'En {c}, {n} reparte entre los pobres las tierras del gobernador.', '{n} escapa de la prisión imperial; los guardias juran que las puertas se abrieron solas.'],
      leave: ['{n} rechaza la corona, deja la espada en el altar y vuelve a arar su campo. Al año siguiente ya nadie sabe dónde está.', '«Os hice libres para que os gobernéis vosotros, no para que os gobierne yo.»', 'reliquia', 'El Arado de {n}'],
    },
    sabio: {
      n: 'sabio', rol: ['Sabio divino', 'Sabia divina'], mision: 'Llevar a su pueblo a una nueva era', ico: '☉',
      feats: ['{n} predice un eclipse al día y a la hora. Los astrólogos de la corte se quedan sin trabajo.', 'En {c}, {n} construye una máquina que saca agua de los pozos sin esfuerzo.',
        '{n} cura la fiebre de {c} con un remedio que nadie conocía.', '{n} dicta en una sola noche un libro que los sabios tardarán siglos en entender.',
        '{n} mide la tierra con un palo y una sombra, y dice su tamaño. Nadie le cree.', 'Los mejores sabios del mundo viajan a {c} para escuchar a {n}.'],
      leave: ['{n} se encierra en su torre. Cuando por fin echan la puerta abajo, solo encuentran sus escritos y una ventana abierta a las estrellas.', 'En la última página había escrito: «Lo demás tendréis que descubrirlo solos».', 'libro', 'Los Escritos de {n}'],
    },
  };
  PX.DEMI = AR;
  const EPI = { guerra: ['el Invencible', 'la Invencible'], profeta: ['el Iluminado', 'la Iluminada'], mar: ['el Navegante', 'la Navegante'], libertador: ['el Libertador', 'la Libertadora'], sabio: ['el Sabio', 'la Sabia'] };
  const epi = ch => { if (ch.demigod && EPI[ch.demigod.arq]) ch.epithet = EPI[ch.demigod.arq][ch.female ? 1 : 0]; };
  const fill = (t, ch, c) => t.replace(/\{n\}/g, ch.name).replace(/\{c\}/g, c ? c.name : 'la ciudad').replace(/@/g, ch.female ? 'a' : 'o');
  const coastal = (s, c) => { const w = s.w, W = w.W; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const x = c.x + dx, y = c.y + dy; if (x >= 0 && y >= 0 && x < W && y < w.H && w.elev[y * W + x] < w.SL) return true; } return false; };
  const onIsle = (s, c) => { const g = s.geoOf && s.geoOf.isl ? s.geoOf.isl[c.i] : -1; return g >= 0 && s.geo[g] && s.geo[g].k === 'isla'; };
  const ruled = (s, ch) => (ch.rulerOf >= 0 && ch.reignEnd == null && s.factions[ch.rulerOf] && s.factions[ch.rulerOf].alive ? s.factions[ch.rulerOf] : null);

  P.pickArq = function (c) {
    const r = this.rng, f = this.factions[c.faction];
    const opp = f && (f.overlord >= 0 || (c.culture !== f.culture && f.cities.length >= 6));
    return r.weighted(Object.keys(AR), k => ({ guerra: 3, profeta: 3, sabio: f && f.era >= 2 ? 1.5 : 0.3, mar: coastal(this, c) ? 4 : 0, libertador: opp ? 2.5 : 0.2 })[k]);
  };

  P.spawnDemigod = function (c, by, arq) {
    const r = this.rng, f = this.factions[c.faction], cul = this.cultures[c.culture];
    if (!f || !f.alive) return null;
    arq = arq || this.pickArq(c);
    const A = AR[arq];
    // ¿es el regreso de uno que se fue?
    const rel0 = this.religions[c.religion], back = rel0 && rel0.awaits != null && this.chars[rel0.awaits] && !alive(this.chars[rel0.awaits]) && r.chance(by === 'azar' ? 0.7 : 0.4) ? this.chars[rel0.awaits] : null;
    const fem = back ? back.female : r.chance(0.3);
    const boost = { guerra: 'mar', profeta: 'lea', mar: 'mar', libertador: 'dip', sabio: 'ste' }[arq];
    const ch = this.newChar({ f, female: fem, born: this.year - r.int(18, 26), culture: cul, city: c, traits: arq === 'guerra' ? ['valiente', 'estratega'] : arq === 'sabio' ? ['genio', 'sabio'] : arq === 'profeta' ? ['carismatico', 'piadoso'] : ['carismatico', 'valiente'], boost });
    for (const k of ['mar', 'dip', 'ste', 'lea']) ch[k] = Math.max(ch[k], k === boost ? 28 : 18);
    ch.role = A.rol[fem ? 1 : 0];
    ch.fame = (ch.fame || 0) + 6;
    const legend = fill(r.pick(ORIG), ch, c);
    ch.demigod = { y: this.year, city: c.id, followers: r.int(40, 200), phase: 'fieles', rise: this.year + r.int(3, 8), by: by || 'azar', arq, feats: [], nextFeat: this.year + r.int(2, 6), dl: this.year + r.int(50, 80) };
    if (back) { ch.demigod.returnOf = back.id; rel0.returned = ch.id; }
    ch.deeds.push(`Apareció en ${c.name} en el año ${this.year}. ${legend}`);
    (this.demigods || (this.demigods = [])).push(ch.id);
    const isl = onIsle(this, c);
    const e = this.log(3, 'religion', back
      ? ['En ', this.rc(c), ' aparece ', this.rp(ch), '. Los fieles de ', this.relArt(rel0), this.rr(rel0), ' gritan por las calles: es ', this.rp(back), ', que ha vuelto como prometió.']
      : ['En ', this.rc(c), isl ? ', en la isla,' : '', ' aparece ', this.rp(ch), `, a quien sus fieles llaman ${fem ? 'hija' : 'hijo'} de los dioses: ${A.rol[fem ? 1 : 0].toLowerCase()}.`], back ? `Tiene su misma mirada, dicen, y recuerda cosas que solo ${back.name} podía saber.` : legend);
    e.great = true; e.dios = true;
    this.rareExposure?.('demigod', !by || by === 'azar' ? 'natural' : 'directed');
    this.mythSupernatural?.('demigod', ch.id, c, e, [{ k: 'p', id: ch.id }], 'spawnDemigod', [], { variant: arq, origin: by || 'azar', claimedReturnOf: back?.id });
    return ch;
  };

  // ───────── la misión: cuánto lleva y cuánto le falta
  P.demiGoal = function (ch) {
    const D = ch.demigod, f = ruled(this, ch);
    switch (D.arq) {
      case 'guerra': return { cur: f ? f.cities.length : 0, max: D.goalN || 99, t: 'ciudades bajo su mando' };
      case 'profeta': { let n = 0; if (D.rel != null) for (const c of this.cities) if (c.alive && c.religion === D.rel) n++; return { cur: n, max: D.goalN || 30, t: 'ciudades con su fe' }; }
      case 'mar': { let n = 0; if (f) for (const id of f.cities) if (coastal(this, this.cities[id])) n++; return { cur: n, max: D.goalN || 12, t: 'puertos bajo su mando' }; }
      case 'libertador': { const o = this.factions[D.foe]; const gone = !o || !o.alive ? D.foeN || 1 : Math.max(0, (D.foeN || o.cities.length) - o.cities.length); return { cur: gone, max: Math.max(2, Math.min(10, Math.ceil((D.foeN || 4) * 0.3))), t: o ? `ciudades arrancadas a ${o.name}` : 'ciudades liberadas' }; }
      case 'sabio': { const g = f || this.factions[(this.cities[D.city] || {}).faction]; return { cur: g ? g.era : 0, max: D.goalEra || 99, t: 'era de su pueblo', era: true }; }
    }
    return { cur: 0, max: 1, t: '' };
  };

  // se alza: una fe nueva y, según su naturaleza, una ciudad, un dominio o un trono
  P.demiRise = function (ch, c) {
    const r = this.rng, y = this.year, D = ch.demigod, parent = this.factions[c.faction];
    if (D.rel == null) {
      const rel = this.newReligion({ culture: this.cultures[c.culture], founder: ch, city: c, parent: this.religions[c.religion] && !this.religions[c.religion].folk ? this.religions[c.religion] : null });
      c.religion = rel.id; for (const o of this.citiesNear(c, 8)) if (r.chance(0.5)) o.religion = rel.id;
      D.rel = rel.id; rel.god = ch.id;
      this.log(3, 'religion', ['Nace ', this.relArt(rel), this.rr(rel), ': ', String(D.followers), ' fieles adoran a ', this.rp(ch), ' en ', this.rc(c), '.']);
      if (D.arq === 'profeta' && this.newArtifact) { this._artQuiet = true; this.newArtifact('libro', `El Libro de ${ch.name}`, parent, ch, `Las palabras de ${ch.name}, escritas por sus discípulos.`, 'Dicen que quien lo lee entero no vuelve a tener miedo.', c, rel); this._artQuiet = false; }
    }
    // la naturaleza decide si quiere un trono
    if (D.arq === 'profeta' || D.arq === 'sabio') { D.phase = 'predica'; this.demiInitGoal(ch); return; }
    if (parent.ruler === ch.id) { D.phase = 'reina'; this.demiInitGoal(ch); return; }
    // el libertador de un vasallo: se pone al frente y rompe las cadenas
    if (D.arq === 'libertador' && parent.overlord >= 0 && this.factions[parent.overlord] && this.factions[parent.overlord].alive) {
      const O = this.factions[parent.overlord];
      this.demiTake(ch, parent, c);
      parent.overlord = -1; parent.subj = null; D.foe = O.id; D.foeN = O.cities.length;
      this.log(3, 'guerra', [this.rp(ch), ' rompe las cadenas: ', this.art(parent), this.rf(parent), ' deja de obedecer a ', this.art(O), this.rf(O), '.'], 'Los recaudadores del imperio fueron devueltos a casa desnudos y montados al revés en un burro.').great = true;
      this.startWar([O], [parent], 'independencia', { cause: { k: 'divino', why: `${O.name} no iba a dejar marchar a un vasallo por culpa de un iluminado.` } });
      D.phase = 'reina'; this.demiInitGoal(ch); return;
    }
    if (parent.cities.length <= 1 || c.id === parent.capital) { this.demiTake(ch, parent, c); D.phase = 'reina'; if (D.arq === 'libertador') this.demiFoe(ch); this.demiInitGoal(ch); return; }
    // sus fieles le entregan las ciudades vecinas
    const grab = [c].concat(this.citiesNear(c, 9).filter(o => o.alive && o.faction === parent.id && o.id !== parent.capital).slice(0, 2 + Math.floor(D.followers / 250)));
    if (grab.length >= parent.cities.length) grab.length = Math.max(1, parent.cities.length - 1);
    const nf = this.spawnState(parent, grab, 'divino', { leader: ch, how: 'aclamacion', baseName: c.name, religion: D.rel, origin: 'divino', seat: c });
    nf.religion = D.rel; nf.mil = Math.max(nf.mil, parent.mil);
    D.phase = 'reina'; if (D.arq === 'libertador') { D.foe = parent.id; D.foeN = parent.cities.length + grab.length; }
    this.log(3, 'guerra', [this.rp(ch), ' se alza contra ', this.art(parent), this.rf(parent), ' con sus fieles y proclama ', this.art(nf), this.rf(nf), '.'], `${parent.name} envió soldados a detenerl${ch.female ? 'a' : 'o'}, y los soldados se arrodillaron.`).great = true;
    this.startWar([parent], [nf], 'independencia', { cause: { k: 'divino', why: `${parent.name} no podía tolerar a un dios vivo dentro de sus fronteras.` } });
    const w = this.wars[this.wars.length - 1]; if (w && w.active) w.exA = (w.exA || 0) + 0.35; // nadie quiere luchar contra un dios
    this.demiInitGoal(ch);
  };
  P.demiTake = function (ch, f, c) {
    const y = this.year, D = ch.demigod;
    const old = this.chars[f.ruler]; if (old && old.reignEnd == null && old !== ch) { old.reignEnd = y; old.deeds.push(`Entregó el poder a ${ch.name} (año ${y}).`); }
    ch.how = 'aclamacion'; this.changeGov(f, 'divino', 'event', `Nadie se atrevió a oponerse a ${ch.name}.`); this.setRuler(f, ch, true);
    if (D.rel != null) f.religion = D.rel;
    const e = this.log(3, 'politica', [this.rp(ch), ' entra en palacio rodead', ch.female ? 'a' : 'o', ' de sus fieles: ', this.art(f), this.rf(f), ' se arrodilla ante su dios vivo.'], 'Los guardias abrieron las puertas sin que nadie se lo ordenara.');
    e.great = true; e.dios = true;
  };
  // el libertador elige al imperio que oprime a los suyos
  P.demiFoe = function (ch) {
    const f = ruled(this, ch); if (!f) return;
    const D = ch.demigod;
    const big = f.neighbors.map(i => this.factions[i]).filter(g => g && g.alive && g.cities.length >= f.cities.length * 2).sort((a, b) => b.cities.length - a.cities.length)[0]
      || f.neighbors.map(i => this.factions[i]).filter(g => g && g.alive).sort((a, b) => b.cities.length - a.cities.length)[0];
    if (big) { D.foe = big.id; D.foeN = big.cities.length; }
  };
  P.demiInitGoal = function (ch) {
    const r = this.rng, D = ch.demigod, f = ruled(this, ch);
    if (D.arq === 'guerra') D.goalN = (f ? f.cities.length : 1) + r.int(8, 15);
    else if (D.arq === 'profeta') D.goalN = r.int(30, 55);
    else if (D.arq === 'mar') { let n = 0; if (f) for (const id of f.cities) if (coastal(this, this.cities[id])) n++; D.goalN = n + r.int(6, 12); }
    else if (D.arq === 'sabio') { const g = this.factions[(this.cities[D.city] || {}).faction]; D.goalEra = (g ? g.era : 1) + 1; }
    else if (D.arq === 'libertador' && D.foe == null) this.demiFoe(ch);
  };

  // ───────── cada año
  P.demigodStep = function () {
    const r = this.rng, y = this.year;
    for (const id of this.demigods || []) {
      const ch = this.chars[id]; if (!alive(ch) || !ch.demigod) continue;
      const D = ch.demigod;
      if (!D.arq) { D.arq = this.pickArq(this.cities[D.city] && this.cities[D.city].alive ? this.cities[D.city] : this.cities.find(c => c.alive)); D.feats = []; D.nextFeat = y + 3; D.dl = Math.max(y + 20, D.y + 70); if (D.phase === 'reina') this.demiInitGoal(ch); }
      let f = ruled(this, ch);
      let c = this.cities[f ? f.capital : D.city];
      if (!c || !c.alive) { // su ciudad ya no existe: se va a la más cercana
        const any = this.cities.filter(k => k.alive); if (!any.length) continue;
        const o = this.cities[D.city] || any[0]; c = any.reduce((a, b) => (Math.hypot(b.x - o.x, b.y - o.y) < Math.hypot(a.x - o.x, a.y - o.y) ? b : a)); D.city = c.id;
      }
      D.followers = Math.round(Math.min(5e6, D.followers * r.range(1.05, 1.18)));
      // hazañas
      if (y >= (D.nextFeat || 0)) {
        D.nextFeat = y + r.int(7, 15);
        const pool = AR[D.arq].feats.filter(x => !D.feats.some(q => q.t === fill(x, ch, c)));
        const t = fill(r.pick(pool.length ? pool : AR[D.arq].feats), ch, c);
        D.feats.push({ y, t }); D.followers = Math.round(D.followers * 1.25); c.stability = Math.min(1, c.stability + 0.15); ch.fame = (ch.fame || 0) + 1;
        const e = this.log(2, 'religion', [AR[D.arq].ico + ' ', ...t.split(ch.name).flatMap((part, i, arr) => (i < arr.length - 1 ? [part, this.rp(ch)] : [part])).filter(x => x !== '')]);
        e.why = 'Una hazaña más para la leyenda.';
      }
      // se alza
      if (D.phase === 'fieles') { if (y >= D.rise) this.demiRise(ch, c); continue; }
      f = ruled(this, ch);
      // ¿ha cumplido su misión? ¿se le acabó el tiempo?
      const G = this.demiGoal(ch);
      if (G.cur >= G.max) { this.demiLeave(ch, true); continue; }
      if (y >= D.dl) { this.demiLeave(ch, false); continue; }
      // cae como un mortal si su reino se le deshace entre las manos
      if (f) { D.peak = Math.max(D.peak || 0, f.cities.length); if (D.peak >= 4 && f.cities.length < D.peak * 0.4 && f.wars && r.chance(0.25)) { this.kill(ch, 'batalla'); continue; } }
      // ── lo que hace cada uno
      if (D.arq === 'profeta' || D.arq === 'sabio') {
        const host = this.factions[c.faction], ru = host && this.chars[host.ruler];
        if (D.arq === 'profeta' && D.rel != null) {
          // misiones: su fe salta de ciudad en ciudad, también al otro lado de las fronteras
          const faith = this.cities.filter(k => k.alive && k.religion === D.rel);
          for (let n = r.int(1, 2); n > 0 && faith.length; n--) {
            const from = r.pick(faith), near = this.citiesNear(from, 14).filter(k => k.alive && k.religion !== D.rel);
            if (near.length) { const k = r.pick(near); if (r.chance(k.culture === c.culture ? 0.7 : 0.4)) k.religion = D.rel; }
          }
          // el rey se convierte… o persigue
          if (host && ru && host.religion !== D.rel) {
            if (r.chance(0.05)) { host.religion = D.rel; this.log(3, 'religion', [this.rp(ru), ', soberan' + (ru.female ? 'a' : 'o') + ' de ', this.art(host), this.rf(host), ', se arrodilla ante ', this.rp(ch), ' y abraza ', this.rr(this.religions[D.rel]), '.'], 'Desde ese día la fe del profeta fue la fe del reino.').great = true; }
            else if ((has(ru.traits, 'zelote') || has(ru.traits, 'cruel') || has(ru.traits, 'paranoico')) && r.chance(0.12)) {
              this.log(3, 'religion', [this.rp(ru), ' manda prender a ', this.rp(ch), ': sus fieles se levantan en armas.'], 'Iban a quemarl' + (ch.female ? 'a' : 'o') + ' en la plaza. La plaza entera se puso delante.').great = true;
              // se alza como si fuera de la guerra, pero sigue siendo profeta
              const gN = D.goalN; D.forced = true; D.arq = 'guerra'; this.demiRise(ch, c); D.arq = 'profeta'; D.goalN = gN; if (D.phase !== 'reina') D.phase = 'predica';
            }
          }
        }
        if (D.arq === 'sabio' && host) {
          host.tp *= 1.012;
          if (host.ruler !== ch.id && ru && r.chance(0.02) && host.cities.length <= 10) {
            this.demiTake(ch, host, this.cities[host.capital] || c); this.log(2, 'politica', [this.art(host), this.rf(host), ' ofrece la corona a ', this.rp(ch), '.'], '«Que gobierne el que más sabe», dijeron los ancianos.');
          }
        }
        if (!f) continue;
      }
      if (!f) continue;
      // conquistas
      const atWar = f.wars > 0;
      if (D.arq === 'guerra' && !atWar && r.chance(0.4)) {
        const tg = f.neighbors.map(i => this.factions[i]).filter(g => g && g.alive && g.overlord !== f.id).sort((a, b) => a.mil - b.mil)[0];
        if (tg) this.demiWar(ch, f, tg, 'santa', r.pick(['«Que vengan. Yo no puedo morir.»', '«Os prometí tierras. Ahí las tenéis.»', '«Los dioses no negocian.»', '«Mañana dormiremos en sus palacios.»']));
      } else if (D.arq === 'mar' && !atWar && r.chance(0.3)) {
        const cand = this.factions.filter(g => g.alive && g !== f && g.overlord !== f.id && this.cities[g.capital] && coastal(this, this.cities[g.capital]) && Math.hypot(this.cities[g.capital].x - c.x, this.cities[g.capital].y - c.y) < 45);
        const tg = cand.sort((a, b) => a.mil - b.mil)[0];
        if (tg) this.demiWar(ch, f, tg, 'conquista', r.pick(['«El mar es un camino, no una frontera.»', '«Izad las velas.»', '«Todo lo que toque el agua salada es mío.»']));
      } else if (D.arq === 'libertador') {
        const O = this.factions[D.foe];
        if (O && O.alive) {
          if (!atWar && r.chance(0.3)) this.demiWar(ch, f, O, 'independencia', r.pick(['«Ningún pueblo nació para servir a otro.»', '«Romped las cadenas: yo iré delante.»']));
          // sus agitadores sublevan las provincias del imperio
          const prov = O.cities.map(i => this.cities[i]).filter(k => k && k.id !== O.capital && k.culture !== O.culture);
          if (prov.length) {
            const k = r.pick(prov); k.stability = Math.max(0, k.stability - 0.25);
            if (k.stability < 0.25 && r.chance(0.35) && Math.hypot(k.x - c.x, k.y - c.y) < 30) {
              this.transferCity(k, f, true); this.territoryDirty = true;
              this.log(2, 'politica', [this.rc(k), ' se subleva contra ', this.art(O), this.rf(O), ' y se une a ', this.rp(ch), '.'], 'Los agitadores llevaban meses recorriendo los mercados.');
            }
          }
        }
      }
      if (D.rel != null && r.chance(0.3)) for (const id2 of f.cities) { const k = this.cities[id2]; if (k && r.chance(0.3)) k.religion = D.rel; }
    }
    // dos dioses vecinos no caben en el mismo mundo
    const gods = (this.demigods || []).map(id => this.chars[id]).filter(ch => alive(ch) && ch.demigod && ch.demigod.phase === 'reina' && ruled(this, ch));
    for (let i = 0; i < gods.length; i++) for (let j = i + 1; j < gods.length; j++) {
      const A = ruled(this, gods[i]), B = ruled(this, gods[j]);
      if (A && B && A !== B && has(A.neighbors, B.id) && !this.wars.some(w => w.active && (has(w.att, A.id) && has(w.def, B.id) || has(w.att, B.id) && has(w.def, A.id))) && r.chance(0.15)) {
        this.startWar([A], [B], 'santa', { cause: { k: 'divino', why: 'Dos dioses vivos, una sola frontera.' } });
        const e = this.log(3, 'guerra', ['La guerra de los dioses: ', this.rp(gods[i]), ' y ', this.rp(gods[j]), ' lanzan a sus fieles el uno contra el otro.'], 'Los sacerdotes de los dos bandos anunciaron que solo uno de ellos era verdadero.');
        e.great = true; e.dios = true;
      }
    }
    // falsos mesías: los que esperan un regreso se dejan engañar a veces
    if (y % 3 === 0) for (const rel of this.religions) {
      if (!rel.alive || rel.awaits == null || rel.returned != null || y - (rel.awaitY || 0) > 350 || (rel.fakes || 0) >= 3 || !r.chance(0.01)) continue;
      rel.fakes = (rel.fakes || 0) + 1;
      const god = this.chars[rel.awaits]; if (!god) continue;
      const cs = this.cities.filter(k => k.alive && k.religion === rel.id); if (!cs.length) continue;
      const c = r.pick(cs), f = this.factions[c.faction];
      const fake = this.newChar({ f, female: god.female, born: y - r.int(25, 40), culture: this.cultures[c.culture], city: c, traits: [r.pick(['carismatico', 'loco', 'ambicioso'])], boost: 'lea' });
      fake.role = god.female ? 'Falsa mesías' : 'Falso mesías';
      fake.deeds.push(`Se proclamó ${god.name} vuelto a la vida (año ${y}).`);
      if (r.chance(0.55)) { this.log(2, 'religion', ['En ', this.rc(c), ', ', this.rp(fake), ' dice ser ', this.rp(god), ', que ha vuelto. Le siguen miles… hasta que lo prenden.'], 'Murió jurando que resucitaría. No resucitó.'); this.kill(fake, 'ejecutado'); }
      else { this.log(2, 'religion', ['En ', this.rc(c), ', ', this.rp(fake), ' dice ser ', this.rp(god), ', que ha vuelto. Los sacerdotes lo niegan, pero sus seguidores no dejan de crecer.']); if (this.newSect) { const S = this.newSect(rel, c, 'hereje', fake); if (S) S.name = `Los que siguen a ${fake.name}`; } c.stability = Math.max(0, c.stability - 0.2); }
    }
    // aparición natural, muy rara
    const living = (this.demigods || []).filter(id => alive(this.chars[id])).length;
    if (this.maxEra >= 1 && this.maxEra <= 7 && living < 2) this.rareExposure?.('demigod', 'gate');
    if (this.maxEra >= 1 && this.maxEra <= 7 && living < 2 && r.chance(1 / 1300)) {
      this.rareExposure?.('demigod', 'rollHit');
      const cs = this.cities.filter(c => c.alive && c.level >= 1);
      const c = r.weighted(cs, c => (1.3 - c.stability) * (onIsle(this, c) ? 3 : 1) * (this.religions[c.religion] && this.religions[c.religion].awaits != null ? 3 : 1));
      if (c) this.spawnDemigod(c, 'azar');
    }
  };
  P.demiWar = function (ch, f, tg, type, quote) {
    this.startWar([f], [tg], type, { cause: { k: 'divino', why: `${ch.name} les había prometido el mundo entero.` } });
    this.log(2, 'guerra', [this.rp(ch), ' marcha contra ', this.art(tg), this.rf(tg), ' al frente de sus fieles.'], quote);
  };

  // ───────── se marcha: reliquia, fe partida, herederos que se pelean
  P.demiLeave = function (ch, done) {
    const r = this.rng, y = this.year, D = ch.demigod, A = AR[D.arq];
    const f = ruled(this, ch);
    const c = this.cities[f ? f.capital : D.city] && this.cities[f ? f.capital : D.city].alive ? this.cities[f ? f.capital : D.city] : this.cities[D.city];
    D.gone = D.arq; D.goneY = y; D.done = !!done;
    const t = fill(A.leave[0], ch, c);
    const why = done ? fill(A.leave[1], ch, c) : `No llegó a cumplir su obra (${A.mision.toLowerCase()}). Sus fieles discuten todavía si fue un castigo o una promesa.`;
    const e = this.log(3, 'religion', t.split(ch.name).flatMap((part, i, arr) => (i < arr.length - 1 ? [part, this.rp(ch)] : [part])).filter(x => x !== ''), why);
    e.great = true; e.dios = true;
    ch.deeds.push(`${done ? 'Cumplida su misión, partió' : 'Partió sin cumplir su misión'} en el año ${y}.`);
    // la reliquia
    if (this.newArtifact && c && c.alive) { this._artQuiet = true; const a = this.newArtifact(A.leave[2], fill(A.leave[3], ch, c), this.factions[c.faction], ch, `Lo que dejó ${ch.name} al marcharse.`, 'Sus fieles peregrinan para verla y tocarla.', c, this.religions[D.rel]); this._artQuiet = false; if (a) a.relicOf = ch.id; }
    // la promesa del regreso
    const rel = this.religions[D.rel];
    if (rel) { rel.awaits = ch.id; rel.awaitY = y; rel.returned = null; }
    // se va (para el juego, como una muerte)
    epi(ch); this._divineDeath = true; this.kill(ch, 'partida'); this._divineDeath = false;
    // la fe se parte en corrientes
    if (rel && this.newSect) {
      const cs = this.cities.filter(k => k.alive && k.religion === rel.id);
      const kinds = r.shuffle(['milenaristas', 'hereje', 'mistica']).slice(0, cs.length >= 12 ? 3 : cs.length >= 4 ? 2 : 1);
      for (const k of kinds) { const cc = r.pick(cs); if (!cc) break; const S = this.newSect(rel, cc, k); if (S && k === 'milenaristas') S.name = `Los que esperan a ${ch.name}`; if (S && k === 'hereje') S.name = `Los verdaderos discípulos de ${ch.name}`; }
    }
    // los generales se reparten su imperio
    if (f && f.alive && D.arq !== 'libertador' && f.cities.length >= 8) this.diadochi(f, ch);
    else if (f && f.alive && D.arq === 'libertador' && f.cities.length >= 2) { this.changeGov(f, 'republica', 'event', `${ch.name} se negó a reinar: dejó a su pueblo una república.`); this.electLeader(f); }
  };

  P.diadochi = function (f, god) {
    const r = this.rng, cs = f.cities.map(id => this.cities[id]).filter(Boolean);
    const K = cs.length >= 24 ? 4 : cs.length >= 14 ? 3 : 2;
    const seeds = [this.cities[f.capital] || cs[0]];
    while (seeds.length < K) seeds.push(cs.reduce((a, b) => (Math.min(...seeds.map(s => Math.hypot(b.x - s.x, b.y - s.y))) > Math.min(...seeds.map(s => Math.hypot(a.x - s.x, a.y - s.y))) ? b : a)));
    const groups = seeds.map(() => []);
    for (const c of cs) { let bi = 0, bd = 1e9; seeds.forEach((s, i) => { const d = Math.hypot(c.x - s.x, c.y - s.y); if (d < bd) { bd = d; bi = i; } }); groups[bi].push(c); }
    const gens = (f.generals || []).map(id => this.chars[id]).filter(g => alive(g) && g.rulerOf < 0 && g.id !== f.ruler);
    const born = [];
    for (let i = 1; i < K; i++) {
      const g = groups[i]; if (g.length < 2) continue;
      const lead = gens.shift();
      if (lead) { lead.court = -1; f.generals = (f.generals || []).filter(id => id !== lead.id); }
      const nf = this.spawnState(f, g, g.length >= 8 ? 'imperio' : 'reino', { leader: lead, how: 'usurpacion', origin: 'diadocos', baseName: seeds[i].name, seat: seeds[i], traits: ['ambicioso', 'estratega'] });
      nf.mil = f.mil * g.length / Math.max(1, cs.length) * 1.2;
      born.push(nf);
    }
    if (!f.alive) return;
    this.changeGov(f, f.cities.length >= 10 ? 'imperio' : 'reino', 'event', `Muerto el dios, alguien tenía que reinar.`);
    if (!born.length) return;
    const list = []; born.forEach((nf, i) => { if (i) list.push(i === born.length - 1 ? ' y ' : ', '); list.push(this.art(nf), this.rf(nf)); });
    const e = this.log(3, 'politica', ['Sin ', this.rp(god), ', sus generales se reparten ', this.art(f), this.rf(f), born.length === 1 ? ': nace ' : ': nacen ', ...list, '.'], 'Ninguno era digno de su herencia, y cada uno creía serlo.');
    e.great = true; e.dios = true;
    if (r.chance(0.65)) {
      const a = r.pick(born), b = r.chance(0.5) ? f : r.pick(born.filter(x => x !== a).concat([f]));
      if (a && b && a !== b) this.startWar([a], [b], 'reclamo', { cause: { k: 'diadocos', why: `Cada uno se decía el verdadero heredero de ${god.name}.` } });
    }
  };

  // no muere de enfermedad ni de vejez, solo en la guerra (o a manos de alguien)
  const _kill = P.kill;
  P.kill = function (ch, cause) {
    if (ch && ch.demigod && ch.died == null && !this._divineDeath && (cause === 'natural' || cause === 'plaga' || ((cause === 'asesinato' || cause === 'ejecutado') && this.rng.chance(0.75)))) {
      if (cause === 'asesinato' || cause === 'ejecutado') this.log(2, 'religion', ['Intentan matar a ', this.rp(ch), ', pero ', ch.female ? 'ella' : 'él', ch.female ? ' sale ilesa' : ' sale ileso', '. Sus fieles lo llaman milagro.']);
      return;
    }
    const was = ch && ch.demigod && ch.died == null;
    if (was) epi(ch);
    const res = _kill.call(this, ch, cause);
    if (was && ch.died != null) {
      const D = ch.demigod;
      if (!D.gone && !D.ascended) {
        const e = this.log(3, 'religion', ['Muere ', this.rp(ch), cause === 'batalla' ? ' en el campo de batalla, como un mortal. Sus fieles no lo creen: dicen que volverá.' : cause === 'asesinato' ? ', asesinad' + (ch.female ? 'a' : 'o') + '. Sus fieles no lo creen: dicen que volverá.' : '. Sus fieles dicen que volverá.'], `Sus seguidores eran ya ${D.followers}. Lo que había sido un ejército se convirtió en una iglesia.`);
        e.great = true; e.dios = true;
        const rel = this.religions[D.rel]; if (rel) { rel.awaits = ch.id; rel.awaitY = this.year; rel.returned = null; }
      }
      const rel = this.religions[D.rel];
      const c = this.cities[D.city];
      if (rel && c && c.alive && this.newSect) this.newSect(rel, c, 'culto', ch);
    }
    return res;
  };
  // si su Estado cae, el semidiós cae con él
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    this.demigodStep();
    for (const id of this.demigods || []) {
      const ch = this.chars[id]; if (!alive(ch) || !ch.demigod || ch.demigod.phase !== 'reina') continue;
      const f = this.factions[ch.rulerOf];
      if (!f || !f.alive || ch.reignEnd != null) this.kill(ch, 'batalla');
    }
  };

  // ═════════ interfaz: la ficha del semidiós, la promesa en la ficha de la fe, el aura en el mapa
  const PH = { fieles: 'Reuniendo fieles', predica: 'Predicando', reina: 'Reinando' };
  const _pChar = U.pChar;
  U.pChar = function (ch) {
    const h = _pChar.call(this, ch);
    if (!ch || !ch.demigod) return h;
    const s = this.sim, D = ch.demigod, A = AR[D.arq] || AR.guerra;
    let b = `<h3>${A.ico} ${esc(A.rol[ch.female ? 1 : 0].toUpperCase())}</h3>`;
    if (D.gone) b += `<div class="why">${D.done ? 'Cumplió su misión' : 'Se marchó sin cumplir su misión'} y partió en el año ${D.goneY}. Sus fieles esperan su regreso.</div>`;
    else if (!alive(ch)) b += `<div class="why">Cayó en el año ${ch.died}. Sus fieles esperan su regreso.</div>`;
    const back = s.chars[D.returnOf]; if (back) b += `<div class="row"><span class="muted">Sus fieles creen que es</span>&nbsp;${this.lp(back)}</div>`;
    b += `<div class="row"><span class="muted grow">Misión</span><b>${esc(A.mision)}</b></div>`;
    if (alive(ch) && D.phase !== 'fieles') {
      const G = s.demiGoal(ch), pc = Math.max(0, Math.min(1, G.era ? (G.cur >= G.max ? 1 : 0.5) : G.cur / G.max));
      b += `<div class="row"><span class="muted grow">${esc(G.t)}</span><b>${G.era ? `era ${G.cur} → ${G.max}` : `${G.cur} / ${G.max}`}</b></div><div class="demi-bar"><i style="width:${Math.round(pc * 100)}%"></i></div>`;
    }
    b += `<div class="row"><span class="muted grow">Estado</span><b>${alive(ch) ? PH[D.phase] || '' : '—'}</b></div><div class="row"><span class="muted grow">Fieles</span><b>${PX.fmt ? PX.fmt(D.followers) : D.followers}</b></div>`;
    const rel = s.religions[D.rel]; if (rel) b += `<div class="row"><span class="muted grow">Su fe</span>${this.ref(s.rr(rel))}</div>`;
    if (D.feats && D.feats.length) b += '<div class="muted small" style="margin-top:6px">HAZAÑAS</div>' + D.feats.map(q => `<div class="small" style="margin:2px 0">· <span class="muted">${q.y}</span> ${esc(q.t)}</div>`).join('');
    const j = h.indexOf('<h3'); return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b;
  };
  const _pRel = U.pReligion;
  U.pReligion = function (rel) {
    const h = _pRel.call(this, rel);
    if (!rel) return h;
    const s = this.sim, god = s.chars[rel.god], aw = s.chars[rel.awaits], ret = s.chars[rel.returned];
    let b = '';
    if (god) b += `<div class="row"><span class="muted grow">Su dios vivo</span>${this.lp(god)}</div>`;
    if (aw) b += `<div class="why">${ret ? `Esperaron el regreso de ${esc(aw.name)} durante ${Math.max(1, ret.demigod.y - rel.awaitY)} años, hasta que llegó ${esc(ret.name)}.` : `Sus fieles esperan el regreso de ${esc(aw.name)} desde el año ${rel.awaitY}.`}</div>`;
    if (!b) return h;
    b = '<h3>LA PROMESA</h3>' + b;
    const j = h.indexOf('<h3', h.indexOf('<h3') + 1); return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b;
  };
  const godSpot = (s, ch) => { const f = ruled(s, ch); const c = s.cities[f ? f.capital : ch.demigod.city]; return c && c.alive ? c : null; };
  // el aura se dibuja encima de todo (en coordenadas de pantalla) para que se vea a cualquier zoom
  const _dll = R.drawLifeLabels;
  R.drawLifeLabels = function (ctx, toS, zc) {
    if (_dll) _dll.call(this, ctx, toS, zc);
    const s = this.sim; if (!s || !s.demigods) return;
    const tNow = performance.now() / 1000;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    for (const id of s.demigods) {
      const ch = s.chars[id]; if (!alive(ch) || !ch.demigod) continue;
      const c = godSpot(s, ch); if (!c) continue;
      const [sx, sy] = toS(c.x * T + T / 2, c.y * T + T / 2);
      if (sx < -80 || sy < -80 || sx > ctx.canvas.width + 80 || sy > ctx.canvas.height + 80) continue;
      const sc = Math.max(0.8, Math.min(1.4, zc * 0.6));
      // un resplandor dorado que respira
      const gr = ctx.createRadialGradient(sx, sy, 0, sx, sy, 44 * sc);
      gr.addColorStop(0, 'rgba(255,230,140,0.55)'); gr.addColorStop(0.45, 'rgba(255,200,70,0.22)'); gr.addColorStop(1, 'rgba(255,200,70,0)');
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(tNow * 2); ctx.fillStyle = gr; ctx.fillRect(sx - 44 * sc, sy - 44 * sc, 88 * sc, 88 * sc);
      // rayos que giran despacio
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * Math.PI * 2 + tNow * 0.25, r0 = 14 * sc, len = (36 + 8 * Math.sin(tNow * 2 + i)) * sc;
        ctx.fillStyle = i % 2 ? '#fff4c0' : '#ffcf3a';
        for (let q = r0; q < len; q += 3) { ctx.globalAlpha = 0.35 + 0.65 * (1 - (q - r0) / (len - r0)); ctx.fillRect(Math.round(sx + Math.cos(a) * q) - 1, Math.round(sy + Math.sin(a) * q) - 1, 3, 3); }
      }
      ctx.globalAlpha = 0.7 + 0.3 * Math.sin(tNow * 2.5); ctx.strokeStyle = '#ffe27a'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(sx, sy, (11 + Math.sin(tNow * 2.5)) * sc, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha = 1;
      if (zc < 0.45) continue;
      const t = `${(AR[ch.demigod.arq] || AR.guerra).ico} ${ch.name.toUpperCase()}`;
      ctx.font = '15px "VT323", monospace'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,6,0.9)'; const at = this.placeMapLabel(ctx, t, sx, sy - 40 * sc, sy + 34 * sc);
      if (at) { ctx.strokeText(t, ...at); ctx.fillStyle = '#ffe08a'; ctx.fillText(t, ...at); }
    }
    ctx.restore();
  };
  const css = document.createElement('style');
  css.textContent = '.demi-bar{height:5px;background:#0006;border:1px solid #6a5a30;margin:2px 0 6px}.demi-bar i{display:block;height:100%;background:linear-gradient(90deg,#c98a1a,#ffe08a)}';
  document.head.appendChild(css);

  // ═════════ más empujones del destino
  const F = PX.FATE; if (!F) return;
  F.c.push(
    ...Object.keys(AR).map(k => ({ k: 'semidios_' + k, n: 'Semidiós: ' + { guerra: 'de la guerra', profeta: 'profeta', mar: 'señor del mar', libertador: 'libertador', sabio: 'sabio' }[k], c: 8, d: { guerra: 'Conquistará sin descanso hasta que no quede nada que conquistar; luego se irá, y sus generales se repartirán su imperio.', profeta: 'Predicará una fe nueva y la llevará de ciudad en ciudad; los reyes se convertirán o le perseguirán.', mar: 'Dominará las costas y los puertos, también los del otro lado del mar.', libertador: 'Romperá el imperio que oprime a los suyos, y luego se negará a reinar.', sabio: 'Empujará a su pueblo hacia una nueva era; quizá le ofrezcan la corona.' }[k],
      ok: (s, c) => c.level >= 1 && (s.demigods || []).filter(id => alive(s.chars[id])).length < 3 && (k !== 'mar' || coastal(s, c)), do(s, c) { s.spawnDemigod(c, 'destino', k); return null; } })),
    { k: 'secta', n: 'Que nazca una secta', c: 2, d: 'Místicos, penitentes, milenaristas o herejes.', ok: (s, c) => s.religions[c.religion] && !s.religions[c.religion].folk && !!s.newSect,
      do(s, c) { s.newSect(s.religions[c.religion], c); return null; } },
    { k: 'tesoro', n: 'Un tesoro enterrado', c: 3, d: 'Unos campesinos desentierran un objeto legendario.', ok: (s, c) => !!s.newArtifact && s.factions[c.faction].era >= 1,
      do(s, c) {
        const f = s.factions[c.faction], r = s.rng;
        const k = r.pick(['joya', 'corona', 'espada']);
        const nm = { joya: r.pick(['El Tesoro', 'El Collar', 'La Copa', 'El Disco']), corona: 'La Corona Perdida', espada: 'La Espada Enterrada' }[k] + ' de ' + c.name;
        s._artQuiet = true; const a = s.newArtifact(k, nm, f, null, 'Lo encontraron unos campesinos al arar un campo.', 'Nadie sabe quién lo enterró, ni por qué.', c); s._artQuiet = false;
        return a ? [['Unos campesinos de ', s.rc(c), ' desentierran ', s.artArt(a), s.ra(a), ' al arar un campo.'], 'Nadie sabe quién lo enterró, ni por qué.', 2] : null;
      } },
    { k: 'terremoto', n: 'Un terremoto', c: 2, d: 'La ciudad pierde un tercio de su gente y sus muros. Cruel, pero la historia es así.', ok: () => true,
      do(s, c) { c.pop *= 0.68; c.stability = Math.max(0, c.stability - 0.3); if (c.level > 0 && s.rng.chance(0.4)) c.level--; return [['Un terremoto destruye media ', s.rc(c), '.'], 'Los supervivientes acamparon durante meses entre las ruinas.', 2]; } },
  );
  F.f.push(
    { k: 'cometa', n: 'Un cometa de mal agüero', c: 2, d: 'Todas sus ciudades pierden estabilidad: los descontentos se atreven.', ok: s => true,
      do(s, f) { for (const id of f.cities) { const c = s.cities[id]; if (c) c.stability = Math.max(0, c.stability - 0.3); } return [['Un cometa cruza el cielo sobre ', s.art(f), s.rf(f), ': los adivinos anuncian la caída de la dinastía.'], 'Nadie durmió tranquilo en palacio durante semanas.', 2]; } },
    { k: 'espias', n: 'Un golpe de los espías', c: 3, d: 'Su maestro de espías lanza ahora una operación contra su peor enemigo, y le sale bien.', ok: (s, f) => !!s.spySuccess && f.era >= 2 && f.neighbors.length > 0,
      do(s, f) {
        const T = f.neighbors.map(i => s.factions[i]).filter(g => g && g.alive).sort((a, b) => ((s.peekRel(f.id, a.id) || { op: 0 }).op) - ((s.peekRel(f.id, b.id) || { op: 0 }).op))[0];
        if (!T) return null;
        const op = f.era >= 7 && T.cities.length <= 8 ? 'golpe' : T.tp > f.tp ? 'secretos' : 'disturbios';
        s.spySuccess(f, T, s.spymaster(f), op); return null;
      } },
    { k: 'boda', n: 'Una boda real', c: 4, d: 'Casa a su heredero con el de un reino vecino: quizá un día se unan las coronas.', ok: (s, f) => !!s.royalCands && s.royalCands(f).length > 0,
      do(s, f) {
        const A = s.royalCands(f);
        for (const gid of f.neighbors) {
          const g = s.factions[gid]; if (!g || !g.alive || !s.royalCands) continue;
          const B = s.royalCands(g);
          for (const a of A) for (const b of B) if (a.female !== b.female && a.house !== b.house) {
            s.marry(a, b);
            const rl = s.getRel(f.id, g.id); rl.op = Math.min(100, rl.op + 35);
            (s.crownMatch || (s.crownMatch = [])).push({ a: a.id, b: b.id, fa: f.id, fb: g.id, y: s.year, done: false });
            a.deeds.push(`Se casó con ${b.name}, de ${g.name} (año ${s.year}).`); b.deeds.push(`Se casó con ${a.name}, de ${f.name} (año ${s.year}).`);
            return [['Boda real: ', s.rp(a), ', de ', s.art(f), s.rf(f), ', se casa con ', s.rp(b), ', de ', s.art(g), s.rf(g), '.'], 'Si los dos llegan a reinar, las dos coronas podrían unirse.', 3];
          }
        }
        return [['Los embajadores de ', s.art(f), s.rf(f), ' recorren las cortes vecinas buscando una boda… y vuelven con las manos vacías.'], '', 1];
      } },
  );
  F.p.push(
    { k: 'traidor', n: 'Que se alce contra su señor', c: 4, d: 'Un noble o general ambicioso da un golpe contra el soberano de su corte.', ok: (s, ch) => alive(ch) && ch.court >= 0 && s.factions[ch.court] && s.factions[ch.court].ruler !== ch.id && s.age(ch) >= 20 && ch.rulerOf < 0,
      do(s, ch) {
        const f = s.factions[ch.court], ru = s.chars[f.ruler]; if (!ru) return null;
        if (f.cities.length >= 4) { s.civilWar(f, ru, ch); return null; }
        ch.how = 'usurpacion'; ch.pred = ru.id; s.setRuler(f, ch, true);
        return [[s.rp(ch), ' da un golpe de mano en ', s.art(f), s.rf(f), ' y se proclama soberano. ', s.rp(ru), ' huye de palacio.'], 'Nadie lo vio venir, salvo el destino.', 3];
      } },
  );
})();
