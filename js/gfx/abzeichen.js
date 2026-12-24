/* Abzeichen der Achievements und Medaillen als eigene Vektorzeichnungen im Neonstil (SVG): SP.gfx.abzeichen(Zeichen, Farbe, an) und SP.gfx.medaille(Art).
   Zeichen liegen im Feld 48 × 48, gezeichnet in Linien; Ziffern (Nummer der Mission) als Text. */
(function () {
  'use strict';
  const SP = window.SP, gfx = SP.gfx;
  const Z = {
    rakete: 'M24 12c5 4 6 9 6 14l-3 5h-6l-3-5c0-5 1-10 6-14zM18 25l-4 6 5-1M30 25l4 6-5-1M24 19v3M22 34l2 4 2-4',
    medaille: 'M18 11l4 9M30 11l-4 9M24 20a7.5 7.5 0 1 0 .01 0M24 24l1.2 2.4 2.6.3-1.9 1.9.4 2.6-2.3-1.2-2.3 1.2.4-2.6-1.9-1.9 2.6-.3z',
    krone: 'M13 32V18l6 6 5-9 5 9 6-6v14zM13 36h22', schild: 'M24 11l11 4v8c0 7-5 11-11 14-6-3-11-7-11-14v-8zM19 23l4 4 7-8',
    stern: 'M24 12l3.6 7.6 8.4 1-6.2 5.8 1.6 8.3L24 30.6l-7.4 4.1 1.6-8.3-6.2-5.8 8.4-1z', ziel: 'M24 14a10 10 0 1 0 .01 0M24 20a4 4 0 1 0 .01 0M24 10v6M24 32v6M10 24h6M32 24h6',
    schiff: 'M24 11l4 11 9 8-9-1-4 5-4-5-9 1 9-8zM24 18v5', kegel: 'M17 15l-2 4 2 4-2 10h5l-1-10 1-4zM31 15l2 4-2 4 2 10h-5l1-10-1-4zM24 12v8M20 16l4 4 4-4M21 36h6',
    auge: 'M11 24c4-7 9-9 13-9s9 2 13 9c-4 7-9 9-13 9s-9-2-13-9zM24 20a4 4 0 1 0 .01 0', uhr: 'M24 13a11 11 0 1 0 .01 0M24 17v7l5 3', hand: 'M17 25v-7a2 2 0 0 1 4 0v-3a2 2 0 0 1 4 0v3a2 2 0 0 1 4 0v3a2 2 0 0 1 4 0v7c0 5-4 8-8 8s-7-2-9-6l-3-5a2 2 0 0 1 4-1z',
    eis: 'M24 12v24M13.6 18l20.8 12M34.4 18L13.6 30M21 14l3 3 3-3M21 34l3-3 3 3', kolben: 'M20 12h8M22 12v9l-8 12a2 2 0 0 0 2 3h16a2 2 0 0 0 2-3l-8-12v-9M18 28h12M22 32h.1M27 31h.1',
    buch: 'M24 16c-3-2-7-3-11-3v19c4 0 8 1 11 3 3-2 7-3 11-3V13c-4 0-8 1-11 3zM24 16v19M17 19l3 .6M17 24l3 .6M31 19l-3 .6M31 24l-3 .6', bausteine: 'M19 13h10v9H19zM13 24h10v9H13zM25 24h10v9H25z',
    pfeil: 'M24 12l9 9h-5v7h-8v-7h-5zM18 32h12M20 36h8', pokal: 'M17 13h14v7a7 7 0 0 1-14 0zM17 15h-5c0 5 2 7 6 8M31 15h5c0 5-2 7-6 8M24 27v5M18 35h12', staffel: 'M24 12l3 9-3-1.5L21 21zM14 22l3 9-3-1.5-3 1.5zM34 22l3 9-3-1.5-3 1.5zM24 28v6',
    unendlich: 'M24 24c-3-5-5-7-8-7a7 7 0 0 0 0 14c3 0 5-2 8-7s5-7 8-7a7 7 0 0 1 0 14c-3 0-5-2-8-7z', 'null': 'M24 13c-5 0-8 4-8 11s3 11 8 11 8-4 8-11-3-11-8-11zM19 32l10-16', flamme: 'M25 11c1 6 8 8 8 16a9 9 0 0 1-18 0c0-4 2-6 4-8 0 3 1 4 3 5 0-5 0-9 3-13zM24 35c-3-1-4-5 0-9 4 4 3 8 0 9',
    herz: 'M24 35C16 29 12 25 12 20a6 6 0 0 1 12-2 6 6 0 0 1 12 2c0 5-4 9-12 15zM15 24h5l2-4 3 8 2-4h6', knall: 'M24 11l3 7 7-4-3 7 7 3-7 3 3 7-7-4-3 7-3-7-7 4 3-7-7-3 7-3-3-7 7 4z', blitz: 'M27 11L15 26h8l-3 11 13-16h-8z',
    faust: 'M15 20h4v-4h5v-1h5v2h4v9c0 4-2 6-4 7v3H18v-4c-2-2-3-4-3-6zM19 20v5M24 16v8M29 17v7', mond: 'M29 12a12 12 0 1 0 7 17 10 10 0 0 1-7-17zM31 13h5l-5 5h5', spiegel: 'M24 11v26M20 16l-8 14h8zM28 16l8 14h-8z',
    echo: 'M15 24a1.5 1.5 0 1 0 .01 0M20 18c3 3 3 9 0 12M25 15c5 5 5 13 0 18M30 12c7 7 7 17 0 24', taube: 'M12 27c4 1 6 0 8-3l-2-9c5 2 8 5 9 9l7-3-3 5c-1 6-6 9-13 8M31 21h.1M34 26c2 1 3 3 2 6', leer: 'M15 15h18v18H15zM19 19h.1M29 19h.1M19 29h.1M29 29h.1M21 24h6',
    muenze: 'M24 13a11 11 0 1 0 .01 0M24 17l6 7-6 7-6-7z', frage: 'M19 20a5 5 0 1 1 7 4.500c-1.500.8-2 1.800-2 3.500M24 33h.1'
  };
  const ECKE = 'M24 2.500L43 13.500v21L24 45.500 5 34.500v-21z', MEDAILLE = '<path d="M5 1h3l2 5M13 1h-3L8 6" fill="none" stroke="#8fb4ff" stroke-width="1.600"/>';
  gfx.abzeichen = function (z, farbe, an) {
    const zahl = /^\+?\d+$/.test(z), k = zahl ? '' : Z[z] || Z.frage;
    return '<svg class="abz' + (an ? ' an' : '') + '" viewBox="0 0 48 48" aria-hidden="true" style="--f:' + farbe + '"><path class="abz-r" d="' + ECKE + '"/><path class="abz-i" d="M24 7l15 8.700v16.600L24 41 9 32.300V15.700z"/>' +
      (zahl ? '<text x="24" y="31" text-anchor="middle">' + z + '</text>' : '<path class="abz-z" d="' + k + '"/>') + '</svg>';
  };
  gfx.abzeichenDa = function (z) { return /^\+?\d+$/.test(z) || SP.has(Z, z); };
  /* Medaille 1–3 (0: leere Fassung) */
  gfx.medaille = function (art) {
    const f = SP.MEDAILLEN.farbe[art] || '#5d6d90';
    return '<svg class="med" viewBox="0 0 18 21" aria-hidden="true">' + MEDAILLE + '<circle cx="9" cy="13.500" r="6.500" fill="' + (art ? f : 'none') + '" fill-opacity="' + (art ? 0.9 : 1) + '" stroke="' + f + '" stroke-width="1.500"/>' + (art ? '<path d="M9 9.800l1.200 2.400 2.600.4-1.900 1.800.5 2.600L9 15.800 6.600 17l.5-2.600-1.900-1.800 2.600-.4z" fill="#0a1020"/>' : '') + '</svg>';
  };
})();
