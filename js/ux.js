// Fase 15 · pulido de la experiencia: barra superior por grupos, interruptor claro del director, elección de modo
// al crear un mundo (con director o simulación libre), índice de secciones en las fichas, lista de batallas
// en la ficha de guerra y una bienvenida para quien juega por primera vez.
(function () {
  'use strict';
  const G = window.GAME, U = PX.UI.prototype, D = G.director;
  const $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);

  // ═════════ barra superior
  const bar = $('#topbar');
  const group = (cls, ids) => {
    const els = ids.map(id => document.getElementById(id)).filter(Boolean); if (!els.length) return null;
    const g = document.createElement('div'); g.className = 'tb-grp ' + cls;
    els[0].before(g); for (const e of els) g.appendChild(e);
    return g;
  };
  group('tb-cam', ['btn-director', 'btn-director-opt']);
  const tools = group('tb-tools', ['btn-fate', 'btn-cronista']);
  const sys = group('tb-sys', ['btn-search', 'btn-panel', 'btn-help', 'btn-saves', 'btn-new']);
  if (tools && sys) sys.before(tools);
  const db = $('#btn-director');
  if (db && D) {
    db.innerHTML = '<span class="sw"><i></i></span> <span class="lbl">Director</span>';
    const paint = () => {
      const on = db.classList.contains('on');
      db.title = on ? 'Director ACTIVO: la cámara vuela a los grandes momentos y pausa en los decisivos. Pulsa (V) para pasar a simulación libre.' : 'Simulación libre: el mundo corre sin interrupciones. Pulsa (V) para activar el director.';
      db.querySelector('.lbl').textContent = on ? 'Director' : 'Libre';
    };
    paint(); new MutationObserver(paint).observe(db, { attributes: true, attributeFilter: ['class'] });
  }
  const setDirector = on => { if (D && !!D.on !== !!on && db) db.click(); };

  // ═════════ modo de juego al crear un mundo
  const opts = $('#modal .opts');
  if (opts) {
    const pick = document.createElement('div'); pick.className = 'mode-pick';
    pick.innerHTML = '<div class="mp-t">Cómo quieres verlo</div>' +
      '<button data-m="dir"><b>🎬 Con director</b><span>La cámara te lleva a las grandes batallas, bodas y caídas de reinos, y pausa en los momentos decisivos para que los leas.</span></button>' +
      '<button data-m="libre"><b>🌍 Simulación libre</b><span>El mundo corre solo, sin cámara ni pausas. Tú decides dónde mirar. Puedes cambiar en cualquier momento con <kbd>V</kbd>.</span></button>';
    opts.before(pick);
    let mode = D && D.on ? 'dir' : 'libre';
    const paint = () => pick.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.m === mode));
    paint();
    pick.addEventListener('click', ev => { const b = ev.target.closest('button'); if (b) { mode = b.dataset.m; paint(); } });
    $('#btn-new').addEventListener('click', () => { mode = D && D.on ? 'dir' : 'libre'; paint(); });
    $('#opt-start').addEventListener('click', () => { setDirector(mode === 'dir'); setTimeout(welcome, 400); });
  }

  // ═════════ índice de secciones en las fichas
  const ALIAS = [[/^LA MANO DEL DESTINO/, 'Destino'], [/^(MUSEO|GABINETE)/, 'Museo'], [/^VIDA EN LA CIUDAD/, 'Vida diaria'], [/^ESPIONAJE/, 'Espías'], [/^SECTAS/, 'Sectas']];
  const short0 = t => { t = t.replace(/^[^A-Za-zÁÉÍÓÚÑ0-9]+/, ''); for (const [re, n] of ALIAS) if (re.test(t)) return n; return short(t); };
  const short = t => { t = t.replace(/^[^A-Za-zÁÉÍÓÚÑ0-9]+/, '').toLowerCase(); t = t.charAt(0).toUpperCase() + t.slice(1); return t.length > 18 ? t.slice(0, 16) + '…' : t; };
  const _ri = U.renderInspector;
  U.renderInspector = function () {
    _ri.call(this);
    const el = $('#tab-inspector'); if (!el) return;
    const hs = [...el.querySelectorAll(':scope > h3')]; if (hs.length < 4) return;
    const nav = document.createElement('div'); nav.className = 'sec-nav';
    nav.innerHTML = hs.map((h, i) => `<button data-i="${i}" class="${h.classList.contains('closed') ? 'off' : ''}">${esc(short0(h.textContent.trim()))}</button>`).join('');
    const head = el.querySelector(':scope > .insp-head');
    (head || el.querySelector('.navbar') || el.firstChild).after(nav);
    nav.addEventListener('click', ev => {
      const b = ev.target.closest('button'); if (!b) return;
      const h = hs[+b.dataset.i];
      if (h.classList.contains('closed')) h.click();
      const h2 = [...el.querySelectorAll(':scope > h3')].find(x => x.dataset.sec === h.dataset.sec) || h;
      el.scrollTo({ top: h2.offsetTop - nav.offsetHeight - 50, behavior: 'smooth' });
    });
  };

  // ═════════ la ficha de guerra cuenta sus batallas
  const _pWar = U.pWar;
  U.pWar = function (w) {
    let h = _pWar.call(this, w); if (!w) return h;
    const s = this.sim, extra = [];
    if (w.peace) extra.push(`<div class="peace-box">🕊 ${esc(w.peace)}</div>`);
    if (w.blist && w.blist.length) {
      extra.push('<h3>BATALLAS</h3>' + w.blist.slice(-14).map(b => `<div class="row"><span class="num" style="width:44px">${b.y}</span><span class="grow" style="white-space:normal">${b.big ? '<b style="color:var(--gold)">★ ' : ''}${esc(b.n)}${b.big ? '</b>' : ''} <span class="muted small">· vence ${this.lf(s.factions[b.w])} · ${(PX.fmtNum ? PX.fmtNum(b.d) : b.d)} muertos</span></span></div>`).join('') + (w.blist.length > 14 ? `<p class="muted small">y ${w.blist.length - 14} batallas más.</p>` : ''));
    }
    if (!extra.length) return h;
    const j = h.indexOf('<h3'); return j >= 0 ? h.slice(0, j) + extra.join('') + h.slice(j) : h + extra.join('');
  };

  // ═════════ bienvenida (solo la primera vez)
  function welcome() {
    if (localStorage.getItem('px-welcome') === '1' || !G.sim) return;
    localStorage.setItem('px-welcome', '1');
    const prev = G.speed; G.setSpeed && G.setSpeed(0);
    const m = document.createElement('div'); m.id = 'welcome';
    m.innerHTML = `<div class="modal-box wl-box"><h1>BIENVENIDO</h1><p class="subtitle">Aquí no se gana ni se pierde: se mira cómo nace, crece y se derrumba un mundo.</p>
      <div class="wl-grid">
        <div><b>👁 Mira</b><span>Elige cuánto tiempo pasa por segundo (1–7): una semana, un mes, un año, un lustro, una década o un siglo. Espacio pausa.</span></div>
        <div><b>📖 Lee</b><span>Haz clic en cualquier ciudad, reino o persona del mapa o de la crónica: cada ficha cuenta su historia.</span></div>
        <div><b>🎬 Director</b><span>Si está activo, la cámara vuela a los grandes momentos y pausa en los decisivos. <kbd>V</kbd> lo enciende y apaga.</span></div>
        <div><b>✦ Destino</b><span>Ganas puntos con los siglos. Gástalos desde las fichas: una buena cosecha, un genio, un semidiós…</span></div>
        <div><b>📜 Cronista</b><span>Apuesta qué reino dominará el mundo, colecciona logros y lee la portada de cada siglo (<kbd>C</kbd>).</span></div>
        <div><b>☆ Sigue</b><span>Sigue a un reino, una casa o un personaje para no perderte nada de su historia.</span></div>
      </div><div class="modal-actions"><button class="accent big" id="wl-go">Que empiece la historia</button></div></div>`;
    document.body.appendChild(m);
    m.querySelector('#wl-go').onclick = () => { m.remove(); G.setSpeed && G.setSpeed(prev || 1); };
  }

  // ═════════ ayuda al día
  const keys = $('#help .keys');
  if (keys) keys.insertAdjacentHTML('beforeend', '<div><kbd>V</kbd> director / simulación libre</div><div><kbd>Intro</kbd> seguir tras una pausa del director</div><div><kbd>C</kbd> el cronista (apuestas, logros, portadas)</div>');
  const hb = $('#help .help-box .modal-actions');
  if (hb) hb.insertAdjacentHTML('beforebegin', `<p class="muted"><b>Un mundo más vivo:</b> además de reinos y repúblicas aparecen, con poca frecuencia y en las circunstancias justas, formas de gobierno raras: diarquías, monarquías electivas, shogunatos, sultanatos mamelucos, principados episcopales, compañías comerciales, comunas, triunviratos, tetrarquías, tecnocracias… En la era moderna, los imperios convierten a los vencidos en <b>Estados títere</b>, y los vasallos sueñan con la independencia. Cada Estado tiene su <b>maestro de espías</b>; dentro de las grandes fes nacen <b>sectas</b>; muy de vez en cuando aparece un <b>semidiós</b> (de la guerra, profeta, señor del mar, libertador o sabio) con una misión: cuando la cumple se marcha para siempre, deja una reliquia y la promesa de volver, y sus generales se reparten lo que conquistó. El <b>director</b> se aleja tras cada cambio de fronteras para enseñarte qué ha cambiado alrededor, y si pasa un rato tranquilo abre un plano general del mundo (se desactiva en ▾). Los tesoros acaban en <b>museos</b>: búscalos en la ficha de las capitales.</p>`);
  if (hb) hb.insertAdjacentHTML('beforebegin', `<p class="muted"><b>La memoria de los pueblos:</b> las culturas recuerdan sus glorias y sus agravios: guardan <b>recuerdos</b> que se vuelven <b>fiestas</b>, alimentan la <b>revancha</b> y las <b>tierras irredentas</b>, y pueden acabar en la <b>restauración</b> de un imperio caído o en un <b>renacimiento cultural</b>; de la mezcla de dos pueblos nace a veces un <b>pueblo híbrido</b>. Los personajes tienen <b>ambiciones</b> y un <b>carácter que cambia</b> con lo que viven (míralo en su ficha). Las <b>casas de comercio</b> y las <b>bancas</b> prestan a los reyes, compran puertos y a veces fundan una república mercante, o quiebran arrastrando a sus deudores; en la ficha del Estado verás sus <b>poderes (estamentos)</b> y la <b>legitimidad por fuentes</b>, de donde salen <b>golpes y revoluciones con causa</b>. Y no todo lo que se cuenta es lo que pasó: hay <b>mitos</b>, <b>falsificaciones</b> y <b>fantasmas</b> que dicen la verdad. Los hechos más raros llevan un <b>sello de rareza</b> en la crónica y quedan en el <b>Libro de prodigios</b> (pestaña «Prodigios» del Atlas).</p>`);
  if (hb) hb.insertAdjacentHTML('beforebegin', `<p class="muted"><b>Economía, pueblos, fe, poder, saber y leyes:</b> cada Estado tiene su <b>hacienda</b> (moneda, inflación, deuda, sistema económico) y los Estados se prestan, se sancionan y quiebran. Las ciudades tienen una <b>mezcla de pueblos y fes</b>: hay refugiados, exiliados, diásporas, nómadas que cruzan el mapa y pueblos nuevos que nacen de la convivencia. Cada religión tiene una <b>doctrina</b> de doce ejes, y sus cismas, reformas, santos y reliquias tienen causa. Las <b>potencias</b> extienden su influencia, provocan crisis y congresos que redibujan el mapa, y nacen <b>organizaciones</b>. El <b>saber</b> avanza en doce ramas, se pierde y se redescubre, y cada Estado conoce sólo una parte del mundo. Las <b>leyes</b> evolucionan (cartas, constituciones con nombre, suspensiones) y la cultura se mueve en <b>corrientes</b> con nombre propio. Todo se ve en las fichas de estados, ciudades, culturas, religiones y personajes.</p>`);

  // ═════════ estilos
  const st = document.createElement('style');
  st.textContent = `
.tb-grp { display: flex; align-items: center; gap: 4px; padding-left: 8px; border-left: 1px solid var(--line); }
.tb-grp.tb-cam { border-left: none; padding-left: 0; }
.tb-grp.tb-sys { gap: 4px; }
#btn-director { display: inline-flex; align-items: center; gap: 6px; }
#btn-director .sw { position: relative; display: inline-block; width: 22px; height: 12px; border: 2px solid currentColor; background: #0006; }
#btn-director .sw i { position: absolute; top: 1px; left: 1px; width: 6px; height: 6px; background: currentColor; transition: left .15s; }
#btn-director.on .sw i { left: 11px; }
#btn-director:not(.on) { color: #9cc7a4; }
.mode-pick { margin: 10px 0 4px; }
.mode-pick .mp-t { font-size: 11px; color: var(--muted); margin-bottom: 6px; text-transform: uppercase; letter-spacing: 1px; }
.mode-pick { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.mode-pick .mp-t { grid-column: 1 / -1; }
.mode-pick button { display: flex; flex-direction: column; gap: 4px; text-align: left; padding: 10px 12px; height: auto; white-space: normal; border: 2px solid var(--line); background: #0003; line-height: 1.25; }
.mode-pick button b { color: var(--gold); font-weight: normal; font-size: 16px; }
.mode-pick button span { color: var(--muted); font-size: 14px; }
.mode-pick button.on { border-color: var(--gold); background: #ffd24a14; }
.sec-nav { position: sticky; top: 26px; z-index: 2; display: flex; flex-wrap: wrap; gap: 3px; margin: 4px -12px 8px; padding: 5px 10px; background: var(--panel); border-bottom: 1px solid var(--line); }
.sec-nav button { padding: 1px 6px; height: auto; font-size: 13px; line-height: 1.3; border: 1px solid var(--line); background: #0003; }
.sec-nav button:hover { border-color: var(--gold); color: var(--gold); }
.sec-nav button.off { opacity: .55; }
.peace-box { margin: 6px 0; padding: 6px 10px; border: 1px dashed #9cc7a4; color: #cfe8d2; }
#welcome { position: fixed; inset: 0; z-index: 60; display: flex; align-items: center; justify-content: center; background: #000a; }
.wl-box { max-width: 720px; }
.wl-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin: 14px 0; }
.wl-grid div { display: flex; flex-direction: column; gap: 3px; padding: 10px; border: 2px solid var(--line); background: #0003; }
.wl-grid b { color: var(--gold); font-weight: normal; font-size: 17px; }
.wl-grid span { color: var(--text, #ddd); font-size: 15px; line-height: 1.25; }
@media (max-width: 1100px) { .tb-grp .lbl { display: none; } }
`;
  document.head.appendChild(st);
})();
