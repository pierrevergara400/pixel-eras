// PIXEL ERAS · fase 13, bloque 2: la era moderna no se congela.
// Guerra fría y bloques, guerras subsidiarias, grandes guerras mundiales y la organización que nace de ellas,
// descolonización, crisis económicas y del clima, y gobiernos que no pueden ser todos iguales.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype;
  const ORD = ['Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta', 'Séptima'];

  P.greatPowers = function () {
    return this.factions.filter(f => f.alive && f.era >= 7 && f.cities.length >= 12 && f.overlord < 0).sort((a, b) => b.cities.length - a.cities.length);
  };
  const ideoN = k => (k && PX.IDEO && PX.IDEO[k] ? PX.IDEO[k].n.toLowerCase() : 'sus propias ideas');

  // ── la guerra fría
  P.coldStep = function () {
    const r = this.rng, y = this.year;
    const C = this.cold;
    if (!C || C.y1 != null) {
      if (y - ((C && C.y1) || 0) < 160) return;
      const gp = this.greatPowers().slice(0, 4);
      let pair = null;
      for (let i = 0; i < gp.length && !pair; i++) for (let j = i + 1; j < gp.length; j++) {
        const a = gp[i], b = gp[j];
        if (!a.ideo || !b.ideo || a.ideo === b.ideo || Math.min(a.cities.length, b.cities.length) < Math.max(a.cities.length, b.cities.length) * 0.5) continue;
        const rl = this.peekRel(a.id, b.id); if (rl && rl.st === 'alianza') continue;
        pair = [a, b]; break;
      }
      if (!pair || !r.chance(0.2)) return;
      const [a, b] = pair;
      const c = { id: (this.colds || (this.colds = [])).length, a: a.id, b: b.id, y0: y, y1: null, n: `la Guerra Fría entre ${a.baseName} y ${b.baseName}`, ma: [], mb: [], proxies: 0, len: r.int(55, 110) };
      this.colds.push(c); this.cold = c;
      this.alignBlocs(c);
      for (const x of [a.id, ...c.ma]) for (const z of [b.id, ...c.mb]) { const rl = this.getRel(x, z); rl.op = Math.min(rl.op, -25); }
      this.log(3, 'diplomacia', ['Comienza la Guerra Fría entre ', this.rf(a), ' y ', this.rf(b), `: el mundo se parte en dos bloques (${c.ma.length + 1} y ${c.mb.length + 1} Estados).`],
        `El ${ideoN(a.ideo)} contra el ${ideoN(b.ideo)}. Ninguna de las dos potencias se atrevía a atacar a la otra: lo que se disputaban era el resto del mundo, ciudad por ciudad, con espías, dinero y armas prestadas.`);
      return;
    }
    const a = this.factions[C.a], b = this.factions[C.b];
    this.alignBlocs(C);
    // guerras subsidiarias: los pequeños luchan por los grandes
    if (r.chance(0.35)) {
      const pairs = [];
      for (const xi of C.ma) { const x = this.factions[xi]; if (!x || !x.alive) continue; for (const zi of x.neighbors) if (C.mb.indexOf(zi) >= 0) { const rl = this.peekRel(xi, zi); if (!rl || rl.st !== 'guerra') pairs.push([x, this.factions[zi]]); } }
      if (pairs.length) {
        const [x, z] = r.pick(pairs);
        const [A, D] = r.chance(0.5) ? [x, z] : [z, x];
        const pa = C.ma.indexOf(A.id) >= 0 ? a : b, pd = pa === a ? b : a;
        this.startWar([A], [D], 'conquista', { cause: { k: 'subsidiaria', why: `${pa.name} armaba a ${A.name}; ${pd.name}, a ${D.name}. Ninguna de las dos potencias quería luchar en su propio suelo.` } });
        C.proxies++;
      }
    }
    // el final
    const over = !a.alive || !b.alive || a.ideo === b.ideo || (y - C.y0 >= 30 && (a.cities.length < b.cities.length * 0.4 || b.cities.length < a.cities.length * 0.4)) || y - C.y0 >= C.len;
    if (!over) return;
    C.y1 = y;
    const sa = (a.alive ? a.cities.length : 0) + C.ma.reduce((s, id) => s + (this.factions[id] && this.factions[id].alive ? this.factions[id].cities.length : 0), 0);
    const sb = (b.alive ? b.cities.length : 0) + C.mb.reduce((s, id) => s + (this.factions[id] && this.factions[id].alive ? this.factions[id].cities.length : 0), 0);
    const W = !b.alive || (a.alive && sa >= sb) ? a : b, L = W === a ? b : a;
    C.winner = W.id;
    this.log(3, 'diplomacia', ['Termina la Guerra Fría: ', this.art(W), this.rf(W), ' se impone a ', this.art(L), this.rf(L), ` tras ${y - C.y0} años y ${C.proxies} guerras subsidiarias.`],
      !L.alive ? `${L.name} ya no existía para seguir compitiendo.` : L.ideo === W.ideo ? `${L.name} acabó adoptando las ideas de su rival: no quedaba nada por lo que pelear.` : `${L.name} no pudo seguir pagando la carrera: su bloque se deshizo y sus aliados cambiaron de bando.`);
  };
  P.alignBlocs = function (C) {
    const a = this.factions[C.a], b = this.factions[C.b];
    C.ma = []; C.mb = [];
    for (const f of this.factions) {
      if (!f.alive || f === a || f === b || f.era < 6) { if (f.alive) f.bloc = f === a ? C.a : f === b ? C.b : -1; continue; }
      let side = -1;
      const ra = this.peekRel(f.id, a.id), rb = this.peekRel(f.id, b.id);
      if (f.overlord === a.id || (ra && ra.st === 'alianza')) side = a.id;
      else if (f.overlord === b.id || (rb && rb.st === 'alianza')) side = b.id;
      else if (f.ideo && f.ideo === a.ideo) side = a.id;
      else if (f.ideo && f.ideo === b.ideo) side = b.id;
      f.bloc = side;
      if (side === a.id) C.ma.push(f.id); else if (side === b.id) C.mb.push(f.id);
    }
  };

  // ── las grandes guerras
  const _sw = P.startWar;
  P.startWar = function (att, def, type, extra) {
    const A = att[0], D = def[0], L = this.league;
    // la organización internacional media entre sus miembros
    if (L && L.y1 == null && (type === 'conquista' || type === 'reclamacion') && !(extra && extra.world) && L.members.indexOf(A.id) >= 0 && L.members.indexOf(D.id) >= 0 && this.rng.chance(0.4)) {
      L.saved = (L.saved || 0) + 1;
      const event = L.saved % 4 === 1 ? this.log(2, 'diplomacia', [L.n, ' media entre ', this.rf(A), ' y ', this.rf(D), ' y evita una guerra.'], 'Los delegados discutieron durante meses en su gran salón; al final, nadie quiso cargar con la culpa de romper la paz.') : undefined;
      this.strategyWarVeto?.(extra, 'mediación internacional', event);
      return null;
    }
    if (type === 'conquista' && !(extra && extra.world) && D.parent >= 0 && D.founded > 1 && this.year - D.founded < 25 && A.id !== D.parent && this.rng.chance(0.65)) {
      this.strategyWarVeto?.(extra, 'protección de la independencia reciente');
      return null;
    }
    const w = _sw.call(this, att, def, type, extra);
    if (!w) return w;
    const gp = this.greatPowers();
    const big = f => gp.indexOf(f) >= 0;
    const ga = w.att.filter(id => big(this.factions[id])).length, gd = w.def.filter(id => big(this.factions[id])).length;
    const lead = big(A) && big(D);
    if ((extra && extra.world) || (lead && ga + gd >= 4 && w.att.length + w.def.length >= 9 && this.year - (this.lastWW || -999) >= 150)) { this.lastWW = this.year; this.makeWorldWar(w); }
    return w;
  };
  P.makeWorldWar = function (w) {
    const n = (this.worldWars = (this.worldWars || 0) + 1);
    const old = w.name;
    w.name = `${ORD[Math.min(ORD.length - 1, n - 1)]} Gran Guerra`;
    w.world = true; w.wwDead = 0;
    for (let i = this.chron.length - 1; i >= 0 && i > this.chron.length - 6; i--) for (const p of this.chron[i].parts) if (p && p.k === 'w' && p.id === w.id) p.n = w.name;
    const A = this.factions[w.att[0]], D = this.factions[w.def[0]];
    this.log(3, 'guerra', ['Estalla la ', this.rw(w), ': ', this.rf(A), ' y ', this.rf(D), ` arrastran a ${w.att.length + w.def.length} Estados a la guerra.`],
      `Lo que empezó como ${old} se extendió por las alianzas como un incendio por un bosque seco. Por primera vez${n > 1 ? ' desde la anterior' : ''}, ninguna ciudad del mundo estaba lejos del frente.`);
  };
  P.worldWarStep = function () {
    const r = this.rng, y = this.year;
    for (const w of this.wars) {
      if (!w.world) continue;
      if (w.active) {
        // las bajas de una guerra total
        for (const id of w.att.concat(w.def)) { const f = this.factions[id]; if (!f || !f.alive) continue; for (const cid of f.cities) { const c = this.cities[cid]; const l = Math.round(c.pop * 0.012); c.pop -= l; w.wwDead += l; } }
        continue;
      }
      if (w.wwDone) continue;
      w.wwDone = true;
      const all = w.att.concat(w.def).filter(id => this.factions[id] && this.factions[id].alive);
      const host = this.cities[(this.factions[w.winner === 'D' ? w.def[0] : w.att[0]] || {}).capital] || this.cities.find(c => c.alive && c.level >= 4);
      const nm = host ? r.pick([`la Sociedad de Naciones de ${host.name}`, `la Concordia de ${host.name}`, `la Asamblea de los Pueblos de ${host.name}`, `la Liga de la Paz de ${host.name}`]) : 'la Asamblea de los Pueblos';
      // la crónica del final ya existe: se le añaden los muertos
      for (let i = this.chron.length - 1; i >= 0 && i > this.chron.length - 40; i--) { const e = this.chron[i]; if (/^Termina la /.test(e.parts[0]) && e.parts.some(p => p && p.k === 'w' && p.id === w.id)) { e.parts.push(` Murieron ${PX.fmtNum(w.wwDead)} personas.`); break; } }
      const members = this.factions.filter(f => f.alive && f.era >= 6).map(f => f.id);
      if (this.league && this.league.y1 == null) { this.league.members = members; this.league.wars = (this.league.wars || 0) + 1; continue; }
      this.league = { n: nm.charAt(0).toUpperCase() + nm.slice(1), y0: y, y1: null, members, city: host ? host.id : -1, after: w.id };
      const event = this.log(3, 'diplomacia', ['De las cenizas de la ', this.rw(w), ` nace ${nm}: ${members.length} Estados prometen hablar antes de disparar.`],
        `«Nunca más», juraron los que sobrevivieron a ${PX.fmtNum(w.wwDead)} muertos. Construyeron un gran salón donde los Estados del mundo se sentarían a discutir.`);
      this.institutionFound?.('organization', this.league, host?.id ?? null, null, event);
    }
    // una guerra mundial también puede nacer de golpe entre las potencias enfrentadas
    const C = this.cold;
    if (y - (this.lastWW || -999) < 150 || this.wars.some(w => w.world && w.active)) return;
    if (!r.chance(C && C.y1 == null ? 0.0012 : 0.0025)) return;
    const gp = this.greatPowers().slice(0, 5);
    let pair = null;
    for (let i = 0; i < gp.length && !pair; i++) for (let j = i + 1; j < gp.length; j++) { const rl = this.peekRel(gp[i].id, gp[j].id); if (gp[i].ideo !== gp[j].ideo && (!rl || rl.st !== 'alianza')) { pair = [gp[i], gp[j]]; break; } }
    if (!pair) return;
    const [a, b] = pair;
    const side = (lead, other) => [lead].concat(this.factions.filter(f => f.alive && f !== lead && f !== other && f.era >= 6 && (f.bloc === lead.id || f.overlord === lead.id || (this.peekRel(f.id, lead.id) || {}).st === 'alianza')).slice(0, 8));
    this.lastWW = y;
    this.startWar(side(a, b), side(b, a), 'conquista', { world: true, cause: { k: 'mundial', why: `${a.name} y ${b.name} llevaban años armándose el uno contra el otro. Bastó un incidente en la frontera para que todas las alianzas se activaran a la vez.` } });
  };

  // ── descolonización: los imperios de ultramar se deshacen
  P.decolonStep = function () {
    const r = this.rng;
    let nat = 0, n = 0; for (const f of this.factions) if (f.alive && f.era >= 6) { n++; if (f.ideo === 'nacionalismo') nat++; }
    const push = n ? nat / n : 0;
    if (this.year - (this._lastDecol || -999) < 15) return;
    for (const f of this.factions) {
      if (!f.alive || f.era < 7 || f.cities.length < 6) continue;
      const cap = this.cities[f.capital]; if (!cap) continue;
      const by = {};
      for (const id of f.cities) { const c = this.cities[id]; if (c.alive && c.land !== cap.land) (by[c.land] || (by[c.land] = [])).push(c); }
      for (const land in by) {
        const g = by[land]; if (g.length < 2) continue;
        const dk = (this.decolY || (this.decolY = {}));
        if (this.year - (dk[f.id + ':' + land] || -999) < 400) continue;
        if (!r.chance(0.015 + push * 0.05 + (f.decay || 0) * 0.03)) continue;
        const seed = g.sort((a, b) => b.pop - a.pop)[0];
        this.decolonized = (this.decolonized || 0) + 1; dk[f.id + ':' + land] = this.year; this._lastDecol = this.year;
        this.secede(f, seed, g.slice(0, 12), true);
        return;
      }
    }
  };

  // ── crisis del mundo moderno
  P.crisisStep = function () {
    const r = this.rng, y = this.year, le = this.leadingEra();
    const K = this.crisis;
    if (K && K.y1 >= y) return;
    if (K && K.y1 < y && !K.done) {
      K.done = true;
      this.log(2, 'desastre', ['Termina ', K.n, '.'], K.k === 'economica' ? 'Las fábricas volvieron a abrir, poco a poco. Pero muchos ya no confiaban en los gobiernos que los habían dejado caer.' : 'El mundo aprendió a vivir con menos.');
    }
    if (y - ((K && K.y0) || 0) < 180) return;
    if (le >= 7 && r.chance(0.004)) {
      const banks = this.cities.filter(c => c.alive && c.bank).sort((a, b) => b.pop - a.pop);
      const c = banks[0] || this.cities.filter(x => x.alive).sort((a, b) => b.pop - a.pop)[0];
      this.crisis = { k: 'economica', n: `la Gran Depresión de ${y}`, y0: y, y1: y + r.int(8, 16), c: c ? c.id : -1 };
      for (const f of this.factions) if (f.alive && f.era >= 7) f.gold *= 0.5;
      this.log(3, 'desastre', ['Estalla la Gran Depresión: quiebran los bancos de ', c ? this.rc(c) : 'las grandes ciudades', ' y la ruina se extiende por todo el mundo industrial.'],
        'Durante años se había prestado sin medida y se había especulado con todo. Cuando el primer banco cerró sus puertas, los demás cayeron como fichas de dominó: millones de obreros se quedaron sin trabajo.');
    }
  };
  P.climateStep = function () {
    const y = this.year, r = this.rng;
    const e8 = (this.eraFirstY || [])[8];
    if (e8 == null) return;
    const Cl = this.climate;
    if (!Cl) {
      if (y - e8 < 150 || !r.chance(0.08)) return;
      this.climate = { y0: y, y1: null, lost: 0, deaths: 0 };
      this.log(3, 'desastre', ['Los sabios de todo el mundo lo confirman: el clima está cambiando. Los veranos son más largos, el mar sube y las cosechas fallan.'], 'Siglos de fábricas, carbón y motores habían llenado el aire de humo. Lo que se había ganado tan deprisa empezaba a cobrarse su precio.');
      return;
    }
    if (Cl.y1 != null) return;
    if (Cl.deaths == null) Cl.deaths = Cl.lost || 0;
    for (const c of this.cities) {
      const exposed = c.coastal === true || c.coast === true || (Number.isInteger(c.port) && c.port >= 0);
      if (!c.alive || !exposed) continue;
      const deaths = Math.min(c.pop, Math.round(c.pop * 0.02));
      c.pop -= deaths;
      Cl.deaths += deaths;
    }
    Cl.lost = Cl.deaths;
    let tec = 0, n = 0; for (const f of this.factions) if (f.alive && f.era >= 8) { n++; if (f.ideo === 'tecnocracia') tec++; }
    if (y - Cl.y0 >= 100 && (n && tec / n > 0.3 || y - Cl.y0 >= 220) && r.chance(0.15)) {
      Cl.y1 = y;
      const c = this.league && this.cities[this.league.city];
      this.log(3, 'desastre', [c ? ['Los Acuerdos de ', this.rc(c)] : 'Un gran acuerdo mundial', ` frenan el cambio del clima, tras ${y - Cl.y0} años y ${PX.fmtNum(Cl.deaths)} muertes en las costas.`], 'Ingenieros, gobiernos y pueblos enteros cambiaron su manera de vivir. El mar dejó de subir, aunque muchas ciudades costeras ya no volvieron a ser lo que eran.');
    }
  };

  // efectos de las crisis
  const _st = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _st.call(this, f, c);
    const K = this.crisis;
    if (K && K.y1 >= this.year && f.era >= 7) s -= 0.1;
    if (this.climate && this.climate.y1 == null && f.era >= 8) s -= 0.03;
    return s;
  };

  // ── nadie puede ser igual a todos: ningún gobierno pasa del 40%
  const ALT = { federacion: ['republica', 'constitucional', 'popular'], republica: ['constitucional', 'popular', 'federacion', 'junta'], constitucional: ['republica', 'federacion', 'regimen'], popular: ['republica', 'regimen'], regimen: ['junta', 'popular'], junta: ['regimen', 'republica'] };
  const _cg = P.changeGov;
  P.changeGov = function (f, g, how, why) {
    if (how !== 'down' && ALT[g] && f.era >= 6) {
      const alive = this.factions.filter(x => x.alive && x.era >= 6 && x !== f);
      if (alive.length >= 5) {
        const share = k => alive.filter(x => x.gov === k).length / alive.length;
        if (share(g) >= 0.4) { const alt = ALT[g].filter(k => PX.GOV[k] && share(k) < 0.3); if (alt.length) g = alt[this.rng.int(0, alt.length - 1)]; }
      }
    }
    return _cg.call(this, f, g, how, why);
  };

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    if (this.leadingEra() < 7) return;
    const y = this.year;
    if (y % 10 === 8) this.coldStep();
    if (y % 10 === 2) this.decolonStep();
    if (y % 10 === 5) this.climateStep();
    this.worldWarStep();
    this.crisisStep();
  };

  // ───────── interfaz: el estado del mundo moderno en «Ahora»
  const U = PX.UI && PX.UI.prototype; if (!U) return;
  const _rw = U.renderWorld;
  U.renderWorld = function () {
    _rw.call(this);
    const s = this.sim, el = document.getElementById('tab-world'); if (!el) return;
    const old = el.querySelector('.modern-now'); if (old) old.remove();
    const rows = [];
    const C = s.cold;
    if (C && C.y1 == null) rows.push(`${PX.ico ? PX.ico('split') : ''} <b>Guerra Fría</b> desde ${C.y0}: ${this.lf(s.factions[C.a])} (${C.ma.length + 1}) contra ${this.lf(s.factions[C.b])} (${C.mb.length + 1}) · ${C.proxies} guerras subsidiarias`);
    const ww = s.wars.find(w => w.world && w.active);
    if (ww) rows.push(`${PX.ico ? PX.ico('war') : ''} ${this.lw(ww)} desde ${ww.start}: ${ww.att.length + ww.def.length} Estados`);
    if (s.crisis && s.crisis.y1 >= s.year) rows.push(`${PX.ico ? PX.ico('coin') : ''} <b>${s.crisis.n.charAt(0).toUpperCase() + s.crisis.n.slice(1)}</b>`);
    if (s.climate && s.climate.y1 == null) rows.push(`${PX.ico ? PX.ico('globe') : ''} <b>Cambio del clima</b> desde ${s.climate.y0}`);
    if (s.league && s.league.y1 == null) rows.push(`${PX.ico ? PX.ico('pol') : ''} <b>${s.league.n}</b> desde ${s.league.y0}`);
    const dk = (s.darkAges || []).filter(d => d.y1 == null);
    for (const d of dk) rows.push(`${PX.ico ? PX.ico('hourglass') : ''} <b>${d.n.charAt(0).toUpperCase() + d.n.slice(1)}</b> desde ${d.y0}`);
    if (!rows.length) return;
    const box = document.createElement('div'); box.className = 'modern-now';
    box.innerHTML = `<h3>${PX.ico ? PX.ico('globe') : ''} EL MUNDO HOY</h3>` + rows.map(x => `<div class="mn-row">${x}</div>`).join('');
    const anchor = el.querySelector('.cent-now') || el.querySelector('.figsec') || el.querySelector('h3');
    if (anchor) anchor.parentNode.insertBefore(box, anchor); else el.appendChild(box);
  };
})();
