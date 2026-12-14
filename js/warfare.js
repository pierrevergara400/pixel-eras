// Fase 14 · la guerra se ve. Las ciudades fuertes no caen de un golpe: se sitian durante años, el defensor manda
// ejércitos de socorro y los ejércitos que se cruzan por el camino libran batallas campales con nombre propio.
// Los generales arengan a sus tropas antes de cargar, y sus frases quedan en la historia.
(function () {
  'use strict';
  const P = PX.Sim.prototype, R = PX.Renderer.prototype, U = PX.UI.prototype;
  const ERAS = PX.ERAS, T = 8;
  const has = (a, k) => a && a.indexOf(k) >= 0;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const alive = c => c && c.died == null;
  const fmt = n => (PX.fmtNum ? PX.fmtNum(n) : String(n));
  const ORD = ['', 'Segunda ', 'Tercera ', 'Cuarta ', 'Quinta ', 'Sexta ', 'Séptima ', 'Octava ', 'Novena ', 'Décima '];
  const ordl = n => (n <= 1 ? '' : (ORD[n - 1] || n + 'ª ').toLowerCase());

  // ═════════ las arengas
  const SPEECH = {
    valiente: ['Que nadie diga que retrocedimos.', 'Yo iré delante. Seguidme.', 'Hoy no se vuelve a casa sin la victoria.', 'El miedo es para los que se quedaron en casa.'],
    cruel: ['No quiero prisioneros.', 'Que sus viudas aprendan nuestro nombre.', 'Quemadlo todo. Que no quede nada que recordar.'],
    piadoso: ['Los dioses ya han elegido. Solo falta que lo veamos.', 'Rezad, y luego cargad.', 'Si caemos hoy, cenaremos en el cielo.'],
    zelote: ['Son infieles. No hay pecado en esta sangre.', 'Dios lo quiere.'],
    estratega: ['Esperad a que el sol les dé en los ojos.', 'Que crean que huimos. Luego, el flanco.', 'Dejad que vengan cuesta arriba.'],
    cobarde: ['Si la cosa se tuerce, el carro está detrás de la colina.', 'Mantened la línea… y a mí detrás de ella.'],
    carismatico: ['Dentro de cien años cantarán lo que hagamos hoy.', 'Mirad a vuestro lado: es vuestro hermano. No lo dejéis solo.', 'No os pido que ganéis. Os pido que no me dejéis solo.'],
    ambicioso: ['Esta tierra será nuestra antes de que se ponga el sol.', 'Quien gane hoy, gobernará mañana.'],
    _: ['Por nuestra tierra y por nuestros hijos.', 'Aguantad la línea.', 'Hoy se decide todo.', 'Que se cuente bien esta jornada.', 'Ni un paso atrás.'],
    _mod: ['Por la patria. Ni un paso atrás.', 'Cuando esto acabe, volveremos a casa. Todos.', 'Ellos tienen más cañones. Nosotros, más razones.'],
  };
  P.speech = function (gen, era) {
    const r = this.rng, pool = [];
    for (const t of gen.traits) if (Object.prototype.hasOwnProperty.call(SPEECH, t)) pool.push(...SPEECH[t], ...SPEECH[t]);
    pool.push(...(era >= 7 ? SPEECH._mod : SPEECH._));
    return r.pick(pool);
  };

  // ═════════ defensa de una ciudad (la misma cuenta que el asalto)
  const defense = (s, city, df) => city.pop * 0.05 * ERAS[df.era].mil * (1 + 0.25 * city.level) * (city.id === df.capital ? 1.3 : 1) + df.mil * 0.25;
  const attack = (s, a) => { const g = a.general >= 0 ? s.chars[a.general] : null; return a.str * (1 + (alive(g) ? g.mar : 5) / 25); };
  const armyPos = (s, a) => {
    const tr = a.track || { xs: [a.sx, a.tx], ys: [a.sy, a.ty], cum: [0, Math.hypot(a.tx - a.sx, a.ty - a.sy) || 1], len: Math.hypot(a.tx - a.sx, a.ty - a.sy) || 1 };
    return PX.trackPos(tr, clamp((s.year - a.depart) / Math.max(1, a.arrive - a.depart), 0, 1));
  };

  // ═════════ ejércitos de socorro
  P.sendRelief = function (df, city, besieger, war) {
    if (df.mil < 3 || this.armies.some(x => x.relief === besieger.id)) return;
    let best = null, bd = 1e9;
    for (const id of df.cities) { const o = this.cities[id]; if (!o || !o.alive || o.id === city.id || o.land !== city.land) continue; const d = Math.hypot(o.x - city.x, o.y - city.y); if (d < bd && d < 70) { bd = d; best = o; } }
    if (!best) return;
    const track = this.pathBetween(best.i, city.i, 'land', 12000) || this.lineTrack(best.x, best.y, city.x, city.y);
    const travel = Math.max(1, Math.round(track.len / (5 + df.era * 2.5)));
    const r = this.rng; let general = -1;
    const ru = this.chars[df.ruler];
    if (ru && this.age(ru) >= 18 && this.age(ru) <= 60 && ru.mar >= 8 && r.chance(0.4)) general = ru.id;
    else { const gs = (df.generals || []).filter(id => alive(this.chars[id])); if (gs.length) general = r.pick(gs); }
    this.armies.push({ id: this.nextArmyId++, f: df.id, war: war.id, sx: best.x, sy: best.y, tx: city.x, ty: city.y, target: city.id, origin: best.id, str: df.mil * 0.5, depart: this.year, arrive: this.year + travel, general, sea: false, track, era: df.era, relief: besieger.id });
  };

  // ═════════ la batalla campal
  P.fieldBattle = function (a, b, x, y, kind) {
    const r = this.rng, war = this.wars[a.war];
    const fa = this.factions[a.f], fb = this.factions[b.f];
    const ga = a.general >= 0 ? this.chars[a.general] : null, gb = b.general >= 0 ? this.chars[b.general] : null;
    let pa = attack(this, a) * r.range(0.75, 1.3), pb = attack(this, b) * r.range(0.75, 1.3);
    if (kind === 'relief') pb *= 1.15; // los sitiadores, atrincherados
    if (fa.gov === 'divino') pa *= 3; if (fb.gov === 'divino') pb *= 3;
    if (ga && has(ga.traits, 'estratega')) pa *= 1.15; if (gb && has(gb.traits, 'estratega')) pb *= 1.15;
    const aw = pa >= pb, W = aw ? a : b, L = aw ? b : a, FW = aw ? fa : fb, FL = aw ? fb : fa, GW = aw ? ga : gb, GL = aw ? gb : ga;
    const popW = (f => f.pop || f.cities.reduce((t, id) => t + (this.cities[id] ? this.cities[id].pop : 0), 0));
    const dead = Math.round((popW(fa) + popW(fb)) * r.range(0.004, 0.011) * (1 + fa.era * 0.06));
    // nombre: la ciudad más cercana
    let near = null, nd = 1e9;
    for (const c of this.cities) if (c.alive && (kind !== 'naval' || c.coastal)) { const d = Math.hypot(c.x - x, c.y - y); if (d < nd) { nd = d; near = c; } }
    if (!near) return;
    this.battleNames = this.battleNames || {};
    const nth = this.battleNames[near.id] = (this.battleNames[near.id] || 0) + 1;
    const ruled = g => g && g.rulerOf >= 0 && g.reignEnd == null;
    // gran batalla: dos potencias de verdad, o un soberano en el campo; como mucho dos por guerra
    const big = !war.big && this.year - (this.lastBigBattle || -999) >= 120 && ((fa.cities.length + fb.cities.length >= 40 && Math.min(fa.cities.length, fb.cities.length) >= 14) || ((ruled(GW) || ruled(GL)) && Math.min(fa.cities.length, fb.cities.length) >= 10));
    if (big) this.lastBigBattle = this.year;
    if (big) war.big = (war.big || 0) + 1;
    war.battles++; war.deaths += dead;
    const v = 14 + (big ? 8 : 0);
    war.score += this.sideOf(war, W.f) === 'A' ? v : -v;
    if (this.sideOf(war, L.f) === 'A') war.exA += big ? 0.09 : 0.05; else war.exD += big ? 0.09 : 0.05;
    W.str *= r.range(0.6, 0.85); L.dead = true;
    FW.prestige += big ? 4 : 2;
    let quote = null, lastWords = '';
    if (alive(GW)) {
      quote = this.speech(GW, FW.era);
      (GW.quotes || (GW.quotes = [])).push({ y: this.year, t: quote, where: `antes de la ${ordl(nth)}batalla de ${near.name}` });
      GW.deeds.push(`Venció en la ${ordl(nth)}batalla de ${near.name} (año ${this.year}).`);
      GW.conq += big ? 1 : 0.5;
      if (war.heroes) war.heroes[GW.id] = (war.heroes[GW.id] || 0) + 1;
    }
    if (alive(GL)) {
      if (r.chance(big ? 0.35 : 0.2)) {
        lastWords = r.pick(['¡No retrocedáis!', 'Decidle a mi madre que no tuve miedo.', '¿Hemos ganado?', 'Seguid sin mí.', 'Qué hermoso día para esto.']);
        GL.deeds.push(`Murió en la ${ordl(nth)}batalla de ${near.name} (año ${this.year}).`);
        (GL.quotes || (GL.quotes = [])).push({ y: this.year, t: lastWords, where: 'sus últimas palabras' });
        this.kill(GL, 'batalla');
      } else GL.deeds.push(`Fue derrotad${GL.female ? 'a' : 'o'} en la ${ordl(nth)}batalla de ${near.name} (año ${this.year}).`);
    }
    const name = (nth === 1 ? 'Batalla' : `${ORD[nth - 1] || nth + 'ª '}batalla`) + (kind === 'naval' ? ' naval de ' : ' de ');
    if (kind === 'naval') { const ships = Math.round((a.str + b.str) ** 0.5 * 2) + 4; W.str *= 1; L.sunk = ships; }
    const parts = [name, this.rc(near), ': ', this.art(FW), this.rf(FW), GW ? [' (', this.rp(GW), ')'] : '', this.art(FL) === 'el ' ? ' derrota al ' : ' derrota a la ', this.rf(FL), kind === 'relief' ? (this.sideOf(war, W.f) === this.sideOf(war, a.f) ? ' y levanta el asedio' : ' y el asedio continúa') : '', kind === 'naval' ? `. ${L.sunk} barcos se van a pique.` : `. Caen ${fmt(dead)} hombres.`].flat();
    let why = '';
    if (quote) why += `Antes de la carga, ${GW.name} dijo a sus tropas: «${quote}» `;
    if (lastWords) why += `${GL.name} cayó en el campo; sus últimas palabras fueron: «${lastWords}»`;
    const The = g => this.art(g, true) + g.name, ofThe = g => (this.art(g) === 'el ' ? 'del ' : 'de la ') + g.name;
    if (!lastWords && kind === 'relief') why += W === a ? `${The(FW)} mandó un ejército a romper el cerco ${ofThe(FL)}, y llegó a tiempo.` : `${The(FL)} mandó un ejército a romper el cerco, pero ${this.art(FW)}${FW.name} resistió en sus trincheras.`;
    else if (!quote && !lastWords) why = `Los dos ejércitos se encontraron en el camino. ${The(FW)} tenía más hombres o mejor mando.`;
    const e = this.log(big ? 3 : 2, 'guerra', parts, why.trim());
    if (big) e.great = true;
    this.warEvent(war, e.parts);
    (this.battlesF || (this.battlesF = [])).push({ n: name + near.name, x, y, yr: this.year, fw: FW.id, fl: FL.id, dead, big, war: war.id, naval: kind === 'naval' });
    (war.blist || (war.blist = [])).push({ n: name + near.name, y: this.year, w: FW.id, d: dead, big });
    if (this.battlesF.length > 200) this.battlesF.splice(0, 50);
    if (kind !== 'naval') this.battlefields.push({ x: Math.round(x), y: Math.round(y), yr: this.year, big: dead > 3000 ? 1 : 0, f: W.f, war: war.id });
    return W;
  };

  // ═════════ el año de guerra
  const _ua = P.updateArmies;
  P.updateArmies = function () {
    const y = this.year, r = this.rng;
    // 1) ejércitos que se cruzan en el camino
    const moving = this.armies.filter(a => !a.dead && !a.siege && y < a.arrive && this.wars[a.war] && this.wars[a.war].active);
    const pos = new Map(moving.map(a => [a, armyPos(this, a)]));
    for (let i = 0; i < moving.length; i++) for (let j = i + 1; j < moving.length; j++) {
      const a = moving[i], b = moving[j];
      if (a.dead || b.dead || a.war !== b.war || this.sideOf(this.wars[a.war], a.f) === this.sideOf(this.wars[a.war], b.f)) continue;
      const pa = pos.get(a), pb = pos.get(b);
      if (!!a.sea !== !!b.sea || Math.hypot(pa.x - pb.x, pa.y - pb.y) > (a.sea ? 6 : 4)) continue;
      this.fieldBattle(a, b, (pa.x + pb.x) / 2, (pa.y + pb.y) / 2, a.sea ? 'naval' : 'campo');
    }
    // 2) socorros que llegan a la ciudad sitiada
    for (const a of this.armies) {
      if (a.dead || a.relief == null || y < a.arrive) continue;
      const bs = this.armies.find(x => x.id === a.relief && x.siege && !x.dead);
      const city = this.cities[a.target];
      if (bs && city && city.alive && city.faction === a.f) {
        const w = this.fieldBattle(a, bs, city.x + 0.8, city.y + 0.8, 'relief');
        if (w === a) a.dead = true; // levantado el cerco, el socorro vuelve a casa
      } else a.dead = true;
    }
    // 3) asedios
    for (const a of this.armies) {
      if (a.dead || a.relief != null || a.assault || y < a.arrive) continue;
      const war = this.wars[a.war], f = this.factions[a.f];
      if (!war || !war.active || !f.alive) continue;
      const city = this.cities[a.target];
      const enemies = this.sideOf(war, a.f) === 'A' ? war.def : war.att;
      if (!city || !city.alive || !has(enemies, city.faction)) continue;
      const df = this.factions[city.faction];
      if (!(city.level >= 2 || city.id === df.capital)) continue;
      if (!a.siege) {
        a.siege = { y0: y, prog: 0 };
        const cap = city.id === df.capital;
        if (cap || city.level >= 3) {
          const e = this.log(cap ? 2 : 1, 'guerra', [this.art(f, true), this.rf(f), ' pone sitio a ', this.rc(city), cap ? `, la capital ${this.art(df) === 'el ' ? 'del' : 'de la'} ${df.name}` : '', '.'], cap ? `Si cae ${city.name}, cae ${df.name}. Los defensores cierran las puertas y cuentan el grano.` : '');
          this.warEvent(war, e.parts);
        }
        if (r.chance(0.75)) this.sendRelief(df, city, a, war);
      }
      const ratio = attack(this, a) / Math.max(1, defense(this, city, df) * (df.gov === 'divino' ? 4 : 1));
      const yrs = y - a.siege.y0;
      a.siege.prog += clamp(ratio, 0.1, 3) * r.range(0.12, 0.4) + yrs * 0.03;
      city.pop = Math.max(5, city.pop * 0.975);
      if (city.stability != null) city.stability = Math.max(0, city.stability - 0.04);
      a.str *= 0.975; // la disentería en el campamento
      if (a.siege.prog >= 1) { a.assault = true; a.siegeYrs = yrs; a.str *= 1 + Math.min(0.8, 0.12 * yrs); }
      else if (yrs >= 4 && ratio < 0.7 && r.chance(0.3)) {
        a.dead = true;
        const parts = [this.rf(f), ' levanta el asedio de ', this.rc(city), ` tras ${yrs} años.`];
        if (city.id === df.capital || city.level >= 3) this.log(1, 'guerra', parts, `Los muros aguantaron y el hambre llegó antes al campamento que a la ciudad.`);
        this.warEvent(war, parts);
        war.score += this.sideOf(war, a.f) === 'A' ? -8 : 8;
      } else { a.arrive = y + 1; a.depart = a.arrive - 10000; }
    }
    this.armies = this.armies.filter(a => !a.dead);
    // 4) el asalto (y los ataques a ciudades sin muralla) lo resuelve el motor de siempre
    const before = new Map();
    for (const a of this.armies) if (y >= a.arrive && a.relief == null) { const c = this.cities[a.target]; if (c && c.alive) { const df = this.factions[c.faction]; if (df && df.alive) before.set(df.id, { n: df.cities.length, peak: df.peakCities || df.cities.length, by: a.f, city: c.id }); } }
    _ua.call(this);
    for (const [id, b] of before) {
      const df = this.factions[id], f = this.factions[b.by], c = this.cities[b.city];
      if (!f || !c) continue;
      const left = df.cities.filter(cid => this.cities[cid] && this.cities[cid].alive && this.cities[cid].faction === df.id).length;
      if (b.n > 0 && left === 0 && c.faction === f.id && b.peak >= 4) {
        const ev = this.log(b.peak >= 8 ? 3 : 2, 'guerra', ['Cae ', this.art(df), this.rf(df), ': ', this.art(f), this.rf(f), ' toma ', this.rc(c), ', su último bastión.'], `${df.name} llegó a tener ${b.peak} ciudades y duró ${this.year - df.founded} años. Ya no queda nada de él más que su nombre en las crónicas.`);
        if (b.peak >= 8) ev.great = true;
      }
    }
  };

  // ═════════ la paz también tiene nombre
  const _endWar = P.endWar;
  P.endWar = function (war, outcome) {
    if (war.type !== 'civil' && !war.peace) {
      const D = this.factions[war.def[0]], A = this.factions[war.att[0]];
      const cs = [this.cities[war.target], D && this.cities[D.capital], A && this.cities[A.capital]].filter(c => c && c.alive);
      // se firma en una ciudad neutral o en la del vencedor
      const c = cs[this.rng.int(0, cs.length - 1)];
      if (c && this.year - war.start >= 3) {
        war.peace = (this.rng.chance(0.5) ? 'Paz de ' : 'Tratado de ') + c.name;
        war.extraRes = (war.extraRes ? war.extraRes + ' ' : '') + `Se firma la ${war.peace.replace(/^Tratado/, 'el Tratado').replace(/^la el /, 'el ')}.`.replace('la el Tratado', 'el Tratado');
      }
    }
    return _endWar.call(this, war, outcome);
  };

  // ═════════ dibujo: campamentos de asedio y batallas
  const _dl = R.drawLife;
  R.drawLife = function (ctx, o) {
    if (_dl) _dl.call(this, ctx, o);
    const s = this.sim; if (!s) return;
    const { zc, vis, tNow, simTime } = o;
    const k = clamp(0.85 / zc, 1, 1.45);
    // asedios
    for (const a of s.armies) {
      if (!a.siege) continue;
      const c = s.cities[a.target], f = s.factions[a.f]; if (!c || !f) continue;
      const cx = c.x * T + T / 2, cy = c.y * T + T / 2;
      if (!vis(cx, cy, 40)) continue;
      const era = a.era != null ? a.era : f.era;
      // humo e incendios sobre la ciudad
      for (let j = 0; j < 4; j++) {
        const ph = (tNow * 0.45 + j / 4 + a.id * 0.13) % 1;
        ctx.globalAlpha = 0.45 * (1 - ph);
        ctx.fillStyle = j % 2 ? '#3a3330' : '#57504a';
        const rr = (1.5 + ph * 3.5) * k;
        ctx.fillRect(cx - rr + (j - 1.5) * 3 + Math.sin(ph * 6 + j) * 2, cy - 4 - ph * 16 * k - rr, rr * 2, rr * 2);
      }
      ctx.globalAlpha = 1;
      for (let j = 0; j < 5; j++) {
        if (((tNow * 9 + j * 7 + a.id) | 0) % 3 === 0) continue;
        ctx.fillStyle = j % 2 ? '#ff9a2a' : '#ffd24a';
        ctx.fillRect(cx - 5 + ((j * 37 + a.id * 11) % 10), cy - 3 + ((j * 23) % 6), k, k);
      }
      // el campamento: tiendas en corona
      const n = 7, rad = 2.3 * T;
      for (let i = 0; i < n; i++) {
        const ang = i / n * Math.PI * 2 + a.id;
        const tx = cx + Math.cos(ang) * rad, ty = cy + Math.sin(ang) * rad * 0.8;
        ctx.fillStyle = '#1b140f';
        ctx.fillRect(tx - 3 * k, ty, 6 * k, k);
        for (let row = 0; row < 3; row++) { ctx.fillStyle = row === 0 ? '#1b140f' : f.css; ctx.fillRect(tx - (row + 0.5) * k, ty - (3 - row) * k, (2 * row + 1) * k, k); }
        if (i === 0) { ctx.fillStyle = '#2a2018'; ctx.fillRect(tx, ty - 8 * k, 0.6 * k, 8 * k); ctx.fillStyle = f.css; ctx.fillRect(tx + 0.6 * k, ty - 8 * k + Math.sin(tNow * 4) * 0.5, 3 * k, 2 * k); }
      }
      // máquinas de asedio, del lado de donde vinieron
      const ang = Math.atan2(a.sy - c.y, a.sx - c.x), ex = cx + Math.cos(ang) * rad * 0.75, ey = cy + Math.sin(ang) * rad * 0.6;
      if (era >= 7) { // cañones
        ctx.fillStyle = '#222'; ctx.fillRect(ex - 2 * k, ey - k, 4 * k, 1.5 * k); ctx.fillStyle = '#5a3a1c'; ctx.fillRect(ex - 1.5 * k, ey + 0.5 * k, k, k); ctx.fillRect(ex + 0.5 * k, ey + 0.5 * k, k, k);
        const ph = (tNow * 0.8 + a.id * 0.3) % 1;
        if (ph < 0.12) { ctx.fillStyle = '#ffe08a'; ctx.fillRect(ex - Math.cos(ang) * 3 * k - k, ey - Math.sin(ang) * 3 * k - k, 2 * k, 2 * k); }
        if (ph < 0.5) { ctx.globalAlpha = 0.5 * (1 - ph * 2); ctx.fillStyle = '#ddd'; ctx.fillRect(ex - Math.cos(ang) * 4 * k - 2 * k, ey - 3 * k - ph * 6, 4 * k, 3 * k); ctx.globalAlpha = 1; }
      } else if (era >= 3) { // trebuchets y catapultas
        ctx.fillStyle = '#5a3a1c'; ctx.fillRect(ex - 2 * k, ey, 4 * k, k); ctx.fillRect(ex - 1.5 * k, ey - 3 * k, k, 3 * k); ctx.fillRect(ex + 0.5 * k, ey - 3 * k, k, 3 * k);
        const sw = Math.sin(tNow * 2.2 + a.id); ctx.fillStyle = '#7a5530';
        for (let q = 0; q < 5; q++) ctx.fillRect(ex + Math.cos(sw - 1.2) * q * k, ey - 3 * k + Math.sin(sw - 1.2) * q * k, k, k);
        const ph = (tNow * 0.55 + a.id * 0.2) % 1;
        const px = ex + (cx - ex) * ph, py = ey + (cy - ey) * ph - Math.sin(ph * Math.PI) * 14 * k;
        ctx.fillStyle = '#2a2420'; ctx.fillRect(px - k / 2, py - k / 2, k * 1.2, k * 1.2);
      } else { // ariete y escalas
        ctx.fillStyle = '#5a3a1c'; ctx.fillRect(ex - 3 * k, ey - k, 6 * k, 2 * k); ctx.fillStyle = '#3a2a18'; ctx.fillRect(ex - 3 * k + Math.sin(tNow * 3) * k, ey - 2 * k, 6 * k, k);
      }
      // barra de asedio
      if (zc >= 0.8) {
        const bw = 3 * T, bx = cx - bw / 2, by = cy + 1.6 * T;
        ctx.fillStyle = '#000a'; ctx.fillRect(bx - 1, by - 1, bw + 2, 4);
        ctx.fillStyle = f.css; ctx.fillRect(bx, by, bw * clamp(a.siege.prog, 0, 1), 2);
      }
    }
    // batallas campales (dos años de animación)
    for (const b of s.battlesF || []) {
      const age = simTime - b.yr; if (age < 0 || age > 2.2) continue;
      const bx = b.x * T + T / 2, by = b.y * T + T / 2;
      if (!vis(bx, by, 40)) continue;
      const fw = s.factions[b.fw], fl = s.factions[b.fl]; if (!fw || !fl) continue;
      const fade = clamp(2.2 - age, 0, 1), kk = k * (b.big ? 1.25 : 1);
      ctx.globalAlpha = 0.35 * fade; ctx.fillStyle = '#b8a27a';
      for (let j = 0; j < 6; j++) { const ph = (tNow * 0.7 + j / 6) % 1, rr = (3 + ph * 5) * kk; ctx.fillRect(bx + Math.cos(j * 1.7) * 7 * kk - rr, by + Math.sin(j * 2.3) * 4 * kk - rr - ph * 4, rr * 2, rr * 1.4); }
      ctx.globalAlpha = fade;
      if (b.naval) {
        const ship = (x, y, col, sink) => { ctx.fillStyle = '#3a2614'; ctx.fillRect(x - 3 * kk, y + (sink ? 1.5 : 0) * kk, 6 * kk, 1.6 * kk); ctx.fillStyle = '#e8e0cc'; if (!sink) ctx.fillRect(x - 0.5 * kk, y - 4 * kk, 2.6 * kk, 3.4 * kk); ctx.fillStyle = col; ctx.fillRect(x - 0.6 * kk, y - 5 * kk, 1.8 * kk, kk); };
        for (let i = 0; i < 3; i++) { ship(bx - 7 * kk + Math.sin(tNow * 2 + i) * kk, by + (i - 1) * 5 * kk, fw.css, false); ship(bx + 7 * kk - Math.sin(tNow * 2 + i) * kk, by + (i - 1) * 5 * kk, fl.css, age > 1 && i !== 1); }
        if (((tNow * 3) | 0) % 2) { ctx.fillStyle = '#ffd24a'; ctx.fillRect(bx - 3 * kk, by - kk, kk, kk); ctx.fillRect(bx + 2 * kk, by + 2 * kk, kk, kk); }
        ctx.globalAlpha = 1; continue;
      }
      const clash = Math.sin(tNow * 6) * 1.2 * kk;
      const man = (x, y, col, fallen, dir) => {
        if (fallen) { ctx.fillStyle = col; ctx.fillRect(x - 1.5 * kk, y + 0.6 * kk, 3 * kk, 1.1 * kk); ctx.fillStyle = '#e9c39a'; ctx.fillRect(x + dir * 1.6 * kk, y + 0.6 * kk, kk, kk); return; }
        ctx.fillStyle = '#c9c9c9'; ctx.fillRect(x + dir * 1.2 * kk, y - 4.5 * kk, 0.5 * kk, 4.5 * kk);
        ctx.fillStyle = '#e9c39a'; ctx.fillRect(x - 0.7 * kk, y - 3.4 * kk, 1.4 * kk, 1.2 * kk);
        ctx.fillStyle = col; ctx.fillRect(x - 0.8 * kk, y - 2.2 * kk, 1.6 * kk, 2.2 * kk);
        ctx.fillStyle = '#2a2018'; ctx.fillRect(x - 0.8 * kk, y, 0.6 * kk, 0.8 * kk); ctx.fillRect(x + 0.2 * kk, y, 0.6 * kk, 0.8 * kk);
      };
      for (let i = 0; i < 6; i++) for (let rk = 0; rk < 2; rk++) {
        const jit = ((i * 7 + rk * 3 + b.yr) % 5) * 0.5 * kk, oy = (i - 2.5) * 3.6 * kk + rk * 1.8 * kk;
        const push = clash * (((i + rk) % 2) ? 1 : 0.4);
        man(bx - (4 + rk * 3) * kk - jit + push, by + oy, fw.css, false, 1);
        man(bx + (4 + rk * 3) * kk + jit - push, by + oy, fl.css, age > 0.8 && (i + rk) % 3 === 0, -1);
      }
      for (let j = 0; j < 4; j++) if (((tNow * 12 + j * 5) | 0) % 4 === 0) { ctx.fillStyle = j % 2 ? '#fff' : '#ffd24a'; ctx.fillRect(bx - kk + ((j * 13) % 5) * kk * 0.6, by - 6 * kk + j * 3 * kk, kk, kk); }
      // el estandarte del vencedor
      ctx.fillStyle = '#2a2018'; ctx.fillRect(bx - 7 * kk, by - 14 * kk, 0.7 * kk, 11 * kk);
      ctx.fillStyle = fw.css; ctx.fillRect(bx - 6.3 * kk, by - 14 * kk + Math.sin(tNow * 5) * 0.6, 4 * kk, 2.6 * kk);
      ctx.globalAlpha = 1;
    }
  };
  const _dll = R.drawLifeLabels;
  R.drawLifeLabels = function (ctx, toS, zc) {
    if (_dll) _dll.call(this, ctx, toS, zc);
    const s = this.sim; if (!s || zc < 0.75) return;
    const simTime = s.year + (window.GAME && GAME.acc || 0);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const lab = (t, wx, wy, col, size) => {
      const [sx, sy] = toS(wx, wy);
      ctx.font = `${size}px "VT323", monospace`; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,8,6,0.9)'; ctx.strokeText(t, sx, sy); ctx.fillStyle = col; ctx.fillText(t, sx, sy);
    };
    for (const b of s.battlesF || []) {
      const age = simTime - b.yr; if (age < 0 || age > 2.2) continue;
      ctx.globalAlpha = clamp(2.2 - age, 0, 1);
      lab('⚔ ' + b.n.toUpperCase(), b.x * T + T / 2, b.y * T - 2.4 * T, b.big ? '#ffd24a' : '#f0e0c0', b.big ? 16 : 13);
      ctx.globalAlpha = 1;
    }
    if (zc >= 1.1) for (const a of s.armies) {
      if (!a.siege) continue;
      const c = s.cities[a.target]; if (!c) continue;
      const yrs = s.year - a.siege.y0;
      lab(`ASEDIO${yrs >= 1 ? ' · ' + yrs + (yrs === 1 ? ' AÑO' : ' AÑOS') : ''}`, c.x * T + T / 2, c.y * T + T / 2 + 2.4 * T, '#ff9a6a', 12);
    }
  };

  // ═════════ las frases en la ficha del personaje
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const _pChar = U.pChar;
  U.pChar = function (ch) {
    const h = _pChar.call(this, ch);
    if (!ch || !ch.quotes || !ch.quotes.length) return h;
    const b = '<h3>FRASES</h3>' + ch.quotes.slice(-4).map(q => `<div class="quote">«${esc(q.t)}»<div class="muted small">— ${esc(q.where)}, año ${q.y}</div></div>`).join('');
    const j = h.indexOf('<h3>RASGOS');
    return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b;
  };
})();
