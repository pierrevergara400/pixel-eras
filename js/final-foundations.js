/* Autoridades de población, energía, procedencia e instituciones. Reglas 11. */
(() => {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype;
  const alive = person => person && person.died == null;
  const ref = (k, id) => ({ k, id });
  const signal = (sim, producer, outcome, n = 1) => sim.foundationExposure?.(producer, outcome, n);
  const sum = list => Object.values(list).reduce((total, n) => total + n, 0);
  const pair = (a, b) => a < b ? a + '/' + b : b + '/' + a;
  const data = sim => sim.finalFoundationsData ||= { flows: {}, transfers: {}, cumulative: {}, years: [], languages: new Map(),
    guarantees: [], distinctions: [] };

  P.resolveSecondarySuccessions = function (person, primary) {
    // La biografía conserva un trono principal. La autoridad de cada Estado conserva su propio titular.
    if (!(person.rulerOf >= 0)) return;
    for (const state of this.factions) {
      if (state === primary || !state.alive || !state.cities.length || state.ruler !== person.id) continue;
      const event = this.log(2, 'dinastia', [this.rf(state), ' abre la sucesión de su corona tras la muerte de ', this.rp(person), '.']);
      this.historyRecord(event, { rule: 'succession.secondaryCrown', primary: [ref('f', state.id), ref('p', person.id)] });
      this.succession(state, person);
    }
  };

  P.populationChange = function (kind, people) {
    if (!this.finalFoundations || !people) return;
    const flows = data(this).flows;
    flows[kind] = (flows[kind] || 0) + people;
  };
  P.populationTransfer = function (kind, people) {
    if (!this.finalFoundations || !(people > 0)) return;
    const layer = data(this), transfers = layer.transfers ||= {};
    transfers[kind] = (transfers[kind] || 0) + people;
  };
  P.settlementCensus = function () {
    const layer = data(this), residents = this.worldPop();
    if (layer.residents != null) {
      const flows = layer.flows;
      const residual = residents - layer.residents - sum(flows);
      if (Math.abs(residual) > 1e-8) flows.unattributed = residual;
      layer.years.push({ year: this.year, opening: layer.residents, closing: residents, changes: flows, transfers: layer.transfers || {} });
      for (const [key, amount] of Object.entries(flows)) layer.cumulative[key] = (layer.cumulative[key] || 0) + amount;
    }
    layer.residents = residents;
    layer.flows = {};
    layer.transfers = {};
  };
  P.laborPopulation = function (city, state) {
    const residents = Math.max(0, Math.floor(city.pop));
    const care = Math.min(0.20, Math.max(0, state.invMed || 0));
    const children = Math.floor(residents * (0.31 - care * 0.1));
    const elders = Math.floor(residents * (0.08 + care * 0.17));
    const workingAge = residents - children - elders;
    const workforce = Math.floor(workingAge * 0.79);
    city.laborPopulation = { year: this.year, residents, children, workingAge, elders, workforce };
    return workforce;
  };
  P.industryEnergy = function (city, state, coalDeposits) {
    const economy = city.eco;
    if (!economy.n[4]) { delete economy.energy; return; }
    const demand = economy.n[4] / 3;
    const wood = Math.min(Math.max(0, economy.p[1] - economy.n[1]), demand * 0.32);
    const region = this.environmentAt?.(city.x, city.y);
    const hydraulic = state.invs?.molino && region?.river ? Math.min(0.25, region.water * 0.3) * demand : 0;
    const human = Math.min(demand * 0.38, (city.labor?.industry || 0) * 0.035);
    const coal = state.era >= 6 && state.invs?.vapor ? coalDeposits * this.laborEffect(city, 'mining') * 5 : 0;
    economy.p[1] -= wood;
    const gross = human + wood + hydraulic + coal;
    const usable = human + wood * 0.75 + hydraulic + coal * 0.85;
    economy.energy = { year: this.year, demand, human, wood, hydraulic, coal, production: gross,
      loss: gross - usable, used: Math.min(demand, usable), unused: Math.max(0, usable - demand) };
  };

  P.recordMovement = function (origin, destination, cohorts, kind) {
    if (!this.finalFoundations || !kind) return;
    this.populationTransfer(kind, cohorts.reduce((total, group) => total + group.n, 0));
    for (const group of cohorts) {
      if (!(group.n > 0)) continue;
      this.recordDiaspora(origin, destination, group.cul, group.n, kind, group.rel);
    }
  };
  P.languageContactStep = function () {
    const world = data(this), observed = new Set();
    for (const route of this.routes) {
      if (route.dead || route.blocked || route.since > this.year - 5) continue;
      const [a, b] = [this.cities[route.a], this.cities[route.b]];
      if (!a?.alive || !b?.alive || a.culture === b.culture) continue;
      const ca = this.cultures[a.culture], cb = this.cultures[b.culture];
      if (ca.lang === cb.lang || this.peekRel(a.faction, b.faction)?.st === 'guerra') continue;
      const key = pair(ca.id, cb.id);
      if (observed.has(key)) continue;
      observed.add(key);
      const row = world.languages.get(key) || { communities: [ca.id, cb.id], first: this.year, pulses: 0 };
      row.last = this.year;
      row.pulses++;
      const mixed = this.shareOf(a, cb.id) * a.pop + this.shareOf(b, ca.id) * b.pop;
      row.overlap = Math.round(mixed);
      row.route = route.key;
      world.languages.set(key, row);
    }
  };
  P.hasTranslationContact = function (a, b) {
    if (!this.finalFoundations) return false;
    const row = this.finalFoundationsData?.languages.get(pair(a, b));
    return !!row && row.pulses >= 3 && row.overlap >= 10 && this.year - row.last <= 10;
  };

  P.researchArchives = function () {
    for (const [id, discovery] of Object.entries(this.firstInv || {})) {
      if (discovery.y > this.year - 5 || discovery.y < this.year - 40) continue;
      const author = this.chars[discovery.by], city = author && this.cities[author.city];
      if (!alive(author) || !city?.alive || author.technicalWorks?.some(work => this.manuscripts[work]?.technique === id)) continue;
      signal(this, 'tratados retrospectivos', 'autores vivos elegibles');
      const state = this.factions[city.faction];
      if (state?.era < 3 || !state?.invs?.[id] || !city.labor?.scholarship) {
        signal(this, 'tratados retrospectivos', 'sin conocimiento local o trabajo'); continue;
      }
      if (this.institutionOf(city.school)?.status !== 'active' || state.gold < 95) {
        signal(this, 'tratados retrospectivos', 'sin escuela o financiación'); continue;
      }
      const technique = PX.INV_BY[id], written = { y: this.year, n: 'Tratado sobre ' + technique.t, k: 'libro' };
      const work = this.registerManuscript(written, author, city, state);
      if (!work) continue;
      state.gold -= 12;
      work.discovery = { year: discovery.y, city: discovery.c, state: discovery.f };
      work.technique = id;
      (author.technicalWorks ||= []).push(work.id);
      signal(this, 'tratados retrospectivos', 'originales');
    }
  };
  P.distinguishHistory = function (kind, subject, event, refs) {
    if (!this.finalFoundations || event?.id == null || event.retracted || !alive(this.chars[subject])) return;
    const entries = data(this).distinctions;
    if (entries.some(row => row.kind === kind && row.subject === subject)) return;
    const row = { kind, subject, year: this.year, event: event.id, refs };
    entries.push(row);
    this.pinEvent(event.id);
    return row;
  };
  P.depositInBank = function (bank, house, amount) {
    const city = this.cities[bank?.city];
    if (!this.finalFoundations || !city?.alive || city.bank?.ledger !== bank.id || bank.closed != null ||
        this.institutionOfId(bank.institution)?.status !== 'active' || !house?.alive || !(amount > 0 && amount <= 35) ||
        house.wealth - amount < 120 || house.seat !== city.id && !house.branches.includes(city.id) ||
        bank.deposits?.some(row => row.house === house.id && row.status === 'vigente')) return false;
    const home = this.cities[house.seat];
    if (!home?.alive || this.peekRel(home.faction, city.faction)?.st === 'guerra') return false;
    house.wealth -= amount;
    bank.cash += amount;
    bank.deposited = (bank.deposited || 0) + amount;
    const deposit = { house: house.id, principal: amount, opened: this.year, due: this.year + 20,
      paid: 0, loss: 0, status: 'vigente' };
    (bank.deposits ||= []).push(deposit);
    signal(this, 'depósitos', 'constituidos');
    return deposit;
  };
  P.redeemDeposits = function (bank, liquidation = false) {
    for (const deposit of bank.deposits || []) {
      if (deposit.status !== 'vigente') continue;
      const holder = this.houses2?.[deposit.house];
      if (!liquidation && holder?.alive && this.year < deposit.due) continue;
      let receiver = holder;
      while (receiver && !receiver.alive && receiver.into != null) receiver = this.houses2[receiver.into];
      if (!liquidation && receiver?.alive && bank.cash < deposit.principal) continue;
      const payout = receiver?.alive ? Math.min(bank.cash, deposit.principal) : 0;
      if (payout) receiver.wealth += payout;
      bank.cash -= payout;
      bank.redeemed = (bank.redeemed || 0) + payout;
      deposit.paid = payout;
      deposit.loss = deposit.principal - payout;
      deposit.status = deposit.loss ? 'impago' : 'reembolsado';
      deposit.ended = this.year;
      signal(this, 'depósitos', deposit.status);
    }
  };
  P.bankDepositStep = function () {
    if (!this.urbanBanks?.length || !this.houses2?.length) return;
    const commerce = new Map();
    for (const house of this.houses2) if (house.alive && house.wealth >= 145) {
      for (const seat of new Set([house.seat, ...house.branches])) {
        if (!commerce.has(seat)) commerce.set(seat, []);
        commerce.get(seat).push(house);
      }
    }
    for (const bank of this.urbanBanks) {
      if (bank.closed != null || (this.year + 5 * bank.id) % 25) continue;
      const portfolio = bank.loans.some(loan => loan.status === 'vigente');
      if (!portfolio && bank.cash >= 35) continue;
      for (const house of commerce.get(bank.city) || []) {
        signal(this, 'depósitos', 'casas candidatas');
        const recent = bank.deposits?.some(row => row.house === house.id && this.year - row.opened < 40);
        if (!recent && this.depositInBank(bank, house, 25)) break;
      }
    }
  };
  P.guildTrainingStep = function () {
    for (const house of this.houses2 || []) {
      if (!house.alive || house.kind !== 'gremio' || house.wealth < 170) continue;
      const city = this.cities[house.seat], state = city && this.factions[city.faction];
      if (!city?.alive || !state?.alive || city.training?.until > this.year ||
          this.institutionOf(city.school)?.status !== 'active' || (city.labor?.scholarship || 0) < 3) continue;
      house.wealth -= 14;
      state.gold += 14;
      city.training = { guild: house.id, year: this.year, until: this.year + 15, paid: 14 };
      const event = this.log(1, 'economia', ['El gremio de ', this.rc(city), ' financia formación en la escuela local.']);
      city.training.event = event.id;
      this.historyRecord(event, { rule: 'guild.apprenticeship', primary: [ref('c', city.id), ref('f', state.id)] });
    }
  };
  P.prepareGuarantee = function (war, mediator, a, b, peace) {
    if (!this.finalFoundations || a.gold < 65 || b.gold < 65) return;
    const guarantees = data(this).guarantees, relation = this.peekRel(a.id, b.id);
    if (!relation || relation.guarantee != null) return;
    const bond = 8;
    a.gold -= bond; b.gold -= bond;
    const agreement = { id: guarantees.length, war: war.id, mediator: mediator.id, parties: [a.id, b.id],
      bond, held: bond * 2, returned: 0, losses: 0, created: this.year, expires: relation.truce, status: 'vigente' };
    guarantees.push(agreement);
    relation.guarantee = agreement.id;
    const event = this.log(2, 'diplomacia', [this.rf(a), ' y ', this.rf(b), ' depositan una garantía de tregua ante ', this.rf(mediator), '.']);
    this.historyRecord(event, { rule: 'diplomacy.guarantee', war: war.id, causes: [peace.id],
      primary: [ref('f', a.id), ref('f', b.id), ref('f', mediator.id)] });
    agreement.event = event.id;
  };
  P.settleGuarantee = function (agreement, breaker) {
    if (agreement.status !== 'vigente') return;
    const [a, b] = agreement.parties;
    for (const id of agreement.parties) {
      const state = this.factions[id];
      const share = breaker == null ? agreement.bond : id === breaker ? 0 : agreement.bond * 2;
      if (state?.alive) { state.gold += share; agreement.returned += share; }
      else agreement.losses += share;
    }
    agreement.held = 0;
    agreement.closed = this.year;
    agreement.status = breaker == null ? 'vencida' : 'incumplida';
    const relation = this.peekRel(a, b);
    if (relation?.guarantee === agreement.id) delete relation.guarantee;
    if (breaker == null) return;
    agreement.breaker = breaker;
    const event = this.log(2, 'diplomacia', [this.rf(this.factions[breaker]), ' rompe la tregua y pierde la garantía depositada.']);
    this.historyRecord(event, { rule: 'diplomacy.breach', causes: [agreement.event],
      primary: [ref('f', a), ref('f', b), ref('w', agreement.war)] });
  };
  const openWar = P.startWar;
  P.startWar = function (attackers, defenders, ...args) {
    const war = openWar.call(this, attackers, defenders, ...args);
    if (war?.active && this.finalFoundationsData) for (const a of war.att) for (const b of war.def) {
      const index = this.peekRel(a, b)?.guarantee;
      const agreement = this.finalFoundationsData.guarantees[index];
      if (agreement) this.settleGuarantee(agreement, this.year < agreement.expires ? a : null);
    }
    return war;
  };
  P.foundationsStep = function () {
    this.settlementCensus();
    if (this.agePower) this.powerYear();
    if (this.year % 5 === 0) {
      this.languageContactStep();
      this.researchArchives();
      this.bankDepositStep();
      if (this.year % 25 === 0) this.guildTrainingStep();
    }
    for (const agreement of data(this).guarantees) if (agreement.status === 'vigente' &&
        (this.year >= agreement.expires || agreement.parties.some(id => !this.factions[id]?.alive))) this.settleGuarantee(agreement);
  };

  P.administrativeAuthority = function (state) {
    const crown = this.chars[state.ruler], regent = this.chars[state.regency?.regent];
    const administration = alive(regent) && state.regency.king === state.ruler ? 'regencia' :
      alive(crown) ? 'titular' : state.cities.length ? 'vacancia' : 'extinción';
    return { size: state.cities.length, government: state.gov, administration,
      holder: administration === 'regencia' ? regent.id : alive(crown) ? crown.id : null,
      overlord: state.overlord, collective: !!PX.GOV[state.gov]?.elective };
  };
  const stateCard = U.pFaction;
  U.pFaction = function (state) {
    const html = stateCard.call(this, state);
    if (!this.sim.finalFoundations || !state?.alive) return html;
    const authority = this.sim.administrativeAuthority(state);
    return html + '<p>Administración · ' + authority.administration +
      (authority.holder == null ? '' : ' · ' + this.lp(this.sim.chars[authority.holder])) + '</p>';
  };
  const cityCard = U.pCity;
  U.pCity = function (city) {
    let html = cityCard.call(this, city);
    const labor = city?.laborPopulation, energy = city?.eco?.energy;
    if (labor) html += '<p>Estimación laboral · ' + PX.fmtNum(labor.workforce) + ' participantes de ' +
      PX.fmtNum(labor.workingAge) + ' residentes en edad de trabajar</p>';
    if (energy) html += '<p>Energía industrial · ' + PX.fmtNum(energy.used) + ' utilizadas de ' +
      PX.fmtNum(energy.demand) + ' requeridas</p>';
    return html;
  };
  const personCard = U.pChar;
  U.pChar = function (person) {
    const html = personCard.call(this, person);
    const titles = this.sim.finalFoundationsData?.distinctions.filter(row => row.subject === person?.id);
    return titles?.length ? html + '<p>Reconocimientos · ' + titles.map(row => row.kind + ' (' + row.year + ')').join(', ') + '</p>' : html;
  };
})();
