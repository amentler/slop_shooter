/* Resistenz der Bosse (js/game/resistenz.js) in der Messung. Läuft als Modus der Messseite:
     szenarien.ps1 -query "?m=res"
   ?m=res   nur rechnen: je Szenario der Stoff, den der Boss seiner Mission besser aushält, und der Anteil jedes Stoffs am möglichen Dauerschaden.
            „–“ = dort gilt die Regel nicht (Stufe 1 und 2, Schleichflug, Leihflug, Kernschmelze, Spiegelbild, Echo), „gemischt“ = kein Stoff klar vorn.
   Vorher und nachher misst ?m=k2 mit &set=RESISTENZ.minus:0 (ohne) gegen den Stand im Spiel; kampagne2.js schreibt dazu je Flug den Stoff und den
   abgehaltenen Schaden in die Tabelle. */
(function () {
  'use strict';
  window.BALMODI.res = function (T) {
    const SP = T.SP, Z = window.SZTEILE, X = SP.resistenz, R = SP.RESISTENZ, z = [['Szenario', 'Mission', 'Boss', 'resistent gegen', 'Anteil %'].concat(R.stoffe.map(function (s) { return s.id + ' %'; }))];
    Z.oeffnen(SP);
    SP.SZENARIEN.forEach(function (s) {
      SP.szenario.laden(s); const L = SP.LEVELS[s.m], l = X.lage(SP.shipLoadout(SP.shipStats(SP.save.ship))), g = X.gilt(L, SP.stufe(s.m), SP.SHIPS[SP.save.ship]);
      z.push([s.id, L.id, L.boss || '–', !g ? '–' : l.stoff || 'gemischt', Z.f0(100 * l.anteil)].concat(R.stoffe.map(function (q) { return l.je[q.id] ? Z.f0(100 * l.je[q.id] / l.summe) : ''; })));
    });
    T.log('Abzug ' + Z.f0(100 * R.minus) + ' % · Schwelle ' + Z.f0(100 * R.anteil) + ' % · ab Stufe ' + R.abStufe); Z.tabelle(T, z); return 'res';
  };
})();
