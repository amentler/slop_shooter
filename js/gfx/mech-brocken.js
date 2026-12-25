/* Brocken zeichnen, die ins Loch stürzen (Regeln: js/game/mech-brocken.js): erst die gestrichelte Bahn mit laufenden Pfeilen, dann ein Fels, der auf dem Weg ins Loch schrumpft. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, M = SP.BROCKEN, STRICH = [10, 9], VOLL = [];
  const P = [0, -1, 0.72, -0.7, 1, 0.05, 0.62, 0.78, -0.1, 0.98, -0.8, 0.6, -0.95, -0.2, -0.55, -0.82];
  gfx.TER.brocken = function (c, b, t) {
    const ort = SP.game.sys.brockenOrt;
    for (const q of b.l) {
      if (q.t < q.vor) {
        const k = q.t / q.vor; c.strokeStyle = '#ffb08a'; c.lineWidth = 3; c.globalAlpha = 0.3 + 0.45 * k; c.setLineDash(STRICH); c.lineDashOffset = -t * 60; c.beginPath();
        for (let u = 0; u <= 1.001; u += 0.05) { const o = ort(q, u); if (u) c.lineTo(o[0], o[1]); else c.moveTo(o[0], o[1]); }
        c.stroke(); c.setLineDash(VOLL); c.lineDashOffset = 0; c.globalAlpha = 1; art.glow(c, q.m[0], q.m[1], 16 + 10 * k, '#ff8a5a', 0.35 + 0.3 * k); continue;
      }
      if (q.x < -90) continue; const r = Math.max(2, M.r * q.k);
      art.glow(c, q.x, q.y, r * 1.7, '#ff7a4a', 0.5); c.save(); c.translate(q.x, q.y); c.rotate(q.dreh); c.scale(r, r); c.fillStyle = '#5a4038'; c.strokeStyle = '#ffb08a'; c.lineWidth = 2.4 / r; c.beginPath();
      for (let i = 0; i < P.length; i += 2) if (i) c.lineTo(P[i], P[i + 1]); else c.moveTo(P[i], P[i + 1]);
      c.closePath(); c.fill(); c.stroke(); c.fillStyle = 'rgba(255,208,170,.28)'; c.beginPath(); c.moveTo(0, -1); c.lineTo(0.72, -0.7); c.lineTo(0.1, -0.1); c.lineTo(-0.55, -0.82); c.closePath(); c.fill(); c.restore();
    }
  };
})();
