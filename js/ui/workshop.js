/* Werkstatt: Waffenplätze, Inventar, Details, Kauf, Rezepte, Ziehen-und-Ablegen und die Aktionen dazu. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h;
  const btn = H.btn, cr = H.cr, plural = H.plural, num = H.num, toast = UI.toast, bought = H.bought, esc = H.esc, A = UI.actions;
  let sel = null;     // Auswahl im Inventar: "w|<Waffe>" oder "u|<Upgrade>"
  let selSlot = -1;   // wurde die Waffe über einen Platz angetippt: dessen Nummer – Knöpfe im Detailfeld meinen dann dieses Exemplar
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const FORMS = { bullet: 'Projektil', orb: 'Energieblase', flame: 'Flammen', beam: 'Strahl' };
  /* Belegte Waffenplätze – zum Melden, wenn eine Aktion einen Platz leert. */
  function filled() { return SP.save.slots.filter(Boolean).length; }
  function emptied(before) { return filled() < before ? ' – ein Waffenplatz ist jetzt leer' : ''; }
  function wname(k) { const p = SP.parseKey(k); return SP.MODULES[p.id].name + (p.lvl > 1 ? ' ' + p.lvl : ''); }

  /* Kennzahlen einer Waffe ("id:stufe") als Textzeile. co = sie steckt im Co-Pilot-Platz: Schaden, Brand und DPS
     enthalten dann den Bonus des Co-Pilot-Sitzes (wie in SP.loadout). */
  function weaponLine(k, st, co) {
    st = st || SP.shipStats(SP.save.ship);
    const w = SP.buildWeapon(k, st), fx = [], cm = co ? st.coDmg || 1 : 1;
    w.dmg *= cm; w.burn *= cm; w.dps *= cm;
    if (w.pierce > 0) fx.push(w.pierce > 50 ? 'durchdringt alles' : 'Durchschlag ' + w.pierce);
    if (w.burn > 0) fx.push('Brand ' + num(w.burn) + '/s');
    if (w.explode > 0 && w.form !== 'flame' && w.form !== 'beam') fx.push('Explosion ' + w.explode);
    if (w.wave) fx.push(w.form === 'beam' ? 'schwenkt' : 'Wellenbahn');
    if (w.homing || (w.aim && !/^Co: /.test(w.name))) fx.push('zielsuchend');
    if (w.aimR) fx.push('zielt selbst im Umkreis ' + w.aimR);
    if (w.charge) fx.push('lädt ' + num(1 / w.rate, 1) + ' s auf, Auslösen von Hand' + (w.salvo > 1 ? ' · Salve aus ' + w.salvo : '') + (w.burst ? ' · Strahl ' + num(w.burst, 1) + ' s' : '') + (w.after ? ' · ' + w.after + ' Nachexplosionen' : ''));
    return FORMS[w.form] + ' · Schaden ' + num(w.dmg, 1) + ' · ' + num(w.rate, 1) + '/s' + (w.count > 1 ? ' · ' + w.count + ' Geschosse' : '') +
      ' · DPS ' + num(w.dps) + ' · Hitze ' + num(w.heat, 1) + '/s' + (fx.length ? ' · ' + fx.join(' · ') : '');
  }
  function heatText(ws, st) {
    const h = SP.heatInfo(ws, st);
    return 'Hitze ' + num(h.gen, 1) + '/s bei Kühlung ' + num(h.cool, 1) + '/s – ' +
      (h.secs === Infinity ? '<span class="ok">Dauerfeuer möglich</span>' : '<span class="warn">überhitzt nach ' + num(h.secs) + ' s</span>');
  }
  /* Energiebilanz bei voller Last: Schub, Schild lädt, Reparatur läuft, alle Waffenkühler aktiv. */
  function energyText(st, ws) {
    let need = st.drawBoost + st.drawShield + st.drawRepair;
    (ws || []).forEach(function (w) { need += w.draw || 0; });
    return 'Energie ' + num(st.energyGen, 1) + '/s erzeugt, Spitzenbedarf ' + String(need).replace('.', ',') + '/s (Speicher ' + String(st.energyCap).replace('.', ',') + ') – ' +
      (st.energyGen >= need ? '<span class="ok">Versorgung reicht</span>'
        : '<span class="warn">bei Dauerlast leer nach ' + num(st.energyCap / (need - st.energyGen)) + ' s</span>');
  }

  H.weaponLine = weaponLine; H.heatText = heatText; H.energyText = energyText;

  /* ---------- Ansicht ---------- */
  /* Auswahl bereinigen: Waffe nicht mehr vorhanden, oder der gemerkte Platz hält sie nicht mehr */
  function tidySel() {
    const s = SP.save, slots = SP.activeSlots(), co = SP.coSlot();
    if (sel && sel.charAt(0) === 'w' && !s.inv[sel.slice(2)]) sel = null;
    if (selSlot >= 0 && (!sel || (selSlot === SP.CO_SLOT ? co : slots[selSlot]) !== sel.slice(2))) selSlot = -1;
  }
  /* Detailfeld zur Auswahl: ein Element mit der Kennung ws-detail, damit es sich einzeln erneuern lässt (reselect). */
  function detailHtml() {
    const s = SP.save, st = SP.shipStats(s.ship), hasFree = SP.activeSlots().indexOf(null) >= 0;
    let h = '';
    if (sel && sel.charAt(0) === 'u') {
      const u = sel.slice(2), d = SP.WUP[u];
      h += '<div class="card detail" id="ws-detail" style="--tint:' + esc(d.color) + '"><h3>' + d.name + ' <span class="cnt">× ' + s.ups[u] + '</span></h3><p>' + d.desc + '</p>' +
        '<p class="dim">Wird im Flug eingesammelt. Auf eine Waffe ziehen, um es einzubauen (höchstens ' + SP.WUP_MAX + ' je Waffe) – oder eine Waffe antippen und dort „einbauen" wählen. Eingebaute Upgrades lassen sich wieder ausbauen.</p></div>';
    } else if (sel) {
      const k = sel.slice(2), p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k), r = SP.fusionRoutes(p.id)[0], w = SP.buildWeapon(k, st);
      const inCo = selSlot === SP.CO_SLOT, where = selSlot < 0 ? '' : inCo ? 'im Co-Pilot-Platz' : 'in Platz ' + (selSlot + 1);
      let acts = '';
      if (free > 0) {
        acts += btn('equipW', k, 'Ausrüsten', 'pri', !hasFree);
        if (SP.hasCopilot()) acts += btn('equipCo', k, 'An Co-Pilot');
      }
      if (p.lvl < SP.WEAPON_MAX_LVL) acts += btn('merge', k, '2 → Stufe ' + (p.lvl + 1), '', !SP.canMerge(k));
      if (p.lvl > 1) acts += btn('split', k, 'Teilen → 2× Stufe ' + (p.lvl - 1));
      if (r) acts += btn('unfuse', k, 'Zerlegen');
      const upRow = function (u) {
        const x = SP.WUP[u], have = p[u];
        return '<div class="uprow"><b style="color:' + esc(x.color) + '">' + x.short + ' ' + have + '/' + SP.WUP_MAX + '</b><span class="dim">' +
          (u === 'rate' ? '+' + Math.round(x.per * have * 100) + ' % Schussfrequenz und Hitze' : '+' + Math.round(x.per * have * 100) + ' % Krit-Chance') + '</span>' +
          btn('upAdd', u + '|' + k, '+ einbauen (' + s.ups[u] + ')', '', !SP.canUp(k, u)) + btn('upDel', u + '|' + k, '− ausbauen', '', have < 1) + '</div>';
      };
      h += '<div class="card detail" id="ws-detail" style="--tint:' + esc(d.color) + '"><h3>' + d.name + ' <span class="lv">Stufe ' + p.lvl + '</span> <span class="cnt">× ' + n + '</span></h3>' +
        '<p class="dim">' + (where ? 'Gewählt: das Exemplar ' + where + (inCo ? ' (Werte mit Co-Pilot-Bonus)' : '') + ' · ' : '') + (free < n ? (n - free) + ' ausgerüstet · ' : '') + weaponLine(k, st, inCo) + '</p><p>' + d.desc + '</p>' +
        (r ? '<p class="dim">Zerlegen ergibt: ' + SP.MODULES[r[0]].name + ' + ' + SP.MODULES[r[1]].name + ' (je Stufe ' + p.lvl + ')</p>' : '') +
        upRow('rate') + upRow('crit') + '<div class="btns">' + acts + '</div>' +
        '<p class="dim">Krit ' + Math.round(w.crit * 100) + ' % · Hitze je Schuss ' + num(w.heatShot, 1) + '. Beim Verschmelzen, Teilen, Fusionieren und Zerlegen wandern eingebaute Upgrades zurück ins Inventar. ' +
        'Steckt die verbrauchte Waffe in einem Platz, übernimmt das Ergebnis diesen Platz; nur beim Zerlegen wird er leer.</p></div>';
    } else h += '<p class="dim pad" id="ws-detail">Nichts ausgewählt – eine Waffe oder ein Upgrade antippen.</p>';
    return h;
  }
  UI.views.werkstatt = function () {
    const s = SP.save, ship = SP.SHIPS[s.ship], st = SP.shipStats(s.ship), done = SP.completedCount(), wcool = s.ships[s.ship].wcool;
    const slots = SP.activeSlots(), co = SP.coSlot(), ws = SP.shipLoadout(st);
    let dps = 0;
    ws.forEach(function (w) { dps += w.dps; });
    const upBadge = function (p) { return (p.rate ? '<i class="uf">F' + p.rate + '</i>' : '') + (p.crit ? '<i class="uk">K' + p.crit + '</i>' : ''); };

    tidySel();
    /* Waffenplätze: Ablageziel für Waffen und Upgrades; belegte Plätze lassen sich herausziehen.
       Der Co-Pilot-Platz zeigt den DPS einschließlich des Bonus seines Sitzes. */
    const slotBox = function (k, label, ci) {
      const wl = wcool[ci], w = k && SP.buildWeapon(k, st), p = k && SP.parseKey(k), heat = w ? w.heat * (1 - SP.wcoolCut(wl)) : 0, up = SP.wcoolUpCost(wl);
      const wdps = w ? w.dps * (ci === SP.CO_SLOT ? st.coDmg || 1 : 1) : 0;
      return '<div class="slotbox"><button class="slot' + (k ? ' full' : '') + (k && selSlot === ci ? ' sel' : '') + '" style="--tint:' + esc(w ? w.color : '#4dd8ff') + '" data-drop="s|' + ci + '"' +
        (k ? ' data-drag="s|' + ci + '" data-act="selS" data-arg="' + ci + '"' : ' disabled') + '><small>' + label + '</small>' +
        (w ? '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas><b>' + w.name + '</b><span class="t-up">' + upBadge(p) + '</span><span>DPS ' + num(wdps) + ' · Hitze ' + num(heat, 1) + '</span>' : '<b class="dim">leer</b><span>Waffe hierher ziehen</span>') + '</button>' +
        (k ? '<button class="wc" data-act="' + (ci === SP.CO_SLOT ? 'clearCo' : 'clearSlot') + '" data-arg="' + ci + '">✕ Ablegen</button>' : '') +
        (wl ? '<span class="wc on">Waffenkühler ' + wl + ' · −' + Math.round(SP.wcoolCut(wl) * 100) + ' % Hitze</span>' +
            (wl < SP.EQ_MAX_LVL ? '<button class="wc" data-act="upWcool" data-arg="' + ci + '"' + (s.credits < up ? ' disabled' : '') + '>Kühler aufwerten ' + cr(up) + '</button>' : '')
          : '<button class="wc" data-act="buyWcool" data-arg="' + ci + '"' + (s.credits < SP.WCOOL.price ? ' disabled' : '') + '>Waffenkühler ' + cr(SP.WCOOL.price) + '</button>') + '</div>';
    };
    let h = '<div class="card weapon" style="--tint:' + esc(ship.color) + '"><h3>Bewaffnung – ' + ship.name +
      ' <span class="dim">· ' + plural(ship.slots, 'Waffenplatz', 'Waffenplätze') + '</span></h3><div class="slots">';
    slots.forEach(function (k, i) { h += slotBox(k, 'Platz ' + (i + 1), i); });
    if (SP.hasCopilot()) h += slotBox(co, 'Co-Pilot · zielt selbst', SP.CO_SLOT);
    h += '</div><p class="dim">Gesamt-DPS ' + num(dps) + ' · ' + heatText(ws, st) + '</p><p class="dim">' + energyText(st, ws) + '</p></div>';

    /* Inventar als Raster */
    const order = Object.keys(SP.MODULES);
    const keys = Object.keys(s.inv).sort(function (a, b) {
      const pa = SP.parseKey(a), pb = SP.parseKey(b);
      return order.indexOf(pa.id) - order.indexOf(pb.id) || pb.lvl - pa.lvl || (pb.rate + pb.crit) - (pa.rate + pa.crit);
    });
    h += '<h4>Inventar</h4><p class="dim pad">Ziehen und ablegen: Waffe auf einen <b>Platz</b> = ausrüsten · Waffe auf <b>gleiche Waffe</b> gleicher Stufe = nächste Stufe · ' +
      'Waffe auf <b>andere Waffe</b> gleicher Stufe = Fusion · <b>Upgrade auf Waffe</b> = einbauen. Antippen zeigt Details und dieselben Aktionen als Knöpfe.' +
      (isTouch ? ' Am Touchscreen zum Ziehen kurz gedrückt halten.' : '') + '</p><div class="inv" data-drop="inv">' +
      keys.map(function (k) {
        const p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k);
        return '<button class="tile' + (sel === 'w|' + k && selSlot < 0 ? ' sel' : '') + (free < n ? ' eq' : '') + '" style="--tint:' + esc(d.color) + '" data-act="selW" data-arg="' + esc(k) + '" data-drag="w|' + esc(k) + '" data-drop="w|' + esc(k) + '" title="' + esc(d.name) + '">' +
          '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas><span class="t-lv">' + p.lvl + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') +
          '<span class="t-up">' + upBadge(p) + '</span>' + (free < n ? '<span class="t-eq" title="ausgerüstet">●</span>' : '') + '<span class="t-name">' + d.name + '</span></button>';
      }).join('') +
      Object.keys(SP.WUP).map(function (u) {
        const d = SP.WUP[u], n = s.ups[u];
        return '<button class="tile up' + (sel === 'u|' + u ? ' sel' : '') + (n ? '' : ' none') + '" style="--tint:' + esc(d.color) + '" data-act="selU" data-arg="' + esc(u) + '"' + (n ? ' data-drag="u|' + esc(u) + '"' : '') + ' title="' + esc(d.name) + '">' +
          '<canvas class="uicon" data-u="' + esc(u) + '" width="96" height="96"></canvas><span class="t-n">×' + n + '</span><span class="t-name">' + d.short + '</span></button>';
      }).join('') + '</div>';

    h += detailHtml();

    /* Kaufen */
    h += '<h4>Basiswaffen kaufen</h4><p class="dim pad">Immer Stufe 1. Im Flug droppen dieselben Waffen, ab Mission 3 auch auf höheren Stufen (je Mission eine Stufe mehr).</p><div class="inv">' +
      order.filter(function (id) { return !SP.MODULES[id].from; }).map(function (id) {
        const d = SP.MODULES[id], locked = d.unlock > done;
        return '<button class="tile shop' + (locked ? ' none' : '') + '" style="--tint:' + esc(d.color) + '" data-act="buyW" data-arg="' + esc(id) + '"' + (locked || s.credits < d.price ? ' disabled' : '') + ' title="' + esc(d.desc) + '">' +
          '<canvas class="wicon" data-k="' + esc(id) + ':1" width="96" height="96"></canvas><span class="t-name">' + d.name + '</span><span class="t-price">' + (locked ? 'nach Mission ' + d.unlock : cr(d.price)) + '</span></button>';
      }).join('') + '</div>';

    /* Fusionsrezepte */
    const fusion = function (n) {
      return '<div class="inv">' + order.filter(function (id) { return SP.MODULES[id].from && SP.MODULES[id].from.length === n; }).map(function (id) {
        const d = SP.MODULES[id], lvl = SP.fuseLevel(id);
        const routes = SP.fusionRoutes(id).map(function (r) { return SP.MODULES[r[0]].name + ' + ' + SP.MODULES[r[1]].name; }).join('  oder  ');
        return '<button class="tile shop' + (lvl ? '' : ' none') + '" style="--tint:' + esc(d.color) + '" data-act="fuse" data-arg="' + esc(id) + '"' + (lvl ? '' : ' disabled') + ' title="' + esc(d.name + ': ' + routes + '. ' + d.desc) + '">' +
          '<canvas class="wicon" data-k="' + esc(id) + ':1" width="96" height="96"></canvas><span class="t-name">' + d.name + '</span><span class="t-price">' + (lvl ? 'Stufe ' + lvl + ' möglich' : 'Zutaten fehlen') + '</span></button>';
      }).join('') + '</div>';
    };
    h += '<h4>Fusion</h4><p class="dim pad">Zwei verschiedene Waffen derselben Stufe verschmelzen zu einer neuen Waffe dieser Stufe. Fusion kostet nichts – Geld kosten nur die Basiswaffen. Die Zutaten werden verbraucht. ' +
      'Leuchtende Rezepte sind mit dem Inventar gerade möglich; die Zutaten stehen im Hinweistext (Maus darüber halten).</p>' + fusion(2);
    h += '<h4>Dreifach-Fusion</h4><p class="dim pad">Eine Fusion plus eine dritte Basiswaffe derselben Stufe, ebenfalls kostenlos.</p>' + fusion(3);
    return h;
  };
  UI.views.werkstatt.after = drawIcons;
  /* Auswahl geändert: nur Markierungen und Detailfeld erneuern statt der ganzen Ansicht. */
  function reselect() {
    const body = document.getElementById('panel-body'), old = document.getElementById('ws-detail');
    if (UI.view() !== 'werkstatt' || !old) { UI.render(); return; }
    tidySel();
    body.querySelectorAll('.slot.full').forEach(function (el) { el.classList.toggle('sel', +el.dataset.arg === selSlot); });
    body.querySelectorAll('.tile[data-act="selW"]').forEach(function (el) { el.classList.toggle('sel', sel === 'w|' + el.dataset.arg && selSlot < 0); });
    body.querySelectorAll('.tile[data-act="selU"]').forEach(function (el) { el.classList.toggle('sel', sel === 'u|' + el.dataset.arg); });
    old.outerHTML = detailHtml();
  }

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

  /* ---------- Ziehen und Ablegen im Inventar ----------
     Quelle (data-drag) und Ziel (data-drop) tragen "w|<Waffe>", "u|<Upgrade>", "s|<Platz>" oder "inv".
     Maus: ziehen. Touch: kurz gedrückt halten, dann ziehen (sonst würde das Scrollen blockiert). */
  let dg = null;
  function onDrop(src, dst) {
    const s = SP.save, a = src.split('|'), b = dst.split('|');
    const slotKey = function (i) { return s.slots[+i]; };
    if (a[0] === 'u') {                       // Upgrade auf Waffe oder belegten Platz
      if (b[0] === 'w') addUp(a[1], dst.slice(2), -1);
      else if (b[0] === 's' && slotKey(b[1])) addUp(a[1], slotKey(b[1]), +b[1]);
      return;
    }
    const k = a[0] === 's' ? slotKey(a[1]) : src.slice(2);
    if (!k) return;
    if (b[0] === 's') {                       // Waffe auf Platz: ausrüsten bzw. Plätze tauschen
      if (a[0] === 's') SP.act.swapSlots(+a[1], +b[1]);
      else if (SP.act.equip(k, +b[1]).ok) SP.audio.play('equip');
      else { toast('Kein freies Exemplar dieser Waffe'); SP.audio.play('error'); }
    } else if (b[0] === 'inv' || a[0] === 's') {   // aus einem Platz zurück ins Inventar – auch wenn es auf einer Kachel landet
      if (a[0] === 's') SP.act.unequip(+a[1]);
    } else if (b[0] === 'w') {                // Waffe auf Waffe: verschmelzen oder fusionieren
      const k2 = dst.slice(2), p = SP.parseKey(k), p2 = SP.parseKey(k2);
      if (k === k2 && SP.invCount(k) < 2) return;
      if (p.id === p2.id) { if (p.lvl === p2.lvl) mergeKeys(k, k2); else { toast('Verschmelzen braucht zwei Waffen derselben Stufe'); SP.audio.play('error'); } }
      else A.fusePair(k, k2);
    }
  }
  function dragEnd() {
    if (!dg) return;
    clearTimeout(dg.timer);
    if (dg.ghost) dg.ghost.remove();
    document.querySelectorAll('.droptarget').forEach(function (el) { el.classList.remove('droptarget'); });
    document.body.classList.remove('dragging');
    dg = null;
  }
  function dragStart() {
    const r = dg.el.getBoundingClientRect(), g = dg.el.cloneNode(true), src = dg.el.querySelectorAll('canvas');
    g.querySelectorAll('canvas').forEach(function (c, i) { c.getContext('2d').drawImage(src[i], 0, 0); });
    g.classList.add('ghost'); g.style.width = r.width + 'px'; g.style.height = r.height + 'px';
    document.body.appendChild(g); document.body.classList.add('dragging');
    dg.ghost = g; dg.on = true; dg.dx = dg.x - r.left; dg.dy = dg.y - r.top;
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
  }
  function initDrag() {
    document.addEventListener('pointerdown', function (e) {
      const el = e.target.closest('[data-drag]');
      if (!el || e.button > 0 || UI.view() !== 'werkstatt') return;
      dragEnd();
      dg = { el: el, src: el.dataset.drag, x: e.clientX, y: e.clientY, id: e.pointerId, on: false, touch: e.pointerType === 'touch' };
      if (dg.touch) dg.timer = setTimeout(function () { if (dg && !dg.on) dragStart(); }, 230);
    });
    document.addEventListener('pointermove', function (e) {
      if (!dg || e.pointerId !== dg.id) return;
      const far = Math.abs(e.clientX - dg.x) + Math.abs(e.clientY - dg.y);
      if (!dg.on) {
        if (dg.touch) { if (far > 10) dragEnd(); return; }   // Finger bewegt sich vor Ablauf der Haltezeit: das ist Scrollen
        if (far < 7) return;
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
  /* Steckt ein verbrauchtes Exemplar in einem Platz, setzt das Modell das Ergebnis dorthin; reicht das Ergebnis nicht für
     alle frei gewordenen Plätze (oder wird zerlegt), sagt es die Meldung. b = bestimmtes zweites Exemplar (Ziehen und Ablegen). */
  function mergeKeys(a, b) {
    const p = SP.parseKey(a), f = filled(), r = SP.act.merge(a, b);
    if (!r.ok) { toast('Dafür braucht es zwei gleiche Waffen derselben Stufe'); SP.audio.play('error'); return; }
    SP.audio.play('merge');
    sel = 'w|' + r.key; toast(SP.MODULES[p.id].name + ' Stufe ' + (p.lvl + 1) + ' hergestellt' + emptied(f));
  }
  /* Upgrade u in ein Exemplar der Waffe k einbauen; slot = Platz, dessen Exemplar gemeint ist, −1 = ein freies Exemplar. */
  function addUp(u, k, slot) {
    const p = SP.parseKey(k);
    if (!SP.save.ups[u]) { toast('Kein ' + SP.WUP[u].name + ' im Inventar'); SP.audio.play('error'); return; }
    if (p && p[u] >= SP.WUP_MAX) { toast('Diese Waffe hat schon ' + SP.WUP_MAX + ' davon'); SP.audio.play('error'); return; }
    const hit = slot >= 0 && SP.save.slots[slot] === k, r = SP.act.applyUp(k, u, slot);
    if (r.ok) { sel = 'w|' + r.key; selSlot = hit ? slot : -1; toast(SP.WUP[u].short + ' in ' + wname(k) + ' eingebaut'); SP.audio.play('install'); }
  }
  /* Meldet das Ergebnis einer Fusion (SP.act.fuse / fusePair); f = belegte Waffenplätze davor.
     Fusion kostet keine Credits – Geld kosten nur die Basiswaffen. */
  function fused(r, f) {
    if (!r.ok) { toast('Fusion nicht möglich'); SP.audio.play('error'); return; }
    SP.audio.play('fuse', { delay: 0.12 });
    sel = 'w|' + r.key; toast('Fusion erfolgreich: ' + SP.MODULES[r.id].name + ' Stufe ' + r.lvl + emptied(f));
  }
  Object.assign(A, {
    buyW: function (id) { if (bought(SP.act.buyWeapon(id))) toast(SP.MODULES[id].name + ' gekauft'); },
    upWcool: function (i) { const r = SP.act.upWcool(+i); if (bought(r)) toast('Waffenkühler auf Stufe ' + r.lvl); },
    buyWcool: function (i) { if (bought(SP.act.buyWcool(+i))) toast('Waffenkühler eingebaut'); },
    selW: function (k) { sel = sel === 'w|' + k && selSlot < 0 ? null : 'w|' + k; selSlot = -1; reselect(); },
    selS: function (i) {   // Waffe über ihren Platz antippen: die Auswahl merkt sich den Platz
      const k = SP.save.slots[+i];
      if (!k || selSlot === +i) { sel = null; selSlot = -1; } else { sel = 'w|' + k; selSlot = +i; }
      reselect();
    },
    selU: function (u) { sel = sel === 'u|' + u ? null : 'u|' + u; selSlot = -1; reselect(); },
    equipW: function (k) { if (SP.act.equip(k).ok) SP.audio.play('equip'); else { toast('Kein freier Waffenplatz – erst einen Platz leeren'); SP.audio.play('error'); } },
    equipCo: function (k) { if (SP.act.equip(k, SP.CO_SLOT).ok) SP.audio.play('equip'); },
    clearSlot: function (i) { SP.act.unequip(+i); },
    clearCo: function () { SP.act.unequip(SP.CO_SLOT); },
    merge: function (k) { mergeKeys(k); },
    split: function (k) { const r = SP.act.split(k); if (r.ok) { sel = 'w|' + r.key; SP.audio.play('split'); } },
    unfuse: function (k) { const f = filled(); if (SP.act.unfuse(k).ok) { sel = null; toast(wname(k) + ' zerlegt' + emptied(f)); SP.audio.play('split'); } },
    /* Knöpfe im Detailfeld ("upgrade|waffe"): gemeint ist das Exemplar im gewählten Platz, ohne gewählten Platz ein freies. */
    upAdd: function (arg) { const i = arg.indexOf('|'); addUp(arg.slice(0, i), arg.slice(i + 1), selSlot); },
    upDel: function (arg) {
      const i = arg.indexOf('|'), k = arg.slice(i + 1), hit = selSlot >= 0 && SP.save.slots[selSlot] === k;
      const r = SP.act.removeUp(k, arg.slice(0, i), selSlot);
      if (r.ok) { sel = 'w|' + r.key; selSlot = hit ? selSlot : -1; SP.audio.play('remove'); }
    },
    /* Fusion zweier bestimmter Waffen (Ziehen und Ablegen) */
    fusePair: function (a, b) {
      const pa = SP.parseKey(a), pb = SP.parseKey(b), f = filled(), r = SP.act.fusePair(a, b);
      if (r.why === 'nofusion') { toast(SP.MODULES[pa.id].name + ' und ' + SP.MODULES[pb.id].name + ' lassen sich nicht fusionieren'); SP.audio.play('error'); return; }
      if (r.why === 'level') { toast('Fusion braucht zwei Waffen derselben Stufe'); SP.audio.play('error'); return; }
      fused(r, f);
    },
    /* Rezept antippen: stellt die Fusion auf der höchsten möglichen Stufe her. Fehlen die Zutaten, geschieht nichts. */
    fuse: function (id) {
      const d = SP.has(SP.MODULES, id) && SP.MODULES[id];
      if (!d || !d.from || !SP.fuseLevel(id)) return;
      const f = filled();
      fused(SP.act.fuse(id), f);
    }
  });

  initDrag();
})();
