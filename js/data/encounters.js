/* Zusätzliche Begegnungen je Mission: neue Gegnertypen und Elitegegner. Wird beim Laden an die Wellen aus levels.js gehängt
   (gleiches Format; ein sechstes Feld 'elite' macht aus der Welle Elitegegner, SP.ARMS.elite). Neue Typen erscheinen zuerst
   in einer ruhigen Lücke allein, später im Verbund. */
(function () {
  'use strict';
  const SP = window.SP;
  const MORE = {
    truemmer: [[46, 'panzer', 1, 0, 0.5, 'elite']],
    nebel: [[11.5, 'elster', 1, 0, 0.1], [36.5, 'elster', 1, 0, 0.9], [44.5, 'schuetze', 1, 0, 0.5, 'elite'], [55, 'elster', 2, 1.5, 'v']],
    zitadelle: [[12, 'hueter', 1, 0, 0.5], [24, 'elster', 1, 0, 0.1], [28.5, 'panzer', 1, 0, 0.5, 'elite'], [57, 'schuetze', 1, 0, 0.5, 'elite']],
    guertel: [[9, 'koppler', 1, 0, 0.5], [30, 'hueter', 1, 0, 0.5], [34.5, 'elster', 1, 0, 0.9], [51, 'bollwerk', 1, 0, 0.5, 'elite'], [60.5, 'koppler', 1, 0, 0.5], [81.5, 'hueter', 1, 0, 0.5]],
    traeger: [[8, 'koppler', 1, 0, 0.5], [13.5, 'hueter', 1, 0, 0.3], [54, 'schuetze', 2, 1.2, 'v', 'elite'], [59.5, 'hueter', 2, 0.6, 'v'], [64.5, 'elster', 1, 0, 0.1]],
    schlund: [[8, 'koppler', 1, 0, 0.5], [21.5, 'schuetze', 1, 0, 0.5, 'elite'], [35, 'hueter', 1, 0, 0.5], [78.5, 'koppler', 2, 3, 'v'], [86, 'hueter', 2, 0.5, 'v'], [95, 'panzer', 1, 0, 0.5, 'elite'], [106, 'koppler', 1, 0, 0.5], [110, 'bollwerk', 1, 0, 0.5, 'elite']]
  };
  SP.LEVELS.forEach(function (L) { L.waves = L.waves.concat(MORE[L.id] || []); });
})();
