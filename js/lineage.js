// Fase 19 · árboles genealógicos. Desde la ficha de un personaje (sus antepasados, hermanos y descendientes) o de una
// casa (la dinastía desde su fundador) se abre un árbol dibujado: cada persona con su escudo, sus años, la corona si
// reinó y la cruz si murió. Clic en alguien recentra el árbol en esa persona; «ficha» abre su ficha. Se arrastra para
// moverse y la rueda acerca o aleja. El árbol se calcula solo al abrirlo o recentrarlo, nunca por cuadro.
(function () {
  'use strict';
  const U = PX.UI.prototype;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const NW = 168, NH = 64, GX = 16, ROW = 108; // tamaño del nodo, hueco entre nodos y alto de cada generación
  const UP = 3, DOWN = 3, HOUSE_DOWN = 6, MAX_NODES = 320;

  let box = null, view = null, stage = null, svg = null, title = null, ui = null;
  let cur = null, cam = { x: 0, y: 0, z: 1 }, prevSpeed = 0;

  function build() {
    if (box) return;
    box = document.createElement('div');
    box.id = 'lineage'; box.className = 'hidden';
    box.innerHTML = `<div class="lt-box">
      <div class="lt-top"><b class="lt-title"></b><span class="spacer"></span>
        <button data-lt="up" title="Subir una generación">▲ Subir</button>
        <button data-lt="house" title="Ver la dinastía entera">Casa</button>
        <button data-lt="fit" title="Encajar todo el árbol">⤢</button>
        <button data-lt="close" title="Cerrar (Esc)">✕</button></div>
      <div class="lt-view"><div class="lt-stage"><svg class="lt-lines"></svg></div></div>
      <div class="lt-legend muted small">♛ reinó · † murió · <i>cursiva</i>: ilegítimo · «con…»: cónyuge · clic: centrar en esa persona · «ficha»: abrir su ficha · arrastra para moverte, rueda para acercar</div>
    </div>`;
    document.body.appendChild(box);
    view = box.querySelector('.lt-view'); stage = box.querySelector('.lt-stage'); svg = box.querySelector('.lt-lines'); title = box.querySelector('.lt-title');
    box.addEventListener('mousedown', e => { if (e.target === box) close(); });
    box.querySelector('.lt-top').addEventListener('click', e => {
      const b = e.target.closest('[data-lt]'); if (!b) return;
      const a = b.dataset.lt, s = ui && ui.sim;
      if (a === 'close') close();
      else if (a === 'fit') fit();
      else if (a === 'house' && cur) { const ch = cur.k === 'p' ? s.chars[cur.id] : null; const h = ch ? s.houses[ch.house] : s.houses[cur.id]; if (h) show({ k: 'h', id: h.id }); }
      else if (a === 'up' && cur) {
        if (cur.k === 'p') { const ch = s.chars[cur.id], p = ch && (s.chars[ch.father] || s.chars[ch.mother]); if (p) show({ k: 'p', id: p.id }); }
        else if (cur.root != null) { const r = s.chars[cur.root], h = s.houses[cur.id]; const p = r && [s.chars[r.father], s.chars[r.mother]].find(x => x && x.house === h.id); show({ k: 'h', id: cur.id, root: p ? p.id : null }); }
      }
    });
    stage.addEventListener('click', e => {
      const o = e.target.closest('[data-open]');
      if (o) { const id = +o.dataset.open; close(); ui.inspect({ k: 'p', id }); ui.focusRef({ k: 'p', id }); return; }
      const n = e.target.closest('[data-pid]');
      if (n && !drag.moved) {
        if (cur.k === 'h' && n.dataset.more) show({ k: 'h', id: cur.id, root: +n.dataset.pid });
        else show({ k: 'p', id: +n.dataset.pid });
      }
    });
    // arrastrar y rueda
    const drag = { on: false, x: 0, y: 0, moved: 0 };
    view.addEventListener('mousedown', e => { if (e.button !== 0) return; drag.on = true; drag.x = e.clientX; drag.y = e.clientY; drag.moved = 0; view.classList.add('drag'); });
    window.addEventListener('mousemove', e => {
      if (!drag.on) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.x = e.clientX; drag.y = e.clientY;
      drag.moved += Math.abs(dx) + Math.abs(dy); cam.x += dx; cam.y += dy; apply();
    });
    window.addEventListener('mouseup', () => { if (!drag.on) return; drag.on = false; view.classList.remove('drag'); setTimeout(() => { drag.moved = 0; }, 0); });
    view.addEventListener('wheel', e => {
      e.preventDefault();
      const r = view.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top;
      const k = e.deltaY < 0 ? 1.15 : 1 / 1.15, z = Math.max(0.25, Math.min(2.2, cam.z * k)), f = z / cam.z;
      cam.x = mx - (mx - cam.x) * f; cam.y = my - (my - cam.y) * f; cam.z = z; apply();
    }, { passive: false });
    window.addEventListener('keydown', e => { if (!box.classList.contains('hidden') && e.key === 'Escape') { e.stopImmediatePropagation(); close(); } }, true);
  }
  function apply() { stage.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${cam.z})`; }
  function close() {
    if (!box || box.classList.contains('hidden')) return;
    box.classList.add('hidden');
    const G = window.GAME; if (G && prevSpeed && G.setSpeed && G.sim && !G.sim.pending) G.setSpeed(prevSpeed);
    prevSpeed = 0;
  }

  // ───────── cálculo del árbol: lista de nodos {ch, x, y, focus, more} y de líneas [x1,y1,x2,y2]
  const kidsOf = (s, ch) => (ch.children || []).map(id => s.chars[id]).filter(Boolean).sort((a, b) => a.born - b.born);
  function layoutPerson(s, F) {
    const nodes = [], lines = [];
    // descendientes: árbol ordenado, cada subárbol tan ancho como sus hojas
    const width = (ch, d) => { if (d >= DOWN) return NW; const k = kidsOf(s, ch); if (!k.length) return NW; let w = 0; for (const c of k) w += width(c, d + 1) + GX; return Math.max(NW, w - GX); };
    const place = (ch, d, x0, focus) => {
      const w = width(ch, d), cx = x0 + w / 2;
      const node = { ch, x: cx - NW / 2, y: d * ROW, focus };
      nodes.push(node);
      if (d < DOWN) {
        let x = x0 + (w - (kidsOf(s, ch).reduce((a, c) => a + width(c, d + 1) + GX, 0) - GX)) / 2;
        for (const c of kidsOf(s, ch)) { const cw = width(c, d + 1); lines.push([cx, d * ROW + NH, x + cw / 2, (d + 1) * ROW]); place(c, d + 1, x, false); x += cw + GX; }
      } else if (kidsOf(s, ch).length) node.moreKids = kidsOf(s, ch).length;
      return cx;
    };
    // hermanos (mismo padre o misma madre) a los lados del foco
    const fa = s.chars[F.father], mo = s.chars[F.mother];
    const sibs = [];
    const seen = new Set([F.id]);
    for (const p of [fa, mo]) if (p) for (const c of kidsOf(s, p)) if (!seen.has(c.id)) { seen.add(c.id); sibs.push(c); }
    const row = sibs.concat([F]).sort((a, b) => a.born - b.born || (a === F ? -1 : 1));
    let x = 0, fx = 0;
    const sibX = [];
    for (const c of row) {
      if (c === F) { const w = width(F, 0); fx = place(F, 0, x, true); sibX.push(fx); x += w + GX; }
      else { nodes.push({ ch: c, x, y: 0, sib: true, moreKids: kidsOf(s, c).length || 0 }); sibX.push(x + NW / 2); x += NW + GX; }
    }
    // antepasados: en cada generación hacia arriba, el doble de casillas centradas sobre el foco
    const anc = [[F]];
    for (let g = 1; g <= UP; g++) {
      const prev = anc[g - 1], next = [];
      for (const c of prev) { next.push(c ? s.chars[c.father] || null : null, c ? s.chars[c.mother] || null : null); }
      if (!next.some(Boolean)) break;
      anc.push(next);
    }
    // la generación más alta va con casillas juntas; cada una más abajo, con el doble de separación
    const top = anc.length - 1, slotW = NW + GX;
    const ax = (g, i) => g === 0 ? fx : fx + (i - (2 ** g - 1) / 2) * slotW * 2 ** (top - g);
    for (let g = 1; g <= top; g++) {
      const slots = anc[g];
      for (let i = 0; i < slots.length; i++) {
        const p = slots[i]; if (!p) continue;
        const cx = ax(g, i);
        nodes.push({ ch: p, x: cx - NW / 2, y: -g * ROW, anc: true });
        lines.push([cx, -g * ROW + NH, ax(g - 1, i >> 1), -(g - 1) * ROW]); // hacia su hijo, en la casilla de abajo
      }
    }
    // los hermanos cuelgan de los padres
    if (anc.length > 1) for (const c of row) if (c !== F) { const i = row.indexOf(c); lines.push([fx, -ROW + NH, sibX[i], 0]); }
    return { nodes, lines, title: `Árbol de ${s.charName(F)}` };
  }
  function layoutHouse(s, h, rootId) {
    const nodes = [], lines = [];
    const root = s.chars[rootId != null ? rootId : h.founder] || h.members.map(id => s.chars[id]).filter(Boolean).sort((a, b) => a.born - b.born)[0];
    if (!root) return { nodes, lines, title: `Casa ${h.name}` };
    const inH = c => c && c.house === h.id;
    const kids = ch => kidsOf(s, ch).filter(inH);
    // cuántas generaciones caben sin pasarse de MAX_NODES
    let depth = HOUSE_DOWN;
    const count = (ch, d) => d >= depth ? 1 : 1 + kids(ch).reduce((a, c) => a + count(c, d + 1), 0);
    while (depth > 2 && count(root, 0) > MAX_NODES) depth--;
    const width = (ch, d) => { if (d >= depth) return NW; const k = kids(ch); if (!k.length) return NW; let w = 0; for (const c of k) w += width(c, d + 1) + GX; return Math.max(NW, w - GX); };
    const place = (ch, d, x0) => {
      const w = width(ch, d), cx = x0 + w / 2, k = kids(ch);
      const node = { ch, x: cx - NW / 2, y: d * ROW, focus: d === 0 };
      nodes.push(node);
      if (d < depth) {
        let x = x0 + (w - (k.reduce((a, c) => a + width(c, d + 1) + GX, 0) - GX)) / 2;
        for (const c of k) { const cw = width(c, d + 1); lines.push([cx, d * ROW + NH, x + cw / 2, (d + 1) * ROW]); place(c, d + 1, x); x += cw + GX; }
      } else if (k.length) node.moreKids = k.length;
    };
    place(root, 0, 0);
    const rootTxt = root.id === h.founder ? 'desde su fundador' : `desde ${s.charName(root)}`;
    return { nodes, lines, title: `Casa ${h.name} · ${rootTxt}` };
  }

  function nodeHTML(s, n, mode, playerId) {
    const ch = n.ch, h = s.houses[ch.house];
    const ruled = ch.rulerOf >= 0;
    const yrs = `${ch.born}–${ch.died != null ? ch.died : ''}`;
    const sp = (ch.spouses || []).map(id => s.chars[id]).filter(Boolean);
    const spTxt = sp.length ? 'con ' + sp.slice(-2).map(p => esc(p.name)).join(', ') + (sp.length > 2 ? '…' : '') : '';
    const cls = ['lt-node', ch.female ? 'f' : 'm', n.focus ? 'focus' : '', ch.died != null ? 'dead' : '', ch.bastard ? 'bast' : '', ch.id === playerId ? 'player' : '', ruled ? 'ruler' : ''].filter(Boolean).join(' ');
    const more = n.moreKids ? `<span class="lt-more" title="${n.moreKids} hijo(s) más abajo">+${n.moreKids}</span>` : '';
    return `<div class="${cls}" data-pid="${ch.id}"${mode === 'h' && n.moreKids ? ' data-more="1"' : ''} style="left:${n.x}px;top:${n.y}px;width:${NW}px;height:${NH}px;--hc:${h ? '#' + ((h.coat * 2654435761) >>> 8 & 0xffffff).toString(16).padStart(6, '0') : '#666'}" title="${esc(s.charName(ch))}${h ? ' · Casa ' + esc(h.name) : ''}">
      ${h ? `<img class="coat" src="${PX.coatURL(h.coat)}">` : ''}<div class="lt-txt"><b>${ruled ? '♛ ' : ''}${esc(ch.name)}${ch.died != null ? ' †' : ''}</b><span>${yrs}</span>${spTxt ? `<span class="lt-sp">${spTxt}</span>` : ''}</div>
      <a class="lt-open" data-open="${ch.id}">ficha</a>${more}</div>`;
  }

  function show(ref) {
    const s = ui && ui.sim; if (!s) return;
    build();
    const L = ref.k === 'p' ? (s.chars[ref.id] ? layoutPerson(s, s.chars[ref.id]) : null) : (s.houses[ref.id] ? layoutHouse(s, s.houses[ref.id], ref.root) : null);
    if (!L || !L.nodes.length) return;
    if (ref.k === 'h' && ref.root == null) ref.root = L.nodes[0].ch.id;
    cur = ref;
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (const n of L.nodes) { minX = Math.min(minX, n.x); minY = Math.min(minY, n.y); maxX = Math.max(maxX, n.x + NW); maxY = Math.max(maxY, n.y + NH); }
    const ox = -minX + 20, oy = -minY + 20;
    for (const n of L.nodes) { n.x += ox; n.y += oy; }
    const W = maxX - minX + 40, H = maxY - minY + 40;
    const pl = s.player && s.playerHead ? s.playerHead() : null;
    stage.style.width = W + 'px'; stage.style.height = H + 'px';
    svg.setAttribute('width', W); svg.setAttribute('height', H);
    svg.innerHTML = L.lines.map(([x1, y1, x2, y2]) => { x1 += ox; x2 += ox; y1 += oy; y2 += oy; const ym = (y1 + y2) / 2; return `<path d="M${x1} ${y1}V${ym}H${x2}V${y2}"/>`; }).join('');
    stage.querySelectorAll('.lt-node').forEach(e => e.remove());
    stage.insertAdjacentHTML('beforeend', L.nodes.map(n => nodeHTML(s, n, ref.k, pl ? pl.id : -1)).join(''));
    title.textContent = L.title;
    box.querySelector('[data-lt="house"]').classList.toggle('hidden', ref.k === 'h');
    box.classList.remove('hidden');
    // centrar en el foco
    const f = L.nodes.find(n => n.focus) || L.nodes[0];
    const vw = view.clientWidth, vh = view.clientHeight;
    cam.z = Math.max(0.5, Math.min(1, Math.min(vw / W, vh / H) * 2.5));
    cam.x = vw / 2 - (f.x + NW / 2) * cam.z; cam.y = ref.k === 'h' ? 30 : vh / 2 - (f.y + NH / 2) * cam.z;
    apply();
  }
  function fit() {
    const W = parseFloat(stage.style.width), H = parseFloat(stage.style.height), vw = view.clientWidth, vh = view.clientHeight;
    cam.z = Math.max(0.15, Math.min(1.2, Math.min(vw / W, vh / H)));
    cam.x = (vw - W * cam.z) / 2; cam.y = (vh - H * cam.z) / 2; apply();
  }

  PX.openTree = function (ref) {
    ui = ui || (window.GAME && window.GAME.ui); if (!ui || !ui.sim) return;
    const G = window.GAME;
    if (G && G.speed > 0 && box && !box.classList.contains('hidden')) prevSpeed = prevSpeed || G.speed;
    else if (G && G.speed > 0) { prevSpeed = G.speed; G.setSpeed(0); }
    show(ref);
  };

  // ───────── botones en las fichas
  const btn = (k, id) => `<button class="lt-btn" data-tree="${k}" data-id="${id}">🌳 Árbol genealógico</button>`;
  const ins = (h, b) => { const j = h.indexOf('<div class="kv">'); return j >= 0 ? h.slice(0, j) + b + h.slice(j) : b + h; };
  const _pChar = U.pChar;
  U.pChar = function (ch) { ui = this; const h = _pChar.apply(this, arguments); return ch ? ins(h, btn('p', ch.id)) : h; };
  const _pHouse = U.pHouse;
  U.pHouse = function (hs) { ui = this; const h = _pHouse.apply(this, arguments); return hs ? ins(h, btn('h', hs.id)) : h; };
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-tree]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    PX.openTree({ k: b.dataset.tree, id: +b.dataset.id });
  }, true);
})();
