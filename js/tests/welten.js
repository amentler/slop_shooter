/* Selbsttest der Hintergrundwelten (?selftest=1, aufgerufen aus main.js): Zuordnung, eigene Paletten, Lesbarkeit der
   Gegnergeschosse an der hellsten Stelle, kein Griff in den Zufall des Spiels, Grenzen des Bildspeichers. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, welt = SP.gfx.welt, G = SP.game, ids = Object.keys(SP.WELTEN), rng = SP.rng, mr = Math.random;
    const pal = ids.map(function (k) { return SP.WELTEN[k].farben.join(); }), einzeln = [].concat.apply([], ids.map(function (k) { return SP.WELTEN[k].farben; }));
    ok('H Welten: je Welt eigene Palette und eigene Szene, keine Farbe doppelt', ids.every(function (k) { return welt.maler[k] && welt.maler[k].szene && SP.WELTEN[k].farben.length === 4; }) &&
      new Set(pal).size === ids.length && new Set(einzeln).size === einzeln.length && new Set(ids.map(function (k) { return welt.maler[k].szene; })).size === ids.length);
    ok('H Welten: kein Gold, das ist die Farbe der Beute', einzeln.every(function (c) { const r = parseInt(c.substr(1, 2), 16), g = parseInt(c.substr(3, 2), 16), b = parseInt(c.substr(5, 2), 16); return !(r > 170 && g > 0.55 * r && g < 0.95 * r && b < 0.55 * r); }));
    ok('H Welten: Missionen 1 bis 8 haben ihre Welt', SP.LEVELS.slice(0, 8).every(function (l) { return !!SP.WELTEN[l.id]; }));
    /* Farben der Gegnergeschosse samt Bossen und dem feindlichen Rand (enemy-shots.js) */
    const f = { '#ff2e5e': 1, '#ff3d6e': 1, '#ff2ea6': 1, '#ff3df0': 1 };   // auf Karmin und Glut zählt besonders Rot bis Magenta
    for (const k in SP.ENEMIES) { const e = SP.ENEMIES[k]; if (e.fire || e.gun || e.blast || e.arc) f[e.color] = 1; }
    for (const k in SP.BOSSES) f[SP.BOSSES[k].color] = 1;
    for (const k in SP.gfx.GEFAHR) f[SP.gfx.GEFAHR[k]] = 1;
    const dunkel = Math.min.apply(null, Object.keys(f).map(welt.leuchtdichte)), schlecht = [];
    let griff = 0, speicher = 0, hellste = 0;
    SP.LEVELS.forEach(function (l, i) {
      if (!SP.WELTEN[l.id]) return;
      SP.ui.actions.start(i); const S = G.S, T = S.t; welt.fertig(l.id);
      SP.rng = Math.random = function () { griff++; return 0.5; };
      [[2, null], [40, null], [60, { phase: 1, x: 200, y: 160 }]].forEach(function (z) {
        S.t = z[0]; S.boss = z[1]; welt.bild(S); for (let n = 0; n < (z[1] ? 40 : 3); n++) { S.t += 0.1; welt.sofort = n > 38; if (n > 36) welt.bild(S); else welt.lauf(S); } welt.sofort = false;
        const m = welt.messen(S), k = (dunkel + 0.05) / (m.max + 0.05), km = (dunkel + 0.05) / (m.mitte + 0.05); hellste = Math.max(hellste, m.max); const v = welt.messen(S, true); hellste = Math.max(hellste, v.max); if (v.unten > SP.WELT_DECKEL || v.ueber > 0.15) schlecht.push(l.id + ' Licht ' + v.unten.toFixed(3) + ' ' + v.ueber.toFixed(2)); if (!(k >= 2) || !(km >= 3) || !(m.max > 0.004)) schlecht.push(l.id + ' ' + k.toFixed(2) + ' Mitte ' + km.toFixed(2));
      });
      SP.rng = rng; Math.random = mr; speicher = Math.max(speicher, welt.speicher()); S.t = T; S.boss = null; G.stop();
    });
    ok('H Welten: Gegnergeschosse gegen den Hintergrund in der Mitte 3 : 1, am Rand 2 : 1 ' + schlecht.join(', '), !schlecht.length);
    /* Dunkler Saum: auf jedem Strahl von der Mitte nach außen liegt eine Stelle, gegen die die Farbe 4,5 : 1 hat – auf der hellsten Kulisse */
    const n = document.createElement('canvas'), c = n.getContext('2d', { willReadFrequently: true }), g = Math.round(255 * (1.055 * Math.pow(hellste, 1 / 2.4) - 0.055)), ohne = [], hex = function (v) { return ('0' + v.toString(16)).slice(-2); }; n.width = n.height = 40;
    ['kugel', 'pfeil', 'tropfen', 'schwer', 'ring'].forEach(function (look) {
      Object.keys(f).forEach(function (col) {
        if (!/^#[0-9a-f]{6}$/i.test(col)) return;
        c.fillStyle = 'rgb(' + g + ',' + g + ',' + g + ')'; c.fillRect(0, 0, 40, 40); SP.gfx.art.put(c, SP.gfx.shotPart(look, col), 20, 20, 0, 1, 1, 0);
        const d = c.getImageData(0, 0, 40, 40).data; let k = 99;
        for (let a = 0; a < 24; a++) { let am = 9; for (let r = 5; r < 17; r += 0.5) { const q = ((20 + r * Math.sin(a * Math.PI / 12) | 0) * 40 + (20 + r * Math.cos(a * Math.PI / 12) | 0)) * 4; am = Math.min(am, welt.leuchtdichte('#' + hex(d[q]) + hex(d[q + 1]) + hex(d[q + 2]))); } k = Math.min(k, (welt.leuchtdichte(col) + 0.05) / (am + 0.05)); }
        if (!(k >= 4.5)) ohne.push(look + ' ' + col + ' ' + k.toFixed(2));
      });
    });
    ok('H Welten: dunkler Saum um jedes Gegnergeschoss mindestens 4,5 : 1 ' + ohne.join(', '), !ohne.length && hellste > 0.02);
    /* Etappen: das Feld welt (S.L.welt) wählt den Abschnitt des Reisewegs; ohne Etappen beginnt der Weg bei 0 */
    const weg = function (welt0, stages) { return welt.lauf({ L: { id: 'nebel', welt: welt0, waves: [[50]] }, stages: stages, stage: 0, t: 0, p: { x: 200, y: 600 }, weapons: [], blasts: [] }).weg; };
    ok('H Welten: jede Etappe setzt den Reiseweg fort', weg(undefined, undefined) === 0 && weg(0, 2) === 0 && t.near(weg(1, 2), SP.WELTEN.nebel.weg[1][0]));
    /* Ohne WebGL rechnet der Ersatzweg über mehrere Bilder: Grundfarbe, Verlauf und Sterne müssen trotzdem im ersten Bild stehen */
    const gl = welt.webgl(), leer = []; welt.webgl(false);
    SP.LEVELS.forEach(function (l, i) {
      if (!SP.WELTEN[l.id]) return;
      SP.ui.actions.start(i); welt.bild(G.S); const e = document.getElementById('welt'), d = e.getContext('2d').getImageData(0, 0, e.width, e.height).data, toene = new Set(); let schwarz = 0;
      for (let q = 0; q < d.length; q += 4) { if (d[q + 3] < 255 || d[q] + d[q + 1] + d[q + 2] < 12) schwarz++; toene.add(d[q] << 16 | d[q + 1] << 8 | d[q + 2]); }
      if (schwarz || toene.size < 12 || e.style.display === 'none') leer.push(l.id + ' ' + schwarz + '/' + toene.size); G.stop();
    });
    welt.webgl(gl);
    ok('H Welten: ohne WebGL steht schon im ersten Bild ein Hintergrund ' + leer.join(', '), !leer.length && welt.webgl() === gl);
    ok('H Welten: Darstellung benutzt nie den Zufall des Spiels', griff === 0);
    ok('H Welten: höchstens zwei Welten im Speicher, zusammen unter 12 MB', speicher < 12e6);
    SP.ui.show('menu');
  });
})();
