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
    ok('B neuer Spielstand: Schnellfeuer in der Hauptfassung, Kanone daneben, keine Pistole im Katalog, beim Händler oder als Drop', SP.START_WEAPON === 'kanone' && Object.keys(SP.save.inv).join() === 'kanone:1,lader:1' && SP.save.slots[0] === 'kanone:1' && SP.save.slots[1] === 'lader:1' &&
      !SP.has(M, 'pistole') && act.buyWeapon('pistole').ok === false && M.blase.unlock === 0 && M.blase.price === 500);
    ok('B Energieblase hat Trefferprofil und Hitze der früheren Pistole', near(w0.dmg, B.dmg * 3.7) && near(w0.rate, B.rate * 0.37) && Math.abs(w0.heat - SP.HEAT.bullet * 2.7 * 1.11) < 0.1 && w0.explode > 0);
    ok('B die Energieblase lässt sich mit jeder anderen Basiswaffe fusionieren', bases.filter(function (b) { return b !== 'blase'; }).every(function (b) {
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
        return s.inv[b] === 5 && s.inv['laser:1'] === 1 && Object.keys(s.inv).length === 2 && s.slots.join() === [b, b, '', 'laser:1', '', '', '', b].join() &&   // sechs Einträge = alte Liste: die Kanzel zieht von Eintrag 5 in Eintrag 7 (SP.plaetzeAlt)
          s.ships.vanguard.slots.join() === ['', b, '', '', '', '', '', ''].join() && s.ships.aegis.slots.join() === [b, '', b, '', b, '', '', b].join();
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
    const v2 = load({ v: 2, modules: { pistole: 2, blase: 1, laser: 3 }, slots: ['pistole', 'laser', 'blase'] }) && n('blase:2') === 1 && n('blase:1') === 1 && n('laser:3') === 1 && SP.save.slots.slice(0, 3).join() === 'blase:2,laser:3,';
    ok('B v3 unter dem früheren Schlüssel (auch zweimal geladen) und v2 mit Waffenliste', old && v2);
    let safe = true;
    try {
      const st = SP.shipStats('vanguard');
      safe = SP.buildWeapon('pistole:3').id === 'blase' && SP.loadout(['pistole:2'], st)[0].key === 'blase:2' && SP.loadout([], st)[0].id === SP.START_WEAPON && SP.combine('pistole:1', 'streu:1').id === 'schrot' && SP.sellValue('pistole:1') > 0 &&
        SP.quote({ make: 'pistole:1' }).key === 'blase:1' && !SP.equip('pistole:9') && SP.game.sys.armOf('pistole:2').w.id === 'blase' && SP.gegnerDrop('pistole:1', 1).id === 'blase' && act.sell('pistole:7').ok === false;
    } catch (e) { safe = false; }
    ok('B ein alter Verweis auf die Pistole stürzt nirgends ab', safe);

    /* ---------- Träger, Rohstoffe, Formgeber ---------- */
    const RAW = ['flamme', 'blitz', 'eis', 'licht'], CAR = ['blase', 'kanone', 'strahl', 'stoss'], FORM = ['streu', 'gewehr', 'welle', 'drohne', 'lader', 'gummi'], fo = SP.fusionOf, w1 = function (id) { return SP.buildWeapon(id + ':1'); };
    const art = function (a) { return bases.filter(function (b) { return M[b].art === a; }).sort().join(); };
    ok('B jede Basiswaffe hat eine Art', art('roh') === RAW.slice().sort().join() && art('traeger') === CAR.slice().sort().join() && art('form') === FORM.slice().sort().join());
    const val = function (id) { const w = w1(id); return w.dps + w.burn; }, car = val('blase');
    const weak = RAW.concat(FORM).filter(function (id) { return id !== 'lader' && val(id) > car * (M[id].art === 'roh' ? 0.2 : 0.36); });
    ok('B Rohstoffe sind allein nutzlos, Formgeber höchstens ein Drittel eines Trägers, außer der Kanone (Startwaffe)' + (weak.length ? ': ' + weak.map(function (i) { return i + ' ' + Math.round(val(i)); }).join() : ''), !weak.length);
    const lack = [];   // verglichen ohne den Startzuschlag des Trägers (Feld start): Er gilt nur der einzelnen Waffe auf den unteren Stufen
    CAR.forEach(function (c) { RAW.concat(FORM).forEach(function (x) { const id = fo(c, x); if (!id) lack.push(c + '+' + x + ' fehlt'); else if (!M[id].m.charge && id !== 'flammenwerfer' && val(id) * Math.max(1, 1 + (M[id].m.chain || 0) * 0.6) < val(c) / (M[c].start || 1) * 1.05 && !M[id].m.homing && !M[id].m.fern && !M[id].m.pierce) lack.push(id + ' ' + Math.round(val(id)) + ' < ' + Math.round(val(c))); }); });
    ok('B jeder Träger nimmt jeden Rohstoff und Formgeber und wird dabei stärker' + (lack.length ? ': ' + lack.join(', ') : ''), !lack.length);
    ok('B Rohstoffe: Raketen, Flammenwerfer, Elektroschuss, Photonengeschoss, Laser; auch Formgeber nehmen jeden; zwei Rohstoffe allein ergeben nichts', fo('flamme', 'blase') === 'explosiv' && fo('flamme', 'strahl') === 'flammenwerfer' && fo('blitz', 'blase') === 'elektroschuss' && fo('licht', 'blase') === 'photon' && fo('licht', 'strahl') === 'laser' && fo('licht', 'kanone') === 'puls' &&
      RAW.every(function (r) { return RAW.every(function (x) { return !fo(r, x); }) && FORM.every(function (x) { return fo(r, x); }); }) && fo('flammenwerfer', 'gewehr') === 'lanze' && fo('flammenwerfer', 'blase') === 'explosiv');
    const seen = {}, twins = [], all = Object.keys(M);
    all.forEach(function (id) { const k = JSON.stringify(Object.keys(M[id].m).sort().map(function (x) { const v = M[id].m[x]; return x + (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v); }).concat(w1(id).aimR || 0)); if (seen[k]) twins.push(seen[k] + '=' + id); seen[k] = id; });
    ok('B keine zwei der ' + all.length + ' Waffen haben dasselbe Profil' + (twins.length ? ': ' + twins.join(', ') : ''), !twins.length);

    ok('B Zerlegen und Verkaufen bringen nie mehr, als der Bau gekostet hat', all.every(function (id) {
      if (!M[id].from) return true;
      const r = SP.fusionRoutes(id)[0];
      return SP.baseCost(r[0]) + SP.baseCost(r[1]) === SP.baseCost(id) && r[0] !== r[1];
    }));

    /* Umwandlung: alter Flammenwerfer, Gutschrift für ausgerüstete Formgeber, beides genau einmal */
    const bad2 = [];
    for (let l = 1; l <= SP.WEAPON_MAX_LVL; l++) ups.forEach(function (u) {
      const a = SP.key('flamme', l, u[0], u[1]), z = SP.key('flammenwerfer', l, u[0], u[1]), inv = { 'blase:1': 1 };
      inv[a] = 3;
      const right = function () { const s = SP.save; return s.inv[z] === 3 && !s.inv[a] && s.slots[0] === z && s.slots[SP.CO_SLOT] === z && s.ships.vanguard.slots[1] === z && SP.knows('flammenwerfer') && s.arch === 1; };
      if (!load({ v: 4, eco: 1, refunded: 1, ship: 'corsair', inv: inv, slots: [a, null, null, null, null, a], ships: { corsair: { eq: { copilot: 1 } }, vanguard: { slots: [null, a, null, null, null, null] } } }) || !right()) { bad2.push(a); return; }
      const one = SP.exportSave(); SP.importSave(one); if (SP.exportSave() !== one || !right()) bad2.push(a + ' zweites Laden');
    });
    ok('B alte Flammenwerfer bleiben Flammenwerfer samt Stufe und Upgrades' + (bad2.length ? ': ' + bad2.slice(0, 4).join(' | ') : ''), !bad2.length);
    SP.invAdd('flamme', 2, 1); SP.importSave(SP.exportSave());
    ok('B der Rohstoff Feuer bleibt beim nächsten Laden Feuer', n('flamme:2') === 1);
    load({ v: 4, eco: 1, refunded: 1, ship: 'vanguard', inv: { 'streu:3': 2, 'lader:1': 1, 'rail:2': 1, 'kanone:4': 1 }, slots: ['streu:3', 'streu:3', 'rail:2'], ships: { vanguard: {}, corsair: { slots: ['streu:3', 'kanone:4', 'lader:1', null, null, null] } } });
    const g1 = n('blase:3') === 2 && n('blase:1') === 1 && n('blase:4') === 0 && SP.gifted === 3 && SP.giftText() !== '' && n('streu:3') === 2;
    SP.importSave(SP.exportSave());
    ok('B je ausgerüstetem Formgeber liegt einmalig eine Energieblase gleicher Stufe im Lager', g1 && n('blase:3') === 2 && n('blase:1') === 1 && SP.gifted === 0 && SP.giftText() === '');

    /* Einstieg: nach dem ersten, gescheiterten Flug ist etwas zu kombinieren */
    let first = true;
    for (let i = 0; i < 60; i++) { SP.resetSave(); const r = act.missionEnd({ idx: 0, win: false, credits: 0 }); first = first && !!r.gift && SP.hasPair() && !act.missionEnd({ idx: 0, win: false, credits: 0 }).gift; }
    ok('B nach dem ersten Flug, auch gescheitert, gibt es ein Paar zum Fusionieren', first);

    /* Flug: Elektro springt und hält fest, Eis friert ein, Bosse nur kurz, Rohstoffe reichen nicht über das Schiff hinaus */
    const G = SP.game, fly = function (id, f) { SP.save.ship = 'vanguard'; G.setTestMods([id]); G.testLvl(1); G.start('test'); const D = G.dev(); D.S.enemies.length = 0; D.S.spT = 1e9; try { return f(D, D.S, G.sys); } finally { G.stop(); G.setTestMods([]); } };
    const foe = function (S, sys, x, y, boss) { const e = sys.spawnEnemy('panzer', x, y); e.hp = e.maxhp = 1e6; e.def = Object.assign({}, e.def, { speed: 0, ai: 'straight', fire: null }); e.arm = null; if (boss) e.boss = true; return e; };
    const zap = fly('elektroschuss', function (D, S, sys) {
      const a = foe(S, sys, S.p.x, S.p.y - 150), b = foe(S, sys, S.p.x + 90, S.p.y - 190), far = foe(S, sys, 20, 40);
      let held = 0; for (let i = 0; i < 90 && a.hp === a.maxhp; i++) D.update(1 / 60);
      SP.gfx.render(); const zeichnet = S.funken.length > 0 && !S.arcs;   // S.arcs gehört dem Skill Entladung
      const hit = zeichnet && a.hp < a.maxhp, jump = b.hp < b.maxhp; for (let i = 0; i < 60; i++) { if (a.haltT > 0) held += 1 / 60; D.update(1 / 60); }
      return hit && jump && far.hp === far.maxhp && held > 0.4 && held < 0.8 && !(b.haltT > 0);
    });
    ok('B Elektroschuss trifft, springt sofort auf einen weiteren Gegner und hält das Ziel kurz fest', zap);
    const ice = fly('frostkugel', function (D, S, sys) {
      const e = foe(S, sys, 100, 100), o = { frost: 2 }; sys.strike(o, e, 1); const cold = e.coldT > 0 && !(e.haltT > 0) && sys.flow(e, 0.01) < 0.01; sys.strike(o, e, 1);
      const frozen = e.haltT > 0 && sys.flow(e, 0.01) === 0; for (let i = 0; i < 200; i++) sys.flow(e, 0.01); sys.strike(o, e, 1); sys.strike(o, e, 1); return cold && frozen && !(e.haltT > 0);
    });
    const boss = fly('frostkugel', function (D, S, sys) {
      const e = { def: {}, boss: true }; for (let i = 0; i < 10; i++) sys.strike({ frost: 2, hold: 0.6 }, e, 1);
      const t = e.haltT, imm = e.haltImm; for (let i = 0; i < 100; i++) sys.flow(e, 0.01); sys.strike({ hold: 0.6 }, e, 1); return t <= 0.25 && e.haltBy === 'blitz' && imm > 4 && !(e.haltT > 0) && sys.flow(e, 0.01) > 0.005;
    });
    ok('B Eis bremst, friert beim zweiten Treffer ein und danach eine Weile nicht wieder; Bosse nur kurz und mit Abklingzeit', ice && boss);
    ok('B rohe Stoffe wirken nur am eigenen Schiff', RAW.every(function (id) { return fly(id, function (D, S, sys) { const e = foe(S, sys, S.p.x, S.p.y - 90); for (let i = 0; i < 120; i++) D.update(1 / 60); return e.hp === e.maxhp && !S.pb.length; }); }) &&
      fly('flamme', function (D, S, sys) { const e = foe(S, sys, S.p.x + 40, S.p.y); for (let i = 0; i < 60; i++) D.update(1 / 60); return e.hp < e.maxhp; }));
    {
    /* ---------- Fusionen aus vier Basiswaffen ---------- */
    const all = Object.keys(M), four = all.filter(function (id) { return M[id].from && !M[id].einzel && M[id].from.length === 4; }), fo = SP.fusionOf, Q = 'streu_blase_flamme_drohne';
    const w4 = SP.buildWeapon(Q + ':1'), w3 = SP.buildWeapon('blase_flamme_drohne:1');
    { const such = SP.weaponIds().filter(function (id) { return SP.buildWeapon(id + ':1').homing; }), roh = function (id) { return B.dmg * (M[id].m.dmg || 1); }, schief = such.filter(function (id) { return Math.abs(SP.buildWeapon(id + ':1').dmg / roh(id) - SP.SUCH_SCHADEN) > 1e-6; });
      ok('B jede Waffe mit lenkenden Geschossen trägt denselben Faktor SP.SUCH_SCHADEN, gerade Waffen nicht (' + such.length + ' Waffen)' + (schief.length ? ': ' + schief.slice(0, 4).join(', ') : ''), such.length > 100 && SP.SUCH_SCHADEN < 1 && SP.SUCH_SCHADEN >= 0.7 && !schief.length && near(SP.buildWeapon('kanone:1').dmg, roh('kanone') * M.kanone.start) && near(SP.buildWeapon('blase:1').dmg, roh('blase'))); }
    ok('B Such-Explosivgeschosse + Streulauf = zielsuchende Raketen im Fächer', fo('blase_flamme_drohne', 'streu') === Q && w4.homing && w4.explode > 0 && w4.burn > 0 && w4.count === 3 && w4.arc > 0.2 && w4.dps > w3.dps * 1.03 && w4.dps > SP.buildWeapon('blase:1').dps && w4.dps < w3.dps * 2.2);
    ok('B dieselbe Waffe auf jedem Weg: aus jedem Dreier und dem Rest, aus zwei Zweiern', fo('streubomben', 'drohne') === Q && fo('streu_flamme_drohne', 'blase') === Q && fo('streu_blase_drohne', 'flamme') === Q && fo('explosiv', 'streu_drohne') === Q && fo('schrot', 'flamme_drohne') === Q && fo('feuersturm', 'blase_drohne') === Q);
    const wrong = [];
    four.forEach(function (id) {
      const r = SP.fusionRoutes(id);
      const sum = function (p) { return SP.baseCost(p[0]) + SP.baseCost(p[1]); };
      if (!r.length || sum(r[0]) !== SP.baseCost(id) || !r.every(function (p) { return fo(p[0], p[1]) === id && fo(p[1], p[0]) === id; })) wrong.push(id);
    });
    ok('B ' + four.length + ' Vierer: jeder Weg führt zur selben Waffe, jede Zutat gibt es' + (wrong.length ? ': ' + wrong.slice(0, 5).join(', ') : ''), four.length > 100 && !wrong.length);
    const seen = {}, twins = [];
    all.forEach(function (id) { const k = JSON.stringify(Object.keys(M[id].m).sort().map(function (x) { const v = M[id].m[x]; return x + (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v); }).concat(SP.buildWeapon(id + ':1').aimR || 0, !!M[id].rainbow)); if (seen[k]) twins.push(seen[k] + '=' + id); seen[k] = id; });
    ok('B keine zwei der ' + all.length + ' Waffen haben dasselbe Profil' + (twins.length ? ': ' + twins.join(', ') : ''), !twins.length);
    /* Fund: bauen, zerlegen, Spielstand, Händler */
    SP.resetSave(); SP.save.inv = { 'blase_flamme_drohne:2': 1, 'streu:2': 1, 'blase:1': 1 }; SP.save.recipes = {};
    const known0 = SP.knownRecipes().length, total = SP.recipeList().length, c4 = act.craft('blase_flamme_drohne:2', 'streu:2');
    ok('B Vierer bauen: entdeckt, getrennt gezählt, nie im Angebot', c4.ok && c4.fresh && c4.key === Q + ':2' && SP.knows(Q) && SP.knownFinds().join() === Q && SP.knownRecipes().length === known0 && total < 450 && SP.recipeList().indexOf(Q) < 0 && SP.offer().every(function (id) { return !SP.isFind(id); }));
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
        const D = G.dev(), S = D.S; const zahl = function () { return S.pb.filter(function (b) { return !b.splitter; }).length; }; let fired = false, prev = 0;
        const e = G.sys.spawnEnemy('drone', S.p.x, S.p.y - 120); e.hp = e.maxhp = 1e7;
        S.weapons[0].fireT = Math.min(S.weapons[0].fireT, 0.05);
        for (let i = 0; i < 24; i++) {
          if (S.weapons[0].ready) S.weapons[0].trig = true;
          D.update(1 / 60); if (S.pb.length || S.beams.length || S.fronts.length || (S.rails && S.rails.length)) fired = true;
          if (!S.weapons[0].charge && S.weapons[0].form !== 'flame' && zahl() - prev > most) most = zahl() - prev; prev = zahl();
        }
        if (!fired || !(S.p.heat >= 0)) crash.push(id + ':' + l);
      } catch (err) { crash.push(id + ':' + l + ' ' + err.message); }
      G.stop();
    }); });
    G.setTestMods([]); G.testLvl(1);
    ok('B alle Vierer fliegen auf Stufe 1 und 9, höchstens ' + SP.SALVE.draw + ' Geschosse je Salve' + (crash.length ? ': ' + crash.slice(0, 4).join(' | ') : ' (' + most + ')'), !crash.length && most <= SP.SALVE.draw * 1 + 0);
    }
    /* Streulauf: höchstens 9 fliegende Geschosse bzw. Strahlen je Salve; zusammen stehen sie für alle Schüsse */
    let off = '';
    ['streu', 'flak', 'prisma', 'streu_blase_flamme_drohne'].forEach(function (id) { [1, 4, 5, 10].forEach(function (l) {
      SP.game.setTestMods([id]); SP.game.testLvl(l); SP.game.start('test');
      const D = SP.game.dev(), w = D.S.weapons[0]; let list;
      if (w.rail) { D.shoot(w); list = D.S.rails; } else if (w.form === 'beam') { D.update(1 / 60); list = D.S.beams; } else { D.S.pb.length = 0; D.shoot(w); list = D.S.pb; }
      if (list.length > SP.SALVE.draw || list.reduce(function (a, b) { return a + b.n; }, 0) !== w.count) off += ' ' + id + ':' + l + '=' + list.length;
      SP.game.stop();
    }); });
    SP.game.setTestMods([]); SP.game.testLvl(1);
    ok('B Streulauf bis Stufe 10: höchstens ' + SP.SALVE.draw + ' fliegende Geschosse je Salve, zusammen alle Schüsse' + off, !off);
    /* Railgun: drei Gegner hintereinander, jeder genau ein Treffer, alle gleich; die Spur danach schadet nicht */
    const rg = function (id) {
      SP.game.setTestMods([id]); SP.game.testLvl(1); SP.game.start('test');
      const D = SP.game.dev(), S = D.S, w = S.weapons[0], x = S.p.x + w.mx, y = S.p.y + w.my; S.enemies.length = 0;
      const put = function (dy) { const e = D.spawnEnemy('panzer', x, y - dy); e.hp = e.maxhp = 1e6; return e; }, lost = function (e) { return e.maxhp - e.hp; };
      const row = [put(120), put(260), put(400)];
      if (w.charge) { w.fireT = 0; w.ready = true; w.trig = true; } else w.fireT = 0.001;
      D.update(1 / 60); D.update(1 / 60);
      w.on = false; w.trig = false; const first = row.map(lost), late = put(200);
      let seen = 0; for (let i = 0; i < 60; i++) { late.x = x; late.y = y - 200; w.ready = false; w.fireT = 9; D.update(1 / 60); if (S.t < S.rails[0].t0 + S.rails[0].life) seen++; }
      const o = { hit: first, want: w.dmg * (1 + w.crit), same: row.every(function (e, i) { return lost(e) === first[i]; }), late: lost(late), seen: seen, beams: S.beams.length, pb: S.pb.length };
      SP.game.stop(); SP.game.setTestMods([]); return o;
    };
    const r1 = rg('rail'), r2 = rg('gewehr_laser_lader'), nah = function (a, b) { return Math.abs(a - b) < 1e-6 * Math.max(1, b); };
    const proj = Object.keys(SP.MODULES).filter(function (id) { const f = SP.MODULES[id].m.form || 'bullet'; return f === 'bullet' || f === 'orb' || f === 'front'; }), tabu = function (hex) { const q = SP.hueOf(hex); return q.d > 14 && (q.h < 14 || q.h > 24 && q.h < 94 || q.h > 291); };
    const gelb = proj.filter(function (id) { const d = SP.MODULES[id]; const q = SP.hueOf(d.color); return [d.color, d.c2, d.c3].some(tabu) || (SP.partsOf(id).indexOf('flamme') >= 0 && q.d > 14 && q.h > 24 && q.h < 169); }), schiff = Object.keys(SP.SHIPS).filter(function (id) { return tabu(SP.shotColor(SP.SHIPS[id].color)); });
    ok('G keines der ' + proj.length + ' eigenen Projektile ist golden, rot oder magenta, auch nicht in Kern und Spur' + (gelb.length ? ': ' + gelb.slice(0, 5).join(', ') : ''), proj.length > 300 && !gelb.length && !schiff.length && tabu('#ffd84d') && tabu('#ff2e5e') && !tabu('#ff6a1f'));
    /* Such-Wellen-Waffen: großer Ausschlag im Anflug, läuft vor dem Ziel zusammen und trifft */
    const bahn = function (id) { return fly(id, function (D, S) {
      const p = S.p, w = S.weapons[0], e = D.spawnEnemy('panzer', p.x, Math.max(70, p.y - 460)); e.hp = e.maxhp = 1e6; S.pb.length = 0; w.fireT = 9; D.shoot(w);
      const l = S.pb.slice(), y = e.y, x = e.x; let far = 0; w.fireT = 9; l.forEach(function (b) { b.nah = 1e9; });
      for (let k = 0; k < 150; k++) { e.x = x; e.y = y; w.fireT = 9; D.update(1 / 60); l.forEach(function (b) { if (S.pb.indexOf(b) >= 0) far = Math.max(far, Math.abs(b.ox || 0)); b.nah = Math.min(b.nah, Math.hypot(b.x - x, b.y - y) - b.r - Math.hypot(b.vx, b.vy) / 60); }); S.eb.length = 0; }
      return { far: far, hit: l.length > 0 && l.every(function (b) { return b.nah <= e.r + b.r; }) };
    }); };
    const sw = ['welle_drohne', 'kanone_flamme_welle_drohne', 'blase_welle_drohne', 'gewehr_welle_drohne', 'laser_blase_welle_drohne'].map(bahn);
    ok('G Such-Wellen-Waffen schlagen im Anflug mindestens 35 Pixel aus und treffen trotzdem alle: ' + sw.map(function (q) { return Math.round(q.far) + (q.hit ? '' : ' daneben'); }).join(', '), sw.every(function (q) { return q.far >= 35 && q.hit; }));
    const bunt = Object.keys(SP.MODULES).filter(function (id) { const d = SP.MODULES[id]; return d.gen && SP.fusionRoutes(id).some(function (r) { return r.some(function (z) { const m = SP.MODULES[z]; return m.color === d.color && m.c2 === d.c2; }); }); });
    ok('G erzeugte Fusionen sehen anders aus als jede ihrer Zutaten' + (bunt.length ? ': ' + bunt.slice(0, 5).join(', ') : ''), !bunt.length);
    ok('G Railgun: drei Gegner hintereinander bekommen je genau einmal denselben vollen Schaden, auch als Superwaffe', [r1, r2].every(function (q) { return q.want > 20 && q.hit.every(function (d) { return nah(d, q.want); }) && q.same && !q.beams && !q.pb; }));
    ok('G Railgun: die Spur bleibt sichtbar und schadet einem hineinfliegenden Gegner nicht', [r1, r2].every(function (q) { return q.seen >= 59 && q.late === 0; }));
    const rw = SP.buildWeapon('rail:1'), rail = Object.keys(M).filter(function (id) { return SP.buildWeapon(id + ':1').rail; });
    ok('G alle ' + rail.length + ' Waffen auf der Railgun schießen einzeln (' + SP.RAIL.rate + ' je Sekunde), die übrigen Strahlen nicht', nah(rw.rate, SP.RAIL.rate) && rail.indexOf('prisma') >= 0 && rail.indexOf('sonnenlanze') >= 0 && rail.every(function (id) { const w = SP.buildWeapon(id + ':1'); return w.burst === 0 && !w.explode && !SP.traitsOf(id).v.dauer && SP.traitsOf(id).v.tempo === 3; }) && !SP.buildWeapon('laser:1').rail && !SP.buildWeapon('zielstrahl:1').rail);
    /* Eigenschaften: jede schießende Waffe hat welche, keine zwei desselben Trägers sind gleich; Anzeige und Fusionsergebnis */
    const E = SP.EIGEN.liste, ids = Object.keys(M).filter(function (id) { return M[id].m.form !== 'aura'; }), tw = SP.twins(ids.filter(function (id) { return !SP.isFind(id); })).concat(SP.twins(ids, 1));
    ok('E alle ' + ids.length + ' schießenden Waffen haben Eigenschaften', ids.every(function (id) { const v = SP.traitsOf(id).v; return Object.keys(v).length > 0 && Object.keys(v).every(function (t) { return E[t] && v[t] >= 1 && v[t] <= 3 && E[t].text[v[t] - 1]; }); }));
    ok('E keine zwei Waffen desselben Trägers sind gleich, unter den Rezepten liegen überall mindestens zwei Punkte dazwischen' + (tw.length ? ': ' + tw.slice(0, 4).map(function (x) { return x[0] + '=' + x[1]; }).join(', ') : ''), !tw.length);
    const same = []; let ways = 0;
    Object.keys(M).forEach(function (id) { SP.fusionRoutes(id).forEach(function (r) { ways++; if (r.some(function (z) { const d = SP.traitDiff(z + ':1', id + ':1'); return !d.length && d.schuesse[1] <= d.schuesse[0]; })) same.push(r.join('+') + '=' + id); }); });
    ok('E jede der ' + ways + ' Fusionen kann gegenüber jeder ihrer Zutaten etwas Neues' + (same.length ? ': ' + same.slice(0, 4).join(', ') : ''), ways > 1000 && !same.length);
    const lost = [], teuer = []; let pairs = 0;
    const ohne = {}; Object.keys(SP.SIGNATUR).forEach(function (b) { const q = SP.SIGNATUR[b]; ohne[q.key.split(':')[0]] = q.ohne || []; });
    Object.keys(M).forEach(function (a, i, L) { for (let j = i + 1; j < L.length; j++) {
      const b = L[j], id = SP.fusionOf(a, b);
      if (!id) continue;
      pairs++;
      if (SP.fusionOf(b, a) !== id) teuer.push(a + '|' + b);
      if (SP.baseCost(a) + SP.baseCost(b) < SP.baseCost(id) - 1e-6) teuer.push(a + '+' + b);   // sonst brächte Zerlegen mehr heraus, als hineinging
      [a, b].forEach(function (z) { SP.traitLost(z, id).forEach(function (t) { if (!ohne[id] || ohne[id].indexOf(t) < 0) lost.push(z + '>' + id + ' ' + t); }); });
    } });
    ok('E keine der ' + pairs + ' möglichen Paarungen verliert eine Eigenschaft ihrer Zutaten' + (lost.length ? ': ' + lost.length + ', ' + lost.slice(0, 4).join(', ') : ''), pairs > 10000 && !lost.length);
    ok('E jede Paarung geht in beiden Reihenfolgen, und keine ist billiger als ihr Ergebnis' + (teuer.length ? ': ' + teuer.slice(0, 4).join(', ') : ''), !teuer.length);
    ok('E Suche und Welle verbinden sich mit allem, Gemeinsames zählt einmal; Feuer gegen Eis bleibt aus', SP.fusionOf('kanone_flamme_drohne', 'welle') === 'kanone_flamme_welle_drohne' && SP.fusionOf('kanone_flamme_welle', 'drohne') === 'kanone_flamme_welle_drohne' && SP.fusionOf('lader', 'welle') === 'welle_lader' &&
      SP.fusionOf('rail', 'splitter') === 'prisma' && SP.fusionOf('laser', 'eis') === 'laser_eis' && SP.fusionOf('gewehr', 'eis') === 'gewehr_eis' && SP.fusionOf('flammenwerfer', 'eis') === null && SP.fusionOf('streu', 'splitter') === null);
    /* Geerbtes wirkt im Flug: Photonengeschoss explodiert, der Impulslauf durchschlägt */
    const erbt = function (id) { SP.game.setTestMods([id]); SP.game.testLvl(1); SP.game.start('test'); const D = SP.game.dev(), w = D.S.weapons[0]; D.S.pb.length = 0; D.shoot(w); const b = D.S.pb[0]; const q = { ex: b.explode, p: b.pierce, r: b.r }; SP.game.stop(); SP.game.setTestMods([]); return q; };
    ok('E geerbte Eigenschaften stecken im fliegenden Geschoss: Photonengeschoss explodiert, Super-Energieblase mit Schnellfeuer durchschlägt', erbt('photon').ex >= SP.ERBE.expl.explode && erbt('photon').p > 2 && SP.buildWeapon('kanone_blase_lader:1').pierce > 0);
    const df = SP.traitDiff(['blase:1', 'licht:1'], 'photon:1'), ds = SP.traitDiff(['streu:4', 'streu:4'], 'streu:5');
    ok('E Fusion nennt, was dazukommt: Photonengeschoss + Durchschlag ●●●; Streulauf bekommt mehr Schüsse', df.some(function (x) { return x.id === 'durch' && x.von === 0 && x.zu === 3; }) && ds.schuesse.join() === '9,11' && /\+ more shots/.test(SP.ui.h.traitNews(['streu:4', 'streu:4'], 'streu:5')));
    ok('E Kachel zeigt höchstens drei Symbole, das Blatt alle, Rohstoffe das Wort', ids.every(function (id) { const c = function (h) { return h.split('class="eig"').length - 1; }; return c(SP.ui.h.traitTag(id + ':1')) <= 3 && c(SP.ui.traits(id + ':1')) === Object.keys(SP.traitsOf(id).v).length; }) && /Element/.test(SP.ui.h.traitTag('eis:1')));
    SP.resetSave(); SP.save.inv = { 'blase:1': 1, 'licht:1': 1 }; SP.save.recipes = {}; SP.ui.show('werkstatt'); SP.ui.bench.set('blase:1', 'licht:1'); SP.ui.wsTab('bank'); SP.ui.bench.set('blase:1', 'licht:1'); SP.ui.render();
    const box = document.querySelector('.bench');
    ok('E Unbekanntes verrät die Werkbank vor dem Bauen nicht', !!box && !box.querySelector('.eig-n') && !/Photon/.test(box.textContent)); SP.ui.show('menu');
    SP.resetSave();
  });
})();
