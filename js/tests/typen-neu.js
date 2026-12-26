/* Selbsttest der Gegner mit Charakter (js/data/typen-neu.js, js/game/typen-neu.js): Jeder tut, was man ihm ansieht, bei jeder Waffe gleich, und lässt dem Schiff
   einen Ausweg. t = { ok }. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function typenNeu(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, V = SP.gfx.view, keep = SP.exportSave(), ro = SP.saveReadonly, rng = SP.rng, hv = V.H, TAU = Math.PI * 2;
    let seed = 7; SP.rng = function () { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const start = function () {
      G.start(SP.missionIdx('guertel')); const D = G.dev(), S = D.S; V.H = 760; S.queue.length = 0; S.qi = 0; S.terQ = []; S.ter = []; S.L = Object.assign({}, S.L, { terrain: [], druck: null, boss: null }); S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9;
      S.bossSpawned = true; S.p.x = S.p.tx = 200; S.p.y = S.p.ty = 680; return D;
    };
    const lauf = function (D, s, je) { for (let i = 0; i < s * 60 && !D.S.ended; i++) { D.S.p.inv = 1; if (je && je(D.S, i / 60)) return true; D.update(1 / 60); } return false; };
    const stell = function (D, typ, x, y) { const e = sys.spawnEnemy(typ, x, y); e.hp = e.maxhp = 1000; return e; };
    try {
      SP.saveReadonly = true; SP.resetSave();

      /* ---------- Puffer ---------- */
      const blase = function (n, anteil) {   // Anteil des Lebens in n Treffern innerhalb einer halben Sekunde
        const D = start(), e = stell(D, 'puffer', 200, 200), r0 = e.r; let k = 0;
        lauf(D, 0.5, function (S, z) { while (k < n && z >= 0.45 * k / n) { sys.damage(e, e.maxhp * anteil / n, false); k++; } }); lauf(D, 0.25); const r = e.r / r0; lauf(D, 3); return [r, e.r / r0, e, D];
      };
      const viele = blase(27, 0.4), wenige = blase(2, 0.4), leicht = blase(5, 0.1);
      ok('T Puffer: gleicher Schaden bläst gleich weit auf, ob in 27 oder 2 Treffern; ohne Treffer schrumpft er wieder ' + [viele[0], wenige[0], leicht[0], viele[1]].map(function (x) { return x.toFixed(2); }), Math.abs(viele[0] - wenige[0]) < 0.08 && viele[0] > 1.4 && leicht[0] < viele[0] - 0.2 && Math.abs(viele[1] - 1) < 0.03);
      const ring = function (anteil) { const b = blase(3, anteil), e = b[2], D = b[3], S = D.S; if (anteil) { e.luft.soll = e.luft.k = anteil; } S.eb.length = 0; e.y = 200; sys.kill(e); const l = S.eb.map(function (q) { return [Math.atan2(q.vy, q.vx), Math.sqrt(q.vx * q.vx + q.vy * q.vy), q.r]; }).sort(function (a, c) { return a[0] - c[0]; });
        let eng = 9; l.forEach(function (q, i) { const n = l[(i + 1) % l.length]; eng = Math.min(eng, (n[0] - q[0] + TAU) % TAU || TAU); }); return { n: l.length, eng: eng, v: l[0][1], r: l[0][2] }; };
      const r0 = ring(0), r1 = ring(1), Q = SP.ENEMIES.puffer.stacheln, weit = 120, luecke = weit * 2 * Math.sin(r1.eng / 2) - 2 * r1.r - 2 * (SP.game.S.ship.treff || 5);
      ok('T Puffer: klein ' + r0.n + ', prall ' + r1.n + ' Stacheln; ' + weit + ' Einheiten weiter bleiben ' + luecke.toFixed(0) + ' frei, Tempo ' + r1.v.toFixed(0), r0.n === Q.von && r1.n === Q.bis && luecke > 30 && r1.v < 160);
      let D = start(), S = D.S; const p = stell(D, 'puffer', 200, 200), mine = sys.spawnEnemy('mine', 200 + Math.cos(Math.PI / 4) * 90, 200 + Math.sin(Math.PI / 4) * 90), nah = stell(D, 'jaeger', 200 - Math.cos(Math.PI / 4) * 80, 200 - Math.sin(Math.PI / 4) * 80); mine.def = Object.assign({}, mine.def, { speed: 0 }); nah.def = Object.assign({}, nah.def, { ai: 'ruht' });
      sys.kill(p); const n0 = S.eb.length; lauf(D, 1.2); ok('T Puffer: seine Stacheln verletzen andere Gegner und zünden Minen ' + [n0, nah.maxhp - nah.hp, mine.dead], n0 === Q.von && nah.hp < nah.maxhp && mine.dead && S.eb.length > n0 - 2);
    } finally { SP.rng = rng; V.H = hv; G.stop(); SP.importSave(keep); SP.saveReadonly = ro; }
  });
})();
