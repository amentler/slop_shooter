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
    SP.resetSave();
  });
})();
