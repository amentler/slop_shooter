/* Vektorglut – die Stücke (SP.songs.list) samt Schlagzeugmustern (drums) und Fills (fills). Eigene Kompositionen, nur Daten.
   Tonfolge = Zeichen im Sechzehntelraster, 16 je Takt; Zahlen sind Halbtöne über dem Grundton (root, MIDI):
     5 abgedämpfter Anschlag   P5 offener Powerchord   V5 Powerchord, der nach unten wegtaucht   n5 offener Einzelton (mit Oktave)
     ^5 Ton von unten gezogen  >5 hinübergleiten ohne Anschlag   0:3:7 mehrere Töne (Fläche)
     -  Ton halten   ~ halten mit Vibrato   . Stille
   Abschnitt: n Name, bars Takte, g Gitarren (links und rechts eigene Aufnahme), b Bass (fehlt er, doppelt er die Gitarre), l Lead (h = zweistimmig),
     a Synthesizer-Figur (Ebene für dichte Wellen), p Fläche, d Schlagzeugmuster je Takt, f Fill im letzten Takt, solo 'l' = erste Takte nur linke Gitarre.
     g, b, a, p und d wiederholen sich bis zum Ende des Abschnitts, l erklingt einmal.
   Stück: gain = Pegel (sonst 1), loop = Abschnitt, bei dem es nach dem Ende weitergeht (das Intro erklingt nur einmal). */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};
  /* Muster t mit eingesetzter Tonstufe @ für jede genannte Stufe */
  function T(t) { return Array.prototype.slice.call(arguments, 1).map(function (n) { return t.replace(/@/g, n); }); }

  /* Schlagzeug: k Bassdrum, s Snare, h Hi-Hat zu, o offen, r Ride, c Crash, 1–3 Toms hoch bis tief. X laut, x normal, i leise. */
  const D = {
    rock:  { k: 'X.....x.X.x.....', s: '....X.......X..i', h: 'X.x.X.x.X.x.X.x.' },
    rock2: { k: 'X..x..x.X.x..x..', s: '....X.......X...', h: 'X.x.X.x.X.x.X...', o: '..............x.' },
    trieb: { k: 'X.x.x.x.X.x.x.x.', s: '....X.......X...', h: 'X.x.X.x.X.x.X.x.' },
    galopp:{ k: 'X.xxX.xxX.xxX.xx', s: '....X.......X...', h: 'X...X...X...X...' },
    chor:  { k: 'X.....x.X.x...x.', s: '....X.......X...', c: 'x.......i.......', o: 'x.x.x.x.x.x.x.x.' },
    ride:  { k: 'X..x..x.X..x..x.', s: '....X.......X...', r: 'X.x.X.x.X.x.X.x.' },
    halb:  { k: 'X.....x....x....', s: '........X.......', h: 'X...x...X...x...' },
    halbC: { k: 'X..x..x...xx....', s: '........X......i', c: 'x...............', o: 'x...x...x...x...' },
    stampf:{ k: 'XX.x..xX.x..x...', s: '........X.......', h: 'X...X...X...X...' },
    stampf2:{k: 'XX.x..xX.x..X...', s: '....X.......X...', h: 'X...X...X...X...' },
    duenn: { k: 'X..x..x...xx....', s: '........X.......', h: 'x.i.x.i.x.i.x.i.' },
    polka: { k: 'X...X...X...X...', s: '..X...X...X...X.', h: 'X.x.X.x.X.x.X.x.' },
    dbeat: { k: 'X.....x.x.....x.', s: '....X.......X...', o: 'x...x...x...x...' },
    doppel:{ k: 'xxxxxxxxxxxxxxxx', s: '....X.......X...', r: 'X...X...X...X...' },
    doppelC:{k: 'xxxxxxxxxxxxxxxx', s: '....X.......X...', c: 'x.......x.......', o: '....x.......x...' },
    akzent:{ k: 'X..X..X..X..X.X.', s: '....X.......X...', c: 'x...............', h: 'x..x..x..x..x.x.' },
    schlag:{ k: 'X...............', c: 'X...............' },
    toms:  { k: 'X.......X.......', 3: 'X..x..X...x..x..', 2: '........x...x...', s: '........X.......' },
    zaehl: { h: 'x...x...x...x...' },
    groove:{ k: 'X..x...x..x.....', s: '....x..i.i..x..i', h: 'x.ixx.ixx.ixx.i.' },
    groove2:{k: 'X..x...x..x...x.', s: '....x..i.i..x...', h: 'x.ixx.ixx.ixx...', o: '..............x.' },
    grooveR:{k: 'X..x...x..x.....', s: '....x..i.i..x..i', r: 'x..xx.x.x..xx.x.' },
    ruhig: { k: 'x.........x.....', h: 'i.i.x.i.i.i.x.i.' }
  };
  /* Fills: ab welchem Sechzehntel sie das Muster ersetzen */
  const F = {
    kurz:   { from: 12, s: '............xxXX', k: '............X...' },
    halb:   { from: 8,  s: '........XxxX....', 1: '............xx..', 3: '..............XX', k: '........X...X...' },
    lauf:   { from: 0,  s: 'XxxX............', 1: '....Xxxx........', 2: '........Xxxx....', 3: '............XxXX', k: 'X...X...X...X...' },
    synk:   { from: 0,  s: 'X..X..X...X.XXXX', c: 'x..x..x...x.....', k: 'X..X..X...X.X.X.' },
    wirbel: { from: 0,  s: 'iiiiiixxxxxxXXXX', k: 'X...X...X...X...' },
    tomtri: { from: 4,  1: '....X..x........', 2: '.......xX..x....', 3: '..........X.XxXX', s: '....X...X...X...', k: '....X..X..X.X.X.' },
    stopp:  { from: 8,  s: '........X.....XX', c: '........X.......', k: '........X.......' },
    klein:  { from: 12, s: '............x.xx', 3: '.............x..' }
  };
  const FILLS = ['kurz', 'halb', 'lauf', 'synk', 'tomtri', 'wirbel'];

  const S = {};

  /* 1) Zündung – treibender Synth-Rock mit galoppierenden Gitarren und hymnischem Refrain. e-Moll, 150. */
  const Z1 = '0 - 0 0 P3 - 0 0 0 - 0 0 P2 - P3 -', Z2 = '0 - 0 0 P7 - 0 0 P5 - 0 0 P3 - P2 -';
  const ZV = ['0 - 0 - 0 - 0 - 0 - 0 - P3 - 0 -', '0 - 0 - 0 - 0 - P-2 - - - P3 - P2 -', '0 - 0 - 0 - 0 - 0 - 0 0 P5 - P3 -', '-4 - -4 - P-4 - - - P-2 - - - -2 - -2 -'];
  const ZR = function (n) { return ('P@ - - - P@ - @ P@ - - P@ - @ @ @ @').replace(/@/g, n); };
  const ZL = ['12 - - - - - 10 - 7 - - - - - 8 -', '10 - - ~ ~ ~ 5 - 7 - - - 10 - - -', '12 - - - 14 - 15 - - - 14 - 12 - 10 -', '7 - - ~ ~ ~ ~ ~ ~ ~ ~ ~ . . 7 8',
    '15 - - - - - 14 - 12 - - - 10 - 12 -', '14 - - - - - 10 - 14 - - - 15 - 17 -', '^19 - - - ~ ~ ~ ~ 17 - - - 14 - - -', '11 - - - 14 - - - 11 - - - 7 - - -'];
  const ZG = [-4, -2, 0, 3, -4, -2, 7, 7].map(ZR), ZA = ['0 12 7 12 3 12 7 12 0 12 7 12 3 12 7 12', '0 12 7 12 5 12 7 12 -2 10 5 10 2 10 5 10'];
  S.zuendung = { name: 'Zündung', bpm: 150, root: 40, loop: 1, key: 'e-Moll', sec: [
    { n: 'Intro', bars: 4, g: [Z1, Z2], solo: 2, d: ['zaehl', 'zaehl', 'rock', 'rock2'], f: 'lauf' },
    { n: 'Strophe', bars: 8, g: ZV, a: ZA, d: ['trieb', 'trieb', 'rock2', 'trieb'], f: 'halb' },
    { n: 'Aufbau', bars: 4, g: T('P@ - - - @ - @ @ P@ - - - @ - @ @', 5, 8, 10).concat('P7 . . P7 . . P7 . 7 7 7 7 7 7 7 7'), p: T('@ - - - - - - - - - - - - - - -', '5:8:12', '8:12:15', '10:14:17', '7:11:14'), d: ['trieb', 'trieb', 'galopp', 'akzent'], f: 'wirbel' },
    { n: 'Refrain', bars: 8, g: ZG, l: ZL, d: ['chor', 'chor', 'chor', 'rock2'], f: 'synk' },
    { n: 'Riff', bars: 4, g: [Z1, Z2], d: ['galopp', 'rock2'], f: 'kurz', a: ZA },
    { n: 'Strophe 2', bars: 8, g: [ZV[2], ZV[1], ZV[0], ZV[3]], a: ZA, l: ['. . . . . . . . . . . . . . . .', '. . . . . . . . 10 12 >14 - 12 - 10 -', '7 - ~ ~ . . . . . . . . . . . .', '. . . . . . . . 7 8 10 - 14 - >15 ~',
      '. . . . . . . . . . . . . . . .', '. . . . . . . . 19 17 15 14 12 - 10 -', '^12 - - ~ ~ ~ . . . . . . . . . .', '. . . . . . . . 3 5 7 10 12 14 15 17'], d: ['galopp', 'trieb', 'galopp', 'rock2'], f: 'tomtri' },
    { n: 'Refrain 2', bars: 8, g: ZG, l: ZL, h: 1, d: ['chor', 'chor', 'ride', 'chor'], f: 'lauf' },
    { n: 'Bridge', bars: 8, g: T('P@ - - - - - - - - - - - - - - - - - - - - - - - @ - - - @ - - -', 5, -4, 1, 7), a: ['0 7 12 7 15 7 12 7 0 7 12 7 14 7 12 7', '-4 3 8 3 12 3 8 3 -4 3 8 3 10 3 8 3'], p: T('@ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -', '5:8:12', '3:8:12', '5:8:13', '6:11:14'), d: ['halb', 'halb', 'toms', 'halbC'], f: 'wirbel' },
    { n: 'Solo', bars: 8, g: T('@ - @ - P@ - @ @ @ - @ - P@ - @ -', 0, -2, -4, 7), l: ['0 3 7 12 7 3 0 3 7 12 15 12 7 12 15 19', '-2 2 5 10 5 2 10 14 17 14 10 5 10 14 17 22', '20 - - ~ ~ ~ 19 17 15 17 15 14 12 14 12 10', '11 14 19 14 11 7 11 14 19 - - ~ ~ ~ ~ ~',
      '^24 - - ~ ~ - 22 - 19 - 22 19 17 19 17 15', '14 15 17 14 15 17 14 15 17 19 17 15 14 12 10 14', '12 15 19 15 12 15 19 15 12 15 20 15 12 15 20 24', '23 - - ~ ~ ~ ~ ~ ^26 - - ~ ~ ~ ~ ~'], d: ['galopp', 'galopp', 'ride', 'galopp'], f: 'synk' },
    { n: 'Schlussrefrain', bars: 8, g: ZG, l: ZL, h: 1, a: ZA, d: ['chor', 'doppelC'], f: 'lauf' }] };

  /* 2) Schwerkraft – schwerer, synkopierter Stampfer in halbem Tempo. d-Moll mit phrygischer Sekunde, 104. */
  const W1 = '0 0 . 0 . . 0 0 . 0 . . P1 - 0 .', W2 = '0 0 . 0 . . 0 0 P6 - P5 - P3 - P1 -', W3 = '0 0 . 0 . . 0 0 . 0 . P3 - P1 - .';
  const WG = T('P@ - - - - - @ @ P@ - - - @ @ @ @', 8, 10, 0, 3, 5, 8, 7, 7), WA = ['0 . 12 . 7 . 12 . 13 . 12 . 7 . 5 .', '0 . 12 . 7 . 12 . 15 . 13 . 12 . 8 .'];
  const WL = ['12 - - ~ ~ ~ ~ ~ 8 - - - 10 - 12 -', '10 - - ~ ~ ~ 8 - 7 - - - 5 - - -', '12 - - - 14 - - - ^15 - - ~ ~ ~ ~ ~', '15 - 14 - 12 - - - 10 - - ~ ~ ~ ~ ~',
    '8 - - ~ ~ ~ ~ ~ 12 - - - 10 - 8 -', '15 - - ~ ~ ~ ~ ~ 17 - - - 15 - 12 -', '^19 - - - ~ ~ ~ ~ ~ ~ ~ ~ 17 - 15 -', '14 - - - 15 - 14 - 11 - - ~ ~ ~ ~ ~'];
  S.schwerkraft = { name: 'Schwerkraft', bpm: 104, root: 38, loop: 1, key: 'd-Moll (phrygisch gefärbt)', sec: [
    { n: 'Intro', bars: 4, g: [W1, W2, W1, W3], solo: 1, d: ['zaehl', 'toms', 'stampf', 'stampf'], f: 'lauf' },
    { n: 'Strophe', bars: 8, g: ['0 . . 0 . . 0 . . . 0 0 P-2 - - -', '0 . . 0 . . 0 . P1 - - - . . . .', '0 . . 0 . . 0 . . . 0 0 P3 - P1 -', '0 0 . 0 . . 0 . P6 - - - P5 - - -'], a: WA, d: ['duenn', 'duenn', 'duenn', 'stampf'], f: 'halb' },
    { n: 'Aufbau', bars: 2, g: T('P@ - @ @ @ - @ @ P@ - @ @ @ - @ @', 5, 6), p: T('@ - - - - - - - - - - - - - - -', '5:8:12', '6:10:13'), d: ['stampf2', 'trieb'], f: 'wirbel' },
    { n: 'Refrain', bars: 8, g: WG, l: WL, p: T('@ - - - - - - - - - - - - - - -', '3:8:12', '5:10:14', '3:7:12', '3:7:10', '5:8:12', '3:8:12', '4:7:11', '4:7:11'), d: ['halbC', 'halbC', 'halbC', 'stampf2'], f: 'tomtri' },
    { n: 'Riff', bars: 4, g: [W1, W2, W3, W2], a: WA, d: ['stampf', 'stampf2'], f: 'synk' },
    { n: 'Bridge', bars: 8, g: ['P0 - - - - - - - - - - - - - - -', 'n0 - - - n1 - - - n7 - n6 - n5 - n1 -', 'P1 - - - - - - - - - - - 1 - 1 -', 'n1 - - - n0 - - - n8 - n7 - n5 - n3 -'], a: ['0 7 12 15 12 7 0 7 12 15 19 15 12 7 12 7', '1 8 13 17 13 8 1 8 13 17 20 17 13 8 13 8'], p: T('@ - - - - - - - - - - - - - - -', '0:7:12', '0:3:7', '1:5:8', '1:8:13'), d: ['toms', 'halb'], f: 'stopp' },
    { n: 'Solo', bars: 8, g: [W1, W3, W2, W1], l: ['^12 - - - ~ ~ ~ ~ 10 - 12 10 8 - 7 -', '5 - 7 - 8 7 5 - 3 - - ~ ~ ~ . .', '^17 - - - ~ ~ 15 - 17 15 12 - 10 - 12 -', '13 - - - 12 - 10 - 8 10 8 7 5 - - -',
      '0 3 5 7 8 10 12 13 15 13 12 10 8 7 5 3', '^19 - - ~ ~ ~ 17 - 15 - 13 - 12 - 10 -', '12 15 17 12 15 17 12 15 17 18 17 15 12 10 8 10', '^24 - - ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ . .'], d: ['stampf2', 'stampf2', 'stampf', 'trieb'], f: 'lauf' },
    { n: 'Schlussrefrain', bars: 8, g: WG, l: WL, h: 1, a: WA, d: ['halbC', 'halbC', 'stampf2', 'halbC'], f: 'tomtri' }] };

  /* 3) Überschall – schneller Punk-Metal mit offenen Achteln. a-Moll, 172. */
  const U1 = '0 - 0 0 0 - P-2 - 0 - 0 0 0 - P3 -', U2 = '0 - 0 0 0 - P-2 - P8 - P7 - P3 - P2 -', UV = '@ - @ - @ - @ - @ - @ - P@ - @ -';
  const UG = T('P@ - P@ - P@ - @ @ P@ - P@ - P@ - @ @', 5, 8, 3, -2, 5, 8, 7, 7), UA = ['0 7 12 7 0 7 15 7 0 7 14 7 0 7 12 7', '0 7 12 7 0 7 15 7 -4 3 8 3 -2 5 10 5'];
  const UL = ['12 - - - 17 - - - 15 - - - 14 - 12 -', '15 - - ~ ~ ~ ~ ~ 12 - - - 8 - - -', '15 - - - 14 - 15 - 19 - - - - - 15 -', '14 - - ~ ~ ~ ~ ~ ~ - - - 10 - 12 -',
    '17 - - - 15 - 14 - 12 - - - 17 - - -', '20 - - ~ ~ ~ 19 - 17 - - - 15 - 17 -', '^19 - - ~ ~ ~ ~ ~ ~ ~ ~ ~ 17 - 15 -', '14 - - - 17 - 14 - 11 - - ~ ~ ~ ~ ~'];
  S.ueberschall = { name: 'Überschall', bpm: 172, root: 45, loop: 1, key: 'a-Moll', sec: [
    { n: 'Intro', bars: 4, g: [U1, U2], solo: 1, d: ['zaehl', 'schlag', 'polka', 'polka'], f: 'lauf' },
    { n: 'Strophe', bars: 8, g: T(UV, 0, 0, -4, -2), a: UA, d: ['polka', 'polka', 'polka', 'trieb'], f: 'kurz' },
    { n: 'Aufbau', bars: 4, g: ['P5 . . P5 . . P5 . P5 . . P5 . P5 . .', 'P5 . . P5 . . P5 . 5 5 5 5 5 5 5 5', 'P7 . . P7 . . P7 . P7 . . P7 . P7 . .', 'P7 . . P7 . . P7 . 7 7 7 7 P8 - P11 -'], p: T('@ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -', '5:8:12', '7:11:14'), d: ['akzent', 'akzent', 'akzent', 'doppel'], f: 'wirbel' },
    { n: 'Refrain', bars: 8, g: UG, l: UL, d: ['chor', 'dbeat'], f: 'synk' },
    { n: 'Riff', bars: 4, g: [U1, U2], a: UA, d: ['polka', 'galopp'], f: 'halb' },
    { n: 'Strophe 2', bars: 8, g: T('@ - @ @ @ - @ @ @ - @ @ P@ - @ @', 0, 0, -4, -2), a: UA, d: ['galopp', 'polka'], f: 'tomtri' },
    { n: 'Refrain 2', bars: 8, g: UG, l: UL, h: 1, d: ['dbeat', 'chor'], f: 'lauf' },
    { n: 'Bridge', bars: 8, g: T('P@ - - - - - - - - - - - - - - - - - - - - - - - P@ - - - P@ - - -', -4, -2, 0, 7), a: ['0 12 7 12 3 12 7 12 0 12 7 12 3 12 5 12', '-2 10 5 10 2 10 5 10 -2 10 5 10 3 10 5 10'], p: T('@ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -', '3:8:12', '2:5:10', '3:7:12', '4:7:11'), d: ['halb', 'toms', 'halb', 'halbC'], f: 'wirbel' },
    { n: 'Solo', bars: 8, g: T(UV, 0, -2, -4, -2, 0, -2, 5, 7), l: ['12 14 15 12 14 15 17 14 15 17 19 15 17 19 20 17', '19 - - ~ ~ ~ 17 - 14 - 15 - 14 - 10 -', '8 12 15 20 15 12 8 12 15 20 24 20 15 20 24 20', '22 - - ~ ~ ~ 19 - 17 - 14 - 10 - - -',
      '^24 - - ~ ~ ~ ~ ~ 22 24 22 19 17 19 17 15', '14 15 14 12 14 12 10 12 10 8 10 8 7 8 7 5', '5 8 12 8 12 17 12 17 20 17 20 24 20 17 12 8', '7 11 14 19 14 11 14 19 23 19 23 26 - ~ ~ ~'], d: ['polka', 'galopp'], f: 'synk' },
    { n: 'Schlussrefrain', bars: 8, g: UG, l: UL, h: 1, a: UA, d: ['chor', 'doppelC'], f: 'lauf' }] };

  /* Boss: Kernschmelze – Metal mit durchlaufender Doppelbassdrum, verminderten Läufen und Tritonus. c-phrygisch-dominant, 184. */
  const K1 = '0 0 0 0 P1 - 0 0 0 0 P6 - P5 - P1 -', K2 = '0 0 0 0 P1 - 0 0 P8 - P7 - P6 - P1 -', K3 = 'P0 0 0 P1 0 0 P0 0 0 P3 0 0 P1 - P0 -';
  const KG = T('P@ - @ @ @ @ @ @ P@ - @ @ @ @ @ @', 0, 1, 3, 1, 8, 7, 6, 7), KA = ['0 6 12 6 1 6 12 6 0 6 13 6 1 6 12 6', '0 6 12 6 1 6 12 6 3 9 15 9 1 7 13 7'];
  const KL = ['12 - - - 13 - - - 12 - - ~ ~ ~ ~ ~', '17 - - - 16 - 13 - 12 - - - 8 - - -', '15 - - - 19 - - - 18 - - - 15 - - -', '^13 - - ~ ~ ~ ~ ~ ~ ~ ~ - 12 - 13 -',
    '20 - - - 19 - 15 - 12 - - - 15 - - -', '19 - - ~ ~ ~ ~ ~ 17 - - - 14 - - -', '18 - - - 22 - - - 18 - - - 13 - - -', '11 - - - 14 - - - 19 - - ~ ~ ~ ~ ~'];
  S.kernschmelze = { name: 'Kernschmelze (Boss)', bpm: 184, root: 36, loop: 1, key: 'c-phrygisch-dominant', gain: 1.12, scale: [0, 1, 4, 5, 7, 8, 10], sec: [
    { n: 'Intro', bars: 4, g: ['P0 - - - - - . P1 - - P0 - P6 - - -', K1, 'P0 - - - - - . P1 - - P8 - P7 - - -', K2], d: ['akzent', 'doppel', 'akzent', 'doppel'], f: 'lauf' },
    { n: 'Strophe', bars: 8, g: [K1, K2, K1, K3], a: KA, d: ['doppel', 'doppel', 'doppel', 'akzent'], f: 'synk' },
    { n: 'Refrain', bars: 8, g: KG, l: KL, d: ['doppelC', 'doppel'], f: 'wirbel' },
    { n: 'Zusammenbruch', bars: 8, g: ['0 . . 0 . . 0 . P1 - - - . . . .', '0 . . 0 . . 0 . P6 - - - P5 - - -', '0 0 . 0 0 . 0 . P1 - - - . . 0 0', '0 0 . 0 0 . 0 . V8 - - - - - - -'], p: T('@ - - - - - - - - - - - - - - -', '0:6:12', '1:6:13'), d: ['halbC', 'halb', 'halbC', 'stampf'], f: 'tomtri' },
    { n: 'Strophe 2', bars: 8, g: [K3, K1, K3, K2], a: KA, d: ['akzent', 'doppel'], f: 'lauf' },
    { n: 'Solo', bars: 8, g: T('@ @ @ @ P@ - @ @ @ @ @ @ P@ - @ @', 0, 1, 3, 1, 0, 6, 8, 7), l: ['0 3 6 9 12 9 6 3 6 9 12 15 12 9 6 9', '13 - - ~ ~ ~ 12 13 17 13 12 8 5 8 12 13', '15 18 21 18 15 12 15 18 21 24 21 18 15 12 9 6', '^17 - - ~ ~ ~ 13 - 12 13 12 8 7 8 7 5',
      '12 13 12 7 12 13 12 7 16 17 16 12 16 17 19 16', '^18 - - ~ ~ ~ ~ ~ 22 - 18 - 13 - 10 -', '8 12 15 12 15 20 15 20 24 20 24 20 15 20 15 12', '11 14 17 20 17 14 17 20 23 20 23 26 - ~ ~ ~'], d: ['doppel'], f: 'synk' },
    { n: 'Schlussrefrain', bars: 8, g: KG, l: KL, h: 1, a: KA, d: ['doppelC'], f: 'lauf' },
    { n: 'Riff', bars: 8, g: [K1, K3, K2, K3], a: KA, d: ['galopp', 'akzent', 'doppel', 'akzent'], f: 'wirbel' }] };

  /* Menü und Werkstatt: Leerlauf – lockerer Bluesrock mit Swing; Bass führt, Gitarre nur angezerrt. a-dorisch, 92. */
  const LB = ['0 . . 0 . . 3 - 5 . . 3 . 0 -2 .', '0 . . 0 . . 3 - 5 - 6 7 - . 5 3'], LB2 = ['5 . . 5 . . 8 - 10 . . 12 . 10 8 .', '3 . . 3 . . 7 - -2 . . -2 . 0 2 .'];
  const LP = T('@ - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -', '3:7:10', '4:9:12'), LP2 = T('@ - - - - - - - - - - - - - - -', '5:9:12', '3:7:10');
  const LG = ['. . . . P0 . . 0 . . 0 . P3 - . .', '. . . . P0 . . 0 . . P5 - - . P3 .'], LG2 = ['P5 - - . . 5 5 . P5 . . 5 . . P8 -', 'P3 - - . . 3 3 . P-2 - - . -2 . P2 -'];
  S.leerlauf = { name: 'Leerlauf (Menü)', bpm: 92, root: 45, loop: 1, key: 'a-dorisch', swing: 0.24, tone: 'crunch', gain: 1.1, scale: [0, 2, 3, 5, 7, 9, 10], sec: [
    { n: 'Intro', bars: 4, b: LB, p: LP, d: ['zaehl', 'ruhig', 'groove', 'groove2'], f: 'klein' },
    { n: 'Thema', bars: 8, g: LG, b: LB, p: LP, d: ['groove', 'groove', 'groove', 'groove2'], f: 'klein', l: ['. . . . 7 - 10 - 12 - - ~ ~ ~ 10 -', '7 - 9 - 7 - 5 - 3 - - ~ . . . .', '. . . . 3 - 5 - ^7 - - ~ ~ ~ 5 -', '3 - 5 3 0 - - ~ ~ ~ . . . . . .'] },
    { n: 'Refrain', bars: 8, g: LG2, b: LB2, p: LP2, d: ['grooveR', 'grooveR', 'grooveR', 'groove2'], f: 'halb', l: ['12 - - - 14 - 12 - 9 - - ~ ~ ~ ~ ~', '10 - - - 7 - 3 - 5 - - - 2 - - -', '12 - - - 14 - 15 - ^17 - - ~ ~ ~ 15 -', '14 - - - 10 - 7 - 9 - - - 10 - - -',
      '12 - - - 14 - 12 - 9 - - ~ ~ ~ ~ ~', '10 - - - 7 - 3 - 5 - - - 2 - - -', '^17 - - - ~ ~ 15 - 12 - 14 12 9 - - -', '10 - 7 - 5 - 3 - 0 - - ~ ~ ~ ~ ~'] },
    { n: 'Thema 2', bars: 8, g: [LG[1], LG[0]], b: [LB[1], LB[0]], p: LP, a: ['. . 12 . . 15 . . . . 19 . . 12 . .'], d: ['groove2', 'groove'], f: 'klein' },
    { n: 'Solo', bars: 8, g: LG, b: LB, p: LP, d: ['grooveR', 'grooveR', 'groove', 'groove2'], f: 'halb', l: ['^10 - - ~ ~ ~ 12 10 7 - 5 - 3 5 3 0', '. . 3 5 6 7 10 - >12 - - ~ ~ ~ . .', '^15 - - - 12 - 10 12 >15 - 12 10 7 - 5 -', '6 7 - 5 3 - 0 - >3 - - ~ ~ ~ . .',
      '12 15 17 - 15 12 15 - 12 10 12 - 10 7 10 -', '^17 - - ~ ~ ~ ~ ~ 15 17 15 12 10 - 12 -', '19 - 17 15 17 - 15 12 15 - 12 10 12 - 10 7', '^12 - - ~ ~ ~ ~ ~ ~ ~ ~ ~ . . . .'] },
    { n: 'Schlussrefrain', bars: 8, g: LG2, b: LB2, p: LP2, d: ['grooveR', 'groove2'], f: 'halb', h: 1, l: ['12 - - - 14 - 12 - 9 - - ~ ~ ~ ~ ~', '10 - - - 7 - 3 - 5 - - - 2 - - -', '12 - - - 14 - 15 - ^17 - - ~ ~ ~ 15 -', '14 - - - 10 - 7 - 9 - - - 10 - - -',
      '12 - - - 14 - 12 - 9 - - ~ ~ ~ ~ ~', '10 - - - 7 - 3 - 5 - - - 2 - - -', '^17 - - - ~ ~ 15 - 12 - 14 12 9 - - -', '10 - 7 - 5 - 3 - 0 - - ~ ~ ~ ~ ~'] }] };

  /* Fanfaren: erklingen einmal */
  S.sieg = { name: 'Sieg', bpm: 150, root: 40, key: 'E-Dur', once: true, sec: [
    { n: 'Fanfare', bars: 4, g: ['P-4 - - - - - -4 -4 P-4 - - - -4 - P-4 -', 'P-2 - - - - - -2 -2 P-2 - - - P-2 - P-2 -', 'P0 - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -'],
      p: ['8:12:15 - - - - - - - - - - - - - - -', '10:14:17 - - - - - - - - - - - - - - -', '7:12:16 - - - - - - - - - - - - - - - - - - - - - - - - - - - - - - -'],
      l: ['8 - - - 12 - - - 15 - - - 12 - 15 -', '17 - - - 14 - 17 - 22 - - - 21 - 22 -', '^23 - - - ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ - - - - - -'], h: 1, scale: [0, 2, 4, 5, 7, 8, 10], d: ['akzent', 'galopp', 'schlag', ''] }] };
  S.niederlage = { name: 'Niederlage', bpm: 96, root: 40, key: 'e-Moll', once: true, sec: [
    { n: 'Abgang', bars: 3, g: ['P0 - - - P-1 - - - P-2 - - - P-3 - - -', 'V-4 - - - - - - - - - - - - - - - - - - - - - - - . . . . . . . .'], p: ['0:3:7 - - - - - - - -2:2:5 - - - - - - -', '-4:0:3 - - - - - - - - - - - - - - - - - - - - - - - . . . . . . . .'],
      l: ['12 - - - 11 - - - 10 - - - 9 - 7 -', '>8 - - - ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ >7 - - - ~ ~ ~ ~ . . . . . . . .'], d: ['halb', 'schlag', ''], f: null }] };

  /* Missionen der Reihe nach; das Testgelände bekommt das erste Stück. */
  SP.songs = { list: S, drums: D, fills: F, pool: FILLS, missions: ['zuendung', 'schwerkraft', 'ueberschall'] };
})();
