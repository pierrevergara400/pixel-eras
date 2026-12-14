// Retratos procedurales en pixel art (20×24) según cultura, edad, sexo, rasgos y cargo.
var PX = globalThis.PX || (globalThis.PX = {});
(function () {
  'use strict';
  const { Rand, hashStr } = PX;
  const SKIN = ['#f3d2b3', '#e8bf98', '#d6a57a', '#b98458', '#93623e', '#6e4529', '#f0c8a0', '#c99a6c'];
  const HAIR = ['#1d1410', '#3b2414', '#5e3a1c', '#8a5a2a', '#c48a3a', '#e3c26a', '#7a2a14', '#2a2a32'];
  const cache = new Map();

  function draw(sim, ch) {
    const W = 20, H = 24;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const cul = sim.cultures[ch.culture];
    const r = new Rand(hashStr('p' + ch.id + ch.name));
    const cr = new Rand(hashStr('c' + (cul ? cul.family : 0)));
    const age = sim.age(ch);
    const dead = ch.died != null;
    const f = sim.factions[ch.rulerOf >= 0 ? ch.rulerOf : ch.court >= 0 ? ch.court : ch.faction];
    const gov = f ? (ch.govAt || f.gov) : null;
    const style = cul ? cul.style : 'clasico';
    const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    // fondo con el color del reino
    const bg = f ? f.color : [70, 60, 50];
    g.fillStyle = PX.rgbCss(PX.shade(bg, 0.55)); g.fillRect(0, 0, W, H);
    g.fillStyle = PX.rgbCss(PX.shade(bg, 0.7)); for (let y = 0; y < H; y += 2) g.fillRect(0, y, W, 1);
    // piel y pelo: base cultural + variación individual
    const skinI = Math.min(SKIN.length - 1, Math.max(0, cr.int(0, 7) + r.int(-1, 1)));
    const skin = SKIN[skinI];
    const skinD = PX.rgbCss(PX.shade(PX.hexRgb(skin), 0.82));
    let hair = HAIR[Math.max(0, Math.min(7, cr.int(0, 5) + r.int(-1, 2)))];
    if (age >= 62) hair = '#d8d8d8'; else if (age >= 48) hair = r.chance(0.5) ? '#8e8a86' : hair;
    const role = (ch.role || '').toLowerCase();
    const priest = gov === 'teocracia' && ch.rulerOf >= 0 || /sacerdot|profet|reformador/.test(role);
    const general = /general/.test(role);
    const child = age < 14;
    // ropa
    const robe = priest ? '#e9e2cf' : f ? PX.rgbCss(PX.shade(f.color, 0.95)) : '#6a4a30';
    const robeD = priest ? '#b8ac90' : f ? PX.rgbCss(PX.shade(f.color, 0.7)) : '#4a3420';
    px(3, 19, robe, 14, 5); px(2, 21, robe, 16, 3); px(3, 19, robeD, 1, 5); px(16, 19, robeD, 1, 5);
    px(8, 18, skin, 4, 2); // cuello
    if (ch.rulerOf >= 0 && !priest) { px(4, 20, '#f1c94b', 12, 1); px(9, 21, '#f1c94b', 2, 2); } // cadena
    if (general) { px(3, 19, '#9aa0aa', 14, 2); px(4, 19, '#c9ced6', 3, 1); }
    // cabeza
    const fw = child ? 8 : 10, fx = (W - fw) / 2, fy = child ? 8 : 6, fh = child ? 9 : 11;
    px(fx, fy, skin, fw, fh); px(fx + 1, fy + fh, skin, fw - 2, 1);
    px(fx, fy + fh - 2, skinD, 1, 2); px(fx + fw - 1, fy + fh - 2, skinD, 1, 2);
    // pelo
    const long = ch.female ? r.chance(0.8) : r.chance(0.2);
    const bald = !ch.female && age > 45 && r.chance(0.35);
    if (!bald) px(fx - 1, fy - 1, hair, fw + 2, 3);
    else px(fx - 1, fy + 1, hair, 2, 3), px(fx + fw - 1, fy + 1, hair, 2, 3);
    px(fx - 1, fy + 1, hair, 1, long ? fh + 2 : 4); px(fx + fw, fy + 1, hair, 1, long ? fh + 2 : 4);
    if (long) { px(fx - 2, fy + 4, hair, 1, fh - 1); px(fx + fw + 1, fy + 4, hair, 1, fh - 1); }
    if (r.chance(0.4) && !bald) px(fx + 1, fy + 2, hair, r.int(2, 5), 1); // flequillo
    // ojos, cejas, nariz, boca
    const ey = fy + 4;
    px(fx + 2, ey - 1, hair, 2, 1); px(fx + fw - 4, ey - 1, hair, 2, 1);
    px(fx + 2, ey, '#fff', 2, 1); px(fx + fw - 4, ey, '#fff', 2, 1);
    const eye = r.pick(['#2a1c10', '#3a5a2a', '#2a4a7a', '#4a3020']);
    px(fx + 3, ey, eye); px(fx + fw - 3, ey, eye);
    px(fx + fw / 2 - 1, ey + 2, skinD, 1, 2);
    const mood = ch.traits.indexOf('cruel') >= 0 || ch.traits.indexOf('paranoico') >= 0 ? -1 : ch.traits.indexOf('carismatico') >= 0 || ch.traits.indexOf('compasivo') >= 0 ? 1 : 0;
    const my = ey + 5;
    px(fx + 3, my, '#7a2a24', fw - 6, 1);
    if (mood > 0) { px(fx + 2, my - 1, '#7a2a24'); px(fx + fw - 3, my - 1, '#7a2a24'); }
    if (mood < 0) { px(fx + 2, my + 1, '#7a2a24'); px(fx + fw - 3, my + 1, '#7a2a24'); px(fx + 2, ey - 2, hair, 2, 1); px(fx + fw - 4, ey - 2, hair, 2, 1); }
    if (age > 50) { px(fx + 1, ey + 2, skinD); px(fx + fw - 2, ey + 2, skinD); }
    if (ch.female) { px(fx + 1, ey + 3, 'rgba(220,90,90,0.45)'); px(fx + fw - 2, ey + 3, 'rgba(220,90,90,0.45)'); }
    // barba
    if (!ch.female && age >= 20 && r.chance(style === 'nordico' ? 0.85 : style === 'oriental' ? 0.7 : 0.5)) {
      const bl = r.int(2, age > 50 ? 5 : 3);
      px(fx, my - 1, hair, 2, 2); px(fx + fw - 2, my - 1, hair, 2, 2);
      px(fx + 1, my + 1, hair, fw - 2, bl); px(fx + 3, my, hair, fw - 6, 0); px(fx + 3, my - 1, hair, 1, 1); px(fx + fw - 4, my - 1, hair, 1, 1);
    }
    if (ch.traits.indexOf('robusto') >= 0) { px(2, 19, robe, 1, 5); px(17, 19, robe, 1, 5); }
    if (ch.traits.indexOf('enfermizo') >= 0) { px(fx + 2, ey + 1, 'rgba(120,140,90,0.6)', 2, 1); px(fx + fw - 4, ey + 1, 'rgba(120,140,90,0.6)', 2, 1); }
    // tocado según cargo y gobierno
    const top = fy - 1;
    if (priest) {
      // mitra
      px(fx + 1, top - 5, '#efe9db', fw - 2, 6); px(fx + 2, top - 7, '#efe9db', fw - 4, 2); px(fx + fw / 2 - 1, top - 6, '#f1c94b', 2, 6); px(fx + 1, top, '#f1c94b', fw - 2, 1);
    } else if (general) {
      px(fx - 1, top - 2, '#9aa0aa', fw + 2, 4); px(fx, top - 3, '#c9ced6', fw, 1); px(fx + fw / 2 - 1, top - 6, f ? f.css : '#c33', 2, 4);
    } else if (ch.rulerOf >= 0 && ch.reignStart != null) {
      const rank = PX.GOV[gov] ? PX.GOV[gov].rank : 0;
      if (gov === 'republica' || gov === 'mercante' || gov === 'confederacion' || gov === 'popular') {
        if (gov === 'mercante') { px(fx - 1, top - 3, '#b02a2a', fw + 2, 4); px(fx + fw - 2, top - 5, '#b02a2a', 3, 2); px(fx - 1, top, '#f1c94b', fw + 2, 1); } // corno ducal
        else { for (let k = 0; k < fw + 2; k += 2) px(fx - 1 + k, top - 1 + (k % 4 ? 0 : -1), '#4f8a3a', 2, 2); } // laurel
      } else if (style === 'estepario' || gov === 'horda') { px(fx - 2, top - 3, '#a6835e', fw + 4, 4); px(fx - 1, top - 5, '#7a5a3a', fw + 2, 2); px(fx + fw / 2 - 1, top - 7, '#f1c94b', 2, 2); }
      else if (style === 'oriental' && rank >= 2) { px(fx - 2, top - 4, '#efe7d0', fw + 4, 5); px(fx - 1, top - 6, '#efe7d0', fw + 2, 2); px(fx + fw / 2 - 1, top - 3, '#c04ad0', 2, 2); }
      else if (rank <= 1) { for (let k = 0; k < 5; k++) px(fx + 1 + k * 2, top - 4 - (k % 2) * 2, k % 2 ? '#e0562a' : '#f1c94b', 1, 4 + (k % 2) * 2); px(fx - 1, top, '#8a5a2a', fw + 2, 1); } // plumas
      else {
        const crown = ch.female ? '#f1c94b' : '#f1c94b';
        const h = rank >= 4 ? 4 : rank >= 3 ? 3 : 2;
        px(fx - 1, top - 1, crown, fw + 2, 2);
        for (let k = 0; k < fw + 2; k += 3) px(fx - 1 + k, top - h, crown, 1, h);
        px(fx + fw / 2 - 1, top, '#c0392b', 2, 1);
        if (rank >= 4) { px(fx + 1, top - h - 1, crown, fw - 2, 1); px(fx + fw / 2 - 1, top - h - 3, crown, 2, 2); }
      }
    } else if (/sabi|invent|fil|poet|arqu|astr|médic|medic|escrit/.test(role)) {
      px(fx - 1, top - 1, '#4a3a6a', fw + 2, 2); // gorro de erudito
    } else if (ch.female && r.chance(0.4)) { px(fx - 1, top, '#f1c94b', fw + 2, 1); } // diadema
    // marco
    g.fillStyle = '#16100c'; g.fillRect(0, 0, W, 1); g.fillRect(0, H - 1, W, 1); g.fillRect(0, 0, 1, H); g.fillRect(W - 1, 0, 1, H);
    if (dead) {
      const im = g.getImageData(0, 0, W, H), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i] = l * 0.95; d[i + 1] = l * 0.9; d[i + 2] = l * 0.8; }
      g.putImageData(im, 0, 0);
    }
    return cv.toDataURL();
  }

  // ───────── retrato grande (40×50): ropa según la época y la cultura, peinados, barbas, marco según el rango
  const ERA_AT = (sim, ch, f) => {
    const t = ch.died != null ? Math.round((ch.born + ch.died) / 2 + 8) : sim.year;
    let e = 0; const EY = sim.eraFirstY || [];
    for (let i = 0; i < EY.length; i++) if (EY[i] != null && EY[i] <= t) e = i;
    if (f) e = Math.max(0, e - Math.max(0, (sim.maxEra || 0) - f.era)); // los pueblos rezagados visten como en su era
    return e;
  };
  const hex = c => PX.rgbCss(c);
  function draw2(sim, ch) {
    const W = 40, H = 50;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const cul = sim.cultures[ch.culture];
    const r = new Rand(hashStr('p' + ch.id + ch.name));
    const cr = new Rand(hashStr('c' + (cul ? cul.family : 0)));
    const age = sim.age(ch), dead = ch.died != null;
    const f = sim.factions[ch.rulerOf >= 0 ? ch.rulerOf : ch.court >= 0 ? ch.court : ch.faction];
    const gov = f ? (ch.govAt || f.gov) : null;
    const style = cul ? cul.style : 'clasico';
    const era = ERA_AT(sim, ch, f);
    const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const sym = (x, y, c, w = 1, h = 1) => { px(x, y, c, w, h); px(W - x - w, y, c, w, h); };
    const fc = f ? f.color : [110, 90, 70];
    const role = (ch.role || '').toLowerCase();
    const ruler = ch.rulerOf >= 0 && ch.reignStart != null;
    const priest = gov === 'teocracia' && ruler || /sacerdot|profet|reformador|monje|santo/.test(role);
    const general = /general|almirante|caudillo|guerrer/.test(role) || (ruler && (gov === 'junta' || gov === 'orden')) || (ruler && ch.mar >= 13 && r.chance(0.3));
    const scholar = /sabi|invent|fil|poet|arqu|astr|médic|medic|escrit|pint|escult|músic|music|cientí/.test(role);
    const child = age < 14;
    const rank = PX.GOV[gov] ? PX.GOV[gov].rank : 0;
    const elected = ruler && !!(PX.GOV[gov] && PX.GOV[gov].elective) && gov !== 'teocracia' && gov !== 'virreinato';

    // fondo: degradado del color del reino con un halo detrás de la cabeza
    for (let y = 0; y < H; y++) { px(0, y, hex(PX.shade(fc, 0.5 - y / H * 0.22)), W, 1); }
    for (let y = 4; y < 40; y++) for (let x = 4; x < 36; x++) {
      const d = Math.hypot(x - 19.5, (y - 22) * 0.9);
      if (d < 15 && ((x + y) % 2 === 0 || d < 11)) px(x, y, hex(PX.shade(fc, 0.62 - d / 15 * 0.08)));
    }
    if (era >= 5 && era <= 6) for (let y = 5; y < H; y += 6) for (let x = 5 + (y % 12 ? 3 : 0); x < W; x += 6) px(x, y, hex(PX.shade(fc, 0.42)));

    // piel, pelo, ojos
    const skinI = Math.min(SKIN.length - 1, Math.max(0, cr.int(0, 7) + r.int(-1, 1)));
    const skinRGB = PX.hexRgb(SKIN[skinI]);
    const skin = SKIN[skinI], skinD = hex(PX.shade(skinRGB, 0.8)), skinDD = hex(PX.shade(skinRGB, 0.66)), skinL = hex(skinRGB.map(v => Math.min(255, v + 18)));
    let hairC = HAIR[Math.max(0, Math.min(7, cr.int(0, 5) + r.int(-1, 2)))];
    if (age >= 64) hairC = '#dcdcdc'; else if (age >= 50) hairC = r.chance(0.55) ? '#9a9692' : hairC;
    const hairRGB = PX.hexRgb(hairC), hair = hairC, hairD = hex(PX.shade(hairRGB, 0.65)), hairL = hex(hairRGB.map(v => Math.min(255, v + 34)));
    const eyeC = r.pick(cr.chance(0.6) ? ['#2a1c10', '#3a2414', '#2a1c10'] : ['#3a5a2a', '#2a4a7a', '#4a3020', '#5a6a7a']);
    const lip = hex(PX.shade(skinRGB, 0.72).map((v, i) => i === 0 ? Math.min(255, v + 40) : v));

    // geometría de la cara
    const HW = child ? 7 : 8, fy = child ? 15 : 11, fh = child ? 18 : 21, cx = 20;
    const hwAt = y => { const t = (y - fy) / fh; return Math.round(t < 0.15 ? HW * (0.72 + t * 1.85) : t < 0.6 ? HW : HW * (1 - (t - 0.6) * 1.1)); };
    const ey = fy + Math.round(fh * 0.42), my = ey + 8;

    // peinado
    const styles = ch.female ? ['largo', 'largo', 'moño', 'trenzas', 'recogido'] : ['corto', 'corto', 'corto', 'rizado', 'largo'];
    if (style === 'nordico') styles.push('trenzas'); if (style === 'oriental') styles.push(ch.female ? 'moño' : 'coleta');
    if (style === 'estepario') styles.push(ch.female ? 'trenzas' : 'coleta');
    if (era >= 7) { if (ch.female) styles.push('recogido', 'corto'); else styles.splice(0, styles.length, 'corto', 'corto', 'peinado'); }
    const hs = r.pick(styles);
    const bald = !ch.female && age > 44 && r.chance(0.35);

    // pelo de atrás (detrás de los hombros)
    if (hs === 'largo' && !bald) px(cx - HW - 2, fy + 2, hairD, HW * 2 + 4, fh + (ch.female ? 9 : 4));
    if (hs === 'trenzas') { for (let y = fy + 8; y < fy + fh + 12; y++) sym(cx - HW - 2, y, y % 3 ? hair : hairD, 2, 1); }

    // cuerpo
    const bodyTop = fy + fh + 4;
    let robeRGB = PX.shade(fc, 0.92);
    if (priest) robeRGB = [233, 226, 207]; else if (scholar && !ruler) robeRGB = [58, 48, 80];
    else if (era >= 8 && !general) robeRGB = r.chance(0.5) ? [44, 48, 58] : PX.shade(fc, 0.45);
    else if (era === 7 && !general) robeRGB = [38, 36, 46];
    else if (era <= 1) robeRGB = [122, 90, 58];
    const robe = hex(robeRGB), robeD = hex(PX.shade(robeRGB, 0.72)), robeL = hex(robeRGB.map(v => Math.min(255, v + 26)));
    for (let y = bodyTop; y < H; y++) {
      const hw = Math.min(17, 9 + (y - bodyTop) * 3);
      px(cx - hw, y, robe, hw * 2, 1); px(cx + hw - 3, y, robeD, 3, 1); px(cx - hw, y, robeL, 1, 1);
    }
    // cuello
    px(cx - 3, fy + fh - 3, skin, 6, bodyTop - fy - fh + 5); px(cx + 2, fy + fh - 3, skinD, 1, bodyTop - fy - fh + 5); px(cx - 3, fy + fh, skinD, 6, 1);
    const gold = '#f1c94b', goldD = '#a8801e';
    // ropa según la época
    if (general) {
      if (era >= 7) { // uniforme
        sym(cx - 17, bodyTop + 2, gold, 6, 2); for (let k = 0; k < 6; k += 2) sym(cx - 17 + k, bodyTop + 4, goldD, 1, 2);
        for (let k = 0; k < 4; k++) px(cx - 1, bodyTop + 2 + k * 2, gold, 2, 1);
        px(cx - 9, bodyTop + 4, '#c0392b', 2, 2); px(cx - 6, bodyTop + 4, '#3a6ac0', 2, 2); px(cx - 3 - 9, bodyTop + 4, gold, 2, 2);
      } else { // armadura
        for (let y = bodyTop; y < H; y++) { const hw = Math.min(17, 9 + (y - bodyTop) * 3); px(cx - hw + 1, y, y % 3 ? '#9aa0aa' : '#7a808a', hw * 2 - 2, 1); }
        sym(cx - 17, bodyTop + 1, '#c9ced6', 7, 3); sym(cx - 16, bodyTop + 1, '#eef2f6', 3, 1);
        px(cx - 1, bodyTop + 3, '#c9ced6', 2, H - bodyTop - 3);
        if (era >= 4) for (let y = bodyTop + 2; y < H; y++) sym(cx - 17, y, robe, 2, 1); // capa
      }
    } else if (priest) {
      sym(cx - 5, bodyTop, gold, 2, H - bodyTop); sym(cx - 5, bodyTop + 4, '#c0392b', 2, 1); sym(cx - 5, bodyTop + 9, '#c0392b', 2, 1);
      px(cx - 4, bodyTop - 1, '#d8d0bc', 8, 2);
    } else if (era >= 8) { // traje y corbata
      px(cx - 3, bodyTop, '#f4f2ee', 6, 5); px(cx - 2, bodyTop + 5, '#f4f2ee', 4, 2);
      const tie = hex(PX.shade(fc, 1.05)); px(cx - 1, bodyTop + 1, tie, 2, 1); px(cx - 1, bodyTop + 2, tie, 2, H - bodyTop - 2); px(cx - 2, bodyTop + 6, tie, 4, 3);
      for (let k = 0; k < 6; k++) { sym(cx - 4 - (k >> 1), bodyTop + k, robeD, 1, 1); }
      if (ch.female && r.chance(0.6)) { px(cx - 3, bodyTop, '#f4f2ee', 6, 3); px(cx - 4, bodyTop + 2, gold, 8, 1); px(cx - 1, bodyTop + 3, '#e8e8f0', 2, 2); } // collar de perlas
    } else if (era === 7) { // levita y corbatín
      px(cx - 3, bodyTop, '#f4efe2', 6, 7); px(cx - 3, bodyTop, '#ffffff', 6, 2); px(cx - 1, bodyTop + 2, '#d8d0bc', 2, 2);
      for (let k = 0; k < 8; k++) sym(cx - 4 - (k >> 1), bodyTop + k, robeL, 1, 1);
      if (ruler && !elected) { for (let k = 0; k < 11; k++) px(cx - 12 + k * 2, bodyTop + 2 + k, hex(PX.shade(fc, 1.1)), 3, 2); px(cx - 8, bodyTop + 5, gold, 3, 3); px(cx - 7, bodyTop + 6, '#c0392b'); }
    } else if (era === 6) { // jubón y gorguera
      px(cx - 1, bodyTop + 2, gold, 2, 1); px(cx - 1, bodyTop + 5, gold, 2, 1); px(cx - 1, bodyTop + 8, gold, 2, 1);
      for (let x = cx - 8; x < cx + 8; x++) { px(x, bodyTop - 1, x % 2 ? '#f4efe2' : '#cfc8b8', 1, 1); px(x, bodyTop, x % 2 ? '#cfc8b8' : '#f4efe2', 1, 1); }
      sym(cx - 17, bodyTop + 1, robeD, 4, 2);
    } else if (style === 'oriental' && era >= 2) { // túnica cruzada
      const lc = hex(PX.shade(fc, 1.35));
      for (let k = 0; k < 7; k++) { px(cx - 6 + k, bodyTop + k, lc, 2, 1); px(cx + 4 - k, bodyTop + k, lc, 2, 1); }
      px(cx - 12, bodyTop + 8, gold, 24, 2);
    } else if (era === 5 || (era === 4 && style === 'nordico')) { // manto con broche
      const mant = ruler && !elected ? '#7a1828' : robeD;
      for (let y = bodyTop; y < H; y++) { const hw = Math.min(17, 9 + (y - bodyTop) * 3); sym(cx - hw, y, mant, Math.max(2, Math.round(hw * 0.45)), 1); }
      sym(cx - 7, bodyTop + 2, gold, 2, 2);
    } else if (era >= 3) { // toga
      for (let k = 0; k < 12; k++) px(cx - 12 + k * 2, bodyTop + k, '#ece5d2', 4, 2);
      px(cx - 13, bodyTop + 1, gold, 2, 2);
    } else if (era >= 2) { // túnica con cuello en V
      for (let k = 0; k < 4; k++) px(cx - 3 + k, bodyTop + k, skin, 6 - k * 2, 1);
      px(cx - 13, bodyTop + 2, '#b87333', 2, 2);
    } else { // pieles
      for (let x = cx - 12; x < cx + 12; x++) { px(x, bodyTop, x % 2 ? '#a6835e' : '#8a6a46', 1, 2); if (r.chance(0.3)) px(x, bodyTop + 2, '#6e5236'); }
      for (let k = 0; k < 6; k++) px(cx - 11 + k * 4, bodyTop + 5 + (k % 2) * 3, '#5e4226');
      if (r.chance(0.6)) { px(cx - 1, bodyTop + 3, '#e8dcc0', 2, 3); } // colgante de hueso
    }
    if (style === 'estepario' && era <= 6 && !priest) for (let x = cx - 10; x < cx + 10; x++) px(x, bodyTop, x % 2 ? '#a6835e' : '#7a5a3a', 1, 2);
    if (ruler && !elected && !priest && era >= 5 && era <= 6) { // armiño
      for (let x = cx - 14; x < cx + 14; x++) px(x, bodyTop + 1, '#f4f2ee', 1, 3);
      for (let x = cx - 13; x < cx + 13; x += 4) px(x, bodyTop + 2, '#16100c');
    } else if (ruler && !priest && era <= 4 && era >= 2) { // collar de oro
      for (let k = -6; k <= 6; k++) px(cx + k, bodyTop + 2 + Math.round(k * k / 12), gold);
      px(cx - 1, bodyTop + 5, gold, 2, 2); px(cx - 1, bodyTop + 6, '#c0392b');
    } else if (elected && era >= 7) px(cx - 9, bodyTop + 3, gold, 2, 2); // insignia en la solapa

    // cara
    for (let y = fy; y < fy + fh; y++) {
      const hw = hwAt(y);
      px(cx - hw, y, skin, hw * 2, 1);
      px(cx + hw - 2, y, skinD, 2, 1);
      if (y < fy + fh * 0.62) px(cx - hw, y, skinL, 1, 1);
    }
    px(cx - hwAt(fy + fh - 1) + 1, fy + fh, skinD, hwAt(fy + fh - 1) * 2 - 2, 1);
    // orejas
    px(cx - HW - 1, ey, skin, 1, 4); px(cx + HW, ey, skinD, 1, 4); px(cx - HW - 1, ey + 1, skinD); 
    if (ch.female || r.chance(0.08)) { px(cx - HW - 1, ey + 4, gold); px(cx + HW, ey + 4, gold); } // pendientes
    // ojos
    const ex = cx - 6;
    const eyeW = child ? 2 : 3;
    sym(ex, ey, '#f4f0ea', eyeW, 2);
    sym(ex, ey - 1, skinDD, eyeW, 1);
    px(ex + 1, ey, eyeC, 1, 2); px(W - ex - eyeW + 1, ey, eyeC, 1, 2);
    px(ex + 1, ey, '#100a08'); px(W - ex - eyeW + 1, ey, '#100a08');
    if (ch.female) { sym(ex - 1, ey - 1, '#1a1010', 1, 1); }
    if (dead) sym(ex, ey, skinD, eyeW, 1); // párpados caídos en el recuerdo
    // cejas
    const mood = ch.traits.indexOf('cruel') >= 0 || ch.traits.indexOf('paranoico') >= 0 || false ? -1 : ch.traits.indexOf('carismatico') >= 0 || ch.traits.indexOf('compasivo') >= 0 ? 1 : 0;
    const brow = age >= 64 ? '#bcbcbc' : hairD;
    sym(ex - 1, ey - 3, brow, 4, 1);
    if (mood < 0) sym(ex + 2, ey - 2, brow, 1, 1); else if (mood > 0) sym(ex - 1, ey - 4, brow, 1, 1);
    // nariz
    px(cx, ey + 1, skinD, 1, 4); px(cx - 1, ey + 5, skinD); px(cx + 1, ey + 5, skinDD); px(cx - 1, ey + 3, skinL);
    if (r.chance(0.3) && !ch.female) px(cx - 1, ey + 4, skinD);
    // boca
    px(cx - 2, my, lip, 4, 1); px(cx - 2, my - 1, hex(PX.shade(PX.hexRgb(SKIN[skinI]), 0.6)), 4, 1);
    if (mood > 0) { px(cx - 3, my - 1, skinDD); px(cx + 2, my - 1, skinDD); }
    if (mood < 0) { px(cx - 3, my + 1, skinDD); px(cx + 2, my + 1, skinDD); }
    if (ch.female) px(cx - 2, my, '#b0403a', 4, 1);
    // mejillas, arrugas, cicatriz
    if (ch.female || age < 20) sym(ex - 1, ey + 4, 'rgba(220,90,90,0.35)', 2, 1);
    if (age > 48) { sym(ex, ey + 2, skinD, 2, 1); px(cx - 4, my - 2, skinD); px(cx + 3, my - 2, skinD); }
    if (age > 62) { px(cx - 3, fy + 3, skinD, 6, 1); px(cx - 2, fy + 5, skinD, 4, 1); sym(ex + 3, ey, skinD, 1, 1); }
    if ((general || ch.mar >= 13) && r.chance(0.45)) for (let k = 0; k < 5; k++) px(cx + 3 + (k >> 1), ey - 1 + k, '#a0524a');
    if (ch.traits.indexOf('enfermizo') >= 0) sym(ex, ey + 2, 'rgba(110,130,80,0.6)', 3, 1);

    // barba
    if (!ch.female && age >= 18 && !child) {
      const bp = { nordico: 0.85, oriental: 0.65, estepario: 0.6, solar: 0.35 }[style] || 0.5;
      const bChance = era >= 8 ? 0.15 : era === 7 ? 0.55 : bp;
      if (r.chance(bChance)) {
        const kind = era >= 7 ? r.pick(['bigote', 'bigote', 'patillas', 'completa']) : style === 'oriental' ? r.pick(['bigote', 'perilla', 'larga']) : r.pick(['completa', 'completa', 'larga', 'perilla', 'bigote']);
        if (kind === 'bigote' || kind === 'completa' || kind === 'larga' || kind === 'perilla') { px(cx - 3, my - 2, hair, 6, 1); px(cx - 3, my - 1, hairD, 1, 1); px(cx + 2, my - 1, hairD, 1, 1); }
        if (kind === 'patillas' || kind === 'completa' || kind === 'larga') for (let y = ey + 3; y < fy + fh; y++) { const hw = hwAt(y); sym(cx - hw, y, hair, 2, 1); }
        if (kind === 'completa' || kind === 'larga') {
          for (let y = my + 1; y < fy + fh; y++) { const hw = hwAt(y); px(cx - hw, y, hair, hw * 2, 1); px(cx + hw - 2, y, hairD, 2, 1); }
          const extra = kind === 'larga' ? (age > 50 ? 7 : 5) : 2;
          for (let k = 0; k < extra; k++) { const hw = Math.max(1, hwAt(fy + fh - 1) - k); px(cx - hw, fy + fh + k, hair, hw * 2, 1); if (k % 2) px(cx - 1, fy + fh + k, hairL); }
          px(cx - 2, my, lip, 4, 1);
        }
        if (kind === 'perilla') px(cx - 1, my + 2, hair, 3, age > 40 ? 5 : 3);
      }
    }

    // pelo de delante
    if (!bald) {
      const vol = hs === 'rizado' ? 2 : 1;
      for (let y = fy - 3; y <= fy + 2; y++) {
        const hw = hwAt(Math.max(fy, y)) + vol - (y < fy - 1 ? (fy - y) : 0);
        px(cx - hw, y, hair, hw * 2, 1);
        if (y === fy - 2) px(cx - hw + 2, y, hairL, Math.max(1, hw - 2), 1);
      }
      if (hs === 'rizado') for (let y = fy - 3; y <= fy + 2; y += 2) for (let x = cx - HW - 1 + (y & 1); x < cx + HW + 1; x += 3) px(x, y, hairL);
      // sienes
      sym(cx - HW - vol, fy, hair, 2, hs === 'corto' || hs === 'peinado' ? 5 : 3);
      if (hs === 'peinado') { px(cx - HW, fy + 2, hairD, 4, 1); px(cx - 3, fy - 2, hairL, 7, 1); } // raya al lado
      else if (r.chance(0.5)) px(cx - HW + 1, fy + 3, hair, r.int(3, 7), 1); // flequillo
      if (hs === 'largo') for (let y = fy; y < fy + fh + (ch.female ? 7 : 2); y++) sym(cx - HW - 2, y, y % 4 ? hair : hairL, 2, 1);
      if (hs === 'moño') { px(cx - 3, fy - 7, hair, 6, 4); px(cx - 2, fy - 8, hair, 4, 1); px(cx - 2, fy - 6, hairL, 2, 1); if (style === 'oriental') px(cx - 6, fy - 5, gold, 12, 1); }
      if (hs === 'recogido') { sym(cx - HW - 1, fy + 2, hair, 2, 5); px(cx + HW - 1, fy + 5, hair, 3, 4); }
      if (hs === 'coleta') { px(cx - 1, fy - 6, hair, 3, 3); px(cx, fy - 7, hairL); }
    } else {
      sym(cx - HW - 1, fy + 2, hair, 2, 6); px(cx - 3, fy, skinL, 4, 1);
    }

    // tocado según cargo, gobierno y época
    const top = fy - 3;
    if (priest) {
      if (style === 'oriental' || era >= 7) { px(cx - HW, top - 1, '#e9e2cf', HW * 2, 3); px(cx - 2, top, gold, 4, 1); }
      else {
        for (let k = 0; k < 9; k++) { const hw = Math.max(2, 6 - (k > 5 ? (k - 5) * 2 : 0)); px(cx - hw, top - k, '#efe9db', hw * 2, 1); }
        px(cx - 1, top - 9, gold, 2, 10); px(cx - 6, top, gold, 12, 1); px(cx - 3, top - 4, gold, 6, 1);
      }
    } else if (general) {
      if (era >= 7) { // gorra de plato
        const cap = hex(PX.shade(fc, 0.55));
        px(cx - HW - 1, top - 3, cap, HW * 2 + 2, 4); px(cx - HW - 2, top - 4, cap, HW * 2 + 4, 2); px(cx - HW, top + 1, '#16100c', HW * 2, 2); px(cx - 2, top - 2, gold, 4, 2);
      } else { // yelmo con penacho
        for (let y = top - 4; y <= top + 2; y++) { const hw = HW + 1 - Math.max(0, top - 1 - y); px(cx - hw, y, '#9aa0aa', hw * 2, 1); px(cx - hw + 1, y, '#c9ced6', 2, 1); }
        sym(cx - HW - 1, top + 3, '#9aa0aa', 2, 6);
        if (era <= 4) px(cx - 1, top + 3, '#9aa0aa', 2, 6); // nasal
        for (let k = 0; k < 6; k++) px(cx - 1 - (k >> 1), top - 5 - k, f ? f.css : '#c33', 3, 1);
      }
    } else if (ruler) {
      if (elected) {
        if (era <= 5 && gov === 'mercante') { px(cx - HW - 1, top - 4, '#b02a2a', HW * 2 + 2, 5); px(cx + HW - 3, top - 7, '#b02a2a', 4, 3); px(cx - HW - 1, top, gold, HW * 2 + 2, 1); }
        else if (era <= 5) for (let k = 0; k < HW * 2 + 2; k += 2) { px(cx - HW - 1 + k, top + 1 - (k % 4 ? 0 : 1), '#4f8a3a', 2, 2); px(cx - HW - 1 + k, top + 2, '#2f6a2a'); }
      } else if (style === 'estepario' || gov === 'horda') { px(cx - HW - 2, top - 3, '#a6835e', HW * 2 + 4, 5); for (let x = cx - HW - 2; x < cx + HW + 2; x += 2) px(x, top + 1, '#7a5a3a'); px(cx - HW, top - 6, hex(PX.shade(fc, 0.9)), HW * 2, 3); px(cx - 1, top - 8, gold, 2, 2); }
      else if (style === 'oriental' && rank >= 2) { px(cx - HW - 1, top - 5, '#16100c', HW * 2 + 2, 6); px(cx - HW - 5, top - 5, '#16100c', HW * 2 + 10, 1); for (let k = 0; k < 5; k++) sym(cx - HW - 4 + k * 2, top - 4, '#c9a23a', 1, 2 + (k & 1)); px(cx - 1, top - 3, '#c04ad0', 2, 2); }
      else if (rank <= 1) { for (let k = 0; k < 7; k++) px(cx - 7 + k * 2, top - 3 - (k % 2) * 3 - (k === 3 ? 2 : 0), k % 2 ? '#e0562a' : '#f1c94b', 2, 5 + (k % 2) * 3); px(cx - HW - 1, top + 1, '#8a5a2a', HW * 2 + 2, 2); for (let x = cx - HW; x < cx + HW; x += 3) px(x, top + 1, '#e8dcc0'); }
      else {
        const h = rank >= 4 ? 6 : rank >= 3 ? 5 : 3;
        px(cx - HW - 1, top - 1, gold, HW * 2 + 2, 3); px(cx - HW - 1, top + 1, goldD, HW * 2 + 2, 1);
        for (let k = 0; k <= 6; k++) { const x = cx - HW - 1 + Math.round(k * (HW * 2 + 1) / 6); px(x, top - h, gold, 1, h); px(x, top - h - 1, k % 2 ? '#e8e8f0' : gold); }
        px(cx - 1, top, '#c0392b', 2, 1); px(cx - 6, top, '#3a6ac0'); px(cx + 5, top, '#3a8a4a');
        if (rank >= 4) { for (let k = -4; k <= 4; k++) px(cx + k, top - h - 1 - (4 - Math.abs(k)) / 2 | 0, gold); px(cx - 1, top - h - 5, gold, 2, 3); px(cx - 2, top - h - 4, gold, 4, 1); }
        if (era >= 7) { px(cx - HW - 1, top - h - 1, hex(PX.shade(fc, 0.6)), 0, 0); }
      }
    } else if (scholar) {
      if (era >= 6) { px(cx - HW - 1, top - 1, '#2a2438', HW * 2 + 2, 3); px(cx - HW - 3, top - 2, '#2a2438', HW * 2 + 6, 1); px(cx + HW, top - 1, gold, 1, 5); }
      else { px(cx - HW - 1, top - 2, '#4a3a6a', HW * 2 + 2, 4); px(cx - HW, top - 4, '#4a3a6a', HW * 2, 2); }
    } else if (era >= 7 && !ch.female && r.chance(0.2)) { // sombrero de copa / bombín
      px(cx - HW - 3, top + 1, '#16100c', HW * 2 + 6, 1); px(cx - HW, top - 6, '#16100c', HW * 2, 7); px(cx - HW, top - 1, '#4a3030', HW * 2, 1);
    } else if (ch.female && ch.house >= 0 && r.chance(0.45)) { px(cx - HW, top + 1, gold, HW * 2, 1); px(cx - 1, top, '#c0392b', 2, 1); px(cx - 1, top - 1, gold, 2, 1); }

    // marco: oro para los soberanos, plata para los célebres, madera para los demás
    const famous = (ch.fame || 0) >= 20 || (ch.legend && ch.legend.length) || ch.fig;
    const fr = ruler ? ['#f1c94b', '#a8801e'] : famous ? ['#d8dde6', '#7a808a'] : ['#8a5a3a', '#4a2e1c'];
    px(0, 0, '#16100c', W, 1); px(0, H - 1, '#16100c', W, 1); px(0, 0, '#16100c', 1, H); px(W - 1, 0, '#16100c', 1, H);
    px(1, 1, fr[0], W - 2, 1); px(1, 1, fr[0], 1, H - 2); px(1, H - 2, fr[1], W - 2, 1); px(W - 2, 1, fr[1], 1, H - 2);
    px(2, 2, 'rgba(0,0,0,0.35)', W - 4, 1); px(2, 2, 'rgba(0,0,0,0.35)', 1, H - 4);
    for (const [x, y] of [[1, 1], [W - 4, 1], [1, H - 4], [W - 4, H - 4]]) { px(x, y, fr[0], 3, 3); px(x + 1, y + 1, fr[1]); }
    if (ch.legend && ch.legend.length) { px(W - 7, 4, gold, 3, 1); px(W - 6, 3, gold, 1, 3); px(W - 6, 4, '#fff8d0'); }
    if (dead) {
      const im = g.getImageData(0, 0, W, H), d = im.data;
      for (let i = 0; i < d.length; i += 4) { const l = d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; d[i] = Math.min(255, l * 1.02 + 6); d[i + 1] = l * 0.9 + 2; d[i + 2] = l * 0.72; }
      g.putImageData(im, 0, 0);
    }
    return cv.toDataURL();
  }

  PX.portraitURL = function (sim, ch, hi, soft) {
    const ab = Math.min(5, Math.floor(sim.age(ch) / 14));
    const key = (hi ? 'H' : 'L') + ch.id + '|' + (ch.died != null ? 'd' : 'a') + ab + '|' + (ch.rulerOf >= 0 && ch.reignStart != null ? ch.govAt || 'r' : '') + '|' + (hi ? (sim.eraFirstY || []).filter(y => y != null && y <= sim.year).length + (ch.legend ? ch.legend.length : 0) * 10 : '');
    let u = cache.get(key);
    if (!u) {
      // a velocidad alta los personajes cambian tan deprisa que el panel pedía decenas de retratos nuevos
      // por refresco (≈2,5 ms cada uno): se dibujan unos pocos cada momento y, mientras, se usa el último
      const now = performance.now(); if (now - pWin > 250) { pWin = now; pN = 0; }
      if (soft && globalThis.GAME && GAME.speed >= 20) {
        const prev = lastOf.get((hi ? 'H' : 'L') + ch.id);
        if (prev) { later(sim, ch, hi, key); return prev; } // ya tenía cara: la nueva (más vieja, coronada…) llega luego
        if (pN >= 3) { later(sim, ch, hi, key); return blank(); }
      }
      pN++;
      u = hi ? draw2(sim, ch) : draw(sim, ch); if (cache.size > 3000) cache.clear(); cache.set(key, u);
    }
    if (lastOf.size > 4000) lastOf.clear(); lastOf.set((hi ? 'H' : 'L') + ch.id, u);
    return u;
  };
  let pWin = 0, pN = 0;
  // los retratos aplazados se dibujan en los ratos libres del navegador: en el próximo refresco ya están
  const queue = new Map(); let idleOn = false;
  const idle = globalThis.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 60));
  function later(sim, ch, hi, key) {
    if (queue.has(key) || queue.size > 120) return;
    queue.set(key, { sim, ch, hi });
    if (!idleOn) { idleOn = true; idle(work); }
  }
  // el bucle principal también reparte este trabajo en los cuadros que van sobrados
  PX.portraitWork = function (ms) { if (queue.size) work({ timeRemaining: (t0 => () => ms - (performance.now() - t0) + 4)(performance.now()) }, true); };
  function work(dl, direct) {
    for (const [key, q] of queue) {
      if (dl.timeRemaining() < 4) break;
      queue.delete(key);
      if (!cache.has(key)) { const u = q.hi ? draw2(q.sim, q.ch) : draw(q.sim, q.ch); cache.set(key, u); lastOf.set((q.hi ? 'H' : 'L') + q.ch.id, u); }
    }
    if (direct) return;
    if (queue.size) idle(work); else idleOn = false;
  }
  const lastOf = new Map();
  // silueta genérica para una cara que aún no se ha pintado (se sustituye en el próximo refresco)
  let blankURL = null;
  const blank = () => {
    if (blankURL) return blankURL;
    const W = 20, H = 24, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'); const px = (x, y, c, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    px(0, 0, '#16100c', W, H); px(1, 1, '#3a2e24', W - 2, H - 2); px(2, 2, '#241c16', W - 4, H - 4);
    px(7, 6, '#4a3e34', 6, 7); px(8, 5, '#4a3e34', 4, 1); px(4, 15, '#4a3e34', 12, 7); px(6, 14, '#4a3e34', 8, 1);
    return (blankURL = cv.toDataURL());
  };
  PX.portraitHTML = (sim, ch, size) => `<img class="portrait${size ? ' ' + size : ''}" src="${PX.portraitURL(sim, ch, size && size !== 'sm', size !== 'big')}" alt="">`;
  PX.clearPortraits = () => cache.clear();
})();
