/* Bosse: Auftritt, Schussfolgen und Phasen aller sechs Bosse, Lanzen des Erebos. */
(function () {
  'use strict';
  const SP = window.SP, G = SP.game, sys = G.sys, FX = SP.fx, V = SP.gfx.view, W = V.W;
  const TAU = Math.PI * 2;
  const rand = SP.util.rand;   // Zufall der Simulation (SP.rng)

  function spawnBoss() {
    const S = G.S;
    const id = S.L.boss, d = SP.BOSSES[id];
    const e = { type: id, def: d, boss: true, x: W / 2, y: -80, hp: d.hp, maxhp: d.hp, r: d.r, t: 0,
      burn: 0, burnT: 0, flash: 0, acc: 0, accT: 0, accCrit: false, rot: 0,
      phase: 1, a: 0, t1: 2, t2: 4, t3: 5, burst: 0, bt: 0 };
    S.enemies.push(e); S.boss = e; S.bossSpawned = true;
    S.banner = { txt: 'WARNUNG · ' + d.name.toUpperCase(), life: 2.6, warn: true };
    SP.audio.play('bossWarn'); SP.audio.music('boss');
  }
  /* Der Boss erscheint, wenn alle Wellen und das Gelände durch sind und das Feld leer ist (spätestens 10 s nach der letzten Welle). */
  function bossCheck() {
    const S = G.S;
    if (!S.test && !S.bossSpawned && S.qi >= S.queue.length && !sys.terrainBusy()) {
      const lastT = S.queue.length ? S.queue[S.queue.length - 1].t : 0;
      if (S.enemies.length === 0 || S.t > lastT + 10) spawnBoss();
    }
  }

  /* ---------- Boss-Verhalten ---------- */
  function burst(e, dt, gap, fn) {
    if (e.burst > 0) { e.bt -= dt; if (e.bt <= 0) { e.bt = gap; e.burst--; fn(); } }
  }
  const bossAI = {
    goliath: function (e, dt) {
      if (e.y < 120) { e.y += 60 * dt; return; }
      e.x = W / 2 + Math.sin(e.t * 0.5) * 110;
      const rage = e.hp < e.maxhp * 0.4;
      e.t1 -= dt;
      if (e.t1 <= 0) { e.t1 = rage ? 1.6 : 2.2; sys.fan(e.x, e.y + 30, sys.aimFrom(e.x, e.y) * 0.35 + Math.PI / 2 * 0.65, 5, 1.2, 140); }
      e.t2 -= dt;
      if (e.t2 <= 0) { e.t2 = 6; e.burst = rage ? 3 : 2; e.bt = 0; }
      burst(e, dt, 0.22, function () {
        sys.eShot(e.x - 44, e.y + 12, sys.aimFrom(e.x - 44, e.y + 12), 210, { color: '#ffb03d', dmg: 26, r: 6.5, hit: { push: 45 } });
        sys.eShot(e.x + 44, e.y + 12, sys.aimFrom(e.x + 44, e.y + 12), 210, { color: '#ffb03d', dmg: 26, r: 6.5, hit: { push: 45 } });
      });
    },
    hydra: function (e, dt) {
      if (e.y < 110 && e.t < 4) { e.y += 70 * dt; return; }
      e.x = W / 2 + Math.sin(e.t * 1.5) * 145;
      e.y = 110 + Math.sin(e.t * 2.3) * 28;
      const rage = e.hp < e.maxhp * 0.5;
      e.t1 -= dt;
      if (e.t1 <= 0) { e.t1 = rage ? 1.1 : 1.45; e.burst = 3; e.bt = 0; }
      burst(e, dt, 0.11, function () { sys.eShot(e.x, e.y + 26, sys.aimFrom(e.x, e.y + 26), 275, { color: '#7dffd0', dmg: 14 }); });
      e.t2 -= dt;
      if (e.t2 <= 0) {
        e.t2 = 4.2;
        sys.fan(e.x - 34, e.y + 10, Math.PI / 2 + 0.25, 5, 0.9, 150, { color: '#9fe8ff', hit: { stun: 0.4 } });
        sys.fan(e.x + 34, e.y + 10, Math.PI / 2 - 0.25, 5, 0.9, 150, { color: '#9fe8ff', hit: { stun: 0.4 } });
      }
      if (rage) {
        e.t3 -= dt;
        if (e.t3 <= 0) { e.t3 = 5.5; sys.spawnBrood('kamikaze', e.x - 30, e.y); sys.spawnBrood('kamikaze', e.x + 30, e.y); }
      }
    },
    leviathan: function (e, dt) {
      const S = G.S;
      if (e.y < 130) { e.y += 55 * dt; return; }
      e.x = W / 2 + Math.sin(e.t * 0.4) * 90;
      const f = e.hp / e.maxhp, ph = f > 0.66 ? 1 : f > 0.33 ? 2 : 3;
      if (ph !== e.phase) {
        e.phase = ph; S.eb.length = 0; e.t1 = 1.4; e.t2 = 1.8; e.t3 = 2;
        FX.ring(e.x, e.y, 260, e.def.color, 0.7); S.shake = 10;
        S.banner = { txt: 'PHASE ' + ph, life: 1.5, warn: true };
      }
      e.t1 -= dt;
      if (ph === 1) {
        if (e.t1 <= 0) { e.t1 = 0.13; e.a += 0.47; sys.eShot(e.x, e.y, e.a, 150); }
      } else if (ph === 2) {
        if (e.t1 <= 0) { e.t1 = 1.6; sys.fan(e.x, e.y + 30, Math.PI / 2, 9, 1.7, 160); }
        e.t2 -= dt;
        if (e.t2 <= 0) { e.t2 = 0.75; sys.eShot(e.x, e.y + 30, sys.aimFrom(e.x, e.y + 30), 240, { color: '#ffb03d', dmg: 26, r: 6.5, hit: { push: 45 } }); }
      } else {
        if (e.t1 <= 0) { e.t1 = 0.17; e.a += 0.39; sys.eShot(e.x, e.y, e.a, 165); sys.eShot(e.x, e.y, Math.PI - e.a, 165, { color: '#ffb03d' }); }
        e.t3 -= dt;
        if (e.t3 <= 0) { e.t3 = 4.5; for (let i = -1; i <= 1; i++) sys.spawnBrood('drone', e.x + i * 60, e.y + 20); }
      }
    }
  };

  /* ---------- Boss-Verhalten der Missionen 4–6 ---------- */
  function bossPhase(e, ph) {   // Phasenwechsel wie beim Leviathan: Feld räumen, kurze Pause, Ansage
    const S = G.S;
    if (ph === e.phase) return false;
    e.phase = ph; S.eb.length = 0; e.t1 = 1.4; e.t2 = 2; e.t3 = 2.5; e.burst = 0;
    FX.ring(e.x, e.y, 260, e.def.color, 0.7); S.shake = 10;
    S.banner = { txt: 'PHASE ' + ph, life: 1.5, warn: true };
    return true;
  }
  /* Erebos: Lanzen sind senkrechte Strahlbahnen. Erst warn Sekunden Ankündigung (Bahn markiert), dann fire Sekunden Strahl. */
  const LANCE = { warn: 1.0, fire: 0.45, half: 24, dmg: 30, lanes: 5, hit: { stun: 0.5 } };
  function lances(e, n) {   // n Bahnen, immer auch die des Spielers
    const S = G.S;
    const k0 = Math.max(0, Math.min(LANCE.lanes - 1, Math.floor(S.p.x / (W / LANCE.lanes)))), ks = [k0];
    while (ks.length < n) { const k = Math.floor(SP.rng() * LANCE.lanes); if (ks.indexOf(k) < 0) ks.push(k); }
    e.las = { xs: ks.map(function (k) { return (k + 0.5) * W / LANCE.lanes; }), t: 0 };
  }
  Object.assign(bossAI, {
    /* Arachne (Mission 4): Minenweberin. 1 Minenreihen + Doppelschuss · 2 gekreuzte Fächer („Netz“) · 3 Ringe + Zielschüsse */
    arachne: function (e, dt) {
      if (e.y < 115) { e.y += 60 * dt; return; }
      const f = e.hp / e.maxhp, ph = f > 0.6 ? 1 : f > 0.3 ? 2 : 3;
      bossPhase(e, ph);
      e.x = W / 2 + Math.sin(e.t * (ph === 3 ? 0.7 : 0.5)) * 120;
      e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.t3 <= 0) {
        e.t3 = ph === 1 ? 3.4 : 4.6;
        if (sys.countType('mine') < 7) for (let i = -1; i <= 1; i++) sys.spawnBrood('mine', sys.clampX(e.x + i * 72, 24), e.y + 34);
      }
      if (ph === 1) {
        if (e.t1 <= 0) { e.t1 = 1.5; for (let s = -1; s <= 1; s += 2) sys.eShot(e.x + s * 44, e.y + 22, sys.aimFrom(e.x + s * 44, e.y + 22), 200, { color: '#ffd27a', dmg: 14 }); }
      } else if (ph === 2) {
        if (e.t1 <= 0) { e.t1 = 1.6; e.flip = !e.flip; const s = e.flip ? 1 : -1; sys.fan(e.x + s * 50, e.y + 18, Math.PI / 2 + s * 0.4, 6, 1.1, 135, { color: '#e8f4ff', hit: { root: 0.6 } }); }
        if (e.t2 <= 0) { e.t2 = 2.6; sys.eShot(e.x, e.y + 30, sys.aimFrom(e.x, e.y + 30), 210, { color: '#ffd27a', dmg: 26, r: 6.5, hit: { push: 45 } }); }
      } else {
        if (e.t1 <= 0) { e.t1 = 1.9; e.a += TAU / 32; for (let i = 0; i < 16; i++) sys.eShot(e.x, e.y, e.a + i / 16 * TAU, 125); }
        if (e.t2 <= 0) { e.t2 = 0.95; sys.eShot(e.x, e.y + 30, sys.aimFrom(e.x, e.y + 30), 220, { color: '#ffd27a', dmg: 26, r: 6.5, hit: { push: 45 } }); }
      }
    },
    /* Matriarchin (Mission 5): Brutträgerin mit Schildzyklus. Schild zu (unverwundbar): Brut + langsamer Vorhang;
       Schild offen: gezielte Dreiersalven, ab Phase 2 dazu Spirale. Phase 3: Schild bricht endgültig, Scherben. */
    matriarchin: function (e, dt) {
      if (e.y < 120) { e.y += 55 * dt; e.block = true; return; }
      if (!e.arr) { e.arr = 1; e.block = false; e.cyc = 0; }
      const f = e.hp / e.maxhp, ph = f > 0.55 ? 1 : f > 0.22 ? 2 : 3;
      bossPhase(e, ph);
      e.x = W / 2 + Math.sin(e.t * 0.45) * 100;
      e.cyc += dt; e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      const shut = ph < 3 && e.cyc % 11 < 4;
      if (shut !== e.block) {
        e.block = shut; e.burst = 0; e.t1 = 0.8; e.t2 = 1.2;
        FX.ring(e.x, e.y, 120, shut ? '#ffffff' : e.def.color, 0.5);
        if (shut && sys.countType('drone') < 10) {
          for (let i = -2; i <= 2; i++) if (i) sys.spawnBrood('drone', e.x + i * 34, e.y + 10);
          if (ph === 2) { sys.spawnBrood('querlaeufer', W * 0.2); sys.spawnBrood('querlaeufer', W * 0.8); }
        }
      }
      if (shut) {
        if (e.t1 <= 0) { e.t1 = 1.5; e.flip = !e.flip; sys.fan(e.x, e.y + 30, Math.PI / 2 + (e.flip ? 0.13 : -0.13), 7, 1.9, 115); }
        return;
      }
      if (e.t2 <= 0) { e.t2 = ph === 3 ? 1.9 : 1.6; e.burst = 3; e.bt = 0; }
      burst(e, dt, 0.12, function () { sys.eShot(e.x, e.y + 30, sys.aimFrom(e.x, e.y + 30), 250, { color: '#f0c8ff', dmg: 14 }); });
      if (ph >= 2 && e.t1 <= 0) {
        e.t1 = ph === 3 ? 0.17 : 0.21; e.a += 0.45;
        sys.eShot(e.x, e.y, e.a, 140); sys.eShot(e.x, e.y, e.a + Math.PI, 140, { color: '#ffb03d' });
      }
      if (ph === 3 && e.t3 <= 0) {
        e.t3 = 5;
        if (sys.countType('scherbe') < 6) for (let s = -1; s <= 1; s += 2) { const o = sys.spawnBrood('scherbe', e.x + s * 40, e.y + 10); o.vx = s * 110; }
      }
    },
    /* Erebos (Mission 6): 1 Lanzen (3 Bahnen) + Fächer · 2 Spiralschübe mit Pausen + Stacheln ·
       3 Geschosswände mit wandernder Lücke + Lanze · 4 Lanzen (2 Bahnen) + Ringe + Zielschüsse */
    erebos: function (e, dt) {
      const S = G.S;
      const p = S.p;
      if (e.y < 125) { e.y += 55 * dt; return; }
      const f = e.hp / e.maxhp, ph = f > 0.75 ? 1 : f > 0.5 ? 2 : f > 0.25 ? 3 : 4;
      if (bossPhase(e, ph)) { e.las = null; e.sp = 0; }
      e.x = W / 2 + Math.sin(e.t * 0.35) * 70;
      e.t1 -= dt; e.t2 -= dt; e.t3 -= dt;
      if (e.las) {
        e.las.t += dt;
        if (e.las.t >= LANCE.warn + LANCE.fire) e.las = null;
        else if (e.las.t >= LANCE.warn) {
          if (!e.las.hot) { e.las.hot = true; S.shake = Math.max(S.shake, 5); }
          if (!p.dead) for (const x of e.las.xs) if (Math.abs(p.x - x) < LANCE.half + 5) sys.hurt(LANCE.dmg * S.L.dmgMul, LANCE.hit, p.x - x, 0);
        }
      }
      if (ph === 1) {
        if (e.t3 <= 0) { e.t3 = 3.3; lances(e, 3); }
        if (e.t1 <= 0) { e.t1 = 2.1; sys.fan(e.x, e.y + 34, Math.PI / 2, 7, 1.6, 130); }
      } else if (ph === 2) {
        e.sp = (e.sp || 0) + dt; if (e.sp > 4) e.sp = 0;
        if (e.sp < 2.6 && e.t1 <= 0) { e.t1 = 0.15; e.a += 0.41; sys.eShot(e.x, e.y, e.a, 150); sys.eShot(e.x, e.y, e.a + Math.PI, 150, { color: '#ffb03d' }); }
        if (e.t3 <= 0) { e.t3 = 6.5; if (sys.countType('stachel') < 3) { sys.spawnBrood('stachel', W * 0.25); sys.spawnBrood('stachel', W * 0.75); } }
      } else if (ph === 3) {
        if (e.t1 <= 0) {
          e.t1 = 1.7; e.gx = sys.clampX((e.gx || W / 2) + rand(-110, 110), 56);
          for (let x = 12; x < W; x += 25) if (Math.abs(x - e.gx) > 46) sys.eShot(x, -8, Math.PI / 2, 125, { color: '#ffb03d' });
        }
        if (e.t3 <= 0) { e.t3 = 3.6; lances(e, 1); }
      } else {
        if (e.t3 <= 0) { e.t3 = 2.7; lances(e, 2); }
        if (e.t1 <= 0) { e.t1 = 2.0; e.a += TAU / 28; for (let i = 0; i < 14; i++) sys.eShot(e.x, e.y, e.a + i / 14 * TAU, 135); }
        if (e.t2 <= 0) { e.t2 = 1.15; sys.eShot(e.x, e.y + 34, sys.aimFrom(e.x, e.y + 34), 230, { color: '#ffb03d', dmg: 26, r: 6.5, hit: { push: 45 } }); }
      }
    }
  });

  G.BOSS_AI = bossAI; G.LANCE = LANCE;
  Object.assign(sys, { spawnBoss: spawnBoss, bossCheck: bossCheck });
})();
