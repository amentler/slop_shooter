/* Sondereinsätze: eine eigene Etappe mit Boss in einem geliehenen Flugzeug, das es nirgends zu kaufen gibt. Waffen, Bedienung, Hitze, Energie, Gegner
   und Bosse sind die gewöhnlichen; besonders ist nur, was hier zusammengestellt ist. Ein weiterer Einsatz ist ein weiterer Eintrag samt Gestalt in
   js/gfx/ship-art.js.
     flugzeug – wie ein Eintrag in SP.SHIPS (js/data/ships.js). Es steht unter seiner Kennung schiff in SP.SHIPS, aber nicht aufzählbar: Hangar, Händler,
                Listen und Spielstände kennen es nicht. Jeder Einsatz hat sein eigenes, daran erkennt SP.karte (js/model/einsatz.js) die Etappe.
     waffen, kuehler, geraete, attr – wie in js/data/szenarien.js; die erste Waffe sitzt in der Hauptfassung. Was der Spieler noch nicht entdeckt
                hat, bleibt es auch.
     m        – Mission ab 0: ihre Welt, die Bewaffnung ihrer Gegner und ihre Musik
     karte    – wie eine Mission in SP.LEVELS mit nur einer Etappe (Wellen: js/data/levels.js). Nur hier:
                bossHp = Faktor auf das Leben des Bosses, tempo = Faktor auf das Flugtempo normaler Gegner; einfluege = Gruppen von der Seite und von hinten (js/data/einfluege.js) */
