/* Selbsttest der Bildsprache (?selftest=1): Beute ist golden gefasst, Gegnerprojektile sind pink bis magenta – nie golden, gelb oder
   orange. Flammen, Strahlen und Blitze sind ausgenommen. Farben der Spielerwaffen prüft die Waffenprüfung mit gfx.goldig. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx;
  const ton = function (h) {   // Farbton in Grad, Sättigung 0..1
    const v = [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16) / 255; }), M = Math.max.apply(null, v), d = M - Math.min.apply(null, v);
    if (!d) return [0, 0];
    const t = M === v[0] ? ((v[1] - v[2]) / d + 6) % 6 : M === v[1] ? (v[2] - v[0]) / d + 2 : (v[0] - v[1]) / d + 4; return [t * 60, d / M];
  };
  /* Liegt die Farbe im Gold-, Gelb- oder Orangebereich, der der Beute gehört? */
  gfx.goldig = function (h) { const t = ton(h); return t[1] > 0.3 && t[0] >= 18 && t[0] <= 68; };
  const rot = function (h) { const t = ton(h)[0]; return t >= 300 && t <= 340; };
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, M = SP.MODULES, bad = [];
    ok('Z Bildsprache: Beute golden, Gefahr pink bis magenta', gfx.goldig(gfx.BEUTE) && rot(gfx.FOE) && Object.keys(gfx.GEFAHR).length === 5 && Object.keys(gfx.GEFAHR).every(function (k) { return rot(gfx.GEFAHR[k]); }));
    ok('Z Trefferwirkungen: kein Zeichen golden', Object.keys(gfx.EFFECT).every(function (k) { return !gfx.goldig(gfx.EFFECT[k]); }));
    /* Jede Waffe in Gegnerhand und Bossgeschosse in Gold: die gezeichneten Farben abhören. */
    SP.ui.actions.start(0); const S = G.S, put = gfx.art.put, shot = gfx.drawShot, cv = document.createElement('canvas').getContext('2d'), seen = [];
    gfx.drawShot = function (c, b) { seen.push([b.tg0, b.rb ? '#ffff00' : b.color, b.c2, b.c3]); };
    S.eb = Object.keys(M).filter(function (id) { return ['flame', 'beam', 'aura'].indexOf(M[id].m && M[id].m.form) < 0; }).map(function (id) { const w = M[id]; return { x: 100, y: 100, vx: 0, vy: 90, r: 4, arm: {}, tg0: id, form: 'bullet', tg: {}, color: w.color[0], c2: w.color[1], c3: w.color[2], rb: true }; });
    gfx.drawEnemyShots(cv, 1); gfx.drawShot = shot;
    seen.forEach(function (q) { if (q.slice(1).some(function (h) { return !h || !rot(h); })) bad.push(q[0]); });
    ok('Z Projektile aus Spielerwaffen tragen in Gegnerhand den Gefahrenton (' + seen.length + ') ' + bad.join(' '), seen.length > 10 && !bad.length);
    let keys = []; gfx.art.put = function (c, key) { keys.push(key); };
    S.eb = ['kugel', 'pfeil', 'tropfen', 'schwer', 'ring', undefined].map(function (l) { return { x: 50, y: 50, vx: 0, vy: 90, r: 4.5, look: l, color: '#ffb03d' }; });
    gfx.drawEnemyShots(cv, 1); gfx.art.put = put; S.eb = []; G.stop();
    ok('Z Gegnergeschosse: jede Form im Gefahrenton, gleich welche Farbe der Schütze hat', keys.length === 6 && keys.every(function (k) { return rot(k.slice(-7)); }));
    SP.ui.show('menu');
  });
})();
