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
     verbraucht werden · neu = eben entdeckt (zeigt den Probeschuss) · frisch = seit dem Öffnen entdeckt · teile = seit dem Öffnen neu dazugekommene Bausteine · liste = Reihenfolge der Kacheln, solange sie offen ist · art, such = Filter ·
     Übrige:
     shop = Bereich des Händlers: 'waffen' (Basiswaffen, Geräte) | 'meine' (entdeckte Rezepte) | 'rezepte' (neue Rezepte) | 'bank' (Werkbank) | 'verkauf' | 'schiffe' (hangar.js) ·
     pick = unter „Meine Rezepte" gewähltes Rezept { id, lvl } · mit = Filter dort: nur Rezepte mit dieser Basiswaffe ('' = alle) ·
     base = angetippte Basiswaffe, offer = angetipptes neues Rezept: das Blatt darunter zeigt den Probeschuss und den Kaufknopf ·
     reihe = Reihenfolge der neuen Rezepte, solange dieser Bereich offen ist · kauf = dort eben gekaufte: sie bleiben mit Haken an ihrem Platz stehen */
  const S = { a: null, b: null, lvl: 0, ziel: 0, wege: [], auch: false, neu: null, frisch: [], teile: {}, liste: null, art: '', such: '', shop: 'waffen', pick: null, mit: '', base: null, offer: null, regal: 'waffen', reihe: [], kauf: [] };

  function M(k) { return SP.MODULES[SP.parseKey(k).id]; }
  function wname(k) { const p = SP.parseKey(k); return SP.MODULES[p.id].name.replace(/\u00ad/g, '') + SP.stufenName(p, true); }
  function plain(n) { return n.replace(/\u00ad/g, ''); }
  function icon(k) { return '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas>'; }
  function tname(n) { return H.tname(n); }
  function shy(n) { return H.shy(n); }
  function redraw() { UI.render(true); }   // immer das Letzte einer Handlung; die Rollhöhe der Raster hält workshop.js
  function wsSel() { const v = UI.ws.sel(); return v && (v.charAt(0) === 'w' || v.charAt(0) === 'u') ? v : null; }

  /* Zustand bereinigen: was nicht mehr im Lager liegt, verschwindet von der Werkbank und aus der Verkaufsvormerkung. */
  B.tidy = function () {
    if (S.a && !SP.isPart(S.a)) S.a = null;
    if (S.b && !SP.isPart(S.b)) S.b = null;
    if (!S.a && S.b) { S.a = S.b; S.b = null; }
    if (!S.a) { S.wege = []; S.ziel = 0; }
    if (S.base && SP.MODULES[S.base].unlock > SP.completedCount()) S.base = null;
    if (S.shop === 'rezepte' && SP.offer().indexOf(S.offer) < 0 && S.kauf.indexOf(S.offer) < 0) S.offer = SP.offer()[0] || null;
    if (S.pick && !(SP.knows(S.pick.id) || SP.dev())) S.pick = null;
  };
  B.shop = function (v) {
    if (v !== S.shop) fort();
    if (v === 'geraete') { S.shop = 'waffen'; S.regal = v; S.base = null; return; }
    if (v === 'waffen') S.regal = v;
    if (v === 'waffen' || v === 'meine' || v === 'bank' || v === 'rezepte' || v === 'verkauf' || v === 'schiffe') S.shop = v;
  };
  /* Bereich verlassen: beim nächsten Öffnen wird neu geordnet, der Filter der Werkbank ist weg */
  function fort() { UI.verkauf.leeren(); S.reihe = S.kauf = []; S.liste = null; S.frisch = []; S.teile = {}; S.neu = null; S.art = S.such = ''; }
  B.shelf = function () { S.base = null; fort(); };   // Reiter gewechselt: die angetippte Basiswaffe ist abgelegt
  /* Angetipptes im Händler: ändert es sich, rückt die Kachel ins Bild, sonst bleibt die Rollhöhe */
  B.mark = function () { return [S.shop, S.base, S.offer, S.pick && S.pick.id].join(); };
  /* Neue Rezepte in fester Reihenfolge: Gekauftes behält seinen Platz, Nachgerücktes kommt ans Ende. */
  function fresh() {
    const o = SP.offer(), l = S.reihe.filter(function (id) { return o.indexOf(id) >= 0 || S.kauf.indexOf(id) >= 0; });
    return (S.reihe = l.concat(o.filter(function (id) { return l.indexOf(id) < 0; })));
  }
  B.state = function () { return { a: S.a, b: S.b, last: UI.fit.state(), get lvl() { return result() ? level() : 0; },   // teuer, darum nur auf Nachfrage
     auch: S.auch, wege: S.wege.length, shop: S.shop, pick: S.pick, mit: S.mit, base: S.base, offer: S.offer }; };
  /* Legt beide Zutaten auf, ohne zu forschen (Rücknahme, Entwicklerparameter ?bank=a,b). */
  B.set = function (a, b) { S.a = idOf(a); S.b = idOf(b); loose(); if (S.shop !== 'bank') { fort(); S.shop = 'bank'; } B.tidy(); };

  /* ---------- Werkbank ----------
     Zutaten sind Waffenarten ohne Stufe (SP.parts): die Grundzutaten, alles je Besessene samt seinen Bausteinen und jedes bekannte Rezept. Zwei aufgelegt heißt probiert
     (SP.act.research, kostenlos); gebaut wird danach auf der gewählten Stufe (SP.labQuote, SP.act.labBuild). */
  function idOf(x) { const id = x ? String(x).split(':')[0] : ''; return SP.has(SP.MODULES, id) ? id : null; }
  function nm(id) { return plain(SP.MODULES[id].name); }
  function result() { return S.a && S.b ? S.a === S.b ? S.a : SP.pairState(S.a, S.b) === 'known' ? SP.fusionOf(S.a, S.b) : null : null; }
  /* Stufe: von Hand gewählt, sonst die beim Weiterforschen mitgenommene, wenn sie hier baubar ist, sonst der Vorschlag */
  function level() { return S.lvl || (S.ziel > (S.a === S.b ? 1 : 0) && SP.labQuote(S.a, S.b, S.ziel, S.auch).ok ? S.ziel : SP.labBest(S.a, S.b, S.auch)); }
  /* Weiterforschen: das bekannte Ergebnis wandert nach links, rechts wird frei. S.wege merkt sich die Kombinationen davor. */
  function weiter() {
    const id = result(); if (!id || !SP.isPart(id)) return;
    const von = UI.verkauf.start(document.querySelector('.b-out canvas')), z = S.lvl || S.ziel;
    S.wege.push({ a: S.a, b: S.b, lvl: S.lvl, ziel: S.ziel, auch: S.auch }); S.b = null; B.put(id, 'a'); S.ziel = z;
    UI.verkauf.flug(von, document.querySelector('.b-sock[data-arg="a"]'));
  }
  function zurueck() {
    const w = S.wege.pop(); if (!w) return;
    S.a = w.a; S.b = w.b; loose(); S.lvl = w.lvl; S.ziel = w.ziel; S.auch = w.auch;
    SP.audio.play('equip'); redraw();
  }
  function zurueckChip() { return S.wege.length ? chip('benchBack', '↶ Back') : ''; }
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
    S.neu = r.id; S.lohn = r.lohn; S.frisch.unshift(r.id);
    SP.audio.play('fuse', { delay: 0.1 }); SP.audio.play('pickUp', { delay: 0.75 });
    const parts = [S.a + ':1', S.b + ':1'];
    redraw();
    UI.halle.fusion({ parts: parts, key: r.id + ':1', fresh: true, orte: UI.halle.wo(parts) });
  }
  function socket(which) {
    const id = S[which], d = id && SP.MODULES[id], T = which.toUpperCase();
    return '<button class="b-sock' + (id ? ' full' : '') + '" style="--tint:' + esc(id ? d.color : '#4dd8ff') + '" data-act="benchSock" data-arg="' + which + '" data-drop="b|' + which + '"' +
      ' aria-label="Ingredient ' + T + ': ' + (id ? esc(nm(id)) + ' – tap to put back' : 'empty') + '"><i class="b-tag">' + T + '</i>' +
      (id ? icon(id + ':1') + '<span class="b-name">' + shy(d.name) + '</span>' : '<b class="plus">+</b><span class="b-name dim">Ingredient</span>') + '</button>';
  }
  function outBox(state, k, label) {
    const p = k && SP.parseKey(k), tag = k ? 'button' : 'div';   // ein bekanntes Ergebnis lässt sich antippen und wird zur linken Zutat
    return '<' + tag + (k ? ' data-act="benchOn" aria-label="Result: ' + esc(nm(p.id)) + ' – tap to place it on the left and keep researching with it"' : '') + ' class="b-out s-' + state + '" style="--tint:' + esc(k ? SP.MODULES[p.id].color : '#4dd8ff') + '">' +
      (state === 'bad' ? '<b class="q x">✕</b>' : k ? icon(k) + '<i class="b-weiter">◀</i><i class="b-lv' + (p.lvl > 1 ? '' : ' eins') + '">' + p.lvl + '</i>' : '<b class="q' + (state === 'unknown' ? '' : ' idle') + '">?</b>') +
      '<span class="b-name' + (k ? '' : ' dim') + '">' + shy(label) + '</span></' + tag + '>';
  }
  function eingebaut(q) { return q.uses.some(function (u) { return u.n > SP.spareCount(u.key); }); }
  function chip(act, label, on) { return '<button class="b-chip' + (on ? ' on' : '') + '" data-act="' + act + '"' + (on === undefined ? '' : ' aria-pressed="' + on + '"') + '>' + label + '</button>'; }
  /* Signaturwaffen mit Abschlag (SP.zerlegbar): vor dem Bauen sagen, dass der Verkauf sie nicht zurückbringt */
  function abschlag(id) { return SP.MODULES[id].from && !SP.zerlegbar(id) ? 'Sells for less than its parts' : ''; }
  /* Was das Bauen verbraucht und kostet, darunter die Wahlmöglichkeiten */
  function buildText(out, lvl, q) {
    const hoch = SP.labBest(S.a, S.b, true), min = S.a === S.b ? 2 : 1;
    const nutzt = !S.auch && [lvl, hoch].some(function (l) { const m = SP.labQuote(S.a, S.b, l, true), o = SP.labQuote(S.a, S.b, l); return eingebaut(m) && (!o.ok || m.price < o.price); });
    const weg = q.uses.map(function (u) { return many(u.n) + wname(u.key) + (u.n > SP.spareCount(u.key) ? ' (on ship)' : ''); }).join(', '), dazu = q.buys.map(function (b) { return many(b.n) + nm(b.id); }).join(', '), spaet = q.why === 'locked' && opens(S.b).n > opens(S.a).n ? S.b : S.a, why = whyText(q, spaet);   // gebaut wird aus genau diesen Zutaten
    const row = [weg ? 'Uses up: <b>' + weg + '</b>' : '', dazu ? 'Also buys: ' + dazu : '', S.a !== S.b ? abschlag(out) : '', why ? '<span class="warn">' + why + '</span>' : ''].filter(Boolean).join('<br>');
    return '<span class="b-zeile">' + row + '</span><span class="b-chips">' + (S.neu === out ? '' : chip('tryOut" data-arg="' + SP.key(out, lvl), '▶ Test')) + (lvl > min ? chip('benchLow', 'Level ' + min) : '') + (nutzt || S.auch ? chip('benchAuch', 'From ship', S.auch) : '') + zurueckChip() + '</span>';
  }
  /* ---------- Teile ---------- „3/4 parts“ auf der Kachel, „4/4 · Full“, wenn sich nichts mehr mit ihr verbindet */
  function teile(id) { return SP.teileZahl(id) + '/' + SP.teileMax(id); }
  /* Warum a und b nicht zusammengehen, soweit es an der Zahl der Teile liegt; '' = anderer Grund, der bleibt ungenannt */
  B.grund = function (a, b) {
    const v = a === b ? null : SP.voll(a) ? a : SP.voll(b) ? b : null, z = v || a === b ? null : SP.zuViele(a, b);
    return v ? nm(v) + ' is full (' + teile(v) + ' parts)' : !z ? '' : 'Too many parts: ' + z.n + ' together. ' + (z.drohne ? 'Only Seeker Drones fit as the fifth.' : 'The limit is ' + z.max + '.');
  };
  /* Volle Waffe gewählt: was mit ihr noch geht (zweimal dieselbe ist die nächste Stufe; zerlegt wird im Lager) */
  B.vollText = function (id) {
    const da = SP.zerlegbar(id) && Object.keys(SP.save.inv).some(function (k) { return SP.parseKey(k).id === id; });
    return '<b>Full (' + teile(id) + ' parts) – can\'t be combined.</b> Tap it again to upgrade' + (da ? ', or dismantle it in Storage.' : '.');
  };
  /* Der Zustand der Werkbank als { out, msg, cls, acts } */
  function view() {
    const off = '';   // nichts zu bauen: die Knopfzeile entfällt, die Zutaten bekommen ihren Platz
    if (!S.a) return { out: outBox('idle', null, 'Result'), cls: '', msg: 'Tap two ingredients. Trying is free.', acts: off };
    if (!S.b && SP.voll(S.a)) return { out: outBox('bad', null, 'Full'), cls: 'warn', msg: B.vollText(S.a), acts: off };
    if (!S.b) return { out: outBox('idle', null, 'Result'), cls: '', msg: 'And the second?' + (SP.parts().some(function (x) { return x !== S.a && SP.pairState(S.a, x) === 'known'; }) ? ' <span class="dim"><b class="ok">✓</b> already known</span>' : ''), acts: off };
    const id = result();
    if (!id) return SP.pairState(S.a, S.b) === 'nix' ? { out: outBox('bad', null, 'Result'), cls: 'warn', msg: esc(B.grund(S.a, S.b)) || 'Combination not possible', acts: off }
      : { out: outBox('unknown', null, 'Result'), cls: '', msg: 'What will it be?', acts: btn('benchTry', '', 'Try it', 'pri') };
    const lvl = level(), k = SP.key(id, lvl), q = SP.labQuote(S.a, S.b, lvl, S.auch), f = H.fuell(k, -1), text = '<span class="wbars kurz">' + [['Power', 'wucht'], ['Speed', 'tempo'], ['Heat', 'hitze']].map(function (x) { return H.bar(x[0], f[x[1]], x[1]); }).join('') + '</span>' + buildText(id, lvl, q), min = S.a === S.b ? 2 : 1;
    return { out: outBox('known', k, SP.MODULES[id].name), cls: 'bau', msg: S.neu === id ? '<span class="b-neu">' + H.peek(k) + '<span class="grow"><b class="ok">Newly discovered' + (S.lohn ? ' · +' + cr(S.lohn) : '') + '</b><br>' + text + '</span></span>' : text,
      acts: btn('benchLvl', '-1', '−', 'b-step', lvl <= min) + '<span class="b-plv">Level <b>' + lvl + '</b></span>' + btn('benchLvl', '1', '+', 'b-step', lvl >= SP.WEAPON_MAX_LVL) +
        btn('benchGo', '', q.why === 'stage' ? 'Max level ' + SP.dealerCap() : q.why === 'stock' ? 'Sold out' : q.why === 'locked' ? 'Still locked' : q.why === 'closed' ? 'Trader closed' : 'Build' + (q.price ? ' ' + cr(q.price) : ''), 'pri', !q.ok) };
  }
  /* Zutaten verschiedener Stufe im Lager: je möglicher Stufe eine Zeile mit Verbrauch und Preis */
  function mixText(q, id) {
    const weg = q.uses.map(function (u) { return many(u.n) + wname(u.key); }).join(', '), dazu = q.buys.map(function (b) { return many(b.n) + nm(b.id); }).join(', '), why = whyText(q, id);
    return (weg ? 'Uses up: ' + weg : '') + (why ? '<br><span class="warn">' + why + '</span>' : dazu ? '<br>Also buys: ' + dazu : '');
  }
  B.mixHtml = function (a, b) {
    return '<span class="mix">' + SP.mixOptions(a, b).map(function (o, i) {
      return '<span class="mix-r"><span class="mix-t"><b>Level ' + o.lvl + '</b><small>' + mixText(o.q, SP.parseKey(o.key).id) + '</small></span>' +
        btn('mixGo', o.lvl, 'Build' + (o.q.price ? ' ' + cr(o.q.price) : ''), i ? '' : 'pri', !o.q.ok) + '</span>';
    }).join('') + '</span>';
  };
  /* Zutaten in Anzeigereihenfolge: eben Entdecktes, neue Bausteine, zuletzt Benutztes, im Lager Vorhandenes, der Rest. Sie steht fest, solange
     die Werkbank offen ist (S.liste) – beim Durchprobieren rückt keine Kachel unter dem Finger weg. */
  function parts() {
    const dazu = SP.neueTeile(); dazu.forEach(function (id) { S.teile[id] = 1; }); SP.teileGesehen(dazu);
    const all = SP.parts(), used = SP.save.used || [], own = stock(), da = {}, alt = {}, rank = function (id) { const u = used.indexOf(id); return S.teile[id] ? -1 : u >= 0 ? u : own[id] ? 50 : 99; };
    if (!S.liste) S.liste = all.map(function (id, i) { return { id: id, r: rank(id), i: i }; }).sort(function (x, y) { return x.r - y.r || x.i - y.i; }).map(function (x) { return x.id; });
    all.forEach(function (id) { da[id] = 1; }); S.liste = S.liste.filter(function (id) { return da[id]; });
    S.liste.forEach(function (id) { alt[id] = 1; });
    return (S.liste = all.filter(function (id) { return !alt[id]; }).concat(S.liste));
  }
  /* davon nicht im aktuellen Schiff: ist es 0, trägt die Kachel „eingebaut“ */
  let lose = {};
  function stock() { lose = {}; Object.keys(SP.save.inv).forEach(function (k) { const p = SP.parseKey(k); if (p) lose[p.id] = (lose[p.id] || 0) + SP.freeCount(k); }); const o = {}; Object.keys(SP.save.inv).forEach(function (k) { const p = SP.parseKey(k); if (p) o[p.id] = (o[p.id] || 0) + SP.invCount(k); }); return o; }
  const ARTEN = [['', 'All'], ['traeger', 'Cores'], ['roh', 'Elements'], ['form', 'Shapers'], ['rezept', 'Recipes']];
  function passt(id) { return (!S.art || (SP.recipeOf(id) ? 'rezept' : SP.MODULES[id].art) === S.art) && (!S.such || nm(id).toLowerCase().indexOf(S.such.trim().toLowerCase()) >= 0); }
  const BANK_FILTER_AB = 15;   // mehr als alle Grundwaffen und Rohstoffe zusammen: am Anfang bleibt der Platz den Kacheln
  function filterBar(list) {
    if (list.length < BANK_FILTER_AB) { S.art = S.such = ''; return ''; }
    return '<div class="b-fil"><input id="b-such" type="search" placeholder="Search" aria-label="Find ingredient" autocomplete="off" value="' + esc(S.such) + '">' + ARTEN.filter(function (a) { return !a[0] || list.some(function (id) { return (SP.recipeOf(id) ? 'rezept' : SP.MODULES[id].art) === a[0]; }); }).map(function (a) {
      return '<button class="b-chip' + (S.art === a[0] ? ' on' : '') + '" data-act="benchArt" data-arg="' + a[0] + '" aria-pressed="' + (S.art === a[0]) + '">' + a[1] + '</button>';
    }).join('') + '</div>';
  }
  /* Liegt A schon, trägt eine Kachel nur, was der Spieler schon weiß: ✓ Ergebnis bekannt, ✕ vergeblich probiert. Ihr Name bleibt stehen.
     Unprobiertes bleibt ohne jeden Hinweis (keine Tipps); volle Waffen tragen das Kreuz immer. ×n = so viele liegen im Lager, auf welcher Stufe auch immer; „eingebaut“ = alle stecken im Schiff und werden nur mit „Vom Schiff“ verbraucht. */
  function grid(list) {
    const own = stock(), zeig = list.filter(passt);
    return (zeig.length ? UI.raster.html('bank', 'b-grid', zeig, function (id) { return zutat(id, own); }) : '<p class="dim small hint b-leer">Nothing found.</p>');
  }
  function zutat(id, own) {
    const d = SP.MODULES[id], w = S.a ? SP.pairState(S.a, id) : '', on = S.a === id || S.b === id;
    const kennt = w === 'known', nix = w === 'nix', da = lose[id] || 0, voll = SP.voll(id);
    return '<button class="tile shop' + (nix ? ' nix' : '') + (on ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="benchTile" data-arg="' + id + '" data-drag="z|' + id + '" title="' + esc(nm(id)) + ', ' + teile(id) + ' parts' + (voll ? ', full' : '') + (da ? ', ' + da + ' in storage' : '') + (own[id] > da ? ', ' + (own[id] - da) + ' installed' : '') + (kennt ? ', makes ' + esc(nm(SP.fusionOf(S.a, id))) : nix ? ', doesn\'t work' : '') + '">' +
      icon(id + ':1') + (kennt || nix ? '<span class="t-lv t-weiss' + (nix ? ' x' : '') + '">' + (nix ? '✕' : '✓') + '</span>' : '') + (da ? '<span class="t-n">×' + da + '</span>' : own[id] ? '<span class="t-n t-ein">installed</span>' : '') + (S.frisch.indexOf(id) >= 0 || S.teile[id] ? '<span class="t-neu">New</span>' : '') + H.traitTag(id + ':1') + tname(d.name) + '<span class="t-price t-teile' + (voll ? ' voll' : '') + '">' + teile(id) + (voll ? ' · Full' : ' parts') + '</span></button>';
  }
  /* Nur das Raster neu (Suche) – das Suchfeld behält Eingabe und Tastatur */
  function gridNeu() { const z = document.querySelector('.b-scroll.zutaten'), R = UI.raster; if (!z) return; R.zeichnet = true; try { z.innerHTML = grid(parts()); } finally { R.zeichnet = false; } R.nach(z); z.scrollTop = 0; }
  function bankHtml() {
    const list = parts(), bar = filterBar(list), v = view();
    return '<div class="bench"><div class="b-row">' + socket('a') + '<i class="b-op">+</i>' + socket('b') + '<i class="b-op arrow">▶</i>' + v.out + '</div>' +
      '<div class="b-msg ' + v.cls + '" role="status">' + v.msg + (v.cls !== 'bau' && S.wege.length ? ' ' + zurueckChip() : '') + '</div></div>' + bar + '<div class="b-scroll zutaten">' + grid(list) + '</div>' + (v.acts ? '<div class="b-act">' + v.acts + '</div>' : '');
  }

  /* ---------- Meine Rezepte: Entdecktes als fertige Waffen ---------- */
  function many(n) { return n > 1 ? n + '× ' : ''; }
  /* Preisangabe auf der Kachel: „◈ 2 400", „aus dem Lager" (nichts zu kaufen); gemischt „◈ 1 200" mit der Marke „+ Lager"
     (in einer Zeile passt das am Handy nicht auf die Kachel) */
  function tag(q, id) {
    if (!q.ok && q.why !== 'credits') return q.why === 'locked' ? 'from ' + H.wann(opens(id).n) : H.warum(q);
    return q.price === 0 ? 'from storage' : cr(q.price);
  }
  /* Ab welcher Mission der Händler alle Basiswaffen eines Rezepts führt (Mission n = n-1 geschafft) und welche zuletzt kommt:
     auf dem Weg, der am frühesten offen ist. Was frei im Lager liegt, zählt nur mit, wenn sonst nichts fehlt. */
  function opens(id) {
    const need = function (x, stock) {
      if (stock && x !== id && SP.spareCount(x + ':1') > 0) return { n: 0, id: x };
      if (SP.MODULES[x].einzel) return SP.MODULES[x].from.map(function (b) { return need(b, stock); }).reduce(function (o, q) { return q.n > o.n ? q : o; });
      if (!SP.MODULES[x].from) return { n: (SP.MODULES[x].unlock || 0) + 1, id: x };
      return SP.fusionRoutes(x).map(function (r) { const a = need(r[0], stock), b = need(r[1], stock); return b.n > a.n ? b : a; }).reduce(function (o, q) { return q.n < o.n ? q : o; });
    };
    const q = need(id, true);
    return q.n > SP.completedCount() + 1 ? q : need(id, false);
  }
  function einheit() { return H.vonNull() ? 'stages' : 'missions'; }   // im Lauf von null zählen seine Etappen
  /* Absage des Händlers als Satz ohne Punkt; '' = anderer Grund */
  B.dealerText = function (why) {
    const last = SP.completedCount() >= SP.DEALER.cap.length - 1;   // mehr gibt der Händler nicht mehr her
    return why === 'closed' ? 'Trader reopens after the mission' : why === 'stage' ? 'Trader sells up to level ' + SP.dealerCap() + (last ? ' – higher levels only as finds' : ' – more after further ' + einheit() + ' or as finds') : why === 'stock' ? 'Trader sold out' + (last ? '' : ' – restock after further ' + einheit()) : '';
  };
  function whyText(q, id) {
    return q.ok ? '' : q.why === 'credits' ? 'You are short ' + cr(q.price - SP.save.credits) + '.' : q.why === 'locked' ? (id ? plain(SP.MODULES[opens(id).id].name) + ' is sold by the trader from ' + H.wann(opens(id).n) + '.' : 'The trader doesn\'t sell a base weapon for this yet.') :
      q.why === 'closed' ? 'You don\'t have enough in storage for this.' : B.dealerText(q.why) ? B.dealerText(q.why) + '.' : q.why === 'max' ? 'Top level reached.' : 'That isn\'t possible right now.';
  }
  /* Was ein Angebot verbraucht und kauft, als Satz. */
  B.quoteText = function (q, id) {
    const parts = [];
    if (q.uses.length) parts.push('From storage: <b>' + q.uses.map(function (u) { return many(u.n) + (u.up ? SP.WUP[u.up].short : wname(u.key)); }).join(', ') + '</b>');
    if (q.buys.length) parts.push('Also buys: <b>' + q.buys.map(function (b) { return many(b.n) + (b.up ? SP.WUP[b.up].short : plain(SP.MODULES[b.id].name)) + ' ' + cr(b.price); }).join(', ') + '</b>');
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
    return '<label class="b-mit"><span>Component</span><select id="mit" data-mit><option value="">All</option>' + Object.keys(SP.MODULES).filter(function (b) { return n[b]; }).map(function (b) {
      return '<option value="' + esc(b) + '"' + (S.mit === b ? ' selected' : '') + '>' + esc(plain(SP.MODULES[b].name)) + ' (' + n[b] + ')</option>';
    }).join('') + '</select></label>';
  }
  /* Waffen der Bosse, denen man begegnet ist: unbekannte als Schattenriss mit dem Namen des Trägers. Nur zum Ansehen:
     Entdeckt oder erbeutet stehen sie auch oben und lassen sich dort bauen. */
  function bossHtml() {
    const list = SP.bossWaffen().filter(function (x) { return x.stand; });
    if (!list.length) return '';
    return '<h4>Boss weapons · ' + list.filter(function (x) { return x.stand > 1; }).length + ' of ' + SP.bossWaffen().length + '</h4><div class="inv recs bossw">' + list.map(function (x) {
      const d = SP.MODULES[x.id], da = x.stand > 1, wer = 'carried by ' + SP.BOSSES[x.boss].name;
      return '<div class="tile shop' + (da ? '' : ' riss') + '" style="--tint:' + esc(da ? d.color : '#6d7aa8') + '" title="' + esc(da ? plain(d.name) + ': ' + d.desc : 'Unknown weapon, ' + wer) + '">' + icon(x.id + ':1') + (da ? tname(d.name) : '<span class="t-name">' + esc(wer) + '</span>') + '</div>';
    }).join('') + '</div>';
  }
  function builtHtml() {
    const all = SP.recipeList(), known = found(), finds = SP.knownFinds().length, filter = filterHtml(known);
    let h = ('<div class="b-top' + (filter || finds ? '' : ' sr') + '"><p class="b-count"><b>' + (known.length - finds) + '</b> of ' + all.length + (finds ? ' · <b>' + finds + '</b> own' + (finds > 1 ? ' finds' : ' find') : '') + '</p>' + filter + '</div>');
    if (!known.length) return h + '<p class="dim small hint">Try two ingredients on the workbench. Whatever you discover stays here forever.</p>' + bossHtml();
    const zeig = known.filter(mitBaustein);
    neuestes = known[0];
    return h + UI.raster.html('meine', 'recs built', zeig, rezept) + bossHtml();
  }
  function mitBaustein(id) { return !S.mit || SP.MODULES[id].from.indexOf(S.mit) >= 0; }
  let neuestes = '';   // zuletzt entdecktes Rezept
  function rezept(id) {
    const d = SP.MODULES[id], q = SP.quote({ make: id + ':1' });
    return '<button class="tile shop' + (q.ok ? '' : ' none') + (S.pick && S.pick.id === id ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="pickRecipe" data-arg="' + esc(id) + '" title="' + esc(plain(d.name) + ': ' + d.desc) + '">' +
      icon(id + ':1') + (id === neuestes ? '<span class="t-neu">New</span>' : '') + tname(d.name) + '<span class="t-price' + (q.price ? ' still' : '') + '">' + (q.ok && !q.price ? 'in storage' : tag(q, id)) + '</span></button>';
  }
  function devHtml() {
    if (!SP.dev()) return '';
    return '<h4>All recipes (developer)</h4><p class="dim small hint">Only in developer mode (menu "Options"). Tapping puts the weapon into storage at level 1 without ingredients – this also discovers the recipe.</p><div class="inv recs devall">' +
      SP.recipeList().map(function (id) {
        const d = SP.MODULES[id];
        return '<button class="tile shop' + (SP.knows(id) ? '' : ' unk') + '" style="--tint:' + esc(d.color) + '" data-act="devRecipe" data-arg="' + esc(id) + '" title="' + esc(plain(d.name) + ': ' + d.desc) + '">' +
          icon(id + ':1') + tname(d.name) + '<span class="t-price">+ to storage</span></button>';
      }).join('') + '</div>';
  }
  /* Blatt unter dem Regal: Probefenster, Name, Balken, Hauptknopf. extra = Zeile darunter, acts = Knöpfe */
  function pickSheet(k, close, extra, acts, fussInZeile) {   // fussInZeile: „Details“ steht neben dem Hauptknopf statt in einer eigenen Zeile (spart am Handy eine Zeile für die Liste)
    const d = SP.MODULES[SP.parseKey(k).id];
    UI.sheet.at('pick|' + k);
    return '<div class="b-pick' + (fussInZeile ? ' angebot' : '') + UI.sheet.cls() + '" style="--tint:' + esc(d.color) + '">' + (close ? '<button class="x" data-act="' + close + '" aria-label="Close">✕</button>' : '') + '<div class="w-top">' + H.peek(k) +
      '<div class="grow"><h3>' + plain(d.name) + '</h3>' + H.bars(k) + '</div></div>' + extra + H.traitList(k) + '<p class="dim d-only">' + d.desc + '</p><div class="b-act">' + acts + (fussInZeile ? UI.sheet.foot(false) : '') + '</div>' + (fussInZeile ? '' : UI.sheet.foot(false)) + '</div>';
  }
  /* Rezept gewählt: Stufe wählen und bauen lassen; was dafür aus dem Lager kommt und was gekauft wird, steht unter „Details". */
  function pickHtml() {
    if (!S.pick) return '';
    const id = S.pick.id, lvl = S.pick.lvl, k = SP.key(id, lvl), q = SP.quote({ make: k }), why = whyText(q, id);
    return pickSheet(k, 'pickClose', (why ? '<p class="b-msg warn" role="status">' + why + '</p>' : '') + (abschlag(id) ? '<p class="b-msg">' + abschlag(id) + '</p>' : '') + '<p class="b-msg d-only">' + B.quoteText(q, id) + '</p>',
      btn('pickLvl', '-1', '−', 'b-step', lvl <= 1) + '<span class="b-plv">Level <b>' + lvl + '</b></span>' + btn('pickLvl', '1', '+', 'b-step', lvl >= SP.WEAPON_MAX_LVL) +
      btn('pickBuild', '', q.why === 'locked' ? 'From ' + H.wann(opens(id).n) : q.why === 'stage' ? 'Max level ' + SP.dealerCap() : q.why === 'stock' ? 'Sold out' : 'Build ' + (q.price ? cr(q.price) : '· from storage'), 'pri', !q.ok));
  }
  function baseHtml() {
    const d = S.base && SP.MODULES[S.base];
    if (!d) return '';
    const price = SP.unitPrice(S.base, 1);   // jedes weitere Stück wird teurer; null = bis zur nächsten Mission ausverkauft
    return pickSheet(S.base + ':1', 'pickBaseOff', '<p class="dim d-only">Each further copy of the same weapon costs more. The trader sells up to level ' + SP.dealerCap() + ', more after further ' + einheit() + '.</p>',
      btn('buyW', S.base, price === null ? 'Sold out' : 'Buy ' + cr(price), 'pri', price === null || SP.save.credits < price));
  }

  /* Inhalt des Reiters „Händler": Waffen | Schiffe | Rezepte | Werkbank | Verkauf; unter „Rezepte" stehen die eigenen zuerst, daneben
     das Angebot neuer. weapons, gear = Regale der Basiswaffen und Geräte als Funktionen: gebaut wird nur, was offen ist (workshop.js) */
  B.shopHtml = function (mode, weapons, gear) {
    const s = SP.save, offer = S.shop === 'rezepte' ? fresh() : [], price = SP.RECIPE_PRICE, got = S.kauf.indexOf(S.offer) >= 0, rec = S.shop === 'meine' || S.shop === 'rezepte';
    const seg = function (v, label, on, cls) { return '<button class="b-seg' + (cls || '') + (on ? ' on' : '') + '" data-act="shopSub" data-arg="' + v + '" aria-pressed="' + on + '">' + label + '</button>'; };
    const shut = UI.closedHtml();   // zwischen zwei Etappen: nur Bauen aus dem eigenen Lager (station.js)
    if (shut) {
      if (S.shop !== 'meine') S.shop = 'bank';
      return shut + '<div class="b-segs">' + seg('bank', 'Workbench', S.shop === 'bank') + seg('meine', 'Recipes', S.shop === 'meine') + '</div>' + (S.shop === 'bank' ? bankHtml(mode) : '<div class="b-scroll shop">' + builtHtml() + '</div>' + pickHtml());
    }
    let h = '<div class="b-segs fuenf">' + seg('waffen', 'Buy', S.shop === 'waffen') + seg('schiffe', 'Ships', S.shop === 'schiffe', SP.bessereWahl() ? ' punkt' : '') + seg('meine', 'Recipes', rec) + seg('bank', 'Workbench', S.shop === 'bank') + seg('verkauf', 'Sell', S.shop === 'verkauf') + '</div>';
    if (rec) h += '<div class="b-segs zwei mw">' + seg('meine', 'Mine', S.shop === 'meine', ' klein') + seg('rezepte', 'New', S.shop === 'rezepte', ' klein') + UI.rezeptblatt.wurfKnopf(S.shop === 'rezepte') + '</div>';
    if (S.shop === 'bank') return h + bankHtml();
    if (S.shop === 'verkauf') return h + UI.verkauf.html();
    if (S.shop === 'schiffe') return h + '<div class="b-scroll hg">' + UI.schiffe.html() + '</div>';
    if (S.shop === 'waffen') {   // zwei Regale, eines offen; Rohstoffe und Formgeber stehen bei den Waffen und tragen ihr Zeichen
      const g = S.regal === 'geraete';
      return h + '<div class="b-segs zwei">' + seg('waffen', 'Weapons', !g, ' klein') + seg('geraete', 'Gear', g, ' klein') + '</div><div class="b-scroll shop"><div class="regal' + (g ? ' zu' : '') + '">' + weapons() + '</div><div class="regal' + (g ? '' : ' zu') + '">' + gear() + '</div></div>' + (g ? '' : baseHtml());
    }
    if (S.shop === 'meine') return h + '<div class="b-scroll shop">' + builtHtml() + devHtml() + '</div>' + pickHtml();
    h += '<div class="b-scroll">';
    if (S.shop === 'rezepte') return h + (offer.length ? '<div class="inv recs">' + offer.map(function (id) {
        const d = SP.MODULES[id], da = S.kauf.indexOf(id) >= 0;
        return '<button class="tile rcp' + (da ? ' da' : '') + (S.offer === id ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="pickOffer" data-arg="' + esc(id) + '" title="' + esc(plain(d.name)) + '">' + icon(id + ':1') + (da ? '<span class="t-da" aria-label="purchased">✓</span>' : '') + tname(d.name) + '</button>';
      }).join('') + '</div>' + UI.rezeptblatt.wurfHinweis() + '</div>' + pickSheet(S.offer + ':1', '', UI.rezeptblatt.html(S.offer, got), got ? '<span class="b-da ok" role="status">✓ Purchased</span>' + btn('showRecipe', S.offer, 'Build ▸') : btn('buyRecipe', S.offer, 'Buy recipe ' + cr(price), 'pri', s.credits < price), true)
      : '<p class="dim hint">' + (SP.recipeList().length > SP.knownRecipes().length ? 'New ones arrive after the next flight.' : 'You know all of the trader\'s recipes.') + '</p></div>');
  };
  /* Das Angebot wurde neu gewürfelt: Reihenfolge und Haken gelten nicht mehr, die Liste beginnt oben, das erste Rezept ist gewählt */
  B.neuesAngebot = function () { S.reihe = []; S.kauf = []; S.offer = SP.offer()[0] || null; redraw(); const z = document.querySelector('.p-haendler .b-scroll'); if (z) z.scrollTop = 0; };
  /* Verkauft ein Exemplar; arg = Waffenschlüssel oder Upgrade-Art. */
  B.sell = function (arg) {
    const r = SP.act.sell(arg, 1);
    if (!r.ok) { toast(r.why === 'closed' ? 'Trader reopens after the mission' : r.why === 'last' ? 'The last weapon stays on board' : 'This can\'t be sold'); SP.audio.play('error'); return false; }
    SP.audio.play('buy');
    return true;
  };

  document.addEventListener('input', function (e) { if (e.target.id === 'b-such') { S.such = e.target.value; gridNeu(); } });
  document.addEventListener('change', function (e) {
    if (e.target.id !== 'mit') return;
    S.mit = e.target.value; S.pick = null; UI.raster.anfang('meine'); redraw();
  });
  /* Zeigt ein entdecktes Rezept beim Händler, mit offenem Blatt zum Bauen. */
  B.showRecipe = function (id) { S.pick = { id: id, lvl: 1 }; S.mit = ''; UI.wsTab('meine'); };

  /* ---------- Bauen ---------- */
  /* Baut aus a und b und zeigt das Ergebnisblatt (ergebnis.js). slot = Fassung, deren Exemplar gemeint ist: das Ergebnis
     bleibt dort. from = woher ('bank' | 'lager') – dorthin führt „Weiter kombinieren" zurück. */
  function craft(a, b, slot, from, lvl) {
    const orte = UI.halle.wo([a, b]), r = SP.act.craft(a, b, slot, lvl);
    if (!r.ok) { toast(r.why === 'nofusion' && B.grund(idOf(a), idOf(b)) || r.text || 'There is only one copy of that in storage'); SP.audio.play('error'); return false; }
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
    if (!c.ok || c.known) return;
    const r = SP.act.entdecken(c.id); if (!r.ok) return;
    SP.audio.play('fuse', { delay: 0.1 }); if (r.lohn) toast('Newly discovered · +◈ ' + SP.util.fmt(r.lohn));
    UI.halle.fusion({ parts: [a, b], key: c.key, fresh: true, orte: UI.halle.wo([a, b]) });
  }
  B.find = find;
  /* Baut, was auf der Werkbank liegt, auf der gewählten Stufe. Die Zutaten bleiben aufgelegt. */
  function labBuild() {
    if (!result()) return;
    const lvl = level(), a = S.a, b = S.b, orte = UI.halle.wo([a + ':1', b + ':1']), r = SP.act.labBuild(a, b, lvl, S.auch);
    if (!r.ok) { toast(r.why === 'credits' ? 'Not enough credits' : B.dealerText(r.why) || 'This can\'t be built right now'); SP.audio.play('error'); return; }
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
    if (!r.ok) { toast(r.why === 'credits' ? 'Not enough credits' : B.dealerText(r.why) || 'This can\'t be built right now'); SP.audio.play('error'); return; }
    SP.audio.play(r.price ? 'buy' : 'equip'); SP.audio.play('fuse', { delay: 0.1 });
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
      if (v && v.charAt(0) === 'w') B.put(v.slice(2), which); else toast('Tap an ingredient below');
    },
    benchTile: function (id) { B.put(id); },
    benchTry: function () { if (S.a && S.b) probe(); redraw(); },
    benchLvl: function (d) { if (result()) { S.lvl = Math.max(S.a === S.b ? 2 : 1, Math.min(SP.WEAPON_MAX_LVL, level() + (+d))); redraw(); } },
    benchLow: function () { S.lvl = S.a === S.b ? 2 : 1; redraw(); },
    benchAuch: function () { S.auch = !S.auch; S.lvl = 0; redraw(); },
    benchOn: weiter,
    benchBack: zurueck,
    benchArt: function (a) { S.art = a; UI.raster.anfang('bank'); redraw(); const z = document.querySelector('.b-scroll.zutaten'); if (z) z.scrollTop = 0; },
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
      if (SP.act.devGive(id).ok) SP.audio.play('pickUp');
    },
    buyRecipe: function (id) {
      const r = SP.act.buyRecipe(id);
      if (!H.bought(r)) return;
      if (S.shop === 'rezepte') S.kauf = S.kauf.concat(id);   // der Bereich bleibt offen, ein Knopf führt zum Bauen
    },
    showRecipe: function (id) { B.showRecipe(id);
    },
    shopSub: function (v) { if (v === 'schiffe') { A.schiffe(); return; } B.shop(v); redraw(); },
  });
})();
