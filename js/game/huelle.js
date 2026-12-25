/* Hüllen um Funktionen an sys (ARCHITEKTUR.md, Vorgabe V3). Wer eine Funktion erweitert, die eine andere Datei bereitstellt, weist
   sie nicht neu zu, sondern hängt sich mit G.huelle davor:
     const kosten = G.huelle('umfeldCost', function (x, y, wach) { let c = kosten(x, y, wach); …; return c; });
   Die neue Funktion ruft die bisherige selbst auf, mit denselben Argumenten und an der Stelle, an der sie es braucht. Die Reihenfolge
   der Hüllen ist die der Skriptliste. Gegenüber der bloßen Zuweisung gewinnt man zweierlei: Fehlt die Funktion noch (falsche
   Reihenfolge der Skripte, Tippfehler im Namen), ist das ein Fehler beim Laden statt irgendwann im Flug; und es wird Buch geführt,
   sodass der Selbsttest (js/tests/huelle.js) merkt, wenn eine später geladene Datei eine Hülle stillschweigend überschreibt.
   Lädt gleich hinter js/game/core.js. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, buch = {};

  /* Setzt neu an die Stelle von sys[name] und gibt die bisherige Funktion zurück. */
  G.huelle = function (name, neu) {
    const alt = sys[name];
    if (typeof alt !== 'function' || typeof neu !== 'function') throw new Error('G.huelle: sys.' + name + ' missing');   // Reihenfolge der Skripte oder Tippfehler
    const b = SP.has(buch, name) ? buch[name] : (buch[name] = { n: 0, zuletzt: null });
    b.n++; b.zuletzt = neu; sys[name] = neu;
    return alt;
  };

  /* Für Selbsttest und Fehlersuche: je Name { n: Zahl der Hüllen, ok: die zuletzt eingehängte ist noch im Amt }. */
  G.huellen = function () {
    const o = {};
    Object.keys(buch).forEach(function (k) { o[k] = { n: buch[k].n, ok: sys[k] === buch[k].zuletzt }; });
    return o;
  };
})();
