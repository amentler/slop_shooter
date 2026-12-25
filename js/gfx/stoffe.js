/* Brandflecken, Eiskristalle, Drähte und Prismen zeichnen (S.felder, js/game/stoffe.js) und die Spur, die jeder Stoff hinter einem Schuss herzieht.
   Alles liegt unter den Gegnern, halb durchsichtig: Ansagen und Gegnergeschosse kommen später und bleiben frei. Nur Linien, Flächen und
   Leuchtscheiben (Stift, ARCHITEKTUR.md 2.12), kein Verlauf je Bild. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, Q = SP.STOFF, TAU = Math.PI * 2;
  const ZEICHNE = {
    flamme: function (c, f, t, k) {
      const a = Math.min(1, (t - f.t0) * 8) * Math.min(1, k * 2.4), r = f.r;
      SP.fx.glow(c, f.x, f.y, r * 1.35, '#ff3c0a', 0.42 * a);
      for (let l = 0; l < 2; l++) {   // Zungen: hinten dunkel und breit, vorn hell und schmal
        c.fillStyle = l ? '#ffab4a' : '#ff5a14'; c.globalAlpha = (l ? 0.6 : 0.5) * a; c.beginPath();
        for (let i = 0; i < 7; i++) {
          const u = Math.sin(i * 2.39 + f.ph), v = Math.cos(i * 4.1 + f.ph), x = f.x + u * r * 0.72, y = f.y + v * r * 0.42, h = r * (0.5 + 0.25 * Math.sin(t * 13 + i * 2.1 + f.ph)) * (l ? 0.55 : 1), b = r * (l ? 0.09 : 0.17), s = 2 * Math.sin(t * 9 + i);
          c.moveTo(x - b, y); c.lineTo(x + s, y - h); c.lineTo(x + b, y); c.lineTo(x, y + b * 0.8); c.closePath();
        }
        c.fill();
      }
    },
    eis: function (c, f, t, k) {
      const auf = Math.min(1, (t - f.t0) * 7), eng = k < 0.3 ? 1 + 0.16 * Math.sin(t * 46) : 1, r = 13 * auf * eng;   // zittert, bevor er zerspringt
      SP.fx.glow(c, f.x, f.y, r * 1.9, '#2fb8ff', 0.4 * auf);
      c.beginPath();
      for (let i = 0; i < 6; i++) { const a = f.a + i * TAU / 6, b = a + TAU / 12; c.lineTo(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r); c.lineTo(f.x + Math.cos(b) * r * 0.42, f.y + Math.sin(b) * r * 0.42); }
      c.closePath(); c.globalAlpha = 0.75; c.fillStyle = '#58ccff'; c.fill(); c.globalAlpha = 0.95; c.strokeStyle = '#e8fcff'; c.lineWidth = 1.4; c.stroke();
    },
    blitz: function (c, f, t, k) {
      const dx = f.x2 - f.x, dy = f.y2 - f.y, l = Math.sqrt(dx * dx + dy * dy) || 1, n = Math.max(3, Math.min(12, l / 16 | 0)), ux = -dy / l, uy = dx / l, j = t * 22 | 0, a = Math.min(1, k * 3);
      c.beginPath(); c.moveTo(f.x, f.y);
      for (let i = 1; i < n; i++) { const o = (i % 2 ? 1 : -1) * (3 + 6 * Math.abs(Math.sin(i * 2.7 + j * 1.9 + f.ph))), q = i / n; c.lineTo(f.x + dx * q + ux * o, f.y + dy * q + uy * o); }
      c.lineTo(f.x2, f.y2);
      c.strokeStyle = '#8a3cff'; c.globalAlpha = 0.5 * a; c.lineWidth = 6; c.stroke(); c.strokeStyle = '#efe0ff'; c.globalAlpha = 0.95 * a; c.lineWidth = 1.7; c.stroke();
      SP.fx.glow(c, f.x, f.y, 13, '#a45cff', 0.6 * a); SP.fx.glow(c, f.x2, f.y2, 13, '#a45cff', 0.6 * a);
    },
    licht: function (c, f, t, k) {
      const P = Q.licht, los = Math.min(1, (1 - k) * 3.2);
      for (let i = 0; i < P.n; i++) {
        const a = f.a + (i - (P.n - 1) / 2) * P.winkel, x = Math.cos(a), y = Math.sin(a), L = f.lang * los, b = 6.5 * k + 1;
        c.beginPath(); c.moveTo(f.x - y * b * 0.3, f.y + x * b * 0.3); c.lineTo(f.x + x * L - y * b, f.y + y * L + x * b); c.lineTo(f.x + x * L + y * b, f.y + y * L - x * b); c.lineTo(f.x + y * b * 0.3, f.y - x * b * 0.3); c.closePath();
        c.fillStyle = Q.prisma[i % 3]; c.globalAlpha = 0.6 * k; c.fill();
      }
      SP.fx.glow(c, f.x, f.y, 26 * (0.6 + 0.4 * k), '#ffffff', 0.75 * k);
      c.strokeStyle = '#ffffff'; c.globalAlpha = 0.9 * k; c.lineWidth = 1.6; c.beginPath();
      for (let i = 0; i < 4; i++) { const a = i * TAU / 8 + 0.2, s = (i % 2 ? 12 : 22) * (0.5 + 0.5 * los); c.moveTo(f.x - Math.cos(a) * s, f.y - Math.sin(a) * s); c.lineTo(f.x + Math.cos(a) * s, f.y + Math.sin(a) * s); }
      c.stroke();
    }
  };
  gfx.drawFelder = function (c, S, t) {
    const l = S.felder; if (!l || !l.length) return;
    c.globalCompositeOperation = 'source-over'; c.lineCap = c.lineJoin = 'round';
    for (const f of l) { const k = (f.t1 - t) / (f.t1 - f.t0); if (k > 0) ZEICHNE[f.k](c, f, t, Math.min(1, k)); }
    c.globalAlpha = 1; c.lineCap = 'butt'; c.lineJoin = 'miter';
  };
})();
