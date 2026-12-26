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

  const licht = function (c, l) { c.fillStyle = '#ffffff'; l.forEach(function (d) { c.fillRect(d[0] - 0.8, d[1] - 0.8, 1.6, 1.6); c.fillRect(-d[0] - 0.8, d[1] - 0.8, 1.6, 1.6); }); };   // Positionslichter
  const kern = function (c, x, y, r, col, a) { art.path(c, kreis(8, r)); c.save(); c.translate(x, y); art.path(c, kreis(8, r)); c.fillStyle = DUNKEL; c.fill(); c.strokeStyle = col; c.lineWidth = 1.3; c.stroke(); c.restore(); if (a > 0.03) art.glow(c, x, y, r * 1.5, col, a); };

  /* ---------- Puffer: gedrungenes Panzerschiff aus vier Platten um einen Reaktor. Unter Beschuss fahren die Platten auseinander, dazwischen kommen acht Stachelrohre heraus ----------
     e.r wächst beim Aufblasen auf mehr als das Doppelte, die ganze Zeichnung mit. Damit die Platten wirklich auseinanderfahren und nicht bloß wachsen, schrumpfen sie hier im Gegenzug */
  const PU = SP.ENEMIES.puffer.color, PR = '#ff5a34';
  gfx.SHAPES.puffer = art.mir([0, 17, 5, 14, 9, 8.5, 15, 6, 16.5, -2, 12.5, -10, 7.5, -10.5, 6, -15.5, 0, -14]); MAP.puffer = 'knall';
  [['', PU], ['-r', PR]].forEach(function (q) {
    const col = q[1];
    art.part('puffer-n' + q[0], 11, 18, function (c) {   // Bugplatte mit Cockpit
      art.body(c, art.mir([0, 17, 5, 14, 9.4, 7, 7.4, 1.4, 3, 3.4, 0, 3.4]), col, [[[0, 17, 5, 14, 3.4, 8, 0, 9], 0.8], [[5, 14, 9.4, 7, 7.4, 1.4, 3.4, 8], 0.5], [[3.4, 8, 7.4, 1.4, 3, 3.4, 0, 3.4, 0, 9], 0.28]], [[3.4, 8, 9.4, 7], [3.4, 8, 5, 14]], { lw: 1.5 });
    });
    art.part('puffer-p' + q[0], 18, 12, function (c) {   // rechte Flankenplatte
      art.body(c, [5.4, -8.6, 12.4, -10, 16.6, -3, 15.4, 6, 9.8, 9, 8.6, 1.4, 5.4, -2], col, [[[5.4, -8.6, 12.4, -10, 11, -2, 5.4, -2], 0.62], [[12.4, -10, 16.6, -3, 15.4, 6, 11, -2], 0.42], [[11, -2, 15.4, 6, 9.8, 9, 8.6, 1.4, 5.4, -2], 0.26]], [[11, -2, 12.4, -10], [11, -2, 15.4, 6], [11, -2, 8.6, 1.4]], { mirror: false, lw: 1.5 });
      c.fillStyle = '#ffffff'; c.fillRect(13, -5.4, 1.6, 1.6);
    });
    art.part('puffer-h' + q[0], 11, 18, function (c) {   // Heckplatte mit zwei Düsen
      art.body(c, art.mir([0, -3.4, 4, -4, 8, -9, 7.4, -15.4, 3, -16, 2, -13, 0, -13]), col, [[[0, -3.4, 4, -4, 8, -9, 0, -9], 0.34], [[0, -9, 8, -9, 7.4, -15.4, 3, -16, 2, -13, 0, -13], 0.2]], [[0, -9, 8, -9], [2, -13, 2, -9]], { lw: 1.5 });
      c.fillStyle = DUNKEL; c.fillRect(3.4, -15.4, 3.2, 2); c.fillRect(-6.6, -15.4, 3.2, 2);
    });
  });
  art.part('puffer-s', 9, 4, function (c) {   // Stachelrohr, Spitze rechts
    art.body(c, [-8, -2, 1, -2, 1, -1.4, 8, 0, 1, 1.4, 1, 2, -8, 2], '#dfe9c8', [[[-8, -2, 1, -2, 1, 0, -8, 0], 0.7], [[1, -1.4, 8, 0, 1, 0], 1]], [[-3, -2, -3, 2], [1, -2, 1, 2]], { mirror: false, lw: 1 });
  });
  E.puffer = function (c, e, t, fl) {
    const L = e.luft || { k: 0, zisch: false, wut: 0 }, k = cap(L.k, 0, 1), eng = k > 0.7 ? (k - 0.7) / 0.3 : 0, u = (1 + 0.42 * k) / (1 + 1.14 * k), puls = 0.5 + 0.5 * Math.sin(t * (6 + 26 * eng));
    c.save(); c.translate(eng * 0.3 * Math.sin(t * 57), 0); c.rotate(0.05 * Math.sin(e.t * 1.9 + e.x0) + (L.zisch ? 0.05 * Math.sin(t * 23) : 0));
    const dh = 5 * k; art.flame(c, 'puffer', -5 * u, -11.5 * u - dh, 0.85 * u, 0.85 * u, t); art.flame(c, 'puffer', 5 * u, -11.5 * u - dh, 0.85 * u, 0.85 * u, t);
    /* Reaktor mit vier Streben zu den Platten */
    if (k > 0.02) {
      c.strokeStyle = tone(PU, 0.8); c.lineWidth = 2.6 * u; c.beginPath(); c.moveTo(-11, 0); c.lineTo(11, 0); c.moveTo(0, -11); c.lineTo(0, 11); c.stroke();
      for (let i = 0; i < 8; i++) { const w = (i >> 1) * TAU / 4 + TAU / 8 + (i % 2 ? 1 : -1) * (0.13 + 0.05 * k), r = 3 + 9.6 * k; art.put(c, 'puffer-s', Math.cos(w) * r, Math.sin(w) * r, w, 0.95 * u, 0.95 * u, fl); }
    }
    kern(c, 0, 0, 3.4 + 4.2 * k, k > 0.3 ? '#ff8a3c' : PU, L.zisch ? 0.3 : 0.35 + 0.45 * k + 0.2 * puls * k);
    if (k > 0.3 && !L.zisch) art.glow(c, 0, 0, (2 + 4.4 * k) * (0.9 + 0.1 * puls), '#fff0c0', k);
    if (L.zisch) {   // Überdruck entweicht durch die Fugen
      c.strokeStyle = '#e8fbff'; c.lineCap = 'round'; c.lineWidth = 1.4 * u;
      for (let i = 0; i < 4; i++) { const a = (i + 0.5) / 4 * TAU; for (let q = 0; q < 3; q++) { const f = (t * 4 + q / 3 + i * 0.13) % 1, r = 13 + 15 * f, w = a + (q - 1) * 0.13; c.globalAlpha = 0.9 * (1 - f); c.beginPath(); c.moveTo(Math.cos(w) * r, Math.sin(w) * r); c.lineTo(Math.cos(w) * (r + 6), Math.sin(w) * (r + 6)); c.stroke(); } }
      c.globalAlpha = 1;
    }
    for (let i = 0; i < 2; i++) {   // Platten, darüber dieselben in Glutrot
      if (i) { if (k < 0.04) break; c.globalAlpha = Math.min(1, k * 1.1); }
      const z = i ? '-r' : ''; art.put(c, 'puffer-h' + z, 0, -dh, 0, u, u, fl); art.put(c, 'puffer-p' + z, 6.4 * k, 0, 0, u, u, fl); art.put(c, 'puffer-p' + z, -6.4 * k, 0, 0, -u, u, fl); art.put(c, 'puffer-n' + z, 0, 5.4 * k, 0, u, u, fl);
    }
    c.globalAlpha = 1;
    spalt(c, 0, 10.4 * u + 5.4 * k, 3.2 * u, 1 * u, 0, k > 0.35 ? '#ffb45a' : '#eaffc0', L.zisch ? 0.3 : cap(0.6 + 0.4 * k + 0.3 * L.wut, 0, 1));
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

  /* ---------- Angler: Fangschiff. Am Bug zwei lange Greifzangen, die um den Köder herum zuschnappen; er hängt an einem Ausleger genau zwischen ihren Spitzen ---------- */
  const AN = SP.ENEMIES.angler.color, AT = '#ff5a3c';
  gfx.SHAPES.angler = art.mir([0, 19, 5, 15, 8, 8, 17, 7, 23, -3, 20, -17, 13, -22, 8, -17, 4, -21, 0, -21]); MAP.angler = 'mehrfach';
  art.part('angler-b', 25, 24, function (c) {   // Rumpf: schmaler Bug, breite Schultern mit den Gelenken, zwei Triebwerksblöcke
    art.body(c, art.mir([0, 19, 5, 15, 8, 8, 17, 7, 23, -3, 20, -17, 13, -22, 8, -17, 4, -21, 0, -21]), AN, [[[0, 19, 5, 15, 3.6, 5, 0, 6], 0.78], [[5, 15, 8, 8, 7, -3, 3.6, 5], 0.5], [[8, 8, 17, 7, 23, -3, 7, -3], 0.6], [[7, -3, 23, -3, 20, -17, 13, -22, 8, -17], 0.42], [[0, 6, 3.6, 5, 7, -3, 8, -17, 4, -21, 0, -21], 0.2]], [[7, -3, 23, -3], [3.6, 5, 7, -3], [13, -22, 13, -3], [0, -12, 7.6, -12]], { lw: 1.7 });
    licht(c, [[20, -5.6], [17, -15]]); c.fillStyle = tone(AN, 0.9); c.fillRect(-3, -17, 6, 1.4); c.fillRect(-3, -14.4, 6, 1.4);
  });
  art.part('angler-z', 14, 40, function (c) {   // rechte Zange, Gelenk im Ursprung, Greiffläche innen
    art.body(c, [-4, -4, 3, -5, 9, 6, 11, 18, 7, 29, -3, 37, -5.6, 35, 0.6, 26.6, 4, 17, 2.6, 8, -4, 4], AN, [[[-4, -4, 3, -5, 9, 6, 2.6, 8, -4, 4], 0.62], [[9, 6, 11, 18, 4, 17, 2.6, 8], 0.45], [[11, 18, 7, 29, 0.6, 26.6, 4, 17], 0.62], [[7, 29, -3, 37, -5.6, 35, 0.6, 26.6], 0.85]], [[2.6, 8, 9, 6], [4, 17, 11, 18], [0.6, 26.6, 7, 29]], { mirror: false, lw: 1.6 });
    c.strokeStyle = '#dfe9ff'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 0, 2.6, 0, TAU); c.fillStyle = DUNKEL; c.fill(); c.stroke();
  });
  E.angler = function (c, e, t, fl) {
    const S = SP.game.S, q = e.def.koeder, M = e.maul || { k: 0, wach: 0, lx: 0, ly: 42, zu: -1, satt: 0 }, biss = M.zu >= 0 ? 1 : 0, satt = M.satt > 0, blitz = satt ? cap(1 - (q.satt - M.satt) / 0.35, 0, 1) : 0, vor = biss ? 9 : satt ? 9 * blitz : 0;
    /* Zangen: auf der Lauer halb offen, spreizen sich, je näher jemand kommt, schnappen zu, halten fest und öffnen am Ende langsam wieder */
    const w = satt ? 0.27 + (M.satt < 0.6 ? (1 - M.satt / 0.6) * -0.45 : 0.015 * Math.sin(t * 31)) : biss ? -0.62 + 0.89 * cap(1 - M.zu / q.schnapp, 0, 1) : -0.18 - 0.4 * M.k + (M.k > 0.5 ? 0.012 * Math.sin(t * 67) : 0);
    c.save(); c.translate(0, vor); c.rotate(0.03 * Math.sin(e.t * 1.3)); const sicht = 0.34 + 0.66 * Math.max(M.wach, fl); c.globalAlpha = sicht;
    for (let i = -1; i <= 1; i++) art.flame(c, 'angler', i * 14, i ? -10 : -13, i ? 1.4 : 0.9, (i ? 0.95 : 0.75) + 0.8 * biss, t);
    /* Ausleger: starrer Doppelarm vom Bug nach vorn */
    c.strokeStyle = '#9ab8ff'; c.lineWidth = 1.5; c.lineJoin = 'miter'; c.beginPath(); c.moveTo(-2.6, 15); c.lineTo(0, 31); c.lineTo(2.6, 15); c.moveTo(-1.6, 21); c.lineTo(1.6, 21); c.stroke();
    for (let s = -1; s <= 1; s += 2) {
      c.save(); c.translate(s * 13, 3); c.rotate(s * w); art.put(c, 'angler-z', 0, 0, 0, s, 1, fl);
      const hot = biss || blitz ? 1 : M.k; if (hot > 0.05) { art.glow(c, s * 2.2, 26.6, 2.4 + 1.4 * hot, AT, hot); art.glow(c, s * -3.4, 34.6, 2.6 + 2.4 * hot, AT, hot); }   // Fangfeld lädt
      c.restore();
    }
    art.put(c, 'angler-b', 0, 0, 0, 1, 1, fl);
    spalt(c, 0, 9.4, 3.4, 1.1, 0, M.k > 0.3 || biss ? AT : '#cfe0ff', satt ? 0.3 : cap(0.55 + 0.45 * M.k + biss, 0, 1));
    if (blitz > 0) { art.glow(c, 0, 38, 9 + 6 * blitz, '#ffffff', blitz); }
    c.restore();
    if (satt && M.satt > 0.45) return;
    /* Köder: eine Münze wie alle anderen, nur dass sie flackert und an einem Seil hängt */
    const k = satt ? 1 - M.satt / 0.45 : 1, fl2 = (t * 0.9 + e.x0) % 2.3, aus = fl2 < 0.07 || (fl2 > 0.16 && fl2 < 0.21) ? 0.35 : 1;
    c.globalAlpha = sicht; c.strokeStyle = '#9ab8ff'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, 31 + vor); c.lineTo(M.lx, M.ly - 5); c.stroke();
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

  /* ---------- Cuckoo: schweres Rammschiff mit offenem Schwungrad im Rumpf. Vier Lichtbögen am Rad zählen die Schläge herunter, dann fährt aus dem Bug eine Lanze ---------- */
  const CU = SP.ENEMIES.cuckoo.color, CR = '#ff4a34', CV = '#9fd4ff', RAD = -5;
  const RUMPF = art.mir([0, 23, 4.6, 22, 7, 13, 14, 12, 19, 4, 20, -9, 15, -19, 9, -17, 7, -22, 0, -22]);
  gfx.SHAPES.cuckoo = RUMPF; MAP.cuckoo = 'zersplittern';
  art.part('cuckoo-b', 22, 25, function (c) {   // Rumpf mit Lanzenrohr im Bug
    art.body(c, RUMPF, CU, [[[0, 23, 4.6, 22, 7, 13, 5, 8, 0, 8], 0.72], [[7, 13, 14, 12, 19, 4, 11, 3, 5, 8], 0.6], [[19, 4, 20, -9, 12, -8, 11, 3], 0.42], [[20, -9, 15, -19, 9, -17, 7, -13, 12, -8], 0.3], [[9, -17, 7, -22, 0, -22, 0, -16, 7, -13], 0.2]], [[5, 8, 7, 13], [11, 3, 19, 4], [12, -8, 20, -9], [7, -13, 9, -17]], { lw: 1.8 });
    licht(c, [[16.6, 0.4], [14.4, -14.4]]);
    c.fillStyle = DUNKEL; c.strokeStyle = mix('#070a14', CU, 0.88); c.lineWidth = 1.4; art.path(c, kreis(16, 12.6).map(function (v, i) { return i % 2 ? v + RAD : v; })); c.fill(); c.stroke();   // Radschacht
    c.fillRect(-2.8, 16, 5.6, 7); c.strokeRect(-2.8, 16, 5.6, 7);
  });
  art.part('cuckoo-r', 12, 12, function (c) {   // Schwungrad: schwerer Kranz, drei Speichen, Unwucht
    c.lineWidth = 3.6; c.strokeStyle = tone(CU, 0.6); c.beginPath(); c.arc(0, 0, 7.6, 0, TAU); c.stroke(); c.lineWidth = 1.1; c.strokeStyle = mix('#070a14', CU, 0.88); c.beginPath(); c.arc(0, 0, 9.4, 0, TAU); c.moveTo(5.8, 0); c.arc(0, 0, 5.8, 0, TAU); c.stroke();
    for (let i = 0; i < 3; i++) { c.save(); c.rotate(i / 3 * TAU); art.body(c, [1.6, -1.2, 6, -1.8, 6, 1.8, 1.6, 1.2], CU, [[[1.6, -1.2, 6, -1.8, 6, 0, 1.6, 0], 0.9]], null, { mirror: false, lw: 0.8 }); c.restore(); }
    c.fillStyle = '#ffe2b8'; art.path(c, [6, -2.6, 9.2, -3, 9.8, 0, 9.2, 3, 6, 2.6]); c.fill();
  });
  art.part('cuckoo-k', 14, 25, function (c) {   // rechter Ausleger mit Klinge, Gelenk im Ursprung
    art.body(c, [-3, -3, 3, -4, 7, 3, 12, 13, 8, 24, 5, 12, 1, 5, -3, 3], CU, [[[-3, -3, 3, -4, 7, 3, 1, 5, -3, 3], 0.5], [[7, 3, 12, 13, 5, 12, 1, 5], 0.7], [[12, 13, 8, 24, 5, 12], 1, '#ffe2b8']], [[1, 5, 7, 3], [5, 12, 12, 13]], { mirror: false, lw: 1.5 });
  });
  art.part('cuckoo-v', 12, 19, function (c) {   // Lanzenkopf
    art.body(c, art.mir([0, 17, 3, 6, 9.6, -3, 10, -10, 4.4, -6, 3, -11, 0, -11]), CV, [[[0, 17, 3, 6, 0, 3], 1, '#ffffff'], [[3, 6, 9.6, -3, 10, -10, 4.4, -6], 0.6], [[0, 3, 3, 6, 4.4, -6, 3, -11, 0, -11], 0.36]], [[3, 6, 4.4, -6], [0, -5, 4.4, -6]], { lw: 1.6 });
  });
  E.cuckoo = function (c, e, t, fl) {
    const S = SP.game.S, U = e.uhr || { n: 0, i: 0, k: 1, lang: 0, bereit: 0, raus: 0, s: 1, v: 0 }, f = e.def.feder, b = U.bereit, da = U.lang > 0.05, takt = U.k < 1 ? Math.sin(U.k * Math.PI) : 0;
    const heiss = Math.max(b, da ? 1 : 0), dreh = (U.n % 4 - 1 + Math.min(1, U.k * 2.5)) / 4 * TAU + (heiss ? t * 14 * heiss : 0), stoss = da ? -3 * Math.min(1, Math.max(0, U.raus - 1.1) * 4) : -1.5 * takt, y1 = 14 + U.lang * f.weit;
    if (da) {   // Teleskopmast, unter dem Rumpf
      const l = y1 - 22; [[5.4, 0.36], [4, 0.7], [2.6, 1]].forEach(function (q, i) { const y = 14 + stoss + l * i / 3, h = l * q[1] - l * i / 3; c.fillStyle = tone(CV, 0.45 + 0.2 * i); c.fillRect(-q[0] / 2, y, q[0], h + 2); c.strokeStyle = mix('#070a14', CV, 0.85); c.lineWidth = 0.9; c.strokeRect(-q[0] / 2, y, q[0], h + 2); });
      c.fillStyle = '#dff0ff'; for (let i = 1; i < 3; i++) c.fillRect(-3.4, 13 + stoss + l * (i === 1 ? 0.36 : 0.7), 6.8, 2.2);
      const wipp = U.raus > 0 ? cap(U.v * 0.05, -1, 1) : 0; c.save(); c.translate(0, y1 - 4); c.scale(1, 1 + 0.1 * wipp); art.put(c, 'cuckoo-v', 0, 0, 0, 1, 1, fl); spalt(c, 0, -2, 4, 0.8, Math.PI / 2, CR, U.raus > 0 ? 1 : 0.4); c.restore();
    }
    c.save(); c.translate(b * 0.9 * Math.sin(t * 71), stoss);
    for (let i = -1; i <= 1; i += 2) art.flame(c, 'cuckoo', i * 12.6, -6, 1.2, 1 + 0.7 * takt, t); art.flame(c, 'cuckoo', 0, -14, 1.3, 0.75 + 0.6 * takt, t);
    /* Ausleger: am Rumpf angelegt, schwenken je Schlag aus und stehen beim Stoß quer */
    const w = -0.12 - 0.35 * takt - 0.85 * heiss; for (let s = -1; s <= 1; s += 2) art.put(c, 'cuckoo-k', s * 17, -1, s * w, s, 1, fl);
    art.put(c, 'cuckoo-b', 0, 0, 0, 1, 1, fl);
    art.put(c, 'cuckoo-r', 0, RAD, dreh, 1, 1, fl);
    /* Zählwerk: vier Bögen im Schacht, mit jedem Schlag erlischt einer; sind alle aus, glüht das Rad */
    const rest = heiss > 0 ? 0 : 3 - U.i % 4 || (U.i % 4 === 3 ? 4 : 0); c.lineCap = 'butt'; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const an = i < rest, a = -Math.PI / 2 + i * TAU / 4; c.strokeStyle = heiss > 0 ? CR : an ? '#ffd36a' : tone(CU, 0.5); c.globalAlpha = heiss > 0 ? 0.35 + 0.65 * heiss : 1; c.beginPath(); c.arc(0, RAD, 11.6, a + 0.12, a + TAU / 4 - 0.12); c.stroke(); } c.globalAlpha = 1;
    if (heiss > 0.05) { art.glow(c, 0, RAD, 12, CR, 0.8 * heiss); art.glow(c, 0, 20, 4 + 5 * heiss, CR, heiss); }   // Rad und Rohr glühen
    spalt(c, 0, 11.6, 3.6, 1, 0, heiss > 0.4 ? CR : '#ffe9c8', 0.6 + 0.4 * heiss);
    if (e.block && e.blockT > S.t) { c.strokeStyle = '#ffffff'; c.lineWidth = 2.4; c.globalAlpha = 0.9; art.path(c, RUMPF); c.stroke(); c.globalAlpha = 1; }   // prallt ab
    c.restore();
  };

  /* ---------- Switchback: Gliederschiff aus gleichen Rumpfgliedern an Kugelkupplungen. Das vorderste hat den Bug offen: zwei Panzerbacken, dazwischen das Rohr; am letzten brennt das Haupttriebwerk ---------- */
  const SB = SP.ENEMIES.switchback.color, SR = '#ff7a3c';
  gfx.SHAPES.switchback = art.mir([0, 9, 4, 9, 5.6, 3, 16.4, -6, 16.4, -12.6, 8.6, -7.4, 5, -7, 4, -11, 0, -11]); MAP.switchback = 'zersplittern';
  art.part('switchback-k', 5, 11, function (c) {   // Kupplung: Deichsel mit Gelenkkugel vorn
    art.body(c, [-2, -8, 2, -8, 2.4, 3, -2.4, 3], '#9fb4c8', [[[-2, -8, 0, -8, 0, 3, -2.4, 3], 0.6], [[0, -8, 2, -8, 2.4, 3, 0, 3], 0.35]], [[-2.2, -3, 2.2, -3]], { mirror: false, lw: 1.1 });
    c.fillStyle = DUNKEL; c.strokeStyle = '#dfeaf5'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, 5, 3.2, 0, TAU); c.fill(); c.stroke();
  });
  art.part('switchback', 19, 15, function (c) {   // Rumpfglied: Mittelkiel, zwei Flankenpanzer mit Finnen
    art.body(c, gfx.SHAPES.switchback, SB, [[[0, 9, 4, 9, 5.6, 3, 4, -2, 0, -2], 0.66], [[5.6, 3, 16.4, -6, 8.6, -7.4, 4, -2], 0.5], [[16.4, -6, 16.4, -12.6, 8.6, -7.4], 0.85], [[0, -2, 4, -2, 8.6, -7.4, 5, -7, 4, -11, 0, -11], 0.18]], [[4, -2, 5.6, 3], [4, -2, 8.6, -7.4], [8.6, -7.4, 16.4, -6]], { lw: 1.6 });
    licht(c, [[14.8, -7]]);
  });
  art.part('switchback-b', 9, 15, function (c) {   // rechte Panzerbacke, Gelenk im Ursprung
    art.body(c, [-3, -4, 3, -4, 5.4, 2, 3.6, 8, -2.6, 14, -4.4, 12, -1.6, 5, -3.4, 1], SB, [[[-3, -4, 3, -4, 5.4, 2, -1.6, 5, -3.4, 1], 0.6], [[5.4, 2, 3.6, 8, -2.6, 14, -4.4, 12, -1.6, 5], 0.86]], [[-1.6, 5, 5.4, 2]], { mirror: false, lw: 1.5 });
  });
  E.switchback = function (c, e, t, fl) {
    const g = e.glied || { nr: 0, auf: 1, glut: 0, ruck: 0, nach: null, vor: null }, a = g.auf, z = e.z || 1, lauf = (t * 1.6 - g.nr * 0.2) % 1, hell = lauf < 0 ? lauf + 1 : lauf;
    if (!g.nach) { art.flame(c, 'switchback', 0, -5, 1.5, 1.15, t); }
    if (g.vor) {   // Deichsel zum Glied davor, so lang wie der Abstand
      const l = Math.sqrt((g.vor.x - e.x) * (g.vor.x - e.x) + (g.vor.y - e.y) * (g.vor.y - e.y)) / z; art.put(c, 'switchback-k', 0, l - 14, 0, 1, 1, fl);
    } else {
      c.save(); c.translate(0, -2.5 * g.ruck);
      const y = 3 + 8 * a; c.fillStyle = '#26323f'; c.fillRect(-2.2, y - 4, 4.4, 13); c.strokeStyle = '#cfe0ee'; c.lineWidth = 1.1; c.strokeRect(-2.2, y - 4, 4.4, 13); c.fillStyle = g.glut > 0.1 ? SR : '#cfe0ee'; c.fillRect(-2.8, y + 6.6, 5.6, 2.6);   // Rohr
      if (g.glut > 0.02) art.glow(c, 0, y + 10, 3 + 6 * g.glut, SR, g.glut); if (g.ruck > 0.02) art.glow(c, 0, y + 11, 9 * g.ruck, '#ffffff', g.ruck);
      c.restore();
      for (let s = -1; s <= 1; s += 2) { c.save(); c.translate(s * 7.4, 5); c.rotate(s * (-2.5 * (1 - a) - 0.16 * g.glut)); art.put(c, 'switchback-b', 0, 0, 0, s, 1, fl); c.restore(); }
    }
    art.put(c, 'switchback', 0, 0, 0, 1, 1, fl);
    /* Mittelkiel: ein Licht läuft vom Bug zum Heck und zeigt, was zusammenhängt; vorn der Cockpitschlitz */
    c.fillStyle = DUNKEL; c.fillRect(-1.8, -8, 3.6, 7.4); c.fillStyle = g.vor ? mix(SB, '#ffffff', 0.4) : SR; c.globalAlpha = 0.35 + 0.65 * Math.max(0, 1 - hell * 2.5); c.fillRect(-1, -7.2, 2, 5.8); c.globalAlpha = 1;
    if (!g.vor && a > 0.3) spalt(c, 0, 3.4, 4, 1.1, 0, SR, cap(0.6 + 0.4 * g.glut, 0, 1) * a);
  };
})();
