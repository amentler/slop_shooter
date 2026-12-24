/* Einflüge ankündigen (Regeln: js/game/einfluege.js): Winkel am Rand, an der Stelle, an der gleich eine Gruppe hereinkommt. Die Bahnen
   von hinten zeichnet js/gfx/umfeld-end.js. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W;
  gfx.TER.einflug = function (c, b, t) {
    if (!b.liste || !b.warn || b.t > b.warn + 0.3) return;
    const a = Math.min(1, b.t / 0.12) * (b.t > b.warn ? 1 - (b.t - b.warn) / 0.3 : 1), auf = b.d.bahn === 'aufstieg' ? -1.2 : b.d.bahn === 'schraeg' ? 0.44 : 0;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of [1, -1]) {
      const q = b.liste.filter(function (m) { return m.s === s; })[0]; if (!q) continue;
      c.save(); c.translate(s > 0 ? 0 : W, q.y); c.scale(s, 1); c.rotate(auf);
      c.globalAlpha = 0.28 * a; c.fillStyle = '#ffb35a'; c.beginPath(); c.moveTo(-6, -26); c.lineTo(20, 0); c.lineTo(-6, 26); c.closePath(); c.fill();
      for (let i = 0; i < 3; i++) { const u = (t * 2.2 + i / 3) % 1, x = 8 + u * 34; c.globalAlpha = (1 - u) * a; c.strokeStyle = i % 2 ? '#ffd9a8' : '#ffb35a'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x - 7, -11); c.lineTo(x + 3, 0); c.lineTo(x - 7, 11); c.stroke(); }
      c.restore();
    }
    c.lineCap = 'butt'; c.lineJoin = 'miter'; c.globalAlpha = 1;
  };
})();
