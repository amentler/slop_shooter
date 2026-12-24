/* Name des Spiels, Speicherschlüssel und Name der Exportdatei. Umbenennen heißt: nur name ändern. Seitentitel und
   Schriftzug leitet js/ui/titel.js davon ab. Schlüssel und Dateiname behalten den früheren Namen, damit alte Spielstände laden. */
(function () {
  'use strict';
  const SP = window.SP;

  SP.META = {
    name: 'Blastageddon',
    saveKey: 'vektorglut-save-v1',          // localStorage-Schlüssel des Spielstands (trägt trotz Format v3 die Endung -v1)
    oldSaveKeys: ['starfall-protocol-save-v1'],                        // frühere Schlüssel: werden gelesen, nie geschrieben
    brokenSuffix: '-defekt',                // unter saveKey + brokenSuffix wird ein unlesbarer Inhalt aufgehoben
    exportFile: 'vektorglut-spielstand.json'
  };
})();
