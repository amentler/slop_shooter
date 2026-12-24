/* Sondereinsätze (Daten: js/data/einsaetze.js). Leihen, Fliegen, Urteil und Flugbericht laufen über die Szenarien (js/model/szenarien.js), die auch
   diese Einträge kennen: Der eigene Spielstand bleibt unberührt, nichts gilt danach als entdeckt. Hier steht nur, was darüber hinausgeht. */
(function () {
  'use strict';
  const SP = window.SP, mit = function (id) { return SP.EINSAETZE.filter(function (e) { return e.schiff === id; })[0] || null; };
  /* Die Mission, die G.start fliegt: mit einem Leihflugzeug dessen eigene Etappe, sonst SP.LEVELS[idx] */
  SP.karte = function (idx) {
    const e = mit(SP.save.ship);
    return e ? Object.assign({}, SP.LEVELS[e.m], { stages: undefined, terrain: [], einfluege: [], tempo: 1 }, e.karte) : SP.LEVELS[idx];
  };
  /* Welche Schiffe ein Stand haben darf: alle käuflichen, ein Leihflugzeug nur im Wegwerf-Stand des Prüfstands */
  SP.schiffIds = function (aktiv) { const e = SP.saveReadonly && mit(aktiv); return Object.keys(SP.SHIPS).concat(e ? [aktiv] : []); };
})();
