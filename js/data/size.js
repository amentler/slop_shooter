/* Größen im Flug: eine Stellschraube je Gruppe. 1 = ursprüngliche Größe, 0,84 = 16 % kleiner. Bild und Trefferfläche gehen
   zusammen; Spielfeld, Tempo, Abstände und Muster bleiben. Die Zahlen in den übrigen Daten (r der Gegner, size der Waffen,
   mounts der Schiffe) sind Größen vor diesem Faktor. Nachregeln: Zahl ändern, dann tools/groesse/mess.html (Überdeckung). */
(function () {
  'use strict';
  const SP = window.SP;
  SP.SIZE = {
    ship: 0.84,      // Spielerschiff, Wingmen, Schildringe; der Trefferkreis für Geschosse bleibt (gleiches Ausweichgefühl)
    foe: 0.84,       // Gegner samt Elitegegnern und Geschützen; eigene Schüsse treffen sie so breit wie zuvor (slack in combat.js)
    rock: 0.88,      // Meteoriten
    boss: 0.9,       // Bosse: dürfen imposant bleiben
    shot: 0.78,      // eigene Geschosse und Strahlen, nur das Bild: sie treffen so breit wie zuvor
    foeShot: 0.9,    // Gegnergeschosse
    drop: 0.9,       // Münzen, Kristalle, Upgrades (die Einsammelweite bleibt)
    /* Effekte: Leuchtflächen, Feuer, Funken, Rauch, Ringe. klein = Abschuss bis Radius 19, gross = darüber und die Ketten großer
       Gegner, hit = Treffer, Mündung, Strahlende. Kleine Gegner sind selbst schon um foe kleiner; beides multipliziert sich. */
    fx: { klein: 0.66, gross: 0.86, boss: 0.95, hit: 0.62, burn: 0.85 },
    /* Mindestgröße in CSS-Bildpunkten am Gerät: Durchmesser der Gegnergeschosse und Upgrades, Schrifthöhe im Flug.
       Nur Anzeige – auf sehr schmalen Handys wird größer gezeichnet als oben eingestellt. */
    min: { foeShot: 10, coin: 7, drop: 20, text: 10 }
  };
})();
