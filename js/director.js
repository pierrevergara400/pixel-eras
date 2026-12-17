// Fase 14 · la cámara de director.
// A velocidad alta, la cámara vuela sola a los grandes momentos y los muestra en una tarjeta de cine;
// el tiempo se frena mientras se lee y luego vuelve a su ritmo. Opcionalmente, pausa en los momentos que elijas.
(function () {
  'use strict';
  const G = window.GAME; if (!G) return;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const txt = e => e.parts.map(p => typeof p === 'string' ? p : p.n).join('');

  // ───────── qué es un «momento» y cuánto pesa
  const KINDS = [
    { k: 'corona', n: 'UNIÓN DE CORONAS', re: /^Unión de las coronas/, s: 10, cat: 'epico' },
    { k: 'rota', n: 'SE ROMPE UNA CORONA', re: /^Se rompe la unión/, s: 10, cat: 'epico' },
    { k: 'reino', n: 'CAE UN REINO', re: /último bastión/, type: 'guerra', great: true, s: 9, cat: 'epico' },
    { k: 'batalla', n: 'GRAN BATALLA', re: /^(\S+ )?[Bb]atalla de /, type: 'guerra', great: true, s: 8, cat: 'epico' },
    { k: 'batalla2', n: 'BATALLA', re: /^(\S+ )?[Bb]atalla de /, type: 'guerra', s: 4, cat: 'guerra' },
    { k: 'capital', n: 'CAE LA CAPITAL', re: /, la capital de .*(conquista|toma)|conquista .*, la capital de /, type: 'guerra', s: 7, cat: 'guerra' },
    { k: 'asedio', n: 'EL ASEDIO', re: /años de asedio|pone sitio a .*, la capital/, type: 'guerra', s: 6, cat: 'guerra' },
    { k: 'boda', n: 'BODA REAL', re: /^Boda real/, s: 8, cat: 'dinastia' },
    { k: 'plaga', n: 'LA PLAGA', re: /plaga|peste|epidemia/i, type: 'desastre', s: 8, cat: 'desastre' },
    { k: 'caida', n: 'CAE UN REINO', re: /desaparece de la historia|se derrumba|colapsa|cae (el|la) /, s: 8, cat: 'caida' },
    { k: 'indep', n: 'INDEPENDENCIA', re: /se independiza|se proclama independiente|proclaman/, s: 6, cat: 'caida' },
    { k: 'fe', n: 'NACE UNA FE', type: 'religion', re: /nace|funda|predica|profeta|cisma|reforma/i, s: 7, cat: 'fe' },
    { k: 'era', n: 'UNA NUEVA ERA', re: /es el primer pueblo en entrar/, s: 7, cat: 'era' },
    { k: 'guerra', n: 'GUERRA', type: 'guerra', re: /declara|estalla|comienza|invade|cruzada|guerra santa/i, s: 5, cat: 'guerra' },
    { k: 'paz', n: 'FIN DE UNA GUERRA', type: 'guerra', re: /^Termina|paz/i, s: 4, cat: 'guerra' },
    { k: 'trono', n: 'EL TRONO', type: 'dinastia', re: /guerra civil|usurpa|toma el poder|se extingue/i, s: 6, cat: 'dinastia' },
    { k: 'regente', n: 'LA REGENCIA', re: /regente se niega|se corona en/, s: 8, cat: 'dinastia' },
    { k: 'conjura', n: 'CONJURA', re: /muere asesinado\. Todos señalan|conjura contra/, s: 7, cat: 'dinastia' },
    { k: 'pretend', n: 'EL PRETENDIENTE', re: /para sentar en el trono|es coronad[oa] en/, s: 7, cat: 'dinastia' },
    { k: 'hecho-sobrenatural', n: 'FENÓMENO SOBRENATURAL', flag: 'supernaturalFact', s: 12, cat: 'epico' },
    { k: 'hazana', n: 'HAZAÑA HISTÓRICA', flag: 'heritageRecognition', s: 6, cat: 'epico' },
    { k: 'dios', n: 'LEYENDA', flag: 'dios', s: 9, cat: 'epico' },
    { k: 'raro', n: 'ACONTECIMIENTO LEGENDARIO', flag: 'rareBig', s: 10, cat: 'epico' }, // Fase 17: legendarios y míticos (legends.js)
    { k: 'hambre', n: 'HAMBRUNA', re: /^Hambruna|gran hambre/i, s: 5, cat: 'desastre' },
  ];
  const CATS = { epico: 'Momentos decisivos: coronas, grandes batallas, reinos que caen', dinastia: 'Bodas, tronos y coronas', guerra: 'Guerras', caida: 'Caídas e independencias', fe: 'Nuevas fes', desastre: 'Plagas y hambrunas', era: 'Nuevas eras', mio: 'Lo que sigo', siglo: 'Portada de cada siglo' };
  const classify = (s, e) => {
    if (e.heritageRecognition && !G.ui.followHit?.(e)) return null;
    const t = txt(e);
    let best = null;
    for (const K of KINDS) if ((!K.type || K.type === e.type) && (!K.great || e.great) && (K.flag ? e[K.flag] : K.re.test(t)) && (!best || K.s > best.s)) best = K;
    if (!best && e.imp >= 3) best = { k: 'otro', n: 'LA CRÓNICA', s: 4, cat: null };
    if (!best) return null;
    let sc = best.s + (e.imp >= 3 ? 1 : 0);
    // el tamaño importa: un imperio pesa más que un condado
    for (const p of e.parts) if (p && p.k === 'f' && s.factions[p.id]) sc += Math.min(2, (s.factions[p.id].peakCities || 0) / 15);
    const mine = G.ui.follow && G.ui.follow.size && G.ui.followHit && G.ui.followHit(e);
    if (mine) sc += 5;
    return { K: best, sc, mine };
  };

  const D = G.director = {
    mode: localStorage.getItem('px-director-mode') || (localStorage.getItem('px-director') === '1' ? 'cinema' : 'free'),
    on: false,
    pauseOn: new Set(JSON.parse(localStorage.getItem('px-director-pause') || '["mio"]')),
    lastId: -1, queue: [], showing: null, lastShow: 0, resume: 0, fly: null,
    wide: localStorage.getItem('px-dir-wide') !== '0', // plano general entre momentos
    userT: 0, wideT: 0, snap: null, marks: null,
  };
  D.on = D.mode !== 'free';
  const save = () => { localStorage.setItem('px-dir-wide', D.wide ? '1' : '0'); localStorage.setItem('px-director', D.on ? '1' : '0'); localStorage.setItem('px-director-mode', D.mode); localStorage.setItem('px-director-pause', JSON.stringify([...D.pauseOn])); };

  // ───────── dónde ocurre
  function whereOf(s, e) {
    let f = null;
    for (const p of e.parts) {
      if (!p || typeof p !== 'object') continue;
      if (p.k === 'c' && s.cities[p.id]) return { c: s.cities[p.id], z: 3 };
      if (p.k === 'z') {
        const row = s.institutionOfId?.(p.id), position = s.cities[row?.seat] || row?.source;
        if (Number.isFinite(position?.x) && Number.isFinite(position?.y)) return { c: position, z: 2.6 };
      }
      if (p.k === 'w' && s.wars[p.id]) { const w = s.wars[p.id]; const c = s.cities[w.target] || s.cities[(s.factions[w.def[0]] || {}).capital]; if (c) return { c, z: 2.2 }; }
      if (p.k === 'r' && s.religions[p.id] && s.cities[s.religions[p.id].holy]) return { c: s.cities[s.religions[p.id].holy], z: 2.6 };
      if (p.k === 'f' && !f) f = s.factions[p.id];
      if (p.k === 'p' && !f) { const ch = s.chars[p.id]; if (ch) f = s.factions[ch.rulerOf >= 0 ? ch.rulerOf : ch.court]; }
    }
    if (f && s.cities[f.capital]) return { c: s.cities[f.capital], z: f.cities.length > 20 ? 1.3 : 2 };
    return null;
  }

  // ───────── vuelo suave de la cámara
  function flyTo(x, y, z, dur, noLift) {
    const cam = G.rend.cam, T = 8;
    D.fly = { x0: cam.x, y0: cam.y, z0: cam.z, x1: x * T + T / 2, y1: y * T + T / 2, z1: z, t0: performance.now(), dur: dur || 900, noLift };
  }
  // ───────── consecuencias: alejarse para ver qué ha cambiado
  // quién era dueño de cada ciudad la última vez que miramos el mapa entero
  const snapNow = s => { D.snap = s.cities.map(c => (c.alive ? c.faction : -1)); D.snapY = s.year; };
  const changedSince = (s, inBox) => {
    if (!D.snap) return [];
    const out = [];
    for (const c of s.cities) { const was = D.snap[c.id]; if (c.alive && was !== undefined && was !== c.faction && (!inBox || inBox(c))) out.push(c.id); }
    return out;
  };
  const fitZ = () => { const r = G.rend, w = G.sim.w; return Math.min(r.cv.clientWidth / (w.W * 8), r.cv.clientHeight / (w.H * 8)) * 0.98; };
  const TERR = new Set(['reino', 'capital', 'caida', 'indep', 'corona', 'rota', 'dios', 'trono']);
  function pullBack(e) {
    const s = G.sim, fs = new Set();
    for (const p of e.parts) if (p && p.k === 'f' && s.factions[p.id] && s.factions[p.id].alive) fs.add(p.id);
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, n = 0;
    for (const c of s.cities) if (c.alive && fs.has(c.faction)) { x0 = Math.min(x0, c.x); y0 = Math.min(y0, c.y); x1 = Math.max(x1, c.x); y1 = Math.max(y1, c.y); n++; }
    if (n < 2) return false;
    x0 -= 6; y0 -= 6; x1 += 6; y1 += 6;
    const r = G.rend, fz = fitZ();
    const z = Math.max(fz, Math.min(2.2, Math.min(r.cv.clientWidth / ((x1 - x0) * 8), r.cv.clientHeight / ((y1 - y0) * 8)) * 0.9));
    if (z >= r.cam.z * 0.92) return false; // ya se ve todo
    flyTo((x0 + x1) / 2, (y0 + y1) / 2, z, 1900, true);
    const ids = changedSince(s, c => c.x >= x0 && c.x <= x1 && c.y >= y0 && c.y <= y1);
    if (ids.length) D.marks = { ids, t0: performance.now(), dur: 5000 };
    return true;
  }
  function wideShot() {
    const s = G.sim, w = s.w;
    flyTo(w.W / 2 - 0.5, w.H / 2 - 0.5, fitZ(), 2400, true);
    const ids = changedSince(s);
    D.marks = ids.length ? { ids, t0: performance.now(), dur: 6500, since: D.snapY } : null;
    if (ids.length) {
      let cap = document.getElementById('dir-wide');
      if (!cap) { cap = document.createElement('div'); cap.id = 'dir-wide'; document.getElementById('toasts').parentElement.appendChild(cap); }
      cap.textContent = `PLANO GENERAL · desde el año ${D.snapY}, ${ids.length} ${ids.length === 1 ? 'ciudad ha' : 'ciudades han'} cambiado de manos`;
      cap.classList.remove('out'); cap.classList.add('in'); clearTimeout(cap._t); cap._t = setTimeout(() => { cap.classList.remove('in'); cap.classList.add('out'); }, 5200);
    }
    D.wideT = performance.now();
    snapNow(s);
  }
  // marcas: las ciudades que cambiaron de manos laten con el color de su nuevo dueño
  const RP = PX.Renderer.prototype, _dlD = RP.drawLife;
  RP.drawLife = function (ctx, o) {
    if (_dlD) _dlD.call(this, ctx, o);
    const M = D.marks, s = this.sim; if (!M || !s) return;
    const age = (performance.now() - M.t0) / M.dur; if (age > 1) { D.marks = null; return; }
    const k = Math.max(1, Math.min(2, 1 / o.zc)), T = 8;
    for (const id of M.ids) {
      const c = s.cities[id], f = c && s.factions[c.faction]; if (!f) continue;
      const cx = c.x * T + T / 2, cy = c.y * T + T / 2; if (!o.vis(cx, cy, 30)) continue;
      const ph = (o.tNow * 1.4 + id * 0.07) % 1, rr = (5 + ph * 9) * k;
      ctx.globalAlpha = (1 - ph) * Math.min(1, (1 - age) * 3);
      ctx.strokeStyle = f.css; ctx.lineWidth = 1.5 * k; ctx.strokeRect(cx - rr, cy - rr, rr * 2, rr * 2);
      ctx.globalAlpha = Math.min(1, (1 - age) * 3); ctx.fillStyle = f.css; ctx.fillRect(cx - 1.5 * k, cy - 1.5 * k, 3 * k, 3 * k);
    }
    ctx.globalAlpha = 1;
  };
  function flyTick(now) {
    const F = D.fly;
    if (F) {
      const t = Math.min(1, (now - F.t0) / F.dur), e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      // se aleja un poco a mitad del vuelo, como un plano de grúa
      const lift = F.noLift ? 0 : Math.sin(Math.PI * t) * Math.min(0.6, Math.hypot(F.x1 - F.x0, F.y1 - F.y0) / 900);
      const cam = G.rend.cam;
      cam.x = F.x0 + (F.x1 - F.x0) * e; cam.y = F.y0 + (F.y1 - F.y0) * e;
      cam.z = Math.max(F.noLift ? 0.05 : 0.4, (F.z0 + (F.z1 - F.z0) * e) * (1 - lift));
      if (t >= 1) D.fly = null;
    }
    requestAnimationFrame(flyTick);
  }
  requestAnimationFrame(flyTick);

  // ───────── la tarjeta
  let card = null;
  function ensureCard() {
    if (card) return card;
    const host = document.getElementById('toasts').parentElement;
    card = document.createElement('div'); card.id = 'dir-card'; card.className = 'hidden';
    host.appendChild(card);
    card.addEventListener('click', ev => {
      if (ev.target.closest('[data-dir=go]')) { close(true); return; }
      const a = ev.target.closest('[data-k]');
      if (a) { ev.preventDefault(); G.ui.inspect({ k: a.dataset.k, id: +a.dataset.id }); if (G.ui.setTab && G.ui.tab !== 'inspector') {} }
    });
    return card;
  }
  function visualOf(s, e) {
    for (const p of e.parts) if (p && p.k === 'p' && s.chars[p.id]) return PX.portraitHTML(s, s.chars[p.id], 'big');
    for (const p of e.parts) if (p && p.k === 'f' && s.factions[p.id]) return `<img class="dir-flag" src="${PX.flagURL(s.factions[p.id])}">`;
    return '';
  }
  function show(m, pause) {
    const s = G.sim, el = ensureCard();
    const e = m.e;
    let why = e.why || '';
    if (why.length > 220) why = why.slice(0, 217).replace(/\s+\S*$/, '') + '…';
    el.innerHTML = `<div class="dir-vis">${visualOf(s, e)}</div><div class="dir-body">
      <div class="dir-k">${m.mine ? '★ ' : ''}${m.K.n} <span>· ${PX.fmtYear(e.y)}</span></div>
      <div class="dir-t">${e.parts.map(p => G.ui.ref(p)).join('')}</div>
      <a href="#" class="lk" data-k="e" data-id="${e.id}">Abrir historia</a>
      ${why ? `<div class="dir-why">${esc(why)}</div>` : ''}
      ${pause ? '<button class="dir-go" data-dir="go">Continuar ▶</button>' : '<div class="dir-bar"><i></i></div>'}
    </div>`;
    el.classList.remove('hidden', 'out'); el.classList.toggle('paused', !!pause);
    void el.offsetWidth; el.classList.add('in');
    const w = D.mode === 'cinema' && whereOf(s, e); if (w) flyTo(w.c.x, w.c.y, w.z);
    D.showing = { m, t0: performance.now(), pause };
    D.lastShow = performance.now();
    if (pause) { D.resume = G.speed || D.resume || 20; G.setSpeed(0); }
  }
  function close(go) {
    if (!D.showing) return;
    const wasPause = D.showing.pause, shown = D.showing.m;
    D.showing = null; D.lastClose = performance.now();
    if (card) { card.classList.remove('in'); card.classList.add('out'); setTimeout(() => { if (!D.showing) card.classList.add('hidden'); }, 350); }
    if ((go || !wasPause) && D.resume && G.speed <= 1) G.setSpeed(D.resume);
    D.resume = 0;
    // tras un cambio de fronteras, la cámara se aleja para enseñar lo que ha cambiado alrededor
    if (D.mode === 'cinema' && D.wide && shown && TERR.has(shown.K.k) && performance.now() - D.userT > 4000) setTimeout(() => {
      if (!D.showing && D.mode === 'cinema' && performance.now() - D.userT > 4000) pullBack(shown.e);
    }, 250);
  }

  // ───────── el bucle del director
  const READ = 4200, GAP = 8000; // entre momento y momento, al menos 8 s a velocidad normal
  D.tick = () => {
    const s = G.sim; if (!s) return;
    if (D.simRef !== s) {
      D.simRef = s; D.lastId = s.nextEid - 1; D.fly = null; D.queue.length = 0; D.resume = 0; close();
      snapNow(s); D.marks = null;
    }
    if (s.phaseStatus || s.yearFailure) return;
    // recoger momentos nuevos (por id: la crónica se recorta a veces)
    const ch = s.chron; let i = ch.length - 1;
    const fresh = [];
    while (i >= 0 && ch[i].id > D.lastId) { fresh.push(ch[i]); i--; }
    if (fresh.length) D.lastId = fresh[0].id;
    if (D.lastId < 0) return;
    if (!D.on) { D.queue.length = 0; if (D.showing && !D.showing.pause) close(); return; }
    for (const e of fresh.reverse()) {
      const record = s.historyArchive?.records.get(e.id);
      const tied = record?.causes.some(id => G.ui.follow.has('e:' + id));
      const c = classify(s, e) || (tied ? { K: { k: 'otro', n: 'CONTINÚA UN EPISODIO' }, sc: 8, mine: true } : null);
      if (!c) continue;
      if (tied) c.sc += 5;
      const pause = D.mode === 'cinema' && ((c.mine && D.pauseOn.has('mio')) || (c.K.cat && D.pauseOn.has(c.K.cat) && c.sc >= 6));
      if (c.sc < 7.5 && !pause) continue;
      D.queue.push({ e, K: c.K, sc: c.sc + (pause ? 20 : 0), mine: c.mine, pause });
    }
    // lo viejo se olvida; lo mejor va primero
    D.queue = D.queue.filter(q => s.year - q.e.y <= 25).sort((a, b) => b.sc - a.sc).slice(0, 6);
    const now = performance.now();
    if (D.showing) {
      if (!D.showing.pause && now - D.showing.t0 > READ) { close(); return; }
      const bar = card && card.querySelector('.dir-bar i'); if (bar) bar.style.width = Math.max(0, 100 - (now - D.showing.t0) / READ * 100) + '%';
      return;
    }
    // plano general: si hace rato que no pasa nada, la cámara abre al mundo entero y marca lo que ha cambiado
    if (D.mode === 'cinema' && D.wide && G.speed > 0 && !D.queue.length && now - (D.lastClose || 0) > 9000 && now - D.userT > 25000 && now - D.wideT > 30000 && G.rend.cam.z > fitZ() * 1.35) wideShot();
    if (G.speed === 0 || !D.queue.length) return;
    const top = D.queue[0];
    if (now - (D.lastClose || 0) < (top.pause ? 3000 : GAP)) return;
    D.queue.shift();
    show(top, top.pause);
  };
  setInterval(D.tick, 120);

  // ───────── botón y opciones
  const bar = document.getElementById('speed');
  const btn = document.createElement('button');
  btn.id = 'btn-director'; btn.title = 'Cámara de director (V): vuela a los grandes momentos';
  btn.innerHTML = '<i class="dir-ico"></i> <span class="lbl">Director</span>';
  const opt = document.createElement('button'); opt.id = 'btn-director-opt'; opt.title = 'En qué momentos pausar'; opt.textContent = '▾';
  bar.insertAdjacentElement('afterend', btn); btn.insertAdjacentElement('afterend', opt);
  const pop = document.createElement('div'); pop.id = 'dir-pop'; pop.className = 'hidden';
  document.body.appendChild(pop);
  const paint = () => {
    btn.classList.toggle('on', D.on);
    btn.dataset.mode = D.mode;
    pop.innerHTML = '<label>Modo <select data-director-mode><option value="free">Observación libre</option><option value="featured">Historias destacadas</option><option value="cinema">Cinematográfico</option></select></label>' +
      '<div class="lg-t">Pausas del modo cinematográfico</div>' + Object.entries(CATS).map(([k, n]) => `<label><input type="checkbox" data-c="${k}"${D.pauseOn.has(k) ? ' checked' : ''}> ${n}</label>`).join('') +
      `<div class="lg-t" style="margin-top:6px">Cámara</div><label><input type="checkbox" data-w="1"${D.wide ? ' checked' : ''}> Alejarse para ver las consecuencias y abrir el plano general entre momentos</label>`;
    pop.querySelector('[data-director-mode]').value = D.mode;
  };
  paint();
  D.setMode = mode => {
    if (!['free', 'featured', 'cinema'].includes(mode)) return;
    D.mode = mode; D.on = mode !== 'free'; D.fly = null; D.queue.length = 0; D.userT = performance.now();
    close(true); save(); paint();
  };
  const toggle = () => D.setMode(D.on ? 'free' : 'featured');
  btn.onclick = toggle;
  opt.onclick = ev => { const r = opt.getBoundingClientRect(); pop.style.left = Math.max(4, r.right - 230) + 'px'; pop.style.top = (r.bottom + 4) + 'px'; pop.classList.toggle('hidden'); ev.stopPropagation(); };
  pop.addEventListener('change', ev => { if (ev.target.hasAttribute('data-director-mode')) { D.setMode(ev.target.value); return; } if (ev.target.dataset.w) { D.wide = ev.target.checked; save(); return; } const k = ev.target.dataset.c; if (!k) return; if (ev.target.checked) D.pauseOn.add(k); else D.pauseOn.delete(k); save(); });
  document.addEventListener('click', ev => { if (!pop.contains(ev.target) && ev.target !== opt) pop.classList.add('hidden'); });
  window.addEventListener('keydown', ev => {
    if (ev.ctrlKey || ev.metaKey || ev.altKey || /INPUT|TEXTAREA/.test((ev.target.tagName || ''))) return;
    if (ev.key.toLowerCase() === 'v') toggle();
    if (ev.key === 'Enter' && D.showing && D.showing.pause) close(true);
  });
  // si el usuario mueve la cámara o cambia la velocidad a mano, el director no le pelea
  const cv = document.querySelector('canvas');
  if (cv) { cv.addEventListener('mousedown', () => { D.fly = null; D.userT = performance.now(); }); cv.addEventListener('wheel', () => { D.fly = null; D.userT = performance.now(); }, { passive: true }); }
  document.querySelectorAll('#speed button').forEach(b => b.addEventListener('click', () => { if (D.showing) { D.resume = 0; close(); } }));
})();
