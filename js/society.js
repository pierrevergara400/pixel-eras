// PIXEL ERAS · fase 12: sociedad. Conurbaciones (las ciudades grandes se funden con sus vecinas),
// clases sociales por ciudad con sus quejas y revueltas, éxodo rural, y una religión viva
// (concilios, órdenes religiosas, persecuciones).
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype, GOV = PX.GOV;
  const has = (a, k) => a.indexOf(k) >= 0;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  // ═════════ 1. conurbaciones
  P.successorCity = function (id) {
    const seen = new Set();
    let city = this.cities[id];
    while (city && !city.alive && city.merged != null && !seen.has(city.id)) {
      seen.add(city.id);
      city = this.cities[city.merged];
    }
    return city?.alive ? city : null;
  };

  P.moveUrbanHeritage = function (big, small) {
    const y = this.year, history = big.urbanHeritage || (big.urbanHeritage = []);
    for (const entry of small.urbanHeritage || []) history.push(entry.status === 'trasladada' ? { ...entry, status: 'histórica', ended: y } : entry);
    for (const type of ['school', 'bank', 'museum']) {
      const object = small[type];
      if (!object) continue;
      const active = !big[type] || big[type] === object;
      if (active) big[type] = object;
      const record = { type, from: small.id, to: big.id, y, status: active ? 'trasladada' : 'histórica', institution: object };
      history.push(record);
      (small.urbanArchive || (small.urbanArchive = [])).push(record);
      this.institutionUrbanMerged?.(type, object, small, big, active);
      delete small[type];
    }
    for (const artifact of this.artifacts || []) {
      if (artifact.lost || artifact.city !== small.id) continue;
      artifact.home ??= small.id;
      artifact.city = big.id;
      artifact.hist.push({ y, from: small.id, to: big.id, t: `Trasladado de ${small.name} a ${big.name} al unirse ambas ciudades.` });
    }
    const houses = (this.houses2 || []).filter(house => house.alive);
    let portAssigned = houses.some(house => house.ports.includes(big.id));
    for (const house of houses) {
      const hadPort = house.ports.includes(small.id);
      if (house.seat !== small.id && !house.branches.includes(small.id) && !hadPort) continue;
      if (house.seat === small.id) {
        house.seat = big.id;
        this.institutionSeatChanged?.(house, big.id, 'conurbación');
      }
      house.branches = [...new Set(house.branches.map(id => id === small.id ? big.id : id))];
      if (hadPort) {
        house.ports = house.ports.filter(id => id !== small.id);
        if (!portAssigned && big.coastal && big.port >= 0) { house.ports.push(big.id); portAssigned = true; }
      }
      house.hist.push({ y, txt: `Trasladó su presencia comercial de ${small.name} a ${big.name}.` });
    }
  };

  P.mergeCity = function (big, small) {
    if (!big?.alive || !small?.alive || big === small || big.faction !== small.faction) return false;
    const L = this.land, y = this.year;
    const f = this.factions[big.faction];
    const before = big.pop;
    const incoming = this.mixOf(small).map(m => ({ cul: m.cul, rel: m.rel, n: m.p * small.pop }));
    if (this.finalFoundations) this.populationTransfer('conurbación', small.pop);
    big.pop += small.pop; if (big.pop > big.peak) big.peak = big.pop;
    this.receiveCohorts(big, incoming, before);
    (big.barrios || (big.barrios = [])).push(small.name, ...(small.barrios || []));
    for (const wonder of small.wonders) if (!big.wonders.includes(wonder)) big.wonders.push(wonder);
    if (small.art) {
      const art = big.art || (big.art = []);
      for (const work of small.art) if (!art.includes(work)) art.push(work);
    }
    this.moveUrbanHeritage(big, small);
    for (const sh of this.shrines || []) if (sh.city === small.id) sh.city = big.id;
    for (const id of this.figures || []) { const ch = this.chars[id]; if (ch && ch.city === small.id) ch.city = big.id; }
    if (L && small.urban) {
      const urban = big.urban || (big.urban = []), fields = big.fields || (big.fields = []);
      for (const t of small.urban) { if (L.owner[t] === small.id) { L.owner[t] = big.id; urban.push(t); } }
      for (const t of small.fields || []) { if (L.owner[t] === small.id) { L.owner[t] = big.id; fields.push(t); } }
      small.urban = []; small.fields = [];
    }
    if (f.capital === small.id) f.capital = big.id;
    small.alive = false; small.destroyed = y; small.pop = 0; small.merged = big.id;
    // su sitio no queda libre: ahora es un barrio de la gran ciudad (no se funda otra aldea encima)
    this.markCityOwnershipChanged();
    return true;
  };
  P.conurbStep = function () {
    const y = this.year;
    if (y % 10 !== 7) return;
    const cs = this.cities.filter(c => c.alive && c.level >= 4).sort((a, b) => b.pop - a.pop);
    const gone = new Set(), per = new Map();
    const r = this.rng;
    for (const big of cs) {
      if (gone.has(big.id)) continue;
      const f = this.factions[big.faction];
      if ((per.get(f.id) || 0) >= 2) continue;
      for (const o of this.citiesNear(big, 8)) {
        if (!o.alive || o.id === big.id || gone.has(o.id) || o.faction !== big.faction || o.land !== big.land) continue;
        const d = Math.hypot(o.x - big.x, o.y - big.y);
        // una aldea pegada a una gran ciudad acaba siendo un barrio; dos ciudades grandes, una sola conurbación
        const village = o.level <= 2 && o.pop < big.pop * 0.25 && d <= 5.8 && f.era >= 3;
        const twin = o.level >= 4 && f.era >= 5 && d <= 6.5 && o.pop >= 8000 && big.pop >= 10000;
        if (!village && !twin) continue;
        if (!r.chance(twin ? 0.25 : 0.12)) continue;
        if (o.id === f.capital && !twin) continue;
        const was = o.name, wasPop = o.pop;
        this.mergeCity(big, o); gone.add(o.id); per.set(f.id, (per.get(f.id) || 0) + 1);
        let event;
        if (twin) event = this.log(big.pop >= 30000 ? 2 : 1, 'fundacion', [this.rc(big), ' y ', { k: 'c', id: o.id, n: was }, ' crecen hasta tocarse: forman una sola gran ciudad, y ', was, ' pasa a ser uno de sus barrios.'], `Entre las dos ya no quedaban campos, solo calles. ${PX.fmtNum(Math.round(big.pop))} habitantes vivían ahora bajo un mismo nombre.`);
        else if (wasPop > 300) event = this.log(1, 'fundacion', ['La ciudad de ', this.rc(big), ' crece y engulle la aldea de ', was, ', que pasa a ser un barrio.']);
        if (event && !this.historyDisabled) {
          const effects = [{ name: 'población incorporada', from: o.id, to: big.id, value: wasPop }];
          for (const item of o.urbanArchive || []) if (item.y === y && item.to === big.id) {
            effects.push({ name: 'institución urbana', value: item.type, status: item.status, from: o.id, to: big.id });
          }
          for (const artifact of this.artifacts || []) {
            const move = artifact.hist.at(-1);
            if (artifact.city === big.id && move?.from === o.id && move.y === y) effects.push({
              name: 'patrimonio trasladado', ref: { k: 'a', id: artifact.id }, from: o.id, to: big.id,
            });
          }
          this.historyRecord?.(event, { rule: 'conurbStep', primary: [{ k: 'c', id: o.id }, { k: 'c', id: big.id }],
            conditions: [{ name: 'distancia', value: d }, { name: 'modalidad', value: twin ? 'gemelas' : 'aldea' }], effects });
        }
        break;
      }
    }
  };

  // ═════════ 2. clases sociales
  // campesinos, artesanos, burgueses (mercaderes y banqueros), clero, nobleza, obreros
  const CL = ['campesinos', 'artesanos', 'burgueses', 'clero', 'nobleza', 'obreros'];
  PX.CLASS = {
    campesinos: { n: 'Campesinos', c: '#8a6a3a' }, artesanos: { n: 'Artesanos', c: '#b07a40' }, burgueses: { n: 'Burgueses', c: '#6a3a8a' },
    clero: { n: 'Clero', c: '#e9e2cf' }, nobleza: { n: 'Nobleza', c: '#c9a227' }, obreros: { n: 'Obreros', c: '#5a6a7a' },
  };
  PX.CLASSES = CL;
  P.classTarget = function (c, f) {
    const e = f.era, lv = c.level, cul = this.cultures[c.culture], tr = cul.traditions || [];
    const G = GOV[f.gov] || {};
    const t = { campesinos: 0, artesanos: 0, burgueses: 0, clero: 0, nobleza: 0, obreros: 0 };
    const urban = clamp(0.05 + lv * 0.1 + (e >= 7 ? 0.25 : e >= 5 ? 0.08 : 0), 0, 0.9);
    t.clero = (e >= 1 ? 0.04 : 0.02) * (f.gov === 'teocracia' || f.gov === 'califato' ? 2 : 1) * (e >= 7 ? 0.4 : 1);
    t.nobleza = e >= 2 ? (G.elective ? (e >= 6 ? 0.005 : 0.02) : 0.04) : 0.02;
    t.burgueses = e >= 2 ? urban * (0.12 + (has(tr, 'mercaderes') ? 0.08 : 0) + (f.gov === 'mercante' || f.gov === 'liga' ? 0.1 : 0) + (e >= 6 ? 0.08 : 0)) : 0;
    t.obreros = e >= 7 ? urban * 0.55 : 0;
    t.artesanos = urban * (e >= 7 ? 0.15 : 0.6);
    t.campesinos = Math.max(0.05, 1 - t.clero - t.nobleza - t.burgueses - t.obreros - t.artesanos);
    if (e >= 8) { t.campesinos *= 0.5; }
    let sum = 0; for (const k of CL) sum += t[k]; for (const k of CL) t[k] /= sum;
    return t;
  };
  // descontento de cada clase (0 contenta … 1 furiosa)
  P.classMood = function (c, f, k) {
    const e = f.era, G = GOV[f.gov] || {}, R = f.reforms || {};
    const ru = this.chars[f.ruler];
    let m = 0.2;
    if (k === 'campesinos') {
      m += f.wars ? 0.15 : 0;
      m += c.pop > c.cap * 0.95 ? 0.2 : 0;   // tierra escasa, hambre
      if (e >= 5 && !R.servidumbre && !G.elective) m += 0.15;
      if (ru && (has(ru.traits, 'cruel') || has(ru.traits, 'codicioso'))) m += 0.1;
      if (c.plague > 0) m += 0.15;
    } else if (k === 'artesanos') {
      m += e >= 7 ? 0.2 : 0; // las fábricas arruinan los talleres
      if (c.bank) m -= 0.05;
    } else if (k === 'burgueses') {
      if (e >= 6 && !G.elective && f.gov !== 'constitucional') m += 0.3; // quieren parlamento
      if (f.wars) m += 0.08;
      if (f.gov === 'popular') m += 0.5;
    } else if (k === 'clero') {
      if (c.religion !== f.religion) m += 0.35;
      if (e >= 7) m += 0.1;
      if (f.gov === 'teocracia' || f.gov === 'califato') m -= 0.15;
    } else if (k === 'nobleza') {
      if (G.elective) m += 0.35;
      if (R.servidumbre) m += 0.15;
      if (ru && ru.house >= 0 && this.age(ru) < 18) m += 0.15;
    } else if (k === 'obreros') {
      m += 0.25;
      if (R.sufragio) m -= 0.1; if (R.sanidad) m -= 0.1; if (R.escuela) m -= 0.05;
      if (f.gov === 'popular') m -= 0.25;
      if (f.gov === 'junta' || f.gov === 'regimen') m += 0.15;
    }
    return clamp(m, 0, 1);
  };
  P.classStep = function () {
    const y = this.year, r = this.rng;
    for (const c of this.cities) {
      if (!c.alive || (c.id + y) % 5) continue;
      const f = this.factions[c.faction]; if (!f) continue;
      const t = this.classTarget(c, f);
      if (!c.cls) c.cls = Object.assign({}, t);
      for (const k of CL) c.cls[k] += (t[k] - c.cls[k]) * 0.15;
      let unrest = 0;
      c.mood = {};
      for (const k of CL) { const m = this.classMood(c, f, k); c.mood[k] = m; unrest += c.cls[k] * m * (k === 'nobleza' ? 6 : k === 'clero' ? 3 : k === 'burgueses' ? 2 : 1); }
      c.unrest = clamp(unrest, 0, 1);
    }
    // revueltas de clase: una por década como mucho en cada Estado
    if (y % 2) return;
    for (const f of this.factions) {
      if (!f.alive || f.era < 2 || y - (f.lastClassRevolt || -999) < 50 || y - (this._lastClassRevW || -999) < 5) continue;
      const cs = f.cities.map(id => this.cities[id]).filter(c => c.mood);
      if (!cs.length) continue;
      const c = cs.reduce((a, b) => (b.unrest > a.unrest ? b : a));
      if (c.unrest < 0.5 || !r.chance((c.unrest - 0.45) * 0.18)) continue;
      // la clase más furiosa (ponderada por su peso)
      let best = null, bw = 0;
      for (const k of CL) { const w = c.cls[k] * c.mood[k] * (k === 'nobleza' ? 6 : k === 'clero' ? 3 : k === 'burgueses' ? 2 : 1); if (w > bw && c.mood[k] > 0.45) { bw = w; best = k; } }
      if (!best) continue;
      f.lastClassRevolt = y; this._lastClassRevW = y;
      this.classRevolt(f, c, best);
    }
  };
  P.classRevolt = function (f, c, k) {
    const r = this.rng, y = this.year, ru = this.chars[f.ruler], e = f.era;
    const R = f.reforms || (f.reforms = {});
    const hit = (d) => { for (const id of f.cities) { const o = this.cities[id]; if (Math.hypot(o.x - c.x, o.y - c.y) < 10) o.stability = Math.max(0, o.stability - d); } };
    const win = r.chance(0.35 + (ru ? -ru.mar / 80 : 0.1) + (f.wars ? 0.15 : 0));
    const rn = ru ? this.rp(ru) : this.rf(f);
    if (k === 'campesinos') {
      hit(0.12);
      const name = e >= 6 ? 'Guerra de los Campesinos' : r.pick(['Revuelta de los Siervos', 'Jacquerie', 'Revuelta de las Hoces', 'Motín del Pan']);
      if (win && e >= 5 && !R.servidumbre) { R.servidumbre = y; this.log(3, 'politica', [`${name} en `, this.rc(c), ': los campesinos de ', this.rf(f), ' arrancan el fin de la servidumbre.'], 'Quemaron los registros de los señores y marcharon sobre la capital con horcas y guadañas. Esta vez, el poder cedió.'); }
      else this.log(2, 'politica', [`${name} en `, this.rc(c), ' contra ', rn, '.'], win ? 'Consiguieron rebajar los impuestos del grano. Los cabecillas fueron perdonados… casi todos.' : 'La revuelta fue aplastada; los cabecillas colgaron de los árboles del camino real.');
    } else if (k === 'artesanos') {
      hit(0.08);
      this.log(2, 'politica', [e >= 7 ? 'Los artesanos de ' : 'Los gremios de ', this.rc(c), e >= 7 ? ' destrozan los telares mecánicos de las fábricas.' : ' se amotinan y cierran el mercado.'], e >= 7 ? 'Las máquinas les estaban quitando el pan. Rompieron cuantas pudieron; las fábricas volvieron a abrir en un mes.' : 'Protestaban contra los nuevos impuestos sobre sus oficios.');
    } else if (k === 'burgueses') {
      hit(0.1);
      if (win && !GOV[f.gov].elective && (f.gov === 'reino' || f.gov === 'imperio')) {
        this.changeGov(f, 'constitucional', 'event', `Los banqueros y comerciantes de ${c.name} se negaron a pagar un impuesto más sin voz en el gobierno. Tras meses de barricadas, ${ru ? ru.name : 'el monarca'} juró una constitución.`);
      } else this.log(2, 'politica', ['Barricadas en ', this.rc(c), ': los burgueses exigen un parlamento a ', rn, '.'], win ? 'Consiguieron unas cortes con poder sobre los impuestos.' : 'La guardia disolvió las asambleas a sablazos.');
    } else if (k === 'clero') {
      hit(0.08);
      const rel = this.religions[c.religion];
      this.log(2, 'religion', ['Los sacerdotes de ', this.relArt(rel), this.rr(rel), ' alzan a ', this.rc(c), ' contra ', rn, '.'], 'Predicaban que obedecer a un señor de otra fe era pecado. Los fieles cerraron las puertas de la ciudad.');
    } else if (k === 'nobleza') {
      hit(0.15);
      const name = r.pick(['La Fronda', 'La Liga de los Señores', 'La Conjura de los Barones', 'La Revuelta de los Condes']);
      if (win && ru && !GOV[f.gov].elective && f.cities.length >= 6) {
        this.log(3, 'politica', [`${name}: los nobles de `, this.rf(f), ' arrancan a ', rn, ' una carta de privilegios.'], 'El monarca juró no cobrar impuestos sin consultar a los grandes señores. Era el principio de un largo pulso entre la corona y la nobleza.');
        if (!f.code) f.code = { n: 'Carta de los Señores', y, by: ru ? ru.id : -1, laws: ['el rey no cobra impuestos sin consultar a los grandes señores', 'ningún noble pierde sus tierras sin juicio de sus iguales'] };
      } else this.log(2, 'politica', [`${name}: los nobles de `, this.rc(c), ' se rebelan contra ', rn, '.'], win ? 'Consiguieron lo que querían: cargos, tierras y perdón.' : 'Varios cayeron en el campo de batalla; los demás perdieron sus tierras.');
    } else if (k === 'obreros') {
      hit(0.12);
      if (win && !R.sanidad && e >= 8) { R.sanidad = y; this.log(3, 'politica', ['Huelga general en ', this.rf(f), ': los obreros de ', this.rc(c), ' paralizan el país y consiguen la sanidad pública.'], 'Las fábricas estuvieron cerradas tres semanas. El gobierno firmó.'); }
      else if (win && !R.sufragio && GOV[f.gov].elective) { R.sufragio = y; this.log(3, 'politica', ['Huelga general en ', this.rf(f), ': los obreros consiguen el sufragio universal.'], 'Llenaron las calles de ' + c.name + ' durante semanas. Ya nadie podía gobernar sin ellos.'); }
      else this.log(2, 'politica', ['Huelga general en ', this.rc(c), ' contra ', rn, '.'], win ? 'Consiguieron la jornada de ocho horas.' : 'La policía cargó contra los piquetes; hubo muertos.');
    }
    c.lastClassRevolt = y;
  };

  // éxodo rural: en la era industrial los pueblos se vacían hacia las grandes ciudades
  P.migrationStep = function () {
    const y = this.year;
    if (y % 5 !== 3) return;
    for (const f of this.factions) {
      if (!f.alive || f.era < 6 || f.cities.length < 3) continue;
      const cs = f.cities.map(id => this.cities[id]).filter(c => c?.alive && c.faction === f.id);
      const hubs = cs.filter(c => c.level >= 4).sort((a, b) => b.pop - a.pop).slice(0, 3);
      if (!hubs.length) continue;
      let moved = 0;
      for (const c of cs) {
        if (c.level >= 4 || c.pop < 40) continue;
        const m = c.pop * (f.era >= 7 ? 0.03 : 0.012);
        for (const h of hubs) moved += this.movePeople(c, h, null, null, m / hubs.length);
      }
      if (moved > 2000 && !f.exodusY) { f.exodusY = y; this.log(2, 'fundacion', ['Éxodo rural en ', this.rf(f), ': los campesinos abandonan sus aldeas para buscar trabajo en ', this.rc(hubs[0]), '.'], 'En las aldeas solo quedaban los viejos. En la ciudad, los recién llegados se hacinaban en barrios sin agua ni luz.'); }
    }
  };

  // ═════════ 3. religión viva
  const ORDERS = [
    { k: 'predicadores', n: 'Orden de Predicadores', d: 'Recorren los caminos predicando; convierten ciudades vecinas.' },
    { k: 'hospitalarios', n: 'Hermanos Hospitalarios', d: 'Cuidan enfermos y peregrinos; las plagas matan menos donde están.' },
    { k: 'mendicantes', n: 'Frailes Mendicantes', d: 'Viven de limosna entre los pobres; calman el descontento de los campesinos.' },
    { k: 'misioneros', n: 'Compañía de Misioneros', d: 'Llevan la fe al otro lado del mar.' },
    { k: 'eruditos', n: 'Monjes Copistas', d: 'Guardan los libros antiguos; el saber no se pierde en las guerras.' },
  ];
  PX.ORDERS = ORDERS;
  P.faithStep = function () {
    const r = this.rng, y = this.year;
    for (const rel of this.religions) {
      if (!rel.alive || rel.folk) continue;
      const age = y - rel.founded;
      // concilios: definen el dogma, y a veces provocan un cisma
      if (rel.cities >= 10 && age >= 150 && y - (rel.lastCouncil || rel.founded) >= 250 && (rel.councils || []).length < 9 && r.chance(0.015)) {
        rel.lastCouncil = y;
        const holy = this.cities[rel.holy];
        const seat = holy && holy.alive ? holy : this.cities.find(c => c.alive && c.religion === rel.id && c.level >= 3);
        if (!seat) continue;
        const n = (rel.councils || (rel.councils = [])).length + 1;
        const topic = r.pick(['la naturaleza de ' + rel.deity, 'el valor de las imágenes sagradas', 'el celibato de los sacerdotes', 'el calendario de las fiestas', 'la autoridad de los obispos', 'la salvación de los infieles', 'la lengua de la liturgia']);
        rel.councils.push({ y, c: seat.id, t: topic });
        const schism = rel.cities >= 14 && r.chance(0.35);
        this.log(2, 'religion', [`${n > 1 ? ['Primer', 'Segundo', 'Tercer', 'Cuarto', 'Quinto', 'Sexto', 'Séptimo', 'Octavo', 'Noveno'][Math.min(8, n - 1)] + ' ' : ''}Concilio de `, this.rc(seat), ': los sacerdotes de ', this.relArt(rel), this.rr(rel), ` debaten sobre ${topic}.`], schism ? 'No hubo acuerdo. Los derrotados se marcharon dando un portazo y fundaron su propia iglesia.' : 'Tras meses de disputas se fijó el dogma, y quien lo negara sería hereje.');
        if (schism) {
          const far = this.cities.filter(c => c.alive && c.religion === rel.id && Math.hypot(c.x - seat.x, c.y - seat.y) > 15);
          if (far.length) { const c = r.pick(far); this.foundReligion(this.factions[c.faction], rel, c); }
        }
      }
      // órdenes religiosas: nacen de santos y monasterios
      if (age >= 60 && (rel.orders || []).length < 3 && rel.cities >= 4 && r.chance(0.004)) {
        const used = new Set((rel.orders || []).map(o => o.k));
        const opts = ORDERS.filter(o => !used.has(o.k) && (o.k !== 'misioneros' || this.maxEra >= 5));
        if (!opts.length) continue;
        const o = r.pick(opts);
        const saint = (this.figures || []).map(id => this.chars[id]).find(ch => ch && ch.fig && ch.fig.k === 'santo' && ch.died == null && this.cities[ch.city] && this.cities[ch.city].religion === rel.id);
        const seat = saint ? this.cities[saint.city] : r.pick(this.cities.filter(c => c.alive && c.religion === rel.id));
        if (!seat) continue;
        const ord = { k: o.k, n: o.n, y, c: seat.id, by: saint ? saint.id : -1, rel: rel.id };
        (rel.orders || (rel.orders = [])).push(ord);
        this.institutionFound?.('order', ord, seat.id);
        if (saint) { saint.fig.works.push({ y, n: `Funda la ${o.n}`, k: 'mision' }); saint.fame += 3; }
        this.log(2, 'religion', [saint ? this.rp(saint) : 'Unos devotos', ' funda' + (saint ? '' : 'n') + ' en ', this.rc(seat), ` la ${o.n} de `, this.relArt(rel), this.rr(rel), '.'], o.d);
      }
      // las órdenes actúan
      for (const o of rel.orders || []) {
        const seat = this.cities[o.c];
        if (!seat || !seat.alive || seat.religion !== rel.id) { if (!o.gone) { o.gone = y; } continue; }
        if ((o.k === 'predicadores' || o.k === 'misioneros') && r.chance(o.k === 'misioneros' ? 0.05 : 0.04)) {
          const R2 = o.k === 'misioneros' ? 30 : 12;
          const t = this.citiesNear(seat, R2).filter(c => c.alive && c.religion !== rel.id && (o.k === 'misioneros' ? c.land !== seat.land || this.religions[c.religion].folk : true));
          if (t.length) { const c = r.pick(t); c.religion = rel.id; this.noteMission(seat, c, rel.id); if (c.level >= 3) this.log(1, 'religion', ['Los ', o.n.replace(/^(Orden|Compañía) de /, '').toLowerCase(), ' convierten ', this.rc(c), ' a ', this.relArt(rel), this.rr(rel), '.']); }
        }
        if (o.k === 'hospitalarios' && seat.plague > 0) seat.plague = Math.max(0, seat.plague - 1);
      }
    }
    // persecuciones: un soberano celoso contra las minorías
    if (y % 3) return;
    for (const f of this.factions) {
      if (!f.alive || f.era < 2 || y - (f.lastPersec || -999) < 60) continue;
      const ru = this.chars[f.ruler];
      const zeal = (ru && (has(ru.traits, 'zelote') || has(ru.traits, 'cruel'))) || f.gov === 'teocracia' || f.gov === 'califato';
      if (!zeal) continue;
      const minor = f.cities.map(id => this.cities[id]).filter(c => c.religion !== f.religion && !this.religions[c.religion].folk);
      if (!minor.length || !r.chance(0.08)) continue;
      f.lastPersec = y;
      const rel = this.religions[f.religion], old = this.religions[minor[0].religion];
      const expel = r.chance(0.4);
      let refuge = null;
      for (const c of minor.slice(0, 4)) {
        c.stability = Math.max(0, c.stability - 0.2);
        if (expel) {
          const lost = c.pop * 0.15; c.pop -= lost;
          const tol = this.citiesNear(c, 20).filter(o => o.faction !== f.id && o.religion === c.religion);
          if (tol.length) { refuge = refuge || tol[0]; refuge.pop += lost * 0.7; }
        } else c.religion = f.religion;
      }
      this.log(3, 'religion', [ru ? this.rp(ru) : this.rf(f), expel ? ' expulsa de ' : ' obliga a convertirse a los fieles de ', expel ? this.rf(f) : '', expel ? ' a los fieles de ' : '', this.relArt(old), this.rr(old), expel ? '' : [' en ', this.rf(f)], '.'], expel ? `Tuvieron cuatro meses para vender sus casas y marcharse. ${refuge ? 'Muchos encontraron refugio en ' + refuge.name + '.' : 'Muchos murieron por los caminos.'}` : `«Una fe, una ley, un rey». Los que se negaron perdieron sus bienes; algunos, la vida. ${rel.name} se impuso, pero en secreto muchos siguieron rezando a su manera.`);
    }
  };

  // ═════════ efectos en la estabilidad
  const _es = P.ethosStab;
  P.ethosStab = function (f, c) {
    let s = _es ? _es.call(this, f, c) : 0;
    if (c.unrest != null) s -= Math.max(0, c.unrest - 0.25) * 0.4;
    for (const rel of [this.religions[c.religion]]) if (rel && rel.orders) for (const o of rel.orders) if (o.k === 'mendicantes' && !o.gone && Math.hypot(this.cities[o.c].x - c.x, this.cities[o.c].y - c.y) < 12) { s += 0.03; break; }
    return s;
  };

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    this.conurbStep();
    this.classStep();
    this.migrationStep();
    this.faithStep();
  };
})();
