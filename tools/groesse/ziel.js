/* Bleibt ein Gegner unter Dauerfeuer erkennbar? Ein Ausdruck für ziel.html und tools\leistung\firefox.ps1 -skript.
   Je Basiswaffe fünf Stück Stufe 10 mit zehn Feuerraten-Upgrades auf ein festes Ziel mit unerschöpflichen Lebenspunkten.
   Verglichen wird der Kreis der Trefferflächen (Spielfeld + Leuchtschicht) mit demselben Bild ohne Effekte und Waffen:
     bild = Ähnlichkeit (1 = unverdeckt), Mittel und schlechtestes Bild · weiss = Anteil überstrahlter Bildpunkte in % ·
     hell = mittlere Helligkeit (ohne Beschuss) · wechsel = Hell-Dunkel-Wechsel der ganzen Fläche je Sekunde (Sprung über 12 %).
   ziel.html?w=flamme&z=panzer zeigt ein Standbild; ohne w alle Waffen. z: drone | panzer | goliath … */
(function (nur, ziel, typ) {
  const w0 = ziel || window, SP = w0.SP, G = SP.game, FX = SP.fx, gfx = SP.gfx, V = gfx.view, cv = w0.document.getElementById('cv'), out = {}, T = typ || 'panzer';
  const klein = document.createElement('canvas'), kc = klein.getContext('2d', { willReadFrequently: true });
  function bild(e, R) {
    const n = klein.width = klein.height = Math.min(160, R * 4 | 0); gfx.render();
    const f = function (c) { const s = c.width / V.W, q = c.height / V.H; kc.drawImage(c, (e.x - R) * s, (e.y - R) * q, R * 2 * s, R * 2 * q, 0, 0, n, n); };
    f(cv); const l = gfx.leucht.leinwand(); if (l) f(l);
    const d = kc.getImageData(0, 0, n, n).data, o = [], H = e.hits || [[0, 0, e.r]], z = n / (2 * R);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const X = (x + 0.5) / z - R, Y = (y + 0.5) / z - R; if (H.some(function (h) { return (X - h[0]) * (X - h[0]) + (Y - h[1]) * (Y - h[1]) < h[2] * h[2]; })) { const i = (y * n + x) * 4; o.push(0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]); } }
    return o;
  }
  const mean = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
  (nur ? nur.split(',') : ['blase', 'strahl', 'stoss', 'photon', 'explosiv', 'elektroschuss', 'frostkugel', 'blase_gummi', 'laser', 'flammenwerfer'].concat(SP.BAU.zusatz.map(function (z) { return 'blase_' + z; }))).forEach(function (id) {
    const s = SP.save; if (!s.ships.aegis) SP.newShip('aegis'); s.ship = 'aegis'; for (let i = 0; i < 5; i++) s.slots[i] = SP.invAdd(id, 10, 1); SP.fixSlots(); SP.fitSlots();
    let z = 7; SP.rng = function () { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; };
    SP.ui.actions.start(0); const D = G.dev(), S = D.S; for (let i = 0; i < 10; i++) G.grant('rate');
    S.queue.length = 0; S.terQ = []; S.bossSpawned = true; S.banner = null; S.dropT = S.smallT = 1e9; let e;
    if (SP.BOSSES[T]) { S.L = Object.assign({}, S.L, { boss: T }); G.sys.spawnBoss(); e = S.boss; S.banner = null; } else e = D.spawnEnemy(T, 200, 250);
    const py = S.weapons.some(function (w) { return w.form === 'flame'; }) ? 400 : 560, big = 1e12; e.maxhp = big; e.arm = null;
    const step = function () {
      S.p.x = S.p.tx = 200; S.p.y = S.p.ty = py; S.p.inv = 1; S.p.heat = 0; S.p.overheat = false; S.over = null; S.enemies = [e]; e.hp = big; e.acc = 0; S.texts = []; S.shake = 0; S.pickups = []; S.coins = [];
      S.weapons.forEach(function (w) { w.on = true; if (w.charge && w.ready) w.trig = true; }); D.update(1 / 60); e.x = 200; e.y = 250; S.eb.length = 0; S.ebeams.length = 0; S.shake = 0; S.banner = null;
    };
    const B = [], A = [], W = [], h0 = []; let R = 30;
    for (let i = 0; i < 240; i++) {
      step(); if (i < 90) continue; R = e.hits ? e.hr + 4 : e.r + 4;
      const a = bild(e, R), k = {}, o = { pb: S.pb, beams: S.beams, weapons: S.weapons, funken: S.funken }, m = { burnT: 0, charEnd: 0, beamEnd: 0, flash: 0, last: 0, coldT: 0, haltT: 0 }, m0 = {};
      ['draw', 'drawRings', 'drawSmoke', 'drawBodies', 'drawFlash'].forEach(function (f) { k[f] = FX[f]; FX[f] = function () {}; }); S.pb = []; S.beams = []; S.weapons = []; S.funken = null; Object.keys(m).forEach(function (q) { m0[q] = e[q]; e[q] = m[q]; });
      const b = bild(e, R); Object.assign(S, o); Object.assign(FX, k); Object.assign(e, m0);
      const ma = mean(a), mb = mean(b); let ab = 0, aa = 0, bb = 0; a.forEach(function (v, j) { ab += (v - ma) * (b[j] - mb); aa += (v - ma) * (v - ma); bb += (b[j] - mb) * (b[j] - mb); });
      B.push(ab / Math.sqrt(aa * bb || 1)); A.push(ma); h0.push(mb); W.push(100 * a.filter(function (v) { return v > 225; }).length / a.length);
    }
    let dir = 0, ref = A[0], n = 0; const tol = 0.12 * mean(A); A.forEach(function (v) { if (dir >= 0 && v < ref - tol) { dir = -1; n++; ref = v; } else if (dir <= 0 && v > ref + tol) { dir = 1; n++; ref = v; } else if (dir > 0 ? v > ref : v < ref) ref = v; });
    out[id] = 'bild ' + mean(B).toFixed(2) + ' min ' + Math.min.apply(null, B).toFixed(2) + ' weiss ' + mean(W).toFixed(0) + ' hell ' + mean(A).toFixed(0) + ' (' + mean(h0).toFixed(0) + ') wechsel ' + (n / 2 / 2.5).toFixed(1);
    if (nur) { step(); gfx.render(); G.setPaused(true); w0.document.getElementById('overlay').style.display = 'none'; } else G.stop();
  });
  out.webgl = !!gfx.leucht.leinwand(); return out;
})
