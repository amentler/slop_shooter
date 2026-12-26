/* Überstrahlt der eigene Abschuss das Schiff? Ein Ausdruck für tools\leistung\messen.ps1 -skript, firefox.ps1 -skript und glanz.html.
   Je Grundwaffe und Zusatz fünf Stück auf hoher Stufe mit zehn Feuerraten-Upgrades an der Aegis, drei Sekunden Dauerfeuer ohne Gegner.
   Verglichen wird die Fläche des Schiffsumrisses (Spielfeld + Leuchtschicht) mit demselben Bild ohne jeden Effekt:
     hell = mittlere Helligkeit 0..255 (ohne Effekte in Klammern) · weiss = Anteil überstrahlter Bildpunkte in % ·
     bild = Ähnlichkeit mit dem unverdeckten Schiff (1 = vollständig erkennbar). glanz.html?w=blase zeigt ein Standbild. */
(function (nur, ziel) {
  const w0 = ziel || window, SP = w0.SP, G = SP.game, FX = SP.fx, gfx = SP.gfx, V = gfx.view, cv = w0.document.getElementById('cv'), KS = SP.SIZE ? SP.SIZE.ship : 1, out = {};
  const klein = document.createElement('canvas'), kc = klein.getContext('2d', { willReadFrequently: true }), Q = 3, R = 20, n = klein.width = klein.height = R * 2 * Q;
  const maske = document.createElement('canvas'), mc = maske.getContext('2d'); maske.width = maske.height = n;
  const shape = gfx.SHAPES.aegis; mc.translate(n / 2, n / 2); mc.scale(Q * KS, Q * KS); mc.beginPath(); for (let i = 0; i < shape.length; i += 2) mc.lineTo(shape[i], shape[i + 1]); mc.fill();
  const M = mc.getImageData(0, 0, n, n).data;
  function bild(S) {
    gfx.render(); kc.globalCompositeOperation = 'copy';
    const f = function (c) { const s = c.width / V.W, sy = c.height / V.H; kc.drawImage(c, (S.p.x - R) * s, (S.p.y - R) * sy, R * 2 * s, R * 2 * sy, 0, 0, n, n); };
    f(cv); const l = gfx.leucht && gfx.leucht.leinwand(); if (l) { kc.globalCompositeOperation = 'source-over'; const s = l.width / V.W, sy = l.height / V.H; kc.drawImage(l, (S.p.x - R) * s, (S.p.y - R) * sy, R * 2 * s, R * 2 * sy, 0, 0, n, n); }
    const d = kc.getImageData(0, 0, n, n).data, o = []; for (let i = 0; i < d.length; i += 4) if (M[i + 3] > 128) o.push(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]);
    return o;
  }
  const mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
  (nur ? [nur] : ['blase', 'strahl', 'stoss', 'photon', 'explosiv', 'elektroschuss', 'frostkugel', 'blase_gummi', 'laser', 'flammenwerfer'].concat(SP.BAU.zusatz.map(function (z) { return 'blase_' + z; }))).forEach(function (id) {
    const s = SP.save; if (!s.ships.aegis) SP.newShip('aegis'); s.ship = 'aegis'; for (let i = 0; i < 5; i++) s.slots[i] = SP.invAdd(id, 10, 1); SP.fixSlots(); SP.fitSlots();
    let z = 7; SP.rng = function () { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; };
    SP.ui.actions.start(5); const D = G.dev(), S = D.S; for (let i = 0; i < 10; i++) G.grant('rate');
    S.queue.length = 0; S.terQ = []; S.bossSpawned = true; S.banner = null; S.p.y = S.p.ty = V.H * 0.62; const hell = [], leer = [], weiss = [], aehn = [];
    const step = function () { S.p.inv = 0; S.p.heat = 0; S.p.overheat = false; S.over = null; S.enemies.length = 0; S.texts = []; S.shake = 0; S.weapons.forEach(function (w) { w.on = true; if (w.charge && w.ready) w.trig = true; }); D.update(1 / 60); };
    for (let i = 0; i < 180; i++) {
      step(); if (i < 60 || i % 2) continue;
      S.shake = 0; const a = bild(S), k = {}, o = { pb: S.pb, beams: S.beams, weapons: S.weapons };
      ['draw', 'drawRings', 'drawSmoke', 'drawBodies', 'drawFlash'].forEach(function (f) { k[f] = FX[f]; FX[f] = function () {}; }); S.pb = []; S.beams = []; S.weapons = [];
      const b = bild(S); Object.assign(S, o); Object.assign(FX, k);
      const ma = mean(a), mb = mean(b); let ab = 0, aa = 0, bb = 0; a.forEach(function (v, j) { ab += (v - ma) * (b[j] - mb); aa += (v - ma) * (v - ma); bb += (b[j] - mb) * (b[j] - mb); });
      hell.push(ma); leer.push(mb); weiss.push(100 * a.filter(function (v) { return v > 225; }).length / a.length); aehn.push(ab / Math.sqrt(aa * bb || 1));
    }
    out[id] = 'hell ' + mean(hell).toFixed(0) + ' (' + mean(leer).toFixed(0) + ') weiss ' + mean(weiss).toFixed(0) + ' bild ' + mean(aehn).toFixed(2) + ' min ' + Math.min.apply(null, aehn).toFixed(2);
    if (nur) { step(); gfx.render(); G.setPaused(true); w0.document.getElementById('overlay').style.display = 'none'; } else G.stop();
  });
  out.webgl = !!(gfx.leucht && gfx.leucht.leinwand()); out.stufe = gfx.quality && gfx.quality.stufe().name;
  return out;
})
