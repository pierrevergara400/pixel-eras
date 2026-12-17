// Fase 14 · bloque 4: el cronista. Apuestas sobre el futuro del mundo, logros que se guardan entre partidas
// y una portada (códice o periódico, según la época) al cerrar cada siglo.
(function () {
  'use strict';
  const G = window.GAME, P = PX.Sim.prototype;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const roman = PX.roman || (n => String(n));
  const num = n => (PX.fmtNum ? PX.fmtNum(n) : String(n));
  const txt = e => e.parts.map(p => (typeof p === 'string' ? p : p && p.n ? p.n : '')).join('');

  // ═════════ las portadas: al cerrar cada siglo se guarda un mapa pequeño y las tres noticias del siglo
  const STEP = 3;
  P.mapSnap = function () {
    const w = this.w, W = w.W, H = w.H, sw = Math.ceil(W / STEP), sh = Math.ceil(H / STEP), d = new Int16Array(sw * sh);
    for (let y = 0; y < sh; y++) for (let x = 0; x < sw; x++) {
      const i = Math.min(H - 1, y * STEP + 1) * W + Math.min(W - 1, x * STEP + 1);
      const ci = this.cityOf[i];
      d[y * sw + x] = ci >= 0 && this.cities[ci] ? this.cities[ci].faction : PX.BIOMES[w.biome[i]].water ? -1 : -2;
    }
    return { w: sw, h: sh, d };
  };
  const SCORE = [[/Termina la /, 3], [/desaparece|se integra en|cae /, 3], [/¡Revolución!|se proclama/, 3], [/Gran Peste|peste|plaga/i, 2], [/Boda real|unión|corona/i, 2], [/primer pueblo|era/i, 2], [/independ/, 2], [/regente|conjura|asesinad/, 2]];
  P.centuryNews = function (y0, y1) {
    const out = [];
    for (let i = this.chron.length - 1; i >= 0; i--) {
      const e = this.chron[i]; if (e.y < y0) break;
      if (e.y > y1 || e.imp < 3 && !e.heritageRecognition) continue;
      const t = txt(e); let sc = e.imp * 3 + (e.supernaturalFact ? 5 : e.heritageRecognition ? 4 : 0);
      for (const [re, v] of SCORE) if (re.test(t)) { sc += v; break; }
      out.push({ e, sc });
    }
    out.sort((a, b) => b.sc - a.sc || b.e.id - a.e.id);
    const seen = new Set(), news = [];
    for (const { e } of out) {
      const k = txt(e).slice(0, 26); if (seen.has(k)) continue; seen.add(k);
      news.push({ y: e.y, type: e.type, parts: e.parts.map(p => (typeof p === 'string' ? p : { k: p.k, id: p.id, n: p.n })), why: e.why ? String(e.why).slice(0, 240) : '' });
      if (news.length >= 3) break;
    }
    return news.sort((a, b) => a.y - b.y);
  };
  PX.extendSaga('cronista', function () {
    const y = this.year;
    if (y % 100 === 0 && this.centuries && this.centuries.length) {
      const c = this.centuries[this.centuries.length - 1];
      if (c.y1 === y && !c.news) {
        c.news = this.centuryNews(c.y0, c.y1);
        c.map = this.mapSnap();
        c.era = this.leadingEra();
        c.pop = this.worldPop();
        this.newCentury = c.c;
      }
    }
  });

  // ═════════ logros (se guardan en el navegador, valen para todas las partidas)
  const KEY = () => PX.ACH_KEY || 'px-logros';
  const loadAch = () => { try { return JSON.parse(localStorage.getItem(KEY()) || '{}'); } catch (e) { return {}; } };
  const lastEra = PX.ERAS.length - 1;
  const rulersOfHouse = s => { const m = {}; for (const c of s.chars) if (c.reignStart != null && c.house >= 0) m[c.house] = (m[c.house] || 0) + 1; return Math.max(0, ...Object.values(m)); };
  const ACH = [
    { k: 'mil', n: 'Un imperio de mil años', d: 'Un mismo Estado sobrevive mil años.', t: s => s.factions.some(f => f.alive && s.year - f.founded >= 1000 && f.cities.length >= 3) },
    { k: 'tresmil', n: 'La vieja dinastía', d: 'Una casa da treinta soberanos.', t: s => s.year % 50 === 0 && rulersOfHouse(s) >= 30 },
    { k: 'union', n: 'Dos coronas, una cabeza', d: 'Una boda real une dos reinos.', t: s => (s.unions || []).length > 0 },
    { k: 'rota', n: 'Lo que la boda unió', d: 'Una unión de coronas se rompe.', t: s => (s.unions || []).some(u => u.broken > 0) },
    { k: 'plagas', n: 'Tres veces la peste', d: 'El mundo sobrevive a tres grandes plagas.', t: s => (s.stats.plaga || 0) >= 3 },
    { k: 'regente', n: 'El regente que no se fue', d: 'Un regente se niega a entregar la corona.', t: s => (s.stats.usurpa || 0) >= 1 },
    { k: 'exilio', n: 'El rey que volvió del exilio', d: 'Un pretendiente recupera el trono con ayuda extranjera.', t: s => s.wars.some(w => w.pretender != null && w.winner === 'A') },
    { k: 'conjura', n: 'Sangre en palacio', d: 'Un soberano muere a manos de su rival.', t: s => (s.stats.conjura || 0) >= 1 },
    { k: 'bastardo', n: 'El hijo de la criada', d: 'Un hijo ilegítimo llega al trono.', t: s => s.chars.some(c => c.bastard && c.reignStart != null) },
    { k: 'nino', n: 'Corona de juguete', d: 'Coronan a un rey de menos de cinco años.', t: s => s.chars.some(c => c.reignStart != null && c.reignStart - c.born < 5 && c.reignStart > 30) },
    { k: 'largo', n: 'El reinado eterno', d: 'Un soberano reina setenta años.', t: s => s.chars.some(c => c.reignStart != null && (c.reignEnd != null ? c.reignEnd : (c.died == null ? s.year : c.reignStart)) - c.reignStart >= 70) },
    { k: 'cien', n: 'La guerra de los cien años', d: 'Una guerra dura un siglo.', t: s => s.wars.some(w => (w.active ? s.year : w.end) - w.start >= 100) },
    { k: 'hegemon', n: 'Un mundo, un trono', d: 'Un Estado reúne la mitad de las ciudades del mundo.', t: s => { const n = s.cities.filter(c => c.alive).length; return n >= 30 && s.factions.some(f => f.alive && f.cities.length >= n / 2); } },
    { k: 'fe', n: 'La fe de medio mundo', d: 'Una religión se reza en la mitad de las ciudades.', t: s => { const n = s.cities.filter(c => c.alive).length; return n >= 30 && s.religions.some(r => r.alive && r.cities >= n / 2); } },
    { k: 'revol', n: 'El trono vacío', d: 'Una revolución derriba a un rey.', t: s => (s.stats.revol || 0) >= 1 },
    { k: 'mundial', n: 'El mundo en llamas', d: 'Estalla una guerra mundial.', t: s => s.wars.some(w => w.world) },
    { k: 'oscura', n: 'Cuando se apagaron las luces', d: 'Un gran imperio se derrumba y empieza una edad oscura.', t: s => (s.darkAges || []).length > 0 },
    { k: 'moderna', n: 'De la piedra a las máquinas', d: `Un pueblo llega a la ${PX.ERAS[lastEra].n}.`, t: s => s.maxEra >= lastEra },
    { k: 'cincomil', n: 'Cinco mil años de historia', d: 'Una partida llega al año 5000.', t: s => s.year >= 5000 },
    { k: 'apuesta', n: 'El ojo del cronista', d: 'Ganas una apuesta.', t: s => (s.bets || []).some(b => b.res && b.res.pts > 0) },
    { k: 'pleno', n: 'Profeta', d: 'Aciertas las tres apuestas de una ronda.', t: s => (s.bets || []).some(b => b.res && b.res.full) },
  ];
  const STATS = [['plaga', /^Brota la /], ['usurpa', /regente .* se niega/], ['conjura', /Todos señalan/], ['revol', /¡Revolución!/]];

  // ═════════ apuestas
  const realmRank = s => s.factions.filter(f => f.alive && f.cities.length).sort((a, b) => b.cities.length - a.cities.length);
  const faithRank = s => s.religions.filter(r => r.alive && r.cities > 0).sort((a, b) => b.cities - a.cities);
  const cityRank = s => s.cities.filter(c => c.alive).sort((a, b) => b.pop - a.pop);
  const BETS = [
    { k: 'realm', q: '¿Qué Estado será el mayor?', rank: realmRank, of: (s, id) => s.factions[id], val: (s, x) => `${x.cities.length} ciudades`, name: x => x.name },
    { k: 'faith', q: '¿Qué fe tendrá más fieles?', rank: faithRank, of: (s, id) => s.religions[id], val: (s, x) => `${x.cities} ciudades`, name: x => x.name },
    { k: 'city', q: '¿Qué ciudad será la más grande?', rank: cityRank, of: (s, id) => s.cities[id], val: (s, x) => `${num(Math.round(x.pop))} hab.`, name: x => x.name },
  ];
  P.resolveBet = function (b) {
    const res = { pts: 0, items: {}, full: true };
    for (const B of BETS) {
      const pick = b.picks[B.k]; if (pick == null) { res.full = false; continue; }
      const rk = B.rank(this), pos = rk.findIndex(x => x.id === pick), x = B.of(this, pick), top = rk[0];
      const p = pos === 0 ? 3 : pos > 0 && pos <= 2 ? 1 : 0;
      if (p < 3) res.full = false;
      res.pts += p;
      res.items[B.k] = { pos, p, top: top ? top.id : -1, topVal: top ? B.val(this, top) : '', val: pos >= 0 && x ? B.val(this, x) : '' };
    }
    b.res = res; return res;
  };

  // ═════════ interfaz
  const C = G.chron = { lastId: -1, toastQ: [], ach: loadAch() };
  const css = document.createElement('style');
  css.textContent = `
#btn-cronista { font-size: 13px; }
#btn-cronista.has { box-shadow: 0 0 0 2px var(--gold) inset; }
#cr-modal { position: fixed; inset: 0; background: #000b; display: flex; align-items: center; justify-content: center; z-index: 26; }
#cr-modal.hidden, #cr-toast.hidden, #cr-paper.hidden { display: none; }
#cr-box { background: var(--panel); border: 3px solid var(--line2); box-shadow: 8px 8px 0 #000a; width: min(860px, 95vw); max-height: 92vh; display: flex; flex-direction: column; }
#cr-box .cr-tabs { display: flex; gap: 4px; padding: 10px 12px 0; border-bottom: 2px solid var(--line2); }
#cr-box .cr-tabs button { border-bottom: none; }
#cr-box .cr-tabs button.on { background: var(--gold); color: #000; }
#cr-box .cr-tabs .x { margin-left: auto; }
#cr-body { padding: 14px 18px; overflow-y: auto; }
.cr-q { margin: 12px 0 6px; color: var(--gold); letter-spacing: 1px; }
.cr-opts { display: grid; grid-template-columns: repeat(auto-fill, minmax(190px, 1fr)); gap: 6px; }
.cr-opt { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border: 2px solid var(--line2); cursor: pointer; background: #0003; text-align: left; }
.cr-opt:hover { border-color: #a89876; }
.cr-opt.on { border-color: var(--gold); background: #3a2c1866; }
.cr-opt img { width: 24px; image-rendering: pixelated; }
.cr-opt .muted { font-size: 12px; }
.cr-res { display: flex; gap: 10px; align-items: baseline; padding: 4px 0; border-bottom: 1px dashed var(--line2); }
.cr-res .pts { color: var(--gold); min-width: 44px; }
.ach-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 8px; }
.ach { display: flex; gap: 10px; align-items: center; padding: 8px; border: 2px solid var(--line2); background: #0003; }
.ach .ic-t { font-size: 22px; width: 28px; text-align: center; filter: grayscale(1) brightness(.5); }
.ach.on { border-color: #8a6a2a; }
.ach.on .ic-t { filter: none; }
.ach:not(.on) b { color: #8a8070; }
.ach .muted { font-size: 12px; }
#cr-toast { position: absolute; right: 12px; bottom: 42px; pointer-events: none; z-index: 3; background: linear-gradient(#2a2112, #17120a); border: 2px solid var(--gold); outline: 2px solid #000;
  box-shadow: 4px 6px 0 #000a; padding: 8px 16px; display: flex; gap: 10px; align-items: center; pointer-events: none; animation: crIn .4s; }
#cr-toast .t1 { color: var(--gold); font-size: 12px; letter-spacing: 2px; }
@keyframes crIn { from { opacity: 0; transform: translate(-50%, -12px); } }
/* portada */
#cr-paper { position: fixed; right: 16px; bottom: 40px; z-index: 21; cursor: pointer; transform-origin: right bottom; animation: crFade .4s; }
@keyframes crFade { from { opacity: 0; } }
#cr-paper.mini { transform: scale(.42); }
#cr-paper.mini:hover { transform: scale(.46); }
#cr-paper.full { position: fixed; left: 0; top: 0; right: 0; bottom: 0; background: #000b; display: flex; align-items: center; justify-content: center; cursor: default; z-index: 27; }
.paper { width: 640px; max-width: 94vw; max-height: 92vh; overflow-y: auto; padding: 18px 24px 16px; color: #2a1f12; box-shadow: 0 0 0 2px #000, 10px 12px 0 #000b; position: relative; }
.paper.codex { background: radial-gradient(ellipse at 50% 40%, #ead6a6, #cfb27a 80%, #a8834a); font-family: Georgia, 'Times New Roman', serif; border: 10px solid #5a3a1c; outline: 3px double #c9a04a; outline-offset: -16px; }
.paper.news { background: #eee6d2; font-family: Georgia, 'Times New Roman', serif; border: 1px solid #999; }
.paper .mast { text-align: center; border-bottom: 3px double #2a1f12; padding-bottom: 6px; margin-bottom: 8px; }
.paper .mast .nm { font-size: 34px; letter-spacing: 2px; font-weight: bold; line-height: 1.05; }
.paper.codex .mast .nm { color: #6a1a10; font-style: italic; }
.paper .mast .sub { font-size: 12px; letter-spacing: 1px; display: flex; justify-content: space-between; border-top: 1px solid #2a1f12; margin-top: 6px; padding-top: 3px; }
.paper .hl { font-size: 28px; font-weight: bold; text-align: center; margin: 6px 0 10px; line-height: 1.1; }
.paper.codex .hl::first-letter { color: #8a1a10; font-size: 40px; }
.paper .cols { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.paper .cols > div { font-size: 14px; line-height: 1.35; }
.paper .cols canvas { width: 100%; image-rendering: pixelated; border: 1px solid #2a1f12; display: block; }
.paper .cap { font-size: 11px; font-style: italic; text-align: center; margin-top: 2px; }
.paper .nw { border-top: 1px solid #2a1f1288; padding-top: 6px; margin-top: 6px; }
.paper .nw b { display: block; font-size: 15px; }
.paper .nw .w { font-size: 12.5px; color: #4a3a26; }
.paper a, .paper .ref { color: #6a1a10 !important; }
.paper .foot { display: flex; justify-content: space-between; align-items: center; margin-top: 12px; font-size: 12px; }
.paper .foot button { font-family: inherit; }
.papers { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 8px; }
.papers button { text-align: left; padding: 6px 8px; }
`;
  document.head.appendChild(css);

  const btn = document.createElement('button');
  btn.id = 'btn-cronista'; btn.title = 'El cronista: apuestas, logros y portadas de cada siglo (C)';
  btn.innerHTML = '📜 <span class="lbl">Cronista</span>';
  $('#btn-saves').before(btn);
  const modal = document.createElement('div'); modal.id = 'cr-modal'; modal.className = 'hidden';
  modal.innerHTML = '<div id="cr-box"><div class="cr-tabs"><button data-t="apuestas">🎲 Apuestas</button><button data-t="logros">🏆 Logros</button><button data-t="portadas">📰 Portadas</button><button data-t="anuario">Anuario</button><button class="x" data-t="x">✕</button></div><div id="cr-body"></div></div>';
  document.body.appendChild(modal);
  const toast = document.createElement('div'); toast.id = 'cr-toast'; toast.className = 'hidden';
  const paper = document.createElement('div'); paper.id = 'cr-paper'; paper.className = 'hidden';
  const host = $('#mapwrap') || document.body;
  host.appendChild(toast); document.body.appendChild(paper);

  let tab = 'apuestas', pending = null, resumeTo = 0;
  const pauseFor = () => { if (G.speed > 0) { resumeTo = G.speed; G.setSpeed(0); } };
  const resume = () => { if (resumeTo && G.speed === 0) G.setSpeed(resumeTo); resumeTo = 0; };
  function openModal(t) { tab = t || tab; pauseFor(); modal.classList.remove('hidden'); renderModal(); }
  function closeModal() { modal.classList.add('hidden'); pending = null; resume(); }
  btn.onclick = () => openModal();
  modal.addEventListener('mousedown', e => { if (e.target === modal) closeModal(); });

  const ICON = { realm: f => `<img src="${PX.flagURL(f)}">`, faith: () => '<span>✦</span>', city: () => '<span>⌂</span>' };
  function betHTML(s) {
    const open = (s.bets || []).find(b => !b.res && !b.skip);
    let h = '';
    if (pending) {
      h += `<p>El cronista abre las apuestas. <b>¿Cómo estará el mundo en el año ${pending.y1}?</b> Elige una opción en cada pregunta (o deja alguna en blanco). El primer puesto vale 3 puntos; el segundo o el tercero, 1.</p>`;
      for (const B of BETS) {
        h += `<div class="cr-q">${B.q}</div><div class="cr-opts">`;
        for (const id of pending.opts[B.k]) {
          const x = B.of(s, id);
          h += `<button class="cr-opt${pending.picks[B.k] === id ? ' on' : ''}" data-b="${B.k}" data-id="${id}">${ICON[B.k](x)}<span><b>${esc(B.name(x))}</b><br><span class="muted">hoy: ${B.val(s, x)}</span></span></button>`;
        }
        h += '</div>';
      }
      h += `<div class="modal-actions" style="margin-top:14px"><button data-a="skip">Ahora no</button><button class="accent" data-a="bet">Apostar</button></div>`;
      return h;
    }
    if (open) {
      h += `<h3>APUESTA EN CURSO · se resuelve en el año ${open.y1}</h3>`;
      for (const B of BETS) { const id = open.picks[B.k]; if (id == null) continue; const x = B.of(s, id); const pos = B.rank(s).findIndex(z => z.id === id); h += `<div class="cr-res"><span class="pts">${pos >= 0 ? (pos + 1) + 'º' : '—'}</span><span>${B.q} <b>${esc(B.name(x))}</b> <span class="muted">· hoy ${pos >= 0 ? B.val(s, x) : 'ha desaparecido'}</span></span></div>`; }
    } else h += `<p class="muted">No hay ninguna apuesta abierta. El cronista propone una nueva en cuanto el mundo tiene varios reinos, y otra cada vez que se resuelve la anterior.</p>`;
    const done = (s.bets || []).filter(b => b.res);
    if (done.length) {
      const tot = done.reduce((a, b) => a + b.res.pts, 0);
      h += `<h3 style="margin-top:14px">RESUELTAS · ${tot} punto${tot === 1 ? '' : 's'} en total</h3>`;
      for (const b of done.slice().reverse()) h += resultHTML(s, b);
    }
    return h;
  }
  function resultHTML(s, b) {
    let h = `<div class="muted small" style="margin-top:8px">Apuesta del año ${b.y0} para el ${b.y1} · <b style="color:var(--gold)">${b.res.pts} punto${b.res.pts === 1 ? '' : 's'}</b>${b.res.full ? ' · ¡pleno!' : ''}</div>`;
    for (const B of BETS) {
      const id = b.picks[B.k]; if (id == null) continue;
      const it = b.res.items[B.k], x = B.of(s, id), top = B.of(s, it.top);
      h += `<div class="cr-res"><span class="pts">${it.p ? '+' + it.p : '0'}</span><span>${B.q} Apostaste por <b>${esc(B.name(x))}</b>: ${it.pos === 0 ? 'acertaste' : it.pos > 0 ? `quedó ${it.pos + 1}º (${it.val})` : 'desapareció antes'}${it.pos !== 0 && top ? `. Ganó <b>${esc(B.name(top))}</b> (${it.topVal})` : ''}.</span></div>`;
    }
    return h;
  }
  function achHTML() {
    const n = ACH.filter(a => C.ach[a.k]).length;
    let h = `<p>${n} de ${ACH.length} logros. Se guardan en este navegador y valen para todas las partidas.</p><div class="ach-grid">`;
    for (const a of ACH) { const g = C.ach[a.k]; h += `<div class="ach${g ? ' on' : ''}"><span class="ic-t">🏆</span><span><b>${esc(a.n)}</b><br><span class="muted">${esc(a.d)}${g ? `<br>${esc(g.w)} · año ${g.y}` : ''}</span></span></div>`; }
    return h + '</div>';
  }
  function papersHTML(s) {
    const cs = (s.centuries || []).filter(c => c.news);
    if (!cs.length) return '<p class="muted">Todavía no ha terminado ningún siglo. Al cerrar cada uno, el cronista publica su portada.</p>';
    return '<p>Las portadas de cada siglo, de la más reciente a la más antigua.</p><div class="papers">' + cs.slice().reverse().map(c => `<button data-paper="${c.c}"><b>Siglo ${roman(c.c)}</b><br><span class="muted small">${esc(c.title)}</span></button>`).join('') + '</div>';
  }
  function renderModal() {
    const s = G.sim; if (!s) return;
    modal.querySelectorAll('.cr-tabs [data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === tab));
    if (tab === 'anuario' && PX.ObserverView) return PX.ObserverView.renderYearbook(G.ui, $('#cr-body'));
    $('#cr-body').innerHTML = tab === 'apuestas' ? betHTML(s) : tab === 'logros' ? achHTML() : papersHTML(s);
  }
  modal.addEventListener('click', e => {
    const s = G.sim;
    const t = e.target.closest('[data-t]'); if (t) { if (t.dataset.t === 'x') closeModal(); else { tab = t.dataset.t; renderModal(); } return; }
    const o = e.target.closest('[data-b]');
    if (o && pending) { const k = o.dataset.b, id = +o.dataset.id; pending.picks[k] = pending.picks[k] === id ? null : id; renderModal(); return; }
    const a = e.target.closest('[data-a]');
    if (a && pending) {
      const b = { y0: s.year, y1: pending.y1, picks: pending.picks, res: null, skip: a.dataset.a === 'skip' || Object.values(pending.picks).every(v => v == null) };
      (s.bets || (s.bets = [])).push(b); pending = null; closeModal(); return;
    }
    const pp = e.target.closest('[data-paper]');
    if (pp) { const c = (s.centuries || []).find(x => x.c === +pp.dataset.paper); if (c) { modal.classList.add('hidden'); showPaper(c, true, true); } return; }
    const r = e.target.closest('[data-k]'); if (r && G.ui && G.ui.inspect) { G.ui.inspect({ k: r.dataset.k, id: +r.dataset.id }); closeModal(); }
  });

  // abrir una ronda de apuestas
  function maybeOpenBets(s) {
    if (pending || !modal.classList.contains('hidden') || !G.speed) return;
    const bs = s.bets || [];
    const last = bs[bs.length - 1];
    if (last && (!last.res && s.year < last.y1)) return;
    if (s.year < 150) return;
    const big = realmRank(s).filter(f => f.cities.length >= 3);
    if (big.length < 4) return;
    const limit = G.limit || 5000; if (limit - s.year < 300) return;
    const y1 = Math.min(limit, Math.ceil((s.year + 800) / 100) * 100);
    const take = (arr, n) => arr.slice(0, n).map(x => x.id);
    pending = { y1, picks: { realm: null, faith: null, city: null }, opts: { realm: take(big, 6), faith: take(faithRank(s), 5), city: take(cityRank(s), 6) } };
    if (G.director && G.director.showing) return; // espera a que termine la tarjeta del director
    openModal('apuestas');
  }

  // toasts de logros
  function showToast() {
    if (C.toastOn || !C.toastQ.length) return;
    const a = C.toastQ.shift(); C.toastOn = true;
    toast.innerHTML = `<span style="font-size:22px">🏆</span><span><div class="t1">LOGRO</div><b>${esc(a.n)}</b><div class="muted small">${esc(a.d)}</div></span>`;
    toast.classList.remove('hidden');
    setTimeout(() => { toast.classList.add('hidden'); C.toastOn = false; showToast(); }, 4200);
  }
  function unlock(s, a) {
    if (C.ach[a.k]) return;
    C.ach = loadAch(); if (C.ach[a.k]) return;
    C.ach[a.k] = { y: s.year, w: s.worldName || 'una partida', at: Date.now() };
    try { localStorage.setItem(KEY(), JSON.stringify(C.ach)); } catch (e) { /* lleno */ }
    C.toastQ.push(a); showToast();
  }

  // ── la portada
  const ERA_NEWS = 6; // del Renacimiento en adelante, periódico; antes, códice
  const NAMES = ['El Heraldo', 'La Gaceta', 'El Correo', 'El Mensajero', 'La Voz', 'El Diario'];
  function drawMap(cv, s, m, codex) {
    cv.width = m.w; cv.height = m.h;
    const x = cv.getContext('2d'), img = x.createImageData(m.w, m.h), d = img.data;
    for (let i = 0; i < m.d.length; i++) {
      const v = m.d[i]; let c;
      if (v === -1) c = codex ? [196, 170, 120] : [150, 170, 185];
      else if (v === -2) c = codex ? [170, 140, 92] : [200, 195, 170];
      else { const f = s.factions[v]; const k = f ? f.color : [120, 120, 120]; c = codex ? [k[0] * 0.55 + 70, k[1] * 0.45 + 50, k[2] * 0.35 + 30] : k; }
      d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
  }
  function paperHTML(s, c) {
    const codex = (c.era != null ? c.era : s.leadingEra()) < ERA_NEWS;
    const nm = codex ? `Anales del Siglo ${roman(c.c)}` : `${NAMES[(s.seed || 0) % NAMES.length]} de ${(s.worldName || 'Mundo').replace(/^Mundo de /, '')}`;
    const era = PX.ERAS[c.era != null ? c.era : 0].n;
    const top = s.factions[c.top];
    const news = (c.news || []).map((n, i) => `<div class="nw"><b>${n.parts.map(p => G.ui.ref(p)).join('')}</b>${n.why && i === 0 ? `<div class="w">${esc(n.why)}</div>` : ''}<div class="muted small">Año ${n.y}</div></div>`).join('') || '<div class="nw"><b>Un siglo sin grandes noticias.</b></div>';
    return `<div class="paper ${codex ? 'codex' : 'news'}">
      <div class="mast"><div class="nm">${esc(nm)}</div><div class="sub"><span>${codex ? 'Escrito por el cronista' : 'Edición especial · fin de siglo'}</span><span>Años ${c.y0}–${c.y1}</span><span>${esc(era)}</span></div></div>
      <div class="hl">${esc(c.title)}</div>
      <div class="cols"><div>${news}</div><div><canvas></canvas><div class="cap">${codex ? 'Así se repartía el mundo' : 'El mapa del mundo'} en el año ${c.y1}${top ? ` · mayor potencia: ${esc(top.name)}` : ''}</div>
        <div class="nw">${c.parts.map(p => G.ui.ref(p)).join('')}</div></div></div>
      <div class="foot"><span>${c.pop ? `Población del mundo: ${num(Math.round(c.pop))}` : ''}</span><button data-pp="close">Cerrar</button></div>
    </div>`;
  }
  let paperT = 0;
  function showPaper(c, full, fromModal) {
    const s = G.sim;
    paper.innerHTML = paperHTML(s, c);
    drawMap(paper.querySelector('canvas'), s, c.map, paper.querySelector('.codex') != null);
    paper.className = full ? 'full' : 'mini';
    paper.dataset.c = c.c; paper.dataset.modal = fromModal ? '1' : '';
    clearTimeout(paperT);
    if (full) pauseFor();
    else paperT = setTimeout(() => { if (paper.classList.contains('mini')) paper.className = 'hidden'; }, 6500);
  }
  paper.addEventListener('click', e => {
    if (paper.classList.contains('mini')) { clearTimeout(paperT); paper.className = 'full'; pauseFor(); return; }
    const r = e.target.closest('[data-k]');
    if (r && G.ui && G.ui.inspect) { G.ui.inspect({ k: r.dataset.k, id: +r.dataset.id }); }
    if (e.target === paper || e.target.closest('[data-pp=close]') || r) {
      paper.className = 'hidden';
      if (paper.dataset.modal) openModal('portadas'); else resume();
    }
  });
  addEventListener('keydown', e => {
    if (e.target.matches('input, textarea, select')) return;
    if (e.key === 'Escape' && !paper.classList.contains('hidden') && paper.classList.contains('full')) { paper.className = 'hidden'; resume(); }
    else if (e.key === 'Escape' && !modal.classList.contains('hidden')) closeModal();
    else if ((e.key === 'c' || e.key === 'C') && !e.ctrlKey && !e.metaKey && G.sim) { if (modal.classList.contains('hidden')) openModal(); else closeModal(); }
  });

  // ═════════ el bucle del cronista (una vez por segundo)
  let lastSim = null, lastCheck = -1;
  setInterval(() => {
    const s = G.sim; if (!s) return;
    if (s !== lastSim) {
      lastSim = s; lastCheck = -1; pending = null; paper.className = 'hidden';
      if (!s.stats) s.stats = {};
      C.lastId = s.chron.length ? s.chron[s.chron.length - 1].id : -1;
      s.newCentury = null;
    }
    // contar momentos para los logros
    const ch = s.chron;
    for (let i = ch.length - 1; i >= 0 && ch[i].id > C.lastId; i--) {
      const t = txt(ch[i]);
      for (const [k, re] of STATS) if (re.test(t)) s.stats[k] = (s.stats[k] || 0) + 1;
    }
    if (ch.length) C.lastId = Math.max(C.lastId, ch[ch.length - 1].id);
    // apuestas que vencen
    for (const b of s.bets || []) if (!b.res && !b.skip && s.year >= b.y1) {
      s.resolveBet(b);
      pending = null; tab = 'apuestas';
      openModal('apuestas');
      $('#cr-body').innerHTML = `<h3>EL CRONISTA AJUSTA CUENTAS · año ${s.year}</h3>` + resultHTML(s, b) + `<div class="modal-actions" style="margin-top:14px"><button class="accent" data-t="x">Continuar</button></div>`;
    }
    for (const b of s.bets || []) if (b.skip && s.year >= b.y1) b.done = true;
    if (s.bets) s.bets = s.bets.filter(b => !(b.skip && b.done));
    // portada del siglo
    if (s.newCentury != null) {
      const c = (s.centuries || []).find(x => x.c === s.newCentury); s.newCentury = null;
      if (c && c.news && modal.classList.contains('hidden') && G.speed > 0) {
        const D = G.director;
        showPaper(c, !!(D && D.pauseOn && D.pauseOn.has('siglo')));
      }
    }
    // logros (cada 10 años de juego)
    if (s.year - lastCheck >= 10 || s.year < lastCheck) {
      lastCheck = s.year;
      for (const a of ACH) if (!C.ach[a.k]) { try { if (a.t(s)) unlock(s, a); } catch (e) { /* */ } }
    }
    maybeOpenBets(s);
    btn.classList.toggle('has', !!(s.bets || []).find(b => !b.res && !b.skip));
  }, 1000);
})();
