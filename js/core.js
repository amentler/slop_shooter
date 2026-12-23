/* Namensraum, Ereignisse, Zufall und kleine Helfer. Kein Spielwissen. */
(function () {
  'use strict';
  const SP = window.SP = window.SP || {};

  /* Nur eigene Schlüssel gelten als Kennung – "constructor", "toString" oder "__proto__" aus einem Spielstand nicht. */
  SP.has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };

  /* ---------- Ereignisse ----------
     SP.on(name, fn) meldet einen Empfänger an, SP.emit(name, daten) ruft alle Empfänger in der Reihenfolge ihrer
     Anmeldung auf. Der Sender kennt seine Empfänger nicht; ohne Empfänger geschieht nichts. */
  const listeners = {};
  SP.on = function (name, fn) {
    if (!SP.has(listeners, name)) listeners[name] = [];
    listeners[name].push(fn);
  };
  SP.emit = function (name, data) {
    if (!SP.has(listeners, name)) return;
    const l = listeners[name];
    for (let i = 0; i < l.length; i++) l[i](data);
  };

  /* ---------- Zufall ----------
     Zufall der Simulation: liefert wie Math.random eine Zahl in [0, 1). Der Entwicklerparameter seed ersetzt ihn durch
     eine feste Folge. */
  SP.rng = function () { return Math.random(); };

  /* ---------- Kleine Helfer ---------- */
  SP.util = {
    clamp: function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
    rand: function (a, b) { return a + SP.rng() * (b - a); }   // Zufallszahl in [a, b) aus dem Zufall der Simulation
  };
})();
