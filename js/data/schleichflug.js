/* Schleichflug „Schlafende Riesen“ (SONDEREINSAETZE.md 1): Werte der Kolosse und die Mission. Regeln: js/game/schleichflug.js.
   SP.SCHLEICH ist ein gewöhnliches Level (id, reward, first, creditMul, hpMul, dmgMul, waves); dazu kommen
     still   true: ein leeres Schiff bleibt leer (sonst feuert die Startwaffe), Wingmen schießen nur, wenn das Schiff schießt
     idx     Stärke wie in dieser Mission (ab 0), solange es nicht selbst in SP.LEVELS steht
     vorspann  Szene vor dem ersten Flug (Regel G.TER.vorspann): flug = der Fremde kommt, feuer = er schießt, weckt, tell = der Riese holt aus, schlag = der Fremde
             zerbricht, still = der Riese schläft wieder ein, ende; Sekunden. x, y = Ort des Riesen (Anteil der Breite, Einheiten), derselbe wie der des ersten Schläfers
     satz    zweite Zeile unter dem Namen der Mission, solange die Waffen vom Start her schweigen
     herde   Auftritte nach Zeit: [t, 'schlaefer' | 'zieher' | 'schleier' | 'alte', x (Anteil der Breite), y, vx, vy]
             [t, 'nadel', x, Radius] · [t, 'beute', x, Münzen] · [t, 'glimmer', [[Zeit nach t, x, y (Anteil der Höhe)], …]] ·
             mit 'zug' dahinter steht statt y die Zeit, zu der ein Schläfer an dieser Stelle aufträte: Sie führen dann durch die Mauern · [t, 'wrack'] nur nach zwei Niederlagen. Gezählt wird ab dem Ende des Vorspanns */
