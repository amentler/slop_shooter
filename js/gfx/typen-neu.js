/* Gestalt der Gegner mit Charakter (Werte: js/data/typen-neu.js, Verhalten: js/game/typen-neu.js): Körper aus vorgezeichneten Teilen wie in enemy-art.js,
   Augen, Lider und Münder als bewegte Linien darüber, damit man ihnen ansieht, was sie gerade erleben. Nur Anzeige. Nach deaths.js laden. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, art = gfx.art, E = art.enemy, TAU = Math.PI * 2, tone = art.tone, mix = art.mix, MAP = SP.fx.deaths.MAP;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const DUNKEL = '#0a0d18', WEISS = '#eef6f2';
  /* Augapfel mit Pupille zum Schiff: r Radius, p Pupille, lid 0..1 von oben geschlossen, brau = Neigung der Braue (innen tief = empört), col = Farbe des Lids */
  function auge(c, e, x, y, r, p, lid, brau, col, zitter) {
    const a = art.look(e, x * e.z, y * e.z), s = x < 0 ? -1 : 1, w = r - p - r * 0.12;
    c.fillStyle = DUNKEL; c.beginPath(); c.arc(x, y, r * 1.17, 0, TAU); c.fill();
    c.fillStyle = WEISS; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    const px = x + Math.cos(a) * w + (zitter || 0), py = y + Math.sin(a) * w;
    c.fillStyle = DUNKEL; c.beginPath(); c.arc(px, py, p, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px - p * 0.35, py - p * 0.4, p * 0.32, 0, TAU); c.fill();
    if (lid > 0.02) {   // Lid: Kreisabschnitt von oben, um brau zur Nase hin geneigt; seine dunkle Unterkante ist die Braue
      const o = r * 1.17, w = Math.asin(cap(2 * lid - 1, -1, 1)), n = -s * brau;
      c.beginPath(); c.arc(x, y, o, Math.PI - w + n, TAU + w + n); c.closePath(); c.fillStyle = tone(col, 0.6); c.fill();
      c.strokeStyle = DUNKEL; c.lineCap = 'round'; c.lineWidth = r * 0.34; c.beginPath(); c.moveTo(x + Math.cos(Math.PI - w + n) * o * 1.12, y + Math.sin(Math.PI - w + n) * o * 1.12); c.lineTo(x + Math.cos(w + n) * o * 1.12, y + Math.sin(w + n) * o * 1.12); c.stroke();
    }
  }

  /* ---------- Puffer: Kugelfisch mit Glubschaugen. Gemalt in doppelter Größe (Radius 30), weil er sich auf mehr als das Doppelte aufbläst ---------- */
  const PU = SP.ENEMIES.puffer.color, PR = '#ff6a4a', PK = 14 / 30;
  const kreis = function (n, r, f) { const p = []; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i / n * TAU, q = typeof r === 'function' ? r(i) : r; p.push(Math.cos(a) * q * (f || 1), Math.sin(a) * q); } return p; };
  gfx.SHAPES.puffer = kreis(24, function (i) { return i % 2 ? 13.2 : 16; }); MAP.puffer = 'knall';
  art.part('puffer-s', 42, 42, function (c) {   // Stachelkranz
    for (let i = 0; i < 12; i++) {
      c.save(); c.rotate((i + 0.5) / 12 * TAU);
      c.beginPath(); c.moveTo(24, -5); c.lineTo(40, 0); c.lineTo(24, 5); c.closePath(); c.fillStyle = tone(PU, 0.8); c.fill(); c.strokeStyle = '#f4ffd8'; c.lineWidth = 2; c.stroke();
      c.restore();
    }
  });
  function leib(col, bauch) {
    return function (c) {
      art.body(c, kreis(20, 28.6), col, [[[0, 28, 15, 24, 24, 13, 13, 6, 0, 4], 0.95, bauch], [[24, 13, 28, 2, 26, -10, 14, -8, 13, 6], 0.55], [[26, -10, 17, -23, 0, -29, 0, -16, 14, -8], 0.36], [[0, 4, 13, 6, 14, -8, 0, -16], 0.72]], null, { lw: 2.8 });
      c.fillStyle = tone(col, 0.16); [[10, -21, 3], [18, -14, 2.4], [0, -24, 2.6], [23, -5, 1.8]].forEach(function (d) { [1, -1].forEach(function (s) { c.beginPath(); c.arc(d[0] * s, d[1], d[2], 0, TAU); c.fill(); }); });
    };
  }
  art.part('puffer-b', 32, 32, leib(PU, '#fff0c0')); art.part('puffer-r', 32, 32, leib(PR, '#ffd0b0'));
  art.part('puffer-t', 13, 13, function (c) { art.body(c, [0, 11, -3, 2, -11, -10, -4, -7, 0, -11, 4, -7, 11, -10, 3, 2], PU, [[[0, 11, 3, 2, 11, -10, 0, -4], 0.5]], [[0, 6, 0, -9]], { lw: 1.6 }); });
  art.part('puffer-f', 9, 8, function (c) { art.body(c, [-7, -2, 3, -6, 8, -2, 6, 1, 8, 5, 1, 5, -7, 2], PU, [[[-7, 0, 8, -2, 3, -6], 0.7]], [[-4, 0, 6, -2], [-4, 1, 6, 3]], { mirror: false, lw: 1.5 }); });
  E.puffer = function (c, e, t, fl) {
    const L = e.luft || { k: 0, soll: 0, zisch: false, wut: 0 }, k = cap(L.k, 0, 1), eng = k > 0.7 ? (k - 0.7) / 0.3 : 0, g = e.t * 1.0, u = 1 - 0.42 * k;   // u: Flossen und Schwanz wachsen nicht mit
    const bebt = eng * 0.35 * Math.sin(t * 57) + 0.3 * L.wut * Math.sin(t * 43);
    c.save(); c.translate(bebt, 0); c.rotate(0.1 * Math.sin(g * 1.9 + e.x0) + (L.zisch ? 0.28 * Math.sin(t * 17) : 0));
    const atem = 0.025 * Math.sin(t * 3 + e.x0) * (1 - k), bx = PK * (1 + atem), by = PK * (1 - atem);
    if (L.zisch) {   // die Luft entweicht aus dem Maul: Blasen fliegen nach unten davon
      for (let i = 0; i < 6; i++) { const f = (t * 2.6 + i / 6) % 1; c.globalAlpha = 0.85 * (1 - f); c.strokeStyle = '#e8fbff'; c.lineWidth = 0.8; c.beginPath(); c.arc(Math.sin(i * 2.4 + t * 9) * (1 + 5 * f), 9 + 17 * f, (1 + 2.2 * f) * u, 0, TAU); c.stroke(); }
      c.globalAlpha = 1;
    }
    art.put(c, 'puffer-t', 0, -13.5 - 1.5 * u, 0.42 * Math.sin(t * (6 + 12 * k)), 0.8 * u, 0.8 * u, fl);
    const fw = 0.55 * Math.sin(t * (13 + 21 * k));
    art.put(c, 'puffer-f', 13.6 + 3 * u, 1, fw, 0.85 * u, 0.85 * u, fl); art.put(c, 'puffer-f', -13.6 - 3 * u, 1, -fw, -0.85 * u, 0.85 * u, fl);
    const st = PK * (0.8 + 0.23 * k); art.put(c, 'puffer-s', 0, 0, 0, st, st, fl);
    art.put(c, 'puffer-b', 0, 0, 0, bx, by, fl);
    if (k > 0.04) { c.globalAlpha = Math.min(1, k * 1.15); art.put(c, 'puffer-r', 0, 0, 0, bx, by, fl); c.globalAlpha = 1; }
    const col = mix(PU, PR, Math.round(k * 10) / 10), blinzelt = k < 0.1 && (t * 0.7 + e.x0) % 3 < 0.12;
    /* Gesicht: neugierig → empört → mit angehaltenem Atem kurz vor dem Platzen → erleichtert */
    const r = 4.7 - 0.7 * k, p = 2.3 - 1.15 * k, ax = 5 + 1.1 * k, ay = -2.4 - 0.6 * k, zorn = Math.max(L.wut, cap(k * 2.5, 0, 1));
    const lid = blinzelt ? 1 : L.zisch ? 0.55 : 0.3 * zorn * (1 - eng * 0.35), brau = L.zisch ? -0.2 : 0.55 * zorn;
    for (let s = -1; s <= 1; s += 2) auge(c, e, s * ax, ay, r * (1 + 0.12 * eng), p, lid, brau, col, eng * 0.4 * Math.sin(t * 61 + s));
    if (k > 0.25 && !L.zisch) { c.globalAlpha = 0.6 * k; c.fillStyle = '#ff9a8a'; for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.ellipse(s * 9.3, 4.6, 2.6, 2, 0, 0, TAU); c.fill(); } c.globalAlpha = 1; }   // dicke Backen
    c.strokeStyle = '#ffb0a0'; c.lineCap = 'round'; c.fillStyle = DUNKEL;
    if (L.zisch) { c.lineWidth = 1.3; c.beginPath(); c.arc(0, 6.6, 2.3 + 0.4 * Math.sin(t * 40), 0, TAU); c.fill(); c.stroke(); }
    else if (k > 0.25) { c.lineWidth = 1.3; c.beginPath(); c.moveTo(-2.6, 6.9); c.quadraticCurveTo(-1.3, 5.6, 0, 6.6); c.quadraticCurveTo(1.3, 7.6, 2.6, 6.3); c.stroke(); }   // zusammengepresst
    else { c.lineWidth = 1.2; c.beginPath(); c.ellipse(0, 6.4, 1.9, 1.3 + 0.3 * Math.sin(t * 5 + e.x0), 0, 0, TAU); c.fill(); c.stroke(); }
    c.restore();
  };

  /* ---------- Dangler: Spinne am Faden. Runder Leib, acht dünne Beine, zwei große und zwei kleine Augen ---------- */
  const DA = SP.ENEMIES.dangler.color;
  gfx.SHAPES.dangler = kreis(12, 12.5); MAP.dangler = 'verpuffen';
  art.part('dangler', 14, 15, function (c) {
    art.body(c, art.mir([0, 12, 6, 11, 10.5, 6, 12, -1, 9.5, -8, 4.5, -11.6, 0, -12.2]), DA, [[[0, 12, 6, 11, 10.5, 6, 6, 3, 0, 5], 0.55], [[10.5, 6, 12, -1, 9.5, -8, 5, -3, 6, 3], 0.4], [[0, -12.2, 4.5, -11.6, 9.5, -8, 5, -3, 0, -5], 0.75], [[0, 5, 6, 3, 5, -3, 0, -5], 0.3]], null, { lw: 1.5 });
    c.fillStyle = '#ffe07a'; art.path(c, [0, -10.4, 2.2, -8.4, 0, -6.6, -2.2, -8.4]); c.fill();   // Fleck auf dem Rücken
  });
  /* Ein Bein: Hüfte (x, y), Knie und Fuß; Winkel 0 zeigt nach außen, positiv nach unten */
  function bein(c, x, y, s, a, b, l) { const kx = x + s * Math.cos(a) * l, ky = y + Math.sin(a) * l; c.moveTo(x, y); c.lineTo(kx, ky); c.lineTo(kx + s * Math.cos(b) * l * 1.15, ky + Math.sin(b) * l * 1.15); }
  E.dangler = function (c, e, t, fl) {
    const s = e.seil, F = e.sturz, z = e.z || 1, an = s ? s.an : 0, sp = s ? s.spuck : 0, zapp = F ? 1 : 0, klett = s && s.hoch ? 1 : 0;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = '#d8dcff';
    if (s) {   // Faden bis zur Aufhängung, leicht durchhängend, solange sie sich ruckweise herablässt
      const ax = (s.ax - e.x) / z, ay = (s.ay - e.y) / z, bg = cap(-s.v * 0.02, -5, 5);
      c.globalAlpha = 0.85; c.lineWidth = 1.1; c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(ax / 2 + bg, (ay - 12) / 2, ax, ay); c.stroke(); c.globalAlpha = 1;
    } else if (F) {   // der Rest flattert hinterher
      c.globalAlpha = 0.85; c.lineWidth = 1.1; c.save(); c.rotate(-e.rot); const hx = Math.sin(e.rot) * 12, hy = -Math.cos(e.rot) * 12, l = F.l / z / 4;
      c.beginPath(); c.moveTo(hx, hy); for (let i = 1; i <= 4; i++) c.lineTo(hx + Math.sin(t * 24 - i * 1.4) * 1.6 * i, hy - l * i); c.stroke(); c.restore(); c.globalAlpha = 1;
    }
    c.save(); if (s) c.rotate(-s.w * 0.8); c.translate(0, -2 * an + 2.5 * sp);
    /* Beine: hängen lässig, werden zum Spucken angezogen, schnellen auseinander, zappeln im Fall */
    c.strokeStyle = mix('#070a14', DA, 0.9); c.lineWidth = 1.7; c.beginPath();
    for (let i = 0; i < 4; i++) for (let q = -1; q <= 1; q += 2) {
      const ph = i * 1.7 + (q > 0 ? 0.9 : 0), wippt = 0.12 * Math.sin(t * 2.6 + ph) + (s ? s.w * q * 0.5 : 0);
      let a = -0.95 + i * 0.5 + wippt, b = 0.75 + i * 0.28 + wippt * 1.4;
      if (an > 0) { a += (-0.7 + i * 0.32 - a) * an; b += (2.35 - i * 0.1 - b) * an; }
      if (sp > 0) { a -= 0.3 * sp; b -= 0.95 * sp; }
      if (klett) { a = -1.25 + i * 0.42 + 0.4 * Math.sin(t * 16 + ph * 2); b = a + 0.9 + 0.5 * Math.cos(t * 16 + ph * 2); }
      if (zapp) { a = -1.0 + i * 0.6 + 0.75 * Math.sin(t * 29 + ph * 3.1); b = a + 1.1 * Math.sin(t * 34 + ph * 2.3); }
      bein(c, q * (8 - 0.5 * i), -5 + i * 3.6, q, a, b, 9.5 - 0.6 * i);
    }
    c.stroke();
    art.put(c, 'dangler', 0, 0, 0, 1 + 0.07 * an - 0.05 * sp, 1 - 0.07 * an + 0.06 * sp, fl);
    /* Gesicht: gelassen → kneift die Augen zu → entsetzt im Fall */
    const blinzelt = !F && !an && (t * 0.6 + e.x0) % 2.7 < 0.11, r = F ? 4.9 : 4.5, zi = F ? 0.7 * Math.sin(t * 47) : 0;
    c.fillStyle = WEISS; for (let q = -1; q <= 1; q += 2) { c.beginPath(); c.arc(q * 7.4, -6, 1.2, 0, TAU); c.fill(); }
    if (F) for (let q = -1; q <= 1; q += 2) { c.fillStyle = DUNKEL; c.beginPath(); c.arc(q * 4.8, 0, r * 1.17, 0, TAU); c.fill(); c.fillStyle = WEISS; c.beginPath(); c.arc(q * 4.8, 0, r, 0, TAU); c.fill(); c.fillStyle = DUNKEL; c.beginPath(); c.arc(q * 4.8 + Math.cos(t * 21 * q) * 2.4, Math.sin(t * 21 * q) * 2.4, 1.2, 0, TAU); c.fill(); }   // die Pupillen kullern
    else for (let q = -1; q <= 1; q += 2) auge(c, e, q * 4.6, 0, r, 2.1, blinzelt ? 1 : 0.62 * an + (klett ? 0.3 : 0.12), klett ? -0.25 : 0.3 * an + 0.05, DA, zi);
    c.fillStyle = '#05060c'; c.strokeStyle = '#ffd0e4'; c.lineWidth = 1;
    if (F) { c.beginPath(); c.ellipse(0, 7.6, 2.6, 2.4 + 0.5 * Math.sin(t * 38), 0, 0, TAU); c.fill(); c.stroke(); }   // schreit
    else if (sp > 0.3 || an > 0.55) { c.beginPath(); c.arc(0, 7.4, sp > 0.3 ? 2.1 : 1.2, 0, TAU); c.fill(); c.stroke(); }
    else { c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(-1.8, 6.6); c.lineTo(-1.4, 8.8); c.moveTo(1.8, 6.6); c.lineTo(1.4, 8.8); c.stroke(); }   // zwei Zähnchen
    c.restore();
  };
  E.danglerfaden = function () { };   // zeichnet die Spinne mit

  /* ---------- Angler: dunkler Tiefseefisch, fast nur Maul. Zu sehen sind zuerst die Münze und ein Paar matte Augen ---------- */
  const AN = SP.ENEMIES.angler.color;
  gfx.SHAPES.angler = art.mir([0, 21, 12, 19, 21, 11, 24, 0, 20, -12, 11, -20, 5, -21, 9, -30, 0, -26]); MAP.angler = 'mehrfach';
  const zaehne = function (c, l, s) { c.fillStyle = '#eef4ff'; l.forEach(function (z) { c.beginPath(); c.moveTo(z[0] - z[2], z[1]); c.lineTo(z[0] + z[2], z[1]); c.lineTo(z[0] + z[4], z[1] + s * z[3]); c.closePath(); c.fill(); }); };
  art.part('angler-o', 27, 32, function (c) {   // Schädel mit Schwanz und oberer Zahnreihe
    art.body(c, art.mir([0, 6, 9, 5, 17, 7, 23, 6, 24, -2, 20, -12, 11, -20, 5, -21, 9, -30, 0, -26]), AN, [[[0, 6, 9, 5, 17, 7, 23, 6, 24, -2, 13, -4, 0, -5], 0.34], [[24, -2, 20, -12, 11, -20, 7, -11, 13, -4], 0.22], [[0, -5, 13, -4, 7, -11, 0, -20], 0.4]], [[5, -21, 7, -11], [13, -4, 23, 2]], { lw: 1.7 });
    zaehne(c, [[-19, 6, 2.2, 6, 1], [-13, 6, 2.6, 9, 0.6], [-6.4, 5, 2.5, 6.5, 0.4], [0, 5, 2.7, 9.5, 0], [6.4, 5, 2.5, 6.5, -0.4], [13, 6, 2.6, 9, -0.6], [19, 6, 2.2, 6, -1]], 1);
  });
  art.part('angler-u', 26, 16, function (c) {   // Unterkiefer, weit vorgeschoben
    art.body(c, art.mir([0, 12, 11, 10.5, 20, 4, 24, -6, 19, -2, 9, 1, 0, 1.5]), AN, [[[0, 12, 11, 10.5, 9, 1, 0, 1.5], 0.42], [[11, 10.5, 20, 4, 24, -6, 19, -2, 9, 1], 0.28]], null, { lw: 1.7 });
    zaehne(c, [[-16, -0.5, 2.3, 7, 0.4], [-9.6, 1, 2.6, 9, 0.3], [-3.2, 1.6, 2.3, 6, 0], [3.2, 1.6, 2.3, 6, 0], [9.6, 1, 2.6, 9, -0.3], [16, -0.5, 2.3, 7, -0.4]], -1);
  });
  art.part('angler-f', 10, 9, function (c) { art.body(c, [-8, -1, 2, -7, 8, -5, 5, 0, 8, 5, 1, 6, -8, 2], AN, [[[-8, 0, 8, -5, 2, -7], 0.4]], [[-4, 0, 6, -3], [-4, 1, 5, 4]], { mirror: false, lw: 1.3 }); });
  E.angler = function (c, e, t, fl) {
    const S = SP.game.S, M = e.maul || { k: 0, wach: 0, lx: 0, ly: 42, zu: -1, satt: 0 }, biss = M.zu >= 0 ? 1 : 0, satt = M.satt > 0, kaut = satt ? Math.max(0, Math.sin(t * 15)) * Math.min(1, M.satt) : 0;
    const sicht = 0.3 + 0.7 * Math.max(M.wach, fl), auf = biss ? 1.25 : satt ? 0.14 * kaut : 0.16 + 0.84 * M.k, vor = biss ? 9 : 0;
    c.save(); c.translate(0, vor); c.rotate(0.05 * Math.sin(e.t * 1.3)); c.globalAlpha = sicht;
    const fw = 0.4 * Math.sin(t * (5 + 9 * M.wach)); art.put(c, 'angler-f', 27, -4, fw, 1, 1, fl); art.put(c, 'angler-f', -27, -4, -fw, -1, 1, fl);
    if (auf > 0.1) { c.fillStyle = '#12020a'; c.beginPath(); c.ellipse(0, 8 + 5 * auf, 19.5, 5 + 9 * auf, 0, 0, TAU); c.fill(); if (auf > 0.5) { c.fillStyle = '#a02848'; c.beginPath(); c.ellipse(0, 11 + 11 * auf, 8.5, 4.5, 0, 0, TAU); c.fill(); } }   // Rachen und Zunge
    art.put(c, 'angler-u', 0, 9 + 14 * auf, 0, 1, 1, fl); art.put(c, 'angler-o', 0, -3 * auf, 0, 1, 1, fl);
    /* Augen: matt im Dunkeln, gierig, wenn jemand anbeißt, selig beim Kauen */
    c.globalAlpha = 0.55 + 0.45 * M.wach; const y = -7 - 3 * auf;
    for (let s = -1; s <= 1; s += 2) {
      if (satt) { c.strokeStyle = '#f2ffd0'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.arc(s * 10.5, y + 1.5, 4, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); continue; }
      const r = 3.6 + 1.6 * M.k + 0.8 * biss; c.fillStyle = '#05070f'; c.beginPath(); c.arc(s * 10.5, y, r * 1.25, 0, TAU); c.fill(); c.fillStyle = M.wach > 0.3 ? '#f2ffd0' : '#b9d08a'; c.beginPath(); c.arc(s * 10.5, y, r, 0, TAU); c.fill();
      /* schielt auf die eigene Münze */
      const a = Math.atan2(M.ly - y, M.lx - s * 10.5); c.fillStyle = '#05070f'; c.beginPath(); c.arc(s * 10.5 + Math.cos(a) * r * 0.45, y + Math.sin(a) * r * 0.45, r * (0.5 - 0.22 * M.k), 0, TAU); c.fill();
    }
    if (satt) { c.globalAlpha = 0.75; c.fillStyle = '#ff9ab0'; for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.ellipse(s * 17, 3 + kaut, 3.4 + kaut, 2.4, 0, 0, TAU); c.fill(); } }
    c.restore();
    if (satt && M.satt > 0.45) return;
    /* Rute und Köder: eine Münze wie alle anderen, nur dass sie flackert und an einer Leine hängt */
    const k = satt ? 1 - M.satt / 0.45 : 1, fl2 = (t * 0.9 + e.x0) % 2.3, aus = fl2 < 0.07 || (fl2 > 0.16 && fl2 < 0.21) ? 0.35 : 1;
    c.globalAlpha = 0.35 + 0.4 * M.wach; c.strokeStyle = '#9ab8ff'; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, -17 + vor); c.bezierCurveTo(30, -30, 34, 24, M.lx, M.ly - 6); c.stroke();
    c.globalAlpha = aus * k; const art2 = SP.coinKind(Math.max(SP.COINS.round, 12 * (S.L.creditMul || 1))); gfx.drawCoin(c, M.lx, M.ly, art2, t * 3 + e.x0, 1.7 * k); c.globalAlpha = 1;
  };

  /* ---------- Parrot: runder, bunter Vogel mit zu großem Schnabel; der Kropf ist durchsichtig und zeigt, was drin ist ---------- */
  const PG = SP.ENEMIES.parrot.color, PB = '#4aa8ff', PO = '#ff7a4a', PE = '#ffb632';
  gfx.SHAPES.parrot = art.mir([0, 18, 9, 16, 15, 9, 17, -1, 13, -12, 6, -17, 0, -18]); MAP.parrot = 'verpuffen';
  art.part('parrot-b', 19, 20, function (c) {
    art.body(c, gfx.SHAPES.parrot, PG, [[[0, 18, 9, 16, 15, 9, 7, 4, 0, 6], 0.75, '#e8ff8a'], [[15, 9, 17, -1, 13, -12, 7, -4, 7, 4], 0.42], [[0, -18, 6, -17, 13, -12, 7, -4, 0, -7], 0.8, PO], [[0, 6, 7, 4, 7, -4, 0, -7], 0.5]], null, { lw: 1.7 });
  });
  art.part('parrot-w', 14, 12, function (c) {   // Flügel: drei Schwungfedern, Gelenk links
    [[PB, [-11, -3, 4, -10, 12, -8, 5, -2, -9, 2]], [PG, [-11, -1, 6, -3, 13, 1, 5, 3, -9, 3]], [PO, [-11, 1, 4, 4, 9, 9, 1, 8, -9, 4]]].forEach(function (f) { art.body(c, f[1], f[0], [[[f[1][0], f[1][1], f[1][2], f[1][3], f[1][4], f[1][5]], 0.7]], null, { mirror: false, lw: 1.4 }); });
  });
  art.part('parrot-h', 9, 11, function (c) { [[-4, -0.45, PB], [4, 0.45, PO], [0, 0, PG]].forEach(function (f) { c.save(); c.translate(0, 9); c.rotate(f[1]); art.body(c, [-2, 0, -2.6, -11, 0, -18, 2.6, -11, 2, 0], f[2], [[[0, 0, 2.6, -11, 0, -18], 0.7]], null, { mirror: false, lw: 1.2 }); c.restore(); }); });   // Haube
  art.part('parrot-o', 12, 16, function (c) {   // Oberschnabel mit Haken
    art.body(c, art.mir([0, 14, 2, 8.5, 7.5, 5, 9.8, -2, 6, -8.5, 0, -10]), PE, [[[0, 14, 2, 8.5, 7.5, 5, 0, 0], 0.95, '#e0701c'], [[7.5, 5, 9.8, -2, 6, -8.5, 0, -10, 0, 0], 1]], null, { lw: 1.6 }); c.fillStyle = '#1a1420'; [1, -1].forEach(function (s) { c.beginPath(); c.arc(s * 2.8, -6, 1.1, 0, TAU); c.fill(); });
  });
  art.part('parrot-u', 9, 7, function (c) { art.body(c, art.mir([0, 5.5, 5, 3.5, 7.4, -3.5, 0, -1.5]), '#e0701c', [[[0, 5.5, 5, 3.5, 7.4, -3.5, 0, -1.5], 0.95]], null, { lw: 1.4 }); });
  E.parrot = function (c, e, t, fl) {
    const K = e.kropf || { art: 'zu', n: 0, spei: 0, auf: 0, leer: 0, gulp: 0, ruck: 0, t: 1 }, kaut = K.art === 'kauen', voll = Math.min(1, (K.n - K.spei) / 6), f = t * (kaut ? 26 : 13) + e.x0, sch = 0.55 * Math.sin(f), bebt = kaut ? 0.5 * Math.sin(t * 52) : 0;
    c.save(); c.translate(bebt, 1.6 * Math.cos(f) - 2.5 * K.ruck); c.rotate(cap(e.vx * 0.0012, -0.1, 0.1) + 0.05 * Math.sin(e.t * 3));
    const dick = 1 + 0.1 * (kaut ? 1 : 0) + 0.05 * K.gulp;
    art.put(c, 'parrot-h', 0, -20 - (K.auf > 0.5 || kaut ? 1.5 : 0), 0.1 * Math.sin(t * 4), 1 + 0.35 * K.auf, 0.75 + 0.35 * Math.max(K.auf, kaut ? 1 : 0), fl);
    art.put(c, 'parrot-w', 22 * dick, -1, sch, 1.05, 1.05, fl); art.put(c, 'parrot-w', -22 * dick, -1, -sch, -1.05, 1.05, fl);
    art.put(c, 'parrot-b', 0, 0, 0, dick, dick, fl);
    /* Kropf: wächst mit jedem Schuss, die Schüsse kullern darin */
    if (K.n > K.spei) {
      const r = 6.5 + 6.5 * voll + 0.8 * K.gulp, y = 13 + 3.5 * voll + 8 * K.auf; c.globalAlpha = 0.5; c.fillStyle = '#5a1838'; c.beginPath(); c.ellipse(0, y, r * 1.12, r, 0, 0, TAU); c.fill(); c.globalAlpha = 1; c.strokeStyle = '#ffb0cc'; c.lineWidth = 1.4; c.stroke();
      for (let i = 0; i < K.n - K.spei; i++) { const a = i * 2.4 + t * (kaut ? 7 : 1.6), q = r * 0.62 * Math.sqrt((i + 0.4) / Math.max(1, K.n - K.spei)); c.fillStyle = '#ff4a94'; c.beginPath(); c.arc(Math.cos(a) * q, y + Math.sin(a) * q, 1.9, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(Math.cos(a) * q, y + Math.sin(a) * q, 0.8, 0, TAU); c.fill(); }
    }
    /* Schnabel: weit offen mit Zunge; beim Kauen fest zu und schief */
    const a = K.auf, mahlt = kaut ? 1.1 * Math.sin(t * 24) : 0;
    if (a > 0.08) { c.fillStyle = '#2a0614'; c.beginPath(); c.ellipse(0, 3 + 5 * a, 6 + 1.6 * a, 1 + 9 * a, 0, 0, TAU); c.fill(); c.fillStyle = '#ff6a8a'; c.beginPath(); c.ellipse(0, 5 + 8 * a, 3.8, 3 * a, 0, 0, TAU); c.fill(); }
    art.put(c, 'parrot-u', mahlt, 6.5 + 11 * a, 0, 1 + 0.12 * a, 1, fl); art.put(c, 'parrot-o', 0, -3.5 * a, 0, 1 + 0.1 * a, 1 - 0.12 * a, fl);
    /* Augen: frech → gierig aufgerissen → zugekniffen, die Backen voll → enttäuscht */
    const blinzelt = (t * 0.6 + e.x0) % 2.9 < 0.11, trauer = K.leer > 0.2 && K.art === 'zu';
    for (let s = -1; s <= 1; s += 2) auge(c, e, s * 11, -9 - 1.5 * a, 4.3 + 0.9 * a, 2.1 - 0.7 * a, blinzelt && !a ? 1 : kaut ? 0.62 : trauer ? 0.45 : 0.18 * (1 - a), kaut ? 0.4 : trauer ? -0.45 : 0.15, PO, 0);
    c.restore();
  };

  /* ---------- Cuckoo: Kuckucksuhr mit Gesicht im Zifferblatt; hinter dem Türchen sitzt der Kuckuck auf einer Feder ---------- */
  const CU = SP.ENEMIES.cuckoo.color, CD = '#ff6f5a', CV = '#5cc4ff';
  gfx.SHAPES.cuckoo = art.mir([0, 19, 16, 19, 16, -4, 22, -7, 0, -28]); MAP.cuckoo = 'zersplittern';
  art.part('cuckoo-h', 25, 31, function (c) {
    art.body(c, art.mir([0, 19, 16, 19, 16, -8, 0, -22]), CU, [[[0, 19, 16, 19, 16, 8, 0, 8], 0.6], [[16, 8, 16, -8, 0, -22, 0, 8], 0.8]], [[0, 8, 16, 8], [11, 8, 11, 19]], { lw: 1.6 });
    art.body(c, art.mir([0, -28, 23, -8, 20, -2.5, 0, -19]), CD, [[[0, -28, 23, -8, 20, -2.5, 0, -19], 0.85]], [[8, -21, 6, -14], [16, -14, 13, -8]], { lw: 1.6 });
    c.fillStyle = '#2a1410'; c.beginPath(); c.arc(0, -5, 12.6, 0, TAU); c.fill(); c.strokeStyle = '#fff2dc'; c.lineWidth = 1.7; c.stroke();
    c.lineWidth = 1.2; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = i % 3 ? 11 : 9.8; c.beginPath(); c.moveTo(Math.cos(a) * q, -5 + Math.sin(a) * q); c.lineTo(Math.cos(a) * 11.8, -5 + Math.sin(a) * 11.8); c.stroke(); }
  });
  art.part('cuckoo-t', 5, 6, function (c) { art.body(c, [-3.6, -4.8, 3.6, -4.8, 3.6, 4.8, -3.6, 4.8], CD, [[[-3.6, -4.8, 3.6, -4.8, 3.6, 4.8], 0.5]], null, { mirror: false, lw: 1.1 }); });   // Türflügel
  art.part('cuckoo-p', 6, 17, function (c) { c.strokeStyle = CU; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -15); c.lineTo(0, 9); c.stroke(); c.fillStyle = tone('#fff2dc', 0.8); c.beginPath(); c.arc(0, 11, 4.4, 0, TAU); c.fill(); c.strokeStyle = '#fff2dc'; c.lineWidth = 1.3; c.stroke(); });   // Pendel
  art.part('cuckoo-v', 15, 15, function (c) {   // Kuckuck: Kopf mit Schopf, Schnabel kommt darüber
    art.body(c, art.mir([0, 9.6, 6, 8, 9.6, 2, 8.6, -5, 4, -9, 2.4, -13.5, 0, -9.6]), CV, [[[0, 9.6, 6, 8, 9.6, 2, 0, 0], 0.8, '#e6f6ff'], [[9.6, 2, 8.6, -5, 4, -9, 0, -9.6, 0, 0], 0.5]], null, { lw: 1.5 });
  });
  E.cuckoo = function (c, e, t, fl) {
    const S = SP.game.S, U = e.uhr || { n: 0, i: 0, k: 1, lang: 0, bereit: 0, raus: 0, s: 1 }, f = e.def.feder, b = U.bereit, da = U.lang > 0.05, auf = da ? 1 : 0.42 * b, takt = U.k < 1 ? Math.sin(U.k * Math.PI) : 0;
    const zi = b * 1.3 * Math.sin(t * 71), kipp = U.s * 0.16 * takt + b * 0.05 * Math.sin(t * 53);
    c.save(); c.translate(zi, da ? -3 * Math.min(1, Math.max(0, U.raus - 1.1) * 4) : -3 * takt); c.rotate(kipp);
    const pw = 0.5 * Math.cos(t * (b ? 14 : 3.14)); art.put(c, 'cuckoo-p', -Math.sin(pw) * 15, 18 + Math.cos(pw) * 13, pw, 1, 1, fl);
    art.put(c, 'cuckoo-h', 0, 0, 0, 1, 1, fl);
    /* Türchen */
    c.fillStyle = '#0a0610'; c.beginPath(); c.rect(-7.4, 8.6, 14.8, 10); c.fill();
    if (b > 0.15 && !da) { c.fillStyle = '#ffffff'; for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.arc(s * 2.1, 13.4, 1.35, 0, TAU); c.fill(); } }   // im Spalt wartet schon einer
    for (let s = -1; s <= 1; s += 2) art.put(c, 'cuckoo-t', s * (3.7 + 4.6 * auf), 13.6, 0, s * (1 - 0.62 * auf), 1, fl);
    /* Gesicht im Zifferblatt: döst, reißt die Augen auf, kneift sie zu, wenn er hinausschießt. Die Zeiger springen auf zwölf */
    const zw = Math.max(b, da ? 1 : 0), w1 = (1 - zw) * (e.t * 0.5 + e.x0) % TAU, w2 = (1 - zw) * ((U.n % 12) / 12 * TAU);
    c.strokeStyle = '#ffd36a'; c.lineCap = 'round'; c.lineJoin = 'round'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(0, -4); c.lineTo(Math.sin(w2) * 5.5, -4 - Math.cos(w2) * 5.5); c.moveTo(0, -4); c.lineTo(Math.sin(w1) * 9, -4 - Math.cos(w1) * 9); c.stroke();
    if (da) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.beginPath(); for (let s = -1; s <= 1; s += 2) { c.moveTo(s * 8.6, -10.4); c.lineTo(s * 3.6, -7.4); c.lineTo(s * 8.6, -4.6); } c.stroke(); }
    else for (let s = -1; s <= 1; s += 2) auge(c, e, s * 5.4, -7.4, 4.5 + 0.6 * b, 2.1 - 0.9 * b, 0.42 * (1 - b), -0.1, CU, 0);
    c.strokeStyle = '#fff2dc'; c.lineWidth = 1.5; c.beginPath(); if (da) { c.moveTo(-3.6, 2.2); c.lineTo(-1.2, 0.8); c.lineTo(1.2, 2.2); c.lineTo(3.6, 0.8); } else if (b > 0.3) c.arc(0, 1.8, 1.7, 0, TAU); else c.arc(0, -1, 3.2, 0.35, Math.PI - 0.35); c.stroke();
    if (e.block && e.blockT > S.t) { c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.globalAlpha = 0.9; c.beginPath(); c.moveTo(0, -28); c.lineTo(23, -8); c.lineTo(16, -3); c.lineTo(16, 19); c.lineTo(-16, 19); c.lineTo(-16, -3); c.lineTo(-23, -8); c.closePath(); c.stroke(); c.globalAlpha = 1; }   // prallt ab
    c.restore();
    if (!da) return;
    /* Feder und Kuckuck */
    const y1 = 14 + U.lang * f.weit, n = 14, wipp = U.raus > 0 ? cap(U.v * 0.05, -1, 1) : 0, sx = 2.5 * Math.sin(t * 9) * (U.raus > 0 ? 1 : 0.3);
    c.strokeStyle = '#dfe8ff'; c.lineWidth = 1.7; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 14); for (let i = 1; i < n; i++) c.lineTo((i % 2 ? 4.4 : -4.4) + sx * i / n, 14 + (y1 - 22) * i / n); c.lineTo(sx, y1 - 8); c.stroke();
    c.save(); c.translate(sx, y1); c.rotate(0.12 * Math.sin(t * 13)); c.scale(1 - 0.12 * wipp, 1 + 0.18 * wipp);
    for (let s = -1; s <= 1; s += 2) art.put(c, 'puffer-f', s * 12, -1, s * 0.7 * Math.sin(t * 24), s * 0.8, 0.8, fl);
    art.put(c, 'cuckoo-v', 0, 0, 0, 1.12, 1.12, fl);
    const ruft = U.raus > 0 ? 0.55 + 0.45 * Math.sin(t * 19) : 0.1;
    c.fillStyle = '#ffb070'; c.strokeStyle = '#3a1408'; c.lineWidth = 0.9; for (let s = -1; s <= 1; s += 2) { c.beginPath(); c.moveTo(s * 0.6, 3); c.lineTo(s * 4.2, 4); c.lineTo(s * (1 + 4 * ruft), 13); c.closePath(); c.fill(); c.stroke(); }
    for (let s = -1; s <= 1; s += 2) { c.fillStyle = DUNKEL; c.beginPath(); c.arc(s * 4.6, -2.6, 4.7, 0, TAU); c.fill(); c.fillStyle = WEISS; c.beginPath(); c.arc(s * 4.6, -2.6, 4, 0, TAU); c.fill(); c.fillStyle = DUNKEL; c.beginPath(); c.arc(s * 4.6 - s * 1.6 + 0.5 * Math.sin(t * 17), -1.4 + 0.5 * Math.cos(t * 17), 1.6, 0, TAU); c.fill(); }   // schielt
    c.restore();
  };
})();
