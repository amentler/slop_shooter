/* Namensraum, Ereignisse, Zufall und kleine Helfer. Kein Spielwissen. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};

  /* Nur eigene Schlüssel gelten als Kennung – "constructor", "toString" oder "__proto__" aus einem Spielstand nicht. */
  SP.has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
})();
