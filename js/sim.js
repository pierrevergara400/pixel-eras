// Simulación histórica: ciudades, reinos, casas nobles, personajes, religiones, culturas, diplomacia y guerra.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const { Rand, clamp, lerp, hsl2rgb, rgbCss, roman, fmtNum } = PX;
  const B = PX.B, BI = PX.BIOMES, ERAS = PX.ERAS, TR = PX.TRAITS, GOV = PX.GOV, Lang = PX.Lang;

  const LEVEL_POP = [0, 80, 350, 1500, 6000, 25000];
  const LEVEL_NAME = ['Campamento', 'Aldea', 'Pueblo', 'Ciudad', 'Gran ciudad', 'Metrópolis'];
  const LEVEL_R = [2, 3, 3, 4, 5, 6];
  const CELL = 16;
  const territoryFootprints = new WeakMap();
  const pathDependencies = new WeakMap();
  const TRAIT_KEYS = Object.keys(TR);
  const RANK_GOV = ['tribu', 'jefatura', 'principado', 'reino', 'imperio'];
  PX.LEVEL_NAME = LEVEL_NAME;
  PX.TECH_K = 0.0145; PX.TECH_P = 0.45; // ritmo global del progreso técnico (y cuánto pesa la población)

  const has = (arr, k) => arr.indexOf(k) >= 0;
  const r0 = sim => sim.rng.chance(0.5);
  PX.MIN_PARENT_AGE = 18;
  const PARENT_KINDS = ['biologico', 'adoptivo', 'legitimado', 'mitico'];

  class Sim {
    constructor(world, scKey, seed, { minParentAge = PX.MIN_PARENT_AGE, renaissance = false, partII = false, humanAge = false, finalFoundations = false, agePower = false } = {}) {
      if (agePower) { this.agePower = true; finalFoundations = true; }
      if (finalFoundations) { this.finalFoundations = true; humanAge = true; }
      if (renaissance || partII || humanAge) this.renaissance = true;
      if (partII || humanAge) this.renaissanceII = true;
      if (humanAge) this.humanAge = true;
      this.w = world; this.scKey = scKey; this.sc = PX.SCENARIOS[scKey];
      if (!Number.isInteger(minParentAge) || minParentAge < 1) throw new Error('Edad mínima de progenitores inválida');
      this.minParentAge = minParentAge;
      this.rng = new Rand((seed ^ 0x5bd1e995) >>> 0);
      this.year = 0;
      this.cities = []; this.factions = []; this.chars = []; this.houses = []; this.religions = []; this.cultures = [];
      this.wars = []; this.armies = []; this.fx = []; this.chron = []; this.toastQ = []; this.living = [];
      this.rels = new Map(); this.usedNames = new Set(); this.eraFirst = []; this.hist = []; this.plague = null;
      this.version = 0; this.maxEra = 0; this.aliveCities = 0; this.nextArmyId = 1;
      const N = world.W * world.H;
      this.cityOf = new Int16Array(N).fill(-1);
      this.near = new Uint8Array(N);
      this.hueBase = this.rng.next() * 360; this.hueI = 0;
      this.costTable = new Uint8Array(BI.length); BI.forEach((b, i) => (this.costTable[i] = b.cost));
      this.grid = new Map();
      this.maxCities = clamp(Math.round((world.landTiles || N * 0.4) / 26), 120, 900);
      this.nearR = world.W >= 250 ? 4 : 3;
      this.routes = []; this.voyages = []; this.pathCache = new Map(); this.nextEid = 1;
      this.pather = new PX.Pather(world);
      this.setup();
      this.historyStart?.();
    }

    // ───────────────────────── referencias para la crónica
    rf(f) { return { k: 'f', id: f.id, n: f.name }; }
    art(f, cap) { const el = this.govDef(f).art === 'el'; return cap ? (el ? 'El ' : 'La ') : (el ? 'el ' : 'la '); }
    // definición de gobierno con el estilo cultural aplicado (Sultanato, Kanato...)
    govDef(f, g) {
      g = g || f.gov;
      const base = GOV[g];
      const cul = this.cultures[f.culture];
      const st = cul && PX.STYLES[cul.style];
      const ov = st && st[g];
      return ov ? { n: base.n, rank: base.rank, t: ov.t, fmt: ov.fmt, art: ov.art, elective: base.elective, celibate: base.celibate } : base;
    }
    isElective(f) { return !!GOV[f.gov].elective; }
    relArt(r, cap) { const a = /^(Espíritus|Ritos|Hijos)/.test(r.name) ? 'los ' : /(ismo$|^Camino|^Culto|^Tótem)/.test(r.name) ? 'el ' : 'la '; return cap ? a[0].toUpperCase() + a.slice(1) : a; }
    rc(c) { return { k: 'c', id: c.id, n: c.name }; }
    rp(ch) { return { k: 'p', id: ch.id, n: this.charName(ch) }; }
    rh(h) { return { k: 'h', id: h.id, n: 'Casa ' + h.name }; }
    rr(r) { return { k: 'r', id: r.id, n: r.name }; }
    ru(u) { return { k: 'u', id: u.id, n: u.name }; }
    rw(w) { return { k: 'w', id: w.id, n: w.name }; }
    log(imp, type, parts, why) {
      const flat = parts.flat().filter(x => x !== '' && x != null);
      for (let i = 0; i < flat.length - 1; i++) if (typeof flat[i] === 'string' && flat[i + 1] === 'el ' && /(^| )(de|a) $/.test(flat[i])) { flat[i] = flat[i].replace(/(^| )(de|a) $/, (m, sp, p) => sp + (p === 'de' ? 'del' : 'al') + ' '); flat[i + 1] = ''; }
      const e = { id: this.nextEid++, y: this.year, imp, type, parts: flat.filter(x => x !== '') };
      if (why) e.why = why;
      this.chron.push(e);
      if (this.chron.length > 20000) {
        const samples = this.historyProfile?.prune;
        const started = samples ? performance.now() : 0;
        const cut = this.chron.length - 15000;
        let removed = 0;
        this.chron = this.chron.filter((entry, i) => {
          if (!(i < 12000 && entry.imp < 3 && removed++ < cut)) return true;
          this.historySummarize?.(entry);
          return false;
        });
        if (!this.phaseStatus) this.historyCommit?.();
        if (samples) samples.push(performance.now() - started);
      }
      if (imp >= 3) this.toastQ.push(e);
      return e;
    }

    getEvent(id) {
      if (!Number.isInteger(id)) return undefined;
      const anchor = this.eventAnchors?.get(id);
      if (anchor) return anchor;
      let left = 0, right = this.chron.length;
      while (left < right) {
        const mid = (left + right) >>> 1;
        if (this.chron[mid].id < id) left = mid + 1;
        else right = mid;
      }
      const event = this.chron[left];
      return event?.id === id ? event : undefined;
    }

    pinEvent(id) {
      const event = this.getEvent(id);
      if (event) (this.eventAnchors || (this.eventAnchors = new Map())).set(id, event);
      return event;
    }

    retractEventAt(index) {
      const event = this.chron[index];
      if (!event) return;
      this.chron.splice(index, 1);
      this.historyRetract?.(event);
      const toast = this.toastQ.indexOf(event);
      if (toast >= 0) this.toastQ.splice(toast, 1);
      if (this.eventAnchors?.has(event.id)) {
        this.eventAnchors.set(event.id, { id: event.id, y: event.y, type: event.type, retracted: true });
      }
    }

    charName(ch) {
      let n = ch.name;
      if (ch.regnal > 1) n += ' ' + roman(ch.regnal);
      if (ch.epithet) n += ' ' + ch.epithet;
      return n;
    }
    titleOf(ch) {
      if (ch.rulerOf < 0) return ch.role || '';
      const f = this.factions[ch.rulerOf];
      const g = ch.govAt || f.gov;
      if (g === 'republica' && f.era >= 7) return ch.female ? 'Presidenta' : 'Presidente';
      return this.govDef(f, g).t[ch.female ? 1 : 0];
    }
    age(ch) { return (ch.died != null ? ch.died : this.year) - ch.born; }

    uniqueName(fn) {
      let n = fn();
      for (let k = 0; k < 10 && this.usedNames.has(n); k++) n = fn();
      this.usedNames.add(n);
      return n;
    }
    nextColor() {
      const h = (this.hueBase + this.hueI++ * 137.508) % 360;
      return hsl2rgb(h, 0.5 + this.rng.next() * 0.3, 0.45 + this.rng.next() * 0.14);
    }
    femaleChance(cul) { return has(cul.traditions, 'matriarcado') ? 0.75 : cul.law === 'primo_abs' ? 0.35 : 0.15; }

    // ───────────────────────── creación de entidades
    newCulture(parent, city) {
      const r = this.rng;
      const lang = parent ? Lang.mutate(parent.lang, r) : Lang.createLang(r);
      const name = this.uniqueName(() => Lang.word(lang, r, 1, 2));
      const keys = Object.keys(PX.TRADITIONS);
      let trad;
      if (parent) {
        trad = r.shuffle(parent.traditions.slice()).slice(0, 2);
        while (trad.length < 3) { const k = r.pick(keys); if (!has(trad, k)) trad.push(k); }
      } else trad = r.shuffle(keys.slice()).slice(0, 3);
      let law = parent && r.chance(0.7) ? parent.law : r.pick(['primo_m', 'primo_m', 'primo_abs', 'antiguedad', 'electiva']);
      if (has(trad, 'matriarcado')) law = 'primo_f';
      if (has(trad, 'consejo')) law = 'electiva';
      const col = hsl2rgb(r.next() * 360, 0.4 + r.next() * 0.35, 0.42 + r.next() * 0.18);
      let style = parent && r.chance(0.85) ? parent.style : r.weighted(['clasico', 'oriental', 'estepario', 'nordico', 'solar'], k => ({ clasico: 5, oriental: 2, estepario: 1, nordico: 1.5, solar: 1.2 })[k]);
      if (has(trad, 'nomadas') && r.chance(0.5)) style = 'estepario';
      const u = { id: this.cultures.length, name, lang, traditions: trad, law, style, color: col, css: rgbCss(col), parent: parent ? parent.id : -1, family: parent ? parent.family : this.cultures.length, founded: this.year, origin: city ? city.id : -1, alive: true, pop: 0, cities: 0 };
      this.cultures.push(u);
      return u;
    }

    newReligion(o) {
      const r = this.rng; const L = o.culture.lang;
      const deity = Lang.word(L, r, 2, 3);
      let name, tenets = [];
      const keys = Object.keys(PX.TENETS);
      const addT = k => { if (has(tenets, k)) return; const d = PX.TENETS[k]; if (d.opp && has(tenets, d.opp)) return; tenets.push(k); };
      if (o.folk) {
        name = r.pick(['Espíritus de ', 'Culto ancestral de ', 'Ritos de ', 'Tótem de ']) + deity;
        r.shuffle(['ancestros', 'madre_tierra', 'politeismo', 'sacrificios', 'misticismo']).slice(0, 2).forEach(addT);
      } else {
        const pat = r.int(0, 7);
        if (pat <= 1) {
          let root = deity.replace(/[aeiouy]+$/, '');
          if (root.length < 3) root = deity;
          name = root + 'ismo';
        } else name = ['', '', 'Fe de ', 'Camino de ', 'Iglesia de ', 'Hijos de ', 'Luz de ', 'Orden de '][pat] + deity;
        if (o.parent) o.parent.tenets.slice(0, 1).forEach(addT);
        let g = 0; while (tenets.length < 3 && g++ < 30) addT(r.pick(keys));
      }
      name = this.uniqueName(() => name);
      const col = hsl2rgb(r.next() * 360, 0.55 + r.next() * 0.25, 0.5 + r.next() * 0.12);
      const rel = { id: this.religions.length, name, deity, tenets, founder: o.founder ? o.founder.id : -1, founded: this.year, holy: o.city ? o.city.id : -1, color: col, css: rgbCss(col), parent: o.parent ? o.parent.id : -1, folk: !!o.folk, alive: true, followers: 0, cities: 0, culture: o.culture.id, died: null };
      this.religions.push(rel);
      return rel;
    }

    newFaction(o) {
      const col = this.nextColor();
      if (o.baseName && this.factions.some(f => f.alive && f.baseName === o.baseName)) o.baseName = this.uniqueName(() => Lang.place(o.culture.lang, this.rng));
      const f = {
        id: this.factions.length, baseName: o.baseName || '?', name: '', gov: 'tribu', color: col, css: rgbCss(col), flag: this.rng.int(1, 1e9),
        culture: o.culture.id, religion: o.religion.id, era: o.era || 0, tp: o.tp || 0, capital: -1, ruler: -1, heir: -1, house: -1,
        founded: this.year, died: null, alive: true, cities: [], pop: 0, mil: 0, prestige: 0, overlord: -1, neighbors: [], rulers: [],
        regnal: {}, golden: 0, nobles: [], generals: [], parent: o.parent != null ? o.parent : -1, termEnd: 0, peakPop: 0, peakCities: 0, wars: 0, conquests: 0,
        gold: 0, income: 0, res: [], imports: [], excom: 0, blessed: 0, govHist: [], origin: o.origin || '', luxN: 0, partners: new Set(),
      };
      f.name = this.govDef(f).fmt(f.baseName);
      this.factions.push(f);
      return f;
    }
    renameFaction(f) { f.name = this.govDef(f).fmt(f.baseName); }

    newHouse(f, culture, founder, noble) {
      const r = this.rng;
      const h = { id: this.houses.length, name: this.uniqueName(() => Lang.word(culture.lang, r, 2, 3)), faction: f ? f.id : -1, culture: culture.id, founder: founder ? founder.id : -1, founded: this.year, prestige: 0, coat: r.int(1, 1e9), members: [], rulers: 0, noble: !!noble, realms: [] };
      this.houses.push(h);
      if (noble && f) f.nobles.push(h.id);
      return h;
    }

    parentAgeMinimum() { return this.minParentAge ?? PX.MIN_PARENT_AGE; }

    biologicalBirthWindow(father, mother) {
      const min = this.parentAgeMinimum();
      return {
        first: Math.max(father ? father.born + min : -Infinity, mother ? mother.born + min : -Infinity),
        last: Math.min(this.year, father?.died != null ? father.died + 1 : Infinity, mother?.died ?? Infinity),
      };
    }

    newChar(o) {
      const kind = o.parentKind || 'biologico';
      if (!PARENT_KINDS.includes(kind)) throw new Error('Tipo de filiación desconocido');
      const { father, mother } = o;
      if (father && (this.chars[father.id] !== father || father === mother) || mother && this.chars[mother.id] !== mother) {
        throw new Error('Progenitores inexistentes o duplicados');
      }
      if (kind === 'biologico' && (father || mother)) {
        const birth = this.biologicalBirthWindow(father, mother);
        if (!Number.isInteger(o.born) || o.born < birth.first || o.born > birth.last) throw new Error('Nacimiento incompatible con la cronología de los progenitores');
      }
      const r = this.rng; const L = o.culture.lang;
      const ch = {
        id: this.chars.length, name: o.female ? Lang.female(L, r) : Lang.male(L, r), female: !!o.female, born: o.born, died: null, cause: '',
        house: o.house ? o.house.id : -1, faction: o.f ? o.f.id : -1, court: o.court != null ? o.court : -1, culture: o.culture.id,
        traits: [], mar: 0, dip: 0, ste: 0, lea: 0, father: o.father ? o.father.id : -1, mother: o.mother ? o.mother.id : -1,
        spouse: -1, spouses: [], children: [], regnal: 0, epithet: '', rulerOf: -1, reignStart: null, reignEnd: null, govAt: null,
        role: o.role || '', conq: 0, deeds: [], city: o.city ? o.city.id : -1,
      };
      if (kind !== 'biologico') ch.parentKind = kind;
      const tr = [];
      const tryAdd = k => { if (!k || has(tr, k)) return; const d = TR[k]; if (d.opp && has(tr, d.opp)) return; tr.push(k); };
      if (o.traits) o.traits.forEach(tryAdd);
      if (o.father) for (const k of o.father.traits) if (r.chance(0.3)) tryAdd(k);
      if (o.mother) for (const k of o.mother.traits) if (r.chance(0.3)) tryAdd(k);
      const n = r.int(1, 3);
      let g = 0;
      while (tr.length < n && g++ < 30) { const k = r.pick(TRAIT_KEYS); if (TR[k].rare && !r.chance(0.2)) continue; tryAdd(k); }
      ch.traits = tr.slice(0, 4);
      for (const s of ['mar', 'dip', 'ste', 'lea']) {
        let v = r.int(2, 10);
        if (o.father && o.mother) v = Math.round((v + (o.father[s] + o.mother[s]) / 2) / 2 + r.int(-2, 2));
        for (const k of ch.traits) if (TR[k][s]) v += TR[k][s];
        if (o.boost === s) v += r.int(4, 8);
        ch[s] = clamp(v, 0, 25);
      }
      this.chars.push(ch); this.living.push(ch.id);
      if (o.house) o.house.members.push(ch.id);
      if (o.father) o.father.children.push(ch.id);
      if (o.mother) o.mother.children.push(ch.id);
      return ch;
    }

    marry(a, b) {
      if (!a || !b || a === b || this.chars[a.id] !== a || this.chars[b.id] !== b || a.died != null || b.died != null) return false;
      for (const [person, next] of [[a, b], [b, a]]) {
        const previous = this.chars[person.spouse];
        if (previous && previous !== next && previous.spouse === person.id) previous.spouse = -1;
        person.spouse = next.id;
        if (!person.spouses.includes(next.id)) person.spouses.push(next.id);
      }
      return true;
    }

    familyIssues(ch) {
      const issues = [], add = (code, ref) => issues.push({ code, id: ch.id, ref });
      const father = this.chars[ch.father], mother = this.chars[ch.mother];
      if (ch.father >= 0 && ch.father === ch.mother) add('duplicateParent', ch.father);
      for (const id of [ch.father, ch.mother]) {
        if (id < 0) continue;
        const p = this.chars[id];
        if (!p) add('missingParent', id);
        else if (p === ch) add('selfParent', id);
        else if (!p.children.includes(ch.id)) add('childBacklink', id);
      }
      if ((!ch.parentKind || ch.parentKind === 'biologico') && (father || mother)) {
        const birth = this.biologicalBirthWindow(father, mother);
        if (ch.born < birth.first || ch.born > birth.last) add('parentChronology');
      }
      if (ch.died != null && ch.died < ch.born) add('deathChronology');
      for (const [field, reciprocal] of [['children', other => other.father === ch.id || other.mother === ch.id],
        ['spouses', other => other.spouses.includes(ch.id)]]) {
        const seen = new Set();
        for (const id of ch[field]) {
          const other = this.chars[id];
          if (seen.has(id)) add('duplicateLink', id);
          else if (!other || other === ch || !reciprocal(other)) add(field === 'children' ? 'invalidChild' : 'invalidSpouse', id);
          seen.add(id);
        }
      }
      if (ch.spouse >= 0 && (this.chars[ch.spouse]?.spouse !== ch.id || !ch.spouses.includes(ch.spouse))) add('currentSpouse', ch.spouse);
      if (ch.house >= 0 && !this.houses[ch.house]) add('missingHouse', ch.house);
      return issues;
    }

    familyCycles(roots = this.chars) {
      const marks = new Map(), cycles = [];
      for (const root of roots) {
        if (marks.has(root.id)) continue;
        const stack = [[root, false]];
        while (stack.length) {
          const [ch, closing] = stack.pop();
          if (closing) { marks.set(ch.id, 2); continue; }
          if (marks.get(ch.id) === 2) continue;
          if (marks.get(ch.id) === 1) { cycles.push({ code: 'parentCycle', id: ch.id }); continue; }
          marks.set(ch.id, 1);
          stack.push([ch, true]);
          for (const parent of [this.chars[ch.father], this.chars[ch.mother]]) if (parent) stack.push([parent, false]);
        }
      }
      return cycles;
    }

    auditGenealogy() {
      const issues = this.chars.flatMap(ch => this.familyIssues(ch)).concat(this.familyCycles());
      for (const h of this.houses) {
        if (h.founder >= 0 && !this.chars[h.founder]) issues.push({ code: 'missingFounder', house: h.id, ref: h.founder });
        const seen = new Set();
        for (const id of h.members) {
          if (seen.has(id) || !this.chars[id]) issues.push({ code: 'invalidHouseMember', house: h.id, ref: id });
          seen.add(id);
        }
      }
      for (const f of this.factions) {
        if (f.heir >= 0 && !this.chars[f.heir]) issues.push({ code: 'missingHeir', faction: f.id, ref: f.heir });
      }
      return issues;
    }

    foundCity(x, y, f, pop, culture, religion, name, parent) {
      const w = this.w, i = y * w.W + x;
      const c = {
        id: this.cities.length, name: name || this.uniqueName(() => Lang.place(culture.lang, this.rng)), x, y, i, faction: f.id, pop,
        founded: this.year, culture: culture.id, religion: religion.id, cultureSince: this.year, stability: 0.8, level: 0, radius: LEVEL_R[0],
        cap: pop, food: 0, tiles: 0, alive: true, coastal: this.isCoastal(x, y), land: w.land[i], lastColony: this.year, conquered: -999,
        wonders: [], plague: 0, immune: 0, parent: parent ? parent.id : -1, founder: f.id, owners: [f.id], destroyed: null, peak: pop,
        res: [], port: -1, routes: 0, legend: '',
      };
      c.port = c.coastal ? PX.portOf(w, x, y) : -1;
      this.cities.push(c); this.markNear(c, 1); this.markCityOwnershipChanged();
      if (this.finalFoundations && this.year > 1) this.populationChange('asentamiento', pop);
      if (this.makeLegend) c.legend = this.makeLegend(c, f, parent);
      return c;
    }
    isCoastal(x, y) {
      const w = this.w;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w.W || ny >= w.H) continue;
        if (w.biome[ny * w.W + nx] <= B.SHALLOW) return true;
      }
      return false;
    }
    markNear(c, d) {
      const W = this.w.W, H = this.w.H;
      const R = this.nearR || 3;
      for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) {
        const x = c.x + dx, y = c.y + dy;
        if (x < 0 || y < 0 || x >= W || y >= H) continue;
        const k = y * W + x; this.near[k] = Math.max(0, this.near[k] + d);
      }
    }

    // ───────────────────────── inicio
    setup() {
      const w = this.w, r = this.rng;
      this.year = 1;
      for (const st of w.starts) {
        const culture = this.newCulture(null);
        const rel = this.newReligion({ folk: true, culture });
        const base = this.uniqueName(() => Lang.place(culture.lang, r));
        const f = this.newFaction({ culture, religion: rel, baseName: base });
        const city = this.foundCity(st.x, st.y, f, this.sc.pop, culture, rel, base);
        rel.holy = city.id; culture.origin = city.id; f.capital = city.id;
        const house = this.newHouse(f, culture, null);
        const female = r.chance(this.femaleChance(culture));
        const ruler = this.newChar({ f, house, female, born: 1 - r.int(24, 38), culture, court: f.id });
        const noble = this.newHouse(f, culture, null, true);
        const sp = this.newChar({ f, house: noble, female: !female, born: 1 - r.int(20, 34), culture, court: f.id });
        this.marry(ruler, sp);
        const father = female ? sp : ruler, mother = female ? ruler : sp;
        const birth = this.biologicalBirthWindow(father, mother);
        for (let k = r.int(0, 2); k > 0 && birth.first <= birth.last; k--) {
          const daughter = r.chance(0.5), born = 1 - r.int(1, 12);
          this.newChar({ f, house, female: daughter, born: clamp(born, birth.first, birth.last), culture, court: f.id, father, mother });
        }
        house.founder = ruler.id;
        ruler.epithet = PX.EPITHETS.fundador[ruler.female ? 1 : 0];
        this.setRuler(f, ruler, true);
        const sea = this.scKey === 'isla' || this.scKey === 'archipielago';
        this.log(3, 'fundacion', [`${city.pop} personas guiadas por `, this.rp(ruler), sea ? ' desembarcan y fundan ' : ' se asientan y fundan ', this.rc(city), '. Así nace ', this.art(f), this.rf(f), '.']);
      }
      this.updateTerritory(); this.rebuildFactions(); this.buildGrid(); this.updateNeighbors();
      this.recordStats();
    }

    // ───────────────────────── bucle anual
    step() {
      const cursor = this.beginYear();
      while (!this.advanceYear(cursor));
    }

    beginYear() {
      if (this.yearFailure || this.phaseStatus) throw new Error('La simulación no puede iniciar otro año');
      const list = this.stepPhases();
      this.phaseStatus = { year: this.year + 1, phase: 'territorio', firstEvent: this.nextEid };
      return { sim: this, list, i: 0, it: null, ms: 0 };
    }

    advanceYear(cursor) {
      if (cursor.sim !== this || this.yearFailure || !this.phaseStatus) throw new Error('Cursor anual no disponible');
      const phase = cursor.list[cursor.i];
      const name = phase.name.replace(/^bound /, '') || `fase-${cursor.i + 1}`;
      this.phaseStatus.phase = name;
      const profile = this.phaseProfile;
      const started = profile ? performance.now() : 0;
      const index = cursor.i;
      try {
        if (cursor.it) {
          if (!cursor.it.next().done) return false;
          cursor.it = null;
        } else {
          const iterator = phase();
          if (iterator?.next) { cursor.it = iterator; return false; }
        }
        cursor.i++;
        if (cursor.i < cursor.list.length) return false;
        this.historyCommit?.();
        this.phaseStatus = null;
        return true;
      } catch (cause) {
        this.yearFailure = { ...this.phaseStatus, rng: this.rng.s, seed: this.w.seed,
          scenario: this.scKey, size: this.w.sizeKey, rules: PX.rulesFor?.(this) ?? PX.RULES_VERSION, message: cause.message || String(cause) };
        throw new Error(`Año ${this.yearFailure.year}, fase ${this.yearFailure.phase}: ${this.yearFailure.message}`, { cause });
      } finally {
        if (profile) {
          cursor.phaseMs = (cursor.phaseMs || 0) + performance.now() - started;
          if (cursor.i !== index || this.yearFailure) {
            const samples = profile.get(name) || [];
            samples.push(cursor.phaseMs);
            profile.set(name, samples);
            cursor.phaseMs = 0;
          }
        }
      }
    }
    // el año en fases, en el mismo orden de siempre: el juego puede repartirlas entre varios
    // cuadros de animación para que un año costoso no congele la pantalla (la historia es idéntica)
    stepPhases() {
      return [
        function territorio() { this.year++; this.updateTerritory(); },
        ...(this.environment?.mode && this.environment.mode !== 'off' ? [function ambiente() { this.environmentStep(); }] : []),
        function ciudades() { this.rebuildFactions(); this.updateCities(); this.reconcileCityOwners(); this.buildGrid(); },
        function estados() { this.updateFactions(); this.reconcileCityOwners(); },
        function personajes() { this.updateCharacters(); this.reconcileCityOwners(); this.updateReligion(); this.updateCulture(); },
        function vecinos() { if (this.year % 5 === 0) this.updateNeighbors(); },
        ...(this.national?.mode && this.national.mode !== 'off' ? [function estrategia() { this.strategyStep(); }] : []),
        function diplomacia() { this.updateDiplomacy(); this.reconcileCityOwners(); },
        function guerras() { this.updateWars(); this.reconcileCityOwners(); },
        function ejercitos() { this.updateArmies(); this.updateVoyages(); this.reconcileCityOwners(); },
        function rutas() { if (this.year % 5 === 2) return this.tradeGen(); },
        function comercio() { this.tradeStep(); },
        function paisaje() { return this.buildGen(); },
        function saga() { this.sagaStep(); this.reconcileCityOwners(); },
        ...(this.institutions?.mode && this.institutions.mode !== 'off' ? [function instituciones() { this.institutionStep(); }] : []),
        function cierre() {
          this.updateTheocracies();
          this.randomEvents();
          this.reconcileCityOwners();
          if (this.renaissance) this.ghostProphecyStep?.();
          if (this.renaissanceII) this.manuscriptStep?.();
          if (this.humanAge) this.humanAgeStep();
          if (this.finalFoundations) this.foundationsStep();
          if (this.year % 10 === 0) this.recordStats();
          this.fx = this.fx.filter(e => this.year - e.yr < 2);
          this.version++;
        },
      ].map(phase => phase.bind(this));
    }

    // ───────────────────────── territorio (Dijkstra por ciudad con coste de terreno)
    // El relieve base es inmutable. El ambiente modifica rendimiento, no conectividad.
    invalidateTerritoryFootprints() { territoryFootprints.delete(this); }

    territoryFootprint(c, R2) {
      const { W, H, biome: bio } = this.w, ct = this.costTable;
      const seen = this._seen, cost = this._cost;
      const stamp = ++this._stamp;
      const buckets = []; for (let k = 0; k <= R2; k++) buckets.push([]);
      buckets[0].push(c.i); seen[c.i] = stamp; cost[c.i] = 0;
      const tiles = [], costs = [];
      for (let k = 0; k <= R2; k++) {
        const bk = buckets[k];
        for (let j = 0; j < bk.length; j++) {
          const t = bk[j];
          if (cost[t] !== k) continue;
          tiles.push(t); costs.push(k);
          const x = t % W, y = (t / W) | 0;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            if (!dx && !dy) continue;
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
            const nt = ny * W + nx, bc = ct[bio[nt]];
            if (!bc) continue;
            const nc = k + (dx && dy ? Math.round(bc * 1.4) : bc);
            if (nc > R2) continue;
            if (seen[nt] === stamp && cost[nt] <= nc) continue;
            seen[nt] = stamp; cost[nt] = nc; buckets[nc].push(nt);
          }
        }
      }
      return { center: c.i, radius: R2, tiles: Uint32Array.from(tiles), costs: Uint16Array.from(costs) };
    }

    updateTerritory() {
      const w = this.w, W = w.W, H = w.H, N = W * H;
      if (!this._best) { this._best = new Float32Array(N); this._seen = new Int32Array(N); this._cost = new Uint16Array(N); this._stamp = 0; }
      let footprints = territoryFootprints.get(this);
      if (!footprints) territoryFootprints.set(this, footprints = new Map());
      const best = this._best, own = this.cityOf, bio = w.biome;
      best.fill(1e9); own.fill(-1);
      for (const c of this.cities) {
        if (!c.alive) { footprints.delete(c.id); continue; }
        c.tiles = 0; c.food = 0; c.res = [];
        const R2 = c.radius * 2;
        let footprint = footprints.get(c.id);
        if (footprint?.center !== c.i || footprint?.radius !== R2) {
          footprint = this.territoryFootprint(c, R2);
          footprints.set(c.id, footprint);
        }
        const tie = -Math.min(c.pop, 1e6) * 1e-9;
        for (let j = 0; j < footprint.tiles.length; j++) {
          const t = footprint.tiles[j], score = (footprint.costs[j] + 1) / (R2 + 2) + tie;
          if (score < best[t]) { best[t] = score; own[t] = c.id; }
        }
      }
      const res = w.res;
      const deposits = this.environmentActive?.('mines') ? this.environment.mines : null;
      for (let t = 0; t < N; t++) { const o = own[t]; if (o >= 0) { const c = this.cities[o]; c.tiles++; c.food += w.food[t]; if (res[t] >= 0 && deposits?.get(t)?.left !== 0) c.res.push(res[t]); } }
      // recursos sobre el agua (pescado, púrpura): de la ciudad costera más cercana
      if (!this._seaRes) { this._seaRes = []; for (let t = 0; t < N; t++) if (res[t] >= 0 && BI[bio[t]].water) this._seaRes.push(t); }
      for (const t of this._seaRes) {
        const x = t % W, y = (t / W) | 0; let best = null, bd = 5;
        for (const c of this.citiesNear({ x, y, id: -1 }, 5)) { if (!c.coastal) continue; const d = Math.hypot(c.x - x, c.y - y); if (d < bd) { bd = d; best = c; } }
        if (best) best.res.push(res[t]);
      }
      this.greatWorksTerritoryChanged?.();
    }

    markCityOwnershipChanged() {
      this.territoryDirty = true;
      this.cityOwnersDirty = true;
    }

    reconcileCityOwners(force = false) {
      if (!force && !this.cityOwnersDirty) return;
      for (const f of this.factions) if (f.alive) { f.cities = []; f.pop = 0; }
      let n = 0;
      for (const c of this.cities) {
        if (!c.alive) continue;
        n++;
        const f = this.factions[c.faction];
        if (!f?.alive) throw new Error(`Ciudad ${c.id} sin propietario activo (${c.faction})`);
        f.cities.push(c.id); f.pop += c.pop;
      }
      if (this.renaissanceII) for (const f of this.factions) {
        if (!f.alive || !f.cities.length || !this.humanAge && f.peakCities) continue;
        if (f.cities.length > f.peakCities) { f.peakCities = f.cities.length; f.peakY = this.year; }
        f.peakPop = Math.max(f.peakPop, f.pop);
      }
      this.aliveCities = n;
      this.cityOwnersDirty = false;
    }

    rebuildFactions() {
      this.reconcileCityOwners(true);
      // recursos propios de cada reino (únicos)
      for (const f of this.factions) {
        if (!f.alive) continue;
        const set = new Set();
        for (const id of f.cities) for (const k of this.cities[id].res) set.add(k);
        f.res = [...set];
      }
    }

    buildGrid() {
      const g = new Map();
      // posiciones en arrays planos: citiesNear mira la distancia sin tocar el objeto ciudad (mucho más rápido)
      const n = this.cities.length;
      if (!this._gcx || this._gcx.length < n) { this._gcx = new Float64Array(n * 2 + 64); this._gcy = new Float64Array(n * 2 + 64); }
      const gcx = this._gcx, gcy = this._gcy;
      let mx = 0, my = 0;
      for (const c of this.cities) {
        if (!c.alive) continue;
        gcx[c.id] = c.x; gcy[c.id] = c.y;
        const cx = (c.x / CELL) | 0, cy = (c.y / CELL) | 0;
        if (cx > mx) mx = cx; if (cy > my) my = cy;
        const k = cx * 1000 + cy;
        let a = g.get(k); if (!a) { a = []; g.set(k, a); } a.push(c.id);
      }
      this.grid = g; this._gmx = mx; this._gmy = my;
    }
    citiesNear(c, R) {
      const out = [];
      const gcx = this._gcx, gcy = this._gcy;
      if (!gcx) return out;
      // mismo recorrido y mismo orden que siempre, pero sin salirse de las celdas ocupadas
      const x0 = Math.max(0, ((c.x - R) / CELL) | 0), x1 = Math.min(this._gmx, ((c.x + R) / CELL) | 0);
      const y0 = Math.max(0, ((c.y - R) / CELL) | 0), y1 = Math.min(this._gmy, ((c.y + R) / CELL) | 0);
      const R2 = R * R, px = c.x, py = c.y, me = c.id, C = this.cities, grid = this.grid;
      for (let gx = x0; gx <= x1; gx++) for (let gy = y0; gy <= y1; gy++) {
        const a = grid.get(gx * 1000 + gy); if (!a) continue;
        for (let j = 0; j < a.length; j++) {
          const id = a[j];
          if (id === me) continue;
          const dx = gcx[id] - px, dy = gcy[id] - py;
          if (dx * dx + dy * dy > R2) continue;
          const o = C[id];
          if (o.alive) out.push(o);
        }
      }
      return out;
    }

    // ───────────────────────── ciudades
    updateCities() {
      const r = this.rng;
      let infected = 0;
      for (const c of this.cities) {
        if (!c.alive) continue;
        const f = this.factions[c.faction];
        const era = ERAS[f.era];
        const cul = this.cultures[c.culture];
        let mult = era.food * 3.0;
        if (has(cul.traditions, 'agricultores')) mult *= 1.12;
        if (c.coastal && has(cul.traditions, 'mercaderes')) mult *= 1.15;
        if (c.wonders.length) mult *= 1.05;
        if (c.res.length) { let fb = 0; const seen = []; for (const k of c.res) { if (seen.indexOf(k) >= 0) continue; seen.push(k); fb += PX.RES[k].food || 0; } mult *= 1 + Math.min(0.3, fb * 0.7); }
        if (f.era >= 7 && this.hasRes(f, 'carbon')) mult *= 1.2;
        if (f.era >= 8 && this.hasRes(f, 'petroleo')) mult *= 1.15;
        c.cap = Math.max(12, c.food * mult * (1 + (f.invFood || 0)));
        const g = era.growth * (0.5 + 0.8 * c.stability) * (f.golden > 0 ? 1.4 : 1);
        if (this.agePower) {
          // Reglas 12: nacimientos, defunciones y envejecimiento sustituyen al crecimiento neto. El mismo sorteo modula la natalidad anual.
          this.demographyStep(c, f, r.next() - 0.5);
        } else {
          const opening = c.pop;
          c.pop += c.pop * g * (1 - c.pop / c.cap);
          if (this.finalFoundations) this.populationChange('crecimientoNeto', c.pop - opening);
          const beforeVariation = c.pop;
          c.pop *= 1 + (r.next() - 0.5) * 0.01;
          if (this.finalFoundations) this.populationChange('variación', c.pop - beforeVariation);
        }
        if (c.plague > 0) {
          infected++;
          const loss = c.pop * r.range(0.05, 0.11) * (this.plague ? this.plague.sev || 1 : 1) * (1 - (f.invMed || 0));
          if (this.agePower) this.ageLoss(c, loss, 'epidemias');
          c.pop -= loss; if (this.plague) this.plague.deaths += loss;
          if (this.finalFoundations) this.populationChange('epidemias', -loss);
          c.plague--; if (c.plague === 0) c.immune = this.year + 50;
          if (r.chance(0.45 * (this.plague ? this.plague.sev || 1 : 1))) {
            const nb = this.citiesNear(c, 14);
            for (const o of nb) if (o.plague === 0 && o.immune < this.year && r.chance(0.35)) o.plague = r.int(2, 5);
          }
        }
        if (c.pop > c.peak) c.peak = c.pop;
        if (c.pop < 3) { this.abandonCity(c, 'abandono'); continue; }
        let lv = 0; while (lv < 5 && c.pop >= LEVEL_POP[lv + 1]) lv++;
        if (lv !== c.level) {
          if (lv > c.level && lv >= 3) this.log(lv >= 4 ? 2 : 1, 'fundacion', [this.rc(c), ` (${f.name}) crece hasta convertirse en ${LEVEL_NAME[lv].toLowerCase()}.`]);
          c.level = lv;
        }
        c.radius = LEVEL_R[c.level] + (f.era >= 7 ? 1 : 0);
        this.tryColonize(c, f);
      }
      if (this.plague && infected === 0) {
        this.log(2, 'desastre', [`Termina la ${this.plague.name}. Se cobró unas ${fmtNum(this.plague.deaths)} vidas.`]);
        this.plague = null;
      }
    }

    abandonCity(c, why) {
      if (this.finalFoundations && c.alive) this.populationChange('abandono', -c.pop);
      c.alive = false; c.destroyed = this.year; c.pop = 0;
      this.markNear(c, -1);
      const f = this.factions[c.faction];
      if (f.capital === c.id) f.capital = -1;
      if (c.level >= 1 || c.founded < this.year - 50) this.log(1, 'desastre', [this.rc(c), ' queda abandonada y sus ruinas se cubren de maleza.']);
      this.markCityOwnershipChanged();
    }

    resIdx(k) { if (!this._resIdx) { this._resIdx = {}; PX.RES.forEach((r, i) => (this._resIdx[r.k] = i)); } return this._resIdx[k]; }
    hasRes(f, k) { const i = this.resIdx(k); return f.res.indexOf(i) >= 0 || f.imports.indexOf(i) >= 0; }
    seaRange(f, c) {
      const cul = this.cultures[c ? c.culture : f.culture];
      const navig = has(cul.traditions, 'navegantes');
      let R = ERAS[f.era].sea * (navig ? 1.6 : 1) + (navig ? 4 : 0);
      if (this.hasRes(f, 'madera')) R *= 1.25;
      R *= 1 + (f.invSea || 0);
      return R;
    }
    // camino (cacheado) entre dos casillas: 'sea' o 'land'
    invalidateLandPaths(tiles) {
      const dependencies = pathDependencies.get(this), profile = this.pathProfile;
      if (profile) { profile.invalidations++; profile.changedRoadTiles += tiles?.length || 0; }
      const dirty = tiles && new Set(tiles.map(i => this.pather.regions[i]));
      for (const key of this.pathCache.keys()) {
        if (!key.startsWith('land')) continue;
        const regions = dependencies?.get(key);
        if (dirty && regions && !regions.some(id => dirty.has(id))) continue;
        // Dependencia exacta: la búsqueda sólo leyó el coste de estas casillas.
        if (dirty && regions?.tiles && !tiles.some(t => regions.tiles.includes(t))) continue;
        this.pathCache.delete(key);
        if (regions) dependencies.delete(key);
        if (profile) profile.invalidatedEntries++;
      }
    }
    pathMetrics() {
      if (!this.pathProfile) return null;
      let payloadBytes = 0, dependencyBytes = 0;
      for (const track of this.pathCache.values()) if (track?.cum) payloadBytes += track.xs.byteLength + track.ys.byteLength + track.cum.byteLength;
      for (const regions of pathDependencies.get(this)?.values() || []) dependencyBytes += regions.byteLength + (regions.tiles?.byteLength || 0);
      return { ...this.pathProfile, entries: this.pathCache.size, payloadBytes, dependencyBytes };
    }
    pathBetween(a, b, mode, maxNodes) {
      const key = mode + a + ':' + b + (this.renaissance ? ':' + (maxNodes || 60000) : '');
      const profile = this.pathProfile;
      if (profile) profile.queries++;
      if (this.pathCache.has(key)) {
        if (profile) profile.hits++;
        return this.pathCache.get(key);
      }
      const regional = this.renaissance && mode === 'land' && !this.fullPathInvalidation;
      let dependencies = pathDependencies.get(this);
      if (regional && !dependencies) pathDependencies.set(this, dependencies = new Map());
      const regions = regional ? [] : null;
      if (regions && !this.coarsePathDependencies) regions.tiles = [];
      const started = profile ? performance.now() : 0;
      this.pather.land = this.land;
      this.pather.workRoad = mode === 'land' ? this.greatWorksRoadTiles?.() : null;
      const p = this.pather.find(a, b, mode, maxNodes, regions);
      if (profile) {
        profile.searches++;
        profile.expanded += this.pather.expanded;
        if (!p) profile.discarded++;
        if (this.pather.exhaustedBudget) profile.budgetExhausted++;
        profile.searchMs += performance.now() - started;
      }
      const tr = p ? PX.mkTrack(this.w, p) : null;
      if (this.pathCache.size > 4000) {
        if (profile) profile.evicted += this.pathCache.size;
        this.pathCache.clear();
        dependencies?.clear();
      }
      this.pathCache.set(key, tr);
      if (regions) {
        const list = Uint16Array.from(regions);
        if (regions.tiles) list.tiles = Int32Array.from(regions.tiles);
        dependencies.set(key, list);
      }
      return tr;
    }
    // ruta marítima de una ciudad costera a un punto de costa
    seaTrack(c, tx, ty) {
      const w = this.w;
      const port2 = PX.portOf(w, tx, ty);
      if (c.port < 0 || port2 < 0) { if (this.pathProfile) this.pathProfile.portMissing++; return null; }
      const sea = this.pathBetween(c.port, port2, 'sea', 50000);
      if (!sea) return null;
      // une puerto de origen, travesía y desembarco
      const xs = [c.x, ...sea.xs, tx], ys = [c.y, ...sea.ys, ty];
      const cum = new Float32Array(xs.length);
      for (let k = 1; k < xs.length; k++) cum[k] = cum[k - 1] + Math.hypot(xs[k] - xs[k - 1], ys[k] - ys[k - 1]);
      return { xs: Float32Array.from(xs), ys: Float32Array.from(ys), cum, len: cum[xs.length - 1] || 0.001, sea: true };
    }
    lineTrack(x0, y0, x1, y1) {
      const len = Math.hypot(x1 - x0, y1 - y0) || 0.001;
      return { xs: Float32Array.of(x0, x1), ys: Float32Array.of(y0, y1), cum: Float32Array.of(0, len), len };
    }

    tryColonize(c, f) {
      const r = this.rng;
      if (this.aliveCities + this.voyages.length >= this.maxCities) return;
      if (c.pop < 40 || c.pop < c.cap * 0.55) return;
      if (this.year - c.lastColony < 10) return;
      const cul = this.cultures[c.culture];
      const nomad = has(cul.traditions, 'nomadas');
      if (!r.chance(nomad ? 0.35 : 0.22)) return;
      c.lastColony = this.year;
      const w = this.w, W = w.W, H = w.H;
      const landR = 5 + f.era * 1.0 + (nomad ? 3 : 0) + (this.nearR - 3) * 2;
      const seaR = c.coastal && f.era >= 0 ? this.seaRange(f, c) : 0;
      const R = Math.min(70, Math.max(landR, seaR));
      let best = null, bs = -1e9;
      for (let k = 0; k < 40; k++) {
        const ang = r.next() * Math.PI * 2, d = 3 + r.next() * (R - 3);
        const x = Math.round(c.x + Math.cos(ang) * d), y = Math.round(c.y + Math.sin(ang) * d);
        if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) continue;
        const i = y * W + x, b = w.biome[i];
        if (BI[b].water || b === B.MOUNTAIN || b === B.SNOW) continue;
        if (this.near[i] > 0) continue;
        const own = this.cityOf[i];
        if (own >= 0 && this.cities[own].faction !== f.id) continue;
        const dd = Math.hypot(x - c.x, y - c.y);
        let sea = false;
        if (w.land[i] !== c.land) { if (!seaR || dd > seaR || !this.isCoastal(x, y)) continue; sea = true; }
        else if (dd > landR) continue;
        // tierras vírgenes de otra isla atraen más
        const s = w.site[i] - dd * 0.25 + r.next() * 2 + (sea && own < 0 ? 2 : 0);
        if (s > bs) { bs = s; best = { x, y, sea, d: dd }; }
      }
      if (!best || bs < 4) return;
      let track;
      if (best.sea) { track = this.seaTrack(c, best.x, best.y); if (!track) return; }
      else track = this.lineTrack(c.x, c.y, best.x, best.y);
      const settlers = Math.max(8, Math.round(c.pop * 0.2));
      c.pop -= settlers;
      if (this.finalFoundations) this.populationChange('salida de colonos', -settlers);
      const speed = best.sea ? 5 + f.era * 2.2 : 3 + f.era * 0.8;
      const v = { id: this.nextArmyId++, kind: 'colonos', f: f.id, from: c.id, x: best.x, y: best.y, sea: best.sea, track, depart: this.year, arrive: this.year + Math.max(1, Math.ceil(track.len / speed)), settlers, era: f.era };
      // reserva el lugar
      const fake = { x: best.x, y: best.y }; this.markNear(fake, 1); v.reserved = true;
      this.voyages.push(v);
    }

    updateVoyages() {
      const keep = [];
      for (const v of this.voyages) {
        if (this.year < v.arrive) { keep.push(v); continue; }
        if (v.reserved) this.markNear({ x: v.x, y: v.y }, -1);
        if (v.kind === 'colonos') this.settle(v);
      }
      this.voyages = keep;
    }

    settle(v) {
      const r = this.rng, w = this.w;
      const c = this.cities[v.from], f = this.factions[v.f];
      const i = v.y * w.W + v.x;
      const own = this.cityOf[i];
      const lost = !f.alive || this.near[i] > 0 || (own >= 0 && this.cities[own].faction !== f.id && this.cities[own].faction !== c.faction);
      if (lost) {
        if (c.alive) {
          c.pop += v.settlers * 0.5;
          if (this.finalFoundations) this.populationChange('regreso de colonos', v.settlers * 0.5);
        }
        if (v.sea && r.chance(0.3)) this.log(1, 'desastre', ['La expedición de colonos de ', this.rc(c), ' no encuentra dónde asentarse y regresa diezmada.']);
        return;
      }
      if (v.sea && r.chance(0.04 / (1 + v.era))) {
        this.log(1, 'desastre', ['Una tormenta hunde los barcos de los colonos de ', this.rc(c), '. Nadie vuelve a saber de ellos.']);
        return;
      }
      const cul = this.cultures[c.culture], rel = this.religions[c.religion];
      const settlers = v.settlers;
      const capC = this.cities[f.capital];
      const dCap = capC ? Math.hypot(v.x - capC.x, v.y - capC.y) : 0;
      let pSplit = v.sea ? 0.35 : 0.06;
      if (dCap > 25 + (this.nearR - 3) * 8) pSplit += 0.15;
      pSplit *= ({ tribu: 1.6, jefatura: 1, horda: 1.2, principado: 0.6, reino: 0.35, imperio: 0.2 })[f.gov] || 0.25;
      if (f.overlord >= 0) pSplit *= 0.5;
      if (c.faction !== f.id) pSplit = 1;
      if (r.chance(pSplit)) {
        const nf = this.newFaction({ culture: cul, religion: rel, era: f.era, tp: f.tp * 0.95, parent: f.id, origin: 'colonia' });
        const city = this.foundCity(v.x, v.y, nf, settlers, cul, rel, null, c);
        nf.baseName = city.name; this.renameFaction(nf); nf.capital = city.id;
        const house = this.newHouse(nf, cul, null);
        const leader = this.newChar({ f: nf, house, female: r.chance(this.femaleChance(cul)), born: this.year - r.int(22, 40), culture: cul, court: nf.id, traits: ['ambicioso'] });
        house.founder = leader.id;
        leader.how = 'colono'; leader.deeds.push(`Guió a los colonos de ${c.name}${v.sea ? ' a través del mar' : ''} y fundó ${city.name} (año ${this.year}).`);
        this.setRuler(nf, leader, true);
        this.addFamily(nf, leader);
        const rl = this.getRel(f.id, nf.id); rl.op = 30;
        nf.cities = [city.id]; nf.pop = city.pop;
        this.log(2, 'politica', [this.rp(leader), ' guía a un grupo de colonos desde ', this.rc(c), v.sea ? ' a través del mar' : '', ' y funda ', this.rc(city), ', independiente ', this.deF(f), this.rf(f), '. Nace ', this.art(nf), this.rf(nf), '.'],
          v.sea ? 'Lejos de la capital y separados por el mar, los colonos no tenían motivos para seguir obedeciendo.' : 'La distancia y el carácter de su líder llevaron a los colonos a romper con su patria.');
      } else {
        const city = this.foundCity(v.x, v.y, f, settlers, cul, rel, null, c);
        this.log(v.sea ? 2 : 1, 'fundacion', ['Colonos de ', this.rc(c), v.sea ? ' cruzan el mar y fundan ' : ' fundan ', this.rc(city), ' (', this.rf(f), ').']);
      }
    }

    transferCity(c, nf, soft) {
      const of = this.factions[c.faction];
      if (!c.alive || !nf?.alive || nf === of) return;
      c.faction = nf.id;
      c.conquered = soft ? this.year - 25 : this.year;
      c.owners.push(nf.id);
      if (!soft) c.stability = Math.min(c.stability, 0.4);
      if (this.national) this.strategyMilestone?.(of, nf, c);
      if (of.capital === c.id) of.capital = -1;
      this.markCityOwnershipChanged();
    }

    // ───────────────────────── reinos
    updateFactions() {
      const r = this.rng;
      for (const f of this.factions) {
        if (!f.alive) continue;
        if (f.cities.length === 0) { this.destroyFaction(f); continue; }
        if (f.capital < 0 || !this.cities[f.capital].alive || this.cities[f.capital].faction !== f.id) {
          const old = f.capital;
          let best = null; for (const id of f.cities) { const c = this.cities[id]; if (!best || c.pop > best.pop) best = c; }
          f.capital = best.id;
          if (old >= 0) this.log(1, 'politica', [this.rf(f), ' traslada su capital a ', this.rc(best), '.']);
        }
        f.peakPop = Math.max(f.peakPop, f.pop); if (f.cities.length > f.peakCities) { f.peakCities = f.cities.length; f.peakY = this.year; }
        const ruler = this.chars[f.ruler];
        const cul = this.cultures[f.culture];
        // militar
        let m = f.pop * 0.06 * ERAS[f.era].mil;
        if (has(cul.traditions, 'guerreros')) m *= 1.25;
        if (ruler) m *= 1 + (ruler.mar - 8) / 40;
        m *= GOV[f.gov].milB || 1;
        if (ruler && ruler.conqueror && ruler.died == null && this.age(ruler) <= 62) m *= 1.25;
        let rb = 0; for (const rs of PX.RES) if (rs.mil && f.era >= (rs.era || 0) && this.hasRes(f, rs.k)) rb += rs.mil;
        m *= 1 + Math.min(0.45, rb);
        m *= 1 + Math.min(0.3, f.gold / 600); // mercenarios pagados con oro
        m *= 1 + (f.invMil || 0);
        f.mil = Math.max(1, m);
        // saber
        let tm = 1;
        if (ruler) { tm += ruler.lea / 30; for (const k of ruler.traits) if (TR[k].tech) tm += TR[k].tech; }
        if (f.golden > 0) tm += 0.5;
        tm += f.invTech || 0;
        if (has(cul.traditions, 'escribas')) tm += 0.2;
        if (has(cul.traditions, 'astronomos')) tm += 0.1;
        tm += this.ethosTech(f);
        let gain = Math.pow(f.pop, PX.TECH_P) * PX.TECH_K * Math.max(0.3, tm) * (PX.ERA_PACE[f.era] || 1);
        for (const nid of f.neighbors) { const n = this.factions[nid]; if (n.alive && n.tp > f.tp) gain += Math.min(n.tp - f.tp, 4000) * 0.0015; }
        if (f.partners) for (const nid of f.partners) { const n = this.factions[nid]; if (n && n.alive && n.tp > f.tp && f.neighbors.indexOf(nid) < 0) gain += Math.min(n.tp - f.tp, 2000) * 0.0003; }
        gain *= 1 + Math.min(0.12, f.income / 150);
        f.tp += gain;
        while (f.era < ERAS.length - 1 && f.tp >= ERAS[f.era + 1].tp) { f.era++; this.onEra(f); }
        this.updateGov(f);
        f.prestige += 0.02 * f.cities.length;
        if (f.golden > 0) f.golden--;
        f.wars = 0;
        let lux = 0; for (const rs of PX.RES) if (rs.lux && this.hasRes(f, rs.k)) lux++;
        f.luxN = Math.min(6, lux);
      }
      for (const w of this.wars) if (w.active) { for (const id of w.att) this.factions[id].wars++; for (const id of w.def) this.factions[id].wars++; }
      for (const f of this.factions) if (f.alive && f.overlord >= 0) this.vassalStep(f);
      // estabilidad y revueltas
      for (const c of this.cities) {
        if (!c.alive) continue;
        const f = this.factions[c.faction];
        const cap = this.cities[f.capital];
        const ruler = this.chars[f.ruler];
        let s = 0.85;
        if (c.id === f.capital) s += 0.2;
        if (c.culture !== f.culture) s -= has(this.cultures[c.culture].traditions, 'tatuajes') ? 0.2 : 0.12;
        if (c.religion !== f.religion) s -= has(this.religions[c.religion].tenets, 'tolerancia') ? 0.04 : 0.09;
        if (cap) s -= Math.min(0.2, Math.hypot(c.x - cap.x, c.y - cap.y) / (40 + f.era * 12) * 0.15);
        if (this.year - c.conquered < 40) s -= 0.15;
        const over = f.cities.length - (8 + f.era * 4 + (GOV[f.gov].rank >= 4 ? 10 : 0) + (this.nearR - 3) * 4);
        if (over > 0) s -= Math.min(0.22, over * 0.01);
        if (ruler) { for (const k of ruler.traits) if (TR[k].stab) s += TR[k].stab; if (this.age(ruler) < 16) s -= 0.08; }
        if (f.golden > 0) s += 0.1;
        if (c.wonders.length) s += 0.05;
        if (has(this.cultures[f.culture].traditions, 'festivales')) s += 0.04;
        s -= f.wars * 0.05;
        if (f.excom > this.year) s -= 0.12;
        if (f.blessed > this.year) s += 0.06;
        s += (f.luxN || 0) * 0.012 + (f.invStab || 0) + (f.code ? 0.04 : 0);
        if (f.gov === 'teocracia' && c.religion === f.religion) s += 0.06;
        s += this.ethosStab(f, c);
        c.stability = lerp(c.stability, clamp(s, 0, 1), 0.2);
        if (c.stability < 0.25 && c.id !== f.capital && f.cities.length > 1 && this.year - (c.lastRevolt || -999) > 100 && r.chance((0.25 - c.stability) * 0.012)) this.revolt(c);
      }
    }

    onEra(f) {
      const e = ERAS[f.era];
      this.maxEra = Math.max(this.maxEra, f.era);
      if (this.eraFirst[f.era] == null) {
        this.eraFirst[f.era] = f.id; (this.eraFirstY || (this.eraFirstY = []))[f.era] = this.year;
        const known = Object.keys(f.invs || {}).filter(k => (f.invs[k].from === -1) && PX.INV_BY[k].e === f.era - 1).map(k => PX.INV_BY[k].t);
        this.log(3, 'tecnologia', [this.art(f, true), this.rf(f), ` es el primer pueblo en entrar ${PX.eraName(f.era, 'en')}.`],
          known.length ? `Sus propios inventores habían descubierto ${known.slice(0, 3).join(', ')}: el saber acumulado abrió una nueva era.` : `El saber acumulado durante generaciones abrió una nueva era para ${f.name}.`);
      } else {
        this.log(1, 'tecnologia', [this.rf(f), ` entra ${PX.eraName(f.era, 'en')}.`]);
      }
    }

    updateGov(f) {
      if (f.gov === 'confederacion' && f.cities.length >= 7 && f.era >= 2 && this.rng.chance(0.012)) return this.crownConfederation(f);
      if ((f.gov === 'republica' || f.gov === 'mercante') && f.cities.length >= 15 && f.era >= 3 && this.rng.chance(f.wars ? 0.004 : 0.0015)) return this.crownConfederation(f);
      if (GOV[f.gov].elective) return;
      const n = f.cities.length, e = f.era;
      const cul = this.cultures[f.culture];
      const cur = GOV[f.gov].rank;
      let target = 0;
      if (n >= 12 && e >= 3) target = 4;
      else if (n >= 5 && e >= 2) target = 3;
      else if (n >= 2 && e >= 3) target = 2;
      else if ((n >= 3 || f.pop > 350) && e >= 1) target = 1;
      if (e >= 4 && target < 2 && (n >= 2 || f.pop > 3000)) target = 2;
      if (e >= 2 && target < 1) target = 1;
      let next = cur;
      if (target > cur) next = target;
      else if (cur === 4 && n < 7) next = 3;
      else if (cur === 3 && n < 3) next = 2;
      if (next === cur) return;
      let g = RANK_GOV[next];
      // pueblos nómadas: en lugar de jefatura forman una horda; se asientan al crecer
      if (g === 'jefatura' && has(cul.traditions, 'nomadas') && e <= 3) g = 'horda';
      if (g === f.gov) return;
      this.changeGov(f, g, next > cur ? 'up' : 'down');
    }

    // un caudillo de la confederación se corona y funda una dinastía
    crownConfederation(f) {
      const ru = this.chars[f.ruler];
      if (!ru || ru.died != null || ru.house < 0) return;
      const g = f.cities.length >= 12 && f.era >= 3 ? 'imperio' : 'reino';
      const oldName = f.name, oldArt = this.art(f), oldGov = f.gov;
      f.gov = g; if (oldGov === 'confederacion') f.baseName = this.cities[f.capital].name; this.renameFaction(f); f.govHist.push({ y: this.year, g });
      f.termEnd = 0; f.house = ru.house; ru.govAt = g;
      const h = this.houses[ru.house]; if (h) { h.noble = false; h.prestige += 20; }
      const what = PX.GOV[oldGov].n.toLowerCase();
      ru.deeds.push(`Convirtió la ${what} en ${PX.GOV[g].n.toLowerCase()} hereditario (año ${this.year}).`);
      this.log(3, 'politica', [this.rp(ru), ' se niega a dejar el poder y se proclama ', this.govDef(f).t[ru.female ? 1 : 0], ': ', oldArt, { k: 'f', id: f.id, n: oldName }, ' se convierte en ', this.art(f), this.rf(f), '.'],
        oldGov === 'confederacion' ? `La confederación había crecido hasta ${f.cities.length} ciudades; sus pueblos necesitaban un mando firme y ${ru.name} supo ganarse al ejército.`
          : `Con ${f.cities.length} ciudades y ${f.wars ? 'en plena guerra' : 'legiones por todas partes'}, las viejas instituciones de la ${what} ya no bastaban: ${ru.name} se apoyó en el ejército para gobernar sin rendir cuentas.`);
    }

    changeGov(f, g, how, why) {
      const oldName = f.name, oldArt = this.art(f), oldArtC = this.art(f, true), oldGov = f.gov;
      f.gov = g; this.renameFaction(f);
      f.govHist.push({ y: this.year, g });
      const ruler = this.chars[f.ruler];
      if (ruler) ruler.govAt = g;
      const old = { k: 'f', id: f.id, n: oldName };
      const T = ruler ? this.govDef(f).t[ruler.female ? 1 : 0] : '';
      if (how === 'up') {
        if (oldGov === 'horda') this.log(3, 'politica', ['La ', old, ' abandona la vida nómada y se asienta en sus ciudades: nace ', this.art(f), this.rf(f), '.'], 'Las conquistas dieron a los jinetes ciudades que gobernar; el campamento se convirtió en corte.');
        else if (GOV[g].rank >= 2 && ruler) this.log(3, 'politica', [this.rp(ruler), ` se proclama ${T}: ${oldArt}`, old, ' se convierte en ', this.art(f), this.rf(f), '.'], g === 'imperio' ? `Con ${f.cities.length} ciudades bajo su dominio y muchos pueblos sometidos, un simple trono real ya no bastaba.` : `El crecimiento del reino hasta ${f.cities.length} ciudades exigía un título a su altura.`);
        else if (g === 'horda' && ruler) this.log(2, 'politica', ['Los clanes nómadas se unen bajo ', this.rp(ruler), ', que se proclama ', T, ': nace ', this.art(f), this.rf(f), '.']);
        else this.log(2, 'politica', [oldArtC, old, ' se organiza como ', this.rf(f), '.']);
      } else if (how === 'down') this.log(2, 'politica', ['Debilitado, ', oldArt, old, ' queda reducido a ', this.rf(f), '.'], `Tras perder territorio solo le quedan ${f.cities.length} ciudades.`);
      else {
        const event = this.log(3, 'politica', [oldArtC, old, ' se convierte en ', this.art(f), this.rf(f), '.'], why);
        this.historyRegimeEvent?.(event, f, oldGov);
      }
    }

    destroyFaction(f) {
      f.alive = false; f.died = this.year;
      for (const w of this.wars) if (w.active) { w.att = w.att.filter(id => id !== f.id); w.def = w.def.filter(id => id !== f.id); }
      for (const ch of this.living) { const c = this.chars[ch]; if (c.court === f.id) c.court = -1; }
      for (const o of this.factions) if (o.overlord === f.id) o.overlord = -1;
      const ruler = this.chars[f.ruler];
      if (ruler && ruler.rulerOf === f.id && ruler.reignEnd == null) ruler.reignEnd = this.year;
      if (f.merged != null) { this.log(1, 'politica', [this.art(f, true), this.rf(f), ' se integra en ', this.rf(this.factions[f.merged]), '.']); return; }
      const big = f.peakCities >= 4 || GOV[f.gov].rank >= 3;
      const tiny = f.peakCities <= 2 && this.year - f.founded < 60;
      this.log(big ? 3 : tiny ? 1 : 2, 'politica', [this.art(f, true), this.rf(f), big ? ` desaparece de la historia tras ${this.year - f.founded} años.` : ' desaparece.']);
    }

    revolt(c) {
      const r = this.rng;
      const old = this.factions[c.faction];
      const group = [c];
      c.lastRevolt = this.year;
      for (const o of this.citiesNear(c, 10)) if (o.faction === old.id && o.id !== old.capital && o.stability < 0.5 && o.culture === c.culture && group.length < 6) group.push(o);
      const cul = this.cultures[c.culture], rel = this.religions[c.religion];
      const nf = this.newFaction({ culture: cul, religion: rel, baseName: c.name, era: old.era, tp: old.tp * 0.9, parent: old.id });
      const house = this.newHouse(nf, cul, null);
      const leader = this.newChar({ f: nf, house, female: r.chance(this.femaleChance(cul)), born: this.year - r.int(25, 45), culture: cul, court: nf.id, traits: [r.pick(['ambicioso', 'carismatico', 'valiente'])] });
      house.founder = leader.id;
      for (const g of group) { g.lastRevolt = this.year; g.faction = nf.id; g.owners.push(nf.id); g.stability = 0.7; g.conquered = this.year - 30; }
      nf.capital = c.id; nf.cities = group.map(g => g.id); nf.pop = group.reduce((s, g) => s + g.pop, 0);
      nf.gov = group.length >= 5 && nf.era >= 2 ? 'reino' : nf.era >= 3 ? 'principado' : nf.era >= 1 ? 'jefatura' : 'tribu';
      this.renameFaction(nf);
      leader.how = 'rebelion';
      leader.deeds.push(`Encabezó la rebelión de ${c.name} contra ${old.name} (año ${this.year}).`);
      this.setRuler(nf, leader, true);
      this.addFamily(nf, leader);
      this.markCityOwnershipChanged();
      const why = [];
      if (c.culture !== old.culture) why.push(`sus habitantes eran ${this.cultures[c.culture].name} y no compartían la cultura de sus señores`);
      if (c.religion !== old.religion) why.push(`profesaban ${this.relArt(rel)}${rel.name}, distinta de la fe oficial`);
      if (this.year - c.conquered < 60) why.push('la conquista aún era reciente');
      const capC = this.cities[old.capital]; if (capC && Math.hypot(c.x - capC.x, c.y - capC.y) > 25) why.push('la capital quedaba muy lejos');
      if (old.wars > 0) why.push('las guerras agotaban al pueblo');
      if (old.excom > this.year) why.push('su soberano estaba excomulgado');
      this.log(3, 'politica', [this.rc(c), group.length > 1 ? ` y ${group.length - 1} ciudades más se rebelan` : ' se rebela', ' contra ', this.rf(old), '. ', this.rp(leader), ' proclama ', this.art(nf), this.rf(nf), '.'],
        why.length ? 'La estabilidad se hundió porque ' + why.join(', ') + '.' : 'El descontento acumulado estalló en rebelión.');
      if (old.mil > nf.mil * 0.8) this.startWar([old], [nf], 'independencia');
    }

    vassalStep(f) {
      const o = this.factions[f.overlord];
      if (!o || !o.alive) { f.overlord = -1; return; }
      const rl = this.getRel(f.id, o.id);
      const r = this.rng;
      if (rl.op < -15 && f.mil > o.mil * 0.5 && r.chance(0.03)) {
        f.overlord = -1;
        this.log(3, 'politica', [this.rf(f), ' rompe su vasallaje con ', this.rf(o), '.']);
        this.startWar([f], [o], 'vasallo');
      } else if (f.culture === o.culture && rl.op > 40 && r.chance(0.006)) {
        this.log(3, 'politica', [this.rf(o), ' integra pacíficamente a su vasallo, ', this.art(f), this.rf(f), '.']);
        for (const id of f.cities.slice()) this.transferCity(this.cities[id], o, true);
      }
    }

    // ───────────────────────── personajes y dinastías
    updateCharacters() {
      const r = this.rng, y = this.year;
      const dying = [];
      this.living = this.living.filter(id => {
        const ch = this.chars[id];
        if (ch.died != null) return false;
        const age = y - ch.born;
        let p = age < 5 ? 0.02 : age < 16 ? 0.005 : age < 45 ? 0.009 : 0.009 * Math.exp((age - 45) / 9);
        for (const k of ch.traits) if (TR[k].health) p *= TR[k].health;
        if (age > 105) p = 1;
        if (r.chance(p)) { dying.push(ch); ch.dying = true; }
        return true;
      });
      // primero se marcan todas las muertes del año, luego se resuelven (la sucesión necesita la lista completa)
      for (const ch of dying) { ch.died = y; ch.cause = 'natural'; }
      for (const ch of dying) { ch.died = null; delete ch.dying; this.kill(ch, 'natural'); }
      this.living = this.living.filter(id => this.chars[id].died == null);
      // cortes
      const courts = new Map();
      for (const id of this.living) {
        const ch = this.chars[id];
        if (ch.court < 0) continue;
        let a = courts.get(ch.court); if (!a) { a = []; courts.set(ch.court, a); } a.push(ch);
      }
      for (const f of this.factions) {
        if (!f.alive) continue;
        let ruler = this.chars[f.ruler];
        if (!ruler || ruler.died != null) { this.succession(f, ruler); ruler = this.chars[f.ruler]; }
        if (this.isElective(f) && y >= f.termEnd) this.electLeader(f);
        const celibate = GOV[f.gov].celibate;
        const members = courts.get(f.id) || [];
        let houseSize = 0; for (const m of members) if (m.house === f.house) houseSize++;
        for (const m of members) {
          if (m.died != null) continue;
          const age = y - m.born;
          if (celibate || f.house < 0) continue;
          if (m.house === f.house && m.spouse < 0 && age >= 17 && age <= 50 && r.chance(0.18)) this.arrangeMarriage(m, f);
          if (m.house === f.house && m.spouse >= 0 && (m.id === f.ruler || m.id === f.heir || m.father === f.ruler || m.mother === f.ruler)) {
            const sp = this.chars[m.spouse];
            if (!sp || sp.died != null) continue;
            const wife = m.female ? m : sp, husband = m.female ? sp : m;
            const wa = y - wife.born;
            if (wa > 44 || y < this.biologicalBirthWindow(husband, wife).first) continue;
            const nk = m.children.length;
            let p = 0.26 * (nk < 3 ? 1 : nk < 6 ? 0.45 : 0.08);
            if (has(m.traits, 'fertil') || has(sp.traits, 'fertil')) p *= 1.5;
            if (houseSize > 25) p *= 0.3;
            if (r.chance(p)) {
              const cul = this.cultures[f.culture];
              this.newChar({ f, house: this.houses[m.house], female: r.chance(0.5), born: y, culture: cul, court: f.id, father: husband, mother: wife });
              houseSize++;
            }
          }
        }
        const heir = this.findHeir(f, this.chars[f.ruler]);
        f.heir = heir ? heir.id : -1;
      }
    }

    kill(ch, cause) {
      if (ch.died != null) return;
      ch.died = this.year; ch.cause = cause;
      this.onDeath(ch);
      if (ch.spouse >= 0) { const sp = this.chars[ch.spouse]; if (sp?.spouse === ch.id) sp.spouse = -1; }
      ch.spouse = -1;
      const f = ch.rulerOf >= 0 ? this.factions[ch.rulerOf] : null;
      if (f && f.alive && f.ruler === ch.id) {
        ch.reignEnd = this.year;
        this.giveEpithet(ch);
        const yrs = this.year - ch.reignStart;
        const how = { natural: 'muere', batalla: 'cae en batalla', asesinato: 'es asesinado', plaga: 'muere de la plaga', ejecutado: 'es ejecutado', duelo: 'muere en duelo', partida: 'parte para no volver' }[cause] || 'muere';
        const howF = ch.female ? how.replace('asesinado', 'asesinada').replace('ejecutado', 'ejecutada') : how;
        const minor = f.cities.length < 6 && GOV[f.gov].rank < 4;
        this.log((this.isElective(f) && cause === 'natural') || (minor && cause === 'natural') ? 1 : 2, 'dinastia', [`${this.titleOf(ch)} `, this.rp(ch), ` ${howF} a los ${this.age(ch)} años, tras ${yrs} años de reinado.`]);
        this.houses[ch.house] && (this.houses[ch.house].prestige += yrs * 0.3);
        this.onReignEnd(f, ch);
        this.succession(f, ch);
      }
      if (this.finalFoundations) this.resolveSecondarySuccessions(ch, f);
    }

    giveEpithet(ch) {
      if (ch.epithet) return;
      const r = this.rng, E = PX.EPITHETS, g = ch.female ? 1 : 0;
      const yrs = this.year - ch.reignStart;
      let k = null;
      if (ch.conq >= 4) k = 'conquistador';
      else if (yrs >= 45) k = 'longevo';
      else if (yrs <= 1) k = 'breve';
      else if (r.chance(0.55)) { const t = ch.traits.filter(t => E[t]); if (t.length) k = r.pick(t); }
      else if (ch.conq >= 2 && r.chance(0.5)) k = 'grande';
      if (k) ch.epithet = E[k][g];
    }

    arrangeMarriage(m, f) {
      const r = this.rng, y = this.year;
      const wantFemale = !m.female;
      const age = y - m.born;
      if (r.chance(0.35)) {
        const cands = [];
        for (const nid of f.neighbors) {
          const nf = this.factions[nid];
          if (!nf.alive) continue;
          const rl = this.getRel(f.id, nid);
          if (rl.st === 'guerra' || rl.op < -20) continue;
          for (const id of this.living) {
            const c = this.chars[id];
            if (c.court !== nid || c.spouse >= 0 || c.female !== wantFemale || c.id === nf.ruler || c.id === nf.heir || c.house !== nf.house) continue;
            const a = y - c.born; if (a < 16 || Math.abs(a - age) > 15) continue;
            cands.push({ c, nf, rl });
          }
        }
        if (cands.length) {
          const { c, nf, rl } = r.pick(cands);
          c.court = f.id;
          this.marry(m, c);
          rl.op = Math.min(100, rl.op + 25); rl.mar = (rl.mar || 0) + 20;
          this.log(m.id === f.ruler || m.id === f.heir ? 2 : 1, 'dinastia', ['Alianza matrimonial: ', this.rp(m), ' (', this.rf(f), ') se casa con ', this.rp(c), ' (', this.rf(nf), ').']);
          if (rl.st === 'paz' && rl.op > 40 && r.chance(0.3)) this.makeAlliance(f, nf);
          return;
        }
      }
      let house = null;
      if (f.nobles.length && r.chance(0.8)) house = this.houses[r.pick(f.nobles)];
      if (!house) house = this.newHouse(f, this.cultures[f.culture], null, true);
      const sp = this.newChar({ f, house, female: wantFemale, born: y - clamp(age + r.int(-6, 4), 16, 60), culture: this.cultures[f.culture], court: f.id });
      this.marry(m, sp);
      if (m.id === f.ruler) this.log(1, 'dinastia', [this.rp(m), ' contrae matrimonio con ', this.rp(sp), ' de la ', this.rh(house), '.']);
    }

    findHeir(f, ruler) {
      if (this.isElective(f) || !ruler || f.house < 0) return null;
      const law = this.cultures[f.culture].law;
      const all = [];
      for (const id of this.living) {
        const c = this.chars[id];
        if (c.died != null || c.id === ruler.id || c.court !== f.id || c.house !== f.house) continue;
        all.push(c);
      }
      if (!all.length) return null;
      const y = this.year;
      const byLaw = arr => {
        const a = arr.slice();
        if (law === 'primo_m') a.sort((p, q) => (p.female - q.female) || (p.born - q.born));
        else if (law === 'primo_f') a.sort((p, q) => (q.female - p.female) || (p.born - q.born));
        else if (law === 'electiva') a.sort((p, q) => this.ability(q, y) - this.ability(p, y));
        else a.sort((p, q) => p.born - q.born);
        return a[0];
      };
      if (law === 'antiguedad' || law === 'electiva') {
        const adults = all.filter(c => y - c.born >= 16);
        return byLaw(adults.length ? adults : all);
      }
      const kids = all.filter(c => c.father === ruler.id || c.mother === ruler.id);
      if (kids.length) return byLaw(kids);
      const sib = all.filter(c => (c.father >= 0 && c.father === ruler.father) || (c.mother >= 0 && c.mother === ruler.mother));
      if (sib.length) return byLaw(sib);
      const grandkids = all.filter(c => { const p = this.chars[c.father] || this.chars[c.mother]; return p && (p.father === ruler.id || p.mother === ruler.id); });
      if (grandkids.length) return byLaw(grandkids);
      return byLaw(all);
    }
    ability(c, y) { return c.mar + c.dip + c.ste + c.lea + (y - c.born < 16 ? -100 : 0); }

    succession(f, dead) {
      if (!f.alive) return;
      const r = this.rng;
      if (this.isElective(f)) { this.electLeader(f); return; }
      const heir = dead ? this.findHeir(f, dead) : null;
      if (!heir) {
        const oldHouse = this.houses[f.house];
        const rel = this.religions[f.religion];
        // sin heredero: el clero puede tomar el poder en reinos muy devotos
        if (f.era >= 2 && f.gov !== 'imperio' && f.cities.length <= 10 && !rel.folk && has(rel.tenets, 'sacerdocio') && (!dead || has(dead.traits, 'piadoso') || has(dead.traits, 'zelote')) && r.chance(0.15)) {
          const oldName = f.name, oldArt = this.art(f);
          f.gov = 'teocracia'; this.renameFaction(f); f.govHist.push({ y: this.year, g: 'teocracia' });
          this.log(3, 'politica', ['Extinguida la línea de la ', oldHouse ? this.rh(oldHouse) : 'dinastía', ', el clero de ', this.relArt(rel), this.rr(rel), ' asume el poder: ', oldArt, { k: 'f', id: f.id, n: oldName }, ' se convierte en ', this.art(f), this.rf(f), '.'], 'Sin heredero legítimo, los sacerdotes eran la única autoridad respetada por todos.');
          this.electLeader(f);
          return;
        }
        if (f.era >= 4 && f.cities.length >= 3 && (has(this.cultures[f.culture].traditions, 'consejo') || r.chance(0.3))) {
          const oldName = f.name, oldArt = this.art(f);
          const merc = (f.income > 20 && r.chance(0.4)) || (has(this.cultures[f.culture].traditions, 'mercaderes') && r.chance(0.6));
          f.gov = merc ? 'mercante' : 'republica'; this.renameFaction(f); f.govHist.push({ y: this.year, g: f.gov });
          this.log(3, 'politica', ['Extinguida la línea real de la ', oldHouse ? this.rh(oldHouse) : 'dinastía', ', ', oldArt, { k: 'f', id: f.id, n: oldName }, ' se transforma en ', this.art(f), this.rf(f), '.'], merc ? 'Las grandes familias de mercaderes, enriquecidas por el comercio, se repartieron el poder.' : 'Sin rey, las asambleas de ciudadanos tomaron las riendas del Estado.');
          this.electLeader(f);
          return;
        }
        let house = null;
        if (f.nobles.length && r.chance(0.7)) house = this.houses[r.pick(f.nobles)];
        if (!house) house = this.newHouse(f, this.cultures[f.culture], null, true);
        house.noble = false;
        const nu = this.newChar({ f, house, female: r.chance(this.femaleChance(this.cultures[f.culture])), born: this.year - r.int(22, 50), culture: this.cultures[f.culture], court: f.id, traits: [r.pick(['ambicioso', 'carismatico', 'estratega', 'cruel'])] });
        if (house.founder < 0) house.founder = nu.id;
        nu.how = 'usurpacion'; nu.pred = dead ? dead.id : -1;
        if (dead && oldHouse) this.log(3, 'dinastia', ['La ', this.rh(oldHouse), ' se extingue en el trono de ', this.rf(f), '. ', this.rp(nu), ' de la ', this.rh(house), ' toma el poder.']);
        this.setRuler(f, nu);
        this.addFamily(f, nu);
        return;
      }
      // ¿guerra civil por la sucesión?
      if (f.cities.length >= 8) {
        const y = this.year;
        const rivals = [];
        for (const id of this.living) {
          const c = this.chars[id];
          if (c.died != null || c.id === heir.id || c.court !== f.id || c.house !== f.house || y - c.born < 18) continue;
          if (c.father === dead.id || c.mother === dead.id || c.father === dead.father) rivals.push(c);
        }
        if (rivals.length) {
          const cl = rivals.sort((a, b) => this.ability(b, y) - this.ability(a, y))[0];
          let p = 0.04 + (has(cl.traits, 'ambicioso') ? 0.12 : 0) + (this.cultures[f.culture].law === 'electiva' ? 0.05 : 0) - (has(heir.traits, 'carismatico') ? 0.04 : 0) + (y - heir.born < 16 ? 0.1 : 0);
          if (this.year - (f.lastCivil || -999) < 80) p *= 0.3;
          heir.how = 'herencia'; heir.pred = dead.id;
          this.setRuler(f, heir);
          if (r.chance(p * 0.6)) this.civilWar(f, heir, cl);
          return;
        }
      }
      heir.how = 'herencia'; heir.pred = dead ? dead.id : -1;
      this.setRuler(f, heir);
    }

    // da cónyuge e hijos a un gobernante recién llegado, para que su dinastía pueda continuar
    addFamily(f, ch) {
      const r = this.rng, cul = this.cultures[f.culture];
      const age = this.year - ch.born;
      if (ch.spouse < 0 && age >= 18) {
        let house = f.nobles.length && r.chance(0.6) ? this.houses[r.pick(f.nobles)] : this.newHouse(f, cul, null, true);
        const sp = this.newChar({ f, house, female: !ch.female, born: this.year - clamp(age + r.int(-8, 3), 17, 60), culture: cul, court: f.id });
        this.marry(ch, sp);
      }
      const sp = this.chars[ch.spouse];
      if (!sp) return;
      const father = ch.female ? sp : ch, mother = ch.female ? ch : sp;
      const birth = this.biologicalBirthWindow(father, mother);
      if (birth.first > birth.last) return;
      const maxKids = Math.min(3, Math.floor((age - 18) / 4));
      for (let k = r.int(0, Math.max(0, maxKids)); k > 0; k--) {
        const female = r.chance(0.5), born = this.year - r.int(0, Math.max(0, age - 19));
        this.newChar({ f, house: this.houses[ch.house], female, born: clamp(born, birth.first, birth.last), culture: cul, court: f.id, father, mother });
      }
    }

    setRuler(f, ch, quiet) {
      const prev = f.ruler >= 0 ? this.chars[f.ruler] : null;
      if (prev && prev.reignEnd == null && prev !== ch) prev.reignEnd = this.year;
      f.ruler = ch.id; ch.court = f.id; ch.faction = f.id; ch.rulerOf = f.id; ch.govAt = f.gov;
      const houseChanged = f.house !== ch.house;
      f.house = ch.house;
      if (f.gov !== 'republica' && f.gov !== 'mercante' && f.gov !== 'confederacion') { const cnt = (f.regnal[ch.name] || 0) + 1; f.regnal[ch.name] = cnt; ch.regnal = cnt; }
      ch.reignStart = this.year; ch.reignEnd = null;
      f.rulers.push(ch.id);
      const h = this.houses[ch.house];
      if (h) { h.rulers++; h.prestige += 5; if (!has(h.realms, f.id)) h.realms.push(f.id); if (houseChanged) h.noble = false; }
      f.heir = -1;
      if (!ch.how) ch.how = this.year <= 1 ? 'fundador' : 'herencia';
      if (ch.pred == null && prev && prev !== ch) ch.pred = prev.id;
      ch.govAt = f.gov;
      if (!quiet) {
        const age = this.year - ch.born;
        const event = this.log(f.cities.length >= 6 || GOV[f.gov].rank >= 4 || age < 16 ? 2 : 1, 'dinastia', [this.rp(ch), age < 16 ? ` (de solo ${age} años)` : '', ` es ${this.isElective(f) ? 'elegid' : 'coronad'}${ch.female ? 'a' : 'o'} ${this.titleOf(ch)} de `, this.art(f), this.rf(f), '.']);
        this.historyCoronation?.(event, f, ch, prev);
      }
      if (this.year > 1) this.onCrown(f, ch);
    }

    electLeader(f) {
      const r = this.rng;
      const prev = this.chars[f.ruler];
      if (prev && prev.died == null && prev.reignEnd == null) prev.reignEnd = this.year;
      const cul = this.cultures[f.culture];
      if (f.gov === 'teocracia') {
        // cónclave: los sacerdotes eligen a uno de los suyos, de por vida
        const rel = this.religions[f.religion];
        const ch = this.newChar({ f, female: r.chance(has(cul.traditions, 'matriarcado') ? 0.6 : 0.12), born: this.year - r.int(45, 70), culture: cul, court: f.id, traits: [r.pick(['piadoso', 'piadoso', 'zelote', 'sabio', 'ambicioso'])], boost: 'lea' });
        ch.role = 'Sacerdote'; ch.how = 'conclave'; ch.pred = prev ? prev.id : -1;
        f.termEnd = 1e9; f.house = -1;
        this.setRuler(f, ch, true);
        ch.deeds.push(`Elegido por el cónclave de ${rel.name} (año ${this.year}).`);
        this.log(1, 'religion', ['El cónclave de ', this.relArt(rel), this.rr(rel), ' elige a ', this.rp(ch), ` como ${this.titleOf(ch)} de `, this.art(f), this.rf(f), '.']);
        return;
      }
      let house = null;
      if (f.nobles.length && r.chance(0.75)) house = this.houses[r.pick(f.nobles)];
      if (!house) house = this.newHouse(f, cul, null, true);
      const ch = this.newChar({ f, house, female: r.chance(f.era >= 7 ? 0.35 : 0.15), born: this.year - r.int(35, 65), culture: cul, court: f.id, traits: f.gov === 'mercante' ? ['codicioso'] : [] });
      if (house.founder < 0) house.founder = ch.id;
      ch.how = 'eleccion'; ch.pred = prev ? prev.id : -1;
      f.termEnd = f.gov === 'republica' ? this.year + r.int(4, 10) : 1e9;
      this.setRuler(f, ch, true);
      this.log(1, 'politica', [this.rp(ch), ' de la ', this.rh(house), ` es elegid${ch.female ? 'a' : 'o'} ${this.titleOf(ch)} de `, this.art(f), this.rf(f), '.']);
    }

    civilWar(f, heir, cl) {
      const capC = this.cities[f.capital] || this.cities[f.cities.find(id => this.cities[id].alive && this.cities[id].faction === f.id)];
      if (!capC) return;
      const cities = f.cities.map(id => this.cities[id]).filter(c => c.id !== f.capital)
        .sort((a, b) => Math.hypot(b.x - capC.x, b.y - capC.y) - Math.hypot(a.x - capC.x, a.y - capC.y));
      const take = cities.slice(0, Math.max(2, Math.round(cities.length * 0.4)));
      if (!take.length) return;
      const seat = take.reduce((a, b) => (b.pop > a.pop ? b : a));
      const nf = this.newFaction({ culture: this.cultures[f.culture], religion: this.religions[f.religion], baseName: seat.name, era: f.era, tp: f.tp, parent: f.id });
      nf.gov = GOV[f.gov].rank >= 4 ? 'reino' : GOV[f.gov].elective ? 'principado' : f.gov; this.renameFaction(nf);
      cl.how = 'usurpacion';
      for (const c of take) { c.faction = nf.id; c.owners.push(nf.id); c.conquered = this.year - 30; }
      nf.capital = seat.id; nf.cities = take.map(c => c.id); nf.pop = take.reduce((s, c) => s + c.pop, 0);
      this.setRuler(nf, cl, true);
      this.markCityOwnershipChanged();
      this.log(3, 'guerra', [this.rp(cl), ' no acepta la coronación de ', this.rp(heir), ' y se alza con ', String(take.length), ' ciudades: nace ', this.art(nf), this.rf(nf), '.']);
      f.lastCivil = this.year;
      this.startWar([f], [nf], 'civil', { cause: { k: 'civil', why: `A la muerte de su predecesor, ${cl.name} se consideraba con más derecho al trono que ${heir.name}${this.age(heir) < 16 ? ', un niño de ' + this.age(heir) + ' años' : ''}, y una parte de la nobleza le apoyó.` } });
    }

    // ───────────────────────── religión
    updateReligion() {
      const r = this.rng, y = this.year;
      for (const rel of this.religions) { rel.followers = 0; rel.cities = 0; }
      for (const c of this.cities) if (c.alive) { const rel = this.religions[c.religion]; rel.followers += c.pop; rel.cities++; }
      for (const c of this.cities) {
        if (!c.alive || !r.chance(0.04)) continue;
        const f = this.factions[c.faction];
        const opts = new Map();
        const add = (rid, w) => opts.set(rid, (opts.get(rid) || 0) + w);
        const cur = this.religions[c.religion];
        add(c.religion, Math.sqrt(c.pop) * 1.6 * (has(cur.tenets, 'sacerdocio') ? 1.4 : 1) * this.faithMul(c));
        add(f.religion, (Math.sqrt(c.pop) * 0.7 + 4) * (f.gov === 'teocracia' ? 2.2 : 1));
        for (const o of this.citiesNear(c, 12)) {
          const rr = this.religions[o.religion];
          let wgt = Math.sqrt(o.pop) * 0.5;
          if (has(rr.tenets, 'proselitismo')) wgt *= 2;
          if (rr.folk) wgt *= 0.5;
          if (this.factions[o.faction].gov === 'teocracia' && o.religion === this.factions[o.faction].religion) wgt *= 2.5;
          add(o.religion, wgt);
        }
        const keys = [...opts.keys()];
        const pick = r.weighted(keys, k => opts.get(k));
        if (pick != null && pick !== c.religion && r.chance(0.5)) {
          c.religion = pick;
          if (c.level >= 3) this.log(1, 'religion', [this.rc(c), ' se convierte a ', this.relArt(this.religions[pick]), this.rr(this.religions[pick]), '.']);
        }
      }
      let aliveRel = 0; for (const rel of this.religions) if (rel.alive) aliveRel++;
      for (const f of this.factions) {
        if (!f.alive) continue;
        if ((y + f.id) % 10 === 0) {
          const cnt = new Map(); let tot = 0;
          for (const id of f.cities) { const c = this.cities[id]; cnt.set(c.religion, (cnt.get(c.religion) || 0) + c.pop); tot += c.pop; }
          let best = f.religion, bv = 0; for (const [k, v] of cnt) if (v > bv) { bv = v; best = k; }
          if (best !== f.religion && bv / tot > 0.6 && r.chance(0.35)) {
            f.religion = best;
            this.log(2, 'religion', [this.rf(f), ' adopta ', this.relArt(this.religions[best]), this.rr(this.religions[best]), ' como religión oficial.']);
          }
        }
        if (f.era >= 1 && aliveRel < 14 && r.chance(0.0011 * f.era * Math.min(3, f.cities.length / 3))) { this.foundReligion(f, null); aliveRel++; }
      }
      for (const rel of this.religions) {
        if (!rel.alive) continue;
        if (!rel.folk && rel.cities >= 10 && aliveRel < 16 && r.chance(0.0007)) {
          const cs = this.cities.filter(c => c.alive && c.religion === rel.id);
          const c = r.pick(cs); this.foundReligion(this.factions[c.faction], rel, c); aliveRel++;
        }
        if (rel.cities === 0 && y - rel.founded > 2) {
          rel.alive = false; rel.died = y;
          this.log(rel.folk ? 1 : 2, 'religion', [this.relArt(rel, true), this.rr(rel), ' se extingue: ya nadie la profesa.']);
        }
      }
    }

    foundReligion(f, parent, city) {
      const r = this.rng;
      if (!city) { const cities = f.cities.map(id => this.cities[id]); city = r.weighted(cities, c => c.pop); }
      if (!city) return;
      const cul = this.cultures[city.culture];
      const prophet = this.newChar({ f, female: r.chance(0.3), born: this.year - r.int(25, 45), culture: cul, role: parent ? 'Reformador' : 'Profeta', traits: [r.chance(0.3) ? 'zelote' : 'piadoso', 'carismatico'], boost: 'lea', city });
      const rel = this.newReligion({ culture: cul, founder: prophet, city, parent });
      city.religion = rel.id;
      prophet.deeds.push(`Fundó la ${rel.name} en ${city.name} (año ${this.year}).`);
      const ruler = this.chars[f.ruler];
      const adopt = city.faction === f.id && r.chance(0.3 + (ruler && has(ruler.traits, 'piadoso') ? 0.3 : 0));
      if (adopt) f.religion = rel.id;
      if (city.faction === f.id && city.id !== f.capital && f.era >= 2 && !adopt && r.chance(0.04)) {
        this.log(3, 'religion', ['En ', this.rc(city), ', ', prophet.female ? 'la profetisa ' : 'el profeta ', this.rp(prophet), ' predica una nueva fe: ', this.relArt(rel), this.rr(rel), '.']);
        this.foundTheocracy(city, prophet, rel, `Los seguidores de ${prophet.name} se negaron a obedecer a un rey que no compartía su fe y proclamaron a su profeta señor de la ciudad.`);
        return;
      }
      if (parent) this.log(3, 'religion', ['Cisma en ', this.rc(city), ': ', this.rp(prophet), ' rompe con ', this.relArt(parent), this.rr(parent), ' y funda ', this.relArt(rel), this.rr(rel), adopt ? ', que el reino adopta como oficial.' : '.']);
      else this.log(3, 'religion', ['En ', this.rc(city), ', ', prophet.female ? 'la profetisa ' : 'el profeta ', this.rp(prophet), ' predica una nueva fe: ', this.relArt(rel), this.rr(rel), adopt ? ['. ', this.art(f, true), this.rf(f), ' la adopta como religión oficial.'] : '.']);
    }

    // ───────────────────────── cultura
    updateCulture() {
      const r = this.rng, y = this.year;
      for (const u of this.cultures) { u.pop = 0; u.cities = 0; }
      for (const c of this.cities) {
        if (!c.alive) continue;
        const f = this.factions[c.faction];
        const cur = this.cultures[c.culture];
        if (c.culture !== f.culture) {
          const p = has(cur.traditions, 'tatuajes') ? 0.0008 : 0.004;
          if (r.chance(p)) {
            c.culture = f.culture; c.cultureSince = y;
            if (c.level >= 3) this.log(1, 'cultura', ['La población de ', this.rc(c), ' adopta la cultura ', this.ru(this.cultures[f.culture]), '.']);
          }
        } else if (y - c.cultureSince > 300 && r.chance(0.0004)) {
          const cap = this.cities[f.capital];
          const dcap = cap ? Math.hypot(c.x - cap.x, c.y - cap.y) : 0;
          if (dcap > 12 || r.chance(0.2)) {
            const nu = this.newCulture(cur, c);
            const moved = [c];
            for (const o of this.citiesNear(c, 9)) if (o.culture === cur.id && o.faction === c.faction) moved.push(o);
            for (const o of moved) { o.culture = nu.id; o.cultureSince = y; }
            if (moved.some(o => o.id === f.capital)) f.culture = nu.id;
            this.log(2, 'cultura', ['En torno a ', this.rc(c), ', los ', this.ru(cur), ' desarrollan una identidad propia: nace la cultura ', this.ru(nu), '.']);
          }
        }
      }
      for (const c of this.cities) if (c.alive) { const u = this.cultures[c.culture]; u.pop += c.pop; u.cities++; }
      for (const u of this.cultures) if (u.alive && u.cities === 0 && y - u.founded > 2) {
        u.alive = false; u.died = y;
        this.log(1, 'cultura', ['La cultura ', this.ru(u), ' desaparece, absorbida por sus vecinos.']);
      }
      for (const f of this.factions) {
        if (!f.alive || (y + f.id) % 25) continue;
        const cnt = new Map(); let tot = 0;
        for (const id of f.cities) { const c = this.cities[id]; cnt.set(c.culture, (cnt.get(c.culture) || 0) + c.pop); tot += c.pop; }
        let best = f.culture, bv = 0; for (const [k, v] of cnt) if (v > bv) { bv = v; best = k; }
        if (best !== f.culture && bv / tot > 0.65) {
          f.culture = best;
          this.log(2, 'cultura', ['La corte de ', this.rf(f), ' adopta las costumbres ', this.ru(this.cultures[best]), '.']);
        }
      }
    }

    // ───────────────────────── diplomacia
    relKey(a, b) { return a < b ? a * 100000 + b : b * 100000 + a; }
    getRel(a, b) {
      const k = this.relKey(a, b);
      let rl = this.rels.get(k);
      if (!rl) { rl = { op: 0, st: 'paz', truce: 0, grief: 0, mar: 0, since: this.year }; this.rels.set(k, rl); }
      return rl;
    }
    peekRel(a, b) { return this.rels.get(this.relKey(a, b)); }

    updateNeighbors() {
      const sets = new Map();
      for (const f of this.factions) if (f.alive) sets.set(f.id, new Set());
      for (const c of this.cities) {
        if (!c.alive) continue;
        const f = this.factions[c.faction];
        const sea = c.coastal ? Math.min(ERAS[f.era].sea, 90) : 0;
        const R = Math.max(22, sea);
        for (const o of this.citiesNear(c, R)) {
          if (o.faction === c.faction) continue;
          const d = Math.hypot(o.x - c.x, o.y - c.y);
          if ((o.land === c.land && d <= 22) || (c.coastal && o.coastal && d <= sea + 3)) {
            sets.get(f.id).add(o.faction);
            const s2 = sets.get(o.faction); if (s2) s2.add(f.id);
          }
        }
      }
      for (const T of this.factions) {
        if (!T.alive || T.gov !== 'teocracia') continue;
        for (const f of this.factions) if (f.alive && f !== T && f.religion === T.religion) { sets.get(T.id).add(f.id); sets.get(f.id).add(T.id); }
      }
      for (const f of this.factions) {
        if (!f.alive) continue;
        const s = sets.get(f.id);
        if (f.overlord >= 0) s.add(f.overlord);
        f.neighbors = [...s].filter(id => this.factions[id].alive);
      }
    }

    updateDiplomacy() {
      const r = this.rng, y = this.year;
      for (const f of this.factions) {
        if (!f.alive) continue;
        for (const nid of f.neighbors) {
          if (nid < f.id) continue;
          const g = this.factions[nid];
          if (!g.alive) continue;
          const rl = this.getRel(f.id, g.id);
          let t = 0;
          if (f.culture === g.culture) t += 15;
          else if (this.cultures[f.culture].parent === g.culture || this.cultures[g.culture].parent === f.culture) t += 6;
          const rf = this.religions[f.religion], rg = this.religions[g.religion];
          if (f.religion === g.religion) t += 20;
          else {
            t -= 10;
            if (has(rf.tenets, 'guerra_santa') || has(rg.tenets, 'guerra_santa')) t -= 15;
            if (has(rf.tenets, 'tolerancia') || has(rg.tenets, 'tolerancia')) t += 8;
          }
          for (const fac of [f, g]) {
            const ru = this.chars[fac.ruler];
            if (ru) { if (has(ru.traits, 'diplomatico')) t += 10; if (has(ru.traits, 'paranoico')) t -= 10; if (has(ru.traits, 'cruel')) t -= 5; if (has(ru.traits, 'ambicioso')) t -= 5; t += (ru.dip - 8) * 0.8; }
            if (has(this.cultures[fac.culture].traditions, 'hospitalidad')) t += 8;
          }
          t += this.ideoRel(f, g);
          if (rl.st === 'alianza') t += 25;
          if (rl.trade) { t += Math.min(18, rl.trade * 3); rl.trade = 0; }
          if ((f.gov === 'teocracia' || g.gov === 'teocracia') && f.religion === g.religion) t += 20;
          if (f.excom > y && g.religion === f.religion) t -= 15;
          if (g.excom > y && f.religion === g.religion) t -= 15;
          if (f.overlord === g.id || g.overlord === f.id) t += 10;
          rl.grief *= 0.97; rl.mar = (rl.mar || 0) * 0.98;
          t += rl.mar - rl.grief;
          rl.op = clamp(rl.op + (t - rl.op) * 0.06 + r.range(-2.5, 2.5), -100, 100);
          if (rl.st === 'paz') {
            if (y > rl.truce) {
              const pA = this.aggression(f, g, rl), pB = this.aggression(g, f, rl);
              if (this.national?.mode === 'active') {
                const off = (a, b, p) => this.strategyWarRoll(a, b, rl, p);
                const declare = (a, b, pick, p) => this.declareWar(a, b, { p: pick.trace?.after ?? p,
                  op: rl.op, truce: rl.truce, attack: a.mil, defense: b.mil, strategy: pick.trace });
                const first = off(f, g, pA);
                if (first.pass) declare(f, g, first, pA);
                else {
                  const second = off(g, f, pB);
                  if (second.pass) declare(g, f, second, pB);
                  else {
                    const alliance = this.strategyAllianceRoll(f, g, rl, 0.02);
                    if (alliance.pass) {
                      const event = this.makeAlliance(f, g);
                      this.strategyDecisionResult(alliance.trace, event ? 'executed' : 'rejected', event, event ? 'alianza firmada' : 'la relación dejó de estar en paz');
                      if (event && alliance.trace) this.historyRecord?.(event, { rule: 'makeAlliance', primary: [{ k: 'f', id: f.id }, { k: 'f', id: g.id }],
                        decision: { mode: 'probabilidad', strategy: { ...alliance.trace } }, effects: [{ name: 'alianza bilateral' }] });
                    }
                  }
                }
              } else if (r.chance(pA)) this.declareWar(f, g, { p: pA, op: rl.op, truce: rl.truce, attack: f.mil, defense: g.mil });
              else if (r.chance(pB)) this.declareWar(g, f, { p: pB, op: rl.op, truce: rl.truce, attack: g.mil, defense: f.mil });
              else if (rl.op > 45 && r.chance(0.02)) this.makeAlliance(f, g);
            }
          } else if (rl.st === 'alianza' && rl.op < 5 && r.chance(0.1)) {
            rl.st = 'paz';
            this.log(2, 'diplomacia', ['Se rompe la alianza entre ', this.rf(f), ' y ', this.rf(g), '.']);
          }
        }
      }
    }

    aggression(a, b, rl) {
      if (a.overlord >= 0 || a.overlord === b.id || b.overlord === a.id) return 0;
      if (a.religion === b.religion && (a.gov === 'teocracia' || b.gov === 'teocracia')) return 0;
      if (a.gov === 'teocracia' && !this.wars.length) return 0;
      let p = 0.0034;
      if (rl.op < 0) p *= 1 + -rl.op / 20; else p *= Math.max(0.08, 1 - rl.op / 40);
      let defMil = b.mil;
      for (const nid of b.neighbors) { const rr = this.peekRel(b.id, nid); if (rr && rr.st === 'alianza') defMil += this.factions[nid].mil * 0.5; }
      p *= clamp(a.mil / (defMil + 1) - 0.7, 0, 2.5);
      const ru = this.chars[a.ruler];
      if (ru) { let m = 1; for (const k of ru.traits) if (TR[k].war) m += TR[k].war; p *= Math.max(0.1, m); if (this.hasLegend(ru, 'conquistador')) p *= 1.5; }
      if (a.wars > 0) p *= 0.15;
      if (a.era === 0) p *= 0.5;
      const ca = this.cultures[a.culture];
      if (has(ca.traditions, 'guerreros') || has(ca.traditions, 'duelos')) p *= 1.4;
      p *= this.ethosWar(a, b);
      if (has(ca.traditions, 'pacifistas')) p *= 0.4;
      const ra = this.religions[a.religion];
      if (a.religion !== b.religion && has(ra.tenets, 'guerra_santa')) p *= 2;
      if (has(ra.tenets, 'pacifismo')) p *= 0.4;
      if (a.gov === 'horda') p *= 1.6;
      if (a.gov === 'mercante' || a.gov === 'republica') p *= 0.6;
      if (a.gov === 'teocracia') p *= 0.5;
      if (rl.trade) p *= 0.7;
      if (b.excom > this.year && a.religion === b.religion) p *= 2.5;
      return p;
    }

    makeAlliance(a, b) {
      const rl = this.getRel(a.id, b.id);
      if (rl.st !== 'paz') return;
      rl.st = 'alianza'; rl.since = this.year;
      return this.log(2, 'diplomacia', [this.rf(a), ' y ', this.rf(b), ' firman una alianza.']);
    }

    // ───────────────────────── guerra
    declareWar(a, b, observed) {
      const cb = this.casusBelli(a, b);
      return this.startWar([a], [b], cb.k === 'santa' || cb.k === 'cruzada' ? 'santa' : 'conquista', { target: cb.target, cause: cb, observed });
    }

    startWar(att, def, type, extra) {
      const r = this.rng; const A = att[0], D = def[0];
      extra = extra || {};
      let name;
      if (type === 'civil') name = 'Guerra Civil de ' + A.baseName;
      else if (type === 'independencia') name = 'Guerra de Independencia de ' + D.baseName;
      else if (type === 'vasallo') name = 'Rebelión de ' + A.baseName;
      else if (type === 'santa') { name = (extra.cause && extra.cause.k === 'cruzada' ? 'Cruzada de ' : 'Guerra Santa de ') + this.religions[A.religion].deity; if (this.wars.some(w => w.name === name)) name = (extra.cause && extra.cause.k === 'cruzada' ? 'Cruzada contra ' : 'Guerra Santa contra ') + (extra.target ? extra.target.name : D.baseName); }
      else if (extra.cause && extra.cause.k === 'reclamo') name = 'Guerra de Sucesión de ' + D.baseName;
      else if (extra.cause && extra.cause.k === 'riquezas' && extra.cause.res) name = 'Guerra ' + ({ oro: 'del Oro', plata: 'de la Plata', especias: 'de las Especias', seda: 'de la Seda', sal: 'de la Sal', incienso: 'del Incienso', gemas: 'de las Gemas', hierro: 'del Hierro', petroleo: 'del Petróleo', carbon: 'del Carbón', vino: 'del Vino', pieles: 'de las Pieles', purpura: 'de la Púrpura', caballos: 'de los Caballos', cobre: 'del Cobre', marmol: 'del Mármol' }[extra.cause.res] || 'de ' + extra.target.name);
      else name = extra.target ? 'Guerra de ' + extra.target.name : `Guerra ${A.baseName}-${D.baseName}`;
      if (extra.name) name = extra.name;
      for (const w of this.wars) if (w.name === name) { name += ' ' + roman(this.wars.filter(x => x.name.startsWith(name)).length + 1); break; }
      const cause = extra.cause || this.defaultCause(type, A, D);
      const war = { id: this.wars.length, name, type, att: att.map(f => f.id), def: def.map(f => f.id), start: this.year, end: null, active: true, score: 0, exA: 0, exD: 0, battles: 0, captured: 0, result: '',
        cause: cause.k, why: cause.why, events: [], deaths: 0, heroes: {}, leaders: [A.ruler, D.ruler], joined: [], winner: null, target: extra.target ? extra.target.id : -1 };
      const inWar = id => has(war.att, id) || has(war.def, id);
      if (type !== 'civil') {
        for (const f of this.factions) {
          if (!f.alive || inWar(f.id)) continue;
          let side = null;
          if (f.overlord === D.id) side = 'def';
          else if (f.overlord === A.id) side = 'att';
          else {
            const rd = this.peekRel(D.id, f.id), ra2 = this.peekRel(A.id, f.id);
            if (rd && rd.st === 'alianza' && !(ra2 && ra2.st === 'alianza') && r.chance(0.75)) side = 'def';
            else if (ra2 && ra2.st === 'alianza' && !(rd && rd.st === 'alianza') && r.chance(0.45)) side = 'att';
          }
          if (side) { war[side].push(f.id); war.joined.push({ f: f.id, side, why: f.overlord >= 0 ? 'vasallo' : 'alianza' }); }
        }
      }
      for (const a of war.att) for (const d of war.def) { const rl = this.getRel(a, d); rl.st = 'guerra'; rl.war = war.id; }
      this.wars.push(war);
      const allies = war.att.length + war.def.length > 2 ? ` (${war.att.length + war.def.length} reinos implicados)` : '';
      let e;
      if (type === 'civil' || type === 'independencia') e = this.log(3, 'guerra', ['Estalla la ', this.rw(war), ': ', this.rf(A), ' contra ', this.rf(D), '.'], cause.why);
      else if (type === 'vasallo') e = this.log(3, 'guerra', ['Comienza la ', this.rw(war), allies, '.'], cause.why);
      else e = this.log(3, 'guerra', [this.rf(A), type === 'santa' ? ' proclama una guerra santa contra ' : ' declara la guerra a ', this.rf(D), ': comienza la ', this.rw(war), allies, '.'], cause.why);
      this.historyWarOpen?.(e, war, extra, A, D);
      this.warEvent(war, e.parts);
      for (const j of war.joined) this.warEvent(war, [this.rf(this.factions[j.f]), j.side === 'att' ? ' se une al ataque' : ' acude en defensa de ' + (this.factions[j.side === 'att' ? A.id : D.id].name), j.why === 'vasallo' ? ' como vasallo.' : ', fiel a su alianza.']);
      return war;
    }
    warEvent(war, parts) { war.events.push({ y: this.year, parts: parts.flat() }); if (war.events.length > 60) war.events.splice(1, 1); }
    defaultCause(type, A, D) {
      const why = {
        civil: `La sucesión al trono de ${D.name} no fue aceptada por todos: un pretendiente rival se alzó en armas.`,
        independencia: `${D.name} se había rebelado contra ${A.name}, que no estaba dispuesto a perder esas tierras.`,
        vasallo: `${A.name} estaba harto de pagar tributo a ${D.name}.`,
        santa: `Los sacerdotes de ${A.name} predicaban que los infieles de ${D.name} debían ser sometidos.`,
      }[type] || `${A.name} codiciaba las tierras de ${D.name}.`;
      return { k: type, why };
    }

    sideOf(w, fid) { return has(w.att, fid) ? 'A' : has(w.def, fid) ? 'D' : null; }

    updateWars() {
      const r = this.rng, y = this.year;
      for (const war of this.wars) {
        if (!war.active) continue;
        war.att = war.att.filter(id => this.factions[id].alive);
        war.def = war.def.filter(id => this.factions[id].alive);
        if (!war.att.length) { this.endWar(war, 'D'); continue; }
        if (!war.def.length) { this.endWar(war, 'A'); continue; }
        const A = this.factions[war.att[0]], D = this.factions[war.def[0]];
        war.exA += 0.016; war.exD += 0.016;
        for (const side of ['att', 'def']) {
          for (const fid of war[side]) {
            const f = this.factions[fid];
            let active = 0; for (const a of this.armies) if (a.f === fid) active++;
            const maxA = 1 + (f.cities.length >= 10 ? 1 : 0) + (f.era >= 6 ? 1 : 0);
            if (active < maxA && r.chance(0.6)) this.launchArmy(f, war, side === 'att' ? war.def : war.att);
          }
        }
        const dur = y - war.start;
        if (dur >= 2) {
          let p = 0.006 + Math.max(war.exA, war.exD) * 0.035 + Math.abs(war.score) / 420;
          if (this.armies.some(x => x.war === war.id && x.siege)) p *= 0.5; // nadie firma la paz con un asedio a medias
          const ra = this.chars[A.ruler], rd = this.chars[D.ruler];
          if (ra && has(ra.traits, 'diplomatico')) p += 0.02;
          if (rd && has(rd.traits, 'diplomatico')) p += 0.02;
          if (this.humanAge && this.mediateWar(war, A, D)) continue;
          const peace = this.national?.mode === 'active' ? this.strategyPeaceRoll(war, A, D, p) : { pass: r.chance(p) };
          if (peace.pass) this.endWar(war, war.score > 25 ? 'A' : war.score < -25 ? 'D' : 'white', peace.trace);
        }
      }
    }

    reachable(f, o, t) {
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      if (o.land === t.land) return d;
      if (o.coastal && t.coastal && d <= ERAS[f.era].sea + 4) return d * 1.3 + 3;
      return -1;
    }

    launchArmy(f, war, enemyIds) {
      const r = this.rng;
      if (f.mil < 3) return;
      const own = f.cities.map(id => this.cities[id]).sort((a, b) => b.pop - a.pop).slice(0, 8);
      let best = null, bd = 1e9, bo = null;
      for (const eid of enemyIds) {
        const e = this.factions[eid];
        for (const cid of e.cities) {
          const t = this.cities[cid];
          if (this.armies.some(a => a.target === t.id && a.f === f.id)) continue;
          for (const o of own) {
            const d = this.reachable(f, o, t);
            if (d < 0) continue;
            const s = d + r.next() * 4 - (t.id === e.capital ? 3 : 0);
            if (s < bd) { bd = s; best = t; bo = o; }
          }
        }
      }
      if (!best) return;
      const sea = bo.land !== best.land;
      let track;
      if (sea) { track = this.seaTrack(bo, best.x, best.y); if (!track) return; }
      else track = this.pathBetween(bo.i, best.i, 'land', 12000) || this.lineTrack(bo.x, bo.y, best.x, best.y);
      const travel = Math.max(1, Math.round(track.len / (sea ? 7 + f.era * 2.5 : 5 + f.era * 2.5)));
      let general = -1;
      const ruler = this.chars[f.ruler];
      if (ruler && this.age(ruler) >= 18 && this.age(ruler) <= 55 && ruler.mar >= 9 && r.chance(0.35)) general = ruler.id;
      else {
        const gens = f.generals.filter(id => this.chars[id].died == null);
        f.generals = gens;
        if (gens.length && r.chance(0.7)) general = r.pick(gens);
        else if (r.chance(0.5)) {
          const cul = this.cultures[f.culture];
          let house = f.nobles.length ? this.houses[r.pick(f.nobles)] : null;
          const g = this.newChar({ f, house, female: r.chance(0.08), born: this.year - r.int(25, 45), culture: cul, role: 'General', boost: 'mar', city: bo, traits: r.chance(0.3) ? ['estratega'] : [] });
          f.generals.push(g.id); general = g.id;
        }
      }
      const maxA = 1 + (f.cities.length >= 10 ? 1 : 0) + (f.era >= 6 ? 1 : 0);
      this.armies.push({ id: this.nextArmyId++, f: f.id, war: war.id, sx: bo.x, sy: bo.y, tx: best.x, ty: best.y, target: best.id, origin: bo.id, str: f.mil * 0.45 / Math.max(1, maxA * 0.7), depart: this.year, arrive: this.year + travel, general, sea, track, era: f.era });
    }

    updateArmies() {
      const r = this.rng;
      const keep = [];
      for (const a of this.armies) {
        const war = this.wars[a.war];
        const f = this.factions[a.f];
        if (!war.active || !f.alive) continue;
        if (this.year < a.arrive) { keep.push(a); continue; }
        const city = this.cities[a.target];
        const enemies = this.sideOf(war, a.f) === 'A' ? war.def : war.att;
        if (!city.alive || !has(enemies, city.faction)) continue;
        const df = this.factions[city.faction];
        const side = this.sideOf(war, a.f);
        const def = (city.pop * 0.05 * ERAS[df.era].mil * (1 + 0.25 * city.level) * (city.id === df.capital ? 1.3 : 1) + df.mil * 0.25) * (df.gov === 'divino' ? 4 : 1);
        const gen = a.general >= 0 ? this.chars[a.general] : null;
        const genOk = gen && gen.died == null;
        const atk = a.str * (1 + (genOk ? gen.mar : 5) / 25) * r.range(0.7, 1.3);
        war.battles++;
        const losses = Math.round((city.pop * 0.06 + Math.sqrt(a.str) * 12) * r.range(0.6, 1.2)); // muertos a escala de la población, no de la fuerza
        war.deaths += losses;
        if (!a.sea) this.addBattlefield(a, city, atk > def, losses);
        const origin = this.cities[a.origin];
        if (origin && origin.alive) origin.pop = Math.max(5, origin.pop - Math.min(origin.pop * 0.06, a.str * 0.1));
        const v = 8 + city.level * 4 + (city.id === df.capital ? 15 : 0);
        if (atk > def) {
          const wasCap = city.id === df.capital;
          const priorQueue = this.ppl?.refs?.at(-1);
          if (this.finalFoundations) this.populationChange('conflicto', city.pop * (0.82 - 1));
          if (this.agePower) this.ageLoss(city, city.pop * 0.18, 'conflicto');
          city.pop *= 0.82;
          this.transferCity(city, f);
          war.captured++;
          war.score += side === 'A' ? v : -v;
          if (side === 'A') war.exD += 0.05; else war.exA += 0.05;
          f.prestige += 2; f.conquests++;
          if (genOk) { gen.conq++; gen.deeds.push(`Conquistó ${city.name} (año ${this.year}).`); war.heroes[gen.id] = (war.heroes[gen.id] || 0) + 1; }
          const ruler = this.chars[f.ruler]; if (ruler && ruler !== gen) ruler.conq += 0.5;
          const h = this.houses[f.house]; if (h) h.prestige += 2;
          this.fx.push({ cx: city.x, cy: city.y, yr: this.year, t: 'win', c: f.id });
          const e = this.log(wasCap ? 3 : 2, 'guerra', [this.rf(f), a.sea ? ' desembarca y conquista ' : ' conquista ', this.rc(city), wasCap ? `, la capital de ${df.name}` : ` (${df.name})`, genOk ? [' bajo el mando de ', this.rp(gen)] : '', a.siegeYrs >= 2 ? ` tras ${a.siegeYrs} años de asedio` : '', '.']);
          this.historyCapture?.(e, war, city, df.id, priorQueue, genOk ? gen.id : undefined);
          this.warEvent(war, e.parts);
          if (genOk && gen.id !== f.ruler && r.chance(0.03)) this.kill(gen, 'batalla');
        } else {
          if (this.finalFoundations) this.populationChange('conflicto', city.pop * (0.96 - 1));
          if (this.agePower) this.ageLoss(city, city.pop * 0.04, 'conflicto');
          city.pop *= 0.96;
          war.score += side === 'A' ? -v / 3 : v / 3;
          if (side === 'A') war.exA += 0.04; else war.exD += 0.04;
          this.fx.push({ cx: city.x, cy: city.y, yr: this.year, t: 'lose', c: f.id });
          const parts = a.sea ? ['La flota de ', this.rf(f), ' es rechazada en las costas de ', this.rc(city), '.'] : ['El asedio de ', this.rc(city), ' por ', this.rf(f), ' fracasa.'];
          if (city.level >= 2 || a.sea) this.log(1, 'guerra', parts);
          if (city.level >= 2 || war.events.length < 12) this.warEvent(war, parts);
          if (genOk && r.chance(0.08)) {
            if (gen.id === f.ruler) this.log(2, 'guerra', [this.rp(gen), ' cae ante las murallas de ', this.rc(city), '.']);
            this.warEvent(war, [this.rp(gen), ' muere en combate ante ', this.rc(city), '.']);
            gen.deeds.push(`Murió combatiendo ante ${city.name} en la ${war.name} (año ${this.year}).`);
            this.kill(gen, 'batalla');
          }
        }
      }
      this.armies = keep;
    }

    endWar(war, outcome) {
      const r = this.rng;
      war.active = false; war.end = this.year;
      const dur = war.end - war.start;
      if (dur >= 25 && (war.type === 'conquista' || war.type === 'santa')) war.name = `Guerra de los ${dur} Años`;
      const A = this.factions[war.att[0]] || null, D = this.factions[war.def[0]] || null;
      for (const a of war.att) for (const d of war.def) {
        const rl = this.getRel(a, d);
        rl.st = 'paz'; rl.truce = this.year + 30; rl.grief += 25; rl.lastWar = war.id;
      }
      this.armies = this.armies.filter(x => x.war !== war.id);
      let res = '';
      const citiesOf = f => this.cities.filter(c => c.alive && c.faction === f.id);
      if (outcome === 'A' && A && D && D.alive) {
        D.cities = citiesOf(D).map(c => c.id);
        if (war.type === 'civil' || (war.type === 'independencia' && D.cities.length <= 4)) {
          for (const id of D.cities.slice()) this.transferCity(this.cities[id], A, true);
          const ru = this.chars[D.ruler];
          if (ru && ru.died == null && r.chance(0.6)) this.kill(ru, 'ejecutado');
          res = war.type === 'civil' ? `Los rebeldes son aplastados y sus tierras vuelven a ${A.name}.` : `La rebelión es sofocada.`;
        } else if (D.cities.length <= 3 && A.mil > D.mil * 2.5) {
          if (D.culture === A.culture || r.chance(0.5)) {
            for (const id of D.cities.slice()) this.transferCity(this.cities[id], A, false);
            res = `${A.name} se anexiona a ${D.name}.`;
          } else { D.overlord = A.id; res = `${D.name} se convierte en vasallo de ${A.name}.`; }
        } else res = `Victoria de ${A.name}.`;
      } else if (outcome === 'D' && A && D) {
        if (war.type === 'vasallo' && A.alive && D.alive && A.cities.length <= 4) { A.overlord = D.id; res = `${A.name} vuelve a ser vasallo de ${D.name}.`; }
        else if (war.type === 'independencia' || war.type === 'civil') res = `${D.name} consolida su independencia.`;
        else res = `${D.name} resiste la invasión.`;
      } else res = 'Paz sin vencedores.';
      if (war.extraRes) res += ' ' + war.extraRes;
      war.result = res;
      war.winner = outcome;
      const e = this.log(3, 'guerra', ['Termina la ', this.rw(war), ` tras ${dur} año${dur === 1 ? '' : 's'} y ${war.captured === 0 ? 'ninguna ciudad tomada' : war.captured === 1 ? 'una ciudad tomada' : war.captured + ' ciudades tomadas'}. ${res}`]);
      this.warEvent(war, e.parts);
      this.onWarEnd(war);
      this.historyPeaceEvent?.(e, war);
      for (const fid of war.att.concat(war.def)) { const ru = this.chars[this.factions[fid].ruler]; if (ru && ru.died == null) ru.deeds.push(`${(outcome === 'A') === has(war.att, fid) && outcome !== 'white' ? 'Venció en' : outcome === 'white' ? 'Firmó la paz de' : (ru.female ? 'Fue derrotada en' : 'Fue derrotado en')} la ${war.name} (año ${this.year}).`); }
    }

    // ───────────────────────── eventos aleatorios
    randomEvents() {
      const r = this.rng, y = this.year;
      if (!this.plague && this.maxEra >= 2 && r.chance(this.maxEra >= 8 ? 0.001 : this.maxEra >= 7 ? 0.0016 : 0.0025)) this.startPlague();
      for (const f of this.factions) {
        if (!f.alive) continue;
        const ruler = this.chars[f.ruler];
        const cap = this.cities[f.capital];
        const cul = this.cultures[f.culture];
        if (f.golden === 0 && ruler && ruler.ste + ruler.lea > 18 && f.era >= 1 && r.chance(0.003 * (1 + Math.min(1.5, f.income / 25)))) {
          f.golden = r.int(20, 40);
          this.log(2, 'politica', ['Comienza la Edad de Oro de ', this.art(f), this.rf(f), ' bajo ', this.rp(ruler), '.']);
        }
        if (cap && f.era >= 1 && cap.pop > 250 && cap.wonders.length < 3) {
          let p = 0.002;
          if (ruler && has(ruler.traits, 'constructor')) p *= 3;
          if (has(cul.traditions, 'constructores')) p *= 2;
          if (this.hasRes(f, 'marmol')) p *= 1.5;
          p *= 1 + Math.min(2, f.gold / 400);
          if (r.chance(p)) this.buildWonder(f, cap, ruler);
        }
        if (f.era >= 1 && r.chance(0.0005)) { // las hambrunas con causa las lleva la economía (economy.js); esta es la rara plaga de langosta o helada
          for (const id of f.cities) {
            const city = this.cities[id], before = city.pop;
            city.pop *= r.range(0.8, 0.92);
            if (this.finalFoundations) this.populationChange('hambruna ambiental', city.pop - before);
          }
          f.lastFamine = this.year;
          this.log(2, 'desastre', ['Una gran hambruna asola ', this.art(f), this.rf(f), '.']);
        }
        if (f.era >= 2 && f.pop > 1000 && r.chance(0.003)) this.greatPerson(f);
        if (f.era >= 6 && !GOV[f.gov].elective && GOV[f.gov].rank >= 2 && f.cities.length >= 3 && r.chance(0.0025)) {
          let st = 0; for (const id of f.cities) st += this.cities[id].stability; st /= f.cities.length;
          if (st < 0.55 || r.chance(0.25)) this.revolution(f);
        }
        if (ruler && this.age(ruler) >= 16) {
          let p = 0.0006;
          if (has(ruler.traits, 'cruel')) p += 0.002;
          if (has(ruler.traits, 'paranoico')) p += 0.002;
          if (r.chance(p)) {
            this.log(2, 'dinastia', [`${this.titleOf(ruler)} `, this.rp(ruler), ' de ', this.art(f), this.rf(f), ruler.female ? ' es asesinada en una conjura palaciega.' : ' es asesinado en una conjura palaciega.']);
            this.kill(ruler, 'asesinato');
          }
        }
      }
      if (r.chance(0.003)) {
        const cs = this.cities.filter(c => c.alive && c.level >= 2);
        if (cs.length) {
          const c = r.pick(cs);
          const kind = r.pick(['Un terremoto sacude', 'Un gran incendio arrasa', 'Una inundación anega']);
          const before = c.pop;
          c.pop *= r.range(0.75, 0.9);
          if (this.finalFoundations) this.populationChange('desastre ambiental', c.pop - before);
          this.log(2, 'desastre', [kind + ' ', this.rc(c), '.']);
        }
      }
    }

    revolution(f) {
      const ruler = this.chars[f.ruler];
      const oldName = f.name, oldHouse = this.houses[f.house], oldArt = this.art(f);
      f.gov = f.income > 25 && this.rng.chance(0.25) ? 'mercante' : 'republica'; this.renameFaction(f); f.govHist.push({ y: this.year, g: f.gov });
      let st = 0; for (const id of f.cities) st += this.cities[id].stability; st /= Math.max(1, f.cities.length);
      const why = st < 0.55 ? 'El pueblo, empobrecido y descontento, ya no aceptaba el poder absoluto de una sola familia.' : 'Las nuevas ideas de libertad e igualdad se extendieron por las ciudades hasta hacer caer el trono.';
      this.log(3, 'politica', ['¡Revolución! El pueblo derroca a ', ruler ? this.rp(ruler) : 'su monarca', oldHouse ? [' de la ', this.rh(oldHouse)] : '', ': ', oldArt, { k: 'f', id: f.id, n: oldName }, ' se convierte en ', this.art(f), this.rf(f), '.'], why);
      if (ruler && ruler.died == null && f.ruler === ruler.id && this.rng.chance(0.4)) this.kill(ruler, 'ejecutado'); // kill() convoca elecciones
      else this.electLeader(f);
    }

    startPlague() {
      const r = this.rng;
      const cs = this.cities.filter(c => c.alive && c.pop > 600 && c.immune < this.year);
      if (!cs.length) return;
      const c = r.weighted(cs, c => c.pop);
      c.plague = r.int(3, 6);
      const era = this.factions[c.faction].era;
      const name = era >= 8 ? r.pick(['Gripe ', 'Pandemia ', 'Epidemia ']) : era >= 7 ? r.pick(['Cólera ', 'Epidemia ', 'Fiebre ', 'Gripe ']) : r.pick(['Peste ', 'Fiebre ', 'Plaga ', 'Muerte Gris de ']);
      const sev = era >= 8 ? 0.3 : era >= 7 ? 0.55 : 1;
      this.plague = { name: (name.endsWith('de ') ? name : name + 'de ') + c.name, start: this.year, deaths: 0, sev };
      this.log(3, 'desastre', [`Brota la ${this.plague.name} en `, this.rc(c), era >= 7 ? '. Los médicos luchan por contenerla, pero los trenes y los barcos la llevan lejos.' : '. La enfermedad se propaga por las rutas comerciales.']);
    }

    buildWonder(f, c, ruler) {
      const r = this.rng;
      const st = ERAS[f.era].style;
      const sw = PX.STYLE_WONDERS && PX.STYLE_WONDERS[this.cultures[c.culture].style];
      const base = sw && sw[st] && r.chance(0.5) ? r.pick(sw[st]) : r.pick(PX.WONDERS[st]);
      const n = `${base} de ${c.name}`;
      if (c.wonders.some(w => w.n === n)) return;
      c.wonders.push({ n, y: this.year, f: f.id, by: ruler ? ruler.id : -1 });
      f.prestige += 10;
      const h = this.houses[f.house]; if (h) h.prestige += 10;
      if (ruler) ruler.deeds.push(`Ordenó construir ${n} (año ${this.year}).`);
      this.log(2, 'cultura', ruler ? [this.rp(ruler), ' ordena levantar ', n, ' en ', this.rc(c), '.'] : ['Se levanta ', n, ' en ', this.rc(c), '.']);
    }

    greatPerson(f) {
      const r = this.rng;
      const g = r.pick(PX.GREAT);
      const cities = f.cities.map(id => this.cities[id]);
      const c = r.weighted(cities.filter(c => c && c.alive), c => c.pop);
      if (!c) return;
      const ch = this.newChar({ f, female: r.chance(0.25), born: this.year - r.int(25, 50), culture: this.cultures[c.culture], role: '', boost: g.s, city: c });
      ch.role = ch.female ? g.rf : g.r;
      const txt = r.pick(g.t).replace('%T', r.pick(PX.GREAT_TOPICS)).replace('%C', c.name).replace('%F', f.name);
      ch.deeds.push(`${txt.charAt(0).toUpperCase() + txt.slice(1)} (año ${this.year}).`);
      f.tp += 5 + f.era * 3;
      this.log(1, 'cultura', [`${ch.female ? 'La ' : 'El '}${ch.role.toLowerCase()} `, this.rp(ch), ` ${txt}.`]);
    }

    recordStats() {
      let pop = 0, nf = 0;
      for (const c of this.cities) if (c.alive) pop += c.pop;
      for (const f of this.factions) if (f.alive) nf++;
      let nr = 0; for (const rel of this.religions) if (rel.alive) nr++;
      this.hist.push({ y: this.year, pop, nf, nc: this.aliveCities, nr });
    }

    // ───────────────────────── consultas para la UI
    worldPop() { let p = 0; for (const c of this.cities) if (c.alive) p += c.pop; return p; }
    leadingEra() { let e = 0; for (const f of this.factions) if (f.alive && f.era > e) e = f.era; return e; }
    courtOf(f) { return this.living.map(id => this.chars[id]).filter(c => c.court === f.id && c.died == null); }
  }

  PX.Sim = Sim;
  PX.createSimulation = (scenario, seed, size, options) => new Sim(PX.generateWorld(scenario, seed, size), scenario, seed, options);
  const sagaHooks = new Set();
  PX.sagaHookOrder = () => [...sagaHooks];
  PX.extendSaga = function (id, after) {
    if (!id || typeof after !== 'function' || sagaHooks.has(id) || typeof Sim.prototype.sagaStep !== 'function') {
      throw new Error('Contrato de extensión anual inválido: ' + id);
    }
    const prior = Sim.prototype.sagaStep;
    sagaHooks.add(id);
    Sim.prototype.sagaStep = function (...args) {
      const result = prior.apply(this, args);
      after.apply(this, args);
      return result;
    };
  };
})();
