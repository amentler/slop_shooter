/* Einflüge: zusätzliche Gruppen und Formationen, die von oben, von der Seite und von hinten kommen (GEGNER.md 3.4). Nur Werte;
   Programm: js/game/einfluege.js, Bild: js/gfx/einfluege.js.
   Bausteine: Jede Etappe trägt ihre Gruppen selbst im Feld einfluege (js/data/levels.js, Mission ohne Etappen: an der Mission; ebenso ein fertiger
   Plan des Endlosmodus). Eine Zeile braucht nichts aus ihrer Mission, sie wandert mit der Etappe oder einzeln in jede andere:
     [Zeit ab Etappenbeginn, Bahn, Gegnertyp, Anzahl, Ort, Höhe]          (SP.ENEMY_MORE gilt hier nicht)
   Ort: 'l' von links, 'r' von rechts, 'b' je zur Hälfte von beiden Seiten · oben: Spalte 0..1 · heck: 'schiff' (abwechselnd Spalte des
   Schiffs und eine freie), 'rand' (links und rechts), 'treppe' (quer über das Feld), 'mitte' (für Engen).
   Höhe: Anteil der Feldhöhe, auf der die Gruppe hereinkommt; ohne Angabe die der Bahn. Liegt dort Gelände, weicht sie aus oder wartet.
   Bahnen: keil, kette – von oben · quer – Keil quer durchs Bild · welle – Schlangenlinie quer · schraeg – Keil schräg nach unten ·
     bogen – herein, Kehre nach oben, auf derselben Seite hinaus · schleife – Überschlag in der Mitte ·
     sturz – fächert oben auf und stürzt · zange – dasselbe von beiden Seiten · schwenk – Reihe oben, dort wie ihr Typ ·
     aufstieg – von schräg unten seitlich hoch, dann von oben herab · heck – von hinten auf markierter Bahn, dann vor das Schiff */
(function () {
  'use strict';
  const SP = window.SP;
  /* v     – Tempo der Bahnen (mal SP.ENEMY_SPEED und SP.FOE.flug); vor – Grundzeit der Randmarke vor seitlichen Einflügen (SP.ANSAGE)
     abstand – Lücke zwischen zwei Gegnern einer Kette, breit – seitlicher Versatz im Keil
     leben – Faktor auf das Leben je Mission (die letzte Zahl gilt weiter)
     heck  – every: Sekunden zwischen zwei Bahnen, halten: Sekunden vor dem Schiff, bevor er wie sein Typ weiterfliegt, zieht: so weit folgt er dabei dem Schiff
     voll  – so viele Gegner bzw. Geschosse im Bild: dann wartet die Gruppe, höchstens warte Sekunden (auf freies Gelände immer)
     warteTor – länger wartet keine Gruppe auf ein Schließtor; dann kommt sie und hält davor (js/game/mech-schott-gegner.js) */
  SP.EINFLUG = {
    v: 95, vor: 0.8, abstand: 40, breit: 24, leben: [0.8, 0.8, 0.9, 1], heck: { every: 0.7, halten: 2.6, zieht: 60 }, voll: 24, vollGeschosse: 70, warte: 6, warteTor: 2.5,
    bahn: {
      keil: { von: 'oben' }, kette: { von: 'oben' }, quer: { hoch: 0.24 }, welle: { hoch: 0.27 }, schraeg: { hoch: 0.08 }, bogen: { hoch: 0.42 },
      schleife: { hoch: 0.36 }, sturz: { hoch: 0.11 }, zange: { hoch: 0.13 }, schwenk: { hoch: 0.12 }, aufstieg: { hoch: 0.56, stumm: true }, heck: { von: 'hinten' }
    }
  };
  /* Zeile einer Etappe als Gelände der Engine (js/game/terrain.js) */
  SP.einflugAus = function (q) { return { kind: 'einflug', t: q[0], bahn: q[1], typ: q[2], n: q[3], ort: q[4], hoch: q[5] }; };
})();
