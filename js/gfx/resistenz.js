/* Resistenz am Boss (js/game/resistenz.js): Trifft ihn der resistente Stoff, leuchten zwischen ihm und dem Schiff kantige Platten in der Farbe
   des Stoffs auf. Sie verlöschen SP.RESISTENZ.zeigen.nach Sekunden nach dem letzten solchen Treffer. Reine Darstellung, hängt an gfx.drawElements. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, R = SP.RESISTENZ, N = 5, WEIT = 1.9, zuvor = gfx.drawElements;
  /* Platten um e auf der Seite von (px, py); k = Deckkraft 0 bis 1 */
  gfx.drawResistenz = function (c, e, px, py, farbe, k, t) {
    const a0 = Math.atan2(py - e.y, px - e.x), rad = e.r * 1.12 + 8, b = WEIT / N * 0.38, hell = 0.75 + 0.25 * Math.sin(t * 34);
    c.save(); c.lineCap = 'butt';
    for (let durch = 0; durch < 2; durch++) {
      c.strokeStyle = durch ? '#ffffff' : farbe; c.lineWidth = durch ? 1.6 : 6; c.globalAlpha = (durch ? 0.9 : 0.8) * k * hell; c.beginPath();
      for (let i = 0; i < N; i++) {
        const a = a0 + (i - (N - 1) / 2) * WEIT / N, q = rad + (i % 2 ? 5 : 0);   // jede zweite Platte steht etwas vor
        c.moveTo(e.x + Math.cos(a - b) * q, e.y + Math.sin(a - b) * q); c.lineTo(e.x + Math.cos(a + b) * q, e.y + Math.sin(a + b) * q);
      }
      c.stroke();
    }
    c.restore();
  };
  gfx.drawElements = function (c, S, t) {
    zuvor(c, S, t);
    const e = S.boss, r = S.res; if (!e || e.dead || !r || !(e.resS || r.stoff) || e.resT === undefined) return;
    const k = 1 - (S.t - e.resT) / R.zeigen.nach;
    if (k > 0) gfx.drawResistenz(c, e, S.p.x, S.p.y, SP.resistenz.von[e.resS || r.stoff].farbe, Math.min(1, k * 1.6), t);
  };
})();
