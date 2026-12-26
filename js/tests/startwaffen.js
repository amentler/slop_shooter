/* Selbsttest „Startwaffen" (?selftest=1): Startausrüstung Rapid Orb und Orb Cannon, dieselbe in den Prüfungen von Mission 1, alte Spielstände. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, GEAR = SP.START_GEAR, merk = SP.exportSave(), frisch = function () { SP.resetSave(); return SP.save; };
    const gleich = function (l) { return GEAR.every(function (k, i) { return l[i] === k; }) && l.slice(GEAR.length).every(function (k) { return !k; }); };
    const s0 = frisch(), st = SP.shipStats('vanguard'), ws = SP.shipLoadout(st), feuer = ws.filter(function (w) { return !w.charge; })[0], kan = ws.filter(function (w) { return w.charge; })[0];
    ok('SW Startausrüstung: ein neuer Spielstand hat beide Startwaffen eingebaut, beide sind Zutaten der Werkbank', gleich(s0.slots) && s0.ship === 'vanguard' && Object.keys(s0.inv).length === GEAR.length && GEAR.every(function (k) { return s0.inv[k] === 1 && SP.parts().indexOf(SP.parseKey(k).id) >= 0; }));
    ok('SW Mission 1 wird mit genau dieser Ausrüstung geprüft: Szenarien knapp und passend, leerer Prüfstand', ['m1-knapp', 'm1-passend'].every(function (id) { const s = SP.szenario.von(id); return gleich(s.waffen) && s.schiff === 'vanguard' && !s.geraete.length && !s.co && s.attr.every(function (n) { return !n; }) && s.kuehler.every(function (n) { return !n; }); }) &&
      gleich(SP.pruefstand.schnell(SP.pruefstand.norm({ schiff: 'vanguard' }), 'leer').waffen));
    ok('SW Dauerfeuer mit mehr als drei Schüssen je Sekunde und eine Kanone, deren Schuss mehr als zehnmal so hart trifft; beide zusammen überhitzen nicht und der Strom reicht', feuer && kan && feuer.rate > 3 && kan.dmg > 10 * feuer.dmg && SP.heatInfo(ws, st).secs === Infinity && SP.dauerStrom(st, ws).reicht);
    ok('SW Stufen der Startwaffen: jede bringt mindestens 10 % Schaden mehr; auf der Höchststufe ist der Zuschlag des Starts weg', SP.MODULES[SP.START_WEAPON].start && GEAR.every(function (k) {
      const id = SP.parseKey(k).id, d = SP.MODULES[id], w = function (l) { return SP.buildWeapon(SP.key(id, l)).dps; }, ende = w(SP.WEAPON_MAX_LVL), mal = d.start || 1; let steigt = true;
      for (let l = 2; l <= SP.WEAPON_MAX_LVL; l++) if (w(l) < w(l - 1) * 1.1) steigt = false;
      const eins = w(1); d.start = 1; const ohne = w(1), gleichViel = t.near(w(SP.WEAPON_MAX_LVL), ende); if (mal !== 1) d.start = mal; else delete d.start; return steigt && gleichViel && t.near(eins, ohne * mal);
    }));
    const alt = function (inv, slots) { const o = JSON.parse(JSON.stringify(SP.normSave(null))); delete o.start; o.inv = inv; o.slots = slots; SP.importSave(JSON.stringify(o)); return SP.save; };
    let q = alt({ 'blase:1': 1 }, ['blase:1']); const m1 = gleich(q.slots) && q.inv['blase:1'] === 1; q.slots[0] = 'blase:1'; const m2 = SP.importSave(SP.exportSave()) && SP.save.slots[0] === 'blase:1';   // nur einmal
    q = alt({ 'blase:1': 2, 'flamme:1': 2 }, ['blase:1', 'blase:1']); const m3 = gleich(q.slots) && q.inv['blase:1'] === 2 && q.inv['flamme:1'] === 2;
    q = alt({ 'blase:1': 1, 'blase_streu:1': 1 }, ['blase:1', 'blase_streu:1']); const m4 = q.slots[0] === 'blase:1' && q.slots[1] === 'blase_streu:1' && !q.inv['blase_kanone:1'];
    ok('SW Alte Stände: wer nur die Energieblase flog, bekommt die Startausrüstung einmal dazu und behält alles; wer schon Besseres eingebaut hat, bleibt unberührt', m1 && m2 && m3 && m4);
    SP.importSave(merk);
  });
})();