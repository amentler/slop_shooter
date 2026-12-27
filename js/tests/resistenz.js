/* Selbsttest: Resistenz der Bosse gegen den stärksten Stoff des Spielers (js/game/resistenz.js, Werte js/data/resistenz.js) */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function resistenz(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, X = SP.resistenz, R = SP.RESISTENZ, F = SP.flugblatt, nah = function (a, b) { return Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)); };
    const st = function (id) { return X.stoffe(SP.buildWeapon(id + ':1').tg).join('+'); }, w = function (tg, dps, burn) { const g = {}; tg.split(',').forEach(function (b) { if (b) g[b] = true; }); return { tg: g, dps: dps, burn: burn || 0 }; };

    /* Einteilung */
    const e1 = ['blase_flamme_kanone', 'explosiv', 'blase_blitz_kanone', 'laser', 'rail', 'frostkugel', 'blase', 'strahl', 'stoss', 'blase_kanone', 'blase_gummi_gewehr', 'schwarzesonne', 'flammenwerfer', 'stoss_flamme'].map(st).join(' ');
    ok('RS Einteilung nach Bausteinen: das Element vor dem Kern, die zwei Elemente der Beute zusammen [' + e1 + ']', e1 === 'feuer feuer blitz licht licht eis energie energie druck energie energie feuer+licht feuer feuer' &&
      Object.keys(SP.MODULES).filter(SP.istWaffe).every(function (id) { const s = X.stoffe(SP.buildWeapon(id + ':1').tg); return s.length > 0 && s.every(function (k) { return X.von[k]; }); }));
    const a = X.lage([w('flamme', 100)]), b = X.lage([w('flamme', 100), w('eis', 100), w('blase', 100)]), c = X.lage([w('eis', 100), w('flamme', 100)]), d = X.lage([w('blase', 36), w('eis', 32), w('blitz', 32)]), e2 = X.lage([w('blase', 34), w('eis', 33), w('blitz', 33)]),
      f = X.lage([w('licht,flamme', 100), w('blase', 100), w('eis', 100)]), g = X.lage([w('blase,flamme', 20, 30), w('eis', 40), w('blase', 40), w('blitz', 40)]), leer = X.lage([]);
    ok('RS stärkster Stoff: einseitig 100 %, drei gleich starke keiner, Gleichstand nach Rangfolge, Schwelle ' + R.anteil, a.stoff === 'feuer' && nah(a.anteil, 1) && b.stoff === '' && b.vorn === 'feuer' && nah(b.anteil, 1 / 3) && c.stoff === 'feuer' && nah(c.anteil, 0.5) && d.stoff === 'energie' && e2.stoff === '' && leer.stoff === '' && leer.anteil === 0);
    ok('RS eine Waffe aus zwei Elementen zählt je zur Hälfte, der stärkste Brand kommt zum Feuer', f.stoff === '' && nah(f.je.feuer, 50) && nah(f.je.licht, 50) && f.vorn === 'eis' && g.stoff === '' && nah(g.je.feuer, 50) && g.vorn === 'feuer' && nah(g.summe, 170) && X.lage([w('blase,flamme', 20, 60), w('eis', 40), w('blase', 40)]).stoff === 'feuer');

    /* Wo sie gilt */
    const L = { boss: 'hydra' }, sonder = SP.EINSAETZE.concat(SP.PROBEN).filter(function (s) { return X.gilt(Object.assign({}, SP.LEVELS[s.m], s.karte), 9, s.eigen ? null : SP.SHIPS[s.schiff]); }).map(function (s) { return s.id; });
    const wo = SP.LEVELS.map(function (l, i) { return X.gilt(l, SP.stufe(i), SP.SHIPS.vanguard) ? i + 1 : 0; }).filter(Boolean).join();
    ok('RS gilt ab Stufe ' + R.abStufe + ', nur mit Boss, nicht mit Leihflugzeug und nicht auf Karten mit eigener Regel; von den Sondereinsätzen und Proben bleibt nur die mit der Ausrüstung eines Szenarios [' + sonder.join() + '], in der Kampagne die Missionen ' + wo + ' und alle Zusatzeinsätze', !X.gilt(L, 1) && !X.gilt(L, 2) && X.gilt(L, 3) && X.gilt(L, 10) && !X.gilt({}, 9) && !X.gilt(L, 9, { leih: true }) && X.gilt(L, 9, { leih: false }) &&
      R.ohne.every(function (k) { const q = { boss: 'hydra' }; q[k] = true; return !X.gilt(q, 9); }) && sonder.join() === 'pr-nyx2' && wo === '4,6,8' && SP.ZUSATZ.every(function (l) { return X.gilt(l, l.stufe, SP.SHIPS.vanguard); }));

    /* Im Flug: nur der Boss, nur der Stoff, Fusionen anteilig, Brand zählt als Feuer */
    SP.resetSave(); SP.save.unlocked = SP.LEVELS.length;
    const M = SP.missionIdx('guertel');   // eine Mission, in der die Regel gilt
    const flug = function (idx, keys) { G.start(idx); const S = G.dev().S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.wings = []; S.L = Object.assign({}, S.L, { druck: null, boss: SP.LEVELS[idx].boss }); S.p.inv = 1e9; S.weapons = keys.map(function (k) { return SP.buildWeapon(k); }); S.res = undefined; return S; };
    const ziel = function (S, art) { S.enemies.length = 0; const q = sys.spawnEnemy('panzer', 200, 200); q.def = Object.assign(Object.create(q.def), { ai: '', speed: 0, fire: null, guard: null, split: null, schild: null }); q.hp = q.maxhp = 1e5; if (art) q[art] = true; return q; };
    const hau = function (q, id, n) { const h = q.hp; sys.woher = id ? SP.buildWeapon(id + ':1') : null; sys.damage(q, n, false); sys.woher = null; return Math.round((h - q.hp) * 1000) / 1000; };
    const ro = SP.saveReadonly, KEY = SP.META.saveKey, kept = localStorage.getItem(KEY); SP.saveReadonly = false;   // mit Flugschreiber (S.ber); der gespeicherte Stand bleibt, wie er war
    let S = flug(M, ['blase_flamme_kanone_streu:3', 'blase_flamme_kanone:2']), q = ziel(S, 'boss'); SP.saveReadonly = ro; if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept);
    const r1 = [hau(q, 'blase_flamme_kanone_streu', 100), hau(q, 'blase_kanone', 100), hau(q, 'schwarzesonne', 100), hau(q, 'frostkugel', 100)]; q.burn = 5; q.burnT = 3; r1.push(hau(q, null, 10)); q.burnT = 0; r1.push(hau(q, null, 10));
    sys.mVon = SP.buildWeapon('blase_flamme_kanone:1'); r1.push(hau(q, null, 50)); sys.mVon = 'Fähigkeit'; q.burnT = 3; r1.push(hau(q, null, 50)); sys.mVon = null; q.burnT = 0;
    ok('RS am Boss: Feuer −40 %, Beute aus Feuer und Licht −20 %, Brand −40 %, späte Explosion der Feuerwaffe −40 %, alles andere voll [' + r1.join(' ') + ']', r1.join(' ') === '60 100 80 100 6 10 30 50' && S.res.stoff === 'feuer' && nah(S.res.ab, 40 + 20 + 4 + 20) && q.resT === S.t);
    const n = ziel(S), wa = ziel(S, 'guard'), r2 = [hau(n, 'blase_flamme_kanone_streu', 100), hau(wa, 'blase_flamme_kanone_streu', 100)], ab = S.res.ab;
    const eigen = ziel(S, 'boss'); eigen.def = Object.assign(Object.create(eigen.def), { treffer: function (x, v) { return v; } }); r2.push(hau(eigen, 'blase_flamme_kanone_streu', 100));
    ok('RS Wächter, normale Gegner und Bosse mit eigener Trefferregel bleiben frei [' + r2.join(' ') + ']', r2[1] === 100 && r2[2] === 100 && Math.abs(r2[0] - 100 * (SP.SCHADEN_NORMAL[S.stufe - 1] || 1)) < 0.01 && S.res.ab === ab);
    /* Panzerung des Bosses zuerst, dann die Resistenz: genau −40 % von dem, was sonst ankäme */
    const pz = function (id) { const z = ziel(S, 'boss'); z.def = Object.assign(Object.create(z.def), { zeit: 50 }); z.hp = z.maxhp = 20000; return hau(z, id, 5000); }, voll = pz('blase_kanone'), halb = pz('blase_flamme_kanone_streu');
    ok('RS nach der Panzerung: ' + halb + ' von ' + voll, voll < 5000 && nah(halb, voll * (1 - R.minus)));

    /* Was der Stoff im Feld zurücklässt, trifft den Boss nur halb und bleibt von der Resistenz frei: Brandfleck, Splitter */
    const fw = SP.buildWeapon('blase_flamme_kanone_streu:3'), fq = ziel(S, 'boss'), ab1 = S.res.ab, h1 = fq.hp; S.felder = [{ k: 'flamme', w: fw, x: fq.x, y: fq.y, r: 40, t0: S.t, t1: S.t + 2, ph: 0 }]; sys.updateFelder(0.1); S.felder = [];
    const fleck = h1 - fq.hp, soll = fw.dps * SP.STOFF.flamme.anteil * 0.1 * SP.STOFF.boss; sys.wo = { scherbe: true }; const sch = hau(fq, 'blase_flamme_kanone_streu', 100); sys.wo = null;
    ok('RS Brandfleck und Splitter bleiben frei: keine doppelte Strafe [' + Math.round(fleck * 100) / 100 + ' von ' + Math.round(soll * 100) / 100 + ', Splitter ' + sch + ']', soll > 0 && nah(fleck, soll) && sch === 100 && S.res.ab === ab1 && hau(fq, 'blase_flamme_kanone_streu', 100) === 60);

    const sq = ziel(S, 'boss'); sys.schildAn(sq, { teil: 0.5, rate: 0 }); const A = SP.schildArt(SP.buildWeapon('blase_flamme_kanone_streu:1').tg), s0 = sq.sch, ab2 = S.res.ab, hs = hau(sq, 'blase_flamme_kanone_streu', 100);
    ok('RS solange der Schild des Bosses steht, gilt nur dessen Regel [Schild −' + Math.round(s0 - sq.sch) + ']', !A.dring && hs === 0 && nah(s0 - sq.sch, 100 * A.brech) && S.res.ab === ab2);

    /* Flugbericht: Stoff, Anteil, Abzug und abgehaltener Schaden; alte Berichte ohne diese Felder bleiben lesbar */
    const rs = S.ber && S.ber.m ? S.ber.m.a.rs : -1, mess = S.ber ? sys.mEnde(S.ber, {}) : null, D = { fluege: [{ e: 1, von: 1, aus: 'sieg', max: [100, 50], boss: ['Hydra', 100, 0], mess: mess }] }, D0 = { fluege: [{ e: 1, von: 1, aus: 'sieg', max: [100, 50], mess: { teile: [{ n: 'Hydra', art: 'boss', t: 5, dm: 100 }] } }] };
    let zeile = '', alt = 'x'; try { zeile = (F.zeilen(D).filter(function (z) { return z[0] === 'Resistance'; })[0] || [])[1] || ''; alt = (F.zeilen(D0).filter(function (z) { return z[0] === 'Resistance'; })[0] || [])[1] || ''; } catch (err) { zeile = 'Fehler: ' + err.message; }
    const w1 = mess ? F.werte(D) : {}, w0 = F.werte(D0);
    ok('RS Flugbericht nennt Stoff und abgehaltenen Schaden [' + zeile + ']', nah(rs, S.res.ab) && S.res.ab > ab && mess && mess.res.join() === 'feuer,100,40' && Math.abs(w1.resist - S.res.ab) < 1 && w1.listen.res[0] === 'feuer' && /^Boss against fire \(100% of the possible damage per second\), −40%, held off [\d,]+ damage$/.test(zeile));
    ok('RS ein Bericht ohne die neuen Felder bleibt lesbar', w0.resist === 0 && w0.listen.res === null && alt === '' && w0.schaden === 100);

    /* Stufen und Ausnahmen im Flug (S.stufe, nicht S.idx) */
    const je = SP.LEVELS.map(function (l, i) { flug(i, ['blase_flamme_kanone_streu:1']); return sys.resStand().stoff ? i + 1 : 0; }).filter(Boolean).join();
    S = flug(M, ['blase_flamme_kanone_streu:1']); const an = sys.resStand().stoff; S.res = undefined; S.stufe = 2; const tief = sys.resStand().stoff; S.res = undefined; S.stufe = 6; S.L = Object.assign({}, S.L, { spiegel: true }); const sp = sys.resStand().stoff; S.res = undefined; S.L = Object.assign({}, S.L, { spiegel: false }); S.test = true; const tg = sys.resStand().stoff; S.test = false;
    S.res = undefined; S.ship = Object.assign({}, S.ship, { leih: true }); const leih = sys.resStand().stoff;
    ok('RS im Flug: in den elf Missionen nur in ' + je + ' (nicht in 1 und 2, im Schleichflug, im Leihflug, in Kernschmelze, Spiegelbild und Echo, nicht gegen Kronos mit seiner festen), nichts unter Stufe 3, im Testgelände und mit Leihflugzeug', je === '4,6,8' && an === 'feuer' && tief === '' && sp === '' && tg === '' && leih === '');
    S = flug(M, ['explosiv:1', 'frostkugel:1', 'blase_kanone:1', 'blase_blitz_kanone:1', 'laser:1']); const mix = sys.resStand(); q = ziel(S, 'boss');
    ok('RS gemischt gerüstet: kein Stoff klar vorn, keine Resistenz (stärkster Anteil ' + Math.round(100 * mix.anteil) + ' %)', mix.stoff === '' && mix.anteil < R.anteil && hau(q, 'blase_flamme_kanone_streu', 100) === 100 && q.resT === undefined);

    /* Offen gezeigt: Ansage beim Auftritt, Zeichen an der Lebensleiste, Wort am Boss; der Zufall bleibt unberührt */
    const zufall = SP.rng; let gezogen = 0; S = flug(M, ['blase_flamme_kanone_streu:3']); sys.spawnBoss(); const boss = S.boss, warn = S.banner && S.banner.txt;
    SP.rng = function () { gezogen++; return zufall(); };
    sys.bossCheck(); const ban = S.banner || {}; sys.hud(); const zei = document.getElementById('hud-bossres'), z1 = zei && !zei.hidden ? zei.textContent : '';
    S.t += 1; const h = boss.hp; sys.woher = S.weapons[0]; sys.damage(boss, 10, false); sys.woher = null; sys.bossCheck(); const wort = S.texts.filter(function (x) { return x.txt === 'RESIST'; }).length;
    S.t += 0.1; sys.woher = S.weapons[0]; sys.damage(boss, 10, false); sys.woher = null; sys.bossCheck(); const wort2 = S.texts.filter(function (x) { return x.txt === 'RESIST'; }).length;
    SP.rng = zufall;
    ok('RS Auftritt: Ansage als zweite Zeile der Warnung, Zeichen an der Lebensleiste [' + ban.zwei + ' | ' + z1 + ']', ban.txt === warn && ban.warn && ban.zwei === 'RESISTS FIRE −40%' && ban.zweiF === X.von.feuer.farbe && ban.life >= R.zeigen.ansage && z1 === 'FIRE −40%');
    ok('RS abgeschwächter Treffer: Wort am Boss, höchstens alle ' + R.zeigen.wort + ' s, ohne Zufall', wort === 1 && wort2 === 1 && boss.resT === S.t && nah(h - boss.hp, 20 * (1 - R.minus)) && gezogen === 0);
    S = flug(M, ['explosiv:1', 'frostkugel:1', 'blase_kanone:1', 'blase_blitz_kanone:1', 'laser:1']); sys.spawnBoss(); sys.bossCheck(); sys.hud();
    ok('RS ohne Resistenz: keine Ansage, kein Zeichen', !S.banner.zwei && zei.hidden);

    /* Feste Resistenz (Kronos): ersetzt die dynamische, ändert sich nicht mit den Waffen */
    const KR = SP.missionIdx('herzwerk'), kf = SP.BOSSES.kronos.stoffe; S = flug(KR, ['blase_flamme_kanone_streu:3']); q = ziel(S, 'boss'); q.def.stoffe = kf; const r3 = [hau(q, 'blase_blitz_kanone', 100), hau(q, 'laser', 100), hau(q, 'blase_flamme_kanone', 100), hau(q, 'schwarzesonne', 100), hau(q, 'blase_kanone', 100), hau(q, 'frostkugel', 100)]; q.burn = 5; q.burnT = 3; r3.push(hau(q, null, 10)); q.burnT = 0;
    const uhr = sys.spawnBrood('sanduhr', 200, 250); uhr.hp = uhr.maxhp = 1e5; const r4 = [hau(uhr, 'blase_blitz_kanone', 100), hau(uhr, 'blase_kanone', 100)];
    ok('RS Kronos fest: Elektro −75 %, Licht −35 %, Feuer und Brand +25 %, Feuer mit Licht das Mittel, sonst voll; seine Sanduhr bleibt frei [' + r3.join(' ') + ' | ' + r4.join(' ') + ']', r3.join(' ') === '25 65 125 95 100 100 12.5' && r4[0] === r4[1] && r4[0] >= 100);
    S = flug(KR, ['blase_flamme_kanone_streu:3']); sys.spawnBoss(); sys.bossCheck(); sys.hud(); const f1 = S.banner.zwei, f2 = zei.textContent; S.banner.life = 0.5; sys.bossCheck();
    ok('RS Kronos: Ansage und Lebensleiste nennen Resistenz und Schwäche [' + f1 + ' | ' + S.banner.zwei + ' | ' + f2 + ']', f1 === 'RESISTS ELECTRO & LIGHT' && S.banner.zwei === 'WEAK TO FIRE' && f2 === 'ELECTRO −75% LIGHT −35% FIRE +25%' && X.vorschau(KR) === null && X.festZeilen(kf).length === 2);

    /* Missionsvorschau */
    G.stop(); SP.resetSave(); SP.save.unlocked = SP.LEVELS.length; SP.LEVELS.slice(0, 3).forEach(function (l) { SP.save.completed[l.id] = true; });   // gewählt ist dann die Zitadelle
    const v0 = X.vorschau(0), v9 = X.vorschau(M), aus = ['schleich', 'ez-morgenstern', 'kernschmelze', 'spiegelbild', 'echo'].every(function (id) { return X.vorschau(SP.missionIdx(id)) === null; }), root = document.createElement('div'); root.innerHTML = SP.ui.views.kampagne(); SP.ui.views.kampagne.after(root); const hin = root.querySelector('.ka-b > .ka-res');
    ok('RS Missionsvorschau: Hinweis ab Stufe ' + R.abStufe + ' mit dem Stoff des eingebauten Waffensatzes [' + (hin ? hin.textContent : '') + ']', v0 === null && X.vorschau(1) === null && aus && v9 && v9.stoff === 'energie' && hin && hin.textContent === 'BOSS RESISTS ENERGY −40% · MIX WEAPONS' && !!X.vorschau(SP.LEVELS.length));
    SP.resetSave();
  });
})();
