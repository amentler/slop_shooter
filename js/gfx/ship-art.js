/* Gestalt der Schiffe aus js/data/ships-more.js: Rumpf aus Flächen und Panzerplatten mit Leuchtkanten, Rohren, Kanzel und
   Düsen. Jedes Schiff ist eine Liste von Teilen, die von unten nach oben gezeichnet werden. Der Umriss steht in
   gfx.SHAPES (Dock und Selbsttests lesen ihn dort). Für die übrigen Schiffe bleibt gfx.drawShip aus shapes.js zuständig.
   Teil: [Art, Punkte, Wert]
     h = Rumpffläche (Umriss, sonst eigene Punkte)   p = Panzerplatte (Wert = Helligkeit 0…1)   g = Leuchtfläche (Wert = Deckkraft)
     l = Leuchtlinie (offener Linienzug)             k = Kanzel
     r = Rohr [x, y vorn, y hinten, Breite], q = Rohr quer [x innen, y, x außen, Breite]
     o = Ring [x, y, Radius], Wert = Breite     d = Drehturm [x, y, Radius]
   Punkte in Einheiten der Silhouette (y negativ = vorn). Vorgabe: rechte Hälfte von der Mittelachse zur Mittelachse, wird
   gespiegelt; Teile neben der Mittelachse mit + (z. B. 'p+') sind ein geschlossener Linienzug und erscheinen auf beiden Seiten
   (Rohr, Ring und Drehturm mit +: dasselbe Teil noch einmal bei −x). */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx, poly = gfx.poly, TAU = Math.PI * 2, base = gfx.drawShip;
  const mirror = function (h) { const o = h.slice(); for (let i = h.length - 4; i >= 2; i -= 2) o.push(-h[i], h[i + 1]); return o; };
  const flip = function (h) { return h.map(function (v, i) { return i % 2 ? v : -v; }); };

  const HULL = {
    stilett: [0, -21, 1.8, -20, 2.6, -8, 4.6, -2, 4.4, 5, 11, 14, 10.5, 17, 4, 12, 2.6, 14, 0, 13],
    sammler: [0, -6, 3.6, -8, 6.2, -12, 7.4, -20, 10.6, -20, 12, -8, 10, 0, 17, 9, 15.5, 14, 9, 9.5, 8, 12, 3.5, 11, 0, 7],
    igel: [0, -13, 5.5, -13, 8, -9.5, 14, -11, 12.8, -5.5, 18, -2, 13.5, 2, 16.5, 8, 10.5, 8.5, 9, 13, 3, 11.5, 0, 13],
    falke: [0, -20, 3, -9, 6.5, -4, 14.5, -14, 17.5, -14, 20.5, -6, 12, 1, 8, 5, 10.5, 12, 4.5, 10, 0, 12],
    tandem: [0, -21, 3.4, -16, 4.6, -7, 4, -3, 12, 3, 12.5, 7, 6, 6, 8.5, 10, 9, 15, 3.6, 14.5, 3, 11, 0, 12],
    salamander: [0, -17, 4.2, -12, 5.2, -8, 11, -12, 15.5, -9, 14, -4, 7, -2, 6.5, 3, 15, 5, 17, 11, 12, 12, 6, 8.5, 5, 14, 0, 12],
    dynamo: [0, -16, 4.8, -9, 5.6, -3.5, 14, -3.5, 14, -9, 22, -9, 22, 6, 14, 6, 14, 1.5, 6.6, 2.5, 6.6, 9, 3, 11, 0, 9],
    schildwall: [0, -12, 7, -15, 16, -12.5, 21, -6, 19.5, 2, 15.5, 4, 14, -2, 7.5, 0, 7.5, 12.5, 3, 13.5, 0, 11],
    posten: [0, -12, 3, -15, 7.5, -15, 9, -8, 12, -5, 15, -3.5, 20.5, -1, 22, 4, 20, 9, 15, 10.5, 10, 8.5, 8, 13, 3, 12, 0, 14],
    banshee: [0, -22, 2, -18, 3, -9, 9, -14, 11.5, -13, 11, -6, 19, -6, 21.5, -5, 22, 1, 14, 3, 7, 4, 9, 11, 5, 14, 2.4, 9, 0, 12],
    seraph: [0, -20, 3, -21, 5.5, -19, 6, -10, 9, -6, 17, -8, 19, -7, 23, 4, 21, 9, 15, 3, 9, 4, 8, 9, 10.5, 14, 4, 12, 0, 14],
    juggernaut: [0, -24, 3, -22, 5, -15, 10, -17, 12, -10, 20, -9, 24, -3, 25, 3, 29, 4, 29.5, 10, 23, 12, 21, 17, 13, 15, 11, 20, 4, 18, 0, 21],
    /* Leihflugzeuge der Sondereinsätze (js/data/einsaetze.js) */
    morgenstern: [0, -19, 3.4, -15, 5, -7, 10.5, -13, 14.5, -13, 14.5, -5, 19, -6, 23, -5, 21, 3, 13, 4, 11, 12, 6.5, 9, 4, 13, 0, 11],
    hornisse: [0, -14, 2.8, -16, 5, -9, 4.6, -4, 9, -7, 19, -13, 22, -11, 15, -2, 18, 7, 14, 9, 8, 3, 7, 9, 4, 10, 2, 17, 0, 19],
    glutfaust: [0, -9, 5, -10, 6, -16, 11, -16, 12.6, -9, 10.4, -4, 16.5, -3, 18, 5, 14, 12, 8, 9, 6, 13, 0, 11]
  };
  const PARTS = {
    stilett: [
      ['r', [0, -25, -7, 1.5]], ['h'],
      ['p', [0, -7, 2.2, -5, 3, 4, 1.6, 9, 0, 10], 0.75], ['p+', [4.2, 6, 10, 14, 9.6, 15.8, 4, 11], 0.35],
      ['g+', [3, -7, 4, -2, 3.8, 4, 3, 3], 0.9], ['l+', [4.2, 5.4, 10.4, 14.4]], ['k', [0, -4, 1.5, -0.5, 1.1, 3.5, 0, 4.6]],
      ['l+', [1, -19, 1.6, -9]]
    ],
    sammler: [
      ['r+', [9, -21.5, -12, 1.5]], ['h'], ['o', [0, -13, 5.2], 1.4],
      ['p+', [7.4, -16, 10.6, -16, 11.2, -8, 9.2, -1, 6.4, -4, 6.6, -11], 0.6], ['p', [0, -4, 4.4, -5.5, 5.8, 0, 4, 7.5, 0, 5], 0.8],
      ['p+', [9.4, 1.5, 15.8, 9.4, 14.8, 12, 8.4, 7.6], 0.35], ['l+', [10.4, 0.6, 16.6, 9, 15.2, 13.4]], ['g+', [7.6, -19, 10.4, -19, 10.5, -17.4, 7.5, -17.4], 0.9],
      ['k', [0, -3, 2, -1.5, 1.6, 2.4, 0, 3.6]]
    ],
    igel: [
      ['r', [0, -15.5, -9, 2.2]], ['h'],
      ['p+', [1, -12, 5.2, -12, 7.6, -8, 5, -4.4, 1, -5], 0.75], ['p+', [8.6, -8.4, 12.6, -9.6, 11.6, -5, 7.4, -3.4, 6.2, -5], 0.5],
      ['p+', [8, -2.4, 12.2, -4, 16, -1.8, 12.4, 1.2, 8, 1.4], 0.65], ['p+', [8, 2.8, 12.6, 3, 14.8, 7, 9.8, 7.2, 7, 6], 0.45], ['p+', [2, 10.6, 6, 7.6, 8.6, 8.8, 7.8, 11.4, 3.2, 10], 0.3],
      ['l+', [8, -9.5, 14, -11, 12.8, -5.5]], ['l+', [12.8, -5.5, 18, -2, 13.5, 2]], ['l+', [13.5, 2, 16.5, 8, 10.5, 8.5]],
      ['k', [0, -9.5, 1.8, -8, 1.4, -4.4, 0, -3.6]], ['d', [0, 5, 4.6]]
    ],
    falke: [
      ['r+', [16, -16.5, -9, 1.3]], ['r', [0, -21.5, -14, 1.4]], ['h'],
      ['p+', [6.4, -1.6, 14.8, -12, 16.6, -12, 12.6, -2.4, 8, 1.8], 0.65], ['p+', [17.4, -12, 19.4, -6.2, 13.2, -1.6], 0.3], ['p', [0, -15, 2.2, -8, 4.6, -2, 4, 6, 0, 9], 0.8],
      ['g+', [5.6, 3.4, 7.2, 4.8, 9.4, 10.8, 7, 9.6], 0.75], ['l+', [6.5, -4, 14.5, -14, 17.5, -14, 20.5, -6]], ['l+', [2.2, -8, 5.4, -1, 4.6, 7]],
      ['k', [0, -10, 1.7, -5, 1.4, -1, 0, 0.6]]
    ],
    tandem: [
      ['r', [0, -23, -15, 1.5]], ['r', [0, 15.5, 9, 1.7]], ['h'],
      ['p', [0, -19, 2.4, -15, 3.2, -8.4, 0, -7.4], 0.55], ['p', [0, 3.6, 3.4, 2.4, 4.6, 5.6, 2, 9.6, 0, 9.6], 0.75],
      ['p+', [4.8, -0.8, 11, 3.6, 11.2, 5.6, 5.2, 4.6], 0.5], ['p+', [5.4, 8, 7.4, 10, 7.8, 13.8, 4.6, 13.4], 0.35],
      ['l+', [4, -3, 12, 3, 12.5, 7]], ['g+', [5.2, 5.4, 11.8, 6.2, 11.6, 6.9, 5.8, 6.2], 0.8],
      ['k', [0, -15.6, 1.7, -13, 1.5, -10.2, 0, -9.4]], ['d', [0, -2, 3.7]]
    ],
    salamander: [
      ['r+', [13, -11.5, -6, 1.5]], ['r', [0, -19, -12, 1.8]], ['h'],
      ['p', [0, -13.5, 2.8, -10.4, 3.6, -6, 0, -4.6], 0.75], ['p+', [6.4, -7, 11, -10.4, 13.8, -8.6, 12.8, -5.2, 6.8, -3.4], 0.5], ['p+', [7, 4.6, 14, 6.4, 15.4, 10, 12, 10.6, 6.8, 7.4], 0.4],
      ['g', [0, -3.4, 3.8, -4.8, 4.2, -3.4, 0, -2], 0.95], ['g', [0, 0, 4.4, -1.4, 4.5, 0, 0, 1.4], 0.8], ['g', [0, 3.4, 4.6, 2, 4.7, 3.4, 0, 4.8], 0.65], ['g', [0, 6.8, 4.4, 5.4, 4.2, 6.8, 0, 8.2], 0.5],
      ['l+', [5.2, -8, 11, -12, 15.5, -9]], ['l+', [6.5, 3, 15, 5, 17, 11]], ['k', [0, -11.6, 1.6, -9.6, 1.3, -7.2, 0, -6.4]]
    ],
    dynamo: [
      ['r+', [18, -11.5, -8, 1.6]], ['r', [0, -17.5, -12, 1.6]], ['h'],
      ['p+', [15, -7.8, 21, -7.8, 21, 4.8, 15, 4.8], 0.35], ['g+', [15, -5.6, 21, -5.6, 21, -4, 15, -4], 0.95], ['g+', [15, -2.4, 21, -2.4, 21, -0.8, 15, -0.8], 0.8], ['g+', [15, 0.8, 21, 0.8, 21, 2.4, 15, 2.4], 0.65],
      ['p', [0, -13, 3.6, -8, 4.6, -2.4, 0, -1.6], 0.7], ['p+', [2.6, 6.6, 5.4, 5, 5.4, 8, 2.6, 9.4], 0.45], ['l+', [6, -1, 14, -1]],
      ['g', [0, 0.2, 2.6, 1.6, 2.6, 4.4, 0, 5.8], 1], ['o', [0, 3, 4.3], 0.9], ['k', [0, -11, 1.6, -8, 1.4, -4.6, 0, -3.8]]
    ],
    schildwall: [
      ['q+', [20.5, -5, 24, 1.8]], ['r', [0, -15, -9, 2]], ['h'],
      ['p+', [1.2, -10.4, 7, -13.2, 9, -8, 7, -2.4, 1.2, -4.4], 0.75], ['p+', [8.6, -13, 15.2, -10.8, 15.4, -4, 9, -2.6, 10.6, -8], 0.6], ['p+', [16.6, -10, 19.6, -5.8, 18.4, 0.8, 16, 2.4, 16.8, -4.4], 0.45],
      ['p+', [3.6, 2, 6.2, 1.4, 6.2, 11.2, 3.6, 11.8], 0.4], ['l+', [0, -12, 7, -15, 16, -12.5, 21, -6, 19.5, 2]], ['g+', [1.6, -11.6, 7, -14, 15.4, -11.8, 15, -11, 7, -13, 1.6, -10.6], 0.85],
      ['d', [0, -2, 3.9]], ['k', [0, 4, 1.7, 5.4, 1.3, 8.6, 0, 9.4]]
    ],
    posten: [
      ['r+', [5, -17.5, -10, 1.7]], ['h'],
      ['p', [0, -10.5, 2.6, -13, 3.6, -6, 3, 3, 0, 5], 0.75], ['p+', [4.4, -13.6, 7, -13.6, 8, -8, 5.2, -5], 0.5], ['p+', [9.6, -5.4, 12, -3.6, 11, 7.4, 8.4, 6.4, 7.6, -2], 0.4],
      ['p+', [3.4, 7, 6.6, 8.4, 6.8, 11.6, 3.4, 10.8], 0.3], ['l+', [9, -8, 15, -3.5, 20.5, -1, 22, 4, 20, 9]], ['g+', [9.4, 8.2, 14.6, 10, 14.4, 10.8, 9.6, 9.2], 0.8],
      ['d+', [15, 3, 4.6]], ['k', [0, -4.6, 1.8, -3, 1.4, 0.6, 0, 1.6]]
    ],
    banshee: [
      ['r', [0, -24, -15, 1.3]], ['r+', [10, -16, -8, 1.3]], ['r+', [20, -8.5, -2, 1.3]], ['h'],
      ['p', [0, -17, 1.6, -15, 2.4, -8, 2, 2, 0, 6], 0.8], ['p+', [3.6, -7.6, 8.8, -12, 10.4, -11.4, 10, -5, 4.4, -3], 0.55], ['p+', [11.6, -4.8, 19, -4.8, 20.8, -3.8, 21, 0.2, 13.6, 1.8, 11, 0], 0.35],
      ['g+', [5.4, 5.6, 7.4, 6, 8.2, 10, 6, 11.6], 0.85], ['l+', [3, -9, 9, -14, 11.5, -13]], ['l+', [11, -6, 19, -6, 21.5, -5, 22, 1]],
      ['k', [0, -13, 1.4, -10.6, 1.2, -6.4, 0, -5.2]]
    ],
    seraph: [
      ['r+', [4, -23.5, -14, 1.4]], ['r+', [18, -10.5, -3, 1.4]], ['h'],
      ['p', [0, -17, 2.2, -18, 4.2, -16.6, 4.6, -9, 3, 0, 0, 3], 0.8], ['p+', [7, -4.6, 9.6, -4.4, 16.6, -6.2, 18, -5.4, 20.6, 2, 15.4, 1.2, 8.6, 2], 0.55],
      ['p+', [4.6, 5.4, 6.6, 5, 7, 9, 8.6, 12, 4.6, 10.8], 0.4], ['g+', [9.6, -1.4, 19.6, 0.2, 19.8, 1, 9.6, -0.4], 0.9],
      ['l+', [6, -10, 9, -6, 17, -8, 19, -7, 23, 4, 21, 9]], ['o', [0, 6.5, 3], 0.9], ['k', [0, -12, 1.7, -9.4, 1.4, -5, 0, -4]]
    ],
    juggernaut: [
      ['r', [0, -29, -14, 2.4]], ['r+', [8, -16.5, -8, 1.8]], ['r+', [27, 1.5, 8, 1.8]], ['h'],
      ['p', [0, -20, 2.4, -19, 4, -13, 4.6, -4, 3, 6, 0, 8], 0.8], ['p+', [5.6, -13, 9.4, -14.6, 11, -8.6, 6.4, -6.4], 0.6], ['p+', [12.6, -8, 19.4, -7.4, 22.6, -2.6, 23.4, 2, 12, 4, 10.6, -2], 0.45],
      ['p+', [24.6, 5, 28, 5.4, 28.2, 9, 23.4, 10.4], 0.35], ['p+', [5, 8.6, 11.6, 6.4, 19.6, 13, 13.6, 13.4, 10.4, 17.4, 5, 16], 0.3],
      ['g+', [5.6, -4.6, 10, -5.4, 10.2, -4.2, 5.8, -3.4], 0.95], ['g+', [5.8, -1.4, 10.2, -2.2, 10.4, -1, 6, -0.2], 0.8], ['g+', [6, 1.8, 10.4, 1, 10.6, 2.2, 6.2, 3], 0.65],
      ['l+', [12, -10, 20, -9, 24, -3, 25, 3, 29, 4, 29.5, 10]], ['l+', [5, -15, 10, -17, 12, -10]],
      ['d+', [19, -2, 4.2]], ['o', [0, 12, 3.6], 1], ['k', [0, -11, 2, -8.4, 1.6, -3.6, 0, -2.4]]
    ],    morgenstern: [
      ['r', [0, -23, -12, 2.2]], ['r+', [12.5, -16.5, -8, 1.8]], ['r+', [21, -9, -2, 1.6]], ['h'],
      ['p', [0, -14, 2.6, -11, 4, -4, 3.4, 6, 0, 8], 0.8], ['p+', [6.4, -6.4, 10.8, -11, 13.2, -10.6, 13, -1, 7, 2.4], 0.6], ['p+', [15, -3, 20.6, -3.6, 19.4, 1.6, 14.4, 2.4], 0.4], ['p+', [5.6, 5, 10.8, 5, 10, 10, 6.6, 7.6], 0.35],
      ['l+', [5, -7, 10.5, -13, 14.5, -13, 14.5, -5, 23, -5]], ['g+', [6.6, 3.2, 12, 2.2, 12, 3.4, 6.6, 4.4], 0.9], ['o', [0, 1, 3.6], 0.9], ['k', [0, -10, 1.7, -7.4, 1.3, -3.4, 0, -2.6]]
    ],
    hornisse: [
      ['r+', [20, -14.5, -9, 1.4]], ['r+', [9, -9.5, -3, 1.4]], ['h'],
      ['p+', [6, -3.6, 18.6, -11.2, 19.8, -10, 13, -2.6, 7.4, 0], 0.6], ['p+', [8.4, 1.6, 13.4, -0.4, 15.8, 6.4, 13.8, 7.2], 0.4], ['g', [0, -1.6, 4, -2.6, 4.2, -1, 0, 0], 0.95], ['g', [0, 2.4, 4.4, 1.4, 4.4, 3, 0, 4], 0.8], ['g', [0, 6.4, 3.8, 5.4, 3.6, 7, 0, 8], 0.65],
      ['l+', [4.6, -4, 9, -7, 19, -13, 22, -11, 15, -2]], ['l+', [2.8, -16, 5, -9]], ['l+', [4, 10, 2, 17]], ['k', [0, -12, 1.9, -9.6, 1.6, -5.4, 0, -4.2]]
    ],
    glutfaust: [
      ['r+', [8.5, -18.5, -11, 3]], ['r+', [15.5, -5.5, 1, 2]], ['h'],
      ['p+', [6.8, -14.4, 10.2, -14.4, 11.2, -9, 9.2, -5, 6.2, -7], 0.75], ['p', [0, -7.6, 4.4, -7.6, 6.4, -2, 5, 5, 0, 7], 0.6], ['p+', [11, -1.8, 15.6, -1.4, 16.4, 4.6, 13.6, 9.4, 9.8, 6.4], 0.45],
      ['g+', [6.6, -12.6, 10.6, -12.6, 10.8, -11.4, 6.4, -11.4], 1], ['g+', [10.8, 1.2, 16.4, 1.8, 16.4, 2.8, 10.6, 2.2], 0.8], ['l+', [5, -10, 6, -16, 11, -16, 12.6, -9, 10.4, -4]], ['l+', [16.5, -3, 18, 5, 14, 12]],
      ['o', [0, 2, 3.4], 1], ['k', [0, -6.6, 2, -5, 1.6, -1.8, 0, -1]]
    ]
  };
  Object.keys(HULL).forEach(function (id) { gfx.SHAPES[id] = mirror(HULL[id]); });

  /* Farbtöne je Schiff: dunkler Rumpf mit einem Hauch der Schiffsfarbe, Platten nach Helligkeit, helle Kante. */
  /* Farben des Schiffs: Lackierung (js/model/achievements.js) oder Werksfarbe { c Rumpf, g Flammen und Leuchtflächen }. gfx.werksfarbe = true: Nachbilder des Spielers als Gegner */
  gfx.schiffFarbe = function (id) { const l = !gfx.werksfarbe && SP.erfolge && SP.erfolge.lack(id), f = SP.SHIPS[id].color; return l || { c: f, g: f }; };
  const TONES = {};
  function rgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.slice(i, i + 2), 16); }); }
  function mix(a, b, k) { return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * k); }).join() + ')'; }
  function tones(id) {
    const f = gfx.schiffFarbe(id).c, key = id + f; if (TONES[key]) return TONES[key];
    const col = rgb(f), ink = [7, 11, 26];
    return TONES[key] = { deep: mix(ink, col, 0.13), edge: mix(col, [255, 255, 255], 0.45), lit: mix(col, [255, 255, 255], 0.72),
      plate: function (k) { return mix(ink, col, 0.16 + 0.42 * k); }, top: function (k) { return mix(ink, col, 0.3 + 0.5 * k); } };
  }

  /* Im Flug (Zeichenstift der WebGL-Schicht): Rumpf als Zwischenbild in acht Phasen des Pulsierens, Flammen je Bild. */
  let teil = 0;   // 0 = ganzes Schiff, 1 = nur Rumpf, 2 = nur Flammen
  const BILDER = {};
  gfx.schiffBild = function (id, s, k) {
    const z = Math.min(3, Math.max(1, Math.ceil(gfx.view.scale * 4) / 4)), f = gfx.schiffFarbe(id), key = id + '|' + s + '|' + z + '|' + k + f.c + f.g;
    if (BILDER[key]) return BILDER[key];
    const h = 32 * s, n = document.createElement('canvas'); n.width = n.height = Math.ceil(h * 2 * z);
    const c = n.getContext('2d'); c.scale(z, z); c.translate(h, h);
    teil = 1; gfx.drawShip(c, id, 0, 0, s, k / 8 * TAU / 5, 0); teil = 0;
    return (BILDER[key] = { n: n, hw: h, hh: h });
  };
  gfx.drawShip = SP.drawShip = function (c, id, x, y, s, t, bank) {
    const parts = PARTS[id];
    if (!parts) return base(c, id, x, y, s, t, bank);
    if (bank) {
      c.save(); c.translate(x, y); c.rotate(bank * 0.16); c.scale(1 - 0.2 * Math.abs(bank), 1);
      gfx.drawShip(c, id, 0, 0, s, t, 0); c.restore(); return;
    }
    if (gfx.dunkel && !teil) { teil = 1; gfx.drawShip(c, id, x, y, s, 0, 0); teil = 0; return; }   // Totalausfall: ohne Flammen
    if (c.stift && !teil) {
      teil = 2; gfx.drawShip(c, id, x, y, s, t, 0); teil = 0;
      c.teil(gfx.schiffBild(id, s, Math.floor((t || 0) * 5 / TAU * 8) & 7), x, y, 0, 1, 1, 0); return;
    }
    const d = SP.SHIPS[id], F = gfx.schiffFarbe(id), col = F.c, glut = F.g, T = tones(id), A = c.globalAlpha, big = s >= 4, small = s < 1.6, hull = gfx.SHAPES[id];
    const lw = big ? 1.2 + s * 0.16 : small ? 1.3 : 1.8, f = 0.7 + 0.3 * Math.sin((t || 0) * 40);
    const X = function (u) { return x + u * s; }, Y = function (v) { return y + v * s; };
    const a = function (v) { c.globalAlpha = A * v; };
    const line = function (h) { c.beginPath(); for (let i = 0; i < h.length; i += 2) { if (i) c.lineTo(X(h[i]), Y(h[i + 1])); else c.moveTo(X(h[i]), Y(h[i + 1])); } c.stroke(); };
    c.save(); c.lineJoin = 'round'; c.lineCap = 'round';

    /* Flammen: heller Kern in farbigem Schweif */
    c.globalCompositeOperation = 'lighter';
    const dz = d.duesen, fw = dz.length > 1 ? 2.2 : 3.2, fl = (dz.length > 1 ? 9 : 12) + 7 * f;
    if (teil !== 1) dz.forEach(function (n) {
      [[fw, fl, glut, 0.55], [fw * 0.5, fl * 0.55, '#ffffff', 0.8]].forEach(function (z) {
        if (big) { const g = c.createLinearGradient(0, Y(n[1]), 0, Y(n[1] + z[1])); g.addColorStop(0, z[2]); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; } else c.fillStyle = z[2];
        a(z[3]); c.beginPath(); c.moveTo(X(n[0] - z[0]), Y(n[1])); c.lineTo(X(n[0]), Y(n[1] + z[1])); c.lineTo(X(n[0] + z[0]), Y(n[1])); c.fill();
      });
    });
    c.globalCompositeOperation = 'source-over';
    if (teil === 2) { c.restore(); return; }

    const one = function (kind, h, v, both) {
      if (kind === 'h') {
        if (big) { c.shadowColor = col; c.shadowBlur = 8 + s * 1.6; }
        poly(c, hull, x, y, s, 0); a(1);
        const g = c.createLinearGradient(0, Y(-18), 0, Y(14)); g.addColorStop(0, T.plate(small ? 0 : 0.45)); g.addColorStop(1, T.deep); c.fillStyle = g; c.fill();
        c.shadowBlur = 0;
        c.strokeStyle = col; if (!small) { a(0.32); c.lineWidth = lw * 2.6; c.stroke(); } a(1); c.lineWidth = lw; c.stroke();
      } else if (kind === 'p') {
        const q = both ? h : mirror(h); poly(c, q, x, y, s, 0); a(1);
        if (small) c.fillStyle = T.plate(v * 0.42 - 0.22);   // im Flug dunkel: das Nachleuchten des Bildes hellt kleine Flächen stark auf
        else { let lo = 99, hi = -99; for (let i = 1; i < q.length; i += 2) { lo = Math.min(lo, q[i]); hi = Math.max(hi, q[i]); } const g = c.createLinearGradient(0, Y(lo), 0, Y(hi)); g.addColorStop(0, T.top(v)); g.addColorStop(1, T.plate(v * 0.7)); c.fillStyle = g; }
        c.fill();
        if (!small) { c.strokeStyle = '#02040c'; a(0.7); c.lineWidth = Math.max(1, s * 0.34); c.stroke(); c.strokeStyle = T.edge; a(0.5); c.lineWidth = Math.max(0.7, s * 0.1); c.stroke(); }
      } else if (kind === 'g') {
        poly(c, both ? h : mirror(h), x, y, s, 0); c.globalCompositeOperation = 'lighter';
        const beat = (small ? 0.4 : 0.8) + 0.2 * Math.sin((t || 0) * 5 + h[1]);
        a(v * beat); c.fillStyle = glut; if (big) { c.shadowColor = glut; c.shadowBlur = s * 1.5; } c.fill(); c.shadowBlur = 0; a(v * 0.45 * beat); c.fillStyle = '#ffffff'; c.fill();
        c.globalCompositeOperation = 'source-over';
      } else if (kind === 'l') {
        c.globalCompositeOperation = 'lighter'; c.strokeStyle = col; if (!small) { a(0.35); c.lineWidth = lw * 2.4; line(h); } c.strokeStyle = small ? col : T.lit; a(small ? 0.45 : 0.95); c.lineWidth = lw * 0.75; line(h); c.globalCompositeOperation = 'source-over';
      } else if (kind === 'k') {
        poly(c, mirror(h), x, y, s, 0); a(1);
        const g = c.createLinearGradient(0, Y(h[1]), 0, Y(h[h.length - 1])); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#bfe9ff'); g.addColorStop(1, '#2c6f9e'); c.fillStyle = g; c.fill();
        if (!small) { c.strokeStyle = '#02040c'; c.lineWidth = Math.max(1, s * 0.22); c.stroke(); }
      } else if (kind === 'r' || kind === 'q') {   // Rohr längs (r) oder quer nach außen (q: [x innen, y, x außen, Breite])
        const w = h[3], p = kind === 'r' ? [h[0] - w / 2, h[1], h[0] + w / 2, h[1], h[0] + w / 2, h[2], h[0] - w / 2, h[2]] : [h[0], h[1] - w / 2, h[2], h[1] - w / 2, h[2], h[1] + w / 2, h[0], h[1] + w / 2];
        poly(c, p, x, y, s, 0); a(1); c.fillStyle = T.plate(0.9); c.fill(); c.strokeStyle = T.edge; c.lineWidth = Math.max(0.7, s * 0.18); c.stroke();
      } else if (kind === 'o') {
        c.globalCompositeOperation = 'lighter'; c.strokeStyle = col; c.beginPath(); c.arc(X(h[0]), Y(h[1]), h[2] * s, 0, TAU);
        a(0.3); c.lineWidth = v * s * 1.8; c.stroke(); a(0.9); c.lineWidth = Math.max(1, v * s * 0.5); c.stroke(); c.globalCompositeOperation = 'source-over';
      } else if (kind === 'd') {   // Drehturm bzw. Drehkranz der Kanzel
        const cx = X(h[0]), cy = Y(h[1]), r = h[2] * s;
        c.beginPath(); c.arc(cx, cy, r, 0, TAU); a(1); c.fillStyle = T.deep; c.fill(); c.strokeStyle = T.edge; c.lineWidth = Math.max(1, s * 0.3); c.stroke();
        c.beginPath(); c.arc(cx, cy, r * 0.58, 0, TAU); c.fillStyle = T.top(0.8); c.fill();
        poly(c, [-0.7, -h[2] - 1.6, 0.7, -h[2] - 1.6, 0.7, 0, -0.7, 0], cx, cy, s, 0); c.fillStyle = T.edge; c.fill();
        if (!small) { c.setLineDash([s * 0.6, s * 0.6]); c.beginPath(); c.arc(cx, cy, r * 0.8, 0, TAU); c.strokeStyle = col; a(0.8); c.lineWidth = Math.max(1, s * 0.2); c.stroke(); c.setLineDash([]); }
      }
    };
    parts.forEach(function (p) {
      const both = p[0].length > 1, k = p[0].charAt(0);
      one(k, p[1], p[2], both);
      if (both) one(k, k === 'r' || k === 'd' || k === 'o' ? [-p[1][0]].concat(p[1].slice(1)) : k === 'q' ? [-p[1][0], p[1][1], -p[1][2], p[1][3]] : flip(p[1]), p[2], true);
    });

    /* Mündungen: heller Punkt an jedem Waffenplatz */
    c.globalCompositeOperation = 'lighter';
    d.mounts.forEach(function (m) {
      if (m.art === 'turm') return;
      const r = big ? 0.55 * s : Math.max(1, s * 0.6);
      c.beginPath(); c.arc(X(m.x), Y(m.y), r * 2, 0, TAU); a(0.35); c.fillStyle = col; c.fill();
      c.beginPath(); c.arc(X(m.x), Y(m.y), r, 0, TAU); a(1); c.fillStyle = '#ffffff'; c.fill();
    });
    c.restore();
  };
})();
