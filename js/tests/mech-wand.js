/* Selbsttest der Geschosswand (js/game/mech-wand.js). Geschosse: lückenlos, die aufgeladene Welle reißt aus der Nähe eine Lücke von 90 bis 120, die mit der Wand treibt; zu früh ausgelöst
   verpufft sie. Fels: Riss in jeder Reihe freischießen. Sonst genau ein schwerer Treffer. Alles auf fünf Feldhöhen, auch wenn die Waffe bei der Ansage gerade abgefeuert wurde,
   dazu als Angriff des Bosses. Hilfen: SP.mechProbe (js/tests/mech-mauer.js). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function mechwand(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, Q = SP.mechProbe, M = SP.MECH.wand, V = SP.gfx.view, W = V.W, P = SP.pruefstand, Z = SP.szenario, keep = SP.exportSave(), ro = SP.saveReadonly, hv = V.H, df = SP.devForce, WER = M.stufen[1].wer, FELS = M.stufen[2].wer;
    SP.saveReadonly = true; SP.devForce = true; SP.resetSave();
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (je && je(D.S, i / 60)) return; D.update(1 / 60); } };
    const reihe = function (S) { return S.eb.filter(function (q) { return q.wand && !q.dead; }); }, wand = function (S) { return S.ter.filter(function (b) { return b.kind === 'wand'; })[0]; };
    const kl = function (l, k) { return Math.min.apply(null, l.map(function (r) { return r[k]; })); }, gr = function (l, k) { return Math.max.apply(null, l.map(function (r) { return r[k]; })); };
    const ansagen = SP.MECH_PROBE.wand.leih, HOCH = Q.HOCH.concat([650, 780]); let D, S;
    const los = function (text, o) { P.betreten(); Z.laden(Z.von(ansagen)); D = Q.start(text, o); S = D.S; S.dropT = S.smallT = 1e9; S.p.inv = 0; return D; }, schluss = function () { G.stop(); P.verlassen(); V.H = hv; };

    /* ---------- Geschosse ---------- */
    /* Flug mit der Morgenstern. ab = Abstand Schiff–Wand beim Auslösen, 'jetzt' = sobald der Rahmen grün ist, null = nie; lenkt = folgt der Lücke. luecke = freie Bahn, während die Wand vorbeikommt.
       leer = alle Waffen bei der Ansage eben abgefeuert; vorher(p) = Zustand kurz vor dem Aufprall */
    const flug = function (hoch, x, ab, lenkt, leer, vorher) {
      los('wand:1', { hoch: hoch, x: x, waffen: true }); const p = S.p, voll = S.st.hull + S.maxShield, r = { luecke: 0, rest: 0, lade: 0, warn: 0, bereit: 0, voll: voll, dicht: 0, stumm: 0, ab: 0 }; let da = false, auf = false;
      const z = Q.zaehl(WER, function () {
        lauf(D, 40, function (S) {
          if (S.over) return true; const b = wand(S), w = sys.wandOeffner()[0]; S.weapons.forEach(function (o) { if (o !== w) o.trig = false; }); r.stumm = Math.max(r.stumm, p.stunT);
          if (b && !r.warn) { r.warn = b.warn; r.lade = 1 / w.rate; if (leer) S.weapons.forEach(function (o) { if (o.charge) { o.ready = false; o.fireT = 1 / o.rate; } }); }
          const l = reihe(S); if (l.length && !da) { da = true; const xs = l.map(function (q) { return q.x; }).sort(function (a, c) { return a - c; }); for (let i = 1; i < xs.length; i++) r.dicht = Math.max(r.dicht, xs[i] - xs[i - 1]); r.dicht = Math.max(r.dicht, xs[0], W - xs[xs.length - 1]); }
          if (!l.length) return; const y = b.y, dy = p.y - y; if (w.ready && !r.bereit) r.bereit = dy;
          if (vorher && dy < 30) vorher(p);
          if (ab !== null && !auf && w.ready && (ab === 'jetzt' ? sys.wandNah(b, w) : dy < ab)) { w.trig = true; auf = true; r.ab = dy; }
          if (lenkt && b.luecke) p.tx = b.luecke.x;
          if (b.luecke && dy < 14 && dy > -14) { r.rest = Math.max(r.rest, l.length); const m = b.luecke.x, li = l.filter(function (q) { return q.x < m; }).map(function (q) { return q.x + q.r; }), re = l.filter(function (q) { return q.x >= m; }).map(function (q) { return q.x - q.r; }); r.luecke = (re.length ? Math.min(W, Math.min.apply(null, re)) : W) - (li.length ? Math.max(0, Math.max.apply(null, li)) : 0); }
        });
      });
      r.n = z.n; r.d = z.d; r.win = S.over === 'win'; r.tot = p.dead; r.weg = voll - p.hull - p.shield; schluss(); return r;
    };
    const mit = [], knapp = [], frueh = [], ohne = [], starr = [];
    HOCH.forEach(function (h) { [20, 110, 200, 380].forEach(function (x) {
      [false, true].forEach(function (leer) { mit.push(flug(h, x, 'jetzt', true, leer)); }); if (x > 60 && x < W - 60) knapp.push(flug(h, x, 28, false)); frueh.push(flug(h, x, 160, true)); ohne.push(flug(h, x, null)); starr.push(flug(h, x, 'jetzt', false));
    }); });
    const heil = function (l) { return gr(l, 'n') === 0 && l.every(function (r) { return r.win && r.weg < 0.5; }); }, soll = M.stufen[1].schaden, einer = function (l, s) { return l.every(function (r) { return r.n === 1 && !r.tot && Math.abs(r.weg / r.voll - s) < 0.06 && Math.abs(r.d / r.voll - s) < 0.001; }); };
    ok('M Geschosswand: ohne Lücke von Rand zu Rand, größter Abstand ' + gr(ohne, 'dicht').toFixed(1) + ', schmaler als jedes Schiff', gr(mit.concat(ohne), 'dicht') <= 14 && kl(ohne, 'dicht') > 5);
    ok('M Ansage ' + kl(mit, 'warn').toFixed(2) + ' bis ' + gr(mit, 'warn').toFixed(2) + ' s, Ladezeit der Schockwelle ' + gr(mit, 'lade').toFixed(2) + ' s; auch eben abgefeuert ist die Welle wieder bereit, wenn die Wand noch ' + kl(mit, 'bereit').toFixed(0) + ' entfernt ist', kl(mit, 'warn') >= 0.8 && kl(mit, 'bereit') >= 130);
    ok('M ausgelöst, sobald der Rahmen grün ist (' + kl(mit, 'ab').toFixed(0) + ' bis ' + gr(mit, 'ab').toFixed(0) + ' vor dem Schiff), reißt die Welle eine Lücke von ' + kl(mit, 'luecke').toFixed(0) + ' bis ' + gr(mit, 'luecke').toFixed(0) + '; wer mit ihr steuert, bleibt unberührt (' + mit.length + ' Flüge auf fünf Feldhöhen)', kl(mit, 'luecke') >= 90 && gr(mit, 'luecke') <= 120 && kl(mit, 'rest') > 15 && heil(mit));
    ok('M spät ausgelöst (28 davor) kommt man auch ohne Lenken hindurch, Lücke mindestens ' + kl(knapp, 'luecke').toFixed(0), kl(knapp, 'luecke') >= 90 && heil(knapp));
    const zeit = (kl(mit, 'ab') - 28) / M.stufen[1].tempo; ok('M vom grünen Rahmen bis dahin bleiben ' + zeit.toFixed(2) + ' s', zeit >= 0.7 && zeit <= 1);
    ok('M zu früh ausgelöst (160 davor) verpufft die Welle: keine Lücke, ein Treffer', gr(frueh, 'luecke') === 0 && einer(frueh, soll));
    const nass = starr.filter(function (r) { return r.n > 0; }).length; ok('M wer früh auslöst und stehen bleibt, wird von der treibenden Wand getroffen (' + nass + ' von ' + starr.length + ')', nass >= starr.length / 2 && gr(starr, 'n') === 1);
    ok('M ohne Welle genau ein Treffer von ' + Math.round(soll * 100) + ' % mit Betäubung von ' + kl(ohne, 'stumm').toFixed(2) + ' s, aus voller Gesundheit nie tödlich', einer(ohne, soll) && soll >= 0.35 && soll <= 0.45 && kl(ohne, 'stumm') > 0.1 && ohne.every(function (r) { return r.win; }));
    const nachTreffer = flug(700, 200, null, false, false, function (p) { if (!(p.inv > p.hitT)) p.inv = p.hitT = 0.3; }), nachStoss = flug(700, 200, null, false, false, function (p) { p.inv = 1; p.hitT = 0; });
    ok('M die kurze Schonzeit nach einem gewöhnlichen Treffer hilft nicht durch die Wand, der Schutz nach einem Zusammenstoß schon', nachTreffer.n === 1 && nachStoss.weg < 0.5);
    ok('M die Treffergrenze aller anderen Angriffe bleibt, wie sie ist', SP.trefferGrenze(5) === SP.IMPACT.cap && SP.trefferGrenze(5, {}) === SP.IMPACT.cap && SP.trefferGrenze(5, { grenze: M.grenze }) === 0.45);
    /* Gegen alles andere löscht die Welle so weit wie immer */
    los('wand:1', { hoch: 700, waffen: true }); S.ter = []; S.terI = 9; const fern = sys.eShot(200, S.p.y - 220, Math.PI / 2, 1, { r: 5 }), wo = sys.wandOeffner()[0]; wo.ready = true; wo.trig = true; lauf(D, 1, function () { S.p.inv = 1; });
    ok('M gewöhnliche Geschosse löscht die Schockwelle weiter in voller Reichweite', S.eb.indexOf(fern) < 0); schluss();

    /* ---------- Fels ---------- */
    /* art: 'schuss' = vor den Riss lenken und alles abfeuern, 'ohne' = nie; dicht = jeder Weg durch die Reihen ist zu */
    const steine = function (hoch, x, art) {
      los('wand:2', { hoch: hoch, x: x, waffen: true, tempo: art === 'schuss' ? Q.langsam() : 0 }); const p = S.p, voll = S.st.hull + S.maxShield, r = { luecke: W, voll: voll, dicht: true, reihen: 0, seite: true }; let b = null;
      const z = Q.zaehl(FELS, function () {
        lauf(D, 60, function (S) {
          if (S.over) return true; S.weapons.forEach(function (w) { w.trig = false; }); const q = wand(S); if (!q || q.aus) return;
          if (!b && q.da) { b = q; r.reihen = q.felder.length; r.seite = q.felder.length < 2 || Math.abs(q.felder[0].cx - q.felder[1].cx) >= 100;
            q.felder.forEach(function (f) { for (let x = 6; x < W; x += 2) if (!(Math.abs(x - f.cx) < M.stufen[2].riss / 2) && !f.l.some(function (s) { return Math.abs(x - s.x) < s.r * G.ROCK_HIT + 5; })) r.dicht = false; }); }
          q.felder.forEach(function (f) { if (f.e && f.e.dead && Math.abs(f.y - p.y) < 12) { const li = f.l.filter(function (s) { return s.x < f.cx; }).map(function (s) { return s.x + s.r * G.ROCK_HIT; }), re = f.l.filter(function (s) { return s.x > f.cx; }).map(function (s) { return s.x - s.r * G.ROCK_HIT; }); r.luecke = Math.min(r.luecke, Math.min.apply(null, re.concat(W)) - Math.max.apply(null, li.concat(0))); } });
          if (art !== 'schuss') return; const f = q.felder.filter(function (f) { return f.y < p.y + 40; })[0]; if (!f) return; p.tx = f.cx;
          if (f.e && !f.e.dead && f.y > 20 && Math.abs(p.x - f.cx) < 25) { const w = S.weapons.filter(function (w) { return w.ready; })[0]; if (w) w.trig = true; }
        });
      });
      r.n = z.n; r.d = z.d; r.win = S.over === 'win'; r.tot = p.dead; r.weg = voll - p.hull - p.shield; schluss(); return r;
    };
    const frei = [], zu = [], F2 = M.stufen[2]; HOCH.forEach(function (h) { [20, 200, 380].forEach(function (x) { frei.push(steine(h, x, 'schuss')); zu.push(steine(h, x, 'ohne')); }); });
    ok('M Felswand: zwei dichte Reihen, ihre Risse liegen mindestens 100 auseinander', frei.concat(zu).every(function (r) { return r.dicht && r.reihen === 2 && r.seite; }));
    ok('M wer die rissigen Brocken abschießt, fliegt unberührt hindurch, auch mit dem Tempo des langsamsten Schiffs; Lücke mindestens ' + kl(frei, 'luecke').toFixed(0) + ' (' + frei.length + ' Flüge)', heil(frei) && kl(frei, 'luecke') >= 90 && kl(frei, 'luecke') <= 120);
    ok('M ohne einen Schuss kostet die ganze Felswand genau einmal ' + Math.round(F2.schaden * 100) + ' %', einer(zu, F2.schaden) && F2.schaden >= 0.35 && F2.schaden <= 0.45 && zu.every(function (r) { return r.win; }));
    los('wand:2', { hoch: 700 }); lauf(D, 3); const nie2 = !S.ter.some(function (b) { return b.kind !== 'begleiter'; }) && !(S.banner && S.banner.warn); schluss(); ok('M ohne Waffe kommt auch keine Felswand', nie2);
    los('wand:2', { hoch: 700, waffen: true }); lauf(D, 20, function (S) { S.p.inv = 1; S.weapons.forEach(function (w) { w.trig = false; }); const b = wand(S); return b && b.da && b.felder[0].y > 150; }); const fb = wand(S).felder[0], st = fb.l[0], st1 = fb.e; S.eb.length = 0;
    sys.eShot(st.x, fb.y - 60, Math.PI / 2, 300, {}); lauf(D, 0.6); const haelt = !S.eb.length, hp0 = st1.hp; sys.damage(st1, hp0 * 0.4, false); const tut = st1.hp < hp0, kills = S.kills; sys.kill(st1); ok('M feste Brocken halten Schüsse auf, der rissige nimmt Schaden und zählt nicht als Abschuss', haelt && tut && S.kills === kills); schluss();

    /* ---------- Als Angriff des Bosses ---------- */
    const kampf = function (hoch, x) {
      P.betreten(); Z.laden(Z.von('pr-wand1')); G.sonder = Z.von('pr-wand1').karte; G.start(6); D = G.dev(); S = D.S; V.H = hoch; P.zumBoss(S); const p = S.p, r = { waende: 0, fels: 0, platz: 999, fremd: 0, bereit: 999, treffer: 0 }; p.x = p.tx = x; p.y = p.ty = V.H - V.bot - 82; let alt = null, auf = false, eb = null; S.dropT = S.smallT = 1e9;
      const z = Q.zaehl(WER, function () { lauf(D, 62, function (S) {
        const b = wand(S), w = sys.wandOeffner()[0]; S.weapons.forEach(function (o) { o.trig = false; }); if (S.boss) S.boss.hp = S.boss.maxhp; p.stunT = p.flingT = p.ramT = p.ausT = 0; if (p.hull < S.st.hull * 0.6) p.hull = S.st.hull;
        if (!b || !b.da) return; if (b.felder) { if (b !== alt) r.fels++; alt = b; b.felder.forEach(function (f) { if (f.e && f.y > 60) sys.kill(f.e); p.tx = f.cx; }); return; }
        if (b !== alt) { r.waende++; auf = false; eb = S.eb.filter(function (q) { return !q.wand; }); r.platz = Math.min(r.platz, p.y - b.y0); alt = b; }
        S.eb.forEach(function (q) { if (!q.wand && eb.indexOf(q) < 0) r.fremd++; }); if (b.y < p.y) r.bereit = Math.min(r.bereit, w.ready || auf ? 999 : p.y - b.y);
        if (!auf && w.ready && sys.wandNah(b, w)) { w.trig = true; auf = true; } if (b.luecke) p.tx = b.luecke.x;
      }); });
      r.treffer = z.n; r.boss = S.boss && S.boss.type; schluss(); return r;
    };
    const boss = []; HOCH.forEach(function (h) { boss.push(kampf(h, 90)); boss.push(kampf(h, 260)); });
    ok('M im Bosskampf wechseln sich beide ab (' + kl(boss, 'waende') + ' Geschoss- und ' + kl(boss, 'fels') + ' Felswände in einer Minute); die Geschosse entstehen mindestens ' + kl(boss, 'platz').toFixed(0) + ' vor dem Schiff', boss.every(function (r) { return r.waende === 2 && r.fels >= 1 && r.boss === 'leviathan'; }) && kl(boss, 'platz') >= 200);
    ok('M solange seine Geschosswand fliegt, greift er nicht anders an, und die Schockwelle bringt jeden hindurch ' + JSON.stringify([gr(boss, 'fremd'), gr(boss, 'treffer')]), gr(boss, 'fremd') === 0 && gr(boss, 'treffer') === 0);

    /* ---------- Nur mit passender Waffe ---------- */
    SP.resetSave(); D = Q.start('wand:1', { hoch: 700 }); S = D.S; lauf(D, 3); const nie = !S.ter.length && !(S.banner && S.banner.warn) && !S.eb.length; lauf(D, 10); ok('M ohne eine Waffe, die sie öffnen kann, kommt sie nicht, und der Flug geht weiter', nie && S.over === 'win'); G.stop(); V.H = hv;
    const kann = function (id) { return Q.waffe(id, function (D, S, sys) { return sys.wandOeffner().length > 0; }); };
    ok('M Öffner sind nur aufgeladene Wellen: Schockwelle ja, einfache Stoßwelle und andere Ladewaffen nein', kann('stoss_lader') && !kann('stoss') && !kann('blase_lader') && !kann('laser'));
    const skill = function (text, s) { los(text, { hoch: 700, waffen: true }); let n = 0; const v0 = S.st.hull + S.maxShield; lauf(D, 30, function (S) { S.weapons.forEach(function (w) { w.trig = false; }); S.p.skill = s; S.p.skillT = 1; S.p.inv = 0; const b = wand(S); if (b && b.da) n++; }); const v = v0 - S.p.hull - S.p.shield; schluss(); return n > 0 && v < 0.5; };
    ok('M Schild und Phase kommen ohne Schaden durch beide Wände', skill('wand:1', 'schild') && skill('wand:1', 'phase') && skill('wand:2', 'schild') && skill('wand:2', 'phase'));

    /* ---------- Zeichnen, Probe ---------- */
    const rng = SP.rng; let griff = 0, bilder = 0;
    ['wand:1', 'wand:2'].forEach(function (text) {
      los(text, { hoch: 700, waffen: true });
      lauf(D, 16, function (S, z) { S.p.inv = 1; S.weapons.forEach(function (w) { w.trig = false; }); const b = wand(S), w = sys.wandOeffner()[0]; if (b && b.da && b.felder) b.felder.forEach(function (f) { if (f.e && f.y > 200) sys.kill(f.e); }); else if (b && b.da && w && sys.wandNah(b, w)) w.trig = true; if (Math.round(z * 60) % 15) return; SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); SP.rng = rng; bilder++; }); schluss();
    });
    ok('M Ansage, beide Wände und Lücken lassen sich zeichnen, ohne den Zufall des Spiels zu berühren', griff === 0 && bilder > 50);
    SP.resetSave(); SP.ui.show('szenarien'); const pr = SP.PROBEN.filter(function (s) { return s.id === 'pr-wand1'; })[0], ka = Z.von(ansagen).karte; P.betreten(); SP.ui.actions.prStart('pr-wand1'); S = G.S;
    ok('M die Probe im Prüfstand fliegt die Morgenstern mit ihren fünf Waffen und beiden Wänden', !!pr && !!S && S.shipId === 'morgenstern' && S.weapons.length === 5 && S.L.mech === 'wand:1,wand:2' && sys.wandOeffner().length === 1 && S.L.dmgMul === ka.dmgMul);
    const plan = S.L.terrain.filter(function (d) { return d.boss === undefined; }).map(function (d) { return d.stufe; }).join('');
    ok('M im Lauf wechseln sich die Wände ab (' + plan + '), am Ende wartet der Boss des Sondereinsatzes mit seinen Werten', plan === '1212' && S.L.boss === ka.boss && S.L.bossHp === ka.bossHp && S.L.bossDmg === ka.bossDmg && S.mechB.length === 2 && S.terQ.length === 4);
    if (G.S) G.stop(); SP.ui.show('menu'); P.verlassen(); ok('M die Probe steht in der Liste und startet beim Antippen', Q.liste(t, 'wand') === 1); SP.importSave(keep); SP.saveReadonly = ro; SP.devForce = df;
  });
})();
