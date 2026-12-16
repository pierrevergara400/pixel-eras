// Fase 14 · la corte: regencias, rivalidades, amistades, bastardos y pretendientes.
// Un rey niño gobierna por boca de un regente, que a veces no quiere soltar el poder.
// Los personajes se odian y se quieren, y eso se nota en la política. Los hijos ilegítimos y las casas depuestas
// esperan su momento para reclamar el trono.
(function () {
  const P = PX.Sim.prototype, U = PX.UI.prototype, GOV = PX.GOV;
  const has = (a, k) => a && a.indexOf(k) >= 0;
  const alive = c => c && c.died == null;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const hijo = c => c.female ? 'hija' : 'hijo';

  // ═════════ regencias
  P.pickRegent = function (f, king) {
    const y = this.year, r = this.rng;
    const free = c => alive(c) && this.age(c) >= 20 && !(c.rulerOf >= 0 && c.reignEnd == null) && c.id !== king.id;
    const mo = this.chars[king.mother], fa = this.chars[king.father];
    if (free(mo) && r.chance(0.8)) return [mo, 'madre'];
    if (free(fa) && r.chance(0.8)) return [fa, 'padre'];
    const pred = this.chars[king.pred];
    if (pred) {
      const uncles = this.living.map(id => this.chars[id]).filter(c => free(c) && c.court === f.id && c.id !== pred.id && ((c.father >= 0 && c.father === pred.father) || (c.mother >= 0 && c.mother === pred.mother)));
      if (uncles.length && r.chance(0.7)) return [uncles.sort((a, b) => a.born - b.born)[0], king.female ? (uncles[0].female ? 'tía' : 'tío') : (uncles[0].female ? 'tía' : 'tío')];
    }
    const cul = this.cultures[f.culture];
    const house = f.nobles.length ? this.houses[r.pick(f.nobles)] : this.newHouse(f, cul, null, true);
    const ch = this.newChar({ f, house, female: r.chance(0.25), born: y - r.int(35, 60), culture: cul, court: f.id, traits: [r.pick(['ambicioso', 'justo', 'diplomatico', 'cruel', 'diligente'])], boost: 'ste' });
    ch.role = ch.female ? 'Gran Señora del reino' : 'Gran Señor del reino';
    return [ch, 'noble'];
  };
  P.startRegency = function (f, king) {
    const [rg, kind] = this.pickRegent(f, king);
    f.regency = { regent: rg.id, king: king.id, y: this.year, until: king.born + 16, kind };
    rg.regentOf = f.id;
    const age = this.age(king);
    rg.deeds.push(`Fue regente de ${f.name} durante la minoría de ${king.name} (desde el año ${this.year}).`);
    const why = { madre: `La reina madre tomó las riendas del reino hasta que ${king.name} pudiera gobernar.`, padre: `${rg.name} gobernó en nombre de su ${hijo(king)}.`, tío: `El hermano del difunto soberano se hizo cargo del reino: un tío ambicioso junto a un trono vacío.`, tía: `La hermana del difunto soberano se hizo cargo del reino.`, noble: `Sin familia que pudiera gobernar, el consejo eligió a ${rg.name}, de la Casa ${(this.houses[rg.house] || {}).name || 'noble'}, el señor más poderoso de la corte.` }[kind];
    this.log(f.cities.length >= 6 ? 2 : 1, 'dinastia', [this.rp(rg), ` gobierna ${this.art(f) === 'el ' ? 'el' : 'la'} `, this.rf(f), ' como regente: ', this.rp(king), ` solo tiene ${age} año${age === 1 ? '' : 's'}.`], why);
  };
  const _setRuler = P.setRuler;
  P.setRuler = function (f, ch, quiet) {
    if (f.regency && f.regency.king !== ch.id) this.endRegency(f, null);
    _setRuler.call(this, f, ch, quiet);
    if (this.year > 30 && !this.isElective(f) && this.age(ch) < 16 && f.cities.length >= 2) this.startRegency(f, ch);
    // la casa depuesta deja pretendientes
    if (this.year > 30 && (ch.how === 'usurpacion' || ch.how === 'rebelion') && ch.pred >= 0) this.notePretenders(f, ch);
  };
  P.endRegency = function (f, how) {
    const R = f.regency; if (!R) return;
    const rg = this.chars[R.regent]; if (rg) rg.regentOf = -1;
    f.regency = null;
  };
  P.regencyStep = function () {
    const r = this.rng, y = this.year;
    for (const f of this.factions) {
      const R = f.regency; if (!R || !f.alive) continue;
      const king = this.chars[R.king];
      if (!alive(king) || f.ruler !== king.id) { this.endRegency(f); continue; }
      let rg = this.chars[R.regent];
      if (!alive(rg)) {
        const [nr, kind] = this.pickRegent(f, king); R.regent = nr.id; R.kind = kind; nr.regentOf = f.id;
        nr.deeds.push(`Fue regente de ${f.name} tras la muerte de ${rg ? rg.name : 'su predecesor'} (año ${y}).`);
        this.log(1, 'dinastia', ['Muere el regente de ', this.rf(f), '; ', this.rp(nr), ' ocupa su lugar junto al joven ', this.rp(king), '.']);
        continue;
      }
      if (y < R.until) continue;
      // la mayoría de edad: ¿entrega el poder?
      let amb = (has(rg.traits, 'ambicioso') ? 0.25 : 0) + (has(rg.traits, 'cruel') ? 0.1 : 0) + ({ noble: 0.2, 'tío': 0.22, 'tía': 0.15, madre: 0.03, padre: 0.04 }[R.kind] || 0.06) + (rg.ste >= 12 ? 0.05 : 0) - (has(rg.traits, 'justo') ? 0.1 : 0);
      if (rg.rivals && rg.rivals.some(x => x.id === king.id)) amb += 0.15;
      this.endRegency(f);
      if (r.chance(Math.max(0, amb))) {
        if (r.chance(0.5) || f.cities.length < 4) {
          const murder = r.chance(0.45);
          rg.how = 'usurpacion'; rg.pred = king.id;
          this.setRuler(f, rg, true);
          if (murder) this.kill(king, 'asesinato'); else { king.prisoner = { by: rg.id, y }; king.deeds.push(`Fue encerrad${king.female ? 'a' : 'o'} en una torre por ${rg.name}, su regente (año ${y}).`); }
          this.addRival(rg, king, 'le robó la corona');
          this.log(3, 'dinastia', ['El regente ', this.rp(rg), ' se niega a entregar el poder: ', this.rp(king), murder ? ` muere en extrañas circunstancias a los ${this.age(king)} años` : ' es encerrado en una torre', ', y ', this.rp(rg), ' se corona en ', this.rf(f), '.'],
            `${king.name} cumplía 16 años y la corte esperaba el traspaso. Pero ${rg.name} llevaba ${y - R.y} años gobernando, tenía la guardia y el tesoro, y no pensaba volver a ser un simple ${R.kind === 'noble' ? 'señor' : 'pariente'}.`);
        } else {
          this.addRival(rg, king, 'no quiso entregarle el poder');
          this.civilWar(f, king, rg);
        }
      } else {
        rg.deeds.push(`Entregó el gobierno a ${king.name} al cumplir su mayoría de edad (año ${y}).`);
        if (r.chance(0.4)) this.addFriend(rg, king, R.kind === 'noble' ? 'su antiguo regente y consejero' : 'quien le enseñó a gobernar');
        this.log(f.cities.length >= 6 ? 2 : 1, 'dinastia', [this.rp(king), ' cumple 16 años y ', this.rp(rg), ' le entrega el gobierno de ', this.rf(f), '.']);
      }
    }
  };

  // ═════════ rivalidades y amistades
  P.addRival = function (a, b, why) {
    if (!a || !b || a === b) return false;
    a.rivals = a.rivals || []; b.rivals = b.rivals || [];
    if (a.rivals.some(x => x.id === b.id)) return false;
    a.rivals.push({ id: b.id, y: this.year, why }); b.rivals.push({ id: a.id, y: this.year, why });
    if (a.friends) a.friends = a.friends.filter(x => x.id !== b.id);
    if (b.friends) b.friends = b.friends.filter(x => x.id !== a.id);
    return true;
  };
  P.addFriend = function (a, b, why) {
    if (!a || !b || a === b) return false;
    a.friends = a.friends || []; b.friends = b.friends || [];
    if (a.friends.some(x => x.id === b.id) || (a.rivals && a.rivals.some(x => x.id === b.id))) return false;
    a.friends.push({ id: b.id, y: this.year, why }); b.friends.push({ id: a.id, y: this.year, why });
    return true;
  };
  const ruling = (s, f) => { const c = f && f.alive ? s.chars[f.ruler] : null; return alive(c) ? c : null; };
  P.bondStep = function () {
    const r = this.rng, y = this.year;
    // reyes enemigos en una guerra larga
    for (const w of this.wars) {
      if (!w.active || y - w.start < 5 || !r.chance(0.3)) continue;
      const a = ruling(this, this.factions[w.att[0]]), b = ruling(this, this.factions[w.def[0]]);
      if (a && b && this.addRival(a, b, `enemigos en la ${w.name}`)) this.log(1, 'dinastia', ['Entre ', this.rp(a), ' y ', this.rp(b), ' ya no hay solo una guerra: hay odio personal.'], `Años de batallas en la ${w.name} habían convertido a los dos soberanos en enemigos íntimos.`);
    }
    for (const f of this.factions) {
      const ru = ruling(this, f); if (!ru) continue;
      // amistad entre aliados
      if (r.chance(0.035)) for (const gid of f.neighbors) {
        const g = this.factions[gid]; if (!g || g.id < f.id) continue;
        const rl = this.peekRel(f.id, g.id); if (!rl || rl.st !== 'alianza') continue;
        const o = ruling(this, g);
        if (o && this.addFriend(ru, o, `aliados de ${f.name} y ${g.name}`)) { this.log(1, 'diplomacia', [this.rp(ru), ' y ', this.rp(o), ' se hacen amigos: cartas, cacerías y regalos entre las dos cortes.']); break; }
      }
      // el hermano que no aceptó ser segundo
      if (!this.isElective(f) && r.chance(0.2)) {
        const sib = this.living.map(id => this.chars[id]).find(c => alive(c) && c.court === f.id && c.id !== ru.id && this.age(c) >= 18 && ((c.father >= 0 && c.father === ru.father) || (c.mother >= 0 && c.mother === ru.mother)) && (has(c.traits, 'ambicioso') || has(c.traits, 'cruel')));
        if (sib && this.addRival(ru, sib, `${sib.female ? 'su hermana' : 'su hermano'} nunca aceptó que el trono fuera para otro`)) {
          this.log(1, 'dinastia', ['En la corte de ', this.rf(f), ' todos saben que ', this.rp(sib), ` odia a ${sib.female ? 'su hermano' : 'su hermano'} `, this.rp(ru), '.'], `Nunca aceptó haber nacido después.`);
        }
      }
      // mecenas: el soberano protege a un genio de su reino
      if (r.chance(0.08) && this.figures) {
        const fig = this.figures.map(id => this.chars[id]).find(c => alive(c) && c.fig && (this.cities[c.city] || {}).faction === f.id && !(c.friends || []).length);
        if (fig) this.addFriend(ru, fig, 'su mecenas y protector');
      }
    }
    // genios del mismo arte que compiten
    if (this.figures && r.chance(0.5)) {
      const live = this.figures.map(id => this.chars[id]).filter(c => alive(c) && c.fig && (c.fame || 0) >= 5);
      for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
        const a = live[i], b = live[j];
        if (a.fig.k !== b.fig.k || !r.chance(0.08)) continue;
        if (this.addRival(a, b, `competían por ser ${a.female ? 'la' : 'el'} mejor de su arte`)) {
          this.log(1, 'cultura', ['La rivalidad entre ', this.rp(a), ' y ', this.rp(b), ' divide a los entendidos: cada uno tiene sus partidarios, y no se pueden ver.']);
        }
      }
    }
    // consecuencias
    for (const id of this.living) {
      const a = this.chars[id]; if (!a || !a.rivals || !a.rivals.length) continue;
      for (const x of a.rivals) {
        const b = this.chars[x.id]; if (!alive(b) || b.id < a.id) continue;
        const fa = a.rulerOf >= 0 && a.reignEnd == null ? this.factions[a.rulerOf] : null, fb = b.rulerOf >= 0 && b.reignEnd == null ? this.factions[b.rulerOf] : null;
        if (fa && fb && fa !== fb) { const rl = this.getRel(fa.id, fb.id); rl.op = Math.max(-100, rl.op - 6); }
        // conjura dentro de la corte
        const ruler = fa && b.court === fa.id ? a : fb && a.court === fb.id ? b : null;
        if (ruler && r.chance(0.05)) {
          const plotter = ruler === a ? b : a, f = this.factions[ruler.rulerOf];
          if (r.chance(0.4)) {
            this.kill(ruler, 'asesinato');
            plotter.deeds.push(`Mandó asesinar a ${ruler.name} (año ${y}).`);
            this.log(3, 'dinastia', [this.rp(ruler), ', soberano de ', this.rf(f), ', muere asesinado. Todos señalan a ', this.rp(plotter), '.'], `${x.why[0].toUpperCase() + x.why.slice(1)}. El odio entre los dos venía de lejos.`);
          } else {
            this.kill(plotter, 'ejecutado');
            this.log(2, 'dinastia', ['Se descubre una conjura contra ', this.rp(ruler), ' en ', this.rf(f), ': ', this.rp(plotter), ' es ejecutad' + (plotter.female ? 'a' : 'o') + '.'], `${x.why[0].toUpperCase() + x.why.slice(1)}. Los espías del soberano lo sabían todo.`);
          }
        }
      }
    }
  };
  // al morir alguien, sus rivales y amigos reaccionan
  const _kill = P.kill;
  P.kill = function (ch, cause) {
    const res = _kill.call(this, ch, cause);
    if (this._inKill) return res;
    this._inKill = true;
    try {
      const big = c => c.rulerOf >= 0 || (c.fame || 0) >= 10;
      for (const x of (ch.rivals || []).slice(0, 2)) {
        const o = this.chars[x.id]; if (!alive(o) || !(big(ch) || big(o)) || !this.rng.chance(0.6)) continue;
        const line = this.rng.pick([' brinda cuando le llega la noticia.', ' no va al funeral.', ' dice en público que el mundo es hoy un lugar mejor.', ' guarda silencio, y durante semanas no sale de sus aposentos.']);
        this.log(1, 'dinastia', ['Muere ', this.rp(ch), '. Su viejo rival, ', this.rp(o), ',', line], `Se odiaban desde el año ${x.y}: ${x.why}.`);
        o.deeds.push(`Sobrevivió a su rival ${ch.name} (año ${this.year}).`);
      }
      for (const x of (ch.friends || []).slice(0, 1)) {
        const o = this.chars[x.id]; if (!alive(o) || !(big(ch) && big(o)) || !this.rng.chance(0.5)) continue;
        this.log(1, 'dinastia', [this.rp(o), ' llora la muerte de ', this.rp(ch), `, ${x.why}.`]);
      }
    } finally { this._inKill = false; }
    return res;
  };

  // ═════════ bastardos y pretendientes
  P.notePretenders = function (f, usurper) {
    const pred = this.chars[usurper.pred]; if (!pred || pred.house < 0 || pred.house === usurper.house) return;
    const h = this.houses[pred.house]; if (!h) return;
    const cands = h.members.map(id => this.chars[id]).filter(c => alive(c) && c.id !== usurper.id && !(c.rulerOf >= 0 && c.reignEnd == null)).sort((a, b) => (b.father === pred.id || b.mother === pred.id) - (a.father === pred.id || a.mother === pred.id) || a.born - b.born).slice(0, 2);
    if (!cands.length) return;
    const pt = cands[0];
    // huye a una corte extranjera que le acoja
    const hosts = f.neighbors.map(id => this.factions[id]).filter(g => g && g.alive && g.id !== f.id && (this.peekRel(f.id, g.id) || {}).st !== 'alianza');
    const host = hosts.sort((a, b) => ((this.peekRel(f.id, a.id) || { op: 0 }).op) - ((this.peekRel(f.id, b.id) || { op: 0 }).op))[0];
    if (host) pt.court = host.id;
    f.pretenders = (f.pretenders || []).filter(id => alive(this.chars[id])).concat(cands.map(c => c.id)).slice(-3);
    pt.pretender = f.id;
    pt.deeds.push(`Tras perder su casa el trono de ${f.name}, se proclamó su legítim${pt.female ? 'a heredera' : 'o heredero'} (año ${this.year}).`);
    this.log(1, 'dinastia', [this.rp(pt), `, de la depuesta `, this.rh(h), host ? [', huye a la corte de ', this.rf(host)] : '', ' y se proclama legítim', pt.female ? 'a heredera' : 'o heredero', ' de ', this.rf(f), '.'].flat());
  };
  P.bastardStep = function () {
    const r = this.rng, y = this.year;
    for (const f of this.factions) {
      if (!f.alive || this.isElective(f) || !r.chance(0.02)) continue;
      const ru = ruling(this, f); if (!ru || ru.female || this.age(ru) < Math.max(20, this.parentAgeMinimum()) || this.age(ru) > 60) continue;
      const cul = this.cultures[f.culture];
      const mom = this.newChar({ female: true, born: y - Math.max(this.parentAgeMinimum(), r.int(17, 30)), culture: cul, traits: [r.pick(['carismatico', 'humilde', 'diplomatico'])] });
      mom.role = r.pick(['Dama de compañía', 'Cantante de la corte', 'Hija de un molinero', 'Viuda de un capitán']);
      const kid = this.newChar({ f, female: r.chance(0.35), born: y, culture: cul, court: f.id, father: ru, mother: mom });
      kid.bastard = true; kid.role = kid.female ? 'Hija ilegítima' : 'Hijo ilegítimo';
      mom.deeds.push(`Tuvo un${kid.female ? 'a hija' : ' hijo'} con ${ru.name}, ${this.titleOf(ru)} de ${f.name} (año ${y}).`);
      this.log(1, 'dinastia', ['Nace ', this.rp(kid), ', ', kid.female ? 'hija ilegítima' : 'hijo ilegítimo', ' de ', this.rp(ru), ' y ', this.rp(mom), '. La corte finge no saberlo.']);
    }
  };
  // a la muerte de un rey, el bastardo ambicioso se convierte en pretendiente
  const _succ = P.succession;
  P.succession = function (f, dead) {
    const res = _succ.call(this, f, dead);
    if (dead && f.alive && !this.isElective(f)) {
      const bs = (dead.children || []).map(id => this.chars[id]).filter(c => alive(c) && c.bastard && this.age(c) >= 18 && c.id !== f.ruler);
      const b = bs.find(c => has(c.traits, 'ambicioso') || c.mar >= 10);
      if (b && !b.pretender) {
        b.pretender = f.id; f.pretenders = (f.pretenders || []).concat([b.id]).slice(-3);
        b.deeds.push(`A la muerte de su padre se proclamó con derecho al trono de ${f.name} (año ${this.year}).`);
        this.log(1, 'dinastia', [this.rp(b), ', ', hijo(b), ' ilegítim', b.female ? 'a' : 'o', ' de ', this.rp(dead), ', dice tener tanto derecho al trono como ', this.rp(this.chars[f.ruler]), '.']);
      }
    }
    return res;
  };
  P.pretenderStep = function () {
    const r = this.rng;
    for (const f of this.factions) {
      if (!f.alive || !f.pretenders || !f.pretenders.length) continue;
      f.pretenders = f.pretenders.filter(id => alive(this.chars[id]) && this.chars[id].pretender === f.id);
      const ru = ruling(this, f); if (!ru) continue;
      for (const id of f.pretenders) {
        const pt = this.chars[id]; if (this.age(pt) < 18) continue;
        if (pt.house >= 0 && pt.house === ru.house && !pt.bastard) { pt.pretender = null; continue; } // su casa ya reina
        const weak = (f.decay || 0) * 0.5 + (this.age(ru) < 16 ? 0.3 : 0) + (f.wars ? 0.15 : 0) + (f.regency ? 0.2 : 0) + (has(pt.traits, 'ambicioso') ? 0.15 : 0);
        if (!r.chance(0.02 + weak * 0.12)) continue;
        pt.pretender = null; f.pretenders = f.pretenders.filter(x => x !== id);
        const host = pt.court >= 0 && pt.court !== f.id ? this.factions[pt.court] : null;
        const why = pt.bastard ? `${pt.name} era ${hijo(pt)} de un rey, aunque fuera de matrimonio, y tenía partidarios en el ejército.` : `La Casa ${(this.houses[pt.house] || {}).name || ''} había reinado en ${f.name} y nunca reconoció a los que la echaron del trono.`;
        if (host && host.alive && host.mil > f.mil * 0.6 && (this.peekRel(f.id, host.id) || {}).st !== 'guerra') {
          const w = this.startWar([host], [f], 'conquista', { cause: { k: 'reclamo', why: `${host.name} apoyó a ${pt.name}, pretendiente al trono. ${why}` } });
          if (w) w.pretender = pt.id;
          this.log(2, 'dinastia', [this.rf(host), ' invade ', this.rf(f), ' para sentar en el trono a ', this.rp(pt), '.'], why);
        } else if (f.cities.length >= 4) {
          this.civilWar(f, ru, pt);
        }
        break;
      }
    }
  };
  const _endWar = P.endWar;
  P.endWar = function (war, outcome) {
    const pt = war.pretender != null ? this.chars[war.pretender] : null;
    const D = this.factions[war.def[0]];
    const crown = pt && alive(pt) && outcome === 'A' && D && D.alive;
    if (crown) war.extraRes = (war.extraRes ? war.extraRes + ' ' : '') + `${pt.name} es coronad${pt.female ? 'a' : 'o'} en ${D.name}.`;
    const res = _endWar.call(this, war, outcome);
    if (crown && D.alive && D.cities.length) {
      const old = this.chars[D.ruler];
      pt.how = 'reclamo'; pt.pred = old ? old.id : -1;
      this.setRuler(D, pt);
      if (alive(old) && this.rng.chance(0.5)) this.kill(old, 'ejecutado');
      pt.deeds.push(`Recuperó el trono de ${D.name} (año ${this.year}).`);
    }
    return res;
  };

  // ═════════ calendario
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const y = this.year;
    this.regencyStep();
    if (y % 5 === 2) this.bondStep();
    if (y % 3 === 0) this.bastardStep();
    if (y % 5 === 4) this.pretenderStep();
  };

  // ═════════ fichas
  const _pChar = U.pChar;
  U.pChar = function (ch) {
    let h = _pChar.call(this, ch);
    if (!ch) return h;
    const s = this.sim;
    const rows = [];
    if (ch.bastard) rows.push(`<div class="row"><span class="grow">${ch.female ? 'Hija' : 'Hijo'} ilegítim${ch.female ? 'a' : 'o'} de ${this.lp(s.chars[ch.father])}</span></div>`);
    if (ch.pretender != null && s.factions[ch.pretender]) rows.push(`<div class="row"><span class="grow">♛ Pretendiente al trono de ${this.lf(s.factions[ch.pretender])}</span></div>`);
    if (ch.regentOf >= 0 && s.factions[ch.regentOf] && s.factions[ch.regentOf].regency) { const R = s.factions[ch.regentOf].regency; rows.push(`<div class="row"><span class="grow">Regente de ${this.lf(s.factions[ch.regentOf])} en nombre de ${this.lp(s.chars[R.king])}, hasta el año ${R.until}</span></div>`); }
    if (ch.prisoner) rows.push(`<div class="row"><span class="grow">Encerrad${ch.female ? 'a' : 'o'} en una torre por ${this.lp(s.chars[ch.prisoner.by])} desde el año ${ch.prisoner.y}</span></div>`);
    for (const x of ch.rivals || []) { const o = s.chars[x.id]; if (o) rows.push(`<div class="row"><span class="rel-ic riv">⚔</span><span class="grow">${this.lp(o, true)}<br><span class="muted small">rival desde el ${x.y} · ${esc(x.why)}</span></span></div>`); }
    for (const x of ch.friends || []) { const o = s.chars[x.id]; if (o) rows.push(`<div class="row"><span class="rel-ic fri">♥</span><span class="grow">${this.lp(o, true)}<br><span class="muted small">amistad desde el ${x.y} · ${esc(x.why)}</span></span></div>`); }
    if (!rows.length) return h;
    const b = '<h3>EN LA CORTE</h3>' + rows.join('');
    const j = h.indexOf('<h3>RASGOS');
    return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b;
  };
  const _pFaction = U.pFaction;
  U.pFaction = function (f) {
    let h = _pFaction.call(this, f);
    if (!f) return h;
    const s = this.sim, rows = [];
    if (f.regency) { const R = f.regency; rows.push(`<div class="row"><span class="grow">Regencia de ${this.lp(s.chars[R.regent])} (${R.kind}) por ${this.lp(s.chars[R.king])}, hasta el año ${R.until}</span></div>`); }
    for (const id of f.pretenders || []) { const p = s.chars[id]; if (alive(p) && p.pretender === f.id) rows.push(`<div class="row"><span class="grow">♛ ${this.lp(p)} <span class="muted small">${p.bastard ? 'ilegítim' + (p.female ? 'a' : 'o') : 'casa depuesta'}${p.court >= 0 && p.court !== f.id && s.factions[p.court] ? ' · en la corte de ' + esc(s.factions[p.court].name) : ''} · ${s.age(p)} años</span></span></div>`); }
    if (!rows.length) return h;
    const b = '<h3>EL TRONO EN DISPUTA</h3>' + rows.join('');
    const j = h.indexOf('<h3>LEYES'); const k = j >= 0 ? j : h.indexOf('<h3', h.indexOf('<h3') + 1);
    return k >= 0 ? h.slice(0, k) + b + h.slice(k) : h + b;
  };
})();
