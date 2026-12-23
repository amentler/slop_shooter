/* Werkstatt als Dock: Aufteilung (schmal, mittel, breit), Kennzahlen, Reiter Lager / Händler, Detailblatt,
   Ziehen-und-Ablegen und die Aktionen dazu. Die Schiffsbucht mit den Fassungen zeichnet dock.js; der Händler (Kaufen,
   Werkbank, Rezepte, Verkauf) steht in bench.js (SP.ui.bench) und wird hier nur eingebunden. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, D = UI.dock;
  const btn = H.btn, num = H.num, toast = UI.toast, bought = H.bought, esc = H.esc, A = UI.actions;
  let sel = null;       // Auswahl: "w|<Waffe>", "u|<Upgrade>" oder "x|stats" (Kennzahlen)
  let selSlot = -1;     // gewählte Fassung (Eintrag der Liste save.slots, CO_SLOT = Kanzel). Mit Waffe: die Knöpfe im Detailblatt meinen dieses Exemplar; ohne sel: die leere Fassung ist gewählt
  let tab = 'lager';    // offener Reiter
  let shownMode = '';   // Aufteilung, mit der zuletzt gezeichnet wurde
  let shipsOpen = false;   // Leiste der besessenen Schiffe in der Bucht ist aufgeklappt
  const TABS = { lager: 'Lager', haendler: 'Händler' };
  const FORMS = { bullet: 'Projektil', orb: 'Energieblase', flame: 'Flammen', beam: 'Strahl' };
  /* Credits und Preise: große Zahlen über SP.util.fmt, sobald es das gibt. */
  function fmt(n) { return SP.util && SP.util.fmt ? SP.util.fmt(n) : n; }
  function cr(n) { return '<span class="cr">◈ ' + fmt(n) + '</span>'; }
  /* Aufteilung nach Fenstergröße: narrow = Handy hoch, mid = Tablet und Querformat, wide = PC. */
  function mode() {
    const w = window.innerWidth, h = window.innerHeight;
    return w >= 1100 && h >= 560 ? 'wide' : w >= 700 || h < 560 ? 'mid' : 'narrow';
  }
  /* Belegte Waffenplätze – zum Melden, wenn eine Aktion einen Platz leert. */
  function filled() { return SP.save.slots.filter(Boolean).length; }
  function emptied(before) { return filled() < before ? ' – eine Fassung ist jetzt leer' : ''; }
  function wname(k) { const p = SP.parseKey(k); return SP.MODULES[p.id].name + (p.lvl > 1 ? ' ' + p.lvl : ''); }
  function slotKey(i) { return i === SP.CO_SLOT ? SP.coSlot() : SP.activeSlots()[i] || null; }
  /* Name auf einer Kachel; lange Namen (ein Wort, das nicht umbricht) etwas kleiner. */
  /* lange zusammengesetzte Namen bekommen eine weiche Trennstelle, sonst bricht die Kachel mitten im Wort um */
  const SHY = /([a-zäöü]{4,})(geschosse?|gewehr|strahl|lanze|feuer|drohne|schrot|werfer|fächer|sturm|hagel)\b/g;
  function shy(n) { return n.split(/([ -])/).map(function (w) { return w.length > 11 && w.indexOf('\u00ad') < 0 ? w.replace(SHY, '$1\u00ad$2') : w; }).join(''); }
  function tname(n) { return tname0(shy(n)); }
  function tname0(n) { return '<span class="t-name' + (n.length > 14 ? ' long' : '') + '">' + n + '</span>'; }

  /* Kennzahlen einer Waffe ("id:stufe") als Textzeile. co = sie steckt im Co-Pilot-Platz: Schaden, Brand und DPS
     enthalten dann den Bonus des Co-Pilot-Sitzes (wie in SP.loadout). mf = Schadensfaktor ihres Waffenplatzes (Heck). */
  function weaponLine(k, st, co, mf) {
    st = st || SP.shipStats(SP.save.ship);
    const w = SP.buildWeapon(k, st), fx = [], cm = (co ? st.coDmg || 1 : 1) * (mf || 1);
    w.dmg *= cm; w.burn *= cm; w.dps *= cm;
    if (w.pierce > 0) fx.push(w.pierce > 50 ? 'durchdringt alles' : 'Durchschlag ' + w.pierce);
    if (w.burn > 0) fx.push('Brand ' + num(w.burn) + '/s');
    if (w.explode > 0 && w.form !== 'flame' && w.form !== 'beam') fx.push('Explosion ' + w.explode);
    if (w.wave) fx.push(w.form === 'beam' ? 'schwenkt' : 'Wellenbahn');
    if (w.homing || (w.aim && !/^Co: /.test(w.name))) fx.push('zielsuchend');
    if (w.aimR) fx.push('zielt selbst im Umkreis ' + w.aimR + ' (Kegel ±' + SP.MOUNT.cone + '° um die Richtung der Fassung)');
    if (w.charge) fx.push('lädt ' + num(1 / w.rate, 1) + ' s auf, Auslösen von Hand' + (w.salvo > 1 ? ' · Salve aus ' + w.salvo : '') + (w.burst ? ' · Strahl ' + num(w.burst, 1) + ' s' : '') + (w.after ? ' · ' + w.after + ' Nachexplosionen' : ''));
    return FORMS[w.form] + ' · Schaden ' + num(w.dmg, 1) + ' · ' + num(w.rate, 1) + '/s' + (w.count > 1 ? ' · ' + w.count + ' Geschosse' : '') +
      ' · DPS ' + num(w.dps) + ' · Hitze ' + num(w.heat, 1) + '/s' + (fx.length ? ' · ' + fx.join(' · ') : '');
  }
  function heatText(ws, st) {
    const h = SP.heatInfo(ws, st);
    return 'Hitze ' + num(h.gen, 1) + '/s bei Kühlung ' + num(h.cool, 1) + '/s – ' +
      (h.secs === Infinity ? '<span class="ok">Dauerfeuer möglich</span>' : '<span class="warn">überhitzt nach ' + num(h.secs) + ' s</span>');
  }
  /* Energiebedarf bei voller Last: Schub, Schild lädt, Reparatur läuft, alle Waffenkühler aktiv. */
  function energyNeed(st, ws) {
    let need = st.drawBoost + st.drawShield + st.drawRepair;
    (ws || []).forEach(function (w) { need += w.draw || 0; });
    return need;
  }
  function energyText(st, ws) {
    const need = energyNeed(st, ws);
    return 'Energie ' + num(st.energyGen, 1) + '/s erzeugt, Spitzenbedarf ' + String(need).replace('.', ',') + '/s (Speicher ' + String(st.energyCap).replace('.', ',') + ') – ' +
      (st.energyGen >= need ? '<span class="ok">Versorgung reicht</span>'
        : '<span class="warn">bei Dauerlast leer nach ' + num(st.energyCap / (need - st.energyGen)) + ' s</span>');
  }

  H.weaponLine = weaponLine; H.tname = tname; H.shy = shy; H.heatText = heatText; H.energyText = energyText;

  /* ---------- Ansicht ---------- */
  /* Auswahl bereinigen: Waffe nicht mehr vorhanden, Fassung gibt es auf diesem Schiff nicht, oder sie hält etwas anderes */
  function tidySel() {
    const s = SP.save;
    if (sel && sel.charAt(0) === 'w' && !s.inv[sel.slice(2)]) sel = null;
    if (selSlot < 0) return;
    const there = selSlot === SP.CO_SLOT ? SP.hasCopilot() : selSlot < SP.SHIPS[s.ship].slots, k = there ? slotKey(selSlot) : null;
    if (!there || (sel && sel.charAt(0) !== 'w')) selSlot = -1;
    else if (sel) { if (k !== sel.slice(2)) selSlot = -1; }
    else if (k) sel = 'w|' + k;   // die gewählte leere Fassung wurde belegt
  }
  /* Bieten sich die leeren Fassungen an? Ja, wenn im Lager eine Waffe mit freiem Exemplar gewählt ist (Tipp-Tipp). */
  function armed() { return !!sel && sel.charAt(0) === 'w' && selSlot < 0 && SP.freeCount(sel.slice(2)) > 0; }
  /* Zeile „Waffenkühler" der gewählten Fassung: Stand, Kauf bzw. Aufwertung. */
  function wcoolRow(i) {
    const s = SP.save, wl = s.ships[s.ship].wcool[i], up = SP.wcoolUpCost(wl);
    return '<div class="uprow">' + (wl
      ? '<b class="cool">Waffenkühler ' + wl + '</b><span class="dim">−' + Math.round(SP.wcoolCut(wl) * 100) + ' % Hitze der Waffe in dieser Fassung</span>' +
        (wl < SP.EQ_MAX_LVL ? '<button class="btn" data-act="upWcool" data-arg="' + i + '"' + (s.credits < up ? ' disabled' : '') + '>Kühler aufwerten ' + cr(up) + '</button>' : '')
      : '<b class="cool">Waffenkühler</b><span class="dim">senkt die Hitze der Waffe in dieser Fassung</span>' +
        '<button class="btn" data-act="buyWcool" data-arg="' + i + '"' + (s.credits < SP.WCOOL.price ? ' disabled' : '') + '>Waffenkühler ' + cr(SP.WCOOL.price) + '</button>') + '</div>';
  }
  /* Detailblatt zur Auswahl: ein Element mit der Kennung ws-detail, damit es sich einzeln erneuern lässt (reselect).
     Schmal ist es ein Blatt über dem Reiterinhalt (ohne Auswahl verborgen), sonst ein fester Bereich. */
  function detailHtml() {
    const s = SP.save, ship = SP.SHIPS[s.ship], st = SP.shipStats(s.ship);
    const open = function (tint, cls) { return '<div class="card detail' + (cls || '') + '" id="ws-detail" style="--tint:' + esc(tint) + '"><button class="x" data-act="selNone" aria-label="Schließen">✕</button>'; };
    const mount = selSlot >= 0 && selSlot !== SP.CO_SLOT ? SP.mountAt(s.ship, selSlot) : null;
    const place = selSlot < 0 ? '' : selSlot === SP.CO_SLOT ? 'Kanzel (Co-Pilot) · zielt rundum' : 'Fassung ' + D.label(selSlot) + ' · ' + D.mountText(mount).join(' · ');
    if (sel === 'x|stats') {
      const ws = SP.shipLoadout(st);
      let dps = 0;
      ws.forEach(function (w) { dps += w.dps; });
      return open(ship.color) + '<h3>Kennzahlen – ' + ship.name + '</h3><p class="dim">Gesamt-DPS ' + num(dps) + ' aus ' + H.plural(ws.length, 'Waffe', 'Waffen') + ' · ' + H.plural(ship.slots, 'Waffenplatz', 'Waffenplätze') + '</p>' +
        '<p class="dim">' + heatText(ws, st) + '</p><p class="dim">' + energyText(st, ws) + '</p></div>';
    }
    if (sel && sel.charAt(0) === 'u') {
      const u = sel.slice(2), d = SP.WUP[u];
      return open(d.color) + '<h3>' + d.name + ' <span class="cnt">× ' + s.ups[u] + '</span></h3><p>' + d.desc + '</p>' +
        '<p class="dim">Wird im Flug eingesammelt. Auf eine Waffe ziehen, um es einzubauen (höchstens ' + SP.WUP_MAX + ' je Waffe) – oder eine Waffe antippen und dort „einbauen" wählen. Eingebaute Upgrades lassen sich wieder ausbauen.</p>' +
        '<div class="btns">' + btn('sellW', u, 'Verkaufen ' + cr(SP.UP_SELL), '', !s.ups[u]) + '</div></div>';
    }
    if (sel) {
      const k = sel.slice(2), p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k), r = SP.fusionRoutes(p.id)[0], w = SP.buildWeapon(k, st);
      const inCo = selSlot === SP.CO_SLOT, mf = mount ? SP.mountDmg(mount, w) : 1;
      /* Kopf des Blatts: was am Handy ohne Rollen zu sehen sein muss (Stufe, darunter Feuerrate und Krit mit Preis); der Rest folgt darunter */
      const top = [], qr = p.lvl < SP.WEAPON_MAX_LVL ? SP.quote({ raise: k, slot: selSlot }) : null;
      let acts = '';
      if (free > 0) {
        const eq = btn('equipW', k, 'Ausrüsten', 'pri', !SP.activeSlots().some(function (x, i) { return !x && !SP.mountWhy(s.ship, i, k); }));   // braucht eine freie Fassung, in die die Waffe passt
        if (selSlot < 0) top.push(eq); else acts += eq;
        if (SP.hasCopilot()) acts += btn('equipCo', k, 'An Co-Pilot');
      }
      if (selSlot >= 0) top.push(btn(inCo ? 'clearCo' : 'clearSlot', selSlot, 'Ablegen'));
      if (qr) top.push(btn('raiseW', k, qr.why === 'stage' ? 'Händler liefert bis Stufe ' + SP.dealerCap() : 'Stufe ' + (p.lvl + 1) + ' · ' + (qr.why === 'stock' ? 'ausverkauft' : qr.price ? cr(qr.price) : qr.ok ? 'aus dem Lager' : 'geht nicht'), free > 0 ? '' : 'pri', !qr.ok));
      if (p.lvl > 1) acts += btn('split', k, 'Teilen → 2× Stufe ' + (p.lvl - 1));
      if (r) acts += btn('unfuse', k, 'Zerlegen');
      acts += btn('benchPut', k, 'Auf die Werkbank') + btn('sellW', k, 'Verkaufen ' + cr(SP.sellValue(k)));
      const upRow = function (u) {
        const x = SP.WUP[u], have = p[u];
        return '<div class="uprow two"><b style="color:' + esc(x.color) + '">' + x.short + ' ' + have + '/' + SP.WUP_MAX + '</b><span class="dim">' +
          (u === 'rate' ? '+' + Math.round(x.per * have * 100) + ' % Schussfrequenz und Hitze' : '+' + Math.round(x.per * have * 100) + ' % Krit-Chance') + '</span>' +
          btn('upAdd', u + '|' + k, s.ups[u] > 0 || have >= SP.WUP_MAX ? '+ einbauen (' + s.ups[u] + ')' : '+ kaufen ' + cr(SP.upPrice(u, have)), '', !SP.quote({ up: u, key: k, slot: selSlot }).ok) + btn('upDel', u + '|' + k, '− ausbauen', '', have < 1) + '</div>';
      };
      return open(d.color, ' waffe') + '<h3>' + d.name + ' <span class="lv">Stufe ' + p.lvl + '</span> <span class="cnt">× ' + n + '</span></h3>' +
        '<div class="btns">' + top.join('') + '</div>' + upRow('rate') + upRow('crit') + (qr ? raiseHtml(k, qr, st, inCo, mf) : '') +
        '<p class="dim">' + (place ? '<b class="where">' + place + '</b>' + (inCo ? ' (Werte mit Co-Pilot-Bonus)' : mf !== 1 ? ' (Werte mit Platzbonus ' + D.mul(mf) + ')' : '') + ' · ' : '') + (free < n ? (n - free) + ' ausgerüstet · ' : '') + weaponLine(k, st, inCo, mf) + '</p>' +
        '<div class="btns">' + acts + '</div>' + (selSlot >= 0 ? wcoolRow(selSlot) : '') + '<p>' + d.desc + '</p>' +
        (r ? '<p class="dim">Zerlegen ergibt: ' + SP.MODULES[r[0]].name + ' + ' + SP.MODULES[r[1]].name + ' (je Stufe ' + p.lvl + ')</p>' : '') +
        '<p class="dim">Krit ' + Math.round(w.crit * 100) + ' % · Hitze je Schuss ' + num(w.heatShot, 1) + '. Beim Verschmelzen, Teilen, Fusionieren und Zerlegen wandern eingebaute Upgrades zurück ins Lager. ' +
        'Steckt die verbrauchte Waffe in einer Fassung, übernimmt das Ergebnis diese Fassung; nur beim Zerlegen wird sie leer.</p></div>';
    }
    if (selSlot >= 0) {
      return open(ship.color) + '<h3>' + place + ' <span class="lv">leer</span></h3>' +
        '<p class="dim">Eine Waffe im Lager antippen und dann diese Fassung – oder die Waffe hierher ziehen.' +
        (selSlot === SP.CO_SLOT ? ' Die Waffe in der Kanzel zielt selbst.' : selSlot === 0 ? ' In der Hauptfassung landet die erste Waffe, auch eine im Flug eingesammelte.' :
          mount && mount.leicht ? ' Leichte Fassungen tragen keine aufladende Waffe.' : mount && SP.mountDmg(mount) !== 1 ? ' Die Waffe feuert von hier ' + D.dirText(mount.dir) + ' und trifft dafür härter – außer mit einer Rundum-Salve.' : '') +
        ' Jede Waffe feuert im Flug von ihrer Fassung in deren Richtung.</p>' + wcoolRow(selSlot) + '</div>';
    }
    return '<p class="dim detail none" id="ws-detail">Nichts ausgewählt – eine Fassung, eine Waffe oder ein Upgrade antippen.</p>';
  }
  /* Vorschau zum Knopf „Stufe n+1": neue Werte, und was dafür aus dem Lager kommt bzw. gekauft wird. */
  function raiseHtml(k, q, st, co, mf) {
    const cm = (co ? st.coDmg || 1 : 1) * (mf || 1), a = SP.buildWeapon(k, st), b = SP.buildWeapon(q.key, st);
    return '<p class="dim raise"><b>Stufe ' + SP.parseKey(q.key).lvl + ':</b> Schaden ' + num(a.dmg * cm, 1) + ' → <b>' + num(b.dmg * cm, 1) + '</b> · DPS ' + num(a.dps * cm) + ' → <b>' + num(b.dps * cm) + '</b> · Hitze ' + num(a.heat, 1) + ' → <b>' + num(b.heat, 1) + '</b>/s<br>' +
      UI.bench.quoteText(q) + '</p>';
  }
  /* Kennzahlenzeile über dem Schiff; antippen zeigt die Langfassung im Detailblatt. */
  function statsHtml(st, ws) {
    const h = SP.heatInfo(ws, st), need = energyNeed(st, ws), eOk = st.energyGen >= need;
    let dps = 0;
    ws.forEach(function (w) { dps += w.dps; });
    return '<button class="dock-stats' + (sel === 'x|stats' ? ' sel' : '') + '" data-act="selX" data-arg="stats" aria-label="Kennzahlen – antippen für die Langfassung">' +
      '<span><small>DPS</small><b>' + num(dps) + '</b></span>' +
      '<span><small>Hitze / Kühlung</small><b>' + num(h.gen) + '/' + num(h.cool) + '</b> <i class="' + (h.secs === Infinity ? 'ok">Dauerfeuer' : 'warn">überhitzt nach ' + num(h.secs) + ' s') + '</i></span>' +
      '<span><small>Energie</small><i class="' + (eOk ? 'ok">reicht' : 'warn">leer nach ' + num(st.energyCap / (need - st.energyGen)) + ' s') + '</i></span></button>';
  }
  /* Lager: ein Raster aus Waffen und Upgrades */
  function lagerHtml() {
    const s = SP.save, order = Object.keys(SP.MODULES);
    const keys = Object.keys(s.inv).sort(function (a, b) {
      const pa = SP.parseKey(a), pb = SP.parseKey(b);
      return order.indexOf(pa.id) - order.indexOf(pb.id) || pb.lvl - pa.lvl || (pb.rate + pb.crit) - (pa.rate + pa.crit);
    });
    return '<div class="inv" data-drop="inv">' +
      keys.map(function (k) {
        const p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k);
        return '<button class="tile' + (sel === 'w|' + k && selSlot < 0 ? ' sel' : '') + (free < n ? ' eq' : '') + '" style="--tint:' + esc(d.color) + '" data-act="selW" data-arg="' + esc(k) + '" data-drag="w|' + esc(k) + '" data-drop="w|' + esc(k) + '" title="' + esc(d.name) + '">' +
          '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas><span class="t-lv">' + p.lvl + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') +
          '<span class="t-up">' + D.upBadge(p) + '</span>' + (free < n ? '<span class="t-eq" title="ausgerüstet">●</span>' : '') + tname(d.name) + '</button>';
      }).join('') +
      Object.keys(SP.WUP).map(function (u) {
        const d = SP.WUP[u], n = s.ups[u];
        return '<button class="tile up' + (sel === 'u|' + u ? ' sel' : '') + (n ? '' : ' none') + '" style="--tint:' + esc(d.color) + '" data-act="selU" data-arg="' + esc(u) + '"' + (n ? ' data-drag="u|' + esc(u) + '"' : '') + ' title="' + esc(d.name) + '">' +
          '<canvas class="uicon" data-u="' + esc(u) + '" width="96" height="96"></canvas><span class="t-n">×' + n + '</span><span class="t-name">' + d.short + '</span></button>';
      }).join('') + '</div>' +
      '<p class="dim small hint">Ziehen oder antippen: Waffe auf <b>Fassung</b> = ausrüsten · auf <b>gleiche Waffe</b> = nächste Stufe · auf <b>andere Waffe</b> = kombinieren wie an der Werkbank · <b>Upgrade</b> auf Waffe = einbauen. Waffe antippen: Stufe und Upgrades lassen sich dort direkt kaufen.' +
      ' Am Touchscreen zum Ziehen kurz gedrückt halten.</p>';
  }
  /* Händler: Basiswaffen kaufen */
  function haendlerHtml() {
    const s = SP.save, done = SP.completedCount();
    return '<div class="inv">' +
      Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from; }).map(function (id) {
        const d = SP.MODULES[id], locked = d.unlock > done, price = SP.unitPrice(id, 1);
        return '<button class="tile shop' + (locked || price === null ? ' none' : '') + '" style="--tint:' + esc(d.color) + '" data-act="buyW" data-arg="' + esc(id) + '"' + (locked || price === null || s.credits < price ? ' disabled' : '') + ' title="' + esc(d.desc) + '">' +
          '<canvas class="wicon" data-k="' + esc(id) + ':1" width="96" height="96"></canvas>' + tname(d.name) + '<span class="t-price">' + (locked ? 'nach Mission ' + d.unlock : price === null ? 'ausverkauft' : cr(price)) + '</span></button>';
      }).join('') + '</div><p class="dim small hint">Basiswaffen, immer Stufe 1. Jedes weitere Stück derselben Waffe wird teurer. Der Händler liefert bis Stufe ' + SP.dealerCap() + ', nach weiteren Missionen mehr. Im Flug droppen dieselben Waffen, ab Mission 3 auch auf höheren Stufen (je Mission eine Stufe mehr).</p>';
  }
  UI.views.werkstatt = function () {
    const s = SP.save, st = SP.shipStats(s.ship), ws = SP.shipLoadout(st), m = shownMode = mode();
    tidySel(); UI.bench.tidy();
    let count = 0;
    Object.keys(s.inv).forEach(function (k) { count += s.inv[k]; });
    Object.keys(s.ups).forEach(function (u) { count += s.ups[u]; });
    const open = m === 'wide' && tab === 'lager' ? 'haendler' : tab;   // breit ist das Lager immer zu sehen, der Reiter entfällt
    const pane = function (name, html) {
      return '<div class="dock-pane p-' + name + (name === open || (m === 'wide' && name === 'lager') ? ' on' : '') + '"' + (name === 'lager' ? ' data-drop="inv"' : '') + '>' + html + '</div>';
    };
    const tabs = '<div class="dock-tabs" role="tablist">' + Object.keys(TABS).filter(function (t) { return m !== 'wide' || t !== 'lager'; }).map(function (t) {
      return '<button class="dock-tab' + (t === open ? ' on' : '') + '" role="tab" aria-selected="' + (t === open) + '" data-act="wsTab" data-arg="' + t + '">' + TABS[t] + (t === 'lager' ? ' <span class="cnt">' + count + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    const shipPart = statsHtml(st, ws) + D.html({ selSlot: selSlot, arm: armed(), extra: shipsHtml() });
    const lager = pane('lager', lagerHtml()), rest = pane('haendler', UI.bench.shopHtml(m, haendlerHtml()));
    if (m === 'wide') {
      return '<div class="dock wide t-' + open + '"><div class="dock-col c-lager"><div class="dock-head">Lager <span class="cnt">' + count + '</span></div>' + lager + '</div>' +
        '<div class="dock-col c-ship">' + shipPart + '</div><div class="dock-col c-side">' + detailHtml() + tabs + rest + '</div></div>';
    }
    if (m === 'mid') {
      return '<div class="dock mid t-' + open + (window.innerHeight < 560 ? ' short' : '') + '"><div class="dock-col c-ship">' + shipPart + '</div>' +
        '<div class="dock-col c-side">' + tabs + '<div class="dock-body">' + lager + rest + detailHtml() + '</div></div></div>';
    }
    return '<div class="dock narrow t-' + open + '">' + shipPart + tabs + '<div class="dock-body">' + lager + rest + detailHtml() + '</div></div>';
  };
  UI.views.werkstatt.after = function (root) {
    drawIcons(root);
    D.layout(root);
    markSockets(armed() ? sel : '');
    root.querySelectorAll('canvas.shipicon').forEach(function (c) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); SP.drawShip(x, c.dataset.ship, c.width / 2, c.height / 2 + 2, 1.5, 0.03); });
    H.$('panel-title').textContent = 'Dock · ' + SP.SHIPS[SP.save.ship].name;
  };
  /* Auswahl geändert: nur Markierungen und Detailblatt erneuern statt der ganzen Ansicht. */
  function reselect() {
    const body = document.getElementById('panel-body'), old = document.getElementById('ws-detail');
    if (UI.view() !== 'werkstatt' || !old) { UI.render(); return; }
    tidySel();
    body.querySelectorAll('.sock[data-arg]').forEach(function (el) { el.classList.toggle('sel', +el.dataset.arg === selSlot); });
    body.querySelectorAll('.tile[data-act="selW"]').forEach(function (el) { el.classList.toggle('sel', sel === 'w|' + el.dataset.arg && selSlot < 0); });
    body.querySelectorAll('.tile[data-act="selU"]').forEach(function (el) { el.classList.toggle('sel', sel === 'u|' + el.dataset.arg); });
    body.querySelector('.dock-stats').classList.toggle('sel', sel === 'x|stats');
    body.querySelector('.dock-bay').classList.toggle('arm', armed());
    markSockets(armed() ? sel : '');
    old.outerHTML = detailHtml();
    D.layout(body);          // am Handy macht die Bucht dem Blatt einer Waffe Platz
    UI.bench.onSelect(body);   // Verkaufsfläche und Werkbank zeigen, was mit der Auswahl ginge
    const t = body.querySelector('.dock-pane.on .tile.sel');   // das Blatt nimmt dem Raster Platz: die gewählte Kachel im Blick halten
    if (t && t.scrollIntoView) t.scrollIntoView({ block: 'nearest' });
  }
  /* Leiste der besessenen Schiffe in der Bucht: ein Tipp wechselt das Schiff – jedes behält seine eigene Bewaffnung.
     Gekauft wird im Hangar. Der Knopf dazu erscheint, sobald man mehr als ein Schiff besitzt. */
  function shipsHtml() {
    const s = SP.save, own = Object.keys(SP.SHIPS).filter(function (id) { return SP.has(s.ships, id); });
    if (own.length < 2) return '';
    return '<button class="dock-shipbtn" data-act="wsShips" aria-expanded="' + shipsOpen + '">Schiff wechseln ' + (shipsOpen ? '▴' : '▾') + '</button>' +
      (shipsOpen ? '<div class="dock-ships">' + own.map(function (id) {
        const d = SP.SHIPS[id];
        return '<button class="dock-ship' + (id === s.ship ? ' on' : '') + '" style="--tint:' + esc(d.color) + '" data-act="dockShip" data-arg="' + esc(id) + '" aria-pressed="' + (id === s.ship) + '">' +
          '<canvas class="shipicon" data-ship="' + esc(id) + '" width="84" height="66"></canvas><span>' + d.name + '</span></button>';
      }).join('') + '<button class="dock-ship more" data-act="nav" data-arg="hangar"><span>Weitere Schiffe im Hangar</span></button></div>' : '');
  }
  UI.wsShips = function (v) { shipsOpen = !!v; if (UI.view() === 'werkstatt') UI.render(); };
  /* Meldet nach einem Schiffswechsel, welche Waffen des bisherigen Schiffs im neuen keinen Platz fanden. */
  UI.leftover = function (id, left) {
    if (!left || !left.length) return;
    toast(left.map(wname).join(', ') + (left.length > 1 ? ' passen' : ' passt') + ' nicht – die ' + SP.SHIPS[id].name + ' hat dafür keinen freien Platz. ' + (left.length > 1 ? 'Sie liegen' : 'Liegt') + ' im Lager.');
  };
  /* Passt, was gerade gezogen wird oder zum Einbau gewählt ist (src: "w|<Waffe>" oder "s|<Eintrag>"), in die Fassung
     slot? Liefert '' oder die Kennung des Grunds (SP.mountWhy). Fassungen tauschen: beide Waffen müssen passen. */
  function dropWhy(src, slot) {
    const s = SP.save, a = src.split('|');
    if (a[0] === 'w') return SP.mountWhy(s.ship, slot, src.slice(2));
    if (a[0] !== 's' || +a[1] === slot) return '';
    return SP.mountWhy(s.ship, slot, s.slots[+a[1]]) || SP.mountWhy(s.ship, +a[1], s.slots[slot]);
  }
  /* Fassungen, in die src nicht passt, dunkeln ab und merken sich den Grund (data-why); src = '' hebt das auf. */
  function markSockets(src) {
    document.querySelectorAll('.dock-bay .sock[data-arg]').forEach(function (el) {
      const why = src ? dropWhy(src, +el.dataset.arg) : '';
      el.classList.toggle('nofit', !!why); el.classList.remove('zeig');
      if (why) el.dataset.why = D.WHY[why]; else delete el.dataset.why;
    });
    showWhy(null);
  }
  /* Zeigt den Grund der gesperrten Fassung el oben in der Bucht (null = keine Anzeige). */
  function showWhy(el) {
    const box = document.querySelector('.dock-bay .dock-why');
    document.querySelectorAll('.dock-bay .sock.zeig').forEach(function (x) { if (x !== el) x.classList.remove('zeig'); });
    if (el) el.classList.add('zeig');
    if (box) { box.textContent = el ? 'Fassung ' + el.dataset.m.replace(/^(\d+)$/, function (m) { return +m + 1; }) + ' – ' + el.dataset.why : ''; box.classList.toggle('on', !!el); }
  }
  /* Standbild des Ziehens (Entwicklerparameter ?drag=, Selbsttest): Zustand wie beim Ziehen von src; '' beendet ihn. */
  UI.wsDrag = function (src) {
    markSockets(src || (armed() ? sel : ''));
    document.body.classList.toggle('dragging', !!src);
    const el = src && document.querySelector('.dock-bay .sock.nofit');
    if (el) showWhy(el);
  };
  function refuse(why) { toast(D.WHY[why] || 'Passt nicht in diese Fassung'); SP.audio.play('error'); }
  /* Reiter öffnen (auch über den Entwicklerparameter ?tab=). */
  UI.wsTab = function (t) {
    const part = { werkbank: 'bank', bank: 'bank', kaufen: 'waffen', buch: 'waffen', waffen: 'waffen', regal: 'rezepte', rezepte: 'rezepte', verkauf: 'verkauf' }[t];
    if (part) { UI.bench.shop(part); t = 'haendler'; }
    if (!SP.has(TABS, t)) return;
    tab = t;
    if (UI.view() === 'werkstatt') UI.render();
  };
  /* Für bench.js: Auswahl lesen und setzen, offener Reiter, Aufteilung. */
  UI.ws = {
    sel: function () { return sel; }, selSlot: function () { return selSlot; },
    select: function (v) { sel = v; selSlot = -1; },
    tab: function () { return shownMode === 'wide' && tab === 'lager' ? 'haendler' : tab; },
    mode: function () { return shownMode || mode(); }
  };
  window.addEventListener('resize', function () {
    if (UI.view() !== 'werkstatt' || !H.$('scr-panel').classList.contains('on')) return;
    if (mode() !== shownMode) UI.render(); else D.layout(H.$('panel-body'));
  });

  /* Icons: je Waffenschlüssel bzw. Upgrade und Größe einmal auf eine unsichtbare Leinwand gezeichnet, von dort kopiert. */
  const ICONS = {};
  function icon(kind, what, size) {
    const id = kind + '|' + what + '|' + size;
    if (!ICONS[id]) {
      const c = ICONS[id] = document.createElement('canvas');
      c.width = c.height = size;
      (kind === 'w' ? SP.drawWeaponIcon : SP.drawUpIcon)(c.getContext('2d'), what, size);
    }
    return ICONS[id];
  }
  function drawIcons(root) {
    const put = function (c, kind, what) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(icon(kind, what, c.width), 0, 0); };
    root.querySelectorAll('canvas.wicon').forEach(function (c) { put(c, 'w', c.dataset.k); });
    root.querySelectorAll('canvas.uicon').forEach(function (c) { put(c, 'u', c.dataset.u); });
  }

  /* ---------- Ziehen und Ablegen ----------
     Quelle (data-drag) und Ziel (data-drop) tragen "w|<Waffe>", "u|<Upgrade>", "s|<Eintrag>" (Fassung) oder "inv" (Lager).
     Maus: ziehen. Touch im Lager: kurz gedrückt halten, dann ziehen (sonst würde das Rollen blockiert); die Schiffsbucht
     rollt nicht, dort beginnt das Ziehen sofort. */
  let dg = null;
  function onDrop(src, dst) {
    const s = SP.save, a = src.split('|'), b = dst.split('|');
    const key = function (i) { return s.slots[+i]; };
    if (a[0] === 'u') {                       // Upgrade auf Waffe oder belegte Fassung
      if (b[0] === 'sell') UI.bench.sellPick(src);
      else if (b[0] === 'w') addUp(a[1], dst.slice(2), -1);
      else if (b[0] === 's' && key(b[1])) addUp(a[1], key(b[1]), +b[1]);
      return;
    }
    const k = a[0] === 's' ? key(a[1]) : src.slice(2);
    if (!k) return;
    if (b[0] === 'b') { UI.bench.put(k, b[1]); return; }          // Waffe auf eine Fassung der Werkbank
    if (b[0] === 'sell') { UI.bench.sellPick('w|' + k); return; }   // Waffe auf die Verkaufsfläche: dort bestätigen
    if (b[0] === 's') {                       // Waffe auf Fassung: ausrüsten bzw. Fassungen tauschen
      const r = a[0] === 's' ? SP.act.swapSlots(+a[1], +b[1]) : SP.act.equip(k, +b[1]);
      if (r.ok) { if (a[0] !== 's') SP.audio.play('equip'); }
      else if (r.why === 'leicht') refuse(r.why);
      else if (a[0] !== 's') { toast('Kein freies Exemplar dieser Waffe'); SP.audio.play('error'); }
    } else if (b[0] === 'inv' || a[0] === 's') {   // aus einer Fassung zurück ins Lager – auch wenn es auf einer Kachel landet
      if (a[0] === 's') SP.act.unequip(+a[1]);
    } else if (b[0] === 'w') {                // Waffe auf Waffe: Abkürzung mit den Regeln der Werkbank
      const k2 = dst.slice(2);
      if (k === k2 && SP.invCount(k) < 2) return;
      UI.bench.quick(k, k2);
    }
  }
  function dragEnd() {
    if (!dg) return;
    clearTimeout(dg.timer);
    if (dg.ghost) dg.ghost.remove();
    document.querySelectorAll('.droptarget').forEach(function (el) { el.classList.remove('droptarget'); });
    document.body.classList.remove('dragging');
    dg = null;
    markSockets(armed() ? sel : '');
  }
  function dragStart() {
    const r = dg.el.getBoundingClientRect(), g = dg.el.cloneNode(true), src = dg.el.querySelectorAll('canvas');
    g.querySelectorAll('canvas').forEach(function (c, i) { c.getContext('2d').drawImage(src[i], 0, 0); });
    g.classList.add('ghost'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
    document.body.appendChild(g); document.body.classList.add('dragging');
    dg.ghost = g; dg.on = true; dg.dx = dg.x - r.left; dg.dy = dg.y - r.top;
    markSockets(dg.src);   // Fassungen, in die das Gezogene nicht passt, dunkeln ab
    dragMove(dg.x, dg.y);
  }
  function dropAt(x, y) {
    const el = document.elementFromPoint(x, y), t = el && el.closest('[data-drop]');
    if (!t) return null;
    if (t !== dg.el || t.dataset.drop === 'inv') return t;
    /* die eigene Kachel ist nur dann ein Ziel, wenn der Stapel mindestens zwei Exemplare hält: verschmelzen */
    return dg.src.charAt(0) === 'w' && t.dataset.drop === dg.src && SP.invCount(dg.src.slice(2)) >= 2 ? t : null;
  }
  function dragMove(x, y) {
    dg.ghost.style.left = (x - dg.dx) + 'px'; dg.ghost.style.top = (y - dg.dy) + 'px';
    const t = dropAt(x, y);
    document.querySelectorAll('.droptarget').forEach(function (el) { if (el !== t) el.classList.remove('droptarget'); });
    if (t && t.dataset.drop !== 'inv') t.classList.add('droptarget');
    showWhy(t && t.classList.contains('nofit') ? t : null);   // gesperrtes Ziel: der Grund steht in der Bucht
  }
  function initDrag() {
    document.addEventListener('pointerdown', function (e) {
      const el = e.target.closest('[data-drag]');
      if (!el || e.button > 0 || UI.view() !== 'werkstatt') return;
      dragEnd();
      const bay = !!el.closest('.dock-bay');
      dg = { el: el, src: el.dataset.drag, x: e.clientX, y: e.clientY, id: e.pointerId, on: false, hold: e.pointerType === 'touch' && !bay, far: e.pointerType === 'touch' ? 12 : 7 };
      if (dg.hold) dg.timer = setTimeout(function () { if (dg && !dg.on) dragStart(); }, 230);
    });
    document.addEventListener('pointermove', function (e) {
      if (!dg || e.pointerId !== dg.id) return;
      const far = Math.abs(e.clientX - dg.x) + Math.abs(e.clientY - dg.y);
      if (!dg.on) {
        if (dg.hold) { if (far > 10) dragEnd(); return; }   // Finger bewegt sich vor Ablauf der Haltezeit: das ist Rollen
        if (far < dg.far) return;
        dragStart();
      }
      dragMove(e.clientX, e.clientY);
    });
    document.addEventListener('pointerup', function (e) {
      if (!dg || e.pointerId !== dg.id) return;
      if (dg.on) {
        const t = dropAt(e.clientX, e.clientY), src = dg.src;
        UI.swallow();
        dragEnd();
        if (t) UI.run(onDrop, src, t.dataset.drop);
      } else dragEnd();
    });
    document.addEventListener('pointercancel', dragEnd);
    document.addEventListener('touchmove', function (e) { if (dg && dg.on) e.preventDefault(); }, { passive: false });
    document.addEventListener('contextmenu', function (e) { if (dg || e.target.closest('[data-drag]')) e.preventDefault(); });
  }

  /* ---------- Aktionen ----------
     Geändert wird der Spielstand nur über die Handlungen (SP.act); hier stehen Auswahl, Hinweistext und Klang dazu. */
  /* Steckt ein verbrauchtes Exemplar in einer Fassung, setzt das Modell das Ergebnis dorthin; reicht das Ergebnis nicht für
     alle frei gewordenen Fassungen (oder wird zerlegt), sagt es die Meldung. b = bestimmtes zweites Exemplar (Ziehen und Ablegen). */
  function mergeKeys(a, b) {
    const p = SP.parseKey(a), f = filled(), r = SP.act.merge(a, b);
    if (!r.ok) { toast('Dafür braucht es zwei gleiche Waffen derselben Stufe'); SP.audio.play('error'); return; }
    SP.audio.play('merge');
    sel = 'w|' + r.key; toast(SP.MODULES[p.id].name + ' Stufe ' + (p.lvl + 1) + ' hergestellt' + emptied(f));
  }
  /* Upgrade u in ein Exemplar der Waffe k einbauen; slot = Fassung, deren Exemplar gemeint ist, −1 = ein freies Exemplar.
     Liegt keines im Lager, wird es dabei gekauft (SP.quote) – buy = false verlangt eines aus dem Lager (Ziehen). */
  function addUp(u, k, slot, buy) {
    const p = SP.parseKey(k);
    if (!SP.save.ups[u] && !buy) { toast('Kein ' + SP.WUP[u].name + ' im Lager'); SP.audio.play('error'); return; }
    if (p && p[u] >= SP.WUP_MAX) { toast('Diese Waffe hat schon ' + SP.WUP_MAX + ' davon'); SP.audio.play('error'); return; }
    const hit = slot >= 0 && SP.save.slots[slot] === k, r = SP.act.build({ up: u, key: k, slot: slot });
    if (r.ok) { sel = 'w|' + r.key; selSlot = hit ? slot : -1; toast(SP.WUP[u].short + (r.price ? ' gekauft und' : '') + ' in ' + wname(k) + ' eingebaut' + (r.price ? ' (−◈ ' + fmt(r.price) + ')' : '')); SP.audio.play(r.price ? 'buy' : 'install'); }
    else { toast(r.why === 'credits' ? 'Nicht genug Credits' : 'Das geht gerade nicht'); SP.audio.play('error'); }
  }
  Object.assign(A, {
    wsTab: function (t) { UI.wsTab(t); },
    buyW: function (id) { if (bought(SP.act.buyWeapon(id))) toast(SP.MODULES[id].name + ' gekauft'); },
    upWcool: function (i) { const r = SP.act.upWcool(+i); if (bought(r)) toast('Waffenkühler auf Stufe ' + r.lvl); },
    buyWcool: function (i) { if (bought(SP.act.buyWcool(+i))) toast('Waffenkühler eingebaut'); },
    selW: function (k) { sel = sel === 'w|' + k && selSlot < 0 ? null : 'w|' + k; selSlot = -1; reselect(); },
    /* Fassung antippen. Belegt: ihre Waffe wählen (die Auswahl merkt sich die Fassung). Leer: ist im Lager eine Waffe mit
       freiem Exemplar gewählt, wird sie hier ausgerüstet (Tipp-Tipp); sonst wird die leere Fassung gewählt. */
    selS: function (i) {
      i = +i;
      const k = slotKey(i);
      if (k) { if (selSlot === i) { sel = null; selSlot = -1; } else { sel = 'w|' + k; selSlot = i; } }
      else if (armed()) {
        const r = SP.act.equip(sel.slice(2), i);
        if (r.ok) { selSlot = i; SP.audio.play('equip'); return; }   // die Handlung meldet save: es wird neu gezeichnet
        if (r.why === 'leicht') { refuse(r.why); return; }
        toast('Kein freies Exemplar dieser Waffe'); SP.audio.play('error');
      } else if (selSlot === i && !sel) selSlot = -1;
      else { sel = null; selSlot = i; }
      reselect();
    },
    selU: function (u) { sel = sel === 'u|' + u ? null : 'u|' + u; selSlot = -1; reselect(); },
    selX: function (x) { sel = sel === 'x|' + x ? null : 'x|' + x; selSlot = -1; reselect(); },
    selNone: function () { sel = null; selSlot = -1; reselect(); },
    coInfo: function () { toast('Kanzel gesperrt – den Co-Pilot-Sitz gibt es im Hangar unter Ausrüstung'); },
    equipW: function (k) {
      const r = SP.act.equip(k);
      if (r.ok) SP.audio.play('equip');
      else { toast(r.why === 'leicht' ? 'Nur leichte Fassungen frei – sie tragen keine aufladende Waffe' : 'Keine freie Fassung – erst eine Waffe ablegen'); SP.audio.play('error'); }
    },
    wsShips: function () { UI.wsShips(!shipsOpen); },
    dockShip: function (id) { shipsOpen = false; const r = SP.act.selectShip(id); if (r.ok) { SP.audio.play('equip'); UI.leftover(id, r.left); } else UI.render(); },
    equipCo: function (k) { if (SP.act.equip(k, SP.CO_SLOT).ok) SP.audio.play('equip'); },
    clearSlot: function (i) { SP.act.unequip(+i); },
    clearCo: function () { SP.act.unequip(SP.CO_SLOT); },
    merge: function (k) { mergeKeys(k); },
    /* Detailblatt „Stufe n+1 · Preis": hebt das gewählte Exemplar; es bleibt in seiner Fassung und behält seine Upgrades */
    raiseW: function (k) {
      const p = SP.parseKey(k), hit = selSlot >= 0 && SP.save.slots[selSlot] === k, r = SP.act.build({ raise: k, slot: selSlot });
      if (!r.ok) { toast(r.why === 'credits' ? 'Nicht genug Credits' : UI.bench.dealerText(r.why) ? UI.bench.dealerText(r.why) : r.why === 'locked' ? 'Die Basiswaffe dafür gibt es beim Händler noch nicht' : 'Das geht gerade nicht'); SP.audio.play('error'); return; }
      sel = 'w|' + r.key; selSlot = hit ? selSlot : -1;
      SP.audio.play('merge');
      toast(SP.MODULES[p.id].name + ' jetzt Stufe ' + (p.lvl + 1) + (r.price ? ' (−◈ ' + fmt(r.price) + ')' : ' – aus dem Lager'));
    },
    split: function (k) { const r = SP.act.split(k); if (r.ok) { sel = 'w|' + r.key; SP.audio.play('split'); } },
    unfuse: function (k) { const f = filled(); if (SP.act.unfuse(k).ok) { sel = null; toast(wname(k) + ' zerlegt' + emptied(f)); SP.audio.play('split'); } },
    /* Knöpfe im Detailblatt ("upgrade|waffe"): gemeint ist das Exemplar in der gewählten Fassung, ohne gewählte Fassung ein freies. */
    upAdd: function (arg) { const i = arg.indexOf('|'); addUp(arg.slice(0, i), arg.slice(i + 1), selSlot, true); },
    upDel: function (arg) {
      const i = arg.indexOf('|'), k = arg.slice(i + 1), hit = selSlot >= 0 && SP.save.slots[selSlot] === k;
      const r = SP.act.removeUp(k, arg.slice(0, i), selSlot);
      if (r.ok) { sel = 'w|' + r.key; selSlot = hit ? selSlot : -1; SP.audio.play('remove'); }
    },
    /* Detailblatt: Verkaufen in zwei Schritten (erst Rückfrage im Knopf); arg = Waffenschlüssel oder Upgrade-Art */
    sellW: function (arg, el) {
      if (!el.dataset.sure) { el.dataset.sure = '1'; el.classList.add('danger'); el.innerHTML = 'Wirklich verkaufen? ' + cr(SP.has(SP.WUP, arg) ? SP.UP_SELL : SP.sellValue(arg)); return; }
      UI.bench.sell(arg);
    }
  });

  initDrag();
})();
