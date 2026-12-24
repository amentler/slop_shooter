/* „Schleichflug (Probe)“ im Prüfstand: fliegt SP.SCHLEICH mit dem eigenen Schiff, wie es in der Werkstatt steht. Das Umrüsten ist das
   Rätsel, darum führt ein Tipp in die Werkstatt und von dort einer zurück in den Flug. Der Spielstand bleibt unberührt: Geflogen wird
   mit einer Kopie im Wegwerf-Stand des Prüfstands (P.eigen), in der Werkstatt gilt wieder der echte. Verraten wird nichts. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, G = SP.game, P = SP.pruefstand, $ = H.$, btn = H.btn, num = H.num;
  let an = false, probe = false;   // an: gerade im Schleichflug · probe: Rückweg in der Werkstatt zeigen
  const knopf = document.createElement('button');
  knopf.className = 'btn pri sf-zurueck'; knopf.id = 'sf-zurueck'; knopf.dataset.act = 'sfStart'; knopf.textContent = 'Schleichflug ▸'; knopf.hidden = true;
  document.querySelector('#scr-panel header').after(knopf);

  const ps = UI.views.pruefstand, nach = ps.after;
  UI.views.pruefstand = function () { const h = ps(); return h && '<div class="sz-f">' + btn('sfStart', '', 'Schleichflug (Probe) ▸') + '</div>' + h; };
  UI.views.pruefstand.after = nach;
  const sz = UI.views.szenarien;
  UI.views.szenarien = function () { const h = sz(); return h && h.replace('<h4>', '<div class="sz-f">' + btn('sfStart', '', 'Schleichflug (Probe) · mit deinem Schiff ▸') + '</div><h4>'); };

  A.sfStart = function () {
    if (G.S) G.stop();
    if (!P.betreten() || !P.eigen()) return;   // frische Kopie: nichts aus dem letzten Flug bleibt
    an = probe = true; G.sonder = SP.SCHLEICH; A.start(SP.SCHLEICH.idx);
  };
  A.sfWerkstatt = function () { G.stop(); UI.show('werkstatt'); };
  const retry = A.retry, quit = A.quit, pause = UI.onPause, ende = UI.onMissionEnd, zeig = UI.show;
  A.retry = function () { if (an) A.sfStart(); else retry(); };
  A.quit = function () { if (an) { G.stop(); UI.show('pruefstand'); } else quit(); };
  UI.onPause = function (v) {
    pause(v); const q = v && an && $('overlay').querySelector('[data-act="quit"]'); if (!q) return;
    q.textContent = 'Zum Prüfstand'; q.insertAdjacentHTML('beforebegin', btn('sfWerkstatt', '', 'Werkstatt'));
  };
  UI.onMissionEnd = function (r) {
    if (!an) { ende(r); return; }
    const S = G.S, o = $('overlay'); if (!r.win) G.schleichFehl(G.schleichFehl() + 1);
    o.className = 'on';
    o.innerHTML = '<div class="box ' + (r.win ? 'win' : 'lose') + ' sf-e"><h2>' + (r.win ? 'Hindurch' : 'Schiff zerstört') + '</h2><p class="bericht">' + SP.SCHLEICH.name + ' · Probe<br>Zeit: ' + num(S.t) + ' s<br>Unterwegs gefunden: ' + H.cr(r.earned, true) + '</p>' +
      '<p class="dim">Dein Spielstand bleibt, wie er war.</p>' + btn('retry', '', 'Noch einmal', r.win ? '' : 'pri') + btn('sfWerkstatt', '', 'Werkstatt') + btn('quit', '', 'Zum Prüfstand', r.win ? 'pri' : '') + '</div>';
  };
  UI.show = function (v) {
    const war = an; an = false; if (v !== 'werkstatt') probe = false;
    if (war && G.S) G.stop();
    zeig(v); knopf.hidden = !(probe && v === 'werkstatt');
    if (war && P.an()) { P.zurueck(); UI.render(); }   // die eigene Zusammenstellung statt der Kopie
  };
})();
