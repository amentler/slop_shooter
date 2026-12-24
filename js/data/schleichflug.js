/* Schleichflug „Schlafende Riesen“ (SONDEREINSAETZE.md 1): Werte der Kolosse und die Mission. Regeln: js/game/schleichflug.js.
   SP.SCHLEICH ist ein gewöhnliches Level (id, reward, first, creditMul, hpMul, dmgMul, waves); dazu kommen
     still   true: ein leeres Schiff bleibt leer (sonst feuert die Startwaffe), Wingmen schießen nur, wenn das Schiff schießt
     idx     Stärke wie in dieser Mission (ab 0), solange es nicht selbst in SP.LEVELS steht
     herde   Auftritte nach Zeit: [t, 'schlaefer' | 'zieher' | 'schleier' | 'alte', x (Anteil der Breite), y, vx, vy]
             [t, 'nadel', x, Radius] · [t, 'beute', x, Münzen] · [t, 'glimmer', [[Zeit nach t, x, y (Anteil der Höhe)], …]] · [t, 'wrack'] nur nach zwei Niederlagen */
(function () {
  'use strict';
  const SP = window.SP;
  /* laerm = Unruhe je Sekunde, solange eigene Schüsse fliegen · rempler = Unruhe je Berührung ohne Licht, höchstens alle rempelTakt s ·
     nachbar = so weit schreckt ein Erwachter andere auf (um schreck) · still = so viele Sekunden Ruhe besänftigen einen Wachen ·
     abklingen = Unruhe, die je Sekunde Stille vergeht · licht = so weit weichen sie dem Licht aus, mit weg Einheiten/s, höchstens weit ·
     sicht = so weit macht das Licht Dunkles sichtbar, dunkel = Deckkraft im Dunkeln · stups = so schnell schiebt ein Ruhiger das Schiff beiseite ·
     alteLicht, alteDunkel = Anteil je Sekunde, mit dem die Alte erwacht und Platz macht · ab der Niederlage wrack kommt das Wrack */
  SP.KOLOSS = {
    laerm: 0.34, rempler: 0.36, rempelTakt: 1.2, nachbar: 230, schreck: 0.45, still: 4, abklingen: 0.2,
    licht: 125, weg: 95, weit: 120, sicht: 190, dunkel: 0.34, stups: 300, alteLicht: 0.26, alteDunkel: 0.09, wrack: 2, ende: 6.5,
    ram: 26, stoss: { push: 2, stun: 0.25 },
    arten: {
      schlaefer: { name: 'Schläfer', r: 56, hp: 3400, credits: 260, speed: 0 },
      zieher:    { name: 'Zieher',   r: 34, hp: 3000, credits: 240, speed: 0 },
      schleier:  { name: 'Schleier', r: 48, hp: 2600, credits: 220, speed: 0 },
      alte:      { name: 'Die Alte', r: 60, hp: 15000, credits: 1200, speed: 0 }
    },
    farbe: { ruhig: '#58d6ea', unruhig: '#ff9a4d', wach: '#ff2e5e', licht: '#fff6c0' },
    /* Angriffe der Wachen: alle = Pause, vor = Ansage (js/game/ansage.js), Schaden mal dmgMul der Mission */
    angriff: { alle: { zieher: 2.1, schlaefer: 2.3, schleier: 2.4, alte: 1.5 }, vor: 0.9, schuss: 15, faden: 24, tempo: 165, jagd: 430, jagdZeit: 0.85 }
  };
  SP.SCHLEICH = {
    id: 'schleich', name: 'Schlafende Riesen', tint: '#58d6ea', still: true, idx: 2,
    desc: 'Etwas Großes zieht durch die Dunkelheit. Es hat noch niemandem etwas getan.',
    hpMul: 1.7, dmgMul: 3.1, creditMul: 11.4, reward: 10800, first: 13500, muenze: 500, tempo: 1, waves: [], terrain: [],
    herde: [
      /* Ein Schläfer allein; Glimmer ziehen hindurch, und er macht ihnen Platz */
      [0.5, 'schlaefer', 0.5, -70, 0, 40], [2.5, 'glimmer', [[0, 0.15, 1.05], [2.5, 0.42, 0.62], [5, 0.5, 0.3], [6.5, 0.5, 0.2], [10, 0.4, -0.1]]],
      [4, 'wrack'],
      [10, 'beute', 0.5, 5],
      /* Zieher queren */
      [13, 'zieher', -0.28, 60, 42, 32], [19, 'zieher', 1.28, 40, -42, 34], [21, 'beute', 0.12, 4],
      /* Nadeln im Dunkeln: Tore, die Glimmer zeigen das erste */
      [25, 'nadel', 0.02, 46], [25, 'nadel', 0.27, 30], [25, 'nadel', 0.8, 52], [25, 'glimmer', [[0, 0.8, 1.05], [2.5, 0.55, 0.6], [5, 0.52, 0.2], [7, 0.5, -0.1]]],
      [29, 'nadel', 0.14, 50], [29.4, 'nadel', 0.44, 34], [28.8, 'nadel', 0.98, 40], [29.2, 'beute', 0.73, 4],
      [33, 'nadel', 0.0, 34], [33.3, 'nadel', 0.6, 42], [33, 'nadel', 0.86, 34], [34, 'beute', 0.97, 5],
      /* Schleier hängen quer, dahinter liegt etwas */
      [36, 'schleier', 0.26, -90, 0, 38], [40, 'schleier', 0.76, -90, 0, 38], [41.5, 'beute', 0.8, 6], [43, 'glimmer', [[0, 0.1, 1.05], [3, 0.3, 0.55], [6, 0.52, 0.25], [8, 0.55, -0.1]]],
      /* Paar mit engem Durchflug */
      [47, 'schlaefer', 0.17, -70, 0, 42], [47.6, 'schlaefer', 0.83, -75, 0, 42], [49, 'beute', 0.5, 5],
      /* alles zusammen */
      [55, 'zieher', -0.28, 70, 46, 34], [57, 'nadel', 0.62, 32], [57.5, 'nadel', 0.95, 40], [59, 'schleier', 0.3, -90, 0, 42], [63, 'zieher', 1.28, 30, -48, 38], [64, 'beute', 0.06, 5],
      [66, 'schlaefer', 0.55, -70, 0, 44], [67, 'nadel', 0.05, 40], [67.4, 'nadel', 0.96, 34], [69, 'beute', 0.55, 6],
      [73, 'schleier', 0.76, -90, 0, 44], [72, 'glimmer', [[0, 0.2, 1.05], [3, 0.35, 0.6], [6, 0.45, 0.3], [9, 0.5, 0.12]]],
      [84, 'alte', 0.5, -135, 0, 42]
    ]
  };
})();
