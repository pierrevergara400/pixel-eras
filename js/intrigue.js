// Fase 15 · intriga. Cada Estado de cierto tamaño tiene su maestro de espías: roba secretos, agita provincias,
// compra golpes de Estado y, a veces, mata. Y dentro de cada gran fe nacen sectas: místicos, penitentes,
// milenaristas que anuncian el fin del mundo, herejes que acaban fundando su propia iglesia y sociedades secretas.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype, GOV = PX.GOV;
  const has = (a, k) => a && a.indexOf(k) >= 0;
  const alive = c => c && c.died == null;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);

  // ═════════ espías
  const SPY_ROLE = e => (e >= 8 ? ['Director de Inteligencia', 'Directora de Inteligencia'] : e >= 7 ? ['Jefe de la Policía Secreta', 'Jefa de la Policía Secreta'] : ['Maestro de espías', 'Maestra de espías']);
  const SECRETS = ['el secreto del bronce', 'el arte de templar el hierro', 'los planos de sus murallas', 'la fórmula del fuego griego', 'el secreto de la seda', 'los mapas de sus navegantes', 'la fórmula de la pólvora', 'los planos de sus telares', 'el diseño de sus locomotoras', 'los planos de su nuevo acorazado', 'el secreto de su bomba'];
  P.spymaster = function (f) {
    let sp = this.chars[f.spy];
    if (alive(sp) && sp.court === f.id) return sp;
    const r = this.rng, cul = this.cultures[f.culture];
    sp = this.newChar({ f, female: r.chance(f.era >= 7 ? 0.3 : 0.15), born: this.year - r.int(30, 50), culture: cul, court: f.id, traits: [r.pick(['cinico', 'paranoico', 'ambicioso', 'diplomatico'])], boost: 'ste' });
    sp.role = SPY_ROLE(f.era)[sp.female ? 1 : 0]; sp.spyOf = f.id; sp.ops = 0;
    f.spy = sp.id;
    return sp;
  };
  const target = (s, f) => {
    const wars = s.wars.filter(w => w.active && (has(w.att, f.id) || has(w.def, f.id)));
    if (wars.length) { const w = wars[0]; const en = has(w.att, f.id) ? w.def : w.att; const t = s.factions[en[0]]; if (t && t.alive) return [t, true]; }
    let best = null, bo = -25;
    for (const id of f.neighbors || []) { const g = s.factions[id]; if (!g || !g.alive || g.overlord === f.id || f.overlord === g.id) continue; const rl = s.peekRel(f.id, g.id); if (rl && rl.op < bo) { bo = rl.op; best = g; } }
    return best ? [best, false] : [null, false];
  };
  P.spyStep = function () {
    const r = this.rng, y = this.year;
    for (const f of this.factions) {
      if (!f.alive || f.era < 2 || f.cities.length < 3 || (y + f.id) % 4 !== 1 || (GOV[f.gov].rank || 0) < 2) continue;
      const [T, atWar] = target(this, f); if (!T || !T.cities.length) continue;
      if (!r.chance(atWar ? 0.3 : 0.08)) continue;
      const sp = this.spymaster(f), ts = T.cities.length >= 3 && T.era >= 2 ? this.spymaster(T) : null;
      const skill = sp.ste + sp.dip / 2 + r.int(0, 10), guard = (ts ? ts.ste + (has(ts.traits, 'paranoico') ? 4 : 0) : 4) + r.int(0, 10);
      const ops = [];
      if (T.tp > f.tp * 1.05 && f.era >= 2) ops.push(['secretos', 3]);
      ops.push(['disturbios', 3]);
      if (f.era >= 7 && T.cities.length <= 8 && f.cities.length >= Math.max(10, T.cities.length * 2) && T.overlord < 0) ops.push(['golpe', 1.2]);
      if (atWar || (sp.traits.indexOf('cinico') >= 0)) ops.push(['asesinato', 0.3]);
      if (f.era >= 6) ops.push(['propaganda', 1.5]);
      const op = r.weighted(ops, o => o[1])[0];
      const hard = { secretos: 0, disturbios: 0, propaganda: -2, golpe: 6, asesinato: 8 }[op];
      sp.ops = (sp.ops || 0) + 1;
      if (skill >= guard + hard) this.spySuccess(f, T, sp, op);
      else this.spyCaught(f, T, sp, op, ts, skill < guard + hard - 8);
    }
  };
  P.spySuccess = function (f, T, sp, op) {
    const r = this.rng, y = this.year;
    if (op === 'secretos') {
      const sec = SECRETS[Math.min(SECRETS.length - 1, Math.max(0, f.era - 1 + r.int(-1, 1)))];
      f.tp += (T.tp - f.tp) * 0.15;
      sp.deeds.push(`Robó a ${T.name} ${sec} (año ${y}).`);
      this.log(1, 'diplomacia', ['Los espías de ', this.rf(f), ' roban a ', this.rf(T), ' ', sec, '.'], `${sp.name} tardó años en colocar a su gente en los talleres adecuados.`);
    } else if (op === 'disturbios' || op === 'propaganda') {
      const cs = T.cities.map(id => this.cities[id]).filter(c => c && c.alive && c.id !== T.capital);
      if (!cs.length) return;
      const c = cs.sort((a, b) => a.stability - b.stability)[0];
      if (op === 'propaganda') for (const id of T.cities) { const k = this.cities[id]; if (k) k.stability = Math.max(0, k.stability - 0.08); }
      c.stability = Math.max(0, c.stability - (op === 'disturbios' ? 0.35 : 0.15));
      sp.deeds.push(`Agitó ${c.name} contra ${T.name} (año ${y}).`);
      const revolt = c.stability < 0.12 && T.cities.length >= 4 && r.chance(0.35);
      this.log(revolt ? 2 : 1, 'politica', op === 'propaganda' ? ['Panfletos y emisoras pagados por ', this.rf(f), ' siembran el descontento en ', this.rf(T), '.'] : ['Agentes de ', this.rf(f), ' agitan a los descontentos de ', this.rc(c), ' contra ', this.rf(T), '.'], revolt ? 'El oro extranjero encontró una ciudad que ya estaba harta.' : '');
      if (revolt && this.secede) { try { this.secede(T, c, [c], false); const nf = this.factions[c.faction]; if (nf && nf !== T) { this.log(2, 'politica', [this.rc(c), ' se subleva y se separa de ', this.rf(T), ', con armas que nadie sabe quién pagó.']); const rl = this.getRel(nf.id, f.id); rl.op += 30; } } catch (e) { /* */ } }
    } else if (op === 'golpe') {
      const old = this.chars[T.ruler];
      sp.deeds.push(`Organizó el golpe de Estado de ${T.name} (año ${y}).`);
      this.log(3, 'politica', ['Golpe de Estado en ', this.art(T), this.rf(T), ': los militares toman el poder con el apoyo discreto de ', this.rf(f), '.'], `Hubo maletines de dinero, una embajada muy concurrida y una noche de tanques en las calles.${old ? ` ${old.name} salió del país esa misma madrugada.` : ''}`);
      if (old && old.reignEnd == null) { old.reignEnd = y; old.deeds.push(`Fue derrocad${old.female ? 'a' : 'o'} por un golpe militar (año ${y}).`); }
      if (r.chance(0.5) && this.makePuppet) this.makePuppet(T, f, `El nuevo gobierno debía su poder a ${f.name}, y lo sabía.`);
      else { this.changeGov(T, r.chance(0.6) ? 'junta' : 'regimen', 'event', 'Los generales suspendieron la constitución "de forma provisional".'); this.electLeader(T); }
    } else if (op === 'asesinato') {
      const ru = this.chars[T.ruler]; if (!alive(ru)) return;
      if (ru.demigod) { this.log(2, 'religion', ['Los asesinos enviados por ', this.rf(f), ' contra ', this.rp(ru), ' fracasan: las dagas no le hieren. Sus fieles lo llaman milagro.']); return; }
      sp.deeds.push(`Mandó asesinar a ${ru.name} (año ${y}).`);
      this.log(3, 'dinastia', [this.rp(ru), ru.female ? ', soberana de ' : ', soberano de ', this.rf(T), (ru.female ? ', muere envenenada.' : ', muere envenenado.') + ' Nadie puede probar nada, pero todos miran hacia ', this.rf(f), '.'], `${sp.name}, ${sp.role.toLowerCase()} de ${f.name}, nunca habló de ello.`);
      this.kill(ru, 'asesinato');
    }
  };
  P.spyCaught = function (f, T, sp, op, ts, burned) {
    const r = this.rng, y = this.year;
    const rl = this.getRel(f.id, T.id); rl.op = Math.max(-100, rl.op - (op === 'asesinato' || op === 'golpe' ? 40 : 15));
    if (ts) ts.deeds.push(`Desmanteló una red de espías de ${f.name} (año ${y}).`);
    const what = { secretos: 'robar sus secretos', disturbios: 'sublevar sus provincias', propaganda: 'sembrar el descontento', golpe: 'preparar un golpe de Estado', asesinato: `asesinar a ${this.chars[T.ruler] ? this.chars[T.ruler].name : 'su soberano'}` }[op];
    if (burned && r.chance(0.5)) {
      this.log(op === 'asesinato' ? 3 : 2, 'diplomacia', [this.rf(T), ' descubre una conjura de ', this.rf(f), ' para ', what, ': ', this.rp(sp), ', su ', sp.role.toLowerCase(), ', es capturad' + (sp.female ? 'a' : 'o') + ' y ejecutad' + (sp.female ? 'a' : 'o') + '.'], ts ? `${ts.name} llevaba meses siguiéndole la pista.` : '');
      this.kill(sp, 'ejecutado'); f.spy = -1;
    } else if (op === 'asesinato' || op === 'golpe' || r.chance(0.3)) {
      this.log(op === 'asesinato' ? 2 : 1, 'diplomacia', ['Se descubre una red de espías de ', this.rf(f), ' en ', this.rf(T), ' que intentaba ', what, '.']);
    }
    if (op === 'asesinato' && !T.wars && rl.st !== 'guerra' && T.mil > f.mil * 0.6 && r.chance(0.5)) this.startWar([T], [f], 'conquista', { cause: { k: 'venganza', why: `${f.name} había intentado asesinar a su soberano.` } });
  };

  // ═════════ sectas
  const KINDS = {
    mistica: { n: 'místicos', w: 3 }, ascetas: { n: 'penitentes', w: 2 }, milenaristas: { n: 'milenaristas', w: 1.6 }, hereje: { n: 'herejía', w: 2.4 }, secreta: { n: 'sociedad secreta', w: 1.2 }, culto: { n: 'culto', w: 0 },
  };
  const SECRET = ['del Ojo Abierto', 'de la Rosa Negra', 'del Compás', 'de la Llave', 'del Alba', 'de los Nueve', 'del Sol Velado', 'de la Escalera'];
  P.newSect = function (rel, c, k, founder) {
    const r = this.rng, f = this.factions[c.faction], cul = this.cultures[c.culture];
    k = k || r.weighted(Object.keys(KINDS).filter(x => KINDS[x].w > 0 && (x !== 'secreta' || f.era >= 5) && (x !== 'ascetas' || f.era >= 2)), x => KINDS[x].w * (x === 'ascetas' && this.plague ? 4 : 1));
    const ch = founder || this.newChar({ f, female: r.chance(0.3), born: this.year - r.int(25, 45), culture: cul, city: c, traits: [r.pick(['piadoso', 'carismatico', 'zelote', 'loco'])], boost: 'lea' });
    if (!founder) ch.role = k === 'secreta' ? (ch.female ? 'Gran Maestra' : 'Gran Maestre') : (ch.female ? 'Predicadora' : 'Predicador');
    const stem = ch.name.replace(/[aeiouáéíóú]+$/i, '');
    const name = { mistica: `Los Contemplativos de ${c.name}`, ascetas: `Los Penitentes de ${ch.name}`, milenaristas: `Los Hijos del Último Día`, hereje: `Los ${stem}itas`, secreta: `La Orden ${r.pick(SECRET)}`, culto: `El culto de ${ch.name}` }[k];
    const sect = { id: (this.sects || (this.sects = [])).length, name, k, rel: rel ? rel.id : -1, founder: ch.id, y: this.year, cities: [c.id], peak: 1, alive: true, doom: k === 'milenaristas' ? this.year + r.int(6, 30) : null };
    this.sects.push(sect);
    ch.deeds.push(`Fundó ${name} en ${c.name} (año ${this.year}).`); ch.sect = sect.id;
    const intro = {
      mistica: [' reúne a un grupo de místicos que buscan a Dios en el silencio: nacen ', '.'],
      ascetas: [' recorre los caminos flagelándose para expiar los pecados del mundo: le siguen ', '.'],
      milenaristas: [' anuncia que el mundo se acabará en el año ' + sect.doom + ': sus seguidores, ', ', venden todo lo que tienen.'],
      hereje: [' predica que los sacerdotes han traicionado la fe verdadera: nacen ', '.'],
      secreta: [' funda en secreto ', ': nadie sabe quién pertenece a ella.'],
      culto: [', y sus fieles fundan ', '.'],
    }[k];
    this.log(k === 'hereje' || k === 'milenaristas' ? 2 : 1, 'religion', k === 'culto' ? ['Los fieles de ', this.rp(ch), ' fundan ', name, ' en ', this.rc(c), '.'] : [this.rp(ch), ' (', this.rc(c), ')', intro[0], name, intro[1]], rel ? `Dentro de ${rel.name}.` : '');
    return sect;
  };
  P.sectStep = function () {
    const r = this.rng, y = this.year;
    // nacen
    for (const rel of this.religions) {
      if (!rel.alive || rel.folk || rel.cities < 6 || !r.chance(0.035)) continue;
      const cs = this.cities.filter(c => c.alive && c.religion === rel.id);
      const c = r.weighted(cs, c => c.pop * (1.2 - c.stability)); if (c) this.newSect(rel, c);
    }
    for (const S of this.sects || []) {
      if (!S.alive) continue;
      S.cities = S.cities.filter(id => this.cities[id] && this.cities[id].alive && (S.k === 'secreta' || S.k === 'culto' || this.cities[id].religion === S.rel));
      if (!S.cities.length) { S.alive = false; S.end = y; continue; }
      // se extienden a ciudades vecinas de la misma fe
      if (r.chance(S.k === 'hereje' || S.k === 'culto' ? 0.35 : 0.2)) {
        const from = this.cities[r.pick(S.cities)];
        const near = this.citiesNear(from, 12).filter(c => c.alive && !has(S.cities, c.id) && (S.k === 'secreta' || S.k === 'culto' || c.religion === S.rel));
        if (near.length) { S.cities.push(r.pick(near).id); S.peak = Math.max(S.peak, S.cities.length); }
      }
      const founder = this.chars[S.founder];
      const home = this.cities[S.cities[0]], f = home ? this.factions[home.faction] : null;
      if (!f) continue;
      const ru = this.chars[f.ruler];
      // efectos según la clase
      if (S.k === 'milenaristas' && S.doom && y >= S.doom) {
        S.doom = null;
        if (r.chance(0.5)) { S.alive = false; S.end = y; this.log(1, 'religion', ['Llega el año anunciado por ', this.rs(S), ' y el mundo no se acaba. La secta se disuelve entre burlas.']); }
        else { for (const id of S.cities) { const c = this.cities[id]; c.stability = Math.max(0, c.stability - 0.4); } S.doom = y + r.int(10, 40); this.log(2, 'religion', ['El mundo no se acaba en la fecha anunciada, pero ', this.rs(S), ' no se rinden: «Nos equivocamos en las cuentas». La nueva fecha es el año ', String(S.doom), '.'], 'Algunos fieles quemaron los graneros de los que no creían.'); }
      } else if (S.k === 'hereje') {
        const zeal = ru && (has(ru.traits, 'zelote') || has(ru.traits, 'piadoso') || has(ru.traits, 'cruel'));
        if (zeal && f.religion === S.rel && r.chance(0.12)) {
          const c = this.cities[S.cities[0]];
          S.cities = S.cities.slice(Math.ceil(S.cities.length / 2));
          c.pop *= 0.9;
          this.log(2, 'religion', [this.rp(ru), ' persigue a ', this.rs(S), ': hogueras en ', this.rc(c), '.'], alive(founder) && r.chance(0.5) ? `${founder.name} murió en la hoguera sin retractarse.` : 'Los supervivientes huyeron a las montañas.');
          if (alive(founder) && r.chance(0.5)) this.kill(founder, 'ejecutado');
          if (!S.cities.length) { S.alive = false; S.end = y; }
        } else if (S.cities.length >= 5 && r.chance(0.15)) {
          S.alive = false; S.end = y; S.became = true;
          const c = this.cities[S.cities[0]];
          this.foundReligion(f, this.religions[S.rel], c);
          const nr = this.religions[this.religions.length - 1];
          if (nr && nr.parent != null) { for (const id of S.cities) { const k = this.cities[id]; if (k.religion === S.rel && r.chance(0.7)) k.religion = nr.id; } S.became = nr.id; }
        }
      } else if (S.k === 'secreta' && f.era >= 6 && S.cities.length >= 3 && ru && r.chance(0.02)) {
        S.alive = false; S.end = y;
        if (r.chance(0.5)) { this.log(3, 'politica', [this.rs(S), ' sale de las sombras: sus miembros, infiltrados en el ejército y en la corte, derriban a ', this.rp(ru), '.'], 'Llevaban generaciones esperando ese día.'); if (f.cities.length >= 4 && !GOV[f.gov].elective) { this.changeGov(f, 'republica', 'event', 'La sociedad secreta proclamó la república.'); this.electLeader(f); } else this.kill(ru, 'asesinato'); }
        else this.log(2, 'politica', ['La policía de ', this.rf(f), ' descubre ', this.rs(S), ': cientos de detenidos, entre ellos ministros y generales.']);
      } else if (S.k === 'mistica') { for (const id of S.cities) { const c = this.cities[id]; c.stability = Math.min(1, c.stability + 0.01); } }
      // sin su fundador y sin crecer, se apagan
      if (!alive(founder) && S.k !== 'culto' && r.chance(0.04)) { S.alive = false; S.end = y; }
    }
  };
  P.rs = function (S) { return { k: 'S', id: S.id, n: S.name }; };

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    this.spyStep();
    if (this.year % 5 === 1) this.sectStep();
  };

  // ═════════ interfaz: enlaces a sectas, fichas
  const _ref = U.ref;
  U.ref = function (p) {
    if (p && p.k === 'S') return `<a class="ref" data-k="S" data-id="${p.id}" style="color:#c9a0ff">${esc(p.n)}</a>`;
    return _ref.call(this, p);
  };
  const _insp = U.inspect;
  U.inspect = function (ref, push) {
    if (ref && ref.k === 'S') { const S = (this.sim.sects || [])[ref.id]; if (S) { const rel = this.sim.religions[S.rel]; if (rel) return _insp.call(this, { k: 'r', id: rel.id }, push); const c = this.sim.cities[S.cities[0]]; if (c) return _insp.call(this, { k: 'c', id: c.id }, push); } return; }
    return _insp.call(this, ref, push);
  };
  const sectRow = (ui, S) => { const s = ui.sim, fo = s.chars[S.founder]; return `<div class="row"><span class="grow"><b style="color:#c9a0ff">${esc(S.name)}</b> <span class="muted small">· ${KINDS[S.k].n}${S.alive ? ` · ${S.cities.length} ciudad${S.cities.length === 1 ? '' : 'es'}` : ` · ${S.became != null && S.became !== true ? 'se convirtió en una nueva fe' : 'desaparecida'} (${S.end})`}</span><br><span class="small">fundada en ${S.y}${fo ? ' por ' + ui.lp(fo) : ''}${S.doom ? ` · anuncia el fin del mundo para el ${S.doom}` : ''}</span></span></div>`; };
  const _pRel = U.pReligion;
  U.pReligion = function (r) {
    const h = _pRel.call(this, r); if (!r) return h;
    const ss = (this.sim.sects || []).filter(S => S.rel === r.id).sort((a, b) => b.alive - a.alive || b.y - a.y).slice(0, 8);
    if (!ss.length) return h;
    const b = '<h3>SECTAS Y CORRIENTES</h3>' + ss.map(S => sectRow(this, S)).join('');
    const j = h.indexOf('<h3', h.indexOf('<h3') + 1); return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b;
  };
  const _pCity = U.pCity;
  U.pCity = function (c) {
    const h = _pCity.call(this, c); if (!c) return h;
    const ss = (this.sim.sects || []).filter(S => S.alive && has(S.cities, c.id));
    return ss.length ? h + '<h3>SECTAS</h3>' + ss.map(S => sectRow(this, S)).join('') : h;
  };
  const _pFac = U.pFaction;
  U.pFaction = function (f) {
    const h = _pFac.call(this, f); if (!f) return h;
    const sp = this.sim.chars[f.spy];
    if (!alive(sp)) return h;
    return h + `<h3>ESPIONAJE</h3><div class="row">${this.pp(sp)}<span class="grow">${this.lp(sp)}<br><span class="muted small">${esc(sp.role)} · ${sp.ops || 0} operaciones</span></span></div>`;
  };
})();
