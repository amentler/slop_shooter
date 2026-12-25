/* Achievements in der Oberfläche: Einblendung (Flug, Menü), eigene Seite (Ansicht 'erfolge', Knopf im Hauptmenü), Medaillen auf den Tafeln der Kampagne und
   Lackierungen im Hangar. Kampagne und Hangar bleiben eigene Dateien: Hier wird nur um ihre fertigen Ansichten herum ergänzt. Texte englisch. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, E = SP.erfolge, gfx = SP.gfx, esc = H.esc, $ = H.$;
  const FARBE = {}; SP.ERFOLG_GRUPPEN.forEach(function (g) { FARBE[g.id] = g.c; });
  const zahl = function (n) { return H.num(n); };
  /* Belohnung als Text, leer ohne */
  const lohn = function (a) { return a.lack ? '<span class="erf-l" style="--c:' + SP.LACKE[a.lack].c + ';--g:' + SP.LACKE[a.lack].g + '"><i></i>Paint: ' + SP.LACKE[a.lack].n + '</span>' : a.titel ? 'Title: ' + SP.TITEL[a.titel] : a.cr ? '+' + H.cr(a.cr) : ''; };

  /* ---------- Einblendung ----------
     Klein, oben in der Mitte unter den Balken; im Kampf gegen Boss oder Wächter wartet sie bis danach. Mehr als zwei auf einmal werden eine Meldung.
     Zwischen den Flügen erscheint sie nur im Hauptmenü und auf der Seite der Achievements (ORTE): In Werkstatt, Hangar, Zwischenstation
     und über einem offenen Fenster läge sie auf Hitze, Energie oder Kontostand. Dort wartet sie; was ein Flug brachte, steht im Ergebnisfenster. */
  const ZEIT = 2800, ORTE = ['menu', 'erfolge'], warte = []; let uhr = 0, frei = 0;
  const gehalten = function () {
    const S = SP.game.S;
    if (S && !S.ended) return !S.over && !!(S.boss || S.guard || SP.game.isPaused());
    return $('scr-game').classList.contains('on') || ORTE.indexOf(UI.view()) < 0;   // Flugschirm ohne laufenden Flug: Das Ergebnisfenster ist offen
  };
  UI.erfolgHalt = gehalten;   // für den Selbsttest
  function karte(k) {
    return gfx.abzeichen(k.z, k.c, true) + '<span><small>' + k.kopf + '</small><b>' + k.n + '</b>' + (k.unten ? '<small class="u">' + k.unten + '</small>' : '') + '</span>';
  }
  function naechste() {
    const el = $('erfolg'), jetzt = performance.now(); if (jetzt < frei) return;
    el.classList.remove('on');
    if (!warte.length) { window.clearInterval(uhr); uhr = 0; return; }
    if (gehalten()) return;
    const l = warte.filter(function (k) { return k.a; });
    let k = warte.shift();
    if (k.a && l.length > 2) {
      for (let i = warte.length - 1; i >= 0; i--) if (warte[i].a) warte.splice(i, 1);
      k = { z: 'pokal', c: '#ffe066', kopf: 'Achievements', n: l.length + ' unlocked', unten: l.slice(0, 2).map(function (x) { return x.n; }).join(', ') + ' and ' + (l.length - 2) + ' more' };
    }
    el.classList.toggle('flug', $('scr-game').classList.contains('on')); el.classList.remove('rand'); el.innerHTML = karte(k); el.classList.add('on'); frei = jetzt + ZEIT;
    SP.audio.play('erfolg');
  }
  /* d = { neu: [Achievement], medaille } -> Karten für Einblendung und Ergebnisfenster */
  function karten(d) {
    const l = d.neu.map(function (a) { return { a: a, z: zeichen(a), c: FARBE[a.g], kopf: 'Achievement', n: a.n, unten: lohn(a) }; });
    const m = d.medaille; if (m && m.neu) l.push({ z: 'medaille', c: SP.MEDAILLEN.farbe[m.art], kopf: 'Medal', n: SP.MEDAILLEN.name[m.art] + ' · ' + m.name, unten: m.rate === null ? '' : m.rate.toFixed(1) + ' hits per minute' });
    return l;
  }
  SP.on('erfolg', function (d) {
    warte.push.apply(warte, karten(d));
    if (warte.length && !uhr) { uhr = window.setInterval(naechste, 250); }
    marke();
  });
  /* Für das Ergebnisfenster (shell.js): was der letzte Flug brachte, höchstens MEHR Karten und der Rest als Zahl; leer ohne Neues.
     Was dort steht, wird nicht noch einmal eingeblendet. */
  const MEHR = 2;
  UI.erfolgFenster = function () {
    const d = E.letzterFlug(), l = d ? karten(d) : []; if (!l.length) return '';
    UI.erfolgTakt(true);
    return '<div class="erf-flug">' + l.slice(0, MEHR).map(function (k) { return '<div class="erf-z">' + karte(k) + '</div>'; }).join('') + (l.length > MEHR ? '<p class="dim">and ' + (l.length - MEHR) + ' more on the Achievements page</p>' : '') + '</div>';
  };
  window.addEventListener('load', function () { window.setTimeout(function () { if (E.pruefen().length) SP.emit('save'); marke(); }, 0); });   // rückwirkend: was der geladene Stand belegt
  UI.erfolgWarte = function () { return warte.slice(); };   // für den Selbsttest
  UI.erfolgTakt = function (leeren) { if (leeren) { warte.length = 0; } frei = 0; naechste(); };

  /* ---------- Seite ---------- */
  let gruppe = 'campaign', frisch = [];
  function marke() { const b = $('menu-erfolge'), n = E.ungesehen().length; if (b) b.innerHTML = 'Achievements' + (n ? '<em class="erf-neu">' + n + ' new</em>' : ''); }
  SP.on('save', marke);
  const da = function (l) { return l.filter(function (a) { return E.hat(a.id); }).length; };
  const nummer = function (i) { const k = SP.LEVELS.length; return i < k ? String(i + 1) : '+' + (i - k + 1); };
  /* Abzeichen einer Mission: ihre Nummer in der gültigen Kampagne */
  const zeichen = function (a) { if (a.stand !== 'mission') return a.z; let n = a.z; SP.missionen().forEach(function (l, i) { if (l.id === a.m) n = nummer(i); }); return n; };
  function zeile(a) {
    const hat = E.hat(a.id), zu = a.g === 'secret' && !hat, f = E.fortschritt(a), teil = !hat && !zu && f[1] > 1;
    return '<li class="erf-k' + (hat ? ' da' : '') + (frisch.indexOf(a.id) >= 0 ? ' neu' : '') + '">' + gfx.abzeichen(zu ? 'frage' : zeichen(a), FARBE[a.g], hat) + '<div><b>' + (zu ? '???' : a.n) + (frisch.indexOf(a.id) >= 0 ? ' <em>New</em>' : '') + '</b><p>' + (zu ? 'A secret. You will know it when you do it.' : esc(E.text(a))) + '</p>' +
      (teil ? '<div class="erf-b" role="img" aria-label="' + zahl(f[0]) + ' of ' + zahl(f[1]) + '"><i style="width:' + (100 * f[0] / f[1]).toFixed(1) + '%"></i></div>' : '') +
      '<small>' + [teil ? zahl(f[0]) + ' / ' + zahl(f[1]) : '', zu ? '' : lohn(a)].filter(Boolean).join(' · ') + '</small></div>' + (hat ? '<i class="erf-ok" role="img" aria-label="unlocked">✓</i>' : '') + '</li>';
  }
  /* Medaillen aller Missionen mit Bestwert und Grenze für Gold */
  function medaillen() {
    const M = SP.MEDAILLEN;
    return '<section class="erf-m"><h3>Medals</h3><p class="dim">Win for bronze. Take fewer hits per minute for silver and gold; gold also means not being destroyed on the way.</p><ul>' + SP.missionen().map(function (l, i) {
      const art = E.medaille(l.id), r = E.rate(l.id), s = Math.min(10, l.stufe) - 1;
      return '<li' + (art ? '' : ' class="zu"') + '><b>' + nummer(i) + '</b>' + gfx.medaille(art) + '<span>' + (r === null ? '–' : r.toFixed(1)) + '</span><small>' + (art === 3 ? 'gold' : art === 2 ? '≤ ' + M.gold[s] : '≤ ' + M.silber[s]) + '</small></li>';
    }).join('') + '</ul></section>';
  }
  /* Titel: ein Knopf, jeder Tipp nimmt den nächsten freien (auch keinen) */
  const titel = function () { const t = E.titel(); return E.titelFrei().length ? '<button class="erf-t" data-act="erfTitel">Title: <b>' + (t ? SP.TITEL[t] : 'none') + '</b><small>tap to change</small></button>' : ''; };
  A.erfTitel = function () { const l = [''].concat(E.titelFrei()); SP.act.setzeTitel(l[(l.indexOf(E.titel()) + 1) % l.length]); SP.audio.play('equip'); };
  UI.views.erfolge = function () {
    const alle = E.liste(), G = SP.ERFOLG_GRUPPEN.map(function (g) { return { g: g, l: alle.filter(function (a) { return a.g === g.id; }) }; }).filter(function (x) { return x.l.length; });
    const jetzt = G.filter(function (x) { return x.g.id === gruppe; })[0] || G[0], n = da(alle);
    return '<div class="erf"><div class="erf-kopf"><b>' + n + ' / ' + alle.length + '</b><div class="erf-b"><i style="width:' + (100 * n / alle.length).toFixed(1) + '%"></i></div></div>' +
      titel() +
      '<div class="erf-g" role="tablist">' + G.map(function (x) {
        const neu = x.l.some(function (a) { return frisch.indexOf(a.id) >= 0; });
        return '<button role="tab" class="' + (x === jetzt ? 'on' : '') + '" style="--f:' + x.g.c + '" aria-selected="' + (x === jetzt) + '" data-act="erfGruppe" data-arg="' + x.g.id + '">' + x.g.n + '<small>' + da(x.l) + '/' + x.l.length + (neu ? ' <em></em>' : '') + '</small></button>';
      }).join('') + '</div><ul class="erf-l1">' + jetzt.l.map(zeile).join('') + '</ul>' + (jetzt.g.id === 'campaign' ? medaillen() : '') + '</div>';
  };
  UI.views.erfolge.after = function () { E.gesehen(); marke(); };
  A.erfGruppe = function (id) { gruppe = id; UI.render(); $('panel-body').scrollTop = 0; };
  const show = UI.show;
  UI.show = function (v) {
    if (v === 'erfolge') { frisch = E.ungesehen(); const a = frisch.length && E.nach(frisch[frisch.length - 1]); if (a) gruppe = a.g; $('erfolg').classList.remove('on'); }
    show(v);
  };

  /* ---------- Medaille auf der Tafel der Mission ---------- */
  const kampagne = UI.views.kampagne, kaNach = kampagne.after;
  UI.views.kampagne = function () {
    const L = SP.missionen();
    return kampagne().replace(/<button class="ka-t[^>]*data-act="kaWahl" data-arg="(\d+)"[^>]*>/g, function (t, i) {
      const l = L[+i], art = l ? E.medaille(l.id) : 0; if (!art) return t;
      return t.replace(/aria-label="([^"]*)"/, 'aria-label="$1, ' + SP.MEDAILLEN.name[art] + ' medal"') + '<span class="ka-med' + (+i > 8 ? ' zwei' : '') + '">' + gfx.medaille(art) + '</span>';
    });
  };
  Object.assign(UI.views.kampagne, kampagne); UI.views.kampagne.after = kaNach;

  /* ---------- Lackierungen im Hangar und bei den Schiffen des Händlers: unter dem großen Bild jedes eigenen Schiffs ---------- */
  const schiffe = UI.schiffe.html;
  function lacke(id) {
    const an = E.lackId(id), d = SP.SHIPS[id], feld = function (k, n, c, g, frei) {
      return '<button class="lk' + (an === k ? ' on' : '') + (frei ? '' : ' zu') + '" style="--c:' + c + ';--g:' + g + '" data-act="lack" data-arg="' + esc(id + '|' + k) + '" aria-pressed="' + (an === k) + '" aria-label="' + esc(n + (frei ? '' : ', locked')) + '"><i></i></button>';
    };
    return '<div class="lk-r" role="group" aria-label="Paint"><p>Paint: <b>' + (an ? SP.LACKE[an].n : 'Factory') + '</b></p><div>' + feld('', 'Factory', d.color, d.color, true) + Object.keys(SP.LACKE).map(function (k) { const l = SP.LACKE[k]; return feld(k, l.n, l.c, l.g, E.lackFrei(k)); }).join('') + '</div></div>';
  }
  UI.schiffe.html = function () {
    const h = schiffe(), m = /hg-big" data-ship="([^"]+)"/.exec(h); if (!m || !SP.has(SP.root.ships, m[1])) return h;
    return h.replace('<p class="hg-role">', function (t) { return lacke(m[1]) + t; });
  };
  A.lack = function (arg) {
    const p = arg.split('|'), a = p[1] && E.lackVon(p[1]);
    if (p[1] && !E.lackFrei(p[1])) { SP.audio.play('error'); UI.toast(SP.LACKE[p[1]].n + ': unlock “' + a.n + '”'); return; }
    if (SP.act.lackieren(p[0], p[1]).ok) SP.audio.play('equip');
  };
})();
