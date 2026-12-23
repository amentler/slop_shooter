/* Werkstatt: Inhalt der Reiter Lager und Händler → Kaufen (Kacheln) und die Bilder darauf. Auswahl und Aufteilung hält
   workshop.js (UI.ws); Werkbank, Rezepte und Verkauf stehen in bench.js. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, D = UI.dock;
  const cr = H.cr, esc = H.esc, tname = H.tname;
  const R = UI.lager = {};

  /* Lager: ein Raster aus Waffen und Upgrades */
  R.html = function () {
    const s = SP.save, sel = UI.ws.sel(), selSlot = UI.ws.selSlot(), order = Object.keys(SP.MODULES);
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
  };
  /* Händler: Basiswaffen kaufen */
  R.shop = function () {
    const s = SP.save, done = SP.completedCount();
    return '<div class="inv">' +
      Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from; }).map(function (id) {
        const d = SP.MODULES[id], locked = d.unlock > done, price = SP.unitPrice(id, 1);
        return '<button class="tile shop' + (locked || price === null ? ' none' : '') + '" style="--tint:' + esc(d.color) + '" data-act="buyW" data-arg="' + esc(id) + '"' + (locked || price === null || s.credits < price ? ' disabled' : '') + ' title="' + esc(d.desc) + '">' +
          '<canvas class="wicon" data-k="' + esc(id) + ':1" width="96" height="96"></canvas>' + tname(d.name) + '<span class="t-price">' + (locked ? 'nach Mission ' + d.unlock : price === null ? 'ausverkauft' : cr(price)) + '</span></button>';
      }).join('') + '</div><p class="dim small hint">Basiswaffen, immer Stufe 1. Jedes weitere Stück derselben Waffe wird teurer. Der Händler liefert bis Stufe ' + SP.dealerCap() + ', nach weiteren Missionen mehr. Im Flug droppen dieselben Waffen, ab Mission 3 auch auf höheren Stufen (je Mission eine Stufe mehr).</p>';
  };

  /* Icons: je Waffenschlüssel bzw. Upgrade und Größe einmal auf eine unsichtbare Leinwand gezeichnet, von dort kopiert. */
  const ICONS = {};
  function icon(kind, what, size) {
    const id = kind + '|' + what + '|' + size;
    if (!ICONS[id]) {
      const c = ICONS[id] = document.createElement('canvas');
      c.width = c.height = size;
      if (kind === 'g') UI.gear.draw(c.getContext('2d'), what.split('|')[0], size, what.split('|')[1]);
      else (kind === 'w' ? SP.drawWeaponIcon : SP.drawUpIcon)(c.getContext('2d'), what, size);
    }
    return ICONS[id];
  }
  R.icons = function (root) {
    const put = function (c, kind, what) { const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(icon(kind, what, c.width), 0, 0); };
    root.querySelectorAll('canvas.wicon').forEach(function (c) { put(c, 'w', c.dataset.k); });
    root.querySelectorAll('canvas.uicon').forEach(function (c) { put(c, 'u', c.dataset.u); });
    root.querySelectorAll('canvas.gicon').forEach(function (c) { put(c, 'g', c.dataset.g + '|' + c.dataset.c); });
  };
})();
