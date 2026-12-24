/* „Passend drosseln": ein Tipp stellt alle Waffen so, dass Dauerfeuer durchhält (SP.drosselVorschlag, js/model/stats.js), dazu
   „Rückgängig". Der Knopf steht im Blatt der Schiffswerte (Tipp auf die Hitzemarke) und im einmaligen Hinweis auf die
   stärkere Hitze der Feuerrate, den Werkstatt und Zwischenstation zeigen (Merker heiz im Spielstand). */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, X = UI.hitze = {};
  let ort = '';   // Ansicht, in der der Hinweis gerade steht; '' = keiner

  function sekunden() { const st = SP.shipStats(SP.save.ship); return SP.heatInfo(SP.shipLoadout(st), st).secs; }
  function sek(s) { return Math.max(1, Math.round(s)) + ' s'; }
  /* Knopf samt Satz; leer, wenn nichts zu tun ist */
  X.knopf = function () {
    const jetzt = sekunden();
    const zeile = function (cls, satz, knopf, klein) { return '<div class="btns heiz"><p class="' + cls + '">' + satz + '</p>' + knopf + '</div>' + (klein ? '<p class="dim small heiz-k">' + klein + '</p>' : ''); };
    if (SP.undoKind() === 'drossel') {
      return zeile(jetzt === Infinity ? 'ok' : 'warn', jetzt === Infinity ? '✓ Gedrosselt, Dauerfeuer hält durch.' : 'Gedrosselt, heiß nach ' + sek(jetzt) + '.', H.btn('drosselUndo', '', 'Rückgängig'), jetzt === Infinity ? '' : 'Mehr schaffen nur Kühler.');
    }
    if (jetzt === Infinity) return '';
    const v = SP.drosselVorschlag();
    return zeile('warn', v.haelt || !v.aendert ? 'Zu heiß für Dauerfeuer.' : 'Zu heiß.', v.aendert ? H.btn('drosselAlle', '', v.haelt ? 'Passend drosseln' : 'So weit wie möglich drosseln', 'pri') : '', v.haelt ? '' : v.aendert ? 'Reicht nicht ganz: dann heiß nach ' + sek(v.secs) + '. Kühler helfen.' : 'Schon ganz gedrosselt. Kühler helfen.');
  };
  /* Einmal nach der Umstellung: warnt das Schiff beim ersten Öffnen rot, erscheint der Hinweis. Er geht mit ✕ oder beim Verlassen der Ansicht. */
  X.hinweis = function () {
    const s = SP.save, hier = UI.view();
    if (ort && ort !== hier) ort = '';
    if (!s.heiz) {
      s.heiz = 1; SP.persist();
      if (SP.heatStufe(sekunden()) > 1 && SP.drosselVorschlag().aendert) ort = hier;
    }
    return ort ? '<h3>Hohe Feuerrate heizt jetzt stärker</h3>' + X.knopf() : '';
  };
  const ZU = '<button class="x" data-act="heizZu" aria-label="Schließen">✕</button>';
  X.blatt = function () { const h = X.hinweis(); return h && '<div class="card detail werte heiz" id="ws-detail" style="--tint:var(--c-heat)">' + ZU + h + '</div>'; };   // Werkstatt: an der Stelle des Detailblatts
  X.karte = function () { const h = X.hinweis(); return h && '<div class="card st-heiz">' + ZU + h + '</div>'; };                                                              // Zwischenstation
  Object.assign(A, {
    drosselAlle: function () { if (SP.act.drosseln(SP.drosselVorschlag().raten).ok) SP.audio.play('remove'); },
    drosselUndo: function () { if (SP.act.undo().ok) SP.audio.play('install'); },
    heizZu: function () { ort = ''; UI.render(); }
  });
})();
