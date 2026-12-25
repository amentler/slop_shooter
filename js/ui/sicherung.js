/* Sicherung vor der Umstellung der Kampagne auf der Spielstandseite: nur sichtbar, wenn es eine gibt (js/model/kampagne.js). Zurückholen tauscht:
   Der jetzige Stand wird dabei selbst zur letzten Sicherung und lässt sich ebenso zurückholen. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, btn = H.btn, seite = UI.views.spielstand, nach = seite.after;
  const TEXT = { erste: ['Before the campaign update', 'Your save as it was before the campaign changed.'], letzte: ['Latest backup', 'The save that was replaced last.'] };
  const GRUND = { none: 'This backup is gone.', voll: 'Not enough storage to keep your current save. Export it first, then import the backup text.', kaputt: 'This backup cannot be read. Nothing was changed.', fest: 'Saving is off right now. Nothing was changed.' };
  UI.views.spielstand = function () {
    const S = SP.kampagneSicherung(), l = Object.keys(TEXT).filter(function (k) { return S[k] !== null; });
    return seite() + (!l.length ? '' : '<div class="card" id="save-backup"><h3>Backups</h3>' + l.map(function (k) {
      return '<p><b>' + TEXT[k][0] + '</b><br>' + TEXT[k][1] + '</p><div class="btns">' + btn('backupBack', k, 'Restore') + btn('backupText', k, 'Show text') + '</div>';
    }).join('') + '<p class="dim">Restoring swaps: your current save becomes the latest backup.</p></div>');
  };
  UI.views.spielstand.after = nach;
  A.backupText = function (k) { const t = H.$('save-text'), b = SP.kampagneSicherung()[k]; if (b === null) return; t.value = b; t.scrollIntoView({ block: 'center' }); t.select(); UI.toast('Backup text is in the text field'); };
  A.backupBack = function (k, el) {
    if (!el.dataset.sure) { el.dataset.sure = '1'; el.classList.add('danger'); el.textContent = 'Replace current save? Tap again'; return; }
    const r = SP.kampagneZurueck(k);
    UI.toast(r.ok ? 'Backup restored' : GRUND[r.why]); UI.render();
  };
})();
