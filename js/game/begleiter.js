/* Glimmer als Begleiter (Belohnung des Schleichflugs, js/model/gaben.js): schwebt neben dem Schiff, holt einzeln Münzen, die ihm sonst entgingen, und bringt sie heim.
   Er kämpft nicht und zieht kein Feuer auf sich. Körper in S.ter: { kind: 'begleiter', x, y, m: Münze, die er gerade trägt oder holt } */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, Q = { tempo: 330, weit: 230, pause: 0.35 };
  const lade = sys.initTerrain;
  sys.initTerrain = function () { lade(); const S = G.S; if (!S.test && !S.schl && SP.gabeDa('glimmer')) S.ter.push({ kind: 'begleiter', t: 0, x: S.p.x, y: S.p.y + 30, m: null, da: false, ruhe: 1, frei: true }); };
  G.TER.begleiter = {
    step: function (b, dt) {
      const S = G.S, p = S.p; b.t += dt; b.ruhe -= dt;
      if (b.m && (b.m.dead || p.dead || S.over)) { b.m = null; b.da = false; }
      if (!b.m && b.ruhe <= 0 && !p.dead && !S.over) {   // die Münze, die am ehesten verloren geht
        let best = null; for (const m of S.coins) if (!m.dead && m.y > 40 && m.y < V.H - 20 && (m.x - p.x) * (m.x - p.x) + (m.y - p.y) * (m.y - p.y) < Q.weit * Q.weit && (!best || m.y > best.y)) best = m;
        b.m = best;
      }
      const zu = b.m && !b.da ? [b.m.x, b.m.y] : [p.x + 30 * Math.sin(b.t * 1.7), p.y + 22 + 8 * Math.cos(b.t * 2.3)], dx = zu[0] - b.x, dy = zu[1] - b.y, d = Math.sqrt(dx * dx + dy * dy) || 1, v = Math.min(d, (b.m ? Q.tempo : Math.min(Q.tempo, 60 + d * 4)) * dt);
      b.x += dx / d * v; b.y += dy / d * v;
      if (b.m && !b.da && d < 12) b.da = true;
      if (b.da) { b.m.x = b.x; b.m.y = b.y; b.m.vx = b.m.vy = 0; if ((b.x - p.x) * (b.x - p.x) + (b.y - p.y) * (b.y - p.y) < 40 * 40) { b.m = null; b.da = false; b.ruhe = Q.pause; } }
    }
  };
})();
