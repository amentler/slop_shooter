/* Sondereinsätze im Block „Proben“ unter den Szenarien (js/ui/szenarien.js, danach laden); der Schleichflug hängt sich an derselben Stelle ein (js/ui/schleichflug.js): Flugzeug und Waffen ansehen, dann starten.
   Start, Ergebnisfenster und Urteil sind die der Szenarien. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, Z = SP.szenario, btn = H.btn, esc = H.esc;
  let offen = null;
  function blatt(e) {
    return '<div class="sz-b ez-b"><canvas class="ez-f" width="240" height="200" data-ez="' + e.schiff + '"></canvas><p><b>' + esc(e.flugzeug.name) + '</b> · ' + esc(e.flugzeug.role) + '<br>' + esc(e.satz) + '</p>' +
      '<div class="ez-w">' + e.waffen.map(function (k) { return '<span><canvas width="96" height="96" data-ezw="' + k + '"></canvas>' + esc(SP.MODULES[SP.parseKey(k).id].name) + '</span>'; }).join('') + '</div>' +
      '<div class="sz-k">' + btn('szStart', e.id + '|mission', 'Starten', 'pri') + btn('szStart', e.id + '|boss', 'Nur der Boss') + '</div></div>';
  }
  const liste = UI.views.szenarien, nach = liste.after, KURZ = { leicht: 'leicht', richtig: 'richtig', schwer: 'schwer' };
  UI.views.szenarien = function () {
    const h = liste(); if (!h) return h;
    const proben = '<div class="sz ez"><h3>Proben</h3><!--schleichflug--><p class="dim">Sondereinsätze: festes Flugzeug, feste Waffen, eine eigene Etappe mit Boss.</p>' + SP.EINSAETZE.map(function (e) {
      const an = offen === e.id, u = Z.urteil(e.id);
      return '<div class="sz-s' + (an ? ' on' : '') + '"><button class="sz-z" data-act="ezOffen" data-arg="' + e.id + '" aria-expanded="' + an + '"><span><b>' + esc(e.name) + '</b><small>' + esc(e.flugzeug.name) + ' · ' + e.waffen.length + ' Waffen</small></span>' + (u ? '<i class="' + u + '">' + KURZ[u] + '</i>' : '') + '</button>' + (an ? blatt(e) : '') + '</div>';
    }).join('') + '</div>';
    return h.replace('<!--proben-->', function () { return proben; });
  };
  UI.views.szenarien.after = function (root) {
    if (nach) nach(root);
    document.querySelectorAll('canvas[data-ez]').forEach(function (c) { SP.drawShip(c.getContext('2d'), c.dataset.ez, 120, 100, 4.2, 0.03); });
    document.querySelectorAll('canvas[data-ezw]').forEach(function (c) { SP.drawWeaponIcon(c.getContext('2d'), c.dataset.ezw, 96); });
  };
  UI.actions.ezOffen = function (id) { offen = offen === id ? null : id; UI.render(); };
})();
