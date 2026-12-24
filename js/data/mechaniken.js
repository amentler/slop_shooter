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
    }
  };
  /* Proben im Prüfstand (SP.PROBEN, js/game/mech.js) und ?mech=: Stärke wie in Mission idx (ab 0). mal = so oft kommt der Baustein, takt = Sekunden dazwischen je Stufe; wellen = Begleitung */
  SP.MECH_PROBE = {
    idx: 6,
    mauer: { mal: 3, takt: [20, 26], wellen: [[7, 'drone', 4, 0.5, 's'], [14, 'jaeger', 3, 0.5, 's'], [28, 'schuetze', 2, 0.5, 'v'], [36, 'drone', 6, 0.35, 's'], [50, 'jaeger', 4, 0.4, 'r']] }
  };

  /* Gelände-Gegner der Bausteine (Felder wie in js/data/world.js). mech: zählt nicht als Abschuss und steht bei selbstzielenden Waffen hinten an;
     rang = so viel weiter weg gilt er für sie; die Regel bei Berührung (nah) setzt die Datei des Bausteins */
  Object.assign(SP.ENEMIES, {
    platte: { name: 'Wall Plate', hp: 45, r: 15, speed: 0, ai: 'platte', credits: 12, color: '#ff9a4d', solid: 'wand', mech: true, rang: 4 }
  });
  Object.assign(SP.TERRAIN.warn, { mauer: 'WALL AHEAD' });
})();
