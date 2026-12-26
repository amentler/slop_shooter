/* Selbsttest der Missionen 7 und 8 (?selftest=1): Abpraller, Sonnensturm, Kühlung in Nacht und Dämmerung, Glutflecken,
   Ebenbild, Narziss und Janus. Fairness wird aus den Daten und am laufenden Spiel gelesen (MISSIONEN.md 5.2). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, T = SP.TERRAIN, LV = SP.LEVELS, W = SP.gfx.view.W, V = SP.gfx.view, RAD = Math.PI / 180;
    const ix = function (id) { return LV.findIndex(function (l) { return l.id === id; }); }, M7 = ix('spiegelmeer'), M8 = ix('zwielicht');
    const leer = function (idx, st) {   // Flug ohne Wellen, Gelände, Waffen und Drops
      SP.resetSave(); SP.save.unlocked = LV.length; G.start(idx, st || 0);
      const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; return D;
    };
    const lauf = function (D, sec, f) { for (let i = 0; i < sec * 60; i++) { if (f) f(D.S, i / 60); D.update(1 / 60); } };
    const boss = function (D, id) { D.S.L = Object.assign({}, D.S.L, { boss: id }); sys.spawnBoss(); return D.S.boss; };

    ok('U Missionen 7 und 8: je drei Etappen mit eigenem Hintergrund, neues Gelände je Mission, nach Mission 6 freigeschaltet', [M7, M8].every(function (i) {
      const s = SP.stagesOf(LV[i]); return s.length === 3 && s.every(function (x, k) { return x.welt === k && x.waves.length > 8; });
    }) && LV[M7].stufe === 7 && LV[M8].stufe === 8);

    /* Abpraller */
    let D = leer(M7), S = D.S, hoch = 0, n = 0, tempo = true;
    const plates = [];
    SP.stagesOf(LV[M7]).forEach(function (s) { s.terrain.forEach(function (d) { if (d.kind === 'spiegel') plates.push(d); }); });
    const BP = SP.BOSSES.narziss.platte; plates.push({ w: BP.w, a: BP.a }, { w: BP.w, a: -BP.a });
    plates.forEach(function (d) {
      for (let g = 0; g < 360; g += 3) for (let o = -40; o <= 40; o += 20) {
        S.ter.length = 0; sys.platte(200, 300, d.w, d.a);
        const a = g * RAD, b = { x: 200 + o - Math.cos(a) * 90, y: 300 - Math.sin(a) * 90, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200 };
        for (let k = 0; k < 60; k++) { b.x += b.vx / 60; b.y += b.vy / 60; if (sys.bounce(b, true, 1 / 60) === 1) { n++; if (b.vy <= 0) hoch++; if (Math.abs(Math.hypot(b.vx, b.vy) - 200 * T.spiegel.slow) > 0.5) tempo = false; break; } }
      }
    });
    ok('U Spiegel: kein abgepralltes Gegnergeschoss fliegt nach oben, in keinem Winkel; es ist langsamer (' + n + ' Abpraller)', n > 1000 && !hoch && tempo && plates.every(function (d) { const a = Math.abs(d.a); return a >= 45 && a <= 60; }));
    S.ter.length = 0; sys.platte(200, 300, 110, 50);
    const fast = { x: 200, y: 520, vx: 0, vy: -2600 }; let erst = 0, durch = false;
    for (let k = 0; k < 20 && !erst; k++) { fast.x += fast.vx / 60; fast.y += fast.vy / 60; erst = sys.bounce(fast, false, 1 / 60); if (!erst && fast.y < 260) durch = true; }
    const quer = Math.abs(fast.vx) > Math.abs(fast.vy) * 3; fast.x = 200; fast.y = 320; fast.vx = 0; fast.vy = -2600; fast.y += fast.vy / 60;
    ok('U Spiegel: auch schnelle Schüsse prallen zur Seite ab statt hindurchzuspringen, beim zweiten Mal enden sie', erst === 1 && !durch && quer && sys.bounce(fast, false, 1 / 60) === 2);
    /* Spiegelgasse: Abpraller an beiden Wänden */
    D = leer(M7, 1); S = D.S; S.terQ = SP.stagesOf(LV[M7])[1].terrain.slice(); S.terI = 0; S.t = 5; lauf(D, 9, function (s) { s.p.inv = 1; });
    let wand = 0, falsch = 0;
    for (let y = 80; y < 600; y += 20) for (let s = -1; s <= 1; s += 2) {
      const g = S.ter[0] && sys.gangAt(S.ter[0], y); if (!g) continue;
      const b = { x: (g[0] + g[1]) / 2, y: y, vx: s * 300, vy: 60 };
      for (let k = 0; k < 90; k++) { b.x += b.vx / 60; b.y += b.vy / 60; if (sys.bounce(b, true, 1 / 60) === 1) { wand++; if (b.vx * s > 0 || b.vy <= 0) falsch++; break; } }
    }
    ok('U Spiegelgasse: beide Wände werfen Schüsse in den Gang zurück', wand > 20 && !falsch);

    /* Sonnensturm */
    let weit = 0, breit = true;
    SP.stagesOf(LV[M8])[0].terrain.forEach(function (d) {
      if (d.kind !== 'sturm') return;
      const warn = d.warn * SP.ANSAGE.alle[1]; if (warn < 0.8) breit = false;
      for (let x = 14; x <= W - 14; x += 2) weit = Math.max(weit, Math.min.apply(null, d.schilde.map(function (f) { return Math.max(0, Math.abs(x - f * W) - T.sturm.schild / 2 + T.sturm.drift * warn); })) - 230 * (warn - 0.35));
    });
    ok('U Sonnensturm: das langsamste Schiff (Tempo 230, 0,25 s Reaktion) erreicht aus jeder Spalte rechtzeitig einen Schatten von mindestens 70 Breite', breit && weit <= 0 && T.sturm.schild >= 70);
    const sturm = function (inSchatten) {
      const D = leer(M8), S = D.S, d = SP.stagesOf(LV[M8])[0].terrain[0]; G.TER.sturm.start(d);
      const b = S.ter.filter(function (q) { return q.kind === 'sturm'; })[0], voll = S.p.hull + S.p.shield; let frueh = false, treffer = 0, alt = voll;
      S.st.regen = 0;
      lauf(D, d.warn + d.dur + 0.5, function (s) { s.p.x = s.p.tx = inSchatten ? b.schild[0].x : 200; s.p.keyMode = false; const h = s.p.hull + s.p.shield; if (h < alt - 1) { treffer++; if (b.t < b.warn) frueh = true; } alt = h; });
      return [treffer, frueh];
    };
    const s0 = sturm(false), s1 = sturm(true);
    ok('U Sonnensturm: trifft erst nach der Vorwarnung, höchstens viermal, im Schatten gar nicht', s0[0] >= 2 && s0[0] <= T.sturm.most && !s0[1] && s1[0] === 0);

    /* Kühlung */
    D = leer(M8, 1); S = D.S; G.TER.nacht.start({ kuehl: 1.6 }); lauf(D, 3); const nacht = S.kuehl, end = sys.terrainBusy();
    D = leer(M8, 2); S = D.S; G.TER.grenze.start(SP.stagesOf(LV[M8])[2].terrain[0]); let v = 0, last = null;
    const kalt = [], b8 = S.ter[0];
    lauf(D, 20, function (s, q) { s.p.inv = 1; s.p.x = s.p.tx = q < 10 ? 20 : W - 20; if (q > 3 && Math.abs(q - 8) < 0.01) kalt.push(s.kuehl); if (Math.abs(q - 15) < 0.01) kalt.push(s.kuehl); if (last !== null) v = Math.max(v, Math.abs(b8.x - last) * 60); last = b8.x; });
    ok('U Nacht kühlt 1,6-fach und hält das Ende der Etappe nicht auf; die Dämmerung heizt links und kühlt rechts und wandert höchstens mit ' + T.grenze.max, Math.abs(nacht - 1.6) < 1e-6 && !end && Math.abs(kalt[0] - 0.6) < 1e-6 && Math.abs(kalt[1] - 1.6) < 1e-6 && v <= T.grenze.max);
    D = leer(0); lauf(D, 1); ok('U ohne neues Gelände bleibt die Kühlung unverändert und kein Gegner im Dunkeln', D.S.kuehl === 1 && D.S.nacht === 0);

    /* Glutfleck und Glutling */
    D = leer(M8); S = D.S; let e = D.spawnEnemy('glutling', 100, 200); sys.kill(e); const fleck = S.ter.filter(function (b) { return b.kind === 'glut'; })[0], h0 = S.p.hull + S.p.shield;
    if (fleck) { fleck.vy = 0; S.p.x = S.p.tx = fleck.x; S.p.y = S.p.ty = fleck.y; } lauf(D, T.glut.warn - 0.05); const h1 = S.p.hull + S.p.shield; lauf(D, 0.3); const h2 = S.p.hull + S.p.shield; lauf(D, T.glut.life);
    ok('U Glutling: sein Glutfleck ist erst nach kurzer Zeit heiß und vergeht wieder', !!fleck && h1 === h0 && h2 < h1 && !S.ter.length);
    for (let i = 0; i < 30; i++) sys.glut(20 + i * 10, 300, 0); ok('U höchstens ' + T.glut.most + ' Glutflecken zugleich', S.ter.length === T.glut.most);

    /* Ebenbild */
    D = leer(M7); S = D.S; e = D.spawnEnemy('spiegler', 200, 60); lauf(D, 3, function (s) { s.p.inv = 1; s.p.tx = s.p.x = 90; }); const l1 = e.x; lauf(D, 3, function (s) { s.p.inv = 1; s.p.tx = s.p.x = 300; });
    ok('U Ebenbild fliegt spiegelbildlich zum Schiff', Math.abs(l1 - (W - 90)) < 6 && Math.abs(e.x - (W - 300)) < 6);

    /* Geschosstempo */
    const tempoVon = function (i) { const D = leer(i); return sys.shotV(); };
    ok('U Geschosse werden nach Mission 6 nicht mehr schneller', tempoVon(M7) === tempoVon(5) && tempoVon(M8) === tempoVon(5) && tempoVon(1) < tempoVon(5));

    /* Druck: nirgends lässt es sich stillstehen, ausweichen geht immer */
    const steh = [[14, 0.98], [W - 14, 0.98], [W / 2, 0.98], [14, 0.6], [W - 14, 0.6], [W / 2, 0.75]].map(function (q) {
      const D = leer(M7), S = D.S; let alt = S.p.hull + S.p.shield, n = 0; S.st.regen = 0; S.queue.push({ t: 1e9, type: 'drone', x: 0 }); const wer = D.spawnEnemy('bollwerk', 200, 60); wer.t = -1e6;   // bleibt im oberen Feld: Auf der Höhe seines tiefsten Platzes fände die Jagd keinen Schützen
      lauf(D, 34, function (s) { wer.y = Math.min(wer.y, 150); s.p.keyMode = false; s.p.x = s.p.tx = q[0]; s.p.y = s.p.ty = Math.min(V.H - V.bot, V.H * q[1]); const h = s.p.hull + s.p.shield; if (h < alt - 1) n++; if (h < 60) s.p.hull = s.st.hull; alt = s.p.hull + s.p.shield; });
      return n;
    });
    ok('U Druck: wer an einer Stelle stehen bleibt, wird überall getroffen – auch in den Ecken (' + steh.join() + ')', steh.every(function (n) { return n >= 3; }));
    let ansage = 9, luecke = 9;
    LV.forEach(function (L) { if (L.druck) { ansage = Math.min(ansage, SP.DRUCK.spaet.warn * SP.ANSAGE.alle[1] - (L.druck.every < 2 ? 1 : 0)); L.druck.art.forEach(function (a) { if (!sys.druckStart[a]) ansage = 0; }); } });
    luecke = SP.DRUCK.gasse; ok('U Druck: Ansage mindestens 0,6 s, danach steht die Linie mindestens 0,35 s still, Bahnen im Abstand von mindestens 70', ansage >= 0.6 && SP.DRUCK.spaet.fest >= 0.35 && luecke >= 70);

    /* Narziss */
    D = leer(M7); S = D.S; let b = boss(D, 'narziss'); lauf(D, 6, function (s) { s.p.inv = 1; }); const plat = S.ter.filter(function (q) { return q.kind === 'spiegel'; }).length;
    b.hp = b.maxhp * 0.6; lauf(D, 3, function (s) { s.p.inv = 1; }); const bild = b.bild, hp = b.hp; if (bild) sys.damage(bild, 100, false); D.update(1 / 60);
    const halb = Math.abs(hp - b.hp - 100 * SP.BOSSES.narziss.bild) < 1e-6 && bild && !bild.dead, seite = bild && Math.abs(bild.x + b.x - W) < 1 && Math.abs(bild.x - b.x) > 150;
    b.hp = b.maxhp * 0.2; lauf(D, 2, function (s) { s.p.inv = 1; });
    ok('U Narziss: erst zwei Spiegelplatten, dann ein Ebenbild gegenüber, dessen Treffer zur Hälfte zählen, zuletzt beide zerbrochen', plat === 2 && halb && seite && !b.bild && !S.ter.some(function (q) { return q.kind === 'spiegel'; }));
    const beute = function (id) { const D = leer(id === 'narziss' ? M7 : M8), S = D.S, b = boss(D, id); lauf(D, 1); sys.kill(b); return S.pickups.filter(function (u) { return u.type === 'weapon'; }).map(function (u) { return u.w.id; }).sort().join(); };
    const eigen = function (id) { const ks = SP.ARMS.boss[id].map(function (k) { return k.split(':')[0]; }), b = beute(id).split(','); return b.length === 2 && b.indexOf(ks[0]) >= 0 && b.every(function (x) { return ks.indexOf(x) >= 0; }); };
    ok('U Narziss und Janus lassen beim ersten Sieg ihre Signaturwaffe und eine weitere fallen', eigen('narziss') && eigen('janus'));

    /* Janus */
    D = leer(M8); S = D.S; b = boss(D, 'janus'); const seiten = {}; lauf(D, 13, function (s) { s.p.inv = 1; if (Math.abs(b.dreh) === 1) seiten[b.dreh] = 1; });
    b.hp = b.maxhp * 0.5; lauf(D, 4, function (s) { s.p.inv = 1; }); const gr = S.ter.some(function (q) { return q.kind === 'grenze'; });
    b.hp = b.maxhp * 0.2; let vorn = 0, alle = 0, nahe = 1e9; lauf(D, 24, function (s, q) { s.p.inv = 1; b.hp = b.maxhp * 0.2; if (q < 4) return; alle++; if (b.y < 260) vorn++; if (b.zwei && !b.gang) nahe = Math.min(nahe, Math.hypot(b.zwei.x - b.x, b.zwei.y - b.y)); });
    ok('U Janus: beide Gesichter wechseln sich ab, dann teilt die Grenze das Feld, zuletzt zwei Hälften; eine bleibt immer vorn', seiten[1] && seiten[-1] && gr && b.hits.length === 2 && vorn === alle && nahe > 60);
    ok('U Trefferkreise der neuen Bosse mindestens 34, Lücken im Ring mindestens 60 Grad', SP.BOSSES.janus.haelfte * SP.SIZE.boss >= 34 && SP.BOSSES.janus.luecke >= 60 && SP.BOSSES.narziss.luecke >= 60);

    /* Ankündigungen: jeder scharfe Strahl und jede gezeigte Bahn mindestens 0,55 s (SP.ANSAGE) */
    let kurz = 9, viel = 0, meng = 0;
    [['narziss', M7], ['janus', M8]].forEach(function (q) { [1, 0.5, 0.2].forEach(function (f) {
      const D = leer(q[1]), S = D.S, b = boss(D, q[0]); lauf(D, 22, function (s) { s.p.inv = 1; b.hp = b.maxhp * f; s.p.tx = 200 + 150 * Math.sin(s.t); s.ebeams.forEach(function (x) { kurz = Math.min(kurz, x.warn); }); viel = Math.max(viel, s.eb.length); meng = Math.max(meng, s.enemies.length); });
    }); });
    ok('U neue Bosse: jede Bahn mindestens 0,55 s vorher gezeigt, höchstens 90 Geschosse und 24 Gegner (' + viel + ', ' + meng + ')', kurz >= SP.ANSAGE.min.voll - 1e-9 && viel <= 90 && meng <= 24);
    G.stop(); SP.resetSave();
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)
})();
