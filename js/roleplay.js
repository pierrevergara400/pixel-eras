// Modo rol: el jugador encarna una dinastía y decide en los momentos clave de su historia.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype;
  const has = (a, k) => a.indexOf(k) >= 0;

  P.startPlay = function (hid) {
    const h = this.houses[hid]; if (!h) return false;
    this.player = { house: hid, since: this.year, heads: [], log: [], next: { decree: this.year + 3, opp: this.year + 15, marry: this.year + 4, plot: this.year + 12 }, seenWar: {}, lostWar: {}, grudge: null, over: false };
    this.pending = null;
    const hd = this.playerHead();
    if (!hd) { this.player = null; return false; }
    this.player.heads.push({ id: hd.id, y: this.year });
    this.log(2, 'dinastia', ['Comienza la historia de la ', this.rh(h), ' bajo la guía de ', this.rp(hd), '.']);
    return true;
  };
  P.stopPlay = function () { this.player = null; this.pending = null; };

  // cabeza de la casa: quien gobierna; si no, el miembro adulto de más edad
  P.playerHead = function () {
    const pl = this.player; if (!pl) return null;
    const h = this.houses[pl.house];
    let best = null, bs = -1;
    for (const id of h.members) {
      const c = this.chars[id]; if (c.died != null) continue;
      const a = this.age(c);
      let sc = a >= 16 ? 100 + a : a;
      if (c.rulerOf >= 0 && this.factions[c.rulerOf].alive && this.factions[c.rulerOf].ruler === c.id) sc += 1000 + this.factions[c.rulerOf].cities.length;
      if (sc > bs) { bs = sc; best = c; }
    }
    return best;
  };
  P.playerRealm = function () {
    const hd = this.playerHead(); if (!hd) return null;
    if (hd.rulerOf >= 0) { const f = this.factions[hd.rulerOf]; if (f.alive && f.ruler === hd.id) return f; }
    const f = this.factions[hd.court >= 0 ? hd.court : hd.faction];
    return f && f.alive ? f : null;
  };
  P.playerRules = function () { const hd = this.playerHead(), f = this.playerRealm(); return !!(hd && f && f.ruler === hd.id); };

  P.ask = function (d) {
    d.y = this.year; d.id = (this.player.log.length + 1);
    const nh = this.player.newHead;
    if (nh && d.k !== 'fin') { const c = this.chars[nh.id]; if (c && c.died == null) d.text = [nh.prev >= 0 ? `Ahora encarnas a ` : 'Encarnas a ', this.rp(c), nh.prev >= 0 ? `, sucesor de ${this.chars[nh.prev].name}. ` : '. ', ...d.text]; this.player.newHead = null; }
    this.pending = d;
  };
  P.decide = function (i) {
    const d = this.pending; if (!d) return;
    const o = d.opts[i]; if (!o) return;
    this.pending = null;
    const res = o.run ? o.run() : '';
    if (this.player) this.player.log.push({ y: d.y, t: d.title, c: o.t, res: res || '' });
    return res;
  };
  const cost = f => Math.round(Math.max(30, (f.income || 0) * 6));

  P.playerStep = function () {
    const pl = this.player; if (!pl || pl.over || this.pending) return;
    const y = this.year, r = this.rng;
    const hd = this.playerHead();
    const h = this.houses[pl.house];
    if (!hd) {
      pl.over = true;
      this.log(3, 'dinastia', ['Con la muerte de su último miembro, la ', this.rh(h), ' se extingue. Su historia termina aquí.']);
      const lr = pl.lastRealm != null ? this.factions[pl.lastRealm] : null;
      const nh = lr && lr.alive && lr.house >= 0 && lr.house !== h.id && this.chars[lr.ruler] && this.chars[lr.ruler].house === lr.house ? this.houses[lr.house] : null;
      const opts = [];
      if (nh) opts.push({ t: `Continuar con la Casa ${nh.name}`, hint: `La nueva dinastía de ${lr.name}`, run: () => { const old = this.player; this.startPlay(nh.id); this.player.log = old.log; this.player.since = old.since; return ''; } });
      opts.push({ t: 'Elegir otra dinastía', run: () => { this.player = null; return ''; } });
      this.ask({ k: 'fin', title: 'El fin de una dinastía', text: [`La Casa ${h.name} se ha extinguido tras ${y - pl.since} años bajo tu guía.`], opts });
      return;
    }
    const last = pl.heads[pl.heads.length - 1];
    if (!last || last.id !== hd.id) {
      const prev = last ? this.chars[last.id] : null;
      pl.heads.push({ id: hd.id, y });
      const rf = this.playerRealm();
      this.log(2, 'dinastia', [this.rp(hd), `, de ${this.age(hd)} años, se convierte en cabeza de la `, this.rh(h), this.playerRules() && rf ? ' y gobierna ' : '', this.playerRules() && rf ? this.rf(rf) : '', '.']);
      pl.newHead = { id: hd.id, prev: prev ? prev.id : -1, y };
      return;
    }
    const f = this.playerRealm(); if (!f) return;
    pl.lastRealm = f.id;
    const rules = this.playerRules();
    const ru = this.chars[f.ruler];
    // conspirador perdonado que vuelve a intentarlo
    if (pl.grudge && rules && y - pl.grudge.y < 25 && r.chance(0.05)) {
      const pc = this.chars[pl.grudge.ch]; pl.grudge = null;
      if (pc && pc.died == null) { this.log(3, 'dinastia', [this.rp(pc), ', a quien ', this.rp(hd), ' había perdonado, lo apuñala en palacio.']); this.kill(hd, 'asesinato'); return; }
    }
    if (!rules) return this.courtierStep(hd, f);

    // 1. nos declaran la guerra
    for (const w of this.wars) {
      if (!w.active || pl.seenWar[w.id] || w.start < y - 1 || !has(w.def, f.id)) continue;
      pl.seenWar[w.id] = 1;
      const A = this.factions[w.att[0]];
      const ally = this.factions.filter(o => o.alive && o.id !== f.id && !has(w.att, o.id) && !has(w.def, o.id) && f.neighbors && f.neighbors.indexOf(o.id) >= 0).map(o => [o, this.peekRel(f.id, o.id)]).filter(([, rl]) => rl && rl.op > 10 && rl.st === 'paz').sort((a, b) => b[1].op - a[1].op)[0];
      const opts = [
        { t: '¡A las armas!', hint: 'Más estabilidad y moral; la guerra sigue.', run: () => { for (const id of f.cities) this.cities[id].stability = Math.min(1, this.cities[id].stability + 0.06); w.score -= 10; hd.deeds.push(`Llamó a las armas contra ${A.name} (año ${y}).`); this.log(2, 'guerra', [this.rp(hd), ' llama a las armas a todo ', this.rf(f), ' contra ', this.rf(A), '.']); return 'Tu pueblo se une en torno al trono.'; } },
        { t: 'Pedir la paz y pagar tributo', hint: `Pierdes la mitad del oro y prestigio.`, run: () => { const g = Math.round(f.gold / 2); f.gold -= g; A.gold += g; f.prestige -= 20; this.endWar(w, 'white'); this.log(2, 'diplomacia', [this.rp(hd), ' compra la paz a ', this.rf(A), ` con ${g} monedas de oro.`]); return 'La guerra termina antes de empezar, pero tu corte murmura.'; } },
      ];
      if (ally) opts.push({ t: `Pedir ayuda a ${ally[0].name}`, hint: 'Un aliado podría entrar en la guerra.', run: () => {
        const o = ally[0];
        if (r.chance(0.35 + ally[1].op / 200)) { w.def.push(o.id); w.joined.push({ f: o.id, side: 'def', why: 'alianza' }); for (const a of w.att) { const rl = this.getRel(a, o.id); rl.st = 'guerra'; rl.war = w.id; } this.makeAlliance(f, o); this.log(2, 'guerra', [this.rf(o), ' responde a la llamada de ', this.rp(hd), ' y entra en la ', this.rw(w), '.']); return `${o.name} acude en tu ayuda.`; }
        this.getRel(f.id, o.id).op -= 10; this.log(1, 'diplomacia', [this.rf(o), ' rechaza la petición de ayuda de ', this.rp(hd), '.']); return `${o.name} se niega a ayudarte.`; } });
      return this.ask({ k: 'guerra', title: `${A.name} os declara la guerra`, portrait: A.ruler, text: ['Comienza la ', this.rw(w), '. ', w.why || ''], opts });
    }
    // 2. una guerra que va muy mal
    for (const w of this.wars) {
      if (!w.active || pl.lostWar[w.id] || y - w.start < 3) continue;
      const side = has(w.att, f.id) ? 1 : has(w.def, f.id) ? -1 : 0; if (!side) continue;
      if (w.score * side > -35) continue;
      pl.lostWar[w.id] = 1;
      const foe = this.factions[side === 1 ? w.def[0] : w.att[0]];
      return this.ask({ k: 'derrota', title: 'La guerra va mal', text: ['Tus ejércitos retroceden en la ', this.rw(w), '. Los generales piden instrucciones.'], opts: [
        { t: 'Rendirse', hint: 'El enemigo impone sus condiciones.', run: () => { this.endWar(w, side === 1 ? 'D' : 'A'); return 'Firmas una paz humillante.'; } },
        { t: 'Resistir hasta el final', hint: 'Recuperas terreno a costa de vidas.', run: () => { w.score += 20 * side; for (const id of f.cities) { const c = this.cities[id]; c.pop *= 0.96; c.stability = Math.max(0, c.stability - 0.08); } hd.deeds.push(`Se negó a rendirse ante ${foe.name} (año ${y}).`); this.log(2, 'guerra', [this.rp(hd), ': «Nunca nos rendiremos ante ', this.rf(foe), '».']); return 'Tu pueblo sufre, pero el frente aguanta.'; } },
      ] });
    }
    // 3. boda del heredero
    if (y >= pl.next.marry) {
      pl.next.marry = y + 10;
      const heir = this.chars[f.heir] && this.chars[f.heir].house === h.id ? this.chars[f.heir] : hd.children.map(id => this.chars[id]).find(c => c.died == null);
      if (heir && heir.spouse < 0 && this.age(heir) >= 16 && this.age(heir) <= 40) {
        const cands = [];
        for (const nid of f.neighbors || []) {
          const o = this.factions[nid]; if (!o || !o.alive) continue;
          const oru = this.chars[o.ruler]; if (!oru) continue;
          for (const kid of oru.children) { const k = this.chars[kid]; if (k.died == null && k.female !== heir.female && k.spouse < 0 && this.age(k) >= 15 && this.age(k) <= 40) { cands.push([k, o]); break; } }
        }
        r.shuffle(cands);
        const opts = cands.slice(0, 2).map(([k, o]) => ({ t: `${k.name}, de ${o.name}`, hint: 'Alianza posible y mejores relaciones.', run: () => {
          this.marry(heir, k); k.court = f.id;
          const rl = this.getRel(f.id, o.id); rl.op += 35; rl.mar = (rl.mar || 0) + 1;
          this.log(2, 'dinastia', ['Alianza matrimonial: ', this.rp(heir), ' (', this.rf(f), ') se casa con ', this.rp(k), ' (', this.rf(o), ').']);
          if (rl.op > 45 && rl.st === 'paz') this.makeAlliance(f, o);
          return `${k.name} llega a tu corte.`; } }));
        opts.push({ t: 'Un matrimonio por amor', hint: 'Menos prestigio, más felicidad.', run: () => {
          const u = this.cultures[f.culture];
          const sp = this.newChar({ female: !heir.female, born: y - this.age(heir) + r.int(-3, 3), culture: u, court: f.id, traits: [r.pick(['carismatico', 'compasivo', 'humilde'])] });
          sp.role = r.pick(heir.female ? ['Hijo de un mercader', 'Poeta', 'Capitán de la guardia'] : ['Hija de un mercader', 'Poetisa', 'Curandera']);
          this.marry(heir, sp); heir.love = { with: sp.id, y, k: 'boda' }; f.prestige -= 10;
          this.log(2, 'dinastia', [this.rp(heir), ' se casa por amor con ', this.rp(sp), `, ${sp.role.toLowerCase()}.`], 'La nobleza lo consideró un escándalo; el pueblo celebró la boda durante una semana.');
          return 'Un matrimonio feliz, aunque la nobleza frunce el ceño.'; } });
        if (cands.length) return this.ask({ k: 'boda', title: `La boda de ${heir.name}`, portrait: heir.id, text: [this.rp(heir), ` tiene ${this.age(heir)} años y aún no está ${heir.female ? 'casada' : 'casado'}. La corte propone candidatos.`], opts });
      }
    }
    // 4. conjura descubierta
    if (y >= pl.next.plot && r.chance(1 / 40)) {
      pl.next.plot = y + 35;
      const sus = this.living.map(id => this.chars[id]).filter(c => c && c.court === f.id && c.house !== h.id && c.id !== hd.id && this.age(c) >= 18 && c.rulerOf < 0);
      if (sus.length) {
        const pc = r.pick(sus), ph = this.houses[pc.house];
        return this.ask({ k: 'conjura', title: 'Una conjura en palacio', portrait: pc.id, text: ['Tus espías descubren que ', this.rp(pc), ph ? ', de la ' : '', ph ? this.rh(ph) : '', ` planea ${r.pick(['envenenarte', 'abrir las puertas al enemigo', 'coronar a otro', 'asesinarte durante la cacería'])}.`], opts: [
          { t: 'Ejecutarle', hint: 'Su casa no lo olvidará.', run: () => { this.kill(pc, 'ejecutado'); if (ph) this.startFeud(ph, h, 'conjura', `${hd.name} ejecutó a ${pc.name} por conspirar`); hd.deeds.push(`Ejecutó al conspirador ${pc.name} (año ${y}).`); this.log(2, 'dinastia', [this.rp(hd), ' hace ejecutar a ', this.rp(pc), ' por conspirar contra el trono.']); return 'La cabeza del traidor adorna las murallas.'; } },
          { t: 'Desterrarle', hint: 'Lejos, pero vivo.', run: () => { pc.court = -1; pc.deeds.push(`Desterrado por ${hd.name} (año ${y}).`); this.log(1, 'dinastia', [this.rp(hd), ' destierra a ', this.rp(pc), '.']); return `${pc.name} parte al exilio.`; } },
          { t: 'Perdonarle', hint: 'La clemencia gana corazones… o no.', run: () => { pl.grudge = r.chance(0.5) ? { ch: pc.id, y } : null; for (const id of f.cities) this.cities[id].stability = Math.min(1, this.cities[id].stability + 0.04); hd.deeds.push(`Perdonó a ${pc.name}, que había conspirado contra su vida (año ${y}).`); this.log(1, 'dinastia', [this.rp(hd), ' perdona a ', this.rp(pc), ', que había conspirado contra su vida.']); return 'Tu clemencia se comenta en todo el reino.'; } },
        ] });
      }
    }
    // 5. ocasión de expandirse
    if (y >= pl.next.opp && !f.wars) {
      pl.next.opp = y + 35;
      const tg = (f.neighbors || []).map(id => this.factions[id]).filter(o => o && o.alive && o.overlord !== f.id && f.overlord !== o.id).map(o => [o, this.peekRel(f.id, o.id)]).filter(([o, rl]) => (!rl || (rl.st === 'paz' && (rl.truce || 0) < y)) && f.pop > o.pop * 1.2).sort((a, b) => a[0].pop - b[0].pop)[0];
      if (tg) {
        const [o] = tg;
        return this.ask({ k: 'ocasion', title: `${o.name} es débil`, portrait: o.ruler, text: ['Tus consejeros señalan que ', this.rf(o), ` tiene ${o.cities.length} ciudades y un ejército más pequeño que el tuyo.`], opts: [
          { t: 'Declarar la guerra', hint: 'Conquista o ruina.', run: () => { this.declareWar(f, o); hd.deeds.push(`Declaró la guerra a ${o.name} (año ${y}).`); return 'Los tambores de guerra resuenan.'; } },
          { t: 'Exigir tributo', hint: f.pop > o.pop * 2 ? 'Probablemente cederán.' : 'Podrían negarse.', run: () => { const rl = this.getRel(f.id, o.id); if (f.pop > o.pop * 2 || r.chance(0.3)) { const g = Math.round(o.gold * 0.3); o.gold -= g; f.gold += g; rl.op -= 15; this.log(2, 'diplomacia', [this.rf(o), ` paga a `, this.rp(hd), ` un tributo de ${g} monedas de oro.`]); return `${o.name} paga ${g} monedas.`; } rl.op -= 25; rl.grief += 10; this.log(1, 'diplomacia', [this.rf(o), ' rechaza con desprecio el tributo que exige ', this.rp(hd), '.']); return `${o.name} se niega con desprecio.`; } },
          { t: 'Proponer amistad', hint: 'Mejores relaciones.', run: () => { const rl = this.getRel(f.id, o.id); rl.op += 25; if (rl.op > 50 && rl.st === 'paz') this.makeAlliance(f, o); else this.log(1, 'diplomacia', [this.rp(hd), ' envía regalos y embajadores a ', this.rf(o), '.']); return 'Tus embajadores son bien recibidos.'; } },
        ] });
      }
    }
    // 6. decretos
    if (y >= pl.next.decree) {
      pl.next.decree = y + r.int(24, 36);
      const cap = this.cities[f.capital], C = cost(f);
      const D = [];
      if (cap && f.gold >= C * 1.5) D.push({ t: 'Levantar una gran obra', hint: `${Math.round(C * 1.5)} de oro · prestigio`, run: () => { f.gold -= C * 1.5; this.buildWonder(f, cap, hd); return 'Las obras comienzan en ' + cap.name + '.'; } });
      if (f.gold >= C) D.push({ t: 'Fundar una academia', hint: `${C} de oro · progreso`, run: () => { f.gold -= C; f.tp += 25 + f.era * 12; this.log(1, 'tecnologia', [this.rp(hd), ' funda una academia en ', this.rc(cap), '.']); return 'Los sabios acuden a tu corte.'; } });
      D.push({ t: 'Bajar los impuestos', hint: 'Mitad de oro · estabilidad', run: () => { f.gold = Math.round(f.gold / 2); for (const id of f.cities) this.cities[id].stability = Math.min(1, this.cities[id].stability + 0.12); this.log(1, 'politica', [this.rp(hd), ' rebaja los impuestos en todo ', this.rf(f), '.']); return 'El pueblo te bendice.'; } });
      D.push({ t: 'Patrocinar a los artistas', hint: 'Un gran personaje', run: () => { this.greatPerson(f); return 'Un nuevo talento florece bajo tu protección.'; } });
      if (f.gold >= C && this.newArtifact) D.push({ t: 'Encargar un tesoro', hint: `${C} de oro · un objeto legendario`, run: () => { f.gold -= C; const kind = r.pick(['Cáliz', 'Collar', 'Cetro', 'Espejo']); this.newArtifact('joya', `${kind} de ${hd.name}`, f, hd, `Un ${kind.toLowerCase()} encargado por ${hd.name}.`, 'Los orfebres trabajaron en él durante años.'); return `El ${kind.toLowerCase()} de ${hd.name} deslumbra a la corte.`; } });
      const rel = this.religions[f.religion];
      const heret = f.cities.map(id => this.cities[id]).filter(c => c.religion !== f.religion);
      if (heret.length && !rel.folk) D.push({ t: 'Imponer la fe oficial', hint: `${heret.length} ciudades de otra fe · menos estabilidad`, run: () => { for (const c of heret.slice(0, 4)) { c.religion = f.religion; c.stability = Math.max(0, c.stability - 0.15); } this.log(2, 'religion', [this.rp(hd), ' impone ', this.rr(rel), ` en ${Math.min(4, heret.length)} ciudades de su reino.`]); return 'Los templos ajenos son clausurados.'; } });
      D.push({ t: 'Celebrar grandes fiestas', hint: 'Oro · prestigio de la casa', run: () => { f.gold = Math.max(0, f.gold - C / 2); f.prestige += 12; h.prestige += 15; this.log(1, 'cultura', [this.rp(hd), ' celebra fiestas que duran un mes en ', this.rc(cap), '.']); return 'Las fiestas serán recordadas por generaciones.'; } });
      const opts = r.shuffle(D).slice(0, 3);
      return this.ask({ k: 'decreto', title: 'El consejo se reúne', portrait: hd.id, text: ['Tus consejeros esperan tus órdenes. ', this.rf(f), ` tiene ${Math.round(f.gold)} monedas de oro en el tesoro.`], opts });
    }
  };

  // la casa no gobierna: vida de corte
  P.courtierStep = function (hd, f) {
    const pl = this.player, y = this.year, r = this.rng;
    if (y < pl.next.decree) return;
    pl.next.decree = y + r.int(25, 40);
    const h = this.houses[pl.house], ru = this.chars[f.ruler];
    const opts = [
      { t: 'Servir lealmente al soberano', hint: 'Prestigio para la casa', run: () => { h.prestige += 10; hd.deeds.push(`Sirvió con lealtad a ${ru ? ru.name : f.name} (año ${y}).`); return 'Tu lealtad es recompensada.'; } },
      { t: 'Conspirar por el trono', hint: 'Arriesgado: la corona o la muerte', run: () => {
        if (!ru || f.gov === 'republica' || f.gov === 'popular') { h.prestige += 3; return 'No hay trono que tomar.'; }
        if (r.chance(0.3 + (hd.ste + hd.dip) / 100)) { this.log(3, 'dinastia', [this.rp(hd), ' encabeza una conjura y derroca a ', this.rp(ru), ' en ', this.rf(f), '.'], 'Los nobles estaban hartos del soberano.'); this.kill(ru, 'asesinato'); this.setRuler(f, hd); f.house = h.id; if (!has(h.realms, f.id)) h.realms.push(f.id); h.rulers++; return '¡La corona es tuya!'; }
        this.log(2, 'dinastia', ['Se descubre la conjura de ', this.rp(hd), ' contra ', this.rp(ru), '.']); this.kill(hd, 'ejecutado'); return 'La conjura fracasa. Pagas con tu vida.'; } },
      { t: 'Buscar fortuna lejos', hint: 'Un viaje lleno de peligros', run: () => { if (r.chance(0.6)) { h.prestige += 15; hd.deeds.push(`Volvió rico y famoso de un largo viaje (año ${y}).`); this.log(1, 'cultura', [this.rp(hd), ' regresa de un largo viaje cargado de riquezas.']); return 'Vuelves cargado de riquezas.'; } this.kill(hd, 'natural'); this.log(1, 'cultura', [this.rp(hd), ' muere en un viaje a tierras lejanas.']); return 'No regresas jamás.'; } },
    ];
    this.ask({ k: 'corte', title: `La Casa ${h.name} en la corte`, portrait: hd.id, text: ['Tu casa no gobierna ', this.rf(f), ', pero tiene ambiciones. ¿Qué hará ', this.rp(hd), '?'], opts });
  };

  const _step = P.step;
  P.step = function () { if (this.pending) return; _step.call(this); };
  const _sagaStep = P.sagaStep;
  P.sagaStep = function () { _sagaStep.call(this); if (this.player) this.playerStep(); };
})();
