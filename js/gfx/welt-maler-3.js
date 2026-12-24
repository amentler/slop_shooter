/* Zwischenbilder und Szenen der Hintergrundwelten 7 und 8 (HINTERGRUENDE.md 3); Regeln und Helfer in welt-maler.js.
   Farbregel wie überall: kein Gold (Beute), nichts Leuchtendes in Rot bis Magenta (Gefahr). */
(function () {
  'use strict';
  const gfx = window.SP.gfx, M = gfx.weltMaler, H = M.h, TAU = Math.PI * 2;
  const wolke = H.wolke, grat = H.grat, st = H.st, jePunkt = H.jePunkt, misch = H.misch, dazu = H.dazu, mal = H.mal, dunst = H.dunst, Q = H.Q;

  /* ---------- Welt 7: Polarlichtsee ----------
     Lichtvorhänge über einem gefrorenen Meer, das sie gespiegelt zeigt. Der Horizont steigt mit jeder Etappe, bis fast nur noch
     das Spiegelbild zu sehen ist. Beim Boss macht es nicht mehr mit: oben steht alles still, unten weht es weiter; in der letzten
     Phase läuft ein Sprung durch das Eis. */
  M.spiegelmeer = {
    bilder: {
      himmel: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {
        dunst(u, v, 0.37); const k = Q[0], h = Q[1]; misch(o, [3, 14, 22], [30, 104, 112], k * (0.2 + 0.8 * h)); mal(o, 0.5 + 0.8 * h); dazu(o, [40, 130, 130], 0.4 * Q[2] * h);
      }) },
      vorhang: { w: 512, h: 256, malen: jePunkt(function (u, v, o) {   // zwei gefaltete Lichtbänder: unten eine scharfe helle Kante, nach oben in Strahlen verlaufend
        let hell = 0, kern = 0;
        for (let i = 0; i < 2; i++) {
          const p = 0.37 * i, uu = u + 0.05 * Math.sin(u * TAU * 2 + 1.3 * i), saum = 0.88 - 0.3 * i + (0.075 - 0.02 * i) * Math.sin(uu * TAU * (1 + i) + 2 * i) + 0.035 * Math.sin(uu * TAU * 5 + i), d = saum - v; if (d < -0.02) continue;
          const dicht = st(0.36, 0.62, wolke(u * 2 + p, 0.31 + p)), strahl = 0.3 + 0.7 * st(0.25, 0.8, grat(u * 7 + p, 0.4 + p + 0.03 * v)), hoch = 0.1 + 0.3 * wolke(u * 4 + p, 0.7 + p) * (0.4 + 0.6 * dicht);
          const a = st(-0.02, 0.012, d) * Math.exp(-Math.max(0, d) / hoch) * (0.12 + 0.88 * dicht) * strahl * (1 - 0.25 * i); hell += a; kern += a * st(0.55, 0, d / hoch);
        }
        misch(o, [14, 120, 170], [80, 255, 190], st(0, 0.4, kern)); dazu(o, [90, 0, 40], st(0.5, 1, kern)); o[3] = Math.min(1, hell * 2.1) * st(0, 0.1, v) * st(1, 0.97, v);
      }) },
      grat: { w: 512, h: 64, malen: jePunkt(function (u, v, o) {   // ferne Eisberge am Horizont, nur Umriss mit blassem Rücken
        const k = 0.72 - 0.5 * st(0.42, 0.85, wolke(u * 2, 0.33) * 0.7 + 0.35 * grat(u * 4, 0.6)) , d = v - k; misch(o, [40, 110, 118], [5, 26, 34], st(0, 0.3, d + 0.1 * grat(u * 6, v))); o[3] = st(0, 0.03, d);
      }) },
      eis: { w: 512, h: 512, malen: jePunkt(function (u, v, o) {   // Schollen: matte Flächen, dunkle Fugen, blasse Bruchkanten
        const x = u + 0.12 * (wolke(u + 0.2, v) - 0.5), y = v + 0.12 * (wolke(u, v + 0.4) - 0.5), a = wolke(x * 2 + 0.1, y * 2), b = wolke(x * 2 + 0.6, y * 2 + 0.45), f = Math.min(Math.abs(a - 0.5), Math.abs(b - 0.5)), fein = Math.abs(wolke(x * 4 + 0.3, y * 4 + 0.7) - 0.5), n = wolke(u, v * 2 + 0.3), s = wolke(u * 5, v * 5);
        const fl = 0.35 + 0.65 * st(0.3, 0.7, (a > 0.5 ? 0.35 : 0) + (b > 0.5 ? 0.25 : 0) + 0.5 * n); misch(o, [10, 44, 54], [70, 160, 160], fl * (0.6 + 0.5 * s));
        const fuge = st(0.02, 0.006, f), kante = st(0.05, 0.022, f) * (1 - fuge); dazu(o, [80, 130, 125], 0.6 * kante); mal(o, 1 - 0.8 * fuge); dazu(o, [40, 80, 80], 0.5 * st(0.008, 0.002, fein) * (1 - fuge));
        o[3] = Math.max(0.42 + 0.35 * fl, 0.95 * fuge);
      }) },
      sprung: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // gezackter Riss mit Seitenästen
        const x = u - 0.5, z = 0.16 * (wolke(0.4, v * 2) - 0.5) + 0.05 * (Math.abs((v * 11 % 1) * 2 - 1) - 0.5) + 0.03 * (Math.abs((v * 27 % 1) * 2 - 1) - 0.5), d = Math.abs(x - z), w = v * 7 % 1, seite = Math.floor(v * 7) % 2 ? 1 : -1, ast = Math.abs((x - z) * seite - 0.32 * (1 - w)) + (w < 0.12 ? 1 : 0), b = 0.022 * (1 - v * 0.5);
        const tief = Math.max(st(b, b * 0.5, d), 0.8 * st(0.012, 0.004, ast) * st(0, 0.3, w)), rand = st(b * 2.6, b, d) * (1 - tief); misch(o, [150, 236, 226], [1, 8, 12], tief); o[3] = Math.min(1, tief + 0.7 * rand) * st(0, 0.04, v) * st(1, 0.9, v);
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, HO = z.H, hz = HO * (0.70 - 0.52 * k) + (HO * 0.40 - HO * 0.18) * n - z.py * 14, f = z.f;
      if (n > 0 && f.steht === undefined) f.steht = z.t;
      const oben = n > 0 ? f.steht : z.t, unten = z.t, hoch = Math.max(330, HO * 0.55), weg = function (t, p) { return [0.02, 0.025, 0.012, t * 0.42 + p]; };
      /* Himmel */
      b.feld(-30, -30, 430, hz);
      b.kachel('himmel', 700, 700, -z.px * 4, oben * 4, { sterne: 1, echo: 1.2, hell: 0.6 - 0.2 * n, deckel: 0.3 });
      b.kachel('vorhang', 900, hoch, -z.px * 8 + oben * 5, hz + 6, { hell: 2.1 - 0.9 * n, ueber: 3 - 1.4 * n, echo: 0.9, schwung: weg(oben, 0) });
      if (!z.sparsam) b.kachel('vorhang', 560, hoch * 1.5, -z.px * 15 - oben * 9 + 170, hz + 40, { alpha: 0.5, hell: 1.5 - 0.7 * n, ueber: 2.2 - 1 * n, echo: 0.9, schwung: weg(oben, 2) });
      /* Spiegelbild: dieselben Vorhänge kopfüber, zittriger, darunter die Schollen */
      b.feld(-30, hz, 430, HO + 30);
      const zitter = [0.006 + 0.008 * n, 0.012, 0.05, unten * 1.1];
      b.kachel('himmel', 700, -700, -z.px * 4, hz * 2 - unten * 4, { echo: 1.2, hell: 0.5, deckel: 0.22 });
      b.kachel('eis', 640, 460, -z.px * 16, hz + unten * 30, { alpha: 0.9, hell: 0.8, echo: 1.3, deckel: 0.42 });
      b.kachel('vorhang', 900, -hoch * 1.25, -z.px * 8 + unten * (5 + 16 * n), hz - 6, { alpha: 0.72, hell: 1.2 + 0.3 * n, echo: 0.9, schwung: zitter });
      if (n > 0 && z.phase >= 3) b.bild('sprung', 200 - z.px * 16, hz + (HO - hz) * 0.5, 300, (HO - hz) * 1.05, 0.05, { alpha: 1 - z.puls, buehne: 0 });
      b.feld();
      b.feld(-30, hz - 63, 430, hz); b.kachel('grat', 620, 64, -z.px * 7 + 90, hz, { hell: 0.9 - 0.3 * n });
      b.feld(-30, hz, 430, hz + 50); b.kachel('grat', 620, -51, -z.px * 7 + 90, hz, { hell: 0.6, alpha: 0.7, schwung: [0.006, 0, 0.12, unten * 1.4] });
      b.feld();
    }
  };

  /* ---------- Welt 8: Dämmerungsgrenze ----------
     Ein Himmel aus Glut und einer aus Nacht. Etappe 1 liegt ganz am Tag, Etappe 2 ganz in der Nacht, danach teilt die Grenze das
     Bild und folgt der echten Dämmerungsgrenze des Spiels. Über allem steht ein Gestirn, das links Sonne und rechts Mond ist: das
     Gesicht des Janus. */
  M.zwielicht = {
    bilder: {
      glut: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // Glutwolken: verkohlte Tiefe, brennende Ränder
        dunst(u, v * 2, 0.19); const k = Q[0], h = Q[1]; misch(o, [24, 7, 5], [148, 60, 34], k * (0.12 + 0.88 * h)); mal(o, 0.45 + 0.8 * h); dazu(o, [150, 70, 42], 0.6 * Q[2] * (0.1 + 0.95 * h));
      }) },
      nacht: { w: 256, h: 512, malen: jePunkt(function (u, v, o) {   // kalte Wolkendecke mit Lücken
        dunst(u, v * 2, 0.71); const k = Q[0], h = Q[1]; misch(o, [3, 8, 24], [34, 70, 150], k * (0.15 + 0.85 * h)); mal(o, 0.45 + 0.8 * h); dazu(o, [56, 100, 170], 0.55 * Q[2] * (0.1 + 0.95 * h));
      }) },
      sonne: { w: 256, h: 128, malen: jePunkt(function (u, v, o) {   // brodelnde Oberfläche
        const n = wolke(u * 2, v * 2) - 0.5, g = grat(u * 3 + 0.3 * n, v * 3), a = wolke(u * 3 + 0.4, v * 3); misch(o, [190, 46, 20], [255, 124, 74], st(0.3, 0.85, g * 0.7 + a * 0.4)); mal(o, 0.55 + 0.6 * st(0.3, 0.6, a));
      }) },
      mond: { w: 256, h: 128, malen: jePunkt(function (u, v, o) {   // dunkle Meere, helles Hochland
        const a = wolke(u * 2, v * 2), b = grat(u * 4, v * 4), k = st(0.4, 0.62, a), l = (a - wolke(u * 2 - 0.02, v * 2 - 0.02)) * 5; misch(o, [26, 44, 110], [120, 158, 236], k * 0.8 + 0.2 * b); mal(o, 0.8 + l);
      }) },
      bahn: { w: 256, h: 256, malen: jePunkt(function (u, v, o) {   // flirrende Hitze (am Tag) und Dunst (nachts), je nach Ton
        const a = wolke(u, v), k = st(0.55, 0.85, grat(u * 2 + 0.3 * a, v + 0.2) * 0.6 + a * 0.45); o[0] = 220; o[1] = 200; o[2] = 200; mal(o, 0.4 + 0.7 * k); o[3] = 0.7 * k;
      }) },
      saum: { w: 128, h: 512, malen: jePunkt(function (u, v, o) {   // die Grenze: ausgefranster Lichtsaum, links glühend, rechts kalt
        const x = u * 2 - 1 + 0.5 * (wolke(0.2, v) - 0.5) + 0.35 * (wolke(u * 0.5 + 0.6, v * 3) - 0.5), a = Math.abs(x), kern = Math.exp(-x * x * 60);
        misch(o, [200, 70, 34], [40, 88, 200], st(-0.25, 0.25, x)); dazu(o, [150, 130, 120], kern); o[3] = Math.min(1, st(0.85, 0.05, a) * 0.9 + kern) * st(1, 0.8, Math.abs(u * 2 - 1));
      }) }
    },
    szene: function (z, b) {
      const n = z.boss, k = z.weg, HO = z.H, g = z.grenze, tag = Math.min(1, Math.max(0, g / 400)), r = 92 + 30 * k + 26 * n, x = 200 + (1 - Math.max(k, n)) * 70 - z.px * 9, y = z.w.buehne[1] - 26 * (1 - n) - z.py * 9, bei = g > -40 && g < 440;
      if (g > -30) {   // Tagseite
        b.feld(-30, -30, g, HO + 30);
        b.kachel('glut', 760, 1520, -z.px * 5, z.t * 9, { echo: 1.2, hell: 1 - 0.3 * n, deckel: 0.52, schwung: [0.006, 0.004, 0.03, z.t * 0.8] });
        b.kugel('sonne', x, y, r, 0.3, { sonne: [-0.25, -0.2, 1], luft: [1.5, 0.55, 0.2], dreh: z.t * 0.012, mal: 1, dunst: 2.5, hell: 3.2 - n, ueber: 3 - 1.4 * n, echo: 0.5, buehne: 0.55 });
        if (!z.sparsam) b.kachel('bahn', 520, 800, -z.px * 26, z.t * 52, { ton: [0.85, 0.3, 0.12], alpha: 0.5 - 0.2 * n, deckel: 0.7, echo: 1.2, schwung: [0.025, 0.01, 0.02, z.t * 1.3] });
      }
      if (g < 430) {   // Nachtseite
        b.feld(g, -30, 430, HO + 30);
        b.kachel('nacht', 760, 1520, -z.px * 5 + 210, z.t * 9, { sterne: 1, echo: 1.3, hell: 0.95 - 0.3 * n, deckel: 0.7 });
        b.kugel('mond', x, y, r, -0.25, { sonne: tag > 0.02 ? [-0.75, -0.35, 0.55] : [0.7, -0.5, 0.35], luft: [0.35, 0.65, 1.7], dreh: 0.3 + z.t * 0.004, mal: 1, dunst: 7, hell: 2.6 - 0.8 * n, ueber: 3 - 1.4 * n, echo: 0.8, buehne: 0.55 });
        if (!z.sparsam) b.kachel('bahn', 620, 700, -z.px * 26 + 90, z.t * 40, { ton: [0.2, 0.4, 1], alpha: 0.6 - 0.25 * n, echo: 1.3, dreh: 0.25 });
      }
      b.feld();
      if (bei) b.bild('saum', g, HO / 2, 150 + 40 * z.puls + 90 * z.sieg, HO + 120, 0, { echo: 0.6, hell: 1.1 + 0.4 * z.puls, buehne: 0.3, schwung: [0.02, 0, 0.02, z.t * 0.5] });
    }
  };
})();
