/* Kulisse: Nebel in der Farbe des Levels und Sterne in drei Tiefen (Parallax). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, V = gfx.view, W = V.W, TAU = Math.PI * 2;
  const stars = [];

  /* Sternenliste einmal anlegen (Aufruf aus gfx.init). */
  gfx.buildBg = function () {
    for (let i = 0; i < 110; i++) stars.push({ x: Math.random() * W, y: Math.random() * 900, z: i % 3, tw: Math.random() * TAU });
  };
  gfx.drawBg = function (c, t) {
    const S = SP.game.S;
    /* Nebel + Sterne (Parallax) */
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 2; i++) {
      const nx = W * (0.25 + 0.5 * i) + Math.sin(t * 0.07 + i * 2) * 60;
      const ny = ((t * (9 + i * 5) + i * 420) % (V.H + 500)) - 250;
      if (gfx.leucht.webgl()) { gfx.leucht.scheibe(nx, ny, 250, S.L.tint, 0.14); continue; }   // große weiche Fläche: in die Leuchtschicht
      const g = c.createRadialGradient(nx, ny, 10, nx, ny, 250);
      g.addColorStop(0, S.L.tint); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.globalAlpha = 0.13; c.fillStyle = g; c.fillRect(nx - 250, ny - 250, 500, 500);
    }
    for (const s of stars) {
      const sp = 18 + s.z * 34, y = (s.y + t * sp) % (V.H + 10);
      c.globalAlpha = (0.3 + s.z * 0.25) * (0.75 + 0.25 * Math.sin(t * 2 + s.tw));
      c.fillStyle = s.z === 2 ? '#cfe6ff' : '#8fa6d8';
      c.fillRect(s.x, y, 1 + s.z * 0.5, 1 + s.z * (1 + sp * 0.03));
    }
    c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  };
})();
