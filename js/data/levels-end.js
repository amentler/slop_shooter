/* Missionen 9 Treibjagd und 10 Herzwerk (MISSIONEN.md 3.5, 3.6, 3.9): Wellen, Gelände, Gegner, Bosse und deren Waffen. Nur Werte.
   Programm: js/game/umfeld-end.js (Gelände), js/game/bosses-end.js, js/gfx/umfeld-end.js, js/gfx/boss-art-end.js. */
(function () {
  'use strict';
  const SP = window.SP, A = SP.ARMS;

  /* ---------- Neues Gelände ----------
     renner { type, n, every, x }: Gegner überholen von hinten. Bahn 1,2 s vorher markiert, dann jagen sie nach oben, wenden im oberen
       Drittel und kämpfen wie sonst. x: 'p' = abwechselnd Spalte des Schiffs und eine freie, 'v' = Ränder, Zahl = feste Spalte.
     biss { hoch, warn }: Kiefer schnappen vom unteren Rand bis hoch (Anteil der Feldhöhe); vorher schraffiert.
     takt { per }: Herzschlag der Mission alle per Sekunden; an ihm hängen hub-Plattformen, Tore, Zahnlinge und Kronos.
     tor { spalten, speed }: Wand über das ganze Feld mit einer Lücke, die bei jedem Schlag zur nächsten Spalte springt.
     plattform mit hub: springt bei jedem Schlag um hub zur Seite und beim nächsten zurück. */
  Object.assign(SP.TERRAIN.warn, { renner: 'PURSUERS', biss: 'BITE FROM BELOW', takt: '', tor: 'TIMED GATE' });
  Object.assign(SP.TERRAIN, {
    renner: { warn: 1.2, v: 200, wende: 0.3, halb: 20, abstand: 90 },
    biss: { warn: 1.8, dur: 0.45, dmg: 15, tief: 26 },
    takt: { per: 4, zeigen: 0.9, weg: 0.55 },
    tor: { luecke: 104, h: 24 }
  });

  /* ---------- Neue Gegner ---------- */
  Object.assign(SP.ENEMIES, {
    /* Hetzer: kommt von hinten am Rand entlang, hält neben dem Schiff mit, schießt zweimal quer und setzt sich dann vor es. */
    hetzer: { name: 'Harrier', hp: 24, r: 15, speed: 150, ai: 'hetz', credits: 20, color: '#ff8a5a', gun: { every: 1.7, speed: 190, dmg: 11 }, salven: 2 },
    /* Zahnling: steht still und springt nur beim Taktschlag; nach dem Sprung ein gezielter Schuss. */
    zahnling: { name: 'Toothling', hp: 30, r: 16, speed: 60, ai: 'tick', credits: 18, color: '#7fd8c8', gun: { speed: 160, dmg: 12 }, sprung: 74 },
    /* Welpe: Begleiter von Fenris (bosses-end.js) */
    welpe: { name: 'Whelp', hp: 60, r: 17, speed: 120, ai: 'welpe', credits: 40, color: '#ff9a6a', gun: { every: 2.4, speed: 170, dmg: 11 } },
    /* Sanduhr: klappt vor Kronos auf, wenn er die Zeit zurückdreht. Leben: ruecklauf.uhr; ziel = zählt im Flugbericht als eigenes Ziel, nicht als Schaden am Boss */
    sanduhr: { name: 'Hourglass', hp: 60, r: 27, speed: 0, ai: 'bossteil', credits: 1, color: '#ffd98a', solid: 'teil', mech: true, ziel: true, rang: 0.15, nah: function () {} }
  });
  A.mount.hetzer = [0, 0]; A.mount.zahnling = [0, 0]; A.mount.welpe = [0, 8];

  /* ---------- Bosse ---------- */
  Object.assign(SP.BOSSES, {
    fenris: { name: 'Fenris', hp: 95000, zeit: 60, r: 48, credits: 164000, color: '#ff7a5a', hit: { push: 1.2 },
      satz: 46, gasse: 96, welpe: 0.05 },
    /* Stellwerte des Kampfes gegen Kronos; nur sein Leben und sein Schaden stehen bei der Mission (bossHp, bossDmg an herzwerk in js/data/umbau.js). BALANCE.md 42.
         stoffe    – feste Resistenz statt der dynamischen (js/data/resistenz.js), für jeden Boss möglich: Stoff → Änderung seines Schadens; über 0 ist er dagegen anfällig
         zart      – Deckkraft aller Ansagen seiner Schüsse, Strahlen und Wellen (1 = wie bei den anderen); ihre Dauer bleibt
         zeiger    – Grundschaden des Zeigerstrahls (vor bossDmg); er trifft ohnehin am härtesten und blieb deshalb so stark wie zuvor, als bossDmg stieg
         pendel    – Signaturangriff: Wellen je Phase nacheinander (−1 und 1 = Seiten, 0 = Mitte), schritt = Sekunden dazwischen, seite = Winkel der Seiten, arc = Breite einer Welle, dmg = Schaden je Welle
         ruecklauf – er dreht die Zeit zurück, sobald er eine dieser phasen erreicht. Erst salven Fächer zu je n Schüssen (arc breit, alle takt Sekunden, um einen halben Schritt
                     versetzt, Tempo sp); sind mind davon am Schiff vorbei oder alle, steht alles halt Sekunden still; tempo = Rückflug gemessen am Hinflug;
                     fern = auch Schüsse, die höchstens so viele Sekunden unten hinaus sind, kommen zurück;
                     heilt = so viel seines Lebens gewinnt er dabei höchstens zurück, nie mehr, als er in den letzten sek Sekunden verloren hat;
                     uhr = Leben der Sanduhr als Anteil an seinem: Wer sie zerschießt, beendet Rücklauf und Heilung, Kronos ist dann benommen Sekunden lang still */
    kronos: { name: 'Kronos', hp: 200000, zeit: 64, r: 56, credits: 270000, color: '#5fd0c4',
      gasse: 100, luecke: 58, strahl: 10, halt: 1,
      stoffe: { blitz: -0.75, licht: -0.35, feuer: 0.25 }, zart: 0.4, zeiger: 16,
      pendel: { schritt: 0.55, seite: 0.62, arc: 0.6, dmg: 16, bahnen: [[-1, 0, 1], [-1, 0, 1, 0, -1], [-1, 0, 1, 0, -1], [-1, 0, 1, 0, -1, 0, 1], [-1, 0, 1, 0, -1, 0, 1, 0, -1]] },
      ruecklauf: { phasen: [3, 4, 5], salven: 5, n: 7, arc: 1.05, takt: 0.55, sp: 115, mind: 14, halt: 0.8, tempo: 0.7, fern: 1.3, heilt: 0.07, sek: 6, uhr: 0.055, benommen: 1.3 } }
  });
  A.boss.fenris = ['panzerbrecher:8', 'strahl_flamme_gewehr_streu:8'];   // eine Stufe unter der Mission: Mit 9 brächte der Verkauf je Sieg mehr als die Prämie
  A.boss.kronos = ['rail:8', 'blase_kanone_streu:9'];
  A.carry.push(
    { jaeger: [0.25, 'blase_flamme_kanone_gewehr:8', 'blase_gewehr_streu:8'], schuetze: [0.5, 'rail:8', 'blase_gewehr:8'], panzer: [1, 'streubomben:8', 'blase_flamme_kanone:8'], bollwerk: [0.8, 'puls:8', 'blase_kanone_gewehr:8'], brutschiff: [1, 'blase_kanone_gewehr:8'], minenleger: [0.8, 'strahl_licht_streu:8'], querlaeufer: [0.25, 'blase_kanone_gewehr_streu:8'], spalter: [0.3, 'blase_kanone_streu:8'], hetzer: [0.2, 'blase_kanone_gewehr:8'], drone: [0.04, 'strahl_gewehr:8'] },
    { jaeger: [0.25, 'blase_flamme_kanone_streu:9', 'blase_blitz_kanone:9'], schuetze: [0.5, 'strahl_licht_gewehr_streu:9', 'blase_licht_gewehr:9'], panzer: [1, 'explosiv:9', 'blase_licht_kanone:9'], bollwerk: [0.8, 'blase_kanone_gewehr:9', 'blase_licht_streu:9'], brutschiff: [1, 'blase_gewehr_streu:9'], minenleger: [0.8, 'frostkugel:9'], querlaeufer: [0.25, 'strahl_licht_kanone_streu:9'], spalter: [0.3, 'blase_eis_kanone:9'], zahnling: [0.2, 'blase_kanone_gewehr:9'], hetzer: [0.2, 'blase_flamme_kanone_gewehr:9'], drone: [0.04, 'strahl_streu:9'] }
  );

  /* ---------- Missionen ---------- */
  const STAHL = '#9fb0d8', UHR = '#6fc8c0';
  SP.LEVELS.push(
    {
      /* Bogen: zwei einzelne Überholer zum Lernen – das ganze Rudel – der erste Biss vom unteren Rand – mitten durch den Konvoi,
         Verfolger im Gang – Hetzer von beiden Seiten – Fenris, der selbst überholt. */
      id: 'treibjagd', name: 'The Hunt', boss: 'fenris', tint: '#ffc46b', muenzrand: true,
      desc: 'With the key to the Heartworks on board, you are the prey. The pack comes from behind, and Fenris leads the chase.',
      hpMul: 10, dmgMul: 21, bossDmg: 0.37, creditMul: 124, reward: 218000, first: 273000, druck: { every: 9, boss: 14, art: ['jagd'] },
      stages: [
        {
          name: 'Departure', welt: 0, guard: { type: 'jaeger', name: 'Lead Hound', arm: 'blase_flamme_kanone_gewehr:8', hp: 6500, cr: 27000, way: 'acht', call: 'hetzer', every: 6 },
          terrain: [
            { kind: 'renner', t: 6, type: 'drone', n: 2, every: 1.6, x: 0.25 }, { kind: 'renner', t: 13, type: 'drone', n: 6, every: 0.75, x: 'p' },
            { kind: 'meteore', t: 20, dur: 12, every: 0.9, size: [14, 30], fest: 0.3, speed: [95, 125] },
            { kind: 'biss', t: 27, hoch: 0.24 }, { kind: 'renner', t: 34, type: 'jaeger', n: 6, every: 0.7, x: 'p' }, { kind: 'biss', t: 43, hoch: 0.28 }
          ],
          waves: [
            [1, 'jaeger', 10, 0.32, 's'], [8, 'querlaeufer', 6, 0.45, 'v'], [16, 'schuetze', 4, 0.6, 's'], [19, 'hetzer', 2, 1, 'v'], [23, 'kamikaze', 10, 0.3, 'r'],
            [30, 'drone', 14, 0.18, 'z'], [36, 'hetzer', 2, 0.8, 'v'], [39, 'spalter', 3, 0.7, 's'], [41, 'schuetze', 1, 0, 0.5, 'elite'], [46, 'jaeger', 11, 0.26, 'z'], [49, 'querlaeufer', 6, 0.4, 'v']
          ]
        },
        {
          name: 'Convoy', welt: 1, guard: { type: 'panzer', name: 'Drover', arm: 'streubomben:8', hp: 7400, cr: 27000, way: 'pendel', call: 'kamikaze', every: 5 },
          terrain: [
            { kind: 'gang', t: 4, speed: 100, step: 130, color: STAHL, walls: [[0.10, 0.10], [0.26, 0.10], [0.10, 0.28], [0.26, 0.22], [0.12, 0.30], [0.30, 0.12], [0.22, 0.22], [0.10, 0.10]], guns: [[1, 'l'], [2, 'r'], [5, 'l'], [6, 'r']] },
            { kind: 'renner', t: 11, type: 'drone', n: 4, every: 0.9, x: 0.5 },
            { kind: 'plattform', t: 26, x: 0.25, w: 90, h: 44, speed: 95, color: STAHL, guns: [[-22, 20], [22, 20]] }, { kind: 'plattform', t: 29, x: 0.75, w: 90, h: 44, speed: 95, color: STAHL, guns: [[-22, 20], [22, 20]] },
            { kind: 'renner', t: 33, type: 'jaeger', n: 6, every: 0.7, x: 'p' }, { kind: 'biss', t: 41, hoch: 0.28 }
          ],
          waves: [
            [1, 'drone', 14, 0.16, 'r'], [9, 'jaeger', 8, 0.35, 0.5], [13, 'kamikaze', 8, 0.25, 'r'], [16, 'stachel', 3, 0.9, 0.5], [20, 'drone', 12, 0.2, 0.5], [24, 'hetzer', 3, 0.8, 'v'],
            [28, 'schuetze', 4, 0.6, 's'], [32, 'querlaeufer', 6, 0.4, 'v'], [35, 'jaeger', 8, 0.26, 'z'], [37, 'spalter', 5, 0.5, 's'], [39, 'panzer', 1, 0, 0.5, 'elite'], [43, 'hetzer', 2, 0.8, 'v'], [45, 'bollwerk', 2, 1, 'v'], [48, 'kamikaze', 11, 0.22, 'r']
          ]
        },
        {
          name: 'Breakthrough', welt: 2,
          terrain: [
            { kind: 'meteore', t: 2, dur: 11, every: 0.75, size: [16, 36], fest: 0.35, speed: [100, 130] },
            { kind: 'renner', t: 8, type: 'drone', n: 6, every: 0.65, x: 'p' }, { kind: 'biss', t: 18, hoch: 0.26 }, { kind: 'renner', t: 23, type: 'stachel', n: 4, every: 0.9, x: 'p' }, { kind: 'biss', t: 32, hoch: 0.32 }
          ],
          waves: [
            [1, 'querlaeufer', 7, 0.4, 'v'], [6, 'kamikaze', 8, 0.28, 'r'], [10, 'drone', 12, 0.14, 'z'], [13, 'hetzer', 2, 0.7, 'v'], [16, 'jaeger', 8, 0.3, 's'], [21, 'bollwerk', 2, 0.8, 'v'], [24, 'schuetze', 4, 0.5, 's'],
            [26, 'panzer', 2, 1, 'v'], [29, 'drone', 10, 0.16, 'z'], [31, 'hetzer', 2, 0.6, 'v'], [34, 'jaeger', 9, 0.26, 's']
          ]
        }
      ]
    },
    {
      /* Bogen: der Takt, allein mit springenden Plattformen – das erste Tor – die Welten kehren wieder: Spiegel, Sonnensturm,
         Verfolger, Dämmerung, jede auf den Schlag – Kronos, der sie alle benutzt. */
      id: 'herzwerk', name: 'Heartworks', boss: 'kronos', tint: '#5fd0c4',
      desc: 'The works that builds every fleet. Deep inside beats a heart, and everything moves to its rhythm.',
      hpMul: 14, dmgMul: 23.5, bossDmg: 0.25, creditMul: 165, reward: 360000, first: 450000, druck: { every: 10, boss: 14, art: ['jagd'] },
      stages: [
        {
          name: 'Ring Shipyard', welt: 0, dmg: 0.8, druck: { every: 14, boss: 16, art: ['jagd'] }, guard: { type: 'bollwerk', name: 'Doorman', arm: 'blase_licht_streu:9', hp: 12500, cr: 45000, way: 'kreuz', call: 'zahnling', every: 7 },
          terrain: [
            { kind: 'takt', t: 0 },
            { kind: 'plattform', t: 5, x: 0.3, w: 100, h: 44, speed: 60, hub: 100, color: UHR, guns: [[-27, 20], [27, 20]] },
            { kind: 'plattform', t: 15, x: 0.7, w: 100, h: 44, speed: 60, hub: -100, color: UHR, guns: [[-27, 20], [27, 20]] },
            { kind: 'tor', t: 24, speed: 70, spalten: [0.5, 0.25, 0.5, 0.75] },
            { kind: 'plattform', t: 38, x: 0.22, w: 80, h: 44, speed: 60, hub: 70, color: UHR, guns: [[0, 20]] }, { kind: 'plattform', t: 38, x: 0.78, w: 80, h: 44, speed: 60, hub: -70, color: UHR, guns: [[0, 20]] }
          ],
          waves: [
            [1, 'jaeger', 9, 0.3, 's'], [6, 'drone', 15, 0.16, 'r'], [11, 'zahnling', 3, 0.5, 's'], [15, 'querlaeufer', 6, 0.42, 'v'], [19, 'schuetze', 3, 0.6, 's'], [23, 'zahnling', 3, 0.4, 's'],
            [28, 'drone', 12, 0.14, 'z'], [32, 'kamikaze', 8, 0.28, 'r'], [36, 'spalter', 4, 0.6, 's'], [40, 'panzer', 1, 0, 0.5, 'elite'], [42, 'hetzer', 2, 0.8, 'v'], [46, 'jaeger', 9, 0.26, 'z'], [49, 'zahnling', 3, 0.4, 's']
          ]
        },
        {
          name: 'Rolling Mill', welt: 1, guard: { type: 'brutschiff', name: 'Nurse', arm: 'blase_gewehr_streu:9', hp: 14000, cr: 45000, way: 'acht', call: 'drone', every: 5 },
          terrain: [
            { kind: 'takt', t: 0 },
            { kind: 'spiegel', t: 3, x: 0.28, w: 120, a: 50, speed: 66 }, { kind: 'spiegel', t: 3, x: 0.72, w: 120, a: -50, speed: 66 },
            { kind: 'renner', t: 15, type: 'drone', n: 6, every: 0.7, x: 'p' }, { kind: 'biss', t: 21, hoch: 0.28 },
            { kind: 'sturm', t: 26, warn: 2.4, dur: 1.4, schilde: [0.25, 0.75] },
            { kind: 'tor', t: 32, speed: 74, spalten: [0.25, 0.5, 0.75, 0.5] }, { kind: 'grenze', t: 34, dur: 16, von: 0.3, bis: 0.7, zeit: 12, heiss: 0.6, kuehl: 1.6 }
          ],
          waves: [
            [1, 'drone', 12, 0.16, 's'], [6, 'spiegler', 2, 0.8, 'v'], [10, 'schuetze', 4, 0.5, 's'], [14, 'zahnling', 3, 0.5, 's'], [18, 'jaeger', 8, 0.28, 'v'], [23, 'glutling', 6, 0.35, 'r'],
            [31, 'stachel', 4, 0.6, 'r'], [35, 'bollwerk', 2, 0.8, 'v'], [38, 'kamikaze', 9, 0.24, 'r'], [42, 'schuetze', 1, 0, 0.5, 'elite'], [43, 'querlaeufer', 6, 0.4, 'v'], [47, 'spalter', 4, 0.5, 's'], [50, 'drone', 12, 0.13, 'z']
          ]
        },
        {
          name: 'Heart Chamber', welt: 2, dmg: 0.9,
          terrain: [
            { kind: 'takt', t: 0 }, { kind: 'tor', t: 4, speed: 78, spalten: [0.75, 0.5, 0.25, 0.5] },
            { kind: 'renner', t: 17, type: 'jaeger', n: 6, every: 0.7, x: 'p' }, { kind: 'spiegel', t: 23, x: 0.5, w: 120, a: 50, speed: 70 }, { kind: 'biss', t: 29, hoch: 0.3 }
          ],
          waves: [
            [1, 'querlaeufer', 6, 0.4, 'v'], [4, 'zahnling', 4, 0.4, 's'], [9, 'drone', 14, 0.14, 'r'], [13, 'panzer', 2, 1, 'v'], [18, 'glutling', 5, 0.35, 's'], [22, 'hetzer', 2, 0.8, 'v'],
            [25, 'spiegler', 2, 0.6, 'v'], [28, 'brutschiff', 1, 0, 0.5], [32, 'zahnling', 3, 0.4, 's'], [34, 'kamikaze', 9, 0.22, 'r']
          ]
        }
      ]
    }
  );
})();
