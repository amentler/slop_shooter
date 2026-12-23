/* Name des Spiels, Speicherschlüssel und Name der Exportdatei. Der Spielname steht sonst nur im festen Teil von index.html. */
(function () {
  'use strict';
  const SP = window.SP;

  SP.META = {
    name: 'Starfall Protocol',
    saveKey: 'starfall-protocol-save-v1',   // localStorage-Schlüssel des Spielstands (trägt trotz Format v3 die Endung -v1)
    oldSaveKeys: [],                        // frühere Schlüssel: werden gelesen, nie geschrieben
    brokenSuffix: '-defekt',                // unter saveKey + brokenSuffix wird ein unlesbarer Inhalt aufgehoben
    exportFile: 'starfall-protocol-spielstand.json'
  };
})();
