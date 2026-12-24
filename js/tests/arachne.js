/* Selbsttest der Arachne (?selftest=1): vier Beine je Seite, spiegelgleich; sie berühren das Schiff, lassen Schüsse durch, und
   zwischen ihnen passt das Schiff hindurch. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, r = 9 * SP.SIZE.ship;
    SP.ui.actions.start(0); const D = G.dev(), S = D.S; S.queue.length = 0; S.terQ = []; S.L = Object.assign({}, S.L, { boss: 'arachne' });
    sys.spawnBoss(); const e = S.boss; let e0 = null;
    for (let i = 0; i < 900 && !e0; i++) { S.p.inv = 1; S.p.x = S.p.tx = 200; S.p.y = S.p.ty = 800; D.update(1 / 60); if (e.y > 100 && !e.heb && e.legs.every(function (l) { return !l.go; })) e0 = e; }
    const L = e.legs, z = e.z || 1;
    ok('Arachne: vier Beine je Seite, Hüften spiegelgleich, Knie über der Kralle und außen', !!e0 && L.length === 8 && [0, 1, 2, 3].every(function (k) { const a = L[k], b = L[k + 4]; return a.hx === -b.hx && a.hy === b.hy && a.rx === -b.rx && a.ry === b.ry; }) &&
      L.every(function (l) { return l.ky < l.ty && l.s * l.kx > l.s * l.hx; }));
    ok('Arachne: Knie und Krallen berühren das Schiff, Schüsse gehen hindurch', L.every(function (l) { const x = e.x + l.kx * z, y = e.y + l.ky * z; return sys.touches(e, x, y, r) && sys.touches(e, e.x + l.tx * z, e.y + l.ty * z, r) && !sys.near(e, e.x + l.tx * z, e.y + l.ty * z, 3); }));
    /* Lücken: vorn in der Mitte, zwischen erstem und zweitem, zweitem und drittem Bein, je Seite */
    const frei = [[0, 0, 4]].concat([[0, 1], [1, 2], [4, 5], [5, 6]]).filter(function (q) {
      const a = L[q[q.length - 2]], b = L[q[q.length - 1]];
      for (let f = 0.2; f < 0.8; f += 0.04) if (!sys.touches(e, e.x + (a.tx + (b.tx - a.tx) * f) * z, e.y + (a.ty + (b.ty - a.ty) * f) * z, r)) return true;
      return false;
    });
    ok('Arachne: zwischen den Beinen passt das Schiff hindurch (' + frei.length + ' von 5 Lücken)', frei.length === 5);
    const k = L[1], p = S.p; p.x = p.tx = e.x + k.kx * z; p.y = p.ty = e.y + k.ky * z; p.inv = p.touchT = p.flingT = 0; p.shield = p.hull = 1e4; sys.bodyHit(e, 1 / 60);
    ok('Arachne: ein Bein schleudert das Schiff', p.flingT > 0);
    G.stop(); SP.ui.show('menu');
  });
})();
