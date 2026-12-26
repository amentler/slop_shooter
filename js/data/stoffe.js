/* Eigenes Verhalten der vier Stoffe: Was Feuer, Eis, Elektro oder Licht enthält, lässt beim Treffer etwas im Feld zurück.
   Programm: js/game/stoffe.js, Zeichnung: js/gfx/stoffe.js. Nur Spielerwaffen; ein roher Stoff am Schiff (aura) hat es nicht.
   Der Schaden folgt aus dem Schaden je Sekunde der Waffe (w.dps), nicht aus dem Treffer: Schnellfeuer bekommt dadurch nicht mehr als ein schwerer Schuss.
     max    höchstens so viele zugleich im Bild, alle Waffen zusammen · je = höchstens so viele je Waffe
     takt   s: so oft lässt eine Waffe eines zurück · vorrat, lade = so viele auf einmal, bei gewöhnlichen und bei aufladenden Waffen
     boss   Anteil, den Bosse und Wächter vom Schaden bekommen
     flamme Brandfleck: t = Dauer, r = Radius auf Stufe 1 und 10, anteil = Schaden je Sekunde an jedem darin, sinkt = px je Sekunde nach unten.
            Ein neuer Treffer der Waffe in einem ihrer Flecken frischt ihn nur auf: Flecken einer Waffe stapeln sich nicht.
     eis    Kristall: reif = Sekunden bis er von selbst zerspringt, scharf = ab dann auch bei Berührung (nah = Radius dafür), n Splitter mit tempo und
            leben, jeder macht anteil Schaden und kühlt um kalt. Wer beim Zerspringen schon im Kristall steckt, bekommt keinen ab.
     blitz  Draht zwischen dem Getroffenen und seinem nächsten Nachbarn in weite px: t = Dauer, puls = Abstand der Schläge, anteil = Schaden je Sekunde an
            jedem, der ihn berührt (breit = halbe Breite). Fällt ein Ende, bleibt der Draht dort hängen; ab reisst px zerreißt er.
     licht  Prisma: n Strahlen brechen hinter dem Getroffenen auseinander (weit = Länge, winkel = zwischen ihnen), jeder macht anteil Schaden und
            blendet blind Sekunden; t = so lange sind sie zu sehen */
(function () {
  'use strict';
  const SP = window.SP;
  SP.STOFF = {
    boss: 0.5,
    flamme: { max: 10, je: 3, takt: 0.55, vorrat: 1, lade: 3, t: 2.4, r: [26, 40], anteil: 0.22, sinkt: 16 },
    eis: { max: 8, je: 3, takt: 0.9, vorrat: 1, lade: 3, reif: 1.3, scharf: 0.3, nah: 12, n: 6, tempo: 270, leben: 0.42, anteil: 0.09, kalt: 0.35 },
    blitz: { max: 10, je: 3, takt: 0.8, vorrat: 1, lade: 3, t: 1.6, weite: 190, reisst: 300, puls: 0.15, breit: 7, anteil: 0.2 },
    licht: { max: 6, je: 2, takt: 1.1, vorrat: 1, lade: 2, t: 0.34, n: 3, weit: [120, 170], winkel: 0.42, anteil: 0.16, blind: 0.7 },
    /* Farben: je Stoff kräftige Töne; jede erzeugte Waffe nimmt den, der sich von ihren Zutaten und Geschwistern am meisten abhebt (js/model/catalog.js).
       schuss = Projektile (Farbregel SP.PROJEKTIL), strahl = Strahlen und Flammen; kern = so viel bleibt von der Farbe der Waffe darunter */
    kern: 0.28,
    farbe: {
      flamme: { schuss: ['#ff5a14', '#ff8038', '#ff9d6e'], strahl: ['#ff6a00', '#ffa01e', '#ff4326'], hell: '#ffffff' },
      eis: { schuss: ['#38d2ff', '#a6f6ff', '#4f9dff'], strahl: ['#38d2ff', '#a6f6ff', '#4f9dff'], hell: '#dffaff' },
      blitz: { schuss: ['#9a52ff', '#c79bff', '#6a58ff'], strahl: ['#9a52ff', '#c79bff', '#6a58ff'], hell: '#eedcff' },
      licht: { schuss: ['#f2ffff', '#8dffdb', '#46f0b8'], strahl: ['#f2ffff', '#8dffdb', '#46f0b8'], hell: '#c8fff2' }
    },
    laser: '#c45aff',   // dorthin verschiebt sich die Farbe eines Lasers mit Zusätzen
    prisma: ['#6dffd0', '#86c2ff', '#c39bff'],   // Strahlen und Spur des Lichts: die drei Farben, die weder Münze noch Gegnerschuss sind
    text: {
      flamme: 'leaves burning patches that scorch whoever flies into them',
      eis: 'plants ice crystals that burst into freezing shards',
      blitz: 'strings a live wire between two enemies; whoever touches it gets shocked',
      licht: 'splits behind the target into three rays that blind enemies'
    }
  };
})();