(function () {
  'use strict';
  const SP = window.SP;
  /* laerm = Unruhe je Sekunde, solange eigene Schüsse fliegen · rempler = Unruhe je Berührung, höchstens alle rempelTakt s ·
     nah, leise, hektik = wer näher als nah am Rand eines Riesen schneller als leise fliegt, stört ihn: hektik je Sekunde bei doppeltem Tempo ·
     mild = Anteil von rempler und hektik, der mit Licht bleibt · nachbar = so weit schreckt ein Erwachter andere auf (um schreck) ·
     still = so viele Sekunden Ruhe besänftigen einen Wachen · abklingen = Unruhe, die je Sekunde Stille vergeht ·
     licht = so weit weichen sie dem Licht aus, mit weg Einheiten/s, höchstens weit · sicht, hof = Halbmesser des Ausschnitts mit und ohne Licht ·
     dunkel = Deckkraft der Finsternis außerhalb · stups = so schnell schiebt ein Ruhiger das Schiff beiseite ·
     alteLicht, alteDunkel = Anteil je Sekunde, mit dem die Alte erwacht und Platz macht · ab der Niederlage wrack kommt das Wrack, nach treibt Sekunden zieht es davon ·
     mauer = Unruhe aller Riesen im Umkreis nachbar, wenn das Schiff eine Mauer rammt */
  SP.KOLOSS = {
    laerm: 0.34, rempler: 0.6, rempelTakt: 1.2, nah: 60, leise: 190, hektik: 1.5, mild: 0.6, nachbar: 230, schreck: 0.45, still: 4, abklingen: 0.2,
    licht: 80, weg: 40, weit: 45, sicht: 150, hof: 58, dunkel: 0.975, stups: 300, alteLicht: 0.26, alteDunkel: 0.13, wrack: 2, treibt: 76, mauer: 0.35, ende: 6.5,
    arten: {
      schlaefer: { name: 'Sleeper', r: 56, hp: 3400, credits: 170, speed: 0 },
      zieher:    { name: 'Drifter',   r: 34, hp: 3000, credits: 160, speed: 0 },
      schleier:  { name: 'Veil', r: 48, hp: 2600, credits: 145, speed: 0 },
      alte:      { name: 'The Old One', r: 60, hp: 15000, credits: 900, speed: 0 }
    },
    farbe: { ruhig: '#58d6ea', unruhig: '#ff9a4d', wach: '#ff2e5e', licht: '#fff6c0' },
    /* Angriffe der Wachen: alle = Pause, vor = Ansage (js/game/ansage.js), Schaden mal dmgMul der Mission */
    angriff: { alle: { zieher: 2.1, schlaefer: 2.3, schleier: 2.4, alte: 1.5 }, vor: 0.9, schuss: 15, faden: 24, tempo: 165, jagd: 430, jagdZeit: 0.85 }
  };
  SP.SCHLEICH = {
    id: 'schleich', name: 'Sleeping Giants', tint: '#58d6ea', still: true, idx: 2,
    desc: 'Something big is moving through the dark. It hasn\'t harmed anyone yet.',
    /* wand = Anteil des üblichen Schadens an Nadeln und Mauern: Die Strecke ist lang, und im Dunkeln stößt jeder einmal an ·
       friede = Zugabe, wenn bis zum Schluss niemand erwacht ist. Alle Münzen 17 500 + Friede 9 000 gegen Münzen + alle Abschüsse 25 100 */
    hpMul: 1.7, dmgMul: 3.1, wand: 0.6, creditMul: 2.2, reward: 10800, first: 13500, muenze: 500, friede: 9000, tempo: 1, waves: [],
    satz: 'WEAPONS ARE SILENT', vorspann: { flug: 0.4, feuer: 0.8, weckt: 2, tell: 2.3, schlag: 3, still: 3.7, ende: 5.4, x: 0.5, y: 170, text: 'Tap to skip' },
    /* Mauern aus Fels (js/data/mechaniken.js): offen = fehlende Platten, 0 links bis 4 rechts. Sie sinken so schnell wie die Schläfer: Ein Riese mit der Zeit t liegt
       auf einer Höhe mit der Mauer der Zeit t, eine Sekunde sind 45 Einheiten. Den Weg durch die Öffnung belegt der Selbsttest „schleichbahn“. */
    terrain: [
      { kind: 'mauer', t: 30, stufe: 1, tempo: 45, look: 'fels', offen: [0, 1] },
      { kind: 'mauer', t: 56, stufe: 1, tempo: 45, look: 'fels', offen: [4] }, { kind: 'mauer', t: 62.8, stufe: 1, tempo: 45, look: 'fels', offen: [0] }
    ],
    herde: [
      /* Ruhiger Anfang: der Riese aus dem Vorspann, allein; Glimmer ziehen an ihm vorbei, die Beute liegt dicht hinter ihm */
      [0, 'schlaefer', 0.5, 170, 0, 40], [0.4, 'glimmer', [[0, 0.15, 1.05], [2.5, 0.3, 0.62], [4.5, 0.28, 0.35], [6.5, 0.45, 0.12], [8.5, 0.4, -0.1]]],
      [2, 'beute', 0.75, 4], [4, 'wrack'],
      /* Paar mit engem Durchflug */
      [7, 'schlaefer', 0.19, -70, 0, 45], [7.5, 'schlaefer', 0.81, -75, 0, 45], [8.5, 'beute', 0.5, 5], [11.5, 'nadel', 0.95, 40],
      /* Zieher queren im Dunkeln, dazu Nadeln */
      [14.5, 'zieher', -0.28, 60, 46, 34], [16, 'beute', 0.14, 4], [19, 'zieher', 1.28, 30, -46, 36],
      [18, 'nadel', 0.02, 46], [18, 'nadel', 0.28, 30], [18, 'nadel', 0.84, 50], [17.5, 'glimmer', [[0, 0.8, 1.05], [2.5, 0.6, 0.6], [5, 0.55, 0.2], [7, 0.53, -0.1]]],
      [23, 'nadel', 0.1, 46], [23.5, 'nadel', 0.45, 32], [23, 'nadel', 0.98, 36], [23.2, 'beute', 0.72, 4],
      /* Mauer: offen links. Davor liegt ein Schläfer in der Mitte, rechts unter der Wand lockt Beute, dahinter schläft der nächste genau vor der Öffnung */
      [27.3, 'schlaefer', 0.64, -70, 0, 45], [28.6, 'beute', 0.92, 4], [33.8, 'schlaefer', 0.2, -70, 0, 45],
      [36, 'glimmer', [[0, 0.5, 15], [3, 0.3, 27], [4.5, 0.2, 30], [6, 0.22, 31.6], [8, 0.55, 34], [10.5, 0.6, 42], [12, 0.6, 50]], 'zug'],
      /* Schleier hängen quer, dahinter liegt etwas, und Zieher kreuzen */
      [39.5, 'schleier', 0.26, -90, 0, 45], [43.5, 'schleier', 0.75, -90, 0, 45], [44, 'beute', 0.4, 5], [46, 'zieher', -0.28, 70, 50, 38], [48, 'nadel', 0.97, 36],
      [46, 'glimmer', [[0, 0.2, 1.05], [3, 0.35, 0.6], [6, 0.45, 0.3], [9, 0.5, 0.12], [10, 0.5, -0.1]]], [50, 'zieher', 1.28, 30, -46, 36], [52, 'nadel', 0.16, 40], [52.5, 'nadel', 0.43, 26],
      /* Engste Stelle: zwischen zwei Mauern, rechts hinein und links hinaus, in der Kammer liegt ein Schläfer */
      [59.4, 'schlaefer', 0.5, -70, 0, 45],
      [62, 'glimmer', [[0, 0.55, 41], [3, 0.88, 53.5], [4.6, 0.9, 56.2], [5.6, 0.87, 57.2], [7.2, 0.5, 57.25], [8.8, 0.13, 57.6], [10, 0.1, 60.8], [11.2, 0.12, 63.2], [13.5, 0.3, 72], [15, 0.4, 78]], 'zug'],
      /* Aufatmen, dann die Alte */
      [65, 'beute', 0.14, 5], [68, 'schlaefer', 0.3, -70, 0, 45], [67, 'nadel', 0.95, 36], [71, 'zieher', 1.28, 30, -46, 36], [73, 'beute', 0.75, 4], [75.5, 'schleier', 0.8, -90, 0, 45],
      [76, 'glimmer', [[0, 0.2, 1.05], [3, 0.3, 0.6], [6, 0.45, 0.35], [10, 0.5, 0.12]]], [77, 'glimmer', [[0, 0.8, 1.05], [3, 0.7, 0.65], [6, 0.55, 0.4], [10, 0.52, 0.14]]], [79.5, 'glimmer', [[0, 0.4, 1.05], [3, 0.6, 0.7], [6, 0.52, 0.45], [9, 0.48, 0.16]]],
      [82, 'alte', 0.5, -135, 0, 46]
    ]
  };
})();
