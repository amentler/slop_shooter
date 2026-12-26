/* Bleiben Gegnergeschosse und eigenes Schiff im eigenen Feuer erkennbar? Ein Ausdruck für lesbar.html.
   Je Fall fliegt der Messpilot in der letzten Etappe der Mission mit ungedrosselten Waffen, ohne Hitze und Energieverbrauch. Alle 20 Bilder
   liegt für die Messung ein festes Raster aus 25 Gegnergeschossen (alle fünf Formen) im Schussfeld vor dem Schiff. Verglichen wird das Bild des
   Spielers (Spielfeld + Schicht, mit Bloom) mit demselben Bild ohne diese Geschosse:
     kontrast = Leuchtdichte der hellsten zu der dunkelsten Stelle am Ort des Geschosses, nach WCAG (1 = nichts zu sehen): Median und schwächstes Zehntel
     abstand  = mittlerer Farbabstand in % (0 = nichts zu sehen): Median und schwächstes Zehntel · weg = % der Geschosse mit Abstand unter 6 oder Kontrast unter 3
     schiff   = Ähnlichkeit des Schiffsumrisses mit dem Bild ohne eigene Effekte (1 = unverdeckt) · weiss = % überstrahlter Bildpunkte vor dem Schiff
     bunt     = mittlere Farbsättigung (HSV) des Schussfelds in %
   ?fall=m9-stark,wild1,pr-echo,spiegelbild,schleich (Proben und Schleichflug mit den Waffen aus m9-stark) · &mass=360,640 · &gl=0 ohne WebGL · &bloom=0 · &grafik=spar · &stand=<Adresse eines anderen Stands> · &bild=1 zeigt je Fall ein Bild · &n=30 Messungen */
