/* Einflüge ankündigen (Regeln: js/game/einfluege.js): Winkel am Rand, an der Stelle, an der gleich eine Gruppe hereinkommt. Die Bahnen
   von hinten zeichnet js/gfx/umfeld-end.js. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W;
  function winkel(c, x) { c.beginPath(); c.moveTo(x - 7, -11); c.lineTo(x + 3, 0); c.lineTo(x - 7, 11); c.stroke(); }
  /* Ruft render.js über allen Effekten auf, die Pfeile mit dunklem Saum: am Rand liegt oft das eigene Feuer. */
  gfx.drawEinfluege = function (c, S, t) {
    if (!S.ter) return; const op = c.globalCompositeOperation; c.globalCompositeOperation = 'source-over';
    for (const b of S.ter) if (b.kind === 'einflug') gfx.TER.einflug(c, b, t);
    c.globalCompositeOperation = op; c.lineCap = 'round';
  };
  gfx.TER.einflug = function (c, b, t) {
    if (!b.liste || !b.warn || b.t > b.warn + 0.3) return;
    const a = Math.min(1, b.t / 0.12) * (b.t > b.warn ? 1 - (b.t - b.warn) / 0.3 : 1), auf = b.d.bahn === 'aufstieg' ? -1.2 : b.d.bahn === 'schraeg' ? 0.44 : 0;
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (const s of [1, -1]) {
      const q = b.liste.filter(function (m) { return m.s === s; })[0]; if (!q) continue;
      c.save(); c.translate(s > 0 ? 0 : W, q.y); c.scale(s, 1); c.rotate(auf);
      c.beginPath(); c.moveTo(-6, -30); c.lineTo(24, 0); c.lineTo(-6, 30); c.closePath(); c.globalAlpha = 0.6 * a; c.fillStyle = '#03040b'; c.fill(); c.globalAlpha = 0.4 * a; c.fillStyle = '#ffb35a'; c.fill();
      for (let i = 0; i < 3; i++) { const u = (t * 2.2 + i / 3) % 1, x = 8 + u * 34; c.globalAlpha = Math.min(1, 1.5 - 1.5 * u) * a; c.strokeStyle = '#03040b'; c.lineWidth = 8; winkel(c, x); c.globalAlpha = (1 - u * u) * a; c.strokeStyle = i % 2 ? '#ffd9a8' : '#ffb35a'; c.lineWidth = 3.4; winkel(c, x); }
      c.restore();
    }
    c.lineCap = 'butt'; c.lineJoin = 'miter'; c.globalAlpha = 1;
  };
})();
