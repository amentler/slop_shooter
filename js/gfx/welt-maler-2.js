/* Zwischenbilder und Szenen der Hintergrundwelten 4 bis 6 (HINTERGRUENDE.md 3); Regeln und Helfer in welt-maler.js.
   Farbregel: kein Gold (Farbe der Beute) und nichts Leuchtendes in Rot bis Magenta (Farbe der Gefahr). Die Glut in Welt 4 ist dunkles
   Ziegelrot unter eigenem, niedrigerem Deckel. */
(function () {
  'use strict';
  const gfx = window.SP.gfx, M = gfx.weltMaler, H = M.h, TAU = Math.PI * 2;
  const wolke = H.wolke, grat = H.grat, st = H.st, jePunkt = H.jePunkt, misch = H.misch, dazu = H.dazu, mal = H.mal, zufall = M.zufall, dunst = H.dunst, Q = H.Q;

  /* ---------- Welt 4: Geknackter Planet ----------
     Ein Gesteinsplanet, der Länge nach gespalten; zwischen den Hälften glimmt der Kern. Der Spalt öffnet sich über die Mission.
     Beim Boss halten Spinnfäden die Hälften zusammen; je Phase reißen einige, und der Spalt klafft weiter. */
  function riss(y) { return 0.085 * Math.sin(y * 4.1 + 0.6) + 0.05 * Math.sin(y * 9.7 + 2) + 0.05 * (wolke(0.7, y * 1.7 + 0.2) - 0.5) + 0.16 * (wolke(0.31, y * 0.6 + 0.4) - 0.5); }
  const KRATER = (function () { const r = zufall(41), l = []; for (let i = 0; i < 30; i++) { const w = r() * TAU, d = Math.sqrt(r()) * 0.93; l.push([Math.cos(w) * d, Math.sin(w) * d, 0.03 + 0.12 * Math.pow(r(), 2.2)]); } return l; })();
  function haelfte(seite) {   // Bild deckt x von -1,1 bis 0,3 (links) bzw. -0,3 bis 1,1 (rechts), y von -1,1 bis 1,1 (Einheit: Halbmesser)
    return jePunkt(function (u, v, o) {
      const x = (seite < 0 ? -1.1 : -0.3) + 1.4 * u, y = -1.1 + 2.2 * v, r = Math.sqrt(x * x + y * y), s = seite * (x - riss(y));
      o[0] = 60; o[1] = 40; o[2] = 32; o[3] = st(1.003, 0.985, r) * st(0, 0.012, s); if (o[3] <= 0) return;
      const nz = Math.sqrt(Math.max(0, 1 - r * r)), k = 1 / (0.55 + 0.45 * nz), px = x * k * 0.42 + 0.5, py = y * k * 0.42 + 0.5, a = wolke(px, py), b = grat(px * 2 + 0.1 * a, py * 2), a2 = wolke(px - 0.012, py - 0.012), b2 = grat(px * 2 + 0.1 * a - 0.02, py * 2 - 0.02);
      let kante = (a - a2) * 5 + (b - b2) * 0.9;
      for (const c of KRATER) { const dx = x - c[0], dy = y - c[1], d = Math.sqrt(dx * dx + dy * dy) / c[2]; if (d < 1.3) kante += (dx + dy) / c[2] * (0.42 * st(1.05, 0.8, d) - 0.45 * st(1.3, 1.08, d) * st(0.9, 1.05, d)); }
      const licht = Math.max(0, -0.62 * x - 0.5 * y + 0.62 * nz), hell = 0.08 + 1.05 * st(-0.05, 0.95, licht + kante * 0.35);
      misch(o, [104, 60, 42], [224, 164, 128], st(0.3, 0.72, a)); dazu(o, [-46, -34, -22], st(0.5, 0.85, b)); mal(o, hell);
      const rand = 1 - nz; dazu(o, [150, 108, 90], 0.6 * rand * rand * rand * st(0, 0.8, licht));
      /* Bruchkante: Gestein über glimmender Innenwand, dazu feine Sprünge im Umland */
      const wand = st(0.075, 0.03, s + 0.05 * (b - 0.5)); mal(o, 1 - 0.75 * wand); dazu(o, [120, 34, 16], 0.7 * wand * Math.exp(-s / 0.05));
      const sprung = st(0.013, 0.003, Math.abs(wolke(px * 1.5 + 0.2, py * 1.5) - 0.5)) * st(0.42, 0.08, s + 0.2 * a); mal(o, 1 - 0.6 * sprung); dazu(o, [96, 28, 14], 0.6 * sprung * st(0.4, 0.05, s));
    });
  }
  M.guertel = {
    bilder: {
      himmel: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // Staubwolken aus Umbra
        dunst(u, v * 2, 0.27); const k = Q[0], h = Q[1]; misch(o, [14, 9, 9], [118, 76, 58], k * (0.2 + 0.8 * h)); mal(o, 0.5 + 0.8 * h); dazu(o, [130, 92, 74], 0.55 * Q[2] * (0.15 + 0.95 * h)); dazu(o, [40, 14, 10], 0.5 * st(0.5, 0.8, wolke(u + 0.6, v * 2 + 0.55)));
      }) },
      kern: { w: 128, h: 256, malen: jePunkt(function (u, v, o) {   // Glut im Spalt
        const x = u * 2 - 1, y = v * 2 - 1, n = wolke(u * 0.7, v * 1.5), f = grat(u, v * 2 + 0.2 * n), k = Math.exp(-(x * x * 3 + y * y * 1.1) * 1.4);
        misch(o, [44, 12, 8], [168, 58, 28], k * (0.1 + 1.2 * st(0.25, 0.8, f))); o[3] = st(1, 0.75, Math.abs(x)) * st(1, 0.72, Math.abs(y));
      }) },
      links: { w: 256, h: 512, malen: haelfte(-1) },
      rechts: { w: 256, h: 512, malen: haelfte(1) },
      splitter: { w: 512, h: 512, malen: jePunkt(function (u, v, o) {   // treibende Bruchstücke in ihrem Staub: matt, kantig, nur oben im Licht
        const s0 = st(0.55, 0.85, wolke(u, v) * 0.7 + grat(u + 0.2, v) * 0.35); o[0] = 170; o[1] = 112; o[2] = 80; o[3] = 0.5 * s0;
        const z = 7, i = Math.floor(u * z), j = Math.floor(v * z);
        for (let q = 0; q < 9; q++) {
          const a = i + q % 3 - 1, b = j + (q / 3 | 0) - 1, r = zufall(((b + z) % z) * 71 + ((a + z) % z) * 13 + 5), g = r(); if (g < 0.5) continue;
          const mx = a + 0.2 + 0.6 * r(), my = b + 0.2 + 0.6 * r(), gr = 0.05 + 0.2 * Math.pow(r(), 3), w = r() * TAU, dx = u * z - mx, dy = v * z - my, d = Math.sqrt(dx * dx + dy * dy); if (d > gr * 1.6) continue;
          const t = Math.atan2(dy, dx) + w, n = 5 + Math.floor(r() * 3), eck = Math.cos(Math.PI / n) / Math.cos(((t * n / TAU % 1 + 1) % 1 - 0.5) * TAU / n), ra = gr * eck * (0.75 + 0.35 * Math.sin(t * 2 + w)), D = st(ra + 0.012, ra - 0.012, d);
          if (D > 0.5) { const h = 0.22 + 0.6 * st(0.5, -0.8, (dx + dy) / gr) + 0.5 * (grat(u * 4, v * 4) - 0.5); o[0] = 170 * h; o[1] = 122 * h; o[2] = 96 * h; o[3] = Math.max(o[3], D); }
        }
      }) },
      faden: { w: 256, h: 64, malen: jePunkt(function (u, v, o) {   // durchhängender Faden mit losen Fasern
        const y = v * 2 - 1, m = 0.5 * (1 - (u * 2 - 1) * (u * 2 - 1)) - 0.2, e = Math.abs(y - m), n = Math.abs(y - m * 0.55 - 0.12 * Math.sin(u * 17)); o[0] = 236; o[1] = 214; o[2] = 214;
        o[3] = Math.min(1, st(0.075, 0.015, e) + 0.35 * st(0.05, 0.01, n)) * st(0, 0.04, u) * st(1, 0.96, u);
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, ph = n > 0 ? (z.phase - 1) + (z.puls > 0 ? -z.puls * z.puls : 0) : 0;
      const x = 236 - 36 * k - z.px * 8, y = z.H * 0.40 - 50 * n - z.py * 9, r = 150 + 66 * k + 34 * n, w = 0.16 - 0.10 * n, sp = r * (0.035 + 0.11 * k + 0.07 * n + 0.05 * Math.max(0, ph));
      const c = Math.cos(w), s = Math.sin(w), an = function (q, t) { return [x + c * q - s * t, y + s * q + c * t]; };
      b.kachel('himmel', 800, 1600, -z.px * 5, z.t * 7, { sterne: 0.3, echo: 1.2, hell: 1 - 0.3 * n });
      b.bild('kern', x, y, r * 0.75 + sp * 2, r * 1.9, w, { ueber: 1.9 - 0.7 * n, hell: 1.5 + 0.12 * Math.sin(z.t * 0.9) + 0.3 * z.puls, echo: 0.4, buehne: 0.9 });
      const l = an(-0.4 * r - sp, 0), e = an(0.4 * r + sp, 0), ab = 0.035 * k + 0.03 * n;
      b.bild('links', l[0], l[1], 1.4 * r, 2.2 * r, w - ab, { echo: 1.1, hell: 1.4, ueber: 1.6 - 0.5 * n, buehne: 0.7 });
      b.bild('rechts', e[0], e[1], 1.4 * r, 2.2 * r, w + ab, { echo: 1.1, hell: 1.4, ueber: 1.6 - 0.5 * n, buehne: 0.7 });
      /* Fäden: erste gegen Ende des Flugs, sieben beim Boss; mit jeder Phase reißen zwei */
      const da = n > 0 ? 3 + 4 * n - 2 * Math.max(0, ph) : 3 * st(0.55, 0.95, k);
      for (let i = 0; i < 7 && da > 0; i++) {
        const a = Math.min(1, da - [4, 1, 5, 0, 3, 2, 6][i]); if (a <= 0.02) continue;
        const t = -0.66 + 0.22 * i, m = an(riss(t) * r, t * r); b.bild('faden', m[0], m[1] + 4, sp * 2 + r * 0.32, 30, w + 0.5 * Math.sin(i * 2.4), { alpha: 0.9 * a, fenster: 0.2, glanz: [0.95, 0.88, 0.88], buehne: 0.4 });
      }
      if (!z.sparsam) b.kachel('splitter', 900, 900, -z.px * 30 + 300, z.t * 40, { hell: 0.75, alpha: 0.8 - 0.45 * n, echo: 1.3, dreh: -0.35 });
    }
  };

  /* ---------- Welt 5: Im Leib ----------
     Tiefes Blaugrün, still und weich, wie unter Wasser. Dass es das Innere eines Wesens ist, ahnt man nur: matte Hautfalten, Adern
     und Kammern schimmern an den Rändern durch und atmen. Die Mitte bleibt dunkel. Beim Boss ziehen feine Adern zum Kern. */
  const KAMMERN = (function () {   // je Seite wenige, sehr verschieden große Kammern
    const r = zufall(88), l = [];
    for (let i = 0; i < 9; i++) { const s = i % 2, x = 0.05 + 0.12 * r(); l.push({ x: s ? 1 - x : x, y: (i + 0.6 * r()) / 9, a: 0.03 + 0.06 * r() * r(), w: (r() - 0.5) * 1.4, k: 0.4 + 0.6 * r() }); }
    return l;
  })();
  M.traeger = {
    bilder: {
      himmel: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // weiche Schwaden ohne harte Ränder
        const V = v * 2, x = u + 0.3 * (wolke(u + 0.11, V + 0.3) - 0.5), y = V + 0.3 * (wolke(u + 0.44, V + 0.62) - 0.5), a = wolke(x + 0.63, y + 0.2), li = 0.5 + 5 * (a - wolke(x + 0.6, y + 0.165)), k = st(0.3, 0.85, a);
        misch(o, [3, 20, 28], [26, 98, 96], k * (0.45 + 0.55 * Math.max(0, Math.min(1, li)))); dazu(o, [26, 66, 40], 0.7 * st(0.55, 0.85, wolke(u + 0.2, V + 0.75)) * k);
      }) },
      haut: { w: 512, h: 512, malen: jePunkt(function (u, v, o) {   // beide Ränder: Falten, Adern und Kammern, nach innen lange auslaufend
        const s = u < 0.5 ? u : 1 - u, p = u < 0.5 ? 0.4 : 2.9, n = wolke(u * 2, v) - 0.5, tief = 0.25 + 0.05 * Math.sin(v * TAU + p) + 0.16 * n, d = st(tief, tief - 0.24, s);
        const f = 0.5 + 0.5 * Math.sin((v * 7 + s * 9 + 2.6 * n + p) * TAU / 2 * 2), ader = st(0.05, 0.005, Math.abs(wolke(u * 2 + 0.3, v * 2 + 0.6) - 0.5)); misch(o, [6, 36, 42], [34, 104, 88], 0.25 + 0.45 * f + 0.6 * n); dazu(o, [36, 84, 58], 0.55 * ader);
        for (const e of KAMMERN) {
          let dy = v - e.y; dy -= Math.round(dy); const dx = u - e.x, c = Math.cos(e.w), q = Math.sin(e.w), X = (dx * c + dy * q) / e.a, Y = (-dx * q + dy * c) / (e.a * 1.4), t = Math.sqrt(X * X + Y * Y) + 0.5 * n; if (t > 1.5) continue;
          dazu(o, [40, 92, 62], e.k * st(1.4, 0.55, t)); mal(o, 1 - 0.55 * st(0.75, 0.1, Math.sqrt((X - 0.15) * (X - 0.15) + (Y - 0.2) * (Y - 0.2))));
        }
        o[3] = 0.9 * d;
      }) },
      adern: { w: 512, h: 256, malen: jePunkt(function (u, v, o) {   // rundum u, nach außen v: feine Stränge zum Kern
        const n = wolke(u * 2, v) - 0.5, n2 = wolke(u * 4, v * 2 + 0.3) - 0.5, f = Math.abs(Math.sin((u * 7 + n * 1.9) * TAU / 2)), g = Math.abs(Math.sin((u * 17 + n2 * 2.4 + n * 2) * TAU / 2)), a = st(0.3, 0.0, f), k = st(0.26, 0.0, g) * 0.5, m = Math.max(a * a, k * k);
        misch(o, [12, 60, 58], [70, 150, 108], m); o[3] = 0.75 * m * (0.5 + wolke(u * 3, v * 3));
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, frei = 1 - 0.85 * z.gang, atem = Math.sin(z.t * 0.7), puls = Math.pow(0.5 + 0.5 * Math.sin(z.t * 1.7), 3), bu = z.w.buehne, b1 = 500 - 70 * k + 9 * atem - 12 * z.puls, b2 = 690 - 110 * k + 16 * atem;
      b.kachel('himmel', 820, 1640, -z.px * 6, z.t * 13, { echo: 1.3, hell: 0.95 - 0.35 * n, schwung: [0.014, 0.014, 0.01, z.t * 0.22] });
      if (n > 0.01) b.ring('adern', bu[0] - z.px * 8, bu[1] - z.py * 8, 720, 720, 0, { alpha: 0.6 * n, innen: 0.07, hof: 0.2, mal: 1, log: 1, tiefe: 0.5, weit: z.t * 0.03, lauf: 0.01 * Math.sin(z.t * 0.3), hell: 0.7 + 0.25 * puls, echo: 1.1 });
      b.kachel('haut', b1, 760, 200 - b1 / 2 - z.px * 13, z.t * 20 + 200, { alpha: (0.66 + 0.32 * k) * frei, hell: 1 + 0.45 * k + 0.06 * atem + 0.3 * puls * n + 0.3 * z.puls, echo: 1.2, buehne: 0.6 });
      if (!z.sparsam) b.kachel('haut', b2, 1100, 200 - b2 / 2 - z.px * 28, z.t * 40, { alpha: 0.75 * frei, hell: 0.45, echo: 1.1, schwung: [0.006, 0, 0.01, z.t * 0.4] });
    }
  };

  /* ---------- Welt 6: Das Loch ----------
     Ein schwarzes Loch mit schräger Scheibe. Hinter ihm wölbt sich das Licht der Scheibe als Bogen nach oben. Es wächst über die
     Mission und steht beim Boss genau hinter Erebos. Fast farblos, nur die Scheibe und die Schlieren sind kupfern. */
  M.schlund = {
    bilder: {
      himmel: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // kühler, fast farbloser Nebel
        dunst(u, v * 2, 0.81); const k = Q[0], h = Q[1]; misch(o, [1, 1, 3], [104, 106, 146], k * (0.12 + 0.95 * h)); mal(o, 0.35 + 1.05 * h); dazu(o, [120, 118, 150], 0.5 * Q[2] * h); dazu(o, [70, 22, 6], 0.9 * k * st(0.45, 0.75, wolke(u + 0.3, v * 2 + 0.8)));
      }) },
      scheibe: { w: 512, h: 256, malen: jePunkt(function (u, v, o) {   // feine Bahnen in Umlaufrichtung, innen heiß, außen zerfasert
        const n = wolke(u, v * 2) - 0.5, y = v + 0.05 * n, a = wolke(u, y * 4), b = grat(u * 2, y * 2 + 0.3), k = 0.55 * a + 0.45 * st(0.25, 0.8, a) * (0.5 + 0.5 * b);
        misch(o, [36, 12, 9], [250, 128, 86], k * k * 1.5); dazu(o, [150, 130, 124], st(0.3, 0.03, v) * (0.3 + 0.7 * k)); mal(o, 0.12 + 0.95 * k + 0.5 * st(0.55, 0, v));
        o[3] = Math.min(1, st(0, 0.05, v) * st(1, 0.45, v + 0.25 * n) * (0.5 + 0.9 * k + 0.4 * st(0.5, 0.1, v)));
      }) },
      loch: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // vollkommenes Schwarz, darum der hauchdünne Lichtring und weicher Schein
        const x = u * 2 - 1, y = v * 2 - 1, r = Math.sqrt(x * x + y * y), g = st(0.018, 0.004, Math.abs(r - 0.7)), s = r > 0.7 ? Math.exp(-(r - 0.7) / 0.07) : 0;
        misch(o, [0, 0, 0], [226, 122, 78], s); if (g > 0) misch(o, o.slice(), [255, 226, 212], g); o[3] = r < 0.7 ? 1 : Math.max(g, 0.8 * s) * st(1, 0.92, r);
      }) },
      licht: { w: 512, h: 512, malen: jePunkt(function (u, v, o) {   // der Lichtring allein, heller als alles andere
        const x = u * 2 - 1, y = v * 2 - 1; o[0] = 255; o[1] = 222; o[2] = 208; o[3] = st(0.016, 0.003, Math.abs(Math.sqrt(x * x + y * y) - 0.7));
      }) },
      staub: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // Schlieren, die ins Loch gezogen werden
        const a = wolke(u * 2, v), b = grat(u * 3 + 0.2 * a, v), k = st(0.45, 0.85, b); misch(o, [44, 34, 40], [210, 108, 72], k); o[3] = 0.85 * st(0.44, 0.78, a) * (0.3 + 0.7 * k);
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, bu = z.w.buehne, r = 40 + 62 * k + 24 * n, x = 262 - 62 * Math.max(k, n) - z.px * 7, y = 160 + 40 * k + (bu[1] + 5 - 200) * n - z.py * 8, w = -0.36 + 0.16 * n, rx = r * 3.4, ry = rx * (0.26 + 0.06 * n), lauf = z.t * 0.035;
      b.kachel('himmel', 760, 1520, -z.px * 4, z.t * 6, { sterne: 1.8, echo: 1.3, buehne: 0.4, hell: 1.15 - 0.5 * n });
      b.ring('staub', x, y, 800, 680, w, { alpha: 0.6 + 0.3 * k, innen: 0.08, hof: 0.3, mal: 2, log: 1, tiefe: 0.7, weit: z.t * 0.035, zug: 0.7, lauf: z.t * 0.014, hell: 0.75, echo: 1.3, buehne: 0 });
      const s = { innen: 0.34, mal: 2, lauf: lauf, tiefe: 0.999, hof: 0.04, hell: 2.3 - 0.9 * n, ueber: 6.5 - 3.5 * n, echo: 0.6, buehne: 0.35 };
      b.ring('scheibe', x, y, rx, ry, w, Object.assign({ seite: -1 }, s));
      b.ring('scheibe', x, y, r * 1.85, r * 1.78, w, { innen: 0.55, mal: 1, lauf: -lauf * 0.7, tiefe: 0.8, hof: 0.05, hell: 2 - 0.7 * n, ueber: 5.5 - 2.7 * n, echo: 0.5, seite: -2, buehne: 0.35 });   // Bogen: das Licht der Rückseite
      b.ring('scheibe', x, y, r * 1.45, r * 1.42, w, { alpha: 0.6, innen: 0.7, mal: 1, lauf: -lauf * 0.7, tiefe: 0.6, hof: 0.08, hell: 1.5 - 0.4 * n, ueber: 4 - 2 * n, seite: 2, buehne: 0.35 });
      b.bild('loch', x, y, r / 0.35, r / 0.35, 0, { buehne: 0, hell: 1.8 + 0.8 * z.puls, ueber: 5 });
      b.bild('licht', x, y, r / 0.35, r / 0.35, 0, { ueber: 6, hell: 2.4, fenster: 0.45 + 0.05 * z.puls, glanz: [1, 0.84, 0.76], buehne: 0 });
      b.ring('scheibe', x, y, rx, ry, w, Object.assign({ seite: 1 }, s));
    }
  };
})();
