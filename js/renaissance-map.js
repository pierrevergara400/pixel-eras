/* Atlas de marcas originales de 7×7 píxeles. Se crea una vez y se comparte entre mundos. */
(() => {
  'use strict';
  const atlas = new Map();
  const glyphs = {
    migration: ['0010000','0111000','0010100','0110110','0101110','1000010','0000000'],
    refugee: ['0010000','0110110','0110110','0011100','0111100','0100100','1001000'],
    pilgrim: ['0001010','0011111','0011010','0111010','0011010','0110010','0101010'],
    walls: ['1010101','1111111','1111111','1100011','1100011','1100011','1111111'],
    school: ['0001000','0011100','0111110','1111111','0101010','0101010','1111111'],
    port: ['0001000','0001000','0011100','0001000','1001001','1101011','0111110'],
    quay: ['0000000','0101000','0111110','0101010','0100010','0111110','0100010'],
    neighborhood: ['0100100','1111110','1011010','1111110','0000100','1111111','0101010'],
    foundation: ['0000000','1000010','1100110','1011010','1111111','0100010','1111111'],
    library: ['0011100','0111110','1111111','1010101','1010101','1010101','1111111'],
    waterwork: ['0000000','1111111','1001001','1001001','1111111','0101010','0101010'],
    roadwork: ['0001000','0010100','0011100','0100010','0101010','1000001','1111111'],
    forestwork: ['0001000','0011100','0011100','0111110','0111110','0001000','0011100'],
    ruin: ['0000000','1000010','1100010','1100110','1001011','1101010','1111111'],
  };
  const palette = { migration: '#a5e5cd', refugee: '#f4a88c', pilgrim: '#f2d679', walls: '#b4afb0',
    school: '#ebca9c', port: '#a3c6e9', foundation: '#d99d61', library: '#e9ceb2', quay: '#c3b899', neighborhood: '#dbb37a',
    waterwork: '#86d7e8', roadwork: '#dbc6a0', forestwork: '#a8d590', ruin: '#b2a5a2' };
  function draw(ctx, name, x, y, size) {
    let sprite = atlas.get(name);
    if (!sprite) {
      sprite = document.createElement('canvas'); sprite.width = sprite.height = 9;
      const g = sprite.getContext('2d');
      const dots = glyphs[name].flatMap((row, y) => [...row].flatMap((pixel, x) => pixel === '1' ? [[x, y]] : []));
      g.fillStyle = '#281d22';
      for (const [x, y] of dots) g.fillRect(x, y, 3, 3);
      g.fillStyle = palette[name];
      for (const [x, y] of dots) g.fillRect(x + 1, y + 1, 1, 1);
      atlas.set(name, sprite);
    }
    ctx.drawImage(sprite, x - size / 2, y - size / 2, size, size);
  }
  PX.Sim.prototype.notePassage = function (kind, from, to, people, route = null, religion = null) {
    if (!this.renaissance) return;
    const rows = this.passages ||= [];
    rows.push({ kind, from: from.id, to: to.id, people, year: this.year, route, religion });
    if (rows.length > 80) rows.shift();
  };
  const R = PX.Renderer.prototype;
  R.drawCityDetails = function (ctx, city, state, k) {
    const x = (city.x + 0.5) * PX.T, y = (city.y + 0.5) * PX.T;
    if (city.walls) draw(ctx, 'walls', x - 5 * k, y + 2 * k, 6 * k);
    if (city.school || city.museum) draw(ctx, 'school', x + 5 * k, y + 2 * k, 6 * k);
    if (this.sim.humanAge && city.barrios?.length) draw(ctx, 'neighborhood', x - 6 * k, y + 7 * k, 7 * k);
    if (city.port < 0 || state.era < 1 || city.level < 2) return;
    if (this.sim.humanAge) {
      const px = (city.port % this.sim.w.W + 0.5) * PX.T;
      const py = (Math.floor(city.port / this.sim.w.W) + 0.5) * PX.T;
      draw(ctx, 'quay', px, py, 8 * k);
      draw(ctx, 'port', x + 6 * k, y + 7 * k, 5 * k);
    } else draw(ctx, 'port', x, y + 5 * k, 6 * k);
  };
  R.drawPassages = function (ctx, time, visible, k) {
    const sim = this.sim;
    for (const row of sim.passages || []) {
      if (time < row.year || time - row.year >= 2) continue;
      const city = sim.cities[row.to];
      if (!city?.alive) continue;
      let x = city.x, y = city.y;
      if (row.kind === 'pilgrim') {
        const route = sim.routes.find(rt => rt.key === row.route && !rt.dead && !rt.blocked);
        if (!route?.track) continue;
        const progress = Math.min(1, (time - row.year) / 0.75);
        const origin = sim.cities[row.from], destination = sim.cities[row.to];
        const start = { x: route.track.xs[0], y: route.track.ys[0] };
        const forward = Math.hypot(origin.x - start.x, origin.y - start.y) <= Math.hypot(destination.x - start.x, destination.y - start.y);
        const point = PX.trackPos(route.track, forward ? progress : 1 - progress);
        x = point.x; y = point.y;
      }
      const offset = row.kind === 'migration' ? -9 : row.kind === 'refugee' ? 9 : 0;
      x = (x + 0.5) * PX.T + offset * k;
      y = (y + 0.5) * PX.T + (offset === 0 ? 5 : 3) * k;
      if (visible(x, y, 12)) draw(ctx, row.kind, x, y, 9 * k);
    }
  };
  const U = PX.UI.prototype, cityCard = U.pCity;
  const travelName = { migration: 'Migración ambiental', refugee: 'Refugiados de guerra', pilgrim: 'Peregrinación' };
  U.pCity = function (city) {
    const html = cityCard.call(this, city);
    if (!city) return html;
    const rows = (this.sim.passages || []).filter(p => p.from === city.id || p.to === city.id).slice(-6).reverse();
    if (!rows.length) return html;
    return html + '<h3>DESPLAZAMIENTOS OBSERVADOS</h3><ul>' + rows.map(p =>
      '<li>' + travelName[p.kind] + ' · año ' + p.year + ' · ' + PX.fmtNum(Math.round(p.people)) + ' personas<br>' +
      this.lc(this.sim.cities[p.from]) + ' → ' + this.lc(this.sim.cities[p.to]) + '</li>').join('') + '</ul>';
  };
  PX.drawWorkGlyph = function (ctx, work, x, y, size) {
    const shape = work.status === 'destroyed' ? 'ruin'
      : work.completed == null ? 'foundation' : { library: 'library', irrigation: 'waterwork',
        transport: 'roadwork', restoration: 'forestwork' }[work.type];
    if (shape) draw(ctx, shape, x, y, size);
  };
})();
