/* Schließtor zeichnen (Regeln: js/game/mech-schott.js): Wand aus Stahl, Flügel mit gelben Streifen, die vor und während der Fahrt blinken, Linie am Anschlag, Gasse (falls offen) grün
   umrandet, Münzen hinter der Öffnung, nach einem Aufprall treiben die Hälften auseinander. Alles vorgezeichnete Bilder, keine Teilchen. Nach deaths.js laden. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, M = SP.MECH.schott, STAHL = '#7f8fae', GELB = '#ffd23d', GRUEN = '#5dffa0', HH = M.h / 2, FL = 104;
  const wand = function (key, w) {   // feste Wand, w breit
    art.part(key, w / 2 + 3, HH + 3, function (c) {
      const h = w / 2, P = [-h, -HH, h, -HH, h, HH, -h, HH];
      art.body(c, P, STAHL, [[[-h, -HH, h, -HH, h - 6, -HH + 6, -h + 6, -HH + 6], 0.85], [[-h + 6, HH - 6, h - 6, HH - 6, h, HH, -h, HH], 0.2]], [[-h / 3, -HH, -h / 3, HH], [h / 3, -HH, h / 3, HH]], { mirror: false, lw: 2, edge: '#dce6ff', base: 0.4 });
      c.fillStyle = '#e8efff'; for (let x = -h + 9; x < h; x += 22) { c.beginPath(); c.arc(x, 0, 1.6, 0, 7); c.fill(); }
    });
  };
  wand('schott-wand', M.kante - M.gasse); wand('schott-voll', M.kante); wand('schott-seite', W / 2 - M.mitte / 2);
  /* Flügel: FL halb breit, vordere Kante links; dunkel und hell für das Blinken */
  [['schott-fluegel', 0.45], ['schott-fluegel-an', 1]].forEach(function (q) {
    art.part(q[0], FL + 3, HH + 3, function (c) {
      art.body(c, [-FL, -HH, FL, -HH, FL, HH, -FL, HH], '#5a5f70', [[[-FL, -HH, FL, -HH, FL, -HH + 5, -FL, -HH + 5], 0.7]], null, { mirror: false, lw: 2, edge: q[1] === 1 ? '#fff3b0' : '#c9b46a', base: 0.25 });
      c.save(); c.beginPath(); c.rect(-FL + 2, -HH + 5, FL * 2 - 4, M.h - 10); c.clip(); c.fillStyle = GELB; c.globalAlpha = q[1];
      for (let x = -FL - 20; x < FL + 20; x += 24) { c.beginPath(); c.moveTo(x, HH); c.lineTo(x + 12, HH); c.lineTo(x + 26, -HH); c.lineTo(x + 14, -HH); c.fill(); }
      c.restore(); c.fillStyle = '#ffffff'; c.globalAlpha = 0.5 + q[1] / 2; c.fillRect(-FL, -HH, 4, M.h); c.globalAlpha = 1;
    });
  });
  const muenze = function (c, x, y, v) { const k = SP.COINS.kinds[SP.coinKind(v)]; art.glow(c, x, y, k.r * 2.4, k.color, 0.35); c.fillStyle = k.color; c.beginPath(); c.arc(x, y, k.r, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(x - k.r * 0.3, y - k.r * 0.3, k.r * 0.3, 0, 7); c.fill(); };

  gfx.TER.schott = function (c, b, t) {
    const y = b.y, S = SP.game.S, an = b.warnt && Math.sin(t * 16) > -0.2, bild = an ? 'schott-fluegel-an' : 'schott-fluegel', a = b.frei ? 0.45 : 1, s = b.seite, X = function (u) { return s > 0 ? u : W - u; };
    if (y < -40) return;
    if (b.bruch) {   // zerbrochen: Die Teile kippen zur Seite weg und verblassen
      const k = b.bruch / M.bruch, d = sys().calm() ? 0 : k; c.globalAlpha = 0.8 * (1 - k);
      art.put(c, 'schott-voll', X(M.kante / 2 - 40 * k), y - 6 * k, -0.35 * d * s, 1, 1, 0); art.put(c, 'schott-fluegel', X(Math.min(b.fl, W) + FL + 60 * k), y + 10 * k, 0.4 * d * s, s, 1, 0); c.globalAlpha = 1; return;
    }
    if (b.geld || b.geldT > 0) { const v = M.geld * S.L.creditMul; c.globalAlpha = b.geld ? 1 : b.geldT * 2; for (let i = 0; i < M.muenzen; i++) muenze(c, sys().muenzX(b, i), y - 34 + 2 * Math.sin(t * 4 + i), v); }
    c.globalAlpha = a;
    if (b.takt) {
      art.put(c, bild, W / 2 - b.fl - FL, y, 0, -1, 1, 0); art.put(c, bild, W / 2 + b.fl + FL, y, 0, 1, 1, 0);
      const h = (W / 2 - M.mitte / 2) / 2; art.put(c, 'schott-seite', h, y, 0, 1, 1, 0); art.put(c, 'schott-seite', W - h, y, 0, 1, 1, 0);
    } else {
      art.put(c, b.gasse ? 'schott-wand' : 'schott-voll', X((b.gasse + M.kante) / 2), y, 0, 1, 1, 0);
      if (b.fl < W) art.put(c, bild, X(b.fl + FL), y, 0, s, 1, 0); else if (an) { c.fillStyle = GELB; c.fillRect(X(W) - (s > 0 ? 7 : 0), y - HH, 7, M.h); }
      if (b.gasse) {   // Gasse: grüner Rahmen mit Pfeilen nach oben
      const g0 = Math.min(X(3), X(M.gasse - 3)), gm = X(M.gasse / 2); c.strokeStyle = GRUEN; c.lineWidth = 2.5; c.globalAlpha = a * (0.75 + 0.25 * Math.sin(t * 5)); c.beginPath();
      c.moveTo(g0, y - HH - 6); c.lineTo(g0, y + HH + 6); c.moveTo(g0 + M.gasse - 6, y - HH - 6); c.lineTo(g0 + M.gasse - 6, y + HH + 6);
      for (let i = 0; i < 2; i++) { const q = y + 22 + i * 12; c.moveTo(gm - 10, q + 7); c.lineTo(gm, q); c.lineTo(gm + 10, q + 7); } c.stroke();
      }
    }
    if (b.warnt && !b.zu) {   // hier schlägt er an
      const x = b.takt ? W / 2 : X(M.kante); c.strokeStyle = GELB; c.lineWidth = 2; c.globalAlpha = a * (an ? 0.95 : 0.35); c.beginPath(); c.moveTo(x, y - HH - 16); c.lineTo(x, y + HH + 16); c.stroke();
    }
    c.globalAlpha = 1;
  };
  function sys() { return SP.game.sys; }
})();
