/* Selbsttest des Spielnamens (?selftest=1): Seitentitel und Schriftzug kommen aus SP.META.name; Speicherschlüssel und Format des
   Exports hängen nicht am Namen, Stände aus der Zeit der früheren Namen laden unverändert. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, N = SP.META.name, h = document.getElementById('titel');
    ok('N Seitentitel und Überschrift tragen den Namen aus SP.META', !!N && document.title === N && h.firstChild.textContent === N && h.tagName === 'H1');
    ok('N der feste <title> in index.html ist derselbe Name', SP.titel.fest === N);
    ok('N Schriftzug: jeder Buchstabe gezeichnet, für Vorlesehilfen verborgen; ein Name mit unbekanntem Zeichen bleibt Text',
      h.querySelectorAll('svg').length === 3 && h.querySelectorAll('svg:not([aria-hidden="true"])').length === 0 && SP.titel.svg('A') !== '' && SP.titel.svg('ABCDEFGHIJKLM NOPQRSTUVWXYZ0123456789') !== '' && SP.titel.svg('Ä?') === '' &&
      SP.titel.zeilen('Blastageddon').join() === 'BLASTA,GEDDON' && SP.titel.zeilen('Kurz').join() === 'KURZ' && SP.titel.zeilen('Zwei Worte').join() === 'ZWEI,WORTE');
    ok('N Speicherschlüssel behalten ihre früheren Namen, die Exportdatei heißt nach dem Spiel', SP.META.saveKey === 'vektorglut-save-v1' && SP.META.oldSaveKeys.join() === 'starfall-protocol-save-v1' && SP.META.brokenSuffix === '-defekt' && SP.META.exportFile === N.toLowerCase().replace(/ /g, '-') + '-spielstand.json');

    /* Fester Exporttext und fester Speicherinhalt aus der Zeit vor der Umbenennung */
    const alt = '{\n "v": 4,\n "credits": 4321,\n "eco": ' + SP.ECO.v + ',\n "arch": 1,\n "refunded": 1,\n "unlocked": 3,\n "completed": {"truemmer": true},\n "ship": "vanguard",\n "ships": {"vanguard": {"attrs": {"hull": 4}}},\n "inv": {"laser:2:1:1": 1, "blase:1": 2},\n "slots": ["laser:2:1:1", "blase:1"],\n "ups": {"rate": 2, "crit": 1},\n "wing": 1\n}';
    const auf = SP.KAMPAGNE.aktiv > 1 ? SP.missionIdx('zitadelle') + 1 : 3;   // bis Zitadelle offen, wo immer sie steht
    const da = function () { const s = SP.save; return s.credits === 4321 && s.unlocked === auf && s.completed.truemmer === true && s.ships.vanguard.attrs.hull === 4 && s.inv['laser:2:1:1'] === 1 && s.inv['blase:1'] === 2 && s.slots[0] === 'laser:2:1:1' && s.slots[1] === 'blase:1' && s.ups.rate === 2 && s.wing === 1; };
    const imp = SP.importSave(alt) && da(), exp = SP.exportSave();
    ok('N alter Exporttext lädt unverändert, der neue enthält den Spielnamen nicht', imp && exp.indexOf(N) < 0 && SP.importSave(exp) && da() && SP.exportSave() === exp);
    const K = ['vektorglut-save-v1', 'starfall-protocol-save-v1'], laden = [];
    try {
      const keep = K.map(function (k) { return localStorage.getItem(k); });
      try {
        K.forEach(function (k) { K.forEach(function (x) { localStorage.removeItem(x); }); localStorage.setItem(k, alt); SP.resetSave(); SP.load(); laden.push(da()); });
      } finally { K.forEach(function (k, i) { if (keep[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, keep[i]); }); }
    } catch (e) { laden.push(false); }
    ok('N Spielstände unter beiden früheren Schlüsseln laden unverändert', laden.join() === 'true,true');
    SP.resetSave();
  });
})();
