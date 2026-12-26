/* Gegner mit Charakter für die Missionen ab Stufe 6: Man merkt sie sich an Gestalt und Mienenspiel. Nur Werte; Verhalten: js/game/typen-neu.js,
   Bild: js/gfx/typen-neu.js. Eigene Feldnamen statt fire, gun und blast: Keiner von ihnen schießt nach dem gewöhnlichen Takt.
   Die Probe „New Foes“ im Prüfstand zeigt sie nacheinander (SP.PROBEN). Muss vor js/data/aufstellung.js laden. */
(function () {
  'use strict';
  const SP = window.SP;
  Object.assign(SP.ENEMIES, {
    /* Kugelfisch. luft: je = Anteil Luft je Anteil verlorenen Lebens (nach Schaden, nicht nach Treffern) · voll = so viel größer ist er ganz aufgeblasen ·
         halt = Sekunden ohne Schaden, bis er die Luft ablässt · ab = Sekunden dafür · zaeh = um diesen Anteil treibt er aufgeblasen langsamer · duese = Schub beim Ablassen
       stacheln: von bis = Zahl im Ring, leer und voll aufgeblasen · wucht = Schaden an anderen Gegnern (mal hpMul); Minen zündet ein Stachel */
    puffer: { name: 'Puffer', hp: 24, r: 14, speed: 62, ai: 'puffer', credits: 12, color: '#b6dc52', rest: 'puffer',
      luft: { je: 1.35, voll: 2.14, halt: 1, ab: 0.9, zaeh: 0.5, duese: 95 }, stacheln: { von: 4, bis: 12, speed: 88, dmg: 11, wucht: 9 } },
    /* Spinne am Faden. seil: tief = Tiefe als Anteil der Feldhöhe [von, bis] · ruck, takt = so weit und so oft lässt sie sich herab · schwung = Ausschlag (Bogenmaß), dauer = Sekunden je
         Hin und Her · hang = Sekunden, bis sie wieder hochklettert, hoch = Tempo dabei
       netz: Klumpen am Umkehrpunkt, schräg nach unten zur Mitte · vor = Sekunden, in denen sie dafür die Beine anzieht
       sturz: Der Faden ist ab: v, g = Tempo und Beschleunigung, wucht = Schaden an Gegnern darunter (mal hpMul) */
    dangler: { name: 'Dangler', hp: 16, r: 13, speed: 70, ai: 'dangler', credits: 13, color: '#a08cff',
      seil: { tief: [0.2, 0.42], ruck: 44, takt: 0.42, schwung: 0.34, dauer: 3.4, hang: 9, hoch: 230 },
      netz: { schraeg: 0.42, speed: 120, dmg: 12, r: 6, vor: 0.55, hit: { wk: 'danglerNetz' } },
      sturz: { v: 420, g: 900, wucht: 26 } },
    /* Anglerfisch. koeder: y = so weit vor ihm hängt die falsche Münze, r = Berührung · seh = ab diesem Abstand wacht er auf und reißt das Maul auf · schnapp = Sekunden bis zum Biss ·
         satt = Sekunden Kauen, in denen er niemanden aufhält und kein Köder brennt */
    angler: { name: 'Angler', hp: 76, r: 24, speed: 44, ai: 'angler', credits: 38, color: '#5f8cff', rest: 'angler',
      koeder: { y: 42, r: 10, seh: 135, schnapp: 0.15, satt: 2.8, dmg: 17, hit: { wk: 'anglerBiss' } } },
    /* Papagei. kropf: offen, kauen, zu = Sekunden je Abschnitt · max = mehr Schüsse passen nicht hinein (er schluckt sie trotzdem) · rate = so viele zählt er höchstens je Sekunde: Dauerfeuer
         und Strahlen sind damit nicht schlechter dran als einzelne Schüsse · bleibt = Sekunden, bis er abfliegt
       spucke: Fächer nach unten, abstand = Winkel zwischen zweien (Bogenmaß), takt = Sekunden von einem zum nächsten */
    parrot: { name: 'Parrot', hp: 46, r: 18, speed: 78, ai: 'parrot', credits: 30, color: '#4fe07a',
      kropf: { offen: 2, kauen: 0.8, zu: 1.5, max: 9, rate: 9, bleibt: 17 }, spucke: { speed: 120, dmg: 11, abstand: 0.2, takt: 0.05 } },
    /* Kuckucksuhr. uhr: takt = Sekunden je Schlag (mit dem Takt der Etappe, wenn es einen gibt: vier Schläge je Takt), schritt = so weit rückt sie je Schlag vor · jeder vierte Schlag gehört dem Kuckuck
       feder: weit = so weit schnellt er nach unten, r = seine Größe, drin = Sekunden, die er draußen bleibt (nur dann ist die Uhr verwundbar), vor = so lange zittert vorher das Häuschen */
    cuckoo: { name: 'Cuckoo', hp: 52, r: 20, speed: 50, ai: 'cuckoo', credits: 34, color: '#d79a62',
      uhr: { takt: 1, schritt: 30 }, feder: { weit: 165, r: 10, drin: 1.5, vor: 0.9, dmg: 18, hit: { push: 1.1 } } },
    /* Gliederschiff. Leben, Größe und Credits gelten je Glied. zug: glieder = Zahl der Glieder, abstand = von Mitte zu Mitte, kurve = größter Ausschlag aus der Senkrechten (Bogenmaß),
         laenge = Weg je Schlinge, rand = ab diesem Abstand dreht es vom Rand weg, dreh = Bogenmaß je Sekunde
       bug: das Geschütz im vordersten Glied · takt = Sekunden von Schuss zu Schuss, vor = so lange glüht vorher das Rohr, neu = Sekunden, bis ein frei geschossenes Glied feuert,
         winkel = weiter als das neben der Senkrechten feuert es nicht */
    switchback: { name: 'Switchback', hp: 13, r: 11, speed: 60, ai: 'switchback', credits: 7, color: '#4fd4f0',
      zug: { glieder: 5, abstand: 25, kurve: 1.2, laenge: 400, rand: 70, dreh: 3 }, bug: { takt: 2.2, vor: 0.6, neu: 1.3, winkel: 0.8, speed: 135, dmg: 12, r: 5 } }
  });
  SP.WIRKUNG.angriffe.danglerNetz = { art: 'slow', sek: 1.4 };
  SP.WIRKUNG.angriffe.anglerBiss = { art: 'hook', sek: 0.5 };
  /* Der Faden ist ein eigenes Ziel, aber kein Gegner der Kampagne: nicht aufzählbar, zählt nicht als Abschuss */
  Object.defineProperty(SP.ENEMIES, 'danglerfaden', { enumerable: false, value: { name: 'Thread', hp: 1, r: 4, speed: 0, ai: 'danglerfaden', credits: 0, color: '#d8dcff', solid: 'teil', mech: true } });

  const PROBE = { id: 'typen', probe: true, name: 'New Foes', desc: 'Unknown types on approach, one kind after another.', tint: '#8fd8a0', kulisse: 'guertel', boss: null, stages: undefined, stufe: 6,
    hpMul: 4.2, dmgMul: 5.6, creditMul: 42, reward: 0, first: 0, druck: null, terrain: [], einfluege: [],
    waves: [[1, 'puffer', 1, 0, 0.5], [6, 'puffer', 3, 0.9, 's'], [13, 'mine', 5, 0.3, 's'], [13.6, 'puffer', 3, 0.7, 'z'],
      [22, 'dangler', 1, 0, 0.35], [27, 'dangler', 3, 0.8, 's'], [31, 'drone', 8, 0.3, 's'], [36, 'dangler', 4, 0.5, 'z'], [38, 'puffer', 3, 0.8, 's'],
      [46, 'angler', 1, 0, 0.5], [52, 'angler', 2, 1.5, 'v'], [54, 'dangler', 2, 0.6, 's'],
      [64, 'parrot', 1, 0, 0.5], [71, 'parrot', 2, 0.8, 'v'], [74, 'drone', 6, 0.3, 'r'],
      [84, 'cuckoo', 1, 0, 0.5], [92, 'cuckoo', 3, 0.4, 's'], [98, 'parrot', 1, 0, 0.5], [99, 'puffer', 3, 0.8, 's'], [102, 'dangler', 2, 0.6, 'v'],
      [112, 'switchback', 1, 0, 0.5], [121, 'switchback', 2, 1.4, 'v'], [124, 'glutling', 5, 0.4, 's']] };
  SP.PROBEN.push({ id: 'pr-typen', art: 'probe', name: 'New Foes', eigen: true, sonder: true, m: 3, karte: PROBE });
})();
