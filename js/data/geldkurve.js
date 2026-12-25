/* Geldkurve (GELDKURVE.md): wie viel Geld man vor welchem Platz der Kampagne haben soll. Nur Werte; Rechnung: js/model/geldkurve.js.
   Der Verdienst wird nicht hier eingestellt, sondern in den Missionen (creditMul, reward, first), an den Bossen (credits) und in SP.RUN.
   Der Selbsttest (js/tests/geldkurve.js) meldet, wenn beides auseinanderläuft.
     sieg    Soll je Platz: Münzen, Prämie und Erstbonus des ersten Siegs. Das ist das X der jeweiligen Mission.
     bis     so viele Plätze sind so eingestellt
     spiel   erlaubte Abweichung der gerechneten Einnahmen vom Soll
     quote   Anteil der Münzen aus den Wellen, den ein durchschnittlicher Spieler einsammelt, je Platz (gemessen, GELDKURVE.md)
     fehl    so weit kommt ein gescheiterter Flug im Mittel in seiner letzten Etappe (Anteil ihrer Münzen)
     wieder  Anteil des ersten Siegs, den eine Wiederholung mindestens bringen muss
     friede, gang, echo   Quellen ohne Wellenliste: Anteil der Flüge durch die Schlafenden Riesen, in denen niemand erwacht · Anteil der Beute im Kraftwerk, an der man vorbeikommt ·
             Münzen eines Siegs über Echo vor creditMul (gemessen)
     neben   Achievements bis einschließlich Platz 6, zusammen [von, bis]; nicht eingerechnet, sie heben die Kurve um wenige Prozent */
(function () {
  'use strict';
  const SP = window.SP;
  SP.GELDKURVE = { sieg: [25000, 41000, 66000, 107000, 172000, 278000, 450000, 720000, 1100000, 1500000, 2000000], bis: 11, spiel: 0.12, friede: 0.6, gang: 0.6, echo: 2300,
    quote: [0.7, 0.85, 0.88, 0.88, 0.9, 0.9], fehl: 0.75, wieder: 0.85, neben: [9000, 24000] };
})();