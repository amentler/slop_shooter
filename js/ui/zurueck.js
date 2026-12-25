/* Zurück-Taste des Geräts (und des Browsers): im Flug Pause, in der Pause weiter, in einer Ansicht zurück wie der Knopf oben links; erst im Hauptmenü
   verlässt sie das Spiel. Dazu liegt außerhalb des Hauptmenüs genau ein eigener Eintrag im Verlauf; im Hauptmenü wird er wieder weggenommen.
   Wo der Browser das verbietet (manche eingebetteten Seiten), bleibt alles, wie es ohne diese Datei wäre. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, $ = UI.h.$;
  let eintrag = false, weg = false, geht = true;   // weg: der eigene Eintrag wird gerade weggenommen
  const imMenue = function () { return $('scr-menu').classList.contains('on'); };
  function abgleich() {
    if (!geht || weg || eintrag === !imMenue()) return;
    try { if (eintrag) { weg = true; history.back(); } else { history.pushState({ spiel: 1 }, ''); eintrag = true; } } catch (e) { geht = false; weg = false; }
  }
  function schritt() {
    const o = $('overlay'), A = UI.actions, auf = o.classList.contains('on');
    if (document.querySelector('#speicher.on') || imMenue()) return;
    if ($('scr-panel').classList.contains('on')) { UI.run(A.back); return; }
    if (!auf) { SP.game.setPaused(!SP.game.isPaused()); return; }
    if (o.querySelector('.opt-flug')) { A.optionsBack(); return; }
    if (SP.game.isPaused()) { SP.game.setPaused(false); return; }
    const raus = o.querySelector('[data-act="quit"]'); if (raus) UI.run(A.quit, '', raus);   // Ergebnisfenster
  }
  window.addEventListener('popstate', function () {
    eintrag = false; if (weg) weg = false; else schritt();
    abgleich();
  });
  new MutationObserver(abgleich).observe($('app'), { attributes: true, attributeFilter: ['data-ort'] });
})();
