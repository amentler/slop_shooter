/* Selbsttest des Gummibands (?selftest=1; js/game/gummiband.js): wann Gegner mehr aushalten und wann nicht. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, B = SP.BAND;
  (SP.selftests = SP.selftests || []).push(function gummiband(t) {
    const ok = t.ok, M6 = SP.missionIdx('guertel');
    const flug = function (idx, f) { SP.resetSave(); G.start(idx); const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; const r = f(D, S); G.stop(); return r; };
    const leben = function (S, typ) { const e = sys.spawnEnemy(typ, 200, 100), r = e.maxhp / (e.def.hp * S.L.hpMul); e.dead = e.gone = true; return r; };
    const stark = function (S, mal) { S.band.a = mal * B.ref * S.L.hpMul * S.band.z; };

    ok('GB mit der Startausrüstung bleibt Mission 1 unverändert', flug(0, function (D, S) { return !!S.band && leben(S, 'jaeger') === 1; }));
    const a = flug(M6, function (D, S) {
      const r = {}; stark(S, 0.5); r.schwach = leben(S, 'jaeger'); stark(S, 1.6); r.mittel = leben(S, 'jaeger'); stark(S, 50); r.max = leben(S, 'jaeger');
      r.ding = ['meteor', 'mine', 'randgeschuetz', 'geschuetz'].map(function (k) { return leben(S, k); });
      const p = S.p, h = p.hull, s = p.shield; p.shield = 0; p.hull = S.st.hull * 0.4; r.wund = leben(S, 'jaeger'); p.hull = h; p.shield = s;
      S.boss = { dead: false }; r.boss = leben(S, 'jaeger'); S.boss = null; return r;
    });
    ok('GB nur nach oben, sanft und mit Grenze: ' + [a.schwach, a.mittel, a.max].map(function (x) { return x.toFixed(2); }).join(', '), a.schwach === 1 && Math.abs(a.mittel - Math.pow(1.6, B.hoch)) < 0.01 && Math.abs(a.max - B.max) < 1e-9);
    ok('GB kein Aufschlag für Hindernisse, Minen und Geschütze, bei angeschlagenem Schiff und im Bosskampf', a.ding.every(function (x) { return x === 1; }) && a.wund === 1 && a.boss === 1);
    ok('GB gemessen wird, was ankommt: Überschuss zählt nicht, ohne Gegner im Bild steht die Uhr', flug(M6, function (D, S) {
      S.weapons = []; const b = S.band, z0 = b.z; S.enemies.length = 0; sys.updateWaves(1 / 60); const still = b.z === z0, e = sys.spawnEnemy('panzer', 200, 200), a0 = b.a, hp = e.hp; sys.damage(e, hp * 100, false); const voll = Math.abs(b.a - a0 - hp) < 1e-6; sys.spawnEnemy('panzer', 200, 200); sys.updateWaves(1 / 60); return still && voll && b.z !== z0;
    }));
    const ohne = SP.missionen().map(function (L, i) { return [L, i]; }).filter(function (q) { return SP.RESISTENZ.ohne.some(function (k) { return q[0][k]; }); });
    ok('GB aus im Leihflug und auf Karten mit eigener Regel (' + ohne.length + ')', ohne.length > 2 && ohne.every(function (q) { return flug(q[1], function (D, S) { return !S.band; }); }));
    const hw = flug(SP.missionIdx('herzwerk'), function (D, S) {
      const Q = S.L.band, r = {}; S.band.a = 0; r.grund = leben(S, 'zahnling'); S.band.a = 1e9; r.max = leben(S, 'zahnling'); r.ding = leben(S, 'geschuetz'); r.wache = sys.zaeh(SP.ENEMIES.bollwerk, true);
      const p = S.p; p.shield = 0; p.hull = S.st.hull * 0.4; r.wund = leben(S, 'zahnling'); S.boss = { dead: false }; r.boss = leben(S, 'zahnling'); S.boss = null;
      r.ok = Q && Math.abs(r.grund - Q.grund) < 1e-9 && Math.abs(r.max - Q.grund * Q.max) < 1e-9 && r.ding === 1 && r.wache === 1 && Math.abs(r.wund - Q.grund) < 1e-9 && r.boss === 1; return r;
    });
    ok('GB Herzwerk: eigenes Grundleben und Band für gewöhnliche Gegner, nicht für Geschütze, Wächter und im Bosskampf ' + JSON.stringify(hw), hw.ok);
    ok('GB Herzwerk: nur diese Mission hat eigene Werte, beide Wächter eine kürzere Zeit in der Panzerung als üblich', SP.missionen().filter(function (l) { return l.band; }).map(function (l) { return l.id; }).join() === 'herzwerk' && SP.LEVELS[SP.missionIdx('herzwerk')].stages.filter(function (s) { return s.guard; }).every(function (s) { return s.guard.zeit > 10 && s.guard.zeit < SP.BOSS_PANZER.wacheZeit; }));
    SP.resetSave();
  });
})();
