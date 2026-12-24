/* Selbsttest: Ring und Zeitlupe bei Phasenwechsel und Boss-Tod (js/gfx/bosswelle.js) sind reine Anzeige und enden von selbst. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const G = SP.game, FX = SP.fx, Q = FX.WELLE, ruhig = Q.ruhig, zeit = function () { let s = 0; for (let i = 0; i < 60; i++) s += FX.frameDt(1 / 60); return s; };
    const flug = function () { SP.ui.actions.start(0); const D = G.dev(), S = D.S; S.enemies = []; S.ter = []; S.eb = []; for (let i = 0; i < 300; i++) S.eb.push({ x: 5 + i * 1.3, y: 40 + i * 1.7 % 500, vx: 0, vy: 90, r: 4, dmg: 1, look: ['kugel', 'ring', undefined][i % 3] }); return D; };
    Q.ruhig = function () { return false; };
    let D = flug(), S = D.S, vor = S.t; FX.welle(200, 120, '#ff5566', S.eb); let st = FX.welleStand();
    t.ok('W Welle: Abbilder begrenzt (' + st.zahl + '), die Geschosse selbst unberührt', st.an && st.zahl > 20 && st.zahl <= Q.grenze[FX.q] && S.eb.length === 300);
    S.eb = []; for (let i = 0; i < 12; i++) { FX.update(0.07); SP.gfx.render(); }
    t.ok('W Welle ist nach ' + (Q.dauer + Q.splitter) + ' s vorbei, die Spielzeit steht dabei still', !FX.welleStand().an && S.t === vor); G.stop();

    D = flug(); S = D.S; S.test = true; SP.game.sys.spawnBoss(); const boss = S.boss;
    if (boss) { boss.y = 150; boss.x = 200; SP.game.sys.kill(boss); st = FX.welleStand(); t.ok('W Boss-Tod: Feld sofort leer, Welle und Zeitlupe laufen', S.eb.length === 0 && st.zahl > 20 && st.lupe > 0); } else t.ok('W Boss für die Prüfung vorhanden', false);
    FX.clear(); FX.zeitlupe(); const lang = zeit(); t.ok('W Zeitlupe kostet zwischen 0,2 und 0,4 s und endet (' + (1 - lang).toFixed(2) + ' s)', lang > 0.6 && lang < 0.8 && FX.frameDt(0.01) === 0.01);
    Q.ruhig = function () { return true; }; FX.zeitlupe(); t.ok('W Keine Zeitlupe bei „Bewegung reduzieren“', zeit() > 0.999); Q.ruhig = function () { return false; };
    FX.mute(true); FX.zeitlupe(); FX.welle(200, 120, '#ffffff', [{ x: 10, y: 10 }]); FX.mute(false); t.ok('W Im Zeitraffer weder Welle noch Zeitlupe', zeit() > 0.999 && !FX.welleStand().an);
    G.stop(); Q.ruhig = ruhig; SP.ui.show('menu');
  });
})();
