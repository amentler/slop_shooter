/* Selbsttest: Suchdrohnen als fünfter Baustein (js/model/catalog.js). Waffen aus fünf Bausteinen entstehen erst beim ersten Zugriff,
   müssen sich sonst aber überall wie die übrigen verhalten. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, M = SP.MODULES, fo = SP.fusionOf, F5 = SP.fuenfer(), B = SP.BASE_ORDER, act = SP.act, FROST = 'kanone_laser_blase_eis', Q = 'kanone_laser_blase_drohne_eis';
    const four = SP.weaponIds().filter(function (id) { return M[id].from && M[id].from.length === 4; }), shot = function (id) { return ['bullet', 'orb'].indexOf(M[id].m.form || 'bullet') >= 0; }, hat = function (id, b) { return M[id].from.indexOf(b) >= 0; };
    SP.resetSave();
    const ohne = SP.weaponIds().filter(function (id) { return !M[id].einzel && M[id].art !== 'roh' && shot(id) && !(M[id].from || []).concat(id).some(function (b) { return b === 'drohne'; }) && !fo(id, 'drohne'); });
    ok('F jede Waffe mit Geschossen nimmt Suchdrohnen, auch die Frost-Photonenbombe' + (ohne.length ? ': ' + ohne.slice(0, 5).join(', ') : ''), !ohne.length && fo(FROST, 'drohne') === Q && fo('drohne', FROST) === Q);
    const weg = [];
    F5.forEach(function (id) {
      const s = M[id].from;
      s.forEach(function (b) { const x = four.filter(function (a) { return s.every(function (c) { return c === b || hat(a, c); }) && !hat(a, b); })[0]; if (x && (fo(x, b) !== id || fo(b, x) !== id)) weg.push(x + '+' + b); });
      if (!SP.fusionRoutes(id).length || !SP.fusionRoutes(id).every(function (r) { return fo(r[0], r[1]) === id && fo(r[1], r[0]) === id; })) weg.push(id);
    });
    ok('F Reihenfolge egal: der fünfte Baustein darf auch ein anderer sein' + (weg.length ? ': ' + weg.slice(0, 4).join(', ') : ''), F5.length > 150 && !weg.length);
    ok('F ohne Suchdrohnen bleibt es bei vier, Feuer gegen Eis bleibt aus', F5.every(function (id) { return hat(id, 'drohne') && M[id].from.length === 5 && !(hat(id, 'flamme') && hat(id, 'eis')); }) &&
      four.every(function (id) { return hat(id, 'drohne') || B.every(function (b) { const r = fo(id, b); return !r || M[r].from.length < 5 || b === 'drohne'; }); }));
    const lost = [], mild = [];
    /* Steckt eine Signaturwaffe darin, darf der Fünfer so stark sein wie sie (nie schwächer als eine Zutat) */
    const sig = function (id) { return Math.max.apply(null, [0].concat(Object.keys(SP.SIGNATUR).map(function (b) { return SP.SIGNATUR[b].key.split(':')[0]; }).filter(function (z) { return M[z].from.length < 5 && M[z].from.every(function (b) { return hat(id, b); }); }).map(function (z) { return SP.buildWeapon(z + ':1').dps; }))); };
    F5.forEach(function (id) {
      SP.partsOf(id).forEach(function (z) { if (SP.traitLost(z, id).length) lost.push(z + ' in ' + id); });
      const q = four.filter(function (a) { return !hat(a, 'drohne') && M[a].from.every(function (b) { return hat(id, b); }); })[0], a = SP.buildWeapon(q + ':1'), b = SP.buildWeapon(id + ':1');
      if (!b.homing || b.form !== a.form || b.charge !== a.charge || b.dps < a.dps * 0.7 || b.dps > 1.25 * Math.max(a.dps, sig(id))) mild.push(id + ' ' + (b.dps / a.dps).toFixed(2));
    });
    ok('F keine Eigenschaft geht verloren' + (lost.length ? ': ' + lost.slice(0, 3).join(', ') : ''), !lost.length);
    ok('F sie suchen ihr Ziel und bleiben in Art und Stärke nah an der Waffe ohne Suche' + (mild.length ? ': ' + mild.slice(0, 4).join(', ') : ''), !mild.length);
    const names = {}, dop = SP.weaponIds().filter(function (id) { const n = M[id].name.replace(/\u00AD/g, ''); if (names[n]) return true; names[n] = 1; return false; });
    const tw = SP.twins(SP.weaponIds(), 1).filter(function (p) { return F5.indexOf(p[0]) >= 0 || F5.indexOf(p[1]) >= 0; });
    ok('F eigene Namen, keine Zwillinge', !dop.length && !tw.length && M[Q].name.indexOf('Such-') === 0);
    ok('F erst bei Bedarf gebaut: nicht in der Aufzählung, aber auffindbar', Object.keys(M).every(function (id) { return !M[id].from || M[id].einzel || M[id].from.length < 5; }) && SP.has(M, Q) && !!SP.parseKey(Q + ':3') && SP.weaponIds().indexOf(Q) >= 0);
    /* bauen, Buch, Zutat, Lager, Speichern, Zerlegen */
    SP.save.inv = {}; SP.save.inv[FROST + ':2'] = 1; SP.save.inv['drohne:2'] = 1;
    const r = act.craft(FROST + ':2', 'drohne:2'), inBuch = SP.knows(Q) && SP.isFind(Q) && SP.knownFinds().indexOf(Q) >= 0 && SP.recipeList().indexOf(Q) < 0, zutat = SP.parts().indexOf(Q) >= 0, lager = SP.ui.lager.keys().join() === Q + ':2';
    SP.importSave(SP.exportSave()); const da = SP.save.inv[Q + ':2'] === 1 && SP.knows(Q), auf = SP.breakdown(Q + ':2').unfuse;
    ok('F Werkbank, Rezeptbuch, Lager, Spielstand und Zerlegen kennen sie', r.ok && r.key === Q + ':2' && inBuch && zutat && lager && da && auf && fo(auf[0].split(':')[0], auf[1].split(':')[0]) === Q && SP.quote({ make: Q + ':1' }).why !== 'none');
    /* im Flug: trifft ein Ziel, das weit neben der Flugbahn steht */
    SP.save.ship = 'vanguard'; SP.game.setTestMods([Q]); SP.game.testLvl(1); SP.game.start('test'); const D = SP.game.dev(), S = D.S; S.enemies.length = 0; S.spT = 1e9;
    const e = D.spawnEnemy('panzer', S.p.x + 110, S.p.y - 330); e.hp = e.maxhp = 1e6; e.def = Object.assign({}, e.def, { speed: 0, ai: '', fire: null }); for (let i = 0; i < 300; i++) { S.p.heat = 0; D.update(1 / 60); }
    ok('F im Flug lenkt die Such-Frost-Photonenbombe auf ein Ziel neben der Bahn', e.hp < e.maxhp && !(e.coldT <= 0 && !e.haltT)); SP.game.stop(); SP.game.setTestMods([]);
    SP.resetSave();
  });
})();
