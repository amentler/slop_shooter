/* Hintergrundwelten (HINTERGRUENDE.md 3): je Mission eine eigene Welt. Schlüssel ist die Missionskennung aus levels.js; fehlt
   einer Mission die Welt, zeigt background.js die einfache Kulisse in der Missionsfarbe.
     farben   Tiefe · Fläche · Licht · Bosskampf (ungedämpfte Grundtöne, der Helligkeitsdeckel sitzt in js/gfx/welt.js)
     weg      Reiseweg 0..1, je Etappe [von, bis] (gewählt über das Feld welt der Etappe, im Flug S.L.welt); der Stand innerhalb der Etappe folgt der Zeit
     grenze   Ort der Dämmerungsgrenze je Etappe, solange das Spiel keine eigene zeigt (450 = ganz Tag, -50 = ganz Nacht)
     tiefe    0..1: so weit sinken dunkle Stellen auf echtes Schwarz (mehr Kontrast, ohne dass das Helle heller wird)
     buehne   Mitte und Halbmesser der dunklen Stelle hinter dem Boss */
(function () {
  'use strict';
  const SP = window.SP;
  /* Höchste Leuchtdichte der Kulisse (0 = Schwarz, 1 = Weiß). Die Gegnergeschosse trägt vor allem ihr dunkler Saum (enemy-shots.js,
     4,5 : 1). Gegen den Hintergrund hat auch ihre dunkelste Farbe in der Spielfeldmitte mindestens 3 : 1, am Rand und oben 2 : 1:
     dafür sinkt der Deckel zur Mitte um WELT_RUHE (je Welt änderbar: ruhe). Ausgenommen sind Lichter und Linien unter 2 Einheiten.
     Farben: kein Gold (Beute); wo die Welt rötlich ist, bleibt sie dunkel und stumpf gegen das leuchtende Rot bis Magenta der Gefahr. */
  SP.WELT_DECKEL = 0.13;
  SP.WELT_RUHE = 0.6;
  SP.WELTEN = {
    truemmer:  { name: 'Ringfriedhof', farben: ['#0a1c34', '#2a78b8', '#a8e4ff', '#06121f'], weg: [[0, 1]], buehne: [200, 190, 190] },
    nebel:     { name: 'Gewitterdom', farben: ['#160a30', '#6a28b8', '#3fe0d4', '#0a0418'], blitz: '#7ff5ea', weg: [[0, 0.45], [0.45, 1]], buehne: [200, 200, 170] },
    zitadelle: { name: 'Rostland', farben: ['#1a0c0a', '#7a3428', '#a8605a', '#0e0606'], ruhe: 0.62, weg: [[0, 0.5], [0.5, 1]], buehne: [200, 195, 170] },
    guertel:   { name: 'Geknackter Planet', farben: ['#1a100c', '#96603f', '#a03216', '#0d0706'], tiefe: 0.6, weg: [[0, 0.45], [0.45, 1]], buehne: [200, 175, 120] },
    traeger:   { name: 'Im Leib', farben: ['#03141a', '#1c6a62', '#5fae8a', '#020b0e'], ruhe: 0.78, weg: [[0, 0.33], [0.33, 0.66], [0.66, 1]], buehne: [200, 190, 150] },
    schlund:   { name: 'Das Loch', farben: ['#0a0a0e', '#d26a4a', '#ffe2d6', '#000000'], tiefe: 0.75, weg: [[0, 0.33], [0.33, 0.66], [0.66, 1]], buehne: [200, 190, 150] },
    spiegelmeer: { name: 'Polarlichtsee', farben: ['#06161c', '#2f8f8a', '#8ff0d0', '#030a0e'], tiefe: 0.5, weg: [[0, 0.33], [0.33, 0.66], [0.66, 1]], buehne: [200, 190, 150] },
    zwielicht: { name: 'Dämmerungsgrenze', farben: ['#1c0704', '#b8482a', '#2e5cc4', '#040a20'], weg: [[0, 0.33], [0.33, 0.66], [0.66, 1]], grenze: [450, -50, 200], tiefe: 0.5, buehne: [200, 190, 150] },
    treibjagd: { name: 'Schwefelschlucht', farben: ['#14150b', '#6a6c36', '#b0ae72', '#0a0b06'], ruhe: 0.66, tiefe: 0.4, weg: [[0, 0.33], [0.33, 0.66], [0.66, 1]], buehne: [200, 190, 160] },
    herzwerk:  { name: 'Weltenuhr', farben: ['#04181d', '#1f5662', '#a69486', '#020a0d'], ruhe: 0.66, tiefe: 0.6, weg: [[0, 0.33], [0.33, 0.66], [0.66, 1]], buehne: [200, 195, 165] },
    schleich:  { name: 'Stille Tiefe', farben: ['#040716', '#2c2a68', '#3aa8b0', '#03050e'], tiefe: 0.6, weg: [[0, 1]], buehne: [200, 190, 160] },   // Schleichflug
    echo:      { name: 'Gedächtnis', farben: ['#1c0e16', '#6e3a40', '#b98474', '#10080d'], ruhe: 0.62, tiefe: 0.55, weg: [[0, 1]], buehne: [200, 190, 160] }   // Probe Echo
  };
})();
