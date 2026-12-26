/* Selbsttest: Meldungen in Dock und Werkstatt – Gelungenes meldet sich nicht, und was bleibt, verdeckt nie Hitze, Energie und Geld. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, UI = SP.ui, A = UI.actions, act = SP.act, keep = SP.exportSave(), box = document.getElementById('toast'), q = function (x) { return document.querySelector(x); };
    const still = function () { box.classList.remove('on'); box.textContent = ''; }, tu = function (name, arg, el) { still(); UI.run(A[name], arg, el); return !box.classList.contains('on') && !box.textContent; };
    const setz = function (tab) {
      SP.resetSave(); const s = SP.save; s.inv = { 'laser:1': 1, 'blase:1': 2, 'blase_streu:1': 3 }; s.credits = 1e6; s.ups.rate = 2; SP.LEVELS.forEach(function (l) { s.completed[l.id] = 1; }); s.slots = s.slots.map(function (x, i) { return i ? null : 'laser:1'; }); SP.fixSlots(); SP.fixFit();
      UI.ws.select(null); UI.show('menu'); UI.show('werkstatt'); UI.wsTab(tab || 'lager'); return s;
    };
    const frei = function () {   // liegt die Meldung frei neben den Anzeigen?
      const alt = box.style.transition; box.style.transition = 'none'; const b = box.getBoundingClientRect(); box.style.transition = alt;
      return box.classList.contains('on') && b.top >= 0 && b.bottom <= innerHeight && b.left >= 0 && b.right <= innerWidth && ['.dock-stats', '.dock-top', '.dock-stats .hzn', '#panel-credits'].every(function (x) {
        const e = q(x), r = e && e.offsetHeight && e.getBoundingClientRect(); return !r || b.top >= r.bottom || b.bottom <= r.top || b.left >= r.right || b.right <= r.left; });
    };
    /* Eigene Uhr, immer weit hinter der kurzen Kaufsperre: Ein früherer Test kann eben erst eine Stufe gestellt haben (die Sperre selbst prüfen drossel.js und stufe-senken.js) */
    const uhr = Date.now; Date.now = function () { return uhr() + 60000; };
    let s = setz('haendler'); const n0 = SP.invCount('kanone:1'), c0 = s.credits, k = tu('buyW', 'kanone');
    ok('MD Nach dem Kauf einer Waffe erscheint keine Meldung, auch nicht über der Hitzeanzeige', k && SP.invCount('kanone:1') === n0 + 1 && s.credits < c0);
    s = setz(); const w = [tu('equipW', 'blase:1') && s.slots.indexOf('blase:1') > 0, tu('raiseW', 'blase:1') && SP.invCount('blase:2') === 1, tu('merge', 'blase_streu:1') && SP.invCount('blase_streu:2') === 1, tu('clearSlot', 0) && !s.slots[0], tu('upAdd', 'rate|blase_streu:2') && s.ups.rate === 1];
    ok('MD Waffen einbauen, aufwerten, verschmelzen, ausbauen, Feuerrate: keine Meldung (' + w.map(Number).join('') + ')', w.every(Boolean));
    const el = document.createElement('button'), v = tu('sellW', 'blase_streu:1', el) && !!(el.dataset.sure = 1) && tu('sellW', 'blase_streu:1', el) && !SP.invCount('blase_streu:1');
    s = setz('verkauf'); const k1 = tu('sellTile', 'w|blase_streu:1') && tu('sellGo') && (SP.invCount('blase_streu:1') === 2 || tu('sellGo')) && SP.invCount('blase_streu:1') === 2;
    ok('MD Verkaufen und Zurücknehmen: keine Meldung', v && k1 && SP.undoKind() === 'sell' && tu('sellUndo') && SP.invCount('blase_streu:1') === 3);
    s = setz('geraete'); const F = function () { return s.ships[s.ship].fit.shield[0]; };
    const g = [tu('gearBuy', 'kapgen|0') && F() === 'kapgen:1', tu('gearUp', 'kapgen:1|0') && F() === 'kapgen:2', tu('gearOut', 'shield|0') && !F(), tu('gearFit', 'kapgen:2|0') && F() === 'kapgen:2'];
    ok('MD Geräte kaufen, aufwerten, ausbauen, einbauen: keine Meldung (' + g.map(Number).join('') + ')', g.every(Boolean));
    /* Was bleibt: warum etwas nicht geht */
    const orte = ['lager', 'geraete', 'haendler'].map(function (tab) { s = setz(tab); s.credits = 0; UI.render(); return !tu('buyW', 'kanone') && box.textContent === 'Not enough credits' && frei(); });
    s = setz(); s.credits = 0; UI.render(); A.selS(0); orte.push(!tu('raiseW', 'laser:1') && frei());
    ok('MD Zu wenig Credits wird gemeldet und verdeckt weder Hitze und Energie noch Geld (' + orte.map(Number).join('') + ')', orte.every(Boolean));
    Date.now = uhr; still(); UI.ws.select(null); SP.importSave(keep); UI.show('menu');
  });
})();
