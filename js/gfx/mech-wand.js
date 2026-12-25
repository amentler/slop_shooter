/* Geschosswand zeichnen (Regeln: js/game/mech-wand.js): Rauten, die ein helles Band verbindet; wo die Welle Geschosse gelöscht hat, reißt das Band und die Kanten der Lücke
   leuchten grün. Davor die Ansage: eine gepunktete Reihe am oberen Rand, die sich schließt. Vorgezeichnete Bilder, keine Teilchen. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, W = gfx.view.W, M = SP.MECH.wand, PINK = '#ff4fd8', KANTE = '#8dffc0', R = 8;
  art.part('wand-raute', 13, 13, function (c) {
    const f = function (r) { c.beginPath(); c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); };
    f(R + 2.5); c.fillStyle = '#14020f'; c.globalAlpha = 0.93; c.fill(); c.globalAlpha = 1; f(R); c.fillStyle = '#7a1262'; c.fill(); c.strokeStyle = PINK; c.lineWidth = 2; c.stroke(); f(3); c.fillStyle = '#ffffff'; c.fill();
  });
  gfx.wandSchuss = function (c, q, t) {   // Aufruf aus drawEnemyShots
    const n = q.neben, da = n && !n.dead && n.daT === q.daT, k = 1 + 0.08 * Math.sin(t * 10 + q.x * 0.08);
    if (da) { c.strokeStyle = PINK; c.globalAlpha = 0.5; c.lineWidth = 7; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(n.x, n.y); c.stroke(); c.strokeStyle = '#ffd6f6'; c.globalAlpha = 0.95; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(n.x, n.y); c.stroke(); c.globalAlpha = 1; }
    art.put(c, 'wand-raute', q.x, q.y, 0, k, k, 0);
    const l = q.linker; if (n && !da) kante(c, q.x + 8, q.y); if (l && (l.dead || l.daT !== q.daT)) kante(c, q.x - 8, q.y);
  };
  function kante(c, x, y) { c.fillStyle = KANTE; c.globalAlpha = 0.95; c.fillRect(x - 1.5, y - 14, 3, 28); c.globalAlpha = 1; }
  gfx.TER.wand = function (c, b, t) {
    if (b.t >= b.warn) return;
    const k = b.t / b.warn, n = Math.ceil(W / M.abstand); c.fillStyle = PINK; c.globalAlpha = 0.2 + 0.4 * k; c.fillRect(0, 0, W, 4 + 5 * k);
    for (let i = 0; i <= n; i++) {   // zuerst jede vierte Raute, am Ende stehen alle
      if (i % 4 && (i % 2 || k < 0.35) && k < 0.7) continue;
      c.globalAlpha = (0.35 + 0.45 * k) * (0.7 + 0.3 * Math.sin(t * 12)); art.put(c, 'wand-raute', i * W / n, 78, 0, 0.7, 0.7, 0);
    }
    c.globalAlpha = 1;
  };
})();
