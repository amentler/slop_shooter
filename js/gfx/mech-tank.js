/* Treibstofftank zeichnen (Regeln: js/game/mech-tank.js): Fass mit Warnzeichen, matt, solange er nicht scharf ist; danach ist der Wirkungskreis schwach zu sehen und leuchtet, solange die Lunte brennt.
   Vorgezeichnete Bilder und Kreise, keine Teilchen. Nach deaths.js laden. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, M = SP.MECH.tank, TAU = Math.PI * 2, STRICH = [9, 8], VOLL = [];
  const P = [-9, -15, 9, -15, 11, -11, 11, 11, 9, 15, -9, 15, -11, 11, -11, -11];
  gfx.SHAPES.tank = P; SP.fx.deaths.MAP.tank = 'knall';
  [['tank', '#e0532e', '#ffb08a'], ['tank-an', '#ffb03d', '#ffffff']].forEach(function (q) {
    art.part(q[0], 15, 19, function (c) {
      art.body(c, P, q[1], [[[-11, -11, -4, -14, -4, 14, -11, 11], 0.9], [[4, -14, 11, -11, 11, 11, 4, 14], 0.25]], [[-11, -7, 11, -7], [-11, 7, 11, 7]], { mirror: false, lw: 2, edge: q[2], base: 0.45 });
      c.fillStyle = '#ffe14d'; c.beginPath(); c.moveTo(0, -6); c.lineTo(6, 5); c.lineTo(-6, 5); c.closePath(); c.fill(); c.fillStyle = '#2a0d06'; c.fillRect(-0.9, -2.5, 1.8, 4); c.fillRect(-0.9, 2.4, 1.8, 1.5);
      c.fillStyle = q[2]; c.fillRect(-3, -18, 6, 3);
    });
  });
  art.enemy.tank = function (c, e, t, fl) {
    const matt = e.zu && !(e.lunte > 0), an = e.lunte > 0 && Math.sin((M.lunte - e.lunte) * (22 + 40 * (M.lunte - e.lunte))) > -0.1 || !!e.los && Math.sin(t * 20) > 0;
    if (e.lunte > 0) art.glow(c, 0, 0, 34, '#ffb03d', an ? 0.8 : 0.35);
    if (matt) c.globalAlpha = 0.5; art.put(c, an ? 'tank-an' : 'tank', 0, 0, 0, 1, 1, fl); if (matt) c.globalAlpha = 1;
  };
  gfx.TER.tank = function (c, b, t) {
    const R = M.radius; c.strokeStyle = '#ff9a5c'; c.fillStyle = '#ff6a2e';
    for (const e of b.l) {
      const an = e.lunte > 0; if (e.dead || (e.zu && !an)) continue;
      if (an) { c.globalAlpha = 0.12 + 0.2 * (1 - e.lunte / M.lunte); c.beginPath(); c.arc(e.x, e.y, R, 0, TAU); c.fill(); }
      c.setLineDash(an ? VOLL : STRICH); c.lineWidth = an ? 3 : 1.6; c.globalAlpha = an ? 0.95 : 0.4; c.beginPath(); c.arc(e.x, e.y, R, 0, TAU); c.stroke();
    }
    c.setLineDash(VOLL);
    for (const q of b.knall) { const k = 1 - q.t / M.nachbild; if (k > 0) { c.globalAlpha = 0.45 * k; c.beginPath(); c.arc(q.x, q.y, R * (1 - 0.35 * k), 0, TAU); c.fill(); c.globalAlpha = 1; art.glow(c, q.x, q.y, R * 1.1, '#ffd08a', 0.7 * k); } }
    c.globalAlpha = 1;
  };
})();
