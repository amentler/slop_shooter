/* Mauer zeichnen (Regeln: js/game/mech-mauer.js): dicke Platten kalt und grau mit heller Kante, die Rissplatte warm mit glühenden Rissen in drei Stufen, hinter der
   Beuteplatte schimmert eine Kiste; dazu die Ansage am oberen Rand. Alles vorgezeichnete Bilder, keine Teilchen. Nach deaths.js laden. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, W = gfx.view.W;
  const KALT = '#9fb0cf', WARM = '#d98a55', GLUT = '#ffb257', GOLD = '#ffd84d';
  const P = [-39.4, -10, -36, -14, 36, -14, 39.4, -10, 39.4, 10, 36, 14, -36, 14, -39.4, 10];
  gfx.SHAPES.platte = P; SP.fx.deaths.MAP.platte = 'broeckeln';

  art.part('platte-dick', 42, 17, function (c) {
    art.body(c, P, KALT, [[[-39, -14, 39, -14, 30, -5, -30, -5], 0.95], [[-30, -5, 30, -5, 30, 6, -30, 6], 0.55], [[-30, 6, 30, 6, 39, 14, -39, 14], 0.22]], [[-13, -14, -13, 14], [13, -14, 13, 14]], { mirror: false, lw: 2, edge: '#e6eeff', base: 0.3 });
    c.fillStyle = '#dfe8fb'; [-33, -19, -7, 7, 19, 33].forEach(function (x) { c.beginPath(); c.arc(x, 0.5, 1.7, 0, 7); c.fill(); });
    c.strokeStyle = '#5d6c8c'; c.lineWidth = 1.2; c.strokeRect(-28, -3, 11, 7); c.strokeRect(17, -3, 11, 7);
  });
  /* Risse: je Stufe kommen Äste dazu */
  const RISS = [
    [[-24, -14, -15, -4, -20, 3, -10, 14], [6, -14, 2, -5, 10, 1, 5, 14]],
    [[-15, -4, -4, -7, 2, -5], [10, 1, 22, -3, 30, -14], [-20, 3, -32, 6, -39, 3]],
    [[22, -3, 26, 6, 20, 14], [-4, -7, -7, -14], [10, 1, 0, 6, -10, 14], [-32, 6, -30, 14], [30, -8, 39, -4]]
  ];
  [1, 2, 3].forEach(function (n) {
    art.part('platte-riss-' + n, 42, 17, function (c) {
      art.body(c, P, WARM, [[[-39, -14, 39, -14, 30, -5, -30, -5], 0.8], [[-30, -5, 30, -5, 30, 6, -30, 6], 0.45], [[-30, 6, 30, 6, 39, 14, -39, 14], 0.2]], null, { mirror: false, lw: 2, edge: '#ffcf9a', base: 0.25 });
      c.save(); art.path(c, P); c.clip();
      const zug = function (w, f, a) { c.strokeStyle = f; c.lineWidth = w; c.globalAlpha = a; c.beginPath(); for (let i = 0; i < n; i++) RISS[i].forEach(function (l) { c.moveTo(l[0], l[1]); for (let k = 2; k < l.length; k += 2) c.lineTo(l[k], l[k + 1]); }); c.stroke(); };
      zug(6 + n, '#ff6a1e', 0.35); zug(3 + n * 0.5, GLUT, 0.95); zug(1.3, '#fff3d0', 1); c.restore();
    });
  });
  art.part('platte-kiste', 15, 13, function (c) {   // ragt hinter der Beuteplatte hervor
    art.body(c, [-12, -10, 12, -10, 13, -7, 13, 10, -13, 10, -13, -7], GOLD, [[[-13, -10, 13, -10, 13, -3, -13, -3], 0.95], [[-13, -3, 13, -3, 13, 10, -13, 10], 0.5]], [[-13, -3, 13, -3], [-5, -10, -5, 10], [5, -10, 5, 10]], { mirror: false, lw: 1.8, edge: '#fff3c0', base: 0.35 });
  });

  art.enemy.platte = function (c, e, t, fl) {
    if (e.look) { art.enemy[e.look](c, e, t, fl); return; }   // Gestalt einer Welt, z. B. Fels der Schlafenden Riesen (js/gfx/koloss.js)
    const art0 = e.platte || 'dick', k = e.hp / e.maxhp;
    if (art0 === 'riss') {
      art.put(c, 'platte-riss-' + (k > 0.66 ? 1 : k > 0.33 ? 2 : 3), 0, 0, 0, 1, 1, fl);
      art.glow(c, 0, 0, 30, '#ff7a2e', 0.16 + 0.1 * Math.sin(t * 5) + 0.18 * (1 - k)); return;
    }
    if (art0 === 'kiste') { art.glow(c, 0, -15, 26, GOLD, 0.5 + 0.2 * Math.sin(t * 4)); art.put(c, 'platte-kiste', 0, -15, 0, 1, 1, 0); }
    art.put(c, 'platte-dick', 0, 0, 0, 1, 1, fl);
    if (k < 0.7) {   // angeschlagen: helle Kratzer
      c.strokeStyle = '#ffffff'; c.globalAlpha = 0.75; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-22, -13); c.lineTo(-15, -3); c.lineTo(-19, 5); if (k < 0.35) { c.moveTo(24, 13); c.lineTo(16, 3); c.lineTo(20, -6); c.moveTo(-3, -13); c.lineTo(3, 0); c.lineTo(-2, 13); } c.stroke(); c.globalAlpha = 1;
    }
  };

  /* Ansage: die Kante, aus der die Mauer kommt, mit Winkeln nach unten (unter der Anzeige oben links). Später nur ein schwacher Schatten unter der Mauer. */
  gfx.TER.mauer = function (c, b, t) {
    if (b.t < b.warn && !b.nr) {
      const k = b.t / b.warn; c.globalAlpha = 0.25 + 0.35 * k; c.fillStyle = '#ff5a78'; c.fillRect(0, 0, W, 5 + 5 * k);
      c.strokeStyle = '#ffd6de'; c.lineWidth = 3; c.globalAlpha = 0.6 + 0.4 * Math.sin(t * 14); c.beginPath();
      for (let i = 0; i < 5; i++) { const x = (i + 0.5) * W / 5, y = 76 + 6 * Math.sin(t * 9); c.moveTo(x - 11, y); c.lineTo(x, y + 9); c.lineTo(x + 11, y); } c.stroke();
    } else if (b.pl && !b.w.look && b.y > -10) { c.fillStyle = '#03040b'; c.globalAlpha = 0.35; for (let i = 0; i < b.pl.length; i++) if (b.pl[i] && !b.pl[i].dead) c.fillRect(i * W / 5 + 2, b.y + 14, W / 5 - 4, 6); }
    c.globalAlpha = 1;
  };
})();
