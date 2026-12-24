/* Zwischenstation: Ansicht zwischen zwei Etappen einer Mission (js/model/run.js). Zeigt, was gesichert ist und was als Nächstes
   kommt; von hier geht es weiter, in die Werkstatt oder ins Menü. Die Ansicht liest nur den Spielstand und funktioniert deshalb
   auch nach dem Schließen der Seite. Dazu die Hinweise in Werkstatt, Kampagne und Hauptmenü. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, btn = H.btn, cr = H.cr, esc = H.esc;
  let last = null;   // Bericht der letzten Etappe (UI.onStageEnd), null nach dem Neuladen

  /* Stand der laufenden Mission: { i, L, st, all }; null, wenn keine zwischen zwei Etappen steht */
  function run() {
    const i = SP.runLive(); if (i < 0) return null;
    const L = SP.LEVELS[i]; return { i: i, L: L, st: SP.save.run.at[L.id].st, all: SP.stagesOf(L) };
  }
  /* Etappenpunkte: geschafft | die nächste | noch offen */
  function dots(n, st) {
    let h = '<span class="st-dots" role="img" aria-label="' + st + ' von ' + n + ' Etappen geschafft">';
    for (let i = 0; i < n; i++) h += '<i class="' + (i < st ? 'ok' : i === st ? 'on' : '') + '"></i>';
    return h + '</span>';
  }
  function foundHtml(list) {
    const pts = list.filter(function (f) { return f.pts; }).map(function (f) { return f.name + ' +' + f.n; });
    const things = list.filter(function (f) { return !f.pts; }).map(function (f) {
      return '<span class="st-find">' + (f.type === 'weapon' && f.key ? '<canvas class="wicon" data-k="' + esc(f.key) + '" width="96" height="96"></canvas>' : '') + '<b>' + f.name + (f.n > 1 ? ' ×' + f.n : '') + '</b></span>';
    });
    return (things.length ? '<div class="st-finds">' + things.join('') + '</div>' : '') + (pts.length ? '<p class="dim">Schiff verbessert: ' + pts.join(', ') + '</p>' : '');
  }

  UI.views.station = function () {
    const r = run();
    if (!r) return '<div class="card"><p>Gerade ist kein Einsatz unterwegs.</p><div class="btns">' + btn('nav', 'kampagne', 'Kampagne', 'pri') + '</div></div>';
    const n = r.all.length, next = r.all[r.st], end = r.st === n - 1, foe = end ? SP.BOSSES[r.L.boss].name : next.guard ? next.guard.name : '', neu = SP.save.neu.length;
    const rep = last && last.idx === r.i ? last : null;
    let way = '';
    r.all.forEach(function (s, i) {
      way += (i ? '<u class="' + (i <= r.st ? 'ok' : '') + '">' + (i === r.st ? '<canvas id="st-ship" width="120" height="120"></canvas>' : '') + '</u>' : '') +
        '<span class="st-node ' + (i < r.st ? 'ok' : i === r.st ? 'on' : '') + '"><i>' + (i < r.st ? '✓' : i + 1) + '</i><small>' + s.name + '</small></span>';
    });
    return '<div class="station" style="--tint:' + esc(r.L.tint) + '"><div class="st-body">' + UI.hitze.karte() +
      '<p class="st-mission">Mission ' + (r.i + 1) + ' · ' + r.L.name + '</p><h3 class="st-h">Etappe ' + r.st + ' geschafft</h3><div class="st-way">' + way + '</div>' +
      '<div class="card st-safe"><h3>Gesichert</h3>' + (rep ? '<p>' + cr(rep.earned) + ' eingesammelt' + (rep.reward ? ' · ' + cr(rep.reward) + ' Prämie' : '') + '</p>' + foundHtml(rep.found) : '<p>Alle Credits und Funde gehören dir.</p>') + '</div>' +
      '<div class="card st-next"><h3>Etappe ' + (r.st + 1) + ' von ' + n + ' · ' + next.name + '</h3><p>' + (end ? 'Endboss: ' : 'Wächter: ') + '<b>' + foe + '</b></p>' +
      '<p class="dim">Wirst du zerstört, geht es wieder ab hier los.</p></div>' + H.rawWarn() + '</div>' +
      '<div class="st-foot">' + btn('nav', 'werkstatt', 'Werkstatt' + (neu ? '<em class="st-neu">' + neu + ' neu</em>' : ''), 'big') +
      btn('start', r.i, 'Weiter zu Etappe ' + (r.st + 1) + ' ▸', 'pri big') + '<button class="st-later" data-act="nav" data-arg="menu">Später weiterspielen</button></div></div>';
  };
  UI.views.station.after = function (root) {
    UI.lager.icons(root);
    const c = root.querySelector('#st-ship');
    if (c) { const x = c.getContext('2d'); x.translate(60, 60); x.rotate(Math.PI / 2); SP.drawShip(x, SP.save.ship, 0, 0, 2, 0.03); }
  };
  UI.onStageEnd = function (r) {
    const S = SP.game.S;
    last = r; UI.show('station');
    setTimeout(function () { if (S && SP.game.S === S) SP.game.stop(); }, 0);   // erst nach dem laufenden Bild
  };

  /* ---------- Hinweise in den anderen Ansichten ---------- */
  /* Startknopf im Dock der Werkstatt: der Einsatz geht vor, sonst die nächste offene Mission (ab ihrem Wegpunkt) */
  UI.goButton = function () {
    const r = run(), i = r ? r.i : Math.min(SP.save.unlocked, SP.LEVELS.length) - 1, st = SP.runStage(i);
    return '<button class="dock-go" data-act="start" data-arg="' + i + '">' + (st ? '<small>' + (r ? 'Weiter' : 'Mission ' + (i + 1)) + '</small>Etappe ' + (st + 1) : 'Mission ' + (i + 1)) + ' ▸' + (H.rawWarn() ? '<small class="nurroh">schießt nicht</small>' : '') + '</button>';
  };
  /* Hinweis im Reiter „Händler", solange er zu ist; '' = offen */
  UI.closedHtml = function () {
    const r = run(); if (!r) return '';
    return '<div class="st-closed"><p><b>Händler geschlossen.</b> Er öffnet nach der Mission oder einer Zerstörung. Kombinieren und Umrüsten gehen jederzeit.</p>' + btn('runQuit', r.L.id, 'Mission aufgeben') + '</div>';
  };
  /* Etappen auf der Missionskarte und die Knöpfe dazu */
  UI.stageLine = function (i) {
    const L = SP.LEVELS[i], n = SP.stagesOf(L).length;
    return n < 2 ? '' : '<p class="st-line">' + dots(n, SP.runStage(i)) + ' ' + n + ' Etappen</p>';
  };
  UI.startButtons = function (i, label) {
    const st = SP.runStage(i);
    return st ? '<div class="st-btns">' + btn('start', i, 'Weiter<br>Etappe ' + (st + 1), 'pri') + btn('runQuit', SP.LEVELS[i].id, 'Von vorn') + '</div>' : btn('start', i, label, 'pri');
  };
  /* Hauptmenü: ein laufender Einsatz steht als erster Knopf da */
  function menu() {
    const b = H.$('menu-run'), r = run();
    b.hidden = !r; b.nextElementSibling.classList.toggle('pri', !r);
    if (r) b.innerHTML = 'Weiterspielen<small>' + r.L.name + ' · Etappe ' + (r.st + 1) + '</small>';
  }
  const show = UI.show, back = A.back;
  UI.show = function (v) {
    show(v); menu();
    document.querySelector('#scr-panel [data-act="back"]').textContent = v === 'werkstatt' && run() ? '‹ Station' : '‹ Menü';
  };
  SP.on('save', menu);
  A.back = function () { if (UI.view() === 'werkstatt' && run()) UI.show('station'); else back(); };
  A.runQuit = function (id, el) {
    if (!el.dataset.sure) { el.dataset.sure = '1'; el.classList.add('danger'); el.textContent = 'Zurück zu Etappe 1? Nochmal tippen'; return; }
    if (SP.act.runQuit(id).ok) { last = null; UI.toast('Mission beginnt wieder bei Etappe 1'); UI.show(UI.view()); }
  };
})();
