/* Selbsttest der Waffen (?selftest=1, aufgerufen aus main.js): Startwaffe und Umwandlung alter Spielstände.
   t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, act = SP.act, CO = SP.CO_SLOT, M = SP.MODULES, B = SP.WEAPON_BASE;
    const n = function (k) { return SP.invCount(k); }, load = function (o) { return SP.importSave(JSON.stringify(o)); };
    const bases = SP.BASE_ORDER;

    /* ---------- Startwaffe ---------- */
    SP.resetSave();
    const w0 = SP.buildWeapon('blase:1');
    ok('B neuer Spielstand: Energieblase in der Hauptfassung, keine Pistole im Katalog, beim Händler oder als Drop', SP.START_WEAPON === 'blase' && Object.keys(SP.save.inv).join() === 'blase:1' && SP.save.slots[0] === 'blase:1' &&
      !SP.has(M, 'pistole') && act.buyWeapon('pistole').ok === false && M.blase.unlock === 0 && M.blase.price === 500);
    ok('B Energieblase hat Trefferprofil und Hitze der früheren Pistole', near(w0.dmg, B.dmg * 3.7) && near(w0.rate, B.rate * 0.37) && Math.abs(w0.heat - 1.7 * 2.7 * 1.11) < 0.02 && w0.explode > 0);
    ok('B die Startwaffe lässt sich mit jeder anderen Basiswaffe fusionieren', bases.filter(function (b) { return b !== 'blase'; }).every(function (b) {
      const c = SP.combine('blase:1', b + ':1'); return c.ok && c.kind === 'fusion' && SP.combine(b + ':1', 'blase:1').id === c.id;
    }));
    /* alte Pistolen: alle Stufen, mit Upgrades, im Lager, im aktiven Schiff, in geparkten Schiffen und beim Co-Piloten */
    const bad = [], ups = [[0, 0], [3, 0], [0, 2], [10, 10]];
    for (let l = 1; l <= SP.WEAPON_MAX_LVL; l++) ups.forEach(function (u) {
      const p = SP.key('pistole', l, u[0], u[1]), b = SP.key('blase', l, u[0], u[1]), inv = {};
      inv[p] = 3; inv[b] = 2; inv['laser:1'] = 1;
      const o = { v: 4, eco: 1, refunded: 1, credits: 9, ship: 'corsair', inv: inv, slots: [p, b, null, 'laser:1', null, p],
        ships: { corsair: { eq: { copilot: 1 } }, vanguard: { slots: [null, p, null, null, null, null] }, aegis: { eq: { copilot: 1 }, slots: [p, null, p, null, b, p] } } };
      const right = function () {
        const s = SP.save;
        return s.inv[b] === 5 && s.inv['laser:1'] === 1 && Object.keys(s.inv).length === 2 && s.slots.join() === [b, b, '', 'laser:1', '', b].join() &&
          s.ships.vanguard.slots.join() === ['', b, '', '', '', ''].join() && s.ships.aegis.slots.join() === [b, '', b, '', b, b].join();
      };
      if (!load(o) || !right()) { bad.push(p); return; }
      const one = SP.exportSave(); SP.importSave(one);
      if (SP.exportSave() !== one || !right()) bad.push(p + ' zweites Laden');
    });
    ok('B alte Pistolen werden Energieblasen gleicher Stufe samt Upgrades, in Lager, allen Schiffen und Kanzel' + (bad.length ? ': ' + bad.slice(0, 4).join(' | ') : ''), !bad.length);
    /* v3 unter dem früheren Schlüssel, v2 und v1 (Waffen als modules) */
    const LS = SP.META.saveKey, LO = SP.META.oldSaveKeys[0]; let old = false;
    try {
      const keep = [localStorage.getItem(LS), localStorage.getItem(LO)];
      try {
        localStorage.removeItem(LS); localStorage.setItem(LO, JSON.stringify({ v: 3, eco: 1, credits: 5, ships: { vanguard: {}, corsair: {} }, inv: { 'pistole:4:2:1': 2 }, slots: ['pistole:4:2:1', 'pistole:4:2:1'] })); SP.load();
        const good = function () { return n('blase:4:2:1') === 2 && SP.save.slots.slice(0, 2).join() === 'blase:4:2:1,blase:4:2:1' && SP.save.ships.corsair.slots[0] === 'blase:4:2:1'; };
        old = good(); localStorage.setItem(LS, JSON.stringify(SP.save)); SP.load(); old = old && good() && Object.keys(SP.save.inv).length === 1;
      } finally { [LS, LO].forEach(function (k, i) { if (keep[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, keep[i]); }); }
    } catch (e) { old = false; }
    const v2 = load({ v: 2, modules: { pistole: 2, blase: 1, laser: 3 }, slots: ['pistole', 'laser', 'blase'] }) && n('blase:2') === 1 && n('blase:1') === 1 && n('laser:3') === 1 && SP.save.slots.slice(0, 3).join() === 'blase:2,laser:3,blase:1';
    ok('B v3 unter dem früheren Schlüssel (auch zweimal geladen) und v2 mit Waffenliste', old && v2);
    let safe = true;
    try {
      const st = SP.shipStats('vanguard');
      safe = SP.buildWeapon('pistole:3').id === 'blase' && SP.loadout(['pistole:2'], st)[0].key === 'blase:2' && SP.loadout([], st)[0].id === 'blase' && SP.combine('pistole:1', 'streu:1').id === 'schrot' && SP.sellValue('pistole:1') > 0 &&
        SP.quote({ make: 'pistole:1' }).key === 'blase:1' && !SP.equip('pistole:9') && SP.game.sys.armOf('pistole:2').w.id === 'blase' && SP.gegnerDrop('pistole:1', 1).id === 'blase' && act.sell('pistole:7').ok === false;
    } catch (e) { safe = false; }
    ok('B ein alter Verweis auf die Pistole stürzt nirgends ab', safe);

    /* ---------- Fusionen aus vier Basiswaffen ---------- */
    const all = Object.keys(M), four = all.filter(function (id) { return M[id].from && M[id].from.length === 4; }), fo = SP.fusionOf, Q = 'streu_blase_flamme_drohne';
    const w4 = SP.buildWeapon(Q + ':1'), w3 = SP.buildWeapon('blase_flamme_drohne:1');
    ok('B Such-Explosivgeschosse + Streulauf = zielsuchende Raketen im Fächer', fo('blase_flamme_drohne', 'streu') === Q && w4.homing && w4.explode > 0 && w4.burn > 0 && w4.count === 3 && w4.arc > 0.2 && w4.dps > w3.dps * 1.4 && w4.dps > SP.buildWeapon('blase:1').dps && w4.dps < w3.dps * 2.2);
    ok('B dieselbe Waffe auf jedem Weg: aus jedem Dreier und dem Rest, aus zwei Zweiern', fo('streubomben', 'drohne') === Q && fo('streu_flamme_drohne', 'blase') === Q && fo('streu_blase_drohne', 'flamme') === Q && fo('explosiv', 'streu_drohne') === Q && fo('schrot', 'flamme_drohne') === Q && fo('feuersturm', 'blase_drohne') === Q);
    const wrong = [];
    four.forEach(function (id) {
      const f = M[id].from, r = SP.fusionRoutes(id);
      const parts = function (x) { return M[x].from || [x]; };
      if (r.length < 4 || !r.every(function (p) { return fo(p[0], p[1]) === id && fo(p[1], p[0]) === id && parts(p[0]).concat(parts(p[1])).sort().join() === f.slice().sort().join(); })) wrong.push(id);
    });
    ok('B ' + four.length + ' Vierer: jeder Weg führt zur selben Waffe, jede Zutat gibt es' + (wrong.length ? ': ' + wrong.slice(0, 5).join(', ') : ''), four.length > 100 && !wrong.length);
    ok('B Verbot: Feuer ohne Träger lässt sich nicht zu einem Vierer formen', !SP.has(M, 'gewehr_streu_flamme_welle') && !SP.combine('drachenfaecher:1', 'welle:1').ok && !SP.combine('feuersturm:1', 'gewehr_drohne:1').ok && !fo(Q, 'welle'));
    const seen = {}, twins = [];
    all.forEach(function (id) { const k = JSON.stringify(Object.keys(M[id].m).sort().map(function (x) { const v = M[id].m[x]; return x + (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v); }).concat(SP.buildWeapon(id + ':1').aimR || 0, !!M[id].rainbow)); if (seen[k]) twins.push(seen[k] + '=' + id); seen[k] = id; });
    ok('B keine zwei der ' + all.length + ' Waffen haben dasselbe Profil' + (twins.length ? ': ' + twins.join(', ') : ''), !twins.length);
    /* Fund: bauen, zerlegen, Spielstand, Händler */
    SP.resetSave(); SP.save.inv = { 'blase_flamme_drohne:2': 1, 'streu:2': 1, 'blase:1': 1 }; SP.save.recipes = {};
    const known0 = SP.knownRecipes().length, total = SP.recipeList().length, c4 = act.craft('blase_flamme_drohne:2', 'streu:2');
    ok('B Vierer bauen: entdeckt, getrennt gezählt, nie im Angebot', c4.ok && c4.fresh && c4.key === Q + ':2' && SP.knows(Q) && SP.knownFinds().join() === Q && SP.knownRecipes().length === known0 && total < 130 && SP.recipeList().indexOf(Q) < 0 && SP.offer().every(function (id) { return !SP.isFind(id); }));
    SP.importSave(SP.exportSave()); SP.save.credits = 90000; SP.save.completed = { 0: 1 };
    const q4 = SP.quote({ make: Q + ':1' }), b4 = act.build({ make: Q + ':1' });
    ok('B entdeckter Vierer übersteht das Laden und steht dauerhaft beim Händler', n(Q + ':2') === 1 && SP.knows(Q) && q4.ok && q4.price > 0 && b4.ok && n(Q + ':1') === 1);
    const u4 = act.unfuse(Q + ':2'), left = Object.keys(SP.save.inv).map(function (k) { return SP.parseKey(k).id; });
    ok('B Zerlegen eines Vierers gibt gültige Zutaten zurück', u4.ok && !n(Q + ':2') && SP.fusionRoutes(Q).some(function (r) { return left.indexOf(r[0]) >= 0 && left.indexOf(r[1]) >= 0; }));
    /* Flug: jede Waffe aus vier Basiswaffen feuert, auf Stufe 1 und 9; die Salve bleibt klein */
    const crash = [], G = SP.game; let most = 0;
    SP.save.ship = 'vanguard';
    four.forEach(function (id) { [1, 9].forEach(function (l) {
      try {
        G.setTestMods([id]); G.testLvl(l); G.start('test');
        const D = G.dev(), S = D.S; let fired = false, prev = 0;
        const e = G.sys.spawnEnemy('drone', S.p.x, S.p.y - 120); e.hp = e.maxhp = 1e7;
        S.weapons[0].fireT = Math.min(S.weapons[0].fireT, 0.05);
        for (let i = 0; i < 24; i++) {
          if (S.weapons[0].ready) S.weapons[0].trig = true;
          D.update(1 / 60); if (S.pb.length || S.beams.length) fired = true;
          if (!S.weapons[0].charge && S.weapons[0].form !== 'flame' && S.pb.length - prev > most) most = S.pb.length - prev; prev = S.pb.length;
        }
        if (!fired || !(S.p.heat >= 0)) crash.push(id + ':' + l);
      } catch (err) { crash.push(id + ':' + l + ' ' + err.message); }
      G.stop();
    }); });
    G.setTestMods([]); G.testLvl(1);
    ok('B alle Vierer fliegen auf Stufe 1 und 9, höchstens ' + SP.SALVE.draw + ' Geschosse je Salve' + (crash.length ? ': ' + crash.slice(0, 4).join(' | ') : ' (' + most + ')'), !crash.length && most <= SP.SALVE.draw * 1 + 0);
    SP.resetSave();
  });
})();
