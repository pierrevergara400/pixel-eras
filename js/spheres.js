// Fase 18 · esferas de influencia y orden internacional. Las potencias del momento extienden su influencia sobre los
// demás Estados por cinco caminos (las armas, el dinero, la fe, la cultura y las ideas), y los Estados cambian de
// órbita. Las potencias intervienen en las guerras ajenas, se enfrentan por delegación, se miden en crisis y carreras
// de armamento; los débiles se agrupan en el Movimiento de los No Alineados. Tras las grandes guerras, un congreso
// redibuja el mapa, crea Estados tapón o reparte a los vencidos, y deja un orden con reglas que dura hasta que alguien
// lo rompe. Y nacen organizaciones: ligas defensivas, uniones aduaneras, tribunales y comunidades de lengua.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI && PX.UI.prototype;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const fy = y => (PX.fmtYear ? PX.fmtYear(y) : String(y));
  const cap1 = t => t.charAt(0).toUpperCase() + t.slice(1);
  const ORD = ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo'];
  const DIMS = [
    { k: 'mil', n: 'Armas', w: 1.2 }, { k: 'eco', n: 'Dinero', w: 1.1 }, { k: 'rel', n: 'Fe', w: 0.8 }, { k: 'cul', n: 'Cultura', w: 0.7 }, { k: 'ide', n: 'Ideas', w: 1 },
  ];
  const DN = { mil: 'la fuerza de sus ejércitos', eco: 'sus préstamos y su comercio', rel: 'la fe compartida', cul: 'la lengua y las costumbres comunes', ide: 'la afinidad de sus gobiernos' };
  const X = s => s.sph || (s.sph = { pow: [], powY: -99, gap: {}, crises: [], races: [], cong: [], order: null, orders: [], orgs: [], interv: [] });
  const gap = (s, k, g) => { const G = X(s).gap; if (s.year - (G[k] != null ? G[k] : -9999) < g) return false; G[k] = s.year; return true; };
  const capOf = (s, f) => s.cities[f.capital];
  const fdist = (s, a, b) => { const x = capOf(s, a), z = capOf(s, b); return x && z ? Math.hypot(x.x - z.x, x.y - z.y) : 999; };
  const rel = (s, a, b) => s.peekRel(a.id, b.id) || { op: 0, st: 'paz' };
  const ALI = (s, a, b) => rel(s, a, b).st === 'alianza';
  const alive = f => f && f.alive;
  const nm = (s, f) => s.art(f) + f.name;
  const oa = o => (o.k === 'tribunal' || o.k === 'noal' ? 'el ' : 'la ');

  // ═════════ las potencias
  P.powerScore = function (f) { return f.cities.length * 2 + f.era * 4 + Math.sqrt(Math.max(0, f.income || 0)) * 2 + (f.mil || 0) / 40 + (f.vassals ? f.vassals.length * 2 : 0); };
  P.powers = function () {
    const x = X(this);
    if (this.year - x.powY >= 10 || x.pow.some(id => !alive(this.factions[id]))) {
      const L = this.factions.filter(f => f.alive && f.overlord < 0 && f.cities.length >= 6).sort((a, b) => this.powerScore(b) - this.powerScore(a)).slice(0, 5);
      const old = new Set(x.pow);
      x.pow = L.map(f => f.id); x.powY = this.year;
      for (const f of L) if (!old.has(f.id) && x.pow.length >= 3 && this.year > 300 && f.cities.length >= 10 && gap(this, 'pow' + f.id, 200) && gap(this, 'powAny', 40)) {
        this.log(2, 'diplomacia', [cap1(this.art(f)), this.rf(f), ' se cuenta ya entre las grandes potencias del mundo.'], `Ningún asunto entre sus vecinos se resolvía sin preguntar antes en ${capOf(this, f) ? capOf(this, f).name : 'su corte'}.`);
      }
    }
    return x.pow.map(id => this.factions[id]).filter(alive);
  };
  // la influencia de una potencia sobre un Estado, eje por eje (0-100)
  P.influence = function (p, f) {
    const d = { mil: 0, eco: 0, rel: 0, cul: 0, ide: 0 };
    const rl = rel(this, p, f), dist = fdist(this, p, f);
    const near = clamp(1 - dist / 90, 0, 1);
    // las armas
    if (f.overlord === p.id) d.mil += 70;
    if (rl.st === 'alianza') d.mil += 35;
    if ((p.neighbors || []).indexOf(f.id) >= 0) d.mil += 15;
    d.mil += clamp(((p.mil || 0) / Math.max(1, (f.mil || 0) * 3)) * 10, 0, 25) * near;
    if (rl.st === 'guerra') d.mil = 0;
    // el dinero
    for (const l of this.coinLoans || []) if (l.l === p.id && l.b === f.id) d.eco += clamp(l.amt / Math.max(1, f.income || 1) * 8, 0, 35);
    d.eco += Math.min(25, (rl.trade || 0) * 5);
    if (this.coinOf && f.coin && p.coin && this.coinOf(f) === this.coinOf(p) && f !== p) d.eco += 20;
    if (this.debtOf) { try { const D = this.debtOf(f); if (D && D.main && this.cities[D.main.seat] && this.cities[D.main.seat].faction === p.id) d.eco += clamp(D.dep || 0, 0, 30); } catch (e) { /* */ } }
    for (const t of this.coinTrade || []) if (t.a === p.id && t.b === f.id) d.eco -= 25;
    // la fe
    if (f.religion === p.religion) d.rel += 45 * (f.secular || p.secular ? 0.4 : 1);
    const hr = this.religions[f.religion]; if (hr && hr.holy >= 0 && this.cities[hr.holy] && this.cities[hr.holy].faction === p.id && f.religion === p.religion) d.rel += 25;
    // la cultura
    const ua = this.cultures[f.culture], ub = this.cultures[p.culture];
    if (f.culture === p.culture) d.cul += 55; else if (ua && ub && ua.family === ub.family) d.cul += 25;
    { let sh = 0, tot = 0; for (const id of f.cities) { const c = this.cities[id]; if (!c || !c.mix) continue; tot += c.pop; for (const m of c.mix) if (m.cul === p.culture) sh += c.pop * m.p; } if (tot) d.cul += clamp(sh / tot * 80, 0, 30); }
    // las ideas
    if (f.ideo && p.ideo && f.ideo === p.ideo) d.ide += 45;
    else if (f.ideo && p.ideo) d.ide -= 15;
    if (f.bloc != null && f.bloc === p.id) d.ide += 40;
    const G = PX.GOV; if (G[f.gov] && G[p.gov] && f.gov === p.gov) d.ide += 15;
    d.ide += clamp(rl.op / 4, -15, 15);
    let tot = 0, w = 0;
    for (const D of DIMS) { d[D.k] = Math.round(clamp(d[D.k], 0, 100)); tot += d[D.k] * D.w; w += D.w; }
    d.tot = Math.round(tot / w * 1.6);
    return d;
  };
  P.sphereStep = function () {
    const pw = this.powers(); if (pw.length < 2) return;
    const y = this.year, ids = new Set(pw.map(p => p.id));
    for (const f of this.factions) {
      if (!f.alive || ids.has(f.id) || (y + f.id) % 10 !== 5) continue;
      let best = null, bv = 0, bd = null;
      for (const p of pw) { const d = this.influence(p, f); if (d.tot > bv) { bv = d.tot; best = p; bd = d; } }
      const old = f.sph ? f.sph.p : -1;
      if (!best || bv < 35) { if (old >= 0) f.sph = { p: -1, y, d: null }; continue; }
      if (old === best.id) { f.sph.d = bd; continue; }
      // un Estado cambia de órbita: hace falta superar a la potencia anterior con margen
      if (old >= 0 && alive(this.factions[old])) {
        const od = this.influence(this.factions[old], f);
        if (od.tot + 10 > bv) { f.sph.d = od; continue; }
      }
      f.sph = { p: best.id, y, d: bd };
      const prev = this.factions[old];
      if (prev && prev.alive && f.cities.length >= 3 && gap(this, 'orb', 18)) {
        let k = 'mil', kv = -1; for (const D of DIMS) if (bd[D.k] > kv) { kv = bd[D.k]; k = D.k; }
        this.log(f.cities.length >= 6 ? 2 : 1, 'diplomacia', [cap1(this.art(f)), this.rf(f), ' sale de la órbita ', this.art(prev) === 'la ' ? 'de la ' : 'del ', this.rf(prev), ' y entra en la ', this.art(best) === 'la ' ? 'de la ' : 'del ', this.rf(best), '.'], `Pesó más ${DN[k]}.`);
      }
    }
  };
  P.clientsOf = function (p) { return this.factions.filter(f => f.alive && f.sph && f.sph.p === p.id); };
  const patron = (s, f) => (f && f.sph && f.sph.p >= 0 ? s.factions[f.sph.p] : null);

  // ═════════ intervención extranjera
  const _sw = P.startWar;
  P.startWar = function (att, def, type, extra) {
    // los tribunales y las ligas median entre sus miembros
    try {
      const A = att[0], D = def[0];
      if (A && D && !(extra && extra.world) && (type === 'conquista' || type === 'reclamacion' || type === 'frontera')) {
        for (const o of X(this).orgs) {
          if (o.y1 != null || o.k !== 'tribunal' || o.members.indexOf(A.id) < 0 || o.members.indexOf(D.id) < 0) continue;
          if (this.rng.chance(0.3)) {
            o.saved = (o.saved || 0) + 1;
            const event = o.saved % 3 === 1 && gap(this, 'trib', 30) ? this.log(2, 'diplomacia', [cap1(oa(o)) + o.n, ' arbitra entre ', this.art(A), this.rf(A), ' y ', this.art(D), this.rf(D), ': su sentencia evita la guerra.'], 'Los jueces tardaron dos años en fallar. Para entonces, a nadie le quedaban ganas de luchar.') : undefined;
            this.strategyWarVeto?.(extra, 'arbitraje del tribunal', event);
            return null;
          }
        }
      }
    } catch (e) { console.error(e); }
    const w = _sw.apply(this, arguments);
    if (!w) return w;
    try { this.intervene(w); } catch (e) { console.error(e); }
    try { this.leagueRally(w); } catch (e) { console.error(e); }
    return w;
  };
  P.intervene = function (w) {
    if (w.type !== 'civil' && w.type !== 'independencia') return;
    const A = this.factions[w.att[0]], D = this.factions[w.def[0]]; if (!A || !D) return;
    const pw = this.powers(); if (!pw.length) return;
    // la potencia que tenía al Estado en su órbita sostiene al gobierno; su rival, a los rebeldes
    const gov = A, reb = D;
    const pg = patron(this, gov);
    const rival = pw.filter(p => p !== pg && p.id !== gov.id && p.id !== reb.id && (!pg || rel(this, p, pg).op < -10)).sort((a, b) => fdist(this, a, reb) - fdist(this, b, reb))[0];
    const sides = [];
    if (pg && pg.alive && pg.id !== gov.id && pg.id !== reb.id && this.rng.chance(0.35)) sides.push([pg, gov]);
    if (rival && this.rng.chance(0.2)) sides.push([rival, reb]);
    for (const [p, s] of sides) {
      const g = Math.min((p.gold || 0) * 0.15, 40 + (p.income || 0));
      p.gold = Math.max(0, (p.gold || 0) - g); s.gold = (s.gold || 0) + g;
      s.mil = (s.mil || 0) * 1.25 + 10;
      X(this).interv.push({ p: p.id, s: s.id, w: w.id, y: this.year });
      const r2 = this.getRel(p.id, s.id); r2.op = clamp(r2.op + 15, -100, 100);
      const o = s === gov ? reb : gov; const r3 = this.getRel(p.id, o.id); r3.op = clamp(r3.op - 25, -100, 100);
      if (gap(this, 'interv', 15)) this.log(2, 'guerra', [cap1(this.art(p)), this.rf(p), ' interviene en la ', this.rw(w), ': envía oro, armas y consejeros ', s === gov ? 'al gobierno ' : 'a los rebeldes ', this.art(s) === 'la ' ? 'de la ' : 'del ', this.rf(s), '.'], s === gov ? `No podía permitirse perder a un aliado: si caía ${nm(this, gov)}, caían también sus puertos y sus préstamos.` : `Cualquier enemigo ${this.art(gov) === 'la ' ? 'de la ' : 'del '}${gov.name} era un amigo; sobre todo si debilitaba a su rival.`);
    }
    if (sides.length === 2) X(this).interv[X(this).interv.length - 1].proxy = true;
  };
  // guerras por delegación entre clientes de potencias rivales (cuando no hay guerra fría que ya las haga)
  P.proxyStep = function () {
    if (this.year % 10 !== 2 || (this.cold && this.cold.y1 == null)) return;
    const pw = this.powers(); if (pw.length < 2 || !this.rng.chance(0.2)) return;
    const pairs = [];
    for (let i = 0; i < pw.length; i++) for (let j = i + 1; j < pw.length; j++) {
      const a = pw[i], b = pw[j]; if (rel(this, a, b).op > -30 || rel(this, a, b).st === 'guerra') continue;
      for (const x of this.clientsOf(a)) for (const zi of x.neighbors || []) { const z = this.factions[zi]; if (z && z.alive && z.sph && z.sph.p === b.id && rel(this, x, z).st !== 'guerra' && x.overlord < 0 && z.overlord < 0) pairs.push([x, z, a, b]); }
    }
    if (!pairs.length || !gap(this, 'proxy', 60)) return;
    const [x, z, a, b] = this.rng.pick(pairs);
    this.startWar([x], [z], 'conquista', { cause: { k: 'subsidiaria', why: `${cap1(nm(this, a))} armaba a ${nm(this, x)}; ${nm(this, b)}, a ${nm(this, z)}. Las dos potencias se odiaban demasiado para hacer las paces y se temían demasiado para luchar cara a cara.` } });
  };

  // ═════════ crisis diplomáticas
  P.crisisStep2 = function () {
    const y = this.year, r = this.rng, x = X(this);
    // las que están abiertas se resuelven
    for (const c of x.crises) {
      if (c.end != null || y < c.due) continue;
      const a = this.factions[c.a], b = this.factions[c.b], o = this.factions[c.over];
      c.end = y;
      if (!alive(a) || !alive(b)) { c.res = 'nada'; continue; }
      const trib = x.orgs.find(q => q.y1 == null && q.k === 'tribunal' && q.members.indexOf(a.id) >= 0 && q.members.indexOf(b.id) >= 0);
      const ia = alive(o) ? this.influence(a, o).tot : 0, ib = alive(o) ? this.influence(b, o).tot : 0;
      const wa = this.powerScore(a), wb = this.powerScore(b);
      const roll = r.next();
      if (trib && roll < 0.5) { c.res = 'arbitraje'; this.log(2, 'diplomacia', ['La crisis de ', c.n, ' se resuelve ante ' + oa(trib) + trib.n, ': ', this.art(a), this.rf(a), ' y ', this.art(b), this.rf(b), ' aceptan la sentencia.'], 'Por primera vez, dos potencias dejaron que otros decidieran por ellas. A ninguna le gustó la sentencia, que era la prueba de que era justa.'); continue; }
      if (roll < 0.28 && rel(this, a, b).st !== 'guerra') {
        c.res = 'guerra';
        const wr = this.startWar([a], [b], 'conquista', { cause: { k: 'crisis', why: `La crisis de ${c.n} no se cerró: ninguna de las dos potencias quiso ser la primera en retroceder.` } });
        if (wr) { this.log(3, 'diplomacia', ['La crisis de ', c.n, ' termina en guerra entre ', this.art(a), this.rf(a), ' y ', this.art(b), this.rf(b), '.'], 'Los ultimátums se cruzaron con los ejércitos en marcha.'); continue; }
      }
      // retrocede el más débil
      const lose = wa * (1 + ia / 100) >= wb * (1 + ib / 100) ? b : a, win = lose === a ? b : a;
      c.res = 'retirada'; c.win = win.id;
      if (alive(o)) { o.sph = { p: win.id, y, d: this.influence(win, o) }; }
      const rr = this.getRel(a.id, b.id); rr.op = clamp(rr.op - 10, -100, 100);
      this.log(2, 'diplomacia', ['La crisis de ', c.n, ' se cierra sin guerra: ', this.art(lose), this.rf(lose), ' retrocede y ', alive(o) ? [this.art(o), this.rf(o), ' queda en la órbita ', this.art(win) === 'la ' ? 'de la ' : 'del ', this.rf(win)] : [this.art(win), this.rf(win), ' se sale con la suya'], '.'], `Durante semanas, el mundo contuvo el aliento. ${cap1(nm(this, lose))} no quiso jugarse la guerra por ${alive(o) ? nm(this, o) : 'tan poco'}.`);
    }
    x.crises = x.crises.filter(c => c.end == null || y - c.end < 200).slice(-30);
    // nacen nuevas
    if (y % 5 !== 4 || x.crises.some(c => c.end == null) || !r.chance(0.2)) return;
    const pw = this.powers(); if (pw.length < 2 || this.maxEra < 3) return;
    const cand = [];
    for (let i = 0; i < pw.length; i++) for (let j = i + 1; j < pw.length; j++) {
      const a = pw[i], b = pw[j], rl = rel(this, a, b); if (rl.op > -20 || rl.st === 'guerra' || ALI(this, a, b)) continue;
      for (const o of this.factions) {
        if (!o.alive || o === a || o === b || o.cities.length < 2) continue;
        const ia = this.influence(a, o).tot, ib = this.influence(b, o).tot;
        if (ia >= 30 && ib >= 30) cand.push({ a, b, o, w: Math.min(ia, ib) });
      }
    }
    if (!cand.length || !gap(this, 'crisis', 35)) return;
    const k = r.weighted(cand, q => q.w);
    const city = capOf(this, k.o);
    const c = { a: k.a.id, b: k.b.id, over: k.o.id, y, due: y + r.int(1, 3), n: city ? city.name : k.o.name, end: null };
    x.crises.push(c);
    this.log(2, 'diplomacia', ['Crisis de ', c.n, ': ', this.art(k.a), this.rf(k.a), ' y ', this.art(k.b), this.rf(k.b), ' se disputan la influencia sobre ', this.art(k.o), this.rf(k.o), ', y movilizan sus ejércitos.'], 'Un embajador expulsado, un barco detenido en un puerto, una carta publicada a destiempo: nadie quería la guerra, y todos se preparaban para ella.');
  };

  // ═════════ carreras de armamento
  P.raceStep = function () {
    const y = this.year, r = this.rng, x = X(this);
    for (const q of x.races) {
      if (q.end != null) continue;
      const a = this.factions[q.a], b = this.factions[q.b];
      if (!alive(a) || !alive(b)) { q.end = y; continue; }
      if ((y - q.y) % 5 === 0) {
        for (const f of [a, b]) { const g = (f.gold || 0) * 0.06; f.gold -= g; f.mil = (f.mil || 0) * 1.06 + 4; if (q.k === 'tec') f.tp = (f.tp || 0) + 2 + f.era; }
        q.lvl++;
      }
      const rl = rel(this, a, b);
      if (rl.st === 'guerra') { q.end = y; q.res = 'guerra'; continue; }
      const broke = [a, b].find(f => (f.gold || 0) < 5 && (f.income || 0) < 15);
      if (broke && q.lvl >= 3) { q.end = y; q.res = 'quiebra'; q.lose = broke.id; this.log(2, 'diplomacia', [cap1(this.art(broke)), this.rf(broke), ' ya no puede pagar la carrera ', q.k === 'tec' ? 'tecnológica' : 'de armamento', ' contra ', this.art(broke === a ? b : a), this.rf(broke === a ? b : a), ': la abandona.'], 'Los arsenales estaban llenos y las arcas vacías.'); continue; }
      if (y - q.y >= 40 && rl.op > -25 && r.chance(0.15)) {
        q.end = y; q.res = 'tratado';
        const c = capOf(this, r.chance(0.5) ? a : b);
        this.log(2, 'diplomacia', ['Tratado de ', c ? this.rc(c) : 'limitación', ': ', this.art(a), this.rf(a), ' y ', this.art(b), this.rf(b), q.k === 'tec' ? ' ponen fin a su carrera tecnológica y comparten sus avances.' : ' acuerdan limitar sus ejércitos y desmantelar parte de sus arsenales.'], 'Llevaban cuarenta años gastándose la mitad de lo que tenían en temerse.');
        const r3 = this.getRel(a.id, b.id); r3.op = clamp(r3.op + 25, -100, 100);
      } else if (q.lvl >= 6 && (y - q.y) % 10 === 0) { const r3 = this.getRel(a.id, b.id); r3.op = clamp(r3.op - 3, -100, 100); }
    }
    x.races = x.races.filter(q => q.end == null || y - q.end < 300).slice(-20);
    if (y % 10 !== 7 || x.races.some(q => q.end == null) || this.maxEra < 4 || !r.chance(0.25)) return;
    const pw = this.powers();
    for (let i = 0; i < pw.length; i++) for (let j = i + 1; j < pw.length; j++) {
      const a = pw[i], b = pw[j], rl = rel(this, a, b);
      if (rl.op > -25 || rl.st === 'guerra' || !gap(this, 'race', 70)) continue;
      const k = Math.min(a.era, b.era) >= 7 && r.chance(0.5) ? 'tec' : 'arm';
      x.races.push({ a: a.id, b: b.id, y, k, lvl: 0, end: null });
      this.log(2, 'diplomacia', ['Comienza la carrera ', k === 'tec' ? 'tecnológica' : 'de armamento', ' entre ', this.art(a), this.rf(a), ' y ', this.art(b), this.rf(b), '.'], k === 'tec' ? 'Cada invento de uno era una amenaza para el otro: los sabios se convirtieron en soldados.' : `Cada barco que botaba ${nm(this, a)}, ${nm(this, b)} lo respondía con dos.`);
      return;
    }
  };

  // ═════════ congresos y repartos
  const _owe = P.onWarEnd;
  P.onWarEnd = function (war) {
    if (_owe) _owe.apply(this, arguments);
    try { this.congress(war); } catch (e) { console.error(e); }
  };
  P.congress = function (war) {
    const y = this.year, r = this.rng, x = X(this);
    if (war.type === 'civil' || war.type === 'independencia') return;
    const all = war.att.concat(war.def).map(id => this.factions[id]).filter(alive);
    const pw = this.powers(), pset = new Set(pw.map(p => p.id));
    const npow = all.filter(f => pset.has(f.id)).length;
    const dur = war.end - war.start;
    if (!(war.world || (npow >= 2 && dur >= 6 && all.length >= 4) || (npow >= 1 && all.length >= 6 && dur >= 10))) return;
    if (y - (x.lastCong || -999) < 70) return;
    x.lastCong = y;
    const winSide = war.winner === 'A' ? war.att : war.winner === 'D' ? war.def : null;
    const W = winSide ? this.factions[winSide[0]] : all[0];
    const L = winSide ? this.factions[(war.winner === 'A' ? war.def : war.att)[0]] : null;
    // la sede: una ciudad grande de un Estado neutral, o la capital del vencedor
    const neutral = this.factions.filter(f => f.alive && all.indexOf(f) < 0 && f.cities.length >= 2 && capOf(this, f)).sort((a, b) => (capOf(this, b).pop) - (capOf(this, a).pop))[0];
    const seat = (neutral && r.chance(0.6) ? capOf(this, neutral) : capOf(this, W)) || capOf(this, all[0]);
    if (!seat) return;
    const C = { id: x.cong.length, n: 'Congreso de ' + seat.name, c: seat.id, y, war: war.id, members: all.map(f => f.id), acts: [] };
    x.cong.push(C);
    const acts = [];
    // 1) un Estado tapón entre el vencedor y el vencido
    if (L && L.alive && L.cities.length >= 6 && r.chance(0.5)) {
      const border = L.cities.map(id => this.cities[id]).filter(c => c && c.alive && c.id !== L.capital && c.culture !== L.culture);
      const grp = (border.length >= 2 ? border : L.cities.map(id => this.cities[id]).filter(c => c && c.alive && c.id !== L.capital)).sort((a, b) => fdist(this, { capital: a.id }, W) - fdist(this, { capital: b.id }, W)).slice(0, 3);
      if (grp.length >= 2 && grp.length < L.cities.length - 2) {
        let nf = null; try { nf = this.spawnState(L, grp, 'principado', { origin: 'congreso', how: 'congreso' }); } catch (e) { console.error(e); }
        if (nf) { acts.push(['crea entre los dos un Estado tapón, ', this.art(nf), this.rf(nf)]); C.acts.push({ k: 'tapon', f: nf.id }); nf.guard = C.id; }
      }
    }
    // 2) restaura un Estado borrado por la guerra (si su gobierno en el exilio sigue vivo)
    const ex = (this.ppl && this.ppl.exiles || []).find(e => e.alive && e.y >= war.start && this.cities[e.cap] && this.cities[e.cap].alive);
    if (ex && !acts.length && r.chance(0.5)) {
      const cap = this.cities[ex.cap], own = this.factions[cap.faction], head = this.chars[ex.head];
      if (own && own.alive && own.cities.length >= 4 && head && head.died == null) {
        let nf = null; try { nf = this.spawnState(own, [cap], ex.gov || 'reino', { leader: head, how: 'restauracion', baseName: ex.base, seat: cap, religion: ex.rel, origin: 'congreso' }); } catch (e) { console.error(e); }
        if (nf) { ex.alive = false; ex.end = y; ex.back = nf.id; head.exile = null; acts.push(['restaura ', this.art(nf), this.rf(nf), ' y devuelve el trono a ', this.rp(head)]); C.acts.push({ k: 'restaura', f: nf.id }); }
      }
    }
    // 3) un orden nuevo, con sus reglas
    const RULES = [
      { k: 'equilibrio', n: 'el equilibrio de poder', d: 'ninguna potencia podrá imponerse sobre las demás' },
      { k: 'legitimidad', n: 'la legitimidad dinástica', d: 'los tronos vuelven a sus dueños legítimos' },
      { k: 'nacionalidades', n: 'el principio de las nacionalidades', d: 'cada pueblo tiene derecho a su propio Estado' },
      { k: 'colectiva', n: 'la seguridad colectiva', d: 'una agresión contra uno es una agresión contra todos' },
    ];
    const era = this.maxEra;
    const pool = RULES.filter(q => (q.k !== 'nacionalidades' || era >= 5) && (q.k !== 'colectiva' || era >= 6) && (q.k !== 'legitimidad' || era <= 6));
    const rule = r.pick(pool);
    const prev = x.order;
    if (prev && prev.y1 == null) prev.y1 = y;
    const O = { n: 'Orden de ' + seat.name, y0: y, y1: null, rule: rule.k, rn: rule.n, guards: pw.filter(p => all.indexOf(p) >= 0 || rel(this, p, W).st === 'alianza').map(p => p.id).slice(0, 5), cong: C.id };
    if (!O.guards.length) O.guards = [W.id];
    x.order = O; x.orders.push(O);
    C.rule = rule.k;
    for (const a of O.guards) for (const b of O.guards) if (a < b) { const rr = this.getRel(a, b); rr.op = clamp(rr.op + 20, -100, 100); }
    const e = this.log(3, 'diplomacia', [C.n + ': tras la ', this.rw(war), ', ' + all.length + ' Estados se sientan a redibujar el mundo', acts.length ? [': el congreso ', ...acts.map((a, i) => (i ? [' y ', ...a] : a)).flat()] : '', `. Nace el ${O.n}, fundado en ${rule.n}.`], `${cap1(rule.d)}: esa fue la regla que juraron los vencedores. ${prev && prev.y1 === y ? `El ${prev.n} había durado ${y - prev.y0} años.` : 'Las anteriores paces habían sido simples treguas; esta pretendía ser un sistema.'}`);
    if (e) e.great = true;
  };
  // el orden se mantiene o se rompe
  P.orderStep = function () {
    const x = X(this), O = x.order, y = this.year;
    if (!O || O.y1 != null) return;
    // una guerra entre guardianes lo rompe
    for (const w of this.wars) {
      if (!w.active || w.start < O.y0) continue;
      const ga = w.att.some(id => O.guards.indexOf(id) >= 0), gd = w.def.some(id => O.guards.indexOf(id) >= 0);
      if (ga && gd) {
        O.y1 = y; O.broken = w.id;
        this.log(2, 'diplomacia', ['La ', this.rw(w), ' rompe el ', O.n, ` tras ${y - O.y0} años: las potencias que debían guardarlo están en guerra entre sí.`], 'Los tratados seguían en los archivos; ya nadie los leía.');
        return;
      }
    }
    if (y % 10) return;
    // efectos de la regla
    if (O.rule === 'equilibrio') {
      const gs = O.guards.map(id => this.factions[id]).filter(alive); if (gs.length >= 2) { const top = gs.reduce((a, b) => (this.powerScore(b) > this.powerScore(a) ? b : a)); const avg = gs.reduce((s, f) => s + this.powerScore(f), 0) / gs.length; if (this.powerScore(top) > avg * 1.6) for (const g of gs) if (g !== top) { const rr = this.getRel(g.id, top.id); rr.op = clamp(rr.op - 4, -100, 100); } }
    } else if (O.rule === 'colectiva') {
      for (const w of this.wars) if (w.active && w.start >= y - 10) { const A = this.factions[w.att[0]]; if (A) for (const g of O.guards) if (g !== A.id) { const rr = this.getRel(g, A.id); rr.op = clamp(rr.op - 5, -100, 100); } }
    } else if (O.rule === 'nacionalidades') {
      for (const c of this.cities) if (c.alive && this.factions[c.faction] && this.factions[c.faction].culture !== c.culture) c.stability = Math.max(0.05, c.stability - 0.01);
    }
    if (y - O.y0 > 250 && this.rng.chance(0.08)) { O.y1 = y; O.faded = true; this.log(1, 'diplomacia', ['El ', O.n, ` se desvanece tras ${y - O.y0} años: ya nadie recuerda las reglas que lo fundaron.`]); }
  };
  // repartos: un Estado débil rodeado de potencias que se entienden
  P.partitionStep = function () {
    const y = this.year, r = this.rng;
    if (y % 10 !== 1 || this.maxEra < 3 || !r.chance(0.3)) return;
    const pw = this.powers(); if (pw.length < 2) return;
    for (const f of this.factions) {
      if (!f.alive || f.cities.length < 6 || pw.indexOf(f) >= 0) continue;
      const cs = f.cities.map(id => this.cities[id]).filter(c => c && c.alive);
      const st = cs.reduce((s, c) => s + c.stability, 0) / cs.length;
      if (st > 0.45) continue;
      const vs = pw.filter(p => (p.neighbors || []).indexOf(f.id) >= 0 && rel(this, p, f).st !== 'alianza' && (p.mil || 0) > (f.mil || 0) * 1.5);
      if (vs.length < 2) continue;
      if (rel(this, vs[0], vs[1]).op < 0 || rel(this, vs[0], vs[1]).st === 'guerra') continue;
      if (!gap(this, 'part', 120)) return;
      const n = (f.partitions = (f.partitions || 0) + 1);
      const taken = [];
      for (const p of vs.slice(0, 3)) {
        const pc = capOf(this, p); if (!pc) continue;
        const near = f.cities.map(id => this.cities[id]).filter(c => c && c.alive && c.id !== f.capital).sort((a, b) => Math.hypot(a.x - pc.x, a.y - pc.y) - Math.hypot(b.x - pc.x, b.y - pc.y)).slice(0, Math.max(1, Math.floor(f.cities.length / 4)));
        for (const c of near) { if (f.cities.length <= 2) break; this.transferCity(c, p, false); taken.push(c); }
      }
      if (!taken.length) return;
      for (const p of vs) for (const q of vs) if (p.id < q.id) { const rr = this.getRel(p.id, q.id); rr.op = clamp(rr.op + 10, -100, 100); }
      if (this.addMemory) try { this.addMemory(f.culture, 'reparto', 40, { tgt: vs[0].id }); } catch (e) { /* */ }
      const e = this.log(3, 'diplomacia', [`${ORD[Math.min(7, n - 1)]} reparto `, this.art(f) === 'la ' ? 'de la ' : 'del ', this.rf(f), ': ', ...vs.slice(0, 3).map((p, i) => [i ? (i === Math.min(3, vs.length) - 1 ? ' y ' : ', ') : '', this.art(p), this.rf(p)]).flat(), ` se quedan con ${taken.length} de sus ciudades sin disparar un tiro.`], `El Estado estaba demasiado dividido para defenderse y era demasiado débil para que alguien quisiera defenderlo. Sus vecinos lo decidieron todo en una mesa, con un mapa y una regla.`);
      if (e) e.great = true;
      return;
    }
  };

  // ═════════ organizaciones
  const orgName = (s, k, seat, extra) => ({ liga: `Liga de ${seat.name}`, aduana: `Unión Aduanera de ${seat.name}`, tribunal: `Tribunal de Arbitraje de ${seat.name}`, lengua: `Comunidad de los Pueblos ${extra}`, noal: `Movimiento de los No Alineados`, mundial: extra })[k];
  P.newOrg = function (k, members, seat, extra, why) {
    const x = X(this);
    const o = { id: x.orgs.length, k, n: orgName(this, k, seat, extra), y0: this.year, y1: null, members: members.map(f => f.id), seat: seat.id };
    x.orgs.push(o);
    for (const a of o.members) for (const b of o.members) if (a < b) { const rr = this.getRel(a, b); rr.op = clamp(rr.op + (k === 'liga' ? 20 : 10), -100, 100); }
    const lead = members.reduce((a, b) => (b.cities.length > a.cities.length ? b : a));
    o.lead = lead.id;
    const ART = { liga: 'la ', aduana: 'la ', tribunal: 'el ', lengua: 'la ', noal: 'el ' };
    this.log(2, 'diplomacia', [cap1(ART[k] || 'la ') + o.n + ': ', ...members.slice(0, 4).map((f, i) => [i ? (i === Math.min(4, members.length) - 1 ? ' y ' : ', ') : '', this.art(f), this.rf(f)]).flat(), members.length > 4 ? ` y otros ${members.length - 4} Estados` : '', ' firman su fundación en ', this.rc(seat), '.'], why);
    this.institutionFound?.('organization', o, seat.id);
    return o;
  };
  P.leagueRally = function (w) {
    if (w.type !== 'conquista' && w.type !== 'reclamacion') return;
    const A = this.factions[w.att[0]], D = this.factions[w.def[0]]; if (!A || !D) return;
    for (const o of X(this).orgs) {
      if (o.y1 != null || o.k !== 'liga' || o.members.indexOf(D.id) < 0 || o.members.indexOf(A.id) >= 0) continue;
      for (const id of o.members) if (id !== D.id) { const rr = this.getRel(id, A.id); rr.op = clamp(rr.op - 30, -100, 100); const m = this.factions[id]; if (m && m.alive) { const g = Math.min((m.gold || 0) * 0.1, 30); m.gold -= g; D.gold = (D.gold || 0) + g; } }
      if (gap(this, 'rally', 50)) this.log(1, 'diplomacia', ['Los miembros ' + (oa(o) === 'el ' ? 'del ' : 'de la ') + o.n, ' acuden en ayuda ', this.art(D) === 'la ' ? 'de la ' : 'del ', this.rf(D), ' con oro y voluntarios.']);
    }
  };
  P.orgStep = function () {
    const y = this.year, r = this.rng, x = X(this);
    // disolución
    for (const o of x.orgs) {
      if (o.y1 != null) continue;
      o.members = o.members.filter(id => alive(this.factions[id]));
      if (o.members.length < (o.k === 'tribunal' ? 3 : 2)) { o.y1 = y; if (gap(this, 'orgEnd', 20)) this.log(1, 'diplomacia', ['Se disuelve ' + oa(o) + o.n + `, tras ${y - o.y0} años.`]); }
    }
    if (y % 10 !== 9) return;
    const pw = this.powers(), era = this.maxEra;
    const inOrg = (f, k) => x.orgs.some(o => o.y1 == null && o.k === k && o.members.indexOf(f.id) >= 0);
    // ligas defensivas contra una potencia que crece
    if (pw.length && era >= 2 && r.chance(0.12) && gap(this, 'liga', 80)) {
      const p = pw[0];
      const fear = (p.neighbors || []).map(id => this.factions[id]).filter(f => f && f.alive && f.overlord < 0 && f.cities.length <= p.cities.length / 2 && rel(this, f, p).op < 0 && !inOrg(f, 'liga'));
      if (fear.length >= 3) {
        const seat = capOf(this, fear.reduce((a, b) => (b.cities.length > a.cities.length ? b : a)));
        if (seat) this.newOrg('liga', fear.slice(0, 6), seat, null, `Ninguno de ellos podía resistir solo a ${nm(this, p)}. Juraron que una invasión contra uno sería una invasión contra todos.`);
      }
    }
    // uniones aduaneras entre vecinos que comercian
    if (era >= 5 && r.chance(0.12) && gap(this, 'aduana', 90)) {
      const cand = this.factions.filter(f => f.alive && f.overlord < 0 && !inOrg(f, 'aduana') && f.cities.length >= 2);
      for (const f of cand) {
        const ns = (f.neighbors || []).map(id => this.factions[id]).filter(g => g && g.alive && !inOrg(g, 'aduana') && (rel(this, f, g).trade || 0) >= 2 && rel(this, f, g).op > 10);
        if (ns.length >= 2) { const seat = capOf(this, f); if (seat) { this.newOrg('aduana', [f, ...ns.slice(0, 4)], seat, null, 'Los aduaneros de las fronteras interiores se quedaron sin trabajo; los mercaderes, con el doble.'); break; } }
      }
    }
    // tribunal de arbitraje (tras la organización mundial, o con varias potencias en paz)
    if (era >= 6 && !x.orgs.some(o => o.y1 == null && o.k === 'tribunal') && r.chance(0.1) && gap(this, 'tribunal', 150)) {
      const mem = this.factions.filter(f => f.alive && f.era >= 6 && f.cities.length >= 2 && !(f.gov === 'regimen' || f.gov === 'junta'));
      if (mem.length >= 5) { const L = this.league && this.league.y1 == null ? this.cities[this.league.city] : null; const seat = (L && L.alive ? L : null) || capOf(this, mem.reduce((a, b) => (b.cities.length < a.cities.length ? b : a))); if (seat) this.newOrg('tribunal', mem.slice(0, 20), seat, null, 'Jueces de muchos países, que no respondían ante ningún rey, decidirían las disputas entre Estados. Las potencias firmaron convencidas de que nunca les tocaría a ellas.'); }
    }
    // comunidades de lengua: los Estados que comparten una familia cultural
    if (era >= 6 && r.chance(0.1) && gap(this, 'lengua', 120)) {
      const by = new Map();
      for (const f of this.factions) { if (!f.alive || f.cities.length < 1) continue; const u = this.cultures[f.culture]; if (!u) continue; const k = u.family; let a = by.get(k); if (!a) by.set(k, a = []); a.push(f); }
      for (const [fam, fs] of by) {
        if (fs.length < 3 || x.orgs.some(o => o.y1 == null && o.k === 'lengua' && o.fam === fam)) continue;
        const u = this.cultures[fam] || this.cultures[fs[0].culture];
        const lead = fs.reduce((a, b) => (b.cities.length > a.cities.length ? b : a)), seat = capOf(this, lead);
        if (!seat) continue;
        const o = this.newOrg('lengua', fs.slice(0, 10), seat, u.name, `Hablaban lenguas hermanas, nacidas de la de ${u.name}. Sus poetas y sus maestros fueron los primeros en cruzar las fronteras.`);
        o.fam = fam;
        break;
      }
    }
    // no alineados durante la guerra fría
    const C = this.cold;
    if (C && C.y1 == null && !x.orgs.some(o => o.y1 == null && o.k === 'noal') && r.chance(0.2)) {
      const mem = this.factions.filter(f => f.alive && f.era >= 6 && f.cities.length >= 2 && (f.bloc == null || f.bloc < 0) && f.id !== C.a && f.id !== C.b && f.overlord < 0);
      if (mem.length >= 4) {
        const seat = capOf(this, mem.reduce((a, b) => (b.cities.length > a.cities.length ? b : a)));
        if (seat) { const o = this.newOrg('noal', mem.slice(0, 16), seat, null, `No querían elegir entre ${nm(this, this.factions[C.a])} y ${nm(this, this.factions[C.b])}. Juntos, eran demasiados para que ninguno de los dos se atreviera a ignorarlos.`); o.cold = C.id; }
      }
    }
    for (const o of x.orgs) if (o.k === 'noal' && o.y1 == null && C && (C.y1 != null || C.id !== o.cold)) { o.y1 = y; }
  };
  // las uniones aduaneras aumentan los ingresos de sus miembros
  const _ts = P.tradeStep;
  P.tradeStep = function () {
    const res = _ts.apply(this, arguments);
    try { for (const o of (this.sph ? this.sph.orgs : [])) if (o.y1 == null && o.k === 'aduana') for (const id of o.members) { const f = this.factions[id]; if (f && f.alive && f.income) { const d = f.income * 0.04; f.income += d; f.gold += d; } } } catch (e) { console.error(e); }
    return res;
  };

  // ═════════ gancho anual
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const run = (k, fn) => { try { fn(); } catch (e) { console.error(k, e); } };
    run('sph', () => this.sphereStep());
    run('proxy', () => this.proxyStep());
    run('crisis', () => this.crisisStep2());
    run('race', () => this.raceStep());
    run('order', () => this.orderStep());
    run('part', () => this.partitionStep());
    run('org', () => this.orgStep());
  };

  // ═════════ interfaz
  const insBefore = (h, mark, b) => { const i = h.indexOf(mark); return i >= 0 ? h.slice(0, i) + b + h.slice(i) : null; };
  const COL = { mil: '#e0483a', eco: '#e0c060', rel: '#b08ee0', cul: '#6fb0e0', ide: '#8fd08a' };
  if (U) {
    U.sphHTML = function (f) {
      const s = this.sim, x = s.sph; if (!x) return '';
      let h = '';
      const isPow = x.pow.indexOf(f.id) >= 0;
      if (isPow) {
        const cl = s.clientsOf(f);
        h += `<h3>INFLUENCIA</h3><div class="banner good">Gran potencia${x.pow[0] === f.id ? ' · la primera del mundo' : ''}</div>`;
        if (cl.length) h += `<div class="small">En su órbita (${cl.length}): ${cl.slice(0, 10).map(g => this.lf(g)).join(', ')}${cl.length > 10 ? '…' : ''}</div>`;
      } else if (f.sph && f.sph.p >= 0 && s.factions[f.sph.p] && s.factions[f.sph.p].alive) {
        const p = s.factions[f.sph.p], d = f.sph.d || s.influence(p, f);
        h += `<h3>INFLUENCIA</h3><div class="row"><span class="grow">En la órbita de</span><span class="num">${this.lf(p)} <span class="muted small">· desde ${fy(f.sph.y)}</span></span></div>`;
        for (const D of DIMS) if (d[D.k] > 0) h += `<div class="row sph-row"><span class="grow small">${D.n}</span><span class="num small">${d[D.k]}</span></div><div class="phbar"><i style="width:${d[D.k]}%;background:${COL[D.k]}"></i></div>`;
      }
      const orgs = x.orgs.filter(o => o.y1 == null && o.members.indexOf(f.id) >= 0);
      const L = s.league && s.league.y1 == null && s.league.members.indexOf(f.id) >= 0 ? s.league : null;
      if (orgs.length || L) {
        h += '<h3>ORGANIZACIONES</h3>';
        if (L) h += `<div class="row"><span class="grow">${esc(L.n)}</span><span class="num small">desde ${fy(L.y0)}</span></div>`;
        for (const o of orgs) h += `<div class="row"><span class="grow">${esc(o.n)}${o.lead === f.id ? ' <span class="muted small">(la encabeza)</span>' : ''}</span><span class="num small">${o.members.length} miembros · ${fy(o.y0)}</span></div>`;
      }
      const cr = x.crises.filter(c => c.end == null && (c.a === f.id || c.b === f.id || c.over === f.id));
      for (const c of cr) h += `<div class="banner" style="color:#e8964a">Crisis de ${esc(c.n)} en curso</div>`;
      const rc = x.races.filter(q => q.end == null && (q.a === f.id || q.b === f.id));
      for (const q of rc) { const o = s.factions[q.a === f.id ? q.b : q.a]; h += `<div class="small" style="color:#e8964a">Carrera ${q.k === 'tec' ? 'tecnológica' : 'de armamento'} con ${this.lf(o)} desde ${fy(q.y)}</div>`; }
      return h;
    };
    const _pf = U.pFaction;
    U.pFaction = function (f) {
      const h = _pf.call(this, f); if (!f || !f.alive) return h;
      try { const b = this.sphHTML(f); if (!b) return h; return insBefore(h, '<h3>CIUDADES', b) || h + b; } catch (e) { console.error(e); return h; }
    };
    const _rw = U.renderWorld;
    U.renderWorld = function () {
      _rw.apply(this, arguments);
      try {
        const s = this.sim, root = document.getElementById('tab-world'); if (!s || !root || !s.sph) return;
        const old = root.querySelector('.sph-now'); if (old) old.remove();
        const x = s.sph, pw = x.pow.map(id => s.factions[id]).filter(alive);
        if (pw.length < 2) return;
        let h = `<div class="sph-now modern-now"><h3>${PX.ico ? PX.ico('globe') : ''} ORDEN MUNDIAL</h3>`;
        if (x.order && x.order.y1 == null) h += `<div class="mn-row">${esc(x.order.n)} <span class="muted small">· ${esc(x.order.rn)} · desde ${fy(x.order.y0)}</span></div>`;
        h += pw.map(p => `<div class="row"><span class="grow">${this.lf(p)}</span><span class="num small">${s.clientsOf(p).length} en su órbita</span></div>`).join('');
        for (const c of x.crises.filter(q => q.end == null)) h += `<div class="small" style="color:#e8964a">Crisis de ${esc(c.n)}</div>`;
        const orgs = x.orgs.filter(o => o.y1 == null);
        if (orgs.length) h += `<div class="small muted">${orgs.slice(0, 6).map(o => esc(o.n) + ' (' + o.members.length + ')').join(' · ')}</div>`;
        h += '</div>';
        const anchor = root.querySelector('.coin-now') || root.querySelector('.merch-now') || root.querySelector('.eco-now') || root.querySelector('.protag') || root.querySelector('.figsec');
        if (anchor) anchor.insertAdjacentHTML('beforebegin', h); else root.insertAdjacentHTML('beforeend', h);
      } catch (e) { console.error(e); }
    };
  }
})();
