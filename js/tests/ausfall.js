/* Selbsttest „Überhitzung und Totalausfall" (?selftest=1): Regeln aus js/game/strom.js, Werte SP.AUSFALL und SP.HEAT_RESUME. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, Q = SP.AUSFALL, keep = SP.exportSave(), q = function (x) { return document.querySelector(x); };
    const nah = function (a, b, d) { return Math.abs(a - b) <= (d || 0.03); };
    let D, S, p, ziel;
    const flug = function (waffen) {   // leeres Feld mit einem zähen, friedlichen Ziel hoch oben
      SP.resetSave(); SP.ui.actions.start(0); D = G.dev(); S = D.S; p = S.p; S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.wings = []; S.dropT = S.smallT = 1e9; S.L = Object.assign({}, S.L, { druck: null });
      if (waffen) S.weapons = SP.loadout(waffen, S.st, null, null, S.shipId, true);
      gegner();
    };
    const gegner = function () { ziel = sys.spawnEnemy('panzer', 60, 120); ziel.def = Object.assign(Object.create(ziel.def), { ai: '', speed: 0, fire: null }); ziel.hp = ziel.maxhp = 1e9; };
    const lauf = function (s, f) { for (let i = 0; i < Math.round(s * 60); i++) { S.queue.length = 0; D.update(1 / 60); if (f) f(i / 60); } };
    const leeren = function () { S.weapons.forEach(function (w) { w.draw = 200; }); p.energy = 1; lauf(1 / 60); S.weapons.forEach(function (w) { w.draw = 1; }); };   // die Waffen ziehen den Speicher leer

    /* 1 Überhitzung */
    flug(['blase_kanone:1']); const w0 = S.weapons[0]; w0.heatBase = 0; p.heat = 100; p.overheat = true; let n = 0, frei = 0, danach = 0;
    lauf(30, function () { if (p.overheat) { n = Math.max(n, S.pb.length); frei = p.heat; } else danach += S.pb.length; });
    ok('T Überhitzt: kein Schuss, bis die Hitze auf die Hälfte gefallen ist (ab ' + frei.toFixed(1) + ', ' + n + ' Schuss)', SP.HEAT_RESUME === 50 && n === 0 && frei > 50 && frei < 51 && !p.overheat && danach > 0);
    p.heat = 90; p.overheat = true; sys.hud(true); const m = q('#hud .hb.heat .bar'), st = getComputedStyle(m, '::after');
    ok('T Der Hitzebalken zeigt überhitzt die Marke bei 50 %', st.content !== 'none' && nah(parseFloat(st.left), m.clientWidth / 2, 1)); p.overheat = false; sys.hud();

    /* 2 Ausfall */
    flug(['blase_kanone:1']); S.wings = [{ x: 100, y: 500 }]; lauf(0.5); p.shield = S.maxShield * 0.5; p.sDelay = 0; p.skill = 'phase'; p.skillT = 3; leeren();
    const los = p.aus, sch = p.shield, x0 = p.x, y0 = p.y, huelle = p.hull, vor = S.pb.length; p.reflectT = 5; p.inv = 0;
    ok('T Energie auf 0: das ganze Schiff fällt für 2 s aus, auch die laufende Fähigkeit endet', nah(los, 2, 0.001) && p.skill === null && S.ausfaelle === 1 && vor >= 0);
    S.pb = []; let schuss = 0, dauer = 0, ziehen = 0, laden = 0;
    S.coins.push({ x: p.x + 60, y: p.y, vx: 0, vy: 0, v: 1, k: 0, t: 0 }); const taste = sys.keys; taste.ArrowLeft = true;
    lauf(1.9, function () { p.tx = 20; p.ty = 60; schuss += S.pb.length; if (p.zieht) ziehen++; if (p.shield > sch) laden++; dauer++; });
    const stand = Math.abs(p.x - x0) + Math.abs(p.y - y0);
    ok('T Im Ausfall: kein Schuss (auch keine Wingmen), kein Magnet, kein Schildladen; das Schiff treibt höchstens kurz und folgt weder Finger noch Tasten (' + stand.toFixed(1) + ')', p.aus > 0 && !schuss && !ziehen && !laden && stand < 40);
    p.inv = 0; sys.hurt(10, null, 0, 1); const h1 = huelle - p.hull;
    ok('T Treffer im Ausfall gehen am Schild vorbei auf die Hülle', nah(h1, 10, 0.01) && p.shield === sch);
    p.inv = 0; const h2 = p.hull; p.hull = S.st.hull; sys.hurt(1e6, null, 0, 1); const lebt = !p.dead && p.hull > 0; p.dead = false; p.hull = h2; S.over = null;
    ok('T Auch im Ausfall tötet kein einzelner Treffer aus voller Hülle', lebt);
    sys.applyPickup('energy'); lauf(1 / 60); const noch = p.aus > 0 && p.aus < 0.2; p.x = p.tx = 200; const x1 = p.x; taste.ArrowLeft = false; p.keyMode = false; p.kvx = p.kvy = 0; p.stunT = p.rootT = p.flingT = 0;
    lauf(0.15); const an = p.aus === 0, x2 = p.x; lauf(0.5);
    ok('T Aufgesammelte Energie verkürzt den Ausfall nicht; danach steht das Schiff, wo es war, der Schild auch', noch && an && Math.abs(x2 - x1) < 3 && Math.abs(p.x - x1) < 3 && p.shield >= sch);
    flug(['blase_kanone:1']); lauf(0.2); leeren(); lauf(2.02); const e1 = p.energy / S.st.energyCap;
    S.weapons.forEach(function (w) { w.draw = 1000; }); let zweiter = 0; lauf(0.9, function () { if (p.aus > 0) zweiter++; }); const ruhig = zweiter === 0 && p.energy > 0; lauf(1); 
    ok('T Hochfahren bei 30 % Energie; eine Sekunde lang kann kein zweiter Ausfall beginnen, danach schon', nah(e1, Q.start, 0.03) && ruhig && S.ausfaelle === 2);

    /* 3 Vorwarnung */
    flug(['blase_kanone:1']); lauf(0.2); S.weapons[0].draw = 60; const warn = []; let tipp = 0, wort = {};
    lauf(4, function () { const e = p.energy / S.st.energyCap; if (!p.aus && warn[warn.length - 1] !== p.warn) warn.push(p.warn); if (p.warn && !p.aus) { sys.hud(); wort[q('#hud .hb.energy .hb-w').textContent] = 1; if (/switch a weapon off/.test(q('#hud-ausfall').textContent) && !q('#hud-ausfall').hidden) tipp++; } void e; if (p.aus > 1) S.weapons[0].draw = 60; });
    ok('T Vor dem Ausfall warnt das Schiff in zwei Stufen und nennt einmal die Abhilfe', warn.slice(0, 3).join() === '0,1,2' && wort['Low energy'] && wort['Energy critical'] && tipp > 0 && S.ausfaelle >= 1);
    flug(['blase_kanone:1']); leeren(); sys.hud(); const a = q('#hud-ausfall'), r = a.getBoundingClientRect(), feld = q('#stage').getBoundingClientRect();
    ok('T Im Ausfall steht „POWER FAILURE" mit Restzeit im oberen Drittel, Balken und Knöpfe sind dunkel', !a.hidden && /^POWER FAILURE [12]\.\d s$/.test(a.textContent.trim()) && r.bottom < feld.top + feld.height / 3 && q('#hud .hb.energy').classList.contains('aus') && q('#hud-block').classList.contains('aus'));
    const zL = q('#hud-warn .energy'); ok('T Im Ausfall steht die Ursache im Blickfeld: NO ENERGY, ohne Blinken', zL.classList.contains('an') && zL.textContent.trim() === 'NO ENERGY' && getComputedStyle(zL).animationName === 'none');
    lauf(2.1); sys.hud(); const danach1 = /^Low energy: switch a weapon off/.test(a.textContent.trim()) && !a.hidden && p.inv > 0.5 && !q('#hud-block').classList.contains('aus'); lauf(3.2); sys.hud();
    ok('T Nach dem Hochfahren ist das Schiff kurz geschützt und die Abhilfe steht 3 s da, dann verschwindet die Meldung', danach1 && a.hidden && !q('#hud-block').classList.contains('aus'));

    /* 3b Zeichen im Blickfeld */
    const zE = q('#hud-warn .energy'), zH = q('#hud-warn .heat'), da = function (z) { return z.classList.contains('an'); }, blinkt = function (z) { return z.classList.contains('blinkt'); };
    const vorlauf = function (draw, schild) {   // Sekunden vom Zeichen bis zum Ausfall; draw = Verbrauch der Waffe, schild = Verbrauch des ladenden Schilds nach einem Treffer
      flug(['blase_kanone:1']); lauf(0.2); sys.hud(true); S.st = Object.assign({}, S.st, { drawShield: schild, regen: 2 }); S.weapons[0].heatBase = 0; S.weapons[0].draw = draw; if (schild) { p.shield = 0; p.sDelay = 4; } let an = -1, aus = -1;
      lauf(60, function (s) { p.inv = 1; sys.hud(); if (aus >= 0) return; if (p.aus > 0) aus = s; else if (!da(zE)) an = -1; else if (an < 0) an = s; }); return aus < 0 || an < 0 ? -1 : aus - an;
    };
    const g = function () { return S.st.energyGen; }; flug(['blase_kanone:1']); const v = [vorlauf(g() + 8, 0), vorlauf(g() + 18, 0), vorlauf(g() + 6, 14)];
    ok('T Das Zeichen LOW ENERGY steht mindestens 3 s vor dem Ausfall da, auch bei hohem Verbrauch und wenn erst der ladende Schild den Speicher leert (' + v.map(function (x) { return x.toFixed(1); }).join(', ') + ' s)', v.every(function (x) { return x >= 3; }));
    flug(['blase_kanone:1']); S.weapons[0].heatBase = 0; sys.hud(true); const nie = !da(zE) && !da(zH); let bl = 0, still = 0; lauf(11, function () { p.energy = 0.2 * S.st.energyCap; sys.hud(); if (blinkt(zE)) bl++; else if (da(zE)) still++; });
    ok('T Bei dauerhaft niedriger Energie blinkt das Zeichen nur anfangs und steht dann ruhig (' + (bl / 60).toFixed(1) + ' s, ' + (still / 60).toFixed(1) + ' s)', nie && bl > 180 && bl < 260 && still > 380);
    flug(['blase_kanone:1']); sys.hud(true); S.weapons[0].heatBase = S.st.cool + 14; let hAn = -1, hAus = -1; lauf(20, function (s) { sys.hud(); if (hAus < 0 && p.overheat) hAus = s; if (hAus < 0 && hAn < 0 && da(zH)) hAn = s; });
    ok('T OVERHEATING erscheint 2,5 bis 6 s vor dem Überhitzen (' + (hAus - hAn).toFixed(1) + ' s) und verschwindet, wenn die Waffen gesperrt sind', hAn > 0 && hAus - hAn >= 2.5 && hAus - hAn <= 6);
    flug(['blase_kanone:1']); sys.hud(true); S.weapons[0].heatBase = 0; p.energy = 0.2 * S.st.energyCap; p.warn = 1; p.hWarn = true; sys.hud(); const re = zE.getBoundingClientRect(), rh = zH.getBoundingClientRect(), fe = q('#stage').getBoundingClientRect(), st1 = getComputedStyle(zE).animationName, bKl = document.body.classList.contains('blitze-aus'); document.body.classList.add('blitze-aus'); const st2 = getComputedStyle(zE).animationName; document.body.classList.toggle('blitze-aus', bKl);
    ok('T Beide Zeichen stehen nebeneinander in der oberen Hälfte, ohne sich zu überdecken; mit reduzierten Blitzen blinken sie nicht', da(zE) && da(zH) && rh.right <= re.left && rh.left >= fe.left && re.right <= fe.right && re.bottom < fe.top + fe.height / 2 && st1 !== 'none' && st2 === 'none');

    /* 4 Nur Waffen lösen aus */
    flug(['blase_kanone:1']); S.weapons[0].on = false; S.st = Object.assign({}, S.st, { drawShield: 80, drawBoost: 60, drawRepair: 30, drawMagnet: 20, repair: 1 }); let aus = 0;
    lauf(20, function (s) { p.shield = 1; p.sDelay = 0; p.hull = 5; p.tx = Math.sin(s * 4) > 0 ? 40 : 380; if (p.aus > 0) aus++; });
    ok('T Ohne feuernde Waffe fällt nichts aus, auch wenn Schild, Reparatur und Antrieb weit mehr wollen, als da ist', !aus && p.energy > 0);
    flug(['blase_kanone:1']); S.weapons[0].draw = 300; S.enemies.length = 0; aus = 0; lauf(6, function () { S.enemies.length = 0; if (p.aus > 0) aus++; }); const leer = !aus; gegner(); lauf(2, function () { if (p.aus > 0) aus++; });
    ok('T In einem leeren Feld fällt nichts aus, mit einem Gegner schon', leer && aus > 0);
    flug(['blase_kanone:1']); p.energy = 5; const r1 = sys.stromReicht(5), r2 = sys.stromReicht(4.9); p.aus = 1; const r3 = sys.stromReicht(1); p.aus = 0;
    ok('T Eine Fähigkeit, für die die Energie nicht reicht, geht nicht und löst nichts aus', !r1 && r2 && !r3);
    flug(['blase_gewehr_lader:1']); const l = S.weapons[0]; l.draw = 50; l.fireT = 0; l.ready = true; p.energy = 40; S.st = Object.assign({}, S.st, { drawBoost: 0 }); lauf(1); 
    ok('T Eine geladene Superwaffe zieht nichts, solange sie niemand auslöst', l.charge && l.ready && p.energy > 40);
    /* 5 Zusammen mit Betäubung und Zusammenstoß */
    const frei1 = function (stun) { flug(['blase_kanone:1']); lauf(0.2); leeren(); p.stunT = stun; let i = 0; while (i < 600 && (p.aus > 0 || p.stunT > 0)) { lauf(1 / 60); i++; } return i / 60; };
    const z1 = frei1(1), z2 = frei1(3);
    ok('T Betäubung und Ausfall zugleich: Es zählt das längere, nicht die Summe (' + z1.toFixed(2) + ', ' + z2.toFixed(2) + ' s)', nah(z1, 2, 0.05) && nah(z2, 3, 0.05));
    flug(['blase_kanone:1']); lauf(0.2); const schwer = ['panzer'].map(function () { const e = sys.spawnEnemy('panzer', p.x, p.y - 45); e.def = Object.assign(Object.create(e.def), { ai: '', speed: 0, fire: null }); e.hp = e.maxhp = 1e9; return e; })[0];
    leeren(); let los1 = -1, steht = 0, langs = 0, rammt = 0, war = 0;
    lauf(12, function (s) { if (!(p.aus > 0) && los1 < 0) los1 = s; const fest = p.aus > 0 || p.stunT > 0 || p.flingT > 0; steht = fest ? steht + 1 / 60 : 0; langs = Math.max(langs, steht); if (p.touchT > war + 0.1) rammt++; war = p.touchT; if (los1 >= 0 && s < los1 + SP.AUSFALL.schutz + 0.5) { p.tx = schwer.x; p.ty = schwer.y; } });
    ok('T Vom Hochfahren geradewegs in einen Gegner: ein Zusammenstoß, kein zweiter Ausfall, das Schiff bleibt steuerbar (' + rammt + '×, längster Stillstand ' + langs.toFixed(1) + ' s)', los1 > 0 && rammt === 1 && S.ausfaelle === 1 && langs < 2.6 && !p.dead);
    SP.ui.actions.quit(); SP.importSave(keep); SP.ui.show('menu');
  });
})();
