/* Selbsttest: langer Druck auf einen Waffenknopf (js/ui/langdruck.js) */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, keep = SP.exportSave(); SP.resetSave(); SP.save.slots = ['kanone:1', 'laser:1'].concat(SP.save.slots.slice(2)); SP.save.ship = 'vanguard'; G.start(0);
    const W = G.S.weapons, an = function () { return W.map(function (w) { return w.on ? 1 : 0; }).join(''); };
    W.push(Object.assign({}, W[0], { key: 'x', charge: true, on: true }), Object.assign({}, W[0], { key: 'y', form: 'aura', on: true }));
    const a = an(); G.alleWaffen(); const b = an(); G.alleWaffen(); const c = an(); W[1].on = false; G.alleWaffen(); const d = an(); G.alleWaffen(); const e = an();
    ok('Y alle Waffen schweigen auf einmal, danach feuern dieselben wieder; Aufladende und Licht bleiben', a === '1111' && b === '0011' && c === '1111' && d === '0011' && e === '1011');
    W[0].on = false; G.alleWaffen([true, false, true, true]); const f = an(); W[0].on = true; G.alleWaffen([false, false, true, true]); ok('Y es zählt, was vor dem Druck an war', f === '0011' && an() === '1011');
    W[0].on = W[1].on = true; const G0 = G.S; G0.wings = [{ x: 100, y: 500 }]; const w0 = G.sys.wingStill(); G.alleWaffen(); const w1 = G.sys.wingStill(); W[0].on = true; const w2 = G.sys.wingStill(); ok('Y Wingmen und Co-Pilot schweigen mit und kommen mit der ersten Waffe wieder', !w0 && w1 && !w2 && !G.sys.stille());
    G.stop(); SP.importSave(keep);
  });
})();
