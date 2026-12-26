/* „Passend drosseln": ein Tipp stellt alle Waffen so, dass Dauerfeuer durchhält (SP.drosselVorschlag, js/model/stats.js), dazu
   „Rückgängig". Der Knopf steht im Blatt der Schiffswerte (Tipp auf die Hitzemarke) und im einmaligen Hinweis auf die
   stärkere Hitze der Feuerrate, den Werkstatt und Zwischenstation zeigen (Merker heiz im Spielstand). */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, X = UI.hitze = {};
  let ort = '';   // Ansicht, in der der Hinweis gerade steht; '' = keiner

  function sekunden() { const st = SP.shipStats(SP.save.ship); return SP.heatInfo(SP.shipLoadout(st), st).secs; }
  function stromLeer() { const st = SP.shipStats(SP.save.ship); return SP.kampfStrom(st, SP.shipLoadout(st)).leerNach; }   // Sekunden, bis der Speicher im Bosskampf leer ist
  function vorschlag() { return SP.drosselVorschlag(null, SP.ENERGY.kampf); }
  function sek(s) { return Math.max(1, Math.round(s)) + ' s'; }
  /* Knopf samt Satz; leer, wenn nichts zu tun ist */
  X.knopf = function () {
    const jetzt = sekunden();
    const zeile = function (cls, satz, knopf, klein) { return '<div class="btns heiz"><p class="' + cls + '">' + satz + '</p>' + knopf + '</div>' + (klein ? '<p class="dim small heiz-k">' + klein + '</p>' : ''); };
    if (SP.undoKind() === 'drossel') {
      return zeile(jetzt === Infinity ? 'ok' : 'warn', jetzt === Infinity ? '✓ Throttled, sustained fire holds.' : 'Throttled, hot after ' + sek(jetzt) + '.', H.btn('drosselUndo', '', 'Undo'), jetzt === Infinity ? '' : 'Only coolers can do more.');
    }
    if (jetzt === Infinity && stromLeer() === Infinity) return '';
    const v = vorschlag();
    if (jetzt === Infinity) return v.grund === 'strom' && v.aendert && v.strom ? zeile('warn', 'Not enough power for a boss fight.', H.btn('drosselAlle', '', 'Throttle to fit', 'pri'), 'Cooling needs more than the generator supplies. Firing slower saves power.') : zeile('warn', 'Not enough power for a boss fight.', '', 'Throttling is not enough here. Fit an energy generator, use smaller weapon coolers or switch a weapon off in flight.');
    return zeile('warn', v.haelt || !v.aendert ? 'Too hot for sustained fire.' : 'Too hot.', v.aendert ? H.btn('drosselAlle', '', v.haelt ? 'Throttle to fit' : 'Throttle as far as possible', 'pri') : '', v.haelt ? (v.grund === 'strom' ? 'Power is short too: firing slower spares cooling and generator.' : '') : v.aendert ? 'Not quite enough: hot after ' + sek(v.secs) + '. Coolers help.' : 'Already fully throttled. Coolers help.');
  };
  /* Einmal nach der Umstellung: warnt das Schiff beim ersten Öffnen rot, erscheint der Hinweis. Er geht mit ✕ oder beim Verlassen der Ansicht. */
  X.hinweis = function () {
    const s = SP.save, hier = UI.view();
    if (ort && ort !== hier) ort = '';
    if (!s.heiz) {
      s.heiz = 1; SP.persist();
      if (SP.heatStufe(sekunden()) > 1 && vorschlag().aendert) ort = hier;
    }
    return ort ? '<h3>High fire rate now builds more heat</h3>' + X.knopf() : '';
  };
  const ZU = '<button class="x" data-act="heizZu" aria-label="Close">✕</button>';
  X.blatt = function () { const h = X.hinweis(); return h && '<div class="card detail werte heiz" id="ws-detail" style="--tint:var(--c-heat)">' + ZU + h + '</div>'; };   // Werkstatt: an der Stelle des Detailblatts
  X.karte = function () { const h = X.hinweis(); return h && '<div class="card st-heiz">' + ZU + h + '</div>'; };                                                              // Zwischenstation
  Object.assign(A, {
    drosselAlle: function () { if (SP.act.drosseln(vorschlag().raten).ok) SP.audio.play('remove'); },
    drosselUndo: function () { if (SP.act.undo().ok) SP.audio.play('install'); },
    heizZu: function () { ort = ''; UI.render(); }
  });
})();
