/* Zeichen und Namen der vier Vorräte im Flug (SP.ui.zeichen): Leben, Schild, Hitze, Energie. Dieselben Umrisse stehen vor den
   Balken im Flug, an den Balken der Werkstatt, in den Kennwerten des Hangars und auf den Geräten (gear.js); die Farben sind die
   Stilwerte --c-hull, --c-shield, --c-heat und --c-energy. */
(function () {
  'use strict';
  const UI = window.SP.ui, Z = UI.zeichen = {};
  /* Umrisse im Feld 64 × 64, als SVG-Pfad (auch für Path2D) */
  Z.pfad = {
    hull: 'M32 55C15 43 8 34 8 24A12.5 12.5 0 0 1 32 19A12.5 12.5 0 0 1 56 24C56 34 49 43 32 55Z',
    shield: 'M32 8L53 15V32C53 43 43 51 32 57C21 51 11 43 11 32V15Z',
    heat: 'M35 5C37 18 52 25 52 41A20 19 0 0 1 12 41C12 31 20 27 21 16C27 20 29 25 29 30C34 24 37 15 35 5Z',
    energy: 'M37 5L14 36H30L25 59L50 26H34Z'
  };
  /* id wie im HUD · name = Wort neben dem Balken · satz = Erklärung in der Pause */
  Z.liste = [
    { id: 'hull', name: 'Leben', satz: 'Leer heißt: Schiff zerstört.' },
    { id: 'shield', name: 'Schild', satz: 'Fängt Treffer ab und lädt sich ohne Treffer wieder auf.' },
    { id: 'heat', name: 'Hitze', satz: 'Steigt beim Schießen. Voll heißt: Die Waffen pausieren, bis es abkühlt.' },
    { id: 'energy', name: 'Energie', satz: 'Powers weapons, shield, engine and cooling. At zero the whole ship shuts down for 2 seconds. Running low? Switch a weapon off.' }
  ];
  Z.svg = function (id) { return '<svg class="zei ' + id + '" viewBox="0 0 64 64" aria-hidden="true"><path d="' + Z.pfad[id] + '"/></svg>'; };
  /* Erklärung aller vier Balken (Pause) */
  Z.legende = function () { return '<dl class="legende">' + Z.liste.map(function (z) { return '<div>' + Z.svg(z.id) + '<dt>' + z.name + '</dt><dd>' + z.satz + '</dd></div>'; }).join('') + '</dl>'; };
})();
