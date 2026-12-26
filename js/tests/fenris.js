/* Selbsttest von Fenris in Mission 5 (?selftest=1; js/game/fenris.js): Ketten, Phasen, offene Augenblicke, Berührung, Ausweichbarkeit. */
(function () {
  'use strict';
  const SP = window.SP, F = SP.FENRIS;
  (SP.selftests = SP.selftests || []).push(function fenris(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, V = SP.gfx.view, M5 = SP.missionen().findIndex(function (l) { return l.kette; }), keep = SP.rng;
    const flug = function (idx, f) {
      let n = 5; SP.rng = function () { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; }; SP.resetSave(); G.start(idx);
      const D = G.dev(), S = D.S; S.queue.length = 0; S.qi = 0; S.terQ = []; S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; sys.spawnBoss(); const r = f(D, S, S.boss, S.p); G.stop(); return r;
    };
    const lauf = function (D, S, e, hp, sek, je) { for (let i = 0; i < sek * 60 && !e.dead; i++) { S.p.inv = 1; if (hp) e.hp = e.maxhp * hp; D.update(1 / 60); if (je) je(i / 60); } };
    const fest = function (e) { return e.kh.k.filter(function (k) { return k.fest; }).length; }, ziele = function (S) { return S.enemies.filter(function (o) { return o.type === 'fenriskette' && !o.dead; }).length; };

    ok('F nur Mission 5 trägt die Ketten, „The Hunt“ behält den freien Fenris', M5 >= 0 && SP.missionen()[M5].boss === 'fenris' && flug(SP.missionIdx('treibjagd'), function (D, S, e) { D.update(1 / 60); return !e.kh; }));
    const a = flug(M5, function (D, S, e) {
      const r = { lang: 0, art: {}, offen: [0, 0, 0], weg: [0, 0, 0], fest: [], ziel: [], haengt: 0 };
      [0.9, 0.5, 0.2].forEach(function (hp, i) {
        lauf(D, S, e, hp, i ? 1 : 3); r.fest.push(fest(e)); r.ziel.push(ziele(S)); let x = e.x, y = e.y;
        lauf(D, S, e, hp, 22, function () {
          if (e.satz) r.art[e.satz.art] = 1; if (i === 2) e.kh.k.forEach(function (k) { const n = k.X.length - 1, px = k.s < 0 ? F.pfeiler.x : V.W - F.pfeiler.x; k.nah = Math.hypot(k.X[n] - px, k.Y[n] - F.pfeiler.y) < 2 ? (k.nah || 0) + 1 : 0; r.haengt = Math.max(r.haengt, k.nah); }); if (e.wund && S.t < e.wund.bis) r.offen[i] += 1 / 60; r.weg[i] += Math.hypot(e.x - x, e.y - y); x = e.x; y = e.y;
          e.kh.k.forEach(function (k) { let l = 0; for (let j = 1; j < k.X.length; j++) l += Math.hypot(k.X[j] - k.X[j - 1], k.Y[j] - k.Y[j - 1]); r.lang = Math.max(r.lang, l / k.L); if (!isFinite(l)) r.lang = 1e9; });
        });
      }); return r;
    });
    ok('F je Phase eine Kette weniger, und nur gespannte sind Ziele: ' + a.fest.join('/') + ', ' + a.ziel.join('/'), a.fest.join() === '2,1,0' && a.ziel.join() === '2,1,0');
    ok('F einmal los, hängt er in Phase 3 nie wieder am Pfeiler (' + a.haengt + ' Bilder)', a.haengt < 6);
    ok('F er wird mit jeder Kette beweglicher (' + a.weg.map(Math.round).join(', ') + ' Pixel in 22 s)', a.weg[1] > a.weg[0] * 1.15 && a.weg[2] > a.weg[1] * 1.15);
    ok('F Satz, Schwung, Kettenschlag und Jagd kommen vor; jede Phase hat offene Augenblicke (' + a.offen.map(function (x) { return x.toFixed(1); }).join(', ') + ' s in 22 s)', ['vor', 'schwung', 'schlag', 'jagd'].every(function (k) { return a.art[k]; }) && a.offen.every(function (x) { return x > 2.5; }));
    ok('F die Ketten halten ihre Länge, auch im Ruck (höchstens ' + a.lang.toFixed(2) + ' der Länge)', a.lang < 1.3);

    const b = flug(M5, function (D, S, e) {
      lauf(D, S, e, 0.95, 4); const o = S.enemies.filter(function (q) { return q.type === 'fenriskette'; })[0], h0 = e.hp; S.t += 1; sys.damage(o, 10, false); const k = h0 - e.hp; S.t += 1; const h1 = e.hp; sys.damage(e, 10, false); const r = h1 - e.hp; S.t += 1; const h2 = e.hp; sys.damage(e, 10, false); sys.damage(o, 10, false); const zus = h2 - e.hp;
      o.kette.treff = 1e9; e.hp = e.maxhp * 0.6; D.update(1 / 60); return { mal: k / r, zus: zus / r, riss: !o.kette.fest && fest(e) === 1 };
    });
    ok('F ein Treffer auf der Kette zählt ' + K2(b.mal) + '-fach, zusammen mit dem Rumpf im selben Bild nicht doppelt (' + K2(b.zus) + '); es reißt die Kette, die mehr abbekam', Math.abs(b.mal - F.kette.mal) < 0.02 && Math.abs(b.zus - F.kette.mal) < 0.02 && b.riss);
    const c = flug(M5, function (D, S, e, p) {   // ein stehendes Schiff wird vom Schlag getroffen, danach ist Ruhe
      let n = 0; const alt = sys.hurt; sys.hurt = function (d, src) { if (src && src.hit && src.hit.wk === 'fenrisKette') n++; }; try { lauf(D, S, e, 0.5, 3); let q = null, i = 0; for (; i < 1200 && !(q && e.satz !== q); i++) { if (e.satz && e.satz.art === 'schlag') q = e.satz; p.inv = 0; e.hp = e.maxhp * 0.5; p.x = p.tx = 250; p.y = p.ty = V.H - V.bot - 90; D.update(1 / 60); } } finally { sys.hurt = alt; } return n;
    });
    ok('F der Kettenschlag trifft ein stehendes Schiff genau einmal (' + c + ')', c === 1);
    ok('F stirbt er, bleiben Pfeiler und Ketten ohne Ziele zurück', flug(M5, function (D, S, e) { lauf(D, S, e, 0.9, 4); e.hp = 1; sys.kill(e); for (let i = 0; i < 150; i++) D.update(1 / 60); return !ziele(S) && S.ter.some(function (q) { return q.kind === 'fenpfeiler'; }) && e.kh.k.every(function (k) { return Math.abs(k.X[9]) < 900 && Math.abs(k.Y[9]) < 2000; }); }));
    SP.rng = keep; SP.resetSave();
    function K2(x) { return x.toFixed(2).replace('.', ','); }
  });
})();
