/* Zwischenbilder und Szenen der Hintergrundwelten 1 bis 3 (HINTERGRUENDE.md 3), dazu Rauschen und Helfer für alle Welten.
   Ein Maler ist eine Generatorfunktion (d, w, h): er füllt das RGBA-Feld d und gibt nach jeder Zeile mit yield die Rechenzeit
   zurück; js/gfx/welt.js führt ihn in Portionen aus. Alle Bilder wiederholen sich nahtlos, Kantenlängen sind Zweierpotenzen.
   Farben sind kräftig gemalt; auf dem Bildschirm gelten 110 % davon und der Helligkeitsdeckel.
   Gestaltungsregeln: keine runden hellen Punkte, keine hellen geschlossenen Umrisse, nichts Scharfes in Gegnergröße. */
(function () {
  'use strict';
  const gfx = window.SP.gfx, M = gfx.weltMaler, TAU = Math.PI * 2;
  function zufall(s) { s = (s * 48271 + 11) % 2147483647 || 1; return function () { s = s * 16807 % 2147483647; return s / 2147483647; }; }
  M.zufall = zufall;

  /* ---------- Rauschen: zwei nahtlose Tafeln (weiche Wolken, Grate), einmal gerechnet ---------- */
  const N = 256, TF = new Float32Array(N * N), TG = new Float32Array(N * N);
  let fertig = false;
  function* tafeln() {
    if (fertig) return;
    const r = zufall(4711), gx = new Float32Array(65536), gy = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) { const a = r() * TAU; gx[i] = Math.cos(a); gy[i] = Math.sin(a); }
    const ecke = function (o, p, i, j, x, y) { const k = ((j % p) * p + (i % p) + o * 7919) & 65535; return gx[k] * x + gy[k] * y; };
    const welle = function (o, p, x, y) {
      const i = Math.floor(x), j = Math.floor(y); x -= i; y -= j;
      const u = x * x * x * (x * (x * 6 - 15) + 10), v = y * y * y * (y * (y * 6 - 15) + 10), a = ecke(o, p, i, j, x, y), b = ecke(o, p, i + 1, j, x - 1, y), c = ecke(o, p, i, j + 1, x, y - 1), d = ecke(o, p, i + 1, j + 1, x - 1, y - 1);
      return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
    };
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        let f = 0, k = 0, a = 0.5, p = 4;
        for (let o = 0; o < 6; o++) { const n = welle(o, p, i / N * p, j / N * p); f += a * n; k += a * (1 - Math.min(1, Math.abs(n) * 2.6)); a *= 0.52; p *= 2; }
        TF[j * N + i] = 0.5 + f * 0.95; TG[j * N + i] = k / 0.98;
      }
      if (j % 4 === 3) yield;
    }
    fertig = true;
  }
  function lies(T, u, v) {
    let x = u * N, y = v * N; const i = Math.floor(x), j = Math.floor(y); x -= i; y -= j; x = x * x * (3 - 2 * x); y = y * y * (3 - 2 * y);
    const a = (j & 255) << 8, b = (j + 1 & 255) << 8, k = i & 255, l = i + 1 & 255;
    return (T[a + k] * (1 - x) + T[a + l] * x) * (1 - y) + (T[b + k] * (1 - x) + T[b + l] * x) * y;
  }
  function wolke(u, v) { return lies(TF, u, v); }
  function grat(u, v) { return lies(TG, u, v); }
  function st(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function hx(s) { return [parseInt(s.substr(1, 2), 16), parseInt(s.substr(3, 2), 16), parseInt(s.substr(5, 2), 16)]; }
  /* Maler je Bildpunkt: fn(u, v, o) schreibt o[0..3] (Farbe 0..255, Deckung 0..1). Leichtes Korn gegen Stufen. */
  function jePunkt(fn) {
    return function* (d, w, h) {
      yield* tafeln();
      const o = [0, 0, 0, 1], r = zufall(w * 3 + h);
      for (let j = 0, q = 0; j < h; j++) {
        for (let i = 0; i < w; i++, q += 4) { o[3] = 1; fn((i + 0.5) / w, (j + 0.5) / h, o, i, j); const k = r(); d[q] = o[0] + k - 0.5; d[q + 1] = o[1] + k - 0.5; d[q + 2] = o[2] + k - 0.5; d[q + 3] = o[3] * 255 + k - 0.5; }
        yield;
      }
    };
  }
  function misch(o, a, b, k) { for (let i = 0; i < 3; i++) o[i] = a[i] + (b[i] - a[i]) * k; }
  function dazu(o, c, k) { o[0] += c[0] * k; o[1] += c[1] * k; o[2] += c[2] * k; }
  function mal(o, k) { o[0] *= k; o[1] *= k; o[2] *= k; }
  /* Große Schwaden mit Licht von links oben: Q = Dichte, Helligkeit, leuchtender Saum. p = Ausschnitt des Rauschens */
  const Q = [0, 0, 0];
  function schwade(u, v, p) {
    const x = u + 0.4 * (wolke(u + 0.11 + p, v + 0.3) - 0.5), y = v + 0.4 * (wolke(u + 0.44, v + 0.62 + p) - 0.5), a = wolke(x + p, y + 0.2), b = grat(x * 2 + p, y * 2 + 0.2), d = a * 0.88 + b * 0.2;
    const li = (a - wolke(x + p - 0.02, y + 0.176)) * 6 + (b - grat(x * 2 + p - 0.018, y * 2 + 0.172)) * 0.55;
    Q[0] = st(0.42, 0.92, d); Q[1] = Math.max(0, Math.min(1, 0.36 + li * 1.4)); Q[2] = st(0.43, 0.53, d) * st(0.68, 0.54, d);
  }
  /* Wie schwade, aber ohne Kanten: große, weich auslaufende Massen */
  function dunst(u, v, p) {
    const x = u + 0.34 * (wolke(u + 0.11 + p, v + 0.3) - 0.5), y = v + 0.34 * (wolke(u + 0.44, v + 0.62 + p) - 0.5), a = wolke(x + p, y + 0.2), d = a * 0.95 + 0.07 * grat(x * 2 + p, y * 2 + 0.2);
    Q[0] = st(0.32, 0.9, d); Q[1] = Math.max(0, Math.min(1, 0.42 + (a - wolke(x + p - 0.03, y + 0.165)) * 4)); Q[2] = 0.5 * st(0.36, 0.54, d) * st(0.78, 0.54, d);
  }
  M.h = { schwade: schwade, dunst: dunst, Q: Q, wolke: wolke, grat: grat, st: st, hx: hx, jePunkt: jePunkt, tafeln: tafeln, misch: misch, dazu: dazu, mal: mal };

  /* ---------- Welt 1: Ringfriedhof ----------
     Ein Gasriese mit einem Ring aus Wracks. Man steigt zu ihm auf; beim Boss wandert er in den eigenen Schatten. */
  const W1 = { tief: hx('#0a2a58'), eis: hx('#2f96e0'), tuerkis: hx('#2aa0b8'), stahl: hx('#5a80a8') };
  M.truemmer = {
    bilder: {
      himmel: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // große Schwaden mit hellen Kanten zur Sonne (links oben), dazwischen tiefes Blau
        const V2 = v * 2, wx = wolke(u + 0.11, V2 + 0.3) - 0.5, wy = wolke(u + 0.44, V2 + 0.62) - 0.5, x = u + wx * 0.4, y = V2 + wy * 0.4, a = wolke(x + 0.5, y + 0.2), b = grat(x * 2 + 0.6, y * 2 + 0.2), d = a * 0.9 + b * 0.18;
        const li = (a - wolke(x + 0.48, y + 0.176)) * 6 + (b - grat(x * 2 + 0.582, y * 2 + 0.172)) * 0.5, k = st(0.42, 0.95, d), hell = Math.max(0, Math.min(1, 0.36 + li * 1.4)), saum = st(0.43, 0.53, d) * st(0.68, 0.54, d);
        misch(o, [2, 10, 30], W1.eis, k * (0.2 + 0.8 * hell)); mal(o, 0.5 + 0.8 * hell); dazu(o, [40, 130, 215], 0.6 * st(0.6, 1, hell) * k); dazu(o, [40, 170, 225], 0.9 * saum * (0.15 + 0.95 * hell));
      }) },
      planet: { w: 512, h: 256, malen: jePunkt(function (u, v, o) {   // Wolkenbänder, in Strömungsrichtung verwirbelt
        const s = wolke(u * 2, v * 2 + 0.2) - 0.5, s2 = wolke(u * 4 + s * 0.5, v * 4) - 0.5, y = v + s * 0.05 + s2 * 0.022;
        const band = 0.5 + 0.5 * Math.sin(y * 52 + 2.2 * Math.sin(y * 17)), fein = wolke(u + s * 0.12, y * 6 + 0.3), d = st(0.0, 1.05, band * 0.62 + fein * 0.7 - 0.1);
        misch(o, [6, 44, 160], [56, 158, 255], d); dazu(o, [0, 90, 120], 0.6 * st(0.55, 0.8, wolke(u + 0.3, y * 3 + 0.5))); dazu(o, [50, 90, 110], 0.8 * st(0.55, 0.85, fein) * d);
        const e = Math.hypot((u - 0.62) * 9, (y - 0.63) * 20); if (e < 1.6) misch(o, o.slice(), [190, 236, 250], 0.7 * st(1.5, 0.5, e + s2 * 1.5));   // Sturmauge
      }) },
      ring: { w: 512, h: 128, grob: jePunkt(function (u, v, o) { const f = grat(u * 2, v * 0.6 + 0.1); o[0] = 90 + 60 * f; o[1] = 140 + 60 * f; o[2] = 190 + 50 * f; o[3] = 0.8 * st(0, 0.12, v) * st(1, 0.86, v) * (0.3 + 0.7 * f) * (1 - 0.9 * st(0.05, 0.02, Math.abs(v - 0.6))); }), malen: function* (d, w, h) {   // Staubbahnen und Rümpfe; u = rundum, v = nach außen
        yield* tafeln();
        const r = zufall(77), teile = [];
        for (let i = 0; i < 170; i++) { const l = 2 + 15 * Math.pow(r(), 3); teile.push({ x: r() * w, y: 6 + r() * (h - 12), l: l, b: 0.8 + l * (0.1 + 0.12 * r()), w: (r() - 0.5) * 1.1, k: 0.35 + 0.65 * r(), s: r() * 9 }); }
        for (let j = 0; j < h; j++) {
          const v = (j + 0.5) / h, bahn = 0.5 + 0.5 * st(0.32, 0.68, wolke(0.13, v * 1.0 + 0.2)) , luecke = 1 - 0.92 * st(0.045, 0.02, Math.abs(v - 0.6)) - 0.7 * st(0.02, 0.008, Math.abs(v - 0.27)), rand = st(0, 0.12, v) * st(1, 0.86, v);
          for (let i = 0; i < w; i++) {
            const u = i / w, q = (j * w + i) * 4, f = grat(u * 2, v * 0.6 + 0.1), k = wolke(u * 5, v * 2), a = rand * luecke * bahn * (0.4 + 0.6 * st(0.3, 0.8, f)) * (0.7 + 0.6 * k);
            d[q] = 50 + 70 * f; d[q + 1] = 120 + 90 * f; d[q + 2] = 200 + 55 * f; d[q + 3] = 240 * Math.min(1, a);
          }
          if (j % 4 === 0) yield;
        }
        for (const p of teile) {   // Rümpfe: länglich, Oberseite im Licht, Unterseite schwarz
          const c = Math.cos(p.w), s = Math.sin(p.w), n = Math.ceil(p.l + 2);
          for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) {
            const a = x * c + y * s, b = -x * s + y * c, prof = p.b * (0.55 + 0.45 * Math.sin(a * 1.3 + p.s) * Math.sin(a * 0.5 + p.s * 2) + (a > p.l * 0.2 ? 0.3 : 0)), k = Math.min(1, Math.max(0, p.l - Math.abs(a) + 0.5)) * Math.min(1, Math.max(0, prof - Math.abs(b) + 0.6));
            const yy = Math.round(p.y + y); if (k <= 0 || yy < 0 || yy >= h) continue;
            const q = (yy * w + (Math.round(p.x + x) + w) % w) * 4, hell = b < -prof * 0.1 ? 0.6 + 0.7 * p.k : 0.28;
            d[q] += (130 * hell - d[q]) * k; d[q + 1] += (200 * hell - d[q + 1]) * k; d[q + 2] += (255 * hell - d[q + 2]) * k; d[q + 3] += ((b < -prof + 1.5 && p.l > 4 && p.k > 0.55 ? 255 : 238) - d[q + 3]) * k;   // Oberkante der großen Rümpfe glänzt
          }
          yield;
        }
      } },
      wrack: { w: 512, h: 256, malen: jePunkt(function (u, v, o) {   // zerbrochener Kreuzer, fast nur Umriss
        const x = u * 2 - 1, y = (v - 0.52) * 2, n = wolke(u * 2, v * 2) - 0.5, sch = Math.floor(u * 26), z = zufall(sch * 31 + 7)(), z2 = zufall(sch * 57 + 3)();
        let ob = 0.13 + 0.07 * z + 0.24 * st(0.62, 0.7, x) * st(0.92, 0.84, x) + 0.12 * st(-0.2, -0.1, x) * st(0.18, 0.08, x), un = 0.12 + 0.07 * z2 + 0.09 * st(0.3, 0.4, x) * st(0.8, 0.7, x);
        const nase = st(-0.92, -0.35, x), bruch = Math.abs(x + 0.33 + 0.35 * y + 0.35 * n) - 0.045; ob *= 0.25 + 0.75 * nase; un *= 0.25 + 0.75 * nase;
        const a = st(0.022, 0, -y - ob) * st(0.022, 0, y - un) * st(-0.93, -0.9, x) * st(0.95, 0.93, x + n * 0.12) * st(0, 0.03, bruch + 0.02 * n);
        const kante = st(0.07, 0, ob + y), platte = 0.55 + 0.45 * st(0.35, 0.65, wolke(Math.floor(u * 52) / 52 + 0.3, Math.floor(v * 40) / 40));
        misch(o, [6, 14, 26], [40, 72, 104], platte * st(0.35, -0.3, y)); dazu(o, [150, 210, 245], 0.8 * kante * (0.4 + 0.6 * z)); o[3] = a;
      }) },
      dunst: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // dünne, ziehende Schleier
        const a = wolke(u, v), b = grat(u + 0.35 * a, v * 2 + 0.3), k = st(0.6, 0.86, a * 0.7 + b * 0.35); misch(o, [30, 90, 140], [130, 205, 240], b * k); o[3] = 0.6 * k;
      }) }
    },
    szene: function (z, b) {
      const k = z.weg, H = z.H, x = 362 - 74 * k - z.px * 9, y = H * (0.80 - 0.13 * k) - z.py * 10 + 26 * z.boss, r = 196 + 112 * k, n = z.boss, w = -0.42;
      b.kachel('himmel', 760, 1520, -z.px * 5, z.t * 6, { sterne: 0.5, echo: 1.1, hell: 0.95 - 0.4 * n });
      const ring = { innen: 0.6, mal: 6, lauf: z.t * 0.012, hof: 0.03, echo: 0.9, hell: 1.9 - 0.7 * n, fenster: 0.45 };
      b.ring('ring', x, y, r * 2.25, r * 0.74, w, Object.assign({ seite: -1 }, ring));
      const s = 0.5 * n;   // die Sonne wandert hinter den Planeten
      b.kugel('planet', x, y, r, w + 0.12, { sonne: [-0.72 - 0.1 * s, -0.62, 0.34 - 1.1 * s], luft: [0.35 + 0.3 * n, 1.1 + 0.5 * n, 1.9 + 0.5 * n], dreh: z.t * 0.004, mal: 1, dunst: 11 - 4 * n, hell: 2.3 });
      b.ring('ring', x, y, r * 2.25, r * 0.74, w, Object.assign({ seite: 1 }, ring));
      if (!z.sparsam) {
        const q = z.t * 5.5 - 120;
        if (q < H + 260 && z.boss < 1) b.bild('wrack', 105 + q * 0.12 - z.px * 16, q - z.py * 14, 430, 215, 0.42 + z.t * 0.0012, { alpha: 1 - z.boss, echo: 0.8 });
        b.kachel('dunst', 860, 700, -z.px * 30, z.t * 46, { alpha: 0.85 - 0.3 * n, echo: 1.4, dreh: 0.3, schwung: [0.02, 0.02, 0.011, z.t * 0.15] });
      }
    }
  };

  /* ---------- Welt 2: Gewitterdom ----------
     Wolkentürme in drei Tiefen; Blitze leuchten sie von innen aus, und in manchem Blitz stehen drei Hälse. Beim Boss dreht sich
     alles um ein stilles, dunkles Auge. Violette Wolken mit türkis leuchtenden Rändern vor türkisem Grund. */
  function keil(x, y, ax, ay, bx, by, r0, r1) {   // Abstand zu einem Stab, der von r0 auf r1 dünner wird
    const dx = bx - ax, dy = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy))), ex = x - ax - dx * t, ey = y - ay - dy * t;
    return Math.sqrt(ex * ex + ey * ey) - r0 - (r1 - r0) * t;
  }
  /* Schatten eines Halses mit Kopf (Einheit: Bildbreite, y nach unten): Schädel, Kiefer, Hörner, Rückenzacken */
  function hals(x, y, s) {
    const t = Math.max(0, (y - s.y) / (2.05 - s.y)), m = s.x + s.kr * (Math.sin(t * 5 + s.ph) - Math.sin(s.ph)) + s.zieh * t, di = 0.030 + 0.045 * t, r = s.ri, k = s.gr, dx = (x - s.x) * r / k, dy = (y - s.y) / k;
    let d = y > s.y - 0.02 ? Math.abs(x - m) * 0.93 - di - 0.012 * Math.max(0, Math.sin(y * 62)) * (dx * k < (m - s.x) * r ? 1 : 0) : 1;
    if (dx > -0.32 && dx < 0.34 && dy > -0.3 && dy < 0.24) d = Math.min(d, k * Math.min(
      keil(dx, dy, -0.03, 0, 0.06, -0.005, 0.052, 0.038), keil(dx, dy, 0.05, -0.012, 0.24, 0.012, 0.034, 0.012), keil(dx, dy, 0.235, 0.005, 0.245, 0.035, 0.012, 0.002),
      keil(dx, dy, 0.02, 0.035, 0.18, 0.105, 0.026, 0.008), keil(dx, dy, -0.04, -0.03, -0.14, -0.10, 0.02, 0.009), keil(dx, dy, -0.14, -0.10, -0.25, -0.115, 0.009, 0.001),
      keil(dx, dy, -0.05, 0, -0.17, -0.025, 0.016, 0.001), keil(dx, dy, 0.03, -0.04, 0.0, -0.10, 0.014, 0.001)));
    return d;
  }
  const HAELSE = [{ x: 0.33, y: 0.62, kr: 0.07, ph: 0.3, zieh: 0.10, ri: -1, gr: 0.95 }, { x: 0.56, y: 0.36, kr: 0.06, ph: 2.4, zieh: 0.0, ri: 1, gr: 1.15 }, { x: 0.78, y: 0.88, kr: 0.05, ph: 1.2, zieh: -0.10, ri: 1, gr: 0.8 }];
  M.nebel = {
    bilder: {
      himmel: { w: 128, h: 256, malen: jePunkt(function (u, v, o) {
        const a = wolke(u, v + 0.2), b = wolke(u + 0.2 * a + 0.5, v + 0.1);
        misch(o, [14, 6, 38], [56, 20, 118], st(0.3, 0.8, a)); dazu(o, [10, 150, 150], 0.95 * st(0.42, 0.74, b));
      }) },
      wolke: { w: 512, h: 512, malen: jePunkt(function (u, v, o) {   // quellende Türme, Licht von links oben; Deckung = Dichte
        const wx = wolke(u + 0.31, v + 0.17) - 0.5, wy = wolke(u + 0.74, v + 0.52) - 0.5, x = u + wx * 0.42, y = v + wy * 0.42;
        const gr = wolke(x, y), bl = grat(x * 2 + 0.1, y * 2), b2 = grat(x * 2 + 0.082, y * 2 - 0.028), g2 = wolke(x - 0.018, y - 0.026), d = gr * 0.86 + bl * 0.22, li = (gr - g2) * 6.2 + (bl - b2) * 0.62;
        const k = st(0.42, 0.98, d), hell = Math.max(0, Math.min(1, 0.36 + li * 1.5));
        const saum = st(0.41, 0.50, d) * st(0.62, 0.50, d);
        misch(o, [34, 10, 78], [150, 62, 236], k * (0.25 + 0.75 * hell)); dazu(o, [120, 70, 150], 0.8 * st(0.55, 1, hell) * k); mal(o, 0.4 + 0.8 * hell); dazu(o, [40, 215, 200], 1.25 * saum * (0.25 + 0.95 * hell));
        o[3] = st(0.40, 0.66, d);
      }) },
      hals: { w: 256, h: 512, malen: jePunkt(function (u, v, o) { o[0] = 5; o[1] = 4; o[2] = 16; let d = 1; for (const s of HAELSE) d = Math.min(d, hals(u, v * 2, s)); o[3] = st(0.016, -0.010, d) * st(0.98, 0.7, v) * st(0.02, 0.1, u) * st(0.98, 0.9, u); }) }
    },
    szene: function (z, b) {
      const n = z.boss, a = 1 - n, k = z.weg, H = z.H, f = z.blitz * (0.5 + 0.5 * k);
      b.kachel('himmel', 620, 1100, -z.px * 4, z.t * 5, { sterne: 0.35 * (1 - k), blitz: 4.5, echo: 1.8, hell: 1.45 - 0.35 * k });
      if (a > 0) {
        b.kachel('wolke', 900, 900, -z.px * 9 + 90, z.t * 14, { alpha: 0.88 * a, blitz: 2.6, echo: 1.8, ton: [0.85, 0.85, 1], hell: 1.2 - 0.15 * k, schwung: [0.012, 0.012, 0.009, z.t * 0.13] });
        /* Das Wesen: nur im Licht jedes dritten Blitzes, hinter den vorderen Wolken */
        if (z.blitzNr % 3 === 1 && f > 0.02) b.bild('hals', 200 - z.px * 13, H * 0.52, 440, 880, 0, { alpha: Math.min(1, f * 1.9) * a, hell: 0.4 });
        b.kachel('wolke', 1500, 1300, -z.px * 26 + 500, z.t * 38 + 300, { alpha: (z.sparsam ? 0 : 0.62 + 0.26 * k) * a, blitz: 0.9, echo: 1.5, ton: [1.1, 0.9, 1], hell: 1.25 - 0.2 * k, dreh: 0.25, schwung: [0.016, 0.01, 0.007, z.t * 0.1 + 2] });
      }
      if (n > 0) {   // Auge des Sturms
        const x = z.w.buehne[0] - z.px * 8, y = z.w.buehne[1] - z.py * 8, u = -z.t * 0.013 - 0.05 * z.puls;
        b.ring('wolke', x, y, 840, 760, 0.3, { alpha: n, innen: 0.05, hof: 0.17, mal: 2, log: 1, tiefe: 0.52, weit: z.t * 0.012, zug: 0.62, lauf: u, blitz: 1.1, echo: 1.2, ton: [1, 1, 1.05], hell: 1.5 });
        if (!z.sparsam) b.ring('wolke', x, y, 900, 860, 0.1, { alpha: 0.7 * n, innen: 0.17, hof: 0.2, mal: 1, log: 1, tiefe: 0.4, weit: z.t * 0.02 + 0.4, zug: 0.5, lauf: u * 1.6 + 0.3, echo: 1, blitz: 0.8, ton: [1.15, 0.72, 1], hell: 1.35 });
      }
    }
  };

  /* ---------- Welt 3: Rostland ----------
     Tiefflug über einen roten Planeten: Gebirge, Schluchten, Krater und Ebenen in einem Licht von links oben, mit Schlagschatten.
     Darüber ziehen Staubwolken, deren Schatten auf dem Boden liegen. Auf den Ebenen wenige kleine Siedlungen der Zitadelle.
     Beim Boss sinkt die Sonne: Die Schatten gewinnen, ein Staubsturm zieht auf. */
  /* Beleuchtet ein Höhenfeld (nahtlos, HO[Zeile * w + Spalte]): Sonne links oben, weicher Schlagschatten; farbe(Höhe, u, v 0..2, C) nennt den Gesteinston */
  function* relief(d, w, h, HO, farbe) {
    const F = w / 512, S = 150 * F, C = [0, 0, 0], an = function (i, j) { return HO[((j + h) % h) * w + ((i + w) % w)]; };
    for (let j = 0; j < h; j++) {
      const v = (j + 0.5) / h * 2;
      for (let i = 0; i < w; i++) {
        const u = (i + 0.5) / w, z = HO[j * w + i], nx = (an(i - 1, j) - an(i + 1, j)) * S, ny = (an(i, j - 1) - an(i, j + 1)) * S, l = 1 / Math.sqrt(1 + nx * nx + ny * ny); let sch = 0;
        for (let k = 1; k <= 9; k++) { const q = k * k * 0.45 * F + k * F, e = an(Math.round(i - q * 0.8), Math.round(j - q * 0.6)) - z - q / F * 0.0042; if (e > sch) sch = e; }
        const licht = Math.max(0, (-0.62 * nx - 0.47 * ny + 0.63) * l) * (1 - 0.62 * st(0, 0.045, sch)), k = (0.2 + 1.12 * licht) * (0.96 + 0.08 * wolke(u * 9, v * 9)), q = (j * w + i) * 4;
        farbe(z, u, v, C); d[q] = C[0] * k; d[q + 1] = C[1] * k; d[q + 2] = C[2] * k + 5; d[q + 3] = 255;
      }
      yield;
    }
  }
  function* land(d, w, h) {
    yield* tafeln();
    const n = w * h, HO = new Float32Array(n), B = new Float32Array(n), r = zufall(303), kr = [], F = w / 512;
    for (let i = 0; i < 34; i++) kr.push([r(), r() * 2, 0.012 + 0.045 * Math.pow(r(), 3)]);
    kr.push([0.24, 0.42, 0.115], [0.78, 1.28, 0.15], [0.36, 1.74, 0.075], [0.84, 0.26, 0.06]);
    for (let j = 0; j < h; j++) {   // Großformen; die Scherung (x + y / 2) lässt das Muster erst nach der ganzen Bildhöhe wiederkehren
      const v = (j + 0.5) / h * 2;
      for (let i = 0; i < w; i++) {
        const u = (i + 0.5) / w, y = v + 0.1 * (wolke(u + 0.7 + v / 2, v + 0.1) - 0.5), x = u + v / 2 + 0.1 * (wolke(u + 0.13 + v / 2, v + 0.4) - 0.5), a = wolke(x, y + 0.3), berg = st(0.54, 0.7, a), g = grat(x + 0.2, y + 0.1), g2 = grat(x * 3, y * 3);
        HO[j * w + i] = 0.36 * a + 0.06 * wolke(x + 0.5, y) + berg * (0.2 * g * Math.sqrt(g) + 0.06 * g2 * g + 0.006 * grat(x * 8, y * 8)); B[j * w + i] = berg;
      }
      yield;
    }
    /* Ebenen glätten: zweimal weichgezeichnet, das Gebirge behält seine Grate */
    const G = Float32Array.from(HO), Z = new Float32Array(n), R = Math.max(1, Math.round(5 * F));
    for (let k = 0; k < 2; k++) {
      for (let j = 0; j < h; j++) { let s = 0; const o = j * w; for (let i = -R; i <= R; i++) s += G[o + (i + w) % w]; for (let i = 0; i < w; i++) { Z[o + i] = s / (2 * R + 1); s += G[o + (i + R + 1) % w] - G[o + (i - R + w) % w]; } if (j % 16 === 15) yield; }
      for (let i = 0; i < w; i++) { let s = 0; for (let j = -R; j <= R; j++) s += Z[(j + h) % h * w + i]; for (let j = 0; j < h; j++) { G[j * w + i] = s / (2 * R + 1); s += Z[(j + R + 1) % h * w + i] - Z[(j - R + h) % h * w + i]; } if (i % 16 === 15) yield; }
    }
    for (let j = 0; j < h; j++) {   // Schluchten und Krater
      const v = (j + 0.5) / h * 2;
      for (let i = 0; i < w; i++) {
        const u = (i + 0.5) / w, q = j * w + i, berg = B[q], un = wolke(u * 3, v * 3) - 0.5, c = Math.abs(wolke(u + v / 2 + 0.37 + 0.05 * un, v + 0.71) - 0.5), wo = st(0.5, 0.6, wolke(u + 0.8, v / 2 + 0.15)) * (1 - berg); let z = G[q] + (HO[q] - G[q]) * (0.1 + 0.9 * berg) + 0.0035 * wolke(u * 7, v * 7);
        z -= wo * (0.03 * st(0.03, 0.02, c) + 0.045 * st(0.014, 0.005, c));
        for (const k of kr) {
          let dx = u - k[0], dy = v - k[1]; dx -= Math.round(dx); dy -= 2 * Math.round(dy / 2); const e = Math.sqrt(dx * dx + dy * dy) / k[2]; if (e > 1.8) continue;
          const f = e + 0.2 * un, t = Math.min(0.1, k[2] * 1.1); z += t * (0.5 * Math.exp(-(f - 1) * (f - 1) * (f > 1 ? 9 : 40)) - 0.85 * st(1.0, 0.5, f) + (k[2] > 0.07 ? 0.3 * Math.exp(-f * f * 60) : 0)) * (1 - 0.7 * berg);
        }
        Z[q] = z;
      }
      yield;
    }
    HO.set(Z);
    yield* relief(d, w, h, HO, function (z, u, v, C) {
      const hoch = st(0.14, 0.5, z), art = wolke(u + 0.5, v * 0.5 + 0.2); C[0] = 78 + 76 * hoch + 26 * st(0.42, 0.7, art); C[1] = 30 + 48 * hoch + 12 * st(0.42, 0.7, art); C[2] = 21 + 36 * hoch + 6 * st(0.55, 0.3, art);
    });
    /* Siedlungen: ein paar Dutzend matte Lichter in den Ebenen, klein und unregelmäßig */
    if (w < 256) return;
    for (let s = 0, vers = 0; s < 4 && vers < 400; vers++) {
      const x = Math.floor(r() * w), y = Math.floor(r() * h); if (B[y * w + x] > 0.05) continue; s++;
      for (let i = 0; i < 46; i++) { const a = r() * TAU, e = 15 * F * r() * r(), X = (Math.round(x + Math.cos(a) * e * 1.5) + w) % w, Y = (Math.round(y + Math.sin(a) * e) + h) % h, q = (Y * w + X) * 4, k = 0.35 + 0.5 * r(); d[q] += (226 - d[q]) * k; d[q + 1] += (158 - d[q + 1]) * k; d[q + 2] += (150 - d[q + 2]) * k; }
    }
  }
  M.h.relief = relief;
  M.zitadelle = {
    bilder: {
      land: { w: 512, h: 1024, malen: land },
      staub: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // lockere Staubwolken, von links oben beschienen
        schwade(u, v, 0.52); const a = wolke(u + 0.52, v + 0.2); misch(o, [66, 28, 22], [184, 98, 80], Q[1]); o[3] = 0.9 * st(0.5, 0.86, a * 0.8 + 0.25 * grat(u * 2 + 0.3 * a, v * 2));
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, br = 500 + 130 * k, y = z.t * 20, sx = -z.px * 26, sy = z.t * 33;
      b.kachel('land', br, br * 2, -z.px * 9 + 200 * (1 - br / 500), y, { hell: 1.02 - 0.34 * n, echo: 1.1 });
      const st0 = { alpha: 0.4 + 0.2 * n, ton: [0.03, 0.01, 0.01], dreh: 0.2, schwung: [0.012, 0.012, 0.012, z.t * 0.1] };
      b.kachel('staub', 640, 560, sx + 34, sy + 46, st0);   // Wolkenschatten
      b.kachel('staub', 640, 560, sx, sy, { alpha: 0.62 + 0.1 * n, hell: 0.85 - 0.2 * n, echo: 1.3, dreh: 0.2, schwung: st0.schwung });
      if (!z.sparsam) b.kachel('staub', 1150, 1300, -z.px * 44 + 300, z.t * 62, { alpha: 0.3 + 0.35 * n, hell: 0.7, echo: 1.3, dreh: -0.4, schwung: [0.02, 0.015, 0.008, z.t * 0.16] });
    }
  };
})();
