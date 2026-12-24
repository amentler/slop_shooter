/* Missionen 7 und 8 (MISSIONEN.md 3.3, 3.4): Wellen, Gelände, ihre Gegner, Bosse und deren Waffen. Nur Werte; hängt sich an die
   Tabellen aus world.js, levels.js und arms.js. Jede Etappe bringt eigene waves und terrain mit (Zeiten ab 0).
   Programm: js/game/umfeld.js (Gelände), js/game/bosses-more.js, js/gfx/umfeld.js, js/gfx/boss-art-more.js. */
(function () {
  'use strict';
  const SP = window.SP, A = SP.ARMS;

  /* ---------- Neues Gelände ----------
     spiegel { x, w, a, speed }: schräge Platte, a = Neigung in Grad (45–60); wirft Geschosse beider Seiten einmal zurück.
       gang mit spiegel: true hat spiegelnde Wände.
     sturm { warn, dur, schilde: [Spalten 0..1] }: Glutwand über das ganze Feld; sicher ist nur der Schatten einer Schildplatte.
     nacht { kuehl }: Kühlung × kuehl, ferne Gegner sind nur an ihren Lichtern zu sehen; bleibt bis zum Ende der Etappe.
     grenze { dur, von, bis, zeit, heiss, kuehl }: senkrechte Grenze pendelt zwischen den Spalten, links Kühlung × heiss, rechts × kuehl.
     slow  = Tempo eines abgeprallten Gegnergeschosses, steil = Mindestanteil nach unten (nie zurück nach oben)
     blick = so weit sieht man nachts · glut = Glutfleck: Radius, Dauer, Schaden, Sekunden bis er heiß ist */
  Object.assign(SP.TERRAIN.warn, { spiegel: 'SPIEGELFELD', sturm: 'SONNENSTURM', nacht: 'NACHTSEITE', grenze: 'DÄMMERUNGSGRENZE' });
  Object.assign(SP.TERRAIN, {
    spiegel: { h: 12, slow: 0.85, steil: 0.15, zeigen: 0.6 },
    sturm: { takt: 0.4, most: 4, dmg: 8, foe: 30, schild: 100, hoch: 24, y: 132, drift: 10 },
    nacht: { blick: 240, zeit: 2 }, grenze: { max: 40, zeigen: 2, saum: 22 },
    glut: { r: 28, life: 3, dmg: 6, warn: 0.35, most: 10 }
  });
  /* Druck (js/game/druck.js): warn = Ansage, fest = so lange vor dem Schuss steht die Linie still, vor = Vorhalt höchstens,
     v = Tempo, kette/takt = Geschosse hintereinander, gasse = Abstand der Bahnen, folge = Sekunden zwischen den Strahlen,
     strahl = halbe Breite, voll = ab so vielen Geschossen im Feld wartet er. Schaden mal dmgMul der Mission. */
  SP.DRUCK = { warn: 0.95, fest: 0.4, vor: 0.8, v: 190, kette: 4, takt: 0.1, gasse: 80, folge: 0.6, strahl: 11, dmg: 11, dmgStrahl: 18, voll: 55 };
  /* Geschosstempo wächst nur bis Mission 6 (1 + 0,1 je Mission); spätere Missionen werden durch ihre Muster schwerer, nicht schneller. */
  SP.SHOT_IDX_MAX = 5;

  /* ---------- Neue Gegner ---------- */
  Object.assign(SP.ENEMIES, {
    /* Ebenbild: fliegt spiegelbildlich zum Spieler (links, wenn er rechts ist) und feuert senkrecht; in der Feldmitte stehen beide voreinander. */
    spiegler: { name: 'Ebenbild', hp: 26, r: 15, speed: 150, ai: 'mimic', credits: 20, color: '#c8f4ff', gun: { every: 2.3, speed: 150, dmg: 12 }, stay: 11 },
    /* Glutling: treibt langsam abwärts; wo er abgeschossen wird, bleibt ein Glutfleck zurück. */
    glutling: { name: 'Glutling', hp: 9, r: 13, speed: 58, ai: 'sine', credits: 9, color: '#ff7a2e', rest: 'glut' }
  });

  /* ---------- Bosse ---------- */
  Object.assign(SP.BOSSES, {
    narziss: { name: 'Narziss', hp: 14000, r: 50, credits: 60000, color: '#bfefff',
      platte: { x: 112, y: 26, w: 116, a: 55 }, bild: 0.5, abstand: 108, luecke: 60 },
    janus: { name: 'Janus', hp: 21000, r: 52, credits: 99000, color: '#ff8f5a', hit: { push: 1.2 },
      haelfte: 38, kreis: 65, luecke: 60, gang: 38 }
  });
  A.boss.narziss = ['photonenfaecher:7', 'prisma:7'];
  A.boss.janus = ['supernova:8', 'frosthagel:8'];
  A.mount.spiegler = [0, 6];
  A.carry.push(
    { jaeger: [0.25, 'frosthagel:6'], schuetze: [0.5, 'rail:6', 'photonenlanze:6'], panzer: [1, 'photonenbombe:6', 'pulsfaecher:6'], bollwerk: [0.8, 'gauss:6'], brutschiff: [1, 'ionenfaecher:6'], minenleger: [0.8, 'frostkugel:6'], querlaeufer: [0.25, 'elektroschuss:6'], spalter: [0.3, 'splitter:6'], spiegler: [0.2, 'photon:6'], drone: [0.04, 'impuls:6'] },
    { jaeger: [0.25, 'funkenhagel:7', 'brandhagel:7'], schuetze: [0.5, 'sonnenlanze:7', 'froststrahl:7'], panzer: [1, 'napalm:7', 'supernova:7'], bollwerk: [0.8, 'thermopuls:7', 'frosthagel:7'], brutschiff: [1, 'frostkugel:7'], minenleger: [0.8, 'streubomben:7'], querlaeufer: [0.25, 'drachen:7'], spalter: [0.3, 'plasmasturm:7'], geschuetz: [0.4, 'froststrahl:7'], drone: [0.04, 'funkenhagel:7'] }
  );

  /* ---------- Missionen ---------- */
  const EIS = '#9fe8ff', KALT = '#8fc8ff';
  SP.LEVELS.push(
    {
      /* Bogen: eine Platte allein – zwei Platten mit Schützen dahinter – das Ebenbild lernt man in Ruhe kennen – die Gasse, in der
         jeder Schuss im Zickzack läuft – Geröll und letztes Plattenpaar – Narziss, der selbst mit Platten und Ebenbild kämpft. */
      id: 'spiegelmeer', name: 'Spiegelmeer', boss: 'narziss', tint: '#7fe3ff',
      desc: 'Ein gefrorenes Meer aus Spiegelschollen: Jeder Schuss prallt einmal ab, auch der eigene. Narziss liebt nur sein Ebenbild.',
      hpMul: 5, dmgMul: 8.6, creditMul: 110, reward: 80000, first: 100000, druck: { every: 3.4, boss: 4.4, art: ['flanke', 'jagd', 'zange', 'peilung'] },
      stages: [
        {
          name: 'Treibeis', welt: 0, druck: { every: 5, boss: 5, art: ['flanke', 'jagd', 'peilung'] }, guard: { type: 'schuetze', name: 'Eiswart', arm: 'photonenlanze:6', hp: 2600, cr: 10000, way: 'acht', call: 'spiegler', every: 7 },
          terrain: [
            { kind: 'spiegel', t: 7, x: 0.5, w: 110, a: 50, speed: 60 },
            { kind: 'spiegel', t: 18, x: 0.25, w: 110, a: 50, speed: 60 }, { kind: 'spiegel', t: 18, x: 0.75, w: 110, a: -50, speed: 60 },
            { kind: 'spiegel', t: 32, x: 0.35, w: 120, a: -55, speed: 60 }, { kind: 'spiegel', t: 36, x: 0.65, w: 120, a: 55, speed: 60 }
          ],
          waves: [
            [1, 'jaeger', 10, 0.3, 's'], [7, 'drone', 12, 0.17, 'r'], [12, 'schuetze', 5, 0.6, 's'], [15, 'spiegler', 1, 0, 0.5],
            [19, 'querlaeufer', 7, 0.45, 'v'], [23, 'jaeger', 10, 0.24, 'v'], [27, 'minenleger', 3, 1, 'v'], [30, 'spiegler', 2, 0.8, 'v'],
            [33, 'hueter', 1, 0, 0.5], [33.5, 'schuetze', 4, 0.5, 's'], [38, 'spalter', 5, 0.55, 's'], [41, 'schuetze', 1, 0, 0.5, 'elite'],
            [43, 'jaeger', 10, 0.24, 'z'], [47, 'kamikaze', 11, 0.22, 'r'], [50, 'drone', 14, 0.13, 's']
          ]
        },
        {
          name: 'Spiegelgasse', welt: 1, guard: { type: 'bollwerk', name: 'Schleifer', arm: 'gauss:6', hp: 2900, cr: 10000, way: 'pendel', call: 'drone', every: 5 },
          terrain: [
            { kind: 'gang', t: 5, speed: 72, step: 120, color: EIS, spiegel: true,
              walls: [[0.12, 0.12], [0.28, 0.14], [0.14, 0.32], [0.30, 0.28], [0.12, 0.30], [0.32, 0.16], [0.24, 0.24], [0.12, 0.12]],
              guns: [[1, 'l'], [2, 'r'], [4, 'l'], [5, 'r'], [6, 'l']] }
          ],
          waves: [
            [1, 'drone', 14, 0.14, 's'], [4, 'jaeger', 6, 0.3, 'v'], [11, 'schuetze', 2, 1, 0.5], [15, 'drone', 14, 0.16, 0.5], [20, 'stachel', 4, 0.8, 0.5],
            [25, 'bollwerk', 1, 0, 0.5], [29, 'kamikaze', 10, 0.28, 0.5],
            [35, 'panzer', 2, 1, 'v'], [36, 'drone', 16, 0.12, 'r'], [39, 'spiegler', 3, 0.6, 's'], [43, 'querlaeufer', 8, 0.36, 'v'], [46, 'panzer', 1, 0, 0.5, 'elite'], [48, 'jaeger', 11, 0.24, 's']
          ]
        },
        {
          name: 'Kabinett', welt: 2,
          terrain: [
            { kind: 'meteore', t: 3, dur: 14, every: 0.9, size: [14, 36], fest: 0.35, speed: [60, 90] },
            { kind: 'spiegel', t: 20, x: 0.28, w: 120, a: 50, speed: 66 }, { kind: 'spiegel', t: 20, x: 0.72, w: 120, a: -50, speed: 66 }
          ],
          waves: [
            [1, 'spalter', 5, 0.5, 's'], [5, 'kamikaze', 10, 0.24, 'r'], [9, 'drone', 16, 0.13, 'z'], [13, 'bollwerk', 3, 0.5, 's'], [17, 'koppler', 1, 0, 0.5],
            [21, 'schuetze', 5, 0.5, 's'], [24, 'spiegler', 3, 0.5, 's'], [27, 'panzer', 3, 0.8, 's'], [28, 'kamikaze', 9, 0.18, 's'], [32, 'bollwerk', 1, 0, 0.5, 'elite'], [34, 'jaeger', 12, 0.22, 'z']
          ]
        }
      ]
    },
    {
      /* Bogen: erster Sturm fast ohne Gegner – Glutlinge – Sturm unter Druck – Nacht: Lichter im Dunkeln, die Kälte trägt alle
         Waffen – die Dämmerung zwingt zur Wahl der Seite – Janus, der beides zugleich ist. */
      id: 'zwielicht', name: 'Zwielicht', boss: 'janus', tint: '#ff8f5a',
      desc: 'Ein Planet, der seiner Sonne immer dieselbe Seite zeigt: Sonnenstürme, dann Nacht, dann Dämmerung. Janus hat zwei Gesichter.',
      hpMul: 7, dmgMul: 14.5, creditMul: 155, reward: 132000, first: 165000, druck: { every: 3.2, boss: 4, art: ['peilung', 'flanke', 'jagd', 'zange'] },
      stages: [
        {
          name: 'Tagseite', welt: 0, guard: { type: 'panzer', name: 'Sonnenknecht', arm: 'napalm:7', hp: 4200, cr: 16500, way: 'kreuz', call: 'glutling', every: 5 },
          terrain: [
            { kind: 'sturm', t: 12, warn: 2.4, dur: 1.4, schilde: [0.25, 0.75] },
            { kind: 'sturm', t: 28, warn: 2.2, dur: 1.6, schilde: [0.2, 0.7] },
            { kind: 'sturm', t: 43, warn: 2.2, dur: 1.6, schilde: [0.5, 0.9] }
          ],
          waves: [
            [1, 'querlaeufer', 9, 0.34, 'v'], [5, 'drone', 16, 0.13, 's'], [9, 'glutling', 4, 0.7, 's'], [18, 'schuetze', 6, 0.5, 's'], [21, 'kamikaze', 9, 0.16, 's'], [22, 'panzer', 2, 1, 'v'],
            [25, 'glutling', 8, 0.4, 'r'], [32, 'drone', 18, 0.12, 'z'], [35, 'minenleger', 3, 0.9, 'v'], [38, 'jaeger', 12, 0.22, 'v'], [41, 'schuetze', 1, 0, 0.5, 'elite'],
            [47, 'drone', 14, 0.13, 'r'], [48, 'panzer', 3, 0.8, 'v'], [50, 'kamikaze', 11, 0.22, 'r'], [52, 'glutling', 7, 0.35, 'r']
          ]
        },
        {
          name: 'Nachtseite', welt: 1, guard: { type: 'brutschiff', name: 'Nachtmahr', arm: 'frostkugel:7', hp: 4700, cr: 16500, way: 'acht', call: 'drone', every: 5 },
          terrain: [
            { kind: 'nacht', t: 0, kuehl: 1.6 },
            { kind: 'plattform', t: 9, x: 0.22, w: 100, h: 44, speed: 60, color: KALT, guns: [[-27, 20], [27, 20]] },
            { kind: 'plattform', t: 15, x: 0.78, w: 100, h: 44, speed: 60, color: KALT, guns: [[-27, 20], [27, 20]] },
            { kind: 'plattform', t: 30, x: 0.5, w: 130, h: 46, speed: 60, color: KALT, guns: [[-40, 21], [40, 21]] }
          ],
          waves: [
            [2, 'drone', 16, 0.14, 's'], [7, 'stachel', 4, 0.7, 'r'], [11, 'jaeger', 10, 0.26, 'z'], [17, 'drone', 18, 0.1, 0.5], [21, 'hueter', 1, 0, 0.5], [21.5, 'schuetze', 5, 0.45, 's'],
            [26, 'bollwerk', 3, 0.6, 'v'], [29, 'elster', 1, 0, 0.1], [33, 'querlaeufer', 9, 0.34, 'v'], [37, 'brutschiff', 2, 1, 'v'], [40, 'panzer', 1, 0, 0.5, 'elite'],
            [44, 'stachel', 7, 0.5, 'r'], [47, 'spalter', 6, 0.45, 's'], [51, 'kamikaze', 12, 0.2, 'r']
          ]
        },
        {
          name: 'Dämmerung', welt: 2,
          terrain: [{ kind: 'grenze', t: 2, dur: 36, von: 0.3, bis: 0.7, zeit: 16, heiss: 0.6, kuehl: 1.6 }],
          waves: [
            [1, 'jaeger', 11, 0.25, 's'], [6, 'glutling', 9, 0.28, 0.2], [6, 'drone', 14, 0.17, 0.8], [11, 'bollwerk', 4, 0.4, 's'], [15, 'koppler', 2, 1.5, 'v'], [18, 'spalter', 5, 0.5, 's'],
            [22, 'jaeger', 11, 0.22, 'v'], [25, 'glutling', 6, 0.35, 0.3], [26, 'panzer', 3, 0.8, 'v'], [29, 'bollwerk', 1, 0, 0.7, 'elite'], [32, 'kamikaze', 13, 0.18, 'r'], [35, 'drone', 16, 0.1, 'z']
          ]
        }
      ]
    }
  );
})();
