/* Selbsttest der Geschosswand (js/game/mech-wand.js): lückenlos, die aufgeladene Welle reißt rechtzeitig eine Lücke von mindestens 70, die bis zum Durchflug offen bleibt,
   auf allen Feldhöhen und auch, wenn die Waffe bei der Ansage gerade abgefeuert wurde; sonst genau ein Treffer. Hilfen: SP.mechProbe (js/tests/mech-mauer.js). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function mechwand(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, Q = SP.mechProbe, M = SP.MECH.wand, V = SP.gfx.view, W = V.W, P = SP.pruefstand, Z = SP.szenario, keep = SP.exportSave(), ro = SP.saveReadonly, hv = V.H, df = SP.devForce, WER = M.name;
    SP.saveReadonly = true; SP.devForce = true; SP.resetSave();
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (je && je(D.S, i / 60)) return; D.update(1 / 60); } };
    const reihe = function (S) { return S.eb.filter(function (q) { return q.wand && !q.dead; }); };
    const ansagen = SP.MECH_PROBE.wand.leih; let D, S;
    /* Flug mit der Morgenstern; art: 'welle' löst aus, sobald die Wand auf ab (sonst 120) heran ist, 'ohne' nie. luecke = freie Bahn um das Schiff, während die Wand es passiert (ganze Breite, wenn keines ihrer Geschosse mehr da ist), rest = Geschosse dabei. leer = alle Waffen bei der Ansage eben abgefeuert */
    const flug = function (hoch, x, art, leer, ab) {
      P.betreten(); Z.laden(Z.von(ansagen)); D = Q.start('wand:1', { hoch: hoch, x: x, waffen: true }); S = D.S; const p = S.p, voll = S.st.hull + S.maxShield, r = { n: 0, d: 0, luecke: W, rest: 0, lade: 0, warn: 0, bereit: 0, voll: voll, dicht: 0, win: false, reihen: 0 }; let da = false, auf = false; S.dropT = S.smallT = 1e9; p.inv = 0;
      const z = Q.zaehl(WER, function () {
        lauf(D, 40, function (S) {
          if (S.over) return true; const b = S.ter.filter(function (b) { return b.kind === 'wand'; })[0], w = sys.wandOeffner()[0]; S.weapons.forEach(function (o) { if (o !== w) o.trig = false; });
          if (b && !r.warn) { r.warn = b.warn; r.lade = 1 / w.rate; if (leer) S.weapons.forEach(function (o) { if (o.charge) { o.ready = false; o.fireT = 1 / o.rate; } }); }
          const l = reihe(S); if (l.length && !da) { da = true; const xs = l.map(function (q) { return q.x; }).sort(function (a, c) { return a - c; }); for (let i = 1; i < xs.length; i++) r.dicht = Math.max(r.dicht, xs[i] - xs[i - 1]); r.dicht = Math.max(r.dicht, xs[0], W - xs[xs.length - 1]); }
          if (!l.length) return; const y = l[0].y, dy = p.y - y; if (w.ready && !r.bereit) r.bereit = dy;
          if (art === 'welle' && !auf && dy < (ab || 120) && w.ready) { w.trig = true; auf = true; }
          if (dy < 14 && dy > -14) { r.rest = Math.max(r.rest, l.length); const li = l.filter(function (q) { return q.x < p.x; }).map(function (q) { return q.x + q.r; }), re = l.filter(function (q) { return q.x >= p.x; }).map(function (q) { return q.x - q.r; }); r.luecke = Math.min(r.luecke, (re.length ? Math.min.apply(null, re) : W) - (li.length ? Math.max.apply(null, li) : 0)); }
        });
      });
      r.n = z.n; r.d = z.d; r.win = S.over === 'win'; r.weg = voll - p.hull - p.shield; r.ter = S.ter.length; G.stop(); P.verlassen(); V.H = hv; return r;
    };
    const mit = [], ohne = [], knapp = [];
    Q.HOCH.concat([650, 780]).forEach(function (h) { [20, 110, 200, 380].forEach(function (x) { [false, true].forEach(function (leer) { mit.push(flug(h, x, 'welle', leer)); }); ohne.push(flug(h, x, 'ohne', false)); knapp.push(flug(h, x, 'welle', false, 40)); }); });
    const kl = function (l, k) { return Math.min.apply(null, l.map(function (r) { return r[k]; })); }, gr = function (l, k) { return Math.max.apply(null, l.map(function (r) { return r[k]; })); };
    const rand = mit.filter(function (r, i) { return Math.floor(i / 2) % 4 === 0 || Math.floor(i / 2) % 4 === 3; }), innen = mit.filter(function (r) { return rand.indexOf(r) < 0; });
    ok('M Geschosswand: ohne Lücke von Rand zu Rand, größter Abstand ' + gr(ohne, 'dicht').toFixed(1) + ', schmaler als jedes Schiff', gr(mit.concat(ohne), 'dicht') <= 14 && kl(ohne, 'dicht') > 5);
    ok('M Ansage ' + kl(mit, 'warn').toFixed(2) + ' bis ' + gr(mit, 'warn').toFixed(2) + ' s, Ladezeit der Schockwelle ' + gr(mit, 'lade').toFixed(2) + ' s; auch eben abgefeuert ist die Welle wieder bereit, wenn die Wand noch ' + kl(mit, 'bereit').toFixed(0) + ' entfernt ist', kl(mit, 'warn') >= 0.8 && kl(mit, 'bereit') >= 100);
    ok('M die Welle reißt eine Lücke von mindestens 70 (Mitte ' + kl(innen, 'luecke').toFixed(0) + ', am Rand ' + kl(rand, 'luecke').toFixed(0) + '), sie bleibt offen, niemand wird getroffen (' + mit.length + ' Flüge auf fünf Feldhöhen)', kl(mit, 'luecke') >= 70 && gr(mit, 'n') === 0 && mit.every(function (r) { return r.win && r.weg < 0.5; }));
    ok('M auch erst 40 vor dem Aufprall ausgelöst reicht die Lücke (mindestens ' + kl(knapp, 'luecke').toFixed(0) + ', dabei stehen noch bis zu ' + gr(knapp, 'rest') + ' Geschosse)', kl(knapp, 'luecke') >= 70 && gr(knapp, 'n') === 0 && knapp.every(function (r) { return r.win; }));
    ok('M ohne Welle genau ein Treffer von ' + Math.round(M.stufen[1].schaden * 100) + ' %, danach ist man hindurch (' + kl(ohne, 'n') + ' bis ' + gr(ohne, 'n') + ')', ohne.every(function (r) { return r.n === 1 && Math.abs(r.d / r.voll - M.stufen[1].schaden) < 0.001 && r.win; }) && M.stufen[1].schaden >= 0.15 && M.stufen[1].schaden <= 0.2);
    ok('M ihre Geschosse sind klein genug für die Regel der Schockwelle', M.r <= SP.STOSS.stoss.schuss);

    /* ---------- Nur mit passender Waffe ---------- */
    SP.resetSave(); D = Q.start('wand:1', { hoch: 700 }); S = D.S; lauf(D, 3); const nie = !S.ter.length && !(S.banner && S.banner.warn) && !S.eb.length; lauf(D, 10); ok('M ohne eine Waffe, die sie öffnen kann, kommt sie nicht, und der Flug geht weiter', nie && S.over === 'win'); G.stop(); V.H = hv;
    const kann = function (id) { return Q.waffe(id, function (D, S, sys) { return sys.wandOeffner().length > 0; }); };
    ok('M Öffner sind nur aufgeladene Wellen: Schockwelle ja, einfache Stoßwelle und andere Ladewaffen nein', kann('lader_stoss') && !kann('stoss') && !kann('lader') && !kann('laser'));
    const skill = function (s) { P.betreten(); Z.laden(Z.von(ansagen)); D = Q.start('wand:1', { hoch: 700 }); S = D.S; let n = 0; const w = SP.shipLoadout(S.st); S.weapons = w; const z = Q.zaehl(WER, function () { lauf(D, 30, function (S) { S.p.skill = s; S.p.skillT = 1; S.p.inv = 0; if (reihe(S).length) n++; }); }); const v = S.st.hull + S.maxShield - S.p.hull - S.p.shield; G.stop(); P.verlassen(); V.H = hv; return n > 0 && v < 0.5; };
    ok('M Schild und Phase kommen ohne Schaden hindurch', skill('schild') && skill('phase'));

    /* ---------- Zeichnen, Probe ---------- */
    P.betreten(); Z.laden(Z.von(ansagen)); D = Q.start('wand:1', { hoch: 700, waffen: true }); S = D.S; const rng = SP.rng; let griff = 0, bilder = 0;
    lauf(D, 12, function (S, z) { S.p.inv = 1; const l = reihe(S), w = sys.wandOeffner()[0]; if (l.length && S.p.y - l[0].y < 120 && w) w.trig = true; if (Math.round(z * 60) % 15) return; SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); SP.rng = rng; bilder++; });
    ok('M Ansage, Wand und Lücke lassen sich zeichnen, ohne den Zufall des Spiels zu berühren', griff === 0 && bilder > 20); G.stop(); P.verlassen(); V.H = hv;
    SP.resetSave(); SP.ui.show('szenarien'); const pr = SP.PROBEN.filter(function (s) { return s.id === 'pr-wand1'; })[0]; P.betreten(); SP.ui.actions.prStart('pr-wand1'); S = G.S;
    ok('M die Probe im Prüfstand fliegt die Morgenstern mit ihren fünf Waffen und der Wand', !!pr && !!S && S.shipId === 'morgenstern' && S.weapons.length === 5 && S.L.mech === 'wand:1' && sys.wandOeffner().length === 1 && S.L.dmgMul === Z.von(ansagen).karte.dmgMul);
    if (G.S) G.stop(); SP.ui.show('menu'); P.verlassen(); ok('M die Probe steht in der Liste und startet beim Antippen', Q.liste(t, 'wand') === 1); SP.importSave(keep); SP.saveReadonly = ro; SP.devForce = df;
  });
})();
