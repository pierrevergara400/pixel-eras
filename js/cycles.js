// PIXEL ERAS · fase 10: política imperial (someter, anexionar, enfeudar), hegemonía como imperio de imperios
// (no se hereda), gobiernos con ciclos (parte D) y nombres con carácter (reinos unidos, sacros imperios).
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, GOV = PX.GOV;
  const has = (a, k) => a.indexOf(k) >= 0;
  const monarchy = f => !GOV[f.gov].elective && f.gov !== 'teocracia' && f.gov !== 'pirata';
  const RK = g => (GOV[g] ? GOV[g].rank : 0);
  const avgStab = (s, f) => { let t = 0, n = 0; for (const id of f.cities) { t += s.cities[id].stability; n++; } return n ? t / n : 1; };

  // ═════════ 1. política imperial: someter, anexionar y enfeudar
  P.imperialStep = function () {
    const r = this.rng, y = this.year, F = this.factions, T = this.titles;
    if (!T) return;
    for (const O of F) {
      if (!O.alive || !monarchy(O) || RK(O.gov) < 3 || O.overlord >= 0 || (y + O.id) % 5 !== 2) continue;
      const ru = this.chars[O.ruler];
      const Ttl = ru ? this.govDef(O).t[ru.female ? 1 : 0] : 'soberano';
      const vass = F.filter(v => v.alive && v.overlord === O.id && v.subj !== 'protectorado' && v.gov !== 'virreinato');
      // a) anexionar vasallos: la corona absorbe los feudos cercanos y leales
      if (!O.wars) for (const V of vass) {
        if (y - (V.subjY || V.founded) < 40 || O.mil < V.mil * 2) continue;
        const rl = this.getRel(V.id, O.id);
        let p = 0.006 * (RK(O.gov) >= 4 ? 1.5 : 1);
        if (V.culture === O.culture) p *= 2;
        if (rl.op > 20) p *= 1.5;
        if (V.cities.length > O.cities.length * 0.35) p *= 0.2;
        const vr = this.chars[V.ruler], heir = this.chars[V.heir];
        const noHeir = !heir || heir.died != null;
        if (noHeir) p *= 3;
        if (!r.chance(p)) continue;
        const vn = { k: 'f', id: V.id, n: V.name };
        const forced = rl.op < 0 && !noHeir;
        V.merged = O.id;
        for (const id of V.cities.slice()) { const c = this.cities[id]; this.transferCity(c, O, true); if (forced) c.stability = Math.min(c.stability, 0.45); }
        this.territoryDirty = true;
        if (noHeir) this.log(2, 'politica', [vr ? this.rp(vr) : vn, ' muere sin herederos y ', vn, ' vuelve a la corona: ', this.rf(O), ' lo anexiona.'], 'Por la ley feudal, un feudo sin heredero regresaba a su señor.');
        else if (forced) { this.log(3, 'politica', [ru ? this.rp(ru) : this.rf(O), ' depone a ', vr ? this.rp(vr) : 'su vasallo', ' y anexiona ', vn, ' a ', this.rf(O), '.'], `El vasallo llevaba años desobedeciendo. ${ru ? ru.name : 'La corona'} entró con su ejército, desterró a su familia y puso gobernadores propios: sus ciudades no lo perdonarían pronto.`); if (vr && vr.died == null) vr.deeds.push(`Fue depuesto por ${O.name} (año ${y}).`); }
        else this.log(2, 'politica', [this.rf(O), ' integra pacíficamente ', vn, ': sus condes se convierten en gobernadores de la corona.'], `Tras ${y - (V.subjY || V.founded)} años de vasallaje leal, ya nadie distinguía sus leyes de las de ${O.baseName}.`);
        break;
      }
      // b) someter: un imperio obliga a un vecino pequeño a rendirle homenaje
      if (RK(O.gov) >= 4 && !O.wars && r.chance(0.35)) {
        for (const nid of O.neighbors) {
          const N = F[nid];
          if (!N || !N.alive || N.overlord >= 0 || !monarchy(N) || N.wars || N.cities.length > Math.max(4, O.cities.length * 0.12) || O.mil < N.mil * 4) continue;
          if (F.some(x => x.alive && x.overlord === N.id)) continue;
          const rl = this.getRel(O.id, N.id);
          if (rl.st === 'guerra' || rl.op < -25 || !r.chance(0.025)) continue;
          N.overlord = O.id; N.subj = 'vasallo'; N.subjY = y;
          const nr = this.chars[N.ruler];
          this.log(3, 'diplomacia', [nr ? this.rp(nr) : this.rf(N), ' rinde homenaje a ', ru ? this.rp(ru) : this.rf(O), ': ', this.rf(N), ' se convierte en vasallo de ', this.rf(O), '.'], `Ante los ejércitos del ${Ttl.toLowerCase()}, ${nr ? nr.name : N.name} prefirió doblar la rodilla y conservar su trono que perderlo todo. Pagaría tributo y lucharía en sus guerras.`);
          break;
        }
      }
      // c) enfeudar: un imperio demasiado grande entrega provincias lejanas a vasallos de confianza
      const n = O.cities.length;
      const limit = 8 + O.era * 4 + (RK(O.gov) >= 4 ? 10 : 0);
      if (n > limit && avgStab(this, O) < 0.62 && r.chance(0.2)) {
        const cap = this.cities[O.capital]; if (!cap) continue;
        const cand = T.filter(d => d.tier === 2 && !d.gone && d.holder === O.id && !d.de.includes(O.capital)).map(d => {
          const cs = d.de.map(id => this.cities[id]).filter(c => c.alive && c.faction === O.id);
          const st = cs.reduce((a, c) => a + c.stability, 0) / Math.max(1, cs.length);
          const dist = cs.length ? Math.hypot(cs[0].x - cap.x, cs[0].y - cap.y) : 0;
          return { d, cs, sc: dist * (1.2 - st) + (cs.some(c => c.culture !== O.culture) ? 20 : 0) };
        }).filter(x => x.cs.length >= 2 && x.cs.length <= n * 0.2).sort((a, b) => b.sc - a.sc);
        const pick = cand[0];
        if (pick && pick.sc > 18) {
          const nf = this.spawnState(O, pick.cs, 'ducado', { baseName: pick.d.base, origin: 'feudo', how: 'feudo', traits: ['justo', 'estratega', 'ambicioso'], boost: 'ste' });
          nf.overlord = O.id; nf.subj = 'vasallo'; nf.subjY = y;
          const rl = this.getRel(O.id, nf.id); rl.op = r.int(15, 40); rl.st = 'paz';
          this.setTitleHolder(pick.d, nf.id);
          const dk = this.chars[nf.ruler];
          this.log(2, 'politica', [ru ? this.rp(ru) : this.rf(O), ' entrega ', this.rT(pick.d), ' a ', dk ? this.rp(dk) : this.rf(nf), ', que le jura vasallaje: nace ', this.art(nf), this.rf(nf), '.'], `${O.name} era demasiado grande para gobernarse desde ${cap.name}: las provincias lejanas${pick.cs.some(c => c.culture !== O.culture) ? ', de otra lengua y otras costumbres,' : ''} se gobernaban mejor con un señor propio que respondiera ante la corona.`);
        }
      }
    }
  };

  // la legitimidad de los títulos da estabilidad; la tierra ajena la quita
  const _es = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _es ? _es.call(this, f, c) : 0;
    if (!this.titles) return s;
    const d = this.duchyOfCity(c);
    if (d) {
      if (d.holder === f.id) s += 0.03;
      const k = d.parent >= 0 ? this.titles[d.parent] : null;
      if (k && k.holder >= 0 && (k.holder === f.id || k.holder === f.overlord)) s += 0.03;
      else if (d.holder >= 0 && d.holder !== f.id && this.factions[d.holder].overlord !== f.id && this.year - c.conquered < 150) s -= 0.04;
    }
    if (f.overlord >= 0 && f.subj !== 'protectorado') { const o = this.factions[f.overlord]; if (o && o.alive && !o.wars) s += 0.03; }
    return s;
  };

  // ═════════ 2. la hegemonía: un imperio de imperios, que no se hereda
  const empiresOf = (s, f) => (s.titles || []).filter(t => t.tier === 4 && !t.gone && t.holder >= 0 && (t.holder === f.id || s.factions[t.holder].overlord === f.id));
  P.hegemonyStep = function () {
    const y = this.year;
    if (y % 5 !== 1) return;
    for (const f of this.factions) {
      if (!f.alive) continue;
      const ru = this.chars[f.ruler], conq = ru && ru.conqueror && ru.died == null, n = f.cities.length;
      // un conquistador convierte su reino en imperio antes de tiempo
      if (conq && (f.gov === 'reino' || f.gov === 'ducado' || f.gov === 'condado' || f.gov === 'principado' || f.gov === 'jefatura' || f.gov === 'horda') && n >= 9) {
        this.changeGov(f, 'imperio', 'event', `${ru.name} había sometido a tantos pueblos que ya no era un simple ${this.govDef(f).t[0].toLowerCase()}: se hizo coronar emperador${ru.female ? 'a' : ''} sobre los escudos de sus soldados.`);
        f.lastCrown = y;
        continue;
      }
      if (!this.titles) continue;
      const E = empiresOf(this, f);
      if (f.gov !== 'hegemonia' && monarchy(f) && RK(f.gov) >= 4 && E.length >= 2 && f.overlord < 0 && y - (f.hegLost || -999) > 80) {
        f.hegShort = 0;
        const names = E.map(e => this.tname(e));
        this.changeGov(f, 'hegemonia', 'set', `Bajo una sola corona estaban ya ${names.length > 2 ? names.slice(0, -1).join(', ') + ' y ' + names[names.length - 1] : names.join(' y ')}. Ningún título de emperador bastaba para quien mandaba sobre emperadores.${ru ? ` ${ru.name} se hizo llamar ${ru.female ? 'Hegemona' : 'Hegemón'}: señor de señores.` : ''}`);
        if (ru) ru.deeds.push(`Se proclamó ${ru.female ? 'Hegemona' : 'Hegemón'} (año ${y}).`);
        f.hegY = y;
      } else if (f.gov === 'hegemonia' && E.length >= 2) f.hegShort = 0;
      else if (f.gov === 'hegemonia' && (f.hegShort = (f.hegShort || 0) + 1) >= 6 && y - (f.hegY || 0) > 30) {
        f.hegLost = y;
        this.changeGov(f, E.length ? 'imperio' : 'reino', 'event', `Sin un segundo imperio bajo su mando, ${f.baseName} ya no era señora de señores: la hegemonía se desmoronó.`);
      }
    }
  };
  const _succ = P.succession;
  P.succession = function (f, dead) {
    const heg = f.alive && dead && f.gov === 'hegemonia' && this.titles;
    const E = heg ? empiresOf(this, f) : null;
    _succ.call(this, f, dead);
    if (!heg || !f.alive || f.gov !== 'hegemonia') return;
    this.breakHegemony(f, dead, E);
  };
  P.breakHegemony = function (f, dead, E) {
    const r = this.rng, y = this.year, T = this.titles;
    const heir = this.chars[f.ruler];
    const cap = this.cities[f.capital], capD = cap ? this.duchyOfCity(cap) : null;
    const capK = capD && capD.parent >= 0 ? T[capD.parent] : null;
    const capE = capK && capK.parent >= 0 ? T[capK.parent] : null;
    const main = (capE && E.includes(capE) ? capE : null) || E.filter(e => e.holder === f.id).sort((a, b) => b.de.length - a.de.length)[0] || E[0];
    const kids = dead.children.map(id => this.chars[id]).filter(k => k && k.died == null && (!heir || k.id !== heir.id) && this.age(k) >= 14 && !(k.rulerOf >= 0 && k.reignEnd == null)).sort((a, b) => a.born - b.born);
    const out = [];
    for (const e of E) {
      if (e === main) continue;
      // un imperio vasallo deja de obedecer: su juramento era al hegemón, no a su hijo
      if (e.holder !== f.id) {
        const V = this.factions[e.holder];
        V.overlord = -1; V.subj = null;
        e.claim = { f: f.id, until: y + 200 };
        const rl = this.getRel(f.id, V.id); rl.op = Math.min(rl.op, 0); rl.grief += 10;
        out.push([V, null, e]);
        continue;
      }
      const cs = e.de.flatMap(kid => T[kid].de).flatMap(did => T[did].tier === 2 ? T[did].de : []).map(id => this.cities[id]).filter(c => c.alive && c.faction === f.id && c.id !== f.capital);
      if (cs.length < 3) continue;
      let nf;
      const kid = kids.shift();
      if (kid) nf = this.grantRealm(f, kid, dead, cs, e, 'imperio', null);
      else { nf = this.spawnState(f, cs, 'imperio', { baseName: e.base, origin: 'hegemonia', how: 'usurpacion', traits: ['ambicioso', 'estratega'] }); this.setTitleHolder(e, nf.id); }
      for (const kid2 of e.de) { const k = T[kid2]; if (k.holder === f.id) this.setTitleHolder(k, nf.id); }
      e.claim = { f: f.id, until: y + 200 };
      const rl = this.getRel(f.id, nf.id); rl.op = r.int(-30, 0); rl.grief += 10;
      out.push([nf, kid, e]);
    }
    f.hegLost = y;
    const why = `La hegemonía era la obra de ${dead.name}, no una herencia: ningún hijo podía ser señor de señores solo por haber nacido. ${heir ? heir.name : 'El heredero'} conservó ${main ? 'el ' + this.tname(main) : 'la corona principal'}${out.length ? ', y sus juristas jamás dejaron de reclamar el resto' : ''}.`;
    this.changeGov(f, 'imperio', 'event', why);
    if (out.length) {
      const parts = ['La hegemonía muere con ', this.rp(dead), ': '];
      out.forEach(([nf, kid, e], i) => parts.push(i ? ' y ' : '', this.rT(e), ' pasa a ', kid ? this.rp(kid) : this.rf(nf)));
      parts.push(', que ya no obedece a ', heir ? this.rp(heir) : this.rf(f), '.');
      this.log(3, 'politica', parts, `${heir ? heir.name : 'El heredero'} tiene derecho a reconquistarlo: durante dos siglos, ${f.baseName} podrá reclamarlo por la espada.`);
    }
  };

  // ═════════ 3. gobiernos con ciclos (parte D)
  const _gov = P.govStep;
  P.govStep = function () {
    _gov.call(this);
    const r = this.rng, y = this.year, F = this.factions;
    for (const f of F) {
      if (!f.alive || !f.cities.length || !this.cities[f.capital] || (y + f.id) % 5 !== 3) continue;
      const n = f.cities.length, ru = this.chars[f.ruler], cul = this.cultures[f.culture], st = avgStab(this, f);
      const g = f.gov;
      // César: un general victorioso convierte la república en monarquía
      if ((g === 'republica' || g === 'mercante' || g === 'federacion' || g === 'liga' || g === 'popular') && n >= 8 && f.era >= 3 && ((f.wars && st < 0.8) || st < 0.6) && r.chance(f.wars ? 0.012 : 0.007)) {
        const house = this.newHouse(f, cul, null);
        const c = this.newChar({ f, house, female: r.chance(0.06), born: y - r.int(35, 50), culture: cul, court: f.id, traits: [r.pick(['ambicioso', 'estratega', 'carismatico', 'valiente'])], boost: 'mar' });
        house.founder = c.id; c.how = 'usurpacion'; c.pred = ru ? ru.id : -1; house.noble = false;
        const ng = f.era >= 7 ? 'regimen' : n >= 14 ? 'imperio' : 'reino';
        this.changeGov(f, ng, 'event', ng === 'regimen' ? `Con ${f.wars ? 'la guerra perdida' : 'el país en ruinas'} y los partidos a la greña, ${c.name} prometió orden y grandeza. Ganó unas elecciones, luego las suspendió «temporalmente», y acabó proclamándose ${GOV.regimen.t[c.female ? 1 : 0]}.` : f.wars ? `${c.name} volvió de la guerra cubierto de gloria y con las legiones a sus espaldas. El senado le dio poderes de dictador «mientras durase el peligro»; el peligro nunca terminó, y ${c.name} acabó coronándose.` : `La ${GOV[g].n.toLowerCase()} se hundía en el desorden. ${c.name}, el general más popular, prometió orden: el pueblo lo aclamó en el foro y la asamblea votó su propia disolución.`);
        if (ru && ru.died == null && ru.rulerOf === f.id) { ru.reignEnd = y; f.ruler = -1; }
        this.setRuler(f, c); f.house = house.id; f.termEnd = 0; f.lastCrown = y;
        c.deeds.push(`Puso fin a la ${GOV[g].n.toLowerCase()} y se coronó (año ${y}).`);
        continue;
      }
      // las ligas medievales no sobreviven a la era de los Estados
      if (g === 'liga' && f.era >= 6 && r.chance(0.06)) {
        this.changeGov(f, n >= 8 ? 'federacion' : 'republica', 'event', 'Las rutas del mar ya no eran suyas: los grandes Estados tenían flotas propias. Las ciudades de la liga se unieron en un solo Estado o se perdieron.');
        continue;
      }
      // virreinatos en la era de las revoluciones
      if (g === 'virreinato' && f.era >= 6 && f.overlord >= 0 && r.chance(0.05)) {
        const o = F[f.overlord];
        f.overlord = -1; f.subj = null;
        this.changeGov(f, n >= 12 ? 'federacion' : 'republica', 'event', `Los criollos de ${f.baseName} leían a los filósofos y pagaban impuestos a una corona que nunca habían visto. Un cabildo abierto proclamó la independencia.`);
        this.electLeader(f);
        if (o && o.alive && o.mil > f.mil * 0.8 && !o.wars) this.startWar([o], [f], 'independencia');
        continue;
      }
      // las órdenes militares se secularizan
      if (g === 'orden' && f.era >= 5 && ru && r.chance(0.03)) {
        const house = this.newHouse(f, cul, ru); ru.house = house.id; house.members && house.members.push(ru.id); house.noble = false;
        f.house = house.id; f.termEnd = 0;
        this.changeGov(f, n >= 5 ? 'reino' : 'ducado', 'event', `El Gran Maestre ${ru.name} abrazó la reforma, colgó el hábito y se casó: las tierras de la orden se convirtieron en un ${n >= 5 ? 'reino' : 'ducado'} hereditario de su familia.`);
        continue;
      }
      // república popular: también nace de repúblicas en crisis
      if ((g === 'republica' || g === 'federacion' || g === 'constitucional') && f.era >= 7 && (st < 0.62 || (f.wars && st < 0.78)) && r.chance(0.008)) {
        this.changeGov(f, 'popular', 'event', `Hambre, huelgas y ${f.wars ? 'una guerra que nadie quería' : 'un gobierno sordo'}: los consejos obreros tomaron las fábricas y luego el parlamento. «Todo el poder a los consejos».`);
        f.house = -1; this.electLeader(f);
        continue;
      }
      // federaciones que se rompen por las urnas
      const share = n / Math.max(1, this.aliveCities || 1);
      if ((g === 'federacion' || (g === 'republica' && share > 0.25)) && f.era >= 6 && (st < 0.82 || share > 0.25) && n >= 8 && r.chance(share > 0.25 ? 0.06 + share * 0.2 : n >= 20 ? 0.05 : 0.03)) {
        const by = new Map(); for (const id of f.cities) { const c = this.cities[id]; if (c.id !== f.capital && c.culture !== f.culture) (by.get(c.culture) || by.set(c.culture, []).get(c.culture)).push(c); }
        const grp = [...by.values()].filter(a => a.length >= 2).sort((a, b) => b.length - a.length)[0] || (share > 0.3 ? this.farProvince(f) : null);
        if (grp) {
          const nf = this.spawnState(f, grp.slice(0, 8), 'republica', { origin: 'secesion' });
          this.log(3, 'politica', ['Tras un referéndum, ', ...(grp[0].culture === f.culture ? ['las provincias de ', this.rc(grp[0])] : ['los ', this.ru(this.cultures[grp[0].culture])]), ' se separan pacíficamente de ', this.rf(f), ': nace ', this.art(nf), this.rf(nf), '.'], 'La constitución federal lo permitía, y el resultado fue claro. Hubo lágrimas, pero no hubo guerra.');
          continue;
        }
      }
      // una federación que ya solo es un puñado de ciudades vuelve a ser república
      if (g === 'federacion' && n < 6 && r.chance(0.15)) {
        this.changeGov(f, 'republica', 'event', `Tras perder ${f.peakCities - n} de sus ${f.peakCities} ciudades, ya no quedaba nada que federar: los territorios se fundieron en una sola república.`);
        continue;
      }
      // repúblicas piratas: islas lejanas, mal gobernadas, en la era de la vela
      if (f.era >= 3 && f.era <= 6 && n >= 3 && g !== 'pirata' && r.chance(0.02)) {
        const cap = this.cities[f.capital];
        const cand = f.cities.map(id => this.cities[id]).filter(c => c.id !== f.capital && c.land !== cap.land && c.stability < 0.68 && c.coastal && (!this.w.landSize || this.w.landSize[c.land] < 420));
        if (cand.length) {
          const c = r.pick(cand);
          const pf = this.spawnState(f, [c], 'pirata', { origin: 'piratas' });
          this.log(3, 'politica', ['Marineros amotinados, esclavos huidos y desertores se adueñan de ', this.rc(c), ' y fundan ', this.art(pf), this.rf(pf), '.'], `${f.name} quedaba muy lejos y sus gobernadores solo sabían cobrar. En la isla, los capitanes se elegían a mano alzada y el botín se repartía a partes iguales.`);
          if (r.chance(0.5)) this.startWar([f], [pf], 'independencia');
          continue;
        }
      }
      // los nómadas forman hordas
      if (has(cul.traditions, 'nomadas') && f.era <= 3 && n >= 2 && n < 16 && monarchy(f) && g !== 'horda' && RK(g) <= 3 && r.chance(0.12)) {
        this.changeGov(f, 'horda', 'event', `Los clanes de ${f.baseName} nunca se acostumbraron a las murallas: ${ru ? ru.name : 'su señor'} se proclamó ${GOV.horda.t[ru && ru.female ? 1 : 0]} y llevó a su pueblo de vuelta a la estepa, con los rebaños y las tiendas.`);
        continue;
      }
    }
  };
  // la provincia más lejana de la capital (para los Estados demasiado grandes, aunque hablen una sola lengua)
  P.farProvince = function (f) {
    const cap = this.cities[f.capital];
    const cs = f.cities.map(id => this.cities[id]).filter(c => c.id !== f.capital).sort((a, b) => Math.hypot(b.x - cap.x, b.y - cap.y) - Math.hypot(a.x - cap.x, a.y - cap.y));
    if (cs.length < 8) return null;
    const far = cs[0];
    return cs.filter(c => Math.hypot(c.x - far.x, c.y - far.y) < 14).slice(0, 6);
  };
  // la horda se mantiene mientras sea nómada; se asienta al crecer o al cambiar de era
  const _upd = P.updateGov;
  P.updateGov = function (f) {
    if (f.gov === 'hegemonia') return; // solo hegemonyStep la concede o la retira
    if (f.gov === 'horda') {
      const n = f.cities.length;
      if (f.era >= 4 || n >= 16) return this.changeGov(f, n >= 12 ? 'imperio' : 'reino', 'up');
      return;
    }
    return _upd.call(this, f);
  };

  // ═════════ 4. nombres con carácter
  const _ren = P.renameFaction;
  P.renameFaction = function (f) {
    _ren.call(this, f);
    if (!this.titles || !f.alive) return;
    const D = this.govDef(f);
    if (D.fmt !== GOV[f.gov].fmt) return; // los estilos culturales tienen sus propios nombres
    if (f.gov === 'reino') {
      const ks = this.titles.filter(t => t.tier === 3 && !t.gone && t.holder === f.id).sort((a, b) => b.de.length - a.de.length);
      if (ks.length === 2) f.name = `Reino Unido de ${ks[0].base} y ${ks[1].base}`;
      else if (ks.length === 3) f.name = `Reino Unido de ${ks[0].base}, ${ks[1].base} y ${ks[2].base}`;
      else if (ks.length >= 4) f.name = `Gran Reino de ${f.baseName}`;
    } else if (f.gov === 'imperio' || f.gov === 'hegemonia') {
      const rel = this.religions[f.religion];
      if (rel && !rel.folk && rel.holy >= 0 && this.cities[rel.holy] && this.cities[rel.holy].faction === f.id) f.name = (f.gov === 'imperio' ? 'Sacro Imperio de ' : 'Sacra Hegemonía de ') + f.baseName;
    }
  };
  P.nameStep = function () {
    for (const f of this.factions) {
      if (!f.alive || (f.gov !== 'reino' && f.gov !== 'imperio' && f.gov !== 'hegemonia')) continue;
      const old = f.name, oldRef = { k: 'f', id: f.id, n: old };
      this.renameFaction(f);
      if (f.name === old) continue;
      if (/^Reino Unido/.test(f.name) && !/^Reino Unido/.test(old)) this.log(3, 'politica', ['Dos coronas sobre una misma cabeza: ', oldRef, ' pasa a llamarse ', this.rf(f), '.'], 'Cada reino conservó sus leyes y sus cortes, pero ya solo había un rey.');
      else if (/^Gran Reino/.test(f.name) && !/^Gran Reino/.test(old)) this.log(2, 'politica', [oldRef, ' reúne tantos reinos que pasa a llamarse ', this.rf(f), '.']);
      else if (/^Sacr/.test(f.name) && !/^Sacr/.test(old)) this.log(3, 'religion', ['Señor de la ciudad santa, ', this.art(f), oldRef, ' pasa a llamarse ', this.rf(f), '.'], 'El emperador se presentaba como espada y escudo de la fe: sus guerras eran ya, a ojos de los sacerdotes, guerras de Dios.');
    }
  };

  // ═════════ paso anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    this.imperialStep();
    if (this.year % 10 === 8) this.nameStep();
  };
})();
