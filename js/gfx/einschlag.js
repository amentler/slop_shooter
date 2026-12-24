/* Einschläge am eigenen Schiff (Regel: js/game/einschlag.js): kurze Zeichnungen am Berührungspunkt, je Art eine eigene Form.
   Gezeichnet nach clearHull und unter den Gegnergeschossen; kein Weißblitz, keine Verläufe, höchstens MOST zugleich.
   e: x, y relativ zum Schiff · a Flugrichtung · art · c Farbe · t0 Beginn · s Schild · g Größe · n Streuwert */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, FX = SP.fx, TAU = Math.PI * 2, MOST = 8, KS = SP.SIZE.ship;
  const EIS = '#9fefff', BLITZ = '#c7a6ff', SCHILD = '#6fd8ff';
  const DAUER = { kugel: 0.26, bolzen: 0.22, bombe: 0.34, eis: 0.34, blitz: 0.26, flamme: 0.26, durch: 0.24 };
  let L = [], nr = 0, ton = -9;

  function artVon(b) {
    const g = b.tg || {}, w = b.arm;
    if (g.eis) return 'eis';
    if (g.blitz) return 'blitz';
    if (b.form === 'flame') return 'flamme';
    if (b.glut || (w && w.explode > 0)) return 'bombe';
    return b.look === 'pfeil' || b.look === 'schwer' || (w && b.form === 'bullet') ? 'bolzen' : 'kugel';
  }
  /* Farbe, in der das Geschoss zu sehen war (enemy-shots.js) */
  function farbeVon(b) { return b.form === 'flame' ? b.color : gfx.GEFAHR[b.look] || (b.arm || b.color !== '#ff3d6e' ? gfx.GEFAHR.pfeil : gfx.GEFAHR.kugel); }
  function neu(q) {
    const S = SP.game.S;
    if (L.length && L[0].S !== S) L = [];
    if (L.length >= MOST) L.shift();
    q.S = S; q.t0 = S.t; q.n = ++nr; L.push(q);
  }
  FX.einschlagArt = artVon;
  FX.einschlag = function (b, schild, weh) {
    if (FX.stumm()) return;
    const S = SP.game.S, p = S.p, R = (p.skill === 'schild' ? 30 : schild ? 24 : 11) * KS;
    let x = b.x - p.x, y = b.y - p.y; const l = Math.sqrt(x * x + y * y) || 1;
    if (schild || l > R || l < 5) {   // auf den Schildring bzw. an die Hülle, bei Volltreffern auf der Seite, von der das Geschoss kam
      const v = Math.sqrt(b.vx * b.vx + b.vy * b.vy) || 1, u = l < 5 ? [-b.vx / v, -b.vy / v] : [x / l, y / l], k = schild ? R : Math.min(R, Math.max(6, l));
      x = u[0] * k; y = u[1] * k;
    }
    const art = artVon(b), c = art === 'eis' ? EIS : art === 'blitz' ? BLITZ : farbeVon(b);
    neu({ x: x, y: y, a: Math.atan2(b.vy, b.vx), art: art, c: c, s: schild, g: Math.max(0.8, Math.min(1.7, b.r / 4.5)) });
    if (!schild) for (let i = 0; i < 3; i++) FX.part(FX.SPARK, p.x + x, p.y + y, x * FX.fr(5, 13) + FX.fr(-50, 50), y * FX.fr(5, 13) + FX.fr(-50, 50), FX.fr(0.14, 0.28), { drag: 4, c: '#ffb03d' });
    if (!weh && Math.abs(S.t - ton) > 0.05) { ton = S.t; SP.audio.play(schild ? 'prallSchild' : 'prallHuelle'); }   // echte Treffer klingen schon aus hurt
    if (art === 'bombe') SP.audio.play('boom', { vol: 0.6 });
  };
  /* Strahl oder Welle durch das Schiff: Einschlag auf der Eintrittsseite, Austritt gegenüber */
  FX.durchschuss = function (q, schild) {
    if (FX.stumm()) return;
    const p = SP.game.S.p, a = q.arc ? Math.atan2(p.y - q.y, p.x - q.x) : q.a, R = (schild ? 24 : 11) * KS;
    neu({ x: -Math.cos(a) * R, y: -Math.sin(a) * R, a: a, art: 'durch', c: q.color || '#ff2e86', s: schild, g: q.rail || q.arc ? 1.5 : 1 });
  };

  const ART = {
    /* Kugel platzt: aufgerissener Ring und kurze Splitter */
    kugel: function (c, e, k, g) {
      const r = (4 + 11 * k) * g; c.lineWidth = 2.6 * (1 - k) + 0.6;
      for (let i = 0; i < 3; i++) { const w = e.n + i * TAU / 3; c.beginPath(); c.arc(0, 0, r, w, w + 1.35 * (1 - 0.6 * k)); c.stroke(); }
      strich(c, e, 6, r + 1, 5 * (1 - k) + 1, TAU, 0);
    },
    /* Bolzen zersprüht: schmaler Fächer zurück in die Richtung, aus der er kam */
    bolzen: function (c, e, k, g) { c.lineWidth = 2.4 * (1 - k) + 0.6; strich(c, e, 7, (3 + 17 * k) * g, 8 * (1 - k) + 2, 2.3, e.a + Math.PI); },
    /* Explosion: farbiger Ring, Glutring, Trümmerstriche */
    bombe: function (c, e, k, g) {
      const r = (4 + 17 * Math.sqrt(k)) * g; c.lineWidth = 5 * (1 - k) + 0.8; c.beginPath(); c.arc(0, 0, r, 0, TAU); c.stroke();
      c.strokeStyle = '#ff4a26'; c.lineWidth = 3 * (1 - k) + 0.6; c.beginPath(); c.arc(0, 0, r * 0.62, 0, TAU); c.stroke(); strich(c, e, 8, r * 0.75, 9 * (1 - k) + 2, TAU, 0);
    },
    /* Eis zersplittert: eckige Scherben fliegen auseinander */
    eis: function (c, e, k, g) {
      c.fillStyle = e.c;
      for (let i = 0; i < 7; i++) {
        const w = e.n * 1.7 + i * TAU / 7, d = (4 + (13 + i % 3 * 5) * k) * g, s = (5.4 - i % 3) * (1 - 0.6 * k) * g, x = Math.cos(w) * d, y = Math.sin(w) * d, q = w + 3 * k;
        c.beginPath(); c.moveTo(x + Math.cos(q) * s, y + Math.sin(q) * s); c.lineTo(x + Math.cos(q + 2.5) * s * 0.7, y + Math.sin(q + 2.5) * s * 0.7); c.lineTo(x + Math.cos(q + 3.9) * s * 0.55, y + Math.sin(q + 3.9) * s * 0.55); c.closePath(); c.fill();
      }
    },
    /* Blitz entlädt sich: zwei Zacken laufen vom Einschlag um die Hülle */
    blitz: function (c, e, k) {
      const R = (e.s ? 24 : 14) * KS, w0 = Math.atan2(e.y, e.x), z = Math.floor(k * 5); c.lineWidth = 2.2 * (1 - 0.5 * k);
      for (let s = -1; s <= 1; s += 2) { c.beginPath(); for (let i = 0; i <= 6; i++) { const w = w0 + s * i * 0.42 * Math.min(1, 0.4 + 2 * k), r = R + (i ? ((i * 7 + z * 5 + e.n) % 5 - 2) * 2.2 : 0), x = Math.cos(w) * r - e.x, y = Math.sin(w) * r - e.y; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
    },
    flamme: function (c, e, k, g) { c.lineWidth = 4 * (1 - k) + 0.8; for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.arc(0, 0, (5 + 10 * k) * g, e.a + Math.PI + s * 0.3, e.a + Math.PI + s * 1.7, s < 0); c.stroke(); } },
    /* Durchschlag: Kranz am Eintritt, Strahlen am Austritt */
    durch: function (c, e, k, g) {
      c.lineWidth = 3 * (1 - k) + 0.8; c.beginPath(); c.arc(0, 0, (4 + 9 * k) * g, 0, TAU); c.stroke(); strich(c, e, 5, (4 + 8 * k) * g, 9 * (1 - k) + 2, 2, e.a + Math.PI);
      c.translate(-2 * e.x, -2 * e.y); strich(c, e, 6, (3 + 15 * k) * g, 11 * (1 - k) + 2, 1.5, e.a);
    }
  };
  /* n Striche ab Abstand r mit Länge l, im Bogen b um die Richtung a */
  function strich(c, e, n, r, l, b, a) {
    c.beginPath();
    for (let i = 0; i < n; i++) { const w = a + (b > 6 ? e.n + i / n * TAU : (i / (n - 1) - 0.5) * b), d = r * (0.75 + 0.5 * ((i * 5 + e.n) % 4) / 3), x = Math.cos(w), y = Math.sin(w); c.moveTo(x * d, y * d); c.lineTo(x * (d + l), y * (d + l)); }
    c.stroke();
  }
  gfx.drawEinschlaege = function (c, S) {
    if (!L.length) return;
    const p = S.p; L = L.filter(function (e) { return e.S === S && S.t - e.t0 < DAUER[e.art]; });
    if (p.dead) return;
    c.globalCompositeOperation = 'source-over'; c.lineCap = 'round';
    for (const e of L) {
      const k = Math.max(0, (S.t - e.t0) / DAUER[e.art]), R = Math.sqrt(e.x * e.x + e.y * e.y), w = Math.atan2(e.y, e.x);
      if (e.s) {   // der Schild leuchtet um die Stelle auf
        c.strokeStyle = SCHILD; c.globalAlpha = 0.85 * (1 - k);
        for (let i = 0; i < 2; i++) { const b = (0.35 + 0.7 * k) * (i ? 0.55 : 1); c.lineWidth = i ? 4.5 * (1 - k) + 1 : 2; c.beginPath(); c.arc(p.x, p.y, R + i * 2.5, w - b, w + b); c.stroke(); }
      }
      c.save(); c.translate(p.x + e.x, p.y + e.y); c.globalAlpha = Math.min(1, 1.6 * (1 - k)); c.strokeStyle = e.c; ART[e.art](c, e, k, e.g * (e.s ? 0.85 : 1)); c.restore();
    }
    c.globalAlpha = 1; c.lineCap = 'butt';
  };
  gfx.einschlaege = function () { return L; };   // für den Selbsttest
})();
