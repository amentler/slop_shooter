/* Selbsttest der Geräte als Gegenstände (?selftest=1, aufgerufen aus main.js): Umwandlung alter Spielstände, Formel, Einbau,
   Ausbau, Kauf, Aufwertung, Verkauf, Schiffswechsel und der Weg durch die Oberfläche. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, tap = t.tap, act = SP.act, K = SP.EQ_KINDS, CO = SP.CO_SLOT, IT = SP.ITEMS, copy = function (o) { return JSON.parse(JSON.stringify(o)); };
    const ids = Object.keys(IT), ids4 = Object.keys(SP.SHIPS);

    /* Katalog */
    ok('A Geräte: Art, Wert, endliche +x und ×y, Preise und Sinnbild sind vollständig', ids.every(function (id) {
      const d = IT[id];
      return (d.art === 'wcool' || K.indexOf(d.art) >= 0) && [1, 2, 3, 4].every(function (l) { return isFinite(SP.gearX(id, l)) && isFinite(SP.gearY(id, l)) && SP.gearX(id, l) + SP.gearY(id, l) >= (l > 1 ? SP.gearX(id, l - 1) + SP.gearY(id, l - 1) : 0); }) &&
        d.price.length === 2 && d.price[0] > 0 && d.price[1] >= d.price[0] && d.name && d.desc && d.zeigt && (!d.attr || SP.ATTRS.some(function (a) { return a.id === d.attr; }));
    }) && K.every(function (k) { return SP.ITEM_OF[k].every(function (id) { return IT[id].art === k; }); }));
    ok('A Startschiff: nur Schild und Antrieb', K.filter(function (k) { return SP.SHIPS.vanguard[SP.EQ_SLOT[k]] > 0; }).sort().join() === 'boost,shield');

    /* Umwandlung: jedes Schiff voll ausgerüstet, jede Stufe; nichts geht verloren, zweimal laden ändert nichts */
    const bad = [];
    [1, 2, 3, 4].forEach(function (l) {
      const o = { v: 4, eco: 1, credits: 77, refunded: 1, ship: 'corsair', inv: { 'blase:1': 1 }, slots: ['blase:1'], ships: {} }, want = {}, put = function (k) { want[k] = (want[k] || 0) + 1; };
      ids4.forEach(function (id, n) {
        const d = SP.SHIPS[id], s = o.ships[id] = { attrs: {}, eq: {}, eqLvl: {}, wcool: [] };
        K.forEach(function (k, j) {
          s.eq[k] = d[SP.EQ_SLOT[k]]; s.eqLvl[k] = [l, (l + n + j) % 4 + 1];
          for (let i = 0; i < s.eq[k]; i++) put(SP.ITEM_OF[k][i] + ':' + s.eqLvl[k][i]);
        });
        for (let i = 0; i <= CO; i++) { const w = i < d.slots || (i === CO && d.xCopilot) ? l : 0; s.wcool.push(w); if (w) put('wkuehler:' + w); }
      });
      if (!SP.importSave(JSON.stringify(o))) { bad.push('Import ' + l); return; }
      const got = copy(SP.save.gear), one = SP.exportSave(), sum = function (g) { return Object.keys(g).sort().map(function (k) { return k + '×' + g[k]; }).join(); };
      if (sum(got) !== sum(want)) bad.push('Bestand Stufe ' + l + ': ' + sum(got) + ' statt ' + sum(want));
      ids4.forEach(function (id) {   // auch die geparkten Schiffe tragen jedes ihrer Geräte an seinem Platz
        K.forEach(function (k) { SP.save.ships[id].fit[k].forEach(function (x, i) { if (x !== SP.ITEM_OF[k][i] + ':' + o.ships[id].eqLvl[k][i]) bad.push(id + ' ' + k + i); }); });
        if (SP.wcoolOf(id).join() !== o.ships[id].wcool.join()) bad.push(id + ' Kühler');
      });
      if (SP.save.credits !== 77 || SP.save.v !== 4 || SP.refunded) bad.push('Credits, Version oder Erstattung ' + l);
      SP.importSave(one); if (SP.exportSave() !== one) bad.push('zweites Laden ' + l);
      SP.importSave(SP.exportSave()); if (SP.exportSave() !== one) bad.push('drittes Laden ' + l);
    });
    ok('A Umwandlung: alle Geräte, alle Stufen, alle Schiffe, mehrfach geladen' + (bad.length ? ': ' + bad.slice(0, 4).join(' | ') : ''), !bad.length);

    /* v3 mit Geräten ohne Fassung: Erstattung und Umwandlung zusammen, ein zweites Laden erstattet nichts mehr */
    const o3 = { v: 3, eco: 1, credits: 1000, ships: { vanguard: { attrs: { hull: 2 }, eq: { boost: 2, shield: 1, gen: 1, tractor: 1 }, eqLvl: { boost: [3, 2], gen: [2, 1] }, wcool: [2, 0, 1, 4, 0, 0] } } };
    const back = IT.manoever.price[0] + SP.eqUpCost('boost', 1, 1) + SP.EQUIP.gen.price[0] + SP.eqUpCost('gen', 0, 1) + SP.EQUIP.tractor.price[0];
    const v3 = function () { const s = SP.save, f = s.ships.vanguard.fit; return s.credits === 1000 + back && s.gear['schub:3'] === 1 && s.gear['kapgen:1'] === 1 && s.gear['wkuehler:4'] === 1 && !s.gear['manoever:2'] && f.boost.join() === 'schub:3' && f.shield.join() === 'kapgen:1' && f.wcool[0] === 'wkuehler:2' && s.gear['wkuehler:1'] === 1 && !f.wcool[2] && !f.wcool[3]; };
    let e3 = SP.importSave(JSON.stringify(o3)) && v3() && SP.refunded.items.length === 3;
    e3 = e3 && SP.importSave(SP.exportSave()) && v3() && !SP.refunded;
    const LS = SP.META.saveKey, LO = SP.META.oldSaveKeys[0]; let old = false;
    try {
      const keep = [localStorage.getItem(LS), localStorage.getItem(LO)];
      try {
        localStorage.removeItem(LS); localStorage.setItem(LO, JSON.stringify(o3)); SP.load(); old = v3() && SP.refunded.items.length === 3;
        localStorage.setItem(LS, JSON.stringify(SP.save)); SP.load(); old = old && v3() && !SP.refunded;
      } finally { [LS, LO].forEach(function (k, i) { if (keep[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, keep[i]); }); }
    } catch (e) { old = false; }
    ok('A v3-Spielstand: ohne Fassung erstattet, der Rest eingebaut, überzählige Kühler im Lager – auch unter dem alten Schlüssel, nur einmal', e3 && old);
    ok('A fremde Daten: Unbekanntes fliegt heraus, kein Gerät steckt öfter im Schiff, als es da ist, falsche Fassungen bleiben leer',
      SP.importSave(JSON.stringify({ v: 4, eco: 1, credits: 5, gear: { 'schub:1': 1, 'schub:9': 3, 'nix:1': 1, 'toString:1': 2, 'kapgen:2': -1, 'panzer:1': 'x' }, ships: { vanguard: {}, corsair: { fit: { boost: ['schub:1', 'schub:1'], shield: ['schub:1'], gen: 'x' }, eq: { gen: 2 } } } })) &&
      Object.keys(SP.save.gear).join() === 'schub:1' && SP.save.ships.corsair.fit.boost.join() === 'schub:1,' && SP.save.ships.corsair.fit.shield[0] === null && SP.save.credits === 5 && SP.fitCount('corsair', 'gen') === 0);

    /* Dritter Waffenplatz der Vanguard entfällt: Waffe samt Stufe und Upgrades und ihr Kühler liegen frei im Lager, der Hinweis kommt einmal */
    const v4 = { v: 4, eco: 1, arch: 1, refunded: 1, credits: 7, ship: 'vanguard', inv: { 'laser:3:2:1': 1, 'blase:2': 1, 'blase_streu:2': 1 }, slots: ['blase:2', 'blase_streu:2', 'laser:3:2:1', null, null, null],
      gear: { 'wkuehler:3': 1, 'wkuehler:1': 1 }, run: { live: 'nebel', at: { nebel: { st: 1, pz: 1, fails: 0 } } }, ships: { vanguard: { fit: { wcool: ['wkuehler:1', null, 'wkuehler:3', null, null, null] } } } };
    const wieV4 = function () { const s = SP.save; return s.slots.join() === 'blase:2,blase_streu:2,,,,,,' && s.inv['laser:3:2:1'] === 1 && SP.freeCount('laser:3:2:1') === 1 && s.gear['wkuehler:3'] === 1 && SP.gearSpare('wkuehler:3') === 1 && s.ships.vanguard.fit.wcool.join() === 'wkuehler:1,,,,,,,' && SP.runLive() === 1; };
    const p1 = SP.importSave(JSON.stringify(v4)) && wieV4() && SP.moved === 1 && SP.movedText() !== '', p2 = SP.importSave(SP.exportSave()) && wieV4() && SP.moved === 0 && SP.movedText() === '';
    v4.ship = 'phantom'; v4.ships.phantom = {}; v4.ships.vanguard.slots = v4.slots; const p3 = SP.importSave(JSON.stringify(v4)) && SP.save.slots[2] === 'laser:3:2:1' && SP.save.ships.vanguard.slots.join() === 'blase:2,blase_streu:2,,,,,,' && SP.moved === 1;
    ok('A Vanguard mit zwei Waffenplätzen: dritte Waffe und Kühler wandern ins Lager, auch mitten im Einsatz und geparkt, Hinweis nur einmal', p1 && p2 && p3);

    /* Formel */
    SP.resetSave(); ids4.forEach(function (id) { if (!SP.save.ships[id]) SP.newShip(id); });
    let s = SP.save; const Z = SP.ENERGY.geraet;
    const V = s.ships.vanguard, S = function (id) { return SP.shipStats(id || 'vanguard'); };
    V.attrs.shield = 2 * SP.ATTR_PTS; SP.devFit('vanguard', { shield: 1, boost: 1 }, 2);
    const f1 = near(S().shield, (50 + IT.kapgen.x) * (1 + 0.16 * (1 + IT.kapgen.y + IT.kapgen.yl))) && near(S().speed, SP.SHIPS.vanguard.speed * (1 + (function (r) { return r * SP.FLACH.speed / (SP.FLACH.speed + r); })(IT.schub.x / SP.SHIPS.vanguard.speed)));
    SP.devFit('aegis', { shield: 2, gen: 2, armor: 2, cooler: 2, repair: 1, copilot: 1 }, { repair: [3], copilot: [4] });
    s.ships.aegis.attrs.hull = 3 * SP.ATTR_PTS; let a = S('aegis');
    const f2 = near(a.hull, (SP.SHIPS.aegis.hull + 2 * IT.panzer.x) * (1 + 0.24 * (1 + 2 * IT.panzer.y))) && near(a.shield, SP.SHIPS.aegis.shield + IT.kapgen.x) && near(a.regen, (SP.SHIPS.aegis.regen + IT.schnell.x) * SP.SHIELD_RATE) && near(a.sDelay, SP.SHIELD_DELAY - 0.9) && near(a.energyGen, SP.ENERGY.gen + SP.SHIPS.aegis.strom + 2 * IT.energie.x) && a.energyCap === 200 && near(a.cool, SP.SHIPS.aegis.cool + 2 * IT.kuehler.x) && near(a.repair, 2 + 2 * IT.repair.xl) && near(a.coDmg, 1.3) && near(a.drawShield, SP.ENERGY.shieldBase + 2 * Z.shield[0]) && near(a.drawRepair, Z.repair[0] + 2 * Z.repair[1]) && near(a.drawCo, Z.copilot[0] + 3 * Z.copilot[1]);
    s.gear['schnell:1'] = 2; s.ships.aegis.fit.shield = ['schnell:1', 'schnell:1']; a = S('aegis');
    ok('A Formel (Grundwert + Σ x) × (1 + Attribut × (1 + Σ y)), Zusatzeffekte, zwei gleiche Geräte, Mindestpause des Schilds', f1 && f2 && near(a.regen, (SP.SHIPS.aegis.regen + 2 * IT.schnell.x) * SP.SHIELD_RATE) && near(a.sDelay, Math.max(SP.SHIELD_DELAY_MIN, SP.SHIELD_DELAY - 1.8)) && near(a.shield, SP.SHIPS.aegis.shield));
    { SP.devFit('vanguard', {}, 1); const st = S(), grund = function (n) { return SP.energieBilanz(st, SP.loadout(['blase:1', 'blase:1'].slice(0, n), st, null, [], 'vanguard')); };
      const frisch = Object.assign({}, st, { energyGen: SP.ENERGY.gen, drawBoost: SP.ENERGY.boostBase, drawShield: SP.ENERGY.shieldBase, cool: SP.SHIPS.vanguard.cool });
      SP.ATTRS.forEach(function (a) { V.attrs[a.id] = SP.attrMax('vanguard', a.id) * SP.ATTR_PTS; }); SP.save.ship = 'vanguard';
      const stufe = [1, 2, 3, 4].map(function (l) { SP.devFit('vanguard', { boost: 1, shield: 1 }, l, l); const t = SP.shipStats('vanguard'); return SP.heatStufe(SP.energieBilanz(t, SP.loadout(['blase:1', 'laser:2'], t, null, [l, l], 'vanguard')).leerNach); }).join('');
      ok('A Startschiff ohne Generatorplatz: Geräte und zwei Waffenkühler der Stufe 1 bis 2 höchstens gelb, auf Stufe 4 rot (' + stufe + ')', stufe[3] === '2' && stufe.slice(0, 2).indexOf('2') < 0);
      SP.ATTRS.forEach(function (a) { V.attrs[a.id] = 0; }); V.attrs.shield = 2 * SP.ATTR_PTS;
      const g = SP.energieBilanz(frisch, SP.loadout(['blase:1', 'blase:1'], null, null, [])), h = SP.energieBilanz(Object.assign({}, st, { cool: 1, energyGen: 1 }), SP.loadout(['blase:1'], null, null, [4]));
      ok('A Energiebilanz: Startschiff mit zwei Startwaffen ohne Mangel, Summe der Teile = Höchstverbrauch, Kühlung höchstens voll, Mangel nennt die Sekunden bis leer', g.leerNach === Infinity && g.hoechst <= g.ertrag && g.last < 1 && h.last === 1 &&
        near(h.teile.kuehlung, SP.ENERGY.cool + SP.WCOOL.draw + 3 * SP.WCOOL.drawPer) && near(h.hoechst, Object.keys(h.teile).reduce(function (n, k) { return n + h.teile[k]; }, 0)) && near(h.leerNach, h.speicher / (h.hoechst - 1)) && grund(2).hoechst > grund(1).hoechst); }
    /* Alte Spielstände: Das Phantom bekam seine Kühlerfassung später; sie ist nach dem Laden sofort da. */
    { SP.newShip('phantom'); s.ship = 'phantom'; const o = JSON.parse(SP.exportSave()), w = o.save || o; if (w.ships && w.ships.phantom && w.ships.phantom.fit) delete w.ships.phantom.fit.cooler; SP.importSave(JSON.stringify(o)); SP.save.credits = 9000;
      const vor = SP.shipStats('phantom').cool, r = act.buyItem('kuehler', 0), nach = SP.shipStats('phantom').cool;
      ok('A Kleine Kühlerfassung des Phantoms: in alten Spielständen sofort da, Kühler wirkt dort zu 25 %', SP.save.ship === 'phantom' && r.ok && near(nach - vor, SP.ITEMS.kuehler.x * 0.25) && SP.save.ships.phantom.fit.cooler.length === 1); SP.resetSave(); ids4.forEach(function (id) { if (!SP.save.ships[id]) SP.newShip(id); }); s = SP.save; }
    /* Kein Schiff steht mit denselben Geräten mehr als 2 % schwächer da als vor der Umstellung (alt = damalige Rechnung).
       Geprüft werden nur die vier Schiffe, die es vor der Umstellung gab: Für alle späteren (ships-more.js) gibt es kein Vorher, ein
       Vergleich mit der alten Rechnung würde dort nur messen, wie gut ihre neu gewählten Werte zufällig zu ihr passen. */
    const weak = [];
    ['vanguard', 'aegis', 'phantom', 'corsair'].forEach(function (id) { [1, 2, 3, 4].forEach(function (l) { [0, 1, 2].forEach(function (cap) {   // cap = höchstens so viele Geräte je Art
      const d = SP.SHIPS[id], eq = {}, y = 0.5 * l, at = {}, one = function (n) { return n >= 1 ? 1 : 0; }, two = function (n) { return n >= 2 ? 1 : 0; };
      K.forEach(function (k) { eq[k] = Math.min(cap, d[SP.EQ_SLOT[k]]); });
      SP.ATTRS.forEach(function (x, i) { s.ships[id].attrs[x.id] = 3 + 2 * i; at[x.id] = x.per * (3 + 2 * i) / SP.ATTR_PTS; });
      SP.devFit(id, eq, l);
      const c = S(id), alt = {
        // Hülle und Schild fehlen hier: ihre Geräte sind absichtlich schwächer geworden (BALANCE.md 17), Tempo und Wendigkeit ebenso (BALANCE.md 19)
        regen: d.regen * SP.SHIELD_RATE * (1 + 0.8 * two(eq.shield)) * (1 + at.regen), cool: d.cool * (1 + 0.4 * eq.cooler * SP.fitScale(id, 'cooler')) * (1 + at.cool * (1 + y * eq.cooler * SP.fitScale(id, 'cooler'))),
        energyGen: 10 * (1 + eq.gen) * (1 + at.energy * (1 + y * eq.gen)), energyCap: (100 + 50 * eq.gen) * (d.speicher || 1), repair: eq.repair ? 2 * (1 + 0.25 * (l - 1)) : 0, reach: 110 * (eq.tractor ? 2 + l : 1), coDmg: eq.copilot ? 1 + 0.1 * (l - 1) : 1
      };
      Object.keys(alt).forEach(function (v) { if (!(c[v] >= alt[v] * 0.98 - 1e-9)) weak.push(id + ' ' + v + ' ' + cap + '×' + l); });
      if (!near(c.drawBoost, SP.ENERGY.boostBase + eq.boost * (Z.boost[0] + Z.boost[1] * (l - 1))) || !near(c.drawShield, SP.ENERGY.shieldBase + eq.shield * (Z.shield[0] + Z.shield[1] * (l - 1))) || !near(c.sDelay, Math.max(SP.SHIELD_DELAY_MIN, SP.SHIELD_DELAY - 0.9 * two(eq.shield)))) weak.push(id + ' Bedarf oder Schildpause ' + cap + '×' + l);
    }); }); });
    ok('A Kein Schiff ist mit denselben Geräten mehr als 2 % schwächer als vor der Umstellung (außer Hülle, Schild, Tempo und Wendigkeit)' + (weak.length ? ': ' + weak.slice(0, 4).join() : ''), !weak.length);

    /* Kaufen, einbauen, aufwerten, ausbauen, verkaufen */
    SP.resetSave(); s = SP.save; s.credits = 0;
    let was = JSON.stringify(s); const same = function () { return JSON.stringify(SP.save) === was; };
    const b1 = act.buyItem('kapgen', 0).why === 'credits' && act.buyItem('nix').why === 'none' && act.fitItem('kapgen:1', 0).why === 'none' && act.unfitItem('shield', 0).why === 'none' && act.upItem('kapgen:1', 0).why === 'none' && act.sellItem('kapgen:1').why === 'none' && same();
    s.credits = 100000;
    let r = act.buyItem('kapgen', 0);
    const b2 = r.ok && r.cost === 3000 && s.credits === 97000 && s.ships.vanguard.fit.shield[0] === 'kapgen:1' && SP.gearFree('kapgen:1') === 0 && S().shield === 50 + IT.kapgen.x;
    const b3 = act.buyItem('kapgen').cost === 6000 && SP.gearCount('kapgen:1') === 2 && SP.gearFree('kapgen:1') === 1 && act.fitItem('kapgen:1').why === 'full' && act.buyItem('energie', 0).why === 'full' && act.fitItem('kapgen:1', 1).why === 'full';
    r = act.upItem('kapgen:1', 0);
    const b4 = r.ok && r.cost === 3000 && r.key === 'kapgen:2' && s.ships.vanguard.fit.shield[0] === 'kapgen:2' && SP.gearCount('kapgen:1') === 1;
    const b5 = act.upItem('kapgen:2', 0).cost === 5100 && act.upItem('kapgen:3', 0).cost === 8700 && act.upItem('kapgen:4', 0).why === 'max' && act.fitItem('kapgen:1', 0).ok && SP.gearFree('kapgen:4') === 1 && S().shield === 50 + IT.kapgen.x;
    const c0 = s.credits, b6 = act.unfitItem('shield', 0).key === 'kapgen:1' && S().shield === 50 && s.credits === c0 && act.sellItem('kapgen:4').gain === 9900 && !SP.gearCount('kapgen:4') && s.credits === c0 + 9900;
    ok('A Kauf mit und ohne Fassung, Aufwerten, Tauschen, Ausbauen kostenlos, Verkauf, zweites Exemplar doppelt', b1 && b2 && b3 && b4 && b5 && b6);
    act.buyItem('wkuehler', 0); s.slots[0] = 'blase:1'; const heat = SP.shipLoadout(S())[0];
    ok('A Waffenkühler sitzt am Waffenplatz und wirkt nur dort', near(heat.cut, 0.4) && near(heat.heat, heat.heatBase * 0.6) && act.buyItem('wkuehler', 4).why === 'full' && act.buyItem('wkuehler', CO).why === 'full');

    /* Schiffe: erster Flug nimmt die Geräte mit, jedes Schiff behält seine Fassungen, Aufwerten gilt überall, Verkauf nur freier Exemplare */
    act.fitItem('kapgen:1', 0); s.credits = 1e6; act.buyShip('corsair'); s = SP.save;
    const w1 = s.ship === 'corsair' && s.ships.corsair.fit.shield[0] === 'kapgen:1' && s.ships.vanguard.fit.shield[0] === 'kapgen:1' && s.ships.corsair.fit.wcool[0] === 'wkuehler:1' && act.sellItem('kapgen:1').why === 'none';
    act.upItem('kapgen:1', 0); act.buyItem('copilot', 0);
    const w2 = s.ships.corsair.fit.shield[0] === 'kapgen:2' && s.ships.vanguard.fit.shield[0] === 'kapgen:2' && SP.hasCopilot() && act.buyItem('wkuehler', CO).ok;
    SP.invAdd('laser', 1, 1); act.equip('laser:1', CO); act.unfitItem('copilot', 0);
    const w3 = !SP.hasCopilot() && s.ships.corsair.fit.wcool[CO] === null && SP.gearFree('wkuehler:1') === 1 && SP.freeCount('laser:1') === 1 && SP.shipLoadout(S('corsair')).every(function (w) { return !w.co; });
    act.unfitItem('shield', 0); act.selectShip('vanguard');
    ok('A Schiffswechsel, geparkte Schiffe, Co-Pilot-Sitz ausbauen', w1 && w2 && w3 && s.ships.vanguard.fit.shield[0] === 'kapgen:2' && (act.selectShip('corsair'), s.ships.corsair.fit.shield[0] === null));

    /* Oberfläche: der ganze Weg durch Antippen */
    SP.resetSave(); s = SP.save; s.credits = 50000;
    const q = function (x) { return document.querySelector(x); };
    SP.ui.show('werkstatt'); SP.ui.wsTab('geraete');
    const F = '.gsock[data-kind="shield"]';
    const u1 = document.querySelectorAll('.gsock').length === 2 && !q('.dock-bay .sock') && tap(F) && !!q(F + '.sel') && !!q('#ws-detail [data-act="gearBuy"][data-arg="schnell|0"]');
    const u2 = tap('#ws-detail [data-act="gearBuy"][data-arg="kapgen|0"]') && !!q(F + '.full.sel') && tap('#ws-detail [data-act="gearUp"]') && s.ships.vanguard.fit.shield[0] === 'kapgen:2';
    const u3 = tap('#ws-detail [data-act="gearOut"]') && s.ships.vanguard.fit.shield[0] === null && tap('#ws-detail [data-act="gearFit"]') && s.ships.vanguard.fit.shield[0] === 'kapgen:2';
    tap('#ws-detail [data-act="gearOut"]'); tap('#ws-detail [data-act="selNone"]');
    const u4 = tap('.tile[data-act="selG"]') && !!q(F + '.passt') && !!q('.gsock.nofit[data-kind="boost"]') && tap(F) && s.ships.vanguard.fit.shield[0] === 'kapgen:2';   // Tipp-Tipp aus dem Lager
    SP.ui.gear.drop('f|shield|0', 'inv'); const u5 = s.ships.vanguard.fit.shield[0] === null; SP.ui.gear.drop('g|kapgen:2', 'f|boost|0'); const u6 = s.ships.vanguard.fit.boost[0] === null; SP.ui.gear.drop('g|kapgen:2', 'f|shield|0');
    ok('A Oberfläche: leere Fassung → kaufen → aufwerten → ausbauen → einbauen; Tipp-Tipp und Ziehen', u1 && u2 && u3 && u4 && u5 && u6 && s.ships.vanguard.fit.shield[0] === 'kapgen:2');
    SP.ui.wsTab('kaufen');
    const u7 = document.querySelectorAll('.gears .tile').length === ids.length && !!q('.gears .tile.none[data-arg="panzer"]') && tap('.gears .tile[data-arg="schub"]') && tap('#ws-detail [data-act="gearBuy"][data-arg="schub|0"]') && s.ships.vanguard.fit.boost[0] === 'schub:1';
    SP.ui.wsTab('lager'); s.slots[0] = 'blase:1'; SP.ui.render(); const u8 = tap('.sock[data-arg="0"]') && tap('#ws-detail [data-act="gearBuy"][data-arg="wkuehler|0"]') && SP.wcoolOf('vanguard')[0] === 1 && !!q('.sock[data-arg="0"].sel');
    SP.ui.show('hangar'); const u9 = !q('#panel-body [data-act="buyEq"]') && !!q('#panel-body [data-act="upAttr"]') && !!q('#panel-body [data-act="nav"][data-arg="werkstatt"]');
    ok('A Kauf beim Händler, Waffenkühler im Blatt der Waffe, Hangar ohne Ausrüstung', u7 && u8 && u9);
    /* Anordnung: alle Fassungen im Bild, ≥ 44 px, ohne Überlappung */
    const eng = [];
    ids4.forEach(function (id) { [[360, 190], [360, 300], [390, 363], [380, 283], [600, 690]].forEach(function (b) {
      const P = SP.ui.dock.planGear(id, b[0], b[1]).items, n = SP.ui.gear.places(id).length;
      if (P.length !== n || !P.every(function (x, i) { return x.w >= 44 && x.h >= 44 && x.x - x.w / 2 >= 0 && x.x + x.w / 2 <= b[0] && x.y - x.h / 2 >= 0 && x.y + x.h / 2 <= b[1] && P.every(function (y, j) { return j <= i || Math.abs(x.x - y.x) >= (x.w + y.w) / 2 || Math.abs(x.y - y.y) >= (x.h + y.h) / 2; }); })) eng.push(id + ' ' + b.join('×'));
    }); });
    ok('A Fassungen für Geräte: im Bild, mindestens 44 px, ohne Überlappung' + (eng.length ? ': ' + eng.join() : ''), !eng.length);
    /* Wingmen: im Dock neben dem Schiff, ohne eine Fassung zu verdecken; beim Einsammeln sagt der Flug, dass sie bleiben */
    const wb = [];
    ids4.forEach(function (id) { [[390, 321], [360, 250], [600, 690]].forEach(function (b) {
      const P = SP.ui.dock.plan(id, b[0], b[1], id === 'aegis' || id === 'corsair'), box = P.items.concat(P.co ? [P.co] : []).map(function (x) { return { x: P.cx + x.x, y: P.cy + x.y, w: x.r, h: x.r }; });
      const W = SP.ui.dock.planWings(4, P, id, b[0], b[1], box), all = box.concat(W.map(function (x) { return { x: x.x, y: x.y, w: x.rx, h: x.ry }; }));
      if (W.length < 2 || !W.every(function (x, i) { return x.x >= x.rx && x.x + x.rx <= b[0] && x.y >= x.ry && x.y + x.ry <= b[1] && all.every(function (y, j) { return j === box.length + i || Math.abs(y.x - x.x) >= y.w + x.rx || Math.abs(y.y - x.y) >= y.h + x.ry; }); })) wb.push(id + ' ' + b.join('×') + ' ' + W.length);
    }); });
    ok('A Wingmen stehen frei neben dem Schiff' + (wb.length ? ': ' + wb.join() : ''), !wb.length);
    SP.game.start(0); SP.game.sys.applyPickup('wing'); const ban = SP.game.dev().S.banner; SP.game.stop();
    ok('A Neuer Wingman wird gemeldet und bleibt', !!ban && ban.txt === 'New wingman, yours for good' && SP.save.wing === 1);

    /* Energie reicht weiter: Attribut eine Stufe über attrMax, Energiegenerator bis Stufe 6 gegen Credits, nie aus Funden */
    SP.resetSave(); s = SP.save; SP.newShip('phantom'); s.ship = 'phantom'; s.credits = 60000; SP.gearAdd('energie', 4, 1); act.fitItem('energie:4');
    const gen = function () { return SP.shipStats('phantom').energyGen; }, e4 = gen(), h5 = act.upItem('energie:4', 0), e5 = gen(), h6 = act.upItem('energie:5', 0), voll6 = act.upItem('energie:6', 0);
    ok('A Energiegenerator: Stufe 5 für 16.000, Stufe 6 für 36.000, dann Schluss; andere Geräte und Waffenkühler enden bei 4', h5.ok && h6.ok && s.credits === 8000 && voll6.why === 'max' && SP.fitAt('phantom', 'gen', 0) === 'energie:6' && gen() >= e5 && e5 >= e4 &&
      SP.parseGear('energie:7') === null && ids.every(function (id) { return SP.gearMax(id) === (id === 'energie' ? 6 : 4) && (id === 'energie' || SP.parseGear(id + ':5') === null); }));
    const spitze = ['vanguard', 'phantom', 'corsair', 'aegis'].map(function (id) { return SP.attrMax(id, 'energy') + '/' + SP.attrMax(id, 'hull'); }).join();
    s.ships.phantom.attrs.energy = 6 * SP.ATTR_PTS; s.credits = 12000; const e6 = gen(), k7 = act.buyAttr('energy'), k8 = act.buyAttr('energy');
    ok('A Attribut Energie: eine Stufe mehr als die anderen (' + spitze + '), kaufbar und wirksam; auch die elfte Stufe hat einen Preis', spitze === '6/5,7/6,9/8,11/10' && k7.ok && s.credits === 0 && k8.why === 'max' && gen() > e6 && SP.attrCost(10) === 100000 && SP.attrMax('vanguard', 'cd') === 0);
    SP.newShip('aegis'); s.ships.aegis.attrs.energy = 11 * SP.ATTR_PTS; s.ships.aegis.attrs.hull = 11 * SP.ATTR_PTS; const st1 = SP.exportSave();
    const lad = SP.importSave(st1) && SP.fitAt('phantom', 'gen', 0) === 'energie:6' && SP.save.ships.phantom.attrs.energy === 21 && SP.save.ships.aegis.attrs.energy === 33 && SP.save.ships.aegis.attrs.hull === 30;
    s = SP.save; SP.LEVELS.forEach(function (l) { s.completed[l.id] = true; }); SP.devFit('phantom', { boost: 2, gen: 1, cooler: 1, tractor: 1 }, 4, 4); const fund = SP.gearFind(1e6, 1);
    ok('A Spielstand behält Stufe 6 und die höhere Energie; ein Fund hebt den Generator nie über Stufe 4', lad && fund === null && SP.fitAt('phantom', 'gen', 0) === 'energie:4');
    s.credits = 1e6; SP.ui.show('werkstatt'); SP.ui.wsTab('geraete'); const zg =function () { return (q('#ws-detail') || {}).textContent || ''; }, G1 = '.gsock[data-kind="gen"]';
    const o1 = tap(G1) && /Level 4\/6/.test(zg()) && /Level 5 · \D*16\D?000/.test(zg()) && tap('#ws-detail [data-act="gearUp"]') && /Level 5\/6/.test(zg()) && tap('#ws-detail [data-act="gearUp"]') && /Level 6\/6/.test(zg()) && /Top level/.test(zg());
    ok('A Oberfläche: Blatt des Generators zeigt Stufe 5 und 6 mit Preis, danach „Top level“' + (o1 ? '' : ': ' + zg().slice(0, 200)), o1);

    /* Werkbank: Was nicht geht, ist vorher gesperrt; was geht, aber noch unbekannt ist, verrät nichts; Bekanntes ist abgehakt */
    SP.resetSave(); s = SP.save; s.inv = { 'laser:1': 2, 'gewehr:1': 1, 'blase:1': 1, 'puls:1': 1, 'streu:2': 1 }; s.slots = s.slots.map(function () { return null; }); s.recipes = { photon: 1 };
    SP.ui.show('werkstatt'); SP.ui.bench.set('laser:1', null); SP.ui.wsTab('werkbank');
    const tile = function (k) { const e = q('.b-grid [data-arg="' + k + '"]'), z = e && e.querySelector('.t-weiss'); return e ? (e.classList.contains('nix') ? 'dunkel ' : '') + (z ? z.textContent : '') : null; };
    const grid = q('.b-grid');
    ok('W Werkbank: eine unbekannte Kombination sieht nur unbekannt aus, eine unmögliche ist gesperrt, eine bekannte abgehakt [' + ['gewehr', 'streu', 'blase', 'laser', 'puls'].map(tile).join('|') + ']', !!grid && tile('gewehr') === '' && tile('streu') === '' && tile('blase') === '✓' && /✕/.test(tile('laser') + tile('photon') + tile('puls')) === ['laser', 'photon', 'puls'].some(function (id) { return !SP.fusionOf('laser', id) && id !== 'laser'; }));
    SP.ui.bench.set(null, null); SP.ui.bench.shop('waffen');

    SP.ui.wsTab('lager'); SP.ui.show('menu'); SP.resetSave();
  });
})();
