/* Selbsttest des Prüfstands (?selftest=1): Trennung vom Spielstand in jedem Ausgang, gültige Zusammenstellungen, jede Etappe und jeder
   Endgegner startbar, Vermerk im Bericht. Ablagen liegen im Selbsttest nur im Arbeitsspeicher. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, G = SP.game, UI = SP.ui, P = SP.pruefstand, A = UI.actions, keep = SP.exportSave(), ro = SP.saveReadonly, KEY = SP.META.saveKey, kept = localStorage.getItem(KEY), LV = SP.LEVELS;
    const q = function (s) { return document.querySelector(s); }, laufe = function (s) { for (let i = 0; i < s * 60 && G.S && !G.S.ended; i++) G.dev().update(1 / 60); };
    const waehle = function (was, v) { const e = q('[data-ps="' + was + '"]'); if (!e) return false; e.value = v; e.dispatchEvent(new Event('change', { bubbles: true })); return true; };

    SP.saveReadonly = false; SP.resetSave(); SP.save.credits = 777; SP.save.dev = false; SP.persist();
    UI.show('pruefstand'); ok('P ohne Entwicklermodus gibt es keinen Prüfstand', !P.an() && UI.view() === 'spielstand');
    SP.save.dev = true; SP.persist(); const echt = SP.save, stand = SP.exportSave(), disk = localStorage.getItem(KEY);
    const heil = function () { return SP.save === echt && !SP.saveReadonly && !P.an() && SP.exportSave() === stand && localStorage.getItem(KEY) === disk; };

    UI.show('pruefstand'); const a1 = P.an() && SP.saveReadonly && SP.save !== echt && P.jetzt().schiff === 'vanguard' && !!q('.ps');
    A.psSchnell('voll'); let c = P.jetzt(); const st = SP.shipStats(c.schiff);
    const a2 = c.waffen.filter(Boolean).length === SP.SHIPS.vanguard.slots && SP.shipLoadout(st).every(function (w) { return w.lvl === SP.WEAPON_MAX_LVL && w.upRate === SP.WUP_MAX && w.cut > 0; }) && c.punkte[0] === SP.attrMax('vanguard', 'hull') * SP.ATTR_PTS;
    A.psSchnell('leer'); c = P.jetzt(); const a3 = c.waffen.filter(Boolean).join() === SP.START_GEAR.join() && c.punkte.every(function (n) { return n === 0; }) && !c.kuehler.some(Boolean);
    ok('P Schnellwahl füllt und leert das Schiff', a1 && a2 && a3);
    const alle = Object.keys(SP.SHIPS).every(function (id) { return ['leer', 'mittel', 'voll'].every(function (x) {
      P.setze(P.schnell(P.norm({ schiff: id }), x)); const z = P.jetzt(), s = SP.save;
      return s.ship === id && s.slots.every(function (k, i) { return (k || null) === z.waffen[i]; }) && SP.EQ_KINDS.every(function (k) { return s.ships[id].fit[k].join() === z.geraete[k].join(); }) &&
        SP.wcoolOf(id).join() === z.kuehler.join() && (x === 'leer' || z.waffen.filter(Boolean).length >= SP.SHIPS[id].slots);
    }); });
    ok('P jedes Schiff trägt in jeder Schnellwahl genau die gezeigte Zusammenstellung', alle);

    /* Oberfläche: tippen und auswählen */
    P.setze(P.norm({ schiff: 'vanguard', waffen: ['blase:1'] })); UI.render();
    const w1 = waehle('schiff', 'phantom') && P.jetzt().schiff === 'phantom' && P.jetzt().waffen[0] === 'blase:1';
    const w2 = tap('[data-act="psPlatz"][data-arg="1"]') && tap('[data-act="psWaffe"][data-arg="laser"]') && waehle('lvl:1', 7) && waehle('rate:1', 4) && waehle('crit:1', 2) && waehle('kuehl:1', 3) && P.jetzt().waffen[1] === SP.key('laser', 7, 4, 2) && P.jetzt().kuehler[1] === 3;
    const i = q('#ps-such'); i.value = 'scatter o'; i.dispatchEvent(new Event('input', { bubbles: true })); const w3 = !!q('#ps-liste [data-arg="blase_streu"]') && !q('#ps-liste [data-arg="laser"]');
    const w4 = waehle('attr:0', 2) && P.jetzt().punkte[0] === 6 && waehle('m', SP.missionIdx('traeger')) && waehle('ziel', '1:1') && P.jetzt().e === 1 && P.jetzt().boss === true;
    ok('P Schiff, Waffe mit Stufe, Feuerrate, Krit und Kühler, Suche, Ausbau und Ziel lassen sich antippen', w1 && w2 && w3 && w4);
    const txt = P.text(), k = JSON.stringify(P.jetzt());
    A.psSchnell('leer'); q('#ps-text').value = 'Schau mal: ' + txt + ' Gruß'; A.psText();
    ok('P Zusammenstellung geht als Text hin und zurück, Unfug wird abgelehnt', JSON.stringify(P.jetzt()) === k && P.ausText('{"v":4}') === null && P.ausText('{nix') === null && P.norm({ schiff: '__proto__', waffen: 'x', geraete: [1], punkte: [1e9, -4], m: 99, e: 7 }).schiff === 'vanguard');

    /* Flug mit Beute und Sieg, Niederlage, Abbruch, Neuladen */
    SP.bericht.loeschen(); P.setze(Object.assign(P.jetzt(), { m: 1, e: 0, boss: false })); A.psStart(); let S = G.S;
    const b0 = S.idx === 1 && S.stage === 0 && S.shipId === 'phantom' && S.weapons.length === 2 && !!S.ber;
    S.credits = 5000; G.sys.applyPickup && G.sys.applyPickup('hull'); S.p.inv = 1e9; laufe(12); const mitten = localStorage.getItem(KEY) === disk;
    S.over = 'win'; S.overT = 0.05; laufe(1); const b1 = !!q('#overlay [data-act="psWeiter"]') && SP.runLive() >= 0; A.psWeiter(); const b2 = G.S.stage === 1 && SP.save.credits === 0 && SP.runLive() < 0;
    S = G.S; S.t = 9; S.p.shield = 0; S.p.hull = 1; S.p.inv = 0; G.sys.hurt(99, null, 0, 1); laufe(4); const b3 = !!q('#overlay .lose [data-act="quit"]'); A.quit();
    const b4 = UI.view() === 'pruefstand' && P.an() && !G.S, l = SP.bericht.alle(), b5 = l.length === 2 && l.every(function (v) { return v.pruefstand === 1 && !('geld' in v); }) && l[0].aus === 'etappe' && l[1].aus === 'verloren';
    UI.show('menu');
    ok('P Sieg, nächste Etappe und Niederlage: Beute und Fortschritt bleiben draußen, der Bericht vermerkt den Prüfstand', b0 && b1 && b2 && b3 && b4 && b5 && heil());
    ok('P mitten im Flug steht im Speicher des Browsers der unveränderte Spielstand (Absturz, Neuladen)', mitten);
    UI.show('pruefstand'); A.psStart(); SP.save.volFx = 0; laufe(2); UI.show('kampagne'); const e1 = SP.save === echt && echt.volFx === 0 && JSON.parse(localStorage.getItem(KEY)).volFx === 0 && !G.S; echt.volFx = 2; SP.persist();
    SP.act.setHand('links'); UI.show('pruefstand'); UI.show('kampagne'); const e2 = echt.hand === 'links'; echt.hand = 'rechts'; SP.persist();
    const z = P.norm({ schiff: 'vanguard', waffen: ['blase_streu:2:4:1:1'] }).waffen[0] === 'blase_streu:2:4:1:1';
    UI.show('pruefstand'); P.setze(P.schnell(P.norm({ schiff: 'phantom' }), 'mittel')); UI.render(); const x = SP.shipStats('phantom'), b = SP.energieBilanz(x, SP.shipLoadout(x)), em = q('.ps-strom .hz.energy');
    ok('P Energieanzeige rechnet wie die Werkstatt', !!em === (b.leerNach !== Infinity) && q('.ps-strom').textContent.indexOf(UI.h.num(b.hoechst, 1)) >= 0); UI.show('kampagne');
    ok('P Selbst gewählte Knopfseite und gestellte Feuerrate überstehen den Prüfstand', e2 && z);
    ok('P Verlassen mitten im Flug beendet ihn; geänderte Einstellungen gelten weiter, sonst nichts', e1 && heil());
    UI.show('pruefstand'); const r1 = P.jetzt().schiff === 'phantom' && P.letzte().length === 1; for (let n = 0; n < 12; n++) { P.setze(P.norm({ schiff: 'vanguard', punkte: [n] })); P.merken(); }
    A.psMeins(); ok('P letzte Zusammenstellungen bleiben gespeichert und gedeckelt, das eigene Schiff lässt sich übernehmen', r1 && P.letzte().length === P.ALT && P.jetzt().schiff === echt.ship && P.jetzt().waffen[0] === echt.slots[0]);

    /* jede Etappe startet, jeder Endgegner kommt sofort */
    const bad = [];
    LV.forEach(function (L, m) { const n = SP.stagesOf(L).length; for (let e = 0; e < n; e++) {
      P.setze(P.norm({ schiff: 'phantom', waffen: ['blase:1'], m: m, e: e })); A.psStart(); if (G.S.idx !== m || G.S.stage !== e || !G.S.queue.length && (L.waves || []).length + (L.stages || []).length) bad.push('M' + (m + 1) + '.' + (e + 1)); G.stop();
      P.setze(P.norm({ schiff: 'phantom', waffen: ['blase:1'], m: m, e: e, boss: true })); A.psStart(); laufe(0.5); const z = G.S.boss || G.S.guard; if (L.boss && (L.waves || []).length + (L.stages || []).length) if (!z || (e === n - 1) !== !!z.boss) bad.push('Boss M' + (m + 1) + '.' + (e + 1)); G.stop();
    } });
    ok('P jede Etappe jeder Mission und jeder Endgegner lassen sich direkt starten' + (bad.length ? ': ' + bad.join(', ') : ''), !bad.length);
    UI.show('menu'); ok('P danach ist der Spielstand unverändert', heil());
    SP.bericht.loeschen(); for (let n = 0; n < 15; n++) SP.bericht.neu({ t: n, pruefstand: 1 }); SP.bericht.neu({ t: 99 });
    ok('P Prüfstandflüge verdrängen keine echten Versuche', SP.bericht.alle().length === SP.bericht.MAX_P + 1); SP.bericht.loeschen();

    SP.saveReadonly = ro; if (kept === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, kept); q('#overlay').className = ''; q('#overlay').innerHTML = ''; SP.importSave(keep); SP.syncDev(); UI.show('menu');
  });
})();
