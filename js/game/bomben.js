/* Cluster Bombs und jede Waffe, in der sie steckt (w.bomben): Beim Einschlag zerspringt die Rakete und wirft kleine Bomben aus, die ein Stück fliegen und selbst
   explodieren. Werte: SP.BOMBEN (js/data/weapons.js), gezeichnet in js/gfx/bomben.js.
   S.bomben: { x, y, vx, vy, t0, t1, r: Explosionsradius, dmg, w: Waffe, burn, color, c2, c3 } */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, Q = SP.BOMBEN, TAU = Math.PI * 2;
  const zw = function (l) { return l[0] + SP.rng() * (l[1] - l[0]); };

  /* Das Geschoss b ist eingeschlagen: Es zerspringt genau einmal, höchstens Q.max Bomben sind zugleich unterwegs */
  function werfen(b) {
    const S = G.S, w = b.w, l = S.bomben || (S.bomben = []);
    if (!w || !w.bomben || b.geworfen || b.splitter) return;
    b.geworfen = true;
    const n = Math.min(w.bomben, Q.max - l.length), a0 = SP.rng() * TAU;
    for (let i = 0; i < n; i++) {
      const a = a0 + (i + (SP.rng() - 0.5) * 0.5) / n * TAU, v = zw(Q.tempo);
      l.push({ x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: S.t, t1: S.t + zw(Q.zeit), r: Math.max(Q.rMin, b.explode * Q.r), dmg: b.dmg * Q.anteil, w: w, burn: b.burn, color: b.color, c2: b.c2, c3: b.c3 });
    }
  }
  function platzen(q) {
    const S = G.S; q.dead = true;
    FX.blast(q.x, q.y, q.r, q); if (S.t - (S.bombenT || -9) > 0.05) { S.bombenT = S.t; SP.audio.play('boom', { vol: 0.45, k: 1.4 }); }
    sys.mVon = q.w;   // nur für den Flugbericht
    for (const e of S.enemies) {
      if (e.dead || e.y < -e.r || !sys.near(e, q.x, q.y, q.r)) continue;
      sys.damage(e, q.dmg, false);
      if (q.burn && !e.dead) { e.burn = Math.max(e.burn, q.burn); e.burnT = 3; }
    }
    sys.mVon = null;
  }
  const splittern = G.huelle('splittern', function (b, e) { splittern(b, e); werfen(b); });
  const felder = G.huelle('updateFelder', function (dt) {
    felder(dt); const S = G.S; if (!S.bomben || !S.bomben.length) return;
    for (const q of S.bomben) { const k = Math.pow(0.12, dt); q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= k; q.vy *= k; if (S.t >= q.t1) platzen(q); }
    S.bomben = S.bomben.filter(sys.alive);
  });
})();
