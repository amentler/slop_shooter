/* Selbsttest der Stoßwelle (js/game/fronts.js): ein Treffer je Welle, Reichweite, Rückstoß, Fusionen, Ringwellen, Gegner. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, M = SP.MODULES, Q = SP.STOSS, fo = SP.fusionOf;
    const fly = function (id, f, l) { SP.save.ship = 'vanguard'; G.setTestMods([id]); G.testLvl(l || 1); G.start('test'); const D = G.dev(); D.S.enemies.length = 0; D.S.spT = 1e9; try { return f(D, D.S, G.sys, D.S.weapons[0]); } finally { G.stop(); G.setTestMods([]); G.testLvl(1); } };
    const foe = function (S, sys, dx, dy, type) { const e = sys.spawnEnemy(type || 'panzer', S.p.x + dx, S.p.y - dy); e.hp = e.maxhp = 1e6; e.def = Object.assign({}, e.def, { speed: 0, ai: '', fire: null }); e.arm = null; return e; };
    const lost = function (e) { return e.maxhp - e.hp; }, run = function (D, w, n) { for (let i = 0; i < n; i++) { w.fireT = 9; D.update(1 / 60); } };
    SP.resetSave();
    /* genau ein Treffer je Welle, nah stärker als fern, außer Reichweite nichts, Nachzügler nichts */
    const grund = fly('stoss', function (D, S, sys, w) {
      w.crit = 0; const a = foe(S, sys, 0, 110), b = foe(S, sys, 90, 170), c = foe(S, sys, -40, 250), fern = foe(S, sys, 0, w.reach + 90), seit = foe(S, sys, 180, 20);
      D.shoot(w); run(D, w, 25); const spaet = foe(S, sys, 0, 60); run(D, w, 40);
      const l = [a, b, c].map(lost);
      return { ok: l.every(function (d) { return d > w.dmg * Q.rand / (1 + 2 * Q.zehrt) * 0.99 && d <= w.dmg; }) && l[0] > l[2] && !lost(fern) && !lost(seit) && !lost(spaet) && !S.fronts.length, l: l.map(Math.round).join('/') + ' von ' + Math.round(w.dmg) };
    });
    ok('W Stoßwelle trifft jeden im Bereich je Welle genau einmal, nah am stärksten, dahinter und daneben nichts: ' + grund.l, grund.ok);
    const reach = SP.buildWeapon('stoss:1').reach / 700;
    ok('W Reichweite zwischen einem Drittel und zwei Fünfteln des Bildes', reach > 0.32 && reach < 0.42);
    ok('W Rückstoß wirft kleine Gegner zurück, große kaum', fly('stoss', function (D, S, sys, w) { const k = foe(S, sys, 0, 120, 'drone'), g = foe(S, sys, 70, 120); const y = k.y, z = g.y; D.shoot(w); run(D, w, 50); return y - k.y > 40 && z - g.y > 2 && z - g.y < 20; }));
    /* Fusionen */
    ok('W jede andere Basiswaffe geht mit der Stoßwelle zusammen, in beiden Reihenfolgen', SP.BASE_ORDER.every(function (b) { return b === 'stoss' || b === 'laser' || (fo(b, 'stoss') && fo(b, 'stoss') === fo('stoss', b)); }) && fo('licht', 'stoss') === 'laser_stoss' && fo('explosiv', 'stoss') === 'blase_flamme_stoss');
    const n = SP.STREU.perLvl;
    ok('W Streulauf: drei Wellen, je Stufe zwei mehr, höchstens ' + Q.wellen + ' laufen und tragen zusammen alle', [1, 2, 5, 10].every(function (l) { return fly('streu_stoss', function (D, S, sys, w) { S.fronts.length = 0; D.shoot(w); return w.count === 3 + n * (l - 1) && S.fronts.length <= Q.wellen && S.fronts.reduce(function (s, f) { return s + f.n; }, 0) === w.count; }, l); }));
    const wirkt = function (id, pruef) { return fly(id, function (D, S, sys, w) { const a = foe(S, sys, 0, 230), b = foe(S, sys, 0, 342); let r = false; D.shoot(w); for (let i = 0; i < 70; i++) { w.fireT = 9; D.update(1 / 60); r = r || pruef(a, b, S, sys, w); } return r; }); };
    ok('W Feuerwalze zündet an, Frostwelle friert mit der zweiten Welle ein, Impulswelle hält fest und springt über den Rand', wirkt('flamme_stoss', function (a) { return a.burnT > 2 && a.burn > 0; }) &&
      fly('eis_stoss', function (D, S, sys, w) { const a = foe(S, sys, 0, 140); D.shoot(w); run(D, w, 40); const kalt = a.coldT > 0 && !(a.haltT > 0); D.shoot(w); run(D, w, 30); return kalt && a.haltT > 0; }) && wirkt('blitz_stoss', function (a, b) { return a.haltT > 0 && lost(b) > 0; }));
    ok('W Blendwelle: Getroffene feuern nicht, danach wieder', fly('laser_stoss', function (D, S, sys, w) { const a = foe(S, sys, 0, 140); D.shoot(w); run(D, w, 20); const blind = sys.blind(a); run(D, w, 90); return blind && !sys.blind(a); }));
    ok('W Druckspeer reicht viel weiter und zielt, Dünung schwappt, Fernbeben bricht am Ziel aus', SP.buildWeapon('gewehr_stoss:1').reach > 400 && SP.buildWeapon('gewehr_stoss:1').aimR > 0 && SP.buildWeapon('welle_stoss:1').wave > 0 &&
      fly('drohne_stoss', function (D, S, sys, w) { const a = foe(S, sys, 60, 380), b = foe(S, sys, 100, 330); D.shoot(w); D.update(1 / 60); const f = S.fronts[0], da = Math.hypot(f.x - b.x, f.y - b.y) < 2; run(D, w, 40); return da && lost(a) > 0 && lost(b) > 0; }));
    ok('W Schockwelle: ein Druck, die Front reicht über die ganze Breite und fast bis zum oberen Rand', fly('lader_stoss', function (D, S, sys, w) { const l = [[-150, 200], [150, 200], [0, Math.min(560, S.p.y - 30)]].map(function (q) { return foe(S, sys, q[0], q[1]); }); w.ready = true; w.fireT = 0; w.trig = true; for (let i = 0; i < 100; i++) D.update(1 / 60); return w.charge && l.every(function (e) { return lost(e) > 0; }); }));
    const ring = function (id) { return fly(id, function (D, S, sys, w) { foe(S, sys, 0, 200); const b = foe(S, sys, 62, 200); let r = 0; for (let i = 0; i < 180; i++) { D.update(1 / 60); r = Math.max(r, S.fronts.filter(function (f) { return f.ring; }).length); } return r > 0 && r <= 3 && lost(b) > 0; }); };
    ok('W Energieblase und Energiestrahl lösen beim Treffer Ringwellen aus, höchstens drei zugleich', ['blase_stoss', 'strahl_stoss'].every(ring) && M.blase_stoss.m.form === 'orb' && M.strahl_stoss.m.form === 'beam');
    ok('W volle Bewaffnung aus Fächerwellen bleibt unter ' + Q.max + ' Fronten und lässt sich zeichnen', (function () {
      G.setTestMods(['streu_stoss', 'kanone_streu_stoss', 'streu_flamme_stoss', 'blase_stoss', 'streu_drohne_stoss']); G.testLvl(10); SP.save.ship = 'vanguard'; G.start('test'); const D = G.dev(), S = D.S; let most = 0;
      try { for (let i = 0; i < 240; i++) { S.p.heat = 0; S.p.overheat = false; D.update(1 / 60); most = Math.max(most, S.fronts.length); if (i % 40 === 0) SP.gfx.render(); } } finally { G.stop(); G.setTestMods([]); G.testLvl(1); }
      return most > 5 && most <= Q.max;
    })());
    /* Gegner: angekündigt, trifft höchstens einmal und nur in der gezeigten Fläche */
    const feind = function (dy) { return fly('stoss', function (D, S, sys) {
      const A = SP.ARMS; S.test = false; S.L = Object.assign({}, S.L, { dmgMul: 1 }); S.weapons.length = 0; S.dropT = S.smallT = 1e9; const p = S.p; p.inv = 0;
      const f = sys.eFront({ w: SP.buildWeapon('stoss:2'), x: p.x, y: p.y - dy }); const h0 = p.hull + p.shield; let vor = 0, hits = 0, h = h0;
      SP.gfx.render(); const ton = f.color === SP.gfx.FOE;
      for (let i = 0; i < 180 && !f.dead; i++) { sys.updateBeams(1 / 60); p.inv = 0; if (!f.on) vor += 1 / 60; if (p.hull + p.shield < h) { hits++; h = p.hull + p.shield; } }
      S.test = true; return { ton: ton, vor: vor, hits: hits, ende: S.efronts.length === 0 && A.front.reach === f.R };
    }); };
    const f1 = feind(120), f2 = feind(SP.ARMS.front.reach + 30);
    ok('W Stoßwelle eines Gegners: im Gefahrenton, gut eine halbe Sekunde angekündigt, ein Treffer in der Fläche, keiner dahinter', f1.ton && f1.vor > 0.55 && f1.hits === 1 && f1.ende && f2.hits === 0 && f2.ende);
    /* Schießstand: das Ziel steht so nah, dass die Front es erreicht */
    ok('W im Probefenster und im Schießstand trifft die Stoßwelle', ['probe', 'ziel', 'schwarm'].every(function (ziel) {
      const c = document.createElement('canvas'); if (!SP.range.open({ canvas: c, w: 380, h: 520, zoom: 1, weapon: 'stoss:1', target: ziel, auto: ziel === 'probe' ? 1.7 : 0, foot: 40 })) return false;
      const S = SP.range.state(), l = S.enemies.slice(); for (let i = 0; i < 100; i++) SP.range.step(1 / 60); const r = l.some(function (e) { return e.hp < e.maxhp || e.dead; }); SP.range.close(); return r;
    }));
    SP.resetSave();
  });
})();
