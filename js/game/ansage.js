/* Dauer der Ankündigungen von Bossen und Wächtern (Werte: SP.ANSAGE). Zeichen, Aufladen, Ton und die Logik des Angriffs lesen
   dieselbe Zahl; so lädt alles schneller auf, statt mittendrin abzubrechen. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, A = SP.ANSAGE;

  /* Ankündigung des Bosses e in Sekunden, aus der Grundzeit sek; art 'ziel' (Vorgabe) oder 'voll' */
  sys.ansage = function (e, sek, art) {
    const f = (A.mild[e.type] || A.faktor) * (1 - A.phase * Math.min(A.phaseMax, (e.phase || 1) - 1));
    return Math.min(sek, Math.max(A.min[art || 'ziel'], sek * f));
  };
  /* Abstand x zwischen zwei Angriffen, in dem die Ankündigung sek mitläuft: Er schrumpft um dieselbe Zeit wie sie, die Pause danach bleibt gleich. */
  sys.abstand = function (e, x, sek, art) { return x - sek + sys.ansage(e, sek, art); };
  /* Ton zur Ankündigung: steigt genau so lange an, wie sie dauert */
  sys.ansageTon = function (sek, vol) { SP.audio.play('ansage', { d: sek, vol: vol || 0.5 }); };
  /* Wächter: Aufladung und Zielschuss sind schneller bereit; m.k ist der Fortschritt der Ankündigung (enemy-weapons.js) */
  sys.ansageWaechter = function (e, dt) {
    const m = e.arm, soll = m && A.guard[m.kind], ist = m && SP.ARMS.tele[m.kind];
    if (soll < ist && m.k > 0 && m.k < 1) m.k = Math.min(0.999, m.k + dt * (1 / soll - 1 / ist));
  };
})();
