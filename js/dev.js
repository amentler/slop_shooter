/* Entwicklermodus und Entwicklerparameter der Adresszeile. (Gerüst – Selbsttest, Tonprüfung, Fingerabdruck und die übrigen
   Parameter liegen bis zur Umstellung der Schnittstelle in main.js.)
     ?dev=1|0           schaltet den Entwicklermodus für diesen Aufruf ein bzw. aus (SP.dev, js/core.js), ohne den Schalter im
                        Spielstand zu ändern; gespeichert wird dadurch nichts.
     ?tab=werkbank      öffnet in der Werkstatt lager | haendler bzw. dort gleich waffen | schiffe | meine | rezepte | werkbank | verkauf
                        (meine = entdeckte Rezepte, rezepte = neue zum Kaufen). Ändert
                        den Spielstand nicht und zählt deshalb nicht zu den Parametern, die das Speichern abschalten.
     ?etappe=2          zusammen mit ?test=<index>: startet die Mission bei dieser Etappe (ohne Angabe bei der ersten)
   Die folgenden ändern den Spielstand im Speicher des Browsers nicht (SP.saveReadonly) und wirken nach ?mods= aus main.js:
     ?bank=laser,gewehr:2   legt die Zutaten auf die Werkbank (":2" = Stufe; fehlt ein Exemplar im Lager, kommt es dazu) und
                            öffnet sie. Auch ?bench=… – außer zusammen mit ?test=, dort ist bench die Effekt-Messung.
     ?build=1           drückt danach den Hauptknopf der Werkbank (Bauen / Ausprobieren / Verschmelzen)
     ?schiffe=1         klappt in der Werkstatt die Leiste der besessenen Schiffe auf (ohne Wirkung auf den Spielstand)
     ?drag=w|lader:1    Standbild des Ziehens in der Werkstatt: Fassungen, in die die Quelle (w|<Waffe> oder s|<Eintrag>)
                        nicht passt, sind abgedunkelt, und der Grund der ersten steht in der Bucht. Braucht ?view=werkstatt.
     ?recipes=all|none|rail,prisma   alle, keine bzw. genau diese Rezepte sind bekannt (auch: alle, keine)
     ?done=2            so viele Missionen gelten als geschafft (schaltet Basiswaffen beim Händler frei)
     ?lauf=schiff|neu   beginnt einen Lauf des Endlosmodus (mit mindestens drei geschafften Missionen, sonst ?done=) und betritt ihn:
                        In der Werkstatt lässt sich dann veredeln. Bei neu gilt danach dessen eigener Spielstand.
     ?abschluss=1       zeigt das Ende der Kampagne mit Beispielzahlen, 2 ohne Einblendung (zusammen mit ?done=10)
     ?mech=mauer:2      Probeflug mit genau diesem Spielbaustein (SP.MECH, js/data/mechaniken.js), mehrere mit Komma. Dazu wie bei ?test=: ship, mods, eq …,
                        seed, pilot, god, sim=<Sekunden> (Seitentitel SIM {…}); stark=<index> = Stärke dieser Mission
     ?pick=rail:2       öffnet beim Händler unter „Meine Rezepte" das Blatt zu diesem Rezept (":2" = Stufe) */
(function () {
  'use strict';
  const SP = window.SP, q = new URLSearchParams(location.search);
  if (q.get('dev') !== null) SP.devForce = q.get('dev') !== '0';
  /* Die Seite kennt den Entwicklermodus an der Klasse devmode am <body>: Elemente mit der Klasse devonly sind sonst verborgen. */
  SP.syncDev = function () { if (document.body) document.body.classList.toggle('devmode', SP.dev()); };
  SP.on('save', SP.syncDev);

  const bank = q.get('bank') !== null ? q.get('bank') : q.get('test') === null ? q.get('bench') : null, rec = q.get('recipes');
  window.addEventListener('DOMContentLoaded', function () {   // läuft vor dem Start in main.js: die Werkstatt öffnet gleich mit diesem Reiter
    if (q.get('test') !== null) SP.runForce = Math.max(0, (+q.get('etappe') || 1) - 1);
    const t = q.get('tab');
    if (t && SP.ui && SP.ui.wsTab) SP.ui.wsTab(t);
    if (q.get('schiffe') && SP.ui && SP.ui.wsShips) SP.ui.wsShips(true);
    if (q.get('drag') && SP.ui && SP.ui.wsDrag) window.setTimeout(function () { SP.ui.wsDrag(q.get('drag')); }, 0);   // nach dem Start in main.js: die Ansicht steht dann
    if (bank === null && rec === null && q.get('pick') === null && q.get('done') === null && q.get('lauf') === null) return;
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
      if (q.get('done') !== null) { s.completed = {}; SP.LEVELS.slice(0, +q.get('done') || 0).forEach(function (m) { s.completed[m.id] = true; }); s.unlocked = Math.min(SP.LEVELS.length, Math.max(s.unlocked, Object.keys(s.completed).length + 1)); }
      if (q.get('lauf')) SP.act.endlosStart(q.get('lauf'), { ersetzen: true });
      if (rec !== null) {
        s.recipes = {};
        (rec === 'all' || rec === 'alle' ? SP.recipeList() : rec === 'none' || rec === 'keine' ? [] : rec.split(',')).forEach(function (id) { SP.learn(id); });
      }
      if (keys.length) { SP.ui.bench.set(keys[0], keys[1]); SP.ui.wsTab('werkbank'); }
      if (q.get('pick') && SP.recipeOf(q.get('pick').split(':')[0])) { SP.ui.actions.pickRecipe(q.get('pick').split(':')[0]); for (let i = 1; i < (+q.get('pick').split(':')[1] || 1); i++) SP.ui.actions.pickLvl(1); }
      if (SP.ui.view() !== 'menu') SP.ui.render();
      if (q.get('abschluss')) { s.bilanz = { t: 6420, fluege: 41, abschuesse: 7312, waffen: { supernova: 2710, gauss: 1900 }, teil: false }; SP.ui.abschluss(q.get("abschluss") === "2" ? null : { earned: 640000, bonus: 810000 }); }
      if (q.get('build')) { const b = document.querySelector('.b-act .btn.pri'); if (b) b.click(); }
    }, 0);
  });

  /* ?mech=…: nach main.js, Schiff und Waffen stehen dann */
  if (q.get('mech') !== null) window.addEventListener('DOMContentLoaded', function () {
    SP.saveReadonly = true;
    window.setTimeout(function () {
      const G = SP.game, zufall = Math.random, o = { idx: q.get('stark') === null ? undefined : +q.get('stark') };
      const leih = (SP.MECH_PROBE[q.get('mech').split(':')[0]] || {}).leih; if (leih && !q.get('ship') && !q.get('mods')) { SP.devForce = true; if (SP.pruefstand.betreten()) SP.szenario.laden(SP.szenario.von(leih)); }   // z. B. Geschosswand: das Flugzeug, das sie öffnen kann
      const los = function () { SP.ui.h.screen('game'); if (!G.mech(q.get('mech'), o)) { SP.ui.show('menu'); return; } if (q.get('sim')) document.title = 'SIM ' + JSON.stringify(G.simulate(+q.get('sim'), +q.get('god') || 0)); };
      if (q.get('sim') && q.get('feld') !== '0') SP.gfx.fixed = [520, 900];
      if (q.get('pilot')) G.pilot(+q.get('pilot') || 0);
      if (q.get('seed') === null) los(); else SP.withRng(+q.get('seed') || 0, function () { Math.random = SP.rng; try { los(); } finally { Math.random = zufall; } });
    }, 0);
  });
})();
