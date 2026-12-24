/* Name des Spiels, Speicherschlüssel und Name der Exportdatei. Umbenennen heißt: name hier und <title> in
   index.html ändern (steht dort fest für Linkvorschau und Lesezeichen; js/tests/titel.js prüft, dass beide gleich sind).
   Schriftzug und Exportdatei folgen aus name. Die Schlüssel behalten den früheren Namen, damit alte Spielstände laden. */
(function () {
  'use strict';
  const SP = window.SP;

  SP.META = {
    name: 'Blastageddon',
    saveKey: 'vektorglut-save-v1',          // localStorage-Schlüssel des Spielstands (trägt trotz Format v3 die Endung -v1)
    oldSaveKeys: ['starfall-protocol-save-v1'],                        // frühere Schlüssel: werden gelesen, nie geschrieben
    brokenSuffix: '-defekt',                // unter saveKey + brokenSuffix wird ein unlesbarer Inhalt aufgehoben
    exportFile: ''                          // Name der Exportdatei, unten aus name gebildet; der Import liest jede Datei, gleich wie sie heißt
  };
  SP.META.exportFile = SP.META.name.toLowerCase().replace(/\s+/g, '-') + '-spielstand.json';
})();
