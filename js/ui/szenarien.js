/* Ansicht „Szenarien" (Hauptmenü, für alle): je Stufe drei feste Ausrüstungen selbst fliegen und beurteilen; die Proben hängen sich an die Marke <!--proben--> am Ende.
   Ausrüstung, Trennung vom Spielstand und Einträge: js/model/szenarien.js. Muss nach pruefstand.js laden: legt sich um dessen Fenster. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, P = SP.pruefstand, Z = SP.szenario, F = SP.flugblatt, FB = UI.flugblatt, $ = H.$, btn = H.btn, esc = H.esc, num = H.num;
  const ART = { knapp: 'Tight', passend: 'Fitting', stark: 'Strong' }, KURZ = { leicht: 'easy', richtig: 'right', schwer: 'hard' };
  const WOHER = { knapp: ['first launch', 'first try at this level'], passend: ['after one failed run', 'after one failed run or replay'], stark: ['after two failed runs', 'after two failed runs or replays'] };   // Herkunft des Budgets: in Stufe 1, danach (js/model/geldkurve.js)
  const name = function (id) { return SP.MODULES[id].name.replace(/\u00AD/g, ''); };
  let offen = null;   // aufgeklapptes Szenario

  const waffe = function (k) { const p = SP.parseKey(k); return name(p.id) + ' ' + p.lvl + (p.rate || p.crit ? ' (F' + p.rate + ' C' + p.crit + ')' : ''); };
  function blatt(s) {
    const L = SP.missionVon(s.m), z = s.ziel, d = SP.SHIPS[s.schiff], von = function (a, k) { return num(a[0], k) + ' to ' + num(a[1], k); };
    const geraete = s.geraete.map(function (k) { const p = SP.parseGear(k); return SP.ITEMS[p.id].name + ' ' + p.lvl; }).join(', ') || 'none';
    return '<div class="sz-b"><p class="sz-n">' + esc(s.name) + '</p>' + (s.budget >= 0 ? '<p class="sz-geld">Budget: ' + SP.util.fmt(s.budget) + ' credits <span class="dim">(' + WOHER[s.art][s.m ? 1 : 0] + ')</span></p>' : '') + '<p><b>' + d.name + '</b> · Attributes ' + (Array.isArray(s.attr) ? s.attr.join(' / ') : 'each ' + s.attr) + '</p><p>' + s.waffen.filter(Boolean).map(waffe).join(', ') + (s.co ? '<br>Co-pilot: ' + waffe(s.co) : '') + '</p>' +
      '<p>Gear: ' + geraete + (s.kuehler ? '<br>Weapon coolers ' + (Array.isArray(s.kuehler) ? s.kuehler.slice(0, s.kuehler[s.kuehler.length - 1] ? undefined : d.slots).join(' / ') : s.kuehler) : '') + '</p>' +
      '<p class="dim">Target: ' + von(z.versuche, 1) + ' attempts, ' + 'missing at the worst moment: ' + von(z.verlust, 0) + '% of health. Fire rate is throttled so that sustained fire holds.</p>' +
      '<div class="sz-k">' + btn('szStart', s.id + '|mission', 'Whole mission', 'pri') + btn('szStart', s.id + '|boss', SP.stagesOf(L).length > 1 ? 'Boss stage' : 'Boss only') + '</div>' + (Z.letzter(s.id) ? '<div class="sz-f">' + btn('szKopieVon', s.id, 'Copy latest report') + '</div>' : '') + '</div>';
  }
  /* Stufen in aufsteigender Folge, je mit ihren Szenarien */
  const stufen = function () {
    const l = []; SP.SZENARIEN.forEach(function (s) { let g = l.filter(function (x) { return x.m === s.m; })[0]; if (!g) l.push(g = { m: s.m, sz: [] }); g.sz.push(s); });
    return l.sort(function (a, b) { return SP.stufe(a.m) - SP.stufe(b.m); });
  };
  UI.views.szenarien = function () {
    if (!P.an()) return '';
    let h = '<div class="sz"><p class="dim">Borrowed ships: your save stays as it is. After the flight you give your verdict and copy the report.</p>'; const da = Z.blaetter().length;
    if (da) h += '<div class="sz-f">' + btn('szAlle', '', 'Copy all reports (' + da + ')', 'fb-kopie') + '</div>';
    stufen().forEach(function (g) {
      const auf = g.sz.filter(function (s) { return s.id === offen; })[0];
      h += '<section class="sz-l' + (auf ? ' on' : '') + '"><h4>Level ' + SP.stufe(g.m) + ' · ' + SP.missionVon(g.m).name + '</h4><div class="sz-v">' + g.sz.map(function (s) {
        const u = Z.urteil(s.id), an = s === auf;
        return '<button class="sz-a' + (an ? ' on' : '') + '" data-act="szOffen" data-arg="' + s.id + '" aria-expanded="' + an + '"><b>' + ART[s.art] + '</b><small>' + SP.SHIPS[s.schiff].name + '</small>' + (u ? '<i class="' + u + '">' + KURZ[u] + '</i>' : '') + '</button>';
      }).join('') + '</div>' + (auf ? blatt(auf) : '') + '</section>';
    });
    return h + '</div><!--proben--><div class="sz-f devonly">' + btn('nav', 'pruefstand', 'To the Test Bench') + '</div>';
  };
  const ps = UI.views.pruefstand, nach = ps.after;   // Zugang: erste Zeile des Prüfstands
  UI.views.pruefstand = function () { const h = ps(); return h && '<div class="sz-f">' + btn('nav', 'szenarien', 'Trials and ' + SP.SZENARIEN.length + ' scenarios ▸') + '</div>' + h; };
  UI.views.pruefstand.after = nach;

  const fliege = function () { const c = P.jetzt(), s = Z.jetzt().s; if (s.sonder) SP.game.sonder = s.karte; SP.runForce = c.e; A.start(c.m); if (c.boss) P.zumBoss(SP.game.S); };
  Object.assign(A, {
    szOffen: function (id) { offen = offen === id ? null : id; UI.render(); },
    szStart: function (arg) { const p = arg.split('|'); if (Z.beginne(p[0], p[1])) fliege(); },
    szNaechstes: function () { notieren(); const q = Z.jetzt(), n = q && Z.naechstes(q.s.id); if (!n) return; SP.game.stop(); if (Z.beginne(n.id, q.teil)) { offen = n.id; fliege(); } },   // gleich in den Flug, dieselbe Art (Mission oder Boss)
    szWeiter: function () { notieren(); if (Z.an()) { Z.weiter(); fliege(); } },
    szUrteil: function (u) {
      const ok = Z.urteile(u);
      document.querySelectorAll('#overlay [data-act="szUrteil"]').forEach(function (b) { const an = ok && b.dataset.arg === u; b.classList.toggle('on', an); b.setAttribute('aria-pressed', an); });
      const n = $('sz-next'); if (n && ok) n.classList.add('pri');
      const t = $('sz-dank'); if (t) t.textContent = ok ? 'Noted.' : 'Not saved.';
    },
    szEinzel: function (arg) {
      const p = arg.split('|'), ok = Z.einzeln(p[0], p[1]), x = Z.eintrag(), e = x && x.einzel || {};
      document.querySelectorAll('#overlay [data-act="szEinzel"]').forEach(function (b) { const q = b.dataset.arg.split('|'), an = e[q[0]] === q[1]; b.classList.toggle('on', an); b.setAttribute('aria-pressed', an); });
      const t = $('sz-dank'); if (t) t.textContent = ok ? 'Noted.' : 'Not saved.';
    },
    szKopie: function (a, el) { notieren(); const D = Z.blatt(Z.eintrag()); if (D) FB.kopiere(F.text(D), el); },
    szTeilen: function () { notieren(); const D = Z.blatt(Z.eintrag()); if (D) FB.teilen(F.text(D)); },
    szKopieVon: function (id, el) { const D = Z.letzter(id); if (D) FB.kopiere(F.text(D), el); },
    szAlle: function (a, el) { const l = Z.blaetter(); if (l.length) FB.kopiere(F.alle(l), el, l.length + (l.length === 1 ? ' report' : ' reports')); }
  });

  /* Notiz: gemerkt nach kurzer Schreibpause und vor jedem Schritt weiter */
  let notizT = 0;
  function notieren() { clearTimeout(notizT); const f = $('sz-notiz'); if (f && f.dataset.neu) { delete f.dataset.neu; Z.notiz(f.value); } }
  /* Fenster nach dem Flug: Kennzahlen, Urteil, Notiz, darunter Bericht kopieren (erst urteilen, dann kopieren); alle Messwerte aufklappbar */
  function fenster(titel, cls, weiter) {
    const S = SP.game.S, v = S.letzter || {}, o = $('overlay'), q = Z.jetzt(), n = Z.naechstes(q.s.id), x = Z.eintrag() || {}, D = Z.blatt(Z.eintrag()), E = x.einzel || {};
    const knopf = function (act, arg, text, an, c) { return '<button class="btn ' + c + (an ? ' on' : '') + '" data-act="' + act + '" data-arg="' + arg + '" aria-pressed="' + !!an + '">' + text + '</button>'; };
    o.className = 'on';
    o.innerHTML = '<div class="box ' + cls + ' sz-e"><h2>' + titel + '</h2><p class="sz-w">' + esc(q.s.name) + (v.von > 1 ? ' · Stage ' + v.e + ' of ' + v.von : '') + '</p>' + (D ? FB.kacheln(D) : '') +
      '<p class="sz-frage">How was it overall?</p><div class="sz-u">' + Object.keys(Z.URTEILE).map(function (u) { return knopf('szUrteil', u, Z.URTEILE[u], x.urteil === u, u); }).join('') + '</div><p class="dim" id="sz-dank" role="status"></p>' +
      Object.keys(F.FRAGEN).map(function (k) { return '<div class="sz-t"><span>' + F.FRAGEN[k] + '</span>' + Object.keys(F.URTEILE[k]).map(function (u) { return knopf('szEinzel', k + '|' + u, F.URTEILE[k][u], E[k] === u, ''); }).join('') + '</div>'; }).join('') +
      '<textarea id="sz-notiz" maxlength="' + Z.NOTIZ + '" placeholder="Note (type or dictate)" aria-label="Note about the flight">' + esc(x.notiz || '') + '</textarea>' + (D ? FB.knoepfe('szKopie', 'szTeilen') + FB.mehr(D) : '') +
      (weiter ? btn('szWeiter', '', 'Next stage', 'pri') : '') + (n ? '<button class="btn" id="sz-next" data-act="szNaechstes">Next: ' + (n.karte ? esc(n.name) : 'Level ' + SP.stufe(n.m) + ' · ' + ART[n.art]) + '</button>' : '') + btn('retry', '', 'Once more', weiter ? '' : 'pri') + btn('quit', '', 'To the list') + '</div>';
    const f = $('sz-notiz');
    f.addEventListener('input', function () { f.dataset.neu = 1; clearTimeout(notizT); notizT = setTimeout(notieren, 600); });
    f.addEventListener('change', notieren); f.addEventListener('contextmenu', function (e) { e.stopPropagation(); });   // das Spiel sperrt sonst das Menü zum Einfügen
  }
  const retry = A.retry, quit = A.quit, pause = UI.onPause, ende = UI.onMissionEnd, etappe = UI.onStageEnd, zeig = UI.show;
  A.retry = function () { notieren(); if (Z.an()) { SP.game.stop(); Z.bereit(); fliege(); } else retry(); };
  A.quit = function () { notieren(); if (Z.an()) { SP.game.stop(); UI.show('szenarien'); const l = document.querySelector('.sz-l.on'); if (l) l.scrollIntoView({ block: 'nearest' }); } else quit(); };
  UI.onPause = function (v) { pause(v); const q = v && Z.an() && $('overlay').querySelector('[data-act="quit"]'); if (q) q.textContent = 'To the scenarios'; };
  UI.onMissionEnd = function (r) { if (Z.an()) fenster(r.win ? 'Mission complete' : 'Ship destroyed', r.win ? 'win' : 'lose', false); else ende(r); };
  UI.onStageEnd = function (r) { if (Z.an()) fenster('Stage cleared', 'win', true); else etappe(r); };
  UI.show = function (v) {
    notieren(); const war = Z.an();
    if (war && SP.game.S) SP.game.stop();   // Verlassen mitten im Flug: Der Abbruch zählt noch zum Szenario
    Z.ende();
    if ((war || UI.view() === 'szenarien') && v === 'pruefstand') P.zurueck();   // die eigene Zusammenstellung statt der geliehenen
    zeig(v);
  };
})();
