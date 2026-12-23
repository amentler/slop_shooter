/* Name des Spiels, Speicherschlüssel und Name der Exportdatei. Der Spielname steht sonst nur im festen Teil von index.html. */
(function () {
  'use strict';
  const SP = window.SP;

  SP.META = {
    name: 'Vektorglut',
    saveKey: 'vektorglut-save-v1',          // localStorage-Schlüssel des Spielstands (trägt trotz Format v3 die Endung -v1)
    oldSaveKeys: ['starfall-protocol-save-v1'],                        // frühere Schlüssel: werden gelesen, nie geschrieben
    brokenSuffix: '-defekt',                // unter saveKey + brokenSuffix wird ein unlesbarer Inhalt aufgehoben
    exportFile: 'vektorglut-spielstand.json'
  };
})();
