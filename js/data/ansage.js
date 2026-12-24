/* Ankündigungen der Bosse und Wächter (GEGNER.md, Abschnitt 8.2). Nur Werte; gerechnet wird in js/game/ansage.js.
   Im Programm des Bosses steht je Angriff eine Grundzeit in Sekunden; gezeigt wird sie mal faktor, je Phase über der ersten
   noch etwas kürzer, nie unter der Untergrenze ihrer Art (und nie länger als die Grundzeit).
   mild  – eigener Faktor je Boss: Goliath ist der erste
   phase – Abzug je Phase über der ersten, höchstens phaseMax Phasen
   min   – ziel: gezielte Schüsse und Fächer, voll: bildfüllende Angriffe, Wellen, Ringe und Dauerstrahlen
   guard – Wächter: Ankündigung ihrer Waffe je Art in Sekunden, sofern kürzer als SP.ARMS.tele */
(function () {
  'use strict';
  window.SP.ANSAGE = { faktor: 0.65, mild: { goliath: 0.8 }, phase: 0.05, phaseMax: 3, min: { ziel: 0.35, voll: 0.55 }, guard: { aim: 0.35, charge: 0.36 } };
})();
