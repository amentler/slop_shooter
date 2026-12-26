/* Schleichflug, eine der Proben in der Liste der Szenarien: fliegt SP.SCHLEICH mit dem eigenen Schiff, wie es in der Werkstatt steht. Das Umrüsten ist das
   Rätsel, darum führt ein Tipp in die Werkstatt und von dort einer zurück in den Flug. Der Flug lässt den Spielstand unberührt: Geflogen wird
   mit einer Kopie im Wegwerf-Stand des Prüfstands (P.eigen), in der Werkstatt gilt wieder der echte, Umrüsten dort wird gespeichert. Verraten wird nichts. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, G = SP.game, P = SP.pruefstand, $ = H.$, btn = H.btn, num = H.num;
  let an = false, probe = false;   // an: gerade im Schleichflug · probe: Rückweg in der Werkstatt zeigen
  const knopf = document.createElement('button');
  knopf.className = 'btn pri sf-zurueck'; knopf.id = 'sf-zurueck'; knopf.dataset.act = 'sfStart'; knopf.textContent = 'Stealth Flight ▸'; knopf.hidden = true;
  document.querySelector('#scr-panel header').after(knopf);

  /* Vorspann überspringen: kurz ins Feld tippen oder Leertaste, Eingabe. Wer schon den Finger zum Steuern auflegt und zieht, überspringt nichts. */
  let tipp = null; const feld = $('cv');
  feld.addEventListener('pointerdown', function (e) { tipp = { x: e.clientX, y: e.clientY, t: e.timeStamp }; });
  feld.addEventListener('pointerup', function (e) { const q = tipp; tipp = null; if (q && e.timeStamp - q.t < 350 && Math.abs(e.clientX - q.x) + Math.abs(e.clientY - q.y) < 12) G.schleichTipp(); });
  window.addEventListener('keydown', function (e) { if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat && G.schleichTipp()) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);

  const sz = UI.views.szenarien, nach = sz.after;   // erste der Proben (js/ui/einsatz.js)
  UI.views.szenarien = function () { return sz().replace('<!--schleichflug-->', '<div class="sz-s"><button class="sz-z" data-act="sfStart"><span><b>Stealth Flight</b><small>with your ship from the workshop</small></span><i class="los">Start ▸</i></button></div>'); };
  UI.views.szenarien.after = nach;

  A.sfStart = function () {
    if (G.S) G.stop();
    if (!P.betreten() || !P.eigen()) return;   // frische Kopie: nichts aus dem letzten Flug bleibt
    an = probe = true; G.sonder = SP.SCHLEICH; A.start(SP.SCHLEICH.idx);
  };
  A.sfWerkstatt = function () { G.stop(); UI.show('werkstatt'); };
  const retry = A.retry, quit = A.quit, pause = UI.onPause, ende = UI.onMissionEnd, zeig = UI.show;
  A.retry = function () { if (an) A.sfStart(); else retry(); };
  A.quit = function () { if (an) { G.stop(); UI.show('szenarien'); } else quit(); };
  /* Bericht zum Kopieren wie nach den Szenarien; gespeichert wird er nirgends (js/game/bericht.js) */
  const blatt = function () { return G.S && SP.flugblatt.ausFlug(G.S.letzter); };
  A.sfKopie = function (x, el) { const D = blatt(); if (D) UI.flugblatt.kopiere(SP.flugblatt.text(D), el); };
  A.sfTeilen = function () { const D = blatt(); if (D) UI.flugblatt.teilen(SP.flugblatt.text(D)); };
  UI.onPause = function (v) {
    pause(v); const q = v && an && $('overlay').querySelector('[data-act="quit"]'); if (!q) return;
    q.textContent = 'Back to the trials'; q.insertAdjacentHTML('beforebegin', btn('sfWerkstatt', '', 'Workshop'));
  };
  UI.onMissionEnd = function (r) {
    if (!an) { ende(r); return; }
    const S = G.S, o = $('overlay'); if (!r.win) G.schleichFehl(G.schleichFehl() + 1);
    o.className = 'on';
    o.innerHTML = '<div class="box ' + (r.win ? 'win' : 'lose') + ' sf-e"><h2>' + (r.win ? 'Made it through' : 'Ship destroyed') + '</h2><p class="bericht">' + SP.SCHLEICH.name + ' · Trial<br>Time: ' + num(S.t) + ' s<br>Found on the way: ' + H.cr(r.earned, true) + '</p>' +
      (blatt() ? UI.flugblatt.knoepfe('sfKopie', 'sfTeilen') : '') + '<p class="dim">Credits and finds don\'t count here. Changes you make in the workshop stay.</p>' + btn('retry', '', 'Once more', r.win ? '' : 'pri') + btn('sfWerkstatt', '', 'Workshop') + btn('quit', '', 'To the list', r.win ? 'pri' : '') + '</div>';
  };
  UI.show = function (v) {
    const war = an; an = false; if (v !== 'werkstatt') probe = false;
    if (war && G.S) G.stop();
    zeig(v); knopf.hidden = !(probe && v === 'werkstatt');
    if (war && P.an()) { P.zurueck(); UI.render(); }   // die eigene Zusammenstellung statt der Kopie
  };
})();
