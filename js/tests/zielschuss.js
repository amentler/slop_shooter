/* Dazu: In Mission 4 kommen Geschütze vom Bildrand selten, auch bei Leviathan; an den Wänden des Gangs sitzen zwei.
   Selbsttest „Zielschuss ohne Linie“ (Mission mit ohneLinie: true, heute Mission 4): Der Wächter der ersten Etappe und Schützen mit Gewehr zeichnen keine Ziellinie. Rohr und Träger
   bleiben vom Beginn des Ladens bis zum Schuss stehen, die Ansage ist so lang wie zuvor; in anderen Missionen bleibt die Linie (js/game/enemy-weapons.js, js/gfx/enemy-shots.js). */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function zielschuss(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, gfx = SP.gfx, V = gfx.view, keep = SP.exportSave(), ro = SP.saveReadonly, idx = SP.missionIdx('zitadelle'); SP.saveReadonly = true; SP.resetSave(); SP.save.unlocked = SP.LEVELS.length;
    const c = document.createElement('canvas').getContext('2d'); let lang = 0, mx = 0, my = 0; c.moveTo = function (x, y) { mx = x; my = y; }; c.lineTo = function (x, y) { if (Math.hypot(x - mx, y - my) > 400) lang++; };
    const flug = function (wer, ohne) {
      return SP.withRng(4, function () {
        G.start(idx, 0); const D = G.dev(), S = D.S, p = S.p, r = { daten: !!S.L.ohneLinie, schuss: 0, zeit: 9, dreht: 0, wandert: 0, quer: 0, linien: 0 }; S.queue.length = 0; S.qi = 0; S.terQ = []; S.terI = 0; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.L = Object.assign({}, S.L, { druck: null, ohneLinie: ohne });
        if (wer !== 'guard') { S.guardDone = true; S.bossSpawned = true; } let e = null, alt = null, los = 0;
        for (let i = 0; i < 30 * 60; i++) {
          p.inv = 1; p.touchT = 0; p.hull = S.st.hull; p.x = p.tx = 200 + 150 * Math.sin(i / 50); p.y = p.ty = V.H - V.bot - 90;
          if (wer !== 'guard' && (!e || e.dead)) { e = D.spawnEnemy('schuetze', 200, 60); sys.arm(e, wer); alt = null; } if (wer === 'guard') e = S.guard; D.update(1 / 60); if (!e) continue; e.hp = e.maxhp;
          const m = e.arm; if (!m) continue; lang = 0; gfx.drawArmTells(c, S.t); if (m.k > 0) r.linien += lang;
          if (alt && alt.k > 0 && m.k > alt.k) { if (Math.abs(m.a - alt.a) > 1e-9) r.dreht++; if (Math.hypot(e.x - alt.x, e.y - alt.y) > 1e-9) r.wandert++; }
          if (alt && !alt.k && m.k > 0) los = S.t; if (alt && alt.k > 0 && !m.k) { r.schuss++; r.zeit = Math.min(r.zeit, S.t - los); } if (alt && !alt.k && !m.k && Math.abs(m.a - alt.a) > 1e-4) r.quer++;
          alt = { k: m.k, a: m.a, x: e.x, y: e.y };
        }
        r.zeit = +r.zeit.toFixed(2); G.stop(); return r;
      });
    };
    const w = flug('guard', true), g = flug('gewehr:3', true), mit = flug('guard', false);
    ok('Z Zielschuss Mission 4: Wächter und Schütze ohne Ziellinie, Rohr und Träger stehen vom Laden bis zum Schuss, vorher schwenkt das Rohr mit ' + JSON.stringify([w, g]), [w, g].every(function (r) { return r.daten && r.schuss > 3 && !r.linien && !r.dreht && !r.wandert && r.quer > 20 && r.zeit >= 0.3; }));
    ok('Z ohne das Kennzeichen bleibt die Linie, die Ansage ist gleich lang ' + JSON.stringify(mit), mit.linien > 0 && mit.dreht > 0 && Math.abs(mit.zeit - w.zeit) < 0.05);
    const rand = [0, 1].map(function (st) {   // ganze Etappe, in der zweiten samt 45 s Leviathan; ohne Waffen
      return SP.withRng(6, function () {
        G.start(idx, st); const D = G.dev(), S = D.S, p = S.p, seite = new Set(), wand = new Set(); let jagd = 0, boss = 0; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9;
        for (let i = 0; i < 170 * 60 && boss < 45 && !S.guard && !S.over; i++) { p.inv = 1; p.touchT = 0; p.hull = S.st.hull; D.update(1 / 60); if (S.boss) { boss += 1 / 60; S.boss.hp = S.boss.maxhp; } S.enemies.forEach(function (e) { if (e.def.rand) (e.enge ? wand : seite).add(e); }); if (S.ter.some(function (b) { return b.kind === 'lauer'; })) jagd++; }
        const r = { seite: seite.size, wand: wand.size, jagd: jagd > 0, zeit: Math.round(S.t), boss: Math.round(boss) }; G.stop(); return r;
      });
    });
    ok('X Mission 4: Geschütze vom Bildrand in jeder Etappe, aber selten; die beiden an den Gangwänden bleiben ' + JSON.stringify(rand), rand.every(function (r) { return r.seite >= 2 && r.seite <= r.zeit / 5 && r.jagd; }) && rand[1].wand === 2 && rand[1].boss >= 44);
    SP.importSave(keep); SP.saveReadonly = ro;
  });
})();
