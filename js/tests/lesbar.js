/* Selbsttest der Lesbarkeit im eigenen Feuer (?selftest=1): Gegnergeschosse vor einer Wand aus weißen Strahlen, mit Bloom, mit und ohne
   WebGL. Kontrast = hellste zu dunkelster Leuchtdichte am Ort des Geschosses nach WCAG. Ausführliche Messung: tools/groesse/lesbar.html. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const G = SP.game, gfx = SP.gfx, L = gfx.leucht, V = gfx.view, vor = !!L.webgl(), bloom = SP.save.bloom, k = document.createElement('canvas'), x = k.getContext('2d', { willReadFrequently: true });
    const lin = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
    const messen = function () {
      SP.save.bloom = true; SP.ui.actions.start(0); const S = G.dev().S, p = S.p; S.t = 5; S.banner = null; S.enemies = []; S.ter = []; S.texts = []; p.x = 200; p.y = V.H - 150; S.beams = []; S.eb = [];
      for (let i = 0; i < 22; i++) S.beams.push({ x: 90 + i * 10, y: p.y - 20, a: -Math.PI / 2, len: 420, half: 5, color: '#ffffff', c2: '#ffffff', tg: {}, z: 1, n: 1 });
      ['kugel', 'pfeil', 'tropfen', 'schwer', 'ring'].forEach(function (l, i) { S.eb.push({ x: 120 + i * 40, y: p.y - 200, vx: 0, vy: 90, r: 4.5 * SP.SIZE.foeShot, look: l, color: '#ffb03d' }); });
      gfx.render(); const cv = document.getElementById('cv'), l = L.webgl() ? L.leinwand() : null, s = V.scale;
      k.width = cv.width; k.height = cv.height; x.fillStyle = '#03040b'; x.fillRect(0, 0, k.width, k.height); x.drawImage(cv, 0, 0); if (l) x.drawImage(l, 0, 0, k.width, k.height);
      const min = Math.min.apply(null, S.eb.map(function (b) {
        const n = Math.round(18 * s), d = x.getImageData(Math.round((b.x - 9) * s), Math.round((b.y - 9) * s), n, n).data, a = [];
        for (let i = 0; i < d.length; i += 4) a.push(0.2126 * lin(d[i]) + 0.7152 * lin(d[i + 1]) + 0.0722 * lin(d[i + 2]));
        a.sort(function (u, v) { return u - v; }); return (a[a.length * 0.9 | 0] + 0.05) / (a[a.length * 0.1 | 0] + 0.05);
      }));
      G.stop(); return min;
    };
    if (vor) { const a = messen(); t.ok('L Gegnergeschosse heben sich vor weißem Dauerfeuer ab, mit WebGL (' + a.toFixed(1) + ' : 1)', a >= 4.5); L.webgl(false); }
    const b = messen(); t.ok('L Gegnergeschosse heben sich vor weißem Dauerfeuer ab, ohne WebGL (' + b.toFixed(1) + ' : 1)', b >= 4.5);
    if (vor) L.webgl(true);
    SP.save.bloom = bloom; SP.ui.show('menu');
  });
})();
