/* Sondereinsätze: eine eigene Etappe mit Boss in einem geliehenen Flugzeug, das es nirgends zu kaufen gibt. Waffen, Bedienung, Hitze, Energie, Gegner
   und Bosse sind die gewöhnlichen; besonders ist nur, was hier zusammengestellt ist. Ein weiterer Einsatz ist ein weiterer Eintrag samt Gestalt in
   js/gfx/ship-art.js.
     flugzeug – wie ein Eintrag in SP.SHIPS (js/data/ships.js). Es steht unter seiner Kennung schiff in SP.SHIPS, aber nicht aufzählbar: Hangar, Händler,
                Listen und Spielstände kennen es nicht. Jeder Einsatz hat sein eigenes, daran erkennt SP.karte (js/model/einsatz.js) die Etappe.
     waffen, kuehler, geraete, attr – wie in js/data/szenarien.js; die erste Waffe sitzt in der Hauptfassung. Was der Spieler noch nicht entdeckt
                hat, bleibt es auch.
     m        – Mission ab 0: ihre Welt, die Bewaffnung ihrer Gegner und ihre Musik
     karte    – wie eine Mission in SP.LEVELS mit nur einer Etappe (Wellen: js/data/levels.js). Nur hier:
                bossHp = Faktor auf das Leben des Bosses, tempo = Faktor auf das Flugtempo der Gegner */
