/* Meldungen zum Speichern (Ereignis speicher aus js/model/save.js), als Fenster über allem:
     fremd   ein zweiter Tab hat gespeichert. Ohne laufenden Flug gilt still dessen Stand; im Flug hält das Spiel an und der Spieler wählt.
     voll    der Browser nimmt nichts an (voll oder gesperrt): einmal je Sitzung, nie mitten im Flug */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, btn = UI.h.btn;
  let el = null, art = '', voll = '';   // voll: '' | 'wartet' | 'gemeldet'
  const fliegt = function () { const S = SP.game.S; return !!S && !S.ended; };
  function zeigen(a, titel, text, knoepfe) {
    if (!el) { el = document.createElement('div'); el.id = 'speicher'; el.setAttribute('role', 'alertdialog'); document.body.appendChild(el); }
    art = a; el.innerHTML = '<div class="box"><h2>' + titel + '</h2><p>' + text + '</p>' + knoepfe + '</div>'; el.className = 'on';
  }
  function zu() { art = ''; if (el) { el.className = ''; el.innerHTML = ''; } }
  function fragen() {
    if (art === 'fremd') return;
    if (fliegt() && !SP.game.isPaused()) SP.game.setPaused(true);
    zeigen('fremd', 'Two tabs', 'The game was also played in another tab, and that progress is newer in storage. Only one of the two can stay.',
      btn('spFremd', '', 'Load the other progress', 'pri') + btn('spEigen', '', 'Keep the progress of this tab') + btn('spExport', '', 'Save this tab as a file'));
  }
  function laden() { SP.load(); SP.gespeichert = true; SP.emit('save'); }
  function nachholen() {
    if (voll !== 'wartet' || art || (fliegt() && !SP.game.isPaused())) return;
    voll = 'gemeldet';
    zeigen('voll', 'Not saved', 'This browser does not store your progress: its storage is full or blocked. Save it as a file before you close the page.', btn('spExport', '', 'Save as a file', 'pri') + btn('spZu', '', 'OK'));
  }
  SP.on('speicher', function (a) {
    if (a === 'fremd') { fragen(); return; }
    if (!voll) voll = 'wartet';
    nachholen();
  });
  window.addEventListener('storage', function (e) {
    if (e.key !== SP.META.saveKey || !SP.fremderStand(e.newValue)) return;
    if (fliegt() || SP.gespeichert === false || art === 'fremd') fragen(); else laden();
  });
  UI.speicherNeu = function () { zu(); voll = ''; };   // für den Selbsttest: neue Sitzung
  const show = UI.show; UI.show = function (v) { show(v); nachholen(); };
  Object.assign(UI.actions, {
    spFremd: function () {
      const o = UI.h.$('overlay'), flug = !!SP.game.S; SP.saveReadonly = true;   // der abgebrochene Flug rechnet nicht mehr ab
      try { if (flug) SP.game.stop(); } finally { SP.saveReadonly = false; }
      o.className = ''; o.innerHTML = ''; zu(); laden();
      if (flug) { document.body.classList.remove('testing'); UI.show('menu'); }
    },
    spEigen: function () { zu(); SP.eigenerStand(); SP.emit('save'); },
    spExport: function () { UI.actions['export'](); },
    spZu: zu
  });
})();
