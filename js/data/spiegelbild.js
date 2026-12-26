/* Spiegelbild (KAMPAGNE.md, Mission 9): Duell gegen eine Kopie des eigenen Schiffs mit genau den eingebauten Waffen. Nur Werte; Regeln: js/game/spiegelbild.js,
   Gestalt: js/gfx/spiegelbild.js. Geflogen wird mit dem eigenen Schiff, solange es eine Probe ist über den Prüfstand (SP.PROBEN, js/model/szenarien.js).
   karte ist ein gewöhnliches Level mit spiegel: true; später genügt sein Eintrag in SP.LEVELS. */
(function () {
  'use strict';
  const SP = window.SP;
  SP.SPIEGEL = {
    /* Leben aller Gegner nach der Kraft des Spielers: kraft = ref × (Dauerschaden / ref) ^ hoch. Mit hoch = 1 dauerte jeder Kampf gleich lang; etwas darunter
       lohnt sich gutes Rüsten. boden = so viel Kraft wird mindestens angenommen: Fast leer zu kommen, macht den Kampf lang, nicht leicht. trifft = Anteil, der bei dieser Waffe erfahrungsgemäß ankommt.
       zaeh = Das Bild ist so zäh wie das eigene Schiff: Anteil an der Kraft nach Hülle und Schild (ref = ganze Kraft). Sonst hätte ein Schiff mit viel Schaden und wenig Hülle nur den Nachteil.
       Beides zählt ohne die Verstärkung nach Niederlagen, sie höbe sich sonst selbst auf. */
    ref: 900, hoch: 0.85, boden: 170, zaeh: { ref: 900, min: 0.45, max: 1 }, trifft: { sucht: 0.9, breit: 0.7, gerade: 0.55, strahl: 0.4 },
    welle: 0.012,                      // hpMul der Wellen je Kraft
    bild: 3.4, duell: 64, teil: 2.6,   // Leben in Sekunden Kraft: Ebenbild der ersten Etappe, das Duell samt Narziss, ein Teilbild
    phasen: [0.64, 0.22],              // Schwellen der Phasen: Der größte Teil des Kampfs geht gegen das eigene Schiff, erst der Rest gegen Narziss
    paare: [1, 2],                     // Ebenbilder auf dem Weg: erst eines zum Kennenlernen, danach immer zwei zugleich; mindestens so viele insgesamt: bilderMin
    bilderMin: 5, seite: 56,           // seite = so weit neben der Spiegelstelle fliegt eines von zweien
    /* Feuer: höchstens zugleich ladende Waffen je Phase (in Phase 1 eine: So ist zu sehen, welche feuert), Abstand zweier Ansagen, ab voll Geschossen wartet es;
       takt = Tempo je nach Zahl der Waffen (1, 2, 3 …). stoss = Feuerstoß: so viele Salven zusätzlich auf eine Ansage, in derselben Richtung, alle takt Sekunden (Strahlen und Fronten nie).
       splitter = Notwehr, wenn es keine brauchbare Waffe zu spiegeln gibt */
    zugleich: [1, 2, 2], abstand: 0.5, voll: 38, takt: [1.7, 1.55, 1.5, 1.5, 1.55, 1.6], stoss: { bullet: 2, aim: 1, orb: 1, charge: 0, flame: 0, takt: 0.17 }, splitter: { alle: 2, n: 3, arc: 0.5, sp: 150, dmg: 11 },
    waffe: 1.5,                        // Größe der Waffen am Rumpf gegenüber denen anderer Gegner
    /* Schild des Bilds: Anteil am Leben, nach dem Anteil des Schilds am eigenen Schiff */
    schild: { mal: 0.3, max: 0.14 },
    achse: { ab: 2, weit: 62, tempo: 0.34 },   // die Spiegelachse wandert ab Phase 2
    tempo: 300, rand: 44, oben: 170, tief: 55,
    auftritt: { dauer: 3.6, um: 1.8, tief: 130 },   // Sekunden Nachahmen vor dem Duell; ab um legt sich der kalte Rand um seine Farben
    /* Eiszapfen: Wer das Bild hineinlenkt, zerschlägt den Schild; es steht starr und nimmt mal wund Schaden. nah = Sekunden, in denen er am Bild vorbeikommt;
       so lange bleibt die Spiegelstelle mindestens platz vom Rand des Felds weg */
    zapfen: { erst: 5, alle: 10, v: 24, r: 15, weg: [70, 135], nah: [1.5, 7], platz: 30, bis: 235, starr: 3.4, wund: 1.5, schaden: 0.04 },
    /* Skill des Schiffs, nachgeahmt: Art je Fähigkeit, Ansage vor */
    skill: { erst: 6, alle: 13, vor: 1, art: { schild: 'schutz', phase: 'schutz', magnet: 'schutz', overcharge: 'sturm', fokus: 'sturm', doppel: 'paar', entladung: 'blitz' }, schutz: 2, sturm: 4, eile: 1.7, paar: 3, blitz: 15 },
    stehen: 15, farbe: '#bff4ff'
  };
  /* Nicht aufzählbar: So gelten sie in keiner Liste (Begegnungen, Händler, Endlosmodus) als Gegner der Kampagne. */
  const stumm = function (o, k, v) { Object.defineProperty(o, k, { value: v, enumerable: false }); };
  stumm(SP.ENEMIES, 'spiegelflug', { name: 'Likeness', hp: 10, r: 19, speed: 95, ai: 'spiegelflug', credits: 60, color: '#bff4ff' });
  stumm(SP.BOSSES, 'spiegelbild', { name: 'Your mirror image', hp: 1000, zeit: 34, r: 30, credits: 164000, color: '#bff4ff', hit: { push: 1 } });
  stumm(SP.ARMS.boss, 'spiegelbild', SP.ARMS.boss.narziss);
  stumm(SP.WELTEN, 'spiegelbild', SP.WELTEN.spiegelmeer);

  SP.PROBEN.push({
    id: 'spiegelbild', name: 'Mirror Image', art: 'einsatz', eigen: true, m: 8, ziel: { versuche: [2, 3], treffer: [5, 14], verlust: [60, 95], boss: [60, 110], heiss: [0, 20] },
    karte: {
      id: 'spiegelbild', name: 'Mirror Image', boss: 'spiegelbild', tint: '#8ff0d0', spiegel: true, stages: undefined, muenzrand: false,
      desc: 'Someone is waiting on the ice, armed exactly like you.',
      hpMul: 10, dmgMul: 13, bossDmg: 0.4, creditMul: 124, reward: 218000, first: 200000, druck: { every: 10, boss: 999, art: ['jagd'] },
      /* Schollen, die jeden Schuss einmal zurückwerfen: erst eine, dann Paare, zwischen denen die Ebenbilder fliegen */
      terrain: [{ kind: 'spiegel', t: 13, x: 0.5, w: 110, a: 50, speed: 60 }, { kind: 'spiegel', t: 34, x: 0.24, w: 110, a: 50, speed: 60 }, { kind: 'spiegel', t: 34, x: 0.76, w: 110, a: -50, speed: 60 }, { kind: 'spiegel', t: 57, x: 0.35, w: 120, a: -55, speed: 62 }, { kind: 'spiegel', t: 61, x: 0.65, w: 120, a: 55, speed: 62 }, { kind: 'spiegel', t: 78, x: 0.5, w: 120, a: 0, speed: 66 }],
      /* Die Masse sind Ebenbilder: Sie fliegen gegengleich zum Schiff, also trifft man sie nur aus der Mitte oder auf dem Weg dorthin */
      einfluege: [[14, 'keil', 'drone', 4, 0.5], [31, 'heck', 'drone', 3, 'treppe'], [45, 'schwenk', 'spiegler', 3, 'r'], [58, 'quer', 'drone', 4, 'l'], [72, 'heck', 'drone', 3, 'schiff'], [84, 'schwenk', 'schuetze', 3, 'l']],
      bilder: [5, 86],   // von bis: Darin erscheinen die Ebenbilder, je Waffe eines, mindestens SP.SPIEGEL.bilderMin
      waves: [
        [1, 'drone', 8, 0.25, 's'], [6, 'spiegler', 2, 0.6, 'v'], [11, 'stachel', 5, 0.4, 'r'], [16, 'spiegler', 4, 0.6, 's'], [20, 'kamikaze', 5, 0.35, 'v'], [25, 'schuetze', 3, 0.6, 's'], [29, 'spiegler', 4, 0.5, 'z'], [34, 'stachel', 5, 0.4, 'z'],
        [38, 'spiegler', 4, 0.6, 's'], [42, 'stachel', 5, 0.4, 'r'], [47, 'spiegler', 4, 0.5, 's'], [51, 'schuetze', 3, 0.5, 'v'], [55, 'koppler', 2, 1.4, 'v'], [59, 'spiegler', 4, 0.5, 'z'], [63, 'hueter', 2, 1, 'v'], [67, 'spiegler', 4, 0.5, 's'],
        [71, 'koppler', 2, 1.4, 'v'], [75, 'stachel', 5, 0.4, 's'], [78, 'spiegler', 4, 0.5, 'z'], [82, 'kamikaze', 5, 0.3, 'v'], [86, 'spiegler', 4, 0.4, 's'], [89, 'drone', 7, 0.18, 'z']
      ]
    }
  });
})();
