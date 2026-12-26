/* Selbsttest des Schießstands (?selftest=1, aufgerufen aus main.js): Abschottung vom Spielstand und vom Flug, sicheres
   Schließen, was angeboten wird, und die Wege „Details" und „Mehr" der Werkstatt-Blätter. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, G = SP.game, X = SP.range, Z = SP.ui.range, V = SP.gfx.view, s = SP.save, keep = SP.exportSave(), rng = SP.rng;
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return [].slice.call(document.querySelectorAll(x)); };
    const run = function (sec) { for (let i = 0; i < sec * 60 && X.active(); i++) X.step(1 / 60); };
    s.inv = { 'blase:1': 1, 'laser:1': 1, 'blase_kanone:1': 2, 'blase_streu:2': 1 }; s.slots = s.slots.map(function () { return null; }); s.slots[0] = 'blase:1'; s.recipes = { rail: 1 }; s.offer = []; s.credits = 5000; s.completed = { 0: 1, 1: 1 }; SP.fixSlots();
    SP.ui.show('werkstatt'); SP.ui.wsTab('lager'); SP.offer();

    const before = SP.exportSave(), view = [V.H, V.bot, V.scale].join(), fxq = SP.fx.q;
    let hits = 0, clean = true;
    Z.show(null);
    ok('S Schießstand: öffnet mit dem ganzen Schiff, ohne einen Flug zu beginnen', Z.open() && X.active() && !G.S && X.state().weapons.length === SP.shipLoadout(SP.shipStats(s.ship)).length);
    ['blase', 'blase_streu', 'laser', 'blase_kanone', 'blase_lader', 'rail', 'explosiv', 'blase_flamme_kanone', 'blase_welle_drohne', 'frostkugel', 'flammenwerfer', 'lichtbogen', 'stoss_licht'].forEach(function (id) {
      X.setWeapon(id + ':1');
      X.TARGETS.forEach(function (z) {
        X.setTarget(z); X.state().weapons.forEach(function (w) { if (w.charge) w.trig = true; });
        const hp = X.state().enemies.reduce(function (a, e) { return a + e.hp; }, 0); run(2);
        const S = X.state(); if (S.enemies.reduce(function (a, e) { return a + e.hp; }, 0) < hp) hits++;
        clean = clean && !S.eb.length && !S.pickups.length && !S.coins.length && !G.S && SP.rng === rng && [V.H, V.bot, V.scale].join() === view;
      });
    });
    ok('S Probeschießen trifft die Ziele, Gegner feuern nicht, nichts fällt; Zustand, Zufall und Spielfeld des Flugs bleiben unberührt', clean && hits >= 20, hits);
    ok('S Probeschießen ändert den Spielstand nicht', SP.exportSave() === before);
    X.setWeapon('blase_lader:1'); run(6);
    const w = X.state().weapons[0], r0 = w.ready; X.press(0); X.step(1 / 60);
    ok('S Superwaffe lädt und wartet auf den Finger, der Knopf löst sie aus', r0 && w.charge && (!w.ready || w.burstT > 0 || w.salvoN > 0));

    const names = Z.list.map(function (o) { return SP.parseKey(o.k).id; });
    ok('S Angeboten werden nur eigene, entdeckte und käufliche Waffen', names.indexOf('rail') >= 0 && names.indexOf('laser') >= 0 && names.every(function (id) { return !SP.MODULES[id].from && !SP.recipeOf(id) || SP.knows(id) || Object.keys(s.inv).some(function (k) { return SP.parseKey(k).id === id; }); }));
    tap('.rg-t[data-arg="rail:1"]');
    ok('S Bekanntes Rezept: vor dem Bauen testen, Hauptknopf baut', X.info().weapon === 'rail:1' && all('#rg-act .btn.pri').length === 1 && !!q('#rg-act [data-act="rangeMake"]') && SP.exportSave() === before);

    /* Mittendrin weg */
    SP.ui.show('menu'); const a = !Z.open() && !X.active() && SP.fx.q === fxq;
    SP.ui.show('werkstatt'); Z.show('laser:1'); X.step(0.1); G.start(0);
    const b = !X.active() && !!G.S && !G.S.test && G.S.p.y !== undefined && Z.show('laser:1') === false; SP.ui.show('werkstatt'); if (G.S) G.stop();
    ok('S Seitenwechsel und Missionsstart mitten im Probeschießen beenden es sauber', a && b && !G.S && !X.active());

    /* Blätter */
    SP.ui.show('werkstatt'); SP.ui.wsTab('lager'); tap('.p-lager .tile[data-arg="blase_streu:2"]');
    const vis = function (x) { const e = q(x); return !!e && e.getClientRects().length > 0; };
    const c0 = !vis('#ws-detail .d-only') && !vis('#ws-detail [data-act="sellW"]') && vis('#ws-detail .peek') && all('#ws-detail .btn.pri').length === 1;
    tap('#ws-detail [data-act="sheetD"]'); tap('#ws-detail [data-act="sheetM"]');
    const c1 = vis('#ws-detail .d-only') && ['sellW', 'split'].every(function (x) { return vis('#ws-detail [data-act="' + x + '"]'); }) && ['raiseW', 'upAdd', 'combine', 'equipW'].every(function (x) { return vis('#ws-detail [data-act="' + x + '"]'); });
    tap('.p-lager .tile[data-arg="laser:1"]');
    ok('S Waffenblatt: Beschreibung erst nach „Details", Seltenes erst nach „Mehr", andere Waffe klappt beides zu', c0 && c1 && !vis('#ws-detail .d-only'));
    /* Kühler: ohne „Mehr" neben Stufe, Feuerrate und Krit; Vorschau am Balken; keine Zahlenwerte im Blatt */
    s.inv = { 'laser:1': 1, 'blase_kanone:1': 1 }; s.slots = s.slots.map(function () { return null; }); s.slots[0] = 'laser:1'; s.credits = 90000; SP.fixSlots(); SP.ui.ws.select(null); SP.ui.show('menu'); SP.ui.show('werkstatt'); SP.ui.wsTab('lager');
    const kuehl = function () { return SP.wcoolOf(s.ship)[0]; }, alt = kuehl(), breite = function () { return parseFloat(q('#ws-detail .w-top .wb-r.hitze b').style.width); };
    tap('.dock-bay .sock[data-arg="0"]'); const nodes = all('#ws-detail .nodes .node').length === 4, KN = '#ws-detail .node:nth-child(3)', kn = q(KN), zu = !q('#ws-detail .m-only') && !q('#ws-detail .s-foot') && vis('#ws-detail .raus') && vis(KN);
    const h0 = breite(); kn.dispatchEvent(new Event('pointerover', { bubbles: true })); const h1 = breite(); kn.dispatchEvent(new Event('pointerout', { bubbles: true })); const h2 = breite();
    kn.click(); const k1 = kuehl() > alt && !!q(KN), h3 = breite(); q(KN).click();
    ok('S Kühler steht mit einem Tipp neben den übrigen Aufrüstungen, die Vorschau senkt den Hitzebalken, der Kauf auch', nodes && zu && h1 < h0 && Math.abs(h2 - h0) < 0.1 && k1 && h3 < h0 && kuehl() === alt + 2);
    ok('S Waffenblatt am Schiff ohne Schaden, DPS und Geschosszahl; ist die Fassung leer, lässt sich der Kühler ausbauen', !/DPS|Damage\/s|projectiles|Heat \d|\d\/s/.test(q('#ws-detail').textContent) && tap('#ws-detail .raus') && (SP.ui.ws.select(null), SP.ui.render(), true) && tap('.dock-bay .sock[data-arg="0"]') && vis('#ws-detail [data-act="gearOut"]'));
    tap('.p-lager .tile[data-arg="blase_kanone:1"]'); ok('S Waffe im Lager: der Kühler sagt, dass sie erst eingebaut sein muss', /install first/.test(q(KN).textContent) && q(KN).disabled);
    /* Verschmelzen und Halle */
    s.inv = { "laser:1": 1, "gewehr:1": 1, "blase_streu:1": 2 }; s.slots = s.slots.map(function () { return null; }); s.slots[0] = "laser:1"; s.recipes = {}; SP.fixSlots(); SP.ui.show("werkstatt");
    const F = SP.ui.halle, ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    SP.ui.run(function () { SP.ui.bench.quick("laser:1", "gewehr:1", 0); });
    const d0 = SP.invCount("rail:1") === 1 && s.slots[0] === "rail:1" && all(".fit.fresh.gross").length === 1, stand = SP.exportSave(), d1 = ruhig || (F.busy() && !!q("#fusion.fresh"));
    if (q("#fusion")) q("#fusion").click();
    ok("S Verschmelzen: das Ergebnis ist schon gebaut und eingebaut, Antippen überspringt das Bild und ändert nichts", d0 && d1 && !F.busy() && !q("#fusion") && all(".fit.gross").length === 1 && SP.exportSave() === stand);
    F.fusion({ parts: ["laser:1", "gewehr:1"], key: "rail:1" }); SP.ui.show("menu"); const e0 = !F.busy();
    SP.ui.show("werkstatt"); F.fusion({ parts: ["laser:1", "gewehr:1"], key: "rail:1" }); G.start(0); const e1 = !F.busy() && !!G.S, l = SP.gfx.leucht.leinwand();
    G.stop(); SP.ui.show("werkstatt");
    ok("S Seitenwechsel und Missionsstart beenden das Verschmelzen, die Leuchtschicht liegt wieder über dem Spielfeld", e0 && e1 && (!l || l.previousElementSibling === document.getElementById("cv")));
    SP.ui.wsTab("lager"); tap('.p-lager .tile[data-arg="blase_streu:1"]'); tap('#ws-detail [data-act="equipW"]');
    const neu = all(".dock-bay .sock.rein").length; SP.ui.render();
    ok("S Einbauen rastet sichtbar ein, genau an der neuen Waffe", neu === 1);
    Z.close(); SP.importSave(keep); SP.ui.show('menu');
  });
})();
