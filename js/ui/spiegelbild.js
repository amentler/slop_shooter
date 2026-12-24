/* „Spiegelbild (Probe)“: Einsatz mit dem eigenen Schiff, wie es in der Werkstatt steht. Start, Ergebnisfenster, Urteil und Bericht sind die der Szenarien;
   hier kommen das Missionsblatt „Dein Gegner“ und der Weg in die Werkstatt und zurück dazu, je ein Tipp. Nach szenarien.js und einsatz.js laden. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, P = SP.pruefstand, Z = SP.szenario, $ = H.$, btn = H.btn, esc = H.esc, E = SP.PROBEN.filter(function (s) { return s.id === 'spiegelbild'; })[0];
  let auf = false, probe = false;   // Rückweg in der Werkstatt zeigen
  const knopf = document.createElement('button');
  knopf.className = 'btn pri sb-zurueck'; knopf.id = 'sb-zurueck'; knopf.dataset.act = 'sbStart'; knopf.textContent = 'Spiegelbild ▸'; knopf.hidden = true;
  document.querySelector('#scr-panel header').after(knopf);
  const eigen = function () { const q = Z.jetzt(); return !!(Z.an() && q && q.s === E); };

  const liste = UI.views.szenarien, nach = liste.after;
  UI.views.szenarien = function () {
    const h = liste(), c = h && P.meins(); if (!h) return h;
    const w = c.waffen.filter(function (k, i) { return k && P.platz(c, i); }), u = Z.urteil(E.id);
    return h.replace('<!--schleichflug-->', '<!--schleichflug--><div class="sz-s sb' + (auf ? ' on' : '') + '"><button class="sz-z" data-act="sbOffen" aria-expanded="' + auf + '"><span><b>Spiegelbild</b><small>mit deinem Schiff aus der Werkstatt</small></span>' + (u ? '<i class="' + u + '">' + Z.URTEILE[u].split(' ').pop() + '</i>' : '') + '</button>' + (auf ? '<div class="sz-b"><p>' + esc(E.karte.desc) + '</p><div class="sb-g"><canvas width="184" height="184" data-sb="' + c.schiff + '"></canvas><div><b>Dein Gegner</b><div class="sb-w">' +
      w.map(function (k) { return '<span><canvas width="96" height="96" data-ezw="' + k + '"></canvas>' + esc(SP.MODULES[SP.parseKey(k).id].name) + '</span>'; }).join('') + '</div></div></div>' +
      '<div class="sz-k">' + btn('sbStart', '', 'Starten', 'pri') + btn('sbWerkstatt', '', 'Umrüsten') + '</div></div>' : '') + '</div>');
  };
  UI.views.szenarien.after = function (root) {
    if (nach) nach(root);
    document.querySelectorAll('canvas[data-sb]').forEach(function (c) { SP.gfx.spiegelGlas(c.getContext('2d'), c.dataset.sb, 92, 92, 2); });
  };
  A.sbOffen = function () { auf = !auf; UI.render(); };
  A.sbStart = function () { if (SP.game.S) SP.game.stop(); probe = true; knopf.hidden = true; if (P.betreten()) A.szStart(E.id + '|mission'); };
  A.sbWerkstatt = function () { probe = true; UI.show('werkstatt'); };
  function werkstatt() { const q = eigen() && $('overlay').querySelector('[data-act="quit"]'); if (q) q.insertAdjacentHTML('beforebegin', btn('sbWerkstatt', '', 'Umrüsten')); }
  const pause = UI.onPause, ende = UI.onMissionEnd, zeig = UI.show;
  UI.onPause = function (v) { pause(v); if (v) werkstatt(); };
  UI.onMissionEnd = function (r) { ende(r); werkstatt(); };
  UI.show = function (v) { if (v !== 'werkstatt') probe = false; zeig(v); knopf.hidden = !(probe && v === 'werkstatt'); };
})();
