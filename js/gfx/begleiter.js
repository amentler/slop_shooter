/* Glimmer als Begleiter zeichnen (js/game/begleiter.js): ein kleiner Lichtfleck mit zwei schlagenden Fäden. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx;
  gfx.TER.begleiter = function (c, b, t) {
    if (SP.game.S.p.dead) return; const k = 0.75 + 0.25 * Math.sin(t * 5);
    gfx.art.glow(c, b.x, b.y, 15, '#fff6c0', 0.55 * k); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(b.x, b.y, 2.4, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fff6c0'; c.lineWidth = 1.2; c.globalAlpha = 0.7; for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.moveTo(b.x, b.y); c.quadraticCurveTo(b.x + s * 5, b.y - 4 - 3 * Math.sin(t * 14), b.x + s * 8, b.y + 3 * Math.sin(t * 14)); c.stroke(); } c.globalAlpha = 1;
  };
})();
