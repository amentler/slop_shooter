/* Waffen gegen Schilde: Welche Waffe dringt durch, welche bricht? Folgt allein aus den enthaltenen Bausteinen (tg im Waffenprofil).
   Weil jede Fusion alle Bausteine ihrer Zutaten behält, vererbt sich beides von selbst. Ablauf im Flug: js/game/schild.js.
     Durchdringt Schilde – Scharfschützengewehr mit Laser (Railgun), mit Licht, mit Aufladen oder mit Feuer und Energieblase (Panzerbrecher)
     Schildbrecher      – alles mit Laser oder Licht doppelt, Elektro etwas; der Energiestrahl allein nicht */
(function () {
  'use strict';
  const SP = window.SP;
  SP.SCHILD = {
    brech: 2, elektro: 1.3,   // Schaden gegen Gegnerschilde
    block: 0.5,               // Anteil, der durch das geschlossene Bollwerk dringt
    huelle: 0.4,              // gegnerische Railgun: Anteil am eigenen Schild vorbei auf die Hülle
    laser: 1.5,               // gegnerische Strahlen: Schaden am eigenen Schild
    teil: 0.3, nach: 4, rate: 0.15, pause: 6, farbe: '#86a8ff'   // Vorgaben eines Gegnerschilds (sys.schildAn)
  };
  const KEINE = { dring: false, brech: 1 };
  /* tg = Bausteine der Waffe; ohne: einfacher Schaden */
  SP.schildArt = function (tg) {
    if (!tg) return KEINE;
    const dring = !!(tg.gewehr && (tg.laser || tg.licht || tg.lader || (tg.flamme && tg.blase)));
    return { dring: dring, brech: tg.laser || tg.licht ? SP.SCHILD.brech : tg.blitz ? SP.SCHILD.elektro : 1 };
  };
})();
