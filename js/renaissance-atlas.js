/* Atlas pixel art modular. Paletas del escenario, geometría discreta y sin azar del motor. */
(() => {
  'use strict';
  const atlas = new Map();
  const cityPalettes = {
    default: ['#b68c64', '#876141', '#a2483e', '#632e32'],
    desierto: ['#dab078', '#ad7d52', '#c18a57', '#87563b'],
    oriental: ['#e0ba89', '#a28263', '#537767', '#31534e'],
    estepario: ['#ceb586', '#9c7954', '#3d8290', '#315564'],
    nordico: ['#a49c81', '#6b6d65', '#a16d40', '#624437'],
    tropical: ['#d2a77a', '#926e53', '#69a371', '#346e57'],
  };
  function make(key, width, height, draw) {
    let sprite = atlas.get(key);
    if (sprite) return sprite;
    sprite = document.createElement('canvas'); sprite.width = width; sprite.height = height;
    const ctx = sprite.getContext('2d');
    draw((x, y, w, h, color) => { ctx.fillStyle = color; ctx.fillRect(x, y, w, h); });
    if (atlas.size >= 720) atlas.delete(atlas.keys().next().value);
    atlas.set(key, sprite);
    return sprite;
  }
  const outline = '#241c22', light = '#f3db9f', water = '#67b9ca';
  function building(R, x, y, era, colors, variant, landmark) {
    const [stone, shade, roof, shadow] = colors;
    if (era === 0) {
      R(x, y - 3, 7, 3, outline); R(x + 1, y - 4, 5, 3, roof); R(x + 2, y - 5, 3, 1, light);
      R(x + 1, y - 2, 5, 2, stone); R(x + 3, y - 2, 1, 2, outline);
      return;
    }
    const height = era >= 6 && landmark ? 12 : era >= 5 ? 7 : landmark ? 8 : 5;
    R(x, y - height, 7, height, outline);
    R(x + 1, y - height + 1, 5, height - 1, stone);
    R(x + 5, y - height + 1, 1, height - 1, shade);
    if (era <= 2) {
      R(x, y - height - 1, 7, 2, roof);
      if (landmark) {
        R(x + 1, y - height - 2, 5, 1, light);
        for (let i = 1; i < 6; i += 2) R(x + i, y - height + 1, 1, height - 2, light);
      }
    } else if (era <= 4) {
      if (variant === 1 || landmark) {
        R(x + 1, y - height - 1, 5, 2, roof);
        R(x + 2, y - height - 3, 3, 2, roof);
        R(x + 3, y - height - 4, 1, 1, light);
      } else {
        R(x, y - height, 7, 2, shadow);
        R(x + 1, y - height - 1, 5, 1, roof);
        R(x + 2, y - height - 2, 3, 1, roof);
      }
    } else if (era === 5) {
      R(x, y - height, 7, 2, roof); R(x + 5, y - height - 4, 2, 5, outline);
      R(x + 5, y - height - 4, 1, 3, shade);
    } else {
      R(x + 1, y - height + 1, 4, height - 2, '#52787e');
      R(x + 1, y - height, 5, 1, light);
      for (let row = 2; row < height - 2; row += 2) R(x + 2, y - height + row, 3, 1, water);
    }
    R(x + 3, y - 2, 1, 2, outline);
    if (height > 5 && era < 6) R(x + 2, y - 4, 3, 1, light);
  }
  PX.RenaissanceAtlas = {
    city(era, level, variant, culture) {
      const colors = cityPalettes[culture] || cityPalettes.default;
      const width = 11 + level * 2, height = 12 + level * 2;
      return make(['city', era, level, variant, colors[0]].join('/'), width, height, R => {
        const floor = height - 3;
        R(1, floor, width - 2, 2, '#241c228c');
        if (level > 2) building(R, 2 + (variant & 1), floor - 3, Math.max(0, era - 1), colors, variant, false);
        if (level > 0) building(R, 1, floor, era, colors, variant, false);
        if (level > 3) building(R, width - 8, floor - 1, era, colors, variant, true);
        building(R, Math.floor(width / 2) - 3, floor - (level >= 2 ? 2 : 0), era, colors, variant, level >= 2);
      });
    },
    army(era, state, flip) {
      const tier = era < 2 ? 0 : era < 5 ? 1 : era < 7 ? 2 : 3;
      return make(['army', tier, state, flip].join('/'), 9, 12, P => {
        const R = (x, y, w, h, c) => P(flip ? 9 - x - w : x, y, w, h, c);
        R(2, 10, 6, 1, '#19161785'); R(2, 3, 5, 7, outline);
        R(3, 3, 3, 3, '#cfa47d'); R(3, 6, 3, 3, state);
        R(3, 9, 1, 2, outline); R(5, 9, 1, 2, outline);
        R(2, 2, 5, 2, tier === 0 ? '#805c40' : tier === 1 ? '#aeb7bd' : '#565b5d');
        if (tier < 2) { R(7, 1, 1, 9, '#8c7155'); R(7, 0, 1, 3, '#e3d6b7'); }
        else { R(4, 7, 5, 1, '#303238'); R(6, 6, 3, 1, '#b3a38e'); }
        if (tier === 1) R(1, 5, 2, 4, light);
        if (tier === 3) R(4, 5, 2, 1, '#5e837f');
      });
    },
    fleet(tier, state, flip) {
      return make(['fleet', tier, state, flip].join('/'), 15, 12, P => {
        const R = (x, y, w, h, color) => P(flip ? 15 - x - w : x, y, w, h, color);
        R(2, 10, 12, 1, water); R(1, 7, 13, 2, outline); R(2, 9, 10, 1, outline);
        R(2, 7, 11, 1, tier >= 3 ? '#829899' : '#ad8062');
        R(2, 8, 9, 1, state);
        if (tier < 3) {
          R(6, 1, 1, 7, outline); R(7, 2, 2, 4, '#eedbb1'); R(9, 3, 2, 3, '#cab690');
          R(4, 2, 2, 1, state);
        } else {
          R(4, 6, 7, 1, light); R(7, 4, 2, 2, '#586c77');
          R(10, 5, 2, 1, '#586c77'); R(8, 3, 1, 1, '#8b9497');
        }
      });
    },
  };
})();
