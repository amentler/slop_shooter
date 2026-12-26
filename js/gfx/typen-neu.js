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
})();
