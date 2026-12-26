/* Selbsttest des Schließtors (js/game/mech-schott.js): Einmal-, Takt- und Doppeltor auf allen Feldhöhen und aus 13 Startspalten mit dem langsamsten Schiff,
   ohne Gasse: rechtzeitig los = hindurch, zu spät = Aufprall, Tor zerbricht, nie tödlich und nie fest; mit Gasse kostet es höchstens einmal; Schüsse, Gummi, Münzen, Skills. Hilfen: SP.mechProbe (js/tests/mech-mauer.js, vorher laden). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function mechschott(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, Q = SP.mechProbe, M = SP.MECH.schott, V = SP.gfx.view, W = V.W, keep = SP.exportSave(), ro = SP.saveReadonly, hv = V.H; SP.saveReadonly = true; SP.resetSave();
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (je && je(D.S, i / 60)) return; D.update(1 / 60); } };
    const tore = function (S) { return S.ter.filter(function (b) { return b.kind === 'schott'; }); }, stop = function () { G.stop(); V.H = hv; }, v = Q.langsam(), WER = 'Closing Gate';

    /* Probe wie Q.start, auf Wunsch mit Gasse (Zeile mit gasse: 1). Das Doppeltor steht so eng wie das engste der Kampagne */
    const ENG = SP.stagesOf(SP.LEVELS[SP.missionIdx('zitadelle')]).reduce(function (m, s) { return s.terrain.reduce(function (m, d) { return d.kind === 'schott' && d.stufe === 3 ? Math.min(m, d.abstand || 999) : m; }, m); }, M.stufen[3].abstand);
    const start = function (stufe, o, gasse) { const D = Q.start('schott:' + stufe, o); D.S.terQ = D.S.terQ.map(function (d) { return Object.assign({}, d, gasse ? { gasse: 1 } : null, stufe === 3 ? { abstand: ENG } : null); }); return D; };
    const zaehl = function (f) { const alt = sys.rammSchaden; let n = 0; sys.rammSchaden = function (e, k) { if (e.def.name === WER) n++; return alt(e, k); }; try { const z = Q.zaehl(WER, f); z.n += n; return z; } finally { sys.rammSchaden = alt; } };
    /* weg: 'gasse' (Takttor: Mitte), 'vor' = durch die Öffnung nach vorn, 'still' = rührt sich nicht. wart = Reaktion, nachdem das Tor zu sehen ist */
    const flug = function (stufe, h, x, weg, wart) {
      const D = start(stufe, { hoch: h, tempo: v, x: x }, weg === 'gasse' || weg === 'still mit'), S = D.S, p = S.p, y0 = p.y, r = { n: 0, geld: 0, win: false, breit: 999 }; let seit = -1; wart = wart || 0.4; if (weg === 'still mit') weg = 'still';
      r.n = zaehl(function () {
        lauf(D, 60, function (S) {
          if (S.over) return true; const b = tore(S).filter(function (b) { return b.y > -14 && b.y < p.y + 22; })[0];
          const boden = tore(S).reduce(function (y, b) { return b.y > p.y + 22 && b.fl < W ? Math.min(y, b.y - 70) : y; }, y0);   // hinter dem ersten Tor des Doppels her
          if (!b) { seit = -1; p.ty = boden; return; } if (seit < 0) seit = S.t;
          if (weg === 'still' || S.t - seit < wart) return;
          if (b.takt) { p.tx = W / 2; return; }
          const X = function (u) { return b.seite > 0 ? u : W - u; };
          if (weg === 'gasse') { p.tx = X(M.gasse / 2); return; }
          p.tx = X(M.kante + 40); p.ty = Math.abs(p.x - p.tx) < 12 ? 60 : Math.max(boden, 60);   // erst zur Öffnung, dann nach vorn
          if (Math.abs(p.y - b.y) < 3) r.breit = Math.min(r.breit, b.fl - M.kante);
        });
      }).n;
      r.win = S.over === 'win'; r.hull = p.hull / S.st.hull; r.geld = S.credits; stop(); return r;
    };
    const schlecht = []; let n = 0, still = 0, eng = 999, rest = 1; const reihe = [0, 0], spaet = {};
    Q.HOCH.forEach(function (h) {
      for (let i = 0; i < 13; i++) {
        const x = 14 + 31 * i;
        [1, 2, 3].forEach(function (s) {
          (s === 2 ? ['gasse', 'still'] : ['gasse', 'vor', 'still', 'still mit']).forEach(function (weg) {
            const r = flug(s, h, x, weg); n++;
            if (!r.win) schlecht.push('fest ' + [s, h, x, weg]); if (weg.indexOf('still') && r.n) schlecht.push('Treffer ' + [s, h, x, weg]);
            if (!weg.indexOf('still')) { still += r.n; rest = Math.min(rest, r.hull); if (r.n > (s === 3 ? 2 : 1)) schlecht.push('mehrfach ' + [s, h, x]); if (weg === 'still' && s !== 2 && r.n !== (s === 3 ? 2 : 1)) schlecht.push('Stillstand kommt durch ' + [s, h, x, r.n]); }
            if (weg === 'vor') { eng = Math.min(eng, r.breit); reihe[r.geld > 0 ? 0 : 1]++; if (i % 6 === 0) { let gut = 0; for (const w of [1.5, 2, 2.5, 3, 3.5]) { if (flug(s, h, x, 'vor', w).n) break; gut = w; } const k = s + ':' + h; spaet[k] = Math.min(spaet[k] === undefined ? 9 : spaet[k], gut); } }
          });
        });
      }
    });
    ok('M Schließtor: das langsamste Schiff kommt mit 0,4 s Reaktion ohne Berührung durch, auf 600, 700 und 860 hoch, mit und ohne Gasse; wer stillsteht, trifft jedes Tor ohne Gasse genau einmal und fliegt weiter (' + n + ' Flüge, ' + still + ' Berührungen im Stand, Hülle danach mindestens ' + Math.round(rest * 100) + ' %)' + (schlecht.length ? ': ' + schlecht.length + ' – ' + schlecht.slice(0, 6).join('; ') : ''), !schlecht.length && still > 10 && rest > 0.4);
    const knapp = Math.min.apply(null, Object.keys(spaet).map(function (k) { return spaet[k]; }));
    ok('M ohne Gasse reicht es aus jeder Spalte auch noch mit 1,5 s Reaktion (' + JSON.stringify(spaet) + ')', Object.keys(spaet).length === 6 && knapp >= 1.5);
    ok('M wer gleich nach vorn zieht, hat an der Öffnung noch mindestens 70 Platz (' + eng.toFixed(0) + ') und bekommt die Münzen (' + reihe + ')', eng >= 70 && eng < 999 && !reihe[1]);
    ok('M Gasse ' + M.gasse + ', Öffnung des Takttors ' + M.mitte + ', Streifen ' + M.vor + ' s vor der Fahrt', M.gasse >= 70 && M.mitte >= 70 && M.vor >= 0.8);

    /* ---------- Zeiten, Schaden ---------- */
    const bis = function (stufe, hoch, f, gasse) { const D = start(stufe, { hoch: hoch || 700, x: 14 }, gasse); D.S.p.inv = 0; lauf(D, 40, function (S) { const b = tore(S)[0]; if (b) S.p.x = S.p.tx = b.seite > 0 !== !gasse ? 30 : W - 30; return b && f(b, S); }); return D; };
    let ab = 0, los = 0, zu = 0, D = bis(1, 700, function (b, S) { if (b.warnt && !ab) ab = S.t; if (b.fl < W && !los) los = S.t; if (b.zu) zu = S.t; return b.zu; }, 1), S = D.S, b = tore(S)[0]; const p = S.p;
    ok('M Streifen ' + (los - ab).toFixed(2) + ' s vor der Fahrt, danach ' + (zu - los).toFixed(1) + ' s bis zu; die Münzen sind dann weg', los - ab > 0.95 && Math.abs(zu - los - 4) < 0.1 && b.geld === 0);
    const treff = function (skill) { b.frei = false; p.skill = skill || null; p.inv = 0; p.touchT = 0; p.x = p.tx = W / 2; p.y = p.ty = b.y; const h = p.hull + p.shield, z = Q.zaehl(WER, function () { for (let i = 0; i < 30; i++) { p.y = p.ty = b.y; p.x = p.tx = W / 2 + i; G.TER.schott.push(b, p); } }); return [z.n, z.d, h - p.hull - p.shield]; };
    const a1 = treff(), a2 = treff('phase'), a3 = treff('schild'); p.skill = null;
    ok('M Berührung kostet einmal ' + M.ram + ' × dmgMul, danach rutscht man hindurch; Phase und Schild kosten nichts ' + JSON.stringify([a1, a2, a3]), a1[0] === 1 && Math.abs(a1[1] - M.ram * S.L.dmgMul) < 1e-6 && a2[0] === 0 && a3[0] === 0);
    const X = function (u) { return b.seite > 0 ? u : W - u; };
    /* Aufprall ohne Gasse: Preis der Klasse, Rückstoß nach unten, Tor zerbricht und lässt durch; geschützt oder mit Schild ohne Preis */
    const prall = [null, 'schutz', 'schild', 'phase'].map(function (art) {
      const D = bis(1, 700, function (b) { return b.zu; }), S = D.S, b = tore(S)[0], p = S.p; p.shield = S.maxShield; p.hull = S.st.hull; p.touchT = p.inv = p.stunT = 0; p.x = p.tx = 200; p.y = p.ty = b.y + b.h / 2 + 4; p.skill = art === 'schild' || art === 'phase' ? art : null; if (art === 'schutz') p.touchT = p.inv = 1;
      const y = p.y; G.TER.schott.push(b, p); const r = { huelle: 1 - p.hull / S.st.hull, bruch: b.bruch > 0, tot: p.dead, frei: !sys.terrainHit(200, b.y, 5) }; p.skill = null; lauf(D, 0.3); r.weg = p.y - y; lauf(D, 1.5); r.fort = !tore(S).length; r.wieder = !(p.stunT > 0 || p.flingT > 0); stop(); return r;
    });
    ok('M Aufprall ohne Gasse: ' + JSON.stringify(prall[0]) + ', das Tor zerbricht, danach ist das Schiff frei; Schutzzeit und Schild kosten nichts, Phase fliegt hindurch', prall[0].bruch && prall[0].frei && !prall[0].tot && Math.abs(prall[0].huelle - SP.RAMM.huelle[M.stoss]) < 0.06 && prall[0].weg > 40 && prall[0].fort && prall[0].wieder &&
      prall[1].huelle === 0 && prall[1].bruch && prall[2].huelle === 0 && prall[2].bruch && prall[3].huelle === 0 && !prall[3].bruch);
    D = bis(1, 700, function (b, S) { return b.zu; }, 1); S = D.S; b = tore(S)[0];
    ok('M das geschlossene Tor hält Schüsse auf, die Gasse lässt sie durch', sys.terrainHit(X(300), b.y, 1) && sys.terrainHit(X(130), b.y, 1) && !sys.terrainHit(X(M.gasse / 2), b.y, 1) && sys.terrainRay(X(300), b.y + 200, 0, -1, 400) < 200); stop();
    D = bis(1, 700, function (b) { return b.y > 100; }); b = tore(D.S)[0]; ok('M die offene Öffnung lässt Schüsse durch', !sys.terrainHit(b.seite > 0 ? 300 : 100, b.y, 1) && sys.terrainHit(b.seite > 0 ? 130 : 270, b.y, 1)); stop();
    D = bis(3, 700, function (b, S) { return tore(S).length === 2; }); const l = tore(D.S); ok('M Doppeltor: Öffnungen auf verschiedenen Seiten, Abstand ' + ENG, ENG === 260 && l[0].seite === -l[1].seite && Math.abs(l[0].y - l[1].y - ENG) < 1); stop();
    let o1 = 0, o2 = 0, takt = []; D = bis(2, 860, function (b, S) { if (b.warnt && !o1) o1 = S.t; if (o1 && b.zu && !o2) o2 = S.t; if (b.y > 0) takt.push(b.fl); return b.y > 850; });
    ok('M Takttor: ganz offen und ganz zu, Streifen mindestens 0,8 s, bevor es zu ist (' + (o2 - o1).toFixed(2) + ')', Math.max.apply(null, takt) === M.mitte / 2 && Math.min.apply(null, takt) === 0 && o2 - o1 >= 0.8); stop();

    /* ---------- Gummi, Zeichnen, Proben ---------- */
    const gummi = Q.waffe('blase_gummi', function (D, S, sys, w) {
      sys.baustein({ kind: 'schott', stufe: 1, tempo: 0, x: 0.1 }); const b = S.ter[0]; b.y = 300; D.shoot(w); S.weapons = []; S.pb.length = 1; const q = Object.assign(S.pb[0], { x: 130, y: 380, vx: 30, vy: -400 }); lauf(D, 0.3); return q.vy > 0 && S.pb.length === 1;
    });
    ok('M Gummigeschosse prallen am Tor ab', gummi);
    D = Q.start('schott:3', { hoch: 700, x: 14 }); S = D.S; const rng = SP.rng; let griff = 0, bilder = 0;
    const male = function (S, z) { S.p.inv = 1; if (Math.round(z * 60) % 40) return; SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); SP.rng = rng; bilder++; };
    lauf(D, 16, male); stop(); D = start(3, { hoch: 700, x: 14 }, 1); lauf(D, 16, male); stop(); D = Q.start('schott:2', { hoch: 700, x: 14 }); lauf(D, 12, male); stop();
    ok('M alle Zustände lassen sich zeichnen, ohne den Zufall des Spiels zu berühren', griff === 0 && bilder > 30);
    ok('M im Prüfstand steht je Stufe eine Probe', SP.PROBEN.filter(function (s) { return s.karte.mech && s.karte.mech.indexOf('schott') === 0; }).length === 3);
    ok('M die Proben stehen in der Liste und starten beim Antippen', Q.liste(t, 'schott') === 3);
    SP.importSave(keep); SP.saveReadonly = ro;
  });
})();
