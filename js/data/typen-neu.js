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
      koeder: { y: 42, r: 10, seh: 135, schnapp: 0.15, satt: 2.8, dmg: 17, hit: { wk: 'anglerBiss' } } }
  });
  SP.WIRKUNG.angriffe.danglerNetz = { art: 'slow', sek: 1.4 };
  SP.WIRKUNG.angriffe.anglerBiss = { art: 'hook', sek: 0.5 };
  /* Der Faden ist ein eigenes Ziel, aber kein Gegner der Kampagne: nicht aufzählbar, zählt nicht als Abschuss */
  Object.defineProperty(SP.ENEMIES, 'danglerfaden', { enumerable: false, value: { name: 'Thread', hp: 1, r: 4, speed: 0, ai: 'danglerfaden', credits: 0, color: '#d8dcff', solid: 'teil', mech: true } });

  const PROBE = { id: 'typen', probe: true, name: 'New Foes', desc: 'Meet the oddballs, one kind after another.', tint: '#8fd8a0', kulisse: 'guertel', boss: null, stages: undefined, stufe: 6,
    hpMul: 4.2, dmgMul: 5.6, creditMul: 42, reward: 0, first: 0, druck: null, terrain: [], einfluege: [],
    waves: [[1, 'puffer', 1, 0, 0.5], [6, 'puffer', 3, 0.9, 's'], [13, 'mine', 5, 0.3, 's'], [13.6, 'puffer', 3, 0.7, 'z'],
      [22, 'dangler', 1, 0, 0.35], [27, 'dangler', 3, 0.8, 's'], [31, 'drone', 8, 0.3, 's'], [36, 'dangler', 4, 0.5, 'z'], [38, 'puffer', 3, 0.8, 's'],
      [46, 'angler', 1, 0, 0.5], [52, 'angler', 2, 1.5, 'v'], [54, 'dangler', 2, 0.6, 's']] };
  SP.PROBEN.push({ id: 'pr-typen', art: 'probe', name: 'New Foes', eigen: true, sonder: true, m: 3, karte: PROBE });
})();
