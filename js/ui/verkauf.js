/* Verkauf beim Händler (SP.ui.verkauf): ein Tipp auf eine Kachel legt ein Exemplar oben in den Korb, ein Tipp im Korb legt es
   zurück, ein Knopf verkauft alles zusammen (SP.act.sellAll); danach lässt sich der ganze Verkauf zurücknehmen.
   Der Korb ist nur Anzeige: Bis zum Verkauf bleibt alles im Lager, beim Verlassen des Bereichs ist er leer.
   Stücke heißen "w|<Waffe>", "u|<Upgrade>" und "g|<Gerät>". Ein Tipp zeichnet nur Korb und Kachel neu, nicht das ganze Dock. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, V = UI.verkauf = {};
  const btn = H.btn, cr = H.cr, esc = H.esc, toast = UI.toast;
  const HOCH = 4;        // ab dieser Stufe wird vor dem Verkauf gefragt
  const HALTEN = 480;    // ms bis langes Drücken das Blatt zeigt
  let korb = {}, sicher = false, blatt = null, fertig = 0;   // korb: Stück → Anzahl · fertig = Erlös des letzten Verkaufs

  function plain(n) { return n.replace(/\u00ad/g, ''); }
  function art(v) { return v.charAt(0); }
  function key(v) { return v.slice(2); }
  function info(v) {
    const k = key(v);
    if (art(v) === 'u') { const d = SP.WUP[k]; return d && { name: d.short, lvl: 0, color: d.color, gain: SP.UP_SELL, frei: SP.save.ups[k] || 0, da: SP.save.ups[k] || 0, bild: '<canvas class="uicon" data-u="' + esc(k) + '" width="96" height="96"></canvas>' }; }
    if (art(v) === 'g') { const p = SP.parseGear(k); return p && { id: p.id, name: p.d.name, lvl: p.lvl, v: p.v, color: p.d.color, gain: SP.itemSell(k), frei: SP.gearFree(k), lose: SP.gearSpare(k), da: SP.gearCount(k), bild: '<canvas class="gicon" data-g="' + p.d.zeigt + '" data-c="' + p.d.color + '" width="96" height="96"></canvas>' }; }
    const p = SP.parseKey(k), d = p && SP.MODULES[p.id];
    return d && { id: p.id, name: d.name, lvl: p.lvl, stell: p.stell, v: p.v, up: p.rate + p.crit, color: d.color, gain: SP.sellValue(k), frei: SP.freeCount(k), lose: SP.spareCount(k), da: SP.invCount(k), bild: '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas>' };
  }
  function bar(i) { return i.gain - Math.min(SP.vWert(i.v || 0), SP.fondsDrin()); }   // Erlös eines Stücks in Credits
  function im(v) { return korb[v] || 0; }
  function stuecke() { return Object.keys(korb); }
  /* Exemplare derselben Waffe bzw. desselben Geräts über alle Stufen: nach dem Verkauf noch da? */
  function letztes(v, i) {
    const inv = art(v) === 'w' ? SP.save.inv : SP.save.gear, parse = art(v) === 'w' ? SP.parseKey : SP.parseGear;
    return Object.keys(inv).every(function (k) { const p = parse(k); return !p || p.id !== i.id || inv[k] <= im(art(v) + '|' + k); });
  }
  /* Was an einem Stück im Korb besonders ist; '' = nichts */
  function warnung(v) {
    if (art(v) === 'u') return '';
    const i = info(v), l = [];
    if (im(v) > i.lose) l.push('installed in ' + SP.otherShips(key(v), art(v) === 'g').join(', '));
    if (letztes(v, i)) l.push('last copy');
    if (i.lvl >= HOCH) l.push('Level ' + i.lvl);
    if (i.up) l.push('with upgrades');
    if (i.v) l.push('refined' + SP.vName(i.v) + ' (refunded' + (SP.fondsDrin() ? ' to the refinement fund' : '') + ')');
    return l.join(', ');
  }
  /* Erlös in Credits. Was an Veredelung aus der Veredelungskasse bezahlt ist, geht dorthin zurück und zählt nicht mit (SP.vErstatten). */
  V.summe = function () {
    let edel = 0; const s = stuecke().reduce(function (o, v) { const i = info(v); o.n += korb[v]; o.gain += korb[v] * i.gain; edel += korb[v] * SP.vWert(i.v || 0); return o; }, { n: 0, gain: 0 });
    s.gain -= Math.min(edel, SP.fondsDrin()); return s;
  };
  V.korb = function () { return Object.assign({}, korb); };
  V.leeren = function () { korb = {}; sicher = false; blatt = null; fertig = 0; };
  /* Was nicht mehr frei im Lager liegt, fällt aus dem Korb. */
  V.tidy = function () {
    stuecke().forEach(function (v) { const i = info(v), n = i ? Math.min(korb[v], i.frei) : 0; if (n > 0) korb[v] = n; else delete korb[v]; });
    if (blatt && !(info(blatt) && info(blatt).da)) blatt = null;
  };

  /* Doppelte der Stufe 1 ohne Upgrades und Veredelung: von jeder Waffe und jedem Gerät bleibt eines */
  function doppelte() {
    const l = {};
    Object.keys(SP.save.inv).forEach(function (k) { const p = SP.parseKey(k); if (p && p.lvl === 1 && !p.rate && !p.crit && !p.v) l['w|' + k] = Math.min(SP.spareCount(k), SP.invCount(k) - 1); });
    Object.keys(SP.save.gear).forEach(function (k) { const p = SP.parseGear(k); if (p && p.lvl === 1 && !p.v) l['g|' + k] = Math.min(SP.gearSpare(k), SP.gearCount(k) - 1); });
    Object.keys(l).forEach(function (v) { if (l[v] <= im(v)) delete l[v]; });
    return l;
  }

  /* ---------- Darstellung ---------- */
  function korbHtml() {
    const l = stuecke(), s = V.summe(), dop = Object.keys(doppelte()).length, warn = l.map(warnung).filter(Boolean);
    const zurueck = !l.length && fertig && SP.undoKind() === 'sell';
    const inhalt = l.length ? l.map(function (v) {
      const i = info(v), w = warnung(v);
      return '<button class="k-st' + (w ? ' warn' : '') + '" style="--tint:' + esc(i.color) + '" data-act="sellBack" data-arg="' + esc(v) + '" data-info="' + esc(v) + '" title="' + esc(plain(i.name) + (w ? ' – ' + w : '')) + '" aria-label="' + esc(plain(i.name)) + (w ? ', ' + w : '') + ', put back">' +
        i.bild + (i.lvl > 1 || i.v ? '<span class="t-lv">' + H.stufe(i) + '</span>' : '') + (korb[v] > 1 ? '<span class="t-n">×' + korb[v] + '</span>' : '') + (w ? '<span class="k-w">!</span>' : '') + '</button>';
    }).join('') : zurueck ? '<span class="k-t ok">Sold: +' + cr(fertig) + '</span>' + btn('sellUndo', '', 'Undo') : '<span class="k-t">Tap to put up for sale.<br><small>Press and hold for details.</small></span>';
    return '<div id="sellzone" class="korb' + (l.length ? ' voll' : '') + '" data-drop="sell"><div class="k-l">' + inhalt + (dop && !zurueck ? '<button class="b-chip k-dop" data-act="sellDup">Duplicates level 1</button>' : '') + '</div>' +
      btn('sellGo', '', sicher && warn.length ? '<span>Really sell? ' + cr(s.gain) + '</span><small>' + esc(kurz(warn)) + '</small>' : '<span>Sell all' + (s.n ? ' · ' + cr(s.gain) : '') + '</span>' + (s.n ? '<small>' + H.plural(s.n, 'item', 'items') + '</small>' : ''), sicher && warn.length ? 'danger' : 'pri', !s.n) + '</div>';
  }
  function kurz(warn) {
    const n = function (re) { return warn.filter(function (w) { return re.test(w); }).length; }, a = n(/last copy/), b = n(/Level/), c = n(/upgrades/), e = n(/refined/), d = warn.map(function (w) { return (/installed in ([^,]+)/.exec(w) || [])[1]; }).filter(function (x, i, l) { return x && l.indexOf(x) === i; });
    return 'Includes: ' + [d.length ? 'installed in ' + d.join(', ') : '', a ? (a > 1 ? a + '× ' : '') + 'last copy' : '', b ? 'high level' : '', c ? 'upgrades' : '', e ? 'refined items (refunded)' : ''].filter(Boolean).join(', ');
  }
  function kachel(v) {
    const i = info(v), rest = i.frei - im(v), fremd = i.lose < i.frei ? SP.otherShips(key(v), art(v) === 'g').join(', ') : '';
    return '<button class="tile shop' + (rest < 1 ? ' none' : '') + '" style="--tint:' + esc(i.color) + '" data-act="sellTile" data-arg="' + esc(v) + '" data-info="' + esc(v) + '"' + (rest > 0 ? ' data-drag="' + esc(v) + '"' : '') + ' title="' + esc(plain(i.name)) + (fremd ? ' – installed in ' + esc(fremd) : '') + '">' +
      i.bild + (i.lvl ? '<span class="t-lv' + (i.lvl > 1 || i.v ? '' : ' eins') + '">' + H.stufe(i) + '</span>' : '') + (i.up ? '<span class="t-up">' + SP.ui.dock.upBadge(SP.parseKey(key(v))) + '</span>' : '') + (rest > 1 ? '<span class="t-n">×' + rest + '</span>' : '') + (fremd ? '<span class="t-eq">●</span>' : '') +
      H.tname(i.name) + '<span class="t-price">' + (rest < 1 ? 'in basket' : cr(bar(i))) + '</span></button>';
  }
  function liste() {
    const g = Object.keys(SP.ITEMS), l = Object.keys(SP.save.inv).filter(function (k) { return SP.parseKey(k); }).map(function (k) { return 'w|' + k; })
      .concat(Object.keys(SP.WUP).filter(function (u) { return SP.save.ups[u] > 0; }).map(function (u) { return 'u|' + u; }))
      .concat(Object.keys(SP.save.gear).filter(function (k) { return SP.parseGear(k); }).sort(function (a, b) { const x = SP.parseGear(a), y = SP.parseGear(b); return g.indexOf(x.id) - g.indexOf(y.id) || y.lvl - x.lvl || y.v - x.v; }).map(function (k) { return 'g|' + k; }));
    return l.filter(function (v) { return info(v).frei > 0; });   // was ganz im aktuellen Schiff steckt, steht nicht zum Verkauf
  }
  function blattHtml() {
    if (!blatt) return '';
    const i = info(blatt), k = key(blatt), w = art(blatt) === 'w', act = btn('sellTile', blatt, im(blatt) >= i.frei ? i.frei ? 'In the basket' : 'On the ship – not for sale' : 'Put up for sale · ' + cr(bar(i)), 'pri', im(blatt) >= i.frei);
    return '<div class="b-pick k-blatt" style="--tint:' + esc(i.color) + '"><button class="x" data-act="sellInfoOff" aria-label="Close">✕</button><div class="w-top">' + (w ? H.peek(k) : '') + '<div class="grow"><h3>' + plain(i.name) + (i.lvl > 1 || i.v ? ' <span class="lv">Level ' + H.stufe(i) + '</span>' : '') + '</h3>' +
      (w ? H.bars(k) : '<p>' + (art(blatt) === 'g' ? SP.parseGear(k).d.desc : SP.WUP[k].name) + '</p>') + '</div></div>' + (w ? H.traitList(k) : '') + '<div class="b-act">' + act + '</div></div>';
  }
  V.html = function () {
    V.tidy(); const l = liste();
    return korbHtml() + '<div class="b-scroll verk">' + (l.length ? UI.raster.html('verkauf', 'sellgrid', l, kachel) : '<p class="dim small hint">Nothing to sell – everything is installed.</p>') + '</div>' + blattHtml();
  };

  /* ---------- Ändern ---------- */
  function neu(v) {   // Korb und die betroffenen Kacheln auffrischen; die Liste rollt nicht
    const z = document.getElementById('sellzone'); if (!z) return;
    const links = z.querySelector('.k-l').scrollLeft, tmp = document.createElement('div');
    tmp.innerHTML = korbHtml(); const f = tmp.firstChild; z.replaceWith(f); UI.lager.icons(f);
    const st = v && f.querySelector('[data-arg="' + v + '"]'); f.querySelector('.k-l').scrollLeft = links;
    if (st) st.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    UI.raster.frisch('verkauf', v || undefined);   // '' = alle
  }
  /* Das Bild einer Kachel fliegt zum Element z (Korb, linke Zutat der Werkbank); ohne Bewegungswunsch oder bei „Sparsam" entfällt es. */
  V.flug = function (von, z) {
    if (!von || !von.animate || SP.gfx.quality.stufe().fx === 0 || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    const c = von.canvas; if (!c || !z) return;
    const b = z.getBoundingClientRect(), g = document.createElement('canvas'); g.width = c.width; g.height = c.height; g.getContext('2d').drawImage(c, 0, 0);
    g.className = 'k-flug'; g.style.cssText = 'left:' + von.x + 'px;top:' + von.y + 'px'; document.body.appendChild(g);
    g.animate([{ transform: 'none' }, { transform: 'translate(' + (b.left + b.width / 2 - 22 - von.x) + 'px,' + (b.top + b.height / 2 - 22 - von.y) + 'px) scale(.8)', opacity: .7 }], { duration: 220, easing: 'ease-in' }).onfinish = function () { g.remove(); };
  };
  V.start = function (e) {   // Bild e und sein Platz, bevor neu gezeichnet wird
    if (!e) return null;
    const r = e.getBoundingClientRect(), c = document.createElement('canvas'); c.width = e.width; c.height = e.height; c.getContext('2d').drawImage(e, 0, 0);   // eine Kopie: das Element kann gleich ein anderes Bild tragen
    return { canvas: c, x: r.left + r.width / 2 - 22, y: r.top + r.height / 2 - 22, animate: !!e.animate };
  };
  /* Legt ein Exemplar in den Korb; true = es liegt drin. */
  V.put = function (v) {
    const i = info(v); if (!i) return false;
    if (im(v) >= i.frei) { toast(i.frei < 1 ? 'Equipped – remove it first' : 'All of these are already up for sale'); SP.audio.play('error'); return false; }
    if (art(v) === 'w') {
      const all = Object.keys(SP.save.inv).reduce(function (n, k) { return n + SP.save.inv[k] - im('w|' + k); }, 0);
      if (all < 2) { toast('The last weapon stays on board'); SP.audio.play('error'); return false; }
    }
    const von = V.start(document.querySelector('.sellgrid [data-arg="' + v + '"] canvas'));
    korb[v] = im(v) + 1; sicher = false; fertig = 0; SP.audio.play('equip');
    if (blatt) { blatt = null; UI.render(); } else neu(v);
    V.flug(von, document.querySelector('#sellzone [data-arg="' + v + '"]'));
    return true;
  };
  Object.assign(A, {
    sellTile: V.put,
    sellBack: function (v) { if (!im(v)) return; if (--korb[v] < 1) delete korb[v]; sicher = false; SP.audio.play('remove'); neu(v); },
    sellDup: function () { const l = doppelte(); Object.keys(l).forEach(function (v) { korb[v] = l[v]; }); sicher = false; fertig = 0; SP.audio.play('equip'); neu(''); },
    /* Besonderes im Korb: der erste Tipp fragt nach, der zweite verkauft. Sonst genügt einer. */
    sellGo: function () {
      if (!stuecke().length) return;
      if (!sicher && stuecke().some(warnung)) { sicher = true; neu('-'); return; }
      const r = SP.act.sellAll(korb);
      if (!r.ok) { toast(r.why === 'closed' ? 'Trader closed' : r.why === 'last' ? 'The last weapon stays on board' : 'This can\'t be sold'); SP.audio.play('error'); return; }
      V.leeren(); fertig = r.gain; SP.audio.play('buy'); UI.render();
    },
    sellUndo: function () {
      if (SP.undoKind() !== 'sell' || !SP.act.undo().ok) { toast('This can no longer be undone'); SP.audio.play('error'); }
      else SP.audio.play('remove');
      fertig = 0; UI.render();
    },
    sellInfoOff: function () { blatt = null; UI.render(); }
  });
  V.zeig = function (v) { if (info(v)) { blatt = v; UI.render(); } };

  /* Langes Drücken (Finger und Maus) oder Rechtsklick zeigt das Blatt; der Klick beim Loslassen zählt dann nicht. */
  let t = 0, x0 = 0, y0 = 0, frisst = false;
  function aus() { clearTimeout(t); t = 0; }
  document.addEventListener('pointerdown', function (e) {
    const el = e.target.closest && e.target.closest('[data-info]'); aus(); frisst = false;
    if (!el || e.button > 0) return;
    x0 = e.clientX; y0 = e.clientY; const v = el.dataset.info;
    t = setTimeout(function () { t = 0; frisst = true; if (UI.dragStop) UI.dragStop(); V.zeig(v); }, HALTEN);
  });
  document.addEventListener('pointermove', function (e) { if (t && Math.abs(e.clientX - x0) + Math.abs(e.clientY - y0) > 8) aus(); });
  document.addEventListener('pointerup', function () { aus(); if (frisst) setTimeout(function () { frisst = false; }, 60); });
  document.addEventListener('pointercancel', aus);
  document.addEventListener('click', function (e) { if (frisst) { frisst = false; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', function (e) { const el = e.target.closest && e.target.closest('[data-info]'); if (el && e.pointerType === 'mouse') { e.preventDefault(); V.zeig(el.dataset.info); } });
})();
