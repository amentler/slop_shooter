/* Werkstatt: Inhalt der Reiter Lager und Händler → Kaufen (Kacheln) und die Bilder darauf. Auswahl und Aufteilung hält
   workshop.js (UI.ws); Werkbank, Rezepte und Verkauf stehen in bench.js. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, D = UI.dock;
  const cr = H.cr, esc = H.esc, tname = H.tname;
  const R = UI.lager = {};

  /* Waffen im Lager in Anzeigereihenfolge: Neues zuerst (Gefundenes, Gekauftes, Gebautes, noch nicht angesehen), dann nach Art und Stufe. */
  R.keys = function () {
    const order = {}; SP.weaponIds().forEach(function (id, i) { order[id] = i; });
    return Object.keys(SP.save.inv).map(function (k) { return { k: k, p: SP.parseKey(k), neu: SP.newRank(k) }; }).sort(function (a, b) {
      return (a.neu < 0 ? 99 : a.neu) - (b.neu < 0 ? 99 : b.neu) || order[a.p.id] - order[b.p.id] || b.p.lvl - a.p.lvl || b.p.v - a.p.v || (b.p.rate + b.p.crit) - (a.p.rate + a.p.crit);
    }).map(function (x) { return x.k; });
  };
  R.neu = function (k) { return SP.newRank(k) >= 0 ? '<span class="t-neu">Neu</span>' : ''; };
  /* Was die Waffe k mit der ersten Zutat a ergäbe – nur, was der Spieler schon weiß: nächste Stufe und bekannte Rezepte.
     Unbekanntes und Ungültiges bleibt ohne Hinweis (keine Tipps). */
  R.hint = function (a, k) {
    const c = SP.combine(a, k);
    return !c.ok || !(c.kind === 'level' || c.known) ? '' : c.kind === 'level' ? '→ Stufe ' + c.lvl : '= ' + H.shy(SP.MODULES[c.id].name);
  };
  function up(u) {
    const d = SP.WUP[u], n = SP.save.ups[u], sel = UI.ws.sel();
    return '<button class="tile up' + (sel === 'u|' + u ? ' sel' : '') + (n ? '' : ' none weg') + '" style="--tint:' + esc(d.color) + '" data-act="selU" data-arg="' + esc(u) + '"' + (n ? ' data-drag="u|' + esc(u) + '"' : '') + ' title="' + esc(d.name) + '">' +
      '<canvas class="uicon" data-u="' + esc(u) + '" width="96" height="96"></canvas><span class="t-n">×' + n + '</span><span class="t-name">' + d.short + '</span></button>';
  }
  /* Lager: ein Raster aus Waffen und Upgrades. Läuft das Kombinieren, tragen die Kacheln unten den Hinweis. */
  R.html = function () {
    const s = SP.save, comb = UI.ws.comb(), keys = R.keys().filter(function (k) { return SP.freeCount(k) > 0; });   // was im aktuellen Schiff steckt, ist am Schiff zu sehen
    return (comb ? '' : H.rawWarn()) + UI.raster.html('lager', '', keys.map(function (k) { return 'w|' + k; }).concat(Object.keys(SP.WUP).map(function (u) { return 'u|' + u; })), function (x) {
        const k = x.slice(2); if (x.charAt(0) === 'u') return up(k);
        const sel = UI.ws.sel(), selSlot = UI.ws.selSlot();   // erst hier: die Kachel entsteht oft lange nach dem Zeichnen der Ansicht
        const p = SP.parseKey(k), d = SP.MODULES[p.id], n = SP.freeCount(k), fremd = SP.spareCount(k) < n ? SP.otherShips(k).join(', ') : '', only = comb && comb.k === k && s.inv[k] < 2, hint = comb ? only ? 'liegt auf' : R.hint(comb.k, k) : '';
        return '<button class="tile' + (sel === 'w|' + k && selSlot < 0 ? ' sel' : '') + (fremd ? ' eq' : '') + (comb ? ' shop' + (only ? ' none mh' : hint ? ' mh' : '') : '') + '" style="--tint:' + esc(d.color) + ';--l:' + p.lvl + '" data-act="selW" data-arg="' + esc(k) + '" data-drag="w|' + esc(k) + '" data-drop="w|' + esc(k) + '" title="' + esc(d.name) + (fremd ? ' – auch eingebaut in ' + esc(fremd) : '') + '">' +
          '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas><span class="t-lv' + (p.lvl > 1 || p.v ? '' : ' eins') + '">' + H.stufe(p) + '</span>' + (n > 1 ? '<span class="t-n">×' + n + '</span>' : '') +
          '<span class="t-up">' + D.upBadge(p) + '</span>' + (fremd ? '<span class="t-eq">●</span>' : '') + R.neu(k) + H.traitTag(k) + tname(d.name) + (comb ? '<span class="t-price b-hint">' + hint + '</span>' : '') + '</button>';
      }, ' data-drop="inv"') +
      (!keys.length ? comb ? '' : leer() : keys.length < 4 ? '<p class="dim small hint">Waffe antippen und ausprobieren.</p>' : '');
  };
  /* ---------- Nichts frei im Lager: Vorschläge statt Leere ----------
     Bis zu vier Kacheln: Basiswaffen des Händlers für freie Plätze (Bezahlbares, noch nie Besessenes und Träger zuerst), danach die
     nächste Stufe eingebauter Waffen; ist beides knapp, noch nie Besessenes, das ins Schiff passt. Darunter der Einstieg in die Werkbank, auch wenn der Händler geschlossen hat. */
  function angebote() {
    if (!SP.shopOpen()) return [];
    const s = SP.save, done = SP.completedCount(), M = SP.MODULES;
    const alle = Object.keys(M).filter(function (id) { return !M[id].from && M[id].unlock <= done && SP.unitPrice(id, 1) !== null; }).map(function (id) {
      const p = SP.unitPrice(id, 1); return { id: id, p: p, rang: (p > s.credits ? 4 : 0) + (s.had && s.had[id] ? 2 : 0) + (M[id].art === 'traeger' ? 0 : 1) };
    }).sort(function (a, b) { return a.rang - b.rang || b.p - a.p; }), neu = alle.filter(function (x) { return SP.fitDefault(x.id + ':1') >= 0; });
    const besser = SP.fitPlaces('blase:1').filter(function (f) { return f.k; }).map(function (f) { return { slot: f.slot, k: f.k, q: SP.quote({ raise: f.k, slot: f.slot }) }; }).filter(function (x) { return x.q.key && (x.q.ok || x.q.why === 'credits'); });
    const l = neu.slice(0, besser.length && neu.length > 3 ? 3 : 4).concat(besser).slice(0, 4);
    return l.length > 1 ? l : l.concat(alle.filter(function (x) { return neu.indexOf(x) < 0 && !(s.had && s.had[x.id]) && SP.fitPlaces(x.id + ':1').some(function (f) { return !f.why; }); }).slice(0, 3));
  }
  /* Eine noch nicht versuchte Kombination aus vorhandenen Zutaten. Ob sie geht, bleibt offen; sie wechselt erst, wenn etwas
     Neues probiert ist. Bei sehr vielen Zutaten genügen die ersten 30 (im Lager zuerst). */
  function unversucht() {
    const own = {}, s = SP.save; Object.keys(s.inv).forEach(function (k) { own[SP.parseKey(k).id] = 1; });
    const l = SP.parts().sort(function (a, b) { return (own[b] || 0) - (own[a] || 0); }).slice(0, 30), paare = [];
    l.forEach(function (a, i) { l.slice(i + 1).forEach(function (b) { paare.push([a, b]); }); });
    const von = (Object.keys(s.tried || {}).length + SP.knownRecipes().length) * 7;
    for (let i = 0; i < paare.length; i++) { const p = paare[(von + i) % paare.length]; if (!SP.pairState(p[0], p[1])) return p; }
    return null;
  }
  function bild(k) { return '<canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas>'; }
  function leer() {
    const l = angebote(), p = unversucht(), sel = UI.ws.sel(), n = function (id) { return esc(SP.MODULES[id].name.replace(/\u00ad/g, '')); };
    return '<p class="dim small hint">Lager leer – alles ist eingebaut.' + (l.length ? !l[0].id ? ' Zum Ausbauen:' : SP.fitDefault(l[0].id + ':1') >= 0 ? ' Neu für freie Plätze:' : ' Neu beim Händler:' : '') + '</p>' +
      (l.length ? '<div class="inv vorschlag">' + l.map(function (x) {
        const k = x.id ? x.id + ':1' : x.k, w = SP.parseKey(k), d = SP.MODULES[w.id];
        return '<button class="tile shop' + (sel === 'n|' + x.id ? ' sel' : '') + ((x.id ? x.p : x.q.price) > SP.save.credits ? ' teuer' : '') + '" style="--tint:' + esc(d.color) + '" ' + (x.id ? 'data-act="selN" data-arg="' + x.id + '" data-sel="n|' + x.id + '"' : 'data-act="vorSlot" data-arg="' + x.slot + '"') + ' title="' + n(w.id) + (x.id ? '' : ' auf Stufe ' + (w.lvl + 1) + ' ausbauen') + '">' +
          bild(k) + (x.id ? H.artTag(x.id) : '<span class="t-lv">▲' + (w.lvl + 1) + '</span>') + tname(d.name) + '<span class="t-price">' + (x.id ? cr(x.p) : x.q.price ? cr(x.q.price) : 'aus dem Lager') + '</span></button>';
      }).join('') + '</div>' : '') +
      '<button class="forsch" data-act="forsch" data-arg="' + (p ? p.join('|') : '') + '">' + (p ? '<span class="f-paar">' + bild(p[0] + ':1') + '<i>+</i>' + bild(p[1] + ':1') + '</span>' : '') +
      '<span class="grow"><b>Neue Waffe erforschen</b><small>' + (p ? n(p[0]) + ' + ' + n(p[1]) + ': Was entsteht?' : 'Zutaten in der Werkbank kombinieren') + '</small></span><i class="f-pf">▸</i></button>';
  }
  /* Blatt eines Vorschlags „n|<Waffe>": ansehen, kaufen und gleich einbauen */
  R.detail = function (id, open) {
    const d = SP.MODULES[id], k = id + ':1', p = SP.unitPrice(id, 1), at = SP.fitDefault(k), aus = p === null || p > SP.save.credits;
    return open(d.color, ' waffe') + '<div class="w-top">' + H.peek(k) + '<div class="grow"><h3>' + H.shy(d.name) + '</h3>' + H.bars(k) + H.traitList(k) + '</div></div>' + H.folgeZeile({ slot: at, k: k }) +
      '<div class="btns top">' + H.btn('kaufN', id, p === null ? 'Ausverkauft' : (at >= 0 ? 'Kaufen und einbauen ' : 'Kaufen ') + cr(p), 'pri', aus) + '</div><p class="dim d-only">' + d.desc + '</p>' + UI.sheet.foot(false) + '</div>';
  };
  Object.assign(UI.actions, {
    selN: function (id) { UI.ws.pick(UI.ws.sel() === 'n|' + id ? null : 'n|' + id); },
    vorSlot: function (i) { UI.ws.pickSlot(+i); UI.render(); },
    kaufN: function (id) { if (!H.bought(SP.act.buyWeapon(id))) return; if (SP.fitDefault(id + ':1') >= 0) UI.fit.install(id + ':1', SP.fitDefault(id + ':1')); else UI.ws.pick(null); UI.render(); },
    forsch: function (p) { const l = p ? p.split('|') : [null, null]; UI.wsTab('werkbank'); UI.bench.set(null, null); UI.bench.set(l[0], l[1]); UI.render(); }
  });
  /* Händler: Basiswaffen kaufen */
  R.shop = function () {
    const s = SP.save, done = SP.completedCount();
    return '<div class="inv">' +
      Object.keys(SP.MODULES).filter(function (id) { return !SP.MODULES[id].from; }).map(function (id) {
        const d = SP.MODULES[id], locked = d.unlock > done, price = SP.unitPrice(id, 1), out = locked || price === null;
        return '<button class="tile shop' + (out ? ' none' : s.credits < price ? ' teuer' : '') + (UI.bench.state().base === id ? ' sel' : '') + '" style="--tint:' + esc(d.color) + '" data-act="pickBase" data-arg="' + esc(id) + '"' + (locked ? ' disabled' : '') + ' title="' + esc(d.desc) + '">' +
          '<canvas class="wicon" data-k="' + esc(id) + ':1" width="96" height="96"></canvas>' + H.artTag(id) + tname(d.name) + '<span class="t-price">' + (locked ? 'ab ' + H.wann(d.unlock + 1) : price === null ? 'ausverkauft' : cr(price)) + '</span></button>';
      }).join('') + '</div>';
  };

  /* Icons: je Waffenschlüssel bzw. Upgrade und Größe einmal auf eine unsichtbare Leinwand gezeichnet, von dort kopiert. weich = für
     Kacheln: der Bildrand ist schon ausgeblendet (eine Maske je Kachel macht das Rollen zäh). Der Vorrat ist begrenzt, das Älteste geht. */
  const ICONS = new Map(), MEIST = 420;
  /* Ohne Grafikspeicher: sonst wird jede Kachel eine eigene Ebene des Browsers, und Rollen und Tippen werden mit jeder zäher. */
  const RUHIG = { willReadFrequently: true };
  function icon(kind, what, size, weich) {
    if (kind === 'w') what = what.split(':').slice(0, 5).join(':');   // die Veredelung ändert das Bild nicht
    const id = kind + '|' + what + '|' + size + (weich ? '|w' : ''); let c = ICONS.get(id);
    if (c) return c;
    c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', RUHIG), m = size / 2;
    if (kind === 'g') UI.gear.draw(x, what.split('|')[0], size, what.split('|')[1]);
    else (kind === 'w' ? SP.drawWeaponIcon : SP.drawUpIcon)(x, what, size);
    if (weich) {
      const g = x.createRadialGradient(m, m, 0, m, m, m); g.addColorStop(0.78, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)');
      x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; x.fillStyle = g; x.fillRect(0, 0, size, size);
    }
    if (ICONS.size >= MEIST) ICONS.delete(ICONS.keys().next().value);
    ICONS.set(id, c); return c;
  }
  const ART = [['wicon', 'w', function (d) { return d.k; }], ['uicon', 'u', function (d) { return d.u; }], ['gicon', 'g', function (d) { return d.g + '|' + d.c; }]];
  /* Ein Bild, das schon richtig auf der Leinwand steht, wird nicht noch einmal gezeichnet. root = Element oder Liste von Elementen */
  R.icons = function (root) {
    (root.querySelectorAll ? [root] : root).forEach(function (r) { ART.forEach(function (a) {
      r.querySelectorAll('canvas.' + a[0]).forEach(function (c) {
        const id = a[1] + '|' + a[2](c.dataset) + '|' + c.width, w = !!c.closest('.tile'), da = id + (w ? '|w' : ''); if (c._bild === da) return;
        const b = icon(a[1], a[2](c.dataset), c.width, w), x = c.getContext('2d', RUHIG); if (c._bild) x.clearRect(0, 0, c.width, c.height);
        x.drawImage(b, 0, 0); c._bild = da;
      });
    }); });
  };
  /* Gezeichnete Bilder der alten Kachel in die neue umhängen */
  R.uebernimm = function (alt, neu) {
    const l = alt.querySelectorAll('canvas');
    neu.querySelectorAll('canvas').forEach(function (c, i) { const a = l[i]; if (a && a._bild && a.className === c.className && a.dataset.k === c.dataset.k && a.dataset.u === c.dataset.u && a.dataset.g === c.dataset.g && a.dataset.c === c.dataset.c) c.replaceWith(a); });
  };
})();
