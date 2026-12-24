/* Zwischenbilder und Szenen der Hintergrundwelten 4 bis 6 (HINTERGRUENDE.md 3); Regeln und Helfer in welt-maler.js.
   Farbregel: kein Gold (Farbe der Beute) und nichts Leuchtendes in Rot bis Magenta (Farbe der Gefahr). Die Glut in Welt 4 ist dunkles
   Ziegelrot unter eigenem, niedrigerem Deckel. */
(function () {
  'use strict';
  const gfx = window.SP.gfx, M = gfx.weltMaler, H = M.h, TAU = Math.PI * 2;
  const wolke = H.wolke, grat = H.grat, st = H.st, jePunkt = H.jePunkt, misch = H.misch, dazu = H.dazu, mal = H.mal, zufall = M.zufall;
  /* Große Schwaden mit Licht von links oben: Q = Dichte, Helligkeit, leuchtender Saum. p = Ausschnitt des Rauschens */
  const Q = [0, 0, 0];
  function schwade(u, v, p) {
    const x = u + 0.4 * (wolke(u + 0.11 + p, v + 0.3) - 0.5), y = v + 0.4 * (wolke(u + 0.44, v + 0.62 + p) - 0.5), a = wolke(x + p, y + 0.2), b = grat(x * 2 + p, y * 2 + 0.2), d = a * 0.88 + b * 0.2;
    const li = (a - wolke(x + p - 0.02, y + 0.176)) * 6 + (b - grat(x * 2 + p - 0.018, y * 2 + 0.172)) * 0.55;
    Q[0] = st(0.42, 0.92, d); Q[1] = Math.max(0, Math.min(1, 0.36 + li * 1.4)); Q[2] = st(0.43, 0.53, d) * st(0.68, 0.54, d);
  }

  /* ---------- Welt 4: Geknackter Planet ----------
     Ein Gesteinsplanet, der Länge nach gespalten; zwischen den Hälften glimmt der Kern. Der Spalt öffnet sich über die Mission.
     Beim Boss halten Spinnfäden die Hälften zusammen; je Phase reißen einige, und der Spalt klafft weiter. */
  function riss(y) { return 0.085 * Math.sin(y * 4.1 + 0.6) + 0.05 * Math.sin(y * 9.7 + 2) + 0.03 * Math.abs(((y * 6.3 + 9) % 1) * 2 - 1) + 0.16 * (wolke(0.31, y * 0.6 + 0.4) - 0.5); }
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
      const wand = st(0.075, 0.03, s + 0.05 * (b - 0.5)); mal(o, 1 - 0.75 * wand); dazu(o, [170, 38, 14], 0.85 * wand * Math.exp(-s / 0.045));
      const sprung = st(0.013, 0.003, Math.abs(wolke(px * 1.5 + 0.2, py * 1.5) - 0.5)) * st(0.42, 0.08, s + 0.2 * a); mal(o, 1 - 0.6 * sprung); dazu(o, [130, 28, 12], 0.8 * sprung * st(0.4, 0.05, s));
    });
  }
  M.guertel = {
    bilder: {
      himmel: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // Staubwolken aus Umbra
        schwade(u, v * 2, 0.27); const k = Q[0], h = Q[1]; misch(o, [16, 9, 8], [150, 92, 62], k * (0.2 + 0.8 * h)); mal(o, 0.5 + 0.8 * h); dazu(o, [170, 118, 92], 0.55 * Q[2] * (0.15 + 0.95 * h)); dazu(o, [70, 16, 10], 0.6 * st(0.5, 0.8, wolke(u + 0.6, v * 2 + 0.55)));
      }) },
      kern: { w: 128, h: 256, malen: jePunkt(function (u, v, o) {   // Glut im Spalt
        const x = u * 2 - 1, y = v * 2 - 1, n = wolke(u * 0.7, v * 1.5), f = grat(u, v * 2 + 0.2 * n), k = Math.exp(-(x * x * 3 + y * y * 1.1) * 1.4);
        misch(o, [70, 12, 8], [206, 54, 20], k * (0.35 + 0.9 * st(0.35, 0.8, f))); o[3] = st(1, 0.75, Math.abs(x)) * st(1, 0.72, Math.abs(y));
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
      b.bild('kern', x, y, r * 0.75 + sp * 2, r * 1.9, w, { deckel: 0.5, hell: 0.95 + 0.12 * Math.sin(z.t * 0.9) + 0.3 * z.puls, echo: 0.4, buehne: 0.9 });
      const l = an(-0.4 * r - sp, 0), e = an(0.4 * r + sp, 0), ab = 0.035 * k + 0.03 * n;
      b.bild('links', l[0], l[1], 1.4 * r, 2.2 * r, w - ab, { echo: 1.1, hell: 1.25, buehne: 0.7 });
      b.bild('rechts', e[0], e[1], 1.4 * r, 2.2 * r, w + ab, { echo: 1.1, hell: 1.25, buehne: 0.7 });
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
     Man fliegt durch das Innere des Trägers: weiche Wände links und rechts, die atmen, davor Adern und Eikammern. Am Anfang noch
     Metall, das überwuchert ist; beim Boss laufen alle Adern auf den Kern zu, und die Kammern pulsieren gemeinsam. */
  function ufer(v, p) { return 0.19 + 0.045 * Math.sin(v * TAU + p) + 0.03 * Math.sin(v * TAU * 3 + p * 2) + 0.05 * (wolke(0.17 + p * 0.1, v) - 0.5); }   // Breite der Wand (Anteil am Bild)
  const KAMMERN = (function () {   // Nester aus einer großen und mehreren kleinen Kammern, links und rechts versetzt
    const r = zufall(88), l = [];
    for (let i = 0; i < 6; i++) { const s = i % 2, y = (i + 0.4 * r()) / 6, x = 0.13 + 0.05 * r(); for (let q = 0; q < 5; q++) { const g = q ? 0.018 + 0.02 * r() : 0.055 + 0.02 * r(), X = q ? x + (r() - 0.6) * 0.13 : x; l.push({ x: s ? 1 - X : X, y: q ? y + (q % 2 ? 1 : -1) * (0.05 + 0.04 * r()) : y, a: g, w: (r() - 0.5) * 1.4, k: r() }); } }
    return l;
  })();
  M.traeger = {
    bilder: {
      himmel: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // Tiefe: quellendes Gewebe, von hinten durchleuchtet
        schwade(u, v, 0.63); const k = Q[0], h = Q[1]; misch(o, [2, 22, 10], [40, 150, 54], k * (0.2 + 0.8 * h)); mal(o, 0.5 + 0.8 * h); dazu(o, [96, 220, 90], 0.6 * Q[2] * (0.15 + 0.95 * h));
      }) },
      metall: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // Schott: Platten, zum Teil überwachsen
        const X = u * 4, Y = v * 6 + (Math.floor(X) % 2) * 0.5, f = Math.min(X % 1, 1 - X % 1) * 1.5, g = Math.min(Y % 1, 1 - Y % 1), z = zufall(Math.floor(X) * 7 + (Math.floor(Y) % 6) * 31 + 3)(), n = wolke(u, v), w = st(0.42, 0.62, n);
        misch(o, [20, 48, 42], [74, 126, 108], 0.3 + 0.5 * z); mal(o, (0.35 + 0.65 * st(0.02, 0.07, Math.min(f, g))) * (0.8 + 0.5 * st(0.12, 0.05, g))); misch(o, o.slice(), [30, 110, 44], w); o[3] = st(0.75, 0.5, n);
      }) },
      wand: { w: 512, h: 512, malen: jePunkt(function (u, v, o) {   // beide Wände; Mitte frei, Rand weich, Falten und Adern
        const s = u < 0.5 ? u : 1 - u, p = u < 0.5 ? 0.4 : 2.9, d = ufer(v, p) - s, n = wolke(u * 2, v), w0 = v * 12 + d * 7 + 1.6 * (n - 0.5) + p, falte = Math.sin(w0 * TAU / 2), f2 = Math.sin((w0 - 0.14) * TAU / 2), ader = st(0.045, 0.008, Math.abs(wolke(u * 3 + 0.3, v * 2 + 0.6) - 0.5));
        const t = st(0, 0.17, d), li = 0.12 + 0.62 * Math.sqrt(Math.abs(falte)) + 0.7 * (Math.abs(f2) - Math.abs(falte)) + 0.5 * (wolke(u * 4, v * 4) - 0.5);
        misch(o, [8, 52, 16], [84, 196, 62], Math.max(0, Math.min(1, li))); dazu(o, [16, 44, 10], 0.6 * n); mal(o, (1.15 - 0.6 * t) * (0.25 + 0.85 * st(0.1, 0.75, li))); dazu(o, [100, 210, 60], 0.6 * ader * (0.3 + 0.7 * st(0.2, 0, d)));
        o[3] = st(-0.012, 0.05, d + 0.02 * (n - 0.5));
      }) },
      eier: { w: 512, h: 512, grob: jePunkt(function (u, v, o) { o[0] = 90; o[1] = 200; o[2] = 60; o[3] = 0.4 * st(0.12, 0.02, Math.min(u, 1 - u)); }), malen: jePunkt(function (u, v, o) {   // Kammern: durchscheinende Blasen mit dunklem Keim, ohne harte Kante
        o[0] = 70; o[1] = 180; o[2] = 60; o[3] = 0;
        for (const e of KAMMERN) {
          let dy = v - e.y; dy -= Math.round(dy); const dx = u - e.x; if (Math.abs(dx) > 0.12 || Math.abs(dy) > 0.12) continue;
          const c = Math.cos(e.w), s = Math.sin(e.w), X = (dx * c + dy * s) / e.a, Y = (-dx * s + dy * c) / (e.a * 1.35), d = Math.sqrt(X * X + Y * Y); if (d > 1.15) continue;
          const D = st(1.12, 0.72, d), keim = st(0.5, 0.22, Math.sqrt((X - 0.12) * (X - 0.12) + (Y - 0.15) * (Y - 0.15) * 0.6)), gl = st(0.42, 0.1, Math.sqrt((X + 0.4) * (X + 0.4) + (Y + 0.45) * (Y + 0.45)));
          if (D > o[3]) { misch(o, [16, 74, 30], [140, 244, 130], st(1, 0.45, d) * (0.6 + 0.4 * e.k)); mal(o, 1 - 0.78 * keim); dazu(o, [60, 80, 60], gl); o[3] = D; }
        }
      }) },
      adern: { w: 512, h: 256, malen: jePunkt(function (u, v, o) {   // rundum u, nach außen v: Stränge, die zum Kern laufen und sich verzweigen
        const n = wolke(u * 2, v) - 0.5, n2 = wolke(u * 4, v * 2 + 0.3) - 0.5, f = Math.abs(Math.sin((u * 9 + n * 1.7) * TAU / 2)), g = Math.abs(Math.sin((u * 21 + n2 * 2.4 + n * 2) * TAU / 2)), a = st(0.36, 0.03, f), b = st(0.3, 0.05, g) * 0.55;
        misch(o, [6, 44, 16], [90, 214, 80], Math.max(a * a, b * 0.8)); dazu(o, [20, 60, 20], wolke(u * 3, v * 3)); o[3] = 0.35 + 0.65 * Math.max(a, b);
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, frei = 1 - 0.85 * z.gang, atem = Math.sin(z.t * 0.85), puls = Math.pow(0.5 + 0.5 * Math.sin(z.t * 2.1), 3), bu = z.w.buehne;
      const b1 = 470 + 14 * atem - 26 * k - 12 * z.puls, b2 = 640 + 26 * atem - 60 * k;
      b.kachel('himmel', 620, 620, -z.px * 6, z.t * 14, { echo: 1.4, hell: 0.95 - 0.35 * n, schwung: [0.02, 0.02, 0.012, z.t * 0.25] });
      if (k < 0.5 && !n) b.kachel('metall', 330, 330, -z.px * 7 + 40, z.t * 16, { alpha: 0.85 * st(0.5, 0.2, k), hell: 0.8, echo: 1.2 });
      const kern = Math.max(n, 0.75 * st(0.62, 0.95, k));
      if (kern > 0.01) b.ring('adern', bu[0] - z.px * 8, bu[1] - z.py * 8, 720, 720, 0, { alpha: kern, innen: 0.06, hof: 0.16, mal: 1, log: 1, tiefe: 0.5, weit: z.t * 0.035, lauf: 0.01 * Math.sin(z.t * 0.3), hell: 0.75 + 0.5 * puls * n, echo: 1.2 });
      b.kachel('wand', b1, 620, 200 - b1 / 2 - z.px * 12, z.t * 18 + 200, { alpha: 0.92 * frei, hell: 0.8, echo: 1.3 });
      if (k > 0.2 || n) b.kachel('eier', b1 + 14, 700, 200 - (b1 + 14) / 2 - z.px * 14, z.t * 21, { alpha: st(0.2, 0.45, k) * (1 - 0.25 * n) * frei, hell: 0.9 + (n > 0 ? 0.7 * puls * n : 0.12 * atem) + 0.5 * z.puls, echo: 1, buehne: 0.5 });
      if (!z.sparsam) b.kachel('wand', b2, 900, 200 - b2 / 2 - z.px * 26, z.t * 38, { alpha: 0.95 * frei, hell: 0.4, echo: 1.2, schwung: [0.006, 0, 0.012, z.t * 0.5] });
    }
  };

  /* ---------- Welt 6: Das Loch ----------
     Ein schwarzes Loch mit schräger Scheibe. Hinter ihm wölbt sich das Licht der Scheibe als Bogen nach oben. Es wächst über die
     Mission und steht beim Boss genau hinter Erebos. Fast farblos, nur die Scheibe und die Schlieren sind kupfern. */
  M.schlund = {
    bilder: {
      himmel: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // kühler, fast farbloser Nebel
        schwade(u, v * 2, 0.81); const k = Q[0], h = Q[1]; misch(o, [5, 5, 9], [74, 76, 98], k * (0.2 + 0.8 * h)); mal(o, 0.5 + 0.8 * h); dazu(o, [104, 104, 126], 0.45 * Q[2] * h);
      }) },
      scheibe: { w: 512, h: 256, malen: jePunkt(function (u, v, o) {   // feine Bahnen in Umlaufrichtung, innen heiß, außen zerfasert
        const n = wolke(u, v * 2) - 0.5, y = v + 0.05 * n, a = wolke(u, y * 9), b = grat(u * 2, y * 5 + 0.3), k = 0.35 * a + 0.65 * st(0.32, 0.75, a) * (0.55 + 0.45 * b);
        misch(o, [48, 14, 10], [236, 112, 68], k * k * 1.3); dazu(o, [150, 110, 100], st(0.4, 0.02, v) * (0.3 + 0.7 * k)); mal(o, 0.3 + 0.8 * k + 0.3 * st(0.5, 0, v));
        o[3] = Math.min(1, st(0, 0.05, v) * st(1, 0.45, v + 0.25 * n) * (0.45 + 0.9 * k));
      }) },
      loch: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // vollkommenes Schwarz, darum der hauchdünne Lichtring und weicher Schein
        const x = u * 2 - 1, y = v * 2 - 1, r = Math.sqrt(x * x + y * y), g = st(0.018, 0.004, Math.abs(r - 0.7)), s = r > 0.7 ? Math.exp(-(r - 0.7) / 0.07) : 0;
        misch(o, [0, 0, 0], [226, 122, 78], s); if (g > 0) misch(o, o.slice(), [255, 226, 212], g); o[3] = r < 0.7 ? 1 : Math.max(g, 0.8 * s) * st(1, 0.92, r);
      }) },
      licht: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // der Lichtring allein, heller als alles andere
        const x = u * 2 - 1, y = v * 2 - 1; o[0] = 255; o[1] = 222; o[2] = 208; o[3] = st(0.02, 0.006, Math.abs(Math.sqrt(x * x + y * y) - 0.7));
      }) },
      staub: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // Schlieren, die ins Loch gezogen werden
        const a = wolke(u * 2, v), b = grat(u * 3 + 0.2 * a, v), k = st(0.45, 0.85, b); misch(o, [44, 34, 40], [210, 108, 72], k); o[3] = 0.85 * st(0.44, 0.78, a) * (0.3 + 0.7 * k);
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, bu = z.w.buehne, r = 40 + 62 * k + 24 * n, x = 262 - 62 * Math.max(k, n) - z.px * 7, y = 160 + 40 * k + (bu[1] + 5 - 200) * n - z.py * 8, w = -0.36 + 0.16 * n, rx = r * 3.4, ry = rx * (0.26 + 0.06 * n), lauf = z.t * 0.035;
      b.kachel('himmel', 760, 1520, -z.px * 4, z.t * 6, { sterne: 0.9, echo: 1.3, buehne: 0.4, hell: 0.9 - 0.45 * n });
      b.ring('staub', x, y, 800, 680, w, { alpha: 0.6 + 0.3 * k, innen: 0.08, hof: 0.3, mal: 2, log: 1, tiefe: 0.7, weit: z.t * 0.035, zug: 0.7, lauf: z.t * 0.014, hell: 0.75, echo: 1.3, buehne: 0 });
      const s = { innen: 0.34, mal: 2, lauf: lauf, tiefe: 0.999, hof: 0.04, hell: 0.85, echo: 0.6, buehne: 0 };
      b.ring('scheibe', x, y, rx, ry, w, Object.assign({ seite: -1 }, s));
      b.ring('scheibe', x, y, r * 1.85, r * 1.78, w, { innen: 0.55, mal: 1, lauf: -lauf * 0.7, tiefe: 0.8, hof: 0.05, hell: 0.7, echo: 0.5, seite: -1, buehne: 0 });   // Bogen: das Licht der Rückseite
      b.ring('scheibe', x, y, r * 1.45, r * 1.42, w, { alpha: 0.6, innen: 0.7, mal: 1, lauf: -lauf * 0.7, tiefe: 0.6, hof: 0.08, hell: 0.6, seite: 1, buehne: 0 });
      b.bild('loch', x, y, r / 0.35, r / 0.35, 0, { buehne: 0, hell: 1.3 + 0.8 * z.puls });
      b.bild('licht', x, y, r / 0.35, r / 0.35, 0, { fenster: 0.35 + 0.15 * z.puls, glanz: [1, 0.84, 0.76], buehne: 0 });
      b.ring('scheibe', x, y, rx, ry, w, Object.assign({ seite: 1 }, s));
    }
  };
})();
