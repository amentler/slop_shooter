/* Sondereinsätze (Daten: js/data/einsaetze.js). Leihen, Fliegen, Urteil und Flugbericht laufen über die Szenarien (js/model/szenarien.js), die auch
   diese Einträge kennen: Der eigene Spielstand bleibt unberührt, nichts gilt danach als entdeckt. Hier steht nur, was darüber hinausgeht. */
(function () {
  'use strict';
  const SP = window.SP, mit = function (id) { return SP.EINSAETZE.filter(function (e) { return e.schiff === id; })[0] || null; };
  /* Die Mission, die G.start fliegt: mit einem Leihflugzeug oder in einem Einsatz mit dem eigenen Schiff dessen eigene Etappe, sonst SP.missionVon(idx) */
  SP.karte = function (idx) {
    const q = SP.szenario.an() && SP.szenario.jetzt().s, e = q && q.eigen && !q.sonder ? q : mit(SP.save.ship);   // eigen: Probe mit dem eigenen Schiff (SP.PROBEN)
    return e ? Object.assign({}, SP.missionVon(e.m), { stages: undefined, terrain: [], einfluege: [], tempo: 1 }, e.karte) : SP.missionVon(idx);
  };
  /* Mission mit Leihflugzeug (Feld leih = Kennung des Einsatzes): Führt fn aus, als stünde dessen Flugzeug fertig ausgerüstet in der Werkstatt. Nur
     zum Lesen und nur für die Dauer von fn: Der eigene Spielstand bleibt der aktive, dorthin gehen Geld und Funde. Ohne L.leih läuft fn einfach so. */
  let leiht = false; const staende = {};
  SP.mitLeihe = function (L, fn) {
    if (!L || !L.leih || SP.pruefstand.an()) return fn();
    const echt = SP.save, e = SP.EINSAETZE.filter(function (x) { return x.id === L.leih; })[0];
    leiht = true;
    try {
      const s = staende[e.id] || (staende[e.id] = SP.normSave(SP.pruefstand.stand(SP.szenario.bau(e))));
      SP.save = Object.assign({}, s, { credits: echt.credits, completed: echt.completed, run: echt.run }); return fn();
    } finally { SP.save = echt; leiht = false; }
  };
  /* Welche Schiffe ein Stand haben darf: alle käuflichen, ein Leihflugzeug nur im Wegwerf-Stand des Prüfstands und für SP.mitLeihe */
  SP.schiffIds = function (aktiv) { const e = (SP.saveReadonly || leiht) && mit(aktiv); return Object.keys(SP.SHIPS).concat(e ? [aktiv] : []); };
})();
