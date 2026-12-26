/* Selbsttest: Korona des Erebos (js/game/korona.js) über den ganzen Kampf, mit jeder Art Waffe und im Endlosmodus */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const G = SP.game, sys = G.sys, K = SP.KORONA, B = SP.BOSSES.erebos, mi = SP.LEVELS.findIndex(function (l) { return l.boss === 'erebos'; });
    SP.resetSave(); const saves = SP.save.unlocked;
    const start = function (hp) {
      G.start(mi); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null, boss: 'erebos' });
      sys.spawnBoss(); if (hp) S.boss.hp = S.boss.maxhp = hp; return D;
    };
    /* Kampf mit gleichmäßigem Schaden: rate = Anteil von 52 000 Leben je Sekunde */
    const kampf = function (waffe, dps, hp) {
      const D = start(hp), S = D.S, e = S.boss, w = waffe ? SP.buildWeapon(waffe + ':1') : null, r = { zeit: 0, bruch: 0, auf: 0, ph: 1, wund: 0, spaet: 0, voll: true }; let alt = 0, da = false, war = null;
      for (let i = 0; i < 60 * 200 && !e.dead; i++) {
        S.p.inv = 1; S.p.hull = S.st.hull; S.over = null; S.enemies.forEach(function (o) { if (o !== e) o.dead = true; });
        D.update(1 / 60); if (!e.kor) continue;
        if (!da) { da = true; r.steht = e.sch > 0 && Math.abs(e.schMax - e.maxhp * B.schild.teil) < 1e-6; }
        if (e.schAuf !== war) { war = e.schAuf; r.auf++; if (e.sch !== e.schMax) r.voll = false; }
        r.zeit += 1 / 60; if (e.wund && S.t < e.wund.bis) r.wund += 1 / 60;
        sys.woher = w; sys.damage(e, dps / 60, false); sys.woher = null;
      }
      r.bruch = e.kor.bruch; r.tot = e.dead; r.sch = e.sch; G.stop(); return r;
    };
    const dps = 52000 / 67, a = kampf('blase_kanone', dps), l = kampf('laser', dps), g = kampf('rail', dps);
    const z = function (r) { return r.zeit.toFixed(1) + ' s, ' + r.bruch + ' Brüche'; };
    t.ok('K Korona: steht zu Beginn, kehrt genau zweimal zurück, jeder Bruch schlägt ' + K.wund + ' s an: ' + z(a), a.tot && a.steht && a.auf === 3 && a.voll && a.bruch === 3 && a.wund > 2.5 * K.wund - 5);
    t.ok('K Kampfdauer wie ohne Schild (67 s), Laser schneller, Railgun nie langsamer als heute: ' + z(a) + ' | Laser ' + z(l) + ' | Railgun ' + z(g), Math.abs(a.zeit - 67) < 5 && l.zeit < a.zeit - 3 && g.zeit <= 67);
    t.ok('K Railgun: Die Rückkehr bei stehendem Schild füllt nur auf, nichts geht verloren, kein Bruch', g.tot && g.auf === 3 && g.voll && g.bruch === 0 && g.sch > 0);

    /* Ein Treffer über zwei Phasen hinweg: höchstens ein Aufbau */
    let D = start(), S = D.S, e = S.boss; const lauf = function (s) { for (let i = 0; i < s * 60; i++) { S.p.inv = 1; D.update(1 / 60); } };
    lauf(6); sys.schildAus(e); e.hp = e.maxhp * 0.2; lauf(0.1); const sprung = Math.abs(e.sch - e.maxhp * K.wieder[4]) < 1; sys.schildAus(e); lauf(12);
    t.ok('K übersprungene Phase: ein Aufbau mit dem jüngsten Wert, danach keiner mehr von selbst', sprung && !e.sch && e.phase === 4); G.stop();

    /* Hinweis */
    D = start(); S = D.S; let tip = 0; for (let i = 0; i < 60 * 12; i++) { S.p.inv = 1; D.update(1 / 60); if (S.banner && /lasers/.test(S.banner.txt)) tip++; } G.stop();
    t.ok('K der Hinweis stört keine Warnung und erscheint höchstens einmal je Sitzung', tip <= 60 * 3.7 && saves === 1 && SP.LEVELS.some(function (l) { return l.id === K.mission; }));

    /* Endlosmodus: Leben samt Schild ergibt die Vorgabe der Etappe */
    const o = { def: B, hp: 1, maxhp: 1 }, keep = G.S; G.start(mi); G.S.endlos = { bossHp: 40000, bossCr: 100 }; sys.endlosBoss(o); G.S.endlos = null; G.stop(); void keep;
    t.ok('K Endlosmodus: weniger Leben, weil der Schild dazukommt; er hat dort denselben Schild', o.maxhp === Math.round(40000 * B.mitSchild) && o.hp === o.maxhp && o.def.schild === B.schild && o.def.credits === 100);
    const en = kampf('blase_kanone', dps * 40000 / 52000, Math.round(40000 * B.mitSchild)); t.ok('K Endlosmodus: Kampf gleich lang (' + en.zeit.toFixed(1) + ' s)', Math.abs(en.zeit - a.zeit) < 1.5);
    SP.resetSave();
  });
  SP.selftests[SP.selftests.length - 1].fassung = 1;   // rechnet mit den zehn alten Missionen (js/main.js, selftest)
})();
