/* Selbsttest „Drosseln" (?selftest=1): Feuerrate stellen, Besitz und Spielstände, Hitzewarnung, Vorwarnung am Ausbauknopf,
   Seiten der Knöpfe im Flug. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, tap = t.tap, act = SP.act, UI = SP.ui, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const setz = function (inv, slots, ship) {
      SP.resetSave(); const s = SP.save; if (ship && !s.ships[ship]) SP.newShip(ship); if (ship) s.ship = ship;
      s.inv = inv; s.slots = s.slots.map(function (x, i) { return slots[i] || null; }); s.credits = 1e6; SP.fixSlots(); UI.ws.select(null); return s;
    };
    const V = 'streu:2:4:1', Z = 'streu:2:4:1:1', b = function (k) { return SP.buildWeapon(k, SP.shipStats('vanguard')); };
    /* Modell */
    let s = setz({ 'streu:2:4:1': 2, 'blase:1': 1 }, [V]);
    const w0 = SP.sellValue(V), r = act.setRate(V, 1, 0), g = b(Z), e = b('streu:2:1:1');
    ok('R Drosseln kostet nichts, trifft nur das gemeinte Exemplar und lässt Besitz und Wert', r.ok && r.key === Z && s.slots[0] === Z && s.inv[Z] === 1 && s.inv[V] === 1 && s.credits === 1e6 && s.ups.rate === 0 && SP.sellValue(Z) === w0);
    ok('R Schuss, Schaden und Hitze folgen der gestellten Stufe', near(g.rate, e.rate) && near(g.heat, e.heat) && near(g.dps, e.dps) && g.upRate === 1 && b(V).heat > g.heat);
    ok('R Zurück geht ebenso, höher als eingebaut nicht', !act.setRate(Z, 5, 0).ok && !act.setRate(Z, -1, 0).ok && !act.setRate('blase:1', 0, -1).ok && act.setRate(Z, 4, 0).key === V && s.inv[V] === 2 && !s.inv[Z]);
    act.setRate(V, 0, 0); const n0 = 'streu:2:4:1:0'; s.ups.rate = 1;
    const up = SP.applyUp(n0, 'rate', 0), run = SP.raise(up, 0), ab = SP.removeUp(run, 'rate', 0);
    ok('R Ausbau und Stufe behalten die Stellung', up === 'streu:2:5:1:1' && run === 'streu:3:5:1:1' && ab === 'streu:3:4:1:1' && s.slots[0] === ab && s.ups.rate === 1);
    const alt = s.ups.rate; SP.split(ab);
    ok('R Teilen, Fusion und Verkauf geben alle eingebauten Upgrades zurück', s.ups.rate === alt + 4 && s.inv['streu:2'] === 2);
    /* Spielstände */
    s = setz({ 'streu:2:4:1': 1, 'streu:2:4:1:1': 2, 'blase:1': 1 }, [Z, V]);
    const x = SP.exportSave(), im = SP.importSave(x) && SP.save.inv[Z] === 2 && SP.save.inv[V] === 1 && SP.save.slots[0] === Z;
    SP.save.inv = { 'streu:2:3:1:9': 1, 'streu:2:3:1:x': 1, 'blase:1': 1 }; SP.save.slots[0] = 'streu:2:3:1:9';
    const kaputt = SP.importSave(SP.exportSave()) && SP.save.inv['streu:2:3:1'] >= 1 && Object.keys(SP.save.inv).reduce(function (n, k) { return n + SP.save.inv[k]; }, 0) === 3;
    ok('R Spielstand hält die Stellung; unsinnige Stellungen verlieren keine Waffe', im && kaputt);
    /* Warnung: Werte des Auftraggebers (Phantom, Attribute 6, Waffenkühler 4) über die Formel, nicht über feste Sekunden */
    ok('R Stufen der Hitzewarnung: keine, gelb über 20 s, rot bis 20 s', SP.heatStufe(Infinity) === 0 && SP.heatStufe(20.1) === 1 && SP.heatStufe(20) === 2 && SP.heatStufe(7.6) === 2);
    const st = { cool: 100 }, h = function (gen) { return SP.heatStufe(SP.heatInfo([{ on: true, heat: gen }], st).secs); };
    ok('R Warnstufe aus Hitze gegen Kühlung', h(100) === 0 && h(104) === 1 && h(106) === 2);
    /* Bedienung: heiße Waffe am Schiff, kein „mehr" */
    s = setz({ 'streu:3:10:0': 1, 'blase:1': 1 }, ['streu:3:10:0']); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager');
    const zeile = function () { const el = q('.dock-stats .hz.heat'); return el ? el.textContent + (el.classList.contains('rot') ? ' rot' : '') : ''; };
    const secs = function () { return SP.heatInfo(SP.shipLoadout(SP.shipStats(s.ship)), SP.shipStats(s.ship)).secs; };
    const z0 = zeile(), stufe0 = SP.heatStufe(secs()), passt = function () { const n = SP.heatStufe(secs()), z = zeile(); return n ? /\d+ s/.test(z) && /rot$/.test(z) === (n > 1) && z.indexOf(n > 1 ? '!!' : '!') >= 0 : z === ''; };
    let gut = stufe0 > 0 && passt(), i = 10; tap('.dock-bay .sock[data-arg="0"]');
    while (i > 0 && gut) { gut = tap('.drossel button:first-child') && passt(); i--; }
    const unten = q('.drossel button:first-child').disabled && s.slots[0] === 'streu:3:10:0:0', z1 = zeile();
    ok('R Regler im Waffenblatt: bis 0 und die Hitzewarnung folgt jedem Schritt', gut && unten && z1 !== z0);
    const run0 = s.run, k = q('.drossel button:last-child').getBoundingClientRect();
    ok('R Regler: Knöpfe mindestens 44 px', k.width >= 44 && k.height >= 42);
    const offen = SP.shopOpen; SP.shopOpen = function () { return false; }; UI.render(); const zu = tap('.drossel button:last-child') && s.slots[0] === 'streu:3:10:0:1'; SP.shopOpen = offen;
    ok('R Drosseln geht auch, wenn der Händler zu ist (Station)', zu && s.run === run0);
    /* Vorwarnung: die Stufe suchen, deren Ausbau die Warnung verschlechtert */
    let treffer = 0, falsch = 0;
    for (let n = 0; n < 10; n++) {
      s = setz({ 'blase:1': 1 }, []); const key = SP.key('streu', 3, n, 0); s.inv[key] = 1; s.slots[0] = key; UI.render(); tap('.dock-bay .sock[data-arg="0"]');
      const vor = SP.heatStufe(secs()); s.slots[0] = SP.key('streu', 3, n + 1, 0); const nach = SP.heatStufe(secs()); s.slots[0] = key;
      const m = q('[data-act="upAdd"][data-arg^="rate|"] .ecken .hz.heat');
      if (nach > vor) treffer++; if (!!m !== nach > vor || (m && m.classList.contains('rot') !== nach > 1)) falsch++;
    }
    ok('R Knopf Feuerrate warnt vor dem Kauf genau dann, wenn der Ausbau die Stufe verschlechtert', treffer > 0 && !falsch);
    /* Seiten der Knöpfe */
    const roh = function (o) { SP.resetSave(); const d = JSON.parse(JSON.stringify(SP.save)); delete d.wbWahl; Object.assign(d, o); SP.save = d; return SP.importSave(SP.exportSave()) && SP.save.wbSide; };
    ok('R Fähigkeit links: Vorgabe, Bestand mit alter Vorgabe und Bestand rechts; eigene Wahl bleibt', roh({}) === 'rechts' && roh({ wbSide: 'links' }) === 'rechts' && roh({ wbSide: 'rechts' }) === 'rechts' && (act.setWbSide('links'), SP.importSave(SP.exportSave()), SP.save.wbSide === 'links'));
    UI.ws.select(null); UI.show('menu'); SP.importSave(keep);
  });
})();
