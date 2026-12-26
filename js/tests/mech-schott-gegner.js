/* Selbsttest „Gegner und Schließtore“ (js/game/mech-schott-gegner.js, js/game/einfluege.js): Mission 4 in beiden Etappen ohne eigene Waffen, mehrere Zufallsreihen und Feldhöhen.
   Kein Gegner steckt in einem Tor, fliegt durch einen festen Teil oder stirbt daran; es kommen genauso viele wie ohne Tore, und die Etappe zieht sich nicht. */
(function () {
  'use strict';
  const SP = window.SP;
  (SP.selftests = SP.selftests || []).push(function schottgegner(t) {
    const ok = t.ok, G = SP.game, sys = G.sys, V = SP.gfx.view, W = V.W, keep = SP.exportSave(), ro = SP.saveReadonly, hv = V.H, idx = SP.missionIdx('zitadelle'); SP.saveReadonly = true; SP.resetSave(); SP.save.unlocked = SP.LEVELS.length;
    const frei = function (e) { const d = e.def; return !e.boss && !e.guard && !d.solid && !d.rand; };
    /* fliegt eine Etappe; mit = false nimmt die Tore heraus */
    const flug = function (st, saat, h, mit) {
      return SP.withRng(saat, function () {
        G.start(idx, st); V.H = h; const D = G.dev(), S = D.S, p = S.p, da = new Map(), r = { n: 0, drin: [], durch: [], tot: 0, warte: 0, ende: 0, unten: 0 }, seit = new Map(); S.weapons = []; S.wings = []; S.dropT = S.smallT = 1e9; S.bossSpawned = true; S.L = Object.assign({}, S.L, { druck: null });
        if (!mit) S.terQ = S.terQ.filter(function (d) { return d.kind !== 'schott'; });
        for (let i = 0; i < 100 * 60 && !S.guard && !S.over; i++) {
          p.inv = 1; p.touchT = 0; p.hull = S.st.hull; p.x = p.tx = saat % 2 ? 60 : 300; p.y = p.ty = h - V.bot - 82; D.update(1 / 60);
          if (S.qi >= S.queue.length && S.terI >= S.terQ.length && !S.ter.length && !S.enemies.some(frei)) break;
          S.ter.forEach(function (b) { if (b.kind === 'einflug') { if (!seit.has(b)) seit.set(b, S.t); if (!b.liste && !b.i) r.warte = Math.max(r.warte, S.t - seit.get(b)); } });
          const tore = S.ter.filter(function (b) { return b.kind === 'schott' && !b.bruch; });
          S.enemies.forEach(function (e) {
            if (!frei(e)) return; let q = da.get(e); if (!q) { da.set(e, q = { t: new Map() }); r.n++; r.ende = S.t; }
            if (e.dead) return;
            tore.forEach(function (b) {
              if (G.TER.schott.hit(b, e.x, e.y, e.r * 0.8) && e.x > 0 && e.x < W) r.drin.push(e.type + ' ' + (e.def.ai) + ' ' + S.t.toFixed(1) + ' x' + Math.round(e.x) + ' d' + Math.round(e.y - b.y));
              const s = e.y < b.y ? -1 : 1, vor = q.t.get(b); if (vor && vor !== s && G.TER.schott.hit(b, e.x, b.y, 2)) r.durch.push(e.type + ' ' + S.t.toFixed(1) + ' x' + Math.round(e.x)); q.t.set(b, s);
            });
          });
          da.forEach(function (q, e) { if (e.dead && !e.gone && !q.tot) { q.tot = 1; if (tore.some(function (b) { return Math.abs(e.y - b.y) < 70; })) r.tot++; } });
        }
        r.dauer = S.t; G.stop(); V.H = hv; return r;
      });
    };
    const bericht = [];
    [0, 1].forEach(function (st) {
      let drin = [], durch = [], tot = 0, warte = 0, spaeter = 0, n = [], gleich = true;
      [[1, 700], [2, 600], [3, 860], [4, 700]].forEach(function (q) {
        const a = flug(st, q[0], q[1], true), b = flug(st, q[0], q[1], false); drin = drin.concat(a.drin); durch = durch.concat(a.durch); tot += a.tot; warte = Math.max(warte, a.warte); spaeter = Math.max(spaeter, a.ende - b.ende); n.push(a.n + '/' + b.n); if (a.n !== b.n) gleich = false;
      });
      const wo = 'M Mission 4, Etappe ' + (st + 1) + ': ';
      ok(wo + 'kein Gegner steckt in einem Tor, fliegt durch einen festen Teil oder stirbt daran (' + [drin.length, durch.length, tot] + ')' + (drin.length + durch.length ? ': ' + drin.slice(0, 5).concat(durch.slice(0, 5)).join('; ') : ''), !drin.length && !durch.length && !tot);
      ok(wo + 'genauso viele Gegner wie ohne Tore (' + n + '), kein Einflug wartet länger als 5 s (' + warte.toFixed(1) + '), der letzte kommt höchstens 4 s später (' + spaeter.toFixed(1) + ')', gleich && warte <= 5 && spaeter <= 4);
    });
    /* Suchende und Verfolger vor einem geschlossenen Tor: warten auf ihrer Seite, das Tor nimmt sie mit, danach fliegen sie weiter */
    const halt = ['kamikaze', 'drone', 'jaeger', 'panzer'].map(function (typ, i) {
      const D = SP.mechProbe.start('schott:1', { hoch: 700, x: 60 }), S = D.S; S.terQ = []; sys.baustein({ kind: 'schott', stufe: 1, x: 0.1 }); const b = S.ter[0]; b.y = 330; b.t0 = 60; S.p.y = S.p.ty = 600; const e = D.spawnEnemy(typ, 120 + 60 * i, 250); let vorn = true, wieder = false;
      for (let k = 0; k < 9 * 60; k++) { S.p.inv = 1; S.p.touchT = 0; D.update(1 / 60); if (!b.dead && !b.bruch && !e.dead && e.y > b.y) vorn = false; if (b.dead && !e.dead) wieder = true; } G.stop(); V.H = hv; return typ + ' ' + vorn + ' ' + (!e.dead || !!e.gone || wieder);
    });
    ok('M vor einem geschlossenen Tor wartet jeder und bleibt am Leben (' + halt.join(', ') + ')', halt.every(function (s) { return / true true$/.test(s); }));
    SP.importSave(keep); SP.saveReadonly = ro;
  });
})();
