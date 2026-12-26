/* Selbsttest „Verkauf" (?selftest=1): Korb füllen und leeren, Schutz, Rückfrage, Rücknahme, Bekanntes bleibt bekannt. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function verkauf(t) {
    const ok = t.ok, tap = t.tap, act = SP.act, UI = SP.ui, n = SP.invCount, keep = SP.exportSave();
    const q = function (x) { return document.querySelector(x); }, all = function (x) { return document.querySelectorAll(x).length; };
    const tile = function (v) { return tap('.sellgrid [data-arg="' + v + '"]'); }, back = function (v) { return tap('#sellzone [data-arg="' + v + '"]'); }, go = function () { return tap('[data-act="sellGo"]'); };
    const besitz = function () { const s = SP.save; return JSON.stringify([s.inv, s.ups, s.slots, s.credits, s.gear]); };
    const set = function (inv, slots, gear) {
      SP.resetSave(); const s = SP.save; s.inv = inv; s.gear = gear || {}; s.ups = { rate: 0, crit: 2 }; s.slots = s.slots.map(function (x, i) { return slots[i] || null; }); s.credits = 0; Object.keys(inv).forEach(function (k) { s.had[k.split(':')[0]] = 1; }); SP.fixSlots(); SP.fixFit();
      UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('verkauf'); return s;
    };
    let s = set({ 'blase:1': 1, 'blase_kanone:1': 4, 'laser:5': 1, 'blase_streu:1:2:0': 2 }, ['blase:1'], { 'wkuehler:1': 3 }), w0 = besitz();
    const vK = SP.sellValue('blase_kanone:1'), vG = SP.itemSell('wkuehler:1');
    const a1 = tile('w|blase_kanone:1') && tile('w|blase_kanone:1') && tile('g|wkuehler:1') && tile('u|crit'), sum = vK * 2 + vG + SP.UP_SELL, a2 = UI.verkauf.summe();
    ok('V Ein Tipp legt je ein Exemplar in den Korb (Waffen, Geräte, Upgrades); Anzahl und Erlös stehen oben, verkauft ist nichts', a1 && a2.n === 4 && a2.gain === sum && besitz() === w0 && all('#sellzone .k-st') === 3 && q('[data-act="sellGo"]').textContent.indexOf(SP.util.fmt(sum)) > 0 && /4 items/.test(q('[data-act="sellGo"]').textContent));
    ok('V Tipp im Korb legt zurück', back('w|blase_kanone:1') && UI.verkauf.summe().n === 3 && !/×3/.test(q('#sellzone').textContent) && /×3/.test(q('.sellgrid [data-arg="w|blase_kanone:1"]').textContent));
    ok('V Ausgerüstetes steht nicht zum Verkauf', !q('.sellgrid [data-arg="w|blase:1"]') && !UI.verkauf.korb()['w|blase:1'] && act.sellAll({ 'w|blase:1': 1 }).why === 'fest');
    const b1 = go() && besitz() !== w0 && s.credits === vK + vG + SP.UP_SELL && n('blase_kanone:1') === 3 && SP.gearCount('wkuehler:1') === 2 && UI.verkauf.summe().n === 0;
    ok('V Gewöhnliches geht mit einem Tipp weg, ohne Rückfrage; Rückgängig bringt alles auf einmal zurück', b1 && tap('[data-act="sellUndo"]') && besitz() === w0 && all('[data-act="sellUndo"]') === 0);
    const c1 = tile('w|laser:5') && tile('w|blase_streu:1:2:0') && all('#sellzone .k-st.warn') === 2 && go() && besitz() === w0 && /Really/.test(q('[data-act="sellGo"]').textContent), c2 = go() && n('laser:5') === 0 && n('blase_streu:1:2:0') === 1;
    ok('V Letztes Exemplar, hohe Stufe und Upgrades sind im Korb gezeichnet; genau eine Rückfrage', c1 && c2);
    s.credits -= 1; ok('V Ist der Erlös angebrochen, entfällt die Rücknahme', SP.undoKind() === ''); s.credits += 1;
    ok('V Verkauftes bleibt Zutat im Forschungslabor', SP.isPart('laser') && act.undo().ok && besitz() === w0);
    UI.wsTab('verkauf'); const d1 = tap('[data-act="sellDup"]') && JSON.stringify(UI.verkauf.korb()) === JSON.stringify({ 'w|blase_kanone:1': 3, 'g|wkuehler:1': 2 }) && !all('.sellgrid [data-arg="w|blase_kanone:1"] .t-n');
    ok('V „Doppelte Stufe 1" lässt von allem eines', d1 && !all('[data-act="sellDup"]') && !all('#sellzone .k-st.warn'));
    UI.wsTab('lager'); UI.wsTab('verkauf'); const e1 = UI.verkauf.summe().n === 0; tile('w|blase_kanone:1'); UI.show('menu'); UI.show('werkstatt'); UI.wsTab('verkauf');
    ok('V Verlassen leert den Korb, ohne etwas zu verlieren', e1 && UI.verkauf.summe().n === 0 && besitz() === w0);
    s = set({ 'blase_kanone:1': 2 }, []); ok('V Die letzte Waffe bleibt an Bord', tile('w|blase_kanone:1') && tile('w|blase_kanone:1') && UI.verkauf.summe().n === 1 && act.sellAll({ 'w|blase_kanone:1': 2 }).why === 'last');
    UI.verkauf.zeig('w|blase_kanone:1'); ok('V Das Blatt zeigt die Waffe mit Balken; Schließen führt zurück', all('.k-blatt .wb-r') >= 3 && UI.verkauf.summe().n === 1 && tap('[data-act="sellInfoOff"]') && !all('.k-blatt'));
    const inv = { 'blase:1': 1 }; Object.keys(SP.MODULES).slice(0, 60).forEach(function (id) { inv[id + ':1'] = 3; }); set(inv, []);
    const z = q('.b-scroll.verk'); z.style.cssText = 'flex:none;height:220px'; z.scrollTop = 300; const o0 = z.scrollTop, el = document.querySelectorAll('.sellgrid .tile')[30]; tile(el.dataset.arg);
    ok('V Beim Füllen rollt die Liste nicht', o0 > 200 && z.isConnected && z.scrollTop === o0 && UI.verkauf.summe().n === 1);
    UI.wsTab('lager'); SP.importSave(keep); UI.show('menu');
  });
})();
