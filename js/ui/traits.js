/* Eigenschaften der Waffen auf Kacheln und Blättern: ein Symbol je Eigenschaft, darunter ein bis drei Punkte für die Stärke. Daten: js/data/traits.js, Auskunft: SP.traitsOf, SP.traitDiff (js/model/traits.js).
   Die Kachel zeigt höchstens drei, das Blatt alle, Namen und Sätze stehen unter „Details". */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, E = SP.EIGEN;
  function sym(id) { return '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="' + E.liste[id].sym + '"/></svg>'; }
  function dots(n) { return '●●●'.slice(0, n); }
  function chip(id, s) {
    const d = E.liste[id];
    return '<i class="eig" title="' + d.name + ': ' + d.text[s - 1] + '" aria-label="' + d.name + ', strength ' + s + '" role="img">' + sym(id) + '<small>' + dots(s) + '</small></i>';
  }
  /* Symbole der Waffe k ("id:stufe…"); max = höchstens so viele (Kachel), sonst alle */
  UI.traits = function (k, max) {
    const p = SP.parseKey(k), t = SP.traitsOf(p.id, p.stell);
    return SP.traitOrder(p.id, p.stell).slice(0, max || 99).map(function (id) { return chip(id, t.v[id]); }).join('');
  };
  /* Kachel: Zeichen der Rolle (Bausteine) und die Eigenschaften; lose Elemente und Zusätze schießen nicht und haben keine */
  H.traitTag = function (k) {
    const id = SP.parseKey(k).id;
    return H.artTag(id) + (!SP.istWaffe(id) ? '' : '<span class="t-eig">' + UI.traits(k, E.kachel) + '</span>');
  };
  /* Waffenblatt: eine Zeile, mehr als sechs Eigenschaften enden auf „+3". Antippen legt alle mit Namen und Satz über das Blatt, noch ein Tipp schließt. */
  const ZEILE = 6;
  H.traitRow = function (k) {
    const p = SP.parseKey(k), n = SP.traitOrder(p.id, p.stell).length, art = H.artRow(k), platz = art ? ZEILE - 2 : ZEILE, m = n > platz ? platz - 1 : n;
    return n ? '<button class="w-eig" data-act="eigAlle" aria-label="' + (n > 1 ? 'All ' + n + ' traits' : 'Trait') + ': explain">' + art + UI.traits(k, m) + (n > m ? '<i class="eig mehr">+' + (n - m) + '</i>' : '') + '</button>' : '<span class="w-eig">' + art + '</span>';
  };
  H.traitAll = function (k) {
    return '<div class="eig-alle" data-act="eigAlle"><b>Traits</b>' + H.traitList(k, true) + H.stoffListe(k) + H.wildListe(k) + '<p class="dim">' + SP.MODULES[SP.parseKey(k).id].desc + '</p></div>';
  };
  UI.actions.eigAlle = function (x, el) { el.closest('.detail').classList.toggle('eig-auf'); };
  /* Namen und Sätze, für „Details" */
  H.traitList = function (k, offen) {
    const p = SP.parseKey(k), t = SP.traitsOf(p.id, p.stell), ids = SP.traitOrder(p.id, p.stell);
    return ids.length ? '<ul class="eig-l' + (offen ? '' : ' d-only') + '">' + ids.map(function (id) { return '<li>' + sym(id) + '<span><b>' + E.liste[id].name + '</b> ' + dots(t.v[id]) + ' ' + E.liste[id].text[t.v[id] - 1] + '</span></li>'; }).join('') + '</ul>' : '';
  };
  /* Was das Aufwerten außer Schaden bringt: „Nächste Stufe: +1 Sprung · +8 %  Reichweite" */
  H.gewinn = function (k) {
    const g = SP.levelGain(k);
    return g.length ? '<p class="dim small gewinn">Next level: ' + g.map(function (x) { return '<b class="ok">' + x[1] + ' ' + x[0] + '</b>'; }).join(' · ') + '</p>' : '';
  };
  /* Vorfreude: was ab Stufe 7 dazukommt. Eine Zeile aus Stichworten, die auch bei 360 px ganz passt; die Sätze dazu stehen unter Details. */
  H.wild = function (k) {
    const l = SP.wildText(k, true), lvl = SP.parseKey(k).stell, Q = SP.WILD;
    if (!l.length) return '';
    return '<p class="dim small gewinn wild"><b>' + (lvl < Q.ab ? 'From level ' + Q.ab : lvl < Q.voll ? 'Since level ' + Q.ab : 'Fully unleashed') + ':</b> ' + (l.length > 3 ? l.slice(0, 2).concat('+' + (l.length - 2)) : l).join(' · ') + '</p>';
  };
  /* Was die Stoffe der Waffe im Feld zurücklassen: ein Satz je Stoff */
  const STOFFNAME = { flamme: 'Fire', eis: 'Ice', blitz: 'Electro', licht: 'Light' };
  H.stoffListe = function (k) { const l = SP.buildWeapon(k).stoff || []; return l.length ? '<p class="small">' + l.map(function (s) { return '<b>' + STOFFNAME[s] + '</b> ' + SP.STOFF.text[s]; }).join('<br>') + '</p>' : ''; };
  H.wildListe = function (k) { const l = SP.wildText(k); return l.length ? '<p class="small"><b>From level ' + SP.WILD.ab + ', stronger up to level ' + SP.WILD.voll + ':</b> ' + l.join(' · ') + '</p>' : ''; };
  /* Was die Waffe key gegenüber ihren Zutaten dazubekommen hat: „+ Durchschlag ●●", „+ mehr Schüsse" */
  H.traitNews = function (from, key) {
    const d = SP.traitDiff(from, key), n = d.schuesse, out = [];
    if (n[1] > n[0]) out.push('<span class="eig-n">' + sym('streu') + '<b>+ more shots</b></span>');
    d.forEach(function (x) { if (x.id !== 'streu') out.push('<span class="eig-n">' + sym(x.id) + '<b>+ ' + E.liste[x.id].name + '</b> ' + dots(x.zu) + '</span>'); });
    return out.length ? '<div class="eig-ns">' + out.join('') + '</div>' : '';
  };
})();
