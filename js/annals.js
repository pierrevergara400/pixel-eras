// PIXEL ERAS · fase 13: los anales. Cada siglo deja un párrafo escrito que cuenta qué cambió,
// y el mundo guarda sus grandes historias (imperios, guerras, fes, nombres) con principio y final.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const P = PX.Sim.prototype;
  const roman = PX.roman;

  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const y = this.year;
    if (y % 10 === 0) for (const r of this.religions) if (r.alive && r.cities > (r.peakCities || 0)) { r.peakCities = r.cities; r.peakY = y; }
    if (y % 100 !== 0) return;
    if (this._cent) this.writeCentury(this._cent);
    this._cent = this.centurySnap();
  };

  P.centurySnap = function () {
    const fac = {};
    for (const f of this.factions) if (f.alive) fac[f.id] = f.cities.length;
    return { y: this.year, fac, pop: this.worldPop(), eid: this.nextEid, wars: this.wars.length, rels: this.religions.length, era: this.leadingEra() };
  };

  const pickV = (r, a) => a[r.int(0, a.length - 1)];
  const eraArt = n => (/^(Edad|Era)/.test(n) ? 'la ' : 'el ') + n;

  P.writeCentury = function (S) {
    const r = this.rng, y0 = S.y + 1, y1 = this.year, cn = Math.ceil(y1 / 100);
    const alive = this.factions.filter(f => f.alive);
    const size = f => f.cities.length;
    const top = alive.slice().sort((a, b) => size(b) - size(a))[0];
    const topBefore = Object.keys(S.fac).map(Number).sort((a, b) => S.fac[b] - S.fac[a])[0];
    const fB = topBefore != null ? this.factions[topBefore] : null;
    // quién subió y quién cayó
    let riser = null, rg = 0;
    for (const f of alive) { const g = size(f) - (S.fac[f.id] || 0); if (g > rg) { rg = g; riser = f; } }
    const fallen = [];
    for (const id in S.fac) { const f = this.factions[id]; if (S.fac[id] >= 6 && (!f.alive || size(f) <= S.fac[id] * 0.4)) fallen.push({ f, was: S.fac[id] }); }
    fallen.sort((a, b) => b.was - a.was);
    const born = alive.filter(f => f.founded >= y0 && size(f) >= 6).sort((a, b) => size(b) - size(a));
    // guerras
    const wars = this.wars.slice(S.wars);
    let bigWar = null; for (const w of this.wars) if ((w.end || y1) >= y0 && w.start <= y1 && (!bigWar || (w.captured || 0) > (bigWar.captured || 0))) bigWar = w;
    // fe, saber, desastres, revoluciones
    const newRel = this.religions.slice(S.rels).filter(x => !x.folk).sort((a, b) => (b.peakCities || b.cities) - (a.peakCities || a.cities))[0];
    const eraUp = (this.eraFirstY || []).map((v, i) => [v, i]).filter(([v]) => v != null && v >= y0 && v <= y1).pop();
    let revs = 0, plagues = 0, schisms = 0, revolts = 0, hitos = [];
    for (let i = this.chron.length - 1; i >= 0; i--) {
      const e = this.chron[i]; if (e.id < S.eid) break;
      const t = e.parts.map(p => (typeof p === 'string' ? p : '')).join('');
      if (/¡Revolución!/.test(t)) revs++;
      else if (/Gran Peste|peste|plaga/i.test(t) && e.type === 'desastre') plagues++;
      else if (/^Cisma en/.test(t)) schisms++;
      else if (/Guerra de los Campesinos|Barricadas|Huelga|Fronda|Motín/.test(t)) revolts++;
      if (e.imp >= 4) hitos.push(e);
    }
    const pop = this.worldPop(), dPop = S.pop > 0 ? pop / S.pop - 1 : 0;
    const figs = (this.figures || []).map(id => this.chars[id]).filter(c => c && c.fig && c.fig.y0 >= y0 - 30 && c.fig.y0 <= y1).sort((a, b) => (b.fame || 0) - (a.fame || 0));
    const fig = figs[0] && (figs[0].fame || 0) >= 3 ? figs[0] : null;

    // ── el título del siglo
    const ww = this.wars.filter(w => w.world && w.start >= y0 && w.start <= y1)[0];
    const cold = (this.colds || []).filter(c => c.y0 >= y0 && c.y0 <= y1)[0];
    const dark = (this.darkAges || []).filter(d => d.y0 >= y0 && d.y0 <= y1)[0];
    const crisis = this.crisis && this.crisis.y0 >= y0 && this.crisis.y0 <= y1 ? this.crisis : null;
    let title;
    const warry = wars.length >= 14 || (bigWar && (bigWar.captured || 0) >= 15);
    if (ww) title = ww.name;
    else if (dark) title = 'El siglo del derrumbe';
    else if (cold) title = 'El siglo de los dos bloques';
    else if (fallen.length && fallen[0].was >= 15 && !fallen[0].f.alive) title = `La caída de ${fallen[0].f.baseName}`;
    else if (eraUp && eraUp[1] >= 2) title = 'Llega ' + eraArt(PX.ERAS[eraUp[1]].n);
    else if (riser && rg >= 10) title = `El siglo de ${riser.baseName}`;
    else if (plagues && dPop < -0.08) title = 'El siglo de la peste';
    else if (revs >= 2) title = 'El siglo de las revoluciones';
    else if (schisms >= 2 || (newRel && (newRel.peakCities || 0) >= 10)) title = 'Un siglo de profetas';
    else if (warry) title = 'Un siglo de hierro';
    else if (wars.length <= 3) title = 'Un siglo tranquilo';
    else if (revolts >= 3) title = 'El siglo de los descontentos';
    else title = pickV(r, ['Un siglo de equilibrio', 'Un siglo de fronteras quietas', 'Un siglo de pequeños cambios']);

    // ── el párrafo
    const p = [];
    if (top) {
      if (fB && fB.id === top.id) p.push(this.art(top, true), this.rf(top), pickV(r, [` sigue siendo la mayor potencia del mundo, con ${size(top)} ciudades. `, ` conserva la primacía (${size(top)} ciudades). `]));
      else if (fB) p.push(this.art(top, true), this.rf(top), ' arrebata la primacía a ', this.art(fB), this.rf(fB), `: ahora es la mayor potencia, con ${size(top)} ciudades. `);
      else p.push(this.art(top, true), this.rf(top), ` es la mayor potencia, con ${size(top)} ciudades. `);
    }
    if (riser && rg >= 5 && (!top || riser.id !== top.id || !fB || fB.id === top.id)) p.push(this.art(riser, true), this.rf(riser), rg >= 12 ? ` vive su gran expansión: gana ${rg} ciudades. ` : ` crece: ${rg} ciudades más. `);
    for (const b of born.slice(0, 1)) p.push('Nace ', this.art(b), this.rf(b), b.parent >= 0 && this.factions[b.parent] ? [', que se separa de ', this.art(this.factions[b.parent]), this.rf(this.factions[b.parent])] : '', `, que ya reúne ${size(b)} ciudades. `);
    for (const x of fallen.slice(0, 2)) p.push(this.art(x.f, true), this.rf(x.f), x.f.alive ? ` se hunde: de ${x.was} ciudades le quedan ${size(x.f)}. ` : ` desaparece; llegó a tener ${x.was} ciudades. `);
    if (bigWar && (bigWar.captured || 0) >= 4) p.push(wars.length >= 10 ? `Fue un siglo de ${wars.length} guerras; la peor, ` : 'La guerra más dura fue ', this.rw(bigWar), bigWar.active ? `, que sigue abierta (${bigWar.captured} ciudades tomadas). ` : ` (${bigWar.start}–${bigWar.end}, ${bigWar.captured} ciudades tomadas). `);
    else if (wars.length <= 3) p.push('Apenas hubo guerras. ');
    if (eraUp) { const f = this.factions[this.eraFirst[eraUp[1]]]; p.push(f ? [this.art(f, true), this.rf(f), ` es el primer pueblo en entrar en ${eraArt(PX.ERAS[eraUp[1]].n)} (${eraUp[0]}). `] : ''); }
    if (newRel && (newRel.peakCities || newRel.cities) >= 4) p.push('Nace ', this.relArt(newRel), this.rr(newRel), newRel.alive ? `, que ya se reza en ${newRel.cities} ciudades. ` : ', que no sobrevive al siglo. ');
    if (ww) p.push('Estalla la ', this.rw(ww), `, que arrastra a ${ww.att.length + ww.def.length} Estados. `);
    if (dark) p.push(this.art(this.factions[dark.f], true), this.rf(this.factions[dark.f]), ` se derrumba y comienzan ${dark.n}. `);
    if (cold) p.push(`Empieza ${cold.n}. `);
    if (crisis) p.push(`${crisis.n.charAt(0).toUpperCase() + crisis.n.slice(1)} arruina al mundo industrial. `);
    if (revs) p.push(revs === 1 ? 'Una revolución derriba un trono. ' : `${revs} revoluciones derriban tronos. `);
    if (revolts >= 3) p.push(`Las clases bajas se alzan ${revolts} veces. `);
    if (plagues && dPop < -0.05) p.push(`La peste se lleva a uno de cada ${Math.max(2, Math.round(1 / -dPop))}. `);
    if (fig) p.push('Es el siglo de ', this.rp(fig), `, ${(fig.role || 'figura').toLowerCase()} de ${this.cities[fig.city] ? this.cities[fig.city].name : 'su tiempo'}. `);
    if (Math.abs(dPop) >= 0.15 && !(plagues && dPop < -0.05)) p.push(dPop > 0 ? `El mundo crece: ${Math.round(dPop * 100)}% más gente. ` : `El mundo se vacía: ${Math.round(-dPop * 100)}% menos gente. `);
    if (p.length <= 3 && !hitos.length) p.push(pickV(r, ['Por lo demás, poco cambió.', 'El resto fueron cosechas, bodas y elecciones.', 'Los cronistas apenas encontraron qué contar.']));
    const flat = p.flat().filter(x => x !== '' && x != null);
    for (let i = 0; i < flat.length - 1; i++) if (typeof flat[i] === 'string' && flat[i + 1] === 'el ' && /(^| )(de|a) $/.test(flat[i])) { flat[i] = flat[i].replace(/(^| )(de|a) $/, (m, sp, q) => sp + (q === 'de' ? 'del' : 'al') + ' '); flat.splice(i + 1, 1); }
    const anchors = hitos.slice(-3).map(e => e.id);
    for (const id of anchors) this.pinEvent(id);
    (this.centuries || (this.centuries = [])).push({ c: cn, y0, y1, title, parts: flat, hitos: anchors, top: top ? top.id : -1 });
  };

  // ── las grandes historias: arcos con principio y final, sacados de lo que ya pasó
  P.greatStories = function () {
    const out = [], y = this.year;
    const fs = this.factions.filter(f => f.peakCities >= 8).sort((a, b) => b.peakCities - a.peakCities).slice(0, 6);
    for (const f of fs) {
      const life = (f.died || y) - f.founded;
      const n = !f.alive ? `El auge y la caída de ${f.baseName}` : life >= 1500 ? `La larga vida de ${f.baseName}` : f.cities.length >= f.peakCities * 0.85 ? `El ascenso de ${f.baseName}` : `El ocaso de ${f.baseName}`;
      const parts = [this.art(f, true), this.rf(f), ` nace en el ${f.founded}`, f.peakY ? ` y llega a su apogeo en el ${f.peakY} con ${f.peakCities} ciudades` : ` y llega a tener ${f.peakCities} ciudades`, f.alive ? `; hoy tiene ${f.cities.length}.` : `; desaparece en el ${f.died}, tras ${life} años.`];
      out.push({ k: 'imperio', n, y0: f.founded, y1: f.died || null, w: f.peakCities * 2 + life / 100, parts });
    }
    const ws = this.wars.filter(w => (w.captured || 0) >= 8).sort((a, b) => b.captured - a.captured).slice(0, 5);
    for (const w of ws) out.push({ k: 'guerra', n: w.name, y0: w.start, y1: w.active ? null : w.end, w: w.captured * 1.5, parts: [this.rw(w), w.active ? ` empezó en el ${w.start} y sigue: ${w.captured} ciudades tomadas.` : `: ${w.end - w.start} años, ${w.captured} ciudades tomadas. ${w.result || ''}`] });
    const rs = this.religions.filter(x => !x.folk && (x.peakCities || 0) >= 10).sort((a, b) => b.peakCities - a.peakCities).slice(0, 4);
    for (const x of rs) out.push({ k: 'fe', n: (x.alive ? 'La expansión de ' : 'El auge y el olvido de ') + x.name, y0: x.founded, y1: x.alive ? null : (x.died || null), w: x.peakCities * 1.6, parts: [this.relArt(x, true), this.rr(x), ` ${this.relArt(x) === 'los ' ? 'nacen' : 'nace'} en el ${x.founded}`, x.peakY ? ` y en el ${x.peakY} se reza en ${x.peakCities} ciudades` : '', x.alive ? `; hoy, en ${x.cities}.` : '; hoy ya no tiene fieles.'] });
    for (const ch of (this.immortals ? this.immortals(3) : [])) out.push({ k: 'nombre', n: this.charName(ch), y0: ch.born, y1: ch.died, w: (ch.fame || 0) * 3, parts: [this.rp(ch), `, ${(ch.role || 'figura').toLowerCase()} (${ch.born}–${ch.died != null ? ch.died : 'hoy'}): ${ch.fig.works.length} obras; su nombre aún se recuerda.`] });
    return out.sort((a, b) => b.w - a.w);
  };

  // ───────── interfaz
  const U = PX.UI.prototype;
  const esc = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  const ICO = { imperio: 'crown', guerra: 'war', fe: 'faith', nombre: 'star' };
  U.centuryHTML = function (a, open) {
    return `<div class="cent${open ? ' now' : ''}"><div class="cent-h"><span class="num">Siglo ${roman(a.c)}</span> <b>${esc(a.title)}</b> <span class="muted small">${a.y0}–${a.y1}</span></div>${this.para(a.parts)}</div>`;
  };
  const _rh = U.renderHistory;
  U.renderHistory = function () {
    _rh.call(this);
    const s = this.sim, el = document.getElementById('tab-history');
    if (!el) return;
    const A = s.centuries || [];
    let h = '<h3>CRÓNICA DE LOS SIGLOS</h3>';
    if (!A.length) h += '<p class="muted">Al terminar el primer siglo, los cronistas escribirán aquí lo que pasó.</p>';
    else {
      const last = A.slice(-5).reverse();
      h += last.map((a, i) => this.centuryHTML(a, i === 0)).join('');
      if (A.length > 5) h += `<details class="cent-more"><summary>Los ${A.length - 5} siglos anteriores</summary>${A.slice(0, -5).reverse().map(a => this.centuryHTML(a)).join('')}</details>`;
    }
    const st = s.greatStories();
    if (st.length) h += '<h3>LAS GRANDES HISTORIAS</h3>' + st.slice(0, 10).map(x => `<div class="story"><div class="story-h">${PX.ico ? PX.ico(ICO[x.k]) : ''}<b>${esc(x.n)}</b> <span class="muted small">${x.y0}–${x.y1 != null ? x.y1 : 'hoy'}</span></div>${this.para(x.parts)}</div>`).join('');
    const box = document.createElement('div'); box.className = 'annals'; box.innerHTML = h;
    const anchor = el.querySelector('h3');
    if (anchor) anchor.parentNode.insertBefore(box, anchor); else el.appendChild(box);
  };
  // en «Ahora», lo que pasó en el último siglo: quien vuelve tras mil años sabe dónde está
  const _rw = U.renderWorld;
  U.renderWorld = function () {
    _rw.call(this);
    const s = this.sim, A = s.centuries || [];
    const el = document.getElementById('tab-world'); if (!el || !A.length) return;
    const old = el.querySelector('.cent-now'); if (old) old.remove();
    const a = A[A.length - 1];
    const box = document.createElement('div'); box.className = 'cent-now';
    box.innerHTML = `<h3>${PX.ico ? PX.ico('book') : ''} EL ÚLTIMO SIGLO</h3>` + this.centuryHTML(a, true);
    const anchor = el.querySelector('.figsec') || el.querySelector('h3');
    if (anchor) anchor.parentNode.insertBefore(box, anchor); else el.appendChild(box);
  };
})();
