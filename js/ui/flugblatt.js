/* Bericht nach dem Flug: Zahlen fürs Fenster, Kopieren mit einem Tipp, Teilen. Inhalt und Text: js/model/flugblatt.js.
   Szenarien nutzen es in js/ui/szenarien.js; nach Flügen der Kampagne gibt es den Knopf nur im Entwicklermodus. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, F = SP.flugblatt, $ = H.$, btn = H.btn, esc = H.esc;
  const B = UI.flugblatt = {};

  /* ---------- Kopieren ---------- */
  /* Ersatz ohne navigator.clipboard (ältere Browser, unsichere Adresse): markiertes Textfeld und Kopierbefehl */
  function vonHand(t) {
    const f = document.createElement('textarea'), war = document.activeElement; let ok = false;
    f.value = t; f.readOnly = true; f.className = 'fb-hilf'; document.body.appendChild(f);
    try { f.focus({ preventScroll: true }); f.select(); f.setSelectionRange(0, t.length); ok = document.execCommand('copy'); } catch (e) { ok = false; }
    f.remove(); if (war && war.focus) try { war.focus({ preventScroll: true }); } catch (e) { /* unwichtig */ }
    return ok;
  }
  /* Letzter Ausweg: Der Text steht markiert da und lässt sich über das Menü des Geräts kopieren */
  function zeigen(t) {
    B.zu(); const d = document.createElement('div'); d.id = 'fb-text'; d.innerHTML = '<div class="box"><h2>Bericht</h2><p>Text markiert: gedrückt halten, dann „Kopieren".</p><textarea readonly></textarea>' + btn('fbZu', '', 'Schließen', 'pri') + '</div>';
    document.body.appendChild(d); const f = d.querySelector('textarea'); f.value = t; f.focus(); f.select(); f.setSelectionRange(0, t.length);
  }
  B.zu = function () { const d = $('fb-text'); if (d) d.remove(); };
  /* Kopiert t und bestätigt am Knopf el und als Meldung. Liefert ein Versprechen: hat es geklappt? */
  B.kopiere = function (t, el, was) {
    const fertig = function (ok) {
      if (!ok) { zeigen(t); return false; }
      UI.toast((was || 'Bericht') + ' kopiert');
      if (el) { const alt = el.dataset.alt || (el.dataset.alt = el.textContent); el.textContent = '✓ Kopiert'; el.classList.add('ok'); clearTimeout(el.fbT); el.fbT = setTimeout(function () { el.textContent = alt; el.classList.remove('ok'); }, 2500); }
      return true;
    };
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(t).then(function () { return true; }, function () { return vonHand(t); }).then(fertig);
    return Promise.resolve(fertig(vonHand(t)));
  };
  B.teilen = function (t) { if (navigator.share) navigator.share({ title: 'Flugbericht', text: t }).catch(function (e) { if (e && e.name !== 'AbortError') UI.toast('Teilen ging nicht, bitte kopieren'); }); };
  B.kannTeilen = function () { return typeof navigator.share === 'function'; };

  /* ---------- Zahlen und Einzelheiten ---------- */
  const ampel = function (x, gut, mittel) { return x >= gut ? 'gut' : x >= mittel ? '' : 'rot'; };
  B.kacheln = function (D) {
    const w = F.werte(D), l = D.fluege[D.fluege.length - 1], b = l.boss && l.e === l.von ? l.boss : null, n = F.zahl, k = [];
    k.push(['Dauer', Math.round(w.t) + ' s'], b ? [b[0], Math.round(w.boss) + ' s' + (b[2] ? ', noch ' + b[2] + ' %' : '')] : w.waechter ? ['Wächter', Math.round(w.waechter) + ' s'] : ['Versuch', String(w.versuche)]);
    k.push(['Tiefster Stand', Math.round(w.tief) + ' %', w.tief < 25 ? 'rot' : ''], w.boss ? ['Tiefster beim Boss', Math.round(w.tiefBoss) + ' %', w.tiefBoss < 25 ? 'rot' : ''] : ['Treffer je Minute', F.komma(w.trefferMin)]);
    if (w.listen.ko) k.push(['Riesen geweckt', w.geweckt + ' von ' + w.riesen, w.geweckt ? '' : 'gut'], ['Riesen getötet', String(w.getoetet)]);
    else k.push(['Gegner zerstört', w.zerstoert + ' von ' + (w.erschienen + w.offen), ampel(w.zerstoertProzent, 85, 60)], ['Entkommen', String(w.raus)]);
    k.push(['Geld gesammelt', n(w.geld), 'gut'], ['Geld verpasst', n(w.verpasst), w.geldProzent < 75 ? 'rot' : '']);
    k.push(['Schaden verursacht', n(w.schaden + w.schildSchaden)], ['Schaden erlitten', n(w.huelle + w.schild) + ' (' + w.treffer + '×)']);
    return '<dl class="fb-z">' + k.map(function (x) { return '<div><dt>' + esc(x[0]) + '</dt><dd class="' + (x[2] || '') + '">' + esc(x[1]) + '</dd></div>'; }).join('') + '</dl>';
  };
  /* Je Abschnitt eine Zeile, dann alle Zeilen des Berichts */
  function abschnitte(D) {
    const z = []; F.zuletzt(D).forEach(function (v) { if (v.mess) v.mess.teile.forEach(function (a) { const g = a.ge || {}, sum = function (i) { return Object.keys(g).reduce(function (n, k) { return n + g[k][i]; }, 0); }; z.push([(v.von > 1 ? v.e + ' ' : '') + a.n, Math.round(a.t), sum(0) + '/' + sum(1), F.zahl(a.dm + (a.ds || 0)), a.tr || 0, Math.round(a.ti[4]) + ' %']); }); });
    return '<table><tr><th>Abschnitt</th><th>s</th><th>zerst./weg</th><th>Schaden</th><th>Treffer</th><th>tiefst</th></tr>' + z.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(String(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</table>';
  }
  B.mehr = function (D) {
    return '<details class="fb-m"><summary>Alle Messwerte</summary>' + abschnitte(D) + F.zeilen(D).map(function (z) { return '<p><b>' + esc(z[0]) + '</b> ' + esc(z[1]) + '</p>'; }).join('') + '</details>';
  };
  B.knoepfe = function (kopie, teilen) { return '<div class="fb-k">' + btn(kopie, '', 'Bericht kopieren', 'fb-kopie') + (B.kannTeilen() ? btn(teilen, '', 'Teilen') : '') + '</div>'; };

  /* ---------- Kampagne, nur Entwicklermodus: der letzte Flug ---------- */
  const letzter = function () { return F.ausFlug(SP.bericht.alle().pop()); }, darf = function () { return SP.dev() && !SP.szenario.an() && !!letzter(); };
  Object.assign(A, {
    fbKopie: function (x, el) { const D = letzter(); if (D) B.kopiere(F.text(D), el); },
    fbTeilen: function () { const D = letzter(); if (D) B.teilen(F.text(D)); },
    fbZu: B.zu
  });
  const ende = UI.onMissionEnd, station = UI.views.station, nach = station.after;
  UI.onMissionEnd = function (r) {
    ende(r); const S = SP.game.S, box = $('overlay').querySelector('.box'), btns = box && box.querySelector('.btn');
    if (btns && S && S.letzter && darf()) btns.insertAdjacentHTML('beforebegin', B.knoepfe('fbKopie', 'fbTeilen'));
  };
  UI.views.station = function () { const h = station(); return darf() ? h.replace('<div class="st-foot">', '<div class="st-foot">' + B.knoepfe('fbKopie', 'fbTeilen')) : h; };
  UI.views.station.after = nach;
})();
