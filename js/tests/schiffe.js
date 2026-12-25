/* Selbsttest der Schiffe aus ships-more.js (?selftest=1, aufgerufen aus main.js): Daten, Gestalt, Besonderheiten,
   Freischaltung, Fähigkeiten, Spielstände und Hangar. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, near = t.near, tap = t.tap, act = SP.act, G = SP.game, D = SP.SHIPS, all = Object.keys(D);
    const ids = ['stilett', 'sammler', 'igel', 'falke', 'tandem', 'salamander', 'dynamo', 'schildwall'], q = function (x) { return document.querySelector(x); };
    const wipe = function () { SP.resetSave(); return SP.save; };
    const fly = function (id, inv) {
      const s = wipe(); SP.newShip(id); act.selectShip(id);
      if (inv) { s.inv = inv; Object.keys(inv).forEach(function (k, i) { if (i < D[id].slots) s.slots[i] = k; }); }
      G.start(0); const x = G.dev(); x.S.queue.length = 0; x.S.qi = 0; x.S.p.cd = 0; return x;
    };
    const run = function (x, sec) { for (let i = 0; i < sec * 60; i++) x.update(1 / 60); };
    const flat = function (o) { return o && typeof o === 'object' ? '{' + Object.keys(o).sort().map(function (k) { return k + ':' + flat(o[k]); }).join() + '}' : JSON.stringify(o); };   // Vergleich ohne Rücksicht auf die Reihenfolge der Felder
    let s;

    /* Daten */
    const num = ['price', 'slots', 'attrMax', 'hull', 'shield', 'speed', 'agile', 'regen', 'cool', 'dmg', 'rate', 'crit'].concat(SP.EQ_KINDS.map(function (k) { return SP.EQ_SLOT[k]; }));
    const bad = ids.filter(function (id) {
      const d = D[id];
      return !d || !num.every(function (k) { return isFinite(d[k]) && d[k] >= 0; }) || !/^#[0-9a-f]{6}$/.test(d.color) || !d.name || !d.role || !d.satz || !d.plus || !d.skill || !(d.skill.cd >= 5) || d.skill.desc.length < 30 || d.mounts.length !== d.slots ||
        !SP.EQ_KINDS.every(function (k) { return d[SP.EQ_SLOT[k]] <= 2 && (['repair', 'tractor', 'copilot'].indexOf(k) < 0 || d[SP.EQ_SLOT[k]] <= 1); });
    });
    ok('S Schiffsdaten vollständig, Fassungen höchstens so viele, wie ein Spielstand führt' + (bad.length ? ': ' + bad.join() : ''), !bad.length);
    const uniq = function (f) { return new Set(all.map(f)).size === all.length; };
    ok('S jedes Schiff hat eigene Farbe, eigenen Namen, eigene Anordnung der Waffen und eigenen Umriss', uniq(function (id) { return D[id].color; }) && uniq(function (id) { return D[id].name; }) &&
      uniq(function (id) { return JSON.stringify(D[id].mounts.map(function (m) { return [m.x, m.y, m.dir]; })); }) && uniq(function (id) { return SP.gfx.SHAPES[id].join(); }));
    ok('S kein Schiff überschreibt die Form eines Gegners', all.every(function (id) { return !SP.has(SP.ENEMIES, id) && !SP.has(SP.BOSSES, id); }));
    ok('S Stilett, Elster und Igel kosten höchstens so viel wie die Phantom, die übrigen gibt es nach drei Missionen', ids.slice(0, 3).every(function (id) { return D[id].price <= D.phantom.price && !D[id].unlock; }) && ids.slice(3).every(function (id) { return D[id].price > D.phantom.price && D[id].price < D.corsair.price && D[id].unlock === 3; }));
    /* Gestalt: Mündungen sitzen am Umriss (höchstens 5 Einheiten entfernt), der Trefferkreis liegt im Rumpf */
    const c = document.createElement('canvas').getContext('2d');
    const loose = ids.filter(function (id) {
      const P = SP.gfx.SHAPES[id], seg = function (x, y) { let m = 99; for (let i = 0; i < P.length; i += 2) { const j = (i + 2) % P.length, dx = P[j] - P[i], dy = P[j + 1] - P[i + 1], k = Math.max(0, Math.min(1, ((x - P[i]) * dx + (y - P[i + 1]) * dy) / (dx * dx + dy * dy || 1))); m = Math.min(m, Math.hypot(x - P[i] - dx * k, y - P[i + 1] - dy * k)); } return m; };
      SP.gfx.poly(c, P, 0, 0, 1, 0);
      return !c.isPointInPath(0, 0) || seg(0, 0) < Math.min(3.4, D[id].treff) || !D[id].mounts.every(function (m) { return c.isPointInPath(m.x, m.y) || seg(m.x, m.y) <= 5; });
    });
    ok('S Mündungen sitzen am Schiff, die Mitte des Trefferkreises liegt im Rumpf' + (loose.length ? ': ' + loose.join() : ''), !loose.length);
    let drawn = true; ids.forEach(function (id) { [1, 2.2, 6].forEach(function (z) { [0, 0.5].forEach(function (b) { try { SP.gfx.drawShip(c, id, 100, 80, z, 0.1, b); } catch (e) { drawn = false; } }); }); });
    ok('S alle Schiffe lassen sich in Flug, Hangar und Dock zeichnen', drawn && c.globalAlpha === 1 && c.globalCompositeOperation === 'source-over');

    /* Besonderheiten */
    s = wipe(); ids.concat(['corsair']).forEach(function (id) { SP.newShip(id); });
    const st = function (id) { return SP.shipStats(id); };
    ok('S Besonderheiten: Elster sammelt weiter, Tandem-Co-Pilot trifft doppelt, Dynamo, Vanguard und Salamander erzeugen mehr Strom, die anderen unverändert', near(st('sammler').reach, SP.PICKUP_REACH * 1.6) && near(st('tandem').coDmg, 2) && near(st('dynamo').energyGen, SP.ENERGY.gen * 1.6) &&
      near(st('vanguard').reach, SP.PICKUP_REACH) && near(st('corsair').coDmg, 1) && near(st('vanguard').energyGen, SP.ENERGY.gen * 2) && near(st('salamander').energyGen, SP.ENERGY.gen * 3.2) && near(st('corsair').energyGen, SP.ENERGY.gen));
    const L = function (id, keys) { return SP.loadout(keys, st(id), null, null, id); };
    const turm = L('igel', ['laser:1', 'kanone:1']).filter(function (w) { return w.art === 'turm'; })[0], seite = L('schildwall', ['blase:1', 'blase:1', 'blase:1']);
    ok('S Drehturm des Igels zielt selbst; Bollwerk feuert zu beiden Seiten, Tandem nach hinten', !!turm && turm.aim === true && !turm.co && near(turm.mf, 0.8) && !L('igel', ['laser:1'])[0].aim && seite.map(function (w) { return w.dir; }).join() === '-90,0,90' && L('tandem', ['blase:1', 'blase:1'])[1].dir === 180);

    /* Freischaltung und Kauf */
    s = wipe(); s.credits = 1e6; const r1 = act.buyShip('falke'), c1 = s.credits;
    [0, 1, 2].forEach(function (i) { s.completed[SP.LEVELS[i].id] = true; });
    s.ships.vanguard.attrs.hull = 5 * SP.ATTR_PTS; s.ships.vanguard.attrs.cool = SP.ATTR_PTS; const r2 = act.buyShip('falke'), sa = s.ships.falke.attrs;
    ok('S Neues Schiff startet mit der Hälfte der Attributstufen, aufgerundet; das alte behält alles', sa.hull === Math.ceil(5 * SP.KAUF_ATTR) * SP.ATTR_PTS && sa.cool === SP.ATTR_PTS && sa.shield === 0 && s.ships.vanguard.attrs.hull === 5 * SP.ATTR_PTS);
    ok('S Freischaltung: vor drei geschafften Missionen gesperrt und kostenlos abgelehnt, danach kaufbar', r1.why === 'locked' && c1 === 1e6 && r2.ok && s.credits === 1e6 - D.falke.price && s.ship === 'falke' && SP.shipLock('falke') === 0);

    /* Spielstand: Grundausstattung, Waffen bleiben beim Wechsel, Laden ohne Verlust */
    const ohne = function (x) { const o = JSON.parse(x); delete (o.save || o).had; return o; };   // „je besessen" füllt sich beim Laden aus dem Lager
    const lost = ids.filter(function (id) {
      s = wipe(); s.inv = { 'strahl:2': 1, 'kanone:1': 1, 'blase:1': 1 }; s.slots[0] = 'strahl:2'; s.slots[1] = 'kanone:1'; SP.newShip(id);
      const n0 = JSON.stringify(s.inv), r = act.selectShip(id), mine = s.slots.filter(Boolean).length, w = SP.shipLoadout(st(id));
      const same = r.ok && JSON.stringify(s.inv) === n0 && s.slots[0] === 'strahl:2' && mine + r.left.length === 2 && mine === Math.min(2, D[id].slots) && w.length === mine;
      act.selectShip('vanguard'); const back = s.slots.slice(0, 3).join() === 'strahl:2,kanone:1,';
      const e1 = SP.exportSave(), im = SP.importSave(e1), full = SP.has(SP.save.ships, id) && Object.keys(SP.shipStats(id)).every(function (k) { return isFinite(SP.shipStats(id)[k]); });
      return !(same && back && im && flat(ohne(SP.exportSave())) === flat(ohne(e1)) && full);
    });
    ok('S Wechsel auf jedes Schiff und zurück: Waffen, Lager und Belegung bleiben, Spielstand lädt gleich' + (lost.length ? ': ' + lost.join() : ''), !lost.length);
    ok('S alter Spielstand ohne die neuen Schiffe lädt unverändert', SP.importSave('{"v":4,"eco":1,"credits":77,"ship":"phantom","ships":{"vanguard":{},"phantom":{"attrs":{"hull":3}}},"inv":{"laser:1":1},"slots":["laser:1"]}') && Object.keys(SP.save.ships).sort().join() === 'phantom,vanguard' && SP.save.ship === 'phantom' && SP.save.ships.phantom.attrs.hull === 3 && SP.save.slots[0] === 'laser:1' && SP.save.credits === 77);

    /* Münzmagnet: schwach am Anfang, wächst mit Attributstufen und Traktorstrahl; Fundstücke hängen nicht daran */
    SP.resetSave(); SP.newShip('stilett'); const mg = function (id) { return SP.shipStats(id).coinReach; }, m0 = mg('vanguard'), g0 = mg('stilett');
    SP.save.ships.vanguard.attrs.hull = 2 * SP.ATTR_PTS; const w1 = mg('vanguard'); SP.devFit('stilett', { tractor: 1 }, 1); const w2 = mg('stilett'); SP.devFit('stilett', { tractor: 1 }, 4);
    ok('S Münzmagnet: ohne Ausbau höchstens halb so weit wie der für Fundstücke, wächst mit Attributen und Traktorstrahl', m0 <= SP.PICKUP_REACH / 2 && w1 > m0 && w2 > 2 * g0 && mg('stilett') > w2 && near(st('vanguard').reach, SP.PICKUP_REACH));

    /* Fähigkeiten: jede löst aus, wirkt und endet; ohne Gegner geht nichts schief */
    const dead = ids.filter(function (id) { const x = fly(id); G.skill(); const on = x.S.p.cd > 0; run(x, 6); const off = !x.S.p.skill; G.stop(); return !(on && off); });
    ok('S jede Fähigkeit löst aus und endet, auch ohne Gegner' + (dead.length ? ': ' + dead.join() : ''), !dead.length);
    let x = fly('stilett', { 'laser:1': 1 }); G.skill(); run(x, 0.1); const f1 = x.S.weapons[0].crit === 1 && x.S.crit === 1; G.sys.refreshStats(); run(x, 0.1);
    const f2 = x.S.weapons[0].crit === 1; run(x, 4.2); const f3 = near(x.S.weapons[0].crit, D.stilett.crit) && near(x.S.crit, D.stilett.crit); G.stop();
    ok('S Zielerfassung: jeder Treffer kritisch, übersteht ein Upgrade, danach wieder der alte Wert', f1 && f2 && f3);
    x = fly('sammler'); x.S.pickups.push({ type: 'hull', x: 30, y: 80, t: 0 }); x.S.coins.push({ x: 370, y: 80, vx: 0, vy: 0, v: 5, t: 0, dead: false });
    const bul = { x: x.S.p.x, y: x.S.p.y - 60, vx: 0, vy: 150, r: 4, dmg: 10, color: '#ffffff' }; x.S.eb.push(bul); G.skill(); const m1 = bul.vy < 0, hp = x.S.p.hull + x.S.p.shield; run(x, 3.2);
    ok('S Magnetpuls: stößt Geschosse weg und holt Münze und Upgrade vom anderen Ende des Bildes', m1 && !x.S.pickups.length && !x.S.coins.some(function (m) { return m.v === 5; }) && x.S.p.hull + x.S.p.shield >= hp); G.stop();
    const foe = function (dx, dy) { const e = x.spawnEnemy('panzer', x.S.p.x + dx, x.S.p.y + dy); e.hp = e.maxhp = 1e6; return e; };
    x = fly('tandem'); x.S.weapons.forEach(function (w) { w.on = false; }); const d1 = foe(-60, -120), d2 = foe(60, -160); G.skill(); run(x, 2.5);
    ok('S Doppelschlag: Suchgeschosse treffen mehrere Gegner ohne die eigenen Waffen', d1.hp < 1e6 && d2.hp < 1e6); G.stop();
    x = fly('dynamo'); x.S.weapons.forEach(function (w) { w.on = false; }); const g1 = foe(-60, -120), g2 = foe(60, -160), g3 = foe(0, -600), en = x.S.p.energy; x.S.eb.push({ x: x.S.p.x + 10, y: x.S.p.y - 50, vx: 0, vy: 10, r: 4, dmg: 10, color: '#ffffff' }); G.skill();
    const full = 1e6 - g1.hp; ok('S Entladung: trifft die Gegner im Umkreis, löscht Geschosse und kostet Energie', full > 0 && near(1e6 - g2.hp, full) && g3.hp === 1e6 && !x.S.eb.length && x.S.p.energy < en);
    x.S.p.cd = 0; x.S.p.energy = 0; g1.hp = 1e6; G.skill(); const leer = g1.hp === 1e6 && x.S.p.cd === 0; x.S.p.energy = x.S.st.energyCap / 2; G.skill();
    ok('S Entladung: bei leerem Speicher keine, bei halbem drei Viertel der Wirkung', leer && near(1e6 - g1.hp, full * 0.75) && x.S.p.energy > 0); G.stop();

    /* Hangar */
    s = wipe(); s.credits = 15000; SP.ui.show('hangar'); tap('[data-act="hgTab"][data-arg="schiffe"]');
    const h1 = document.querySelectorAll('.hg-tile').length === 5 && !!q('.hg-tile.on[data-arg="vanguard"]') && tap('.hg-tile[data-arg="stilett"]') && s.ship === 'vanguard' && q('.hg-stage h3').textContent.indexOf('Stiletto') === 0;
    const h2 = tap('.hg-go[data-act="buyShip"]') && !SP.has(s.ships, 'stilett') && !!(q('.hg-go').dataset.sure = 1) && tap('.hg-go[data-act="buyShip"]') && s.ship === 'stilett' && s.credits === 3000;
    ok('S Hangar: Antippen zeigt nur, teurer Kauf fragt einmal nach, danach ist das Schiff aktiv', h1 && h2);
    const h3 = tap('[data-act="hgClass"][data-arg="1"]') && document.querySelectorAll('.hg-tile.shut').length === 5 && q('.hg-go').disabled && q('.hg-go').textContent.indexOf('from mission 4') >= 0;
    const seen = {}; for (let i = 0; i < all.length; i++) { seen[q('.hg-tile.on').dataset.arg] = 1; tap('.hg-nav.r'); }
    ok('S Hangar: gesperrte Schiffe nennen die Mission, Blättern erreicht jedes Schiff', h3 && Object.keys(seen).length === all.length);
    const h4 = tap('[data-act="hgTab"][data-arg="ausbau"]') && !q('.hg-pane.ausbau').hidden && !!q('.hg-pane.ausbau [data-act="upAttr"]') && !q('.hg-pane.ausbau .ships') && !q('.hg-pane.ausbau canvas.prev');
    tap('[data-act="hgTab"][data-arg="schiffe"]');
    ok('S Hangar: Reiter Ausbau zeigt Werte und Attribute des aktiven Schiffs ohne die alten Karten', h4);
    SP.ui.show('menu'); SP.resetSave();
  });
})();
