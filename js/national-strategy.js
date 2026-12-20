/* Planificación acotada. El estado lateral conserva los IDs del motor. */
(() => {
  'use strict';
  const P = PX.Sim.prototype;
  const modeNames = ['off', 'shadow', 'active'];
  const doctrines = { survival: 'Consolidación defensiva', recovery: 'Recuperación y contención', trade: 'Diversificación mercantil', science: 'Patrocinio de la ciencia', maritime: 'Proyección marítima', development: 'Desarrollo económico', religion: 'Pacificación religiosa', reform: 'Reforma institucional', restoration: 'Restauración constitucional',
    energy: 'Seguridad energética', diversification: 'Diversificación de suministro', industry: 'Industrialización',
    health: 'Desarrollo sanitario', training: 'Formación laboral', demography: 'Recuperación demográfica' };
  const actions = { survival: 'Reducir agresión o buscar una paz sostenible', recovery: 'Priorizar la reclamación por la vía diplomática existente',
    trade: 'Priorizar rutas viables con un socio alternativo', science: 'Financiar actividad de una escuela existente y comprobar sus publicaciones',
    maritime: 'Financiar la búsqueda de rutas marítimas desde un puerto',
    development: 'Priorizar una obra productiva en el mercado de materiales y trabajo',
    religion: 'Financiar la promulgación de garantías religiosas',
    reform: 'Financiar la deliberación sobre nuevos límites al poder',
    restoration: 'Preparar la restitución de una constitución suspendida',
    energy: 'Priorizar una instalación energética donde la industria carece de suministro',
    diversification: 'Construir una fuente distinta de la dominante e importada',
    industry: 'Priorizar una central de vapor o una fábrica con insumos y combustible',
    health: 'Priorizar un hospital con personal y financiación',
    training: 'Financiar formación técnica en una escuela con instalaciones sin personal suficiente',
    demography: 'Priorizar servicios sanitarios y alimentarios donde la población cayó' };
  const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
  const ref = (k, id) => ({ k, id });
  const goalKey = p => p.family + '/' + (p.city ?? p.target ?? '-');
  const finite = v => Number.isFinite(v) ? v : null;
  const rounded = n => n == null ? null : Math.round(n * 1000) / 1000;
  const rank = (a, b) => b[1] - a[1] || a[0] - b[0];
  const sample = (array, item, limit) => { array.push(item); if (array.length > limit) array.shift(); };
  const stats = sim => sim.national.stats;
  const count = (sim, group, key) => { const data = stats(sim)[group]; data[key] = (data[key] || 0) + 1; };
  const ensure = (sim, mode) => ({
    schema: 1, mode, since: sim.year, states: new Map(),
    stats: { reviews: 0, candidates: 0, continuity: 0, durations: 0, closed: 0, changes: {}, outcomes: {}, influenced: {},
      decisions: {}, rejected: {}, families: {}, eras: {}, observed: {} },
    examples: [], highlights: {},
  });
  const createState = () => ({ serial: 0, ruler: null, plans: [], past: [], changed: null, nextReview: null, review: null });
  const mode = sim => sim.national?.mode || 'off';
  const profile = (sim, label, work) => {
    const store = sim.strategyProfile;
    if (!store) return work();
    const start = performance.now(), result = work();
    const previous = store.get(label) || { count: 0, totalMs: 0, maxMs: 0 };
    const ms = performance.now() - start;
    previous.count++;
    previous.totalMs += ms;
    previous.maxMs = Math.max(previous.maxMs, ms);
    store.set(label, previous);
    return result;
  };

  P.setStrategyMode = function (value) {
    if (!modeNames.includes(value)) throw new RangeError('Modo estratégico desconocido: ' + value);
    if (!this.national && value === 'off') return;
    this.national ||= ensure(this, value);
    if (value === 'active') this.national.activated = true;
    if (this.national.mode !== value) {
      this.national.mode = value;
      for (const state of this.national.states.values()) state.nextReview = this.year;
    }
  };
  P.strategyMode = function () { return mode(this); };

  function market(sim) {
    const routes = new Map(), debts = new Map();
    const transfer = (a, b, v) => {
      if (!routes.has(a)) routes.set(a, new Map());
      const row = routes.get(a);
      row.set(b, (row.get(b) || 0) + v);
    };
    for (const rt of sim.routes) {
      if (rt.blocked || rt.dead || !(rt.v > 0)) continue;
      const a = sim.cities[rt.a], b = sim.cities[rt.b];
      if (!a?.alive || !b?.alive || a.faction === b.faction || sim.peekRel(a.faction, b.faction)?.st === 'guerra') continue;
      const value = rt.v * (rt.sea ? 1.15 : 1);
      transfer(a.faction, b.faction, value);
      transfer(b.faction, a.faction, value);
    }
    for (const house of sim.houses2 || []) if (house.alive) for (const loan of house.loans || []) {
      if (!(loan.amt > 0)) continue;
      const d = debts.get(loan.f) || { total: 0, creditors: new Map() };
      const host = sim.cities[house.seat]?.faction;
      d.total += loan.amt;
      if (host != null && host !== loan.f) d.creditors.set(host, (d.creditors.get(host) || 0) + loan.amt);
      debts.set(loan.f, d);
    }
    return { routes, debts };
  }

  function context(sim, f, indexes) {
    const capital = sim.cities[f.capital], neighbors = [...new Set(f.neighbors || [])].slice(0, 16);
    const contacts = neighbors.map(id => {
      const other = sim.factions[id], relation = sim.peekRel(f.id, id);
      if (!other?.alive || !relation || relation.st === 'alianza' || other.overlord === f.id || f.overlord === id) return null;
      const ratio = finite(other.mil), own = finite(f.mil);
      const advantage = ratio != null && own != null ? ratio / (own + 1) : null;
      const distance = capital && sim.cities[other.capital] ? Math.hypot(capital.x - sim.cities[other.capital].x, capital.y - sim.cities[other.capital].y) : null;
      return { id, ratio: advantage, distance, opinion: finite(relation.op), grievance: finite(relation.grief), relation: relation.st,
        sampleYear: sim.year, truce: relation.truce };
    }).filter(Boolean);
    const danger = c => clamp((c.ratio ?? 1) / 3) * clamp(-(c.opinion ?? 0) / 70) + (c.relation === 'guerra' ? 0.5 : 0);
    contacts.sort((a, b) => danger(b) - danger(a) || a.id - b.id);
    const threat = contacts[0] && danger(contacts[0]) >= 0.24 ? contacts[0] : null;
    const routes = [...(indexes.routes.get(f.id) || [])].sort(rank);
    const total = routes.reduce((sum, row) => sum + row[1], 0);
    const share = total ? routes[0][1] / total : null;
    const debt = indexes.debts.get(f.id), resources = finite(f.gold), income = finite(f.income);
    const stability = capital?.alive ? finite(capital.stability) : null;
    const leverage = debt && resources != null && income != null ? debt.total / Math.max(30, resources + 3 * income) : 0;
    const supported = new Set([...neighbors, ...routes.map(row => row[0]), ...(debt?.creditors.keys() || [])]);
    const alternatives = [...supported].filter(id => id !== routes[0]?.[0] && sim.factions[id]?.alive)
      .filter(id => sim.peekRel(f.id, id)?.st !== 'guerra' && !(sim.factions[id].closed > sim.year))
      .slice(0, 12).sort((a, b) => (sim.peekRel(f.id, b)?.op ?? -100) - (sim.peekRel(f.id, a)?.op ?? -100) || a - b);
    const crop = sim.environmentKnown?.(f);
    return { contacts, threat, danger: threat ? danger(threat) : 0, routes, share, total, debt: debt?.total ?? 0, leverage, alternatives,
      ...(crop?.loss >= 0.09 ? { crop } : {}),
      known: neighbors.length, stability, resources, income, wars: f.wars || 0, year: sim.year };
  }

  function makeCandidate(family, values) {
    const { value, feasible, urgency, alignment, risk, cost, ...rest } = values;
    const terms = { value: clamp(value), feasible: clamp(feasible), urgency: clamp(urgency), alignment: clamp(alignment),
      risk: clamp(risk), cost: clamp(cost) };
    const utility = 0.32 * terms.value + 0.22 * terms.feasible + 0.32 * terms.urgency + 0.14 * terms.alignment -
      0.22 * terms.cost - 0.24 * terms.risk;
    return { family, ...rest, terms, utility: rounded(utility), expectedCost: rounded(terms.cost), expectedRisk: rounded(terms.risk) };
  }

  function candidates(sim, f, d) {
    const out = [];
    const score = (family, values) => sim.strategyProfile
      ? profile(sim, 'utilidad', () => makeCandidate(family, values)) : makeCandidate(family, values);
    const ruler = sim.chars[f.ruler], traits = ruler?.traits || [];
    if (d.threat || d.wars >= 2 || d.leverage >= 0.65 || d.stability != null && d.stability < 0.48 || d.crop) {
      const urgency = Math.max(d.danger, d.wars / 3, d.leverage, d.stability == null ? 0 : 1 - d.stability, (d.crop?.loss || 0) * 4.2);
      if (d.crop) sim.environmentDecision?.('strategicReviews');
      out.push(score('survival', { target: d.threat?.id, value: 0.85, feasible: 0.85, urgency,
        alignment: traits.includes('diplomatico') ? 0.85 : 0.5, risk: d.danger * 0.55, cost: 0.18,
        baseline: { wars: d.wars, stability: d.stability, debt: d.debt, danger: rounded(d.danger), ...(d.crop ? { crop: d.crop } : {}) } }));
    }
    for (const other of d.contacts.slice(0, 5)) {
      const rival = sim.factions[other.id], claim = sim.titles && f.overlord < 0 ? sim.dejureClaim(f, rival) : null;
      if (claim?.target?.alive && claim.target.faction === rival.id) {
        const feasible = other.ratio == null ? 0.35 : 1 / (1 + other.ratio);
        const risk = other.ratio == null ? 0.65 : clamp(other.ratio / 2 + d.wars * 0.18);
        out.push(score('recovery', { target: other.id, city: claim.target.id, title: claim.duchy, value: 0.85,
          feasible, urgency: 0.46 + clamp((other.grievance ?? 0) / 160), alignment: traits.includes('ambicioso') ? 0.9 : 0.55,
          risk, cost: clamp(0.23 + d.leverage * 0.4 + (other.distance ?? 25) / 180),
          baseline: { owner: rival.id, ratio: rounded(other.ratio), opinion: rounded(other.opinion), truce: other.truce } }));
        break;
      }
    }
    if (d.share != null && d.share >= 0.56 && d.alternatives.length && f.era >= 1 && !(f.closed > sim.year)) {
      const target = d.alternatives[0];
      out.push(score('trade', { target, dominant: d.routes[0][0], value: d.share, feasible: d.routes.length > 1 ? 0.82 : 0.63,
        urgency: clamp(d.share * 0.7 + d.leverage * 0.4), alignment: sim.cultures[f.culture]?.traditions.includes('mercaderes') ? 0.95 : 0.64,
        risk: d.wars ? 0.4 : 0.2, cost: 0.16, baseline: { share: rounded(d.share), weight: rounded(d.total), debt: rounded(d.debt) } }));
    }
    if (sim.renaissanceII && f.era >= 4 && d.wars < 2 && f.gold >= 95) {
      const city = f.cities.map(id => sim.cities[id]).find(c => c.alive && c.school && c.culture === f.culture &&
        sim.institutionOf?.(c.school)?.status === 'active');
      if (city) {
        const school = sim.institutionOf(city.school);
        out.push(score('science', { city: city.id, value: 0.84, feasible: 0.88, urgency: 0.58,
          alignment: traits.includes('sabio') ? 0.9 : 0.5, risk: d.wars * 0.22, cost: 0.16,
          baseline: { school: school.id, published: school.publications ?? 0 } }));
      }
    }
    if (sim.humanAge && d.wars < 2 && f.gold >= 105) {
      const law = f.law, capital = sim.cities[f.capital];
      if (law && capital?.alive && f.era >= 3 && f.cities.length >= 3) {
        const target = sim.lawTarget(f);
        const mixed = f.cities.some(id => sim.cities[id].religion !== f.religion);
        if (mixed && law.relf < target.relf) out.push(score('religion', { city: capital.id, value: 0.78,
          feasible: 0.8, urgency: 0.58, alignment: traits.includes('diplomatico') ? 0.9 : 0.55,
          risk: d.wars * 0.2, cost: 0.16, baseline: { level: law.relf } }));
        if (law.susp && target.lim >= 2) out.push(score('restoration', { city: capital.id, value: 0.85,
          feasible: 0.84, urgency: 0.59, alignment: 0.73, risk: d.wars * 0.2, cost: 0.19,
          baseline: { suspended: law.susp.y, name: law.susp.n } }));
        if (!law.susp && law.lim < target.lim) out.push(score('reform', { city: capital.id, value: 0.81,
          feasible: 0.78, urgency: 0.52, alignment: traits.includes('justo') ? 0.91 : 0.57,
          risk: d.wars * 0.18, cost: 0.18, baseline: { level: law.lim } }));
      }
      const ports = f.cities.map(id => sim.cities[id]).filter(c => c?.alive && c.coastal && c.port >= 0);
      if (f.era >= 2 && ports.length && d.contacts.some(contact => sim.cities[sim.factions[contact.id]?.capital]?.land !== ports[0].land)) {
        const city = ports[0];
        out.push(score('maritime', { city: city.id, value: 0.82, feasible: 0.75, urgency: 0.52,
          alignment: f.gov === 'mercante' ? 0.9 : 0.52, risk: d.wars * 0.2, cost: 0.16,
          baseline: { routes: city.routesN || 0 } }));
      }
      if (sim.greatWorks?.mode === 'active') for (const id of f.cities) {
        const project = sim.greatWorksAt(id).find(work => work.owner === f.id && work.completed == null &&
          ['proposed', 'construction', 'suspended'].includes(work.status) && ['irrigation', 'transport'].includes(work.type));
        if (!project) continue;
        out.push(score('development', { city: id, value: 0.84, feasible: 0.76, urgency: 0.49,
          alignment: traits.includes('constructor') ? 0.9 : 0.55, risk: d.wars * 0.15, cost: 0.23,
          baseline: { project: project.id, paid: project.paid } }));
        break;
      }
    }
    sim.powerStrategyCandidates?.(f, d, score, out);
    return out;
  }

  const objectives = Object.keys(doctrines);
  function snapshot(d) {
    return { year: d.year, wars: d.wars, stability: rounded(d.stability), reserves: rounded(d.resources), debt: rounded(d.debt),
      exposure: rounded(d.leverage), partnerShare: rounded(d.share), routeWeight: rounded(d.total), threat: d.threat?.id ?? null,
      estimates: d.contacts.slice(0, 5).map(({ id, ratio, distance, opinion, sampleYear }) => ({ id, ratio: rounded(ratio),
        distance: rounded(distance), opinion: rounded(opinion), sampleYear, source: 'vecindad y relación observadas; fuerza estimada' })) };
  }

  const civic = new Set(['religion', 'reform', 'restoration']);
  function evaluate(sim, f, plan, d, next) {
    if (PX.POWER_PLANS?.includes(plan.family)) return sim.powerStrategyEvaluate(f, plan, d);
    if (civic.has(plan.family)) {
      const law = f.law, city = sim.cities[plan.city];
      if (!law || !city?.alive || city.faction !== f.id) return { status: 'abandoned', reason: 'sede o jurisdicción perdida' };
      if (plan.applied != null) return { status: 'completed', reason: 'decisión registrada en el orden legal' };
      if (plan.family === 'restoration' && law.susp?.y !== plan.baseline.suspended) {
        return { status: 'abandoned', reason: 'la suspensión original dejó de estar vigente' };
      }
      if (d.wars >= 2 || d.leverage >= 1) return { status: 'suspended', reason: 'movilización o presión fiscal' };
      return { status: 'active', reason: 'pendiente de una decisión en el orden legal' };
    }
    if (plan.family === 'maritime' || plan.family === 'development') {
      const city = sim.cities[plan.city];
      if (!city?.alive || city.faction !== f.id) return { status: 'abandoned', reason: 'se perdió la sede' };
      if (d.wars >= 2 || d.leverage >= 1) return { status: 'suspended', reason: 'presión militar o fiscal' };
      if (plan.family === 'maritime') {
        if (city.port < 0) return { status: 'suspended', reason: 'puerto inoperante' };
        const linked = plan.grant != null && sim.routes.some(route => route.portPlan?.state === f.id &&
          route.portPlan.year === plan.grant && !route.blocked && !route.dead && route.since >= plan.grant &&
          (route.a === city.id || route.b === city.id));
        return linked ? { status: 'completed', reason: 'nueva ruta navegable tras la financiación' }
          : { status: 'active', reason: 'falta validar una ruta nueva desde el puerto' };
      }
      const work = sim.greatWorks?.rows[plan.baseline.project];
      if (!work || work.owner !== f.id || work.status === 'destroyed') return { status: 'abandoned', reason: 'obra perdida' };
      if (work.status === 'operational' && work.paid > plan.baseline.paid) {
        return { status: 'completed', reason: 'la obra entró en servicio tras desembolsos efectivos' };
      }
      return { status: 'active', reason: 'pendiente de desembolsos, trabajo y puesta en servicio' };
    }
    if (plan.family === 'science') {
      const school = sim.institutionOfId(plan.baseline.school), city = sim.cities[plan.city];
      if (!city?.alive || city.faction !== f.id || school?.status === 'extinct') return { status: 'abandoned', reason: 'escuela o jurisdicción perdida' };
      if (school?.status !== 'active' || school.seat !== city.id || city.school !== school.source || d.wars >= 2) {
        return { status: 'suspended', reason: 'enseñanza suspendida o movilización fiscal' };
      }
      if (plan.grant != null && (school.publications || 0) > plan.baseline.published) {
        return { status: 'completed', reason: 'la escuela publicó una obra durante el trayecto financiado' };
      }
      return { status: 'active', reason: 'escuela apta para financiación y publicación' };
    }
    if (plan.family === 'recovery') {
      const city = sim.cities[plan.city], other = sim.factions[plan.target];
      if (city?.alive && city.faction === f.id) return { status: 'completed', reason: 'ciudad recuperada' };
      if (!city?.alive || !other?.alive || city.faction !== other.id) return { status: 'abandoned', reason: 'el objetivo perdió su razón de existir' };
      const rival = d.contacts.find(info => info.id === plan.target);
      const claim = sim.titles && sim.dejureClaim(f, other);
      if (!claim || claim.duchy !== plan.title) return { status: 'abandoned', reason: 'reclamación vigente ausente' };
      if (rival?.ratio == null || rival.ratio > 2.5 || d.wars >= 2 || d.leverage > 1) return { status: 'suspended', reason: 'coste, fuerza o información insuficiente' };
      return { status: 'active', reason: 'reclamación todavía viable' };
    }
    if (plan.family === 'trade') {
      const alternative = sim.factions[plan.target];
      if (d.share != null && d.share <= plan.baseline.share - 0.15 && d.total >= plan.baseline.weight * 0.8 && d.routes.length >= 2) {
        return { status: 'completed', reason: 'concentración comercial reducida con flujo preservado' };
      }
      if (!alternative?.alive || !d.alternatives.includes(plan.target) && !d.routes.some(row => row[0] === plan.target)) {
        return { status: 'abandoned', reason: 'socio alternativo fuera de alcance' };
      }
      if (d.total < plan.baseline.weight * 0.4 || f.closed > sim.year || sim.peekRel(f.id, plan.target)?.st === 'guerra') return { status: 'suspended', reason: 'flujo, apertura o seguridad insuficientes' };
      return { status: 'active', reason: 'socio alternativo al alcance' };
    }
    if (!next && d.wars === 0 && (d.stability == null || d.stability >= 0.53) && d.leverage < 0.65) return { status: 'completed', reason: 'amenaza y presión fiscal disminuyeron' };
    return { status: 'active', reason: 'persiste la presión defensiva' };
  }
  function signal(sim, f, plan, status, reason, d) {
    const result = { state: f.id, ruler: f.ruler, id: plan.id, family: plan.family, target: plan.target, city: plan.city, year: sim.year,
      status, reason, start: plan.start, baseline: plan.baseline, observed: d && { wars: d.wars, stability: rounded(d.stability),
        share: rounded(d.share), weight: rounded(d.total), debt: rounded(d.debt), era: f.era, cities: f.cities.length },
      operations: plan.operations?.slice() || [] };
    sample(sim.national.examples, result, 80);
    const key = plan.family + '/' + status;
    const highlights = sim.national.highlights ||= {};
    if (['completed', 'failed', 'continued', 'abandoned', 'suspended'].includes(status)) {
      const examples = highlights[key] ||= [];
      if (examples.length < 4) examples.push(result);
      else if (result.operations.length > examples[3].operations.length) examples[3] = result;
    }
    return result;
  }
  function finish(sim, f, state, plan, status, reason, d) {
    count(sim, 'outcomes', status);
    stats(sim).durations += sim.year - plan.start;
    stats(sim).closed++;
    sample(state.past, signal(sim, f, plan, status, reason, d), 8);
  }
  function review(sim, f, state, indexes) {
    stats(sim).reviews++;
    const d = profile(sim, 'contexto', () => context(sim, f, indexes));
    const observed = stats(sim).observed;
    observed.debt = (observed.debt || 0) + d.debt;
    observed.wars = (observed.wars || 0) + d.wars;
    if (d.share != null) {
      observed.tradeSamples = (observed.tradeSamples || 0) + 1;
      observed.partnerShare = (observed.partnerShare || 0) + d.share;
    }
    const options = profile(sim, 'candidatos y utilidad', () => candidates(sim, f, d));
    stats(sim).candidates += options.length;
    const idea = options.find(option => option.family === 'survival');
    const nextPlans = [];
    const succession = state.ruler != null && state.ruler !== f.ruler;
    for (const plan of state.plans) {
      const check = evaluate(sim, f, plan, d, idea);
      if (!['active', 'suspended'].includes(check.status) || sim.year >= plan.deadline) {
        finish(sim, f, state, plan, sim.year >= plan.deadline && ['active', 'suspended'].includes(check.status) ? 'failed' : check.status,
          sim.year >= plan.deadline && ['active', 'suspended'].includes(check.status) ? 'horizonte agotado sin cumplir la meta' : check.reason, d);
        continue;
      }
      if (check.status !== plan.status) {
        count(sim, 'changes', check.status);
        signal(sim, f, plan, check.status, check.reason, d);
      }
      plan.status = check.status;
      plan.reason = check.reason;
      plan.progress = plan.family === 'trade' ? { share: rounded(d.share), weight: rounded(d.total) }
        : plan.family === 'recovery' ? { owner: sim.cities[plan.city]?.faction } : { wars: d.wars, danger: rounded(d.danger), stability: rounded(d.stability) };
      if (succession) {
        const alternative = options.find(p => p.family !== plan.family && p.utility >= (plan.adjusted || plan.utility) + 0.2);
        const ruler = sim.chars[f.ruler];
        if (plan.family === 'recovery' && alternative?.family === 'survival' && ruler?.traits.includes('diplomatico')) {
          finish(sim, f, state, plan, 'abandoned', 'la nueva corona priorizó la consolidación ante una crisis', d);
          count(sim, 'changes', 'successionBreak');
          continue;
        }
        stats(sim).continuity++;
        plan.successions = (plan.successions || 0) + 1;
        signal(sim, f, plan, 'continued', 'sucesión con objetivo conservado', d);
      }
      nextPlans.push(plan);
    }
    for (const proposal of options) {
      const recent = state.past.findLast(old => old.family === proposal.family && (old.city ?? old.target) === (proposal.city ?? proposal.target));
      proposal.adjusted = rounded(proposal.utility - (recent && sim.year - recent.year < 15 && recent.status !== 'completed' ? 0.11 : 0));
      if (nextPlans.some(p => p.family === proposal.family) || proposal.adjusted < 0.33 ||
          recent && sim.year - recent.year < 8) continue;
      const goal = { ...proposal, id: ++state.serial, start: sim.year, deadline: sim.year + (proposal.family === 'survival' ? 22 : 30),
        sponsor: f.ruler, status: 'active', reason: 'adopción', operations: [], progress: { ...proposal.baseline } };
      const check = evaluate(sim, f, goal, d, idea);
      if (check.status === 'suspended') { goal.status = 'suspended'; goal.reason = check.reason; count(sim, 'changes', 'suspended'); }
      nextPlans.push(goal);
      count(sim, 'outcomes', 'adopted');
      count(sim, 'families', goal.family);
      count(sim, 'eras', f.era + '/' + (f.cities.length <= 3 ? 'pequeño' : f.cities.length <= 10 ? 'medio' : 'grande') + '/' + goal.family);
      signal(sim, f, goal, 'adopted', actions[goal.family], d);
    }
    const first = state.plans[0]?.id;
    const crisis = d.wars >= 2 || d.danger > 0.7 || d.leverage >= 1;
    nextPlans.sort((a, b) => {
      const priority = p => p.adjusted + (p.id === first ? 0.09 : 0) + (p.family === 'survival' && crisis ? 0.35 : 0) -
        (p.status === 'suspended' ? 0.4 : 0) - (p.family === 'recovery' && crisis ? 0.18 : 0);
      return priority(b) - priority(a) || a.id - b.id;
    });
    state.plans = nextPlans;
    const orientation = nextPlans[0]?.family;
    if (orientation && state.doctrine?.family !== orientation) {
      if (state.doctrine) count(sim, 'changes', 'doctrine');
      state.doctrine = { family: orientation, since: sim.year };
    }
    state.interests ||= ['seguridad territorial', 'sostenibilidad de las reservas', 'acceso al intercambio'];
    state.ruler = f.ruler;
    state.review = { ...snapshot(d), proposals: options };
    state.nextReview = sim.year + (5 - (sim.year + f.id) % 5);
    state.changed = null;
  }

  P.strategyStep = function () {
    if (mode(this) === 'off') return;
    const data = this.national, due = [];
    for (const f of this.factions) {
      const state = data.states.get(f.id);
      if (!f.alive) {
        if (state?.plans.length) {
          for (const plan of state.plans) finish(this, f, state, plan, 'abandoned', f.merged != null ? 'integración política documentada' : 'Estado desaparecido');
          state.plans = [];
        }
        continue;
      }
      if ((!state || state.nextReview == null) ? (this.year + f.id) % 5 === 0 :
        this.year >= state.nextReview || state.ruler !== f.ruler || state.changed != null) due.push(f);
    }
    if (!due.length) return;
    const indexes = profile(this, 'flujos y deuda', () => market(this));
    for (const f of due) {
      if (!data.states.has(f.id)) data.states.set(f.id, createState());
      const state = data.states.get(f.id);
      profile(this, 'revisión', () => review(this, f, state, indexes));
      if (mode(this) !== 'active' || !this.renaissanceII) continue;
      const maritime = state.plans.find(p => p.family === 'maritime' && p.status === 'active' && p.grant == null);
      if (maritime && f.gold >= 105) {
        f.gold -= 12;
        maritime.grant = this.year;
        count(this, 'influenced', 'maritimeGrant');
      }
      const consultation = state.plans.find(p => civic.has(p.family) && p.status === 'active' && p.grant == null);
      if (consultation && f.gold >= 105) {
        f.gold -= 12;
        consultation.grant = this.year;
        count(this, 'influenced', consultation.family + 'Grant');
      }
      const plan = state.plans.find(p => p.family === 'science' && p.status === 'active' && p.grant == null);
      if (!plan || f.gold < 95) continue;
      const school = this.institutionOfId(plan.baseline.school);
      f.gold -= 15;
      plan.grant = this.year;
      school.researchGrant = { from: this.year, until: this.year + 15, state: f.id, paid: 15 };
      school.researchFunding = (school.researchFunding || 0) + 15;
      count(this, 'influenced', 'scienceGrant');
    }
  };
  P.strategyLawPlan = function (state, family) {
    if (!this.humanAge || mode(this) !== 'active') return;
    return this.strategyOf(state.id)?.plans.find(plan => plan.family === family && plan.status === 'active' &&
      plan.grant != null && plan.applied == null && this.year < plan.deadline && this.cities[plan.city]?.faction === state.id);
  };
  P.strategyResearchBonus = function (city, faction) {
    const school = this.renaissanceII && this.strategyMode() === 'active' && this.institutionOf(city.school);
    const grant = school?.researchGrant;
    return grant && school.status === 'active' && school.seat === city.id && grant.state === faction.id && grant.until > this.year ? 0.035 : 0;
  };
  P.strategyOf = function (id) { return this.national?.states.get(id); };
  P.strategyChangedFor = function (id, reason) {
    const state = this.strategyOf(id);
    if (state?.plans.length && mode(this) !== 'off') state.changed = reason;
  };
  P.strategyMilestone = function (previous, next, city) {
    if (mode(this) === 'off') return;
    for (const f of [previous, next]) if (this.strategyOf(f.id)?.plans.some(p => p.city === city.id || f.capital === city.id)) {
      this.strategyChangedFor(f.id, 'cambio de soberanía');
    }
  };
  P.strategyMetrics = function () {
    if (!this.national) return { mode: 'off' };
    const { stats: data, states, examples } = this.national;
    const plans = [...states.values()].flatMap(state => state.plans);
    return { mode: mode(this), since: this.national.since, states: states.size, ...data, plans: plans.length,
      meanDuration: data.closed ? rounded(data.durations / data.closed) : null, suspended: plans.filter(p => p.status === 'suspended').length,
      primary: Object.fromEntries(objectives.map(p => [p, [...states.values()].filter(state => state.plans[0]?.family === p).length])),
      examples, highlights: this.national.highlights,
      meanDebtAtReview: data.reviews ? rounded((data.observed.debt || 0) / data.reviews) : null,
      meanPartnerShare: data.observed.tradeSamples ? rounded(data.observed.partnerShare / data.observed.tradeSamples) : null };
  };
  const peaceContext = new WeakMap();
  const protectedFaction = (sim, f) => {
    const ruler = sim.chars[f?.ruler], emperor = sim.empChar?.();
    return !!(f && (f.gov === 'humanidad' || ruler?.demigod || ruler?.emperor ||
      emperor?.died == null && emperor?.emperor && (emperor.rulerOf === f.id || emperor.emperor.f === f.id ||
        sim.cities[emperor.emperor.city]?.faction === f.id)));
  };
  const ordinary = new Set(['conquista', 'reclamacion', 'frontera']);
  const primary = (sim, f) => {
    if (mode(sim) !== 'active' || !f?.alive) return;
    const state = sim.strategyOf(f.id), plan = state?.plans[0];
    if (plan?.status === 'active' && sim.year < plan.deadline &&
      (!state.doctrine || state.doctrine.family === plan.family) && !protectedFaction(sim, f)) return plan;
  };
  function trace(sim, f, target, plan, operation, before, after, reason) {
    const state = sim.strategyOf(f.id);
    const view = state.review, peer = view.estimates.find(item => item.id === target?.id);
    return { state: f.id, ruler: f.ruler, goal: plan.id, family: plan.family, year: sim.year, target: target?.id ?? null,
      operation, before, after, reason, reviewed: state.review.year,
      expectedCost: plan.expectedCost, expectedRisk: plan.expectedRisk,
      knowledge: { wars: view.wars, exposure: view.exposure, partnerShare: view.partnerShare, ratio: peer?.ratio ?? null, opinion: peer?.opinion ?? null } };
  }
  function report(sim, operation, status, event, reason) {
    if (!operation) return;
    if (sim.strategyProfile) return profile(sim, 'operación/' + operation.operation + '/' + status,
      () => recordOperation(sim, operation, status, event, reason));
    recordOperation(sim, operation, status, event, reason);
  }
  function recordOperation(sim, operation, status, event, reason) {
    count(sim, 'decisions', operation.operation + '/' + status);
    if (status === 'rejected' || status === 'prevented') count(sim, 'rejected', reason || operation.reason);
    const state = sim.strategyOf(operation.state);
    const plan = state.plans.find(p => p.id === operation.goal);
    const row = { ...operation, status, event: event?.id, result: reason };
    if (event || !operation.recorded && (plan?.operations.at(-1)?.status !== status ||
        plan?.operations.at(-1)?.target !== operation.target || sim.year - (plan?.operations.at(-1)?.year ?? -99) >= 5)) {
      if (plan) sample(plan.operations, row, 6);
      if (event || operation.changed || status === 'rejected') sample(sim.national.examples, row, 80);
    }
    if (operation.changed || event || status === 'rejected') {
      const highlights = sim.national.highlights ||= {};
      const group = highlights['operation/' + operation.operation + '/' + status] ||= [];
      if (group.length < 6) group.push(row);
      else if (row.changed && !group.at(-1).changed) group[group.length - 1] = row;
    }
    operation.recorded = true;
  }

  const historyRecord = P.historyRecord;
  P.historyRecord = function (event, data) {
    if (this.strategyProfile && data.decision?.strategy) {
      return profile(this, 'instrumentación causal', () => historyRecord.call(this, event, data));
    }
    return historyRecord.call(this, event, data);
  };

  // Una sola tirada, aplicada al umbral original y al ajustado para distinguir cambios efectivos.
  function roll(sim, decision, probability) {
    if (!decision) return { pass: sim.rng.chance(probability) };
    const draw = sim.rng.next();
    const pass = draw < decision.after, basePass = draw < probability;
    decision.draw = draw;
    decision.changed = pass !== basePass;
    if (decision.changed) count(sim, 'influenced', decision.operation);
    if (!pass && basePass) report(sim, decision, 'prevented', null, decision.reason);
    return { pass, trace: decision };
  }

  P.strategyAggression = function (f, g, relation, p) {
    const plan = primary(this, f);
    if (!(p > 0) || !plan || protectedFaction(this, g)) return null;
    const review = this.strategyOf(f.id).review;
    const estimate = review.estimates.find(x => x.id === g.id);
    const ratio = estimate?.ratio;
    let multiplier, reason;
    if (plan.family === 'survival') {
      multiplier = review.wars >= 2 || review.exposure >= 0.8 ? 0.55 : 0.74;
      reason = review.exposure >= 0.8 ? 'reservas y deuda desaconsejan abrir otro frente' : 'consolidación defensiva';
    } else if (plan.family === 'recovery' && plan.target === g.id && this.cities[plan.city]?.faction === g.id &&
      this.year > relation.truce && this.titles && this.dejureClaim(f, g)?.duchy === plan.title) {
      multiplier = ratio == null || ratio >= 1.45 || review.exposure >= 0.75 || review.wars >= 2 ? 0.65 : 1.25;
      reason = multiplier < 1 ? 'coste o riesgo desaconseja la reclamación inmediata' : 'reclamación vigente y capacidad estimada';
    } else return null;
    return trace(this, f, g, plan, 'aggression', p, clamp(p * multiplier), reason);
  };
  P.strategyWarRoll = function (f, g, relation, probability) {
    return roll(this, this.strategyAggression(f, g, relation, probability), probability);
  };
  P.strategyAllianceRoll = function (a, b, relation, probability) {
    if (mode(this) !== 'active') return { pass: relation.op > 45 && this.rng.chance(probability) };
    const match = (f, g) => {
      const plan = primary(this, f);
      const review = this.strategyOf(f.id)?.review;
      return plan?.family === 'survival' && plan.target !== g.id && review?.threat != null &&
        review.threat !== g.id && (g.neighbors || []).includes(review.threat) ? plan : null;
    };
    const direct = match(a, b), peer = !direct && match(b, a);
    const f = peer ? b : a, g = peer ? a : b, plan = direct || peer;
    if (!plan || protectedFaction(this, g)) return { pass: relation.op > 45 && this.rng.chance(probability) };
    const decision = trace(this, f, g, plan, 'alliance', probability, probability * 1.25, 'cooperación defensiva frente a amenaza vecina compartida');
    if (!(relation.op > 45)) {
      if (relation.op >= 30 && (this.year + f.id + g.id) % 5 === 0) report(this, decision, 'rejected', null, 'opinión insuficiente para una alianza ordinaria');
      return { pass: false };
    }
    return roll(this, decision, probability);
  };
  P.strategyPeaceRoll = function (war, a, b, probability) {
    if (mode(this) !== 'active' || war.world || !ordinary.has(war.type) || this.year - war.start < 6 ||
        protectedFaction(this, a) || protectedFaction(this, b)) return { pass: this.rng.chance(probability) };
    const expensive = (f, ex) => {
      const plan = primary(this, f);
      const state = this.strategyOf(f.id);
      return plan?.family === 'survival' && (state.review.wars >= 2 || state.review.exposure >= 0.6 ||
        ex >= 0.45 && (state.review.stability ?? 1) < 0.67) ? plan : null;
    };
    const first = expensive(a, war.exA), second = !first && expensive(b, war.exD);
    if (!first && !second) return { pass: this.rng.chance(probability) };
    const selected = first ? a : b, other = first ? b : a;
    return roll(this, trace(this, selected, other, first || second, 'peace', probability, clamp(probability * 1.25),
      'coste acumulado y prioridad de consolidación'), probability);
  };

  P.strategyDecisionResult = function (operation, result, event, reason) {
    if (operation) report(this, operation, result, event, reason);
  };
  P.strategyWarVeto = function (extra, reason, event) {
    const trace = extra?.observed?.strategy;
    if (!trace) return;
    trace.veto = reason;
    if (event) {
      this.historyRecord?.(event, { rule: 'startWar.veto', primary: [ref('f', trace.state), ref('f', trace.target), ref('p', trace.ruler)],
        conditions: [{ name: 'veto observado', value: reason }], decision: { mode: 'veto', strategy: { ...trace } } });
      trace.event = event.id;
    }
  };
  const startWar = P.startWar;
  P.startWar = function (att, def, type, extra) {
    const war = startWar.call(this, att, def, type, extra);
    const op = extra?.observed?.strategy;
    if (op) {
      const id = war ? this.historyWarCause?.(war) : op.event;
      report(this, op, war ? 'executed' : 'rejected', id != null ? this.getEvent(id) : null,
        war ? 'guerra ' + war.id + ' · ' + war.type : op.veto || 'la cadena de productores devolvió un rechazo sin código');
    }
    return war;
  };
  const endWar = P.endWar;
  P.endWar = function (war, outcome, operation) {
    if (operation) peaceContext.set(war, operation);
    try {
      const result = endWar.call(this, war, outcome);
      if (mode(this) !== 'off') for (const id of [...war.att, ...war.def]) {
        const state = this.strategyOf(id);
        if (state) state.changed = 'paz';
      }
      return result;
    } finally { if (operation) peaceContext.delete(war); }
  };
  P.strategyPeaceEvent = function (event, war) {
    const decision = peaceContext.get(war);
    if (decision) report(this, decision, 'executed', event, 'resultado ' + war.winner);
    return decision;
  };
  P.strategyRouteScore = function (f, g, score) {
    const plan = primary(this, f);
    if (plan?.family !== 'trade' || f.id === g.id || g.closed > this.year || protectedFaction(this, g)) return null;
    if (g.id === plan.target) return trace(this, f, g, plan, 'trade', score, score * 1.18, 'ruta alternativa para reducir concentración');
    if (g.id === plan.dominant) return trace(this, f, g, plan, 'trade', score, score * 0.9, 'reducir prioridad del socio dominante');
    return null;
  };
  P.strategyRouteResult = function (operation, event, route, displaced, alternative) {
    if (!operation) return;
    const state = this.strategyOf(operation.state), plan = state.plans.find(p => p.id === operation.goal);
    const previous = plan?.operations.at(-1);
    if (!event && !displaced && previous?.year === this.year) return;
    if (displaced) count(this, 'influenced', 'trade.order');
    report(this, { ...operation, changed: displaced, route: route.key, alternative }, 'executed', event,
      displaced ? 'ruta elegida sobre otra de mayor puntuación base aún no trazada' : 'ruta válida con prioridad ajustada');
  };
  PX.NationalStrategy = { doctrines, actions, modes: modeNames, profile, goalKey };
})();
