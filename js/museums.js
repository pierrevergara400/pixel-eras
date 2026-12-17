// Fase 15 · museos y tesoros. Los grandes Estados abren gabinetes de maravillas y museos donde se juntan sus
// tesoros; las obras maestras de los genios, los códices de leyes y los mapas de los exploradores se vuelven
// objetos legendarios; hay robos del siglo, exposiciones universales y pueblos que piden que les devuelvan lo suyo.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype;
  const alive = c => c && c.died == null;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const fmt = n => (PX.fmtNum ? PX.fmtNum(n) : String(n));
  if (PX.ART_ICON) Object.assign(PX.ART_ICON, { obra: '▣', codice: '☷', mapa: '✣', instrumento: '☉', estatua: '♜' });
  PX.ART_KIND = { corona: 'Corona', espada: 'Espada legendaria', libro: 'Libro sagrado', reliquia: 'Reliquia', joya: 'Joya', obra: 'Obra maestra', codice: 'Códice de leyes', mapa: 'Mapa', instrumento: 'Instrumento científico', estatua: 'Estatua' };
  const _artArt = P.artArt;
  P.artArt = function (a, cap) {
    if (['obra', 'mapa', 'instrumento', 'codice', 'estatua'].indexOf(a.k) < 0) return _artArt.call(this, a, cap);
    const t = /^(El|La|Los|Las) /.test(a.name) ? '' : { mapa: 'el ', instrumento: 'el ', codice: 'el ', estatua: 'la ', obra: '' }[a.k];
    return cap && t ? t.charAt(0).toUpperCase() + t.slice(1) : t;
  };
  // los objetos recuerdan de dónde salieron
  const _new = P.newArtifact;
  P.newArtifact = function (...args) {
    const a = _new.apply(this, args);
    if (a) a.home = a.city;
    return a;
  };

  const museumName = (s, f, c) => f.era >= 8 ? `Museo Nacional de ${f.baseName}` : f.era >= 7 ? (PX.GOV[f.gov].elective ? `Museo de ${c.name}` : `Museo Real de ${c.name}`) : `Gabinete de Maravillas de ${c.name}`;
  const arts = (s, c) => (s.artifacts || []).filter(a => !a.lost && a.city === c.id);

  P.museumStep = function () {
    const r = this.rng, y = this.year, A = this.artifacts || (this.artifacts = []);
    // obras maestras, mapas e instrumentos de los grandes genios
    for (const id of this.figures || []) {
      const ch = this.chars[id]; if (!ch || !ch.fig || ch.masterpiece || (ch.fame || 0) < 7 || !ch.fig.works.length) continue;
      const kind = { artista: 'obra', sabio: 'instrumento', explorador: 'mapa' }[ch.fig.k]; if (!kind || !r.chance(0.25)) continue;
      const c = this.cities[ch.city], f = c ? this.factions[c.faction] : null; if (!f || !f.alive) continue;
      const w = ch.fig.works.slice().sort((a, b) => (b.y || 0) - (a.y || 0))[0];
      const nm = kind === 'obra' ? w.n.replace(/^(el|la) (cuadro|fresco|poema|estatua|tratado|sinfonía) /i, '').replace(/[«»]/g, '') : kind === 'mapa' ? `El mapa de ${ch.name}` : `El astrolabio de ${ch.name}`;
      ch.masterpiece = true;
      const a = this.newArtifact(kind, nm, f, ch, kind === 'obra' ? `La obra más celebrada de ${ch.name}.` : kind === 'mapa' ? `El mapa que trazó ${ch.name} en sus viajes: costas que nadie había dibujado antes.` : `El instrumento con el que ${ch.name} midió el cielo.`, '', c);
      if (a) a.museumPiece = true;
    }
    // los códices de leyes
    for (const f of this.factions) if (f.alive && f.code && typeof f.code === 'object' && f.code.n && !f.code.art && f.era <= 4 && r.chance(0.06)) {
      f.code.art = true;
      this.newArtifact('codice', f.era <= 2 ? `Las tablillas del ${f.code.n}` : `El manuscrito del ${f.code.n}`, f, this.chars[f.code.by] || null, `Las leyes de ${f.name}, grabadas para que nadie pudiera decir que no las conocía.`, '', this.cities[f.capital]);
    }
    if (this.maxEra < 6) return;
    // fundar museos
    for (const f of this.factions) {
      if (!f.alive || f.era < 6) continue;
      const c = this.cities[f.capital]; if (!c || !c.alive) continue;
      const own = A.filter(a => !a.lost && a.f === f.id).length;
      if (!c.museum && (own >= 2 || (c.level >= 4 && f.era >= 7)) && r.chance(0.12)) {
        const ru = this.chars[f.ruler];
        c.museum = { name: museumName(this, f, c), y, by: ru ? ru.id : -1, visitors: 0, era: f.era };
        this.institutionFound?.('museum', c.museum, c.id);
        const ex = arts(this, c);
        this.log(2, 'cultura', ['Abre sus puertas el ', c.museum.name, ' en ', this.rc(c), ex.length ? [': en sus salas se exponen ', this.artArt(ex[0]), this.ra(ex[0]), ex.length > 1 ? ` y ${ex.length - 1} tesoro${ex.length > 2 ? 's' : ''} más` : ''] : '', '.'].flat(), f.era >= 7 ? 'Por primera vez, cualquiera podía entrar a ver los tesoros que antes solo veían los reyes.' : 'Una colección de rarezas, reliquias y curiosidades, abierta a los sabios y a los invitados del príncipe.');
        if (ru) ru.deeds.push(`Fundó el ${c.museum.name} (año ${y}).`);
      } else if (c.museum && c.museum.era < f.era && f.era >= 7 && c.museum.era < 7) { c.museum.name = museumName(this, f, c); c.museum.era = f.era; }
    }
    for (const c of this.cities) if (c.alive && c.museum) {
      const ex = arts(this, c);
      for (const a of ex) a.museum = true;
      c.museum.visitors += Math.round(c.pop * 0.02 * (1 + ex.length)) + (this.mythMuseumVisitors?.(c) || 0);
      // el robo del siglo
      if (ex.length >= 2 && this.factions[c.faction].era >= 7 && r.chance(0.004)) {
        const a = r.pick(ex.filter(a => a.rel == null) .concat([]));
        if (!a) continue;
        const f = this.factions[c.faction], cul = this.cultures[c.culture];
        const th = this.newChar({ female: r.chance(0.3), born: y - r.int(25, 45), culture: cul, city: c, traits: [r.pick(['ambicioso', 'codicioso', 'carismatico'])], boost: 'ste' });
        th.role = th.female ? 'Ladrona de guante blanco' : 'Ladrón de guante blanco';
        a.lost = true; a.lostY = y; a.tx = c.x; a.ty = c.y; a.stolen = { y, by: th.id, from: c.id };
        a.hist.push({ y, t: `Robado del ${c.museum.name} por ${th.name}.` });
        th.deeds.push(`Robó ${this.artArt(a)}${a.name} del ${c.museum.name} (año ${y}).`);
        this.log(2, 'cultura', ['El robo del siglo: ', this.rp(th), ' se lleva ', this.artArt(a), this.ra(a), ' del ', c.museum.name, ' de ', this.rc(c), '.'], r.pick(['Entró por el tejado, durante la noche de fin de año.', 'Se hizo pasar por restauradora durante tres meses.', 'Los guardias juraron que la sala no se había abierto en toda la noche.', 'Dejaron en su lugar una copia tan buena que nadie lo notó durante semanas.']));
      }
    }
    // los robados aparecen… o no
    for (const a of A) if (a.stolen && a.lost && y - a.stolen.y <= 40 && r.chance(0.08)) {
      const c = this.successorCity(a.stolen.from); if (!c) continue;
      a.lost = false; a.city = c.id; a.f = c.faction;
      const th = this.chars[a.stolen.by];
      a.hist.push({ y, t: `Recuperado ${y - a.stolen.y} años después del robo.` });
      this.log(1, 'cultura', [this.artArt(a, true), this.ra(a), ' vuelve a ', this.rc(c), `, ${y - a.stolen.y} años después del robo.`], th ? (alive(th) ? `${th.name} nunca dijo dónde lo había tenido.` : `Apareció en la herencia de un coleccionista que había comprado a ${th.name}.`) : '');
      a.stolen = null;
    }
    // devoluciones: el pueblo de origen reclama lo suyo
    if (y % 10 === 2) for (const a of A) {
      const owner = a.manuscriptOwner ?? a.f0;
      if (a.lost || a.loan || a.rel != null || a.f === owner) continue;
      const home = this.factions[owner], hold = this.factions[a.f];
      if (!home || !home.alive || !hold || !hold.alive || home.era < 7 || hold.era < 7 || !r.chance(0.04)) continue;
      const rl = this.getRel(home.id, hold.id);
      if (rl.st === 'guerra') continue;
      const give = rl.op > 30 || (PX.GOV[hold.gov].elective && r.chance(0.35));
      if (give) {
        a.f = home.id; a.city = home.capital;
        a.hist.push({ y, t: `Devuelto a ${home.name} por ${hold.name}.` });
        rl.op = Math.min(100, rl.op + 25);
        this.log(2, 'diplomacia', [this.rf(hold), ' devuelve ', this.artArt(a), this.ra(a), ' a ', this.rf(home), `, ${y - (a.hist.find(h => /Botín|Robado/.test(h.t)) || { y: a.y }).y} años después.`], 'Hubo una ceremonia, discursos y lágrimas. Los conservadores del museo no fueron.');
      } else {
        rl.op = Math.max(-100, rl.op - 8); a.claimed = (a.claimed || 0) + 1;
        if (a.claimed <= 2) this.log(1, 'diplomacia', [this.rf(home), ' exige que ', this.rf(hold), ' le devuelva ', this.artArt(a), this.ra(a), ', y ', this.rf(hold), ' se niega.'], `«Lo conservamos mejor de lo que nunca lo habríais conservado vosotros», respondieron.`);
      }
    }
    // exposición universal
    if (this.maxEra >= 7 && y % 100 === 50) {
      const host = this.cities.filter(c => c.alive && c.museum && this.factions[c.faction].era >= 7).sort((a, b) => b.pop - a.pop)[0];
      if (host) {
        const lent = A.filter(a => !a.lost && a.rel == null).sort(() => r.next() - 0.5).slice(0, 3);
        host.museum.expo = (host.museum.expo || 0) + 1;
        this.factions[host.faction].prestige += 20;
        this.log(2, 'cultura', ['Exposición Universal en ', this.rc(host), lent.length ? [': millones de visitantes hacen cola para ver ', ...lent.flatMap((a, i) => [i ? (i === lent.length - 1 ? ' y ' : ', ') : '', this.artArt(a), this.ra(a)])] : '', '.'].flat(), 'Pabellones de todos los países, el primer ascensor, la primera noria y una torre de hierro que todos llamaron horrible el primer año y preciosa el segundo.');
      }
    }
  };
  PX.extendSaga('museos', function () { if (this.year % 5 === 2) this.museumStep(); });

  // ═════════ fichas
  const _pCity = U.pCity;
  U.pCity = function (c) {
    const h = _pCity.call(this, c); if (!c || !c.museum) return h;
    const s = this.sim, M = c.museum, ex = arts(s, c);
    const ic = PX.ART_ICON || {};
    const b = `<h3>🏛 ${esc(M.name.toUpperCase())}</h3><div class="museum"><div class="muted small">Abierto en el año ${M.y}${s.chars[M.by] ? ' por ' + this.lp(s.chars[M.by]) : ''} · ${fmt(M.visitors)} visitantes${M.expo ? ` · ${M.expo} exposición${M.expo > 1 ? 'es' : ''} universal${M.expo > 1 ? 'es' : ''}` : ''}</div>` +
      (ex.length ? `<div class="mus-grid">${ex.map(a => `<a class="mus-item" data-k="a" data-id="${a.id}"><span class="mus-ic">${ic[a.k] || '◆'}</span><b>${esc(a.name)}</b><span class="muted small">${esc((PX.ART_KIND[a.k] || '').toLowerCase())} · ${a.y}${a.f0 !== c.faction && s.factions[a.f0] ? ' · de ' + esc(s.factions[a.f0].baseName) : ''}</span></a>`).join('')}</div>` : '<p class="muted small">Las vitrinas están vacías: la colección se perdió o aún no ha llegado.</p>') + '</div>';
    const j = h.indexOf('<h3>TESOROS'); const k = j >= 0 ? h.indexOf('<h3', j + 4) : -1;
    return j >= 0 ? h.slice(0, j) + b + (k >= 0 ? h.slice(k) : '') : h + b;
  };
  const _pArt = U.pArtifact;
  U.pArtifact = function (a) {
    let h = _pArt.call(this, a); if (!a) return h;
    const kn = PX.ART_KIND[a.k];
    if (kn) h = h.replace(/<div class="sub">[^<]*/, `<div class="sub">${kn}${a.stolen && a.lost ? ' · robado' : a.lost ? ' · perdido' : a.museum ? ' · en un museo' : ''}`);
    h = h.replace(/<div class="geo-ico gold">undefined<\/div>/, `<div class="geo-ico gold">${(PX.ART_ICON || {})[a.k] || '◆'}</div>`);
    const c = this.sim.cities[a.city];
    if (!a.lost && c && c.museum) h = h.replace('<h3>VIAJES DEL OBJETO</h3>', `<p class="small">Se expone en el <b>${esc(c.museum.name)}</b>.</p><h3>VIAJES DEL OBJETO</h3>`);
    return h;
  };
  const st = document.createElement('style');
  st.textContent = `.mus-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(130px, 1fr)); gap: 6px; margin: 6px 0 8px; }
.mus-item { display: flex; flex-direction: column; gap: 2px; padding: 8px; border: 2px solid #5a4a2a; background: linear-gradient(#2a2318, #1c1810); cursor: pointer; text-decoration: none; color: inherit; }
.mus-item:hover { border-color: var(--gold); }
.mus-item .mus-ic { font-size: 22px; color: #ffe08a; line-height: 1; }
.mus-item b { color: #ffe08a; font-weight: normal; }`;
  document.head.appendChild(st);
})();
