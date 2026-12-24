/* Hintergrundwelten (HINTERGRUENDE.md 3): je Mission eine eigene Welt. Schlüssel ist die Missionskennung aus levels.js; fehlt
   einer Mission die Welt, zeigt background.js die einfache Kulisse in der Missionsfarbe.
     farben   Tiefe · Fläche · Licht · Bosskampf (ungedämpfte Grundtöne, der Helligkeitsdeckel sitzt in js/gfx/welt.js)
     weg      Reiseweg 0..1, je Etappe [von, bis] (gewählt über das Feld welt der Etappe, im Flug S.L.welt); der Stand innerhalb der Etappe folgt der Zeit
     buehne   Mitte und Halbmesser der dunklen Stelle hinter dem Boss */
(function () {
  'use strict';
  const SP = window.SP;
  /* Höchste Leuchtdichte der Kulisse (0 = Schwarz, 1 = Weiß): damit hat auch das dunkelste Rot der Gegnergeschosse überall
     mindestens 4,5 : 1. Ausgenommen sind die Sterne (höchstens 1,6 Einheiten groß). */
  SP.WELT_DECKEL = 0.0144;
  SP.WELTEN = {
    truemmer:  { name: 'Ringfriedhof', farben: ['#0a1430', '#2f6be8', '#8fb4f0', '#050a1c'], weg: [[0, 1]], buehne: [200, 190, 190] },
    nebel:     { name: 'Gewitterdom', farben: ['#0b0820', '#4a2fa8', '#7a5ae0', '#060412'], blitz: '#3fe0d4', weg: [[0, 0.45], [0.45, 1]], buehne: [200, 200, 170] },
    zitadelle: { name: 'Stadt der Zitadelle', farben: ['#14040c', '#5a1030', '#ff2f5e', '#0a0206'], weg: [[0, 0.5], [0.5, 1]], buehne: [200, 195, 170] }
  };
})();
