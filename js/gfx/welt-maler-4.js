/* Zwischenbilder und Szenen der Hintergrundwelten 9 und 10 (HINTERGRUENDE.md 3); Regeln und Helfer in welt-maler.js.
   Farbregel wie überall: kein Gold (Beute), nichts Leuchtendes in Rot bis Magenta (Gefahr). */
(function () {
  'use strict';
  const gfx = window.SP.gfx, M = gfx.weltMaler, H = M.h, TAU = Math.PI * 2;
  const wolke = H.wolke, grat = H.grat, st = H.st, jePunkt = H.jePunkt, misch = H.misch, dazu = H.dazu, mal = H.mal, dunst = H.dunst, Q = H.Q;

  /* ---------- Welt 9: Schwefelschlucht ----------
     Schneller Tiefflug über einer gewundenen Schlucht in stumpfem Schwefelgelb. Der Grund liegt dunkel in der Bildmitte, Dampf zieht
     darüber. Die Jagd führt tiefer hinein: Die Wände rücken näher, beim Boss steht der Dampf dicht. */
  function* schlucht(d, w, h) {
    yield* H.tafeln();
    const HO = new Float32Array(w * h);
    for (let j = 0; j < h; j++) {
      const v = (j + 0.5) / h * 2, p = v * TAU / 2, mitte = 0.5 + 0.13 * Math.sin(p) + 0.05 * Math.sin(2 * p + 1.1) + 0.025 * Math.sin(5 * p + 2);
      for (let i = 0; i < w; i++) {
        const u = (i + 0.5) / w, x = u + 0.08 * (wolke(u + 0.13, v + 0.4) - 0.5), n = wolke(u * 2, v * 2) - 0.5, n2 = wolke(u * 5, v * 5) - 0.5, a = wolke(x, v + 0.3), g = grat(x + 0.2, v + 0.1), g2 = grat(u * 3, v * 3);
        const e = Math.abs(u - mitte) - 0.1 - 0.1 * n - 0.025 * n2, neben = Math.abs(wolke(x + 0.37, v + 0.71) - 0.5) + 0.02 * n2, oben = st(0.03, 0.1, e);   // Abstand zur Wand; Seitenschluchten
        let z = 0.4 + 0.12 * a + 0.05 * g * g2 + 0.004 * wolke(u * 8, v * 8);
        z -= oben * (0.05 * st(0.035, 0.02, neben) + 0.06 * st(0.018, 0.006, neben));
        z -= 0.1 * st(0.1, 0.075, e + 0.03 * n) + 0.12 * st(0.05, 0.02, e) + 0.14 * st(0.005, -0.025, e) - 0.02 * st(-0.02, -0.06, e) * g2;   // drei Gesteinsstufen
        HO[j * w + i] = z;
      }
      yield;
    }
    yield* H.relief(d, w, h, HO, function (z, u, v, C) {   // Hochfläche fahl, Schichten in den Wänden, der Grund grünlich dunkel
      const hoch = st(0.06, 0.46, z), schicht = st(0.4, 0.6, wolke(0.3, z * 7)) * st(0.5, 0.35, z) * st(0.08, 0.16, z), art = st(0.42, 0.7, wolke(u + 0.5, v + 0.2));
      C[0] = 30 + 112 * hoch + 12 * art - 14 * schicht; C[1] = 38 + 98 * hoch + 10 * art - 16 * schicht; C[2] = 26 + 40 * hoch - 6 * schicht;
    });
  }
  M.treibjagd = {
    bilder: {
      boden: { w: 512, h: 1024, malen: schlucht },
      dampf: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // weiche Schwaden, von links oben beschienen
        dunst(u, v, 0.43); misch(o, [44, 48, 26], [158, 158, 104], Q[1]); o[3] = 0.85 * st(0.3, 0.95, Q[0]);
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, br = 540 + 170 * k + 40 * n, t = z.t, sx = -z.px * 30, wehen = [0.014, 0.012, 0.012, t * 0.2];
      b.kachel('boden', br, br * 2, 200 - br / 2 - z.px * 11, t * 46, { hell: 1 - 0.34 * n, echo: 1.1 });
      b.kachel('dampf', 620, 700, sx + 30, t * 70 + 44, { alpha: 0.4 + 0.15 * n, ton: [0.02, 0.02, 0.01], schwung: wehen });   // Schatten der Schwaden
      b.kachel('dampf', 620, 700, sx, t * 70, { alpha: 0.42 + 0.16 * n, hell: 0.8 - 0.2 * n, echo: 1.3, schwung: wehen });
      if (!z.sparsam) b.kachel('dampf', 1200, 1500, -z.px * 48 + 260, t * 120, { alpha: 0.22 + 0.33 * n, hell: 0.62, echo: 1.3, dreh: -0.3, schwung: [0.02, 0.015, 0.008, t * 0.24] });
    }
  };

  /* ---------- Welt 10: Weltenuhr ----------
     Eine Staubscheibe um eine junge Sonne, aus der gerade Welten entstehen: breite weiche Bahnen, dazwischen leere Rillen, in denen
     Monde laufen. Alles rückt im Takt weiter wie ein Uhrwerk, sehr sanft. Die Scheibe richtet sich über die Mission auf, bis Kronos
     in ihrer Mitte steht. */
  const RILLEN = [0.26, 0.45, 0.72], BREIT = [0.022, 0.05, 0.03];   // Ort der leeren Rillen, von innen (0) nach außen (1)
  M.herzwerk = {
    bilder: {
      himmel: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // stille Schwaden in Petrol
        dunst(u, v * 2, 0.63); const k = Q[0], h = Q[1]; misch(o, [1, 9, 14], [28, 88, 106], k * (0.15 + 0.9 * h)); mal(o, 0.5 + 0.85 * h); dazu(o, [30, 92, 104], 0.4 * Q[2] * h);
      }) },
      scheibe: { w: 512, h: 256, malen: jePunkt(function (u, v, o) {   // u = rundum, v = nach außen
        const n = wolke(u, v * 2) - 0.5, y = v + 0.05 * n, a = wolke(0.21, y * 3 + 0.1), b = wolke(u * 2, y * 4 + 0.3), f = grat(u * 2 + 0.2 * n, y * 2 + 0.4); let r = 1;
        for (let i = 0; i < 3; i++) r *= 1 - 0.8 * st(BREIT[i] * 1.8, BREIT[i] * 0.2, Math.abs(y - RILLEN[i]));
        const k = st(0.2, 0.8, 0.55 * a + 0.35 * b + 0.15 * f); misch(o, [24, 62, 74], [236, 168, 134], st(0.95, 0.05, v) * (0.45 + 0.6 * k)); mal(o, (0.3 + 0.8 * k) * (0.35 + 1.5 * Math.exp(-v * 2.6)));
        o[3] = r * st(0, 0.14, v) * st(1, 0.62, v + 0.1 * n) * (0.35 + 0.75 * k);
      }) },
      mond: { w: 256, h: 128, malen: jePunkt(function (u, v, o) {
        const a = wolke(u * 2, v * 2), c = grat(u * 4, v * 4); misch(o, [60, 74, 80], [176, 164, 152], 0.75 * st(0.35, 0.65, a) + 0.25 * c);
      }) },
      herz: { w: 128, h: 128, malen: jePunkt(function (u, v, o) {   // die junge Sonne im Dunst
        const x = u * 2 - 1, y = v * 2 - 1, r = Math.sqrt(x * x + y * y); misch(o, [214, 122, 88], [255, 236, 220], st(0.4, 0.1, r)); o[3] = Math.min(1, st(0.2, 0.1, r) + 0.85 * Math.exp(-r * r * 7)) * st(1, 0.75, r);
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, bu = z.w.buehne, r = 215 + 95 * k + 30 * n, auf = 0.36 + 0.3 * k + 0.26 * n, w = -0.42 + 0.22 * k + 0.1 * n;
      const x = 262 - 62 * Math.max(k, n) - z.px * 8, y = z.H * 0.27 * (1 - n) + bu[1] * n - z.py * 9, s = Math.floor(z.t / 2), q = z.t / 2 - s, uhr = s + st(0, 0.45, q);   // alle zwei Sekunden ein weicher Ruck
      const c = Math.cos(w), e = Math.sin(w), innen = 0.12;
      b.kachel('himmel', 800, 1600, -z.px * 5, z.t * 7, { sterne: 1.1, echo: 1.2, hell: 1 - 0.35 * n });
      b.ring('scheibe', x, y, r, r * auf, w, { innen: innen, mal: 1, lauf: uhr * 0.006, tiefe: 0.999, hof: 0.03, hell: 1.5 - 0.5 * n, ueber: 6 - 3.8 * n, echo: 1 });
      b.bild('herz', x, y, r * 0.62, r * 0.62 * (0.5 + 0.5 * auf), w, { hell: 1.3 - 0.3 * n + 0.2 * z.puls, ueber: 22 - 20 * n, echo: 0.6 });
      for (let i = 0; i < 3; i++) {   // Monde in den Rillen, von der Sonne beschienen
        const a = i * 2.3 + 0.9 - uhr * (0.055 - 0.014 * i), R = (innen + (1 - innen) * RILLEN[i]) * r, X = Math.cos(a) * R, Y = Math.sin(a) * R * auf, l = Math.sqrt(X * X + Y * Y) || 1, gx = c * X - e * Y, gy = e * X + c * Y;
        b.kugel('mond', x + gx, y + gy, (4.5 + 2.6 * i) * r / 260, 0, { sonne: [-gx / l, -gy / l, 0.45], luft: [0.5, 0.9, 1], dreh: z.t * 0.01, mal: 1, dunst: 12, hell: 2 - 0.6 * n, ueber: 2 });
      }
      if (!z.sparsam) b.kachel('himmel', 1300, 1900, -z.px * 34 + 420, z.t * 38, { alpha: 0.22 + 0.12 * n, hell: 0.8, echo: 1.3, dreh: 0.3, deckel: 0.7 });
    }
  };
})();
