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
  /* SP.withRng(seed, fn): ersetzt SP.rng für die Dauer von fn durch eine feste Folge (mulberry32; gleicher Startwert, gleiche
     Folge), liefert das Ergebnis von fn und stellt SP.rng danach wieder her – auch wenn fn einen Fehler wirft. */
  SP.withRng = function (seed, fn) {
    const alt = SP.rng; let a = seed >>> 0;
    SP.rng = function () { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    try { return fn(); } finally { SP.rng = alt; }
  };

  /* ---------- Entwicklermodus ----------
     SP.dev() sagt, ob Entwicklerhilfen in der Oberfläche zu sehen sind (alle Rezepte, Testgelände im Hauptmenü). Der
     Schalter steht im Spielstand (save.dev, Voreinstellung aus; Menü „Spielstand"); der Adressparameter ?dev=1|0
     (js/dev.js) setzt SP.devForce und gilt dann vor dem Spielstand, ohne ihn zu ändern. */
  SP.devForce = null;
  SP.dev = function () { return SP.devForce !== null ? SP.devForce : !!(SP.save && SP.save.dev); };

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
