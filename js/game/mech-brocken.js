/* Schlund (Fassung 2): Schildträger und Brocken, die ins Loch stürzen (Werte: SP.SCHILDTRAEGER, SP.BROCKEN und schilde in js/data/umbau.js; Schilde selbst: js/game/schild.js).
     { kind: 'brocken', t, n, every }   n Brocken im Abstand every. Jeder zeigt erst seine Bahn (vor Sekunden), kommt von der Seite, fliegt durch den Ort eines Schildträgers
     und verschwindet im Loch. Er zerschlägt jeden Schild auf dem Weg, beschädigt Ungeschützte und stößt das Schiff, höchstens einmal je Brocken.
   b = { n, nt, l: [{ t, a, m, z: Punkte der Bahn, x, y, k: Größe, traf: getroffene Gegner, schiff }] } */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W, M = SP.BROCKEN, T = SP.SCHILDTRAEGER;
  const cap = function (v, a, b) { return Math.max(a, Math.min(b, v)); };

  /* ---------- Schildträger ---------- */
  const schilde = sys.updateSchilde;
  sys.updateSchilde = function (dt) {
    const S = G.S, L = S.L.schilde && S.L.schilde[S.stage];
    if (L) { const z = S.schildN = S.schildN || {}; for (const e of S.enemies) {
      if (e.dead || e.boss || e.schN) continue; e.schN = 1; const n = e.guard ? L.guard : L[e.type]; if (!n) continue;
      if (e.guard || (z[e.type] = (z[e.type] || 0) + 1) % n === 0) sys.schildAn(e, e.guard ? T.guard : T.normal);
    } }
    schilde(dt);
  };

  /* ---------- Brocken ---------- */
  const traeger = function (e) { return !e.dead && e.sch > 0 && e.y > 30 && e.y < V.H * 0.6; };
  function wurf(b) {   // Bahn durch den Träger, der am weitesten unten steht und noch von keinem Brocken bedacht ist
    const S = G.S, frei = S.enemies.filter(function (e) { return traeger(e) && !b.l.some(function (q) { return q.e === e; }); }).sort(function (a, c) { return c.y - a.y; });
    const e = frei[0] || null, z = [W * M.loch[0], V.H * M.loch[1]], mx = e ? e.x : W * (0.2 + 0.6 * SP.rng()), my = e ? e.y : V.H * (0.3 + 0.12 * SP.rng()), s = mx < W / 2 ? -1 : 1;
    b.l.push({ t: 0, e: e, vor: sys.ansage(null, M.vor, 'voll'), a: [W / 2 + s * (W / 2 + 40), Math.min(V.H * 0.72, my + 190)], m: [mx, my], z: z, x: -99, y: -99, k: 1, traf: [], schiff: false, dreh: SP.rng() * 6 });
    SP.audio.play('ansage', { d: M.vor, vol: 0.3 });
  }
  /* Ort zur Zeit u (0..1): erst zum Ziel, dann ins Loch; auf der zweiten Hälfte immer schneller und kleiner */
  sys.brockenOrt = function (q, u) {
    const c = [2 * q.m[0] - (q.a[0] + q.z[0]) / 2, 2 * q.m[1] - (q.a[1] + q.z[1]) / 2], v = 1 - u;   // Bogen, der bei u = 0,5 durch das Ziel geht
    return [v * v * q.a[0] + 2 * u * v * c[0] + u * u * q.z[0], v * v * q.a[1] + 2 * u * v * c[1] + u * u * q.z[1], u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4];
  };
  function trifft(q, dt) {
    const S = G.S, p = S.p, r = M.r * q.k;
    for (const e of S.enemies.slice()) {
      if (e.dead || q.traf.indexOf(e) >= 0 || e.def.solid || !sys.near(e, q.x, q.y, r)) continue; q.traf.push(e); sys.woher = null;
      if (e.sch > 0) sys.damage(e, e.boss || e.guard ? e.schMax * M.korona : e.sch * 9 + 1, false); else if (!e.boss && !e.guard) sys.damage(e, M.schaden * S.L.hpMul, false);
      FX.boom(q.x, q.y, '#ffb08a', 1, 10, { rock: true, quiet: true }); S.shake = Math.max(S.shake, 4);
    }
    const dx = p.x - q.x, dy = p.y - q.y, rr = r + 8;
    if (!q.schiff && !p.dead && !S.over && p.inv <= 0 && p.skill !== 'phase' && p.skill !== 'schild' && dx * dx + dy * dy < rr * rr) { q.schiff = true; sys.hurt(M.eigen * S.L.dmgMul, { wer: M.name, hit: { push: 0.8 } }, dx, dy); }
  }
  G.TER.brocken = {
    start: function (d) { G.S.ter.push({ kind: 'brocken', d: d, n: d.n || 1, nt: 0, l: [] }); },
    step: function (b, dt) {
      if (b.n > 0 && (b.nt -= dt) <= 0) { b.n--; b.nt = b.d.every || 2; wurf(b); }
      for (const q of b.l) {
        q.t += dt; if (q.t < q.vor) { if (q.e && !q.e.dead && q.t < q.vor * 0.6) q.m = [cap(q.e.x, 20, W - 20), cap(q.e.y, 40, V.H * 0.6)]; continue; }   // folgt dem Ziel, dann steht die Bahn
        const u = (q.t - q.vor) / M.flug, w = u * (0.72 + 0.28 * u); if (u >= 1) { q.weg = true; FX.ring(q.z[0], q.z[1], 26, '#ffb08a', 0.3); continue; }
        const o = sys.brockenOrt(q, w); q.x = o[0]; q.y = o[1]; q.k = o[2]; q.dreh += 4 * dt; trifft(q, dt);
      }
      b.l = b.l.filter(function (q) { return !q.weg; }); if (!b.n && !b.l.length) b.dead = true;
    }
  };
  const kosten = sys.umfeldCost;
  sys.umfeldCost = function (x, y, wach) {
    let c = kosten(x, y, wach);
    for (const b of G.S.ter) if (b.kind === 'brocken') for (const q of b.l) if (q.t > (wach ? 0.3 : 0.7) && !q.schiff) for (let u = 0; u <= 0.7; u += 0.07) {
      if (q.t > q.vor && u < (q.t - q.vor) / M.flug - 0.1) continue; const o = sys.brockenOrt(q, u), dx = x - o[0], dy = y - o[1], d = Math.sqrt(dx * dx + dy * dy); if (d < 44) c += 30 + (44 - d);
    }
    return c;
  };
})();
