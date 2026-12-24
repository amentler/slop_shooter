/* Selbsttests zu behobenen Fehlern, je Thema ein Block: ?selftest=nur:fehlerton und so weiter. t = { ok, near, tap }. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, V = SP.gfx.view, T = SP.selftests = SP.selftests || [];
  /* Leeres Feld der Mission idx ohne Wellen, Gelände, Waffen und Drops */
  const feld = function (idx, f) {
    SP.resetSave(); G.start(idx); const D = G.dev(), S = D.S;
    S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true;
    try { return f(D, S, S.p); } finally { G.stop(); }
  };

  T.push(function fehlerton(t) {
    /* Münze und Upgrade im selben Augenblick: beide sind zu hören */
    let namen = null;
    const a = SP.audio.probe(function () {
      feld(0, function (D, S, p) {
        const play = SP.audio.play; namen = []; SP.audio.play = function (n) { namen.push(n); return play.apply(this, arguments); };
        try {
          S.coins.push({ x: p.x, y: p.y, vx: 0, vy: 0, v: 5, k: 0, t: 0 }); S.pickups.push({ type: 'rate', x: p.x, y: p.y, t: 0 }); D.update(1 / 60);
        } finally { SP.audio.play = play; }
      });
    });
    if (!a) return;   // Browser ohne Web Audio
    t.ok('T Münze verschluckt den Klang des Upgrades nicht: ' + namen.join(',') + ' -> ' + a.klaenge.join(','), namen.length === 2 && a.klaenge.length === 2);
    /* Der leise Hinweis eines Randgeschützes senkt weder die Musik noch verschluckt er die Bosswarnung danach */
    let nur = null;
    const leise = SP.audio.probe(function () { feld(0, function (D, S) { sys.druckStart.flanke(S.p); for (let i = 0; i < 180; i++) { S.p.inv = 1; D.update(1 / 60); } }); });
    const boss = SP.audio.probe(function () { feld(0, function (D, S) { sys.druckStart.flanke(S.p); for (let i = 0; i < 180; i++) { S.p.inv = 1; D.update(1 / 60); } nur = SP.audio.stats().dropped; SP.audio.play('bossWarn'); nur = SP.audio.stats().dropped - nur; }); });
    t.ok('T leiser Hinweis der Randgeschütze lässt Musik und Bosswarnung in Ruhe (' + leise.klaenge.join(',') + ')', leise.klaenge.length > 0 && !leise.leiser && nur === 0 && boss.klaenge.indexOf('bossWarn') >= 0 && boss.leiser);
  });
})();
