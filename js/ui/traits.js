/* Eigenschaften der Waffen auf Kacheln und Blättern: ein Symbol je Eigenschaft, darunter ein bis drei Punkte für die Stärke
   (Streuung: die Zahl der Schüsse). Daten: js/data/traits.js, Auskunft: SP.traitsOf, SP.traitDiff (js/model/traits.js).
   Die Kachel zeigt höchstens drei, das Blatt alle, Namen und Sätze stehen unter „Details". */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, E = SP.EIGEN;
  function sym(id) { return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + E.liste[id].sym + '"/></svg>'; }
  function dots(n) { return '●●●'.slice(0, n); }
  function mark(id, s, n) { return id === 'streu' ? '×' + n : dots(s); }
  function chip(id, s, n) {
    const d = E.liste[id];
    return '<i class="eig" title="' + d.name + ': ' + d.text[s - 1] + '" aria-label="' + d.name + (id === 'streu' ? ', ' + n + ' Schüsse' : ', Stärke ' + s) + '" role="img">' + sym(id) + '<small' + (id === 'streu' ? ' class="zahl"' : '') + '>' + mark(id, s, n) + '</small></i>';
  }
  /* Symbole der Waffe k ("id:stufe…"); max = höchstens so viele (Kachel), sonst alle */
  UI.traits = function (k, max) {
    const p = SP.parseKey(k), t = SP.traitsOf(p.id, p.lvl);
    return SP.traitOrder(p.id, p.lvl).slice(0, max || 99).map(function (id) { return chip(id, t.v[id], t.n); }).join('');
  };
  /* Kachel: Zeichen der Rolle (Basiswaffen) und die Eigenschaften; Rohstoffe schießen nicht und haben keine */
  H.traitTag = function (k) {
    const id = SP.parseKey(k).id;
    return H.artTag(id) + (SP.MODULES[id].art === 'roh' ? '' : '<span class="t-eig">' + UI.traits(k, E.kachel) + '</span>');
  };
  /* Namen und Sätze, für „Details" */
  H.traitList = function (k) {
    const p = SP.parseKey(k), t = SP.traitsOf(p.id, p.lvl), ids = SP.traitOrder(p.id, p.lvl);
    return ids.length ? '<ul class="eig-l d-only">' + ids.map(function (id) { return '<li>' + sym(id) + '<span><b>' + E.liste[id].name + '</b> ' + (id === 'streu' ? t.n + ' Schüsse je Salve' : dots(t.v[id]) + ' ' + E.liste[id].text[t.v[id] - 1]) + '</span></li>'; }).join('') + '</ul>' : '';
  };
  /* Was die Waffe key gegenüber ihren Zutaten dazubekommen hat: „+ Durchschlag ●●", „3 → 5 Schüsse" */
  H.traitNews = function (from, key) {
    const d = SP.traitDiff(from, key), n = d.schuesse, out = [];
    if (n[1] > n[0]) out.push('<span class="eig-n">' + sym('streu') + n[0] + ' → <b>' + n[1] + ' Schüsse</b></span>');
    d.forEach(function (x) { if (x.id !== 'streu') out.push('<span class="eig-n">' + sym(x.id) + '<b>+ ' + E.liste[x.id].name + '</b> ' + dots(x.zu) + '</span>'); });
    return out.length ? '<div class="eig-ns">' + out.join('') + '</div>' : '';
  };
})();
