"use strict";

const producerNames = {
  allocateLabor: "asignación laboral",
  urbanBankStep: "banca urbana",
  debtOf: "consulta de deuda",
  bankWorkCredit: "crédito bancario",
  recordDiaspora: "registro de diáspora",
  diasporaReturnStep: "retornos de diáspora",
  mentorStep: "mentoría",
  mediateWar: "mediación",
  documentTechnique: "documentación técnica",
  studyTechnique: "estudio técnico",
  manuscriptStep: "custodia manuscrita",
  documentedLegitimacy: "legitimidad documentada",
  strategyStep: "planes nacionales",
  institutionStep: "mantenimiento institucional",
  personIndex: "índice de personas",
  bankOwnerIndex: "índice de bancos",
  foundationsStep: "fundamentos",
  econStep: "economía",
  movePeople: "traslados de cohortes",
  receiveCohorts: "recepción de cohortes",
  historyRecord: "archivo causal",
  historyCommit: "consolidación histórica",
  updateCharacters: "personajes",
  updateFactions: "estados",
  updateCities: "ciudades",
  environmentStep: "ambiente",
  tradeStep: "comercio",
  buildGrid: "índice espacial",
  demographyStep: "demografía por cohortes",
  powerYear: "cierre demográfico anual",
  populationAuthority: "autoridad de población",
  reconcileAges: "conciliación de edades",
  powerHealth: "salud pública",
  powerMarketStart: "extracción y transporte de combustible",
  powerGrid: "red y despacho energético",
  powerAfterMarket: "energía, salud y crisis",
  foundationsStep: "cimientos finales",
  humanAgeStep: "era humana",
  settlementCensus: "censo de asentamientos",
};

function instrument(sim, config) {
  const timings = {}, exposures = {};
  if (config.profileHuman) {
    for (const [method, name] of Object.entries(producerNames)) {
      const previous = sim[method];
      if (!previous) continue;
      const row = timings[name] = { calls: 0, totalMs: 0, selfMs: 0 };
      sim[method] = function (...args) {
        const begin = performance.now(), outer = current;
        const frame = { children: 0 };
        current = frame;
        try { return previous.apply(this, args); }
        finally {
          const elapsed = performance.now() - begin;
          current = outer;
          if (outer) outer.children += elapsed;
          row.calls++;
          row.totalMs += elapsed;
          row.selfMs += elapsed - frame.children;
        }
      };
    }
  }
  let current = null;
  if (config.exposure) sim.foundationExposure = (producer, outcome, n = 1) => {
    const row = exposures[producer] ||= {};
    row[outcome] = (row[outcome] || 0) + n;
  };
  return { timings, exposures };
}

const living = person => person && person.died == null;
const personState = person => person ? person.died == null ? "vivo" : "fallecido" : "ausente";

function politicalRecorder(sim) {
  const pending = new Map(), rows = [], counts = {};
  return {
    rows, counts,
    year(includeOffices) {
      for (const [id, row] of pending) {
        const state = sim.factions[id], holder = sim.chars[state.ruler], regent = sim.chars[state.regency?.regent];
        if (!state.alive || living(holder) || living(regent)) {
          row.resolution = { year: sim.year, person: living(holder) ? holder.id : living(regent) ? regent.id : null,
            how: !state.alive ? "extinción" : living(holder) ? holder.how || "titular restituido" : "regencia" };
          pending.delete(id);
        }
      }
      for (const state of sim.factions) if (state.alive) {
        const holder = sim.chars[state.ruler], regent = sim.chars[state.regency?.regent];
        if (!living(holder) && !pending.has(state.id)) {
          const category = !state.cities.length ? "estado en extinción" : living(regent) ? "regencia" :
            state.ruler < 0 ? "interregno sin autoridad registrada" : "referencia inválida";
          counts[category] = (counts[category] || 0) + 1;
          const row = { year: sim.year, state: state.id, office: "soberanía", person: state.ruler,
            life: personState(holder), government: state.gov, cities: [...state.cities],
            succession: living(regent) ? { kind: "regencia", person: regent.id } :
              { kind: sim.isElective(state) ? "elección" : "dinastía", house: state.house, heir: state.heir },
            category, death: holder?.died ?? null, cause: holder?.cause ?? null, resolution: null };
          pending.set(state.id, row);
          rows.push(row);
        }
        if (!includeOffices) continue;
        const check = (office, id, city = null) => {
          if (!(id >= 0) || living(sim.chars[id])) return;
          const category = "referencia de " + office;
          counts[category] = (counts[category] || 0) + 1;
          if ((counts[category] || 0) <= 12) rows.push({ year: sim.year, state: state.id, office,
            person: id, life: personState(sim.chars[id]), cities: city ? [city.id] : [...state.cities],
            succession: office === "regente" ? "sustitución de regencia" : "productor de origen",
            cause: sim.chars[id]?.cause ?? null, resolution: null });
        };
        check("regente", state.regency?.regent);
        for (const id of state.generals || []) check("general en nómina", id);
        for (const id of state.cities) {
          const city = sim.cities[id];
          check("gobernador", city.governor, city);
        }
      }
      if (!includeOffices) return;
      for (const army of sim.armies) if (army.general >= 0 && !living(sim.chars[army.general])) {
        counts["mando de ejército"] = (counts["mando de ejército"] || 0) + 1;
        if (counts["mando de ejército"] <= 12) rows.push({ year: sim.year, state: army.f, army: army.id,
          office: "mando de ejército", person: army.general, life: personState(sim.chars[army.general]),
          cities: [army.origin, army.target], succession: "mando efectivo sin bonificación del titular",
          cause: sim.chars[army.general]?.cause ?? null, resolution: null });
      }
      for (const religion of sim.religions) if (religion.alive && religion.pope >= 0 && !living(sim.chars[religion.pope])) {
        counts["referencia religiosa"] = (counts["referencia religiosa"] || 0) + 1;
        if (counts["referencia religiosa"] <= 12) rows.push({ year: sim.year, religion: religion.id,
          office: "pontífice", person: religion.pope, life: personState(sim.chars[religion.pope]), resolution: null });
      }
      for (const row of sim.institutions?.rows || []) if (row.status === "active" && row.source.head >= 0 &&
          !living(sim.chars[row.source.head])) {
        counts["responsable institucional"] = (counts["responsable institucional"] || 0) + 1;
        if (counts["responsable institucional"] <= 12) rows.push({ year: sim.year, institution: row.id,
          cities: row.seat >= 0 ? [row.seat] : [], office: "responsable institucional",
          person: row.source.head, life: personState(sim.chars[row.source.head]), resolution: null });
      }
    },
  };
}

module.exports = { instrument, politicalRecorder };
