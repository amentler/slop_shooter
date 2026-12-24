/* Hintergrundwelten (HINTERGRUENDE.md 3): je Mission eine eigene Welt. Schlüssel ist die Missionskennung aus levels.js; fehlt
   einer Mission die Welt, zeigt background.js die einfache Kulisse in der Missionsfarbe.
     farben   Tiefe · Fläche · Licht · Bosskampf (ungedämpfte Grundtöne, der Helligkeitsdeckel sitzt in js/gfx/welt.js)
     weg      Reiseweg 0..1, je Etappe [von, bis] (gewählt über das Feld welt der Etappe, im Flug S.L.welt); der Stand innerhalb der Etappe folgt der Zeit
     buehne   Mitte und Halbmesser der dunklen Stelle hinter dem Boss */
(function () {
  'use strict';
  const SP = window.SP;
  /* Höchste Leuchtdichte der Kulisse (0 = Schwarz, 1 = Weiß): damit hat auch das dunkelste Rot der Gegnergeschosse überall mindestens
     3 : 1 gegen den Hintergrund; gegen den dunklen Saum, den jedes Geschoss trägt (enemy-shots.js), sind es mindestens 4,5 : 1.
     Ausgenommen sind Lichter und Linien unter 2 Einheiten: Sterne, Fenster, Planetenrand. WELT_RUHE: so viel dunkler ist die Feldmitte (je Welt änderbar: ruhe).
     Farben: kein Gold (Beute); wo die Welt rötlich ist, bleibt sie dunkel und stumpf gegen das leuchtende Rot bis Magenta der Gefahr. */
  SP.WELT_DECKEL = 0.0585;
  SP.WELT_RUHE = 0.35;
  SP.WELTEN = {
    truemmer:  { name: 'Ringfriedhof', farben: ['#0a1c34', '#2a78b8', '#a8e4ff', '#06121f'], weg: [[0, 1]], buehne: [200, 190, 190] },
    nebel:     { name: 'Gewitterdom', farben: ['#160a30', '#6a28b8', '#3fe0d4', '#0a0418'], blitz: '#7ff5ea', weg: [[0, 0.45], [0.45, 1]], buehne: [200, 200, 170] },
    zitadelle: { name: 'Stadt der Zitadelle', farben: ['#1c040c', '#7a1030', '#c81e46', '#100206'], ruhe: 0.5, weg: [[0, 0.5], [0.5, 1]], buehne: [200, 195, 170] }
  };
})();
