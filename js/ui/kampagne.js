/* Kampagne: alle Missionen als Tafeln auf einer Seite, dazu das Blatt der gewählten Mission mit dem Startknopf. Gewählt ist beim
   Öffnen der laufende Einsatz, sonst die nächste offene Mission: ein Tipp auf „Start" genügt. Nichts rollt, auch nicht am Handy mit
   Browserleiste (css/kampagne.css, Selbsttest js/tests/kampagne.js). */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, btn = H.btn, cr = H.cr, esc = H.esc;
  let wahl = -1;   // gewählte Mission, −1 = die Vorgabe; ab SP.LEVELS.length ein Zusatzeinsatz auf der zweiten Tafel

  /* ---------- Bilder der Welten: je ein Motiv im Feld 120 × 70, Farben der Welt als --a (Fläche) und --b (Licht) ---------- */
  const BILD = {
    truemmer: '<circle class="a" cx="82" cy="30" r="19"/><ellipse class="l" cx="82" cy="30" rx="36" ry="8" transform="rotate(-18 82 30)"/><path class="b" d="M22 20l7 4-3 7-8-3zM40 44l5 2-2 6-6-2zM16 48l4 1-1 5-5-1z"/>',
    nebel: '<path class="a" d="M10 30a13 13 0 0 1 22-8 17 17 0 0 1 32-2 14 14 0 0 1 24 6 11 11 0 0 1 14 14H12a7 7 0 0 1-2-10z"/><path class="b" d="M66 32L54 50h9l-6 17 18-22h-9l7-13z"/>',
    zitadelle: '<path class="a" d="M8 70V44h12V30h9v14h10V20l9-9 9 9v24h10V28h9v16h12V36h9v34z"/><path class="b" d="M45 30h5v7h-5zM22 48h4v6h-4zM68 48h4v6h-4zM45 52h6v18h-6z"/>',
    guertel: '<path class="a" d="M62 8a25 25 0 0 0-16 43l12-12-6-9 11-7z"/><path class="a" d="M70 9a25 25 0 0 1-15 48l12-15-6-8 12-9z"/><path class="b" d="M66 10l-9 14 5 9-9 9 5 12" fill="none"/><path class="b" d="M18 18l6 2-1 6-7-1zM100 46l7 2-2 7-7-2zM24 52l5 1-2 5-4-1z"/>',
    traeger: '<path class="l" d="M8 70C8 26 34 8 60 8s52 18 52 62M24 70c0-32 16-46 36-46s36 14 36 46M40 70c0-20 8-30 20-30s20 10 20 30"/><circle class="b" cx="60" cy="58" r="7"/>',
    schlund: '<ellipse class="a" cx="60" cy="34" rx="50" ry="11" transform="rotate(-14 60 34)"/><circle class="b" cx="60" cy="34" r="19"/><circle cx="60" cy="34" r="16.5" fill="#000"/><path class="l" d="M12 45c20 6 66-4 96-23"/>',
    spiegelmeer: '<path class="l" d="M6 26c18-16 30 8 50-6s34-10 58-2M14 36c22-12 40 6 60-4s22-6 34-2"/><path class="a" d="M0 50h120v20H0z"/><path class="b" d="M30 50l8-16 7 16zM62 50l5-10 6 10zM84 50l9-20 8 20z"/>',
    zwielicht: '<circle class="a" cx="60" cy="35" r="25"/><path class="b" d="M60 10a25 25 0 0 1 0 50c9-13 9-37 0-50z"/><path class="l" d="M12 14l16 8M8 35h18M12 56l16-8"/>',
    treibjagd: '<circle class="b" cx="60" cy="20" r="10"/><path class="a" d="M0 0h22l10 18-8 14 14 14-6 24H0zM120 0H98L86 20l10 12-16 16 8 22h32z"/>',
    herzwerk: '<path class="a" d="M55 6h10l2 8 8 3 7-5 7 7-5 7 3 8 8 2v10l-8 2-3 8 5 7-7 7-7-5-8 3-2 8H55l-2-8-8-3-7 5-7-7 5-7-3-8-8-2V36l8-2 3-8-5-7 7-7 7 5 8-3z" transform="translate(6 -4) scale(.9)"/><circle class="b" cx="60" cy="33" r="9"/>'
  };
  Object.assign(BILD, {
    schleich: '<path class="a" d="M4 44c18-26 46-34 74-26 14 4 26 10 38 8-6 14-20 24-40 28-26 6-52 2-72-10z"/><circle class="b" cx="88" cy="30" r="3"/><path class="l" d="M26 40c14-10 30-14 46-11"/>',
    'ez-morgenstern': '<path class="l" d="M6 35h50M64 35h50M60 4v24M60 42v24"/><circle class="l" cx="60" cy="35" r="17"/><path class="a" d="M60 20l6 11 13 4-13 4-6 11-6-11-13-4 13-4z"/><circle class="b" cx="60" cy="35" r="4"/>',
    kernschmelze: '<path class="a" d="M0 0h34l8 14v42l-8 14H0zM120 0H86l-8 14v42l8 14h34z"/><path class="l" d="M42 20h36M42 50h36"/><circle class="b" cx="60" cy="35" r="10"/>',
    spiegelbild: '<path class="l" d="M6 35h108"/><path class="b" d="M60 6l12 22-12-5-12 5z"/><path class="a" d="M60 64l12-22-12 5-12-5z"/>',
    echo: '<path class="a" d="M30 60l9-19 9 19-9-4z"/><path class="a" d="M51 48l9-19 9 19-9-4z"/><path class="b" d="M72 36l9-19 9 19-9-4z"/><path class="l" d="M39 36c4-10 10-17 20-22M60 24c4-7 9-11 16-14"/>'
  });
  function bild(id) { return '<svg class="ka-bild" viewBox="0 0 120 70" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + (BILD[id] || BILD.truemmer) + '</svg>'; }
  function farben(L) { const w = SP.WELTEN[L.kulisse || L.id]; return '--tint:' + esc(L.tint) + (w ? ';--a:' + w.farben[1] + ';--b:' + w.farben[2] : ''); }
  const SCHLOSS = '<svg class="ka-zu" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v7H3V7zm2 0h4V5a2 2 0 0 0-4 0z"/></svg>';

  /* Vorgabe: der laufende Einsatz, sonst die nächste offene Mission (nach dem Ende die letzte) */
  function vorgabe() { const r = SP.runLive(); return r >= 0 ? r : SP.naechste(); }
  const zusatz = function (i) { return i >= SP.LEVELS.length; }, frei = function (i) { return zusatz(i) ? SP.zusatzOffen(SP.missionVon(i).id) : i < SP.save.unlocked; };
  UI.missionTitel = function (i) { return zusatz(i) ? 'Extra mission ' + (i - SP.LEVELS.length + 1) : 'Mission ' + (i + 1); };
  function beute(L) { const sg = SP.SIGNATUR[L.boss]; return sg && SP.bossStand(L.boss) > 1 ? sg.key : ''; }

  function tafel(L, i, sel) {
    const s = SP.save, offen = frei(i), marke = SP.missionNeu(i), ok = !!s.completed[L.id], st = SP.runStage(i), lauf = SP.runLive() === i, neu = offen && !ok && !zusatz(i) && i === s.unlocked - 1, w = beute(L), n = SP.stagesOf(L).length;
    return '<button class="ka-t' + (offen ? '' : ' zu') + (ok ? ' ok' : '') + (neu || lauf ? ' dran' : '') + (i === sel ? ' sel' : '') + '" style="' + farben(L) + '" data-act="kaWahl" data-arg="' + i + '" aria-pressed="' + (i === sel) + '" aria-label="' + UI.missionTitel(i) + ', ' + L.name + (marke ? ', new' : '') +
      (offen ? '' : ', gesperrt') + (ok ? ', geschafft' : '') + (st ? ', Etappe ' + (st + 1) + ' von ' + n : '') + (w ? ', Bosswaffe erbeutet' : '') + '">' + bild(L.id) +
      '<b class="ka-nr">' + (zusatz(i) ? '+' + (i - SP.LEVELS.length + 1) : i + 1) + '</b><span class="ka-zei">' + (marke ? '<i class="ka-neu">New</i>' : '') + (w ? '<canvas class="wicon" data-k="' + esc(w) + '" width="96" height="96"></canvas>' : '') + (ok ? '<i class="ka-ok">✓</i>' : offen ? '' : SCHLOSS) + '</span>' +
      (st ? '<span class="ka-et">' + SP.stagesOf(L).map(function (x, j) { return '<i class="' + (j < st ? 'ok' : j === st ? 'on' : '') + '"></i>'; }).join('') + '</span>' : '') + '<span class="ka-n' + (L.name.length > 14 ? ' lang' : '') + '">' + L.name + '</span></button>';
  }
  function blatt(i) {
    const s = SP.save, L = SP.missionVon(i), offen = frei(i), ok = s.completed[L.id], hilfe = offen ? SP.hilfe(i) : 0, neu = SP.bessereWahl(), w = beute(L), st = SP.runStage(i), n = SP.stagesOf(L).length;
    const start = !offen ? '<button class="btn big" disabled>' + (zusatz(i) ? 'Finish the campaign first' : 'Erst Mission ' + i + ' schaffen') + '</button>'
      : btn('start', i, (st ? '<small>Weiter</small>Etappe ' + (st + 1) : ok ? 'Erneut fliegen' : 'Start') + ' ▸', 'pri big') + (st ? btn('runQuit', L.id, 'Von vorn') : '');
    return '<section class="ka-b" style="' + farben(L) + '" aria-live="polite">' + bild(L.id) + '<div class="ka-luft"></div><p class="ka-vor">' + UI.missionTitel(i) + (n > 1 ? ' · ' + (st ? 'Etappe ' + (st + 1) + ' von ' + n : n + ' Etappen') : '') + (ok ? ' · <b class="ok">geschafft</b>' : '') + '</p>' +
      '<h3>' + L.name + '</h3><p class="ka-text">' + L.desc + '</p>' +
      '<p class="ka-daten">' + (L.boss ? '<span>Boss <b>' + SP.BOSSES[L.boss].name + '</b></span>' : '') + '<span>Prämie ' + cr(L.reward) + '</span>' + (ok || !L.first ? '' : '<span>Erstbonus ' + cr(L.first) + '</span>') +
      '<span>Waffen bis Stufe <b>' + SP.dropMaxLvl(SP.fundZeile(SP.stufe(i))) + '</b></span>' + (SP.gabeZeile(L) ? '<span class="ok">First win: <b>' + SP.gabeZeile(L) + '</b></span>' : '') + (w ? '<span class="ok">Erbeutet: ' + SP.MODULES[SP.parseKey(w).id].name + '</span>' : '') +
      (offen && !ok && SP.missionVorbei(L) ? '<span class="ok">Optional now: the next mission is open</span>' : '') +
      (hilfe ? '<span class="ok">Verstärkung: +' + Math.round(hilfe * 100) + ' % ' + (SP.hilfeRegel(i).schaden ? 'Hülle, Schild, Schaden' : 'Hülle und Schild') + '</span>' : '') + '</p>' +
      '<div class="ka-start' + (st ? ' st-btns' : '') + '">' + start + (neu ? '<button class="btn ka-schiff" data-act="zumSchiff" data-arg="' + esc(neu) + '" aria-label="Stärkeres Schiff bezahlbar: ' + SP.SHIPS[neu].name + ' ansehen"><small>Kaufbar</small>' + SP.SHIPS[neu].name + '</button>' : '') + '</div></section>';
  }
  UI.views.kampagne = function () {
    const sel = wahl >= 0 && wahl < SP.missionen().length ? wahl : vorgabe(), fertig = SP.kampagneFertig(), n = SP.LEVELS.length;
    const rueck = !fertig ? '' : '<button class="ka-t ka-rueck" style="--tint:var(--c-credits)" data-act="rueckblick"><i class="ka-stern">★</i><span class="ka-n">Rückblick</span></button>';
    /* Zusatzeinsätze: eigene Tafel hinter dem letzten Feld, sobald einer offen ist; der Rückblick zieht dann mit dorthin */
    const extra = SP.ZUSATZ.some(function (l) { return SP.zusatzOffen(l.id); });
    if (zusatz(sel)) return '<div class="ka"><div class="ka-g zus">' + SP.ZUSATZ.map(function (L, k) { return tafel(L, n + k, sel); }).join('') + rueck +
      '<button class="ka-t ka-rueck" style="--tint:var(--c-main)" data-act="kaKampagne"><i class="ka-stern">‹</i><span class="ka-n">Campaign</span></button></div>' + blatt(sel) + '</div>';
    return '<div class="ka"><div class="ka-g' + (fertig || extra ? ' fertig' : '') + '">' + SP.LEVELS.map(function (L, i) { return tafel(L, i, sel); }).join('') +
      (extra ? '<button class="ka-t ka-rueck" style="--tint:var(--c-credits)" data-act="kaExtra"><i class="ka-stern">+</i><span class="ka-n">Extra missions</span></button>' : rueck) + '</div>' + blatt(sel) + '</div>';
  };
  UI.views.kampagne.after = function (root) { UI.lager.icons(root); };
  A.kaWahl = function (i) { wahl = +i; UI.render(); };
  A.kaExtra = function () { const n = SP.LEVELS.length, i = SP.ZUSATZ.findIndex(function (l) { return SP.zusatzOffen(l.id) && !SP.save.completed[l.id]; }); wahl = n + Math.max(0, i); UI.render(); };
  A.kaKampagne = function () { wahl = SP.naechste(); UI.render(); };
  const show = UI.show;
  UI.show = function (v) { if (v !== 'kampagne' || UI.view() !== 'kampagne') wahl = -1; show(v); };   // neu geöffnet: wieder die nächste Mission
})();
