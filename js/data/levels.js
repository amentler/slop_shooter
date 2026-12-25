/* Missionen: Wellen und Gelände je Level. */
(function () {
  'use strict';
  const SP = window.SP;

  /* ---------- Level ----------
     Welle: [Zeit s, Gegnertyp, Anzahl, Abstand s, Position]
     Position: Zahl 0..1 = feste Spalte, 'r' zufällig, 's' Fächer links→rechts,
               'z' rechts→links, 'v' abwechselnd links/rechts
     Credits (WIRTSCHAFT.md 1.2 und BALANCE.md 12): creditMul = Faktor auf die credits der Gegner (nicht des Bosses) –
     so geeicht, dass ein Sieg samt Boss und Prämie etwa W = 20 000 / 33 000 / 54 000 / 90 000 / 150 000 / 245 000
     einbringt; reward = Prämie bei jedem Sieg; first = Bonus für den ersten Abschluss der Mission, nur einmal. */

  /* ---------- Etappen (js/model/run.js, js/game/stages.js; MISSIONEN.md 1) ----------
     stages je Mission: { name, von, ab, guard, dazu } schneidet die Etappe aus waves und terrain der Mission (alles ab der Zeit
     von; neue Zeit = alte − ab, ohne Angabe von − 2) oder bringt eigene waves und terrain mit. Ohne stages: eine Etappe.
     hp, dmg = Faktor auf hpMul und dmgMul in dieser Etappe (ohne Angabe SP.RUN.hp bzw. 1) ·
     welt = Abwandlung des Hintergrunds in dieser Etappe (ohne Angabe: Nummer der Etappe ab 0).
     guard = Wächter am Ende der Etappe { type, name, arm, hp, zeit (Panzerung, SP.BOSS_PANZER; ohne Angabe wacheZeit), cr, way, call, every }; die letzte Etappe endet mit dem Boss.
     einfluege = Gruppen von oben, von der Seite und von hinten (js/data/einfluege.js), Zeiten ab Etappenbeginn ·
     share = Anteile der Missionsprämie je Etappe (Zeile = Zahl der Etappen) · salvage = Bergung nach einer Zerstörung: Anteil
     des in dieser Etappe Eingesammelten zusätzlich, höchstens salvageMax-mal je Mission · hp = Faktor auf hpMul je Etappe ·
     bossDmg = Faktor auf dmgMul, solange der Boss lebt (Bosskämpfe dauern 45 bis 100 s); bossEndlos = derselbe Faktor im Endlosmodus, wo er abweicht
     hilfe = Verstärkung: ab der Niederlage von +start auf Hülle und Schild, je weitere +je, höchstens max; schaden = Anteil davon auch auf den Schaden; frueh = bis Mission bis: schon ab der ersten Niederlage, für Neulinge (BALANCE.md 32); mission = zählt alle Niederlagen
     der Mission (sonst nur die in derselben Etappe). Ab Mission spaet.ab (gezählt ab 0) gelten stattdessen die Werte in spaet
     guardTime, guardLoss = ab so vielen Sekunden verliert der Wächter je Sekunde diesen Anteil seines Lebens */
  SP.RUN = { share: [[1], [0.4, 0.6], [0.25, 0.25, 0.5]], salvage: [0.4, 0.4, 0.4], salvageMax: 3, hp: [1, 1.15, 1.3], hilfe: { von: 2, start: 0.35, je: 0.35, max: 1.4, schaden: 1, mission: true, frueh: { bis: 1, von: 1, start: 0.7, je: 0.35, max: 1.4, schaden: 1, mission: true }, spaet: { ab: 6, von: 2, start: 0.15, je: 0.15, max: 1, schaden: 1, mission: false } }, guardTime: 60, guardLoss: 0.02 };

  SP.LEVELS = [
    {
      id: 'truemmer', name: 'Debris Field', boss: 'goliath', tint: '#2a6cff',
      desc: 'Wreckage of an ancient fleet. The heavy cruiser Goliath guards the passage.',
      hpMul: 1, dmgMul: 1.3, bossDmg: 1.2, bossEndlos: 0.5, creditMul: 16.5, reward: 9000, first: 2500,
      einfluege: [[12, 'keil', 'drone', 5, 0.5], [35, 'quer', 'drone', 4, 'l'], [47, 'schraeg', 'drone', 5, 'r'], [56, 'zange', 'drone', 6, 'b']],
      waves: [
        [1, 'drone', 6, 0.4, 0.3], [5, 'drone', 6, 0.4, 0.7], [9, 'jaeger', 4, 0.7, 's'],
        [14, 'drone', 9, 0.28, 'r'], [18, 'jaeger', 5, 0.6, 'z'], [24, 'schuetze', 2, 1.4, 'v'],
        [29, 'drone', 12, 0.22, 's'], [33, 'kamikaze', 5, 0.5, 'r'], [37, 'panzer', 1, 0, 0.3], [39, 'jaeger', 6, 0.5, 'r'],
        [44, 'schuetze', 4, 1, 'r'], [49, 'drone', 14, 0.2, 'z'], [54, 'panzer', 2, 2.5, 'v'],
        [58, 'kamikaze', 6, 0.45, 'r'], [61, 'schuetze', 3, 1, 's'], [63, 'jaeger', 7, 0.45, 's']
      ]
    },
    {
      id: 'nebel', name: 'Ion Nebula', boss: 'hydra', tint: '#19c9a0',
      desc: 'Electrically charged clouds jam the sensors. Commander Hydra hunts here.',
      hpMul: 1.4, dmgMul: 3.1, bossDmg: 0.5, bossEndlos: 0.3, creditMul: 12.2, reward: 9500, first: 2500, druck: { every: 5, boss: 4.5, art: ['flanke', 'jagd'] },
      stages: [
        { name: 'Fog Bank', dmg: 1.1, guard: { type: 'panzer', name: 'Fog Warden', arm: 'streu:2', hp: 900, zeit: 14, cr: 1650, way: 'pendel', call: 'kamikaze', every: 5 },
          einfluege: [[7, 'quer', 'drone', 5, 'r'], [15.5, 'heck', 'drone', 2, 'rand'], [23, 'schraeg', 'jaeger', 4, 'l'], [28, 'heck', 'drone', 3, 'treppe'], [31, 'keil', 'drone', 5, 0.5]] },
        { name: 'Storm Core', von: 33, ab: 32,
          einfluege: [[6, 'bogen', 'drone', 6, 'r'], [13, 'heck', 'drone', 3, 'treppe'], [20, 'zange', 'jaeger', 6, 'b'], [27, 'heck', 'drone', 2, 'schiff'], [31, 'welle', 'drone', 6, 'l'], [35.5, 'heck', 'jaeger', 2, 'rand']] }
      ],
      waves: [
        [1, 'jaeger', 8, 0.29, 's'], [5, 'kamikaze', 8, 0.26, 'r'], [9, 'schuetze', 5, 0.5, 'v'],
        [13, 'drone', 18, 0.13, 'z'], [17, 'panzer', 1, 0, 0.3], [20, 'jaeger', 9, 0.28, 'r'],
        [25, 'kamikaze', 9, 0.25, 'v'], [29, 'schuetze', 6, 0.54, 'r'], [34, 'panzer', 3, 1, 'v'],
        [39, 'drone', 21, 0.12, 's'], [43, 'jaeger', 9, 0.28, 'z'], [48, 'kamikaze', 12, 0.22, 'r'],
        [53, 'schuetze', 6, 0.48, 's'], [58, 'panzer', 3, 0.75, 'v'], [62, 'jaeger', 12, 0.25, 'r'],
        [67, 'drone', 21, 0.1, 'z'],
        /* neu: Querläufer als erste Bedrohung von der Seite – erst ein Paar, später vier */
        [22.5, 'querlaeufer', 3, 0.7, 'v'], [50.5, 'querlaeufer', 6, 0.54, 'v'],
        /* kleine Gruppen in den Pausen */
        [11, 'jaeger', 6, 0.28, 'z'], [27, 'drone', 8, 0.18, 's'], [36.5, 'kamikaze', 6, 0.25, 'v'], [46, 'jaeger', 6, 0.28, 'r'], [56, 'kamikaze', 6, 0.25, 's'], [65, 'jaeger', 6, 0.28, 'v']
      ]
    },
    {
      id: 'zitadelle', name: 'Citadel', boss: 'leviathan', tint: '#d0348a',
      desc: 'The enemy\'s fortress. Leviathan waits at its core.',
      hpMul: 1.7, dmgMul: 3.1, bossDmg: 0.38, bossEndlos: 0.29, creditMul: 11, reward: 17000, first: 4500, druck: { every: 4.3, boss: 4.3, art: ['flanke', 'jagd', 'zange'] },
      stages: [
        { name: 'Outworks', dmg: 1.7, guard: { type: 'bollwerk', name: 'Gate Guard', arm: 'ion:2', hp: 1500, zeit: 22, cr: 2700, way: 'kreuz', call: 'drone', every: 6 },
          einfluege: [[4, 'quer', 'jaeger', 5, 'l'], [12.5, 'heck', 'drone', 4, 'treppe'], [20, 'sturz', 'jaeger', 6, 'r'], [27, 'heck', 'jaeger', 2, 'rand'], [32, 'zange', 'drone', 6, 'b'], [36, 'keil', 'drone', 4, 0.5]] },
        { name: 'Inner Court', dmg: 1.05, von: 39, ab: 38,
          einfluege: [[5, 'schraeg', 'jaeger', 5, 'r'], [11, 'heck', 'jaeger', 3, 'schiff'], [18, 'schleife', 'drone', 6, 'l'], [24.5, 'heck', 'drone', 4, 'treppe'], [29, 'aufstieg', 'jaeger', 6, 'b'], [34, 'heck', 'jaeger', 2, 'rand'], [37, 'welle', 'drone', 5, 'r']] }
      ],
      waves: [
        [1, 'schuetze', 6, 0.42, 's'], [5, 'kamikaze', 12, 0.22, 'r'], [9, 'panzer', 3, 0.75, 'v'],
        [13, 'jaeger', 12, 0.22, 'z'], [17, 'drone', 24, 0.1, 'r'], [21, 'schuetze', 8, 0.4, 'r'],
        [26, 'panzer', 5, 0.6, 's'], [31, 'kamikaze', 15, 0.19, 'v'], [35, 'jaeger', 12, 0.22, 's'],
        [40, 'schuetze', 8, 0.34, 'z'], [45, 'panzer', 5, 0.5, 'r'], [50, 'drone', 27, 0.09, 's'],
        [54, 'kamikaze', 15, 0.18, 'r'], [59, 'jaeger', 15, 0.19, 'z'], [64, 'panzer', 6, 0.6, 'v'],
        [70, 'schuetze', 9, 0.31, 'r'], [75, 'kamikaze', 18, 0.16, 'r'],
        /* neu: Spalter eingeführt (erst zwei allein), Querläufer als Flankendruck */
        [15, 'spalter', 3, 0.8, 'v'], [47.5, 'querlaeufer', 6, 0.48, 'v'], [67, 'spalter', 5, 0.55, 's'],
        /* kleine Gruppen in den Pausen */
        [11, 'kamikaze', 7, 0.25, 'v'], [19.5, 'jaeger', 7, 0.26, 's'], [28.5, 'kamikaze', 7, 0.25, 's'], [43, 'jaeger', 8, 0.25, 'v'], [57, 'jaeger', 8, 0.25, 's'], [72.5, 'jaeger', 8, 0.25, 'v']
      ]
    },
    {
      /* Bogen: ruhiger Einstieg im ersten Geröll – Minenleger allein – Minen + Kamikaze – Waffenplattformen –
         Bollwerk allein, dann im Verbund – dichtes Meteoritenfeld mit Minen – Arachne. */
      id: 'guertel', name: 'Mine Belt', boss: 'arachne', tint: '#e08a1a',
      desc: 'A mined meteor field with weapon platforms. The mine weaver Arachne spins her web here.',
      hpMul: 3, dmgMul: 5.3, bossDmg: 0.72, bossEndlos: 0.48, creditMul: 32, reward: 30000, first: 7500, druck: { every: 4.5, boss: 4.3, art: ['jagd', 'flanke', 'zange'] },
      stages: [
        { name: 'Boulder Field', dmg: 1.5, guard: { type: 'minenleger', name: 'Mine Master', arm: 'schrot:3', hp: 2200, zeit: 22, cr: 4500, way: 'acht', call: 'mine', every: 3.5 },
          einfluege: [[7, 'quer', 'jaeger', 4, 'r'], [16, 'heck', 'drone', 3, 'treppe'], [29, 'schraeg', 'jaeger', 5, 'l'], [39, 'heck', 'jaeger', 3, 'schiff'], [51, 'schwenk', 'schuetze', 3, 'r'], [57, 'heck', 'jaeger', 2, 'rand']] },
        { name: 'The Web', von: 60,
          einfluege: [[4, 'zange', 'jaeger', 4, 'b'], [13, 'heck', 'jaeger', 3, 'treppe'], [22, 'bogen', 'drone', 4, 'l']] }
      ],
      terrain: [
        { kind: 'meteore', t: 10, dur: 14, every: 1.1, size: [14, 28], fest: 0.25, speed: [55, 85] },
        { kind: 'plattform', t: 36, x: 0.24, w: 100, h: 44, speed: 62, color: '#ffb84d', guns: [[-27, 20], [27, 20]] },
        { kind: 'plattform', t: 41, x: 0.76, w: 70, h: 44, speed: 62, color: '#ffb84d', guns: [[0, 20]] },
        { kind: 'meteore', t: 64, dur: 20, every: 0.8, size: [16, 40], fest: 0.4, speed: [55, 90] }
      ],
      waves: [
        [1, 'jaeger', 9, 0.28, 's'], [5, 'querlaeufer', 5, 0.45, 'v'],
        [13, 'minenleger', 1, 0, 0.5], [18, 'drone', 16, 0.13, 'r'],
        [24, 'minenleger', 3, 1.25, 'v'], [26, 'kamikaze', 9, 0.25, 'r'],
        [32, 'schuetze', 5, 0.45, 's'],
        [44, 'drone', 16, 0.12, 'z'], [48, 'bollwerk', 1, 0, 0.5],
        [53, 'querlaeufer', 6, 0.42, 'v'], [56, 'bollwerk', 3, 0.75, 'v'], [58, 'jaeger', 9, 0.25, 'r'],
        [63, 'spalter', 5, 0.6, 's'],
        [69, 'minenleger', 3, 1, 'v'], [73, 'kamikaze', 9, 0.25, 'r'],
        [79, 'panzer', 3, 0.75, 'v'], [84, 'bollwerk', 3, 0.6, 'v'], [86, 'drone', 22, 0.1, 'r']
      ]
    },
    {
      /* Bogen: Schwarm im freien Raum – Brutschiff allein – erster Rumpfgang mit Wandgeschützen und Stacheln –
         Atempause im Freien – zweiter, engerer Gang mit Bollwerken – Matriarchin im Kern. */
      id: 'traeger', name: 'Swarm Carrier', boss: 'matriarchin', tint: '#7a4dff',
      desc: 'Straight through the hull of a brood carrier: narrow corridors, wall guns, drone swarms. The Matriarch keeps watch at the core.',
      hpMul: 4, dmgMul: 5.6, bossDmg: 0.42, bossEndlos: 0.3, creditMul: 38, reward: 50000, first: 12500, druck: { every: 5, boss: 5, art: ['flanke', 'peilung', 'jagd', 'zange'] },
      stages: [
        { name: 'Airlock Gate', dmg: 1.4, guard: { type: 'schuetze', name: 'Lock Keeper', arm: 'photon:4', hp: 2600, zeit: 22, cr: 3750, way: 'acht' },
          einfluege: [[3.5, 'welle', 'drone', 6, 'r'], [8, 'heck', 'jaeger', 3, 'treppe'], [14, 'aufstieg', 'jaeger', 4, 'b'], [19, 'heck', 'drone', 2, 'rand'], [38, 'heck', 'drone', 2, 'mitte']] },
        { name: 'Brood Chambers', von: 53, hp: 1, dmg: 1.05, guard: { type: 'brutschiff', name: 'Brood Mother', arm: 'schrot:4', hp: 3000, zeit: 22, cr: 3750, way: 'pendel', call: 'drone', every: 3.5 },
          einfluege: [[1.5, 'schraeg', 'jaeger', 4, 'l'], [6, 'heck', 'jaeger', 3, 'schiff'], [10, 'sturz', 'drone', 5, 'r']] },
        { name: 'Core', dmg: 2.1, von: 89, ab: 74, dazu: [[2, 'querlaeufer', 4, 0.5, 'v'], [7, 'stachel', 3, 0.8, 'r'], [11, 'brutschiff', 1, 0, 0.5]],
          einfluege: [[4, 'heck', 'jaeger', 2, 'rand'], [9, 'schleife', 'drone', 4, 'r'], [16, 'heck', 'drone', 2, 'schiff']] }
      ],
      terrain: [
        { kind: 'gang', t: 24, speed: 70, step: 120, color: '#a98cff',
          walls: [[0.10, 0.10], [0.24, 0.10], [0.30, 0.14], [0.14, 0.30], [0.10, 0.34], [0.26, 0.26], [0.32, 0.10], [0.12, 0.12]],
          guns: [[2, 'l'], [4, 'r'], [6, 'l']] },
        { kind: 'gang', t: 66, speed: 70, step: 110, color: '#a98cff',
          walls: [[0.14, 0.14], [0.30, 0.30], [0.12, 0.34], [0.34, 0.12], [0.34, 0.26], [0.16, 0.34], [0.30, 0.30], [0.30, 0.12], [0.14, 0.14]],
          guns: [[1, 'r'], [3, 'l'], [4, 'r'], [5, 'r'], [6, 'l']] }
      ],
      waves: [
        [1, 'drone', 22, 0.11, 's'], [5, 'spalter', 5, 0.5, 'v'],
        [10, 'brutschiff', 1, 0, 0.5], [16, 'querlaeufer', 6, 0.42, 'v'],
        [21, 'stachel', 3, 0.7, 'v'],
        [30, 'drone', 12, 0.19, 0.5], [35, 'stachel', 5, 0.65, 0.5], [40, 'kamikaze', 9, 0.28, 0.5],
        [45, 'schuetze', 3, 0.75, 0.5], [49, 'drone', 16, 0.15, 0.5],
        [56, 'brutschiff', 3, 1.5, 'v'], [58, 'querlaeufer', 8, 0.34, 'v'], [62, 'spalter', 5, 0.5, 's'],
        [72, 'bollwerk', 1, 0, 0.5], [76, 'kamikaze', 12, 0.25, 0.5], [81, 'stachel', 6, 0.66, 0.5],
        [86, 'bollwerk', 3, 1, 0.5], [90, 'drone', 19, 0.12, 0.5], [94, 'spalter', 3, 0.75, 0.5]
      ]
    },
    {
      /* Bogen: alles Gelernte im Wechsel – Geröll, Plattformen, der Torgang mit dichter Geschützreihe,
         letzte Atempause, Schlussansturm im Meteoritenfeld – Erebos mit vier Phasen. */
      id: 'schlund', name: 'The Maw', boss: 'erebos', tint: '#e0302a',
      desc: 'The last way in: boulders, platforms and the fortress gateway. Erebos waits beyond.',
      hpMul: 4.2, dmgMul: 5.2, bossDmg: 0.3, creditMul: 40, reward: 85000, first: 21000, druck: { every: 5, boss: 5.5, art: ['flanke', 'jagd', 'zange', 'peilung'] },
      stages: [
        { name: 'Approach', dmg: 1.25, guard: { type: 'bollwerk', name: 'Outpost', arm: 'gauss:5', hp: 3000, zeit: 22, cr: 6100, way: 'kreuz', call: 'kamikaze', every: 5 },
          einfluege: [[3, 'quer', 'jaeger', 4, 'l'], [9.5, 'heck', 'jaeger', 3, 'treppe'], [16.5, 'schraeg', 'jaeger', 3, 'r'], [29, 'heck', 'jaeger', 2, 'rand'], [38, 'zange', 'drone', 4, 'b']] },
        { name: 'Gateway', dmg: 1.1, von: 45, guard: { type: 'panzer', name: 'Gatebreaker', arm: 'breit:5', hp: 3400, zeit: 22, cr: 6100, way: 'pendel', call: 'stachel', every: 6 },
          einfluege: [[14, 'heck', 'drone', 2, 'mitte'], [33, 'quer', 'jaeger', 4, 'r'], [37, 'heck', 'jaeger', 2, 'schiff'], [40, 'bogen', 'drone', 4, 'l']] },
        { name: 'Final Assault', dmg: 1.4, von: 85,
          einfluege: [[3, 'aufstieg', 'jaeger', 4, 'b'], [10, 'heck', 'jaeger', 3, 'treppe'], [18, 'welle', 'drone', 5, 'l'], [24.5, 'heck', 'jaeger', 2, 'rand']] }
      ],
      terrain: [
        { kind: 'meteore', t: 6, dur: 14, every: 0.9, size: [14, 34], fest: 0.35, speed: [60, 95] },
        { kind: 'plattform', t: 26, x: 0.5, w: 120, h: 46, speed: 64, color: '#ff7a5a', guns: [[-36, 21], [36, 21]] },
        { kind: 'plattform', t: 33, x: 0.2, w: 76, h: 44, speed: 64, color: '#ff7a5a', guns: [[0, 20]] },
        { kind: 'plattform', t: 33, x: 0.8, w: 76, h: 44, speed: 64, color: '#ff7a5a', guns: [[0, 20]] },
        { kind: 'gang', t: 46, speed: 74, step: 110, color: '#ff7a5a',
          walls: [[0.12, 0.12], [0.30, 0.14], [0.34, 0.28], [0.14, 0.34], [0.30, 0.34], [0.34, 0.14], [0.20, 0.34], [0.32, 0.32], [0.12, 0.30], [0.12, 0.12]],
          guns: [[1, 'l'], [2, 'r'], [3, 'r'], [4, 'l'], [5, 'l'], [6, 'r'], [7, 'l']] },
        { kind: 'meteore', t: 88, dur: 18, every: 0.7, size: [16, 42], fest: 0.45, speed: [60, 100] }
      ],
      waves: [
        [1, 'querlaeufer', 8, 0.36, 'v'], [4, 'stachel', 4, 0.67, 'r'],
        [11, 'bollwerk', 3, 0.6, 'v'], [14, 'kamikaze', 11, 0.21, 'r'], [19, 'spalter', 4, 0.67, 's'],
        [24, 'minenleger', 3, 0.75, 'v'], [30, 'schuetze', 6, 0.42, 'r'],
        [37, 'spalter', 4, 0.67, 's'], [40, 'drone', 20, 0.11, 'r'],
        [52, 'stachel', 4, 0.8, 0.5], [57, 'drone', 14, 0.17, 0.5], [62, 'bollwerk', 1, 0, 0.5],
        [66, 'kamikaze', 11, 0.28, 0.5], [71, 'stachel', 6, 0.6, 0.5], [75, 'spalter', 3, 0.75, 0.5],
        [82, 'jaeger', 11, 0.24, 's'],
        [90, 'minenleger', 3, 1, 'v'], [93, 'querlaeufer', 8, 0.36, 'v'], [97, 'panzer', 4, 0.8, 's'],
        [101, 'brutschiff', 3, 1, 'v'], [104, 'stachel', 7, 0.53, 'r'], [108, 'spalter', 6, 0.48, 'z'],
        [112, 'bollwerk', 4, 0.67, 's'], [114, 'kamikaze', 14, 0.19, 'r']
      ]
    }
  ];
})();
