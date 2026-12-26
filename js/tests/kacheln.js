/* Selbsttest der Kacheln (?selftest=1, Aufbau: css/kacheln.css): jede Waffe und jedes Gerät in Lager, Händler, Rezepten,
   Werkbank und Verkauf bei 360, 390 und 412 px Breite, dabei der ungünstigste Fall mit allen Zeichen zugleich. Kein Zeichen
   deckt ein anderes, das Bild oder den Namen, kein Text ragt hinaus. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const UI = SP.ui, s = SP.save, keep = SP.exportSave(), ids = Object.keys(SP.MODULES);
    UI.show('werkstatt');
    s.inv = {}; ids.forEach(function (id, i) { s.inv[i % 2 ? id + ':10:3:3' : id + ':1'] = i % 3 ? 12 : 1; });
    s.recipes = {}; ids.filter(function (id) { return SP.recipeOf(id); }).forEach(function (id) { s.recipes[id] = 1; });
    s.gear = {}; Object.keys(SP.ITEMS).forEach(function (id) { s.gear[SP.gearKey(id, SP.EQ_MAX_LVL)] = 12; });
    s.ups = { rate: 12, crit: 12 }; s.credits = 1e6;
    s.slots = s.slots.map(function () { return null; }); UI.bench.set(null, null);
    const shop = function (v) { UI.bench.shop(v); return UI.bench.shopHtml('narrow', UI.lager.shop, UI.gear.shop); };
    const VIEWS = { Lager: ['p-lager', UI.lager.html], Geräte: ['p-lager', UI.gear.lager], Kaufen: ['p-haendler', function () { return shop('waffen'); }], Gerätekauf: ['p-haendler', function () { return shop('geraete'); }],
      Rezepte: ['p-haendler', function () { return shop('meine'); }], Werkbank: ['p-haendler', function () { return shop('bank'); }], Verkauf: ['p-haendler', function () { return shop('verkauf'); }],
      Hinweise: ['p-haendler', function () { UI.bench.set('blase:1', null); const h = shop('bank'); UI.bench.set(null, null); return h; }] };
    const SIGNS = '.t-lv,.t-n,.t-up i,.t-art,.t-eig .eig,.t-neu,.t-eq,.t-da';
    const hit = function (a, b) { return a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5; };
    const lines = function (el) { const r = document.createRange(); r.selectNodeContents(el); return [].slice.call(r.getClientRects()).filter(function (q) { return q.width > 1; }); };
    const box = document.createElement('div'); box.className = 'dock narrow'; document.getElementById('panel-body').appendChild(box);
    const bad = [], cols = []; let n = 0, high = 0;
    [360, 390, 412].forEach(function (w) {
      Object.keys(VIEWS).forEach(function (v) {
        box.style.cssText = 'position:fixed;left:0;top:0;width:' + w + 'px;height:800px;' + (w === 360 ? 'letter-spacing:.02em' : '');   // Reserve für breitere Schriften anderer Geräte
        box.innerHTML = '<div class="dock-pane on ' + VIEWS[v][0] + '">' + VIEWS[v][1]() + '</div>';
        const tiles = [].slice.call(box.querySelectorAll('.tile')).filter(function (x) { return x.getClientRects().length; });
        const all = v !== 'Rezepte' && v !== 'Kaufen' && v !== 'Gerätekauf';
        tiles.forEach(function (x) { if (!x.querySelector('.t-neu')) x.insertAdjacentHTML('beforeend', '<span class="t-neu">Neu</span>'); if (all && !x.querySelector('.t-eq')) x.insertAdjacentHTML('beforeend', '<span class="t-eq">●</span>'); });
        if (tiles.length) cols.push(tiles.filter(function (x) { return Math.abs(x.getBoundingClientRect().top - tiles[0].getBoundingClientRect().top) < 2; }).length === Math.min(4, tiles.length));
        tiles.forEach(function (x) {
          const T = x.getBoundingClientRect(), sg = [].slice.call(x.querySelectorAll(SIGNS)).filter(function (e) { return e.getClientRects().length; }).map(function (e) { return { n: e.className || e.tagName, r: e.getBoundingClientRect() }; });
          const c = x.querySelector('canvas').getBoundingClientRect(), cx = c.left + c.width / 2, cy = c.top + c.height / 2, R = c.width / 2 * 0.86, why = [];
          let text = [], k = 0; n++; high += T.height > 81 ? 1 : 0;
          x.querySelectorAll('.t-name,.t-price').forEach(function (e) { if (!e.getClientRects().length) return; const l = lines(e); l.forEach(function (r) { text.push({ n: 'Text' + k, r: { left: r.left, right: r.right, top: r.top + 3, bottom: r.bottom - 1.5 } });   // Schrifthöhe statt Zeilenkasten
            if (r.left < T.left - 0.5 || r.right > T.right + 0.5 || r.bottom > T.bottom + 1) why.push('Text ragt hinaus (' + Math.round(r.width) + ')'); }); k++; });
          if (!text.length) why.push('kein Text');
          if (T.width < 44 || T.height < 44) why.push('zu klein');
          sg.forEach(function (a, i) {
            for (let j = i + 1; j < sg.length; j++) if (hit(a.r, sg[j].r)) why.push(a.n + ' auf ' + sg[j].n);
            text.forEach(function (b) { if (hit(a.r, b.r)) why.push(a.n + ' auf ' + b.n); });
            const dx = Math.max(a.r.left - cx, 0, cx - a.r.right), dy = Math.max(a.r.top - cy, 0, cy - a.r.bottom);
            if (Math.sqrt(dx * dx + dy * dy) < R - 0.5) why.push(a.n + ' auf dem Bild');
          });
          text.forEach(function (a, i) { if (a.r.top + 2 < cy + R) why.push(a.n + ' auf dem Bild'); for (let j = i + 1; j < text.length; j++) if (text[j].n !== a.n && hit({ left: a.r.left, right: a.r.right, top: a.r.top + 1, bottom: a.r.bottom - 1 }, text[j].r)) why.push('Name auf Preis'); });
          if (why.length) bad.push(w + ' ' + v + ' ' + (x.dataset.arg || '') + ': ' + why.filter(function (y, i) { return why.indexOf(y) === i; }).join(', '));
        });
      });
    });
    box.remove();
    if (bad.length) console.log('Kacheln: ' + bad.length + ' von ' + n + ' – ' + bad.slice(0, 25).join(' | '));
    t.ok('K Kacheln bei 360, 390 und 412 px: kein Zeichen deckt ein anderes, kein Text ist abgeschnitten (' + bad.length + ' Fehler)', n > 1000 && !bad.length);
    t.ok('K Kacheln: vier je Zeile in jedem Raster', cols.length > 20 && cols.every(Boolean));
    UI.bench.shop('waffen'); SP.importSave(keep); UI.ws.select(null); UI.show('menu');
  });
})();
