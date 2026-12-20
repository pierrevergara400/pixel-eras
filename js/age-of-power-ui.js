/* Pixel Eras 1.9.0 · The Age of Power · interfaz: sprites de instalaciones, capas de energía y población, fichas. */
(() => {
  'use strict';
  const U = PX.UI.prototype, R = PX.Renderer.prototype, GW = PX.GreatWorks;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const link = (k, id, label) => `<a href="#" class="lk" data-k="${k}" data-id="${id}">${esc(label)}</a>`;
  const num = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });
  const pct = v => v == null ? '—' : Math.round(v * 100) + ' %';
  const list = items => items.length ? '<ul>' + items.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  const POWER = new Set(PX.POWER_FACILITIES || []);

  // ═════════ sprites de 9×9 píxeles: forma por tipo, color por estado; se crean una vez por combinación y se reutilizan
  const glyphs = {
    watermill: ['000111000','001000100','010010010','010111010','010010010','001000100','000111000','111111111','010101010'],
    windmill: ['100000001','010000010','001010100','000111000','001111100','000111000','000111000','001111100','001111100'],
    colliery: ['000010000','000111000','001101100','011000110','000000000','111000111','101000101','111111111','100000001'],
    steamworks: ['011000000','011011000','001011000','000001100','011111110','010101010','011111110','010101010','111111111'],
    factory: ['100100100','110110110','111111111','101010101','111111111','101010101','111111111','100010001','111111111'],
    depot: ['000000000','011111110','010000010','011111110','010000010','011111110','010000010','011111110','111111111'],
    station: ['000000000','011111110','010101010','011111110','000000000','111111111','010000010','111111111','010000010'],
    oilfield: ['000010000','000111000','000101000','001101100','001000100','011111110','010000010','110000011','111111111'],
    hydroplant: ['111111111','100000001','111111111','001111100','001010100','001111100','011010110','110101011','101010101'],
    thermalplant: ['010000010','010000010','011000110','011101110','011111110','010101010','011111110','010101010','111111111'],
    grid: ['000010000','000111000','001010100','011111110','000010000','000111000','001010100','010010010','100010001'],
    hospital: ['000000000','011111110','010010010','010111010','010010010','011111110','010101010','011111110','111111111'],
    foundation: ['000000000','000000000','100000001','110000011','101000101','111111111','010000010','111111111','000000000'],
    ruin: ['000000000','100000000','110000100','110001100','100101110','101101010','111111011','111111111','000000000'],
  };
  const tint = { watermill: '#86c9e8', windmill: '#e9dfb2', colliery: '#9b9aa7', steamworks: '#e2a66b', factory: '#d9876a',
    depot: '#c7b07a', station: '#b6a3d9', oilfield: '#7b6f8f', hydroplant: '#6fc3d9', thermalplant: '#f08a5d', grid: '#f2d35b', hospital: '#f3f0ea' };
  const condition = { construction: '#e8b04f', closed: '#8a8482', abandoned: '#7d6a5c', damaged: '#d4574b', restored: '#7fe0a0' };
  const atlas = new Map();
  function facilityState(p) {
    if (p.status === 'destroyed') return 'ruina';
    if (p.completed == null) return p.status === 'abandoned' ? 'abandonada' : 'construcción';
    if (p.status === 'abandoned') return 'abandonada';
    if (!GW.operating(p)) return p.condition < 0.34 && p.status === 'operational' ? 'dañada' : 'cerrada';
    if (p.condition < 0.55) return 'dañada';
    return p.restorations > 0 ? 'restaurada' : 'operativa';
  }
  PX.powerFacilityState = facilityState;
  function sprite(type, state) {
    const key = type + '/' + state;
    let canvas = atlas.get(key);
    if (canvas) return canvas;
    const shape = state === 'ruina' ? 'ruin' : state === 'construcción' ? 'foundation' : type;
    canvas = document.createElement('canvas'); canvas.width = canvas.height = 11;
    const g = canvas.getContext('2d');
    const dots = (glyphs[shape] || glyphs.factory).flatMap((row, y) => [...row].flatMap((px, x) => px === '1' ? [[x, y]] : []));
    g.fillStyle = '#21181d';
    for (const [x, y] of dots) g.fillRect(x, y, 3, 3);
    const color = { construcción: condition.construction, cerrada: condition.closed, abandonada: condition.abandoned, ruina: condition.abandoned }[state] || tint[type] || '#ddd';
    g.fillStyle = color;
    for (const [x, y] of dots) g.fillRect(x + 1, y + 1, 1, 1);
    if (state === 'dañada') { g.fillStyle = condition.damaged; g.fillRect(8, 0, 3, 3); }
    if (state === 'restaurada') { g.fillStyle = condition.restored; g.fillRect(8, 0, 3, 3); }
    if (state === 'operativa' && (type === 'steamworks' || type === 'thermalplant' || type === 'factory')) { g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 2, 1); }
    atlas.set(key, canvas);
    return canvas;
  }
  const ring = [[-8, -7], [8, -7], [-9, 0], [9, 0], [-7, 8], [7, 8]];
  const details = R.drawCityDetails;
  R.drawCityDetails = function (ctx, city, state, k) {
    details?.call(this, ctx, city, state, k);
    const s = this.sim;
    if (!s.agePower || !s.greatWorks) return;
    const rows = s.greatWorksAt(city.id).filter(p => POWER.has(p.type));
    if (!rows.length) return;
    const x = (city.x + 0.5) * PX.T, y = (city.y + 0.5) * PX.T;
    rows.sort((a, b) => a.id - b.id).slice(0, ring.length).forEach((p, i) => {
      const size = 7 * k;
      ctx.drawImage(sprite(p.type, facilityState(p)), x + ring[i][0] * k - size / 2, y + ring[i][1] * k - size / 2, size, size);
    });
  };
  const glyph = PX.drawWorkGlyph;
  PX.drawWorkGlyph = function (ctx, work, x, y, size) {
    if (!POWER.has(work.type)) return glyph?.(ctx, work, x, y, size);
    ctx.drawImage(sprite(work.type, facilityState(work)), x - size / 2, y - size / 2, size, size);
  };

  // ═════════ capas del mapa
  const layers = {
    'power-energy': ['Energía industrial', 'Disco · demanda de la ciudad · Rojo · sin suministro · Verde · demanda cubierta'],
    'power-industry': ['Producción industrial', 'Disco · manufacturas producidas en el último pulso económico'],
    'power-supply': ['Suministro de combustible', 'Líneas · envíos de carbón (gris) y petróleo (violeta) · Disco · reserva almacenada'],
    'power-dependence': ['Dependencia energética', 'Azul · autosuficiente · Naranja · combustible importado de otros Estados'],
    'power-health': ['Salud pública', 'Rojo · índice bajo · Verde · índice alto · Anillo blanco · cobertura hospitalaria'],
    'power-demography': ['Demografía', 'Amarillo · población joven · Violeta · población envejecida · Disco · habitantes'],
    'power-migration': ['Migración', 'Líneas · desplazamientos recientes (verde · migración, naranja · refugio) · Disco · diásporas residentes'],
  };
  const ratioColor = r => `hsl(${Math.round(120 * Math.max(0, Math.min(1, r)))} 70% 48%)`;
  function cityLayer(ctx, s, key, T) {
    for (const c of s.cities) {
      if (!c.alive) continue;
      const x = (c.x + 0.5) * T, y = (c.y + 0.5) * T, state = s.factions[c.faction];
      let r = 0, color = null, outline = null;
      if (key === 'power-energy') {
        const e = c.eco?.energy;
        if (!e?.demand) continue;
        r = 2 + Math.sqrt(e.demand) * 1.6; color = ratioColor(s.energyServiceRatio(c));
      } else if (key === 'power-industry') {
        const v = c.eco?.p?.[4] || 0;
        if (v <= 0.05) continue;
        r = 2 + Math.sqrt(v) * 1.4; color = c.industry?.factor < 0.7 ? '#e09a4f' : '#d26d4a';
      } else if (key === 'power-supply') {
        const v = c.fuel ? c.fuel.coal + c.fuel.oil + c.fuel.gas : 0;
        if (v <= 0.5 && !c.extraction?.coal && !c.extraction?.oil) continue;
        r = 2 + Math.sqrt(v) * 0.8; color = c.extraction?.coal || c.extraction?.oil ? '#6a6670' : '#a99b88';
      } else if (key === 'power-dependence') {
        if (!state.power?.demand) continue;
        const d = state.power.dependence || 0;
        r = 4; color = `hsl(${Math.round(210 - 180 * d)} 72% 52%)`;
      } else if (key === 'power-health') {
        const h = c.health;
        if (!h) continue;
        r = 2 + Math.sqrt(c.pop) * 0.12; color = ratioColor(h.index);
        if (h.coverage > 0) outline = `rgba(255,255,255,${0.35 + 0.65 * Math.min(1, h.coverage)})`;
      } else if (key === 'power-demography') {
        const a = c.ages;
        if (!a) continue;
        const sum = a.reduce((t, n) => t + n, 0) || 1, young = (a[0] + a[1]) / sum, old = a[5] / sum;
        r = 2 + Math.sqrt(c.pop) * 0.12; color = `hsl(${Math.round(50 + 230 * Math.min(1, old * 5) - 40 * young)} 70% 55%)`;
      } else if (key === 'power-migration') {
        const v = (c.diasporas || []).reduce((t, row) => t + Math.max(0, row.arrived - row.returned), 0);
        if (v <= 0) continue;
        r = 2 + Math.sqrt(v) * 0.25; color = '#7cc7b2';
      }
      ctx.globalAlpha = 0.72; ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r * T / 4, 0, Math.PI * 2); ctx.fill();
      if (outline) { ctx.globalAlpha = 1; ctx.strokeStyle = outline; ctx.lineWidth = T / 4; ctx.stroke(); }
    }
    ctx.globalAlpha = 1;
  }
  function lines(ctx, s, key, T) {
    const pairs = key === 'power-supply' ? (s.powerData?.flows || []).map(f => [f.from, f.to, f.kind === 'oil' ? '#a58ad6' : '#8c8c96', f.received])
      : key === 'power-migration' ? (s.passages || []).filter(p => s.year - p.year <= 25 && p.kind !== 'pilgrim')
        .map(p => [p.from, p.to, p.kind === 'refugee' ? '#f4a88c' : '#a5e5cd', p.people / 50]) : [];
    for (const [from, to, color, weight] of pairs) {
      const a = s.cities[from], b = s.cities[to];
      if (!a || !b) continue;
      ctx.strokeStyle = color; ctx.globalAlpha = 0.8; ctx.lineWidth = Math.max(1, Math.min(6, Math.sqrt(weight || 1))) * T / 4;
      ctx.beginPath(); ctx.moveTo((a.x + 0.5) * T, (a.y + 0.5) * T); ctx.lineTo((b.x + 0.5) * T, (b.y + 0.5) * T); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  const environment = R.drawEnvironment;
  R.drawEnvironment = function (ctx) {
    const key = this.mode.slice(4);
    if (!layers[key]) return environment?.call(this, ctx);
    const s = this.sim;
    if (!s.agePower) return;
    lines(ctx, s, key, PX.T);
    cityLayer(ctx, s, key, PX.T);
  };
  const legend = U.renderLegend;
  U.renderLegend = function () {
    const key = this.rend?.mode?.startsWith('env-') && this.rend.mode.slice(4);
    if (!layers[key] || this.rend.pastY != null) return legend.call(this);
    const target = document.getElementById('legend');
    target.classList.remove('hidden');
    const m = this.sim.agePower ? this.sim.powerMetrics() : null;
    const extra = m ? `<small>Último pulso · producción ${num.format(m.lastPulse?.production || 0)} ue · consumo útil ${num.format(m.lastPulse?.used || 0)} ue · esperanza de vida ${num.format(m.demography.rates.e0)} años · fecundidad ${num.format(m.demography.rates.tfr)}</small>` : '';
    target.innerHTML = `<b>${layers[key][0]}</b><p>${this.sim.agePower ? layers[key][1] : 'Este mundo se creó con reglas anteriores a The Age of Power.'}</p>${extra}`;
  };

  // ═════════ fichas
  const AGE_LABELS = PX.AGE_GROUPS || [];
  function pyramid(ages) {
    const sum = ages.reduce((t, n) => t + n, 0) || 1;
    return '<div class="power-pyramid">' + ages.map((n, i) => ({ n, i })).reverse().map(({ n, i }) =>
      `<div style="display:flex;gap:6px;align-items:center"><span style="width:44px;text-align:right">${AGE_LABELS[i]}</span>` +
      `<span style="display:inline-block;height:8px;width:${Math.max(1, Math.round(160 * n / sum))}px;background:#c9a46b"></span>` +
      `<span class="muted">${pct(n / sum)}</span></div>`).join('') + '</div>';
  }
  const sourceName = { humana: 'Trabajo humano', animal: 'Tracción animal', hidráulica: 'Hidráulica', eólica: 'Eólica', 'leña': 'Leña',
    'carbón vegetal': 'Carbón vegetal', carbón: 'Carbón mineral', petróleo: 'Petróleo', eléctrica: 'Electricidad' };
  function powerCity(ui, c) {
    const s = ui.sim;
    if (!s.agePower || !c?.alive) return '';
    const v = c.vital, h = c.health, e = c.eco?.energy, l = c.labor, works = s.greatWorksAt(c.id).filter(p => POWER.has(p.type));
    let html = '<h3>POBLACIÓN Y SALUD</h3>';
    if (c.ages) html += pyramid(c.ages) + (c.agesOrigin?.estimated ? '<p class="small muted">Estructura inicial estimada con las tasas observadas en ' + c.agesOrigin.year + '.</p>' : '');
    if (v) html += `<p>Nacimientos ${num.format(v.births)} · Defunciones ${num.format(v.deaths)} en ${v.year} · Fecundidad ${num.format(v.tfr)} hijos por mujer · Esperanza de vida estimada ${num.format(v.e0)} años.</p>`;
    if (h) html += `<p>Índice sanitario ${pct(h.index)} · Alimentación ${pct(h.food)} · Agua ${pct(h.water)} · Saneamiento ${pct(h.sanitation)} · Conocimiento médico ${pct(h.knowledge)}.</p>` +
      (h.capacity > 0 ? `<p>Hospital · capacidad ${num.format(h.capacity)} · atendidos ${num.format(h.served)} · cobertura ${pct(h.coverage)} · personal ${pct(h.staffing)}.</p>` : '');
    if (l) {
      const t = s.laborTasks(c);
      html += `<p>Trabajo · ${PX.fmtNum(l.workforce)} personas activas` + (c.laborPopulation ? ` · ${PX.fmtNum(c.laborPopulation.children)} menores y ${PX.fmtNum(c.laborPopulation.elders)} mayores` : '') + '.</p>' +
        (t ? `<p class="small">Tareas · manual ${PX.fmtNum(t.manual)} · mecánica ${PX.fmtNum(t.mechanical)} · energía ${PX.fmtNum(t.energy)} · logística ${PX.fmtNum(t.logistics)} · administración ${PX.fmtNum(t.clerical)} · cuidados ${PX.fmtNum(t.care)} · saber ${PX.fmtNum(t.intellectual)}.</p>` : '');
    }
    if (e && (e.demand > 0 || e.production > 0)) {
      html += '<h3>ENERGÍA</h3>' + `<p>Demanda ${num.format(e.demand)} ue · cubierta ${num.format(e.used)} ue (${pct(e.demand ? e.used / e.demand : 1)}) · insumo ${num.format(e.production)} ue · pérdidas de conversión ${num.format(e.loss)} ue.</p>` +
        (e.industryDemand > e.industryUsed + 0.05 ? `<p>Déficit industrial · ${num.format(e.industryDemand - e.industryUsed)} ue.</p>` : '') +
        list(Object.entries(e.sources).map(([k, [input, output]]) => `${sourceName[k] || esc(k)} · ${num.format(output)} ue útiles de ${num.format(input)} ue`));
    }
    if (c.fuel && (c.fuel.coal + c.fuel.oil + c.fuel.gas > 0.05 || c.extraction?.coal || c.extraction?.oil)) {
      html += `<p>Combustible almacenado · carbón ${num.format(c.fuel.coal)} · petróleo ${num.format(c.fuel.oil)} · gas ${num.format(c.fuel.gas)}.</p>` +
        (c.extraction ? `<p>Extracción en ${c.extraction.year} · carbón ${num.format(c.extraction.coal)} · petróleo ${num.format(c.extraction.oil)}.</p>` : '');
    }
    const fuelRoutes = new Set(Object.values(c.fuelRoutes || {}).flat());
    if (fuelRoutes.size) html += '<p>Abastecimiento por ' + fuelRoutes.size + (fuelRoutes.size === 1 ? ' ruta comercial.</p>' : ' rutas comerciales.</p>');
    if (c.industry) html += `<p>Industria · insumos madera ${num.format(c.industry.inputs.wood)} · metal ${num.format(c.industry.inputs.metal)} · energía ${num.format(c.industry.inputs.energy)} · rendimiento ${pct(c.industry.factor)}.</p>`;
    if (works.length) html += '<h3>INFRAESTRUCTURA ENERGÉTICA Y SANITARIA</h3>' + list(works.map(p => link('j', p.id, p.name) + ' · ' + facilityState(p) +
      (p.staffing != null && GW.operating(p) ? ' · personal ' + pct(p.staffing) : '') + (p.output != null && GW.operating(p) ? ' · ' + num.format(p.output) + ' ue' : '')));
    return html;
  }
  const statusText = { operativa: 'operativa', 'construcción': 'en construcción', closed: 'cerrada', abandoned: 'abandonada',
    destroyed: 'en ruinas', suspended: 'suspendida', operational: 'dañada', completed: 'terminada' };
  const stageText = { agraria: 'Economía agraria', artesanal: 'Manufactura artesanal', 'conocimiento sin infraestructura': 'Conoce el vapor sin infraestructura',
    'industrialización parcial': 'Industrialización parcial', industrial: 'Industrial', electrificada: 'Electrificada' };
  function powerState(ui, f) {
    const s = ui.sim, p = f?.power;
    if (!s.agePower || !p) return '';
    const crisis = p.crisis != null ? s.powerData.crises[p.crisis] : null;
    const grid = f.powerGrid;
    const history = (p.history || []).map(h => `${h.y}: ${PX.fmtNum(h.p)}${h.r != null ? ' · ' + pct(h.r) : ''}`).join(' · ');
    return '<h3>ENERGÍA Y POBLACIÓN</h3>' +
      `<p>${stageText[p.stage] || esc(p.stage)} · conocimientos energéticos ${p.knowledge} de 7 · adopción ${num.format(p.adoption)}.</p>` +
      (p.demand > 0 ? `<p>Demanda industrial ${num.format(p.demand)} ue · cubierta ${pct(p.ratio)} · dependencia exterior ${pct(p.dependence)}` +
        (p.dominant ? ` · fuente principal ${sourceName[p.dominant] || esc(p.dominant)} (${pct(p.dominantShare)})` : '') + '.</p>' : '') +
      (p.electric > 0 ? `<p>Electricidad · demanda ${num.format(p.electric)} ue · servida ${num.format(p.electricUsed)} ue.</p>` : '') +
      (grid ? `<p>Red eléctrica · ${grid.generators.length} centrales · ${grid.cities || 0} ciudades conectadas · generado ${num.format(grid.generated || 0)} ue · pérdidas ${pct(grid.lossRate)}${grid.interrupted ? ' · interrumpida' : ''}.</p>` : '') +
      (crisis ? `<p>Crisis energética abierta desde ${crisis.start} · causas: ${esc(crisis.causes.map(c => c.kind).join(', '))}.</p>` : '') +
      (p.tfr != null ? `<p>Fecundidad media ${num.format(p.tfr)} · mortalidad infantil anual ${pct(p.q0)}` + (f.demographicTransition ? ` · transición demográfica en ${f.demographicTransition}` : '') + '.</p>' : '') +
      (Object.keys(p.infrastructure || {}).length ? '<p class="small">Infraestructura · ' + Object.entries(p.infrastructure).map(([k, n]) => {
        const [type, status] = k.split('/');
        return esc((GW.definitions[type]?.name || type).toLowerCase()) + ' ' + esc(statusText[status] || status) + ' ' + n;
      }).join(' · ') + '</p>' : '') +
      (history ? `<p class="small muted">Población y suministro · ${history}</p>` : '');
  }
  const purpose = {
    watermill: 'Aprovechar la corriente del río para mover molinos y talleres.', windmill: 'Convertir el viento en trabajo mecánico donde el terreno es abierto.',
    colliery: 'Extraer carbón de un yacimiento conocido y accesible.', steamworks: 'Quemar carbón para mover maquinaria donde falta energía mecánica.',
    factory: 'Concentrar la manufactura con insumos de madera, metal y energía.', depot: 'Almacenar combustible para extracción y comercio.',
    station: 'Acelerar y abaratar el transporte terrestre de combustible.', oilfield: 'Extraer petróleo y gas asociado de un yacimiento conocido.',
    hydroplant: 'Generar electricidad con agua embalsada para la red del Estado.', thermalplant: 'Generar electricidad quemando gas, petróleo o carbón.',
    grid: 'Conectar la ciudad a las centrales eléctricas del Estado.', hospital: 'Atender enfermos y reducir la mortalidad de la población cubierta.',
  };
  GW.purpose = Object.assign(GW.purpose || {}, purpose);
  function powerWork(ui, p) {
    if (!POWER.has(p.type)) return '';
    const cap = PX.AgeOfPower.CAP[p.type], scale = 1 + 0.5 * (p.capacityLevel || 0);
    const installed = cap * scale;
    return '<h3>CAPACIDAD Y OPERACIÓN</h3>' +
      `<p>Estado · ${facilityState(p)} · ampliaciones ${p.capacityLevel || 0}.</p>` +
      (installed ? `<p>Capacidad instalada ${num.format(installed)} ${p.type === 'hospital' ? 'pacientes' : p.type === 'depot' ? 'unidades de combustible' : 'ue'} · disponible ${num.format(installed * (GW.operating(p) ? p.condition * (p.staffing ?? 0) : 0))}.</p>` : '') +
      (p.staff != null ? `<p>Personal · ${PX.fmtNum(p.staff)} de ${PX.fmtNum(Math.ceil(PX.AgeOfPower.STAFF[p.type] * scale))} (${pct(p.staffing)}).</p>` : '') +
      (p.output != null ? `<p>Producción efectiva del último pulso · ${num.format(p.output)} ${p.type === 'colliery' || p.type === 'oilfield' ? 'unidades de combustible' : 'ue'}.</p>` : '') +
      (p.served != null ? `<p>Personas atendidas · ${PX.fmtNum(Math.round(p.served))}${p.averted ? ' · defunciones evitadas estimadas ' + num.format(p.averted) : ''}.</p>` : '') +
      (p.expansionPaid ? `<p>Ampliaciones pagadas · ${num.format(p.expansionPaid)} monedas.</p>` : '');
  }
  const city = U.pCity, faction = U.pFaction, card = U.observerCard;
  U.pCity = function (c) { return city.call(this, c) + powerCity(this, c); };
  U.pFaction = function (f) { return faction.call(this, f) + powerState(this, f); };
  U.observerCard = function (k, id) {
    const html = card.call(this, k, id);
    if (k !== 'j' || !this.sim.agePower) return html;
    const p = this.sim.greatWork(id);
    return p ? html + powerWork(this, p) : html;
  };
  PX.AgeOfPowerUI = { sprite, facilityState, layers, pyramid };
})();
