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
    $('testpanel').innerHTML = '<div class="tp-head"><h3>Testgelände</h3>' + btn('testPanel', '', 'Schließen', 'tp-close') + btn('quit', '', 'Beenden') + '</div>' +
      '<p class="dim">Bis zu ' + SP.MAX_SLOTS + ' Waffen antippen. Sie verteilen sich der Reihe nach auf die Waffenplätze des Schiffs (Hauptfassung zuerst) und feuern von dort; mehr Waffen als Plätze teilen sich einen Platz. Nichts wird gespeichert, Gegner sind harmlos.</p>' +
      '<div class="card weapon">' + ws.map(function (w) {
        return '<p style="color:' + esc(w.color) + '"><b>' + w.name + '</b></p><p class="dim">' + H.weaponLine(w.key, st, /^Co: /.test(w.name), w.mf) + '</p>';
      }).join('') + '<p class="dim"><b>Gesamt-DPS ' + num(dps) + '</b> · ' + H.heatText(ws, st) + '</p>' +
      (mods.length ? btn('testClear', '', 'Alle ablegen') : '') + '</div>' +
      '<h4>Waffenstufe</h4><div class="chips">' + lv + '</div>' +
      Object.keys(SP.WUP).map(function (u) {
        let ch = '';
        for (let i = 0; i <= SP.WUP_MAX; i++) ch += '<button class="chip num' + (G.testUp(u) === i ? ' on' : '') + '" style="--tint:' + esc(SP.WUP[u].color) + '" data-act="testUp" data-arg="' + esc(u) + '|' + i + '">' + i + '</button>';
        return '<h4>' + SP.WUP[u].name + 's je Waffe: ' + G.testUp(u) + '</h4><div class="chips">' + ch + '</div>';
      }).join('') +
      '<h4>Co-Pilot</h4><div class="chips"><button class="chip' + (G.testCo() ? ' on' : '') + '" data-act="testCo"' + (mods.length < 2 ? ' disabled' : '') + '>Zuletzt gewählte Waffe zielt selbst</button></div>' +
      group('Basiswaffen', function (d) { return !d.from; }) +
      group('Fusion', function (d) { return d.from && d.from.length === 2; }) +
      group('Dreifach-Fusion', function (d) { return d.from && d.from.length === 3; }) +
      group('Eigene Funde (vier Zutaten)', function (d) { return d.from && d.from.length === 4; }) +
      '<h4>Drops auslösen</h4><div class="chips">' + Object.keys(SP.PICKUPS).map(function (k) {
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
