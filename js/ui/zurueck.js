/* Zurück-Taste (Android, Browser, spätere WebView-App): Im Flug pausiert sie, in einem Fenster schließt sie das Fenster, in einer
   Ansicht führt sie zurück wie der Knopf „‹ Menu“, im Hauptmenü gehört sie dem System (Seite oder App verlassen).
   Technik: Solange das Spiel nicht im Hauptmenü steht, liegen eigene Einträge im Verlauf des Browsers (die Wache, TIEFE Stück).
   Die Taste nimmt einen weg (popstate), das Spiel führt dafür seinen Schritt aus. Nachgelegt wird bei der nächsten Berührung oder dem
   nächsten Wechsel der Ansicht, nicht während die Taste verarbeitet wird: Chrome kann Einträge überspringen, die eine Seite ohne Zutun
   des Spielers anlegt, und die Taste verließe dann die Seite (am Gerät nicht geprüft). TIEFE Drucke hintereinander ohne Berührung
   dazwischen sind so gedeckt. Im Hauptmenü liegt keine Wache: Der nächste Druck verlässt die Seite.
   Eine WebView-App braucht dafür nur das Übliche – bei „zurück“ webView.goBack(), solange canGoBack() gilt, sonst die App schließen.
   Im Selbsttest bleibt der Verlauf unberührt (Z.verlauf setzt dort einen nachgebauten ein). */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, A = UI.actions, $ = UI.h.$, Z = UI.zurueck = {};

  /* Die Zuordnung, ohne Nebenwirkung. l = { flug: der Flug ist auf dem Schirm, pause: er steht, view: Name der Ansicht,
     fenster: '' | 'pause' | 'optionen' | 'ergebnis' | 'rueckblick' } -> Schritt für Z.tu; 'system' = die Taste gehört dem System */
  Z.ziel = function (l) {
    if (l.fenster === 'rueckblick') return 'rueckblickZu';
    if (l.flug) return l.fenster === 'optionen' ? 'optionenZu' : l.fenster === 'ergebnis' ? 'verlassen' : l.fenster === 'pause' || l.pause ? 'weiter' : 'pause';
    return l.view === 'menu' ? 'system' : 'zurueck';
  };
  /* Die Lage jetzt, gelesen aus dem, was zu sehen ist */
  Z.lage = function () {
    const G = SP.game, S = G.S, o = $('overlay'), ab = document.getElementById('abschluss'), flug = $('scr-game').classList.contains('on'), pause = !!S && !S.ended && G.isPaused();
    const fenster = ab && ab.classList.contains('on') ? 'rueckblick' : !flug || !o.classList.contains('on') ? '' : o.querySelector('.opt-flug') ? 'optionen' : pause ? 'pause' : 'ergebnis';
    return { flug: flug, pause: pause, fenster: fenster, view: UI.view() };
  };
  /* Führt den Schritt aus. Ein Ergebnisfenster wird über seinen eigenen Knopf verlassen (Campaign); hat es keinen, bleibt es stehen. */
  Z.tu = function (z) {
    if (z === 'pause') SP.game.setPaused(true);
    else if (z === 'weiter') UI.run(A.resume);
    else if (z === 'optionenZu') UI.run(A.optionsBack);
    else if (z === 'verlassen') { const b = $('overlay').querySelector('[data-act="quit"]'); if (b) UI.run(A.quit); }
    else if (z === 'rueckblickZu') UI.run(A.abEnde, 'kampagne');
    else if (z === 'zurueck') UI.run(A.back);
  };

  /* ---------- Wache im Verlauf ---------- */
  const TIEFE = 3, probe = function () { return !!new URLSearchParams(location.search).get('selftest'); };
  let H = window.history, an = !probe(), still = 0, alt = 0, drin = false;   // alt = Tiefe, auf der das Spiel zuletzt stand
  Z.verlauf = function (h) { H = h || window.history; an = h ? true : !probe(); still = 0; drin = false; alt = an ? tiefe() : 0; };   // für den Selbsttest
  function tiefe() { const s = H.state; return s && s.sp > 0 ? s.sp : 0; }
  alt = an ? tiefe() : 0;   // nach dem Neuladen kann die Wache noch liegen
  /* Gleicht die Wache mit der Lage ab: außerhalb des Hauptmenüs liegt sie in voller Tiefe, im Hauptmenü liegt keine.
     Aufgerufen bei jeder Berührung und jedem Wechsel der Ansicht; während die Taste verarbeitet wird, legt sie nichts nach. */
  Z.abgleich = function () {
    if (!an) return;
    try {
      const t = tiefe();
      if (Z.ziel(Z.lage()) !== 'system') { if (!drin) { for (let i = t + 1; i <= TIEFE; i++) H.pushState({ sp: i }, ''); alt = tiefe(); } }
      else if (t > 0 && performance.now() >= still) { still = performance.now() + 1000; alt = 0; H.go(-t); }   // das eigene Wegnehmen ist kein Tastendruck; es kommt erst später an, darum nicht doppelt
    } catch (e) { /* ohne Verlauf (eingebettete Seite): Die Taste bleibt, wie sie war */ }
  };
  /* Der Verlauf hat sich bewegt (popstate). Liefert den ausgeführten Schritt, '' wenn es kein Druck auf Zurück war. */
  Z.taste = function () {
    if (!an) return '';
    const t = tiefe(), war = alt; alt = t;
    if (still) { const eigen = performance.now() < still; still = 0; if (eigen) { Z.abgleich(); return ''; } }
    if (t >= war) return '';   // vorwärts
    const z = Z.ziel(Z.lage());
    drin = true; try { if (z !== 'system') Z.tu(z); Z.abgleich(); } finally { drin = false; }   // im Hauptmenü angekommen: Der Rest der Wache geht weg
    return z;
  };
  window.addEventListener('popstate', Z.taste);
  const zeig = UI.show;
  UI.show = function (v) { zeig(v); Z.abgleich(); };
  ['click', 'pointerup'].forEach(function (e) { document.addEventListener(e, Z.abgleich); });   // Berührung: Flugstart und alles, was nicht über UI.show läuft; füllt die Wache wieder auf
})();
