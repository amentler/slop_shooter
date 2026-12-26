/* Fenris in Mission 5, der Kettenhund: ein Kriegsschiff an zwei Ketten. Jede verlorene Kette ist eine Phase und macht ihn beweglicher.
   Verhalten: js/game/fenris.js, Bild: js/gfx/fenris.js. Gilt nur, wo die Mission kette: true trägt (js/data/aufstellung.js); in „The Hunt“ und im
   Endlosmodus fliegt der freie Fenris aus js/game/bosses-end.js. Längen in Pixel; mit H: Anteil der Feldhöhe. Zeiten in Sekunden. */
(function () {
  'use strict';
  const SP = window.SP;
  SP.FENRIS = {
    phasen: [0.6, 0.24],   // Lebensanteile, bei denen die erste und die zweite Kette reißt
    ort: 0.235,             // H: Höhe, auf der er steht
    pfeiler: { x: 20, y: 104 },
    /* Kette: n Punkte, dick = halbe Dicke für Treffer am Schiff, ziel = halbe Dicke für Schüsse; fest = Reichweite angekettet (H: so tief kommt sein Leib im Satz),
       lang = Reichweite an der letzten Kette (H), ruhe = hängende lose Kette (H), schlepp = nachgezogene Kette in Phase 3 (H) */
    kette: { n: 15, dick: 7, ziel: 13, fest: 0.45, lang: 0.47, ruhe: 0.26, schlepp: 0.38, mal: 1.35, dmg: 7, pause: 1.5 },
    wund: { x: 1.5, sek: [1.9, 1.5, 1.8] },   // nach dem Ruck: offen, Schaden mal x, so lange je Phase
    vor: { tempo: 660, warn: 0.95, splitter: 7, schritt: 0.23, v: 175 },          // Satz in die Kette; Splitter mit einer Lücke
    schwung: { tempo: 470, warn: 0.8, von: 1.12, bis: 0.1 },                     // Pendel um den Pfeiler, Winkel ab der Senkrechten
    schlag: { warn: 1.25, dauer: 0.5, folge: 0.35, ueber: 0.3, hoch: 0.2, max: 0.68, mehr: 40, y: 0.3, dmg: 15 },   // Kettenschlag: ueber = so weit am Ziel vorbei (Bogenmaß), hoch = Ausholwinkel über der Waagerechten, max = größte Länge (H)
    jagd: { tempo: 380, dreh: 4.2, warn: 0.9 },
    takt: { salve: 2.5, faecher: 2.7, vor: 5.2, gross: 3.3 }
  };
  SP.WIRKUNG.angriffe.fenrisKette = { art: 'stun', sek: 0.5, gross: true };
})();
