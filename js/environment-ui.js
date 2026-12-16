(() => {
  'use strict';
  const U = PX.UI.prototype, SIZE = PX.Environment.size;
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const link = (k, id, label) => `<a href="#" class="lk" data-k="${k}" data-id="${id}">${esc(label)}</a>`;
  const pct = value => `${Math.round(value * 100)} %`;
  const layers = {
    fertility: ['Fertilidad', 'Rojo · 38 % · Verde · 100 % de la fertilidad de referencia'],
    degradation: ['Degradación del suelo', 'Naranja · pérdida de 0 % a 62 % de la fertilidad de referencia'],
    cover: ['Cobertura forestal', 'Verde · 0 % a 100 % de la superficie terrestre'],
    water: ['Disponibilidad de agua', 'Rojo · 60 % · Azul · 135 % de la referencia'],
    rain: ['Anomalía de precipitación', 'Rojo · −33 % · Azul · +33 % del índice'],
    heat: ['Anomalía térmica', 'Azul · −17 % · Rojo · +17 % del índice térmico'],
    mines: ['Reservas observadas', 'Rojo · agotada · Amarillo · reserva restante'],
  };
  const list = entries => entries.length ? '<ul>' + entries.map(x => '<li>' + x + '</li>').join('') + '</ul>' : '';
  function makeCanvas(w) {
    const canvas = document.createElement('canvas'); canvas.width = w.W; canvas.height = w.H;
    return canvas;
  }
  function mapColor(key, r) {
    if (key === 'fertility') return `hsl(${(r.fertility - 0.38) * 150} 75% 45% / 55%)`;
    if (key === 'degradation') return `hsl(24 81% 49% / ${0.05 + r.degradation * 1.02})`;
    if (key === 'cover') return `hsl(135 74% ${70 - r.cover * 48}% / ${0.14 + r.cover * 0.61})`;
    if (key === 'heat') return `hsl(${r.heat < 0 ? 204 : 8} 86% 50% / ${0.12 + Math.abs(r.heat) * 3.2})`;
    const wet = key === 'water' ? r.water - 1 : r.rain;
    return `hsl(${wet < 0 ? 13 : 205} 85% 50% / ${Math.min(0.7, 0.12 + Math.abs(wet) * 1.55)})`;
  }
  PX.Renderer.prototype.drawEnvironment = function (ctx) {
    const s = this.sim, w = s.w, key = this.mode.slice(4);
    if (!s.environment || !layers[key]) return;
    let cache = this.environmentOverlay;
    if (cache?.sim !== s || cache.key !== key) {
      const canvas = makeCanvas(w), mask = makeCanvas(w), maskCtx = mask.getContext('2d');
      const bitmap = maskCtx.createImageData(w.W, w.H);
      for (let t = 0; t < w.biome.length; t++) if (!PX.BIOMES[w.biome[t]].water) bitmap.data[t * 4 + 3] = 255;
      maskCtx.putImageData(bitmap, 0, 0);
      cache = this.environmentOverlay = { sim: s, key, canvas, mask, stamps: [], updated: -1 };
    }
    if (cache.updated !== s.version) {
      const overlay = cache.canvas.getContext('2d');
      if (key === 'mines') {
        overlay.clearRect(0, 0, w.W, w.H);
        for (const mine of s.environment.mines.values()) {
          const x = mine.tile % w.W, y = Math.floor(mine.tile / w.W);
          overlay.fillStyle = mine.left ? `hsl(${22 + 40 * mine.left / mine.initial} 93% 60%)` : '#d63232';
          overlay.fillRect(x - 1, y - 1, 3, 3);
        }
      } else for (const r of s.environment.regions) if (r.land && cache.stamps[r.id] !== r.updated) {
        const x = r.x * SIZE, y = r.y * SIZE;
        overlay.clearRect(x, y, SIZE, SIZE); overlay.fillStyle = mapColor(key, r); overlay.fillRect(x, y, SIZE, SIZE);
        cache.stamps[r.id] = r.updated;
      }
      overlay.globalCompositeOperation = 'destination-in'; overlay.drawImage(cache.mask, 0, 0);
      overlay.globalCompositeOperation = 'source-over'; cache.updated = s.version;
    }
    ctx.drawImage(cache.canvas, 0, 0, w.W * PX.T, w.H * PX.T);
  };
  const legend = U.renderLegend;
  U.renderLegend = function () {
    const key = this.rend?.mode?.startsWith('env-') && this.rend.mode.slice(4);
    if (!layers[key] || this.rend.pastY != null) return legend.call(this);
    const target = document.getElementById('legend');
    target.classList.remove('hidden');
    target.innerHTML = `<b>${layers[key][0]}</b><p>${this.sim.environment ? layers[key][1] : 'Este mundo no dispone de observaciones ambientales.'}</p>` +
      (this.sim.environment?.mode === 'shadow' ? '<small>Modo sombra · estimación sin efectos</small>' : '');
  };
  const card = U.observerCard;
  U.observerCard = function (k, id) {
    if (k !== 'v') return card.call(this, k, id);
    const s = this.sim, r = s.environment?.regions[id];
    if (!r?.land) return '<p class="muted">Región terrestre sin observaciones disponibles.</p>';
    const within = (x, y) => Math.floor(x / SIZE) === r.x && Math.floor(y / SIZE) === r.y;
    const towns = s.cities.filter(c => c.alive && within(c.x, c.y));
    const counts = new Map();
    for (let y = r.y * SIZE; y < Math.min((r.y + 1) * SIZE, s.w.H); y++) for (let x = r.x * SIZE; x < Math.min((r.x + 1) * SIZE, s.w.W); x++) {
      const b = PX.BIOMES[s.w.biome[y * s.w.W + x]];
      if (!b.water) counts.set(b.n, (counts.get(b.n) || 0) + 1);
    }
    const dominant = [...counts].sort((a, b) => b[1] - a[1])[0]?.[0];
    const mines = [...s.environment.mines.values()].filter(m => within(m.tile % s.w.W, Math.floor(m.tile / s.w.W)));
    const historical = PX.Observer.mentions(s, { k, id }).slice(-12).reverse();
    return `<h2>${s.environmentRef(r).n}</h2><p>Observaciones desde ${s.environment.since} · revisión ${r.updated}</p>
      <p>Bioma terrestre más frecuente · ${esc(dominant)} · ${r.land} casillas.</p><h3>CONDICIONES REGIONALES</h3>
      <p>Fertilidad ${pct(r.fertility)} · Bosque ${pct(r.cover)} de la superficie terrestre · Agua ${pct(r.water)} del índice de referencia.</p>
      <p>Anomalía de precipitación ${pct(r.rain)} · térmica ${pct(r.heat)} del índice.</p>` +
      (r.crisis ? `<p>Presión persistente desde el año ${r.crisis}.</p>` : '') +
      (towns.length ? '<h3>ASENTAMIENTOS</h3>' + list(towns.map(c => this.lc(c) + (s.environment.recentCities.has(c.id) ? ` · Grano ${PX.fmtNum(Math.round(s.environment.recentCities.get(c.id).actual))}` : ''))) : '') +
      (mines.length ? '<h3>RESERVAS MEDIDAS</h3>' + list(mines.map(m => link('t', m.tile, m.kind) + ` · ${PX.fmtNum(Math.round(m.left))} / ${m.initial} unidades de producción` + (m.exhausted ? ` · agotada en ${m.exhausted}` : ''))) : '') +
      (r.series.length ? '<h3>CAPTURAS CONSERVADAS</h3>' + list(r.series.slice().reverse().map(a => `Año ${a.y} · Fertilidad ${pct(a.f / 1000)} · Bosque ${pct(a.b / 1000)} · Agua ${pct(a.w / 1000)}`)) : '') +
      (historical.length ? '<h3>HECHOS DOCUMENTADOS</h3>' + list(historical.map(e => link('e', e.id, `Año ${e.y} · ${PX.Observer.eventText(e)}`))) : '');
  };
  const city = U.pCity, tile = U.pTile, reference = U.ref, label = U.refLabel, focus = U.focusRef;
  function regionLink(ui, x, y) {
    const r = ui.sim.environmentAt(x, y);
    return r?.land ? '<h3>AMBIENTE REGIONAL</h3><p>' + link('v', r.id, ui.sim.environmentRef(r).n) + '</p>' : '';
  }
  U.pCity = function (c) { return city.call(this, c) + (c ? regionLink(this, c.x, c.y) : ''); };
  U.pTile = function (id) { return tile.call(this, id) + regionLink(this, id % this.sim.w.W, Math.floor(id / this.sim.w.W)); };
  U.ref = function (p) { return p?.k === 'v' ? link('v', p.id, p.n || this.refLabel(p)) : reference.call(this, p); };
  U.refLabel = function (r) { const row = r?.k === 'v' && this.sim.environment?.regions[r.id]; return row ? this.sim.environmentRef(row).n : label.call(this, r); };
  U.focusRef = function (r) {
    const row = r?.k === 'v' && this.sim.environment?.regions[r.id];
    if (!row) return focus.call(this, r);
    this.rend.focusTile(Math.min(this.sim.w.W - 1, row.x * SIZE + 8), Math.min(this.sim.w.H - 1, row.y * SIZE + 8), 1.25);
  };
})();
