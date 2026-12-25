/* Selbsttest der Hüllen um Funktionen an sys (js/game/huelle.js): G.huelle setzt ein und gibt die bisherige Funktion zurück, ein
   unbekannter Name ist sofort ein Fehler, und keine Hülle ist von einer später geladenen Datei überschrieben worden. t = { ok }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys;
    sys.huelleProbe = function (a) { return a + 1; };
    const alt = G.huelle('huelleProbe', function (a) { return alt(a) * 10; });
    ok('HU G.huelle hängt die neue Funktion vor die bisherige und gibt diese zurück', sys.huelleProbe(1) === 20 && alt(1) === 2 && G.huellen().huelleProbe.n === 1);
    let fehler = 0;
    try { G.huelle('huelleGibtEsNicht', function () {}); } catch (e) { fehler++; }
    try { G.huelle('huelleProbe', null); } catch (e) { fehler++; }
    ok('HU ein Name, den noch niemand bereitstellt, ist sofort ein Fehler; ebenso eine fehlende Funktion', fehler === 2 && !SP.has(sys, 'huelleGibtEsNicht') && sys.huelleProbe(1) === 20);
    const h = G.huellen(), weg = Object.keys(h).filter(function (k) { return !h[k].ok; });
    ok('HU keine Hülle ist überschrieben: Die zuletzt eingehängte Funktion ist noch im Amt' + (weg.length ? ' (' + weg.join(', ') + ')' : ''), !weg.length);
    ok('HU Pilot und Anzeige im Flug laufen über G.huelle', ['umfeldCost', 'umfeldZiel', 'hud'].every(function (k) { return SP.has(h, k) && h[k].n > 0; }));
  });
})();
