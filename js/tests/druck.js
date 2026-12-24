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
    ok('X Randgeschütz: erst sichtbar, dann Linie, dann Kette, danach zieht es ab', a.n === SP.DRUCK.kette && a.linie >= R.ein - 0.05 && a.erst - a.linie >= SP.ANSAGE.min.ziel - 0.03 && a.weg && a.kills === 0 && !a.geld);
    ok('X zerstört vor dem Feuern: kein Schuss, keine Linie, kleine Beute, kein Abschuss in der Bilanz', w.n === 0 && w.strahl === 0 && w.e.dead && w.geld > 0 && w.kills === 0);
    ok('X Eis und Blendung halten es auf, danach feuert es', eis.erst - a.erst > 0.4 && bl.erst - a.erst > 1 && eis.n > 0 && bl.n > 0);
    ok('X es rammt nicht: das Schiff darf dicht darunter und darüber', flug(3, function (D, S, p) {
      const e = D.spawnEnemy('randgeschuetz', 0, 500); D.update(1 / 60); e.ein = 1e6; const h = p.hull + p.shield; lauf(D, 1, function (s) { setz(s, 16, 500); }); return !e.dead && p.hull + p.shield >= h;
    }));
    /* drei Bahnen: jede hat ihr eigenes, zerstörbares Gerät */
    ok('X Zange: jede Bahn hat ihr eigenes Geschütz', flug(6, function (D, S, p) {
      setz(S, 200, 520); sys.druckStart.zange(p); const l = kanone(S); lauf(D, R.zange + 0.3, function (s) { s.p.inv = 1; }); const n = S.ebeams.length; sys.kill(l[0]); lauf(D, 0.1); return l.length >= 2 && n === l.length && S.ebeams.length === n - 1;
    }));
    ok('X Zielsuche nimmt nahe Gegner und Bosse vor dem Randgeschütz', flug(5, function (D, S) {
      const e = D.spawnEnemy('randgeschuetz', 0, 400), d = D.spawnEnemy('drone', 200, 300), r = sys.zielRang; const ohne = r(e, 100) === 400 && r(d, 100) === 100; S.boss = d; const mit = r(e, 100) === 1600; S.boss = null; return ohne && mit;
    }));
    ok('X ein Randgeschütz hält weder Boss noch Etappenende auf', flug(0, function (D, S) {
      S.bossSpawned = false; S.L.boss = 'goliath'; const e = D.spawnEnemy('randgeschuetz', 0, 300); D.update(1 / 60); e.ein = 1e6; lauf(D, 0.2); return !!S.boss;
    }));
    /* Engen: je Gang zwei Geschütze, die mit der Wand kommen, an ihr entlangfahren, abwechselnd schießen und am Ende einfahren */
    const enge = function (idx, d, was) { return flug(idx, function (D, S, p) {
      S.L.druck = { every: 1, boss: 1, art: ['flanke', 'zange'] }; S.terQ = [Object.assign({}, d, { t: 0, guns: [] })]; S.terI = 0; S.t = 5;
      const r = { paar: 0, oben: true, wand: true, sprung: false, zugleich: false, weich: true, max: 0, spaet: 0, prall: false, lagen: 0 }; let vor = {}, tot = 0;
      lauf(D, 60, function (s, z) {
        s.p.inv = 1; if (s.ter.some(function (b) { return b.kind === 'gang'; }) && s.enemies.some(function (e) { return e.def.rand && !e.enge && !e.dead; })) r.fremd = true;
        const l = s.enemies.filter(function (e) { return e.enge; }), leb = l.filter(function (e) { return !e.dead; }); r.max = Math.max(r.max, leb.length);
        if (z < 0.1) r.paar = Math.max(r.paar, leb.length);
        leb.forEach(function (e) {
          const v = vor[e.s]; if (v === undefined && e.y > 0) r.oben = false; if (v !== undefined && Math.abs(e.y - v) > 4) r.sprung = true;
          if (Math.abs(e.wand - e.x) > R.ragt + 21) r.wand = false; vor[e.s] = e.y;
        });
        Object.keys(vor).forEach(function (k) { if (!leb.some(function (e) { return e.s === +k; })) { const e = l0[k]; if (!tot && e.auf > 0.1) r.weich = false; delete vor[k]; } });
        const l0n = {}; leb.forEach(function (e) { l0n[e.s] = e; }); l0 = l0n;
        const an = leb.filter(function (e) { return e.linie && e.n > 0 && e.q < e.ein + e.warn + 0.5; }).length; if (an > 1) r.zugleich = true; r.lagen = Math.max(r.lagen, an);
        s.eb.forEach(function (b) { if (b.prall) r.prall = true; });
        if (was === 'eis' && z > 9 && z < 12) leb.forEach(function (e) { e.haltT = 1; sys.chill(e, 1e6); });
        if (was === 'tot' && !tot && leb.length === 2 && leb.every(function (e) { return !e.zu; }) && z > 8) { leb.forEach(function (e) { sys.damage(e, 1e7); }); tot = z; }
        if (tot && z > tot + 3 && s.ter.some(function (b) { return b.wache && !b.ruhe; })) r.spaet = Math.max(r.spaet, s.eb.length);
      });
      r.leer = !S.enemies.some(function (e) { return e.def.rand && !e.dead && e.enge; }); return r;
    }); };
    let l0 = {}; const schlecht = []; let gaenge = 0;
    LV.forEach(function (L, idx) { SP.stagesOf(L).forEach(function (s) { (s.terrain || []).forEach(function (d) {
      if (d.kind !== 'gang') return; gaenge++; const r = enge(idx, d, ''), q = enge(idx, d, 'tot'), x = enge(idx, d, 'eis');
      if (r.paar !== 2 || r.max !== 2 || !r.oben || !r.wand || r.sprung || r.zugleich || !r.lagen || !r.weich || r.prall || r.fremd || !r.leer) schlecht.push(L.id + ' ' + JSON.stringify(r));
      if (q.spaet) schlecht.push(L.id + ' schießt nach dem Abschuss'); if (!x.wand || !x.leer) schlecht.push(L.id + ' eingefroren');
    }); }); });
    ok('X Engen: zwei Geschütze kommen mit der Wand, schießen nie zugleich, keins springt oder verschwindet; zerstört herrscht Ruhe' + (schlecht.length ? ': ' + schlecht.join(' | ') : ''), gaenge >= 5 && !schlecht.length);
    ok('X in der Enge so zäh wie ein Elitegegner, in der Wand nicht angreifbar, Sog und Rückstoß bewegen es nicht', flug(6, function (D, S, p) {
      setz(S, 60, 600); sys.druckStart.flanke(p); const e = kanone(S)[0]; lauf(D, 0.2); sys.damage(e, 1e6); const zu = !e.dead && sys.zielRang(e, 1) === Infinity; lauf(D, 0.7); const x = e.x, h = e.hp; sys.damage(e, 1); const auf = e.hp < h && !e.zu;
      const elite = SP.ENEMIES.schuetze.hp * SP.ARMS.elite.hp, z = e.def.hp * R.enge.leben; return zu && auf && Math.abs(e.x - x) < 0.5 && z > elite * 0.8 && z < elite * 1.3;
    }));
    ok('X Bild ohne Dauer: Randgeschütze und wilde Waffen bleiben heil', flug(6, function (D, S, p) {
      setz(S, 60, 600); sys.druckStart.flanke(p); const e = kanone(S)[0]; D.update(0); D.update(1 / 60); D.update(0); return isFinite(e.x + e.y + e.ang + e.auf + e.hp);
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
