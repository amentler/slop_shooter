/* Hangar: Schiffe ansehen, vergleichen, kaufen und wechseln. Ersetzt die Ansicht aus views.js; deren unterer Teil (Werte,
   Fähigkeit, Attribute des aktiven Schiffs) erscheint unverändert im Reiter „Ausbau". Antippen einer Kachel zeigt ein Schiff
   nur an, gekauft und gewechselt wird mit dem Knopf unten. Die Klassen halten die Kachelreihe kurz: Platz für 20 Schiffe. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, esc = H.esc, btn = H.btn, old = UI.views.hangar;
  /* Klassen nach Preis (bis einschließlich) */
  const CLASSES = [['Einstieg', 30000], ['Mittel', 200000], ['Ober', 350000], ['Endspiel', Infinity]];
  let tab = 'schiffe', look = null, seen = '';   // look = angesehenes Schiff; seen = aktives Schiff beim letzten Zeichnen

  const classOf = UI.shipClass = function (id) { return CLASSES.findIndex(function (k) { return SP.SHIPS[id].price <= k[1]; }); };
  function shipsOf(n) { return Object.keys(SP.SHIPS).filter(function (id) { return classOf(id) === n; }).sort(function (a, b) { return SP.SHIPS[a].price - SP.SHIPS[b].price; }); }
  function sorted() { return CLASSES.reduce(function (l, k, n) { return l.concat(shipsOf(n)); }, []); }
  function lockText(id) { const u = SP.SHIPS[id].unlock; return 'ab Mission ' + (u + 1); }

  /* Kennwerte im Vergleich: Grundwerte ohne Ausbau, damit sich Schiffe fair vergleichen lassen. max = volle Balkenlänge */
  const ROWS = [
    ['Hülle', function (d) { return d.hull; }, 0, 200], ['Schild', function (d) { return d.shield; }, 0, 200],
    ['Tempo', function (d) { return d.speed; }, 0, 420], ['Wendigkeit', function (d) { return d.agile || 1; }, 2, 1.5],
    ['Schaden', function (d) { return d.dmg; }, 2, 2.4], ['Feuerrate', function (d) { return d.rate; }, 2, 1.4],
    ['Kritisch %', function (d) { return d.crit * 100; }, 0, 25], ['Kühlung', function (d) { return d.cool; }, 0, 30]
  ];
  function rows(id, cur) {
    const a = SP.SHIPS[id], b = SP.SHIPS[cur];
    return ROWS.map(function (r) {
      const v = r[1](a), w = r[1](b), k = Math.min(100, v / r[3] * 100), m = Math.min(100, w / r[3] * 100), diff = v - w, up = diff > 1e-9, down = diff < -1e-9;
      return '<div class="hg-stat"><span class="n">' + ({ 'Hülle': UI.zeichen.svg('hull'), 'Schild': UI.zeichen.svg('shield') }[r[0]] || '') + r[0] + '</span><b>' + String(+v.toFixed(r[2])).replace('.', ',') + '</b>' +
        '<span class="d ' + (up ? 'up' : down ? 'down' : '') + '">' + (id === cur ? '' : up || down ? (up ? '+' : '−') + String(+Math.abs(diff).toFixed(r[2])).replace('.', ',') : '=') + '</span>' +
        '<span class="bar"><i style="width:' + k.toFixed(1) + '%"></i>' + (id === cur ? '' : '<u style="left:' + m.toFixed(1) + '%"></u>') + '</span></div>';
    }).join('');
  }
  /* Waffenplätze in Worten: „2× vorn, 1× hinten" */
  function guns(d) {
    const n = {}, W = { bug: 'vorn', fluegel: 'Flügel', heck: 'hinten', seite: 'seitlich', turm: 'Drehturm' };
    d.mounts.forEach(function (m) { const w = W[m.art] || 'vorn'; n[w] = (n[w] || 0) + 1; });
    return Object.keys(n).map(function (w) { return n[w] + '× ' + w; }).join(', ') + (d.xCopilot ? ', Platz für Co-Pilot' : '');
  }
  function fits(d) {
    return SP.EQ_KINDS.filter(function (k) { return d[SP.EQ_SLOT[k]] > 0; }).map(function (k) {
      return '<span class="hg-fit">' + (d[SP.EQ_SLOT[k]] > 1 ? d[SP.EQ_SLOT[k]] + '× ' : '') + SP.GEAR_KINDS[k].kurz + '</span>';
    }).join('');
  }
  function buyBar(id) {
    const s = SP.save, d = SP.SHIPS[id];
    if (id === s.ship) return btn('nav', 'werkstatt', 'Aktives Schiff · zum Dock', 'hg-go');
    if (SP.has(s.ships, id)) return btn('selectShip', id, 'Mit ' + d.name + ' fliegen', 'pri hg-go');
    if (SP.shipLock(id) > 0) return '<button class="btn hg-go" disabled>Kaufbar ' + lockText(id) + ' · ' + H.cr(d.price) + '</button>';
    const a = SP.startStufen(id), l = Object.keys(a).map(function (k) { return a[k]; }).filter(function (n) { return n > 0; }), von = Math.min.apply(null, l), bis = Math.max.apply(null, l);
    const start = l.length ? '<p class="hg-start">startet mit Stufe ' + (von === bis ? '' : von + ' bis ') + bis + ' deiner Upgrades</p>' : '';
    return start + btn('buyShip', id, s.credits < d.price ? H.cr(d.price) + ' · es fehlen ' + H.cr(d.price - s.credits) : 'Kaufen für ' + H.cr(d.price), 'pri hg-go', s.credits < d.price);
  }
  function ships() {
    const s = SP.save, cur = s.ship, id = look, d = SP.SHIPS[id], n = classOf(id), own = SP.has(s.ships, id), lock = SP.shipLock(id);
    return '<div class="hg-classes" role="tablist">' + CLASSES.map(function (k, i) {
      const l = shipsOf(i), have = l.filter(function (x) { return SP.has(s.ships, x); }).length;
      return l.length ? '<button role="tab" class="hg-class' + (i === n ? ' on' : '') + '" aria-selected="' + (i === n) + '" data-act="hgClass" data-arg="' + i + '">' + k[0] + ' <small>' + have + '/' + l.length + '</small></button>' : '';
    }).join('') + '</div>' +
    '<div class="hg-tiles">' + shipsOf(n).map(function (x) {
      const q = SP.SHIPS[x], mine = SP.has(s.ships, x), shut = SP.shipLock(x) > 0;
      return '<button class="hg-tile' + (x === id ? ' on' : '') + (shut ? ' shut' : '') + '" style="--tint:' + esc(q.color) + '" data-act="hgLook" data-arg="' + esc(x) + '" aria-pressed="' + (x === id) + '">' +
        '<canvas class="hg-cv" data-ship="' + esc(x) + '" data-s="1.45" width="132" height="112"></canvas><b' + (q.name.length > 9 ? ' class="long"' : '') + '>' + q.name + '</b>' +
        '<small class="' + (x === cur ? 'ok' : '') + '">' + (x === cur ? 'aktiv' : mine ? 'im Besitz' : shut ? 'Mission ' + (q.unlock + 1) : H.cr(q.price)) + '</small></button>';
    }).join('') + '</div>' +
    '<div class="hg-card" style="--tint:' + esc(d.color) + '">' +
      '<div class="hg-stage"><canvas class="hg-cv hg-big" data-ship="' + esc(id) + '" data-s="4.2" width="720" height="440"></canvas>' +
        '<button class="hg-nav l" data-act="hgStep" data-arg="-1" aria-label="Voriges Schiff">‹</button><button class="hg-nav r" data-act="hgStep" data-arg="1" aria-label="Nächstes Schiff">›</button>' +
        '<h3>' + d.name + (id === cur ? ' <small class="ok">aktiv</small>' : own ? ' <small class="ok">im Besitz</small>' : lock ? ' <small class="warn">' + lockText(id) + '</small>' : '') + '</h3></div>' +
      '<p class="hg-role">' + d.role + (d.satz ? ': ' + d.satz : '') + '</p>' + (d.plus ? '<p class="dim">' + d.plus + '</p>' : '') +
      '<p class="hg-guns"><b>' + H.plural(d.slots, 'Waffe', 'Waffen') + '</b> ' + guns(d) + '</p>' +
      '<div class="hg-stats">' + rows(id, cur) + '</div>' +
      '<p class="dim hg-vs">' + (id === cur ? 'Grundwerte ohne Ausbau' : 'Grundwerte, Unterschied zur ' + SP.SHIPS[cur].name + ' (Strich im Balken)') + '</p>' +
      '<div class="hg-fits">' + (fits(d) || '') + '</div>' +
      '<p class="hg-skill">' + (d.skill ? '<b>' + d.skill.name + '</b> <span class="dim">alle ' + d.skill.cd + ' s</span><br>' + d.skill.desc : '<b>Keine Fähigkeit</b><br>Dafür alle Waffenplätze für Superwaffen.') + '</p>' +
    '</div>' +
    '<div class="hg-bar">' + buyBar(id) + '</div>';
  }

  UI.views.hangar = function () {
    const html = old(), cur = SP.save.ship;
    if (!look || !SP.has(SP.SHIPS, look) || seen !== cur) look = cur;   // nach Kauf, Wechsel oder neuem Spielstand wieder das aktive Schiff
    seen = cur;
    const pane = function (id, body) { return '<section class="hg-pane ' + id + (tab === id ? ' on' : '') + '"' + (tab === id ? '' : ' hidden') + '>' + body + '</section>'; };
    return '<div class="hg"><div class="hg-tabs" role="tablist">' + [['schiffe', 'Schiffe'], ['ausbau', 'Ausbau · ' + SP.SHIPS[cur].name]].map(function (t) {
      return '<button role="tab" class="hg-tab' + (tab === t[0] ? ' on' : '') + '" aria-selected="' + (tab === t[0]) + '" data-act="hgTab" data-arg="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>' + pane('schiffe', ships()) + pane('ausbau', html.slice(html.indexOf('<div class="card">'))) + '</div>';   // ohne die Schiffskarten aus views.js
  };
  UI.views.hangar.after = function (root) {
    root.querySelectorAll('canvas.hg-cv').forEach(function (c) {
      const x = c.getContext('2d'), k = 2;   // doppelte Auflösung für scharfe Kanten
      x.clearRect(0, 0, c.width, c.height); x.save(); x.scale(k, k);
      if (c.closest('.shut')) x.globalAlpha = 0.6;
      SP.drawShip(x, c.dataset.ship, c.width / 2 / k, c.height / 2 / k + 1, +c.dataset.s, 0.03);
      x.restore();
    });
  };

  Object.assign(UI.actions, {
    hgTab: function (t) { tab = t === 'ausbau' ? t : 'schiffe'; UI.render(); H.$('panel-body').scrollTop = 0; },
    hgLook: function (id) { if (SP.has(SP.SHIPS, id)) { look = id; tab = 'schiffe'; UI.render(); } },
    hgClass: function (n) { const l = shipsOf(+n), own = l.filter(function (id) { return id === SP.save.ship; }); if (l.length) { look = own[0] || l[0]; UI.render(); } },
    hgStep: function (by) { const l = sorted(); look = l[(l.indexOf(look) + (+by) + l.length) % l.length]; UI.render(); }
  });
  /* Wischen über das große Bild blättert */
  let x0 = null;
  document.addEventListener('touchstart', function (e) { x0 = e.target.closest && e.target.closest('.hg-stage') ? e.touches[0].clientX : null; }, { passive: true });
  document.addEventListener('touchend', function (e) {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (Math.abs(dx) > 50) UI.run(UI.actions.hgStep, dx < 0 ? 1 : -1);
  });

  /* Kauf mit Rückfrage, wenn er mehr als die Hälfte der Credits kostet: Schiffe lassen sich nicht zurückgeben. */
  const buy = UI.actions.buyShip;
  UI.actions.buyShip = function (id, el) {
    if (el && el.classList.contains('hg-go') && !el.dataset.sure && SP.SHIPS[id].price > SP.save.credits / 2) {
      el.dataset.sure = '1'; el.innerHTML = 'Wirklich kaufen? ' + H.cr(SP.SHIPS[id].price); return;
    }
    buy(id, el);
  };
})();
