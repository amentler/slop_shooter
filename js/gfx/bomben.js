/* Kleine Bomben der Cluster Bombs im Flug (S.bomben, js/game/bomben.js): dunkle Kugel mit glühender Lunte, die vor dem Knall heller wird */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, TAU = Math.PI * 2, K = SP.SIZE.shot;
  gfx.drawBomben = function (c, S) {
    const l = S.bomben; if (!l || !l.length) return;
    for (const q of l) {
      const k = Math.min(1, (S.t - q.t0) / (q.t1 - q.t0)), r = (3.4 + 1.2 * k) * K, hell = k > 0.6 && ((S.t * 24 | 0) % 2);
      c.globalCompositeOperation = 'lighter'; SP.fx.glow(c, q.x, q.y, r * (2.4 + 1.6 * k), q.color, 0.55 + 0.4 * k);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      c.fillStyle = hell ? '#fff3d0' : '#3a1d18'; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.fill();
      c.strokeStyle = hell ? '#ffffff' : q.color; c.lineWidth = 1.4 * K; c.beginPath(); c.arc(q.x, q.y, r, 0, TAU); c.stroke();
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
})();
