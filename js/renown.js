// Fase 13 · E — personajes que se recuerdan: un solo ranking de fama, protagonistas de hoy, biografías con arco.
(function () {
  const P = PX.Sim.prototype, U = PX.UI.prototype;
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const ico = (k, c) => (PX.ico ? PX.ico(k, c) : '');
  const fem = (ch, m, f) => ch.female ? f : m;

  // ───────── fama: reyes, conquistadores, profetas, fundadores y figuras compiten en la misma escala
  P.renownCtx = function () {
    const relBy = new Map(), founded = new Map();
    for (const r of this.religions) if (r.founder >= 0) relBy.set(r.founder, r);
    for (const f of this.factions) if (f.rulers && f.rulers.length) { const id = f.rulers[0]; const life = (f.died != null ? f.died : this.year) - f.founded; if (life >= 80 && !founded.has(id)) founded.set(id, f); }
    return { relBy, founded };
  };
  P.renown = function (ch, X) {
    X = X || this.renownCtx();
    let v = 0;
    if (ch.reignStart != null) {
      const yrs = (ch.reignEnd != null ? ch.reignEnd : ch.died != null ? ch.died : this.year) - ch.reignStart;
      const f = this.factions[ch.rulerOf];
      const now = ch.reignEnd == null && ch.died == null && f && f.alive;
      v += Math.min(14, yrs * 0.3) + (f ? (now ? Math.min(16, f.cities.length * 0.25) + 4 : Math.min(9, (f.peakCities || f.cities.length) * 0.12)) : 0);
    }
    v += (ch.conq || 0) * 4;
    if (ch.legend) v += ch.legend.length * 12;
    if (ch.epithet) v += 4;
    v += (ch.fame || 0) * 2;
    const rel = X.relBy.get(ch.id); if (rel) { const pk = rel.peakCities || rel.cities || 0; v += Math.min(26, pk * 1.2) + (pk >= 5 ? 6 : 0); }
    if (X.founded.has(ch.id)) v += 10;
    v += Math.min(10, (ch.deeds ? ch.deeds.length : 0) * 0.8);
    if (ch.prophecy) v += 3;
    return v;
  };
  // por qué se le recuerda, en pocas palabras
  P.renownWhy = function (ch, X) {
    X = X || this.renownCtx();
    const rel = X.relBy.get(ch.id), fd = X.founded.get(ch.id);
    if (rel) return `${fem(ch, 'fundador', 'fundadora')} de ${this.relArt(rel)}${rel.name}`.replace(/ de el /, ' del ');
    if (ch.legend && ch.legend.length && PX.LEGEND) { const l = PX.LEGEND[ch.legend[0].k]; if (l) return '«' + l.n[ch.female ? 1 : 0] + '»' + (ch.rulerOf >= 0 && this.factions[ch.rulerOf] ? ', ' + this.titleOf(ch).toLowerCase() + ' de ' + this.factions[ch.rulerOf].baseName : ''); }
    if (fd) return `${fem(ch, 'fundador', 'fundadora')} de ${fd.baseName}`;
    if ((ch.conq || 0) >= 3) return `${ch.conq} conquistas`;
    if (ch.rulerOf >= 0 && this.factions[ch.rulerOf]) { const was = ch.reignEnd != null && ch.died == null ? 'fue ' : ''; const yrs = (ch.reignEnd != null ? ch.reignEnd : ch.died != null ? ch.died : this.year) - ch.reignStart; return `${was}${this.titleOf(ch).toLowerCase()} de ${this.factions[ch.rulerOf].baseName}${yrs >= 5 ? `, ${yrs} años de ${this.isElective({ gov: ch.govAt || this.factions[ch.rulerOf].gov }) ? 'mandato' : 'reinado'}` : ''}`; }
    if (ch.fig) return `${(ch.role || 'figura').toLowerCase()}, ${ch.fig.works.length} obra${ch.fig.works.length === 1 ? '' : 's'}`;
    return (ch.role || 'personaje').toLowerCase();
  };
  // los nombres de un intervalo: quienes vivieron en él, ordenados por fama
  P.namesOf = function (y0, y1, n, alive) {
    const X = this.renownCtx(), out = [];
    const pool = alive ? (this.living || []).map(id => this.chars[id]) : this.chars;
    for (const ch of pool) {
      if (!ch || ch.born > y1 || (ch.died != null && ch.died < y0)) continue;
      if (alive && ch.died != null) continue;
      if (this.year - ch.born < 14 && ch.rulerOf < 0) continue;
      const v = this.renown(ch, X);
      if (v >= 8) out.push([v, ch]);
    }
    out.sort((a, b) => b[0] - a[0]);
    // variedad: un solo gobernante por Estado
    const pick = [], seenF = new Set();
    for (const [v, ch] of out) {
      if (pick.length >= n) break;
      if (ch.rulerOf >= 0 && ch.reignStart != null) { if (seenF.has(ch.rulerOf)) continue; seenF.add(ch.rulerOf); }
      pick.push({ ch, v, why: this.renownWhy(ch, X) });
    }
    return pick;
  };

  // la crónica del siglo guarda sus nombres
  const _wc = P.writeCentury;
  P.writeCentury = function (S) {
    _wc.call(this, S);
    const A = this.centuries; if (!A || !A.length) return;
    const a = A[A.length - 1];
    a.names = this.namesOf(a.y0, a.y1, 4).map(o => ({ id: o.ch.id, why: o.why }));
  };
  const _ch = U.centuryHTML;
  U.centuryHTML = function (a, open) {
    let h = _ch.call(this, a, open);
    if (a.names && a.names.length) {
      const s = this.sim;
      const line = `<div class="cent-names small">${ico('person')} <span class="muted">Nombres del siglo:</span> ` + a.names.map(o => `${this.lp(s.chars[o.id])} <span class="muted">(${esc(o.why)})</span>`).join(', ') + '</div>';
      h = h.replace(/<\/div>$/, line + '</div>');
    }
    return h;
  };

  // ───────── qué está haciendo ahora
  P.doingNow = function (ch) {
    const s = this;
    if (ch.rulerOf >= 0 && ch.reignEnd == null) {
      const f = s.factions[ch.rulerOf];
      if (f && f.alive) {
        const ws = s.wars.filter(w => w.active && (w.att.includes(f.id) || w.def.includes(f.id)));
        if (ws.length) {
          const w = ws.sort((a, b) => (b.att.length + b.def.length) - (a.att.length + a.def.length))[0];
          const foe = s.factions[(w.att.includes(f.id) ? w.def : w.att)[0]];
          return ['Hace la guerra a ', foe ? this.rf(foe) : 'sus enemigos', ' en ', this.rw ? this.rw(w) : w.name, '.'];
        }
        const ph = s.phaseOf ? s.phaseOf(f) : '';
        if (ph === 'crisis') return ['Intenta salvar ', this.art(f), this.rf(f), ', que se tambalea.'];
        if (ph === 'decadencia') return ['Gobierna ', this.art(f), this.rf(f), ' en plena decadencia.'];
        if (ph === 'auge') return ['Gobierna ', this.art(f), this.rf(f), `, un Estado en auge (${f.cities.length} ciudades).`];
        return ['Gobierna ', this.art(f), this.rf(f), ` desde el ${ch.reignStart}.`];
      }
    }
    const rel = s.religions.find(r => r.founder === ch.id && r.alive);
    if (rel) return [`Predica `, this.relArt ? this.relArt(rel) : '', this.rr(rel), `, que ya tiene ${rel.cities} ciudades.`];
    if (/general/i.test(ch.role || '')) { const f = s.factions[ch.court >= 0 ? ch.court : ch.faction]; return ['Manda los ejércitos de ', f ? this.rf(f) : '?', (ch.conq ? ` (${ch.conq} conquistas)` : ''), '.']; }
    if (ch.fig && ch.fig.works.length) { const w = ch.fig.works[ch.fig.works.length - 1]; return [`Su última obra: «${w.n}» (${w.y}).`]; }
    if (ch.deeds && ch.deeds.length) return [ch.deeds[ch.deeds.length - 1]];
    return [ch.role || ''];
  };

  // ───────── panel Ahora: los protagonistas
  const _rw = U.renderWorld;
  U.renderWorld = function () {
    _rw.call(this);
    const s = this.sim, root = document.getElementById('tab-world'); if (!s || !root) return;
    // «Personajes del momento» queda sustituido por los protagonistas
    for (const h3 of [...root.querySelectorAll('h3')]) if (/PERSONAJES DEL MOMENTO/.test(h3.textContent)) {
      let n = h3.nextElementSibling; while (n && n.tagName !== 'H3' && !n.classList.contains('figsec') && !n.classList.contains('cent-now') && !n.classList.contains('modern-now')) { const nx = n.nextElementSibling; if (n.classList.contains('row')) n.remove(); n = nx; }
      h3.remove();
    }
    const old = root.querySelector('.protag'); if (old) old.remove();
    if (!this._protag || this._protag.y !== s.year) this._protag = { y: s.year, list: s.namesOf(s.year, s.year, 4, true) };
    const list = this._protag.list.filter(o => o.ch.died == null);
    if (!list.length) return;
    const html = `<div class="protag"><h3>${ico('person')} PROTAGONISTAS</h3><p class="hint">Quienes mueven el mundo hoy.</p>` + list.map(o => {
      const ch = o.ch;
      return `<div class="pg-card">${this.pp(ch, 'md')}<div class="grow"><div>${this.lp(ch, true)}</div><div class="muted small">${esc(o.why)} · ${s.age(ch)} años</div><div class="small pg-do">${this.para(s.doingNow(ch)).replace(/^<p>|<\/p>$/g, '')}</div></div><span class="num" title="Fama">${Math.round(o.v)}</span></div>`;
    }).join('') + '</div>';
    const anchor = root.querySelector('.cent-now') || root.querySelector('.figsec') || [...root.querySelectorAll('h3')].find(h => /ÚLTIMOS HITOS/.test(h.textContent));
    if (anchor) anchor.insertAdjacentHTML('beforebegin', html); else root.insertAdjacentHTML('beforeend', html);
    // no repetir en «Personajes de hoy» a quien ya es protagonista
    const fs = root.querySelector('.figsec');
    if (fs) for (const o of list) fs.querySelectorAll(`.figcard a[data-k="p"][data-id="${o.ch.id}"]`).forEach(a => { const c = a.closest('.figcard'); if (c) c.remove(); });
    if (fs && !fs.querySelector('.figcard')) fs.remove();
  };

  // ───────── ficha de persona: su vida, con principio, nudo y final, y una línea de vida
  const DEATH = { natural: 'de muerte natural', batalla: 'en batalla', asesinato: 'asesinad', ejecutado: 'ejecutad', plaga: 'de la plaga', duelo: 'en un duelo', naufragio: 'en un naufragio' };
  U.bioParts = function (ch) {
    const s = this.sim, X = s.renownCtx(), out = [];
    const c = s.cities[ch.city], fa = s.chars[ch.father], mo = s.chars[ch.mother];
    out.push(`Nació en el ${PX.fmtYear(ch.born)}`, c ? ' en ' : '', c ? s.rc(c) : '');
    if (fa || mo) out.push(`, ${fem(ch, 'hijo', 'hija')} de `, fa ? s.rp(fa) : '', fa && mo ? ' y ' : '', mo ? s.rp(mo) : '');
    out.push('. ');
    const rel = X.relBy.get(ch.id), fd = X.founded.get(ch.id);
    if (rel) out.push(`A los ${Math.max(16, rel.founded - ch.born)} años empezó a predicar `, s.relArt(rel), s.rr(rel), rel.alive ? `, que llegó a ${rel.peakCities || rel.cities} ciudades. ` : ', que hoy ya no tiene fieles. ');
    if (ch.reignStart != null && s.factions[ch.rulerOf]) {
      const f = s.factions[ch.rulerOf], yrs = (ch.reignEnd != null ? ch.reignEnd : ch.died != null ? ch.died : s.year) - ch.reignStart;
      const el = s.isElective({ gov: ch.govAt || f.gov });
      out.push(fd === f ? 'Fundó ' : `A los ${ch.reignStart - ch.born} años ${el ? `fue ${fem(ch, 'elegido', 'elegida')} ${s.titleOf(ch).toLowerCase()} de ` : 'subió al trono de '}`, s.art(f), s.rf(f), yrs >= 1 ? ` y ${el ? 'gobernó' : 'reinó'} ${yrs} año${yrs === 1 ? '' : 's'}. ` : '. ');
      const ws = s.wars.filter(w => w.leaders && w.leaders.includes(ch.id));
      if (ws.length) {
        const won = ws.filter(w => w.winner && ((w.winner === 'A' && w.att.includes(ch.rulerOf)) || (w.winner === 'D' && w.def.includes(ch.rulerOf)))).length;
        out.push(`Hizo ${ws.length} guerra${ws.length > 1 ? 's' : ''}`, won ? ` y ganó ${won}` : '', '. ');
      }
    } else if (ch.role && !rel) out.push(`Fue ${ch.role.toLowerCase()}`, c && ch.fig ? ' en su ciudad' : '', '. ');
    if (ch.conq >= 2) out.push(`Conquistó ${ch.conq} ciudades. `);
    if (ch.fig && ch.fig.works.length) { const m = ch.fig.works.filter(w => w.k === 'maestra').length; out.push(`Dejó ${ch.fig.works.length} obra${ch.fig.works.length > 1 ? 's' : ''}`, m ? `, ${m === 1 ? 'una' : m} maestra${m > 1 ? 's' : ''}` : '', '. '); }
    if (ch.legend && ch.legend.length && PX.LEGEND) out.push('La historia ' + fem(ch, 'lo', 'la') + ' recuerda como ', ch.legend.map(l => '«' + PX.LEGEND[l.k].n[ch.female ? 1 : 0] + '»').join(' y '), '. ');
    if (ch.died != null) {
      let d = DEATH[ch.cause] || (ch.cause ? 'por ' + ch.cause : '');
      if (/d$/.test(d)) d += fem(ch, 'o', 'a');
      out.push(ch.cause === 'partida' ? `No murió: en el ${ch.died}, a los ${s.age(ch)} años, partió para no volver.` : `Murió ${d} en el ${ch.died}, a los ${s.age(ch)} años.`);
    } else out.push(`Hoy tiene ${s.age(ch)} años.`);
    return out;
  };
  U.lifeline = function (ch) {
    const s = this.sim, y0 = ch.born, y1 = ch.died != null ? ch.died : s.year, span = Math.max(1, y1 - y0);
    const pos = y => Math.max(0, Math.min(100, (y - y0) / span * 100));
    let h = `<div class="lifeline" title="${y0}–${ch.died != null ? y1 : 'hoy'}">`;
    if (ch.reignStart != null) { const re = ch.reignEnd != null ? ch.reignEnd : y1; h += `<i class="ll-reign" style="left:${pos(ch.reignStart)}%;width:${Math.max(1, pos(re) - pos(ch.reignStart))}%" title="Reinado ${ch.reignStart}–${ch.reignEnd != null ? ch.reignEnd : 'hoy'}"></i>`; }
    const ticks = [];
    for (const d of ch.deeds || []) { const m = /\(año (-?\d+)\)/.exec(d); if (m) ticks.push([+m[1], d.replace(/\s*\(año -?\d+\)\.?/, ''), 'd']); }
    for (const l of ch.legend || []) if (PX.LEGEND && PX.LEGEND[l.k]) ticks.push([l.y, '«' + PX.LEGEND[l.k].n[ch.female ? 1 : 0] + '»', 'l']);
    if (ch.fig) for (const w of ch.fig.works) ticks.push([w.y, '«' + w.n + '»', 'w']);
    for (const [y, t, k] of ticks.slice(-24)) h += `<b class="ll-t ll-${k}" style="left:${pos(y)}%" title="${y}: ${esc(t)}"></b>`;
    h += `</div><div class="ll-ax small muted"><span>${PX.fmtYear(y0)}</span><span>${ch.died != null ? y1 : 'hoy'}</span></div>`;
    return h;
  };
  const _pc = U.pChar;
  U.pChar = function (ch) {
    let h = _pc.call(this, ch);
    if (!ch) return h;
    const s = this.sim;
    const hasBio = /BIOGRAF/.test(h);
    let b = `<h3>${ico('scroll')} ${hasBio ? 'LÍNEA DE VIDA' : 'SU VIDA'}</h3>${hasBio ? '' : this.para(this.bioParts(ch))}${this.lifeline(ch)}`;
    const v = s.renown(ch);
    if (v >= 8) b += `<div class="small muted">Fama: <b>${Math.round(v)}</b> · ${esc(s.renownWhy(ch))}</div>`;
    const i = h.indexOf('<h3');
    h = i >= 0 ? h.slice(0, i) + b + h.slice(i) : h + b;
    // galería de familia: caras, no solo nombres
    const fam = [];
    const add = (id, rel) => { const p = s.chars[id]; if (p && !fam.some(q => q[0] === p)) fam.push([p, rel]); };
    add(ch.father, 'padre'); add(ch.mother, 'madre');
    for (const id of ch.spouses || []) add(id, ch.female ? 'esposo' : 'esposa');
    for (const id of (ch.children || []).slice(0, 8)) { const k = s.chars[id]; if (k) add(id, k.female ? 'hija' : 'hijo'); }
    if (ch.rulerOf >= 0) {
      const f = s.factions[ch.rulerOf], L = (f.rulers || []);
      const k = L.indexOf(ch.id);
      if (k > 0) add(L[k - 1], 'predecesor');
      if (k >= 0 && k < L.length - 1) add(L[k + 1], 'sucesor');
    }
    if (fam.length) {
      const g = `<h3>${ico('crown')} FAMILIA Y SUCESIÓN</h3><div class="fam">` + fam.map(([p, rel]) => `<a class="fam-card${p.died != null ? ' dead' : ''}" data-k="p" data-id="${p.id}" title="${esc(s.charName(p))}">${this.pp(p, 'md')}<span class="fam-n">${esc(p.name)}</span><span class="fam-r">${rel}${p.died != null ? ' · †' + p.died : ''}</span></a>`).join('') + '</div>';
      const j = h.indexOf('<h3>RASGOS');
      h = j >= 0 ? h.slice(0, j) + g + h.slice(j) : h + g;
      h = h.replace(/<h3>HIJOS<\/h3>(<div class="row">[\s\S]*?<\/div>)+(?=<h3>)/, m => fam.some(q => /hij/.test(q[1])) && (ch.children || []).length <= 8 ? '' : m);
    }
    return h;
  };
})();
