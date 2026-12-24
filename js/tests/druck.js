/* Selbsttest der Randgeschütze (js/game/druck.js): echte Ziele für jede Waffenart, zerstört fällt der Angriff aus, sie zählen nicht als
   Abschuss, rammen nicht, drängen sich der Zielsuche nicht auf; Wandgeschütze stehen nicht hinter einem Vorsprung. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function (t) {
    const ok = t.ok, G = SP.game, sys = G.sys, LV = SP.LEVELS, V = SP.gfx.view, W = V.W, R = SP.ENEMIES.randgeschuetz.rand;
    const flug = function (idx, f) {   // Mission ohne Wellen, Gelände, Waffen und Drops
      SP.resetSave(); SP.save.unlocked = LV.length; G.start(idx); const D = G.dev(), S = D.S;
      S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null });
      try { return f(D, S, S.p); } finally { G.stop(); }
    };
    const setz = function (S, x, y) { S.p.keyMode = false; S.p.x = S.p.tx = x; S.p.y = S.p.ty = y; };
    const lauf = function (D, sec, f) { for (let i = 0; i < sec * 60; i++) { if (f) f(D.S, i / 60); D.update(1 / 60); } };
    const kanone = function (S) { return S.enemies.filter(function (e) { return e.type === 'randgeschuetz' && !e.dead; }); };

    /* Jede Waffenart trifft es, wenn das Schiff am Rand darunter steht; auch auf der rechten Seite */
    const fehl = [];
    ['blase', 'kanone', 'strahl', 'flammenwerfer', 'laser', 'rail', 'stoss', 'gewehr_strahl', 'blase_drohne', 'blase_blitz', 'streu_stoss', 'drohne_stoss'].forEach(function (id) {
      [16, W - 16].forEach(function (x) {
        SP.resetSave(); SP.save.ship = 'vanguard'; G.setTestMods([id]); G.testLvl(3); G.start('test');
        const D = G.dev(), S = D.S; S.enemies.length = 0; S.spT = 1e9;
        const e = D.spawnEnemy('randgeschuetz', x, S.p.y - 105); e.hp = e.maxhp = 1e6; D.update(1 / 60); e.ein = 1e6;
        lauf(D, 2.5, function (s) { setz(s, x, e.y0 + 105); s.p.inv = 1; s.p.heat = 0; });
        if (!(e.hp < e.maxhp)) fehl.push(id + ' x ' + Math.round(x));
        G.stop(); G.setTestMods([]);
      });
    });
    ok('X Randgeschütz: jede Waffenart trifft es von unten, links wie rechts' + (fehl.length ? ': ' + fehl.join(', ') : ''), !fehl.length);

    /* Angriff läuft ab oder fällt aus */
    const ab = function (was) { return flug(5, function (D, S, p) {
      setz(S, 60, 600); sys.druckStart.flanke(p); const e = kanone(S)[0], k0 = S.kills, seen = []; let linie = 0, erst = 0, h = p.hull + p.shield;
      lauf(D, 4.5, function (s, z) {
        setz(s, 60, 600); s.p.inv = 1; s.eb.forEach(function (b) { if (seen.indexOf(b) < 0) { seen.push(b); erst = erst || z; } });
        if (!linie && s.ebeams.length) linie = z;
        if (was === 'weg' && z > 1.1 && !e.dead) sys.damage(e, 1e6, false);
        if (was === 'eis' && z > 1 && z < 1.05) sys.chill(e, 1e6);
        if (was === 'blind' && z > 1 && z < 1.05) e.blind = s.t + 1.3;
      });
      return { e: e, n: seen.length, linie: linie, erst: erst, kills: S.kills - k0, geld: S.coins.length + S.credits, weg: kanone(S).length === 0, strahl: S.ebeams.length, ganz: p.hull + p.shield >= h };
    }); };
    const a = ab(''), w = ab('weg'), eis = ab('eis'), bl = ab('blind');
    ok('X Randgeschütz: erst sichtbar, dann Linie, dann Kette, danach zieht es ab', a.n === SP.DRUCK.kette && a.linie >= R.ein - 0.05 && a.erst - a.linie >= SP.DRUCK.warn - 0.05 && a.weg && a.kills === 0 && !a.geld);
    ok('X zerstört vor dem Feuern: kein Schuss, keine Linie, kleine Beute, kein Abschuss in der Bilanz', w.n === 0 && w.strahl === 0 && w.e.dead && w.geld > 0 && w.kills === 0);
    ok('X Eis und Blendung halten es auf, danach feuert es', eis.erst - a.erst > 0.4 && bl.erst - a.erst > 1 && eis.n > 0 && bl.n > 0);
    ok('X es rammt nicht: das Schiff darf dicht darunter und darüber', flug(3, function (D, S, p) {
      const e = D.spawnEnemy('randgeschuetz', 0, 500); D.update(1 / 60); e.ein = 1e6; const h = p.hull + p.shield; lauf(D, 1, function (s) { setz(s, 16, 500); }); return !e.dead && p.hull + p.shield >= h;
    }));
    /* drei Bahnen: jede hat ihr eigenes, zerstörbares Gerät */
    ok('X Zange: jede Bahn hat ihr eigenes Geschütz', flug(6, function (D, S, p) {
      setz(S, 200, 520); sys.druckStart.zange(p); const l = kanone(S); lauf(D, 0.7, function (s) { s.p.inv = 1; }); const n = S.ebeams.length; sys.kill(l[0]); lauf(D, 0.1); return l.length >= 2 && n === l.length && S.ebeams.length === n - 1;
    }));
    ok('X Zielsuche nimmt nahe Gegner und Bosse vor dem Randgeschütz', flug(5, function (D, S) {
      const e = D.spawnEnemy('randgeschuetz', 0, 400), d = D.spawnEnemy('drone', 200, 300), r = sys.zielRang; const ohne = r(e, 100) === 400 && r(d, 100) === 100; S.boss = d; const mit = r(e, 100) === 1600; S.boss = null; return ohne && mit;
    }));
    ok('X ein Randgeschütz hält weder Boss noch Etappenende auf', flug(0, function (D, S) {
      S.bossSpawned = false; S.L.boss = 'goliath'; const e = D.spawnEnemy('randgeschuetz', 0, 300); D.update(1 / 60); e.ein = 1e6; lauf(D, 0.2); return !!S.boss;
    }));
    /* Wandgeschütze: die Wand darunter ragt nicht weiter in den Gang als ihr Sockel (Spiegelgassen: dort treffen Abpraller) */
    const zu = [];
    LV.forEach(function (L) { SP.stagesOf(L).forEach(function (s) { (s.terrain || []).forEach(function (d) {
      if (d.kind === 'gang' && !d.spiegel) (d.guns || []).forEach(function (g) { const k = g[1] === 'l' ? 0 : 1; if (g[0] > 0 && d.walls[g[0] - 1][k] > d.walls[g[0]][k] + 0.03) zu.push(L.id + ' ' + g.join('')); });
    }); }); });
    ok('X kein Wandgeschütz steht in einer Nische, in die kein Schuss von unten kommt' + (zu.length ? ': ' + zu.join(', ') : ''), !zu.length);
    SP.resetSave();
  });
})();