(function () {
  'use strict';
  const SP = window.SP;
  const flugzeug = function (o) { return Object.assign({ leih: true, price: 0, agile: 1.15, xBoost: 1, xShield: 1, xGen: 2, xArmor: 1, xCopilot: 0, xCooler: 2, xRepair: 0, xTractor: 1, attrMax: 10 }, o); };

  SP.EINSAETZE = [
    {
      /* Fünf aufladende Waffen, alle von Hand ausgelöst. Auf den Schuss kommt es an bei: Donnerkeil (trifft im selben Augenblick alles auf einer Linie, also
         warten, bis sie hintereinander stehen), Sprengkopf (ein großes Geschoss mit weiter Explosion, also vorhalten und die Gruppe treffen) und Schockwelle
         (am härtesten ganz nah, wirft zurück und löscht Geschosse, also kommen lassen). Grob: Geschosshagel nach vorn, Blitzwespen suchen selbst. */
      id: 'ez-morgenstern', art: 'einsatz', name: 'Five Shots', satz: 'Five weapons, all charge-only: wait for the right moment.', schiff: 'morgenstern',
      flugzeug: flugzeug({
        name: 'Morning Star', role: 'Heavy single-shot gunner', color: '#9fd0ff', slots: 5, hull: 150, shield: 90, speed: 300, regen: 11, cool: 17, dmg: 1.2, rate: 1.1, crit: 0.05, strom: 4,
        mounts: [{ x: -21, y: -5, dir: 0, art: 'fluegel' }, { x: -12.5, y: -13, dir: 0, art: 'fluegel' }, { x: 0, y: -19, dir: 0, art: 'bug', haupt: true }, { x: 12.5, y: -13, dir: 0, art: 'fluegel' }, { x: 21, y: -5, dir: 0, art: 'fluegel' }],
        treff: 7, duesen: [[-5, 12], [5, 12]],
        skill: { id: 'fokus', name: 'Target Lock', cd: 16, desc: 'For four seconds every hit is a critical hit with double damage.' }
      }),
      waffen: ['strahl_licht_gewehr_lader:4:1:1', 'blase_flamme_lader:4:1:1', 'stoss_lader:4:1:1', 'blase_kanone_lader:4:1:1', 'blase_blitz_drohne_lader:4:1:1'], kuehler: 1, geraete: ['energie:3', 'energie:2', 'kapgen:2'], attr: 4, m: 2,
      karte: {
        name: 'Five Shots', boss: 'leviathan', bossHp: 1.45, hpMul: 3.4, dmgMul: 4.2, bossDmg: 0.6, druck: { every: 12, art: ['flanke', 'jagd'] }, terrain: [],
        waves: [
          /* Linien für den Donnerkeil: Jäger hintereinander, dann Panzer mit Schützen dahinter */
          [1, 'jaeger', 6, 0.35, 0.3], [5, 'jaeger', 6, 0.35, 0.7], [10, 'panzer', 2, 0.9, 0.5], [11.5, 'schuetze', 3, 0.5, 0.5],
          /* dichte Gruppen für den Sprengkopf */
          [18, 'jaeger', 4, 0.15, 0.34], [18.1, 'jaeger', 4, 0.15, 0.46], [23, 'bollwerk', 2, 0.5, 'v'], [24, 'schuetze', 4, 0.3, 's'], [29, 'spalter', 4, 0.2, 0.62],
          /* Ansturm für die Schockwelle */
          [34, 'kamikaze', 9, 0.16, 's'], [38, 'stachel', 5, 0.35, 'r'], [42, 'querlaeufer', 6, 0.4, 'v'],
          /* alles gemischt */
          [47, 'panzer', 3, 0.8, 0.35], [49, 'schuetze', 4, 0.4, 's'], [54, 'jaeger', 5, 0.15, 0.6], [54.1, 'jaeger', 5, 0.15, 0.72],
          /* 60 bis 67 s: Luft für die Geschosswand (js/game/mech-wand.js) */
          [67, 'schuetze', 5, 0.4, 's'], [70, 'kamikaze', 10, 0.15, 'z'], [75, 'bollwerk', 3, 0.5, 's'], [77, 'panzer', 3, 0.8, 0.65], [81, 'stachel', 6, 0.3, 'r'], [84, 'jaeger', 8, 0.2, 0.4], [88, 'spalter', 4, 0.3, 's']
        ],
        einfluege: [
          [8, 'zange', 'jaeger', 6, 'b'], [14.5, 'heck', 'jaeger', 3, 'schiff'], [21, 'quer', 'jaeger', 6, 'l'], [26.5, 'heck', 'jaeger', 2, 'rand'], [31.5, 'schleife', 'jaeger', 6, 'r'], [36, 'heck', 'jaeger', 3, 'schiff'],
          [44, 'aufstieg', 'jaeger', 6, 'b'], [51.5, 'heck', 'jaeger', 3, 'treppe'], [56, 'schwenk', 'schuetze', 3, 'l'],
          [72.5, 'heck', 'jaeger', 4, 'schiff'], [79, 'quer', 'jaeger', 6, 'r'], [86, 'heck', 'jaeger', 3, 'treppe']
        ]
      }
    },
    {
      /* Nur Suchendes: Fliegen und Ausweichen statt Zielen. Deshalb viele Schützen, Fächer und Stürze aus wechselnden Richtungen, wenig Kanonenfutter. */
      id: 'ez-hornisse', art: 'einsatz', name: 'The Swarm', satz: 'Only drones and rockets: they find their own targets, you do the dodging.', schiff: 'hornisse',
      flugzeug: flugzeug({
        name: 'Hornet', role: 'Swarm carrier', color: '#8dffb0', slots: 5, hull: 75, shield: 60, speed: 400, agile: 1.35, regen: 12, cool: 23, dmg: 1.2, rate: 1.1, crit: 0.05, strom: 4,
        mounts: [{ x: -20, y: -11, dir: 0, art: 'fluegel' }, { x: -9, y: -6, dir: 0, art: 'fluegel' }, { x: 0, y: -14, dir: 0, art: 'bug', haupt: true }, { x: 9, y: -6, dir: 0, art: 'fluegel' }, { x: 20, y: -11, dir: 0, art: 'fluegel' }],
        treff: 5, duesen: [[-6, 9], [6, 9]],
        skill: { id: 'entladung', name: 'Dis\u00ADcharge', cd: 12, desc: 'Lightning jumps to the eight nearest enemies and wipes out shots on the way. The fuller the energy storage, the stronger.' }
      }),
      waffen: ['blase_flamme_drohne:5:1:1', 'blase_blitz_kanone_drohne:5:1:1', 'blase_streu_welle_drohne:5:1:1', 'blase_kanone_drohne_lader:5:1:1', 'blase_eis_drohne:5:1:1'], kuehler: 1, geraete: ['energie:3', 'energie:3'], attr: 3, m: 4,
      karte: {
        name: 'The Swarm', boss: 'hydra', bossHp: 1.75, tempo: 1.25, hpMul: 3.2, dmgMul: 7, bossDmg: 0.6, druck: { every: 10, boss: 10, art: ['jagd'] }, terrain: [],
        waves: [
          /* Schützen und Jäger, die erste Gruppe von der Seite */
          [1, 'jaeger', 8, 0.3, 'r'], [6, 'schuetze', 4, 0.4, 's'], [12, 'querlaeufer', 6, 0.4, 'v'],
          /* Fächer zum Durchschlüpfen, dazu Stürze */
          [17, 'bollwerk', 3, 0.5, 's'], [20, 'schuetze', 4, 0.4, 'v'], [25, 'stachel', 6, 0.45, 'r'], [30, 'jaeger', 10, 0.2, 'z'],
          /* Lichtbögen engen ein, Verfolger treiben nach vorn */
          [36, 'koppler', 2, 1.5, 'v'], [38, 'spalter', 6, 0.35, 'r'], [43, 'schuetze', 6, 0.35, 's'], [48, 'querlaeufer', 8, 0.35, 'v'],
          /* alles gemischt */
          [53, 'panzer', 3, 0.5, 's'], [56, 'stachel', 6, 0.4, 'r'], [60, 'bollwerk', 4, 0.5, 'v'], [64, 'jaeger', 14, 0.18, 's'], [69, 'schuetze', 8, 0.3, 's'], [74, 'drone', 16, 0.1, 'r'], [77, 'querlaeufer', 10, 0.28, 'v'], [81, 'stachel', 8, 0.3, 'r']
        ],
        einfluege: [
          [4, 'quer', 'jaeger', 5, 'l'], [9.5, 'heck', 'jaeger', 2, 'rand'], [14, 'zange', 'jaeger', 6, 'b'], [22, 'bogen', 'jaeger', 5, 'r'], [28, 'heck', 'jaeger', 3, 'treppe'], [33, 'schwenk', 'schuetze', 4, 'l'],
          [40, 'heck', 'jaeger', 3, 'schiff'], [45.5, 'schleife', 'jaeger', 6, 'r'], [51, 'aufstieg', 'jaeger', 6, 'b'], [58, 'heck', 'jaeger', 4, 'treppe'], [62.5, 'schraeg', 'jaeger', 5, 'l'], [67, 'schwenk', 'schuetze', 4, 'r'],
          [72, 'zange', 'jaeger', 6, 'b'], [78.5, 'heck', 'jaeger', 4, 'schiff'], [82, 'welle', 'drone', 6, 'l']
        ]
      }
    },
    {
      /* Nur Nahbereich: nichts reicht weiter als das halbe Feld, dafür hält das Flugzeug viel aus. Wer oben hält (Panzer, Schützen, Bollwerke), muss geholt werden; Bögen und Verfolger kommen in Reichweite. */
      id: 'ez-glutfaust', art: 'einsatz', name: 'Arm\'s Length', satz: 'Only fire and short-range waves: you have to get right up close.', schiff: 'glutfaust',
      flugzeug: flugzeug({
        name: 'Ember Fist', role: 'Close-range fighter', color: '#ff8a4d', slots: 4, hull: 200, shield: 110, speed: 370, agile: 1.3, regen: 16, cool: 23, dmg: 1, rate: 1, crit: 0.05, strom: 4, xArmor: 2,
        mounts: [{ x: -15.5, y: -2, dir: 0, art: 'fluegel' }, { x: -8.5, y: -15, dir: 0, art: 'bug', haupt: true }, { x: 8.5, y: -15, dir: 0, art: 'bug' }, { x: 15.5, y: -2, dir: 0, art: 'fluegel' }],
        treff: 7, duesen: [[-4, 12], [4, 12]],
        skill: { id: 'schild', name: 'Protective Pulse', cd: 14, desc: 'Briefly invulnerable, shield full, shock front against projectiles and enemies.' }
      }),
      waffen: ['strahl_flamme_gewehr_streu:4:1:1', 'stoss_eis:4:1:1', 'stoss_kanone:4:1:1', 'strahl_flamme_lader:4:1:1'], kuehler: 1, geraete: ['energie:3', 'energie:3', 'panzer:3', 'panzer:3', 'kapgen:3'], attr: 4, m: 3,
      karte: {
        name: 'Arm\'s Length', boss: 'goliath', bossHp: 1.9, hpMul: 3.6, dmgMul: 7, bossDmg: 0.8, druck: { every: 12, boss: 12, art: ['jagd'] },
        terrain: [{ kind: 'meteore', t: 40, dur: 14, every: 1.1, size: [14, 30], fest: 0.2, speed: [55, 85] }],
        waves: [
          /* Was herankommt, verbrennt: Jäger und Drohnen, dann die ersten Verfolger */
          [1, 'drone', 10, 0.22, 's'], [6, 'jaeger', 8, 0.28, 'z'], [12, 'schuetze', 3, 0.5, 's'],
          /* Wer oben bleibt, muss geholt werden */
          [17, 'panzer', 2, 0.8, 'v'], [19, 'schuetze', 3, 0.5, 'v'], [24, 'spalter', 5, 0.4, 'r'], [29, 'bollwerk', 3, 0.5, 's'], [34, 'jaeger', 10, 0.2, 'r'],
          /* zwischen Meteoriten */
          [41, 'kamikaze', 8, 0.25, 'r'], [46, 'minenleger', 2, 1, 'v'], [49, 'stachel', 4, 0.5, 'r'],
          /* alles gemischt */
          [55, 'panzer', 3, 0.6, 's'], [58, 'schuetze', 5, 0.4, 's'], [63, 'bollwerk', 3, 0.5, 'v'], [67, 'jaeger', 12, 0.2, 'z'], [72, 'spalter', 6, 0.35, 's'], [76, 'schuetze', 4, 0.4, 'v'], [80, 'panzer', 3, 0.5, 's']
        ],
        einfluege: [
          [4, 'welle', 'jaeger', 5, 'l'], [9.5, 'heck', 'jaeger', 3, 'schiff'], [15, 'bogen', 'jaeger', 6, 'r'], [22, 'heck', 'jaeger', 3, 'treppe'], [27, 'schleife', 'jaeger', 6, 'l'], [32, 'zange', 'jaeger', 6, 'b'],
          [37, 'heck', 'jaeger', 3, 'schiff'], [55, 'aufstieg', 'jaeger', 6, 'b'], [60.5, 'heck', 'schuetze', 2, 'rand'], [65, 'quer', 'jaeger', 6, 'r'], [70, 'heck', 'jaeger', 4, 'treppe'], [74.5, 'schleife', 'jaeger', 6, 'r'], [79, 'heck', 'schuetze', 2, 'schiff'], [82, 'bogen', 'jaeger', 5, 'l']
        ]
      }
    }
  ];
  SP.EINSAETZE.forEach(function (e) {
    e.ziel = { versuche: [2, 3], treffer: [5, 14], verlust: [60, 95], boss: [35, 60], waechter: [0, 0], heiss: [0, 20] };   // für tools/balance/szenarien.ps1
    Object.defineProperty(SP.SHIPS, e.schiff, { enumerable: false, value: e.flugzeug });
  });
})();
