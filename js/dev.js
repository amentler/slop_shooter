/* Entwicklermodus und Entwicklerparameter der Adresszeile. (Gerüst – Selbsttest, Tonprüfung, Fingerabdruck und die übrigen
   Parameter liegen bis zur Umstellung der Schnittstelle in main.js.)
     ?dev=1|0           schaltet den Entwicklermodus für diesen Aufruf ein bzw. aus (SP.dev, js/core.js), ohne den Schalter im
                        Spielstand zu ändern; gespeichert wird dadurch nichts.
     ?tab=werkbank      öffnet in der Werkstatt den Reiter lager | werkbank | buch | haendler (auch: kaufen, rezepte). Ändert
                        den Spielstand nicht und zählt deshalb nicht zu den Parametern, die das Speichern abschalten.
   Die folgenden ändern den Spielstand im Speicher des Browsers nicht (SP.saveReadonly) und wirken nach ?mods= aus main.js:
     ?bank=laser,gewehr:2   legt die Zutaten auf die Werkbank (":2" = Stufe; fehlt ein Exemplar im Lager, kommt es dazu) und
                            öffnet sie. Auch ?bench=… – außer zusammen mit ?test=, dort ist bench die Effekt-Messung.
     ?build=1           drückt danach den Hauptknopf der Werkbank (Bauen / Ausprobieren / Verschmelzen)
     ?schiffe=1         klappt in der Werkstatt die Leiste der besessenen Schiffe auf (ohne Wirkung auf den Spielstand)
     ?drag=w|lader:1    Standbild des Ziehens in der Werkstatt: Fassungen, in die die Quelle (w|<Waffe> oder s|<Eintrag>)
                        nicht passt, sind abgedunkelt, und der Grund der ersten steht in der Bucht. Braucht ?view=werkstatt.
     ?recipes=all|none|rail,prisma   alle, keine bzw. genau diese Rezepte sind bekannt (auch: alle, keine) */
(function () {
  'use strict';
  const SP = window.SP, q = new URLSearchParams(location.search);
  if (q.get('dev') !== null) SP.devForce = q.get('dev') !== '0';
  /* Die Seite kennt den Entwicklermodus an der Klasse devmode am <body>: Elemente mit der Klasse devonly sind sonst verborgen. */
  SP.syncDev = function () { if (document.body) document.body.classList.toggle('devmode', SP.dev()); };
  SP.on('save', SP.syncDev);

  const bank = q.get('bank') !== null ? q.get('bank') : q.get('test') === null ? q.get('bench') : null, rec = q.get('recipes');
  window.addEventListener('DOMContentLoaded', function () {   // läuft vor dem Start in main.js: die Werkstatt öffnet gleich mit diesem Reiter
    const t = q.get('tab');
    if (t && SP.ui && SP.ui.wsTab) SP.ui.wsTab(t);
    if (q.get('schiffe') && SP.ui && SP.ui.wsShips) SP.ui.wsShips(true);
    if (q.get('drag') && SP.ui && SP.ui.wsDrag) window.setTimeout(function () { SP.ui.wsDrag(q.get('drag')); }, 0);   // nach dem Start in main.js: die Ansicht steht dann
    if (bank === null && rec === null) return;
    SP.saveReadonly = true;
    window.setTimeout(function () {   // nach main.js: Spielstand geladen, ?mods= eingetragen
      const s = SP.save, keys = (bank || '').split(',').map(function (x) {
        const p = SP.parseKey(x.indexOf(':') < 0 ? x + ':1' : x);
        return p ? SP.key(p.id, p.lvl, p.rate, p.crit) : null;
      }).filter(Boolean).slice(0, 2);
      keys.forEach(function (k, i) {
        const p = SP.parseKey(k), need = keys[0] === keys[1] ? 2 : 1;
        if (SP.invCount(k) < need && (i === 0 || keys[0] !== k)) SP.invAdd(p.id, p.lvl, need - SP.invCount(k), p.rate, p.crit);
      });
      if (rec !== null) {
        s.recipes = {};
        (rec === 'all' || rec === 'alle' ? SP.recipeList() : rec === 'none' || rec === 'keine' ? [] : rec.split(',')).forEach(function (id) { SP.learn(id); });
      }
      if (keys.length) { SP.ui.bench.set(keys[0], keys[1]); SP.ui.wsTab('werkbank'); }
      if (SP.ui.view() !== 'menu') SP.ui.render();
      if (q.get('build')) { const b = document.querySelector('.b-act .btn.pri'); if (b) b.click(); }
    }, 0);
  });
})();
