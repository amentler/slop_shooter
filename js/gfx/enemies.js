/* Gegner und Bosse zeichnen: Grundkörper, Zusatzzeichnung je Typ (Schilde, Ankündigungen, Ziellinien, Warnbahnen der
   Bosse), Brand- und Strahlzustand über dem Körper. */
(function () {
  'use strict';
  const SP = window.SP, FX = SP.fx, gfx = SP.gfx, V = gfx.view, TAU = Math.PI * 2;
  const SHAPES = gfx.SHAPES, poly = gfx.poly, neon = gfx.neon;

  /* Zusatzzeichnung je Typ (nach der Grundform): Schilde, Ankündigungen, Ziellinien. enemyDraw[typ](c, e, farbe, t). */
  function shieldArc(c, x, y, r, t, hit) {
    c.strokeStyle = hit ? '#ffffff' : '#bfe6ff'; c.lineWidth = hit ? 3.5 : 2.2; c.globalAlpha = 0.9;
    c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
    c.globalAlpha = 0.5; c.lineWidth = 1.2; c.setLineDash([6, 7]); c.lineDashOffset = -t * 30;
    c.beginPath(); c.arc(x, y, r + 5, 0, TAU); c.stroke(); c.setLineDash([]);
    c.globalAlpha = 0.1; c.fillStyle = '#bfe6ff'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); c.globalAlpha = 1;
  }
  const enemyDraw = {
    minenleger: function (c, e, col) { c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y - 9, 4, 0, TAU); c.stroke(); },
    mine: function (c, e, col, t) {
      const left = e.def.fuse - e.t, hot = left < 1.1;
      c.fillStyle = hot && (t * 12 | 0) % 2 ? '#ffffff' : col; c.beginPath(); c.arc(e.x, e.y, hot ? 3.5 : 2.5, 0, TAU); c.fill();
      if (hot) { c.globalAlpha = 0.7; c.strokeStyle = '#ffffff'; c.lineWidth = 1.2; c.beginPath(); c.arc(e.x, e.y, 10 + 14 * Math.max(0, left / 1.1), 0, TAU); c.stroke(); c.globalAlpha = 1; }
    },
    bollwerk: function (c, e, col, t) {
      if (e.block) shieldArc(c, e.x, e.y, e.r + 7, t, e.blockT > t);
      else { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(e.x, e.y, 3.5, 0, TAU); c.fill(); }
    },
    spalter: function (c, e, col) { c.strokeStyle = col; c.lineWidth = 1.2; c.globalAlpha = 0.7; c.beginPath(); c.moveTo(e.x, e.y - 14); c.lineTo(e.x, e.y + 18); c.stroke(); c.globalAlpha = 1; },
    brutschiff: function (c, e, col) {
      for (let s = -1; s <= 1; s += 2) {
        c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x + s * 14, e.y + 4, 5, 0, TAU); c.stroke();
        if (e.open > 0) { c.globalAlpha = e.open; c.fillStyle = '#ffffff'; c.fill(); c.globalAlpha = 1; }
      }
    },
    stachel: function (c, e, col) {
      if (e.mode || !e.aimT) return;
      const lock = e.aimT >= 1.0;
      c.strokeStyle = lock ? '#ffffff' : col; c.lineWidth = lock ? 2 : 1; c.globalAlpha = lock ? 0.9 : 0.25 + 0.4 * e.aimT;
      if (!lock) c.setLineDash([5, 8]);
      c.beginPath(); c.moveTo(e.x, e.y + 20); c.lineTo(e.x, V.H); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
    },
    matriarchin: function (c, e, col, t) { if (e.block) shieldArc(c, e.x, e.y, e.r + 30, t, e.blockT > t); },
    erebos: function (c, e, col, t) {
      const l = e.las;
      if (!l) return;
      const hot = l.t >= SP.game.LANCE.warn, k = Math.min(1, l.t / SP.game.LANCE.warn), h = SP.game.LANCE.half;
      for (const x of l.xs) {
        if (hot) {
          c.globalAlpha = 0.5; c.fillStyle = e.def.color; c.fillRect(x - h, 0, h * 2, V.H);
          c.globalAlpha = 0.9; c.fillStyle = '#ffffff'; c.fillRect(x - h * 0.45, 0, h * 0.9, V.H);
        } else {
          const w = h * (2.2 - 1.2 * k);   // Randlinien laufen auf die Strahlbreite zusammen
          c.globalAlpha = 0.06 + 0.14 * k; c.fillStyle = e.def.color; c.fillRect(x - h, 0, h * 2, V.H);
          c.globalAlpha = 0.45 + 0.4 * Math.abs(Math.sin(t * 14)); c.strokeStyle = e.def.color; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(x - w, 0); c.lineTo(x - w, V.H); c.moveTo(x + w, 0); c.lineTo(x + w, V.H); c.stroke();
        }
      }
      c.globalAlpha = 1;
    }
  };
  /* Brand- und Strahlzustand über dem Körper: legt den Umriss als Pfad an, FX.body zeichnet Verkohlung und Kantenglühen. */
  function fxBody(c, e) {
    const S = SP.game.S;
    if (!(e.burnT > 0) && !(e.charEnd > S.t) && !(e.beamEnd > S.t)) return;
    if (e.def.solid) { c.beginPath(); c.arc(e.x, e.y, e.r, 0, TAU); } else poly(c, SHAPES[e.type], e.x, e.y, 1, e.rot);
    FX.body(c, e, S.t);
  }

  gfx.drawEnemies = function (c, t) {
    const S = SP.game.S;
    for (const e of S.enemies) {
      const col = e.flash > 0 ? '#ffffff' : e.def.color;
      if (e.burnT > 0) FX.heat(c, e, t);
      if (e.def.solid) { gfx.drawSolid(c, e, col); continue; }
      poly(c, SHAPES[e.type], e.x, e.y, 1, e.rot);
      neon(c, col, e.boss ? 2.6 : 2, e.flash > 0 ? 0.5 : 0.18);
      if (e.boss) {
        const pr = 9 + Math.sin(e.t * 4) * 2;
        c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); c.arc(e.x, e.y, pr, 0, TAU); c.stroke();
        c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y, pr + 8, e.t * 2, e.t * 2 + 4); c.stroke();
      } else if (e.type === 'schuetze' || e.type === 'panzer') {
        c.strokeStyle = col; c.lineWidth = 1.5; c.beginPath(); c.arc(e.x, e.y, e.r * 0.4, 0, TAU); c.stroke();
      }
      if (enemyDraw[e.type]) enemyDraw[e.type](c, e, col, t);
      fxBody(c, e);
    }
  };
  gfx.fxBody = fxBody;
})();
