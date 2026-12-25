/* Dauer aller Ankündigungen (GEGNER.md, Abschnitt 8.2). Nur Werte; gerechnet wird in js/game/ansage.js.
   Bei jedem Angriff steht eine Grundzeit in Sekunden (im Programm des Bosses, in SP.ARMS.tele, SP.DRUCK, SP.TERRAIN …). Gezeigt
   wird sie mal Faktor, nie unter der Untergrenze ihrer Art und nie länger als die Grundzeit.
   alle   – Faktor für normale Gegner, Randgeschütze und Gelände: [Mission 1 und 2, ab Mission 3]
   faktor – Bosse und Wächter; mild – eigener Faktor je Boss: Goliath ist der erste; neuling – derselbe Faktor in Mission 1 (nicht im Endlosmodus)
   phase  – Abzug je Bossphase über der ersten, höchstens phaseMax Phasen
   min    – ziel: gezielte Schüsse und schmale Bahnen, rail: Railgun (trifft sofort auf ganzer Länge), voll: bildfüllende Angriffe, Wellen, Ringe und Dauerstrahlen */
(function () {
  'use strict';
  window.SP.ANSAGE = { alle: [0.85, 0.7], faktor: 0.65, mild: { goliath: 0.8 }, neuling: { goliath: 1 }, phase: 0.05, phaseMax: 3, min: { ziel: 0.35, rail: 0.48, voll: 0.55 } };
})();
