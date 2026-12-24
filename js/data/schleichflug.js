/* Schleichflug „Schlafende Riesen“ (SONDEREINSAETZE.md 1): Werte der Kolosse und die Mission. Regeln: js/game/schleichflug.js.
   SP.SCHLEICH ist ein gewöhnliches Level (id, reward, first, creditMul, hpMul, dmgMul, waves); dazu kommen
     still   true: ein leeres Schiff bleibt leer (sonst feuert die Startwaffe), Wingmen schießen nur, wenn das Schiff schießt
     idx     Stärke wie in dieser Mission (ab 0), solange es nicht selbst in SP.LEVELS steht
     herde   Auftritte nach Zeit: [t, 'schlaefer' | 'zieher' | 'schleier' | 'alte', x (Anteil der Breite), y, vx, vy]
             [t, 'nadel', x, Radius] · [t, 'beute', x, Münzen] · [t, 'glimmer', [[Zeit nach t, x, y (Anteil der Höhe)], …]] · [t, 'wrack'] nur nach zwei Niederlagen */
(function () {
  'use strict';
  const SP = window.SP;
  /* laerm = Unruhe je Sekunde, solange eigene Schüsse fliegen · rempler = Unruhe je Berührung, höchstens alle rempelTakt s ·
     nah, leise, hektik = wer näher als nah am Rand eines Riesen schneller als leise fliegt, stört ihn: hektik je Sekunde bei doppeltem Tempo ·
     mild = Anteil von rempler und hektik, der mit Licht bleibt · nachbar = so weit schreckt ein Erwachter andere auf (um schreck) ·
     still = so viele Sekunden Ruhe besänftigen einen Wachen · abklingen = Unruhe, die je Sekunde Stille vergeht ·
     licht = so weit weichen sie dem Licht aus, mit weg Einheiten/s, höchstens weit · sicht, hof = Halbmesser des Ausschnitts mit und ohne Licht ·
     dunkel = Deckkraft der Finsternis außerhalb · stups = so schnell schiebt ein Ruhiger das Schiff beiseite ·
     alteLicht, alteDunkel = Anteil je Sekunde, mit dem die Alte erwacht und Platz macht · ab der Niederlage wrack kommt das Wrack */
  SP.KOLOSS = {
    laerm: 0.34, rempler: 0.6, rempelTakt: 1.2, nah: 60, leise: 190, hektik: 1.5, mild: 0.6, nachbar: 230, schreck: 0.45, still: 4, abklingen: 0.2,
    licht: 80, weg: 40, weit: 45, sicht: 150, hof: 58, dunkel: 0.975, stups: 300, alteLicht: 0.26, alteDunkel: 0.13, wrack: 2, ende: 6.5,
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
    /* friede = Zugabe, wenn bis zum Schluss niemand erwacht ist. Alle Münzen 15 400 + Friede 9 000 gegen Münzen + alle Abschüsse 22 300 */
    hpMul: 1.7, dmgMul: 3.1, creditMul: 2.2, reward: 10800, first: 13500, muenze: 700, friede: 9000, tempo: 1, waves: [], terrain: [],
    herde: [
      /* Ein Schläfer allein; Glimmer ziehen an ihm vorbei, die Beute liegt dicht neben ihm */
      [0.5, 'schlaefer', 0.5, -70, 0, 46], [1.5, 'glimmer', [[0, 0.15, 1.05], [2.5, 0.42, 0.62], [5, 0.5, 0.3], [6.5, 0.5, 0.2], [10, 0.4, -0.1]]],
      [1.8, 'beute', 0.75, 4], [4, 'wrack'],
      /* Paar mit engem Durchflug */
      [12.5, 'schlaefer', 0.19, -70, 0, 45], [13, 'schlaefer', 0.81, -75, 0, 45], [14, 'beute', 0.5, 5],
      /* Zieher queren im Dunkeln, dazu Nadeln; Glimmer zeigen das erste Tor */
      [20.5, 'zieher', -0.28, 60, 46, 34], [22, 'beute', 0.14, 4], [25, 'zieher', 1.28, 30, -46, 36],
      [24, 'nadel', 0.02, 46], [24, 'nadel', 0.28, 30], [24, 'nadel', 0.84, 50], [23.5, 'glimmer', [[0, 0.8, 1.05], [2.5, 0.6, 0.6], [5, 0.55, 0.2], [7, 0.53, -0.1]]],
      [29, 'nadel', 0.1, 46], [29.5, 'nadel', 0.45, 32], [29, 'nadel', 0.98, 36], [29.2, 'beute', 0.72, 4],
      /* Schleier hängen quer, dahinter liegt etwas, und noch ein Zieher kommt */
      [31.5, 'schleier', 0.26, -90, 0, 45], [35.5, 'schleier', 0.75, -90, 0, 45], [36, 'beute', 0.4, 5], [37.5, 'zieher', -0.28, 70, 50, 38], [40, 'nadel', 0.97, 36],
      [38, 'glimmer', [[0, 0.2, 1.05], [3, 0.35, 0.6], [6, 0.45, 0.3], [9, 0.5, 0.12]]],
      [46, 'alte', 0.5, -135, 0, 46]
    ]
  };
})();
