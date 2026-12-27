/* Selbsttest: Gewitter des Endlosmodus (js/game/sturm.js, ENDLOS.md 3.7) – Stufen, Schwärme, Elite, Verschärfungen, Kettenknall, Grenzen, Lohn. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, E = SP.ENDLOS, Q = E.sturm, N = Q.knall, js = JSON.stringify;
    const plan = function (nr, c, art, seed) { return SP.endlosPlan({ art: art || 'schiff', c: c || 9, seed: seed || 5, weg: [] }, nr, 0); };   // C = 9: ohne die Vorgabe für die abgeschlossene Kampagne (bedrohung.js)

    /* Stufen: bis 5 nichts, danach nie weniger, Sprünge bei 10, 20 und 30 */
    const dichte = function (nr) { const z = SP.endlosSturm(nr); return z ? z.n / z.takt : 0; }; let steigt = true;
    for (let nr = 6; nr <= 120; nr++) if (dichte(nr) < dichte(nr - 1) - 1e-9) steigt = false;
    const sprung = [10, 20, 30].map(function (nr) { return dichte(nr) / dichte(nr - 1); });
    ok('ST Gewitter: bis Etappe 5 keines, danach nie weniger als in der Etappe davor, mit Sprüngen bei 10, 20 und 30 (×' + sprung.map(function (x) { return x.toFixed(2); }).join(', ×') + ')', [1, 5].every(function (nr) { return SP.endlosSturm(nr) === null; }) && steigt && sprung.every(function (x) { return x >= 1.2; }) && SP.endlosSturm(500).n === Q.nMax);
    const p5 = plan(5), p6 = plan(6), frueh = [1, 2, 3, 4, 5].every(function (nr) { const L = plan(nr), e = L.endlos; return !e.sturm && !e.regeln.length && !e.zusatz && e.einnahme.schwarm === 0 && e.grenzen === E.grenzen; });
    ok('ST Etappe 1 bis 5 unverändert: kein Schwarm, keine Elite, keine Verschärfung, dieselben Grenzen und Münzen', frueh && !!p6.endlos.sturm && p5.endlos.sturm === null);

    /* Verschärfungen: für einen Sektor, auf der Karte, wechselnd */
    const R = function (nr, seed) { return plan(nr, 10, 'schiff', seed).endlos.regeln; }, zahl = [6, 11, 21, 31].map(function (nr) { let m = 0; for (let s = 1; s <= 12; s++) m = Math.max(m, R(nr, s).length); return m; });
    let anders = 0; for (let s = 1; s <= 12; s++) if (js(R(12, s)) !== js(R(17, s))) anders++;
    ok('ST Verschärfungen: ab Etappe 11 eine, ab 21 zwei, ab 31 drei je Sektor (' + zahl.join() + '), der nächste Sektor hat andere; jede hat Namen und Satz', js(zahl) === '[0,1,2,3]' && anders >= 10 && E.verschaerfungen.every(function (v) { return v.name && v.text; }));

    /* Verstärkung: jede Niederlage 5 %, nach der dritten zusammen mindestens 15 % */
    const V = E.verstaerkung;
    ok('ST Verstärkung: je Niederlage an der Etappe 5 % auf Hülle, Schild und Schaden, höchstens 100 %; ohne Lauf keine', SP.endlosHilfe(null) === 0 && SP.endlosHilfe({ hier: 0 }) === 0 && SP.endlosHilfe({ hier: 3 }) >= 0.15 - 1e-9 && SP.endlosHilfe({ hier: 500 }) === V.max && js(SP.verstaerkt({ hull: 100, shield: 40, dmg: 2 }, 0.15, 'endlos')) === js({ hull: 115, shield: 46, dmg: 2.3 }));

    /* Kettenknall nach Veredelung */
    ok('ST Kettenknall: Stufe 0 bis 5 nach der Veredelung', js([0, 2, 3, 8, 16, 28, 45, 9999].map(SP.vKnall)) === '[0,0,1,2,3,4,5,5]' && ['radius', 'glieder', 'funken', 'jeSek'].every(function (f) { return N[f].length === N.ab.length; }));

    /* Im Flug */
    const keepRo = SP.saveReadonly, keepPersist = SP.persist, keep = SP.exportSave(), O = document.getElementById('overlay');
    SP.saveReadonly = true; SP.persist = function () { return true; };
    try {
      const auf = function (nr) { G.endlosStart(plan(nr), null); const S = G.S; S.enemies.length = 0; S.queue = []; S.qi = 0; S.t = 5; return S; };
      let S = auf(5); const f5 = S.endlos.sturm === null; sys.sturmSchritt(1); const f5b = S.enemies.length === 0;
      S = auf(30); let X = S.endlos.sturm; sys.sturmDev.schwarm(); const n1 = S.enemies.length; sys.sturmDev.schwarm(); sys.sturmDev.schwarm(); sys.sturmDev.schwarm();
      const voll = S.enemies.length <= X.z.feld && S.enemies.length > X.z.feld - 3, roh = SP.ENEMIES.drone, d = S.enemies.filter(function (e) { return e.type === 'drone'; })[0];
      ok('ST Schwarm: so viele Gegner wie geplant (' + n1 + '), schwach und kleiner, höchstens ' + X.z.feld + ' im Bild; er hält die Wellenuhr nicht auf, vor Etappe 6 gibt es keinen', f5 && f5b && n1 === X.z.n && voll && S.enemies.every(function (e) { return e.schwarm && e.x > 0 && e.x < SP.gfx.view.W && e.y < 0; }) && t.near(d.hp, roh.hp * S.L.hpMul * Q.leben) && !sys.endlosVoll());

      /* Eine freie Bahn in jeder Formation */
      let eng = 0; for (let i = 0; i < 10; i++) { S.enemies.length = 0; X.z = Object.assign({}, X.z, { feld: 99 }); sys.sturmDev.schwarm(); const xs = S.enemies.map(function (e) { return e.x; }).concat([0, SP.gfx.view.W]).sort(function (a, b) { return a - b; }); let g = 0; for (let j = 1; j < xs.length; j++) g = Math.max(g, xs[j] - xs[j - 1]); if (g < Q.luecke * 0.9) eng++; }
      ok('ST Schwarm: jede Formation lässt eine Bahn von rund ' + Q.luecke + ' px frei', eng === 0);

      /* Kette: Ein Abschuss mit Stufe 3 reißt den Schwarm mit, ohne Veredelung nicht */
      const reihe = function () { S.enemies.length = 0; X.knalle.length = 0; for (let i = 0; i < 9; i++) { sys.sturmDev.schwarm(); S.enemies.length = i + 1; const e = S.enemies[i]; e.x = 40 + i * 36; e.y = 200; } S.weapons.length = 0; S.kills = 0; };
      const waffe = function (v) { return { key: 'laser:7:0:0::' + v, color: '#7df9ff', dps: 100 }; }, laufen = function () { for (let i = 0; i < 90; i++) { S.t += 1 / 60; sys.sturmSchritt(1 / 60); S.enemies = S.enemies.filter(sys.alive); } };
      X.z.rache = 0; X.t = 99;
      reihe(); sys.woher = waffe(0); sys.kill(S.enemies[4]); sys.woher = null; laufen(); const k0 = S.kills;
      reihe(); X.vorrat = 24; sys.woher = waffe(16); sys.kill(S.enemies[4]); sys.woher = null; laufen(); const k3 = S.kills;
      reihe(); X.vorrat = 0; S.t += 0.001; sys.woher = waffe(16); sys.kill(S.enemies[4]); sys.woher = null; const k9 = X.knalle.length;
      ok('ST Kettenknall: Mit +16 reißt ein Abschuss den Schwarm mit (' + k3 + ' von 9), ohne Veredelung bleibt es bei einem; ist der Vorrat leer, knallt nichts', k0 === 1 && k3 >= 5 && k9 === 0);

      /* Entladung und ihre Obergrenze */
      reihe(); X.vorrat = 24; X.voll = N.entladung.je[1] - 1; sys.woher = waffe(45); sys.kill(S.enemies[0]); sys.woher = null; laufen();
      ok('ST Entladung: Ab Stufe 4 zerreißt der ' + N.entladung.je[0] + '. Abschuss den ganzen Schwarm im Bild', S.enemies.length === 0 && S.kills === 9);

      /* Lohn: Die Münzen der Schwärme übersteigen ihren Anteil nie */
      S = auf(30); X = S.endlos.sturm; const topf = X.topf; let summe = 0, stueck = 0; for (let i = 0; i < 5000; i++) { const m = sys.schwarmMuenze(); summe += m; if (m) stueck++; }
      ok('ST Lohn: 5000 Schwarmgegner bringen genau ihren Anteil der Etappe in höchstens ' + (Q.stuecke + 2) + ' Münzen (' + summe + ' von ' + topf + ')', summe <= topf && summe >= topf * 0.97 && stueck <= Q.stuecke + 2);

      /* Zusammenstoß: kostet wie ein Geschoss, nicht den ganzen Schild */
      S.p.inv = 0; S.p.shield = S.maxShield = 1e6; S.st.hull = S.p.hull = 1e6; const e = sys.spawnEnemy('drone', S.p.x, S.p.y); e.schwarm = true; sys.schwarmRamm(e);
      ok('ST Zusammenstoß: Der Schwarmgegner zerplatzt, der Schild verliert so viel wie bei einem Geschoss', e.dead && S.p.shield < 1e6 && S.p.shield > 1e6 - 3 * Q.ramm * S.L.dmgMul);

      /* Mehr Treffer, dafür leichtere */
      const nimm = function (nr, d) { G.endlosStart(plan(nr), null); const S = G.S, p = S.p; p.inv = 0; p.shield = 0; p.hull = S.st.hull = 1000; S.maxShield = 0; sys.hurt(d, null); return 1000 - p.hull; };
      ok('ST Treffer: ab Etappe 6 kostet jeder weniger und auch der schwerste nicht mehr als den kleineren Anteil; bis Etappe 5 unverändert', t.near(nimm(5, 100), 100) && t.near(nimm(30, 100), 70) && t.near(nimm(30, 1e6), nimm(5, 1e6) * 0.5));

      /* Elite: gleiche Auswahl bei jedem Versuch, Abstand gewahrt */
      const elite = function () { G.endlosStart(plan(31), null); return G.S.queue.filter(function (q) { return q.elite; }).map(function (q) { return q.t; }); }, a = elite(), b = elite();
      ok('ST Elite: einzelne Gegner der Wellen, mindestens ' + Q.eliteAbstand + ' s auseinander, bei jedem Versuch dieselben (' + a.length + ')', a.length > 0 && js(a) === js(b) && a.every(function (x, i) { return !i || x - a[i - 1] >= Q.eliteAbstand; }));
      G.stop(); G.start(0); ok('ST Kampagne: kein Gewitter, der Abschuss bleibt, wie er war', G.S.endlos === null && sys.sturmBeute() === true); G.stop();
    } finally {
      if (G.S) G.stop();
      SP.importSave(keep); SP.saveReadonly = keepRo; SP.persist = keepPersist; O.className = ''; O.innerHTML = '';
    }
  });
})();
