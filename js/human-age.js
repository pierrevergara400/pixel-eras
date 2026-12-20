/* Trabajo, crédito, transmisión y legitimidad en las reglas de The Human Age. */
(() => {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype;
  const reference = { agriculture: 0.43, mining: 0.10, industry: 0.12, trade: 0.08,
    services: 0.16, administration: 0.06, scholarship: 0.04 };
  const bankIndexes = new WeakMap();
  const counted = (sim, producer, outcome, count = 1) => sim.foundationExposure?.(producer, outcome, count);
  const alive = person => person && person.died == null;
  const ref = (k, id) => ({ k, id });

  P.allocateLabor = function (city, state) {
    const workforce = this.finalFoundations ? this.laborPopulation(city, state) : Math.max(0, Math.floor(city.pop * 0.48));
    const ecological = city.eco;
    const strain = 1 - (ecological?.sat?.[0] ?? 1);
    const constructionReserve = Math.min(workforce, 10, Math.floor(Math.sqrt(city.pop) / 5));
    const flexible = workforce - constructionReserve;
    const demands = {
      agriculture: reference.agriculture + strain * 0.25,
      mining: state.era >= 1 ? reference.mining : 0.03,
      industry: state.era >= 5 ? reference.industry : 0.02,
      trade: reference.trade + Math.min(0.04, (city.routesN || 0) * 0.005),
      services: reference.services, administration: reference.administration,
      scholarship: city.school ? reference.scholarship + (this.finalFoundations && city.training?.until > this.year ? 0.02 : 0) : 0,
    };
    const total = Object.values(demands).reduce((sum, value) => sum + value, 0);
    const labor = { year: this.year, workforce, constructionReserve, construction: 0 };
    const shares = Object.entries(demands).map(([key, demand]) => {
      const quota = flexible * demand / total;
      labor[key] = Math.floor(quota);
      return { key, remainder: quota - labor[key] };
    });
    const assigned = shares.reduce((sum, { key }) => sum + labor[key], 0);
    shares.sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < flexible - assigned; i++) labor[shares[i].key]++;
    city.labor = labor;
    return labor;
  };
  P.laborEffect = function (city, sector) {
    const labor = city?.labor;
    if (!labor) return 1;
    const baseline = (labor.workforce - labor.constructionReserve) * reference[sector];
    // Reglas 12: el personal de instalaciones no trabaja a la vez en el resto de su sector.
    const assigned = this.agePower ? labor.facility?.[sector] || 0 : 0;
    return baseline > 0 ? Math.min(1, (labor[sector] - assigned) / baseline) : 0;
  };

  P.capitalizeBank = function (city) {
    const source = city?.alive && city.bank, state = source && this.factions[city.faction];
    const institution = source && this.institutionOf(source);
    if (!this.humanAge || !state?.alive || source.ledger != null) return;
    counted(this, 'capital bancario', 'candidatos');
    if (institution?.status !== 'active' || this.institutionMode() !== 'active') {
      counted(this, 'capital bancario', 'sin institución activa'); return;
    }
    if (state.gold < 220) { counted(this, 'capital bancario', 'tesoro insuficiente'); return; }
    const banks = this.urbanBanks ||= [];
    counted(this, 'capital bancario', 'capitalizados');
    const equity = Math.min(60, Math.floor(state.gold * 0.15));
    state.gold -= equity;
    const bank = { id: banks.length, city: city.id, owner: state.id, institution: institution.id, since: this.year,
      equity, cash: equity, income: 0, losses: 0, returned: 0, loans: [] };
    source.ledger = bank.id;
    banks.push(bank);
    return bank;
  };
  P.bankWorkCredit = function (work, state, city, amount, purpose) {
    if (!this.humanAge) return false;
    counted(this, 'crédito', 'consultas');
    const reject = reason => { counted(this, 'crédito', reason); return false; };
    if (!(amount > 0 && amount <= 24)) return reject('importe fuera de rango');
    if (state.brokeUntil > this.year || state.noCredit > this.year) return reject('crédito suspendido');
    if (work.contracts?.some(loan => loan.status === 'vigente')) return reject('contrato vigente');
    counted(this, 'crédito', 'necesidades válidas');
    const bank = this.urbanBanks?.[city.bank?.ledger];
    if (!bank || bank.closed != null || bank.owner !== state.id) return reject('sin banco local capitalizado');
    const deposits = this.finalFoundations ? (bank.deposits || []).reduce((total, row) =>
      total + (row.status === 'vigente' ? row.principal : 0), 0) : 0;
    if (bank.cash < 20 + deposits * 0.4 + amount) return reject('reserva insuficiente');
    if (this.institutionOfId(bank.institution)?.status !== 'active') return reject('institución inactiva');
    if (this.debtOf(state).tot + amount > Math.max(35, state.income * 8)) return reject('límite de deuda');
    counted(this, 'crédito', 'concedidos');
    const loan = { id: work.contracts?.length || 0, f: state.id, amt: amount, y: this.year, project: work.id,
      bank: bank.id, principal: amount, paid: 0, interest: 0, purpose, missed: 0, status: 'vigente' };
    bank.cash -= amount;
    state.gold += amount;
    bank.loans.push(loan);
    (work.contracts ||= []).push(loan);
    return true;
  };
  const merchantCredit = P.workCredit;
  P.workCredit = function (...args) {
    return merchantCredit.apply(this, args) || this.bankWorkCredit(...args);
  };
  P.bankOwnerIndex = function () {
    const banks = this.urbanBanks;
    let index = bankIndexes.get(this);
    if (index?.source === banks && index.count === banks.length) return index.owners;
    index = { source: banks, count: banks.length, owners: new Map() };
    for (const bank of banks) {
      if (!index.owners.has(bank.owner)) index.owners.set(bank.owner, []);
      index.owners.get(bank.owner).push(bank);
    }
    bankIndexes.set(this, index);
    return index.owners;
  };
  const merchantDebt = P.debtOf;
  P.debtOf = function (state) {
    const result = merchantDebt.call(this, state);
    if (!this.urbanBanks?.length) return result;
    const id = typeof state === 'object' ? state.id : state;
    result.bank = 0;
    for (const bank of this.bankOwnerIndex().get(id) || []) if (bank.closed == null) {
      for (const loan of bank.loans) if (loan.status === 'vigente') result.bank += loan.amt;
    }
    result.tot += result.bank;
    return result;
  };
  P.urbanBankStep = function () {
    for (const bank of this.urbanBanks || []) {
      if (bank.closed != null) continue;
      const city = this.cities[bank.city], state = this.factions[bank.owner];
      const liquidation = !state?.alive || !city?.alive || city.bank?.ledger !== bank.id;
      for (const loan of bank.loans) {
        if (loan.status !== 'vigente' || !liquidation && this.year - loan.y < 5) continue;
        const interest = loan.amt * 0.03;
        if (state?.alive && !(state.brokeUntil > this.year) && state.gold >= 80 + loan.amt + interest) {
          state.gold -= loan.amt + interest;
          bank.cash += loan.amt + interest;
          bank.income += interest;
          loan.paid += loan.amt;
          loan.interest += interest;
          loan.amt = 0;
          loan.status = 'pagado';
          counted(this, 'crédito', 'pagados');
        } else if (liquidation || ++loan.missed >= 5) {
          bank.losses += loan.amt;
          loan.loss = loan.amt;
          loan.amt = 0;
          loan.status = 'impago';
          counted(this, 'crédito', 'impagos');
        }
        if (loan.status !== 'vigente') loan.ended = this.year;
      }
      if (this.finalFoundations) this.redeemDeposits(bank, liquidation);
      if (liquidation) {
        counted(this, 'capital bancario', 'liquidaciones');
        const recipient = state?.alive ? state : city?.alive ? this.factions[city.faction] : null;
        if (recipient?.alive) { recipient.gold += bank.cash; bank.returned = bank.cash; }
        else bank.losses += bank.cash;
        bank.cash = 0;
        bank.closed = this.year;
      }
    }
    for (const city of this.cities) if (city.alive && city.bank && city.bank.ledger == null) this.capitalizeBank(city);
  };

  P.documentTechnique = function (author, city, state, technique) {
    const discovery = this.firstInv?.[technique.k];
    if (!this.humanAge) return;
    counted(this, 'documentación técnica', 'candidatos');
    if (discovery?.by !== author.id || discovery.c !== city.id || discovery.f !== state.id || discovery.y !== this.year) {
      counted(this, 'documentación técnica', 'autoría o sede sin evidencia'); return;
    }
    if (state.era < 3 || city.labor?.scholarship === 0) {
      counted(this, 'documentación técnica', state.era < 3 ? 'era insuficiente' : 'sin capacidad intelectual'); return;
    }
    if (author.technicalWorks?.some(id => this.manuscripts[id]?.technique === technique.k)) return;
    counted(this, 'documentación técnica', 'solicitudes de manuscrito');
    const written = { y: this.year, n: 'Tratado sobre ' + technique.t, k: 'libro' };
    const record = this.registerManuscript(written, author, city, state);
    if (record) {
      counted(this, 'documentación técnica', 'originales');
      record.technique = technique.k;
      (author.technicalWorks ||= []).push(record.id);
    } else counted(this, 'documentación técnica',
      this.institutionOf(city.school)?.status !== 'active' ? 'sin escuela activa' : 'sin financiación o ejemplar');
    return record;
  };
  P.studyTechnique = function (work, copy) {
    const technique = PX.INV_BY[work?.technique];
    const city = this.cities[copy?.city], state = city && this.factions[city.faction];
    const school = city?.school && this.institutionOf(city.school);
    const origin = this.firstInv?.[work?.technique];
    const account = work?.discovery || { year: work?.year, city: work?.city };
    if (!this.humanAge || !technique || !copy || copy.manuscript !== work.id || !work.copies.includes(copy.id) ||
        this.artifacts[copy.id] !== copy || copy.lost || !city?.alive || !state?.alive ||
        origin?.by !== work.author || origin.c !== account.city || origin.y !== account.year ||
        (work.discovery && origin.f !== account.state) ||
        school?.status !== 'active' || school.seat !== city.id || !city.labor?.scholarship ||
        state.era < technique.e || state.invs?.[technique.k] ||
        !(state.lostInv?.[technique.k] || this.kno?.lost?.[technique.k] && !this.kno.lost[technique.k].back) ||
        state.gold < 105 || this.year - work.year < 15) return false;
    const cost = 20 + technique.e * 3;
    state.gold -= cost;
    this.learn(state, technique, -1, null, copy);
    state.invs[technique.k].document = copy.id;
    state.invs[technique.k].researchCost = cost;
    const event = this.log(2, 'tecnologia', ['En ', this.rc(city), ' el estudio de ', this.ra(copy),
      ' permite recuperar ', technique.t, '.']);
    this.historyRecord(event, { rule: 'manuscript.rediscovery', primary: [ref('a', copy.id), ref('c', city.id), ref('f', state.id)] });
    return true;
  };

  P.mentorStep = function () {
    counted(this, 'mentoría', 'pulsos');
    const byCity = new Map();
    for (const id of this.figures || []) {
      const person = this.chars[id];
      if (!alive(person) || !['sabio', 'filosofo'].includes(person.fig?.k)) continue;
      const city = this.cities[person.city];
      counted(this, 'mentoría', 'figuras candidatas');
      if (!city?.alive || this.institutionOf(city.school)?.status !== 'active') {
        counted(this, 'mentoría', 'sin escuela activa'); continue;
      }
      if (!city.labor?.scholarship) { counted(this, 'mentoría', 'sin capacidad'); continue; }
      if (!byCity.has(city.id)) byCity.set(city.id, []);
      byCity.get(city.id).push(person);
    }
    for (const [id, scholars] of byCity) {
      const city = this.cities[id], state = this.factions[city.faction];
      const master = scholars.find(person => this.age(person) >= 40 && person.fig.works.length >= 2);
      const pupil = scholars.find(person => !person.mentor && this.age(person) <= 32);
      if (!master) { counted(this, 'mentoría', 'sin maestro con obra'); continue; }
      if (!pupil) { counted(this, 'mentoría', 'sin discípulo elegible'); continue; }
      if (state.gold < 115) { counted(this, 'mentoría', 'tesoro insuficiente'); continue; }
      if (city.labor.scholarship < 2) { counted(this, 'mentoría', 'capacidad insuficiente'); continue; }
      counted(this, 'mentoría', 'efectuadas');
      state.gold -= 10;
      pupil.mentor = { by: master.id, city: id, year: this.year, work: master.fig.works[0] };
      (master.disciples ||= []).push(pupil.id);
      pupil.lea += 1;
      const event = this.log(1, 'cultura', [this.rp(pupil), ' estudia con ', this.rp(master), ' en ', this.rc(city), '.']);
      this.historyRecord(event, { rule: 'school.mentorship', primary: [ref('p', pupil.id), ref('p', master.id), ref('c', id)] });
    }
  };
  // Índice reconstruible por combinación de procedencia. Conserva la primera fila coincidente y el orden del registro.
  const communityIndexes = new WeakMap();
  const communityKey = (origin, culture, kind, religion) => origin + '|' + culture + '|' + kind + '|' + religion;
  const communityIndex = communities => {
    let index = communityIndexes.get(communities);
    if (index?.length === communities.length) return index;
    index = { length: communities.length, rows: new Map() };
    for (const item of communities) {
      const key = communityKey(item.origin, item.culture, item.kind ?? 'mercantil', item.religion ?? null);
      if (!index.rows.has(key)) index.rows.set(key, item);
    }
    communityIndexes.set(communities, index);
    return index;
  };
  P.recordDiaspora = function (origin, destination, culture, people, kind = "mercantil", religion = null) {
    const communities = destination.diasporas ||= [];
    const index = this.finalFoundations ? communityIndex(communities) : null;
    const key = index && communityKey(origin.id, culture, kind, religion);
    let row = index ? index.rows.get(key) : communities.find(item => item.origin === origin.id && item.culture === culture);
    if (!row && (this.finalFoundations || communities.length < 32)) {
      row = { origin: origin.id, culture, first: this.year, arrived: 0, returned: 0 };
      if (this.finalFoundations) { row.kind = kind; row.religion = religion; }
      communities.push(row);
      if (index) { index.rows.set(key, row); index.length = communities.length; }
    }
    if (!row) return;
    row.arrived += people;
    row.last = this.year;
  };
  P.diasporaReturnStep = function () {
    const routes = new Set();
    for (const rt of this.routes) if (!rt.dead && !rt.blocked) {
      routes.add(Math.min(rt.a, rt.b) + '/' + Math.max(rt.a, rt.b));
    }
    for (const city of this.cities) if (city.alive && city.diasporas) {
      for (const row of city.diasporas) {
        // Una comunidad sin residentes pendientes de retorno es histórica: se conserva sin evaluarse.
        if (!(row.arrived - row.returned > 0)) continue;
        const home = this.cities[row.origin];
        if (!home?.alive || home.culture !== row.culture || home.stability < city.stability + 0.12 ||
            this.year - row.first < 20 || this.year - (row.lastReturn ?? -1000) < 40 ||
            this.peekRel(home.faction, city.faction)?.st === 'guerra' ||
            !routes.has(Math.min(city.id, home.id) + '/' + Math.max(city.id, home.id))) continue;
        const people = Math.min((row.arrived - row.returned) * 0.2, city.pop * this.shareOf(city, row.culture) * 0.05);
        const moved = this.movePeople(city, home, row.culture, this.finalFoundations ? row.religion : null, people);
        if (this.finalFoundations) this.populationTransfer('retorno', moved);
        if (!(moved > 0)) continue;
        row.returned += moved;
        row.lastReturn = this.year;
        if (moved < 25 || row.event != null) continue;
        const event = this.log(1, 'pueblos', ['Parte de la comunidad de ', this.rc(city), ' regresa a ', this.rc(home), '.']);
        row.event = event.id;
        this.historyRecord(event, { rule: 'diaspora.return', primary: [ref('c', city.id), ref('c', home.id)] });
      }
    }
  };
  P.exileSupport = function (exile, claimant, seat, owner, host) {
    const spouse = this.chars[claimant.spouse], ruler = this.chars[host.ruler], incumbent = this.chars[owner.ruler];
    const marriage = alive(spouse) && alive(ruler) && spouse.spouse === claimant.id &&
      (spouse.id === ruler.id || spouse.father === ruler.id || spouse.mother === ruler.id);
    const crisis = !alive(incumbent) || this.age(incumbent) < 16 || seat.stability < 0.42;
    if (!crisis || this.shareOf(seat, exile.cul) < 0.4) return 0;
    const general = host.generals.map(id => this.chars[id]).find(person => alive(person) && person.court === host.id &&
      person.house === claimant.house && person.id !== claimant.id && person.house >= 0);
    const foreignSupport = owner !== host && (this.peekRel(host.id, owner.id)?.st === 'guerra' || marriage);
    if (!marriage && !general || owner !== host && !foreignSupport) return 0;
    exile.support = { year: this.year, claimant: claimant.id, court: host.id, spouse: marriage ? spouse.id : null,
      general: general?.id ?? null, house: claimant.house, priorState: exile.fid, seat: seat.id };
    return (marriage ? 0.04 : 0) + (general ? 0.03 : 0);
  };
  P.documentedLegitimacy = function (state, ruler) {
    if (this.mythology?.mode !== 'active' || !alive(ruler) || ruler.how !== 'restauracion') return 0;
    const seat = this.cities[state.capital];
    if (!seat?.alive || seat.culture !== state.culture) return 0;
    return this.legendsAt(seat.id).some(legend => legend.versions.some(version => version.city === seat.id &&
      version.culture === seat.culture && version.document != null && version.forgotten == null &&
      version.epithet?.person === ruler.id && version.epithet.event != null &&
      this.getEvent(version.epithet.event)?.parts)) ? 3 : 0;
  };
  P.mediateWar = function (war, attacker, defender) {
    counted(this, 'mediación', 'consultas');
    const reject = reason => { counted(this, 'mediación', reason); return false; };
    if (!war.active || this.year - war.start < 6 || (this.year + war.id) % 5) return reject('fuera de ventana');
    if (Math.abs(war.score) > 18 || Math.min(war.exA, war.exD) < 0.22) return reject('desequilibrio o desgaste insuficiente');
    if (this.armies.some(army => army.war === war.id && army.siege)) return reject('asedio en curso');
    counted(this, 'mediación', 'guerras elegibles');
    const participants = new Set([...war.att, ...war.def]);
    const capital = state => this.cities[state.capital];
    const understands = (third, side) => third.neighbors.includes(side.id) || third.partners?.has(side.id);
    const mediator = attacker.neighbors.concat([...(attacker.partners || [])]).map(id => this.factions[id]).find(state => {
      const ruler = state && this.chars[state.ruler];
      counted(this, 'mediación', 'terceros examinados');
      if (!state?.alive || participants.has(state.id) || state.wars || state.overlord >= 0) return reject('tercero no neutral');
      if (!alive(ruler) || !ruler.traits.includes('diplomatico')) return reject('sin gobernante diplomático');
      if (state.gold < 100 || !capital(state)?.alive) return reject('recursos o sede insuficientes');
      if (!understands(state, attacker) || !understands(state, defender)) return reject('sin contacto con ambos');
      return [attacker, defender].every(side => {
          const relation = this.peekRel(state.id, side.id);
          return (relation && relation.st !== 'guerra' && relation.op >= 20) || reject('relación insuficiente');
        });
    });
    if (!mediator) return reject('sin acuerdo elegible');
    counted(this, 'mediación', 'tratados');
    mediator.gold -= 12;
    this.endWar(war, 'white');
    war.mediation = { by: mediator.id, year: this.year, cost: 12 };
    const event = this.log(2, 'diplomacia', [this.rf(mediator), ' media en la paz entre ', this.rf(attacker), ' y ', this.rf(defender), '.']);
    this.historyRecord(event, { rule: 'diplomacy.mediation', war: war.id,
      primary: [ref('f', mediator.id), ref('f', attacker.id), ref('f', defender.id)] });
    if (this.finalFoundations) {
      this.prepareGuarantee(war, mediator, attacker, defender, event);
      this.distinguishHistory('Pacificador', mediator.ruler, event, [ref('f', mediator.id), ref('w', war.id)]);
    }
    return true;
  };
  P.humanAgeStep = function () {
    let dissolved = false;
    for (const state of this.factions) if (state.alive && !state.cities.length && !alive(this.chars[state.ruler])) {
      this.destroyFaction(state);
      dissolved = true;
    }
    if (dissolved) this.armies = this.armies.filter(army => this.factions[army.f]?.alive);
    if (this.year % 5 === 0) this.urbanBankStep();
    if (this.year % 10 === 3) this.mentorStep();
    if (this.year % 25 !== 13) return;
    this.diasporaReturnStep();
    for (const work of this.manuscripts || []) if (work.technique) {
      for (const id of work.copies) this.studyTechnique(work, this.artifacts[id]);
    }
  };

  const artifact = U.pArtifact;
  U.pArtifact = function (copy) {
    const html = artifact.call(this, copy);
    const technology = PX.INV_BY[this.sim.manuscripts?.[copy?.manuscript]?.technique];
    return technology ? html + '<p>Técnica descrita · ' + String(technology.n).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;') + '</p>' : html;
  };
  const cityCard = U.pCity;
  U.pCity = function (city) {
    let html = cityCard.call(this, city);
    const bank = this.sim.urbanBanks?.[city?.bank?.ledger];
    if (bank) {
      const receivables = bank.loans.reduce((sum, loan) => sum + loan.amt, 0);
      html += '<details><summary>Balance bancario</summary><dl><dt>Caja</dt><dd>' + PX.fmtNum(bank.cash) +
        '</dd><dt>Cartera</dt><dd>' + PX.fmtNum(receivables) + '</dd><dt>Ingresos</dt><dd>' + PX.fmtNum(bank.income) +
        '</dd><dt>Pérdidas</dt><dd>' + PX.fmtNum(bank.losses) + '</dd></dl></details>';
    }
    if (city?.diasporas?.length) {
      html += '<details><summary>Comunidades de origen documentado</summary><ul>' + city.diasporas.map(row =>
        '<li>' + this.lu(this.sim.cultures[row.culture]) + ' · ' + this.lc(this.sim.cities[row.origin]) +
        '<br>Llegadas registradas ' + PX.fmtNum(row.arrived) + ' · Retornos ' + PX.fmtNum(row.returned) + '</li>').join('') +
        '</ul></details>';
    }
    return html;
  };
  const personCard = U.pChar;
  U.pChar = function (person) {
    let html = personCard.call(this, person);
    if (person?.mentor) {
      html += '<p>Estudió con ' + this.lp(this.sim.chars[person.mentor.by]) + ' en ' +
        this.lc(this.sim.cities[person.mentor.city]) + ' · ' + person.mentor.year + '</p>';
    }
    if (person?.disciples?.length) {
      html += '<p>Discípulos · ' + person.disciples.map(id => this.lp(this.sim.chars[id])).join(', ') + '</p>';
    }
    if (person?.technicalWorks?.length) {
      html += '<p>Tratados técnicos · ' + person.technicalWorks.map(id => {
        const work = this.sim.manuscripts[id];
        return this.la(this.sim.artifacts[work.copies[0]]);
      }).join(', ') + '</p>';
    }
    return html;
  };
})();