(function (q, w0, ziel) {
  const SP = w0.SP, G = SP.game, gfx = SP.gfx, V = gfx.view, L = gfx.leucht, P = SP.pruefstand, out = {}, N = +(q.get('n') || 24);
  const W = function (m, waffen, co) { return { m: m, schiff: 'aegis', waffen: waffen, co: co, kuehler: 4, geraete: ['kapgen:4', 'kapgen:4', 'energie:4', 'energie:4', 'panzer:4', 'copilot:4'], attr: 9 }; };
  const WILD = {   // Stufe 10 mit vollen Feuerraten
    wild1: W(8, ['strahl_licht_gewehr_streu:10:10:10', 'zwillingsgestirn:10:10:10', 'kaleidoskop:10:10:10', 'explosiv:10:10:10', 'blase_licht_streu:10:10:10'], 'kaleidoskop:10:10:10'),
    wild2: W(9, ['blase_flamme_kanone_streu:10:10:10', 'blase_streu:10:10:10', 'blase_kanone_drohne:10:10:10', 'strahl_licht_streu_drohne:10:10:10', 'blase_flamme_kanone:10:10:10'], 'blase_eis_streu:10:10:10'),
    wild3: W(6, ['laser:10:10:10', 'laser:10:10:10', 'strahl_licht_streu:10:10:10', 'blase_kanone_streu:10:10:10', 'strahl_licht_kanone_gewehr:10:10:10'], 'laser:10:10:10')
  };
  let z = 1; const rng = function () { z = z + 0x6D2B79F5 | 0; let t = Math.imul(z ^ z >>> 15, 1 | z); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const hilf = document.createElement('canvas'), hx = hilf.getContext('2d', { willReadFrequently: true });
  const aufnahme = function () {
    gfx.render(); const cv = w0.document.getElementById('cv'), l = L.leinwand && L.webgl() ? L.leinwand() : null, wl = Array.from(cv.parentNode.querySelectorAll('canvas')).filter(function (c) { return c !== cv && c !== l && c.width > 60 && c.getClientRects().length && !c.closest('button'); });
    hilf.width = cv.width; hilf.height = cv.height; hx.fillStyle = '#03040b'; hx.fillRect(0, 0, hilf.width, hilf.height);
    wl.concat(cv, l || []).forEach(function (c) { hx.drawImage(c, 0, 0, hilf.width, hilf.height); });
    return hx.getImageData(0, 0, hilf.width, hilf.height);
  };
  const lin = []; for (let i = 0; i < 256; i++) { const v = i / 255; lin.push(v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)); }
  const mit = function (a, p) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0; }, mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / (a.length || 1); };
  L.erzwingen = true; L.webgl(q.get('gl') !== '0');
  if (q.get('grafik')) SP.save.grafik = q.get('grafik'); else gfx.quality.halten();
  SP.save.bloom = q.get('bloom') !== '0'; SP.devForce = true; if (!P.an() && !P.betreten()) throw new Error('Prüfstand geht nicht auf'); SP.save.bloom = q.get('bloom') !== '0';
  (q.get('fall') || 'm7-stark,m8-stark,m9-stark,m11-stark,wild1,wild2,wild3').split(',').forEach(function (id) {
    const probe = id === 'schleich' ? { karte: SP.SCHLEICH, m: SP.SCHLEICH.idx } : SP.PROBEN.filter(function (x) { return x.id === id; })[0], s = WILD[id] || SP.szenario.von(probe ? 'm9-stark' : id); P.setze(SP.szenario.bau(s), true); SP.save.bloom = q.get('bloom') !== '0';
    z = 5; SP.rng = rng; w0.Math.random = rng;
    if (probe) { G.sonder = probe.karte; G.start(probe.m, 0); } else G.start(s.m, 0); const D = G.dev(); G.pilot(2);
    const K = [], A = [], F = [], C = [], B = []; let last = null, nr = 0;
    for (let i = 0; nr < N && i < 9000; i++) {
      const S = G.S, p = S.p; if (!S || S.ended) break;
      p.inv = 1; p.heat = 0; p.overheat = false; p.energy = 1e4; S.over = null; S.weapons.forEach(function (w) { w.on = true; if (w.charge && w.ready) w.trig = true; }); D.update(1 / 60);
      if (i < 600 || i % 20 || S.enemies.length < (probe ? 1 : 2)) continue;
      nr++; const eb = S.eb, s1 = V.scale, r = 9;
      const raster = []; ['kugel', 'pfeil', 'tropfen', 'schwer', 'ring'].forEach(function (l, a) { for (let j = 0; j < 5; j++) raster.push({ x: Math.max(12, Math.min(388, p.x + (a - 2) * 34 + (j % 2) * 12)), y: Math.max(20, p.y - 46 - j * 52 - a * 7), vx: 0, vy: 90, r: 4.5 * SP.SIZE.foeShot, look: l, color: '#ffb03d' }); });
      p.inv = 0; p.touchT = 0; S.shake = 0; S.kick = null; S.banner = null; S.eb = []; const ohne = aufnahme(); S.eb = raster; const da = aufnahme(); last = last || null;
      raster.forEach(function (b) {
        const l = []; let ab = 0, m = 0; const x0 = b.x * s1, y0 = b.y * s1, R = r * s1;
        for (let y = Math.max(0, y0 - R | 0); y < y0 + R && y < da.height; y++) for (let x = Math.max(0, x0 - R | 0); x < x0 + R && x < da.width; x++) {
          if ((x - x0) * (x - x0) + (y - y0) * (y - y0) > R * R) continue;
          const o = (y * da.width + x) * 4, d = da.data, e = ohne.data; l.push(0.2126 * lin[d[o]] + 0.7152 * lin[d[o + 1]] + 0.0722 * lin[d[o + 2]]);
          const u = d[o] - e[o], v = d[o + 1] - e[o + 1], w = d[o + 2] - e[o + 2]; ab += Math.sqrt((u * u + v * v + w * w) / 3) / 2.55; m++;
        }
        K.push((mit(l, 0.9) + 0.05) / (mit(l, 0.1) + 0.05)); A.push(ab / m);
      });
      let ws = 0, wn = 0, sat = 0; for (let y = Math.max(0, (p.y - 330) * s1 | 0); y < (p.y - 40) * s1; y += 2) for (let x = Math.max(0, (p.x - 100) * s1 | 0); x < (p.x + 100) * s1 && x < ohne.width; x += 2) { const o = (y * ohne.width + x) * 4, d = ohne.data, a = Math.min(d[o], d[o + 1], d[o + 2]), b = Math.max(d[o], d[o + 1], d[o + 2]); wn++; if (a > 205) ws++; sat += b ? 1 - a / b : 0; }
      F.push(100 * ws / wn); B.push(100 * sat / wn);
      /* Schiff: dasselbe Bild ohne eigene Effekte */
      const FX = SP.fx, k = {}, o = { pb: S.pb, beams: S.beams, fronts: S.fronts, weapons: S.weapons, funken: S.funken, eb: S.eb }; ['draw', 'drawRings', 'drawSmoke', 'drawBodies', 'drawFlash'].forEach(function (f) { k[f] = FX[f]; FX[f] = function () {}; });
      S.eb = []; S.pb = []; S.beams = []; if (S.fronts) S.fronts = []; S.weapons = []; S.funken = null; const rein = aufnahme(); Object.assign(S, o); Object.assign(FX, k); S.eb = eb;
      const a = [], b = [], R = 12 * s1; for (let y = p.y * s1 - R | 0; y < p.y * s1 + R; y++) for (let x = p.x * s1 - R | 0; x < p.x * s1 + R; x++) { const j = (y * da.width + x) * 4, f = function (d) { return 0.3 * d[j] + 0.59 * d[j + 1] + 0.11 * d[j + 2]; }; if (j >= 0 && j < da.data.length) { a.push(f(ohne.data)); b.push(f(rein.data)); } }
      const ma = mean(a), mb = mean(b); let ab = 0, aa = 0, bb = 0; a.forEach(function (v, j) { ab += (v - ma) * (b[j] - mb); aa += (v - ma) * (v - ma); bb += (b[j] - mb) * (b[j] - mb); }); C.push(ab / Math.sqrt(aa * bb || 1));
      if (q.get('bild') && (!last || F[F.length - 1] > last.w)) { const c = last ? last.c : ziel.appendChild(document.createElement('canvas')); c.width = da.width; c.height = da.height; c.getContext('2d').putImageData(da, 0, 0); c.style.width = V.W * V.cssScale + 'px'; last = { w: F[F.length - 1], c: c }; }
    }
    let weg = 0; K.forEach(function (v, i) { if (v < 3 || A[i] < 6) weg++; });
    out[id] = 'kontrast ' + mit(K, 0.5).toFixed(1) + '/' + mit(K, 0.1).toFixed(1) + ' abstand ' + mit(A, 0.5).toFixed(0) + '/' + mit(A, 0.1).toFixed(0) + ' weg ' + (100 * weg / (K.length || 1)).toFixed(0) + ' schiff ' + mean(C).toFixed(2) + '/' + Math.min.apply(null, C).toFixed(2) + ' weiss ' + mean(F).toFixed(0) + '/' + Math.max.apply(null, F).toFixed(0) + ' bunt ' + mean(B).toFixed(0) + ' n ' + nr;
    G.stop();
  });
  g.style.display = 'none'; out.webgl = !!L.webgl(); return out;
})
