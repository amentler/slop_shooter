/* Geräte in der Werkstatt: Fassungen für Geräte am Schiff (Knöpfe; Orte setzt dock.js), Kacheln in Lager und Händler,
   Detailblatt mit Vorschau alt → neu, Kaufen, Einbauen, Ausbauen, Aufwerten, Verkaufen.
   Auswahl (UI.ws.sel): "g|<Gerät>:<Stufe>" = Kachel im Lager, "f|<Art>|<Platz>" = Fassung am Schiff, "k|<Gerät>" = Angebot
   des Händlers. Hauptweg ist Antippen: leere Fassung → Gerät wählen, oder Kachel → Fassung. Regeln und Preise fragt das hier
   nur ab (js/model/items.js), geändert wird über SP.act. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, W = UI.ws;
  const btn = H.btn, cr = H.cr, num = H.num, pct = H.pct, esc = H.esc, tname = H.tname, toast = UI.toast, bought = H.bought;
  const G = UI.gear = {}, TAU = Math.PI * 2;

  /* ---------- Texte ---------- */
  function n1(v) { return String(Math.round(v * 100) / 100); }
  function name(k) { const p = SP.parseGear(k); return p.d.name + SP.stufenName(p); }
  function ship() { return SP.save.ships[SP.save.ship]; }
  function shipName() { return SP.SHIPS[SP.save.ship].name; }
  function attrName(id) { return SP.ATTRS.filter(function (a) { return a.id === id; })[0].name; }
  /* „+30 Schild · Attribut Schild ×1,5 · Speicher +50": was ein Gerät auf dieser Stufe gibt; v = Veredelung, die gerade wirkt */
  const GANZ = { hull: 'Hull', shield: 'Shield', regen: 'Recharge', coDmg: 'Co-weapon damage' };
  function effect(id, lvl, v) {
    const d = SP.ITEMS[id], q = { id: id, lvl: lvl, v: v || 0, d: d }, x = SP.gearX(id, lvl) * SP.vMalX(q), y = SP.gearY(id, lvl), t = [], fx = d.fx || {};
    if (d.art === 'wcool') return '−' + pct(SP.vKuehl(lvl, q.v)) + '% weapon heat';
    if (GANZ[d.wert] && SP.vWirkt(q.v)) t.push(GANZ[d.wert] + (d.wert === 'coDmg' ? '' : ' of the ship') + ' ×' + n1(SP.vFaktor(q.v)));
    if (x) t.push((SP.FLACH[d.wert] ? 'up to +' : '+') + n1(x) + ' ' + d.unit);
    if (d.attr) t.push('Attribute ' + attrName(d.attr) + ' ×' + n1(1 + y)); else if (y || !x) t.push('×' + n1(1 + y) + ' ' + d.unit);
    if (fx.cap) t.push('Storage +' + fx.cap);
    if (fx.sDelay) t.push('Shield kicks in ' + n1(-fx.sDelay) + ' s sooner');
    return t.join(' · ');
  }
  /* Schiffswerte, die sich ändern, wenn in der Fassung k steckte: „Schild 50 → 80". Ein Waffenkühler wirkt nur auf seine Waffe. */
  const VALS = [['hull', 'Hull', 0], ['shield', 'Shield', 0], ['regen', 'Recharge/s', 1], ['sDelay', 'Shield delay s', 1], ['speed', 'Speed', 0], ['agility', 'Agility', 2], ['cool', 'Cooling/s', 1],
    ['energyGen', 'Energy/s', 1], ['energyCap', 'Storage', 0], ['repair', 'Repair/s', 1], ['reach', 'Pickup range', 0], ['coinReach', 'Coin magnet', 0]];
  G.diff = function (kind, slot, k) {
    if (kind === 'wcool') {
      const cut = function (x) { const p = SP.parseGear(x); return p ? SP.vKuehl(p.lvl, p.v) : 0; };
      return 'Weapon heat <b>−' + pct(cut(SP.fitAt(SP.save.ship, kind, slot))) + '% → −' + pct(cut(k)) + '%</b>';
    }
    const a = SP.shipStats(SP.save.ship), b = SP.gearTry(kind, slot, k), t = [], need = function (s) { return s.drawBoost + s.drawShield + s.drawRepair + s.drawMagnet + s.drawCo + SP.ENERGY.cool * s.cool; };
    VALS.forEach(function (v) { if (Math.abs(a[v[0]] - b[v[0]]) > 1e-9) t.push(v[1] + ' <b>' + num(a[v[0]], v[2]) + ' → ' + num(b[v[0]], v[2]) + '</b>'); });
    if (kind === 'copilot') {
      const had = !!SP.fitAt(SP.save.ship, kind, slot);
      if (!had && k) t.push('<b>+1 weapon slot</b> (cockpit)');
      const co = function (s) { return SP.coFaktor(s, SP.save.slots[SP.CO_SLOT] || SP.START_WEAPON + ':1'); };
      if (Math.abs(co(a) - co(b)) > 1e-9) t.push('Co-weapon damage <b>×' + n1(co(a)) + ' → ×' + n1(co(b)) + '</b>');
    }
    if (need(a) !== need(b)) t.push('Peak demand ' + num(need(a), 1) + ' → ' + num(need(b), 1) + '/s');
    return t.join(' · ');
  };
  /* Dasselbe als Pfeile: „Schild ▲▲". Für den ersten Blick; die Zahlen (G.diff) stehen unter „Details". */
  const LESS = { sDelay: 1 };   // hier ist weniger besser
  G.hint = function (kind, slot, k) {
    if (kind === 'wcool') { const cut = function (x) { const p = SP.parseGear(x); return p ? SP.vKuehl(p.lvl, p.v) : 0; }; return H.arrow('Heat', 1 - cut(SP.fitAt(SP.save.ship, kind, slot)), 1 - cut(k), false); }
    const a = SP.shipStats(SP.save.ship), b = SP.gearTry(kind, slot, k), need = function (s) { return s.drawBoost + s.drawShield + s.drawRepair + s.drawMagnet + s.drawCo + SP.ENERGY.cool * s.cool; }, t = [];
    VALS.forEach(function (v) { t.push(H.arrow(v[1].replace(/\/s$| s$/, ''), a[v[0]] * Math.pow(10, v[2]), b[v[0]] * Math.pow(10, v[2]), !LESS[v[0]])); });
    if (kind === 'copilot' && k && !SP.fitAt(SP.save.ship, kind, slot)) t.push('<span class="arr ok">Weapon slot ▲</span>');
    t.push(H.arrow('Demand', need(a), need(b), false));
    return t.filter(Boolean).slice(0, 3).join('');
  };
  /* Pfeile, dahinter die Zahlen für „Details" */
  function both(kind, slot, k) { return '<span class="arrs">' + G.hint(kind, slot, k) + '</span><span class="d-only">' + G.diff(kind, slot, k) + '</span>' + H.folgeZeile({ kind: kind, slot: slot, k: k }); }
  /* Zusatz zur Vorschau einer Aufwertung: der Faktor wirkt auf Attributpunkte – ohne Punkte erst später */
  function attrNote(id, l0, l1) {
    const d = SP.ITEMS[id];
    if (!d.attr || SP.FLACH[d.attr]) return '';   // Tempo und Wendigkeit wachsen abgeflacht: Den echten Zuwachs zeigt G.diff
    const a = SP.ATTRS.filter(function (x) { return x.id === d.attr; })[0], g = SP.attrAmp(SP.save.ship, d.attr), per = function (y) { return pct(a.per * (1 + y)); };
    return 'per level ' + a.name + ' <b>+' + per(g) + '% → +' + per(g + SP.gearY(id, l1) - SP.gearY(id, l0)) + '%</b>';
  }
  function join(a) { return a.filter(Boolean).join(' · '); }

  /* ---------- Fassungen am Schiff ---------- */
  /* Alle Fassungen des Schiffs für Geräte (ohne Kühlplätze der Waffen), vom Bug zum Heck. */
  G.places = function (id) {
    const out = [];
    ['copilot', 'shield', 'armor', 'gen', 'cooler', 'repair', 'tractor', 'boost'].forEach(function (kind) { for (let i = 0; i < SP.SHIPS[id][SP.EQ_SLOT[kind]]; i++) out.push({ kind: kind, slot: i }); });
    return out;
  };
  function armKind() { const v = W.sel() || '', p = v.charAt(0) === 'g' && SP.parseGear(v.slice(2)); return p && SP.gearFree(v.slice(2)) > 0 ? p.d.art : ''; }
  G.sockets = function () {
    const sel = W.sel(), arm = armKind();
    return G.places(SP.save.ship).map(function (q) {
      const k = SP.fitAt(SP.save.ship, q.kind, q.slot), p = k && SP.parseGear(k), id = q.kind + '|' + q.slot, K = SP.GEAR_KINDS[q.kind];
      return '<button class="gsock' + (k ? ' full' : '') + (sel === 'f|' + id ? ' sel' : '') + (arm === q.kind ? ' passt' : '') + '" style="--tint:' + esc(p ? p.d.color : '#7f93c4') + '" data-kind="' + q.kind + '" data-slot="' + q.slot + '" data-act="selF" data-arg="' + id + '" data-sel="f|' + id + '" data-drop="f|' + id + '"' +
        (k ? ' data-drag="f|' + id + '"' : '') + ' aria-label="' + esc(K.name + ': ' + (k ? p.d.name + ', level ' + p.lvl + SP.vName(p.v) : 'empty')) + '"><canvas class="gicon" data-g="' + (p ? p.d.zeigt : SP.ITEMS[SP.ITEM_OF[q.kind][0]].zeigt) + '" data-c="' + (p ? p.d.color : '#7f93c4') + '" width="64" height="64"></canvas>' +
        '<span class="g-t"><b>' + K.kurz + '</b><small class="sr">' + (k ? 'Level '+ p.lvl : 'empty') + '</small></span>' + (k ? '<i class="slv">' + H.stufe(p) + '</i>' : '<i class="g-plus">+</i>') + '</button>';
    }).join('');
  };
  /* Beim Ziehen und nach einer Auswahl: passende Fassungen bieten sich an, andere dunkeln ab (src = "g|…", "f|…" oder ''). */
  G.mark = function (src) {
    const k = !src ? null : src.charAt(0) === 'g' ? src.slice(2) : src.charAt(0) === 'f' ? SP.fitAt(SP.save.ship, src.split('|')[1], +src.split('|')[2]) : null;
    let kind = k ? SP.parseGear(k).d.art : armKind();
    if (kind === 'wcool') kind = '';   // Waffenkühler sitzen an den Waffenplätzen: das Blatt nennt sie
    document.querySelectorAll('.dock-bay .gsock').forEach(function (el) { el.classList.toggle('passt', el.dataset.kind === kind); el.classList.toggle('nofit', !!kind && el.dataset.kind !== kind); });
  };

  /* ---------- Kacheln ---------- */
  function keys() {
    const order = Object.keys(SP.ITEMS);
    return Object.keys(SP.save.gear).sort(function (a, b) { const x = SP.parseGear(a), y = SP.parseGear(b); return order.indexOf(x.id) - order.indexOf(y.id) || y.lvl - x.lvl || y.v - x.v; });
  }
  G.count = function () { return keys().reduce(function (n, k) { return n + SP.save.gear[k]; }, 0); };
  function icon(d) { return '<canvas class="gicon" data-g="' + d.zeigt + '" data-c="' + d.color + '" width="96" height="96"></canvas>'; }
  /* Nichts frei im Lager: ein Satz und, was der Händler für die leeren Fassungen dieses Schiffs hat */
  function leer() {
    const ids = SP.shopOpen() ? Object.keys(SP.ITEMS).filter(function (id) { return SP.fitOpen(SP.ITEMS[id].art) >= 0; }) : [];
    return '<p class="dim small hint">' + (keys().length ? 'Storage empty – everything is installed.' : 'Storage empty.') + (ids.length ? ' At the trader for your free mounts:' : '') + '</p>' + (ids.length ? angebote(ids) : '');
  }
  G.lager = function () {
    const sel = W.sel(), l = keys().filter(function (k) { return SP.gearFree(k) > 0; });
    return '<div class="inv" data-drop="inv">' + l.map(function (k) {
      const p = SP.parseGear(k), d = p.d, n = SP.gearFree(k), fremd = SP.gearSpare(k) < n ? SP.otherShips(k, true).join(', ') : '';
      return '<button class="tile gear' + (sel === 'g|' + k ? ' sel' : '') + (fremd ? ' eq' : '') + '" style="--tint:' + d.color + '" data-act="selG" data-arg="' + k + '" data-sel="g|' + k + '"' + ' data-drag="g|' + k + '" title="' + esc(d.name) + (fremd ? ' – also installed in ' + esc(fremd) : '') + '">' +
        icon(d) + '<span class="t-lv">' + H.stufe(p) + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') + (fremd ? '<span class="t-eq">●</span>' : '') + tname(d.name) + '</button>';
    }).join('') + '</div>' + (l.length ? '' : leer());
  };
  /* Hat eines der eigenen Schiffe eine Fassung für diese Art? */
  function usable(kind) { return kind === 'wcool' || Object.keys(SP.save.ships).some(function (id) { return SP.SHIPS[id][SP.EQ_SLOT[kind]] > 0; }); }
  G.shop = function () { return angebote(Object.keys(SP.ITEMS)); };
  function angebote(ids) {
    const sel = W.sel();
    return '<div class="inv gears">' + ids.map(function (id) {
      const d = SP.ITEMS[id], can = usable(d.art);
      return '<button class="tile shop gear' + (can ? '' : ' none') + (sel === 'k|' + id ? ' sel' : '') + '" style="--tint:' + d.color + '" data-act="selK" data-arg="' + id + '" data-sel="k|' + id + '" title="' + esc(d.desc) + '">' +
        icon(d) + tname(d.name) + '<span class="t-price">' + (can ? cr(SP.itemPrice(id)) : 'no mount') + '</span></button>';
    }).join('') + '</div>';
  }

  /* ---------- Detailblatt ---------- */
  function row(d, title, text, button) {
    return '<div class="gopt" style="--tint:' + d.color + '">' + icon(d) + '<div class="grow"><b>' + title + '</b><span class="dim">' + text + '</span></div>' + button + '</div>';
  }
  function broke(cost) { return SP.save.credits < cost; }
  /* Was in eine Fassung passt: Geräte aus dem Lager, dann Angebote des Händlers; except = was schon darin steckt. */
  function options(kind, slot, except) {
    const cur = except && SP.parseGear(except), own = keys().filter(function (k) { return SP.parseGear(k).d.art === kind && k !== except && SP.gearFree(k) > 0; });
    let h = '';
    if (own.length) h += '<h4>From storage</h4>' + own.map(function (k) { const p = SP.parseGear(k); return row(p.d, name(k), both(kind, slot, k), btn('gearFit', k + '|' + slot, cur ? 'Swap' : 'Install', 'pri')); }).join('');
    const buy = SP.shopOpen() ? Object.keys(SP.ITEMS).filter(function (id) { return SP.ITEMS[id].art === kind && !(cur && cur.id === id); }) : [];
    if (buy.length) h += '<h4>Buy</h4>' + buy.map(function (id) { const d = SP.ITEMS[id], c = SP.itemPrice(id); return row(d, d.name, both(kind, slot, SP.gearKey(id, 1)), btn('gearBuy', id + '|' + slot, 'Buy ' + cr(c), own.length ? '' : 'pri', broke(c))); }).join('');
    return h;
  }
  function raise(k, slot) {   // Aufwerten: Knopf und Vorschau
    const p = SP.parseGear(k), nk = SP.gearKey(p.id, p.lvl + 1, p.v);
    if (p.lvl >= SP.gearMax(p.id)) return { btn: '<span class="ok">Top level</span>', text: '' };
    const c = SP.itemUpCost(p.id, p.lvl), now = slot >= 0 ? join([G.diff(p.d.art, slot, nk), attrNote(p.id, p.lvl, p.lvl + 1)]) : p.d.attr ? 'Attribute ' + attrName(p.d.attr) + ' <b>×' + n1(1 + SP.gearY(p.id, p.lvl)) + ' → ×' + n1(1 + SP.gearY(p.id, p.lvl + 1)) + '</b>' : effect(p.id, p.lvl, p.v) + ' → <b>' + effect(p.id, p.lvl + 1, p.v) + '</b>';
    return { btn: btn('gearUp', k + '|' + (slot >= 0 ? slot : ''), 'Level ' + (p.lvl + 1) + ' · ' + cr(c), 'pri', broke(c)), text: (slot >= 0 ? '<p class="arrs">' + G.hint(p.d.art, slot, nk) + H.folgeZeile({ kind: p.d.art, slot: slot, k: nk }) + '</p>' : '') + '<p class="dim raise d-only"><b>Level ' + (p.lvl + 1) + ':</b> ' + now + '</p>' };
  }
  /* Veredeln: der wirkliche Zuwachs. In einer Fassung als Schiffswert davor und danach (so genau, dass der Unterschied zu sehen ist), im
     Lager als Wirkung des Geräts. */
  function vKnoten(k, slot) {
    const p = SP.parseGear(k), into = slot >= 0, nk = SP.gearKey(p.id, p.lvl, p.v + 1), w = p.d.wert, f = SP.vFaktor(p.v + 1) / SP.vFaktor(p.v), q = SP.parseGear(nk);
    const paar = function (n, a, b, d) { while (num(a, d) === num(b, d) && d < 4) d++; return n + ' ' + num(a, d) + ' → ' + num(b, d); };
    let t = '';
    if (!SP.endlosAktiv()) t = '';
    else if (into && p.d.art !== 'copilot') {
      const a = SP.shipStats(SP.save.ship), b = SP.gearTry(p.d.art, slot, nk);
      t = VALS.filter(function (v) { return Math.abs(a[v[0]] - b[v[0]]) > 1e-6; }).slice(0, 2).map(function (v) { return paar(v[1], a[v[0]], b[v[0]], v[2]); }).join(' · ');
    } else if (into) {
      const co = SP.save.slots[SP.CO_SLOT] || SP.START_WEAPON + ':1', a = SP.coFaktor(SP.shipStats(SP.save.ship), co), b = SP.coFaktor(SP.gearTry(p.d.art, slot, nk), co);
      t = paar('Co-weapon ×', a, b, 2).replace('× ', '×').replace('→ ', '→ ×');
    } else t = p.d.art === 'wcool' ? 'Heat −' + pct(SP.vKuehl(p.lvl, p.v)) + '% → −' + pct(SP.vKuehl(q.lvl, q.v)) + '%' : GANZ[w] ? '+' + pct(f - 1) + '% ' + GANZ[w] : paar(p.d.unit, SP.gearX(p.id, p.lvl) * SP.vMalX(p), SP.gearX(p.id, p.lvl) * SP.vMalX(q), 0);
    return H.vKnoten('g', k, into ? slot : undefined, t || 'already at its maximum');
  }
  function placeName(kind, i) { return kind === 'wcool' ? (i === SP.CO_SLOT ? 'Cockpit weapon' : 'Weapon in mount ' + UI.dock.label(i)) : SP.GEAR_KINDS[kind].name; }
  /* Belegte Fassungen des Schiffs, in die k passt, zum Tauschen; bei Waffenkühlern auch die freien Kühlplätze. */
  function targets(k) {
    const p = SP.parseGear(k), kind = p.d.art, l = ship().fit[kind];
    let h = '';
    l.forEach(function (x, i) {
      if (!SP.fitThere(SP.save.ship, kind, i) || x === k || (!x && kind !== 'wcool')) return;
      const wk = kind === 'wcool' ? (i === SP.CO_SLOT ? SP.coSlot() : SP.save.slots[i]) : null;
      h += row(x ? SP.parseGear(x).d : p.d, placeName(kind, i) + (wk ? ': ' + SP.MODULES[SP.parseKey(wk).id].name : ''), both(kind, i, k), btn('gearFit', k + '|' + i, x ? 'Swap' : 'Install', x ? '' : 'pri'));
    });
    return h;
  }
  function klein(kind) { const m = SP.fitScale(SP.save.ship, kind); return m < 1 ? '<p class="dim">Small mount: gear only works at ' + pct(m) + '% here.</p>' : ''; }
  G.detail = function (sel, open) {
    const a = sel.split('|');
    if (a[0] === 'f') {
      const kind = a[1], slot = +a[2], K = SP.GEAR_KINDS[kind], k = SP.fitAt(SP.save.ship, kind, slot);
      if (!k) return open('#7f93c4', ' geraet') + '<h3>' + K.name + ' <span class="lv">empty</span></h3>' + klein(kind) + options(kind, slot, null) + UI.sheet.foot(false) + '</div>';
      const p = SP.parseGear(k), r = raise(k, slot), more = options(kind, slot, k);
      return open(p.d.color, ' geraet') + '<h3>' + p.d.name + ' <span class="lv">Level ' + p.lvl + '/' + SP.gearMax(p.id) + SP.vName(p.v) + '</span></h3><div class="btns">' + r.btn + '</div>' + vKnoten(k, slot) + klein(kind) + r.text +
        '<p class="dim d-only"><b class="where">' + K.name + '</b> · ' + effect(p.id, p.lvl, p.v) + '<br>' + p.d.desc + '</p><div class="m-only"><div class="btns">' + btn('gearOut', kind + '|' + slot, 'Remove') + '</div>' + more + '</div>' + UI.sheet.foot() + '</div>';
    }
    if (a[0] === 'g') {
      const k = a[1], p = SP.parseGear(k), n = SP.gearCount(k), free = SP.gearFree(k), r = raise(k, -1), at = SP.fitOpen(p.d.art), none = !ship().fit[p.d.art].length;
      return open(p.d.color, ' geraet') + '<h3>' + p.d.name + ' <span class="lv">Level ' + p.lvl + '/' + SP.gearMax(p.id) + SP.vName(p.v) + '</span> ' + (free > 1 ? '<span class="cnt">× ' + free + '</span>' : '') + '</h3><p>' + p.d.desc + '</p>' + (SP.gearSpare(k) < free ? '<p class="dim">Also installed in ' + esc(SP.otherShips(k, true).join(', ')) + '.</p>' : '') + '<p class="dim d-only">' + (free < n ? (n - free) + ' installed · ' : '') + effect(p.id, p.lvl, p.v) + '</p>' +
        '<div class="btns">' + (free > 0 && at >= 0 && p.d.art !== 'wcool' ? btn('gearFit', k + '|' + at, 'Install', 'pri') : '') + (free > 0 ? r.btn + btn('gearSell', k, 'Sell ' + cr(SP.itemSell(k)), '', !SP.shopOpen()) : '') + '</div>' + (free > 0 ? vKnoten(k, -1) : '') +
        (none ? '<p class="warn">The ' + shipName() + ' has no ' + SP.GEAR_KINDS[p.d.art].name + '.</p>' : '') + (free > 0 ? (at >= 0 && p.d.art !== 'wcool' ? H.folgeZeile({ kind: p.d.art, slot: at, k: k }) : '') + r.text : '<p class="dim">Installed – tap the mount on the ship.</p>') + (free > 0 ? targets(k) : '') + UI.sheet.foot(false) + '</div>';
    }
    const id = a[1], d = SP.ITEMS[id], c = SP.itemPrice(id), at = SP.fitOpen(d.art), none = !ship().fit[d.art].length;
    return open(d.color, ' geraet') + '<h3>' + d.name + '</h3><p>' + d.desc + '</p><p class="dim d-only">' + effect(id, 1) + '</p><div class="btns">' +
      (at >= 0 ? btn('gearBuy', id + '|' + at, (d.art === 'wcool' ? 'Buy for ' + placeName('wcool', at) : 'Buy and install') + ' ' + cr(c), 'pri', broke(c)) : '') + btn('gearBuy', id + '|', (at >= 0 ? 'To storage' : 'Buy ') + ' ' + cr(c), at >= 0 ? '' : 'pri', broke(c) || !usable(d.art)) + '</div>' +
      (at >= 0 ? '<p>' + both(d.art, at, SP.gearKey(id, 1)) + '</p>' : '<p class="dim">' + (none ? 'The ' + shipName() + ' has no ' + SP.GEAR_KINDS[d.art].name + '.' : 'All matching mounts are taken.') + '</p>') + UI.sheet.foot(false) + '</div>';
  };
  /* Ausbauknopf „Kühler" im Blatt einer Waffe oder leeren Fassung: einbauen (Lager vor Kauf) bzw. aufwerten. i = Fassung
     (−1 = die Waffe liegt im Lager), k = Waffe für die Vorschau am Hitzebalken */
  function kauf(c) { return SP.shopOpen() ? { ok: !broke(c), why: broke(c) ? 'credits' : '', price: c } : { ok: false, why: 'closed', price: c }; }
  G.wcoolNode = function (i, k) {
    const o = { tint: 'var(--c-cool)', icon: '<canvas class="gicon" data-g="wcool" data-c="#7fe8ff" width="96" height="96"></canvas>', name: '<span class="wc-n">Cooler</span>', act: 'gearUp', arg: '', q: { ok: false }, zeigt: 'hitze', say: 'Weapon cooler' };
    if (!SP.fitThere(SP.save.ship, 'wcool', i)) { o.note = i < 0 ? 'install first' : 'no slot'; return H.node(o); }
    const in_ = SP.fitAt(SP.save.ship, 'wcool', i), p = in_ && SP.parseGear(in_), fein = p && p.lvl >= SP.gearMax(p.id) && SP.endlosAktiv(), own = keys().filter(function (x) { return SP.parseGear(x).d.art === 'wcool' && SP.gearFree(x) > 0; })[0];
    let neu = SP.gearKey('wkuehler', 1);   // der Kühler nach dem Tipp
    if (p) {
      o.fill = p.lvl / SP.gearMax(p.id); o.say = 'Weapon cooler, level ' + p.lvl + ' of ' + SP.gearMax(p.id) + SP.vName(p.v); neu = SP.gearKey(p.id, p.lvl + 1, p.v); if (p.v) o.name += SP.vName(p.v);
      if (fein) { neu = SP.gearKey(p.id, p.lvl, p.v + 1); o.name = '<span class="wc-n">Cooler</span>' + SP.vName(p.v + 1); o.say = 'Refine weapon cooler' + SP.vName(p.v + 1); o.act = 'veredelG'; o.arg = in_ + '|' + i; o.q = SP.vAngebot('g', in_, i); }   // auf der höchsten Stufe geht es im Lauf mit der Veredelung weiter
      else if (p.lvl >= SP.gearMax(p.id)) o.q = { ok: false, why: 'max' };
      else { const c = SP.itemUpCost(p.id, p.lvl); o.arg = in_ + '|' + i; o.q = kauf(c); }
    } else if (own) { neu = own; o.act = 'gearFit'; o.arg = own + '|' + i; o.q = { ok: true, price: 0 }; }
    else { const c = SP.itemPrice('wkuehler'); o.act = 'gearBuy'; o.arg = 'wkuehler|' + i; o.q = kauf(c); }
    if (k && o.q.why !== 'max') { o.ist = H.fuell(k, i); o.vor = H.fuell(k, i, neu); }
    if (o.q.why !== 'max') { const dann = { kind: 'wcool', slot: i, k: neu }; o.ecke = H.folgeEcke(dann); o.say += H.folgeSatz(dann); }
    return H.node(o) + (k && p ? wcoolAb(in_, i, p) : '');
  };
  /* Minus neben dem Kühler: nimmt im Lauf einen Schritt Veredelung zum vollen Preis zurück, sonst kommt der Kühler ins Lager (kostenlos, das Plus
     setzt ihn von dort wieder ein). Weniger Kühlung spart Energie. */
  function wcoolAb(key, i, p) {
    const fein = p.v > 0 && SP.endlosAktiv(), r = fein ? SP.vZurueck('g', key, i, 1) : null;
    return '<button class="wc-ab" data-act="' + (fein ? 'veredelG' : 'gearOut') + '" data-arg="' + esc(fein ? key + '|' + i + '#-1' : 'wcool|' + i) + '"' + (r && !r.ok ? ' disabled' : '') + ' aria-label="' + (fein ? 'Take back one cooler refinement, full refund' : 'Remove cooler: put it into storage') + '"><b>−</b><small>' + (fein ? '+' + p.v : 'out') + '</small></button>';
  }

  /* ---------- Sinnbilder ---------- */
  /* Zeichnet das Sinnbild was (Feld zeigt in SP.ITEMS) in s × s px, im Stil der Waffen-Upgrades. */
  G.draw = function (c, what, s, col) {
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, s, s);
    c.save(); c.scale(s / 64, s / 64); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 4;
    const line = function (p, close, fill) { c.beginPath(); for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); if (close) c.closePath(); if (fill) { c.globalAlpha = 0.25; c.fill(); c.globalAlpha = 1; } c.stroke(); };
    const ring = function (x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); };
    const form = function (id) { const p = new Path2D(UI.zeichen.pfad[id]); c.globalAlpha = 0.25; c.fill(p); c.globalAlpha = 1; c.stroke(p); };   // dieselben Umrisse wie an den Balken
    if (what === 'schub') { line([22, 10, 42, 10, 48, 32, 16, 32], true, true); line([22, 40, 32, 57, 42, 40]); line([32, 40, 32, 46]); }
    else if (what === 'manoever') { c.beginPath(); c.arc(32, 32, 17, -2.6, 0.2); c.stroke(); c.beginPath(); c.arc(32, 32, 17, 0.55, 3.35); c.stroke(); line([42, 32, 50, 38, 56, 29]); line([22, 32, 14, 26, 8, 35]); ring(32, 32, 4); }
    else if (what === 'schild') form('shield');
    else if (what === 'schnell') { form('shield'); line([35, 18, 24, 34, 32, 34, 29, 46, 41, 29, 33, 29], true); }
    else if (what === 'blitz') form('energy');
    else if (what === 'platte') { line([32, 8, 53, 20, 53, 44, 32, 56, 11, 44, 11, 20], true, true); c.save(); c.translate(32, 32); c.scale(0.46, 0.46); c.translate(-32, -32); c.fill(new Path2D(UI.zeichen.pfad.hull)); c.restore(); }
    else if (what === 'flocke') { for (let i = 0; i < 6; i++) { c.save(); c.translate(32, 32); c.rotate(i * TAU / 6); line([0, 0, 0, -23]); line([-7, -20, 0, -13, 7, -20]); c.restore(); } }
    else if (what === 'plus') { line([25, 10, 39, 10, 39, 25, 54, 25, 54, 39, 39, 39, 39, 54, 25, 54, 25, 39, 10, 39, 10, 25, 25, 25], true, true); }
    else if (what === 'magnet') { c.lineWidth = 9; c.beginPath(); c.moveTo(17, 14); c.lineTo(17, 34); c.arc(32, 34, 15, Math.PI, 0, true); c.lineTo(47, 14); c.stroke(); c.strokeStyle = '#ffffff'; c.lineCap = 'butt'; line([17, 10, 17, 18]); line([47, 10, 47, 18]); }
    else if (what === 'helm') { c.beginPath(); c.arc(32, 31, 21, Math.PI * 0.85, Math.PI * 0.15); c.lineTo(46, 52); c.lineTo(18, 52); c.closePath(); c.globalAlpha = 0.25; c.fill(); c.globalAlpha = 1; c.stroke(); line([17, 28, 47, 28, 44, 39, 20, 39], true, true); }
    else { c.beginPath(); c.moveTo(32, 8); c.bezierCurveTo(48, 28, 50, 36, 48, 42); c.arc(32, 41, 16, 0.1, Math.PI - 0.1); c.bezierCurveTo(14, 36, 16, 28, 32, 8); c.globalAlpha = 0.25; c.fill(); c.globalAlpha = 1; c.stroke(); c.beginPath(); c.arc(32, 41, 8, 0.3, 1.6); c.stroke(); }
    c.restore();
  };

  /* ---------- Aktionen ---------- */
  function part(arg) { const i = arg.lastIndexOf('|'); return { k: arg.slice(0, i), slot: arg.slice(i + 1) === '' ? -1 : +arg.slice(i + 1) }; }
  function fail(why) { toast(why === 'full' ? 'No free mount for it' : why === 'credits' ? 'Not enough credits' : why === 'closed' ? 'Trader reopens after the mission' : 'That isn\'t possible right now'); SP.audio.play('error'); }
  /* Nach einer Handlung an einer Fassung bleibt sie gewählt; Kühlplätze gehören zur Waffenfassung, deren Auswahl bleibt stehen. */
  function stay(kind, slot) { if (kind !== 'wcool') W.select('f|' + kind + '|' + slot); else if (W.selSlot() < 0) W.select(null); }
  G.fit = function (k, slot) {
    const r = SP.act.fitItem(k, slot);
    if (!r.ok) { fail(r.why); return false; }
    SP.audio.play('equip'); stay(r.kind, r.slot);
    return true;
  };
  /* Ablegen beim Ziehen: Gerät auf Fassung, Fassung auf Fassung (Tausch) oder zurück ins Lager */
  G.drop = function (src, dst) {
    const a = src.split('|'), b = dst.split('|');
    if (a[0] === 'g') { if (b[0] !== 'f') return; if (SP.parseGear(a[1]).d.art === b[1]) G.fit(a[1], +b[2]); else fail('full'); return; }
    if (b[0] !== 'f') { A.gearOut(a[1] + '|' + a[2]); return; }
    if (a[1] !== b[1]) { fail('full'); return; }
    const x = SP.fitAt(SP.save.ship, a[1], +a[2]), y = SP.fitAt(SP.save.ship, b[1], +b[2]);
    SP.act.unfitItem(a[1], +a[2]); if (y) { SP.act.unfitItem(b[1], +b[2]); SP.act.fitItem(y, +a[2]); }
    G.fit(x, +b[2]);
  };
  Object.assign(A, {
    /* Fassung antippen: ist im Lager ein passendes freies Gerät gewählt, wird es eingebaut; sonst öffnet sich ihr Blatt. */
    selF: function (arg) {
      const a = arg.split('|'), v = W.sel() || '';
      if (armKind() === a[0]) { G.fit(v.slice(2), +a[1]); return; }
      W.pick(v === 'f|' + arg ? null : 'f|' + arg);
    },
    selG: function (k) { W.pick(W.sel() === 'g|' + k ? null : 'g|' + k); },
    selK: function (id) { W.pick(W.sel() === 'k|' + id ? null : 'k|' + id); },
    gearFit: function (arg) { const p = part(arg); G.fit(p.k, p.slot); },
    gearBuy: function (arg) {
      const p = part(arg), r = SP.act.buyItem(p.k, p.slot >= 0 ? p.slot : undefined);
      if (!bought(r)) { if (r.why !== 'credits') fail(r.why); return; }
      if (r.slot >= 0 && UI.ws.layer() === 'geraete' && UI.ws.tab() === 'lager') stay(r.kind, r.slot);
    },
    gearUp: function (arg) {
      const p = part(arg), art = SP.parseGear(p.k).d.art, r = SP.act.upItem(p.k, p.slot >= 0 ? p.slot : undefined);
      if (!bought(r)) { if (r.why !== 'credits') fail(r.why); return; }
      if (p.slot < 0) W.select('g|' + r.key); else stay(art, p.slot);
    },
    veredelG: function (arg) {
      const x = H.vTeil(arg), p = part(x.arg), art = SP.parseGear(p.k).d.art, ab = x.n < 0, r = SP.act[ab ? 'entedelGeraet' : 'veredelGeraet'](p.k, p.slot >= 0 ? p.slot : undefined, ab ? -x.n : x.n);
      if (!r.ok) { if (r.why === 'aus') { toast('Refining only works during a run'); SP.audio.play('error'); } else fail(r.why); return; }
      SP.audio.play(ab ? 'remove' : 'merge');
      if (p.slot < 0) W.select('g|' + r.key); else stay(art, p.slot);
    },
    gearOut: function (arg) {
      const a = arg.split('|'), r = SP.act.unfitItem(a[0], +a[1]);
      if (!r.ok) { fail(r.why); return; }
      SP.audio.play('remove');
    },
    gearSell: function (k, el) {   // zwei Schritte wie bei Waffen
      if (!UI.h.sicher(el, (SP.gearSpare(k) < 1 ? 'Installed in ' + esc(SP.otherShips(k, true).join(', ')) + '. ' : '') + 'Really sell? ' + cr(SP.itemSell(k)))) return;
      const r = SP.act.sellItem(k);
      if (!r.ok) { fail(r.why); return; }
      SP.audio.play('buy');
    }
  });
})();
