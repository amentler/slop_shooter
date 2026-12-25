/* Aufgezeichnete Versuche für die Auswertung des Spielgefühls (tools\bericht.ps1). Rein örtlich: nichts wird gesendet, die Uhrzeit nur beim
   letzten Flug, keine Angaben zur Person. Eigener Eintrag im Speicher neben dem Spielstand; geht dabei etwas schief, bleibt der Spielstand
   unberührt und das Spiel läuft weiter. Nur die Exporttexte (SP.exportText) nehmen sie als Feld bericht mit; der Import übergeht das Feld.
   Ein Versuch (ein Flug, bei Missionen in Etappen eine Etappe), geschrieben von js/game/bericht.js:
     spiel Stand des Spiels (Tag der Veröffentlichung, soweit der Server ihn nennt) · m Mission ab 1 · e Etappe ab 1 · von Zahl der Etappen
     aus 'sieg' | 'etappe' | 'verloren' | 'abbruch' · t Sekunden · kills · welle [erschienene, alle Gegner der Etappe]
     boss [Name, Sekunden, Restleben in %] oder fehlt · schiff · waffen, kuehler (Stufen) je Platz · stufen in der Reihenfolge von SP.ATTRS
     geraete ["id:stufe"] · treffer · huelle, schild verloren · wer [[Name, Treffer, Schaden]] die drei größten · durch letzter Treffer
     pruefstand 1 = Flug aus dem Prüfstand (js/model/pruefstand.js), direkt 1 = ohne Wellen gleich zum Boss; höchstens 6 davon, ohne geld
     minuten Verlust je Flugminute · heiss [Sekunden, Anzahl] · energie [Sekunden unter 30 %, Sekunden leer, tiefster Stand in %] · geld [vorher, nachher]
     strom [Ertrag, dann Höchstverbrauch je Komponente in der Reihenfolge von SP.STROM] je Sekunde beim Start (SP.energieBilanz)
     max [Hülle, Schild des Schiffs] · rest tiefster Stand von Hülle + Schild in % · tun [% der Zeit in Bewegung, % Dauerfeuer: Anteil eingeschalteter Waffen, überhitzt = 0] · skill Einsätze der Fähigkeit
     wdh 1 = Mission war schon geschafft · kauf [Summe, Namen] seit dem letzten Flug · bild [Bilder/s im Mittel, schlechteste Sekunde, Breite, Höhe]
     welt, kopf Welt, Ausrüstung, Preise und Gerät (js/model/flugblatt.js), nur beim letzten Flug · mess Messwerte je Abschnitt (js/game/metrik.js), Verlauf nur beim letzten · art Angriff des letzten Treffers
     Wird der Text zu lang, fallen zuerst kauf, bild und mess älterer Versuche weg, dann ganze Versuche. */
