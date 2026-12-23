/* Entwicklerparameter der Adresszeile, Selbsttest, Tonprüfung, Fingerabdruck. (Gerüst – der übrige Inhalt liegt bis zur
   Umstellung der Schnittstelle in main.js.)
     ?tab=werkbank      öffnet in der Werkstatt den Reiter lager | werkbank | haendler (auch: kaufen, rezepte). Ändert den
                        Spielstand nicht und zählt deshalb nicht zu den Parametern, die das Speichern abschalten.
     ?schiffe=1         klappt in der Werkstatt die Leiste der besessenen Schiffe auf (ebenso ohne Wirkung auf den Spielstand)
     ?drag=w|lader:1    Standbild des Ziehens in der Werkstatt: Fassungen, in die die Quelle (w|<Waffe> oder s|<Eintrag>)
                        nicht passt, sind abgedunkelt, und der Grund der ersten steht in der Bucht. Braucht ?view=werkstatt. */
(function () {
  'use strict';
  const SP = window.SP;
  window.addEventListener('DOMContentLoaded', function () {   // läuft vor dem Start in main.js: die Werkstatt öffnet gleich mit diesem Reiter
    const t = new URLSearchParams(location.search).get('tab');
    if (t && SP.ui && SP.ui.wsTab) SP.ui.wsTab(t);
    const q = new URLSearchParams(location.search);
    if (q.get('schiffe') && SP.ui && SP.ui.wsShips) SP.ui.wsShips(true);
    if (q.get('drag') && SP.ui && SP.ui.wsDrag) window.setTimeout(function () { SP.ui.wsDrag(q.get('drag')); }, 0);   // nach dem Start in main.js: die Ansicht steht dann
  });
})();
