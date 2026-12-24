/* Randgeschütz des Drucks (js/game/druck.js) zeichnen: gfx.TER[art](c, b, t), Aufruf aus js/gfx/terrain.js. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, D = gfx.TER;
  /* ---------- Randgeschütz (druck.js): schiebt sich vom Rand herein, sein Kern glüht bis zum Schuss auf ---------- */
  art.part('lauer', 24, 24, function (c) {
    c.fillStyle = '#3a1a28'; c.strokeStyle = '#ff7a92'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-18, -13); c.lineTo(4, -13); c.lineTo(12, -5); c.lineTo(20, -4); c.lineTo(20, 4); c.lineTo(12, 5); c.lineTo(4, 13); c.lineTo(-18, 13); c.closePath(); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-8, -13); c.lineTo(-8, 13); c.moveTo(4, -5); c.lineTo(17, 0); c.lineTo(4, 5); c.stroke();
  });
  D.lauer = function (c, b, t) {
    const k = Math.min(1, b.t / SP.DRUCK.warn);
    if (!b.von) { c.save(); c.translate(b.x + b.s * 22 * (1 - b.k), b.y); c.rotate(b.a); art.put(c, 'lauer', 0, 0, 0, 1, 1, 0); c.restore(); }
    art.glow(c, b.x + Math.cos(b.a) * 12 * b.k, b.y + Math.sin(b.a) * 12 * b.k, 5 + 9 * k, '#ff5a78', b.k * (0.4 + 0.6 * k));
  };
  D.peilung = function () {};   // zeigt sich nur über seine Strahlen

})();
