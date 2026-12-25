/* Welche Stoffe in einer Waffe stecken und was sie im Feld zurücklassen (Werte: SP.STOFF, Ablauf: js/game/stoffe.js) */
(function () {
  'use strict';
  const SP = window.SP, ALLE = ['flamme', 'eis', 'blitz', 'licht'];
  const hat = function (tg, s) { return !!tg[s] || (s === 'licht' && !!tg.laser); };   // im Laser steckt Licht
  /* Fürs Waffenprofil: Liste der Stoffe oder null. Rohe Stoffe wirken nur am Schiff und lassen nichts zurück. */
  SP.stoffFuer = function (w) {
    if (w.form === 'aura') return null;
    const l = ALLE.filter(function (s) { return hat(w.tg, s); });
    return l.length ? l : null;
  };
  /* Sätze fürs Waffenblatt */
  SP.stoffText = function (key) { return (SP.buildWeapon(key).stoff || []).map(function (s) { return SP.STOFF.text[s]; }); };
})();
