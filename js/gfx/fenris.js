/* Fenris in Mission 5 zeichnen (Regeln: js/game/fenris.js): ein schweres Kriegsschiff, dessen Bug an einen Wolfskopf erinnert – Keilpanzer, zwei
   Sichtschlitze, Greiferbug –, dazu Pfeiler und Ketten. Pfeiler und Ketten liegen als Gelände (fenpfeiler) unter ihm. Nach boss-art-end.js laden.
   e.glut 0..1 = Ansage (Schlitze, Triebwerke), e.offen 0..1 = offener Rücken nach dem Ruck, k.glut = Hitze der Kette. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, TAU = Math.PI * 2, F = SP.FENRIS;
  const mir = art.mir, body = art.body, path = art.path, tone = art.tone, mix = art.mix, glow = art.glow;
  const ST = '#7484ad', HE = '#93a2ca', GL = '#ff5a34', EI = '#6a7390', HI = '#ff8a3d';

  /* ---------- Schiff, Bug nach unten ---------- */
  art.plume('fl-kettenhund', '#ff7a4a');
  art.part('kh-flosse', 34, 50, function (c) {   // rechte Heckflosse, nach hinten gepfeilt; Ursprung am Rumpf
    body(c, [-14, 34, -10, 2, 4, -22, 26, -46, 30, -40, 27, -12, 18, 10, 2, 30], ST, [[[-14, 34, -10, 2, 4, -22, 12, -10, 0, 14], 0.8], [[4, -22, 26, -46, 30, -40, 12, -10], 0.55], [[12, -10, 30, -40, 27, -12, 18, 10, 2, 30, 0, 14], 0.28]], [[0, 14, 12, -10], [12, -10, 27, -12], [0, 14, 18, 10]], { mirror: false, lw: 2 });
    c.fillStyle = GL; path(c, [20, -30, 25, -35, 24.5, -20, 20, -14]); c.fill();
  });
  art.part('kh-heck', 40, 26, function (c) {   // Triebwerksblock
    body(c, mir([0, 20, 26, 20, 34, 8, 34, -10, 27, -16, 0, -16]), EI, [[[8, 20, 26, 20, 34, 8, 8, 8], 0.35], [[34, 8, 34, -10, 27, -16, 20, -4, 20, 8], 0.2]], [[8, 20, 8, -16], [20, 8, 20, -16]], { lw: 1.8 });
    [14, 28].forEach(function (x) { for (let s = -1; s <= 1; s += 2) { c.fillStyle = '#05060d'; c.fillRect(s * x - 5, -22, 10, 8); c.strokeStyle = tone(HE, 1); c.lineWidth = 1.4; c.strokeRect(s * x - 5, -22, 10, 8); } });
  });
  art.part('kh-rumpf', 50, 74, function (c) {
    body(c, mir([0, 40, 12, 38, 20, 27, 33, 15, 41, -4, 43, -22, 36, -34, 28, -56, 14, -68, 0, -66]), ST, [
      [[0, 40, 12, 38, 20, 27, 12, 12, 0, 16], 0.62], [[20, 27, 33, 15, 41, -4, 22, -6, 12, 12], 0.86], [[41, -4, 43, -22, 36, -34, 22, -28, 22, -6], 0.42], [[36, -34, 28, -56, 14, -68, 12, -40, 22, -28], 0.24], [[0, 16, 12, 12, 22, -6, 22, -28, 12, -40, 0, -42], 0.3]],
      [[12, 12, 22, -6], [22, -6, 41, -4], [22, -28, 36, -34], [22, -28, 22, -6], [12, -40, 28, -56], [12, 38, 12, 12]], { lw: 2.2 });
    for (let s = -1; s <= 1; s += 2) {   // Schellen: hier sitzen die Ketten
      c.save(); c.scale(s, 1); body(c, [28, -40, 42, -42, 47, -34, 47, -24, 40, -18, 28, -20], EI, [[[28, -40, 42, -42, 47, -34, 36, -30], 0.75]], null, { mirror: false, lw: 1.6 }); c.fillStyle = '#05060d'; c.beginPath(); c.arc(38, -30, 4.6, 0, TAU); c.fill(); c.strokeStyle = mix(HI, '#ffffff', 0.35); c.lineWidth = 1.4; c.stroke(); c.restore();
    }
    art.dots(c, '#ffffff', [[31, 4], [25, -48]], 1.2);
  });
  art.part('kh-schulter', 16, 30, function (c) {   // rechter Schulterpanzer mit zwei kurzen Rohren nach vorn
    [-3, 6].forEach(function (x) { c.fillStyle = '#05060d'; c.fillRect(x - 2.6, 8, 5.2, 18); c.strokeStyle = tone(HE, 1); c.lineWidth = 1.3; c.strokeRect(x - 2.6, 8, 5.2, 18); });
    body(c, [-11, -20, 4, -26, 12, -14, 13, 8, 8, 14, -8, 14], ST, [[[-11, -20, 4, -26, 12, -14, 2, -10, -9, -4], 0.8], [[12, -14, 13, 8, 8, 14, 2, 6, 2, -10], 0.3], [[-9, -4, 2, -10, 2, 6, 8, 14, -8, 14], 0.5]], [[-9, -4, 2, -10], [2, -10, 2, 6]], { mirror: false, lw: 1.9 });
  });
  art.part('kh-stirn', 34, 34, function (c) {   // Stirnpanzer mit den zwei Sichtschlitzen: zwei schräge Platten, dazwischen ein Grat
    body(c, mir([0, 31, 6, 28, 13, 14, 27, 0, 30, -11, 20, -9, 8, -20, 0, -26]), HE, [[[0, 31, 6, 28, 13, 14, 5, 6, 0, 10], 0.5], [[13, 14, 27, 0, 30, -11, 20, -9, 5, 6], 0.92], [[20, -9, 8, -20, 0, -26, 0, 10, 5, 6], 0.36]], [[5, 6, 20, -9], [0, 10, 5, 6]], { lw: 2 });
    for (let s = -1; s <= 1; s += 2) { c.save(); c.scale(s, 1); c.fillStyle = '#07060c'; path(c, [5, 14, 25, -8, 27.5, 0, 11, 17]); c.fill(); c.fillStyle = GL; path(c, [8, 13.4, 24, -4, 25, -0.6, 11, 15]); c.fill(); c.strokeStyle = '#ffd2b8'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(10, 13); c.lineTo(23.5, -1.8); c.stroke(); c.restore(); }
  });
  art.part('kh-greifer', 20, 42, function (c) {   // rechte Hälfte des Greiferbugs, Gelenk im Ursprung: Träger, Hydraulik, rechtwinklige Klammer
    body(c, [-5, -12, 9, -14, 14, -6, 14, 12, 11, 15, 11, 33, 8, 36, -8, 36, -8, 30, 3, 30, 3, 15, -5, 9], ST, [[[-5, -12, 9, -14, 14, -6, 3, -2, -5, -2], 0.85], [[14, -6, 14, 12, 11, 15, 3, 15, 3, -2], 0.4], [[11, 15, 11, 33, 3, 30, 3, 15], 0.65], [[-8, 30, 3, 30, 11, 33, 8, 36, -8, 36], 0.95]], [[-5, -2, 14, -6], [3, -2, 3, 15], [3, 15, 11, 15], [3, 30, 11, 33], [3, 22, 11, 22]], { mirror: false, lw: 1.8 });
    c.fillStyle = '#05060d'; c.fillRect(6, 0, 4.6, 26); c.fillStyle = tone(HE, 1); c.fillRect(7.2, 1, 2.2, 14); c.fillStyle = HI; c.fillRect(-7, 32.4, 5, 1.8);
  });
  art.part('kh-rohr', 7, 14, function (c) { c.fillStyle = '#05060d'; c.fillRect(-5, -12, 10, 24); c.strokeStyle = tone(HE, 1); c.lineWidth = 1.5; c.strokeRect(-4, -12, 8, 22); c.beginPath(); c.moveTo(-4, -2); c.lineTo(4, -2); c.moveTo(-4, 5); c.lineTo(4, 5); c.stroke(); c.fillStyle = GL; c.fillRect(-2, 7, 4, 3); });   // Buggeschütz
  art.part('kh-kern', 18, 26, function (c) {   // Reaktorschacht, sichtbar bei offenem Rücken
    c.fillStyle = '#0a0408'; path(c, [-11, -20, 11, -20, 14, 0, 11, 20, -11, 20, -14, 0]); c.fill(); c.strokeStyle = HI; c.lineWidth = 1.6; c.stroke();
    for (let i = -1; i <= 1; i++) { c.fillStyle = mix(GL, '#fff2c0', 0.6); c.fillRect(-7, i * 11 - 3.4, 14, 6.8); }
  });
  art.part('kh-klappe', 12, 26, function (c) { body(c, [-9, -22, 7, -20, 9, 0, 7, 20, -9, 22], ST, [[[-9, -22, 7, -20, 9, 0, -9, 0], 0.55]], [[-9, 0, 9, 0]], { mirror: false, lw: 1.6 }); });

  const leib = function (c, e, t, fl) {
    const g = e.glut || 0, o = e.offen || 0, ph = e.phase || 1, q = e.satz, lauf = q && q.st === 1 && q.art !== 'schlag' ? 1 : 0, puls = 0.5 + 0.5 * Math.sin(t * 5);
    c.save(); c.rotate(e.dreh || 0);
    [-28, -14, 14, 28].forEach(function (x, i) { const aus = ph > 2 && i === 3, l = aus ? 0.7 : 1.3 + 1.3 * g + 1.9 * lauf - 0.7 * o; art.flame(c, 'kettenhund', x, -80, 1.1, Math.max(0.5, l), t); });
    for (let s = -1; s <= 1; s += 2) art.put(c, 'kh-flosse', s * (38 + 2 * lauf), -46, s * -0.12 * lauf, s, 1, fl);
    art.put(c, 'kh-heck', 0, -62, 0, 1, 1, fl);
    art.put(c, 'kh-rohr', 0, 46, 0, 1, 1, fl); if (g > 0 || e.burst > 0) glow(c, 0, 57, 6 + 11 * g, GL, 0.3 + 0.6 * g);   // Buggeschütz zwischen den Greifern
    for (let s = -1; s <= 1; s += 2) art.put(c, 'kh-greifer', s * 15, 34, -s * (0.02 + 0.3 * Math.max(g, o * 0.8)), s, 1, fl);
    for (let s = -1; s <= 1; s += 2) art.put(c, 'kh-schulter', s * 44, 2, 0, s, 1, fl);
    art.put(c, 'kh-rumpf', 0, 0, 0, 1, 1, fl);
    if (o > 0) { art.put(c, 'kh-kern', 0, -36, 0, 1, 1, 0); glow(c, 0, -36, 26 + 5 * Math.sin(t * 16), '#ffb03d', 0.9 * o); }
    for (let s = -1; s <= 1; s += 2) art.put(c, 'kh-klappe', s * (8.5 + 12 * o), -36, 0, s * (1 - 0.35 * o), 1, fl);
    art.put(c, 'kh-stirn', 0, 12, 0, 1, 1, fl);
    for (let s = -1; s <= 1; s += 2) { glow(c, s * 16, 17.5, 11 + 7 * g, GL, (0.6 + 0.25 * puls) * (1 - 0.6 * o)); if (g > 0.5) { c.globalAlpha = (g - 0.5) * 2; c.fillStyle = '#fff0d8'; path(c, [s * 8, 25.4, s * 24, 8, s * 25, 11.4, s * 11, 27]); c.fill(); c.globalAlpha = 1; } }
    if (ph > 1) {   // Schäden: abgerissene Schelle glüht, ab Phase 3 Risse über den Rücken
      (e.kh ? e.kh.k : []).forEach(function (k) { if (!k.fest) glow(c, k.s * 40, -30, 9 + 3 * Math.sin(t * 9 + k.s), HI, 0.75); });
      if (ph > 2) { c.strokeStyle = '#ffc08a'; c.lineWidth = 1.5; c.globalAlpha = 0.6 + 0.35 * Math.sin(t * 12); c.beginPath(); c.moveTo(-34, -12); c.lineTo(-25, -8); c.lineTo(-27, 2); c.lineTo(-17, 8); c.moveTo(30, -50); c.lineTo(21, -42); c.lineTo(24, -32); c.stroke(); c.globalAlpha = 1; for (let i = 0; i < 3; i++) { const u = (t * 1.5 + i / 3) % 1; glow(c, 29 + Math.sin(i * 3 + t * 5) * 5, -78 - 40 * u, 9 * (1 - u) + 2, i % 2 ? '#ff7a2e' : GL, 0.8 * (1 - u)); } }
    }
    c.restore();
  };
  const alt = art.boss.fenris;
  art.boss.fenris = function (c, e, t, fl) { if (e.kh) leib(c, e, t, fl); else alt(c, e, t, fl); };

  /* ---------- Pfeiler und Ketten ---------- */
  const ring = function (c, col, hell) { c.lineWidth = 5; c.strokeStyle = '#05060d'; c.beginPath(); c.ellipse(0, 0, 5.6, 9, 0, 0, TAU); c.stroke(); c.lineWidth = 3.4; c.strokeStyle = tone(col, 0.9); c.stroke(); c.lineWidth = 1.1; c.strokeStyle = hell; c.beginPath(); c.ellipse(-0.6, 0, 6.4, 9.8, 0, 2.2, 4.6); c.stroke(); };
  art.part('kh-glied', 10, 14, function (c) { ring(c, HE, '#dfe7fb'); });
  art.part('kh-glied-q', 6, 14, function (c) { c.lineCap = 'round'; [[7, '#05060d'], [4.6, tone(ST, 0.75)], [1.2, '#b9c5e4']].forEach(function (s, i) { c.lineWidth = s[0]; c.strokeStyle = s[1]; c.beginPath(); c.moveTo(i > 1 ? -1.2 : 0, -7.5); c.lineTo(i > 1 ? -1.2 : 0, 7.5); c.stroke(); }); });
  art.part('kh-glut', 10, 14, function (c) { c.lineWidth = 3.6; c.strokeStyle = HI; c.beginPath(); c.ellipse(0, 0, 5.6, 9, 0, 0, TAU); c.stroke(); c.lineWidth = 1.4; c.strokeStyle = '#fff0c8'; c.stroke(); });
  art.part('kh-pfeiler', 30, 46, function (c) {   // Haltepfeiler am linken Rand: Träger zur Wand, dicker Poller mit Öse
    body(c, [-30, -14, -8, -18, -8, 18, -30, 14], EI, [[[-30, -14, -8, -18, -8, 0, -30, 0], 0.5]], [[-30, 0, -8, 0], [-19, -16, -19, 16]], { mirror: false, lw: 1.8 });
    body(c, [-12, -38, 6, -40, 14, -30, 14, 28, 6, 40, -12, 38], ST, [[[-12, -38, 6, -40, 14, -30, 2, -26, -12, -26], 0.9], [[2, -26, 14, -30, 14, 28, 2, 24], 0.3], [[-12, -26, 2, -26, 2, 24, -12, 24], 0.55]], [[-12, -10, 14, -10], [-12, 10, 14, 10]], { mirror: false, lw: 2 });
    c.strokeStyle = HI; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -31); c.lineTo(10, -33); c.moveTo(-10, 31); c.lineTo(10, 33); c.stroke();
    c.fillStyle = '#05060d'; c.beginPath(); c.arc(1, 0, 7, 0, TAU); c.fill(); c.strokeStyle = tone(HE, 1); c.lineWidth = 2.4; c.stroke();
  });
  /* Glieder in gleichem Abstand entlang der Punkte, abwechselnd von vorn und von der Seite */
  function glieder(c, X, Y, hitze, blitz) {
    const D = 16, G = 1.25; let rest = 6, n = 0;
    for (let i = 1; i < X.length; i++) {
      const dx = X[i] - X[i - 1], dy = Y[i] - Y[i - 1], l = Math.sqrt(dx * dx + dy * dy); if (l < 0.01) continue; const a = Math.atan2(dy, dx) - Math.PI / 2;
      for (; rest < l && n < 60; rest += D) { const x = X[i - 1] + dx * rest / l, y = Y[i - 1] + dy * rest / l; art.put(c, n % 2 ? 'kh-glied-q' : 'kh-glied', x, y, a, G, G, blitz); if (hitze > 0.05 && !(n % 2)) { c.globalAlpha = hitze; art.put(c, 'kh-glut', x, y, a, G, G, 0); c.globalAlpha = 1; } n++; }
      rest -= l;
    }
  }
  gfx.TER.fenpfeiler = function (c, b, t) {
    const e = b.e, S = SP.game.S;
    for (let s = -1; s <= 1; s += 2) art.put(c, 'kh-pfeiler', s < 0 ? F.pfeiler.x : W - F.pfeiler.x, F.pfeiler.y, 0, -s, 1, 0);
    e.kh.k.forEach(function (k) {
      const x = k.s < 0 ? F.pfeiler.x : W - F.pfeiler.x, y = F.pfeiler.y;
      if (k.stumpf) { for (let i = 0; i < 3; i++) art.put(c, i % 2 ? 'kh-glied-q' : 'kh-glied', x - k.s * (2 + i * 2 + Math.sin(t * 2 + i) * 1.5), y + 12 + i * 16, k.s * 0.12, 1.25, 1.25, 0); glow(c, x - k.s * 8, y + 56, 9 + 3 * Math.sin(t * 8), HI, 0.7); }
      k.geist.forEach(function (g, i) { if (!i) return; c.globalAlpha = 0.34 - i * 0.06; c.strokeStyle = HI; c.lineWidth = 13 - 2 * i; c.lineJoin = c.lineCap = 'round'; c.beginPath(); c.moveTo(g[0][2], g[1][2]); for (let j = 3; j < g[0].length; j++) c.lineTo(g[0][j], g[1][j]); c.stroke(); c.globalAlpha = 1; });   // Wischspur des Schlags
      const h = Math.min(1, Math.max(k.glut * (0.8 + 0.2 * Math.sin(t * 11)), k.straff));
      if (h > 0.3) for (let i = 2; i < k.X.length - 1; i += 3) glow(c, k.X[i], k.Y[i], 15 + 9 * h, HI, 0.45 * h);
      glieder(c, k.X, k.Y, h, S.t - k.blitz < 0.07 ? 0.7 : 0);
    });
  };
  gfx.SHAPES.fenriskette = [0, 12, 8, 0, 0, -12, -8, 0];
  art.enemy.fenriskette = function (c, e, t, fl) { if (!e.von) { art.put(c, 'kh-glied', 0, -9, 0, 1, 1, fl); art.put(c, 'kh-glied', 0, 9, 0, 1, 1, fl); art.put(c, 'kh-glied-q', 0, 0, 0, 1, 1, fl); } };   // im Kampf zeichnet das Gelände die ganze Kette
})();
/* Todesart wie die übrigen Bossteile */
Object.assign(window.SP.fx.deaths.MAP, { fenriskette: 'zersplittern' });
