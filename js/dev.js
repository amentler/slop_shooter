/* Entwicklerparameter der Adresszeile, Selbsttest, Tonprüfung, Fingerabdruck. (Gerüst – der übrige Inhalt liegt bis zur
   Umstellung der Schnittstelle in main.js.)
     ?tab=werkbank      öffnet in der Werkstatt den Reiter lager | werkbank | haendler (auch: kaufen, rezepte). Ändert den
                        Spielstand nicht und zählt deshalb nicht zu den Parametern, die das Speichern abschalten. */
(function () {
  'use strict';
  const SP = window.SP;
  window.addEventListener('DOMContentLoaded', function () {   // läuft vor dem Start in main.js: die Werkstatt öffnet gleich mit diesem Reiter
    const t = new URLSearchParams(location.search).get('tab');
    if (t && SP.ui && SP.ui.wsTab) SP.ui.wsTab(t);
  });
})();
