/* Schießstand in der Werkstatt: das Probefenster in den Blättern (kurzer Probeschuss beim Auswählen) und die große Ansicht
   zum Ausprobieren jeder Waffe. Gerechnet und gezeichnet wird in js/game/range.js mit der Spiellogik des Flugs; der
   Spielstand ändert sich hier nur über die Hauptknöpfe (Einbauen, Kaufen, Bauen), nie durch das Schießen.
     H.peek(k)             HTML des Probefensters zur Waffe k (tippen öffnet den Schießstand), bei losen Bausteinen ihr Zeichen
     UI.range.scan(root)   nach dem Zeichnen: füllt die Fenster und startet den Probeschuss des obersten
     UI.range.show(k)      Schießstand mit der Waffe k, ohne k mit der ganzen Bewaffnung des Schiffs
     UI.range.close()      beendet alles (auch bei jedem Seitenwechsel) */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h, A = UI.actions, X = SP.range, esc = H.esc, $ = H.$;
  const Z = UI.range = {};
  const SHOT = 1.7;                 // Dauer des Probeschusses in s
  const VIEW = 170;                 // so viele Spieleinheiten zeigt das Probefenster in der Breite
  let played = '', req = 0, box = null, cur = null, dragAt = null;

  function plain(id) { return SP.MODULES[id].name.replace(/\u00ad/g, ''); }

  /* ---------- Probefenster ---------- */
  H.peek = function (k) {
    if (!SP.waffe(k)) return '<span class="peek teil"><canvas class="wicon" data-k="' + esc(k) + '" width="96" height="96"></canvas></span>';   // loser Baustein: schießt nicht
    return '<button class="peek" data-act="tryOut" data-arg="' + esc(k) + '" aria-label="' + esc(plain(SP.parseKey(k).id) + ' – try on the firing range') + '"><canvas data-peek="' + esc(k) + '"></canvas><i>Test</i></button>';
  };
  function calm() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }
  function start(cv, fire) {
    const r = cv.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height);
    if (w < 20 || h < 20) return false;
    const big = !!cv.closest('.gross');   // Ergebnis: große Bühne, längerer Schuss
    if (!X.open({ canvas: cv, w: w, h: h, zoom: big ? Math.max(h / 270, w / 400) : w / VIEW, grow: big ? 1.5 : 1.25, weapon: cv.dataset.peek, target: 'probe', auto: big ? SHOT * 1.5 : SHOT, quality: big ? 1 : 0, foot: big ? 34 : 16 })) return false;
    if (fire) X.run(); else X.close();
    return true;
  }
  /* Nur das oberste Fenster schießt, und nur, wenn es neu ist; die übrigen zeigen ein ruhiges Bild. Gestartet wird im
     nächsten Bild: mehrmaliges Zeichnen hintereinander löst nur einen Schuss aus. */
  Z.scan = function () {
    cancelAnimationFrame(req);
    req = requestAnimationFrame(function () {
      req = 0;
      if (box || UI.halle.busy() || $('scr-panel').dataset.view !== 'werkstatt' || !$('scr-panel').classList.contains('on')) return;
      const l = document.querySelectorAll('#panel-body canvas[data-peek]');
      if (!l.length) { played = ''; return; }
      const cv = document.querySelector('.fit canvas[data-peek]') || l[l.length - 1], id = cv.dataset.peek + (cv.closest('.fit') ? '|fit' : '');
      if (cv.dataset.on) return;
      const fire = id !== played && !calm();
      if (start(cv, fire)) { played = id; cv.dataset.on = '1'; }
    });
  };

  /* Verschmelzen beginnt: kein Probeschuss darunter, danach feuert das Ergebnis neu */
  Z.quiet = function () { cancelAnimationFrame(req); req = 0; if (!box) X.close(); played = ''; document.querySelectorAll('canvas[data-peek]').forEach(function (c) { delete c.dataset.on; }); };

  /* ---------- Schießstand ---------- */
  const ICON = {
    ziel: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="7"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/></svg>',
    schwarm: '<svg viewBox="0 0 24 24"><path d="M12 9l-3-5h6zM5 19l-3-5h6zM19 19l-3-5h6zM12 21l-3-5h6z"/></svg>',
    panzer: '<svg viewBox="0 0 24 24"><path d="M12 2l8 4v8l-8 8-8-8V6zM8 9h8M9 13h6"/></svg>',
    schild: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 2.5l8.2 4.7v9.6L12 21.5l-8.2-4.7V7.2z"/></svg>'
  };
  const SAY = { ziel: 'One enemy', schwarm: 'Swarm', panzer: 'Tank', schild: 'Shielded tank' };
  /* Alles, was man ausprobieren darf: die ganze Bewaffnung, eigene Waffen (je Art die höchste Stufe), entdeckte Rezepte und
     Kerne, die der Händler führt. Unentdeckte Fusionen fehlen – sie verraten nichts. */
  function offers() {
    const own = {}, out = [];
    Object.keys(SP.save.inv).forEach(function (k) { const p = SP.parseKey(k); if (SP.istWaffe(p.id) && (!own[p.id] || SP.parseKey(own[p.id]).lvl < p.lvl)) own[p.id] = k; });
    Object.keys(own).forEach(function (id) { out.push({ k: own[id], own: true }); });
    Object.keys(SP.save.recipes).reverse().forEach(function (id) { if (!own[id] && SP.recipeOf(id) && SP.knows(id)) out.push({ k: id + ':1', make: true }); });
    Object.keys(SP.MODULES).forEach(function (id) { const d = SP.MODULES[id]; if (!own[id] && !d.from && d.kern && d.unlock <= SP.completedCount()) out.push({ k: id + ':1', buy: true }); });
    return out;
  }
  function find(k) { return Z.list.filter(function (o) { return o.k === k; })[0]; }
  function mainBtn() {
    if (!cur) return H.btn('rangeClose', '', 'Done', 'pri');
    const o = find(cur) || { k: cur, own: SP.invCount(cur) > 0 }, id = SP.parseKey(cur).id;
    if (o.own) return SP.freeCount(cur) > 0 ? H.btn('rangeFit', cur, 'Install', 'pri') : H.btn('rangeClose', '', 'Done', 'pri');
    if (o.buy) { const price = SP.unitPrice(id, 1); return H.btn('rangeBuy', id, price === null ? 'Sold out' : 'Buy ' + H.cr(price), 'pri', price === null || SP.save.credits < price); }
    if (!SP.knows(id)) return SP.offer().indexOf(id) < 0 ? H.btn('rangeClose', '', 'Done', 'pri') : H.btn('rangeRecipe', id, 'Buy recipe ' + H.cr(SP.RECIPE_PRICE), 'pri', SP.save.credits < SP.RECIPE_PRICE);
    const q = SP.quote({ make: cur });
    return H.btn('rangeMake', cur, 'Build ' + (q.price ? H.cr(q.price) : q.ok ? '· from storage' : ''), 'pri', !q.ok);
  }
  function rail() {
    return '<button class="rg-t' + (cur ? '' : ' on') + '" style="--tint:' + esc(SP.SHIPS[SP.save.ship].color) + '" data-act="rangePick" data-arg="" aria-label="Full loadout"><canvas class="shipicon" data-ship="' + esc(SP.save.ship) + '" width="96" height="96"></canvas></button>' +
      Z.list.map(function (o) {
        const p = SP.parseKey(o.k), d = SP.MODULES[p.id];
        return '<button class="rg-t' + (o.k === cur ? ' on' : '') + (o.own ? '' : ' fremd') + '" style="--tint:' + esc(d.color) + '" data-act="rangePick" data-arg="' + esc(o.k) + '" aria-label="' + esc(plain(p.id) + (o.own ? '' : ', not owned yet')) + '"><canvas class="wicon" data-k="' + esc(o.k) + '" width="96" height="96"></canvas>' + (o.own ? '' : '<i>◈</i>') + '</button>';
      }).join('');
  }
  function guns() {
    const S = X.state();
    $('rg-guns').innerHTML = S.weapons.map(function (w, i) {
      return S.weapons.length < 2 && !w.charge ? '' : '<button class="rg-g' + (w.charge ? ' charge' : '') + ' on" style="--tint:' + esc(w.color) + '" data-act="rangeFire" data-arg="' + i + '" aria-label="' + esc(w.name + (w.charge ? ' – trigger' : ' – toggle')) + '"><canvas class="wicon" data-k="' + esc(w.key) + '" width="96" height="96"></canvas></button>';
    }).join('');
    UI.lager.icons($('rg-guns'));
  }
  function label() {
    const p = cur && SP.parseKey(cur);
    $('rg-name').innerHTML = cur ? H.shy(SP.MODULES[p.id].name) + (p.lvl > 1 || p.v ? ' <span class="lv">Level ' + H.stufe(p) + '</span>' : '') : SP.SHIPS[SP.save.ship].name;
    $('rg-bars').innerHTML = cur ? H.bars(cur) : '';
    $('rg-act').innerHTML = mainBtn();
    box.querySelectorAll('.rg-t').forEach(function (el) { el.classList.toggle('on', el.dataset.arg === (cur || '')); });
  }
  function tick(S) {
    const l = $('rg-guns').children, h = $('rg-heat');
    let n = 0;
    S.weapons.forEach(function (w) {
      if (S.weapons.length < 2 && !w.charge) return;
      const el = l[n++]; if (!el) return;
      if (w.charge) { el.style.setProperty('--k', Math.max(0, Math.min(1, 1 - w.fireT * w.rate)).toFixed(2)); el.classList.toggle('ready', !!w.ready && !S.p.overheat); }
    });
    h.style.width = S.p.heat.toFixed(0) + '%'; h.parentNode.classList.toggle('over', S.p.overheat);
  }
  function go() {
    const cv = $('rg-cv'), r = cv.parentNode.getBoundingClientRect(), old = X.info(), w = Math.round(r.width), h = Math.round(r.height);
    if (w < 40 || h < 40) return false;
    if (!X.open({ canvas: cv, w: w, h: h, zoom: Math.max(h / 520, w / 380), grow: 2, weapon: cur, target: (old && old.target) || 'ziel', quality: 1, foot: 84 })) return false;
    guns(); X.onTick(tick); X.run();
    return true;
  }
  Z.show = function (k) {
    if (SP.game.S || UI.view() !== 'werkstatt') return false;
    Z.close();
    cur = k && SP.parseKey(k) ? k : null; Z.list = offers();
    if (cur && !find(cur)) Z.list.unshift({ k: cur, own: SP.invCount(cur) > 0 });   // kleinere Stufe oder ein Rezept aus dem Angebot
    box = document.createElement('section');
    box.id = 'range'; box.className = 'rg'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', 'Firing range');
    box.innerHTML = '<div class="rg-stage"><canvas id="rg-cv"></canvas><div class="rg-top"><b id="rg-name"></b><div id="rg-bars"></div></div><button class="x" data-act="rangeClose" aria-label="Close">✕</button>' +
      '<div class="rg-ziel">' + X.TARGETS.map(function (t, i) { return '<button class="' + (i ? '' : 'on') + '" data-act="rangeTarget" data-arg="' + t + '" aria-label="' + SAY[t] + '">' + ICON[t] + '</button>'; }).join('') + '</div>' +
      '<div class="rg-heat"><i id="rg-heat"></i></div><div id="rg-guns"></div></div><div class="rg-rail">' + rail() + '</div><div class="rg-act b-act" id="rg-act"></div>';
    $('scr-panel').appendChild(box);
    label(); UI.lager.icons(box); UI.shipIcons(box);
    const on = box.querySelector('.rg-t.on'); if (on && on.scrollIntoView) on.scrollIntoView({ inline: 'center', block: 'nearest' });
    const st = box.querySelector('.rg-stage');
    st.addEventListener('pointerdown', function (e) { if (!e.target.closest('button')) { dragAt = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { st.setPointerCapture(e.pointerId); } catch (err) { /* egal */ } } });
    st.addEventListener('pointermove', function (e) { if (dragAt && dragAt.id === e.pointerId) { X.drag(e.clientX - dragAt.x, e.clientY - dragAt.y); dragAt.x = e.clientX; dragAt.y = e.clientY; } });
    ['pointerup', 'pointercancel'].forEach(function (n) { st.addEventListener(n, function (e) { if (dragAt && dragAt.id === e.pointerId) dragAt = null; }); });
    if (!go()) requestAnimationFrame(function () { if (box && !X.active()) go(); });
    return true;
  };
  Z.close = function () {
    cancelAnimationFrame(req); req = 0; dragAt = null;
    X.close();
    if (box) { box.remove(); box = null; }
  };
  Z.open = function () { return !!box; };
  window.addEventListener('resize', function () { if (box) go(); });
  document.addEventListener('keydown', function (e) { if (box && e.code === 'Escape') UI.run(A.rangeClose); });

  /* Jeder Seitenwechsel und jeder Missionsstart beendet Probeschuss und Schießstand. */
  const begin = SP.game.start;
  SP.game.start = function () { Z.close(); return begin.apply(this, arguments); };
  const show = UI.show;
  UI.show = function (v) { Z.close(); played = ''; show(v); };

  Object.assign(A, {
    tryOut: function (k) { Z.show(k); },
    rangeOpen: function () { Z.show(null); },
    rangeClose: function () { Z.close(); UI.render(); },
    rangePick: function (k) { if (!box) return; cur = k || null; X.setWeapon(cur); if (!X.active()) go(); guns(); label(); },
    rangeTarget: function (t, el) { X.setTarget(t); [].forEach.call(el.parentNode.children, function (b) { b.classList.toggle('on', b === el); }); },
    rangeFire: function (i, el) { X.press(+i); const w = X.state() && X.state().weapons[+i]; if (w && !w.charge) el.classList.toggle('on', w.on); },
    /* Hauptknöpfe: danach geht es im Dock weiter */
    rangeFit: function (k) { Z.close(); A.equipW(k); if (UI.fit.state()) return; UI.render(); },
    rangeBuy: function (id) { if (H.bought(SP.act.buyWeapon(id))) { Z.list = offers(); cur = find(id + ':1') ? id + ':1' : cur; box.querySelector('.rg-rail').innerHTML = rail(); UI.lager.icons(box); UI.shipIcons(box); label(); } },
    rangeRecipe: function (id) { Z.close(); A.buyRecipe(id); },
    rangeMake: function (k) { Z.close(); UI.bench.make(k); }
  });
})();
