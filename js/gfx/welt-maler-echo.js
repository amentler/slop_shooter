/* Hintergrundwelt der Mission Echo: Gedächtnis. Im Leib eines riesigen Wesens, warm und dunkel: weiche Gewebeschwaden in Aubergine und gebranntem Ton,
   an beiden Rändern Falten, durch die von innen Licht scheint, davor feine Nervenstränge, über die langsam Helligkeit läuft. Stumpf gegen das
   leuchtende Rot der Gefahr und ohne Gold. Beim Sieg wird der ganze Leib hell. */
(function () {
  'use strict';
  const gfx = window.SP.gfx, M = gfx.weltMaler, H = M.h, wolke = H.wolke, st = H.st, misch = H.misch, dazu = H.dazu, mal = H.mal, TAU = Math.PI * 2;
  M.echo = {
    bilder: {
      gewebe: { w: 256, h: 512, malen: H.jePunkt(function (u, v, o) {   // weiche Schwaden, von links oben beleuchtet
        const V = v * 2, x = u + 0.34 * (wolke(u + 0.17, V + 0.41) - 0.5), y = V + 0.34 * (wolke(u + 0.52, V + 0.73) - 0.5), a = wolke(x + 0.31, y + 0.66), li = 0.5 + 5 * (a - wolke(x + 0.28, y + 0.625)), k = st(0.28, 0.85, a);
        misch(o, [20, 10, 20], [112, 58, 58], k * (0.35 + 0.65 * Math.max(0, Math.min(1, li)))); dazu(o, [70, 40, 30], 0.5 * st(0.6, 0.88, wolke(u + 0.7, V + 0.1)) * k);
      }) },
      falten: { w: 512, h: 512, malen: H.jePunkt(function (u, v, o) {   // Ränder: Falten mit durchscheinendem Licht
        const s = Math.min(u, 1 - u), p = u < 0.5 ? 1.1 : 4, n = wolke(u * 2 + 0.4, v + 0.2) - 0.5, tief = 0.24 + 0.05 * Math.sin(v * TAU + p) + 0.17 * n, d = st(tief, tief - 0.23, s);
        const f = 0.5 + 0.5 * Math.sin((v * 5 + s * 7 + 2.9 * n + p) * TAU), kamm = Math.pow(f, 4); misch(o, [32, 15, 24], [132, 74, 66], 0.2 + 0.5 * f + 0.5 * n); mal(o, 0.75 + 0.4 * f); dazu(o, [96, 62, 48], 0.7 * kamm * st(0.35, 0.7, wolke(u + 0.6, v * 2 + 0.3)));
        o[3] = 0.92 * d;
      }) },
      nerven: { w: 512, h: 512, malen: H.jePunkt(function (u, v, o) {   // feine Stränge mit Knötchen
        const x = u + 0.12 * (wolke(u + 0.2, v + 0.5) - 0.5), y = v + 0.12 * (wolke(u + 0.6, v + 0.1) - 0.5), a = Math.abs(wolke(x * 2 + 0.3, y * 2 + 0.8) - 0.5), b = Math.abs(wolke(x * 3 + 0.7, y * 3 + 0.2) - 0.5), k = Math.max(st(0.022, 0.002, a), 0.55 * st(0.018, 0.002, b)), kn = st(0.05, 0.0, a + b);
        misch(o, [120, 74, 70], [236, 190, 172], Math.max(k * 0.4, kn)); o[3] = Math.max(0.6 * k, 0.9 * kn) * (0.35 + 0.8 * wolke(u + 0.1, v + 0.4));
      }) }
    },
    szene: function (z, b) {
      const s = z.sieg, atem = Math.sin(z.t * 0.6), puls = Math.pow(0.5 + 0.5 * Math.sin(z.t * 1.3), 4), b1 = 470 + 10 * atem - 40 * z.boss;
      b.kachel('gewebe', 780, 1560, -z.px * 6, z.t * 14, { hell: 1.5 + 0.9 * s, echo: 1.2, schwung: [0.014, 0.012, 0.01, z.t * 0.2] });
      b.kachel('nerven', 560, 560, -z.px * 11 + 80, z.t * 22, { alpha: 0.5 + 0.2 * puls + 0.4 * s, hell: 1 + 0.5 * puls + 0.6 * s, echo: 1.2, schwung: [0.008, 0.008, 0.012, z.t * 0.3] });
      b.kachel('falten', b1, 800, 200 - b1 / 2 - z.px * 16, z.t * 30, { alpha: 0.9, hell: 1.4 + 0.15 * puls + 0.8 * s, echo: 1.2, buehne: 0.6 });
      if (!z.sparsam) b.kachel('falten', 640 + 14 * atem, 1150, -120 - z.px * 30, z.t * 52 + 300, { alpha: 0.6, hell: 0.45 + 0.6 * s, schwung: [0.006, 0, 0.01, z.t * 0.35] });
    }
  };
})();
