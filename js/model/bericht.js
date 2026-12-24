/* Aufgezeichnete Versuche für die Auswertung des Spielgefühls (tools\bericht.ps1). Rein örtlich: nichts wird gesendet, keine Uhrzeit,
   keine Angaben zur Person. Eigener Eintrag im Speicher neben dem Spielstand; geht dabei etwas schief, bleibt der Spielstand
   unberührt und das Spiel läuft weiter. Nur die Exporttexte (SP.exportText) nehmen sie als Feld bericht mit; der Import übergeht das Feld.
   Ein Versuch (ein Flug, bei Missionen in Etappen eine Etappe), geschrieben von js/game/bericht.js:
     spiel Stand des Spiels (Tag der Veröffentlichung, soweit der Server ihn nennt) · m Mission ab 1 · e Etappe ab 1 · von Zahl der Etappen
     aus 'sieg' | 'etappe' | 'verloren' | 'abbruch' · t Sekunden · kills · welle [erschienene, alle Gegner der Etappe]
     boss [Name, Sekunden, Restleben in %] oder fehlt · schiff · waffen, kuehler (Stufen) je Platz · stufen in der Reihenfolge von SP.ATTRS
     geraete ["id:stufe"] · treffer · huelle, schild verloren · wer [[Name, Treffer, Schaden]] die drei größten · durch letzter Treffer
     minuten Verlust je Flugminute · heiss [Sekunden, Anzahl] · energie [Sekunden unter 30 %, Sekunden leer] · geld [vorher, nachher] */
(function () {
  'use strict';
  const SP = window.SP, KEY = SP.META.saveKey + '-bericht', MAX = 40, ZEICHEN = 16000;
  /* Im Selbsttest liegt der Bericht nur im Arbeitsspeicher, damit er keine echten Versuche verdrängt. */
  const PROBE = /[?&]selftest=/.test(location.search);
  let probe = null;
  const B = SP.bericht = { MAX: MAX, ZEICHEN: ZEICHEN, KEY: KEY };
  const lesen = function () { return PROBE ? probe : localStorage.getItem(KEY); };
  const schreiben = function (t) { if (PROBE) probe = t; else if (t === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); };
  B.roh = function (t) { if (PROBE) probe = t; };   // nur für die Prüfung unlesbarer Inhalte

  /* Alle Versuche, ältester zuerst; Unlesbares zählt als leer. */
  B.alle = function () {
    try { const l = JSON.parse(lesen()); return Array.isArray(l) ? l.filter(function (v) { return v && typeof v === 'object' && !Array.isArray(v); }).slice(-MAX) : []; } catch (e) { return []; }
  };
  B.neu = function (v) {
    try {
      const l = B.alle(); l.push(v);
      while (l.length > MAX) l.shift();
      let t = JSON.stringify(l);
      while (t.length > ZEICHEN && l.length > 1) { l.shift(); t = JSON.stringify(l); }
      schreiben(t);
    } catch (e) { /* Speicher voll oder gesperrt: der Versuch fehlt eben */ }
  };
  B.loeschen = function () { try { schreiben(null); } catch (e) { /* nichts zu tun */ } };

  /* Tag der Veröffentlichung aus der Kopfzeile des Servers; ohne sie meldet der Browser die Ladezeit, dann bleibt es leer. */
  B.stand = (function () {
    const t = Date.parse(document.lastModified);
    return t && Date.now() - t > 120000 ? new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' ') : '';
  })();

  /* Text für „Text kopieren" und „Als Datei speichern": Spielstand und Versuche ohne Einrückung, damit er sich am Handy gut kopieren lässt. */
  SP.exportText = function () { return JSON.stringify(Object.assign({}, SP.save, { bericht: { v: 1, versuche: B.alle() } })); };
})();
