/* Selbsttest „Waffenstufe senken" (?selftest=1): Schlüssel, Modell, Besitz, Zutaten, Spielstand, geteilter Knopf im Waffenblatt,
   Endlosmodus und Flugbericht. Vorbild: drossel.js. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, tap = t.tap, act = SP.act, UI = SP.ui, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const setz = function (inv, slots, cr) { SP.resetSave(); const s = SP.save; s.inv = inv; s.slots = s.slots.map(function (x, i) { return slots[i] || null; }); s.credits = cr === undefined ? 1e6 : cr; SP.fixSlots(); UI.ws.select(null); return s; };
    const kreis = function (k) { return SP.keyOf(SP.parseKey(k)); }, N = 'laser:3', T = 'laser:3:0:0:::2';

    /* Schlüssel */
    ok('ST Schlüssel: ohne Senkung derselbe wie früher, gesenkt mit siebtem Teil; Unsinn heißt ungesenkt',
      ['laser:3', 'laser:3:2:1', 'laser:3:2:1:0', 'laser:7:0:0::12', 'laser:7:2:0:1:12', T, 'laser:3:2:1:::1', 'laser:7:2:0:1:12:4'].every(function (k) { return kreis(k) === k; }) &&
      ['laser:3:0:0:::3', 'laser:3:0:0:::9', 'laser:3:0:0:::0', 'laser:3:0:0:::x', 'laser:3:0:0:::-1'].every(function (k) { return kreis(k) === N; }));

    /* Der Schuss folgt der gestellten Stufe, der Besitz der eingebauten */
    const st = SP.shipStats('vanguard'), gleich = [['laser', 3, 2], ['blase_streu', 8, 1], ['blitz', 10, 4], ['stoss', 9, 3], ['flammenwerfer', 6, 1], ['strahl_gewehr', 10, 6]].concat(SP.weaponIds().filter(function (id) { return SP.MODULES[id].m.charge || SP.MODULES[id].m.prall; }).slice(0, 4).map(function (id) { return [id, 10, 3]; })).filter(function (x) { return SP.MODULES[x[0]]; });
    const anders = gleich.filter(function (x) {
      const a = SP.buildWeapon(SP.key(x[0], x[1], 2, 1, 1, 5, x[2]), st), b = SP.buildWeapon(SP.key(x[0], x[2], 2, 1, 1, 5), st); a.key = b.key = a.name = b.name = '';
      return JSON.stringify(a) !== JSON.stringify(b);
    });
    ok('ST Schaden, Hitze und alles Stufenabhängige wie eine Waffe der gestellten Stufe ' + anders.join(' '), gleich.length > 6 && !anders.length && SP.buildWeapon(T).name === 'Laser 2/3' && SP.traitDiff('laser:1', 'laser:9:0:0:::1').length === 0);
    const last = function (k) { return SP.loadout([k], st, null, [], 'vanguard')[0]; };
    ok('ST Strom folgt der gestellten Stufe', near(last('laser:5:0:0:::1').draw, last('laser:1').draw) && last('laser:5').draw > last('laser:1').draw);
    let s = setz({ [N]: 2, 'blase:1': 1 }, [N]); const wert = SP.sellValue(N), r = act.setLevel(N, 2, 0);
    ok('ST Senken kostet nichts, trifft nur das gemeinte Exemplar und lässt Besitz und Wert', r.ok && r.key === T && s.slots[0] === T && s.inv[T] === 1 && s.inv[N] === 1 && s.credits === 1e6 && SP.sellValue(T) === wert && SP.sellWert(T) === SP.sellWert(N));
    ok('ST Zurück geht ebenso, über die eingebaute und unter Stufe 1 nicht', !act.setLevel(T, 4, 0).ok && !act.setLevel(T, 0, 0).ok && !act.setLevel('blase:1', 2).ok && !act.setLevel('blase_kanone:4', 1).ok && act.setLevel(T, 3, 0).key === N && s.inv[N] === 2 && !s.inv[T]);

    /* Ausbau, Drosseln, Veredeln, Teilen, Verschmelzen */
    s = setz({ 'blase_streu:3:2:0:::1': 1 }, ['blase_streu:3:2:0:::1']); s.ups.rate = 1;
    const u = SP.applyUp('blase_streu:3:2:0:::1', 'rate', 0), d = act.setRate(u, 1, 0).key, h = SP.raise(d, 0), v = SP.keyOf(Object.assign(SP.parseKey(h), { v: 4 }));
    ok('ST Feuerrate, Drosseln und Veredeln behalten die gesenkte Stufe; der Ausbau hebt beide', u === 'blase_streu:3:3:0:::1' && d === 'blase_streu:3:3:0:1::1' && h === 'blase_streu:4:3:0:1::2' && s.slots[0] === h && v === 'blase_streu:4:3:0:1:4:2' && SP.vAngebot('w', h, 0).key === 'blase_streu:4:3:0:1:1:2');
    ok('ST Stufenvorschlag zum Drosseln lässt die Waffenstufe stehen', (function () { const w = SP.drosselVorschlag(); act.setRate(s.slots[0], w.raten[0], 0); return SP.parseKey(s.slots[0]).stell === 2 && SP.parseKey(s.slots[0]).lvl === 4; })());
    s = setz({ [T]: 1, [N]: 1 }, [T]); const m = SP.merge(T, N) && s.inv['laser:4'] === 1 && s.slots[0] === 'laser:4';
    s = setz({ 'laser:2:0:0:::1': 1, 'blase:2:0:0:::1': 1, 'blase_kanone:3:0:0:::1': 1 }, []); const f = SP.fuse(SP.fusionOf('laser', 'blase'), 2, 'laser:2:0:0:::1', 'blase:2:0:0:::1'), sp = SP.split('blase_kanone:3:0:0:::1') && s.inv['blase_kanone:2'] === 2;
    ok('ST Verschmelzen, Fusion und Teilen rechnen mit der eingebauten Stufe, das Ergebnis ist ungesenkt', m && !!f && s.inv[SP.key(SP.fusionOf('laser', 'blase'), 2)] === 1 && sp);
    const L1 = 'laser:2:0:0:::1'; s = setz({ [L1]: 2, 'blase:1': 1 }, [L1], 5000); const a1 = SP.quote({ raise: L1, slot: 0 }), a2 = act.build({ raise: L1, slot: 0 });
    const b1 = a1.ok && a1.price === 0 && a1.uses.length === 1 && a1.uses[0].key === L1 && a1.uses[0].n === 1 && a2.ok && s.credits === 5000 && s.slots[0] === 'laser:3:0:0:::2' && !s.inv[L1];
    s = setz({ [L1]: 1, 'blase:1': 1 }, ['blase:1'], 5000); const a3 = SP.quote({ raise: L1 }), b2 = !a3.uses.length;   // das Exemplar selbst ist keine Zutat
    s = setz({ [L1]: 1, 'laser:2': 1, 'blase:1': 1 }, ['blase:1'], 5000); const a4 = SP.quote({ raise: 'laser:2' }), b3 = a4.ok && a4.price === 0 && a4.uses.length === 1 && a4.uses[0].key === L1 && act.build({ raise: 'laser:2' }).ok && s.inv[N] === 1 && !s.inv[L1] && !s.inv['laser:2'];
    ok('ST Gesenkte Waffen im Lager zählen beim Ausbau als Zutat, nie das Exemplar selbst', b1 && b2 && b3);

    /* Spielstand */
    s = setz({ [T]: 2, [N]: 1, 'blase:1': 1 }, [T, N]);
    const im = SP.importSave(SP.exportSave()) && SP.save.inv[T] === 2 && SP.save.inv[N] === 1 && SP.save.slots[0] === T && SP.save.slots[1] === N;
    s = SP.save; s.inv = { 'laser:3:0:0:::7': 1, 'laser:3:0:0:::x': 1, 'laser:3:1:0:9:2:0': 1, 'blase:1': 1 }; s.slots[0] = 'laser:3:0:0:::7'; s.slots[1] = null;
    ok('ST Spielstand hält die gestellte Stufe; unsinnige Stellungen verlieren keine Waffe', im && SP.importSave(SP.exportSave()) && SP.save.inv[N] === 2 && SP.save.inv['laser:3:1:0::2'] === 1 && SP.save.slots[0] === N);

    /* Bedienung */
    s = setz({ 'blase_streu:3': 1, 'blase:1': 1 }, ['blase_streu:3'], 50000); for (let i = 0; i < 5; i++) s.completed[SP.LEVELS[i].id] = true; UI.show('menu'); UI.wsTab('lager'); UI.show('werkstatt'); tap('.dock-bay .sock[data-arg="0"]');
    const P = '.stufe .rn-h:first-child', M = '.stufe .rn-h:last-child', felder = function (c) { return document.querySelectorAll('.stufe .rn-b .' + c).length; }, mitte = function () { return q('.stufe .rn-m b').textContent; };
    const uhr = Date.now; let jetzt = uhr() + 5000; Date.now = function () { return jetzt; };
    const gross = [P, M].every(function (x) { const e = q(x).getBoundingClientRect(); return e.width >= 44 && e.height >= 44; }), offen = SP.shopOpen;
    try {
      const c1 = gross && mitte() === 'Level 3' && felder('an') === 3 && !felder('zu') && !!q(P + '.kauf[data-act="raiseW"]') && tap(M) && s.slots[0] === 'blase_streu:3:0:0:::2' && mitte() === 'Level 2 / 3' && felder('an') === 2 && felder('zu') === 1 && /to 1/.test(q(M).textContent) && /to 3/.test(q(P).textContent) && !/◈/.test(q(P).textContent) && s.credits === 50000;
      const c2 = q('.dock-bay .sock[data-arg="0"] .slv').textContent === '2/3' && q('#ws-detail h3 .lv').textContent.indexOf('2/3') >= 0, c3 = tap(M) && q(M).disabled && s.slots[0] === 'blase_streu:3:0:0:::1';
      ok('ST Knopf im Waffenblatt: Minus bis Stufe 1, beide Stufen stehen da, Hälften mindestens 44 px', c1 && c2 && c3);
      SP.shopOpen = function () { return false; }; UI.render(); const e1 = tap(P) && s.slots[0] === 'blase_streu:3:0:0:::2' && tap(P) && s.slots[0] === 'blase_streu:3' && q(P).disabled && /Trader closed/.test(q(P).textContent) && tap(M) && tap(P); SP.shopOpen = offen; UI.render();
      const e2 = !!q(P + '.kauf.ruht') && tap(P) && s.slots[0] === 'blase_streu:3' && s.credits === 50000; jetzt += 800; UI.render();
      ok('ST Plus nimmt erst die Senkung zurück, auch an der Station; gekauft wird erst nach kurzer Ruhe', e1 && e2 && tap(P) && s.slots[0] === 'blase_streu:4' && s.credits < 50000);
    } finally { SP.shopOpen = offen; Date.now = uhr; }

    /* Lager, Verkauf, Flugbericht */
    s = setz({ [T]: 1, 'blase:1': 1 }, ['blase:1']); UI.wsTab('lager'); UI.render(); const k1 = q('.p-lager .tile[data-arg="' + T + '"] .t-lv'), g1 = !!k1 && k1.textContent === '2/3' && k1.scrollWidth <= k1.clientWidth + 1;
    UI.wsTab('verkauf'); const k2 = q('.sellgrid [data-arg="w|' + T + '"] .t-lv'); ok('ST Kacheln in Lager und Verkauf zeigen „2/3"', g1 && !!k2 && k2.textContent === '2/3'); UI.wsTab('lager');
    s.slots[0] = T; const stat = SP.shipStats(s.ship), bau = SP.flugblatt.bau(s.ship, stat, SP.shipLoadout(stat)), z = bau.waffen[0];
    ok('ST Flugbericht: eingebaute und gestellte Stufe, Schaden der gestellten, Preis der eingebauten', z[3] === 3 && z[11] === 2 && z[8] === Math.round(last('laser:2').dps) && z[10] === SP.flugblatt.preisWaffe(N) && SP.flugblatt.waffe(T) === 'Laser 2/3' && SP.flugblatt.waffe(N) === 'Laser 3');

    /* Endlosmodus: Veredeln und Andenken */
    const persist = SP.persist; SP.persist = function () { return true; };
    try {
      s = setz({ 'blase:1': 1 }, ['blase:1']); for (let i = 0; i < 4; i++) s.completed[SP.LEVELS[i].id] = true; SP.importSave(SP.exportSave());
      act.endlosStart('neu', { ersetzen: true }); const l = SP.save, V = 'laser:3:0:0::1:2'; l.credits = 1e6; l.inv[T] = 1; l.slots[0] = T; const a = SP.vAngebot('w', T, 0), f1 = act.veredelWaffe(T, 0);
      const x = SP.buildWeapon(V).dps, y = SP.buildWeapon('laser:2:0:0::1').dps; SP.endlosLauf('neu').sum.et = SP.ENDLOS_LAUF.andenkenAb;
      const an = SP.endlosAndenken().filter(function (o) { return SP.parseKey(o.key).id === 'laser'; })[0];
      ok('ST Endlosmodus: Veredeln behält die gesenkte Stufe und wirkt auf sie; als Andenken kommt die eingebaute mit der Stellung an', a.key === V && f1.ok && l.slots[0] === V && near(x, y) && !!an && (function () { const p = SP.parseKey(an.als), cap = SP.dropMaxLvl(SP.endlosLauf('neu').c + 1); return p.lvl === Math.min(cap, 3) && p.stell === Math.min(2, p.lvl) && !p.v; })());
      act.endlosEnde();
    } finally { SP.persist = persist; }
    UI.ws.select(null); UI.show('menu'); SP.importSave(keep);
  });
})();
