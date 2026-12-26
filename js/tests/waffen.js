/* Selbsttest der Waffen (?selftest=1, aufgerufen aus main.js): Startwaffe, Wirkung im Flug, Eigenschaften und Umwandlung alter Spielstände. Aufbau und Zusätze: js/tests/aufbau.js.
   t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function waffen(t) {
    const ok = t.ok, near = t.near, act = SP.act, CO = SP.CO_SLOT, M = SP.MODULES, B = SP.WEAPON_BASE;
    const n = function (k) { return SP.invCount(k); }, load = function (o) { return SP.importSave(JSON.stringify(o)); };

    /* ---------- Startwaffe ---------- */
    SP.resetSave();
    const w0 = SP.buildWeapon('blase:1');
    ok('B neuer Spielstand: Rapid Orb in der Hauptfassung, Orb Cannon daneben, keine Pistole im Katalog, beim Händler oder als Drop', SP.START_WEAPON === 'blase_kanone' && Object.keys(SP.save.inv).join() === SP.START_GEAR.join() && SP.save.slots.slice(0, 2).join() === SP.START_GEAR.join() &&
      !SP.has(M, 'pistole') && act.buyWeapon('pistole').ok === false && M.blase.unlock === 0 && M.blase.price === 500);
    ok('B Energieblase hat Trefferprofil und Hitze der früheren Pistole', near(w0.dmg, B.dmg * 3.7) && near(w0.rate, B.rate * 0.37) && Math.abs(w0.heat - SP.HEAT.bullet * 2.7 * 1.11) < 0.1 && w0.explode > 0);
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
      safe = SP.buildWeapon('pistole:3').id === 'blase' && SP.loadout(['pistole:2'], st)[0].key === 'blase:2' && SP.loadout([], st)[0].id === SP.START_WEAPON && SP.combine('pistole:1', 'streu:1').id === 'blase_streu' && SP.sellValue('pistole:1') > 0 &&
        SP.quote({ make: 'pistole:1' }).key === 'blase:1' && !SP.equip('pistole:9') && SP.game.sys.armOf('pistole:2').w.id === 'blase' && SP.gegnerDrop('pistole:1', 1).id === 'blase' && act.sell('pistole:7').ok === false;
    } catch (e) { safe = false; }
    ok('B ein alter Verweis auf die Pistole stürzt nirgends ab', safe);

    /* ---------- Profile ---------- */
    const all = Object.keys(M).filter(SP.istWaffe), fo = SP.fusionOf, seen = {}, doppelt = [];
    all.forEach(function (id) { const m = M[id].m, k = JSON.stringify(Object.keys(m).sort().map(function (x) { const v = m[x]; return x + (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v); }).concat(SP.buildWeapon(id + ':1').aimR || 0)); if (seen[k]) doppelt.push(seen[k] + '=' + id); seen[k] = id; });
    ok('B keine zwei der ' + all.length + ' Waffen haben dasselbe Profil' + (doppelt.length ? ': ' + doppelt.slice(0, 5).join(', ') : ''), !doppelt.length);
    ok('B Zerlegen und Verkaufen bringen nie mehr, als der Bau gekostet hat; jeder Weg führt zur selben Waffe', all.every(function (id) { return SP.fusionRoutes(id).every(function (r) { return SP.baseCost(r[0]) + SP.baseCost(r[1]) === SP.baseCost(id) && r[0] !== r[1] && fo(r[0], r[1]) === id && fo(r[1], r[0]) === id; }); }));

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
    ok('B das lose Element Feuer bleibt beim nächsten Laden Feuer', n('flamme:2') === 1);

    /* Einstieg: nach dem ersten, gescheiterten Flug ist etwas zu kombinieren */
    let first = true;
    for (let i = 0; i < 60; i++) { SP.resetSave(); const r = act.missionEnd({ idx: 0, win: false, credits: 0 }); first = first && !!r.gift && SP.hasPair() && !act.missionEnd({ idx: 0, win: false, credits: 0 }).gift; }
    ok('B nach dem ersten Flug, auch gescheitert, gibt es ein Paar zum Fusionieren', first);

    /* Flug: Elektro springt und hält fest, Eis friert ein, Bosse nur kurz */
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
    /* ---------- Fliegen: Waffen aller Größen ---------- */
    /* Fund: bauen, zerlegen, Spielstand, Händler */
    { const Q = 'blase_flamme_streu_drohne', D3 = 'blase_flamme_drohne';
      SP.resetSave(); SP.save.inv = { 'blase:1': 1, 'streu:2': 1 }; SP.save.inv[D3 + ':2'] = 1; SP.save.recipes = {};
      const known0 = SP.knownRecipes().length, total = SP.recipeList().length, c4 = act.craft(D3 + ':2', 'streu:2');
      ok('B Vierer bauen: entdeckt, getrennt gezählt, nie im Angebot', c4.ok && c4.fresh && c4.key === Q + ':2' && SP.knows(Q) && SP.knownFinds().join() === Q && SP.knownRecipes().length === known0 && total < 450 && SP.recipeList().indexOf(Q) < 0 && SP.offer().every(function (id) { return !SP.isFind(id); }));
      SP.importSave(SP.exportSave()); SP.save.credits = 90000; SP.save.completed = { 0: 1 };
      const q4 = SP.quote({ make: Q + ':1' }), b4 = act.build({ make: Q + ':1' });
      ok('B entdeckter Vierer übersteht das Laden und steht dauerhaft beim Händler', n(Q + ':2') === 1 && SP.knows(Q) && q4.ok && q4.price > 0 && b4.ok && n(Q + ':1') === 1);
      const u4 = act.unfuse(Q + ':2'), left = Object.keys(SP.save.inv).map(function (k) { return SP.parseKey(k).id; });
      ok('B Zerlegen eines Vierers gibt gültige Zutaten zurück', u4.ok && !n(Q + ':2') && SP.fusionRoutes(Q).some(function (r) { return left.indexOf(r[0]) >= 0 && left.indexOf(r[1]) >= 0; })); }
    /* Flug: jede zweite Waffe ab vier Teilen feuert, auf Stufe 1 und 9; die Salve bleibt klein */
    const crash = [], gross = all.filter(function (id, i) { return i % 2 && SP.teileZahl(id) >= 4 && !M[id].einzel; }); let most = 0;
    SP.save.ship = 'vanguard';
    gross.forEach(function (id, i) { const l = i % 2 ? 9 : 1;
      try {
        G.setTestMods([id]); G.testLvl(l); G.start('test');
        const D = G.dev(), S = D.S, zahl = function () { return S.pb.filter(function (b) { return !b.splitter; }).length; }; let fired = false, prev = 0;
        const e = G.sys.spawnEnemy('drone', S.p.x, S.p.y - 120); e.hp = e.maxhp = 1e7;
        S.weapons[0].fireT = Math.min(S.weapons[0].fireT, 0.05);
        for (let k = 0; k < 24; k++) {
          if (S.weapons[0].ready) S.weapons[0].trig = true;
          D.update(1 / 60); if (S.pb.length || S.beams.length || S.fronts.length || (S.rails && S.rails.length)) fired = true;
          if (!S.weapons[0].charge && S.weapons[0].form !== 'flame' && zahl() - prev > most) most = zahl() - prev; prev = zahl();
        }
        if (!fired || !(S.p.heat >= 0)) crash.push(id + ':' + l);
      } catch (err) { crash.push(id + ':' + l + ' ' + err.message); }
      G.stop();
    });
    G.setTestMods([]); G.testLvl(1);
    ok('B ' + gross.length + ' Waffen aus vier bis sechs Teilen fliegen auf Stufe 1 oder 9, höchstens ' + SP.SALVE.draw + ' Geschosse je Salve' + (crash.length ? ': ' + crash.length + ' ' + crash.slice(0, 4).join(' | ') : ' (' + most + ')'), gross.length > 300 && !crash.length && most <= SP.SALVE.draw);
    /* Streulauf: höchstens 9 fliegende Geschosse bzw. Strahlen je Salve; zusammen stehen sie für alle Schüsse */
    let off = '';
    ['blase_streu', 'blase_kanone_streu', 'strahl_licht_gewehr_streu', 'blase_flamme_streu_drohne'].forEach(function (id) { [1, 4, 5, 10].forEach(function (l) {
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
    const r1 = rg('rail'), r2 = rg('strahl_licht_gewehr_lader'), nah = function (a, b) { return Math.abs(a - b) < 1e-6 * Math.max(1, b); };
    const proj = all.filter(function (id) { const f = SP.MODULES[id].m.form || 'bullet'; return f === 'bullet' || f === 'orb' || f === 'front'; }), tabu = function (hex) { const q = SP.hueOf(hex); return q.d > 14 && (q.h < 14 || q.h > 24 && q.h < 94 || q.h > 291); };
    const gelb = proj.filter(function (id) { const d = SP.MODULES[id]; const q = SP.hueOf(d.color); return [d.color, d.c2, d.c3].some(tabu) || (SP.bausteine(id).indexOf('flamme') >= 0 && q.d > 14 && q.h > 24 && q.h < 169); }), schiff = Object.keys(SP.SHIPS).filter(function (id) { return tabu(SP.shotColor(SP.SHIPS[id].color)); });
    ok('G keines der ' + proj.length + ' eigenen Projektile ist golden, rot oder magenta, auch nicht in Kern und Spur' + (gelb.length ? ': ' + gelb.slice(0, 5).join(', ') : ''), proj.length > 300 && !gelb.length && !schiff.length && tabu('#ffd84d') && tabu('#ff2e5e') && !tabu('#ff6a1f'));
    /* Such-Wellen-Waffen: großer Ausschlag im Anflug, läuft vor dem Ziel zusammen und trifft */
    const bahn = function (id) { return fly(id, function (D, S) {
      const p = S.p, w = S.weapons[0], e = D.spawnEnemy('panzer', p.x, Math.max(70, p.y - 460)); e.hp = e.maxhp = 1e6; S.pb.length = 0; w.fireT = 9; D.shoot(w);
      const l = S.pb.slice(), y = e.y, x = e.x; let far = 0; w.fireT = 9; l.forEach(function (b) { b.nah = 1e9; });
      for (let k = 0; k < 150; k++) { e.x = x; e.y = y; w.fireT = 9; D.update(1 / 60); l.forEach(function (b) { if (S.pb.indexOf(b) >= 0) far = Math.max(far, Math.abs(b.ox || 0)); b.nah = Math.min(b.nah, Math.hypot(b.x - x, b.y - y) - b.r - Math.hypot(b.vx, b.vy) / 60); }); S.eb.length = 0; }
      return { far: far, hit: l.length > 0 && l.every(function (b) { return b.nah <= e.r + b.r; }) };
    }); };
    const sw = ['blase_welle_drohne', 'blase_flamme_kanone_welle_drohne', 'blase_gewehr_welle_drohne', 'blase_licht_welle_drohne', 'blase_kanone_welle_drohne'].map(bahn);
    ok('G Such-Wellen-Waffen schlagen im Anflug mindestens 35 Pixel aus und treffen trotzdem alle: ' + sw.map(function (q) { return Math.round(q.far) + (q.hit ? '' : ' daneben'); }).join(', '), sw.every(function (q) { return q.far >= 35 && q.hit; }));
    const bunt = all.filter(function (id) { const d = M[id]; return SP.fusionRoutes(id).some(function (r) { const m = M[r[0]]; return m.color === d.color && m.c2 === d.c2; }); });
    ok('G jede Waffe sieht anders aus als die, aus der sie entstand' + (bunt.length ? ': ' + bunt.length + ' ' + bunt.slice(0, 5).join(', ') : ''), !bunt.length);
    ok('G Railgun: drei Gegner hintereinander bekommen je genau einmal denselben vollen Schaden, auch als Superwaffe', [r1, r2].every(function (q) { return q.want > 20 && q.hit.every(function (d) { return nah(d, q.want); }) && q.same && !q.beams && !q.pb; }));
    ok('G Railgun: die Spur bleibt sichtbar und schadet einem hineinfliegenden Gegner nicht', [r1, r2].every(function (q) { return q.seen >= 59 && q.late === 0; }));
    const rw = SP.buildWeapon('rail:1'), rail = all.filter(function (id) { return SP.buildWeapon(id + ':1').rail; });
    ok('G alle ' + rail.length + ' Strahlwaffen mit Sniper schießen einzeln (' + SP.RAIL.rate + ' je Sekunde), die übrigen Strahlen nicht', nah(rw.rate, SP.RAIL.rate) && rail.indexOf('strahl_licht_gewehr_streu') >= 0 && rail.indexOf('strahl_gewehr') >= 0 && rail.every(function (id) { const w = SP.buildWeapon(id + ':1'); return w.burst === 0 && !w.explode && !SP.traitsOf(id).v.dauer && SP.traitsOf(id).v.tempo === 3; }) && !SP.buildWeapon('laser:1').rail);
    /* Eigenschaften: jede Waffe hat welche; Anzeige und Fusionsergebnis */
    const E = SP.EIGEN.liste, ohneNeu = [];
    ok('E alle ' + all.length + ' Waffen haben Eigenschaften', all.every(function (id) { const v = SP.traitsOf(id).v; return id === 'stoss_licht' || id === 'blase' || id === 'strahl' || (Object.keys(v).length > 0 && Object.keys(v).every(function (t) { return E[t] && v[t] >= 1 && v[t] <= 3 && E[t].text[v[t] - 1]; })); }));
    all.forEach(function (id) { SP.fusionRoutes(id).forEach(function (r) { if (r[1] === 'mini') return; const d = SP.traitDiff(r[0] + ':1', id + ':1'), a = SP.buildWeapon(r[0] + ':1'), b = SP.buildWeapon(id + ':1'); if (!d.length && d.schuesse[1] <= d.schuesse[0] && !(b.dps > a.dps * 1.1)) ohneNeu.push(r.join('+')); }); });
    ok('E jeder Baustein bringt der Waffe eine Eigenschaft oder mehr Schaden' + (ohneNeu.length ? ': ' + ohneNeu.length + ' ' + ohneNeu.slice(0, 5).join(', ') : ''), !ohneNeu.length);
    const df = SP.traitDiff(['blase:1', 'licht:1'], 'photon:1'), ds = SP.traitDiff(['blase_streu:4', 'blase_streu:4'], 'blase_streu:5');
    ok('E Fusion nennt, was dazukommt: Photonenrakete + Durchschlag ●●●; Scattergun bekommt mehr Schüsse', df.some(function (x) { return x.id === 'durch' && x.von === 0 && x.zu === 3; }) && ds.schuesse.join() === '9,11' && /\+ more shots/.test(SP.ui.h.traitNews(['blase_streu:4', 'blase_streu:4'], 'blase_streu:5')));
    ok('E Kachel zeigt höchstens drei Symbole, das Blatt alle, lose Elemente das Wort', all.every(function (id) { const c = function (h) { return h.split('class="eig"').length - 1; }; return c(SP.ui.h.traitTag(id + ':1')) <= 3 && c(SP.ui.traits(id + ':1')) === Object.keys(SP.traitsOf(id).v).length; }) && /Element/.test(SP.ui.h.traitTag('eis:1')));
    SP.resetSave(); SP.save.inv = { 'blase:1': 1, 'licht:1': 1 }; SP.save.recipes = {}; SP.ui.show('werkstatt'); SP.ui.bench.set('blase:1', 'licht:1'); SP.ui.wsTab('bank'); SP.ui.bench.set('blase:1', 'licht:1'); SP.ui.render();
    const box = document.querySelector('.bench');
    ok('E Unbekanntes verrät die Werkbank vor dem Bauen nicht', !!box && !box.querySelector('.eig-n') && !/Photon/.test(box.textContent)); SP.ui.show('menu');
    SP.resetSave();
  });
})();
