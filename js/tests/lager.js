/* Selbsttest „Lager" (?selftest=1): Das Lager zeigt, was nicht im aktuellen Schiff steckt; Hinweis auf andere Schiffe, Verkauf,
   Werkbank; die Waffen ziehen beim Schiffswechsel mit. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, tap = t.tap, act = SP.act, UI = SP.ui, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const kachel = function (v) { return q('.dock-pane.on .inv[data-drop="inv"] [data-drag="' + v + '"]'); }, zahl = function (v) { const e = kachel(v); return e ? +((e.querySelector('.t-n') || { textContent: '×1' }).textContent.slice(1)) : 0; };
    const setz = function (inv, slots, gear) {
      SP.resetSave(); const s = SP.save; s.inv = inv; s.gear = gear || {}; s.credits = 1e7; s.slots = s.slots.map(function (x, i) { return slots[i] || null; }); Object.keys(inv).forEach(function (k) { s.had[k.split(':')[0]] = 1; }); SP.fixSlots(); SP.fixFit();
      UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('lager'); return s;
    };
    let s = setz({ 'laser:1': 1, 'blase_streu:1': 3 }, ['laser:1', 'blase_streu:1']);
    ok('G Lager: Eingebautes fehlt, der Rest steht mit seiner Anzahl da', !kachel('w|laser:1') && zahl('w|blase_streu:1') === 2);
    act.unequip(0); const g1 = zahl('w|laser:1') === 1 && zahl('w|blase_streu:1') === 2; act.equip('laser:1', 0); act.unequip(1);
    ok('G Ausbauen bringt die Kachel zurück, Einbauen nimmt sie weg', g1 && !kachel('w|laser:1') && zahl('w|blase_streu:1') === 3);
    s = setz({ 'laser:1': 1 }, ['laser:1']); ok('G Leeres Lager sagt, dass alles eingebaut ist', /everything is installed/.test(q('.dock-pane.on').textContent));
    /* Leeres Lager: Vorschläge des Händlers und der Weg in die Werkbank */
    s = setz({ 'blase:1': 1 }, ['blase:1']); s.had.laser = s.had.eis = 1; UI.render();
    const tipps = function () { return [].slice.call(document.querySelectorAll('.vorschlag .tile')); }, v1 = tipps(), kn = v1.filter(function (e) { return e.dataset.act === 'selN'; }), kid = kn[0] && kn[0].dataset.arg;
    ok('G Leeres Lager: zwei bis vier Angebote, neue Waffen passen in einen freien Platz', v1.length >= 2 && v1.length <= 4 && kn.length > 0 && kn.every(function (e) { return SP.fitDefault(e.dataset.arg + ':1') >= 0 && SP.MODULES[e.dataset.arg].unlock <= SP.completedCount(); }));
    const c0 = s.credits, preis = SP.unitPrice(kid, 1), g3 = tap('.vorschlag [data-arg="' + kid + '"]') && UI.ws.sel() === 'n|' + kid && s.credits === c0 && tap('#ws-detail [data-act="kaufN"]');
    ok('G Vorschlag antippen zeigt ihn, der Knopf kauft und baut ein', g3 && s.credits === c0 - preis && s.slots.indexOf(kid + ':1') >= 0);
    UI.ws.select(null); UI.render(); const f = q('.forsch'), paar = f.dataset.arg.split('|'), merk = JSON.stringify([s.tried, s.recipes, s.inv, s.credits]), g4 = SP.pairState(paar[0], paar[1]) === '' && paar.every(SP.isPart);
    f.click(); const st = UI.bench.state();
    ok('G „Neue Waffe erforschen“ legt eine unversuchte Kombination auf, ohne sie zu verraten oder zu probieren', g4 && st.a === paar[0] && st.b === paar[1] && !!q('.b-out.s-unknown') && merk === JSON.stringify([s.tried, s.recipes, s.inv, s.credits]));
    UI.wsTab('lager'); { const auf = SP.shopOpen; SP.shopOpen = function () { return false; }; UI.render(); const zu = !tipps().length && !!q('.forsch'); SP.shopOpen = auf; UI.render(); ok('G Händler geschlossen: nur der Weg in die Werkbank', zu); }
    SP.fitPlaces('blase:1').forEach(function (p) { if (!p.k) { SP.invAdd('blase', 1, 1); s.slots[p.slot] = 'blase:1'; } }); UI.render();
    const g5 = tipps().length > 1; SP.LEVELS.slice(0, 3).forEach(function (l) { s.completed[l.id] = 1; }); UI.render();
    ok('G Alles belegt: angeboten wird der Ausbau, ein Tipp öffnet die Waffe am Schiff', g5 && tipps().length > 0 && tipps().every(function (e) { return e.dataset.act === 'vorSlot'; }) && tap('.vorschlag .tile') && UI.ws.selSlot() >= 0 && !!q('#ws-detail [data-act="raiseW"]'));

    /* Schiffswechsel: gelobt, darf nie schlechter werden */
    const L = 'blase_streu:2:4:1:1';
    s = setz({ 'blase_streu:2:4:1:1': 1, 'laser:1': 1, 'blase_kanone:1': 1, 'blase:1': 1 }, [L, 'laser:1']);
    const zeig = function (n) { return s.slots.slice(0, n).join(); };
    act.buyShip('corsair'); act.selectShip('corsair'); s = SP.save;
    const w1 = s.ship === 'corsair' && zeig(3) === L + ',laser:1,'; act.equip('blase_kanone:1', 2); act.equip('blase:1', 3);
    const w2 = act.selectShip('vanguard').ok && zeig(3) === L + ',laser:1,' && zahl('w|blase_kanone:1') === 1 && !kachel('w|laser:1');
    const w3 = act.selectShip('corsair').ok && zeig(4) === L + ',laser:1,blase_kanone:1,blase:1' && !kachel('w|blase_kanone:1');
    act.buyShip('phantom'); const r = act.selectShip('phantom'), w4 = zeig(4) === L + ',laser:1,blase_kanone:1,' && s.inv['blase:1'] === 1 && zahl('w|blase:1') === 1 && s.ships.corsair.slots[3] === 'blase:1';
    ok('G Neues Schiff: die Waffen ziehen sofort mit, hin und zurück bleibt jede Belegung samt gestellter Feuerrate', w1 && w2 && w3);
    ok('G Weniger Plätze als vorher: was übrig ist, liegt sichtbar im Lager, das alte Schiff behält es', w4 && r.ok !== false);
    act.setRate(L, 3, 0); act.selectShip('corsair');
    ok('G Umstellen der Feuerrate gilt für dasselbe Exemplar in jedem Schiff', s.slots[0] === 'blase_streu:2:4:1:3' && act.selectShip('vanguard').ok && s.slots[0] === 'blase_streu:2:4:1:3');

    /* Andere Schiffe: sichtbar, einbaubar, Verkauf warnt */
    const e = kachel('w|blase_kanone:1'), a1 = !!e && !!e.querySelector('.t-eq') && /Corsair/.test(e.title); tap('.inv[data-drop="inv"] [data-arg="blase_kanone:1"]');
    const a2 = /Also installed in .*Corsair/.test(q('#ws-detail').textContent) && act.equip('blase_kanone:1', 1).ok && s.ships.corsair.slots[2] === 'blase_kanone:1';
    ok('G Was in einem anderen Schiff steckt, ist sichtbar, nennt das Schiff und lässt sich einbauen', a1 && a2);
    act.unequip(1); SP.gearAdd('kapgen', 1, 1); act.selectShip('corsair'); act.fitItem('kapgen:1', 0); UI.wsTab('geraete'); const c1 = !kachel('g|kapgen:1'); act.selectShip('vanguard'); const c2 = zahl('g|kapgen:1') === 1;
    ok('G Geräte ebenso, neu gerechnet beim Schiffswechsel', c1 && c2);
    UI.wsTab('verkauf'); const liste = function (v) { return !!q('.sellgrid [data-arg="' + v + '"]'); }, vor = JSON.stringify([s.inv, s.gear, s.ships, s.slots, s.credits]);
    const d1 = !liste('w|blase_streu:2:4:1:3') && liste('w|blase_kanone:1') && liste('g|kapgen:1'); tap('.sellgrid [data-arg="w|blase_kanone:1"]'); tap('.sellgrid [data-arg="g|kapgen:1"]');
    tap('[data-act="sellGo"]'); const d2 = JSON.stringify([s.inv, s.gear, s.ships, s.slots, s.credits]) === vor && /installed in .*Corsair/.test(q('[data-act="sellGo"]').textContent);
    tap('[data-act="sellGo"]'); const d3 = !s.inv['blase_kanone:1'] && !s.gear['kapgen:1'] && s.ships.corsair.slots[2] === null && !s.ships.corsair.fit.shield[0];
    const d4 = act.undo().ok && JSON.stringify([s.inv, s.gear, s.ships, s.slots, s.credits]) === vor;
    ok('G Verkauf: Eingebautes fehlt; steckt etwas in einem anderen Schiff, fragt der Knopf nach; Rücknahme baut es wieder ein', d1 && d2 && d3 && d4);

    /* Reiter Geräte */
    s = setz({ 'blase:1': 1 }, ['blase:1'], { 'kapgen:1': 1 }); UI.wsTab('geraete'); tap('.dock-pane.on [data-arg="kapgen:1"]');
    const da = function (x) { const e = q('#ws-detail ' + x); return !!e && e.getClientRects().length > 0; }, h1 = da('[data-act="gearFit"]') && da('[data-act="gearUp"]') && da('[data-act="gearSell"]');
    tap('#ws-detail [data-act="gearFit"]'); UI.ws.select(null); UI.render();
    const an = document.querySelectorAll('.dock-pane.on [data-act="selK"]').length, h2 = !kachel('g|kapgen:1') && an > 0 && [].every.call(document.querySelectorAll('.dock-pane.on [data-act="selK"]'), function (e) { return SP.fitOpen(SP.ITEMS[e.dataset.arg].art) >= 0; });
    const offen = SP.shopOpen; SP.shopOpen = function () { return false; }; UI.render(); const h3 = !q('.dock-pane.on [data-act="selK"]') && /Storage empty/.test(q('.dock-pane.on').textContent); SP.shopOpen = offen; UI.render();
    const lf = q('.gsock:not(.full)'), h4 = !!lf && (lf.click(), !!q('#ws-detail [data-act="gearBuy"]') && UI.ws.sel() === 'f|' + lf.dataset.kind + '|' + lf.dataset.slot);
    ok('G Reiter Geräte: freies Gerät einbauen, aufwerten, verkaufen ohne „Mehr“; Eingebautes fehlt unten', h1 && h2);
    ok('G Leeres Gerätelager zeigt Angebote für freie Fassungen, bei geschlossenem Händler nur den Satz; leere Fassung öffnet ihre Geräte', h2 && h3 && h4);

    /* Werkbank */
    s = setz({ 'laser:1': 1, 'blase_streu:1': 2, 'blase_kanone:1': 1 }, ['laser:1', 'blase_streu:1']); UI.wsTab('haendler'); UI.wsTab('werkbank');
    const z = function (id) { return q('[data-act="benchTile"][data-arg="' + id + '"]').querySelector('.t-n').textContent; };
    ok('G Werkbank: alles wählbar, ganz Eingebautes trägt „eingebaut“', z('laser') === 'installed' && z('blase_streu') === '×1' && z('blase_kanone') === '×1');

    /* Liste springt nicht */
    const inv = {}; Object.keys(SP.MODULES).slice(0, 90).forEach(function (id) { inv[id + ':1'] = 1; }); const erste = Object.keys(inv)[0];
    s = setz(inv, [erste]); const p = q('.dock-pane.on'); p.scrollTop = 400; UI.render();
    const kopf = p.getBoundingClientRect().top, sicht = [].filter.call(document.querySelectorAll('.dock-pane.on .tile[data-act="selW"]'), function (x) { return x.getBoundingClientRect().bottom > q('.dock-pane.on').getBoundingClientRect().top + 8; })[0], arg = sicht && sicht.dataset.arg, y = sicht && sicht.getBoundingClientRect().top;
    act.unequip(0); UI.render(); const nach = arg && q('.dock-pane.on [data-act="selW"][data-arg="' + arg + '"]').getBoundingClientRect().top;
    ok('G Ausbauen lässt die gerollte Liste stehen', !!arg && q('.dock-pane.on').scrollTop > 0 && Math.abs(nach - y) < 2 && kopf >= 0);
    UI.ws.select(null); UI.show('menu'); SP.importSave(keep);
  });
})();
