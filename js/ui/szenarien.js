/* Ansicht „Szenarien" (nur Entwicklermodus, Zugang über den Prüfstand): die 30 festen Aufgaben selbst fliegen und beurteilen.
   Ausrüstung, Trennung vom Spielstand und Einträge: js/model/szenarien.js. Muss nach pruefstand.js laden: legt sich um dessen Fenster. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, P = SP.pruefstand, Z = SP.szenario, $ = H.$, btn = H.btn, esc = H.esc, num = H.num;
  const ART = { knapp: 'Knapp', passend: 'Passend', stark: 'Stark' }, KURZ = { leicht: 'leicht', richtig: 'richtig', schwer: 'schwer' };
  const name = function (id) { return SP.MODULES[id].name.replace(/\u00AD/g, ''); };
  let offen = null;   // aufgeklapptes Szenario

  const waffe = function (k) { const p = SP.parseKey(k); return name(p.id) + ' ' + p.lvl + (p.rate || p.crit ? ' (F' + p.rate + ' K' + p.crit + ')' : ''); };
  function blatt(s) {
    const L = SP.LEVELS[s.m], z = s.ziel, d = SP.SHIPS[s.schiff], von = function (a, k) { return num(a[0], k) + ' bis ' + num(a[1], k); };
    const geraete = s.geraete.map(function (k) { const p = SP.parseGear(k); return SP.ITEMS[p.id].name + ' ' + p.lvl; }).join(', ') || 'keine';
    return '<div class="sz-b"><p><b>' + d.name + '</b> · Attribute ' + (Array.isArray(s.attr) ? s.attr.join(' / ') : 'je ' + s.attr) + '</p><p>' + s.waffen.filter(Boolean).map(waffe).join(', ') + (s.co ? '<br>Co-Pilot: ' + waffe(s.co) : '') + '</p>' +
      '<p>Geräte: ' + geraete + (s.kuehler ? '<br>Waffenkühler ' + (Array.isArray(s.kuehler) ? s.kuehler.join(' / ') : s.kuehler) : '') + '</p>' +
      '<p class="dim">Ziel: ' + von(z.versuche, 1) + ' Versuche, ' + 'im schlimmsten Moment fehlen ' + von(z.verlust, 0) + ' % der Gesundheit. Die Feuerrate ist so gedrosselt, dass Dauerfeuer durchhält.</p>' +
      '<div class="sz-k">' + btn('szStart', s.id + '|mission', 'Ganze Mission', 'pri') + btn('szStart', s.id + '|boss', SP.stagesOf(L).length > 1 ? 'Bossetappe' : 'Nur der Boss') + '</div></div>';
  }
  UI.views.szenarien = function () {
    if (!P.an()) return '';
    let h = '<div class="sz"><p class="dim">Geliehene Schiffe: Dein Spielstand bleibt, wie er ist. Nach dem Flug urteilst du, das steht dann im Spielstand-Text.</p>', m = -1;
    SP.SZENARIEN.forEach(function (s) {
      if (s.m !== m) { m = s.m; h += '<h4>' + (m + 1) + ' · ' + SP.LEVELS[m].name + '</h4>'; }
      const u = Z.urteil(s.id), an = offen === s.id;
      h += '<div class="sz-s' + (an ? ' on' : '') + '"><button class="sz-z" data-act="szOffen" data-arg="' + s.id + '" aria-expanded="' + an + '"><em class="' + s.art + '">' + ART[s.art] + '</em><span><b>' + esc(s.name) + '</b><small>' + SP.SHIPS[s.schiff].name + '</small></span>' +
        (u ? '<i class="' + u + '">' + KURZ[u] + '</i>' : '') + '</button>' + (an ? blatt(s) : '') + '</div>';
    });
    return h + '<div class="sz-f">' + btn('nav', 'pruefstand', 'Zum Prüfstand') + '</div></div>';
  };
  const ps = UI.views.pruefstand, nach = ps.after;   // Zugang: erste Zeile des Prüfstands
  UI.views.pruefstand = function () { const h = ps(); return h && '<div class="sz-f">' + btn('nav', 'szenarien', SP.SZENARIEN.length + ' Szenarien fliegen ▸') + '</div>' + h; };
  UI.views.pruefstand.after = nach;

  const fliege = function () { const c = P.jetzt(); SP.runForce = c.e; A.start(c.m); if (c.boss) P.zumBoss(SP.game.S); };
  Object.assign(A, {
    szOffen: function (id) { offen = offen === id ? null : id; UI.render(); },
    szStart: function (arg) { const p = arg.split('|'); if (Z.beginne(p[0], p[1])) fliege(); },
    szNaechstes: function () { const q = Z.jetzt(), n = q && Z.naechstes(q.s.id); if (!n) return; SP.game.stop(); if (Z.beginne(n.id, q.teil)) { offen = n.id; fliege(); } },   // gleich in den Flug, dieselbe Art (Mission oder Boss)
    szWeiter: function () { if (Z.an()) { Z.weiter(); fliege(); } },
    szUrteil: function (u) {
      const ok = Z.urteile(u);
      document.querySelectorAll('#overlay [data-act="szUrteil"]').forEach(function (b) { const an = ok && b.dataset.arg === u; b.classList.toggle('on', an); b.setAttribute('aria-pressed', an); });
      const n = $('sz-next'); if (n && ok) n.classList.add('pri');
      const t = $('sz-dank'); if (t) t.textContent = ok ? 'Gemerkt.' : 'Nicht gespeichert.';
    }
  });

  /* Fenster nach dem Flug: Auszug aus dem Bericht und die drei Urteile */
  function fenster(titel, cls, weiter) {
    const S = SP.game.S, v = S.letzter || {}, o = $('overlay'), q = Z.jetzt(), n = Z.naechstes(q.s.id);
    o.className = 'on';
    o.innerHTML = '<div class="box ' + cls + ' sz-e"><h2>' + titel + '</h2><p class="bericht">' + esc(q.s.name) + (v.von > 1 ? ' · Etappe ' + v.e + ' von ' + v.von : '') + '<br>Zeit: ' + num(v.t || 0) + ' s · Treffer: ' + (v.treffer || 0) +
      '<br>Tiefster Stand: ' + num(v.rest || 0) + ' % der Gesundheit' + (v.boss ? '<br>' + esc(v.boss[0]) + ': ' + v.boss[1] + ' s' + (v.boss[2] ? ', noch ' + v.boss[2] + ' % Leben' : '') : '') + '</p>' +
      '<p class="sz-frage">Wie war es?</p><div class="sz-u">' + Object.keys(Z.URTEILE).map(function (u) { return '<button class="btn ' + u + '" data-act="szUrteil" data-arg="' + u + '" aria-pressed="false">' + Z.URTEILE[u] + '</button>'; }).join('') + '</div><p class="dim" id="sz-dank" role="status"></p>' +
      (weiter ? btn('szWeiter', '', 'Nächste Etappe', 'pri') : '') + (n ? '<button class="btn" id="sz-next" data-act="szNaechstes">Nächstes: ' + (n.karte ? esc(n.name) : 'Mission ' + (n.m + 1) + ' ' + n.art) + '</button>' : '') + btn('retry', '', 'Noch einmal', weiter ? '' : 'pri') + btn('quit', '', 'Zur Liste') + '</div>';
  }
  const retry = A.retry, quit = A.quit, pause = UI.onPause, ende = UI.onMissionEnd, etappe = UI.onStageEnd, zeig = UI.show;
  A.retry = function () { if (Z.an()) { SP.game.stop(); Z.bereit(); fliege(); } else retry(); };
  A.quit = function () { if (Z.an()) { SP.game.stop(); UI.show('szenarien'); } else quit(); };
  UI.onPause = function (v) { pause(v); const q = v && Z.an() && $('overlay').querySelector('[data-act="quit"]'); if (q) q.textContent = 'Zu den Szenarien'; };
  UI.onMissionEnd = function (r) { if (Z.an()) fenster(r.win ? 'Mission erfüllt' : 'Schiff zerstört', r.win ? 'win' : 'lose', false); else ende(r); };
  UI.onStageEnd = function (r) { if (Z.an()) fenster('Etappe geschafft', 'win', true); else etappe(r); };
  UI.show = function (v) {
    const war = Z.an();
    if (war && SP.game.S) SP.game.stop();   // Verlassen mitten im Flug: Der Abbruch zählt noch zum Szenario
    Z.ende();
    if ((war || UI.view() === 'szenarien') && v === 'pruefstand') P.zurueck();   // die eigene Zusammenstellung statt der geliehenen
    zeig(v);
  };
})();
