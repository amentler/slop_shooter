/* Werkstatt: Inhalt der Reiter Lager und Händler → Kaufen (Kacheln) und die Bilder darauf. Auswahl und Aufteilung hält
   workshop.js (UI.ws); Werkbank, Rezepte und Verkauf stehen in bench.js. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, D = UI.dock;
  const cr = H.cr, esc = H.esc, tname = H.tname;
  const R = UI.lager = {};

  /* Waffen im Lager in Anzeigereihenfolge: Neues zuerst (Gefundenes, Gekauftes, Gebautes, noch nicht angesehen), dann nach Art und Stufe. */
  R.keys = function () {
    const order = Object.keys(SP.MODULES);
    return Object.keys(SP.save.inv).map(function (k) { return { k: k, p: SP.parseKey(k), neu: SP.newRank(k) }; }).sort(function (a, b) {
      return (a.neu < 0 ? 99 : a.neu) - (b.neu < 0 ? 99 : b.neu) || order.indexOf(a.p.id) - order.indexOf(b.p.id) || b.p.lvl - a.p.lvl || (b.p.rate + b.p.crit) - (a.p.rate + a.p.crit);
    }).map(function (x) { return x.k; });
  };
  R.neu = function (k) { return SP.newRank(k) >= 0 ? '<span class="t-neu">Neu</span>' : ''; };
  /* Was die Waffe k mit der ersten Zutat a ergäbe – nur, was der Spieler schon weiß: nächste Stufe und bekannte Rezepte.
     Unbekanntes und Ungültiges bleibt ohne Hinweis (keine Tipps). */
  R.hint = function (a, k) {
    const c = SP.combine(a, k);
    return !c.ok || !(c.kind === 'level' || c.known) ? '' : c.kind === 'level' ? '→ Stufe ' + c.lvl : '= ' + H.shy(SP.MODULES[c.id].name);
  };
  /* Lager: ein Raster aus Waffen und Upgrades. Läuft das Kombinieren, tragen die Kacheln unten den Hinweis. */
  R.html = function () {
    const s = SP.save, sel = UI.ws.sel(), selSlot = UI.ws.selSlot(), comb = UI.ws.comb(), keys = R.keys();
    return (comb ? '' : H.rawWarn()) + '<div class="inv" data-drop="inv">' +
      keys.map(function (k) {
        const p = SP.parseKey(k), d = SP.MODULES[p.id], n = s.inv[k], free = SP.freeCount(k), only = comb && comb.k === k && n < 2, hint = comb ? only ? 'liegt auf' : R.hint(comb.k, k) : '';
        return '<button class="tile' + (sel === 'w|' + k && selSlot < 0 ? ' sel' : '') + (free < n ? ' eq' : '') + (comb ? ' shop' + (only ? ' none' : hint ? ' mh' : '') : '') + '" style="--tint:' + esc(d.color) + '" data-act="selW" data-arg="' + esc(k) + '" data-drag="w|' + esc(k) + '" data-drop="w|' + esc(k) + '" title="' + esc(d.name) + '">' +
          '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas><span class="t-lv">' + p.lvl + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') +
          '<span class="t-up">' + D.upBadge(p) + '</span>' + (free < n ? '<span class="t-eq" title="ausgerüstet">●</span>' : '') + R.neu(k) + H.artTag(p.id) + tname(d.name) + (comb ? '<span class="t-price b-hint">' + hint + '</span>' : '') + '</button>';
      }).join('') +
      Object.keys(SP.WUP).map(function (u) {
        const d = SP.WUP[u], n = s.ups[u];
        return '<button class="tile up' + (sel === 'u|' + u ? ' sel' : '') + (n ? '' : ' none') + '" style="--tint:' + esc(d.color) + '" data-act="selU" data-arg="' + esc(u) + '"' + (n ? ' data-drag="u|' + esc(u) + '"' : '') + ' title="' + esc(d.name) + '">' +
          '<canvas class="uicon" data-u="' + esc(u) + '" width="96" height="96"></canvas><span class="t-n">×' + n + '</span><span class="t-name">' + d.short + '</span></button>';
      }).join('') + '</div>' +
      '<p class="dim small hint">Ziehen oder antippen: Waffe auf <b>Fassung</b> = einbauen · auf <b>gleiche Waffe</b> = nächste Stufe · auf <b>andere Waffe</b> = kombinieren wie an der Werkbank · <b>Upgrade</b> auf Waffe = einbauen. Waffe antippen: einbauen, kombinieren, Stufe und Upgrades kaufen.' +
      ' Am Touchscreen zum Ziehen kurz gedrückt halten.</p>';
  };
  /* Händler: Basiswaffen kaufen */
  R.shop = function () {
    const s = SP.save, done = SP.completedCount();
    return '<div class="inv">' +
      Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from; }).map(function (id) {
        const d = SP.MODULES[id], locked = d.unlock > done, price = SP.unitPrice(id, 1);
        return '<button class="tile shop' + (locked || price === null ? ' none' : '') + '" style="--tint:' + esc(d.color) + '" data-act="buyW" data-arg="' + esc(id) + '"' + (locked || price === null || s.credits < price ? ' disabled' : '') + ' title="' + esc(d.desc) + '">' +
          '<canvas class="wicon" data-k="' + esc(id) + ':1" width="96" height="96"></canvas>' + H.artTag(id) + tname(d.name) + '<span class="t-price">' + (locked ? 'ab Mission ' + (d.unlock + 1) : price === null ? 'ausverkauft' : cr(price)) + '</span></button>';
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
