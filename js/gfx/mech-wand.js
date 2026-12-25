/* Geschosswand zeichnen (Regeln: js/game/mech-wand.js).
     Geschosse: Rauten, die ein helles Band verbindet. Vor dem Schiff zeigt ein Rahmen auf der Wand, wo die Welle sie aufreißen würde: blass, solange es zu früh ist, grün im richtigen Augenblick.
       Wo sie gerissen ist, stehen hohe grüne Kanten auf dunklem Grund, dazwischen Pfeile: auch im eigenen Feuer zu sehen.
     Fels: graue Brocken, der eine mit den Rissen warm und glühend, je schwächer, desto heller; ist er weg, dieselben Kanten.
     Davor die Ansage am oberen Rand, bei einem Boss um ihn. Vorgezeichnete Bilder, keine Teilchen; bei „Bewegung reduzieren" ohne Blinken und Drehen. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, M = SP.MECH.wand, PINK = '#ff4fd8', KANTE = '#8dffc0', GLUT = '#ff9a3d', DUNKEL = '#04140d', R = 8, TAU = Math.PI * 2;
  art.part('wand-raute', 13, 13, function (c) {
    const f = function (r) { c.beginPath(); c.moveTo(0, -r); c.lineTo(r, 0); c.lineTo(0, r); c.lineTo(-r, 0); c.closePath(); };
    f(R + 2.5); c.fillStyle = '#14020f'; c.globalAlpha = 0.93; c.fill(); c.globalAlpha = 1; f(R); c.fillStyle = '#7a1262'; c.fill(); c.strokeStyle = PINK; c.lineWidth = 2; c.stroke(); f(3); c.fillStyle = '#ffffff'; c.fill();
  });
  /* Kante einer Lücke mit dunklem Saum */
  const kante = function (c, x, y) { c.globalAlpha = 0.85; c.fillStyle = DUNKEL; c.fillRect(x - 4, y - 21, 8, 42); c.globalAlpha = 1; c.fillStyle = KANTE; c.fillRect(x - 2, y - 19, 4, 38); };
  /* Pfeile in der Lücke: hier hindurch */
  const pfeile = function (c, x, y, t) {
    const o = SP.game.sys.calm() ? 0 : 5 * ((t * 1.6) % 1); c.lineCap = 'round';
    for (let k = 0; k < 2; k++) { c.beginPath(); for (let i = 0; i < 2; i++) { const q = y + 6 + i * 13 - o; c.moveTo(x - 13, q + 8); c.lineTo(x, q); c.lineTo(x + 13, q + 8); } c.globalAlpha = k ? 1 : 0.8; c.strokeStyle = k ? KANTE : DUNKEL; c.lineWidth = k ? 3 : 7; c.stroke(); }
    c.globalAlpha = 1; c.lineCap = 'butt';
  };
  /* Rahmen auf der Wand vor dem Schiff */
  const rahmen = function (c, x, y, jetzt, t) {
    const h = M.luecke / 2, a = 16, s = jetzt && !SP.game.sys.calm() ? 2 * Math.sin(t * 18) : 0;
    for (let k = 0; k < 2; k++) {
      c.beginPath(); for (let i = -1; i < 2; i += 2) { const u = x + i * (h + s); c.moveTo(u - i * a, y - a); c.lineTo(u, y - a); c.lineTo(u, y + a); c.lineTo(u - i * a, y + a); }
      c.globalAlpha = jetzt ? 1 : 0.6; c.strokeStyle = k ? jetzt ? KANTE : '#d5d9e6' : DUNKEL; c.lineWidth = (jetzt ? 4.5 : 2) + (k ? 0 : 4); c.stroke();
    }
    c.globalAlpha = 1;
  };
  gfx.wandSchuss = function (c, q, t) {   // Aufruf aus drawEnemyShots
    const n = q.neben, l = q.linker, ruhig = SP.game.sys.calm(), k = ruhig ? 1 : 1 + 0.08 * Math.sin(t * 10 + q.x * 0.08), steht = function (o) { return o && !o.dead && o.daT === q.daT; };
    if (steht(n) && n.x > q.x) { c.strokeStyle = PINK; c.globalAlpha = 0.5; c.lineWidth = 7; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(n.x, n.y); c.stroke(); c.strokeStyle = '#ffd6f6'; c.globalAlpha = 0.95; c.lineWidth = 2; c.beginPath(); c.moveTo(q.x, q.y); c.lineTo(n.x, n.y); c.stroke(); c.globalAlpha = 1; }
    art.put(c, 'wand-raute', q.x, q.y, 0, k, k, 0);
    if (!steht(n)) kante(c, q.x + 10, q.y); if (!steht(l)) kante(c, q.x - 10, q.y);
  };

  /* Risse des großen Brockens im Einheitskreis: je Schaden kommen Äste dazu */
  const RISS = [[[-0.7, -0.5, -0.3, -0.15, -0.05, -0.3, 0.3, 0.05, 0.75, -0.1], [0.3, 0.05, 0.2, 0.45, 0.4, 0.8]], [[-0.3, -0.15, -0.45, 0.3, -0.2, 0.75], [-0.05, -0.3, 0.1, -0.8]], [[-0.45, 0.3, -0.85, 0.35], [0.2, 0.45, -0.1, 0.4], [0.3, 0.05, 0.6, -0.5]]];
  const brocken = function (c, x, y, r, rot, fest, v) { const k = r / G().ROCK_HIT / 48 * 56; c.save(); c.translate(x, y); c.rotate(rot); c.drawImage(gfx.rockSprite(fest, v), -k, -k, k * 2, k * 2); c.restore(); };
  const G = function () { return SP.game; };
  const glut = function (c, x, y, r, k, t) {   // k = Rest des Lebens 1 … 0
    const n = k > 0.66 ? 1 : k > 0.33 ? 2 : 3, p = G().sys.calm() ? 0.75 : 0.65 + 0.35 * Math.sin(t * 6);
    art.glow(c, x, y, r * 1.25, GLUT, 0.3 + 0.25 * p + 0.2 * (1 - k));
    for (let z = 0; z < 2; z++) { c.strokeStyle = z ? '#fff1cf' : '#ff6a1e'; c.lineWidth = z ? 2 : 6; c.globalAlpha = z ? 1 : 0.8; c.beginPath(); for (let i = 0; i < n; i++) RISS[i].forEach(function (l) { c.moveTo(x + l[0] * r, y + l[1] * r); for (let j = 2; j < l.length; j += 2) c.lineTo(x + l[j] * r, y + l[j + 1] * r); }); c.stroke(); }
    c.globalAlpha = 0.9; c.strokeStyle = GLUT; c.lineWidth = 3; c.beginPath(); c.arc(x, y, r + 2, 0, TAU); c.stroke(); c.globalAlpha = 1;
  };
  const fels = function (c, b, t) {
    const dreht = !G().sys.calm();
    for (const f of b.felder) {
      if (f.y < -60 || f.y > V.H + 60) continue;
      const ganz = f.e && !f.e.dead;
      for (const q of f.l) brocken(c, q.x, f.y + q.dy, q.r, q.v * 1.7 + (dreht ? t * (q.v % 2 ? 0.25 : -0.2) : 0), true, q.v);
      if (ganz) { brocken(c, f.cx, f.y, f.e.r, 0.4, false, 1); glut(c, f.cx, f.y, f.e.r * 0.92, f.e.hp / f.e.maxhp, t); }
      else if (f.e) { const h = b.w.riss / 2; kante(c, f.cx - h + 5, f.y); kante(c, f.cx + h - 5, f.y); pfeile(c, f.cx, f.y, t); }
    }
  };
  const ansage = function (c, b, t) {
    const k = Math.min(1, b.t / b.warn), blink = G().sys.calm() ? 1 : 0.7 + 0.3 * Math.sin(t * 12), n = Math.ceil(W / M.abstand);
    if (b.felder) {   // Schatten der Brocken, der Pfeil steht über dem Riss
      c.fillStyle = GLUT; c.globalAlpha = 0.2 + 0.4 * k; c.fillRect(0, 0, W, 4 + 5 * k); c.globalAlpha = (0.3 + 0.5 * k) * blink; const f = b.felder[0];
      for (const q of f.l) brocken(c, q.x, 84, q.r * 0.5, q.v, true, q.v);
      c.globalAlpha = blink; c.strokeStyle = GLUT; c.lineWidth = 4; c.beginPath(); for (let i = 0; i < 2; i++) { c.moveTo(f.cx - 14, 76 + i * 13); c.lineTo(f.cx, 86 + i * 13); c.lineTo(f.cx + 14, 76 + i * 13); } c.stroke(); c.globalAlpha = 1; return;
    }
    const e = b.vom, y = e ? Math.max(78, e.y + 40) : 78;
    if (e) { c.globalAlpha = blink; c.strokeStyle = PINK; c.lineWidth = 3 + 3 * k; c.beginPath(); c.arc(e.x, e.y, 110 - 55 * k, 0, TAU); c.stroke(); }   // der Ring schließt sich um ihn
    else { c.fillStyle = PINK; c.globalAlpha = 0.2 + 0.4 * k; c.fillRect(0, 0, W, 4 + 5 * k); }
    for (let i = 0; i <= n; i++) {   // zuerst jede vierte Raute, am Ende stehen alle; bei einem Boss wächst die Reihe von ihm nach außen
      if (e ? Math.abs(i * W / n - e.x) > k * W : i % 4 && (i % 2 || k < 0.35) && k < 0.7) continue;
      c.globalAlpha = (0.35 + 0.45 * k) * blink; art.put(c, 'wand-raute', i * W / n, y, 0, 0.7, 0.7, 0);
    }
    c.globalAlpha = 1;
  };
  gfx.TER.wand = function (c, b, t) {
    if (b.aus) return; if (!b.da) { ansage(c, b, t); return; }
    if (b.felder) { fels(c, b, t); return; }
    const S = G().S, p = S.p; if (b.bau > 0 || p.dead) return;
    if (b.luecke) { pfeile(c, b.luecke.x, b.y, t); return; }
    const w = G().sys.wandOeffner().filter(function (o) { return o.ready; })[0], d = p.y - b.y; if (!w || d < 0 || d > M.weit + 130) return;
    rahmen(c, Math.max(M.luecke / 2, Math.min(W - M.luecke / 2, p.x)), b.y, G().sys.wandNah(b, w), t);
  };
})();
