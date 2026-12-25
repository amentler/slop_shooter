/* Resistenz der Bosse: Ein Boss hält den Stoff besser aus, mit dem der Spieler in diesem Flug den meisten Dauerschaden anrichten könnte.
   Nur Werte; Regeln: js/game/resistenz.js, Bild: js/gfx/resistenz.js, Anzeige und Missionsvorschau: js/ui/resistenz.js.
     minus   – so viel weniger Schaden richtet der resistente Stoff am Boss an
     anteil  – ab diesem Anteil am möglichen Dauerschaden aller eingebauten Waffen liegt ein Stoff klar vorn; darunter gibt es keine Resistenz
     abStufe – erst ab dieser Stufe der Mission (S.stufe); davor lernt man noch die Waffen kennen
     ohne    – Karten mit eigener Regel (Merkmal am Level) bleiben ausgenommen:
               spiegel – das Leben des Spiegelbilds folgt schon dem Dauerschaden des Spielers
               echo, anlage – Matriarchin im Echo und Janus in der Kernschmelze haben ihre eigene Trefferregel und ein festes Leben
               herde   – der Schleichflug hat keinen Boss
               Ebenso ausgenommen: Leihflugzeuge der Sondereinsätze (die Bewaffnung ist vorgegeben, niemand kann gemischt rüsten) und das Testgelände.
     stoffe  – Einteilung der Waffen nach ihren Bausteinen (tg im Waffenprofil), in Rangfolge: Bei Gleichstand gewinnt der frühere.
               aus = Bausteine, die den Stoff tragen; roh = Rohstoff. Steckt ein Rohstoff in der Waffe, zählt nur er; mehrere Rohstoffe teilen sich ihren
               Schaden zu gleichen Teilen (Hitzestrahl: halb Feuer, halb Licht). Ohne Rohstoff zählt der Träger (Energieblase, Energiestrahl, Stoßwelle),
               sonst ist es eine Kugel. name = Wort im Spiel, wort = Wort im Flugbericht.
     brand   – Stoff, zu dem das Brennen zählt (der stärkste Brand kommt zum Dauerschaden dazu)
     zeigen  – Trefferrückmeldung in Sekunden: wort = Abstand der Einblendung am Boss, klang = Abstand des Klangs, nach = so lange leuchten die Platten nach;
               ansage = so lange steht die Ansage beim Auftritt mindestens */
(function () {
  'use strict';
  const SP = window.SP;
  SP.RESISTENZ = {
    minus: 0.4, anteil: 0.35, abStufe: 3,
    ohne: ['spiegel', 'echo', 'anlage', 'herde'],
    stoffe: [
      { id: 'feuer', name: 'FIRE', wort: 'Feuer', farbe: '#ff8a2e', aus: ['flamme'], roh: true },
      { id: 'blitz', name: 'LIGHTNING', wort: 'Blitz', farbe: '#c79bff', aus: ['blitz'], roh: true },
      { id: 'licht', name: 'LIGHT', wort: 'Licht', farbe: '#fff0a0', aus: ['laser', 'licht'], roh: true },
      { id: 'eis', name: 'ICE', wort: 'Eis', farbe: '#9be8ff', aus: ['eis'], roh: true },
      { id: 'energie', name: 'ENERGY', wort: 'Energie', farbe: '#4de4ff', aus: ['blase', 'strahl'] },
      { id: 'druck', name: 'SHOCKWAVE', wort: 'Druck', farbe: '#6cf5b8', aus: ['stoss'] },
      { id: 'kugel', name: 'KINETIC', wort: 'Kugel', farbe: '#b9c6e2', aus: [] }
    ],
    brand: 'feuer',
    zeigen: { wort: 1.2, klang: 0.4, nach: 0.45, ansage: 3.4 }
  };
})();
