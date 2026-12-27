/* Etappen im Flug: der Wächter am Ende einer Etappe, ihr Abschluss und der Ausflug des Schiffs. Daten: guard in SP.LEVELS
   { type, name, arm, hp, cr, way, call, every }: Gegnertyp (Gestalt), Name im Balken, Waffe (fällt beim Abschuss immer),
   Leben, Credits, Bahn ('pendel' | 'acht' | 'kreuz'), gerufener Nachschub und dessen Abstand in Sekunden. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;

  /* Bahnpunkt des Wächters zur Zeit w seit der Ankunft */
  const WAY = {
    pendel: function (w) { return [W / 2 + Math.sin(w * 0.75) * 120, 128]; },
    acht: function (w) { return [W / 2 + Math.sin(w * 0.8) * 130, 152 + Math.sin(w * 1.6) * 34]; },
    kreuz: function (w) { return [W / 2 + Math.sin(w * 0.55) * 140, 152 + Math.cos(w * 1.3) * 36]; }
  };
  function spawnGuard() {
    const S = G.S, q = S.L.guard, base = SP.ENEMIES[q.type], z = SP.ARMS.elite.size, hp = q.hp * (S.band ? sys.zaeh(base, true) : 1);
    const e = sys.spawnEnemy(q.type, W / 2, -50);
    sys.arm(Object.assign(e, { elite: true, guard: true, r: base.r * z * SP.SIZE.guard, R: base.r * z, z: z * SP.SIZE.guard, hp: hp, maxhp: hp, callT: q.every || 0, w: 0, gx: 0, gy: 0 }), q.arm);
    e.def = Object.assign({}, base, { name: q.name, ai: 'guard', zeit: q.zeit || SP.BOSS_PANZER.wacheZeit, credits: q.cr / (S.L.creditMul * SP.ARMS.elite.credits), fire: null, split: null });
    S.guard = e;
    S.banner = { txt: 'GUARDIAN · ' + q.name.toUpperCase(), life: 2.2, warn: true };
    SP.audio.play('bossWarn');
  }
  /* Aufruf aus bossCheck, wenn Wellen und Gelände durch sind und das Feld leer ist (clear) oder lange genug gewartet wurde. */
  function stageCheck(clear) {
    const S = G.S;
    if (S.guard || S.over) return;
    if (S.L.guard && !S.guardDone) spawnGuard(); else if (clear) stageDone();
  }
  G.AI.guard = function (e, dt, d) {
    const S = G.S, q = S.L.guard, t = WAY[q.way](e.w), k = 3, z = 1 / ((1 + k * dt) * (1 + k * dt));
    if (e.t > 2) e.w += dt;
    e.gx = (e.gx + k * k * dt * (t[0] - e.x)) * z; e.gy = (e.gy + k * k * dt * (t[1] - e.y)) * z;   // gedämpfte Feder: kein Sprung
    e.x += e.gx * dt; e.y += e.gy * dt;
    if (q.call && e.t > 3 && !S.p.dead) {
      e.callT -= dt;
      if (e.callT <= 0) {
        e.callT = q.every;
        if (sys.countType(q.call) < 5) for (let s = -1; s <= 1; s += 2) { sys.spawnBrood(q.call, e.x + s * 24, e.y + 8); FX.ring(e.x + s * 24, e.y + 8, 16, d.color, 0.3); }
      }
    }
    if (e.t > SP.RUN.guardTime) {   // damit niemand festhängt: er brennt aus
      e.hp -= e.maxhp * SP.RUN.guardLoss * dt; FX.burn(e, dt);
      if (e.hp <= 0) sys.kill(e);
    }
  };
  /* Etappe geschafft: wie nach einem Boss fliegt alles Liegende zum Schiff; finish (core.js) erkennt an S.stage, dass es weitergeht. */
  function stageDone() {
    const S = G.S;
    if (S.over) return;
    S.guard = null; S.guardDone = true;
    S.over = 'win'; S.overT = 2.6; S.eb.length = 0; S.ebeams.length = S.efronts.length = 0;
    S.enemies.forEach(function (o) { if (!o.dead) sys.kill(o); });
    S.banner = { txt: 'STAGE ' + (S.stage + 1) + ' CLEARED', life: 2.4 };
  }
  /* Ausflug: in der letzten Sekunde zieht das Schiff nach oben aus dem Bild. */
  function stageOut(dt) {
    const S = G.S, p = S.p;
    if (S.over !== 'win' || S.stage + 1 >= S.stages || S.overT > 1.1 || p.dead) return;
    if (S.outY === undefined) { S.outY = p.y; S.outV = 60; }
    S.outV += 1900 * dt; S.outY -= S.outV * dt; p.y = S.outY;
  }
  /* Ansage beim Start der Etappe */
  function stageBanner(L, st) {
    const txt = (st ? 'STAGE ' + (st + 1) + ' · ' + L.stageName : L.name).toUpperCase();
    return { txt: txt, zwei: G.S.hilfe ? 'REINFORCEMENT +' + Math.round(G.S.hilfe * 100) + '%' : '', life: G.S.hilfe ? 2.8 : 2.2, px: Math.min(24, Math.floor(580 / txt.length)) };
  }
  Object.assign(sys, { stageCheck: stageCheck, guardKill: stageDone, stageOut: stageOut, stageBanner: stageBanner });
})();
