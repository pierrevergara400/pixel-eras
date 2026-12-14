// PIXEL ERAS · fase 8: cada hecho pesa según a quién afecta (hito · importante · normal · menor)
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  const P = PX.Sim.prototype;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  // niveles: 4 hito, 3 importante, 2 normal, 1 menor
  PX.TIER = { 4: 'Hito', 3: 'Importante', 2: 'Normal', 1: 'Menor' };

  const BIG = /Comienza la Reforma|Concilio de Unión|redescubre .*después de que el mundo|Primer contacto|reparto (de la|del) |se sientan a redibujar el mundo|nace un pueblo nuevo|la toman y fundan|Milagro en|devuelve a la vida|ya no queda en el mundo nadie|descubre .*: una tierra inmensa|se convierte en la Hegemonía|y restaura el|y reclama el viejo|La hegemonía muere con|señor de señores|como reyes vasallos|se rompe en pedazos|se reparte entre sus|es el primer pueblo en entrar|reúne de nuevo|jura que no descansará|el gran conquistador|La hegemonía se desmoronó|se proclama (Hegemón|Hegemona)|^Se derrumba|^Terminan los Siglos Oscuros|Gran Guerra|Comienza la Guerra Fría|Termina la Guerra Fría| restaura (el|la|los|las) [^:]*: nace | funda un Estado: /;
  const MID = /proclama la .*Constitución|restaura la .*Constitución|sale de la órbita|^Crisis de|La crisis de|Comienza la carrera|interviene en la|se convierte públicamente|divinizad[oa]|proclaman? (santo|santa)|movimiento nacional|huye a la corte|símbolo nacional|separa la Iglesia|Contrarreforma|moneda internacional|bancarrota soberana|concede el voto|se han fundido|Gran jubileo|ordena destruir las imágenes|predica una nueva fe|se proclama (Rey|Reina|Emperador|Emperatriz|Sultán|Gran Sultán)|bajo la protección de|rinde homenaje|Dos coronas sobre|depone a|se separan pacíficamente|consejos obreros|se adueñan de|recibe en infantazgo|muere el último|ha nacido una lengua|nace (el|la|un) |lengua propia|ya no es un dialecto|Revolución|se proclama independiente|se convierte en (el|la) (Imperio|Califato|Federación|Liga|Junta|Protectorado|Estado Nacional|Monarquía|Polis|Tiranía)|desaparece de la historia|funda(n)? (la|el) |se extingue|La Partición|Gran Peste|plaga|proclama restaurar |se disputan la herencia|^Renacimiento de la cultura|^Nace el pueblo de los |^La quiebra (del|de la) .* arrastra a \d+ Estado|^Golpe (militar|de palacio|religioso) en |^Alzamiento popular en |cumple al fin su juramento: (convertirse en (emperador|emperatriz)|restaurar )|el fantasma de .* cuenta a los vivos cómo murió de verdad|es una falsificación/;

  // la burocracia de la historia: queda en la ficha de cada uno, no en la crónica
  const ROUTINE = /es elegid[oa] |Alianza matrimonial|contrae matrimonio|se casa con| se convierte (a|al) |El asedio de .* fracasa|La flota de .* es rechazada|muere a los \d+ años|firman una alianza|es coronad[oa] |La cultura .* desaparece|renuevan su alianza|rompen su alianza|nace .* heredero|es nombrad[oa] |Concilio de |se casa |hereda el trono|sucede a /;
  // lo que nunca es un hito por sí solo, por grande que sea quien lo hace
  const NOHITO = /sale de la órbita|^Crisis de|movimiento nacional|huye a la corte|Comienza la carrera|interviene en la|declara la guerra|Estalla la|obliga a convertirse|expulsa de|Concilio de|queda bajo la protección|Guerra de Independencia|rinde homenaje|firman|se casa|es elegid|predica en|proclama una guerra santa|arqueólogo|desentierra|predica una nueva fe|excomulga|Comienza la decadencia|se renueva y deja atrás|conquista .*, la capital de (Principado|Condado|Ducado|Señorío|Tribu|Jefatura)/;
  const sizeOf = (s, f) => (f ? Math.max(f.cities.length, (f.peakCities || 0) * (f.alive ? 0.35 : 0.5)) : 0);

  P.eventWeight = function (imp, type, flat) {
    let mx = 1; for (const f of this.factions) if (f.alive && f.cities.length > mx) mx = f.cities.length;
    const tot = Math.max(24, Math.min(this.aliveCities || 0, mx * 4)); // escala de poder: un mundo de mil aldeas no hace pequeño todo
    const sz = [];
    let txt = '';
    for (const p of flat) {
      if (typeof p === 'string') { txt += p; continue; }
      if (!p) continue;
      txt += p.n || '';
      if (p.k === 'f') sz.push(sizeOf(this, this.factions[p.id]));
      else if (p.k === 'w') { const w = this.wars[p.id]; if (w) { let a = 0, d = 0; for (const id of w.att) a += sizeOf(this, this.factions[id]); for (const id of w.def) d += sizeOf(this, this.factions[id]); sz.push(a, d); } }
      else if (p.k === 'p') { const c = this.chars[p.id]; if (c && c.rulerOf >= 0 && c.reignEnd == null) sz.push(sizeOf(this, this.factions[c.rulerOf]) * 0.9); }
      else if (p.k === 'c') { const c = this.cities[p.id]; if (c) { const f = this.factions[c.faction]; sz.push(f && f.capital === c.id ? sizeOf(this, f) * 0.6 : c.level * 1.2); } }
      else if (p.k === 'u') { const u = this.cultures[p.id]; if (u) sz.push(u.cities * 0.8); }
      else if (p.k === 'r') { const r = this.religions[p.id]; if (r) sz.push(Math.max(3, r.cities * 0.7)); }
    }
    sz.sort((a, b) => b - a);
    // cuando hay dos partes, importa sobre todo la más pequeña (una gran potencia contra una aldea no es un hito)
    const big = BIG.test(txt);
    let s0;
    if (sz.length >= 2 && !big) s0 = sz[1] + sz[0] * 0.25;
    else s0 = sz.length ? sz[0] : tot * 0.04;
    const share = s0 / tot;
    const base = [0, 10, 26, 46, 60][imp] || 46;
    let w = base * clamp(0.3 + 3.1 * Math.sqrt(share), 0.3, 2.2);
    const m = txt.match(/tras \d+ años y (\d+) ciudades/);
    if (m) w *= Math.min(1, (+m[1] + 1) / 10); // una guerra sin conquistas pesa poco
    if (/declara la guerra|Estalla la/.test(txt)) w *= 0.75;
    if (big) w += 34;
    else if (MID.test(txt)) w += 10;
    return { w: Math.round(w), txt };
  };

  const _log = P.log;
  P.log = function (imp, type, parts, why) {
    const flat = parts.flat();
    const { w } = this.eventWeight(imp, type, flat);
    // umbrales que se ajustan solos: ≈3-4 hitos y ≈40 hechos importantes por siglo, sea cual sea el mundo
    const T = this._thr || (this._thr = { h: 74, i: 46, hy: [], iy: [] });
    if (T.at !== this.year && this.year % 10 === 0) {
      T.at = this.year;
      const y0 = this.year - 100;
      while (T.hy.length && T.hy[0] < y0) T.hy.shift();
      while (T.iy.length && T.iy[0] < y0) T.iy.shift();
      if (this.year > 150) {
        const nh = T.hy.length, ni = T.iy.length;
        if (nh > 3) T.h += 1.5; else if (nh < 2) T.h -= 1;
        if (ni > 55) T.i += 1; else if (ni < 30) T.i -= 1;
        T.h = clamp(T.h, 68, 120); T.i = clamp(T.i, 30, Math.min(70, T.h - 12));
      }
    }
    let tier = w >= T.h ? 4 : w >= T.i ? 3 : w >= 18 ? 2 : 1;
    const txt = flat.map(p => (typeof p === 'string' ? p : (p && p.n) || '')).join('');
    if (tier === 4 && NOHITO.test(txt) && !BIG.test(txt)) tier = 3;
    if (tier <= 2 && ROUTINE.test(txt)) tier = 1;
    else if (tier === 3 && ROUTINE.test(txt) && w < T.i + 12) tier = 2;
    // los hitos son pocos: como mucho uno cada 12 años, salvo los enormes
    if (tier === 4 && this.year - (this._lastHito || -999) < 12 && w < T.h + 25) tier = 3;
    if (tier === 4) { this._lastHito = this.year; T.hy.push(this.year); }
    else if (tier === 3) T.iy.push(this.year);
    const n0 = this.toastQ.length;
    const e = _log.call(this, Math.min(tier, 3), type, parts, why);
    if (this.toastQ.length > n0 && tier < 4) this.toastQ.length = n0; // solo se avisa de los hitos
    if (e) { e.imp = tier; e.w = w; if (tier === 4 && this.toastQ[this.toastQ.length - 1] !== e) this.toastQ.push(e); }
    return e;
  };

  // ── épocas: nombres según cómo está organizado el mundo
  const _rec = P.recordPowers;
  P.recordPowers = function () {
    _rec.call(this);
    const h = this.powerHist[this.powerHist.length - 1];
    const cnt = {}; let n = 0;
    for (const f of this.factions) if (f.alive && f.cities.length) { cnt[f.gov] = (cnt[f.gov] || 0) + f.cities.length; n += f.cities.length; }
    h.g = cnt; h.gn = n;
  };
  const KIND = g => (({ tribu: 'tribal', jefatura: 'tribal', horda: 'tribal', confederacion: 'tribal', republica: 'rep', mercante: 'rep', polis: 'rep', popular: 'rep', federacion: 'fed', liga: 'liga', imperio: 'imp', hegemonia: 'imp', califato: 'imp', teocracia: 'fe', junta: 'dict', regimen: 'dict', protectorado: 'dict', tirania: 'dict' })[g] || 'mon');
  P.ageGovKind = function (y0, y1) {
    const acc = {}; let tot = 0;
    for (const h of this.powerHist || []) { if (h.y < y0 || h.y > y1 || !h.g) continue; for (const g in h.g) { const k = KIND(g); acc[k] = (acc[k] || 0) + h.g[g]; tot += h.g[g]; } }
    if (!tot) return null;
    let best = null, bv = 0; for (const k in acc) if (acc[k] > bv) { bv = acc[k]; best = k; }
    return { k: best, share: bv / tot };
  };
  const NAMES = {
    tribal: ['La Edad de los Clanes', 'La Edad de los Caudillos'],
    rep: ['La Era de las Repúblicas', 'La Era de las Repúblicas en Guerra'],
    fed: ['La Era de las Federaciones', 'La Era de las Federaciones en Guerra'],
    liga: ['El Tiempo de las Ligas', 'Las Guerras de las Ligas'],
    imp: ['La Era de los Imperios', 'La Época de los Imperios Combatientes'],
    fe: ['La Edad de la Fe', 'La Edad de las Guerras de Fe'],
    dict: ['La Era de los Caudillos', 'La Era de los Generales'],
  };
  const FRAG = {
    war: ['Los Reinos Combatientes', 'La Edad de Hierro y Fuego', 'El Tiempo de las Mil Guerras', 'La Gran Discordia'],
    mid: ['La Época de los Muchos Reinos', 'La Edad de los Señoríos', 'El Tiempo de los Reinos Rivales', 'La Larga Fragmentación'],
    calm: ['La Época de los Muchos Reinos', 'La Paz de los Pequeños Reinos', 'La Edad de las Fronteras Quietas', 'El Largo Equilibrio'],
  };
  const _ages = P.worldAges;
  P.worldAges = function () {
    const fresh = !(this._ages && this._agesN === (this.powerHist || []).length);
    const ages = _ages.call(this);
    if (!fresh) return ages;
    const used = {}, usedBase = {};
    for (const a of ages) {
      if (a.fid >= 0 || a.pair || /Primeros Pueblos/.test(a.n)) continue;
      const gk = this.ageGovKind(a.y0, a.y1);
      const era = a.n.includes(':') ? a.n.slice(a.n.indexOf(':')) : '';
      let n;
      if (gk && gk.k !== 'mon' && gk.share >= 0.32) n = NAMES[gk.k][a.wars >= 0.8 ? 1 : 0] + era;
      else {
        // ningún régimen manda: el nombre sale de cuánto se guerreó, sin repetir
        const pool = a.wars >= 0.8 ? FRAG.war : a.wars >= 0.45 ? FRAG.mid : FRAG.calm;
        const pick = pool.find(x => !used[x + era] && !usedBase[x]) || pool.find(x => !used[x + era]) || pool[0];
        usedBase[pick] = 1;
        n = pick + era;
      }
      used[n] = 1;
      a.n = n;
    }
    // dos épocas seguidas con el mismo nombre son una sola
    const base = n => n.replace(/:.*$/, '').replace(/ (II|III|IV|V|VI)$/, '');
    for (let i = ages.length - 1; i > 0; i--) {
      const a = ages[i], p = ages[i - 1];
      if (base(a.n) !== base(p.n) || a.fid >= 0 || a.pair) continue;
      p.wars = (p.wars * (p.y1 - p.y0) + a.wars * (a.y1 - a.y0)) / Math.max(1, a.y1 - p.y0);
      p.y1 = a.y1; p.n = base(p.n); ages.splice(i, 1);
    }
    const seen = {};
    for (const a of ages) { const b = base(a.n); seen[b] = (seen[b] || 0) + 1; if (seen[b] > 1 && !/ (II|III|IV|V|VI)(:|$)/.test(a.n)) a.n = a.n.replace(b, b + ' ' + ['II', 'III', 'IV', 'V', 'VI'][Math.min(4, seen[b] - 2)]); }
    return ages;
  };
})();
