/* Seitenleiste des Testgeländes: alle Waffen frei kombinierbar, nichts wird gespeichert. */
(function () {
  'use strict';
  const SP = window.SP, UI = SP.ui, H = UI.h;
  const $ = H.$, btn = H.btn, num = H.num, esc = H.esc;

  function renderTest() {
    const G = SP.game, mods = G.getTestMods(), lvl = G.testLvl(), st = G.stats() || SP.shipStats(SP.save.ship), ws = G.weapons();
    let dps = 0, lv = '';
    ws.forEach(function (w) { dps += w.dps; });
    for (let i = 1; i <= SP.WEAPON_MAX_LVL; i++) lv += '<button class="chip num' + (i === lvl ? ' on' : '') + '" data-act="testLvl" data-arg="' + i + '">' + i + '</button>';
    const group = function (title, test) {
      return '<h4>' + title + '</h4><div class="chips">' + Object.keys(SP.MODULES).filter(function (id) { return test(SP.MODULES[id]); }).map(function (id) {
        const d = SP.MODULES[id];
        return '<button class="chip' + (mods.indexOf(id) >= 0 ? ' on' : '') + '" style="--tint:' + esc(d.color) + '" data-act="testMod" data-arg="' + esc(id) + '" title="' + esc(d.desc) + '">' + d.name + '</button>';
      }).join('') + '</div>';
    };
    $('testpanel').innerHTML = '<div class="tp-head"><h3>Proving Ground</h3>' + btn('testPanel', '', 'Close', 'tp-close') + btn('quit', '', 'Exit') + '</div>' +
      '<p class="dim">Tap up to ' + SP.MAX_SLOTS + ' weapons. They are spread in order across the ship\'s weapon slots (main mount first) and fire from there; if there are more weapons than slots, they share. Nothing is saved, enemies are harmless.</p>' +
      '<div class="card weapon">' + ws.map(function (w) {
        return '<p style="color:' + esc(w.color) + '"><b>' + w.name + '</b></p><p class="dim">' + H.weaponLine(w.key, st, /^Co: /.test(w.name), w.mf) + '</p>';
      }).join('') + '<p class="dim"><b>Total DPS ' + num(dps) + '</b> · ' + H.heatText(ws, st) + '</p>' +
      (mods.length ? btn('testClear', '', 'Remove all') : '') + '</div>' +
      '<h4>Weapon level</h4><div class="chips">' + lv + '</div>' +
      Object.keys(SP.WUP).map(function (u) {
        let ch = '';
        for (let i = 0; i <= SP.WUP_MAX; i++) ch += '<button class="chip num' + (G.testUp(u) === i ? ' on' : '') + '" style="--tint:' + esc(SP.WUP[u].color) + '" data-act="testUp" data-arg="' + esc(u) + '|' + i + '">' + i + '</button>';
        return '<h4>' + SP.WUP[u].name + 's per weapon: ' + G.testUp(u) + '</h4><div class="chips">' + ch + '</div>';
      }).join('') +
      '<h4>Co-pilot</h4><div class="chips"><button class="chip' + (G.testCo() ? ' on' : '') + '" data-act="testCo"' + (mods.length < 2 ? ' disabled' : '') + '>Last weapon picked aims itself</button></div>' +
      group('Cores', function (d) { return d.kern && !d.from; }) +
      group('Core and element', function (d) { return !d.einzel && d.from && !d.zusatz.length; }) +
      group('One shaper', function (d) { return !d.einzel && d.zusatz && d.zusatz.length === 1; }) +
      group('Two shapers', function (d) { return !d.einzel && d.zusatz && d.zusatz.length === 2; }) +
      group('Boss weapons', function (d) { return d.einzel; }) +
      '<h4>Trigger drops</h4><div class="chips">' + Object.keys(SP.PICKUPS).map(function (k) {
        const d = SP.PICKUPS[k];
        return '<button class="chip" style="--tint:' + esc(d.color) + '" data-act="testGrant" data-arg="' + esc(k) + '">' + d.sym + ' · ' + d.name + '</button>';
      }).join('') + '</div>' + UI.testExtra();
  }
  UI.onWeapons = function () { if (document.body.classList.contains('testing')) renderTest(); };

  /* ---------- Aktionen ---------- */
  Object.assign(UI.actions, {
    testMod: function (id) {
      const m = SP.game.getTestMods().slice(), i = m.indexOf(id);
      if (i >= 0) m.splice(i, 1);
      else { if (m.length >= SP.MAX_SLOTS) m.shift(); m.push(id); }
      SP.game.setTestMods(m); renderTest();
    },
    testClear: function () { SP.game.setTestMods([]); renderTest(); },
    testLvl: function (l) { SP.game.testLvl(+l); renderTest(); },
    testCo: function () { SP.game.testCo(!SP.game.testCo()); renderTest(); },
    testGrant: function (type) { SP.game.grant(type); },
    testUp: function (arg) { const p = arg.split('|'); SP.game.testUp(p[0], +p[1]); renderTest(); },
    testPanel: function () { // nur auf schmalen Bildschirmen: Liste als Überlagerung, Spiel pausiert solange
      const open = $('testpanel').classList.toggle('open');
      SP.game.setPaused(open); $('overlay').className = ''; $('overlay').innerHTML = '';
    },
  });
})();
