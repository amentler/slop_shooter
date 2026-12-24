/* Korona des Erebos zeichnen (Regeln: js/game/korona.js), in den Grundmaßen des Bosses: Flammenzungen um die Schildhülle, die beim
   Aufbau herauswachsen und mit dem Vorrat kürzer werden; angeschlagen glüht der aufgerissene Kern. Nur Flächen und Linien. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2, N = 18;
  function zungen(c, r, lang, breit, t, dreh) {
    c.beginPath();
    for (let i = 0; i < N; i++) {
      const a = i / N * TAU + dreh, h = r + lang * (0.55 + 0.45 * Math.sin(t * 3.1 + i * 2.4)), b = breit * TAU / N, s = a + 0.1 * Math.sin(t * 2 + i);
      c.moveTo(Math.cos(a - b) * r, Math.sin(a - b) * r);
      c.quadraticCurveTo(Math.cos(a - b * 0.3) * (r + lang * 0.4), Math.sin(a - b * 0.3) * (r + lang * 0.4), Math.cos(s + 0.05) * h, Math.sin(s + 0.05) * h);
      c.quadraticCurveTo(Math.cos(a + b * 0.5) * (r + lang * 0.4), Math.sin(a + b * 0.5) * (r + lang * 0.4), Math.cos(a + b) * r, Math.sin(a + b) * r);
    }
    c.fill();
  }
  gfx.korona = function (c, e, t) {   // hinter den Ringen
    if (!(e.sch > 0) || !e.schD) return;
    const S = SP.game.S, auf = Math.min(1, Math.max(0, S.t - e.schAuf) / 0.7), k = e.sch / e.schMax, r = SP.game.sys.schildR(e) / e.z, l = (10 + 16 * k) * auf;
    c.globalAlpha = 0.2 + 0.12 * k; c.fillStyle = '#ff7a2e'; zungen(c, r - 1, l * 1.3, 0.62, t, t * 0.12);
    c.globalAlpha = 0.3 + 0.2 * k; c.fillStyle = e.schD.farbe; zungen(c, r - 1, l * 0.75, 0.45, t * 1.3 + 2, -t * 0.17);
    c.globalAlpha = 1;
  };
  gfx.koronaWund = function (c, e, t) {   // über dem Kern: Risse und Glut, verblassend mit der Zeit
    const S = SP.game.S, w = e.wund; if (!w || S.t >= w.bis) return;
    const k = Math.min(1, (w.bis - S.t) / 0.8), p = 0.7 + 0.3 * Math.sin(t * 11);
    SP.fx.glow(c, 0, 0, 30 * p, '#ffb04d', 0.75 * k);
    c.strokeStyle = '#fff1c8'; c.lineWidth = 2.4; c.lineCap = 'round'; c.globalAlpha = k * p; c.beginPath();
    for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3, q = a + (i % 2 ? 0.35 : -0.35); c.moveTo(Math.cos(a) * 6, Math.sin(a) * 6); c.lineTo(Math.cos(q) * 14, Math.sin(q) * 14); c.lineTo(Math.cos(a) * 25, Math.sin(a) * 25); }
    c.stroke(); c.lineCap = 'butt'; c.globalAlpha = 1;
  };
})();
