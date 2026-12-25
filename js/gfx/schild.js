/* Schildhülle der Gegner (Regeln: js/game/schild.js): eckiger Ring in Schildfarbe, Treffer leuchten an der Stelle auf, bei wenig Vorrat
   wird der Ring lückenhaft. zart (0 bis 1) am Schild macht ihn dünner und blasser, damit eine kleine Gestalt darunter erkennbar bleibt. Nur Linien und eine schwache Fläche, keine Verläufe. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2, N = 16;
  gfx.drawSchilde = function (c, S) {
    for (const e of S.enemies) {
      if (!(e.sch > 0) || e.dead || e.y < -140) continue;
      const D = e.schD, k = e.sch / e.schMax, auf = Math.min(1, (S.t - e.schAuf) / 0.4), r = SP.game.sys.schildR(e) * (0.7 + 0.3 * auf), dreh = S.t * 0.25, zart = D.zart || 1;
      const px = function (i) { return e.x + Math.cos(dreh + i / N * TAU) * r; }, py = function (i) { return e.y + Math.sin(dreh + i / N * TAU) * r; };
      c.globalCompositeOperation = 'source-over'; c.lineJoin = c.lineCap = 'round'; c.strokeStyle = c.fillStyle = D.farbe;
      c.beginPath(); for (let i = 0; i < N; i++) if (i) c.lineTo(px(i), py(i)); else c.moveTo(px(0), py(0));
      c.closePath(); c.globalAlpha = 0.09 * auf * zart; c.fill();
      c.globalAlpha = (0.45 + 0.4 * k) * auf * zart; c.lineWidth = (1.4 + 1.6 * k) * zart; c.beginPath();
      for (let i = 0; i < N; i++) { if (k < 0.45 && (i * 7) % N < N * (0.45 - k)) continue; c.moveTo(px(i), py(i)); c.lineTo(px(i + 1), py(i + 1)); }
      c.stroke();
      for (const q of e.schTreff) {
        const a = (S.t - q.t) / 0.3; if (a < 0 || a >= 1) continue;
        const b = Math.min(1.2, 12 / r + 0.25) * (0.6 + 0.6 * a);
        c.globalAlpha = 0.95 * (1 - a); c.lineWidth = 5 * (1 - a) + 1.5; c.beginPath(); c.arc(e.x, e.y, r, q.a - b, q.a + b); c.stroke();
        if (q.s) { c.lineWidth = 2; c.beginPath(); c.moveTo(e.x + Math.cos(q.a) * (r + 9), e.y + Math.sin(q.a) * (r + 9)); c.lineTo(e.x + Math.cos(q.a) * r * 0.45, e.y + Math.sin(q.a) * r * 0.45); c.stroke(); }   // durchdrungen
      }
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  };
})();
