/* Der Händler der Werkstatt (SP.ui.bench): Basiswaffen, entdeckte Rezepte als fertige Waffen mit Gesamtpreis,
   Werkbank zum Kombinieren von Hand, Regal der unentdeckten Rezepte und Verkaufsfläche. workshop.js bindet das in den
   Reiter „Händler" ein und reicht Ablegen und Auswahl hierher weiter.
   Hier stehen keine Waffenregeln: gefragt wird SP.combine(a, b), SP.breakdown(k) und SP.quote(ziel) (js/model/recipes.js).
   Geändert wird der Spielstand nur über die Handlungen (SP.act).
   Die Werkbank ist ein Forschungslabor: Zutaten sind Waffenarten, Probieren kostet und verbraucht nichts. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions;
  const btn = H.btn, cr = H.cr, num = H.num, esc = H.esc, toast = UI.toast;
  const B = UI.bench = {};
  /* Zustand der Werkbank: a, b = Zutaten (Kennungen) · lvl = gewählte Stufe (0 = Vorschlag) · auch = ausgerüstete Waffen dürfen
     verbraucht werden · neu = eben entdeckt (zeigt den Probeschuss) · frisch = seit dem Öffnen entdeckt · liste = Reihenfolge der Kacheln, solange sie offen ist, zahl = so viele davon stehen im Raster · art, such = Filter ·
     Übrige:
     shop = Bereich des Händlers: 'waffen' (Basiswaffen, Geräte) | 'meine' (entdeckte Rezepte) | 'rezepte' (neue Rezepte) | 'bank' (Werkbank) | 'verkauf' ·
     pick = unter „Meine Rezepte" gewähltes Rezept { id, lvl } · mit = Filter dort: nur Rezepte mit dieser Basiswaffe ('' = alle) · sell = zum Verkauf vorgemerkt ("w|<Waffe>" oder "u|<Upgrade>") ·
     base = angetippte Basiswaffe, offer = angetipptes neues Rezept: das Blatt darunter zeigt den Probeschuss und den Kaufknopf ·
     reihe = Reihenfolge der neuen Rezepte, solange dieser Bereich offen ist · kauf = dort eben gekaufte: sie bleiben mit Haken an ihrem Platz stehen */
  const S = { a: null, b: null, lvl: 0, auch: false, neu: null, frisch: [], liste: null, art: '', such: '', zahl: 48, sell: null, shop: 'waffen', pick: null, mit: '', base: null, offer: null, regal: 'waffen', reihe: [], kauf: [] };

  function M(k) { return SP.MODULES[SP.parseKey(k).id]; }
  function wname(k) { const p = SP.parseKey(k); return SP.MODULES[p.id].name.replace(/\u00ad/g, '') + ' ' + p.lvl; }
  function plain(n) { return n.replace(/\u00ad/g, ''); }
  function icon(k) { return '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas>'; }
  function tname(n) { return H.tname(n); }
  function shy(n) { return H.shy(n); }
  function filled() { return SP.save.slots.filter(Boolean).length; }
  function redraw() { UI.render(); }   // die Rollhöhe der Raster hält workshop.js
  function wsSel() { const v = UI.ws.sel(); return v && (v.charAt(0) === 'w' || v.charAt(0) === 'u') ? v : null; }

  /* Zustand bereinigen: was nicht mehr im Lager liegt, verschwindet von der Werkbank und aus der Verkaufsvormerkung. */
  B.tidy = function () {
    if (S.a && !SP.isPart(S.a)) S.a = null;
    if (S.b && !SP.isPart(S.b)) S.b = null;
    if (!S.a && S.b) { S.a = S.b; S.b = null; }
    if (S.base && SP.MODULES[S.base].unlock > SP.completedCount()) S.base = null;
    if (S.shop === 'rezepte' && SP.offer().indexOf(S.offer) < 0 && S.kauf.indexOf(S.offer) < 0) S.offer = SP.offer()[0] || null;
    if (S.pick && !(SP.knows(S.pick.id) || SP.dev())) S.pick = null;
    if (S.sell && (S.sell.charAt(0) === 'w' ? SP.invCount(S.sell.slice(2)) < 1 : !SP.save.ups[S.sell.slice(2)])) S.sell = null;
  };
  B.shop = function (v) {
    if (v !== S.shop) fort();
    if (v === 'geraete') { S.shop = 'waffen'; S.regal = v; S.base = null; return; }
    if (v === 'waffen') S.regal = v;
    if (v === 'waffen' || v === 'meine' || v === 'bank' || v === 'rezepte' || v === 'verkauf') S.shop = v;
  };
  /* Bereich verlassen: beim nächsten Öffnen wird neu geordnet, der Filter der Werkbank ist weg */
  function fort() { S.reihe = S.kauf = []; S.liste = null; S.frisch = []; S.neu = null; S.art = S.such = ''; S.zahl = SEITE; }
  B.shelf = function () { S.base = null; fort(); };   // Reiter gewechselt: die angetippte Basiswaffe ist abgelegt
  /* Angetipptes im Händler: ändert es sich, rückt die Kachel ins Bild, sonst bleibt die Rollhöhe */
  B.mark = function () { return [S.shop, S.base, S.offer, S.pick && S.pick.id, S.sell].join(); };
  /* Neue Rezepte in fester Reihenfolge: Gekauftes behält seinen Platz, Nachgerücktes kommt ans Ende. */
  function fresh() {
    const o = SP.offer(), l = S.reihe.filter(function (id) { return o.indexOf(id) >= 0 || S.kauf.indexOf(id) >= 0; });
    return (S.reihe = l.concat(o.filter(function (id) { return l.indexOf(id) < 0; })));
  }
  B.state = function () { return { a: S.a, b: S.b, last: UI.fit.state(), get lvl() { return result() ? level() : 0; },   // teuer, darum nur auf Nachfrage
     auch: S.auch, shop: S.shop, sell: S.sell, pick: S.pick, mit: S.mit, base: S.base, offer: S.offer }; };
  /* Legt beide Zutaten auf, ohne zu forschen (Rücknahme, Entwicklerparameter ?bank=a,b). */
  B.set = function (a, b) { S.a = idOf(a); S.b = idOf(b); loose(); if (S.shop !== 'bank') { fort(); S.shop = 'bank'; } B.tidy(); };

  /* ---------- Werkbank ----------
     Zutaten sind Waffenarten ohne Stufe (SP.parts): alles je Besessene und jedes bekannte Rezept. Zwei aufgelegt heißt probiert
     (SP.act.research, kostenlos); gebaut wird danach auf der gewählten Stufe (SP.labQuote, SP.act.labBuild). */
  function idOf(x) { const id = x ? String(x).split(':')[0] : ''; return SP.has(SP.MODULES, id) ? id : null; }
  function nm(id) { return plain(SP.MODULES[id].name); }
  function result() { return S.a && S.b ? S.a === S.b ? S.a : SP.pairState(S.a, S.b) === 'known' ? SP.fusionOf(S.a, S.b) : null : null; }
  function level() { return S.lvl || SP.labBest(S.a, S.b, S.auch); }
  function loose() { S.lvl = 0; S.auch = false; S.neu = null; }
  /* Legt die Zutat k (Kennung oder Waffenschlüssel) in die Fassung which ('a' | 'b'; ohne Angabe in die erste freie, sind beide
     belegt in B: so lassen sich zu A viele Partner nacheinander probieren). Liegen beide, wird sofort geforscht. */
  B.put = function (k, which) {
    const id = idOf(k);
    if (!id || !SP.isPart(id)) return false;
    if (which !== 'a' && which !== 'b') which = !S.a ? 'a' : 'b';
    if (which === 'b' && !S.a) which = 'a';
    S[which] = id; S.shop = 'bank'; loose();
    if (S.b) probe(); else SP.audio.play('equip');
    redraw();
    return true;
  };
  /* Beide Zutaten probieren. Neu entdeckt: Ereignis, danach zeigt die Werkbank den Probeschuss. */
  function probe() {
    const known = SP.pairState(S.a, S.b), r = SP.act.research(S.a, S.b);
    if (!r.ok) { SP.audio.play('error'); return; }
    if (!r.fresh) { SP.audio.play('equip'); if (!known) S.neu = r.id; return; }
    S.neu = r.id; S.frisch.unshift(r.id);
    SP.audio.play('fuse', { delay: 0.1 }); SP.audio.play('pickUp', { delay: 0.75 });
    const parts = [S.a + ':1', S.b + ':1'];
    redraw();
    UI.halle.fusion({ parts: parts, key: r.id + ':1', fresh: true, orte: UI.halle.wo(parts) });
  }
  function socket(which) {
    const id = S[which], d = id && SP.MODULES[id], T = which.toUpperCase();
    return '<button class="b-sock' + (id ? ' full' : '') + '" style="--tint:' + esc(id ? d.color : '#4dd8ff') + '" data-act="benchSock" data-arg="' + which + '" data-drop="b|' + which + '"' +
      ' aria-label="Zutat ' + T + ': ' + (id ? esc(nm(id)) + ' – antippen legt zurück' : 'leer') + '"><i class="b-tag">' + T + '</i>' +
      (id ? icon(id + ':1') + '<span class="b-name">' + shy(d.name) + '</span>' : '<b class="plus">+</b><span class="b-name dim">Zutat</span>') + '</button>';
  }
  function outBox(state, k, label) {
    const p = k && SP.parseKey(k);
    return '<div class="b-out s-' + state + '" style="--tint:' + esc(k ? SP.MODULES[p.id].color : '#4dd8ff') + '">' +
      (state === 'bad' ? '<b class="q x">✕</b>' : k ? icon(k) + '<i class="b-lv' + (p.lvl > 1 ? '' : ' eins') + '">' + p.lvl + '</i>' : '<b class="q' + (state === 'unknown' ? '' : ' idle') + '">?</b>') +
      '<span class="b-name' + (k ? '' : ' dim') + '">' + shy(label) + '</span></div>';
  }
  function eingebaut(q) { return q.uses.some(function (u) { return u.n > SP.spareCount(u.key); }); }
  function chip(act, label, on) { return '<button class="b-chip' + (on ? ' on' : '') + '" data-act="' + act + '"' + (on === undefined ? '' : ' aria-pressed="' + on + '"') + '>' + label + '</button>'; }
  /* Was das Bauen verbraucht und kostet, darunter die Wahlmöglichkeiten */
  function buildText(out, lvl, q) {
    const hoch = SP.labBest(S.a, S.b, true), min = S.a === S.b ? 2 : 1;
    const nutzt = !S.auch && [lvl, hoch].some(function (l) { const m = SP.labQuote(S.a, S.b, l, true), o = SP.labQuote(S.a, S.b, l); return eingebaut(m) && (!o.ok || m.price < o.price); });
    const weg = q.uses.map(function (u) { return many(u.n) + wname(u.key) + (u.n > SP.spareCount(u.key) ? ' (am Schiff)' : ''); }).join(', '), dazu = q.buys.map(function (b) { return many(b.n) + nm(b.id); }).join(', '), spaet = q.why === 'locked' && opens(S.b).n > opens(S.a).n ? S.b : S.a, why = whyText(q, spaet);   // gebaut wird aus genau diesen Zutaten
    const row = [weg ? 'Verbraucht: <b>' + weg + '</b>' : '', dazu ? 'Kauft dazu: ' + dazu : '', why ? '<span class="warn">' + why + '</span>' : ''].filter(Boolean).join('<br>');
    return '<span class="b-zeile">' + row + '</span><span class="b-chips">' + (S.neu === out ? '' : chip('tryOut" data-arg="' + SP.key(out, lvl), '▶ Testen')) + (lvl > min ? chip('benchLow', 'Stufe ' + min) : '') + (nutzt || S.auch ? chip('benchAuch', 'Vom Schiff', S.auch) : '') + chip('benchOn', 'Weiter ▸') + '</span>';
  }
  /* Der Zustand der Werkbank als { out, msg, cls, acts } */
  function view() {
    const off = '';   // nichts zu bauen: die Knopfzeile entfällt, die Zutaten bekommen ihren Platz
    if (!S.a) return { out: outBox('idle', null, 'Ergebnis'), cls: '', msg: 'Zwei Zutaten antippen. Probieren kostet nichts.', acts: off };
    if (!S.b) return { out: outBox('idle', null, 'Ergebnis'), cls: '', msg: 'Und die zweite?' + (SP.parts().some(function (x) { return x !== S.a && SP.pairState(S.a, x) === 'known'; }) ? ' <span class="dim"><b class="ok">✓</b> kennst du schon</span>' : ''), acts: off };
    const id = result();
    if (!id) return SP.pairState(S.a, S.b) === 'nix' ? { out: outBox('bad', null, 'Ergebnis'), cls: 'warn', msg: 'Kombination nicht möglich', acts: off }
      : { out: outBox('unknown', null, 'Ergebnis'), cls: '', msg: 'Was entsteht?', acts: btn('benchTry', '', 'Ausprobieren', 'pri') };
    const lvl = level(), k = SP.key(id, lvl), q = SP.labQuote(S.a, S.b, lvl, S.auch), f = H.fuell(k, -1), text = '<span class="wbars kurz">' + [['Wucht', 'wucht'], ['Tempo', 'tempo'], ['Hitze', 'hitze']].map(function (x) { return H.bar(x[0], f[x[1]], x[1]); }).join('') + '</span>' + buildText(id, lvl, q), min = S.a === S.b ? 2 : 1;
    return { out: outBox('known', k, SP.MODULES[id].name), cls: 'bau', msg: S.neu === id ? '<span class="b-neu">' + H.peek(k) + '<span class="grow"><b class="ok">Neu entdeckt</b><br>' + text + '</span></span>' : text,
      acts: btn('benchLvl', '-1', '−', 'b-step', lvl <= min) + '<span class="b-plv">Stufe <b>' + lvl + '</b></span>' + btn('benchLvl', '1', '+', 'b-step', lvl >= SP.WEAPON_MAX_LVL) +
        btn('benchGo', '', q.why === 'stage' ? 'Bis Stufe ' + SP.dealerCap() : q.why === 'stock' ? 'Ausverkauft' : q.why === 'locked' ? 'Noch gesperrt' : q.why === 'closed' ? 'Händler zu' : 'Bauen' + (q.price ? ' ' + cr(q.price) : ''), 'pri', !q.ok) };
  }
  /* Zutaten verschiedener Stufe im Lager: je möglicher Stufe eine Zeile mit Verbrauch und Preis */
  function mixText(q, id) {
    const weg = q.uses.map(function (u) { return many(u.n) + wname(u.key); }).join(', '), dazu = q.buys.map(function (b) { return many(b.n) + nm(b.id); }).join(', '), why = whyText(q, id);
    return (weg ? 'Verbraucht: ' + weg : '') + (why ? '<br><span class="warn">' + why + '</span>' : dazu ? '<br>Kauft dazu: ' + dazu : '');
  }
  B.mixHtml = function (a, b) {
    return '<span class="mix">' + SP.mixOptions(a, b).map(function (o, i) {
      return '<span class="mix-r"><span class="mix-t"><b>Stufe ' + o.lvl + '</b><small>' + mixText(o.q, SP.parseKey(o.key).id) + '</small></span>' +
        btn('mixGo', o.lvl, 'Bauen' + (o.q.price ? ' ' + cr(o.q.price) : ''), i ? '' : 'pri', !o.q.ok) + '</span>';
    }).join('') + '</span>';
  };
  /* Zutaten in Anzeigereihenfolge: eben Entdecktes, zuletzt Benutztes, im Lager Vorhandenes, der Rest. Sie steht fest, solange
     die Werkbank offen ist (S.liste) – beim Durchprobieren rückt keine Kachel unter dem Finger weg. */
  function parts() {
    const all = SP.parts(), used = SP.save.used || [], own = stock(), da = {}, alt = {}, rank = function (id) { const u = used.indexOf(id); return u >= 0 ? u : own[id] ? 50 : 99; };
    if (!S.liste) S.liste = all.map(function (id, i) { return { id: id, r: rank(id), i: i }; }).sort(function (x, y) { return x.r - y.r || x.i - y.i; }).map(function (x) { return x.id; });
    all.forEach(function (id) { da[id] = 1; }); S.liste = S.liste.filter(function (id) { return da[id]; });
    S.liste.forEach(function (id) { alt[id] = 1; });
    return (S.liste = all.filter(function (id) { return !alt[id]; }).concat(S.liste));
  }
  function stock() { const o = {}; Object.keys(SP.save.inv).forEach(function (k) { const p = SP.parseKey(k); if (p) o[p.id] = (o[p.id] || 0) + SP.invCount(k); }); return o; }
  const ARTEN = [['', 'Alle'], ['traeger', 'Träger'], ['roh', 'Rohstoffe'], ['form', 'Formgeber'], ['rezept', 'Rezepte']];
  function passt(id) { return (!S.art || (SP.recipeOf(id) ? 'rezept' : SP.MODULES[id].art) === S.art) && (!S.such || nm(id).toLowerCase().indexOf(S.such.trim().toLowerCase()) >= 0); }
  function filterBar(list) {
    if (list.length < FILTER_AB) { S.art = S.such = ''; return ''; }
    return '<div class="b-fil"><input id="b-such" type="search" placeholder="Suchen" aria-label="Zutat suchen" autocomplete="off" value="' + esc(S.such) + '">' + ARTEN.filter(function (a) { return !a[0] || list.some(function (id) { return (SP.recipeOf(id) ? 'rezept' : SP.MODULES[id].art) === a[0]; }); }).map(function (a) {
      return '<button class="b-chip' + (S.art === a[0] ? ' on' : '') + '" data-act="benchArt" data-arg="' + a[0] + '" aria-pressed="' + (S.art === a[0]) + '">' + a[1] + '</button>';
    }).join('') + '</div>';
  }
  /* Liegt A schon, trägt eine Kachel nur, was der Spieler schon weiß: ✓ Ergebnis bekannt, ✕ vergeblich probiert. Ihr Name bleibt stehen.
     Unprobiertes bleibt ohne jeden Hinweis (keine Tipps). ×n = so viele liegen im Lager, auf welcher Stufe auch immer. */
  const SEITE = 48;   // so viele Kacheln stehen zuerst da; beim Rollen kommen weitere dazu (es können mehrere Hundert sein)
  function grid(list) {
    const own = stock(), zeig = list.filter(passt);
    return (zeig.length ? '<div class="inv b-grid" data-n="' + zeig.length + '">' + zeig.slice(0, S.zahl).map(function (id) { return zutat(id, own); }).join('') + '</div>' : '<p class="dim small hint b-leer">Nichts gefunden.</p>');
  }
  function zutat(id, own) {
    const d = SP.MODULES[id], w = S.a ? SP.pairState(S.a, id) : '', on = S.a === id || S.b === id;
    const kennt = w === 'known', nix = w === 'nix';
    return '<button class="tile shop' + (nix ? ' nix' : '') + (on ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="benchTile" data-arg="' + id + '" data-drag="z|' + id + '" title="' + esc(nm(id)) + (own[id] ? ', ' + own[id] + ' im Lager' : '') + (kennt ? ', ergibt ' + esc(nm(SP.fusionOf(S.a, id))) : nix ? ', geht nicht' : '') + '">' +
      icon(id + ':1') + (kennt || nix ? '<span class="t-lv t-weiss' + (nix ? ' x' : '') + '">' + (nix ? '✕' : '✓') + '</span>' : '') + (own[id] ? '<span class="t-n">×' + own[id] + '</span>' : '') + (S.frisch.indexOf(id) >= 0 ? '<span class="t-neu">Neu</span>' : '') + H.traitTag(id + ':1') + tname(d.name) + '</button>';
  }
  /* Nur das Raster neu (Suche) bzw. weitere Kacheln anhängen (Rollen) – das Suchfeld behält Eingabe und Tastatur */
  function gridNeu() { const z = document.querySelector('.b-scroll.zutaten'); if (z) { z.innerHTML = grid(parts()); z.scrollTop = 0; UI.lager.icons(z); } }
  function mehr(z) {
    const g = z.querySelector('.b-grid, .recs.built'); if (!g || S.zahl >= +g.dataset.n || z.scrollTop + z.clientHeight < z.scrollHeight - 300) return;
    const own = stock(), box = document.createElement('div');
    box.innerHTML = (S.shop === 'meine' ? found().filter(mitBaustein).slice(S.zahl, S.zahl + SEITE).map(rezept) : parts().filter(passt).slice(S.zahl, S.zahl + SEITE).map(function (id) { return zutat(id, own); })).join('');
    S.zahl += SEITE; UI.lager.icons(box); while (box.firstChild) g.appendChild(box.firstChild);
  }
  function bankHtml() {
    const list = parts(), bar = filterBar(list), v = view();
    return '<div class="bench"><div class="b-row">' + socket('a') + '<i class="b-op">+</i>' + socket('b') + '<i class="b-op arrow">▶</i>' + v.out + '</div>' +
      '<div class="b-msg ' + v.cls + '" role="status">' + v.msg + '</div></div>' + bar + '<div class="b-scroll zutaten">' + grid(list) + '</div>' + (v.acts ? '<div class="b-act">' + v.acts + '</div>' : '');
  }

  /* ---------- Meine Rezepte: Entdecktes als fertige Waffen ---------- */
  function many(n) { return n > 1 ? n + '× ' : ''; }
  /* Preisangabe auf der Kachel: „◈ 2 400", „aus dem Lager" (nichts zu kaufen); gemischt „◈ 1 200" mit der Marke „+ Lager"
     (in einer Zeile passt das am Handy nicht auf die Kachel) */
  function tag(q, id) {
    if (!q.ok && q.why !== 'credits') return q.why === 'locked' ? 'ab Mission ' + opens(id).n : H.warum(q);
    return q.price === 0 ? 'aus dem Lager' : cr(q.price);
  }
  /* Ab welcher Mission der Händler alle Basiswaffen eines Rezepts führt (Mission n = n-1 geschafft) und welche zuletzt kommt:
     auf dem Weg, der am frühesten offen ist. Was frei im Lager liegt, zählt nur mit, wenn sonst nichts fehlt. */
  function opens(id) {
    const need = function (x, stock) {
      if (stock && x !== id && SP.spareCount(x + ':1') > 0) return { n: 0, id: x };
      if (!SP.MODULES[x].from) return { n: SP.MODULES[x].unlock + 1, id: x };
      return SP.fusionRoutes(x).map(function (r) { const a = need(r[0], stock), b = need(r[1], stock); return b.n > a.n ? b : a; }).reduce(function (o, q) { return q.n < o.n ? q : o; });
    };
    const q = need(id, true);
    return q.n > SP.completedCount() + 1 ? q : need(id, false);
  }
  /* Absage des Händlers als Satz ohne Punkt; '' = anderer Grund */
  B.dealerText = function (why) {
    const last = SP.completedCount() >= SP.DEALER.cap.length - 1;   // mehr gibt der Händler nicht mehr her
    return why === 'closed' ? 'Händler erst nach der Mission wieder offen' : why === 'stage' ? 'Händler liefert bis Stufe ' + SP.dealerCap() + (last ? ' – höhere Stufen nur aus Funden' : ' – mehr nach weiteren Missionen oder aus Funden') : why === 'stock' ? 'Beim Händler ausverkauft' + (last ? '' : ' – Nachschub nach weiteren Missionen') : '';
  };
  function whyText(q, id) {
    return q.ok ? '' : q.why === 'credits' ? 'Dafür fehlen ' + cr(q.price - SP.save.credits) + '.' : q.why === 'locked' ? (id ? plain(SP.MODULES[opens(id).id].name) + ' gibt es beim Händler ab Mission ' + opens(id).n + '.' : 'Eine Basiswaffe dafür gibt es beim Händler noch nicht.') :
      q.why === 'closed' ? 'Dafür reicht dein Lager nicht.' : B.dealerText(q.why) ? B.dealerText(q.why) + '.' : q.why === 'max' ? 'Höchste Stufe erreicht.' : 'Das geht gerade nicht.';
  }
  /* Was ein Angebot verbraucht und kauft, als Satz. */
  B.quoteText = function (q, id) {
    const parts = [];
    if (q.uses.length) parts.push('Aus dem Lager: <b>' + q.uses.map(function (u) { return many(u.n) + (u.up ? SP.WUP[u.up].short : wname(u.key)); }).join(', ') + '</b>');
    if (q.buys.length) parts.push('Kauft dazu: <b>' + q.buys.map(function (b) { return many(b.n) + (b.up ? SP.WUP[b.up].short : plain(SP.MODULES[b.id].name)) + ' ' + cr(b.price); }).join(', ') + '</b>');
    const w = whyText(q, id);
    return parts.join(' · ') + (w ? ' <span class="warn">' + w + '</span>' : '');
  };
  /* Entdeckte Rezepte, das zuletzt entdeckte zuerst: save.recipes hält die Reihenfolge des Entdeckens, auch über das Speichern. */
  function found() { return Object.keys(SP.save.recipes).filter(function (id) { return SP.recipeOf(id) && SP.knows(id); }).reverse(); }
  const FILTER_AB = 9;   // ab so vielen Rezepten erscheint der Filter
  function filterHtml(list) {
    if (list.length < FILTER_AB) { S.mit = ''; return ''; }
    const n = {};
    list.forEach(function (id) { SP.MODULES[id].from.forEach(function (b, i, a) { if (a.indexOf(b) === i) n[b] = (n[b] || 0) + 1; }); });
    if (!n[S.mit]) S.mit = '';
    return '<label class="b-mit"><span>Baustein</span><select id="mit" data-mit><option value="">Alle</option>' + Object.keys(SP.MODULES).filter(function (b) { return n[b]; }).map(function (b) {
      return '<option value="' + esc(b) + '"' + (S.mit === b ? ' selected' : '') + '>' + esc(plain(SP.MODULES[b].name)) + ' (' + n[b] + ')</option>';
    }).join('') + '</select></label>';
  }
  function builtHtml() {
    const all = SP.recipeList(), known = found(), finds = SP.knownFinds().length, filter = filterHtml(known);
    let h = ('<div class="b-top' + (filter || finds ? '' : ' sr') + '"><p class="b-count"><b>' + (known.length - finds) + '</b> von ' + all.length + (finds ? ' · <b>' + finds + '</b> eigene' + (finds > 1 ? ' Funde' : 'r Fund') : '') + '</p>' + filter + '</div>');
    if (!known.length) return h + '<p class="dim small hint">Probiere auf der Werkbank zwei Zutaten. Was du entdeckst, bleibt für immer hier.</p>';
    const zeig = known.filter(mitBaustein);
    return h + '<div class="inv recs built" data-n="' + zeig.length + '">' + zeig.slice(0, S.zahl).map(rezept).join('') + '</div>';
  }
  function mitBaustein(id) { return !S.mit || SP.MODULES[id].from.indexOf(S.mit) >= 0; }
  function rezept(id) {
    const d = SP.MODULES[id], q = SP.quote({ make: id + ':1' });
    return '<button class="tile shop' + (q.ok ? '' : ' none') + (S.pick && S.pick.id === id ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="pickRecipe" data-arg="' + esc(id) + '" title="' + esc(plain(d.name) + ': ' + d.desc) + '">' +
      icon(id + ':1') + (id === found()[0] ? '<span class="t-neu">Neu</span>' : '') + tname(d.name) + '<span class="t-price' + (q.price ? ' still' : '') + '">' + (q.ok && !q.price ? 'im Lager' : tag(q, id)) + '</span></button>';
  }
  function devHtml() {
    if (!SP.dev()) return '';
    return '<h4>Alle Rezepte (Entwickler)</h4><p class="dim small hint">Nur im Entwicklermodus (Menü „Optionen"). Antippen legt die Waffe auf Stufe 1 ohne Zutaten ins Lager – das Rezept ist damit entdeckt.</p><div class="inv recs devall">' +
      SP.recipeList().map(function (id) {
        const d = SP.MODULES[id];
        return '<button class="tile shop' + (SP.knows(id) ? '' : ' unk') + '" style="--tint:' + esc(d.color) + '" data-act="devRecipe" data-arg="' + esc(id) + '" title="' + esc(plain(d.name) + ': ' + d.desc) + '">' +
          icon(id + ':1') + tname(d.name) + '<span class="t-price">+ ins Lager</span></button>';
      }).join('') + '</div>';
  }
  /* Blatt unter dem Regal: Probefenster, Name, Balken, Hauptknopf. extra = Zeile darunter, acts = Knöpfe */
  function pickSheet(k, close, extra, acts) {
    const d = SP.MODULES[SP.parseKey(k).id];
    UI.sheet.at('pick|' + k);
    return '<div class="b-pick' + UI.sheet.cls() + '" style="--tint:' + esc(d.color) + '">' + (close ? '<button class="x" data-act="' + close + '" aria-label="Schließen">✕</button>' : '') + '<div class="w-top">' + H.peek(k) +
      '<div class="grow"><h3>' + plain(d.name) + '</h3>' + H.bars(k) + '</div></div>' + extra + H.traitList(k) + '<p class="dim d-only">' + d.desc + '</p><div class="b-act">' + acts + '</div>' + UI.sheet.foot(false) + '</div>';
  }
  /* Rezept gewählt: Stufe wählen und bauen lassen; was dafür aus dem Lager kommt und was gekauft wird, steht unter „Details". */
  function pickHtml() {
    if (!S.pick) return '';
    const id = S.pick.id, lvl = S.pick.lvl, k = SP.key(id, lvl), q = SP.quote({ make: k }), why = whyText(q, id);
    return pickSheet(k, 'pickClose', (why ? '<p class="b-msg warn" role="status">' + why + '</p>' : '') + '<p class="b-msg d-only">' + B.quoteText(q, id) + '</p>',
      btn('pickLvl', '-1', '−', 'b-step', lvl <= 1) + '<span class="b-plv">Stufe <b>' + lvl + '</b></span>' + btn('pickLvl', '1', '+', 'b-step', lvl >= SP.WEAPON_MAX_LVL) +
      btn('pickBuild', '', q.why === 'locked' ? 'Ab Mission ' + opens(id).n : q.why === 'stage' ? 'Bis Stufe ' + SP.dealerCap() : q.why === 'stock' ? 'Ausverkauft' : 'Bauen ' + (q.price ? cr(q.price) : '· aus dem Lager'), 'pri', !q.ok));
  }
  function baseHtml() {
    const d = S.base && SP.MODULES[S.base];
    if (!d) return '';
    const price = SP.unitPrice(S.base, 1);   // jedes weitere Stück wird teurer; null = bis zur nächsten Mission ausverkauft
    return pickSheet(S.base + ':1', 'pickBaseOff', '<p class="dim d-only">Jedes weitere Stück derselben Waffe wird teurer. Der Händler liefert bis Stufe ' + SP.dealerCap() + ', nach weiteren Missionen mehr.</p>',
      btn('buyW', S.base, price === null ? 'Ausverkauft' : 'Kaufen ' + cr(price), 'pri', price === null || SP.save.credits < price));
  }

  /* ---------- Händler: Regal „Rezepte" und Verkaufsfläche ---------- */
  function sellInfo() {
    const armed = !!S.sell, v = S.sell || wsSel();
    if (!v) return null;
    const up = v.charAt(0) === 'u', k = v.slice(2);
    if (up ? !SP.save.ups[k] : SP.invCount(k) < 1) return null;
    return { v: v, armed: armed, name: up ? SP.WUP[k].name : wname(k), gain: up ? SP.UP_SELL : SP.sellValue(k), tint: up ? SP.WUP[k].color : M(k).color };
  }
  function zoneHtml(mode) {
    const i = sellInfo();
    return '<button id="sellzone" class="sellzone' + (i ? i.armed ? ' armed' : ' offer' : '') + '" data-drop="sell" data-act="sellZone"' + (i ? ' style="--tint:' + esc(i.tint) + '"' : '') + '>' +
      (i ? '<b>' + i.name + ' verkaufen ' + cr(i.gain) + '</b><small>' + (i.armed ? 'Zum Verkaufen hier tippen' : 'Antippen, dann bestätigen') + '</small>'
         : '<b>Hier verkaufen</b><small>' + (mode === 'wide' ? 'Links antippen, dann hier' : 'Unten antippen, dann hier') + '</small>') + '</button>';
  }
  /* Inhalt des Reiters „Händler": Waffen | Rezepte | Werkbank | Verkauf; unter „Rezepte" stehen die eigenen zuerst, daneben
     das Angebot neuer. weapons = das Regal der Basiswaffen und Geräte (workshop.js) */
  B.shopHtml = function (mode, weapons, gear) {
    const s = SP.save, offer = S.shop === 'rezepte' ? fresh() : [], price = SP.RECIPE_PRICE, got = S.kauf.indexOf(S.offer) >= 0, rec = S.shop === 'meine' || S.shop === 'rezepte';
    const seg = function (v, label, on, cls) { return '<button class="b-seg' + (cls || '') + (on ? ' on' : '') + '" data-act="shopSub" data-arg="' + v + '" aria-pressed="' + on + '">' + label + '</button>'; };
    const shut = UI.closedHtml();   // zwischen zwei Etappen: nur Bauen aus dem eigenen Lager (station.js)
    if (shut) {
      if (S.shop !== 'meine') S.shop = 'bank';
      return shut + '<div class="b-segs">' + seg('bank', 'Werkbank', S.shop === 'bank') + seg('meine', 'Rezepte', S.shop === 'meine') + '</div>' + (S.shop === 'bank' ? bankHtml(mode) : '<div class="b-scroll shop">' + builtHtml() + '</div>' + pickHtml());
    }
    let h = '<div class="b-segs">' + seg('waffen', 'Kaufen', S.shop === 'waffen') + seg('meine', 'Rezepte', rec) + seg('bank', 'Werkbank', S.shop === 'bank') + seg('verkauf', 'Verkauf', S.shop === 'verkauf') + '</div>';
    if (rec) h += '<div class="b-segs zwei">' + seg('meine', 'Meine', S.shop === 'meine', ' klein') + seg('rezepte', 'Neue', S.shop === 'rezepte', ' klein') + '</div>';
    if (S.shop === 'bank') return h + bankHtml();
    if (S.shop === 'waffen') {   // zwei Regale, eines offen; Rohstoffe und Formgeber stehen bei den Waffen und tragen ihr Zeichen
      const g = S.regal === 'geraete';
      return h + '<div class="b-segs zwei">' + seg('waffen', 'Waffen', !g, ' klein') + seg('geraete', 'Geräte', g, ' klein') + '</div><div class="b-scroll shop"><div class="regal' + (g ? ' zu' : '') + '">' + weapons + '</div><div class="regal' + (g ? '' : ' zu') + '">' + gear + '</div></div>' + (g ? '' : baseHtml());
    }
    if (S.shop === 'meine') return h + '<div class="b-scroll shop">' + builtHtml() + devHtml() + '</div>' + pickHtml();
    h += '<div class="b-scroll">';
    if (S.shop === 'rezepte') return h + (offer.length ? '<div class="inv recs">' + offer.map(function (id) {
        const d = SP.MODULES[id], da = S.kauf.indexOf(id) >= 0;
        return '<button class="tile rcp' + (da ? ' da' : '') + (S.offer === id ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="pickOffer" data-arg="' + esc(id) + '" title="' + esc(plain(d.name)) + '">' + icon(id + ':1') + (da ? '<span class="t-da" aria-label="gekauft">✓</span>' : '') + tname(d.name) + '</button>';
      }).join('') + '</div></div>' + pickSheet(S.offer + ':1', '', '', got ? '<span class="b-da ok" role="status">✓ Gekauft</span>' + btn('showRecipe', S.offer, 'Bauen ▸') : btn('buyRecipe', S.offer, 'Rezept kaufen ' + cr(price), 'pri', s.credits < price))
      : '<p class="dim hint">' + (SP.recipeList().length > SP.knownRecipes().length ? 'Nach dem nächsten Flug gibt es neue.' : 'Du kennst alle Rezepte des Händlers.') + '</p></div>');
    h += zoneHtml(mode);
    if (mode !== 'wide') {
      h += '<div class="inv sellgrid">' + Object.keys(s.inv).map(function (k) {
        const p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k];
        return '<button class="tile shop' + (S.sell === 'w|' + k ? ' sel' : '') + '" style="--tint:' + esc(d.color) + ';--l:' + p.lvl + '" data-act="sellTile" data-arg="w|' + esc(k) + '" data-drag="w|' + esc(k) + '" title="' + esc(d.name) + '">' +
          icon(k) + '<span class="t-lv' + (p.lvl > 1 ? '' : ' eins') + '">' + p.lvl + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') + (SP.freeCount(k) < n ? '<span class="t-eq" title="ausgerüstet">●</span>' : '') + tname(d.name) + '<span class="t-price">' + cr(SP.sellValue(k)) + '</span></button>';
      }).join('') + Object.keys(SP.WUP).filter(function (u) { return s.ups[u] > 0; }).map(function (u) {
        const d = SP.WUP[u];
        return '<button class="tile shop up' + (S.sell === 'u|' + u ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="sellTile" data-arg="u|' + esc(u) + '" data-drag="u|' + esc(u) + '" title="' + esc(d.name) + '">' +
          '<canvas class="uicon" data-u="' + esc(u) + '" width="96" height="96"></canvas><span class="t-n">×' + s.ups[u] + '</span><span class="t-name">' + d.short + '</span><span class="t-price">' + cr(SP.UP_SELL) + '</span></button>';
      }).join('') + '</div>';
    }
    return h + '</div>';
  };
  /* Merkt v ("w|<Waffe>" | "u|<Upgrade>") zum Verkauf vor: die Verkaufsfläche fragt dann nur noch nach der Bestätigung. */
  B.sellPick = function (v) { S.sell = v; S.shop = 'verkauf'; B.tidy(); redraw(); };
  /* Die Auswahl im Lager hat sich geändert: die Verkaufsfläche zeigt, was sie brächte. */
  B.onSelect = function (root) {
    const z = root.querySelector('#sellzone');
    if (z && !S.sell) z.outerHTML = zoneHtml(UI.ws.mode());
  };
  /* Verkauft ein Exemplar; arg = Waffenschlüssel oder Upgrade-Art. */
  B.sell = function (arg) {
    const up = SP.has(SP.WUP, arg), name = up ? SP.WUP[arg].name : wname(arg), f = filled(), r = SP.act.sell(arg, 1);
    if (!r.ok) { toast(r.why === 'closed' ? 'Händler erst nach der Mission wieder offen' : r.why === 'last' ? 'Die letzte Waffe bleibt an Bord' : 'Das lässt sich nicht verkaufen'); SP.audio.play('error'); return false; }
    SP.audio.play('buy');
    toast(name + ' verkauft: +◈ ' + SP.util.fmt(r.gain) + (filled() < f ? ' – eine Fassung ist jetzt leer' : ''));
    return true;
  };

  document.addEventListener('input', function (e) { if (e.target.id === 'b-such') { S.such = e.target.value; S.zahl = SEITE; gridNeu(); } });
  document.addEventListener('scroll', function (e) { if (e.target.classList && e.target.classList.contains('b-scroll') && (S.shop === 'bank' || S.shop === 'meine')) mehr(e.target); }, { capture: true, passive: true });
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'mit') return;
    S.mit = e.target.value; S.pick = null; S.zahl = SEITE; redraw();
  });
  /* Zeigt ein entdecktes Rezept beim Händler, mit offenem Blatt zum Bauen. */
  B.showRecipe = function (id) { S.pick = { id: id, lvl: 1 }; S.mit = ''; UI.wsTab('meine'); };

  /* ---------- Bauen ---------- */
  /* Baut aus a und b und zeigt das Ergebnisblatt (ergebnis.js). slot = Fassung, deren Exemplar gemeint ist: das Ergebnis
     bleibt dort. from = woher ('bank' | 'lager') – dorthin führt „Weiter kombinieren" zurück. */
  function craft(a, b, slot, from, lvl) {
    const orte = UI.halle.wo([a, b]), r = SP.act.craft(a, b, slot, lvl);
    if (!r.ok) { toast(r.text || 'Davon liegt nur ein Exemplar im Lager'); SP.audio.play('error'); return false; }
    SP.audio.play(r.kind === 'level' ? 'merge' : 'fuse', r.kind === 'level' ? undefined : { delay: 0.1 });
    if (r.fresh) SP.audio.play('pickUp', { delay: 0.75 });
    UI.ws.select(null);
    UI.fit.show({ key: r.key, kind: r.kind, fresh: r.fresh, slot: r.slot, was: r.was, leer: r.leer, fremd: r.fremd, from: from, parts: [a, b] });
    UI.halle.fusion({ parts: [a, b], key: r.key, fresh: r.fresh, orte: orte });
    return true;
  }
  /* Verschiedene Stufen: das Rezept steht sofort im Buch; Stufe und Preis wählt der Spieler danach (B.mixHtml) */
  function find(a, b) {
    const c = SP.combine(a, b);
    if (!c.ok || c.known || !SP.act.learn(c.id).ok) return;
    SP.audio.play('fuse', { delay: 0.1 }); toast('Neues Rezept: ' + plain(SP.MODULES[c.id].name));
    UI.halle.fusion({ parts: [a, b], key: c.key, fresh: true, orte: UI.halle.wo([a, b]) });
  }
  /* Baut, was auf der Werkbank liegt, auf der gewählten Stufe. Die Zutaten bleiben aufgelegt. */
  function labBuild() {
    if (!result()) return;
    const lvl = level(), a = S.a, b = S.b, orte = UI.halle.wo([a + ':1', b + ':1']), r = SP.act.labBuild(a, b, lvl, S.auch);
    if (!r.ok) { toast(r.why === 'credits' ? 'Nicht genug Credits' : B.dealerText(r.why) || 'Das lässt sich gerade nicht bauen'); SP.audio.play('error'); return; }
    const part = a === b ? lvl - 1 : lvl, parts = [SP.key(a, part), SP.key(b, part)];
    SP.audio.play(r.kind === 'level' ? 'merge' : 'fuse', r.kind === 'level' ? undefined : { delay: 0.1 });
    loose(); UI.ws.select(null);
    UI.fit.show({ key: r.key, kind: r.kind, slot: r.slot, was: r.was, leer: r.leer, fremd: r.fremd, from: 'bank', parts: parts, uses: r.uses });
    UI.halle.fusion({ parts: parts, key: r.key, orte: orte });
  }
  /* Kombinieren im Lager (zwei Tipps oder Waffe auf Waffe gezogen): dieselben Regeln wie an der Werkbank. */
  B.quick = function (a, b, slot) {
    const c = SP.combine(a, b);
    if (!c.ok || !c.uneven) return craft(a, b, slot, 'lager');
    UI.ws.combine(a, slot, b); find(a, b);
    return true;
  };

  /* Der Händler baut die Waffe k (bekanntes Rezept) und zeigt sie. */
  B.make = function (k) {
    const r = SP.act.build({ make: k });
    if (!r.ok) { toast(r.why === 'credits' ? 'Nicht genug Credits' : B.dealerText(r.why) || 'Das lässt sich gerade nicht bauen'); SP.audio.play('error'); return; }
    SP.audio.play(r.price ? 'buy' : 'equip'); SP.audio.play('fuse', { delay: 0.1 });
    if (r.price) toast(wname(k) + ' gebaut (−◈ ' + SP.util.fmt(r.price) + ')');
    S.pick = null;
    UI.fit.show({ key: r.key, kind: 'build', from: 'haendler' });
    UI.render();
    const p = SP.parseKey(k), w = SP.fusionRoutes(p.id)[0];
    if (w) UI.halle.fusion({ parts: [SP.key(w[0], p.lvl), SP.key(w[1], p.lvl)], key: r.key });
  };

  Object.assign(A, {
    /* Fassung antippen: belegt = zurücklegen; leer = die im Lager gewählte Waffe auflegen */
    benchSock: function (which) {
      if (S[which]) { S[which] = null; loose(); B.tidy(); redraw(); return; }
      const v = UI.ws.sel();
      if (v && v.charAt(0) === 'w') B.put(v.slice(2), which); else toast('Unten eine Zutat antippen');
    },
    benchTile: function (id) { B.put(id); },
    benchTry: function () { if (S.a && S.b) probe(); redraw(); },
    benchLvl: function (d) { if (result()) { S.lvl = Math.max(S.a === S.b ? 2 : 1, Math.min(SP.WEAPON_MAX_LVL, level() + (+d))); redraw(); } },
    benchLow: function () { S.lvl = S.a === S.b ? 2 : 1; redraw(); },
    benchAuch: function () { S.auch = !S.auch; S.lvl = 0; redraw(); },
    benchOn: function () { const id = result(); if (id) { S.b = null; B.put(id, 'a'); } },
    benchArt: function (a) { S.art = a; S.zahl = SEITE; redraw(); const z = document.querySelector('.b-scroll.zutaten'); if (z) z.scrollTop = 0; },
    benchGo: labBuild,
    mixGo: function (lvl) { const c = UI.ws.comb(); if (c && c.b) craft(c.k, c.b, c.slot, 'lager', +lvl); },
    /* Meine Rezepte: Rezept wählen (öffnet das Blatt), Stufe ändern, bauen lassen */
    pickRecipe: function (id) {
      if (!SP.recipeOf(id)) return;
      S.pick = S.pick && S.pick.id === id && S.shop === 'meine' ? null : { id: id, lvl: 1 };
      S.shop = 'meine';
      if (UI.ws.tab() !== 'haendler') UI.wsTab('haendler'); else redraw();
    },
    pickLvl: function (d) { if (!S.pick) return; S.pick.lvl = Math.max(1, Math.min(SP.WEAPON_MAX_LVL, S.pick.lvl + (+d))); redraw(); },
    pickClose: function () { S.pick = null; redraw(); },
    pickBase: function (id) { S.base = S.base === id ? null : id; redraw(); },
    pickBaseOff: function () { S.base = null; redraw(); },
    pickOffer: function (id) { S.offer = id; redraw(); },
    pickBuild: function () { if (S.pick) B.make(SP.key(S.pick.id, S.pick.lvl)); },
    devRecipe: function (id) {
      if (!SP.dev()) return;
      if (SP.act.devGive(id).ok) { SP.audio.play('pickUp'); toast(plain(SP.MODULES[id].name) + ' ins Lager gelegt (Entwickler)'); }
    },
    buyRecipe: function (id) {
      const r = SP.act.buyRecipe(id);
      if (!H.bought(r)) return;
      toast('Rezept gekauft: ' + plain(SP.MODULES[id].name));
      if (S.shop === 'rezepte') S.kauf = S.kauf.concat(id);   // der Bereich bleibt offen, ein Knopf führt zum Bauen
    },
    showRecipe: function (id) { B.showRecipe(id);
    },
    shopSub: function (v) { B.shop(v); redraw(); },
    sellTile: function (v) { S.sell = S.sell === v ? null : v; redraw(); },
    /* Verkaufsfläche: mit vorgemerktem Stück verkaufen; sonst die Auswahl aus dem Lager erst vormerken (Rückfrage) */
    sellZone: function () {
      if (S.sell) { const v = S.sell; S.sell = null; B.sell(v.slice(2)); redraw(); return; }   // jedes Stück wird einzeln bestätigt
      const v = wsSel();
      if (v) { S.sell = v; redraw(); } else toast('Erst eine Waffe oder ein Upgrade antippen');
    }
  });
})();
