// Fragmentación del mundo: repartos entre herederos y guerras de reunificación, provincias que se separan,
// lenguas nuevas al otro lado del mar, hegemonías, islas que se cierran al mundo y monasterios remotos.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, GOV = PX.GOV, Lang = PX.Lang;
  const has = (a, k) => a.indexOf(k) >= 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const ROM = n => PX.roman ? PX.roman(n) : String(n);

  GOV.hegemonia = { n: 'Hegemonía', rank: 5, t: ['Hegemón', 'Hegemona'], fmt: n => 'Hegemonía de ' + n, art: 'la', d: 'Un imperio que ha sometido a otros imperios: el poder supremo de su tiempo. Su caída suele arrastrar al mundo entero.' };

  // ───────────────────────── reparto del reino entre los hijos
  const ORD = ['segundo', 'tercer', 'cuarto', 'quinto'];
  P.canPartition = function (f, dead) {
    if (!f.alive || GOV[f.gov].elective || GOV[f.gov].rank < 3 || f.cities.length < 10) return null;
    const kids = dead.children.map(id => this.chars[id]).filter(k => k.died == null && this.age(k) >= 14 && k.house === dead.house);
    if (kids.length < 2) return null;
    const cul = this.cultures[f.culture];
    let p = 0.04 + Math.min(0.2, (f.cities.length - 10) * 0.006);
    if (has(cul.traditions, 'nomadas') || has(cul.traditions, 'clanes')) p *= 1.8;
    if (cul.law === 'antiguedad' || cul.law === 'electiva') p *= 1.3;
    if (f.era >= 6) p *= 0.35;
    if (this.year - (f.lastPartition || -999) < 250) p *= 0.15;
    if (this.player && this.player.house === dead.house) p *= 0.6;
    return this.rng.chance(p) ? kids : null;
  };
  const _succ = P.succession;
  P.succession = function (f, dead) {
    const kids = dead ? this.canPartition(f, dead) : null;
    _succ.call(this, f, dead);
    if (kids && f.alive && f.ruler >= 0 && f.ruler !== dead.id && this.chars[f.ruler].house === dead.house) this.partition(f, dead, kids);
  };
  P.partition = function (f, dead, kids) {
    const r = this.rng;
    const heir = this.chars[f.ruler];
    const others = kids.filter(k => k.id !== heir.id).sort((a, b) => a.born - b.born).slice(0, 4);
    if (!others.length) return;
    const cities = f.cities.map(id => this.cities[id]).filter(c => c.alive && c.faction === f.id);
    const cap = this.cities[f.capital] || cities[0];
    if (!cap || cities.length < 6) return;
    // sedes repartidas: la más lejana de las ya elegidas, sucesivamente
    const seeds = [cap];
    while (seeds.length < others.length + 1) {
      let best = null, bd = -1;
      for (const c of cities) { if (has(seeds, c)) continue; let d = 1e9; for (const s of seeds) d = Math.min(d, Math.hypot(c.x - s.x, c.y - s.y) + (c.land !== s.land ? 25 : 0)); d += Math.sqrt(c.pop) * 0.05; if (d > bd) { bd = d; best = c; } }
      if (!best) break; seeds.push(best);
    }
    // reparto equilibrado: cada hijo recibe una parte parecida, empezando por lo más cercano a su sede
    const parts = seeds.map(() => []);
    const capN = Math.ceil(cities.length / seeds.length * 1.15);
    const pairs = [];
    for (const c of cities) seeds.forEach((sd, i) => pairs.push([Math.hypot(c.x - sd.x, c.y - sd.y) + (c.land !== sd.land ? 25 : 0) - (c === sd ? 1e6 : 0), c, i]));
    pairs.sort((a, b) => a[0] - b[0]);
    const done = new Set();
    for (const [, c, i] of pairs) { if (done.has(c.id) || parts[i].length >= capN) continue; parts[i].push(c); done.add(c.id); }
    const oldName = f.name, base = f.baseName;
    const pid = (this.partitions || (this.partitions = [])).length;
    const pt = { id: pid, y: this.year, name: oldName, base, f0: f.id, house: dead.house, father: dead.id, realms: [f.id], cities: cities.map(c => c.id), unified: null, ended: null, wars: 0 };
    this.partitions.push(pt);
    f.claim = pid; f.lastPartition = this.year;
    const shares = [];
    for (let i = 1; i < seeds.length; i++) {
      const kid = others[i - 1], seat = seeds[i], take = parts[i];
      if (!take.length) continue;
      const nf = this.newFaction({ culture: this.cultures[seat.culture], religion: this.religions[f.religion], baseName: seat.name, era: f.era, tp: f.tp, parent: f.id, origin: 'particion' });
      nf.gov = take.length >= 5 ? 'reino' : 'principado'; this.renameFaction(nf);
      for (const c of take) { c.faction = nf.id; c.owners.push(nf.id); c.conquered = this.year - 30; }
      nf.capital = seat.id; nf.cities = take.map(c => c.id); nf.pop = take.reduce((s, c) => s + c.pop, 0);
      nf.gold = Math.round(f.gold * take.length / cities.length); f.gold -= nf.gold;
      kid.how = 'herencia'; kid.pred = dead.id;
      this.setRuler(nf, kid, true);
      nf.claim = pid; nf.lastPartition = this.year;
      pt.realms.push(nf.id);
      shares.push([kid, nf, take.length]);
      kid.deeds.push(`Recibió ${nf.name} en el reparto de ${oldName} (año ${this.year}).`);
    }
    if (!shares.length) { this.partitions.pop(); return; }
    this.markCityOwnershipChanged();
    for (const a of pt.realms) for (const b of pt.realms) if (a < b) { const rl = this.getRel(a, b); rl.op = r.int(-25, 15); rl.grief += 10; }
    const n = shares.length + 1;
    const parts2 = ['A la muerte de ', this.rp(dead), ', ', this.art(f), { k: 'f', id: f.id, n: oldName }, ` se reparte entre sus ${n} hijos: `, this.rp(heir), ' conserva ', this.rf(f)];
    shares.forEach(([k, nf], i) => parts2.push(i === shares.length - 1 ? ' y ' : ', ', this.rp(k), ' recibe ', this.rf(nf)));
    parts2.push('.');
    const why = has(this.cultures[f.culture].traditions, 'nomadas') ? 'Entre los pueblos de la estepa, las tierras del padre se repartían entre todos los hijos.' : `${dead.name} no quiso desheredar a ninguno de sus hijos. ${r.pick(['Fue la decisión más funesta de su reinado.', 'Los cronistas la llamarían «la Partición».', 'Cada hijo se creyó el verdadero heredero.'])}`;
    const e = this.log(3, 'politica', parts2, why);
    pt.ev = e && e.id;
    if (this.addEpoch) this.addEpoch(f, 'La Partición de ' + base, this.year, this.year + 1, why);
  };

  P.partitionStep = function () {
    if (!this.partitions) return;
    const r = this.rng, y = this.year;
    for (const pt of this.partitions) {
      if (pt.unified || pt.ended) continue;
      const alive = pt.realms.map(id => this.factions[id]).filter(f => f.alive);
      // ¿alguien ha reunido las tierras?
      const own = new Map(); let tot = 0;
      for (const id of pt.cities) { const c = this.cities[id]; if (!c.alive) continue; tot++; own.set(c.faction, (own.get(c.faction) || 0) + 1); }
      let top = -1, tv = 0; for (const [k, v] of own) if (v > tv) { tv = v; top = k; }
      const rivalsLeft = alive.some(g => g.id !== top && own.get(g.id));
      if (tot && tv / tot >= 0.8 && !rivalsLeft && y - pt.y >= 5) {
        const f = this.factions[top]; pt.unified = y; pt.by = top;
        const ru = this.chars[f.ruler];
        if (has(pt.realms, top)) {
          if (ru) ru.deeds.push(`Reunificó las tierras de ${pt.name} (año ${y}).`);
          this.log(3, 'politica', [ru ? this.rp(ru) : this.rf(f), ` reúne de nuevo las tierras de ${pt.name}, divididas hace ${y - pt.y} años.`], ru ? `${ru.name} se presentó como heredero legítimo de ${this.chars[pt.father].name}.` : undefined);
          if (f.cities.length >= 12 && f.era >= 3 && GOV[f.gov].rank < 4 && !GOV[f.gov].elective) { f.baseName = pt.base; this.changeGov(f, 'imperio', 'set', `La reunificación devolvió a las tierras de ${pt.base} su antigua grandeza.`); }
        } else this.log(2, 'politica', ['Las tierras que fueron de ', pt.name, ' quedan en manos de ', this.rf(f), ': ninguno de los herederos logró reunirlas.']);
        for (const g of alive) if (g.claim === pt.id) g.claim = null;
        continue;
      }
      if (alive.length <= 1 && !alive.some(f => own.get(f.id))) { pt.ended = y; continue; }
      if (y - pt.y > 260) {
        pt.ended = y;
        for (const g of alive) if (g.claim === pt.id) g.claim = null;
        if (alive.length >= 2) this.log(2, 'politica', [`Han pasado ${y - pt.y} años desde la partición de ${pt.name}. `, ...alive.slice(0, 4).flatMap((g, i) => [i ? (i === Math.min(4, alive.length) - 1 ? ' y ' : ', ') : '', this.rf(g)]), ' siguen ya sus propios caminos: nadie recuerda que fueron un solo reino.']);
        continue;
      }
      // guerras de reunificación
      for (const a of alive) {
        if (a.claim !== pt.id || a.wars || !r.chance(0.012)) continue;
        const ru = this.chars[a.ruler]; if (!ru) continue;
        const tg = alive.filter(b => b !== a && b.claim === pt.id && !b.wars && (!this.peekRel(a.id, b.id) || this.peekRel(a.id, b.id).st !== 'alianza') && (a.mil || 1) > (b.mil || 1) * 0.8);
        if (!tg.length) continue;
        const b = r.pick(tg);
        pt.wars++;
        const w = this.startWar([a], [b], 'conquista', { cause: { k: 'reunificacion', why: `${ru.name} se consideraba heredero legítimo de todo ${pt.name} y quería reunir las tierras repartidas en el año ${pt.y}.` } });
        if (w) { w.name = 'Guerra de Reunificación de ' + pt.base + (pt.wars > 1 ? ' ' + ROM(pt.wars) : ''); }
        break;
      }
    }
  };

  // ───────────────────────── provincias que se separan de los grandes imperios
  P.breakupStep = function () {
    const r = this.rng, y = this.year;
    let tot = 0; for (const c of this.cities) if (c.alive) tot++;
    for (const f of this.factions) {
      if (!f.alive || f.cities.length < 16 || (y + f.id) % 10) continue;
      if (y - (f.lastBreak || -999) < (f.cities.length >= 40 ? 25 : 60)) continue;
      const cap = this.cities[f.capital]; if (!cap) continue;
      const cs = f.cities.map(id => this.cities[id]).filter(c => c.alive && c.faction === f.id);
      let stab = 0, foreign = 0, over = 0; for (const c of cs) { stab += c.stability; if (c.culture !== f.culture) foreign++; if (c.land !== cap.land) over++; }
      stab /= cs.length;
      const share = cs.length / Math.max(1, tot);
      const ru = this.chars[f.ruler];
      let p = 0.01 + (cs.length - 16) * 0.0015 + share * 0.12 + (1 - stab) * 0.08 + foreign / cs.length * 0.05;
      if (ru && this.age(ru) < 16) p += 0.04;
      if (ru && (has(ru.traits, 'incapaz') || has(ru.traits, 'perezoso') || has(ru.traits, 'loco'))) p += 0.04;
      if (f.wars) p += 0.02;
      if (f.golden > 0) p *= 0.3;
      if (GOV[f.gov].rank >= 5) p *= 1.3;
      if (!r.chance(clamp(p * 0.55, 0, 0.18))) continue;
      // semilla: la provincia más lejana o de otra cultura, mejor si está al otro lado del mar
      const score = c => Math.hypot(c.x - cap.x, c.y - cap.y) + (c.land !== cap.land ? 40 : 0) + (c.culture !== f.culture ? 20 : 0) + (1 - c.stability) * 25 + Math.sqrt(c.pop) * 0.1;
      const seed = cs.filter(c => c.id !== f.capital).sort((a, b) => score(b) - score(a))[0];
      if (!seed) continue;
      const colony = seed.land !== cap.land;
      const R = colony ? 999 : 9 + f.era + Math.sqrt(cs.length);
      const group = cs.filter(c => c.id !== f.capital && (colony ? c.land === seed.land : Math.hypot(c.x - seed.x, c.y - seed.y) <= R && c.land === seed.land)).slice(0, Math.max(2, Math.floor(cs.length * 0.4)));
      if (group.length < 3) continue;
      f.lastBreak = y;
      this.secede(f, seed, group, colony);
    }
  };
  P.secede = function (f, seed, group, colony) {
    const r = this.rng;
    const cul = this.cultures[seed.culture], rel = this.religions[seed.religion];
    const nf = this.newFaction({ culture: cul, religion: rel, baseName: colony && this.geoOf && this.geoOf.isl[seed.i] >= 0 && this.geo[this.geoOf.isl[seed.i]].name && !/^Isla /.test(this.geo[this.geoOf.isl[seed.i]].name) ? this.geo[this.geoOf.isl[seed.i]].name : seed.name, era: f.era, tp: f.tp * 0.95, parent: f.id, origin: colony ? 'colonias' : 'secesion' });
    const elect = f.era >= 5 && (colony || r.chance(0.4));
    const house = elect ? null : this.newHouse(nf, cul, null);
    const leader = this.newChar({ f: nf, house, female: r.chance(this.femaleChance(cul)), born: this.year - r.int(30, 55), culture: cul, court: nf.id, city: seed, traits: [r.pick(['ambicioso', 'carismatico', 'estratega', 'justo'])], boost: 'ste' });
    if (house) house.founder = leader.id;
    leader.role = colony ? (leader.female ? 'Gobernadora de ultramar' : 'Gobernador de ultramar') : (leader.female ? 'Gobernadora' : 'Gobernador');
    for (const g of group) { g.faction = nf.id; g.owners.push(nf.id); g.stability = 0.75; g.conquered = this.year - 30; g.lastRevolt = this.year; }
    nf.capital = seed.id; nf.cities = group.map(g => g.id); nf.pop = group.reduce((s, g) => s + g.pop, 0);
    nf.gov = elect ? 'republica' : group.length >= 5 && nf.era >= 2 ? 'reino' : 'principado';
    this.renameFaction(nf);
    leader.how = 'rebelion';
    leader.deeds.push(`Separó ${group.length} ciudades de ${f.name} y fundó ${nf.name} (año ${this.year}).`);
    this.setRuler(nf, leader, true);
    if (house) this.addFamily(nf, leader);
    this.markCityOwnershipChanged();
    const why = [];
    if (colony) why.push('el mar los separaba de la capital y llevaban generaciones gobernándose solos');
    if (seed.culture !== f.culture) why.push(`eran ${cul.name} y hablaban otra lengua`);
    const ru = this.chars[f.ruler];
    if (ru && this.age(ru) < 16) why.push(`en la corte reinaba un niño de ${this.age(ru)} años`);
    if (f.cities.length > 25) why.push(`el imperio, con ${f.cities.length} ciudades, era demasiado grande para gobernarlo desde un solo trono`);
    if (f.wars) why.push('las guerras dejaban las provincias sin defensa');
    const e = this.log(3, 'politica', colony
      ? ['Las colonias de ultramar se independizan de ', this.rf(f), ': ', this.rp(leader), ` y ${group.length} ciudades proclaman `, this.art(nf), this.rf(nf), '.']
      : [`${leader.female ? 'La gobernadora' : 'El gobernador'} `, this.rp(leader), ' se proclama independiente en ', this.rc(seed), ` con ${group.length} ciudades: `, this.rf(f), ' pierde una provincia y nace ', this.art(nf), this.rf(nf), '.'],
      why.length ? 'Se separaron porque ' + why.join(', ') + '.' : 'Las provincias lejanas estaban hartas de pagar impuestos a una corte que nunca veían.');
    if ((f.mil || 0) > (nf.mil || 0) * 0.7 && this.rng.chance(colony ? 0.55 : 0.7)) this.startWar([f], [nf], 'independencia');
    return nf;
  };

  // ───────────────────────── lenguas nuevas al otro lado del mar o en el aislamiento
  P.langStep = function () {
    const r = this.rng, y = this.year;
    if (y % 10 !== 3) return;
    for (const u of this.cultures) {
      if (!u.alive || u.cities < 2) continue;
      const groups = new Map();
      for (const c of this.cities) if (c.alive && c.culture === u.id) { let g = groups.get(c.land); if (!g) groups.set(c.land, g = []); g.push(c); }
      if (groups.size < 2) {
        // un Estado cerrado al mundo desarrolla su propia lengua aunque comparta cultura con otros
        const g = [...groups.values()][0]; if (!g) continue;
        const fs = new Set(g.map(c => c.faction));
        if (fs.size >= 1) for (const fid of fs) { const f = this.factions[fid]; if (f.closed > y && y - f.closedY > 80 && r.chance(0.08)) { const mine = g.filter(c => c.faction === fid); if (mine.length < g.length) this.newTongue(u, mine, 'aislamiento'); } }
        continue;
      }
      // el grupo mayor conserva la lengua; los demás pueden separarse
      const arr = [...groups.values()].sort((a, b) => b.reduce((s, c) => s + c.pop, 0) - a.reduce((s, c) => s + c.pop, 0));
      for (const g of arr.slice(1)) {
        const age = y - Math.min(...g.map(c => c.cultureSince || c.founded));
        if (age < 140) continue;
        const pop = g.reduce((s, c) => s + c.pop, 0); if (pop < 200) continue;
        const contact = g.some(c => this.routes && this.routes.some(rt => (rt.a === c.id || rt.b === c.id) && this.cities[rt.a === c.id ? rt.b : rt.a].culture === u.id));
        if (r.chance(contact ? 0.01 : 0.035)) { this.newTongue(u, g, 'mar'); break; }
      }
    }
  };
  P.newTongue = function (u, g, why) {
    const r = this.rng;
    const seat = g.reduce((a, b) => (b.pop > a.pop ? b : a));
    const nu = this.newCulture(u, seat);
    nu.lang = Lang.mutate(Lang.mutate(nu.lang, r), r);
    nu.name = this.uniqueName(() => Lang.word(nu.lang, r, 1, 2));
    if (nu.ethos && u.ethos) for (const k in nu.ethos) nu.ethos[k] = clamp(nu.ethos[k] + r.range(-0.25, 0.25), -1, 1);
    for (const c of g) { c.culture = nu.id; c.cultureSince = this.year; }
    for (const fid of new Set(g.map(c => c.faction))) { const f = this.factions[fid]; if (f.cities.every(id => this.cities[id].culture === nu.id || !this.cities[id].alive)) f.culture = nu.id; }
    const isl = this.geoOf && this.geoOf.isl[seat.i] >= 0 ? this.geo[this.geoOf.isl[seat.i]] : null;
    const where = isl && isl.name ? [...this.gp('en', isl)] : ['en ', this.rc(seat)];
    const sample = Lang.word(nu.lang, r, 2, 3).toLowerCase();
    if (why === 'mar') this.log(2, 'cultura', ['Separados de los ', this.ru(u), ' por el mar durante generaciones, los colonos ', ...where, ' hablan ya una lengua propia: nace el pueblo ', this.ru(nu), '.'], `Sus antepasados no entenderían ni una palabra: hasta el saludo ha cambiado, ahora dicen «${sample}».`);
    else this.log(2, 'cultura', ['Siglos de aislamiento ', ...where, ' han hecho de su habla una lengua distinta: nace el pueblo ', this.ru(nu), '.'], `Cerrados al mundo, nadie les corregía; hoy los ${u.name} los llaman «los que hablan raro».`);
    return nu;
  };

  // ───────────────────────── hegemonías
  const _transfer = P.transferCity;
  P.transferCity = function (c, nf, soft) {
    const of = this.factions[c.faction];
    if (of && of.capital === c.id && GOV[of.gov].rank >= 4 && nf.id !== of.id) (nf.empTaken || (nf.empTaken = [])).push({ y: this.year, f: of.id, n: of.name });
    return _transfer.call(this, c, nf, soft);
  };
  P.hegemonyStep = function () {
    const y = this.year;
    if (y % 5 !== 1) return;
    let tot = 0; for (const c of this.cities) if (c.alive) tot++;
    for (const f of this.factions) {
      if (!f.alive) continue;
      const share = f.cities.length / Math.max(1, tot);
      if (f.gov === 'imperio' && f.empTaken && f.empTaken.some(e => y - e.y < 60) && f.cities.length >= 18 && share >= 0.22) {
        const e = f.empTaken[f.empTaken.length - 1];
        const ru = this.chars[f.ruler];
        this.changeGov(f, 'hegemonia', 'set', `Tras someter al ${e.n} y dominar ${Math.round(share * 100)}% de las ciudades del mundo, ningún título de emperador bastaba.${ru ? ` ${ru.name} se hizo llamar ${ru.female ? 'Hegemona' : 'Hegemón'}.` : ''}`);
        f.hegY = y;
      } else if (f.gov === 'hegemonia' && (share < 0.12 || f.cities.length < 12)) {
        this.changeGov(f, f.cities.length >= 12 ? 'imperio' : 'reino', 'down');
      }
    }
  };

  // ───────────────────────── islas que se cierran al mundo
  P.isolationStep = function () {
    const r = this.rng, y = this.year;
    if (y % 10 !== 6) return;
    for (const f of this.factions) {
      if (!f.alive || f.era < 2 || f.wars) continue;
      if (f.closed > y) {
        // reapertura: por voluntad propia o forzada por una flota extranjera
        const forcer = this.factions.find(o => o.alive && o.id !== f.id && o.era >= f.era + 2 && o.era >= 6 && f.neighbors && (f.neighbors.indexOf(o.id) >= 0 || r.chance(0.1)));
        if (forcer && r.chance(0.15)) {
          f.closed = 0; const rl = this.getRel(f.id, forcer.id); rl.op -= 30; rl.grief += 20;
          this.log(3, 'diplomacia', ['Los barcos de ', this.rf(forcer), ' fuerzan a ', this.rf(f), ` a abrir sus puertos tras ${y - f.closedY} años de aislamiento.`], 'Sus cañones apuntaban al puerto: no hubo elección.');
          f.tp += (forcer.tp - f.tp) * 0.2;
        }
        continue;
      }
      if (f.closedY && y - f.closedY < 300) { if (f.closed && f.closed <= y && !f.reopened) { f.reopened = y; this.log(2, 'diplomacia', [this.rf(f), ` reabre sus puertas al mundo tras ${y - f.closedY} años de aislamiento.`]); } continue; }
      if (f.cities.length > 10) continue;
      const cap = this.cities[f.capital]; if (!cap) continue;
      const cs = f.cities.map(id => this.cities[id]);
      if (cs.some(c => c.land !== cap.land)) continue;
      const others = this.cities.some(c => c.alive && c.land === cap.land && c.faction !== f.id);
      if (others) continue;
      const e = this.ethos ? this.ethos(f) : { apertura: 0 };
      const p = 0.025 + (e.apertura < -0.2 ? 0.05 : 0) + (f.lastInvaded && y - f.lastInvaded < 50 ? 0.05 : 0);
      if (!r.chance(p)) continue;
      f.closed = y + r.int(120, 350); f.closedY = y; f.reopened = 0;
      const isl = this.geoOf && this.geoOf.isl[cap.i] >= 0 ? this.geo[this.geoOf.isl[cap.i]] : null;
      const ru = this.chars[f.ruler];
      this.log(3, 'diplomacia', [ru ? this.rp(ru) : this.rf(f), ' cierra ', this.rf(f), ' al mundo: ningún extranjero podrá desembarcar ', ...(isl && isl.name ? this.gp('en', isl) : ['en sus costas']), ' y ningún súbdito podrá partir.'], r.pick(['Los sacerdotes advirtieron que los extranjeros traían la corrupción y la plaga.', 'Demasiadas flotas enemigas habían aparecido en el horizonte.', 'Querían conservar su manera de vivir tal como la recibieron de sus antepasados.']));
    }
  };
  const _colon = P.tryColonize;
  P.tryColonize = function (c, f) { if (f.closed > this.year) return; return _colon.call(this, c, f); };

  // ───────────────────────── monasterios en islas remotas
  P.rs = function (m) { return { k: 'm', id: m.id, n: m.name }; };
  P.monasteryStep = function () {
    const r = this.rng, y = this.year;
    if (!this.sites) this.sites = [];
    // fundación
    if (r.chance(1 / 70) && this.geo) {
      const rels = this.religions.filter(x => x.alive && !x.folk && x.cities >= 3 && y - x.founded > 30);
      if (rels.length) {
        const rel = r.pick(rels);
        const isles = this.geo.filter(g => (g.k === 'isla' || (g.k === 'tierra' && g.size < 120)) && g.size >= 3 && !this.sites.some(s => s.isl === g.id && s.alive));
        const W = this.w.W;
        const cand = isles.filter(g => { const land = this.w.land[g.y * W + g.x]; if (this.cities.some(c => c.alive && c.land === land)) return false; return this.cities.some(c => c.alive && c.religion === rel.id && c.coastal && Math.hypot(c.x - g.x, c.y - g.y) < 35); });
        if (cand.length) {
          const g = r.pick(cand);
          const from = this.cities.filter(c => c.alive && c.religion === rel.id && c.coastal).sort((a, b) => Math.hypot(a.x - g.x, a.y - g.y) - Math.hypot(b.x - g.x, b.y - g.y))[0];
          const u = this.cultures[from.culture];
          const ab = this.newChar({ f: this.factions[from.faction], female: r.chance(0.3), born: y - r.int(30, 55), culture: u, city: from, traits: ['piadoso', r.pick(['sabio', 'humilde', 'diligente'])], boost: 'lea' });
          ab.role = ab.female ? 'Abadesa' : 'Abad';
          const nm = this.uniqueName(() => (ab.female ? 'Monasterio de Santa ' : 'Monasterio de San ') + ab.name);
          if (!g.name) { g.name = this.uniqueName(() => 'Isla de ' + Lang.place(u.lang, r)); g.by = u.id; g.y0 = y; g.city = from.id; g.myth = this.geoMyth(g, u); }
          const m = { id: this.sites.length, k: 'monasterio', name: nm, x: g.x, y: g.y, isl: g.id, rel: rel.id, f: from.faction, y0: y, by: ab.id, from: from.id, alive: true, books: [], monks: r.int(8, 25), hist: [{ y, t: `Fundado por ${ab.name} y ${r.int(6, 12)} compañeros llegados de ${from.name}.` }] };
          this.sites.push(m);
          this.institutionFound?.('monastery', m);
          ab.deeds.push(`Fundó el ${nm} en la remota ${g.name} (año ${y}).`);
          this.log(2, 'religion', [`${ab.female ? 'La monja' : 'El monje'} `, this.rp(ab), ' y sus compañeros de ', this.rr(rel), ' se retiran ', ...this.gp('a', g), ' y fundan el ', this.rs(m), '.'], r.pick(['Buscaban un lugar donde rezar lejos del ruido de las guerras.', 'Una visión le mostró una isla rodeada de niebla.', 'Querían copiar los libros sagrados en paz, lejos de los reyes.']));
        }
      }
    }
    for (const m of this.sites) {
      if (!m.alive) continue;
      m.monks = clamp(m.monks + r.int(-1, 1), 3, 60);
      // la caída de un Estado culto: los monjes salvan sus libros
      if (r.chance(0.002) && m.books.length < 6) {
        const fell = this.factions.filter(f => !f.alive && f.died >= y - 30 && f.era >= 3 && f.religion === m.rel && !f._saved);
        if (fell.length) { const f = fell[0]; f._saved = true; m.books.push({ y, f: f.id, era: f.era, n: f.name, tp: f.tp }); m.hist.push({ y, t: `Los monjes copian y esconden los libros de ${f.name}, que ha desaparecido.` }); this.log(2, 'cultura', ['En el ', this.rs(m), ' los monjes copian y esconden los libros de ', this.rf(f), ', que ha desaparecido.'], 'Fuera del monasterio, nadie recordaba ya lo que sabían sus sabios.'); }
      }
      // un Estado atrasado redescubre ese saber
      if (m.books.length && r.chance(0.01)) {
        const best = m.books.reduce((a, b) => (b.era > a.era ? b : a));
        const near = this.factions.filter(f => f.alive && f.era < best.era && f.cities.some(id => Math.hypot(this.cities[id].x - m.x, this.cities[id].y - m.y) < 40));
        if (near.length) { const f = this.rng.pick(near); f.tp += Math.max(20, (best.tp - f.tp) * 0.25); m.hist.push({ y, t: `Sabios de ${f.name} estudian los libros de ${best.n}.` }); this.log(2, 'tecnologia', ['Sabios de ', this.rf(f), ' viajan al ', this.rs(m), ' y estudian los libros de ', this.rf(this.factions[best.f]), ': su saber renace.']); }
      }
      // saqueadores
      if (r.chance(0.0025)) {
        const raiders = this.factions.filter(f => f.alive && f.era >= 1 && f.religion !== m.rel && f.cities.some(id => { const c = this.cities[id]; return c.coastal && Math.hypot(c.x - m.x, c.y - m.y) < 30; }));
        if (raiders.length) {
          const f = r.pick(raiders); m.alive = false; m.died = y; m.hist.push({ y, t: `Arrasado por saqueadores de ${f.name}.` });
          this.log(3, 'guerra', ['Saqueadores de ', this.rf(f), ' desembarcan en el ', this.rs(m), ', matan a los monjes y queman su biblioteca.'], m.books.length ? `Se perdieron para siempre los libros de ${m.books.map(b => b.n).join(', ')}.` : `Llevaba en pie ${y - m.y0} años.`);
        }
      }
      // si llega una ciudad a la isla, el monasterio sigue, pero ya no está solo
      if (!m.reached) { const land = this.w.land[m.y * this.w.W + m.x]; const c = this.cities.find(c => c.alive && c.land === land); if (c) { m.reached = y; m.hist.push({ y, t: `Llegan colonos: nace ${c.name} junto al monasterio.` }); } }
    }
  };

  const _sagaStep = P.sagaStep;
  P.sagaStep = function () {
    _sagaStep.call(this);
    this.partitionStep();
    this.breakupStep();
    this.langStep();
    this.hegemonyStep();
    this.isolationStep();
    this.monasteryStep();
  };
})();
