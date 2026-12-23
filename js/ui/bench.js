/* Werkbank, Rezeptbuch, Rezept-Regal und Verkaufsfläche der Werkstatt (SP.ui.bench). workshop.js bindet die Teile in die
   Reiter „Werkbank" und „Händler" ein und reicht Ablegen und Auswahl hierher weiter.
   Die Werkbank kennt keine Waffenregeln: sie fragt SP.combine(a, b) und SP.breakdown(k) (js/model/recipes.js) und zeigt,
   was die Antwort sagt. Geändert wird der Spielstand nur über die Handlungen (SP.act).
   Was auf der Werkbank liegt, bleibt im Lager gezählt, bis gebaut wird – beim Verlassen geht nichts verloren. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions;
  const btn = H.btn, cr = H.cr, num = H.num, esc = H.esc, toast = UI.toast;
  const B = UI.bench = {};
  /* Zustand: a, b = Waffenschlüssel in den Fassungen · last = eben Gebautes { key, fresh, kind } · ask = Handlung, die ein
     ausgerüstetes Exemplar verbrauchen würde und auf Bestätigung wartet ('craft' | 'split' | 'unfuse') ·
     sub = 'bank' | 'buch' · sell = zum Verkauf vorgemerkt ("w|<Waffe>" oder "u|<Upgrade>") */
  const S = { a: null, b: null, last: null, ask: '', sub: 'bank', sell: null, shop: 'waffen' };   // shop = Regal des Händlers: 'waffen' | 'rezepte' | 'verkauf'

  function M(k) { return SP.MODULES[SP.parseKey(k).id]; }
  function wname(k) { const p = SP.parseKey(k); return SP.MODULES[p.id].name.replace(/\u00ad/g, '') + ' ' + p.lvl; }
  function plain(n) { return n.replace(/\u00ad/g, ''); }
  function icon(k) { return '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas>'; }
  function tname(n) { return H.tname(n); }
  function shy(n) { return H.shy(n); }
  function filled() { return SP.save.slots.filter(Boolean).length; }
  /* Neu zeichnen, ohne dass das Raster unter der Werkbank an den Anfang springt. */
  function redraw() {
    const q = '.dock-pane.on .b-scroll', g = document.querySelector(q), t = g ? g.scrollTop : 0;
    UI.render();
    const g2 = document.querySelector(q);
    if (g2) g2.scrollTop = t;
  }
  function wsSel() { const v = UI.ws.sel(); return v && (v.charAt(0) === 'w' || v.charAt(0) === 'u') ? v : null; }

  /* Zustand bereinigen: was nicht mehr im Lager liegt, verschwindet von der Werkbank und aus der Verkaufsvormerkung. */
  B.tidy = function () {
    if (S.a && SP.invCount(S.a) < 1) S.a = null;
    if (S.b && SP.invCount(S.b) < (S.b === S.a ? 2 : 1)) S.b = null;
    if (!S.a && S.b) { S.a = S.b; S.b = null; }
    if (!S.a || (S.ask === 'craft' && !S.b)) S.ask = '';
    if (S.last && SP.invCount(S.last.key) < 1) S.last = null;
    if (S.sell && (S.sell.charAt(0) === 'w' ? SP.invCount(S.sell.slice(2)) < 1 : !SP.save.ups[S.sell.slice(2)])) S.sell = null;
  };
  B.sub = function (v) { if (v === 'bank' || v === 'buch') S.sub = v; };
  B.shop = function (v) { if (v === 'waffen' || v === 'rezepte' || v === 'verkauf') S.shop = v; };
  B.state = function () { return { a: S.a, b: S.b, last: S.last, ask: S.ask, sub: S.sub, sell: S.sell }; };
  /* Entwicklerparameter ?bench=a,b: legt beide Zutaten auf, ohne zu fragen. */
  B.set = function (a, b) { S.a = a || null; S.b = b || null; S.last = null; S.ask = ''; S.sub = 'bank'; B.tidy(); };

  /* ---------- Werkbank ---------- */
  /* Legt die Waffe k in die Fassung which ('a' | 'b'; ohne Angabe in die erste freie, sind beide belegt in B). */
  B.put = function (k, which) {
    if (!SP.parseKey(k) || SP.invCount(k) < 1) return false;
    if (which !== 'a' && which !== 'b') which = !S.a ? 'a' : 'b';
    if (which === 'b' && !S.a) which = 'a';
    const other = which === 'a' ? S.b : S.a;
    if (other === k && SP.invCount(k) < 2) { toast('Davon liegt nur ein Exemplar im Lager'); SP.audio.play('error'); return false; }
    S[which] = k; S.last = null; S.ask = ''; S.sub = 'bank';
    SP.audio.play('equip');
    redraw();
    return true;
  };
  function socket(which) {
    const k = S[which], p = k && SP.parseKey(k), d = k && SP.MODULES[p.id], T = which.toUpperCase();
    return '<button class="b-sock' + (k ? ' full' : '') + '" style="--tint:' + esc(k ? d.color : '#4dd8ff') + '" data-act="benchSock" data-arg="' + which + '" data-drop="b|' + which + '"' +
      ' aria-label="Fassung ' + T + ': ' + (k ? esc(wname(k)) + ' – antippen legt zurück' : 'leer') + '"><i class="b-tag">' + T + '</i>' +
      (k ? icon(k) + '<i class="b-lv">' + p.lvl + '</i>' + (SP.freeCount(k) < (S.a === S.b ? 2 : 1) ? '<i class="b-eq" title="ausgerüstet">●</i>' : '') + '<span class="b-name">' + shy(d.name) + '</span>'
         : '<b class="plus">+</b><span class="b-name dim">Zutat</span>') + '</button>';
  }
  function outBox(state, k, label, tint) {
    const p = k && SP.parseKey(k);
    return '<div class="b-out s-' + state + '" style="--tint:' + esc(tint || (k ? SP.MODULES[p.id].color : '#4dd8ff')) + '">' +
      (state === 'unknown' ? '<b class="q">?</b>' : state === 'bad' ? '<b class="q x">✕</b>' : k ? icon(k) + '<i class="b-lv">' + p.lvl + '</i>' : '<b class="q idle">?</b>') +
      '<span class="b-name' + (k && state !== 'unknown' ? '' : ' dim') + '">' + shy(label) + '</span></div>';
  }
  /* Kennzahlen-Vergleich Zutaten → Ergebnis */
  function compare(a, b, out) {
    const st = SP.shipStats(SP.save.ship), w = function (k) { return SP.buildWeapon(k, st); }, x = w(a), y = b && b !== a ? w(b) : null, z = w(out);
    return '<span class="b-cmp">DPS <b>' + num(x.dps) + (y ? ' + ' + num(y.dps) : '') + ' → ' + num(z.dps) + '</b> · Hitze <b>' + num(x.heat, 1) + (y ? ' + ' + num(y.heat, 1) : '') + ' → ' + num(z.heat, 1) + '</b>/s</span>';
  }
  /* Der Zustand der Werkbank als { out, msg, cls, acts } */
  function view() {
    const wide = UI.ws.mode() === 'wide', how = wide ? 'Waffe im Lager antippen, dann eine Fassung – oder hierher ziehen.' : 'Unten eine Waffe antippen.';
    if (S.ask) {
      const what = S.ask === 'craft' ? 'Bauen' : S.ask === 'split' ? 'Teilen' : 'Zerlegen';
      return { out: outBox('idle', null, 'Sicher?'), cls: 'warn', msg: 'Davon ist kein freies Exemplar mehr da: ' + what + ' verbraucht die <b>ausgerüstete</b> Waffe.' + (S.ask === 'unfuse' ? ' Ihre Fassung wird leer.' : ' Das Ergebnis übernimmt ihre Fassung.'),
        acts: btn('benchYes', '', 'Trotzdem ' + what.toLowerCase(), 'pri') + btn('benchNo', '', 'Abbrechen') };
    }
    if (S.last && !S.a) {
      const k = S.last.key, d = M(k), free = SP.freeCount(k) > 0 && SP.activeSlots().indexOf(null) >= 0;
      return { out: outBox('done' + (S.last.fresh ? ' fresh' : ''), k, d.name), cls: 'ok',
        msg: (S.last.fresh ? '<b>Neues Rezept im Buch: ' + plain(d.name) + '!</b> ' : '<b>' + wname(k) + '</b> liegt im Lager. ') + '<span class="b-cmp">' + H.weaponLine(k).split(' · ').slice(1, 4).join(' · ') + '</span>',
        acts: btn('benchPut', k, 'Weiter kombinieren', 'pri') + (free ? btn('equipW', k, 'Ausrüsten') : '') };
    }
    if (!S.a) return { out: outBox('idle', null, 'Ergebnis'), cls: '', msg: 'Zwei Waffen auflegen und sehen, was daraus wird. ' + how, acts: btn('benchGo', '', 'Bauen', 'pri', true) };
    if (!S.b) {
      const bd = SP.breakdown(S.a), p = SP.parseKey(S.a);
      let acts = '', msg = 'Zweite Zutat auflegen. ' + (wide ? '' : how);
      if (bd.split) acts += btn('benchSplit', '', 'Teilen → 2× Stufe ' + (p.lvl - 1));
      if (bd.unfuse) acts += btn('benchUnfuse', '', 'Zerlegen');
      if (bd.unfuse) msg += ' <span class="b-cmp">Zerlegen ergibt <b>' + wname(bd.unfuse[0]) + ' + ' + wname(bd.unfuse[1]) + '</b>.</span>';
      else if (bd.split) msg += ' <span class="b-cmp">Teilen ergibt zweimal <b>' + wname(bd.split) + '</b>.</span>';
      return { out: outBox('idle', null, 'Ergebnis'), cls: '', msg: msg, acts: acts || btn('benchGo', '', 'Bauen', 'pri', true) };
    }
    const c = SP.combine(S.a, S.b);
    if (!c.ok) return { out: outBox('bad', null, 'passt nicht'), cls: 'warn', msg: c.text + ' <span class="b-cmp">Nichts wird verbraucht.</span>', acts: btn('benchGo', '', 'Bauen', 'pri', true) };
    const d = SP.MODULES[c.id];
    if (c.kind === 'level') return { out: outBox('known', c.key, 'Stufe ' + c.lvl), cls: '', msg: '<b>' + plain(d.name) + ' Stufe ' + c.lvl + '</b> · ' + compare(S.a, S.b, c.key), acts: btn('benchGo', '', 'Verschmelzen → Stufe ' + c.lvl, 'pri') };
    if (!c.known) return { out: outBox('unknown', null, 'unbekannt', '#ffffff'), cls: 'ok', msg: '<b>Das passt zusammen</b> – was entsteht, ist noch unbekannt. Probier es aus: das Rezept landet im Buch, und Zerlegen gibt beide Zutaten zurück.', acts: btn('benchGo', '', 'Ausprobieren', 'pri') };
    return { out: outBox('known', c.key, d.name), cls: '', msg: '<b>' + wname(c.key) + '</b> · ' + compare(S.a, S.b, c.key), acts: btn('benchGo', '', 'Bauen', 'pri') };
  }
  /* Raster des Lagers unter der Werkbank (schmal und mittel; breit steht das Lager links daneben): antippen legt auf.
     Liegt A schon, sagt jede Kachel, was sie mit A ergäbe – Ungültiges ist abgedunkelt. */
  function grid() {
    const s = SP.save, order = Object.keys(SP.MODULES);
    const keys = Object.keys(s.inv).sort(function (x, y) {
      const px = SP.parseKey(x), py = SP.parseKey(y);
      return order.indexOf(px.id) - order.indexOf(py.id) || py.lvl - px.lvl || (py.rate + py.crit) - (px.rate + px.crit);
    });
    const hintFor = S.a && !S.b && !S.ask ? S.a : null;
    return '<div class="inv b-grid">' + keys.map(function (k) {
      const p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], on = (S.a === k ? 1 : 0) + (S.b === k ? 1 : 0), rest = n - on;
      let tag = '', dimmed = rest < 1;
      if (hintFor && rest > 0) {
        const c = SP.combine(hintFor, k);
        if (!c.ok) dimmed = true;
        else tag = c.kind === 'level' ? '→ Stufe ' + c.lvl : c.known ? '= ' + plain(SP.MODULES[c.id].name) : '= ?';
      }
      return '<button class="tile shop' + (dimmed ? ' none' : '') + (on ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="benchTile" data-arg="' + esc(k) + '" data-drag="w|' + esc(k) + '" title="' + esc(d.name) + '">' +
        icon(k) + '<span class="t-lv">' + p.lvl + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') + '<span class="t-up">' + UI.dock.upBadge(p) + '</span>' +
        (SP.freeCount(k) < n ? '<span class="t-eq" title="ausgerüstet">●</span>' : '') + tname(d.name) + '<span class="t-price' + (tag ? ' b-hint' : '') + '">' + (on ? 'liegt auf' : tag) + '</span></button>';
    }).join('') + '</div>';
  }
  function bankHtml(mode) {
    const v = view();
    return '<div class="bench' + (S.last && !S.a ? ' reveal' : '') + '"><div class="b-row">' + socket('a') + '<i class="b-op">+</i>' + socket('b') + '<i class="b-op arrow">▶</i>' + v.out + '</div>' +
      '<p class="b-msg ' + v.cls + '" role="status">' + v.msg + '</p></div>' +
      (mode === 'wide' ? '<div class="b-scroll"></div>' : '<div class="b-scroll">' + grid() + '</div>') +
      '<div class="b-act">' + v.acts + '</div>';
  }

  /* ---------- Rezeptbuch ---------- */
  function routeText(id) {
    const have = {}, rs = SP.fusionRoutes(id);
    Object.keys(SP.save.inv).forEach(function (k) { have[SP.parseKey(k).id] = true; });
    const r = rs.filter(function (x) { return have[x[0]] && have[x[1]]; })[0] || rs[0];
    return plain(SP.MODULES[r[0]].name) + ' + ' + plain(SP.MODULES[r[1]].name) + (rs.length > 1 ? ' <span class="small">(oder ' + (rs.length - 1) + (rs.length > 2 ? ' andere Wege' : ' anderer Weg') + ')</span>' : '');
  }
  function bookHtml() {
    const all = SP.recipeList(), known = SP.knownRecipes(), dev = SP.dev();
    const rows = known.map(function (id) { return { id: id, lv: SP.recipeBuildLevels(id) }; }).sort(function (x, y) { return (y.lv.length ? 1 : 0) - (x.lv.length ? 1 : 0); });
    const can = rows.filter(function (r) { return r.lv.length; }).length;
    let h = '<div class="b-scroll book"><p class="b-count"><b>' + known.length + ' von ' + all.length + '</b> Rezepten entdeckt' + (can ? ' · <span class="ok">' + can + ' jetzt baubar</span>' : '') + '</p>';
    h += rows.map(function (r) {
      const d = SP.MODULES[r.id], lv = r.lv.slice(0, 3);
      return '<div class="rec' + (lv.length ? '' : ' off') + '" style="--tint:' + esc(d.color) + '">' + icon(r.id + ':1') +
        '<div class="grow"><b>' + plain(d.name) + '</b><p class="dim">' + routeText(r.id) + '</p></div><div class="rec-b">' +
        (lv.length ? lv.map(function (l, i) { return btn('fuse', r.id + '|' + l, i || l > 1 ? 'St. ' + l : 'Bauen', i ? '' : 'pri'); }).join('') : '<span class="lock">Zutaten<br>fehlen</span>') + '</div></div>';
    }).join('');
    if (!known.length) h += '<div class="card"><h3>Noch kein Rezept entdeckt</h3><p class="dim">Lege an der Werkbank zwei verschiedene Waffen derselben Stufe zusammen. Was funktioniert, steht danach hier und lässt sich mit einem Tipp nachbauen. Der Händler verkauft außerdem Rezepte.</p></div>';
    h += '<div class="card rules"><h3>Grundregeln</h3><p class="dim">Zwei gleiche Waffen derselben Stufe → eine der nächsten Stufe. · Teilen macht daraus wieder zwei. · Zerlegen gibt die Zutaten einer Fusion zurück. · Alles ist kostenlos und umkehrbar. · Gebaut wird hier nur aus freien Waffen, nie aus ausgerüsteten.</p></div>';
    if (dev) {
      h += '<h4>Alle Rezepte (Entwickler)</h4><p class="dim small hint">Nur im Entwicklermodus (Menü „Spielstand"). Antippen baut aus dem Lager; fehlen Zutaten, wird die Waffe auf Stufe 1 einfach ins Lager gelegt.</p><div class="inv">' +
        all.map(function (id) {
          const d = SP.MODULES[id], lv = SP.recipeBuildLevels(id)[0];
          return '<button class="tile shop' + (SP.knows(id) ? '' : ' unk') + '" style="--tint:' + esc(d.color) + '" data-act="devRecipe" data-arg="' + esc(id) + '" title="' + esc(plain(d.name) + ': ' + d.desc) + '">' +
            icon(id + ':1') + tname(d.name) + '<span class="t-price">' + (lv ? 'baubar St. ' + lv : '+ ins Lager') + '</span></button>';
        }).join('') + '</div>';
    }
    return h + '</div>';
  }
  /* Inhalt des Reiters „Werkbank": Umschalter Werkbank | Rezeptbuch, darunter der gewählte Teil. */
  B.html = function (mode) {
    const n = SP.knownRecipes().length, all = SP.recipeList().length;
    const seg = function (v, label) { return '<button class="b-seg' + (S.sub === v ? ' on' : '') + '" data-act="benchSub" data-arg="' + v + '" aria-pressed="' + (S.sub === v) + '">' + label + '</button>'; };
    return '<div class="b-segs">' + seg('bank', 'Werkbank') + seg('buch', 'Rezeptbuch <span class="cnt">' + n + '/' + all + '</span>') + '</div>' + (S.sub === 'buch' ? bookHtml() : bankHtml(mode));
  };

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
         : '<b>Hier verkaufen</b><small>' + (mode === 'wide' ? 'Waffe oder Upgrade hierher ziehen – oder im Lager antippen und dann hier' : 'Unten antippen, dann hier bestätigen – oder hierher ziehen') + '</small>') + '</button>';
  }
  /* Inhalt des Reiters „Händler": Umschalter Waffen | Rezepte | Verkaufen; weapons = das Regal der Basiswaffen (workshop.js) */
  B.shopHtml = function (mode, weapons) {
    const s = SP.save, offer = SP.offer(), price = SP.RECIPE_PRICE, left = SP.recipeList().length - SP.knownRecipes().length;
    const seg = function (v, label) { return '<button class="b-seg' + (S.shop === v ? ' on' : '') + '" data-act="shopSub" data-arg="' + v + '" aria-pressed="' + (S.shop === v) + '">' + label + '</button>'; };
    let h = '<div class="b-segs">' + seg('waffen', 'Waffen') + seg('rezepte', 'Rezepte <span class="cnt">' + offer.length + '</span>') + seg('verkauf', 'Verkaufen') + '</div><div class="b-scroll">';
    if (S.shop === 'waffen') return h + weapons + '</div>';
    if (S.shop === 'rezepte') return h + '<p class="b-count">Jedes Rezept <b>' + cr(price) + '</b></p>' + (offer.length ? '<p class="dim small hint">' + (offer.length < SP.RECIPE_OFFER.size ? 'Die letzten ' + offer.length : 'Zehn') + ' Rezepte, die du noch nicht kennst – nach jedem Flug andere. Gekauft wird die Zutatenliste: sie steht danach im Rezeptbuch, die Waffe baust du selbst.</p>' +
      '<div class="inv recs">' + offer.map(function (id) {
        const d = SP.MODULES[id];
        return '<button class="tile shop rcp" style="--tint:' + esc(d.color) + '" data-act="buyRecipe" data-arg="' + esc(id) + '"' + (s.credits < price ? ' disabled' : '') + ' title="' + esc(plain(d.name) + ': ' + d.desc) + '">' +
          icon(id + ':1') + '<span class="t-rc">Rezept</span>' + tname(d.name) + '<span class="t-price">' + cr(price) + '</span></button>';
      }).join('') + '</div>' : '<p class="dim hint">' + (left ? 'Gerade kein Rezept im Angebot.' : 'Du kennst alle Rezepte des Händlers.') + '</p>') + '</div>';
    h += zoneHtml(mode);
    if (mode !== 'wide') {
      h += '<div class="inv sellgrid">' + Object.keys(s.inv).map(function (k) {
        const p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k];
        return '<button class="tile shop' + (S.sell === 'w|' + k ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="sellTile" data-arg="w|' + esc(k) + '" data-drag="w|' + esc(k) + '" title="' + esc(d.name) + '">' +
          icon(k) + '<span class="t-lv">' + p.lvl + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') + (SP.freeCount(k) < n ? '<span class="t-eq" title="ausgerüstet">●</span>' : '') + tname(d.name) + '<span class="t-price">' + cr(SP.sellValue(k)) + '</span></button>';
      }).join('') + Object.keys(SP.WUP).filter(function (u) { return s.ups[u] > 0; }).map(function (u) {
        const d = SP.WUP[u];
        return '<button class="tile shop up' + (S.sell === 'u|' + u ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="sellTile" data-arg="u|' + esc(u) + '" data-drag="u|' + esc(u) + '" title="' + esc(d.name) + '">' +
          '<canvas class="uicon" data-u="' + esc(u) + '" width="96" height="96"></canvas><span class="t-n">×' + s.ups[u] + '</span><span class="t-name">' + d.short + '</span><span class="t-price">' + cr(SP.UP_SELL) + '</span></button>';
      }).join('') + '</div>';
    }
    return h + '<p class="dim small hint">Erlös: die Hälfte des Kaufpreises der enthaltenen Basiswaffen, je Stufe das Doppelte. Eingebaute Upgrades kommen vorher zurück ins Lager. Ausgerüstetes geht erst weg, wenn kein freies Exemplar mehr da ist – die letzte Waffe bleibt.</p></div>';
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
    if (!r.ok) { toast(r.why === 'last' ? 'Die letzte Waffe bleibt an Bord' : 'Das lässt sich nicht verkaufen'); SP.audio.play('error'); return false; }
    SP.audio.play('buy');
    toast(name + ' verkauft: +◈ ' + SP.util.fmt(r.gain) + (filled() < f ? ' – eine Fassung ist jetzt leer' : ''));
    return true;
  };

  /* ---------- Bauen ---------- */
  function celebrate(r) {
    const d = SP.MODULES[r.id];
    SP.audio.play(r.kind === 'level' ? 'merge' : 'fuse', r.kind === 'level' ? undefined : { delay: 0.1 });
    if (r.fresh) SP.audio.play('pickUp', { delay: 0.75 });
    toast(r.fresh ? 'Neues Rezept: ' + plain(d.name) : plain(d.name) + ' Stufe ' + r.lvl + ' gebaut');
  }
  function craft() {
    const f = filled(), r = SP.act.craft(S.a, S.b);
    if (!r.ok) { toast(r.text || 'Das lässt sich nicht bauen'); SP.audio.play('error'); return; }
    S.a = S.b = null; S.ask = ''; S.last = { key: r.key, fresh: r.fresh, kind: r.kind };
    celebrate(r);
    if (filled() < f) toast('Gebaut – eine Fassung am Schiff ist jetzt leer');
  }
  function split() {
    const k = S.a, r = SP.act.split(k);
    S.ask = '';
    if (!r.ok) { SP.audio.play('error'); return; }
    S.a = S.b = SP.invCount(r.key) >= 2 ? r.key : null; S.last = null;   // die beiden Hälften liegen auf: nochmal bauen macht es rückgängig
    SP.audio.play('split');
  }
  function unfuse() {
    const k = S.a, bd = SP.breakdown(k), f = filled(), r = SP.act.unfuse(k);
    S.ask = '';
    if (!r.ok) { SP.audio.play('error'); return; }
    S.a = bd.unfuse[0]; S.b = bd.unfuse[1]; S.last = null;               // die Zutaten liegen auf
    SP.audio.play('split');
    toast((r.fresh ? 'Neues Rezept: ' : 'Zerlegt: ') + plain(SP.MODULES[r.id].name) + (filled() < f ? ' – eine Fassung ist jetzt leer' : ''));
  }
  /* Abkürzung im Lager (Waffe auf Waffe gezogen): dieselben Regeln wie an der Werkbank. Müsste dafür ein ausgerüstetes
     Exemplar verbraucht werden, liegen beide stattdessen auf der Werkbank und warten dort auf die Bestätigung. */
  B.quick = function (a, b) {
    const c = SP.combine(a, b);
    if (!c.ok) { toast(c.text); SP.audio.play('error'); return; }
    if (SP.combineUsesEquipped(a, b)) {
      S.a = a; S.b = b; S.last = null; S.ask = 'craft'; S.sub = 'bank';
      UI.ws.select(null);
      toast('Liegt auf der Werkbank – dort bestätigen');
      UI.wsTab('werkbank');
      return;
    }
    const f = filled(), r = SP.act.craft(a, b);
    if (!r.ok) { toast(r.text || 'Das lässt sich nicht bauen'); SP.audio.play('error'); return; }
    celebrate(r);
    UI.ws.select('w|' + r.key);
    if (filled() < f) toast('Gebaut – eine Fassung am Schiff ist jetzt leer');
  };

  Object.assign(A, {
    benchSub: function (v) { B.sub(v); redraw(); },
    /* Fassung antippen: belegt = zurücklegen; leer = die im Lager gewählte Waffe auflegen (Tipp-Tipp) */
    benchSock: function (which) {
      if (S[which]) { S[which] = null; S.ask = ''; B.tidy(); redraw(); return; }
      const v = UI.ws.sel();
      if (v && v.charAt(0) === 'w') { B.put(v.slice(2), which); return; }
      toast(UI.ws.mode() === 'wide' ? 'Erst eine Waffe im Lager antippen – oder sie hierher ziehen' : 'Unten eine Waffe antippen');
    },
    /* Kachel im Raster unter der Werkbank: auflegen; liegt sie schon auf und ist kein weiteres Exemplar da, zurücklegen */
    benchTile: function (k) {
      const on = (S.a === k ? 1 : 0) + (S.b === k ? 1 : 0);
      if (on && SP.invCount(k) - on < 1) { if (S.b === k) S.b = null; else S.a = null; S.ask = ''; B.tidy(); redraw(); return; }
      B.put(k);
    },
    /* Knopf „Auf die Werkbank" im Detailblatt und „Weiter kombinieren" am Ergebnis */
    benchPut: function (k) {
      if (S.last && S.last.key === k && !S.a) { S.last = null; B.put(k, 'a'); return; }
      if (!B.put(k)) return;
      if (UI.ws.tab() !== 'werkbank') { UI.ws.select(null); UI.wsTab('werkbank'); }
    },
    benchGo: function () {
      if (!S.a || !S.b) return;
      const c = SP.combine(S.a, S.b);
      if (c.ok && SP.combineUsesEquipped(S.a, S.b)) { S.ask = 'craft'; redraw(); return; }
      craft();
    },
    benchSplit: function () { if (!S.a) return; if (SP.freeCount(S.a) < 1) { S.ask = 'split'; redraw(); return; } split(); },
    benchUnfuse: function () { if (!S.a) return; if (SP.freeCount(S.a) < 1) { S.ask = 'unfuse'; redraw(); return; } unfuse(); },
    benchYes: function () { const w = S.ask; if (w === 'craft') craft(); else if (w === 'split') split(); else if (w === 'unfuse') unfuse(); if (S.ask) { S.ask = ''; redraw(); } },
    benchNo: function () { S.ask = ''; redraw(); },
    /* Rezeptbuch: baut das Rezept aus freien Waffen des Lagers ("id" = niedrigste mögliche Stufe, "id|stufe") */
    fuse: function (arg) {
      const p = String(arg).split('|'), r = SP.act.buildRecipe(p[0], +p[1] || 0);
      if (!r.ok) { if (r.why === 'none') { toast('Dafür fehlen freie Zutaten im Lager'); SP.audio.play('error'); } return; }
      SP.audio.play('fuse', { delay: 0.1 });
      toast(plain(SP.MODULES[r.id].name) + ' Stufe ' + r.lvl + ' gebaut');
    },
    devRecipe: function (id) {
      if (!SP.dev()) return;
      if (SP.recipeBuildLevels(id).length) { A.fuse(id); return; }
      if (SP.act.devGive(id).ok) { SP.audio.play('pickUp'); toast(plain(SP.MODULES[id].name) + ' ins Lager gelegt (Entwickler)'); }
    },
    buyRecipe: function (id) {
      const r = SP.act.buyRecipe(id);
      if (H.bought(r)) toast('Rezept gekauft: ' + plain(SP.MODULES[id].name) + ' – steht im Rezeptbuch');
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
