// Interfaz: fichas (inspector), crónica, avisos y navegación. Paneles Mundo, Historia y Atlas en hud.js.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const { fmtNum, fmtYear, rgbCss, shade } = PX;
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  const TYPES = { guerra: 'Guerra', politica: 'Política', dinastia: 'Dinastías', diplomacia: 'Diplomacia', religion: 'Religión', cultura: 'Cultura', fundacion: 'Fundaciones', tecnologia: 'Saber', desastre: 'Desastres' };
  const GOOD = new Set(['valiente', 'humilde', 'compasivo', 'sabio', 'piadoso', 'justo', 'diplomatico', 'carismatico', 'estratega', 'constructor', 'diligente', 'genio', 'robusto', 'fertil']);
  const BAD = new Set(['cobarde', 'cruel', 'necio', 'codicioso', 'paranoico', 'perezoso', 'enfermizo', 'loco']);

  class UI {
    constructor(app) {
      this.app = app;
      this.hist = []; this.fwd = []; this.cur = null;
      this.tab = 'world';
      this.follow = new Set(); this.autoPause = false;
      try { this.collapsed = new Set(JSON.parse(localStorage.getItem('px-collapsed') || '[]')); } catch (e) { this.collapsed = new Set(); }
      this.atlasCat = 'f'; this.atlasQ = ''; this.atlasDead = false; this.atlasKey = '';
      this.chronQ = ''; this.chronFol = false; this.seen = 0; this.lastChron = 0;
      this.filters = new Set(Object.keys(TYPES));
      this.minImp = 2;
      this.chronRendered = 0; this.chronKey = '';
      this.showDead = false;
      this.lastRefresh = 0; this.lastSlow = 0;
      document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => this.setTab(b.dataset.tab));
      document.getElementById('panel').addEventListener('click', e => this.onLink(e));
      document.getElementById('toasts').addEventListener('click', e => this.onLink(e));
      document.getElementById('legend').addEventListener('click', e => this.onLink(e));
      document.getElementById('panel').addEventListener('change', e => { if (e.target.id === 'opt-autopause') this.autoPause = e.target.checked; });
      document.getElementById('panel').addEventListener('mousemove', e => {
        if (e.target.id !== 'powers') return;
        const r = this.powerAt(e), tip = document.getElementById('powers-tip');
        if (tip) tip.innerHTML = r ? `Año ${r.y}${r.f ? ' · <b>' + esc(r.f.name) + '</b>' : ''}` : '&nbsp;';
      });
      const si = document.getElementById('search-in');
      si.addEventListener('input', () => this.runSearch(si.value));
      si.addEventListener('keydown', e => {
        if (e.key === 'ArrowDown') { e.preventDefault(); this.searchSel = Math.min(this.searchRes.length - 1, this.searchSel + 1); this.paintSearch(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); this.searchSel = Math.max(0, this.searchSel - 1); this.paintSearch(); }
        else if (e.key === 'Enter') { e.preventDefault(); this.pickSearch(this.searchSel); }
        else if (e.key === 'Escape') { e.preventDefault(); this.closeSearch(); }
      });
      document.getElementById('search-res').addEventListener('click', e => { const r = e.target.closest('.sres'); if (r) this.pickSearch(+r.dataset.i); });
      document.getElementById('search').addEventListener('mousedown', e => { if (e.target.id === 'search') this.closeSearch(); });
      document.getElementById('decision').addEventListener('click', e => this.onLink(e));
      this.buildFilters();
      this.buildAtlas();
    }
    attach(sim, rend) {
      this.sim = sim; this.rend = rend;
      this.hist = []; this.fwd = []; this.cur = null; this.chronRendered = 0; this.chronKey = '';
      this.follow = new Set(); this.seen = sim.chron.length; this.atlasKey = '';
      $('#toasts').innerHTML = '';
      if (this.closePast) this.closePast();
      $('#decision').classList.add('hidden');
      const f = sim.factions[0];
      if (f) { this.cur = { k: 'f', id: f.id }; this.rend.sel = this.cur; } else this.renderEmpty();
      this.refresh(true);
    }
    setTab(t) {
      this.tab = t;
      document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
      document.querySelectorAll('.tab').forEach(s => s.classList.toggle('on', s.id === 'tab-' + t));
      this.refresh(true);
    }

    // ───────── enlaces
    L(k, id, text, col, dead) {
      return `<a class="lk${dead ? ' dead' : ''}" data-k="${k}" data-id="${id}"${col ? ` style="--c:${col}"` : ''}>${esc(text)}</a>`;
    }
    lf(f) { return f ? `<img class="flag sm" src="${PX.flagURL(f)}"> ` + this.L('f', f.id, f.name, rgbCss(shade(f.color, 1.5)), !f.alive) : '—'; }
    lc(c) { return c ? this.L('c', c.id, c.name, '#f4eee0', !c.alive) : '—'; }
    lp(ch, withTitle) {
      if (!ch) return '—';
      const t = withTitle && ch.rulerOf >= 0 ? this.sim.titleOf(ch) + ' ' : '';
      return this.L('p', ch.id, t + this.sim.charName(ch), '#ffd98a', ch.died != null);
    }
    lh(h) { return h ? `<img class="coat sm" src="${PX.coatURL(h.coat)}"> ` + this.L('h', h.id, 'Casa ' + h.name, '#d8b4ff') : '—'; }
    lr(r) { return r ? `<span class="sw" style="background:${r.css}"></span> ` + this.L('r', r.id, r.name, rgbCss(shade(r.color, 1.4)), !r.alive) : '—'; }
    lu(u) { return u ? `<span class="sw" style="background:${u.css}"></span> ` + this.L('u', u.id, u.name, rgbCss(shade(u.color, 1.4)), !u.alive) : '—'; }
    lw(w) { return w ? this.L('w', w.id, w.name, '#ff9a80') : '—'; }
    ref(p) {
      if (typeof p === 'string') return esc(p);
      const s = this.sim;
      switch (p.k) {
        case 'f': { const f = s.factions[p.id]; return this.L('f', p.id, p.n, rgbCss(shade(f.color, 1.5))); }
        case 'c': return this.L('c', p.id, p.n, '#f4eee0');
        case 'p': return this.L('p', p.id, p.n, '#ffd98a');
        case 'h': return this.L('h', p.id, p.n, '#d8b4ff');
        case 'r': { const r = s.religions[p.id]; return this.L('r', p.id, p.n, rgbCss(shade(r.color, 1.4))); }
        case 'u': { const u = s.cultures[p.id]; return this.L('u', p.id, p.n, rgbCss(shade(u.color, 1.4))); }
        case 'w': return this.L('w', p.id, p.n, '#ff9a80');
      }
      return '';
    }
    entryHTML(e, brief) {
      const ico = PX.TYPE_ICO[e.type] || '·';
      const why = !brief && e.imp >= 3 && e.why ? `<div class="e-why">${esc(e.why.length > 150 ? e.why.slice(0, 147).replace(/\s\S*$/, '') + '…' : e.why)}</div>` : '';
      return `<div class="entry i${e.imp} t-${e.type}"><span class="e-ico" title="${esc(e.type)}">${ico}</span><a class="yr" data-k="e" data-id="${e.id}" title="Ver el acontecimiento">${fmtYear(e.y)}${e.why ? ' <b class="why-dot">?</b>' : ''}</a>${e.parts.map(p => this.ref(p)).join('')}${why}</div>`;
    }
    para(parts) { return '<p>' + parts.flat().map(p => this.ref(p)).join('') + '</p>'; }
    pp(ch, size) { return ch ? PX.portraitHTML(this.sim, ch, size || 'sm') : ''; }
    lpp(ch, withTitle) { return ch ? this.pp(ch) + ' ' + this.lp(ch, withTitle) : '—'; }
    resChips(list, f) { return list.filter(k => !f || !PX.RES[k].ind || (PX.RES[k].era || 0) <= f.era + 1).map(k => `<span class="chip res" title="${esc(PX.RES[k].d)}"><img src="${PX.resIconURL(k)}"> ${esc(PX.RES[k].n)}</span>`).join(''); }
    onLink(e) {
      const a = e.target.closest('[data-k]');
      if (a) { e.preventDefault(); this.inspect({ k: a.dataset.k, id: +a.dataset.id }); this.focusRef({ k: a.dataset.k, id: +a.dataset.id }); return; }
      const b = e.target.closest('[data-act]');
      if (b) {
        const act = b.dataset.act;
        if (act === 'back') this.back();
        if (act === 'fwd') this.forward();
        if (act === 'hist') { const i = +b.dataset.i; const r = this.hist[i]; if (r) { this.fwd.push(this.cur, ...this.hist.slice(i + 1).reverse()); this.hist.length = i; this.cur = r; this.rend.sel = r; this.renderInspector(); } }
        if (act === 'follow') this.toggleFollow(this.cur);
        if (act === 'unfollow') { this.follow.delete(b.dataset.key); this.saveObserverPreferences?.(); this.refresh(true); }
        if (act === 'center') this.focusRef(this.cur);
        if (act === 'dead') { this.showDead = !this.showDead; this.refresh(true); }
        if (this.onAct) this.onAct(act, b);
        return;
      }
      const h3 = e.target.closest('h3.sec-h');
      if (h3) {
        const t = h3.dataset.sec;
        if (this.collapsed.has(t)) this.collapsed.delete(t); else this.collapsed.add(t);
        try { localStorage.setItem('px-collapsed', JSON.stringify([...this.collapsed])); } catch (err) { /* sin almacenamiento */ }
        this.refresh(true);
        return;
      }
      if (e.target.id === 'powers') { const r = this.powerAt(e); if (r && e.shiftKey && this.openPast) { this.openPast(r.y); return; } if (r && r.f) this.inspect({ k: 'f', id: r.f.id }); }
    }
    focusRef(r) {
      const s = this.sim;
      let c = null;
      if (!r) return;
      if (r.k === 'c') c = s.cities[r.id];
      else if (r.k === 'f') c = s.cities[s.factions[r.id].capital];
      else if (r.k === 'w') { const w = s.wars[r.id]; c = s.cities[w.target] || s.cities[(s.factions[w.def[0]] || {}).capital]; }
      else if (r.k === 'p') { const ch = s.chars[r.id]; const f = s.factions[ch.rulerOf >= 0 ? ch.rulerOf : ch.court]; if (f) c = s.cities[f.capital]; }
      else if (r.k === 'u') c = s.cities[s.cultures[r.id].origin];
      else if (r.k === 'r') c = s.cities[s.religions[r.id].holy];
      else if (r.k === 't') { const W = s.w.W; this.rend.focusTile(r.id % W, (r.id / W) | 0, 2); return; }
      if (c) this.rend.focusTile(c.x, c.y, r.k === 'c' ? 2 : 0);
    }

    // ───────── inspector
    inspect(ref, push = true) {
      if (push && this.cur && !(this.cur.k === ref.k && this.cur.id === ref.id)) { this.hist.push(this.cur); this.fwd = []; }
      if (this.hist.length > 40) this.hist.shift();
      this.cur = ref;
      this.rend.sel = ref;
      if (this.tab !== 'inspector') this.setTab('inspector');
      else this.renderInspector();
    }
    back() { const r = this.hist.pop(); if (r) { if (this.cur) this.fwd.push(this.cur); this.cur = r; this.rend.sel = r; if (this.tab !== 'inspector') this.setTab('inspector'); else this.renderInspector(); } }
    forward() { const r = this.fwd.pop(); if (r) { if (this.cur) this.hist.push(this.cur); this.cur = r; this.rend.sel = r; if (this.tab !== 'inspector') this.setTab('inspector'); else this.renderInspector(); } }
    renderEmpty() { $('#tab-inspector').innerHTML = '<p class="muted">Haz clic en el mapa para inspeccionar una ciudad o un reino.</p>'; }
    renderInspector() {
      const el = $('#tab-inspector');
      if (!this.cur || !this.sim) return this.renderEmpty();
      const st = el.scrollTop;
      const current = this.cur.k + '/' + this.cur.id;
      const open = el.dataset.current === current ? new Set([...el.querySelectorAll('details[data-history-detail][open]')].map(d => d.dataset.historyDetail)) : new Set();
      const back = this.navBar();
      let h = '';
      const { k, id } = this.cur;
      const s = this.sim;
      if (k === 'f') h = this.pFaction(s.factions[id]);
      else if (k === 'c') h = this.pCity(s.cities[id]);
      else if (k === 'p') h = this.pChar(s.chars[id]);
      else if (k === 'h') h = this.pHouse(s.houses[id]);
      else if (k === 'r') h = this.pReligion(s.religions[id]);
      else if (k === 'u') h = this.pCulture(s.cultures[id]);
      else if (k === 'w') h = this.pWar(s.wars[id]);
      else if (k === 't') h = this.pTile(id);
      else if (k === 'e') h = this.pEvent(id);
      else if (k === 'g') h = this.pGeo(s.geo[id]);
      else if (k === 'a') h = this.pArtifact(s.artifacts[id]);
      else if (k === 'm') h = this.pSite(s.sites[id]);
      else if (this.observerCard) h = this.observerCard(k, id);
      // la fuente pixel de los títulos no tiene tildes
      el.innerHTML = back + h.replace(/<h3>([^<]*)<\/h3>/g, (m, t) => '<h3>' + t.normalize('NFD').replace(/[\u0300-\u036f]/g, '') + '</h3>');
      this.sectionize(el);
      el.dataset.current = current;
      for (const detail of el.querySelectorAll('details[data-history-detail]')) detail.open = open.has(detail.dataset.historyDetail);
      el.scrollTop = st;
    }
    kv(rows) { return '<div class="kv">' + rows.filter(Boolean).map(([a, b]) => `<div>${a}</div><div>${b}</div>`).join('') + '</div>'; }
    traits(ch) {
      return ch.traits.map(t => { const d = PX.TRAITS[t]; return `<span class="chip ${GOOD.has(t) ? 't-good' : BAD.has(t) ? 't-bad' : ''}" title="${esc(d.d)}">${esc(d.n)}</span>`; }).join('');
    }
    events(filterFn, max = 25) {
      const out = [];
      for (let i = this.sim.chron.length - 1; i >= 0 && out.length < max; i--) { const e = this.sim.chron[i]; if (filterFn(e)) out.push(e); }
      return out.length ? out.map(e => this.entryHTML(e)).join('') : '<p class="muted">Sin acontecimientos registrados.</p>';
    }
    mentions(k, id) { return e => e.parts.some(p => typeof p === 'object' && p.k === k && p.id === id); }

    pFaction(f) {
      const s = this.sim;
      const ruler = s.chars[f.ruler], heir = s.chars[f.heir];
      const house = s.houses[f.house];
      const cap = s.cities[f.capital];
      const era = PX.ERAS[f.era];
      let h = `<div class="insp-head"><img class="flag" src="${PX.flagURL(f)}"><div><h2 style="color:${rgbCss(shade(f.color, 1.5))}">${esc(f.name)}</h2>
        <div class="sub"><span title="${esc(PX.GOV[f.gov].d || '')}">${PX.GOV[f.gov].n}</span> · ${era.n}${f.alive ? '' : ` · desaparecida en el ${fmtYear(f.died)}`}</div></div>${ruler && f.alive ? this.pp(ruler, 'md') : ''}</div>`;
      if (f.alive && (f.excom > s.year || f.blessed > s.year)) h += `<div class="banner ${f.excom > s.year ? 'bad' : 'good'}">${f.excom > s.year ? '✠ Soberano excomulgado' : '✦ Bendecido por la fe'}</div>`;
      const ov = s.factions[f.overlord];
      const vassals = s.factions.filter(o => o.alive && o.overlord === f.id);
      h += this.kv([
        ['Gobernante', ruler && f.alive ? `${this.lp(ruler, true)} <span class="muted">(${s.age(ruler)} años)</span>` : '—'],
        !PX.GOV[f.gov].elective && ['Heredero', heir ? `${this.lp(heir)} <span class="muted">(${s.age(heir)})</span>` : '<span class="muted">ninguno</span>'],
        ['Dinastía', this.lh(house)],
        s.humanAge && ['Era estatal', esc(era.n)],
        s.humanAge && ['Era mundial', esc(PX.ERAS[s.kno?.worldEra ?? s.leadingEra()].n)],
        ['Capital', this.lc(cap)],
        ['Población', fmtNum(f.pop)],
        ['Ciudades', String(f.cities.length) + ` <span class="muted">(máx. observado ${Math.max(f.peakCities || 0, f.cities.length)})</span>`],
        ['Poder militar', fmtNum(f.mil)],
        ['Tesoro', `${fmtNum(f.gold)} <span class="muted">(${f.income >= 0 ? '+' : ''}${f.income.toFixed(1)}/año)</span>`],
        ['Prestigio', fmtNum(f.prestige)],
        ['Cultura', this.lu(s.cultures[f.culture])],
        ['Religión', this.lr(s.religions[f.religion])],
        ['Sucesión', esc(PX.LAWS[s.cultures[f.culture].law])],
        s.cultures[f.culture].ethos && ['Carácter', esc(s.ethosAdj(s.cultures[f.culture], 3).join(', ') || 'templado')],
        f.ideo && ['Ideología', `<span title="${esc(PX.IDEO[f.ideo].d)}">${esc(PX.IDEO[f.ideo].n)}</span> <span class="muted">(desde ${f.ideoY})</span>`],
        ['Fundación', fmtYear(f.founded) + (f.parent >= 0 ? ` · de ${this.lf(s.factions[f.parent])}` : '')],
        ov && ['Señor feudal', this.lf(ov)],
        vassals.length && ['Vasallos', vassals.map(v => this.lf(v)).join('<br>')],
        f.golden > 0 && ['Edad de Oro', `${f.golden} años restantes`],
      ]);
      const nextEra = PX.ERAS[f.era + 1];
      if (f.tp < era.tp) {
        h += `<p class="sub">Saber por debajo del umbral de su era · faltan ${fmtNum(Math.ceil(era.tp - f.tp))} puntos para recuperarlo.</p>`;
      } else if (nextEra) {
        const progress = Math.min(1, (f.tp - era.tp) / (nextEra.tp - era.tp));
        h += `<p class="sub">Hacia ${PX.eraName(f.era + 1, 'a').replace(/^a la /, 'la ').replace(/^al /, 'el ')} · ${Math.round(progress * 100)} %</p><progress class="era-progress" max="1" value="${progress}"></progress>`;
      }
      if (f.alive) {
        const wars = s.wars.filter(w => w.active && (w.att.includes(f.id) || w.def.includes(f.id)));
        if (wars.length) h += '<h3>GUERRAS ACTIVAS</h3>' + wars.map(w => `<div class="row"><span class="grow">${this.lw(w)}</span><span class="num">desde ${w.start}</span></div>`).join('');
        if (f.res.length || f.imports.length) {
          h += '<h3>RECURSOS</h3>' + (this.resChips(f.res, f) || '<span class="muted">ninguno propio</span>');
          const imp = this.resChips(f.imports, f);
          if (imp) h += '<div class="sub" style="margin-top:4px">Importados por comercio:</div>' + imp;
        }
        if (f.partners && f.partners.size) h += '<h3>SOCIOS COMERCIALES</h3>' + [...f.partners].map(id => `<div class="row">${this.lf(s.factions[id])}</div>`).join('');
        const rels = f.neighbors.map(id => ({ o: s.factions[id], r: s.peekRel(f.id, id) })).filter(x => x.o.alive && x.r).sort((a, b) => a.r.op - b.r.op);
        if (rels.length) {
          h += '<h3>RELACIONES</h3>';
          for (const { o, r } of rels) {
            const st = o.overlord === f.id || f.overlord === o.id ? 'vasallo' : r.st;
            const lbl = { guerra: 'Guerra', alianza: 'Alianza', paz: s.year < r.truce ? 'Tregua' : 'Paz', vasallo: 'Vasallaje' }[st];
            const col = r.op >= 0 ? 'var(--green)' : 'var(--red)';
            h += `<div class="row"><span class="grow">${this.lf(o)}</span><span class="st ${st}">${lbl}</span><span class="num" style="color:${col};width:36px;text-align:right">${r.op > 0 ? '+' : ''}${Math.round(r.op)}</span></div>`;
          }
        }
        const local = s.personIndex && !s.phaseStatus ? (s.personIndex().court.get(f.id) || []).map(id => s.chars[id]) : s.courtOf(f);
        const court = local.filter(c => c.id !== f.ruler).sort((a, b) => a.born - b.born);
        if (court.length) {
          h += '<h3>CORTE Y FAMILIA</h3>';
          h += court.slice(0, 16).map(c => `<div class="row"><span class="grow">${this.lpp(c)}${c.house !== f.house && c.house >= 0 ? ` <span class="muted">(${esc(s.houses[c.house].name)})</span>` : ''}</span><span class="num">${s.age(c)} años</span></div>`).join('');
        }
        const notable = s.living.map(id => s.chars[id]).filter(c => c.faction === f.id && c.court < 0 && c.role && c.died == null).concat(f.generals.map(id => s.chars[id]).filter(c => c.died == null));
        if (notable.length) h += '<h3>PERSONAJES NOTABLES</h3>' + notable.slice(0, 10).map(c => `<div class="row"><span class="grow">${this.lpp(c)}</span><span class="num">${esc(c.role)}</span></div>`).join('');
        const cities = f.cities.map(id => s.cities[id]).sort((a, b) => b.pop - a.pop);
        h += '<h3>CIUDADES</h3>' + cities.slice(0, 14).map(c => `<div class="row"><span class="grow">${f.capital === c.id ? '★ ' : ''}${this.lc(c)}</span><span class="num">${PX.LEVEL_NAME[c.level]} · ${fmtNum(c.pop)}</span></div>`).join('') + (cities.length > 14 ? `<div class="muted">… y ${cities.length - 14} más</div>` : '');
      }
      h += '<h3>GOBERNANTES</h3>';
      const rl = f.rulers.slice().reverse().slice(0, 25);
      h += rl.map(id => { const c = s.chars[id]; return `<div class="row"><span class="num" style="width:90px">${c.reignStart}–${c.reignEnd != null ? c.reignEnd : '…'}</span><span class="grow">${this.lpp(c)}</span><span class="num">${esc(c.house >= 0 ? s.houses[c.house].name : '')}</span></div>`; }).join('');
      if (f.rulers.length > 25) h += `<div class="muted">… ${f.rulers.length - 25} gobernantes anteriores</div>`;
      if (f.epochs && f.epochs.length) h += '<h3>ÉPOCAS</h3>' + f.epochs.slice(-14).reverse().map(e => `<div class="row"><span class="num" style="width:90px">${e.y0}–${e.y1}</span><span class="grow"><b>${esc(e.n)}</b><br><span class="muted">${esc(e.why || '')}</span></span></div>`).join('');
      if (f.code && typeof f.code === 'object' && f.code.n) h += `<h3>LEYES</h3><div class="legend-box"><b>${esc(f.code.n)}</b> <span class="muted">(${fmtYear(f.code.y)}${s.chars[f.code.by] ? ', por ' + this.lp(s.chars[f.code.by]) : ''})</span><br>${(f.code.laws || []).map(l => '· ' + esc(l.charAt(0).toUpperCase() + l.slice(1))).join('<br>')}</div>`;
      const invK = Object.keys(f.invs || {});
      if (invK.length) {
        const own = invK.filter(k => s.firstInv && s.firstInv[k] && s.firstInv[k].f === f.id);
        h += `<h3>INVENTOS <span class="muted">(${invK.length} de ${PX.INVENTIONS.length})</span></h3>`;
        h += own.map(k => { const fi = s.firstInv[k]; return `<div class="row"><span class="grow">✦ <b>${esc(PX.INV_BY[k].n)}</b> · ${this.lp(s.chars[fi.by])}</span><span class="num">${fi.y}</span></div>`; }).join('');
        h += '<div style="margin-top:4px">' + invK.filter(k => own.indexOf(k) < 0).map(k => { const iv = f.invs[k]; const src = iv.from >= 0 ? s.factions[iv.from] : null; return `<span class="chip" title="${esc(src ? 'Aprendido de ' + src.name + ' (' + iv.y + ')' : iv.from === -2 ? 'Saber antiguo' : 'Descubierto por su cuenta (' + iv.y + ')')}">${esc(PX.INV_BY[k].n)}</span>`; }).join('') + '</div>';
      }
      if (f.sagas && f.sagas.length) h += '<h3>CANTARES</h3>' + f.sagas.map(sg => `<div class="row"><span class="grow">«${esc(sg.n)}» · ${this.lp(s.chars[sg.ch])}</span><span class="num">${sg.y}</span></div>`).join('');
      h += '<h3>ANALES</h3><div class="bio">' + s.annals(f).map(p => this.para(p)).join('') + '</div>';
      h += '<h3>HISTORIA RECIENTE</h3>' + this.events(this.mentions('f', f.id), 20);
      return h;
    }

    pCity(c) {
      const s = this.sim; const f = s.factions[c.faction];
      const urbanStatus = c.alive ? PX.LEVEL_NAME[c.level] : c.merged != null ? 'Barrio incorporado' : 'Ruinas';
      let h = `<div class="insp-head"><img class="flag" src="${PX.flagURL(f)}"><div><h2>${f.capital === c.id ? '★ ' : ''}${esc(c.name)}</h2>${c.alive && s.cityEpithet && s.cityEpithet(c) ? `<div class="epi">${esc(s.cityEpithet(c))}</div>` : ''}<div class="sub">${urbanStatus} · ${esc(PX.BIOMES[s.w.biome[c.i]].n)}${c.coastal ? ' · costera' : ''}</div></div></div>`;
      h += this.kv([
        ['Reino', this.lf(f)],
        this.placeHTML && this.placeHTML(c.x, c.y) && ['Lugar', this.placeHTML(c.x, c.y)],
        ['Población', c.alive ? fmtNum(c.pop) + ` <span class="muted">/ ${fmtNum(c.cap)} máx.</span>` : `${c.merged != null ? 'incorporada' : 'abandonada'} en ${fmtYear(c.destroyed)}`],
        ['Máximo', fmtNum(c.peak)],
        ['Cultura', this.lu(s.cultures[c.culture])],
        ['Religión', this.lr(s.religions[c.religion])],
        ['Fundada', fmtYear(c.founded) + (c.parent >= 0 ? ` por colonos de ${this.lc(s.cities[c.parent])}` : '')],
        c.merged != null && s.cities[c.merged] && ['Ciudad sucesora', this.lc(s.cities[c.merged])],
        ['Territorio', `${c.tiles} casillas`],
        c.alive && c.urban && ['Paisaje', `${c.urban.length} barrios · ${c.fields.length} campos${c.mines.length ? ' · ' + c.mines.length + ' minas' : ''}${c.walls ? ' · amurallada' : ''}`],
        c.coastal && ['Puerto', c.port >= 0 ? 'sí' : 'no'],
        c.routes && ['Rutas comerciales', String(c.routes)],
        c.plague > 0 && ['Plaga', '<span style="color:var(--green)">infectada</span>'],
      ]);
      if (c.alive) h += `<div class="sub" style="margin-top:6px">Estabilidad ${Math.round(c.stability * 100)}%</div><div class="bar"><i style="width:${c.stability * 100}%;background:${c.stability < 0.35 ? 'var(--red)' : c.stability < 0.6 ? 'var(--gold)' : 'var(--green)'}"></i></div>`;
      if (c.legend) h += `<div class="legend-box">${esc(c.legend)}</div>`;
      if (this.cityExtra) h += this.cityExtra(c);
      const urbanHistory = c.alive ? c.urbanHeritage : c.urbanArchive;
      if (urbanHistory?.length) h += '<h3>PATRIMONIO DE LA CONURBACIÓN</h3>' + urbanHistory.map(entry =>
        `<div class="row"><span class="grow">${esc(entry.institution.n || entry.institution.name || entry.type)} · ${esc(entry.status)} · ${this.lc(s.cities[c.alive ? entry.from : entry.to])}</span><span class="num">${fmtYear(entry.y)}</span></div>`).join('');
      if (c.res.length) h += '<h3>RECURSOS</h3>' + this.resChips([...new Set(c.res)]);
      const rts = s.routes.filter(rt => rt.a === c.id || rt.b === c.id);
      if (rts.length) h += '<h3>RUTAS COMERCIALES</h3>' + rts.map(rt => { const o = s.cities[rt.a === c.id ? rt.b : rt.a]; return `<div class="row"><span class="grow">${rt.sea ? '⚓' : '🐪'} ${this.lc(o)} <span class="muted">(${esc(s.factions[o.faction].name)})</span></span><span class="num">${rt.blocked ? 'bloqueada' : 'activa'}</span></div>`; }).join('');
      if (c.wonders.length) h += '<h3>GRANDES OBRAS</h3>' + c.wonders.map(w => `<div class="row"><span class="grow">✦ ${esc(w.n)}</span><span class="num">${fmtYear(w.y)}</span></div>`).join('');
      const owners = [...new Set(c.owners)];
      if (owners.length > 1) h += '<h3>SOBERANOS</h3>' + owners.map(id => `<div class="row">${this.lf(s.factions[id])}</div>`).join('');
      const people = s.chars.filter(ch => ch.city === c.id).slice(-8);
      if (people.length) h += '<h3>HIJOS ILUSTRES</h3>' + people.map(ch => `<div class="row"><span class="grow">${this.lpp(ch)}</span><span class="num">${esc(ch.role)}</span></div>`).join('');
      h += '<h3>HISTORIA</h3>' + this.events(this.mentions('c', c.id), 20);
      return h;
    }

    pChar(ch) {
      const s = this.sim;
      const house = s.houses[ch.house];
      const f = s.factions[ch.court >= 0 ? ch.court : ch.faction];
      const age = s.age(ch);
      const title = ch.rulerOf >= 0 ? s.titleOf(ch) + (ch.reignEnd == null && ch.died == null ? '' : ' (antes)') : ch.role;
      let h = `<div class="insp-head char-head">${this.pp(ch, 'xl')}<div><h2>${esc(s.charName(ch))}</h2><div class="sub">${esc(title || (ch.female ? 'Noble' : 'Noble'))}${house ? ' · Casa ' + esc(house.name) : ''}</div>${house ? `<img class="coat" src="${PX.coatURL(house.coat)}" style="margin-top:4px">` : ''}</div></div>`;
      const fa = s.chars[ch.father], mo = s.chars[ch.mother];
      const sp = [...new Set(ch.spouses)].map(id => s.chars[id]).filter(Boolean);
      const kids = [...new Set(ch.children)].map(id => s.chars[id]).filter(Boolean);
      const relation = { biologico: 'biológica', adoptivo: 'adoptiva', legitimado: 'por legitimación', mitico: 'por atribución mítica' }[ch.parentKind || 'biologico'];
      const familyIssues = s.familyIssues(ch).concat(s.familyCycles([ch]));
      const familyLabels = { duplicateParent: 'Progenitor duplicado', missingParent: 'Progenitor sin registro', selfParent: 'Autorreferencia parental',
        childBacklink: 'Falta el enlace recíproco del hijo', parentChronology: 'Cronología parental incompatible', deathChronology: 'Muerte anterior al nacimiento',
        duplicateLink: 'Vínculo duplicado', invalidChild: 'Hijo sin vínculo válido', invalidSpouse: 'Cónyuge sin vínculo válido',
        currentSpouse: 'Matrimonio vigente no recíproco', missingHouse: 'Casa sin registro', parentCycle: 'Ciclo de ascendencia' };
      const deathTxt = { natural: 'causas naturales', batalla: 'en batalla', asesinato: 'asesinato', ejecutado: 'ejecución', plaga: 'la plaga', duelo: 'en duelo', partida: 'partió para no volver' }[ch.cause] || ch.cause;
      h += this.kv([
        ['Edad', ch.died != null ? `${age} años (murió en el ${fmtYear(ch.died)} · ${deathTxt})` : `${age} años`],
        ['Nacimiento', fmtYear(ch.born)],
        ['Sexo', ch.female ? 'Mujer' : 'Hombre'],
        ['Casa', this.lh(house)],
        f && ['Reino', this.lf(f)],
        ch.rulerOf >= 0 && ['Reinado', `${ch.reignStart} – ${ch.reignEnd != null ? ch.reignEnd : 'presente'} en ${this.lf(s.factions[ch.rulerOf])}`],
        ['Cultura', this.lu(s.cultures[ch.culture])],
        ch.city >= 0 && ['Ciudad natal', this.lc(s.cities[ch.city])],
        (fa || mo) && ['Filiación ' + (relation || ''), [fa, mo].filter(Boolean).map(p => this.lp(p)).join(' y ')],
        familyIssues.length && ['Anomalías genealógicas', [...new Set(familyIssues.map(e => familyLabels[e.code]))].join(' · ')],
        sp.length && ['Cónyuge', sp.map(p => this.lp(p)).join(', ')],
      ]);
      if (this.charExtra) h += this.charExtra(ch);
      if (ch.legend && ch.legend.length) h += '<h3>LEYENDA</h3>' + ch.legend.map(l => `<div class="legend-box"><b>✦ ${esc(PX.LEGEND[l.k].n[ch.female ? 1 : 0])}</b> <span class="muted">· ${fmtYear(l.y)}</span><br>${esc(PX.LEGEND[l.k].d)}</div>`).join('');
      if (ch.prophecy) h += `<div class="why"><b>Profecía.</b> «${esc(ch.prophecy.t)}» <span class="muted">— ${esc(ch.prophecy.seer)}, ${fmtYear(ch.prophecy.y)}${ch.prophecy.ok == null ? '' : ch.prophecy.ok ? ' · cumplida' : ' · no se cumplió'}</span></div>`;
      h += '<h3>BIOGRAFÍA</h3><div class="bio">' + s.biography(ch).map(p => this.para(p)).join('') + '</div>';
      h += '<h3>RASGOS</h3>' + (this.traits(ch) || '<span class="muted">—</span>');
      h += `<div class="kv" style="margin-top:8px"><div>Marcialidad</div><div>${ch.mar}</div><div>Diplomacia</div><div>${ch.dip}</div><div>Administración</div><div>${ch.ste}</div><div>Saber</div><div>${ch.lea}</div></div>`;
      if (kids.length) h += '<h3>HIJOS</h3>' + kids.map(k => `<div class="row"><span class="grow">${this.lpp(k, true)}</span><span class="num">${k.died != null ? `† ${k.died}` : s.age(k) + ' años'}</span></div>`).join('');
      h += '<h3>CRÓNICA</h3>' + this.events(this.mentions('p', ch.id), 15);
      return h;
    }

    pHouse(hs) {
      const s = this.sim;
      const members = hs.members.map(id => s.chars[id]);
      const alive = members.filter(m => m.died == null);
      const rulers = members.filter(m => m.rulerOf >= 0).sort((a, b) => a.reignStart - b.reignStart);
      let h = `<div class="insp-head"><img class="coat" src="${PX.coatURL(hs.coat)}"><div><h2>Casa ${esc(hs.name)}</h2><div class="sub">${hs.noble && !hs.rulers ? 'Casa noble' : 'Dinastía'}${alive.length ? '' : ' · extinta'}</div></div></div>`;
      h += this.kv([
        ['Fundador', this.lp(s.chars[hs.founder])],
        ['Fundada', fmtYear(hs.founded)],
        ['Cultura', this.lu(s.cultures[hs.culture])],
        ['Prestigio', fmtNum(hs.prestige)],
        ['Miembros', `${members.length} <span class="muted">(${alive.length} vivos)</span>`],
        ['Gobernantes', String(hs.rulers)],
        hs.realms.length && ['Reinos', hs.realms.map(id => this.lf(s.factions[id])).join('<br>')],
      ]);
      const feuds = (s.feuds || []).filter(x => x.a === hs.id || x.b === hs.id);
      if (feuds.length) h += '<h3>RIVALIDADES</h3>' + feuds.map(x => { const o = s.houses[x.a === hs.id ? x.b : x.a]; return `<div class="row"><span class="grow">⚔ ${this.lh(o)}<br><span class="muted">${esc(x.why)}${x.end ? ` · terminó en ${x.end}${x.endWhy === 'paz' ? ' con la paz' : ''}` : ''}</span></span><span class="num">${x.y}</span></div>`; }).join('');
      if (rulers.length) h += '<h3>LEGADO: GOBERNANTES</h3>' + rulers.map(c => `<div class="row"><span class="num" style="width:90px">${c.reignStart}–${c.reignEnd != null ? c.reignEnd : '…'}</span><span class="grow">${this.lpp(c, true)}</span></div>`).join('');
      // árbol por generaciones
      const gen = new Map();
      const depth = c => { let d = 0, p = c; const seen = new Set(); while (p && !seen.has(p.id)) { seen.add(p.id); const par = [s.chars[p.father], s.chars[p.mother]].find(x => x && x.house === hs.id); if (!par) break; d++; p = par; } return d; };
      for (const m of members) { const d = depth(m); if (!gen.has(d)) gen.set(d, []); gen.get(d).push(m); }
      const gens = [...gen.keys()].sort((a, b) => a - b);
      h += '<h3>ÁRBOL FAMILIAR</h3><div class="tree">';
      const maxG = 12;
      const start = Math.max(0, gens.length - maxG);
      if (start > 0) h += `<div class="muted">… ${start} generaciones anteriores</div>`;
      for (const g of gens.slice(start)) {
        h += `<div class="gen"><span class="muted">Gen. ${g + 1}:</span> ` + gen.get(g).slice(0, 14).map(m => this.lp(m)).join(', ') + (gen.get(g).length > 14 ? ' …' : '') + '</div>';
      }
      h += '</div>';
      return h;
    }

    pReligion(r) {
      const s = this.sim;
      const states = s.factions.filter(f => f.alive && f.religion === r.id);
      let h = `<div class="insp-head"><span class="sw" style="background:${r.css};width:40px;height:40px"></span><div><h2>${esc(r.name)}</h2><div class="sub">${r.folk ? 'Fe tradicional' : 'Religión organizada'}${r.alive ? '' : ` · extinta en ${r.died}`}</div></div></div>`;
      h += this.kv([
        ['Divinidad', esc(r.deity)],
        ['Fundador', r.founder >= 0 ? this.lp(s.chars[r.founder]) : '<span class="muted">tradición ancestral</span>'],
        ['Fundada', fmtYear(r.founded)],
        ['Ciudad santa', this.lc(s.cities[r.holy])],
        r.parent >= 0 && ['Deriva de', this.lr(s.religions[r.parent])],
        ['Fieles', fmtNum(r.followers)],
        ['Ciudades', String(r.cities)],
      ]);
      const gods = s.pantheon(r, false);
      h += `<h3>${gods.length > 1 ? 'PANTEÓN' : 'DIVINIDAD'}</h3>` + gods.map(g => `<div class="row"><span class="grow">${g.main ? '☀ ' : g.foe ? '☾ ' : '· '}<b>${esc(g.n)}</b></span><span class="num">${esc(s.godTitle(g))}${g.main ? ' · supremo' : g.foe ? ' · enemigo' : ''}</span></div>`).join('');
      h += '<h3>DOGMAS</h3>' + r.tenets.map(t => `<span class="chip" title="${esc(PX.TENETS[t].d)}">${esc(PX.TENETS[t].n)}</span>`).join('');
      if (states.length) h += '<h3>RELIGIÓN OFICIAL DE</h3>' + states.map(f => `<div class="row">${this.lf(f)}</div>`).join('');
      h += '<h3>HISTORIA</h3>' + this.events(this.mentions('r', r.id), 15);
      return h;
    }

    pCulture(u) {
      const s = this.sim;
      const fs = s.factions.filter(f => f.alive && f.culture === u.id);
      let h = `<div class="insp-head"><span class="sw" style="background:${u.css};width:40px;height:40px"></span><div><h2>Cultura ${esc(u.name)}</h2><div class="sub">${u.alive ? 'Viva' : 'Desaparecida'}</div></div></div>`;
      const r = new PX.Rand(u.id * 7 + 1);
      const ex = () => [PX.Lang.male(u.lang, r), PX.Lang.female(u.lang, r), PX.Lang.place(u.lang, r)];
      const [m, fe, pl] = ex();
      h += this.kv([
        ['Surgió', fmtYear(u.founded) + (u.origin >= 0 ? ` en ${this.lc(s.cities[u.origin])}` : '')],
        u.parent >= 0 && ['Deriva de', this.lu(s.cultures[u.parent])],
        ['Población', fmtNum(u.pop)],
        ['Ciudades', String(u.cities)],
        ['Sucesión', esc(PX.LAWS[u.law])],
        u.home && ['Tierra natal', esc(PX.ENV[u.home].n.charAt(0).toUpperCase() + PX.ENV[u.home].n.slice(1))],
        ['Estilo', esc(PX.STYLES[u.style] ? PX.STYLES[u.style].n : u.style)],
        u.family != null && u.family !== u.id && s.cultures[u.family] && ['Familia', `${this.lu(s.cultures[u.family])} <span class="muted">(${s.cultures.filter(x => x.family === u.family).length} culturas)</span>`],
        ['Idioma', `<span class="muted">ej.: ${esc(m)}, ${esc(fe)}, ${esc(pl)}</span>`],
      ]);
      h += '<h3>MITO DE ORIGEN</h3><div class="bio">' + s.mythOf(u, false).map(p => this.para(p)).join('') + '</div>';
      h += '<h3>COSTUMBRES</h3>' + u.traditions.map(t => `<span class="chip" title="${esc(PX.TRADITIONS[t].d)}">${esc(PX.TRADITIONS[t].n)}</span>`).join('');
      if (u.ethos) {
        h += '<h3>CARÁCTER</h3>' + ['guerra', 'fe', 'apertura', 'orden'].map(a => { const v = u.ethos[a], L = PX.ETHOS_AX[a]; return `<div class="row ethos"><span class="${v < -0.25 ? 'on' : 'muted'}" style="width:96px">${L[0]}</span><span class="grow"><span class="bar" style="position:relative;display:block;margin-top:0"><i style="position:absolute;left:${v < 0 ? 50 + v * 50 : 50}%;width:${Math.max(2, Math.abs(v) * 50)}%;background:${v < 0 ? 'var(--blue)' : 'var(--gold)'}"></i><i style="position:absolute;left:50%;width:1px;background:#666"></i></span></span><span class="${v > 0.25 ? 'on' : 'muted'}" style="width:96px;text-align:right">${L[1]}</span></div>`; }).join('');
        h += '<h3>VIDA COTIDIANA</h3><div class="bio">' + s.customsOf(u).map(t => `<p>${esc(t)}</p>`).join('') + '</div>';
      }
      const anc = []; for (let p = s.cultures[u.parent]; p && anc.length < 8; p = s.cultures[p.parent]) anc.push(p);
      const kids = s.cultures.filter(x => x.parent === u.id);
      if (anc.length || kids.length) {
        h += '<h3>LINAJE</h3>';
        if (anc.length) h += `<div class="row"><span class="muted" style="width:96px">Ancestros</span><span class="grow" style="white-space:normal">${anc.map(a => this.lu(a)).join(' ← ')}</span></div>`;
        if (kids.length) h += `<div class="row"><span class="muted" style="width:96px">Descendientes</span><span class="grow" style="white-space:normal">${kids.slice(0, 16).map(a => this.lu(a)).join(', ')}${kids.length > 16 ? ` y ${kids.length - 16} más` : ''}</span></div>`;
      }
      {
        const lx = PX.lexOf(s, u, false), p = u.parent >= 0 ? s.cultures[u.parent] : null, plx = p ? PX.lexOf(s, p, false) : null;
        const sis = s.cultures.filter(x => x.parent === u.id && x.tongueY);
        h += `<h3>LENGUA: ${esc(PX.tongueName(u).toUpperCase())}</h3>`;
        h += `<p class="small">${u.dialect ? 'Dialecto' : 'Lengua'} ${p ? `nacida del ${this.ref({ k: 'u', id: p.id, n: PX.tongueAdj(p) })} ${u.tongueY ? 'en el año ' + u.tongueY : ''}${u.splitWhy === 'mar' ? ', al otro lado del mar' : u.splitWhy === 'aislamiento' ? ', en el aislamiento' : u.splitWhy === 'frontera' ? ', tras una frontera' : u.splitWhy === 'lejania' ? ', en tierras lejanas' : ''}` : 'madre de su propia familia'}.</p>`;
        h += '<div class="lex">' + PX.LEX.map(k => `<span><b>${esc(lx[k])}</b><i>${k}${plx && plx[k] !== lx[k] ? ' · antes «' + esc(plx[k]) + '»' : ''}</i></span>`).join('') + '</div>';
        if (sis.length) h += `<div class="row"><span class="muted" style="width:96px">Lenguas hijas</span><span class="grow" style="white-space:normal">${sis.map(x => this.ref({ k: 'u', id: x.id, n: PX.tongueName(x) })).join(', ')}</span></div>`;
      }
      if (fs.length) h += '<h3>REINOS DE ESTA CULTURA</h3>' + fs.map(f => `<div class="row">${this.lf(f)}</div>`).join('');
      h += '<h3>HISTORIA</h3>' + this.events(this.mentions('u', u.id), 15);
      return h;
    }

    pWar(w) {
      const s = this.sim;
      const side = ids => ids.map(id => this.lf(s.factions[id])).join('<br>') || '—';
      const CAUSE = { santa: 'Guerra santa', cruzada: 'Cruzada', reconquista: 'Reconquista', reclamo: 'Reclamación dinástica', venganza: 'Venganza', riquezas: 'Codicia de riquezas', excomunion: 'Castigo a un excomulgado', ambicion: 'Ambición de conquista', saqueo: 'Saqueo', insulto: 'Honor ofendido', frontera: 'Disputa fronteriza', civil: 'Guerra civil', independencia: 'Independencia', vasallo: 'Rebelión de un vasallo', conquista: 'Conquista', reunificacion: 'Reunificación', mito: 'Una versión oficial que acusa', falso: 'Un documento falsificado', revancha: 'Revancha', irredenta: 'Tierra de los antepasados', herencia: 'Disputa por la herencia', deuda: 'Deudas impagadas', crisis: 'Crisis diplomática', subsidiaria: 'Guerra por delegación', mundial: 'Guerra mundial' };
      let h = `<h2>${esc(w.name)}</h2><div class="sub">${w.active ? 'En curso' : 'Terminada'} · ${fmtYear(w.start)}${w.end ? ' – ' + w.end : ''}${w.end ? ` · ${w.end - w.start} años` : ''}</div>`;
      if (w.why) h += `<div class="why"><b>${esc(CAUSE[w.cause] || 'Causa')}.</b> ${esc(w.why)}</div>`;
      const lA = s.chars[w.leaders && w.leaders[0]], lD = s.chars[w.leaders && w.leaders[1]];
      if (lA || lD) h += `<div class="versus"><div>${lA ? this.pp(lA, 'md') + '<br>' + this.lp(lA, true) : ''}</div><div class="vs">VS</div><div>${lD ? this.pp(lD, 'md') + '<br>' + this.lp(lD, true) : ''}</div></div>`;
      h += this.kv([
        ['Atacantes', side(w.att)],
        ['Defensores', side(w.def)],
        ['Batallas', String(w.battles)],
        ['Ciudades tomadas', String(w.captured)],
        w.deaths && ['Muertos', '≈ ' + fmtNum(w.deaths)],
        ['Balance', `${w.score > 0 ? '+' : ''}${Math.round(w.score)} <span class="muted">(+ favorece al atacante)</span>`],
        w.result && ['Resultado', esc(w.result)],
      ]);
      const heroes = Object.entries(w.heroes || {}).sort((a, b) => b[1] - a[1]).slice(0, 4);
      if (heroes.length) h += '<h3>HÉROES</h3>' + heroes.map(([id, n]) => `<div class="row"><span class="grow">${this.lpp(s.chars[id], true)}</span><span class="num">${n} conquista${n > 1 ? 's' : ''}</span></div>`).join('');
      if (w.events && w.events.length) {
        // los que se suman el mismo año por la misma razón van en una sola línea
        const groups = [];
        for (const e of w.events) {
          const p = e.parts, solo = p.length >= 2 && p[0] && typeof p[0] === 'object' && p.slice(1).every(x => typeof x === 'string');
          const txt = solo ? p.slice(1).join('') : '';
          let g = null;
          if (solo) for (let q = groups.length - 1; q >= 0 && groups[q].y === e.y; q--) if (groups[q].txt === txt) { g = groups[q]; break; }
          if (g) { g.refs.push(p[0]); continue; }
          groups.push(solo ? { y: e.y, txt, refs: [p[0]] } : { y: e.y, parts: p });
        }
        const plural = t => t.replace(/\bse une\b/g, 'se unen').replace(/\bacude\b/g, 'acuden').replace(/\bfiel\b/g, 'fieles').replace(/\bcomo vasallo\b/g, 'como vasallos').replace(/\bcambia\b/g, 'cambian').replace(/\babandona\b/g, 'abandonan');
        const row = g => {
          let body;
          if (g.parts) body = g.parts.map(p => this.ref(p)).join('');
          else if (g.refs.length === 1) body = this.ref(g.refs[0]) + esc(g.txt);
          else body = g.refs.map((r, i) => (i ? (i === g.refs.length - 1 ? ' y ' : ', ') : '') + this.ref(r)).join('') + esc(plural(g.txt));
          return `<div class="entry"><span class="ic"></span><span class="yr">${g.y}</span><span class="et">${body}</span></div>`;
        };
        h += '<h3>RELATO DE LA GUERRA</h3><div class="saga">' + groups.map(row).join('') + '</div>';
      }
      else h += '<h3>CRÓNICA DE LA GUERRA</h3>' + this.events(this.mentions('w', w.id), 30);
      return h;
    }

    pEvent(id) {
      const s = this.sim;
      const e = s.getEvent(id);
      if (!e) return '<p class="muted">El registro de este acontecimiento no se conserva en la partida.</p>';
      if (e.retracted) return `<p class="muted">La crónica retiró esta entrada del año ${fmtYear(e.y)}.</p>`;
      let h = `<div class="sub">${fmtYear(e.y)} · ${TYPES[e.type] || ''}</div><div class="event-main">${e.parts.map(p => this.ref(p)).join('')}</div>`;
      if (e.why) h += `<div class="why"><b>Relato de la crónica.</b> ${esc(e.why)}</div>`;
      const refs = e.parts.filter(p => typeof p === 'object');
      const seen = new Set();
      let ctx = '';
      const records = { p: s.chars, f: s.factions, w: s.wars, c: s.cities, r: s.religions };
      for (const p of refs) {
        const key = p.k + p.id; if (seen.has(key)) continue; seen.add(key);
        if (records[p.k] && !records[p.k][p.id]) continue;
        if (p.k === 'p') { const ch = s.chars[p.id]; const bio = s.biography(ch); ctx += `<div class="ctx">${this.pp(ch, 'md')}<div>${this.lp(ch, true)}${bio[1] ? this.para(bio[1]) : this.para(bio[0])}</div></div>`; }
        else if (p.k === 'f') { const f = s.factions[p.id]; const ru = s.chars[f.ruler]; ctx += `<div class="ctx"><img class="flag" src="${PX.flagURL(f)}"><div>${this.lf(f)}<p>${PX.GOV[f.gov].n}, ${f.cities.length} ${f.cities.length === 1 ? 'ciudad' : 'ciudades'}, ${fmtNum(f.pop)} hab.${ru ? ' Gobierna ' + this.lp(ru, true) + '.' : ''}</p></div></div>`; }
        else if (p.k === 'w') { const w = s.wars[p.id]; if (w.why && w.why !== e.why) ctx += `<div class="ctx"><div>${this.lw(w)}<p>${esc(w.why)}</p></div></div>`; }
        else if (p.k === 'c') { const c = s.cities[p.id]; if (c.legend) ctx += `<div class="ctx"><div>${this.lc(c)}<p class="muted">${esc(c.legend)}</p></div></div>`; }
        else if (p.k === 'r') { const r = s.religions[p.id]; ctx += `<div class="ctx"><div>${this.lr(r)}<p>${r.tenets.map(t => esc(PX.TENETS[t].n)).join(', ')} · ${fmtNum(r.followers)} fieles</p></div></div>`; }
      }
      if (ctx) h += '<h3>PROTAGONISTAS</h3>' + ctx;
      const rel = x => x !== e && x.parts.some(p => typeof p === 'object' && refs.some(q => q.k === p.k && q.id === p.id));
      let left = 0, right = s.chron.length;
      while (left < right) { const mid = (left + right) >>> 1; if (s.chron[mid].id < id) left = mid + 1; else right = mid; }
      const before = [];
      for (let i = left - 1; i >= 0 && before.length < 6; i--) { const x = s.chron[i]; if (x.y < e.y - 60) break; if (rel(x)) before.push(x); }
      if (before.length) h += '<h3>CONTEXTO PRÓXIMO</h3>' + before.map(x => this.entryHTML(x)).join('');
      const after = [];
      for (let i = left; i < s.chron.length && after.length < 6; i++) { const x = s.chron[i]; if (x.y > e.y + 40) break; if (x.id > e.id && rel(x)) after.push(x); }
      if (after.length) h += '<h3>ASOCIACIONES POSTERIORES</h3>' + after.map(x => this.entryHTML(x)).join('');
      return h;
    }

    pTile(i) {
      const s = this.sim, w = s.w;
      const b = PX.BIOMES[w.biome[i]];
      const own = s.cityOf[i];
      const x = i % w.W, y = (i / w.W) | 0;
      let h = `<h2>${esc(b.n)}</h2><div class="sub">Casilla ${x}, ${y}</div>`;
      h += this.kv([
        ['Alimento', w.food[i].toFixed(1)],
        ['Río', w.river[i] >= 0 ? (w.flow[i] >= 9 ? 'gran río' : 'sí') : 'no'],
        s.land && s.land.use[i] && ['Uso', ({ 1: 'campos de cultivo', 2: 'bosque talado', 3: 'mina', 4: 'barrio urbano', 5: 'ruinas', 6: 'campos abandonados', 8: 'puerto' })[s.land.use[i]] + (s.land.owner[i] >= 0 && s.land.use[i] === 5 ? ' de ' + this.lc(s.cities[s.land.owner[i]]) : '')],
        s.land && s.land.road[i] && ['Camino', PX.ROAD_NAME[s.land.road[i]] + (w.river[i] >= 0 ? ' (puente)' : '')],
        w.res[i] >= 0 && ['Recurso', this.resChips([w.res[i]])],
        ['Controlada por', own >= 0 ? this.lc(s.cities[own]) + ' · ' + this.lf(s.factions[s.cities[own].faction]) : '<span class="muted">tierra salvaje</span>'],
      ]);
      return h;
    }

    // ───────── crónica
    buildFilters() {
      const el = $('#chron-filters');
      el.innerHTML = `<div class="cf-row"><input id="chron-q" placeholder="Buscar en la crónica…"><select id="chron-imp"><option value="1">Todo</option><option value="2" selected>Importante</option><option value="3">Grandes hechos</option></select><label title="Solo lo que sigues"><input type="checkbox" id="chron-fol"> ★</label></div><div class="cf-row">`
        + Object.entries(TYPES).map(([k, n]) => `<button data-f="${k}" class="on t-${k}">${n}</button>`).join('') + '</div>';
      el.querySelectorAll('button').forEach(b => b.onclick = e => {
        const k = b.dataset.f;
        if (e.shiftKey || e.altKey) { this.filters = new Set([k]); el.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); }
        else { if (this.filters.has(k)) this.filters.delete(k); else this.filters.add(k); b.classList.toggle('on', this.filters.has(k)); }
        this.chronKey = ''; this.renderChronicle();
      });
      el.querySelector('#chron-imp').onchange = e => { this.minImp = +e.target.value; this.chronKey = ''; this.renderChronicle(); };
      el.querySelector('#chron-q').oninput = e => { this.chronQ = e.target.value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); this.chronKey = ''; this.renderChronicle(); };
      el.querySelector('#chron-fol').onchange = e => { this.chronFol = e.target.checked; this.chronKey = ''; this.renderChronicle(); };
      el.insertAdjacentHTML('beforeend', '<form class="cf-row" aria-label="Archivo histórico"><label>Archivo histórico <input name="event" type="number" min="1" step="1" required placeholder="ID del acontecimiento"></label><button type="submit">Abrir ficha</button></form>');
      el.querySelector('form').onsubmit = e => {
        e.preventDefault();
        const id = e.currentTarget.elements.event.valueAsNumber;
        if (Number.isSafeInteger(id) && id > 0) this.inspect({ k: 'e', id });
      };
    }
    entryText(e) {
      if (PX.Observer) return PX.Observer.normalizedEvent(e);
      return e.parts.map(p => typeof p === 'string' ? p : p.n).join('').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    }
    renderChronicle() {
      const s = this.sim; if (!s) return;
      const list = $('#chron-list');
      const key = [...this.filters].join(',') + '|' + this.minImp + '|' + this.chronQ + '|' + this.chronFol + '|' + this.follow.size;
      if (key === this.chronKey && this.chronRendered === s.chron.length) return;
      if (key === this.chronKey && performance.now() - this.lastChron < 1000) return;
      this.lastChron = performance.now();
      const q = this.chronQ;
      const ok = e => (this.chronFol ? this.followHit(e) && e.imp >= 1 : e.imp >= this.minImp) && this.filters.has(e.type) && (!q || this.entryText(e).includes(q));
      const out = [];
      for (let i = s.chron.length - 1; i >= 0 && out.length < 400; i--) if (ok(s.chron[i])) out.push(s.chron[i]);
      let h = '', cen = '';
      for (const e of out) { const c = PX.century(e.y); if (c !== cen) { cen = c; h += `<div class="century">${c}</div>`; } h += this.entryHTML(e); }
      const fresh = key === this.chronKey;
      const st = list.scrollTop;
      list.innerHTML = h || '<p class="muted" style="padding:8px">Nada coincide con los filtros.</p>';
      list.scrollTop = fresh ? st : 0;
      this.chronKey = key; this.chronRendered = s.chron.length;
    }

    // ───────── avisos
    toasts(speed) {
      const s = this.sim;
      const box = $('#toasts');
      // lo que sigues: siempre se avisa
      const fol = [];
      if (this.follow.size) for (let i = this.seen; i < s.chron.length; i++) { const e = s.chron[i]; if (e.imp >= 2 && this.followHit(e)) fol.push(e); }
      this.seen = s.chron.length;
      if (fol.length && this.autoPause && this.onPause) this.onPause();
      const q = s.toastQ.splice(0).filter(e => !fol.includes(e));
      const show = fol.slice(-2).map(e => [e, true]).concat(speed > 20 ? [] : q.filter(e => e.imp >= 3).slice(-2).map(e => [e, false]));
      // a escala de semanas o meses, el año ya simulado se cuenta poco a poco: cada aviso sale en «su» mes
      if (speed > 0 && speed < 1) {
        this.calTick(12, 1); // lo que quedara del año anterior sale ya
        this.toastLater = show.map(([e, isF]) => [e, isF, this.monthOf(e)]).sort((x, y) => x[2] - y[2]);
        return;
      }
      for (const [e, isF] of show) this.showToast(e, isF);
    }
    // mes (0–11) en que «ocurre» una entrada de la crónica: fijo, no depende del azar de la simulación
    monthOf(e) { return ((e.id * 2654435761) >>> 0) % 12; }
    calTick(month, speed) {
      const L = this.toastLater; if (!L || !L.length) return;
      const lim = speed > 0 && speed < 1 ? month : 12;
      while (L.length && L[0][2] <= lim) { const [e, isF, m] = L.shift(); this.showToast(e, isF, m); }
    }
    showToast(e, isF, m) {
      const box = $('#toasts');
      const d = document.createElement('div');
      d.className = 'toast t-' + e.type + (isF ? ' fol' : '') + (e.emperor ? ' emp' : '');
      const when = m != null && PX.MONTHS ? `${PX.MONTHS[m]}, ${e.y}` : e.y;
      d.innerHTML = `<span class="t-ico">${isF ? '★' : PX.TYPE_ICO[e.type] || '·'}</span><div class="t-body"><a class="ty" data-k="e" data-id="${e.id}">${when}</a>` + e.parts.map(p => this.ref(p)).join('') + '</div>';
      box.appendChild(d);
      setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 400); }, isF ? 7000 : 4500);
      while (box.children.length > 3) box.firstChild.remove();
    }

    refresh(force) {
      if (!this.sim) return;
      const now = performance.now();
      if (!force && now - this.lastRefresh < (this.fast ? 1200 : 500)) return;
      this.lastRefresh = now;
      if (this.tab === 'inspector') this.renderInspector();
      else if (this.tab === 'world') this.renderWorld();
      else if (this.tab === 'chronicle') this.renderChronicle();
      else if (this.tab === 'history') this.renderHistory();
      else if (this.tab === 'atlas') this.renderAtlas();
      if (force || now - (this.lastLegend || 0) > 1500) { this.lastLegend = now; this.renderLegend(); }
    }
  }

  PX.UI = UI;
})();