(function () {
  'use strict';
  const SP = window.SP, MAX = 20, MAX_P = 6, ZEICHEN = 60000;
  /* Eigener Eintrag im Speicher neben dem Spielstand, unter dessen Schlüssel mit Endung. Kann werfen (Speicher voll oder gesperrt).
     Im Selbsttest liegt er nur im Arbeitsspeicher, damit die Prüfung nichts Echtes verdrängt. */
  const PROBE = /[?&]selftest=/.test(location.search);
  SP.probe = PROBE;
  SP.ablage = function (endung) {
    const KEY = SP.META.saveKey + endung; let probe = null;
    return {
      key: KEY, lesen: function () { return PROBE ? probe : localStorage.getItem(KEY); },
      schreiben: function (t) { if (PROBE) probe = t; else if (t === null) localStorage.removeItem(KEY); else localStorage.setItem(KEY, t); }
    };
  };
  const kasse = SP.ablage('-bericht-kauf'), lager = SP.ablage('-bericht'), lesen = lager.lesen, schreiben = lager.schreiben;
  const B = SP.bericht = { MAX: MAX, MAX_P: MAX_P, ZEICHEN: ZEICHEN, KEY: lager.key };
  B.roh = function (t) { if (PROBE) schreiben(t); };   // nur für die Prüfung unlesbarer Inhalte

  /* Alle Versuche, ältester zuerst; Unlesbares zählt als leer. */
  B.alle = function () {
    try { const l = JSON.parse(lesen()); return Array.isArray(l) ? l.filter(function (v) { return v && typeof v === 'object' && !Array.isArray(v); }).slice(-MAX) : []; } catch (e) { return []; }
  };
  B.neu = function (v) {
    try {
      const l = B.alle(), p = function (x) { return x.pruefstand; }; l.push(v);
      if (l.filter(p).length > MAX_P) l.splice(l.findIndex(p), 1);   // Prüfstandflüge verdrängen keine echten Versuche
      while (l.length > MAX) l.shift();
      l.slice(0, -1).forEach(function (x) { delete x.kopf; delete x.welt; if (x.mess) delete x.mess.verlauf; });   // ausführlich nur der letzte Flug
      let t = JSON.stringify(l);
      for (let i = 0; t.length > ZEICHEN && i < l.length - 5; i++) { delete l[i].kauf; delete l[i].bild; delete l[i].mess; t = JSON.stringify(l); }   // zuerst die Einkäufe und Bildraten älterer Versuche
      while (t.length > ZEICHEN && l.length > 1) { l.shift(); t = JSON.stringify(l); }
      schreiben(t);
    } catch (e) { /* Speicher voll oder gesperrt: der Versuch fehlt eben */ }
  };
  B.loeschen = function () { try { schreiben(null); kasse.schreiben(null); } catch (e) { /* nichts zu tun */ } };

  /* Einkäufe seit dem letzten Flug: [Summe, "Name, Name …"], höchstens KAUF Namen. leeren = danach neu zählen. */
  const KAUF = 6;
  B.kaeufe = function (leeren) {
    try {
      const o = JSON.parse(kasse.lesen()); if (leeren) kasse.schreiben(null);
      return Array.isArray(o) && o[0] > 0 ? [Math.round(o[0]), String(o[1]).slice(0, 200) + (o[2] > KAUF ? ' and ' + (o[2] - KAUF) + ' more' : '')] : null;
    } catch (e) { return null; }
  };
  function gekauft(name, preis) {
    try { let o = null; try { o = JSON.parse(kasse.lesen()); } catch (e) { /* neu */ } if (!Array.isArray(o)) o = [0, '', 0];
      kasse.schreiben(JSON.stringify([o[0] + preis, o[2] < KAUF ? (o[1] ? o[1] + ', ' : '') + name : o[1], o[2] + 1])); } catch (e) { /* Speicher voll oder gesperrt */ }
  }
  const attr = function (id) { return (SP.ATTRS.filter(function (a) { return a.id === id; })[0] || {}).name; }, modul = function (id) { return SP.MODULES[id].name.replace(/\u00AD/g, ''); };
  const NAMEN = { buyShip: function (id) { return SP.SHIPS[id].name; }, buyAttr: function (id) { return attr(id); }, buyItem: function (id) { return SP.ITEMS[id].name; }, buyWeapon: modul, buyRecipe: function (id) { return 'Recipe: ' + modul(id); },
    upItem: function (k) { const p = SP.parseGear(k); return SP.ITEMS[p.id].name + ' ' + (p.lvl + 1); }, veredelWaffe: function (k, slot, n, r) { const p = SP.parseKey(k); return modul(p.id) + ' ' + p.lvl + SP.vName(r.v); }, veredelGeraet: function (k, slot, n, r) { const p = SP.parseGear(k); return SP.ITEMS[p.id].name + ' ' + p.lvl + SP.vName(r.v); },
    labBuild: function (a, b, lvl) { return modul(a === b ? a : SP.fusionOf(a, b)) + ' ' + lvl; } };
  Object.keys(NAMEN).forEach(function (f) {
    const alt = SP.act[f];
    SP.act[f] = function (a, b, lvl) { const vor = SP.save.credits, r = alt.apply(this, arguments), preis = vor - SP.save.credits; if (r && r.ok && preis > 0 && !SP.saveReadonly && SP.save === SP.root) gekauft(NAMEN[f](a, b, lvl, r), preis); return r; };
  });

  /* Tag der Veröffentlichung aus der Kopfzeile des Servers; ohne sie meldet der Browser die Ladezeit, dann bleibt es leer. */
  B.stand = (function () {
    const t = Date.parse(document.lastModified);
    return t && Date.now() - t > 120000 ? new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16).replace('T', ' ') : '';
  })();

  /* Text für „Text kopieren" und „Als Datei speichern": Spielstand und Versuche ohne Einrückung, damit er sich am Handy gut kopieren lässt. */
  SP.exportText = function () { return JSON.stringify(Object.assign({}, JSON.parse(SP.exportSave()), { bericht: { v: 1, versuche: B.alle().map(function (x) { const y = Object.assign({}, x); delete y.kopf; return y; }) } })); };
})();
