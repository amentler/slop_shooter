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
    /* Knöpfe selbst: aufladende Waffe mit Handauslösung */
    G.stop(); SP.save.slots = ['kanone:1', 'kanone_lader:1'].concat(SP.save.slots.slice(2)); G.start(0); const S = G.S, L = S.weapons[1], echt = window.setTimeout; let nun = null;
    const tu = function (typ) { document.querySelectorAll('#hud-weapons .wb')[1].dispatchEvent(new PointerEvent(typ, { bubbles: true, cancelable: true, pointerId: 77, button: 0 })); };
    const druck = function (lang) { L.ready = true; L.trig = false; nun = null; window.setTimeout = function (fn, ms) { if (ms === 420) { nun = fn; return 0; } return echt(fn, ms); }; tu('pointerdown'); window.setTimeout = echt; const sofort = !!L.trig; if (lang && nun) nun(); tu('pointerup'); return [sofort, !!L.trig, S.weapons[0].on, !!nun].join(); };
    ok('Y Aufladewaffe von Hand: langer Druck löst nur aus, nichts verstummt', !!L.charge && druck(true) === 'true,true,true,false');
    G.alleWaffen(); const k = druck(false), l = druck(true); ok('Y stummes Schiff: kurzer Druck auf ihr löst beim Abheben aus, langer schaltet alles an, ohne auszulösen', k === 'false,true,false,true' && l === 'false,false,true,true');
    /* Vibration: „aus" in den Optionen gilt auch für die Knöpfe (Auslösen einer aufgeladenen Waffe, langer Druck) */
    let vib = 0; const hatVib = Object.getOwnPropertyDescriptor(navigator, 'vibrate'); Object.defineProperty(navigator, 'vibrate', { value: function () { vib++; return true; }, configurable: true });
    const zaehl = function (an, lang) { if (lang) G.alleWaffen(); SP.save.vibe = an; vib = 0; druck(lang); return vib; };
    const v1 = zaehl(true, false), v2 = zaehl(false, false), v3 = zaehl(true, true), v4 = zaehl(false, true);
    if (hatVib) Object.defineProperty(navigator, 'vibrate', hatVib); else delete navigator.vibrate;
    ok('Y Vibration aus: weder das Auslösen noch der lange Druck vibrieren; an: beide', v1 === 1 && v2 === 0 && v3 === 1 && v4 === 0 && SP.ui.vibrier(1) === false);
  });
})();
