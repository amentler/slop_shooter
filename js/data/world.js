/* Gegner, Bosse und Gelände-Regeln. */
(function () {
  'use strict';
  const SP = window.SP;

  /* ---------- Gegner ----------
     ai = Bewegungsart (straight | sine | hover | home in update, alle weiteren in enemyAI; beides in js/game/core.js).
     Zusatzfelder der neuen Typen:
       gun   – eigene Schussfolge der KI (every s, speed)        lay  – legt Gegner des Typs type ab (every s, höchstens max)
       guard – Schild: up s undurchdringlich, dann down s offen   split – zerfällt beim Abschuss in n Gegner des Typs type
       bay   – stößt je Start zwei Gegner des Typs type aus       fuse/blast – Mine: Zündzeit s, dann n Geschosse im Kreis
       hit – Wirkung auf das Schiff { push, stun, root }: am Gegner
               beim Zusammenstoß, in fire, gun und blast beim Treffer; dort auch dmg (ohne Angabe 10) und r (4,5)
       solid – wird als gefüllte Fläche gezeichnet (Meteorit, Geschütz) statt als Vektorlinie                       */
  SP.ENEMIES = {
    drone:    { name: 'Drone',   hp: 7,   r: 13, speed: 105, ai: 'straight', credits: 5,  color: '#ff5566' },
    jaeger:   { name: 'Fighter',    hp: 20,  r: 14, speed: 85,  ai: 'sine',     credits: 10, color: '#ff9a3d', fire: { every: 2.9, type: 'down', speed: 160 } },
    schuetze: { name: 'Gunner',  hp: 36,  r: 16, speed: 100, ai: 'hover',    credits: 16, color: '#ff4dc4', fire: { every: 2.5, type: 'aim',  speed: 170, dmg: 12 } },
    kamikaze: { name: 'Kamikaze', hp: 10,  r: 12, speed: 175, ai: 'home',     credits: 9,  color: '#ff6a3d', hit: { push: 0.7 } },
    panzer:   { name: 'Tank',   hp: 110, r: 22, speed: 45,  ai: 'straight', credits: 40, color: '#a97dff', fire: { every: 3.3, type: 'fan3', speed: 145, dmg: 18, r: 6.5, hit: { push: 0.8 } }, hit: { push: 1 } },
    /* Querläufer: fliegt seitlich ein, kreuzt das Feld und lässt dabei Geschosse senkrecht fallen. Spalte < 0,5 = von links;
       je näher die Spalte an der Mitte, desto tiefer die Bahn. */
    querlaeufer: { name: 'Strafer', hp: 14, r: 13, speed: 150, ai: 'cross',   credits: 12, color: '#ff7a5a', gun: { every: 0.9, speed: 150 } },
    /* Minenleger: pendelt langsam abwärts und setzt Minen ab. Minen treiben, blinken vor der Zündung und lassen sich abschießen. */
    minenleger:  { name: 'Minelayer', hp: 55, r: 17, speed: 48,  ai: 'layer',   credits: 26, color: '#ffb84d', lay: { type: 'mine', every: 2.3, max: 5 } },
    mine:        { name: 'Mine',       hp: 6,  r: 9,  speed: 26,  ai: 'mine',    credits: 1,  color: '#ff3d8a', fuse: 4.5, blast: { n: 8, speed: 110, dmg: 14, hit: { stun: 0.4 } }, hit: { stun: 0.5 } },
    /* Bollwerk: Schild hält alles ab; öffnet ihn zum Feuern (Dreierfächer) und ist dann verwundbar. */
    bollwerk:    { name: 'Bulwark',   hp: 44, r: 17, speed: 90,  ai: 'bulwark', credits: 28, color: '#8fb4ff', guard: { up: 2.6, down: 2.4 }, gun: { speed: 150 } },
    /* Spalter: zerbricht beim Abschuss in zwei schnelle Scherben, die auseinanderstieben. */
    spalter:     { name: 'Splitter',    hp: 40, r: 18, speed: 62,  ai: 'sine',    credits: 18, color: '#9dff5a', split: { type: 'scherbe', n: 2 } },
    scherbe:     { name: 'Shard',    hp: 5,  r: 9,  speed: 125, ai: 'shard',   credits: 4,  color: '#7dff8a' },
    /* Brutschiff: hält oben an und stößt in festen Abständen Drohnenpaare aus; die Schächte leuchten vorher auf. */
    brutschiff:  { name: 'Brood Ship', hp: 150, r: 24, speed: 55, ai: 'carrier', credits: 60, color: '#e05aff', bay: { type: 'drone', every: 3.2, max: 4 } },
    /* Stachel: richtet sich oben auf den Spieler aus (Ziellinie), rastet ein und stürzt dann senkrecht herab. */
    stachel:     { name: 'Stinger',    hp: 10, r: 11, speed: 140, ai: 'lance',   credits: 12, color: '#ff3d3d', hit: { push: 1.4 } },
    /* Gelände-Gegner: zerstörbarer Meteorit (Größe und Leben setzt das Meteoritenfeld) und stationäres Geschütz
       (sitzt auf einer Gangwand oder Waffenplattform, dreht das Rohr zum Spieler und feuert in Rohrrichtung). */
    meteor:      { name: 'Meteor',   hp: 26, r: 20, speed: 70,  ai: 'rock',    credits: 2,  color: '#ffa45a', solid: 'rock' },
    geschuetz:   { name: 'Gun',   hp: 60, r: 12, speed: 0,   ai: 'turret',  credits: 22, color: '#ff5a4d', solid: 'turret', gun: { every: 2.4, speed: 165, turn: 2.2, dmg: 16, r: 6, hit: { push: 0.6 } } },
    /* Randgeschütz (js/game/druck.js): sitzt an der Wand einer Enge, zeigt seine Schusslinie und feuert eine Kette. Frei am Seitenrand steht es in keiner Mission mehr, nur in Selbsttests.
       rand: ein – Sekunden sichtbar vor der Linie, bleibt – Sekunden nach dem letzten Schuss, aus – Herein- und Hinausfahren, ragt – so weit
       steht seine Mitte im Bild; enge: Paar in einem Gang – missionen: nur dort, leben mal hp, ab Station der Wand, halt Bildhöhe, takt Sekunden zwischen den Einsätzen beider; das Schiff kommt bis 14 an den Rand und hat es damit vor der Mündung. Nur Kleinstbetrag, kein Abschuss der Bilanz. */
    randgeschuetz: { name: 'Edge Gun', hp: 30, r: 13, speed: 0, ai: 'rand', credits: 36, color: '#ff4d6e', rand: { ein: 0.85, bleibt: 1.2, aus: 0.75, ragt: 22,
      enge: { missionen: ['zitadelle'], leben: 2.6, ab: [1.05, 1.7], halt: [0.34, 0.46], takt: 2.8, warn: 0.8, kette: 3 } } },
    /* Elster: Diebin. Fliegt zum nächsten kleinen Upgrade, greift es und flieht nach oben; abgeschossen oder entkommen lässt sie es zurück (nie Waffen). */
    elster:      { name: 'Magpie',     hp: 26, r: 15, speed: 125, ai: 'thief',   credits: 24, color: '#cfd6ff' },
    /* Koppler: zwei Knoten, dazwischen ein Lichtbogen (on Sekunden an, off aus); fällt einer, stürzt der andere harmlos ab. */
    koppler:     { name: 'Coupler',    hp: 32, r: 13, speed: 50,  ai: 'pair',    credits: 18, color: '#3da5ff', arc: { on: 2.2, off: 1.4, gap: 128, dmg: 12 }, hit: { stun: 0.4 } },
    /* Hüter: bleibt hinten und schützt die n nächsten Gegner im Umkreis (sie nehmen nur den Anteil take an Schaden). */
    hueter:      { name: 'Guardian',      hp: 34, r: 17, speed: 70,  ai: 'ward',    credits: 26, color: '#3dffc8', ward: { n: 3, reach: 150, take: 0.35 } },
    /* Netzknoten der Arachne: zwischen benachbarten Knoten spannt sich ein Faden, solange beide leben. */
    knoten:      { name: 'Web Node', hp: 9,  r: 11, speed: 10,  ai: 'node',    credits: 1,  color: '#ff5ad8', life: 5.2 }
  };

  /* credits der Bosse sind feste Beträge (kein creditMul der Mission). schwach = { waffe, plus }: Jede Waffe mit diesem Baustein richtet am Boss den Anteil plus mehr Schaden an,
     Fusionen mit ihr nicht (js/game/resistenz.js). */
  SP.BOSSES = {

    goliath:     { name: 'Goliath',     hp: 4700, zeit: 30, turm: { takt: 1.35, wut: 1.18, n: 3, breite: 3, tempo: 215, vorhalt: 0.6 }, wand: { takt: 3.6, wut: 3, tempo: 185, dmg: 14 }, bug: { takt: 5, wut: 3.9 },   r: 60, credits: 2700,  color: '#ff7a3d', hit: { push: 1.5 }, schwach: { waffe: 'lader', plus: 0.2 } },
    hydra:       { name: 'Hydra',       hp: 6800, zeit: 34,  r: 36, credits: 4500,  color: '#3dff8a', hit: { push: 1.2 } },
    leviathan:   { name: 'Leviathan',   hp: 11000, zeit: 38,  r: 44, credits: 7200,  color: '#4d7dff' },
    arachne:     { name: 'Arachne',     hp: 12000, zeit: 50,  r: 40, credits: 12150, color: '#ffe23d' },
    matriarchin: { name: 'Matriarch', hp: 29000, zeit: 55,  r: 50, credits: 20250, color: '#ff6ad5' },
    /* mitSchild: Anteil am Leben, das er ohne Schild hätte (52 000); zeit ist im selben Maß kürzer. Gilt auch im Endlosmodus. */
    erebos:      { name: 'Erebos',      hp: 41600, zeit: 53.6, r: 87, credits: 33300, color: '#ff4d4d', mitSchild: 0.8, schild: { teil: 0.16, rate: 0, farbe: '#ffc46b' } }
  };
  /* Korona des Erebos (js/game/korona.js): wieder = Vorrat als Anteil des Lebens beim Beginn der Phase, wund = Sekunden angeschlagen nach dem
     Bruch, mal = Schaden in dieser Zeit, pause = so lange beginnt kein neuer Angriff, mission = Index, bis zu dem der Hinweis erscheint */
  SP.KORONA = { wieder: { 2: 0.12, 4: 0.1 }, wund: 5, mal: 1.4, pause: 1.2, mission: 'schlund' };

  /* ---------- Gelände ----------
     Feste, gefüllte Flächen, die nach unten durchs Bild ziehen und den Flugraum einengen. Je Mission als Liste
     terrain: [...] in den Level-Daten; t = Zeitpunkt in Sekunden, zu dem der Abschnitt angekündigt wird.
       { kind: 'meteore', t, dur, every, size: [min, max], fest, speed: [min, max] }
           Meteoritenfeld: dur Sekunden lang alle every Sekunden ein Brocken; Anteil fest ist unzerstörbar
           (kalt, grau), der Rest zerstörbar (warm, glühende Risse; Gegnertyp meteor).
       { kind: 'gang', t, speed, step, color, walls: [[links, rechts], ...], guns: [[Station, 'l'|'r'], ...] }
           Flug durch ein Großschiff: Wandbreite links/rechts als Anteil der Feldbreite an Stationen im Abstand
           step; dazwischen verlaufen die Wände gerade. Anfang und Ende laufen von selbst aus dem Bild.
           Die Engine hält die freie Breite bei mindestens (1 − GANG_MAX) der Feldbreite.
       { kind: 'plattform', t, x, w, h, speed, color, guns: [[dx, dy], ...] }
           Waffenplattform: Platte um die Spalte x (0..1) mit Geschützen relativ zur Mitte (an der Unterkante, damit sie treffbar sind).
     Regeln: Berührung kostet touch × dmgMul Hülle/Schild und schiebt das Schiff heraus (kein Soforttod);
     Geschosse beider Seiten und Strahlen enden am Gelände; Gegner überfliegen es. Der Boss kommt erst,
     wenn das Gelände durchgezogen ist.                                                                   */
  SP.TERRAIN = { touch: 8, GANG_MAX: 0.64, lead: 180, warn: { meteore: 'METEOR FIELD', gang: 'NARROWS AHEAD', plattform: 'WEAPON PLATFORM' } };
})();
