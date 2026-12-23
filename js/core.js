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
    rand: function (a, b) { return a + SP.rng() * (b - a); },   // Zufallszahl in [a, b) aus dem Zufall der Simulation
    /* Credits und andere große Zahlen als Text: Tausender mit schmalem, nicht umbrechendem Leerzeichen („12 450“); ab
       1 Mio kurz mit zwei Nachkommastellen, abgeschnitten statt gerundet („1,23 Mio“) – mit voll = true ausgeschrieben
       („1 234 567“, für Abrechnung und Detailblatt). Brüche werden abgeschnitten. */
    fmt: function (n, voll) {
      n = Math.trunc(+n || 0);
      const a = Math.abs(n), neg = n < 0 ? '\u2212' : '';
      if (a >= 1e6 && !voll) return neg + (Math.floor(a / 1e4) / 100).toFixed(2).replace('.', ',') + '\u00A0Mio';
      return neg + String(a).replace(/\B(?=(\d{3})+$)/g, '\u202F');
    }
  };

})();
