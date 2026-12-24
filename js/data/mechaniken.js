/* Spielbausteine (MECHANIKEN.md 3 und 8): Werte von Mauer, Schließtor, Treibstofftanks und Geschosswand. Regeln: js/game/mech*.js.
   Gesetzt wird ein Baustein mit einer Zeile in terrain: [...] einer Mission oder eines Sondereinsatzes:
     { kind: 'mauer', t: 20, stufe: 2 }          ab Sekunde 20 des Flugs; x = Ort als Anteil der Feldbreite, ohne x wählt der Baustein selbst
     { kind: 'schott', boss: 12, wieder: 30 }    12 s nach dem Auftritt des Bosses, danach alle 30 s, solange er lebt
   Jeder Wert aus stufen lässt sich in der Zeile überschreiben, z. B. { kind: 'mauer', t: 20, stufe: 1, tempo: 40 }. */
(function () {
  'use strict';
  const SP = window.SP;
  SP.MECH = {
    /* Mauer: fünf Platten über die ganze Breite. abstand = Weg zwischen zwei Mauern, riss und dick = Leben der Platten mal hpMul, warn = Ansage bis zum
       Eintritt, zerfall = Feldhöhe (Anteil), auf der die Rissplatte ihr Leben von selbst verliert, geld = Grundwert der Münzen, geschuetz = auf der letzten Mauer */
    mauer: {
      name: 'Wall', typ: 'platte', warn: 1.2, n: 5, h: 28, zerfall: [0.3, 0.75], ram: 8, geld: { riss: 12, dick: 22, kiste: 22 },
      stufen: {
        1: { name: 'light', satz: 'one wall, one plate is cracked', mauern: 1, abstand: 0, riss: 45, dick: 130, tempo: 50, geschuetz: 0 },
        2: { name: 'medium', satz: 'two walls, the second one carries a turret', mauern: 2, abstand: 260, riss: 45, dick: 130, tempo: 55, geschuetz: 1 }
      }
    },
    /* Schließtor: gasse = Breite der immer offenen Gasse am Rand, kante = hier endet die feste Wand und schlägt der Flügel an, mitte = Öffnung des Takttors,
       streifen = Feldhöhe (Anteil), ab der die Streifen blinken, vor = so lange vor der Fahrt, fahrt = Sekunden bis zu (nicht kürzer: Rechnung in MECHANIKEN.md 3.2),
       takt: vor = so früh ist es offen, bevor es den Startplatz des Schiffs erreicht; muenzen, geld = Münzen hinter der Öffnung und Grundwert je Münze */
    schott: {
      name: 'Closing Gate', typ: 'schott', h: 24, gasse: 76, kante: 200, mitte: 120, streifen: 0.25, vor: 1, ram: 8, muenzen: 5, geld: 8,
      takt: { offen: 2.8, fahrt: 0.6, zu: 1.2, vor: 0.4 },
      stufen: {
        1: { name: 'single', satz: 'one gate, a green lane stays open', tore: 1, abstand: 0, tempo: 60, fahrt: 4 },
        2: { name: 'pulsing', satz: 'opens and closes in a steady rhythm', tore: 1, abstand: 0, tempo: 60, takt: 1 },
        3: { name: 'double', satz: 'two gates, lanes on opposite sides', tore: 2, abstand: 320, tempo: 60, fahrt: 4 }
      }
    },
    /* Treibstofftanks: scharf = ab dieser Feldhöhe (Anteil) zu treffen, lunte = Sekunden vom Treffer bis zur Explosion, radius = gezeichneter Wirkungskreis, schaden = an Gegnern (mal hpMul), eigen = am Schiff (mal dmgMul),
       kette = so viele Tanks zündet eine Auslösung höchstens, nachbild = so lange ist die Explosion zu sehen; liste = [Sekunde, Ort als Anteil der Breite] */
    tank: {
      name: 'Fuel Tank', typ: 'tank', scharf: 0.2, lunte: 0.6, radius: 90, schaden: 42, eigen: 6, kette: 6, nachbild: 0.35,
      stufen: {
        1: { name: 'scattered', satz: 'single tanks drift by, shoot them near enemies', tempo: 50, liste: [[0, 0.25], [2.5, 0.7], [5, 0.45]] },
        2: { name: 'chain', satz: 'five tanks close together set each other off', tempo: 55, liste: [[0, 0.24], [0.6, 0.4], [1.2, 0.24], [1.2, 0.56], [1.8, 0.4]] }
      }
    },
    /* Geschosswand: abstand = Weg zwischen zwei Geschossen, r = ihr Radius (vor dem Faktor 0,9 aus eShot; klein genug für die Schockwelle, SP.STOSS.stoss.schuss),
       warn = Ansage mindestens, reserve = so lange ist die Welle spätestens vor dem Aufprall wieder geladen, vor = Abstand zum Startplatz, bei dem gerechnet wird,
       reicht = so weit muss eine Welle reichen, schaden = Anteil von Hülle und Schild, einmal je Wand */
    wand: {
      name: 'Bullet Wall', typ: 'wand', hinweis: 'Your shockwave tears a gap', abstand: 13, r: 5.6, warn: 1.2, reserve: 1.2, vor: 60, reicht: 100,
      stufen: { 1: { name: 'closed', satz: 'no way around: tear a gap with a charged wave', tempo: 95, schaden: 0.17 } }
    }
  };
  /* Proben im Prüfstand (SP.PROBEN, js/game/mech.js) und ?mech=: Stärke wie in Mission idx (ab 0). mal = so oft kommt der Baustein, takt = Sekunden dazwischen je Stufe; wellen = Begleitung */
  SP.MECH_PROBE = {
    idx: 6,
    mauer: { mal: 3, takt: [20, 26], wellen: [[7, 'drone', 4, 0.5, 's'], [14, 'jaeger', 3, 0.5, 's'], [28, 'schuetze', 2, 0.5, 'v'], [36, 'drone', 6, 0.35, 's'], [50, 'jaeger', 4, 0.4, 'r']] },
    schott: { mal: 4, takt: [15, 15, 20], wellen: [[8, 'drone', 4, 0.5, 's'], [23, 'jaeger', 3, 0.5, 's'], [38, 'schuetze', 2, 0.5, 'v'], [52, 'drone', 6, 0.35, 's']] },
    tank: { mal: 3, takt: [18, 16], wellen: [[2, 'drone', 8, 0.4, 's'], [6, 'jaeger', 4, 0.5, 's'], [18, 'schuetze', 3, 0.6, 's'], [22, 'drone', 10, 0.3, 's'], [36, 'panzer', 2, 0.6, 'v'], [40, 'jaeger', 6, 0.4, 's']] },
    wand: { mal: 3, takt: [18], leih: 'ez-morgenstern', wellen: [[4, 'drone', 6, 0.3, 's'], [13, 'jaeger', 4, 0.4, 's'], [22, 'drone', 8, 0.3, 's'], [31, 'kamikaze', 6, 0.2, 's']] }   // leih: fliegt mit dem Flugzeug dieses Sondereinsatzes
  };

  /* Gelände-Gegner der Bausteine (Felder wie in js/data/world.js). mech: zählt nicht als Abschuss und steht bei selbstzielenden Waffen hinten an;
     rang = so viel weiter weg gilt er für sie; die Regel bei Berührung (nah) setzt die Datei des Bausteins */
  Object.assign(SP.ENEMIES, {
    platte: { name: 'Wall Plate', hp: 45, r: 15, speed: 0, ai: 'platte', credits: 12, color: '#ff9a4d', solid: 'wand', mech: true, rang: 4 },
    tank: { name: 'Fuel Tank', hp: 30, r: 14, speed: 0, ai: 'tank', credits: 8, color: '#ff8a3d', solid: 'tank', mech: true, rang: 2 }
  });
  Object.assign(SP.TERRAIN.warn, { mauer: 'WALL AHEAD', schott: 'GATE CLOSING', tank: 'FUEL TANKS', wand: 'BULLET WALL' });
})();
