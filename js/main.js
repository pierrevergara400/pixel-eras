// Arranque, bucle principal, entrada de usuario.
(function () {
  'use strict';
  const { fmtNum, fmtYear } = PX;
  const $ = s => document.querySelector(s);
  const cv = $('#map');
  const rend = new PX.Renderer(cv);
  const ui = new PX.UI();
  const G = { sim: null, speed: 1, acc: 0, limit: 5000, scKey: 'isla', lastYearUI: -1 };
  // escalas de tiempo: cuánto tiempo del mundo pasa en un segundo real (en años)
  const SPEEDS = { pause: 0, week: 1 / 52, month: 1 / 12, year: 1, lustrum: 5, decade: 10, century: 100, max: 300 };
  const SPEED_KEYS = ['week', 'month', 'year', 'lustrum', 'decade', 'century', 'max'];
  const DEFAULT_SPEED = SPEEDS.month;
  // el calendario del año: doce meses propios del mundo
  const MONTHS = ['Hielo', 'Deshielo', 'Siembra', 'Flores', 'Pastos', 'Siega', 'Calor', 'Uvas', 'Vendimia', 'Nieblas', 'Lluvias', 'Lumbre'];
  PX.MONTHS = MONTHS; PX.SPEEDS = SPEEDS;
  G.month = () => Math.min(11, Math.floor(Math.max(0, G.acc) * 12));
  window.GAME = G; G.rend = rend; G.ui = ui;

  // ───────── modal de nuevo mundo
  const scBox = $('#scenarios');
  scBox.innerHTML = Object.entries(PX.SCENARIOS).map(([k, s]) => `<div class="scn${k === G.scKey ? ' on' : ''}" data-k="${k}"><b>${s.n}</b><span>${s.d}</span></div>`).join('');
  scBox.querySelectorAll('.scn').forEach(el => el.onclick = () => { G.scKey = el.dataset.k; scBox.querySelectorAll('.scn').forEach(e => e.classList.toggle('on', e === el)); });
  $('#opt-size').innerHTML = Object.entries(PX.SIZES).map(([k, s]) => `<option value="${k}"${k === 'mediano' ? ' selected' : ''}>${s.n}</option>`).join('');
  const randSeed = () => String(Math.floor(Math.random() * 1e8));
  $('#opt-seed').value = randSeed();
  const detail = $('#opt-detail');
  const mapDetail = localStorage.getItem('px-map-detail');
  detail.value = ['full', 'balanced', 'fast'].includes(mapDetail) ? mapDetail : 'balanced';
  rend.detail = detail.value;
  detail.onchange = () => { rend.detail = detail.value; localStorage.setItem('px-map-detail', detail.value); };
  $('#opt-complete').onclick = () => {
    for (const id of ['strategy', 'institutions', 'environment', 'works', 'mythology']) $('#opt-' + id).value = 'active';
  };
  $('#opt-dice').onclick = () => { $('#opt-seed').value = randSeed(); };
  $('#btn-new').onclick = () => { G.prevSpeed = G.speed; setSpeed(0); $('#opt-cancel').classList.remove('hidden'); $('#modal').classList.remove('hidden'); };
  $('#opt-cancel').onclick = () => { $('#modal').classList.add('hidden'); setSpeed(G.prevSpeed || DEFAULT_SPEED); };
  $('#opt-start').onclick = () => {
    const seedTxt = $('#opt-seed').value.trim() || randSeed();
    const seed = /^\d+$/.test(seedTxt) ? (+seedTxt >>> 0) : PX.hashStr(seedTxt);
    start(G.scKey, seed, $('#opt-size').value, +$('#opt-years').value, $('#opt-strategy')?.value, $('#opt-institutions')?.value, $('#opt-environment')?.value, $('#opt-works')?.value, $('#opt-mythology')?.value);
    $('#modal').classList.add('hidden');
  };

  function start(scKey, seed, size, limit, strategy = 'off', institutions = 'off', environment = 'off', works = 'off', mythology = 'active') {
    const sim = PX.createSimulation(scKey, seed, size, { agePower: true });
    sim.setStrategyMode?.(strategy);
    sim.setInstitutionMode?.(institutions, PX.Institutions.families);
    sim.setEnvironmentMode?.(environment);
    sim.setGreatWorksMode?.(works);
    sim.setMythologyMode?.(mythology);
    G.sim = sim; G.limit = limit; G.acc = 0; G.lastYearUI = -1; G.lastAuto = sim.year;
    G.phase = null; G.recovery = null;
    rend.attach(sim);
    rend.mode = document.querySelector('#modes [data-mode].on').dataset.mode;
    ui.attach(sim, rend);
    void PX.saveBlob(sim, metaOf()).catch(error => console.error('Punto de recuperación inicial:', error));
    setSpeed(DEFAULT_SPEED);
  }

  // ───────── controles
  // termina de golpe el año que se estaba simulando por fases (al pausar o guardar, la partida queda entera)
  G.finishYear = function () {
    const P = G.phase; if (!P) return;
    if (P.sim !== G.sim) { G.phase = null; return; }
    try { while (!P.sim.advanceYear(P)); }
    catch (error) { haltSimulation(error); return; }
    G.phase = null;
    G.acc = Math.max(0, G.acc - 1);
  };
  const _saveBlob = PX.saveBlob;
  PX.saveBlob = async function (sim, meta) {
    if (sim === G.sim) G.finishYear();
    const year = sim.year;
    const blob = await _saveBlob.call(this, sim, meta);
    if (sim === G.sim && (!G.recovery || year >= G.recovery.year)) G.recovery = { blob, year };
    return blob;
  };
  function haltSimulation(error) {
    G.phase = null; G.speed = 0; G.acc = 0; G.resume = 0;
    console.error('Pixel Eras: simulación detenida', G.sim.yearFailure, error);
    const bar = $('#statusbar');
    const recover = document.createElement('button');
    recover.textContent = 'Recuperar última partida válida';
    recover.onclick = async () => {
      try {
        if (G.recovery) await loadFrom(G.recovery.blob);
        else openSaves();
      } catch (failure) {
        console.error('No se pudo recuperar la partida', failure);
        openSaves();
        svMsg('No se pudo recuperar: ' + failure.message);
      }
    };
    bar.replaceChildren(recover, ' · Simulación detenida · ' + error.message);
    document.querySelectorAll('#speed button').forEach(b => b.classList.toggle('on', SPEEDS[b.dataset.speed] === 0));
  }
  function setSpeed(v) {
    if (typeof v === 'string') v = SPEEDS[v] != null ? SPEEDS[v] : +v || 0;
    if (v === 0) G.finishYear();
    if (G.sim?.yearFailure) return;
    if (v === 0 && G.speed > 0 && G.autosave) setTimeout(G.autosave, 300);
    G.speed = v;
    document.querySelectorAll('#speed button').forEach(b => b.classList.toggle('on', SPEEDS[b.dataset.speed] === v));
    if (ui.calTick) ui.calTick(G.month(), v);
  }
  document.querySelectorAll('#speed button').forEach(b => b.onclick = () => setSpeed(b.dataset.speed));
  G.setSpeed = setSpeed;
  function setMode(m) {
    rend.mode = m;
    document.querySelectorAll('#modes button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    const pb = document.querySelector('#mode-pueblos'); const pm = { cultura: 'Cultura', idioma: 'Lengua', religion: 'Religión' }[m];
    if (pb) { pb.classList.toggle('on', !!pm); pb.querySelector('span').textContent = pm || 'Pueblos'; }
    $('#mode-environment')?.classList.toggle('on', m.startsWith('env-'));
    if (G.sim) ui.renderLegend();
  }
  document.querySelectorAll('#modes [data-mode]').forEach(b => b.onclick = () => setMode(b.dataset.mode));
  ui.onPause = () => setSpeed(0);
  ui.onResume = () => { if (G.resume && G.sim && !G.sim.pending) { setSpeed(G.resume); G.resume = 0; } };
  $('#btn-search').onclick = () => ui.openSearch();
  $('#btn-help').onclick = () => $('#help').classList.remove('hidden');
  $('#help-close').onclick = () => $('#help').classList.add('hidden');
  $('#help').addEventListener('mousedown', e => { if (e.target.id === 'help') $('#help').classList.add('hidden'); });
  function togglePanel() { $('#app').classList.toggle('nopanel'); rend.resize(); }
  $('#btn-panel').onclick = togglePanel;
  $('#zin').onclick = () => rend.zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1.4);
  $('#zout').onclick = () => rend.zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1 / 1.4);
  $('#zfit').onclick = () => rend.fit();

  window.addEventListener('keydown', e => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
    if (!$('#modal').classList.contains('hidden') || !$('#saves').classList.contains('hidden')) return;
    if (!$('#help').classList.contains('hidden')) { if (e.key === 'Escape' || e.key === '?') $('#help').classList.add('hidden'); return; }
    if (!$('#decision').classList.contains('hidden')) { // ventana de decisión: 1–4 elige, Intro continúa
      const bs = $('#decision').querySelectorAll('[data-act=decide],[data-act=decok]');
      const n = +e.key; if (n >= 1 && n <= bs.length) { e.preventDefault(); bs[n - 1].click(); }
      else if (e.key === 'Enter' && bs.length === 1) { e.preventDefault(); bs[0].click(); }
      return;
    }
    if (e.key === '/' || (e.ctrlKey && e.key.toLowerCase() === 'k')) { e.preventDefault(); ui.openSearch(); return; }
    if (e.key === '?') { $('#help').classList.remove('hidden'); return; }
    if (e.altKey && e.key === 'ArrowLeft') { e.preventDefault(); ui.back(); return; }
    if (e.altKey && e.key === 'ArrowRight') { e.preventDefault(); ui.forward(); return; }
    if (e.key === 'Escape') { if (!$('#timebar').classList.contains('hidden')) ui.closePast(); else if (ui.tab === 'inspector') ui.closeDrawer(); return; }
    if (e.shiftKey && /^Digit[1-5]$/.test(e.code)) { ui.setTab(['world', 'chronicle', 'history', 'atlas', 'inspector'][+e.code.slice(5) - 1]); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const kl = e.key.toLowerCase();
    if (kl === 'h' && !e.ctrlKey && !e.metaKey) { if ($('#timebar').classList.contains('hidden')) ui.openPast(); else ui.closePast(); return; }
    if (kl === 'f' && e.shiftKey) { ui.toggleFollow(ui.cur); return; }
    if (kl === 'f') { const f = ui.mineRef && ui.mineRef(); if (f) { ui.inspect({ k: 'f', id: f.id }); ui.focusRef({ k: 'f', id: f.id }); } return; }
    if (kl === 'j') { ui.stepEvent(-1); return; }
    if (kl === 'k') { ui.stepEvent(1); return; }
    if (kl === 'c') { ui.focusRef(ui.cur); return; }
    if (kl === 'p') { togglePanel(); return; }
    if (e.code === 'Space') { e.preventDefault(); setSpeed(G.speed ? 0 : (G.lastSpeed || DEFAULT_SPEED)); if (G.speed) return; }
    if (/^[1-7]$/.test(e.key)) setSpeed(SPEED_KEYS[+e.key - 1]);
    const modes = { q: 'politico', o: 'titulos', w: 'terreno', e: 'religion', r: 'cultura', t: 'idioma', y: 'casas', u: 'comercio' };
    if (modes[e.key.toLowerCase()]) setMode(modes[e.key.toLowerCase()]);
    const pan = 60;
    if (e.key === 'ArrowLeft' || kl === 'a') rend.pan(pan, 0);
    if (e.key === 'ArrowRight' || kl === 'd') rend.pan(-pan, 0);
    if (e.key === 'ArrowUp') rend.pan(0, pan);
    if (e.key === 'ArrowDown' || kl === 's') rend.pan(0, -pan);
    if (e.key === '+' || e.key === '=') rend.zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1.3);
    if (e.key === '-') rend.zoomAt(cv.clientWidth / 2, cv.clientHeight / 2, 1 / 1.3);
  });
  const origSet = setSpeed;
  setSpeed = function (v) { if (G.speed) G.lastSpeed = G.speed; origSet(v); };

  // ratón: arrastrar, zoom, clic
  let drag = null;
  cv.addEventListener('mousedown', e => { drag = { x: e.clientX, y: e.clientY, moved: 0 }; cv.classList.add('drag'); });
  window.addEventListener('mouseup', e => {
    if (drag && drag.moved < 5 && e.target === cv && G.sim) clickMap(e);
    drag = null; cv.classList.remove('drag');
  });
  window.addEventListener('mousemove', e => {
    if (drag) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); rend.pan(dx, dy); drag.x = e.clientX; drag.y = e.clientY; }
    if (e.target === cv && G.sim) hoverMap(e); else { rend.hover = null; $('#tooltip').classList.add('hidden'); }
  });
  cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); rend.zoomAt(e.clientX - r.left, e.clientY - r.top, e.deltaY < 0 ? 1.18 : 1 / 1.18); }, { passive: false });
  window.addEventListener('resize', () => rend.resize());

  // táctil: un dedo arrastra, dos dedos hacen zoom, un toque corto selecciona
  let tch = null;
  const tPts = e => [...e.touches].map(t => ({ x: t.clientX, y: t.clientY }));
  cv.addEventListener('touchstart', e => {
    e.preventDefault();
    const p = tPts(e);
    tch = { p, moved: tch && p.length > 1 ? 99 : 0, x0: p[0].x, y0: p[0].y };
  }, { passive: false });
  cv.addEventListener('touchmove', e => {
    e.preventDefault();
    if (!tch) return;
    const p = tPts(e), o = tch.p;
    if (p.length >= 2 && o.length >= 2) {
      const r = cv.getBoundingClientRect();
      const d0 = Math.hypot(o[0].x - o[1].x, o[0].y - o[1].y), d1 = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
      const cx = (p[0].x + p[1].x) / 2, cy = (p[0].y + p[1].y) / 2, ocx = (o[0].x + o[1].x) / 2, ocy = (o[0].y + o[1].y) / 2;
      rend.pan(cx - ocx, cy - ocy);
      if (d0 > 0 && d1 > 0) rend.zoomAt(cx - r.left, cy - r.top, d1 / d0);
      tch.moved = 99;
    } else if (p.length === 1 && o.length >= 1) {
      const dx = p[0].x - o[0].x, dy = p[0].y - o[0].y;
      tch.moved += Math.abs(dx) + Math.abs(dy);
      rend.pan(dx, dy);
    }
    tch.p = p;
    if (G.director) { G.director.fly = null; G.director.userT = performance.now(); }
  }, { passive: false });
  cv.addEventListener('touchend', e => {
    e.preventDefault();
    if (!tch) return;
    if (e.touches.length) { tch.p = tPts(e); return; }
    if (tch.moved < 10 && G.sim) clickMap({ clientX: tch.x0, clientY: tch.y0, target: cv });
    tch = null;
  }, { passive: false });

  function cityAt(tx, ty) {
    const s = G.sim; let best = null, bd = 2.3;
    for (const c of s.cities) { if (!c.alive) continue; const d = Math.hypot(c.x - tx, c.y - ty); if (d < bd) { bd = d; best = c; } }
    return best;
  }
  function clickMap(e) {
    const r = cv.getBoundingClientRect();
    const fg = rend.figAt && rend.figAt(e.clientX - r.left, e.clientY - r.top);
    if (fg) { ui.inspect({ k: 'p', id: fg.id }); return; }
    const t = rend.screenToTile(e.clientX - r.left, e.clientY - r.top);
    const s = G.sim, w = s.w;
    if (t.x < 0 || t.y < 0 || t.x >= w.W || t.y >= w.H) return;
    const c = cityAt(t.x + 0.5, t.y + 0.5);
    if (c) { ui.inspect({ k: 'c', id: c.id }); return; }
    const own = s.cityOf[t.y * w.W + t.x];
    if (own >= 0) {
      const city = s.cities[own];
      if (rend.mode === 'religion') ui.inspect({ k: 'r', id: city.religion });
      else if (rend.mode === 'cultura') ui.inspect({ k: 'u', id: city.culture });
      else if (rend.mode === 'idioma') ui.inspect({ k: 'u', id: city.culture });
      else if (rend.mode === 'casas' && s.factions[city.faction].house >= 0) ui.inspect({ k: 'h', id: s.factions[city.faction].house });
      else if (rend.mode === 'comercio' && w.res[t.y * w.W + t.x] >= 0) ui.inspect({ k: 't', id: t.y * w.W + t.x });
      else ui.inspect({ k: 'f', id: city.faction });
    } else ui.inspect({ k: 't', id: t.y * w.W + t.x });
  }
  function hoverMap(e) {
    const r = cv.getBoundingClientRect();
    const sx = e.clientX - r.left, sy = e.clientY - r.top;
    const t = rend.screenToTile(sx, sy);
    const s = G.sim, w = s.w;
    const tip = $('#tooltip');
    if (t.x < 0 || t.y < 0 || t.x >= w.W || t.y >= w.H) { rend.hover = null; tip.classList.add('hidden'); return; }
    rend.hover = t;
    const fg = rend.figAt && rend.figAt(sx, sy);
    if (fg) {
      const ch = s.chars[fg.id], f = fg.f || s.factions[ch.court >= 0 ? ch.court : ch.faction];
      const last = ch.fig && ch.fig.works.length ? ch.fig.works[ch.fig.works.length - 1] : null;
      tip.innerHTML = `<b>${s.charName(ch)}</b><br>${fg.ruler ? 'Soberano de ' + (f ? f.name : '') : ch.role}${s.age(ch) ? ' · ' + s.age(ch) + ' años' : ''}${last ? '<br><i>«' + last.n + '»</i>' : ''}<br><span class="muted">Clic para ver su vida</span>`;
      tip.classList.remove('hidden'); tip.style.left = Math.min(sx + 16, cv.clientWidth - 270) + 'px'; tip.style.top = (sy + 16) + 'px';
      cv.style.cursor = 'pointer';
      return;
    }
    cv.style.cursor = '';
    const i = t.y * w.W + t.x;
    const c = cityAt(t.x + 0.5, t.y + 0.5);
    let html;
    // el cuadrito de color es el mismo que se ve en el mapa: el vasallo lleva el color de su señor
    const sqCol = f => (rend.mode === 'politico' || rend.mode === 'comercio') && f.overlord >= 0 && s.liegeOf && f.vassalOf !== s.liegeOf(f).id ? PX.rgbCss(PX.shade(s.liegeOf(f).color, 0.82)) : f.css;
    if (c) {
      const f = s.factions[c.faction];
      if (rend.mode === 'casas' && f.house >= 0) { html = `<b>${c.name}</b><br>Casa ${s.houses[f.house].name}<br><span style="color:${f.css}">■</span> ${f.name}`; tip.innerHTML = html; tip.classList.remove('hidden'); tip.style.left = Math.min(sx + 16, cv.clientWidth - 270) + 'px'; tip.style.top = (sy + 16) + 'px'; return; }
      html = `<b>${c.name}</b> · ${PX.LEVEL_NAME[c.level]}<br>${fmtNum(c.pop)} habitantes<br><span style="color:${sqCol(f)}">■</span> ${f.name}${PX.realmTip ? PX.realmTip(s, f, c) : ''}<br>${s.religions[c.religion].name}`;
      if (c.res.length) html += '<br>' + [...new Set(c.res)].map(k => PX.RES[k].n).join(', ');
    } else {
      const own = s.cityOf[i];
      html = `<b>${PX.BIOMES[w.biome[i]].n}</b>${w.river[i] >= 0 ? ' · río' : ''}${w.res[i] >= 0 ? ' · <span style="color:' + PX.RES[w.res[i]].c + '">' + PX.RES[w.res[i]].n + '</span>' : ''}`;
      if (own >= 0) { const f = s.factions[s.cities[own].faction]; html += `<br><span style="color:${sqCol(f)}">■</span> ${f.name}${PX.realmTip ? PX.realmTip(s, f, s.cities[own]) : ''}`; }
    }
    if (PX.markAt && rend.mode !== 'terreno') { // una marca de suceso bajo el ratón: qué pasó y cuándo
      const m = PX.markAt(s, t.x, t.y);
      if (m) {
        let ev = null; for (let q = s.chron.length - 1; q >= 0 && q > s.chron.length - 8000; q--) if (s.chron[q].id === m.e) { ev = s.chron[q]; break; }
        const tx = ev ? ev.parts.map(p => typeof p === 'string' ? p : p.n || '').join('') : '';
        html += `<br><span style="color:${PX.MARK[m.k].c}">■</span> <b>${PX.MARK[m.k].n}</b> · ${m.yr}` + (tx ? `<br><span class="muted">${tx.length > 110 ? tx.slice(0, 107) + '…' : tx}</span>` : '');
      }
    }
    tip.innerHTML = html;
    tip.classList.remove('hidden');
    tip.style.left = Math.min(sx + 16, cv.clientWidth - 270) + 'px';
    tip.style.top = (sy + 16) + 'px';
  }

  // ───────── partidas: guardar y cargar
  const sv = $('#saves');
  const svMsg = t => { $('#sv-msg').textContent = t; };
  const metaOf = (name) => {
    const s = G.sim, ages = s.worldAges(), age = ages[ages.length - 1];
    const top = s.factions.filter(f => f.alive).sort((a, b) => b.cities.length - a.cities.length)[0];
    return { name: name || (top ? top.baseName : 'Mundo') + ' · año ' + s.year, year: s.year, era: PX.ERAS[s.leadingEra()].n, age: age ? age.n : '', scKey: s.scKey, limit: G.limit, date: Date.now(), cam: Object.assign({}, rend.cam), mode: rend.mode, observer: ui.observerPreferences?.() };
  };
  async function saveTo(slot, name) {
    const sim = G.sim;
    G.finishYear();
    const meta = metaOf(name);
    const blob = await PX.saveBlob(sim, meta);
    if (G.sim !== sim) return blob;
    await PX.saves.put(slot, { meta, blob });
    G.lastAuto = G.sim.year;
    return blob;
  }
  async function listSaves() {
    let L = [];
    try { L = await PX.saves.list(); } catch (e) { svMsg('Este navegador no permite guardar partidas: ' + e.message); }
    L.sort((a, b) => (b.meta.date || 0) - (a.meta.date || 0));
    $('#sv-list').innerHTML = L.length ? L.map(x => `<div class="sv-row"><div class="grow"><b>${x.slot === 'auto' ? 'Automático · ' : ''}${String(x.meta.name).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m])}</b><div class="small muted">Año ${fmtNum(x.meta.year)} · ${x.meta.era || ''}${x.meta.age ? ' · ' + x.meta.age : ''} · ${new Date(x.meta.date).toLocaleString()} · ${(x.size / 1e6).toFixed(1)} MB</div></div><button data-load="${x.slot}" class="accent">Cargar</button><button data-del="${x.slot}" title="Borrar">${PX.ico ? PX.ico('close') : '×'}</button></div>`).join('') : '<p class="muted">Todavía no hay partidas guardadas.</p>';
    $('#sv-list').querySelectorAll('[data-load]').forEach(b => b.onclick = async () => {
      svMsg('Cargando…');
      try { const rec = await PX.saves.get(b.dataset.load); await loadFrom(rec.blob); sv.classList.add('hidden'); } catch (e) { svMsg('No se pudo cargar: ' + e.message); }
    });
    $('#sv-list').querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      if (!confirm('¿Borrar esta partida guardada? No se puede deshacer.')) return;
      await PX.saves.del(b.dataset.del); listSaves();
    });
  }
  async function loadFrom(blob) {
    const { sim, meta } = await PX.loadBlob(blob);
    G.sim = sim; G.limit = meta.limit || 5000; G.acc = 0; G.lastYearUI = -1; G.lastAuto = sim.year;
    G.phase = null; G.recovery = { blob, year: sim.year };
    rend.attach(sim);
    if (meta.mode) setMode(meta.mode);
    if (meta.cam) Object.assign(rend.cam, meta.cam);
    ui.attach(sim, rend, meta.observer);
    setSpeed(0);
    $('#modal').classList.add('hidden');
  }
  function openSaves() {
    if (!G.sim) return;
    G.prevSpeed = G.speed; setSpeed(0);
    $('#sv-name').value = metaOf().name; svMsg('');
    sv.classList.remove('hidden'); listSaves();
  }
  $('#btn-saves').onclick = openSaves;
  $('#sv-close').onclick = () => sv.classList.add('hidden');
  $('#sv-save').onclick = async () => {
    svMsg('Guardando…');
    try { const b = await saveTo('p' + Date.now(), $('#sv-name').value.trim()); svMsg(`Guardada (${(b.size / 1e6).toFixed(1)} MB).`); listSaves(); } catch (e) { svMsg('No se pudo guardar: ' + e.message); }
  };
  $('#sv-down').onclick = async () => {
    svMsg('Preparando el archivo…');
    const meta = metaOf($('#sv-name').value.trim());
    let blob;
    try { blob = await PX.saveBlob(G.sim, meta); }
    catch (error) { svMsg('No se pudo exportar: ' + error.message); return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
    a.download = meta.name.replace(/[^\w\-áéíóúñÁÉÍÓÚÑ ]+/g, '').replace(/\s+/g, '_') + '.pxe';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    svMsg('Archivo descargado.');
  };
  $('#sv-file').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    svMsg('Cargando ' + f.name + '…');
    try { await loadFrom(f); sv.classList.add('hidden'); } catch (er) { svMsg('No se pudo abrir: ' + er.message); }
    e.target.value = '';
  };
  // guardado automático: al pausar (si pasaron 100 años) y al terminar; en pausa nadie nota el segundo que tarda
  G.autosave = async () => {
    if (!G.sim || G.sim.yearFailure || G.sim.year - (G.lastAuto || 0) < 100 || G.saving) return;
    G.saving = true;
    try { await saveTo('auto'); } catch (e) { /* sin espacio: se ignora */ }
    G.saving = false;
  };
  window.addEventListener('keydown', e => {
    if (e.ctrlKey && e.key.toLowerCase() === 's') { e.preventDefault(); openSaves(); }
    if (e.key === 'Escape' && !sv.classList.contains('hidden')) sv.classList.add('hidden');
  });

  // ───────── bucle
  let last = performance.now();
  // un fallo de la interfaz nunca debe detener la simulación: se avisa y se sigue
  function frame(now) {
    try { if (!G.sim?.yearFailure) frameBody(now); } catch (e) {
      if (G.sim?.yearFailure) haltSimulation(e);
      else {
        console.error(e);
        if (!G.errShown || performance.now() - G.errShown > 10000) { G.errShown = performance.now(); const sb = $('#statusbar'); if (sb) sb.insertAdjacentHTML('afterbegin', '<b style="color:#e0483a">Error de la interfaz (la partida sigue) · </b>'); }
      }
    }
    requestAnimationFrame(frame);
  }
  function frameBody(now) {
    const dt = Math.min(0.1, (now - last) / 1000); last = now;
    const s = G.sim;
    if (s) {
      // el año se simula por fases (sim.stepPhases) repartidas entre cuadros: cada cuadro gasta
      // como mucho su presupuesto y el resto queda para dibujar, así un año de 20-50 ms ya no congela la pantalla.
      // Mientras la cámara vuela (director, arrastre, zoom) la simulación cede casi todo el cuadro.
      const cam = rend.cam, pc = G._cam;
      const moving = !!pc && (cam.x !== pc.x || cam.y !== pc.y || cam.z !== pc.z);
      G._cam = { x: cam.x, y: cam.y, z: cam.z };
      const heavy = (G.stepMs || 0) > 6;
      const uiDue = s.year !== G.lastYearUI && (!(G.speed >= 20) || performance.now() - (G.lastBar || 0) > 200);
      const refreshDue = uiDue && performance.now() - (ui.lastRefresh || 0) >= (ui.fast ? 1200 : 500);
      const busy = refreshDue || (rend.ovDue && rend.ovDue()); // este cuadro ya tiene otro trabajo pesado
      // presupuesto (ms) para empezar fases en este cuadro; 0 = este cuadro no simula
      const budget = busy && heavy ? 0 : moving ? (heavy ? 2 : 8) : G.speed >= 300 ? 22 : G.speed >= 80 ? 14 : 9;
      if (G.phase && G.phase.sim !== s) G.phase = null; // partida nueva o cargada
      let simMs = 0;
      if (G.speed > 0 && (s.year < G.limit || G.phase)) {
        G.acc += dt * G.speed;
        const t0 = performance.now();
        while (true) {
          if (!G.phase) {
            if (G.acc < 1 || s.year >= G.limit) break;
            if (s.pending) { G.acc = 0; setSpeed(0); ui.showDecision(); break; }
            G.phase = s.beginYear();
          }
          const P = G.phase;
          while (P.i < P.list.length && performance.now() - t0 < budget) {
            const ts = performance.now();
            s.advanceYear(P);
            P.ms += performance.now() - ts;
          }
          if (P.it || P.i < P.list.length) break; // el año sigue en el próximo cuadro
          G.phase = null; G.acc -= 1;
          G.stepMs = G.stepMs == null ? P.ms : G.stepMs * 0.8 + P.ms * 0.2;
          if (s.pending) { G.acc = 0; G.resume = G.speed; setSpeed(0); ui.refresh(true); ui.showDecision(); break; }
          if (performance.now() - t0 >= budget) break;
        }
        simMs = performance.now() - t0;
        if (!busy && !moving && simMs < budget - 3 && PX.portraitWork) PX.portraitWork(Math.min(4, budget - simMs));
        G.acc = Math.min(G.acc, 1.5); // si el ordenador no da para la velocidad pedida, se va más lento, sin atracones
        if (s.year >= G.limit && !G.phase) {
          setSpeed(0); G.lastAuto = -1e9;
          s.log(3, 'politica', [`Fin de la simulación: ${G.limit} años de historia. Quedan ${s.factions.filter(f => f.alive).length} reinos y ${fmtNum(s.worldPop())} habitantes.`]);
        }
      }
      // el reloj de las animaciones solo corre si el tiempo corre: en pausa, todo queda quieto
      if (G.speed > 0) G.animT = (G.animT || 0) + dt * 1000;
      rend.paused = !(G.speed > 0);
      rend.fast = G.speed >= 20;
      ui.fast = G.speed >= 20;
      rend.holdOv = heavy && simMs > 4; // el recoloreado del mapa espera al próximo cuadro
      // a mitad de un año, el reloj de las animaciones se queda al final del anterior
      // calendario dentro del año: a escala de semanas o meses se ve pasar el año
      const slow = G.speed > 0 && G.speed < 1;
      const wk = slow && !G.phase ? Math.min(51, Math.floor(G.acc * 52)) : -1;
      const calKey = slow ? s.year * 100 + wk : -1;
      if (calKey !== G.calKey) {
        G.calKey = calKey;
        const cal = $('#cal');
        if (cal) cal.textContent = slow && wk >= 0 ? ` · ${MONTHS[Math.floor(wk * 12 / 52)]} · sem. ${wk + 1}` : '';
      }
      if (ui.calTick) ui.calTick(slow ? (G.phase ? 0 : G.month()) : 12, G.speed);
      rend.draw(G.phase ? s.year - 0.001 : s.year + (G.speed > 0 ? Math.min(G.acc, 0.999) : 0), G.animT || 0);
      if (s.year !== G.lastYearUI && (!(G.speed >= 20) || performance.now() - (G.lastBar || 0) > 200) && !(heavy && simMs > 4 && refreshDue)) {
        G.lastBar = performance.now();
        G.lastYearUI = s.year;
        $('#yr').textContent = 'Año ' + fmtNum(s.year);
        const era = PX.ERAS[s.leadingEra()].n;
        const worldTechnology = s.humanAge ? PX.ERAS[s.kno?.worldEra ?? s.leadingEra()].n : era;
        $('#era').textContent = s.humanAge ? 'Era mundial: ' + worldTechnology : era;
        if (s.humanAge) $('#era').title = 'Mediana poblacional · Frontera tecnológica: ' + era;
        $('#progress-bar').style.width = Math.min(100, s.year / G.limit * 100) + '%';
        let nr = 0; for (const r of s.religions) if (r.alive) nr++;
        const ages = s.worldAges(); const age = ages[ages.length - 1];
        $('#statusbar').innerHTML = (age ? `<b class="age-now">${age.n}</b> · ` : '') + `Población <b>${fmtNum(s.worldPop())}</b> · Estados <b>${s.factions.filter(f => f.alive).length}</b> · Ciudades <b>${s.aliveCities}</b> · Religiones <b>${nr}</b> · Guerras activas <b>${s.wars.filter(w => w.active).length}</b>${s.plague ? ' · <b style="color:#8fdc5a">' + s.plague.name + '</b>' : ''}`;
        ui.toasts(G.speed);
        ui.refresh(false);
        G.pendingUI = true;
      } else if (G.pendingUI && performance.now() - ui.lastRefresh >= 500) {
        // el último año simulado también llega al panel aunque la partida se detenga
        G.pendingUI = false;
        ui.refresh(true);
      }
    }
  }
  // Las extensiones se instalan en orden de script antes de fundar el mundo.
  document.addEventListener('DOMContentLoaded', () => {
    start('isla', +$('#opt-seed').value, 'mediano', 5000);
    setSpeed(0); G.lastSpeed = DEFAULT_SPEED;
    requestAnimationFrame(frame);
  }, { once: true });
})();
