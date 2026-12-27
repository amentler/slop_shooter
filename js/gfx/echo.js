/* Echo zeichnen (Regeln: js/game/echo.js): Nervenknoten, frühere Durchgänge als Lichtschiffe, Zurückspulen, Öffnen und Schluss. Ändert nichts am Spielzustand.
   Freie Knoten sind pfirsichfarben, tragen den Umriss des eigenen Schiffs und blinken: hier fehlt noch jemand. Von einem Echo gehaltene sind türkis und tragen seine Nummer.
   Der weiße Ring im freien Knoten ist die schon gesammelte Zeit; er bleibt über Durchgänge und Wiederholungen stehen. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, V = gfx.view, W = V.W, Q = SP.ECHO, TAU = Math.PI * 2, KS = SP.SIZE.ship, FREI = '#ffd3bf', LICHT = Q.farbe;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); }, glow = function (c, x, y, r, col, a) { const o = c.globalAlpha; SP.fx.glow(c, x, y, r, col, cap(a, 0, 1)); c.globalAlpha = o; };
  const bogen = function (c, x, y, r, k) { c.beginPath(); c.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * k); c.stroke(); };
  const schiff = function (c, x, y, s) { gfx.poly(c, gfx.SHAPES[SP.game.S.shipId], x, y, s, 0); };

  function knoten(c, b, i, t) {
    const S = SP.game.S, sys = SP.game.sys, o = sys.echoKnoten(b, i), x = o[0], y = o[1], h = b.voll[i], zeigt = b.modus === 'zeigen', neu = zeigt && b.neuK === i && b.dauer > Q.kurz && !b.eingerastet;
    const held = h >= 0 && !neu, A = sys.echoAuf(b), spul = b.modus === 'spul', vor = b.modus === 'flug' || spul ? cap((b.z - A + Q.vor) / Q.vor, 0, 1) : 0, offen = b.modus === 'flug' && b.t >= A && b.t <= b.E.auf[1], halt = b.haelt[i] / b.E.halt, col = held ? LICHT : FREI;
    const blink = held ? 1 : offen ? 0.72 + 0.28 * Math.sin(t * 16) : vor > 0 || zeigt ? 0.55 + 0.45 * Math.sin(t * 9) : 0.5 + 0.12 * Math.sin(t * 2.2 + i), r = Q.r;
    /* Nervenstränge zum Rand und nach oben, mit wandernden Lichtpunkten, sobald sich der Knoten füllt */
    const seite = x < 150 ? -1 : x > 250 ? 1 : 0, zx = seite ? W / 2 + seite * (W / 2 + 10) : x + 14, zy = seite ? y - 110 : -10, mx = (x + zx) / 2 + (seite ? 0 : 30), my = seite ? y - 100 : (y + zy) / 2;
    c.strokeStyle = col; c.lineCap = 'round'; for (let k = 0; k < 3; k++) { const u = (k - 1) * 16; c.globalAlpha = (0.16 + 0.3 * vor) * (k === 1 ? 1.3 : 0.8); c.lineWidth = k === 1 ? 3 : 1.6; c.beginPath(); c.moveTo(x + u * 0.8, y - r * 0.9); c.quadraticCurveTo(mx + u, my + u * 0.5, zx + u, zy + u); c.stroke(); }
    if (vor > 0) for (let k = 0; k < 4; k++) { const f = (t * 0.9 + k / 4) % 1, g = 1 - f, px = g * g * zx + 2 * g * f * mx + f * f * x, py = g * g * zy + 2 * g * f * my + f * f * (y - r * 0.9); c.globalAlpha = 0.8 * vor; c.fillStyle = col; c.beginPath(); c.arc(px, py, 2.6, 0, TAU); c.fill(); }
    /* Hof, Boden, Rand */
    glow(c, x, y, r * (1.25 + 0.15 * vor), col, (held ? 0.22 : 0.12) + 0.3 * vor * blink + (offen ? 0.15 : 0));
    c.fillStyle = col; c.globalAlpha = (held ? 0.1 : 0.05) + (offen ? 0.14 * blink : 0.05 * vor); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = col; c.globalAlpha = held ? 0.7 : 0.25 + 0.45 * blink * (vor > 0 || zeigt ? 1 : 0.5); c.lineWidth = 1.8; c.beginPath(); for (let k = 0; k <= 40; k++) { const a = k / 40 * TAU, q = r + 2.2 * Math.sin(a * 7 + t * 1.6 + i * 2); if (k) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else c.moveTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.stroke();
    c.globalAlpha = 0.5; c.lineWidth = 1.2; for (let k = 0; k < 12; k++) { const a = k / 12 * TAU + 0.1 * Math.sin(t + k), l = 5 + 3 * Math.sin(t * 2 + k * 2); c.beginPath(); c.moveTo(x + Math.cos(a) * (r + 3), y + Math.sin(a) * (r + 3)); c.lineTo(x + Math.cos(a + 0.08) * (r + 3 + l), y + Math.sin(a + 0.08) * (r + 3 + l)); c.stroke(); }
    if (vor > 0) { c.globalAlpha = offen ? 1 : 0.85; c.lineWidth = offen ? 6 : 4.5; bogen(c, x, y, r - 6, offen ? cap((b.E.auf[1] - b.t) / (b.E.auf[1] - A), 0, 1) : vor); }
    if (halt > 0 && !held) { c.strokeStyle = '#ffffff'; c.lineWidth = offen ? 5 : 4; c.globalAlpha = 0.2; bogen(c, x, y, r - 15, 1); c.globalAlpha = offen ? 1 : 0.7; bogen(c, x, y, r - 15, cap(halt, 0, 1)); }
    if (held) { c.globalAlpha = 0.9; c.fillStyle = '#e6fffb'; c.font = '800 34px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(h + 1), x, y + 2); c.textBaseline = 'alphabetic'; }
    else { const eigen = !S.p.dead && (S.p.x - x) * (S.p.x - x) + (S.p.y - y) * (S.p.y - y) < r * r; c.globalAlpha = (eigen ? 0.12 : 0.6) * blink; c.strokeStyle = FREI; c.lineWidth = 1.8; c.setLineDash([5, 4]); schiff(c, x, y, KS * 1.15); c.stroke(); c.setLineDash([]); }
  }

  /* Weg eines Durchgangs bis zur Zeit z als Lichtlinie; von = Beginn */
  function weg(c, q, von, z, col, a, breit) {
    if (z - von < 0.1) return; const n = Math.max(2, Math.min(90, Math.ceil((z - von) * 6))); c.strokeStyle = col; c.lineWidth = breit; c.lineCap = c.lineJoin = 'round'; c.globalAlpha = a; c.beginPath();
    for (let i = 0; i <= n; i++) { const o = SP.game.sys.echoOrt(q, von + (z - von) * i / n); if (i) c.lineTo(o[0], o[1]); else c.moveTo(o[0], o[1]); } c.stroke();
  }
  function licht(c, q, t, nr, k) {   // ein Echo: der eigene Umriss aus blassem Türkis
    const x = q.P.x, y = q.P.y; glow(c, x, y, 34 * KS, LICHT, 0.3 * k); c.save(); c.translate(x, y); c.rotate(q.bank * 0.16); schiff(c, 0, 0, KS * 1.05); c.globalAlpha = 0.9 * k; c.fillStyle = '#12595f'; c.fill(); c.globalAlpha = k; c.strokeStyle = LICHT; c.lineWidth = 1.8; c.stroke(); c.restore();
    c.globalAlpha = 0.6 * k; c.fillStyle = LICHT; c.beginPath(); c.moveTo(x - 4, y + 12 * KS); c.lineTo(x, y + (22 + 4 * Math.sin(t * 40)) * KS); c.lineTo(x + 4, y + 12 * KS); c.fill();
    c.globalAlpha = 0.9 * k; c.fillStyle = '#e6fffb'; c.font = '800 12px system-ui, sans-serif'; c.textAlign = 'left'; c.fillText(String(nr + 1), x + 27 * KS, y + 16 * KS); c.globalAlpha = 1;
  }

  gfx.TER.brut = function (c, b, t) {
    const S = SP.game.S; c.globalAlpha = 1;
    if (b.modus !== 'schluss' && b.modus !== 'offen') for (let i = 0; i < b.E.knoten.length; i++) knoten(c, b, i, t);
    if (b.modus === 'flug') for (const q of b.druesen) {   // Drüsen schwellen am Rand an
      const y = q.f * V.H, s = q.x ? -1 : 1, k = q.los ? 1 - 2 * (b.t - q.t) : q.k, r = 8 + 24 * Math.max(0, k); glow(c, q.x, y, r * 2.4, '#ff8ae0', 0.7 * k); c.globalAlpha = 1; c.fillStyle = '#43182f'; c.strokeStyle = '#ffb0ea'; c.lineWidth = 2;
      c.beginPath(); c.ellipse(q.x, y, r, r * 1.25, 0, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#ffe3f6'; c.globalAlpha = Math.max(0, k); c.beginPath(); c.arc(q.x + s * r * 0.62, y, 2 + 4 * Math.max(0, k), 0, TAU); c.fill();
    }
    if (b.modus === 'spul') {   // Gegner und Geschosse dieses Durchgangs laufen als Schatten zurück
      const f = b.film[Math.min(b.film.length - 1, Math.floor(b.z * Q.film))];
      if (f) {
        c.strokeStyle = '#e8c4b8'; c.lineWidth = 1.5; c.globalAlpha = 0.55;
        for (let i = 0; i < f[0].length; i += 3) { const s = gfx.SHAPES[f[0][i]]; if (s) gfx.poly(c, s, f[0][i + 1], f[0][i + 2], SP.SIZE.foe, 0); else { c.beginPath(); c.arc(f[0][i + 1], f[0][i + 2], 13, 0, TAU); } c.stroke(); }
        c.fillStyle = '#e8c4b8'; for (let i = 0; i < f[1].length; i += 2) { c.beginPath(); c.arc(f[1][i], f[1][i + 1], 3, 0, TAU); c.fill(); }
      }
      weg(c, b.reihe, 0, b.z, LICHT, 0.5, 3);
      c.fillStyle = '#ffffff'; for (let k = 0; k < 2; k++) { const x = W / 2 - 24 + 26 * k - 6 * ((t * 3) % 1), y = V.H * 0.2; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(x + 22, y - 16); c.lineTo(x, y); c.lineTo(x + 22, y + 16); c.fill(); }
      c.globalAlpha = 0.09; for (let y = (t * 900) % 26 - 26; y < V.H; y += 26) c.fillRect(0, y, W, 2.5);
    }
    if (b.modus === 'zeigen' && b.neuK >= 0 && b.dauer > Q.kurz) { const u = cap((b.m / b.dauer - 0.12) / 0.6, 0, 1); weg(c, b.echos[b.echos.length - 1], 0, b.E.dauer * u, LICHT, 0.7 * cap((1 - b.m / b.dauer) * 6, 0, 1), 3.4); }
    if (b.modus === 'offen') {   // die Haut öffnet sich: ein Spalt aus Licht wird zum Tor
      const u = cap(b.m / Q.oeffnen, 0, 1), k = u * u * (3 - 2 * u), x = W / 2, y = V.H * 0.3; b.E.knoten.forEach(function (q, i) { const o = SP.game.sys.echoKnoten(b, i); c.strokeStyle = b.voll[i] < b.echos.length ? LICHT : FREI; c.globalAlpha = 0.8 * (1 - u); c.lineWidth = 5; c.beginPath(); c.moveTo(o[0], o[1]); c.lineTo(o[0] + (x - o[0]) * Math.min(1, u * 3), o[1] + (y - o[1]) * Math.min(1, u * 3)); c.stroke(); });
      glow(c, x, y, 60 + 460 * k, '#ffb692', 0.6 * (1 - 0.5 * k)); glow(c, x, y, 30 + 260 * k, '#ffe9dc', 0.75 * (1 - 0.5 * k));
      for (let j = 0; j < 3; j++) { const rx = (14 + 300 * k) * (0.7 + 0.24 * j), ry = (5 + 420 * k) * (0.7 + 0.24 * j); c.globalAlpha = (0.55 - 0.15 * j) * (1 - 0.7 * k); c.strokeStyle = '#ffd3bf'; c.lineWidth = 5 - 1.4 * j; c.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, f = 1 + 0.03 * Math.sin(a * 11 + t * 4 + j) + 0.03 * Math.sin(a * 5 - t * 2); c.lineTo(x + Math.cos(a) * rx * f, y + Math.sin(a) * ry * f); } c.stroke(); }   // Lippen der Öffnung
    }
    if (b.modus === 'schluss') { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) glow(c, W / 2 + Math.sin(i * 2.4) * 130, V.H * (0.15 + 0.17 * i), 190, i % 2 ? '#ffd9c6' : '#ffb89a', 0.13 * b.hell); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 0.14 * b.hell; c.fillStyle = '#ffd9c4'; c.fillRect(0, 0, W, V.H); }
    c.globalAlpha = 1;
    /* Kelch: Bänder von den besetzten Knospen zur Matriarchin */
    if (b.E.boss && S.boss && b.modus === 'flug' && b.t > b.E.auf[0]) { const e = S.boss; b.E.knoten.forEach(function (q, i) { const o = SP.game.sys.echoKnoten(b, i), an = b.kelch || b.voll[i] >= 0; if (!an) return; c.strokeStyle = b.voll[i] >= 0 ? LICHT : FREI; c.globalAlpha = b.kelch ? 0.6 : 0.2; c.lineWidth = b.kelch ? 4 : 2; c.beginPath(); c.moveTo(o[0], o[1] - Q.r); c.quadraticCurveTo(o[0], e.y + 40, e.x, e.y + 20); c.stroke(); }); c.globalAlpha = 1; }
  };
  const vorher = gfx.drawSkill;
  gfx.drawSkill = function (c, S, t) {
    vorher(c, S, t); const b = S.echo; if (!b) return; c.globalCompositeOperation = 'source-over';
    b.echos.forEach(function (q) {
      if (q.weg) return; const zieht = b.modus === 'flug', k = b.modus === 'offen' ? cap(1 - b.m / 2, 0, 1) : b.modus === 'spul' && q.nr === b.echos.length - 1 && b.neuK >= 0 ? cap(b.m / Q.spulen * 1.5 - 0.5, 0, 1) : 1;
      if (zieht) weg(c, q, Math.max(0, b.t - 0.7), b.t, LICHT, 0.35, 5);
      q.licht = k;
    }); c.globalAlpha = 1;
  };
  /* die Lichtschiffe selbst nach allen Effekten, sonst verschwänden sie im eigenen Feuer */
  const einschlaege = gfx.drawEinschlaege;
  gfx.drawEinschlaege = function (c, S) {
    const b = S.echo; if (b && b.echos.length) { c.globalCompositeOperation = 'source-over';
      if (b.modus === 'flug') b.voll.forEach(function (h, i) { if (h < 0) return; const o = SP.game.sys.echoKnoten(b, i), x = o[0] + 44, y = o[1] + 44; c.globalAlpha = 0.9; c.fillStyle = '#0b2b30'; c.strokeStyle = LICHT; c.lineWidth = 1.8; c.beginPath(); c.arc(x, y, 12, 0, TAU); c.fill(); c.stroke(); c.fillStyle = '#e6fffb'; c.font = '800 15px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(h + 1), x, y + 1); c.textBaseline = 'alphabetic'; });   // Nummer am Knoten, auch über dem Feuer lesbar
      b.echos.forEach(function (q) { if (!q.weg && q.licht > 0) { glow(c, q.P.x, q.P.y, 30 * KS, '#03040b', 0.75 * q.licht); licht(c, q, S.t, q.nr, q.licht); } }); c.globalAlpha = 1; c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; }
    einschlaege(c, S);
  };
})();
