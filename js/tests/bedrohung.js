/* Selbsttest: Bedrohung nach Leistung, zielende Gegner und nachvollziehbare Treffer im Endlosmodus (ENDLOS.md 3.8 bis 3.10). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, act = SP.act, E = SP.ENDLOS, B = E.bedrohung, js = JSON.stringify;
    const plan = function (nr, bed, art, c) { return SP.endlosPlan({ art: art || 'schiff', c: c || 9, seed: 5, weg: [], bed: bed }, nr, 0); };
    const zahl = function (L) { return L.waves.reduce(function (a, w) { return a + w[2]; }, 0); };

    /* Stufe 0 ändert nichts, jede weitere macht es schwerer, die Mengen bleiben unter ihren Grenzen */
    const n0 = plan(22, 0, 'neu'), ohne = plan(22, undefined, 'neu');
    ok('BD Von null ohne Bedrohung: derselbe Plan wie ohne das Feld, die Gegner zielen wie bisher', js(n0) === js(ohne) && !n0.feuer && !n0.endlos.scharf && n0.endlos.feuer === 1);
    let mehr = true, grenzen = true, v = plan(22, 0);
    for (let b = 1; b <= 40; b++) {
      const L = plan(22, b), e = L.endlos, a = v.endlos;
      mehr = mehr && L.hpMul > v.hpMul && L.dmgMul >= v.dmgMul && zahl(L) >= zahl(v) && e.bossHp >= a.bossHp && e.geld >= a.geld && e.sturm.n >= a.sturm.n && e.sturm.takt <= a.sturm.takt;
      grenzen = grenzen && e.grenzen.gegner <= B.gegner[1] && e.grenzen.geschosse <= B.geschosse[1] && e.sturm.feld <= B.feld[1] && e.sturm.elite <= B.elite[1] && e.sturm.kette > 0;
      v = L;
    }
    const p0 = plan(22, 0), p5 = plan(22, 5), summe = function (L) { const e = L.endlos.einnahme; return e.muenzen + e.praemie; };
    ok('BD Je Stufe mehr und zähere Gegner, mehr Schaden und Credits; Gegner, Geschosse, Schwarm und Elite bleiben unter ihren Grenzen', mehr && grenzen && zahl(p5) > zahl(p0) * 1.3);
    ok('BD Credits: Stufe 5 bringt mehr als Stufe 0 (×' + (summe(p5) / summe(p0)).toFixed(2) + ')', summe(p5) > summe(p0) * 1.3);
    ok('BD Dieselbe Etappe behält nach einer Niederlage ihr Thema und ihre Wellen, nur Menge und Werte sinken', js(plan(22, 5).waves.map(function (w) { return [w[0], w[1]]; })) === js(plan(22, 4).waves.map(function (w) { return [w[0], w[1]]; })) && plan(22, 5).id === plan(22, 4).id);
    ok('BD Kampagne abgeschlossen: mit eigenem Schiff kommen Schwärme ab Etappe 1, von null weiter ab Etappe 6', !!plan(1, 0, 'schiff', SP.STUFE_MAX).endlos.sturm && !plan(1, 0, 'schiff', SP.STUFE_MAX - 1).endlos.sturm && !plan(5, 0, 'neu', SP.STUFE_MAX).endlos.sturm);

    /* Laufende Läufe ohne den Wert */
    const alt = function (art, et, tode) { return SP.endlosBedAlt(art, { sum: { et: et, tode: tode } }); };
    ok('BD Alter Lauf: Die Stufe folgt seiner Serie (14 ohne Niederlage: ' + alt('schiff', 14, 0) + ', 21: ' + alt('schiff', 21, 0) + '), ein neuer beginnt bei 0', alt('schiff', 0, 0) === 0 && alt('schiff', 14, 0) === 4 && alt('schiff', 21, 0) === 7 && alt('schiff', 21, 9) === 0 && alt('neu', 5, 0) === 0 && alt('schiff', 900, 0) === B.alt.max);

    const keepRo = SP.saveReadonly, keepPersist = SP.persist, keep = SP.exportSave(), O = document.getElementById('overlay');
    SP.saveReadonly = false; SP.persist = function () { return true; };
    try {
      /* Leistung */
      SP.resetSave(); for (let i = 0; i < 3; i++) SP.save.completed[SP.LEVELS[i].id] = true; SP.importSave(SP.exportSave());
      act.endlosStart('schiff'); const L = function () { return SP.endlosLauf('schiff'); };
      const sieg = function (tief) { const l = L(); return act.endlosEtappe({ id: l.id, nr: l.nr, cr: 0, praemie: 0, gef: 1, tief: tief }); }, tod = function () { const l = L(); return act.endlosNiederlage({ id: l.id, nr: l.nr, cr: 0 }); };
      const weg = [L().bed]; const r1 = sieg(0.9); weg.push(L().bed); sieg(0.95); weg.push(L().bed); sieg(0.5); weg.push(L().bed); const r2 = tod(); weg.push(L().bed); sieg(1); weg.push(L().bed); sieg(1); weg.push(L().bed); tod(); tod(); tod(); weg.push(L().bed);
      ok('BD Leistung: mühelos +1, knapp gleich, Niederlage −1 und nie unter 0, der Sieg nach einer Niederlage zählt nicht (' + weg.join() + ')', js(weg) === '[0,1,2,2,1,1,2,0]' && js(r1.bed) === '[0,1]' && js(r2.bed) === '[2,1]');
      sieg(1); sieg(1); const s = SP.exportSave(), b = L().bed; SP.importSave(s);
      ok('BD Spielstand: Die Bedrohung und ihr Bestwert überstehen Sichern und Laden', b === 1 && L().bed === b && SP.root.endlos.best.schiff.bed === 2);
      act.endlosStart('neu'); const N = SP.endlosLauf('neu'); let frei = true;
      for (let i = 1; i <= 6; i++) { const l = SP.endlosLauf('neu'); act.endlosEtappe({ id: l.id, nr: l.nr, cr: 0, praemie: 0, gef: 1, tief: 1 }); frei = frei && SP.endlosLauf('neu').bed === (i < 6 ? 0 : 1); }
      ok('BD Von null: Die ersten fünf Etappen heben die Bedrohung nie', !!N && frei);

      /* Zielen: Schüsse aufs stehende Schiff */
      const auf = function (L) { G.endlosStart(L, null); const S = G.S; S.enemies.length = 0; S.queue = []; S.qi = 0; S.t = 5; S.p.x = 60; S.p.y = 520; S.p.vx = S.p.vy = 0; return S; };
      const quote = function (L) {
        const S = auf(L); let da = 0, n = 0;
        for (let i = 0; i < 60; i++) { S.eb.length = 0; S.enemies.length = 0; const e = sys.spawnEnemy('drone', 200, 120); e.fireT = 0; sys.updateEnemies(1 / 60); S.eb.forEach(function (q) { n++; if (Math.abs(Math.atan2(S.p.x - q.x, S.p.y - q.y) - Math.atan2(q.vx, q.vy)) < 0.12) da++; }); }
        return [n, da];
      };
      const q1 = quote(plan(22, 5)), q0 = quote(plan(22, 0, 'neu'));
      ok('BD Zielen: Drohnen schießen, und fast jeder Schuss geht auf das stehende Schiff (' + q1[1] + ' von ' + q1[0] + '); ohne Bedrohung schießen sie nicht', q1[0] >= 50 && q1[1] >= q1[0] * 0.8 && q0[0] === 0);

      /* Treffer im Schutz: der stärkere zählt mit dem Unterschied */
      const folge = function (L, a, b, wie) { const S = auf(L), p = S.p; S.st.hull = p.hull = 1e6; S.maxShield = p.shield = 0; S.texts.length = 0; p.inv = 0; sys.hurt(a, null); const h1 = p.hull, i1 = p.inv; if (wie) wie(p); sys.hurt(b, null); return [1e6 - h1, h1 - p.hull, p.inv - i1, S.texts.length]; };
      const P = plan(22, 5), einzeln = folge(P, 300, 0)[0], f1 = folge(P, 100, 300), f2 = folge(P, 300, 100), f3 = folge(P, 100, 300, function (p) { p.touchT = 1; p.inv = 2; }), f4 = folge(plan(22, 0, 'neu'), 100, 300);
      ok('BD Treffer im Schutz: Der stärkere zählt mit dem Unterschied, zusammen so viel wie er allein; ein schwächerer nicht, ein anderer Schutz hält, der Schutz wird nicht länger', t.near(f1[0] + f1[1], einzeln) && f1[1] > 0 && f1[2] === 0 && f2[1] === 0 && f3[1] === 0 && f4[1] === 0);
      const schwer = function (d) { const S = auf(P), p = S.p; S.st.hull = p.hull = 1000; S.maxShield = p.shield = 0; p.inv = 0; d.forEach(function (x) { sys.hurt(x, null); }); return 1000 - p.hull; }, v1 = schwer([1e6]), v2 = schwer([150, 1e6, 2e6]);
      ok('BD Obergrenze: Auch zwei Treffer in einem Schutz kosten zusammen nie mehr als der schwerste allein (' + Math.round(v1) + ', ' + Math.round(v2) + ')', v1 < 1000 && t.near(v1, v2));
      ok('BD Jeder zählende Treffer zeigt seine Zahl am Schiff', f1[3] === 2 && f2[3] === 1);
      G.stop();
    } finally {
      if (G.S) G.stop();
      SP.importSave(keep); SP.saveReadonly = keepRo; SP.persist = keepPersist; O.className = ''; O.innerHTML = '';
    }
  });
})();
