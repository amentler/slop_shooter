/* Welche Stoffe in einer Waffe stecken und was sie im Feld zurücklassen (Werte: SP.STOFF, Ablauf: js/game/stoffe.js) */
(function () {
  'use strict';
  const SP = window.SP, ALLE = ['flamme', 'eis', 'blitz', 'licht'];
  /* Fürs Waffenprofil: Liste der Stoffe oder null */
  SP.stoffFuer = function (w) {
    const l = ALLE.filter(function (s) { return w.tg[s]; });
    return l.length ? l : null;
  };
  /* Sätze fürs Waffenblatt */
  SP.stoffText = function (key) { return (SP.buildWeapon(key).stoff || []).map(function (s) { return SP.STOFF.text[s]; }); };
})();
