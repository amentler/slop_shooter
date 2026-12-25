/* Selbsttest des Schleichflugs (js/game/schleichflug.js, js/ui/schleichflug.js): Wer ruhig fliegt, weckt niemanden, Hast und Rempler stören, ein Schuss
   weckt, Stille besänftigt, ganz ohne Waffe kommt man durch, und die Probe rührt den Spielstand nicht an. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function schleichflug(t) {
    const ok = t.ok, tap = t.tap, G = SP.game, sys = G.sys, K = SP.KOLOSS, V = SP.gfx.view, UI = SP.ui, P = SP.pruefstand, A = UI.actions, L0 = SP.SCHLEICH, keep = SP.exportSave(), ro = SP.saveReadonly, W = V.W;
    const waffen = function (l) { SP.save.slots = SP.save.slots.map(function (x, i) { return l[i] || null; }); };
    const start = function (l, L) { SP.resetSave(); waffen(l); G.schleich(L); return G.dev(); };
    const leer = function (l) { return start(l, Object.assign({}, L0, { herde: [] })); };
    const lauf = function (D, s, f) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { if (f) f(D.S); D.update(1 / 60); } };

    /* Vorsichtiger Durchflug: weicht Nadeln und Riesen aus, sieht aber nur bis weit voraus und fliegt ruhig (höchstens schritt je Ziel).
       Gemessen wird jeder Verlust, jede Unruhe und jedes gegnerische Geschoss. */
    const hin = function (S, weit, schritt) {
      const p = S.p; let x = 200, best = 1e9;
      for (let q = 24; q <= W - 24; q += 8) {
        let c = Math.abs(q - 200) * 0.05 + Math.abs(q - p.x) * 0.12;
        for (const b of S.ter) if (b.kind === 'nadel' && b.y < p.y + 60 && b.y + b.r > p.y - weit) { const d = Math.abs(q - b.x) - b.r - 16; if (d < 0) c += 60 - d * 3 + (b.y > p.y - 170 ? 200 : 0); }
        for (const e of S.enemies) if (e.art !== 'alte' && e.y < p.y + 80 && e.y + e.r > p.y - weit) { const d = Math.abs(q - e.x - e.vx * 1.2) - (e.art === 'zieher' ? 80 : 60) - 14; if (d < 0) c += 40 - d * 2 + (e.y > p.y - 220 ? 120 : 0); }
        if (c < best) { best = c; x = q; }
      }
      p.keyMode = false; p.tx = p.x + Math.max(-schritt, Math.min(schritt, x - p.x)); p.ty = V.H - V.bot - 90;
    };
    const flug = function (l, weit, hoch) {
      const D = start(l), S = D.S, r = { t: 0, koloss: 0, wach: 0, reiz: 0, win: false, voll: S.st.hull + S.maxShield, rest: 1 }; const alt = sys.hurt;
      if (hoch) V.H = hoch;
      lauf(D, 120, function (S) { if (S.over) return; hin(S, weit, 13); r.t = S.t; r.rest = Math.min(r.rest, (S.p.hull + S.p.shield) / r.voll); S.enemies.forEach(function (e) { if (e.wach) r.wach++; r.reiz = Math.max(r.reiz, e.reiz); }); if (S.eb.length || S.ebeams.length || S.efronts.length) r.koloss++; });
      r.win = S.over === 'win'; r.waffen = S.weapons.length; r.friede = S.schl.friede || 0; sys.hurt = alt; G.stop(); return r;
    };
    const zeig = function (r) { return r.t.toFixed(0) + ' s, Rest ' + r.rest.toFixed(2) + ', Unruhe ' + r.reiz.toFixed(2); };

    let D, S;
    const lw = K.sicht * 1.1, l1 = flug(['licht:1'], lw), l2 = flug(['licht:1'], lw, 600), l3 = flug([], 130), l4 = flug([], 130, 600);
    ok('Y mit Licht und ruhiger Hand in 50 bis 65 s hindurch, ohne jemanden zu wecken (' + zeig(l1) + ' / ' + zeig(l2) + ')', [l1, l2].every(function (r) { return r.win && r.t > 48 && r.t < 65 && r.rest > 0.6 && !r.wach && !r.koloss && r.friede === L0.friede; }));
    ok('Y ganz ohne Waffe und Licht geht es auch, nur langsamer (' + zeig(l3) + ' / ' + zeig(l4) + ')', l3.win && l4.win && l3.waffen === 0 && l3.t > l1.t && l3.t < 75);

    /* Hast und Rempler: Nur die eigene Bewegung entscheidet */
    const neben = function (l, tempo, s) { const D = leer(l), S = D.S, e = sys.kolossRein('schlaefer', 200, 300, 0, 0); let r = 0; S.p.x = S.p.tx = 200; S.p.y = S.p.ty = 395; lauf(D, s, function (S) { const p = S.p; p.keyMode = false; e.aus = 0; e.x = 200; p.tx = p.x + (Math.floor(S.t / 0.6) % 2 ? -1 : 1) * tempo * 0.1; p.ty = 395; r = Math.max(r, e.reiz); }); const w = e.wach; G.stop(); return [r, w]; };
    const h1 = neben(['licht:1'], 120, 4), h2 = neben(['licht:1'], 480, 1.2), h3 = neben([], 480, 1.2), h4 = neben([], 480, 6);
    ok('Y langsam neben einem Riesen stört nicht, Hast schon, im Dunkeln mehr, und lange genug weckt sie [' + [h1, h2, h3, h4].map(function (x) { return x[0].toFixed(2); }).join(' / ') + ']', h1[0] === 0 && h2[0] > 0.02 && h3[0] > h2[0] * 1.3 && !h2[1] && h4[1]);
    const druck = function (l) { const D = leer(l), S = D.S, e = sys.kolossRein('schlaefer', 200, 300, 0, 0); let n = 0, vor = 0, w = false; lauf(D, 12, function (S) { const p = S.p; e.aus = 0; e.x = 200; w = w || e.wach; if (w) return; if (e.reiz > vor + 0.2) n++; vor = e.reiz; p.keyMode = false; p.x = p.tx = 200; p.y = p.ty = 345; p.vx = p.vy = 0; }); G.stop(); return w ? n + 1 : 0; };   // die weckende Berührung zählt mit
    const d1 = druck(['licht:1']), d2 = druck([]);
    ok('Y Rempler wecken nach mehreren Berührungen, im Dunkeln früher (' + d1 + ' gegen ' + d2 + ')', d1 >= 3 && d2 >= 2 && d2 < d1);

    /* Finsternis: außerhalb des Ausschnitts fast nichts, Wache immer */
    D = leer(['licht:1']); S = D.S; const f0 = S.schl.weite; lauf(D, 2); const f1a = S.schl.weite, mk = SP.gfx.dunkelheit.maske().getContext('2d'), px = function (x, y) { return mk.getImageData(x, y, 1, 1).data[3] / 255; };
    const zu = sys.kolossRein('schlaefer', 80, 80, 0, 0); let hellste = 0; for (let i = 0; i < 200; i++) hellste = Math.max(hellste, SP.gfx.dunkelheit.sichtbar(S, zu, i * 0.05)); zu.wut = 1; const wachH = SP.gfx.dunkelheit.sichtbar(S, zu, 0); G.stop();
    ok('Y Licht öffnet einen Ausschnitt, kleiner als das Feld; außerhalb ist es dunkel, Wache leuchten trotzdem', f0 === K.hof && f1a > K.sicht * 0.95 && K.sicht < W * 0.45 && px(128, 128) < 0.02 && px(2, 2) > 0.98 && K.dunkel > 0.95 && hellste < 0.2 && wachH === 1);

    /* Friedlich lohnt sich mindestens so sehr wie Schießen */
    let mz = 0, ab = 0; L0.herde.forEach(function (q) { if (q[1] === 'beute') mz += q[3] * L0.muenze; else if (K.arten[q[1]]) ab += K.arten[q[1]].credits * L0.creditMul; });
    ok('Y friedlich bringt mehr als alle Abschüsse (' + Math.round(L0.friede) + ' gegen ' + Math.round(ab) + ', Münzen ' + mz + ')', L0.friede > ab && mz + L0.friede > 20000 && mz + ab < 46512);
    /* Ein Treffer weckt, Lärm auch, Stille besänftigt; ausgeschaltete Waffen zählen wie ausgebaute */
    D = leer(['kanone:1']); S = D.S; let e = sys.kolossRein('schlaefer', 200, 160, 0, 0); S.p.x = S.p.tx = 200; S.p.y = S.p.ty = V.H - 160;
    const f1 = !e.wach; lauf(D, 1.6); const f2 = e.wach && S.pb.length > 0; let ang = 0; lauf(D, 4, function (S) { S.p.hull = S.st.hull; ang = Math.max(ang, S.eb.length); });
    G.toggleWeapon(0); lauf(D, 12, function (S) { S.p.hull = S.st.hull; }); const f3 = !e.wach && e.reiz < 0.05 && e.hp < e.maxhp;
    ok('Y ein Treffer weckt einen Koloss, er greift an, und nach dem Ausschalten der Waffen beruhigt er sich', f1 && f2 && ang > 5 && f3);
    e.dead = true; const z = sys.kolossRein('zieher', 60, 120, 0, 0), y = sys.kolossRein('schleier', 260, 200, 0, 0); sys.damage(z, 1, false); ok('Y ein Erwachter schreckt seinen Nachbarn auf', z.wach && y.reiz > 0.3); G.stop();
    const rempel = function (l) { const D = leer(l), S = D.S, e = sys.kolossRein('schlaefer', 200, 300, 0, 0); S.p.hull = S.st.hull; const v = S.p.hull + S.p.shield; S.p.x = 200; S.p.y = 345; lauf(D, 1, function (S) { const p = S.p; p.keyMode = false; p.x = p.tx = 200; p.y = p.ty = 345; p.vx = p.vy = 0; }); const r = [e.reiz, S.p.hull + S.p.shield === v, e.wach]; G.stop(); return r; };
    const r1 = rempel([]), r2 = rempel(['licht:1']); ok('Y ein einzelner Rempler beunruhigt nur und schadet nicht, mit Licht weniger (' + r1[0].toFixed(2) + ' gegen ' + r2[0].toFixed(2) + ')', r1[0] > 0.1 && r1[1] && !r1[2] && r2[0] > 0.02 && r2[0] < r1[0] && r2[1] && !r2[2]);

    /* Wingmen, aufladende Waffen, Skills */
    D = leer(['licht:1']); S = D.S; S.wings = [{ x: 180, y: 600 }, { x: 220, y: 600 }]; lauf(D, 2); const w1 = !S.pb.length; G.stop();
    D = leer(['kanone:1']); S = D.S; S.wings = [{ x: 180, y: 600 }]; lauf(D, 1); const w2 = S.pb.some(function (b) { return b.dmg && b.vy === -560; }); G.stop();
    ok('Y Wingmen schweigen mit dem Schiff und schießen mit ihm', w1 && w2);
    SP.resetSave(); waffen([]); G.start(0); const st = G.S.weapons.length; G.stop(); ok('Y außerhalb des Schleichflugs feuert ein leeres Schiff weiter die Startwaffe', st === 1);

    /* Ausweichen: jede Gestalt weicht dem Licht, keine dem dunklen Schiff */
    const weicht = function (l, art) { const D = leer(l), S = D.S, e = sys.kolossRein(art, 200, 260, 0, 0); S.p.x = S.p.tx = 215; S.p.y = S.p.ty = 350; lauf(D, 1.2); const d = Math.abs(e.x - 200); G.stop(); return d; };
    const wd = ['schlaefer', 'zieher', 'schleier'].map(function (a) { return [weicht(['licht:1'], a), weicht([], a)]; }); ok('Y jede Gestalt weicht dem Licht träge und nur ihm [' + wd.map(function (q) { return q[0].toFixed(0); }).join(' / ') + ']', wd.every(function (q) { return q[0] > 10 && q[0] <= K.weit && q[1] < 1; }));

    /* Hinweis nach zwei Niederlagen */
    const wrack = function (n) { G.schleichFehl(n); const D = start([]); lauf(D, 5); const w = D.S.ter.some(function (b) { return b.kind === 'wrack'; }); G.stop(); return w; };
    ok('Y das Wrack mit der Lampe erscheint erst nach zwei Niederlagen', !wrack(0) && !wrack(1) && wrack(2)); G.schleichFehl(0);

    /* Zeichnen: alle Zustände ohne Fehler, ohne Zufall des Spiels */
    D = leer(['licht:1']); S = D.S; const rng = SP.rng; let griff = 0;
    ['schlaefer', 'zieher', 'schleier', 'alte'].forEach(function (a, i) { const e = sys.kolossRein(a, 80 + 70 * i, 100 + 90 * i, 0, 0); e.wut = i / 3; e.reiz = i / 3; if (i) e.tell = { t: 0.2, T: 0.5, fn: function () {} }; });
    S.ter.push({ kind: 'nadel', x: 60, y: 300, r: 30, v: 1, frei: true }, { kind: 'glimmer', x: 90, y: 90, t: 0, frei: true }, { kind: 'wrack', x: 100, y: 400, t: 1, frei: true });
    SP.rng = function () { griff++; return 0.5; }; SP.gfx.render(); S.schl.fin = 1; SP.gfx.render(); SP.rng = rng; ok('Y alle Zustände lassen sich zeichnen, ohne den Zufall des Spiels zu berühren', griff === 0); G.stop();

    /* Probe: eigenes Schiff, Rückweg, unveränderter Spielstand */
    const KEY = SP.META.saveKey, kept = localStorage.getItem(KEY); SP.saveReadonly = false; SP.resetSave(); SP.save.dev = true; SP.save.tipps.an = false /* die Führung vermerkt sich im Stand */; SP.save.credits = 4321; SP.invAdd('licht', 1, 1); SP.invAdd('kanone', 1, 1); waffen(['kanone:1']); SP.persist();
    const echt = SP.save, stand = SP.exportSave(), disk = localStorage.getItem(KEY), heil = function () { return SP.save === echt && !P.an() && SP.exportSave() === stand && localStorage.getItem(KEY) === disk; };
    UI.show('szenarien'); const p1 = tap('.sz [data-act="sfStart"]') && G.S && G.S.L === L0 && P.an() && G.S.weapons.length === 1 && G.S.weapons[0].id === 'kanone' && G.S.stages === 1 && G.S.over === null;
    const vorher = SP.bericht.alle().length;
    G.S.credits = 999; G.S.p.shield = 0; G.S.p.hull = 1; sys.hurt(99, null, 0, 1); lauf(G.dev(), 3); const D9 = SP.flugblatt.ausFlug(G.S.letzter), t9 = D9 && SP.flugblatt.text(D9), b9 = !!document.querySelector('#overlay [data-act="sfKopie"]') && !!t9 && t9.indexOf('Trial Sleeping Giants') > 0 && SP.flugblatt.lesen(t9).length === 1 && SP.bericht.alle().length === vorher; const p2 = tap('#overlay [data-act="sfWerkstatt"]') && UI.view() === 'werkstatt' && heil() && !document.getElementById('sf-zurueck').hidden && G.schleichFehl() === 1;
    waffen(['licht:1']); const p3 = tap('#sf-zurueck') && G.S && G.S.weapons.length === 1 && G.S.weapons[0].id === 'licht'; G.S.over = 'win'; G.S.overT = 0.05; lauf(G.dev(), 1);
    const p4 = tap('#overlay [data-act="quit"]') && UI.view() === 'szenarien' && document.getElementById('sf-zurueck').hidden; UI.show('menu'); waffen(['kanone:1']);
    ok('Y der Flugbericht lässt sich danach kopieren, zählt aber nicht zu den Versuchen einer Mission', b9);
    ok('Y Probe: eigenes Schiff, ein Tipp in die Werkstatt, einer zurück, Umrüsten wirkt', p1 && p2 && p3 && p4); ok('Y danach ist der Spielstand unverändert: keine Einnahmen, kein Abschluss', heil());
    ok('Y als Mission einhängbar: Prämie, Erstbonus, Welt und Stärke liegen vor; Licht gibt es von Anfang an zu kaufen', L0.reward > 0 && L0.first > 0 && !!SP.WELTEN[L0.id] && SP.MODULES.licht.unlock === 0 && SP.MODULES.licht.price <= 1000);
    G.schleichFehl(0); if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); SP.importSave(keep); SP.saveReadonly = ro; UI.show('menu');
  });
})();
