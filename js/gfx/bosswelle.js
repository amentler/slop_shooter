/* Phasenwechsel und Tod eines Bosses: Vom Boss läuft ein Ring über das ganze Feld, die Gegnergeschosse zerspringen, sobald er sie erreicht.
   Nur Anzeige: Die Geschosse sind im selben Augenblick wie bisher aus S.eb verschwunden und treffen nicht mehr; bis der Ring sie
   erreicht, stehen blasse Abbilder da. Dazu die Zeitlupe beim Tod (nur in der Bildschleife über FX.frameDt, nie im Zeitraffer).
     FX.welle(x, y, farbe, geschosse)   aufrufen, bevor S.eb geleert wird
     FX.zeitlupe()                      Tempo Q.tief, dann weich zurück; zusammen Q.lupe Sekunden echter Zeit
   Bei „Bewegung reduzieren“ keine Zeitlupe, die Geschosse verblassen dann nur. */
(function () {
  'use strict';
  const SP = window.SP, FX = SP.fx, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, TAU = Math.PI * 2;
  const Q = FX.WELLE = { dauer: 0.5, splitter: 0.3, grenze: [40, 70, 110], lupe: 0.6, tief: 0.25, halt: 0.2 };
  const system = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  Q.ruhig = function () { return !!(system && system.matches); };
  let w = null, stumm = false, lupe = 0, k = 1;   // w: die laufende Welle · lupe: Restzeit · k: Tempo dieses Bildes

  FX.welle = function (x, y, farbe, geschosse) {
    if (stumm) return;
    const R = Math.hypot(Math.max(x, W - x), Math.max(y, V.H - y)) + 20, q = [];
    const da = geschosse.filter(function (b) { return b.x > -10 && b.x < W + 10 && b.y > -10 && b.y < V.H + 10; }), schritt = Math.max(1, da.length / Q.grenze[FX.q]);
    for (let i = 0; i < da.length; i += schritt) {
      const b = da[i | 0], look = b.arm ? 'kugel' : gfx.GEFAHR[b.look] ? b.look : 'pfeil';
      q.push({ x: b.x, y: b.y, a: Math.atan2(b.vy || 0, b.vx || 0), k: Math.max(0.6, (b.r || 4.5) / 4.5), look: look, ab: Q.dauer * Math.hypot(b.x - x, b.y - y) / R, w: Math.atan2(b.y - y, b.x - x) });
    }
    w = { x: x, y: y, R: R, t: 0, farbe: farbe, q: q, ruhig: Q.ruhig() };
  };
  FX.zeitlupe = function () { if (!stumm && !Q.ruhig()) lupe = Q.lupe; };
  FX.welleStand = function () { return { an: !!w, zahl: w ? w.q.length : 0, t: w ? w.t : 0, lupe: lupe }; };

  /* Einhängen in den Ablauf von js/gfx/fx.js */
  const alt = { update: FX.update, clear: FX.clear, reset: FX.reset, mute: FX.mute, frameDt: FX.frameDt, bossBoom: FX.bossBoom };
  function weg() { w = null; lupe = 0; k = 1; }
  FX.mute = function (v) { stumm = !!v; alt.mute(v); };
  FX.clear = function () { weg(); alt.clear(); };
  FX.reset = function (s, b, h) { weg(); stumm = false; alt.reset(s, b, h); };
  FX.update = function (dt) { alt.update(dt); if (w && (w.t += dt / k) > Q.dauer + Q.splitter) w = null; };   // die Welle läuft in echter Zeit, auch während der Zeitlupe
  FX.frameDt = function (dt) {
    k = 1;
    if (lupe > 0) { lupe = Math.max(0, lupe - dt); const u = Math.min(1, lupe / (Q.lupe - Q.halt)), s = u * u * (3 - 2 * u); k = 1 - (1 - Q.tief) * s; }
    return alt.frameDt(dt * k);
  };
  FX.bossBoom = function (x, y, farbe, e) {   // Tod: combat.js ruft das, bevor es S.eb leert
    alt.bossBoom(x, y, farbe, e); const S = SP.game.S; if (e && S) { FX.welle(x, y, farbe, S.eb); FX.zeitlupe(); }
  };

  /* Unter den echten Gegnergeschossen, über dem eigenen Feuer */
  gfx.drawWelle = function (c) {
    if (!w) return;
    const u = w.t / Q.dauer;
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = w.ruhig ? 0.5 * Math.max(0, 1 - u) : 0.45;
    for (const b of w.q) if (w.t < b.ab || w.ruhig) art.put(c, gfx.shotPart(b.look, gfx.GEFAHR[b.look]), b.x, b.y, b.a, b.k, b.k, 0);
    c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    if (!w.ruhig) for (const b of w.q) {
      const a = (w.t - b.ab) / Q.splitter; if (a < 0 || a >= 1) continue;
      const f = 1 - (1 - a) * (1 - a), n = FX.q ? 5 : 3; c.strokeStyle = gfx.GEFAHR[b.look];
      if (a < 0.3) FX.glow(c, b.x, b.y, 13 * b.k, '#ffd6e4', 0.8 * (1 - a / 0.3));
      c.globalAlpha = 1 - a; c.lineWidth = 2.2 * (1 - 0.6 * a); c.beginPath();
      for (let i = 0; i < n; i++) {   // Splitter fliegen auseinander und vom Boss weg
        const r = b.w + (i - (n - 1) / 2) * TAU / n * 0.72 + 0.4 * Math.sin(b.x * 7 + i * 3), d = (5 + 22 * f) * (0.8 + 0.4 * ((b.y * 3 + i * 5 | 0) % 3) / 2), l = 5 * (1 - 0.7 * a), X = b.x + Math.cos(r) * d, Y = b.y + Math.sin(r) * d;
        c.moveTo(X, Y); c.lineTo(X + Math.cos(r) * l, Y + Math.sin(r) * l);
      }
      c.stroke();
    }
    if (u < 1) {
      const v = Math.pow(1 - u, 0.7) * (w.ruhig ? 0.35 : 1);
      [[1, 9, 0.3], [1, 2.2, 0.95], [0.86, 1.6, 0.45]].forEach(function (z, i) { c.strokeStyle = i === 1 ? '#ffffff' : w.farbe; c.globalAlpha = z[2] * v; c.lineWidth = z[1]; c.beginPath(); c.arc(w.x, w.y, Math.max(1, w.R * u * z[0]), 0, TAU); c.stroke(); });
    }
    c.globalAlpha = 1;
  };
})();
