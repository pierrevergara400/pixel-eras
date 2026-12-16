// Fase 14 · bloque 5: la mano del destino. El espectador no da órdenes: acumula puntos de destino con el paso
// de los siglos y los gasta en empujones (una cosecha, un genio, un profeta, un invierno para el invasor, un
// heredero que sobrevive a la fiebre). La historia sigue siendo de ellos; tú solo inclinas la balanza.
(function () {
  'use strict';
  const P = PX.Sim.prototype, U = PX.UI.prototype;
  const has = (a, k) => a && a.indexOf(k) >= 0;
  const alive = c => c && c.died == null;
  const EVERY = 30, CAP = 15;

  const enemyArmies = (s, f) => s.armies.filter(a => { const c = s.cities[a.target]; return c && c.faction === f.id && a.f !== f.id && a.relief == null; });
  const warsOf = (s, f) => s.wars.filter(w => w.active && (has(w.att, f.id) || has(w.def, f.id)));

  const FATE = {
    c: [
      { k: 'cosecha', n: 'Una cosecha prodigiosa', c: 1, d: 'La ciudad crece un 12% y se calma.', ok: () => true,
        do(s, c) { c.pop *= 1.12; if (c.stability != null) c.stability = Math.min(1, c.stability + 0.25); return [['Una cosecha prodigiosa llena los graneros de ', s.rc(c), '.'], 'Los viejos dirán que nunca se vio nada igual.', 1]; } },
      { k: 'genio', n: 'Que nazca un genio', c: 3, d: 'Aparece un sabio, artista, explorador o santo.', ok: (s, c) => s.factions[c.faction].era >= 1,
        do(s, c) {
          const f = s.factions[c.faction], kind = s.figKind(f, c) || 'artista';
          const ch = s.newFigure(f, c, kind); ch.fame = (ch.fame || 0) + 2;
          ch.deeds.push(`Su talento asombró a ${c.name} desde muy joven (año ${s.year}).`);
          return [['En ', s.rc(c), ' despunta ', s.rp(ch), `, ${ch.role.toLowerCase()} de un talento que nadie esperaba.`], '', 2];
        } },
      { k: 'profeta', n: 'Que surja un profeta', c: 5, d: 'Nace una nueva fe en esta ciudad.', ok: (s, c) => s.factions[c.faction].era >= 1 && s.religions.filter(r => r.alive && !r.folk).length < 18,
        do(s, c) { s.foundReligion(s.factions[c.faction], null, c); return null; } },
      { k: 'muralla', n: 'Que resistan los muros', c: 2, d: 'Los sitiadores enferman y pierden la mitad de su fuerza.', ok: (s, c) => s.armies.some(a => a.target === c.id && a.siege),
        do(s, c) { for (const a of s.armies) if (a.target === c.id && a.siege) { a.str *= 0.5; a.siege.prog *= 0.4; } return [['Una epidemia se ceba con los sitiadores de ', s.rc(c), ': los muros aguantan.'], 'Dentro, los sacerdotes lo llamaron un milagro.', 2]; } },
    ],
    f: [
      { k: 'invierno', n: 'Un invierno para el invasor', c: 2, d: 'Los ejércitos que lo atacan pierden la mitad de sus hombres.', ok: (s, f) => enemyArmies(s, f).length > 0,
        do(s, f) { const as = enemyArmies(s, f); for (const a of as) a.str *= 0.5; return [['Un invierno terrible cae sobre los ejércitos que invaden ', s.art(f), s.rf(f), ': el hielo y el hambre hacen lo que las espadas no pudieron.'], `${as.length} ejército${as.length === 1 ? '' : 's'} enemigo${as.length === 1 ? '' : 's'} quedaron diezmados.`, 2]; } },
      { k: 'paz', n: 'Vientos de paz', c: 3, d: 'Sus guerras se agotan y la paz llega antes.', ok: (s, f) => warsOf(s, f).length > 0,
        do(s, f) { for (const w of warsOf(s, f)) { w.exA += 0.6; w.exD += 0.6; } return [['Cansados de la guerra, en ', s.art(f), s.rf(f), ' se alzan voces que piden la paz.'], '', 1]; } },
      { k: 'oro', n: 'Una edad dorada', c: 4, d: 'Treinta años de esplendor: más genios, más obras.', ok: (s, f) => !(f.golden > 0),
        do(s, f) { f.golden = 30; f.goldenStart = s.year; const ru = s.chars[f.ruler]; if (ru) f.goldenRuler = ru.id; return [['Empieza la edad dorada ', s.art(f) === 'el ' ? 'del ' : 'de la ', s.rf(f), ': artistas, sabios y constructores acuden de todas partes.'], '', 2]; } },
    ],
    p: [
      { k: 'salud', n: 'Que sobreviva a la fiebre', c: 2, d: 'Se salvará una vez de la enfermedad o de la vejez.', ok: (s, ch) => alive(ch) && !(ch.blessed >= s.year),
        do(s, ch) { ch.blessed = s.year + 40; return null; } },
      { k: 'inspira', n: 'Inspirarle', c: 2, d: 'Mejora sus capacidades (+3 en su punto fuerte, +1 en el resto).', ok: (s, ch) => alive(ch) && s.age(ch) >= 12 && !ch.inspired,
        do(s, ch) { const ks = ['mar', 'dip', 'ste', 'lea']; const top = ks.reduce((a, b) => (ch[b] > ch[a] ? b : a)); for (const k of ks) ch[k] = Math.min(25, ch[k] + (k === top ? 3 : 1)); ch.inspired = s.year; ch.deeds.push(`Tuvo una revelación que le cambió la vida (año ${s.year}).`); return null; } },
      { k: 'heredero', n: 'Que tenga un heredero', c: 3, d: 'Nace un hijo o una hija de este soberano.', ok: (s, ch) => alive(ch) && ch.rulerOf >= 0 && ch.reignEnd == null && s.age(ch) >= s.parentAgeMinimum() && s.age(ch) <= (ch.female ? 44 : 65),
        do(s, ch) {
          const f = s.factions[ch.rulerOf], sp = s.chars[ch.spouse];
          const partner = alive(sp) && s.age(sp) >= s.parentAgeMinimum() ? sp : null;
          const kid = s.newChar({ f, house: s.houses[ch.house], female: s.rng.chance(0.5), born: s.year, culture: s.cultures[f.culture], court: f.id, father: ch.female ? partner : ch, mother: ch.female ? ch : partner });
          return [['Nace ', s.rp(kid), ', ', kid.female ? 'hija' : 'hijo', ' de ', s.rp(ch), '. La corte celebra que la línea continúa.'], '', 1];
        } },
    ],
  };
  PX.FATE = FATE;
  const OF = { c: (s, id) => s.cities[id], f: (s, id) => s.factions[id], p: (s, id) => s.chars[id] };

  P.fate = function () { return this.destiny || (this.destiny = { pts: 3, y: this.year, used: 0 }); };
  const _saga = P.sagaStep;
  P.sagaStep = function () {
    _saga.call(this);
    const D = this.fate();
    if (this.year - D.y >= EVERY) { D.y = this.year; if (D.pts < CAP) D.pts++; }
  };
  P.useFate = function (kind, id, k) {
    const D = this.fate(), F = (FATE[kind] || []).find(x => x.k === k), x = OF[kind] && OF[kind](this, id);
    if (!F || !x || D.pts < F.c || !F.ok(this, x)) return false;
    D.pts -= F.c; D.used++;
    const res = F.do(this, x);
    if (res) { const e = this.log(res[2] || 1, 'cultura', res[0], res[1] || ''); e.fate = true; }
    return true;
  };
  // el elegido se salva una vez de la enfermedad o de la vejez
  const _kill = P.kill;
  P.kill = function (ch, cause) {
    if (ch && ch.died == null && ch.blessed >= this.year && (cause === 'natural' || cause === 'plaga')) {
      ch.blessed = 0;
      ch.deeds.push(`Estuvo a las puertas de la muerte y se recuperó contra todo pronóstico (año ${this.year}).`);
      this.log(ch.rulerOf >= 0 && ch.reignEnd == null ? 2 : 1, 'dinastia', [this.rp(ch), cause === 'plaga' ? ' enferma de la plaga, pero sobrevive.' : ' cae gravemente enfermo, pero se recupera contra todo pronóstico.'], 'Los médicos no se lo explicaban.');
      return;
    }
    return _kill.call(this, ch, cause);
  };

  // ═════════ fichas
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
  function block(ui, kind, x) {
    const s = ui.sim; if (!s || !x || !FATE[kind]) return '';
    const D = s.fate();
    const opts = FATE[kind].filter(F => F.ok(s, x));
    if (!opts.length) return '';
    return `<h3>✦ LA MANO DEL DESTINO</h3><div class="muted small">Tienes ${D.pts} punto${D.pts === 1 ? '' : 's'} de destino.</div><div class="fate">` +
      opts.map(F => `<button class="fate-b" data-fate="${F.k}" data-fk="${kind}" data-fid="${x.id}"${D.pts < F.c ? ' disabled' : ''} title="${esc(F.d)}"><b>${esc(F.n)}</b><span class="cost">${'✦'.repeat(F.c)}</span><span class="muted small">${esc(F.d)}</span></button>`).join('') + '</div>';
  }
  const wrap = (name, kind) => { const o = U[name]; U[name] = function (x) { const h = o.apply(this, arguments); if (!x) return h; const b = block(this, kind, x); if (!b) return h; const j = h.indexOf('<h3'); return j >= 0 ? h.slice(0, j) + b + h.slice(j) : h + b; }; };
  wrap('pCity', 'c'); wrap('pFaction', 'f'); wrap('pChar', 'p');
  const _onLink = U.onLink;
  U.onLink = function (e) {
    const b = e.target.closest && e.target.closest('[data-fate]');
    if (b) {
      e.preventDefault();
      if (b.disabled) return;
      if (this.sim.useFate(b.dataset.fk, +b.dataset.fid, b.dataset.fate)) { b.classList.add('done'); setTimeout(() => this.refresh(true), 250); updBtn(); }
      return;
    }
    return _onLink.call(this, e);
  };

  // ═════════ el contador
  const G = window.GAME;
  const st = document.createElement('style');
  st.textContent = `
#btn-fate { color: #e8d48a; }
#btn-fate b { color: #ffe9a0; }
.fate { display: grid; gap: 6px; margin: 4px 0 8px; }
.fate-b { display: grid; grid-template-columns: 1fr auto; text-align: left; padding: 6px 8px; border: 2px solid #6a5a2a; background: linear-gradient(#2a2312, #1a160c); cursor: pointer; }
.fate-b:hover:not([disabled]) { border-color: var(--gold); box-shadow: 0 0 10px #ffd24a44; }
.fate-b .cost { color: #ffd24a; letter-spacing: 1px; }
.fate-b .muted { grid-column: 1 / -1; }
.fate-b[disabled] { opacity: 0.45; cursor: default; }
.fate-b.done { animation: fateGlow .6s; }
@keyframes fateGlow { from { box-shadow: 0 0 24px #ffd24a; } }
#fate-pop { position: absolute; z-index: 30; width: 300px; background: var(--panel); border: 2px solid var(--gold); padding: 10px 12px; box-shadow: 6px 6px 0 #000a; }
#fate-pop.hidden { display: none; }
`;
  document.head.appendChild(st);
  const btn = document.createElement('button');
  btn.id = 'btn-fate'; btn.title = 'Puntos de destino: se gastan desde las fichas de ciudades, Estados y personajes';
  const cr = document.getElementById('btn-cronista') || document.getElementById('btn-saves');
  cr.before(btn);
  const pop = document.createElement('div'); pop.id = 'fate-pop'; pop.className = 'hidden';
  pop.innerHTML = '<b style="color:var(--gold)">✦ La mano del destino</b><p class="small">Cada 30 años ganas un punto de destino (hasta 15). Gástalos desde la ficha de una <b>ciudad</b> (una cosecha, un genio, un profeta, que resistan sus muros), de un <b>Estado</b> (un invierno para el invasor, vientos de paz, una edad dorada) o de un <b>personaje</b> (que sobreviva a la fiebre, inspirarle, un heredero).</p><p class="small muted">No das órdenes: son empujones. La historia sigue siendo de ellos.</p>';
  document.body.appendChild(pop);
  btn.onclick = e => { const r = btn.getBoundingClientRect(); pop.style.left = Math.max(8, r.left - 140) + 'px'; pop.style.top = (r.bottom + 6) + 'px'; pop.classList.toggle('hidden'); e.stopPropagation(); };
  document.addEventListener('mousedown', e => { if (!pop.contains(e.target) && e.target !== btn) pop.classList.add('hidden'); });
  let last = -1;
  function updBtn() { const s = G && G.sim; if (!s) return; const p = s.fate().pts; if (p !== last) { last = p; btn.innerHTML = `✦ <b>${p}</b> <span class="lbl">Destino</span>`; } }
  setInterval(() => { updBtn(); }, 500);
})();
