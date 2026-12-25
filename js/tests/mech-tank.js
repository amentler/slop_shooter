/* Selbsttest der Treibstofftanks (js/game/mech-tank.js): jede Waffenform zündet, Lunte, Wirkung auf Gegner und Mauer, Kettenreaktion mit Deckel, das Schiff zahlt
   höchstens einmal, freie Bahn auf allen Feldhöhen. Hilfen: SP.mechProbe (js/tests/mech-mauer.js, vorher laden). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function mechtank(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, Q = SP.mechProbe, M = SP.MECH.tank, V = SP.gfx.view, W = V.W, keep = SP.exportSave(), ro = SP.saveReadonly, hv = V.H, WER = M.name; SP.saveReadonly = true; SP.resetSave();
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (je && je(D.S, i / 60)) return; D.update(1 / 60); } }, stop = function () { G.stop(); V.H = hv; };
    /* Aufstellung aus fester Liste [[x, y], …] in der Einheit des Felds, steht still */
    const stell = function (S, l) { sys.baustein({ kind: 'tank', stufe: 1, tempo: 0, x: 0.5, liste: l.map(function (q) { return [0, q[0] / W]; }) }); const b = S.ter[S.ter.length - 1], m = l.reduce(function (n, q) { return n + q[0]; }, 0) / l.length; G.TER.tank.step(b, 0); b.l.forEach(function (e, i) { e.x = l[i][0]; e.y = l[i][1]; }); G.TER.tank.step(b, 0); return b; };

    /* ---------- Waffen ---------- */
    const taub = Q.FORMEN.filter(function (id) {
      return !Q.waffe(id, function (D, S) { const b = stell(S, [[S.p.x, S.p.y - 110]]); lauf(D, 8, function (S) { Q.feuer(S); return b.l[0].lunte > 0 || b.l[0].dead; }); return b.l[0].lunte > 0 || b.l[0].dead; });
    });
    ok('M jede Waffenform zündet einen Tank' + (taub.length ? ': nicht ' + taub.join(', ') : ''), !taub.length);

    /* ---------- Lunte und Wirkung ---------- */
    let D = Q.start('mauer:1', { hoch: 700, x: 14 }), S = D.S; lauf(D, 12, function (S) { S.p.inv = 1; const b = S.ter[0]; return b && b.y > 200; }); const mauer = S.ter[0], my = mauer.y, kills = S.kills;
    const nah = sys.spawnEnemy('panzer', 260, my + 60), fern = sys.spawnEnemy('panzer', 380, my + 170); [nah, fern].forEach(function (e) { e.def = Object.assign({}, e.def, { speed: 0, ai: '', fire: null }); e.hp = e.maxhp = 1e4; e.arm = null; e.schMax = 0; });
    let b = stell(S, [[200, my + 50]]); const T = b.l[0]; sys.damage(T, 1, false); const gez = T.lunte === M.lunte && !T.dead; const h0 = T.hp, t0 = S.t; sys.damage(T, 1e6, false); let zeit = 0;
    lauf(D, 2, function (S) { S.p.inv = 1; if (T.dead && !zeit) zeit = S.t - t0; return zeit > 0; });
    const platten = mauer.pl.filter(function (e) { return e.dead; }).map(function (e) { return e.nr; });
    ok('M ein Treffer zündet, weitere ändern nichts, nach ' + M.lunte + ' s knallt es (' + zeit.toFixed(2) + ')', gez && T.hp === h0 && Math.abs(zeit - M.lunte) < 0.04 && S.kills === kills);
    ok('M die Explosion trifft Gegner im Kreis mit ' + M.schaden + ' × hpMul, draußen nicht, und reißt die Mauer auf (Platten ' + platten + ')', Math.abs(nah.maxhp - nah.hp - M.schaden * S.L.hpMul) < 1 && fern.hp === fern.maxhp && platten.indexOf(2) >= 0 && platten.indexOf(4) < 0); stop();

    /* ---------- Ketten ---------- */
    const kette = function (n) { D = Q.start('mauer:1', { hoch: 860, x: 386 }); S = D.S; S.ter = []; S.L.terrain = []; S.terI = 1; const l = []; for (let i = 0; i < n; i++) l.push([40, 780 - i * 75]); b = stell(S, l); sys.damage(b.l[0], 1, false); const ab = []; const q = b; lauf(D, 9, function (S) { S.p.inv = 1; q.l.forEach(function (e, i) { if (e.dead && ab[i] === undefined) ab[i] = S.t; }); }); const r = { weg: ab.length, abstand: ab.length > 1 ? ab[1] - ab[0] : 0 }; stop(); return r; };
    const k4 = kette(4), k9 = kette(9);
    ok('M Tanks zünden einander mit neuer Lunte (' + k4.abstand.toFixed(2) + ' s), höchstens ' + M.kette + ' je Auslösung ' + JSON.stringify([k4.weg, k9.weg]), k4.weg === 4 && Math.abs(k4.abstand - M.lunte) < 0.04 && k9.weg === M.kette);

    /* ---------- Das Schiff ---------- */
    const eigen = function (l, x, skill) {
      D = Q.start('mauer:1', { hoch: 700, x: x, y: 400 }); S = D.S; S.ter = []; S.terI = 1; const q = stell(S, l); S.p.skill = skill || null; let vor = S.p.hull + S.p.shield;
      const z = Q.zaehl(WER, function () { q.l.forEach(function (e, i) { if (i === 0) sys.damage(e, 1, false); }); lauf(D, 4, function (S) { S.p.inv = 0; S.p.touchT = 0; if (skill) { S.p.skill = skill; S.p.skillT = 1; } S.p.x = S.p.tx = x; S.p.y = S.p.ty = 400; }); }); const r = { n: z.n, d: z.d, voll: vor, alle: q.l.every(function (e) { return e.dead; }) }; stop(); return r;
    };
    const drei = [[160, 340], [200, 330], [240, 340]], e1 = eigen(drei, 200), e2 = eigen([[200, 400 - M.radius - 3]], 200), e3 = eigen([[200, 400 - M.radius + 5]], 200), e4 = eigen(drei, 200, 'phase'), e5 = eigen(drei, 200, 'schild');
    ok('M das Schiff zahlt im Kreis ' + M.eigen + ' × dmgMul, auch bei einer Kette nur einmal, knapp außerhalb nichts, mit Phase und Schild nichts ' + [e1.n, e2.n, e3.n, e4.n, e5.n], e1.n === 1 && e1.alle && Math.abs(e1.d - M.eigen * SP.LEVELS[SP.missionIdx('zitadelle')].dmgMul) < 1e-6 && e2.n === 0 && e3.n === 1 && e4.n === 0 && e5.n === 0);
    D = Q.start('mauer:1', { hoch: 700, x: 200, y: 400 }); S = D.S; S.ter = []; S.terI = 1; b = stell(S, [[200, 395]]); const r0 = Q.zaehl('Rammstoß', function () { D.update(1 / 60); }); ok('M Berührung zündet nur, sie rammt nicht', b.l[0].lunte > 0 && r0.n === 0 && S.p.hull === S.st.hull); stop();

    /* ---------- Freie Bahn ---------- */
    const schlecht = [], v = Q.langsam(); let fluege = 0;
    Q.HOCH.forEach(function (h) {
      for (let i = 0; i < 13; i++) [1, 2].forEach(function (s) {
        const x0 = 14 + 31 * i; D = Q.start('tank:' + s, { hoch: h, tempo: v, x: x0 }); S = D.S; fluege++; let sicht = -1;
        const z = Q.zaehl(WER, function () {
          lauf(D, 40, function (S) {   // weicht nur aus, schießt nicht: sucht die nächste Spalte, in der ihm keiner zu nahe kommt
            if (S.over) return true; const l = S.enemies.filter(function (e) { return e.type === 'tank' && !e.dead && e.y < S.p.y + 30 && e.y > 0; }); if (!l.length) { sicht = -1; return; } if (sicht < 0) sicht = S.t; if (S.t - sicht < 0.4) return;
            let best = S.p.x, bd = 1e9; for (let x = 14; x <= W - 14; x += 6) if (l.every(function (e) { return Math.abs(e.x - x) > 34; }) && Math.abs(x - S.p.x) < bd) { bd = Math.abs(x - S.p.x); best = x; } S.p.tx = best;
          });
        });
        if (S.over !== 'win') schlecht.push('fest ' + [s, h, x0]); if (z.n) schlecht.push('Treffer ' + [s, h, x0]); stop();
      });
    });
    ok('M ohne Waffe weicht das langsamste Schiff allen Tanks aus, auf 600, 700 und 860 hoch (' + fluege + ' Flüge)' + (schlecht.length ? ': ' + schlecht.slice(0, 6).join('; ') : ''), !schlecht.length);
    const luecke = function (l) { const x = l.map(function (q) { return q[1] * W; }).sort(function (a, c) { return a - c; }); let g = Math.max(x[0], W - x[x.length - 1]) - 14; for (let i = 1; i < x.length; i++) g = Math.max(g, x[i] - x[i - 1] - 28); return g; };
    ok('M neben den Tanks bleibt eine Bahn von mindestens 70', [1, 2].every(function (s) { return luecke(M.stufen[s].liste) >= 70; }));

    /* ---------- Zeichnen, Proben ---------- */
    D = Q.start('tank:2', { hoch: 700, x: 14 }); S = D.S; const rng = SP.rng; let griff = 0, knall = 0;
    lauf(D, 12, function (S, z) { S.p.inv = 1; if (z > 5 && !knall) { const e = S.enemies.filter(function (e) { return e.type === 'tank'; })[0]; if (e) sys.damage(e, 1, false); } S.ter.forEach(function (b) { if (b.knall && b.knall.length) knall++; }); if (Math.round(z * 60) % 12) return; SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); SP.rng = rng; });
    ok('M Tank, Lunte und Explosion lassen sich zeichnen, ohne den Zufall des Spiels zu berühren', griff === 0 && knall > 10); stop();
    ok('M im Prüfstand steht je Stufe eine Probe', SP.PROBEN.filter(function (s) { return s.karte.mech && s.karte.mech.indexOf('tank') === 0; }).length === 2);
    ok('M die Proben stehen in der Liste und starten beim Antippen', Q.liste(t, 'tank') === 2);
    SP.importSave(keep); SP.saveReadonly = ro;
  });
})();
