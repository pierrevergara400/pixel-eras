// Lore: causas de guerra, leyendas de fundación, biografías y anales generados a partir de la historia simulada.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const has = (arr, k) => arr.indexOf(k) >= 0;
  const P = PX.Sim.prototype;
  const TR = PX.TRAITS;
  // «del Reino de X» / «de la República de X»
  P.deF = function (f) { return this.art(f) === 'el ' ? 'del ' : 'de la '; };

  // ───────────────────────── casus belli
  P.casusBelli = function (a, b) {
    const r = this.rng, y = this.year;
    const ra = this.religions[a.religion], rb = this.religions[b.religion];
    const ru = this.chars[a.ruler], rv = this.chars[b.ruler];
    const T = ru ? `${this.titleOf(ru)} ${this.charName(ru)}` : a.name;
    let near = null, bd = 1e9;
    for (const id of b.cities) { const c = this.cities[id]; for (const oid of a.cities.slice(0, 8)) { const o = this.cities[oid]; const d = Math.hypot(c.x - o.x, c.y - o.y); if (d < bd) { bd = d; near = c; } } }
    const C = [];
    const add = (k, w, why, target, extra) => C.push(Object.assign({ k, w, why, target: target || near }, extra || {}));
    // ciudad santa en manos infieles
    if (!ra.folk && ra.holy >= 0) { const hc = this.cities[ra.holy]; if (hc.alive && hc.faction === b.id && b.religion !== a.religion) add('santa', 5, `${hc.name}, la ciudad santa donde nació ${ra.name}, estaba en manos de infieles. Los sacerdotes de ${a.name} exigieron liberarla.`, hc); }
    if (a.religion !== b.religion && has(ra.tenets, 'guerra_santa')) add('santa', 3, `Los sacerdotes de ${ra.name} predicaban que los seguidores de ${rb.name} eran herejes a los que había que someter por la espada.`);
    // reconquista
    for (const id of b.cities) {
      const c = this.cities[id];
      if (c.owners.indexOf(a.id) >= 0 && c.owners[c.owners.length - 1] === b.id && y - c.conquered < 200) { add('reconquista', 4, `${a.name} nunca aceptó la pérdida de ${c.name}, que le fue arrebatada en el ${PX.fmtYear(c.conquered)}.`, c); break; }
    }
    // reclamación dinástica
    if (ru && rv && b.house >= 0) {
      const mom = this.chars[ru.mother], sp = this.chars[ru.spouse];
      const h = this.houses[b.house];
      if (mom && mom.house === b.house) add('reclamo', 4, `${T} era hij${ru.female ? 'a' : 'o'} de ${mom.name}, princesa de la Casa ${h.name}, y reclamó el trono de ${b.name} por derecho de sangre.`, this.cities[b.capital]);
      else if (sp && sp.house === b.house) add('reclamo', 2.5, `${T} estaba casad${ru.female ? 'a' : 'o'} con ${sp.name} de la Casa ${h.name} y reclamó para su familia el trono de ${b.name}.`, this.cities[b.capital]);
      else if (ru.house >= 0 && this.houses[ru.house].realms.indexOf(b.id) >= 0 && ru.house !== b.house) add('reclamo', 3, `La Casa ${this.houses[ru.house].name} había reinado antes en ${b.name}, y ${T} quiso recuperar el trono de sus antepasados.`, this.cities[b.capital]);
    }
    // venganza
    const rl = this.peekRel(a.id, b.id);
    if (rl && rl.lastWar != null && rl.grief > 12) {
      const w = this.wars[rl.lastWar];
      const lost = (w.winner === 'A' && w.def.indexOf(a.id) >= 0) || (w.winner === 'D' && w.att.indexOf(a.id) >= 0);
      if (lost) add('venganza', 3, `${a.name} ardía en deseos de vengar la humillante derrota sufrida en la ${w.name}.`);
      else add('venganza', 1, `Las heridas de la ${w.name} nunca cerraron del todo entre ambos pueblos.`);
    }
    // riquezas
    const want = [];
    for (const id of b.cities) { const c = this.cities[id]; for (const k of c.res) { const rs = PX.RES[k]; if ((rs.lux >= 1.2 || rs.mil) && !this.hasRes(a, rs.k) && a.era >= (rs.era || 0)) want.push({ c, rs }); } }
    if (want.length) {
      const pk = r.pick(want);
      const greedy = ru && has(ru.traits, 'codicioso');
      add('riquezas', greedy ? 4 : 2, `${a.name} codiciaba ${pk.rs.mil ? 'el ' + pk.rs.n.toLowerCase() : 'las riquezas'} de ${pk.c.name}${pk.rs.mil ? '' : ' (' + pk.rs.n.toLowerCase() + ')'}${greedy ? `, y la codicia de ${ru.name} hizo el resto` : ''}.`, pk.c, { res: pk.rs.k });
    }
    // excomulgado
    if (b.excom > y && a.religion === b.religion) add('excomunion', 4, `El soberano de ${b.name} había sido excomulgado: ${a.name} se presentó como brazo armado de la fe.`);
    // ambición
    if (ru && (has(ru.traits, 'ambicioso') || ru.conq >= 2)) add('ambicion', 2.5, `${T}, ${ru.female ? 'ambiciosa' : 'ambicioso'} e incansable, soñaba con extender su dominio${a.gov === 'reino' ? ' y ceñirse una corona imperial' : ''}.`);
    if (a.gov === 'horda') add('saqueo', 3, `Los jinetes de ${a.name} buscaban botín y nuevos pastos en las tierras de ${b.name}.`);
    // insulto
    let wi = 0.7; if (ru && (has(ru.traits, 'paranoico') || has(ru.traits, 'cruel'))) wi *= 3; if (has(this.cultures[a.culture].traditions, 'duelos')) wi *= 2;
    const insults = [
      `un embajador de ${a.name} fue humillado y expulsado de la corte de ${b.name}`,
      `${b.name} dio refugio a un traidor buscado por ${a.name}`,
      `${b.name} rompió un compromiso matrimonial con la familia reinante de ${a.name}`,
      `unos mercaderes de ${a.name} fueron asesinados en ${near ? near.name : 'la frontera'}`,
      `soldados de ${b.name} profanaron un santuario en la frontera`,
      `${rv ? rv.name : 'el soberano de ' + b.name} se burló públicamente de ${ru ? ru.name : 'su rival'}`,
    ];
    add('insulto', wi, `Todo empezó cuando ${r.pick(insults)}. El honor exigía sangre.`);
    add('frontera', 2, `Una larga disputa por las tierras fronterizas en torno a ${near ? near.name : 'la frontera'} acabó en guerra.`);
    return r.weighted(C, c => c.w);
  };

  // ───────────────────────── leyendas de fundación
  const OMENS = [
    'un águila blanca se posó tres veces sobre la colina', 'allí brotaba un manantial que nunca se secaba', 'los ancianos soñaron con un río de luz que bajaba de los montes',
    'un ciervo de cuernos dorados guió a los cazadores hasta el valle', 'las piedras del lugar cantaban cuando soplaba el viento', 'una estrella cayó del cielo en aquel mismo lugar',
    'un lobo amamantó allí a dos niños perdidos', 'el humo de las hogueras subía recto hasta los dioses', 'una anciana ciega señaló el lugar antes de morir', 'allí el primer arado no tropezó con una sola piedra',
  ];
  const SEA_OMENS = ['una tormenta arrojó sus barcas a esta orilla', 'un banco de delfines escoltó sus barcas hasta la bahía', 'las gaviotas les mostraron el camino hacia tierra firme', 'la marea dejó en la playa un tronco tallado con símbolos sagrados'];
  const MEAN = ['piedra del alba', 'lugar de los ríos', 'casa del sol', 'el refugio', 'la que mira al mar', 'tierra prometida', 'colina de los ancestros', 'el vado', 'nido de águilas', 'la puerta del valle', 'fuego eterno', 'la bien regada'];
  P.makeLegend = function (c, f, parent) {
    const r = this.rng;
    const ruler = this.chars[f.ruler];
    const cul = this.cultures[c.culture];
    const by = parent ? `los colonos llegados de ${parent.name}` : ruler ? `${ruler.name}` : `los primeros pobladores`;
    const sea = parent && parent.land !== c.land;
    const omen = r.pick(sea || (c.coastal && r.chance(0.3)) ? SEA_OMENS : OMENS);
    let t = `Según la leyenda, ${by} eligieron este lugar porque ${omen}.`;
    if (!parent && ruler) t = `Según la leyenda, ${ruler.name} eligió este lugar porque ${omen}.`;
    if (r.chance(0.6)) t += ` Su nombre significa «${r.pick(MEAN)}» en la antigua lengua ${cul.name}.`;
    return t;
  };

  // ───────────────────────── biografía de un personaje
  // devuelve párrafos: arrays de cadenas y referencias
  P.biography = function (ch) {
    const out = [];
    const F = ch.female;
    const o = (m, f) => (F ? f : m);
    const father = this.chars[ch.father], mother = this.chars[ch.mother];
    const house = this.houses[ch.house];
    const cul = this.cultures[ch.culture];
    const city = this.cities[ch.city];
    // nacimiento
    const p1 = [ch.name, ` nació en el ${PX.fmtYear(ch.born)}`];
    if (city) p1.push(' en ', this.rc(city));
    if (father || mother) { p1.push(`, ${o('hijo', 'hija')} de `); if (father) p1.push(this.rp(father)); if (father && mother) p1.push(' y '); if (mother) p1.push(this.rp(mother)); }
    if (house) p1.push(', de la ', this.rh(house));
    p1.push('. ', `Pertenecía al pueblo `, this.ru(cul), '.');
    out.push(p1);
    // carácter
    if (ch.traits.length) {
      const adj = ch.traits.map(k => TR[k].n.toLowerCase());
      const best = ['mar', 'dip', 'ste', 'lea'].reduce((a, b) => (ch[b] > ch[a] ? b : a), 'mar');
      const skill = { mar: o('un guerrero temible', 'una guerrera temible'), dip: o('un hábil negociador', 'una hábil negociadora'), ste: o('un administrador prudente', 'una administradora prudente'), lea: o('un hombre de gran saber', 'una mujer de gran saber') }[best];
      const lst = adj.length > 1 ? adj.slice(0, -1).join(', ') + ' y ' + adj[adj.length - 1] : adj[0];
      out.push([`Sus contemporáneos l${o('o', 'a')} describían como ${lst}; ${ch[best] >= 12 ? 'fue sobre todo ' + skill : ch[best] <= 6 ? 'no destacó en nada' : 'tenía fama de ser ' + skill}.`]);
    }
    // ascenso y reinado
    const realm = ch.reignStart != null ? this.factions[ch.faction >= 0 ? ch.faction : ch.court] : null;
    const f = realm && this.factions[ch.rulerOf >= 0 ? ch.rulerOf : realm.id];
    if (ch.reignStart != null && f) {
      const pred = this.chars[ch.pred];
      const age = ch.reignStart - ch.born;
      const tt = this.titleOf(ch) || 'soberano';
      const p = [];
      switch (ch.how) {
        case 'herencia': p.push(`Heredó el trono ${this.deF(f)}`, this.rf(f), pred ? [' a la muerte de ', this.rp(pred)] : '', ` en el ${PX.fmtYear(ch.reignStart)}, con ${age} años.`); break;
        case 'usurpacion': p.push(`Se hizo con el poder en `, this.art(f), this.rf(f), ` en el ${PX.fmtYear(ch.reignStart)}`, pred ? [', tras la muerte sin heredero de ', this.rp(pred)] : '', ', fundando una nueva dinastía.'); break;
        case 'eleccion': p.push(`Fue ${o('elegido', 'elegida')} ${tt} ${this.deF(f)}`, this.rf(f), ` en el ${PX.fmtYear(ch.reignStart)}, a los ${age} años.`); break;
        case 'conclave': p.push(`El cónclave l${o('o', 'a')} eligió ${tt} ${this.deF(f)}`, this.rf(f), ` en el ${PX.fmtYear(ch.reignStart)}, cuando ya tenía ${age} años.`); break;
        case 'rebelion': p.push(`Encabezó la rebelión que dio origen ${this.art(f) === 'el ' ? 'al ' : 'a la '}`, this.rf(f), ` en el ${PX.fmtYear(ch.reignStart)}.`); break;
        case 'colono': p.push(`Guió a un grupo de colonos hacia nuevas tierras y fundó `, this.art(f), this.rf(f), ` en el ${PX.fmtYear(ch.reignStart)}.`); break;
        case 'profeta': p.push(`Predicó una nueva fe y, al frente de sus seguidores, fundó `, this.art(f), this.rf(f), ` en el ${PX.fmtYear(ch.reignStart)}.`); break;
        case 'fundador': p.push(`Guió a su pueblo en los primeros años ${this.deF(f)}`, this.rf(f), '.'); break;
        default: p.push(`Gobernó `, this.art(f), this.rf(f), ` desde el ${PX.fmtYear(ch.reignStart)}.`);
      }
      out.push(p);
      const end = ch.reignEnd != null ? ch.reignEnd : this.year;
      const wars = this.wars.filter(w => (w.att.indexOf(f.id) >= 0 || w.def.indexOf(f.id) >= 0 || w.joined.some(j => j.f === f.id)) && w.start >= ch.reignStart && w.start <= end);
      if (wars.length) {
        const q = [`Durante su ${PX.GOV[f.gov].elective ? 'mandato' : 'reinado'}, ${this.art(f)}${f.name} ${wars.length === 1 ? 'libró una guerra' : `libró ${wars.length} guerras`}: `];
        wars.slice(0, 5).forEach((w, i) => {
          if (i) q.push(i === Math.min(wars.length, 5) - 1 ? ' y ' : ', ');
          q.push('la ', this.rw(w));
          if (!w.active) {
            const won = (w.winner === 'A') === (w.att.indexOf(f.id) >= 0);
            q.push(w.winner === 'white' ? ' (sin vencedor)' : won ? ' (victoria)' : ' (derrota)');
          } else q.push(' (aún en curso)');
        });
        if (wars.length > 5) q.push(` y ${wars.length - 5} más`);
        q.push('.');
        if (ch.conq >= 1) q.push(` Personalmente se le atribuyen ${Math.round(ch.conq)} conquistas.`);
        out.push(q);
      } else if (end - ch.reignStart > 10) out.push([`Su ${PX.GOV[f.gov].elective ? 'mandato' : 'reinado'} fue una época de paz.`]);
    }
    // hechos
    if (ch.deeds.length) out.push(['Hechos notables: ', ch.deeds.slice(-8).join(' ')]);
    // familia
    const spouses = ch.spouses.map(id => this.chars[id]).filter(Boolean);
    const kids = ch.children.map(id => this.chars[id]);
    if (spouses.length || kids.length) {
      const q = [];
      if (spouses.length) { q.push(`Se casó con `); spouses.forEach((s, i) => { if (i) q.push(' y luego con '); q.push(this.rp(s)); }); q.push('. '); }
      if (kids.length) {
        const rulers = kids.filter(k => k.reignStart != null);
        q.push(`Tuvo ${kids.length} ${kids.length === 1 ? (kids[0].female ? 'hija' : 'hijo') : 'hijos'}`);
        if (rulers.length) { q.push(', entre ell' + (rulers.every(k => k.female) ? 'as ' : 'os '), ...rulers.slice(0, 3).flatMap((k, i) => [i ? ', ' : '', this.rp(k)]), rulers.length === 1 ? ', que llegó a gobernar' : ', que llegaron a gobernar'); }
        q.push('.');
      } else if (spouses.length) q.push('No tuvo descendencia.');
      out.push(q);
    }
    // muerte y legado
    if (ch.died != null) {
      const age = ch.died - ch.born;
      const how = { batalla: ' en el campo de batalla', asesinato: o(', asesinado en una conjura', ', asesinada en una conjura'), ejecutado: o(', ejecutado por sus enemigos', ', ejecutada por sus enemigos'), plaga: ' víctima de la plaga' }[ch.cause] || '';
      const q = [`Murió en el ${PX.fmtYear(ch.died)} a los ${age} años${how}.`];
      if (ch.epithet) q.push(` La posteridad l${o('o', 'a')} recuerda como «${ch.epithet}».`);
      if (ch.reignStart != null && f) {
        const idx = f.rulers.indexOf(ch.id);
        const next = idx >= 0 ? this.chars[f.rulers[idx + 1]] : null;
        if (next) q.push(' Le sucedió ', this.rp(next), '.');
      }
      out.push(q);
    } else out.push([`Vive aún, con ${this.year - ch.born} años.`]);
    return out;
  };

  // ───────────────────────── anales de un reino
  P.annals = function (f) {
    const out = [];
    const par = this.factions[f.parent];
    const cul = this.cultures[f.culture];
    const p = [this.art(f, true), this.rf(f)];
    const o = { colonia: [' nació como colonia de ', par ? this.rf(par) : 'otro pueblo'], teocracia: [' nació cuando los sacerdotes tomaron el poder, separándose de ', par ? this.rf(par) : 'su antiguo señor'] }[f.origin];
    if (f.founded <= 1) p.push(` es uno de los pueblos originarios: sus fundadores llegaron en el ${PX.fmtYear(f.founded)}.`);
    else if (o) p.push(...o, ` en el ${PX.fmtYear(f.founded)}.`);
    else if (par) p.push(` se separó de `, this.rf(par), ` en el ${PX.fmtYear(f.founded)}.`);
    else p.push(` fue fundado en el ${PX.fmtYear(f.founded)}.`);
    p.push(' Su pueblo es ', this.ru(cul), ' y su fe oficial ', this.relArt(this.religions[f.religion]), this.rr(this.religions[f.religion]), '.');
    out.push(p);
    if (f.govHist.length) {
      const q = ['Formas de gobierno: '];
      f.govHist.slice(-6).forEach((h, i) => { if (i) q.push(' → '); q.push(`${PX.GOV[h.g].n} (${PX.fmtYear(h.y)})`); });
      q.push('.'); out.push(q);
    }
    const houses = []; for (const id of f.rulers) { const h = this.chars[id].house; if (h >= 0 && houses.indexOf(h) < 0) houses.push(h); }
    if (f.rulers.length) {
      const q = [`Ha tenido ${f.rulers.length} gobernantes`];
      if (houses.length) { q.push(` de ${houses.length} ${houses.length === 1 ? 'dinastía' : 'dinastías'}: `); houses.slice(0, 6).forEach((h, i) => { if (i) q.push(', '); q.push(this.rh(this.houses[h])); }); }
      q.push('.');
      const longest = f.rulers.map(id => this.chars[id]).filter(c => c.reignStart != null).sort((a, b) => ((b.reignEnd ?? this.year) - b.reignStart) - ((a.reignEnd ?? this.year) - a.reignStart))[0];
      if (longest) q.push(' El reinado más largo fue el de ', this.rp(longest), ` (${(longest.reignEnd ?? this.year) - longest.reignStart} años).`);
      out.push(q);
    }
    const wars = this.wars.filter(w => w.att.indexOf(f.id) >= 0 || w.def.indexOf(f.id) >= 0);
    if (wars.length) {
      let won = 0, lost = 0; for (const w of wars) if (!w.active && w.winner !== 'white') { if ((w.winner === 'A') === (w.att.indexOf(f.id) >= 0)) won++; else lost++; }
      const big = wars.slice().sort((a, b) => b.captured - a.captured)[0];
      out.push([`Ha participado en ${wars.length} guerras (${won} victorias, ${lost} derrotas). La más sangrienta fue la `, this.rw(big), '.']);
    }
    const wonders = []; for (const c of this.cities) for (const w of c.wonders) if (w.f === f.id) wonders.push(w.n);
    if (wonders.length) out.push([`Sus soberanos levantaron ${wonders.slice(0, 4).join(', ')}${wonders.length > 4 ? ' y otras obras' : ''}.`]);
    out.push([`En su apogeo llegó a ${f.peakCities} ciudades y ${PX.fmtNum(f.peakPop)} habitantes.`]);
    return out;
  };
})();