(function () {
  'use strict';
  const SP = window.SP;
  const flugzeug = function (o) { return Object.assign({ leih: true, price: 0, agile: 1.15, xBoost: 1, xShield: 1, xGen: 2, xArmor: 1, xCopilot: 0, xCooler: 2, xRepair: 0, xTractor: 1, attrMax: 10 }, o); };

  SP.EINSAETZE = [
    {
      /* Fünf aufladende Waffen, alle von Hand ausgelöst. Auf den Schuss kommt es an bei: Donnerkeil (trifft im selben Augenblick alles auf einer Linie, also
         warten, bis sie hintereinander stehen), Sprengkopf (ein großes Geschoss mit weiter Explosion, also vorhalten und die Gruppe treffen) und Schockwelle
         (am härtesten ganz nah, wirft zurück und löscht Geschosse, also kommen lassen). Grob: Geschosshagel nach vorn, Blitzwespen suchen selbst. */
      id: 'ez-morgenstern', art: 'einsatz', name: 'Fünf Schuss', satz: 'Fünf Waffen, alle nur aufgeladen: Warte auf den richtigen Moment.', schiff: 'morgenstern',
      flugzeug: flugzeug({
        name: 'Morgenstern', role: 'Schwerer Einzelschütze', color: '#9fd0ff', slots: 5, hull: 150, shield: 90, speed: 300, regen: 11, cool: 17, dmg: 1.2, rate: 1.1, crit: 0.05, strom: 4,
        mounts: [{ x: -21, y: -5, dir: 0, art: 'fluegel' }, { x: -12.5, y: -13, dir: 0, art: 'fluegel' }, { x: 0, y: -19, dir: 0, art: 'bug', haupt: true }, { x: 12.5, y: -13, dir: 0, art: 'fluegel' }, { x: 21, y: -5, dir: 0, art: 'fluegel' }],
        treff: 7, duesen: [[-5, 12], [5, 12]],
        skill: { id: 'fokus', name: 'Ziel\u00ADerfassung', cd: 16, desc: 'Vier Sekunden lang ist jeder Treffer ein kritischer Treffer mit doppeltem Schaden.' }
      }),
      waffen: ['gewehr_laser_lader:4:1:1', 'blase_flamme_lader:4:1:1', 'lader_stoss:4:1:1', 'kanone_lader:4:1:1', 'drohne_lader_blitz:4:1:1'], kuehler: 1, geraete: ['energie:3', 'energie:2', 'kapgen:2'], attr: 4, m: 2,
      karte: {
        name: 'Fünf Schuss', boss: 'leviathan', bossHp: 1.45, hpMul: 3.4, dmgMul: 4.2, bossDmg: 0.6, druck: null, terrain: [],
        waves: [
          /* Linien für den Donnerkeil */
          [1, 'drone', 7, 0.3, 0.3], [4, 'drone', 7, 0.3, 0.7], [8, 'jaeger', 6, 0.36, 0.5],
          /* dichte Haufen für den Sprengkopf */
          [13, 'drone', 4, 0.2, 0.36], [13.1, 'drone', 4, 0.2, 0.46], [13.2, 'drone', 4, 0.2, 0.56], [18, 'schuetze', 3, 0.3, 's'], [19, 'jaeger', 4, 0.2, 0.6], [19.1, 'jaeger', 4, 0.2, 0.7],
          /* Ansturm für die Schockwelle */
          [25, 'kamikaze', 9, 0.16, 's'], [30, 'kamikaze', 9, 0.16, 'z'], [31, 'querlaeufer', 4, 0.5, 'v'],
          /* alles gemischt */
          [37, 'panzer', 2, 0.6, 'v'], [38, 'drone', 9, 0.24, 0.5], [44, 'spalter', 4, 0.5, 's'], [48, 'schuetze', 4, 0.4, 's'], [50, 'kamikaze', 8, 0.18, 'r'],
          [56, 'panzer', 4, 0.9, 0.35], [58, 'jaeger', 6, 0.3, 0.72], [64, 'drone', 6, 0.18, 0.25], [64.1, 'drone', 6, 0.18, 0.35], [66, 'drone', 6, 0.18, 0.65], [66.1, 'drone', 6, 0.18, 0.75],
          [71, 'schuetze', 5, 0.4, 's'], [73, 'kamikaze', 12, 0.15, 's'], [79, 'bollwerk', 2, 0.6, 'v'], [80, 'jaeger', 8, 0.28, 0.5], [87, 'panzer', 3, 0.5, 's'], [88, 'kamikaze', 10, 0.16, 'z']
        ]
      }
    },
    {
      /* Nur Suchendes: Fliegen und Ausweichen statt Zielen. */
      id: 'ez-hornisse', art: 'einsatz', name: 'Der Schwarm', satz: 'Nur Drohnen und Raketen: Sie finden ihr Ziel selbst, du weichst aus.', schiff: 'hornisse',
      flugzeug: flugzeug({
        name: 'Hornisse', role: 'Schwarmträger', color: '#8dffb0', slots: 5, hull: 75, shield: 60, speed: 400, agile: 1.35, regen: 12, cool: 23, dmg: 1.2, rate: 1.1, crit: 0.05, strom: 4,
        mounts: [{ x: -20, y: -11, dir: 0, art: 'fluegel' }, { x: -9, y: -6, dir: 0, art: 'fluegel' }, { x: 0, y: -14, dir: 0, art: 'bug', haupt: true }, { x: 9, y: -6, dir: 0, art: 'fluegel' }, { x: 20, y: -11, dir: 0, art: 'fluegel' }],
        treff: 5, duesen: [[-6, 9], [6, 9]],
        skill: { id: 'entladung', name: 'Ent\u00ADladung', cd: 12, desc: 'Blitze springen auf die acht nächsten Gegner über und löschen Geschosse auf ihrem Weg. Je voller der Energiespeicher, desto stärker.' }
      }),
      waffen: ['blase_flamme_drohne:5:1:1', 'kanone_drohne_blitz:5:1:1', 'streu_welle_drohne:5:1:1', 'kanone_drohne_lader:5:1:1', 'drohne_eis:5:1:1'], kuehler: 1, geraete: ['energie:3', 'energie:3'], attr: 3, m: 4,
      karte: {
        name: 'Der Schwarm', boss: 'hydra', bossHp: 1.75, tempo: 1.25, hpMul: 3.2, dmgMul: 6.6, bossDmg: 0.6, druck: { every: 5, boss: 5, art: ['jagd', 'flanke'] }, terrain: [],
        waves: [
          [1, 'drone', 18, 0.14, 's'], [4, 'kamikaze', 11, 0.18, 'r'], [8, 'querlaeufer', 9, 0.3, 'v'], [12, 'jaeger', 14, 0.18, 'r'], [17, 'brutschiff', 1, 0, 0.5], [18, 'querlaeufer', 6, 0.4, 'v'], [22, 'kamikaze', 16, 0.15, 's'],
          [27, 'schuetze', 7, 0.3, 's'], [31, 'drone', 28, 0.08, 'r'], [36, 'querlaeufer', 12, 0.25, 'v'], [41, 'spalter', 8, 0.3, 'r'], [46, 'brutschiff', 2, 1, 'v'], [48, 'jaeger', 10, 0.2, 's'], [52, 'kamikaze', 21, 0.12, 'r'],
          [57, 'jaeger', 18, 0.14, 'z'], [62, 'schuetze', 9, 0.25, 's'], [67, 'drone', 32, 0.07, 'r'], [72, 'querlaeufer', 14, 0.22, 'v'], [77, 'stachel', 8, 0.3, 'r'], [81, 'kamikaze', 24, 0.1, 'r']
        ]
      }
    },
    {
      /* Nur Nahbereich: nichts reicht weiter als das halbe Feld, dafür hält das Flugzeug viel aus. */
      id: 'ez-glutfaust', art: 'einsatz', name: 'Auf Armlänge', satz: 'Nur Feuer und Wellen mit kurzer Reichweite: Du musst ganz nah heran.', schiff: 'glutfaust',
      flugzeug: flugzeug({
        name: 'Glutfaust', role: 'Nahkämpfer', color: '#ff8a4d', slots: 4, hull: 200, shield: 110, speed: 370, agile: 1.3, regen: 16, cool: 23, dmg: 1, rate: 1, crit: 0.05, strom: 4, xArmor: 2,
        mounts: [{ x: -15.5, y: -2, dir: 0, art: 'fluegel' }, { x: -8.5, y: -15, dir: 0, art: 'bug', haupt: true }, { x: 8.5, y: -15, dir: 0, art: 'bug' }, { x: 15.5, y: -2, dir: 0, art: 'fluegel' }],
        treff: 7, duesen: [[-4, 12], [4, 12]],
        skill: { id: 'schild', name: 'Schutz\u00ADimpuls', cd: 14, desc: 'Kurzzeitig unverwundbar, Schild voll, Druckwelle gegen Projektile und Gegner.' }
      }),
      waffen: ['drachenfaecher:4:1:1', 'eis_stoss:4:1:1', 'kanone_stoss:4:1:1', 'flamme_lader:4:1:1'], kuehler: 1, geraete: ['energie:3', 'energie:3', 'panzer:3', 'panzer:3', 'kapgen:3'], attr: 4, m: 3,
      karte: {
        name: 'Auf Armlänge', boss: 'goliath', bossHp: 1.5, hpMul: 3.6, dmgMul: 9.6, bossDmg: 0.8, druck: { every: 6, boss: 6, art: ['jagd', 'flanke'] },
        terrain: [{ kind: 'meteore', t: 40, dur: 14, every: 1.1, size: [14, 30], fest: 0.2, speed: [55, 85] }],
        waves: [
          [1, 'drone', 12, 0.2, 's'], [5, 'kamikaze', 10, 0.2, 'r'], [10, 'jaeger', 8, 0.28, 'z'], [15, 'panzer', 2, 0.8, 'v'], [19, 'kamikaze', 12, 0.18, 's'], [24, 'spalter', 5, 0.4, 'r'],
          [29, 'schuetze', 4, 0.5, 's'], [34, 'drone', 20, 0.1, 'z'], [41, 'kamikaze', 12, 0.2, 'r'], [47, 'minenleger', 2, 1, 'v'], [54, 'panzer', 3, 0.6, 's'], [59, 'jaeger', 12, 0.2, 'r'],
          [64, 'bollwerk', 2, 0.6, 'v'], [69, 'kamikaze', 16, 0.15, 'r'], [75, 'spalter', 6, 0.35, 's'], [80, 'panzer', 4, 0.5, 's']
        ]
      }
    }
  ];
  SP.EINSAETZE.forEach(function (e) {
    e.ziel = { versuche: [2, 3], treffer: [5, 14], verlust: [60, 95], boss: [35, 60], waechter: [0, 0], heiss: [0, 20] };   // für tools/balance/szenarien.ps1
    Object.defineProperty(SP.SHIPS, e.schiff, { enumerable: false, value: e.flugzeug });
  });
})();
