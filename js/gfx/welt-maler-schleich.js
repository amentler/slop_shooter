/* Hintergrundwelt des Schleichflugs: Stille Tiefe. Ein dunkler Schlund mit weichem Dunst in Tinte und Pflaume, an den Rändern Felswände,
   in denen feine Adern glimmen. Bewusst die dunkelste Welt: Licht kommt von den Riesen und vom eigenen Schiff; am Ende hellt alles auf. */
(function () {
  'use strict';
  const gfx = window.SP.gfx, M = gfx.weltMaler, H = M.h, wolke = H.wolke, grat = H.grat, st = H.st, misch = H.misch, dazu = H.dazu, mal = H.mal, dunst = H.dunst, Q = H.Q;
  M.schleich = {
    bilder: {
      tiefe: { w: 256, h: 512, malen: H.jePunkt(function (u, v, o) {
        dunst(u, v * 2, 0.21); const k = Q[0], h = Q[1]; misch(o, [2, 5, 16], [44, 42, 104], k * (0.2 + 0.85 * h)); mal(o, 0.5 + 0.8 * h); dazu(o, [24, 84, 112], 0.35 * Q[2] * h);
      }) },
      wand: { w: 256, h: 512, malen: H.jePunkt(function (u, v, o) {   // Fels nur am Rand, zur Mitte ausgefranst; darin Adern
        const r = Math.min(u, 1 - u) * 2, n = wolke(u * 2 + 0.3, v * 2) - 0.5, g = grat(u * 3, v * 3), tief = st(0.4, 0.12, r + 0.34 * n), a = Math.abs(wolke(u * 3 + 0.1, v * 3 + 0.6) - 0.5);
        misch(o, [5, 8, 20], [38, 46, 84], 0.25 + 0.75 * g * st(0.1, 0.32, r + 0.3 * n)); dazu(o, [40, 170, 176], 0.8 * st(0.018, 0.003, a) * st(0.35, 0.65, wolke(u + 0.4, v + 0.2))); o[3] = tief * 0.95;
      }) },
      staub: { w: 256, h: 256, malen: H.jePunkt(function (u, v, o) { dunst(u, v, 0.77); misch(o, [30, 40, 92], [84, 110, 160], Q[1]); o[3] = 0.6 * st(0.35, 0.95, Q[0]); }) }
    },
    szene: function (z, b) {
      const t = z.t, s = z.sieg, wehen = [0.016, 0.014, 0.01, t * 0.14];
      b.kachel('tiefe', 760, 1500, -z.px * 5, t * 8, { sterne: 0.5, hell: 0.85 + 0.9 * s, echo: 1.1 });
      b.kachel('staub', 700, 820, -z.px * 14 + 60, t * 17, { alpha: 0.3 + 0.2 * s, hell: 0.7 + 0.8 * s, schwung: wehen });
      b.kachel('wand', 470, 1050, -35 - z.px * 20, t * 30, { hell: 0.9 + 0.6 * s, echo: 1.2 });
      if (!z.sparsam) b.kachel('staub', 1300, 1500, -z.px * 40 + 300, t * 52, { alpha: 0.16 + 0.14 * s, hell: 0.6, dreh: 0.25, schwung: wehen });
    }
  };
})();
