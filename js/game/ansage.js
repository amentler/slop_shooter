/* Dauer der Ankündigungen (Werte: SP.ANSAGE). Zeichen, Aufladen, Ton und die Logik des Angriffs lesen dieselbe Zahl; so lädt
   alles schneller auf, statt mittendrin abzubrechen. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, A = SP.ANSAGE;

  /* Mission 1 der Kampagne: Angriffe werden länger und deutlicher angekündigt */
  sys.neuling = function () { return !!G.S && G.S.stufe === 1 && !G.S.endlos; };
  /* Ankündigung in Sekunden aus der Grundzeit sek. e = angreifender Boss oder Wächter, sonst ein normaler Gegner oder null (Gelände);
     art 'ziel' (Vorgabe), 'rail' oder 'voll'. */
  sys.ansage = function (e, sek, art) {
    const f = e && (e.boss || e.guard) ? (sys.neuling() && A.neuling[e.type] || A.mild[e.type] || A.faktor) * (1 - A.phase * Math.min(A.phaseMax, (e.phase || 1) - 1)) : A.alle[G.S && G.S.stufe < 3 ? 0 : 1];
    return Math.min(sek, Math.max(A.min[art || 'ziel'], sek * f)) * (G.S ? sys.wirkAnsage() : 1);   // länger, solange das Schiff verlangsamt ist (wirkung.js)
  };
  /* Ankündigung der getragenen Waffe m (enemy-weapons.js) */
  sys.ansageArm = function (e, m) { return sys.ansage(e, SP.ARMS.tele[m.kind], m.kind === 'beam' && m.w.rail ? 'rail' : m.kind === 'beam' || m.kind === 'front' ? 'voll' : 'ziel'); };
  /* Abstand x zwischen zwei Angriffen, in dem die Ankündigung sek mitläuft: Er schrumpft um dieselbe Zeit wie sie, die Pause danach bleibt gleich. */
  sys.abstand = function (e, x, sek, art) { return x - sek + sys.ansage(e, sek, art); };
  /* Ton zur Ankündigung: steigt genau so lange an, wie sie dauert */
  sys.ansageTon = function (sek, vol) { SP.audio.play('ansage', { d: sek, vol: vol || 0.5 }); };
})();
