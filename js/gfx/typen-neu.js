/* Gestalt der Gegner mit Charakter (Werte: js/data/typen-neu.js, Verhalten: js/game/typen-neu.js): Körper aus vorgezeichneten Teilen wie in enemy-art.js.
   Vorgabe des Auftraggebers: gefährliche Maschinen oder fremde Wesen, keine Comicfiguren. Höchstens ein Sehschlitz, nie Augen, Brauen oder Münder;
   was einer vorhat, zeigen Form, Farbe und Licht. Nur Anzeige. Nach deaths.js laden. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, E = art.enemy, TAU = Math.PI * 2, tone = art.tone, mix = art.mix, MAP = SP.fx.deaths.MAP;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const DUNKEL = '#05070f';
  /* Sehschlitz: w halbe Breite, h halbe Höhe, a = Helligkeit 0 (aus) bis 1 (weiß glühend) */
  function spalt(c, x, y, w, h, rot, col, a) {
    const o = c.globalAlpha; if (a > 0.05) art.glow(c, x, y, w * 1.15, col, 0.5 * a);
    c.save(); c.translate(x, y); if (rot) c.rotate(rot); c.globalAlpha = o * (0.3 + 0.7 * a); c.fillStyle = mix(col, '#ffffff', Math.round(cap(a, 0, 1) * 8) / 10);
    c.beginPath(); c.moveTo(-w, 0); c.lineTo(-w * 0.45, -h); c.lineTo(w * 0.45, -h); c.lineTo(w, 0); c.lineTo(w * 0.45, h); c.lineTo(-w * 0.45, h); c.closePath(); c.fill(); c.restore();
  }
  const kreis = function (n, r, f) { const p = []; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i / n * TAU, q = typeof r === 'function' ? r(i) : r; p.push(Math.cos(a) * q * (f || 1), Math.sin(a) * q); } return p; };

  /* ---------- Puffer: Stachelkugel aus zwölf Panzerplatten. Gemalt in doppelter Größe (Radius 30), weil er sich auf mehr als das Doppelte aufbläst ---------- */
  const PU = SP.ENEMIES.puffer.color, PR = '#ff5a34', PK = 14 / 30, eck = function (i, r) { const a = (i + 0.5) / 12 * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; };
  gfx.SHAPES.puffer = kreis(24, function (i) { return i % 2 ? 13.2 : 16; }); MAP.puffer = 'knall';
  art.part('puffer-s', 54, 54, function (c) {   // Stachelkranz: lange und kurze Dornen mit Grat
    for (let i = 0; i < 12; i++) {
      const l = i % 2 ? 41 : 52; c.save(); c.rotate((i + 0.5) / 12 * TAU);
      art.path(c, [23, -5.4, l, 0, 23, 0]); c.fillStyle = tone(PU, 1); c.fill(); art.path(c, [23, 0, l, 0, 23, 5.4]); c.fillStyle = tone(PU, 0.35); c.fill();
      art.path(c, [23, -5.4, l, 0, 23, 5.4]); c.strokeStyle = '#eaffc0'; c.lineWidth = 1.7; c.stroke(); c.restore();
    }
  });
  function leib(col, hell) {
    return function (c) {
      const um = [], f = []; for (let i = 0; i < 12; i++) { um.push.apply(um, eck(i, 28.6)); const a = (i + 1) / 12 * TAU; f.push([eck(i, 28.6).concat(eck(i + 1, 28.6), eck(i + 1, 15), eck(i, 15)), (0.36 - 0.26 * Math.cos(a - 0.9) + (i % 2 ? 0.16 : 0)) * hell]); }
      art.body(c, um, col, f, null, { mirror: false, lw: 2.6 });
      c.strokeStyle = '#02030a'; c.lineWidth = 2; c.beginPath(); for (let i = 0; i < 12; i++) { const a = eck(i, 15), b = eck(i, 27); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke();
      const k = []; for (let i = 0; i < 12; i++) k.push.apply(k, eck(i, 15)); art.path(c, k); c.fillStyle = DUNKEL; c.fill(); c.strokeStyle = tone(col, 1); c.lineWidth = 1.6; c.stroke();
    };
  }
  art.part('puffer-b', 32, 32, leib(PU, 1)); art.part('puffer-r', 32, 32, leib(PR, 0.7));
  art.part('puffer-g', 32, 32, function (c) {   // Glut in den Fugen: Der Druck steigt
    c.lineCap = 'round'; [['#ff9a3c', 3.4, 0.5], ['#fff3c4', 1.5, 1]].forEach(function (q) { c.strokeStyle = q[0]; c.lineWidth = q[1]; c.globalAlpha = q[2]; c.beginPath(); for (let i = 0; i < 12; i++) { const a = eck(i, 16), b = eck(i, 27.5); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke(); });
  });
  art.part('puffer-t', 8, 15, function (c) { art.body(c, art.mir([0, 12, 3, 5, 6.5, -13, 1.6, -3, 0, -1]), PU, [[[0, 12, 3, 5, 6.5, -13, 1.6, -3], 0.4], [[0, 12, 1.6, -3, 0, -1], 0.2]], null, { lw: 1.4, edge: mix('#070a14', PU, 0.6) }); });
  art.part('puffer-f', 11, 10, function (c) { art.body(c, [-8, 2, 1, 0, 9, -9, 5, 3, -8, 6], PU, [[[-8, 2, 1, 0, 9, -9, 0, 3], 0.45], [[0, 3, 9, -9, 5, 3, -8, 6], 0.2]], [[-8, 4, 9, -9]], { mirror: false, lw: 1.4, edge: mix('#070a14', PU, 0.6) }); });   // Stabilisator, nach hinten gepfeilt
  E.puffer = function (c, e, t, fl) {
    const L = e.luft || { k: 0, soll: 0, zisch: false, wut: 0 }, k = cap(L.k, 0, 1), eng = k > 0.7 ? (k - 0.7) / 0.3 : 0, u = 1 - 0.42 * k;   // u: Leitwerk wächst nicht mit
    c.save(); c.translate(eng * 0.4 * Math.sin(t * 57), 0); c.rotate(0.06 * Math.sin(e.t * 1.9 + e.x0) + (L.zisch ? 0.07 * Math.sin(t * 23) : 0));
    const sw = 0.16 * Math.sin(t * 5 + e.x0);
    art.put(c, 'puffer-t', 0, -13.5 - 3 * u, sw, 0.85 * u, 0.85 * u, fl); art.put(c, 'puffer-f', 13.6 + 3.4 * u, -1, sw - 0.25, 0.85 * u, 0.85 * u, fl); art.put(c, 'puffer-f', -13.6 - 3.4 * u, -1, sw + 0.25, -0.85 * u, 0.85 * u, fl);
    const st = PK * (0.84 + 0.18 * k); art.put(c, 'puffer-s', 0, 0, 0, st, st, fl);
    art.put(c, 'puffer-b', 0, 0, 0, PK, PK, fl);
    if (k > 0.04) { c.globalAlpha = Math.min(1, k * 1.15); art.put(c, 'puffer-r', 0, 0, 0, PK, PK, fl); c.globalAlpha = L.zisch ? 0.35 * k : k * (0.7 + 0.3 * Math.sin(t * (9 + 30 * eng))); art.put(c, 'puffer-g', 0, 0, 0, PK, PK, 0); c.globalAlpha = 1; }
    if (L.zisch) {   // Überdruck entweicht: vier Strahlen aus den Fugen
      c.strokeStyle = '#e8fbff'; c.lineCap = 'round'; c.lineWidth = 1.5 * u;
      for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; for (let q = 0; q < 3; q++) { const f = (t * 4 + q / 3 + i * 0.13) % 1, r = 14 + 15 * f, w = a + (q - 1) * 0.13; c.globalAlpha = 0.9 * (1 - f); c.beginPath(); c.moveTo(Math.cos(w) * r, Math.sin(w) * r); c.lineTo(Math.cos(w) * (r + 6), Math.sin(w) * (r + 6)); c.stroke(); } }
      c.globalAlpha = 1;
    }
    /* Sehschlitz: wird mit dem Druck enger und heller */
    spalt(c, 0, 0, 5 + 0.8 * k, 1.7 - 1.0 * k, 0, k > 0.35 ? '#ffb45a' : PU, L.zisch ? 0.25 : cap(0.5 + 0.5 * k + 0.3 * L.wut + (eng ? 0.2 * Math.sin(t * 61) : 0), 0, 1));
    c.restore();
  };

  /* ---------- Dangler: Spinne am Faden. Gepanzerter Hinterleib mit Warnzeichen, darunter der Kopf, acht Klingenbeine ---------- */
  const DA = SP.ENEMIES.dangler.color, DR = '#ff4660';
  gfx.SHAPES.dangler = kreis(12, 12.5); MAP.dangler = 'verpuffen';
  art.part('dangler', 14, 16, function (c) {
    art.body(c, art.mir([0, 13.5, 2.2, 13, 5.4, 8, 4, 4, 8.6, 1.5, 11, -4.5, 7.5, -11, 2.6, -13.4, 0, -13.4]), DA, [[[0, 13.5, 2.2, 13, 5.4, 8, 4, 4, 0, 5], 0.5], [[4, 4, 8.6, 1.5, 11, -4.5, 4, -4.5, 0, 4], 0.32], [[11, -4.5, 7.5, -11, 2.6, -13.4, 4, -4.5], 0.6], [[0, 4, 4, -4.5, 2.6, -13.4, 0, -13.4], 0.16]], [[4, -4.5, 11, -4.5], [0, 4.6, 4, 4]], { lw: 1.5 });
    c.fillStyle = DR; art.path(c, [-2.9, -10.4, 2.9, -10.4, 0.5, -5.6, 2.9, -0.8, -2.9, -0.8, -0.5, -5.6]); c.fill();   // Sanduhr
  });
  /* Ein Bein als Klinge: Hüfte (x, y), Knie, Spitze; Winkel 0 zeigt nach außen, positiv nach unten */
  function bein(c, x, y, s, a, b, l) {
    const kx = x + s * Math.cos(a) * l, ky = y + Math.sin(a) * l, fx = kx + s * Math.cos(b) * l * 1.35, fy = ky + Math.sin(b) * l * 1.35, nx = -Math.sin(a) * s * 1.2, ny = Math.cos(a) * 1.2, mx = -Math.sin(b) * s * 1.5, my = Math.cos(b) * 1.5;
    c.moveTo(x + nx, y + ny); c.lineTo(kx + mx, ky + my); c.lineTo(fx, fy); c.lineTo(kx - mx, ky - my); c.lineTo(x - nx, y - ny); c.closePath();
  }
  E.dangler = function (c, e, t, fl) {
    const s = e.seil, F = e.sturz, z = e.z || 1, an = s ? s.an : 0, sp = s ? s.spuck : 0, klett = s && s.hoch ? 1 : 0;
    c.lineCap = 'round'; c.lineJoin = 'miter'; c.strokeStyle = '#d8dcff';
    if (s) {   // Faden bis zur Aufhängung
      const ax = (s.ax - e.x) / z, ay = (s.ay - e.y) / z, bg = cap(-s.v * 0.02, -5, 5);
      c.globalAlpha = 0.85; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, -13); c.quadraticCurveTo(ax / 2 + bg, (ay - 13) / 2, ax, ay); c.stroke(); c.globalAlpha = 1;
    } else if (F) {   // der abgerissene Rest
      c.globalAlpha = 0.85; c.lineWidth = 1.1; c.save(); c.rotate(-e.rot); const hx = Math.sin(e.rot) * 13, hy = -Math.cos(e.rot) * 13, l = F.l / z / 4;
      c.beginPath(); c.moveTo(hx, hy); for (let i = 1; i <= 4; i++) c.lineTo(hx + Math.sin(t * 24 - i * 1.4) * 1.6 * i, hy - l * i); c.stroke(); c.restore(); c.globalAlpha = 1;
    }
    c.save(); if (s) c.rotate(-s.w * 0.8); c.translate(0, -2 * an + 2.5 * sp);
    /* Beine: lauernd gespreizt, zum Spucken angezogen, schnellen auseinander, schlagen im Fall ins Leere */
    c.beginPath();
    for (let i = 0; i < 4; i++) for (let q = -1; q <= 1; q += 2) {
      const ph = i * 1.7 + (q > 0 ? 0.9 : 0), wippt = 0.07 * Math.sin(t * 2.2 + ph) + (s ? s.w * q * 0.5 : 0);
      let a = -0.95 + i * 0.42 + wippt, b = 0.85 + i * 0.24 + wippt * 1.4;
      if (an > 0) { a += (-0.75 + i * 0.3 - a) * an; b += (2.2 - i * 0.1 - b) * an; }
      if (sp > 0) { a -= 0.3 * sp; b -= 0.95 * sp; }
      if (klett) { a = -1.25 + i * 0.42 + 0.4 * Math.sin(t * 16 + ph * 2); b = a + 0.9 + 0.5 * Math.cos(t * 16 + ph * 2); }
      if (F) { a = -1.0 + i * 0.6 + 0.6 * Math.sin(t * 23 + ph * 3.1); b = a + 1.0 * Math.sin(t * 27 + ph * 2.3); }
      bein(c, q * (6 - 0.6 * i), -3 + i * 3.4, q, a, b, 10 - 0.5 * i);
    }
    c.fillStyle = tone(DA, 0.7); c.fill(); c.strokeStyle = mix('#070a14', DA, 0.9); c.lineWidth = 0.9; c.stroke();
    art.put(c, 'dangler', 0, 0, 0, 1 + 0.05 * an, 1 - 0.05 * an, fl);
    /* Licht: Warnzeichen und Schlitze glühen vor dem Spucken auf; im Fall ist es aus, nur ein Rest flackert */
    if (an > 0.05) art.glow(c, 0, -5.6, 4 + 7 * an, DR, an);
    const hell = F ? (Math.sin(t * 37) > 0.6 ? 0.5 : 0.05) : cap(0.55 + 0.45 * an + sp, 0, 1);
    if (F) { c.globalAlpha = 0.6; c.fillStyle = DUNKEL; art.path(c, [-2.9, -10.4, 2.9, -10.4, 0.5, -5.6, 2.9, -0.8, -2.9, -0.8, -0.5, -5.6]); c.fill(); c.globalAlpha = 1; }
    for (let q = -1; q <= 1; q += 2) spalt(c, q * 2.5, 8.6, 2.2, 0.8, q * -0.6, DR, hell);
    if (sp > 0) art.glow(c, 0, 14, 7 * sp, '#dfe8ff', sp);
    c.restore();
  };
  E.danglerfaden = function () { };   // zeichnet die Spinne mit

  /* ---------- Angler: Jäger aus der Tiefe, gebaut wie eine Fangfalle: zwei gezahnte Kiefer unter einer Panzerhaube, davor der Köder ---------- */
  const AN = SP.ENEMIES.angler.color, AT = '#ff5a3c';
  gfx.SHAPES.angler = art.mir([0, 21, 12, 19, 21, 11, 24, 0, 20, -12, 11, -20, 5, -21, 9, -30, 0, -26]); MAP.angler = 'mehrfach';
  const zaehne = function (c, l, s) { l.forEach(function (z) { art.path(c, [z[0] - z[2], z[1], z[0], z[1], z[0] + z[4], z[1] + s * z[3]]); c.fillStyle = '#e6eeff'; c.fill(); art.path(c, [z[0], z[1], z[0] + z[2], z[1], z[0] + z[4], z[1] + s * z[3]]); c.fillStyle = '#7f93c8'; c.fill(); }); };
  art.part('angler-o', 28, 33, function (c) {   // Haube mit Rückendorn und oberer Zahnreihe
    art.body(c, art.mir([0, 0, 8, 2, 16, 5, 24, 14, 27, -1, 19, -14, 10, -19, 4, -22, 7, -31, 0, -26]), AN, [[[0, 0, 8, 2, 16, 5, 24, 14, 27, -1, 14, -6, 0, -3], 0.42], [[27, -1, 19, -14, 10, -19, 6, -10, 14, -6], 0.24], [[0, -3, 14, -6, 6, -10, 0, -12], 0.12], [[0, -12, 6, -10, 10, -19, 4, -22, 0, -20], 0.5], [[4, -22, 7, -31, 0, -26, 0, -20], 0.32]], [[14, -6, 27, -1], [10, -19, 6, -10], [16, 5, 14, -6]], { lw: 1.7 });
    zaehne(c, [[-20, 9.4, 2.6, 9, 1.2], [-12.4, 3.6, 2.9, 10, 0.8], [-4.8, 1, 2.7, 8, 0.4], [4.8, 1, 2.7, 8, -0.4], [12.4, 3.6, 2.9, 10, -0.8], [20, 9.4, 2.6, 9, -1.2]], 1);
  });
  art.part('angler-u', 27, 16, function (c) {   // Unterkiefer, weit vorgeschoben
    art.body(c, art.mir([0, 9, 6, 8, 13, 14, 21, 12, 23, 4, 16, 3, 8, -1, 0, -3]), AN, [[[0, 9, 6, 8, 8, -1, 0, -3], 0.5], [[6, 8, 13, 14, 21, 12, 23, 4, 16, 3, 8, -1], 0.3]], [[8, -1, 6, 8], [16, 3, 13, 14]], { lw: 1.7 });
    zaehne(c, [[-16.2, 3.4, 2.6, 8, 0.4], [-8.6, -0.4, 2.8, 9, 0.2], [0, -2.6, 2.6, 7, 0], [8.6, -0.4, 2.8, 9, -0.2], [16.2, 3.4, 2.6, 8, -0.4]], -1);
  });
  art.part('angler-f', 13, 11, function (c) { art.body(c, [-9, -2, 11, -9, 5, -1, 9, 6, 0, 3, -9, 3], AN, [[[-9, -2, 11, -9, 5, -1, -9, 0], 0.5], [[-9, 0, 5, -1, 9, 6, 0, 3, -9, 3], 0.24]], [[-9, 0, 5, -1]], { mirror: false, lw: 1.5 }); });
  E.angler = function (c, e, t, fl) {
    const S = SP.game.S, M = e.maul || { k: 0, wach: 0, lx: 0, ly: 42, zu: -1, satt: 0 }, biss = M.zu >= 0 ? 1 : 0, satt = M.satt > 0, mahlt = satt ? Math.max(0, Math.sin(t * 13)) * Math.min(1, M.satt) : 0;
    const sicht = 0.3 + 0.7 * Math.max(M.wach, fl), auf = biss ? 1.25 : satt ? 0.1 * mahlt : 0.08 + 0.92 * M.k, vor = biss ? 9 : 0;
    c.save(); c.translate(0, vor); c.rotate(0.04 * Math.sin(e.t * 1.3)); c.globalAlpha = sicht;
    const fw = 0.16 * Math.sin(t * (3 + 5 * M.wach)); art.put(c, 'angler-f', 29, -5, fw, 1, 1, fl); art.put(c, 'angler-f', -29, -5, -fw, -1, 1, fl);
    if (auf > 0.12) { c.fillStyle = '#12020a'; art.path(c, [0, -2, 20, 9, 18, 13 + 14 * auf, 0, 8 + 14 * auf, -18, 13 + 14 * auf, -20, 9]); c.fill(); art.glow(c, 0, 7 + 7 * auf, 15 * auf, AT, 0.75 * auf); }   // Schlund: Glut
    art.put(c, 'angler-u', 0, 10 + 14 * auf, 0, 1, 1, fl); art.put(c, 'angler-o', 0, -3 * auf, 0, 1, 1, fl);
    /* ein geknickter Sehspalt unter der Haube: glimmt im Dunkeln, glüht beim Zuschnappen */
    c.globalAlpha = 0.55 + 0.45 * M.wach; for (let q = -1; q <= 1; q += 2) spalt(c, q * 4.6, -7.6 - 3 * auf, 5.4, 0.8 + 0.5 * M.k, q * -0.34, biss || M.k > 0.3 ? AT : '#9fd0ff', satt ? 0.2 : cap(0.35 + 0.65 * M.k + biss, 0, 1));
    c.restore();
    if (satt && M.satt > 0.45) return;
    /* Ausleger und Köder: eine Münze wie alle anderen, nur dass sie flackert und an einem Seil hängt */
    const k = satt ? 1 - M.satt / 0.45 : 1, fl2 = (t * 0.9 + e.x0) % 2.3, aus = fl2 < 0.07 || (fl2 > 0.16 && fl2 < 0.21) ? 0.35 : 1;
    c.globalAlpha = 0.35 + 0.4 * M.wach; c.strokeStyle = '#9ab8ff'; c.lineWidth = 1.5; c.lineCap = 'round'; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(4, -21 + vor); c.lineTo(22, -29 + vor); c.lineTo(34, -8 + vor); c.stroke(); c.lineWidth = 0.9; c.beginPath(); c.moveTo(34, -8 + vor); c.lineTo(M.lx, M.ly - 6); c.stroke();
    c.globalAlpha = aus * k; const art2 = SP.coinKind(Math.max(SP.COINS.round, 12 * (S.L.creditMul || 1))); gfx.drawCoin(c, M.lx, M.ly, art2, t * 3 + e.x0, 1.7 * k); c.globalAlpha = 1;
  };

  /* ---------- Parrot: Raubvogel aus Metall. Der Hakenschnabel ist eine Greifzange, das Magazin darunter zeigt jeden geschluckten Schuss ---------- */
  const PG = SP.ENEMIES.parrot.color, PM = '#ff9a3c';
  gfx.SHAPES.parrot = art.mir([0, 18, 9, 16, 15, 9, 17, -1, 13, -12, 6, -17, 0, -18]); MAP.parrot = 'verpuffen';
  art.part('parrot-b', 19, 23, function (c) {   // Schädelhaube mit zwei Hörnern, zugleich der Rumpf
    art.body(c, art.mir([0, 12, 6, 9, 11, 1, 12, -7, 17, -21, 7.5, -13, 3, -15, 0, -13]), PG, [[[0, 12, 6, 9, 11, 1, 5, -3, 0, 0], 0.26], [[11, 1, 12, -7, 7.5, -13, 5, -3], 0.5], [[12, -7, 17, -21, 7.5, -13], 0.75], [[7.5, -13, 3, -15, 0, -13, 0, 0, 5, -3], 0.36]], [[5, -3, 11, 1], [5, -3, 7.5, -13], [12, -7, 7.5, -13]], { lw: 1.6 });
  });
  art.part('parrot-w', 23, 19, function (c) {   // Schwinge aus einem Stück, Hinterkante gezahnt, Gelenk links
    art.body(c, [-16, -4, -5, -13, 6, -14, 21, 14, 12, 5, 11, 15, 5, 4, 2, 12, -4, 3, -16, 5], PG, [[[-16, -4, -5, -13, 6, -14, 3, -6, -6, -3, -16, 0], 0.7], [[6, -14, 21, 14, 12, 5, 3, -6], 0.48], [[-16, 0, -6, -3, 3, -6, 12, 5, 11, 15, 5, 4, 2, 12, -4, 3, -16, 5], 0.2]], [[-6, -3, -4, 3], [3, -6, 5, 4], [3, -6, 12, 5], [-16, 0, 3, -6]], { mirror: false, lw: 1.6 });
  });
  art.part('parrot-z', 11, 14, function (c) {   // rechte Hälfte der Zange, Drehpunkt oben Mitte
    art.body(c, [0, -9, 5, -8, 7.6, -2, 6.4, 5, 0.6, 14, 0, 14, 0, -9], '#dff0d0', [[[0, -9, 5, -8, 7.6, -2, 0, 1], 0.8], [[7.6, -2, 6.4, 5, 0.6, 14, 0, 14, 0, 1], 0.36]], [[0, 1, 7.6, -2]], { mirror: false, lw: 1.5 });
  });
  const LAGER = [[0, 0], [-1, 0], [1, 0], [-0.5, 1], [0.5, 1], [-0.5, -1], [0.5, -1], [0, 2], [0, -2]];
  E.parrot = function (c, e, t, fl) {
    const K = e.kropf || { art: 'zu', n: 0, spei: 0, auf: 0, leer: 0, gulp: 0, ruck: 0, t: 1 }, laedt = K.art === 'kauen', drin = K.n - K.spei, f = t * (laedt ? 20 : 11) + e.x0, sch = 0.38 * Math.sin(f), a = K.auf;
    c.save(); c.translate(laedt ? 0.4 * Math.sin(t * 52) : 0, 1.2 * Math.cos(f) - 2.5 * K.ruck); c.rotate(cap(e.vx * 0.0016, -0.14, 0.14));
    art.put(c, 'parrot-w', 24, -1, sch, 1, 1, fl); art.put(c, 'parrot-w', -24, -1, -sch, -1, 1, fl);
    /* Magazin: Sechseck unter dem Rumpf, je Schuss eine Patrone in fester Lage */
    if (drin > 0) {
      const r = 9 + 3.5 * Math.min(1, drin / 6) + K.gulp, y = 15 + 5 * a; art.path(c, [0, y - r, r * 0.87, y - r / 2, r * 0.87, y + r / 2, 0, y + r, -r * 0.87, y + r / 2, -r * 0.87, y - r / 2]); c.globalAlpha = 0.6; c.fillStyle = '#1c0f06'; c.fill(); c.globalAlpha = 1; c.strokeStyle = laedt ? '#ffe8c8' : PM; c.lineWidth = laedt ? 1.8 : 1.3; c.stroke();
      for (let i = 0; i < drin; i++) { const p = LAGER[i % 9], x = p[0] * 4.6, v = y + 1.5 + p[1] * 3.9; c.fillStyle = PM; art.path(c, [x, v - 2.5, x + 1.9, v, x, v + 2.5, x - 1.9, v]); c.fill(); c.fillStyle = '#ffffff'; c.fillRect(x - 0.6, v - 0.8, 1.2, 1.6); }
    }
    art.put(c, 'parrot-b', 0, 0, 0, 1, 1, fl);
    if (a > 0.05) { c.fillStyle = DUNKEL; art.path(c, [0, -4, 7 * a, 4, 4 * a, 12, -4 * a, 12, -7 * a, 4]); c.fill(); art.glow(c, 0, 5, 7 * a, PM, 0.9 * a); }   // offener Schlund saugt
    for (let q = -1; q <= 1; q += 2) { c.save(); c.translate(0, -3); c.rotate(-q * 0.7 * a); c.translate(q * 1.2 * a, 7); art.put(c, 'parrot-z', 0, 0, 0, q, 1, fl); c.restore(); }
    /* Sehschlitze: offen gierig, beim Laden glühend, leer ausgegangen fast aus */
    for (let q = -1; q <= 1; q += 2) spalt(c, q * 7.2, -6.4, 3.4, 0.9, q * -0.6, laedt || a > 0.5 ? PM : '#eaffc0', K.leer > 0.2 && K.art === 'zu' ? 0.15 : laedt ? 1 : 0.6 + 0.4 * a);
    c.restore();
  };

  /* ---------- Cuckoo: gepanzertes Uhrwerk mit Pendelklinge. Hinter dem Schott liegt eine Lanze auf einer Feder, geformt wie ein Vogelschädel ---------- */
  const CU = SP.ENEMIES.cuckoo.color, CR = '#ff4a34', CV = '#9fd4ff';
  gfx.SHAPES.cuckoo = art.mir([0, 19, 16, 19, 16, -4, 22, -7, 0, -28]); MAP.cuckoo = 'zersplittern';
  art.part('cuckoo-h', 25, 32, function (c) {
    art.body(c, art.mir([0, 20, 9, 20, 16, 13, 14, 2, 17, -8, 0, -22]), CU, [[[0, 20, 9, 20, 16, 13, 14, 2, 0, 6], 0.3], [[14, 2, 17, -8, 0, -22, 0, 6], 0.45]], [[8, 7, 14, 2], [9, 20, 8, 7]], { lw: 1.7 });
    art.body(c, art.mir([0, -30, 6, -21, 23, -11, 19, -2, 15, -8, 0, -18]), CU, [[[0, -30, 6, -21, 0, -18], 0.95], [[6, -21, 23, -11, 19, -2, 15, -8, 0, -18], 0.65]], [[6, -21, 5, -15], [15, -15, 15, -8]], { lw: 1.7 });   // Haube
    const z = kreis(12, 11.4); for (let i = 1; i < z.length; i += 2) z[i] -= 4.5; art.path(c, z); c.fillStyle = DUNKEL; c.fill(); c.strokeStyle = '#ffe2b8'; c.lineWidth = 1.6; c.stroke();
    c.lineWidth = 1.2; c.beginPath(); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = i % 3 ? 9.4 : 7.6; c.moveTo(Math.cos(a) * q, -4.5 + Math.sin(a) * q); c.lineTo(Math.cos(a) * 10.4, -4.5 + Math.sin(a) * 10.4); } c.stroke();
  });
  art.part('cuckoo-t', 6, 7, function (c) { art.body(c, [-4, -5, 4, -5, 4, 5, -1, 5, -4, 2], CU, [[[-4, -5, 4, -5, 4, 5], 0.6]], [[-2, 0, 4, 0]], { mirror: false, lw: 1.2 }); });   // Schott
  art.part('cuckoo-p', 14, 19, function (c) { c.strokeStyle = CU; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -16); c.lineTo(0, 5); c.stroke(); art.body(c, art.mir([0, 2, 2.4, 6, 12, 1, 9, 11, 0, 17]), '#ffe2b8', [[[0, 2, 2.4, 6, 12, 1, 7, 8, 0, 11], 0.35], [[12, 1, 9, 11, 0, 17, 0, 11, 7, 8], 0.95]], null, { lw: 1.3 }); });   // Pendelklinge
  art.part('cuckoo-v', 19, 18, function (c) {   // Lanzenkopf mit zwei Klingenflügeln
    art.body(c, art.mir([0, 16, 3, 7, 7, 3, 9, -2, 17, -12, 7, -8, 3.4, -11, 0, -9]), CV, [[[0, 16, 3, 7, 7, 3, 0, 1], 0.95, '#ffffff'], [[7, 3, 9, -2, 7, -8, 3.4, -11, 0, -9, 0, 1], 0.42], [[9, -2, 17, -12, 7, -8], 0.75]], [[0, 1, 7, 3], [7, -8, 9, -2]], { lw: 1.6 });
  });
  E.cuckoo = function (c, e, t, fl) {
    const S = SP.game.S, U = e.uhr || { n: 0, i: 0, k: 1, lang: 0, bereit: 0, raus: 0, s: 1, v: 0 }, f = e.def.feder, b = U.bereit, da = U.lang > 0.05, auf = da ? 1 : 0.5 * b, takt = U.k < 1 ? Math.sin(U.k * Math.PI) : 0;
    c.save(); c.translate(b * 1.1 * Math.sin(t * 71), da ? -3 * Math.min(1, Math.max(0, U.raus - 1.1) * 4) : -2 * takt); c.rotate(U.s * 0.06 * takt);
    const pw = 0.55 * Math.cos(t * (b ? 12 : 3.14)); art.put(c, 'cuckoo-p', -Math.sin(pw) * 16, 17 + Math.cos(pw) * 14, pw, 1, 1, fl);
    art.put(c, 'cuckoo-h', 0, 0, 0, 1, 1, fl);
    c.fillStyle = DUNKEL; c.fillRect(-7.6, 8.4, 15.2, 10.6); if (auf > 0) art.glow(c, 0, 14, 5 + 6 * auf, CR, 0.9 * auf);   // Schacht glüht
    for (let q = -1; q <= 1; q += 2) art.put(c, 'cuckoo-t', q * (3.9 + 5.4 * auf), 13.7, 0, q * (1 - 0.5 * auf), 1, fl);
    /* Zifferblatt: Die Zeiger rücken je Schlag und springen vor dem Stoß auf zwölf; das Blatt wird rot */
    const heiss = Math.max(b, da ? 1 : 0), w1 = (1 - heiss) * (e.t * 0.5 + e.x0) % TAU, w2 = (1 - heiss) * ((U.n % 12) / 12 * TAU);
    if (heiss > 0.05) art.glow(c, 0, -4.5, 13, CR, 0.7 * heiss);
    c.strokeStyle = heiss > 0.4 ? '#ffffff' : '#ffd36a'; c.lineCap = 'butt'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -4.5); c.lineTo(Math.sin(w2) * 5.6, -4.5 - Math.cos(w2) * 5.6); c.moveTo(-Math.sin(w1) * 2.5, -4.5 + Math.cos(w1) * 2.5); c.lineTo(Math.sin(w1) * 8.8, -4.5 - Math.cos(w1) * 8.8); c.stroke();
    if (e.block && e.blockT > S.t) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.globalAlpha = 0.9; art.path(c, art.mir([0, -30, 6, -21, 23, -11, 19, -2, 14, 2, 16, 13, 9, 20])); c.stroke(); c.globalAlpha = 1; }   // prallt ab
    c.restore();
    if (!da) return;
    /* Feder und Lanze */
    const y1 = 14 + U.lang * f.weit, n = 16, wipp = U.raus > 0 ? cap(U.v * 0.05, -1, 1) : 0;
    c.lineJoin = 'miter'; c.beginPath(); c.moveTo(0, 14); for (let i = 1; i < n; i++) c.lineTo(i % 2 ? 4.6 : -4.6, 14 + (y1 - 22) * i / n); c.lineTo(0, y1 - 8); c.strokeStyle = '#2a3350'; c.lineWidth = 3.6; c.stroke(); c.strokeStyle = '#cfdcff'; c.lineWidth = 1.5; c.stroke();
    c.save(); c.translate(0, y1); c.scale(1 - 0.08 * wipp, 1 + 0.14 * wipp); art.put(c, 'cuckoo-v', 0, 0, 0, 1, 1, fl);
    for (let q = -1; q <= 1; q += 2) spalt(c, q * 3.6, -2.4, 2.6, 0.8, q * -0.7, CR, U.raus > 0 ? 1 : 0.4);
    c.restore();
  };
})();
